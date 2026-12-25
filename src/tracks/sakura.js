// Sakura Ridge — cherry-blossom mountain circuit with a cliffside road,
// steel guardrails, red torii gates and a hillside pagoda.
import * as THREE from 'three';
import {
  createBuilder, vcMaterial, addLand, addWideGround, scatterSpots, addTreeScatter,
  instancedMesh, pineCanopyGeo, roundCanopyGeo, trunkGeo, jitterRockGeo, TAU,
} from './drop1Kit.js';

const controlPoints = [
  [-114.9, -142.6], [-103.3, -140.3], [-91.4, -139.4], [-79.5, -140.5], [-67.6, -143.2], [-55.7, -146.7], [-43.9, -149.9], [-32, -151.8],
  [-20.1, -151.9], [-8.2, -150.1], [3.6, -147], [15.5, -143.5], [27.4, -140.7], [39.3, -139.4], [51.1, -140.1], [63, -142.5],
  [74.9, -146], [87, -149], [99.6, -149.8], [112.2, -147], [123.2, -140.4], [131.8, -130.9], [138, -120.2], [142.5, -109.3],
  [146.1, -98.8], [149.6, -88.5], [153.4, -77.8], [157.2, -66.4], [160.6, -54.5], [163.3, -42.6], [164.3, -30.8], [163.5, -18.9],
  [160.5, -6.8], [155.3, 4.6], [148.4, 14.3], [141.1, 22.8], [133.9, 30.8], [126.5, 38.8], [118, 46.8], [107.7, 53.7],
  [95.9, 58.1], [83.7, 59.9], [71.8, 59.4], [59.9, 57.2], [48.1, 53.9], [36.2, 50.4], [24, 48.1], [10.5, 49.7],
  [-0.9, 57.7], [-7, 69.9], [-6.9, 82.5], [-4.2, 94.2], [-2.1, 106.1], [-2.6, 118.7], [-8.2, 131.3], [-18.6, 139.5],
  [-30.5, 142.1], [-41.1, 140.5], [-50, 136.8], [-57.9, 131.5], [-64.9, 124], [-70.1, 113.4], [-73.6, 101.4], [-75.8, 89.6],
  [-76.4, 77.7], [-75, 65.9], [-72.2, 54], [-68.7, 42.1], [-65.6, 30.2], [-63.9, 18.4], [-64, 6.5], [-65.9, -5.4],
  [-70, -17.4], [-77.1, -26.9], [-86, -32.5], [-95.2, -35.3], [-105.7, -37.2], [-117.4, -39.7], [-129.3, -43.4], [-139.2, -49.2],
  [-145.7, -56.9], [-150.1, -65.1], [-153.2, -75.1], [-156.3, -86.7], [-159.8, -98.7], [-161.6, -111.3], [-159, -124.4], [-151.1, -135.4],
  [-139.6, -142.3], [-126.9, -144.3],
];

export default {
  id: 'sakura',
  name: 'Sakura Ridge',
  themeLabel: 'Drop 1 · Mountain',
  shortLabel: 'Sakura Ridge',
  collection: 'drop1',
  blurb: 'A blossom-lined ridge road with steel guardrails, red torii gates and a hillside pagoda.',
  seed: 20261221,
  controlPoints,
  innerBarriersOnly: true,
  bouncyRailings: true,
  elevation: [[0, 0.5], [0.12, 3.2], [0.24, 0.8], [0.38, 4.0], [0.52, 6.4], [0.72, 6.8], [0.86, 2.4], [0.94, 0.5]],
  palette: {
    sky: '#f3cfe0',
    fog: { color: '#f0d5df', near: 280, far: 780 },
    hemi: { sky: '#fff0f5', ground: '#7d8a6a', intensity: 1.3 },
    sun: { color: '#fff1e0', intensity: 2.65 },
    offroadLabel: 'GRASS',
    track: {
      asphalt: '#555863',
      runoffA: '#e9d3d8',
      runoffB: '#e1c8cf',
      edgeLine: '#fff4f7',
      cream: '#fff4f7',
      wallPattern: ['#b9c1c9', '#8d98a3', '#d7dde2', '#8d98a3', '#b9c1c9', '#d7dde2', '#8d98a3', '#b9c1c9'],
      wallInner: '#aeb8c1',
      wallOuter: '#7c8791',
      checkerDark: '#2f3340',
      postA: '#d63c36',
      postB: '#fff4f7',
      finial: '#f4c24a',
      flagColors: ['#e04a63', '#ffe6ef', '#d63c36', '#f4c24a', '#ffd3e2'],
    },
    minimap: {
      bg: 'rgba(246, 222, 232, 0.86)',
      land: '#b6cc9a',
      shoulder: '#e7cfd6',
      road: '#555863',
      start: '#fff4f7',
    },
  },
  camera: { menuFocus: { x: 26, z: -34 }, menuRadius: 220, menuHeight: 152 },
  buildWorld(track, kit) {
    return buildSakuraWorld(track, kit);
  },
};

