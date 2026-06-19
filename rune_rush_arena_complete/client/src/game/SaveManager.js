import { ABILITIES } from "shared/abilities.js";
import { ARENAS } from "shared/arenas.js";
import { GAME_VERSION, PLAYER_COLORS, STORAGE_KEY } from "shared/constants.js";

const DEFAULT_SAVE = {
  version: GAME_VERSION,
  playerName: "Rune Runner",
  favoriteColor: PLAYER_COLORS[0],
  favoriteAbility: ABILITIES[0].id,
  favoriteArena: ARENAS[0].id,
  settings: {
    masterVolume: 0.8,
    musicVolume: 0.45,
    sfxVolume: 0.75,
    mouseSensitivity: 1,
    cameraDistance: 13,
    graphicsQuality: "high",
    screenShake: true,
    reducedMotion: false,
    showFps: true,
    showPing: true,
    colorblind: false
  },
  stats: {
    totalMatchesPlayed: 0,
    totalWins: 0,
    totalRunesCollected: 0,
    totalGoldenRunesCollected: 0,
    highestScore: 0
  },
  lastPatchNotesSeen: ""
};

export class SaveManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_SAVE),
        ...parsed,
        settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings || {}) },
        stats: { ...DEFAULT_SAVE.stats, ...(parsed.stats || {}) }
      };
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return structuredClone(DEFAULT_SAVE);
    }
  }

  save(partial = {}) {
    this.data = {
      ...this.data,
      ...partial,
      settings: { ...this.data.settings, ...(partial.settings || {}) },
      stats: { ...this.data.stats, ...(partial.stats || {}) }
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    return this.data;
  }

  updateStats(delta) {
    this.save({
      stats: {
        ...this.data.stats,
        ...delta,
        highestScore: Math.max(this.data.stats.highestScore, delta.highestScore || 0)
      }
    });
  }

  resetStats() {
    this.save({ stats: structuredClone(DEFAULT_SAVE.stats) });
  }
}
