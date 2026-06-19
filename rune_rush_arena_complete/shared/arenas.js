export const ARENAS = [
  {
    id: "moonlit-pillar-court",
    name: "Moonlit Pillar Court",
    shortName: "Moonlit Court",
    description: "Ancient circular stone, moonlight, soft fog, and balanced pillars.",
    preview: "Blue rune light, silver mist, safe center.",
    radius: 24,
    palette: {
      floor: "#26324c",
      trim: "#5dd7ff",
      fog: "#07111f",
      sky: "#0b1024",
      rune: "#64e5ff",
      hazard: "#9ddcff",
      pillar: "#5d6682",
      accent: "#a9f1ff"
    },
    lighting: { ambient: 0x91a8ff, key: 0xcfe9ff, intensity: 1.15 },
    basePillars: 14,
    hazardStyle: "moon-blessing",
    spawnBias: "rings"
  },
  {
    id: "emberfall-ruins",
    name: "Emberfall Ruins",
    shortName: "Emberfall",
    description: "Volcanic ruins with ember vents, smoky air, and risky edge rewards.",
    preview: "Lava glow, cracked stone, pulsing vents.",
    radius: 24,
    palette: {
      floor: "#352629",
      trim: "#ff8a3d",
      fog: "#1d0d0c",
      sky: "#180b10",
      rune: "#ffce68",
      hazard: "#ff4c32",
      pillar: "#4d3432",
      accent: "#ffb05a"
    },
    lighting: { ambient: 0xff8769, key: 0xffbd72, intensity: 1.35 },
    basePillars: 18,
    hazardStyle: "ember-vents",
    spawnBias: "edge-risk"
  }
];

export function getArena(id) {
  if (!id || id === "random") return ARENAS[0];
  return ARENAS.find((arena) => arena.id === id) || ARENAS[0];
}
