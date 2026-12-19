import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Alpine Ascent — circuit layout
// Start/finish straight (east) -> medium left sweeper -> long climb straight north
// -> medium left sweeper -> summit straight -> tight left hairpin -> flowing right
// sweeper -> tight switchback esses (right-left-right-left staircase descending
// west) -> final left sweeper onto the start/finish straight.
// Coordinates are metres on the XZ plane (x right, z "down" on the minimap).
// ---------------------------------------------------------------------------

const CONTROL_POINTS = [
  [44, 123],
  [59.3, 123],
  [74.7, 123],
  [90, 123],
  [99.8, 121.7],
  [109, 117.9],
  [116.9, 111.9],
  [122.9, 104],
  [126.7, 94.8],
  [128, 85],
  [128, 66.6],
  [128, 48.1],
  [128, 29.7],
  [128, 11.2],
  [128, -7.2],
  [128, -25.7],
  [128, -44.1],
  [128, -62.6],
  [128, -81],
  [126.6, -91.9],
  [122.4, -102],
  [115.7, -110.7],
  [107, -117.4],
  [96.9, -121.6],
  [86, -123],
  [70, -123],
  [54, -123],
  [38, -123],
  [22, -123],
  [16.3, -122.3],
  [11, -120.1],
  [6.4, -116.6],
  [2.9, -112],
  [0.7, -106.7],
  [0, -101],
  [0.7, -95.3],
  [2.9, -90],
  [6.4, -85.4],
  [11, -81.9],
  [16.3, -79.7],
  [22, -79],
  [32, -79],
  [42, -79],
  [48.7, -78.1],
  [55, -75.5],
  [60.4, -71.4],
  [64.5, -66],
  [67.1, -59.7],
  [68, -53],
  [68, -35],
  [67.2, -29],
  [64.9, -23.5],
  [61.3, -18.7],
  [56.5, -15.1],
  [51, -12.8],
  [45, -12],
  [27.7, -12],
  [10.3, -12],
  [-7, -12],
  [-13, -11.2],
  [-18.5, -8.9],
  [-23.3, -5.3],
  [-26.9, -0.5],
  [-29.2, 5],
  [-30, 11],
  [-30, 27],
  [-30.8, 33],
  [-33.1, 38.5],
  [-36.7, 43.3],
  [-41.5, 46.9],
  [-47, 49.2],
  [-53, 50],
  [-70.3, 50],
  [-87.7, 50],
  [-105, 50],
  [-111, 50.8],
  [-116.5, 53.1],
  [-121.3, 56.7],
  [-124.9, 61.5],
  [-127.2, 67],
  [-128, 73],
  [-128, 87],
  [-126.8, 96.3],
  [-123.2, 105],
  [-117.5, 112.5],
  [-110, 118.2],
  [-101.3, 121.8],
  [-92, 123],
  [-75, 123],
  [-58, 123],
  [-41, 123],
  [-24, 123],
  [-7, 123],
  [10, 123],
  [27, 123],
];

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Layout constants (metres, centered world coordinates)
// ---------------------------------------------------------------------------

const LAKE = { x: 20, z: 46, r: 14.5 };
const VILLAGE = { x: 48.5, z: 82 };
const STATION_LOW = { x: 92, z: 24 };
const CRAG = { x: 88, z: -83, height: 15.8, radius: 9.8, topFrac: 0.79 };
const CRAG_TOP_Y = CRAG.height * CRAG.topFrac + 0.1;

// Dramatic on-land peaks (outside the track corridor, 13-42 m tall).
const LAND_PEAKS = [
  // North-west summit ridge (the scenic backdrop for the hairpin / west esses)
  { x: -53, z: -62, height: 42, radius: 20, shoulders: 2, seed: 11, snowStart: 0.54 },
  { x: -88, z: -30, height: 34, radius: 13.8, shoulders: 2, seed: 23, snowStart: 0.55 },
  { x: -113, z: 5, height: 27, radius: 10.8, shoulders: 1, seed: 37, snowStart: 0.56 },
  { x: -36, z: -92, height: 16, radius: 7.2, shoulders: 1, seed: 41, snowStart: 0.7 },
  // East ridge beyond the climb straight
  { x: 146, z: -132, height: 25, radius: 8.8, shoulders: 2, seed: 53, snowStart: 0.58 },
  { x: 164, z: -42, height: 25, radius: 9.2, shoulders: 2, seed: 61, snowStart: 0.58 },
  { x: 166, z: 20, height: 26, radius: 9.2, shoulders: 2, seed: 67, snowStart: 0.55 },
  { x: 161, z: 58, height: 23, radius: 8.2, shoulders: 2, seed: 71, snowStart: 0.6 },
  // South rim behind the start/finish straight
  { x: 40, z: 152, height: 22, radius: 8.0, shoulders: 2, seed: 79, snowStart: 0.58 },
  { x: 88, z: 150, height: 17, radius: 7.0, shoulders: 1, seed: 83, snowStart: 0.62 },
  { x: 130, z: 140, height: 15, radius: 6.8, shoulders: 1, seed: 89, snowStart: 0.64 },
  { x: -50, z: 152, height: 19, radius: 7.5, shoulders: 2, seed: 97, snowStart: 0.6 },
  { x: -100, z: 148, height: 13, radius: 5.8, shoulders: 1, seed: 101, snowStart: 0.68 },
  { x: -134, z: 146, height: 21, radius: 7.5, shoulders: 2, seed: 103, snowStart: 0.58 },
];

// Large snow-capped peaks ringing the valley floor beyond the landmass.
const BACKDROP_PEAKS = [
  { x: 128, z: -198, height: 42, radius: 25, seed: 201 },
  { x: 42, z: -218, height: 38, radius: 23, seed: 211 },
  { x: -42, z: -208, height: 44, radius: 26, seed: 223 },
  { x: -124, z: -152, height: 40, radius: 24, seed: 227 },
  { x: -190, z: -78, height: 45, radius: 27, seed: 229 },
  { x: -206, z: 26, height: 36, radius: 22, seed: 233 },
  { x: -200, z: 118, height: 41, radius: 24, seed: 239 },
  { x: -136, z: 200, height: 42, radius: 25, seed: 241 },
  { x: -46, z: 216, height: 38, radius: 23, seed: 251 },
  { x: 54, z: 220, height: 44, radius: 26, seed: 257 },
  { x: 148, z: 196, height: 40, radius: 24, seed: 263 },
  { x: 220, z: 112, height: 38, radius: 23, seed: 269 },
  { x: 228, z: 14, height: 43, radius: 25, seed: 271 },
  { x: 208, z: -86, height: 45, radius: 26, seed: 277 },
  { x: 188, z: -168, height: 40, radius: 24, seed: 281 },
];

function peakFootprint(radius) {
  return radius * 1.28;
}

// THREE rotation.y helper for local -> world XZ offsets.
function rotXZ(x, z, rot) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return { x: x * c + z * s, z: -x * s + z * c };
}

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

/** Append a geometry's triangles to flat position/color arrays with a baked vertex colour. */
function bakeGeometry(positions, colors, geo, matrix, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const attr = g.attributes.position;
  const v = new THREE.Vector3();
  const c = color && color.isColor ? color : new THREE.Color(color);
  for (let i = 0; i < attr.count; i++) {
    v.fromBufferAttribute(attr, i).applyMatrix4(matrix);
    positions.push(v.x, v.y, v.z);
    colors.push(c.r, c.g, c.b);
  }
  if (g !== geo) g.dispose();
}

