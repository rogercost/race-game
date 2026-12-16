import test from 'node:test';
import assert from 'node:assert/strict';
import { Track } from '../src/track.js';
import {
  CAR,
  createCarState,
  startCar,
  resetCarToTrack,
  stepCar,
  holdCar,
} from '../src/physics.js';
import { MAX_LATERAL } from '../src/trackData.js';
import { simulateLap } from '../tools/sim-lap.mjs';

const DT = 1 / 120;

function run(car, track, seconds, input) {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n; i++) stepCar(car, input, track, DT);
}

/** A tiny mock of the Track API representing an infinitely wide, straight road. */
function openTrack() {
  const length = 500000;
  return {
    length,
    count: length,
    ds: 1,
    samples: [],
    nearest(x, z) {
      // Lateral is reported tiny so the car always counts as on-asphalt and never hits a barrier.
      return {
        index: 0,
        s: ((z % length) + length) % length,
        lateral: -x * 1e-6,
        along: 0,
        cx: 0,
        cz: z,
        tx: 0,
        tz: 1,
        nx: -1,
        nz: 0,
        heading: 0,
      };
    },
    poseAt(s) {
      return { x: 0, z: s, heading: 0, tx: 0, tz: 1, nx: -1, nz: 0 };
    },
  };
}

test('acceleration, coasting and top-speed behaviour on the real track', () => {
  const track = new Track();
  const car = createCarState();
  startCar(car, track);
  assert.ok(Math.abs(car.lateral) < 1e-6);
  assert.equal(car.onRoad, true);

  run(car, track, 2.0, { steer: 0, throttle: 1, brake: 0 });
  assert.ok(car.speed > 18 && car.speed < 26, `speed after 2s: ${car.speed.toFixed(1)} m/s`);
  assert.ok(car.progress > 15, `progress after 2s: ${car.progress.toFixed(1)} m`);
  assert.ok(car.onRoad);
  assert.ok(Math.abs(car.lateral) < 0.6, `should stay close to the centerline (lateral ${car.lateral.toFixed(2)})`);

  const speedBeforeCoast = car.speed;
  run(car, track, 1.0, { steer: 0, throttle: 0, brake: 0 });
  assert.ok(car.speed < speedBeforeCoast - 2, 'coasting should slow the car noticeably');
});

test('braking stops the car and holding brake reverses', () => {
  const track = new Track();
  const car = createCarState();
  startCar(car, track);
  run(car, track, 1.5, { steer: 0, throttle: 1, brake: 0 });
  const entrySpeed = car.speed;
  assert.ok(entrySpeed > 15);
  run(car, track, 0.5, { steer: 0, throttle: 0, brake: 1 });
  assert.ok(car.speed < entrySpeed * 0.6, `braking should scrub speed quickly (${car.speed.toFixed(1)})`);
  run(car, track, 2.0, { steer: 0, throttle: 0, brake: 1 });
  assert.ok(car.vLong < -2, `should be reversing, vLong=${car.vLong.toFixed(2)}`);
  assert.ok(Math.abs(car.speed) <= CAR.reverseMaxSpeed + 0.1, 'reverse speed is capped');
});

test('moderate steering grips; hard steering at speed slides and recovers', () => {
  const track = openTrack();
  const car = createCarState();
  startCar(car, track);
  run(car, track, 2.2, { steer: 0, throttle: 1, brake: 0 });
  assert.ok(car.speed > 19);

  // Half lock: a clean, grippy corner.
  run(car, track, 0.6, { steer: 0.5, throttle: 1, brake: 0 });
  assert.ok(car.heading < -0.15, 'right steering reduces heading (yaw to the right)');
  assert.ok(car.slip < 0.6, `moderate steering should grip (slip ${car.slip.toFixed(2)})`);
  assert.equal(car.sliding, false);

  // Full lock at speed: the rear steps out.
  const car2 = createCarState();
  startCar(car2, track);
  run(car2, track, 2.2, { steer: 0, throttle: 1, brake: 0 });
  run(car2, track, 0.75, { steer: 1, throttle: 1, brake: 0 });
  assert.ok(car2.slip > 2.5, `hard steering at speed should slide (slip ${car2.slip.toFixed(2)})`);
  assert.equal(car2.sliding, true);

  // Ease off and the car straightens itself quickly.
  run(car2, track, 0.45, { steer: 0, throttle: 0, brake: 0 });
  assert.ok(car2.slip < 0.5, `slide should recover when steering is released (slip ${car2.slip.toFixed(2)})`);
});

