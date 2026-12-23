// Sun Temple — a grassy jungle circuit looping around a towering Aztec stepped
// pyramid, with stone plazas, a ball court, jungle canopy and a jungle cenote.
import * as THREE from 'three';
import {
  createBuilder, vcMaterial, addLand, addWideGround, scatterSpots, addTreeScatter,
  instancedMesh, roundCanopyGeo, pineCanopyGeo, palmTrunkGeo, palmLeavesGeo,
  jitterRockGeo, addPixelSign, TAU,
} from './drop1Kit.js';

const controlPoints = [
  [196.1, 0], [193.2, 8.3], [192.9, 16.7], [194.1, 25.8], [195.4, 35.5], [195, 45.4], [192.3, 54.9], [187.4, 63.5],
  [180.9, 71.2], [173.6, 78.2], [165.8, 85], [157.6, 91.6], [148.6, 97], [139.2, 100.3], [128.9, 100.8], [118.1, 98],
  [107.1, 93.1], [96.2, 87.7], [85.7, 84.1], [76, 84.1], [67.2, 88.5], [59.1, 96.9], [51.2, 107.6], [43.3, 118.3],
  [34.8, 126.4], [25.5, 130.6], [15.3, 130.3], [4.8, 126.3], [-5.6, 120.3], [-15.6, 114.5], [-25.3, 110.2], [-34.5, 107.9],
  [-43.7, 107.4], [-53, 107.5], [-62.4, 107.4], [-71.6, 106.3], [-80.8, 104.4], [-89.9, 102.3], [-99.4, 100.7], [-109.6, 100.2],
  [-120.5, 100.3], [-131.9, 100], [-142.6, 98.1], [-151.8, 93.2], [-158.4, 84.9], [-162.1, 73.6], [-163.7, 60.6], [-164.6, 47.8],
  [-166.3, 36.8], [-170.5, 28.6], [-177.8, 23.5], [-188.1, 20.2], [-199.9, 17.1], [-211.4, 11.1], [-219.2, 0], [-219.6, -13.7],
  [-214.2, -24.6], [-205.6, -32.3], [-196.1, -37.9], [-186.9, -43], [-178.4, -48.3], [-170.6, -54], [-162.9, -59.7], [-154.8, -65],
  [-146.2, -69.4], [-137.3, -73], [-128.7, -76.6], [-120.7, -81.2], [-113.9, -87.8], [-107.9, -96.6], [-101.9, -107.1], [-95.1, -117.6],
  [-86.8, -126.1], [-77.1, -130.5], [-66.2, -130], [-55.1, -124.7], [-44.4, -116.5], [-34.5, -107.9], [-25.4, -101.3], [-16.4, -98.3],
  [-7, -99.4], [2.6, -103.8], [12.7, -109.5], [23.1, -114.6], [33.4, -117.7], [43.3, -118.2], [52.8, -116.7], [62.2, -114],
  [71.5, -111], [80.8, -108.5], [90.2, -106.2], [99.5, -103.6], [108.6, -99.7], [117.2, -94.2], [125.3, -87.1], [132.8, -79.5],
  [140.3, -72.8], [147.9, -68.7], [156.7, -67.6], [167.4, -68.7], [180.1, -70.2], [193.8, -69.4], [206, -64.5], [214.3, -55.7],
  [217.1, -44], [214.6, -31.5], [208.6, -19.6], [201.7, -9.1],
];

export default {
  id: 'aztec',
  name: 'Sun Temple',
  themeLabel: 'Drop 1 · Aztec Jungle',
  shortLabel: 'Aztec Temple',
  collection: 'drop1',
  blurb: 'A lush grassy circuit circling a giant Aztec stepped pyramid and ancient ball court.',
  seed: 20261229,
  controlPoints,
  palette: {
    sky: '#8fd3df',
    fog: { color: '#c5e4d5', near: 290, far: 800 },
    hemi: { sky: '#f2ffe8', ground: '#577a42', intensity: 1.32 },
    sun: { color: '#fff0cc', intensity: 2.75 },
    offroadLabel: 'GRASS',
    track: {
      asphalt: '#5b5b52',
      runoffA: '#89b35e',
      runoffB: '#7ca653',
      edgeLine: '#f2e8c8',
      cream: '#f2e8c8',
      wallPattern: ['#c9b68e', '#c9b68e', '#2f918b', '#c9b68e', '#d9a13c', '#c9b68e', '#b5533f', '#c9b68e', '#2f918b', '#c9b68e'],
      wallInner: '#d2c4a4',
      wallOuter: '#a89878',
      checkerDark: '#2d2c27',
      postA: '#b5533f',
      postB: '#f2e8c8',
      finial: '#d9a13c',
      flagColors: ['#b5533f', '#d9a13c', '#2f918b', '#f2e8c8', '#6b9a4a'],
    },
    minimap: {
      bg: 'rgba(206, 234, 212, 0.86)',
      land: '#86b764',
      shoulder: '#9ec06e',
      road: '#5b5b52',
      start: '#f2e8c8',
    },
  },
  camera: { menuFocus: { x: -10, z: 10 }, menuRadius: 248, menuHeight: 168 },
  buildWorld(track, kit) {
    return buildAztecWorld(track, kit);
  },
};

