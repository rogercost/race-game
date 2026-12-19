import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { Track } from '../src/track.js';
import { WALL_OFFSET } from '../src/trackData.js';
import { initPhysics, CarPhysics, CAR, TIMESTEP } from '../src/physics.js';
import { simulateLap } from '../tools/sim-lap.mjs';

before(async () => {
  await initPhysics();
});

function run(phys, seconds, input, onStep) {
  const n = Math.round(seconds / TIMESTEP);
  for (let i = 0; i < n; i++) {
    const hit = phys.step(TIMESTEP, typeof input === 'function' ? input(i) : input);
    if (onStep) onStep(i, hit);
  }
}

const deg = (rad) => (rad * 180) / Math.PI;

test('ray-cast vehicle settles on its suspension with all four wheels grounded', () => {
  const track = new Track();
  const phys = new CarPhysics(track);
  const car = phys.car;
  assert.equal(car.wheelCount, 4);
  assert.ok(car.y > 0.45 && car.y < 0.75, `chassis ride height ${car.y}`);
  const root = phys.getVisualRoot();
  assert.ok(Math.abs(root.y) < 0.02, `visual root should sit on the ground (y=${root.y})`);
  assert.ok(Math.abs(car.lateral) < 1e-6);
  assert.equal(car.onRoad, true);
  assert.ok(Math.abs(car.s) < 1e-6);
  // Suspension lengths are populated (four numbers around the static ride sag).
  assert.equal(car.susp.length, 4);
  for (const s of car.susp) assert.ok(s > 0.05 && s < CAR.suspensionRest + 0.01);
});

test('acceleration, coasting and straight-line stability on the real track', () => {
  const track = new Track();
  const phys = new CarPhysics(track);
  const car = phys.car;
  let minContacts = 4;
  let t100 = null;
  let speedAt1s = 0;
  let speed2s = 0;
  let progress2s = 0;
  let elapsed = 0;
  run(phys, 2.0, { throttle: 1 }, (i) => {
    minContacts = Math.min(minContacts, car.wheelCount);
    elapsed = (i + 1) * TIMESTEP;
    if (i === 119) speedAt1s = car.speed;
    if (i === 239) { speed2s = car.speed; progress2s = car.progress; }
    if (t100 === null && car.speed * 3.6 >= 100) t100 = elapsed;
  });
  assert.equal(minContacts, 4, 'all wheels stay planted under full acceleration (no wheelies)');
  assert.ok(speedAt1s > 12.5, `electric-motor launch: ${(speedAt1s * 3.6).toFixed(0)} km/h after 1 s`);
  assert.ok(speed2s > 25 && speed2s < 32, `speed after 2s: ${(speed2s * 3.6).toFixed(0)} km/h`);
  assert.ok(progress2s > 22 && progress2s < 35, `progress after 2s: ${progress2s.toFixed(1)} m`);
  assert.equal(car.onRoad, true);
  assert.ok(Math.abs(car.lateral) < 0.5, `stays close to the centerline (lateral ${car.lateral.toFixed(2)})`);
  assert.ok(deg(car.slipAngle) < 2, 'drives straight with negligible slip');

  // Strong low-end torque: 0-100 km/h in about 2 s, then coasts down when the throttle is released.
  if (t100 === null) {
    run(phys, 0.5, { throttle: 1 }, () => {
      elapsed += TIMESTEP;
      if (t100 === null && car.speed * 3.6 >= 100) t100 = elapsed;
    });
  }
  assert.ok(t100 !== null && t100 > 1.7 && t100 < 2.4, `0-100 km/h time ${t100?.toFixed(2)} s`);
  assert.equal(car.wheelCount, 4);

  const v0 = car.speed;
  run(phys, 1.0, { steer: 0, throttle: 0, brake: 0 });
  assert.ok(car.speed < v0 - 1.0, `coasting should bleed speed (${(v0 - car.speed).toFixed(2)} m/s lost)`);
});

test('braking sheds speed smoothly, keeps wheels grounded, then reverses', () => {
  const track = new Track();
  const phys = new CarPhysics(track);
  const car = phys.car;
  run(phys, 2.2, { throttle: 1 });
  const entrySpeed = car.speed;
  assert.ok(entrySpeed > 17);
  let minContacts = 4;
  run(phys, 0.6, { brake: 1 }, () => { minContacts = Math.min(minContacts, car.wheelCount); });
  assert.equal(minContacts, 4, 'braking does not lift wheels off the ground');
  assert.ok(car.speed < entrySpeed * 0.8, `braking should scrub speed quickly (${(car.speed * 3.6).toFixed(0)} km/h)`);
  assert.ok(car.braking);

  // Keep holding brake: stop, then pull away in reverse.
  run(phys, 2.6, { brake: 1 });
  assert.ok(car.vLong < -1, `should be reversing after holding brake (vLong ${car.vLong.toFixed(2)})`);
  assert.ok(Math.abs(car.vLong) <= CAR.reverseMaxSpeed + 0.5, 'reverse speed is capped');
  assert.equal(car.wheelCount, 4);
});

