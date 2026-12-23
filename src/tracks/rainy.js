// Rainy Village — a tight old-town circuit winding through a cozy village in
// steady rain: wet streets, puddles, glowing lamps, cottages, a clock-tower
// church, a covered market hall, a village school, a park with a bandstand and
// pond, a town hall, a bakery, a community garden and horse-drawn caravans
// rolling along the cobbled lanes.
import * as THREE from 'three';
import {
  createBuilder, vcMaterial, addLand, addWideGround, scatterSpots, addTreeScatter,
  instancedMesh, roundCanopyGeo, addPixelSign, addPerson,
  gableRoofGeo, createLocalPlacer, TAU,
} from './drop1Kit.js';

const controlPoints = [
  [139.6, -22.8], [130.9, -17.9], [122.8, -12.4], [115.7, -5.7], [109.2, 2.3], [103.4, 11.2], [98.8, 20.4], [95.3, 28.9],
  [92, 37.3], [87.7, 46.1], [81.9, 54.8], [75.3, 63.1], [68.6, 70.8], [62.6, 78.2], [57.4, 85.9], [52.6, 94.3],
  [47.4, 103.1], [40.8, 111.6], [32.5, 118.6], [22.6, 123], [11.9, 124.1], [1.2, 122.3], [-8.7, 118.3], [-17.7, 113.4],
  [-26.1, 108.7], [-34.4, 104.7], [-43.2, 101.3], [-52.6, 97.6], [-62.2, 92.9], [-70.8, 86.3], [-77.4, 77.9], [-81.4, 68.1],
  [-82.7, 57.6], [-82.5, 46.9], [-82.2, 36.3], [-84, 25.5], [-89.6, 15.7], [-98.1, 8.7], [-107.8, 4.3], [-117.9, 1.1],
  [-127.9, -2.6], [-136.9, -7.9], [-144.3, -15.3], [-149.7, -24.5], [-153, -34.8], [-154.3, -45.1], [-154.5, -54.9], [-154.5, -63.8],
  [-154.5, -72.5], [-154.1, -81.8], [-152.2, -91.9], [-147.8, -101.9], [-140.7, -110.3], [-131.5, -116], [-121, -118.7], [-110.3, -118.6],
  [-99.8, -117], [-89.8, -114.8], [-80.2, -113.3], [-70.6, -113], [-60.7, -114], [-50.4, -115.6], [-39.8, -116.9], [-29.4, -117.1],
  [-19.6, -115.7], [-10.4, -113], [-1.1, -109.6], [8.9, -106.6], [19.5, -105], [29.9, -105.3], [39.6, -107.4], [48.9, -111.2],
  [58, -116.1], [67.5, -120.8], [77.5, -124.5], [87.9, -126], [98.4, -124.7], [108.3, -120.7], [117.3, -114.9], [125.3, -108.3],
  [132.5, -101.8], [139.4, -95.9], [146.5, -90.3], [153.9, -84.1], [160.7, -76.1], [165.2, -66.1], [166.2, -54.9], [163.2, -44.2],
  [156.9, -35.2], [148.6, -28.3],
];

export default {
  id: 'rainy',
  name: 'Rainy Village',
  themeLabel: 'Drop 1 · Rainy Village',
  shortLabel: 'Rainy Village',
  collection: 'drop1',
  blurb: 'Splash through wet cobbled streets past a park, school, market, town hall and passing horse-drawn caravans.',
  seed: 20261228,
  controlPoints,
  palette: {
    sky: '#5f7183',
    fog: { color: '#8b9ba8', near: 200, far: 640 },
    hemi: { sky: '#c9d9e8', ground: '#586470', intensity: 1.05 },
    sun: { color: '#dbe6ef', intensity: 1.45 },
    offroadLabel: 'COBBLES',
    track: {
      asphalt: '#3e4a57',
      runoffA: '#7a8894',
      runoffB: '#6f7d89',
      edgeLine: '#d8e4ec',
      cream: '#e8f0f5',
      wallPattern: ['#b8c4cd', '#5f6e7a', '#d8e2e8', '#8a4f42', '#c8d3db', '#3f5568', '#d8e2e8', '#5f6e7a'],
      wallInner: '#aab7c1',
      wallOuter: '#7d8b96',
      checkerDark: '#202a34',
      postA: '#c9573f',
      postB: '#e8f0f5',
      finial: '#e8b84a',
      flagColors: ['#c9573f', '#e8f0f5', '#3f6f8f', '#e8b84a'],
    },
    minimap: {
      bg: 'rgba(178, 196, 210, 0.88)',
      land: '#7e987a',
      shoulder: '#8a98a3',
      road: '#33404c',
      start: '#e8f0f5',
    },
  },
  camera: { menuFocus: { x: -8, z: 4 }, menuRadius: 215, menuHeight: 148 },
  buildWorld(track, kit) {
    return buildRainyWorld(track, kit);
  },
};

// ---------------------------------------------------------------------------
// Layout data shared by the buildings, paths, scatter and caravans
// ---------------------------------------------------------------------------
const PARK = { x: 31, z: 64 };
const SCHOOL = { x: 52, z: -38 };
const MARKET_HALL = { x: -44, z: 42, yaw: Math.PI / 2 };
const TOWN_HALL = { x: 62, z: 21 };
const BAKERY = { x: 24, z: 16 };
const GARDEN = { x: 0, z: -64 };

// Cobbled paths connecting the village landmarks. Each entry: [points, width].
const PATH_DEFS = [
  [[[-5, 13], [-5, 26]], 3.2],
  [[[10, 48], [16, 53], [22, 57], [27, 60], [31, 62]], 3.0],
  [[[0, 8], [10, -2], [22, -12], [32, -20], [38, -25]], 2.8],
  [[[38, -25], [46, -27], [52, -29.5], [52, -32.3]], 2.8],
  [[[52, -10], [56, -2], [60, 8], [62, 13]], 3.0],
  [[[62, 30], [56, 38], [52, 46], [47, 54], [41, 58], [36, 61]], 3.0],
  [[[24, 21], [26, 30], [28, 40], [29, 50], [30, 57], [31, 61]], 2.8],
  [[[-3, -27], [-2, -38], [-1, -48], [-1, -54], [0, -57.1]], 2.8],
  [[[-39.4, 42], [-33, 42], [-30, 42]], 3.0],
];

// Closed lane loop the horse-drawn caravans travel around the village.
const CARAVAN_WP = [
  [-28, -8], [-32, -26], [-26, -42], [-10, -48], [10, -48], [28, -38], [33, -22], [35, -6],
  [39, 10], [44, 26], [46, 38], [34, 42], [20, 46], [12, 58], [8, 68], [-4, 78],
  [-24, 82], [-42, 78], [-58, 68], [-62, 54], [-62, 38], [-60, 22], [-52, 8], [-42, -2],
];

const VILLAGER_TOPS = ['#b5533f', '#3f6f8f', '#4f7d5d', '#d9a441', '#6a4a6a', '#8a4f42', '#3f7f86'];
const VILLAGER_BOTTOMS = ['#3d4650', '#4a4038', '#2f3f52', '#5a4a3d', '#3f4a3f'];
const SKINS = ['#f6d0b0', '#f1c27d', '#e0a878', '#c68863', '#9c6844'];
const HAIRS = ['#2f2118', '#4a3122', '#6b4a2f', '#c9a25f', '#1f1b1a'];
const UMBRELLAS = ['#c9573f', '#3f6f8f', '#e8b84a', '#4f7d5d', '#6a4a6a', '#3f7f86'];
const pick = (arr, r) => arr[Math.floor(r() * arr.length) % arr.length];
const localPoint = (x, z, yaw, lx, lz) => ({
  x: x + Math.cos(yaw) * lx + Math.sin(yaw) * lz,
  z: z - Math.sin(yaw) * lx + Math.cos(yaw) * lz,
});

// ---------------------------------------------------------------------------
// Small reusable props
// ---------------------------------------------------------------------------
function addBench(b, x, z, yaw, col = '#8a6a46') {
  const P = createLocalPlacer(b, x, z, yaw, 0);
  P.box(1.9, 0.14, 0.58, col, 0, 0.56, 0);
  P.box(1.9, 0.55, 0.14, col, 0, 0.95, -0.3);
  for (const lx of [-0.78, 0.78]) {
    P.box(0.16, 0.56, 0.16, '#5c4632', lx, 0.28, 0.2);
    P.box(0.16, 0.56, 0.16, '#5c4632', lx, 0.28, -0.25);
    P.box(0.16, 0.54, 0.16, '#5c4632', lx, 0.82, -0.3);
  }
}

function addVillageLamp(b, glow, x, z, h = 4.4) {
  b.cyl(0.1, 0.15, h, 6, '#2e3640', x, h / 2, z);
  b.box(0.6, 0.18, 0.6, '#2e3640', x, h + 0.05, z);
  b.cone(0.55, 0.48, 4, '#4a5560', x, h + 0.44, z, 0, Math.PI / 4, 0);
  glow.sphere(0.32, '#ffe1a0', x, h, z, 1, 1.15, 1, 6, 4);
  glow.sphere(0.56, '#ffe1a0', x, h, z, 1, 1, 1, 6, 4);
}

function addSimpleTree(b, x, z, s = 1.25, col = '#4f7d52') {
  b.cyl(0.22 * s, 0.32 * s, 2.5 * s, 6, '#4f4038', x, 1.25 * s, z);
  b.ico(1.42 * s, col, x, 3.7 * s, z, 1, 0.92, 1, x * 0.2);
  b.ico(1.15 * s, '#5d8a5e', x + 0.72 * s, 4.6 * s, z + 0.25 * s, 1, 0.92, 1, z * 0.1);
  b.ico(1.05 * s, '#447049', x - 0.65 * s, 4.35 * s, z - 0.35 * s, 1, 0.9, 1, 1.3);
  b.ico(0.95 * s, '#6d976b', x + 0.12 * s, 5.45 * s, z - 0.15 * s, 1, 0.9, 1, 2.1);
}

function addPath(builder, pts, width, colorA = '#9da09d', colorB = '#929693') {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const yaw = Math.atan2(dx, dz);
    const y = 0.028 + i * 0.0005;
    builder.box(width, 0.04, len + width * 0.55, i % 2 ? colorB : colorA, mx, y, mz, 0, yaw, 0);
  }
}

function collectPathAvoid(avoid, pts, spacing = 4, r = 3.4) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(len / spacing));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      avoid.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, r });
    }
  }
}

