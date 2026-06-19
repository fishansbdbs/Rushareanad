export const GAME_VERSION = "0.1.1";
export const GAME_TITLE = "Rune Rush Arena";
export const MAX_PLAYERS = 4;
export const ARENA_RADIUS = 24;
export const PLAYER_RADIUS = 0.65;
export const RUNE_PICKUP_RADIUS = 1.35;
export const SERVER_TICK_RATE = 20;
export const SNAPSHOT_RATE = 15;
export const ROOM_CODE_LENGTH = 5;
export const STORAGE_KEY = "rune-rush-arena-save-v1";

export const ROUND_STATES = {
  LOBBY: "lobby",
  WHEEL: "wheel",
  PLAYING: "playing",
  ROUND_RESULTS: "round-results",
  MATCH_RESULTS: "match-results"
};

export const DEFAULT_MATCH_SETTINGS = {
  slots: 4,
  botsEnabled: true,
  botDifficulty: "normal",
  rounds: 3,
  roundSeconds: 90,
  scoreLimit: 100,
  arenaId: "random",
  randomArena: true,
  modifiersEnabled: true,
  hazardsEnabled: true,
  runeSpawnSpeed: 1,
  cooldownMultiplier: 1
};

export const PLAYER_COLORS = [
  "#41d9ff",
  "#ffcf4a",
  "#ff5f8f",
  "#7dff8a",
  "#b987ff",
  "#ff8f45"
];

export const PLAYER_SPAWNS = [
  { x: -8, z: -8 },
  { x: 8, z: -8 },
  { x: 8, z: 8 },
  { x: -8, z: 8 }
];

export const BOT_NAMES = ["Vexa", "Moro", "Nyx", "Kip"];

export const INPUT_DEFAULTS = {
  forward: false,
  back: false,
  left: false,
  right: false,
  sprint: false,
  dash: false,
  ability: false,
  ping: false,
  yaw: 0
};
