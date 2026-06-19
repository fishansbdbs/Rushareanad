import "./styles/main.css";
import { Game } from "./game/Game.js";

const root = document.querySelector("#app");
const game = new Game(root);

window.runeRushArena = game;
