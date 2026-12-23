import * as THREE from 'three';
import { WALL_OFFSET, WALL_THICKNESS } from './trackData.js';
import { clamp, lerp } from './track.js';

export { THREE, clamp, lerp };
export const MIN_FROM_TRACK = WALL_OFFSET + WALL_THICKNESS;

// ---------------------------------------------------------------------------
// Deterministic random + color / geometry helpers
// ---------------------------------------------------------------------------

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function shade(hex, factor) {
  return new THREE.Color(hex).multiplyScalar(factor);
}

export function flatMat(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
}

export function pushTri(positions, colors, a, b, c, color) {
  positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let k = 0; k < 3; k++) colors.push(color.r, color.g, color.b);
}

export function finishGeo(positions, colors, material) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (colors) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material ?? new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
}

export function convexHull(points) {
  const pts = points.slice().sort((a, b) => (a.x - b.x) || (a.z - b.z));
  const cross = (o, a, b) => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

export function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, zi = poly[i].z;
    const xj = poly[j].x, zj = poly[j].z;
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function distToPolygonEdge(x, z, poly) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j].x, az = poly[j].z;
    const bx = poly[i].x, bz = poly[i].z;
    const dx = bx - ax, dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / len2, 0, 1);
    const px = ax + dx * t, pz = az + dz * t;
    best = Math.min(best, Math.hypot(x - px, z - pz));
  }
  return best;
}

export function distToCenterline(track, x, z) {
  let best = Infinity;
  const test = (s) => {
    for (let i = 0; i < s.length; i += 2) {
      const dx = x - s[i].x, dz = z - s[i].z;
      const d = dx * dx + dz * dz;
      if (d < best) best = d;
    }
  };
  test(track.samples);
  if (track.forkBranch) test(track.forkBranch.samples);
  return Math.sqrt(best);
}

// ---------------------------------------------------------------------------
// Small mesh factories used by several themes
// ---------------------------------------------------------------------------

export function addBox(parent, w, h, d, color, x = 0, y = 0, z = 0, rotY = 0, extra = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flatMat(color, extra));
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addCylinder(parent, rTop, rBottom, h, segments, color, x = 0, y = 0, z = 0, extra = {}) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, segments), flatMat(color, extra));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addCone(parent, r, h, segments, color, x = 0, y = 0, z = 0, extra = {}) {
  const mesh = new THREE.Mesh(new THREE.ConeGeometry(r, h, segments), flatMat(color, extra));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Simple gabled house / barn. Returns a THREE.Group sitting on y = 0. */
export function createGableBuilding({
  width = 6,
  height = 3,
  depth = 4,
  wall = '#f7eede',
  roof = '#d75d45',
  trim = '#c9b79f',
  door = '#2e7b92',
  windows = 2,
  roofHeight = 1.7,
  chimney = true,
} = {}) {
  const g = new THREE.Group();
  const walls = flatMat(wall);
  const stone = flatMat(trim);
  const roofMat = flatMat(roof);
  const warm = new THREE.MeshLambertMaterial({ color: '#ffdf9a', emissive: '#f0a63a', emissiveIntensity: 0.35, flatShading: true });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.3, depth + 0.3), stone);
  plinth.position.y = 0.15;
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), walls);
  body.position.y = 0.3 + height / 2;
  g.add(plinth, body);

  const roofShape = new THREE.Shape();
  roofShape.moveTo(-depth / 2 - 0.25, 0);
  roofShape.lineTo(depth / 2 + 0.25, 0);
  roofShape.lineTo(0, roofHeight);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: width + 0.7, bevelEnabled: false });
  roofGeo.translate(0, 0, -(width + 0.7) / 2);
  roofGeo.rotateY(Math.PI / 2);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.position.y = 0.3 + height;
  g.add(roofMesh);

  if (chimney) {
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.3, 0.5), stone);
    chim.position.set(width * 0.26, 0.3 + height + roofHeight * 0.72, -depth * 0.16);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 0.64), roofMat);
    cap.position.set(chim.position.x, chim.position.y + 0.73, chim.position.z);
    g.add(chim, cap);
  }

  // Door + windows on the front (+Z).
  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, Math.min(1.7, height * 0.62), 0.14), flatMat(door));
  doorMesh.position.set(-width * 0.22, 0.3 + Math.min(1.7, height * 0.62) / 2, depth / 2 + 0.06);
  g.add(doorMesh);
  for (let k = 0; k < windows; k++) {
    const wx = windows === 1 ? width * 0.2 : lerp(0.04, width * 0.34, windows === 1 ? 0 : k / (windows - 1)) * width;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.78, 0.1), stone);
    frame.position.set(wx, 0.3 + height * 0.56, depth / 2 + 0.05);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.6, 0.13), warm);
    pane.position.set(wx, 0.3 + height * 0.56, depth / 2 + 0.06);
    g.add(frame, pane);
  }

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