/** Collapse a group of flat-coloured meshes into one vertex-coloured mesh (local to the group). */
function bakeStaticGroup(kit, group, name) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert();
  const m4 = new THREE.Matrix4();
  const pos = [];
  const col = [];
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    m4.multiplyMatrices(inv, o.matrixWorld);
    bakeGeometry(pos, col, o.geometry, m4, o.material.color);
  });
  const mesh = kit.finishGeo(pos, col);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = name || group.name || 'static';
  return mesh;
}

/** One faceted, leaning, snow-capped peak appended into shared triangle arrays. */
function addFacetedPeak(kit, positions, colors, opts) {
  const {
    cx, cz, baseY = 0, height, radius, sides = 7, seed = 1,
    snowStart = 0.58,
    rockA = '#7e8a99', rockB = '#5f6c7c',
    snowA = '#f9fcfd', snowB = '#dce9f3',
    lean = 0.16, rough = 0.17,
  } = opts;
  const rng = kit.mulberry32((seed * 2654435761) >>> 0);
  const lightAngle = 0.65;
  const lx = (rng() - 0.5) * 2 * lean * radius;
  const lz = (rng() - 0.5) * 2 * lean * radius;
  const a0 = rng() * TAU;
  const ringDefs = [
    { t: 0, rf: 1.0 },
    { t: 0.3, rf: 0.7 },
    { t: snowStart, rf: 0.44 },
    { t: 0.82, rf: 0.2 },
  ];
  const rings = ringDefs.map((def, ri) => {
    const verts = [];
    for (let j = 0; j < sides; j++) {
      const a = a0 + (j / sides) * TAU + (rng() - 0.5) * 0.3;
      const rr = radius * def.rf * (1 + (rng() - 0.5) * 2 * rough);
      let y = baseY;
      if (ri > 0) {
        const jitter = (rng() - 0.5) * (ri === 2 ? 0.1 : 0.06);
        y = baseY + height * Math.max(0.05, def.t + jitter);
      }
      verts.push(new THREE.Vector3(
        cx + lx * def.t + Math.cos(a) * rr,
        y,
        cz + lz * def.t + Math.sin(a) * rr,
      ));
    }
    return verts;
  });
  const apex = new THREE.Vector3(cx + lx, baseY + height, cz + lz);

  let faceIdx = 0;
  const faceColor = (snow, midAng) => {
    const facing = 0.5 + 0.5 * Math.cos(midAng - lightAngle);
    const h = kit.hash(faceIdx * 3.77 + seed * 0.013 + 1.3);
    const hex = snow ? (h > 0.5 ? snowA : snowB) : (h > 0.52 ? rockA : rockB);
    const f = (snow ? 0.93 : 0.87) + 0.13 * facing + 0.07 * (h - 0.5);
    faceIdx++;
    return kit.shade(hex, f);
  };

  for (let ri = 0; ri < rings.length - 1; ri++) {
    const L = rings[ri];
    const U = rings[ri + 1];
    const snow = ri >= 2; // r2 -> r3 and r3 -> apex are snow
    for (let j = 0; j < sides; j++) {
      const j1 = (j + 1) % sides;
      const midAng = Math.atan2(
        (L[j].z + L[j1].z + U[j].z) / 3 - cz,
        (L[j].x + L[j1].x + U[j].x) / 3 - cx,
      );
      kit.pushTri(positions, colors, L[j], U[j], U[j1], faceColor(snow, midAng));
      kit.pushTri(positions, colors, L[j], U[j1], L[j1], faceColor(snow, midAng));
    }
  }
  const L = rings[rings.length - 1];
  for (let j = 0; j < sides; j++) {
    const j1 = (j + 1) % sides;
    const midAng = Math.atan2((L[j].z + L[j1].z) / 2 - cz, (L[j].x + L[j1].x) / 2 - cx);
    kit.pushTri(positions, colors, L[j], apex, L[j1], faceColor(true, midAng));
  }
}

/** A snow-capped massif (main peak + a couple of subsidiary shoulders) as a single mesh. */
function buildMassif(kit, spec) {
  const {
    x, z, height, radius, seed, yBase = 0, shoulders = 2,
    shoulderDist = 0.48, shoulderRadius = 0.5, shoulderHeight = 0.62, ...rest
  } = spec;
  const rng = kit.mulberry32((seed * 7919 + 17) >>> 0);
  const pos = [];
  const col = [];
  addFacetedPeak(kit, pos, col, {
    cx: x, cz: z, baseY: yBase, height, radius, seed: seed * 7 + 1, ...rest,
  });
  for (let k = 0; k < shoulders; k++) {
    const ang = 0.8 + k * (TAU / Math.max(1, shoulders)) + rng() * 0.9;
    const dist = radius * (shoulderDist + rng() * 0.1);
    addFacetedPeak(kit, pos, col, {
      cx: x + Math.cos(ang) * dist,
      cz: z + Math.sin(ang) * dist,
      baseY: yBase,
      height: height * (shoulderHeight + rng() * 0.14),
      radius: radius * (shoulderRadius + rng() * 0.1),
      seed: seed * 13 + k * 31 + 5,
      ...rest,
      snowStart: (rest.snowStart ?? 0.58) - 0.04,
    });
  }
  const mesh = kit.finishGeo(pos, col);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = 'alpine-peak';
  return mesh;
}

/** Truncated crag with a flat snow-dusted plateau (seats the summit gondola station). */
function buildCrag(kit) {
  const { x, z, height, radius, topFrac } = CRAG;
  const pos = [];
  const col = [];
  const rng = kit.mulberry32(9301);
  const sides = 9;
  const topY = height * topFrac;
  const a0 = rng() * 0.4;
  const lx = 0.25;
  const lz = -0.35;
  const rockA = '#7e8a99';
  const rockB = '#5f6c7c';
  const snowA = '#f9fcfd';
  const snowB = '#dce9f3';

  const makeRing = (t, rf, yJit, yAbs = null) => {
    const verts = [];
    for (let j = 0; j < sides; j++) {
      const a = a0 + (j / sides) * TAU + (rng() - 0.5) * 0.22;
      const rr = radius * rf * (1 + (rng() - 0.5) * 0.2);
      const y = yAbs !== null ? yAbs : topY * t + (rng() - 0.5) * yJit;
      verts.push(new THREE.Vector3(x + lx * t + Math.cos(a) * rr, y, z + lz * t + Math.sin(a) * rr));
    }
    return verts;
  };
  const rA = makeRing(0, 1.0, 0, 0);
  const rB = makeRing(0.42, 0.8, 0.8);
  const rC = makeRing(1.0, 0.52, 0.5, topY - 0.25);
  const rD = makeRing(1.0, 0.47, 0, topY + 0.16);
  const centre = new THREE.Vector3(x + lx, topY + 0.24, z + lz);

  let faceIdx = 0;
  const faceColor = (snow, midAng) => {
    const facing = 0.5 + 0.5 * Math.cos(midAng - 0.65);
    const h = kit.hash(faceIdx * 2.9 + 44.1);
    const hex = snow ? (h > 0.5 ? snowA : snowB) : (h > 0.52 ? rockA : rockB);
    faceIdx++;
    return kit.shade(hex, (snow ? 0.93 : 0.87) + 0.13 * facing + 0.06 * (h - 0.5));
  };
  const strip = (L, U, snow) => {
    for (let j = 0; j < sides; j++) {
      const j1 = (j + 1) % sides;
      const midAng = Math.atan2(
        (L[j].z + L[j1].z + U[j].z) / 3 - z,
        (L[j].x + L[j1].x + U[j].x) / 3 - x,
      );
      kit.pushTri(pos, col, L[j], U[j], U[j1], faceColor(snow, midAng));
      kit.pushTri(pos, col, L[j], U[j1], L[j1], faceColor(snow, midAng));
    }
  };
  strip(rA, rB, false);
  strip(rB, rC, false);
  strip(rC, rD, true);
  for (let j = 0; j < sides; j++) {
    const j1 = (j + 1) % sides;
    const midAng = Math.atan2((rD[j].z + rD[j1].z) / 2 - z, (rD[j].x + rD[j1].x) / 2 - x);
    kit.pushTri(pos, col, rD[j], centre, rD[j1], faceColor(true, midAng));
  }
  // Snowy rock horn + buttress behind the plateau.
  addFacetedPeak(kit, pos, col, {
    cx: x - 2.6, cz: z - 4.0, baseY: 8.2, height: 10.8, radius: 4.3, seed: 411,
    snowStart: 0.34, sides: 6,
  });
  addFacetedPeak(kit, pos, col, {
    cx: x + 3.9, cz: z + 1.1, baseY: 4.6, height: 5.8, radius: 2.7, seed: 419,
    snowStart: 0.5, sides: 6,
  });

  const mesh = kit.finishGeo(pos, col);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = 'gondola-crag';
  return mesh;
}

