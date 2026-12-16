# Coastal Hot-Lap — Design Brief

A sunny, low-poly top-down time trial. One convertible roadster, one handcrafted cliffside circuit by a lighthouse, one perfect lap.

## Driving

- **Arcade natural sliding** — no drift button. The car grips in normal driving, breaks into a slide when pushed hard into a corner or braking mid-turn, and slides are easy to catch and hold.
- **Balanced & playful** tuning: moderate steering grips cleanly; hard steering at high speed steps the rear out; a brake tap mid-corner provokes a slide; releasing steering or feeding in throttle recovers quickly thanks to a gentle self-aligning torque.
- **Soft punishment:** sand/grass runoff slows you heavily; low stone barriers are solid and scrub speed. There is no auto-reset; a manual reset key (`R`) puts you back on the racing line facing forward.
- **Custom 2D arcade physics** on a flat plane — no physics engine.

## Camera & World

- **Rotating top-down chase cam** that follows the car's travel direction, so the roadster visibly swings sideways in frame during slides while the world stays calm. The car stays roughly pointing up.
- **Sunny coastal cliffside setting:** a grassy clifftop island over a faceted animated ocean, a striped lighthouse with a keeper's cottage, palms, rocks, wildflower patches, bobbing sailboats, and drifting clouds.
- **One technical circuit ("Lighthouse Loop")**, roughly 40-second laps: 691 m with a main straight, sweeping T1, esses, clifftop hairpin beside the lighthouse, inner straight, infield sweeper, and final U-turn. Pure track only — asphalt, sand runoff, barriers. (Geometry-checked at a 15.7 m minimum corner radius and 28.6 m self-clearance so every corner is drivable and the ribbon never folds.)

## Session Flow

1. **Start screen:** title, controls, and the question *"On-screen touch controls?"* with Yes/No choices (defaults to the detected device, remembered between visits), plus Start Race. Shows the saved best lap and a "Ghost ready" chip when one is stored.
2. **3-2-1-GO** standing start; the single-lap timer starts at GO.
3. **One timed lap.** Completing the full circuit ends the run.
4. **Results screen:** lap time, previous best comparison, "New Best!" badge when applicable, recent attempts list, and Race Again / Main Menu.

## Ghost & Timing

- Translucent **ghost roadster** replays the saved best lap in real time alongside the player from GO (recorded at 20 Hz and interpolated).
- **Live delta** vs. the best lap, computed by track progress.
- Best lap, ghost trace, and the six most recent attempts persist in `localStorage`.
- **HUD:** current time, best time, live delta, rotating minimap, compact speedometer, pause / reset / mute controls.
- **Pause menu** (`Esc` / `P`): resume, restart, main menu.

## Controls & Audio

- **Keyboard:** arrows or `WASD` (steer, gas, brake/reverse), `R` to reset onto the track, `Esc`/`P` to pause, `M` to mute.
- **Touch (opt-in via the start prompt):** steer left/right on the left thumb, gas/brake/reverse on the right.
- **Gamepad:** not included for the prototype.
- **Procedural WebAudio:** engine hum pitched to speed, tire screech on slides, sand/off-road rumble, wind and ocean ambience, countdown beeps, finish chime, collision thud, and a **chill synth / lo-fi loop** — all synthesized, no audio files. Mute toggle.

## Tech & Scope

- **Vanilla JS + Vite + Three.js**, procedural geometry and audio, no external runtime assets.
- **In scope:** 1 car, 1 track, 1 timed lap, ghost, results, restart, keyboard + touch.
- **Out of scope for now:** extra cars/tracks, opponents, boost pads, jumps, shortcuts, hazards, upgrades, multiplayer, gamepads, online leaderboards.
