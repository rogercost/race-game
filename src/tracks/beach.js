// Boardwalk Beach — a sunny seaside circuit with a long wooden boardwalk
// section, pier, palms, umbrellas, lifeguard towers and rolling ocean surf.
import * as THREE from 'three';
import { ROAD_HALF_WIDTH } from '../trackData.js';
import {
  createBuilder, vcMaterial, addLand, scatterSpots, instancedMesh,
  palmTrunkGeo, palmLeavesGeo, jitterRockGeo, addPixelSign, TAU,
} from './drop1Kit.js';

const controlPoints = [
  [-110, -118], [-98.1, -118], [-86.1, -118], [-74.5, -115.7], [-65.6, -107.8], [-62.3, -96.4], [-62.1, -84.4], [-62.1, -72.4],
  [-62.1, -60.5], [-62.1, -48.5], [-61.4, -36.5], [-54.9, -26.6], [-44, -22.1], [-32.5, -24.5], [-24.3, -33], [-22.1, -44.6],
  [-22.1, -56.6], [-22.1, -68.6], [-22.1, -80.6], [-22.1, -92.6], [-20.4, -104.4], [-13.1, -113.7], [-2, -117.9], [9.7, -120.1],
  [21.2, -122.8], [32.8, -119.8], [44.5, -117.8], [55.9, -114.2], [67.7, -113.6], [79, -117.4], [91, -118], [103, -118],
  [115, -117.6], [126.2, -113.5], [135.1, -105.6], [140.6, -95], [141.9, -83.2], [141.9, -71.2], [141.9, -59.2], [141.6, -47.2],
  [136.9, -36.3], [132.9, -25.1], [134.6, -13.4], [140.4, -2.9], [142.1, 8.9], [145.9, 20.3], [146.9, 32.1], [143.1, 43.4],
  [141.9, 55.3], [141.9, 67.3], [141.9, 79.3], [141.4, 91.3], [136.8, 102.2], [128, 110.2], [116.7, 113.9], [104.7, 114],
  [92.7, 114], [80.7, 114], [68.7, 114], [56.7, 114], [45, 116.2], [34.5, 121.9], [22.6, 122.8], [11.8, 118],
  [0.6, 114.1], [-11.2, 112.1], [-22.6, 108.8], [-34.4, 110.8], [-45.8, 114], [-57.8, 114], [-69.8, 114], [-81.8, 114],
  [-93.8, 114], [-105.8, 114], [-117.6, 111.9], [-127.8, 105.6], [-134.9, 96], [-137.9, 84.5], [-138.1, 72.5], [-138.1, 60.5],
  [-138.1, 48.5], [-140.4, 36.9], [-146.1, 26.4], [-146.9, 14.5], [-141.9, 3.7], [-138.1, -7.6], [-136.1, -19.3], [-132.9, -30.8],
  [-134.9, -42.5], [-138.1, -54], [-138.1, -66], [-138.1, -78], [-138.1, -89.9], [-135.6, -101.6], [-128.4, -111.1], [-118, -116.8],
];

export default {
  id: 'beach',
  name: 'Boardwalk Beach',
  themeLabel: 'Drop 1 · Seaside',
  shortLabel: 'Boardwalk Beach',
  collection: 'drop1',
  blurb: 'A bright beach circuit with a wooden boardwalk straight, pier, palms and rolling surf.',
  seed: 20261226,
  controlPoints,
  viaduct: false,
  palette: {
    sky: '#87d5f4',
    fog: { color: '#c4e8f4', near: 300, far: 860 },
    hemi: { sky: '#f2fbff', ground: '#c9a86a', intensity: 1.38 },
    sun: { color: '#fff4dc', intensity: 2.8 },
    offroadLabel: 'SAND',
    track: {
      asphalt: '#5c616c',
      runoffA: '#f1dca6',
      runoffB: '#e8d097',
      edgeLine: '#fff8e8',
      cream: '#fff8e8',
      wallPattern: ['#fff8e8', '#31a7b8', '#fff8e8', '#f28b6b', '#fff8e8', '#f6c64a', '#fff8e8', '#31a7b8', '#fff8e8', '#f28b6b'],
      wallInner: '#f4eedf',
      wallOuter: '#d9cfbb',
      checkerDark: '#2f3a4a',
      postA: '#f28b6b',
      postB: '#fff8e8',
      finial: '#f6c64a',
      flagColors: ['#31a7b8', '#fff8e8', '#f28b6b', '#f6c64a', '#7fd0c4'],
    },
    minimap: {
      bg: 'rgba(190, 228, 242, 0.86)',
      land: '#efd79f',
      shoulder: '#f1dca6',
      road: '#5c616c',
      start: '#fff8e8',
    },
  },
  camera: { menuFocus: { x: 4, z: -36 }, menuRadius: 212, menuHeight: 148 },
  buildWorld(track, kit) {
    return buildBeachWorld(track, kit);
  },
};

