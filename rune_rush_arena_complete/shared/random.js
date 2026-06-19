export function hashSeed(value) {
  const text = String(value ?? "rune-rush");
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createRng(seed) {
  let state = hashSeed(seed);
  return function rng() {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + (max - min) * rng();
}

export function intRange(rng, min, maxInclusive) {
  return Math.floor(range(rng, min, maxInclusive + 1));
}

export function choice(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function weightedChoice(rng, list, weightKey = "weight") {
  const total = list.reduce((sum, item) => sum + (item[weightKey] ?? 1), 0);
  let roll = rng() * total;
  for (const item of list) {
    roll -= item[weightKey] ?? 1;
    if (roll <= 0) return item;
  }
  return list[list.length - 1];
}

export function polarPoint(rng, radiusMin, radiusMax) {
  const angle = rng() * Math.PI * 2;
  const radius = range(rng, radiusMin, radiusMax);
  return {
    x: Math.cos(angle) * radius,
    z: Math.sin(angle) * radius
  };
}
