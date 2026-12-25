// Whistle Stop — country rail circuit. The lap climbs onto a tall wooden
// trestle bridge spanning a creek, drives across it, loops around, U-turns and
// later passes straight underneath the same bridge perpendicular to it.
import * as THREE from 'three';
import { ROAD_HALF_WIDTH } from '../trackData.js';
import {
  createBuilder, vcMaterial, addLand, addWideGround, scatterSpots, addTreeScatter,
  instancedMesh, pineCanopyGeo, roundCanopyGeo,
} from './drop1Kit.js';

const controlPoints = [
  [-158.7, 26.1], [-146.5, 28.8], [-134.5, 29.7], [-122.6, 28.9], [-110.7, 26.6], [-98.7, 23.5], [-86.8, 20.3], [-74.8, 17.9],
  [-62.9, 17], [-50.9, 17.7], [-39, 20], [-27, 23.2], [-15.1, 26.4], [-3.2, 28.8], [8.8, 29.7], [20.7, 28.9],
  [32.7, 26.6], [44.6, 23.5], [56.6, 20.3], [68.5, 17.9], [80.5, 17], [92.4, 17.7], [104.3, 20], [116.3, 23.2],
  [128.2, 26.4], [140.2, 28.7], [152, 29.6], [162.5, 30], [172.4, 32.6], [181.7, 39.4], [187.8, 50.6], [190.4, 62.9],
  [191.3, 74.8], [190.6, 86.8], [187.4, 99.2], [179.6, 109.6], [169.1, 114.6], [158.6, 115.1], [147.2, 114.5], [135.3, 115.3],
  [123.3, 117.5], [111.4, 120.7], [99.4, 123.9], [87.5, 126.3], [75.6, 127.2], [63.3, 126.4], [50.7, 121.8], [41.8, 112.4],
  [38.4, 101.3], [38.9, 90.4], [39.7, 78.7], [39, 66.7], [36.7, 54.8], [33.5, 42.9], [30.3, 30.9], [28, 19],
  [27, 7], [27.8, -4.9], [30.1, -16.9], [33.2, -28.8], [36.4, -40.8], [38.8, -52.7], [39.7, -64.7], [39, -76.6],
  [36.7, -88.7], [31.8, -100.4], [23.6, -108.7], [14.2, -112.8], [4.3, -114.3], [-7, -115.3], [-19, -117.5], [-30.9, -120.7],
  [-42.9, -123.9], [-54.8, -126.3], [-66.8, -127.2], [-78.7, -126.4], [-90.7, -124.1], [-102.6, -121], [-114.6, -117.8], [-126.5, -115.4],
  [-138.5, -114.5], [-150.2, -115.3], [-161.3, -116.1], [-172.7, -113.8], [-183.2, -106.4], [-189.7, -94.5], [-191.4, -81.8], [-190.6, -69.8],
  [-188.3, -57.9], [-185.1, -45.9], [-181.9, -34], [-179.6, -22], [-178.7, -10.2], [-178.5, 0.6], [-176.4, 10.5], [-169.9, 20],
];

