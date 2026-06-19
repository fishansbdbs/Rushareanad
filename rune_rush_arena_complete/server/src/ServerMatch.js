import { BOT_NAMES, DEFAULT_MATCH_SETTINGS, MAX_PLAYERS, PLAYER_COLORS, ROUND_STATES } from "../../shared/constants.js";
import { ABILITIES } from "../../shared/abilities.js";
import { RUNE_TYPES } from "../../shared/scoring.js";
import { choice, createRng } from "../../shared/random.js";
import { ServerPlayer } from "./ServerPlayer.js";
import { ServerRoundGenerator } from "./ServerRoundGenerator.js";
import { ServerRuneSystem } from "./ServerRuneSystem.js";
import { ServerAbilitySystem } from "./ServerAbilitySystem.js";

export class ServerMatch {
  constructor(room) {
    this.room = room;
    this.roomCode = room.roomCode;
    this.settings = { ...DEFAULT_MATCH_SETTINGS, ...room.settings };
    this.players = [...room.players.values()];
    this.matchSeed = `${room.roomCode}-${Date.now()}`;
    this.round = 0;
    this.phase = ROUND_STATES.WHEEL;
    this.timeRemaining = this.settings.roundSeconds;
    this.wheelTimer = 3.2;
    this.resultsTimer = 0;
    this.roundSeed = "";
    this.arena = null;
    this.modifier = null;
    this.layout = null;
    this.runes = [];
    this.hazards = [];
    this.events = [];
    this.swapTimer = 14;
    this.crownDropTimer = 0;
    this.roundGenerator = new ServerRoundGenerator();
    this.runeSystem = new ServerRuneSystem();
    this.abilitySystem = new ServerAbilitySystem();
    this.fillBots();
    this.startRound();
  }

  fillBots() {
    if (!this.settings.botsEnabled) return;
    while (this.players.length < MAX_PLAYERS) {
      const index = this.players.length;
      this.players.push(new ServerPlayer({
        id: `bot-${index}`,
        socketId: `bot-${index}`,
        name: BOT_NAMES[index % BOT_NAMES.length],
        color: PLAYER_COLORS[index % PLAYER_COLORS.length],
        abilityId: ABILITIES[index % ABILITIES.length].id,
        isBot: true,
        slot: index,
        difficulty: this.settings.botDifficulty
      }));
    }
  }

  startRound() {
    this.round += 1;
    const round = this.roundGenerator.create({ matchSeed: this.matchSeed, round: this.round, settings: this.settings });
    this.roundSeed = round.seed;
    this.arena = round.arena;
    this.modifier = round.modifier;
    this.layout = round.layout;
    this.hazards = round.layout.hazards.map((hazard) => ({ ...hazard }));
    this.phase = this.settings.modifiersEnabled ? ROUND_STATES.WHEEL : ROUND_STATES.PLAYING;
    this.wheelTimer = this.settings.modifiersEnabled ? 3.2 : 0;
    this.timeRemaining = this.settings.roundSeconds;
    if (this.modifier.effects.chaosClock) {
      const rng = createRng(`${this.roundSeed}:clock`);
      const shift = Math.round((rng() > 0.5 ? 1 : -1) * (6 + rng() * 10));
      this.timeRemaining = Math.max(45, this.timeRemaining + shift);
      this.events.push({ message: `Chaos Clock shifted the round by ${shift > 0 ? "+" : ""}${shift}s.`, tone: "warn" });
    }
    this.players.forEach((player, index) => {
      const spawn = this.layout.spawns[index % this.layout.spawns.length];
      player.x = spawn.x;
      player.z = spawn.z;
      player.vx = 0;
      player.vz = 0;
      player.roundScore = 0;
      player.dashCooldown = 0;
      player.abilityCooldown = 0;
      player.effects = [];
    });
    this.runeSystem.reset(this.roundSeed);
    this.runeSystem.seedInitial(this);
    this.events.push({ message: `${this.modifier.name}: ${this.modifier.description}`, tone: "ability" });
    this.swapTimer = 14;
    this.crownDropTimer = 0;
  }

  setInput(socketId, input) {
    const player = this.players.find((item) => item.socketId === socketId);
    if (!player || player.isBot) return;
    player.input = sanitizeInput(input);
  }

  useAbility(socketId) {
    const player = this.players.find((item) => item.socketId === socketId);
    if (player && this.phase === ROUND_STATES.PLAYING) this.abilitySystem.use(player, this);
  }

