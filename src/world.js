import * as THREE from 'three';
import { WALL_OFFSET, WALL_THICKNESS } from './trackData.js';
import { clamp, lerp } from './track.js';

export const WATER_Y = -4.6;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function shade(hex, factor) {
  return new THREE.Color(hex).multiplyScalar(factor);
}

function flatMat(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
}

function pushTri(positions, colors, a, b, c, color) {
  positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let k = 0; k < 3; k++) colors.push(color.r, color.g, color.b);
}

function finishGeo(positions, colors, material) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (colors) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

function convexHull(points) {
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

function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, zi = poly[i].z;
    const xj = poly[j].x, zj = poly[j].z;
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToPolygonEdge(x, z, poly) {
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

function distToCenterline(track, x, z) {
  let best = Infinity;
  const s = track.samples;
  for (let i = 0; i < s.length; i += 2) {
    const dx = x - s[i].x, dz = z - s[i].z;
    const d = dx * dx + dz * dz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

// ---------------------------------------------------------------------------
// Island, cliffs, foam
// ---------------------------------------------------------------------------

function buildIsland(track, extraCapePts) {
  const group = new THREE.Group();
  group.name = 'island';
  const raw = [];
  for (let i = 0; i < track.count; i += 2) {
    const c = track.samples[i];
    const margin = 21 + 4.5 * Math.sin(i * 0.045) + 2.2 * Math.sin(i * 0.11 + 1.1);
    const off = WALL_OFFSET + WALL_THICKNESS + margin;
    for (const side of [-1, 1]) raw.push({ x: c.x + c.nx * off * side, z: c.z + c.nz * off * side });
  }
  for (const p of extraCapePts) raw.push(p);
  const hull = convexHull(raw);

  // Subdivide long hull edges with gentle outward jitter so the coast reads low-poly organic.
  const cx = track.bounds.centerX, cz = track.bounds.centerZ;
  const coast = [];
  const rng = mulberry32(771);
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const parts = clamp(Math.round(len / 9), 1, 5);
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

  // Grassy top (ShapeGeometry in XZ, normal up).
  const shape = new THREE.Shape(coast.map((p) => new THREE.Vector2(p.x, -p.z)));
  const topGeo = new THREE.ShapeGeometry(shape);
  const grassMat = flatMat('#86c95a');
  const top = new THREE.Mesh(topGeo, grassMat);
  top.rotation.x = -Math.PI / 2;
  top.receiveShadow = true;
  top.name = 'island-top';
  group.add(top);

  // Cliff bands: sandy cap + terracotta rock face.
  const pos = [];
  const col = [];
  const n = coast.length;
  const radial = (p) => {
    const dx = p.x - cx, dz = p.z - cz;
    const l = Math.hypot(dx, dz) || 1;
    return { x: dx / l, z: dz / l };
  };
  const topBand = '#dcc08a';
  const rockBand = '#b98560';
  const rockDark = '#a8754f';
  for (let i = 0; i < n; i++) {
    const p0 = coast[i];
    const p1 = coast[(i + 1) % n];
    const d0 = radial(p0);
    const d1 = radial(p1);
    const P = (p, d, off, y) => new THREE.Vector3(p.x + d.x * off, y, p.z + d.z * off);
    const t0 = P(p0, d0, 0.0, 0.0), t1 = P(p1, d1, 0.0, 0.0);
    const m0 = P(p0, d0, 0.35, -1.75), m1 = P(p1, d1, 0.35, -1.75);
    const b0 = P(p0, d0, 1.5, -10.0), b1 = P(p1, d1, 1.5, -10.0);

    const cTop = shade(topBand, 0.92 + 0.12 * hash(i * 3 + 1));
    pushTri(pos, col, t0, m0, m1, cTop);
    pushTri(pos, col, t0, m1, t1, cTop);

    const cRock = shade(i % 2 === 0 ? rockBand : rockDark, 0.9 + 0.16 * hash(i * 5 + 2));
    pushTri(pos, col, m0, b0, b1, cRock);
    pushTri(pos, col, m0, b1, m1, cRock);
  }
  const cliffs = finishGeo(pos, col, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }));
  cliffs.name = 'cliffs';
  group.add(cliffs);

  // Foam + shallow-water bands hugging the cliff base.
  const foamPos = [];
  const foamCol = [];
  const shallowPos = [];
  const shallowCol = [];
  for (let i = 0; i < n; i++) {
    const p0 = coast[i];
    const p1 = coast[(i + 1) % n];
    const d0 = radial(p0);
    const d1 = radial(p1);
    const r0a = 1.2, r1a = 1.2;
    const r0b = 3.0 + Math.sin(i * 1.7) * 0.5;
    const r1b = 3.0 + Math.sin((i + 1) * 1.7) * 0.5;
    const r0c = 7.2 + Math.sin(i * 0.9 + 2.0) * 1.0;
    const r1c = 7.2 + Math.sin((i + 1) * 0.9 + 2.0) * 1.0;
    const A = new THREE.Vector3(p0.x + d0.x * r0a, WATER_Y + 0.07, p0.z + d0.z * r0a);
    const B = new THREE.Vector3(p0.x + d0.x * r0b, WATER_Y + 0.07, p0.z + d0.z * r0b);
    const C = new THREE.Vector3(p1.x + d1.x * r1b, WATER_Y + 0.07, p1.z + d1.z * r1b);
    const D = new THREE.Vector3(p1.x + d1.x * r1a, WATER_Y + 0.07, p1.z + d1.z * r1a);
    const fc = shade('#f4fbf8', 0.95 + 0.05 * hash(i));
    pushTri(foamPos, foamCol, A, B, C, fc);
    pushTri(foamPos, foamCol, A, C, D, fc);

    const E = new THREE.Vector3(p0.x + d0.x * (r0b - 0.3), WATER_Y + 0.03, p0.z + d0.z * (r0b - 0.3));
    const F = new THREE.Vector3(p0.x + d0.x * r0c, WATER_Y + 0.03, p0.z + d0.z * r0c);
    const G = new THREE.Vector3(p1.x + d1.x * r1c, WATER_Y + 0.03, p1.z + d1.z * r1c);
    const H = new THREE.Vector3(p1.x + d1.x * (r1b - 0.3), WATER_Y + 0.03, p1.z + d1.z * (r1b - 0.3));
    const sc = shade('#63cbd8', 0.94 + 0.08 * hash(i * 2));
    pushTri(shallowPos, shallowCol, E, F, G, sc);
    pushTri(shallowPos, shallowCol, E, G, H, sc);
  }
  const foam = finishGeo(foamPos, foamCol, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  foam.name = 'foam';
  group.add(foam);
  const shallow = finishGeo(shallowPos, shallowCol, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  shallow.name = 'shallows';
  group.add(shallow);

  return { group, coast, centroid: { x: cx, z: cz } };
}

// ---------------------------------------------------------------------------
// Ocean
// ---------------------------------------------------------------------------

function buildOcean() {
  const geo = new THREE.PlaneGeometry(1050, 1050, 52, 52);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const base = Float32Array.from(pos.array);
  const colors = new Float32Array(pos.count * 3);
  const cA = new THREE.Color('#1f9fc0');
  const cB = new THREE.Color('#1787ac');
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
  mesh.position.y = WATER_Y;
  mesh.name = 'ocean';
  mesh.receiveShadow = false;
  return { mesh, geo, base };
}

function waveHeight(x, z, t) {
  return (
    Math.sin(x * 0.052 + t * 0.95) * 0.3 +
    Math.sin(z * 0.075 - t * 0.62 + x * 0.02) * 0.24 +
    Math.sin((x + z) * 0.031 + t * 0.4) * 0.16
  );
}

// ---------------------------------------------------------------------------
// Lighthouse & keeper's cottage
// ---------------------------------------------------------------------------

function createLighthouse() {
  const g = new THREE.Group();
  g.name = 'lighthouse';
  const stone = flatMat('#b8a58d');
  const white = flatMat('#f8f2e6');
  const coral = flatMat('#e6604c');
  const teal = flatMat('#2f8ea3');
  const dark = flatMat('#34454d');
  const gold = flatMat('#f3bf4c');

  // Rocky plinth
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 0.6, 10), stone);
  base1.position.y = 0.3;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.9, 0.5, 10), flatMat('#c4b198'));
  base2.position.y = 0.85;
  g.add(base1, base2);
  const baseY = 1.1;

  // Tower bands
  const bands = [
    { r0: 2.6, r1: 2.22, h: 4.3, mat: white },
    { r0: 2.22, r1: 1.98, h: 2.9, mat: coral },
    { r0: 1.98, r1: 1.78, h: 2.5, mat: white },
    { r0: 1.78, r1: 1.62, h: 2.2, mat: coral },
  ];
  let y = baseY;
  for (const b of bands) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(b.r1, b.r0, b.h, 12, 1), b.mat);
    mesh.position.y = y + b.h / 2;
    g.add(mesh);
    y += b.h;
  }
  const towerTop = y;

  // Door + little windows on the road-facing side (+Z)
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.45, 0.2), flatMat('#2d6f86'));
  door.position.set(0, baseY + 0.75, 2.48);
  const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.2, 8), flatMat('#2d6f86'));
  doorArch.rotation.x = Math.PI / 2;
  doorArch.position.set(0, baseY + 1.47, 2.48);
  g.add(door, doorArch);
  const winMat = flatMat('#2f5870');
  for (const [wy, wz] of [[baseY + 3.2, 2.26], [baseY + 6.5, 2.05], [baseY + 9.4, 1.82]]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.14), winMat);
    w.position.set(0, wy, wz + 0.06);
    g.add(w);
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.22), white);
    ledge.position.set(0, wy - 0.36, wz + 0.08);
    g.add(ledge);
  }

  // Gallery deck
  const deckY = towerTop + 0.14;
  const corbel = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.62, 0.45, 12), dark);
  corbel.position.y = towerTop + 0.08;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.24, 12), teal);
  deck.position.y = deckY + 0.12;
  g.add(corbel, deck);
  const railY = deckY + 0.7;
  const rail = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.05, 4, 14), dark);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = railY;
  const railLow = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.04, 4, 14), dark);
  railLow.rotation.x = Math.PI / 2;
  railLow.position.y = railY - 0.32;
  g.add(rail, railLow);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.08), dark);
    post.position.set(Math.cos(a) * 2.05, railY - 0.31, Math.sin(a) * 2.05);
    g.add(post);
  }

  // Lantern room
  const lanternY = deckY + 0.24;
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.12, 1.8, 10, 1),
    new THREE.MeshLambertMaterial({ color: '#ffe8a3', emissive: '#ffc64a', emissiveIntensity: 0.95, flatShading: true }),
  );
  glass.position.y = lanternY + 0.9;
  g.add(glass);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.84, 0.09), dark);
    mullion.position.set(Math.cos(a) * 1.12, lanternY + 0.92, Math.sin(a) * 1.12);
    g.add(mullion);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.75, 10), flatMat('#d94c3c'));
  roof.position.y = lanternY + 1.8 + 0.875;
  g.add(roof);
  const finial = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), gold);
  finial.position.y = lanternY + 1.8 + 1.75 + 0.18;
  g.add(finial);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 5), dark);
  pole.position.y = lanternY + 1.8 + 1.75 + 0.55;
  g.add(pole);

  // Rotating light beams
  const beamGroup = new THREE.Group();
  beamGroup.position.y = lanternY + 0.93;
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#fff1b0',
    transparent: true,
    opacity: 0.105,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  for (const rot of [0, Math.PI]) {
    const coneGeo = new THREE.ConeGeometry(3.6, 30, 10, 1, true);
    coneGeo.translate(0, -15, 0);
    coneGeo.rotateZ(Math.PI / 2);
    const beam = new THREE.Mesh(coneGeo, beamMat);
    beam.rotation.y = rot;
    beamGroup.add(beam);
  }
  g.add(beamGroup);

  g.traverse((o) => {
    if (o.isMesh && o !== glass && !o.material.transparent) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  g.userData.beam = beamGroup;
  g.userData.lampY = lanternY + 0.93;
  return g;
}

function createCottage() {
  const g = new THREE.Group();
  g.name = 'cottage';
  const walls = flatMat('#f7eede');
  const stone = flatMat('#c9b79f');
  const terra = flatMat('#d75d45');
  const teal = flatMat('#2e7b92');
  const warm = new THREE.MeshLambertMaterial({ color: '#ffdf9a', emissive: '#f0a63a', emissiveIntensity: 0.45, flatShading: true });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.35, 4.1), stone);
  plinth.position.y = 0.175;
  const body = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.6, 3.8), walls);
  body.position.y = 0.35 + 1.3;
  g.add(plinth, body);

  // Gable roof (triangular prism)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-2.35, 0);
  roofShape.lineTo(2.35, 0);
  roofShape.lineTo(0, 1.65);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 5.7, bevelEnabled: false });
  roofGeo.translate(0, 0, -2.85);
  roofGeo.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, terra);
  roof.position.y = 2.95;
  g.add(roof);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.55), stone);
  chimney.position.set(1.4, 4.05, -0.7);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.7), terra);
  chimCap.position.set(1.4, 4.86, -0.7);
  g.add(chimney, chimCap);

  // Door + windows on the front (+Z)
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.16), teal);
  door.position.set(-1.1, 1.28, 1.92);
  const step = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 0.7), stone);
  step.position.set(-1.1, 0.22, 2.15);
  g.add(door, step);
  for (const wx of [0.85, 1.85]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.85, 0.12), stone);
    frame.position.set(wx, 1.75, 1.9);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.67, 0.16), warm);
    pane.position.set(wx, 1.75, 1.91);
    g.add(frame, pane);
  }
  // Side window
  const sideFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.75), stone);
  sideFrame.position.set(2.52, 1.75, 0.3);
  const sidePane = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.57), warm);
  sidePane.position.set(2.53, 1.75, 0.3);
  g.add(sideFrame, sidePane);

  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

