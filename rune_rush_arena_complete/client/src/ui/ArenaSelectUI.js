import { ARENAS } from "shared/arenas.js";

export class ArenaSelectUI {
  render(selectedId) {
    return `
      <div class="card-grid arena-grid">
        ${ARENAS.map((arena) => `
          <button class="select-card arena-card ${arena.id === selectedId ? "selected" : ""}" data-arena="${arena.id}" style="--accent:${arena.palette.trim};--floor:${arena.palette.floor}">
            <span class="arena-swatch"></span>
            <strong>${arena.name}</strong>
            <small>${arena.description}</small>
            <em>${arena.preview}</em>
          </button>
        `).join("")}
        <button class="select-card arena-card ${selectedId === "random" ? "selected" : ""}" data-arena="random" style="--accent:#f2d27d;--floor:#151724">
          <span class="arena-swatch random"></span>
          <strong>Random Arena</strong>
          <small>Let each round pick its own magical battleground.</small>
          <em>Recommended for party matches.</em>
        </button>
      </div>
    `;
  }
}
