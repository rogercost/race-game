# Coastal Hot-Lap — Design Brief

A sunny, low-poly top-down time trial. One convertible roadster, one handcrafted cliffside circuit by a lighthouse, one perfect lap.

## Driving

- **Real rigid-body vehicle physics (Rapier 3D).** The roadster is a dynamic chassis on four ray-cast suspension wheels driven through Rapier's ray-cast vehicle controller, replacing the original arcade model.
  - Weight transfer, body roll, brake dive and squat, tyre grip limits, speed-sensitive steering lock and anti-lock-like braking all emerge from the simulation.
  - High-torque all-wheel drive with a flat, electric-motor-like torque curve: 18,000 N, 0–100 km/h in about 2.1 s, ~136 km/h top speed; braking via biased front/rear brakes, reverse by holding brake at a standstill. Firm rebound damping keeps all four wheels planted during hard braking.
  - High lateral capability: doubled tyre grip (slip 3.0 front / 2.3 rear) and steering lock let the car pull about 2.6 g in steady half-lock cornering (peaking near 2.8 g) with all four wheels planted.
  - No drift button. The default balance is loose: front tyres bite harder than the rear, and a slip-angle drift controller layered on the ray-cast tyres lets sustained full steering at speed break the rear into a steady, catchable ~24° slide without braking. Moderate/half steering still grips cleanly; a brake tap mid-corner rotates the nose into a controlled slide; releasing or counter-steering straightens the car in about 0.3 s. The body rolls and dives with the suspension rather than via scripted lean.
- **Soft punishment:** sand runoff lowers grip and drive force and drags you down to a low speed cap, kicking up dust; low stone barriers are physical colliders that bounce and scrub speed. There is no auto-reset; a manual reset key (`R`) puts you back on the racing line facing forward with zeroed velocities while keeping the lap clock running and progress intact.
- **Tuned for keyboard/touch:** speed-sensitive steering lock plus progressive keyboard steering — holding a steering key builds applied lock from gentle to full over ~0.5 s (quick taps make fine adjustments; changing direction restarts the ramp) and releasing straightens the wheels immediately. Anti-lock-like brakes keep digital inputs predictable without removing the handling balance.

## Camera & World

- **Pulled-back rotating top-down chase cam** that follows the car's travel direction, so the roadster visibly swings and slides in frame while the world stays calm. Compared with the first prototype it sits higher and further back (36 m base height, 15 m behind, 9.5 m look-ahead, 40° FOV, all scaling with speed) so braking zones and upcoming corners are visible earlier. Impacts add a brief camera shake.
- **Sunny coastal cliffside setting:** a grassy clifftop island over a faceted animated ocean, a striped lighthouse with rotating beams and a keeper's cottage, palms, rocks, sea stacks, wildflowers, bobbing sailboats and circling gulls. Scenery density and the island outline adapt automatically to the circuit bounds.
- **One technical circuit ("Lighthouse Loop")** — now **1,057 m with 16 corners**, roughly 55–60 second autopilot laps and much quicker in a clean drift-assisted player lap, with variety in radii (17–33 m), turn angles (45–180°) and direction changes:
  start/finish straight → fast 90° left T1 sweeper (R33) → fast left/right S-kink (R26) → 90° top-right corner (R21) → infield dip (R18) → slow 180° hairpin (R18) → left 90° (R18) → tight right/left/right esses (R18) → sweeping multi-bend infield loop through the middle of the island (L95/R24, L65/R22, R70/R19, R80/R20) → long diagonal back straight → final left sweeper (R20/R23) past the lighthouse onto the main straight.
  Pure track only — asphalt, sand runoff, stone barriers. Geometry-checked at a 16.9 m minimum corner radius and 29.3 m self-clearance so every corner is driveable and walls never overlap.

## Session Flow

1. **Start screen:** title, controls, and the question *"On-screen touch controls?"* with Yes/No choices (defaults to the detected device, remembered between visits), plus Start Race. Shows the saved best lap and a "Ghost ready" chip when one is stored.
2. **3-2-1-GO** standing start; the single-lap timer starts at GO. The car launches with all four wheels on the ground and no scripted wheelie.
3. **One timed lap.** Completing the full circuit ends the run.
4. **Results screen:** lap time, previous best comparison, "New Best!" badge when applicable, recent attempts list, and Race Again / Main Menu.

