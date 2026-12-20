import * as THREE from 'three';
import { WALL_OFFSET, WALL_THICKNESS } from '../trackData.js';
import { clamp, lerp } from '../track.js';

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
  const gray = new THREE.MeshLambertMaterial({ color: '#b9c4cc', flatShading: true, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.95, 5), white);
  body.geometry.rotateX(Math.PI / 2);
  g.add(body);
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.22, 0, 0, -0.28, 0.95, 0.02, -0.08], 3));
  wingGeo.computeVertexNormals();
  const left = new THREE.Mesh(wingGeo, white);
  const right = new THREE.Mesh(wingGeo.clone(), gray);
  right.scale.x = -1;
  g.add(left, right);
  g.userData = { left, right };
  return g;
}

// ---------------------------------------------------------------------------
// Enrichment helpers: merged vertex-colored meshes, domes, trees, cove, pier
// ---------------------------------------------------------------------------

function mergeColoredGeo(parts) {
  const positions = [];
  const colors = [];
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  for (const part of parts) {
    const src = part.geo;
    const g = src.index ? src.toNonIndexed() : src.clone();
    const p = part.pos || [0, 0, 0];
    const r = part.rot || [0, 0, 0];
    const s = part.scale || [1, 1, 1];
    e.set(r[0], r[1], r[2]);
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(p[0], p[1], p[2]), q, new THREE.Vector3(s[0], s[1], s[2]));
    g.applyMatrix4(m);
    const attr = g.attributes.position;
    for (let i = 0; i < attr.count; i++) positions.push(attr.getX(i), attr.getY(i), attr.getZ(i));
    c.set(part.color);
    const f = part.shade ?? 1;
    for (let i = 0; i < attr.count; i++) colors.push(c.r * f, c.g * f, c.b * f);
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function mergeColoredMesh(parts, name = '', extraMat = {}) {
  const mesh = new THREE.Mesh(
    mergeColoredGeo(parts),
    new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...extraMat }),
  );
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function triGeo(a, b, c) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z], 3));
  return geo;
}

function cylinderBetweenGeo(a, b, r) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(r, r, len, 5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5),
    q,
    new THREE.Vector3(1, 1, 1),
  );
  geo.applyMatrix4(m);
  return geo;
}

function nearestCoastPoint(x, z, poly) {
  let best = { d2: Infinity, x, z };
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j].x, az = poly[j].z;
    const bx = poly[i].x, bz = poly[i].z;
    const dx = bx - ax, dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / len2, 0, 1);
    const px = ax + dx * t, pz = az + dz * t;
    const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (d2 < best.d2) best = { d2, x: px, z: pz };
  }
  return best;
}

