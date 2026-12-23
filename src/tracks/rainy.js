// Rainy Village — a tight old-town circuit winding through a cozy village in
// steady rain: wet streets, puddles, glowing lamps, cottages and a clock tower.
import * as THREE from 'three';
import {
  createBuilder, vcMaterial, addLand, addWideGround, scatterSpots, addTreeScatter,
  instancedMesh, roundCanopyGeo, TAU,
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
  blurb: 'Splash through wet cobbled streets in a cozy little village under steady rain.',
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

  // cobbled squares & lanes around the village centre
  for (const [x, z, r, seed] of [[-5, -8, 36, 701], [-10, 42, 23, 702], [65, 25, 16, 703]]) {
    group.add(kit.createSandPatch(x, z, r, '#8f979c', seed));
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
    // gable roof added separately so it can be scaled with the church group
    const bld = createBuilder(kit);
    bld.box(11, 7.8, 21, STONE, 0, 3.9, 0);
    // weathered buttresses along the nave
    for (const z of [-8, -3, 2, 7]) {
      for (const sx of [-1, 1]) {
        bld.box(1.2, 6.4, 1.6, STONE_D, sx * 5.9, 3.2, z);
        bld.cone(0.9, 1.6, 4, STONE_D, sx * 5.9, 7.1, z, 0, Math.PI / 4, 0);
      }
    }
    // tower at the south front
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
    // clock faces on 4 sides
    for (const [dx, dz, ry] of [[0, 4.16, 0], [0, -4.16, Math.PI], [4.16, 0, Math.PI / 2], [-4.16, 0, -Math.PI / 2]]) {
      bld.box(2.9, 2.9, 0.22, '#3c4652', CX + dx, 19.5, TZ + dz, 0, ry, 0);
      bld.box(2.3, 2.3, 0.26, '#f4f1e4', CX + dx, 19.5, TZ + dz, 0, ry, 0);
      bld.box(0.16, 1.2, 0.3, '#252f38', CX + dx, 19.9, TZ + dz + (dz >= 0 ? 0.05 : -0.05), 0, ry, 0);
      bld.box(0.95, 0.16, 0.3, '#252f38', CX + dx + 0.35, 19.5, TZ + dz + (dz >= 0 ? 0.05 : -0.05), 0, ry, 0);
    }
    // tall glowing arched windows along the nave
    for (let k = 0; k < 5; k++) {
      for (const sx of [-5.55, 5.55]) {
        bld.box(0.2, 3.8, 1.6, '#39424c', sx, 4.8, -7.5 + k * 3.9);
        bld.box(0.25, 3.1, 1.2, WARM, sx, 4.8, -7.5 + k * 3.9);
      }
    }
    // big arched door + rose window
    bld.box(2.8, 4.6, 0.25, '#4a3324', CX, 2.4, TZ + 4.12);
    bld.box(2.2, 3.9, 0.3, '#855a36', CX, 2.3, TZ + 4.14);
    bld.cyl(1.45, 1.45, 0.2, 12, '#f4f1e4', CX, 11.4, TZ + 4.12, Math.PI / 2, 0, 0);
    glow.cyl(1.05, 1.05, 0.26, 12, '#ffdf9a', CX, 11.4, TZ + 4.16, Math.PI / 2, 0, 0);
    // clock hands glow slightly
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
  const houseSpots = scatterSpots(kit, coast, 34, {
    minTrack: MIN + 9.5, minCoast: 3.2, clearance: 14.5,
    avoid: [{ x: -5, z: -6, r: 32 }, { x: -10, z: 42, r: 23 }], minAvoid: 2, tries: 420,
  });
  const wallCols = ['#efe7d8', '#e6d7bd', '#d9dcd8', '#f0dfc4', '#cfd8dd', '#e8cfb5', '#e9e2d4'];
  const roofCols = ['#7a4a3d', '#55606c', '#4c5a66', '#8a533f', '#606a73', '#6f4a44'];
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
    house.position.set(p.x, 0, p.z);
    house.rotation.y = Math.atan2(near.cx - p.x, near.cz - p.z) + (rand() - 0.5) * 0.18;
    group.add(house);
    group.add(kit.createSandPatch(p.x, p.z, 6.6, '#90989c', 720 + i));
    // half-timber facade accent + door lantern + flower box
    const hy = Math.atan2(near.cx - p.x, near.cz - p.z);
    const fx = p.x + Math.sin(hy) * (d / 2 + 0.1);
    const fz = p.z + Math.cos(hy) * (d / 2 + 0.1);
    body.box(0.16, h * 0.8, 0.16, '#4a3a2c', fx - Math.cos(hy) * w * 0.35, h * 0.5, fz + Math.sin(hy) * w * 0.35);
    body.box(0.16, h * 0.8, 0.16, '#4a3a2c', fx + Math.cos(hy) * w * 0.35, h * 0.5, fz - Math.sin(hy) * w * 0.35);
    const lx = p.x + Math.sin(hy) * (d / 2 + 1.8), lz = p.z + Math.cos(hy) * (d / 2 + 1.8);
    body.box(0.16, 2.3, 0.16, '#3d4650', lx, 1.15, lz);
    glow.sphere(0.36, '#ffe4a3', lx, 2.45, lz, 1, 1.1, 1, 6, 4);
  }

  // --- Bigger market square: fountain, well, awnings, lanterns ---------------
  {
    const sq = createBuilder(kit);
    const WX = -10, WZ = 42;
    // big fountain
    sq.cyl(5.6, 6.0, 0.85, 14, '#9aa0a2', WX, 0.42, WZ);
    sq.cyl(5.0, 5.0, 0.22, 14, '#3f6a7a', WX, 0.9, WZ);
    sq.cyl(1.5, 1.9, 2.4, 10, '#a9afb0', WX, 1.9, WZ);
    sq.cyl(2.7, 2.4, 0.34, 12, '#b8bec0', WX, 3.2, WZ);
    sq.cyl(2.3, 2.3, 0.2, 12, '#5f95a8', WX, 3.38, WZ);
    sq.cyl(0.45, 0.62, 1.7, 8, '#a9afb0', WX, 4.3, WZ);
    sq.cone(0.7, 1.1, 8, '#7d8588', WX, 5.6, WZ);
    // market stalls around the square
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
    }
    // glowing stone lanterns around the square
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
  // wooden fences along the lanes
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
  group.add(body.mesh('village-props', vcMaterial(), true, true));
  group.add(glow.mesh('village-glow', new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.94 }), false, false));

  // --- Trees ----------------------------------------------------------------
  const treeSpots = scatterSpots(kit, coast, 76, { minTrack: MIN + 7, minCoast: 3.5, clearance: 5.0, tries: 240,
    avoid: [{ x: -5, z: -10, r: 30 }, { x: -10, z: 42, r: 25 }], minAvoid: 1.2 });
  addTreeScatter(kit, group, treeSpots, {
    canopyGeos: [roundCanopyGeo()],
    colors: ['#4f7d52', '#5d8a5e', '#447049', '#6d976b'],
    name: 'rainy-trees', treeScale: [0.9, 1.4], baseScale: 2.65,
    trunkMat: new T.MeshLambertMaterial({ color: '#4f4038', flatShading: true }),
  });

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

  // distant mist banks around the landmass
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
