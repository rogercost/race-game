import * as THREE from 'three';

// ===========================================================================
// Pine Hollow — pine forest / lake circuit
// ===========================================================================
// Start/finish straight (145 m, heading east) -> sweeper 1 (left, R 44) ->
// short north straight -> flowing S-section (left 40° / right 40°, R 34) ->
// sweeper 2 (left, R 40) -> long 222 m lakeside straight along the north
// shore -> tight hairpin (left, R 22.5) -> infield link east -> right-hander
// (R 30) -> south run with a gentle left/right S -> final left-hander (R 28)
// back onto the main straight.
//
// Infield landmarks: Cedar Lake (with dock, rowboat, lily pads, reeds and a
// lakeside boardwalk), a log ranger cabin on the east shore, a sawmill with
// log piles + lumber stack, a lakeside campsite (tents + campfire) on the
// south-west shore and a timber lookout tower in the southern clearing.

const CONTROL_POINTS = [
  [-25.0, 114.0], // start/finish line, heading east along the main straight
  [-0.8, 114.0],
  [23.3, 114.0],
  [47.5, 114.0],
  [71.7, 114.0],
  [95.8, 114.0],
  [120.0, 114.0], // sweeper 1 (left 90°, R 44) begins
  [131.4, 112.5],
  [142.0, 108.1],
  [151.1, 101.1],
  [158.1, 92.0],
  [162.5, 81.4],
  [164.0, 70.0], // east straight, heading north
  [164.0, 47.5],
  [164.0, 25.0], // S-section: left 40° (R 34)
  [163.1, 17.2],
  [160.4, 9.7],
  [156.0, 3.1],
  [143.2, -12.2], // S-section diagonal
  [130.3, -27.5],
  [126.0, -34.1], // S-section: right 40° (R 34)
  [123.3, -41.5],
  [122.4, -49.4],
  [122.4, -84.4], // sweeper 2 (left 90°, R 40) begins
  [121.0, -94.7],
  [117.0, -104.4],
  [110.7, -112.6],
  [102.4, -119.0],
  [92.7, -123.0],
  [82.4, -124.4], // long lakeside straight, heading west
  [57.7, -124.4],
  [33.0, -124.4],
  [8.3, -124.4],
  [-16.4, -124.4],
  [-41.1, -124.4],
  [-65.8, -124.4],
  [-90.5, -124.4],
  [-115.2, -124.4],
  [-139.9, -124.4], // tight hairpin (left 180°, R 22.5)
  [-145.8, -123.6],
  [-151.2, -121.3],
  [-155.8, -117.8],
  [-159.4, -113.1],
  [-161.7, -107.7],
  [-162.4, -101.9],
  [-161.7, -96.0],
  [-159.4, -90.6],
  [-155.8, -85.9],
  [-151.2, -82.4],
  [-145.8, -80.1],
  [-139.9, -79.4], // hairpin exit, heading east
  [-119.9, -79.4],
  [-99.9, -79.4], // right-hander (90°, R 30) begins
  [-92.2, -78.3],
  [-84.9, -75.3],
  [-78.7, -70.6],
  [-74.0, -64.4],
  [-71.0, -57.1],
  [-69.9, -49.4], // infield south run
  [-69.9, -29.4],
  [-69.9, -9.4], // infield esses: left 25°
  [-69.1, -2.0],
  [-66.8, 5.0],
  [-56.2, 27.7],
  [-53.8, 34.7], // esses: right 25°
  [-53.0, 42.0],
  [-53.0, 64.0],
  [-53.0, 86.0], // final left-hander (90°, R 28) back to the start straight
  [-52.0, 93.2],
  [-49.2, 100.0],
  [-44.8, 105.8],
  [-39.0, 110.2],
  [-32.2, 113.0],
];

// ---------------------------------------------------------------------------
// Theme palette
// ---------------------------------------------------------------------------

const PALETTE = {
  sky: '#b7dbcd',
  fog: { color: '#b1d6c8', near: 255, far: 740 },
  hemi: { sky: '#e4f1e2', ground: '#5d6b4c', intensity: 1.32 },
  sun: { color: '#ffe8c2', intensity: 2.6 },
  offroadLabel: 'PINE NEEDLES',
  track: {
    asphalt: '#3c4644',
    runoffA: '#8b6b48',
    runoffB: '#7e6041',
    edgeLine: '#f2e6c8',
    cream: '#f3e7cb',
    wallPattern: [
      '#6b4a2f', '#6b4a2f', '#f3e7cb', '#2f5d46', '#6b4a2f', '#f3e7cb', '#7d5636',
      '#f3e7cb', '#2f5d46', '#6b4a2f', '#6b4a2f', '#3d7354', '#f3e7cb', '#6b4a2f',
    ],
    wallInner: '#6a4c33',
    wallOuter: '#4a3625',
    checkerDark: '#232d28',
    postA: '#2f6b4f',
    postB: '#f3e7cb',
    finial: '#d9a441',
    flagColors: ['#2f6b4f', '#f3e7cb', '#c8643c', '#d9a441', '#6b4a2f'],
  },
  minimap: {
    bg: 'rgba(206, 228, 214, 0.88)',
    land: '#5d8a5f',
    shoulder: '#8b6b48',
    road: '#3c4644',
    start: '#f3e7cb',
  },
};

// ---------------------------------------------------------------------------
// Small geometry helpers (pure THREE, safe to import in Node)
// ---------------------------------------------------------------------------

const D2R = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);

/** Compose a transform matrix. */
function M(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
}

/** Merge coloured primitive parts into one non-indexed vertex-coloured geometry. */
function mergeParts(parts) {
  const pos = [];
  const nor = [];
  const col = [];
  const c = new THREE.Color();
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone();
    if (part.matrix) g.applyMatrix4(part.matrix);
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position;
    const n = g.attributes.normal;
    c.set(part.color ?? '#ffffff');
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(c.r, c.g, c.b);
    }
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

function P(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return { geo, color, matrix: M(x, y, z, rx, ry, rz, sx, sy, sz) };
}

/** Rectangular strut between two world/local points. */
function strutPart(ax, ay, az, bx, by, bz, thick, color, depth = thick) {
  const a = new THREE.Vector3(ax, ay, az);
  const b = new THREE.Vector3(bx, by, bz);
  const dir = b.clone().sub(a);
  const len = dir.length() || 0.001;
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid = a.add(b).multiplyScalar(0.5);
  return {
    geo: new THREE.BoxGeometry(thick, len, depth),
    color,
    matrix: new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)),
  };
}

/** Round log / pole between two points. */
function logPart(ax, ay, az, bx, by, bz, r, color, seg = 6) {
  const a = new THREE.Vector3(ax, ay, az);
  const b = new THREE.Vector3(bx, by, bz);
  const dir = b.clone().sub(a);
  const len = dir.length() || 0.001;
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const mid = a.add(b).multiplyScalar(0.5);
  return {
    geo: new THREE.CylinderGeometry(r, r, len, seg),
    color,
    matrix: new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)),
  };
}

/** Join triangles into a vertex-coloured mesh (double-sided, receives shadow). */
function finishColored(pos, col, opts = {}) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = opts.cast ?? false;
  mesh.receiveShadow = opts.receive ?? true;
  return mesh;
}

function pushTri(pos, col, a, b, c, color) {
  pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let k = 0; k < 3; k++) col.push(color.r, color.g, color.b);
}

/** Deterministic per-position jitter so shared vertices of non-indexed solids stay welded. */
function jitterGeo(geo, amount, seed) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed * 3.17) * 43758.5453;
    const f = 1 + amount * ((h - Math.floor(h)) * 2 - 1);
    p.setXYZ(i, x * f, y * f, z * f);
  }
  geo.computeVertexNormals();
  return geo;
}

