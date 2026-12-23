import { wrapAngle } from './track.js';

// v2: the circuit and physics changed, so older best laps / ghost traces are not comparable.
// Each track stores its own best lap, ghost trace and attempt history under `${STORAGE_KEY}:${trackId}`.
// Calling without a trackId keeps the original single-track key (and reads legacy saves for the original track).
const STORAGE_KEY = 'coastal-hotlap-v2';
const RECORD_HZ = 20;
const MAX_HISTORY = 6;

export function saveKey(trackId) {
  return trackId ? `${STORAGE_KEY}:${trackId}` : STORAGE_KEY;
}

function round(v, digits = 3) {
  const m = 10 ** digits;
  return Math.round(v * m) / m;
}

function memoryStorage() {
  let mem = null;
  return {
    getItem: () => mem,
    setItem: (_k, v) => { mem = v; },
  };
}

function getStorage() {
  try {
    if (typeof localStorage !== 'undefined') {
      const probe = '__coastal_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage;
    }
  } catch {
    // Private mode / storage disabled — fall back to memory.
  }
  return memoryStorage();
}

function validSamples(samples) {
  if (!Array.isArray(samples) || samples.length < 2) return false;
  for (const s of samples) {
    if (!Array.isArray(s) || s.length < 5) return false;
    for (let i = 0; i < 5; i++) if (!Number.isFinite(s[i])) return false;
  }
  return true;
}

export function emptySave() {
  return { best: null, history: [] };
}

function readSave(storage, key) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return emptySave();
    const data = JSON.parse(raw);
    const save = emptySave();
    if (data && data.best && Number.isFinite(data.best.time) && data.best.time > 0 && validSamples(data.best.samples)) {
      save.best = { time: data.best.time, samples: data.best.samples, date: data.best.date ?? null };
    }
    if (Array.isArray(data?.history)) {
      save.history = data.history
        .filter((h) => h && Number.isFinite(h.time) && h.time > 0)
        .slice(0, MAX_HISTORY)
        .map((h) => ({ time: h.time, date: h.date ?? null }));
    }
    return save;
  } catch {
    return emptySave();
  }
}

/** Load the saved best lap (with ghost) and attempt history for a track (or the legacy key if omitted). */
export function loadSave(trackId = null) {
  const storage = getStorage();
  const save = readSave(storage, saveKey(trackId));
  if (trackId === 'original' && !save.best && save.history.length === 0) {
    // One-time continuity: old single-track saves become the original track's save.
    return readSave(storage, STORAGE_KEY);
  }
  return save;
}

function persist(save, trackId = null) {
  try {
    getStorage().setItem(saveKey(trackId), JSON.stringify(save));
  } catch {
    // Ignore quota / privacy errors.
  }
}

/**
 * Commit a finished lap: update history, and replace the best (and ghost) if
 * this run is faster. Returns the new save plus comparison info.
 */
export function commitRun(previousSave, { time, samples }, trackId = null) {
  const save = {
    best: previousSave.best ? { ...previousSave.best } : null,
    history: previousSave.history ? previousSave.history.map((h) => ({ ...h })) : [],
  };
  const prevBestTime = save.best ? save.best.time : null;
  const roundedTime = round(time, 3);
  const isNewBest = prevBestTime === null || roundedTime < prevBestTime;
  const date = new Date().toISOString();
  if (isNewBest) {
    save.best = { time: roundedTime, samples, date };
  }
  save.history = [{ time: roundedTime, date }, ...save.history].slice(0, MAX_HISTORY);
  persist(save, trackId);
  return {
    save,
    isNewBest,
    delta: prevBestTime === null ? null : roundedTime - prevBestTime,
    prevBestTime,
  };
}

/** Records a run's car transform at a fixed rate for ghost playback. */
export class LapRecorder {
  constructor(car) {
    this.samples = [[0, round(car.x), round(car.z), round(car.heading, 4), 0]];
    this.nextT = 1 / RECORD_HZ;
    this.interval = 1 / RECORD_HZ;
  }

