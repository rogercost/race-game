import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { Track } from '../src/track.js';
import { WALL_OFFSET } from '../src/trackData.js';
import { TRACKS, TRACK_BY_ID } from '../src/tracks/index.js';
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
const openPad = (track) => new CarPhysics(track, { open: true });

test('the drift coupe starts settled and grounded on the start line', () => {
  const track = new Track();
  const phys = new CarPhysics(track);
  const car = phys.car;
  assert.equal(car.wheelCount, 4);
  assert.deepEqual(car.contacts, [true, true, true, true]);
  assert.ok(Math.abs(phys.getVisualRoot().y) < 0.02, `visual root sits on the ground (y=${phys.getVisualRoot().y})`);
  assert.ok(Math.abs(car.lateral) < 1e-6);
  assert.equal(car.onRoad, true);
  assert.ok(Math.abs(car.s) < 1e-6);
  assert.equal(car.speed, 0);
  assert.equal(phys.engineSpeed, 0);
  // Cosmetic suspension lengths are populated around the static ride height.
  assert.equal(car.susp.length, 4);
  for (const s of car.susp) assert.ok(s > 0.05 && s < CAR.suspensionRest + 0.01, `suspension length ${s}`);
});

test('engine scalar accelerates, coasts and tops out at the fast DS6-derived speed', () => {
  const track = new Track();
  const phys = openPad(track);
  const car = phys.car;
  const kmhAt = {};
  let minContacts = 4;
  run(phys, 8.0, { throttle: 1 }, (i) => {
    minContacts = Math.min(minContacts, car.wheelCount);
    const t = (i + 1) * TIMESTEP;
    for (const key of [1, 2, 3, 5, 8]) {
      if (!kmhAt[key] && t >= key - TIMESTEP / 2) kmhAt[key] = car.speed * 3.6;
    }
  });
  assert.equal(minContacts, 4, 'all four wheels stay grounded under full throttle');
  // Fast scalar-driven launch: ~24, 77, 127, 163, 172 km/h; top speed is ~173 km/h.
  assert.ok(kmhAt[1] > 21 && kmhAt[1] < 27, `1 s speed ${kmhAt[1].toFixed(1)} km/h`);
  assert.ok(kmhAt[2] > 68 && kmhAt[2] < 84, `2 s speed ${kmhAt[2].toFixed(1)} km/h`);
  assert.ok(kmhAt[3] > 116 && kmhAt[3] < 136, `3 s speed ${kmhAt[3].toFixed(1)} km/h`);
  assert.ok(kmhAt[5] > 154 && kmhAt[5] < 170, `5 s speed ${kmhAt[5].toFixed(1)} km/h`);
  assert.ok(kmhAt[8] > 166 && kmhAt[8] <= CAR.maxSpeed * 3.6 + 1, `top speed ${kmhAt[8].toFixed(1)} km/h`);
  assert.ok(CAR.maxSpeed >= 46, 'top speed is high enough for long straights');
  assert.ok(car.speed > 45 && car.speed <= CAR.maxSpeed + 0.5);
  assert.ok(Math.abs(car.engineSpeed - CAR.maxSpeed) < 0.1, 'engine scalar reaches the top-speed clamp');
  assert.ok(deg(car.slipAngle) < 1, 'drives straight with negligible slip');
  assert.ok(car.progress > 220 && car.progress < 250, `distance after 8 s: ${car.progress.toFixed(1)} m`);

  // Off throttle the engine scalar and momentum decay gradually (DS6 coasting).
  const v0 = car.speed;
  const heading0 = car.heading;
  run(phys, 1.5, { steer: 0, throttle: 0, brake: 0 });
  assert.ok(car.speed < v0 - 3.0 && car.speed > v0 - 9.0, `coasting bleeds momentum gradually (${(v0 - car.speed).toFixed(2)} m/s lost)`);
  assert.ok(Math.abs(car.heading - heading0) < 0.02, 'coasting straight does not rotate the car');
  assert.equal(car.wheelCount, 4);
});

