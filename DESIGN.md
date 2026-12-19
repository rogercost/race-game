# Coastal Hot-Lap — Design Brief

A sunny, low-poly top-down time trial. One convertible roadster, eight handcrafted themed circuits, per-track ghosts and local leaderboards, one perfect lap.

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
- **Eight themed low-poly worlds**, one per circuit, each built from procedural geometry on a shared scenery kit with its own palette, terrain, trees, hills/buildings, props and animations:
  - **Original · Coastal — Lighthouse Loop** (1,057 m): the original clifftop island with ocean, lighthouse, keeper's cottage, palms, sailboats, gulls, plus hillocks, extra pines/cypresses/broadleaf trees, beach cove with umbrellas and hut, pier with rowboat, gazebo, rock outcrops and flower meadow.
  - **Desert · Dunes — Cactus Canyon** (999 m): adobe pueblo outpost, palm oasis pool, rock arch, windmill ranch, skeleton, gold mine, mesas, dunes, cacti/agaves and tumbleweeds.
  - **Safari · Savanna — Savanna Sprint** (1,008 m): watering hole with flamingos and reeds, tented camp, viewing deck, windpump, acacias, baobabs, jeeps and animals.
  - **Mountains · Alpine — Alpine Ascent** (1,014 m): snow-capped massifs and backdrop ring, gondola line with moving cabins, alpine tarn with dock/boat, chalet village with chimney smoke, pines and snow patches.
  - **Pine · Forest Lake — Pine Hollow** (1,003 m): Cedar Lake with boardwalk/dock/rowboat, ranger cabin, sawmill, campsite, lookout tower, 400+ mixed pines/spruces/aspens and ferns.
  - **City · Downtown — Metro Grand Prix** (1,040 m): 48 varied buildings/towers, clock tower, arena, domed civic hall, Ferris wheel, fountain plaza with animated spray, billboards, metro station, lamps, parked cars/taxis and a park.
  - **Farms · Countryside — Barnyard Bend** (915 m): red barn, silo, farmhouse, windmill, crop fields and sunflower patches, orchard, duck pond, fenced paddock with cows/goats, tractor and hay bales.
  - **Airport · Airfield — Runway Rush** (926 m): glass terminal with jet bridges, control tower with radar, hangars, fuel farm, helipad, parked airliners/prop planes, taxiing jet, car park, runway lights and fence.
- **Original technical circuit ("Lighthouse Loop")** — **1,057 m with 16 corners**, roughly 55–60 second autopilot laps and much quicker in a clean drift-assisted player lap, with variety in radii (17–33 m), turn angles (45–180°) and direction changes:
  start/finish straight → fast 90° left T1 sweeper (R33) → fast left/right S-kink (R26) → 90° top-right corner (R21) → infield dip (R18) → slow 180° hairpin (R18) → left 90° (R18) → tight right/left/right esses (R18) → sweeping multi-bend infield loop through the middle of the island (L95/R24, L65/R22, R70/R19, R80/R20) → long diagonal back straight → final left sweeper (R20/R23) past the lighthouse onto the main straight.
  Pure track only — asphalt, sand runoff, stone barriers. Geometry-checked at a 16.9 m minimum corner radius and 29.3 m self-clearance so every corner is driveable and walls never overlap. The seven new circuits are all 915–1,040 m and geometry-checked (min radius 19.3–22.9 m, self-clearance 30.9–33.0 m); every track completes a clean 0-wall-hit autopilot lap.

## Session Flow

1. **Start screen:** title, **8-track picker** (tiles with theme and per-track best time), selected-track panel (name, theme, blurb, lap length, corners), saved-best strip, **driver-name field**, **per-track top-10 leaderboard**, controls, and the question *"On-screen touch controls?"* with Yes/No choices (defaults to the detected device, remembered between visits), plus Start Race. Picking a track swaps the 3D scene preview, palette, minimap and leaderboard immediately; the last chosen track is remembered.
2. **3-2-1-GO** standing start; the single-lap timer starts at GO. The car launches with all four wheels on the ground and no scripted wheelie.
3. **One timed lap.** Completing the full circuit ends the run.
4. **Results screen:** lap time, previous best comparison, "New Best!" badge when applicable, driver placement note, **track leaderboard** with the new run highlighted, recent attempts list, and Race Again / Main Menu.

## Ghost & Timing

