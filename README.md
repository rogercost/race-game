# PolyDrift

A sunny, low-poly top-down time trial built with **Three.js** and **Vite**, with handling ported from Scratch **Drifting Sim 6**.
Four customizable low-poly garage cars, **eighteen handcrafted themed circuits** across two map-pack tabs (**Original Maps** and **Drop 1**), per-track ghosts and global leaderboards, one perfect lap.

![Tracks: 18 themed circuits](https://img.shields.io/badge/tracks-18%20themed%20circuits-1e8fa8) ![Physics: Drifting Sim 6 scratch port](https://img.shields.io/badge/physics-Drifting%20Sim%206%20scratch%20port-e85c48) ![Assets: 100% procedural](https://img.shields.io/badge/assets-100%25%20procedural-f4bb4c)

[**Play PolyDrift online.**](https://polydrift.stevensapps.workers.dev)

## Quick start

```bash
npm install
npm run dev        # local dev server (Vite prints the URL, usually http://localhost:5173)
npm run build      # production build into dist/
npm run preview    # serve the production build
npm run dev:worker # build + serve the Worker + local D1 leaderboard API (http://localhost:8787)
npx wrangler d1 migrations apply polydrift-leaderboards --local  # one-time: apply D1 migrations locally
npm run deploy     # build + deploy the Worker to Cloudflare
npm test           # headless physics / track / ghost / leaderboard / formatting tests (node --test)
node tools/check-tracks.mjs        # geometry + world-build audit for all 18 tracks
node tools/check-tracks.mjs --sim  # also drive an autopilot lap on every track
```

Requires Node 20.19+ (or 22.12+); developed on Node 24. The game needs a browser with WebGL2.

## Tracks

Pick a circuit from the start-screen track picker, which groups circuits under two tabs —
**Original Maps** (the first eight circuits below) and **Drop 1** (the ten new maps, with
"more maps coming soon!" underneath). The 3D scene preview updates immediately and each track
remembers its own best lap, ghost and leaderboard.

| Track | Theme | Length | Character |
| --- | --- | --- | --- |
| **Lighthouse Loop** | Original · Coastal | 1,057 m | Classic clifftop circuit with lighthouse, cottage, beach cove, pier, gazebo and ocean |
| **Cactus Canyon** | Desert · Dunes | 999 m | Sun-baked sweepers, canyon hairpin, adobe outpost, palm oasis, mesas and cacti |
| **Savanna Sprint** | Safari · Savanna | 1,008 m | Long straights, chicane and 180° hairpin past a watering hole, tented camp and animals |
| **Alpine Ascent** | Mountains · Alpine | 1,014 m | Climb straight, summit hairpin and tight esses beneath snow-capped peaks, gondola and chalet village |
| **Pine Hollow** | Pine · Forest Lake | 1,003 m | Misty lakeside loop with dense pines, boardwalk, ranger cabin, sawmill and campsite |
| **Metro Grand Prix** | City · Downtown | 1,040 m | Boulevard straight, 90° corners and chicanes through a skyline of towers, plaza, arena and clock tower |
| **Barnyard Bend** | Farms · Countryside | 915 m | Farmyard chicane looping past red barn, silo, windmill, crop fields, orchard and duck pond |
| **Runway Rush** | Airport · Airfield | 926 m | Long runway straight, fast sweepers and apron chicane with terminal, tower, hangars and planes |
| **Sakura Ridge** | Drop 1 · Mountain | 1,151 m | Cherry-blossom ridge road with overhanging steel supports, steel barriers, red torii gates and a pagoda |
| **Whistle Stop** | Drop 1 · Rail Country | 1,000 m | Country rail loop beside a train line; cross a wooden bridge over a creek, then pass under a timber trestle |
| **Neon Fork** | Drop 1 · Cyberpunk | 943 m | Futuristic neon city with two equal-length diverging fork arches around a central holo-tower |
| **Paris Grand Prix** | Drop 1 · Grand Prix | 1,031 m | Grand prix past the Eiffel Tower, Arc de Triomphe, Louvre pyramid and huge crowds |
| **Pumpkin Hollow** | Drop 1 · Autumn Forest | 1,100 m | Orange fall forest with pumpkins, drifting leaves, cozy cabins and a winding pumpkin patch circuit |
| **Boardwalk Beach** | Drop 1 · Seaside | 1,313 m | Sunny beach circuit with boardwalk shopfronts, a pier, crowds, sandcastles, vendors and a busy boat launch with marina docks |
| **Lunar Crater Run** | Drop 1 · Space | 1,203 m | Moon base circuit driving straight through giant crater rings past a lander and rover |
| **Rainy Village** | Drop 1 · Rainy Village | 998 m | Wet cobbled lanes past a clock-tower church, market hall, school, park, town hall, bakery and horse-drawn caravans |
| **Sun Temple** | Drop 1 · Aztec Jungle | 1,178 m | Lush grassy circuit around a giant Aztec stepped pyramid, ball court and jungle cenote |
| **Merry Christmas!** | Drop 1 · Winter Holiday | 1,180 m | Snowy holiday circuit with candy canes, Christmas trees, gifts, snowmen and Santa's flying sleigh |

Every world is rendered from procedural low-poly geometry with its own palette, terrain, trees,
hills, buildings, props and (on most tracks) subtle animations.

## How to play

- **Garage** on the home screen opens a live 3D showroom where you can enter your **driver name**, pick
  one of four cars (**Coastal Coupe**, **Apex 80**, **Blackwing GT**, **Crimson Proto**), choose paint
  and accent colors (presets or custom color pickers) and switch between four designs (Clean, Racing
  Stripes, Side Stripe, Two-Tone). **Drag anywhere in the showroom area** to orbit the car freely to any
  angle (drag sideways to spin around it, up/down to change the viewing height). Every car remembers its
  own look, saved automatically in `localStorage`; the chosen car is used for both your racer and its ghost.
- **Options** on the home screen opens a page with **Made by Steven**, a **Settings** button (SFX/music
  volume sliders and Touch controls Auto/On/Off, defaulting to device auto-detection) and the full
  keyboard **keybinds** list. The Settings page's back button returns to Options.
- **Play** opens the track chooser: the track list sits on the right while the large live preview of
  the selected circuit pans slowly farther back on the left. The preview stays centered on the home
  screen, then slides left as the chooser opens so more of the circuit stays visible beside the panel;
  a small top-left minimap previews the selected circuit's actual layout and updates with each pick.
- **Enter a driver name** in the garage, the track chooser or at the results prompt (optional, defaults
  to `Racer`) — your name is remembered and synced across all three fields.
- Each track has its own **global top-10 leaderboard** (fastest first, shared across devices through the
  Worker's D1-backed API and cached in `localStorage` as an offline fallback). The track chooser shows the
  selected track's best time and leaderboard.
- Press **Start Race**. The camera starts from the rotating preview view you were just watching and
  zooms down into the chase position before the 3 · 2 · 1 · GO countdown finishes, then the single-lap
  timer starts. Restarting a run (double-tap `R`, pause menu **Restart Run**, or **Race Again**) opens
  on a full-map establishing shot of the entire circuit held briefly before zooming down into the chase
  position.
- Cross the line to see your time, comparison with your previous best on that track, top speed, your
  **placement**, and a prompt asking for your name and whether to add the run to the leaderboard. Nothing
  is posted unless you confirm; the results screen then shows the updated board with your run highlighted
  (or notes that you skipped it) plus recent attempts.
- Each track stores its own best lap as a translucent cyan **ghost** that races alongside you next time,
  with a live delta vs. your personal best shown under the timer.
- **Watch or race other players' ghosts:** click any leaderboard row (on the track chooser or the results
  screen) to load that entry's saved ghost trace. A ghost replay view chases the run around the circuit
  with a live timer and progress bar (**Watch Again** / **Back**); **Race This Ghost** starts a race
  alongside that player's gold ghost, with the timer comparing your lap against theirs (`GHOST` label).
  Runs added to the leaderboard upload a compacted 10 Hz ghost trace; entries submitted before ghosts
  existed simply show a "no ghost replay saved" note.
- **Race Again**, **Pause**, **Reset to the track** (HUD reset button), or return to the menu whenever you like.

### Controls

| Action | Keyboard | Touch (when enabled) |
| --- | --- | --- |
| Steer | `A` / `D` or `←` / `→` | ◀ ▶ buttons, bottom-left |
| Accelerate | `W` or `↑` | GAS button, bottom-right |
| Brake / Reverse | `S` or `↓` | BRAKE button, bottom-right |
| Reset onto the track (timer keeps running) | HUD reset button | HUD reset button |
| Pause / Resume | `Esc` or `P` (or HUD pause button) | HUD pause button |
| Restart run completely (from the countdown) | Double-tap `R` quickly (in race, countdown or pause) | Restart Run button (pause menu) |
| Mute / unmute | `M` (or HUD speaker button) | HUD speaker button |

Gamepads are intentionally not supported in this prototype. Multi-touch is supported for touch
play (steer and pedal at the same time).

## Physics: Scratch Drifting Sim 6 drift model

The handling is a 3D, fixed-timestep port of the player-collider physics in surlo_gamez's Scratch
project [Drifting Sim 6 (#877754742)](https://scratch.mit.edu/projects/877754742), rewritten in SI
units in [`src/physics.js`](src/physics.js) — no external physics engine is needed.

- **Separate engine scalar and velocity vector.** A signed engine-speed scalar accelerates along the
  nose, coasts with friction when no pedal is held, brakes at double rate, and reverses. The world-space
  velocity vector is nudged toward the heading every step and multiplied by the DS6 grip factor, so the
  car keeps sideways momentum when the nose rotates away — that separation is what makes the drifting
  feel.
- **Yaw inertia + self-alignment.** Steering adds yaw torque proportional to `sqrt(speed)`; yaw has
  inertia, and a self-aligning torque pulls the nose back toward the direction of travel (Scratch's
  `rotate amount` / `turn resistance`). There is no progressive steering ramp or speed-sensitive lock:
  steering applies immediately, so holding full lock at speed spins the tail out, while DS6-style
  short taps (about 3 frames on / 3 off at 30 Hz) hold a steady ~45° drift. Releasing steering or
  counter-steering catches the slide, and the nose realigns with travel.
- **DS6 car data, tightened and rescaled for fast straights.** The Scratch "cobra" handling values
  (grip 0.98, angular friction 0.9, coast friction 0.99, turn speed 0.37, turn resistance 0.01) are
  converted to 120 Hz rates, nudged a little tighter for more precise lines (grip 0.975, angular
  friction 0.885) and scaled to a **48 m/s (~173 km/h) top speed** with a 2.2 s engine spool. That
  gives a punchy scalar-driven launch (~0–100 km/h in about 2.4 s, ~150 km/h in ~3.9 s), a ~72 s
  DS6-style autopilot lap of Lighthouse Loop, a slightly smaller held-tap drift angle (~40–45°) and
  plenty of pull down the long straights. Reverse is capped separately at ~17 m/s (~62 km/h).
- **Barriers bounce and scrub speed.** Each barrier line is tested against the coupe's oriented
  footprint. On impact the normal velocity component rebounds with a strong 0.75 elastic bounce, the
  tangential scrape keeps 80% of its speed, and the engine scalar is scrubbed by impact force (up to
  45%), throwing the car clear instead of letting it glide along the wall. The road-edge railings on
  Sakura Ridge and Whistle Stop are extra-bouncy: 1.1 restitution, a minimum outward kick on light
  contact, 94% tangential-speed retention and gentler engine scrub, so the car rebounds cleanly and
  never pins or grinds against the rail. Merry Christmas! road-edge barriers use the standard
  collision physics. Impacts still feed camera shake, sparks and the barrier thud sound.
- **Forgiving runoff on top of DS6.** Off the asphalt, grip decay rises gently (×1.2), drive keeps 80%
  force, the engine scalar is capped at 24 m/s (~86 km/h) and a light extra drag slows you while
  kicking up dust. Running wide costs time but stays driveable without a reset. Each theme labels and
  colors its own runoff (sand, dust, snow, pine needles, curb, grass); use the HUD reset button if you
  do get stuck (the lap clock keeps running).
- **Cosmetic suspension.** Body roll, brake dive, squat and wheel travel are light-weight visual
  read-outs layered over the planar DS6 model; the wheels stay planted and the body leans over them.
- Physics runs at a **fixed 120 Hz** step inside the main loop; the DS6 constants and tuning table live
  at the top of [`src/physics.js`](src/physics.js) (`CAR`).

### Camera

The rotating chase camera follows the car's travel direction (velocity while moving forward, heading
when reversing or stopped). It sits at 36 m base height (speed-scaled), 15 m behind with 9.5 m
look-ahead and 40° FOV so braking zones and upcoming corners stay in view; the car stays around the
lower third of the frame. On the menu, each track supplies a focus point/radius so its scenic landmark
is framed beside the menu card.

## Features

- **8 fully modeled themed worlds**, each built on a shared procedural scenery kit
  ([`src/worldKit.js`](src/worldKit.js)): organic landmass + cliff bands, themed backdrop, instanced
  scatter (trees, bushes, crops, crops rows, rocks, flowers), hero buildings and animated landmarks
  (lighthouse beams, boats, gulls, gondola, windmill, Ferris wheel, fountain, airplane taxiing, ducks,
  campfire, tumbleweeds and more).
- Handcrafted low-poly circuits (915–1,057 m) with themed asphalt, runoff, barrier patterns, start
  checker and bunting gate, all validated for minimum corner radius and self-clearance.
- **Four procedural low-poly garage cars**, all built from the same physics footprint and each with
  live-recolorable paint, accent color and liveries:
  - **Coastal Coupe** — the original pale-mint retro wedge (black roof, rectangular lamps, dish wheels).
  - **Apex 80** — boxy '80s wedge hatchback with a flat nose, round lamps, teal glasshouse and louvered hatch.
  - **Blackwing GT** — low long-hood grand tourer with a slatted grille, vented hood, black multi-spoke
    wheels and a towering twin-strut rear wing.
  - **Crimson Proto** — low-slung hypercar concept with a clean painted finish, tinted canopy, slim
    lamps, side intakes, alloy wheels and a finned diffuser (no neon wireframe).
  Body roll, dive and squat are cosmetic suspension read-outs over the DS6 physics.
- Full hot-lap kit **per track**: 20 Hz ghost recording, translucent ghost car, live delta by track
  progress, best lap + attempt history in `localStorage`, results screen with “New Best” badge.
- **Garage customization:** four cars with per-car paint/accent colors (preset swatches + custom
  pickers) and Clean / Racing Stripes / Side Stripe / Two-Tone designs, previewed live in a draggable
  showroom orbit, remembered across reloads and mirrored by the translucent ghost car.
- **Per-track leaderboards & ghost replays:** enter a driver name in the garage or at the results prompt,
  top-10 times saved for each circuit, shown on the track chooser and results screen. Finishing a lap
  shows your placement and asks whether to add the run to the leaderboard (with its compacted ghost
  trace) before anything is posted. Clicking any leaderboard entry plays its saved run in a ghost replay
  view and lets you race head-to-head against that ghost.
- **Options page:** Made by Steven, Settings launcher (volumes + touch controls) and the complete
  keybinds reference, including double-tap `R` to restart a run completely.
- Rotating themed minimap (whole circuit stays in view and turns so camera-forward is up, with car
  arrow, ghost dot and start/finish tick), live speedometer arc and progress pill with track name.
- Scaling tire smoke and black skid marks on asphalt (stronger turns leave more smoke and darker
  marks), with skid marks kept for the whole run and smoke fading out so the tracks show behind it;
  plus always-on off-road tire tracks tinted to the track surface (darker green on grass, darker brown
  on sand) and dust plumes when running wide.
- Pause menu, HUD reset, keyboard shortcuts with managed focus, responsive touch HUD for phone
  portrait and landscape, scrollable menu/leaderboard layout.
- Procedural WebAudio: engine hum pitched to speed and throttle, layered tire squeal/scrub driven by slip
  and speed (noise-excited tread resonances, rubber grind, abrasion hiss, chaotic flutter and onset
  chirps), runoff rumble, wind, ocean ambience, countdown beeps, finish chime, barrier thud, and music.
  Menus keep the original chill synth / lo-fi loop; every circuit has its own original, driving race
  theme (18 procedural themes built from a shared voice kit — leads, brass, plucks, pads, bass, drums,
  noise FX — with per-theme tempo, step grid, swing, key/chords and filter). No audio files are loaded.

## Project structure

```
index.html            HUD, overlays (menu / pause / results), countdown, touch controls
src/
  main.js             Async boot (waits for physics init), renderer, shared scene, lights, resize, RAF loop
  game.js             State machine (menu → countdown → racing → finished / paused), track loading and
                      disposal, UI wiring, run lifecycle, ghost recording/playback, deltas, results
  physics.js          Scratch Drifting Sim 6-style drift physics: engine scalar, grip-decayed velocity
                      vector, yaw inertia/self-align, barrier bounce, runoff, cosmetic suspension read-outs
  trackData.js        Original Lighthouse Loop control points (1,057 m) and shared track constants
  track.js            Centerline sampling/smoothing, Track queries (nearest, poseAt), math helpers
  trackMesh.js        Themed road, runoff, markings, barriers, start checker and bunting gate meshes
  world.js            World wrapper: configures scene sky/fog, calls theme.buildWorld(track, kit), disposal
  worldKit.js         Shared procedural scenery helpers: landmass/cliffs, backdrop, water, placement,
                      trees, rocks, buildings, geometry utilities and the theme kit
  tracks/
    index.js          Registry of the 8 track definitions
    original.js       Original Lighthouse Loop definition (+ enhanced coastal world)
    originalWorld.js  Coastal island, ocean, lighthouse, cottage, pier, cove, gazebo, hills, trees…
    desert.js         Cactus Canyon — desert circuit, palette and scenery
    safari.js         Savanna Sprint — safari circuit, palette and scenery
    mountains.js      Alpine Ascent — mountain circuit, palette and scenery
    pine.js           Pine Hollow — forest lake circuit, palette and scenery
    city.js           Metro Grand Prix — city circuit, palette and scenery
    farms.js          Barnyard Bend — farm circuit, palette and scenery
    airport.js        Runway Rush — airport circuit, palette and scenery
    drop1Kit.js       Shared Drop 1 low-poly builder / scatter / tree helpers
    sakura.js         Sakura Ridge — cherry blossoms, torii gates, pagoda, steel ridge barriers
    railway.js        Whistle Stop — wooden bridge over creek, overhead trestle, trains
    cyberpunk.js      Neon Fork — cyberpunk city with an equal-length two-route fork
    paris.js          Paris Grand Prix — Eiffel Tower, Paris landmarks, grandstands and crowds
    autumn.js         Pumpkin Hollow — winding autumn forest, pumpkins, leaves, cabins
    beach.js          Boardwalk Beach — boardwalk shops, crowds, sandcastles, pier and boat launch
    moon.js           Lunar Crater Run — moon craters, lander, rover and regolith
    rainy.js          Rainy Village — rain, church, market hall, school, park, town hall and caravans
    aztec.js          Sun Temple — Aztec stepped pyramid, ball court and jungle
    christmas.js      Merry Christmas! — snow, candy canes, trees, gifts, Santa's sleigh
  leaderboard.js      Global leaderboard client (Worker API + offline cache), local fallback, driver-name persistence, sanitizing
  garage.js           Garage catalog (4 cars, designs, swatches), look normalization/persistence, placement helper
  carKit.js           Shared procedural car helpers: paint/accent materials, lofts, windows, arches, wheels, merging, ghost/dispose
  carModel.js         Car registry (createCarModel) + backwards-compatible createRoadster alias
  cars/               Procedural builders: original.js, wedge.js, supercar.js, hyper.js
  camera.js           Rotating chase camera, themed menu framing, garage showroom turntable, speed zoom, impact shake
  effects.js          Skid-mark ring buffer, low-poly smoke and runoff/dust particle pools
  ghost.js            Per-track localStorage saves, LapRecorder (20 Hz), GhostPlayer, commitRun(), ghost compaction
  audio.js            Procedural WebAudio synths, SFX, theme switching/music sequencer, mute handling
  music/
    kit.js            Shared procedural WebAudio voice kit: pads, keys, plucks, leads, brass, bass,
                      drums, percussion, noise bursts, risers and sparkles
    index.js          Theme registry, MENU_THEME and getTrackTheme(trackId)
    menu.js           Original chill synth / lo-fi menu loop (76 BPM)
    <trackId>.js      18 per-circuit race themes matching src/tracks/<id>.js
    COMPOSING.md      Theme module contract, voice cheat-sheet, mix levels and arrangement guide
  input.js            Keyboard + multi-touch pointer controls
  hud.js              DOM HUD updates, formatting, themed rotating minimap canvas renderer
  style.css           Blocky polygonal UI theme (Bungee / Chakra Petch / Share Tech Mono), track picker, leaderboards, HUD, screens, touch layouts
public/fonts/         Self-hosted woff2 webfonts (no runtime CDN requests)
worker/index.js       Cloudflare Worker entry: /api/leaderboards/* read/write/sync/ghost endpoints backed by D1
migrations/           D1 SQL schema for the global leaderboard table and ghost trace column
tests/                node --test suites (track, all-track geometry/worlds, physics, ghost, leaderboard, worker, HUD)
tools/
  eval-track.mjs      Circuit analysis (lap length, corner radii, clearances, SVG preview)
  sim-lap.mjs         Drift-aware autopilot lap simulation on the DS6 car (optional track id)
  design-track.mjs    Straight-and-arc circuit generator with SVG preview for authoring tracks
  check-tracks.mjs    Audits every registered track (geometry, world build, optional autopilot lap)
  check-music.mjs     Offline smoke-check of procedural themes (contract, timing, gains, loop length)
  qa/                 Optional browser QA scripts for playwright-cli (manual run, not part of npm test)
DESIGN.md             Design brief + revision notes agreed during the interview & playtests
```

### Persistence

| `localStorage` key | Contents |
| --- | --- |
| `coastal-hotlap-v2:<trackId>` | Per-track best lap time, ghost samples `[t, x, z, heading, progress]`, recent attempt history |
| `coastal-hotlap-v2` | Legacy single-track save (still read by the original track as a fallback) |
| `coastal-hotlap-leaderboards-v1` | `{ [trackId]: [{ id, name, time, date, synced, hasGhost, ghost? }] }` — cached global top 10 per track (offline fallback; unsynced local runs upload on next refresh; ghost traces are kept/fetched for replays) |
| `coastal-hotlap-name` | Remembered driver name |
| `polydrift-garage-v1` | `{ selected, looks: { [carId]: { color, accent, design } } }` — garage car choice, paint, accent and livery per car |
| `coastal-hotlap-track` | Last selected track id |
| `coastal-hotlap-touch` | Touch controls mode: `auto` (default), `1` (on) or `0` (off) |
| `coastal-hotlap-sfx-volume` | SFX volume (`0`–`1`, default `0.8`) |
| `coastal-hotlap-music-volume` | Music volume (`0`–`1`, default `0.8`) |
| `coastal-hotlap-muted` | Mute preference (`1` / `0`) |

If storage is unavailable (private mode, quota, etc.) the game falls back to in-memory state for the
session and never throws.

### Tuning & editing

- **Handling / physics:** edit `CAR` and the `DS6` source constants at the top of `src/physics.js`
  (top speed, engine spool time, grip decay, yaw inertia, steering torque, self-alignment, wall
  bounce/friction loss, runoff limits, visual suspension gains). Run `npm test` to check the DS6 feel
  assertions and autopilot laps on every track; run `node tools/sim-lap.mjs 8 verbose` for the original
  track or `node tools/sim-lap.mjs 12 verbose city` to print lap time, top speed and slip for any track.
- **Tracks & themes:** each track lives in `src/tracks/<id>.js` and exports `{ id, name, themeLabel,
  shortLabel, blurb, controlPoints, palette, camera, buildWorld(track, kit) }`. New layouts can be
  sketched with `node tools/design-track.mjs '<maneuvers JSON>' out.svg` (see the header comment in the
  file), then checked with `analyzeTrack(controlPoints)` from `tools/eval-track.mjs` (minimum radius
  must stay comfortably above the 12.6 m barrier offset and clearance above ~28 m so walls never
  overlap). Inside `buildWorld`, use the shared `kit` helpers (`createLandmass`, `createGroundPlane`,
  `createWaterPlane`, `placement`, `createPineTree`, `createRoundTree`, `createPalm`, `createCactus`,
  `createRock`, `createGableBuilding`, `onUpdate`, etc.) and keep scenery clear of the track corridor
  (`kit.MIN_FROM_TRACK`). Register new tracks in `src/tracks/index.js` and run
  `node tools/check-tracks.mjs --sim`.
- **Music & themes:** menus play the chill loop in `src/music/menu.js`; each race plays its circuit's
  theme from `src/music/<trackId>.js` (selected via `Game._loadTrack` → `AudioEngine.setTrack`). Themes
  only use the procedural voices in `src/music/kit.js` and export `{ id, name, bpm, stepsPerBar, bars,
  swing?, filterHz?, schedule(kit, step, time, info) }` — see `src/music/COMPOSING.md` for the full
  contract, voice cheat-sheet and mix levels. Check themes offline with `node tools/check-music.mjs
  <trackId>` or `--all`; register new track themes in `src/music/index.js`.
- **Camera:** `ChaseCamera.follow` in `src/camera.js` controls height, distance behind, look-ahead,
  FOV and their speed scaling; per-track `camera: { menuFocus, menuRadius, menuHeight }` frames the
  menu preview.
- **Leaderboards:** `src/leaderboard.js` controls the top-10 size (`MAX_ENTRIES`), name length and
  sanitizing.
- **Dev hook:** `window.__game` exposes the running `Game` instance for inspection in DevTools
  (`game.selectTrack('desert')`, `game.currentDef`, `game.track`, etc.).

### QA scripts (optional)

`tools/qa/*.js` are scripted browser checks for the global `playwright-cli` tool (e.g.
`playwright-cli run-code --filename=tools/qa/e2e-tracks.js`). They write screenshots to
`/tmp/opencode`:

- `e2e-tracks.js` — opens the start menu, enters a driver name, visits all 8 tracks (checking world
  swaps, scene/menu updates and screenshots), finishes a simulated lap to verify the results leaderboard,
  checks per-track isolation and persistence across reloads.
- `e2e-tracks-race.js` — drives a full autopilot lap on a themed track through the real game loop,
  verifies ghost recording/playback, results leaderboard, pause/resume and return to menu.
- `e2e-rapier.js` (historical name) — steps the simulation deterministically for a full autopilot lap
  with screenshots at key corners, the lighthouse straight and the results screen.
- `e2e-feel.js` — drift/release checks, reset, runoff, pause overlay, then two full autopilot laps
  with the ghost car and results comparisons.
- `e2e-realtime.js` — real-time keyboard flow: Enter to start, ArrowUp driving, R reset, Esc/Enter
  pause, M mute, and return to the menu with focus checks.
- `e2e-mobile.js` — mobile emulation for the touch prompt, portrait/landscape HUD layouts and synthetic
  multi-touch steering/throttle input.

These are development aids and are not required to run or build the game.

## Deployment (Cloudflare Workers)

The game deploys as a single Cloudflare Worker (`wrangler.jsonc`): the production `dist/`
bundle is served as static assets from the Worker's `*.workers.dev` URL, and a small Worker
script (`worker/index.js`) exposes `/api/leaderboards/*` backed by the D1 database
`polydrift-leaderboards` (binding `DB`) so every device shares the same top-10 leaderboards.
Personal-best ghosts, best laps and preferences stay in each browser's `localStorage`; leaderboard
entries (with optional compact ghost traces) are cached locally as an offline fallback and re-synced
when the API is reachable.

One-time setup / schema updates:

```bash
npx wrangler login   # opens browser OAuth (or set CLOUDFLARE_API_TOKEN)
npx wrangler d1 migrations apply polydrift-leaderboards --remote   # applies 0001 + 0002
```

Subsequent releases:

```bash
npm run deploy       # build + deploy; prints the URL
```

The live game is at https://polydrift.stevensapps.workers.dev. To test the Worker, its API
and a local copy of the D1 database through Wrangler:

```bash
npx wrangler d1 migrations apply polydrift-leaderboards --local
npm run dev:worker   # http://localhost:8787
```

API endpoints: `GET /api/leaderboards/:trackId` (top 10 with `hasGhost` flags), `POST
/api/leaderboards/:trackId` (submit a finished lap with optional `ghost` trace), `POST
/api/leaderboards/:trackId/sync` (idempotent upload of local offline/legacy entries) and `GET
/api/leaderboards/:trackId/:entryId/ghost` (fetch a saved ghost trace to watch or race).

## Scope & known limitations

This is a local-first arcade time-trial prototype: four customizable garage cars, eight ~1 km themed
circuits, one timed lap each, keyboard + optional touch input, per-track ghost/best saves, global
leaderboards with ghost replays (names are free text and there is no account/anti-cheat verification).

- The production JS bundle is ~1.1 MB raw (~310 KB gzip) — Three.js plus the game, without any physics
  WASM dependency. It loads locally/offline with no external asset requests; all 8 worlds are built
  procedurally on demand when selected.
- Music/SFX are synthesized live and require a user gesture to start audio (the first tap/click or
  pressing Start/Enter); headless/automated browsers may not produce audible output.
- The DS6-derived handling is tuned for digital keyboard/touch input where quick steering taps are
  the finesse: no assistance or ABS, and holding full lock spins the car. It does not simulate an
  H-pattern gearbox, clutch, tire temperature, weight transfer physics or damage.
- Low-FPS situations are handled by catching up fixed 120 Hz steps (down to roughly 10 fps real time);
  below that, simulation slows rather than teleporting.
- Leaderboards are global through the Cloudflare Worker + D1 API, with a local cache/fallback when
  offline (e.g. plain `npm run dev`); names are sanitized and HTML-escaped when rendered, and times are
  client-submitted without anti-cheat verification.
