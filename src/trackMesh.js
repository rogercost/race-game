import * as THREE from 'three';
import {
  ROAD_HALF_WIDTH,
  SHOULDER_WIDTH,
  WALL_THICKNESS,
  WALL_HEIGHT,
  WALL_OFFSET,
} from './trackData.js';

export const ROAD_Y = 0.03;
const SAND_Y = 0.018;
const MARK_Y = 0.052;
const CHECKER_Y = 0.062;

export const DEFAULT_TRACK_COLORS = {
  asphalt: '#596172',
  runoffA: '#ecd6a2',
  runoffB: '#e5cd97',
  edgeLine: '#f7efdd',
  cream: '#f7efdd',
  wallPattern: ['#f7efdd', '#f7efdd', '#f7efdd', '#2f9bb3', '#f7efdd', '#f7efdd', '#eb6a52', '#f7efdd', '#f7efdd', '#2f9bb3', '#f7efdd', '#f7efdd', '#f7efdd', '#2f9bb3'],
  wallInner: '#f2e8d5',
  wallOuter: '#e2d5bf',
  checkerDark: '#333b4a',
  postA: '#e9604c',
  postB: '#fbf1df',
  finial: '#f3bb4c',
  flagColors: ['#ee6a52', '#faf1de', '#2f9bb3', '#f3bb4c', '#faf1de'],
};

function hash(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function shade(color, factor) {
  return new THREE.Color(color).multiplyScalar(factor);
}

function pushTri(positions, colors, a, b, c, color) {
  positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let k = 0; k < 3; k++) colors.push(color.r, color.g, color.b);
}

function buildGeometry(positions, colors, material) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = material ?? new THREE.MeshLambertMaterial({ vertexColors: true });
  return new THREE.Mesh(geo, mat);
}

/** Ribbon between lateral offsets latA and latB, per segment i -> i+1. */
function addRibbon(positions, colors, samples, latA, latB, y, colorFor, filter, cyclic = true) {
  const n = samples.length;
  const ax = typeof latA === 'function' ? latA : () => latA;
  const bx = typeof latB === 'function' ? latB : () => latB;
  const yf = typeof y === 'function' ? y : () => y;
  const segCount = cyclic ? n : n - 1;
  for (let i = 0; i < segCount; i++) {
    if (filter && !filter(i)) continue;
    const j = cyclic ? (i + 1) % n : i + 1;
    const a = samples[i];
    const b = samples[j];
    const aLatA = ax(i);
    const aLatB = bx(i);
    const bLatA = ax(j);
    const bLatB = bx(j);
    const ya = yf(i);
    const yb = yf(j);
    const A = new THREE.Vector3(a.x + a.nx * aLatA, ya, a.z + a.nz * aLatA);
    const B = new THREE.Vector3(a.x + a.nx * aLatB, ya, a.z + a.nz * aLatB);
    const C = new THREE.Vector3(b.x + b.nx * bLatB, yb, b.z + b.nz * bLatB);
    const D = new THREE.Vector3(b.x + b.nx * aLatA, yb, b.z + b.nz * aLatA);
    const color = colorFor(i);
    pushTri(positions, colors, A, B, C, color);
    pushTri(positions, colors, A, C, D, color);
  }
}

