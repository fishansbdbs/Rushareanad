import { ARENAS } from "shared/arenas.js";
import { listCompatibleModifiers } from "shared/modifiers.js";
import { choice, createRng, weightedChoice } from "shared/random.js";
import { createArenaLayout } from "./ArenaFactory.js";

export class RoundGenerator {
  create({ matchSeed, round, settings }) {
    const rng = createRng(`${matchSeed}:round:${round}`);
    const arena = settings.randomArena || settings.arenaId === "random" ? choice(rng, ARENAS) : ARENAS.find((item) => item.id === settings.arenaId) || ARENAS[0];
    const candidates = listCompatibleModifiers(arena.id);
    const modifier = settings.modifiersEnabled ? weightedChoice(rng, candidates) : candidates[0];
    const seed = `${matchSeed}-${round}-${Math.floor(rng() * 999999)}`;
    const layout = createArenaLayout({ arenaId: arena.id, seed, modifierId: modifier.id });
    return { round, seed, arena, modifier, layout };
  }
}
