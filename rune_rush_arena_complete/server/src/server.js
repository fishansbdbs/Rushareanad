import "dotenv/config";
import http from "node:http";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import { NET } from "../../shared/netMessages.js";
import { SERVER_TICK_RATE } from "../../shared/constants.js";
import { RoomManager } from "./RoomManager.js";

const PORT = process.env.PORT || 3000;
const configuredOrigins = (process.env.CLIENT_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  ...configuredOrigins
]);

const app = express();
app.use(express.json());
app.use(cors({ origin: corsOrigin }));

app.get("/health", (_request, response) => {
  response.json({
    ok: true,
    service: "rune-rush-arena-server"
  });
});

app.get("/", (_request, response) => {
  response.type("text/plain").send("Rune Rush Arena Socket.IO server is running.");
});

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
    methods: ["GET", "POST"]
  }
});
const rooms = new RoomManager();

io.on("connection", (socket) => {
  socket.emit(NET.SERVER_STATUS, { ok: true });

  socket.on(NET.ROOM_CREATE, ({ profile, settings } = {}) => {
    try {
      const room = rooms.create(socket.id, profile, settings);
      socket.join(room.roomCode);
      socket.emit(NET.ROOM_JOINED, room.lobbyPayload(socket.id));
    } catch (error) {
      socket.emit(NET.ROOM_ERROR, { message: error.message });
    }
  });

  socket.on(NET.ROOM_JOIN, ({ roomCode, profile } = {}) => {
    try {
      const room = rooms.join(roomCode, socket.id, profile);
      socket.join(room.roomCode);
      socket.emit(NET.ROOM_JOINED, room.lobbyPayload(socket.id));
      rooms.emitLobby(io, room);
    } catch (error) {
      socket.emit(NET.ROOM_ERROR, { message: error.message });
    }
  });

  socket.on(NET.ROOM_READY, ({ ready } = {}) => {
    const room = rooms.roomForSocket(socket.id);
    if (!room) return;
    room.setReady(socket.id, ready);
    rooms.emitLobby(io, room);
  });

  socket.on(NET.ROOM_SETTINGS, (settings = {}) => {
    const room = rooms.roomForSocket(socket.id);
    if (!room) return;
    room.updateSettings(socket.id, settings);
    rooms.emitLobby(io, room);
  });

  socket.on(NET.ROOM_START, () => {
    const room = rooms.roomForSocket(socket.id);
    if (!room) return;
    try {
      room.start(socket.id);
      io.to(room.roomCode).emit(NET.MATCH_EVENT, { message: "Match starting!", tone: "gold" });
    } catch (error) {
      socket.emit(NET.ROOM_ERROR, { message: error.message });
    }
  });

  socket.on(NET.CLIENT_INPUT, (input) => {
    rooms.roomForSocket(socket.id)?.setInput(socket.id, input);
  });

  socket.on(NET.CLIENT_ABILITY, () => {
    rooms.roomForSocket(socket.id)?.useAbility(socket.id);
  });

  socket.on("disconnect", () => {
    const room = rooms.leave(socket.id);
    if (room) rooms.emitLobby(io, room);
  });
});

setInterval(() => {
  rooms.tick(io, 1 / SERVER_TICK_RATE);
}, 1000 / SERVER_TICK_RATE);

httpServer.listen(PORT, "0.0.0.0", () => {
  console.log(`rune-rush-arena-server listening on ${PORT}`);
});

function corsOrigin(origin, callback) {
  if (!origin || allowedOrigins.has(origin)) {
    callback(null, true);
    return;
  }
  callback(new Error(`Origin ${origin} is not allowed by CLIENT_ORIGIN`));
}

export { app, httpServer, rooms };