export function createSandPatch(x, z, radius, color, seed = 0) {
  const segs = 10;
  const rng = mulberry32(seed + 17);
  const pts = [];
  for (let k = 0; k < segs; k++) {
    const a = (k / segs) * Math.PI * 2;
    const r = radius * (0.86 + 0.24 * rng());
    pts.push(new THREE.Vector3(x + Math.cos(a) * r, 0.014, z + Math.sin(a) * r));
  }
  const pos = [];
  const col = [];
  const c = new THREE.Color(color);
  for (let k = 1; k < segs - 1; k++) pushTri(pos, col, pts[0], pts[k + 1], pts[k], c);
  const mesh = finishGeo(pos, col, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  return mesh;
}

export function createRock(rand, radius, color, stretch = 1) {
  const geo = new THREE.IcosahedronGeometry(radius, 0);
  const p = geo.attributes.position;
  const seed = Math.floor(rand() * 1e6);
  for (let i = 0; i < p.count; i++) {
    const f = 0.78 + 0.4 * hash(i * 3.1 + seed);
    p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * stretch, p.getZ(i) * f);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, flatMat(color));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.rotation.y = rand() * Math.PI * 2;
  return mesh;
}

// ---------------------------------------------------------------------------
// Trees
// ---------------------------------------------------------------------------

const LEAF_T = [0, 0.16, 0.36, 0.6, 0.82, 1.0];

function leafPoint(t, side, length = 2.75) {
  const z = t * length;
  const y = Math.sin(Math.PI * t) * 0.62 - t * t * 1.18;
  const w = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.82)), 0.8) * 0.44;
  return new THREE.Vector3(side * w, y + (side === 0 ? 0.09 * Math.sin(Math.PI * t) : 0), z);
}

function addLeaf(pos, col, matrix, color) {
  const rings = LEAF_T.map((t) => [leafPoint(t, -1), leafPoint(t, 0), leafPoint(t, 1)]);
  const transformed = rings.map((ring) => ring.map((p) => p.clone().applyMatrix4(matrix)));
  for (let k = 0; k < LEAF_T.length - 1; k++) {
    const [l0, m0, r0] = transformed[k];
    const [l1, m1, r1] = transformed[k + 1];
    pushTri(pos, col, l0, m0, m1, color);
    pushTri(pos, col, l0, m1, l1, color);
    pushTri(pos, col, m0, r0, r1, color);
    pushTri(pos, col, m0, r1, m1, color);
  }
}

