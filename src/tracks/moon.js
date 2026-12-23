// Lunar Crater Run — a moon-base circuit threading straight through huge craters
// under a black sky, with an Earthrise, lunar lander, rover and dusty regolith.
import * as THREE from 'three';
import {
  createBuilder, vcMaterial, addLand, addWideGround, scatterSpots,
  instancedMesh, jitterRockGeo, TAU,
} from './drop1Kit.js';

const controlPoints = [
  [-107.8, 85.5], [-96.5, 88.2], [-85.4, 88.9], [-74.3, 87.8], [-63.3, 85.1], [-52.2, 81.6], [-41.1, 78.4], [-30, 76.5],
  [-18.9, 76.4], [-7.9, 78.2], [3.2, 81.3], [14.3, 84.8], [25.4, 87.6], [36.5, 88.9], [47.5, 88.3], [58.6, 85.9],
  [69.7, 82.5], [80.8, 79.2], [91, 76.3], [99.4, 73.1], [107.4, 68.7], [115, 61.9], [120.8, 52.1], [124.2, 40.8],
  [125.8, 29.7], [125.9, 19.2], [126.1, 9.6], [129.3, -0.6], [133.1, -11.2], [133.6, -21.1], [133.1, -31.4], [134, -42.5],
  [136, -53.2], [136.5, -64.4], [132.3, -75.9], [123, -84.8], [110.6, -88.4], [98.8, -87.3], [87.8, -84.3], [76.7, -80.8],
  [65.6, -77.8], [54.5, -76.3], [43.8, -76.6], [33.7, -77.1], [23.2, -75], [13.3, -68.1], [7.2, -57], [5.8, -45.1],
  [6.9, -34], [9.7, -23], [13.2, -11.9], [16.4, -0.8], [17.4, 11.3], [12.9, 23.7], [2.8, 32.2], [-9.3, 34.8],
  [-20.7, 32.8], [-31.7, 30.1], [-42.8, 28.8], [-53.5, 29.3], [-63.6, 29.8], [-74.2, 27.3], [-83.9, 20], [-89.6, 8.6],
  [-90.7, -3.2], [-89.3, -14.3], [-86.4, -25.4], [-82.8, -36.4], [-79.7, -47.6], [-79.2, -59.9], [-84.8, -72.1], [-95.7, -79.5],
  [-108, -80.6], [-118.4, -76.5], [-125.6, -69.8], [-130.2, -62.5], [-133.6, -54.2], [-136.5, -43.8], [-139.9, -32.7], [-143.2, -21.7],
  [-145.3, -10.6], [-145.6, 0.5], [-144.1, 11.6], [-141.1, 22.7], [-137.6, 33.7], [-134.7, 44.8], [-132.4, 54.7], [-129.8, 63.4],
  [-125.6, 72], [-118.3, 80],
];

export default {
  id: 'moon',
  name: 'Lunar Crater Run',
  themeLabel: 'Drop 1 · Space',
  shortLabel: 'Moon',
  collection: 'drop1',
  blurb: 'Blast across the lunar surface and thread straight through giant crater rings.',
  seed: 20261227,
  controlPoints,
  palette: {
    sky: '#050813',
    fog: { color: '#131726', near: 260, far: 780 },
    hemi: { sky: '#dfe6ff', ground: '#5f606b', intensity: 1.16 },
    sun: { color: '#ffffff', intensity: 2.5 },
    offroadLabel: 'REGOLITH',
    track: {
      asphalt: '#565862',
      runoffA: '#8b8e97',
      runoffB: '#7f828b',
      edgeLine: '#f2f4fb',
      cream: '#f2f4fb',
      wallPattern: ['#e8ebf2', '#e8ebf2', '#f2a33a', '#e8ebf2', '#5b6f9c', '#e8ebf2', '#e8ebf2', '#f2a33a', '#e8ebf2', '#7a7f8c'],
      wallInner: '#d9dce4',
      wallOuter: '#a9adb8',
      checkerDark: '#171a22',
      postA: '#f2a33a',
      postB: '#f2f4fb',
      finial: '#5b8de0',
      flagColors: ['#f2a33a', '#f2f4fb', '#5b8de0', '#e8ebf2', '#c9ced9'],
    },
    minimap: {
      bg: 'rgba(16, 20, 35, 0.9)',
      land: '#5d6069',
      shoulder: '#868992',
      road: '#2b2d35',
      start: '#f2f4fb',
    },
  },
  camera: { menuFocus: { x: 12, z: -2 }, menuRadius: 212, menuHeight: 150 },
  buildWorld(track, kit) {
    return buildMoonWorld(track, kit);
  },
};