## Ghost & Timing

- Translucent **ghost roadster** replays the saved best lap in real time alongside the player from GO (recorded at 20 Hz and interpolated).
- **Live delta** vs. the best lap, computed by track progress.
- Best lap, ghost trace, and the six most recent attempts persist in `localStorage`.
- **HUD:** current time, best time, live delta, rotating minimap, compact speedometer, pause / reset / mute controls.
- **Pause menu** (`Esc` / `P`): resume, restart, main menu. Times and physics freeze while paused.

## Controls & Audio

- **Keyboard:** arrows or `WASD` (steer, gas, brake/reverse), `R` to reset onto the track, `Esc`/`P` to pause, `M` to mute.
- **Touch (opt-in via the start prompt):** steer left/right on the left thumb, gas/brake/reverse on the right; multi-touch supported.
- **Gamepad:** not included for the prototype.
- **Procedural WebAudio:** engine hum pitched to speed and throttle, tyre screech on slides, sand/off-road rumble, wind and ocean ambience, countdown beeps, finish chime, collision thud, and a **chill synth / lo-fi loop** — all synthesized, no audio files. Mute toggle.

## Tech & Scope

- **Vanilla JS + Vite + Three.js + `@dimforge/rapier3d-compat` (Rapier 0.21 WASM)**; procedural geometry and audio, no external runtime assets.
- **Fixed 120 Hz physics step** with an accumulator; deterministic Node simulations drive the unit tests and autopilot lap checks.
- **In scope:** 1 car, 1 track, 1 timed lap, ghost, results, restart, keyboard + touch.
- **Out of scope for now:** extra cars/tracks, opponents, boost pads, jumps, shortcuts, hazards, upgrades, multiplayer, gamepads, online leaderboards.

## Revision notes (post-playtest)

- **Physics:** the initial custom arcade model was replaced with a real physics engine (Rapier ray-cast vehicle) and a much larger test/tuning suite for weight transfer, braking, reversing, sand limits and barrier impacts.
- **Circuit:** extended from 691 m / 10 corners to 1,015 m / 13 corners with a wider spread of radii, 45° flicks, a 180° slow hairpin and two S-bends.
- **Camera:** moved back, up and further ahead to improve visibility into upcoming corners.
- **Scenery:** island, ocean, scenery density, shadow range, menu framing and minimap adapted to the larger circuit; lighthouse placed on the clifftop outside the final west corner.
- **Handling & steering update:** keyboard steering is now progressive (lock ramps to full over ~0.5 s, instant straighten on release); the default car is looser and faster (all-wheel drive, 13,500 N, 38 m/s cap, 0–100 km/h ~2.8 s, front/rear grip split plus a slip-angle drift controller so sustained full steering drifts steadily without braking while taps and half steering grip cleanly); braking rebalanced for four planted wheels.
- **Circuit update:** added a sweeping multi-bend infield loop plus a diagonal back straight to use the island interior, lengthening the circuit to 1,057 m / 16 corners (min radius 16.9 m, clearance 29.3 m); menu camera reframed on the final corner and lighthouse.
- **Lateral grip update:** doubled tyre slip grip (1.5/1.15 → 3.0/2.3) and steering-lock lateral-acceleration target (30 → 60 m/s²), roughly doubling measured cornering capability from ~1.3 g to ~2.6 g steady (~2.8 g peak) while keeping sustained-steer drift and release recovery intact.
- **Feel update:** electric-motor low-end torque (13,500 → 18,000 N, torque-curve exponent 1.8 → 4.0, 0–100 km/h ~2.6 → ~2.1 s, stronger pull through 50–120 km/h) and firmer rebound damping so braking stays four-wheeled; drift target raised 0.28 → 0.35 rad with a steeper steering exponent (2.0 → 2.4) so held drifts slide a little more (~24°) while half-lock grip stays clean and release recovery stays instant.