export function createPalm(rand, height = 6.2, opts = {}) {
  const g = new THREE.Group();
  const pos = [];
  const col = [];
  const trunkColBase = opts.trunk ?? '#a67a52';
  const rings = 5;
  const bend = 0.5 + rand() * 0.7;
  const leanDir = rand() * Math.PI * 2;
  const trunkPts = [];
  const trunkR = [];
  for (let k = 0; k <= rings; k++) {
    const t = k / rings;
    const offset = Math.pow(t, 2.0) * bend * 0.85;
    trunkPts.push(new THREE.Vector3(Math.cos(leanDir) * offset, t * height, Math.sin(leanDir) * offset));
    trunkR.push(lerp(0.34, 0.17, t));
  }
  const sides = 6;
  for (let k = 0; k < rings; k++) {
    const p0 = trunkPts[k], p1 = trunkPts[k + 1];
    const r0 = trunkR[k], r1 = trunkR[k + 1];
    for (let j = 0; j < sides; j++) {
      const a0 = (j / sides) * Math.PI * 2;
      const a1 = ((j + 1) / sides) * Math.PI * 2;
      const A = new THREE.Vector3(p0.x + Math.cos(a0) * r0, p0.y, p0.z + Math.sin(a0) * r0);
      const B = new THREE.Vector3(p0.x + Math.cos(a1) * r0, p0.y, p0.z + Math.sin(a1) * r0);
      const C = new THREE.Vector3(p1.x + Math.cos(a1) * r1, p1.y, p1.z + Math.sin(a1) * r1);
      const D = new THREE.Vector3(p1.x + Math.cos(a0) * r1, p1.y, p1.z + Math.sin(a0) * r1);
      const c = shade(trunkColBase, 0.86 + 0.22 * hash(k * 11 + j * 3 + Math.round(height * 10)));
      pushTri(pos, col, A, B, C, c);
      pushTri(pos, col, A, C, D, c);
    }
  }
  const trunkGeo = new THREE.BufferGeometry();
  trunkGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  trunkGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  trunk.castShadow = true;
  g.add(trunk);

  const crown = trunkPts[rings].clone();
  const leafPos = [];
  const leafCol = [];
  const leafTones = opts.tones ?? ['#3f9a4d', '#4cab59', '#358c46', '#57b35f'];
  const leafCount = opts.leafCount ?? 8;
  for (let k = 0; k < leafCount; k++) {
    const yaw = (k / leafCount) * Math.PI * 2 + rand() * 0.35;
    const m = new THREE.Matrix4();
    const pitch = new THREE.Matrix4().makeRotationX(-0.12 - rand() * 0.22);
    const roll = new THREE.Matrix4().makeRotationZ((rand() - 0.5) * 0.3);
    const scale = new THREE.Matrix4().makeScale(1, 1 + (rand() - 0.5) * 0.2, 0.82 + rand() * 0.34);
    const rotY = new THREE.Matrix4().makeRotationY(yaw);
    const trans = new THREE.Matrix4().makeTranslation(crown.x, crown.y, crown.z);
    m.copy(trans).multiply(rotY).multiply(pitch).multiply(roll).multiply(scale);
    const tone = shade(leafTones[k % leafTones.length], 0.93 + 0.12 * rand());
    addLeaf(leafPos, leafCol, m, tone);
  }
  const leafGeo = new THREE.BufferGeometry();
  leafGeo.setAttribute('position', new THREE.Float32BufferAttribute(leafPos, 3));
  leafGeo.setAttribute('color', new THREE.Float32BufferAttribute(leafCol, 3));
  leafGeo.computeVertexNormals();
  const leaves = new THREE.Mesh(leafGeo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  leaves.castShadow = true;
  g.add(leaves);
  return g;
}

export function createPineTree(rand, height = 8, opts = {}) {
  const g = new THREE.Group();
  const trunkH = height * 0.32;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(height * 0.028, height * 0.055, trunkH, 6),
    flatMat(opts.trunk ?? '#6d4c36'),
  );
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  g.add(trunk);
  const tones = opts.tones ?? ['#2f6f46', '#3a7d4f', '#28603d', '#44895a'];
  const layers = opts.layers ?? 4;
  const baseR = height * 0.24;
  for (let k = 0; k < layers; k++) {
    const t = k / layers;
    const r = baseR * (1 - t * 0.58);
    const h = height * (0.36 - t * 0.05);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, 7),
      flatMat(shade(tones[k % tones.length], 0.92 + rand() * 0.16)),
    );
    cone.position.y = trunkH * 0.72 + t * height * 0.52 + h / 2;
    cone.rotation.y = rand() * Math.PI * 2;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
  }
  return g;
}

