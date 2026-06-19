import { DEFAULT_MATCH_SETTINGS, MAX_PLAYERS } from "../../shared/constants.js";
import { getAbility } from "../../shared/abilities.js";
import { ServerPlayer } from "./ServerPlayer.js";
import { ServerMatch } from "./ServerMatch.js";

export class GameRoom {
  constructor({ roomCode, hostSocketId, profile, settings }) {
    this.roomCode = roomCode;
    this.hostSocketId = hostSocketId;
    this.settings = { ...DEFAULT_MATCH_SETTINGS, ...settings };
    this.players = new Map();
    this.match = null;
    this.createdAt = Date.now();
    this.addPlayer(hostSocketId, profile, true);
  }

  addPlayer(socketId, profile, host = false) {
    if (this.match) throw new Error("Match already started");
    for (const [id, player] of this.players.entries()) {
      if (!player.connected && !player.host) this.players.delete(id);
    }
    if (this.players.size >= MAX_PLAYERS) throw new Error("Room full");
    const cleanName = String(profile?.name || "").trim();
    if (!cleanName) throw new Error("Invalid name");
    const currentHost = this.players.get(this.hostSocketId);
    const shouldPromote = !currentHost || !currentHost.connected;
    const player = new ServerPlayer({
      id: socketId,
      socketId,
      name: cleanName,
      color: profile.color,
      abilityId: profile.abilityId,
      slot: this.players.size,
      host: host || shouldPromote
    });
    if (shouldPromote) {
      for (const existing of this.players.values()) existing.host = false;
      this.hostSocketId = socketId;
    }
    this.players.set(socketId, player);
    return player;
  }

  removePlayer(socketId) {
    const player = this.players.get(socketId);
    if (player) player.connected = false;
    if (socketId === this.hostSocketId) {
      const nextHuman = [...this.players.values()].find((item) => !item.isBot && item.connected);
      if (nextHuman) {
        for (const existing of this.players.values()) existing.host = false;
        nextHuman.host = true;
        this.hostSocketId = nextHuman.socketId;
      }
    }
  }

  setReady(socketId, ready) {
    const player = this.players.get(socketId);
    if (player) player.ready = Boolean(ready);
  }

  updateSettings(socketId, settings) {
    if (socketId !== this.hostSocketId || this.match) return;
    this.settings = { ...this.settings, ...settings };
  }

  start(socketId) {
    if (socketId !== this.hostSocketId) throw new Error("Only the host can start");
    if (this.players.size === 0) throw new Error("Room is empty");
    this.match = new ServerMatch(this);
  }

  setInput(socketId, input) {
    this.match?.setInput(socketId, input);
  }

  useAbility(socketId) {
    this.match?.useAbility(socketId);
  }

  update(dt) {
    this.match?.update(dt);
  }

  lobbyPayload(socketId) {
    const self = this.players.get(socketId);
    return {
      roomCode: this.roomCode,
      isHost: socketId === this.hostSocketId,
      selfId: socketId,
      selfReady: Boolean(self?.ready),
      settings: this.settings,
      players: [...this.players.values()].map((player) => ({
        ...player.publicView(),
        abilityName: getAbility(player.abilityId).name
      }))
    };
  }

  isEmpty() {
    return [...this.players.values()].every((player) => player.isBot || !player.connected);
  }
}
