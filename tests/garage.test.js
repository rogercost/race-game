import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAR_CATALOG,
  DESIGNS,
  GARAGE_STORAGE_KEY,
  defaultGarage,
  loadGarage,
  saveGarage,
  normalizeLook,
  normalizeGarage,
  normalizeHex,
  shadeHex,
  placementForTime,
  carCardSvg,
} from '../src/garage.js';
import { createCarModel, createRoadster } from '../src/carModel.js';

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => map.clear(),
  };
}

beforeEach(() => {
  globalThis.localStorage = makeStorage();
});

test('garage catalog has four distinct cars with defaults', () => {
  assert.equal(CAR_CATALOG.length, 4);
  assert.deepEqual(CAR_CATALOG.map((c) => c.id), ['original', 'wedge', 'supercar', 'hyper']);
  assert.ok(DESIGNS.length >= 4);
  for (const car of CAR_CATALOG) {
    assert.ok(car.name && car.tagline);
    assert.match(car.defaultLook.color, /^#[0-9a-f]{6}$/);
    assert.match(car.defaultLook.accent, /^#[0-9a-f]{6}$/);
    assert.ok(DESIGNS.some((d) => d.id === car.defaultLook.design));
  }
});

test('garage preferences persist, normalize and fall back safely', () => {
  const fresh = loadGarage();
  assert.equal(fresh.selected, 'original');
  assert.deepEqual(fresh.looks.original, CAR_CATALOG[0].defaultLook);

  fresh.selected = 'hyper';
  fresh.looks.hyper = { color: '#112233', accent: '#FF00AA', design: 'side' };
  const saved = saveGarage(fresh);
  assert.equal(saved.looks.hyper.color, '#112233');
  assert.equal(saved.looks.hyper.accent, '#ff00aa');
  const loaded = loadGarage();
  assert.equal(loaded.selected, 'hyper');
  assert.deepEqual(loaded.looks.hyper, { color: '#112233', accent: '#ff00aa', design: 'side' });

  // Bad data falls back to defaults instead of throwing.
  localStorage.setItem(GARAGE_STORAGE_KEY, '{not json');
  assert.equal(loadGarage().selected, 'original');
  const broken = normalizeGarage({ selected: 'nope', looks: { wedge: { color: 'red', design: 'bogus' }, ghost: { color: '#000000' } } });
  assert.equal(broken.selected, 'original');
  assert.deepEqual(broken.looks.wedge, CAR_CATALOG[1].defaultLook);
  assert.equal(broken.looks.ghost, undefined);
});

test('color helpers normalize hex values and shade predictably', () => {
  assert.equal(normalizeHex('#ABC'), '#aabbcc');
  assert.equal(normalizeHex(' #12abEF '), '#12abef');
  assert.equal(normalizeHex('nope', '#123456'), '#123456');
  assert.equal(shadeHex('#808080', 0).slice(0, 4), '#808');
  assert.notEqual(shadeHex('#336699', -0.12), '#336699');
  assert.notEqual(shadeHex('#336699', 0.09), '#336699');
  assert.deepEqual(normalizeLook('wedge', { color: '#fff', accent: 'bad' }), {
    color: '#ffffff',
    accent: CAR_CATALOG[1].defaultLook.accent,
    design: CAR_CATALOG[1].defaultLook.design,
  });
});

test('placementForTime ranks a run against the current board', () => {
  const entries = [{ time: 40 }, { time: 42.5 }, { time: 45 }];
  assert.equal(placementForTime(entries, 39), 1);
  assert.equal(placementForTime(entries, 42.5), 3); // ties go behind the existing entry
  assert.equal(placementForTime(entries, 41.9), 2);
  assert.equal(placementForTime(entries, 44), 3);
  assert.equal(placementForTime(entries, 50), 4);
  assert.equal(placementForTime([], 50), 1);
  assert.equal(placementForTime(null, 50), 1);
});

test('car card svg uses the current look colors', () => {
  const svg = carCardSvg('supercar', { color: '#123456', accent: '#abcdef', design: 'stripes' });
  assert.match(svg, /^<svg /);
  assert.ok(svg.includes('#123456'));
  assert.ok(svg.includes('#abcdef'));
  assert.ok(!svg.includes('{body}'));
});

test('all four cars build with a full wheel set, recolour and switch liveries', () => {
  for (const def of CAR_CATALOG) {
    const car = createCarModel(def.id, { look: { color: '#e85c48', accent: '#f4bb4c', design: 'stripes' } });
    assert.equal(car.carId, def.id);
    assert.equal(car.wheels.length, 4);
    assert.equal(car.steeringWheels.length, 2);
    assert.ok(car.meshCount > 10);
    for (const w of car.wheels) {
      assert.ok(w.pivot && w.wheel);
      assert.ok(Number.isFinite(w.x) && Number.isFinite(w.z));
    }
    assert.equal(car.paint.body.color.getHexString(), 'e85c48');

    let stripesVisible = false;
    let sideVisible = true;
    car.body.traverse((o) => {
      if (o.name === 'livery-stripes') stripesVisible = stripesVisible || o.visible;
      if (o.name === 'livery-side') sideVisible = sideVisible && o.visible;
    });
    assert.ok(stripesVisible, `${def.id} stripes livery visible`);
    assert.ok(!sideVisible, `${def.id} side livery hidden`);

    // Live recolour + design change without rebuilding the model.
    car.applyLook({ color: '#112233', accent: '#00ff00', design: 'side' });
    assert.equal(car.paint.body.color.getHexString(), '112233');
    stripesVisible = false;
    sideVisible = false;
    car.body.traverse((o) => {
      if (o.name === 'livery-stripes') stripesVisible = stripesVisible || o.visible;
      if (o.name === 'livery-side') sideVisible = sideVisible || o.visible;
    });
    assert.ok(!stripesVisible, `${def.id} stripes hidden after switch`);
    assert.ok(sideVisible, `${def.id} side livery visible after switch`);

    const ghost = createCarModel(def.id, { ghost: true, look: def.defaultLook });
    let anyShadow = false;
    let visibleLines = 0;
    ghost.chassis.traverse((o) => {
      if (o.isMesh && o.castShadow) anyShadow = true;
      if (o.isLine && o.visible) visibleLines++;
    });
    assert.equal(anyShadow, false);
    assert.equal(visibleLines, 0);
    car.dispose();
    ghost.dispose();
  }
});

test('createRoadster remains a compatible alias for the original car', () => {
  const car = createRoadster({ look: { color: '#d8ebe7', accent: '#e85c48', design: 'clean' } });
  assert.equal(car.carId, 'original');
  assert.equal(typeof car.applyLook, 'function');
  car.dispose();
});
