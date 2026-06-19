# Rune Rush Arena Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a deployable full-stack Three.js multiplayer arena game with local/offline play and online Socket.IO rooms.

**Architecture:** The client renders and runs local practice. The server authoritatively runs online rooms. Shared ESM modules hold all data needed by both sides.

**Tech Stack:** JavaScript, Vite, Three.js, Node.js, Express, Socket.IO, Netlify, Render.

---

### Task 1: Shared Data And Project Skeleton

**Files:**
- Create: `package.json`, `.gitignore`, `netlify.toml`, `render.yaml`
- Create: `shared/constants.js`, `shared/abilities.js`, `shared/arenas.js`, `shared/modifiers.js`, `shared/scoring.js`, `shared/random.js`, `shared/netMessages.js`

- [x] Add root scripts for install, client dev, server dev, build, server start, check, and zip.
- [x] Add Netlify and Render configs with Node 20, SPA redirects, Render health check, and unsynced `CLIENT_ORIGIN`.
- [x] Add data-driven abilities, arenas, modifiers, scoring values, and deterministic random helpers.

### Task 2: Local Three.js Client

**Files:**
- Create: `client/src/game/*`, `client/src/arena/*`, `client/src/player/*`, `client/src/ui/*`, `client/src/net/NetworkClient.js`

- [x] Build renderer, camera, arena generation, player movement, bots, rune spawning, hazards, abilities, modifier wheel, HUD, results, settings, patch notes, and localStorage stats.
- [x] Keep Local Rush, Bot Practice, and Training Grounds playable without an online server.

### Task 3: Render Socket.IO Server

**Files:**
- Create: `server/src/server.js`, `server/src/RoomManager.js`, `server/src/GameRoom.js`, `server/src/ServerMatch.js`, `server/src/ServerPlayer.js`, `server/src/ServerRuneSystem.js`, `server/src/ServerAbilitySystem.js`, `server/src/ServerRoundGenerator.js`

- [x] Add `/health`, CORS, room create/join, ready, host start, input, ability, disconnect handling, bot fill, authoritative rune pickups, scoring, timer, and snapshots.

### Task 4: Docs, Deployment, And Package

**Files:**
- Create: `README.md`, `deploy/supabase_schema.sql`, startup scripts, `scripts/create-zip.ps1`

- [x] Document local play, local two-tab online test, GitHub upload, Render deploy, Netlify deploy, environment variables, controls, modes, abilities, arenas, modifiers, patch notes, and troubleshooting.
- [x] Package final ZIP without dependency folders or generated build output.
