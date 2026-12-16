# Coastal Hot-Lap

A sunny, low-poly top-down time trial built with **Three.js** and **Vite**.
One convertible roadster, one handcrafted cliffside circuit by a lighthouse, one perfect lap.

![Track: Lighthouse Loop](https://img.shields.io/badge/track-Lighthouse%20Loop-1e8fa8) ![Format: 1 timed lap](https://img.shields.io/badge/format-1%20timed%20lap-e85c48) ![No external assets](https://img.shields.io/badge/assets-100%25%20procedural-f4bb4c)

## Quick start

```bash
npm install
npm run dev        # local dev server (Vite prints the URL, usually http://localhost:5173)
npm run build      # production build into dist/
npm run preview    # serve the production build
npm test           # headless physics / track / ghost / formatting tests (node --test)
```

Requires Node 20.19+ (or 22.12+); developed on Node 24.

## How to play

- Pick **whether on-screen touch buttons should appear** on the start screen. The choice defaults to
  what your device looks like (touch device → Yes, desktop → No), is remembered between visits, and can
  be changed any time on the start screen.
- Press **Start Race**. After a 3 · 2 · 1 · GO countdown, the single-lap timer starts.
- Complete one lap of **Lighthouse Loop** (691 m: main straight, sweeping T1, esses, clifftop hairpin
  beside the lighthouse, inner straight, infield sweeper, final U-turn).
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

## Driving feel

- **Natural sliding, no drift button.** Steering turns the car like a bicycle with a speed-limited
  steering lock; lateral tyre grip pulls the velocity toward the heading at a limited rate. When slip
  grows, available grip drops off, so slides sustain naturally.
- **Balanced & playful:** moderate steering grips cleanly; hard steering at high speed (roughly above
  ~75 km/h) pushes past the grip limit and steps the rear out. A brake tap while turning sharply at
  speed provokes a quick slide. A gentle self-aligning torque swings the nose back toward the
  direction of travel, so releasing the steering or feeding in throttle recovers the slide quickly.
- **Soft punishment:** sand runoff drags you down to jogging pace and kicks up dust; low stone
  barriers are solid, scrub speed on impact, and bounce you back slightly. There is no auto-reset —
  press `R` (or the HUD reset) if you get stuck, which keeps your lap clock running.
- **Rotating chase camera** follows the car's direction of travel (velocity while moving forward,
  heading when reversing or stopped), so slides read clearly as the car rotating sideways in frame.
  Speed gently pulls the camera back.

Physics constants live at the top of [`src/physics.js`](src/physics.js) (`CAR`). Track dimensions live
in [`src/trackData.js`](src/trackData.js).

## Features

- Sunny coastal diorama rendered entirely from procedural low-poly geometry: grassy clifftop island,
  faceted animated ocean, foam and shallow-water rings, a striped lighthouse with rotating beams,
  keeper's cottage, palms, rocks, sea stacks, wildflowers, bobbing sailboats and circling gulls.
- Handcrafted low-poly circuit with faceted asphalt, sand runoff, patterned stone barriers, a checkered
  start/finish band and a bunting gate built from procedural geometry.
- Low-poly convertible roadster with a sun-hatted driver, roll hoops, steering front wheels, spinning
  wheels, brake dive / acceleration squat and body roll through corners.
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
  main.js             Renderer, lights, scene assembly, resize, RAF loop
  game.js             State machine (menu → countdown → racing → finished / paused), UI wiring,
                      run lifecycle, ghost recording/playback, deltas, results
  trackData.js        Control points and track constants (widths, heights, limits)
  track.js            Centerline sampling/smoothing, Track queries (nearest, poseAt), math helpers
  trackMesh.js        Road, runoff, markings, barriers, start checker and bunting gate meshes
  physics.js          Arcade car physics (pure functions, fixed 120 Hz step), CAR tuning table
  world.js            Island/cliffs/foam, animated ocean, lighthouse + cottage, scenery, boats, gulls
  carModel.js         Procedural roadster + ghost material variant
  camera.js           Rotating chase camera, menu orbit, speed zoom, impact shake
  effects.js          Skid-mark ring buffer, low-poly smoke and sand/dust particle pools
  ghost.js            localStorage save, LapRecorder (20 Hz), GhostPlayer, commitRun()
  audio.js            Procedural WebAudio synths, SFX, music sequencer, mute handling
  input.js            Keyboard + multi-touch pointer controls
  hud.js              DOM HUD updates, formatting, rotating minimap canvas renderer
  style.css           Coastal UI theme, HUD, screens, touch layouts and responsive rules
tests/                node --test suites (track, physics, ghost, HUD formatting)
tools/
  eval-track.mjs      Circuit analysis (lap length, corner radii, clearances, SVG preview)
  sim-lap.mjs         Pure-pursuit autopilot lap simulation for handling/track validation
  qa/                 Optional browser QA scripts for playwright-cli (manual run, not part of npm test)
DESIGN.md             Design brief agreed during the interview
```

### Persistence

| `localStorage` key | Contents |
| --- | --- |
| `coastal-hotlap-v1` | Best lap time, ghost samples `[t, x, z, heading, progress]`, recent attempt history |
| `coastal-hotlap-touch` | Remembered answer to “On-screen touch controls?” (`1` / `0`) |
| `coastal-hotlap-muted` | Mute preference (`1` / `0`) |

If storage is unavailable (private mode, quota, etc.) the game falls back to in-memory state for the
session and never throws.

### Tuning & editing

- **Track layout:** edit `CONTROL_POINTS` in `src/trackData.js`, then run
  `node tools/eval-track.mjs /tmp/track.svg` to check lap length, minimum corner radius and
  self-clearance (the minimum radius must stay comfortably above the barrier offset of ~12.6 m), and
  `node tools/sim-lap.mjs 12` to see if the autopilot can still lap cleanly.
- **Handling:** edit `CAR` in `src/physics.js`; run `npm test` to confirm the feel checks (grip vs.
  slide, brake-tap recovery, barrier/runoff behaviour, autopilot lap) still pass. `tools/sim-lap.mjs [aLat]`
  prints lap time, top speed and maximum slip for a given cornering aggression.
- **Dev hook:** `window.__game` exposes the running `Game` instance for inspection in DevTools.

### QA scripts (optional)

`tools/qa/*.js` are scripted browser checks for the global `playwright-cli` tool (e.g.
`playwright-cli run-code --filename=tools/qa/e2e-final.js`). They step the simulation deterministically
and write screenshots to `/tmp/opencode`. They are development aids and are not required to run or
build the game.

## Scope & known limitations

This is the focused prototype described in `DESIGN.md`: one car, one track, one timed lap, keyboard +
optional touch input, local ghost/best storage only. Opponents, extra cars/tracks, upgrades, boost
pads, shortcuts, hazards, gamepads and online leaderboards are deliberately out of scope for now.

- Music/SFX are synthesized live and require a user gesture to start audio (the first tap/click or
  pressing Start/Enter); headless/automated browsers may not produce audible output.
- Low-FPS situations are handled by catching up fixed physics steps (down to roughly 10 fps real time);
  below that, simulation slows rather than teleporting.
