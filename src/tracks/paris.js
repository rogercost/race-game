// Paris Grand Prix — a festival circuit in the heart of Paris with the Eiffel
// Tower, Arc de Triomphe, Louvre pyramid, tricolor grandstands and huge crowds.
import * as THREE from 'three';
import {
  createBuilder, vcMaterial, addLand, addWideGround, scatterSpots, addTreeScatter,
  instancedMesh, roundCanopyGeo, addPixelSign, TAU,
} from './drop1Kit.js';

const controlPoints = [
  [-114.9, -106], [-102.9, -106], [-90.9, -106], [-78.9, -106], [-66.9, -106], [-54.9, -106], [-42.9, -106], [-31, -104.9],
  [-19.5, -101.9], [-7.9, -104.7], [3.9, -106.5], [15.3, -109.8], [27, -107.6], [38.8, -106], [50.8, -106], [62.8, -106],
  [74.8, -106], [86.8, -106], [98.8, -106], [110.8, -106], [122.5, -104.1], [132.7, -97.9], [139.5, -88.1], [142.1, -76.5],
  [142.1, -64.5], [142.1, -52.5], [142.1, -40.5], [142.1, -28.5], [142.1, -16.5], [139.5, -4.9], [138.2, 6.8], [141.9, 18.2],
  [142.1, 30.2], [142.1, 42.2], [142.1, 54.2], [142.1, 66.2], [142.1, 78.2], [140.7, 90], [134.1, 99.9], [123.6, 105.4],
  [111.6, 106], [99.6, 106], [87.6, 106], [75.6, 106], [63.6, 106], [52.3, 102.5], [44.7, 93.5], [42.9, 81.7],
  [42.9, 69.7], [42.9, 57.7], [42.9, 45.7], [39.9, 34.3], [31.2, 26.2], [19.6, 24.1], [8.7, 28.7], [2, 38.4],
  [0.9, 50.3], [0.9, 62.3], [0.9, 74.3], [0.8, 86.3], [-3.2, 97.4], [-12.6, 104.6], [-24.4, 106.5], [-35.9, 109.8],
  [-47.5, 107.6], [-59.3, 106], [-71.3, 106], [-83.3, 106], [-95.3, 106], [-107.3, 106], [-119.1, 104.4], [-129.2, 98.2],
  [-135.9, 88.3], [-137.9, 76.6], [-137.9, 64.6], [-137.9, 52.6], [-137.9, 40.6], [-137.9, 28.6], [-137.9, 16.6], [-140.7, 5],
  [-141.7, -6.7], [-138.1, -18.1], [-137.9, -30.1], [-137.9, -42.1], [-137.9, -54.1], [-137.9, -66.1], [-137.9, -78.1], [-136.8, -90],
  [-130.4, -100], [-119.8, -105.4],
];

export default {
  id: 'paris',
  name: 'Paris Grand Prix',
  themeLabel: 'Drop 1 · Grand Prix',
  shortLabel: 'Paris GP',
  collection: 'drop1',
  blurb: 'A grand prix through Paris past the Eiffel Tower, Arc de Triomphe and roaring grandstands.',
  seed: 20261224,
  controlPoints,
  palette: {
    sky: '#9ed3f2',
    fog: { color: '#d6e6ef', near: 300, far: 860 },
    hemi: { sky: '#f5f9ff', ground: '#8d937c', intensity: 1.3 },
    sun: { color: '#fff3df', intensity: 2.65 },
    offroadLabel: 'CURB',
    track: {
      asphalt: '#4d515d',
      runoffA: '#d9d5cb',
      runoffB: '#cfcac0',
      edgeLine: '#faf7f1',
      cream: '#faf7f1',
      wallPattern: ['#2f55a4', '#f7f5ef', '#d63b3b', '#f7f5ef', '#2f55a4', '#f7f5ef', '#d63b3b', '#f7f5ef', '#2f55a4', '#f7b53d'],
      wallInner: '#e9e4da',
      wallOuter: '#c7c1b6',
      checkerDark: '#252b3a',
      postA: '#2f55a4',
      postB: '#f7f5ef',
      finial: '#d63b3b',
      flagColors: ['#2f55a4', '#f7f5ef', '#d63b3b', '#f7b53d', '#f7f5ef'],
    },
    minimap: {
      bg: 'rgba(208, 228, 242, 0.86)',
      land: '#b4ccb0',
      shoulder: '#d9d5cb',
      road: '#4d515d',
      start: '#fff7df',
    },
  },
  camera: { menuFocus: { x: -22, z: -18 }, menuRadius: 210, menuHeight: 148 },
  buildWorld(track, kit) {
    return buildParisWorld(track, kit);
  },
};