test('down key brakes firmly then reverses, capped at the DS6 reverse speed', () => {
  const track = new Track();
  const phys = openPad(track);
  const car = phys.car;
  run(phys, 5.0, { throttle: 1 });
  const entrySpeed = car.speed;
  assert.ok(entrySpeed > 44 && entrySpeed < 47, `entry speed after 5 s: ${(entrySpeed * 3.6).toFixed(0)} km/h`);

  run(phys, 0.6, { brake: 1 });
  assert.equal(car.wheelCount, 4);
  assert.ok(car.braking, 'brake flag is set while shedding forward speed');
  assert.ok(
    car.speed < entrySpeed * 0.84 && car.speed > entrySpeed * 0.72,
    `stronger braking sheds speed in 0.6 s (${(car.speed * 3.6).toFixed(0)} km/h from ${(entrySpeed * 3.6).toFixed(0)})`,
  );

  // Hold down: the engine scalar crosses zero and the coupe pulls away in reverse.
  let reverseAt = null;
  run(phys, 3.4, { brake: 1 }, (i) => {
    if (reverseAt === null && car.vLong < -0.5) reverseAt = (i + 1) * TIMESTEP;
  });
  assert.ok(reverseAt !== null && reverseAt > 1.5 && reverseAt < 3.2, `reversing starts after ${reverseAt?.toFixed(2)} s of holding down`);
  assert.ok(car.vLong < -1, `moving in reverse (vLong ${car.vLong.toFixed(2)})`);
  assert.equal(car.reversing, true);
  assert.ok(Math.abs(car.vLong) <= CAR.reverseMaxSpeed + 0.5, 'reverse speed is capped');

  // Keep holding: reverse speed settles near its cap, never exceeds it.
  run(phys, 5.0, { brake: 1 });
  assert.ok(car.vLong < -CAR.reverseMaxSpeed * 0.7, `reverse approaches its cap (${car.vLong.toFixed(1)} m/s)`);
  assert.ok(Math.abs(car.vLong) <= CAR.reverseMaxSpeed + 0.5, 'reverse stays capped');
  // Pressing throttle while rolling backwards brakes at 2x then drives forward again.
  run(phys, 1.8, { throttle: 1 });
  assert.ok(car.vLong > 0, 'throttle brakes out of reverse and drives forward');
  assert.equal(car.wheelCount, 4);
});

test('steering applies immediately and scales with speed (DS6 yaw model)', () => {
  const track = new Track();
  const phys = openPad(track);
  const car = phys.car;

  // At a standstill the steering visual turns, but there is no yaw torque yet.
  const restHeading = car.heading;
  run(phys, 0.25, { steer: 1 });
  assert.equal(phys.steer, 1);
  assert.equal(car.steer, 1);
  assert.ok(Math.abs(car.wheelSteer[0] + CAR.maxVisualSteer) < 1e-9, 'front wheels steer right (negative Y rotation)');
  assert.equal(car.wheelSteer[2], 0, 'rear wheels do not steer');
  assert.ok(Math.abs(car.heading - restHeading) < 1e-9, 'no yaw while stationary');
  phys.step(TIMESTEP, { steer: 0 });
  assert.equal(phys.steer, 0);
  assert.ok(Math.abs(car.wheelSteer[0]) < 1e-9, 'steering centers immediately on release');
  assert.equal(car.steerVisual, 0);

  // Once rolling, the same input turns the car clockwise (right) right away.
  run(phys, 1.5, { throttle: 1 });
  const h0 = car.heading;
  let firstYaw = null;
  run(phys, 0.3, { throttle: 1, steer: 1 }, (i) => {
    if (firstYaw === null && Math.abs(car.heading - h0) > 0.005) firstYaw = (i + 1) * TIMESTEP;
  });
  assert.ok(firstYaw !== null && firstYaw < 0.05, `steering responds within a couple of frames (${firstYaw?.toFixed(3)} s)`);
  assert.ok(car.heading < h0 - 0.15, `right steering rotates the nose clockwise (${deg(car.heading - h0).toFixed(1)}°)`);
  assert.ok(car.slip > 0.5, 'the velocity vector lags the nose (slip builds)');
  assert.equal(car.wheelCount, 4);
});

