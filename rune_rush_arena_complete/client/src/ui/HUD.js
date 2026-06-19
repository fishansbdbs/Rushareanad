import { getAbility } from "shared/abilities.js";

export class HUD {
  constructor(root) {
    this.root = root;
    this.visible = false;
  }

  show() {
    this.visible = true;
    this.root.classList.remove("hidden");
  }

  hide() {
    this.visible = false;
    this.root.classList.add("hidden");
  }

  update(state, fps, networkStatus) {
    if (!this.visible || !state.localPlayer) return;
    const player = state.localPlayer;
    const ability = getAbility(player.abilityId);
    const cooldown = Math.ceil(player.abilityCooldown || 0);
    const timer = Number.isFinite(state.timeRemaining) ? formatTime(state.timeRemaining) : "∞";
    const scoreboard = state.scoreboard.map((entry) => `
      <li style="--player:${entry.color}">
        <span>${entry.rank}. ${entry.name}</span>
        <strong>${Math.round(entry.score)}</strong>
      </li>
    `).join("");
    const events = state.events.slice(-4).map((event) => `<div class="event ${event.tone}">${event.text}</div>`).join("");
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-chip"><span>Round</span><strong>${state.training ? "Training" : `${state.round}/${state.settings.rounds}`}</strong></div>
        <div class="hud-chip timer"><span>Timer</span><strong>${timer}</strong></div>
        <div class="hud-chip"><span>Arena</span><strong>${state.arena?.shortName || state.arena?.name || "Arena"}</strong></div>
        <div class="hud-chip modifier"><span>Modifier</span><strong>${state.modifier?.name || "None"}</strong></div>
        ${state.roomCode ? `<div class="hud-chip"><span>Room</span><strong>${state.roomCode}</strong></div>` : ""}
      </div>
      <ol class="scoreboard">${scoreboard}</ol>
      <div class="hud-bottom">
        <div class="ability-meter" style="--accent:${ability.color}">
          <span class="ability-icon">${ability.icon}</span>
          <div>
            <strong>${ability.name}</strong>
            <small>${cooldown > 0 ? `${cooldown}s cooldown` : "Ready - E"}</small>
          </div>
        </div>
        <div class="dash-meter"><strong>Dash</strong><small>${player.dashCooldown > 0 ? `${player.dashCooldown.toFixed(1)}s` : "Space"}</small></div>
        <div class="net-meter"><strong>${networkStatus?.connected ? `${networkStatus.ping}ms` : "Local"}</strong><small>${fps} FPS</small></div>
      </div>
      <div class="event-stack">${events}</div>
    `;
  }
}

function formatTime(value) {
  const safe = Math.max(0, Math.ceil(value));
  const minutes = Math.floor(safe / 60);
  const seconds = String(safe % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}