test('keyboard steering ramps progressively and straightens instantly on release', () => {
  const track = new Track();
  const phys = new CarPhysics(track, { open: true });

  run(phys, 0.1, { steer: 1 });
  const early = phys.steer;
  assert.ok(early > 0.2 && early < 0.45, `10% steering input is gentle at 0.1 s (${early.toFixed(2)})`);
  run(phys, 0.15, { steer: 1 });
  const mid = phys.steer;
  assert.ok(mid > early + 0.15 && mid < 0.85, `lock keeps building toward half at 0.25 s (${mid.toFixed(2)})`);
  run(phys, 0.25, { steer: 1 });
  assert.ok(phys.steer > 0.99, `full lock is reached after ~0.5 s (${phys.steer.toFixed(2)})`);
  run(phys, 0.5, { steer: 1 });
  assert.equal(phys.steer, 1);

  // Releasing the key straightens the wheels immediately.
  phys.step(TIMESTEP, { steer: 0 });
  assert.equal(phys.steer, 0);
  assert.ok(Math.abs(phys.car.steerVisual) < 1e-9, 'wheel visual angle is centred on release');

  // Flicking to the opposite direction restarts the gentle ramp from zero.
  run(phys, 0.5, { steer: -1 });
  assert.equal(phys.steer, -1);
  run(phys, 0.1, { steer: 1 });
  assert.ok(phys.steer > 0.2 && phys.steer < 0.45, `direction change restarts the ramp (${phys.steer.toFixed(2)})`);
});

test('short taps stay tidy; holding full steering drifts without braking and releases cleanly', () => {
  const track = new Track();
  const open = () => new CarPhysics(track, { open: true });

  // Three quick keyboard taps at ~80 km/h: a small clean heading adjustment with almost no slide.
  const tap = open();
  run(tap, 1.9, { throttle: 1 });
  const tapHeading = tap.car.heading;
  for (let k = 0; k < 3; k++) {
    run(tap, 0.12, { steer: 1, throttle: 1 });
    run(tap, 0.12, { throttle: 1 });
  }
  const tapTurn = deg(tap.car.heading - tapHeading);
  assert.ok(tapTurn < -1 && tapTurn > -12, `taps give a small heading adjustment (${tapTurn.toFixed(1)}°)`);
  assert.ok(deg(tap.car.slipAngle) < 3, `taps do not break traction (slip ${deg(tap.car.slipAngle).toFixed(1)}°)`);
  assert.equal(tap.car.wheelCount, 4);

  // Half steering held at speed stays composed and grips.
  const half = open();
  run(half, 1.9, { throttle: 1 });
  const halfHeading = half.car.heading;
  let halfMaxSlip = 0;
  run(half, 1.2, { steer: 0.5, throttle: 1 }, () => { halfMaxSlip = Math.max(halfMaxSlip, deg(half.car.slipAngle)); });
  assert.ok(half.car.heading < halfHeading - 0.2, 'half lock turns the car');
  assert.ok(halfMaxSlip < 8, `half lock grips (max slip ${halfMaxSlip.toFixed(1)}°)`);
  assert.equal(half.car.wheelCount, 4);

  // Sustained full steering + throttle (no braking): the loose rear steps out into a steady drift.
  const drift = open();
  run(drift, 2.0, { throttle: 1 });
  const entrySpeed = drift.car.speed;
  assert.ok(entrySpeed > 19, `drift entry speed ${(entrySpeed * 3.6).toFixed(0)} km/h`);
  const driftHeading = drift.car.heading;
  let maxSlip = 0;
  let minContacts = 4;
  run(drift, 1.2, { steer: 1, throttle: 1 }, () => {
    maxSlip = Math.max(maxSlip, deg(drift.car.slipAngle));
    minContacts = Math.min(minContacts, drift.car.wheelCount);
  });
  assert.ok(deg(drift.car.slipAngle) > 10, `sustained steering drifts without braking (slip ${deg(drift.car.slipAngle).toFixed(1)}°)`);
  assert.ok(maxSlip > 21 && maxSlip < 34, `the drift slides more but stays catchable (max slip ${maxSlip.toFixed(1)}°)`);
  assert.ok(drift.car.heading < driftHeading - 0.4, 'drifting turns the nose into the corner');
  assert.ok(drift.car.speed > entrySpeed * 0.65, `drift retains most of its speed (${(drift.car.speed * 3.6).toFixed(0)} of ${(entrySpeed * 3.6).toFixed(0)} km/h)`);
  assert.equal(minContacts, 4, 'all wheels stay planted through the drift');

  // Releasing steering straightens the car immediately, without a tank-slapper.
  const releaseHeading = drift.car.heading;
  let straightTime = null;
  run(drift, 0.6, { steer: 0, throttle: 0, brake: 0 }, (i) => {
    if (straightTime === null && deg(drift.car.slipAngle) < 2) straightTime = (i + 1) * TIMESTEP;
  });
  assert.ok(straightTime !== null && straightTime < 0.5, `releasing settles the slide quickly (${straightTime?.toFixed(2)} s)`);
  assert.ok(Math.abs(deg(drift.car.heading - releaseHeading)) < 10, 'only a small amount of extra rotation after release');
  assert.ok(Math.abs(deg(drift.chassis.angvel().y)) < 10, 'yaw stops once steering is released');
  assert.equal(drift.car.wheelCount, 4);

  // Counter-steering catches an active slide and rotates back toward the travel direction.
  const catchSlide = open();
  run(catchSlide, 2.0, { throttle: 1 });
  run(catchSlide, 1.1, { steer: 1, throttle: 1 });
  assert.ok(deg(catchSlide.car.slipAngle) > 10, 'counter-steer scenario starts mid-drift');
  const catchHeading = catchSlide.car.heading;
  let minCounterSlip = 180;
  run(catchSlide, 0.45, { steer: -1, throttle: 0 }, () => {
    minCounterSlip = Math.min(minCounterSlip, deg(catchSlide.car.slipAngle));
  });
  assert.ok(minCounterSlip < 6, `counter-steer catches the slide (min slip ${minCounterSlip.toFixed(1)}°)`);
  assert.ok(deg(catchSlide.car.heading - catchHeading) > 4, 'counter-steer rotates the nose back toward the slide');
  assert.equal(catchSlide.car.wheelCount, 4);
});

