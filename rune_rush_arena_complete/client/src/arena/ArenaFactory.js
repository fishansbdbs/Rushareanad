import { ARENA_RADIUS, PLAYER_SPAWNS } from "shared/constants.js";
import { ARENAS, getArena } from "shared/arenas.js";
import { getModifier } from "shared/modifiers.js";
import { choice, createRng, intRange, polarPoint, range } from "shared/random.js";

function tooClose(point, others, minDistance) {
  return others.some((other) => Math.hypot(point.x - other.x, point.z - other.z) < minDistance);
}

export function createArenaLayout({ arenaId, seed, modifierId }) {
  const rng = createRng(`${seed}:${arenaId}:${modifierId}`);
  const arena = arenaId === "random" ? choice(rng, ARENAS) : getArena(arenaId);
  const modifier = getModifier(modifierId);
  const radius = arena.radius || ARENA_RADIUS;
  const spawns = PLAYER_SPAWNS.map((spawn) => ({ ...spawn }));
  const pillars = [];
  const baseCount = Math.round((arena.basePillars || 14) * (modifier.effects.pillarMultiplier ?? 1)) + (modifier.effects.extraPillars || 0);

  for (let i = 0; i < baseCount; i += 1) {
    let point = null;
    for (let attempts = 0; attempts < 40; attempts += 1) {
      const min = modifier.id === "open-field" ? 8 : 4;
      const max = radius - 4;
      point = polarPoint(rng, min, max);
      if (!tooClose(point, spawns, 4.5) && !tooClose(point, pillars, 4.2)) break;
    }
    pillars.push({
      id: `pillar-${i}`,
      x: point.x,
      z: point.z,
      radius: range(rng, 0.75, arena.id === "emberfall-ruins" ? 1.55 : 1.25),
      height: range(rng, 2.4, arena.id === "emberfall-ruins" ? 6.5 : 7.8),
      broken: rng() > 0.55
    });
  }

  const hazards = [];
  const hazardCount = arena.id === "emberfall-ruins" ? 6 : 4;
  if (modifier.effects.emberVents || arena.id === "emberfall-ruins") {
    for (let i = 0; i < hazardCount; i += 1) {
      const point = polarPoint(rng, 7, radius - 5);
      if (tooClose(point, spawns, 4)) continue;
      hazards.push({
        id: `vent-${i}`,
        type: "heat",
        x: point.x,
        z: point.z,
        radius: range(rng, 2.1, 3.3),
        phase: range(rng, 0, Math.PI * 2),
        active: false,
        timer: range(rng, 0, 2)
      });
    }
  }
  if (modifier.effects.moonBlessing || arena.id === "moonlit-pillar-court") {
    for (let i = 0; i < 3; i += 1) {
      const point = polarPoint(rng, 5, radius - 7);
      hazards.push({
        id: `blessing-${i}`,
        type: "blessing",
        x: point.x,
        z: point.z,
        radius: range(rng, 2.2, 3.4),
        phase: range(rng, 0, Math.PI * 2),
        active: true
      });
    }
  }
  if (modifier.effects.meteors) {
    for (let i = 0; i < 4; i += 1) {
      const point = polarPoint(rng, 5, radius - 4);
      hazards.push({
        id: `meteor-${i}`,
        type: "meteor",
        x: point.x,
        z: point.z,
        radius: 2.4,
        phase: i,
        active: false,
        timer: intRange(rng, 2, 8)
      });
    }
  }

  const spawnClusters = [];
  const clusterCount = modifier.effects.scattered ? 10 : 6;
  for (let i = 0; i < clusterCount; i += 1) {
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
