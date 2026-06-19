import { ARENA_RADIUS, PLAYER_SPAWNS } from "../../shared/constants.js";
import { ARENAS } from "../../shared/arenas.js";
import { listCompatibleModifiers } from "../../shared/modifiers.js";
import { choice, createRng, polarPoint, range, weightedChoice } from "../../shared/random.js";

export class ServerRoundGenerator {
  create({ matchSeed, round, settings }) {
    const rng = createRng(`${matchSeed}:server-round:${round}`);
    const arena = settings.randomArena || settings.arenaId === "random" ? choice(rng, ARENAS) : ARENAS.find((item) => item.id === settings.arenaId) || ARENAS[0];
    const candidates = listCompatibleModifiers(arena.id);
    const modifier = settings.modifiersEnabled ? weightedChoice(rng, candidates) : candidates[0];
    const seed = `${matchSeed}-${round}-${Math.floor(rng() * 999999)}`;
    const layout = this.layout({ arena, modifier, seed });
    return { round, seed, arena, modifier, layout };
  }

  layout({ arena, modifier, seed }) {
    const rng = createRng(`server-layout:${seed}:${arena.id}:${modifier.id}`);
    const radius = arena.radius || ARENA_RADIUS;
    const spawns = PLAYER_SPAWNS.map((spawn) => ({ ...spawn }));
    const pillars = [];
    const baseCount = Math.round((arena.basePillars || 14) * (modifier.effects.pillarMultiplier ?? 1)) + (modifier.effects.extraPillars || 0);
    for (let i = 0; i < baseCount; i += 1) {
      const point = this.safePoint(rng, radius, pillars, spawns);
      pillars.push({
        id: `pillar-${i}`,
        x: point.x,
        z: point.z,
        radius: range(rng, 0.75, arena.id === "emberfall-ruins" ? 1.55 : 1.25),
        height: range(rng, 2.4, arena.id === "emberfall-ruins" ? 6.5 : 7.8),
        broken: rng() > 0.55
      });
    }
    const hazards = this.hazards(rng, arena, modifier, radius, spawns);
    const spawnClusters = [];
    for (let i = 0; i < (modifier.effects.scattered ? 10 : 6); i += 1) {
      const point = arena.spawnBias === "edge-risk" && i < 2 ? polarPoint(rng, radius - 8, radius - 3) : polarPoint(rng, 2, radius - 5);
      spawnClusters.push({ id: `cluster-${i}`, ...point, radius: range(rng, 3.2, 6.5) });
    }
    return {
      arena,
      modifier,
      radius,
      pillars,
      hazards,
      spawns,
      spawnClusters,
      fogDensity: arena.id === "emberfall-ruins" ? 0.045 : 0.032,
      particleIntensity: arena.id === "emberfall-ruins" ? 1.3 : 0.9
    };
  }

  safePoint(rng, radius, pillars, spawns) {
    for (let attempts = 0; attempts < 40; attempts += 1) {
      const point = polarPoint(rng, 4, radius - 4);
      if (!tooClose(point, spawns, 4.5) && !tooClose(point, pillars, 4.2)) return point;
    }
    return polarPoint(rng, 6, radius - 6);
  }

  hazards(rng, arena, modifier, radius, spawns) {
    const hazards = [];
    if (modifier.effects.emberVents || arena.id === "emberfall-ruins") {
      for (let i = 0; i < 6; i += 1) {
        const point = polarPoint(rng, 7, radius - 5);
        if (tooClose(point, spawns, 4)) continue;
        hazards.push({ id: `vent-${i}`, type: "heat", x: point.x, z: point.z, radius: range(rng, 2.1, 3.3), active: false, timer: range(rng, 0, 2) });
      }
    }
    if (modifier.effects.moonBlessing || arena.id === "moonlit-pillar-court") {
      for (let i = 0; i < 3; i += 1) {
        const point = polarPoint(rng, 5, radius - 7);
        hazards.push({ id: `blessing-${i}`, type: "blessing", x: point.x, z: point.z, radius: range(rng, 2.2, 3.4), active: true });
      }
    }
    if (modifier.effects.meteors) {
      for (let i = 0; i < 4; i += 1) {
        const point = polarPoint(rng, 5, radius - 4);
        hazards.push({ id: `meteor-${i}`, type: "meteor", x: point.x, z: point.z, radius: 2.4, active: false, timer: range(rng, 2, 8) });
      }
    }
    return hazards;
  }
}

function tooClose(point, others, minDistance) {
  return others.some((other) => Math.hypot(point.x - other.x, point.z - other.z) < minDistance);
}