  update(elapsed, car) {
    let guard = 0;
    while (elapsed >= this.nextT && guard < 8) {
      this.samples.push([round(this.nextT), round(car.x), round(car.z), round(car.heading, 4), round(car.progress, 2)]);
      this.nextT += this.interval;
      guard++;
    }
  }

  finish(elapsed, car) {
    if (elapsed >= this.nextT) {
      this.samples.push([round(this.nextT), round(car.x), round(car.z), round(car.heading, 4), round(car.progress, 2)]);
    }
    this.samples.push([round(elapsed), round(car.x), round(car.z), round(car.heading, 4), round(car.progress, 2)]);
    // Ensure the final sample carries the finish time exactly and a monotonic progress value.
    const last = this.samples[this.samples.length - 1];
    last[0] = round(elapsed);
    return this.samples;
  }
}

/**
 * Compact a recorded 20 Hz ghost trace for leaderboard upload: keeps roughly
 * one sample every `minInterval` seconds plus the final sample.
 */
export function compressGhostSamples(samples, minInterval = 0.1) {
  if (!Array.isArray(samples) || samples.length < 2) return null;
  const out = [];
  let lastT = -Infinity;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    if (!Array.isArray(s) || s.length < 5) continue;
    if (![0, 1, 2, 3, 4].every((k) => Number.isFinite(Number(s[k])))) continue;
    const t = Number(s[0]);
    const isLast = i === samples.length - 1;
    const row = [round(t), round(Number(s[1]), 2), round(Number(s[2]), 2), round(Number(s[3]), 4), round(Number(s[4]), 2)];
    if (out.length === 0) {
      out.push(row);
      lastT = t;
    } else if (isLast) {
      if (Math.abs(t - out[out.length - 1][0]) < 1e-6) out[out.length - 1] = row;
      else out.push(row);
    } else if (t - lastT >= minInterval - 1e-6) {
      out.push(row);
      lastT = t;
    }
  }
  return out.length >= 2 ? out : null;
}

/** Replays a recorded lap: positional interpolation by time, time lookup by progress. */
export class GhostPlayer {
  constructor(samples) {
    this.samples = samples;
  }

  sampleAt(t) {
    const s = this.samples;
    if (!s.length) return null;
    if (t <= s[0][0]) return { x: s[0][1], z: s[0][2], heading: s[0][3] };
    const last = s[s.length - 1];
    if (t >= last[0]) return null; // ghost has finished
    // Advance-friendly binary search.
    let lo = 0;
    let hi = s.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (s[mid][0] <= t) lo = mid;
      else hi = mid;
    }
    const a = s[lo];
    const b = s[hi];
    const span = b[0] - a[0] || 1;
    const k = (t - a[0]) / span;
    return {
      x: a[1] + (b[1] - a[1]) * k,
      z: a[2] + (b[2] - a[2]) * k,
      heading: a[3] + wrapAngle(b[3] - a[3]) * k,
    };
  }

  /** Track progress (metres) of the ghost at time t. */
  progressAt(t) {
    const s = this.samples;
    if (!s.length) return 0;
    if (t <= s[0][0]) return s[0][4] ?? 0;
    const last = s[s.length - 1];
    if (t >= last[0]) return last[4] ?? 0;
    let lo = 0;
    let hi = s.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (s[mid][0] <= t) lo = mid;
      else hi = mid;
    }
    const a = s[lo];
    const b = s[hi];
    const span = b[0] - a[0] || 1;
    const k = (t - a[0]) / span;
    return (a[4] ?? 0) + ((b[4] ?? 0) - (a[4] ?? 0)) * k;
  }

  /** Time at which the ghost reached a given track progress (meters). */
  timeAtProgress(p) {
    const s = this.samples;
    if (!s.length) return 0;
    if (p <= s[0][4]) return s[0][0];
    const last = s[s.length - 1];
    if (p >= last[4]) return last[0];
    let lo = 0;
    let hi = s.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (s[mid][4] <= p) lo = mid;
      else hi = mid;
    }
    const a = s[lo];
    const b = s[hi];
    const span = b[4] - a[4] || 1;
    return a[0] + (b[0] - a[0]) * ((p - a[4]) / span);
  }
}
