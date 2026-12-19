import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Savanna Sprint — handcrafted circuit data.
// Clockwise safari circuit (~1008 m, centre ~(0,0), extents within +-150 m):
//   start/finish long savanna straight (east, ~140 m) -> fast T1 sweeper (right)
//   -> short straight -> tight left/right chicane -> short straight
//   -> tight hairpin (right, 180 deg) -> short straight -> left sweeper
//   -> diagonal straight with a gentle left kink -> long final right carousel
//   back onto the main straight.
// ---------------------------------------------------------------------------

export const SAFARI_CONTROL_POINTS = [
  [-77, -145.7], [-59.1, -145.7], [-42.1, -145.7], [-24.2, -145.7],
  [-7.2, -145.7], [10.7, -145.7], [27.6, -145.7], [45.6, -145.7],
  [62.5, -145.7],
  // T1 fast right-hand sweeper
  [83.3, -143], [102.7, -135.2], [119.5, -122.7], [132, -107.1],
  [140.7, -88.1], [144.3, -67.5], [142.6, -46.6],
  // east straight
  [139, -30.1], [135.3, -12.6], [131.7, 3.9], [128.2, 20.4],
  // chicane (left, then right)
  [127.6, 27.3], [128.3, 33.2], [130.6, 39.7], [138.1, 54.8],
  [140.4, 61.3], [141.1, 67.2], [140.5, 74.1],
  // run down to the hairpin
  [136.5, 92.7], [132.7, 110.3], [128.7, 128.9],
  // tight right-hand hairpin
  [126.7, 134.5], [123.2, 139.3], [118.5, 142.9], [112.9, 145.1],
  [107, 145.7], [100.2, 144.2], [95.1, 141.3], [90.9, 137],
  [88.1, 131.8], [86.9, 126], [87.3, 120.1],
  // hairpin exit + left-hand sweeper back across the infield
  [91.1, 102.3], [94.9, 84.5], [96.3, 65.5], [92.4, 47],
  [83, 29.4], [69.8, 15.8], [53.3, 6.4],
  // diagonal straight with a gentle left kink
  [39.3, 0.8], [24.3, -5.2], [10.3, -10.8], [1.8, -13.2],
  [-7, -13.8], [-24.1, -13.1], [-41.1, -12.3], [-57.1, -11.7],
  [-74.2, -11],
  // long final right-hand carousel around the western side
  [-94, -13.1], [-111.4, -20.3], [-126.8, -32.9], [-137.5, -48.5],
  [-143.5, -67.5], [-143.9, -86.3], [-138.7, -105.5], [-128.7, -121.6],
  [-113.8, -134.8], [-96.7, -142.8],
];

const PALETTE = {
  sky: '#9ccfe0',
  fog: { color: '#e2d2a8', near: 270, far: 820 },
  hemi: { sky: '#fff0cf', ground: '#8d7647', intensity: 1.32 },
  sun: { color: '#ffe1a8', intensity: 2.75 },
  offroadLabel: 'DUST',
  track: {
    asphalt: '#695c54',
    runoffA: '#b5653a',
    runoffB: '#aa5c34',
    edgeLine: '#f6e7c4',
    cream: '#f4e4bd',
    wallPattern: [
      '#d9a441', '#d9a441', '#b5532f', '#d9a441', '#6f7d3a', '#d9a441',
      '#f1e2bd', '#d9a441', '#b5532f', '#d9a441', '#6f7d3a', '#d9a441',
      '#c97b3c', '#d9a441',
    ],
    wallInner: '#e7d3a6',
    wallOuter: '#d4bb8a',
    checkerDark: '#3a2e26',
    postA: '#b5432a',
    postB: '#f5e6c4',
    finial: '#e0a63a',
    flagColors: ['#c9452c', '#f0b23f', '#5d7a3a', '#f5e6c4', '#8a4b2a', '#d9772f'],
  },
  minimap: {
    bg: 'rgba(240, 228, 195, 0.85)',
    land: '#c9b172',
    shoulder: '#b96a3d',
    road: '#695c54',
    start: '#fff3d6',
  },
};

// ---------------------------------------------------------------------------
// Small geometry helpers
// ---------------------------------------------------------------------------

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rTop, rBot, h, seg = 8) => new THREE.CylinderGeometry(rTop, rBot, h, seg);
const cone = (r, h, seg = 8) => new THREE.ConeGeometry(r, h, seg);
const ico = (r, detail = 0) => new THREE.IcosahedronGeometry(r, detail);

/**
 * Merge a list of textured-by-vertex-color primitives into one BufferGeometry.
 * Each part: { geo, color, pos?, rot?, order?, scale?, shade?, pre? }.
 */
function mergeParts(parts) {
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  const m = new THREE.Matrix4();
  const l = new THREE.Matrix4();
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  for (const p of parts) {
    const src = p.geo;
    const g = src.index ? src.toNonIndexed() : src.clone();
    const s = p.scale ?? 1;
    const sx = Array.isArray(s) ? s[0] : s;
    const sy = Array.isArray(s) ? s[1] : s;
    const sz = Array.isArray(s) ? s[2] : s;
    const r = p.rot ?? [0, 0, 0];
    e.set(r[0], r[1], r[2], p.order ?? 'XYZ');
    q.setFromEuler(e);
    const pp = p.pos ?? [0, 0, 0];
    l.compose(v.set(pp[0], pp[1], pp[2]), q, sc.set(sx, sy, sz));
    if (p.pre) m.copy(p.pre).multiply(l);
    else m.copy(l);
    g.applyMatrix4(m);
    const a = g.attributes.position;
    c.set(p.color ?? '#ffffff');
    const f = p.shade ?? 1;
    const cr = c.r * f;
    const cg = c.g * f;
    const cb = c.b * f;
    for (let i = 0; i < a.count; i++) {
      pos.push(a.getX(i), a.getY(i), a.getZ(i));
      col.push(cr, cg, cb);
    }
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Bake a translation + yaw + uniform scale into parts (returns new part objects with `pre`). */
function placeParts(parts, x, y, z, rotY = 0, scale = 1) {
  const s = Array.isArray(scale) ? scale : [scale, scale, scale];
  const M = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)),
    new THREE.Vector3(s[0], s[1], s[2]),
  );
  return parts.map((p) => ({ ...p, pre: p.pre ? M.clone().multiply(p.pre) : M.clone() }));
}

/** Add a flat triangle-fan blob to pos/col arrays (faces up). */
function addFan(pos, col, { cx, cz, rx, rz, segs, y, color, rng, jitter = 0.1, shade = 0.1, rot = 0 }) {
  const base = new THREE.Color(color);
  const pts = [];
  for (let k = 0; k < segs; k++) {
    const a = rot + (k / segs) * Math.PI * 2;
    const f = 1 + (rng() - 0.5) * 2 * jitter;
    pts.push([cx + Math.cos(a) * rx * f, y, cz + Math.sin(a) * rz * f]);
  }
  for (let k = 0; k < segs; k++) {
    const a = pts[k];
    const b = pts[(k + 1) % segs];
    const cc = base.clone().multiplyScalar(1 - shade * 0.5 + rng() * shade);
    // Winding: centre -> next -> current so the face normal points +Y.
    pos.push(cx, y, cz, b[0], b[1], b[2], a[0], a[1], a[2]);
    col.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b, cc.r, cc.g, cc.b);
  }
}

function flatVertexMesh(pos, col, material, name) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  if (name) mesh.name = name;
  return mesh;
}

/** Jittered low-poly boulder (shared vertices hash to the same offset, so no cracks). */
function rockGeo(radius, seed, stretch = 0.85, detail = 0) {
  const g = new THREE.IcosahedronGeometry(radius, detail);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed * 1.7) * 43758.5453;
    const f = 0.8 + 0.4 * (h - Math.floor(h));
    p.setXYZ(i, x * f, y * f * stretch, z * f);
  }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// Low-poly builders (each returns a parts array merged into one mesh)
// ---------------------------------------------------------------------------

function acaciaGeos() {
  const trunk = [
    { geo: cyl(0.26, 0.46, 3.0, 6), color: '#7a5a3b', pos: [0, 1.5, 0], rot: [0.04, 0, -0.06] },
    { geo: cyl(0.16, 0.3, 2.2, 6), color: '#74553a', pos: [0, 3.6, 0], rot: [-0.03, 0, 0.04] },
    { geo: cyl(0.13, 0.22, 2.6, 5), color: '#6f5136', pos: [0.88, 3.35, 0], rot: [0, 0, -0.75] },
    { geo: cyl(0.13, 0.22, 2.6, 5), color: '#6f5136', pos: [-0.88, 3.35, 0], rot: [0, 0, 0.75] },
    { geo: cyl(0.12, 0.2, 2.5, 5), color: '#6a4d34', pos: [0, 3.3, 0.85], rot: [0.75, 0, 0] },
    { geo: cyl(0.12, 0.2, 2.5, 5), color: '#6a4d34', pos: [0, 3.3, -0.85], rot: [-0.75, 0, 0] },
  ];
  // Flat-topped umbrella crown: 4 flattened lobes, grayscale shading tinted per instance.
  const canopy = [
    { geo: ico(3.3, 1), color: '#ffffff', shade: 1.0, pos: [0, 5.25, 0], scale: [1.32, 0.32, 1.2] },
    { geo: ico(2.5, 1), color: '#ffffff', shade: 0.93, pos: [1.95, 4.95, 0.55], scale: [1.25, 0.3, 1.15] },
    { geo: ico(2.45, 1), color: '#ffffff', shade: 0.9, pos: [-1.85, 5.0, -0.5], scale: [1.2, 0.3, 1.25] },
    { geo: ico(2.1, 1), color: '#ffffff', shade: 0.97, pos: [0.25, 5.5, 0.45], scale: [1.25, 0.28, 1.2] },
    { geo: ico(2.0, 1), color: '#ffffff', shade: 0.88, pos: [-0.5, 4.9, 1.75], scale: [1.2, 0.28, 1.1] },
  ];
  return { trunkGeo: mergeParts(trunk), canopyGeo: mergeParts(canopy) };
}

