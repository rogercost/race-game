# Coastal Hot-Lap

A sunny, low-poly top-down time trial built with **Three.js**, **Rapier** physics and **Vite**.
One convertible roadster, **eight handcrafted themed circuits**, per-track ghosts and local leaderboards, one perfect lap.

![Tracks: 8 themed circuits](https://img.shields.io/badge/tracks-8%20themed%20circuits-1e8fa8) ![Physics: Rapier ray-cast vehicle](https://img.shields.io/badge/physics-Rapier%20ray--cast%20vehicle-e85c48) ![Assets: 100% procedural](https://img.shields.io/badge/assets-100%25%20procedural-f4bb4c)

## Quick start

```bash
npm install
npm run dev        # local dev server (Vite prints the URL, usually http://localhost:5173)
npm run build      # production build into dist/
npm run preview    # serve the production build
npm test           # headless physics / track / ghost / leaderboard / formatting tests (node --test)
node tools/check-tracks.mjs        # geometry + world-build audit for all 8 tracks
node tools/check-tracks.mjs --sim  # also drive an autopilot lap on every track
```

Requires Node 20.19+ (or 22.12+); developed on Node 24. The game needs a browser with WebGL2 and WebAssembly.

## Tracks

Pick a circuit from the start-screen track picker — the 3D scene preview updates immediately and each
track remembers its own best lap, ghost and leaderboard.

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

Every world is rendered from procedural low-poly geometry with its own palette, terrain, trees,
hills, buildings, props and (on most tracks) subtle animations.

## How to play

- **Choose a circuit** from the 8-tile track picker on the start screen. Each tile shows the track's
  theme and your best time; the panel below shows length, corner count, blurb and leaderboard.
- **Enter a driver name** (optional, defaults to `Racer`) — your name is remembered and used for every
  leaderboard entry you set.
- Each track has its own **top-10 leaderboard** (fastest first, persisted in `localStorage`). The menu
  shows the selected track's leaderboard; the results screen shows the leaderboard with your new run
  highlighted and your placement.
- Pick **whether on-screen touch buttons should appear** on the start screen. The choice defaults to
  what your device looks like (touch device → Yes, desktop → No), is remembered between visits, and can
  be changed any time on the start screen.
- Press **Start Race**. After a 3 · 2 · 1 · GO countdown, the single-lap timer starts.
- Cross the line to see your time, comparison with your previous best on that track, top speed, your
  leaderboard rank, the track leaderboard and recent attempts.
- Each track stores its own best lap as a translucent **ghost** that races alongside you next time,
  with a live delta vs. your best lap shown under the timer.
- **Race Again**, **Pause**, **Reset to the track** (`R`), or return to the menu whenever you like.

### Controls

| Action | Keyboard | Touch (when enabled) |
| --- | --- | --- |
| Steer | `A` / `D` or `←` / `→` | ◀ ▶ buttons, bottom-left |
| Accelerate | `W` or `↑` | GAS button, bottom-right |
| Brake / Reverse | `S` or `↓` | BRAKE button, bottom-right |
| Reset onto the track (timer keeps running) | `R` or HUD reset button | HUD reset button |
| Pause / Resume | `Esc` or `P` (or HUD pause button) | HUD pause button |
| Restart run (while paused) | `R` | Restart Run button |
| Mute / unmute | `M` (or HUD speaker button) | HUD speaker button |

Gamepads are intentionally not supported in this prototype. Multi-touch is supported for touch
play (steer and pedal at the same time).

## Physics: Rapier ray-cast vehicle

The roadster is simulated with [`@dimforge/rapier3d-compat`](https://www.npmjs.com/package/@dimforge/rapier3d-compat):

- The roadster is a **dynamic rigid body** (820 kg) with a low centre of mass and four **ray-cast
  suspension wheels** driven by Rapier's `DynamicRayCastVehicleController`.
- **Suspension, weight transfer, body roll and brake dive** come from the simulation — the rendered car
  takes its orientation from the chassis quaternion and per-wheel suspension travel, steering angles and
  spin directly from the vehicle controller.
- **Tyres and drivetrain:** high-torque all-wheel drive with a flat, electric-motor-like torque curve
  (18,000 N, 0–100 km/h in about **2.1 s**, ~136 km/h top speed), speed-sensitive steering lock, and
  anti-lock-like braking that keeps the wheels planted instead of locking or flipping the car. High
  lateral grip (slip 3.0 front / 2.3 rear plus doubled steering lock) lets the car pull about **2.6 g**
  in a steady half-lock corner and peak near 2.8 g with all four wheels planted. Front tyres still bite
  harder than the loose rear, and a slip-angle drift controller layered on the ray-cast tyres makes the
  rear catchable on a keyboard: half steering grips cleanly, while holding full steering into a corner
  steps the rear out into a steady, smoky ~24° slide even without braking — releasing the key or
  counter-steering snaps the car straight again in about 0.3 s. A brake tap mid-corner also rotates the
  nose into a controlled slide.
- **Progressive keyboard steering:** the applied lock ramps up from gentle to full over ~0.5 s while a
  steering key is held (so quick taps make fine corrections and a direction change restarts the ramp), and
  straightens immediately when the key is released. Combined with the loose rear, the longer you hold a
  turn the more lock and slide you unlock.
- **Barriers are real colliders:** a continuous chain of fixed cuboid colliders follows both barrier walls
  on every track, so impacts bounce and scrub speed physically and register as wall hits for camera shake
  and sound. Wheel ray-casts are filtered to the ground only.
- **Surfaces:** off-track detection still comes from the centerline projection, but now it swaps tyre grip
  and drive force and applies runoff drag above a low speed cap, so running wide bogs the car down and
  kicks up dust. Each theme labels and colors its own runoff (sand, dust, snow, pine needles, kerb, grass).
  There is no auto-reset; press `R` if you get stuck (lap clock keeps running).
- Physics runs at a **fixed 120 Hz** step inside the main loop; the tuning table lives at the top of
  [`src/physics.js`](src/physics.js) (`CAR`).

### Camera

The rotating chase camera follows the car's travel direction (velocity while moving forward, heading
when reversing or stopped). It sits at 36 m base height (speed-scaled), 15 m behind with 9.5 m
look-ahead and 40° FOV so braking zones and upcoming corners stay in view; the car stays around the
lower third of the frame. On the menu, each track supplies a focus point/radius so its scenic landmark
is framed beside the menu card.

## Features

- **8 fully modelled themed worlds**, each built on a shared procedural scenery kit
  ([`src/worldKit.js`](src/worldKit.js)): organic landmass + cliff bands, themed backdrop, instanced
  scatter (trees, bushes, crops, crops rows, rocks, flowers), hero buildings and animated landmarks
  (lighthouse beams, boats, gulls, gondola, windmill, Ferris wheel, fountain, airplane taxiing, ducks,
  campfire, tumbleweeds and more).
- Handcrafted low-poly circuits (915–1,057 m) with themed asphalt, runoff, barrier patterns, start
  checker and bunting gate, all validated for minimum corner radius and self-clearance.
- Low-poly convertible roadster with a sun-hatted driver, roll hoops and fully wired wheels; the body
  leans, dives and squats through the physics suspension.
- Full hot-lap kit **per track**: 20 Hz ghost recording, translucent ghost car, live delta by track
  progress, best lap + attempt history in `localStorage`, results screen with “New Best” badge.
- **Per-track leaderboards**: enter a driver name, top-10 times saved for each circuit, shown on the
  start menu and results screen (with the current run highlighted), and recent attempts list.
- Rotating themed minimap (whole circuit stays in view and turns so camera-forward is up, with car
  arrow, ghost dot and start/finish tick), live speedometer arc and progress pill with track name.
- Tire smoke, skid marks, runoff plumes and dust when sliding or running wide.
- Pause menu, HUD reset, keyboard shortcuts with managed focus, responsive touch HUD for phone
  portrait and landscape, scrollable menu/leaderboard layout.
- Procedural WebAudio: engine hum pitched to speed and throttle, tyre screech, runoff rumble, wind,
  ocean ambience, countdown beeps, finish chime, barrier thud, and a generated chill synth / lo-fi
  music loop. No audio files are loaded.

## Project structure

```
index.html            HUD, overlays (menu / pause / results), countdown, touch controls
src/
  main.js             Async boot (waits for Rapier WASM), renderer, shared scene, lights, resize, RAF loop
  game.js             State machine (menu → countdown → racing → finished / paused), track loading and
                      disposal, UI wiring, run lifecycle, ghost recording/playback, deltas, results
  physics.js          Rapier world, ray-cast vehicle, suspension/tyre/brake tuning, barrier and
                      ground colliders, surface handling, derived car state for rendering/audio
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
  leaderboard.js      Per-track top-10 leaderboards, driver-name persistence, sanitising
  carModel.js         Procedural roadster + ghost material variant
  camera.js           Rotating chase camera, themed menu framing, speed zoom, impact shake
  effects.js          Skid-mark ring buffer, low-poly smoke and runoff/dust particle pools
  ghost.js            Per-track localStorage saves, LapRecorder (20 Hz), GhostPlayer, commitRun()
  audio.js            Procedural WebAudio synths, SFX, music sequencer, mute handling
  input.js            Keyboard + multi-touch pointer controls
  hud.js              DOM HUD updates, formatting, themed rotating minimap canvas renderer
  style.css           Coastal UI theme, track picker, leaderboards, HUD, screens, touch layouts
tests/                node --test suites (track, all-track geometry/worlds, physics, ghost, leaderboard, HUD)
tools/
  eval-track.mjs      Circuit analysis (lap length, corner radii, clearances, SVG preview)
  sim-lap.mjs         Pure-pursuit autopilot lap simulation on the Rapier car (optional track id)
  design-track.mjs    Straight-and-arc circuit generator with SVG preview for authoring tracks
  check-tracks.mjs    Audits every registered track (geometry, world build, optional autopilot lap)
  qa/                 Optional browser QA scripts for playwright-cli (manual run, not part of npm test)
DESIGN.md             Design brief + revision notes agreed during the interview & playtests
```

### Persistence

| `localStorage` key | Contents |
| --- | --- |
| `coastal-hotlap-v2:<trackId>` | Per-track best lap time, ghost samples `[t, x, z, heading, progress]`, recent attempt history |
| `coastal-hotlap-v2` | Legacy single-track save (still read by the original track as a fallback) |
| `coastal-hotlap-leaderboards-v1` | `{ [trackId]: [{ id, name, time, date }] }` — top 10 per track |
| `coastal-hotlap-name` | Remembered driver name |
| `coastal-hotlap-track` | Last selected track id |
| `coastal-hotlap-touch` | Remembered answer to “On-screen touch controls?” (`1` / `0`) |
| `coastal-hotlap-muted` | Mute preference (`1` / `0`) |

If storage is unavailable (private mode, quota, etc.) the game falls back to in-memory state for the
session and never throws.

### Tuning & editing

- **Handling / physics:** edit `CAR` at the top of `src/physics.js` (engine force and torque curve,
  brake force/bias, steering radius model, suspension stiffness/damping, tyre slip, centre-of-mass
  offset, runoff limits, barrier friction/restitution, progressive steering ramp and drift-controller
  gains). Run `npm test` to check the feel assertions and an autopilot lap; run
  `node tools/sim-lap.mjs 11.5 verbose` for the original track or `node tools/sim-lap.mjs 12 verbose city`
  to print lap time, top speed and slip for any track.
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
- **Camera:** `ChaseCamera.follow` in `src/camera.js` controls height, distance behind, look-ahead,
  FOV and their speed scaling; per-track `camera: { menuFocus, menuRadius, menuHeight }` frames the
  menu preview.
- **Leaderboards:** `src/leaderboard.js` controls the top-10 size (`MAX_ENTRIES`), name length and
  sanitising.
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
- `e2e-rapier.js` — steps the simulation deterministically for a full autopilot lap with screenshots at
  key corners, the lighthouse straight and the results screen.
- `e2e-feel.js` — sustained-steer drift and release recovery, brake-tap/power slide, reset,
  runoff/barrier impact, pause overlay, then two full laps with the ghost car and results comparisons.
- `e2e-realtime.js` — real-time keyboard flow: Enter to start, ArrowUp driving, R reset, Esc/Enter
  pause, M mute, and return to the menu with focus checks.
- `e2e-mobile.js` — mobile emulation for the touch prompt, portrait/landscape HUD layouts and synthetic
  multi-touch steering/throttle input.

These are development aids and are not required to run or build the game.

## Scope & known limitations

This is a local-first arcade time-trial prototype: one car, eight ~1 km themed circuits, one timed lap
each, keyboard + optional touch input, per-track ghost/best saves and local leaderboards (names are free
text, stored only in this browser — there is no online server or verification).

- The production JS bundle is ~5.4 MB raw (~2 MB gzip) because Rapier's WASM is inlined in the compat
  build alongside Three.js; it loads locally/offline with no external asset requests. All 8 worlds are
  built procedurally on demand when selected.
- Music/SFX are synthesized live and require a user gesture to start audio (the first tap/click or
  pressing Start/Enter); headless/automated browsers may not produce audible output.
- The physics car is tuned for digital keyboard input with progressive steering lock, a slip-angle
  drift controller and anti-lock-like brakes; it does not simulate an H-pattern gearbox, clutch, tyre
  temperature or damage.
- Low-FPS situations are handled by catching up fixed 120 Hz steps (down to roughly 10 fps real time);
  below that, simulation slows rather than teleporting.
- Leaderboards are per-browser/local only (no cloud sync); names are sanitised and HTML-escaped when
  rendered.