function createSandPatch(x, z, radius, color, seed = 0) {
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

// ---------------------------------------------------------------------------
// Palms
// ---------------------------------------------------------------------------

const LEAF_T = [0, 0.16, 0.36, 0.6, 0.82, 1.0];

function leafPoint(t, side, length = 2.75) {
  const z = t * length;
  const y = Math.sin(Math.PI * t) * 0.62 - t * t * 1.18;
  const w = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.82)), 0.8) * 0.44;
  return new THREE.Vector3(side * w, y + (side === 0 ? 0.09 * Math.sin(Math.PI * t) : 0), z);
}

function addLeaf(pos, col, matrix, color) {
  const rings = LEAF_T.map((t) => [
    leafPoint(t, -1),
    leafPoint(t, 0),
    leafPoint(t, 1),
  ]);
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

function createPalm(rand, height = 6.2) {
  const g = new THREE.Group();
  const pos = [];
  const col = [];
  const trunkColBase = '#a67a52';
  // Curved, tapered trunk from stacked rings.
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

  // Crown of drooping fronds merged into one mesh.
  const crown = trunkPts[rings].clone();
  const leafPos = [];
  const leafCol = [];
  const leafTones = ['#3f9a4d', '#4cab59', '#358c46', '#57b35f'];
  const leafCount = 8;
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

// ---------------------------------------------------------------------------
// Rocks, bushes, flowers, boats, gulls
// ---------------------------------------------------------------------------

function rockMesh(rand, radius, color, stretch = 1) {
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

function createSailboat(hullColor, sailColor, sailStripe) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-0.62, -1.2);
  shape.lineTo(0.62, -1.2);
  shape.lineTo(0.72, 0.2);
  shape.lineTo(0, 1.7);
  shape.lineTo(-0.72, 0.2);
  shape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.52, bevelEnabled: false });
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.translate(0, 0.26, 0);
  const hull = new THREE.Mesh(hullGeo, flatMat(hullColor));
  const deckGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
  deckGeo.rotateX(Math.PI / 2);
  deckGeo.scale(0.84, 1, 0.84);
  deckGeo.translate(0, 0.3, -0.1);
  const deck = new THREE.Mesh(deckGeo, flatMat('#f6e9d2'));
  g.add(hull, deck);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 3.3, 6), flatMat('#8a6b4d'));
  mast.position.set(0, 1.9, 0.15);
  g.add(mast);

  // Sails: main sail behind the mast, jib in front, plus a little pennant.
  const mkSailMesh = (tris) => {
    const p = [];
    const c = [];
    for (const [pts, color] of tris) {
      const v = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
      pushTri(p, c, v[0], v[1], v[2], new THREE.Color(color));
    }
    return finishGeo(p, c, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  };
  const zEdge = (y) => 0.1 - ((3.45 - y) / 2.45) * 1.85;
  const y1 = 1.72, y2 = 2.08;
  const sails = mkSailMesh([
    [[[0, 0.95, 0.1], [0, 3.45, 0.1], [0, 1.0, -1.75]], sailColor],
    [[[0.012, y1, 0.06], [0.012, y2, 0.06], [0.012, y2, zEdge(y2)]], sailStripe],
    [[[0.012, y1, 0.06], [0.012, y2, zEdge(y2)], [0.012, y1, zEdge(y1)]], sailStripe],
    [[[0, 3.15, 0.22], [0, 0.55, 0.28], [0, 0.5, 1.35]], sailColor],
    [[[0, 3.55, 0.12], [0, 3.35, 0.12], [0, 3.45, 0.55]], sailStripe],
  ]);
  g.add(sails);
  return g;
}

