import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  emptySave,
  loadSave,
  commitRun,
  LapRecorder,
  GhostPlayer,
  compressGhostSamples,
} from '../src/ghost.js';

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => map.clear(),
  };
}

function fakeLapSamples(duration = 10, hz = 20) {
  const car = { x: 0, z: 0, heading: 0, progress: 0 };
  const rec = new LapRecorder(car);
  const steps = Math.round(duration * 60);
  let t = 0;
  for (let i = 0; i < steps; i++) {
    t += 1 / 60;
    car.x = 5 * t;
    car.z = 2 * t;
    car.heading = 0.1 * t * t * 0.1;
    car.progress = 30 * t; // 30 m/s
    rec.update(t, car);
  }
  car.progress = 30 * duration;
  return { samples: rec.finish(duration, car), finalCar: car };
}

beforeEach(() => {
  globalThis.localStorage = makeStorage();
});

test('empty storage yields an empty save and corrupt data is ignored', () => {
  assert.deepEqual(loadSave(), emptySave());
  globalThis.localStorage.setItem('coastal-hotlap-v2', '{not valid json');
  assert.deepEqual(loadSave(), emptySave());
  globalThis.localStorage.setItem(
    'coastal-hotlap-v2',
    JSON.stringify({ best: { time: 30, samples: [[0, 0, 0, 0]] }, history: [{ time: 'fast' }, { time: 31.5, date: 'x' }] }),
  );
  const save = loadSave();
  assert.equal(save.best, null, 'invalid ghost samples are rejected');
  assert.deepEqual(save.history, [{ time: 31.5, date: 'x' }]);
});

test('first run sets the best and persists the ghost', () => {
  const { samples } = fakeLapSamples(10);
  const prev = loadSave();
  const res = commitRun(prev, { time: 10.12345, samples });
  assert.equal(res.isNewBest, true);
  assert.equal(res.delta, null);
  assert.equal(res.prevBestTime, null);
  assert.equal(res.save.best.time, 10.123, 'time rounded to milliseconds');
  assert.equal(res.save.history.length, 1);

  const reloaded = loadSave();
  assert.equal(reloaded.best.time, 10.123);
  assert.equal(reloaded.best.samples.length, samples.length);
  assert.deepEqual(reloaded.best.samples[0], [0, 0, 0, 0, 0]);
  assert.equal(reloaded.history[0].time, 10.123);
});

test('slower runs keep the best and are logged in history', () => {
  const a = fakeLapSamples(10);
  const b = fakeLapSamples(11);
  let res = commitRun(loadSave(), { time: 30.5, samples: a.samples });
  const bestSamples = res.save.best.samples;
  res = commitRun(res.save, { time: 31.75, samples: b.samples });
  assert.equal(res.isNewBest, false);
  assert.ok(Math.abs(res.delta - 1.25) < 1e-9);
  assert.equal(res.save.best.time, 30.5);
  assert.deepEqual(res.save.best.samples, bestSamples, 'ghost stays the best lap');
  assert.deepEqual(res.save.history.map((h) => h.time), [31.75, 30.5]);
});

test('faster runs replace the best and ghost', () => {
  const a = fakeLapSamples(10);
  const b = fakeLapSamples(9);
  let res = commitRun(loadSave(), { time: 30.5, samples: a.samples });
  res = commitRun(res.save, { time: 27.25, samples: b.samples });
  assert.equal(res.isNewBest, true);
  assert.ok(Math.abs(res.delta + 3.25) < 1e-9);
  assert.equal(res.save.best.time, 27.25);
  assert.deepEqual(res.save.best.samples, b.samples);
  assert.deepEqual(res.save.history.map((h) => h.time), [27.25, 30.5]);
});

test('history is capped and storage failures do not throw', () => {
  let save = emptySave();
  for (let i = 0; i < 9; i++) {
    const { samples } = fakeLapSamples(8);
    save = commitRun(save, { time: 40 - i, samples }).save;
  }
  assert.equal(save.history.length, 6);
  assert.equal(save.best.time, 32);
  assert.equal(loadSave().history.length, 6);

  // Storage that throws on every call falls back silently.
  globalThis.localStorage = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); },
    removeItem() { throw new Error('denied'); },
  };
  assert.doesNotThrow(() => commitRun(loadSave(), { time: 25, samples: fakeLapSamples(5).samples }));
});

