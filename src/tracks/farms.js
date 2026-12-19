import * as THREE from 'three';
import { MIN_FROM_TRACK, flatMat, pushTri, finishGeo, lerp } from '../worldKit.js';

const TAU = Math.PI * 2;

// Control points for the closed centripetal Catmull-Rom centreline.
// Layout: start/finish straight (east, bottom) -> T1 90° left -> north straight ->
// tight R/L chicane through the farmyard gate -> long north straight -> T2 90° left ->
// flowing top S-sweepers -> T3 90° left -> west straight -> gentle west S-bend ->
// T4 90° left back onto the main straight. Roughly centred on (0, 0), ±133 m extent.
const CONTROL_POINTS = [
  [-28, 133],
  [-2.25, 133],
  [23.5, 133],
  [49.25, 133],
  [75, 133],
  [80.85, 132.42],
  [86.48, 130.72],
  [91.67, 127.94],
  [96.21, 124.21],
  [99.94, 119.67],
  [102.72, 114.48],
  [104.42, 108.85],
  [105, 103],
  [105, 81],
  [105, 59],
  [105.38, 55.1],
  [106.52, 51.35],
  [108.37, 47.89],
  [110.86, 44.86],
  [113.35, 41.83],
  [115.2, 38.37],
  [116.33, 34.62],
  [116.72, 30.72],
  [116.72, 9.58],
  [116.72, -11.57],
  [116.72, -32.71],
  [116.72, -53.86],
  [116.72, -75],
  [116.07, -81.63],
  [114.13, -88.01],
  [110.99, -93.89],
  [106.76, -99.04],
  [101.61, -103.27],
  [95.73, -106.41],
  [89.35, -108.35],
  [82.72, -109],
  [61.86, -109],
  [41, -109],
  [29.88, -110.14],
  [19.22, -113.5],
  [9.45, -118.95],
  [-1.2, -124.89],
  [-12.83, -128.56],
  [-24.96, -129.8],
  [-44.97, -129.8],
  [-64.99, -129.8],
  [-85, -129.8],
  [-93.19, -128.99],
  [-101.07, -126.6],
  [-108.33, -122.72],
  [-114.7, -117.5],
  [-119.92, -111.13],
  [-123.8, -103.87],
  [-126.19, -95.99],
  [-127, -87.8],
  [-127, -69.53],
  [-127, -51.27],
  [-127, -33],
  [-125.29, -17.42],
  [-120.25, -2.57],
  [-115.21, 12.27],
  [-113.5, 27.86],
  [-113.5, 52.91],
  [-113.5, 77.95],
  [-113.5, 103],
  [-112.92, 108.85],
  [-111.22, 114.48],
  [-108.44, 119.67],
  [-104.71, 124.21],
  [-100.17, 127.94],
  [-94.98, 130.72],
  [-89.35, 132.42],
  [-83.5, 133],
];

// ---------------------------------------------------------------------------
// Small mesh helpers
// ---------------------------------------------------------------------------

function part(parent, geo, color, x = 0, y = 0, z = 0, opts = {}) {
  const mesh = new THREE.Mesh(geo, flatMat(color, opts.mat || {}));
  mesh.position.set(x, y, z);
  if (opts.rx) mesh.rotation.x = opts.rx;
  if (opts.ry) mesh.rotation.y = opts.ry;
  if (opts.rz) mesh.rotation.z = opts.rz;
  mesh.castShadow = opts.cast !== false;
  mesh.receiveShadow = opts.receive !== false;
  parent.add(mesh);
  return mesh;
}

function box(parent, w, h, d, color, x = 0, y = 0, z = 0, opts = {}) {
  return part(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z, opts);
}

function cyl(parent, rTop, rBottom, h, seg, color, x = 0, y = 0, z = 0, opts = {}) {
  return part(parent, new THREE.CylinderGeometry(rTop, rBottom, h, seg), color, x, y, z, opts);
}

function cone(parent, r, h, seg, color, x = 0, y = 0, z = 0, opts = {}) {
  return part(parent, new THREE.ConeGeometry(r, h, seg), color, x, y, z, opts);
}

function ico(parent, r, detail, color, x = 0, y = 0, z = 0, opts = {}) {
  return part(parent, new THREE.IcosahedronGeometry(r, detail), color, x, y, z, opts);
}

function makeInstanced(geo, items, opts = {}) {
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true, ...(opts.mat || {}) });
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  items.forEach((it, i) => {
    e.set(it.rx || 0, it.ry || 0, it.rz || 0);
    q.setFromEuler(e);
    p.set(it.x, it.y, it.z);
    s.set(it.sx ?? it.s ?? 1, it.sy ?? it.s ?? 1, it.sz ?? it.s ?? 1);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.set(it.color || '#ffffff'));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = opts.cast !== false;
  mesh.receiveShadow = opts.receive !== false;
  if (opts.name) mesh.name = opts.name;
  return mesh;
}

// --- Merged flat ground geometry collectors --------------------------------

function addQuadXZ(pos, col, cx, cz, w, d, rot, y, color) {
  const c = color.isColor ? color : new THREE.Color(color);
  const cs = Math.cos(rot);
  const sn = Math.sin(rot);
  const P = (lx, lz) => ({ x: cx + lx * cs + lz * sn, y, z: cz - lx * sn + lz * cs });
  const a = P(-w / 2, -d / 2);
  const b = P(-w / 2, d / 2);
  const cc = P(w / 2, d / 2);
  const dd = P(w / 2, -d / 2);
  pushTri(pos, col, a, b, cc, c);
  pushTri(pos, col, a, cc, dd, c);
}

function addBlobXZ(pos, col, cx, cz, rx, rz, y, color, rng, segs = 12, jitter = 0.16, rot = 0) {
  const c = new THREE.Color(color);
  const cs = Math.cos(rot);
  const sn = Math.sin(rot);
  const pts = [];
  for (let k = 0; k < segs; k++) {
    const a = (k / segs) * TAU;
    const rr = 1 + (rng() * 2 - 1) * jitter;
    const lx = Math.cos(a) * rx * rr;
    const lz = Math.sin(a) * rz * rr;
    pts.push({ x: cx + lx * cs + lz * sn, y, z: cz - lx * sn + lz * cs });
  }
  const center = { x: cx, y, z: cz };
  for (let k = 0; k < segs; k++) {
    const p0 = pts[k];
    const p1 = pts[(k + 1) % segs];
    pushTri(pos, col, center, p1, p0, c);
  }
}

function addPathXZ(pos, col, points, width, y, color, rng) {
  const base = new THREE.Color(color);
  const half = width / 2;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len;
    const uz = dz / len;
    const px = -uz * half;
    const pz = ux * half;
    const ext = 0.35;
    const A = { x: a.x + px - ux * ext, y, z: a.z + pz - uz * ext };
    const B = { x: a.x - px - ux * ext, y, z: a.z - pz - uz * ext };
    const C = { x: b.x - px + ux * ext, y, z: b.z - pz + uz * ext };
    const D = { x: b.x + px + ux * ext, y, z: b.z + pz + uz * ext };
    const c = base.clone().multiplyScalar(0.94 + 0.12 * rng());
    pushTri(pos, col, A, C, B, c);
    pushTri(pos, col, A, D, C, c);
  }
}

// ---------------------------------------------------------------------------
// Hero landmark builders
// ---------------------------------------------------------------------------