function buildMoonWorld(track, kit) {
  const T = kit.THREE;
  const group = kit.group;
  const rand = kit.rand;
  const MIN = kit.MIN_FROM_TRACK;
  const body = createBuilder(kit);
  const emis = createBuilder(kit);

  addLand(kit, group, track, {
    margin: 37, marginWaves: 4.6, topColor: '#8b8e97', capBand: '#787b84',
    rockBand: '#5f626b', rockDark: '#4b4e57', cliffDrop: -8, capHeight: -1.5, seed: 1969,
  });
  addWideGround(kit, group, { colorA: '#5f626c', colorB: '#525560', y: -2.7, seed: 11 });
  const coast = kit.coast;

  // Dark lunar mare patches
  const mareCols = ['#6f727c', '#646771', '#7b7e88', '#5a5d67'];
  for (let i = 0; i < 32; i++) {
    const p = kit.placement(coast, []).placePoint(MIN + 3.5, 3, 3.5, 0, 80);
    if (!p) continue;
    const m = kit.createSandPatch(p.x, p.z, 5 + rand() * 9, mareCols[i % 4], 700 + i);
    if (kit.distToCenterline(track, m.position.x, m.position.z) > kit.WALL_OFFSET + 2) group.add(m);
  }

  // --- Giant mountain crater wall surrounding the lunar basin ----------------
  {
    const mb = createBuilder(kit);
    const peaks = [
      [-230, -120, 70, 42], [-180, -220, 80, 50], [-40, -265, 85, 54], [120, -245, 78, 48],
      [235, -140, 82, 52], [270, 10, 72, 44], [220, 170, 80, 50], [60, 265, 88, 56],
      [-100, 260, 80, 48], [-235, 160, 76, 46],
    ];
    for (let i = 0; i < peaks.length; i++) {
      const [x, z, r, h] = peaks[i];
      mb.cone(r, h, 8, i % 2 ? '#7a7d87' : '#696c76', x, h / 2 - 3, z, 0, i * 0.6, 0);
      mb.cone(r * 0.45, h * 0.4, 7, '#8f929c', x, h * 0.7 - 3, z, 0, i * 0.6 + 0.4, 0);
      // rim boulders
      for (let k = 0; k < 4; k++) {
        const a = k * 1.5 + i;
        mb.ico(8 + (k % 2) * 4, k % 2 ? '#757880' : '#8a8d96', x + Math.cos(a) * r * 0.8, 5 + k * 3, z + Math.sin(a) * r * 0.8, 1, 0.8, 1, a);
      }
    }
    group.add(mb.mesh('lunar-basin-rim', vcMaterial(), true, true));
  }

  // --- Huge craters the road drives straight through ------------------------
  const rockGeo = jitterRockGeo(kit, 1, 1969, 0.3);
  const rimRocks = [];
  const craterS = [130, 330, 560, 760, 900];
  for (let ci = 0; ci < craterS.length; ci++) {
    const s = craterS[ci];
    const pose = track.poseAt(s, 0);
    const R = 25 + (ci % 2) * 5;
    const floor = kit.createSandPatch(pose.x, pose.z, R + 3.2, '#666973', 800 + ci);
    floor.position.y = 0.011;
    group.add(floor);
    const floor2 = kit.createSandPatch(pose.x, pose.z, R - 4, '#777a84', 810 + ci);
    floor2.position.y = 0.012;
    group.add(floor2);
    const floor3 = kit.createSandPatch(pose.x, pose.z, R - 13, '#81848e', 820 + ci);
    floor3.position.y = 0.013;
    group.add(floor3);
    // raised jagged rim rocks — gap left where the circuit enters/exits
    const n = 34;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + ci * 0.3;
      const rr = R + 3.4 + rand() * 4.2;
      const rx = pose.x + Math.cos(a) * rr;
      const rz = pose.z + Math.sin(a) * rr;
      const sx = 3.2 + rand() * 3.0, sy = 3.0 + rand() * 4.2, sz = 3.0 + rand() * 3.0;
      if (kit.distToCenterline(track, rx, rz) < MIN + 1.5 + Math.max(sx, sz) * 0.85) continue;
      if (!kit.pointInPolygon(rx, rz, coast)) continue;
      rimRocks.push({
        x: rx, z: rz, y: 0.9 + rand() * 1.2, ry: rand() * TAU,
        sx, sy, sz,
        color: ['#8d9099', '#7c7f88', '#9a9da6', '#6f727c'][k % 4],
      });
    }
  }
  // Smaller decorative craters scattered around
  const decoCraters = [];
  const craterPlacer = kit.placement(coast, []);
  for (let i = 0; i < 16; i++) {
    const p = craterPlacer.placePoint(MIN + 20, 4, 11, 0, 160);
    if (!p) continue;
    decoCraters.push(p);
  }
  for (let ci = 0; ci < decoCraters.length; ci++) {
    const p = decoCraters[ci];
    const R = 5 + rand() * 5;
    const f = kit.createSandPatch(p.x, p.z, R + 1.0, '#666973', 900 + ci);
    f.position.y = 0.011;
    group.add(f);
    const n = Math.max(8, Math.round(R * 1.5));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU;
      rimRocks.push({
        x: p.x + Math.cos(a) * R, z: p.z + Math.sin(a) * R,
        y: 0.4 + rand() * 0.4, ry: rand() * TAU,
        sx: 1.1 + rand() * 0.9, sy: 0.9 + rand() * 1.1, sz: 1.1 + rand() * 0.9,
        color: ['#8d9099', '#7c7f88', '#9a9da6'][k % 3],
      });
    }
  }
  const boulderSpots = scatterSpots(kit, coast, 180, { minTrack: MIN + 5, minCoast: 2, clearance: 3.0, tries: 200 });
  for (let i = 0; i < boulderSpots.length; i++) {
    const p = boulderSpots[i];
    const sx = 1.0 + rand() * 2.2, sy = 0.8 + rand() * 1.8, sz = 1.0 + rand() * 2.0;
    if (kit.distToCenterline(track, p.x, p.z) < MIN + 1.2 + Math.max(sx, sz) * 0.85) continue;
    rimRocks.push({
      x: p.x, z: p.z, y: 0.4 + rand() * 0.9, ry: rand() * TAU,
      sx, sy, sz,
      color: ['#8d9099', '#7c7f88', '#9a9da6', '#6f727c'][i % 4],
    });
  }
  group.add(instancedMesh(rockGeo, rimRocks, new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), { name: 'lunar-rocks' }));

  // --- Earth hanging in space + distant stars --------------------------------
  {
    const eb = createBuilder(kit);
    const EX = 75, EY = 130, EZ = -330;
    eb.sphere(52, '#2f74c9', EX, EY, EZ, 1, 1, 1, 20, 14);
    eb.sphere(51.6, '#3f9a55', EX - 14, EY + 12, EZ + 43, 0.65, 0.45, 0.62, 12, 8);
    eb.sphere(51.6, '#54a85e', EX + 20, EY - 16, EZ + 41, 0.52, 0.34, 0.58, 12, 8);
    eb.sphere(51.6, '#e8f2fb', EX + 4, EY + 36, EZ + 32, 0.85, 0.28, 0.5, 12, 7);
    eb.sphere(51.6, '#e8f2fb', EX - 27, EY - 25, EZ + 34, 0.58, 0.26, 0.44, 12, 7);
    const earth = eb.mesh('earth', new T.MeshBasicMaterial({ vertexColors: true }), false, false);
    earth.material.fog = false;
    group.add(earth);
    const starB = createBuilder(kit);
    for (let i = 0; i < 170; i++) {
      const a = rand() * TAU;
      const r = 250 + rand() * 280;
      const sx = Math.cos(a) * r, sz = Math.sin(a) * r, sy = 75 + rand() * 190;
      starB.ico(0.55 + rand() * 1.0, i % 3 ? '#ffffff' : '#bcd4ff', sx, sy, sz, 1, 1, 1, 0);
    }
    const stars = starB.mesh('stars', new T.MeshBasicMaterial({ vertexColors: true }), false, false);
    stars.material.fog = false;
    group.add(stars);
  }

  // --- Giant lunar lander (infield landmark) --------------------------------
  const LX = 64, LZ = -6;
  {
    const lb = createBuilder(kit);
    const GOLD = '#e0a83a', GOLD_D = '#b98528', GREY = '#b9bec7', DARK = '#3d4149';
    lb.cyl(5.6, 6.6, 3.9, 8, GOLD, LX, 4.0, LZ);
    lb.cyl(5.9, 6.0, 0.6, 8, GOLD_D, LX, 6.0, LZ);
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2;
      const sx = LX + Math.cos(a) * 5.6, sz = LZ + Math.sin(a) * 5.6;
      const fx = LX + Math.cos(a) * 8.6, fz = LZ + Math.sin(a) * 8.6;
      lb.beam(sx, 3.4, sz, fx, 0.26, fz, 0.38, GREY);
      lb.beam(sx, 3.8, sz, fx, 0.26, fz, 0.24, GREY);
      lb.cyl(1.15, 1.25, 0.3, 10, '#9a9ea7', fx, 0.16, fz);
      lb.box(0.24, 3.4, 0.24, GREY, fx, 1.8, fz);
      lb.cyl(0.68, 0.68, 0.15, 8, '#d9dde4', fx, 0.42, fz);
    }
    lb.box(5.4, 3.6, 5.4, GREY, LX, 8.3, LZ);
    lb.box(3.9, 2.0, 3.9, '#d9dde4', LX, 10.9, LZ);
    lb.box(3.0, 1.3, 0.25, '#2f4a66', LX, 8.6, LZ + 2.74);
    lb.box(0.25, 1.3, 3.0, '#2f4a66', LX + 2.74, 8.6, LZ);
    lb.cyl(0.18, 0.3, 2.9, 6, DARK, LX, 13.2, LZ);
    lb.cone(1.05, 1.1, 8, '#cfd4dc', LX, 12.0, LZ);
    lb.cyl(2.2, 2.7, 1.1, 8, DARK, LX, 1.75, LZ);
    lb.beam(LX + 2.8, 2.4, LZ - 1.7, LX + 2.8, 6.8, LZ - 1.7, 0.2, '#e6c24a');
    lb.beam(LX + 2.8, 2.4, LZ + 0.7, LX + 2.8, 6.8, LZ + 0.7, 0.2, '#e6c24a');
    for (let r = 0; r < 7; r++) lb.beam(LX + 2.8, 2.8 + r * 0.62, LZ - 1.7, LX + 2.8, 2.8 + r * 0.62, LZ + 0.7, 0.14, '#e6c24a');
    // antenna dish
    lb.torus(1.4, 0.25, '#d9dde4', LX - 3.2, 11.6, LZ, 0.7, 0.4, 0, 4, 12);
    lb.beam(LX - 2.6, 8.3, LZ, LX - 3.2, 11.3, LZ, 0.2, GREY);
    group.add(lb.mesh('lunar-lander', vcMaterial(), true, true));
    group.add(kit.createSandPatch(LX, LZ, 18, '#757883', 611));

    // giant flag + footprints path near lander
    const fb = createBuilder(kit);
    fb.cyl(0.1, 0.13, 6.0, 5, '#e4e7ee', LX + 13, 3.0, LZ + 8);
    fb.box(3.6, 2.1, 0.1, '#b33a44', LX + 14.8, 5.0, LZ + 8);
    fb.box(3.6, 0.7, 0.12, '#f4f6fb', LX + 14.8, 5.4, LZ + 8);
    fb.box(3.6, 0.68, 0.13, '#2f55a4', LX + 14.8, 4.6, LZ + 8);
    for (let k = 0; k < 14; k++) {
      fb.cyl(0.38, 0.42, 0.05, 6, '#636670', LX + 5 + k * 1.5, 0.04, LZ + 1 + Math.sin(k) * 1.4);
    }
    group.add(fb.mesh('moon-flag', vcMaterial(), true, true));
  }

  // --- Lunar rover + base habitat domes / solar farm -------------------------
  {
    const rb = createBuilder(kit);
    const RX = 82, RZ = 16;
    rb.box(5.6, 0.9, 3.4, '#d9dde4', RX, 1.6, RZ, 0, 0.5, 0);
    rb.box(3.0, 1.3, 2.8, '#e8b93f', RX - 0.5, 2.5, RZ + 0.2, 0, 0.5, 0);
    rb.box(1.9, 0.7, 0.2, '#2f4a66', RX - 0.25, 2.65, RZ + 1.65, 0, 0.5, 0);
    rb.cyl(0.14, 0.16, 2.7, 6, '#b9bec7', RX - 1.5, 4.3, RZ - 0.3);
    rb.box(2.5, 1.1, 0.16, '#7fa6cc', RX - 1.5, 5.5, RZ - 0.3, 0, 0.8, 0);
    for (const [wx, wz] of [[-2.0, -1.6], [2.0, -1.6], [-2.0, 1.6], [2.0, 1.6]]) {
      const ox = wx * Math.cos(0.5) + wz * Math.sin(0.5);
      const oz = -wx * Math.sin(0.5) + wz * Math.cos(0.5);
      rb.cyl(0.82, 0.82, 0.5, 10, '#3d4149', RX + ox, 0.8, RZ + oz, Math.PI / 2, 0.5, 0);
    }
    group.add(rb.mesh('lunar-rover', vcMaterial(), true, true));
    group.add(kit.createSandPatch(RX, RZ, 9, '#727580', 612));

    // base domes + tubes + big solar array in the north-east
    const bb = createBuilder(kit);
    const BX = 48, BZ = -36;
    bb.sphere(8.0, '#dfe3ea', BX, 0.2, BZ, 1, 0.85, 1, 14, 9);
    bb.cyl(2.0, 2.4, 2.8, 8, '#9aa2ae', BX, 7.8, BZ);
    bb.box(2.8, 0.25, 2.8, '#1f3f66', BX, 3.8, BZ + 7.4, 0.2, 0, 0);
    bb.sphere(5.2, '#d4d9e1', BX + 13, 0.2, BZ + 4, 1, 0.85, 1, 12, 8);
    bb.sphere(4.2, '#e4e8ee', BX - 11, 0.2, BZ + 7, 1, 0.85, 1, 12, 8);
    bb.beam(BX + 6.2, 2.2, BZ + 1.5, BX + 9.5, 2.2, BZ + 3.2, 1.3, '#b0b7c2');
    bb.beam(BX - 6.2, 1.8, BZ + 2.6, BX - 8.4, 1.8, BZ + 5.5, 1.1, '#b0b7c2');
    for (let k = 0; k < 5; k++) {
      const px = BX - 20 + k * 4.2;
      bb.beam(px, 0.4, BZ - 11, px + 2.0, 3.0, BZ - 8, 0.2, '#9aa2ae');
      bb.box(3.8, 0.14, 2.7, '#254f8a', px + 1.5, 3.2, BZ - 6.8, -0.32, 0, 0);
    }
    for (let k = 0; k < 4; k++) {
      bb.box(2.9, 0.6, 2.9, '#c9ced9', BX - 9 + k * 3.6, 2.2, BZ - 4.5, 0, 0.3, 0);
      bb.cyl(0.75, 0.75, 0.36, 8, k % 2 ? '#f2a33a' : '#5b8de0', BX - 9 + k * 3.6, 2.75, BZ - 4.5);
    }
    // big satellite dish
    bb.beam(BX - 3, 0, BZ - 12, BX - 3, 7, BZ - 12, 0.4, '#9aa2ae');
    bb.torus(3.4, 0.55, '#dfe3ea', BX - 3, 8.2, BZ - 12, 0.8, 0.3, 0, 5, 16);
    bb.cyl(0.25, 0.35, 2.4, 6, '#9aa2ae', BX - 3, 8.2, BZ - 12, 0.8, 0, 0);
    group.add(bb.mesh('moon-base', vcMaterial(), true, true));
    group.add(kit.createSandPatch(BX, BZ, 22, '#747782', 613));
  }

  // Beacon lights beside the circuit
  for (let s = 60; s < track.length; s += 160) {
    for (const side of [-1, 1]) {
      const p = track.poseAt(s + (side > 0 ? 80 : 0), side * (kit.WALL_OFFSET + 1.8));
      const y = p.y ?? 0;
      if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 1.4) continue;
      body.cyl(0.12, 0.18, 3.8, 5, '#8f949e', p.x, y + 1.9, p.z);
      emis.sphere(0.52, '#ff5b45', p.x, y + 4.05, p.z, 1, 1, 1, 6, 4);
    }
  }
  // Rover track trails on the surface
  for (let i = 0; i < 5; i++) {
    const p = track.poseAt(rand() * track.length, 40 + rand() * 30);
  }
  group.add(body.mesh('moon-poles', vcMaterial(), true, true));
  group.add(emis.mesh('moon-beacons', new T.MeshBasicMaterial({ vertexColors: true }), false, false));

  return { coast };
}
