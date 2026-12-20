import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Effects } from '../src/effects.js';

function driveTurn(steer, over = {}) {
  const effects = new Effects(new THREE.Scene());
  const car = {
    x: 0, z: 0, heading: 0, speed: 20, vx: 0, vz: 20,
    steer, slip: 4, slipAngle: 0.3, onRoad: true,
    ...over,
  };
  for (let i = 0; i < 30; i++) {
    car.heading -= steer * 0.2 * 0.016;
    car.x += Math.sin(car.heading) * 20 * 0.016;
    car.z += Math.cos(car.heading) * 20 * 0.016;
    effects.update(0.016, car);
  }
  return effects;
}

function quadNormalsY(effects) {
  const p = effects.skidPositions;
  const out = [];
  for (let s = 0; s < effects.skidCount; s++) {
    const o = s * 18;
    const ax = p[o], az = p[o + 2];
    const bx = p[o + 3], bz = p[o + 5];
    const cx = p[o + 6], cz = p[o + 8];
    out.push((bz - az) * (cx - ax) - (bx - ax) * (cz - az));
  }
  return out;
}

test('skid marks are visible for both left and right turns', () => {
  for (const steer of [1, -1]) {
    const effects = driveTurn(steer);
    assert.ok(effects.skidCount > 0, 'turning leaves skid quads');
    const normals = quadNormalsY(effects);
    for (const n of normals) {
      assert.ok(n > 1e-6, 'each skid quad faces up and has non-zero area');
    }
  }
});

test('tire smoke only billows on hard turns', () => {
  const gentle = driveTurn(0.2, { slip: 1.5, slipAngle: 0.1 });
  assert.equal(gentle.smoke.items.filter((it) => it.active).length, 0);

  const hard = driveTurn(1, { slip: 8, slipAngle: 0.6 });
  assert.ok(hard.smoke.items.some((it) => it.active), 'hard slide produces smoke');
});