  update(dt) {
    if (this.phase === ROUND_STATES.WHEEL) {
      this.wheelTimer -= dt;
      if (this.wheelTimer <= 0) this.phase = ROUND_STATES.PLAYING;
      return;
    }
    if (this.phase === ROUND_STATES.ROUND_RESULTS) {
      this.resultsTimer -= dt;
      if (this.resultsTimer <= 0) {
        if (this.isMatchOver()) this.phase = ROUND_STATES.MATCH_RESULTS;
        else this.startRound();
      }
      return;
    }
    if (this.phase !== ROUND_STATES.PLAYING) return;

    this.players.forEach((player) => {
      if (player.isBot) player.input = this.botInput(player);
      this.movePlayer(player, player.input || {}, dt);
    });
    this.updateHazards(dt);
    this.abilitySystem.update(this, dt);
    this.applyRoundModifierSystems(dt);
    this.runeSystem.update(this, dt);
    this.players.forEach((player) => this.runeSystem.collect(this, player));
    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0 || this.players.some((player) => player.score >= this.settings.scoreLimit)) {
      this.endRound();
    }
  }

  movePlayer(player, input, dt) {
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.abilityCooldown = Math.max(0, player.abilityCooldown - dt);
    player.effects.forEach((effect) => {
      effect.remaining -= dt;
    });
    player.effects = player.effects.filter((effect) => effect.remaining > 0);
    player.yaw = Number.isFinite(input.yaw) ? input.yaw : player.yaw;
    const speedEffect = this.modifier?.effects.speedMultiplier ?? 1;
    const sprint = input.sprint ? 1.38 * (this.modifier?.effects.sprintMultiplier ?? 1) : 1;
    const ghostBoost = player.effects.some((effect) => effect.type === "ghost") ? 1.08 : 1;
    const snared = player.effects.some((effect) => effect.type === "snared") ? 0.58 : 1;
    const maxSpeed = 7.1 * speedEffect * sprint * ghostBoost * snared;
    let localX = 0;
    let localZ = 0;
    if (input.forward) localZ -= 1;
    if (input.back) localZ += 1;
    if (input.left) localX -= 1;
    if (input.right) localX += 1;
    const length = Math.hypot(localX, localZ);
    const nx = length > 0 ? localX / length : 0;
    const nz = length > 0 ? localZ / length : 0;
    const sin = Math.sin(player.yaw);
    const cos = Math.cos(player.yaw);
    const worldX = nx * cos - nz * sin;
    const worldZ = nx * sin + nz * cos;
    player.vx += (worldX * maxSpeed - player.vx) * Math.min(1, (length > 0 ? 34 : 18) * dt);
    player.vz += (worldZ * maxSpeed - player.vz) * Math.min(1, (length > 0 ? 34 : 18) * dt);
    if (input.dash && player.dashCooldown <= 0) {
      const dashCooldown = 2.2 * (this.modifier?.effects.dashCooldownMultiplier ?? 1);
      const dashX = length > 0 ? worldX : -Math.sin(player.yaw);
      const dashZ = length > 0 ? worldZ : -Math.cos(player.yaw);
      player.vx += dashX * 18;
      player.vz += dashZ * 18;
      player.dashCooldown = dashCooldown;
    }
    player.x += player.vx * dt;
    player.z += player.vz * dt;
    this.resolveCollisions(player);
  }

  resolveCollisions(player) {
    const radius = 0.65 * (this.modifier?.effects.sizeMultiplier || 1);
    const limit = this.layout.radius - radius - 0.4;
    const distance = Math.hypot(player.x, player.z);
    if (distance > limit) {
      player.x = (player.x / distance) * limit;
      player.z = (player.z / distance) * limit;
    }
    this.layout.pillars.forEach((pillar) => {
      const dx = player.x - pillar.x;
      const dz = player.z - pillar.z;
      const distanceToPillar = Math.hypot(dx, dz);
      const min = pillar.radius + radius;
      if (distanceToPillar > 0 && distanceToPillar < min) {
        player.x = pillar.x + (dx / distanceToPillar) * min;
        player.z = pillar.z + (dz / distanceToPillar) * min;
      }
    });
  }

  updateHazards(dt) {
    this.hazards.forEach((hazard) => {
      hazard.timer = (hazard.timer || 0) - dt;
      if ((hazard.type === "heat" || hazard.type === "meteor") && hazard.timer <= 0) {
        hazard.active = !hazard.active;
        hazard.timer = hazard.active ? 1.2 : 2.5 + Math.random() * 2.5;
        if (hazard.active) this.events.push({ message: hazard.type === "meteor" ? "Meteor marks are flaring!" : "Ember vents are pulsing!", tone: "warn" });
      }
    });
    this.players.forEach((player) => {
      this.hazards.forEach((hazard) => {
        const distance = Math.hypot(player.x - hazard.x, player.z - hazard.z);
        if (distance > hazard.radius) return;
        if (hazard.type === "blessing") return;
        if (!hazard.active) return;
        player.vx += ((player.x - hazard.x) / Math.max(distance, 0.01)) * dt * 14;
        player.vz += ((player.z - hazard.z) / Math.max(distance, 0.01)) * dt * 14;
      });
    });
  }

  applyRoundModifierSystems(dt) {
    const effects = this.modifier?.effects || {};
    if (effects.shrinkingZone) {
      const safeRadius = Math.max(9, this.layout.radius - (this.settings.roundSeconds - this.timeRemaining) * 0.12);
      this.players.forEach((player) => {
        const distance = Math.hypot(player.x, player.z);
        if (distance > safeRadius) {
          player.vx += (-player.x / distance) * dt * 9;
          player.vz += (-player.z / distance) * dt * 9;
        }
      });
    }
    if (effects.swapStorm) {
      this.swapTimer -= dt;
      if (this.swapTimer <= 0 && this.players.length > 1) {
        const rng = createRng(`${this.roundSeed}:swap:${Math.floor(Date.now() / 1000)}`);
        const a = choice(rng, this.players);
        const b = choice(rng, this.players.filter((player) => player.id !== a.id));
        const ax = a.x;
        const az = a.z;
        a.x = b.x;
        a.z = b.z;
        b.x = ax;
        b.z = az;
        this.events.push({ message: "Swap Storm switched two runners!", tone: "warn" });
        this.swapTimer = 18;
      }
    }
    if (effects.crownChase) {
      this.crownDropTimer -= dt;
      if (this.crownDropTimer <= 0 && this.scoreboard()[0]) {
        const leader = this.players.find((player) => player.id === this.scoreboard()[0].id);
        if (leader) {
          const rune = this.runeSystem.createRune(this);
          rune.type = "small";
          rune.color = RUNE_TYPES.golden.color;
          rune.x = leader.x;
          rune.z = leader.z;
          this.runes.push(rune);
        }
        this.crownDropTimer = 4;
      }
    }
  }

  botInput(bot) {
    const target = [...this.runes].sort((a, b) => scoreRune(bot, b) - scoreRune(bot, a))[0];
    const dx = (target?.x || 0) - bot.x;
    const dz = (target?.z || 0) - bot.z;
    const desiredYaw = Math.atan2(-dx, -dz);
    bot.yaw += angleDelta(bot.yaw, desiredYaw) * 0.08;
    const danger = this.hazards.find((hazard) => hazard.active && hazard.type !== "blessing" && Math.hypot(bot.x - hazard.x, bot.z - hazard.z) < hazard.radius + 1.5);
    if (bot.abilityCooldown <= 0 && Math.random() < 0.01) this.abilitySystem.use(bot, this);
    return { forward: !danger, back: Boolean(danger), sprint: bot.difficulty !== "easy", dash: Math.random() < 0.012, yaw: bot.yaw };
  }

  endRound() {
    this.phase = ROUND_STATES.ROUND_RESULTS;
    const leader = this.scoreboard()[0];
    if (leader) {
      const player = this.players.find((item) => item.id === leader.id);
      player.score += 15;
      player.roundScore += 15;
      this.events.push({ message: `${player.name} wins the round bonus!`, tone: "gold" });
    }
    this.resultsTimer = 5;
  }

  isMatchOver() {
    return this.round >= this.settings.rounds || this.players.some((player) => player.score >= this.settings.scoreLimit);
  }

  scoreboard() {
    return [...this.players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  }

  snapshot() {
    return {
      roomCode: this.roomCode,
      phase: this.phase,
      round: this.round,
      settings: this.settings,
      timeRemaining: this.timeRemaining,
      roundSeed: this.roundSeed,
      arena: this.arena,
      modifier: this.modifier,
      layout: this.layout ? { ...this.layout, hazards: this.hazards, modifier: this.modifier, arena: this.arena } : null,
      pillars: this.layout?.pillars || [],
      hazards: this.hazards,
      runes: this.runes,
      players: this.players.map((player) => player.snapshot())
    };
  }

  flushEvents() {
    const events = this.events.splice(0, 8);
    return events;
  }
}

function sanitizeInput(input = {}) {
  return {
    forward: Boolean(input.forward),
    back: Boolean(input.back),
    left: Boolean(input.left),
    right: Boolean(input.right),
    sprint: Boolean(input.sprint),
    dash: Boolean(input.dash),
    yaw: Number.isFinite(input.yaw) ? Number(input.yaw) : 0
  };
}

function scoreRune(bot, rune) {
  const value = { small: 1, medium: 3, large: 5, golden: 12, chaos: 4 }[rune.type] || 1;
  return value * 7 - Math.hypot(bot.x - rune.x, bot.z - rune.z);
}

function angleDelta(a, b) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}
