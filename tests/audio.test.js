import test from 'node:test';
import assert from 'node:assert/strict';
import { tireMixForCar } from '../src/audio.js';

const carState = (over = {}) => ({
  speed: 20,
  slip: 0,
  slipAngle: 0,
  onRoad: true,
  brake: 0,
  throttle: 0,
  ...over,
});

test('tire squeal only triggers on hard turns and rises with slip', () => {
  const cruise = tireMixForCar(carState({ speed: 30 }));
  assert.equal(cruise.squeal, 0, 'straight-line cruising is silent');
  assert.equal(cruise.grind, 0);
  assert.equal(cruise.hiss, 0);

  // Gentle cornering (small slip angle, even with some lateral scrub) stays quiet.
  for (const gentle of [
    carState({ speed: 24, slip: 3, slipAngle: 0.22 }),
    carState({ speed: 40, slip: 8, slipAngle: 0.16 }),
  ]) {
    const mix = tireMixForCar(gentle);
    assert.equal(mix.squeal, 0, 'gentle turn is silent');
    assert.equal(mix.grind, 0);
    assert.equal(mix.hiss, 0);
  }

  const light = tireMixForCar(carState({ speed: 24, slip: 4.5, slipAngle: 0.34 }));
  const mid = tireMixForCar(carState({ speed: 28, slip: 5, slipAngle: 0.4 }));
  const hard = tireMixForCar(carState({ speed: 34, slip: 8, slipAngle: 0.7 }));
  assert.ok(light.squeal > 0.02, 'edge of a hard turn is audible');
  assert.ok(mid.squeal > light.squeal * 1.5, 'moderate slide is louder than a light slide');
  assert.ok(hard.squeal > mid.squeal * 1.5, 'hard drift is loudest');
  assert.ok(hard.grind > mid.grind && mid.grind > light.grind);
  assert.ok(hard.hiss > mid.hiss && mid.hiss > light.hiss);
  // Pitch sits in the real tread/pipe resonance region and rises with speed/slip.
  assert.ok(hard.freq > 900 && hard.freq < 1400, `hard drift pitch ${hard.freq.toFixed(0)} Hz`);
  assert.ok(light.freq < mid.freq && mid.freq < hard.freq);
});

test('asphalt tire squeal is gated off-road and needs forward speed', () => {
  const off = tireMixForCar(carState({ onRoad: false, speed: 32, slip: 8, slipAngle: 0.7, brake: 1 }));
  assert.equal(off.squeal, 0);
  assert.equal(off.grind, 0);
  assert.equal(off.hiss, 0);

  const stopped = tireMixForCar(carState({ speed: 0, slip: 1, slipAngle: 0.4, brake: 1 }));
  assert.equal(stopped.squeal, 0);
  assert.equal(stopped.grind, 0);
  assert.equal(stopped.hiss, 0);
});

test('hard braking adds lockup scrub even without lateral slip', () => {
  const hardBrake = tireMixForCar(carState({ speed: 30, brake: 1 }));
  assert.ok(hardBrake.brakeScrub > 0.5);
  assert.ok(hardBrake.squeal > 0.05, 'locked tire still squeals a little');
  assert.ok(hardBrake.grind > 0.2, 'lockup produces low-mid rubber grind');
  assert.ok(hardBrake.hiss > 0.02);

  const gentle = tireMixForCar(carState({ speed: 30, brake: 0.25 }));
  assert.equal(gentle.brakeScrub, 0, 'gentle braking stays quiet');
  assert.equal(gentle.grind, 0);

  // Lockup drags the squeal pitch down and darkens the growl.
  const coast = tireMixForCar(carState({ speed: 30, slip: 5, slipAngle: 0.4 }));
  const brakeSlide = tireMixForCar(carState({ speed: 30, slip: 5, slipAngle: 0.4, brake: 1 }));
  assert.ok(brakeSlide.freq < coast.freq);
});

test('tire mix stays finite and bounded for extreme telemetry', () => {
  for (const state of [
    carState({ speed: 999, slip: 999, slipAngle: 99, brake: 1 }),
    carState({ speed: -5, slip: -2, slipAngle: -1, brake: -1 }),
    carState({ speed: NaN, slip: NaN, slipAngle: NaN, brake: NaN }),
  ]) {
    const mix = tireMixForCar(state);
    for (const key of ['squeal', 'grind', 'hiss', 'freq', 'grindLowFreq', 'grindMidFreq', 'hissFreq']) {
      assert.ok(Number.isFinite(mix[key]), `${key} is finite`);
    }
    assert.ok(mix.squeal >= 0 && mix.grind >= 0 && mix.hiss >= 0);
    assert.ok(mix.freq >= 700 && mix.freq <= 1400);
  }
});
