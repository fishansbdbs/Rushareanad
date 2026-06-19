export class HazardSystem {
  update(state, dt) {
    state.hazards.forEach((hazard) => {
      hazard.timer = (hazard.timer || 0) - dt;
      if (hazard.type === "heat" || hazard.type === "meteor") {
        if (hazard.timer <= 0) {
          hazard.active = !hazard.active;
          hazard.timer = hazard.active ? 1.2 : 2.5 + Math.random() * 2.5;
          if (hazard.active) state.addEvent(hazard.type === "meteor" ? "Meteor marks are flaring!" : "Ember vents are pulsing!", "warn", 1.6);
        }
      }
    });

    state.players.forEach((player) => {
      if (!player.alive) return;
      let speedBoost = 1;
      state.hazards.forEach((hazard) => {
        const distance = Math.hypot(player.x - hazard.x, player.z - hazard.z);
        if (distance > hazard.radius) return;
        if (hazard.type === "blessing") {
          speedBoost = Math.max(speedBoost, 1.18);
          return;
        }
        if (!hazard.active) return;
        const awayX = (player.x - hazard.x) / Math.max(distance, 0.01);
        const awayZ = (player.z - hazard.z) / Math.max(distance, 0.01);
        player.vx += awayX * dt * 14;
        player.vz += awayZ * dt * 14;
        player.score = Math.max(0, player.score - dt * 0.2);
      });
      player.hazardSpeedBoost = speedBoost;
    });
  }
}
