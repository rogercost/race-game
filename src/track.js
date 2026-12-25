import * as THREE from 'three';
import {
  CONTROL_POINTS,
  TRACK_SAMPLE_SPACING,
  TRACK_NAME,
  WALL_OFFSET,
  ROAD_HALF_WIDTH,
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
 * Evaluate an optional periodic elevation profile.
 * `elevation` is either an array of [t, y] keyframes (t = 0..1 along the lap)
 * or { unit: 'm' | 't', keys: [[x, y], ...] } where 'm' keys are metres along
 * the lap. Values are smoothly interpolated between keys and wrap around the
 * start/finish line.
 */
export function evalElevation(elevation, s, length) {
  if (!elevation || !length) return 0;
  const keys = Array.isArray(elevation) ? elevation : elevation.keys;
  const unit = Array.isArray(elevation) ? 't' : (elevation.unit || 't');
  if (!Array.isArray(keys) || keys.length === 0) return 0;
  if (keys.length === 1) return Number(keys[0][1]) || 0;
  const pos = keys.map(([x, y]) => [
    unit === 'm' ? (((x % length) + length) % length) : ((((x % 1) + 1) % 1) * length),
    Number(y) || 0,
  ]).sort((a, b) => a[0] - b[0]);
  const sm = ((s % length) + length) % length;
  let i = -1;
  for (let k = 0; k < pos.length; k++) {
    if (pos[k][0] <= sm + 1e-9) i = k;
    else break;
  }
  let p0, p1;
  if (i < 0) {
    p0 = [pos[pos.length - 1][0] - length, pos[pos.length - 1][1]];
    p1 = [pos[0][0], pos[0][1]];
  } else if (i === pos.length - 1) {
    p0 = pos[i];
    p1 = [pos[0][0] + length, pos[0][1]];
  } else {
    p0 = pos[i];
    p1 = pos[i + 1];
  }
  const span = p1[0] - p0[0] || 1;
  const t = clamp((sm - p0[0]) / span, 0, 1);
  const u = t * t * (3 - 2 * t);
  return p0[1] + (p1[1] - p0[1]) * u;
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
    this.elevationDef = def?.elevation || null;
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
        y: 0,
      };
    });
    if (this.elevationDef) {
      for (const sample of this.samples) sample.y = this.elevationAt(sample.s);
    }

    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of this.samples) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z);
      maxZ = Math.max(maxZ, p.z);
    }
    this.bounds = { minX, maxX, minZ, maxZ, centerX: (minX + maxX) / 2, centerZ: (minZ + maxZ) / 2 };
    this.obstacles = Array.isArray(def?.obstacles) ? def.obstacles : [];
    this.railings = def?.railings || null;
    this.innerBarriersOnly = !!def?.innerBarriersOnly;
    this.bouncyRailings = !!def?.bouncyRailings;
    this.forkBranch = null;
    if (def?.fork) this._buildFork(def.fork);
  }

  /** Whether arc position s is on a raised section above the ground. */
  isRaisedAt(s) {
    if (!this.elevationDef) return false;
    const r = this.railings;
    const threshold = r && r.elevatedAbove !== undefined ? r.elevatedAbove : 0.55;
    return this.elevationAt(s) > threshold;
  }

  /** Ground elevation (metres) at arc distance s along the circuit. */
  elevationAt(s) {
    if (!this.elevationDef) return 0;
    return evalElevation(this.elevationDef, s, this.length);
  }

  /**
   * Lateral limit for car collision at arc position s. Normally the outer
   * barriers at WALL_OFFSET apply; on boardwalk/bridge deck sections with
   * wooden railings right beside the track, the railing itself becomes the
   * barrier and the corridor narrows to it.
   */
  barrierOffsetAt(s) {
    const r = this.railings;
    const sm = ((s % this.length) + this.length) % this.length;
    if (r && Array.isArray(r.ranges)) {
      for (const [a, b] of r.ranges) {
        if (sm >= a && sm <= b) return r.offset;
      }
    }
    if (this.innerBarriersOnly) {
      return (r && r.edgeOffset) || (r && r.offset) || (ROAD_HALF_WIDTH + 0.55);
    }
    if (this.elevationDef && this.elevationAt(s) > 0.55) {
      return (r && r.edgeOffset) || 6.05;
    }
    return WALL_OFFSET;
  }

  /** Whether the shared track mesh should draw an edge guardrail at arc position s. */
  hasEdgeBarrierAt(s) {
    const r = this.railings;
    const sm = ((s % this.length) + this.length) % this.length;
    if (this.innerBarriersOnly) {
      // The three showcase circuits use road-edge inner barriers for the whole lap.
      if (r && Array.isArray(r.ranges)) {
        for (const [a, b] of r.ranges) {
          if (sm >= a && sm <= b) return false; // custom wooden fence is rendered there
        }
      }
      return true;
    }
    if (!this.elevationDef) return false;
    if (r && r.auto === false) return false;
    const threshold = r && r.elevatedAbove !== undefined ? r.elevatedAbove : 0.55;
    if (this.elevationAt(s) <= threshold) return false;
    if (r && Array.isArray(r.ranges)) {
      for (const [a, b] of r.ranges) {
        if (sm >= a && sm <= b) return false; // custom wooden fence is rendered there
      }
    }
    return true;
  }

  /**
   * Whether an inner (road-edge) barrier exists at arc position s. On
   * sakura/christmas/whistle these replace the normal outer walls for the
   * whole lap; elsewhere they only exist on raised spans or custom railings.
   */
  hasInnerBarrierAt(s) {
    if (this.innerBarriersOnly) return true;
    const r = this.railings;
    const sm = ((s % this.length) + this.length) % this.length;
    if (r && Array.isArray(r.ranges)) {
      for (const [a, b] of r.ranges) {
        if (sm >= a && sm <= b) return true;
      }
    }
    if (this.hasEdgeBarrierAt(s)) return true;
    return false;
  }

  /**
   * Optional equal-length fork: the main centerline arches around a chord
   * between `a` and `b`, and a mirrored branch provides a second path that
   * leaves and rejoins the main circuit with identical arc length (so both
   * routes take the same time). The branch is included in proximity queries
   * and mapped onto the main lap distance between the fork ends.
   */
  _buildFork(fork) {
    const [ax, az] = fork.a;
    const [bx, bz] = fork.b;
    const n = this.count;
    const samples = this.samples;
    let iA = 0, iB = 0, dA = Infinity, dB = Infinity;
    for (let i = 0; i < n; i++) {
      const da = (samples[i].x - ax) ** 2 + (samples[i].z - az) ** 2;
      const db = (samples[i].x - bx) ** 2 + (samples[i].z - bz) ** 2;
      if (da < dA) { dA = da; iA = i; }
      if (db < dB) { dB = db; iB = i; }
    }
    let steps = (iB - iA + n) % n;
    if (steps < 4) return;
    // Chord line through the sampled fork ends.
    const A = samples[iA];
    const B = samples[iB];
    const chordX = B.x - A.x, chordZ = B.z - A.z;
    const cl = Math.hypot(chordX, chordZ) || 1;
    const dx = chordX / cl, dz = chordZ / cl;
    const mirror = (x, z) => {
      const vx = x - A.x, vz = z - A.z;
      const proj = vx * dx + vz * dz;
      const fx = A.x + dx * proj, fz = A.z + dz * proj;
      return { x: 2 * fx - x, z: 2 * fz - z };
    };
    const pts = [];
    for (let k = 0; k <= steps; k++) {
      const c = samples[(iA + k) % n];
      const m = mirror(c.x, c.z);
      pts.push({ x: m.x, z: m.z, k });
    }
    const branchSamples = pts.map((p, idx) => {
      const prev = pts[Math.max(0, idx - 1)];
      const next = pts[Math.min(pts.length - 1, idx + 1)];
      let tx = next.x - prev.x;
      let tz = next.z - prev.z;
      const tl = Math.hypot(tx, tz) || 1;
      tx /= tl; tz /= tl;
      const sVal = (samples[iA].s + p.k * this.ds) % this.length;
      return {
        x: p.x, z: p.z, tx, tz, nx: -tz, nz: tx,
        heading: Math.atan2(tx, tz),
        s: sVal,
        y: this.elevationAt(sVal),
      };
    });
    // Which side of the main path the branch sits on (+1 right, -1 left).
    const midMain = samples[(iA + Math.floor(steps / 2)) % n];
    const midBranch = branchSamples[Math.floor(branchSamples.length / 2)];
    const lateral = (midBranch.x - midMain.x) * midMain.nx + (midBranch.z - midMain.z) * midMain.nz;
    const side = lateral >= 0 ? 1 : -1;
    const sStart = samples[iA].s;
    const sEnd = sStart + steps * this.ds;
    const inZone = (s) => {
      const sm = ((s % this.length) + this.length) % this.length;
      const ss = ((sStart % this.length) + this.length) % this.length;
      const ee = sEnd;
      if (ee <= this.length) return sm >= ss && sm <= ee;
      return sm >= ss || sm <= ee - this.length;
    };
    this.forkBranch = { samples: branchSamples, side, sStart, sEnd, inZone };
  }

  /** Project a world point onto the centerline. */
  nearest(x, z, hint = -1, window = 28, refYIn = null) {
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
    // When a hint is available, keep the search on the same vertical deck so
    // driving underneath an elevated bridge never snaps the car up onto it.
    if (best < 0 || bestD > 36) {
      const refY = refYIn !== null && refYIn !== undefined
        ? refYIn
        : ((hint >= 0 && hint < n) ? (samples[hint].y ?? 0) : null);
      bestD = Infinity;
      for (let i = 0; i < n; i++) {
        const c = samples[i];
        if (refY !== null && Math.abs((c.y ?? 0) - refY) > 2.6) continue;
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
      // If no same-deck candidate was found (e.g. a fresh teleport), retry unrestricted.
      if (best < 0 || !Number.isFinite(bestD)) {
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
    }
    const result = (c, idx, bestDx2, bestDz2) => {
      const along = bestDx2 * c.tx + bestDz2 * c.tz;
      const lateral = bestDx2 * c.nx + bestDz2 * c.nz;
      let s = (c.s + along) % this.length;
      if (s < 0) s += this.length;
      return {
        index: idx,
        s,
        lateral,
        along,
        cx: c.x,
        cz: c.z,
        y: c.y ?? 0,
        tx: c.tx,
        tz: c.tz,
        nx: c.nx,
        nz: c.nz,
        heading: c.heading,
      };
    };
    if (this.forkBranch) {
      const bs = this.forkBranch.samples;
      let bBest = -1, bD = Infinity, bdx = 0, bdz = 0;
      for (let i = 0; i < bs.length; i++) {
        const dx = x - bs[i].x, dz = z - bs[i].z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bD) { bD = d2; bBest = i; bdx = dx; bdz = dz; }
      }
      if (bBest >= 0 && bD < bestD) {
        const br = bs[bBest];
        const mainIdx = Math.floor((((br.s % this.length) + this.length) % this.length) / this.ds) % n;
        return result(br, mainIdx, bdx, bdz);
      }
    }
    return result(samples[best], best, bestDx, bestDz);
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
    const y = (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * t;
    let tx = a.tx + (b.tx - a.tx) * t;
    let tz = a.tz + (b.tz - a.tz) * t;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl;
    tz /= tl;
    return {
      x,
      z,
      y,
      tx,
      tz,
      nx: -tz,
      nz: tx,
      heading: Math.atan2(tx, tz),
    };
  }
}
