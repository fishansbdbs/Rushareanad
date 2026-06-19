import test from "node:test";
import assert from "node:assert/strict";
import { RoomManager } from "../src/RoomManager.js";

test("creates room codes and stores host lobby state", () => {
  const manager = new RoomManager();
  const room = manager.create("socket-a", { name: "Host", color: "#41d9ff", abilityId: "blink-dash" }, {});
  assert.equal(room.roomCode.length, 5);
  const lobby = room.lobbyPayload("socket-a");
  assert.equal(lobby.isHost, true);
  assert.equal(lobby.players[0].name, "Host");
});

test("prevents overfilling a four-player room", () => {
  const manager = new RoomManager();
  const room = manager.create("socket-a", { name: "A", color: "#41d9ff", abilityId: "blink-dash" }, {});
  manager.join(room.roomCode, "socket-b", { name: "B", color: "#ffcf4a", abilityId: "shockwave-pulse" });
  manager.join(room.roomCode, "socket-c", { name: "C", color: "#ff5f8f", abilityId: "rune-magnet" });
  manager.join(room.roomCode, "socket-d", { name: "D", color: "#7dff8a", abilityId: "ghost-veil" });
  assert.throws(
    () => manager.join(room.roomCode, "socket-e", { name: "E", color: "#b987ff", abilityId: "time-snare" }),
    /Room full/
  );
});
