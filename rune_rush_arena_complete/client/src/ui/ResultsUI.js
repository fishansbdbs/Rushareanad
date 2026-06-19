export class ResultsUI {
  constructor(root) {
    this.root = root;
  }

  showRound(state, onContinue) {
    const winner = state.scoreboard[0];
    this.root.classList.remove("hidden");
    this.root.innerHTML = panel("Round Results", `
      <div class="winner-line">Round leader: <strong>${winner?.name || "Nobody yet"}</strong></div>
      ${scoreList(state)}
      <div class="button-row">
        <button class="primary-button" data-action="continue">Next Round</button>
        <button class="secondary-button" data-action="menu">Main Menu</button>
      </div>
    `);
    this.root.querySelector('[data-action="continue"]').addEventListener("click", onContinue);
  }

  showMatch(state, onRematch, onAbility, onMenu) {
    const winner = state.scoreboard[0];
    this.root.classList.remove("hidden");
    this.root.innerHTML = panel("Match Results", `
      <div class="winner-line">Final winner: <strong>${winner?.name || "No winner"}</strong></div>
      ${scoreList(state)}
      <div class="result-stats">
        <span>Total runes: ${state.players.reduce((sum, player) => sum + (player.runes || 0), 0)}</span>
        <span>Golden runes: ${state.players.reduce((sum, player) => sum + (player.goldenRunes || 0), 0)}</span>
        <span>Favorite modifier: ${state.modifier?.name || "None"}</span>
      </div>
      <div class="button-row">
        <button class="primary-button" data-action="rematch">Rematch</button>
        <button class="secondary-button" data-action="ability">Change Ability</button>
        <button class="secondary-button" data-action="menu">Main Menu</button>
      </div>
    `);
    this.root.querySelector('[data-action="rematch"]').addEventListener("click", onRematch);
    this.root.querySelector('[data-action="ability"]').addEventListener("click", onAbility);
    this.root.querySelector('[data-action="menu"]').addEventListener("click", onMenu);
  }

  hide() {
    this.root.classList.add("hidden");
    this.root.innerHTML = "";
  }
}

function panel(title, content) {
  return `
    <section class="screen-panel results-panel">
      <div class="panel-title"><span>${title}</span></div>
      ${content}
    </section>
  `;
}

function scoreList(state) {
  return `
    <ol class="result-list">
      ${state.scoreboard.map((entry) => `
        <li style="--player:${entry.color}">
          <span>${entry.rank}. ${entry.name}</span>
          <strong>${Math.round(entry.score)}</strong>
          <small>Round +${Math.round(entry.roundScore)} · Runes ${entry.runes}</small>
        </li>
      `).join("")}
    </ol>
  `;
}
