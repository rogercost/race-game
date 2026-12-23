// Neon Fork — a cyberpunk megacity street circuit whose opening straight splits
// into two mirrored neon arches around a central holo-tower. Both forks are the
// same length, so either route takes the same time before rejoining.
import * as THREE from 'three';
import {
  createBuilder, vcMaterial, addLand, addWideGround, scatterSpots, instancedMesh, addPixelSign, TAU,
} from './drop1Kit.js';

const controlPoints = [
  [-117.7, -85], [-105.7, -85], [-93.7, -85], [-81.7, -85], [-69.7, -85], [-57.7, -85], [-45.7, -85], [-33.7, -85],
  [-32, -85], [-19.6, -88.2], [-7.2, -96.7], [5.2, -107.3], [17.6, -115.8], [30, -119], [42.4, -115.8], [54.8, -107.3],
  [67.2, -96.7], [79.6, -88.2], [92, -85], [98.2, -85], [110.2, -85], [122.2, -84.7], [133.1, -79.9], [140.3, -70.5],
  [142.3, -58.8], [142.3, -46.8], [142.3, -34.8], [142.3, -22.8], [139.2, -11.4], [136.8, 0.2], [140.6, 11.4], [142.6, 23.2],
  [146.3, 34.5], [144.8, 46.3], [142.3, 57.9], [142.3, 69.9], [142.3, 81.9], [142.3, 93.9], [139.9, 105.5], [132.2, 114.5],
  [121.2, 118.8], [109.2, 119], [97.2, 119], [85.2, 119], [73.2, 119], [61.2, 119], [49.2, 119], [37.3, 118],
  [27.4, 111.6], [22.2, 100.9], [21.8, 88.9], [21.8, 77], [21.8, 65], [21.7, 53], [17.5, 41.9], [8.1, 34.6],
  [-3.6, 33.3], [-14.4, 38.2], [-21, 48], [-22.2, 59.9], [-22.2, 71.9], [-22.2, 83.9], [-22.2, 95.9], [-24.8, 107.4],
  [-33.1, 116], [-44.5, 119], [-56.5, 119], [-68.5, 119], [-80.5, 119], [-92.5, 119], [-104.5, 119], [-116.5, 119],
  [-128.2, 116.9], [-137.3, 109.4], [-141.5, 98.3], [-141.7, 86.3], [-141.7, 74.3], [-141.7, 62.4], [-142.3, 50.4], [-146.3, 39.1],
  [-144.8, 27.4], [-141.7, 16], [-138.6, 4.5], [-138.1, -7.3], [-141.6, -18.7], [-141.7, -30.7], [-141.7, -42.7], [-141.7, -54.7],
  [-141, -66.6], [-135.4, -77.1], [-125.5, -83.7],
];

export default {
  id: 'cyberpunk',
  name: 'Neon Fork',
  themeLabel: 'Drop 1 · Cyberpunk',
  shortLabel: 'Neon Fork',
  collection: 'drop1',
  blurb: 'Split down two equal-length neon arches around a holo-tower in a rain-slick future city.',
  seed: 20261223,
  controlPoints,
  fork: { a: [-32, -85], b: [92, -85] },
  palette: {
    sky: '#0b0a1f',
    fog: { color: '#15102e', near: 250, far: 760 },
    hemi: { sky: '#9a8cff', ground: '#261d3f', intensity: 1.18 },
    sun: { color: '#9fe7ff', intensity: 1.9 },
    offroadLabel: 'NEON CURB',
    track: {
      asphalt: '#23263a',
      runoffA: '#343150',
      runoffB: '#2d2b47',
      edgeLine: '#62f7ff',
      cream: '#f3f6ff',
      wallPattern: ['#ff3ea5', '#1de4ff', '#ff3ea5', '#7c4dff', '#1de4ff', '#ffd23e', '#1de4ff', '#ff3ea5', '#7c4dff', '#1de4ff'],
      wallInner: '#3a3560',
      wallOuter: '#211d38',
      checkerDark: '#101120',
      postA: '#ff3ea5',
      postB: '#1de4ff',
      finial: '#ffd23e',
      flagColors: ['#ff3ea5', '#1de4ff', '#ffd23e', '#7c4dff', '#f3f6ff'],
    },
    minimap: {
      bg: 'rgba(18, 15, 40, 0.9)',
      land: '#262442',
      shoulder: '#3a355c',
      road: '#141726',
      start: '#62f7ff',
    },
  },
  camera: { menuFocus: { x: 28, z: -62 }, menuRadius: 215, menuHeight: 150 },
  buildWorld(track, kit) {
    return buildCyberpunkWorld(track, kit);
  },
};