function buildFence(P, ax, az, bx, bz, opts = {}) {
  const { gap = null, height = 1.05, col = '#e8e0cf', post = '#d6cbb6', pickets = true } = opts;
  const dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz);
  const n = Math.max(1, Math.round(len / 2.2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const lx = ax + dx * t, lz = az + dz * t;
    if (gap && lx > gap[0] && lx < gap[1] && lz > gap[2] && lz < gap[3]) continue;
    P.box(0.2, height + 0.25, 0.2, post, lx, (height + 0.25) / 2, lz);
    P.box(0.28, 0.1, 0.28, col, lx, height + 0.3, lz);
  }
  // Rails and pickets, split around the gate gap.
  const segs = gap ? [
    [0, Math.max(0, Math.min(1, (Math.abs(dx) > Math.abs(dz) ? (gap[0] - ax) / dx : (gap[2] - az) / dz)))],
    [Math.max(0, Math.min(1, (Math.abs(dx) > Math.abs(dz) ? (gap[1] - ax) / dx : (gap[3] - az) / dz))), 1],
  ] : [[0, 1]];
  for (const [t0, t1] of segs) {
    if (t1 - t0 < 0.01) continue;
    const sx = ax + dx * t0, sz = az + dz * t0;
    const ex = ax + dx * t1, ez = az + dz * t1;
    const segLen = Math.hypot(ex - sx, ez - sz);
    const mx = (sx + ex) / 2, mz = (sz + ez) / 2;
    const yaw = Math.atan2(ex - sx, ez - sz);
    P.box(0.09, 0.1, segLen, col, mx, height * 0.82, mz, 0, yaw, 0);
    P.box(0.09, 0.1, segLen, col, mx, height * 0.38, mz, 0, yaw, 0);
    if (pickets) {
      const step = 0.72;
      const count = Math.floor(segLen / step);
      for (let k = 0; k <= count; k++) {
        const t = count ? k / count : 0.5;
        const px = sx + (ex - sx) * t, pz = sz + (ez - sz) * t;
        P.box(0.09, height * 0.78, 0.06, col, px, height * 0.48, pz, 0, yaw, 0);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// School + playground
// ---------------------------------------------------------------------------
function buildSchool(kit, body, glow) {
  const { x: sx, z: sz } = SCHOOL;
  const P = createLocalPlacer(body, sx, sz, 0, 0);
  const G = createLocalPlacer(glow, sx, sz, 0, 0);
  const w = 21, d = 10.5, H0 = 0.35, h = 7.2, roofH = 2.7;
  const STONE = '#e6dcc8', TRIM = '#c9b9a0', ROOF = '#4a5866', GLOW = '#ffd98a';

  // Main schoolhouse.
  P.box(w + 1.2, 0.5, d + 1.2, '#b9b0a0', 0, 0.25, 0);
  P.box(w, h, d, STONE, 0, H0 + h / 2, 0);
  P.box(w + 0.12, 1.05, d + 0.12, '#b9876a', 0, H0 + 0.55, 0);
  for (const sx2 of [-1, 1]) for (const sz2 of [-1, 1]) {
    P.box(0.75, h, 0.75, TRIM, sx2 * (w / 2 - 0.28), H0 + h / 2, sz2 * (d / 2 - 0.28));
  }
  P.geo(gableRoofGeo(w + 1.4, d + 1.4, roofH, false), ROOF, 0, H0 + h, 0);
  P.box(0.28, 0.2, d + 1.55, TRIM, 0, H0 + h + roofH + 0.05, 0);
  P.box(w + 1.5, 0.24, 0.28, TRIM, 0, H0 + h + 0.04, d / 2 + 0.71);
  // Gable attic window.
  P.cyl(0.68, 0.68, 0.14, 10, TRIM, 0, H0 + h + 1.18, d / 2 + 0.73, Math.PI / 2, 0, 0);
  G.cyl(0.5, 0.5, 0.17, 10, GLOW, 0, H0 + h + 1.18, d / 2 + 0.76, Math.PI / 2, 0, 0);
  P.box(0.07, 0.95, 0.07, TRIM, 0, H0 + h + 1.18, d / 2 + 0.86);
  P.box(0.95, 0.07, 0.07, TRIM, 0, H0 + h + 1.18, d / 2 + 0.86);

  // Central bell tower with clock faces.
  const tBaseY = H0 + h + roofH * 0.72;
  P.box(3.7, 3.0, 3.7, STONE, 0, tBaseY + 0.9, 0);
  P.box(4.0, 0.32, 4.0, TRIM, 0, tBaseY + 2.48, 0);
  for (const [dx, dz, ry] of [[0, 1.87, 0], [0, -1.87, Math.PI], [1.87, 0, Math.PI / 2], [-1.87, 0, -Math.PI / 2]]) {
    P.box(1.75, 1.75, 0.16, '#2f3d49', dx, tBaseY + 1.15, dz, 0, ry, 0);
    G.cyl(0.72, 0.72, 0.2, 10, '#f4f1e4', dx, tBaseY + 1.15, dz, Math.PI / 2, ry, 0);
    P.box(0.1, 0.52, 0.22, '#252f38', dx, tBaseY + 1.32, dz, 0, ry, 0);
    P.box(0.4, 0.1, 0.22, '#252f38', dx, tBaseY + 1.15, dz, 0, ry, 0);
  }
  P.cone(2.85, 2.5, 4, ROOF, 0, tBaseY + 3.8, 0, 0, Math.PI / 4, 0);
  P.cyl(0.08, 0.1, 1.1, 5, '#d9b44a', 0, tBaseY + 5.35, 0);
  G.sphere(0.2, '#ffe27a', 0, tBaseY + 5.95, 0, 1, 1, 1, 6, 4);

  // Double front door with fanlight, frame and steps.
  const doorW = 2.7, doorH = 3.25;
  P.box(doorW + 0.7, doorH + 0.45, 0.16, TRIM, 0, H0 + doorH / 2 + 0.1, d / 2 + 0.05);
  P.box(doorW, doorH, 0.2, '#5a3a2a', 0, H0 + doorH / 2, d / 2 + 0.1);
  P.box(0.1, doorH, 0.24, '#3d281d', 0, H0 + doorH / 2, d / 2 + 0.22);
  G.box(doorW * 0.62, 0.48, 0.23, GLOW, 0, H0 + doorH + 0.17, d / 2 + 0.17);
  P.box(2.4, 0.26, 0.28, '#3d281d', 0, H0 + doorH * 0.82, d / 2 + 0.24);
  P.box(5.6, 0.24, 1.0, '#b9b0a0', 0, 0.12, d / 2 + 0.72);
  P.box(4.9, 0.24, 0.9, '#c9c2b3', 0, 0.34, d / 2 + 0.48);
  P.box(4.2, 0.24, 0.8, '#d6d0c2', 0, 0.56, d / 2 + 0.26);

  // Rows of glowing classroom windows on both floors.
  const windowXs = [-9.0, -6.25, -3.5, 3.5, 6.25, 9.0];
  for (const wy of [2.55, 5.25]) {
    for (const wx of windowXs) {
      P.box(1.48, 1.98, 0.14, TRIM, wx, wy, d / 2 + 0.05);
      G.box(1.16, 1.66, 0.17, GLOW, wx, wy, d / 2 + 0.1);
      P.box(0.08, 1.66, 0.2, TRIM, wx, wy, d / 2 + 0.16);
      P.box(1.16, 0.08, 0.2, TRIM, wx, wy, d / 2 + 0.16);
      P.box(1.58, 0.16, 0.3, '#b9b0a0', wx, wy - 1.08, d / 2 + 0.1);
    }
  }
  // A few side-wall windows.
  for (const sx2 of [-1, 1]) {
    for (const wz of [-2.8, 0, 2.8]) {
      for (const wy of [2.55, 5.25]) {
        P.box(0.14, 1.86, 1.36, TRIM, sx2 * (w / 2 + 0.04), wy, wz);
        G.box(0.18, 1.56, 1.06, GLOW, sx2 * (w / 2 + 0.08), wy, wz);
        P.box(0.22, 1.56, 0.08, TRIM, sx2 * (w / 2 + 0.11), wy, wz);
      }
    }
  }
  // Sign board and glowing "SCHOOL" text.
  P.box(8.2, 1.35, 0.16, '#2e4a5a', 0, 6.55, d / 2 + 0.14);
  const sp = localPoint(sx, sz, 0, 0, d / 2 + 0.26);
  addPixelSign(glow, 'SCHOOL', {
    x: sp.x, y: 6.55, z: sp.z, yaw: 0, pixel: 0.24, color: '#ffe066',
    depth: 0.14, backing: '#2e4a5a', backingColor: '#1b2f3a', margin: 0.6,
  });

  // Flagpole by the school steps.
  const fx = -8.5, fz = 8.5;
  P.cyl(0.1, 0.14, 9.2, 6, '#d6d6d6', fx, 4.6, fz);
  P.box(0.8, 0.8, 0.8, '#b9b0a0', fx, 0.4, fz);
  P.box(2.3, 1.35, 0.08, '#c9573f', fx + 1.22, 8.25, fz);
  P.box(2.3, 0.28, 0.09, '#e8f0f5', fx + 1.22, 8.25, fz);

  // Yard fence with gates on the north/front and west sides.
  const yardX0 = -12.5, yardX1 = 12.5, yardZ0 = 8.3, yardZ1 = 26;
  // North/front fence has a gate around x = 0; west fence a gate around z = 13.
  buildFence(P, yardX0, yardZ1, -2.2, yardZ1, { col: '#e8e0cf', post: '#cfc4ae' });
  buildFence(P, 2.2, yardZ1, yardX1, yardZ1, { col: '#e8e0cf', post: '#cfc4ae' });
  buildFence(P, yardX0, yardZ0, yardX0, 10.6, { col: '#e8e0cf', post: '#cfc4ae' });
  buildFence(P, yardX0, 15.4, yardX0, yardZ1, { col: '#e8e0cf', post: '#cfc4ae' });
  buildFence(P, yardX1, yardZ0, yardX1, yardZ1, { col: '#e8e0cf', post: '#cfc4ae' });
  // Little gate posts.
  for (const [gx, gz] of [[-2.2, yardZ1], [2.2, yardZ1], [yardX0, 10.6], [yardX0, 15.4]]) {
    P.box(0.42, 1.7, 0.42, '#b9b0a0', gx, 0.85, gz);
    P.box(0.52, 0.16, 0.52, '#8a8276', gx, 1.78, gz);
  }
  // Paths through the yard: front gate to steps, and west gate to the front walk.
  P.box(3.2, 0.045, 18.2, '#a3a6a3', 0, 0.03, 17.2);
  P.box(11.2, 0.04, 2.4, '#9da09d', -6.8, 0.032, 13.0, 0, -0.2, 0);

  // Painted four-square / hopscotch court.
  P.box(7.2, 0.035, 7.2, '#b8b3a4', 6.0, 0.03, 15.6);
  for (const [lx, lz] of [[6, 13.8], [6, 17.4], [4.2, 15.6], [7.8, 15.6]]) {
    P.box(3.3, 0.04, 0.12, '#f4efe2', lx, 0.045, lz);
  }
  for (const [lx, lz, col] of [[4.2, 14.1, '#e8483f'], [7.8, 14.1, '#31a7b8'], [4.2, 17.1, '#f6c64a'], [7.8, 17.1, '#5ac18e']]) {
    P.box(1.2, 0.045, 1.2, col, lx, 0.036, lz);
  }

  // Basketball hoop at the east side of the yard.
  const hx = 9.8, hz = 15.2;
  P.cyl(0.13, 0.17, 3.6, 6, '#3d4650', hx, 1.8, hz);
  P.box(0.16, 1.15, 1.85, '#f4efe2', hx - 0.2, 3.55, hz);
  P.box(0.18, 0.55, 1.2, '#c9573f', hx - 0.21, 3.55, hz);
  P.torus(0.38, 0.055, '#e8682a', hx - 0.66, 3.2, hz, 0, 0, Math.PI / 2, 4, 10);
  P.box(0.5, 0.04, 0.58, '#e8f0f5', hx - 0.72, 3.13, hz, 0, 0, 0);
  P.box(3.4, 0.045, 2.1, '#c9c3b5', hx - 2.0, 0.038, hz);

  // Swing set in the west half of the yard.
  {
    const sxc = -7.2, szc = 20.2;
    for (const dz of [-1.9, 1.9]) {
      P.beam(sxc - 1.5, 0, szc + dz, sxc, 2.55, szc + dz, 0.13, '#6d7a86');
      P.beam(sxc + 1.5, 0, szc + dz, sxc, 2.55, szc + dz, 0.13, '#6d7a86');
    }
    P.beam(sxc - 1.5, 2.5, szc - 1.9, sxc - 1.5, 2.5, szc + 1.9, 0.14, '#8a96a1');
    P.beam(sxc + 1.5, 2.5, szc - 1.9, sxc + 1.5, 2.5, szc + 1.9, 0.14, '#8a96a1');
    for (const dz of [-1.0, 1.0]) {
      P.beam(sxc - 0.65, 2.45, szc + dz, sxc - 0.65, 0.65, szc + dz, 0.04, '#4a5560');
      P.beam(sxc + 0.65, 2.45, szc + dz, sxc + 0.65, 0.65, szc + dz, 0.04, '#4a5560');
      P.box(1.35, 0.09, 0.42, dz < 0 ? '#c9573f' : '#3f6f8f', sxc, 0.63, szc + dz);
    }
  }
  // Sandbox and slide near the south fence.
  P.box(3.7, 0.28, 3.3, '#a9794b', 7.6, 0.14, 22.6);
  P.box(3.25, 0.1, 2.85, '#e2c88e', 7.6, 0.27, 22.6);
  P.cyl(0.26, 0.3, 0.3, 8, '#f6c64a', 7.0, 0.48, 22.1);
  {
    const slx = -6.5, slz = 12.3;
    P.box(1.2, 1.4, 1.2, '#5ac18e', slx, 0.7, slz);
    P.cone(1.05, 0.85, 4, '#f28b6b', slx, 1.82, slz, 0, Math.PI / 4, 0);
    P.box(0.8, 0.12, 2.4, '#f6c64a', slx + 1.15, 0.72, slz + 0.25, 0, 0, -0.62);
  }
  // Benches for parents.
  addBench(body, sx + 8.0, sz + 12.4, Math.PI, '#8a6a46');
  addBench(body, sx - 3.6, sz + 12.4, Math.PI, '#8a6a46');

  // Parked yellow school bus along the east side of the school.
  {
    const B = createLocalPlacer(body, 66.5, -38.5, Math.PI / 2, 0);
    B.box(2.55, 2.05, 7.4, '#f2c14e', 0, 1.35, 0);
    B.box(2.45, 0.5, 7.2, '#2f3a4a', 0, 0.42, 0);
    B.box(2.35, 1.35, 0.14, '#2f3a4a', 0, 1.9, 3.72);
    B.box(2.2, 0.75, 0.16, '#8fd0e8', 0, 1.95, 3.78);
    for (const z of [-2.6, -1.4, -0.2, 1.0, 2.2]) {
      for (const sx2 of [-1, 1]) {
        B.box(0.08, 0.68, 1.0, '#8fd0e8', sx2 * 1.3, 1.88, z);
        B.box(0.1, 1.28, 0.09, '#2f3a4a', sx2 * 1.3, 1.65, z + 0.55);
      }
    }
    B.box(2.58, 0.25, 0.2, '#c9573f', 0, 1.15, -3.66);
    B.box(0.28, 0.85, 0.18, '#f4efe2', 0, 1.45, -3.74);
    B.box(0.22, 0.22, 0.2, '#c9573f', 0, 1.45, -3.86);
    for (const sx2 of [-1, 1]) {
      for (const z of [-2.35, 2.3]) {
        B.cyl(0.5, 0.5, 0.3, 10, '#242b33', sx2 * 1.1, 0.5, z, 0, 0, Math.PI / 2);
        B.cyl(0.22, 0.22, 0.32, 8, '#dfe4e8', sx2 * 1.1, 0.5, z, 0, 0, Math.PI / 2);
      }
    }
  }

  // Children and a teacher in the schoolyard.
  const kidSpots = [
    [-2.0, 20.5, 'walk', 0.6], [1.2, 22.0, 'stand', -0.5], [5.5, 16.1, 'walk', 1.2],
    [-6.9, 20.2, 'stand', 0.1], [7.6, 22.7, 'stand', 2.2], [-4.0, 13.3, 'walk', -0.8],
  ];
  kidSpots.forEach(([lx, lz, pose, yaw], i) => {
    const p = localPoint(sx, sz, 0, lx, lz);
    addPerson(body, p.x, p.z, {
      pose, yaw, scale: 0.66 + (i % 3) * 0.03, top: pick(['#c9573f', '#3f6f8f', '#e8b84a', '#4f7d5d', '#6a4a6a'], kit.rand),
      bottom: pick(VILLAGER_BOTTOMS, kit.rand), skin: pick(SKINS, kit.rand), hair: pick(HAIRS, kit.rand),
    });
  });
  {
    const p = localPoint(sx, sz, 0, -3.2, 18.4);
    addPerson(body, p.x, p.z, {
      pose: 'stand', yaw: 0.5, top: '#3f5568', bottom: '#3d4650', skin: pick(SKINS, kit.rand), hair: pick(HAIRS, kit.rand),
      umbrella: '#c9573f',
    });
  }
}

// ---------------------------------------------------------------------------
// Park with bandstand, pond, playground, flower beds and trees
// ---------------------------------------------------------------------------
function buildPark(kit, body, glow) {
  const { x: px, z: pz } = PARK;
  const P = createLocalPlacer(body, px, pz, 0, 0);
  const G = createLocalPlacer(glow, px, pz, 0, 0);

  // Bandstand / gazebo at the heart of the park.
  const gx = 1.0, gz = 0.0;
  P.cyl(4.0, 4.35, 0.55, 8, '#a9aca8', gx, 0.275, gz);
  P.cyl(3.85, 3.85, 0.12, 8, '#8f9598', gx, 0.58, gz);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + Math.PI / 8;
    P.cyl(0.14, 0.16, 3.2, 6, '#f4efe2', gx + Math.cos(a) * 3.35, 2.2, gz + Math.sin(a) * 3.35);
    P.box(0.12, 0.82, 1.75, '#e8e0cf', gx + Math.cos(a) * 3.35, 1.42, gz + Math.sin(a) * 3.35, 0, -a + Math.PI / 2, 0);
    P.box(0.16, 0.1, 1.8, '#b9a98e', gx + Math.cos(a) * 3.35, 1.88, gz + Math.sin(a) * 3.35, 0, -a + Math.PI / 2, 0);
  }
  // Opening on the north-west side facing the market path: skip a railing panel there by covering with a step.
  P.box(2.4, 0.2, 1.1, '#c2c4bf', gx - 2.6, 0.42, gz - 2.3, 0, -0.8, 0);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + Math.PI / 8;
    P.beam(gx + Math.cos(a) * 3.35, 3.72, gz + Math.sin(a) * 3.35, gx + Math.cos(a + 0.6) * 1.35, 5.7, gz + Math.sin(a + 0.6) * 1.35, 0.16, '#4f6f5d');
  }
  P.cyl(3.35, 4.35, 1.25, 8, '#4f7d5d', gx, 4.25, gz);
  P.cyl(2.8, 3.3, 0.5, 8, '#5c8c68', gx, 5.0, gz);
  P.cone(2.5, 1.45, 8, '#3f6b50', gx, 5.9, gz);
  P.cyl(0.1, 0.13, 1.0, 6, '#3f6b50', gx, 7.05, gz);
  G.sphere(0.28, '#ffe1a0', gx, 4.1, gz, 1, 1.2, 1, 6, 4);
  G.sphere(0.6, '#ffe1a0', gx, 3.35, gz, 1, 1, 1, 6, 4);
  P.beam(gx, 5.25, gz, gx, 4.0, gz, 0.05, '#2e3640');

  // Pond with stone rim, lily pads, reeds and ducks.
  const pondLx = -8.0, pondLz = 6.0;
  const pondX = px + pondLx, pondZ = pz + pondLz;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    P.box(1.35, 0.42, 0.55, k % 2 ? '#9aa0a2' : '#858c90', pondLx + Math.cos(a) * 4.55, 0.2, pondLz + Math.sin(a) * 4.55, 0, -a, 0);
  }
  for (const [lx, lz, r] of [[-10.5, 4.5, 0.38], [-9.4, 7.4, 0.3], [-6.2, 8.2, 0.34], [-11.2, 7.3, 0.26]]) {
    P.cyl(r, r, 0.04, 8, '#5b9a6b', lx, 0.09, lz);
    P.sphere(0.11, '#f7c6d3', lx + 0.12, 0.17, lz + 0.06, 1, 0.7, 1, 5, 3);
  }
  // Ducks.
  for (const [lx, lz] of [[-7.2, 5.4], [-8.8, 8.3]]) {
    P.sphere(0.26, '#f4f0e4', lx, 0.18, lz, 1.2, 0.8, 1, 6, 4);
    P.sphere(0.16, '#f4f0e4', lx + 0.25, 0.35, lz, 1, 1, 1, 5, 3);
    P.cone(0.07, 0.22, 4, '#e8a13a', lx + 0.42, 0.35, lz, 0, 0, -Math.PI / 2);
  }
  for (let k = 0; k < 8; k++) {
    const a = k * 0.8 + 0.3;
    const lx = pondLx + Math.cos(a) * 4.7, lz = pondLz + Math.sin(a) * 4.7;
    P.cyl(0.04, 0.05, 0.9 + (k % 3) * 0.25, 4, '#5d7a4f', lx, 0.55, lz);
    P.box(0.1, 0.42, 0.1, '#6a4a30', lx, 1.05 + (k % 3) * 0.2, lz);
  }

  // Playground on the south-east side of the park.
  const playLx = 8.0, playLz = 6.0;
  P.box(4.8, 0.24, 4.2, '#a9794b', playLx, 0.12, playLz);
  P.box(4.35, 0.1, 3.75, '#e2c88e', playLx, 0.25, playLz);
  // Swing set.
  {
    const scx = playLx - 0.2, scz = playLz - 0.7;
    for (const dx of [-1.25, 1.25]) {
      P.beam(scx + dx, 0, scz - 1.45, scx + dx * 0.45, 2.15, scz, 0.11, '#3f6f8f');
      P.beam(scx + dx, 0, scz + 1.45, scx + dx * 0.45, 2.15, scz, 0.11, '#3f6f8f');
    }
    P.beam(scx, 2.12, scz - 1.0, scx, 2.12, scz + 1.0, 0.13, '#3f6f8f');
    for (const dz of [-0.45, 0.45]) {
      P.beam(scx - 0.42, 2.08, scz + dz, scx - 0.42, 0.64, scz + dz, 0.035, '#4a5560');
      P.beam(scx + 0.42, 2.08, scz + dz, scx + 0.42, 0.64, scz + dz, 0.035, '#4a5560');
      P.box(1.0, 0.08, 0.32, dz < 0 ? '#e8b84a' : '#c9573f', scx, 0.6, scz + dz);
    }
  }
  // Slide.
  P.box(1.0, 1.2, 1.0, '#5ac18e', playLx + 1.1, 0.6, playLz + 1.2);
  P.cone(0.88, 0.72, 4, '#c9573f', playLx + 1.1, 1.56, playLz + 1.2, 0, Math.PI / 4, 0);
  P.box(0.75, 0.1, 2.1, '#f6c64a', playLx + 1.88, 0.64, playLz + 1.35, 0, 0, -0.58);
  P.cyl(0.25, 0.3, 0.28, 8, '#3f6f8f', playLx - 1.0, 0.42, playLz + 1.3);

  // Flower beds around the park.
  const beds = [[-4.2, 3.6, '#c9573f'], [4.6, -6.4, '#e8b84a'], [-10.2, -2.2, '#d47a9a'], [5.2, -11.2, '#3f6f8f']];
  for (let bi = 0; bi < beds.length; bi++) {
    const [bx, bz, col] = beds[bi];
    P.box(3.0, 0.22, 1.4, '#8a8276', bx, 0.11, bz);
    P.box(2.75, 0.12, 1.15, '#5d7a4f', bx, 0.25, bz);
    for (let k = 0; k < 7; k++) {
      const fxx = bx - 1.05 + (k % 4) * 0.7;
      const fzz = bz - 0.28 + Math.floor(k / 4) * 0.56;
      P.sphere(0.11, k % 2 ? col : '#fff3d1', fxx, 0.36, fzz, 1, 0.9, 1, 5, 3);
      P.box(0.05, 0.15, 0.05, '#4f7a4a', fxx, 0.28, fzz);
    }
  }

  // Benches and lamps around the paths.
  addBench(body, px - 4.2, pz - 4.6, 2.5, '#8a6a46');
  addBench(body, px + 5.1, pz - 3.6, -2.6, '#8a6a46');
  addBench(body, px + 1.8, pz + 4.6, Math.PI, '#8a6a46');
  addBench(body, px - 9.6, pz - 1.2, 1.2, '#8a6a46');
  addVillageLamp(body, glow, px - 1.6, pz - 3.2, 3.8);
  addVillageLamp(body, glow, px + 4.0, pz + 0.8, 3.8);
  addVillageLamp(body, glow, px - 5.5, pz + 3.4, 3.8);

  // Park sign at the north-west entrance.
  P.box(0.2, 3.1, 0.2, '#6b5948', -10.8, 1.55, -10.2);
  P.box(0.2, 3.1, 0.2, '#6b5948', -7.0, 1.55, -10.2);
  P.box(4.5, 1.15, 0.18, '#3f5a4a', -8.9, 2.72, -10.2);
  const sp = localPoint(px, pz, 0, -8.9, -10.08);
  addPixelSign(glow, 'PARK', {
    x: sp.x, y: 2.72, z: sp.z, yaw: 0, pixel: 0.28, color: '#ffe066',
    depth: 0.12, backing: '#3f5a4a', backingColor: '#24382e', margin: 0.65,
  });

  // Villagers enjoying the park.
  const parkPeople = [
    [-6.4, -5.8, 'walk', 0.6, '#3f6f8f', true], [3.6, -0.4, 'stand', 2.4, '#b5533f', false],
    [-8.8, 3.1, 'stand', 0.9, '#d9a441', true], [8.4, 8.2, 'sit', Math.PI, '#4f7d5d', false],
    [-3.0, -7.2, 'walk', -0.4, '#6a4a6a', true],
  ];
  for (const [lx, lz, pose, yaw, top, umb] of parkPeople) {
    const p = localPoint(px, pz, 0, lx, lz);
    addPerson(body, p.x, p.z, {
      pose, yaw, top, bottom: pick(VILLAGER_BOTTOMS, kit.rand), skin: pick(SKINS, kit.rand),
      hair: pick(HAIRS, kit.rand), umbrella: umb ? pick(UMBRELLAS, kit.rand) : null,
      y: pose === 'sit' ? 0.28 : 0,
    });
  }
  {
    const p = localPoint(px, pz, 0, 6.0, -4.6);
    addPerson(body, p.x, p.z, { pose: 'walk', scale: 0.64, yaw: 0.4, top: '#e8b84a', bottom: '#3d4650', skin: pick(SKINS, kit.rand), hair: pick(HAIRS, kit.rand) });
  }
}

// ---------------------------------------------------------------------------
// Covered market hall
// ---------------------------------------------------------------------------
function buildMarketHall(kit, body, glow) {
  const { x: mx, z: mz, yaw } = MARKET_HALL;
  const P = createLocalPlacer(body, mx, mz, yaw, 0);
  const G = createLocalPlacer(glow, mx, mz, yaw, 0);
  const w = 20, d = 9, H0 = 0.3, h = 4.3;
  const STONE = '#b8ad9a', WOOD = '#7a5a3d', ROOF = '#8a4f3f', TRIM = '#e0d5bf';
  P.box(w + 1.0, 0.4, d + 1.0, '#9aa0a2', 0, 0.2, 0);
  P.box(w, 0.24, d, '#8a9092', 0, 0.5, 0);
  // Low back and side walls.
  P.box(w, 1.45, 0.46, STONE, 0, 1.2, -d / 2 + 0.23);
  for (const sx of [-1, 1]) {
    P.box(0.46, 1.45, d, STONE, sx * (w / 2 - 0.23), 1.2, 0);
    // Gable end walls (cream with timber framing).
    P.box(0.3, h, d - 0.5, TRIM, sx * (w / 2 - 0.16), H0 + h / 2, 0);
    P.box(0.36, h, 0.24, WOOD, sx * (w / 2 - 0.12), H0 + h / 2, 0);
    P.box(0.36, 0.24, d - 0.4, WOOD, sx * (w / 2 - 0.12), H0 + h - 0.3, 0);
    P.box(0.36, 0.24, d - 0.4, WOOD, sx * (w / 2 - 0.12), H0 + 1.5, 0);
    P.geo(gableRoofGeo(d - 0.4, 0.34, 2.15, true), TRIM, sx * (w / 2 - 0.1), H0 + h, 0);
  }
  // Front arcade posts and beams.
  const postXs = [-9.2, -5.5, -1.85, 1.85, 5.5, 9.2];
  for (const lx of postXs) {
    P.box(0.44, h + 0.1, 0.44, WOOD, lx, H0 + h / 2, d / 2 - 0.4);
    P.box(0.58, 0.26, 0.58, STONE, lx, 0.62, d / 2 - 0.4);
    P.box(0.56, 0.24, 0.56, STONE, lx, H0 + h - 0.18, d / 2 - 0.4);
  }
  P.box(w + 0.3, 0.34, 0.36, WOOD, 0, H0 + h, d / 2 - 0.4);
  P.box(w + 0.3, 0.34, 0.36, WOOD, 0, H0 + h, -d / 2 + 0.35);
  for (const lx of [-9.2, 9.2]) {
    P.box(0.34, 0.3, d - 0.4, WOOD, lx, H0 + h, 0);
  }
  // Big gable roof (ridge along the width).
  const roofH = 3.0;
  P.geo(gableRoofGeo(d + 1.5, w + 1.5, roofH, true), ROOF, 0, H0 + h, 0);
  P.box(w + 1.7, 0.24, 0.4, TRIM, 0, H0 + h + roofH + 0.05, 0);
  P.box(w + 1.6, 0.2, 0.26, TRIM, 0, H0 + h + 0.02, d / 2 + 0.71);
  P.box(w + 1.6, 0.2, 0.26, TRIM, 0, H0 + h + 0.02, -d / 2 - 0.71);
  // Cupola on the ridge.
  P.box(2.6, 1.7, 2.6, TRIM, 0, H0 + h + roofH + 0.8, 0);
  P.box(3.0, 0.24, 3.0, WOOD, 0, H0 + h + roofH + 1.68, 0);
  for (const [dx, dz, ry] of [[0, 1.32, 0], [0, -1.32, Math.PI], [1.32, 0, Math.PI / 2], [-1.32, 0, -Math.PI / 2]]) {
    G.cyl(0.54, 0.54, 0.12, 10, '#f4f1e4', dx, H0 + h + roofH + 0.85, dz, Math.PI / 2, ry, 0);
    P.box(0.07, 0.38, 0.16, '#252f38', dx, H0 + h + roofH + 0.98, dz, 0, ry, 0);
  }
  P.cone(2.15, 1.75, 4, ROOF, 0, H0 + h + roofH + 2.62, 0, 0, Math.PI / 4, 0);
  P.cyl(0.07, 0.09, 0.9, 5, '#d9b44a', 0, H0 + h + roofH + 3.9, 0);

  // Market sign board across the front arcade.
  P.box(11.8, 1.28, 0.2, '#2f3e38', 0, H0 + 3.58, d / 2 + 0.04);
  const sp = localPoint(mx, mz, yaw, 0, d / 2 + 0.18);
  addPixelSign(glow, 'MARKET', {
    x: sp.x, y: H0 + 3.58, z: sp.z, yaw, pixel: 0.31, color: '#ffe066',
    depth: 0.14, backing: '#2f3e38', backingColor: '#1e2b27', margin: 0.6,
  });

  // Stall counters under the roof with striped awnings and produce.
  const stallXs = [-6.8, -2.3, 2.3, 6.8];
  const awnCols = [['#c9573f', '#f0e4cf'], ['#3f6f8f', '#f0e4cf'], ['#d9a441', '#f0e4cf'], ['#4f7d5d', '#f0e4cf']];
  const goodsCols = [['#c9573f', '#d9a441', '#5ac18e'], ['#e8b84a', '#c9573f', '#8a5a2e'], ['#6fa352', '#e8b84a', '#d47a9a'], ['#f0e4cf', '#d9a441', '#c9573f']];
  for (let si = 0; si < stallXs.length; si++) {
    const sx = stallXs[si];
    P.box(3.5, 1.08, 1.5, '#8a6a46', sx, 1.04, -1.9);
    P.box(3.75, 0.14, 1.75, '#c99a63', sx, 1.64, -1.9);
    for (const px of [-1.55, 1.55]) for (const pz of [-0.62, 0.62]) {
      P.box(0.13, 2.55, 0.13, '#6b513b', sx + px, 2.35, -1.9 + pz);
    }
    for (let k = 0; k < 5; k++) {
      P.box(0.7, 0.13, 2.1, awnCols[si][k % 2], sx - 1.45 + k * 0.725, 3.48, -1.72, 0.24, 0, 0);
    }
    for (let k = 0; k < 4; k++) {
      const cx = sx - 1.25 + k * 0.83;
      P.box(0.72, 0.26, 0.86, '#a9794b', cx, 1.85, -1.9);
      const col = goodsCols[si][k % 3];
      for (let g = 0; g < 4; g++) {
        P.sphere(0.13, g % 2 ? col : goodsCols[si][(k + 1) % 3], cx - 0.2 + (g % 2) * 0.38, 2.04, -2.08 + Math.floor(g / 2) * 0.36, 1, 1, 1, 5, 3);
      }
    }
    G.sphere(0.26, '#ffe1a0', sx, 3.02, -0.6, 1, 1.15, 1, 6, 4);
    G.sphere(0.52, '#ffe1a0', sx, 3.02, -0.6, 1, 1, 1, 6, 4);
    // Vendor behind each counter.
    const vp = localPoint(mx, mz, yaw, sx, -3.05);
    addPerson(body, vp.x, vp.z, {
      pose: 'stand', yaw: yaw, top: ['#f0e4cf', '#3f5a4a', '#e8b84a', '#c9573f'][si], bottom: pick(VILLAGER_BOTTOMS, kit.rand),
      skin: pick(SKINS, kit.rand), hair: pick(HAIRS, kit.rand),
    });
  }
  // Crates and barrels outside the hall.
  for (const [lx, lz, col] of [[9.8, 2.1, '#c9573f'], [-9.9, 2.2, '#d9a441'], [9.6, -1.8, '#5ac18e']]) {
    P.box(1.0, 0.8, 0.95, '#a9794b', lx, 0.85, lz);
    P.box(0.8, 0.18, 0.78, col, lx, 1.32, lz);
  }
  for (const [lx, lz] of [[10.2, 0.3], [-10.4, 0.2]]) {
    P.cyl(0.42, 0.38, 1.0, 8, '#8a6a46', lx, 0.65, lz);
  }
  // Shoppers with umbrellas near the hall entrance.
  for (const [lx, lz, yaw, top] of [[-4.2, 3.7, 2.7, '#b5533f'], [3.3, 3.9, -2.8, '#3f6f8f'], [6.2, 4.3, -2.5, '#d9a441']]) {
    const p = localPoint(mx, mz, yaw, lx, lz);
    addPerson(body, p.x, p.z, {
      pose: 'stand', yaw, top, bottom: pick(VILLAGER_BOTTOMS, kit.rand), skin: pick(SKINS, kit.rand),
      hair: pick(HAIRS, kit.rand), umbrella: pick(UMBRELLAS, kit.rand),
    });
  }
}

// ---------------------------------------------------------------------------
// Town hall with portico, pediment and clock cupola
// ---------------------------------------------------------------------------
function buildTownHall(kit, body, glow) {
  const { x: tx, z: tz } = TOWN_HALL;
  const P = createLocalPlacer(body, tx, tz, 0, 0);
  const G = createLocalPlacer(glow, tx, tz, 0, 0);
  const w = 16, d = 7.5, H0 = 0.45, h = 6.5, roofH = 2.65;
  const STONE = '#ded7c7', TRIM = '#b9b0a0', DARK = '#4a5866', GLOW = '#ffdf9a';

  P.box(w + 1.6, 0.62, d + 1.6, '#b3aea2', 0, 0.31, 0);
  P.box(w, h, d, STONE, 0, H0 + h / 2, 0);
  P.box(w + 0.14, 1.0, d + 0.14, '#b7ad9c', 0, H0 + 0.58, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    P.box(0.72, h, 0.72, TRIM, sx * (w / 2 - 0.26), H0 + h / 2, sz * (d / 2 - 0.26));
  }
  P.geo(gableRoofGeo(w + 1.3, d + 1.3, roofH, false), DARK, 0, H0 + h, 0);
  P.box(0.26, 0.18, d + 1.45, TRIM, 0, H0 + h + roofH + 0.05, 0);
  P.box(w + 1.4, 0.22, 0.26, TRIM, 0, H0 + h + 0.04, d / 2 + 0.66);

  // Front steps.
  P.box(11.4, 0.24, 1.05, '#c6c1b4', 0, 0.12, d / 2 + 1.25);
  P.box(10.5, 0.24, 0.95, '#cfc9bc', 0, 0.36, d / 2 + 0.95);
  P.box(9.6, 0.24, 0.85, '#d9d3c6', 0, 0.6, d / 2 + 0.65);
  P.box(10.2, 0.3, 1.0, '#d6d0c2', 0, 0.78, d / 2 + 0.12);

  // Portico columns, entablature and pediment.
  const colXs = [-4.5, -1.5, 1.5, 4.5];
  for (const cx of colXs) {
    P.box(0.95, 0.2, 0.95, TRIM, cx, 0.9, d / 2 + 0.85);
    P.cyl(0.34, 0.4, 3.95, 10, '#ece6da', cx, 2.98, d / 2 + 0.85);
    P.box(0.92, 0.22, 0.92, TRIM, cx, 5.02, d / 2 + 0.85);
    for (let k = 0; k < 3; k++) P.box(0.84, 0.08, 0.84, TRIM, cx, 1.12 + k * 0.09, d / 2 + 0.85);
  }
  P.box(11.4, 0.86, 2.0, '#e6e0d3', 0, 5.55, d / 2 + 0.45);
  P.geo(gableRoofGeo(11.9, 1.0, 1.65, false), '#e6e0d3', 0, 6.0, d / 2 + 0.82);
  P.box(11.9, 0.2, 0.25, TRIM, 0, 6.01, d / 2 + 1.36);

  // Double door with fanlight.
  P.box(3.35, 3.9, 0.16, TRIM, 0, H0 + 1.92, d / 2 + 0.06);
  P.box(2.55, 3.35, 0.22, '#3f5a3f', 0, H0 + 1.68, d / 2 + 0.1);
  P.box(0.1, 3.35, 0.26, '#2f4430', 0, H0 + 1.68, d / 2 + 0.22);
  G.box(1.55, 0.55, 0.22, GLOW, 0, H0 + 3.54, d / 2 + 0.18);
  P.box(0.16, 0.5, 0.28, '#d9b44a', -0.35, H0 + 1.8, d / 2 + 0.25);

  // Tall windows on the front and sides.
  for (const wx of [-6.0, 6.0]) {
    for (const wy of [2.25, 4.95]) {
      P.box(1.45, 2.15, 0.14, TRIM, wx, wy, d / 2 + 0.05);
      G.box(1.14, 1.84, 0.17, GLOW, wx, wy, d / 2 + 0.1);
      P.box(0.08, 1.84, 0.2, TRIM, wx, wy, d / 2 + 0.16);
      P.box(1.14, 0.08, 0.2, TRIM, wx, wy, d / 2 + 0.16);
      P.box(1.72, 0.14, 0.3, '#b3aea2', wx, wy - 1.16, d / 2 + 0.1);
    }
  }
  for (const sx of [-1, 1]) {
    for (const wz of [-1.7, 1.2]) {
      for (const wy of [2.25, 4.95]) {
        P.box(0.14, 2.05, 1.35, TRIM, sx * (w / 2 + 0.04), wy, wz);
        G.box(0.18, 1.74, 1.04, GLOW, sx * (w / 2 + 0.08), wy, wz);
        P.box(0.22, 1.74, 0.08, TRIM, sx * (w / 2 + 0.11), wy, wz);
      }
    }
  }

  // Clock cupola above the gable ridge.
  const cy = H0 + h + roofH;
  P.box(2.7, 2.25, 2.7, STONE, 0, cy + 0.85, 0);
  P.box(3.0, 0.24, 3.0, TRIM, 0, cy + 2.02, 0);
  for (const [dx, dz, ry] of [[0, 1.38, 0], [0, -1.38, Math.PI], [1.38, 0, Math.PI / 2], [-1.38, 0, -Math.PI / 2]]) {
    P.box(1.3, 1.3, 0.14, '#2f3d49', dx, cy + 0.85, dz, 0, ry, 0);
    G.cyl(0.52, 0.52, 0.18, 10, '#f4f1e4', dx, cy + 0.85, dz, Math.PI / 2, ry, 0);
    P.box(0.07, 0.38, 0.2, '#252f38', dx, cy + 0.97, dz, 0, ry, 0);
    P.box(0.3, 0.07, 0.2, '#252f38', dx, cy + 0.85, dz, 0, ry, 0);
  }
  P.cone(2.25, 2.0, 4, DARK, 0, cy + 3.1, 0, 0, Math.PI / 4, 0);
  P.cyl(0.07, 0.09, 1.0, 5, '#d9b44a', 0, cy + 4.55, 0);

  // Sign board on the front gable.
  P.box(8.9, 1.45, 0.18, '#263d4c', 0, 8.05, d / 2 + 0.78);
  const sp = localPoint(tx, tz, 0, 0, d / 2 + 0.9);
  addPixelSign(glow, 'TOWN HALL', {
    x: sp.x, y: 8.05, z: sp.z, yaw: 0, pixel: 0.21, color: '#ffe066',
    depth: 0.14, backing: '#263d4c', backingColor: '#182a36', margin: 0.55,
  });

  // Notice board, planters, benches and flagpole on the plaza.
  {
    const nb = createLocalPlacer(body, tx - 8.4, tz + 6.5, 0.35, 0);
    nb.box(0.16, 2.3, 0.16, '#6b5948', -1.15, 1.15, 0);
    nb.box(0.16, 2.3, 0.16, '#6b5948', 1.15, 1.15, 0);
    nb.box(2.7, 1.35, 0.16, '#5c4632', 0, 1.85, 0);
    nb.box(2.35, 1.05, 0.18, '#c9b99a', 0, 1.85, 0.05);
    for (let i = 0; i < 5; i++) nb.box(0.36, 0.32, 0.06, ['#f4efe2', '#f6c64a', '#e8a0a0', '#9fc8dd', '#bfe0b0'][i], -0.72 + (i % 3) * 0.7, 2.1 - Math.floor(i / 3) * 0.42, 0.1, 0, 0.15 * (i - 2), 0);
  }
  for (const [lx, lz] of [[-6.7, 5.6], [6.7, 5.6]]) {
    P.cyl(0.55, 0.45, 0.6, 8, '#9a8f7e', lx, 0.3, lz);
    P.sphere(0.48, '#4f7d52', lx, 0.85, lz, 1, 0.85, 1, 6, 4);
    P.sphere(0.15, '#c9573f', lx - 0.18, 1.08, lz + 0.15, 1, 1, 1, 5, 3);
    P.sphere(0.15, '#e8b84a', lx + 0.2, 1.05, lz - 0.1, 1, 1, 1, 5, 3);
  }
  addBench(body, tx - 10.0, tz + 5.6, Math.PI / 2 + 0.2, '#8a6a46');
  addBench(body, tx + 3.8, tz + 7.6, Math.PI, '#8a6a46');
  P.cyl(0.1, 0.14, 9.5, 6, '#d6d6d6', 8.6, 4.75, 7.2);
  P.box(0.8, 0.8, 0.8, '#b3aea2', 8.6, 0.4, 7.2);
  P.box(2.4, 1.4, 0.08, '#3f6f8f', 9.8, 8.5, 7.2);
  P.box(2.4, 0.28, 0.09, '#e8f0f5', 9.8, 8.5, 7.2);
  // Visitors on the steps.
  for (const [lx, lz, yaw, top, umb] of [[-2.4, 6.7, 2.6, '#b5533f', true], [2.5, 6.8, -2.8, '#3f6f8f', false], [0.6, 4.4, 0.1, '#4f7d5d', true]]) {
    const p = localPoint(tx, tz, 0, lx, lz);
    addPerson(body, p.x, p.z, {
      pose: 'stand', yaw, top, bottom: pick(VILLAGER_BOTTOMS, kit.rand), skin: pick(SKINS, kit.rand),
      hair: pick(HAIRS, kit.rand), umbrella: umb ? pick(UMBRELLAS, kit.rand) : null,
    });
  }
}

// ---------------------------------------------------------------------------
// Bakery / cafe
// ---------------------------------------------------------------------------
function buildBakery(kit, body, glow) {
  const { x: bx, z: bz } = BAKERY;
  const P = createLocalPlacer(body, bx, bz, 0, 0);
  const G = createLocalPlacer(glow, bx, bz, 0, 0);
  const w = 11, d = 8, H0 = 0.3, h = 5.25, roofH = 2.2;
  const WALL = '#e8d7bd', TRIM = '#b8a58c', ROOF = '#8a4f3f', BEAM = '#5c4232', GLOW = '#ffdf9a';
  P.box(w + 0.6, 0.32, d + 0.6, '#a9a196', 0, 0.16, 0);
  P.box(w, h, d, WALL, 0, H0 + h / 2, 0);
  P.box(w + 0.14, 0.95, d + 0.14, '#b9876a', 0, H0 + 0.5, 0);
  // Half-timbered upper floor.
  for (const sx of [-1, 1]) {
    P.box(0.22, h * 0.95, 0.22, BEAM, sx * (w / 2 - 0.02), H0 + h / 2, d / 2 - 0.02);
    P.box(0.22, h * 0.95, 0.22, BEAM, sx * (w / 2 - 0.02), H0 + h / 2, -d / 2 + 0.02);
  }
  P.box(w + 0.08, 0.22, 0.2, BEAM, 0, H0 + h * 0.55, d / 2 + 0.04);
  P.box(w + 0.08, 0.2, 0.2, BEAM, 0, H0 + 0.98, d / 2 + 0.04);
  for (const lx of [-3.2, 0.2, 3.5]) {
    P.box(0.16, h * 0.42, 0.18, BEAM, lx, H0 + 3.75, d / 2 + 0.05);
  }
  P.geo(gableRoofGeo(w + 0.95, d + 1.0, roofH, false), ROOF, 0, H0 + h, 0);
  P.box(0.24, 0.16, d + 1.15, TRIM, 0, H0 + h + roofH + 0.04, 0);
  P.box(w + 1.0, 0.2, 0.24, TRIM, 0, H0 + h + 0.03, d / 2 + 0.5);
  // Chimney.
  P.box(1.0, 2.2, 1.0, TRIM, w * 0.28, H0 + h + roofH * 0.7, -d * 0.16);
  P.box(1.2, 0.24, 1.2, ROOF, w * 0.28, H0 + h + roofH * 0.7 + 1.2, -d * 0.16);
  // Attic round window.
  P.cyl(0.42, 0.42, 0.1, 8, TRIM, 0, H0 + h + roofH * 0.48, d / 2 + 0.53, Math.PI / 2, 0, 0);
  G.cyl(0.28, 0.28, 0.13, 8, GLOW, 0, H0 + h + roofH * 0.48, d / 2 + 0.56, Math.PI / 2, 0, 0);
  // Shopfront door and big display window.
  const dx = -w * 0.28;
  P.box(1.75, 2.85, 0.13, TRIM, dx, H0 + 1.42, d / 2 + 0.04);
  P.box(1.35, 2.5, 0.17, '#5c4232', dx, H0 + 1.25, d / 2 + 0.09);
  G.box(0.76, 0.8, 0.06, GLOW, dx, H0 + 1.88, d / 2 + 0.19);
  const winW = 4.1, winH = 1.95, winX = w * 0.14, winY = H0 + 1.86;
  P.box(winW + 0.34, winH + 0.34, 0.12, TRIM, winX, winY, d / 2 + 0.04);
  G.box(winW, winH, 0.16, GLOW, winX, winY, d / 2 + 0.09);
  P.box(0.09, winH, 0.07, TRIM, winX - winW / 4, winY, d / 2 + 0.18);
  P.box(0.09, winH, 0.07, TRIM, winX + winW / 4, winY, d / 2 + 0.18);
  P.box(winW, 0.09, 0.07, TRIM, winX, winY, d / 2 + 0.18);
  // Upper window with shutters and flower box.
  for (const wx of [-2.6, 2.6]) {
    P.box(1.55, 1.75, 0.13, TRIM, wx, H0 + 3.95, d / 2 + 0.05);
    G.box(1.2, 1.42, 0.16, GLOW, wx, H0 + 3.95, d / 2 + 0.1);
    P.box(1.2, 0.08, 0.2, TRIM, wx, H0 + 3.95, d / 2 + 0.17);
    for (const sx of [-1, 1]) {
      P.box(0.42, 1.62, 0.08, '#4f7d5d', wx + sx * 1.04, H0 + 3.95, d / 2 + 0.13);
    }
    P.box(1.75, 0.28, 0.36, '#8a6a46', wx, H0 + 2.95, d / 2 + 0.24);
    for (let k = 0; k < 4; k++) P.sphere(0.12, ['#c9573f', '#e8b84a', '#f0e4cf', '#d47a9a'][k], wx - 0.55 + k * 0.37, H0 + 3.14, d / 2 + 0.3, 1, 0.9, 1, 5, 3);
  }
  // Striped awning over the shopfront.
  for (let i = 0; i < 6; i++) {
    P.box(1.68, 0.13, 1.65, i % 2 ? '#f0e4cf' : '#c9573f', -4.25 + i * 1.7, H0 + 3.18, d / 2 + 0.8, 0.3, 0, 0);
    P.box(1.68, 0.28, 0.09, i % 2 ? '#f0e4cf' : '#c9573f', -4.25 + i * 1.7, H0 + 2.86, d / 2 + 1.55, 0, 0, 0);
  }
  // Sign board.
  P.box(7.4, 1.16, 0.16, '#5c3a30', 0, 4.45, d / 2 + 0.13);
  const sp = localPoint(bx, bz, 0, 0, d / 2 + 0.24);
  addPixelSign(glow, 'BAKERY', {
    x: sp.x, y: 4.45, z: sp.z, yaw: 0, pixel: 0.24, color: '#ffe066',
    depth: 0.14, backing: '#5c3a30', backingColor: '#38221c', margin: 0.6,
  });
  // Sidewalk cafe tables with umbrellas.
  for (const [tx, tz, uc] of [[bx - 4.6, bz + 8.0, '#c9573f'], [bx + 4.4, bz + 8.2, '#3f6f8f']]) {
    P.cyl(0.1, 0.14, 1.0, 6, '#3d4650', tx - bx, 0.5, tz - bz);
    P.cyl(1.05, 1.05, 0.12, 10, '#e8e0cf', tx - bx, 1.02, tz - bz);
    P.cyl(0.05, 0.06, 2.1, 5, '#3d4650', tx - bx, 1.65, tz - bz);
    const uc1 = new THREE.Color(uc);
    P.cone(1.45, 0.58, 8, uc, tx - bx, 2.85, tz - bz);
    P.cone(1.0, 0.28, 8, '#f0e4cf', tx - bx, 3.1, tz - bz);
    for (const [cx, cz] of [[-1.25, 0], [1.25, 0]]) {
      const px = tx - bx + cx, pz = tz - bz + cz + 0.45;
      P.box(0.62, 0.1, 0.62, '#8a6a46', px, 0.52, pz);
      P.box(0.62, 0.56, 0.1, '#8a6a46', px, 0.86, pz + 0.3);
      for (const lx of [-0.22, 0.22]) for (const lz of [-0.22, 0.22]) P.box(0.07, 0.5, 0.07, '#5c4632', px + lx, 0.25, pz + lz);
    }
  }
  // A-frame chalkboard by the door.
  P.box(0.1, 1.25, 0.1, '#6b5948', dx + 1.55, 0.62, d / 2 + 1.2, 0.18, 0, 0.2);
  P.box(0.82, 1.25, 0.1, '#3f4a45', dx + 1.55, 0.78, d / 2 + 1.2, 0.18, 0, 0.2);
  P.box(0.62, 0.08, 0.04, '#f0e4cf', dx + 1.55, 1.05, d / 2 + 1.28, 0.18, 0, 0.2);
  P.box(0.46, 0.08, 0.04, '#f0e4cf', dx + 1.55, 0.85, d / 2 + 1.24, 0.18, 0, 0.2);
  // Baker outside with a tray, and two customers at a cafe table.
  {
    const p = localPoint(bx, bz, 0, dx + 2.5, d / 2 + 2.2);
    addPerson(body, p.x, p.z, {
      pose: 'stand', yaw: 2.2, top: '#f0e4cf', bottom: '#5c4632', skin: pick(SKINS, kit.rand),
      hair: pick(HAIRS, kit.rand), hat: '#f0e4cf',
    });
  }
  {
    const p = localPoint(bx, bz, 0, -4.6 + 1.25, 8.0 + 0.45);
    addPerson(body, p.x, p.z - 0.35, { pose: 'sit', yaw: Math.PI, top: '#4f7d5d', bottom: '#3d4650', skin: pick(SKINS, kit.rand), hair: pick(HAIRS, kit.rand), y: 0.18 });
    const p2 = localPoint(bx, bz, 0, -4.6 - 1.25, 8.0 + 0.45);
    addPerson(body, p2.x, p2.z - 0.35, { pose: 'sit', yaw: Math.PI, top: '#d9a441', bottom: '#3d4650', skin: pick(SKINS, kit.rand), hair: pick(HAIRS, kit.rand), y: 0.18, umbrella: null });
  }
}

// ---------------------------------------------------------------------------
// Community garden and greenhouse
// ---------------------------------------------------------------------------
function buildGarden(kit, body, glow) {
  const { x: gx, z: gz } = GARDEN;
  const P = createLocalPlacer(body, gx, gz, 0, 0);
  // Fenced plot with its gate on the south side, where the church path arrives.
  buildFence(P, -8, 7, -1.4, 7, { col: '#c9b99a', post: '#a9794b', height: 1.0 });
  buildFence(P, 1.4, 7, 8, 7, { col: '#c9b99a', post: '#a9794b', height: 1.0 });
  buildFence(P, -8, -7, 8, -7, { col: '#c9b99a', post: '#a9794b', height: 1.0 });
  buildFence(P, -8, -7, -8, 7, { col: '#c9b99a', post: '#a9794b', height: 1.0 });
  buildFence(P, 8, -7, 8, 7, { col: '#c9b99a', post: '#a9794b', height: 1.0 });
  for (const [px2, pz2] of [[-1.4, 7], [1.4, 7]]) {
    P.box(0.35, 1.9, 0.35, '#8a6a46', px2, 0.95, pz2);
    P.box(0.46, 0.14, 0.46, '#6b5948', px2, 1.96, pz2);
  }
  // Greenhouse on the west half.
  {
    const hx = -3.0, hz = 0.2, w = 6.0, d = 4.0;
    P.box(w + 0.4, 0.32, d + 0.4, '#8a8276', hx, 0.16, hz);
    P.box(w, 2.3, d, '#bfe4ee', hx, 1.43, hz);
    P.geo(gableRoofGeo(w + 0.25, d + 0.25, 1.45, false), '#a9d8e6', hx, 2.58, hz);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      P.box(0.13, 2.35, 0.13, '#f4efe2', hx + sx * (w / 2 - 0.03), 1.44, hz + sz * (d / 2 - 0.03));
      P.beam(hx + sx * w / 2, 2.6, hz + sz * (d / 2 + 0.12), hx, 4.02, hz + sz * (d / 2 + 0.12), 0.1, '#f4efe2');
    }
    for (const wz of [-1.0, 0.4, 1.4]) {
      P.box(0.1, 2.3, 0.1, '#f4efe2', hx - w / 2, 1.44, hz + wz);
      P.box(0.1, 2.3, 0.1, '#f4efe2', hx + w / 2, 1.44, hz + wz);
    }
    P.box(w + 0.15, 0.1, 0.1, '#f4efe2', hx, 2.56, hz + d / 2);
    P.box(w + 0.15, 0.1, 0.1, '#f4efe2', hx, 2.56, hz - d / 2);
    P.box(0.9, 1.85, 0.1, '#5c4632', hx + 0.5, 1.2, hz + d / 2 + 0.03);
    P.box(0.75, 1.6, 0.12, '#bfe4ee', hx + 0.5, 1.25, hz + d / 2 + 0.05);
    P.box(0.75, 0.8, 0.04, '#f4efe2', hx + 0.5, 1.72, hz + d / 2 + 0.12);
    // Shelves with seedlings visible through the glass.
    for (const wz of [-1.1, 0.2, 1.2]) {
      P.box(4.4, 0.12, 0.5, '#7a5a3d', hx, 0.95, hz + wz);
      for (let k = 0; k < 5; k++) P.sphere(0.18, k % 2 ? '#5d8a5e' : '#6fa352', hx - 1.6 + k * 0.8, 1.15, hz + wz, 1, 0.85, 1, 5, 3);
    }
  }
  // Raised vegetable beds on the east half.
  const bedYs = [-3.8, -1.2, 1.4, 4.0];
  for (let i = 0; i < bedYs.length; i++) {
    const bz2 = bedYs[i];
    P.box(4.6, 0.38, 1.5, '#a9794b', 4.2, 0.19, bz2);
    P.box(4.2, 0.16, 1.15, '#5a4330', 4.2, 0.4, bz2);
    for (let k = 0; k < 5; k++) {
      const cx = 2.45 + k * 0.88;
      if (i % 2 === 0) {
        P.sphere(0.24, k % 2 ? '#5d8a5e' : '#6fa352', cx, 0.64, bz2, 1, 0.85, 1, 5, 3);
      } else {
        P.box(0.08, 1.05, 0.08, '#c99a63', cx, 1.0, bz2);
        P.sphere(0.18, '#4f8a52', cx, 1.28, bz2, 1, 1.2, 1, 5, 3);
        P.cone(0.12, 0.36, 5, '#e08a3a', cx, 0.48, bz2 + 0.25, Math.PI, 0, 0);
      }
    }
  }
  // Water barrel, wheelbarrow and a friendly scarecrow.
  P.cyl(0.5, 0.46, 1.05, 9, '#7a5a3d', 6.8, 0.53, -5.3);
  P.cyl(0.54, 0.54, 0.1, 9, '#4a5560', 6.8, 1.08, -5.3);
  P.cyl(0.13, 0.13, 1.1, 5, '#3d4650', -6.6, 0.55, 5.6);
  for (const sx of [-1, 1]) {
    P.beam(-6.6, 1.05, 5.6, -6.6 + sx * 0.45, 0.12, 5.6, 0.07, '#3d4650');
  }
  P.box(1.05, 0.1, 0.62, '#5c4632', -6.15, 0.9, 5.6);
  {
    const sx = 6.3, sz = 5.8;
    P.cyl(0.08, 0.1, 2.9, 5, '#7a5a3d', sx, 1.45, sz);
    P.beam(sx - 1.0, 2.15, sz, sx + 1.0, 2.15, sz, 0.1, '#7a5a3d');
    P.box(1.35, 1.15, 0.22, '#c9573f', sx, 1.75, sz);
    P.box(1.05, 0.16, 0.24, '#e8b84a', sx, 2.28, sz);
    P.box(0.75, 0.12, 0.24, '#3f6f8f', sx, 1.3, sz);
    P.sphere(0.36, '#e2c88e', sx, 2.95, sz, 1, 1, 1, 6, 4);
    P.cone(0.5, 0.42, 7, '#c99a63', sx, 3.3, sz);
    P.box(0.07, 0.07, 0.07, '#252f38', sx - 0.12, 3.0, sz + 0.34);
    P.box(0.07, 0.07, 0.07, '#252f38', sx + 0.12, 3.0, sz + 0.34);
  }
  // Garden sign beside the gate, facing the arriving path.
  P.box(0.16, 3.1, 0.16, '#6b5948', -2.6, 1.55, 7.4);
  P.box(0.16, 3.1, 0.16, '#6b5948', 2.6, 1.55, 7.4);
  P.box(5.9, 1.35, 0.18, '#3f5a3d', 0, 2.72, 7.5);
  addPixelSign(glow, 'GARDEN', {
    x: gx, y: 2.72, z: gz + 7.62, yaw: 0, pixel: 0.22, color: '#ffe066',
    depth: 0.12, backing: '#3f5a3d', backingColor: '#24382e', margin: 0.6,
  });
  // Gardener and a visitor under an umbrella.
  {
    const p = localPoint(gx, gz, 0, 2.1, 2.2);
    addPerson(body, p.x, p.z, { pose: 'walk', yaw: 0.8, top: '#e8b84a', bottom: '#3f5a6e', skin: pick(SKINS, kit.rand), hair: pick(HAIRS, kit.rand), hat: '#d9b56a' });
    const p2 = localPoint(gx, gz, 0, 0.4, -4.8);
    addPerson(body, p2.x, p2.z, { pose: 'stand', yaw: 2.8, top: '#6a4a6a', bottom: pick(VILLAGER_BOTTOMS, kit.rand), skin: pick(SKINS, kit.rand), hair: pick(HAIRS, kit.rand), umbrella: '#3f6f8f' });
  }
}