function createBarn() {
  const g = new THREE.Group();
  g.name = 'barn';
  const red = '#b8372b';
  const redDark = '#982b22';
  const roofRed = '#c4402f';
  const white = '#f6efe0';
  const stone = '#a99a85';
  const pane = '#3c4e55';

  // Foundation + walls.
  box(g, 15.7, 0.42, 10.7, stone, 0, 0.21, 0);
  box(g, 15, 4.2, 10, red, 0, 0.42 + 2.1, 0);

  // Gambrel roof (profile extruded along X).
  const shape = new THREE.Shape();
  shape.moveTo(-5.7, 0);
  shape.lineTo(-5.1, 1.55);
  shape.lineTo(-2.75, 3.65);
  shape.lineTo(0, 4.35);
  shape.lineTo(2.75, 3.65);
  shape.lineTo(5.1, 1.55);
  shape.lineTo(5.7, 0);
  shape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: 16.0, bevelEnabled: false });
  roofGeo.translate(0, 0, -8.0);
  roofGeo.rotateY(Math.PI / 2);
  const wallTop = 0.42 + 4.2;
  part(g, roofGeo, roofRed, 0, wallTop, 0);

  // White roof trim: ridge, knuckle strips, eave fascia.
  box(g, 16.2, 0.16, 0.34, white, 0, wallTop + 4.38, 0);
  for (const side of [-1, 1]) {
    box(g, 16.15, 0.14, 0.22, white, 0, wallTop + 1.55, side * 5.11);
    box(g, 16.15, 0.14, 0.22, white, 0, wallTop + 3.65, side * 2.76);
    box(g, 15.5, 0.24, 0.2, white, 0, wallTop + 0.05, side * 5.62);
  }
  // Corner boards.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      box(g, 0.32, 4.3, 0.32, white, sx * 7.42, 0.42 + 2.1, sz * 4.92);
    }
  }

  // Big double doors on the front (+Z) with white X braces.
  const frontZ = 5.04;
  box(g, 5.7, 3.95, 0.16, white, 0, 0.42 + 1.95, frontZ);
  for (const side of [-1, 1]) {
    box(g, 2.45, 3.45, 0.14, redDark, side * 1.28, 0.42 + 1.78, frontZ + 0.1);
    box(g, 0.15, 3.95, 0.08, white, side * 1.28, 0.42 + 1.78, frontZ + 0.18, { rz: 0.94 });
    box(g, 0.15, 3.95, 0.08, white, side * 1.28, 0.42 + 1.78, frontZ + 0.18, { rz: -0.94 });
  }
  // Front windows either side of the doors.
  for (const side of [-1, 1]) {
    box(g, 1.15, 1.2, 0.12, white, side * 5.1, 2.85, frontZ);
    box(g, 0.82, 0.86, 0.14, pane, side * 5.1, 2.85, frontZ + 0.05);
  }
  // Hayloft doors on both gable ends.
  for (const side of [-1, 1]) {
    box(g, 0.14, 1.75, 1.75, white, side * 7.56, 6.45, 0);
    box(g, 0.16, 1.28, 1.28, redDark, side * 7.62, 6.45, 0);
    box(g, 0.08, 1.0, 0.14, white, side * 7.72, 6.45, 0, { rx: 0.78 });
    box(g, 0.08, 1.0, 0.14, white, side * 7.72, 6.45, 0, { rx: -0.78 });
  }

  // Cupola + weather vane.
  box(g, 2.0, 1.5, 2.0, white, 0, wallTop + 4.85, 0);
  cone(g, 1.7, 1.4, 4, roofRed, 0, wallTop + 6.3, 0, { ry: Math.PI / 4 });
  cyl(g, 0.05, 0.05, 1.0, 5, '#4c4a46', 0, wallTop + 7.45, 0);
  box(g, 1.25, 0.12, 0.06, '#e6b34a', 0, wallTop + 7.6, 0, { ry: 0.5 });
  ico(g, 0.17, 0, '#e6b34a', 0, wallTop + 7.95, 0);
  return g;
}

function createSilo() {
  const g = new THREE.Group();
  g.name = 'silo';
  const cream = '#ece4d2';
  const red = '#b8372b';
  const tin = '#8d989c';
  const stone = '#a99a85';
  const wood = '#7d5f42';

  cyl(g, 3.55, 3.72, 0.55, 12, stone, 0, 0.275, 0);
  cyl(g, 3.0, 3.2, 11, 12, cream, 0, 0.55 + 5.5, 0);
  cyl(g, 3.145, 3.19, 0.95, 12, red, 0, 4.15, 0);
  cyl(g, 3.05, 3.095, 0.95, 12, red, 0, 9.25, 0);
  // SphereGeometry dome on top.
  part(g, new THREE.SphereGeometry(3.02, 12, 6, 0, TAU, 0, Math.PI / 2), tin, 0, 11.55, 0);
  ico(g, 0.3, 0, tin, 0, 14.72, 0);

  // Hatch door on the front (+Z).
  box(g, 1.3, 2.2, 0.14, '#f6efe0', 0, 1.75, 3.1);
  box(g, 0.92, 1.8, 0.16, '#8f2c23', 0, 1.7, 3.18);
  // Ladder up the front-right face.
  for (const sx of [-0.34, 0.34]) {
    box(g, 0.08, 10.2, 0.08, wood, 0.95 + sx, 6.3, 3.22);
  }
  for (let k = 0; k < 6; k++) {
    box(g, 0.76, 0.07, 0.07, wood, 0.95, 2.2 + k * 1.65, 3.24);
  }
  return g;
}

function createFarmhouse(kit) {
  const g = kit.createGableBuilding({
    width: 9,
    height: 3.2,
    depth: 6.4,
    wall: '#f4e8cf',
    roof: '#8c4a3b',
    trim: '#c9b79f',
    door: '#3f6b4f',
    windows: 2,
    roofHeight: 2.1,
    chimney: true,
  });
  g.name = 'farmhouse';
  const white = '#f6efe0';
  const wood = '#b98f63';
  const deckY = 0.4;
  // Porch deck, posts, railing, roof and steps along the front (+Z).
  box(g, 8.4, 0.32, 2.3, wood, 0, deckY, 3.2 + 1.15, {});
  box(g, 8.6, 0.12, 2.5, '#a67d54', 0, deckY - 0.2, 3.2 + 1.15, {});
  for (const px of [-4.0, -1.35, 1.35, 4.0]) {
    box(g, 0.16, 2.62, 0.16, white, px, deckY + 0.16 + 1.31, 5.32);
  }
  // Porch roof, gently tilted toward the yard.
  box(g, 8.9, 0.14, 2.75, '#8c4a3b', 0, deckY + 2.98, 3.2 + 1.2, { rx: 0.17 });
  // Railings (left/right of the steps, plus sides).
  box(g, 2.55, 0.5, 0.09, white, -2.67, deckY + 0.98, 5.28);
  box(g, 2.55, 0.5, 0.09, white, 2.67, deckY + 0.98, 5.28);
  box(g, 0.09, 0.5, 2.0, white, -4.0, deckY + 0.98, 4.35);
  box(g, 0.09, 0.5, 2.0, white, 4.0, deckY + 0.98, 4.35);
  // Steps.
  box(g, 2.5, 0.22, 0.75, '#c9b79f', 0, deckY - 0.06, 3.2 + 2.5);
  box(g, 2.7, 0.16, 0.65, '#bdab92', 0, deckY - 0.26, 3.2 + 3.0);
  // Flower boxes under the front windows.
  for (const wx of [-2.6, 2.6]) {
    box(g, 1.1, 0.24, 0.34, '#8a5a3c', wx, 1.34, 3.35);
    ico(g, 0.2, 0, '#e8615a', wx - 0.3, 1.56, 3.36);
    ico(g, 0.2, 0, '#f2c230', wx + 0.05, 1.6, 3.36);
    ico(g, 0.18, 0, '#f08aa8', wx + 0.34, 1.55, 3.36);
  }
  return g;
}

function createWindmill() {
  const g = new THREE.Group();
  g.name = 'windmill';
  const stone = '#a89886';
  const cream = '#f0e5ca';
  const red = '#b8372b';
  const wood = '#7c5638';

  cyl(g, 3.0, 3.5, 1.3, 8, stone, 0, 0.65, 0, { ry: Math.PI / 8 });
  cyl(g, 1.35, 2.55, 9.5, 8, cream, 0, 1.3 + 4.75, 0, { ry: Math.PI / 8 });
  cyl(g, 2.02, 2.12, 0.8, 8, red, 0, 5.8, 0, { ry: Math.PI / 8 });
  cyl(g, 2.95, 2.72, 0.22, 8, wood, 0, 4.25, 0, { ry: Math.PI / 8 });
  cone(g, 1.78, 2.1, 8, red, 0, 10.8 + 1.05, 0, { ry: Math.PI / 8 });

  // Door + step + window on the tower front.
  box(g, 0.95, 1.75, 0.14, '#5f4630', 0, 2.65, 2.4);
  box(g, 1.4, 0.28, 0.8, stone, 0, 1.44, 2.95);
  box(g, 0.62, 0.82, 0.1, '#f6efe0', 0, 7.0, 1.86);
  box(g, 0.42, 0.62, 0.12, '#3c4e55', 0, 7.0, 1.9);

  // Tail pole + vane.
  box(g, 0.12, 0.12, 3.2, wood, 0, 11.35, -2.4);
  box(g, 1.45, 0.95, 0.1, red, 0, 11.55, -3.9);

  // Rotor: hub + 4 spars + 4 cream lattice sails (spins around local Z).
  const rotor = new THREE.Group();
  rotor.position.set(0, 10.95, 1.8);
  cyl(rotor, 0.38, 0.38, 1.0, 8, wood, 0, 0, 0.12, { rx: Math.PI / 2 });
  for (let k = 0; k < 4; k++) {
    const arm = new THREE.Group();
    arm.rotation.z = k * (Math.PI / 2);
    box(arm, 0.18, 4.75, 0.14, '#6b4a30', 0, 2.7, 0);
    box(arm, 1.45, 3.5, 0.08, '#f7efdc', 0.86, 3.05, -0.06);
    box(arm, 1.42, 0.09, 0.1, '#6b4a30', 0.86, 1.95, 0.0);
    box(arm, 1.42, 0.09, 0.1, '#6b4a30', 0.86, 2.85, 0.0);
    box(arm, 1.42, 0.09, 0.1, '#6b4a30', 0.86, 3.75, 0.0);
    rotor.add(arm);
  }
  g.add(rotor);
  g.userData.rotor = rotor;
  return g;
}

