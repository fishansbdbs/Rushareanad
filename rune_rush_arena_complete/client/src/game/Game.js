import * as THREE from "three";
import { ABILITIES } from "shared/abilities.js";
import { ARENAS } from "shared/arenas.js";
import { BOT_NAMES, DEFAULT_MATCH_SETTINGS, MAX_PLAYERS, PLAYER_COLORS, ROUND_STATES } from "shared/constants.js";
import { RUNE_TYPES } from "shared/scoring.js";
import { createRng, choice } from "shared/random.js";
import { GameState } from "./GameState.js";
import { InputManager } from "./InputManager.js";
import { SaveManager } from "./SaveManager.js";
import { AudioManager } from "./AudioManager.js";
import { CameraController } from "./CameraController.js";
import { ArenaManager } from "../arena/ArenaManager.js";
import { RoundGenerator } from "../arena/RoundGenerator.js";
import { ModifierWheel } from "../arena/ModifierWheel.js";
import { RuneSpawner } from "../arena/RuneSpawner.js";
import { HazardSystem } from "../arena/HazardSystem.js";
import { Player } from "../player/Player.js";
import { PlayerController } from "../player/PlayerController.js";
import { BotController } from "../player/BotController.js";
import { AbilitySystem } from "../player/AbilitySystem.js";
import { NetworkClient } from "../net/NetworkClient.js";
import { MainMenu } from "../ui/MainMenu.js";
import { HUD } from "../ui/HUD.js";
import { LobbyUI } from "../ui/LobbyUI.js";
import { ModifierWheelUI } from "../ui/ModifierWheelUI.js";
import { PatchNotesUI } from "../ui/PatchNotesUI.js";
import { SettingsUI } from "../ui/SettingsUI.js";
import { ResultsUI } from "../ui/ResultsUI.js";

export class Game {
  constructor(root) {
    this.root = root;
    this.root.className = "game-root";
    this.root.innerHTML = `
      <div class="scene-layer"></div>
      <div class="label-layer"></div>
      <div class="training-layer hidden"></div>
      <div class="hud-layer hidden"></div>
      <div class="menu-layer"></div>
      <div class="lobby-layer hidden"></div>
      <div class="modal-layer hidden"></div>
      <div class="wheel-layer hidden"></div>
      <div class="results-layer hidden"></div>
    `;

    this.sceneLayer = this.root.querySelector(".scene-layer");
    this.labelLayer = this.root.querySelector(".label-layer");
    this.trainingLayer = this.root.querySelector(".training-layer");
    this.hudRoot = this.root.querySelector(".hud-layer");
    this.menuRoot = this.root.querySelector(".menu-layer");
    this.lobbyRoot = this.root.querySelector(".lobby-layer");
    this.modalRoot = this.root.querySelector(".modal-layer");
    this.wheelRoot = this.root.querySelector(".wheel-layer");
    this.resultsRoot = this.root.querySelector(".results-layer");

    this.save = new SaveManager();
    this.audio = new AudioManager(this.save);
    this.state = new GameState();
    this.networkStatus = { connected: false, available: false, message: "Checking server...", ping: 0 };
    this.fps = 60;
    this.lastFrame = performance.now();
    this.currentLayout = null;
    this.matchSeed = "";
    this.effects = [];
    this.popups = [];
    this.playerMeshes = new Map();
    this.runeMeshes = new Map();
    this.labels = new Map();
    this.crownDropTimer = 0;
    this.swapTimer = 15;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.sceneLayer.append(this.renderer.domElement);
    this.renderer.domElement.className = "game-canvas";

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 180);
    this.camera.position.set(0, 14, 18);
    this.ambient = new THREE.HemisphereLight(0x8ea5ff, 0x101018, 1.1);
    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    this.keyLight.position.set(-12, 18, 9);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.scene.add(this.ambient, this.keyLight);

