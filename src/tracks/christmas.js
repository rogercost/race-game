// Merry Christmas! — a snowy holiday circuit with giant candy canes, decorated
// Christmas trees, gingerbread houses, presents, snowmen and Santa's sleigh.
import * as THREE from 'three';
import {
  createBuilder, vcMaterial, addLand, addWideGround, scatterSpots, addTreeScatter,
  instancedMesh, pineCanopyGeo, roundCanopyGeo, TAU,
} from './drop1Kit.js';

const controlPoints = [
  [-17.6, -135.9], [-5.7, -132.5], [6.2, -129.3], [18.2, -126.6], [30.6, -124.2], [43.4, -121.6], [56.2, -117.9], [68.3, -112.2],
  [79.1, -104.3], [88, -94.4], [94.8, -82.7], [99.6, -70.3], [103.2, -57.7], [106.3, -45.4], [109.6, -33.6], [113.4, -21.9],
  [117.6, -10], [121.7, 2.4], [124.7, 15.4], [125.5, 28.8], [123.8, 42.1], [119.1, 54.7], [111.9, 66], [103.1, 76],
  [93.4, 84.8], [83.7, 92.9], [74.4, 101], [65.5, 109.4], [56.6, 118.3], [47, 127.1], [36.2, 135], [24.2, 141.1],
  [11.2, 144.6], [-2.3, 144.9], [-15.5, 142.4], [-28, 137.6], [-39.6, 131.6], [-50.5, 125.2], [-61, 119.1], [-71.7, 113.3],
  [-82.8, 107.4], [-93.9, 100.7], [-104.5, 92.6], [-113.6, 82.6], [-120.2, 70.7], [-123.8, 57.6], [-124.2, 44.1], [-122.1, 30.9],
  [-118.4, 18.4], [-114.1, 6.6], [-109.7, -4.6], [-105.5, -15.9], [-101.1, -27.6], [-95.6, -39.4], [-88.3, -50.6], [-78.8, -60.3],
  [-67.2, -67.5], [-54.1, -71.3], [-40.4, -71.8], [-27.2, -69.4], [-15, -65.1], [-3.8, -59.9], [6.8, -54.4], [17.3, -48.7],
  [27.9, -42.5], [38.3, -34.8], [47.5, -25.1], [54.4, -13.2], [57.7, 0.4], [56.7, 14.3], [51.7, 27.2], [43.7, 38.1],
  [34.1, 46.8], [24.1, 54.8], [15, 62.3], [6.1, 68], [-4.4, 70.9], [-16.7, 69.2], [-28.7, 63], [-38.7, 53.7],
  [-46.3, 42.6], [-51.2, 30.2], [-53.7, 17.1], [-54.5, 3.9], [-54.6, -9.3], [-54.8, -22.1], [-55.7, -34.6], [-57.7, -47],
  [-60.5, -59.5], [-63.3, -72.2], [-65.3, -85.4], [-65.1, -98.9], [-61.8, -112.2], [-54.6, -124.3], [-43.5, -133.2], [-30.3, -136.9],
];

export default {
  id: 'christmas',
  name: 'Merry Christmas!',
  themeLabel: 'Drop 1 · Winter Holiday',
  shortLabel: 'Merry Christmas!',
  collection: 'drop1',
  blurb: 'A snowy Christmas circuit full of candy canes, decorated trees and Santa flying his sleigh!',
  seed: 20261225,
  controlPoints,
  innerBarriersOnly: true,
  railRide: true,
  elevation: { unit: 'm', keys: [[0, 0], [939.3, 0], [999.3, 7.5], [1194.3, 7.5], [1239.3, 0]] },
  palette: {
    sky: '#9ccfee',
    fog: { color: '#e2edf7', near: 290, far: 830 },
    hemi: { sky: '#f4f9ff', ground: '#9db4cc', intensity: 1.34 },
    sun: { color: '#fff3e0', intensity: 2.65 },
    offroadLabel: 'SNOW',
    track: {
      asphalt: '#515a69',
      runoffA: '#f1f7fd',
      runoffB: '#e4eef8',
      edgeLine: '#ffffff',
      cream: '#ffffff',
      wallPattern: ['#d93434', '#ffffff', '#2f8a4a', '#ffffff', '#d93434', '#f2c14e', '#ffffff', '#2f8a4a', '#ffffff', '#d93434'],
      wallInner: '#eef4f9',
      wallOuter: '#c5d4e2',
      checkerDark: '#26303c',
      postA: '#d93434',
      postB: '#ffffff',
      finial: '#f2c14e',
      flagColors: ['#d93434', '#ffffff', '#2f8a4a', '#f2c14e', '#ffffff'],
    },
    minimap: {
      bg: 'rgba(224, 240, 251, 0.88)',
      land: '#e8f1f8',
      shoulder: '#eef5fb',
      road: '#515a69',
      start: '#d93434',
    },
  },
  camera: { menuFocus: { x: 0, z: -6 }, menuRadius: 225, menuHeight: 156 },
  buildWorld(track, kit) {
    return buildChristmasWorld(track, kit);
  },
};

