import { DEFAULT_MATCH_SETTINGS, ROUND_STATES } from "shared/constants.js";
import { createScoreboard } from "shared/scoring.js";

export class GameState {
  constructor() {
    this.mode = "menu";
    this.phase = ROUND_STATES.LOBBY;
    this.settings = { ...DEFAULT_MATCH_SETTINGS };
    this.players = [];
    this.runes = [];
    this.hazards = [];
    this.pillars = [];
    this.round = 0;
    this.roundSeconds = DEFAULT_MATCH_SETTINGS.roundSeconds;
    this.timeRemaining = DEFAULT_MATCH_SETTINGS.roundSeconds;
    this.matchSeed = "local";
    this.roundSeed = "local-round";
    this.arena = null;
    this.modifier = null;
    this.localPlayerId = null;
    this.roomCode = "";
    this.events = [];
    this.training = false;
    this.online = false;
    this.connected = false;
    this.lastSnapshotAt = 0;
  }

  resetMatch({ mode, settings, players, localPlayerId, seed, online = false }) {
    this.mode = mode;
    this.phase = ROUND_STATES.WHEEL;
    this.settings = { ...DEFAULT_MATCH_SETTINGS, ...settings };
    this.players = players;
    this.runes = [];
    this.hazards = [];
    this.pillars = [];
    this.round = 0;
    this.roundSeconds = this.settings.roundSeconds;
    this.timeRemaining = this.roundSeconds;
    this.matchSeed = seed;
    this.roundSeed = seed;
    this.arena = null;
    this.modifier = null;
    this.localPlayerId = localPlayerId;
    this.events = [];
    this.training = mode === "training";
    this.online = online;
    this.connected = online;
  }

  beginRound({ round, seed, arena, modifier, layout }) {
    this.round = round;
    this.phase = this.settings.modifiersEnabled ? ROUND_STATES.WHEEL : ROUND_STATES.PLAYING;
    this.roundSeed = seed;
    this.arena = arena;
    this.modifier = modifier;
    this.timeRemaining = this.training ? Infinity : this.settings.roundSeconds;
    this.runes = [];
    this.hazards = layout.hazards || [];
    this.pillars = layout.pillars || [];
    this.players.forEach((player, index) => {
      const spawn = layout.spawns[index % layout.spawns.length];
      player.x = spawn.x;
      player.z = spawn.z;
      player.vx = 0;
      player.vz = 0;
      player.roundScore = 0;
      player.dashCooldown = 0;
      player.abilityCooldown = 0;
      player.effects = [];
      player.alive = true;
    });
  }

  get localPlayer() {
    return this.players.find((player) => player.id === this.localPlayerId) || this.players[0];
  }

  get scoreboard() {
    return createScoreboard(this.players);
  }

  addEvent(text, tone = "info", ttl = 3) {
    this.events.push({
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      text,
      tone,
      ttl
    });
  }

  updateEvents(dt) {
    this.events.forEach((event) => {
      event.ttl -= dt;
    });
    this.events = this.events.filter((event) => event.ttl > 0);
  }

  applySnapshot(snapshot) {
    this.mode = "online-room";
    this.online = true;
    this.connected = true;
    this.phase = snapshot.phase;
    this.players = snapshot.players || [];
    this.runes = snapshot.runes || [];
    this.hazards = snapshot.hazards || [];
    this.pillars = snapshot.pillars || [];
    this.round = snapshot.round || 0;
    this.timeRemaining = snapshot.timeRemaining ?? 0;
    this.arena = snapshot.arena || this.arena;
    this.modifier = snapshot.modifier || this.modifier;
    this.roundSeed = snapshot.roundSeed || this.roundSeed;
    this.roomCode = snapshot.roomCode || this.roomCode;
    this.lastSnapshotAt = performance.now();
  }
}
