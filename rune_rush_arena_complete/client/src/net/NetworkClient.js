import { io } from "socket.io-client";
import { NET } from "shared/netMessages.js";

export class NetworkClient {
  constructor({ onStatus, onRoomUpdate, onSnapshot, onEvent, onError }) {
    const localDefault = ["localhost", "127.0.0.1"].includes(window.location.hostname) ? "http://localhost:3000" : "";
    this.serverUrl = import.meta.env.VITE_SERVER_URL || localDefault;
    this.socket = null;
    this.status = {
      available: false,
      connected: false,
      message: this.serverUrl ? "Online server may take a moment to wake up." : "Online server URL is not configured. Local Rush is still playable.",
      ping: 0
    };
    this.callbacks = { onStatus, onRoomUpdate, onSnapshot, onEvent, onError };
  }

  async checkHealth() {
    if (!this.serverUrl) {
      this.emitStatus();
      return this.status;
    }
    const start = performance.now();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const response = await fetch(`${this.serverUrl.replace(/\/$/, "")}/health`, { signal: controller.signal });
      clearTimeout(timeout);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      this.status = {
        available: true,
        connected: Boolean(this.socket?.connected),
        message: "Online server reachable.",
        ping: Math.round(performance.now() - start)
      };
    } catch {
      this.status = {
        available: false,
        connected: false,
        message: "Online server disconnected. Local Rush is still playable.",
        ping: 0
      };
    }
    this.emitStatus();
    return this.status;
  }

  connect() {
    if (!this.serverUrl) {
      this.checkHealth();
      return;
    }
    if (this.socket?.connected) return;
    this.socket = io(this.serverUrl, {
      transports: ["websocket", "polling"],
      reconnectionAttempts: 8,
      timeout: 5000
    });
    this.socket.on(NET.CONNECT, () => {
      this.status.connected = true;
      this.status.available = true;
      this.status.message = "Connected to online rooms.";
      this.emitStatus();
    });
    this.socket.on(NET.DISCONNECT, () => {
      this.status.connected = false;
      this.status.message = "Online server disconnected. Local Rush is still playable.";
      this.emitStatus();
    });
    this.socket.on(NET.ROOM_JOINED, (payload) => this.callbacks.onRoomUpdate?.(payload));
    this.socket.on(NET.ROOM_UPDATE, (payload) => this.callbacks.onRoomUpdate?.(payload));
    this.socket.on(NET.MATCH_SNAPSHOT, (payload) => this.callbacks.onSnapshot?.(payload));
    this.socket.on(NET.MATCH_EVENT, (payload) => this.callbacks.onEvent?.(payload));
    this.socket.on(NET.ROOM_ERROR, (payload) => this.callbacks.onError?.(payload.message || "Room error"));
  }

  createRoom(profile, settings) {
    this.connect();
    this.socket?.emit(NET.ROOM_CREATE, { profile, settings });
  }

  joinRoom(roomCode, profile) {
    this.connect();
    this.socket?.emit(NET.ROOM_JOIN, { roomCode, profile });
  }

  setReady(ready) {
    this.socket?.emit(NET.ROOM_READY, { ready });
  }

  updateSettings(settings) {
    this.socket?.emit(NET.ROOM_SETTINGS, settings);
  }

  startMatch() {
    this.socket?.emit(NET.ROOM_START);
  }

  sendInput(input) {
    if (!this.socket?.connected) return;
    this.socket.emit(NET.CLIENT_INPUT, input);
  }

  useAbility() {
    this.socket?.emit(NET.CLIENT_ABILITY);
  }

  disconnect() {
    this.socket?.disconnect();
  }

  emitStatus() {
    this.callbacks.onStatus?.(this.status);
  }
}
