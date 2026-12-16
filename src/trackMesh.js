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

const COLORS = {
  asphalt: '#596172',
  sandA: '#ecd6a2',
  sandB: '#e5cd97',
  edgeLine: '#f7efdd',
  cream: '#f7efdd',
  wallTop: '#fbf3e3',
  wallInner: '#f2e8d5',
  wallOuter: '#e2d5bf',
  teal: '#2f9bb3',
  coral: '#eb6a52',
  checkerDark: '#333b4a',
  postCream: '#fbf1df',
  postCoral: '#e9604c',
  flagYellow: '#f3bb4c',
  flagTeal: '#2f9bb3',
  flagCoral: '#ee6a52',
  flagCream: '#faf1de',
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
function addRibbon(positions, colors, samples, latA, latB, y, colorFor, filter) {
  const n = samples.length;
  const ax = typeof latA === 'function' ? latA : () => latA;
  const bx = typeof latB === 'function' ? latB : () => latB;
  for (let i = 0; i < n; i++) {
    if (filter && !filter(i)) continue;
    const j = (i + 1) % n;
    const a = samples[i];
    const b = samples[j];
    const aLatA = ax(i);
    const aLatB = bx(i);
    const bLatA = ax(j);
    const bLatB = bx(j);
    const A = new THREE.Vector3(a.x + a.nx * aLatA, y, a.z + a.nz * aLatA);
    const B = new THREE.Vector3(a.x + a.nx * aLatB, y, a.z + a.nz * aLatB);
    const C = new THREE.Vector3(b.x + b.nx * bLatB, y, b.z + b.nz * bLatB);
    const D = new THREE.Vector3(b.x + b.nx * bLatA, y, b.z + b.nz * bLatA);
    const color = colorFor(i);
    pushTri(positions, colors, A, B, C, color);
    pushTri(positions, colors, A, C, D, color);
  }
}

function buildBarriers(track) {
  const samples = track.samples;
  const n = samples.length;
  const ds = track.ds;
  const positions = [];
  const colors = [];
  const H = WALL_HEIGHT;
  const T = WALL_THICKNESS;
  const topPattern = ['cream', 'cream', 'cream', 'teal', 'cream', 'cream', 'coral', 'cream', 'cream', 'teal', 'cream', 'cream', 'cream', 'teal'];

  for (const side of [-1, 1]) {
    const inLat = side * WALL_OFFSET;
    const outLat = side * (WALL_OFFSET + T);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = samples[i];
      const b = samples[j];
      const P = (c, lat, y) => new THREE.Vector3(c.x + c.nx * lat, y, c.z + c.nz * lat);
      const aIn0 = P(a, inLat, 0), aIn1 = P(a, inLat, H);
      const bIn0 = P(b, inLat, 0), bIn1 = P(b, inLat, H);
      const aOut0 = P(a, outLat, 0), aOut1 = P(a, outLat, H);
      const bOut0 = P(b, outLat, 0), bOut1 = P(b, outLat, H);

      // Top face (decorative tile pattern along the track).
      const block = Math.floor((i * ds) / 2.4) % topPattern.length;
      const topCol = shade(COLORS[topPattern[block]], 0.97 + 0.05 * hash(i + block * 7 + (side + 1) * 13));
      pushTri(positions, colors, aIn1, aOut1, bOut1, topCol);
      pushTri(positions, colors, aIn1, bOut1, bIn1, topCol);

      // Inner face (facing the track).
      const innerCol = shade(COLORS.wallInner, 0.94 + 0.08 * hash(i + 17 + side * 5));
      pushTri(positions, colors, aIn0, aIn1, bIn1, innerCol);
      pushTri(positions, colors, aIn0, bIn1, bIn0, innerCol);

      // Outer face.
      const outerCol = shade(COLORS.wallOuter, 0.94 + 0.08 * hash(i + 41 + side * 9));
      pushTri(positions, colors, aOut0, aOut1, bOut1, outerCol);
      pushTri(positions, colors, aOut0, bOut1, bOut0, outerCol);
    }
  }
  const mesh = buildGeometry(positions, colors, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = 'barriers';
  return mesh;
}

function buildStartChecker(track) {
  const positions = [];
  const colors = [];
  const rows = 4;
  const cols = 10;
  const sStart = -1.6;
  const rowLen = 0.8;
  const latMin = -ROAD_HALF_WIDTH;
  const latMax = ROAD_HALF_WIDTH;
  const colW = (latMax - latMin) / cols;
  const P = (s, lat, y) => {
    const p = track.poseAt(s, lat);
    return new THREE.Vector3(p.x, y, p.z);
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const s0 = sStart + r * rowLen;
      const s1 = s0 + rowLen;
      const l0 = latMin + c * colW;
      const l1 = l0 + colW;
      const dark = (r + c) % 2 === 0;
      const col = shade(dark ? COLORS.checkerDark : COLORS.cream, 0.97 + 0.04 * hash(r * 17 + c));
      const y = CHECKER_Y + r * 0.0004;
      const A = P(s0, l0, y), B = P(s0, l1, y), C = P(s1, l1, y), D = P(s1, l0, y);
      pushTri(positions, colors, A, B, C, col);
      pushTri(positions, colors, A, C, D, col);
    }
  }
  const mesh = buildGeometry(positions, colors);
  mesh.receiveShadow = true;
  return mesh;
}