/** Unit-height alpine pine (trunk + 4 stacked cone tiers) merged into one geometry. */
function buildPineGeometry(kit, frosted = false) {
  const pos = [];
  const col = [];
  const m = new THREE.Matrix4();
  bakeGeometry(pos, col, new THREE.CylinderGeometry(0.035, 0.07, 0.3, 6),
    m.makeTranslation(0, 0.15, 0), '#6b4a35');
  const tones = frosted
    ? ['#3b6554', '#436f5c', '#487763']
    : ['#2c5d44', '#356b4c', '#27523d', '#3f7a56'];
  const layers = 4;
  for (let k = 0; k < layers; k++) {
    const t = k / layers;
    const r = 0.25 * (1 - t * 0.58);
    const h = 0.37 - t * 0.05;
    const y = 0.2304 + t * 0.52 + h / 2;
    let color = new THREE.Color(tones[k % tones.length]);
    if (frosted) {
      color = k === layers - 1
        ? new THREE.Color('#eef4f6')
        : color.clone().multiplyScalar(0.94 + 0.07 * k);
    }
    const geo = new THREE.ConeGeometry(r, h, 7);
    m.makeRotationY(k * 0.7 + 0.2).setPosition(0, y, 0);
    bakeGeometry(pos, col, geo, m, color);
    geo.dispose();
  }
  const mesh = kit.finishGeo(pos, col);
  const geometry = mesh.geometry;
  mesh.material.dispose();
  return geometry;
}

/** Instanced pines with per-instance colour tints. */
function buildPineForest(kit, spots, frosted, tints, name) {
  const geo = buildPineGeometry(kit, frosted);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  mesh.name = name;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  spots.forEach((sp, i) => {
    const scale = sp.h / 0.943;
    e.set(0, sp.rot, 0);
    q.setFromEuler(e);
    p.set(sp.x, 0, sp.z);
    s.set(scale * sp.wide, scale, scale * sp.wide);
    m.compose(p, q, s);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.set(tints[i % tints.length]));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/** Flat white snow patches merged into a single mesh. */
function buildSnowPatches(kit, spots) {
  const pos = [];
  const col = [];
  const tones = ['#f8fbfd', '#eef5f9', '#e3eef5'];
  spots.forEach((sp, idx) => {
    const rng = kit.mulberry32((1200 + idx * 97) >>> 0);
    const segs = 7 + Math.floor(rng() * 3);
    const rot = rng() * TAU;
    const y = 0.014 + (idx % 4) * 0.0018;
    const color = kit.shade(tones[idx % tones.length], 0.97 + rng() * 0.05);
    const cx = sp.x + (rng() - 0.5) * sp.r * 0.4;
    const cz = sp.z + (rng() - 0.5) * sp.r * 0.4;
    const pts = [];
    for (let k = 0; k < segs; k++) {
      const a = rot + (k / segs) * TAU;
      const rr = sp.r * (0.74 + rng() * 0.46);
      pts.push(new THREE.Vector3(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr));
    }
    const center = new THREE.Vector3(cx, y, cz);
    for (let k = 0; k < segs; k++) {
      kit.pushTri(pos, col, center, pts[(k + 1) % segs], pts[k], color);
    }
  });
  const mesh = kit.finishGeo(pos, col, new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
  }));
  mesh.receiveShadow = true;
  mesh.name = 'snow-patches';
  return mesh;
}

/** A flat irregular polygon disc (plaza, cobbles). */
function buildGroundDisc(kit, x, z, radius, segs, seed, colorHex, y = 0.012) {
  const rng = kit.mulberry32(seed >>> 0);
  const base = new THREE.Color(colorHex);
  const pts = [];
  for (let k = 0; k < segs; k++) {
    const a = (k / segs) * TAU + (rng() - 0.5) * 0.16;
    const rr = radius * (0.86 + rng() * 0.22);
    pts.push(new THREE.Vector3(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr));
  }
  const center = new THREE.Vector3(x, y, z);
  const pos = [];
  const col = [];
  for (let k = 0; k < segs; k++) {
    const c = base.clone().multiplyScalar(0.92 + 0.12 * rng());
    kit.pushTri(pos, col, center, pts[(k + 1) % segs], pts[k], c);
  }
  const mesh = kit.finishGeo(pos, col, new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
  }));
  mesh.receiveShadow = true;
  return mesh;
}

// ---------------------------------------------------------------------------
// Alpine tarn (lake), dock, rowboat, ripples & drifting ice floes
// ---------------------------------------------------------------------------