// ---------------------------------------------------------------------------
// Horse-drawn covered caravans
// ---------------------------------------------------------------------------
function makeCaravan(kit, spec) {
  const { body: bodyCol, cover, accent, horse, trim } = spec;
  const b = createBuilder(kit);
  // Wagon chassis, body and tailgate.
  b.box(2.2, 0.22, 4.3, trim, 0, 1.02, -0.35);
  b.box(2.35, 0.95, 3.85, bodyCol, 0, 1.58, -0.4);
  b.box(2.5, 0.16, 4.0, trim, 0, 2.08, -0.4);
  b.box(2.25, 0.86, 0.16, trim, 0, 1.56, -2.3);
  b.box(2.25, 0.82, 0.16, trim, 0, 1.52, 1.5);
  b.box(1.65, 0.82, 0.12, bodyCol, 0, 1.55, 1.59);
  for (const sx of [-1, 1]) for (const sz of [-2.05, 1.32]) {
    b.box(0.16, 1.08, 0.16, accent, sx * 1.06, 1.6, sz);
  }
  // Driver bench.
  b.box(1.45, 0.15, 0.55, trim, -0.28, 1.9, 1.62);
  b.box(1.45, 0.52, 0.12, trim, -0.28, 2.1, 1.86);
  // Rounded canvas cover and its hoops.
  b.cyl(1.12, 1.12, 3.25, 8, cover, 0, 2.42, -0.42, Math.PI / 2, 0, 0);
  for (const cz of [-1.65, -0.42, 0.82]) {
    b.cyl(1.155, 1.155, 0.14, 8, '#d6cab0', 0, 2.42, cz, Math.PI / 2, 0, 0);
  }
  b.box(0.88, 1.1, 0.08, '#6e5238', 0, 2.0, -2.07);
  // Rear lantern and steps.
  b.box(0.16, 0.28, 0.16, '#2f3a4a', 0.99, 2.15, -2.18);
  b.box(1.2, 0.12, 0.55, trim, 0, 0.9, -2.52);
  // Four spoked wheels.
  for (const sx of [-1, 1]) for (const wz of [-1.5, 0.95]) {
    const wx = sx * 1.23;
    b.torus(0.62, 0.09, '#5c4230', wx, 0.66, wz, 0, Math.PI / 2, 0, 4, 12);
    b.box(0.1, 1.08, 0.1, '#7a5a3d', wx, 0.66, wz);
    b.box(0.1, 0.1, 1.08, '#7a5a3d', wx, 0.66, wz);
    b.cyl(0.16, 0.16, 0.24, 8, '#3d2f24', wx, 0.66, wz, 0, 0, Math.PI / 2);
  }
  // Hitch pole and traces.
  b.beam(0, 1.06, 1.6, 0, 1.2, 3.05, 0.14, '#7a5a3d');
  b.beam(-0.72, 1.08, 1.58, 0, 1.18, 2.95, 0.09, '#7a5a3d');
  b.beam(0.72, 1.08, 1.58, 0, 1.18, 2.95, 0.09, '#7a5a3d');
  // Horse: body, saddle/blanket, legs, hooves, neck, head, ears, mane and tail.
  const HZ = 4.25;
  b.box(0.96, 0.95, 2.02, horse, 0, 1.56, HZ);
  b.box(1.02, 0.52, 0.86, accent, 0, 1.76, HZ - 0.28);
  b.box(0.82, 0.16, 0.58, '#3b2a20', 0, 2.08, HZ - 0.28);
  b.box(0.9, 0.5, 1.7, '#4f3a2c', 0, 1.2, HZ - 0.05);
  for (const sx of [-1, 1]) for (const dz of [-0.7, 0.72]) {
    b.box(0.18, 1.08, 0.22, horse, sx * 0.3, 0.56, HZ + dz);
    b.box(0.21, 0.16, 0.26, '#2f2620', sx * 0.3, 0.09, HZ + dz + 0.02);
    b.box(0.2, 0.1, 0.23, accent, sx * 0.3, 1.12, HZ + dz);
  }
  b.beam(0, 1.95, HZ + 0.82, 0, 2.56, HZ + 1.42, 0.6, horse, 0.66);
  b.beam(0, 2.26, HZ + 0.8, 0, 2.86, HZ + 1.36, 0.17, '#3b2a20', 0.24);
  b.box(0.48, 0.5, 0.92, horse, 0, 2.58, HZ + 1.77);
  b.box(0.38, 0.36, 0.34, '#4f3a2c', 0, 2.47, HZ + 2.24);
  for (const sx of [-1, 1]) {
    b.cone(0.11, 0.32, 4, horse, sx * 0.17, 2.95, HZ + 1.6);
    b.box(0.06, 0.08, 0.05, '#1f1b1a', sx * 0.24, 2.66, HZ + 2.02);
  }
  b.box(0.52, 0.12, 0.56, accent, 0, 2.6, HZ + 1.82);
  b.beam(0, 1.95, HZ - 1.0, 0, 1.18, HZ - 1.38, 0.17, '#3b2a20', 0.22);
  // Seated driver.
  addPerson(b, -0.32, 1.28, {
    y: 1.58, pose: 'sit', scale: 0.88, yaw: 0, top: accent, bottom: '#3d4650',
    skin: '#e0a878', hair: '#3b2a20', hat: spec.driverHat || '#3f4a52',
  });
  addPerson(b, 0.38, 1.28, {
    y: 1.58, pose: 'sit', scale: 0.82, yaw: 0, top: '#4f6f7d', bottom: '#3d4650',
    skin: '#f1c27d', hair: '#6b4a2f', umbrella: spec.passengerUmbrella || null,
  });
  const mesh = b.mesh(`caravan-${spec.id}`, vcMaterial(), true, true);
  // Warm hanging lanterns (unlit basic material so they glow in the rain).
  const lb = createBuilder(kit);
  for (const sx of [-1, 1]) {
    lb.box(0.17, 0.3, 0.17, '#ffdf8a', sx * 1.02, 2.18, 1.62);
  }
  lb.box(0.16, 0.26, 0.16, '#ffdf8a', 0.99, 2.12, -2.24);
  const lanterns = lb.mesh(`caravan-lanterns-${spec.id}`, new THREE.MeshBasicMaterial({ vertexColors: true }), false, false);
  mesh.add(lanterns);
  return mesh;
}

