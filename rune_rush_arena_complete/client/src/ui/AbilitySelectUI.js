import { ABILITIES } from "shared/abilities.js";

export class AbilitySelectUI {
  render(selectedId) {
    return `
      <div class="card-grid ability-grid">
        ${ABILITIES.map((ability) => `
          <button class="select-card ability-card ${ability.id === selectedId ? "selected" : ""}" data-ability="${ability.id}">
            <span class="card-icon" style="--accent:${ability.color}">${ability.icon}</span>
            <strong>${ability.name}</strong>
            <small>${ability.description}</small>
            <span class="cooldown">${ability.cooldown}s</span>
          </button>
        `).join("")}
      </div>
    `;
  }
}