function buildLake(kit, avoidZones) {
  const g = new THREE.Group();
  g.name = 'alpine-tarn';
  const { x: cx, z: cz, r: R } = LAKE;
  const sides = 12;
  // Radii multipliers: index 3 faces due south (+z) so the dock meets the shore.
  const mult = [1.06, 0.94, 1.02, 1.03, 0.9, 1.08, 0.96, 1.04, 0.92, 1.1, 0.97, 1.02];
  const angles = [];
  for (let k = 0; k < sides; k++) {
    angles.push((k / sides) * TAU + (k % 2 === 0 ? -0.035 : 0.04));
  }
  const layer = (scale, y, tones, rngSeed) => {
    const pos = [];
    const col = [];
    const rng = kit.mulberry32(rngSeed);
    const center = new THREE.Vector3(cx, y, cz);
    const pts = [];
    for (let k = 0; k < sides; k++) {
      const a = angles[k];
      const rr = R * mult[k] * scale;
      pts.push(new THREE.Vector3(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr));
    }
    for (let k = 0; k < sides; k++) {
      const c = kit.shade(tones[k % tones.length], 0.94 + 0.1 * rng());
      kit.pushTri(pos, col, center, pts[(k + 1) % sides], pts[k], c);
    }
    const mesh = kit.finishGeo(pos, col, new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    }));
    mesh.receiveShadow = true;
    return mesh;
  };
  // Snowy tarn lip, shallow shelf, deep centre.
  g.add(layer(1.17, 0.012, ['#edf3f8', '#e2edf4'], 5101));
  g.add(layer(1.0, 0.02, ['#7cc0d2', '#6ab3c8', '#86c8d8'], 5107));
  g.add(layer(0.66, 0.028, ['#3f8fae', '#3683a2', '#4898b6'], 5113));

  // Animated ripples.
  const ripples = [];
  const rippleGeo = new THREE.RingGeometry(0.82, 1.0, 16);
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleCentres = [[-5, -4], [4, 3], [-3, 5], [5.5, -2.5]];
  rippleCentres.forEach(([dx, dz], k) => {
    const mat = new THREE.MeshBasicMaterial({
      color: '#eaf8fc', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(rippleGeo, mat);
    ring.position.set(cx + dx, 0.05, cz + dz);
    ring.name = 'tarn-ripple';
    g.add(ring);
    ripples.push({ mesh: ring, mat, phase: k / rippleCentres.length });
  });

  // Drifting ice floes.
  const floes = [];
  const floeMat = new THREE.MeshLambertMaterial({ color: '#f2f8fb', flatShading: true });
  [[-4.6, -2.0, 1.25], [4.4, 1.6, 0.95], [-2.4, 3.6, 0.8]].forEach(([dx, dz, rad], k) => {
    const floe = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.92, 0.12, 7), floeMat);
    floe.position.set(cx + dx, 0.07, cz + dz);
    floe.rotation.y = k * 1.3;
    floe.receiveShadow = true;
    g.add(floe);
    floes.push({ mesh: floe, baseX: cx + dx, baseZ: cz + dz, phase: k * 2.1, spin: k % 2 ? 0.04 : -0.03 });
  });

  // Wooden dock reaching from the south shore into the tarn (baked to one mesh + lamp).
  const dockParts = new THREE.Group();
  kit.addBox(dockParts, 2.4, 0.2, 9.4, '#8f6a48', 0, 0.52, -4.4);
  for (const z of [-1.6, -5.2, -8.2]) {
    kit.addBox(dockParts, 2.56, 0.07, 0.42, '#72523a', 0, 0.64, z);
  }
  for (const px of [-1.02, 1.02]) {
    for (const pz of [-8.7, -3.0]) {
      kit.addCylinder(dockParts, 0.12, 0.15, 1.55, 6, '#684b35', px, 0.34, pz);
    }
  }
  kit.addCylinder(dockParts, 0.06, 0.07, 2.3, 5, '#3c444d', 0.95, 1.85, -8.8);
  const dock = new THREE.Group();
  dock.position.set(cx, 0, 60.9);
  dock.name = 'tarn-dock';
  dock.add(bakeStaticGroup(kit, dockParts, 'dock-woodwork'));
  kit.addBox(dock, 0.32, 0.38, 0.32, '#ffe3a6', 0.95, 3.1, -8.8, 0, {
    emissive: '#ffb347', emissiveIntensity: 0.8,
  });
  g.add(dock);

  // Little rowboat moored off the dock end.
  const boatParts = new THREE.Group();
  kit.addBox(boatParts, 1.5, 0.45, 3.5, '#b6483c', 0, 0.2, 0);
  kit.addBox(boatParts, 1.16, 0.1, 3.02, '#efe3cb', 0, 0.45, 0);
  kit.addBox(boatParts, 1.8, 0.16, 0.5, '#6b4a35', 0, 0.5, -1.35); // bow thwart
  kit.addBox(boatParts, 1.26, 0.09, 0.32, '#8f6a48', 0, 0.5, 0.55);
  const boat = bakeStaticGroup(kit, boatParts, 'rowboat');
  boat.position.set(23.6, 0, 52.6);
  boat.rotation.y = 0.55;
  g.add(boat);

  // Hand-placed shoreline boulders (snow rim, away from the dock).
  const rimRocks = [
    [2.55, 1.15, 0.95], [0.45, 1.05, 0.8], [4.15, 1.1, 1.0], [5.45, 1.2, 0.85],
  ];
  rimRocks.forEach(([ang, rr, rad], k) => {
    const bx = cx + Math.cos(ang) * R * rr * 1.12;
    const bz = cz + Math.sin(ang) * R * rr * 1.12;
    const rock = kit.createRock(kit.rand, rad, k % 2 ? '#8d98a5' : '#7b8693', 0.85);
    rock.position.set(bx, rad * 0.3, bz);
    rock.name = 'tarn-boulder';
    g.add(rock);
  });

  avoidZones.push({ x: cx, z: cz, r: R * 1.24 + 1.2 });
  avoidZones.push({ x: cx, z: 55.5, r: 8.5 }); // dock + boat apron

  return { group: g, ripples, floes };
}

// ---------------------------------------------------------------------------
// Alpine chalets, plaza, flagpole, well, chimney smoke
// ---------------------------------------------------------------------------

/** Small wooden balcony with flower boxes for the main lodge (baked to one mesh). */
function addChaletBalcony(kit, g, width, depth, accent) {
  const parts = new THREE.Group();
  const zf = depth / 2 + 0.62;
  kit.addBox(parts, width + 0.5, 0.14, 1.08, '#7d5638', 0, 2.62, zf);
  kit.addBox(parts, width + 0.5, 0.1, 0.1, '#5f4129', 0, 3.2, zf + 0.5);
  for (const px of [-width / 2, width / 2]) {
    kit.addBox(parts, 0.11, 0.6, 0.11, '#5f4129', px, 2.93, zf + 0.5);
  }
  for (const px of [-width * 0.28, width * 0.28]) {
    kit.addBox(parts, 1.3, 0.18, 0.26, accent, px, 3.18, zf + 0.56);
  }
  g.add(bakeStaticGroup(kit, parts, 'lodge-balcony'));
}

