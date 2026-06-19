export const MODIFIERS = [
  ["rune-rush", "Rune Rush", "Runes spawn faster this round.", "✦", 8, { runeSpawnMultiplier: 1.75 }],
  ["golden-fever", "Golden Fever", "Golden runes appear much more often.", "◆", 5, { goldenMultiplier: 3 }],
  ["low-fog", "Low Fog", "Fog thickens and distant names fade.", "≋", 5, { fogMultiplier: 2.1 }],
  ["speed-surge", "Speed Surge", "Everyone moves slightly faster.", "»", 6, { speedMultiplier: 1.18 }],
  ["heavy-boots", "Heavy Boots", "Everyone is slower but harder to shove.", "▣", 5, { speedMultiplier: 0.86, knockbackMultiplier: 0.45 }],
  ["dash-frenzy", "Dash Frenzy", "Dash cooldown is reduced.", "⇥", 6, { dashCooldownMultiplier: 0.55 }],
  ["ability-storm", "Ability Storm", "Ability cooldowns are reduced.", "⚡", 6, { cooldownMultiplier: 0.65 }],
  ["cooldown-crisis", "Cooldown Crisis", "Ability cooldowns are increased.", "⌛", 4, { cooldownMultiplier: 1.35 }],
  ["center-jackpot", "Center Jackpot", "Runes near center are worth more.", "◎", 5, { centerJackpot: true }],
  ["edge-bonus", "Edge Bonus", "Runes near the edge are worth more.", "◉", 5, { edgeBonus: true }],
  ["shrinking-safe-zone", "Shrinking Safe Zone", "The outer arena gradually becomes dangerous.", "◌", 4, { shrinkingZone: true }],
  ["pillar-maze", "Pillar Maze", "Extra pillars reshape the round.", "▥", 4, { extraPillars: 8 }],
  ["open-field", "Open Field", "Fewer pillars and cleaner sight lines.", "□", 4, { pillarMultiplier: 0.45 }],
  ["rune-vacuum", "Rune Vacuum", "Loose runes slowly drift toward center.", "⊙", 4, { runeVacuum: true }],
  ["scattered-treasures", "Scattered Treasures", "Runes spawn in many small clusters.", "⁙", 5, { scattered: true }],
  ["meteor-marks", "Meteor Marks", "Warning circles appear before meteor impacts.", "☄", 4, { meteors: true }],
  ["ember-vents", "Ember Vents", "Heat vents pulse after warnings.", "♨", 5, { emberVents: true }, ["emberfall-ruins"]],
  ["moon-blessing", "Moon Blessing", "Safe glowing zones grant small speed boosts.", "☾", 5, { moonBlessing: true }, ["moonlit-pillar-court"]],
  ["swap-storm", "Swap Storm", "Warnings precede occasional player swaps.", "⇄", 3, { swapStorm: true }],
  ["crown-chase", "Crown Chase", "First place drops bonus spark trails.", "♕", 4, { crownChase: true }],
  ["phantom-runes", "Phantom Runes", "Some runes flicker and vanish quickly.", "◒", 4, { phantomRunes: true }],
  ["double-points", "Double Points", "All rune values are doubled.", "×2", 3, { doublePoints: true }],
  ["tiny-trouble", "Tiny Trouble", "Players are smaller and faster.", "•", 4, { sizeMultiplier: 0.72, speedMultiplier: 1.12 }],
  ["giant-clash", "Giant Clash", "Players are larger, slower, and collect wider.", "⬢", 4, { sizeMultiplier: 1.32, speedMultiplier: 0.9, pickupMultiplier: 1.25 }],
  ["silent-sprint", "Silent Sprint", "Sprinting is easier all round.", "♬", 5, { sprintMultiplier: 1.12 }],
  ["chaos-clock", "Chaos Clock", "The timer shifts once by a small amount.", "◷", 4, { chaosClock: true }]
].map(([id, name, description, icon, weight, effects, compatibleArenas]) => ({
  id,
  name,
  description,
  icon,
  weight,
  effects,
  compatibleArenas: compatibleArenas || ["moonlit-pillar-court", "emberfall-ruins"]
}));

export function getModifier(id) {
  return MODIFIERS.find((modifier) => modifier.id === id) || MODIFIERS[0];
}

export function listCompatibleModifiers(arenaId) {
  return MODIFIERS.filter((modifier) => modifier.compatibleArenas.includes(arenaId));
}
