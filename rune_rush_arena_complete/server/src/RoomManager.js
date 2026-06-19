import { NET } from "../../shared/netMessages.js";
import { ROOM_CODE_LENGTH } from "../../shared/constants.js";
import { GameRoom } from "./GameRoom.js";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const EMPTY_ROOM_TTL_MS = 60_000;

export class RoomManager {
  constructor() {
    this.rooms = new Map();
    this.socketToRoom = new Map();
  }

  create(socketId, profile, settings) {
    const roomCode = this.createRoomCode();
    const room = new GameRoom({ roomCode, hostSocketId: socketId, profile, settings });
    this.rooms.set(roomCode, room);
    this.socketToRoom.set(socketId, roomCode);
    return room;
  }

  join(roomCode, socketId, profile) {
    const normalized = String(roomCode || "").trim().toUpperCase();
    const room = this.rooms.get(normalized);
    if (!room) throw new Error("Room not found");
    room.addPlayer(socketId, profile);
    this.socketToRoom.set(socketId, normalized);
    return room;
  }

  roomForSocket(socketId) {
    const code = this.socketToRoom.get(socketId);
    return code ? this.rooms.get(code) : null;
  }

  leave(socketId) {
    const room = this.roomForSocket(socketId);
    if (!room) return null;
    room.removePlayer(socketId);
    this.socketToRoom.delete(socketId);
    if (room.isEmpty()) room.emptySince = Date.now();
    return room;
  }

  tick(io, dt) {
    for (const room of this.rooms.values()) {
      if (room.emptySince && Date.now() - room.emptySince > EMPTY_ROOM_TTL_MS) {
        this.rooms.delete(room.roomCode);
        continue;
      }
      room.update(dt);
      if (room.match) {
        io.to(room.roomCode).emit(NET.MATCH_SNAPSHOT, room.match.snapshot());
        for (const event of room.match.flushEvents()) {
          io.to(room.roomCode).emit(NET.MATCH_EVENT, event);
        }
      }
    }
  }

  emitLobby(io, room) {
    for (const player of room.players.values()) {
      if (player.isBot || !player.connected) continue;
      io.to(player.socketId).emit(NET.ROOM_UPDATE, room.lobbyPayload(player.socketId));
    }
  }

  createRoomCode() {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      let code = "";
      for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
        code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    throw new Error("Unable to allocate room code");
  }
}