function buildBarrierRibbon(samples, colors, { sides = [-1, 1], cyclic = true, ds = 1, skip = null, hashBase = 0, inOffset = WALL_OFFSET, outOffset = WALL_OFFSET + WALL_THICKNESS, height = WALL_HEIGHT } = {}) {
  const n = samples.length;
  const positions = [];
  const col = [];
  const H = height;
  const topPattern = colors.wallPattern;
  const segCount = cyclic ? n : n - 1;
  for (const side of sides) {
    const inLat = side * inOffset;
    const outLat = side * outOffset;
    for (let i = 0; i < segCount; i++) {
      if (skip && skip(side, samples[i], i)) continue;
      const j = cyclic ? (i + 1) % n : i + 1;
      const a = samples[i];
      const b = samples[j];
      const ya = a.y ?? 0;
      const yb = b.y ?? 0;
      const aIn0 = new THREE.Vector3(a.x + a.nx * inLat, ya, a.z + a.nz * inLat);
      const aIn1 = new THREE.Vector3(a.x + a.nx * inLat, ya + H, a.z + a.nz * inLat);
      const bIn0 = new THREE.Vector3(b.x + b.nx * inLat, yb, b.z + b.nz * inLat);
      const bIn1 = new THREE.Vector3(b.x + b.nx * inLat, yb + H, b.z + b.nz * inLat);
      const aOut0 = new THREE.Vector3(a.x + a.nx * outLat, ya, a.z + a.nz * outLat);
      const aOut1 = new THREE.Vector3(a.x + a.nx * outLat, ya + H, a.z + a.nz * outLat);
      const bOut0 = new THREE.Vector3(b.x + b.nx * outLat, yb, b.z + b.nz * outLat);
      const bOut1 = new THREE.Vector3(b.x + b.nx * outLat, yb + H, b.z + b.nz * outLat);

      // Top face (decorative tile pattern along the track).
      const block = Math.floor(((i + hashBase) * ds) / 2.4) % topPattern.length;
      const topCol = shade(topPattern[block], 0.97 + 0.05 * hash(i + block * 7 + (side + 1) * 13 + hashBase));
      pushTri(positions, col, aIn1, aOut1, bOut1, topCol);
      pushTri(positions, col, aIn1, bOut1, bIn1, topCol);

      // Inner face (facing the track).
      const innerCol = shade(colors.wallInner, 0.94 + 0.08 * hash(i + 17 + side * 5 + hashBase));
      pushTri(positions, col, aIn0, aIn1, bIn1, innerCol);
      pushTri(positions, col, aIn0, bIn1, bIn0, innerCol);

      // Outer face.
      const outerCol = shade(colors.wallOuter, 0.94 + 0.08 * hash(i + 41 + side * 9 + hashBase));
      pushTri(positions, col, aOut0, aOut1, bOut1, outerCol);
      pushTri(positions, col, aOut0, bOut1, bOut0, outerCol);
    }
  }
  if (!positions.length) return null;
  const mesh = buildGeometry(positions, col, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = 'barriers';
  return mesh;
}

function buildBarriers(track, colors) {
  const fork = track.forkBranch;
  const skip = (side, sample) => {
    // On elevated showcase circuits (sakura/christmas/whistle) the normal
    // outer walls are replaced by the road-edge "inner" barrier where it exists.
    if (track.innerBarriersOnly && track.hasInnerBarrierAt && track.hasInnerBarrierAt(sample.s)) return true;
    if (!fork || side !== fork.side) return false;
    const s = ((sample.s % track.length) + track.length) % track.length;
    // Open the inner wall so both fork routes can be entered and rejoined.
    const ss = ((fork.sStart % track.length) + track.length) % track.length;
    const ee = ((fork.sEnd % track.length) + track.length) % track.length;
    const margin = 2.5;
    if (fork.sEnd <= track.length) {
      return s >= Math.max(0, ss - margin) && s <= Math.min(track.length, ee + margin);
    }
    return s >= Math.max(0, ss - margin) || s <= ee + margin;
  };
  return buildBarrierRibbon(track.samples, colors, { sides: [-1, 1], cyclic: true, ds: track.ds, skip, hashBase: 0 });
}

function buildEdgeBarriers(track, colors) {
  if (!track.elevationDef || !track.hasEdgeBarrierAt) return null;
  const inOffset = track.railings?.edgeOffset ?? (ROAD_HALF_WIDTH + 0.55);
  const outOffset = inOffset + 0.42;
  return buildBarrierRibbon(track.samples, colors, {
    sides: [-1, 1],
    cyclic: true,
    ds: track.ds,
    inOffset,
    outOffset,
    height: 0.92,
    hashBase: 1301,
    skip: (_side, sample) => !track.hasEdgeBarrierAt(sample.s),
  });
}

function buildForkBranch(track, colors) {
  const fork = track.forkBranch;
  if (!fork) return null;
  const branchGroup = new THREE.Group();
  branchGroup.name = 'fork-branch';
  const samples = fork.samples;
  const ds = track.ds;
  const roadY = (i) => (samples[i].y ?? 0) + ROAD_Y;
  const sandY = (i) => (samples[i].y ?? 0) + SAND_Y;
  const markY = (i) => (samples[i].y ?? 0) + MARK_Y;

  // Branch asphalt.
  {
    const pos = [], col = [];
    addRibbon(pos, col, samples, -ROAD_HALF_WIDTH, ROAD_HALF_WIDTH, roadY, (i) =>
      shade(colors.asphalt, 0.94 + 0.1 * hash(i + 311)), null, false);
    const road = buildGeometry(pos, col);
    road.receiveShadow = true;
    road.name = 'branch-road';
    branchGroup.add(road);
  }
  // Branch runoff.
  {
    const pos = [], col = [];
    for (const side of [-1, 1]) {
      addRibbon(pos, col, samples, side * ROAD_HALF_WIDTH, side * (ROAD_HALF_WIDTH + SHOULDER_WIDTH + 0.05), sandY,
        (i) => shade(i % 2 === 0 ? colors.runoffA : colors.runoffB, 0.95 + 0.07 * hash(i + side * 31 + 97)), null, false);
    }
    const sand = buildGeometry(pos, col);
    sand.receiveShadow = true;
    sand.name = 'branch-runoff';
    branchGroup.add(sand);
  }
  // Edge lines + center dashes.
  {
    const pos = [], col = [];
    for (const side of [-1, 1]) {
      addRibbon(pos, col, samples, side * (ROAD_HALF_WIDTH - 0.46), side * (ROAD_HALF_WIDTH - 0.24), markY,
        (i) => shade(colors.edgeLine, 0.95 + 0.04 * hash(i + 7)), null, false);
    }
    const edges = buildGeometry(pos, col);
    edges.name = 'branch-edge-lines';
    branchGroup.add(edges);
  }
  {
    const pos = [], col = [];
    addRibbon(pos, col, samples, -0.09, 0.09, markY, () => new THREE.Color(colors.edgeLine),
      (i) => i > 3 && i < samples.length - 4 && (i * ds) % 7.5 < 2.4, false);
    const dashes = buildGeometry(pos, col);
    dashes.name = 'branch-center-dashes';
    branchGroup.add(dashes);
  }
  // Outer barrier only (inner side stays open facing the main path).
  const barrier = buildBarrierRibbon(samples, colors, { sides: [fork.side], cyclic: false, ds, hashBase: 557 });
  if (barrier) branchGroup.add(barrier);
  return branchGroup;
}

function addOrientedBox(positions, colors, cx, cy, cz, tx, tz, nx, nz, halfW, halfD, halfH, color) {
  // Local axes: across = normal (width), along = tangent (depth), up = Y.
  const corners = [];
  for (const su of [-1, 1]) for (const sv of [-1, 1]) for (const sy of [-1, 1]) {
    const offAcross = su * halfW;
    const offAlong = sv * halfD;
    corners.push(new THREE.Vector3(
      cx + nx * offAcross + tx * offAlong,
      cy + sy * halfH,
      cz + nz * offAcross + tz * offAlong,
    ));
  }
  // index = su*4 + sv*2 + sy? Let's define corners duplicate-free with mapping:
  // Build 6 faces explicitly from bounds loops.
  const P = (sa, sd, sy) => new THREE.Vector3(
    cx + nx * sa * halfW + tx * sd * halfD,
    cy + sy * halfH,
    cz + nz * sa * halfW + tz * sd * halfD,
  );
  const quad = (a, b, c, d) => { pushTri(positions, colors, a, b, c, color); pushTri(positions, colors, a, c, d, color); };
  // top (+y) / bottom (-y)
  quad(P(-1, -1, 1), P(-1, 1, 1), P(1, 1, 1), P(1, -1, 1));
  quad(P(-1, 1, -1), P(-1, -1, -1), P(1, -1, -1), P(1, 1, -1));
  // sides across (+/- normal) and along (+/- tangent)
  quad(P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1));
  quad(P(-1, 1, -1), P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1));
  quad(P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1));
  quad(P(1, -1, -1), P(-1, -1, -1), P(-1, -1, 1), P(1, -1, 1));
}