function buildCaravans(kit, group, curve) {
  const specs = [
    { id: 'red', ph: 0.04, speed: 2.65, body: '#b5533f', cover: '#efe7d2', accent: '#f6c64a', horse: '#6b4a36', trim: '#7a5a3d' },
    { id: 'blue', ph: 0.37, speed: 2.35, body: '#3f6f8f', cover: '#e6dcc8', accent: '#e8b84a', horse: '#8a6a4a', trim: '#6e5238', passengerUmbrella: '#c9573f' },
    { id: 'green', ph: 0.70, speed: 2.85, body: '#4f7d5d', cover: '#f0e4cf', accent: '#e8483f', horse: '#5c4030', trim: '#7a5a3d' },
  ];
  const len = curve.getLength();
  const list = [];
  for (const spec of specs) {
    const mesh = makeCaravan(kit, spec);
    group.add(mesh);
    list.push({ mesh, ...spec });
  }
  kit.onUpdate((dt, time) => {
    for (const c of list) {
      const t = ((c.ph + (time * c.speed) / len) % 1 + 1) % 1;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      c.mesh.position.set(p.x, 0.06 + Math.sin(time * 7.5 + c.ph * 31) * 0.025, p.z);
      c.mesh.rotation.y = Math.atan2(tan.x, tan.z);
      c.mesh.rotation.z = Math.sin(time * 5.2 + c.ph * 17) * 0.012;
    }
  });
  return list;
}