function baobabParts() {
  const parts = [
    { geo: cyl(1.85, 2.4, 1.4, 9), color: '#93816a', pos: [0, 0.7, 0] },
    { geo: ico(1.95, 1), color: '#a8957a', pos: [0, 2.6, 0], scale: [1.02, 1.22, 1.02] },
    { geo: cyl(1.05, 1.55, 1.5, 8), color: '#9d8a70', pos: [0, 4.75, 0] },
  ];
  const az = [0.25, 1.45, 2.7, 3.85, 5.1];
  const tilt = [0.95, 1.08, 0.9, 1.02, 0.86];
  for (let k = 0; k < 5; k++) {
    const a = az[k];
    const t = tilt[k];
    const len = 2.5 + (k % 2) * 0.35;
    const dir = [Math.sin(a) * Math.sin(t), Math.cos(t), Math.cos(a) * Math.sin(t)];
    const base = [Math.sin(a) * 0.75, 5.15, Math.cos(a) * 0.75];
    parts.push({
      geo: cyl(0.28, 0.55, len, 6),
      color: k % 2 ? '#97846b' : '#a08d73',
      pos: [base[0] + dir[0] * len * 0.42, base[1] + dir[1] * len * 0.42, base[2] + dir[2] * len * 0.42],
      rot: [t, a, 0],
      order: 'YXZ',
    });
    parts.push({
      geo: ico(0.82, 0),
      color: k % 2 ? '#6f8a3c' : '#7b9442',
      pos: [base[0] + dir[0] * (len * 0.86), base[1] + dir[1] * (len * 0.86) + 0.15, base[2] + dir[2] * (len * 0.86)],
      scale: [1.15, 0.5, 1.15],
    });
  }
  parts.push({ geo: ico(0.95, 0), color: '#7b9442', pos: [0, 6.9, 0], scale: [1.2, 0.5, 1.2] });
  return parts;
}

function grassTuftGeo() {
  const pos = [];
  const col = [];
  const blades = 7;
  for (let b = 0; b < blades; b++) {
    const a = (b / blades) * Math.PI * 2 + (b % 2) * 0.35;
    const lean = 0.2 + (b % 3) * 0.14;
    const h = 0.95 + (b % 3) * 0.32;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const px = -dz * 0.085;
    const pz = dx * 0.085;
    const bx = dx * 0.14;
    const bz = dz * 0.14;
    const tipX = bx + dx * lean * h;
    const tipZ = bz + dz * lean * h;
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, tipX, h, tipZ);
    col.push(0.64, 0.64, 0.64, 0.64, 0.64, 0.64, 1.08, 1.08, 1.08);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

function scrubParts() {
  return [
    { geo: ico(0.9, 0), color: '#ffffff', shade: 1.0, pos: [0, 0.5, 0], scale: [1, 0.72, 1] },
    { geo: ico(0.64, 0), color: '#ffffff', shade: 0.9, pos: [0.72, 0.38, 0.22], scale: [1, 0.72, 1] },
    { geo: ico(0.58, 0), color: '#ffffff', shade: 0.94, pos: [-0.58, 0.36, -0.32], scale: [1, 0.72, 1] },
    { geo: ico(0.5, 0), color: '#ffffff', shade: 1.04, pos: [0.1, 0.85, -0.45], scale: [1, 0.7, 1] },
  ];
}

function reedParts() {
  const parts = [];
  const rngStems = [[-0.18, -0.05, 1.75, 0.06], [0.08, 0.12, 2.05, -0.04], [0.22, -0.12, 1.55, 0.05], [-0.04, 0.2, 1.9, 0.03]];
  rngStems.forEach(([x, z, h, tilt], i) => {
    const col = i % 2 ? '#7c913f' : '#8d9c48';
    parts.push({ geo: cyl(0.045, 0.06, h, 5), color: col, pos: [x, h / 2, z], rot: [tilt, 0, i % 2 ? 0.06 : -0.05] });
    parts.push({ geo: cyl(0.085, 0.085, 0.36, 5), color: '#6b4425', pos: [x + tilt * h * 0.8, h + 0.12, z], rot: [tilt, 0, i % 2 ? 0.06 : -0.05] });
  });
  // A couple of leaf blades
  parts.push({ geo: cone(0.12, 1.2, 4), color: '#93a04e', pos: [-0.32, 0.55, 0.12], rot: [0.2, 0, 0.35] });
  parts.push({ geo: cone(0.11, 1.0, 4), color: '#7c913f', pos: [0.3, 0.5, -0.2], rot: [-0.25, 0, -0.4] });
  return parts;
}

function termiteParts() {
  return [
    { geo: cyl(0.95, 1.55, 1.6, 7), color: '#ad643a', pos: [0, 0.8, 0] },
    { geo: cyl(0.62, 0.95, 1.5, 6), color: '#b96f42', pos: [0.1, 2.2, -0.05], rot: [0.05, 0, 0.06] },
    { geo: cone(0.46, 1.55, 6), color: '#c67d4d', pos: [0.19, 3.65, -0.12], rot: [0.04, 0, 0.08] },
    { geo: cone(0.5, 2.1, 6), color: '#b06840', pos: [-0.8, 1.05, 0.25], rot: [0.1, 0, 0.2] },
    { geo: cone(0.42, 1.6, 5), color: '#bd7446', pos: [0.65, 0.8, 0.5], rot: [-0.12, 0, -0.22] },
    { geo: ico(0.55, 0), color: '#a45f38', pos: [-0.35, 0.4, -0.6], scale: [1.2, 0.7, 1.1] },
  ];
}

function rondavelParts({ x, z, r, wallH, roofH, plinth = 0.5, doorDir = 0, wall = '#e6d3ad', thatchA = '#c39a48', thatchB = '#cfa54f' }) {
  const parts = [];
  parts.push({ geo: cyl(r + 0.35, r + 0.6, plinth, 12), color: '#9a8468', pos: [x, plinth / 2, z] });
  parts.push({ geo: cyl(r, r + 0.15, wallH, 12), color: wall, pos: [x, plinth + wallH / 2, z] });
  const eaveY = plinth + wallH;
  parts.push({ geo: cyl(r + 1.15, r + 1.45, 0.5, 12), color: '#94702f', pos: [x, eaveY + 0.2, z] });
  const frH = roofH * 0.55;
  parts.push({ geo: cyl(r * 0.5, r + 1.3, frH, 12), color: thatchA, pos: [x, eaveY + 0.45 + frH / 2, z] });
  const cnH = roofH * 0.55;
  parts.push({ geo: cone(r * 0.56, cnH, 12), color: thatchB, pos: [x, eaveY + 0.45 + frH + cnH / 2 - 0.15, z] });
  const apexY = eaveY + 0.45 + frH + cnH - 0.15;
  // Flag pole at the peak
  parts.push({ geo: cyl(0.07, 0.11, 1.7, 5), color: '#6e5030', pos: [x, apexY + 0.75, z] });
  parts.push({ geo: ico(0.13, 0), color: '#e0b04a', pos: [x, apexY + 1.62, z] });
  // Door + two windows on the doorDir side
  const dirs = [doorDir, doorDir - 0.95, doorDir + 0.95];
  dirs.forEach((a, i) => {
    const dx = Math.sin(a);
    const dz = Math.cos(a);
    if (i === 0) {
      parts.push({ geo: box(1.2, 2.05, 0.22), color: '#5b3a22', pos: [x + dx * (r + 0.02), plinth + 1.0, z + dz * (r + 0.02)], rot: [0, a, 0] });
      parts.push({ geo: box(1.45, 0.2, 0.3), color: '#7a5a36', pos: [x + dx * (r + 0.08), plinth + 2.12, z + dz * (r + 0.08)], rot: [0, a, 0] });
    } else {
      parts.push({ geo: box(0.98, 0.88, 0.16), color: '#6e5030', pos: [x + dx * (r + 0.04), plinth + wallH * 0.6, z + dz * (r + 0.04)], rot: [0, a, 0] });
      parts.push({ geo: box(0.74, 0.64, 0.2), color: '#ffd27a', pos: [x + dx * (r + 0.05), plinth + wallH * 0.6, z + dz * (r + 0.05)], rot: [0, a, 0] });
    }
  });
  return { parts, apex: [x, apexY + 1.62, z] };
}

function tentParts({ canvas = '#eadbb6', stripe = '#b5532f', trim = '#7a5a36', door = '#4a3524' }) {
  const parts = [];
  const w = 1.9;
  const h = 2.55;
  const len = 4.3;
  const shape = new THREE.Shape();
  shape.moveTo(-w, 0);
  shape.lineTo(w, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const body = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
  body.translate(0, 0, -len / 2);
  parts.push({ geo: body, color: canvas });
  parts.push({ geo: box(0.2, 0.16, len + 0.3), color: trim, pos: [0, h + 0.04, 0] });
  // Striped roof panels
  parts.push({ geo: box(0.4, 3.18, len + 0.08), color: stripe, pos: [-1.01, 1.32, 0], rot: [0, 0, -0.64] });
  parts.push({ geo: box(0.26, 3.14, len + 0.06), color: stripe, shade: 1.08, pos: [0.97, 1.34, 0], rot: [0, 0, 0.64] });
  // Doorway, frame poles and a small awning
  parts.push({ geo: box(1.0, 1.75, 0.1), color: door, pos: [0, 0.95, len / 2 + 0.02] });
  parts.push({ geo: box(1.18, 0.12, 0.12), color: trim, pos: [0, 1.88, len / 2 + 0.05] });
  parts.push({ geo: box(0.12, 1.95, 0.12), color: trim, pos: [-0.57, 0.97, len / 2 + 0.06] });
  parts.push({ geo: box(0.12, 1.95, 0.12), color: trim, pos: [0.57, 0.97, len / 2 + 0.06] });
  parts.push({ geo: box(1.75, 0.08, 0.95), color: canvas, shade: 0.93, pos: [0, 2.02, len / 2 + 0.45], rot: [0.32, 0, 0] });
  // Guy ropes' pegs
  for (const sx of [-1, 1]) {
    parts.push({ geo: box(0.08, 0.5, 0.08), color: trim, pos: [sx * 2.55, 0.25, len / 2 + 0.35], rot: [0, 0, sx * 0.35] });
  }
  return parts;
}

function jeepParts(body = '#b89a5e', canvas = '#e6d7b0') {
  const parts = [];
  const dark = '#3c3832';
  const tire = '#2c2927';
  const metal = '#8f8a80';
  parts.push({ geo: box(1.9, 0.5, 4.1), color: '#4a4338', pos: [0, 0.72, 0] });
  parts.push({ geo: box(1.72, 0.56, 1.35), color: body, pos: [0, 1.24, 1.3] });
  parts.push({ geo: box(1.86, 0.62, 2.0), color: body, pos: [0, 1.3, -0.8] });
  parts.push({ geo: box(0.62, 0.5, 0.55), color: '#5f564a', pos: [-0.45, 1.72, -0.35] });
  parts.push({ geo: box(0.62, 0.5, 0.55), color: '#5f564a', pos: [0.45, 1.72, -0.35] });
  parts.push({ geo: box(1.5, 0.55, 0.34), color: '#5f564a', pos: [0, 1.95, -0.68] });
  for (const [px, pz] of [[-0.88, 0.55], [0.88, 0.55], [-0.88, -1.7], [0.88, -1.7]]) {
    parts.push({ geo: box(0.09, 1.35, 0.09), color: dark, pos: [px, 2.0, pz] });
  }
  parts.push({ geo: box(2.0, 0.14, 2.5), color: canvas, pos: [0, 2.72, -0.55] });
  parts.push({ geo: box(1.92, 0.1, 0.12), color: dark, pos: [0, 2.66, 0.58] });
  parts.push({ geo: box(1.68, 0.85, 0.1), color: '#7fa7ad', pos: [0, 2.02, 0.72], rot: [-0.18, 0, 0] });
  parts.push({ geo: box(1.74, 0.12, 0.16), color: dark, pos: [0, 2.42, 0.65] });
  parts.push({ geo: box(2.02, 0.2, 0.22), color: metal, pos: [0, 0.72, 2.08] });
  parts.push({ geo: box(2.02, 0.2, 0.22), color: metal, pos: [0, 0.72, -2.08] });
  parts.push({ geo: cyl(0.06, 0.06, 1.5, 5), color: dark, pos: [0.93, 1.95, 0.9] });
  parts.push({ geo: cyl(0.44, 0.44, 0.26, 10), color: tire, pos: [0, 1.5, -2.14], rot: [Math.PI / 2, 0, 0] });
  for (const [wx, wz] of [[-1.02, 1.32], [1.02, 1.32], [-1.02, -1.32], [1.02, -1.32]]) {
    parts.push({ geo: cyl(0.5, 0.5, 0.36, 10), color: tire, pos: [wx, 0.5, wz], rot: [0, 0, Math.PI / 2] });
    parts.push({ geo: cyl(0.22, 0.22, 0.39, 8), color: '#b3aca0', pos: [wx, 0.5, wz], rot: [0, 0, Math.PI / 2] });
  }
  parts.push({ geo: cyl(0.2, 0.2, 1.3, 7), color: '#d9c89c', pos: [-0.45, 2.95, -0.8], rot: [0, 0, Math.PI / 2] });
  parts.push({ geo: box(0.8, 0.42, 0.7), color: '#6d7a45', pos: [0.5, 3.0, -0.9] });
  parts.push({ geo: box(0.6, 0.36, 0.55), color: '#a34e2e', pos: [0.4, 2.98, 0.2] });
  // Extra safari details: side mirror + jerry cans
  parts.push({ geo: box(0.08, 0.22, 0.3), color: dark, pos: [-1.02, 2.05, 0.82] });
  parts.push({ geo: box(0.08, 0.22, 0.3), color: dark, pos: [1.02, 2.05, 0.82] });
  parts.push({ geo: box(0.26, 0.5, 0.38), color: '#8a3f2a', pos: [-0.7, 1.88, -1.95] });
  parts.push({ geo: box(0.26, 0.5, 0.38), color: '#6d7a45', pos: [0.7, 1.88, -1.95] });
  return parts;
}

function windpumpTowerParts() {
  const parts = [];
  const steel = '#7d766b';
  const steelD = '#69635a';
  const H = 8.9;
  const corners = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
  for (const c of corners) {
    const bx = Math.cos(c) * 1.35;
    const bz = Math.sin(c) * 1.35;
    const tx = Math.cos(c) * 0.34;
    const tz = Math.sin(c) * 0.34;
    const dx = tx - bx;
    const dz = tz - bz;
    const tilt = Math.atan2(Math.hypot(dx, dz), H);
    const yaw = Math.atan2(dx, dz);
    const len = Math.hypot(dx, dz, H);
    parts.push({
      geo: cyl(0.07, 0.11, len, 5),
      color: steel,
      pos: [(bx + tx) / 2, H / 2, (bz + tz) / 2],
      rot: [tilt, yaw, 0],
      order: 'YXZ',
    });
  }
  [[2.6, 1.05], [5.0, 0.78], [7.2, 0.56]].forEach(([y, r]) => {
    for (let i = 0; i < 4; i++) {
      const c1 = corners[i];
      const c2 = corners[(i + 1) % 4];
      const x1 = Math.cos(c1) * r;
      const z1 = Math.sin(c1) * r;
      const x2 = Math.cos(c2) * r;
      const z2 = Math.sin(c2) * r;
      const dx = x2 - x1;
      const dz = z2 - z1;
      parts.push({
        geo: box(Math.hypot(dx, dz), 0.07, 0.07),
        color: steelD,
        pos: [(x1 + x2) / 2, y, (z1 + z2) / 2],
        rot: [0, Math.atan2(-dz, dx), 0],
      });
    }
  });
  for (const side of [0, 1]) {
    const c1 = corners[side];
    const c2 = corners[(side + 1) % 4];
    for (const [yA, yB, rA, rB] of [[0.4, 4.9, 1.28, 0.78], [2.7, 7.2, 1.03, 0.56]]) {
      const ax = Math.cos(c1) * rA;
      const az = Math.sin(c1) * rA;
      const bx = Math.cos(c2) * rB;
      const bz = Math.sin(c2) * rB;
      const dy = yB - yA;
      const dx = bx - ax;
      const dz = bz - az;
      const len = Math.hypot(dx, dy, dz);
      parts.push({
        geo: box(0.06, len, 0.06),
        color: steelD,
        pos: [(ax + bx) / 2, (yA + yB) / 2, (az + bz) / 2],
        rot: [Math.atan2(Math.hypot(dx, dz), dy), Math.atan2(dx, dz), 0],
        order: 'YXZ',
      });
    }
  }
  parts.push({ geo: box(1.0, 0.14, 1.0), color: '#5c574f', pos: [0, H, 0] });
  parts.push({ geo: box(0.46, 0.46, 0.75), color: '#4f4a43', pos: [0, H + 0.3, -0.05] });
  parts.push({ geo: box(0.12, 0.12, 2.5), color: steel, pos: [0, H + 0.36, -1.55] });
  parts.push({ geo: box(0.07, 1.05, 1.5), color: '#b5432a', pos: [0, H + 0.36, -3.05] });
  parts.push({ geo: box(0.09, 0.34, 1.52), color: '#f2e4c2', pos: [0, H + 0.36, -3.05] });
  // Water trough + pipe
  parts.push({ geo: box(2.8, 0.72, 1.05), color: '#8a7a68', pos: [2.7, 0.36, 1.7] });
  parts.push({ geo: box(2.4, 0.08, 0.7), color: '#3f9ab8', pos: [2.7, 0.73, 1.7] });
  parts.push({ geo: cyl(0.05, 0.05, 2.3, 5), color: steelD, pos: [1.55, 0.62, 1.7], rot: [0, 0, 1.25] });
  return parts;
}

function windpumpRotorParts() {
  const parts = [];
  parts.push({ geo: new THREE.TorusGeometry(2.05, 0.07, 4, 22), color: '#9a958b' });
  parts.push({ geo: cyl(0.24, 0.28, 0.42, 8), color: '#6a655d', pos: [0, 0, 0.05], rot: [Math.PI / 2, 0, 0] });
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    parts.push({ geo: box(0.07, 2.0, 0.05), color: '#8a857c', pos: [0, 0, 0.02], rot: [0, 0, a - Math.PI / 2] });
  }
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2;
    parts.push({
      geo: box(0.36, 1.45, 0.05),
      color: k % 4 === 0 ? '#c9452c' : '#e8e1d2',
      pos: [Math.cos(a) * 1.24, Math.sin(a) * 1.24, 0.11],
      rot: [0, 0.5, a - Math.PI / 2],
      order: 'ZYX',
    });
  }
  return parts;
}

