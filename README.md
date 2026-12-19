# Coastal Hot-Lap

A sunny, low-poly top-down time trial built with **Three.js**, **Rapier** physics and **Vite**.
One convertible roadster, one handcrafted cliffside circuit by a lighthouse, one perfect lap.

![Track: Lighthouse Loop](https://img.shields.io/badge/track-Lighthouse%20Loop-1e8fa8) ![Physics: Rapier ray-cast vehicle](https://img.shields.io/badge/physics-Rapier%20ray--cast%20vehicle-e85c48) ![Assets: 100% procedural](https://img.shields.io/badge/assets-100%25%20procedural-f4bb4c)

## Quick start

```bash
npm install
npm run dev        # local dev server (Vite prints the URL, usually http://localhost:5173)
npm run build      # production build into dist/
npm run preview    # serve the production build
npm test           # headless physics / track / ghost / formatting tests (node --test)
```

Requires Node 20.19+ (or 22.12+); developed on Node 24. The game needs a browser with WebGL2 and WebAssembly.

## How to play

- Pick **whether on-screen touch buttons should appear** on the start screen. The choice defaults to
  what your device looks like (touch device → Yes, desktop → No), is remembered between visits, and can
  be changed any time on the start screen.
- Press **Start Race**. After a 3 · 2 · 1 · GO countdown, the single-lap timer starts.
- Complete one lap of **Lighthouse Loop** — a 1,057 m, 16-corner circuit:
  start/finish straight → fast T1 sweeper → fast left/right S-kink → top-right corner → infield dip into a
  slow R18 hairpin → tight R/L/R esses → sweeping multi-bend infield loop through the middle of the island →
  long diagonal back straight → final left sweeper past the lighthouse onto the main straight.
- Cross the line to see your time, comparison with your previous best, top speed, and recent attempts.
- Your best lap is saved as a translucent **ghost** that races alongside you next time, with a live
  delta vs. your best lap shown under the timer.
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

The original arcade model was replaced by a real rigid-body simulation using
[`@dimforge/rapier3d-compat`](https://www.npmjs.com/package/@dimforge/rapier3d-compat):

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
- **Barriers are real colliders:** a continuous chain of fixed cuboid colliders follows both barrier walls,
  so impacts bounce and scrub speed physically and register as wall hits for camera shake and sound.
  Wheel ray-casts are filtered to the ground only.
- **Surfaces:** off-track detection still comes from the centerline projection, but now it swaps tyre grip
  and drive force and applies sand drag above a low speed cap, so runoff bogs the car down and kicks up
  dust. There is no auto-reset; press `R` if you get stuck (lap clock keeps running).
- Physics runs at a **fixed 120 Hz** step inside the main loop; the tuning table lives at the top of
  [`src/physics.js`](src/physics.js) (`CAR`).

### Camera

The rotating chase camera follows the car's travel direction (velocity while moving forward, heading
when reversing or stopped). It has been pulled further back, raised and aimed further down the road
(height 36→ +speed zoom, 15 m behind, 9.5 m look-ahead, 40° FOV) so braking zones and upcoming corners
stay in view; the car stays around the lower third of the frame.

## Features

- Sunny coastal diorama rendered entirely from procedural low-poly geometry: grassy clifftop island,
  faceted animated ocean, foam and shallow-water rings, a striped lighthouse with rotating beams,
  keeper's cottage, palms, rocks, sea stacks, wildflowers, bobbing sailboats and circling gulls.
- Handcrafted low-poly circuit with faceted asphalt, sand runoff, patterned stone barriers, a checkered
  start/finish band and a bunting gate built from procedural geometry.
- Low-poly convertible roadster with a sun-hatted driver, roll hoops and fully wired wheels; the body
  leans, dives and squats through the physics suspension.
- Full hot-lap kit: 20 Hz ghost recording, translucent ghost car, live delta by track progress, best
  lap + attempt history in `localStorage`, results screen with “New Best” badge.
- Rotating minimap (whole circuit stays in view and turns so camera-forward is up, with car arrow,
  ghost dot and start/finish tick), live speedometer arc and progress pill.
- Tire smoke, skid marks, sand plumes and dust when sliding or running wide.
- Pause menu, HUD reset, keyboard shortcuts with managed focus, responsive touch HUD for phone
  portrait and landscape.
- Procedural WebAudio: engine hum pitched to speed and throttle, tyre screech, sand rumble, wind,
  ocean ambience, countdown beeps, finish chime, barrier thud, and a generated chill synth / lo-fi
  music loop. No audio files are loaded.

## Project structure

```
index.html            HUD, overlays (menu / pause / results), countdown, touch controls
src/
  main.js             Async boot (waits for Rapier WASM), renderer, lights, resize, RAF loop
  game.js             State machine (menu → countdown → racing → finished / paused), UI wiring,
                      run lifecycle, ghost recording/playback, deltas, results, car visual sync
  physics.js          Rapier world, ray-cast vehicle, suspension/tyre/brake tuning, barrier and
                      ground colliders, surface handling, derived car state for rendering/audio
  trackData.js        Control points (1,057 m) and track constants (widths, heights)
  track.js            Centerline sampling/smoothing, Track queries (nearest, poseAt), math helpers
  trackMesh.js        Road, runoff, markings, barriers, start checker and bunting gate meshes
  world.js            Island/cliffs/foam, animated ocean, lighthouse + cottage, scenery, boats, gulls
  carModel.js         Procedural roadster + ghost material variant
  camera.js           Rotating chase camera, menu orbit framing, speed zoom, impact shake
  effects.js          Skid-mark ring buffer, low-poly smoke and sand/dust particle pools
  ghost.js            localStorage save, LapRecorder (20 Hz), GhostPlayer, commitRun()
  audio.js            Procedural WebAudio synths, SFX, music sequencer, mute handling
  input.js            Keyboard + multi-touch pointer controls
  hud.js              DOM HUD updates, formatting, rotating minimap canvas renderer
  style.css           Coastal UI theme, HUD, screens, touch layouts and responsive rules
tests/                node --test suites (track, Rapier car physics, ghost, HUD formatting)
tools/
  eval-track.mjs      Circuit analysis (lap length, corner radii, clearances, SVG preview)
  sim-lap.mjs         Pure-pursuit autopilot lap simulation on the Rapier car
  design-track.mjs    Straight-and-arc circuit generator with SVG preview for authoring tracks
  qa/                 Optional browser QA scripts for playwright-cli (manual run, not part of npm test)
DESIGN.md             Design brief + revision notes agreed during the interview & playtests
```

### Persistence

| `localStorage` key | Contents |
| --- | --- |
| `coastal-hotlap-v2` | Best lap time, ghost samples `[t, x, z, heading, progress]`, recent attempt history |
| `coastal-hotlap-touch` | Remembered answer to “On-screen touch controls?” (`1` / `0`) |
| `coastal-hotlap-muted` | Mute preference (`1` / `0`) |

If storage is unavailable (private mode, quota, etc.) the game falls back to in-memory state for the
session and never throws.

### Tuning & editing

- **Handling / physics:** edit `CAR` at the top of `src/physics.js` (engine force and torque curve,
  brake force/bias, steering radius model, suspension stiffness/damping, tyre slip, centre-of-mass
  offset, sand limits, barrier friction/restitution, progressive steering ramp and drift-controller
  gains). The collider geometry is derived from `CAR` and the barrier offsets in `src/trackData.js`.
  Run `npm test` to check the feel assertions and an autopilot lap; run
  `node tools/sim-lap.mjs 11.5 verbose` to print lap time, top speed, slip angles and a 5-second
  progress trace.
- **Track layout:** control points live in `src/trackData.js`. For new layouts, define straights and
  arcs with `node tools/design-track.mjs '<maneuvers JSON>' out.svg` (see the header comment in the
  file), then run `node tools/eval-track.mjs out.svg` to check lap length, minimum corner radius and
  self-clearance (minimum radius must stay comfortably above the 12.6 m barrier offset and clearance
  above ~26 m so walls never overlap). Starting control point `0` should sit on a straight; the
  lighting, island shape, scenery placement and minimap adapt to the bounds automatically.
- **Camera:** `ChaseCamera.follow` in `src/camera.js` controls height, distance behind, look-ahead,
  FOV and their speed scaling; `updateMenu` frames the lighthouse and final corner beside the menu card.
- **Dev hook:** `window.__game` exposes the running `Game` instance for inspection in DevTools.

### QA scripts (optional)

`tools/qa/*.js` are scripted browser checks for the global `playwright-cli` tool (e.g.
`playwright-cli run-code --filename=tools/qa/e2e-feel.js`). They write screenshots to
`/tmp/opencode`:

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

This is the focused prototype described in `DESIGN.md`: one car, one ~1 km track, one timed lap,
keyboard + optional touch input, local ghost/best storage only. Opponents, extra cars/tracks, upgrades,
boost pads, shortcuts, hazards, gamepads and online leaderboards are deliberately out of scope for now.

- The production JS bundle is ~5 MB raw (~1.8 MB gzip) because Rapier's WASM is inlined in the compat
  build alongside Three.js; it loads locally/offline with no external asset requests.
- Music/SFX are synthesized live and require a user gesture to start audio (the first tap/click or
  pressing Start/Enter); headless/automated browsers may not produce audible output.
- The physics car is tuned for digital keyboard input with progressive steering lock, a slip-angle
  drift controller and anti-lock-like brakes; it does not simulate an H-pattern gearbox, clutch, tyre
  temperature or damage.
- Low-FPS situations are handled by catching up fixed 120 Hz steps (down to roughly 10 fps real time);
  below that, simulation slows rather than teleporting.
