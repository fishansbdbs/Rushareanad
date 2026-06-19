import { getAbility } from "shared/abilities.js";

export class AbilitySystem {
  use(player, state, layout, audio, addEffect) {
    const ability = getAbility(player.abilityId);
    const cooldownMultiplier = (state.modifier?.effects.cooldownMultiplier ?? 1) * (state.settings.cooldownMultiplier || 1);
    if (player.abilityCooldown > 0) return false;
    player.abilityCooldown = ability.cooldown * cooldownMultiplier;
    player.abilityUses += 1;
    audio?.play("ability");
    state.addEvent(`${player.name} used ${ability.name}`, "ability", 1.8);

    if (ability.id === "blink-dash") {
      this.blink(player, layout, addEffect, ability.color);
    } else if (ability.id === "shockwave-pulse") {
      this.shockwave(player, state, addEffect, ability.color);
    } else if (ability.id === "rune-magnet") {
      player.effects.push({ type: "magnet", remaining: ability.duration });
      addEffect?.("orbit", player.x, player.z, ability.color, ability.duration);
    } else if (ability.id === "ghost-veil") {
      player.effects.push({ type: "ghost", remaining: ability.duration });
      addEffect?.("veil", player.x, player.z, ability.color, ability.duration, player.id);
    } else if (ability.id === "time-snare") {
      this.snare(player, state, ability);
      addEffect?.("snare", player.x, player.z, ability.color, ability.duration);
    } else if (ability.id === "crown-leap") {
      this.leap(player, state, layout, addEffect, ability.color);
    }
    return true;
  }

  blink(player, layout, addEffect, color) {
    const startX = player.x;
    const startZ = player.z;
    const dirX = player.vx || -Math.sin(player.yaw);
    const dirZ = player.vz || -Math.cos(player.yaw);
    const length = Math.max(0.01, Math.hypot(dirX, dirZ));
    let targetX = player.x + (dirX / length) * 8.2;
    let targetZ = player.z + (dirZ / length) * 8.2;
    const limit = layout.radius - 1.5;
    const dist = Math.hypot(targetX, targetZ);
    if (dist > limit) {
      targetX = (targetX / dist) * limit;
      targetZ = (targetZ / dist) * limit;
    }
    layout.pillars.forEach((pillar) => {
      if (Math.hypot(targetX - pillar.x, targetZ - pillar.z) < pillar.radius + 1.4) {
        targetX = startX;
        targetZ = startZ;
      }
    });
    player.x = targetX;
    player.z = targetZ;
    addEffect?.("blink", startX, startZ, color, 0.7, null, { x2: targetX, z2: targetZ });
  }

  shockwave(player, state, addEffect, color) {
    state.players.forEach((other) => {
      if (other.id === player.id) return;
      const dx = other.x - player.x;
      const dz = other.z - player.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 7.5) {
        const multiplier = state.modifier?.effects.knockbackMultiplier ?? 1;
        other.vx += (dx / Math.max(distance, 0.1)) * 15 * multiplier;
        other.vz += (dz / Math.max(distance, 0.1)) * 15 * multiplier;
        player.score += 2;
        player.roundScore += 2;
      }
    });
    addEffect?.("pulse", player.x, player.z, color, 0.55);
  }

  snare(player, state, ability) {
    state.hazards.push({
      id: `snare-${Date.now()}-${player.id}`,
      ownerId: player.id,
      type: "snare",
      x: player.x,
      z: player.z,
      radius: 3.3,
      active: true,
      ttl: ability.duration
    });
  }

  leap(player, state, layout, addEffect, color) {
    const dirX = player.vx || -Math.sin(player.yaw);
    const dirZ = player.vz || -Math.cos(player.yaw);
    const length = Math.max(0.01, Math.hypot(dirX, dirZ));
    player.vx += (dirX / length) * 16;
    player.vz += (dirZ / length) * 16;
    const landingX = Math.max(-layout.radius, Math.min(layout.radius, player.x + (dirX / length) * 5));
    const landingZ = Math.max(-layout.radius, Math.min(layout.radius, player.z + (dirZ / length) * 5));
    state.runes.forEach((rune) => {
      if (Math.hypot(rune.x - landingX, rune.z - landingZ) < 3.2) {
        rune.x += (landingX - rune.x) * 0.35;
        rune.z += (landingZ - rune.z) * 0.35;
      }
    });
    addEffect?.("leap", landingX, landingZ, color, 0.65);
  }

  updateEffects(state, dt) {
    state.hazards.forEach((hazard) => {
      if (hazard.ttl != null) hazard.ttl -= dt;
    });
    state.hazards = state.hazards.filter((hazard) => hazard.ttl == null || hazard.ttl > 0);
    state.players.forEach((player) => {
      state.hazards.forEach((hazard) => {
        if (hazard.type !== "snare" || hazard.ownerId === player.id) return;
        if (Math.hypot(player.x - hazard.x, player.z - hazard.z) < hazard.radius) {
          if (!player.effects.some((effect) => effect.type === "snared")) {
            player.effects.push({ type: "snared", remaining: 1.2 });
          }
        }
      });
    });
  }
}