function buildViaductSupports(track, colors) {
  let maxY = 0;
  for (const s of track.samples) maxY = Math.max(maxY, s.y ?? 0);
  if (maxY < 1.0 || track.def?.viaduct === false) return null;
  const positions = [];
  const col = [];
  const samples = track.samples;
  const step = Math.max(1, Math.round(13 / track.ds));
  const pierColor = new THREE.Color(colors.wallOuter || '#b0b0b0');
  const beamColor = new THREE.Color(colors.wallInner || '#d0d0d0');
  const pierHalfW = 0.72, pierHalfD = 1.1;
  const edgeLat = ROAD_HALF_WIDTH - 1.5;
  // Would a pier at this spot stand in the corridor of any part of the circuit
  // whose road surface is at or below the pier's top (including the same ramp
  // curving back around and a lower road passing underneath)?
  const pierConflictsTrack = (x, z, top) => {
    const limit = WALL_OFFSET + pierHalfW + 0.8;
    for (let j = 0; j < samples.length; j++) {
      const s = samples[j];
      if ((s.y ?? 0) > top + 0.35) continue; // track deck is safely above this pier
      const dx = x - s.x, dz = z - s.z;
      if (dx * dx + dz * dz < limit * limit) return true;
    }
    return false;
  };
  for (let i = 0; i < samples.length; i += step) {
    const c = samples[i];
    const y = c.y ?? 0;
    if (y < 2.2) continue; // ramps get edge barriers and sit on the ground/embankment
    const top = y - 0.55;
    const piers = [];
    let pierBlocked = false;
    for (const side of [-1, 1]) {
      const px = c.x + c.nx * side * edgeLat;
      const pz = c.z + c.nz * side * edgeLat;
      if (pierConflictsTrack(px, pz, top)) { pierBlocked = true; break; }
      piers.push([px, pz]);
    }
    // Where the elevated deck crosses over another road, leave that span clear:
    // the support frames on either side carry the deck so nothing stands in
    // the lower lane (or in a nearby curving ramp).
    if (pierBlocked) continue;
    for (const [px, pz] of piers) {
      addOrientedBox(positions, col, px, top / 2, pz, c.tx, c.tz, c.nx, c.nz, pierHalfW, pierHalfD, top / 2, pierColor);
    }
    // crossbeam under the road deck
    addOrientedBox(positions, col, c.x, y - 0.42, c.z, c.tx, c.tz, c.nx, c.nz,
      ROAD_HALF_WIDTH + 0.35, 0.85, 0.34, beamColor);
  }
  if (!positions.length) return null;
  const mesh = buildGeometry(positions, col, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.name = 'viaduct-supports';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildStartChecker(track, colors) {
  const positions = [];
  const col = [];
  const rows = 4;
  const cols = 10;
  const sStart = -1.6;
  const rowLen = 0.8;
  const latMin = -ROAD_HALF_WIDTH;
  const latMax = ROAD_HALF_WIDTH;
  const colW = (latMax - latMin) / cols;
  const P = (s, lat, y) => {
    const p = track.poseAt(s, lat);
    return new THREE.Vector3(p.x, (p.y ?? 0) + y, p.z);
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const s0 = sStart + r * rowLen;
      const s1 = s0 + rowLen;
      const l0 = latMin + c * colW;
      const l1 = l0 + colW;
      const dark = (r + c) % 2 === 0;
      const color = shade(dark ? colors.checkerDark : colors.cream, 0.97 + 0.04 * hash(r * 17 + c));
      const y = CHECKER_Y + r * 0.0004;
      const A = P(s0, l0, y), B = P(s0, l1, y), C = P(s1, l1, y), D = P(s1, l0, y);
      pushTri(positions, col, A, B, C, color);
      pushTri(positions, col, A, C, D, color);
    }
  }
  const mesh = buildGeometry(positions, col);
  mesh.receiveShadow = true;
  return mesh;
}

function buildStartGate(track, colors) {
  const group = new THREE.Group();
  group.name = 'start-gate';
  const postLat = ROAD_HALF_WIDTH + 1.5;
  const poseL = track.poseAt(0, -postLat);
  const poseR = track.poseAt(0, postLat);
  const baseY = (poseL.y ?? 0) + SAND_Y;
  const bands = [colors.postA, colors.postB, colors.postA, colors.postB];
  const bandH = 1.12;
  const postTops = [];
  for (const pose of [poseL, poseR]) {
    for (let b = 0; b < bands.length; b++) {
      const geo = new THREE.CylinderGeometry(0.14, 0.16, bandH, 8);
      const mat = new THREE.MeshLambertMaterial({ color: bands[b], flatShading: true });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pose.x, baseY + bandH * (b + 0.5), pose.z);
      mesh.castShadow = true;
      group.add(mesh);
    }
    const finial = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.24, 0),
      new THREE.MeshLambertMaterial({ color: colors.finial, flatShading: true }),
    );
    finial.position.set(pose.x, baseY + bandH * bands.length + 0.16, pose.z);
    finial.castShadow = true;
    group.add(finial);
    postTops.push(new THREE.Vector3(pose.x, baseY + bandH * bands.length - 0.05, pose.z));
  }

  const [L, R] = postTops;
  const sag = 0.95;
  const ropePoint = (t) => {
    const p = new THREE.Vector3().lerpVectors(L, R, t);
    p.y -= sag * 4 * t * (1 - t);
    return p;
  };
  // Rope
  const ropePts = [];
  for (let i = 0; i <= 16; i++) ropePts.push(ropePoint(i / 16));
  const ropeCurve = new THREE.CatmullRomCurve3(ropePts);
  const rope = new THREE.Mesh(
    new THREE.TubeGeometry(ropeCurve, 24, 0.028, 4, false),
    new THREE.MeshLambertMaterial({ color: '#6b5544' }),
  );
  group.add(rope);

  // Bunting triangles
  const positions = [];
  const col = [];
  const flagColors = colors.flagColors;
  const flagCount = 17;
  for (let k = 0; k < flagCount; k++) {
    const t0 = (k + 0.2) / flagCount;
    const t1 = (k + 0.8) / flagCount;
    const tm = (t0 + t1) / 2;
    const a = ropePoint(t0);
    const b = ropePoint(t1);
    const m = ropePoint(tm);
    const apex = new THREE.Vector3(m.x, m.y - 0.42, m.z);
    const color = shade(flagColors[k % flagColors.length], 0.98 + 0.04 * hash(k * 3));
    pushTri(positions, col, a, apex, b, color);
  }
  const flags = buildGeometry(positions, col, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  flags.castShadow = true;
  group.add(flags);
  return group;
}