function buildVillage(kit, avoidZones) {
  const g = new THREE.Group();
  g.name = 'alpine-village';
  const { x: vx, z: vz } = VILLAGE;

  // Cobbled village square under the buildings.
  const plazaGround = buildGroundDisc(kit, vx, vz + 1.5, 17.5, 13, 3301, '#b7b0a2', 0.011);
  plazaGround.name = 'village-square';
  g.add(plazaGround);

  const buildingDefs = [
    {
      name: 'grand-lodge', x: 45, z: 84.2, rotY: 0.05,
      opts: {
        width: 8.6, height: 3.4, depth: 5.4, wall: '#8a5a3b', roof: '#49372f',
        trim: '#c9c0b2', door: '#2f5f8f', windows: 2, roofHeight: 2.3, chimney: true,
      },
      balcony: { accent: '#c43b3f' },
    },
    {
      name: 'red-chalet', x: 36, z: 78.4, rotY: 0.34,
      opts: {
        width: 6.4, height: 3.0, depth: 4.6, wall: '#f0e7d6', roof: '#ad443a',
        trim: '#bdb4a6', door: '#5b3b27', windows: 2, roofHeight: 1.95, chimney: true,
      },
    },
    {
      name: 'blue-chalet', x: 61.2, z: 78.6, rotY: -0.4,
      opts: {
        width: 6.8, height: 3.1, depth: 4.8, wall: '#e7dcc8', roof: '#3d5065',
        trim: '#c3b9aa', door: '#2f5f8f', windows: 2, roofHeight: 2.05, chimney: true,
      },
    },
    {
      name: 'snow-roof-hut', x: 54.5, z: 89.4, rotY: 0.12,
      opts: {
        width: 4.6, height: 2.4, depth: 3.4, wall: '#7d5238', roof: '#dfe7ee',
        trim: '#b9b2a6', door: '#49372f', windows: 1, roofHeight: 1.5, chimney: false,
      },
    },
  ];

  const chimneys = [];
  for (const def of buildingDefs) {
    const b = kit.createGableBuilding(def.opts);
    b.name = def.name;
    b.position.set(def.x, 0, def.z);
    b.rotation.y = def.rotY;
    if (def.balcony) addChaletBalcony(kit, b, def.opts.width, def.opts.depth, def.balcony.accent);
    // Snow slab along the ridge for alpine flavour.
    kit.addBox(b, def.opts.width + 0.8, 0.12, 0.85, '#f3f8fb',
      0, 0.3 + def.opts.height + def.opts.roofHeight + 0.02, 0);
    g.add(b);
    if (def.opts.chimney) {
      // World position of the chimney top (matches createGableBuilding's local placement).
      const lx = def.opts.width * 0.26;
      const lz = -def.opts.depth * 0.16;
      const off = rotXZ(lx, lz, def.rotY);
      chimneys.push({
        x: def.x + off.x,
        z: def.z + off.z,
        y: 0.3 + def.opts.height + def.opts.roofHeight * 0.72 + 0.85,
      });
    }
    avoidZones.push({ x: def.x, z: def.z, r: 9.5 });
  }
  avoidZones.push({ x: vx, z: vz, r: 17 });

  // Flagpole + waving flags on the square.
  const flagPoleX = vx + 0.3;
  const flagPoleZ = vz - 5.2;
  const poleParts = new THREE.Group();
  kit.addCylinder(poleParts, 0.5, 0.64, 0.34, 8, '#b3aca0', 0, 0.17, 0);
  kit.addCylinder(poleParts, 0.085, 0.12, 8.3, 6, '#6f6257', 0, 4.28, 0);
  const finial = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), kit.flatMat('#f2c14e'));
  finial.position.set(0, 8.52, 0);
  poleParts.add(finial);
  const pole = bakeStaticGroup(kit, poleParts, 'village-flagpole');
  pole.position.set(flagPoleX, 0, flagPoleZ);

  const mainFlagParts = new THREE.Group();
  kit.addBox(mainFlagParts, 1.9, 1.1, 0.07, '#c43b3f', 0.98, 0, 0);
  kit.addBox(mainFlagParts, 1.0, 0.32, 0.09, '#f6f8fa', 0.98, 0, 0);
  kit.addBox(mainFlagParts, 0.32, 0.98, 0.09, '#f6f8fa', 0.98, 0, 0);
  const mainFlag = new THREE.Group();
  mainFlag.position.set(flagPoleX, 7.45, flagPoleZ);
  mainFlag.rotation.y = -0.15;
  mainFlag.add(bakeStaticGroup(kit, mainFlagParts, 'flag-red'));

  const secondFlagParts = new THREE.Group();
  kit.addBox(secondFlagParts, 1.55, 0.95, 0.07, '#2f66a8', 0.8, 0, 0);
  kit.addBox(secondFlagParts, 1.57, 0.2, 0.09, '#f3f5f2', 0.8, -0.2, 0);
  const secondFlag = new THREE.Group();
  secondFlag.position.set(flagPoleX, 6.35, flagPoleZ);
  secondFlag.rotation.y = Math.PI - 0.1;
  secondFlag.add(bakeStaticGroup(kit, secondFlagParts, 'flag-blue'));
  g.add(pole, mainFlag, secondFlag);

  // Stone well between the lodge and the blue chalet.
  const wellParts = new THREE.Group();
  kit.addCylinder(wellParts, 0.85, 0.92, 0.85, 9, '#9a968d', 0, 0.42, 0);
  kit.addCylinder(wellParts, 0.64, 0.64, 0.1, 9, '#3f7f9c', 0, 0.86, 0);
  kit.addBox(wellParts, 0.14, 1.95, 0.14, '#6b4a35', -0.78, 1.35, 0);
  kit.addBox(wellParts, 0.14, 1.95, 0.14, '#6b4a35', 0.78, 1.35, 0);
  const wellRoofL = kit.addBox(wellParts, 2.1, 0.1, 0.92, '#49372f', -0.36, 2.5, 0);
  wellRoofL.rotation.z = -0.68;
  const wellRoofR = kit.addBox(wellParts, 2.1, 0.1, 0.92, '#49372f', 0.36, 2.5, 0);
  wellRoofR.rotation.z = 0.68;
  const well = bakeStaticGroup(kit, wellParts, 'village-well');
  well.position.set(52.6, 0, 84.6);
  g.add(well);

  // Firewood stack against the lodge.
  const woodParts = new THREE.Group();
  kit.addBox(woodParts, 1.9, 0.62, 0.66, '#8a6242', 0, 0.31, 0);
  kit.addBox(woodParts, 1.7, 0.42, 0.56, '#9c714c', 0, 0.8, 0);
  kit.addBox(woodParts, 2.1, 0.09, 0.86, '#5b4129', 0, 0.03, 0);
  const wood = bakeStaticGroup(kit, woodParts, 'firewood-stack');
  wood.position.set(38.6, 0, 86.8);
  wood.rotation.y = 0.3;
  g.add(wood);

  // Chimney smoke puffs (animated).
  const puffs = [];
  const puffGeo = new THREE.IcosahedronGeometry(0.62, 1);
  const puffMat = new THREE.MeshLambertMaterial({
    color: '#f7fafc', emissive: '#cdd8e2', emissiveIntensity: 0.4, flatShading: true,
  });
  chimneys.forEach((ch, ci) => {
    for (let k = 0; k < 3; k++) {
      const puff = new THREE.Mesh(puffGeo, puffMat);
      puff.position.set(ch.x, ch.y + 1, ch.z);
      puff.castShadow = false;
      puff.receiveShadow = false;
      g.add(puff);
      puffs.push({ mesh: puff, x: ch.x, y: ch.y, z: ch.z, phase: k / 3 + ci * 0.17, drift: 0.9 + 0.25 * ci });
    }
  });

  // Warm evening light spilling over the square.
  const glow = new THREE.PointLight('#ffd08a', 20, 26, 2);
  glow.position.set(vx - 2, 6.5, vz + 1);
  g.add(glow);

  return { group: g, puffs, flags: [mainFlag, secondFlag] };
}

// ---------------------------------------------------------------------------
// Gondola / cable-car: valley station, summit crag station, cables & cabins
// ---------------------------------------------------------------------------