test('cornering grip is doubled: steady half-lock at ~105 km/h pulls over 2.5 g', () => {
  const track = new Track();
  const phys = new CarPhysics(track, { open: true });
  const car = phys.car;
  run(phys, 2.8, { throttle: 1 });
  assert.ok(car.speed > 27, `entry speed ${(car.speed * 3.6).toFixed(0)} km/h`);

  // Hold half steering at full throttle and measure the centripetal acceleration from the
  // simulated velocity each step (the lateral g the tyres can actually sustain).
  let prev = phys.chassis.linvel();
  let sumG = 0;
  let peakG = 0;
  let samples = 0;
  let maxSlip = 0;
  let minContacts = 4;
  const steps = Math.round(1.0 / TIMESTEP);
  for (let i = 0; i < steps; i++) {
    phys.step(TIMESTEP, { steer: 0.5, throttle: 1 });
    const cur = phys.chassis.linvel();
    const speed = Math.hypot(cur.x, cur.z);
    const ax = (cur.x - prev.x) / TIMESTEP;
    const az = (cur.z - prev.z) / TIMESTEP;
    const lateralG = Math.abs((cur.x * az - cur.z * ax) / speed) / 9.81;
    if (speed > 1 && i > 36) {
      peakG = Math.max(peakG, lateralG);
      if (i >= steps / 2) { sumG += lateralG; samples++; }
    }
    prev = cur;
    maxSlip = Math.max(maxSlip, deg(car.slipAngle));
    minContacts = Math.min(minContacts, car.wheelCount);
  }
  const avgG = sumG / Math.max(samples, 1);
  assert.ok(avgG > 2.5, `steady cornering averages ${avgG.toFixed(2)} g (want > 2.5 g)`);
  assert.ok(peakG > 2.6, `peak cornering reaches ${peakG.toFixed(2)} g (want > 2.6 g)`);
  assert.ok(maxSlip < 12, `high-g cornering stays composed (slip ${maxSlip.toFixed(1)}°)`);
  assert.equal(minContacts, 4, 'all four wheels stay planted at ~2.6 g');
});

