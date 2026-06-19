import { getAbility } from "../../shared/abilities.js";

export class ServerPlayer {
  constructor({ id, socketId, name, color, abilityId, isBot = false, slot = 0, difficulty = "normal", host = false }) {
    this.id = id;
    this.socketId = socketId;
    this.name = String(name || (isBot ? "Bot" : "Player")).slice(0, 16);
    this.color = color || "#41d9ff";
    this.abilityId = abilityId || "blink-dash";
    this.abilityName = getAbility(this.abilityId).name;
    this.isBot = isBot;
    this.slot = slot;
    this.difficulty = difficulty;
    this.host = host;
    this.ready = isBot;
    this.connected = true;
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
  }

  publicView() {
    return {
      id: this.id,
      name: this.name,
      color: this.color,
      abilityId: this.abilityId,
      abilityName: this.abilityName,
      isBot: this.isBot,
      slot: this.slot,
      host: this.host,
      ready: this.ready,
      connected: this.connected
    };
  }

  snapshot() {
    return {
      id: this.id,
      name: this.name,
      color: this.color,
      abilityId: this.abilityId,
      isBot: this.isBot,
      x: this.x,
      y: this.y,
      z: this.z,
      vx: this.vx,
      vz: this.vz,
      yaw: this.yaw,
      score: this.score,
      roundScore: this.roundScore,
      runes: this.runes,
      goldenRunes: this.goldenRunes,
      abilityUses: this.abilityUses,
      dashCooldown: this.dashCooldown,
      abilityCooldown: this.abilityCooldown,
      effects: this.effects
    };
  }
}
