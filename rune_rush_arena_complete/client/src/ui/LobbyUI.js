export class LobbyUI {
  constructor(root) {
    this.root = root;
    this.room = null;
  }

  show(room, callbacks) {
    this.room = room;
    this.root.classList.remove("hidden");
    const players = room.players || [];
    this.root.innerHTML = `
      <section class="screen-panel lobby-panel">
        <div class="panel-title">
          <span>Online Room ${room.roomCode}</span>
          <button class="icon-button" data-action="menu" title="Back">×</button>
        </div>
        <p class="status-copy">Share this room code with friends. Up to four players can join.</p>
        <div class="slot-grid">
          ${[0, 1, 2, 3].map((slot) => {
            const player = players[slot];
            return `
              <div class="player-slot ${player ? "filled" : ""}" style="--player:${player?.color || "#495071"}">
                <strong>${player?.name || "Open Slot"}</strong>
                <small>${player ? `${player.abilityName || player.abilityId} · ${player.ready ? "Ready" : "Not ready"}` : "Waiting"}</small>
              </div>
            `;
          }).join("")}
        </div>
        <div class="button-row">
          <button class="primary-button" data-action="ready">${room.selfReady ? "Unready" : "Ready"}</button>
          ${room.isHost ? `<button class="secondary-button" data-action="start">Start Match</button>` : ""}
        </div>
      </section>
    `;
    this.root.querySelector('[data-action="ready"]').addEventListener("click", callbacks.ready);
    this.root.querySelector('[data-action="menu"]').addEventListener("click", callbacks.menu);
    this.root.querySelector('[data-action="start"]')?.addEventListener("click", callbacks.start);
  }

  hide() {
    this.root.classList.add("hidden");
    this.root.innerHTML = "";
  }
}