/** Build all static track meshes (asphalt, runoff, markings, start gate, barriers). */
export function buildTrackMeshes(track, palette = null) {
  const colors = { ...DEFAULT_TRACK_COLORS, ...(palette?.track || palette || {}) };
  // Guard against themes that only override a few fields with partial arrays.
  if (!Array.isArray(colors.wallPattern) || colors.wallPattern.length === 0) colors.wallPattern = DEFAULT_TRACK_COLORS.wallPattern;
  if (!Array.isArray(colors.flagColors) || colors.flagColors.length === 0) colors.flagColors = DEFAULT_TRACK_COLORS.flagColors;

  const group = new THREE.Group();
  group.name = 'track';
  const samples = track.samples;

  const roadY = (i) => (samples[i].y ?? 0) + ROAD_Y;
  const sandY = (i) => (samples[i].y ?? 0) + SAND_Y;
  const markY = (i) => (samples[i].y ?? 0) + MARK_Y;

  // Asphalt
  {
    const pos = [];
    const col = [];
    addRibbon(pos, col, samples, -ROAD_HALF_WIDTH, ROAD_HALF_WIDTH, roadY, (i) =>
      shade(colors.asphalt, 0.94 + 0.1 * hash(i)),
    );
    const road = buildGeometry(pos, col);
    road.receiveShadow = true;
    road.name = 'road';
    group.add(road);
  }

  // Runoff on both sides of the asphalt (theme-colored shoulder). Tracks whose
  // elevated spans are bare bridge decks opt out of the floating sand ribbon.
  const runoffFilter = track.def?.runoffOnlyGrounded
    ? (i) => {
      const j = (i + 1) % samples.length;
      return (samples[i].y ?? 0) <= 0.55 && (samples[j].y ?? 0) <= 0.55;
    }
    : null;
  {
    const pos = [];
    const col = [];
    for (const side of [-1, 1]) {
      const latA = side * ROAD_HALF_WIDTH;
      const latB = side * (ROAD_HALF_WIDTH + SHOULDER_WIDTH + 0.05);
      addRibbon(
        pos, col, samples, latA, latB, sandY,
        (i) => shade(i % 2 === 0 ? colors.runoffA : colors.runoffB, 0.95 + 0.07 * hash(i + side * 31)),
        runoffFilter,
      );
    }
    const sand = buildGeometry(pos, col);
    sand.receiveShadow = true;
    sand.name = 'runoff';
    group.add(sand);
  }

  // White edge lines.
  {
    const pos = [];
    const col = [];
    for (const side of [-1, 1]) {
      const latA = side * (ROAD_HALF_WIDTH - 0.46);
      const latB = side * (ROAD_HALF_WIDTH - 0.24);
      addRibbon(pos, col, samples, latA, latB, markY, (i) =>
        shade(colors.edgeLine, 0.95 + 0.04 * hash(i + 7)),
      );
    }
    const edges = buildGeometry(pos, col);
    edges.name = 'edge-lines';
    group.add(edges);
  }

  // Dashed center line, skipping the start/finish checker band.
  {
    const pos = [];
    const col = [];
    addRibbon(
      pos,
      col,
      samples,
      -0.09,
      0.09,
      markY,
      () => new THREE.Color(colors.edgeLine),
      (i) => {
        const s = i * track.ds;
        const nearStart = s < 2.2 || s > track.length - 2.2;
        return !nearStart && s % 7.5 < 2.4;
      },
    );
    const dashes = buildGeometry(pos, col);
    dashes.name = 'center-dashes';
    group.add(dashes);
  }

  const checker = buildStartChecker(track, colors);
  checker.name = 'start-checker';
  group.add(checker);

  group.add(buildStartGate(track, colors));
  const barriers = buildBarriers(track, colors);
  if (barriers) group.add(barriers);
  const edgeBarriers = buildEdgeBarriers(track, colors);
  if (edgeBarriers) { edgeBarriers.name = 'edge-barriers'; group.add(edgeBarriers); }
  const branch = buildForkBranch(track, colors);
  if (branch) group.add(branch);
  const viaduct = buildViaductSupports(track, colors);
  if (viaduct) group.add(viaduct);
  return group;
}