function buildSakuraWorld(track, kit) {
  const T = kit.THREE;
  const group = kit.group;
  const rand = kit.rand;
  const MIN = kit.MIN_FROM_TRACK;
  const b = createBuilder(kit);
  const glow = createBuilder(kit);
  const PX = 35, PZ = -45;
  const PLATEAU_H = 12.7;

  addLand(kit, group, track, {
    margin: 34, marginWaves: 4.2, topColor: '#86ae68', capBand: '#c7b08f',
    rockBand: '#8b7a72', rockDark: '#72635e', cliffDrop: -9, capHeight: -1.6, seed: 411,
  });
  addWideGround(kit, group, { colorA: '#95b078', colorB: '#86a36b', y: -2.6, seed: 21 });
  const coast = kit.coast;

  // --- Bigger snowy mountain range surrounding the ridge ---------------------
  const peaks = [
    [-330, -80, 130, 165, '#7f8fa6'], [-215, -260, 120, 150, '#8898ad'],
    [235, -255, 130, 170, '#7f8fa6'], [350, 70, 125, 155, '#8898ad'],
    [245, 270, 135, 165, '#7f8fa6'], [-225, 255, 125, 155, '#8898ad'],
    [-350, 150, 105, 135, '#93a2b5'], [40, -330, 140, 180, '#7f8fa6'],
  ];
  for (let i = 0; i < peaks.length; i++) {
    const [x, z, r, h, col] = peaks[i];
    b.cone(r, h, 7, col, x, h / 2 - 3, z, 0, i * 0.7, 0);
    b.cone(r * 0.5, h * 0.44, 7, '#f6f2fb', x, h * 0.78 - 3, z, 0, i * 0.7, 0);
    // secondary shoulder peak
    b.cone(r * 0.55, h * 0.55, 6, col, x + r * 0.6, h * 0.275 - 3, z + r * 0.3, 0, i * 1.1, 0);
  }
  group.add(b.mesh('sakura-peaks', vcMaterial(), false, false));

  // --- Huge steep central plateau with flat grassy summit --------------------
  {
    const pb = createBuilder(kit);
    const ROCK_A = '#8c7e76', ROCK_B = '#a1938a', ROCK_D = '#6f625c', GRASS = '#7fa862', GRASS_D = '#6d9754', STONE = '#cfc6b8';
    // stepped cliff tiers (low-poly). Base nearly touches the circuit corridor.
    pb.cyl(67, 76, 4.4, 16, ROCK_D, PX, 2.2, PZ, 0, 0.2, 0);
    pb.cyl(59, 68, 4.4, 14, ROCK_A, PX, 6.6, PZ, 0, 0.5, 0);
    pb.cyl(52, 60, 3.9, 13, ROCK_B, PX, 10.75, PZ, 0, 0.15, 0);
    // grass summit cap
    pb.cyl(49, 52, 0.65, 14, GRASS, PX, PLATEAU_H - 0.15, PZ);
    pb.cyl(47, 49, 0.25, 14, GRASS_D, PX, PLATEAU_H + 0.18, PZ);
    // vertical cliff ribs & scattered boulders around the tiers
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2 + 0.1;
      const rr = 75 + (k % 3) * 1.2;
      pb.ico(3.4 + (k % 3) * 1.2, k % 2 ? ROCK_A : ROCK_D, PX + Math.cos(a) * rr, 2.4, PZ + Math.sin(a) * rr, 1, 1.6, 1, a);
    }
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2 + 0.28;
      pb.ico(2.6 + (k % 3), ROCK_B, PX + Math.cos(a) * 65, 6.6, PZ + Math.sin(a) * 65, 1, 1.4, 1, a);
    }
    // grass patches spilling over cliff edges
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      pb.box(9, 0.35, 2.6, GRASS, PX + Math.cos(a) * 52.5, PLATEAU_H + 0.1, PZ + Math.sin(a) * 52.5, 0, -a, 0);
    }
    // Grand stone staircase climbing the east face of the plateau
    const steps = 26;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const sx = PX + 76 - t * 26;
      const sy = t * PLATEAU_H;
      pb.box(1.5, sy + 0.5, 9.5, i % 2 ? '#d8cfbf' : STONE, sx, sy / 2 + 0.1, PZ + 2);
    }
    // staircase side balustrades with lanterns
    for (const dz of [-3.4, 7.4]) {
      for (let i = 0; i < steps; i += 3) {
        const t = i / (steps - 1);
        const sx = PX + 76 - t * 26;
        const sy = t * PLATEAU_H;
        pb.box(0.95, 1.25, 0.95, ROCK_D, sx, sy + 0.62, PZ + dz);
      }
    }
    // summit plaza paving
    pb.box(42, 0.12, 26, '#d6cdbc', PX + 24, PLATEAU_H + 0.32, PZ + 2, 0, 0, 0);
    group.add(pb.mesh('sakura-plateau', vcMaterial(), true, true));
    group.add(kit.createSandPatch(PX, PZ, 50, '#7fa862', 410));
    // fix sand patch y to sit on top of the plateau
    const capPatch = group.children[group.children.length - 1];
    capPatch.position.y = PLATEAU_H + 0.35;
  }

  // --- Bigger central temple (5 tiers) + fountain on the plateau -------------
  {
    const tb = createBuilder(kit);
    const TX = PX - 8, TZ = PZ - 1;
    const RED = '#c9342f', RED_D = '#9f2724', ROOF = '#333847', ROOF_L = '#4c5366', GOLD = '#efbe4e', STONE = '#d8cfbf';
    const base = PLATEAU_H + 0.45;
    // stone terrace base
    tb.box(23, 1.2, 23, STONE, TX, base + 0.6, TZ);
    tb.box(19.5, 0.8, 19.5, '#c2b7a5', TX, base + 1.6, TZ);
    let y = base + 2.0;
    for (let tier = 0; tier < 5; tier++) {
      const w = 14.5 - tier * 2.15;
      const h = 4.2 - tier * 0.35;
      tb.box(w, h, w, tier % 2 ? RED_D : RED, TX, y + h / 2, TZ);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        tb.cyl(0.34, 0.38, h + 0.3, 7, '#7c1d1c', TX + sx * (w / 2 + 0.1), y + h / 2, TZ + sz * (w / 2 + 0.1));
      }
      // glowing shoji windows / panels
      tb.box(w * 0.56, h * 0.44, w + 0.1, '#ffdf9a', TX, y + h * 0.55, TZ);
      tb.box(w + 0.1, h * 0.44, w * 0.56, '#ffdf9a', TX, y + h * 0.55, TZ);
      glow.box(w * 0.5, h * 0.32, w + 0.16, '#ffe8ad', TX, y + h * 0.55, TZ);
      glow.box(w + 0.16, h * 0.32, w * 0.5, '#ffe8ad', TX, y + h * 0.55, TZ);
      const ry = y + h;
      // wide flared pagoda roofs with upturned corners
      tb.box(w + 5.6, 0.42, w + 5.6, ROOF, TX, ry + 0.21, TZ);
      tb.box(w + 4.2, 0.36, w + 4.2, ROOF_L, TX, ry + 0.62, TZ);
      tb.box(w + 2.4, 0.52, w + 2.4, ROOF, TX, ry + 1.06, TZ);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        tb.beam(TX + sx * (w / 2 + 2.3), ry + 0.2, TZ + sz * (w / 2 + 2.3), TX + sx * (w / 2 + 3.4), ry + 1.35, TZ + sz * (w / 2 + 3.4), 0.3, GOLD);
        glow.sphere(0.34, '#ffcf70', TX + sx * (w / 2 + 3.35), ry + 1.45, TZ + sz * (w / 2 + 3.35), 1, 1.2, 1, 5, 4);
      }
      y = ry + 1.42;
    }
    tb.cyl(0.22, 0.32, 6.2, 6, GOLD, TX, y + 3.1, TZ);
    tb.torus(0.9, 0.11, GOLD, TX, y + 2.2, TZ, Math.PI / 2, 0, 0, 4, 14);
    tb.torus(0.66, 0.1, GOLD, TX, y + 3.6, TZ, Math.PI / 2, 0, 0, 4, 14);
    glow.sphere(0.55, '#ffe27a', TX, y + 6.5, TZ, 1, 1, 1, 6, 4);
    // offering hall / entrance on the east face
    tb.box(7.5, 4.6, 5.6, RED, TX + 8.8, base + 2.8, TZ);
    tb.box(9.2, 0.4, 7.2, ROOF, TX + 8.8, base + 5.3, TZ);
    tb.box(6.4, 0.36, 5.8, ROOF_L, TX + 8.8, base + 5.75, TZ);
    glow.box(3.4, 3.2, 0.25, '#ffdf9a', TX + 12.15, base + 2.4, TZ);
    group.add(tb.mesh('sakura-temple', vcMaterial(), true, true));

    // Fountain on the summit in front of the temple
    const fx = PX + 15, fz = PZ + 9;
    const fb = createBuilder(kit);
    fb.cyl(7.6, 8.2, 1.15, 16, STONE, fx, PLATEAU_H + 0.95, fz);
    fb.cyl(7.1, 7.1, 0.18, 16, '#6cc6dd', fx, PLATEAU_H + 1.5, fz);
    fb.cyl(5.4, 5.4, 0.24, 14, '#8fe0ef', fx, PLATEAU_H + 1.53, fz);
    fb.cyl(1.15, 1.5, 2.2, 10, STONE, fx, PLATEAU_H + 2.5, fz);
    fb.cyl(2.7, 2.4, 0.34, 12, STONE, fx, PLATEAU_H + 3.6, fz);
    fb.cyl(2.3, 2.3, 0.2, 12, '#9be9f5', fx, PLATEAU_H + 3.78, fz);
    fb.cyl(0.55, 0.75, 1.6, 8, STONE, fx, PLATEAU_H + 4.5, fz);
    fb.cone(0.85, 1.4, 8, GOLD, fx, PLATEAU_H + 5.9, fz);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      fb.cyl(0.35, 0.45, 0.7, 6, STONE, fx + Math.cos(a) * 5.9, PLATEAU_H + 1.9, fz + Math.sin(a) * 5.9);
      glow.sphere(0.52, '#aeeef8', fx + Math.cos(a) * 5.9, PLATEAU_H + 2.55, fz + Math.sin(a) * 5.9, 1, 1.4, 1, 6, 4);
    }
    group.add(fb.mesh('temple-fountain', vcMaterial(), false, true));
    // animated water jets
    const jets = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const jet = new T.Mesh(
        new T.CylinderGeometry(0.12, 0.24, 2.6, 5),
        new T.MeshBasicMaterial({ color: k % 2 ? '#c9f6ff' : '#8ce8f8', transparent: true, opacity: 0.78 }),
      );
      jet.position.set(fx + Math.cos(a) * 2.0, PLATEAU_H + 4.6, fz + Math.sin(a) * 2.0);
      jet.rotation.z = Math.cos(a) * 0.7;
      jet.rotation.x = -Math.sin(a) * 0.7;
      group.add(jet);
      jets.push({ jet, phase: k * 0.8 });
    }
    const ripple = new T.Mesh(
      new T.RingGeometry(1.8, 2.2, 16),
      new T.MeshBasicMaterial({ color: '#e4fbff', transparent: true, opacity: 0.55, side: T.DoubleSide }),
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(fx, PLATEAU_H + 1.66, fz);
    group.add(ripple);
    kit.onUpdate((dt, time) => {
      for (const j of jets) j.jet.scale.y = 0.8 + 0.35 * Math.sin(time * 4 + j.phase);
      ripple.scale.setScalar(1 + Math.sin(time * 2.2) * 0.18);
    });
    // stone lanterns around the plaza
    const lb = createBuilder(kit);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.3;
      const lx = fx + Math.cos(a) * 12.5, lz = fz + Math.sin(a) * 11;
      lb.box(0.65, 2.1, 0.65, STONE, lx, PLATEAU_H + 1.0, lz);
      lb.box(1.25, 0.28, 1.25, '#a69c8e', lx, PLATEAU_H + 2.17, lz);
      glow.box(0.78, 0.62, 0.78, '#ffe3a0', lx, PLATEAU_H + 2.62, lz);
      lb.cone(1.05, 0.65, 4, '#8c8275', lx, PLATEAU_H + 3.24, lz, 0, Math.PI / 4, 0);
    }
    group.add(lb.mesh('summit-lanterns', vcMaterial(), true, true));
  }

  // --- Torii gates straddling the road ---------------------------------------
  {
    const tb = createBuilder(kit);
    const RED = '#d4372f', RED_D = '#a82522', INK = '#2b2626', GOLD = '#e9bb52';
    for (let s = 26; s < track.length - 20; s += 108) {
      const c = track.poseAt(s, 0);
      const cy = c.y ?? 0;
      const half = kit.WALL_OFFSET + 2.3;
      for (const side of [-1, 1]) {
        const p = track.poseAt(s, side * half);
        // Tall pillars from the ground so gates can also span hill sections
        tb.cyl(0.5, 0.68, cy + 9.2, 8, RED, p.x, (cy + 9.2) / 2, p.z);
        tb.cyl(0.86, 0.9, 1.0, 8, INK, p.x, 0.5, p.z);
      }
      const L = track.poseAt(s, -half), R = track.poseAt(s, half);
      const top1 = cy + 7.0, top2 = cy + 9.15;
      tb.beam(L.x, top1, L.z, R.x, top1, R.z, 0.56, RED_D, 0.72);
      tb.beam(L.x - c.nx * 1.0, top2, L.z - c.nz * 1.0, R.x + c.nx * 1.0, top2, R.z + c.nz * 1.0, 0.66, RED, 0.84);
      const upL = track.poseAt(s, -half - 3.2), upR = track.poseAt(s, half + 3.2);
      tb.beam(L.x - c.nx * 1.0, top2, L.z - c.nz * 1.0, upL.x, top2 + 0.95, upL.z, 0.66, INK, 0.84);
      tb.beam(R.x + c.nx * 1.0, top2, R.z + c.nz * 1.0, upR.x, top2 + 0.95, upR.z, 0.66, INK, 0.84);
      // centre plaque + hanging lanterns
      tb.box(1.3, 1.65, 0.34, GOLD, c.x, cy + 7.65, c.z, 0, c.heading, 0);
      tb.box(0.72, 1.08, 0.38, INK, c.x, cy + 7.65, c.z, 0, c.heading, 0);
      for (const lat of [-half + 2.5, half - 2.5]) {
        const p = track.poseAt(s, lat);
        tb.cyl(0.11, 0.11, 0.85, 6, INK, p.x, cy + 6.1, p.z);
        tb.sphere(0.5, '#ffd27a', p.x, cy + 5.5, p.z, 1, 1.2, 1, 7, 5);
      }
      for (let k = 0; k < 5; k++) {
        const t0 = k / 5, t1 = (k + 1) / 5;
        const a = track.poseAt(s, -half + 1.4 + t0 * (half * 2 - 2.8));
        const d = track.poseAt(s, -half + 1.4 + t1 * (half * 2 - 2.8));
        const sag = 0.8 * Math.sin(Math.PI * ((t0 + t1) / 2));
        tb.beam(a.x, cy + 6.45 - sag, a.z, d.x, cy + 6.45 - sag, d.z, 0.16, '#d8c48d');
      }
    }
    group.add(tb.mesh('torii-gates', vcMaterial(), true, true));
  }

  // --- Cherry blossom + pine scatter (bigger blossoms) -----------------------
  const avoid = [{ x: PX, z: PZ, r: 88 }];
  const cherrySpots = scatterSpots(kit, coast, 145, { minTrack: MIN + 6, minCoast: 3, clearance: 5.0, avoid, minAvoid: 1.2, tries: 220 });
  const pineSpots = scatterSpots(kit, coast, 78, { minTrack: MIN + 8, minCoast: 3.5, clearance: 4.2, avoid, minAvoid: 1.4, tries: 200 });
  addTreeScatter(kit, group, cherrySpots, {
    canopyGeos: [roundCanopyGeo()],
    colors: ['#f7a8ca', '#f5bad7', '#ee8ab5', '#fbd0e2', '#f29cc1', '#ffd7e8'],
    name: 'cherry-trees', treeScale: [0.92, 1.42], baseScale: 3.05,
    trunkMat: new T.MeshLambertMaterial({ color: '#5d4038', flatShading: true }),
  });
  addTreeScatter(kit, group, pineSpots, {
    canopyGeos: [pineCanopyGeo()],
    colors: ['#3f7a55', '#4c8a60', '#356b4a', '#5a996c'],
    name: 'ridge-pines', treeScale: [1.0, 1.5], baseScale: 2.35,
    trunkMat: new T.MeshLambertMaterial({ color: '#5a4435', flatShading: true }),
  });
  // cherry trees growing on the plateau summit around the temple
  const summitSpots = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + 0.3;
    const rr = 31 + (k % 2) * 5;
    const sx = PX + Math.cos(a) * rr, sz = PZ + Math.sin(a) * rr;
    // leave the east stairs / fountain side open
    if (sx > PX + 8 && sz > PZ - 6) continue;
    summitSpots.push({ x: sx, z: sz, y: PLATEAU_H + 0.35 });
  }
  addTreeScatter(kit, group, summitSpots, {
    canopyGeos: [roundCanopyGeo()],
    colors: ['#f7a8ca', '#f5bad7', '#fbd0e2', '#f29cc1'],
    name: 'summit-cherry-trees', treeScale: [0.85, 1.1], baseScale: 2.7,
    trunkMat: new T.MeshLambertMaterial({ color: '#5d4038', flatShading: true }),
  });

  // Fallen petals drifting over the circuit and summit
  const petalGeo = new THREE.CircleGeometry(0.36, 5);
  petalGeo.rotateX(-Math.PI / 2);
  const petals = [];
  for (let i = 0; i < 300; i++) {
    const s = rand() * track.length;
    const p = track.poseAt(s, (rand() * 2 - 1) * (kit.WALL_OFFSET - 1));
    petals.push({ x: p.x, y: (p.y ?? 0) + 0.075, z: p.z, ry: rand() * TAU, s: 0.8 + rand() * 1.1, color: ['#f9c4d9', '#f7b0cc', '#fde0eb'][i % 3] });
  }
  group.add(instancedMesh(petalGeo, petals, new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), { name: 'petals', cast: false, receive: false }));

  // Small tea houses on the outer lowland
  for (const [hx, hz, ry] of [[86, 40, 0.5], [-96, 34, -0.4], [70, -66, 0.2]]) {
    const near = track.nearest(hx, hz);
    if (Math.hypot(near.cx - hx, near.cz - hz) < 20) continue;
    const house = kit.createGableBuilding({ width: 8.5, height: 3.6, depth: 6, wall: '#f4e7da', roof: '#3b3f4d', trim: '#b8aa98', door: '#a7352d', roofHeight: 2.4 });
    house.position.set(hx, 0, hz);
    house.rotation.y = ry;
    group.add(house);
    group.add(kit.createSandPatch(hx, hz, 12, '#d9cdb8', 81));
  }

  // --- Steel cantilever struts under elevated outer edges --------------------
  {
    const steel = createBuilder(kit);
    for (let s = 0; s < track.length; s += 8.5) {
      const c = track.poseAt(s, 0);
      if ((c.y ?? 0) < 0.9) continue;
      const pEdge = track.poseAt(s, kit.WALL_OFFSET + 0.9);
      const pOut = track.poseAt(s, kit.WALL_OFFSET + 5.5);
      const ey = pEdge.y ?? 0;
      steel.beam(pEdge.x, ey - 0.2, pEdge.z, pOut.x, ey + 1.1, pOut.z, 0.36, '#6f7a84');
      steel.beam(pOut.x, Math.max(0, ey - 3.2), pOut.z, pOut.x, ey + 2.8, pOut.z, 0.22, '#8b97a1');
      steel.box(0.5, 0.5, 0.5, '#f2c14e', pOut.x, ey + 1.5, pOut.z);
    }
    group.add(steel.mesh('steel-supports', vcMaterial(), true, true));
  }

  // --- Drifting clouds around the ridge --------------------------------------
  const clouds = [];
  for (let i = 0; i < 8; i++) {
    const cb = createBuilder(kit);
    for (let k = 0; k < 5; k++) {
      cb.ico(5.0 + rand() * 2.8, '#fff7fb', (k - 2) * 3.8, rand() * 1.4, rand() * 2.8, 1, 0.55, 0.9, rand() * 3);
    }
    const m = cb.mesh('cloud', new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.7 }), false, false);
    const a = (i / 8) * TAU;
    m.position.set(Math.cos(a) * 195, 52 + rand() * 18, Math.sin(a) * 195);
    m.userData = { a, speed: 0.012 + rand() * 0.01, radius: 190 + rand() * 38 };
    group.add(m);
    clouds.push(m);
  }
  kit.onUpdate((dt, time) => {
    for (const c of clouds) {
      const d = c.userData;
      const a = d.a + time * d.speed;
      c.position.x = Math.cos(a) * d.radius;
      c.position.z = Math.sin(a) * d.radius;
    }
  });

  return { coast };
}
