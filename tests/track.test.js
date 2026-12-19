import test from 'node:test';
import assert from 'node:assert/strict';
import { Track, wrapAngle, dampAngle, smoothstep, moveToward } from '../src/track.js';
import { WALL_OFFSET, MAX_LATERAL, ROAD_HALF_WIDTH, WALL_THICKNESS } from '../src/trackData.js';
import { analyzeTrack } from '../tools/eval-track.mjs';

test('circuit geometry: length, corner radius and clearance are driveable', () => {
  const a = analyzeTrack();
  assert.ok(a.length > 1040 && a.length < 1075, `lap length ${a.length.toFixed(1)}m should be near 1057m`);
  assert.ok(a.minR > 15.5, `min corner radius ${a.minR.toFixed(1)}m must exceed barrier offset ${WALL_OFFSET}`);
  const laneWidth = 2 * WALL_OFFSET + 2 * WALL_THICKNESS;
  assert.ok(a.minClear > laneWidth + 3, `self-clearance ${a.minClear.toFixed(1)}m must exceed track corridor ${laneWidth.toFixed(1)}m`);
  assert.ok(ROAD_HALF_WIDTH < WALL_OFFSET && MAX_LATERAL < WALL_OFFSET);
});

test('track queries: nearest() inverts poseAt()', () => {
  const track = new Track();
  const spots = [0, 12.5, 111.25, 250, 420.75, track.length - 0.4];
  for (const s of spots) {
    for (const lat of [-9, 0, 6.5, 11]) {
      const p = track.poseAt(s, lat);
      const n = track.nearest(p.x, p.z);
      assert.ok(Math.abs(n.lateral - lat) < 0.08, `lateral ${n.lateral} vs ${lat} at s=${s}`);
      let ds = Math.abs(n.s - (((s % track.length) + track.length) % track.length));
      ds = Math.min(ds, track.length - ds);
      assert.ok(ds < 0.6, `arc position ${n.s} vs ${s}`);
    }
  }
});

test('track queries: hinted nearest() matches global nearest()', () => {
  const track = new Track();
  for (const s of [30, 200, 350, 520, 640]) {
    const p = track.poseAt(s, 3);
    const hint = Math.floor(s / track.ds) % track.count;
    const local = track.nearest(p.x, p.z, hint);
    const global = track.nearest(p.x, p.z);
    assert.ok(Math.abs(local.lateral - global.lateral) < 1e-6);
    assert.ok(Math.abs(local.s - global.s) < 1e-6);
  }
});

test('angle and interpolation helpers', () => {
  assert.ok(Math.abs(wrapAngle(3 * Math.PI) - Math.PI) < 1e-9 || Math.abs(wrapAngle(3 * Math.PI) + Math.PI) < 1e-9);
  assert.ok(Math.abs(wrapAngle(-Math.PI / 2) + Math.PI / 2) < 1e-9);
  // Shortest-path damping across the ±PI seam.
  const next = dampAngle(Math.PI - 0.1, -Math.PI + 0.1, 100, 1);
  assert.ok(next > Math.PI - 0.1, `expected movement toward +PI side, got ${next}`);
  assert.equal(smoothstep(0, 10, -5), 0);
  assert.equal(smoothstep(0, 10, 5), 0.5);
  assert.equal(smoothstep(0, 10, 15), 1);
  assert.equal(moveToward(2, 5, 1.5), 3.5);
  assert.equal(moveToward(2, 2.2, 1.5), 2.2);
});