function buildAztecWorld(track, kit) {
  const T = kit.THREE;
  const group = kit.group;
  const rand = kit.rand;
  const MIN = kit.MIN_FROM_TRACK;
  const body = createBuilder(kit);
  const glow = createBuilder(kit);

  addLand(kit, group, track, {
    margin: 34, marginWaves: 4.6, topColor: '#79ac58', capBand: '#c6ae7c',
    rockBand: '#9c8259', rockDark: '#836b48', cliffDrop: -7, capHeight: -1.5, seed: 1325,
  });
  addWideGround(kit, group, { colorA: '#6ea250', colorB: '#5f9246', y: -2.5, seed: 77 });
  const coast = kit.coast;

  const STONE_A = '#c6b590', STONE_B = '#b4a37f', STONE_D = '#958565', STONE_L = '#d8c9a6';
  const TEAL = '#2f918b', RED = '#b5503c', GOLD = '#d9a13c', MOSS = '#6f9a50';

  // --- MASSIVE stepped Sun Pyramid (main temple) -----------------------------
  const PX = -45, PZ = -8;
  {
    const pb = createBuilder(kit);
    const tiers = [
      { s: 90, h: 6.0 }, { s: 78, h: 5.8 }, { s: 66, h: 5.6 }, { s: 54, h: 5.4 },
      { s: 43, h: 5.2 }, { s: 32, h: 5.0 }, { s: 22, h: 4.8 }, { s: 13, h: 4.6 },
    ];
    let y = 0;
    pb.box(98, 1.0, 98, STONE_D, PX, 0.5, PZ);
    for (let t = 0; t < tiers.length; t++) {
      const { s, h } = tiers[t];
      pb.box(s, h, s, t % 2 ? STONE_B : STONE_A, PX, y + 1.0 + h / 2, PZ);
      pb.box(s + 0.28, 0.86, s + 0.28, t % 2 ? TEAL : RED, PX, y + 1.0 + h - 0.78, PZ);
      pb.box(s + 0.2, 0.3, s + 0.2, MOSS, PX, y + 1.0 + h + 0.04, PZ);
      for (const face of [0, 1, 2, 3]) {
        const ang = (face * Math.PI) / 2;
        const half = s / 2 + 0.18;
        const nx = Math.sin(ang), nz = Math.cos(ang);
        for (let k = -half + 3.0; k <= half - 3.0; k += 5.6) {
          const bx = PX + nx * half + Math.cos(ang) * k;
          const bz = PZ + nz * half - Math.sin(ang) * k;
          pb.box(2.5, 0.68, 0.3, t % 2 ? GOLD : STONE_L, bx, y + 1.0 + h - 1.85, bz, 0, ang, 0);
        }
      }
      if (t % 2 === 1) {
        for (let face = 0; face < 4; face++) {
          const ang = (face * Math.PI) / 2;
          const half = s / 2 + 0.55;
          const nx = Math.sin(ang), nz = Math.cos(ang);
          const bx = PX + nx * half, bz = PZ + nz * half;
          pb.box(3.1, 2.2, 1.6, STONE_L, bx, y + 1.0 + h * 0.44, bz, 0, ang, 0);
          pb.box(0.85, 0.66, 0.6, TEAL, bx + nx * 0.7 - nz * 0.7, y + 1.0 + h * 0.46, bz + nz * 0.7 + nx * 0.7, 0, ang, 0);
          pb.box(0.85, 0.66, 0.6, TEAL, bx + nx * 0.7 + nz * 0.7, y + 1.0 + h * 0.46, bz + nz * 0.7 - nx * 0.7, 0, ang, 0);
        }
      }
      y += h;
    }
    const top = y + 1.0;
    // summit temple
    pb.box(19, 8.0, 15, STONE_A, PX, top + 4.0, PZ - 1.0);
    pb.box(20.8, 0.75, 16.8, STONE_D, PX, top + 8.1, PZ - 1.0);
    pb.box(12, 5.2, 10, STONE_B, PX, top + 9.3, PZ + 0.2);
    pb.box(13.4, 0.6, 11.4, STONE_L, PX, top + 12.2, PZ + 0.2);
    pb.box(5.2, 6.8, 0.5, '#2c2118', PX, top + 4.0, PZ + 6.85);
    glow.box(3.1, 5.0, 0.56, '#ffb347', PX, top + 3.7, PZ + 6.92);
    // roof comb + gold glyphs
    pb.box(14, 3.0, 1.6, RED, PX, top + 13.9, PZ + 0.2);
    for (let k = -2; k <= 2; k++) pb.box(1.5, 1.9, 1.7, GOLD, PX + k * 2.7, top + 14.0, PZ + 0.2);
    // temple pillars, banners, braziers
    for (const sx of [-6.5, 6.5]) {
      pb.box(1.9, 5.4, 1.9, TEAL, PX + sx, top + 2.7, PZ + 7.5);
      pb.box(2.5, 0.6, 2.5, GOLD, PX + sx, top + 5.55, PZ + 7.5);
    }
    for (const sx of [-7.5, 7.5]) for (const sz of [-4.8, 7.0]) {
      pb.cyl(1.05, 1.4, 1.7, 8, STONE_D, PX + sx, top + 9.0, PZ + sz);
      glow.cone(1.05, 2.4, 6, '#ff9c33', PX + sx, top + 11.2, PZ + sz);
      glow.cone(0.55, 1.7, 6, '#ffe27a', PX + sx, top + 11.7, PZ + sz);
    }
    // colossal central staircase on the south face
    const zFoot = PZ + 45 + 18, zTopStair = PZ + 8;
    const stepCount = 48;
    for (let k = 0; k < stepCount; k++) {
      const t = k / (stepCount - 1);
      const ty = top * (k + 1) / stepCount;
      const z = zFoot - t * (zFoot - zTopStair);
      pb.box(12.4, ty, 1.05, k % 6 === 0 ? STONE_L : k % 2 ? STONE_A : STONE_B, PX, cy0(ty), z);
      if (k % 2 === 0) {
        for (const sx of [-1, 1]) {
          pb.box(2.3, ty + 1.4, 2.3, STONE_D, PX + sx * 7.2, cy0(ty + 1.4), z);
          if (k % 8 === 0) glow.box(0.8, 0.8, 0.8, '#ffb347', PX + sx * 7.2, ty + 1.8, z);
        }
      }
    }
    function cy0(h) { return h / 2; }
    // giant feathered serpent heads flanking the stairs
    for (const sx of [-1, 1]) {
      const bx = PX + sx * 12.0;
      pb.box(5.0, 4.4, 5.6, STONE_L, bx, 3.2, zFoot + 2.2);
      pb.box(3.8, 2.6, 2.6, STONE_A, bx, 2.2, zFoot + 5.5);
      pb.box(4.2, 0.9, 3.8, TEAL, bx, 5.0, zFoot + 4.0);
      pb.box(0.9, 0.9, 0.9, GOLD, bx, 3.5, zFoot + 6.9);
      for (let f = 0; f < 4; f++) pb.box(4.3, 0.45, 1.9, f % 2 ? GOLD : RED, bx, 5.7 + f * 0.55, zFoot + 1.9 - f * 0.4);
    }
    // tzompantli skull rack beside the stairs
    for (let k = 0; k < 6; k++) {
      pb.box(0.4, 3.6, 0.4, '#6b4e32', PX - 19 + k * 1.7, 1.8, zFoot + 0.5);
      pb.box(0.4, 3.6, 0.4, '#6b4e32', PX - 19 + k * 1.7, 1.8, zFoot + 3.2);
    }
    pb.beam(PX - 19.6, 3.5, zFoot + 0.5, PX - 10.9, 3.5, zFoot + 0.5, 0.36, '#6b4e32');
    pb.beam(PX - 19.6, 3.5, zFoot + 3.2, PX - 10.9, 3.5, zFoot + 3.2, 0.36, '#6b4e32');
    for (let k = 0; k < 7; k++) {
      pb.box(1.2, 1.5, 1.2, STONE_L, PX - 18.3 + k * 1.15, 2.65, zFoot + 1.85);
      pb.box(0.26, 0.3, 1.25, '#3a2f26', PX - 18.65 + k * 1.15, 2.78, zFoot + 1.85);
      pb.box(0.26, 0.3, 1.25, '#3a2f26', PX - 17.95 + k * 1.15, 2.78, zFoot + 1.85);
    }
    group.add(pb.mesh('great-sun-pyramid', vcMaterial(), true, true));
    group.add(kit.createSandPatch(PX, PZ + 8, 54, '#c9bd9a', 901));

    // wide ceremonial plaza at the stair foot
    const pl = createBuilder(kit);
    const PLAZA_Z = zFoot + 13;
    pl.box(78, 0.1, 22, '#b9ad90', PX, 0.06, PLAZA_Z);
    pl.box(74, 0.12, 19, '#c4b896', PX, 0.08, PLAZA_Z);
    // rows of carved pillars / braziers along the plaza back edge
    for (let k = 0; k < 8; k++) {
      pl.box(2.8, 2.2, 2.8, STONE_D, PX - 33 + k * 9.4, 1.15, PLAZA_Z - 10.2);
      pl.cyl(0.9, 1.1, 5.4, 7, STONE_B, PX - 36 + k * 10.3, 2.7, PLAZA_Z - 9.0);
      pl.box(2.6, 0.65, 2.6, STONE_D, PX - 36 + k * 10.3, 5.65, PLAZA_Z - 9.0);
    }
    group.add(pl.mesh('temple-plaza', vcMaterial(), true, true));
  }

  // --- Second big temple (north-east) ---------------------------------------
  {
    const sb = createBuilder(kit);
    const SX = 42, SZ = 32;
    let y = 0;
    sb.box(58, 0.8, 58, STONE_D, SX, 0.4, SZ);
    for (const [s, h] of [[52, 5.2], [42, 5.0], [32, 4.8], [23, 4.6], [14, 4.4], [8.5, 4.2]]) {
      sb.box(s, h, s, y > 1 ? STONE_A : STONE_B, SX, y + 0.8 + h / 2, SZ);
      sb.box(s + 0.28, 0.7, s + 0.28, '#2f918b', SX, y + 0.8 + h - 0.62, SZ);
      y += h;
    }
    y += 0.8;
    sb.box(9.2, 5.4, 7.8, STONE_A, SX, y + 2.7, SZ);
    sb.box(10.6, 0.65, 9.2, STONE_D, SX, y + 5.7, SZ);
    sb.box(3.4, 3.8, 0.45, '#2c2118', SX, y + 2.4, SZ + 3.95);
    glow.box(2.0, 2.8, 0.5, '#ffb347', SX, y + 2.15, SZ + 4.02);
    for (const sx of [-4.2, 4.2]) {
      sb.cyl(0.85, 1.1, 1.5, 8, STONE_D, SX + sx, y + 6.4, SZ + 3.2);
      glow.cone(0.8, 1.8, 6, '#ff9c33', SX + sx, y + 8.1, SZ + 3.2);
    }
    const zFoot = SZ + 25 + 10;
    for (let k = 0; k < 32; k++) {
      const t = k / 31;
      const ty = y * (k + 1) / 32;
      const z = zFoot - t * (zFoot - (SZ + 4));
      sb.box(7.0, ty, 0.86, STONE_L, SX, ty / 2, z);
    }
    group.add(sb.mesh('small-pyramid', vcMaterial(), true, true));
    group.add(kit.createSandPatch(SX, SZ, 34, '#c9bd9a', 902));
  }

  // --- Bigger ball court (north-west) ---------------------------------------
  {
    const sb = createBuilder(kit);
    const bx = 8, bz = -52;
    sb.box(18, 0.3, 54, '#c2b592', bx, 0.16, bz);
    sb.box(8, 0.34, 54, '#b3a582', bx, 0.2, bz);
    for (const sx of [-1, 1]) {
      sb.box(5.0, 6.4, 32, STONE_A, bx + sx * 9.4, 3.2, bz);
      sb.box(6.0, 0.8, 33, STONE_D, bx + sx * 9.4, 6.8, bz);
      sb.box(2.8, 2.6, 2.6, '#2f918b', bx + sx * 9.4, 3.8, bz - 12);
      sb.box(2.8, 2.6, 2.6, '#d9a13c', bx + sx * 9.4, 3.8, bz + 12);
      sb.torus(2.0, 0.5, STONE_L, bx + sx * 9.4, 7.2, bz, 0, 0, sx * Math.PI / 2, 5, 16);
      // sloped stone benches with carved panels
      for (let k = -1; k <= 1; k += 2) {
        sb.box(3.6, 1.0, 8.5, STONE_B, bx + sx * 6.0, 1.1, bz + k * 8.5);
        sb.box(0.25, 0.7, 6.0, TEAL, bx + sx * 4.2, 1.35, bz + k * 8.5);
      }
    }
    for (const dz of [-28, 28]) {
      sb.box(5.2, 4.0, 3.0, STONE_L, bx, 2.2, bz + dz);
      sb.box(1.8, 1.5, 1.5, '#b5503c', bx, 2.8, bz + dz + Math.sign(dz) * 1.8);
      sb.box(3.2, 0.6, 2.4, GOLD, bx, 4.5, bz + dz);
    }
    group.add(sb.mesh('ball-court', vcMaterial(), true, true));
    group.add(kit.createSandPatch(bx, bz, 34, '#c5b894', 903));
  }

  // --- Colossal stone heads around the circuit --------------------------------
  {
    const sb = createBuilder(kit);
    const heads = [
      [-135, -62, 0.4], [120, -48, -0.4], [128, 58, -0.3], [-140, 62, 0.25],
      [-120, 0, 0.7], [-10, 76, -0.2], [88, -78, 0.5], [-88, -66, 1.0],
    ];
    for (const [hx, hz, ry] of heads) {
      const n = track.nearest(hx, hz);
      if (Math.hypot(n.cx - hx, n.cz - hz) < 15) continue;
      sb.box(6.4, 1.5, 6.4, STONE_D, hx, 0.75, hz, 0, ry, 0);
      sb.box(5.2, 5.0, 4.8, STONE_A, hx, 4.0, hz, 0, ry, 0);
      sb.box(6.0, 1.3, 5.5, STONE_L, hx, 6.55, hz, 0, ry, 0);
      sb.box(3.5, 0.85, 0.85, STONE_D, hx + Math.sin(ry) * 2.4, 4.7, hz + Math.cos(ry) * 2.4, 0, ry, 0);
      sb.box(1.2, 0.65, 0.65, '#2f918b', hx + Math.sin(ry) * 2.7 - Math.cos(ry) * 1.25, 5.1, hz + Math.cos(ry) * 2.7 + Math.sin(ry) * 1.25, 0, ry, 0);
      sb.box(1.2, 0.65, 0.65, '#2f918b', hx + Math.sin(ry) * 2.7 + Math.cos(ry) * 1.25, 5.1, hz + Math.cos(ry) * 2.7 - Math.sin(ry) * 1.25, 0, ry, 0);
      sb.box(1.9, 0.65, 0.65, '#7a2e22', hx + Math.sin(ry) * 2.7, 3.2, hz + Math.cos(ry) * 2.7, 0, ry, 0);
      for (const k of [-1, 0, 1]) sb.box(1.3, 2.4, 0.55, k === 0 ? '#d9a13c' : '#b5503c', hx + Math.cos(ry) * k * 1.8, 8.3, hz - Math.sin(ry) * k * 1.8, 0, ry, 0);
    }
    group.add(sb.mesh('colossal-heads', vcMaterial(), true, true));
  }

  // --- Cenote with cliff waterfall ------------------------------------------
  {
    const wb = createBuilder(kit);
    const WX = -112, WZ = 30;
    wb.cyl(18.5, 19.6, 0.22, 20, '#8c8064', WX, 0.11, WZ);
    wb.cyl(16.2, 17.0, 0.24, 20, '#2f8f96', WX, 0.13, WZ);
    wb.cyl(11.2, 12.0, 0.26, 18, '#3fa6ac', WX, 0.15, WZ);
    wb.cyl(5.4, 6.2, 0.28, 16, '#62c0c2', WX, 0.17, WZ);
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * TAU;
      if (Math.sin(a) < -0.55) continue;
      wb.ico(2.6 + (k % 3) * 0.9, k % 2 ? '#9a8d70' : '#857a60', WX + Math.cos(a) * 20.5, 1.4, WZ + Math.sin(a) * 20.5, 1.4, 1.3, 1.3, a);
    }
    const cliffZ = WZ - 20.5;
    wb.box(13, 15, 6, '#8f8268', WX, 7.5, cliffZ - 2.4);
    wb.box(9, 10, 5, '#7a6f58', WX + 5, 5, cliffZ - 1.9);
    wb.box(7, 6.4, 4.4, '#a19478', WX - 4.6, 3.2, cliffZ - 1.6);
    wb.beam(WX + 15.5, 0.4, WZ - 6, WX + 13.5, 8.5, WZ - 3.5, 0.4, '#6b4c32');
    wb.beam(WX + 13.5, 8.5, WZ - 3.5, WX + 4.5, 3.0, WZ + 0.8, 0.09, '#c9b684');
    group.add(wb.mesh('cenote', vcMaterial(), false, true));
    const fallMat = new T.MeshBasicMaterial({ color: '#bff0f5', transparent: true, opacity: 0.82 });
    const fall = new T.Mesh(new T.BoxGeometry(5.8, 11.5, 0.8), fallMat);
    fall.position.set(WX, 6.8, cliffZ + 1.25);
    group.add(fall);
    const fall2 = new T.Mesh(new T.BoxGeometry(3.1, 10.0, 0.55), new T.MeshBasicMaterial({ color: '#e8fcff', transparent: true, opacity: 0.75 }));
    fall2.position.set(WX + 1.0, 6.1, cliffZ + 1.75);
    group.add(fall2);
    const ripples = [];
    for (let k = 0; k < 6; k++) {
      const ring = new T.Mesh(
        new T.RingGeometry(1.6, 2.1, 14),
        new T.MeshBasicMaterial({ color: '#e4fcff', transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(WX, 0.38, WZ - 13 + k * 4.6);
      ring.userData.phase = k * 0.19;
      group.add(ring);
      ripples.push(ring);
    }
    const glint = new T.Mesh(
      new T.RingGeometry(3.4, 4.1, 16),
      new T.MeshBasicMaterial({ color: '#d8fbfa', transparent: true, opacity: 0.45, side: T.DoubleSide }),
    );
    glint.rotation.x = -Math.PI / 2;
    glint.position.set(WX, 0.42, WZ);
    group.add(glint);
    kit.onUpdate((dt, time) => {
      glint.scale.setScalar(1 + Math.sin(time * 1.4) * 0.12);
      glint.rotation.z = time * 0.2;
      fall.scale.x = 0.92 + Math.sin(time * 5) * 0.06;
      fall2.position.y = 6.1 + Math.sin(time * 4.3) * 0.15;
      for (const ring of ripples) {
        const t = (time * 0.8 + ring.userData.phase) % 1;
        ring.scale.setScalar(0.6 + t * 2.6);
        ring.material.opacity = 0.62 * (1 - t);
      }
    });
    group.add(kit.createSandPatch(WX, WZ, 25, '#9aa06e', 904));
  }

  // --- Mexican street-food stands on the plaza: churros, tacos, elote --------
  const FOOD = {
    churro: { x: PX - 25, z: 84.5, ry: 0 },
    taco: { x: PX, z: 86, ry: 0 },
    elote: { x: PX + 25, z: 88, ry: 0 },
  };
  const boyPos = { x: PX + 12.5, z: 90.5, ry: 0 };
  {
    const fb = createBuilder(kit);
    const signG = createBuilder(kit);

    function stallBase(cx, cz, ry, awnA, awnB, trim) {
      // counter + base + 4 posts
      fb.box(8.6, 0.5, 0.4, '#6f4e32', cx, 0.25, cz + 1.9);
      fb.box(8.8, 1.2, 3.8, '#b98a5a', cx, 0.7, cz);
      fb.box(9.2, 0.18, 4.2, '#e0b57e', cx, 1.36, cz);
      fb.box(8.4, 1.5, 0.35, '#8a5a36', cx, 1.7, cz + 1.95);
      for (const sx of [-4.1, 4.1]) for (const sz of [-1.75, 1.75]) {
        fb.box(0.3, 4.3, 0.3, '#7a5234', cx + sx, 2.25, cz + sz);
      }
      // countertop jars/bowls
      for (let k = 0; k < 4; k++) {
        fb.cyl(0.36, 0.42, 0.52, 8, ['#d9a441', '#b5503c', '#4f8a4a', '#e8ded0'][k], cx - 2.7 + k * 1.8, 1.72, cz + 1.55);
      }
      // striped awning
      for (let k = 0; k < 8; k++) {
        fb.box(1.24, 0.18, 5.2, k % 2 ? awnB : awnA, cx - 4.4 + k * 1.25, 4.25, cz + 0.15, 0.26, 0, 0);
      }
      fb.box(10.4, 0.34, 0.5, trim, cx, 3.72, cz + 2.45);
      // little string lights
      for (let k = -3; k <= 3; k++) glow.sphere(0.2, ['#ff5a5a', '#ffe27a', '#62f7ff', '#7bd389'][(k + 3) % 4], cx + k * 1.45, 4.7, cz + 1.7);
    }

    // Churro stand: fryer, trays of golden churros, hanging churros
    {
      const { x: cx, z: cz } = FOOD.churro;
      stallBase(cx, cz, 0, '#3f7fd0', '#fff6e8', '#d93434');
      // fryer vat
      fb.box(2.6, 1.0, 1.6, '#6a7480', cx + 2.4, 1.95, cz - 0.2);
      fb.box(2.2, 0.18, 1.25, '#e8b93f', cx + 2.4, 2.24, cz - 0.2);
      fb.box(0.25, 1.8, 0.25, '#3f4852', cx + 3.9, 2.65, cz - 0.4);
      // trays of churros on the counter
      for (let t = 0; t < 2; t++) {
        fb.box(2.4, 0.16, 1.25, '#c9d0d6', cx - 3.0 + t * 2.8, 1.55, cz + 1.65);
        for (let k = 0; k < 7; k++) {
          fb.cyl(0.1, 0.1, 1.7, 5, k % 2 ? '#d99a45' : '#c98432', cx - 3.8 + t * 2.8 + (k % 4) * 0.5, 1.78, cz + 1.45 + Math.floor(k / 4) * 0.35, 0, 0.1, Math.PI / 2);
        }
      }
      // hanging churros rack on the right side
      fb.beam(cx + 4.0, 4.0, cz - 1.5, cx + 4.0, 4.0, cz + 1.6, 0.22, '#7a5234');
      for (let k = 0; k < 5; k++) {
        fb.cyl(0.12, 0.12, 3.4, 6, k % 2 ? '#d99a45' : '#c47f2e', cx + 4.45, 2.3, cz - 1.3 + k * 0.62, 0.2, 0, 0.05);
      }
      // giant churro sculpture on the counter corner
      fb.cyl(0.32, 0.34, 2.7, 7, '#cf8c3c', cx - 4.3, 2.6, cz + 1.7, 0.55, 0.3, 0.2);
      addPixelSign(signG, 'CHURROS', { x: cx, y: 5.55, z: cz + 1.9, yaw: 0, pixel: 0.34, color: '#ffe27a', depth: 0.26, backing: '#243a5e', backingColor: '#16243a', margin: 0.5 });
    }

    // Taco stand: griddle, tortillas, colorful toppings, giant taco sign
    {
      const { x: cx, z: cz } = FOOD.taco;
      stallBase(cx, cz, 0, '#3f9a55', '#fff6e8', '#b5503c');
      // flat griddle + tortilla stack + fillings trays
      fb.box(3.0, 0.35, 1.8, '#3a3f47', cx - 2.4, 1.62, cz - 0.1);
      fb.box(2.6, 0.12, 1.45, '#d9a441', cx - 2.4, 1.84, cz - 0.1);
      for (let k = 0; k < 5; k++) fb.cyl(0.55, 0.55, 0.13, 12, '#f0d896', cx + 2.3, 1.68 + k * 0.11, cz - 0.6);
      for (let k = 0; k < 3; k++) {
        fb.box(1.5, 0.4, 1.05, '#c9d0d6', cx + 0.4 + k * 1.55, 1.66, cz + 1.55);
        fb.box(1.2, 0.25, 0.85, ['#7a3f24', '#6fae4c', '#f2c14e'][k], cx + 0.4 + k * 1.55, 1.98, cz + 1.55);
      }
      // vertical trompo (al pastor) with pineapple on top
      fb.cyl(0.55, 0.75, 2.3, 10, '#b04a2e', cx + 4.15, 2.8, cz - 1.1);
      fb.cyl(0.16, 0.18, 3.4, 6, '#8f8a80', cx + 4.15, 2.9, cz - 1.1);
      fb.cyl(0.42, 0.42, 0.6, 8, '#e8c14a', cx + 4.15, 4.55, cz - 1.1);
      fb.cone(0.3, 0.8, 6, '#5f8f3d', cx + 4.15, 4.25, cz - 1.1);
      // giant taco on the roof
      fb.sphere(1.15, '#f0c96a', cx - 2.9, 5.25, cz - 0.7, 1.5, 0.55, 0.95, 10, 6);
      fb.sphere(1.05, '#6fae4c', cx - 2.9, 5.38, cz - 0.7, 1.35, 0.32, 0.85, 9, 5);
      fb.sphere(0.85, '#b5503c', cx - 2.9, 5.48, cz - 0.7, 1.05, 0.26, 0.7, 8, 5);
      addPixelSign(signG, 'TACOS', { x: cx, y: 5.62, z: cz + 1.9, yaw: 0, pixel: 0.42, color: '#ffd23e', depth: 0.26, backing: '#244a2f', backingColor: '#16301e', margin: 0.5 });
    }

    // Elote stand: corn pot, cobs on sticks, toppings, giant elote sign
    {
      const { x: cx, z: cz } = FOOD.elote;
      stallBase(cx, cz, 0, '#e8b93f', '#c9342f', '#3f9a55');
      // big corn pot (metal cylinder) with corn cobs sticking out
      fb.cyl(1.35, 1.2, 1.7, 12, '#8d969f', cx + 2.5, 2.2, cz - 0.2);
      fb.cyl(1.25, 1.25, 0.15, 12, '#c9d0d6', cx + 2.5, 3.05, cz - 0.2);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        fb.cyl(0.32, 0.32, 1.8, 8, '#f2c93f', cx + 2.5 + Math.cos(a) * 0.45, 3.75, cz - 0.2 + Math.sin(a) * 0.45, 0.15, a, 0.15);
        fb.cone(0.38, 0.9, 7, '#6aa846', cx + 2.5 + Math.cos(a) * 0.55, 4.55, cz - 0.2 + Math.sin(a) * 0.55);
      }
      // tray of prepared elotes on sticks (corn + white cheese + chili)
      fb.box(3.2, 0.16, 1.4, '#c9d0d6', cx - 2.2, 1.55, cz + 1.6);
      for (let k = 0; k < 4; k++) {
        const ex = cx - 3.4 + k * 0.85;
        fb.cyl(0.2, 0.2, 1.4, 7, '#f2c93f', ex, 1.85, cz + 1.55, 0, 0.2, Math.PI / 2);
        fb.cyl(0.215, 0.215, 0.55, 7, '#fff3d6', ex, 1.87, cz + 1.55, 0, 0.2, Math.PI / 2);
        fb.cyl(0.03, 0.03, 1.4, 5, '#d9c79a', ex + 0.95, 1.85, cz + 1.55, 0, 0.2, Math.PI / 2);
      }
      // condiment bottles: mayo, cheese, chili powder
      for (let k = 0; k < 3; k++) {
        fb.cyl(0.24, 0.28, 1.05, 8, ['#fff3d6', '#f2c14e', '#c9342f'][k], cx - 0.1 + k * 0.65, 2.0, cz + 0.7);
        fb.cone(0.13, 0.45, 6, ['#fff3d6', '#f2c14e', '#c9342f'][k], cx - 0.1 + k * 0.65, 2.72, cz + 0.7);
      }
      // giant elote statue on the roof
      fb.cyl(0.6, 0.62, 2.5, 10, '#f2c93f', cx - 3.1, 5.35, cz - 0.4);
      fb.cyl(0.64, 0.64, 1.2, 10, '#fff3d6', cx - 3.1, 5.5, cz - 0.4);
      fb.box(0.16, 2.4, 0.16, '#d9c79a', cx - 3.1, 6.8, cz - 0.4);
      for (const s of [-1, 1]) fb.cone(0.7, 1.8, 7, '#6aa846', cx - 3.1 + s * 0.55, 4.9, cz - 0.4, 0, 0, s * 0.4);
      addPixelSign(signG, 'ELOTE', { x: cx, y: 5.55, z: cz + 1.9, yaw: 0, pixel: 0.42, color: '#fff3d6', depth: 0.26, backing: '#7a2e22', backingColor: '#4f1f17', margin: 0.5 });
    }

    // small cafe tables & stools on the plaza
    for (const [tx, tz] of [[PX - 12, 81], [PX + 12, 81], [PX + 37, 83]]) {
      fb.cyl(0.12, 0.16, 1.1, 6, '#5a4632', tx, 0.55, tz);
      fb.cyl(1.1, 1.1, 0.14, 12, '#d9c6a0', tx, 1.16, tz);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        fb.cyl(0.34, 0.38, 0.55, 8, ['#b5503c', '#3f7d9a', '#e8b93f', '#4f8f5e'][k], tx + Math.cos(a) * 1.8, 0.32, tz + Math.sin(a) * 1.8);
      }
    }
    group.add(fb.mesh('aztec-food-stands', vcMaterial(), true, true));
    group.add(signG.mesh('aztec-food-signs', new T.MeshBasicMaterial({ vertexColors: true }), false, false));
  }

  // --- Waving boy welcoming the racers (with a little spark of fun) ----------
  {
    const bx = boyPos.x, bz = boyPos.z;
    const bb = createBuilder(kit);
    // legs & sandals
    bb.box(0.42, 1.15, 0.44, '#3f6f9a', bx - 0.34, 1.05, bz);
    bb.box(0.42, 1.15, 0.44, '#3f6f9a', bx + 0.34, 1.05, bz);
    bb.box(0.46, 0.22, 0.72, '#7a5234', bx - 0.34, 0.43, bz + 0.12);
    bb.box(0.46, 0.22, 0.72, '#7a5234', bx + 0.34, 0.43, bz + 0.12);
    // colorful shirt torso
    bb.box(1.25, 1.55, 0.72, '#e8483f', bx, 2.35, bz);
    bb.box(1.34, 0.36, 0.8, '#2f918b', bx, 2.55, bz);
    bb.box(1.34, 0.36, 0.8, '#f2c14e', bx, 2.05, bz);
    // left arm down at side
    bb.box(0.36, 1.3, 0.36, '#f4c9a4', bx - 0.86, 2.25, bz, 0, 0, -0.18);
    bb.box(0.42, 0.5, 0.42, '#e8483f', bx - 0.78, 2.8, bz);
    // head, hair, big smile & sombrero
    bb.sphere(0.58, '#f4c9a4', bx, 3.7, bz, 1, 1.05, 1, 10, 8);
    bb.sphere(0.61, '#2a2320', bx, 3.95, bz - 0.12, 1.04, 0.72, 1.02, 10, 6);
    bb.box(0.62, 0.15, 0.18, '#ffffff', bx, 3.48, bz + 0.5);
    bb.ico(0.1, '#2a2320', bx - 0.22, 3.78, bz + 0.52);
    bb.ico(0.1, '#2a2320', bx + 0.22, 3.78, bz + 0.52);
    bb.cyl(1.55, 1.65, 0.16, 16, '#e8b93f', bx, 4.35, bz - 0.05);
    bb.torus(1.45, 0.14, '#b5503c', bx, 4.36, bz - 0.05, Math.PI / 2, 0, 0, 4, 18);
    bb.cone(0.78, 0.95, 10, '#e8b93f', bx, 4.86, bz - 0.05);
    bb.cyl(0.82, 0.82, 0.22, 10, '#b5503c', bx, 4.5, bz - 0.05);
    // poncho / serape drape
    bb.box(1.55, 0.85, 0.86, '#2f918b', bx, 2.85, bz);
    bb.box(1.6, 0.24, 0.9, '#f2c14e', bx, 2.95, bz);
    group.add(bb.mesh('waving-boy', vcMaterial(), true, true));

    // Waving right arm on a pivot so it can swing
    const armB = createBuilder(kit);
    armB.box(0.38, 1.35, 0.38, '#f4c9a4', 0, 0.55, 0);
    armB.box(0.46, 0.52, 0.46, '#e8483f', 0, 1.08, 0);
    armB.sphere(0.32, '#f4c9a4', 0, 1.48, 0, 1, 1, 1, 8, 6);
    const arm = armB.mesh('boy-waving-arm', vcMaterial(), true, true);
    arm.position.set(bx + 0.86, 2.95, bz);
    arm.rotation.z = -2.25;
    group.add(arm);
    // warm sparkle orbs dancing around the wave
    const sparks = [];
    for (let k = 0; k < 6; k++) {
      const sp = new T.Mesh(
        new T.OctahedronGeometry(0.18 + (k % 2) * 0.08, 0),
        new T.MeshBasicMaterial({ color: ['#ffe27a', '#fff3b0', '#ff9c33', '#62f7ff'][k % 4] }),
      );
      sp.position.set(bx + 1.6, 4.1, bz);
      sp.userData = { phase: k * 1.05, r: 0.7 + (k % 3) * 0.28, ox: bx + 1.55, oy: 4.15 + (k % 2) * 0.35, oz: bz + 0.15 };
      group.add(sp);
      sparks.push(sp);
    }
    kit.onUpdate((dt, time) => {
      arm.rotation.z = -2.15 + Math.sin(time * 6.5) * 0.55;
      arm.rotation.x = Math.sin(time * 3.2) * 0.12;
      for (const sp of sparks) {
        const d = sp.userData;
        const a = time * 2.4 + d.phase;
        sp.position.set(d.ox + Math.cos(a) * d.r, d.oy + Math.sin(time * 3 + d.phase) * 0.28, d.oz + Math.sin(a) * 0.35);
        sp.rotation.y = time * 3 + d.phase;
        const sc = 0.75 + 0.45 * Math.abs(Math.sin(time * 4 + d.phase));
        sp.scale.setScalar(sc);
      }
    });
  }

  // --- Dense bigger jungle vegetation ---------------------------------------
  const avoid = [
    { x: PX, z: PZ, r: 62 }, { x: PX, z: PZ + 48, r: 38 },
    { x: 42, z: 32, r: 38 }, { x: 8, z: -52, r: 38 },
    { x: -112, z: 30, r: 30 },
    { x: FOOD.churro.x, z: FOOD.churro.z, r: 11 },
    { x: FOOD.taco.x, z: FOOD.taco.z, r: 11 },
    { x: FOOD.elote.x, z: FOOD.elote.z, r: 11 },
    { x: boyPos.x, z: boyPos.z, r: 7 },
  ];
  const roundSpots = scatterSpots(kit, coast, 150, { minTrack: MIN + 6, minCoast: 3.2, clearance: 5.2, avoid, minAvoid: 1.2, tries: 260 });
  const palmSpots = scatterSpots(kit, coast, 85, { minTrack: MIN + 6, minCoast: 3, clearance: 5.0, avoid, minAvoid: 1.2, tries: 240 });
  const pineSpots = scatterSpots(kit, coast, 46, { minTrack: MIN + 8, minCoast: 4, clearance: 4.8, avoid, minAvoid: 1.0, tries: 200 });
  addTreeScatter(kit, group, roundSpots, {
    canopyGeos: [roundCanopyGeo()],
    colors: ['#3f8a4c', '#4f9a56', '#357a46', '#63a85e', '#7ab85a', '#2f6f42'],
    name: 'jungle-trees', treeScale: [1.0, 1.8], baseScale: 2.8,
    trunkMat: new T.MeshLambertMaterial({ color: '#5a4430', flatShading: true }),
  });
  addTreeScatter(kit, group, pineSpots, {
    canopyGeos: [pineCanopyGeo()],
    colors: ['#3a7d4a', '#46905a', '#327042'],
    name: 'jungle-pines', treeScale: [1.0, 1.55], baseScale: 2.45,
  });
  const palm = palmTrunkGeo();
  const pTrunks = palmSpots.map((p, i) => ({ x: p.x, z: p.z, ry: i * 1.9, s: 1.3 + (i % 5) * 0.16 }));
  const pLeaves = pTrunks.map((it) => ({ ...it }));
  group.add(instancedMesh(palm.geo, pTrunks, new T.MeshLambertMaterial({ color: '#8a6a48', flatShading: true }), { name: 'jungle-palm-trunks' }));
  group.add(instancedMesh(palmLeavesGeo(palm.top), pLeaves, new T.MeshLambertMaterial({ color: '#4f9a55', flatShading: true }), { name: 'jungle-palm-leaves' }));

  // ferns / bushes / mossy rocks
  const bushGeo = new T.IcosahedronGeometry(1, 0);
  const bushes = [];
  for (let i = 0; i < 130; i++) {
    const p = kit.placement(coast, avoid).placePoint(MIN + 2.5, 2.5, 2.4, 0.4, 100);
    if (!p) continue;
    const sc = 1.0 + rand() * 1.7;
    bushes.push({ x: p.x, y: 0.55 * sc, z: p.z, ry: rand() * TAU, sx: sc * 1.3, sy: sc * 0.75, sz: sc, color: ['#4f9a52', '#5fa85c', '#3f8548', '#70b060'][i % 4] });
  }
  group.add(instancedMesh(bushGeo, bushes, new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), { name: 'jungle-bushes' }));
  const rockGeo = jitterRockGeo(kit, 1, 1325, 0.26);
  const rockSpots = scatterSpots(kit, coast, 56, { minTrack: MIN + 6.5, minCoast: 2, clearance: 3.4, tries: 160 });
  const rocks = rockSpots.map((p, i) => ({
    x: p.x, y: 0.55, z: p.z, ry: i * 1.4, s: 1.5 + (i % 4) * 0.8,
    sy: 0.7 + (i % 3) * 0.24, color: ['#a89a80', '#988a70', '#b5a78c'][i % 3],
  }));
  group.add(instancedMesh(rockGeo, rocks, new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), { name: 'jungle-rocks' }));

  // --- Big torches lining the road (follow elevation) ------------------------
  const torchBase = createBuilder(kit);
  for (let s = 20; s < track.length; s += 40) {
    for (const side of [-1, 1]) {
      const p = track.poseAt(s + (side > 0 ? 20 : 0), side * (kit.WALL_OFFSET + 2.0));
      if (kit.distToCenterline(track, p.x, p.z) < kit.WALL_OFFSET + 1.4) continue;
      const y = p.y ?? 0;
      torchBase.cyl(0.18, 0.26, 3.6, 6, '#6a4e32', p.x, y + 1.8, p.z);
      torchBase.cyl(0.55, 0.38, 0.6, 7, '#8a6a46', p.x, y + 3.7, p.z);
      glow.sphere(0.64, '#ffb347', p.x, y + 4.45, p.z, 1, 1.4, 1, 6, 4);
      glow.sphere(0.36, '#ffe27a', p.x, y + 4.7, p.z, 1, 1.4, 1, 6, 4);
    }
  }
  group.add(torchBase.mesh('torch-posts', vcMaterial(), true, true));

  // Flying scarlet macaws
  const birds = [];
  for (let i = 0; i < 9; i++) {
    const bb = createBuilder(kit);
    bb.box(0.5, 0.3, 1.4, '#d93434', 0, 0, 0);
    bb.box(2.7, 0.2, 0.75, '#2f7fd1', -1.45, 0.06, 0, 0, 0, 0.35);
    bb.box(2.7, 0.2, 0.75, '#2f7fd1', 1.45, 0.06, 0, 0, 0, -0.35);
    bb.box(0.4, 0.27, 0.95, '#f2c14e', -0.45, 0.03, 0.92);
    bb.box(0.4, 0.27, 0.95, '#f2c14e', 0.45, 0.03, 0.92);
    const bird = bb.mesh('macaw', vcMaterial(), false, false);
    bird.userData = { r: 40 + rand() * 70, cx: (rand() - 0.5) * 160, cz: (rand() - 0.5) * 80, h: 22 + rand() * 16, speed: 0.3 + rand() * 0.25, phase: rand() * TAU };
    group.add(bird);
    birds.push(bird);
  }
  kit.onUpdate((dt, time) => {
    for (const b of birds) {
      const d = b.userData;
      const a = time * d.speed + d.phase;
      b.position.set(d.cx + Math.cos(a) * d.r, d.h + Math.sin(time * 1.8 + d.phase) * 1.5, d.cz + Math.sin(a) * d.r);
      b.rotation.y = -a;
      b.rotation.z = Math.sin(time * 7 + d.phase) * 0.28;
    }
  });
  group.add(glow.mesh('torch-flames', new T.MeshBasicMaterial({ vertexColors: true }), false, false));

  return { coast };
}
