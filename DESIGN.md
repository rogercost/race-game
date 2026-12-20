# Coastal Hot-Lap — Design Brief

A sunny, low-poly top-down drift time trial. One pale-mint retro wedge coupe, eight handcrafted themed circuits, per-track ghosts and local leaderboards, one perfect lap. Blocky arcade display type, angular polygonal UI panels and faceted menu backgrounds carry the low-poly look into the interface.

## Driving

- **Scratch Drifting Sim 6 physics (ported to 3D).** Handling is a 120 Hz continuous-time port of the player-collider script in surlo_gamez's Scratch project 877754742, rewritten in SI units in `src/physics.js` with no external physics engine:
  - A signed engine-speed scalar accelerates along the nose, coasts with friction, brakes at double rate and reverses; the world-space velocity vector is nudged toward the heading and multiplied by the DS6 grip factor, keeping sideways momentum independent of where the nose points.
  - Steering adds yaw torque proportional to `sqrt(speed)`; yaw has inertia and a self-alignment torque pulls the nose back toward the direction of travel. Steering applies immediately (no progressive ramp or speed-sensitive lock), so holding full lock at speed spins the tail out, DS6-style short taps sustain a steady ~45° drift, and releasing or counter-steering recovers the slide.
  - The Scratch "cobra" handling values (grip 0.98, angular friction 0.9, coast friction 0.99, turn speed 0.37, turn resistance 0.01) are converted to 120 Hz rates, tightened slightly (grip 0.975, angular friction 0.885) for more precise, planted lines, and rescaled to a 48 m/s (~173 km/h) top speed with a 2.2 s engine spool: scalar-driven launch (~0–100 km/h in ~2.4 s, ~150 km/h in ~3.9 s), ~72 s autopilot lap of Lighthouse Loop, a slightly tighter ~40–45° held-tap drift and reverse capped at ~17 m/s (~62 km/h).
  - Barrier lines are tested against the coupe's oriented footprint; normal velocity reflects with a 0.2 bounce (Scratch's `-1.2` impulse) and the engine scalar is multiplied by the travel-direction dot product before/after the hit. Impacts still register for camera shake, sparks and sound.
- **Forgiving runoff:** running wide is a soft time penalty rather than a trap — grip decay rises slightly (×1.2), drive keeps 80% force, the engine scalar caps at 24 m/s (~86 km/h) and light extra drag slows the coupe while kicking up dust, so it can keep rolling and recover. There is no auto-reset; a manual reset key (`R`) puts you back on the racing line facing forward with zeroed velocities while keeping the lap clock running and progress intact. Body roll, brake dive, squat and wheel travel are cosmetic suspension read-outs over the planar DS6 model.
- **Retro wedge coupe:** faceted pale-mint two-door matching the Unreal reference side profile — low smooth wedge body with a lower, tighter black roof and a single large opaque black side-glass/hatch sail per side (no B-pillar), rectangular lamps in black housings, blank white front plate, black bumper openings and beltline trim, amber corner/side markers, thick angular black wheel-arch lips, tuck-in black tyres with pale grey dish wheels, tinted windscreen over two taupe seats and a steering wheel, and a modest body-colour rear spoiler over a body-coloured rear bumper. All bodywork is procedural; no external assets.

## Camera & World

- **Pulled-back rotating top-down chase cam** that follows the car's travel direction, so the coupe visibly swings and slides in frame while the world stays calm. Compared with the first prototype it sits higher and further back (36 m base height, 15 m behind, 9.5 m look-ahead, 40° FOV, all scaling with speed) so braking zones and upcoming corners are visible earlier. Impacts add a brief camera shake.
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

- Translucent **ghost coupe** replays the saved best lap for the selected track in real time alongside the player from GO (recorded at 20 Hz and interpolated).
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

- **Vanilla JS + Vite + Three.js** with custom Scratch Drifting Sim 6-derived drift physics; procedural geometry, canvas text decals and audio, no external runtime assets.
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
- **Drift coupe & DS6 physics update:** replaced the white roadster with a polygonal grey-blue widebody drift coupe (camo livery, intercooler bumper, carbon hood, roll cage, multi-spoke wheels, roundel 07, GT wing) and replaced the Rapier ray-cast vehicle with a 120 Hz SI port of Scratch Drifting Sim 6's drift model (engine scalar, grip-decayed independent velocity vector, yaw inertia/self-alignment, 2× braking/reverse, 0.2 wall bounce and travel-dot speed scrub) plus runoff and cosmetic body lean. Lap time ~70 s with the drift-aware autopilot; bundle shrank to ~1.1 MB raw.
- **Reference redesign, top speed & forgiving runoff update:** restyled the car from the grey-blue liveried drift coupe to the clean pale-mint retro wedge coupe from the second reference (black two-tone roof and pillars, pop-up-style rectangular lamps in black housings, blank plate, black bumper openings and stripe, amber markers, dish wheels, low rear spoiler). Raised top speed 32 → 48 m/s (~115 → ~173 km/h) with engine spool 2.6 → 2.2 s for fast straights, capped reverse at ~17 m/s and widened the HUD speedometer to a 180 km/h scale. Softened runoff dramatically (engine cap 7.5 → 24 m/s, drive 55% → 80%, drag 4.5 → 1.0 m/s², grip penalty 0.8 → 0.2, excess drag 2.2 → 1.5) so off-track moments cost time instead of ending the run.
- **Tighter coupe & handling update:** brought the car in line with the Unreal Engine side-profile reference — lower sleeker black roof, one-piece opaque black side glass / hatch sail (removed the B-pillar), thick angular black wheel-arch lips, tucked-in wheels (track 0.84 → 0.82 m), body-coloured rear bumper and cleaner flanks. Tightened the DS6 handling slightly (frame grip 0.98 → 0.975, angular friction 0.9 → 0.885): held-tap drift settles around 43° instead of 46°, hold-lock slides a little less and the Lighthouse autopilot lap settles around 72 s.
