# Rune Rush Arena Design

Rune Rush Arena is a Vite and Three.js browser party arena game with local play as the reliability baseline and Socket.IO online rooms as the network layer. The project is split into a Netlify-hosted client, a Render-hosted Node/Express/Socket.IO server, and shared data modules for abilities, arenas, modifiers, constants, scoring, random seeds, and network event names.

## Architecture

The client owns rendering, DOM UI, input, camera, local practice simulation, Web Audio sounds, localStorage settings, and offline bot matches. Simulation data lives outside Three.js meshes, and the render graph adapts player, rune, arena, hazard, and effect state into visible objects.

The server owns online room state, lobby slots, match timing, round seeds, authoritative rune pickups, scoring, ability cooldowns, bot fill, and Socket.IO snapshots. Render serves the server, Netlify serves the static client, and `VITE_SERVER_URL` points the client to the Render URL.

## Gameplay

Modes are Local Rush, Online Room, Bot Practice, and Training Grounds. Matches support up to four competitors, two generated arenas, six abilities, 26 data-driven round modifiers, continuously spawning runes, hazards, round bonuses, match results, and local stats.

## Deployment

`render.yaml` defines the Render web service rooted at `server`. `netlify.toml` defines the Vite build rooted at `client`. `.env.example` files document `CLIENT_ORIGIN` and `VITE_SERVER_URL`. The final ZIP excludes `node_modules` and generated build output.
