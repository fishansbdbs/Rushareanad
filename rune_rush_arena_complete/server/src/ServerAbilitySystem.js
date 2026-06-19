import { getAbility } from "../../shared/abilities.js";

export class ServerAbilitySystem {
  use(player, match) {
    if (player.abilityCooldown > 0) return false;
    const ability = getAbility(player.abilityId);
    player.abilityCooldown = ability.cooldown * (match.modifier?.effects.cooldownMultiplier ?? 1) * (match.settings.cooldownMultiplier || 1);
    player.abilityUses += 1;
    match.events.push({ message: `${player.name} used ${ability.name}`, tone: "ability" });
    if (ability.id === "blink-dash") this.blink(player, match);
    if (ability.id === "shockwave-pulse") this.shockwave(player, match);
    if (ability.id === "rune-magnet") player.effects.push({ type: "magnet", remaining: ability.duration });
    if (ability.id === "ghost-veil") player.effects.push({ type: "ghost", remaining: ability.duration });
    if (ability.id === "time-snare") match.hazards.push({ id: `snare-${Date.now()}-${player.id}`, ownerId: player.id, type: "snare", x: player.x, z: player.z, radius: 3.3, active: true, ttl: ability.duration });
    if (ability.id === "crown-leap") this.leap(player, match);
    return true;
  }

  update(match, dt) {
    match.players.forEach((player) => {
      player.effects.forEach((effect) => {
        effect.remaining -= dt;
      });
      player.effects = player.effects.filter((effect) => effect.remaining > 0);
    });
    match.hazards.forEach((hazard) => {
      if (hazard.ttl != null) hazard.ttl -= dt;
    });
    match.hazards = match.hazards.filter((hazard) => hazard.ttl == null || hazard.ttl > 0);
    match.players.forEach((player) => {
      match.hazards.forEach((hazard) => {
        if (hazard.type !== "snare" || hazard.ownerId === player.id) return;
        if (Math.hypot(player.x - hazard.x, player.z - hazard.z) < hazard.radius && !player.effects.some((effect) => effect.type === "snared")) {
          player.effects.push({ type: "snared", remaining: 1.2 });
        }
      });
    });
  }

  blink(player, match) {
    const dirX = player.vx || -Math.sin(player.yaw);
    const dirZ = player.vz || -Math.cos(player.yaw);
    const length = Math.max(0.01, Math.hypot(dirX, dirZ));
    let targetX = player.x + (dirX / length) * 8.2;
    let targetZ = player.z + (dirZ / length) * 8.2;
    const limit = match.layout.radius - 1.5;
    const dist = Math.hypot(targetX, targetZ);
    if (dist > limit) {
      targetX = (targetX / dist) * limit;
      targetZ = (targetZ / dist) * limit;
    }
    if (!match.layout.pillars.some((pillar) => Math.hypot(targetX - pillar.x, targetZ - pillar.z) < pillar.radius + 1.4)) {
      player.x = targetX;
      player.z = targetZ;
    }
  }

  shockwave(player, match) {
    match.players.forEach((other) => {
      if (other.id === player.id) return;
      const dx = other.x - player.x;
      const dz = other.z - player.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 7.5) {
        const multiplier = match.modifier?.effects.knockbackMultiplier ?? 1;
        other.vx += (dx / Math.max(distance, 0.1)) * 15 * multiplier;
        other.vz += (dz / Math.max(distance, 0.1)) * 15 * multiplier;
        player.score += 2;
        player.roundScore += 2;
      }
    });
  }

  leap(player, match) {
    const dirX = player.vx || -Math.sin(player.yaw);
    const dirZ = player.vz || -Math.cos(player.yaw);
    const length = Math.max(0.01, Math.hypot(dirX, dirZ));
    player.vx += (dirX / length) * 16;
    player.vz += (dirZ / length) * 16;
    const landingX = player.x + (dirX / length) * 5;
    const landingZ = player.z + (dirZ / length) * 5;
    match.runes.forEach((rune) => {
      if (Math.hypot(rune.x - landingX, rune.z - landingZ) < 3.2) {
        rune.x += (landingX - rune.x) * 0.35;
        rune.z += (landingZ - rune.z) * 0.35;
      }
    });
  }
}