function createGondolaStation(kit, { scale = 1, accent = '#c43b3f' } = {}) {
  const parts = new THREE.Group();
  const wall = '#8c5c3c';
  const roofColor = '#3d4f63';
  const trim = '#c9c0b2';
  const metal = '#3b444e';

  kit.addBox(parts, 7.2, 0.6, 6.0, trim, 0, 0.3, 0);
  kit.addBox(parts, 6.6, 0.22, 5.4, '#9b7650', 0, 0.71, 0.1);
  kit.addBox(parts, 5.6, 2.7, 3.2, wall, 0, 2.17, -1.1);
  kit.addBox(parts, 4.0, 2.25, 0.35, '#28313c', 0, 1.96, 0.36);
  kit.addBox(parts, 0.52, 2.76, 0.52, wall, -2.28, 2.2, 0.62);
  kit.addBox(parts, 0.52, 2.76, 0.52, wall, 2.28, 2.2, 0.62);
  kit.addBox(parts, 3.0, 0.42, 0.14, accent, 0, 3.28, 0.64);

  // Gable roof: ridge along X, gables face ±X; eaves face the cable (+Z).
  const roofBaseY = 3.56;
  const halfDepth = 2.95;
  const roofH = 1.8;
  const shape = new THREE.Shape();
  shape.moveTo(-halfDepth, 0);
  shape.lineTo(halfDepth, 0);
  shape.lineTo(0, roofH);
  shape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(shape, { depth: 7.0, bevelEnabled: false });
  roofGeo.translate(0, 0, -3.5);
  roofGeo.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, kit.flatMat(roofColor));
  roof.position.set(0, roofBaseY, 0);
  parts.add(roof);
  // Snow slabs on the roof.
  const slopeAng = Math.atan(roofH / halfDepth);
  const slopeLen = Math.hypot(halfDepth, roofH);
  for (const side of [1, -1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.14, slopeLen * 0.56), kit.flatMat('#f3f8fb'));
    slab.position.set(0, roofBaseY + roofH * 0.54 + Math.cos(slopeAng) * 0.1, side * (halfDepth * 0.46 + Math.sin(slopeAng) * 0.1));
    slab.rotation.x = side * slopeAng;
    parts.add(slab);
  }

  // Cantilever beams carrying the bullwheel out front.
  kit.addBox(parts, 0.2, 0.2, 2.9, metal, -0.75, 3.46, 1.95);
  kit.addBox(parts, 0.2, 0.2, 2.9, metal, 0.75, 3.46, 1.95);
  kit.addBox(parts, 2.3, 0.2, 0.22, metal, 0, 3.46, 3.3);
  kit.addCylinder(parts, 0.12, 0.14, 1.32, 6, metal, 0, 4.2, 3.3);

  const wheelParts = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.11, 5, 14), kit.flatMat(metal));
  rim.rotation.x = Math.PI / 2;
  wheelParts.add(rim);
  kit.addBox(wheelParts, 2.15, 0.08, 0.12, metal, 0, 0, 0, 0);
  kit.addBox(wheelParts, 2.15, 0.08, 0.12, metal, 0, 0, 0, Math.PI / 2);
  kit.addCylinder(wheelParts, 0.24, 0.24, 0.24, 8, accent, 0, 0.08, 0);

  const g = new THREE.Group();
  g.add(bakeStaticGroup(kit, parts, 'station'));
  const wheel = new THREE.Group();
  wheel.position.set(0, 4.86, 3.3);
  wheel.add(bakeStaticGroup(kit, wheelParts, 'station-bullwheel'));
  g.add(wheel);
  g.scale.setScalar(scale);
  return { group: g, wheel, attachLocal: { x: 0.55, y: 4.84, z: 4.3 } };
}

function createGondolaCabin(kit, bodyColor) {
  const parts = new THREE.Group();
  const metal = '#333b45';
  kit.addCylinder(parts, 0.06, 0.06, 1.7, 5, metal, 0, -0.85, 0);
  kit.addBox(parts, 0.86, 0.14, 0.24, metal, 0, -1.68, 0);
  kit.addBox(parts, 2.15, 1.75, 1.75, bodyColor, 0, -2.52, 0);
  kit.addBox(parts, 2.38, 0.17, 1.96, '#eef3f6', 0, -1.6, 0);
  kit.addBox(parts, 2.19, 0.32, 1.79, '#f3f5f2', 0, -3.12, 0);
  kit.addBox(parts, 1.52, 0.72, 0.06, '#2c3e52', 0, -2.32, 0.9);
  kit.addBox(parts, 1.52, 0.72, 0.06, '#2c3e52', 0, -2.32, -0.9);
  kit.addBox(parts, 0.06, 0.72, 1.12, '#2c3e52', 1.1, -2.32, 0);
  kit.addBox(parts, 0.06, 0.72, 1.12, '#2c3e52', -1.1, -2.32, 0);
  return bakeStaticGroup(kit, parts, 'gondola-cabin');
}

function attachWorld(stationPos, yaw, scale, local) {
  const off = rotXZ(local.x, local.z, yaw);
  return new THREE.Vector3(
    stationPos.x + off.x * scale,
    stationPos.y + local.y * scale,
    stationPos.z + off.z * scale,
  );
}

function buildGondola(kit) {
  const g = new THREE.Group();
  g.name = 'gondola-line';
  const low = { x: STATION_LOW.x, y: 0, z: STATION_LOW.z };
  const high = { x: CRAG.x, y: CRAG_TOP_Y, z: CRAG.z };
  const dirX = high.x - low.x;
  const dirZ = high.z - low.z;
  const span = Math.hypot(dirX, dirZ);
  const yawLow = Math.atan2(dirX, dirZ);
  const yawHigh = Math.atan2(-dirX, -dirZ);

  const lowStation = createGondolaStation(kit, { scale: 1, accent: '#c43b3f' });
  lowStation.group.position.set(low.x, low.y, low.z);
  lowStation.group.rotation.y = yawLow;
  lowStation.group.name = 'gondola-valley-station';
  g.add(lowStation.group);

  const highStation = createGondolaStation(kit, { scale: 0.82, accent: '#2f66a8' });
  highStation.group.position.set(high.x, high.y, high.z);
  highStation.group.rotation.y = yawHigh;
  highStation.group.name = 'gondola-summit-station';
  g.add(highStation.group);

  // Stone terrace under the summit station (sits on the crag plateau).
  const terrace = kit.addCylinder(g, 4.35, 4.75, 0.5, 9, '#b3aca0', high.x, CRAG_TOP_Y - 0.24, high.z);
  terrace.name = 'summit-terrace';

  // Two parallel cables with gentle span sag.
  const cableMat = new THREE.MeshLambertMaterial({ color: '#343c46' });
  const sag = 1.5;
  const cables = [];
  const cabinDefs = [
    { side: 1, color: '#c43b3f' },
    { side: -1, color: '#2f66a8' },
  ];
  for (const def of cabinDefs) {
    const local = { x: lowStation.attachLocal.x * def.side, y: lowStation.attachLocal.y, z: lowStation.attachLocal.z };
    const start = attachWorld(low, yawLow, 1, local);
    const end = attachWorld(high, yawHigh, 0.82, local);
    const control = new THREE.Vector3(
      (start.x + end.x) / 2,
      (start.y + end.y) / 2 - 2 * sag,
      (start.z + end.z) / 2,
    );
    const curve = new THREE.QuadraticBezierCurve3(start, control, end);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.085, 4, false), cableMat);
    tube.castShadow = true;
    tube.name = 'gondola-cable';
    g.add(tube);
    cables.push(curve);
  }

  // Cabins: one climbs from the valley, the other descends from the crag.
  const cabins = [];
  const cabinA = createGondolaCabin(kit, cabinDefs[0].color);
  const cabinB = createGondolaCabin(kit, cabinDefs[1].color);
  cabinA.name = 'gondola-cabin-red';
  cabinB.name = 'gondola-cabin-blue';
  g.add(cabinA, cabinB);
  cabins.push({ obj: cabinA, curve: cables[0], dir: 1, phase: 0 });
  cabins.push({ obj: cabinB, curve: cables[1], dir: -1, phase: 0 });

  // Place the cabins at their initial positions so they are never at the origin.
  for (const cab of cabins) {
    const p = cab.curve.getPoint(cab.dir === 1 ? 0 : 1);
    cab.obj.position.copy(p);
  }

  return {
    group: g,
    cabins,
    wheels: [lowStation.wheel, highStation.wheel],
    span,
  };
}

// ---------------------------------------------------------------------------
// World assembly
// ---------------------------------------------------------------------------