function buildStartGate(track) {
  const group = new THREE.Group();
  group.name = 'start-gate';
  const postLat = ROAD_HALF_WIDTH + 1.5;
  const poseL = track.poseAt(0, -postLat);
  const poseR = track.poseAt(0, postLat);
  const baseY = SAND_Y;
  const bands = [COLORS.postCoral, COLORS.postCream, COLORS.postCoral, COLORS.postCream];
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
      new THREE.MeshLambertMaterial({ color: COLORS.flagYellow, flatShading: true }),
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
  const colors = [];
  const flagColors = [COLORS.flagCoral, COLORS.flagCream, COLORS.flagTeal, COLORS.flagYellow, COLORS.flagCream];
  const flagCount = 17;
  for (let k = 0; k < flagCount; k++) {
    const t0 = (k + 0.2) / flagCount;
    const t1 = (k + 0.8) / flagCount;
    const tm = (t0 + t1) / 2;
    const a = ropePoint(t0);
    const b = ropePoint(t1);
    const m = ropePoint(tm);
    const apex = new THREE.Vector3(m.x, m.y - 0.42, m.z);
    const col = shade(flagColors[k % flagColors.length], 0.98 + 0.04 * hash(k * 3));
    pushTri(positions, colors, a, apex, b, col);
  }
  const flags = buildGeometry(positions, colors, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  flags.castShadow = true;
  group.add(flags);
  return group;
}

/** Build all static track meshes (asphalt, runoff, markings, start gate, barriers). */
export function buildTrackMeshes(track) {
  const group = new THREE.Group();
  group.name = 'track';
  const samples = track.samples;

  // Asphalt
  {
    const pos = [];
    const col = [];
    addRibbon(pos, col, samples, -ROAD_HALF_WIDTH, ROAD_HALF_WIDTH, ROAD_Y, (i) =>
      shade(COLORS.asphalt, 0.94 + 0.1 * hash(i)),
    );
    const road = buildGeometry(pos, col);
    road.receiveShadow = true;
    road.name = 'road';
    group.add(road);
  }

  // Sand runoff on both sides of the asphalt.
  {
    const pos = [];
    const col = [];
    for (const side of [-1, 1]) {
      const latA = side * ROAD_HALF_WIDTH;
      const latB = side * (ROAD_HALF_WIDTH + SHOULDER_WIDTH + 0.05);
      addRibbon(pos, col, samples, latA, latB, SAND_Y, (i) =>
        shade(i % 2 === 0 ? COLORS.sandA : COLORS.sandB, 0.95 + 0.07 * hash(i + side * 31)),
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
      addRibbon(pos, col, samples, latA, latB, MARK_Y, (i) =>
        shade(COLORS.edgeLine, 0.95 + 0.04 * hash(i + 7)),
      );
    }
    const edges = buildGeometry(pos, col);
    edges.name = 'edge-lines';
    group.add(edges);
  }

  // Dashed centre line, skipping the start/finish checker band.
  {
    const pos = [];
    const col = [];
    addRibbon(
      pos,
      col,
      samples,
      -0.09,
      0.09,
      MARK_Y,
      () => new THREE.Color(COLORS.edgeLine),
      (i) => {
        const s = i * track.ds;
        const nearStart = s < 2.2 || s > track.length - 2.2;
        return !nearStart && s % 7.5 < 2.4;
      },
    );
    const dashes = buildGeometry(pos, col);
    dashes.name = 'centre-dashes';
    group.add(dashes);
  }

  const checker = buildStartChecker(track);
  checker.name = 'start-checker';
  group.add(checker);

  group.add(buildStartGate(track));
  group.add(buildBarriers(track));
  return group;
}