export function createRoundTree(rand, height = 6, opts = {}) {
  const g = new THREE.Group();
  const trunkH = height * 0.42;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(height * 0.04, height * 0.075, trunkH, 6),
    flatMat(opts.trunk ?? '#7a5a3c'),
  );
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  g.add(trunk);
  const tones = opts.tones ?? ['#4f9a44', '#62ad50', '#3f883c', '#79bd5c'];
  const blobs = opts.blobs ?? 3;
  const baseR = height * 0.3;
  for (let k = 0; k < blobs; k++) {
    const a = (k / blobs) * Math.PI * 2 + rand() * 0.8;
    const off = k === 0 ? 0 : baseR * 0.5;
    const r = baseR * (k === 0 ? 1 : 0.72 + rand() * 0.2);
    const blob = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 0),
      flatMat(shade(tones[k % tones.length], 0.92 + rand() * 0.16)),
    );
    blob.position.set(Math.cos(a) * off, trunkH + baseR * 0.7 + (k === 0 ? baseR * 0.25 : rand() * baseR * 0.3), Math.sin(a) * off);
    blob.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    blob.scale.set(1, 0.86 + rand() * 0.25, 1);
    blob.castShadow = true;
    blob.receiveShadow = true;
    g.add(blob);
  }
  return g;
}

export function createCactus(rand, height = 3.6, opts = {}) {
  const g = new THREE.Group();
  const color = opts.color ?? '#4f8a52';
  const mat = flatMat(color);
  const r = height * 0.075;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r, height, 7), mat);
  trunk.position.y = height / 2;
  trunk.castShadow = true;
  g.add(trunk);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.9, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  cap.position.y = height;
  g.add(cap);
  const arms = 1 + Math.floor(rand() * 2.99);
  for (let k = 0; k < arms; k++) {
    const side = k % 2 === 0 ? 1 : -1;
    const armH = height * (0.28 + rand() * 0.2);
    const y = height * (0.34 + rand() * 0.24);
    const out = r * 2.2;
    const horiz = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.65, r * 0.65, out, 6), mat);
    horiz.rotation.z = Math.PI / 2;
    horiz.position.set(side * out * 0.5, y, 0);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.68, armH, 6), mat);
    up.position.set(side * out, y + armH * 0.45, 0);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.6, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    tip.position.set(side * out, y + armH * 0.45 + armH * 0.43, 0);
    horiz.castShadow = up.castShadow = true;
    g.add(horiz, up, tip);
  }
  if (rand() < 0.4) {
    const flower = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.55, 0), flatMat(opts.flower ?? '#f08a7a'));
    flower.position.y = height + r * 0.4;
    g.add(flower);
  }
  return g;
}

// ---------------------------------------------------------------------------
// Terrain blocks: landmass (convex organic top + cliff sides) and backdrop planes
// ---------------------------------------------------------------------------

