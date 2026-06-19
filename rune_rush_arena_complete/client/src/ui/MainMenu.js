import { GAME_VERSION, PLAYER_COLORS } from "shared/constants.js";
import { AbilitySelectUI } from "./AbilitySelectUI.js";
import { ArenaSelectUI } from "./ArenaSelectUI.js";
import { PATCH_NOTES } from "../data/patchNotes.js";

export class MainMenu {
  constructor(root, saveManager) {
    this.root = root;
    this.saveManager = saveManager;
    this.abilitySelect = new AbilitySelectUI();
    this.arenaSelect = new ArenaSelectUI();
  }

  show({ status, callbacks }) {
    const save = this.saveManager.data;
    this.root.classList.remove("hidden");
    this.root.innerHTML = `
      <main class="main-menu">
        <section class="brand-panel">
          <div class="version-pill">v${GAME_VERSION}</div>
          <h1>Rune Rush Arena</h1>
          <p>Collect glowing runes, dodge magical hazards, and outscore friends before the timer burns out.</p>
          <div class="server-status ${status?.available ? "online" : "offline"}">${status?.message || "Checking online server..."}</div>
          <button class="hero-play primary-button" data-action="play-online">Play Online</button>
          <div class="news-card">
            <strong>${PATCH_NOTES[0].title}</strong>
            <small>${PATCH_NOTES[0].summary}</small>
          </div>
        </section>
        <section class="screen-panel setup-panel">
          <div class="profile-grid">
            <label>
              <span>Name</span>
              <input data-profile="playerName" maxlength="16" value="${escapeHtml(save.playerName)}" />
            </label>
            <label>
              <span>Color</span>
              <div class="color-row">
                ${PLAYER_COLORS.map((color) => `
                  <button class="color-dot ${color === save.favoriteColor ? "selected" : ""}" data-color="${color}" style="--player:${color}" title="${color}"></button>
                `).join("")}
              </div>
            </label>
          </div>
          <h2>Ability</h2>
          ${this.abilitySelect.render(save.favoriteAbility)}
          <h2>Arena</h2>
          ${this.arenaSelect.render(save.favoriteArena)}
          <div class="menu-actions">
            <button class="primary-button" data-action="local-rush">Local Rush</button>
            <button class="secondary-button" data-action="bot-practice">Bot Practice</button>
            <button class="secondary-button" data-action="training">Training Grounds</button>
            <button class="secondary-button" data-action="patch-notes">Patch Notes</button>
            <button class="secondary-button" data-action="settings">Settings</button>
            <button class="secondary-button" data-action="how-to">How To Play</button>
            <button class="secondary-button" data-action="credits">Credits</button>
          </div>
          <div class="online-join">
            <input data-room-code placeholder="Room code" maxlength="5" />
            <button class="secondary-button" data-action="join-online">Join Room</button>
          </div>
        </section>
      </main>
    `;
    this.bind(callbacks);
  }

  bind(callbacks) {
    this.root.querySelector('[data-profile="playerName"]').addEventListener("input", (event) => {
      this.saveManager.save({ playerName: event.target.value || "Rune Runner" });
    });
    this.root.querySelectorAll("[data-color]").forEach((button) => {
      button.addEventListener("click", () => {
        this.saveManager.save({ favoriteColor: button.dataset.color });
        this.root.querySelectorAll("[data-color]").forEach((item) => item.classList.toggle("selected", item === button));
      });
    });
    this.root.querySelectorAll("[data-ability]").forEach((button) => {
      button.addEventListener("click", () => {
        this.saveManager.save({ favoriteAbility: button.dataset.ability });
        this.root.querySelectorAll("[data-ability]").forEach((item) => item.classList.toggle("selected", item === button));
      });
    });
    this.root.querySelectorAll("[data-arena]").forEach((button) => {
      button.addEventListener("click", () => {
        this.saveManager.save({ favoriteArena: button.dataset.arena });
        this.root.querySelectorAll("[data-arena]").forEach((item) => item.classList.toggle("selected", item === button));
      });
    });
    this.root.querySelector('[data-action="local-rush"]').addEventListener("click", callbacks.localRush);
    this.root.querySelector('[data-action="bot-practice"]').addEventListener("click", callbacks.botPractice);
    this.root.querySelector('[data-action="training"]').addEventListener("click", callbacks.training);
    this.root.querySelector('[data-action="play-online"]').addEventListener("click", callbacks.playOnline);
    this.root.querySelector('[data-action="join-online"]').addEventListener("click", () => callbacks.joinOnline(this.root.querySelector("[data-room-code]").value));
    this.root.querySelector('[data-action="patch-notes"]').addEventListener("click", callbacks.patchNotes);
    this.root.querySelector('[data-action="settings"]').addEventListener("click", callbacks.settings);
    this.root.querySelector('[data-action="how-to"]').addEventListener("click", callbacks.howTo);
    this.root.querySelector('[data-action="credits"]').addEventListener("click", callbacks.credits);
  }

  hide() {
    this.root.classList.add("hidden");
    this.root.innerHTML = "";
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]);
}