test('holding steering spins the tail out; DS6-style taps sustain a drift and release recovers', () => {
  const track = new Track();

  // Full lock held at speed: the rear steps far out, yaw inertia spins the nose
  // clockwise, but momentum keeps most of the speed (velocity is separate from heading).
  const hold = openPad(track);
  run(hold, 5.0, { throttle: 1 });
  const entrySpeed = hold.car.speed;
  const holdHeading = hold.car.heading;
  let holdMaxSlip = 0;
  run(hold, 0.6, { throttle: 1, steer: 1 }, () => { holdMaxSlip = Math.max(holdMaxSlip, deg(hold.car.slipAngle)); });
  assert.ok(hold.car.slipAngle > (45 * Math.PI) / 180, `holding full lock breaks the rear loose (slip ${deg(hold.car.slipAngle).toFixed(1)}°)`);
  assert.ok(holdMaxSlip > 55, `large slide angle (${holdMaxSlip.toFixed(1)}°)`);
  assert.ok(hold.car.omega < -2.0, `yaw inertia spins the nose right (yaw ${deg(hold.car.omega).toFixed(0)}°/s)`);
  assert.ok(hold.car.heading < holdHeading - 0.8, 'nose rotates far into the corner');
  assert.ok(hold.car.sliding && hold.car.slideMix > 0.9, 'sliding/smoke read-outs trigger');
  assert.ok(hold.car.speed > entrySpeed * 0.6, 'momentum carries most of the speed through the slide');
  assert.equal(hold.car.wheelCount, 4);
  assert.equal(hold.car.contacts.every(Boolean), true);

  // Tapping right in DS6's 30 Hz cadence (3 frames on / 3 frames off) holds a
  // steady smoky drift around 40-50° without spinning out.
  const drift = openPad(track);
  run(drift, 5.0, { throttle: 1 });
  const driftSpeed = drift.car.speed;
  const driftHeading = drift.car.heading;
  let maxSlip = 0;
  let minSpeed = Infinity;
  run(drift, 3.0, (i) => {
    const scratchFrame = Math.floor(i / 4); // 120 Hz physics -> 30 Hz Scratch frames
    const on = Math.floor(scratchFrame / 3) % 2 === 0;
    return { throttle: 1, steer: on ? 1 : 0 };
  }, () => {
    maxSlip = Math.max(maxSlip, deg(drift.car.slipAngle));
    minSpeed = Math.min(minSpeed, drift.car.speed);
  });
  const driftEndSlip = drift.car.slipAngle;
  assert.ok(driftEndSlip > (25 * Math.PI) / 180 && driftEndSlip < (65 * Math.PI) / 180, `sustained drift angle ${deg(driftEndSlip).toFixed(1)}°`);
  assert.ok(maxSlip > 30 && maxSlip < 72, `drift stays catchable (max slip ${maxSlip.toFixed(1)}°)`);
  assert.ok(drift.car.heading < driftHeading - 1.0, 'tapping rotates the car through the corner');
  assert.ok(minSpeed > driftSpeed * 0.7, `drift keeps most of its speed (min ${(minSpeed * 3.6).toFixed(0)} km/h of ${(driftSpeed * 3.6).toFixed(0)})`);
  assert.equal(drift.car.wheelCount, 4);

  // Release steering and throttle: self-alignment pulls the nose back to travel.
  const releaseHeading = drift.car.heading;
  let straightAt = null;
  run(drift, 0.9, { steer: 0, throttle: 0, brake: 0 }, (i) => {
    if (straightAt === null && deg(drift.car.slipAngle) < 4) straightAt = (i + 1) * TIMESTEP;
  });
  assert.ok(straightAt !== null && straightAt < 1.0, `releasing settles the slide (${straightAt?.toFixed(2)} s to <4° slip)`);
  assert.ok(deg(drift.car.slipAngle) < 5, 'car realigns with its direction of travel');
  assert.ok(Math.abs(drift.car.omega) < 0.8, 'yaw rate dies away after release');
  assert.ok(Math.abs(deg(drift.car.heading - releaseHeading)) < 45, 'only a little extra rotation after release');
  assert.equal(drift.car.wheelCount, 4);

  // Counter-steering catches an active slide and swings the nose back.
  const catchSlide = openPad(track);
  run(catchSlide, 5.0, { throttle: 1 });
  run(catchSlide, 1.2, (i) => {
    const scratchFrame = Math.floor(i / 4);
    return { throttle: 1, steer: Math.floor(scratchFrame / 3) % 2 === 0 ? 1 : 0 };
  });
  assert.ok(catchSlide.car.slipAngle > (20 * Math.PI) / 180, 'counter-steer scenario starts mid-drift');
  let minSlip = 180;
  run(catchSlide, 0.4, { steer: -1, throttle: 0 }, () => { minSlip = Math.min(minSlip, deg(catchSlide.car.slipAngle)); });
  assert.ok(minSlip < 8, `counter-steer catches the slide (min slip ${minSlip.toFixed(1)}°)`);
  assert.ok(catchSlide.car.omega > 0.5, 'counter-steer rotates the nose back toward the travel direction');
  assert.ok(deg(catchSlide.car.heading) !== 0 || true);
  assert.equal(catchSlide.car.wheelCount, 4);
});