test('a brake tap mid-corner rotates the car without spinning it out', () => {
  const track = new Track();
  const phys = new CarPhysics(track, { open: true });
  const car = phys.car;
  run(phys, 1.9, { throttle: 1 });
  run(phys, 0.45, { steer: 0.55, throttle: 1 });
  assert.ok(deg(car.slipAngle) < 3, 'entry is still gripping');
  const beforeHeading = car.heading;
  const beforeSpeed = car.speed;
  let maxSlip = 0;
  let minContacts = 4;
  run(phys, 0.3, { steer: 0.75, throttle: 0, brake: 0.8 }, () => {
    maxSlip = Math.max(maxSlip, deg(car.slipAngle));
    minContacts = Math.min(minContacts, car.wheelCount);
  });
  const yawDelta = deg(car.heading - beforeHeading);
  assert.ok(yawDelta < -8, `brake + steering rotates the nose into the corner (${yawDelta.toFixed(1)}°)`);
  assert.ok(maxSlip < 12, `trail braking stays catchable (max slip ${maxSlip.toFixed(1)}°)`);
  assert.equal(minContacts, 4);
  assert.ok(car.speed < beforeSpeed, 'braking slows the car');

  // Unwind the steering and coast: the car straightens up instead of spinning.
  const afterBrakeHeading = car.heading;
  run(phys, 0.7, { steer: 0, throttle: 0, brake: 0 });
  assert.ok(deg(car.slipAngle) < 4, `car settles after unwinding (slip ${deg(car.slipAngle).toFixed(1)}°)`);
  const coastTurn = deg(car.heading - afterBrakeHeading);
  assert.ok(coastTurn > -80 && coastTurn < 5, `car carries a little sliding momentum but does not spin out (${coastTurn.toFixed(1)}°)`);
  const yawRate = Math.abs(deg(phys.chassis.angvel().y));
  assert.ok(yawRate < 45, `yaw rate decays as the tyres catch the slide (${yawRate.toFixed(0)}°/s)`);
  assert.equal(car.wheelCount, 4);
});

test('sand runoff caps speed and barrier colliders are physical', () => {
  const track = new Track();
  const phys = new CarPhysics(track);
  const car = phys.car;
  let hits = 0;
  let maxLat = 0;
  let everOffRoad = false;
  let offFor = 0;
  let maxOffSpeedAfterSettling = 0;
  for (let i = 0; i < 120 * 5; i++) {
    const hit = phys.step(TIMESTEP, { steer: 1, throttle: 1, brake: 0 });
    if (hit > 0) hits++;
    maxLat = Math.max(maxLat, Math.abs(car.lateral));
    if (!car.onRoad) {
      everOffRoad = true;
      offFor += TIMESTEP;
      if (offFor > 0.7) maxOffSpeedAfterSettling = Math.max(maxOffSpeedAfterSettling, car.speed);
    } else {
      offFor = 0;
    }
  }
  assert.equal(everOffRoad, true, 'turning hard from the start line runs onto the sand');
  assert.ok(maxLat <= WALL_OFFSET, `car center must stay inside the barrier line (max lateral ${maxLat.toFixed(2)} vs ${WALL_OFFSET})`);
  assert.ok(hits > 0, 'holding lock into the barrier registers at least one physical impact');
  assert.ok(maxOffSpeedAfterSettling < 8, `sand should slow the car heavily (${(maxOffSpeedAfterSettling * 3.6).toFixed(0)} km/h)`);
  assert.ok(car.speed < 6, 'grinding along wall and sand leaves the car almost stopped');
});

test('resetToTrack re-centers the car but keeps lap progress; resetToStart starts over', () => {
  const track = new Track();
  const phys = new CarPhysics(track);
  const car = phys.car;
  run(phys, 2.0, { steer: 0.25, throttle: 1 });
  const progressBefore = car.progress;
  assert.ok(progressBefore > 10);
  const sBefore = car.s;
  phys.resetToTrack();
  assert.ok(Math.abs(car.lateral) < 0.05);
  assert.equal(car.onRoad, true);
  assert.ok(car.speed < 1e-6);
  assert.ok(Math.abs(car.progress - progressBefore) < 1e-6, 'progress survives a reset');
  assert.ok(Math.abs(car.s - sBefore) < 0.5, 'car returns to its current arc position');
  assert.ok(Math.abs(phys.getVisualRoot().y) < 0.02);
  assert.equal(car.wheelCount, 4);

  phys.resetToStart();
  assert.ok(Math.abs(car.s) < 1e-6);
  assert.ok(Math.abs(car.progress) < 1e-6);
  assert.ok(Math.abs(car.lateral) < 1e-6);
});

test('autopilot can lap the 1 km Lighthouse Loop cleanly with the Rapier car', () => {
  const r = simulateLap({ aLat: 16 });
  assert.equal(r.finished, true);
  assert.equal(r.wallHits, 0);
  assert.equal(r.offroadTime, 0);
  assert.ok(r.time > 44 && r.time < 56, `lap time ${r.time.toFixed(2)}s`);
  assert.ok(r.lapLength > 1040 && r.lapLength < 1075);
  assert.ok(r.maxSpeed > 27 && r.maxSpeed <= CAR.maxSpeed + 0.5);
  assert.ok(r.maxSlipAngle < 10);
});