export function createLandmass(track, options = {}) {
  const {
    margin = 24,
    marginWaves = 4.5,
    extraCapePts = [],
    topColor = '#86c95a',
    capBand = '#dcc08a',
    rockBand = '#b98560',
    rockDark = '#a8754f',
    cliffDrop = -10,
    capHeight = -1.75,
    cliffOut = 1.5,
    seed = 771,
    subdivisions = true,
  } = options;
  const group = new THREE.Group();
  group.name = 'landmass';
  const raw = [];
  for (let i = 0; i < track.count; i += 2) {
    const c = track.samples[i];
    const m = margin + marginWaves * Math.sin(i * 0.045) + marginWaves * 0.45 * Math.sin(i * 0.11 + 1.1);
    const off = MIN_FROM_TRACK + m;
    for (const side of [-1, 1]) raw.push({ x: c.x + c.nx * off * side, z: c.z + c.nz * off * side });
  }
  for (const p of extraCapePts) raw.push(p);
  const hull = convexHull(raw);

  const cx = track.bounds.centerX, cz = track.bounds.centerZ;
  const coast = [];
  const rng = mulberry32(seed);
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const parts = subdivisions ? clamp(Math.round(len / 9), 1, 5) : 1;
    for (let k = 0; k < parts; k++) {
      let x = lerp(a.x, b.x, k / parts);
      let z = lerp(a.z, b.z, k / parts);
      if (k > 0) {
        const dx = x - cx, dz = z - cz;
        const dl = Math.hypot(dx, dz) || 1;
        const j = (rng() - 0.35) * 2.6;
        x += (dx / dl) * j;
        z += (dz / dl) * j;
      }
      coast.push({ x, z });
    }
  }

  const shape = new THREE.Shape(coast.map((p) => new THREE.Vector2(p.x, -p.z)));
  const topGeo = new THREE.ShapeGeometry(shape);
  const top = new THREE.Mesh(topGeo, flatMat(topColor));
  top.rotation.x = -Math.PI / 2;
  top.receiveShadow = true;
  top.name = 'landmass-top';
  group.add(top);

  const pos = [];
  const col = [];
  const n = coast.length;
  const radial = (p) => {
    const dx = p.x - cx, dz = p.z - cz;
    const l = Math.hypot(dx, dz) || 1;
    return { x: dx / l, z: dz / l };
  };
  for (let i = 0; i < n; i++) {
    const p0 = coast[i];
    const p1 = coast[(i + 1) % n];
    const d0 = radial(p0);
    const d1 = radial(p1);
    const P = (p, d, off, y) => new THREE.Vector3(p.x + d.x * off, y, p.z + d.z * off);
    const midY = capHeight;
    const t0 = P(p0, d0, 0.0, 0.0), t1 = P(p1, d1, 0.0, 0.0);
    const m0 = P(p0, d0, 0.35, midY), m1 = P(p1, d1, 0.35, midY);
    const b0 = P(p0, d0, cliffOut, cliffDrop), b1 = P(p1, d1, cliffOut, cliffDrop);

    const cTop = shade(capBand, 0.92 + 0.12 * hash(i * 3 + 1));
    pushTri(pos, col, t0, m0, m1, cTop);
    pushTri(pos, col, t0, m1, t1, cTop);

    const cRock = shade(i % 2 === 0 ? rockBand : rockDark, 0.9 + 0.16 * hash(i * 5 + 2));
    pushTri(pos, col, m0, b0, b1, cRock);
    pushTri(pos, col, m0, b1, m1, cRock);
  }
  const cliffs = finishGeo(pos, col, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }));
  cliffs.name = 'landmass-cliffs';
  group.add(cliffs);

  return { group, coast, centroid: { x: cx, z: cz } };
}