export default {
  id: 'railway',
  name: 'Whistle Stop',
  themeLabel: 'Drop 1 · Rail Country',
  shortLabel: 'Whistle Stop',
  collection: 'drop1',
  blurb: 'Climb onto a towering wooden bridge, loop around and blast back underneath it.',
  seed: 20261222,
  controlPoints,
  viaduct: false,
  railings: { offset: 6.55, ranges: [[95, 272]], edgeOffset: 6.1 },
  innerBarriersOnly: true,
  bouncyRailings: true,
  // The timber trestle only carries the road deck, so skip the sandy shoulder
  // ribbon on raised spans instead of leaving it hanging in mid-air.
  runoffOnlyGrounded: true,
  elevation: { unit: 'm', keys: [[0, 0], [72, 0], [96, 7.6], [271, 7.6], [299, 0]] },
  palette: {
    sky: '#a8d6ee',
    fog: { color: '#cfe4d6', near: 290, far: 820 },
    hemi: { sky: '#f5fbff', ground: '#7d9860', intensity: 1.32 },
    sun: { color: '#fff2d8', intensity: 2.7 },
    offroadLabel: 'GRASS',
    track: {
      asphalt: '#5c5a56',
      runoffA: '#c9b486',
      runoffB: '#bfa97b',
      edgeLine: '#f7efd9',
      cream: '#f7efd9',
      wallPattern: ['#f3ead6', '#b33a2f', '#f3ead6', '#3f6f8f', '#f3ead6', '#d9a441', '#f3ead6', '#b33a2f', '#f3ead6'],
      wallInner: '#e9e0cc',
      wallOuter: '#c7bda8',
      checkerDark: '#2f3238',
      postA: '#b33a2f',
      postB: '#f7efd9',
      finial: '#d9a441',
      flagColors: ['#b33a2f', '#f7efd9', '#3f6f8f', '#d9a441', '#f7efd9'],
    },
    minimap: {
      bg: 'rgba(220, 238, 228, 0.86)',
      land: '#9bc274',
      shoulder: '#c9b486',
      road: '#5c5a56',
      start: '#fff7e2',
    },
  },
  camera: { menuFocus: { x: 0, z: 0 }, menuRadius: 232, menuHeight: 158 },
  buildWorld(track, kit) {
    return buildRailwayWorld(track, kit);
  },
};

