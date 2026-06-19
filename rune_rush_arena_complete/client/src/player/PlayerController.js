import { ARENA_RADIUS, PLAYER_RADIUS } from "shared/constants.js";

function normalize(x, z) {
  const length = Math.hypot(x, z);
  if (length < 0.001) return { x: 0, z: 0, length: 0 };
  return { x: x / length, z: z / length, length };
}

export class PlayerController {
  update(player, input, state, layout, dt, audio) {
    if (!player || !layout) return;
    player.yaw = input.yaw ?? player.yaw;
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.abilityCooldown = Math.max(0, player.abilityCooldown - dt);
    player.effects.forEach((effect) => {
      effect.remaining -= dt;
    });
    player.effects = player.effects.filter((effect) => effect.remaining > 0);

    const speedEffect = state.modifier?.effects.speedMultiplier ?? 1;
    const sizeEffect = state.modifier?.effects.sizeMultiplier ?? 1;
    const sprint = input.sprint ? 1.38 * (state.modifier?.effects.sprintMultiplier ?? 1) : 1;
    const hazardBoost = player.hazardSpeedBoost || 1;
    const ghostBoost = player.effects.some((effect) => effect.type === "ghost") ? 1.08 : 1;
    const snared = player.effects.some((effect) => effect.type === "snared") ? 0.58 : 1;
    const maxSpeed = 7.1 * speedEffect * sprint * hazardBoost * ghostBoost * snared;

    let localX = 0;
    let localZ = 0;
    if (input.forward) localZ -= 1;
    if (input.back) localZ += 1;
    if (input.left) localX -= 1;
    if (input.right) localX += 1;
    const direction = normalize(localX, localZ);
    const sin = Math.sin(player.yaw);
    const cos = Math.cos(player.yaw);
    const worldX = direction.x * cos - direction.z * sin;
    const worldZ = direction.x * sin + direction.z * cos;
    const accel = direction.length > 0 ? 34 : 18;
    const targetVx = worldX * maxSpeed;
    const targetVz = worldZ * maxSpeed;
    player.vx += (targetVx - player.vx) * Math.min(1, accel * dt);
    player.vz += (targetVz - player.vz) * Math.min(1, accel * dt);

    if (input.dash && player.dashCooldown <= 0) {
      const dashCooldown = 2.2 * (state.modifier?.effects.dashCooldownMultiplier ?? 1);
      const dashDirection = direction.length > 0 ? { x: worldX, z: worldZ } : { x: -Math.sin(player.yaw), z: -Math.cos(player.yaw) };
      player.vx += dashDirection.x * 18;
      player.vz += dashDirection.z * 18;
      player.dashCooldown = dashCooldown;
      audio?.play("dash");
    }

    player.x += player.vx * dt;
    player.z += player.vz * dt;
    this.resolveCollisions(player, layout, PLAYER_RADIUS * sizeEffect);
    if (Math.hypot(player.x, player.z) > (layout.radius || ARENA_RADIUS) + 2) {
      player.x = 0;
      player.z = 0;
      player.vx = 0;
      player.vz = 0;
      state.addEvent(`${player.name} was pulled back into the arena.`, "warn", 2);
    }
  }

  resolveCollisions(player, layout, radius) {
    const arenaLimit = (layout.radius || ARENA_RADIUS) - radius - 0.4;
    const distanceFromCenter = Math.hypot(player.x, player.z);
    if (distanceFromCenter > arenaLimit) {
      const nx = player.x / distanceFromCenter;
      const nz = player.z / distanceFromCenter;
      player.x = nx * arenaLimit;
      player.z = nz * arenaLimit;
      player.vx -= nx * Math.max(0, player.vx * nx + player.vz * nz) * 1.5;
      player.vz -= nz * Math.max(0, player.vx * nx + player.vz * nz) * 1.5;
    }

    layout.pillars.forEach((pillar) => {
      const dx = player.x - pillar.x;
      const dz = player.z - pillar.z;
      const distance = Math.hypot(dx, dz);
      const min = pillar.radius + radius;
      if (distance > 0 && distance < min) {
        const nx = dx / distance;
        const nz = dz / distance;
        player.x = pillar.x + nx * min;
        player.z = pillar.z + nz * min;
        const dot = player.vx * nx + player.vz * nz;
        if (dot < 0) {
          player.vx -= dot * nx;
          player.vz -= dot * nz;
        }
      }
    });
  }
}