function makeInstanced(geo, material, items, opts = {}) {
  const { castShadow = true, receiveShadow = true } = opts;
  const mesh = new THREE.InstancedMesh(geo, material, items.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  items.forEach((it, i) => {
    e.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0);
    q.setFromEuler(e);
    p.set(it.x, it.y ?? 0, it.z);
    s.set(it.sx ?? it.s ?? 1, it.sy ?? it.s ?? 1, it.sz ?? it.s ?? 1);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
    c.set(it.color ?? '#ffffff');
    mesh.setColorAt(i, c);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function inZones(x, z, zones, extra = 0) {
  for (const zn of zones) {
    if (Math.hypot(x - zn.x, z - zn.z) < zn.r + extra) return true;
  }
  return false;
}

/** Sample points along trail polylines into circular avoid zones. */
function trailZones(trails, r) {
  const zones = [];
  for (const trail of trails) {
    for (let i = 0; i < trail.length - 1; i++) {
      const [ax, az] = trail[i];
      const [bx, bz] = trail[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const n = Math.max(1, Math.ceil(len / 3));
      for (let k = 0; k <= n; k++) {
        zones.push({ x: ax + ((bx - ax) * k) / n, z: az + ((bz - az) * k) / n, r });
      }
    }
  }
  return zones;
}

// ---------------------------------------------------------------------------
// Instanced vegetation / prop geometries
// ---------------------------------------------------------------------------

function buildTallPineGeo() {
  const parts = [
    P(new THREE.CylinderGeometry(0.17, 0.32, 3.0, 6), '#6a4a33', 0, 1.5, 0),
  ];
  const layers = [
    { r: 2.55, h: 4.1, base: 2.0, color: '#2e5f41' },
    { r: 2.05, h: 3.7, base: 4.1, color: '#366b48' },
    { r: 1.5, h: 3.3, base: 6.3, color: '#2b5940' },
    { r: 0.88, h: 2.9, base: 7.9, color: '#3f7750' },
  ];
  layers.forEach((l, k) => {
    parts.push(P(new THREE.ConeGeometry(l.r, l.h, 7), l.color, 0, l.base + l.h / 2, 0, 0, k * 0.45, 0));
  });
  return mergeParts(parts);
}

function buildSpruceGeo() {
  const parts = [
    P(new THREE.CylinderGeometry(0.12, 0.23, 2.0, 6), '#5b4331', 0, 1.0, 0),
  ];
  const layers = [
    { r: 1.8, h: 3.0, base: 1.2, color: '#28523d' },
    { r: 1.42, h: 2.8, base: 2.8, color: '#2f5f46' },
    { r: 1.02, h: 2.6, base: 4.3, color: '#28523d' },
    { r: 0.6, h: 2.3, base: 5.6, color: '#346a4d' },
  ];
  layers.forEach((l, k) => {
    parts.push(P(new THREE.ConeGeometry(l.r, l.h, 6), l.color, 0, l.base + l.h / 2, 0, 0, k * 0.6, 0));
  });
  return mergeParts(parts);
}

function buildAspenGeo() {
  const parts = [
    P(new THREE.CylinderGeometry(0.1, 0.17, 3.8, 6), '#d8d0ba', 0, 1.9, 0),
    P(new THREE.IcosahedronGeometry(1.75, 0), '#7aa24d', 0, 4.8, 0, 0, 0.3, 0, 1.0, 0.86, 1.0),
    P(new THREE.IcosahedronGeometry(1.3, 0), '#8bb159', 0.95, 4.2, 0.55, 0.4, 0, 0.2),
    P(new THREE.IcosahedronGeometry(1.22, 0), '#6b9447', -0.85, 4.4, -0.5, 0, 0.7, 0.3),
    P(new THREE.IcosahedronGeometry(1.05, 0), '#94b862', 0.1, 5.85, -0.3, 0.3, 0.2, 0.4),
  ];
  return mergeParts(parts);
}

function buildFernGeo() {
  const pos = [];
  const fronds = 7;
  for (let k = 0; k < fronds; k++) {
    const a = (k / fronds) * Math.PI * 2 + 0.2;
    const len = 0.95 + 0.3 * (((k * 37) % 5) / 5);
    const dx = Math.cos(a), dz = Math.sin(a);
    const px = -dz, pz = dx;
    const w = 0.21;
    const tip = [dx * len, 0.06, dz * len];
    const left = [dx * len * 0.5 + px * w, 0.4, dz * len * 0.5 + pz * w];
    const right = [dx * len * 0.5 - px * w, 0.4, dz * len * 0.5 - pz * w];
    const base = [dx * 0.04, 0.05, dz * 0.04];
    pos.push(...base, ...left, ...tip, ...base, ...tip, ...right);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildTuftGeo() {
  const pos = [];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.35 * ((k * 13) % 3);
    const dx = Math.cos(a), dz = Math.sin(a);
    const px = -dz, pz = dx;
    const h = 0.55 + 0.25 * (((k * 7) % 4) / 4);
    const sp = 0.14;
    const lean = 0.2 + 0.07 * k;
    pos.push(
      dx * sp - px * 0.07, 0, dz * sp - pz * 0.07,
      dx * sp + px * 0.07, 0, dz * sp + pz * 0.07,
      dx * lean, h, dz * lean,
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildStumpGeo() {
  return mergeParts([
    P(new THREE.CylinderGeometry(0.46, 0.62, 0.64, 7), '#7a5a3f', 0, 0.32, 0),
    P(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 7), '#d2b07d', 0, 0.66, 0),
  ]);
}

function buildReedGeo() {
  return mergeParts([
    P(new THREE.ConeGeometry(0.055, 1.4, 4), '#5d8a49', 0, 0.7, 0),
    P(new THREE.CylinderGeometry(0.062, 0.062, 0.34, 5), '#6b4a2e', 0, 1.38, 0),
  ]);
}

function buildLilyGeo() {
  const geo = new THREE.CircleGeometry(0.62, 8, 0.28, Math.PI * 2 - 0.56);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// ---------------------------------------------------------------------------
// Landmark builders
// ---------------------------------------------------------------------------

/** Boardwalk planks, posts and lakeside rail merged into one mesh. */
function buildBoardwalkParts(lake, R, a0, a1, plankTones) {
  const parts = [];
  const count = 66;
  const step = (a1 - a0) / count;
  const arcLen = R * step;
  for (let i = 0; i < count; i++) {
    const a = a0 + step * (i + 0.5);
    const px = lake.x + Math.cos(a) * R;
    const pz = lake.z + Math.sin(a) * R;
    parts.push(P(
      new THREE.BoxGeometry(2.85, 0.14, arcLen * 0.9),
      plankTones[i % plankTones.length],
      px, 0.2 + (i % 2) * 0.008, pz, 0, -a, 0,
    ));
  }
  const postEvery = 6;
  const railPts = [];
  for (let i = 0; i <= count; i += postEvery) {
    const a = a0 + step * i;
    for (const off of [-1.28, 1.28]) {
      const rr = R + off;
      parts.push(P(
        new THREE.BoxGeometry(0.18, 1.3, 0.18),
        '#5d4129',
        lake.x + Math.cos(a) * rr, 0.5, lake.z + Math.sin(a) * rr,
      ));
    }
    const rr = R - 1.28;
    railPts.push({ x: lake.x + Math.cos(a) * rr, z: lake.z + Math.sin(a) * rr });
  }
  for (let i = 0; i < railPts.length - 1; i++) {
    const p0 = railPts[i], p1 = railPts[i + 1];
    parts.push(strutPart(p0.x, 0.9, p0.z, p1.x, 0.9, p1.z, 0.09, '#6f4f32', 0.1));
    parts.push(strutPart(p0.x, 1.08, p0.z, p1.x, 1.08, p1.z, 0.12, '#7d5a3a', 0.13));
  }
  return parts;
}

/** Lakeside dock: plank walk, T-platform, stringers, posts and lantern arm. */
function buildDockParts(dockZ, plankTones) {
  const parts = [];
  const step = 0.62;
  for (let x = 7.35, i = 0; x < 20.6; x += step, i++) {
    parts.push(P(new THREE.BoxGeometry(0.54, 0.14, 2.55), plankTones[(i + 2) % plankTones.length], x, 0.18, dockZ));
  }
  for (let i = 0; i < 5; i++) {
    parts.push(P(new THREE.BoxGeometry(0.58, 0.14, 4.5), plankTones[(i + 1) % plankTones.length], 4.78 + i * 0.6, 0.185, dockZ));
  }
  parts.push(P(new THREE.BoxGeometry(15.7, 0.22, 0.22), '#5b3f28', 12.45, 0.02, dockZ - 1.02));
  parts.push(P(new THREE.BoxGeometry(15.7, 0.22, 0.22), '#5b3f28', 12.45, 0.02, dockZ + 1.02));
  for (const pz of [dockZ - 1.18, dockZ + 1.18]) {
    for (const px of [20.45, 16.3, 12.1, 7.9]) {
      parts.push(P(new THREE.BoxGeometry(0.2, 1.85, 0.2), '#6b4c31', px, 0.22, pz));
    }
  }
  for (const [px, pz] of [[4.68, dockZ - 2.05], [4.68, dockZ + 2.05], [6.92, dockZ - 2.05], [6.92, dockZ + 2.05]]) {
    parts.push(P(new THREE.BoxGeometry(0.22, 1.95, 0.22), '#6b4c31', px, 0.22, pz));
  }
  // Lantern post at the shore end of the dock.
  parts.push(P(new THREE.BoxGeometry(0.16, 2.55, 0.16), '#5b3f28', 20.45, 1.25, dockZ + 1.5));
  parts.push(P(new THREE.BoxGeometry(0.5, 0.12, 0.12), '#5b3f28', 20.2, 2.45, dockZ + 1.5));
  return parts;
}

/** Small wooden rowboat (merged into a single mesh). */
function buildRowboatMesh(material) {
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.9, 0.36);
  hullShape.quadraticCurveTo(-1.1, 0.8, 0.25, 0.74);
  hullShape.quadraticCurveTo(1.4, 0.64, 2.05, 0);
  hullShape.quadraticCurveTo(1.4, -0.64, 0.25, -0.74);
  hullShape.quadraticCurveTo(-1.1, -0.8, -1.9, -0.36);
  hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.52, bevelEnabled: false, curveSegments: 4 });
  const floorGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.06, bevelEnabled: false, curveSegments: 4 });
  const parts = [
    { geo: hullGeo, color: '#8a5a36', matrix: M(0, 0, 0, -Math.PI / 2, 0, 0) },
    { geo: floorGeo, color: '#c89d63', matrix: M(0, 0.4, 0, -Math.PI / 2, 0, 0, 0.74, 0.72, 1) },
    P(new THREE.BoxGeometry(0.34, 0.09, 1.16), '#d7b47c', -0.55, 0.49, 0),
    P(new THREE.BoxGeometry(0.34, 0.09, 1.1), '#d7b47c', 0.5, 0.49, 0),
    P(new THREE.BoxGeometry(0.52, 0.08, 0.62), '#b98a56', 1.32, 0.47, 0),
    logPart(-0.95, 0.6, -0.32, 1.1, 0.6, -0.22, 0.035, '#caa774', 5),
    P(new THREE.BoxGeometry(0.62, 0.04, 0.2), '#d6b47e', 1.12, 0.6, -0.22, 0, 0.1, 0),
    logPart(-0.95, 0.6, 0.32, 1.1, 0.6, 0.22, 0.035, '#caa774', 5),
    P(new THREE.BoxGeometry(0.62, 0.04, 0.2), '#d6b47e', 1.12, 0.6, 0.22, 0, -0.1, 0),
    P(new THREE.CylinderGeometry(0.06, 0.08, 0.4, 6), '#6b4c31', 1.78, 0.55, 0),
  ];
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A-frame canvas tent merged into one mesh; door faces local +Z. */
function buildTentMesh(canvas, door, stripe, w, h, len, material) {
  const tri = new THREE.Shape();
  tri.moveTo(-w / 2, 0);
  tri.lineTo(w / 2, 0);
  tri.lineTo(0, h);
  tri.closePath();
  const prism = new THREE.ExtrudeGeometry(tri, { depth: len, bevelEnabled: false });
  prism.translate(0, 0, -len / 2);
  const doorShape = new THREE.Shape();
  doorShape.moveTo(-w * 0.19, 0.02);
  doorShape.lineTo(w * 0.19, 0.02);
  doorShape.lineTo(0, h * 0.62);
  doorShape.closePath();
  const doorGeo = new THREE.ExtrudeGeometry(doorShape, { depth: 0.05, bevelEnabled: false });
  doorGeo.translate(0, 0, len / 2 - 0.01);
  const parts = [
    { geo: prism, color: canvas },
    { geo: doorGeo, color: door },
    // Contrasting ridge strip so the A-frame reads from above.
    P(new THREE.BoxGeometry(0.18, 0.09, len + 0.06), stripe, 0, h + 0.02, 0),
    logPart(0, h + 0.03, -len / 2 - 0.25, 0, h + 0.03, len / 2 + 0.25, 0.05, '#7a5a3c', 5),
    strutPart(0, h * 0.96, len / 2 + 0.25, 0, 0.04, len / 2 + 1.5, 0.04, '#dccba6'),
    strutPart(0, h * 0.96, -len / 2 - 0.25, 0, 0.04, -len / 2 - 1.3, 0.04, '#dccba6'),
  ];
  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Cabin extras (corner logs, porch, stone chimney, firewood) in local space. */
function buildCabinParts() {
  const parts = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push(P(new THREE.CylinderGeometry(0.22, 0.24, 4.0, 7), '#70492b', sx * 4.12, 2.0, sz * 2.92));
  }
  parts.push(P(new THREE.BoxGeometry(7.6, 0.3, 2.5), '#9b6c43', 0, 0.15, 4.25));
  parts.push(P(new THREE.BoxGeometry(2.0, 0.18, 0.75), '#8f7c62', -1.8, 0.09, 5.75));
  for (const px of [-3.55, -1.35, 1.35, 3.55]) {
    parts.push(P(new THREE.BoxGeometry(0.2, 2.75, 0.2), '#7a5232', px, 1.675, 5.25));
  }
  parts.push(P(new THREE.BoxGeometry(7.9, 0.16, 2.9), '#3e5c46', 0, 3.2, 4.25, 0.17, 0, 0));
  // Exterior stone chimney on the west gable.
  parts.push(P(new THREE.BoxGeometry(1.15, 5.8, 1.3), '#8d8c80', -4.62, 2.9, -0.9));
  parts.push(P(new THREE.BoxGeometry(1.32, 0.26, 1.47), '#7c7b70', -4.62, 3.2, -0.9));
  parts.push(P(new THREE.BoxGeometry(1.36, 0.24, 1.52), '#6f6e65', -4.62, 5.86, -0.9));
  // Doormat + firewood on the porch.
  parts.push(P(new THREE.BoxGeometry(1.15, 0.04, 0.62), '#c8643c', -1.8, 0.33, 3.25));
  const logCols = ['#c08e58', '#a87a4a', '#b8864f'];
  [-0.34, 0, 0.34].forEach((lx, i) => {
    parts.push(logPart(2.45 + lx, 0.46, 3.6, 2.45 + lx, 0.46, 4.7, 0.14, logCols[i], 5));
  });
  [-0.17, 0.17].forEach((lx, i) => {
    parts.push(logPart(2.45 + lx, 0.71, 3.65, 2.45 + lx, 0.71, 4.65, 0.14, logCols[(i + 1) % 3], 5));
  });
  return parts;
}

/** Sawmill extras (corner beams + side lean-to canopy) in local space. */
function buildSawmillParts() {
  const parts = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push(P(new THREE.BoxGeometry(0.28, 4.5, 0.28), '#5f3f27', sx * 5.3, 2.25, sz * 3.36));
  }
  // Lean-to on the west gable side.
  parts.push(P(new THREE.BoxGeometry(3.3, 0.15, 5.8), '#4d3423', -6.85, 3.25, 0, 0, 0, 0.3));
  for (const sz of [-2.55, 2.55]) {
    parts.push(P(new THREE.BoxGeometry(0.2, 2.75, 0.2), '#6a482c', -8.15, 1.375, sz));
  }
  // Stacked rough planks under the canopy.
  for (let i = 0; i < 4; i++) {
    parts.push(P(new THREE.BoxGeometry(0.42, 0.16, 4.2), i % 2 ? '#c9a06a' : '#d6b17d', -6.2 - i * 0.46, 0.1 + (i % 2) * 0.02, 0));
  }
  return parts;
}

/** Lookout tower (legs, bracing, deck, cabin, roof, ladder) merged. */
function buildTowerParts() {
  const parts = [];
  const legB = 1.8;
  const legT = 1.05;
  const deckY = 8.1;
  const legAt = (y) => legB + (legT - legB) * (y / 8.0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push(strutPart(sx * legB, 0.12, sz * legB, sx * legT, 8.0, sz * legT, 0.3, '#7a5331'));
    parts.push(P(new THREE.BoxGeometry(0.64, 0.3, 0.64), '#8b897d', sx * legB, 0.15, sz * legB));
  }
  for (const gy of [2.4, 4.5, 6.6]) {
    const o = legAt(gy);
    parts.push(strutPart(-o, gy, -o, o, gy, -o, 0.15, '#68482b'));
    parts.push(strutPart(-o, gy, o, o, gy, o, 0.15, '#68482b'));
    parts.push(strutPart(-o, gy, -o, -o, gy, o, 0.15, '#68482b'));
    parts.push(strutPart(o, gy, -o, o, gy, o, 0.15, '#68482b'));
  }
  const levels = [[0.3, 2.4, 1], [2.4, 4.5, -1], [4.5, 6.6, 1], [6.6, 7.95, -1]];
  for (const [y0, y1, dir] of levels) {
    const o0 = legAt(y0), o1 = legAt(y1);
    parts.push(strutPart(-o0 * dir, y0, -o0, o1 * dir, y1, -o1, 0.1, '#5c3f26'));
    parts.push(strutPart(-o0 * dir, y0, o0, o1 * dir, y1, o1, 0.1, '#5c3f26'));
    parts.push(strutPart(-o0, y0, -o0 * dir, -o1, y1, o1 * dir, 0.1, '#5c3f26'));
    parts.push(strutPart(o0, y0, -o0 * dir, o1, y1, o1 * dir, 0.1, '#5c3f26'));
  }
  // Platform deck + railing.
  parts.push(P(new THREE.BoxGeometry(4.8, 0.32, 4.8), '#8b5f38', 0, deckY + 0.16, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push(P(new THREE.BoxGeometry(0.16, 1.1, 0.16), '#6a482b', sx * 2.22, deckY + 0.32 + 0.55, sz * 2.22));
  }
  const ry = deckY + 0.32 + 1.08;
  parts.push(strutPart(-2.22, ry, -2.22, 2.22, ry, -2.22, 0.13, '#7a5533'));
  parts.push(strutPart(-2.22, ry, 2.22, 2.22, ry, 2.22, 0.13, '#7a5533'));
  parts.push(strutPart(-2.22, ry, -2.22, -2.22, ry, 2.22, 0.13, '#7a5533'));
  parts.push(strutPart(2.22, ry, -2.22, 2.22, ry, 2.22, 0.13, '#7a5533'));
  // Cabin on top.
  const cabBase = deckY + 0.32;
  parts.push(P(new THREE.BoxGeometry(3.0, 2.3, 3.0), '#8a5c37', 0, cabBase + 1.15, 0));
  parts.push(P(new THREE.BoxGeometry(3.24, 0.2, 3.24), '#6f4a2c', 0, cabBase + 2.3, 0));
  parts.push(P(new THREE.BoxGeometry(1.15, 0.72, 0.1), '#ffd98a', 0, cabBase + 1.42, 1.52));
  parts.push(P(new THREE.BoxGeometry(1.15, 0.72, 0.1), '#ffd98a', 0, cabBase + 1.42, -1.52));
  parts.push(P(new THREE.BoxGeometry(0.1, 0.72, 1.15), '#ffd98a', 1.52, cabBase + 1.42, 0));
  parts.push(P(new THREE.BoxGeometry(0.1, 1.65, 0.82), '#3f2c1d', -1.53, cabBase + 0.85, 0.35));
  parts.push(P(new THREE.ConeGeometry(2.72, 1.85, 4), '#b4543a', 0, cabBase + 2.3 + 0.92, 0, 0, Math.PI / 4, 0));
  // Finial mast.
  parts.push(strutPart(0, cabBase + 4.1, 0, 0, cabBase + 5.45, 0, 0.09, '#5b4129'));
  // Ladder on the east face.
  const lx0 = 2.35, ly0 = 0.05, lx1 = 1.35, ly1 = deckY + 0.4;
  for (const lz of [-0.36, 0.36]) {
    parts.push(strutPart(lx0, ly0, lz, lx1, ly1, lz, 0.1, '#a07c52'));
  }
  for (let k = 0; k < 8; k++) {
    const t = 0.08 + (k / 7) * 0.86;
    parts.push(strutPart(lx0 + (lx1 - lx0) * t, ly0 + (ly1 - ly0) * t, -0.36, lx0 + (lx1 - lx0) * t, ly0 + (ly1 - ly0) * t, 0.36, 0.08, '#93714a'));
  }
  return parts;
}

// ===========================================================================
// World builder
// ===========================================================================

function buildPineWorld(track, kit) {
  const rand = kit.rand;
  const H = kit.hash;
  const MIN = kit.MIN_FROM_TRACK;
  const group = kit.group;
  const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const coverMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
  const doubleMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true, side: THREE.DoubleSide });

  // --- Key sites -----------------------------------------------------------
  const LAKE = { x: -10, z: -72, base: 24 };
  const CABIN = { x: 36, z: -62 };
  const SAWMILL = { x: 46, z: -20 };
  const CAMP = { x: -42, z: -48 };
  const TOWER = { x: 14, z: 34 };
  const DOCK = { z: -70 };
  const BOARDWALK = { r: 32.4, a0: -131 * D2R, a1: -49 * D2R };

  // --- Landmass + outer water ---------------------------------------------
  const land = kit.createLandmass(track, {
    margin: 29,
    marginWaves: 3.2,
    topColor: '#4d7a4a',
    capBand: '#9a7a52',
    rockBand: '#6e7f6b',
    rockDark: '#59695a',
    cliffDrop: -4.6,
    capHeight: -1.4,
    cliffOut: 1.6,
    seed: 9127,
  });
  group.add(land.group);
  const coast = land.coast;
  kit.setCoast(coast);

  const water = kit.createWaterPlane({
    size: 900,
    segments: 36,
    colorA: '#3a8a8c',
    colorB: '#2a6f78',
    y: -3.2,
    amplitude: 0.9,
    animated: true,
  });
  water.mesh.name = 'pine-water';
  group.add(water.mesh);

  const cx = track.bounds.centerX;
  const cz = track.bounds.centerZ;
  const lakeR = (a) => LAKE.base * (1 + 0.055 * Math.sin(3 * a + 0.6) + 0.035 * Math.sin(5 * a + 2.1) + 0.018 * Math.sin(7 * a + 4.0));
  const lakePoint = (a, off = 0) => {
    const r = lakeR(a) + off;
    return { x: LAKE.x + Math.cos(a) * r, z: LAKE.z + Math.sin(a) * r };
  };
  const fromLakeCenter = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z);
  const lakeEdgeDist = (x, z) => fromLakeCenter(x, z) - lakeR(Math.atan2(z - LAKE.z, x - LAKE.x));

  // --- Offshore islets (small pine-topped rocks in the outer water) --------
  const islets = [];
  {
    const angles = [0.42, 1.18, 1.95, 2.72, 3.48, 4.25, 5.02, 5.78];
    for (const ang of angles) {
      const dx = Math.sin(ang), dz = Math.cos(ang);
      let maxProj = 0;
      for (const c of coast) {
        const proj = (c.x - cx) * dx + (c.z - cz) * dz;
        if (proj > maxProj) maxProj = proj;
      }
      const dist = maxProj + 13 + rand() * 15;
      const sx = 2.6 + rand() * 2.3;
      const sz = 2.4 + rand() * 2.1;
      const sy = 2.1 + rand() * 1.0;
      islets.push({
        x: cx + dx * dist,
        z: cz + dz * dist,
        sx, sy, sz,
        ry: rand() * 6.283,
        topY: -1.85 + sy * 0.82,
        spin: rand() * 6.283,
      });
    }
  }

  // --- Paths connecting the landmarks --------------------------------------
  const trailDock = [20.9, -67.3];
  const trailA = [
    trailDock,
    [25.0, -66.2],
    [28.7, -63.8],
    [34.2, -55.2],
    [38.0, -49.0],
    [40.8, -39.5],
    [41.0, -29.0],
    [42.2, -18.2],
  ];
  const trailB = [trailDock];
  for (let k = 0; k <= 8; k++) {
    const a = (12 + k * 14.25) * D2R;
    trailB.push([LAKE.x + Math.cos(a) * 33.4, LAKE.z + Math.sin(a) * 33.4]);
  }
  trailB.push([-35.5, -44.2], [-38.8, -46.2]);
  const trailC = [
    [40.6, -11.6],
    [39.0, -3.5],
    [33.0, 7.5],
    [24.0, 19.5],
    [17.2, 28.0],
    [16.0, 30.6],
  ];
  const trails = [trailA, trailB, trailC];

  // --- Avoid zones for scenery scatter ------------------------------------
  const propZones = [
    { x: 38.2, z: -20.5, r: 3.7 },  // saw table
    { x: 46.0, z: -30.5, r: 4.1 },  // lumber + sawdust
    { x: 54.6, z: -13.2, r: 3.7 },  // log pile 1
    { x: 36.6, z: -11.8, r: 3.7 },  // log pile 2
  ];
  const boardwalkZones = [];
  for (let k = 0; k <= 16; k++) {
    const a = kit.lerp(BOARDWALK.a0, BOARDWALK.a1, k / 16);
    boardwalkZones.push({ x: LAKE.x + Math.cos(a) * BOARDWALK.r, z: LAKE.z + Math.sin(a) * BOARDWALK.r, r: 2.5 });
  }
  const dockZones = [
    { x: 5.6, z: DOCK.z, r: 4.3 },
    { x: 12.5, z: DOCK.z, r: 4.1 },
    { x: 19.0, z: DOCK.z + 0.4, r: 4.2 },
  ];
  const boatZone = [{ x: 8.6, z: -66.4, r: 3.3 }];
  const trailClear = trailZones(trails, 2.0);
  const treeZones = [
    { x: LAKE.x, z: LAKE.z, r: 38 },
    { x: CABIN.x, z: CABIN.z, r: 13.0 },
    { x: SAWMILL.x, z: SAWMILL.z, r: 17.0 },
    { x: CAMP.x, z: CAMP.z, r: 11.5 },
    { x: TOWER.x, z: TOWER.z, r: 9.0 },
    ...propZones, ...dockZones, ...boatZone, ...trailClear,
  ];
  const groundZones = [
    { x: CABIN.x, z: CABIN.z, r: 7.2 },
    { x: SAWMILL.x, z: SAWMILL.z, r: 8.8 },
    { x: CAMP.x, z: CAMP.z, r: 10.0 },
    { x: TOWER.x, z: TOWER.z, r: 4.6 },
    ...propZones, ...dockZones, ...boatZone, ...boardwalkZones, ...trailClear,
  ];

  // --- Ground detail: moss patches, dirt clearings, trails -----------------
  const pushBlob = (pos, col, cx0, cz0, rx, rz, y, hex, seed, segs = 10) => {
    const pts = [];
    for (let k = 0; k < segs; k++) {
      const a = (k / segs) * Math.PI * 2;
      const f = 0.86 + 0.22 * H(seed + k * 7.3);
      pts.push(new THREE.Vector3(cx0 + Math.cos(a) * rx * f, y, cz0 + Math.sin(a) * rz * f));
    }
    const c = new THREE.Color(hex);
    const ctr = new THREE.Vector3(cx0, y, cz0);
    for (let k = 0; k < segs; k++) {
      const j = (k + 1) % segs;
      const tone = c.clone().multiplyScalar(0.92 + 0.15 * H(seed * 1.7 + k * 3.1));
      pushTri(pos, col, ctr, pts[j], pts[k], tone);
    }
  };
  const pushTrail = (pos, col, pts, width, y, baseHex, seedBase) => {
    const base = new THREE.Color(baseHex);
    const left = [], right = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      let dx = next[0] - prev[0], dz = next[1] - prev[1];
      const l = Math.hypot(dx, dz) || 1;
      dx /= l; dz /= l;
      const nx = -dz * width * 0.5, nz = dx * width * 0.5;
      left.push(new THREE.Vector3(pts[i][0] + nx, y, pts[i][1] + nz));
      right.push(new THREE.Vector3(pts[i][0] - nx, y, pts[i][1] - nz));
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const c = base.clone().multiplyScalar(0.9 + 0.18 * H(seedBase + i * 3.7));
      pushTri(pos, col, left[i], right[i], right[i + 1], c);
      pushTri(pos, col, left[i], right[i + 1], left[i + 1], c);
    }
  };

  // Moss / grass tone patches.
  {
    const pos = [], col = [];
    const tones = ['#59874e', '#4f7d49', '#648f54', '#487446', '#6d9859', '#557f4b'];
    const { placePoint } = kit.placement(coast, groundZones);
    let n = 0;
    for (let i = 0; i < 140 && n < 54; i++) {
      const p = placePoint(MIN + 6.6, 3.0, 2.6, 1.0, 30);
      if (!p) continue;
      if (lakeEdgeDist(p.x, p.z) < 5.2) continue;
      if (inZones(p.x, p.z, treeZones, 0)) continue;
      const r = 2.2 + rand() * 2.4;
      pushBlob(pos, col, p.x, p.z, r, r * (0.7 + rand() * 0.5), 0.012, tones[n % tones.length], 300 + n * 5.3, 9);
      n++;
    }
    const moss = finishColored(pos, col, { doubleSide: true });
    moss.name = 'moss-patches';
    group.add(moss);
  }

  // Dirt clearings + trails.
  {
    const pos = [], col = [];
    // Cabins, sawmill, campsite and lookout clearings.
    pushBlob(pos, col, CABIN.x, CABIN.z, 10.6, 9.6, 0.018, '#8a6a46', 41, 12);
    pushBlob(pos, col, CABIN.x + 0.3, CABIN.z + 0.4, 6.0, 5.4, 0.022, '#9d7c54', 42, 10);
    pushBlob(pos, col, SAWMILL.x, SAWMILL.z, 13.4, 12.4, 0.018, '#86653f', 43, 12);
    pushBlob(pos, col, SAWMILL.x - 0.6, SAWMILL.z - 1.0, 8.8, 8.0, 0.022, '#a68a5f', 44, 10);
    pushBlob(pos, col, CAMP.x, CAMP.z, 8.4, 7.6, 0.018, '#7e6244', 45, 11);
    pushBlob(pos, col, CAMP.x, CAMP.z, 4.0, 3.6, 0.022, '#927455', 46, 9);
    pushBlob(pos, col, TOWER.x, TOWER.z, 5.2, 5.2, 0.018, '#7c6446', 47, 10);
    // Connecting trails.
    pushTrail(pos, col, trailA, 1.9, 0.028, '#9b7b52', 51);
    pushTrail(pos, col, trailB, 1.8, 0.028, '#96774f', 57);
    pushTrail(pos, col, trailC, 1.8, 0.028, '#9b7b52', 63);
    const dirt = finishColored(pos, col, { doubleSide: true });
    dirt.name = 'clearings-trails';
    group.add(dirt);
  }

  // --- Cedar Lake ----------------------------------------------------------
  const LAKE_SEGS = 26;
  const lakeGroup = new THREE.Group();
  lakeGroup.name = 'cedar-lake';
  {
    const buildRing = (offIn, offOut, y, tones, seed, cast = false) => {
      const pos = [], col = [];
      for (let k = 0; k < LAKE_SEGS; k++) {
        const a0 = (k / LAKE_SEGS) * Math.PI * 2;
        const a1 = ((k + 1) / LAKE_SEGS) * Math.PI * 2;
        const A0 = lakePoint(a0, offIn), B0 = lakePoint(a0, offOut);
        const C0 = lakePoint(a1, offOut), D0 = lakePoint(a1, offIn);
        const A = new THREE.Vector3(A0.x, y, A0.z), B = new THREE.Vector3(B0.x, y, B0.z);
        const C = new THREE.Vector3(C0.x, y, C0.z), D = new THREE.Vector3(D0.x, y, D0.z);
        const c1 = new THREE.Color(tones[k % tones.length]).multiplyScalar(0.93 + 0.14 * H(seed + k * 3.3));
        const c2 = new THREE.Color(tones[(k + 1) % tones.length]).multiplyScalar(0.93 + 0.14 * H(seed + k * 5.1));
        pushTri(pos, col, A, B, C, c1);
        pushTri(pos, col, A, C, D, c2);
      }
      const mesh = finishColored(pos, col, { doubleSide: true, cast });
      return mesh;
    };

    // The landmass top sits at y = 0, so the pond surface layers ride just above it.
    // Pebbly shore band.
    const shore = buildRing(1.25, 4.3, 0.04, ['#b49b6c', '#a88f61', '#bfa678', '#9f8759'], 71);
    shore.name = 'lake-shore';
    // Shallow turquoise rim.
    const shallows = buildRing(-0.25, 1.5, 0.06, ['#6db3a1', '#5ea595', '#79bdaa'], 73);
    shallows.name = 'lake-shallows';
    // Deep water fan built from concentric rings of facets.
    const deepPos = [], deepCol = [];
    const deepTones = ['#2f7c80', '#2a7077', '#358589', '#286b71', '#2d767b', '#327f83'];
    const deepY = 0.072;
    const rings = [0, 0.34, 0.68, 1.02];
    const ringPt = (a, f) => {
      const p = lakePoint(a, 0.1);
      return new THREE.Vector3(LAKE.x + (p.x - LAKE.x) * f, deepY, LAKE.z + (p.z - LAKE.z) * f);
    };
    const deepCenter = new THREE.Vector3(LAKE.x, deepY, LAKE.z);
    for (let k = 0; k < LAKE_SEGS; k++) {
      const a0 = (k / LAKE_SEGS) * Math.PI * 2;
      const a1 = ((k + 1) / LAKE_SEGS) * Math.PI * 2;
      const cN = new THREE.Color(deepTones[(k + 1) % deepTones.length]).multiplyScalar(0.92 + 0.14 * H(91 + k * 3.1));
      pushTri(deepPos, deepCol, deepCenter, ringPt(a1, rings[1]), ringPt(a0, rings[1]), cN);
      for (let ri = 1; ri < rings.length - 1; ri++) {
        const A = ringPt(a0, rings[ri]), B = ringPt(a1, rings[ri]);
        const C = ringPt(a1, rings[ri + 1]), D = ringPt(a0, rings[ri + 1]);
        const c1 = new THREE.Color(deepTones[(k + ri) % deepTones.length]).multiplyScalar(0.92 + 0.13 * H(95 + k * 2.3 + ri * 7.7));
        const c2 = new THREE.Color(deepTones[(k + ri + 2) % deepTones.length]).multiplyScalar(0.92 + 0.13 * H(97 + k * 3.7 + ri * 5.1));
        pushTri(deepPos, deepCol, A, B, C, c1);
        pushTri(deepPos, deepCol, A, C, D, c2);
      }
    }
    const deep = finishColored(deepPos, deepCol, { doubleSide: true });
    deep.name = 'lake-water';
    lakeGroup.add(shore, shallows, deep);
  }
  group.add(lakeGroup);

  // Lily pads + blossoms.
  {
    const pads = [];
    const padTones = ['#4f8f52', '#5ea05a', '#3f7f4a', '#6aa862', '#48854d'];
    const clusters = [[-26, -77, 4.2], [-13, -57.5, 4.2], [1.5, -84, 3.4], [-22, -85, 2.8]];
    clusters.forEach(([ccx, ccz, cr], ci) => {
      for (let k = 0; k < 8; k++) {
        const a = rand() * Math.PI * 2;
        const rr = Math.sqrt(rand()) * cr;
        const x = ccx + Math.cos(a) * rr, z = ccz + Math.sin(a) * rr;
        if (lakeEdgeDist(x, z) > -1.9) continue;
        pads.push({
          x, z, y: 0.092 + k * 0.0006, ry: rand() * 6.283,
          sx: 0.65 + rand() * 0.8, sy: 1, sz: 0.65 + rand() * 0.8,
          color: padTones[(k + ci) % padTones.length],
        });
      }
    });
    const lilyMesh = makeInstanced(buildLilyGeo(), new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true, side: THREE.DoubleSide }), pads, { castShadow: false });
    lilyMesh.name = 'lily-pads';
    group.add(lilyMesh);

    const blossoms = [];
    const blossomTones = ['#f4a8bd', '#f8ecd8', '#f3d27a', '#f6c2d2'];
    for (let k = 0; k < 9; k++) {
      const p = pads[(k * 5 + 3) % pads.length];
      blossoms.push({
        x: p.x + (rand() - 0.5) * 0.5, y: 0.16, z: p.z + (rand() - 0.5) * 0.5,
        ry: rand() * 6.283, s: 0.15 + rand() * 0.08, color: blossomTones[k % blossomTones.length],
      });
    }
    const lotus = makeInstanced(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), blossoms, { castShadow: false, receiveShadow: false });
    lotus.name = 'lake-blossoms';
    group.add(lotus);
  }

  // Reeds / cattails around the shore.
  {
    const reedAngles = [18, 30, 44, 128, 142, 158, 174, 192, 210, -22, -34];
    const reedTones = ['#ffffff', '#e4f2df', '#f3f0d8', '#d9ecd2'];
    const items = [];
    reedAngles.forEach((deg, ci) => {
      const a = deg * D2R + (rand() - 0.5) * 0.08;
      for (let k = 0; k < 8; k++) {
        const aa = a + (rand() - 0.5) * 0.16;
        const rr = lakeR(aa) + 0.2 + rand() * 2.5;
        items.push({
          x: LAKE.x + Math.cos(aa) * rr, z: LAKE.z + Math.sin(aa) * rr, y: 0.03,
          ry: rand() * 6.283, sx: 0.8 + rand() * 0.45, sy: 0.8 + rand() * 0.55, sz: 0.8 + rand() * 0.45,
          color: reedTones[(k + ci) % reedTones.length],
        });
      }
    });
    const reeds = makeInstanced(buildReedGeo(), vcMat, items);
    reeds.name = 'reeds';
    group.add(reeds);
  }

  // Boardwalk, dock, rowboat.
  const plankTones = ['#9c6c42', '#8e6039', '#a8784c', '#845733', '#976740'];
  {
    const boardwalk = new THREE.Mesh(mergeParts(buildBoardwalkParts(LAKE, BOARDWALK.r, BOARDWALK.a0, BOARDWALK.a1, plankTones)), vcMat);
    boardwalk.castShadow = true;
    boardwalk.receiveShadow = true;
    boardwalk.name = 'boardwalk';
    group.add(boardwalk);

    const dock = new THREE.Mesh(mergeParts(buildDockParts(DOCK.z, plankTones)), vcMat);
    dock.castShadow = true;
    dock.receiveShadow = true;
    dock.name = 'dock';
    group.add(dock);

    const dockLantern = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.4, 0.34),
      new THREE.MeshLambertMaterial({ color: '#ffe4a0', emissive: '#f2a53a', emissiveIntensity: 0.85, flatShading: true }),
    );
    dockLantern.position.set(19.95, 2.2, DOCK.z + 1.5);
    group.add(dockLantern);
  }
  const boat = new THREE.Group();
  boat.position.set(8.6, 0.0, -66.4);
  const boatHull = buildRowboatMesh(vcMat);
  boatHull.rotation.y = Math.PI + 0.07;
  boat.add(boatHull);
  group.add(boat);

  // --- Ranger cabin --------------------------------------------------------
  {
    const cabin = new THREE.Group();
    cabin.name = 'ranger-cabin';
    cabin.position.set(CABIN.x, 0, CABIN.z);
    cabin.rotation.y = Math.atan2(LAKE.x - CABIN.x, LAKE.z - CABIN.z);
    const body = kit.createGableBuilding({
      width: 8.2,
      height: 3.3,
      depth: 5.8,
      wall: '#885a36',
      roof: '#3e5c46',
      trim: '#8c8272',
      door: '#2f5a44',
      windows: 2,
      roofHeight: 2.4,
      chimney: false,
    });
    cabin.add(body);
    const extras = new THREE.Mesh(mergeParts(buildCabinParts()), vcMat);
    extras.castShadow = true;
    extras.receiveShadow = true;
    cabin.add(extras);
    const lantern = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.34, 0.22),
      new THREE.MeshLambertMaterial({ color: '#ffe4a0', emissive: '#f2a53a', emissiveIntensity: 0.85, flatShading: true }),
    );
    lantern.position.set(0.35, 2.35, 3.14);
    cabin.add(lantern);
    group.add(cabin);
  }

  // --- Sawmill + timber yard ----------------------------------------------
  {
    const mill = new THREE.Group();
    mill.name = 'sawmill';
    mill.position.set(SAWMILL.x, 0, SAWMILL.z);
    mill.rotation.y = -1.35;
    const body = kit.createGableBuilding({
      width: 10.5,
      height: 4.2,
      depth: 6.6,
      wall: '#7c5536',
      roof: '#5a3c28',
      trim: '#8f8574',
      door: '#3b2d20',
      windows: 1,
      roofHeight: 3.0,
      chimney: false,
    });
    mill.add(body);
    const extras = new THREE.Mesh(mergeParts(buildSawmillParts()), vcMat);
    extras.castShadow = true;
    extras.receiveShadow = true;
    mill.add(extras);
    group.add(mill);

    // Saw table with blade + half-cut log.
    const sawStation = new THREE.Group();
    sawStation.name = 'saw-table';
    sawStation.position.set(38.2, 0, -20.5);
    sawStation.rotation.y = 0.22;
    const stationParts = [
      P(new THREE.BoxGeometry(3.4, 0.22, 2.2), '#8f623c', 0, 1.2, 0),
      P(new THREE.BoxGeometry(0.2, 1.1, 0.2), '#6a482c', -1.45, 0.55, -0.85),
      P(new THREE.BoxGeometry(0.2, 1.1, 0.2), '#6a482c', 1.45, 0.55, -0.85),
      P(new THREE.BoxGeometry(0.2, 1.1, 0.2), '#6a482c', -1.45, 0.55, 0.85),
      P(new THREE.BoxGeometry(0.2, 1.1, 0.2), '#6a482c', 1.45, 0.55, 0.85),
      logPart(-1.9, 1.5, 0.25, 1.55, 1.5, 0.25, 0.36, '#9a6c42', 7),
      logPart(0.35, 2.15, -0.5, 0.35, 2.15, 0.35, 0.14, '#5e6366', 6),
      P(new THREE.BoxGeometry(0.5, 1.5, 0.5), '#6a482c', 1.75, 0.75, -1.35),
    ];
    const station = new THREE.Mesh(mergeParts(stationParts), vcMat);
    station.castShadow = true;
    station.receiveShadow = true;
    sawStation.add(station);
    const blade = new THREE.Mesh(
      new THREE.CylinderGeometry(1.68, 1.68, 0.12, 14),
      new THREE.MeshLambertMaterial({ color: '#d2d7da', flatShading: true }),
    );
    blade.position.set(0.35, 2.3, 0.05);
    blade.rotation.x = Math.PI / 2 - 0.3;
    blade.castShadow = true;
    sawStation.add(blade);
    group.add(sawStation);

    // Lumber stack + sawdust pile.
    const lumberParts = [];
    const plankCols = ['#d8b680', '#cfa970', '#e0c08c', '#c59d63'];
    for (let layer = 0; layer < 3; layer++) {
      const y = 0.11 + layer * 0.25;
      for (let k = 0; k < 4; k++) {
        lumberParts.push(P(new THREE.BoxGeometry(4.2, 0.16, 0.46), plankCols[(layer + k) % plankCols.length], 0, y, -0.78 + k * 0.52));
      }
      for (const sx of [-1.4, 1.4]) {
        lumberParts.push(P(new THREE.BoxGeometry(0.14, 0.09, 2.2), '#a07a4c', sx, y + 0.125, 0));
      }
    }
    lumberParts.push(P(new THREE.ConeGeometry(1.7, 1.15, 7), '#d9bd86', 3.6, 0.57, 0.9));
    const lumber = new THREE.Mesh(mergeParts(lumberParts), vcMat);
    lumber.position.set(46, 0, -30.5);
    lumber.rotation.y = 0.15;
    lumber.castShadow = true;
    lumber.receiveShadow = true;
    lumber.name = 'lumber-stack';
    group.add(lumber);

    // Log piles (instanced logs, two pyramids).
    const logItems = [];
    const logTones = ['#8a5c38', '#7a5233', '#96663f', '#835736'];
    const rows = [
      { xs: [-1.02, -0.34, 0.34, 1.02], y: 0.4 },
      { xs: [-0.68, 0, 0.68], y: 0.97 },
      { xs: [-0.34, 0.34], y: 1.54 },
      { xs: [0], y: 2.11 },
    ];
    for (const [pi, pile] of [[54.6, -13.2, 0.25], [36.6, -11.8, -0.35]].entries()) {
      const [px, pz, pry] = pile;
      let li = 0;
      for (const row of rows) {
        for (const lx of row.xs) {
          logItems.push({
            x: px + Math.cos(pry) * lx, y: row.y, z: pz - Math.sin(pry) * lx,
            ry: pry, sx: 1, sy: 1, sz: 0.88 + rand() * 0.18,
            color: logTones[(li + pi) % logTones.length],
          });
          li++;
        }
      }
    }
    const logGeo = new THREE.CylinderGeometry(0.4, 0.43, 5.0, 7);
    logGeo.rotateX(Math.PI / 2);
    const logs = makeInstanced(logGeo, coverMat, logItems);
    logs.name = 'log-piles';
    group.add(logs);
  }

  // --- Lakeside campsite ---------------------------------------------------
  const campFire = { x: CAMP.x, z: CAMP.z };
  let flameOuter, flameInner, fireLight;
  {
    const tents = [
      { x: -48.0, z: -52.8, turn: -0.22, w: 2.7, h: 2.1, len: 3.2, canvas: '#e6d8ba', door: '#5c4a32', stripe: '#b5563c' },
      { x: -37.0, z: -54.2, turn: 0.5, w: 3.0, h: 2.3, len: 3.5, canvas: '#6f9a70', door: '#31482f', stripe: '#efe3c6' },
      { x: -48.6, z: -43.8, turn: 0.35, w: 2.4, h: 1.9, len: 2.9, canvas: '#c46a44', door: '#5a3122', stripe: '#f1e5c8' },
    ];
    for (const t of tents) {
      const mesh = buildTentMesh(t.canvas, t.door, t.stripe, t.w, t.h, t.len, vcMat);
      mesh.position.set(t.x, 0, t.z);
      mesh.rotation.y = Math.atan2(campFire.x - t.x, campFire.z - t.z) + t.turn;
      group.add(mesh);
    }

    // Campfire ring, logs, benches, crate (merged).
    const parts = [];
    const stoneCols = ['#7d8378', '#6c7268', '#8b9084'];
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2 + 0.2;
      parts.push(P(new THREE.IcosahedronGeometry(0.3, 0), stoneCols[k % 3], campFire.x + Math.cos(a) * 1.02, 0.16, campFire.z + Math.sin(a) * 1.02, 0.3 * k, a, 0.2 * k, 1.15, 0.8, 1));
    }
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.6;
      parts.push(logPart(campFire.x + Math.cos(a) * 0.76, 0.08, campFire.z + Math.sin(a) * 0.76, campFire.x - Math.cos(a) * 0.16, 0.78, campFire.z - Math.sin(a) * 0.16, 0.085, '#5a3d27', 5));
    }
    for (const [phi, rad, col] of [[0.55, 3.05, '#7a5738'], [3.1, 3.0, '#86613f']]) {
      const bx = campFire.x + Math.cos(phi) * rad, bz = campFire.z + Math.sin(phi) * rad;
      const tx = -Math.sin(phi) * 1.25, tz = Math.cos(phi) * 1.25;
      parts.push(logPart(bx - tx, 0.3, bz - tz, bx + tx, 0.3, bz + tz, 0.3, col, 7));
    }
    parts.push(P(new THREE.BoxGeometry(0.9, 0.7, 0.7), '#9a7248', campFire.x + 2.6, 0.35, campFire.z - 2.9, 0, 0.5, 0));
    parts.push(P(new THREE.BoxGeometry(0.7, 0.5, 0.6), '#b08453', campFire.x + 2.75, 0.95, campFire.z - 2.85, 0, 0.2, 0));
    const campProps = new THREE.Mesh(mergeParts(parts), vcMat);
    campProps.castShadow = true;
    campProps.receiveShadow = true;
    campProps.name = 'camp-props';
    group.add(campProps);

    // Glowing embers + two flames + flickering point light.
    const embers = new THREE.Mesh(
      new THREE.CircleGeometry(0.72, 9),
      new THREE.MeshBasicMaterial({ color: '#ff7a2e' }),
    );
    embers.rotation.x = -Math.PI / 2;
    embers.position.set(campFire.x, 0.075, campFire.z);
    group.add(embers);

    flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 1.15, 6),
      new THREE.MeshBasicMaterial({ color: '#ff9a3d', transparent: true, opacity: 0.92 }),
    );
    flameOuter.position.set(campFire.x, 0.86, campFire.z);
    group.add(flameOuter);
    flameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.72, 5),
      new THREE.MeshBasicMaterial({ color: '#ffe08a' }),
    );
    flameInner.position.set(campFire.x, 0.66, campFire.z);
    group.add(flameInner);

    fireLight = new THREE.PointLight('#ffa257', 22, 26, 2);
    fireLight.position.set(campFire.x, 1.4, campFire.z);
    group.add(fireLight);
  }

  // --- Lookout tower -------------------------------------------------------
  let towerFlag;
  {
    const tower = new THREE.Group();
    tower.name = 'lookout-tower';
    tower.position.set(TOWER.x, 0, TOWER.z);
    const mesh = new THREE.Mesh(mergeParts(buildTowerParts()), vcMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    tower.add(mesh);
    const flagGeo = new THREE.BufferGeometry();
    const topY = 13.5;
    // Simple two-triangle pennant streaming downwind.
    flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      0, topY, 0,
      0, topY, 0.5,
      1.1, topY - 0.22, 0.25,
      0, topY, 0,
      0, topY - 0.55, 0,
      0, topY, 0.5,
    ], 3));
    flagGeo.computeVertexNormals();
    towerFlag = new THREE.Mesh(
      flagGeo,
      new THREE.MeshLambertMaterial({ color: '#d9a441', flatShading: true, side: THREE.DoubleSide }),
    );
    towerFlag.position.set(0, 0.15, 0);
    tower.add(towerFlag);
    group.add(tower);
  }

  // --- Forest: instanced pines, spruces and aspens -------------------------
  const treeTint = () => new THREE.Color(0.85 + rand() * 0.22, 0.9 + rand() * 0.16, 0.84 + rand() * 0.2);
  const tallItems = [];
  const spruceItems = [];
  const aspenItems = [];
  const { placePoint: placeTree, placed: placedTrees } = kit.placement(coast, treeZones);

  for (let i = 0; i < 380 && tallItems.length < 190; i++) {
    const p = placeTree(MIN + 6.0, 4.2, 2.5, 1.4, 35);
    if (p) tallItems.push({ x: p.x, z: p.z, y: -0.1, s: 0.78 + rand() * 0.5, ry: rand() * 6.283, color: treeTint() });
  }
  for (let i = 0; i < 260 && spruceItems.length < 118; i++) {
    const p = placeTree(MIN + 4.4, 3.2, 2.1, 1.0, 35);
    if (p) spruceItems.push({ x: p.x, z: p.z, y: -0.1, s: 0.68 + rand() * 0.5, ry: rand() * 6.283, color: treeTint() });
  }
  for (let i = 0; i < 180 && aspenItems.length < 58; i++) {
    const p = placeTree(MIN + 4.8, 3.4, 2.25, 1.2, 35);
    if (p) aspenItems.push({ x: p.x, z: p.z, y: -0.1, s: 0.82 + rand() * 0.38, ry: rand() * 6.283, color: treeTint() });
  }

  // Coastal pine belt (reaches the cliff-edge woods outside the scatter bounds).
  const extraPines = [];
  for (let i = 0; i < coast.length; i++) {
    const a = coast[i], b = coast[(i + 1) % coast.length];
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    const dx = mx - cx, dz = mz - cz;
    const dl = Math.hypot(dx, dz) || 1;
    const depth = 6.5 + (i % 3) * 3.0 + rand() * 3.0;
    const x = mx - (dx / dl) * depth, z = mz - (dz / dl) * depth;
    if (!kit.pointInPolygon(x, z, coast)) continue;
    if (kit.distToPolygonEdge(x, z, coast) < 4.2) continue;
    if (kit.distToCenterline(track, x, z) < MIN + 7.2) continue;
    if (inZones(x, z, treeZones, 1.5)) continue;
    if (placedTrees.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 2.4)) continue;
    if (extraPines.some((p) => Math.hypot(p.x - x, p.z - z) < 5.8)) continue;
    extraPines.push({ x, z });
    const item = { x, z, y: -0.1, s: 0.72 + rand() * 0.48, ry: rand() * 6.283, color: treeTint() };
    if (i % 3 === 0) spruceItems.push(item);
    else tallItems.push(item);
  }

  // A few spruces on the offshore islets.
  [1, 3, 4, 6].forEach((k) => {
    const il = islets[k];
    spruceItems.push({
      x: il.x + (rand() - 0.5) * 0.8, z: il.z + (rand() - 0.5) * 0.8, y: il.topY - 0.15,
      s: 0.4 + rand() * 0.16, ry: rand() * 6.283, color: treeTint(),
    });
  });

  const tallPines = makeInstanced(buildTallPineGeo(), vcMat, tallItems);
  tallPines.name = 'tall-pines';
  const spruces = makeInstanced(buildSpruceGeo(), vcMat, spruceItems);
  spruces.name = 'spruces';
  const aspens = makeInstanced(buildAspenGeo(), vcMat, aspenItems);
  aspens.name = 'aspens';
  group.add(tallPines, spruces, aspens);

  // Hand-placed hero pines near the lake, cabin and clearing edges.
  const heroPines = [
    [18, -40, 10.4],
    [-16, -33, 9.6],
    [-48.4, -62.1, 11.2],
    [33, -42, 10.0],
    [58, -46, 11.4],
    [2, 6, 10.6],
  ];
  for (const [hx, hz, hh] of heroPines) {
    const pine = kit.createPineTree(rand, hh, {
      layers: 5,
      tones: ['#2d6445', '#38754e', '#285b40', '#448258'],
      trunk: '#6b4932',
    });
    pine.position.set(hx, 0, hz);
    pine.rotation.y = rand() * Math.PI * 2;
    pine.name = 'hero-pine';
    group.add(pine);
  }

  // --- Ground cover: bushes, ferns, grass tufts, wildflowers ---------------
  const bushTones = ['#3f6f47', '#4a7d4f', '#376240', '#568a55', '#2f5a3d', '#4f8052'];
  const fernTones = ['#4f8a4a', '#5d9952', '#437c46', '#6aa35a', '#578f4d'];
  const tuftTones = ['#88a854', '#79994b', '#95b25e', '#6e8e46', '#83a250'];
  const flowerTones = ['#f3e2c0', '#f0c35a', '#e8956b', '#e9a7c0', '#f5f0e2'];
  {
    const { placePoint } = kit.placement(coast, groundZones);
    // Bushes
    const bushes = [];
    for (let i = 0; i < 300 && bushes.length < 190; i++) {
      const p = placePoint(MIN + 3.0, 2.2, 1.0, 0.5, 35);
      if (!p) continue;
      if (lakeEdgeDist(p.x, p.z) < 4.7) continue;
      const s = 0.62 + rand() * 0.75;
      const sx = s * (0.85 + rand() * 0.4);
      const sy = s * (0.62 + rand() * 0.32);
      const sz = s * (0.85 + rand() * 0.4);
      bushes.push({
        x: p.x, y: sy * 0.34, z: p.z, ry: rand() * 6.283, rx: (rand() - 0.5) * 0.3,
        sx, sy, sz, color: bushTones[bushes.length % bushTones.length],
      });
    }
    const bushMesh = makeInstanced(jitterGeo(new THREE.IcosahedronGeometry(0.85, 0), 0.2, 11), coverMat, bushes);
    bushMesh.name = 'bushes';
    group.add(bushMesh);

    // Ferns
    const ferns = [];
    for (let i = 0; i < 300 && ferns.length < 185; i++) {
      const p = placePoint(MIN + 2.6, 2.0, 0.62, 0.25, 40);
      if (!p) continue;
      if (lakeEdgeDist(p.x, p.z) < 4.3) continue;
      ferns.push({
        x: p.x, y: 0.02, z: p.z, ry: rand() * 6.283, s: 0.7 + rand() * 0.65,
        color: fernTones[ferns.length % fernTones.length],
      });
    }
    const fernMesh = makeInstanced(buildFernGeo(), doubleMat, ferns);
    fernMesh.name = 'ferns';
    group.add(fernMesh);

    // Grass tufts
    const tufts = [];
    for (let i = 0; i < 300 && tufts.length < 190; i++) {
      const p = placePoint(MIN + 1.8, 1.8, 0.42, 0.1, 40);
      if (!p) continue;
      if (lakeEdgeDist(p.x, p.z) < 4.0) continue;
      tufts.push({
        x: p.x, y: 0.015, z: p.z, ry: rand() * 6.283, s: 0.75 + rand() * 0.7,
        color: tuftTones[tufts.length % tuftTones.length],
      });
    }
    const tuftMesh = makeInstanced(buildTuftGeo(), doubleMat, tufts, { castShadow: false });
    tuftMesh.name = 'grass-tufts';
    group.add(tuftMesh);

    // Wildflowers
    const flowers = [];
    for (let i = 0; i < 110 && flowers.length < 62; i++) {
      const p = placePoint(MIN + 2.2, 2.0, 0.5, 0.2, 40);
      if (!p) continue;
      if (lakeEdgeDist(p.x, p.z) < 4.5) continue;
      const n = flowers.length;
      const s = 0.85 + rand() * 0.7;
      flowers.push({
        x: p.x, y: 0.42 + rand() * 0.22, z: p.z, ry: rand() * 6.283, s,
        color: flowerTones[n % flowerTones.length],
      });
    }
    const flowerMesh = makeInstanced(new THREE.IcosahedronGeometry(0.16, 0), coverMat, flowers, { castShadow: false, receiveShadow: false });
    flowerMesh.name = 'wildflowers';
    group.add(flowerMesh);
  }

  // --- Tree stumps ---------------------------------------------------------
  {
    const stumpItems = [];
    const tryAddStump = (x, z) => {
      if (kit.distToCenterline(track, x, z) < MIN + 3.6) return false;
      if (!kit.pointInPolygon(x, z, coast) || kit.distToPolygonEdge(x, z, coast) < 3.2) return false;
      if (inZones(x, z, groundZones, 0.5)) return false;
      if (lakeEdgeDist(x, z) < 5.4) return false;
      if (stumpItems.some((p) => Math.hypot(p.x - x, p.z - z) < 2.4)) return false;
      stumpItems.push({
        x, y: 0, z, ry: rand() * 6.283, s: 0.75 + rand() * 0.55,
        color: new THREE.Color(0.88 + rand() * 0.18, 0.86 + rand() * 0.16, 0.82 + rand() * 0.16),
      });
      return true;
    };
    for (let k = 0; k < 26 && stumpItems.length < 10; k++) {
      const a = k * 0.62 + 0.3;
      const r = 12.6 + rand() * 3.4;
      tryAddStump(SAWMILL.x + Math.cos(a) * r, SAWMILL.z + Math.sin(a) * r);
    }
    for (let k = 0; k < 22 && stumpItems.length < 16; k++) {
      const a = k * 0.8 + 1.1;
      const r = 10.4 + rand() * 3.0;
      tryAddStump(CABIN.x + Math.cos(a) * r, CABIN.z + Math.sin(a) * r);
    }
    const lakeStumpAngles = [0.55, 1.05, 1.62, 2.05, 2.35, -0.28, -0.58, 0.18, 1.32, 2.5, 0.82, 1.85];
    for (let k = 0; k < 26 && stumpItems.length < 22; k++) {
      const a = lakeStumpAngles[k % lakeStumpAngles.length] + (rand() - 0.5) * 0.14;
      const r = lakeR(a) + 5.5 + rand() * 3.0;
      tryAddStump(LAKE.x + Math.cos(a) * r, LAKE.z + Math.sin(a) * r);
    }
    const stumpMesh = makeInstanced(buildStumpGeo(), vcMat, stumpItems);
    stumpMesh.name = 'stumps';
    group.add(stumpMesh);
  }

  // --- Mossy boulders, shore rocks and offshore islets ---------------------
  {
    const rockTones = ['#7b8775', '#6c7868', '#89927f', '#5f6c5e', '#74806f'];
    const boulders = [];
    const { placePoint } = kit.placement(coast, groundZones);
    for (let i = 0; i < 95 && boulders.length < 30; i++) {
      const p = placePoint(MIN + 2.8, 2.0, 1.3, 0.8, 40);
      if (!p) continue;
      if (lakeEdgeDist(p.x, p.z) < 5.0) continue;
      const s = 0.55 + rand() * 0.8;
      boulders.push({
        x: p.x, y: s * 0.3, z: p.z, ry: rand() * 6.283,
        sx: s * (0.9 + rand() * 0.5), sy: s * (0.7 + rand() * 0.4), sz: s * (0.9 + rand() * 0.5),
        color: rockTones[boulders.length % rockTones.length],
      });
    }
    // Mossy boulders along the lake shore.
    const shoreAngles = [-16, 44, 62, 100, 132, 146, 160, 174, 190, 206, 220, 322, 338, 352];
    shoreAngles.forEach((deg, i) => {
      const a = deg * D2R;
      const rr = lakeR(a) + 2.7 + rand() * 0.9;
      const s = 0.75 + rand() * 0.85;
      boulders.push({
        x: LAKE.x + Math.cos(a) * rr, y: s * 0.3, z: LAKE.z + Math.sin(a) * rr, ry: rand() * 6.283,
        sx: s * 1.15, sy: s * 0.85, sz: s, color: rockTones[(i + 2) % rockTones.length],
      });
    });
    // Offshore islets (large rock instances rising out of the outer water).
    islets.forEach((il, i) => {
      boulders.push({
        x: il.x, y: -1.85, z: il.z, ry: il.ry,
        sx: il.sx, sy: il.sy, sz: il.sz, color: rockTones[i % rockTones.length],
      });
    });
    const rockGeo = jitterGeo(new THREE.IcosahedronGeometry(1, 0), 0.2, 7);
    const boulderMesh = makeInstanced(rockGeo, coverMat, boulders);
    boulderMesh.name = 'boulders';
    group.add(boulderMesh);
  }

  // --- Fallen mossy logs ---------------------------------------------------
  {
    const fallenSpots = [];
    const { placePoint } = kit.placement(coast, treeZones);
    for (let i = 0; i < 36 && fallenSpots.length < 4; i++) {
      const p = placePoint(MIN + 6.8, 4.2, 2.6, 1.5, 40);
      if (!p) continue;
      if (lakeEdgeDist(p.x, p.z) < 6.0) continue;
      fallenSpots.push({ x: p.x, z: p.z, ry: rand() * Math.PI, len: 4.4 + rand() * 2.0 });
    }
    const parts = [];
    for (const f of fallenSpots) {
      const hx = Math.cos(f.ry) * f.len * 0.5, hz = -Math.sin(f.ry) * f.len * 0.5;
      parts.push(logPart(f.x - hx, 0.42, f.z - hz, f.x + hx, 0.42, f.z + hz, 0.42, '#6f4f34', 7));
      parts.push(logPart(f.x - hx * 0.55, 0.74, f.z - hz * 0.55, f.x + hx * 0.3, 0.74, f.z + hz * 0.3, 0.2, '#5c8350', 5));
      parts.push(logPart(f.x + hx * 0.15, 0.5, f.z + hz * 0.15, f.x + hx * 0.15 + hz * 0.5, 0.95, f.z + hz * 0.15 - hx * 0.5, 0.1, '#654830', 5));
    }
    if (parts.length) {
      const fallen = new THREE.Mesh(mergeParts(parts), vcMat);
      fallen.castShadow = true;
      fallen.receiveShadow = true;
      fallen.name = 'fallen-logs';
      group.add(fallen);
    }
  }

  // --- Drifting mist over the lake ----------------------------------------
  const mists = [];
  {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const defs = [
      { x: LAKE.x - 10, z: LAKE.z - 8, sx: 8.5, sy: 1.0, sz: 4.6, dr: 6.5, ph: 0.0, op: 0.14 },
      { x: LAKE.x + 9, z: LAKE.z + 5, sx: 6.5, sy: 0.9, sz: 4.0, dr: 5.5, ph: 1.7, op: 0.12 },
      { x: LAKE.x - 4, z: LAKE.z + 12, sx: 7.4, sy: 1.1, sz: 4.2, dr: 5.0, ph: 3.1, op: 0.13 },
      { x: LAKE.x + 3, z: LAKE.z - 15, sx: 6.0, sy: 0.8, sz: 3.4, dr: 4.5, ph: 4.4, op: 0.11 },
    ];
    for (const d of defs) {
      const mat = new THREE.MeshBasicMaterial({ color: '#eef7f1', transparent: true, opacity: d.op, depthWrite: false });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(d.x, 1.35 + d.sy * 0.3, d.z);
      mesh.scale.set(d.sx, d.sy, d.sz);
      mesh.renderOrder = 3;
      mesh.name = 'mist';
      group.add(mesh);
      mists.push({ mesh, mat, ...d });
    }
  }

  // --- Animation -----------------------------------------------------------
  const boatBase = { x: boat.position.x, y: boat.position.y, z: boat.position.z };
  kit.onUpdate((dt, time) => {
    water.update(time);

    // Rowboat bobbing at the dock.
    boat.position.y = boatBase.y + Math.sin(time * 1.25 + 0.4) * 0.045;
    boat.position.x = boatBase.x + Math.sin(time * 0.22) * 0.26;
    boat.position.z = boatBase.z + Math.cos(time * 0.18) * 0.2;
    boat.rotation.z = Math.sin(time * 0.85 + 0.2) * 0.035;
    boat.rotation.x = Math.sin(time * 0.65 + 1.1) * 0.03;

    // Campfire flicker.
    const flick = 20 + Math.sin(time * 9.3) * 3.5 + Math.sin(time * 23.7 + 1.2) * 2.2 + Math.sin(time * 5.1) * 1.4;
    fireLight.intensity = flick;
    flameOuter.scale.set(
      1 + 0.08 * Math.sin(time * 11 + 0.5),
      1 + 0.16 * Math.sin(time * 8.4) + 0.08 * Math.sin(time * 19.3),
      1 + 0.08 * Math.cos(time * 9.7),
    );
    flameOuter.rotation.y = time * 1.4;
    flameInner.scale.set(
      1 + 0.1 * Math.sin(time * 13.1 + 1),
      1 + 0.2 * Math.sin(time * 10.7 + 2),
      1 + 0.1 * Math.cos(time * 12.3),
    );
    flameInner.rotation.y = -time * 1.9;

    // Lookout pennant.
    towerFlag.rotation.y = Math.sin(time * 2.6) * 0.35 + 0.25;
    towerFlag.scale.x = 0.88 + 0.16 * Math.sin(time * 4.4 + 0.5);
    towerFlag.scale.z = 0.85 + 0.2 * Math.sin(time * 3.7 + 1.3);

    // Mist drifting across the lake.
    for (const m of mists) {
      m.mesh.position.x = m.x + Math.sin(time * 0.07 + m.ph) * m.dr;
      m.mesh.position.z = m.z + Math.cos(time * 0.05 + m.ph * 1.3) * m.dr * 0.4;
      m.mat.opacity = m.op + Math.sin(time * 0.3 + m.ph * 2) * 0.035;
    }

    // Faint lake shimmer.
    lakeGroup.position.y = Math.sin(time * 0.9) * 0.008;
  });

  kit.setLandmark(LAKE.x, LAKE.z);
  return {
    group,
    coast,
    landmarkPos: { x: LAKE.x, z: LAKE.z },
    lakePos: { x: LAKE.x, z: LAKE.z },
    cabinPos: { x: CABIN.x, z: CABIN.z },
    sawmillPos: { x: SAWMILL.x, z: SAWMILL.z },
    campsitePos: { x: CAMP.x, z: CAMP.z },
    towerPos: { x: TOWER.x, z: TOWER.z },
  };
}

export default {
  id: 'pine',
  name: 'Pine Hollow',
  themeLabel: 'Pine · Forest Lake',
  shortLabel: 'Pine',
  blurb: 'A misty timber-country loop past Cedar Lake: sweepers, an S-bend and a tight hairpin through the pines.',
  seed: 20261218,
  controlPoints: CONTROL_POINTS,
  palette: PALETTE,
  camera: { menuFocus: { x: -2, z: -58 }, menuRadius: 192, menuHeight: 126 },
  buildWorld(track, kit) {
    return buildPineWorld(track, kit);
  },
};
