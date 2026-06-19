import { INPUT_DEFAULTS } from "shared/constants.js";

export class InputManager {
  constructor(target = window) {
    this.target = target;
    this.keys = new Set();
    this.yaw = 0;
    this.pitch = -0.35;
    this.pointerLocked = false;
    this.oneShots = new Set();
    this.enabled = true;
    this.bind();
  }

  bind() {
    window.addEventListener("keydown", (event) => {
      if (!this.enabled) return;
      if (["KeyW", "KeyA", "KeyS", "KeyD", "Space", "ShiftLeft", "KeyE", "Tab", "Escape", "KeyF"].includes(event.code)) {
        event.preventDefault();
      }
      if (!this.keys.has(event.code)) {
        this.oneShots.add(event.code);
      }
      this.keys.add(event.code);
    });
    window.addEventListener("keyup", (event) => {
      this.keys.delete(event.code);
    });
    document.addEventListener("pointerlockchange", () => {
      this.pointerLocked = document.pointerLockElement === this.target;
    });
    window.addEventListener("mousemove", (event) => {
      if (!this.enabled || !this.pointerLocked) return;
      this.yaw -= event.movementX * 0.003;
      this.pitch = Math.max(-0.85, Math.min(-0.12, this.pitch - event.movementY * 0.0015));
    });
  }

  requestPointerLock() {
    if (this.target?.requestPointerLock) {
      this.target.requestPointerLock();
    }
  }

  getInput() {
    const input = {
      ...INPUT_DEFAULTS,
      forward: this.keys.has("KeyW"),
      back: this.keys.has("KeyS"),
      left: this.keys.has("KeyA"),
      right: this.keys.has("KeyD"),
      sprint: this.keys.has("ShiftLeft") || this.keys.has("ShiftRight"),
      dash: this.consume("Space"),
      ability: this.consume("KeyE"),
      ping: this.consume("KeyF"),
      scoreboard: this.keys.has("Tab"),
      pause: this.consume("Escape"),
      yaw: this.yaw,
      pitch: this.pitch
    };
    return input;
  }

  consume(code) {
    const had = this.oneShots.has(code);
    this.oneShots.delete(code);
    return had;
  }

  clearOneShots() {
    this.oneShots.clear();
  }
}