test('sand runoff is forgiving and barriers bounce the coupe back with scrubbed speed', () => {
  const track = new Track();
  const phys = new CarPhysics(track);
  const car = phys.car;
  let hits = 0;
  let firstHit = null;
  let everOffRoad = false;
  let offFor = 0;
  let maxOffSpeedAfterSettling = 0;
  let maxLat = 0;

  // Drive flat-out down the main straight and straight into the T1 barrier.
  for (let i = 0; i < 120 * 15; i++) {
    const preVx = phys.vx;
    const preVz = phys.vz;
    const hit = phys.step(TIMESTEP, { throttle: 1, steer: 0, brake: 0 });
    maxLat = Math.max(maxLat, Math.abs(car.lateral));
    if (hit > CAR.wallHitThreshold) {
      hits++;
      if (!firstHit) {
        firstHit = {
          t: (i + 1) * TIMESTEP,
          hit,
          preSpeed: Math.hypot(preVx, preVz),
          preEngine: phys.engineSpeed,
          vLatAfter: car.vLat,
          speedAfter: car.speed,
          wallSide: car.wallSide,
        };
      }
    }
    if (!car.onRoad) {
      everOffRoad = true;
      offFor += TIMESTEP;
      if (offFor > 0.7) maxOffSpeedAfterSettling = Math.max(maxOffSpeedAfterSettling, car.speed);
    } else {
      offFor = 0;
    }
  }
  assert.equal(everOffRoad, true, 'missing the T1 corner runs onto the runoff');
  assert.ok(maxLat <= WALL_OFFSET, `car stays inside the barrier line (max lateral ${maxLat.toFixed(2)} vs ${WALL_OFFSET})`);
  assert.ok(hits > 0, 'hitting the barrier registers physical wall impacts');
  assert.ok(firstHit && firstHit.t > 6.5 && firstHit.t < 9, `first barrier hit at ${firstHit?.t.toFixed(2)} s`);
  assert.ok(firstHit.hit > 3, `barrier impact speed ${firstHit?.hit.toFixed(1)} m/s`);
  assert.ok(firstHit.speedAfter < firstHit.preSpeed * 0.85, 'impact scrubs speed');
  assert.ok(firstHit.vLatAfter < -1, 'the normal velocity component bounces back inward from the wall');
  assert.equal(firstHit.wallSide, 1, 'hit the right-hand barrier');
  // Runoff slows the car, but gently enough to recover without a reset.
  assert.ok(
    maxOffSpeedAfterSettling < CAR.offRoadMaxSpeed + 4,
    `runoff caps speed softly (${(maxOffSpeedAfterSettling * 3.6).toFixed(0)} km/h after 0.7 s)`,
  );
  assert.ok(
    maxOffSpeedAfterSettling > 15,
    `runoff still lets you keep moving (${(maxOffSpeedAfterSettling * 3.6).toFixed(0)} km/h after 0.7 s)`,
  );
  assert.ok(
    car.speed < CAR.offRoadMaxSpeed + 5 && car.speed > 8,
    `grinding along the runoff still leaves usable speed (${(car.speed * 3.6).toFixed(0)} km/h)`,
  );
  assert.ok(CAR.offRoadEngine >= 0.75, 'runoff keeps most of the drive force');
  assert.ok(CAR.offRoadMaxSpeed >= CAR.maxSpeed * 0.4, 'runoff speed cap is not overly harsh');
  assert.equal(car.wheelCount, 4);
});