function createTractor() {
  const g = new THREE.Group();
  g.name = 'tractor';
  const green = '#3f7d3f';
  const greenDark = '#2f6332';
  const yellow = '#e6b84a';
  const tyre = '#2c2b29';
  const glass = '#9fc3cf';

  // Chassis + hood (facing +X).
  box(g, 3.1, 0.55, 1.2, greenDark, 0.2, 0.95, 0);
  box(g, 2.3, 1.05, 1.35, green, 0.55, 1.72, 0);
  box(g, 0.9, 1.15, 1.2, green, 1.55, 1.6, 0);
  box(g, 0.16, 0.9, 1.1, '#3a3f3a', 2.02, 1.6, 0);
  // Headlights.
  box(g, 0.12, 0.22, 0.26, '#f7e7a0', 2.0, 2.02, 0.36, { mat: { emissive: '#e0b040', emissiveIntensity: 0.5 } });
  box(g, 0.12, 0.22, 0.26, '#f7e7a0', 2.0, 2.02, -0.36, { mat: { emissive: '#e0b040', emissiveIntensity: 0.5 } });
  // Cab + roof + glass.
  box(g, 1.55, 1.55, 1.5, green, -0.55, 2.55, 0);
  box(g, 1.95, 0.16, 1.74, yellow, -0.55, 3.4, 0);
  box(g, 0.9, 0.72, 0.06, glass, -0.55, 2.7, 0.77);
  box(g, 0.9, 0.72, 0.06, glass, -0.55, 2.7, -0.77);
  box(g, 0.06, 0.72, 0.95, glass, 0.24, 2.7, 0);
  // Exhaust stack.
  cyl(g, 0.09, 0.11, 1.5, 6, '#4a4a48', 1.5, 2.9, 0.42);
  cyl(g, 0.14, 0.14, 0.14, 6, '#4a4a48', 1.5, 3.7, 0.42);
  // Rear wheels (big) + yellow hubs.
  for (const side of [-1, 1]) {
    cyl(g, 1.2, 1.2, 0.58, 12, tyre, -0.85, 1.2, side * 1.02, { rx: Math.PI / 2 });
    cyl(g, 0.58, 0.58, 0.62, 10, yellow, -0.85, 1.2, side * 1.04, { rx: Math.PI / 2 });
    // Front wheels (small).
    cyl(g, 0.7, 0.7, 0.42, 10, tyre, 1.55, 0.7, side * 0.86, { rx: Math.PI / 2 });
    cyl(g, 0.32, 0.32, 0.46, 8, yellow, 1.55, 0.7, side * 0.88, { rx: Math.PI / 2 });
  }
  // Seat.
  box(g, 0.22, 0.62, 0.55, '#5b4130', -0.35, 2.35, 0);
  return g;
}

function pushLegs(legItems, defs, cx, cz, ry, color, sx, sy, sz, lift = 0) {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  for (const [lx, lz] of defs) {
    legItems.push({
      x: cx + lx * c + lz * s,
      y: lift + sy / 2,
      z: cz - lx * s + lz * c,
      ry,
      sx, sy, sz,
      color,
    });
  }
}

function createCow(bodyColor, patchColor, opts = {}) {
  const g = new THREE.Group();
  const s = opts.scale ?? 1;
  if (opts.legItems && opts.at) {
    pushLegs(opts.legItems, [[0.72, 0.34], [0.72, -0.34], [-0.72, 0.34], [-0.72, -0.34]], opts.at.x, opts.at.z, opts.at.ry, bodyColor, 0.24 * s, 0.95 * s, 0.24 * s);
  }
  box(g, 2.3 * s, 1.1 * s, 1.0 * s, bodyColor, 0, 1.45 * s, 0);
  // Patches on top and flanks.
  box(g, 0.95 * s, 0.07 * s, 0.68 * s, patchColor, -0.42 * s, 2.02 * s, 0.08 * s);
  box(g, 0.62 * s, 0.52 * s, 0.07 * s, patchColor, 0.3 * s, 1.6 * s, 0.53 * s);
  box(g, 0.62 * s, 0.52 * s, 0.07 * s, patchColor, -0.35 * s, 1.5 * s, -0.53 * s);
  // Head, snout, ears, tail.
  box(g, 0.8 * s, 0.7 * s, 0.64 * s, bodyColor, 1.38 * s, 1.84 * s, 0);
  box(g, 0.32 * s, 0.38 * s, 0.48 * s, '#e9b6aa', 1.86 * s, 1.64 * s, 0);
  box(g, 0.16 * s, 0.16 * s, 1.05 * s, bodyColor, 1.24 * s, 2.22 * s, 0);
  box(g, 0.1 * s, 0.8 * s, 0.1 * s, bodyColor, -1.18 * s, 1.3 * s, 0.05 * s);
  return g;
}

function createGoat(color, opts = {}) {
  const g = new THREE.Group();
  if (opts.legItems && opts.at) {
    pushLegs(opts.legItems, [[0.3, 0.16], [0.3, -0.16], [-0.3, 0.16], [-0.3, -0.16]], opts.at.x, opts.at.z, opts.at.ry, color, 0.13, 0.6, 0.13);
  }
  box(g, 1.0, 0.56, 0.5, color, 0, 0.84, 0);
  box(g, 0.44, 0.36, 0.35, color, 0.64, 1.1, 0);
  cone(g, 0.06, 0.36, 5, '#d9c9a8', 0.58, 1.42, 0.12, { rz: 0.5 });
  cone(g, 0.06, 0.36, 5, '#d9c9a8', 0.58, 1.42, -0.12, { rz: 0.5 });
  box(g, 0.16, 0.2, 0.14, '#e6ded0', 0.85, 1.0, 0);
  box(g, 0.1, 0.26, 0.1, color, -0.55, 1.08, 0, { rz: -0.6 });
  return g;
}

function createDuck(color) {
  const g = new THREE.Group();
  const body = ico(g, 1, 0, color, 0, 0.2, 0);
  body.scale.set(0.4, 0.25, 0.27);
  ico(g, 0.17, 0, color, 0.36, 0.44, 0);
  box(g, 0.22, 0.08, 0.14, '#e8932f', 0.56, 0.4, 0);
  return g;
}

function createScarecrow() {
  const g = new THREE.Group();
  g.name = 'scarecrow';
  box(g, 0.16, 2.7, 0.16, '#7d5f42', 0, 1.35, 0);
  box(g, 2.0, 0.14, 0.14, '#7d5f42', 0, 2.05, 0);
  box(g, 0.95, 1.0, 0.34, '#c34a3a', 0, 1.95, 0);
  box(g, 0.42, 0.22, 0.36, '#e6b34a', -1.0, 2.04, 0);
  box(g, 0.42, 0.22, 0.36, '#e6b34a', 1.0, 2.04, 0);
  ico(g, 0.32, 0, '#e2c27a', 0, 2.72, 0);
  cone(g, 0.52, 0.46, 6, '#6b4a30', 0, 3.08, 0);
  cyl(g, 0.64, 0.64, 0.07, 8, '#6b4a30', 0, 2.92, 0);
  return g;
}

function createFlagMesh(color) {
  const pos = [];
  const col = [];
  const c = new THREE.Color(color);
  const a = new THREE.Vector3(0, 0, 0);
  const b = new THREE.Vector3(0, 1.05, 0);
  const d = new THREE.Vector3(1.8, 0.98, 0);
  const e = new THREE.Vector3(1.62, 0.08, 0);
  pushTri(pos, col, a, b, d, c);
  pushTri(pos, col, a, d, e, c);
  return finishGeo(pos, col, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }));
}

// ---------------------------------------------------------------------------
// Distant patchwork backdrop (below the landmass, on the ground plane)
// ---------------------------------------------------------------------------