function campFence(cx, cz, radius, a0, a1, segs) {
  const parts = [];
  const wood = '#7d5c3a';
  const woodD = '#6a4c2f';
  const woodL = '#8f6c45';
  const posts = [];
  for (let k = 0; k <= segs; k++) {
    const a = a0 + ((a1 - a0) * k) / segs;
    const r = radius + 0.7 * Math.sin(3 * a + 0.4) + 0.35 * Math.sin(5 * a + 1);
    posts.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r });
  }
  posts.forEach((p, i) => {
    const end = i === 0 || i === segs;
    const h = end ? 2.6 : 1.55;
    parts.push({
      geo: box(end ? 0.4 : 0.22, h, end ? 0.4 : 0.22),
      color: end ? woodD : wood,
      pos: [p.x, h / 2, p.z],
      rot: [0, 0.3 * i, 0],
    });
    if (end) {
      parts.push({ geo: ico(0.2, 0), color: '#f0b23f', pos: [p.x, h + 0.16, p.z] });
      parts.push({ geo: cyl(0.06, 0.08, 2.5, 5), color: woodD, pos: [p.x, h + 1.25, p.z] });
      parts.push({ geo: ico(0.1, 0), color: '#e0b04a', pos: [p.x, h + 2.55, p.z] });
    }
    if (i < segs) {
      const q = posts[i + 1];
      const dx = q.x - p.x;
      const dz = q.z - p.z;
      const len = Math.hypot(dx, dz);
      const ry = Math.atan2(-dz, dx);
      parts.push({ geo: box(len, 0.12, 0.1), color: woodL, pos: [(p.x + q.x) / 2, 0.74, (p.z + q.z) / 2], rot: [0, ry, 0] });
      parts.push({ geo: box(len, 0.12, 0.1), color: wood, pos: [(p.x + q.x) / 2, 1.24, (p.z + q.z) / 2], rot: [0, ry, 0] });
    }
  });
  return { parts, posts };
}