function buildMountainsWorld(track, kit) {
  const group = kit.group;
  const rand = kit.rand;
  const MIN_TRACK = kit.MIN_FROM_TRACK;

  // --- Landmass + alpine valley floor --------------------------------------
  const land = kit.createLandmass(track, {
    margin: 32,
    marginWaves: 5,
    topColor: '#8ea889',
    capBand: '#eef3f7',
    rockBand: '#98a1ab',
    rockDark: '#7b8590',
    cliffDrop: -4,
    capHeight: -1.3,
    cliffOut: 1.5,
    seed: 771,
  });
  group.add(land.group);
  kit.setCoast(land.coast);

  const ground = kit.createGroundPlane({
    size: 1400,
    segments: 36,
    colorA: '#c3d1dd',
    colorB: '#b2c2d3',
    y: -2.6,
    seed: 13,
  });
  group.add(ground);

  // Safety check for hand-placed scenery: must clear the track corridor.
  const cleared = [];
  function assertClear(name, x, z, footprint, margin = 3) {
    const d = kit.distToCenterline(track, x, z);
    if (d < MIN_TRACK + footprint + margin) {
      throw new Error(`${name} at (${x.toFixed(1)}, ${z.toFixed(1)}) is too close to the track (${d.toFixed(1)}m)`);
    }
    cleared.push(name);
  }

  const avoidZones = [];

  // --- Backdrop peaks on the valley floor ----------------------------------
  for (const spec of BACKDROP_PEAKS) {
    assertClear('backdrop-peak', spec.x, spec.z, peakFootprint(spec.radius), 20);
    const massif = buildMassif(kit, {
      ...spec,
      yBase: -2.6,
      shoulders: 3,
      shoulderDist: 0.46,
      shoulderRadius: 0.5,
      shoulderHeight: 0.6,
    });
    massif.name = 'backdrop-peak';
    group.add(massif);
  }

  // --- Snow-capped peaks on the landmass -----------------------------------
  for (const spec of LAND_PEAKS) {
    const foot = peakFootprint(spec.radius);
    assertClear('land-peak', spec.x, spec.z, foot, 3);
    const massif = buildMassif(kit, spec);
    group.add(massif);
    avoidZones.push({ x: spec.x, z: spec.z, r: foot + 0.5 });
  }

  // --- Gondola crag + stations + cables + cabins ---------------------------
  assertClear('gondola-crag', CRAG.x, CRAG.z, CRAG.radius, 5);
  assertClear('valley-station', STATION_LOW.x, STATION_LOW.z, 5.2, 6);
  const cragMesh = buildCrag(kit);
  group.add(cragMesh);
  avoidZones.push({ x: CRAG.x, z: CRAG.z, r: CRAG.radius + 2.5 });
  avoidZones.push({ x: STATION_LOW.x, z: STATION_LOW.z, r: 7.5 });

  const gondola = buildGondola(kit);
  group.add(gondola.group);
  // Keep tall pines off the cable line.
  for (const t of [0.08, 0.16, 0.25, 0.36, 0.5, 0.64, 0.75, 0.86, 0.93]) {
    avoidZones.push({
      x: STATION_LOW.x + (CRAG.x - STATION_LOW.x) * t,
      z: STATION_LOW.z + (CRAG.z - STATION_LOW.z) * t,
      r: 6.5,
    });
  }

  // --- Alpine tarn, dock & rowboat -----------------------------------------
  assertClear('alpine-tarn', LAKE.x, LAKE.z, LAKE.r * 1.2, 8);
  const lake = buildLake(kit, avoidZones);
  group.add(lake.group);

  // --- Alpine village -------------------------------------------------------
  assertClear('village-lodge', 45, 84.2, 7.5, 6);
  const village = buildVillage(kit, avoidZones);
  group.add(village.group);

  // --- Placement helper for scattered scenery ------------------------------
  const { placePoint } = kit.placement(land.coast, avoidZones);

  // --- Snow patches ---------------------------------------------------------
  {
    const spots = [];
    for (let i = 0; i < 46; i++) {
      const p = placePoint(MIN_TRACK + 2.4, 2.2, 1.8, 1.4, 150);
      if (p) spots.push({ x: p.x, z: p.z, r: 1.7 + rand() * 2.6 });
    }
    group.add(buildSnowPatches(kit, spots));
  }

  // --- Pine forests (instanced) --------------------------------------------
  let pineCount = 0;
  {
    const regular = [];
    for (let i = 0; i < 124; i++) {
      const p = placePoint(MIN_TRACK + 7.2, 3.0, 3.1, 1.8, 200);
      if (!p) continue;
      regular.push({ x: p.x, z: p.z, h: 5.6 + rand() * 4.2, wide: 0.86 + rand() * 0.26, rot: rand() * TAU });
    }
    group.add(buildPineForest(kit, regular, false,
      ['#ffffff', '#e9f2e7', '#dbe9e0', '#f2f6ea'], 'pines'));
    pineCount += regular.length;

    const frosted = [];
    for (let i = 0; i < 48; i++) {
      const p = placePoint(MIN_TRACK + 8.2, 2.8, 4.2, 2.2, 220);
      if (!p) continue;
      frosted.push({ x: p.x, z: p.z, h: 7.2 + rand() * 4.2, wide: 0.88 + rand() * 0.24, rot: rand() * TAU });
    }
    group.add(buildPineForest(kit, frosted, true,
      ['#ffffff', '#e6f1f4', '#f0f6f8'], 'frosted-pines'));
    pineCount += frosted.length;
  }

  // --- Alpine shrubs (instanced) -------------------------------------------
  {
    const shrubGeo = new THREE.IcosahedronGeometry(0.66, 0);
    const shrubMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
    const tones = ['#5d7f55', '#6c915f', '#517349', '#7da06c', '#648a58'];
    const spots = [];
    for (let i = 0; i < 86; i++) {
      const p = placePoint(MIN_TRACK + 2.4, 2.2, 2.0, 1.0, 160);
      if (p) spots.push(p);
    }
    const shrubs = new THREE.InstancedMesh(shrubGeo, shrubMat, spots.length);
    shrubs.name = 'alpine-shrubs';
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3();
    const v = new THREE.Vector3();
    const c = new THREE.Color();
    spots.forEach((p, i) => {
      const sc = 0.6 + rand() * 0.95;
      e.set(rand() * 0.4, rand() * TAU, rand() * 0.4);
      q.setFromEuler(e);
      s.set(sc * (0.9 + rand() * 0.5), sc * (0.72 + rand() * 0.4), sc * (0.9 + rand() * 0.5));
      v.set(p.x, sc * 0.34, p.z);
      m.compose(v, q, s);
      shrubs.setMatrixAt(i, m);
      shrubs.setColorAt(i, c.set(tones[i % tones.length]).multiplyScalar(0.92 + rand() * 0.16));
    });
    shrubs.instanceMatrix.needsUpdate = true;
    if (shrubs.instanceColor) shrubs.instanceColor.needsUpdate = true;
    shrubs.castShadow = true;
    shrubs.receiveShadow = true;
    shrubs.frustumCulled = false;
    group.add(shrubs);
  }

  // --- Wildflower patches (instanced) --------------------------------------
  {
    const flowerGeo = new THREE.IcosahedronGeometry(0.21, 0);
    const flowerMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
    const tones = ['#5b7fd8', '#f6f4ec', '#f2c14a', '#e88bb0', '#9d7fe0', '#e2624e'];
    const flowers = [];
    for (let cIdx = 0; cIdx < 52; cIdx++) {
      const p = placePoint(MIN_TRACK + 2.6, 2.6, 1.8, 1.4, 160);
      if (!p) continue;
      const tone = tones[cIdx % tones.length];
      const n = 3 + Math.floor(rand() * 4);
      for (let k = 0; k < n; k++) {
        const a = rand() * TAU;
        const rr = rand() * 1.25;
        flowers.push({ x: p.x + Math.cos(a) * rr, z: p.z + Math.sin(a) * rr, tone, s: 0.75 + rand() * 0.65 });
      }
    }
    const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, flowers.length);
    flowerMesh.name = 'wildflowers';
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3();
    const v = new THREE.Vector3();
    const c = new THREE.Color();
    flowers.forEach((f, i) => {
      e.set(rand(), rand() * TAU, rand());
      q.setFromEuler(e);
      s.set(f.s, f.s * 0.8, f.s);
      v.set(f.x, 0.16 * f.s + 0.04, f.z);
      m.compose(v, q, s);
      flowerMesh.setMatrixAt(i, m);
      flowerMesh.setColorAt(i, c.set(f.tone));
    });
    flowerMesh.instanceMatrix.needsUpdate = true;
    if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
    flowerMesh.receiveShadow = true;
    flowerMesh.frustumCulled = false;
    group.add(flowerMesh);
  }

  // --- Granite boulders -----------------------------------------------------
  {
    const rockTones = ['#8d98a5', '#7b8693', '#a1abb6', '#6e7986'];
    let count = 0;
    for (let i = 0; i < 150 && count < 30; i++) {
      const nearCoast = rand() < 0.45;
      const p = placePoint(MIN_TRACK + 3.4, nearCoast ? 1.4 : 3.2, 2.2, 1.2, 140);
      if (!p) continue;
      const r = nearCoast ? 0.5 + rand() * 0.85 : 0.55 + rand() * 1.15;
      const stretch = 0.75 + rand() * 0.5;
      const rock = kit.createRock(rand, r, rockTones[count % rockTones.length], stretch);
      rock.position.set(p.x, r * stretch * 0.32, p.z);
      group.add(rock);
      count++;
    }
    // Boulders gathered at the foot of the gondola crag.
    for (let k = 0; k < 4; k++) {
      const a = 2.3 + k * 0.85;
      const bx = CRAG.x + Math.cos(a) * (CRAG.radius + 1.0);
      const bz = CRAG.z + Math.sin(a) * (CRAG.radius + 1.0);
      if (kit.distToCenterline(track, bx, bz) < MIN_TRACK + 2.2 + 2) continue;
      const r = 0.9 + (k % 2) * 0.35;
      const rock = kit.createRock(rand, r, rockTones[k % rockTones.length], 0.9);
      rock.position.set(bx, r * 0.3, bz);
      group.add(rock);
    }
  }

  // --- Animation ------------------------------------------------------------
  function update(dt, time) {
    // Gondola cabins glide up and down alternately while the bullwheels turn.
    const trip = 0.5 - 0.5 * Math.cos(time * 0.23);
    for (const cab of gondola.cabins) {
      const u = cab.dir === 1 ? trip : 1 - trip;
      const p = cab.curve.getPoint(u);
      const tan = cab.curve.getTangent(u);
      cab.obj.position.copy(p);
      cab.obj.rotation.set(0, Math.atan2(tan.x, tan.z), Math.sin(time * 1.35 + (cab.dir === 1 ? 0 : 1.7)) * 0.035);
    }
    for (const wheel of gondola.wheels) wheel.rotation.y = time * 0.85;

    // Lake ripples expand and fade.
    for (const rp of lake.ripples) {
      const ph = (time * 0.17 + rp.phase) % 1;
      const sc = 1.1 + ph * 5.6;
      rp.mesh.scale.set(sc, 1, sc);
      rp.mat.opacity = 0.58 * (1 - ph) * Math.min(1, ph * 10);
    }
    // Ice floes drift lazily on the tarn.
    for (const fl of lake.floes) {
      fl.mesh.position.x = fl.baseX + Math.cos(time * 0.07 + fl.phase) * 1.15;
      fl.mesh.position.z = fl.baseZ + Math.sin(time * 0.09 + fl.phase * 1.3) * 0.95;
      fl.mesh.rotation.y += dt * fl.spin;
    }
    // Chimney smoke puffs rise, drift and dissolve.
    for (const pf of village.puffs) {
      const t = (time * 0.26 + pf.phase) % 1;
      const s = (0.5 + t * 1.3) * Math.pow(1 - t, 0.65);
      pf.mesh.position.set(
        pf.x + t * 3.4 * pf.drift * 0.38,
        pf.y + 0.5 + t * 8.2,
        pf.z - t * 2.2 * pf.drift * 0.38,
      );
      pf.mesh.scale.setScalar(Math.max(0.001, s));
      pf.mesh.rotation.y = t * 2.2 + pf.phase * 5;
    }
    // Flagpole flags flutter.
    village.flags[0].rotation.y = -0.15 + Math.sin(time * 2.1) * 0.34;
    village.flags[1].rotation.y = Math.PI - 0.1 + Math.sin(time * 1.8 + 1.4) * 0.3;
  }
  kit.onUpdate(update);

  // Landmark for menu/highlights: the alpine tarn at the heart of the infield.
  kit.setLandmark(LAKE.x, LAKE.z);

  return {
    group,
    coast: land.coast,
    landmarkPos: { x: LAKE.x, z: LAKE.z },
    landmarkNames: cleared,
    pineCount,
  };
}

