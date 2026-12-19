import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TRACKS, TRACK_BY_ID } from '../src/tracks/index.js';
import { Track } from '../src/track.js';
import { createWorld, disposeObject } from '../src/world.js';
import { WALL_OFFSET, WALL_THICKNESS } from '../src/trackData.js';
import { analyzeTrack } from '../tools/eval-track.mjs';

const EXPECTED_IDS = ['original', 'desert', 'safari', 'mountains', 'pine', 'city', 'farms', 'airport'];
const laneWidth = 2 * WALL_OFFSET + 2 * WALL_THICKNESS;

test('all eight themed tracks are registered with unique ids and metadata', () => {
  assert.equal(TRACKS.length, 8);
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
    const a = analyzeTrack(def.controlPoints);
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