function buildParisWorld(track, kit) {
  const T = kit.THREE;
  const group = kit.group;
  const rand = kit.rand;
  const MIN = kit.MIN_FROM_TRACK;
  const body = createBuilder(kit);
  const glow = createBuilder(kit);

  addLand(kit, group, track, {
    margin: 35, marginWaves: 3.4, topColor: '#93b878', capBand: '#d6c9a8',
    rockBand: '#b8a582', rockDark: '#9f8d6d', cliffDrop: -7, capHeight: -1.3, seed: 2024,
  });
  addWideGround(kit, group, { colorA: '#8bb170', colorB: '#7ea663', y: -2.5, seed: 42 });
  const coast = kit.coast;

  // Parisian paving under the landmarks
  for (const [x, z, r, seed] of [[-35, -18, 70, 101], [-86, -42, 26, 102], [-55, 44, 25, 103], [80, 8, 40, 104]]) {
    group.add(kit.createSandPatch(x, z, r, '#d9d0bd', seed));
  }

  // --- Huge Eiffel Tower ----------------------------------------------------
  {
    const eb = createBuilder(kit);
    const EX = 0, EZ = 0;
    const IRON = '#6d5a49', IRON_L = '#8a7460', IRON_D = '#55463a', GOLD = '#e7c26a';
    const stages = [
      [0, 15, 18.5, 11.2, 2.3],
      [15, 29, 11.2, 7.0, 1.8],
      [29, 43, 7.0, 4.4, 1.45],
      [43, 55, 4.4, 2.5, 1.15],
    ];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      for (const [y0, y1, x0, x1, th] of stages) {
        eb.beam(sx * x0, y0, sz * x0, sx * x1, y1, sz * x1, th, sz > 0 ? IRON : IRON_L);
      }
    }
    for (const [ax, az, bx, bz] of [[-11.2, 0, 11.2, 0], [0, -11.2, 0, 11.2]]) {
      eb.beam(ax, 9.0, az, bx, 9.0, bz, 1.05, IRON_L);
      eb.beam(ax, 13.2, az, bx, 13.2, bz, 0.65, IRON_D);
    }
    for (const [y0, y1, x0, x1] of stages) {
      for (const face of [0, 1]) {
        for (const sign of [-1, 1]) {
          if (face === 0) {
            eb.beam(-x0, y0, sign * x0, x1, y1, sign * x1, 0.42, IRON_L);
            eb.beam(x0, y0, sign * x0, -x1, y1, sign * x1, 0.42, IRON_D);
          } else {
            eb.beam(sign * x0, y0, -x0, sign * x1, y1, x1, 0.42, IRON_L);
            eb.beam(sign * x0, y0, x0, sign * x1, y1, -x1, 0.42, IRON_D);
          }
        }
      }
    }
    // observation decks + restaurants
    eb.box(27, 1.5, 27, IRON_D, EX, 15.2, EZ);
    eb.box(29, 0.5, 29, IRON_L, EX, 16.2, EZ);
    eb.box(15.5, 1.15, 15.5, IRON_D, EX, 29.3, EZ);
    eb.box(16.8, 0.45, 16.8, IRON_L, EX, 30.1, EZ);
    eb.box(9.6, 0.95, 9.6, IRON_D, EX, 43.3, EZ);
    eb.box(10.5, 0.38, 10.5, GOLD, EX, 44.05, EZ);
    eb.box(5.4, 0.8, 5.4, IRON_D, EX, 55.3, EZ);
    eb.box(3.0, 3.4, 3.0, IRON, EX, 57.5, EZ);
    eb.cone(1.75, 7.5, 6, IRON_D, EX, 63.0, EZ);
    eb.cyl(0.25, 0.45, 9.5, 6, '#b9b2a6', EX, 71.0, EZ);
    eb.cyl(0.14, 0.22, 6.0, 6, '#d63b3b', EX, 78.5, EZ);
    eb.box(2.6, 0.8, 2.6, '#f2c14e', EX, 59.5, EZ);
    // glowing lifts up the legs
    glow.box(0.35, 34, 0.35, '#ffe7a0', EX + 4.8, 34, EZ + 4.8);
    glow.box(0.35, 34, 0.35, '#ffe7a0', EX - 4.8, 34, EZ - 4.8);
    // tricolor flag on top
    eb.box(2.1, 0.85, 0.1, '#2f55a4', EX + 1.1, 80.1, EZ);
    eb.box(0.7, 0.85, 0.12, '#f7f5ef', EX + 1.1, 80.1, EZ);
    eb.box(0.7, 0.85, 0.13, '#d63b3b', EX + 1.7, 80.1, EZ);
    const tower = eb.mesh('eiffel-tower', vcMaterial(), true, true);
    tower.position.set(-35, 0, -18);
    tower.scale.setScalar(1.3);
    group.add(tower);
    const lifts = glow.mesh('eiffel-lifts', new T.MeshBasicMaterial({ vertexColors: true }), false, false);
    lifts.position.copy(tower.position); lifts.scale.copy(tower.scale);
    group.add(lifts);
    // gardens & fountains around the tower base
    const gb = createBuilder(kit);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU;
      const gx = -35 + Math.cos(a) * 27, gz = -18 + Math.sin(a) * 27;
      if (k % 2 === 0) {
        gb.box(6.5, 0.16, 3.0, '#5a9a52', gx, 0.1, gz, 0, a + 0.5, 0);
        gb.box(5.8, 0.24, 1.2, ['#e85c7a', '#f4c24a', '#e85c7a'][k % 3], gx, 0.2, gz, 0, a + 0.5, 0);
      } else {
        gb.cyl(2.0, 2.25, 0.5, 10, '#cfc8b8', gx, 0.25, gz);
        gb.cyl(1.65, 1.65, 0.52, 10, '#63b8d8', gx, 0.27, gz);
        gb.cyl(0.4, 0.55, 1.1, 8, '#cfc8b8', gx, 0.85, gz);
      }
    }
    group.add(gb.mesh('eiffel-gardens', vcMaterial(), true, true));
  }

  // --- Bigger Arc de Triomphe with roundabout ---------------------------------
  {
    const ab = createBuilder(kit);
    const AX = 0, AZ = 0;
    const STONE = '#d8c9ae', STONE_L = '#e7dbc4', STONE_D = '#bfae91';
    ab.box(21, 1.4, 12.5, STONE_D, AX, 0.7, AZ);
    ab.box(20, 14.2, 10.5, STONE, AX, 7.8, AZ);
    ab.box(7.8, 10.6, 11.2, '#3a352e', AX, 6.0, AZ);
    ab.box(6.0, 9.2, 11.4, '#59514a', AX, 5.6, AZ);
    ab.box(21.2, 0.7, 11.6, STONE_L, AX, 15.2, AZ);
    ab.box(22.8, 1.25, 13.0, STONE_L, AX, 16.1, AZ);
    ab.box(21.5, 0.6, 12.0, STONE_D, AX, 17.0, AZ);
    ab.box(19.4, 0.95, 10.2, STONE_L, AX, 17.8, AZ);
    for (const sx of [-1, 1]) {
      ab.box(1.6, 5.1, 8.4, STONE_L, AX + sx * 8.2, 9.9, AZ);
      ab.box(0.25, 4.2, 2.5, '#b7a78b', AX + sx * 8.45, 6.3, AZ + 3.4);
      ab.box(0.25, 4.2, 2.5, '#b7a78b', AX + sx * 8.45, 6.3, AZ - 3.4);
    }
    ab.box(20.2, 0.4, 10.9, '#c8b99c', AX, 14.5, AZ);
    ab.cone(0.7, 1.9, 6, '#f2a53a', AX, 1.8, AZ + 8.2);
    const arc = ab.mesh('arc-de-triomphe', vcMaterial(), true, true);
    arc.position.set(-86, 0, -42);
    arc.scale.setScalar(1.25);
    group.add(arc);
    const ring = createBuilder(kit);
    ring.cyl(18.5, 19.0, 0.04, 22, '#77726c', -86, 0.04, -42);
    ring.cyl(13.5, 14.0, 0.05, 22, '#c9bfa8', -86, 0.05, -42);
    group.add(ring.mesh('arc-roundabout', vcMaterial(), false, true));
  }

  // --- Louvre palace + huge glass pyramid ------------------------------------
  {
    const lb = createBuilder(kit);
    const LX = 0, LZ = 0;
    lb.box(40, 5.2, 10.5, '#e6d7ba', LX, 2.6, LZ - 11);
    lb.box(41, 0.7, 11.2, '#8d8374', LX, 5.45, LZ - 11);
    lb.box(10.5, 5.2, 31, '#e6d7ba', LX - 14, 2.6, LZ + 2);
    lb.box(11.2, 0.7, 31.5, '#8d8374', LX - 14, 5.45, LZ + 2);
    lb.box(10.5, 5.2, 31, '#e6d7ba', LX + 14, 2.6, LZ + 2);
    lb.box(11.2, 0.7, 31.5, '#8d8374', LX + 14, 5.45, LZ + 2);
    for (let k = 0; k < 8; k++) {
      lb.box(1.6, 2.9, 0.35, '#4d6e8e', LX - 17 + k * 4.8, 2.8, LZ - 5.6);
      lb.box(0.35, 2.9, 1.6, '#4d6e8e', LX - 19.3, 2.8, LZ - 3 + k * 3.8);
      lb.box(0.35, 2.9, 1.6, '#4d6e8e', LX + 19.3, 2.8, LZ - 3 + k * 3.8);
    }
    const PY = 8.2, PH = 11.5;
    lb.cone(PY, PH, 4, '#7fc7df', LX, PH / 2 + 0.3, LZ + 4, 0, Math.PI / 4, 0);
    for (const [dx, dz] of [[-PY, 0], [PY, 0], [0, -PY], [0, PY]]) {
      lb.beam(LX + dx, 0.3, LZ + 4 + dz, LX, PH + 0.3, LZ + 4, 0.22, '#e3f2f8');
    }
    lb.box(3.8, 0.25, 3.8, '#bfe4f0', LX, 0.4, LZ + 4);
    // glass frames
    for (const f of [-0.5, 0, 0.5]) {
      lb.beam(LX + f * 2 * PY, 0.3, LZ + 4 - PY * (1 - Math.abs(f)), LX + f * 2 * PY * 0.05, PH + 0.3, LZ + 4, 0.14, '#d9edf5');
    }
    const louvre = lb.mesh('louvre', vcMaterial(), true, true);
    louvre.position.set(80, 0, 8);
    louvre.scale.setScalar(1.18);
    group.add(louvre);
    const fb = createBuilder(kit);
    for (const [fx, fz] of [[80, 40], [62, 34]]) {
      fb.cyl(4.2, 4.6, 0.6, 14, '#cfc8b8', fx, 0.3, fz);
      fb.cyl(3.5, 3.5, 0.62, 14, '#63b8d8', fx, 0.32, fz);
      fb.cyl(1.3, 1.6, 1.5, 8, '#cfc8b8', fx, 1.1, fz);
      glow.sphere(0.45, '#bff0ff', fx, 2.2, fz, 1, 2.0, 1, 6, 4);
    }
    group.add(fb.mesh('louvre-fountains', vcMaterial(), true, true));
  }

  // --- Sacré-Cœur basilica ----------------------------------------------------
  {
    const sb = createBuilder(kit);
    const BX = 0, BZ = 0;
    const WHITE = '#f1eee8', WHITE_D = '#ddd8cd';
    sb.box(24, 4.0, 15.5, WHITE_D, BX, 2.0, BZ);
    sb.box(20.5, 5.2, 12, WHITE, BX, 6.4, BZ);
    sb.box(24, 0.6, 15, WHITE_D, BX, 9.2, BZ);
    sb.cyl(4.9, 5.4, 2.9, 14, WHITE, BX, 10.5, BZ);
    sb.sphere(4.9, '#e9e4d8', BX, 12.2, BZ, 1, 1.2, 1, 14, 9);
    sb.cyl(1.1, 1.35, 2.7, 8, WHITE, BX, 18.1, BZ);
    sb.cone(1.2, 3.2, 8, '#d9d4c8', BX, 21.0, BZ);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      sb.cyl(1.45, 1.7, 3.8, 8, WHITE, BX + sx * 9.0, 10.1, BZ + sz * 5.0);
      sb.sphere(1.65, '#e6e1d5', BX + sx * 9.0, 12.4, BZ + sz * 5.0, 1, 1.25, 1, 8, 6);
      sb.cone(0.45, 1.4, 5, '#d9d4c8', BX + sx * 9.0, 14.7, BZ + sz * 5.0);
    }
    sb.box(4.0, 5.2, 0.5, '#c9c2b5', BX, 6.0, BZ + 6.1);
    sb.box(2.8, 4.0, 0.62, '#3d3630', BX, 5.4, BZ + 6.2);
    glow.box(1.5, 2.4, 0.68, '#ffdf9a', BX, 5.2, BZ + 6.23);
    const sacre = sb.mesh('sacre-coeur', vcMaterial(), true, true);
    sacre.position.set(-56, 0, 44);
    sacre.scale.setScalar(1.15);
    group.add(sacre);
  }

  // --- Seine canal on the east side of the circuit ---------------------------
  {
    const river = createBuilder(kit);
    const cx = 174, cz = 0, halfW = 8, len = 136;
    // canal bed + layered water strips running north-south along the east bank
    river.box(halfW * 2 + 4, 0.05, len + 4, '#b7a98a', cx, 0.02, cz);
    river.box(halfW * 2, 0.06, len, '#3f8fc0', cx, 0.035, cz);
    river.box(halfW * 1.4, 0.07, len, '#57a8d4', cx, 0.045, cz);
    river.box(5, 0.075, len, '#7ec5e2', cx, 0.055, cz);
    // stone quay walls + lamps along both banks
    for (const dx of [-(halfW + 1.4), halfW + 1.4]) {
      river.box(2.4, 1.2, len + 2, '#cfc4ad', cx + dx, 0.6, cz);
      for (let z = cz - len / 2 + 6; z <= cz + len / 2 - 6; z += 15) {
        river.cyl(0.1, 0.14, 4.2, 6, '#3d4650', cx + dx, 3.3, z);
        glow.sphere(0.34, '#fff1c1', cx + dx, 5.5, z, 1, 1.2, 1, 6, 4);
      }
    }
    // a couple of bateaux-mouches cruising the canal
    for (const [bz, col] of [[-28, '#d63b3b'], [30, '#2f55a4']]) {
      river.box(4.4, 1.2, 14, '#f4f1e8', cx, 0.7, bz);
      river.box(3.4, 1.1, 11, col, cx, 1.7, bz - 0.5);
      river.box(2.2, 0.7, 9, '#8fd0e8', cx, 2.4, bz - 0.5);
      river.cyl(0.12, 0.16, 2.2, 6, '#3d4650', cx, 3.6, bz + 1.5);
    }
    group.add(river.mesh('seine', vcMaterial(), false, true));
  }

  // --- Curved grandstands + huge crowds following the circuit ---------------
  const crowdGeo = new THREE.BoxGeometry(0.56, 0.86, 0.46);
  const headGeo = new THREE.SphereGeometry(0.3, 6, 5);
  const crowdColors = ['#e54b4b', '#f2c14e', '#3f74c9', '#f5f2ea', '#dc6aa4', '#46a773', '#ff8a3d', '#7d4bc9', '#52c7d6'];
  const crowdItems = [];
  const heads = [];
  const standB = createBuilder(kit);
  const standPositions = [
    { s: 40, side: -1 }, { s: 58, side: 1 }, { s: 172, side: 1 }, { s: 190, side: -1 },
    { s: 310, side: 1 }, { s: 445, side: -1 }, { s: 520, side: 1 }, { s: 660, side: -1 },
    { s: 780, side: 1 }, { s: 905, side: -1 }, { s: 1000, side: 1 },
  ];
  const addCrowd = (x, y, z, ry, col, sc = 1) => {
    crowdItems.push({ x, y, z, ry, sx: sc, sy: sc, sz: sc, color: col });
    heads.push({ x, y: y + 0.66 * sc, z, s: 0.85 * sc, color: '#f0c9a4' });
  };
  for (const def of standPositions) {
    const side = def.side;
    const tiers = 5;
    const N = 18; // segments along track for a curved stand
    const sStart = def.s - N * 1.35;
    for (let k = 0; k < tiers; k++) {
      const lat = side * (kit.WALL_OFFSET + 4.6 + k * 2.35 + 1.0);
      const h = 1.3 + k * 1.35;
      for (let j = 0; j < N; j++) {
        const s = sStart + j * 1.35;
        const pose = track.poseAt(s, 0);
        const py = pose.y ?? 0;
        const px = pose.x + pose.nx * lat, pz = pose.z + pose.nz * lat;
        standB.box(2.35, h, 1.48, k % 2 ? '#e8e1d2' : '#d8d0c0', px, py + h / 2, pz, 0, pose.heading, 0);
        // two rows of fans per tier segment
        for (let row = 0; row < 2; row++) {
          if (rand() < 0.08) continue;
          const q = row === 0 ? -0.34 : 0.34;
          const fx = px + pose.tx * q + pose.nx * side * (rand() * 0.2);
          const fz = pz + pose.tz * q + pose.nz * side * (rand() * 0.2);
          addCrowd(fx, py + h + 0.43, fz, pose.heading + (rand() < 0.5 ? 0 : Math.PI),
            crowdColors[Math.floor(rand() * crowdColors.length)], 0.95 + rand() * 0.3);
        }
      }
    }
    // back wall + tricolor fascia + roof canopy following the curve
    for (let j = 0; j < N; j++) {
      const s = sStart + j * 1.35;
      const pose = track.poseAt(s, 0);
      const py = pose.y ?? 0;
      const roofLat = side * (kit.WALL_OFFSET + 4.6 + tiers * 2.35 + 1.0);
      const rpx = pose.x + pose.nx * roofLat, rpz = pose.z + pose.nz * roofLat;
      standB.box(0.55, 10.6, 1.42, '#2f55a4', rpx, py + 5.3, rpz, 0, pose.heading, 0);
      for (let t = 0; t < 3; t++) {
        standB.box(0.62, 1.05, 1.44, ['#2f55a4', '#f7f5ef', '#d63b3b'][t], rpx, py + 8.6 + t * 1.05, rpz, 0, pose.heading, 0);
      }
      const midLat = side * (kit.WALL_OFFSET + 4.6 + 5.5);
      standB.box(12.4, 0.35, 1.46, '#f2f0ea', pose.x + pose.nx * midLat, py + 11.6, pose.z + pose.nz * midLat, 0, pose.heading, 0);
      if (j % 4 === 0) {
        standB.box(0.34, 11.4, 0.34, '#8e8b84', pose.x + pose.nx * midLat + pose.tx * 0.65, py + 5.7, pose.z + pose.nz * midLat + pose.tz * 0.65);
      }
    }
  }
  // fans lining the fences all around the circuit
  for (let s = 0; s < track.length; s += 4.2) {
    if (rand() < 0.22) continue;
    for (const side of [-1, 1]) {
      if (rand() < 0.4) continue;
      const d = 1.9 + rand() * 2.4;
      const p = track.poseAt(s, side * (kit.WALL_OFFSET + d));
      if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 2.0) continue;
      const py = p.y ?? 0;
      addCrowd(p.x, py + 0.55, p.z, rand() * TAU,
        crowdColors[Math.floor(rand() * crowdColors.length)], 0.9 + rand() * 0.45);
    }
  }
  group.add(standB.mesh('grandstands', vcMaterial(), true, true));
  group.add(instancedMesh(crowdGeo, crowdItems, new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), { name: 'crowd', cast: false }));
  group.add(instancedMesh(headGeo, heads, new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), { name: 'crowd-heads', cast: false }));

  // Big lit PARIS sign mounted on the start-straight grandstand roof
  {
    const pose = track.poseAt(58, 0);
    const lat = 22.3;
    const sx = pose.x + pose.nx * lat, sz = pose.z + pose.nz * lat;
    const py = pose.y ?? 0;
    addPixelSign(glow, 'PARIS', {
      x: sx, y: py + 16.4, z: sz, yaw: pose.heading + Math.PI / 2,
      pixel: 1.55, color: '#ffe066', depth: 0.55, backing: '#1f2d4d', backingColor: '#16213a', margin: 0.7,
    });
    for (const q of [-9, 0, 9]) {
      const bx = sx + pose.tx * q, bz = sz + pose.tz * q;
      body.box(0.34, 4.6, 0.34, '#3b4654', bx, py + 13.6, bz);
    }
  }

  // --- Tricolor flags / banners around the circuit ---------------------------
  const flagB = createBuilder(kit);
  for (let k = 0; k < 32; k++) {
    const s = (k / 32) * track.length;
    const side = k % 2 ? 1 : -1;
    const p = track.poseAt(s, side * (kit.WALL_OFFSET + 2.4));
    if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 1.6) continue;
    const y = p.y ?? 0;
    flagB.cyl(0.1, 0.14, 9.0, 6, '#e6e2da', p.x, y + 4.5, p.z);
    flagB.box(2.5, 0.62, 0.1, '#2f55a4', p.x + 1.25, y + 8.4, p.z);
    flagB.box(2.5, 0.62, 0.12, '#f7f5ef', p.x + 1.25, y + 7.76, p.z);
    flagB.box(2.5, 0.62, 0.14, '#d63b3b', p.x + 1.25, y + 7.12, p.z);
  }
  group.add(flagB.mesh('tricolor-flags', vcMaterial(), true, true));

  // --- Plane trees + flower beds + lamps -------------------------------------
  const spots = scatterSpots(kit, coast, 92, {
    minTrack: MIN + 6, minCoast: 3.2, clearance: 5.4,
    avoid: [
      { x: -35, z: -18, r: 34 }, { x: -86, z: -42, r: 20 }, { x: 80, z: 8, r: 36 },
      { x: -56, z: 44, r: 22 }, { x: 158, z: 2, r: 24 },
    ],
    minAvoid: 1.2, tries: 260,
  });
  addTreeScatter(kit, group, spots, {
    canopyGeos: [roundCanopyGeo()],
    colors: ['#5d9a4c', '#6faa57', '#4f8a44', '#7fb662'],
    name: 'paris-trees', treeScale: [0.95, 1.45], baseScale: 2.5,
    trunkMat: new THREE.MeshLambertMaterial({ color: '#6b5640', flatShading: true }),
  });
  const flowers = [];
  for (let i = 0; i < 220; i++) {
    const s = rand() * track.length;
    const side = rand() < 0.5 ? -1 : 1;
    const p = track.poseAt(s, side * (kit.WALL_OFFSET + 1.5 + rand() * 1.4));
    if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 1.2) continue;
    flowers.push({ x: p.x, y: (p.y ?? 0) + 0.16, z: p.z, ry: rand() * TAU, s: 0.9 + rand() * 1.2, color: ['#e85c7a', '#f4c24a', '#f08fb0', '#ffffff', '#9d6bff'][i % 5] });
  }
  const flowerGeo = new THREE.IcosahedronGeometry(0.4, 0);
  group.add(instancedMesh(flowerGeo, flowers, new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), { name: 'flower-beds', cast: false }));

  // boulevard lamp posts along the start straight
  for (let x = -130; x <= 110; x += 24) {
    for (const z of [-122, -90]) {
      if (track.elevationAt(0) < -999) continue;
      body.cyl(0.1, 0.15, 6.4, 6, '#3d4450', x, 3.2, z);
      body.sphere(0.42, '#fff1c1', x, 6.6, z, 1, 1.2, 1, 6, 4);
      glow.sphere(0.5, '#fff1c1', x, 6.6, z, 1, 1.2, 1, 6, 4);
    }
  }
  group.add(body.mesh('boulevard-props', vcMaterial(), true, true));
  group.add(glow.mesh('paris-glow', new T.MeshBasicMaterial({ vertexColors: true }), false, false));

  return { coast };
}