function kopjeParts(cx, cz, scale, seed, rng) {
  const parts = [];
  const tones = ['#94836f', '#857463', '#a39079', '#77675a', '#8e7c68'];
  let idx = 0;
  const addRock = (ox, oz, r, y, stretch = 0.9) => {
    parts.push({
      geo: rockGeo(r, seed + idx * 3.1, stretch),
      color: tones[idx % tones.length],
      shade: 0.94 + rng() * 0.12,
      pos: [cx + ox * scale, y * scale, cz + oz * scale],
      rot: [0, rng() * Math.PI * 2, 0],
    });
    idx++;
  };
  // base ring of big boulders
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.35;
    const d = (2.4 + rng() * 1.1) * scale;
    const r = (2.0 + rng() * 0.8) * scale;
    addRock(Math.cos(a) * d, Math.sin(a) * d, r, r * 0.42, 0.95);
  }
  // middle tier
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.9;
    const d = (1.0 + rng() * 0.7) * scale;
    const r = (1.55 + rng() * 0.45) * scale;
    addRock(Math.cos(a) * d, Math.sin(a) * d, r, (3.2 + rng() * 0.5) * scale, 0.95);
  }
  // crown
  addRock(0.1 * scale, -0.1 * scale, 1.35 * scale, 5.2 * scale, 1.0);
  addRock(-0.6 * scale, 0.5 * scale, 1.0 * scale, 5.75 * scale, 1.0);
  // scattered skirt boulders
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.2;
    const d = (5.4 + rng() * 2.6) * scale;
    const r = (0.7 + rng() * 0.6) * scale;
    addRock(Math.cos(a) * d, Math.sin(a) * d, r, r * 0.4, 0.85);
  }
  // sparse scrub clinging to the rocks
  for (let k = 0; k < 3; k++) {
    parts.push({
      geo: ico(0.85 * scale, 0),
      color: '#848a4a',
      shade: 0.95 + rng() * 0.1,
      pos: [cx + (Math.cos(k * 2.1 + 0.5) * 2.9) * scale, (4.0 + k * 0.5) * scale, cz + (Math.sin(k * 2.1 + 0.5) * 2.9) * scale],
      scale: [1.2, 0.55, 1.1],
    });
  }
  return parts;
}

function giraffeParts() {
  const parts = [];
  const legC = '#b8853f';
  for (const [lx, lz] of [[-0.46, 0.72], [0.46, 0.72], [-0.46, -0.72], [0.46, -0.72]]) {
    parts.push({ geo: cyl(0.1, 0.15, 2.3, 6), color: legC, shade: 0.86, pos: [lx, 1.15, lz] });
    parts.push({ geo: cyl(0.115, 0.125, 0.4, 6), color: '#e3c58c', pos: [lx, 0.28, lz] });
  }
  parts.push({ geo: ico(0.8, 1), color: '#d9a54a', pos: [0, 2.62, 0], scale: [0.78, 0.86, 1.5] });
  for (const [px, py, pz, ry] of [[0.55, 2.8, 0.42, 0.2], [-0.55, 2.85, 0.25, 0.15], [0.55, 2.55, -0.3, -0.1], [-0.55, 2.65, -0.35, 0.2], [0.3, 3.25, 0.1, 0.1], [-0.3, 3.2, -0.2, -0.1]]) {
    parts.push({ geo: box(0.16, 0.42, 0.46), color: '#8c5a2b', pos: [px, py, pz], rot: [0, ry, 0] });
  }
  parts.push({ geo: cyl(0.21, 0.3, 1.25, 6), color: '#d9a54a', pos: [0, 3.42, 1.0], rot: [0.42, 0, 0] });
  parts.push({ geo: cyl(0.15, 0.21, 1.15, 6), color: '#d9a54a', pos: [0, 4.42, 1.45], rot: [0.42, 0, 0] });
  parts.push({ geo: cyl(0.31, 0.32, 0.24, 6), color: '#8c5a2b', pos: [0, 3.35, 0.98], rot: [0.42, 0, 0] });
  parts.push({ geo: cyl(0.25, 0.27, 0.22, 6), color: '#8c5a2b', pos: [0, 4.05, 1.28], rot: [0.42, 0, 0] });
  parts.push({ geo: cyl(0.2, 0.22, 0.2, 6), color: '#8c5a2b', pos: [0, 4.62, 1.53], rot: [0.42, 0, 0] });
  parts.push({ geo: box(0.3, 0.34, 0.7), color: '#d9a54a', pos: [0, 5.12, 1.86], rot: [0.18, 0, 0] });
  parts.push({ geo: box(0.24, 0.22, 0.3), color: '#c08f48', pos: [0, 4.98, 2.25], rot: [0.18, 0, 0] });
  parts.push({ geo: cyl(0.03, 0.03, 0.3, 4), color: '#7a4f28', pos: [-0.09, 5.5, 1.68] });
  parts.push({ geo: cyl(0.03, 0.03, 0.3, 4), color: '#7a4f28', pos: [0.09, 5.5, 1.68] });
  parts.push({ geo: cone(0.09, 0.26, 4), color: '#c8964a', pos: [-0.2, 5.3, 1.62], rot: [0, 0, 0.9] });
  parts.push({ geo: cone(0.09, 0.26, 4), color: '#c8964a', pos: [0.2, 5.3, 1.62], rot: [0, 0, -0.9] });
  parts.push({ geo: box(0.08, 1.7, 0.14), color: '#7a4f28', pos: [0, 4.2, 1.02], rot: [0.42, 0, 0] });
  parts.push({ geo: cyl(0.05, 0.06, 1.1, 4), color: '#b8853f', pos: [0, 2.35, -1.3], rot: [-0.25, 0, 0] });
  parts.push({ geo: ico(0.11, 0), color: '#5b3a22', pos: [0, 1.78, -1.42] });
  return parts;
}

function elephantParts() {
  const parts = [];
  const hide = '#8e8880';
  parts.push({ geo: ico(1.55, 1), color: hide, pos: [0, 2.2, 0], scale: [1.0, 1.0, 1.25] });
  parts.push({ geo: ico(1.12, 0), color: '#9a948c', pos: [0, 3.32, -0.15], scale: [0.82, 0.45, 1.05] });
  parts.push({ geo: ico(1.05, 1), color: '#97918a', pos: [0, 2.65, 1.7], scale: [0.95, 1.0, 0.95] });
  parts.push({ geo: ico(1.15, 0), color: '#837d76', pos: [-1.18, 2.85, 1.45], scale: [0.16, 1.05, 0.9] });
  parts.push({ geo: ico(1.15, 0), color: '#837d76', pos: [1.18, 2.85, 1.45], scale: [0.16, 1.05, 0.9] });
  // Trunk: four tapering segments curling forward and down
  parts.push({ geo: cyl(0.34, 0.42, 1.0, 6), color: '#8a847d', pos: [0, 1.95, 2.72], rot: [0.45, 0, 0] });
  parts.push({ geo: cyl(0.27, 0.34, 0.95, 6), color: '#8a847d', pos: [0, 1.2, 3.05], rot: [0.15, 0, 0] });
  parts.push({ geo: cyl(0.2, 0.27, 0.8, 6), color: '#837d76', pos: [0, 0.62, 3.32], rot: [-0.2, 0, 0] });
  parts.push({ geo: cyl(0.12, 0.19, 0.55, 6), color: '#7d7770', pos: [0, 0.28, 3.6], rot: [-0.5, 0, 0] });
  // Tusks
  parts.push({ geo: cone(0.1, 0.85, 5), color: '#f2ead6', pos: [-0.48, 1.45, 2.92], rot: [1.95, 0, -0.18] });
  parts.push({ geo: cone(0.1, 0.85, 5), color: '#f2ead6', pos: [0.48, 1.45, 2.92], rot: [1.95, 0, 0.18] });
  // Legs + toenails
  for (const [lx, lz] of [[-0.85, 0.95], [0.85, 0.95], [-0.85, -0.95], [0.85, -0.95]]) {
    parts.push({ geo: cyl(0.48, 0.56, 1.45, 7), color: '#868079', pos: [lx, 0.72, lz] });
    parts.push({ geo: cyl(0.58, 0.6, 0.16, 7), color: '#b3aca0', pos: [lx, 0.08, lz] });
  }
  parts.push({ geo: cyl(0.05, 0.07, 1.2, 5), color: '#7d7770', pos: [0, 1.9, -1.95], rot: [0.3, 0, 0] });
  parts.push({ geo: ico(0.11, 0), color: '#4d4842', pos: [0, 1.3, -2.12] });
  return parts;
}