    this.input = new InputManager(this.renderer.domElement);
    this.cameraController = new CameraController(this.camera, this.save);
    this.arenaManager = new ArenaManager(this.scene);
    this.roundGenerator = new RoundGenerator();
    this.modifierWheel = new ModifierWheel();
    this.runeSpawner = new RuneSpawner();
    this.hazardSystem = new HazardSystem();
    this.playerController = new PlayerController();
    this.abilitySystem = new AbilitySystem();
    this.botController = new BotController(this.playerController, this.abilitySystem);

    this.mainMenu = new MainMenu(this.menuRoot, this.save);
    this.hud = new HUD(this.hudRoot);
    this.lobbyUI = new LobbyUI(this.lobbyRoot);
    this.wheelUI = new ModifierWheelUI(this.wheelRoot, this.audio, this.modifierWheel);
    this.patchNotesUI = new PatchNotesUI();
    this.settingsUI = new SettingsUI();
    this.resultsUI = new ResultsUI(this.resultsRoot);
    this.network = new NetworkClient({
      onStatus: (status) => {
        this.networkStatus = status;
        this.updateMenuStatus(status);
      },
      onRoomUpdate: (room) => this.showLobby(room),
      onSnapshot: (snapshot) => this.handleOnlineSnapshot(snapshot),
      onEvent: (event) => this.state.addEvent(event.message, event.tone || "info"),
      onError: (message) => {
        this.showToast(message, "warn");
        if (this.state.mode === "online-connecting") this.showMainMenu("online-error");
      }
    });