test('a brake tap mid-corner provokes a slide and throttle recovers it', () => {
  const track = openTrack();
  const car = createCarState();
  startCar(car, track);
  run(car, track, 1.9, { steer: 0, throttle: 1, brake: 0 });
  run(car, track, 0.35, { steer: 0.55, throttle: 1, brake: 0 });
  assert.ok(car.slip < 0.5, 'entry should still be gripping');
  run(car, track, 0.28, { steer: 0.8, throttle: 0, brake: 1 });
  assert.ok(car.slip > 2.2, `brake tap should provoke a slide (slip ${car.slip.toFixed(2)})`);
  assert.ok(car.slipAngle > 0.12, 'slip angle should be noticeable');
  run(car, track, 0.5, { steer: 0.5, throttle: 1, brake: 0 });
  assert.ok(car.slip < 0.6, `throttle out should recover the slide (slip ${car.slip.toFixed(2)})`);
});

test('runoff slows the car heavily and barriers are solid', () => {
  const track = new Track();
  const car = createCarState();
  startCar(car, track);
  let hits = 0;
  let maxLat = 0;
  let everOffRoad = false;
  const steps = Math.round(3.0 / DT);
  for (let i = 0; i < steps; i++) {
    const hit = stepCar(car, { steer: 1, throttle: 1, brake: 0 }, track, DT);
    if (hit > 0.8) hits++;
    maxLat = Math.max(maxLat, Math.abs(car.lateral));
    if (!car.onRoad) everOffRoad = true;
    assert.ok(Math.abs(car.lateral) <= MAX_LATERAL + 1e-6, `lateral ${car.lateral} exceeded wall limit`);
  }
  assert.ok(everOffRoad, 'turning right from the start line should run onto the sand');
  assert.ok(hits > 0, 'holding full lock into the barrier should register a wall hit');
  assert.ok(maxLat > MAX_LATERAL - 0.05, 'car should reach the barrier line');
  assert.ok(car.speed < 5, `grinding against the barrier in sand should nearly stop the car (speed ${car.speed.toFixed(2)})`);
});

test('resetCarToTrack re-centers the car but keeps lap progress', () => {
  const track = new Track();
  const car = createCarState();
  startCar(car, track);
  run(car, track, 2.0, { steer: 0.4, throttle: 1, brake: 0 });
  const progressBefore = car.progress;
  assert.ok(progressBefore > 10);
  resetCarToTrack(car, track);
  assert.ok(Math.abs(car.lateral) < 0.05);
  assert.equal(car.onRoad, true);
  assert.ok(car.speed < 1e-6);
  assert.ok(Math.abs(car.progress - progressBefore) < 1e-6, 'progress must survive a reset');
  const pose = track.poseAt(car.s, 0);
  assert.ok(Math.hypot(car.x - pose.x, car.z - pose.z) < 0.1);
});

test('holdCar freezes the car during countdown / pause', () => {
  const track = new Track();
  const car = createCarState();
  startCar(car, track);
  run(car, track, 1.0, { steer: 0.5, throttle: 1, brake: 0 });
  holdCar(car);
  assert.equal(car.speed, 0);
  assert.equal(car.vx, 0);
  assert.equal(car.vz, 0);
  assert.equal(car.slip, 0);
  assert.equal(car.steer, 0);
  assert.equal(car.wallHit, 0);
});

test('autopilot can lap Lighthouse Loop cleanly at a comfortable pace', () => {
  const r = simulateLap({ aLat: 12 });
  assert.equal(r.finished, true);
  assert.equal(r.wallHits, 0);
  assert.equal(r.offroadTime, 0);
  assert.ok(r.time > 35 && r.time < 42, `lap time ${r.time.toFixed(2)}s`);
  assert.ok(r.maxSpeed > 22 && r.maxSpeed <= CAR.maxSpeed + 0.5);
});