function zebraParts(grazing = false) {
  const parts = [];
  const white = '#f1ece0';
  const dark = '#2b2723';
  // Barrel body with dark stripes wrapping it
  parts.push({ geo: box(0.85, 0.9, 1.95), color: white, pos: [0, 1.32, 0] });
  for (let k = 0; k < 5; k++) {
    parts.push({ geo: box(0.89, 0.94, 0.2), color: dark, pos: [0, 1.32, -0.78 + k * 0.39] });
  }
  // Legs: pale with a dark band and dark hooves
  for (const [lx, lz] of [[-0.31, 0.68], [0.31, 0.68], [-0.31, -0.68], [0.31, -0.68]]) {
    parts.push({ geo: cyl(0.09, 0.115, 0.95, 5), color: '#e8e2d6', pos: [lx, 0.52, lz] });
    parts.push({ geo: cyl(0.118, 0.122, 0.26, 5), color: dark, pos: [lx, 0.74, lz] });
    parts.push({ geo: ico(0.125, 0), color: dark, pos: [lx, 0.07, lz] });
  }
  // Neck + head (standing or grazing)
  const nr = grazing ? 2.12 : 0.6;
  const base = [0, grazing ? 1.62 : 1.7, 0.82];
  const ny = Math.cos(nr);
  const nz = Math.sin(nr);
  const nc = [base[0], base[1] + ny * 0.5, base[2] + nz * 0.5];
  const hc = [base[0], base[1] + ny * 1.16, base[2] + nz * 1.16];
  parts.push({ geo: box(0.38, 1.08, 0.44), color: white, pos: nc, rot: [nr, 0, 0] });
  for (let k = 0; k < 3; k++) {
    const t = 0.22 + k * 0.3;
    parts.push({ geo: box(0.42, 0.17, 0.48), color: dark, pos: [0, base[1] + ny * t, base[2] + nz * t], rot: [nr, 0, 0] });
  }
  parts.push({ geo: box(0.1, 1.1, 0.15), color: dark, pos: [0, nc[1] + ny * 0.08, nc[2] - nz * 0.24 + 0.1], rot: [nr, 0, 0] });
  const hr = grazing ? 1.72 : 0.32;
  parts.push({ geo: box(0.3, 0.32, 0.72), color: white, pos: hc, rot: [hr, 0, 0] });
  parts.push({ geo: box(0.26, 0.24, 0.26), color: dark, pos: [hc[0], hc[1] - Math.sin(hr) * 0.3, hc[2] + Math.cos(hr) * 0.3], rot: [hr, 0, 0] });
  // Ears + tufted tail
  const earY = hc[1] + Math.cos(hr) * 0.2 - Math.sin(hr) * 0.12;
  const earZ = hc[2] + Math.sin(hr) * 0.2 + Math.cos(hr) * 0.12;
  parts.push({ geo: cone(0.07, 0.2, 4), color: white, pos: [hc[0] - 0.1, earY, earZ] });
  parts.push({ geo: cone(0.07, 0.2, 4), color: white, pos: [hc[0] + 0.1, earY, earZ] });
  parts.push({ geo: cyl(0.04, 0.05, 0.85, 4), color: dark, pos: [0, 1.15, -1.08], rot: [-0.25, 0, 0] });
  parts.push({ geo: ico(0.1, 0), color: dark, pos: [0, 0.72, -1.22] });
  return parts;
}

function pennantMesh(color, scale = 1) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, -0.28 * scale, 0, 0, 0.28 * scale, 0, 1.5 * scale, -0.04 * scale, 0], 3),
  );
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, flatShading: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

// ---------------------------------------------------------------------------
// World assembly
// ---------------------------------------------------------------------------

