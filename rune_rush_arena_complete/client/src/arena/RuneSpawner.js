import { RUNE_TYPES, getRuneValue } from "shared/scoring.js";
import { createRng, polarPoint, weightedChoice, choice } from "shared/random.js";

const RUNE_LIST = Object.values(RUNE_TYPES);

export class RuneSpawner {
  constructor() {
    this.rng = createRng("runes");
    this.spawnTimer = 0;
    this.nextId = 1;
  }

  reset(seed) {
    this.rng = createRng(`runes:${seed}`);
    this.spawnTimer = 0;
    this.nextId = 1;
  }

  seedInitial(state, layout) {
    state.runes = [];
    for (let i = 0; i < 28; i += 1) {
      state.runes.push(this.createRune(state, layout));
    }
  }

  update(state, layout, dt) {
    const modifier = state.modifier;
    const spawnMultiplier = (modifier?.effects.runeSpawnMultiplier || 1) * state.settings.runeSpawnSpeed;
    this.spawnTimer -= dt * spawnMultiplier;
    if (this.spawnTimer <= 0 && state.runes.length < 42) {
      state.runes.push(this.createRune(state, layout));
      this.spawnTimer = 0.72 + this.rng() * 0.65;
    }

    state.runes.forEach((rune) => {
      rune.age += dt;
      rune.spin += dt * 1.7;
      rune.y = 0.65 + Math.sin(rune.age * 2.8 + rune.seed) * 0.2;
      if (modifier?.effects.runeVacuum) {
        rune.x += -rune.x * dt * 0.045;
        rune.z += -rune.z * dt * 0.045;
      }
      if (modifier?.effects.phantomRunes && rune.age > rune.ttl) {
        rune.fading = true;
      }
    });
    state.runes = state.runes.filter((rune) => !rune.fading || rune.age < rune.ttl + 1);
  }

  collect(state, player, audio, addPopup) {
    const pickupMultiplier = state.modifier?.effects.pickupMultiplier || 1;
    const ghostPenalty = player.effects.some((effect) => effect.type === "ghost") ? 0.62 : 1;
    const radius = 1.35 * pickupMultiplier * ghostPenalty;
    const magnet = player.effects.some((effect) => effect.type === "magnet");
    const collected = [];
    state.runes.forEach((rune) => {
      const dx = player.x - rune.x;
      const dz = player.z - rune.z;
      const distance = Math.hypot(dx, dz);
      if (magnet && distance < 8) {
        const strength = rune.type === "golden" ? 0.9 : 2.2;
        rune.x += (dx / Math.max(distance, 0.1)) * strength * 0.016;
        rune.z += (dz / Math.max(distance, 0.1)) * strength * 0.016;
      }
      if (distance <= radius + rune.radius) {
        collected.push(rune.id);
        const value = getRuneValue(rune, state.modifier, rune);
        player.score += value;
        player.roundScore += value;
        player.runes += 1;
        if (rune.type === "golden") player.goldenRunes += 1;
        audio?.play(rune.type === "golden" ? "golden" : "rune");
        addPopup?.(`+${value}`, rune.x, rune.z, rune.color);
        if (rune.type === "golden") state.addEvent(`${player.name} claimed a golden rune!`, "gold");
      }
    });
    if (collected.length > 0) {
      state.runes = state.runes.filter((rune) => !collected.includes(rune.id));
    }
  }

  createRune(state, layout) {
    const modifier = state.modifier;
    const weighted = RUNE_LIST.map((rune) => ({
      ...rune,
      weight: rune.id === "golden" ? rune.weight * (modifier?.effects.goldenMultiplier || 1) : rune.weight
    }));
    const type = weightedChoice(this.rng, weighted);
    const cluster = choice(this.rng, layout.spawnClusters);
    let point = null;
    for (let attempts = 0; attempts < 40; attempts += 1) {
      point = cluster
        ? {
            x: cluster.x + (this.rng() - 0.5) * cluster.radius,
            z: cluster.z + (this.rng() - 0.5) * cluster.radius
          }
        : polarPoint(this.rng, 2, layout.radius - 4);
      if (this.validPoint(point, layout)) break;
    }
    return {
      id: `rune-${this.nextId++}`,
      type: type.id,
      x: point.x,
      y: 0.9,
      z: point.z,
      radius: type.radius,
      color: type.color,
      value: type.points,
      spin: this.rng() * Math.PI * 2,
      age: 0,
      seed: this.rng() * 100,
      ttl: 5 + this.rng() * 5
    };
  }

  validPoint(point, layout) {
    if (Math.hypot(point.x, point.z) > layout.radius - 2) return false;
    return !layout.pillars.some((pillar) => Math.hypot(point.x - pillar.x, point.z - pillar.z) < pillar.radius + 1.5);
  }
}
