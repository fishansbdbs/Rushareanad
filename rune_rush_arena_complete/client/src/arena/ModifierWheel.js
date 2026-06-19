import { MODIFIERS } from "shared/modifiers.js";
import { createRng, choice } from "shared/random.js";

export class ModifierWheel {
  createSpin(seed, selectedModifier) {
    const rng = createRng(seed);
    const sequence = [];
    for (let i = 0; i < 28; i += 1) {
      sequence.push(choice(rng, MODIFIERS));
    }
    sequence.push(selectedModifier);
    return sequence;
  }
}