    this.renderer.domElement.addEventListener("click", () => {
      if (this.state.phase === ROUND_STATES.PLAYING) this.input.requestPointerLock();
      this.audio.ensureContext();
    });
    window.addEventListener("resize", () => this.resize());
    this.resize();
    this.showPreviewArena();
    this.showMainMenu("startup");
    this.network.checkHealth();
    this.loop(performance.now());
  }

  resize() {
    const width = this.root.clientWidth || window.innerWidth;
    const height = this.root.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  showPreviewArena() {
    const preview = this.roundGenerator.create({
      matchSeed: "menu-preview",
      round: 1,
      settings: { ...DEFAULT_MATCH_SETTINGS, arenaId: this.save.data.favoriteArena, randomArena: this.save.data.favoriteArena === "random" }
    });
    this.currentLayout = preview.layout;
    this.state.arena = preview.arena;
    this.state.modifier = preview.modifier;
    this.cameraController.setLayout(preview.layout);
    this.arenaManager.build(preview.layout);
    this.applyArenaLighting(preview.arena);
  }

  showMainMenu(reason = "unknown") {
    this.state.mode = "menu";
    this.state.phase = ROUND_STATES.LOBBY;
    this.hud.hide();
    this.lobbyUI.hide();
    this.resultsUI.hide();
    this.trainingLayer.classList.add("hidden");
    this.modalRoot.classList.add("hidden");
    this.clearDynamicMeshes();
    this.showPreviewArena();
    this.mainMenu.show({
      status: this.networkStatus,
      callbacks: {
        localRush: () => this.startLocalMode("local-rush"),
        botPractice: () => this.startLocalMode("bot-practice"),
        training: () => this.startLocalMode("training"),
        playOnline: () => this.hostOnlineRoom(),
        joinOnline: (code) => this.joinOnlineRoom(code),
        patchNotes: () => this.showModal(this.patchNotesUI.render()),
        settings: () => this.showSettings(),
        howTo: () => this.showInfo("How To Play", howToCopy()),
        credits: () => this.showInfo("Credits", creditsCopy())
      }
    });
  }

  updateMenuStatus(status) {
    const statusEl = this.menuRoot.querySelector(".server-status");
    if (!statusEl || this.menuRoot.classList.contains("hidden")) return;
    statusEl.textContent = status?.message || "Checking online server...";
    statusEl.classList.toggle("online", Boolean(status?.available));
    statusEl.classList.toggle("offline", !status?.available);
  }

  showSettings() {
    this.showModal(this.settingsUI.render(this.save));
    this.modalRoot.querySelectorAll("[data-setting]").forEach((input) => {
      input.addEventListener("input", () => {
        const id = input.dataset.setting;
        const value = input.type === "checkbox" ? input.checked : input.type === "range" ? Number(input.value) : input.value;
        this.save.save({ settings: { [id]: value } });
      });
    });
    this.modalRoot.querySelector('[data-action="fullscreen"]')?.addEventListener("click", () => this.root.requestFullscreen?.());
    this.modalRoot.querySelector('[data-action="reset-stats"]')?.addEventListener("click", () => {
      this.save.resetStats();
      this.showToast("Local stats reset.", "info");
    });
  }

  showInfo(title, body) {
    this.showModal(`
      <section class="screen-panel info-panel">
        <div class="panel-title"><span>${title}</span><button class="icon-button" data-action="menu" title="Back">x</button></div>
        ${body}
      </section>
    `);
  }

  showModal(html) {
    this.mainMenu.hide();
    this.modalRoot.classList.remove("hidden");
    this.modalRoot.innerHTML = html;
    this.modalRoot.querySelectorAll('[data-action="menu"]').forEach((button) => button.addEventListener("click", () => {
      this.modalRoot.classList.add("hidden");
      this.showMainMenu("modal-back");
    }));
  }

  profile() {
    const data = this.save.data;
    return {
      name: data.playerName.slice(0, 16) || "Rune Runner",
      color: data.favoriteColor,
      abilityId: data.favoriteAbility
    };
  }

  startLocalMode(mode) {
    this.audio.play("start");
    this.mainMenu.hide();
    this.modalRoot.classList.add("hidden");
    this.resultsUI.hide();
    this.clearDynamicMeshes();
    const settings = {
      ...DEFAULT_MATCH_SETTINGS,
      arenaId: this.save.data.favoriteArena,
      randomArena: this.save.data.favoriteArena === "random",
      roundSeconds: mode === "training" ? 9999 : DEFAULT_MATCH_SETTINGS.roundSeconds
    };
    const players = this.createLocalPlayers(mode, settings);
    this.matchSeed = `${mode}-${Date.now()}`;
    this.state.resetMatch({
      mode,
      settings,
      players,
      localPlayerId: players[0].id,
      seed: this.matchSeed
    });
    if (mode === "training") this.showTrainingControls();
    else this.trainingLayer.classList.add("hidden");
    this.hud.show();
    this.startNextRound();
  }

  createLocalPlayers(mode, settings) {
    const profile = this.profile();
    const players = [
      new Player({
        id: "local-player",
        name: profile.name,
        color: profile.color,
        abilityId: profile.abilityId,
        slot: 0
      })
    ];
    const botCount = mode === "training" ? 0 : settings.slots - 1;
    for (let i = 0; i < botCount; i += 1) {
      players.push(new Player({
        id: `bot-${i + 1}`,
        name: BOT_NAMES[i % BOT_NAMES.length],
        color: PLAYER_COLORS[(i + 1) % PLAYER_COLORS.length],
        abilityId: ABILITIES[(i + 1) % ABILITIES.length].id,
        isBot: true,
        slot: i + 1,
        difficulty: mode === "bot-practice" ? "normal" : settings.botDifficulty
      }));
    }
    return players;
  }

  async startNextRound() {
    this.resultsUI.hide();
    this.state.round += 1;
    const round = this.roundGenerator.create({
      matchSeed: this.matchSeed,
      round: this.state.round,
      settings: this.state.settings
    });
    this.currentLayout = round.layout;
    this.cameraController.setLayout(round.layout);
    this.state.beginRound(round);
    if (round.modifier.effects.chaosClock && !this.state.training) {
      const rng = createRng(`${round.seed}:clock`);
      const shift = Math.round((rng() > 0.5 ? 1 : -1) * (6 + rng() * 10));
      this.state.timeRemaining = Math.max(45, this.state.timeRemaining + shift);
      this.state.addEvent(`Chaos Clock shifted the round by ${shift > 0 ? "+" : ""}${shift}s.`, "warn", 3);
    }
    this.arenaManager.build(round.layout);
    this.applyArenaLighting(round.arena);
    this.runeSpawner.reset(round.seed);
    this.runeSpawner.seedInitial(this.state, round.layout);
    this.clearDynamicMeshes();
    this.crownDropTimer = 0;
    this.swapTimer = 13;

    if (!this.state.training && this.state.settings.modifiersEnabled) {
      await this.wheelUI.spin(round.seed, round.modifier, this.save.data.settings.reducedMotion);
    }
    if (this.state.mode !== "menu") {
      this.state.phase = ROUND_STATES.PLAYING;
      this.state.addEvent(`${round.modifier.name}: ${round.modifier.description}`, "ability", 4);
    }
  }

  applyArenaLighting(arena) {
    this.ambient.color.setHex(arena.lighting.ambient);
    this.keyLight.color.setHex(arena.lighting.key);
    this.keyLight.intensity = arena.lighting.intensity;
  }

  hostOnlineRoom() {
    this.state.mode = "online-connecting";
    this.state.phase = ROUND_STATES.LOBBY;
    this.mainMenu.hide();
    try {
      this.audio.play("join");
      this.network.connect();
      this.network.createRoom(this.profile(), {
        ...DEFAULT_MATCH_SETTINGS,
        arenaId: this.save.data.favoriteArena,
        randomArena: this.save.data.favoriteArena === "random"
      });
      this.showToast("Creating online room...", "info");
    } catch (error) {
      this.showToast(error.message || "Could not create online room.", "warn");
      this.showMainMenu("host-create-error");
    }
  }

  joinOnlineRoom(code) {
    const roomCode = String(code || "").trim().toUpperCase();
    if (!roomCode) {
      this.showToast("Enter a room code first.", "warn");
      return;
    }
    this.state.mode = "online-connecting";
    this.state.phase = ROUND_STATES.LOBBY;
    this.mainMenu.hide();
    try {
      this.audio.play("join");
      this.network.connect();
      this.network.joinRoom(roomCode, this.profile());
      this.showToast(`Joining ${roomCode}...`, "info");
    } catch (error) {
      this.showToast(error.message || "Could not join online room.", "warn");
      this.showMainMenu("join-error");
    }
  }

  showLobby(room) {
    this.state.mode = "online-room";
    this.state.roomCode = room.roomCode;
    this.state.localPlayerId = room.selfId;
    this.menuRoot.classList.add("hidden");
    this.modalRoot.classList.add("hidden");
    this.hud.hide();
    this.lobbyUI.show(room, {
      ready: () => this.network.setReady(!room.selfReady),
      start: () => this.network.startMatch(),
      menu: () => {
        this.network.disconnect();
        this.showMainMenu("lobby-close");
      }
    });
  }

  handleOnlineSnapshot(snapshot) {
    if (snapshot.layout) {
      const layoutChanged = this.currentLayout?.seed !== snapshot.roundSeed || this.state.arena?.id !== snapshot.arena?.id;
      this.currentLayout = { ...snapshot.layout, seed: snapshot.roundSeed, arena: snapshot.arena, modifier: snapshot.modifier };
      this.cameraController.setLayout(this.currentLayout);
      if (layoutChanged) {
        this.arenaManager.build(this.currentLayout);
        this.applyArenaLighting(snapshot.arena);
        this.clearDynamicMeshes();
      }
    }
    this.state.applySnapshot(snapshot);
    this.lobbyUI.hide();
    this.hud.show();
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000 || 0.016);
    this.lastFrame = now;
    this.fps = Math.round(1 / Math.max(dt, 0.001));
    this.update(dt);
    this.render();
    requestAnimationFrame((time) => this.loop(time));
  }

  update(dt) {
    const input = this.input.getInput();
    this.state.updateEvents(dt);
    this.updatePopups(dt);
    this.updateVisualEffects(dt);
    this.arenaManager.update(dt, this.state.hazards);

    if (this.state.mode === "menu") {
      this.camera.position.x = Math.sin(performance.now() * 0.00012) * 8;
      this.camera.position.y = 13;
      this.camera.position.z = 19;
      this.camera.lookAt(0, 0, 0);
      return;
    }

    if (input.pause && this.state.phase === ROUND_STATES.PLAYING) {
      this.showMainMenu("pause");
      return;
    }

    if (this.state.online) {
      this.network.sendInput(input);
      if (input.ability) this.network.useAbility();
      this.cameraController.update(this.state.localPlayer, input, dt);
      this.hud.update(this.state, this.fps, this.networkStatus);
      return;
    }

    if (this.state.phase !== ROUND_STATES.PLAYING || !this.currentLayout) {
      this.cameraController.update(this.state.localPlayer, input, dt);
      return;
    }

    const player = this.state.localPlayer;
    this.playerController.update(player, input, this.state, this.currentLayout, dt, this.audio);
    if (input.ability) {
      this.abilitySystem.use(player, this.state, this.currentLayout, this.audio, (...args) => this.addEffect(...args));
    }
    if (input.ping) {
      if (this.state.training) this.state.runes.push(this.runeSpawner.createRune(this.state, this.currentLayout));
      else this.state.addEvent(`${player.name}: over here!`, "info", 1.4);
    }

    this.botController.update(this.state, this.currentLayout, dt, this.audio, (...args) => this.addEffect(...args));
    this.hazardSystem.update(this.state, dt);
    this.abilitySystem.updateEffects(this.state, dt);
    this.applyRoundModifierSystems(dt);
    this.runeSpawner.update(this.state, this.currentLayout, dt);
    this.state.players.forEach((actor) => this.runeSpawner.collect(this.state, actor, actor.id === player.id ? this.audio : null, (...args) => this.addPopup(...args)));
    this.cameraController.update(player, input, dt);
    if (!this.state.training) {
      this.state.timeRemaining -= dt;
      if (this.state.timeRemaining <= 0 || this.state.players.some((actor) => actor.score >= this.state.settings.scoreLimit)) {
        this.endRound();
      }
    }
    this.hud.update(this.state, this.fps, this.networkStatus);
  }

  applyRoundModifierSystems(dt) {
    const effects = this.state.modifier?.effects || {};
    if (effects.shrinkingZone && !this.state.training) {
      const safeRadius = Math.max(9, this.currentLayout.radius - (this.state.settings.roundSeconds - this.state.timeRemaining) * 0.12);
      this.state.players.forEach((player) => {
        const distance = Math.hypot(player.x, player.z);
        if (distance > safeRadius) {
          player.vx += (-player.x / distance) * dt * 9;
          player.vz += (-player.z / distance) * dt * 9;
        }
      });
    }
    if (effects.swapStorm) {
      this.swapTimer -= dt;
      if (this.swapTimer <= 0 && this.state.players.length > 1) {
        const rng = createRng(`${this.state.roundSeed}:swap:${Math.floor(performance.now() / 1000)}`);
        const a = choice(rng, this.state.players);
        const b = choice(rng, this.state.players.filter((player) => player.id !== a.id));
        const ax = a.x;
        const az = a.z;
        a.x = b.x;
        a.z = b.z;
        b.x = ax;
        b.z = az;
        this.state.addEvent("Swap Storm switched two runners!", "warn", 2);
        this.swapTimer = 18;
      }
    }
    if (effects.crownChase) {
      this.crownDropTimer -= dt;
      if (this.crownDropTimer <= 0 && this.state.scoreboard[0]) {
        const leader = this.state.players.find((player) => player.id === this.state.scoreboard[0].id);
        if (leader) {
          const rune = this.runeSpawner.createRune(this.state, this.currentLayout);
          rune.type = "small";
          rune.color = "#ffd451";
          rune.x = leader.x;
          rune.z = leader.z;
          this.state.runes.push(rune);
        }
        this.crownDropTimer = 4;
      }
    }
  }

  endRound() {
    this.state.phase = ROUND_STATES.ROUND_RESULTS;
    this.audio.play("roundEnd");
    const leader = this.state.scoreboard[0];
    if (leader) {
      const player = this.state.players.find((item) => item.id === leader.id);
      player.score += 15;
      player.roundScore += 15;
      this.state.addEvent(`${player.name} wins the round bonus!`, "gold", 4);
    }
    if (this.state.round >= this.state.settings.rounds || this.state.players.some((player) => player.score >= this.state.settings.scoreLimit)) {
      this.endMatch();
      return;
    }
    this.resultsUI.showRound(this.state, () => this.startNextRound());
    this.resultsRoot.querySelector('[data-action="menu"]')?.addEventListener("click", () => this.showMainMenu("round-results-menu"));
  }

  endMatch() {
    this.state.phase = ROUND_STATES.MATCH_RESULTS;
    this.audio.play("victory");
    const local = this.state.localPlayer;
    const winner = this.state.scoreboard[0];
    this.save.updateStats({
      totalMatchesPlayed: this.save.data.stats.totalMatchesPlayed + 1,
      totalWins: this.save.data.stats.totalWins + (winner?.id === local?.id ? 1 : 0),
      totalRunesCollected: this.save.data.stats.totalRunesCollected + (local?.runes || 0),
      totalGoldenRunesCollected: this.save.data.stats.totalGoldenRunesCollected + (local?.goldenRunes || 0),
      highestScore: Math.round(local?.score || 0)
    });
    this.resultsUI.showMatch(
      this.state,
      () => this.startLocalMode(this.state.mode === "training" ? "local-rush" : this.state.mode),
      () => this.showMainMenu("match-change-ability"),
      () => this.showMainMenu("match-main-menu")
    );
  }

  render() {
    this.syncPlayerMeshes();
    this.syncRuneMeshes();
    this.updateLabels();
    this.renderer.render(this.scene, this.camera);
  }

  syncPlayerMeshes() {
    const active = new Set(this.state.players.map((player) => player.id));
    this.playerMeshes.forEach((group, id) => {
      if (!active.has(id)) {
        this.scene.remove(group);
        this.playerMeshes.delete(id);
        this.labels.get(id)?.remove();
        this.labels.delete(id);
      }
    });
    this.state.players.forEach((player) => {
      let group = this.playerMeshes.get(player.id);
      if (!group) {
        group = this.createPlayerMesh(player);
        this.playerMeshes.set(player.id, group);
        this.scene.add(group);
      }
      const size = this.state.modifier?.effects.sizeMultiplier || 1;
      group.position.set(player.x, 0.05, player.z);
      group.rotation.y = player.yaw || 0;
      group.scale.setScalar(size);
      group.userData.body.material.color.set(player.color);
      group.userData.body.material.emissive.set(player.color);
      group.userData.body.material.opacity = player.effects?.some((effect) => effect.type === "ghost") ? 0.42 : 1;
      group.userData.body.material.transparent = group.userData.body.material.opacity < 1;
      group.userData.crown.visible = this.state.scoreboard[0]?.id === player.id && this.state.phase === ROUND_STATES.PLAYING;
      group.userData.trail.material.opacity = player.dashCooldown > 1.4 ? 0.55 : 0.18;
    });
  }

  createPlayerMesh(player) {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({
      color: player.color,
      emissive: player.color,
      emissiveIntensity: 0.32,
      roughness: 0.38,
      metalness: 0.12
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.1, 6, 12), material);
    body.position.y = 1.05;
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), material.clone());
    head.position.y = 2.05;
    head.castShadow = true;
    group.add(head);

    const glow = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.035, 8, 32),
      new THREE.MeshBasicMaterial({ color: player.color, transparent: true, opacity: 0.7 })
    );
    glow.rotation.x = Math.PI / 2;
    glow.position.y = 0.08;
    group.add(glow);

    const trail = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 1.7, 12),
      new THREE.MeshBasicMaterial({ color: player.color, transparent: true, opacity: 0.2, depthWrite: false })
    );
    trail.position.set(0, 0.35, 0.95);
    trail.rotation.x = Math.PI / 2;
    group.add(trail);

    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 0.5, 5),
      new THREE.MeshStandardMaterial({ color: "#ffd451", emissive: "#ffd451", emissiveIntensity: 0.7 })
    );
    crown.position.y = 2.75;
    crown.visible = false;
    group.add(crown);
    group.userData = { body, crown, trail };
    return group;
  }

  syncRuneMeshes() {
    const active = new Set(this.state.runes.map((rune) => rune.id));
    this.runeMeshes.forEach((mesh, id) => {
      if (!active.has(id)) {
        this.scene.remove(mesh);
        mesh.traverse?.((object) => {
          object.geometry?.dispose?.();
          object.material?.dispose?.();
        });
        this.runeMeshes.delete(id);
      }
    });
    this.state.runes.forEach((rune) => {
      let group = this.runeMeshes.get(rune.id);
      if (!group) {
        group = this.createRuneMesh(rune);
        this.runeMeshes.set(rune.id, group);
        this.scene.add(group);
      }
      group.position.set(rune.x, rune.y, rune.z);
      group.rotation.y = rune.spin;
      group.rotation.x = Math.sin(rune.age * 2) * 0.25;
      const pulse = 1 + Math.sin(rune.age * 5) * 0.08;
      group.scale.setScalar(pulse);
      group.userData.core.material.opacity = rune.fading ? 0.25 : 0.95;
    });
  }

  createRuneMesh(rune) {
    const group = new THREE.Group();
    const type = RUNE_TYPES[rune.type] || RUNE_TYPES.small;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(type.radius * 1.25, 1),
      new THREE.MeshStandardMaterial({
        color: rune.color,
        emissive: rune.color,
        emissiveIntensity: rune.type === "golden" ? 1.8 : 1.1,
        transparent: true,
        opacity: 0.95,
        roughness: 0.2,
        metalness: 0.15
      })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(type.radius * 1.65, 0.025, 8, 28),
      new THREE.MeshBasicMaterial({ color: rune.color, transparent: true, opacity: 0.75 })
    );
    ring.rotation.x = Math.PI / 2;
    group.add(core, ring);
    if (rune.type === "large" || rune.type === "golden") {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.12, 5.5, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: rune.color, transparent: true, opacity: 0.18, depthWrite: false })
      );
      beam.position.y = 2.5;
      group.add(beam);
    }
    group.userData.core = core;
    return group;
  }

  addEffect(type, x, z, color, duration = 0.8, playerId = null, extra = {}) {
    let mesh;
    if (type === "blink" && extra.x2 != null) {
      const points = [new THREE.Vector3(x, 0.35, z), new THREE.Vector3(extra.x2, 0.35, extra.z2)];
      mesh = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 }));
    } else {
      const radius = type === "pulse" ? 0.5 : type === "snare" ? 3.3 : 1.1;
      mesh = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.06, 8, 64),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false })
      );
      mesh.rotation.x = Math.PI / 2;
    }
    mesh.position.set(x, 0.12, z);
    this.scene.add(mesh);
    this.effects.push({ mesh, type, duration, remaining: duration, playerId });
  }

  updateVisualEffects(dt) {
    this.effects.forEach((effect) => {
      effect.remaining -= dt;
      const t = Math.max(0, effect.remaining / effect.duration);
      if (effect.playerId) {
        const player = this.state.players.find((item) => item.id === effect.playerId);
        if (player) effect.mesh.position.set(player.x, 0.12, player.z);
      }
      effect.mesh.scale.setScalar(1 + (1 - t) * (effect.type === "pulse" ? 8 : 1.5));
      if (effect.mesh.material) effect.mesh.material.opacity = t * 0.8;
    });
    this.effects = this.effects.filter((effect) => {
      if (effect.remaining > 0) return true;
      this.scene.remove(effect.mesh);
      effect.mesh.geometry?.dispose?.();
      effect.mesh.material?.dispose?.();
      return false;
    });
  }

  addPopup(text, x, z, color = "#ffffff") {
    const element = document.createElement("div");
    element.className = "score-popup";
    element.textContent = text;
    element.style.color = color;
    this.labelLayer.append(element);
    this.popups.push({ element, x, y: 1.7, z, ttl: 1.1 });
  }

  updatePopups(dt) {
    this.popups.forEach((popup) => {
      popup.ttl -= dt;
      popup.y += dt * 1.2;
      this.projectElement(popup.element, popup.x, popup.y, popup.z);
      popup.element.style.opacity = Math.max(0, popup.ttl).toFixed(2);
    });
    this.popups = this.popups.filter((popup) => {
      if (popup.ttl > 0) return true;
      popup.element.remove();
      return false;
    });
  }

  updateLabels() {
    this.state.players.forEach((player) => {
      let label = this.labels.get(player.id);
      if (!label) {
        label = document.createElement("div");
        label.className = "name-tag";
        this.labelLayer.append(label);
        this.labels.set(player.id, label);
      }
      label.innerHTML = `<span style="--player:${player.color}"></span>${player.name}`;
      this.projectElement(label, player.x, 2.95, player.z);
      const distance = Math.hypot(this.camera.position.x - player.x, this.camera.position.z - player.z);
      label.style.opacity = this.state.modifier?.effects.fogMultiplier && distance > 20 ? "0.35" : "1";
    });
  }

  projectElement(element, x, y, z) {
    const vector = new THREE.Vector3(x, y, z).project(this.camera);
    const width = this.root.clientWidth || window.innerWidth;
    const height = this.root.clientHeight || window.innerHeight;
    element.style.transform = `translate(-50%, -50%) translate(${((vector.x + 1) / 2) * width}px, ${((-vector.y + 1) / 2) * height}px)`;
    element.style.display = vector.z > 1 ? "none" : "block";
  }

  clearDynamicMeshes() {
    this.playerMeshes.forEach((mesh) => this.scene.remove(mesh));
    this.runeMeshes.forEach((mesh) => this.scene.remove(mesh));
    this.effects.forEach((effect) => this.scene.remove(effect.mesh));
    this.playerMeshes.clear();
    this.runeMeshes.clear();
    this.effects = [];
    this.labels.forEach((label) => label.remove());
    this.labels.clear();
    this.popups.forEach((popup) => popup.element.remove());
    this.popups = [];
  }

  showTrainingControls() {
    this.trainingLayer.classList.remove("hidden");
    this.trainingLayer.innerHTML = `
      <div class="training-tools">
        <button data-training="spawn">Spawn Rune</button>
        <button data-training="hazards">Toggle Hazards</button>
        <button data-training="debug">Toggle Debug</button>
      </div>
    `;
    this.trainingLayer.querySelector('[data-training="spawn"]').addEventListener("click", () => {
      this.state.runes.push(this.runeSpawner.createRune(this.state, this.currentLayout));
    });
    this.trainingLayer.querySelector('[data-training="hazards"]').addEventListener("click", () => {
      this.state.settings.hazardsEnabled = !this.state.settings.hazardsEnabled;
      this.state.hazards.forEach((hazard) => {
        hazard.active = this.state.settings.hazardsEnabled && hazard.type !== "blessing";
      });
      this.showToast(`Hazards ${this.state.settings.hazardsEnabled ? "enabled" : "disabled"}.`, "info");
    });
    this.trainingLayer.querySelector('[data-training="debug"]').addEventListener("click", () => {
      this.root.classList.toggle("debug-hitboxes");
    });
  }

  showToast(message, tone = "info") {
    this.state.addEvent(message, tone, 3);
    this.hud.update(this.state, this.fps, this.networkStatus);
  }
}

function howToCopy() {
  return `
    <div class="copy-block">
      <p>WASD moves, mouse rotates the third-person camera, Shift sprints, Space dashes, and E uses your selected ability.</p>
      <p>Collect small, medium, large, golden, and chaos runes. Each round begins with a modifier wheel that changes movement, scoring, hazards, fog, or rune behavior.</p>
      <p>Online rooms use the Render Socket.IO server. If it is disconnected, Local Rush, Bot Practice, and Training Grounds still work.</p>
    </div>
  `;
}

function creditsCopy() {
  return `
    <div class="copy-block">
      <p>Rune Rush Arena uses generated Three.js geometry, procedural materials, DOM UI, and Web Audio API sounds.</p>
      <p>No paid APIs or copyrighted assets are required.</p>
    </div>
  `;
}
