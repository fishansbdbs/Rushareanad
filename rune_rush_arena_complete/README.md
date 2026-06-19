# Rune Rush Arena

Rune Rush Arena is a fast 3D multiplayer party arena game. Up to four players run around magical arenas, collect glowing runes, dodge hazards, use one chosen ability, and try to lead the scoreboard before the round ends.

The project is deployable as two services:

- Netlify hosts the Vite and Three.js browser client.
- Render hosts the Node.js, Express, and Socket.IO multiplayer server.

Local Rush, Bot Practice, and Training Grounds work even when the online server is disconnected.

## Requirements

Install Node.js 20 or newer from <https://nodejs.org/>.

## Run Locally

From this folder:

```bash
npm run install:all
npm run dev:server
```

In a second terminal:

```bash
npm run dev:client
```

Open <http://localhost:5173>.

On Windows, you can also double-click `START_LOCAL_WINDOWS.bat`. On macOS or Linux:

```bash
chmod +x START_LOCAL_MAC_LINUX.sh
./START_LOCAL_MAC_LINUX.sh
```

## Test Online Rooms Locally

1. Start the server and client.
2. Open <http://localhost:5173> in two browser tabs.
3. In tab one, choose a name, color, and ability, then click **Play Online**.
4. Copy the room code.
5. In tab two, enter the same code and click **Join Room**.
6. Ready up and start the match as host.

## Controls

- WASD: move
- Mouse: rotate camera after clicking the game
- Shift: sprint
- Space: dash
- E: use selected ability
- F: quick ping; in Training Grounds it spawns a rune
- Esc: return to menu

## Game Modes

- **Local Rush:** one human plus bots, no server required.
- **Online Room:** host or join a room code through the Render Socket.IO server.
- **Bot Practice:** single-player bot match for learning routes and abilities.
- **Training Grounds:** no meaningful timer, manual rune spawning, hazard toggles, and debug controls.

## Abilities

- Blink Dash: short directional teleport.
- Shockwave Pulse: pushes nearby opponents.
- Rune Magnet: pulls nearby runes toward you.
- Ghost Veil: phase-like movement with a golden-rune pickup penalty.
- Time Snare: drops a visible slowing zone.
- Crown Leap: fast forward leap with a landing collection burst.

## Arenas

- Moonlit Pillar Court: balanced circular stone arena with blue rune light, fog, and blessing zones.
- Emberfall Ruins: volcanic ruins with ember vents, lava glow, and riskier edge play.

## Modifiers

The shared modifier list includes 26 data-driven modifiers, including Rune Rush, Golden Fever, Low Fog, Speed Surge, Heavy Boots, Dash Frenzy, Ability Storm, Cooldown Crisis, Center Jackpot, Edge Bonus, Shrinking Safe Zone, Pillar Maze, Open Field, Rune Vacuum, Scattered Treasures, Meteor Marks, Ember Vents, Moon Blessing, Swap Storm, Crown Chase, Phantom Runes, Double Points, Tiny Trouble, Giant Clash, Silent Sprint, and Chaos Clock.

## Environment Variables

Client `client/.env`:

```env
VITE_SERVER_URL=http://localhost:3000
```

Server `server/.env`:

```env
PORT=3000
CLIENT_ORIGIN=http://localhost:5173
NODE_ENV=development
```

The client does not crash if `VITE_SERVER_URL` is missing. It shows that online play is unavailable and keeps local modes playable.

## Deploy Server To Render

1. Upload this project to GitHub, GitLab, or Bitbucket.
2. In Render, create a new Blueprint from the repository.
3. Render reads `render.yaml` and creates the `rune-rush-arena-server` web service.
4. Set this Render environment variable:

```env
CLIENT_ORIGIN=https://YOUR-NETLIFY-SITE.netlify.app
```

5. Deploy and confirm the health route works:

```text
https://YOUR-RENDER-SERVER.onrender.com/health
```

It should return:

```json
{ "ok": true, "service": "rune-rush-arena-server" }
```

Render free services may sleep when inactive, so the first online connection can take a moment to wake up.

## Deploy Client To Netlify

1. Create a Netlify site from the same Git repository.
2. Netlify reads `netlify.toml`:
   - base: `client`
   - command: `npm run build`
   - publish: `dist`
3. Set this Netlify environment variable:

```env
VITE_SERVER_URL=https://YOUR-RENDER-SERVER.onrender.com
```

4. Deploy the site.

Friends should use the Netlify link. Netlify hosts the browser game, and the Render server handles online rooms. Netlify alone cannot host the Socket.IO server.

## Upload To GitHub

```bash
git init
git add .
git commit -m "Add Rune Rush Arena"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/rune-rush-arena.git
git push -u origin main
```

Do not commit `node_modules`, `.env`, or generated ZIP files.

## Build And Check

```bash
npm run install:all
npm run check
```

The root check builds the Vite client and runs the Node server tests.

## Create The ZIP

```bash
npm run zip
```

The script creates `rune_rush_arena_complete.zip` next to this project folder and excludes `node_modules`, `dist`, `.git`, `.vite`, coverage, and prior ZIP output.

## Patch Notes

Static patch notes live in `client/src/data/patchNotes.js`. Add a new object to the top of the array and mark it `latest: true`.

## Optional Supabase

`deploy/supabase_schema.sql` contains optional future tables for profiles, match history, stats, cosmetics, and remote patch notes. Supabase is not required for gameplay.

## Troubleshooting

- If online status says disconnected, use Local Rush while Render wakes up.
- If rooms fail from Netlify, confirm `VITE_SERVER_URL` points to Render and `CLIENT_ORIGIN` points to Netlify.
- If the server fails on Render, confirm the service uses Node 20 and `process.env.PORT`.
- If local build fails, delete `client/node_modules` and `server/node_modules`, then run `npm run install:all`.
- If two browser tabs do not join each other, make sure the server terminal is still running on port 3000.

## Honest Limitations

The game uses procedural geometry instead of authored 3D models, and online movement uses lightweight snapshot updates rather than advanced rollback networking. It is built to be playable, inspectable, and deployable without paid services or missing assets.