// ---------------------------------------------------------------------------
// Track definition
// ---------------------------------------------------------------------------

export default {
  id: 'mountains',
  name: 'Alpine Ascent',
  themeLabel: 'Mountains · Alpine',
  shortLabel: 'Mountains',
  blurb: 'Charge up the long mountain climb, bite into the summit hairpin and thread snow-lined switchbacks past a glacier tarn, chalet village and gondola.',
  seed: 20261218,
  controlPoints: CONTROL_POINTS,
  palette: {
    sky: '#9fd0f0',
    fog: { color: '#c6dff0', near: 280, far: 800 },
    hemi: { sky: '#e9f5ff', ground: '#8ea0b3', intensity: 1.35 },
    sun: { color: '#fff5e4', intensity: 2.65 },
    offroadLabel: 'SNOW',
    track: {
      asphalt: '#4e596b',
      runoffA: '#eef4f8',
      runoffB: '#e2ebf2',
      edgeLine: '#fbfdff',
      cream: '#f7f4ec',
      wallPattern: [
        '#eef2f5', '#d8dfe6', '#eef2f5', '#c43b3f', '#eef2f5', '#d8dfe6', '#2f66a8',
        '#eef2f5', '#d8dfe6', '#eef2f5', '#c43b3f', '#eef2f5', '#2f66a8', '#eef2f5',
      ],
      wallInner: '#dce3e9',
      wallOuter: '#c2cbd4',
      checkerDark: '#2a3341',
      postA: '#c43b3f',
      postB: '#f6f8fa',
      finial: '#2f66a8',
      flagColors: ['#c43b3f', '#f7f9fb', '#2f66a8', '#f2c14e', '#f7f9fb'],
    },
    minimap: {
      bg: 'rgba(203, 226, 243, 0.85)',
      land: '#dbe8f1',
      shoulder: '#b6c6d5',
      road: '#4e596b',
      start: '#fff7e6',
    },
  },
  camera: { menuFocus: { x: 30, z: 46 }, menuRadius: 186, menuHeight: 128 },
  buildWorld(track, kit) {
    return buildMountainsWorld(track, kit);
  },
};
