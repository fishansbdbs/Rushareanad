export class Player {
  constructor({ id, name, color, abilityId, isBot = false, slot = 0, difficulty = "normal" }) {
    this.id = id;
    this.name = name || (isBot ? "Bot" : "Player");
    this.color = color || "#41d9ff";
    this.abilityId = abilityId || "blink-dash";
    this.isBot = isBot;
    this.slot = slot;
    this.difficulty = difficulty;
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.vx = 0;
    this.vz = 0;
    this.yaw = 0;
    this.score = 0;
    this.roundScore = 0;
    this.runes = 0;
    this.goldenRunes = 0;
    this.abilityUses = 0;
    this.dashCooldown = 0;
    this.abilityCooldown = 0;
    this.effects = [];
    this.input = {};
    this.alive = true;
    this.ping = "";
  }
}