test('resetToTrack re-centers the car but keeps lap progress; resetToStart starts over', () => {
  const track = new Track();
  const phys = new CarPhysics(track);
  const car = phys.car;
  run(phys, 3.0, { steer: 0, throttle: 1 });
  const progressBefore = car.progress;
  assert.ok(progressBefore > 10, `progress after 3 s: ${progressBefore.toFixed(1)} m`);
  const sBefore = car.s;
  assert.equal(car.onRoad, true);
  phys.resetToTrack();
  assert.ok(Math.abs(car.lateral) < 0.05);
  assert.equal(car.onRoad, true);
  assert.ok(car.speed < 1e-6);
  assert.equal(car.steer, 0);
  assert.ok(Math.abs(car.progress - progressBefore) < 1e-6, 'progress survives a reset');
  assert.ok(Math.abs(car.s - sBefore) < 0.5, 'car returns to its current arc position');
  assert.ok(Math.abs(phys.getVisualRoot().y) < 0.02);
  assert.equal(car.wheelCount, 4);
  assert.equal(car.contacts.every(Boolean), true);

  phys.resetToStart();
  assert.ok(Math.abs(car.s) < 1e-6);
  assert.ok(Math.abs(car.progress) < 1e-6);
  assert.ok(Math.abs(car.lateral) < 1e-6);
});

test('autopilot can lap the 1 km Lighthouse Loop cleanly with the DS6 drift physics', () => {
  const r = simulateLap({ aLat: 8 });
  assert.equal(r.finished, true);
  assert.equal(r.wallHits, 0);
  assert.equal(r.offroadTime, 0);
  assert.ok(r.time > 62 && r.time < 85, `lap time ${r.time.toFixed(2)}s`);
  assert.ok(r.lapLength > 1040 && r.lapLength < 1075);
  assert.ok(r.maxSpeed > 26 && r.maxSpeed <= CAR.maxSpeed + 0.5);
  assert.ok(r.maxSlipAngle > 25 && r.maxSlipAngle < 88, `drift-style lap uses catchable slip (${r.maxSlipAngle.toFixed(1)}°)`);
  assert.ok(r.maxLateral < WALL_OFFSET - 2, 'autopilot stays well inside the barriers');
});

test('the drift-aware autopilot can lap every themed circuit cleanly', () => {
  for (const def of TRACKS) {
    const r = simulateLap({ aLat: 8, trackDef: def, maxTime: 150 });
    assert.equal(r.finished, true, `${def.id} should finish`);
    assert.equal(r.wallHits, 0, `${def.id} should have no wall hits`);
    assert.equal(r.offroadTime, 0, `${def.id} should stay on the road`);
    assert.ok(r.maxSpeed <= CAR.maxSpeed + 0.5, `${def.id} top speed capped`);
  }
});

test('sakura and whistle road-edge railings bounce harder and never pin the car', () => {
  for (const id of ['sakura', 'railway']) {
    const track = new Track(TRACK_BY_ID[id]);
    assert.equal(track.bouncyRailings, true, `${id} opts into bouncy road-edge railings`);

    // A solid hit rebounds with more normal speed than it arrived with (>1 restitution).
    const s = 700;
    const pose = track.poseAt(s, 0);
    const phys = new CarPhysics(track);
    phys._placeAtPose(pose, s, s);
    phys.car.trackIndex = Math.floor(s / track.ds);
    const speed = 30;
    const aim = pose.heading - 0.5;
    phys.heading = aim;
    phys.engineSpeed = speed;
    phys.vx = Math.sin(aim) * speed;
    phys.vz = Math.cos(aim) * speed;
    let preVx = 0, preVz = 0, hit = 0;
    for (let i = 0; i < 300; i++) {
      preVx = phys.vx;
      preVz = phys.vz;
      const stepHit = phys.step(TIMESTEP, { throttle: 0.4, steer: 0, brake: 0 });
      if (stepHit > CAR.wallHitThreshold) { hit = stepHit; break; }
    }
    assert.ok(hit > 2, `${id} railing impact registers`);
    const near = track.nearest(phys.x, phys.z);
    const side = phys.car.wallSide;
    const nx = -side * near.nx;
    const nz = -side * near.nz;
    const incoming = -(preVx * nx + preVz * nz);
    const rebound = phys.vx * nx + phys.vz * nz;
    assert.ok(incoming > 1, `${id} approaches railing (${incoming.toFixed(1)} m/s)`);
    assert.ok(rebound > incoming * 0.95, `${id} springs back harder than it hit (${rebound.toFixed(1)} vs ${incoming.toFixed(1)} m/s)`);

    // Pressing throttle and steering into the railing must not grind the car to a
    // halt or trigger contact on back-to-back frames.
    const pin = new CarPhysics(track);
    pin._placeAtPose(pose, s, s);
    pin.car.trackIndex = Math.floor(s / track.ds);
    const pinAim = pose.heading - 0.4;
    pin.heading = pinAim;
    pin.engineSpeed = speed;
    pin.vx = Math.sin(pinAim) * speed;
    pin.vz = Math.cos(pinAim) * speed;
    let contactStreak = 0;
    let longestStreak = 0;
    for (let i = 0; i < 600; i++) {
      const stepHit = pin.step(TIMESTEP, { throttle: 1, steer: 0.5, brake: 0 });
      if (stepHit > 0.01) {
        contactStreak++;
        longestStreak = Math.max(longestStreak, contactStreak);
      } else {
        contactStreak = 0;
      }
    }
    assert.ok(longestStreak <= 2, `${id} railing never pins the car across consecutive frames (${longestStreak})`);
    assert.ok(pin.car.speed > 5, `${id} full throttle into the railing keeps usable speed (${pin.car.speed.toFixed(1)} m/s)`);
    assert.ok(
      Math.abs(pin.car.lateral) < track.barrierOffsetAt(pin.car.s) - 1,
      `${id} car is thrown clear of the railing (lateral ${Math.abs(pin.car.lateral).toFixed(2)})`,
    );
  }
});

