export class BotController {
  constructor(playerController, abilitySystem) {
    this.playerController = playerController;
    this.abilitySystem = abilitySystem;
    this.decisions = new Map();
  }

  update(state, layout, dt, audio, addEffect) {
    state.players.filter((player) => player.isBot).forEach((bot) => {
      const input = this.decide(bot, state, layout);
      this.playerController.update(bot, input, state, layout, dt, audio);
      if (input.ability) {
        this.abilitySystem.use(bot, state, layout, audio, addEffect);
      }
    });
  }

  decide(bot, state, layout) {
    let decision = this.decisions.get(bot.id);
    if (!decision || decision.ttl <= 0 || !state.runes.some((rune) => rune.id === decision.runeId)) {
      const target = this.pickRune(bot, state);
      decision = { runeId: target?.id, ttl: this.reactionTime(bot) };
      this.decisions.set(bot.id, decision);
    }
    decision.ttl -= 1 / 60;
    const rune = state.runes.find((item) => item.id === decision.runeId) || this.pickRune(bot, state);
    const dx = (rune?.x || 0) - bot.x;
    const dz = (rune?.z || 0) - bot.z;
    const desiredYaw = Math.atan2(-dx, -dz);
    bot.yaw += angleDelta(bot.yaw, desiredYaw) * 0.08;
    const danger = state.hazards.find((hazard) => hazard.active && hazard.type !== "blessing" && Math.hypot(bot.x - hazard.x, bot.z - hazard.z) < hazard.radius + 1.5);
    const abilityChance = bot.difficulty === "hard" ? 0.018 : bot.difficulty === "easy" ? 0.004 : 0.01;
    return {
      forward: !danger,
      back: Boolean(danger),
      left: danger ? Math.random() > 0.5 : false,
      right: danger ? Math.random() <= 0.5 : false,
      sprint: bot.difficulty !== "easy",
      dash: Math.random() < (bot.difficulty === "hard" ? 0.02 : 0.01),
      ability: bot.abilityCooldown <= 0 && Math.random() < abilityChance,
      yaw: bot.yaw
    };
  }

  pickRune(bot, state) {
    return [...state.runes].sort((a, b) => {
      const scoreA = runeScore(bot, a);
      const scoreB = runeScore(bot, b);
      return scoreB - scoreA;
    })[0];
  }

  reactionTime(bot) {
    if (bot.difficulty === "easy") return 0.9 + Math.random() * 0.8;
    if (bot.difficulty === "hard") return 0.18 + Math.random() * 0.2;
    return 0.35 + Math.random() * 0.35;
  }
}

function runeScore(bot, rune) {
  const values = { small: 1, medium: 3, large: 5, golden: 12, chaos: 4 };
  const distance = Math.hypot(bot.x - rune.x, bot.z - rune.z);
  return (values[rune.type] || 1) * 7 - distance;
}

function angleDelta(a, b) {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}