function buildBeachWorld(track, kit) {
  const T = kit.THREE;
  const group = kit.group;
  const rand = kit.rand;
  const MIN = kit.MIN_FROM_TRACK;

  // Ocean + sandy island
  const water = kit.createWaterPlane({
    size: 1400, segments: 44, colorA: '#2aa9cf', colorB: '#1f93ba', y: -2.9, amplitude: 0.8,
  });
  group.add(water.mesh);
  const land = kit.createLandmass(track, {
    margin: 29, marginWaves: 5.2, topColor: '#f0d9a2', capBand: '#e8c98a',
    rockBand: '#d9b074', rockDark: '#c79c62', cliffDrop: -7.5, capHeight: -1.6, cliffOut: 2.2, seed: 808,
  });
  group.add(land.group);
  kit.setCoast(land.coast);
  const coast = land.coast;

  // Shore foam ring hugging the beach
  {
    const fb = createBuilder(kit);
    const cx = track.bounds.centerX, cz = track.bounds.centerZ;
    for (let i = 0; i < coast.length; i++) {
      const a = coast[i], b = coast[(i + 1) % coast.length];
      const da = Math.hypot(a.x - cx, a.z - cz) || 1, db = Math.hypot(b.x - cx, b.z - cz) || 1;
      const a2 = { x: a.x + ((a.x - cx) / da) * 3.6, z: a.z + ((a.z - cz) / da) * 3.6 };
      const b2 = { x: b.x + ((b.x - cx) / db) * 3.6, z: b.z + ((b.z - cz) / db) * 3.6 };
      const chunks = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 7));
      for (let c = 0; c < chunks; c++) {
        if ((i + c) % 3 === 0) continue;
        const t0 = (c + 0.12) / chunks, t1 = (c + 0.82) / chunks;
        fb.beam(a2.x + (b2.x - a2.x) * t0, -2.15, a2.z + (b2.z - a2.z) * t0,
          a2.x + (b2.x - a2.x) * t1, -2.15, a2.z + (b2.z - a2.z) * t1, 0.34, '#f4fbff');
      }
    }
    group.add(fb.mesh('shore-foam', vcMaterial(), false, false));
  }

  // --- Ground-level boardwalk around the U-shaped bay + decorative lagoon -----
  {
    const bb = createBuilder(kit);
    const planks = ['#c99a63', '#b88853', '#d4a771', '#ad7d4a'];
    const BOARD_START = 30, BOARD_END = 334;
    for (let s = BOARD_START; s <= BOARD_END; s += 1.0) {
      const p = track.poseAt(s, 0);
      bb.box(ROAD_HALF_WIDTH * 2 + 0.4, 0.035, 0.96, planks[Math.floor(s) % 4], p.x, 0.05, p.z, 0, p.heading, 0);
    }
    // Wooden rope fence just outside the normal barriers along the boardwalk.
    for (const side of [-1, 1]) {
      let prev = null;
      for (let s = BOARD_START + 3; s <= BOARD_END - 3; s += 5.5) {
        const p = track.poseAt(s, side * (kit.WALL_OFFSET + 1.8));
        bb.box(0.28, 1.5, 0.28, '#f4efe2', p.x, 0.75, p.z, 0, p.heading, 0);
        bb.box(0.4, 0.16, 0.4, '#f6c64a', p.x, 1.56, p.z, 0, p.heading, 0);
        if (prev) {
          bb.beam(prev.x, 1.26, prev.z, p.x, 1.26, p.z, 0.14, '#f7f3e8');
          bb.beam(prev.x, 0.72, prev.z, p.x, 0.72, p.z, 0.1, '#e8e0cf');
        }
        prev = p;
      }
    }
    // Entrance portal frames at the boardwalk ends.
    for (const s of [BOARD_START - 2, BOARD_END + 2]) {
      const pose = track.poseAt(s, 0);
      const gateLat = kit.WALL_OFFSET + 1.7;
      for (const lat of [-gateLat, gateLat]) {
        const p = track.poseAt(s, lat);
        bb.box(0.46, 5.2, 0.46, '#f4efe2', p.x, 2.6, p.z, 0, pose.heading, 0);
        bb.box(0.6, 0.6, 0.6, '#f6c64a', p.x, 5.4, p.z);
      }
      const L = track.poseAt(s, -gateLat);
      const R = track.poseAt(s, gateLat);
      bb.beam(L.x, 4.85, L.z, R.x, 4.85, R.z, 0.52, '#31a7b8');
      bb.beam(L.x, 5.28, L.z, R.x, 5.28, R.z, 0.24, '#f4efe2');
    }
    group.add(bb.mesh('boardwalk', vcMaterial(), true, true));

    // Shallow lagoon pools inside the U-shaped bay, safely between the barriers.
    for (const [z, seed] of [[-100, 861], [-82, 862], [-64, 863]]) {
      const rim = kit.createSandPatch(-42, z, 6.2, '#e2c88e', seed);
      rim.position.y = 0.018;
      group.add(rim);
      const pool = kit.createSandPatch(-42, z, 4.9, '#3fa9cc', seed + 10);
      pool.position.y = 0.026;
      group.add(pool);
      const pool2 = kit.createSandPatch(-42, z, 2.8, '#67c4df', seed + 20);
      pool2.position.y = 0.032;
      group.add(pool2);
    }
  }

  // --- Big pier reaching into the ocean (east side) --------------------------
  {
    const pb = createBuilder(kit);
    const z0 = 12, xStart = 158, xEnd = 252;
    const planks = ['#c99a63', '#b88853', '#d4a771'];
    for (let x = xStart; x <= xEnd; x += 1.25) {
      pb.box(1.12, 0.2, 8.4, planks[Math.floor(x * 1.3) % 3], x, 0.75, z0);
    }
    for (let x = xStart; x <= xEnd; x += 9.5) {
      for (const dz of [-3.6, 3.6]) {
        pb.cyl(0.3, 0.38, 6.0, 7, '#7a5a3c', x, -1.2, z0 + dz);
        pb.cyl(0.36, 0.36, 0.4, 7, '#5c4230', x, 0.45, z0 + dz);
      }
    }
    for (const dz of [-4.0, 4.0]) {
      for (let x = xStart; x <= xEnd; x += 4.2) pb.box(0.22, 1.5, 0.22, '#f4efe2', x, 1.55, z0 + dz);
      pb.beam(xStart, 2.22, z0 + dz, xEnd, 2.22, z0 + dz, 0.16, '#f7f3e8');
      pb.beam(xStart, 1.2, z0 + dz, xEnd, 1.2, z0 + dz, 0.12, '#e8e0cf');
    }
    // big pavilion with blue roof + sign
    const PX = xEnd - 8;
    pb.box(12, 4.4, 8.0, '#f4e6c8', PX, 3.1, z0);
    pb.box(13.8, 0.6, 9.8, '#f28b6b', PX, 5.6, z0);
    pb.cone(8.4, 3.4, 4, '#31a7b8', PX, 7.6, z0, 0, Math.PI / 4, 0);
    pb.box(2.4, 2.9, 0.25, '#2f5a6e', PX, 2.3, z0 + 4.15);
    for (const dx of [-4.2, 4.2]) {
      pb.box(2.4, 1.9, 0.25, '#8fd0e8', PX + dx, 3.2, z0 + 4.12);
    }
    // benches & lamps
    for (let k = 0; k < 5; k++) {
      pb.box(2.4, 0.18, 0.7, '#a9744a', xStart + 18 + k * 15, 1.28, z0 + (k % 2 ? 2.8 : -2.8));
      pb.box(2.4, 0.62, 0.16, '#a9744a', xStart + 18 + k * 15, 1.55, z0 + (k % 2 ? 3.1 : -3.1));
    }
    group.add(pb.mesh('pier', vcMaterial(), true, true));

    // Ferris wheel on the pier deck (animated) at the far end
    const frameB = createBuilder(kit);
    const WX = xEnd - 22, WY = 12.5, WZ = z0;
    for (const sx of [-1, 1]) {
      frameB.beam(WX + sx * 5.5, 0.9, WZ - 2.6, WX + sx * 0.5, WY, WZ - 0.8, 0.45, '#f1ede4');
      frameB.beam(WX + sx * 5.5, 0.9, WZ + 2.6, WX + sx * 0.5, WY, WZ + 0.8, 0.45, '#f1ede4');
    }
    frameB.box(2.4, 2.4, 3.0, '#3a4450', WX, WY, WZ);
    group.add(frameB.mesh('ferris-frame', vcMaterial(), true, true));
    const wheelB = createBuilder(kit);
    const WR = 8.5;
    for (let k = 0; k < 16; k++) {
      const a0 = (k / 16) * TAU, a1 = ((k + 1) / 16) * TAU;
      wheelB.beam(Math.cos(a0) * WR, Math.sin(a0) * WR, 0, Math.cos(a1) * WR, Math.sin(a1) * WR, 0, 0.26, '#f4f1e8', 0.36);
      wheelB.beam(0, 0, 0, Math.cos(a0) * WR, Math.sin(a0) * WR, 0, 0.15, '#dfe4ea');
      wheelB.box(1.2, 1.2, 1.6, ['#e8483f', '#f6c233', '#2f7fd1', '#22b3a3'][k % 4], Math.cos(a0) * WR, Math.sin(a0) * WR, 0);
    }
    const wheel = wheelB.mesh('ferris-wheel', vcMaterial(), true, true);
    wheel.position.set(WX, WY, WZ);
    group.add(wheel);
    kit.onUpdate((dt) => { wheel.rotation.z += dt * 0.28; });
    addPixelSign(frameB, 'BOARDWALK', {
      x: PX, y: 11.2, z: z0 - 4.9, yaw: Math.PI, pixel: 0.55, color: '#ffe066',
      depth: 0.32, backing: '#1f5a6e', backingColor: '#164454', margin: 0.5,
    });
  }

  // --- Bigger palms ----------------------------------------------------------
  const palmSpots = scatterSpots(kit, coast, 92, { minTrack: MIN + 5.5, minCoast: 3, clearance: 5.0, tries: 260 });
  const palm = palmTrunkGeo();
  const trunkItems = palmSpots.map((p, i) => ({ x: p.x, z: p.z, ry: i * 1.7, s: 1.15 + (i % 5) * 0.16, y: 0.02 }));
  const leafItems = trunkItems.filter((_, i) => i % 6 !== 5).map((it) => ({ ...it }));
  group.add(instancedMesh(palm.geo, trunkItems, new T.MeshLambertMaterial({ color: '#9a7550', flatShading: true }), { name: 'palm-trunks' }));
  const leafMesh = instancedMesh(palmLeavesGeo(palm.top), leafItems, new T.MeshLambertMaterial({ color: '#3f9a52', flatShading: true }), { name: 'palm-leaves' });
  group.add(leafMesh);

  // --- Bigger lifeguard towers, umbrellas, towels, surfboards, sandcastles ---
  const bg = createBuilder(kit);
  const umbrellaColors = ['#f25f5c', '#f6c64a', '#31a7b8', '#ff8a4c', '#f47ea5', '#5ac18e'];
  for (const s of [70, 500, 740]) {
    const p = track.poseAt(s, kit.WALL_OFFSET + 12 + rand() * 2);
    const lift = 3.4;
    for (const sx of [-1.9, 1.9]) for (const sz of [-1.9, 1.9]) bg.box(0.36, lift, 0.36, '#f4efe2', p.x + sx, lift / 2, p.z + sz);
    bg.box(5.4, 0.4, 5.4, '#f4efe2', p.x, lift + 0.2, p.z);
    bg.box(4.4, 3.1, 4.4, '#f28b6b', p.x, lift + 1.95, p.z);
    bg.box(5.0, 0.38, 5.0, '#fff8e8', p.x, lift + 3.7, p.z);
    bg.box(3.2, 1.3, 0.22, '#2f5a6e', p.x, lift + 2.25, p.z + 2.25);
    bg.beam(p.x, lift + 3.8, p.z, p.x + 0.1, lift + 7.4, p.z, 0.18, '#f4efe2');
    bg.box(2.4, 1.3, 0.14, '#f6c64a', p.x + 1.3, lift + 6.8, p.z);
    // ramp stairs
    for (let k = 0; k < 5; k++) bg.box(2.0, 0.28, 0.5, '#f4efe2', p.x - 2.0, lift - k * 0.62, p.z + 3.2 + k * 0.55);
    group.add(kit.createSandPatch(p.x, p.z, 12, '#f4e2b4', 500 + s));
  }
  const umbrellaSpots = scatterSpots(kit, coast, 76, { minTrack: MIN + 4.4, minCoast: 2.6, clearance: 3.6, tries: 320 });
  const umbrellas = [];
  const cones = [];
  for (let i = 0; i < umbrellaSpots.length; i++) {
    const p = umbrellaSpots[i];
    const col = umbrellaColors[i % umbrellaColors.length];
    const sc = 1.15 + rand() * 0.6;
    bg.cyl(0.1, 0.13, 3.8 * sc, 5, '#f4efe2', p.x, 1.9 * sc, p.z);
    umbrellas.push({ x: p.x, y: 3.75 * sc, z: p.z, ry: rand() * TAU, s: sc * 1.25, color: col });
    umbrellas.push({ x: p.x, y: 4.03 * sc, z: p.z, ry: rand() * TAU, s: sc * 0.62, color: '#fff8e8' });
    const ta = rand() * TAU;
    bg.box(2.7, 0.07, 1.35, i % 2 ? '#fff8e8' : '#31a7b8', p.x + Math.cos(ta) * 2.8, 0.07, p.z + Math.sin(ta) * 2.8, 0, ta, 0);
  }
  group.add(instancedMesh(new T.ConeGeometry(1.95, 0.8, 10), umbrellas, new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), { name: 'beach-umbrellas' }));
  // surfboards, giant beach ball, sandcastle
  for (let i = 0; i < 18; i++) {
    const p = track.poseAt(rand() * track.length, (rand() < 0.5 ? -1 : 1) * (kit.WALL_OFFSET + 3.3 + rand() * 3));
    if (kit.distToCenterline(track, p.x, p.z) < MIN + 2.5) continue;
    const y = p.y ?? 0;
    bg.box(0.85, 0.16, 3.2, ['#f6c64a', '#31a7b8', '#f25f5c', '#fff8e8'][i % 4], p.x, y + 0.65, p.z, 0.18, rand() * TAU, 0);
  }
  for (const [cx, cz] of [[-20, -52], [66, -38], [-92, 58], [30, 58]]) {
    const n = track.nearest(cx, cz);
    if (Math.hypot(n.cx - cx, n.cz - cz) < 22) continue;
    bg.box(4.2, 1.6, 4.2, '#d9b777', cx, 0.8, cz, 0, 0.3, 0);
    bg.box(2.3, 1.4, 2.3, '#e2c286', cx + 0.3, 2.2, cz - 0.2, 0, 0.5, 0);
    for (const [sx, sz] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) bg.cone(0.58, 1.3, 5, '#d9b777', cx + sx, 2.1, cz + sz);
    for (const [sx, sz] of [[-1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]]) bg.box(0.8, 0.7, 0.8, '#c9a25f', cx + sx, 2.4, cz + sz, 0, 0.4, 0);
    bg.cyl(0.08, 0.08, 1.7, 5, '#f4efe2', cx, 3.7, cz);
    bg.box(1.2, 0.6, 0.08, '#f25f5c', cx + 0.62, 4.25, cz);
  }
  group.add(bg.mesh('beach-props', vcMaterial(), true, true));

  // --- Rocks, sailboats, seagulls -------------------------------------------
  const rockGeo = jitterRockGeo(kit, 1, 808, 0.28);
  const rockSpots = scatterSpots(kit, coast, 42, { minTrack: MIN + 5.5, minCoast: 0.8, clearance: 3.0, tries: 170 });
  const rocks = rockSpots.map((p, i) => ({
    x: p.x, y: 0.3, z: p.z, ry: i * 1.3, s: 1.2 + (i % 4) * 0.65,
    sy: 0.6 + (i % 3) * 0.16, color: ['#b9a58a', '#a8947b', '#c9b69c'][i % 3],
  }));
  group.add(instancedMesh(rockGeo, rocks, new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), { name: 'shore-rocks' }));

  const boats = [];
  const boatCols = ['#fff8e8', '#f28b6b', '#31a7b8', '#f6c64a'];
  for (let i = 0; i < 6; i++) {
    const bb2 = createBuilder(kit);
    const col = boatCols[i % 4];
    bb2.box(3.2, 0.8, 8.4, col, 0, 0.5, 0);
    bb2.box(2.4, 0.5, 5.8, '#8a6a46', 0, 1.05, 0);
    bb2.cyl(0.11, 0.14, 8.4, 5, '#7a5a3c', 0, 5.0, 0.5);
    bb2.box(0.16, 6.0, 3.8, '#fff8e8', 0, 5.1, -1.1);
    bb2.box(0.18, 4.2, 2.6, col, 0, 4.2, 1.8);
    const boat = bb2.mesh('sailboat', vcMaterial(), true, false);
    const a = (i / 6) * TAU + 0.4;
    const rad = 288 + (i % 2) * 36;
    boat.position.set(Math.cos(a) * rad, -2.2, Math.sin(a) * rad);
    boat.userData = { a, rad, speed: 0.018 + i * 0.003 };
    group.add(boat);
    boats.push(boat);
  }
  // seagulls circling overhead
  const gulls = [];
  for (let i = 0; i < 7; i++) {
    const gb = createBuilder(kit);
    gb.box(0.2, 0.12, 0.9, '#ffffff', 0, 0, 0);
    gb.box(1.7, 0.1, 0.35, '#f4f7fa', -1.0, 0.1, 0, 0, 0, 0.35);
    gb.box(1.7, 0.1, 0.35, '#f4f7fa', 1.0, 0.1, 0, 0, 0, -0.35);
    gb.box(0.14, 0.12, 0.3, '#f2a53a', 0, 0, 0.55);
    const gull = gb.mesh('gull', vcMaterial(), false, false);
    gull.userData = { r: 40 + rand() * 70, cx: (rand() - 0.5) * 120, cz: (rand() - 0.5) * 120, h: 20 + rand() * 14, speed: 0.25 + rand() * 0.2, phase: rand() * TAU };
    group.add(gull);
    gulls.push(gull);
  }

  kit.onUpdate((dt, time) => {
    water.update(time);
    for (const b of boats) {
      const d = b.userData;
      const a = d.a + time * d.speed;
      b.position.x = Math.cos(a) * d.rad;
      b.position.z = Math.sin(a) * d.rad;
      b.position.y = -2.2 + Math.sin(time * 1.4 + d.a) * 0.24;
      b.rotation.y = -a + Math.PI / 2 + Math.sin(time * 0.7) * 0.06;
      b.rotation.z = Math.sin(time * 1.1 + d.a) * 0.06;
    }
    for (const g of gulls) {
      const d = g.userData;
      const a = time * d.speed + d.phase;
      g.position.set(d.cx + Math.cos(a) * d.r, d.h + Math.sin(time * 1.6 + d.phase) * 1.2, d.cz + Math.sin(a) * d.r);
      g.rotation.y = -a;
      g.rotation.z = Math.sin(time * 5 + d.phase) * 0.25;
    }
  });

  return { coast };
}