/** Large low-poly backdrop plane with per-face color variation (for non-ocean biomes). */
export function createGroundPlane({
  size = 1200,
  segments = 32,
  colorA = '#d9b77a',
  colorB = '#c9a364',
  y = -2.4,
  seed = 1,
} = {}) {
  let geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  geo = geo.toNonIndexed();
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cA = new THREE.Color(colorA);
  const cB = new THREE.Color(colorB);
  for (let i = 0; i < pos.count; i += 3) {
    const f = hash(i * 0.37 + seed);
    const c = (f > 0.5 ? cA : cB).clone().multiplyScalar(0.93 + 0.14 * hash(i * 1.9 + seed));
    for (let k = 0; k < 3; k++) {
      colors[(i + k) * 3] = c.r;
      colors[(i + k) * 3 + 1] = c.g;
      colors[(i + k) * 3 + 2] = c.b;
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.position.y = y;
  mesh.receiveShadow = true;
  mesh.name = 'backdrop';
  return mesh;
}

/** Animated faceted water plane (for ocean / lake themes). */
export function createWaterPlane({
  size = 1050,
  segments = 52,
  colorA = '#1f9fc0',
  colorB = '#1787ac',
  y = -4.6,
  amplitude = 1.0,
  animated = true,
} = {}) {
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const base = Float32Array.from(pos.array);
  const colors = new Float32Array(pos.count * 3);
  const cA = new THREE.Color(colorA);
  const cB = new THREE.Color(colorB);
  for (let i = 0; i < pos.count; i++) {
    const c = hash(i * 1.37) > 0.5 ? cA : cB;
    const f = 0.92 + 0.16 * hash(i * 2.71 + 5);
    colors[i * 3] = c.r * f;
    colors[i * 3 + 1] = c.g * f;
    colors[i * 3 + 2] = c.b * f;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  mesh.name = 'water';
  mesh.receiveShadow = false;
  const waveHeight = (x, z, t) => (
    Math.sin(x * 0.052 + t * 0.95) * 0.3 +
    Math.sin(z * 0.075 - t * 0.62 + x * 0.02) * 0.24 +
    Math.sin((x + z) * 0.031 + t * 0.4) * 0.16
  ) * amplitude;
  const update = (time) => {
    if (!animated) return;
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3];
      const z = base[i * 3 + 2];
      p.array[i * 3 + 1] = waveHeight(x, z, time);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return { mesh, geo, base, update, waveHeight };
}

// ---------------------------------------------------------------------------
// Placement helper: picks clear spots inside the landmass, outside the track corridor
// ---------------------------------------------------------------------------

export function createPlacement(track, coast, avoidZones = [], rand = Math.random) {
  const placed = [];
  const zones = avoidZones.slice();
  function placePoint(minTrack, minCoast = 2.2, clearance = 2.0, minFromAvoid = 0, tries = 220) {
    for (let t = 0; t < tries; t++) {
      const x = lerp(track.bounds.minX - 28, track.bounds.maxX + 28, rand());
      const z = lerp(track.bounds.minZ - 28, track.bounds.maxZ + 28, rand());
      if (!pointInPolygon(x, z, coast)) continue;
      if (distToPolygonEdge(x, z, coast) < minCoast) continue;
      if (distToCenterline(track, x, z) < minTrack) continue;
      let blocked = false;
      for (const a of zones) {
        if (Math.hypot(x - a.x, z - a.z) < a.r + minFromAvoid) { blocked = true; break; }
      }
      if (blocked) continue;
      for (const p of placed) {
        if (Math.hypot(x - p.x, z - p.z) < clearance + p.r) { blocked = true; break; }
      }
      if (blocked) continue;
      placed.push({ x, z, r: clearance });
      return { x, z };
    }
    return null;
  }
  return { placed, avoidZones: zones, placePoint };
}

// ---------------------------------------------------------------------------
// Kit passed to every track theme's buildWorld(track, kit)
// ---------------------------------------------------------------------------

export function createWorldKit({ track, def, root, seed }) {
  const rand = mulberry32(seed >>> 0);
  const updates = [];
  let coast = null;
  let landmarkPos = null;

  const kit = {
    THREE,
    track,
    def,
    palette: def.palette || {},
    group: root,
    rand,
    clamp,
    lerp,
    MIN_FROM_TRACK,
    WALL_OFFSET,
    WALL_THICKNESS,
    mulberry32,
    hash,
    hashString,
    shade,
    flatMat,
    pushTri,
    finishGeo,
    convexHull,
    pointInPolygon,
    distToPolygonEdge,
    distToCenterline,
    addBox,
    addCylinder,
    addCone,
    createGableBuilding,
    createSandPatch,
    createRock,
    createPalm,
    createPineTree,
    createRoundTree,
    createCactus,
    createLandmass,
    createGroundPlane,
    createWaterPlane,
    add(obj) {
      root.add(obj);
      return obj;
    },
    onUpdate(fn) {
      updates.push(fn);
    },
    setCoast(poly) {
      coast = poly;
    },
    setLandmark(x, z) {
      landmarkPos = { x, z };
    },
    placement(poly, avoidZones = []) {
      const coastPoly = poly || coast;
      if (!coastPoly) throw new Error('kit.placement needs a coast polygon: call kit.setCoast() first or pass one');
      return createPlacement(track, coastPoly, avoidZones, rand);
    },
  };

  kit.runUpdates = (dt, time) => {
    for (const fn of updates) fn(dt, time);
  };
  Object.defineProperty(kit, 'coast', { get: () => coast });
  Object.defineProperty(kit, 'landmarkPos', { get: () => landmarkPos });
  return kit;
}