// ---------------------------------------------------------------------------
// World builder
// ---------------------------------------------------------------------------
function buildRainyWorld(track, kit) {
  const T = kit.THREE;
  const group = kit.group;
  const rand = kit.rand;
  const MIN = kit.MIN_FROM_TRACK;
  const body = createBuilder(kit);
  const glow = createBuilder(kit);

  addLand(kit, group, track, {
    margin: 32, marginWaves: 4.6, topColor: '#6f916b', capBand: '#92988a',
    rockBand: '#6b6f70', rockDark: '#585d60', cliffDrop: -7, capHeight: -1.4, seed: 526,
  });
  addWideGround(kit, group, { colorA: '#5f7d5d', colorB: '#547252', y: -2.5, seed: 63 });
  const coast = kit.coast;

  // Paths and the caravan lane are laid out before scatter so houses and trees stay clear.
  const pathAvoid = [];
  for (const [pts, width] of PATH_DEFS) collectPathAvoid(pathAvoid, pts, 4, Math.max(3.2, width * 0.9));
  const caravansCurve = new THREE.CatmullRomCurve3(
    CARAVAN_WP.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal',
  );
  caravansCurve.arcLengthDivisions = 600;
  const laneSamples = [];
  for (let i = 0; i < 140; i++) {
    const p = caravansCurve.getPointAt(i / 140);
    laneSamples.push({ x: p.x, z: p.z });
  }
  const laneAvoid = laneSamples.filter((_, i) => i % 2 === 0).map((p) => ({ x: p.x, z: p.z, r: 4.3 }));
  const landmarkAvoid = [
    { x: -5, z: -6, r: 32 }, // church
    { x: -10, z: 42, r: 24 }, // market square
    { x: MARKET_HALL.x, z: MARKET_HALL.z, r: 19 },
    { x: PARK.x, z: PARK.z, r: 20 },
    { x: SCHOOL.x + 1, z: SCHOOL.z + 10, r: 24 },
    { x: TOWN_HALL.x, z: TOWN_HALL.z, r: 18 },
    { x: BAKERY.x, z: BAKERY.z, r: 14 },
    { x: GARDEN.x, z: GARDEN.z, r: 12 },
  ];
  const scatterAvoid = [...landmarkAvoid, ...pathAvoid, ...laneAvoid];

  // Cobbled squares, lawns and forecourts.
  for (const [x, z, r, color, seed] of [
    [-5, -8, 36, '#8f979c', 701],
    [-10, 42, 23, '#8f979c', 702],
    [62, 21, 17, '#92999c', 703],
    [52, -28, 20, '#9a9c96', 704],
    [-44, 42, 17, '#8f979c', 705],
    [31, 64, 16, '#7da777', 706],
    [24, 18, 11, '#969b9d', 707],
    [0, -64, 10, '#8b9580', 708],
  ]) {
    group.add(kit.createSandPatch(x, z, r, color, seed));
  }

  // --- Big village church with tall clock spire (landmark) -------------------
  {
    const CH = { x: -5, z: -12 };
    const ch = createBuilder(kit);
    const CX = 0, CZ = 0;
    const STONE = '#cfd2d0', STONE_D = '#aeb3b2', ROOF = '#4a5866', ROOF_D = '#3a4652', WARM = '#ffd98a';
    ch.box(11, 7.8, 21, STONE, CX, 3.9, CZ);
    const roofShape = new T.Shape();
    roofShape.moveTo(-6.4, 0); roofShape.lineTo(6.4, 0); roofShape.lineTo(0, 5.0); roofShape.closePath();
    const roofGeo = new T.ExtrudeGeometry(roofShape, { depth: 22, bevelEnabled: false });
    roofGeo.translate(0, 0, -11);
    const bld = createBuilder(kit);
    bld.box(11, 7.8, 21, STONE, 0, 3.9, 0);
    for (const z of [-8, -3, 2, 7]) {
      for (const sx of [-1, 1]) {
        bld.box(1.2, 6.4, 1.6, STONE_D, sx * 5.9, 3.2, z);
        bld.cone(0.9, 1.6, 4, STONE_D, sx * 5.9, 7.1, z, 0, Math.PI / 4, 0);
      }
    }
    const TZ = 14.5;
    bld.box(8.2, 21, 8.2, STONE, CX, 10.5, TZ);
    bld.box(8.9, 0.6, 8.9, STONE_D, CX, 14.8, TZ);
    bld.box(8.7, 0.7, 8.7, STONE_D, CX, 21.2, TZ);
    bld.box(9.4, 0.7, 9.4, STONE_D, CX, 21.8, TZ);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      bld.box(1.0, 21, 1.0, STONE_D, CX + sx * 4.1, 10.5, TZ + sz * 4.1);
      bld.cone(0.7, 2.2, 4, ROOF_D, CX + sx * 4.1, 23.2, TZ + sz * 4.1, 0, Math.PI / 4, 0);
    }
    bld.cone(6.4, 13.5, 4, ROOF_D, CX, 28.6, TZ, 0, Math.PI / 4, 0);
    bld.cyl(0.13, 0.18, 3.4, 5, '#d9b44a', CX, 36.2, TZ);
    bld.box(2.0, 0.18, 0.18, '#d9b44a', CX, 37.1, TZ);
    bld.box(0.18, 0.18, 2.0, '#d9b44a', CX, 37.1, TZ);
    glow.sphere(0.34, '#ffe27a', CX, 37.9, TZ, 1, 1, 1, 6, 4);
    for (const [dx, dz, ry] of [[0, 4.16, 0], [0, -4.16, Math.PI], [4.16, 0, Math.PI / 2], [-4.16, 0, -Math.PI / 2]]) {
      bld.box(2.9, 2.9, 0.22, '#3c4652', CX + dx, 19.5, TZ + dz, 0, ry, 0);
      bld.box(2.3, 2.3, 0.26, '#f4f1e4', CX + dx, 19.5, TZ + dz, 0, ry, 0);
      bld.box(0.16, 1.2, 0.3, '#252f38', CX + dx, 19.9, TZ + dz + (dz >= 0 ? 0.05 : -0.05), 0, ry, 0);
      bld.box(0.95, 0.16, 0.3, '#252f38', CX + dx + 0.35, 19.5, TZ + dz + (dz >= 0 ? 0.05 : -0.05), 0, ry, 0);
    }
    for (let k = 0; k < 5; k++) {
      for (const sx of [-5.55, 5.55]) {
        bld.box(0.2, 3.8, 1.6, '#39424c', sx, 4.8, -7.5 + k * 3.9);
        bld.box(0.25, 3.1, 1.2, WARM, sx, 4.8, -7.5 + k * 3.9);
      }
    }
    bld.box(2.8, 4.6, 0.25, '#4a3324', CX, 2.4, TZ + 4.12);
    bld.box(2.2, 3.9, 0.3, '#855a36', CX, 2.3, TZ + 4.14);
    bld.cyl(1.45, 1.45, 0.2, 12, '#f4f1e4', CX, 11.4, TZ + 4.12, Math.PI / 2, 0, 0);
    glow.cyl(1.05, 1.05, 0.26, 12, '#ffdf9a', CX, 11.4, TZ + 4.16, Math.PI / 2, 0, 0);
    const church = bld.mesh('village-church', vcMaterial(), true, true);
    church.position.set(CH.x, 0, CH.z);
    church.scale.setScalar(1.32);
    group.add(church);
    const roofMesh = new T.Mesh(roofGeo, new T.MeshLambertMaterial({ color: ROOF, flatShading: true }));
    roofMesh.position.set(0, 7.8, 0);
    const roofGroup = new T.Group();
    roofGroup.add(roofMesh);
    roofGroup.position.copy(church.position);
    roofGroup.scale.copy(church.scale);
    group.add(roofGroup);
    group.add(kit.createSandPatch(CH.x, CH.z, 28, '#969b9e', 700));
  }

  // --- Packed, bigger cottages and shops around the circuit ------------------
  const houseSpots = scatterSpots(kit, coast, 46, {
    minTrack: MIN + 9.5, minCoast: 3.2, clearance: 9.8,
    avoid: scatterAvoid, minAvoid: 1.2, tries: 560,
  });
  const wallCols = ['#efe7d8', '#e6d7bd', '#d9dcd8', '#f0dfc4', '#cfd8dd', '#e8cfb5', '#e9e2d4'];
  const roofCols = ['#7a4a3d', '#55606c', '#4c5a66', '#8a533f', '#606a73', '#6f4a44'];
  const awnCols = [['#c9573f', '#f0e4cf'], ['#3f6f8f', '#f0e4cf'], ['#4f7d5d', '#f0e4cf'], ['#d9a441', '#f0e4cf']];
  for (let i = 0; i < houseSpots.length; i++) {
    const p = houseSpots[i];
    const w = 6.4 + rand() * 3.0, d = 5.0 + rand() * 1.8, h = 3.3 + rand() * 1.5;
    const house = kit.createGableBuilding({
      width: w, height: h, depth: d,
      wall: wallCols[i % wallCols.length], roof: roofCols[i % roofCols.length],
      trim: '#a89c8c', door: ['#3f6f8f', '#8a4f42', '#4f6a4a', '#6a4a6a'][i % 4],
      windows: 2, roofHeight: 1.9 + rand() * 0.8, chimney: true,
    });
    const near = track.nearest(p.x, p.z);
    const faceYaw = Math.atan2(near.cx - p.x, near.cz - p.z);
    const rot = faceYaw + (rand() - 0.5) * 0.18;
    house.position.set(p.x, 0, p.z);
    house.rotation.y = rot;
    group.add(house);
    group.add(kit.createSandPatch(p.x, p.z, 6.6, '#90989c', 720 + i));
    // Half-timber accents, door lantern and flower box on the facade.
    const HP = createLocalPlacer(body, p.x, p.z, rot, 0);
    const fz = d / 2 + 0.08;
    HP.box(0.16, h * 0.85, 0.16, '#4a3a2c', -w * 0.36, h * 0.52, fz);
    HP.box(0.16, h * 0.85, 0.16, '#4a3a2c', w * 0.36, h * 0.52, fz);
    HP.box(w * 0.76, 0.16, 0.16, '#4a3a2c', 0, h * 0.9, fz);
    if (i % 3 === 0) {
      // Small striped awning over the front window.
      for (let k = 0; k < 4; k++) {
        HP.box(w * 0.26, 0.1, 1.15, awnCols[i % 4][k % 2], w * 0.22 - w * 0.36 + k * w * 0.22 * 0.5, 0.3 + h * 0.55, fz + 0.48, 0.34, 0, 0);
      }
    } else {
      HP.box(1.25, 0.24, 0.34, '#8a6a46', w * 0.18, 0.3 + h * 0.38, fz + 0.22);
      for (let k = 0; k < 3; k++) HP.sphere(0.11, ['#c9573f', '#e8b84a', '#f0e4cf'][(i + k) % 3], w * 0.18 - 0.38 + k * 0.38, 0.3 + h * 0.38 + 0.18, fz + 0.28, 1, 0.9, 1, 5, 3);
    }
    const lx = p.x + Math.sin(rot) * (d / 2 + 1.8), lz = p.z + Math.cos(rot) * (d / 2 + 1.8);
    body.box(0.16, 2.3, 0.16, '#3d4650', lx, 1.15, lz);
    glow.sphere(0.36, '#ffe4a3', lx, 2.45, lz, 1, 1.1, 1, 6, 4);
  }

  // --- Bigger market square: fountain, stalls, lanterns ----------------------
  {
    const sq = createBuilder(kit);
    const WX = -10, WZ = 42;
    sq.cyl(5.6, 6.0, 0.85, 14, '#9aa0a2', WX, 0.42, WZ);
    sq.cyl(5.0, 5.0, 0.22, 14, '#3f6a7a', WX, 0.9, WZ);
    sq.cyl(1.5, 1.9, 2.4, 10, '#a9afb0', WX, 1.9, WZ);
    sq.cyl(2.7, 2.4, 0.34, 12, '#b8bec0', WX, 3.2, WZ);
    sq.cyl(2.3, 2.3, 0.2, 12, '#5f95a8', WX, 3.38, WZ);
    sq.cyl(0.45, 0.62, 1.7, 8, '#a9afb0', WX, 4.3, WZ);
    sq.cone(0.7, 1.1, 8, '#7d8588', WX, 5.6, WZ);
    for (const [sx, sz, col] of [[-15, -10, '#b5533f'], [0, -14, '#3f6f8f'], [15, -10, '#d9a441'], [15, 12, '#4f7d5d'], [-15, 12, '#b5533f']]) {
      const x = WX + sx, z = WZ + sz;
      sq.box(5.2, 1.25, 2.4, '#7a5a3d', x, 0.65, z);
      for (const px of [-2.4, 2.4]) for (const pz of [-1.0, 1.0]) sq.box(0.2, 3.4, 0.2, '#6a513b', x + px, 1.7, z + pz);
      for (let k = 0; k < 5; k++) sq.box(1.08, 0.18, 3.4, k % 2 ? '#efe4cf' : col, x - 2.2 + k * 1.1, 3.62, z, 0.26, 0, 0);
      for (const px of [-1.6, 0, 1.6]) {
        sq.box(0.5, 0.44, 2.2, ['#c9583a', '#e0a33a', '#7fae8a'][Math.round(px + 1.6) / 1.6 | 0], x + px, 1.5, z);
      }
      glow.box(0.34, 0.46, 0.34, '#ffdf9a', x, 3.15, z);
      glow.sphere(0.55, '#ffdf9a', x, 3.4, z, 1, 1, 1, 6, 4);
      // Produce crates in front of every stall.
      for (let k = 0; k < 3; k++) {
        const cx = x - 1.6 + k * 1.6, cz = z + 1.65;
        sq.box(1.2, 0.32, 0.62, '#a9794b', cx, 0.22, cz);
        for (let g = 0; g < 3; g++) {
          sq.sphere(0.16, ['#c9573f', '#e8b84a', '#5ac18e', '#d47a9a'][(k + g) % 4], cx - 0.36 + g * 0.36, 0.46, cz, 1, 0.85, 1, 5, 3);
        }
      }
    }
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU + 0.2;
      const lx = WX + Math.cos(a) * 17.5, lz = WZ + Math.sin(a) * 16;
      sq.box(0.6, 2.2, 0.6, '#8a9092', lx, 1.1, lz);
      sq.box(1.1, 0.26, 1.1, '#6f777a', lx, 2.35, lz);
      glow.box(0.7, 0.58, 0.7, '#ffe4a3', lx, 2.75, lz);
      sq.cone(0.95, 0.56, 4, '#6f777a', lx, 3.32, lz, 0, Math.PI / 4, 0);
    }
    group.add(sq.mesh('village-square', vcMaterial(), true, true));
  }

  // --- Market hall, park, school, town hall, bakery and community garden ----
  buildMarketHall(kit, body, glow);
  buildPark(kit, body, glow);
  buildSchool(kit, body, glow);
  buildTownHall(kit, body, glow);
  buildBakery(kit, body, glow);
  buildGarden(kit, body, glow);

  // --- Village paths and the cobbled caravan lane ----------------------------
  for (let pi = 0; pi < PATH_DEFS.length; pi++) {
    const [pts, width] = PATH_DEFS[pi];
    addPath(body, pts, width, pi % 2 ? '#9a9d9a' : '#a2a4a0', pi % 2 ? '#929693' : '#989b98');
  }
  // Park pond water surfaces.
  {
    const pondX = PARK.x - 8.0, pondZ = PARK.z + 6.0;
    for (const [r, col, seed] of [[4.35, '#4a7888', 731], [3.5, '#5b90a0', 732], [2.2, '#6da5b3', 733]]) {
      const patch = kit.createSandPatch(pondX, pondZ, r, col, seed);
      patch.position.y = 0.06 + r * 0.0002;
      group.add(patch);
    }
  }
  // Cobbled lane ribbon.
  {
    const laneCols = ['#91989b', '#8a9295', '#989ea0'];
    for (let i = 0; i < laneSamples.length; i++) {
      const a = laneSamples[i], b = laneSamples[(i + 1) % laneSamples.length];
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      const yaw = Math.atan2(dx, dz);
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      const y = 0.024 + (i % 3) * 0.0004;
      body.box(4.4, 0.035, len + 0.35, laneCols[i % 3], mx, y, mz, 0, yaw, 0);
      for (const side of [-1, 1]) {
        const nx = Math.cos(yaw), nz = -Math.sin(yaw);
        body.box(0.26, 0.075, len + 0.4, '#9da3a2', mx + nx * side * 2.28, y + 0.015, mz + nz * side * 2.28, 0, yaw, 0);
      }
    }
  }

  // Market square villagers with umbrellas.
  {
    const sqPeople = [
      [-18, 38, 'stand', 0.8, '#3f6f8f'], [-6, 34.5, 'walk', 0.1, '#b5533f'], [3.0, 40.5, 'stand', -0.5, '#d9a441'],
      [-19.5, 51, 'walk', 1.7, '#4f7d5d'], [-4.0, 52.8, 'stand', 2.9, '#6a4a6a'], [8.2, 49, 'walk', -1.4, '#3f7f86'],
      [-13.5, 58.5, 'stand', -2.4, '#8a4f42'], [-2, 62, 'walk', 0.4, '#3f6f8f'],
    ];
    for (const [x, z, pose, yaw, top] of sqPeople) {
      addPerson(body, x, z, {
        pose, yaw, top, bottom: pick(VILLAGER_BOTTOMS, rand), skin: pick(SKINS, rand), hair: pick(HAIRS, rand),
        umbrella: rand() < 0.75 ? pick(UMBRELLAS, rand) : null,
      });
    }
  }
  // Walkers on the village paths.
  {
    const pathPeople = [
      [-5, 19, 'walk', Math.PI, '#6a4a6a', true], [-5, 23.5, 'stand', 0, '#3f6f8f', true],
      [14, -5.5, 'walk', 2.2, '#b5533f', true], [27, -17, 'walk', 2.2, '#4f7d5d', false],
      [58, 4.5, 'walk', 0.4, '#d9a441', true], [48, 51.5, 'walk', 2.5, '#3f7f86', true],
      [28.5, 47, 'walk', 0.1, '#8a4f42', false], [-1.5, -43, 'walk', 3.1, '#3f6f8f', true],
    ];
    for (const [x, z, pose, yaw, top, umb] of pathPeople) {
      addPerson(body, x, z, {
        pose, yaw, top, bottom: pick(VILLAGER_BOTTOMS, rand), skin: pick(SKINS, rand), hair: pick(HAIRS, rand),
        umbrella: umb ? pick(UMBRELLAS, rand) : null,
      });
    }
  }

  // --- Street lamps along the track (follow elevation) -----------------------
  for (let s = 0; s < track.length; s += 30) {
    for (const side of [-1, 1]) {
      const p = track.poseAt(s + (side > 0 ? 15 : 0), side * (kit.WALL_OFFSET + 1.8));
      if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 1.2) continue;
      const y = p.y ?? 0;
      body.cyl(0.1, 0.14, 5.0, 6, '#2e3640', p.x, y + 2.5, p.z);
      body.box(0.65, 0.24, 0.65, '#2e3640', p.x, y + 5.05, p.z);
      glow.sphere(0.4, '#ffe1a0', p.x, y + 4.85, p.z, 1, 1.15, 1, 6, 4);
      glow.sphere(0.78, '#ffe1a0', p.x, y + 4.85, p.z, 1, 1, 1, 6, 4);
    }
  }
  // Wooden fences along the lanes.
  for (const [s0, len, side] of [[50, 28, 1], [280, 26, -1], [520, 30, 1], [760, 26, -1]]) {
    for (let q = 0; q < len; q += 2.4) {
      const p = track.poseAt(s0 + q, side * (kit.WALL_OFFSET + 2.2));
      if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 1.7) continue;
      const y = p.y ?? 0;
      body.box(0.16, 1.0, 0.16, '#57473a', p.x, y + 0.5, p.z);
      const p2 = track.poseAt(s0 + q + 2.4, side * (kit.WALL_OFFSET + 2.2));
      if (q + 2.4 < len && kit.distToCenterline(track, p2.x, p2.z) > kit.WALL_OFFSET + 1.7) {
        body.beam(p.x, y + 0.72, p.z, p2.x, (p2.y ?? 0) + 0.72, p2.z, 0.1, '#6b5948');
      }
    }
  }
  // Lamps along the new paths.
  for (const [x, z] of [[-3.4, 22], [12, 50.5], [25, -14.5], [55, -4], [50, 44], [27, 36], [-1.8, -44], [7, 60.5], [46, 56]]) {
    addVillageLamp(body, glow, x, z, 4.0);
  }
  // Extra village trees placed explicitly around the landmarks.
  for (const [x, z, s, col] of [
    [35, -46.5, 1.2, '#4f7d52'], [68, -25, 1.05, '#5d8a5e'], [8, -66, 1.0, '#447049'], [-9, -61, 1.05, '#6d976b'],
    [17, 64, 1.15, '#447049'], [43, 64, 1.05, '#4f7d52'], [18, 67.5, 1.0, '#5d8a5e'], [33, 77.5, 1.1, '#4f7d52'],
    [50, 36, 0.95, '#447049'], [74, 14, 1.0, '#5d8a5e'],
  ]) {
    addSimpleTree(body, x, z, s, col);
  }
  group.add(body.mesh('village-props', vcMaterial(), true, true));
  group.add(glow.mesh('village-glow', new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.94 }), false, false));

  // --- Trees ----------------------------------------------------------------
  const treeSpots = scatterSpots(kit, coast, 88, {
    minTrack: MIN + 7, minCoast: 3.5, clearance: 4.8, tries: 260,
    avoid: scatterAvoid, minAvoid: 1.1,
  });
  addTreeScatter(kit, group, treeSpots, {
    canopyGeos: [roundCanopyGeo()],
    colors: ['#4f7d52', '#5d8a5e', '#447049', '#6d976b'],
    name: 'rainy-trees', treeScale: [0.9, 1.4], baseScale: 2.65,
    trunkMat: new T.MeshLambertMaterial({ color: '#4f4038', flatShading: true }),
  });

  // --- Horse-drawn caravans rolling through the village ----------------------
  buildCaravans(kit, group, caravansCurve);

  // --- Puddles on the road (follow elevation) + ripple rings -----------------
  const puddleGeo = new THREE.CircleGeometry(1, 12);
  puddleGeo.rotateX(-Math.PI / 2);
  const puddles = [];
  for (let i = 0; i < 95; i++) {
    const s = rand() * track.length;
    const lat = (rand() * 2 - 1) * (kit.WALL_OFFSET - 1.5);
    const p = track.poseAt(s, lat);
    const sc = 1.1 + rand() * 2.4;
    puddles.push({
      x: p.x, y: (p.y ?? 0) + 0.075, z: p.z, ry: rand() * TAU,
      sx: sc, sy: 1, sz: sc * (0.5 + rand() * 0.5),
      color: ['#a9c2d4', '#95b1c5', '#bfd3e1', '#8daabe'][i % 4],
    });
  }
  group.add(instancedMesh(puddleGeo, puddles, new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.62, flatShading: true, depthWrite: false }), { name: 'puddles', cast: false }));

  // A few puddles on the cobbled paths and lane too.
  const pathPuddles = [];
  for (let i = 0; i < 26; i++) {
    const p = laneSamples[Math.floor((i / 26) * laneSamples.length)];
    const a = rand() * TAU, r = rand() * 1.4;
    pathPuddles.push({
      x: p.x + Math.cos(a) * r, y: 0.065, z: p.z + Math.sin(a) * r, ry: rand() * TAU,
      sx: 0.8 + rand() * 1.3, sy: 1, sz: 0.5 + rand() * 0.7,
      color: ['#a9c2d4', '#95b1c5', '#bfd3e1'][i % 3],
    });
  }
  group.add(instancedMesh(puddleGeo, pathPuddles, new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, flatShading: true, depthWrite: false }), { name: 'lane-puddles', cast: false }));

  // --- Heavy rain streaks ----------------------------------------------------
  const rainCount = 1300;
  const rainPos = new Float32Array(rainCount * 2 * 3);
  const rainData = [];
  for (let i = 0; i < rainCount; i++) {
    const x = (rand() - 0.5) * 480;
    const z = (rand() - 0.5) * 480;
    const y = rand() * 80;
    const len = 2.6 + rand() * 3.0;
    rainData.push({ x, z, y, len, speed: 38 + rand() * 22 });
    const o = i * 6;
    rainPos[o] = x; rainPos[o + 1] = y; rainPos[o + 2] = z;
    rainPos[o + 3] = x + 0.5; rainPos[o + 4] = y + len; rainPos[o + 5] = z + 0.16;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#dcebf7', transparent: true, opacity: 0.62 }));
  rain.name = 'rain';
  rain.frustumCulled = false;
  group.add(rain);

  const ripples = [];
  for (let i = 0; i < 22; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 12),
      new THREE.MeshBasicMaterial({ color: '#d7ebf8', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    const p = track.poseAt(rand() * track.length, (rand() * 2 - 1) * 8);
    ring.position.set(p.x, (p.y ?? 0) + 0.085, p.z);
    ring.userData = { phase: rand() * 3 };
    group.add(ring);
    ripples.push(ring);
  }
  kit.onUpdate((dt, time) => {
    const attr = rainGeo.attributes.position;
    for (let i = 0; i < rainCount; i++) {
      const d = rainData[i];
      d.y -= d.speed * dt;
      d.x += 4.0 * dt;
      if (d.y < -1) {
        d.y = 74 + rand() * 8;
        d.x = (rand() - 0.5) * 480;
        d.z = (rand() - 0.5) * 480;
      }
      const o = i * 6;
      attr.array[o] = d.x; attr.array[o + 1] = d.y; attr.array[o + 2] = d.z;
      attr.array[o + 3] = d.x + 0.5; attr.array[o + 4] = d.y + d.len; attr.array[o + 5] = d.z + 0.16;
    }
    attr.needsUpdate = true;
    for (const ring of ripples) {
      const t = ((time * 0.95 + ring.userData.phase) % 1);
      ring.scale.setScalar(0.55 + t * 2.9);
      ring.material.opacity = 0.6 * (1 - t);
    }
  });

  // Distant mist banks around the landmass.
  const mist = createBuilder(kit);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    mist.ico(28 + rand() * 12, '#c9d8e2', Math.cos(a) * 220, 18 + rand() * 9, Math.sin(a) * 220, 1.6, 0.36, 1.4, rand() * 3);
  }
  const mistMesh = mist.mesh('mist', new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.32 }), false, false);
  group.add(mistMesh);
  kit.onUpdate((dt, time) => { mistMesh.rotation.y = time * 0.007; });

  return { coast };
}
