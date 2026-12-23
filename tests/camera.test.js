import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ChaseCamera } from '../src/camera.js';
import { Track } from '../src/track.js';
import { getTrackDef } from '../src/tracks/index.js';

function makeCamera(aspect) {
  return new THREE.PerspectiveCamera(38, aspect, 0.5, 2000);
}

function startCar(track) {
  const p = track.samples[0];
  return { x: p.x, y: 0, z: p.z, heading: p.heading, speed: 0, vx: 0, vz: 0, vLong: 0 };
}

test('menu preview stays centered on home and slides left into the track chooser', () => {
  const def = getTrackDef('aztec');
  const track = new Track(def);
  const cam = makeCamera(16 / 10);
  const ctrl = new ChaseCamera(cam, track, def);
  ctrl.updateMenu(0);
  assert.ok(ctrl.menuRadius > def.camera.menuRadius * 1.2, 'preview radius is pulled farther out');
  assert.ok(ctrl.menuHeight > def.camera.menuHeight * 1.2, 'preview height is pulled farther out');
  cam.updateMatrixWorld(true);
  const homeFocus = new THREE.Vector3(ctrl.menuFocus.x, 0, ctrl.menuFocus.z).project(cam);
  assert.ok(Math.abs(homeFocus.x) < 0.02, `home preview should stay centered, got NDC x ${homeFocus.x.toFixed(3)}`);

  ctrl.setMenuShift(1);
  ctrl.updateMenu(0);
  const stillStart = new THREE.Vector3(ctrl.menuFocus.x, 0, ctrl.menuFocus.z).project(cam);
  assert.ok(Math.abs(stillStart.x) < 0.02, 'shift waits for animation frames rather than jumping');
  for (let i = 0; i < 60; i++) ctrl.updateMenu(1 / 60);
  cam.updateMatrixWorld(true);
  const trackFocus = new THREE.Vector3(ctrl.menuFocus.x, 0, ctrl.menuFocus.z).project(cam);
  assert.ok(trackFocus.x < -0.05, `chooser focus should sit left of center, got NDC x ${trackFocus.x.toFixed(3)}`);

  ctrl.setMenuShift(0);
  for (let i = 0; i < 90; i++) ctrl.updateMenu(1 / 60);
  cam.updateMatrixWorld(true);
  const backFocus = new THREE.Vector3(ctrl.menuFocus.x, 0, ctrl.menuFocus.z).project(cam);
  assert.ok(Math.abs(backFocus.x) < 0.02, 'home preview returns to center');
});

test('starting from track selection zooms in from the current menu view', () => {
  const def = getTrackDef('original');
  const track = new Track(def);
  const cam = makeCamera(16 / 10);
  const ctrl = new ChaseCamera(cam, track, def);
  ctrl.menuTime = 4;
  ctrl.updateMenu(0);
  const menuPos = cam.position.clone();
  const menuLook = { ...ctrl.menuLook };
  const menuFov = cam.fov;
  const car = startCar(track);

  ctrl.startMenuIntro(car);
  assert.deepEqual(ctrl.intro.fromPos, { x: menuPos.x, y: menuPos.y, z: menuPos.z });
  assert.deepEqual(ctrl.intro.fromLook, menuLook);
  assert.equal(ctrl.intro.fromFov, menuFov);
  assert.ok(cam.position.distanceTo(menuPos) < 1e-6, 'first intro frame matches the preview pose');

  for (let i = 0; i < 200 && ctrl.intro; i++) ctrl.updateIntro(1 / 60, car);
  assert.equal(ctrl.intro, null, 'intro finishes before the countdown ends');
  const chase = ctrl._followPose(car).pos;
  assert.ok(cam.position.distanceTo(new THREE.Vector3(chase.x, chase.y, chase.z)) < 0.01);
});

test('restart intro shows the whole map before zooming in', () => {
  for (const aspect of [16 / 10, 390 / 844]) {
    for (const id of ['aztec', 'sakura', 'original']) {
      const def = getTrackDef(id);
      const track = new Track(def);
      const cam = makeCamera(aspect);
      const ctrl = new ChaseCamera(cam, track, def);
      const car = startCar(track);
      ctrl.startMapIntro(car);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      const b = track.bounds;
      for (const x of [b.minX, b.maxX]) {
        for (const z of [b.minZ, b.maxZ]) {
          const v = new THREE.Vector3(x, 0, z).project(cam);
          assert.ok(Math.abs(v.x) <= 0.95, `${id} @${aspect.toFixed(2)} x NDC ${v.x.toFixed(2)}`);
          assert.ok(Math.abs(v.y) <= 0.95, `${id} @${aspect.toFixed(2)} y NDC ${v.y.toFixed(2)}`);
          assert.ok(v.z <= 1, `${id} @${aspect.toFixed(2)} corner inside far plane`);
        }
      }
      for (let i = 0; i < 200 && ctrl.intro; i++) ctrl.updateIntro(1 / 60, car);
      assert.equal(ctrl.intro, null, 'map intro finishes before GO');
    }
  }
});