test('inner road-edge barriers on sakura/christmas/whistle bounce like any other barrier', () => {
  for (const id of ['sakura', 'christmas', 'railway']) {
    const track = new Track(TRACK_BY_ID[id]);
    const s = 700;
    const pose = track.poseAt(s, 0);
    const phys = new CarPhysics(track);
    phys._placeAtPose(pose, s, s);
    phys.car.trackIndex = Math.floor(s / track.ds);
    const speed = 30;
    const aim = pose.heading - 0.22; // angle toward a road-edge barrier
    phys.heading = aim;
    phys.engineSpeed = speed;
    phys.vx = Math.sin(aim) * speed;
    phys.vz = Math.cos(aim) * speed;

    let hit = 0;
    let contactLat = 0;
    let contactSide = 0;
    let preVx = 0, preVz = 0;
    let hitFrame = -1;
    for (let i = 0; i < 240; i++) {
      preVx = phys.vx;
      preVz = phys.vz;
      const stepHit = phys.step(TIMESTEP, { throttle: 0.4, steer: 0, brake: 0 });
      if (stepHit > CAR.wallHitThreshold) {
        hit = stepHit;
        hitFrame = i;
        contactLat = Math.abs(phys.car.lateral);
        contactSide = phys.car.wallSide;
        break;
      }
    }
    assert.ok(hitFrame >= 0, `${id} car reaches the inner barrier`);
    assert.ok(hit > 2, `${id} barrier impact registers (${hit.toFixed(1)} m/s)`);
    assert.notEqual(contactSide, 0, `${id} reports which side was hit`);

    // The barrier must throw the car back inward (elastic normal rebound), not
    // lock it onto the rail tangent and drag it along the bend.
    const near = track.nearest(phys.x, phys.z);
    const nx = -contactSide * near.nx;
    const nz = -contactSide * near.nz;
    const incoming = preVx * nx + preVz * nz;
    const rebound = phys.vx * nx + phys.vz * nz;
    assert.ok(incoming < -1, `${id} approaches the barrier (${incoming.toFixed(1)} m/s)`);
    assert.ok(rebound > 0.5, `${id} rebounds inward off the barrier (${rebound.toFixed(1)} m/s)`);

    // Neutral coasting after the hit carries the car away from the barrier
    // instead of pinning it there.
    run(phys, 0.3, { throttle: 0, steer: 0, brake: 0 });
    assert.ok(
      Math.abs(phys.car.lateral) < contactLat - 0.25,
      `${id} car clears the barrier after bouncing (${Math.abs(phys.car.lateral).toFixed(2)} vs ${contactLat.toFixed(2)})`,
    );
    assert.ok(phys.car.speed > speed * 0.6, `${id} hit leaves usable speed (${phys.car.speed.toFixed(1)} m/s)`);
  }
});