function buildChristmasWorld(track, kit) {
  const T = kit.THREE;
  const group = kit.group;
  const rand = kit.rand;
  const MIN = kit.MIN_FROM_TRACK;
  const body = createBuilder(kit);
  const glow = createBuilder(kit);

  addLand(kit, group, track, {
    margin: 34, marginWaves: 4.2, topColor: '#eef4fa', capBand: '#d7e3ee',
    rockBand: '#a9bccf', rockDark: '#8fa4ba', cliffDrop: -7, capHeight: -1.5, seed: 1225,
  });
  addWideGround(kit, group, { colorA: '#dde9f4', colorB: '#d0e0ee', y: -2.5, seed: 25 });
  const coast = kit.coast;

  // --- Snowy mountain backdrop ----------------------------------------------
  {
    const mb = createBuilder(kit);
    const peaks = [
      [-235, -105, 90, 110], [-150, -230, 95, 125], [30, -250, 100, 135], [190, -190, 90, 118],
      [240, 20, 85, 105], [190, 200, 95, 122], [20, 255, 105, 135], [-150, 230, 92, 120], [-250, 80, 86, 108],
    ];
    for (let i = 0; i < peaks.length; i++) {
      const [x, z, r, h] = peaks[i];
      mb.cone(r, h, 8, i % 2 ? '#a8bdd6' : '#93abc7', x, h / 2 - 4, z, 0, i * 0.5, 0);
      mb.cone(r * 0.55, h * 0.46, 8, '#f7fbff', x, h * 0.72 - 4, z, 0, i * 0.5, 0);
    }
    group.add(mb.mesh('snowy-peaks', vcMaterial(), false, false));
  }

  // --- HUGE central Christmas tree ------------------------------------------
  const TX = 0, TZ = 0;
  {
    const tb = createBuilder(kit);
    tb.cyl(2.2, 3.0, 8.0, 9, '#6b4a30', TX, 4.0, TZ);
    tb.cyl(3.4, 4.2, 1.0, 10, '#d9b24a', TX, 0.5, TZ);
    const tiers = [
      { r: 14.5, h: 10.5, y: 12.0 },
      { r: 12.2, h: 9.8, y: 18.2 },
      { r: 9.8, h: 9.0, y: 23.8 },
      { r: 7.2, h: 8.2, y: 29.0 },
      { r: 4.6, h: 7.4, y: 33.8 },
    ];
    tiers.forEach((t, i) => {
      tb.cone(t.r, t.h, 10, i % 2 ? '#2f7a45' : '#35864c', TX, t.y, TZ, 0, i * 0.4, 0);
      tb.cone(t.r * 0.74, t.h * 0.3, 10, '#f6fbff', TX, t.y + t.h * 0.37, TZ, 0, i * 0.4, 0);
    });
    tb.cyl(0.26, 0.34, 5.2, 7, '#d9b24a', TX, 40.2, TZ);
    glow.ico(1.9, '#ffe066', TX, 43.2, TZ, 1, 1, 1, 0.4);
    glow.ico(1.1, '#fff6c2', TX, 43.2, TZ, 1, 1, 1, 0.8);
    const ornamentCols = ['#e04444', '#f2c14e', '#4fa0e8', '#f08fb0', '#ffffff', '#7bd389'];
    tiers.forEach((t, ti) => {
      const count = 16 - ti * 2;
      for (let k = 0; k < count; k++) {
        const a = (k / count) * TAU + ti * 0.7;
        const rr = t.r * 0.78;
        const oy = t.y + t.h * 0.02 + (k % 2) * 1.1;
        glow.sphere(0.62, ornamentCols[(k + ti) % ornamentCols.length], TX + Math.cos(a) * rr, oy, TZ + Math.sin(a) * rr, 1, 1, 1, 7, 5);
      }
      // string light garland rings
      glow.torus(t.r * 0.56, 0.16, '#ffe27a', TX, t.y + t.h * 0.16, TZ, Math.PI / 2, 0, ti * 0.4, 4, 18);
    });
    group.add(tb.mesh('giant-christmas-tree', vcMaterial(), true, true));
    group.add(kit.createSandPatch(TX, TZ, 22, '#f2f7fb', 1100));

    // big pile of presents under the tree
    const pb = createBuilder(kit);
    const giftCols = ['#d93434', '#2f8a4a', '#3f7fd0', '#f2c14e', '#c04fa0', '#f0f4f8'];
    for (let k = 0; k < 34; k++) {
      const a = (k / 34) * TAU + 0.2;
      const rr = 16 + (k % 4) * 1.6;
      const gx = TX + Math.cos(a) * rr, gz = TZ + Math.sin(a) * rr;
      const w = 1.5 + (k % 3) * 0.65, h = 1.2 + (k % 2) * 0.65;
      const c = giftCols[k % giftCols.length];
      const ry = rand() * TAU;
      pb.box(w, h, w, c, gx, h / 2 + 0.05, gz, 0, ry, 0);
      pb.box(w + 0.08, h + 0.05, 0.24, '#fff3c4', gx, h / 2 + 0.05, gz, 0, ry, 0);
      pb.box(0.24, h + 0.05, w + 0.08, '#fff3c4', gx, h / 2 + 0.05, gz, 0, ry, 0);
      pb.box(0.7, 0.42, 0.46, k % 2 ? '#d93434' : '#2f8a4a', gx, h + 0.25, gz, 0, ry, 0.4);
    }
    group.add(pb.mesh('tree-presents', vcMaterial(), true, true));

    // Toy train looping around the giant tree
    const railB = createBuilder(kit);
    for (let k = 0; k < 44; k++) {
      const a0 = (k / 44) * TAU, a1 = ((k + 1) / 44) * TAU;
      railB.beam(TX + Math.cos(a0) * 26, 0.16, TZ + Math.sin(a0) * 26, TX + Math.cos(a1) * 26, 0.16, TZ + Math.sin(a1) * 26, 0.16, '#6d757d');
      if (k % 2 === 0) railB.box(1.4, 0.12, 0.6, '#8a5638', TX + Math.cos(a0) * 26, 0.08, TZ + Math.sin(a0) * 26, 0, -a0, 0);
    }
    group.add(railB.mesh('toy-train-track', vcMaterial(), false, true));
    const trainCars = [];
    const trainCols = ['#d93434', '#2f8a4a', '#f2c14e', '#3f7fd0'];
    for (let c = 0; c < 5; c++) {
      const cb = createBuilder(kit);
      cb.box(2.4, 1.7, 4.4, trainCols[c % 4], 0, 1.0, 0);
      cb.box(2.6, 0.3, 4.7, '#2b2f36', 0, 2.0, 0);
      cb.box(1.6, 0.7, 2.6, '#bfe8f5', 0, 1.35, 0.2);
      if (c === 0) { cb.cyl(0.55, 0.68, 1.9, 7, '#2b2f36', 0, 2.8, 1.0); cb.box(2.5, 0.25, 0.5, '#f2c14e', 0, 2.1, 2.2); }
      for (const sx of [-1.05, 1.05]) for (const sz of [-1.4, 1.4]) cb.cyl(0.48, 0.48, 0.3, 8, '#1f2227', sx, 0.48, sz, 0, 0, Math.PI / 2);
      const car = cb.mesh('toy-train-car', vcMaterial(), true, true);
      group.add(car);
      trainCars.push(car);
    }
    kit.onUpdate((dt, time) => {
      trainCars.forEach((car, idx) => {
        const a = time * 0.35 - idx * 0.16;
        car.position.set(TX + Math.cos(a) * 26, 0.28, TZ + Math.sin(a) * 26);
        car.rotation.y = -a + Math.PI / 2;
      });
    });
  }

  // --- Bigger candy canes lining the circuit --------------------------------
  {
    const cb = createBuilder(kit);
    const hookGeo = new T.TorusGeometry(0.98, 0.3, 6, 10, Math.PI);
    const RED = '#d93434', WHT = '#fff6f6';
    for (let s = 12; s < track.length; s += 19) {
      for (const side of [-1, 1]) {
        const sv = s + (side > 0 ? 9.5 : 0);
        const p = track.poseAt(sv, side * (kit.WALL_OFFSET + 2.1));
        if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 1.4) continue;
        const pose = track.poseAt(sv, 0);
        const y = p.y ?? 0;
        for (let k = 0; k < 7; k++) {
          cb.cyl(0.3, 0.3, 0.72, 8, k % 2 ? WHT : RED, p.x, y + 0.36 + k * 0.72, p.z);
        }
        const hookY = y + 5.35;
        const q = new T.Quaternion().setFromEuler(new T.Euler(0, pose.heading + Math.PI / 2, 0));
        cb.add(hookGeo, side < 0 ? RED : WHT, p.x, hookY, p.z, 0, 0, 0, 1, 1, 1, q);
      }
    }
    group.add(cb.mesh('candy-canes', vcMaterial(), true, true));
  }

  // --- Bigger decorated hero trees along the road + snowy pine forest --------
  const POND = { x: 42, z: -80 };
  const avoid = [{ x: TX, z: TZ, r: 30 }, { x: POND.x, z: POND.z, r: 21 }];
  const pineSpots = scatterSpots(kit, coast, 170, { minTrack: MIN + 5.5, minCoast: 3, clearance: 4.8, avoid, minAvoid: 1.0, tries: 260 });
  addTreeScatter(kit, group, pineSpots, {
    canopyGeos: [pineCanopyGeo()],
    colors: ['#2f7a45', '#35864c', '#2a6c3d', '#3f9557', '#428a5a', '#eef4f8'],
    name: 'christmas-pines', treeScale: [0.95, 1.7], baseScale: 2.85,
    trunkMat: new T.MeshLambertMaterial({ color: '#6b4a30', flatShading: true }),
  });
  // decorated hero trees with fixed learnable sizes + glow ornaments
  const heroB = createBuilder(kit);
  const heroG = createBuilder(kit);
  const ornamentCols = ['#e04444', '#f2c14e', '#4fa0e8', '#f08fb0', '#7bd389', '#ffffff'];
  const heroTrees = [];
  for (let i = 0; i < 14; i++) {
    const s = (i / 14) * track.length + 20;
    const side = i % 2 ? 1 : -1;
    const p = track.poseAt(s, side * (kit.WALL_OFFSET + 7.5));
    if (kit.distToCenterline(track, p.x, p.z) < MIN + 4) continue;
    if (!kit.pointInPolygon(p.x, p.z, coast) || kit.distToPolygonEdge(p.x, p.z, coast) < 3) continue;
    if (Math.hypot(p.x - TX, p.z - TZ) < 30) continue;
    heroTrees.push(p);
  }
  for (let i = 0; i < heroTrees.length; i++) {
    const p = heroTrees[i];
    const sc = 2.6 + (i % 3) * 0.35;
    const bx = p.x, bz = p.z;
    heroB.cyl(0.3 * sc, 0.42 * sc, 1.4 * sc, 7, '#6b4a30', bx, 0.7 * sc, bz);
    const tiers = [[1.45, 1.6, 1.2], [1.15, 1.45, 2.25], [0.85, 1.3, 3.15], [0.55, 1.15, 3.95]];
    for (const [r, h, y] of tiers) {
      heroB.cone(r * sc, h * sc, 9, i % 2 ? '#2f7a45' : '#35864c', bx, y * sc, bz);
      heroB.cone(r * sc * 0.7, h * sc * 0.3, 9, '#f5faff', bx, (y + h * 0.4) * sc, bz);
    }
    heroG.ico(0.75, '#ffe066', bx, 4.95 * sc, bz, 1, 1, 1, 0.5);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU + i;
      const tierIdx = k % 4;
      const r = tiers[tierIdx][0] * sc * 0.82;
      const y = (tiers[tierIdx][2] + 0.25) * sc;
      heroG.sphere(0.34 * sc * 0.42, ornamentCols[(k + i) % ornamentCols.length], bx + Math.cos(a) * r, y, bz + Math.sin(a) * r, 1, 1, 1, 6, 4);
    }
  }
  group.add(heroB.mesh('decorated-trees', vcMaterial(), true, true));

  // --- Gingerbread houses ----------------------------------------------------
  const houseSpots = scatterSpots(kit, coast, 13, { minTrack: MIN + 12, minCoast: 3.5, clearance: 17, avoid, minAvoid: 2, tries: 300 });
  const icing = createBuilder(kit);
  const houseCols = ['#c98f5a', '#b97b48', '#d9a06b', '#c48450'];
  for (let i = 0; i < houseSpots.length; i++) {
    const p = houseSpots[i];
    const w = 7.6 + rand() * 2.8, d = 6.0 + rand() * 2.0, h = 3.8 + rand() * 1.2;
    const house = kit.createGableBuilding({
      width: w, height: h, depth: d, wall: houseCols[i % 4], roof: i % 2 ? '#f7f1e8' : '#d93434',
      trim: '#fff3e3', door: i % 2 ? '#d93434' : '#2f8a4a', windows: 2, roofHeight: 2.6, chimney: true,
    });
    const near = track.nearest(p.x, p.z);
    const ry = Math.atan2(near.cx - p.x, near.cz - p.z) + (rand() - 0.5) * 0.18;
    house.position.set(p.x, 0, p.z);
    house.rotation.y = ry;
    group.add(house);
    group.add(kit.createSandPatch(p.x, p.z, 9.5, '#f4f9fd', 1110 + i));
    // icing drip eaves, gumdrops, giant candy canes at the door, warm door lantern
    for (let k = 0; k < 6; k++) {
      const lx = (k - 2.5) * 1.5;
      for (const sgn of [-1, 1]) {
        icing.box(0.85, 0.36, 0.85, '#fff7ee', p.x + Math.cos(ry) * lx, h + 0.9, p.z - Math.sin(ry) * lx + Math.sin(ry) * sgn * d * 0.5 * 0.6);
      }
      icing.box(0.56, 0.56, 0.56, ['#d93434', '#2f8a4a', '#f2c14e', '#3f7fd0', '#f08fb0'][(k + i) % 5],
        p.x + Math.cos(ry) * lx, 0.5, p.z - Math.sin(ry) * lx);
    }
    for (const sgn of [-1, 1]) {
      const dx = p.x + Math.sin(ry) * (d / 2 + 1.6) + Math.cos(ry) * sgn * (w * 0.32);
      const dz = p.z + Math.cos(ry) * (d / 2 + 1.6) - Math.sin(ry) * sgn * (w * 0.32);
      for (let k = 0; k < 5; k++) icing.cyl(0.16, 0.16, 0.55, 6, k % 2 ? '#fff6f6' : '#d93434', dx, 0.3 + k * 0.55, dz);
      icing.torus(0.55, 0.16, '#fff6f6', dx, 3.0, dz, 0, ry, 0, 4, 9);
    }
    glow.sphere(0.42, '#ffe6a0', p.x + Math.sin(ry) * (d / 2 + 0.7), 2.8, p.z + Math.cos(ry) * (d / 2 + 0.7), 1, 1.2, 1, 6, 4);
  }
  group.add(icing.mesh('gingerbread-candy', vcMaterial(), true, true));

  // --- Bigger snowmen, snow mounds, presents ---------------------------------
  const sb = createBuilder(kit);
  const snowmanDefs = [
    [-34, -44, 0.4], [34, 30, -0.7], [-82, 58, 1.2], [88, -52, 2.1],
    [-102, -56, 0.1], [16, 42, 0.9], [-54, 10, -0.4], [86, 44, 1.5],
  ];
  for (const [sx, sz, ry] of snowmanDefs) {
    const n = track.nearest(sx, sz);
    if (Math.hypot(n.cx - sx, n.cz - sz) < 18) continue;
    sb.sphere(2.35, '#f7fbff', sx, 1.95, sz, 1, 1, 1, 12, 8);
    sb.sphere(1.65, '#f7fbff', sx, 4.65, sz, 1, 1, 1, 12, 8);
    sb.sphere(1.15, '#f7fbff', sx, 7.0, sz, 1, 1, 1, 12, 7);
    sb.cone(0.28, 1.35, 6, '#f28a2e', sx + Math.sin(ry) * 1.4, 7.1, sz + Math.cos(ry) * 1.4, Math.PI / 2, ry, 0);
    sb.ico(0.16, '#2b2f36', sx + Math.sin(ry) * 1.05 + Math.cos(ry) * 0.42, 7.4, sz + Math.cos(ry) * 1.05 - Math.sin(ry) * 0.42);
    sb.ico(0.16, '#2b2f36', sx + Math.sin(ry) * 1.05 - Math.cos(ry) * 0.42, 7.4, sz + Math.cos(ry) * 1.05 + Math.sin(ry) * 0.42);
    for (const by of [3.3, 4.4, 5.5]) sb.ico(0.18, '#2b2f36', sx + Math.sin(ry) * 1.58, by, sz + Math.cos(ry) * 1.58);
    sb.torus(1.02, 0.3, '#d93434', sx, 5.85, sz, Math.PI / 2);
    sb.box(0.5, 1.3, 0.24, '#d93434', sx - 0.7, 4.4, sz + 0.5, 0, 0.3, 0.7);
    sb.cyl(1.02, 1.18, 1.35, 8, '#2b2f36', sx, 8.7, sz);
    sb.cyl(1.5, 1.5, 0.18, 8, '#2b2f36', sx, 8.02, sz);
    sb.torus(1.18, 0.22, '#f2c14e', sx, 8.4, sz, Math.PI / 2, 0, 0, 4, 12);
    // stick arms
    sb.beam(sx - 1.3, 4.4, sz, sx - 3.2, 5.8, sz + 0.6, 0.16, '#6b4a30');
    sb.beam(sx + 1.3, 4.4, sz, sx + 3.2, 5.8, sz - 0.4, 0.16, '#6b4a30');
  }
  for (let i = 0; i < 30; i++) {
    const p = kit.placement(coast, avoid).placePoint(MIN + 9.0, 2.8, 4.8, 0.3, 140);
    if (!p || Math.hypot(p.x - TX, p.z - TZ) < 28) continue;
    const rr = 2.2 + rand() * 3.0;
    if (kit.distToCenterline(track, p.x, p.z) < MIN + rr * 1.6 + 1.5) continue;
    sb.sphere(rr, '#f5faff', p.x, 0.2, p.z, 1.5, 0.4, 1.2, 8, 5);
  }
  const giftCols = ['#d93434', '#2f8a4a', '#3f7fd0', '#f2c14e', '#c04fa0', '#f0f4f8'];
  for (let i = 0; i < 42; i++) {
    const s = rand() * track.length;
    const side = rand() < 0.5 ? -1 : 1;
    const p = track.poseAt(s, side * (kit.WALL_OFFSET + 2.1 + rand() * 1.8));
    if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 1.4) continue;
    const y = p.y ?? 0;
    const w = 1.1 + rand() * 0.9, h = 1.0 + rand() * 0.7;
    const ry = rand() * TAU;
    sb.box(w, h, w, giftCols[i % giftCols.length], p.x, y + h / 2 + 0.05, p.z, 0, ry, 0);
    sb.box(w + 0.06, h + 0.06, 0.18, '#fff3c4', p.x, y + h / 2 + 0.05, p.z, 0, ry, 0);
    sb.box(0.18, h + 0.06, w + 0.06, '#fff3c4', p.x, y + h / 2 + 0.05, p.z, 0, ry, 0);
  }
  group.add(sb.mesh('snowmen-gifts', vcMaterial(), true, true));

  // frozen pond with ice ring
  const pond = createBuilder(kit);
  pond.cyl(17, 17.6, 0.06, 18, '#cfe6f4', POND.x, 0.03, POND.z);
  pond.cyl(12.5, 13.2, 0.07, 16, '#b7dcf0', POND.x, 0.04, POND.z);
  pond.torus(16.5, 0.6, '#f5faff', POND.x, 0.12, POND.z, Math.PI / 2, 0, 0, 4, 26);
  const skateB = createBuilder(kit);
  const skateCols = ['#d93434', '#2f8a4a', '#3f7fd0', '#f2c14e'];
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2;
    const x = Math.cos(a) * 8.5, z = Math.sin(a) * 8.5;
    skateB.cyl(0.3, 0.42, 0.9, 6, skateCols[k], x, 1.25, z);
    skateB.sphere(0.38, '#f4c9a4', x, 2.1, z, 1, 1, 1, 7, 5);
    skateB.cyl(0.46, 0.46, 0.3, 7, skateCols[k], x, 2.5, z);
  }
  group.add(pond.mesh('frozen-pond', vcMaterial(), false, true));
  const skaters = skateB.mesh('skaters', vcMaterial(), true, true);
  skaters.position.set(POND.x, 0, POND.z);
  group.add(skaters);
  kit.onUpdate((dt, time) => { skaters.rotation.y = time * 0.45; });

  // --- Lamp posts + strings of big glowing bulbs across the start straight ---
  for (let s = 0; s < track.length; s += 32) {
    for (const side of [-1, 1]) {
      const p = track.poseAt(s + (side > 0 ? 16 : 0), side * (kit.WALL_OFFSET + 2.8));
      if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 2.0) continue;
      const y = p.y ?? 0;
      body.cyl(0.12, 0.18, 5.6, 6, '#43505d', p.x, y + 2.8, p.z);
      body.box(0.85, 0.24, 0.85, '#43505d', p.x, y + 5.65, p.z);
      glow.sphere(0.46, '#ffe6a0', p.x, y + 5.3, p.z, 1, 1.15, 1, 6, 4);
    }
  }
  const bulbs = ['#ff5a5a', '#ffe066', '#63c7ff', '#7bd389', '#f08fb0', '#ffffff'];
  for (let k = 0; k < 6; k++) {
    const s = 8 + k * 9;
    const L = track.poseAt(s, -(kit.WALL_OFFSET + 3.8));
    const R = track.poseAt(s, kit.WALL_OFFSET + 3.8);
    const py = track.poseAt(s, 0).y ?? 0;
    const beamY = py + 9.2;
    body.beam(L.x, beamY - 1.4, L.z, L.x, beamY + 0.2, L.z, 0.26, '#43505d');
    body.beam(R.x, beamY - 1.4, R.z, R.x, beamY + 0.2, R.z, 0.26, '#43505d');
    body.beam(L.x, beamY, L.z, R.x, beamY, R.z, 0.12, '#3b4753');
    for (let q = 1; q < 12; q++) {
      const t = q / 12;
      const bx = L.x + (R.x - L.x) * t;
      const bz = L.z + (R.z - L.z) * t;
      const by = beamY - 1.7 * 4 * t * (1 - t);
      glow.sphere(0.4, bulbs[(q + k) % bulbs.length], bx, by, bz, 1, 1.25, 1, 6, 4);
    }
  }
  group.add(body.mesh('christmas-props', vcMaterial(), true, true));
  group.add(glow.mesh('christmas-lights', new T.MeshBasicMaterial({ vertexColors: true }), false, false));

  // --- Bigger Santa Claus + reindeer + sleigh flying around the circuit -----
  {
    const sg = new THREE.Group();
    sg.name = 'santa-sleigh';
    const sb2 = createBuilder(kit);
    sb2.box(2.2, 0.8, 4.4, '#c92424', 0, 0.8, 0);
    sb2.box(2.0, 0.5, 1.3, '#e8b43a', 0, 1.2, 1.5);
    sb2.box(2.5, 0.2, 4.8, '#8f1818', 0, 0.35, 0);
    sb2.box(2.2, 1.2, 0.4, '#c92424', 0, 1.6, -2.05);
    for (const sx of [-1.15, 1.15]) {
      sb2.beam(sx, 0.2, -2.2, sx, 0.2, 2.4, 0.16, '#e8b43a');
      sb2.beam(sx, 0.2, 2.3, sx, 0.75, 2.85, 0.16, '#e8b43a');
      sb2.beam(sx, 0.25, -1.2, sx, 0.75, -1.2, 0.12, '#e8b43a');
      sb2.beam(sx, 0.25, 1.2, sx, 0.75, 1.2, 0.12, '#e8b43a');
    }
    sb2.sphere(0.55, '#c92424', 0, 1.75, -0.2, 1, 1.1, 1, 8, 6);
    sb2.sphere(0.4, '#f4c9a4', 0, 2.4, -0.1, 1, 1, 1, 8, 6);
    sb2.sphere(0.36, '#ffffff', 0, 2.15, 0.2, 1.1, 0.8, 0.8, 8, 5);
    sb2.cone(0.42, 0.7, 7, '#c92424', 0, 2.9, -0.15);
    sb2.sphere(0.14, '#ffffff', 0, 3.3, -0.15);
    sb2.sphere(0.85, '#6b4c9a', 0, 1.85, -1.4, 1, 1.1, 1, 8, 6);
    sb2.box(0.9, 0.5, 0.5, '#e8b43a', 0, 2.35, -1.6);
    const deerCols = ['#8f6a45', '#7d5a3a', '#96704a', '#86603e'];
    sb2.box(0.12, 0.95, 0.04, '#5a4630', 0, 1.35, 2.9);
    for (let k = 0; k < 4; k++) {
      const dz = 4.6 + k * 2.6;
      const dx = (k % 2 === 0 ? -0.55 : 0.55);
      const c = deerCols[k];
      sb2.box(1.05, 0.95, 2.0, c, dx, 1.25, dz);
      sb2.box(0.62, 0.62, 0.95, c, dx, 2.0, dz + 1.15);
      sb2.box(0.12, 0.9, 0.12, '#4a3826', dx - 0.34, 2.65, dz + 0.9, 0.3, 0, 0.15);
      sb2.box(0.12, 0.9, 0.12, '#4a3826', dx + 0.34, 2.65, dz + 0.9, 0.3, 0, -0.15);
      for (const lx of [-0.34, 0.34]) for (const lz of [-0.7, 0.7]) {
        sb2.box(0.2, 1.05, 0.22, c, dx + lx, 0.5, dz + lz, 0.3, 0, 0);
      }
      sb2.beam(dx - 0.25, 2.6, dz + 1.0, dx - 0.75, 3.25, dz + 1.1, 0.1, '#4a3826');
      sb2.beam(dx + 0.25, 2.6, dz + 1.0, dx + 0.75, 3.25, dz + 1.1, 0.1, '#4a3826');
      sb2.beam(dx, 1.55, dz - 1.0, dx, 1.55, dz - 2.3, 0.05, '#3b2b1e');
    }
    sb2.sphere(0.19, '#ff3b30', 0.55, 2.0, 4.6 + 3 * 2.6 + 1.68, 1, 1, 1, 6, 4);
    sg.add(sb2.mesh('santa-model', vcMaterial(), true, false));
    const noseGlow = new T.Mesh(
      new T.SphereGeometry(0.34, 7, 5),
      new T.MeshBasicMaterial({ color: '#ff4a3d' }),
    );
    noseGlow.position.set(0.55, 2.0, 4.6 + 3 * 2.6 + 1.72);
    sg.add(noseGlow);
    sg.scale.setScalar(1.65);
    group.add(sg);
    kit.onUpdate((dt, time) => {
      const speed = 30;
      const s = (time * speed + 180) % track.length;
      const p = track.poseAt(s, 0);
      sg.position.set(p.x, (p.y ?? 0) + 32 + Math.sin(time * 1.8) * 1.4, p.z);
      sg.rotation.y = p.heading;
      sg.rotation.z = Math.sin(time * 1.3) * 0.08;
      sg.rotation.x = Math.sin(time * 0.9) * 0.05;
      noseGlow.scale.setScalar(1 + Math.sin(time * 6) * 0.16);
    });
  }

  // --- Snowfall ---------------------------------------------------------------
  const snowCount = 1500;
  const snowPos = new Float32Array(snowCount * 3);
  const snowSeed = [];
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (rand() - 0.5) * 480;
    snowPos[i * 3 + 1] = rand() * 75;
    snowPos[i * 3 + 2] = (rand() - 0.5) * 480;
    snowSeed.push({ speed: 4 + rand() * 5, phase: rand() * TAU, drift: 1 + rand() * 2 });
  }
  const snowGeo = new T.BufferGeometry();
  snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
  const snow = new T.Points(snowGeo, new T.PointsMaterial({ color: '#ffffff', size: 2.0, transparent: true, opacity: 0.95, depthWrite: false }));
  snow.name = 'snowfall';
  snow.frustumCulled = false;
  group.add(snow);
  kit.onUpdate((dt, time) => {
    const arr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      const d = snowSeed[i];
      arr[i * 3 + 1] -= d.speed * dt;
      arr[i * 3] += Math.sin(time * 0.8 + d.phase) * d.drift * dt;
      arr[i * 3 + 2] += Math.cos(time * 0.6 + d.phase) * d.drift * dt;
      if (arr[i * 3 + 1] < -0.5) {
        arr[i * 3 + 1] = 72 + rand() * 6;
        arr[i * 3] = (rand() - 0.5) * 480;
        arr[i * 3 + 2] = (rand() - 0.5) * 480;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;
  });

  return { coast };
}