- Translucent **ghost roadster** replays the saved best lap for the selected track in real time alongside the player from GO (recorded at 20 Hz and interpolated).
- **Live delta** vs. the track's best lap, computed by track progress.
- Best lap, ghost trace, and the six most recent attempts persist **per track** in `localStorage` (`coastal-hotlap-v2:<trackId>`; legacy original save still read as fallback).
- **Leaderboards:** entering a driver name (remembered in `localStorage`, defaults to `Racer`) adds each finished lap to that track's sorted top-10 local leaderboard (`coastal-hotlap-leaderboards-v1`); each track has its own board, shown on the menu and results screens with times.
- **HUD:** current time, best time, live delta, rotating themed minimap, compact speedometer, track name, pause / reset / mute controls.
- **Pause menu** (`Esc` / `P`): resume, restart, main menu. Times and physics freeze while paused.

## Controls & Audio

- **Keyboard:** arrows or `WASD` (steer, gas, brake/reverse), `R` to reset onto the track, `Esc`/`P` to pause, `M` to mute.
- **Touch (opt-in via the start prompt):** steer left/right on the left thumb, gas/brake/reverse on the right; multi-touch supported.
- **Gamepad:** not included for the prototype.
- **Procedural WebAudio:** engine hum pitched to speed and throttle, tyre screech on slides, sand/off-road rumble, wind and ocean ambience, countdown beeps, finish chime, collision thud, and a **chill synth / lo-fi loop** — all synthesized, no audio files. Mute toggle.

## Tech & Scope

- **Vanilla JS + Vite + Three.js + `@dimforge/rapier3d-compat` (Rapier 0.21 WASM)**; procedural geometry and audio, no external runtime assets.
- **Fixed 120 Hz physics step** with an accumulator; deterministic Node simulations drive the unit tests and autopilot lap checks.
- **In scope:** 1 car, 8 themed tracks with selectable track menu, 1 timed lap per run, per-track ghost, per-track local leaderboards with driver names, results, restart, keyboard + touch, theme-specific worlds (trees, hills, buildings, props, animations).
- **Out of scope for now:** extra cars, opponents, boost pads, jumps, shortcuts, hazards, upgrades, multiplayer, gamepads, online/verified leaderboards, track editor UI.

## Revision notes (post-playtest)

- **Physics:** the initial custom arcade model was replaced with a real physics engine (Rapier ray-cast vehicle) and a much larger test/tuning suite for weight transfer, braking, reversing, sand limits and barrier impacts.
- **Circuit:** extended from 691 m / 10 corners to 1,015 m / 13 corners with a wider spread of radii, 45° flicks, a 180° slow hairpin and two S-bends.
- **Camera:** moved back, up and further ahead to improve visibility into upcoming corners.
- **Scenery:** island, ocean, scenery density, shadow range, menu framing and minimap adapted to the larger circuit; lighthouse placed on the clifftop outside the final west corner.
- **Handling & steering update:** keyboard steering is now progressive (lock ramps to full over ~0.5 s, instant straighten on release); the default car is looser and faster (all-wheel drive, 13,500 N, 38 m/s cap, 0–100 km/h ~2.8 s, front/rear grip split plus a slip-angle drift controller so sustained full steering drifts steadily without braking while taps and half steering grip cleanly); braking rebalanced for four planted wheels.
- **Circuit update:** added a sweeping multi-bend infield loop plus a diagonal back straight to use the island interior, lengthening the circuit to 1,057 m / 16 corners (min radius 16.9 m, clearance 29.3 m); menu camera reframed on the final corner and lighthouse.
- **Lateral grip update:** doubled tyre slip grip (1.5/1.15 → 3.0/2.3) and steering-lock lateral-acceleration target (30 → 60 m/s²), roughly doubling measured cornering capability from ~1.3 g to ~2.6 g steady (~2.8 g peak) while keeping sustained-steer drift and release recovery intact.
- **Feel update:** electric-motor low-end torque (13,500 → 18,000 N, torque-curve exponent 1.8 → 4.0, 0–100 km/h ~2.6 → ~2.1 s, stronger pull through 50–120 km/h) and firmer rebound damping so braking stays four-wheeled; drift target raised 0.28 → 0.35 rad with a steeper steering exponent (2.0 → 2.4) so held drifts slide a little more (~24°) while half-lock grip stays clean and release recovery stays instant.
- **Multi-track & leaderboards update:** added 7 new themed circuits (desert, safari, mountains, pine, city, farms, airport) alongside an enriched original Lighthouse Loop — 8 total, each with its own control points, palette, world scenery/animation and menu framing, built via a shared procedural scenery kit (`src/worldKit.js`). Added the start-screen track picker with live scene preview, per-track ghost/best/attempt saves, a remembered driver-name field, and per-track top-10 leaderboards shown on the menu and results screen. All tracks verified for geometry, world build, and clean autopilot laps (`tools/check-tracks.mjs --sim`).