test('LapRecorder and GhostPlayer interpolate positions and progress correctly', () => {
  const { samples } = fakeLapSamples(10);
  const ghost = new GhostPlayer(samples);

  const start = ghost.sampleAt(0);
  assert.deepEqual(start, { x: 0, z: 0, heading: 0 });

  const mid = ghost.sampleAt(4.5);
  assert.ok(Math.abs(mid.x - 22.5) < 0.25, `x at 4.5s = ${mid.x}`);
  assert.ok(Math.abs(mid.z - 9) < 0.25, `z at 4.5s = ${mid.z}`);

  assert.deepEqual(ghost.sampleAt(-1), ghost.sampleAt(0), 'before start clamps to the first sample');
  assert.equal(ghost.sampleAt(10.01), null, 'after the finish the ghost disappears');

  assert.equal(ghost.timeAtProgress(0), 0);
  assert.ok(Math.abs(ghost.timeAtProgress(150) - 5) < 0.15, `time at 150m = ${ghost.timeAtProgress(150)}`);
  assert.equal(ghost.timeAtProgress(9999), 10, 'clamps to finish time');
  // Progress lookup is monotonic.
  let prev = -1;
  for (let p = 0; p <= 300; p += 25) {
    const t = ghost.timeAtProgress(p);
    assert.ok(t >= prev);
    prev = t;
  }
});

test('ghost handles shortest-path heading interpolation across ±PI', () => {
  const samples = [
    [0, 0, 0, 3.0, 0],
    [1, 10, 0, -3.0, 10],
  ];
  const ghost = new GhostPlayer(samples);
  const half = ghost.sampleAt(0.5);
  // 3.0 -> -3.0 is a short +0.283 rad step across the seam, not a -6 rad swing.
  const expected = 3.0 + 0.283185307179586 * 0.5;
  assert.ok(Math.abs(Math.abs(half.heading) - Math.abs(expected)) < 0.02, `heading ${half.heading}`);
});

test('per-track saves stay separate and legacy saves migrate to the original track', () => {
  const a = fakeLapSamples(10);
  const b = fakeLapSamples(11);
  const desert = commitRun(loadSave('desert'), { time: 41.5, samples: a.samples }, 'desert');
  const city = commitRun(loadSave('city'), { time: 55.25, samples: b.samples }, 'city');
  assert.equal(desert.save.best.time, 41.5);
  assert.equal(city.save.best.time, 55.25);
  assert.equal(loadSave('desert').best.time, 41.5);
  assert.equal(loadSave('city').best.time, 55.25);
  assert.equal(loadSave('safari').best, null);

  // A legacy single-track save is still visible for the original track.
  globalThis.localStorage.setItem('coastal-hotlap-v2', JSON.stringify({ best: { time: 33.3, samples: a.samples }, history: [] }));
  assert.equal(loadSave('original').best.time, 33.3);
  assert.equal(loadSave('desert').best.time, 41.5, 'legacy save does not leak to other tracks');
});

test('recorder samples at ~20 Hz and ends with the exact finish time', () => {
  const { samples } = fakeLapSamples(2.0);
  // 20 Hz over 2s: initial sample + 40 interval samples (last one duplicated by finish at t=2.0)
  assert.ok(samples.length >= 40 && samples.length <= 43, `sample count ${samples.length}`);
  assert.equal(samples[samples.length - 1][0], 2);
  for (let i = 1; i < samples.length; i++) {
    assert.ok(samples[i][0] >= samples[i - 1][0], 'times are monotonic');
  }
});

test('compressGhostSamples downsamples while keeping the start and finish', () => {
  const samples = Array.from({ length: 41 }, (_, i) => [i * 0.05, -76 + i, 96.2, 1.57, i * 2.5]);
  const out = compressGhostSamples(samples, 0.1);
  assert.ok(out.length >= 20 && out.length <= 23);
  assert.deepEqual(out[0], [0, -76, 96.2, 1.57, 0]);
  assert.equal(out[out.length - 1][0], 2);
  assert.equal(out[out.length - 1][1], -36);
  assert.equal(compressGhostSamples([[0, 0, 0, 0, 0]]), null);
  assert.equal(compressGhostSamples(null), null);
});
