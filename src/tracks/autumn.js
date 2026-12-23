// Pumpkin Hollow — an orange autumn forest circuit carpeted with fallen leaves
// and plump pumpkins, with cozy cabins and giant harvest landmarks off the road.
import * as THREE from 'three';
import {
  createBuilder, vcMaterial, addLand, addWideGround, scatterSpots, addTreeScatter,
  instancedMesh, roundCanopyGeo, pineCanopyGeo, jitterRockGeo, addPixelSign, TAU,
} from './drop1Kit.js';

const controlPoints = [
  [182.3, 0], [178.1, 9.4], [176, 18.7], [176.3, 28.1], [178.4, 38.1], [181.1, 49], [182.8, 60.6], [181.7, 72.5],
  [176.3, 83.5], [166.3, 91.4], [153.7, 94], [141.6, 91.4], [131.5, 85.6], [122.8, 79.2], [114.3, 74], [105.4, 70.8],
  [95.4, 70], [84.5, 71.2], [73.2, 73.6], [62.1, 76], [51.5, 77.3], [41.8, 76.6], [32.8, 73.5], [24, 68.3],
  [14.8, 61.8], [5.1, 55.4], [-5.3, 50.5], [-16, 48.4], [-26.5, 49.6], [-36.4, 54.1], [-45.4, 61.1], [-53.7, 69.3],
  [-61.7, 77.2], [-70, 83.6], [-79.2, 87.7], [-89.3, 89], [-100.2, 87.9], [-111.5, 85.2], [-122.3, 81.6], [-131.9, 78.4],
  [-140.1, 76.3], [-147.4, 75.5], [-155.7, 75.3], [-165.8, 73.7], [-176.6, 69.3], [-186.1, 62.1], [-193, 52.9], [-196.2, 42.5],
  [-195.9, 31.4], [-192.6, 20.4], [-187.6, 9.9], [-182.3, 0], [-178.1, -9.4], [-176, -18.7], [-176.3, -28.1], [-178.4, -38.1],
  [-181.1, -49], [-182.8, -60.6], [-181.7, -72.5], [-176.3, -83.5], [-166.3, -91.4], [-153.7, -94], [-141.6, -91.4], [-131.5, -85.6],
  [-122.8, -79.2], [-114.3, -74], [-105.4, -70.8], [-95.4, -70], [-84.5, -71.2], [-73.2, -73.6], [-62.1, -76], [-51.5, -77.3],
  [-41.8, -76.6], [-32.8, -73.5], [-24, -68.3], [-14.8, -61.8], [-5.1, -55.4], [5.3, -50.5], [16, -48.4], [26.5, -49.6],
  [36.4, -54.1], [45.4, -61.1], [53.7, -69.3], [61.7, -77.2], [70, -83.6], [79.2, -87.7], [89.3, -89], [100.2, -87.9],
  [111.5, -85.2], [122.3, -81.6], [131.9, -78.4], [140.1, -76.3], [147.4, -75.5], [155.7, -75.3], [165.8, -73.7], [176.6, -69.3],
  [186.1, -62.1], [193, -52.9], [196.2, -42.5], [195.9, -31.4], [192.6, -20.4], [187.6, -9.9],
];

export default {
  id: 'autumn',
  name: 'Pumpkin Hollow',
  themeLabel: 'Drop 1 · Autumn Forest',
  shortLabel: 'Autumn Forest',
  collection: 'drop1',
  blurb: 'A glowing orange fall forest full of pumpkins, drifting leaves and cozy cabins.',
  seed: 20261225,
  controlPoints,
  palette: {
    sky: '#f2c18d',
    fog: { color: '#efcaa0', near: 270, far: 800 },
    hemi: { sky: '#ffe9c8', ground: '#8f5a30', intensity: 1.3 },
    sun: { color: '#ffd6a0', intensity: 2.7 },
    offroadLabel: 'LEAVES',
    track: {
      asphalt: '#5f5349',
      runoffA: '#d9893c',
      runoffB: '#c97731',
      edgeLine: '#ffe9c2',
      cream: '#fff1d6',
      wallPattern: ['#f0a23a', '#d95f2b', '#f0a23a', '#8a4b2a', '#f4c64e', '#d95f2b', '#f0a23a', '#6f7f3a', '#f4c64e', '#8a4b2a'],
      wallInner: '#e3b27a',
      wallOuter: '#b97b45',
      checkerDark: '#3b2a20',
      postA: '#d95f2b',
      postB: '#fff1d6',
      finial: '#f4c64e',
      flagColors: ['#e6752c', '#f4c64e', '#b8442a', '#fff1d6', '#d95f2b'],
    },
    minimap: {
      bg: 'rgba(247, 226, 190, 0.88)',
      land: '#d5964a',
      shoulder: '#dc9044',
      road: '#5f5349',
      start: '#fff1d6',
    },
  },
  camera: { menuFocus: { x: 18, z: -4 }, menuRadius: 225, menuHeight: 150 },
  buildWorld(track, kit) {
    return buildAutumnWorld(track, kit);
  },
};