function buildRailwayWorld(track, kit) {
  const T = kit.THREE;
  const group = kit.group;
  const rand = kit.rand;
  const MIN = kit.MIN_FROM_TRACK;
  const b = createBuilder(kit);
  const glow = createBuilder(kit);
  const wood = ['#a9794b', '#96683f', '#b18455', '#8b5e38'];
  const BRIDGE_START = 96, BRIDGE_END = 271;

  addLand(kit, group, track, {
    margin: 32, marginWaves: 4.0, topColor: '#8dbb68', capBand: '#cdbb8d',
    rockBand: '#a58d66', rockDark: '#8d7756', cliffDrop: -7, capHeight: -1.4, seed: 512,
  });
  addWideGround(kit, group, { colorA: '#82ad61', colorB: '#749f56', y: -2.5, seed: 33 });
  const coast = kit.coast;

  // --- Patchwork crop fields tucked into the four infield pockets -----------
  const fields = [
    { x: -62, z: -48, w: 38, d: 22, rot: 0.05, c1: '#d7c26c', c2: '#c7b05a' },
    { x: 105, z: -45, w: 36, d: 22, rot: -0.06, c1: '#8cc165', c2: '#7bb35a' },
    { x: 94, z: 67, w: 36, d: 24, rot: 0.08, c1: '#6f9e55', c2: '#628f4a' },
    { x: -88, z: 62, w: 38, d: 22, rot: -0.05, c1: '#c9b95f', c2: '#b9a851' },
  ];
  const fb = createBuilder(kit);
  for (const f of fields) {
    const rows = 7;
    for (let r = 0; r < rows; r++) {
      const off = (r / (rows - 1) - 0.5) * f.d;
      fb.box(f.w - 2, 0.02, f.d / rows - 1.0, r % 2 ? f.c1 : f.c2,
        f.x - Math.sin(f.rot) * off, 0.015 + r * 0.001, f.z + Math.cos(f.rot) * off, 0, f.rot, 0);
    }
    // split-rail fence border
    for (const sx of [-1, 1]) {
      for (let q = -f.w / 2; q <= f.w / 2; q += 4) {
        fb.box(0.18, 1.1, 0.18, '#7c5a3c', f.x + q, 0.55, f.z + sx * (f.d / 2 + 0.8));
      }
      fb.beam(f.x - f.w / 2, 0.85, f.z + sx * (f.d / 2 + 0.8), f.x + f.w / 2, 0.85, f.z + sx * (f.d / 2 + 0.8), 0.12, '#987148');
    }
  }
  group.add(fb.mesh('fields', vcMaterial(), false, true));

  // --- Creek running under the east span of the trestle ----------------------
  {
    const cb = createBuilder(kit);
    // The underpass road occupies x ~18..44; creek passes under the west span at x ~ -42.
    cb.box(11.5, 0.05, 190, '#7d9a5f', -42, 0.01, 0);
    cb.box(9.0, 0.06, 190, '#3f93b8', -42, 0.02, 0);
    cb.box(5.8, 0.065, 190, '#4fa8cc', -42, 0.025, 0);
    cb.box(2.6, 0.07, 190, '#77c4de', -42, 0.03, 0);
    for (const z of [-70, -45, 25, 50, 75]) {
      cb.box(4.4, 0.8, 2.6, '#8f9b8c', -48.2, 0.3, z);
      cb.box(3.2, 0.5, 2.0, '#a9b2a2', -37.2, 0.2, z + 3);
    }
    group.add(cb.mesh('creek', vcMaterial(), false, true));
  }

  // --- The wooden trestle bridge the car physically drives OVER -------------
  {
    const deck = createBuilder(kit);
    for (let s = BRIDGE_START; s <= BRIDGE_END; s += 1.0) {
      const p = track.poseAt(s, 0);
      deck.box(ROAD_HALF_WIDTH * 2 + 0.6, 0.12, 0.94, wood[Math.floor(s) % 4], p.x, (p.y ?? 0) + 0.085, p.z, 0, p.heading, 0);
    }
    // heavy timber side beams and railings along the deck
    for (const side of [-1, 1]) {
      const lat = side * (ROAD_HALF_WIDTH + 1.15);
      for (let s = BRIDGE_START; s <= BRIDGE_END; s += 2.6) {
        const p = track.poseAt(s, lat);
        deck.box(0.26, 1.7, 0.26, '#7b5234', p.x, (p.y ?? 0) + 0.9, p.z, 0, track.poseAt(s, 0).heading, 0);
        const q = track.poseAt(s, 0);
        glow.box(0.3, 0.3, 0.3, '#ffe27a', p.x, (p.y ?? 0) + 1.85, p.z);
      }
      for (let s = BRIDGE_START; s < BRIDGE_END; s += 2.6) {
        const a = track.poseAt(s, lat), c = track.poseAt(s + 2.6, lat);
        const ay = (a.y ?? 0) + 1.72, cy = (c.y ?? 0) + 1.72;
        deck.beam(a.x, ay, a.z, c.x, cy, c.z, 0.2, '#9c6d43');
        deck.beam(a.x, ay - 0.72, a.z, c.x, cy - 0.72, c.z, 0.15, '#7b5234');
      }
      // longitudinal stringer beams under the deck edges
      for (let s = BRIDGE_START; s < BRIDGE_END; s += 2.0) {
        const a = track.poseAt(s, side * (ROAD_HALF_WIDTH + 0.2));
        const c = track.poseAt(s + 2.0, side * (ROAD_HALF_WIDTH + 0.2));
        deck.beam(a.x, (a.y ?? 0) - 0.24, a.z, c.x, (c.y ?? 0) - 0.24, c.z, 0.34, '#6e4a2f', 0.42);
      }
    }
    // entry portals with warning stripes at both ends of the deck
    for (const s of [BRIDGE_START - 2, BRIDGE_END + 2]) {
      const pose = track.poseAt(s, 0);
      for (const lat of [-(ROAD_HALF_WIDTH + 1.5), ROAD_HALF_WIDTH + 1.5]) {
        const p = track.poseAt(s, lat);
        deck.box(0.42, 4.6, 0.42, '#7b5234', p.x, (p.y ?? 0) + 2.3, p.z, 0, pose.heading, 0);
        deck.box(0.46, 0.55, 0.46, '#f2c14e', p.x, (p.y ?? 0) + 2.0, p.z, 0, pose.heading, 0);
        deck.box(0.46, 0.55, 0.46, '#2f3238', p.x, (p.y ?? 0) + 2.55, p.z, 0, pose.heading, 0);
      }
      const L = track.poseAt(s, -(ROAD_HALF_WIDTH + 1.5)), R = track.poseAt(s, ROAD_HALF_WIDTH + 1.5);
      deck.beam(L.x, (L.y ?? 0) + 4.5, L.z, R.x, (R.y ?? 0) + 4.5, R.z, 0.55, '#6e4a2f');
      deck.beam(L.x, (L.y ?? 0) + 4.0, L.z, R.x, (R.y ?? 0) + 4.0, R.z, 0.2, '#d9a441');
    }
    // Tall trestle bents supporting the whole elevated span. Skip any bent
    // whose legs or footings would land in the lower road corridor so the
    // ground road passes cleanly underneath between the trestle bents.
    const lowerSamples = track.samples.filter((sp) => (sp.y ?? 0) < 0.5);
    const nearLowerRoad = (x, z) => {
      const limit = kit.WALL_OFFSET + 2.0;
      for (const sp of lowerSamples) {
        const dx = x - sp.x, dz = z - sp.z;
        if (dx * dx + dz * dz < limit * limit) return true;
      }
      return false;
    };
    const bentStations = [];
    for (let s = 8; s <= BRIDGE_END + 26; s += 7.5) {
      const pose = track.poseAt(s, 0);
      if ((pose.y ?? 0) < 0.7) continue;
      const latEdge = kit.WALL_OFFSET + 1.8;
      const feet = [1, -1].map((side) => track.poseAt(s, side * latEdge));
      const outerFeet = [1, -1].map((side) => track.poseAt(s, side * (latEdge + 2.6)));
      if (feet.some((p) => nearLowerRoad(p.x, p.z)) || outerFeet.some((p) => nearLowerRoad(p.x, p.z))) continue;
      bentStations.push(s);
      for (const side of [-1, 1]) {
        const p = track.poseAt(s, side * latEdge);
        const h = p.y ?? 0;
        // splayed legs + footing
        deck.box(0.62, h, 0.62, '#6e4a30', p.x, h / 2, p.z, 0, pose.heading, 0);
        deck.box(1.25, 0.45, 1.25, '#8d8475', p.x, 0.22, p.z);
        const outer = track.poseAt(s, side * (latEdge + 2.6));
        deck.beam(p.x, h * 0.25, p.z, outer.x, 0.1, outer.z, 0.36, '#7c5638');
        deck.beam(p.x, h * 0.82, p.z, outer.x, 0.1, outer.z, 0.26, '#6e4a30');
      }
      // cross beam under the deck
      const L = track.poseAt(s, -(latEdge + 1.1)), R = track.poseAt(s, latEdge + 1.1);
      const yy = pose.y ?? 0;
      deck.beam(L.x, yy - 0.55, L.z, R.x, yy - 0.55, R.z, 0.5, '#6e4a30', 0.62);
    }
    // Long X-bracing between bents along each side (adds real trestle depth)
    for (const side of [-1, 1]) {
      for (let k = 0; k < bentStations.length - 1; k++) {
        const s0 = bentStations[k], s1 = bentStations[k + 1];
        if (s1 - s0 > 11) continue;
        const a = track.poseAt(s0, side * (kit.WALL_OFFSET + 1.8));
        const c = track.poseAt(s1, side * (kit.WALL_OFFSET + 1.8));
        const ay = a.y ?? 0, cy = c.y ?? 0;
        if (Math.min(ay, cy) < 1.0) continue;
        deck.beam(a.x, 0.6, a.z, c.x, cy - 1.1, c.z, 0.28, '#8a623e');
        deck.beam(a.x, ay - 1.1, a.z, c.x, 0.6, c.z, 0.28, '#7a5436');
      }
    }
    group.add(deck.mesh('wooden-trestle-bridge', vcMaterial(), true, true));
    group.add(glow.mesh('bridge-lights', new T.MeshBasicMaterial({ vertexColors: true }), false, false));
  }

  // --- Ground road passing UNDER the bridge at x = 0: clearance signage ------
  {
    const ub = createBuilder(kit);
    const underS = 654;
    const up = track.poseAt(underS, 0);
    // low stone kerbs + hazard posts guiding the car under the trestle
    for (const side of [-1, 1]) {
      for (const q of [-16, -8, 8, 16]) {
        const p = track.poseAt(underS + q, side * (kit.WALL_OFFSET + 1.6));
        ub.box(0.35, 1.3, 0.35, q % 16 === 0 ? '#f2c14e' : '#2f3238', p.x, (p.y ?? 0) + 0.65, p.z);
      }
    }
    // overhead clearance beam hung under the deck edge at the underpass
    const sidePose = track.poseAt(underS, 0);
    // warning signs beside the underpass road
    for (const side of [-1, 1]) {
      const p = track.poseAt(underS + 22, side * (kit.WALL_OFFSET + 1.9));
      ub.cyl(0.1, 0.14, 4.0, 6, '#3d4650', p.x, 2.0, p.z);
      ub.box(2.6, 1.4, 0.16, '#f2c14e', p.x, 4.2, p.z, 0, sidePose.heading + Math.PI / 2, 0);
      ub.box(2.2, 0.34, 0.2, '#2f3238', p.x, 4.45, p.z, 0, sidePose.heading + Math.PI / 2, 0);
      ub.box(2.2, 0.34, 0.2, '#2f3238', p.x, 4.0, p.z, 0, sidePose.heading + Math.PI / 2, 0);
    }
    group.add(ub.mesh('underpass-details', vcMaterial(), true, true));
  }

  // --- Ground railway siding in the open infield pocket + animated train ----
  const railX = -92, railZ = -55, railLen = 96;
  {
    const lb = createBuilder(kit);
    lb.box(7.6, 0.12, railLen, '#8c8274', railX, 0.05, railZ);
    const sleepers = [];
    for (let z = railZ - railLen / 2 + 2; z <= railZ + railLen / 2 - 2; z += 2.2) {
      sleepers.push({ x: railX, y: 0.16, z, sx: 5.4, sy: 0.16, sz: 0.52, color: z % 4.4 < 0.1 ? '#6d4c33' : '#7a573c' });
    }
    group.add(instancedMesh(new T.BoxGeometry(1, 1, 1), sleepers, new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), { name: 'rail-sleepers', cast: false }));
    for (const dx of [-1.25, 1.25]) lb.box(0.22, 0.18, railLen, '#6d757d', railX + dx, 0.3, railZ);
    group.add(lb.mesh('rail-line', vcMaterial(), false, true));

    // Station: platform, big red depot, clock, water tower and footbridge
    const sb = createBuilder(kit);
    const SX = railX - 12, SZ = railZ;
    sb.box(10, 0.5, 34, '#ad8c68', SX, 0.25, SZ);
    sb.box(9, 6.4, 24, '#b33a2f', SX + 4, 3.4, SZ);
    sb.box(10, 0.5, 25.5, '#3a3f47', SX + 4, 6.85, SZ);
    sb.box(7.5, 2.2, 13, '#3a3f47', SX - 1.0, 7.8, SZ, 0, 0, 0.28);
    sb.box(8.2, 0.3, 34, '#3a3f47', SX - 5.0, 4.4, SZ);
    for (const dz of [-9, -4.5, 0, 4.5, 9]) {
      sb.box(0.28, 3.0, 2.4, '#2c3038', SX - 5.05, 4.7, SZ + dz);
      sb.box(0.2, 1.6, 2.0, '#ffdf9e', SX - 5.16, 3.0, SZ + dz);
      sb.cyl(0.14, 0.18, 4.2, 6, '#2c3038', SX - 9.1, 2.3, SZ + dz);
    }
    sb.box(3.0, 2.2, 3.0, '#f0e6d4', SX + 2, 8.2, SZ - 9);
    sb.box(3.4, 0.35, 3.4, '#3a3f47', SX + 2, 9.45, SZ - 9);
    sb.box(3.4, 2.6, 0.3, '#f4f1e4', SX - 2.0, 10.4, SZ + 11.8);
    sb.torus(1.1, 0.18, '#3a3f47', SX - 2.0, 10.4, SZ + 12.0, Math.PI / 2, 0, 0, 4, 14);
    sb.cyl(1.55, 1.65, 2.6, 8, '#8b6a48', SX - 10, 4.7, SZ + 26);
    for (const dx of [-1.4, 1.4]) for (const dz of [-1.4, 1.4]) sb.box(0.3, 3.4, 0.3, '#5c5142', SX - 10 + dx, 1.7, SZ + 26 + dz);
    sb.cone(1.9, 1.1, 8, '#3a3f47', SX - 10, 6.5, SZ + 26);
    group.add(sb.mesh('station', vcMaterial(), true, true));
    group.add(kit.createSandPatch(SX - 2, SZ, 16, '#cdb58e', 55));
  }

  // Animated train rolling up and down the side railway line
  const engine = new THREE.Group();
  {
    const tb = createBuilder(kit);
    tb.box(3.2, 2.6, 7.2, '#2f5d50', 0, 1.65, 0);
    tb.box(3.4, 0.4, 7.6, '#23262b', 0, 3.1, 0);
    tb.cyl(0.55, 0.68, 2.4, 8, '#23262b', 0, 3.95, 2.1);
    tb.box(2.2, 0.16, 3.0, '#f1c232', 0, 3.4, -1.2);
    for (const sx of [-1.4, 1.4]) for (const sz of [-2.2, 2.2]) tb.cyl(0.52, 0.52, 0.24, 8, '#1e2126', sx, 0.56, sz, 0, 0, Math.PI / 2);
    for (let c = 1; c <= 3; c++) {
      const col = ['#b33a2f', '#d9a441', '#3f6f8f'][c - 1];
      tb.box(3.1, 2.3, 6.8, col, 0, 1.5, -c * 7.6);
      tb.box(3.3, 0.34, 7.1, '#23262b', 0, 2.8, -c * 7.6);
      tb.box(1.9, 0.7, 4.4, '#a9d3e2', 1.56, 1.85, -c * 7.6);
      tb.box(1.9, 0.7, 4.4, '#a9d3e2', -1.56, 1.85, -c * 7.6);
      for (const sx of [-1.4, 1.4]) for (const sz of [-2.1, 2.1]) tb.cyl(0.48, 0.48, 0.22, 8, '#1e2126', sx, 0.5, -c * 7.6 + sz, 0, 0, Math.PI / 2);
    }
    engine.add(tb.mesh('train', vcMaterial(), true, true));
    engine.position.set(railX, 0.2, railZ);
    group.add(engine);
  }
  kit.onUpdate((dt, time) => {
    const z = railZ + 17 + Math.sin(time * 0.2) * 30;
    engine.position.z = z;
    engine.rotation.y = Math.cos(time * 0.14) >= 0 ? 0 : Math.PI;
  });

  // --- Trees, hay bales, pond, water tower, windmill -------------------------
  const avoid = [
    { x: -62, z: -48, r: 25 }, { x: 105, z: -45, r: 25 },
    { x: 94, z: 67, r: 25 }, { x: -88, z: 62, r: 25 },
    { x: -42, z: 0, r: 12 }, { x: -10, z: -60, r: 12 }, { x: -115, z: 50, r: 11 },
    { x: 80, z: 82, r: 10 }, { x: railX - 6, z: railZ, r: 58 },
  ];
  const roundSpots = scatterSpots(kit, coast, 100, { minTrack: MIN + 6, minCoast: 3, clearance: 4.4, avoid, minAvoid: 1.0, tries: 220 });
  const pineSpots = scatterSpots(kit, coast, 48, { minTrack: MIN + 7, minCoast: 3.5, clearance: 4.2, avoid, minAvoid: 1.0, tries: 200 });
  addTreeScatter(kit, group, roundSpots, {
    canopyGeos: [roundCanopyGeo()],
    colors: ['#5a9a4a', '#6fae55', '#4b8742', '#86b95a', '#d9a441'],
    name: 'country-trees', baseScale: 2.35,
  });
  addTreeScatter(kit, group, pineSpots, {
    canopyGeos: [pineCanopyGeo()],
    colors: ['#3e7450', '#4a8559', '#356847'],
    name: 'country-pines', baseScale: 2.35,
  });

  // Pond in the south-east pocket
  const pond = createBuilder(kit);
  const POND = { x: -10, z: -60 };
  pond.cyl(8.5, 9.0, 0.05, 14, '#5fa9b8', POND.x, 0.02, POND.z);
  pond.cyl(6.0, 6.5, 0.06, 12, '#3f90aa', POND.x, 0.03, POND.z);
  pond.cyl(2.8, 3.2, 0.07, 10, '#67b8cf', POND.x - 2, 0.04, POND.z + 1);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    pond.box(1.6, 0.5, 1.0, '#9aa08c', POND.x + Math.cos(a) * 9.2, 0.2, POND.z + Math.sin(a) * 9.2, 0, a, 0);
  }
  group.add(pond.mesh('pond', vcMaterial(), false, true));
  group.add(kit.createSandPatch(POND.x, POND.z, 11, '#c9b98a', 61));

  // Water tower in the north-west pocket
  const tower = createBuilder(kit);
  const TX = -115, TZ = 50;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tower.beam(TX + sx * 3.4, 0, TZ + sz * 3.4, TX + sx * 2.2, 9.2, TZ + sz * 2.2, 0.4, '#7a5a3a');
  tower.beam(TX - 3.3, 3.8, TZ - 3.3, TX + 3.3, 3.8, TZ + 3.3, 0.22, '#8f6a46');
  tower.beam(TX + 3.3, 3.8, TZ - 3.3, TX - 3.3, 3.8, TZ + 3.3, 0.22, '#8f6a46');
  tower.cyl(5.0, 5.15, 4.2, 10, '#9a744f', TX, 11.4, TZ);
  for (const y of [10.5, 11.4, 12.4]) tower.cyl(5.22, 5.22, 0.24, 10, '#4f4034', TX, y, TZ);
  tower.cone(5.9, 2.3, 10, '#4a3b32', TX, 14.7, TZ);
  tower.cyl(0.16, 0.2, 1.8, 6, '#4a3b32', TX, 16.7, TZ);
  group.add(tower.mesh('infield-water-tower', vcMaterial(), true, true));
  group.add(kit.createSandPatch(TX, TZ, 11.5, '#cdb58e', 63));

  // Hay bales + a little farmhouse in the north-east pocket
  const props = createBuilder(kit);
  for (let i = 0; i < 10; i++) {
    const hx = 63 + (i % 4) * 3.4 + rand() * 2, hz = 78 + Math.floor(i / 4) * 4.6 + rand() * 2;
    props.cyl(0.75, 0.75, 1.55, 9, i % 2 ? '#d9b45a' : '#c9a34a', hx, 0.75, hz, 0, rand() * 2, Math.PI / 2);
  }
  group.add(props.mesh('hay-bales', vcMaterial(), true, true));
  const farm = kit.createGableBuilding({ width: 9, height: 4.2, depth: 7, wall: '#e6d7bd', roof: '#7a4a3d', trim: '#a89c8c', door: '#3f6f8f', windows: 2, roofHeight: 2.6 });
  farm.position.set(80, 0, 82); farm.rotation.y = -0.5; group.add(farm);

  // Wind pump in the south-west pocket
  const wb = createBuilder(kit);
  const WX = -100, WZ = 80;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) wb.beam(WX + sx * 2.4, 0, WZ + sz * 2.4, WX + sx * 0.6, 12, WZ + sz * 0.6, 0.26, '#7a5a3a');
  wb.beam(WX - 1.2, 4.2, WZ - 1.2, WX + 1.2, 4.2, WZ + 1.2, 0.16, '#8f6a46');
  wb.beam(WX + 1.2, 4.2, WZ - 1.2, WX - 1.2, 4.2, WZ + 1.2, 0.16, '#8f6a46');
  wb.box(0.8, 0.8, 0.8, '#6f4e34', WX, 12.3, WZ);
  wb.beam(WX, 12.3, WZ - 0.6, WX, 12.3, WZ - 3.0, 0.16, '#7a5a3a');
  wb.box(0.18, 1.6, 2.0, '#b33a2f', WX, 12.4, WZ - 3.5);
  const rotor = createBuilder(kit);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    rotor.box(0.42, 2.0, 0.1, k % 2 ? '#e8e0cc' : '#d1c5a8', Math.cos(a) * 1.4, Math.sin(a) * 1.4, 0.5, 0, 0, a);
  }
  rotor.cyl(0.22, 0.22, 0.5, 8, '#4a3b32', 0, 0, 0.5, Math.PI / 2, 0, 0);
  const pumpRotor = rotor.mesh('windpump-rotor', vcMaterial(), true, false);
  pumpRotor.position.set(WX, 12.3, WZ + 0.75);
  group.add(wb.mesh('windpump', vcMaterial(), true, true));
  group.add(pumpRotor);
  kit.onUpdate((dt) => { pumpRotor.rotation.z += dt * 2.2; });

  return { coast };
}
