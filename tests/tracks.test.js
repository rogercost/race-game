import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TRACKS, TRACK_BY_ID } from '../src/tracks/index.js';
import { Track } from '../src/track.js';
import { createWorld, disposeObject } from '../src/world.js';
import { WALL_OFFSET, WALL_THICKNESS } from '../src/trackData.js';
import { analyzeTrack } from '../tools/eval-track.mjs';

const EXPECTED_IDS = [
  'original', 'desert', 'safari', 'mountains', 'pine', 'city', 'farms', 'airport',
  'sakura', 'railway', 'cyberpunk', 'paris', 'autumn', 'beach', 'moon', 'rainy', 'aztec', 'christmas',
];
const laneWidth = 2 * WALL_OFFSET + 2 * WALL_THICKNESS;

test('all themed tracks are registered with unique ids and metadata', () => {
  assert.equal(TRACKS.length, 18);
  assert.deepEqual(TRACKS.map((t) => t.id).sort(), [...EXPECTED_IDS].sort());
  const names = new Set();
  for (const def of TRACKS) {
    assert.equal(TRACK_BY_ID[def.id], def);
    assert.ok(def.name && def.name.length > 2, `${def.id} has a name`);
    assert.ok(!names.has(def.name), `unique track name ${def.name}`);
    names.add(def.name);
    assert.ok(def.blurb && def.blurb.length > 5, `${def.id} has a blurb`);
    assert.ok(def.palette?.track?.asphalt, `${def.id} has a themed asphalt color`);
    assert.ok(def.palette?.track?.runoffA, `${def.id} has a themed runoff color`);
    assert.ok(def.palette?.minimap?.road, `${def.id} has minimap colors`);
    assert.equal(typeof def.buildWorld, 'function', `${def.id} has buildWorld`);
    assert.ok(Array.isArray(def.controlPoints) && def.controlPoints.length >= 12, `${def.id} has control points`);
  }
});

test('every track circuit is closed, driveable and clear of itself', () => {
  for (const def of TRACKS) {
    const a = analyzeTrack(def.controlPoints, 1.0, def.elevation || null);
    assert.ok(a.length > 800 && a.length < 1650, `${def.id} length ${a.length.toFixed(1)}m`);
    assert.ok(a.minR > 16, `${def.id} min corner radius ${a.minR.toFixed(1)}m`);
    assert.ok(
      a.minClear > laneWidth + 3,
      `${def.id} self-clearance ${a.minClear.toFixed(1)}m must exceed ${(laneWidth + 3).toFixed(1)}m`,
    );
    const track = new Track(def);
    assert.equal(track.name, def.name);
    assert.ok(Number.isFinite(track.length));
  }
});

test('Neon Fork has an equal-length branch fork and Pumpkin Hollow keeps the road clear', () => {
  const cyber = TRACK_BY_ID.cyberpunk;
  const ct = new Track(cyber);
  assert.ok(ct.forkBranch, 'cyberpunk has a fork branch');
  const bs = ct.forkBranch.samples;
  assert.ok(bs.length > 20, 'fork branch has samples');
  const first = bs[0];
  const last = bs[bs.length - 1];
  assert.ok(Math.hypot(first.x - cyber.fork.a[0], first.z - cyber.fork.a[1]) < 2.5, 'branch starts at fork point a');
  assert.ok(Math.hypot(last.x - cyber.fork.b[0], last.z - cyber.fork.b[1]) < 2.5, 'branch ends at fork point b');
  const mid = bs[Math.floor(bs.length / 2)];
  const near = ct.nearest(mid.x, mid.z);
  assert.ok(Math.abs(near.lateral) < 0.2, 'branch midpoint projects onto the branch centerline');
  const expectedMid = ((ct.forkBranch.sStart + ct.forkBranch.sEnd) / 2) % ct.length;
  assert.ok(Math.abs(near.s - expectedMid) < 1.0, 'branch midpoint maps to the middle of the fork zone');

  const autumn = TRACK_BY_ID.autumn;
  const at = new Track(autumn);
  assert.equal(at.obstacles.length, 0, 'autumn keeps the road clear of obstacles');
});

test('only sakura/christmas/whistle keep elevated inner rails; everything else is grounded with normal barriers', () => {
  const innerOnly = new Set(['sakura', 'christmas', 'railway']);
  for (const def of TRACKS) {
    const track = new Track(def);
    if (innerOnly.has(def.id)) {
      assert.equal(track.innerBarriersOnly, true, `${def.id} uses inner barriers only`);
      assert.equal(track.railRide, true, `${def.id} rails are rideable`);
      for (const s of [0, track.length * 0.25, track.length * 0.5, track.length * 0.75]) {
        assert.ok(track.hasInnerBarrierAt(s), `${def.id} has an inner rail at s=${s.toFixed(0)}`);
        assert.ok(track.barrierOffsetAt(s) < WALL_OFFSET - 3, `${def.id} collision uses the inner rail at s=${s.toFixed(0)}`);
      }
    } else {
      assert.equal(def.elevation, undefined, `${def.id} stays on the ground`);
      assert.equal(track.innerBarriersOnly, false);
      for (const s of [0, track.length * 0.33, track.length * 0.66]) {
        assert.equal(track.barrierOffsetAt(s), WALL_OFFSET, `${def.id} keeps normal barriers at s=${s.toFixed(0)}`);
      }
    }
  }
});

test('elevated crossings keep the lower deck grounded when projecting by height', () => {
  const xmas = new Track(TRACK_BY_ID.christmas);
  const lower = xmas.poseAt(732, 0);
  assert.ok(Math.abs(lower.y) < 0.05, 'christmas lower crossing is on the ground');
  assert.ok(Math.abs(xmas.nearest(lower.x, lower.z, -1, 30, lower.y).y) < 0.05, 'grounded deck stays selected under the flyover');
  const upper = xmas.poseAt(1149, 0);
  assert.ok(upper.y > 6, 'christmas flyover is elevated');
  assert.ok(Math.abs(xmas.nearest(upper.x, upper.z, -1, 30, upper.y).y - upper.y) < 0.05, 'flyover deck selected on the bridge');

  const rail = new Track(TRACK_BY_ID.railway);
  const under = rail.poseAt(654, 0);
  assert.ok(Math.abs(under.y) < 0.05, 'whistle underpass is on the ground');
  assert.ok(Math.abs(rail.nearest(under.x, under.z, -1, 30, under.y).y) < 0.05, 'grounded deck stays selected under the trestle');
});

test('every themed world builds scenery and a minimap silhouette', () => {
  for (const def of TRACKS) {
    const track = new Track(def);
    const scene = new THREE.Scene();
    const world = createWorld(track, def, scene);
    let meshes = 0;
    world.group.traverse((o) => { if (o.isMesh) meshes++; });
    assert.ok(meshes >= 5, `${def.id} world has scenery meshes (${meshes})`);
    assert.ok(world.coast && world.coast.length >= 3, `${def.id} world provides a coast polygon`);
    assert.equal(typeof world.update, 'function');
    assert.doesNotThrow(() => world.update(0.016, 0.5));
    assert.ok(scene.background && scene.background.isColor);
    disposeObject(world.group);
    assert.equal(world.group.parent, null);
  }
});