function buildAutumnWorld(track, kit) {
  const T = kit.THREE;
  const group = kit.group;
  const rand = kit.rand;
  const MIN = kit.MIN_FROM_TRACK;
  const body = createBuilder(kit);
  const glow = createBuilder(kit);

  addLand(kit, group, track, {
    margin: 34, marginWaves: 4.4, topColor: '#c27c3c', capBand: '#d99a54',
    rockBand: '#a8683d', rockDark: '#8a5232', cliffDrop: -7, capHeight: -1.4, seed: 1024,
  });
  addWideGround(kit, group, { colorA: '#b9793c', colorB: '#a86a34', y: -2.5, seed: 45 });
  const coast = kit.coast;

  // --- Bigger leaf-carpet patches across the forest floor --------------------
  const leafTones = ['#e88a32', '#f2b441', '#d5622a', '#c94b2a', '#f4c85a', '#b8462a'];
  const placer = kit.placement(coast, []);
  for (let i = 0; i < 75; i++) {
    const p = placer.placePoint(MIN + 2, 2.6, 1.8, 0, 90);
    if (!p) continue;
    const patch = kit.createSandPatch(p.x, p.z, 2.2 + rand() * 4.0, leafTones[i % leafTones.length], 300 + i);
    if (kit.distToCenterline(track, patch.position.x, patch.position.z) > kit.WALL_OFFSET + 2) group.add(patch);
  }

  // --- Big red barn + giant pumpkin landmark in the central clearing --------
  const BARN = { x: 42, z: -16 }, PUMP = { x: 64, z: -2 };
  {
    const barn = kit.createGableBuilding({
      width: 17, height: 7.4, depth: 12.5, wall: '#a52f27', roof: '#4a3a33',
      trim: '#e8ded0', door: '#f0e6d2', windows: 3, roofHeight: 4.4, chimney: true,
    });
    barn.position.set(BARN.x, 0, BARN.z);
    barn.rotation.y = 0.35;
    group.add(barn);
    const bb = createBuilder(kit);
    // barn X trim, silo and weather vane
    for (const sx of [-1, 1]) {
      bb.box(0.35, 7.4, 0.25, '#f0e6d2', BARN.x + sx * 2.2, 4.2, BARN.z + 6.3, 0, 0.35, 0.55 * sx);
      bb.box(0.35, 7.4, 0.25, '#f0e6d2', BARN.x + sx * 2.2, 4.2, BARN.z + 6.3, 0, 0.35, -0.55 * sx);
    }
    bb.box(17.5, 0.35, 13, '#7a241e', BARN.x, 0.2, BARN.z, 0, 0.35, 0);
    bb.grid = null;
    const siloX = BARN.x - 12, siloZ = BARN.z - 4;
    bb.cyl(3.2, 3.4, 13, 12, '#c9c2b4', siloX, 6.5, siloZ);
    bb.cyl(3.32, 3.32, 0.35, 12, '#9c958a', siloX, 8.4, siloZ);
    bb.cyl(3.32, 3.32, 0.35, 12, '#9c958a', siloX, 4.6, siloZ);
    bb.cone(3.7, 3.0, 12, '#5c5047', siloX, 14.4, siloZ);
    bb.cyl(0.14, 0.18, 2.8, 6, '#d9a441', BARN.x, 14.9, BARN.z);
    bb.box(1.8, 0.9, 0.1, '#e0a53a', BARN.x + 0.8, 15.8, BARN.z, 0, 0.35, 0);
    // pumpkins by the barn door & big hay bales
    for (let k = 0; k < 7; k++) {
      bb.sphere(0.85 + rand() * 0.65, ['#e87a28', '#f2942e', '#d96220'][k % 3], BARN.x + 7 + k * 1.6, 0.7, BARN.z + 7.5 + (k % 2) * 1.2, 1, 0.8, 1, 8, 5);
      bb.cyl(0.14, 0.18, 0.5, 5, '#4f6e2e', BARN.x + 7 + k * 1.6, 1.45, BARN.z + 7.5 + (k % 2) * 1.2);
    }
    for (const [hx, hz] of [[BARN.x + 13, BARN.z - 5], [BARN.x + 15, BARN.z - 2], [BARN.x + 13, BARN.z + 1]]) {
      bb.cyl(1.15, 1.15, 2.2, 10, '#d9b45a', hx, 1.15, hz, 0, 0.3, Math.PI / 2);
      bb.cyl(1.17, 1.17, 0.24, 10, '#b8933f', hx, 1.15, hz, 0, 0.3, Math.PI / 2);
    }
    group.add(bb.mesh('autumn-barn-props', vcMaterial(), true, true));
    addPixelSign(glow, 'PUMPKIN', {
      x: BARN.x - 0.4, y: 9.9, z: BARN.z + 7.1, yaw: 0.35, pixel: 0.62, color: '#ffe066',
      depth: 0.35, backing: '#3a2018', backingColor: '#2a1610', margin: 0.6,
    });
    group.add(kit.createSandPatch(BARN.x, BARN.z, 26, '#d9a660', 401));

    // The Great Pumpkin: a huge 12-foot pumpkin with a curly stem
    const gp = createBuilder(kit);
    gp.sphere(6.2, '#e87522', PUMP.x, 4.6, PUMP.z, 1, 0.78, 1, 14, 10);
    gp.sphere(5.6, '#f08a2c', PUMP.x - 1.2, 4.4, PUMP.z + 1.0, 1, 0.8, 0.9, 12, 9);
    gp.sphere(5.4, '#d9621e', PUMP.x + 1.6, 4.5, PUMP.z - 1.0, 1, 0.8, 0.95, 12, 9);
    gp.cyl(0.75, 1.25, 3.4, 7, '#5c7030', PUMP.x, 9.9, PUMP.z, 0.2, 0.2, -0.25);
    gp.beam(PUMP.x, 11.2, PUMP.z, PUMP.x + 1.8, 12.0, PUMP.z + 0.6, 0.6, '#5c7030');
    gp.ico(2.0, '#6f8a3a', PUMP.x + 3.6, 2.0, PUMP.z + 2.6, 1.6, 0.4, 1.2, 0.5);
    group.add(gp.mesh('great-pumpkin', vcMaterial(), true, true));
    group.add(kit.createSandPatch(PUMP.x, PUMP.z, 12, '#c98a45', 402));

    // Giant scarecrow standing guard
    const sc = createBuilder(kit);
    const sx = 26, sz = 2;
    sc.beam(sx - 3.2, 4.6, sz, sx + 3.2, 4.6, sz, 0.34, '#6f4a2d');
    sc.box(0.34, 8.2, 0.34, '#6f4a2d', sx, 4.1, sz);
    sc.box(4.2, 4.4, 1.2, '#c9583a', sx, 4.5, sz);
    sc.box(2.1, 1.8, 1.8, '#e0a54a', sx, 8.3, sz);
    sc.cone(1.7, 1.7, 7, '#5a3d28', sx, 9.95, sz);
    sc.box(3.4, 0.5, 2.1, '#6f4a2d', sx, 9.0, sz);
    glow.box(0.5, 0.5, 0.3, '#ffcf70', sx - 0.55, 8.5, sz + 0.95);
    glow.box(0.5, 0.5, 0.3, '#ffcf70', sx + 0.55, 8.5, sz + 0.95);
    group.add(sc.mesh('giant-scarecrow', vcMaterial(), true, true));
  }

  // --- Bigger forest scatter -------------------------------------------------
  const cabinPositions = [];
  {
    const cabinPlacer = kit.placement(coast, [{ x: BARN.x, z: BARN.z, r: 26 }, { x: PUMP.x, z: PUMP.z, r: 16 }, { x: 26, z: 2, r: 10 }]);
    for (let i = 0; i < 4; i++) {
      const p = cabinPlacer.placePoint(MIN + 12, 4, 15, 2, 300);
      if (p) cabinPositions.push(p);
    }
  }
  const avoid = [
    { x: BARN.x, z: BARN.z, r: 28 }, { x: PUMP.x, z: PUMP.z, r: 18 }, { x: 26, z: 2, r: 12 },
    ...cabinPositions.map((c) => ({ x: c.x, z: c.z, r: 14 })),
  ];
  const roundSpots = scatterSpots(kit, coast, 205, { minTrack: MIN + 5.5, minCoast: 3.2, clearance: 4.6, avoid, minAvoid: 0.8, tries: 260 });
  const pineSpots = scatterSpots(kit, coast, 46, { minTrack: MIN + 8, minCoast: 4, clearance: 4.4, avoid, minAvoid: 1.0, tries: 200 });
  addTreeScatter(kit, group, roundSpots, {
    canopyGeos: [roundCanopyGeo()],
    colors: ['#e6752c', '#f2a23a', '#d9532c', '#f4c64e', '#b8442a', '#e88b34', '#c96528', '#f6b14c'],
    name: 'autumn-trees', treeScale: [0.95, 1.6], baseScale: 2.75,
    trunkMat: new T.MeshLambertMaterial({ color: '#5f3f2a', flatShading: true }),
  });
  addTreeScatter(kit, group, pineSpots, {
    canopyGeos: [pineCanopyGeo()],
    colors: ['#6f7f3a', '#8a8f3c', '#9a7440'],
    name: 'autumn-pines', treeScale: [0.9, 1.35], baseScale: 2.45,
    trunkMat: new T.MeshLambertMaterial({ color: '#553a28', flatShading: true }),
  });

  // --- Cabins, fences, pond, sign -------------------------------------------
  const cb = createBuilder(kit);
  for (let i = 0; i < cabinPositions.length; i++) {
    const c = cabinPositions[i];
    const house = kit.createGableBuilding({
      width: 8.6, height: 4.0, depth: 6.4, wall: i % 2 ? '#e8c58f' : '#d9a86c',
      roof: i % 2 ? '#8a3d28' : '#6f3a26', trim: '#9a7b5a', door: '#5a3a26', roofHeight: 2.4,
    });
    const near = track.nearest(c.x, c.z);
    house.position.set(c.x, 0, c.z);
    house.rotation.y = Math.atan2(near.cx - c.x, near.cz - c.z) + (rand() - 0.5) * 0.25;
    group.add(house);
    group.add(kit.createSandPatch(c.x, c.z, 11, '#d9a660', 410 + i));
    // glowing porch lantern
    const lx = c.x + Math.sin(house.rotation.y) * 4.6, lz = c.z + Math.cos(house.rotation.y) * 4.6;
    cb.box(0.16, 2.0, 0.16, '#4f3524', lx, 1.0, lz);
    glow.sphere(0.34, '#ffdf9a', lx, 2.15, lz, 1, 1.2, 1, 6, 4);
  }
  // wooden rail fences following selected stretches of road
  for (const [s0, len] of [[70, 20], [250, 18], [630, 22], [860, 18]]) {
    for (const side of [-1, 1]) {
      const lat = side * (kit.WALL_OFFSET + 2.2);
      for (let q = 0; q <= len; q += 2.6) {
        const p = track.poseAt(s0 + q, lat);
        if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 1.7) continue;
        const y = p.y ?? 0;
        cb.box(0.2, 1.25, 0.2, '#7a5638', p.x, y + 0.62, p.z);
        const p2 = track.poseAt(s0 + q + 2.6, lat);
        if (q + 2.6 <= len && kit.distToCenterline(track, p2.x, p2.z) > kit.WALL_OFFSET + 1.7) {
          cb.beam(p.x, y + 0.95, p.z, p2.x, (p2.y ?? 0) + 0.95, p2.z, 0.13, '#936b45');
          cb.beam(p.x, y + 0.5, p.z, p2.x, (p2.y ?? 0) + 0.5, p2.z, 0.11, '#7a5638');
        }
      }
    }
  }
  // small pond with reeds
  const pond = createBuilder(kit);
  const PX2 = -50, PZ2 = 6;
  pond.cyl(9.5, 10.2, 0.06, 16, '#6d7a4a', PX2, 0.02, PZ2);
  pond.cyl(7.4, 8.0, 0.07, 14, '#4d7a86', PX2, 0.03, PZ2);
  pond.cyl(4.0, 4.5, 0.08, 12, '#5f94a0', PX2, 0.04, PZ2);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    pond.beam(PX2 + Math.cos(a) * 7.5, 0.05, PZ2 + Math.sin(a) * 7.5, PX2 + Math.cos(a) * 7.8, 2.0, PZ2 + Math.sin(a) * 7.8, 0.12, '#7b8a45');
  }
  group.add(pond.mesh('autumn-pond', vcMaterial(), false, true));
  group.add(kit.createSandPatch(PX2, PZ2, 11, '#b98a55', 420));

  // --- Big pumpkins (instanced) ---------------------------------------------
  const pumpkinGeo = new THREE.SphereGeometry(1.25, 10, 7);
  const stemGeo = new THREE.CylinderGeometry(0.15, 0.22, 0.68, 6);
  const pumpkins = [];
  const sidePumpkins = [];
  for (let i = 0; i < 130; i++) {
    const p = kit.placement(coast, avoid).placePoint(MIN + 3.4, 2.6, 2.4, 0.2, 100);
    if (!p) continue;
    const s = 0.65 + rand() * 1.05;
    pumpkins.push({ x: p.x, y: 0.78 * s, z: p.z, ry: rand() * TAU, sx: s, sy: s * 0.78, sz: s, color: ['#e87a28', '#f2942e', '#d96220', '#f4a83a', '#e06a24'][i % 5] });
  }
  for (let i = 0; i < 44; i++) {
    const s = rand() * track.length;
    const side = rand() < 0.5 ? -1 : 1;
    const p = track.poseAt(s, side * (kit.WALL_OFFSET + 3.1 + rand() * 1.6));
    if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 2.4) continue;
    const sc = 0.75 + rand() * 0.85;
    sidePumpkins.push({ x: p.x, y: (p.y ?? 0) + 0.8 * sc, z: p.z, ry: rand() * TAU, sx: sc, sy: sc * 0.78, sz: sc, color: ['#e87a28', '#f2942e', '#d96220'][i % 3] });
  }
  const allPump = pumpkins.concat(sidePumpkins);
  group.add(instancedMesh(pumpkinGeo, allPump, new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), { name: 'pumpkins' }));
  const stems = allPump.map((p) => ({ x: p.x, y: p.y + 0.98 * p.sy, z: p.z, ry: p.ry, s: p.s }));
  group.add(instancedMesh(stemGeo, stems, new THREE.MeshLambertMaterial({ color: '#4f6e2e', flatShading: true }), { name: 'pumpkin-stems' }));

  // --- Fallen logs & stump clusters tucked into the open clearings ----------
  const trunkB = createBuilder(kit);
  const logPlacer = kit.placement(coast, avoid);
  for (let i = 0; i < 10; i++) {
    const p = logPlacer.placePoint(MIN + 7.0, 3.0, 5.5, 0.6, 140);
    if (!p) continue;
    const ang = rand() * TAU;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const len = 2.6 + rand() * 1.8;
    const oy = 0.82;
    const x0 = p.x - dx * len, z0 = p.z - dz * len;
    const x1 = p.x + dx * len, z1 = p.z + dz * len;
    trunkB.beam(x0, oy, z0, x1, oy, z1, 1.06, '#6b472c');
    for (const [ex, ez] of [[x0, z0], [x1, z1]]) {
      trunkB.cyl(0.58, 0.58, 0.18, 10, '#d9b27a', ex, oy, ez, 0, 0, Math.PI / 2);
      trunkB.cyl(0.4, 0.4, 0.2, 8, '#b98f5c', ex, oy, ez, 0, 0, Math.PI / 2);
    }
    for (const sgn of [-1, 1]) {
      trunkB.beam(p.x + dx * sgn * 0.7, oy + 0.3, p.z + dz * sgn * 0.7, p.x + dx * sgn * 0.7 - dz * 0.8, oy + 0.15, p.z + dz * sgn * 0.7 + dx * 0.8, 0.36, '#5c3d26');
    }
    trunkB.ico(0.85, '#e6752c', p.x + dx * 1.4 - dz * 1.2, oy + 0.75, p.z + dz * 1.4 + dx * 1.2, 1.4, 0.6, 1.4, ang);
    trunkB.ico(0.65, '#f4a23a', p.x - dx * 1.4 + dz * 1.2, oy + 0.65, p.z - dz * 1.4 - dx * 1.2, 1.3, 0.55, 1.3, ang + 0.6);
  }
  group.add(trunkB.mesh('fallen-logs', vcMaterial(), true, true));

  // --- Animated drifting autumn leaves --------------------------------------
  const leafGeo = new THREE.CircleGeometry(0.62, 5);
  leafGeo.rotateX(-Math.PI / 2);
  const leafMat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const leafCount = 260;
  const leafMesh = new T.InstancedMesh(leafGeo, leafMat, leafCount);
  leafMesh.name = 'falling-leaves';
  leafMesh.frustumCulled = false;
  const leafData = [];
  const dummy = new T.Object3D();
  const col = new T.Color();
  for (let i = 0; i < leafCount; i++) {
    const p = kit.placement(coast, []).placePoint(MIN, 1, 1, 0, 70) || { x: (rand() - 0.5) * 260, z: (rand() - 0.5) * 260 };
    leafData.push({
      bx: p.x, bz: p.z, y: rand() * 18, speed: 1.6 + rand() * 2.4,
      phase: rand() * TAU, drift: (rand() - 0.5) * 1.8, spin: 1 + rand() * 3.5,
      size: 0.8 + rand() * 1.0,
    });
    leafMesh.setColorAt(i, col.set(['#f4a23a', '#e6752c', '#f4c64e', '#d9532c', '#f6b85a'][i % 5]));
  }
  if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
  group.add(leafMesh);
  kit.onUpdate((dt, time) => {
    for (let i = 0; i < leafCount; i++) {
      const d = leafData[i];
      const y = 18 - ((time * d.speed + d.y) % 18);
      const x = d.bx + Math.sin(time * 0.7 + d.phase) * 2.8;
      const z = d.bz + Math.cos(time * 0.55 + d.phase) * 2.5;
      dummy.position.set(x, y, z);
      dummy.rotation.set(time * d.spin + d.phase, time * d.spin * 0.7, Math.sin(time + d.phase) * 0.8);
      dummy.scale.setScalar(d.size);
      dummy.updateMatrix();
      leafMesh.setMatrixAt(i, dummy.matrix);
    }
    leafMesh.instanceMatrix.needsUpdate = true;
  });

  // Wooden entrance sign: "PUMPKIN HOLLOW"
  {
    const sg = createBuilder(kit);
    const sx = 0, sz = 28;
    for (const dx of [-4.4, 4.4]) sg.box(0.4, 4.4, 0.4, '#6f4a2c', sx + dx, 2.2, sz);
    sg.box(10.4, 3.4, 0.4, '#8a5a32', sx, 4.8, sz);
    addPixelSign(glow, 'PUMPKIN', {
      x: sx, y: 5.5, z: sz + 0.3, yaw: 0, pixel: 0.42, color: '#fff0c0', depth: 0.2,
    });
    addPixelSign(glow, 'HOLLOW', {
      x: sx, y: 4.1, z: sz + 0.3, yaw: 0, pixel: 0.42, color: '#ffcf70', depth: 0.2,
    });
    group.add(sg.mesh('hollow-sign', vcMaterial(), true, true));
  }
  group.add(body.mesh('autumn-small-props', vcMaterial(), true, true));
  group.add(glow.mesh('autumn-glow', new T.MeshBasicMaterial({ vertexColors: true }), false, false));

  return { coast };
}