function buildSafariWorld(track, kit) {
  const rand = kit.rand;
  const MIN = kit.MIN_FROM_TRACK;
  const group = kit.group;
  const rng = (seed) => kit.mulberry32(seed);

  const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const vcMatDouble = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const instMat = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, flatShading: true });
  const instMatDouble = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, flatShading: true, side: THREE.DoubleSide });

  const mergedMesh = (parts, name, material = vcMat) => {
    const mesh = new THREE.Mesh(mergeParts(parts), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (name) mesh.name = name;
    return mesh;
  };

  const makeInstanced = (geo, mat, items, opts = {}) => {
    const { name = 'instances', castShadow = true, receiveShadow = true, useColor = false } = opts;
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    mesh.name = name;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const s = new THREE.Vector3();
    const c = new THREE.Color();
    items.forEach((it, i) => {
      e.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0);
      q.setFromEuler(e);
      v.set(it.x, it.y ?? 0, it.z);
      const sc = it.s ?? 1;
      s.set(it.sx ?? sc, it.sy ?? sc, it.sz ?? sc);
      m.compose(v, q, s);
      mesh.setMatrixAt(i, m);
      if (useColor) mesh.setColorAt(i, c.set(it.color ?? '#ffffff').multiplyScalar(it.tint ?? 1));
    });
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    mesh.instanceMatrix.needsUpdate = true;
    if (useColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (mesh.computeBoundingSphere) mesh.computeBoundingSphere();
    return mesh;
  };

  // --- Land + backdrop ------------------------------------------------------
  const land = kit.createLandmass(track, {
    margin: 30,
    marginWaves: 4,
    topColor: '#c9a95c',
    capBand: '#b3763f',
    rockBand: '#a55c38',
    rockDark: '#8e4a2d',
    cliffDrop: -3.4,
    capHeight: -1.2,
    cliffOut: 1.4,
    seed: 5150,
  });
  group.add(land.group);
  kit.setCoast(land.coast);

  const backdrop = kit.createGroundPlane({ colorA: '#b8914f', colorB: '#a67c3c', y: -2.4, seed: 23, size: 1200, segments: 32 });
  group.add(backdrop);

  // --- Landmark sites (all validated clear of the track corridor) -----------
  const WATER = { x: 18, z: -72, rx: 15.2, rz: 13.8 };
  const DECK = { x: 9, z: -51 };
  const KOPJE = { x: -70, z: -76 };
  const KOPJE2 = { x: -78, z: 40 };
  const CAMP = { x: -28, z: 48, fenceR: 22.5 };
  const WIND = { x: -55, z: 36 };
  const FIRE = { x: -25, z: 48 };
  const JEEP1 = { x: -22, z: 21.5 };
  const JEEP2 = { x: 1, z: -45 };

  const baobabHeroes = [
    [-96, -68, 1.35], [-90, -56, 1.15], [-102, -54, 1.25], [-106, -72, 1.05], [-66, 20, 1.1],
  ];
  const acaciaHeroes = [
    // Infield landmarks around the watering hole, kopje and camp
    [4, -92, 1.22], [43, -73, 1.28], [-12, -55, 1.08], [25, 84, 1.22], [-6, 30, 1.02],
    // Row framing the north side of the main straight
    [-50, -176.5, 1.14], [-15, -176.5, 1.2], [21, -176.2, 1.06], [52, -175.8, 1.12],
  ];

  const elephantDefs = [
    { x: 7, z: -69, ry: 1.1, s: 1.0, y: 0.05 },
    { x: 0.5, z: -74.5, ry: 1.35, s: 0.6, y: 0.04 },
    { x: 33, z: -56, ry: -2.39, s: 0.94, y: 0.02 },
  ];
  const giraffeDefs = [
    { x: -20, z: -92, ry: 1.09, s: 1.06, y: 0 },
    { x: 30, z: -101, ry: -0.39, s: 0.98, y: 0 },
    { x: -52, z: -50, ry: 1.875, s: 1.1, y: 0 },
    { x: -6, z: -56, ry: 2.16, s: 1.02, y: 0 },
  ];
  const zebraDefs = [
    { x: 2, z: 58, ry: 1.4, grazing: false, s: 1.05, y: 0 },
    { x: 9, z: 68, ry: 2.2, grazing: true, s: 1.0, y: 0 },
    { x: 44, z: -52, ry: -1.7, grazing: false, s: 1.08, y: 0 },
    { x: 51.5, z: -43.5, ry: -2.4, grazing: true, s: 0.96, y: 0 },
  ];

  // Avoid zones for scattered vegetation (radii are true footprints).
  const avoidZones = [
    { x: WATER.x, z: WATER.z, r: 23.0 },
    { x: DECK.x, z: DECK.z, r: 7.0 },
    { x: KOPJE.x, z: KOPJE.z, r: 15.5 },
    { x: KOPJE2.x, z: KOPJE2.z, r: 8.5 },
    { x: CAMP.x, z: CAMP.z, r: 26.5 },
    { x: WIND.x, z: WIND.z, r: 6.5 },
    { x: JEEP1.x, z: JEEP1.z, r: 4.0 },
    { x: JEEP2.x, z: JEEP2.z, r: 4.0 },
  ];
  baobabHeroes.forEach(([x, z]) => avoidZones.push({ x, z, r: 4.4 }));
  acaciaHeroes.forEach(([x, z]) => avoidZones.push({ x, z, r: 5.0 }));
  giraffeDefs.forEach((a) => avoidZones.push({ x: a.x, z: a.z, r: 3.2 }));
  zebraDefs.forEach((a) => avoidZones.push({ x: a.x, z: a.z, r: 2.6 }));

  // --- Ground colour patches, dirt pads ------------------------------------
  {
    const pos = [];
    const col = [];
    const pr = rng(101);
    // Dirt pads beneath the camp, kopjes and watering hole
    addFan(pos, col, { cx: CAMP.x, cz: CAMP.z, rx: 25.2, rz: 24.6, segs: 18, y: 0.014, color: '#b58a59', rng: pr, jitter: 0.06, shade: 0.08 });
    addFan(pos, col, { cx: KOPJE.x, cz: KOPJE.z, rx: 15.5, rz: 14.5, segs: 14, y: 0.015, color: '#b29066', rng: pr, jitter: 0.1, shade: 0.1 });
    addFan(pos, col, { cx: KOPJE2.x, cz: KOPJE2.z, rx: 9.5, rz: 9.0, segs: 12, y: 0.015, color: '#b29066', rng: pr, jitter: 0.1, shade: 0.1 });
    // Dry grass colour drifts
    const tones = ['#b89b50', '#a9944b', '#cfb266', '#9c9448', '#c2a457', '#8f924c', '#b08a4a'];
    const { placePoint } = kit.placement(land.coast, avoidZones);
    for (let i = 0; i < 46; i++) {
      const p = placePoint(MIN + 14.2, 3.2, 7.0, 0.5, 160);
      if (!p) continue;
      const r = 2.4 + rand() * 3.0;
      addFan(pos, col, {
        cx: p.x, cz: p.z, rx: r * (0.8 + rand() * 0.5), rz: r * (0.7 + rand() * 0.5), segs: 9,
        y: 0.017 + rand() * 0.005, color: tones[i % tones.length], rng: pr, jitter: 0.22, shade: 0.12,
      });
    }
    const patches = flatVertexMesh(pos, col, vcMatDouble, 'ground-patches');
    patches.receiveShadow = true;
    group.add(patches);
  }

  // --- Watering hole --------------------------------------------------------
  const ripples = [];
  {
    const pos = [];
    const col = [];
    const wr = rng(909);
    addFan(pos, col, { cx: WATER.x, cz: WATER.z, rx: 21.3, rz: 19.7, segs: 22, y: 0.025, color: '#8a5a35', rng: wr, jitter: 0.08, shade: 0.1 });
    addFan(pos, col, { cx: WATER.x, cz: WATER.z, rx: 18.4, rz: 16.9, segs: 20, y: 0.045, color: '#a67843', rng: wr, jitter: 0.07, shade: 0.09 });
    addFan(pos, col, { cx: WATER.x, cz: WATER.z, rx: 15.2, rz: 13.8, segs: 20, y: 0.064, color: '#4fa7c0', rng: wr, jitter: 0.05, shade: 0.07 });
    addFan(pos, col, { cx: WATER.x, cz: WATER.z, rx: 12.7, rz: 11.2, segs: 18, y: 0.081, color: '#338cb4', rng: wr, jitter: 0.06, shade: 0.07 });
    addFan(pos, col, { cx: WATER.x, cz: WATER.z, rx: 8.8, rz: 7.5, segs: 16, y: 0.096, color: '#256f9e', rng: wr, jitter: 0.07, shade: 0.07 });
    // Glints + lily pads
    const glints = [[-4, -2, 2.2, 0.22, 0.3], [3.5, 3.5, 2.6, 0.2, -0.5], [5.5, -3.5, 1.8, 0.18, 0.8], [-6, 4.5, 1.7, 0.2, 0.1], [0.5, -6.5, 2.0, 0.16, -0.2]];
    glints.forEach(([ox, oz, rx, rz, rot]) => {
      addFan(pos, col, { cx: WATER.x + ox, cz: WATER.z + oz, rx, rz, segs: 8, y: 0.112, color: '#c3e7ee', rng: wr, jitter: 0.1, shade: 0.05, rot });
    });
    const pads = [[9.5, -2.5], [11, 1.2], [8.2, -6], [-2, -11], [4.5, 10.4], [6.5, 7.5]];
    pads.forEach(([ox, oz]) => {
      addFan(pos, col, { cx: WATER.x + ox, cz: WATER.z + oz, rx: 0.62, rz: 0.56, segs: 7, y: 0.118, color: '#6aa55a', rng: wr, jitter: 0.15, shade: 0.12 });
    });
    const water = flatVertexMesh(pos, col, vcMatDouble, 'watering-hole');
    water.receiveShadow = true;
    group.add(water);

    // Two drifting ripple rings (animated)
    const ringGeo = new THREE.RingGeometry(3.0, 3.35, 30);
    ringGeo.rotateX(-Math.PI / 2);
    [
      { x: WATER.x - 3.5, z: WATER.z + 1.5, phase: 0.0, speed: 0.2 },
      { x: WATER.x + 4.5, z: WATER.z - 2.5, phase: 0.5, speed: 0.17 },
    ].forEach((cfg) => {
      const mat = new THREE.MeshBasicMaterial({ color: '#d8f1f4', transparent: true, opacity: 0.45, depthWrite: false });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.position.set(cfg.x, 0.125, cfg.z);
      mesh.name = 'water-ripple';
      group.add(mesh);
      ripples.push({ mesh, mat, ...cfg });
    });
  }

  // --- Viewing deck (overlooks the watering hole) ---------------------------
  let deckFlagAnchor = null;
  {
    const deckRot = Math.atan2(WATER.x - DECK.x, WATER.z - DECK.z);
    let parts = [];
    const woodA = '#8a6740';
    const woodB = '#7c5b38';
    const beam = '#6b4c2e';
    // Platform planks
    for (let i = 0; i < 6; i++) {
      parts.push({ geo: box(5.8, 0.16, 0.64), color: i % 2 ? woodA : woodB, pos: [0, 1.45, -1.8 + i * 0.72] });
    }
    for (const sx of [-2.4, 2.4]) parts.push({ geo: box(0.22, 0.22, 4.5), color: beam, pos: [sx, 1.3, 0] });
    for (const sz of [-1.9, 1.9]) parts.push({ geo: box(5.9, 0.22, 0.22), color: beam, pos: [0, 1.3, sz] });
    // Support posts
    for (const sx of [-2.65, 0, 2.65]) {
      for (const sz of [-1.95, 1.95]) {
        parts.push({ geo: box(0.26, 1.45, 0.26), color: beam, pos: [sx, 0.72, sz] });
      }
    }
    // Guard rails (front + sides + short back sections, opening for the stairs)
    const railH = 2.98;
    for (const rx of [-2.65, -0.9, 0.9, 2.65]) parts.push({ geo: box(0.14, 1.5, 0.14), color: beam, pos: [rx, 2.25, 2.12] });
    parts.push({ geo: box(5.8, 0.14, 0.16), color: woodA, pos: [0, railH, 2.12] });
    parts.push({ geo: box(5.8, 0.1, 0.12), color: woodB, pos: [0, 2.45, 2.12] });
    for (const sx of [-2.65, 2.65]) {
      parts.push({ geo: box(0.14, 1.5, 0.14), color: beam, pos: [sx, 2.25, 0] });
      parts.push({ geo: box(0.16, 0.14, 4.3), color: woodA, pos: [sx, railH, 0] });
      parts.push({ geo: box(0.12, 0.1, 4.3), color: woodB, pos: [sx, 2.45, 0] });
      parts.push({ geo: box(0.14, 1.5, 0.14), color: beam, pos: [sx, 2.25, -2.12] });
      parts.push({ geo: box(1.35, 0.14, 0.16), color: woodA, pos: [sx * 0.745, railH, -2.12] });
      parts.push({ geo: box(1.35, 0.1, 0.12), color: woodB, pos: [sx * 0.745, 2.45, -2.12] });
    }
    // Stairs off the back
    for (let k = 0; k < 4; k++) {
      parts.push({ geo: box(2.2, 0.16, 0.56), color: k % 2 ? woodB : woodA, pos: [0, 1.28 - k * 0.36, -2.3 - k * 0.44] });
    }
    // Shade roof: four tall posts + thatched pyramid
    for (const sx of [-2.65, 2.65]) {
      for (const sz of [-1.95, 1.95]) {
        parts.push({ geo: box(0.17, 4.25, 0.17), color: beam, pos: [sx, 1.55 + 2.125, sz] });
      }
    }
    parts.push({ geo: cyl(4.25, 4.35, 0.32, 4), color: '#94702f', pos: [0, 5.84, 0], rot: [0, Math.PI / 4, 0] });
    parts.push({ geo: cone(4.3, 2.1, 4), color: '#c9a14d', pos: [0, 6.0 + 1.05, 0], rot: [0, Math.PI / 4, 0] });
    parts.push({ geo: ico(0.17, 0), color: '#e0b04a', pos: [0, 8.14, 0] });
    parts.push({ geo: cyl(0.06, 0.08, 1.25, 5), color: '#6e5030', pos: [0, 8.75, 0] });
    parts = placeParts(parts, DECK.x, 0, DECK.z, deckRot);
    group.add(mergedMesh(parts, 'viewing-deck'));
    deckFlagAnchor = { x: DECK.x, y: 8.85, z: DECK.z };
  }

  // --- Kopjes ---------------------------------------------------------------
  group.add(mergedMesh(kopjeParts(KOPJE.x, KOPJE.z, 1.0, 31, rng(311)), 'kopje-main'));
  group.add(mergedMesh(kopjeParts(KOPJE2.x, KOPJE2.z, 0.62, 57, rng(577)), 'kopje-small'));

  // --- Safari camp: rondavels, tents, fence, campfire, props ---------------
  const flags = [];
  const addFlag = (x, y, z, color, baseRot = 0, scale = 1) => {
    const mesh = pennantMesh(color, scale);
    mesh.position.set(x, y, z);
    mesh.rotation.y = baseRot;
    mesh.name = 'pennant';
    group.add(mesh);
    flags.push({ mesh, base: baseRot, speed: 2.5 + rand() * 1.1, amp: 0.28 + rand() * 0.14, phase: rand() * Math.PI * 2 });
  };

  const gatePosts = { posts: [] };
  let fireRefs = null;
  {
    // Rondavels
    const lodge = rondavelParts({
      x: -37, z: 50, r: 4.4, wallH: 3.0, roofH: 5.1, plinth: 0.5,
      doorDir: Math.atan2(FIRE.x + 37, FIRE.z - 50), wall: '#e6d3ad',
    });
    const hut = rondavelParts({
      x: -36, z: 38.5, r: 3.0, wallH: 2.5, roofH: 3.7, plinth: 0.45,
      doorDir: Math.atan2(FIRE.x + 36, FIRE.z - 38.5), wall: '#e2cda5', thatchA: '#bf9646', thatchB: '#cda550',
    });
    group.add(mergedMesh([...lodge.parts, ...hut.parts], 'safari-lodge'));
    addFlag(lodge.apex[0], lodge.apex[1] + 0.28, lodge.apex[2], PALETTE.track.flagColors[0], 0.6, 1.15);

    // Tents around the campfire
    const tentSpecs = [
      { x: -16.5, z: 60.5, canvas: '#eadbb6', stripe: '#b5532f' },
      { x: -9.5, z: 48.0, canvas: '#e4d3ab', stripe: '#6f7d3a' },
      { x: -16.5, z: 36.5, canvas: '#efe1bf', stripe: '#b5532f' },
      { x: -38.0, z: 60.5, canvas: '#e6d6af', stripe: '#c9862f' },
    ];
    let tentPartsAll = [];
    for (const t of tentSpecs) {
      const dir = Math.atan2(FIRE.x - t.x, FIRE.z - t.z);
      tentPartsAll = tentPartsAll.concat(placeParts(tentParts(t), t.x, 0, t.z, dir));
    }
    group.add(mergedMesh(tentPartsAll, 'safari-tents'));

    // Perimeter fence with a southern gate facing the access road
    const a0 = -Math.PI / 2 + 0.17;
    const a1 = (3 * Math.PI) / 2 - 0.17;
    const fence = campFence(CAMP.x, CAMP.z, CAMP.fenceR, a0, a1, 26);
    gatePosts.posts = [fence.posts[0], fence.posts[fence.posts.length - 1]];
    group.add(mergedMesh(fence.parts, 'camp-fence'));
    addFlag(gatePosts.posts[0].x, 5.0, gatePosts.posts[0].z, PALETTE.track.flagColors[1], -0.5, 1.0);
    addFlag(gatePosts.posts[1].x, 5.0, gatePosts.posts[1].z, PALETTE.track.flagColors[2], 2.6, 1.0);

    // Campfire ring, logs, benches, water pots
    const props = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.2;
      props.push({ geo: ico(0.3, 0), color: k % 2 ? '#8a7c6c' : '#9b8d7b', pos: [FIRE.x + Math.cos(a) * 1.05, 0.16, FIRE.z + Math.sin(a) * 1.05], scale: [1, 0.8, 1] });
    }
    for (let k = 0; k < 3; k++) {
      const a = k * 1.05 + 0.3;
      props.push({ geo: cyl(0.11, 0.11, 1.5, 5), color: '#6b4a2e', pos: [FIRE.x + Math.cos(a) * 0.15, 0.26 + k * 0.06, FIRE.z + Math.sin(a) * 0.15], rot: [Math.PI / 2 - 0.15, a, 0], order: 'YXZ' });
    }
    props.push({ geo: ico(0.4, 0), color: '#d9622b', pos: [FIRE.x, 0.2, FIRE.z], scale: [1, 0.35, 1] });
    for (const a of [0.6, 2.6, 4.5]) {
      props.push({
        geo: cyl(0.24, 0.27, 2.1, 6), color: '#8a6740',
        pos: [FIRE.x + Math.cos(a) * 3.7, 0.26, FIRE.z + Math.sin(a) * 3.7],
        rot: [0, a + Math.PI / 2, Math.PI / 2], order: 'YXZ',
      });
    }
    // Clay water pots by the tents
    props.push({ geo: cyl(0.24, 0.32, 0.55, 7), color: '#a0532f', pos: [-12.8, 0.28, 44.6] });
    props.push({ geo: cyl(0.2, 0.27, 0.45, 7), color: '#8e4729', pos: [-13.4, 0.23, 45.4] });
    props.push({ geo: cyl(0.22, 0.3, 0.5, 7), color: '#a0532f', pos: [-33.5, 0.25, 55.4] });
    // Supply crates by the main rondavel
    props.push({ geo: box(1.1, 0.75, 0.8), color: '#9c7a4c', pos: [-31.2, 0.38, 54.2], rot: [0, 0.4, 0] });
    props.push({ geo: box(0.85, 0.6, 0.7), color: '#87683f', pos: [-31.4, 1.06, 54.3], rot: [0, -0.2, 0] });
    group.add(mergedMesh(props, 'camp-props'));

    // Flames (emissive-looking basic material, flickers in the update loop)
    const flameGeo = mergeParts([
      { geo: cone(0.42, 1.5, 6), color: '#ff8c24', pos: [0, 0.75, 0] },
      { geo: cone(0.3, 1.25, 6), color: '#ffb733', pos: [0.1, 0.85, 0.05] },
      { geo: cone(0.22, 1.0, 5), color: '#ffe07a', pos: [-0.12, 0.75, -0.05] },
      { geo: cone(0.2, 0.8, 5), color: '#ff9a2e', pos: [0.05, 0.65, 0.2] },
    ]);
    const flames = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ vertexColors: true }));
    flames.position.set(FIRE.x, 0.28, FIRE.z);
    flames.name = 'campfire-flames';
    group.add(flames);

    const fireLight = new THREE.PointLight('#ffb056', 24, 26, 2);
    fireLight.position.set(FIRE.x, 2.4, FIRE.z);
    fireLight.name = 'campfire-light';
    group.add(fireLight);

    // Keep references for update()
    fireRefs = { flames, fireLight };
  }

  // --- Safari jeeps ---------------------------------------------------------
  {
    const j1 = mergedMesh(placeParts(jeepParts('#b89a5e', '#e6d7b0'), JEEP1.x, 0, JEEP1.z, Math.atan2(-28 + 22, 25.6 - 21.5)), 'safari-jeep-1');
    const j2 = mergedMesh(placeParts(jeepParts('#8c9550', '#e9dcb8'), JEEP2.x, 0, JEEP2.z, Math.atan2(WATER.x - JEEP2.x, WATER.z - JEEP2.z)), 'safari-jeep-2');
    group.add(j1, j2);
  }

  // --- Windpump -------------------------------------------------------------
  let windRotor = null;
  {
    const wp = new THREE.Group();
    wp.name = 'windpump';
    wp.position.set(WIND.x, 0, WIND.z);
    wp.rotation.y = 0.82;
    const tower = mergedMesh(windpumpTowerParts(), 'windpump-tower');
    wp.add(tower);
    windRotor = mergedMesh(windpumpRotorParts(), 'windpump-rotor');
    windRotor.position.set(0, 9.3, 0.58);
    windRotor.receiveShadow = false;
    wp.add(windRotor);
    group.add(wp);
    // A little feeding trough flag
    addFlag(WIND.x + 2.2, 2.1, WIND.z - 0.6, PALETTE.track.flagColors[3], 0.9, 0.8);
  }

  // --- Flags: deck peak -----------------------------------------------------
  if (deckFlagAnchor) addFlag(deckFlagAnchor.x, deckFlagAnchor.y, deckFlagAnchor.z, PALETTE.track.flagColors[4], 1.3, 0.9);

  // --- Animals --------------------------------------------------------------
  const animals = [];
  const addAnimatedMesh = (geo, species, def, amp, speed) => {
    const mesh = new THREE.Mesh(geo, vcMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.set(def.x, def.y ?? 0, def.z);
    mesh.rotation.y = def.ry;
    mesh.scale.setScalar(def.s ?? 1);
    mesh.name = species;
    group.add(mesh);
    animals.push({ obj: mesh, base: def.ry, amp, speed: speed * (0.8 + rand() * 0.4), phase: rand() * Math.PI * 2 });
  };
  const giraffeGeo = mergeParts(giraffeParts());
  giraffeDefs.forEach((d) => addAnimatedMesh(giraffeGeo, 'giraffe', d, 0.08, 0.42));
  const elephantGeo = mergeParts(elephantParts());
  elephantDefs.forEach((d) => addAnimatedMesh(elephantGeo, 'elephant', d, 0.045, 0.3));
  const zebraGeoStanding = mergeParts(zebraParts(false));
  const zebraGeoGrazing = mergeParts(zebraParts(true));
  zebraDefs.forEach((d) => addAnimatedMesh(d.grazing ? zebraGeoGrazing : zebraGeoStanding, 'zebra', d, 0.1, 0.5));

  // Flamingos in the eastern shallows (one merged mesh)
  {
    const bird = [
      { geo: ico(0.24, 0), color: '#f08aa0', pos: [0, 0.78, 0], scale: [0.82, 0.78, 1.45] },
      { geo: cyl(0.045, 0.06, 0.62, 5), color: '#f4a6b6', pos: [0, 1.14, 0.22], rot: [0.35, 0, 0] },
      { geo: ico(0.1, 0), color: '#f08aa0', pos: [0, 1.42, 0.34] },
      { geo: cone(0.04, 0.2, 4), color: '#2e2a2a', pos: [0, 1.37, 0.48], rot: [1.9, 0, 0] },
      { geo: cyl(0.025, 0.025, 0.72, 4), color: '#d9778c', pos: [-0.08, 0.36, 0] },
      { geo: cyl(0.025, 0.025, 0.72, 4), color: '#d9778c', pos: [0.08, 0.36, 0] },
    ];
    let all = [];
    [[0, 0, 0.4], [1.2, -0.5, 1.9], [-1.0, 0.6, -0.8], [2.0, 0.8, 2.6], [-0.3, -1.2, 1.1]].forEach(([ox, oz, ry]) => {
      all = all.concat(placeParts(bird, ox, 0, oz, ry));
    });
    const flamingos = mergedMesh(placeParts(all, 30.5, 0.06, -66), 'flamingos');
    flamingos.receiveShadow = true;
    group.add(flamingos);
  }

  // --- Scatter: acacias (heroes + placed) ----------------------------------
  {
    const geos = acaciaGeos();
    const crowns = ['#7e8f42', '#8d9a4c', '#6f8440', '#9aa552', '#848c46', '#778a45'];
    const items = [];
    acaciaHeroes.forEach(([x, z, s], i) => {
      items.push({ x, z, s, ry: (i * 1.9 + 0.4) % 6.28, color: crowns[i % crowns.length], tint: 1 });
    });
    const { placePoint } = kit.placement(land.coast, avoidZones);
    for (let i = 0; i < 56; i++) {
      const p = placePoint(MIN + 16.5, 5.0, 6.4, 2.0, 260);
      if (!p) continue;
      items.push({ x: p.x, z: p.z, s: 0.78 + rand() * 0.48, ry: rand() * Math.PI * 2, color: crowns[Math.floor(rand() * crowns.length)], tint: 0.94 + rand() * 0.14 });
    }
    group.add(makeInstanced(geos.trunkGeo, instMat, items, { name: 'acacia-trunks', useColor: false }));
    // canopy needs per-instance green; trunks don't use colors -> guard against missing instanceColor
    const canopyMesh = new THREE.InstancedMesh(geos.canopyGeo, instMat, items.length);
    canopyMesh.name = 'acacia-canopies';
    const m4 = new THREE.Matrix4();
    const q4 = new THREE.Quaternion();
    const e4 = new THREE.Euler();
    const v4 = new THREE.Vector3();
    const sc4 = new THREE.Vector3();
    const c4 = new THREE.Color();
    items.forEach((it, i) => {
      e4.set(0, it.ry, 0);
      q4.setFromEuler(e4);
      v4.set(it.x, 0, it.z);
      sc4.set(it.s, it.s * (0.92 + 0.16 * hash01(i, 0.37)), it.s);
      m4.compose(v4, q4, sc4);
      canopyMesh.setMatrixAt(i, m4);
      canopyMesh.setColorAt(i, c4.set(it.color).multiplyScalar(it.tint));
    });
    canopyMesh.castShadow = true;
    canopyMesh.receiveShadow = true;
    canopyMesh.instanceMatrix.needsUpdate = true;
    if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
    if (canopyMesh.computeBoundingSphere) canopyMesh.computeBoundingSphere();
    group.add(canopyMesh);
  }

  // --- Scatter: baobabs (heroes + placed) -----------------------------------
  {
    const parts = [];
    baobabHeroes.forEach(([x, z, s], i) => {
      parts.push(...placeParts(baobabParts(), x, 0, z, (i * 1.3 + 0.5) % 6.28, s));
    });
    const { placePoint } = kit.placement(land.coast, avoidZones);
    for (let i = 0; i < 16; i++) {
      const p = placePoint(MIN + 16.5, 5.5, 8.6, 2.5, 240);
      if (!p) continue;
      const s = 0.78 + rand() * 0.5;
      parts.push(...placeParts(baobabParts(), p.x, 0, p.z, rand() * Math.PI * 2, s));
    }
    group.add(mergedMesh(parts, 'baobabs'));
  }

  // --- Scatter: grass tufts, scrub, rocks, reeds, termite mounds ------------
  const scatterCounts = {};
  {
    const { placePoint } = kit.placement(land.coast, avoidZones);
    // Tall dry grass tufts
    const grassTones = ['#d2b055', '#c4a047', '#dcc06a', '#b59645', '#a8a04f', '#c9a85a', '#bda257'];
    const grassItems = [];
    for (let i = 0; i < 520; i++) {
      const p = placePoint(MIN + 14.2, 2.4, 0.95, 0.5, 200);
      if (!p) continue;
      grassItems.push({
        x: p.x, z: p.z, y: 0.01, s: 0.75 + rand() * 0.9, ry: rand() * Math.PI * 2,
        sy: 0.8 + rand() * 0.65, color: grassTones[Math.floor(rand() * grassTones.length)], tint: 0.93 + rand() * 0.14,
      });
    }
    group.add(makeInstanced(grassTuftGeo(), instMatDouble, grassItems, { name: 'grass-tufts', castShadow: false, receiveShadow: true, useColor: true }));
    scatterCounts.grass = grassItems.length;

    // Scrub bushes
    const scrubGeo = mergeParts(scrubParts());
    const scrubTones = ['#7f8c4a', '#8f9a52', '#6f7d44', '#a09a55', '#77854a', '#b09a58'];
    const scrubItems = [];
    for (let i = 0; i < 190; i++) {
      const p = placePoint(MIN + 14.2, 2.8, 2.5, 1.0, 180);
      if (!p) continue;
      scrubItems.push({
        x: p.x, z: p.z, y: 0.02, s: 0.7 + rand() * 0.85, ry: rand() * Math.PI * 2,
        sy: 0.8 + rand() * 0.5, color: scrubTones[Math.floor(rand() * scrubTones.length)], tint: 0.92 + rand() * 0.16,
      });
    }
    group.add(makeInstanced(scrubGeo, instMat, scrubItems, { name: 'scrub', useColor: true }));
    scatterCounts.scrub = scrubItems.length;

    // Scattered rocks / boulders
    const rockTones = ['#9a8a76', '#8b7c69', '#a8947a', '#7e7263', '#a97f5e', '#93897c'];
    const rockItems = [];
    const addRockItem = (x, z, s, extra = {}) => {
      rockItems.push({ x, z, y: s * 0.32, s, ry: rand() * Math.PI * 2, sy: s * (0.75 + rand() * 0.4), sx: s * (0.85 + rand() * 0.35), color: rockTones[Math.floor(rand() * rockTones.length)], tint: 0.92 + rand() * 0.16, ...extra });
    };
    for (let i = 0; i < 64; i++) {
      const p = placePoint(MIN + 14.5, 2.0, 2.6, 1.0, 180);
      if (!p) continue;
      addRockItem(p.x, p.z, 0.55 + rand() * 1.25);
    }
    // Extra boulders around the kopjes (outside their avoid radii)
    const kopjeRings = [[KOPJE.x, KOPJE.z, 16.5, 21, 10], [KOPJE2.x, KOPJE2.z, 10.5, 14, 6], [WATER.x, WATER.z, 24.5, 27, 5]];
    kopjeRings.forEach(([cx, cz, r0, r1, n]) => {
      for (let k = 0; k < n; k++) {
        const a = rand() * Math.PI * 2;
        const d = r0 + rand() * (r1 - r0);
        const x = cx + Math.cos(a) * d;
        const z = cz + Math.sin(a) * d;
        if (!kit.pointInPolygon(x, z, land.coast)) continue;
        if (kit.distToPolygonEdge(x, z, land.coast) < 2.5) continue;
        if (kit.distToCenterline(track, x, z) < MIN + 14.5) continue;
        addRockItem(x, z, 0.45 + rand() * 0.9);
      }
    });
    const baseRock = mergeParts([{ geo: rockGeo(1, 3.3, 0.85), color: '#ffffff' }]);
    group.add(makeInstanced(baseRock, instMat, rockItems, { name: 'rocks', useColor: true }));
    scatterCounts.rocks = rockItems.length;

    // Termite mounds
    const termiteItems = [];
    const { placePoint: placeTermite } = kit.placement(land.coast, avoidZones);
    for (let i = 0; i < 22; i++) {
      const p = placeTermite(MIN + 14.5, 4.0, 6.0, 2.5, 220);
      if (!p) continue;
      const s = 0.72 + rand() * 0.62;
      termiteItems.push({ x: p.x, z: p.z, y: 0, s, sy: s * (0.85 + rand() * 0.4), ry: rand() * Math.PI * 2, color: ['#ffffff', '#f3e7da', '#ffeedd'][i % 3], tint: 0.95 + rand() * 0.1 });
    }
    group.add(makeInstanced(mergeParts(termiteParts()), instMat, termiteItems, { name: 'termite-mounds', useColor: true }));
    scatterCounts.termites = termiteItems.length;
  }

  // Reeds ringing the watering hole (instanced)
  {
    const reedGeo = mergeParts(reedParts());
    const reedItems = [];
    for (let i = 0; i < 110; i++) {
      const a = rand() * Math.PI * 2;
      const f = i % 5 === 0 ? 0.94 + rand() * 0.05 : 1.0 + rand() * 0.13;
      const x = WATER.x + Math.cos(a) * WATER.rx * f + (rand() - 0.5) * 1.0;
      const z = WATER.z + Math.sin(a) * WATER.rz * f + (rand() - 0.5) * 1.0;
      // keep a small landing opening in front of the deck
      if (Math.hypot(x - (DECK.x + 0.4), z - (DECK.z - 1.8)) < 3.2) continue;
      const s = 0.72 + rand() * 0.62;
      reedItems.push({ x, z, y: 0.035, s, sy: s * (0.85 + rand() * 0.45), ry: rand() * Math.PI * 2, color: ['#ffffff', '#eef0e0', '#f6f1e2'][i % 3], tint: 0.92 + rand() * 0.14 });
    }
    group.add(makeInstanced(reedGeo, instMat, reedItems, { name: 'reeds', useColor: true }));
    scatterCounts.reeds = reedItems.length;
  }

  // --- Soaring birds (eagles) circling the watering hole --------------------
  const birds = [];
  {
    const dark = new THREE.MeshLambertMaterial({ color: '#5a4632', flatShading: true, side: THREE.DoubleSide });
    const tan = new THREE.MeshLambertMaterial({ color: '#b7976a', flatShading: true });
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.28, 0, 0, -0.3, 1.65, 0.05, -0.12], 3));
    wingGeo.computeVertexNormals();
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.95, 5), tan);
      body.rotation.x = Math.PI / 2;
      g.add(body);
      const left = new THREE.Mesh(wingGeo, dark);
      const right = new THREE.Mesh(wingGeo.clone(), dark);
      right.scale.x = -1;
      g.add(left, right);
      g.name = 'eagle';
      group.add(g);
      birds.push({ obj: g, left, right, radius: 22 + i * 6.5 + rand() * 3, height: 21 + rand() * 7, speed: 0.2 + rand() * 0.08, phase: rand() * Math.PI * 2, flap: 4.2 + rand() * 1.2 });
    }
  }

  // --- Animation ------------------------------------------------------------
  kit.onUpdate((dt, time) => {
    if (windRotor) windRotor.rotation.z -= dt * (1.65 + 0.3 * Math.sin(time * 0.5));
    for (const f of flags) {
      f.mesh.rotation.y = f.base + Math.sin(time * f.speed + f.phase) * f.amp;
      f.mesh.rotation.z = Math.sin(time * f.speed * 1.6 + f.phase) * 0.05;
    }
    for (const r of ripples) {
      const p = (time * r.speed + r.phase) % 1;
      r.mesh.scale.setScalar(0.55 + p * 1.55);
      r.mat.opacity = 0.45 * (1 - p) * (1 - p * 0.3);
    }
    if (fireRefs) {
      const { flames, fireLight } = fireRefs;
      flames.scale.set(1 + 0.07 * Math.sin(time * 9.1), 1 + 0.16 * Math.sin(time * 11.3 + 1) + 0.06 * Math.sin(time * 23), 1 + 0.07 * Math.cos(time * 8.3));
      flames.rotation.y = time * 1.25;
      fireLight.intensity = 24 + Math.sin(time * 9.5) * 3.2 + Math.sin(time * 23.1) * 1.4;
    }
    for (const a of animals) {
      a.obj.rotation.y = a.base + Math.sin(time * a.speed + a.phase) * a.amp;
    }
    for (const b of birds) {
      const a = time * b.speed + b.phase;
      const rad = b.radius + Math.sin(time * 0.3 + b.phase) * 2.5;
      b.obj.position.set(WATER.x + Math.sin(a) * rad, b.height + Math.sin(time * 0.7 + b.phase) * 0.8, WATER.z + Math.cos(a) * rad);
      b.obj.rotation.y = Math.atan2(Math.cos(a), -Math.sin(a));
      b.obj.rotation.z = 0.2;
      const flap = Math.sin(time * b.flap + b.phase) * 0.45;
      b.left.rotation.z = flap;
      b.right.rotation.z = -flap;
    }
  });

  const landmarkPos = { x: WATER.x, z: WATER.z };
  kit.setLandmark(landmarkPos.x, landmarkPos.z);
  return { coast: land.coast, landmarkPos };
}

// Small deterministic helper for canopy height jitter
function hash01(i, salt = 0) {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export default {
  id: 'safari',
  name: 'Savanna Sprint',
  themeLabel: 'Safari · Savanna',
  shortLabel: 'Safari',
  blurb: 'Golden grassland grand prix past acacia groves, a busy watering hole and a thatched safari camp.',
  seed: 5150726,
  controlPoints: SAFARI_CONTROL_POINTS,
  palette: PALETTE,
  camera: { menuFocus: { x: 18, z: -72 }, menuRadius: 182, menuHeight: 130 },
  buildWorld(track, kit) {
    return buildSafariWorld(track, kit);
  },
};
