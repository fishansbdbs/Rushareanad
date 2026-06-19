import { RUNE_TYPES, getRuneValue } from "../../shared/scoring.js";
import { createRng, choice, polarPoint, weightedChoice } from "../../shared/random.js";

const RUNE_LIST = Object.values(RUNE_TYPES);

export class ServerRuneSystem {
  constructor() {
    this.rng = createRng("server-runes");
    this.nextId = 1;
    this.spawnTimer = 0;
  }

  reset(seed) {
    this.rng = createRng(`server-runes:${seed}`);
    this.nextId = 1;
    this.spawnTimer = 0;
  }

  seedInitial(match) {
    match.runes = [];
    for (let i = 0; i < 28; i += 1) match.runes.push(this.createRune(match));
  }

  update(match, dt) {
    const modifier = match.modifier;
    const spawnMultiplier = (modifier?.effects.runeSpawnMultiplier || 1) * match.settings.runeSpawnSpeed;
    this.spawnTimer -= dt * spawnMultiplier;
    if (this.spawnTimer <= 0 && match.runes.length < 42) {
      match.runes.push(this.createRune(match));
      this.spawnTimer = 0.72 + this.rng() * 0.65;
    }
    match.runes.forEach((rune) => {
      rune.age += dt;
      rune.spin += dt * 1.7;
      rune.y = 0.65 + Math.sin(rune.age * 2.8 + rune.seed) * 0.2;
      if (modifier?.effects.runeVacuum) {
        rune.x += -rune.x * dt * 0.045;
        rune.z += -rune.z * dt * 0.045;
      }
      if (modifier?.effects.phantomRunes && rune.age > rune.ttl) rune.fading = true;
    });
    match.runes = match.runes.filter((rune) => !rune.fading || rune.age < rune.ttl + 1);
  }

  collect(match, player) {
    const pickupMultiplier = match.modifier?.effects.pickupMultiplier || 1;
    const ghostPenalty = player.effects.some((effect) => effect.type === "ghost") ? 0.62 : 1;
    const radius = 1.35 * pickupMultiplier * ghostPenalty;
    const magnet = player.effects.some((effect) => effect.type === "magnet");
    const collected = [];
    match.runes.forEach((rune) => {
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
        const value = getRuneValue(rune, match.modifier, rune);
        player.score += value;
        player.roundScore += value;
        player.runes += 1;
        if (rune.type === "golden") player.goldenRunes += 1;
        match.events.push({ message: rune.type === "golden" ? `${player.name} claimed a golden rune!` : `+${value} ${player.name}`, tone: rune.type === "golden" ? "gold" : "info" });
      }
    });
    if (collected.length > 0) {
      match.runes = match.runes.filter((rune) => !collected.includes(rune.id));
    }
  }

  createRune(match) {
    const modifier = match.modifier;
    const weighted = RUNE_LIST.map((rune) => ({
      ...rune,
      weight: rune.id === "golden" ? rune.weight * (modifier?.effects.goldenMultiplier || 1) : rune.weight
    }));
    const type = weightedChoice(this.rng, weighted);
    const cluster = choice(this.rng, match.layout.spawnClusters);
    let point = null;
    for (let attempts = 0; attempts < 40; attempts += 1) {
      point = cluster
        ? { x: cluster.x + (this.rng() - 0.5) * cluster.radius, z: cluster.z + (this.rng() - 0.5) * cluster.radius }
        : polarPoint(this.rng, 2, match.layout.radius - 4);
      if (this.validPoint(point, match.layout)) break;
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