function createInstancer(geo, items, name, opts = {}) {
  const material = opts.material ?? new THREE.MeshLambertMaterial({
    color: '#ffffff',
    flatShading: true,
    vertexColors: !!opts.vertexColors,
    side: opts.side ?? THREE.FrontSide,
  });
  const mesh = new THREE.InstancedMesh(geo, material, items.length);
  mesh.name = name;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const col = new THREE.Color();
  items.forEach((it, i) => {
    e.set(it.rx || 0, it.ry || 0, it.rz || 0);
    q.setFromEuler(e);
    pos.set(it.x, it.y || 0, it.z);
    const base = it.s ?? 1;
    scl.set(it.sx ?? base, it.sy ?? base, it.sz ?? base);
    m.compose(pos, q, scl);
    mesh.setMatrixAt(i, m);
    if (it.tint) mesh.setColorAt(i, col.setRGB(it.tint[0], it.tint[1], it.tint[2]));
    else if (it.color) mesh.setColorAt(i, col.set(it.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = opts.castShadow ?? true;
  mesh.receiveShadow = opts.receiveShadow ?? true;
  return mesh;
}

function createHillocksMesh(defs) {
  const positions = [];
  const colors = [];
  const low = new THREE.Color('#619f3f');
  const mid = new THREE.Color('#79bd4e');
  const high = new THREE.Color('#92d564');
  const tmp = new THREE.Color();
  defs.forEach((h, idx) => {
    const src = new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    const geo = src.index ? src.toNonIndexed() : src;
    src.dispose();
    const arr = geo.attributes.position.array;
    const scaleX = h.rx ?? h.r ?? 8;
    const scaleZ = h.rz ?? h.r ?? 8;
    const height = h.h;
    for (let i = 0; i < arr.length; i += 9) {
      const t = clamp((arr[i + 1] + arr[i + 4] + arr[i + 7]) / 3, 0, 1);
      if (t < 0.45) tmp.copy(low).lerp(mid, t / 0.45);
      else tmp.copy(mid).lerp(high, (t - 0.45) / 0.55);
      const f = 0.92 + 0.16 * hash(idx * 17.3 + (i / 9) * 1.37);
      for (let k = 0; k < 3; k++) {
        positions.push(
          arr[i + k * 3] * scaleX + h.x,
          arr[i + k * 3 + 1] * height - 0.05,
          arr[i + k * 3 + 2] * scaleZ + h.z,
        );
        colors.push(tmp.r * f, tmp.g * f, tmp.b * f);
      }
    }
    geo.dispose();
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.name = 'hillocks';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createPineTemplate() {
  const parts = [];
  const h = 8;
  const trunkH = h * 0.32;
  parts.push({
    geo: new THREE.CylinderGeometry(h * 0.028, h * 0.055, trunkH, 6),
    color: '#6d4c36',
    pos: [0, trunkH / 2, 0],
  });
  const tones = ['#2f6f46', '#3a7d4f', '#28603d', '#44895a'];
  const layers = 4;
  const baseR = h * 0.24;
  for (let k = 0; k < layers; k++) {
    const t = k / layers;
    const r = baseR * (1 - t * 0.58);
    const ch = h * (0.36 - t * 0.05);
    const y = trunkH * 0.72 + t * h * 0.52 + ch / 2;
    parts.push({
      geo: new THREE.ConeGeometry(r, ch, 7),
      color: tones[k % tones.length],
      pos: [0, y, 0],
      rot: [0, k * 1.3 + 0.4, 0],
    });
  }
  return mergeColoredGeo(parts);
}

function createCypressTemplate() {
  const parts = [];
  const trunkH = 1.7;
  parts.push({ geo: new THREE.CylinderGeometry(0.13, 0.22, trunkH, 6), color: '#6b4a34', pos: [0, trunkH / 2, 0] });
  parts.push({ geo: new THREE.ConeGeometry(1.08, 3.7, 7), color: '#2f6b45', pos: [0, 2.55, 0] });
  parts.push({ geo: new THREE.ConeGeometry(0.92, 3.4, 7), color: '#3a7b4f', pos: [0, 4.55, 0], rot: [0, 0.9, 0] });
  parts.push({ geo: new THREE.ConeGeometry(0.7, 3.0, 7), color: '#285d3c', pos: [0, 6.35, 0], rot: [0, 1.7, 0] });
  return mergeColoredGeo(parts);
}

function createRoundTreeTemplate() {
  const parts = [];
  const h = 6.4;
  const trunkH = h * 0.42;
  parts.push({
    geo: new THREE.CylinderGeometry(h * 0.04, h * 0.075, trunkH, 6),
    color: '#7a5a3c',
    pos: [0, trunkH / 2, 0],
  });
  const tones = ['#4f9a44', '#62ad50', '#3f883c', '#79bd5c'];
  const baseR = h * 0.3;
  const blobs = [
    { p: [0, trunkH + baseR * 0.85, 0], r: baseR, tone: tones[1], f: 1 },
    { p: [baseR * 0.52, trunkH + baseR * 0.62, baseR * 0.18], r: baseR * 0.74, tone: tones[0], f: 0.95 },
    { p: [-baseR * 0.45, trunkH + baseR * 0.66, -baseR * 0.25], r: baseR * 0.78, tone: tones[2], f: 0.96 },
    { p: [baseR * 0.05, trunkH + baseR * 0.62, baseR * 0.55], r: baseR * 0.66, tone: tones[3], f: 1.03 },
  ];
  for (const b of blobs) {
    parts.push({
      geo: new THREE.IcosahedronGeometry(b.r, 0),
      color: b.tone,
      pos: b.p,
      rot: [0.4, 1.1, 0.2],
      scale: [1, 0.88, 1],
      shade: b.f,
    });
  }
  return mergeColoredGeo(parts);
}

function createGrassTuftGeo() {
  const positions = [];
  const colors = [];
  const base = new THREE.Color('#4a8c36');
  const tip = new THREE.Color('#a2dc70');
  const rnd = mulberry32(9182);
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2 + rnd() * 0.5;
    const dx = Math.cos(a), dz = Math.sin(a);
    const px = -dz, pz = dx;
    const w = 0.055 + rnd() * 0.035;
    const lean = 0.2 + rnd() * 0.24;
    const h = 0.34 + rnd() * 0.26;
    const bx = dx * 0.04, bz = dz * 0.04;
    const bL = new THREE.Vector3(bx + px * w, 0.01, bz + pz * w);
    const bR = new THREE.Vector3(bx - px * w, 0.01, bz - pz * w);
    const tp = new THREE.Vector3(bx + dx * lean, h, bz + dz * lean);
    positions.push(bL.x, bL.y, bL.z, bR.x, bR.y, bR.z, tp.x, tp.y, tp.z);
    colors.push(base.r, base.g, base.b, base.r, base.g, base.b, tip.r, tip.g, tip.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function createBlossomGeo() {
  const positions = [];
  const colors = [];
  const petal = new THREE.Color('#ffffff');
  const heart = new THREE.Color('#ffd15a');
  const V = (a, r, y = 0.02) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  const center = new THREE.Vector3(0, 0.015, 0);
  for (let k = 0; k < 5; k++) {
    const a0 = (k / 5) * Math.PI * 2;
    const a1 = ((k + 0.5) / 5) * Math.PI * 2;
    const a2 = ((k + 1) / 5) * Math.PI * 2;
    const l = V(a0, 0.052);
    const t = V(a1, 0.29, 0.04);
    const r = V(a2, 0.052);
    pushTri(positions, colors, l, t, r, petal);
    pushTri(positions, colors, l, r, center, petal);
  }
  const apex = new THREE.Vector3(0, 0.11, 0);
  for (let k = 0; k < 6; k++) {
    const a0 = (k / 6) * Math.PI * 2, a1 = ((k + 1) / 6) * Math.PI * 2;
    pushTri(positions, colors, V(a0, 0.075, 0.045), V(a1, 0.075, 0.045), apex, heart);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function createGazebo() {
  const parts = [];
  const stone = '#cdbb9f';
  const wood = '#c99a63';
  const cream = '#f8f2e6';
  const teal = '#2e7b92';
  const coral = '#dd6a50';
  const gold = '#f3bf4c';
  parts.push({ geo: new THREE.CylinderGeometry(3.55, 3.75, 0.34, 8), color: stone, pos: [0, 0.17, 0] });
  parts.push({ geo: new THREE.CylinderGeometry(3.38, 3.38, 0.16, 8), color: wood, pos: [0, 0.42, 0] });
  const deckTop = 0.5;
  const postH = 2.55;
  const R = 3.02;
  const pts = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    pts.push({ x: Math.cos(a) * R, z: Math.sin(a) * R });
    parts.push({
      geo: new THREE.CylinderGeometry(0.11, 0.14, postH, 6),
      color: cream,
      pos: [Math.cos(a) * R, deckTop + postH / 2, Math.sin(a) * R],
    });
  }
  for (let k = 0; k < 8; k++) {
    if (k === 1) continue; // leave the +Z (south) bay open as the entrance
    const a = pts[k], b = pts[(k + 1) % 8];
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = Math.hypot(dx, dz) - 0.16;
    const ry = Math.atan2(-dz, dx);
    const railGeo = new THREE.BoxGeometry(len, 0.08, 0.09);
    parts.push({ geo: railGeo, color: cream, pos: [mx, deckTop + 1.06, mz], rot: [0, ry, 0] });
    parts.push({ geo: railGeo, color: cream, pos: [mx, deckTop + 0.62, mz], rot: [0, ry, 0] });
  }
  parts.push({
    geo: new THREE.CylinderGeometry(4.18, 4.18, 0.16, 8),
    color: teal,
    pos: [0, deckTop + postH + 0.06, 0],
    rot: [0, Math.PI / 8, 0],
  });
  parts.push({
    geo: new THREE.ConeGeometry(4.15, 1.95, 8),
    color: coral,
    pos: [0, deckTop + postH + 0.14 + 0.975, 0],
    rot: [0, Math.PI / 8, 0],
  });
  parts.push({
    geo: new THREE.IcosahedronGeometry(0.24, 0),
    color: gold,
    pos: [0, deckTop + postH + 0.14 + 1.95 + 0.16, 0],
  });
  // Two simple benches inside.
  parts.push({ geo: new THREE.BoxGeometry(1.5, 0.36, 0.42), color: wood, pos: [0, deckTop + 0.18, -2.15] });
  parts.push({ geo: new THREE.BoxGeometry(0.42, 0.36, 1.5), color: wood, pos: [-2.15, deckTop + 0.18, 0] });
  return mergeColoredMesh(parts, 'gazebo');
}

function createBeachHut() {
  const parts = [];
  const wall = '#f2e1bd';
  const trim = '#c9a878';
  const cream = '#f8f2e6';
  const roof = '#dd6a50';
  const teal = '#2e7b92';
  parts.push({ geo: new THREE.BoxGeometry(3.8, 0.26, 3.2), color: trim, pos: [0, 0.13, 0] });
  parts.push({ geo: new THREE.BoxGeometry(3.4, 2.25, 2.8), color: wall, pos: [0, 0.26 + 1.125, 0] });
  for (const [x, z] of [[-1.68, -1.38], [1.68, -1.38], [-1.68, 1.38], [1.68, 1.38]]) {
    parts.push({ geo: new THREE.BoxGeometry(0.16, 2.25, 0.16), color: trim, pos: [x, 0.26 + 1.125, z] });
  }
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.7, 0);
  roofShape.lineTo(1.7, 0);
  roofShape.lineTo(0, 1.35);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 4.0, bevelEnabled: false });
  roofGeo.translate(0, 0, -2.0);
  roofGeo.rotateY(Math.PI / 2);
  parts.push({ geo: roofGeo, color: roof, pos: [0, 0.26 + 2.25, 0] });
  parts.push({ geo: new THREE.BoxGeometry(4.1, 0.1, 0.14), color: cream, pos: [0, 0.26 + 2.25 + 1.35, 0] });
  // Door and window on the front (+Z).
  parts.push({ geo: new THREE.BoxGeometry(0.85, 1.6, 0.12), color: teal, pos: [-0.55, 0.26 + 0.85, 1.44] });
  parts.push({ geo: new THREE.BoxGeometry(0.95, 0.9, 0.1), color: trim, pos: [0.85, 1.72, 1.43] });
  parts.push({ geo: new THREE.BoxGeometry(0.75, 0.7, 0.12), color: '#ffdf9a', pos: [0.85, 1.72, 1.45] });
  // Striped awning.
  const stripes = 6;
  const awW = 3.35 / stripes;
  for (let k = 0; k < stripes; k++) {
    parts.push({
      geo: new THREE.BoxGeometry(awW, 0.07, 0.95),
      color: k % 2 ? cream : roof,
      pos: [-1.65 + awW * (k + 0.5), 2.42, 1.9],
      rot: [0.32, 0, 0],
    });
  }
  // Small crate beside the hut.
  parts.push({ geo: new THREE.BoxGeometry(0.62, 0.62, 0.62), color: '#c99a5f', pos: [1.95, 0.31, 0.7], rot: [0, 0.3, 0] });
  return mergeColoredMesh(parts, 'beach-hut');
}

function createCoveSandMesh(cx, cz, rx, rz) {
  const positions = [];
  const colors = [];
  const rnd = mulberry32(5531);
  const makeBlob = (ox, oz, srx, srz, tone, y, seed) => {
    const segs = 14;
    const rim = [];
    for (let k = 0; k < segs; k++) {
      const a = (k / segs) * Math.PI * 2;
      const wob = 0.88 + 0.22 * rnd();
      rim.push(new THREE.Vector3(ox + Math.cos(a) * srx * wob, y, oz + Math.sin(a) * srz * wob));
    }
    const center = new THREE.Vector3(ox, y, oz);
    const c = new THREE.Color(tone);
    for (let k = 0; k < segs; k++) {
      const a = rim[k], b = rim[(k + 1) % segs];
      const f = 0.95 + 0.1 * hash(k * 2.3 + seed);
      pushTri(positions, colors, center, a, b, c.clone().multiplyScalar(f));
    }
  };
  makeBlob(0, 0, rx, rz, '#ead3a0', 0.026, 3);
  makeBlob(-0.8, -0.4, rx * 0.7, rz * 0.64, '#f2ddaf', 0.038, 11);
  const mesh = finishGeo(positions, colors, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.position.set(cx, 0, cz);
  mesh.receiveShadow = true;
  mesh.name = 'beach-cove';
  return mesh;
}

function createUmbrellaMesh(umbrellas) {
  const parts = [];
  for (const u of umbrellas) {
    const poleH = u.h ?? 2.35;
    const baseY = u.y ?? 0.05;
    parts.push({
      geo: new THREE.CylinderGeometry(0.045, 0.055, poleH, 5),
      color: '#f3ead6',
      pos: [u.x, baseY + poleH / 2, u.z],
    });
    const canopyY = baseY + poleH;
    const r = u.r ?? 1.65;
    const canopyH = 0.55;
    const apex = new THREE.Vector3(u.x, canopyY + canopyH, u.z);
    const segs = 8;
    for (let k = 0; k < segs; k++) {
      const a0 = (k / segs) * Math.PI * 2;
      const a1 = ((k + 1) / segs) * Math.PI * 2;
      const p0 = new THREE.Vector3(u.x + Math.cos(a0) * r, canopyY, u.z + Math.sin(a0) * r);
      const p1 = new THREE.Vector3(u.x + Math.cos(a1) * r, canopyY, u.z + Math.sin(a1) * r);
      parts.push({ geo: triGeo(apex, p0, p1), color: u.colors[k % u.colors.length] });
    }
    parts.push({
      geo: new THREE.IcosahedronGeometry(0.09, 0),
      color: '#f3bf4c',
      pos: [u.x, canopyY + canopyH + 0.05, u.z],
    });
  }
  const mesh = mergeColoredMesh(parts, 'beach-umbrellas', { side: THREE.DoubleSide });
  return mesh;
}

function createTowelMesh(towels) {
  const parts = [];
  for (const t of towels) {
    const len = t.len ?? 1.75;
    const wid = t.wid ?? 0.82;
    parts.push({ geo: new THREE.BoxGeometry(len, 0.05, wid), color: t.color, pos: [t.x, 0.055, t.z], rot: [0, t.ry || 0, 0] });
    parts.push({ geo: new THREE.BoxGeometry(len * 0.22, 0.06, wid * 0.98), color: '#f7efdd', pos: [t.x, 0.058, t.z], rot: [0, t.ry || 0, 0] });
    parts.push({ geo: new THREE.BoxGeometry(len * 0.98, 0.052, wid * 0.2), color: t.stripe || '#f7efdd', pos: [t.x + 0.35 * Math.cos(t.ry || 0), 0.059, t.z - 0.35 * Math.sin(t.ry || 0)], rot: [0, t.ry || 0, 0] });
  }
  return mergeColoredMesh(parts, 'beach-towels');
}

function createPier() {
  const parts = [];
  const deckZ0 = -2.8, deckZ1 = 13.2;
  const planks = 20;
  const step = (deckZ1 - deckZ0) / planks;
  const woodTones = ['#c79a63', '#bb8c56', '#d0a66e', '#c1935c'];
  for (let i = 0; i < planks; i++) {
    parts.push({
      geo: new THREE.BoxGeometry(3.0, 0.14, step - 0.05),
      color: woodTones[i % woodTones.length],
      pos: [0, 0.04, deckZ0 + step * (i + 0.5)],
      shade: 0.94 + 0.1 * hash(i * 1.7),
    });
  }
  for (const x of [-1.22, 1.22]) {
    parts.push({
      geo: new THREE.BoxGeometry(0.18, 0.24, deckZ1 - deckZ0 + 0.2),
      color: '#8e6a44',
      pos: [x, -0.13, (deckZ0 + deckZ1) / 2],
    });
  }
  const pilingH = 7.4;
  for (const z of [-1.0, 1.8, 4.7, 7.6, 10.5, 12.9]) {
    for (const x of [-1.38, 1.38]) {
      parts.push({
        geo: new THREE.CylinderGeometry(0.16, 0.19, pilingH, 6),
        color: '#7c5a3c',
        pos: [x, 0.2 - pilingH / 2, z],
      });
    }
  }
  const railZ0 = 2.5, railZ1 = 13.0;
  const railLen = railZ1 - railZ0;
  for (const x of [-1.45, 1.45]) {
    for (let z = railZ0; z <= railZ1 + 0.01; z += 2.1) {
      parts.push({
        geo: new THREE.BoxGeometry(0.11, 1.0, 0.11),
        color: '#8e6a44',
        pos: [x, 0.12 + 0.5, Math.min(z, railZ1)],
      });
    }
    parts.push({ geo: new THREE.BoxGeometry(0.09, 0.09, railLen), color: '#a57a4f', pos: [x, 1.1, (railZ0 + railZ1) / 2] });
    parts.push({ geo: new THREE.BoxGeometry(0.07, 0.07, railLen), color: '#a57a4f', pos: [x, 0.68, (railZ0 + railZ1) / 2] });
  }
  const crate = (x, y, z, s, ry, tone = '#c99a5f') => {
    parts.push({ geo: new THREE.BoxGeometry(s, s, s), color: tone, pos: [x, y + s / 2, z], rot: [0, ry, 0] });
    parts.push({ geo: new THREE.BoxGeometry(s * 0.82, 0.05, s * 0.82), color: '#e3bd84', pos: [x, y + s + 0.02, z], rot: [0, ry, 0] });
  };
  crate(-0.55, 0.11, 1.1, 0.9, 0.15);
  crate(-0.62, 1.04, 1.16, 0.62, -0.3, '#b98a55');
  crate(0.78, 0.11, 2.1, 0.72, 0.55, '#c29156');
  parts.push({ geo: new THREE.CylinderGeometry(0.36, 0.4, 0.85, 8), color: '#b98556', pos: [0.86, 0.11 + 0.425, 0.9] });
  parts.push({ geo: new THREE.CylinderGeometry(0.41, 0.41, 0.08, 8), color: '#6f6a63', pos: [0.86, 0.36, 0.9] });
  parts.push({ geo: new THREE.CylinderGeometry(0.4, 0.4, 0.08, 8), color: '#6f6a63', pos: [0.86, 0.73, 0.9] });
  parts.push({ geo: new THREE.TorusGeometry(0.27, 0.055, 4, 9), color: '#d8c59c', pos: [-0.85, 0.14, 3.9], rot: [Math.PI / 2, 0, 0] });
  parts.push({
    geo: cylinderBetweenGeo(new THREE.Vector3(-1.45, 0.8, 8.4), new THREE.Vector3(-3.0, WATER_Y + 0.4, 7.5), 0.035),
    color: '#d8c59c',
  });
  return mergeColoredMesh(parts, 'pier');
}

function createRowboat() {
  const g = new THREE.Group();
  g.name = 'rowboat';
  const parts = [];
  const shape = new THREE.Shape();
  shape.moveTo(-0.55, -1.25);
  shape.lineTo(0.55, -1.25);
  shape.lineTo(0.68, 0.15);
  shape.lineTo(0, 1.65);
  shape.lineTo(-0.68, 0.15);
  shape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false });
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.translate(0, 0.18, 0);
  parts.push({ geo: hullGeo, color: '#e8d8b8' });
  // Interior sole
  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.39, -0.95);
  soleShape.lineTo(0.39, -0.95);
  soleShape.lineTo(0.48, 0.12);
  soleShape.lineTo(0, 1.25);
  soleShape.lineTo(-0.48, 0.12);
  soleShape.closePath();
  const soleGeo = new THREE.ExtrudeGeometry(soleShape, { depth: 0.05, bevelEnabled: false });
  soleGeo.rotateX(Math.PI / 2);
  soleGeo.translate(0, 0.46, 0);
  parts.push({ geo: soleGeo, color: '#bf8f5a' });
  // Thwart benches
  parts.push({ geo: new THREE.BoxGeometry(1.05, 0.07, 0.26), color: '#e6c896', pos: [0, 0.49, -0.55] });
  parts.push({ geo: new THREE.BoxGeometry(1.0, 0.07, 0.26), color: '#e6c896', pos: [0, 0.49, 0.5] });
  // Oars resting across the thwarts
  for (const side of [-1, 1]) {
    parts.push({
      geo: new THREE.BoxGeometry(0.06, 0.05, 2.05),
      color: '#b98a55',
      pos: [side * 0.26, 0.55, 0.05],
      rot: [0, side * 0.12, 0],
    });
    parts.push({
      geo: new THREE.BoxGeometry(0.17, 0.04, 0.52),
      color: '#d2a66c',
      pos: [side * 0.38, 0.55, 1.2],
      rot: [0, side * 0.12, 0],
    });
  }
  // Coral bow stripe
  parts.push({ geo: new THREE.BoxGeometry(0.7, 0.07, 0.22), color: '#e6604c', pos: [0, 0.43, 1.12] });
  const mesh = mergeColoredMesh(parts, 'rowboat-mesh');
  g.add(mesh);
  return g;
}

// ---------------------------------------------------------------------------
// World assembly
// ---------------------------------------------------------------------------

export function buildOriginalWorld(track, kit) {
  const rand = mulberry32(20261215);
  const group = kit ? kit.group : new THREE.Group();
  group.name = 'world';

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

  // --- Extra landmark sites (all outside the track corridor, inside the coast)
  const hillockDefs = [
    { x: 28, z: 8, rx: 9.4, rz: 7.6, h: 4.1 },
    { x: 86, z: 5, rx: 11.2, rz: 9.0, h: 5.0 },
    { x: 99, z: 42, rx: 8.2, rz: 10.0, h: 4.0 },
    { x: 37, z: 58, rx: 10.4, rz: 8.2, h: 4.6 },
    { x: 13, z: 43, rx: 6.2, rz: 7.4, h: 2.9 },
    { x: -140, z: 18, rx: 7.6, rz: 6.8, h: 3.8 },
    { x: 176, z: 36, rx: 5.4, rz: 5.0, h: 2.8 },
    { x: 15, z: 120, rx: 6.4, rz: 5.2, h: 3.1 },
    { x: -62, z: 119, rx: 7.2, rz: 5.8, h: 3.4 },
  ];
  const gazeboPos = { x: 58, z: 28 };
  const covePos = { x: 45, z: 129.2 };
  const hutPos = { x: 62, z: 121 };
  const pierCoast = nearestCoastPoint(-188.5, 86.5, coast);
  const pierOutRaw = { x: pierCoast.x - cX, z: pierCoast.z - cZ };
  const pierOutLen = Math.hypot(pierOutRaw.x, pierOutRaw.z) || 1;
  const pierOut = { x: pierOutRaw.x / pierOutLen, z: pierOutRaw.z / pierOutLen };
  const pierRight = { x: pierOut.z, z: -pierOut.x };
  const pierRotY = Math.atan2(pierOut.x, pierOut.z);
  const pierLand = { x: pierCoast.x - pierOut.x * 4.2, z: pierCoast.z - pierOut.z * 4.2 };

  const avoidZones = [
    { x: lhPos.x, z: lhPos.z, r: 8.2 },
    { x: cottagePos.x, z: cottagePos.z, r: 6.0 },
    { x: gazeboPos.x, z: gazeboPos.z, r: 5.3 },
    { x: covePos.x, z: covePos.z, r: 10.6 },
    { x: hutPos.x, z: hutPos.z, r: 4.4 },
    { x: pierLand.x, z: pierLand.z, r: 4.6 },
    ...hillockDefs.map((h) => ({ x: h.x, z: h.z, r: Math.max(h.rx, h.rz) + 0.8 })),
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

  // =========================================================================
  // Enrichment: hillocks, gazebo, beach cove + hut, pier + rowboat, trees,
  // boulders, cliff-edge stones, flower meadow and grass tufts.
  // =========================================================================
  const extraPlaced = [];
  let rowboat = null;

  function spotFree(x, z, footprint, trackPad, coastMargin, spacing = footprint) {
    if (!pointInPolygon(x, z, coast)) return false;
    if (distToPolygonEdge(x, z, coast) < coastMargin) return false;
    if (distToCenterline(track, x, z) < minFromTrack + trackPad) return false;
    for (const a of avoidZones) {
      if (Math.hypot(x - a.x, z - a.z) < a.r + footprint) return false;
    }
    for (const p of extraPlaced) {
      if (Math.hypot(x - p.x, z - p.z) < p.r + spacing) return false;
    }
    for (const p of placed) {
      if (p.r >= 4.0 && Math.hypot(x - p.x, z - p.z) < footprint + 2.2) return false;
    }
    return true;
  }
  function clusterSpot(cx, cz, spread, footprint, trackPad, coastMargin, tries = 70) {
    for (let t = 0; t < tries; t++) {
      const a = rand() * Math.PI * 2;
      const rr = spread * Math.sqrt(rand());
      const x = cx + Math.cos(a) * rr;
      const z = cz + Math.sin(a) * rr;
      if (spotFree(x, z, footprint, trackPad, coastMargin)) {
        extraPlaced.push({ x, z, r: footprint });
        return { x, z };
      }
    }
    return null;
  }
  function randomSpot(footprint, trackPad, coastMargin, tries = 320) {
    for (let t = 0; t < tries; t++) {
      const x = lerp(track.bounds.minX - 26, track.bounds.maxX + 26, rand());
      const z = lerp(track.bounds.minZ - 26, track.bounds.maxZ + 26, rand());
      if (spotFree(x, z, footprint, trackPad, coastMargin)) {
        extraPlaced.push({ x, z, r: footprint });
        return { x, z };
      }
    }
    return null;
  }

  // --- Rolling grassy hillocks ---------------------------------------------
  group.add(createHillocksMesh(hillockDefs));

  // --- Gazebo in the central meadow ---------------------------------------
  {
    const gazebo = createGazebo();
    gazebo.position.set(gazeboPos.x, 0, gazeboPos.z);
    group.add(gazebo);
    group.add(createSandPatch(gazeboPos.x, gazeboPos.z, 4.8, '#ead7a8', 21));
  }

  // --- Sandy beach cove: umbrellas, towels, beach hut ----------------------
  {
    group.add(createCoveSandMesh(covePos.x, covePos.z, 10.4, 5.5));
    group.add(createUmbrellaMesh([
      { x: 39.6, z: 127.8, r: 1.6, colors: ['#ee6a52', '#f7efdd'], h: 2.35 },
      { x: 47.8, z: 130.6, r: 1.7, colors: ['#2f9bb3', '#f7efdd'], h: 2.5 },
      { x: 51.6, z: 126.9, r: 1.5, colors: ['#f3bb4c', '#f7efdd'], h: 2.2 },
    ]));
    group.add(createTowelMesh([
      { x: 41.3, z: 129.8, ry: 0.25, color: '#ee6a52', stripe: '#2f9bb3' },
      { x: 46.2, z: 127.5, ry: -0.35, color: '#2f9bb3', stripe: '#f3bb4c' },
      { x: 50.1, z: 129.5, ry: 0.5, color: '#f3bb4c', stripe: '#ee6a52' },
      { x: 43.8, z: 131.7, ry: 0.05, color: '#7b6fc9', stripe: '#f7efdd' },
    ]));
    const hut = createBeachHut();
    hut.position.set(hutPos.x, 0, hutPos.z);
    hut.rotation.y = Math.atan2(covePos.x - hutPos.x, covePos.z - hutPos.z);
    group.add(hut);
    group.add(createSandPatch(hutPos.x, hutPos.z, 3.5, '#e6cf9c', 27));
  }

  // --- Wooden pier with crates and a moored rowboat ------------------------
  {
    const pier = createPier();
    pier.position.set(pierCoast.x, 0, pierCoast.z);
    pier.rotation.y = pierRotY;
    group.add(pier);
    rowboat = createRowboat();
    const boatX = pierCoast.x + pierOut.x * 8.4 + pierRight.x * -3.25;
    const boatZ = pierCoast.z + pierOut.z * 8.4 + pierRight.z * -3.25;
    rowboat.position.set(boatX, WATER_Y + 0.05, boatZ);
    rowboat.rotation.y = pierRotY + 0.06;
    group.add(rowboat);
  }

  // --- Extra trees: coastal pines, cypress, round broadleaf and palms ------
  {
    const pineSpots = [];
    const pineClusters = [
      { x: -132, z: 24, spread: 17, count: 5 },
      { x: 172, z: 14, spread: 21, count: 5 },
      { x: -45, z: -114, spread: 17, count: 4 },
    ];
    for (const c of pineClusters) {
      let got = 0;
      for (let t = 0; t < c.count * 5 && got < c.count; t++) {
        const p = clusterSpot(c.x, c.z, c.spread, 2.6, 3.6, 4.8, 70);
        if (!p) continue;
        const s = 0.86 + rand() * 0.42;
        pineSpots.push({
          x: p.x, z: p.z, y: 0, ry: rand() * Math.PI * 2,
          sx: s, sy: s * (0.94 + rand() * 0.12), sz: s,
          tint: [0.88 + rand() * 0.2, 0.9 + rand() * 0.2, 0.86 + rand() * 0.18],
        });
        got++;
      }
    }
    group.add(createInstancer(createPineTemplate(), pineSpots, 'pines', { vertexColors: true }));

    const cypressAnchors = [
      [44, 31], [72, 23], [-176, 59], [-179, 70],
      [52, 114], [70, 115], [-73, 113.5], [102, 117],
    ];
    const cypressSpots = [];
    for (const [cx0, cz0] of cypressAnchors) {
      const p = clusterSpot(cx0, cz0, 2.4, 1.9, 3.5, 4.0, 90);
      if (!p) continue;
      const s = 0.8 + rand() * 0.38;
      cypressSpots.push({
        x: p.x, z: p.z, y: 0, ry: rand() * Math.PI * 2,
        sx: s, sy: s * (0.92 + rand() * 0.16), sz: s,
        tint: [0.86 + rand() * 0.2, 0.9 + rand() * 0.2, 0.86 + rand() * 0.18],
      });
    }
    group.add(createInstancer(createCypressTemplate(), cypressSpots, 'cypresses', { vertexColors: true }));

    const roundSpots = [];
    const roundClusters = [
      { x: 58, z: 28, spread: 28, count: 7 },
      { x: -45, z: 119, spread: 24, count: 2 },
      { x: 95, z: 119, spread: 16, count: 2 },
      { x: -133, z: 27, spread: 20, count: 2 },
      { x: 168, z: 78, spread: 12, count: 1 },
    ];
    for (const c of roundClusters) {
      let got = 0;
      for (let t = 0; t < c.count * 5 && got < c.count; t++) {
        const p = clusterSpot(c.x, c.z, c.spread, 2.8, 3.6, 5.0, 70);
        if (!p) continue;
        const s = 0.82 + rand() * 0.42;
        roundSpots.push({
          x: p.x, z: p.z, y: 0, ry: rand() * Math.PI * 2,
          sx: s, sy: s * (0.9 + rand() * 0.18), sz: s,
          tint: [0.88 + rand() * 0.2, 0.9 + rand() * 0.2, 0.86 + rand() * 0.18],
        });
        got++;
      }
    }
    group.add(createInstancer(createRoundTreeTemplate(), roundSpots, 'round-trees', { vertexColors: true }));

    // A few extra palms near the cove, meadow and lighthouse cape.
    const palmAnchors = [
      [31, 125, 6.2], [58.5, 131.2, 5.8], [73.5, 126, 6.5],
      [92, 124, 6.0], [24, 115.5, 5.7], [44, 15, 6.4],
    ];
    for (const [ax, az, h] of palmAnchors) {
      const p = clusterSpot(ax, az, 2.5, 2.2, 3.6, 4.5, 90);
      if (!p) continue;
      const palm = createPalm(rand, h);
      palm.name = 'extra-palm';
      palm.position.set(p.x, 0, p.z);
      palm.rotation.y = rand() * Math.PI * 2;
      group.add(palm);
    }
  }

  // --- Boulder outcrops and cliff-edge stones (instanced) ------------------
  {
    const rockGeo = new THREE.IcosahedronGeometry(1, 0);
    const rockTones2 = ['#b7ad9f', '#a89c8c', '#c6b7a1', '#9f968a', '#b1a18c'];
    const outcropItems = [];
    const edgeItems = [];
    const pushBoulder = (x, z, size, list = outcropItems) => {
      const sx = size * (0.85 + rand() * 0.35);
      const sz = size * (0.85 + rand() * 0.35);
      const sy = size * (0.55 + rand() * 0.5);
      list.push({
        x, z, y: sy * 0.32,
        rx: (rand() - 0.5) * 0.4, ry: rand() * Math.PI * 2, rz: (rand() - 0.5) * 0.4,
        sx, sy, sz,
        color: rockTones2[Math.floor(rand() * rockTones2.length)],
      });
    };

    for (const h of hillockDefs) {
      const maxR = Math.max(h.rx, h.rz);
      const n = 1 + Math.floor(rand() * 3);
      for (let k = 0; k < n; k++) {
        for (let t = 0; t < 26; t++) {
          const a = rand() * Math.PI * 2;
          const rr = maxR + 3.2 + rand() * 2.6;
          const x = h.x + Math.cos(a) * rr;
          const z = h.z + Math.sin(a) * rr;
          if (!spotFree(x, z, 1.9, 2.0, 2.0, 1.3)) continue;
          extraPlaced.push({ x, z, r: 1.3 });
          pushBoulder(x, z, 0.55 + rand() * 0.85);
          break;
        }
      }
    }
    let outcrops = 0;
    for (let t = 0; t < 60 && outcrops < 12; t++) {
      const p = randomSpot(1.9, 2.0, 2.0, 200);
      if (!p) continue;
      extraPlaced[extraPlaced.length - 1].r = 1.3;
      pushBoulder(p.x, p.z, 0.5 + rand() * 0.9);
      outcrops++;
    }

    // Cliff-edge stones: walk the coast polygon and nestle stones just inside the rim.
    let stoneCount = 0;
    for (let i = 0; i < coast.length && stoneCount < 48; i++) {
      const a = coast[i], b = coast[(i + 1) % coast.length];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 0.01) continue;
      const tx = (b.x - a.x) / len, tz = (b.z - a.z) / len;
      let nx = -tz, nz = tx;
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      if ((cX - mx) * nx + (cZ - mz) * nz < 0) { nx = -nx; nz = -nz; }
      for (let d = 1.4; d < len && stoneCount < 48; d += 4.2 + rand() * 2.7) {
        const t = d / len;
        const inset = 1.25 + rand() * 1.7;
        const along = (rand() - 0.5) * 1.4;
        const x = lerp(a.x, b.x, t) + tx * along + nx * inset;
        const z = lerp(a.z, b.z, t) + tz * along + nz * inset;
        if (!spotFree(x, z, 0.85, 1.7, 1.1, 0.8)) continue;
        extraPlaced.push({ x, z, r: 0.8 });
        pushBoulder(x, z, 0.32 + rand() * 0.55, edgeItems);
        stoneCount++;
      }
    }
    const rockMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
    group.add(createInstancer(rockGeo, outcropItems, 'rocks-outcrop', { material: rockMat }));
    group.add(createInstancer(rockGeo, edgeItems, 'rocks-edge', { material: rockMat }));
  }

  // --- Flower meadow (instanced stems + blossom heads) ---------------------
  {
    const flowerClusters = [
      { x: 58, z: 28, spread: 34, count: 96 },
      { x: 37, z: 58, spread: 18, count: 40 },
      { x: 45, z: 129.2, spread: 17, count: 36 },
      { x: -62, z: 119, spread: 16, count: 30 },
      { x: -140, z: 18, spread: 15, count: 22 },
      { x: 86, z: 5, spread: 16, count: 20 },
    ];
    const meadowTones = ['#ff7a67', '#ffd25a', '#fff5e3', '#ff9dc2', '#b8a1ff', '#ff8f4d'];
    const heads = [];
    for (const c of flowerClusters) {
      let got = 0;
      for (let t = 0; t < c.count * 4 && got < c.count; t++) {
        const p = clusterSpot(c.x, c.z, c.spread, 0.4, 1.7, 1.5, 35);
        if (!p) continue;
        const stemH = 0.4 + rand() * 0.32;
        const fs = 0.9 + rand() * 0.65;
        heads.push({
          x: p.x, z: p.z, y: stemH + 0.02,
          rx: (rand() - 0.5) * 0.35, ry: rand() * Math.PI * 2, rz: (rand() - 0.5) * 0.35,
          sx: fs, sy: fs * 0.9, sz: fs,
          color: meadowTones[Math.floor(rand() * meadowTones.length)],
          stemH,
        });
        got++;
      }
    }
    const stems = heads.map((h) => ({ x: h.x, z: h.z, y: 0, ry: h.ry, sx: 1, sy: h.stemH, sz: 1 }));
    const stemGeo = new THREE.CylinderGeometry(0.02, 0.03, 1, 4);
    stemGeo.translate(0, 0.5, 0);
    group.add(createInstancer(stemGeo, stems, 'meadow-stems', {
      material: new THREE.MeshLambertMaterial({ color: '#4f9240', flatShading: true }),
      castShadow: false,
      receiveShadow: false,
    }));
    group.add(createInstancer(createBlossomGeo(), heads, 'meadow-flowers', {
      vertexColors: true,
      side: THREE.DoubleSide,
      castShadow: false,
      receiveShadow: false,
    }));
  }

  // --- Tall grass tufts (instanced) ----------------------------------------
  {
    const grassClusters = [
      { x: 58, z: 28, spread: 36, count: 108 },
      { x: 2, z: 120, spread: 24, count: 42 },
      { x: 172, z: 14, spread: 20, count: 26 },
      { x: -45, z: -114, spread: 18, count: 20 },
      { x: -140, z: 18, spread: 17, count: 18 },
      { x: -85, z: 118, spread: 20, count: 22 },
    ];
    const tufts = [];
    for (const c of grassClusters) {
      let got = 0;
      for (let t = 0; t < c.count * 4 && got < c.count; t++) {
        const p = clusterSpot(c.x, c.z, c.spread, 0.55, 1.75, 1.5, 35);
        if (!p) continue;
        const s = 1.1 + rand() * 0.95;
        tufts.push({
          x: p.x, z: p.z, y: 0, ry: rand() * Math.PI * 2,
          sx: s * (0.85 + rand() * 0.35), sy: s, sz: s * (0.85 + rand() * 0.35),
          tint: [0.86 + rand() * 0.22, 0.92 + rand() * 0.16, 0.8 + rand() * 0.2],
        });
        got++;
      }
    }
    group.add(createInstancer(createGrassTuftGeo(), tufts, 'grass-tufts', {
      vertexColors: true,
      side: THREE.DoubleSide,
      castShadow: false,
      receiveShadow: false,
    }));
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

    // Moored rowboat bobs gently beside the pier.
    if (rowboat) {
      rowboat.position.y = WATER_Y + 0.05 + Math.sin(time * 1.3 + 1.4) * 0.07;
      rowboat.rotation.z = Math.sin(time * 0.95 + 0.8) * 0.04;
      rowboat.rotation.x = Math.sin(time * 0.8 + 0.3) * 0.03;
    }
  }

  if (kit) {
    // The wrapper calls built.update(dt, time) and kit.runUpdates(dt, time),
    // so only coast/landmark metadata is registered here (no duplicate update).
    kit.setCoast(coast);
    kit.setLandmark(lhPos.x, lhPos.z);
  }
  return {
    group,
    update,
    coast,
    landmarkPos: lhPos,
    lighthousePos: lhPos,
    cottagePos,
    gazeboPos,
    covePos,
    hutPos,
    pierPos: { x: pierCoast.x, z: pierCoast.z },
    trackBounds: track.bounds,
  };
}
