import * as THREE from 'three';
import {
  CONTROL_POINTS,
  TRACK_SAMPLE_SPACING,
  TRACK_NAME,
} from './trackData.js';

const TAU = Math.PI * 2;

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function wrapAngle(a) {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}

export function dampAngle(current, target, rate, dt) {
  const delta = wrapAngle(target - current);
  return current + delta * (1 - Math.exp(-rate * dt));
}

export function moveToward(current, target, maxDelta) {
  const d = target - current;
  if (Math.abs(d) <= maxDelta) return target;
  return current + Math.sign(d) * maxDelta;
}

/**
 * Dense-sample the closed Catmull-Rom spline through the control points,
 * lightly smooth it (cyclic Laplacian) to remove curvature spikes, then
 * resample at uniform arc-length spacing. Returns the centerline samples.
 */
export function sampleCenterline(
  controlPoints,
  spacing = 1.0,
  { denseCount = 3600, smoothIterations = 600 } = {},
) {
  const curve = new THREE.CatmullRomCurve3(
    controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true,
    'centripetal',
  );
  curve.arcLengthDivisions = 4000;

  let dense = [];
  for (let i = 0; i < denseCount; i++) {
    const p = curve.getPointAt(i / denseCount);
    dense.push({ x: p.x, z: p.z });
  }
  for (let iter = 0; iter < smoothIterations; iter++) {
    const next = new Array(denseCount);
    for (let i = 0; i < denseCount; i++) {
      const a = dense[(i - 1 + denseCount) % denseCount];
      const b = dense[i];
      const c = dense[(i + 1) % denseCount];
      next[i] = {
        x: b.x + 0.5 * ((a.x + c.x) * 0.5 - b.x),
        z: b.z + 0.5 * ((a.z + c.z) * 0.5 - b.z),
      };
    }
    dense = next;
  }

  const cum = new Float64Array(denseCount + 1);
  for (let i = 0; i < denseCount; i++) {
    const a = dense[i];
    const b = dense[(i + 1) % denseCount];
    cum[i + 1] = cum[i] + Math.hypot(b.x - a.x, b.z - a.z);
  }
  const length = cum[denseCount];
  const count = Math.round(length / spacing);
  const ds = length / count;
  const pts = [];
  let seg = 0;
  for (let i = 0; i < count; i++) {
    const target = i * ds;
    while (seg < denseCount - 1 && cum[seg + 1] < target) seg++;
    const a = dense[seg];
    const b = dense[(seg + 1) % denseCount];
    const span = cum[seg + 1] - cum[seg] || 1;
    const t = clamp((target - cum[seg]) / span, 0, 1);
    pts.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
  }
  return { length, count, ds, pts };
}

/**
 * Runtime track: centerline samples, frames, projection queries and poses.
 * Convention: forward = (sin h, cos h); right-of-travel = (-cos h, sin h).
 * Lateral offsets are positive on the driver's right.
 */
export class Track {
  constructor(def = null) {
    const points = def && Array.isArray(def.controlPoints) ? def.controlPoints : CONTROL_POINTS;
    const { length, count, ds, pts } = sampleCenterline(
      points,
      TRACK_SAMPLE_SPACING,
      { denseCount: 3600, smoothIterations: 600 },
    );
    this.id = def?.id ?? 'original';
    this.name = def?.name ?? TRACK_NAME;
    this.def = def;
    this.length = length;
    this.count = count;
    this.ds = ds;
    this.samples = pts.map((p, i) => {
      const prev = pts[(i - 1 + count) % count];
      const next = pts[(i + 1) % count];
      let tx = next.x - prev.x;
      let tz = next.z - prev.z;
      const tl = Math.hypot(tx, tz) || 1;
      tx /= tl;
      tz /= tl;
      return {
        x: p.x,
        z: p.z,
        tx,
        tz,
        nx: -tz, // right-of-travel normal (x)
        nz: tx, // right-of-travel normal (z)
        heading: Math.atan2(tx, tz),
        s: i * ds,
      };
    });

    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of this.samples) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z);
      maxZ = Math.max(maxZ, p.z);
    }
    this.bounds = { minX, maxX, minZ, maxZ, centerX: (minX + maxX) / 2, centerZ: (minZ + maxZ) / 2 };
  }

  /** Project a world point onto the centerline. */
  nearest(x, z, hint = -1, window = 28) {
    const n = this.count;
    const samples = this.samples;
    let best = -1;
    let bestD = Infinity;
    let bestDx = 0;
    let bestDz = 0;
    if (hint >= 0) {
      for (let o = -window; o <= window; o++) {
        const i = (((hint + o) % n) + n) % n;
        const c = samples[i];
        const dx = x - c.x;
        const dz = z - c.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD) {
          bestD = d2;
          best = i;
          bestDx = dx;
          bestDz = dz;
        }
      }
    }
    // Fall back to a global search if there is no hint or the result is suspicious.
    if (best < 0 || bestD > 36) {
      bestD = Infinity;
      for (let i = 0; i < n; i++) {
        const c = samples[i];
        const dx = x - c.x;
        const dz = z - c.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD) {
          bestD = d2;
          best = i;
          bestDx = dx;
          bestDz = dz;
        }
      }
    }
    const c = samples[best];
    const along = bestDx * c.tx + bestDz * c.tz;
    const lateral = bestDx * c.nx + bestDz * c.nz;
    let s = (c.s + along) % this.length;
    if (s < 0) s += this.length;
    return {
      index: best,
      s,
      lateral,
      along,
      cx: c.x,
      cz: c.z,
      tx: c.tx,
      tz: c.tz,
      nx: c.nx,
      nz: c.nz,
      heading: c.heading,
    };
  }

  /** Interpolated centerline pose at arc position s (optionally offset laterally). */
  poseAt(s, lateral = 0) {
    const L = this.length;
    const n = this.count;
    s = ((s % L) + L) % L;
    const f = s / this.ds;
    const i0 = Math.floor(f) % n;
    const i1 = (i0 + 1) % n;
    const t = f - Math.floor(f);
    const a = this.samples[i0];
    const b = this.samples[i1];
    const x = a.x + (b.x - a.x) * t + (a.nx + (b.nx - a.nx) * t) * lateral;
    const z = a.z + (b.z - a.z) * t + (a.nz + (b.nz - a.nz) * t) * lateral;
    let tx = a.tx + (b.tx - a.tx) * t;
    let tz = a.tz + (b.tz - a.tz) * t;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl;
    tz /= tl;
    return {
      x,
      z,
      tx,
      tz,
      nx: -tz,
      nz: tx,
      heading: Math.atan2(tx, tz),
    };
  }
}