function buildCyberpunkWorld(track, kit) {
  const T = kit.THREE;
  const group = kit.group;
  const rand = kit.rand;
  const MIN = kit.MIN_FROM_TRACK;

  addLand(kit, group, track, {
    margin: 35, marginWaves: 3.0, topColor: '#20223a', capBand: '#3b3560',
    rockBand: '#2a2748', rockDark: '#1f1d38', cliffDrop: -6, capHeight: -1.2, seed: 777,
  });
  addWideGround(kit, group, { colorA: '#121225', colorB: '#0d0d1d', y: -2.5, seed: 13 });
  const coast = kit.coast;

  const body = createBuilder(kit);
  const neon = createBuilder(kit);
  const NEONS = ['#ff3ea5', '#1de4ff', '#ffd23e', '#9d6bff', '#3dffb0', '#ff7a45'];
  const BODY_COLS = ['#2e2c4d', '#24243f', '#39345c', '#1d1e35', '#423b6b', '#2b334f'];

  // --- Central mega-tower between the two fork arches -----------------------
  const br = track.forkBranch;
  const midBr = br.samples[Math.floor(br.samples.length / 2)];
  const midS = ((br.sStart + br.sEnd) / 2) % track.length;
  const midMain = track.poseAt(midS, 0);
  const CX = (midMain.x + midBr.x) / 2;
  const CZ = (midMain.z + midBr.z) / 2;
  {
    const H = 82;
    // stepped base + central shaft
    body.box(20, 5, 20, '#1b1a36', CX, 2.5, CZ);
    neon.box(21.5, 0.8, 21.5, '#1de4ff', CX, 5.2, CZ);
    body.box(15, H - 5, 15, '#242247', CX, 5 + (H - 5) / 2, CZ);
    body.box(12, 9, 12, '#2e2b5c', CX, H + 4.5, CZ);
    body.box(8.5, 8, 8.5, '#282552', CX, 0, CZ);
    // stacked glowing floors
    for (let k = 0; k < 9; k++) {
      const y = 9 + k * 8.3;
      neon.box(15.5, 0.85, 15.5, NEONS[k % NEONS.length], CX, y, CZ);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      body.box(1.1, H, 1.1, '#181733', CX + sx * 8.0, H / 2 + 3, CZ + sz * 8.0);
      neon.box(0.7, H - 10, 0.7, (sx * sz > 0) ? '#ff3ea5' : '#1de4ff', CX + sx * 8.45, H / 2 + 3, CZ + sz * 8.45);
    }
    // giant holographic halo rings around the tower
    neon.torus(15.5, 0.5, '#1de4ff', CX, 46, CZ, Math.PI / 2, 0, 0, 5, 24);
    neon.torus(20.5, 0.42, '#ff3ea5', CX, 53, CZ, Math.PI / 2, 0, 0.55, 5, 26);
    neon.torus(12.5, 0.4, '#ffd23e', CX, 61, CZ, Math.PI / 2, 0, 1.15, 5, 22);
    neon.torus(25.5, 0.32, '#9d6bff', CX, 36, CZ, Math.PI / 2, 0, -0.4, 5, 28);
    // spire + beacon
    body.cyl(0.28, 0.5, 14, 6, '#3b3566', CX, H + 12, CZ);
    neon.sphere(1.0, '#ff3ea5', CX, H + 19.5, CZ, 1, 1, 1, 8, 6);
    // glowing landing plaza
    neon.cyl(17.5, 17.5, 0.1, 24, '#28254e', CX, 0.09, CZ);
    neon.cyl(14.5, 14.5, 0.12, 24, '#343066', CX, 0.11, CZ);
    neon.torus(15.2, 0.24, '#1de4ff', CX, 0.16, CZ, Math.PI / 2, 0, 0, 4, 30);

    // Huge lit pixel sign wrapped around the tower crown: "NEON FORK"
    addPixelSign(neon, 'NEON FORK', {
      x: CX, y: H - 7, z: CZ + 9.2, yaw: 0, pixel: 1.2, color: '#ff3ea5', depth: 0.5,
      backing: '#14132e', backingColor: '#0d0c20', margin: 0.7,
    });
    addPixelSign(neon, 'NEON FORK', {
      x: CX - 9.2, y: H - 7, z: CZ, yaw: -Math.PI / 2, pixel: 1.2, color: '#1de4ff', depth: 0.5,
      backing: '#14132e', backingColor: '#0d0c20', margin: 0.7,
    });
    addPixelSign(neon, 'FORK', {
      x: CX + 9.2, y: H - 7, z: CZ, yaw: Math.PI / 2, pixel: 1.55, color: '#ffd23e', depth: 0.5,
      backing: '#14132e', backingColor: '#0d0c20', margin: 0.7,
    });
    // massive supporting sign frames under the crown signs
    body.box(32, 1.2, 1.2, '#181733', CX, H - 12.2, CZ + 9.0);
    body.box(1.2, 1.2, 32, '#181733', CX, H - 12.2, CZ);
  }

  // --- Fork gateway arches + guide lights ------------------------------------
  {
    const positions = [
      track.poseAt(br.sStart, 0),
      track.poseAt(br.sEnd, 0),
    ];
    positions.forEach((pose, i) => {
      const py = pose.y ?? 0;
      const half = kit.WALL_OFFSET + 4.2;
      for (const lat of [-half, half]) {
        const px = pose.x + pose.nx * lat, pz = pose.z + pose.nz * lat;
        body.box(1.6, 17, 1.6, '#262447', px, py + 8.5, pz, 0, pose.heading, 0);
        neon.box(1.16, 17, 1.16, i === 0 ? '#1de4ff' : '#ff3ea5', px, py + 8.7, pz, 0, pose.heading, 0);
      }
      const L = { x: pose.x + pose.nx * -half, z: pose.z + pose.nz * -half };
      const R = { x: pose.x + pose.nx * half, z: pose.z + pose.nz * half };
      body.beam(L.x, py + 16.6, L.z, R.x, py + 16.6, R.z, 1.5, '#22213f');
      neon.beam(L.x, py + 16.6, L.z, R.x, py + 16.6, R.z, 0.7, i === 0 ? '#1de4ff' : '#ff3ea5');
      neon.box(6.2, 1.8, 0.35, '#ffd23e', pose.x + pose.nx * -5.8, py + 12.5, pose.z + pose.nz * -5.8, 0, pose.heading + Math.PI / 2, 0);
      neon.box(6.2, 1.8, 0.35, '#ff3ea5', pose.x + pose.nx * 5.8, py + 12.5, pose.z + pose.nz * 5.8, 0, pose.heading - Math.PI / 2, 0);
    });
  }

  // --- Elevated multi-lane highway ring with pylons and traffic --------------
  const highway = { cx: 0, cz: 2, rx: 108, rz: 118, y: 15.4, width: 14, lanes: 4 };
  const hwPts = [];
  {
    const hb = createBuilder(kit);
    const hn = createBuilder(kit);
    const N = 96;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      hwPts.push({ x: highway.cx + Math.cos(a) * highway.rx, z: highway.cz + Math.sin(a) * highway.rz, a });
    }
    const y = highway.y;
    const placeBox = (bld, cx, cy, cz, yaw, w, h, d, col) => bld.box(w, h, d, col, cx, cy, cz, 0, yaw, 0);
    for (let i = 0; i < N; i++) {
      const p0 = hwPts[i], p1 = hwPts[(i + 1) % N];
      const mx = (p0.x + p1.x) / 2, mz = (p0.z + p1.z) / 2;
      const dx = p1.x - p0.x, dz = p1.z - p0.z;
      const len = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz); // local +Z along segment
      const tx = dx / len, tz = dz / len;
      const nx = -tz, nz = tx;
      // road deck (two directions)
      placeBox(hb, mx, y, mz, yaw, highway.width, 0.55, len + 0.6, i % 2 ? '#2a2d47' : '#262942');
      // neon guard rails along both edges
      for (const side of [-1, 1]) {
        placeBox(hn, mx + nx * side * (highway.width / 2), y + 0.5, mz + nz * side * (highway.width / 2), yaw, 0.42, 0.55, len + 0.6, side < 0 ? '#1de4ff' : '#ff3ea5');
      }
      // dashed lane dividers + centre median
      placeBox(hn, mx, y + 0.32, mz, yaw, 0.28, 0.08, len * 0.55, '#8fe9ff');
      for (const off of [-2.4, 2.4]) {
        placeBox(hn, mx + nx * off, y + 0.32, mz + nz * off, yaw, 0.12, 0.1, len * 0.42, '#ffd23e');
      }
      // solid glow strip under the deck edge
      placeBox(hn, mx, y - 0.35, mz, yaw, 0.5, 0.18, len + 0.6, '#7c4dff');
    }
    // Support pylons at safe ground spots outside the track corridors
    for (let i = 0; i < N; i += 4) {
      const p = hwPts[i];
      const checkPts = [[0, 0], [-4, 0], [4, 0]];
      const a = p.a;
      const nx = Math.cos(a), nz = Math.sin(a);
      let ok = true;
      let cols = [];
      for (const [off] of checkPts) {
        const px = p.x + nx * off, pz = p.z + nz * off;
        if (kit.distToCenterline(track, px, pz) < MIN + 3.0) { ok = false; break; }
        if (Math.hypot(px - CX, pz - CZ) < 23) { ok = false; break; }
      }
      if (!ok) continue;
      for (const off of [-4.4, 4.4]) {
        const px = p.x + nx * off, pz = p.z + nz * off;
        if (kit.distToCenterline(track, px, pz) < MIN + 2.0) continue;
        hb.cyl(0.85, 1.15, highway.y - 0.4, 8, '#26284a', px, (highway.y - 0.4) / 2, pz);
        hn.box(1.0, 0.45, 1.0, '#1de4ff', px, 3.2, pz);
        hn.box(1.0, 0.45, 1.0, '#ff3ea5', px, 10.5, pz);
      }
      // cross cap
      const capYaw = Math.atan2(-nz, nx);
      placeBox(hb, p.x, highway.y - 0.95, p.z, capYaw, 12.5, 0.6, 1.5, '#222340');
      // neon signage hanging beneath the highway at intervals
      if (i % 12 === 0) {
        placeBox(hn, p.x + nx * 0, highway.y - 1.8, p.z, Math.atan2(nx, nz), 5.5, 1.5, 0.25, NEONS[(i / 4) % NEONS.length]);
      }
    }
    group.add(hb.mesh('highway-structure', vcMaterial(), true, true));
    group.add(hn.mesh('highway-neon', new T.MeshBasicMaterial({ vertexColors: true }), false, false));
  }
  // Highway traffic: glowing pods racing both ways around the loop
  const traffic = [];
  {
    for (let i = 0; i < 18; i++) {
      const col = NEONS[i % NEONS.length];
      const tb = createBuilder(kit);
      tb.box(1.7, 0.55, 3.4, '#1a1b2f', 0, 0.35, 0);
      tb.box(1.2, 0.3, 1.5, col, 0, 0.72, -0.1);
      tb.box(1.4, 0.2, 0.25, '#ffffff', 0, 0.32, 1.72);
      const mesh = tb.mesh('highway-car', new T.MeshLambertMaterial({ vertexColors: true, emissive: col, emissiveIntensity: 0.4, flatShading: true }), false, false);
      mesh.userData = {
        a: (i / 18) * TAU,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 0.23 + (i % 4) * 0.035,
        lane: (i % 2 === 0 ? 1 : -1) * (1.8 + (i % 3) * 1.5),
      };
      group.add(mesh);
      traffic.push(mesh);
    }
  }

  // --- Skyline towers (bigger, denser) ---------------------------------------
  const avoid = [{ x: CX, z: CZ, r: 28 }, { x: CX, z: CZ, r: 10 }];
  const towerSpots = scatterSpots(kit, coast, 44, { minTrack: MIN + 11, minCoast: 4.5, clearance: 12.5, avoid, minAvoid: 2.0, tries: 320 });
  for (let i = 0; i < towerSpots.length; i++) {
    const p = towerSpots[i];
    const w = 8 + rand() * 6.5;
    const d = 8 + rand() * 6.5;
    const h = 24 + rand() * 42;
    const bc = BODY_COLS[i % BODY_COLS.length];
    const nc = NEONS[i % NEONS.length];
    const nc2 = NEONS[(i + 2) % NEONS.length];
    body.box(w, h, d, bc, p.x, h / 2, p.z);
    body.box(w * 0.72, 4 + rand() * 5, d * 0.72, '#2a2947', p.x, h + 2, p.z);
    body.box(w * 0.36, 6, d * 0.36, '#343258', p.x, h + 7, p.z);
    const bands = Math.min(9, Math.max(3, Math.round(h / 7)));
    for (let k = 0; k < bands; k++) {
      const y = 4 + (k / bands) * (h - 6);
      neon.box(w + 0.3, 0.8, d + 0.3, k % 3 === 0 ? nc2 : nc, p.x, y, p.z);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      if ((i + sx + sz) % 2 === 0) continue;
      neon.box(0.5, h - 4, 0.5, nc, p.x + sx * (w / 2 + 0.05), h / 2, p.z + sz * (d / 2 + 0.05));
    }
    body.cyl(0.12, 0.24, 7 + rand() * 7, 5, '#55527d', p.x + w * 0.16, h + 9.5, p.z);
    neon.sphere(0.44, '#ff3d6e', p.x + w * 0.16, h + 13.4, p.z, 1, 1, 1, 6, 4);
    if (i % 3 === 0) {
      // rooftop pixel billboards in a few short words
      const words = ['NEON', 'CYBER', 'FORK', '2088', 'HOTEL', 'SYNTH', 'DATA'];
      const word = words[(i / 3) % words.length];
      const yaw = (i % 2 ? 0 : Math.PI / 2) + (rand() < 0.5 ? Math.PI : 0);
      addPixelSign(neon, word, {
        x: p.x, y: h + 10.5, z: p.z, yaw, pixel: 0.72, color: nc, depth: 0.35,
        backing: '#14132b', backingColor: '#0c0b1d', margin: 0.6,
      });
    } else if (i % 3 === 1) {
      const bh = 9 + rand() * 8;
      neon.box(0.4, bh, 4.0, nc2, p.x + w / 2 + 0.35, h * 0.58, p.z);
      neon.box(0.4, bh * 0.45, 2.6, '#f5f2ff', p.x + w / 2 + 0.6, h * 0.58, p.z);
    }
  }
  // Low podium blocks / city infill around the circuit
  for (let i = 0; i < 34; i++) {
    const s = rand() * track.length;
    const lat = (rand() < 0.5 ? -1 : 1) * (kit.WALL_OFFSET + 9 + rand() * 18);
    const pose = track.poseAt(s, 0);
    const px = pose.x + pose.nx * lat, pz = pose.z + pose.nz * lat;
    if (kit.distToCenterline(track, px, pz) < MIN + 7.5) continue;
    if (!kit.pointInPolygon(px, pz, coast) || kit.distToPolygonEdge(px, pz, coast) < 2) continue;
    if (Math.hypot(px - CX, pz - CZ) < 21) continue;
    const w = 5.5 + rand() * 4.5, d = 5.5 + rand() * 4.5, h = 6 + rand() * 10;
    body.box(w, h, d, BODY_COLS[(i + 3) % BODY_COLS.length], px, h / 2, pz);
    neon.box(w + 0.2, 0.6, d + 0.2, NEONS[(i + 1) % NEONS.length], px, h - 0.8, pz);
    if (i % 5 === 0) {
      neon.box(0.35, h * 0.55, 2.2, NEONS[i % NEONS.length], px + (rand() < 0.5 ? 1 : -1) * (w / 2 + 0.3), h * 0.55, pz);
    }
  }

  // Neon bollards along the circuit (skip the open fork side)
  for (let s = 0; s < track.length; s += 14) {
    for (const side of [-1, 1]) {
      const ss = s + (side > 0 ? 7 : 0);
      if (br && br.inZone(ss) && side === br.side) continue;
      const p = track.poseAt(ss, side * (kit.WALL_OFFSET + 1.5));
      const y = p.y ?? 0;
      if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 1.1) continue;
      body.cyl(0.16, 0.24, 2.8, 6, '#2b2a4c', p.x, y + 1.4, p.z);
      neon.box(0.5, 0.55, 0.5, side < 0 ? '#1de4ff' : '#ff3ea5', p.x, y + 3.0, p.z);
    }
  }

  group.add(body.mesh('city-body', vcMaterial(), true, true));
  group.add(neon.mesh('city-neon', new T.MeshBasicMaterial({ vertexColors: true }), false, false));

  // --- Flying vehicles cruising between the towers ---------------------------
  const flyers = [];
  for (let i = 0; i < 10; i++) {
    const fb = createBuilder(kit);
    const col = NEONS[i % NEONS.length];
    fb.box(3.0, 0.8, 1.6, '#22213d', 0, 0, 0);
    fb.box(1.6, 0.4, 1.0, col, 0, 0.48, 0);
    fb.box(0.4, 0.28, 2.0, col, 0, 0.05, 0);
    fb.box(2.0, 0.24, 0.22, '#ffffff', 0, 0.05, 0.95);
    const mesh = fb.mesh('flyer', null, false, false);
    mesh.material = new T.MeshLambertMaterial({ vertexColors: true, emissive: col, emissiveIntensity: 0.4, flatShading: true });
    mesh.userData = {
      cx: -30 + rand() * 110, cz: -30 + rand() * 100, rad: 34 + rand() * 45,
      speed: 0.16 + rand() * 0.2, phase: rand() * TAU, y: 24 + rand() * 26,
      a: rand() * TAU,
    };
    group.add(mesh);
    flyers.push(mesh);
  }

  // --- Holographic plaza + hover-pad in the infield --------------------------
  const plaza = createBuilder(kit);
  const pn = createBuilder(kit);
  const PLX = 78, PLZ = 34;
  plaza.cyl(16, 16.5, 0.14, 18, '#29284b', PLX, 0.1, PLZ);
  plaza.cyl(11, 11, 0.16, 18, '#353264', PLX, 0.12, PLZ);
  for (let k = 0; k < 3; k++) pn.torus(7.5 - k * 1.8, 0.25, NEONS[k], PLX, 1.7 + k * 0.8, PLZ, Math.PI / 2, 0, 0, 5, 24);
  pn.cyl(1.4, 1.9, 4.2, 8, '#ffd23e', PLX, 2.2, PLZ);
  pn.box(2.6, 2.6, 2.6, '#1de4ff', PLX, 5.6, PLZ, 0, 0.6, 0);
  pn.box(2.0, 2.0, 2.0, '#ff3ea5', PLX, 5.9, PLZ, 0.7, 0.2, 0);
  group.add(plaza.mesh('plaza', vcMaterial(), false, true));
  group.add(pn.mesh('plaza-neon', new T.MeshBasicMaterial({ vertexColors: true }), false, false));

  // Neon palm clusters
  const palmSpots = scatterSpots(kit, coast, 30, { minTrack: MIN + 5, minCoast: 3, clearance: 4.0, avoid, minAvoid: 1, tries: 200 });
  const trunkB = createBuilder(kit);
  const tipB = createBuilder(kit);
  for (const p of palmSpots) {
    const h = 6.0 + rand() * 3.2;
    trunkB.cyl(0.2, 0.36, h, 6, '#2a2948', p.x, h / 2, p.z);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + rand();
      const tx = p.x + Math.cos(a) * 2.3, tz = p.z + Math.sin(a) * 2.3;
      trunkB.beam(p.x, h, p.z, tx, h + 0.9, tz, 0.2, '#343260');
      tipB.sphere(0.46, NEONS[(k + 1) % NEONS.length], tx, h + 1.0, tz, 1, 1, 1, 6, 4);
    }
  }
  group.add(trunkB.mesh('cyber-palms', vcMaterial(), true, true));
  group.add(tipB.mesh('cyber-palm-lights', new T.MeshBasicMaterial({ vertexColors: true }), false, false));

  // --- Animation loop --------------------------------------------------------
  kit.onUpdate((dt, time) => {
    for (const f of flyers) {
      const d = f.userData;
      const a = d.a + time * d.speed;
      f.position.set(d.cx + Math.cos(a) * d.rad, d.y + Math.sin(time * 1.2 + d.phase) * 1.4, d.cz + Math.sin(a) * d.rad);
      f.rotation.y = -a + Math.PI / 2;
    }
    for (const car of traffic) {
      const d = car.userData;
      const a = d.a + time * d.speed * d.dir;
      const x = highway.cx + Math.cos(a) * highway.rx;
      const z = highway.cz + Math.sin(a) * highway.rz;
      // outward normal of ellipse (approx) to offset into the correct lane
      const nx = Math.cos(a) * highway.rz, nz = Math.sin(a) * highway.rx;
      const nl = Math.hypot(nx, nz) || 1;
      const ox = (nx / nl) * d.lane * 1.4, oz = (nz / nl) * d.lane * 1.4;
      car.position.set(x + ox, highway.y + 0.28, z + oz);
      const tangentYaw = Math.atan2(-Math.sin(a) * highway.rx * d.dir, Math.cos(a) * highway.rz * d.dir);
      car.rotation.y = tangentYaw;
    }
  });

  return { coast };
}
