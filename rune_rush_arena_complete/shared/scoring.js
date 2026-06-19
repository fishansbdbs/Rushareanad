export const RUNE_TYPES = {
  small: { id: "small", name: "Small Rune", points: 1, radius: 0.28, color: "#60e7ff", weight: 58 },
  medium: { id: "medium", name: "Medium Rune", points: 3, radius: 0.38, color: "#7dff9b", weight: 26 },
  large: { id: "large", name: "Large Rune", points: 5, radius: 0.52, color: "#b987ff", weight: 11 },
  golden: { id: "golden", name: "Golden Rune", points: 10, radius: 0.5, color: "#ffd451", weight: 4 },
  chaos: { id: "chaos", name: "Chaos Rune", points: 2, radius: 0.46, color: "#ff62d2", weight: 1 }
};

export const SCORE_EVENTS = {
  stealOrbBonus: 5,
  hazardSurvivalBonus: 3,
  roundWin: 15,
  comebackBonus: 5,
  abilityPlayBonus: 2
};

export function getRuneValue(rune, modifier, position = { x: 0, z: 0 }) {
  const type = typeof rune === "string" ? RUNE_TYPES[rune] : RUNE_TYPES[rune.type] || rune;
  let value = type.points;
  const radius = Math.hypot(position.x, position.z);
  if (modifier?.effects?.doublePoints) value *= 2;
  if (modifier?.effects?.centerJackpot && radius < 8) value += 2;
  if (modifier?.effects?.edgeBonus && radius > 16) value += 2;
  return value;
}

export function calculateRoundBonuses(players, roundStats) {
  const ordered = [...players].sort((a, b) => b.roundScore - a.roundScore);
  const bonuses = [];
  if (ordered[0]) {
    bonuses.push({ playerId: ordered[0].id, label: "Round win", points: SCORE_EVENTS.roundWin });
  }
  if (ordered[0] && roundStats.previousLastPlaceId === ordered[0].id) {
    bonuses.push({ playerId: ordered[0].id, label: "Comeback", points: SCORE_EVENTS.comebackBonus });
  }
  return bonuses;
}

export function createScoreboard(players) {
  return [...players]
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .map((player, index) => ({
      rank: index + 1,
      id: player.id,
      name: player.name,
      color: player.color,
      score: player.score,
      roundScore: player.roundScore ?? 0,
      runes: player.runes ?? 0,
      goldenRunes: player.goldenRunes ?? 0,
      ability: player.abilityId
    }));
}