function buildDistantPatchwork(coast, kit) {
  const pos = [];
  const col = [];
  const tones = ['#caa94e', '#d8bc60', '#7f9f4f', '#6f9246', '#9c7a4c', '#8a6741', '#a6b95c', '#b99a4a'];
  const cell = 62;
  const rng = kit.mulberry32(9917);
  for (let gx = -558; gx < 558; gx += cell) {
    for (let gz = -558; gz < 558; gz += cell) {
      const r = rng();
      if (r < 0.14) continue;
      const cx = gx + cell * 0.5;
      const cz = gz + cell * 0.5;
      if (kit.pointInPolygon(cx, cz, coast)) continue;
      if (kit.distToPolygonEdge(cx, cz, coast) < 50) continue;
      const w = cell - 5 - rng() * 9;
      const d = cell - 5 - rng() * 9;
      const tone = tones[Math.floor(rng() * tones.length)];
      addQuadXZ(pos, col, cx, cz, w, d, 0, -2.2, tone);
      const stripes = 3 + Math.floor(rng() * 3);
      for (let s = 0; s < stripes; s++) {
        const lz = -d / 2 + (d * (s + 0.5)) / stripes;
        const sc = new THREE.Color(tone).multiplyScalar(0.88 + 0.16 * rng());
        addQuadXZ(pos, col, cx, cz + lz, w * 0.95, (d / stripes) * 0.52, 0, -2.19, sc);
      }
    }
  }
  const mesh = finishGeo(pos, col, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  mesh.name = 'distant-patchwork';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

// ---------------------------------------------------------------------------
// Pond water (rippling low-poly surface)
// ---------------------------------------------------------------------------

const POND_Y = 0.06;

function createPondWater(cx, cz, rx, rz, rng) {
  const segs = 18;
  const ringR = [0.45, 0.78, 1.0];
  const maskR = [0.45, 0.75, 1.0];
  const jitter = [];
  for (let s = 0; s < segs; s++) jitter.push(0.92 + rng() * 0.16);
  const P = (ring, s) => {
    const a = ((s % segs) / segs) * TAU + ring * 0.11;
    const rf = ringR[ring] * jitter[s % segs];
    return { x: cx + Math.cos(a) * rx * rf, z: cz + Math.sin(a) * rz * rf, m: maskR[ring] };
  };
  const pos = [];
  const col = [];
  const masks = [];
  const tones = ['#4f9fc6', '#5aaacf', '#4594bd', '#63b2d5', '#4a9ac2'];
  const addTri = (a, b, c, color, k) => {
    const cc = new THREE.Color(color).multiplyScalar(0.96 + 0.08 * ((k * 37) % 5) / 5);
    pos.push(a.x, POND_Y, a.z, b.x, POND_Y, b.z, c.x, POND_Y, c.z);
    for (let i = 0; i < 3; i++) col.push(cc.r, cc.g, cc.b);
    masks.push(a.m ?? 0.35, b.m ?? 0.35, c.m ?? 0.35);
  };
  const center = { x: cx, z: cz, m: 0.35 };
  for (let s = 0; s < segs; s++) {
    addTri(center, P(0, s + 1), P(0, s), tones[s % tones.length], s);
  }
  for (let ring = 0; ring < 2; ring++) {
    for (let s = 0; s < segs; s++) {
      const A = P(ring, s);
      const B = P(ring, s + 1);
      const C = P(ring + 1, s + 1);
      const D = P(ring + 1, s);
      addTri(A, C, D, tones[(s + ring + 1) % tones.length], s + ring * 7);
      addTri(A, B, C, tones[(s + ring + 3) % tones.length], s + ring * 11 + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }),
  );
  mesh.name = 'pond-water';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  const update = (time) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      p.setY(i, POND_Y + Math.sin(time * 1.5 + x * 0.85 + z * 0.65) * 0.042 * masks[i]);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return { mesh, update };
}

// ---------------------------------------------------------------------------
// Track definition
// ---------------------------------------------------------------------------

export default {
  id: 'farms',
  name: 'Barnyard Bend',
  themeLabel: 'Farms · Countryside',
  shortLabel: 'Farms',
  blurb: 'A sunny country loop past the red barn, windmill, crop fields and duck pond.',
  seed: 20261218,
  controlPoints: CONTROL_POINTS,
  palette: {
    sky: '#a9d6ee',
    fog: { color: '#c9e3e2', near: 285, far: 800 },
    hemi: { sky: '#fff4d8', ground: '#8a9a5a', intensity: 1.42 },
    sun: { color: '#fff0cf', intensity: 2.8 },
    offroadLabel: 'GRASS',
    track: {
      asphalt: '#5b5854',
      runoffA: '#bd8e5b',
      runoffB: '#b08250',
      edgeLine: '#f7eedb',
      cream: '#f7eedb',
      wallPattern: ['#f5ead0', '#f5ead0', '#b8372b', '#f5ead0', '#e6b34a', '#f5ead0', '#b8372b', '#f5ead0', '#6c9a45', '#f5ead0', '#e6b34a', '#f5ead0', '#f5ead0', '#b8372b'],
      wallInner: '#ecdcc0',
      wallOuter: '#d7c29c',
      checkerDark: '#3a2f29',
      postA: '#b8372b',
      postB: '#f7eedb',
      finial: '#e6b34a',
      flagColors: ['#c0392b', '#f7eedb', '#e6b34a', '#6c9a45', '#f7eedb'],
    },
    minimap: {
      bg: 'rgba(232, 240, 214, 0.85)',
      land: '#a7c96b',
      shoulder: '#c09260',
      road: '#575350',
      start: '#fff7e6',
    },
  },
  camera: { menuFocus: { x: 4, z: 10 }, menuRadius: 192, menuHeight: 140 },

  buildWorld(track, kit) {
    const rand = kit.rand;
    const group = kit.group;
    const baseMin = MIN_FROM_TRACK;

    // ---- 1. Landmass, sky backdrop and distant field patchwork ------------
    const land = kit.createLandmass(track, {
      margin: 32,
      marginWaves: 4.2,
      topColor: '#7fb455',
      capBand: '#b98a56',
      rockBand: '#8c6a48',
      rockDark: '#76563a',
      cliffDrop: -3,
      capHeight: -1.2,
      cliffOut: 1.5,
      seed: 4242,
    });
    group.add(land.group);
    const coast = land.coast;
    kit.setCoast(coast);

    const ground = kit.createGroundPlane({
      size: 1300,
      segments: 36,
      colorA: '#8fb45c',
      colorB: '#cfb161',
      y: -2.3,
      seed: 19,
    });
    group.add(ground);
    group.add(buildDistantPatchwork(coast, kit));

    // ---- 2. Placement validation helpers -----------------------------------
    const zones = [];
    const heroZones = [];
    const fieldRects = [];
    const corridorClear = (x, z, margin) => kit.distToCenterline(track, x, z) >= baseMin + margin;
    const coastClear = (x, z, pad = 3) => kit.pointInPolygon(x, z, coast) && kit.distToPolygonEdge(x, z, coast) >= pad;
    const inZones = (list, x, z, pad = 0) => {
      for (const zn of list) if (Math.hypot(x - zn.x, z - zn.z) < zn.r + pad) return true;
      return false;
    };
    const addZone = (x, z, r, hero = false) => {
      const zn = { x, z, r };
      zones.push(zn);
      if (hero) heroZones.push(zn);
      return zn;
    };
    const localToWorld = (cx, cz, rot, lx, lz) => ({
      x: cx + lx * Math.cos(rot) + lz * Math.sin(rot),
      z: cz - lx * Math.sin(rot) + lz * Math.cos(rot),
    });
    const rectFits = (cx, cz, w, d, rot, margin, coastPad, n = 4) => {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const lx = (i / (n - 1) - 0.5) * w;
          const lz = (j / (n - 1) - 0.5) * d;
          const p = localToWorld(cx, cz, rot, lx, lz);
          if (!corridorClear(p.x, p.z, margin)) return false;
          if (!coastClear(p.x, p.z, coastPad)) return false;
          if (inZones(zones, p.x, p.z, 0)) return false;
        }
      }
      return true;
    };
    const pointInField = (f, x, z, pad = 0) => {
      const dx = x - f.x;
      const dz = z - f.z;
      const c = Math.cos(f.rot);
      const s = Math.sin(f.rot);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      return Math.abs(lx) <= f.w / 2 + pad && Math.abs(lz) <= f.d / 2 + pad;
    };

    const gPos = [];
    const gCol = [];
    const groundRng = kit.mulberry32(5521);
    const addGroundBlob = (x, z, rx, rz, y, color, jitter = 0.16, segs = 12) => {
      addBlobXZ(gPos, gCol, x, z, rx, rz, y, color, groundRng, segs, jitter);
    };

    // ---- 3. Hero landmarks (positions verified against the track corridor) --
    const landmark = { x: 10, z: 2 };

    // 3a. Red barn.
    if (corridorClear(landmark.x, landmark.z, 18) && coastClear(landmark.x, landmark.z, 5)) {
      const barn = createBarn();
      barn.position.set(landmark.x, 0, landmark.z);
      barn.rotation.y = -0.1;
      group.add(barn);
      addZone(landmark.x, landmark.z, 13.5, true);
    }

    // 3b. Silo.
    if (corridorClear(27, -6, 9) && coastClear(27, -6, 5)) {
      const silo = createSilo();
      silo.position.set(27, 0, -6);
      silo.rotation.y = 0.22;
      group.add(silo);
      addZone(27, -6, 7.6, true);
    }

    // 3c. Farmhouse with porch.
    if (corridorClear(-18, 10, 11) && coastClear(-18, 10, 5)) {
      const house = createFarmhouse(kit);
      house.position.set(-18, 0, 10);
      house.rotation.y = 0.08;
      group.add(house);
      addZone(-18, 10, 10.2, true);
    }

    // 3d. Tractor (idles in the yard).
    let tractor = null;
    if (corridorClear(-2, 23, 6) && coastClear(-2, 23, 5)) {
      tractor = createTractor();
      tractor.position.set(-2, 0, 23);
      tractor.rotation.y = 1.0;
      group.add(tractor);
      addZone(-2, 23, 5.2, true);
    }

    // 3e. Windmill (rotating sails).
    let windmill = null;
    if (corridorClear(-46, -2, 10) && coastClear(-46, -2, 5)) {
      windmill = createWindmill();
      windmill.position.set(-46, 0, -2);
      windmill.rotation.y = 1.85;
      group.add(windmill);
      addZone(-46, -2, 8.8, true);
    }

    // 3f. Pond basin rim (water mesh built below).
    const pond = { x: -44, z: 78, rx: 11.4, rz: 8.4 };
    let pondWater = null;
    if (corridorClear(pond.x, pond.z, 16.5) && coastClear(pond.x, pond.z, 6)) {
      addZone(pond.x, pond.z, 15.4, true);
      addGroundBlob(pond.x, pond.z, 13.3, 10.2, 0.012, '#9d7c52', 0.05, 16);
      addGroundBlob(pond.x, pond.z, 12.2, 9.25, 0.022, '#c4a678', 0.04, 16);
      pondWater = createPondWater(pond.x, pond.z, pond.rx, pond.rz, groundRng);
      group.add(pondWater.mesh);
    }

    // 3g. Paddock rectangle.
    const paddock = { x1: 26, z1: 30, x2: 64, z2: 72, gateZ: 52 };
    let paddockOk = true;
    for (const [px, pz] of [[paddock.x1, paddock.z1], [paddock.x2, paddock.z1], [paddock.x2, paddock.z2], [paddock.x1, paddock.z2], [paddock.x2, (paddock.z1 + paddock.z2) / 2]]) {
      if (!corridorClear(px, pz, 14.5) || !coastClear(px, pz, 4)) paddockOk = false;
    }
    const paddockCx = (paddock.x1 + paddock.x2) / 2;
    const paddockCz = (paddock.z1 + paddock.z2) / 2;
    if (paddockOk) addZone(paddockCx, paddockCz, 30, true);

    // 3h. Orchard grid.
    const orchard = { x: -60, z: -54, w: 28, d: 24 };
    let orchardOk = rectFits(orchard.x, orchard.z, orchard.w, orchard.d, 0, 16, 4.5, 4);
    if (orchardOk) addZone(orchard.x, orchard.z, 21, true);

    // Dirt yard, lanes and flagpoles (reserve small zones so auto-fields leave them clear).
    if (corridorClear(8, 9, 16) && coastClear(8, 9, 5)) addGroundBlob(8, 9, 17, 13, 0.014, '#b98f5e', 0.14, 14);
    if (corridorClear(27, -3, 8) && coastClear(27, -3, 5)) addGroundBlob(27, -3, 8.5, 7, 0.015, '#b48a59', 0.16, 12);
    if (corridorClear(24, 52, 14)) addGroundBlob(24, 52, 5, 4.2, 0.015, '#b48a59', 0.16, 10);
    const laneA = [{ x: 4, z: 24 }, { x: 12, z: 34 }, { x: 19, z: 43 }, { x: 25, z: 51 }];
    const laneB = [{ x: 4, z: 24 }, { x: -8, z: 36 }, { x: -20, z: 50 }, { x: -29, z: 62 }, { x: -37, z: 71 }];
    let laneOk = true;
    for (const p of [...laneA, ...laneB]) {
      if (!corridorClear(p.x, p.z, 15) || !coastClear(p.x, p.z, 4)) laneOk = false;
    }
    if (laneOk) {
      addPathXZ(gPos, gCol, laneA, 2.7, 0.018, '#c49a69', groundRng);
      addPathXZ(gPos, gCol, laneB, 2.5, 0.018, '#bf9666', groundRng);
      for (const p of [...laneA, ...laneB]) addZone(p.x, p.z, 3.2, false);
    }
    const flagDefs = [
      { x: -6, z: 14, base: 0.5, color: '#c0392b', phase: 0.3 },
      { x: 23, z: 57, base: 1.1, color: '#e6b34a', phase: 2.1 },
      { x: -39, z: 4, base: 0.2, color: '#6c9a45', phase: 4.0 },
    ];
    for (const f of flagDefs) addZone(f.x, f.z, 2.4, false);

    // 3i. Sunflower patches.
    const sunPatches = [
      { x: -73, z: 70, w: 11, d: 13, rot: 0.12 },
      { x: 4, z: -66, w: 18, d: 11, rot: 0 },
    ].filter((p) => rectFits(p.x, p.z, p.w, p.d, p.rot, 14.5, 4, 4));
    for (const p of sunPatches) addZone(p.x, p.z, Math.hypot(p.w, p.d) / 2 + 1.6, true);

    // ---- 4. Crop fields: hand-placed infield plots + auto outer strip fields --
    const fields = [];
    const addField = (f) => {
      fields.push(f);
      fieldRects.push(f);
      addZone(f.x, f.z, Math.hypot(f.w, f.d) / 2 + 1.2, false);
    };
    const handFields = [
      { type: 'corn', x: 56, z: -34, w: 38, d: 34, rot: 0 },
      { type: 'wheat', x: -61, z: 36, w: 40, d: 36, rot: 0 },
      { type: 'plough', x: -2, z: 63, w: 30, d: 32, rot: 0 },
      { type: 'wheat', x: -24, z: -52, w: 24, d: 22, rot: 0 },
    ];
    for (const f of handFields) {
      if (rectFits(f.x, f.z, f.w, f.d, f.rot, 16.5, 4.5, 4)) addField(f);
    }
    // Auto-placed strip fields along the outer farmland ring, aligned to the nearby track heading.
    const autoSpecs = [
      { type: 'plough', w: 24, d: 10 },
      { type: 'wheat', w: 26, d: 11 },
      { type: 'corn', w: 24, d: 10 },
      { type: 'wheat', w: 22, d: 10 },
      { type: 'plough', w: 20, d: 9 },
      { type: 'corn', w: 20, d: 9 },
    ];
    for (const spec of autoSpecs) {
      for (let t = 0; t < 360; t++) {
        const x = lerp(track.bounds.minX - 32, track.bounds.maxX + 32, rand());
        const z = lerp(track.bounds.minZ - 32, track.bounds.maxZ + 32, rand());
        const near = track.nearest(x, z);
        const rot = Math.atan2(-near.tz, near.tx) + (rand() < 0.5 ? Math.PI : 0);
        if (!rectFits(x, z, spec.w, spec.d, rot, 16.5, 4.2, 4)) continue;
        addField({ type: spec.type, x, z, w: spec.w, d: spec.d, rot });
        break;
      }
    }

    // ---- 5. Build crop fields (merged bases + instanced crop rows) ----------
    const FIELD_STYLE = {
      wheat: { base: '#b8913f', rim: '#6f5638', step: 1.55, thick: 0.95, h: 0.46, colors: ['#e3bd4e', '#d9ae3f', '#edc95e', '#dfb648'] },
      corn: { base: '#6b5537', rim: '#5c4933', step: 1.75, thick: 0.62, h: 0.86, colors: ['#3f7e3a', '#4a8c42', '#356d33', '#529648'] },
      plough: { base: '#6f4b2e', rim: '#58402c', step: 1.35, thick: 0.64, h: 0.26, colors: ['#8c633d', '#7d5734', '#9a7148', '#845c38'] },
    };
    const rowItems = { wheat: [], corn: [], plough: [] };
    for (const f of fields) {
      const st = FIELD_STYLE[f.type];
      addQuadXZ(gPos, gCol, f.x, f.z, f.w + 1.5, f.d + 1.5, f.rot, 0.012, st.rim);
      addQuadXZ(gPos, gCol, f.x, f.z, f.w, f.d, f.rot, 0.018, st.base);
      const rows = Math.max(2, Math.floor((f.d - 2.2) / st.step));
      const span = (rows - 1) * st.step;
      for (let r = 0; r < rows; r++) {
        const lz = -span / 2 + r * st.step + (rand() - 0.5) * 0.14;
        const len = f.w - 2.1 - rand() * 0.7;
        const lx = (rand() - 0.5) * 0.25;
        const p = localToWorld(f.x, f.z, f.rot, lx, lz);
        const h = st.h * (0.9 + rand() * 0.2);
        rowItems[f.type].push({
          x: p.x, y: 0.02 + h / 2, z: p.z,
          ry: f.rot,
          sx: len, sy: h, sz: st.thick * (0.92 + rand() * 0.16),
          color: st.colors[Math.floor(rand() * st.colors.length)],
        });
      }
    }
    const rowGeo = new THREE.BoxGeometry(1, 1, 1);
    for (const type of ['wheat', 'corn', 'plough']) {
      if (!rowItems[type].length) continue;
      group.add(makeInstanced(rowGeo, rowItems[type], { name: `crop-rows-${type}` }));
    }

    // ---- 6. Paddock fences, farmhouse picket fence --------------------------
    const postItems = [];
    const railItems = [];
    const postKeys = new Set();
    const addFence = (points, style) => {
      const isPicket = style === 'picket';
      const spacing = isPicket ? 0.48 : 3.0;
      const postH = isPicket ? 0.95 : 1.25;
      const postCol = isPicket ? '#f6efe0' : '#7d5a3b';
      const railCol = isPicket ? '#e9e1cf' : '#9a744b';
      const railHeights = isPicket ? [0.3, 0.72] : [0.46, 0.92];
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.hypot(dx, dz) || 1;
        const n = Math.max(1, Math.round(len / spacing));
        for (let k = 0; k < n; k++) {
          const t = k / n;
          const x = a.x + dx * t;
          const z = a.z + dz * t;
          const key = `${Math.round(x * 4)},${Math.round(z * 4)}`;
          if (postKeys.has(key)) continue;
          postKeys.add(key);
          const jx = isPicket ? 0 : (rand() - 0.5) * 0.06;
          postItems.push({
            x: x + jx, y: postH / 2, z: z + jx, ry: rand() * 0.3,
            sx: isPicket ? 0.09 : 0.17, sy: postH, sz: isPicket ? 0.08 : 0.17,
            color: postCol,
          });
        }
        const ry = Math.atan2(-dz, dx);
        for (const rh of railHeights) {
          railItems.push({
            x: (a.x + b.x) / 2, y: rh, z: (a.z + b.z) / 2, ry,
            sx: len + 0.12, sy: isPicket ? 0.07 : 0.1, sz: isPicket ? 0.07 : 0.09,
            color: railCol,
          });
        }
      }
    };
    if (paddockOk) {
      const gz1 = paddock.gateZ - 1.5;
      const gz2 = paddock.gateZ + 1.5;
      addFence([
        { x: paddock.x1, z: gz1 }, { x: paddock.x1, z: paddock.z1 }, { x: paddock.x2, z: paddock.z1 },
        { x: paddock.x2, z: paddock.z2 }, { x: paddock.x1, z: paddock.z2 }, { x: paddock.x1, z: gz2 },
      ], 'wood');
      // Thicker gate posts.
      for (const gz of [gz1, gz2]) {
        postItems.push({ x: paddock.x1, y: 0.82, z: gz, sx: 0.28, sy: 1.64, sz: 0.28, color: '#6d4c30' });
      }
    }
    // Picket fence around the farmhouse front garden (with a gate gap).
    if (corridorClear(-17, 19, 15) && coastClear(-17, 19, 5)) {
      addFence([{ x: -25, z: 16 }, { x: -25, z: 22 }, { x: -20.5, z: 22 }], 'picket');
      addFence([{ x: -17.3, z: 22 }, { x: -9, z: 22 }, { x: -9, z: 16 }], 'picket');
    }
    // Split-rail enclosure around the orchard.
    if (orchardOk) {
      addFence([
        { x: orchard.x - 15.4, z: orchard.z - 13.4 }, { x: orchard.x + 15.4, z: orchard.z - 13.4 },
        { x: orchard.x + 15.4, z: orchard.z + 13.4 }, { x: orchard.x - 15.4, z: orchard.z + 13.4 },
        { x: orchard.x - 15.4, z: orchard.z - 13.4 },
      ], 'wood');
    }
    if (postItems.length) {
      const unitBox = new THREE.BoxGeometry(1, 1, 1);
      group.add(makeInstanced(unitBox, postItems, { name: 'fence-posts' }));
      group.add(makeInstanced(unitBox, railItems, { name: 'fence-rails' }));
    }

    // ---- 7. Paddock props + animals -----------------------------------------
    if (paddockOk) {
      // Water trough.
      const trough = new THREE.Group();
      box(trough, 3.0, 0.62, 1.05, '#8e9698', 0, 0.31, 0);
      box(trough, 2.7, 0.08, 0.78, '#5aa9c9', 0, 0.6, 0);
      trough.position.set(55, 0, 35.6);
      trough.rotation.y = 0.05;
      group.add(trough);

      const cowDefs = [
        { x: 38, z: 51, ry: 0.7, body: '#f4f0e6', patch: '#2f2d2b', s: 1.0 },
        { x: 52, z: 47, ry: -1.2, body: '#f4f0e6', patch: '#2f2d2b', s: 0.94 },
        { x: 45, z: 63, ry: 2.3, body: '#9c6b43', patch: '#f0e6d2', s: 1.04 },
        { x: 57, z: 63, ry: 0.25, body: '#e3c99a', patch: '#8a6542', s: 0.9 },
      ];
      const legItems = [];
      for (const d of cowDefs) {
        const cow = createCow(d.body, d.patch, { scale: d.s, legItems, at: d });
        cow.position.set(d.x, 0, d.z);
        cow.rotation.y = d.ry;
        group.add(cow);
      }
      const goatDefs = [
        { x: 31.5, z: 67, ry: 0.6, color: '#f1ece0' },
        { x: 34.6, z: 65, ry: 2.2, color: '#d7cfc0' },
        { x: 36.2, z: 68.4, ry: -0.5, color: '#a88662' },
        { x: 30.8, z: 61, ry: 1.4, color: '#f1ece0' },
      ];
      for (const d of goatDefs) {
        const goat = createGoat(d.color, { legItems, at: d });
        goat.position.set(d.x, 0, d.z);
        goat.rotation.y = d.ry;
        group.add(goat);
      }
      if (legItems.length) {
        group.add(makeInstanced(new THREE.BoxGeometry(1, 1, 1), legItems, { name: 'paddock-legs' }));
      }
    }

    // ---- 8. Orchard + scattered trees (instanced) ---------------------------
    const treeItems = [];
    const appleItems = [];
    const appleGeo = new THREE.IcosahedronGeometry(0.18, 0);
    const addTree = (x, z, s, kind) => {
      const tones = kind === 'orchard'
        ? ['#4f9a44', '#5fae4f', '#458f3f', '#6cbb57']
        : ['#4c9642', '#5dab4e', '#3f873c', '#6ab556', '#86b54c'];
      const trunkS = s;
      const csx = s * (0.92 + rand() * 0.2);
      const csy = s * (0.82 + rand() * 0.16);
      const csz = s * (0.92 + rand() * 0.2);
      treeItems.push({ x, y: 0, z, ry: rand() * TAU, sx: trunkS, sy: trunkS * (0.95 + rand() * 0.15), sz: trunkS, color: '#7a5a3c' });
      const canopy = {
        x, y: 2.4 * trunkS + 1.5 * csy, z, ry: rand() * TAU,
        sx: csx, sy: csy, sz: csz,
        color: tones[Math.floor(rand() * tones.length)],
      };
      treeItems.push(canopy);
      if (kind === 'orchard') {
        const rr = 2.0 * ((csx + csz) / 2) * 0.88;
        for (let k = 0; k < 5; k++) {
          const a = rand() * TAU;
          const el = (rand() - 0.2) * 1.5;
          appleItems.push({
            x: x + Math.cos(a) * Math.cos(el) * rr,
            y: canopy.y + Math.sin(el) * rr * 0.9,
            z: z + Math.sin(a) * Math.cos(el) * rr,
            s: 0.85 + rand() * 0.4,
            color: rand() < 0.5 ? '#d8402f' : '#e6593c',
          });
        }
      }
    };
    if (orchardOk) {
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 4; j++) {
          const x = orchard.x - 14 + i * 7 + (rand() - 0.5) * 0.9;
          const z = orchard.z - 12 + j * 8 + (rand() - 0.5) * 0.9;
          addTree(x, z, 0.85 + rand() * 0.2, 'orchard');
        }
      }
    }
    // A few hand-picked shade trees in the home paddock / yard edges.
    const handTreeSpots = [[-31, 0, 1.3], [-6, -16, 1.24], [27, 20, 1.2], [-30, 25, 1.35], [16, 28, 1.16]];
    for (const [x, z, s] of handTreeSpots) {
      if (zones.some((zn) => Math.hypot(x - zn.x, z - zn.z) < zn.r)) continue;
      if (!corridorClear(x, z, 17) || !coastClear(x, z, 4)) continue;
      addTree(x, z, s, 'wild');
    }

    // ---- 9. Sunflower patches (instanced stems, petals, centres) ------------
    const stemItems = [];
    const petalItems = [];
    const centerItems = [];
    for (const p of sunPatches) {
      const cols = Math.max(3, Math.floor((p.w - 1.2) / 1.5));
      const rows = Math.max(3, Math.floor((p.d - 1.2) / 1.5));
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          if (rand() < 0.07) continue;
          const lx = -((cols - 1) * 1.5) / 2 + i * 1.5 + (rand() - 0.5) * 0.5;
          const lz = -((rows - 1) * 1.5) / 2 + j * 1.5 + (rand() - 0.5) * 0.5;
          const q = localToWorld(p.x, p.z, p.rot, lx, lz);
          const h = 1.55 + rand() * 0.6;
          const tiltX = 0.45 + rand() * 0.25;
          const tiltZ = (rand() - 0.5) * 0.4;
          const faceRy = p.rot + (rand() - 0.5) * 0.5;
          stemItems.push({ x: q.x, y: 0, z: q.z, sx: 1, sy: h, sz: 1, ry: rand() * TAU, color: rand() < 0.5 ? '#5f8f3f' : '#6fa04a' });
          const hx = q.x + Math.sin(tiltX) * 0.05;
          const hz = q.z + Math.cos(faceRy) * 0.12;
          petalItems.push({
            x: hx, y: h - 0.05, z: hz, rx: tiltX, ry: faceRy, rz: tiltZ,
            sx: 1, sy: 1, sz: 1,
            color: ['#f4c430', '#f7cf3f', '#eeab26', '#f2bd2c'][Math.floor(rand() * 4)],
          });
          centerItems.push({ x: hx, y: h - 0.01, z: hz, rx: tiltX, ry: faceRy, rz: tiltZ, s: 1, color: '#5b3d24' });
        }
      }
    }
    if (stemItems.length) {
      const stemGeo = new THREE.CylinderGeometry(0.055, 0.08, 1, 5);
      stemGeo.translate(0, 0.5, 0);
      group.add(makeInstanced(stemGeo, stemItems, { name: 'sunflower-stems' }));
      group.add(makeInstanced(new THREE.CylinderGeometry(0.5, 0.44, 0.1, 9), petalItems, { name: 'sunflower-petals' }));
      group.add(makeInstanced(new THREE.CylinderGeometry(0.24, 0.24, 0.13, 8), centerItems, { name: 'sunflower-centres' }));
    }

    // ---- 10. Scatter props via kit.placement (outside the track corridor) ---
    const placement = kit.placement(coast, zones);
    const place = (minMargin, minCoast, clearance, minFromAvoid, tries) =>
      placement.placePoint(baseMin + minMargin, minCoast, clearance, minFromAvoid, tries);

    // Scattered wild round trees.
    let wildTrees = 0;
    for (let i = 0; i < 34; i++) {
      const p = place(16.5, 4.2, 5.0, 3.0, 260);
      if (!p) continue;
      const s = 1.08 + rand() * 0.42;
      addTree(p.x, p.z, s, 'wild');
      wildTrees++;
    }
    // Instanced trunks & canopies (trunks and canopies are separate lists).
    {
      const trunks = treeItems.filter((_, i) => i % 2 === 0);
      const canopies = treeItems.filter((_, i) => i % 2 === 1);
      const trunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 2.4, 6);
      trunkGeo.translate(0, 1.2, 0);
      group.add(makeInstanced(trunkGeo, trunks, { name: 'tree-trunks' }));
      const canopyGeo = new THREE.IcosahedronGeometry(2.0, 1);
      group.add(makeInstanced(canopyGeo, canopies, { name: 'tree-canopies' }));
      if (appleItems.length) group.add(makeInstanced(appleGeo, appleItems, { name: 'orchard-apples' }));
    }

    // Hay bales (instanced, lying on their sides).
    const baleItems = [];
    const addBale = (x, z, y = 0.8, ry = 0, s = 1, rz = 0) => {
      baleItems.push({
        x, y: y * s, z, ry, rz: rz + (rand() - 0.5) * 0.15,
        sx: s, sy: s, sz: s,
        color: ['#e0b94f', '#d8ae43', '#e8c35c', '#d2a63e'][Math.floor(rand() * 4)],
      });
    };
    // Stack near the barn.
    addBale(21.5, 13.0, 0.8, 0.05);
    addBale(21.5, 14.75, 0.8, -0.04);
    addBale(23.25, 13.6, 0.8, 0.3);
    addBale(21.5, 13.9, 2.18, 0.1, 0.96);
    // Other hand-placed bales near field corners and inside the paddock.
    addBale(33, -12.5, 0.8, 0.4);
    addBale(-36.5, 56.5, 0.8, 1.1);
    addBale(-27, 41, 0.8, 0.2);
    if (paddockOk) {
      addBale(31.6, 38.6, 0.8, 0.08);
      addBale(32.8, 40.6, 0.8, 0.2);
    }
    for (let i = 0; i < 10; i++) {
      const p = place(14.8, 2.8, 3.0, 1.5, 150);
      if (p) addBale(p.x, p.z, 0.8, rand() * TAU, 0.85 + rand() * 0.25);
    }
    {
      const baleGeo = new THREE.CylinderGeometry(0.8, 0.8, 1.25, 10);
      baleGeo.rotateZ(Math.PI / 2);
      group.add(makeInstanced(baleGeo, baleItems, { name: 'hay-bales' }));
    }

    // Rocks (instanced) near the pond and scattered.
    const rockItems = [];
    if (pondWater) {
      const rockAngles = [0.4, 1.5, 2.9, 3.8, 4.9, 5.7];
      for (const a of rockAngles) {
        const f = 1.12 + rand() * 0.14;
        rockItems.push({
          x: pond.x + Math.cos(a) * 13.3 * f, y: 0.28, z: pond.z + Math.sin(a) * 10.2 * f,
          rx: rand() * 3, ry: rand() * 6, rz: rand() * 3,
          sx: 0.8 + rand() * 0.7, sy: 0.55 + rand() * 0.4, sz: 0.8 + rand() * 0.6,
          color: ['#9b9084', '#8a8074', '#ada293'][Math.floor(rand() * 3)],
        });
      }
    }
    for (let i = 0; i < 12; i++) {
      const p = place(14.5, 2.0, 2.2, 1.2, 120);
      if (!p) continue;
      const s = 0.6 + rand() * 0.9;
      rockItems.push({
        x: p.x, y: 0.26 * s, z: p.z, rx: rand() * 3, ry: rand() * 6, rz: rand() * 3,
        sx: s, sy: s * (0.55 + rand() * 0.4), sz: s * (0.85 + rand() * 0.3),
        color: ['#9b9084', '#8a8074', '#ada293', '#7e756a'][Math.floor(rand() * 4)],
      });
    }
    if (rockItems.length) {
      group.add(makeInstanced(new THREE.IcosahedronGeometry(0.72, 0), rockItems, { name: 'rocks' }));
    }

    // Bushes: scattered via placement + hedgerows hugging every field border.
    const bushSpots = [];
    for (let i = 0; i < 250; i++) {
      const p = place(14.0, 2.4, 1.35, 1.0, 110);
      if (!p) continue;
      bushSpots.push({ x: p.x, z: p.z, s: 0.68 + rand() * 0.72, hedge: false });
    }
    const hedgeOk = (f, x, z) => {
      if (!corridorClear(x, z, 14.2)) return false;
      if (!coastClear(x, z, 2.4)) return false;
      if (inZones(heroZones, x, z, -0.2)) return false;
      for (const other of fieldRects) if (pointInField(other, x, z, 0.45)) return false;
      return true;
    };
    for (const f of fieldRects) {
      const edges = [
        { ax: -f.w / 2, az: -f.d / 2, bx: f.w / 2, bz: -f.d / 2, nx: 0, nz: -1, len: f.w },
        { ax: f.w / 2, az: -f.d / 2, bx: f.w / 2, bz: f.d / 2, nx: 1, nz: 0, len: f.d },
        { ax: f.w / 2, az: f.d / 2, bx: -f.w / 2, bz: f.d / 2, nx: 0, nz: 1, len: f.w },
        { ax: -f.w / 2, az: f.d / 2, bx: -f.w / 2, bz: -f.d / 2, nx: -1, nz: 0, len: f.d },
      ];
      for (const e of edges) {
        const count = Math.max(2, Math.round(e.len / 2.15));
        for (let k = 0; k <= count; k++) {
          if (rand() < 0.22) continue;
          const t = k / count;
          const lx = lerp(e.ax, e.bx, t) + e.nx * (1.35 + rand() * 0.55);
          const lz = lerp(e.az, e.bz, t) + e.nz * (1.35 + rand() * 0.55);
          const q = localToWorld(f.x, f.z, f.rot, lx, lz);
          if (!hedgeOk(f, q.x, q.z)) continue;
          bushSpots.push({ x: q.x, z: q.z, s: 0.6 + rand() * 0.55, hedge: true });
        }
      }
    }
    {
      const bushTones = ['#5a9c44', '#67ad4f', '#4d8f3e', '#76ba58', '#88c45f', '#4a8a3c'];
      const hedgeTones = ['#4f9140', '#5da149', '#468636', '#69ab52'];
      const items = bushSpots.map((b) => ({
        x: b.x, y: 0.42 * b.s, z: b.z,
        rx: (rand() - 0.5) * 0.35, ry: rand() * TAU, rz: (rand() - 0.5) * 0.35,
        sx: b.s * (0.95 + rand() * 0.55), sy: b.s * (0.72 + rand() * 0.3), sz: b.s * (0.95 + rand() * 0.5),
        color: (b.hedge ? hedgeTones : bushTones)[Math.floor(rand() * (b.hedge ? hedgeTones.length : bushTones.length))],
      }));
      if (items.length) {
        group.add(makeInstanced(new THREE.IcosahedronGeometry(0.8, 0), items, { name: 'bushes' }));
      }
    }

    // Merged pasture variation blobs (placed through the helper, after bushes).
    // Margin/coast pads include the blob radius so the whole patch stays clear of the corridor and cliff.
    for (let i = 0; i < 44; i++) {
      const p = place(20.4, 6.0, 3.2, 1.2, 100);
      if (!p) continue;
      const tone = ['#88bc5d', '#74ab4f', '#93c667', '#6ea24a', '#9cc86f'][Math.floor(rand() * 5)];
      addGroundBlob(p.x, p.z, 2.2 + rand() * 2.3, 1.8 + rand() * 2.0, 0.008, tone, 0.2, 10);
    }

    // Finalize merged flat ground details (field rims/bases, pond banks, lanes, pasture patches).
    if (gPos.length) {
      const details = finishGeo(gPos, gCol, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }));
      details.name = 'ground-details';
      details.castShadow = false;
      details.receiveShadow = true;
      group.add(details);
    }

    // ---- 11. Pond life: reeds, lily pads, ducks, ripple rings ----------------
    const ducks = [];
    const rippleRings = [];
    if (pondWater) {
      // Reeds around the bank (denser on the north / west shore).
      const reedItems = [];
      for (let k = 0; k < 32; k++) {
        const a = (k / 32) * TAU + (rand() - 0.5) * 0.16;
        const denser = Math.cos(a) > 0.1 || Math.sin(a) < -0.2;
        if (!denser && rand() < 0.65) continue;
        const f = 0.94 + rand() * 0.1;
        const h = 0.85 + rand() * 0.65;
        reedItems.push({
          x: pond.x + Math.cos(a) * pond.rx * 1.03 * f,
          y: -0.05, z: pond.z + Math.sin(a) * pond.rz * 1.03 * f,
          ry: rand() * TAU, sx: 0.85 + rand() * 0.4, sy: h, sz: 0.85 + rand() * 0.4,
          rz: (rand() - 0.5) * 0.18,
          color: ['#5f8f3f', '#7a9a45', '#4f7f38', '#8a9a4d'][Math.floor(rand() * 4)],
        });
      }
      const reedGeo = new THREE.ConeGeometry(0.11, 1.5, 5);
      reedGeo.translate(0, 0.75, 0);
      group.add(makeInstanced(reedGeo, reedItems, { name: 'pond-reeds' }));

      // Lily pads + a few blossoms.
      const padItems = [];
      const lotusItems = [];
      for (let k = 0; k < 10; k++) {
        const a = rand() * TAU;
        const f = 0.25 + rand() * 0.55;
        const x = pond.x + Math.cos(a) * pond.rx * f;
        const z = pond.z + Math.sin(a) * pond.rz * f;
        const s = 0.7 + rand() * 0.55;
        padItems.push({ x, y: 0.085, z, ry: rand() * TAU, sx: s, sy: 1, sz: s, color: rand() < 0.5 ? '#3f8a4a' : '#4f9c52' });
        if (rand() < 0.45) {
          lotusItems.push({ x: x + 0.1, y: 0.13, z: z - 0.05, s: 0.8 + rand() * 0.4, color: rand() < 0.5 ? '#f4a9c4' : '#f7d2e0' });
        }
      }
      group.add(makeInstanced(new THREE.CylinderGeometry(0.5, 0.5, 0.035, 7), padItems, { name: 'lily-pads' }));
      if (lotusItems.length) group.add(makeInstanced(new THREE.IcosahedronGeometry(0.15, 0), lotusItems, { name: 'lotus-flowers' }));

      // Ducks drifting on slow circles.
      const duckDefs = [
        { color: '#f5f0e4', cx: -46, cz: 77, r: 3.4, speed: 0.22, phase: 0.3 },
        { color: '#f5f0e4', cx: -41, cz: 80, r: 2.3, speed: -0.28, phase: 1.9 },
        { color: '#b88c5c', cx: -46, cz: 75.5, r: 2.4, speed: 0.24, phase: 3.4 },
        { color: '#f5f0e4', cx: -40, cz: 75, r: 2.8, speed: 0.19, phase: 4.9 },
      ];
      for (const d of duckDefs) {
        const duck = createDuck(d.color);
        group.add(duck);
        ducks.push({ obj: duck, ...d });
      }
      // Expanding ripple rings on the surface.
      const ringDefs = [
        { x: -48.5, z: 77.2, offset: 0.0 },
        { x: -42.5, z: 81.2, offset: 0.35 },
        { x: -39.8, z: 76.2, offset: 0.7 },
      ];
      for (const rd of ringDefs) {
        const ringMat = new THREE.MeshBasicMaterial({ color: '#e6f5f9', transparent: true, opacity: 0.45, depthWrite: false });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.92, 18), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(rd.x, POND_Y + 0.075, rd.z);
        group.add(ring);
        rippleRings.push({ mesh: ring, mat: ringMat, offset: rd.offset });
      }
    }

    // ---- 12. Hand-placed props: flags, scarecrow, pond-side picket sign ------
    const flags = [];
    for (const fd of flagDefs) {
      if (!corridorClear(fd.x, fd.z, 14.5) || !coastClear(fd.x, fd.z, 4)) continue;
      // The gate flag sits just outside the paddock rail; skip if it would fall inside the paddock footprint.
      if (paddockOk && fd.x > paddock.x1 && fd.x < paddock.x2 && fd.z > paddock.z1 && fd.z < paddock.z2) continue;
      const pole = new THREE.Group();
      cyl(pole, 0.075, 0.1, 6.4, 6, '#f3ecdd', 0, 3.2, 0);
      ico(pole, 0.16, 0, '#e6b34a', 0, 6.55, 0);
      const flag = createFlagMesh(fd.color);
      flag.position.set(0.05, 5.15, 0);
      pole.add(flag);
      pole.position.set(fd.x, 0, fd.z);
      group.add(pole);
      flags.push({ flag, phase: fd.phase, base: fd.base });
    }

    if (fields.some((f) => f.type === 'corn' && !f.auto)) {
      const sc = createScarecrow();
      sc.position.set(47, 0, -27);
      sc.rotation.y = 0.4;
      if (corridorClear(47, -27, 18) && coastClear(47, -27, 4)) group.add(sc);
    }

    // ---- 13. Animation -------------------------------------------------------
    const update = (dt, time) => {
      if (windmill) windmill.userData.rotor.rotation.z = -time * 0.9 + Math.sin(time * 0.4) * 0.12;
      if (pondWater) pondWater.update(time);
      if (tractor) {
        tractor.position.y = Math.sin(time * 24) * 0.012;
        tractor.rotation.z = Math.sin(time * 24 + 1.1) * 0.003;
      }
      for (const d of ducks) {
        const a = d.phase + time * d.speed;
        const x = d.cx + Math.cos(a) * d.r;
        const z = d.cz + Math.sin(a) * d.r;
        const vx = -Math.sin(a) * d.speed;
        const vz = Math.cos(a) * d.speed;
        d.obj.position.set(x, POND_Y + 0.02 + Math.sin(time * 2.2 + d.phase) * 0.025, z);
        d.obj.rotation.y = Math.atan2(-vz, vx);
      }
      for (const r of rippleRings) {
        const f = (time * 0.3 + r.offset) % 1;
        const s = 0.45 + f * 2.9;
        r.mesh.scale.set(s, s, 1);
        r.mat.opacity = Math.min(1, f * 5) * (1 - f) * 0.5;
      }
      for (const f of flags) {
        f.flag.rotation.y = f.base + Math.sin(time * 2.8 + f.phase) * 0.35;
        f.flag.rotation.z = Math.sin(time * 3.3 + f.phase) * 0.06;
      }
    };
    kit.onUpdate(update);

    kit.setLandmark(landmark.x, landmark.z);
    return {
      group,
      coast,
      landmarkPos: { x: landmark.x, z: landmark.z },
      fields: fields.length,
      pond: pondWater ? { x: pond.x, z: pond.z, rx: pond.rx, rz: pond.rz } : null,
      wildTrees,
    };
  },
};