function createGull() {
  const g = new THREE.Group();
  const white = new THREE.MeshLambertMaterial({ color: '#fbfbf6', flatShading: true, side: THREE.DoubleSide });
  const grey = new THREE.MeshLambertMaterial({ color: '#b9c4cc', flatShading: true, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.95, 5), white);
  body.geometry.rotateX(Math.PI / 2);
  g.add(body);
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.22, 0, 0, -0.28, 0.95, 0.02, -0.08], 3));
  wingGeo.computeVertexNormals();
  const left = new THREE.Mesh(wingGeo, white);
  const right = new THREE.Mesh(wingGeo.clone(), grey);
  right.scale.x = -1;
  g.add(left, right);
  g.userData = { left, right };
  return g;
}

// ---------------------------------------------------------------------------
// World assembly
// ---------------------------------------------------------------------------

export function createWorld(track) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a9dcf1');
  scene.fog = new THREE.Fog('#b9e5f3', 270, 760);

  const rand = mulberry32(20261215);
  const group = new THREE.Group();
  group.name = 'world';
  scene.add(group);

  // --- Lighthouse site: on the clifftop just outside the final west corner --
  let apex = track.samples[0];
  let westX = Infinity;
  for (const s of track.samples) if (s.x < westX) westX = s.x;
  let bestScore = Infinity;
  for (const s of track.samples) {
    if (s.x > westX + 6) continue;
    const score = Math.abs(s.z - 66); // westernmost corner before the main straight
    if (score < bestScore) { bestScore = score; apex = s; }
  }
  const cX = track.bounds.centerX, cZ = track.bounds.centerZ;
  const wdx = apex.x - cX, wdz = apex.z - cZ;
  const wl = Math.hypot(wdx, wdz) || 1;
  const out = { x: wdx / wl, z: wdz / wl };
  const lhPos = { x: apex.x + out.x * 21.2, z: apex.z + out.z * 21.2 };
  const capePts = [
    { x: apex.x + out.x * 36, z: apex.z + out.z * 36 },
    { x: apex.x + out.x * 33 - apex.tz * 13, z: apex.z + out.z * 33 + apex.tx * 13 },
    { x: apex.x + out.x * 33 + apex.tz * 13, z: apex.z + out.z * 33 - apex.tx * 13 },
  ];
  const cottagePos = {
    x: lhPos.x - apex.tx * 8.6 - out.x * 0.6,
    z: lhPos.z - apex.tz * 8.6 - out.z * 0.6,
  };

  const island = buildIsland(track, capePts);
  group.add(island.group);
  const coast = island.coast;

  // --- Ocean ---------------------------------------------------------------
  const ocean = buildOcean();
  group.add(ocean.mesh);

  // --- Lighthouse, cottage, sand yard -------------------------------------
  const lighthouse = createLighthouse();
  lighthouse.position.set(lhPos.x, 0, lhPos.z);
  const toRoad = Math.atan2(apex.x - lhPos.x, apex.z - lhPos.z);
  lighthouse.rotation.y = toRoad;
  group.add(lighthouse);
  group.add(createSandPatch(lhPos.x, lhPos.z, 7.2, '#ead6a4', 3));
  group.add(createSandPatch(cottagePos.x, cottagePos.z, 5.0, '#e7d19d', 8));

  const cottage = createCottage();
  cottage.position.set(cottagePos.x, 0, cottagePos.z);
  cottage.rotation.y = toRoad + Math.PI * 0.62;
  group.add(cottage);

  const avoidZones = [
    { x: lhPos.x, z: lhPos.z, r: 8.2 },
    { x: cottagePos.x, z: cottagePos.z, r: 6.0 },
  ];

  // --- Placement helper ----------------------------------------------------
  const minFromTrack = WALL_OFFSET + WALL_THICKNESS;
  const placed = [];
  function placePoint(minTrack, minCoast, clearance = 2.0, minFromAvoid = 0, tries = 220) {
    for (let t = 0; t < tries; t++) {
      const x = lerp(track.bounds.minX - 26, track.bounds.maxX + 26, rand());
      const z = lerp(track.bounds.minZ - 26, track.bounds.maxZ + 26, rand());
      if (!pointInPolygon(x, z, coast)) continue;
      if (distToPolygonEdge(x, z, coast) < minCoast) continue;
      if (distToCenterline(track, x, z) < minTrack) continue;
      let blocked = false;
      for (const a of avoidZones) {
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

  // --- Grass patches (flat triangles) --------------------------------------
  {
    const pos = [];
    const col = [];
    const tones = ['#7ac050', '#8ad35f', '#73b84c', '#93d767'];
    for (let i = 0; i < 62; i++) {
      const p = placePoint(minFromTrack + 1.6, 2.2, 1.4, 1.5);
      if (!p) continue;
      const r = 1.3 + rand() * 2.4;
      const a0 = rand() * Math.PI * 2;
      const tri = [0, 1, 2].map((k) => {
        const a = a0 + (k / 3) * Math.PI * 2 + rand() * 0.5;
        const rr = r * (0.8 + rand() * 0.5);
        return new THREE.Vector3(p.x + Math.cos(a) * rr, 0.013, p.z + Math.sin(a) * rr);
      });
      pushTri(pos, col, tri[0], tri[1], tri[2], shade(tones[i % tones.length], 0.96 + 0.08 * hash(i)));
    }
    const patches = finishGeo(pos, col, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    patches.receiveShadow = true;
    patches.name = 'grass-patches';
    group.add(patches);
  }

  // --- Palms ---------------------------------------------------------------
  {
    const palmSpots = [
      // Scenic hand-picked spots near the lighthouse and around the circuit.
      [lhPos.x - 5.6, lhPos.z + 6.4, 6.9],
      [lhPos.x + 3.2, lhPos.z - 7.4, 5.8],
      [cottagePos.x - 5.2, cottagePos.z - 2.2, 6.4],
      [cottagePos.x + 3.6, cottagePos.z + 5.6, 5.6],
    ];
    for (let i = 0; i < 30; i++) {
      const p = placePoint(minFromTrack + 3.6, 4.2, 4.4, 2.6, 300);
      if (!p) continue;
      palmSpots.push([p.x, p.z, 5.2 + rand() * 2.4]);
    }
    for (const [x, z, h] of palmSpots) {
      if (!pointInPolygon(x, z, coast)) continue;
      if (distToPolygonEdge(x, z, coast) < 2.2) continue;
      if (distToCenterline(track, x, z) < minFromTrack + 2.2) continue;
      let blocked = false;
      for (const a of avoidZones) if (Math.hypot(x - a.x, z - a.z) < a.r - 1.2) blocked = true;
      if (blocked) continue;
      const palm = createPalm(rand, h);
      palm.position.set(x, 0, z);
      palm.rotation.y = rand() * Math.PI * 2;
      group.add(palm);
    }
  }

  // --- Rocks (on land + sea stacks) ---------------------------------------
  {
    const rockTones = ['#b7ad9f', '#a89c8c', '#c6b7a1', '#9f968a'];
    let count = 0;
    for (let i = 0; i < 120 && count < 52; i++) {
      const nearCoast = rand() < 0.55;
      const p = placePoint(minFromTrack + 1.8, nearCoast ? 0.9 : 3.5, 1.8, 1.2, 120);
      if (!p) continue;
      const r = nearCoast ? 0.45 + rand() * 0.9 : 0.35 + rand() * 0.65;
      const rock = rockMesh(rand, r, rockTones[count % rockTones.length], 0.8 + rand() * 0.8);
      rock.position.set(p.x, r * 0.35, p.z);
      group.add(rock);
      count++;
    }
    // Sea stacks offshore
    const stackAngles = [0.3, 1.05, 1.75, 2.5, 3.25, 3.95, 4.75, 5.55];
    for (let k = 0; k < stackAngles.length; k++) {
      // Find a point on the coast farthest in this direction, then step out to sea.
      const ang = stackAngles[k];
      const dir = { x: Math.sin(ang), z: Math.cos(ang) };
      let maxProj = 0;
      for (const c of coast) {
        const proj = (c.x - cX) * dir.x + (c.z - cZ) * dir.z;
        if (proj > maxProj) maxProj = proj;
      }
      const dist = maxProj + 9 + rand() * 14;
      const sx = cX + dir.x * dist;
      const sz = cZ + dir.z * dist;
      const r = 2.6 + rand() * 2.8;
      const stack = rockMesh(rand, r, k % 2 ? '#9d8e7f' : '#aea08e', 1.5 + rand() * 0.8);
      stack.position.set(sx, WATER_Y + r * 0.95, sz);
      group.add(stack);
      // Little foam ring around each stack
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.28, r * 1.4, 0.12, 9), flatMat('#eef9f6'));
      ring.position.set(sx, WATER_Y + 0.08, sz);
      group.add(ring);
      const ring2 = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.75, r * 1.85, 0.1, 9), flatMat('#66ccd9'));
      ring2.position.set(sx, WATER_Y + 0.04, sz);
      group.add(ring2);
    }
  }

  // --- Bushes & flowers (instanced) ---------------------------------------
  {
    const bushGeo = new THREE.IcosahedronGeometry(0.72, 0);
    const bushMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
    const bushTones = ['#5aa848', '#68b750', '#4d9a43', '#78c65a', '#5fae4f'];
    const bushSpots = [];
    for (let i = 0; i < 135; i++) {
      const p = placePoint(minFromTrack + 1.6, 2.4, 1.5, 1.0, 160);
      if (p) bushSpots.push(p);
    }
    const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushSpots.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    const tmpCol = new THREE.Color();
    bushSpots.forEach((p, i) => {
      const s = 0.62 + rand() * 1.05;
      q.setFromEuler(new THREE.Euler(rand() * 0.4, rand() * 6, rand() * 0.4));
      scl.set(s * (0.9 + rand() * 0.5), s * (0.78 + rand() * 0.4), s * (0.9 + rand() * 0.5));
      m.compose(new THREE.Vector3(p.x, s * 0.36, p.z), q, scl);
      bushes.setMatrixAt(i, m);
      bushes.setColorAt(i, tmpCol.set(bushTones[i % bushTones.length]).multiplyScalar(0.94 + 0.12 * rand()));
    });
    bushes.castShadow = true;
    bushes.receiveShadow = true;
    bushes.instanceMatrix.needsUpdate = true;
    if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
    group.add(bushes);

    // Flowers clustered around a subset of spots.
    const flowerGeo = new THREE.IcosahedronGeometry(0.15, 0);
    const flowerMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
    const flowerTones = ['#ff7a67', '#ffd25a', '#fff5e3', '#ff9dc2', '#b8a1ff', '#ff8f4d'];
    const flowerXf = [];
    for (let c = 0; c < 54; c++) {
      const p = placePoint(minFromTrack + 1.8, 2.5, 2.2, 1.0, 110);
      if (!p) continue;
      const tone = flowerTones[c % flowerTones.length];
      const n = 3 + Math.floor(rand() * 4);
      for (let k = 0; k < n; k++) {
        const a = rand() * Math.PI * 2;
        const rr = rand() * 1.15;
        flowerXf.push({ x: p.x + Math.cos(a) * rr, z: p.z + Math.sin(a) * rr, tone, s: 0.7 + rand() * 0.7 });
      }
    }
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerXf.length);
    flowerXf.forEach((f, i) => {
      m.compose(new THREE.Vector3(f.x, 0.14 * f.s + 0.05, f.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(), rand() * 6, rand())), scl.set(f.s, f.s * 0.8, f.s));
      flowers.setMatrixAt(i, m);
      flowers.setColorAt(i, tmpCol.set(f.tone));
    });
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    group.add(flowers);
  }

  // --- Sailboats -----------------------------------------------------------
  const boats = [];
  {
    const boatDefs = [
      ['#f4efe4', '#fbf4e4', '#e8654f', 0.35, 16],
      ['#e8654f', '#f9f0dd', '#2f8ea3', 1.25, 14],
      ['#2f8ea3', '#fcf6e8', '#e8654f', 2.35, 18],
      ['#f0bf4e', '#fbf4e4', '#e8654f', 3.55, 15],
      ['#f4efe4', '#f1a37f', '#2f8ea3', 4.35, 20],
      ['#3d7f9c', '#fbf4e4', '#e8654f', 5.15, 17],
      ['#e8654f', '#fbf4e4', '#2f8ea3', 5.85, 22],
    ];
    for (const [hull, sail, stripe, ang, extra] of boatDefs) {
      const dir = { x: Math.sin(ang), z: Math.cos(ang) };
      let maxProj = 0;
      for (const c of coast) {
        const proj = (c.x - cX) * dir.x + (c.z - cZ) * dir.z;
        if (proj > maxProj) maxProj = proj;
      }
      const dist = maxProj + extra + rand() * 6;
      const bx = cX + dir.x * dist;
      const bz = cZ + dir.z * dist;
      const boat = createSailboat(hull, sail, stripe);
      boat.position.set(bx, WATER_Y, bz);
      const baseRot = rand() * Math.PI * 2;
      boat.rotation.y = baseRot;
      group.add(boat);
      boats.push({ obj: boat, baseX: bx, baseZ: bz, baseRot, phase: rand() * Math.PI * 2, drift: rand() * Math.PI * 2 });
    }
  }

  // --- Seagulls circling the lighthouse -----------------------------------
  const gulls = [];
  for (let i = 0; i < 7; i++) {
    const gull = createGull();
    group.add(gull);
    gulls.push({
      obj: gull,
      radius: 13 + i * 2.8 + rand() * 2,
      height: 10.5 + rand() * 4.5,
      speed: 0.28 + rand() * 0.14,
      phase: rand() * Math.PI * 2,
      flap: 5.5 + rand() * 2,
    });
  }

  // --- Warm plate / lighthouse lamp glow ----------------------------------
  const lamp = new THREE.PointLight('#ffd98a', 28, 16, 2);
  lamp.position.set(lhPos.x, 13.5, lhPos.z);
  group.add(lamp);

  function update(dt, time) {
    // Ocean waves
    const pos = ocean.geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = ocean.base[i * 3];
      const z = ocean.base[i * 3 + 2];
      pos.array[i * 3 + 1] = waveHeight(x, z, time);
    }
    pos.needsUpdate = true;
    ocean.geo.computeVertexNormals();

    // Lighthouse beam
    lighthouse.userData.beam.rotation.y += dt * 0.42;

    // Boats bob, sway and drift a little around their anchor.
    for (const b of boats) {
      const t = time * 0.5 + b.phase;
      b.obj.position.y = WATER_Y + Math.sin(time * 1.15 + b.phase) * 0.14;
      b.obj.position.x = b.baseX + Math.sin(t * 0.35) * 1.6;
      b.obj.position.z = b.baseZ + Math.cos(t * 0.28) * 1.2;
      b.obj.rotation.y = b.baseRot + Math.sin(t * 0.3) * 0.35;
      b.obj.rotation.z = Math.sin(time * 0.9 + b.phase) * 0.06;
      b.obj.rotation.x = Math.sin(time * 0.72 + b.phase * 1.7) * 0.045;
    }

    // Gulls circle the lighthouse.
    for (const gl of gulls) {
      const a = time * gl.speed + gl.phase;
      const r = gl.radius + Math.sin(time * 0.35 + gl.phase) * 2.2;
      const x = lhPos.x + Math.sin(a) * r;
      const z = lhPos.z + Math.cos(a) * r;
      gl.obj.position.set(x, gl.height + Math.sin(time * 0.8 + gl.phase) * 0.6, z);
      gl.obj.rotation.y = Math.atan2(Math.cos(a), -Math.sin(a));
      gl.obj.rotation.z = 0.22;
      const flap = Math.sin(time * gl.flap + gl.phase) * 0.5;
      gl.obj.userData.left.rotation.z = flap;
      gl.obj.userData.right.rotation.z = -flap;
    }
  }

  return {
    scene,
    group,
    update,
    coast,
    lighthousePos: lhPos,
    cottagePos,
    trackBounds: track.bounds,
  };
}
