// Boardwalk Beach — a sunny seaside circuit with a long wooden boardwalk
// section, pier, palms, umbrellas, lifeguard towers and rolling ocean surf.
// The island is busy with beachgoers, a sandcastle competition, boardwalk
// storefronts, vendors, a beach volleyball court, a tiki bar and a full boat
// launch with a concrete ramp, rental shack, marina docks and moored boats.
import * as THREE from 'three';
import { ROAD_HALF_WIDTH } from '../trackData.js';
import {
  createBuilder, vcMaterial, scatterSpots, instancedMesh,
  palmTrunkGeo, palmLeavesGeo, jitterRockGeo, addPixelSign, addPerson,
  gableRoofGeo, createLocalPlacer, TAU,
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
  blurb: 'A bright beach circuit with a wooden boardwalk, shops, sandcastles, surf and a bustling boat launch.',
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

// ---------------------------------------------------------------------------
// Shared tables for the beach dressing
// ---------------------------------------------------------------------------
const SHOPS = [
  // North boardwalk row — fronts face north towards the boardwalk straight.
  { x: 5, z: -93.5, yaw: Math.PI, name: 'SURF', wall: '#f6efe0', roof: '#f28b6b', trim: '#fff8e8', door: '#1f5a6e', awning: ['#31a7b8', '#fff8e8'], accent: '#31a7b8', signColor: '#ffe066', board: '#1b5a66', item: 'surf' },
  { x: 19, z: -93.5, yaw: Math.PI, name: 'SHAKES', wall: '#fbe6e0', roof: '#31a7b8', trim: '#fff8e8', door: '#7a3a4a', awning: ['#f47ea5', '#fff8e8'], accent: '#f47ea5', signColor: '#fff4c2', board: '#7a2e44', item: 'shakes' },
  { x: 33, z: -93.5, yaw: Math.PI, name: 'PIZZA', wall: '#fff3d6', roof: '#3f9a55', trim: '#fff8e8', door: '#6b2c20', awning: ['#e8483f', '#fff8e8'], accent: '#e8483f', signColor: '#ffe066', board: '#7a241c', item: 'pizza' },
  { x: 47, z: -93.5, yaw: Math.PI, name: 'GIFTS', wall: '#e6f1f0', roof: '#f6c64a', trim: '#fff8e8', door: '#274a72', awning: ['#2f6fd1', '#fff8e8'], accent: '#2f6fd1', signColor: '#fff4c2', board: '#1f4f78', item: 'gifts' },
  { x: 61, z: -93.5, yaw: Math.PI, name: 'FISH', wall: '#e9f2f7', roof: '#f28b6b', trim: '#fff8e8', door: '#1f4a5e', awning: ['#31a7b8', '#f6c64a'], accent: '#f28b6b', signColor: '#ffe066', board: '#1b4658', item: 'fish' },
  // West boardwalk row — fronts face east towards the boardwalk.
  { x: -86.5, z: -96, yaw: Math.PI / 2, name: 'JUICE', wall: '#f4f7e6', roof: '#5ac18e', trim: '#fff8e8', door: '#2f6f4f', awning: ['#f6c64a', '#fff8e8'], accent: '#5ac18e', signColor: '#fff4c2', board: '#2f6f4f', item: 'juice' },
  { x: -86.5, z: -80, yaw: Math.PI / 2, name: 'BIKES', wall: '#f7f0e0', roof: '#f28b6b', trim: '#fff8e8', door: '#2f4a6e', awning: ['#31a7b8', '#fff8e8'], accent: '#f6c64a', signColor: '#ffe066', board: '#1f5a6e', item: 'bikes' },
  { x: -86.5, z: -64, yaw: Math.PI / 2, name: 'TACOS', wall: '#ffe9c9', roof: '#e8483f', trim: '#fff8e8', door: '#6b2c20', awning: ['#31a7b8', '#fff8e8'], accent: '#f6c64a', signColor: '#ffe066', board: '#7a241c', item: 'tacos' },
  { x: -86.5, z: -48, yaw: Math.PI / 2, name: 'CAFE', wall: '#efe7d8', roof: '#7a4a3d', trim: '#f4e6c8', door: '#3f5a3f', awning: ['#f28b6b', '#fff8e8'], accent: '#f28b6b', signColor: '#fff4c2', board: '#5c3a30', item: 'cafe' },
  // Inner bay row — fronts face west towards the boardwalk's U-shaped bay.
  { x: 2, z: -48, yaw: -Math.PI / 2, name: 'CANDY', wall: '#fde4ec', roof: '#f47ea5', trim: '#fff8e8', door: '#7a3a5a', awning: ['#f47ea5', '#fff8e8'], accent: '#f6c64a', signColor: '#fff4c2', board: '#7a2e4a', item: 'candy' },
  { x: 2, z: -63, yaw: -Math.PI / 2, name: 'BOOKS', wall: '#e6edf5', roof: '#3f6f8f', trim: '#fff8e8', door: '#2f3f5f', awning: ['#2f6fd1', '#fff8e8'], accent: '#3f6f8f', signColor: '#ffe066', board: '#223a5a', item: 'books' },
  { x: 2, z: -78, yaw: -Math.PI / 2, name: 'ART', wall: '#f3efe6', roof: '#5ac18e', trim: '#fff8e8', door: '#3f4a3f', awning: ['#f6c64a', '#31a7b8'], accent: '#f28b6b', signColor: '#fff4c2', board: '#245a4a', item: 'art' },
];

const SANDCASTLES = [
  // U-shaped bay peninsula, tucked between the tide pools.
  { x: -42, z: -90, s: 0.62, yaw: 0.3, flag: '#f25f5c' },
  { x: -42, z: -72, s: 0.62, yaw: -0.4, flag: '#31a7b8' },
  { x: -42, z: -50, s: 0.95, yaw: 0.2, flag: '#f6c64a' },
  // Main island showcase.
  { x: 17, z: -70, s: 1.05, yaw: 0.5, flag: '#f25f5c' },
  { x: 38, z: -66, s: 1.15, yaw: -0.3, flag: '#31a7b8' },
  { x: 58, z: -56, s: 1.38, yaw: 0.15, flag: '#f6c64a' },
  { x: 76, z: -46, s: 1.0, yaw: -0.6, flag: '#f47ea5' },
  { x: 92, z: -28, s: 0.9, yaw: 0.4, flag: '#5ac18e' },
  { x: 28, z: -24, s: 1.05, yaw: -0.2, flag: '#f6c64a' },
  { x: 48, z: -10, s: 0.85, yaw: 0.7, flag: '#f25f5c' },
  { x: 72, z: 4, s: 1.1, yaw: -0.5, flag: '#31a7b8' },
  { x: 88, z: 22, s: 0.95, yaw: 0.25, flag: '#f28b6b' },
  { x: 74, z: 44, s: 0.9, yaw: -0.35, flag: '#f6c64a' },
  { x: 58, z: 64, s: 1.2, yaw: 0.15, flag: '#f25f5c' },
  { x: 36, z: 76, s: 1.0, yaw: -0.45, flag: '#31a7b8' },
  { x: 12, z: 84, s: 0.85, yaw: 0.3, flag: '#f47ea5' },
  { x: -10, z: 66, s: 1.0, yaw: 0.5, flag: '#f6c64a' },
  { x: -22, z: 44, s: 0.9, yaw: -0.2, flag: '#5ac18e' },
  { x: 28, z: 50, s: 0.8, yaw: 0.6, flag: '#f25f5c' },
  { x: -70, z: 22, s: 1.0, yaw: 0.1, flag: '#31a7b8' },
  { x: -92, z: 58, s: 1.15, yaw: -0.4, flag: '#f6c64a' },
  { x: 30, z: 58, s: 0.9, yaw: 0.2, flag: '#f47ea5' },
  { x: 66, z: -38, s: 1.05, yaw: 0.35, flag: '#f25f5c' },
  // Outer sandy beaches.
  { x: 160, z: -24, s: 1.0, yaw: 0.4, flag: '#31a7b8' },
  { x: 0, z: -138, s: 0.9, yaw: -0.25, flag: '#f6c64a' },
  { x: 78, z: 136, s: 1.0, yaw: 0.15, flag: '#f25f5c' },
  { x: 120, z: 132, s: 0.85, yaw: -0.35, flag: '#5ac18e' },
  { x: -170, z: -20, s: 0.85, yaw: 0.3, flag: '#f47ea5' },
  { x: -150, z: 125, s: 0.85, yaw: -0.15, flag: '#31a7b8' },
  { x: 150, z: 110, s: 0.8, yaw: 0.2, flag: '#f6c64a' },
  { x: -100, z: -140, s: 0.85, yaw: -0.25, flag: '#5ac18e' },
];

const SKIN_TONES = ['#f6d0b0', '#f1c27d', '#e0a878', '#c68863', '#9c6844', '#7a4b2f'];
const HAIR_COLORS = ['#2f2118', '#4a3122', '#6b4a2f', '#c9a25f', '#e6c07a', '#1f1b1a', '#8a4b32'];
const SWIM_COLORS = ['#f25f5c', '#31a7b8', '#f6c64a', '#ff8a4c', '#f47ea5', '#5ac18e', '#7c5cbf', '#2f6fa8', '#fff8e8', '#26374d'];
const TOWEL_PAIRS = [
  ['#f25f5c', '#fff8e8'], ['#31a7b8', '#fff8e8'], ['#f6c64a', '#2f6fa8'], ['#f47ea5', '#fff8e8'],
  ['#5ac18e', '#fff8e8'], ['#ff8a4c', '#fff8e8'], ['#7c5cbf', '#f6e27a'], ['#2f6fa8', '#fff8e8'],
];

const pick = (arr, r) => arr[Math.floor(r() * arr.length) % arr.length];
const localPoint = (x, z, yaw, lx, lz) => ({
  x: x + Math.cos(yaw) * lx + Math.sin(yaw) * lz,
  z: z - Math.sin(yaw) * lx + Math.cos(yaw) * lz,
});

function addTowel(b, x, z, yaw, pair, y = 0.055) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  b.box(2.7, 0.05, 1.4, pair[0], x, y, z, 0, yaw, 0);
  for (const off of [-0.9, -0.3, 0.3, 0.9]) {
    b.box(0.24, 0.055, 1.42, pair[1], x + cs * off, y + 0.008, z - sn * off, 0, yaw, 0);
  }
  for (const zz of [-0.72, 0.72]) {
    b.box(2.72, 0.045, 0.12, pair[1], x + sn * zz, y + 0.006, z + cs * zz, 0, yaw, 0);
  }
}

function randomPerson(rand, pose) {
  const opts = {
    pose,
    scale: pose === 'lie' || pose === 'sit' ? 0.94 : 0.94 + rand() * 0.14,
    skin: pick(SKIN_TONES, rand),
    hair: pick(HAIR_COLORS, rand),
    top: pick(SWIM_COLORS, rand),
    bottom: pick(SWIM_COLORS, rand),
    sunglasses: rand() < 0.3,
  };
  if (rand() < 0.35) opts.hat = pick(['#fff3d1', '#f6c64a', '#f28b6b', '#31a7b8', '#f4efe2'], rand);
  return opts;
}

// ---------------------------------------------------------------------------
// Boardwalk shopfront
// ---------------------------------------------------------------------------
function buildShop(kit, structureB, glow, spec) {
  const T = kit.THREE;
  const w = 10.8, d = 7.4, h = 5.1, roofH = 2.05;
  const H0 = 0.32;
  const P = createLocalPlacer(structureB, spec.x, spec.z, spec.yaw, 0);
  const { wall, roof, trim, door, awning, accent, item } = spec;

  // Plinth and wall block.
  P.box(w + 0.7, 0.34, d + 0.7, '#b9a98e', 0, 0.17, 0);
  P.box(w + 0.16, 0.46, d + 0.16, trim, 0, 0.55, 0);
  P.box(w, h, d, wall, 0, H0 + h / 2, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    P.box(0.3, h + 0.05, 0.3, trim, sx * (w / 2 - 0.02), H0 + h / 2, sz * (d / 2 - 0.02));
  }
  // Gable roof, ridge cap and front fascia.
  P.geo(gableRoofGeo(w + 1.15, d + 1.3, roofH, false), roof, 0, H0 + h, 0);
  P.box(0.26, 0.16, d + 1.45, trim, 0, H0 + h + roofH + 0.04, 0);
  P.box(w + 1.22, 0.2, 0.24, trim, 0, H0 + h + 0.03, d / 2 + 0.66);
  // Round gable ornament.
  P.cyl(0.42, 0.42, 0.1, 8, trim, 0, H0 + h + roofH * 0.42, d / 2 + 0.68, Math.PI / 2, 0, 0);
  P.cyl(0.29, 0.29, 0.13, 8, '#8fd0e8', 0, H0 + h + roofH * 0.42, d / 2 + 0.7, Math.PI / 2, 0, 0);
  // Side windows.
  for (const sx of [-1, 1]) {
    for (const lz of [-1.5, 1.2]) {
      P.box(0.1, 1.35, 1.0, trim, sx * (w / 2 + 0.04), H0 + 2.2, lz, 0, Math.PI / 2, 0);
      P.box(0.14, 1.08, 0.76, '#ffe3a8', sx * (w / 2 + 0.08), H0 + 2.2, lz, 0, Math.PI / 2, 0);
    }
  }
  // Door with a little glazed panel and step.
  const dx = -w * 0.29;
  P.box(1.72, 2.86, 0.13, trim, dx, H0 + 1.43, d / 2 + 0.04);
  P.box(1.34, 2.52, 0.17, door, dx, H0 + 1.26, d / 2 + 0.09);
  P.box(0.78, 0.82, 0.06, '#ffe6a8', dx, H0 + 1.88, d / 2 + 0.19);
  P.box(1.8, 0.2, 0.5, '#c99a63', dx, 0.1, d / 2 + 0.45);
  // Storefront display window with mullions.
  const winW = w * 0.39, winH = 2.0, winX = w * 0.13, winY = H0 + 1.82;
  P.box(winW + 0.34, winH + 0.34, 0.12, trim, winX, winY, d / 2 + 0.04);
  P.box(winW + 0.12, winH + 0.12, 0.14, '#7a5a3d', winX, winY, d / 2 + 0.07);
  P.box(winW, winH, 0.16, '#ffd07a', winX, winY, d / 2 + 0.1);
  P.box(0.09, winH, 0.07, trim, winX - winW / 4, winY, d / 2 + 0.19);
  P.box(0.09, winH, 0.07, trim, winX + winW / 4, winY, d / 2 + 0.19);
  P.box(winW, 0.09, 0.07, trim, winX, winY, d / 2 + 0.19);
  // Display sill and colorful goods behind the glass.
  P.box(winW * 0.86, 0.16, 0.12, '#7a5a3d', winX, winY - winH / 2 + 0.28, d / 2 + 0.2);
  for (let k = 0; k < 5; k++) {
    const gx = winX - winW * 0.36 + k * (winW * 0.18);
    const gcol = [accent, awning[0], '#fff8e8', awning[awning.length - 1], '#f6c64a'][k % 5];
    if (k % 2 === 0) P.box(0.42, 0.52, 0.1, gcol, gx, winY - winH / 2 + 0.62, d / 2 + 0.21);
    else P.sphere(0.17, gcol, gx, winY - winH / 2 + 0.52, d / 2 + 0.22, 1, 1.1, 1, 5, 3);
  }
  // Rear wall windows and back door so the shops read from the interior too.
  const backZ = -d / 2 - 0.04;
  P.box(1.6, 2.55, 0.13, trim, w * 0.26, H0 + 1.3, backZ);
  P.box(1.24, 2.2, 0.17, door, w * 0.26, H0 + 1.2, backZ - 0.05);
  P.box(0.72, 0.68, 0.06, '#ffd07a', w * 0.26, H0 + 1.72, backZ - 0.15);
  for (const lx of [-w * 0.3, -w * 0.04]) {
    P.box(1.85, 1.55, 0.13, trim, lx, H0 + 2.0, backZ);
    P.box(1.54, 1.24, 0.17, '#ffd07a', lx, H0 + 2.0, backZ - 0.05);
    P.box(0.08, 1.24, 0.19, trim, lx, H0 + 2.0, backZ - 0.12);
    P.box(1.54, 0.08, 0.19, trim, lx, H0 + 2.0, backZ - 0.12);
    P.box(1.95, 0.16, 0.28, '#c99a63', lx, H0 + 1.15, backZ - 0.14);
  }
  // Rear step and a couple of delivery crates.
  P.box(1.8, 0.18, 0.7, '#c99a63', w * 0.26, 0.1, backZ - 0.5);
  P.box(0.95, 0.72, 0.85, '#c99a63', w * 0.26 + 1.25, 0.52, backZ - 0.35);
  P.box(0.78, 0.16, 0.68, '#b88853', w * 0.26 + 1.25, 0.94, backZ - 0.35);

  // Striped sloping awning with a scalloped valance.
  const awnW = w - 0.7;
  const stripes = 6;
  const stripeW = awnW / stripes;
  const rx = 0.283;
  for (let i = 0; i < stripes; i++) {
    const lx = -awnW / 2 + stripeW * (i + 0.5);
    const col = awning[i % awning.length];
    P.box(stripeW + 0.02, 0.14, 1.98, col, lx, H0 + 3.15, d / 2 + 0.95, rx, 0, 0);
    P.box(stripeW + 0.02, 0.3, 0.09, col, lx, H0 + 2.78, d / 2 + 1.9, 0, 0, 0);
  }
  P.box(awnW + 0.1, 0.1, 0.1, trim, 0, H0 + 3.44, d / 2 + 0.05);

  // Door-side flower pots.
  for (const lx of [dx - 1.15, dx + 1.15]) {
    P.cyl(0.3, 0.24, 0.45, 8, '#c96f4a', lx, 0.3, d / 2 + 0.55);
    P.sphere(0.36, '#4f9a44', lx, 0.72, d / 2 + 0.55, 1, 0.9, 1, 6, 4);
    P.sphere(0.12, accent, lx - 0.14, 0.95, d / 2 + 0.55, 1, 1, 1, 5, 3);
    P.sphere(0.11, '#fff8e8', lx + 0.15, 0.88, d / 2 + 0.68, 1, 1, 1, 5, 3);
  }

  // Per-shop sidewalk display.
  if (item === 'surf') {
    ['#31a7b8', '#f28b6b', '#f6c64a'].forEach((col, i) => {
      P.box(0.62, 2.85, 0.16, col, w / 2 - 0.8 - i * 0.72, 1.5, d / 2 + 0.24, 0.06, 0, -0.1 + i * 0.08);
    });
  } else if (item === 'shakes') {
    P.cone(0.48, 1.15, 7, '#e8b26a', w / 2 - 1.0, 1.02, d / 2 + 0.8, Math.PI, 0, 0);
    P.sphere(0.48, '#f7a8c4', w / 2 - 1.0, 1.62, d / 2 + 0.8, 1, 1, 1, 7, 5);
    P.sphere(0.36, '#fff6df', w / 2 - 1.0, 2.02, d / 2 + 0.8, 1, 1, 1, 7, 5);
    P.sphere(0.1, '#e8483f', w / 2 - 1.0, 2.4, d / 2 + 0.8, 1, 1, 1, 5, 3);
  } else if (item === 'bikes') {
    const bx = w / 2 - 0.9, bz = d / 2 + 1.15;
    for (const off of [-0.62, 0.62]) P.torus(0.34, 0.06, '#2f3a4a', bx + off, 0.38, bz, 0, Math.PI / 2, 0, 4, 10);
    P.beam(bx - 0.62, 0.38, bz, bx - 0.1, 0.95, bz, 0.07, '#f6c64a');
    P.beam(bx - 0.1, 0.95, bz, bx + 0.35, 0.92, bz, 0.07, '#f6c64a');
    P.beam(bx + 0.35, 0.92, bz, bx + 0.62, 0.38, bz, 0.07, '#f6c64a');
    P.beam(bx - 0.62, 0.38, bz, bx + 0.05, 0.55, bz, 0.06, '#2f6fd1');
    P.box(0.42, 0.08, 0.18, '#2f3a4a', bx - 0.12, 1.02, bz);
    P.beam(bx + 0.35, 0.95, bz, bx + 0.48, 1.18, bz, 0.06, '#2f3a4a');
  } else {
    // Crates and barrels of colorful goods tucked beside the display window.
    const cx = w / 2 - 1.1, cz = d / 2 + 1.15;
    P.box(1.15, 0.72, 0.82, '#c99a63', cx, 0.42, cz);
    P.box(1.0, 0.16, 0.7, '#b88853', cx, 0.82, cz);
    const goods = item === 'juice' || item === 'cafe'
      ? ['#ff9f43', '#f6c64a', '#e8483f', '#7fae8a']
      : item === 'tacos' ? ['#e8483f', '#5ac18e', '#f6c64a', '#fff3d6']
        : ['#f47ea5', '#31a7b8', '#f6c64a', '#fff8e8'];
    for (let i = 0; i < 4; i++) {
      P.sphere(0.16, goods[i], cx - 0.37 + (i % 2) * 0.68 + (i > 1 ? 0.08 : -0.08), 0.98, cz - 0.16 + (i > 1 ? 0.3 : 0), 1, 1, 1, 5, 3);
    }
    P.cyl(0.34, 0.3, 0.85, 8, '#8a6a46', -w / 2 + 0.55, 0.45, d / 2 + 1.1);
    P.cyl(0.36, 0.34, 0.1, 8, '#6e5238', -w / 2 + 0.55, 0.92, d / 2 + 1.1);
  }

  // Pixel sign on the facade above the awning.
  const signLz = d / 2 + 0.28;
  const wx = spec.x + Math.sin(spec.yaw) * signLz;
  const wz = spec.z + Math.cos(spec.yaw) * signLz;
  const cols = spec.name.length * 4 - 1;
  const pixel = Math.min(0.218, (w - 1.5) / (cols + 1.8));
  addPixelSign(glow, spec.name, {
    x: wx, y: 4.62, z: wz, yaw: spec.yaw, pixel, color: spec.signColor,
    depth: 0.18, backing: spec.board, backingColor: '#182b33', margin: 0.9,
  });
}

function addPromenadeLamp(b, glow, x, z, h = 4.2) {
  b.cyl(0.1, 0.16, h, 6, '#2f4a5a', x, h / 2, z);
  b.box(0.66, 0.14, 0.66, '#2f4a5a', x, h + 0.08, z);
  b.cone(0.56, 0.5, 4, '#f6c64a', x, h + 0.48, z, 0, Math.PI / 4, 0);
  glow.sphere(0.32, '#ffe8a8', x, h + 0.05, z, 1, 1.15, 1, 6, 4);
}

function addPromenade(kit, b, row) {
  const plankCols = ['#c99a63', '#b88853', '#d4a771', '#ad7d4a'];
  if (row === 'A') {
    let i = 0;
    for (let x = -1.5; x <= 67.5; x += 1.18, i++) {
      b.box(1.08, 0.045, 5.2, plankCols[i % 4], x, 0.085, -100.4);
    }
    b.box(69.4, 0.16, 0.24, '#8a603a', 33, 0.12, -103.1);
    b.box(69.4, 0.16, 0.24, '#8a603a', 33, 0.12, -97.7);
  } else if (row === 'B') {
    let i = 0;
    for (let z = -102.2; z <= -42.2; z += 1.18, i++) {
      b.box(5.0, 0.045, 1.08, plankCols[i % 4], -79.5, 0.085, z);
    }
    b.box(0.24, 0.16, 60.8, '#8a603a', -82.1, 0.12, -72.2);
    b.box(0.24, 0.16, 60.8, '#8a603a', -76.9, 0.12, -72.2);
  } else {
    let i = 0;
    for (let z = -84.3; z <= -42.3; z += 1.18, i++) {
      b.box(5.0, 0.045, 1.08, plankCols[i % 4], -4.6, 0.085, z);
    }
    b.box(0.24, 0.16, 42.6, '#8a603a', -7.2, 0.12, -63.3);
    b.box(0.24, 0.16, 42.6, '#8a603a', -2.0, 0.12, -63.3);
  }
}

// ---------------------------------------------------------------------------
// Detailed sandcastle
// ---------------------------------------------------------------------------
function addSandcastle(b, kit, spec) {
  const { x, z, s, yaw, flag } = spec;
  const P = createLocalPlacer(b, x, z, yaw, 0);
  const i = Math.abs(Math.round(x * 3 + z * 7)) % 3;
  const SAND = ['#dcb87a', '#e0bd80', '#d6b072'][i];
  const SAND_L = ['#e9cb92', '#edd19b', '#e3c489'][i];
  const SAND_D = '#c49c5f';
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const flagWorld = (lx, lz) => ({
    x: x + cs * lx * s + sn * lz * s,
    z: z - sn * lx * s + cs * lz * s,
  });
  // Moat ring and wet-sand rim.
  P.torus(3.35 * s, 0.24 * s, SAND_D, 0, 0.035 * s, 0, Math.PI / 2, 0, 0, 3, 10);
  P.torus(3.0 * s, 0.22 * s, '#63bfd9', 0, 0.055 * s, 0, Math.PI / 2, 0, 0, 3, 10);
  // Base tier.
  P.box(4.1 * s, 1.25 * s, 4.1 * s, SAND, 0, 0.625 * s, 0);
  P.box(4.35 * s, 0.22 * s, 4.35 * s, SAND_L, 0, 1.28 * s, 0);
  // Four corner towers with crenellations.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const tx = sx * 1.72 * s, tz = sz * 1.72 * s;
    P.cyl(0.5 * s, 0.58 * s, 1.95 * s, 8, SAND_L, tx, 1.22 * s, tz);
    P.cyl(0.64 * s, 0.62 * s, 0.24 * s, 8, SAND, tx, 2.25 * s, tz);
    for (const [ox, oz] of [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) {
      P.box(0.26 * s, 0.34 * s, 0.26 * s, SAND_L, tx + ox * s, 2.52 * s, tz + oz * s);
    }
  }
  // Second tier block.
  P.box(2.55 * s, 1.15 * s, 2.55 * s, SAND_L, 0, 1.92 * s, 0, 0, 0.18, 0);
  P.box(2.8 * s, 0.18 * s, 2.8 * s, SAND, 0, 2.53 * s, 0, 0, 0.18, 0);
  // Small upper turrets.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const tx = sx * 1.18 * s, tz = sz * 1.18 * s;
    P.cyl(0.3 * s, 0.36 * s, 1.0 * s, 7, SAND, tx, 2.95 * s, tz);
    P.cone(0.4 * s, 0.55 * s, 7, SAND_L, tx, 3.7 * s, tz);
  }
  // Central keep and crenellated crown.
  P.cyl(0.72 * s, 0.88 * s, 1.85 * s, 8, SAND, 0, 3.4 * s, 0);
  P.cyl(0.94 * s, 0.9 * s, 0.24 * s, 8, SAND_L, 0, 4.38 * s, 0);
  for (const [ox, oz] of [[0.62, 0], [-0.62, 0], [0, 0.62], [0, -0.62], [0.45, 0.45], [-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45]]) {
    P.box(0.26 * s, 0.34 * s, 0.26 * s, SAND, ox * s, 4.66 * s, oz * s);
  }
  P.cone(0.56 * s, 0.85 * s, 8, SAND_L, 0, 5.22 * s, 0);
  // Gatehouse on the front wall.
  P.box(1.35 * s, 1.1 * s, 0.55 * s, SAND_L, 0, 0.9 * s, 2.05 * s);
  P.box(0.78 * s, 0.78 * s, 0.16 * s, '#8f6f48', 0, 0.72 * s, 2.36 * s);
  P.cone(0.55 * s, 0.45 * s, 4, SAND, 0, 1.68 * s, 2.05 * s, 0, Math.PI / 4, 0);
  P.box(0.9 * s, 0.08 * s, 0.95 * s, '#a97948', 0, 0.12 * s, 2.95 * s);
  // Flags on the keep and two towers.
  for (const [lx, ly, lz, col] of [
    [0, 5.6, 0, flag], [1.72, 2.65, 1.72, '#fff8e8'], [-1.72, 2.65, -1.72, flag],
  ]) {
    P.cyl(0.035 * s, 0.045 * s, 1.5 * s, 5, '#f4efe2', lx * s, (ly + 0.55) * s, lz * s);
    P.box(0.62 * s, 0.36 * s, 0.06 * s, col, (lx + 0.32) * s, (ly + 1.02) * s, lz * s);
  }
  // Little flags get a gentle flutter in the update loop via a separate bright mesh? kept static for clarity.
  // Seashells, bucket and spade around the moat.
  const shellCols = ['#fff8e8', '#f7c6c0', '#f4ead6', '#f6c64a'];
  for (let k = 0; k < 4; k++) {
    const a = k * 1.45 + x * 0.13;
    P.sphere(0.11 * s, shellCols[k % 4], Math.cos(a) * 3.75 * s, 0.1 * s, Math.sin(a) * 3.75 * s, 1.25, 0.55, 1, 4, 2);
  }
  const bx = 2.9 * s, bz = -1.9 * s;
  P.cyl(0.28 * s, 0.21 * s, 0.42 * s, 8, '#f6c64a', bx, 0.22 * s, bz);
  P.torus(0.26 * s, 0.035 * s, '#e0a53a', bx, 0.45 * s, bz, Math.PI / 2, 0, 0, 4, 8);
  P.beam((bx + 0.35) * s, 0.1 * s, (bz + 0.2) * s, (bx + 0.85) * s, 0.72 * s, (bz + 0.45) * s, 0.07 * s, '#e8483f');
  P.box(0.3 * s, 0.34 * s, 0.07 * s, '#f4efe2', (bx + 0.86) * s, 0.72 * s, (bz + 0.46) * s, 0, yaw + 0.4, 0);
  return flagWorld(0, 0);
}

// ---------------------------------------------------------------------------
// Motorboats, tiki bar, vendors, boat launch
// ---------------------------------------------------------------------------
function makeMotorboatMesh(kit, color, trim, canopy, scale = 0.8, name = 'motorboat') {
  const b = createBuilder(kit);
  b.box(2.4, 0.72, 6.2, color, 0, 0.36, 0);
  b.box(2.56, 0.22, 6.45, trim, 0, 0.78, 0);
  b.box(2.1, 0.58, 1.35, color, 0, 0.54, 3.68);
  b.box(1.42, 0.5, 1.0, color, 0, 0.45, 4.6);
  b.box(0.72, 0.42, 0.84, color, 0, 0.36, 5.28);
  b.box(1.55, 0.22, 0.6, trim, 0, 0.93, 1.75);
  b.box(1.82, 0.62, 1.25, '#f4efe2', 0, 1.16, -0.1);
  b.box(1.64, 0.66, 0.14, '#8fd0e8', 0, 1.6, 0.42, -0.32, 0, 0);
  b.box(1.95, 0.32, 1.55, trim, 0, 1.02, -2.25);
  b.box(0.5, 0.86, 0.55, '#2f3a4a', 0, 0.62, -3.35);
  b.box(0.16, 0.7, 0.8, '#3d4650', 0, 0.12, -3.35);
  if (canopy) {
    for (const [px, pz] of [[-0.92, 0.55], [0.92, 0.55], [-0.92, -2.45], [0.92, -2.45]]) {
      b.cyl(0.05, 0.05, 1.85, 5, '#f4efe2', px, 1.9, pz);
    }
    b.box(2.25, 0.16, 3.2, canopy, 0, 2.86, -0.95);
    b.box(2.35, 0.1, 3.3, trim, 0, 2.96, -0.95);
  }
  const mesh = b.mesh(name, vcMaterial(), true, true);
  mesh.scale.setScalar(scale);
  return mesh;
}

function buildTikiBar(kit, funB, lifeB, glow, tiki) {
  const { x, z } = tiki;
  const P = createLocalPlacer(funB, x, z, 0, 0);
  // Round timber deck.
  P.cyl(5.6, 5.9, 0.34, 12, '#b88853', 0, 0.17, 0);
  P.cyl(5.2, 5.2, 0.08, 12, '#c99a63', 0, 0.38, 0);
  // Curved bar counter (front + sides) built from segments around the back half.
  for (let k = 0; k < 7; k++) {
    const a = -1.25 + (k / 6) * 2.5;
    const rx = Math.cos(a) * 3.35, rz = Math.sin(a) * 3.35;
    P.box(0.82, 1.12, 1.05, '#8a6a46', rx, 0.92, rz, 0, -a + Math.PI / 2, 0);
    P.box(0.94, 0.14, 1.16, '#c99a63', rx, 1.55, rz, 0, -a + Math.PI / 2, 0);
  }
  // Back shelf and bottles.
  P.box(4.4, 2.3, 0.35, '#7a5a3d', 0, 1.6, -3.25);
  for (let k = 0; k < 6; k++) {
    P.box(3.8, 0.12, 0.7, '#a9794b', 0, 1.05 + k * 0.34, -3.35);
    for (let b = 0; b < 6; b++) {
      const col = ['#31a7b8', '#f6c64a', '#f28b6b', '#5ac18e', '#fff8e8'][(k + b) % 5];
      P.cyl(0.09, 0.11, 0.34, 5, col, -1.55 + b * 0.62, 1.28 + k * 0.34, -3.25);
    }
  }
  // Posts and layered thatched roof.
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + 0.3;
    P.cyl(0.16, 0.2, 4.0, 6, '#7a5a3d', Math.cos(a) * 4.6, 2.1, Math.sin(a) * 4.6);
  }
  P.cyl(2.6, 4.9, 1.85, 10, '#c9a15a', 0, 4.7, 0);
  P.cyl(2.2, 3.6, 1.15, 10, '#d9b56a', 0, 5.65, 0);
  P.cone(2.4, 1.5, 10, '#b88848', 0, 6.55, 0);
  P.cyl(0.12, 0.16, 1.1, 6, '#7a5a3d', 0, 7.5, 0);
  // Stools and crates.
  for (const [sx, sz] of [[-2.0, 2.9], [0, 3.6], [2.0, 2.9], [-3.6, 1.1], [3.6, 1.1]]) {
    P.cyl(0.28, 0.32, 0.62, 7, '#2f3a4a', sx, 0.68, sz);
    P.cyl(0.48, 0.46, 0.14, 8, '#f28b6b', sx, 1.05, sz);
  }
  for (const [cx, cz, ry] of [[-4.6, -2.2, 0.2], [4.5, -1.8, -0.3], [4.2, 1.6, 0.1]]) {
    P.box(1.0, 0.78, 1.0, '#c99a63', cx, 0.7, cz, 0, ry, 0);
    P.box(0.8, 0.16, 0.8, '#a9794b', cx, 1.12, cz, 0, ry + 0.2, 0);
  }
  // Surfboards leaning on the deck edge.
  for (const [bx, bz, col] of [[-5.1, 0.4, '#31a7b8'], [-4.9, -1.0, '#f6c64a'], [-4.7, -2.4, '#f28b6b']]) {
    P.box(0.58, 2.7, 0.15, col, bx, 1.55, bz, 0, 0, 0.2);
  }
  // Warm hanging lanterns and string lights.
  for (const [lx, ly, lz] of [[-3.2, 3.5, 2.5], [0, 3.9, 4.2], [3.2, 3.5, 2.5], [-4.1, 3.6, -0.4], [4.1, 3.6, -0.4]]) {
    glow.sphere(0.3, '#ffdf8a', x + lx, ly, z + lz, 1, 1.15, 1, 6, 4);
    glow.sphere(0.52, '#ffdf8a', x + lx, ly, z + lz, 1, 1, 1, 6, 4);
  }
  // Tiki sign, readable from the village centre and the boardwalk.
  addPixelSign(glow, 'TIKI', {
    x, y: 6.15, z: z + 5.0, yaw: 0, pixel: 0.42, color: '#ffe066', depth: 0.32,
    backing: '#3b2a20', backingColor: '#211711', margin: 0.7,
  });
  // Bartender and patrons.
  addPerson(lifeB, x, z - 1.25, { y: 0.4, yaw: 0, top: '#f25f5c', bottom: '#f4efe2', skin: '#f1c27d', hair: '#3b2a20', hat: '#fff3d1' });
  addPerson(lifeB, x - 2.0, z + 2.35, { y: 0.4, yaw: Math.PI, pose: 'sit', top: '#31a7b8', bottom: '#26374d', skin: '#e0a878', hair: '#4a3122', sunglasses: true });
  addPerson(lifeB, x + 0.1, z + 3.05, { y: 0.4, yaw: Math.PI, pose: 'sit', top: '#f6c64a', bottom: '#2f6fa8', skin: '#c68863', hair: '#1f1b1a' });
  addPerson(lifeB, x + 2.15, z + 2.3, { y: 0.4, yaw: Math.PI, pose: 'sit', top: '#f47ea5', bottom: '#fff8e8', skin: '#f6d0b0', hair: '#c9a25f', hat: '#31a7b8' });
  addPerson(lifeB, x - 3.75, z + 3.4, { y: 0.0, yaw: 0.6, pose: 'walk', top: '#fff8e8', bottom: '#f28b6b', skin: '#9c6844', hair: '#2f2118' });
}

function addCart(kit, funB, lifeB, glow, spec) {
  const { x, z, yaw, name, body, trim, awning, goods, board, y0 = 0.1, vendorTop = '#f25f5c', lid = true, pixel = 0.12 } = spec;
  const P = createLocalPlacer(funB, x, z, yaw, y0);
  // Cart body, counter and wheels.
  P.box(2.8, 1.05, 1.25, body, 0, 0.95, 0);
  P.box(3.02, 0.14, 1.45, trim, 0, 1.54, 0);
  P.box(2.86, 0.2, 1.3, trim, 0, 0.44, 0);
  for (const sx of [-1, 1]) for (const sz of [-0.45, 0.45]) {
    P.cyl(0.34, 0.34, 0.14, 10, '#2f3a4a', sx * 1.38, 0.36, sz, 0, 0, Math.PI / 2);
    P.cyl(0.16, 0.16, 0.17, 8, '#f4efe2', sx * 1.38, 0.36, sz, 0, 0, Math.PI / 2);
  }
  // Canopy posts and striped roof.
  for (const sx of [-1, 1]) {
    for (const sz of [-0.55, 0.55]) P.cyl(0.055, 0.06, 1.95, 5, trim, sx * 1.32, 2.0, sz);
  }
  for (let i = 0; i < 5; i++) {
    P.box(0.56, 0.12, 1.9, awning[i % awning.length], -1.24 + i * 0.62, 3.02, 0.08, 0.12, 0, 0);
  }
  // Goods on the counter.
  for (let i = 0; i < 5; i++) {
    const gx = -1.05 + i * 0.52;
    if (i % 2 === 0) P.box(0.36, 0.36, 0.45, goods[i % goods.length], gx, 1.8, -0.15);
    else P.cyl(0.18, 0.18, 0.42, 7, goods[i % goods.length], gx, 1.82, 0.08);
  }
  // Sign board above the canopy.
  P.box(2.55, 0.86, 0.1, board, 0, 3.62, 0.48);
  P.box(0.06, 0.42, 0.06, trim, -0.9, 3.26, 0.48);
  P.box(0.06, 0.42, 0.06, trim, 0.9, 3.26, 0.48);
  const sp = localPoint(x, z, yaw, 0, 0.56);
  const cols = name.length * 4 - 1;
  const px = Math.min(pixel, 2.35 / (cols + 1.8));
  addPixelSign(glow, name, {
    x: sp.x, y: y0 + 3.62, z: sp.z, yaw, pixel: px, color: '#fff3c4',
    depth: 0.1, backing: board, backingColor: '#182b33', margin: 0.55,
  });
  // Vendor standing behind the cart.
  const vp = localPoint(x, z, yaw, 0, -1.05);
  addPerson(lifeB, vp.x, vp.z, {
    y: y0, yaw: yaw + Math.PI, top: vendorTop, bottom: trim, skin: '#e0a878', hair: '#3b2a20',
    hat: lid ? '#fff3d1' : null,
  });
}

function addFoodTruck(kit, funB, lifeB, glow, spec) {
  const { x, z, yaw, name, body, trim, accent, board } = spec;
  const P = createLocalPlacer(funB, x, z, yaw, 0);
  // Van body and cab.
  P.box(5.4, 2.3, 2.35, body, -0.3, 1.55, 0);
  P.box(1.55, 1.65, 2.25, body, 3.15, 1.15, 0);
  P.box(1.45, 0.78, 2.1, '#8fd0e8', 3.18, 1.62, 0.08);
  P.box(0.55, 0.28, 2.36, trim, 2.42, 0.62, 0);
  P.box(0.4, 0.55, 2.36, '#2f3a4a', -3.05, 0.6, 0);
  // Wheels.
  for (const lx of [-1.85, 2.5]) for (const lz of [-1.1, 1.1]) {
    P.cyl(0.46, 0.46, 0.3, 10, '#242b33', lx, 0.46, lz, Math.PI / 2, 0, 0);
    P.cyl(0.2, 0.2, 0.32, 8, '#dfe4e8', lx, 0.46, lz, Math.PI / 2, 0, 0);
  }
  // Striped roof.
  for (let i = 0; i < 6; i++) {
    P.box(0.86, 0.12, 2.42, i % 2 ? trim : accent, -2.55 + i * 0.88, 2.76, 0);
  }
  // Serving hatch on the +Z side.
  P.box(2.75, 1.05, 0.12, '#2f3a4a', -0.55, 1.82, 1.19);
  P.box(2.5, 0.82, 0.14, '#ffe0a0', -0.55, 1.8, 1.22);
  P.box(2.9, 0.12, 0.55, trim, -0.55, 1.22, 1.38);
  P.box(3.05, 0.12, 0.82, accent, -0.55, 2.58, 1.42, 0.5, 0, 0);
  P.box(2.85, 0.82, 0.1, board, -0.55, 3.22, 1.1);
  // Menu board and a couple of crates at the rear.
  P.box(0.9, 1.05, 0.08, '#3b4a4f', -2.62, 2.0, 1.2);
  for (let i = 0; i < 3; i++) P.box(0.72, 0.08, 0.02, '#fff3c4', -2.62, 2.28 - i * 0.22, 1.26);
  P.cyl(0.34, 0.34, 0.7, 8, trim, -2.9, 0.36, 1.5);
  const sp = localPoint(x, z, yaw, -0.55, 1.17);
  const cols = name.length * 4 - 1;
  const pixel = Math.min(0.25, 2.45 / (cols + 1.8));
  addPixelSign(glow, name, {
    x: sp.x, y: 3.22, z: sp.z, yaw, pixel, color: '#ffe066', depth: 0.12,
    backing: board, backingColor: '#182b33', margin: 0.55,
  });
  // Vendor at the hatch.
  const vp = localPoint(x, z, yaw, -0.55, 1.75);
  addPerson(lifeB, vp.x, vp.z, { yaw, top: '#fff8e8', bottom: '#2f3a4a', skin: '#c68863', hair: '#2f2118', hat: '#f6c64a' });
  // Customer(s) waiting.
  const cp = localPoint(x, z, yaw, 0.75, 2.05);
  addPerson(lifeB, cp.x, cp.z, { yaw: yaw + Math.PI, pose: 'stand', top: '#31a7b8', bottom: '#26374d', skin: '#f6d0b0', hair: '#6b4a2f', sunglasses: true });
}

function addFruitStand(kit, funB, lifeB, glow, spec) {
  const { x, z, yaw } = spec;
  const P = createLocalPlacer(funB, x, z, yaw, 0);
  // Timber counter, thatched parasol and produce crates.
  P.box(3.6, 1.0, 1.4, '#b88853', 0, 0.5, 0);
  P.box(3.8, 0.12, 1.6, '#c99a63', 0, 1.05, 0);
  P.cyl(0.09, 0.11, 3.2, 6, '#7a5a3d', 0, 1.6, -0.35);
  P.cone(2.5, 1.25, 9, '#c9a15a', 0, 3.45, -0.35);
  P.cone(1.8, 0.65, 9, '#d9b56a', 0, 4.08, -0.35);
  const crates = [[-1.1, 0.35], [0, 0.38], [1.1, 0.33]];
  crates.forEach(([cx, cz], ci) => {
    P.box(0.92, 0.25, 0.75, '#a9794b', cx, 1.23, cz);
    P.box(0.82, 0.18, 0.66, '#8a6a46', cx, 1.42, cz);
    const cols = [['#e8483f', '#f6c64a'], ['#5ac18e', '#f28b6b'], ['#ff8a4c', '#f6c64a']][ci];
    for (let k = 0; k < 5; k++) {
      P.sphere(0.13, cols[k % 2], cx - 0.28 + (k % 3) * 0.28, 1.54, cz - 0.14 + (k > 2 ? 0.24 : 0), 1, 1, 1, 5, 3);
    }
  });
  // Hanging bunches of bananas / pineapples.
  for (const lx of [-1.5, 1.5]) {
    P.sphere(0.18, '#f6c64a', lx, 2.55, 0.6, 0.7, 1.4, 0.7, 6, 4);
  }
  P.box(0.8, 0.34, 0.08, '#3b2a20', 0, 3.92, 0.95);
  addPixelSign(glow, 'FRUIT', {
    x: localPoint(x, z, yaw, 0, 0.98).x, y: 3.92, z: localPoint(x, z, yaw, 0, 0.98).z, yaw,
    pixel: 0.14, color: '#fff3c4', depth: 0.08, backing: '#3b2a20', backingColor: '#211711', margin: 0.5,
  });
  const vp = localPoint(x, z, yaw, 0, -1.0);
  addPerson(lifeB, vp.x, vp.z, { yaw: yaw + Math.PI, top: '#f6c64a', bottom: '#2f6f4f', skin: '#9c6844', hair: '#1f1b1a', hat: '#fff3d1' });
  const cp = localPoint(x, z, yaw, 1.45, 1.55);
  addPerson(lifeB, cp.x, cp.z, { yaw: yaw + Math.PI, pose: 'stand', top: '#f47ea5', bottom: '#fff8e8', skin: '#f6d0b0', hair: '#c9a25f' });
}

function buildBoatLaunch(kit, launchB, glow, boat) {
  const { ramp, arch, shack, truck, dock } = boat;
  // Staging pad.
  // (createSandPatch is added by caller.)

  // Concrete launch ramp: flat apron across the beach, then a slipway sloping
  // from the shoreline down into the surf.
  const apronLen = ramp.apronX2 - ramp.apronX1;
  const rampCol = '#cfd3d3';
  launchB.box(apronLen, 0.3, ramp.halfW * 2, rampCol, (ramp.apronX1 + ramp.apronX2) / 2, ramp.topY - 0.15, ramp.z);
  for (const sz of [-1, 1]) {
    launchB.box(apronLen, 0.4, 0.48, '#9aa2a4', (ramp.apronX1 + ramp.apronX2) / 2, ramp.topY - 0.02, ramp.z + sz * (ramp.halfW + 0.14));
  }
  for (let gx = ramp.apronX1 + 2.0; gx < ramp.apronX2 - 1; gx += 2.4) {
    launchB.box(0.16, 0.025, ramp.halfW * 2 - 0.8, '#b1b9bb', gx, ramp.topY + 0.012, ramp.z);
  }
  launchB.box(0.34, 0.025, ramp.halfW * 2 - 0.8, '#fff8e8', ramp.apronX1 + 1.2, ramp.topY + 0.012, ramp.z);
  const len = ramp.slopeX2 - ramp.apronX2;
  const drop = ramp.topY - ramp.botY;
  const slope = Math.atan2(drop, len);
  const slopeLen = Math.hypot(len, drop);
  const rx = (ramp.apronX2 + ramp.slopeX2) / 2;
  const ry = (ramp.topY + ramp.botY) / 2;
  const R = createLocalPlacer(launchB, rx, ramp.z, 0, ry);
  R.box(slopeLen, 0.34, ramp.halfW * 2, rampCol, 0, 0, 0, 0, 0, -slope);
  R.box(slopeLen, 0.1, 0.5, '#e8e2d0', 0, 0.19, 0, 0, 0, -slope);
  for (const sz of [-1, 1]) {
    R.box(slopeLen, 0.52, 0.48, '#9aa2a4', 0, 0.22, sz * (ramp.halfW + 0.14), 0, 0, -slope);
  }
  // Traction grooves and centre dashes down the slipway.
  for (let t = 0.05; t < 0.98; t += 0.07) {
    const gx = ramp.apronX2 + len * t;
    const gy = ramp.topY - drop * t + 0.205;
    launchB.box(0.24, 0.035, ramp.halfW * 2 - 1.1, '#aab2b5', gx, gy, ramp.z, 0, 0, -slope);
  }
  for (let t = 0.1; t < 0.95; t += 0.14) {
    const gx = ramp.apronX2 + len * t;
    const gy = ramp.topY - drop * t + 0.22;
    launchB.box(1.0, 0.03, 0.28, '#fff8e8', gx, gy, ramp.z, 0, 0, -slope);
  }
  // Entrance arch with big glowing sign facing the circuit.
  for (const sz of [-1, 1]) {
    const pz = arch.z + sz * 6.4;
    launchB.box(0.5, 6.4, 0.5, '#f4efe2', arch.x, 3.2, pz);
    launchB.box(0.72, 0.55, 0.72, '#31a7b8', arch.x, 6.4, pz);
    launchB.cyl(0.12, 0.16, 2.2, 6, '#2f4a5a', arch.x - 0.55, 1.1, pz);
    glow.sphere(0.34, '#ffe8a8', arch.x - 0.55, 2.35, pz, 1, 1.15, 1, 6, 4);
  }
  launchB.beam(arch.x, 4.05, arch.z - 6.4, arch.x, 4.05, arch.z + 6.4, 0.45, '#f4efe2');
  launchB.beam(arch.x, 4.42, arch.z - 6.4, arch.x, 4.42, arch.z + 6.4, 0.2, '#31a7b8');
  addPixelSign(glow, 'BOAT LAUNCH', {
    x: arch.x - 0.14, y: 5.3, z: arch.z, yaw: -Math.PI / 2, pixel: 0.272, color: '#ffe066',
    depth: 0.26, backing: '#1f5a6e', backingColor: '#164454', margin: 0.75,
  });

  // Rental shack at the staging area (front faces west towards the circuit).
  {
    const S = createLocalPlacer(launchB, shack.x, shack.z, shack.yaw, 0);
    const w = 7.0, d = 4.8, h = 5.0, H0 = 0.26;
    S.box(w + 0.5, 0.3, d + 0.5, '#b9a98e', 0, 0.15, 0);
    S.box(w, h, d, '#f4efe2', 0, H0 + h / 2, 0);
    S.box(w + 0.1, 1.05, d + 0.1, '#31a7b8', 0, 0.95, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      S.box(0.26, h, 0.26, '#fff8e8', sx * (w / 2 - 0.02), H0 + h / 2, sz * (d / 2 - 0.02));
    }
    S.geo(gableRoofGeo(w + 0.9, d + 1.0, 1.65, false), '#f28b6b', 0, H0 + h, 0);
    S.box(0.24, 0.15, d + 1.15, '#fff8e8', 0, H0 + h + 1.66, 0);
    // Counter window and door.
    S.box(3.0, 1.45, 0.12, '#fff8e8', 1.15, H0 + 1.85, d / 2 + 0.04);
    S.box(2.7, 1.18, 0.16, '#8fd0e8', 1.15, H0 + 1.85, d / 2 + 0.09);
    S.box(3.2, 0.16, 0.72, '#c99a63', 1.15, H0 + 1.08, d / 2 + 0.36);
    S.box(1.15, 2.35, 0.16, '#1f5a6e', -2.15, H0 + 1.18, d / 2 + 0.09);
    S.box(0.72, 0.72, 0.06, '#ffe6a8', -2.15, H0 + 1.72, d / 2 + 0.19);
    // Striped awning.
    for (let i = 0; i < 5; i++) {
      S.box(1.34, 0.12, 1.35, i % 2 ? '#31a7b8' : '#fff8e8', -2.68 + i * 1.34, H0 + 3.0, d / 2 + 0.62, 0.34, 0, 0);
      S.box(1.34, 0.26, 0.08, i % 2 ? '#31a7b8' : '#fff8e8', -2.68 + i * 1.34, H0 + 2.66, d / 2 + 1.25, 0, 0, 0);
    }
    // Life rings mounted beside the awning.
    for (const lx of [-0.25, 0.85]) {
      S.torus(0.28, 0.085, '#f25f5c', lx, H0 + 3.32, d / 2 + 0.16, 0, 0, 0, 4, 10);
      S.torus(0.28, 0.038, '#fff8e8', lx, H0 + 3.32, d / 2 + 0.18, 0, 0, 0, 4, 10);
    }
    // Oars and a rack of life jackets beside the door.
    for (let i = 0; i < 3; i++) {
      S.box(0.55, 0.72, 0.18, ['#f6c64a', '#f28b6b', '#31a7b8'][i], -3.25, 0.85 + i * 0.72, d / 2 + 0.16);
      S.box(0.36, 0.12, 0.06, '#fff8e8', -3.25, 0.85 + i * 0.72, d / 2 + 0.28);
    }
    for (const lx of [-2.9, -2.2]) S.beam(lx - 0.3, 0.3, d / 2 + 0.3, lx + 1.7, 2.7, d / 2 + 0.5, 0.07, '#c99a63');
    // Sign board above the awning.
    S.box(5.8, 1.45, 0.16, '#1f5a6e', 0.2, H0 + 4.12, d / 2 + 0.1);
    const sp = localPoint(shack.x, shack.z, shack.yaw, 0.2, d / 2 + 0.22);
    addPixelSign(glow, 'RENTALS', {
      x: sp.x, y: H0 + 4.12, z: sp.z, yaw: shack.yaw, pixel: 0.19, color: '#fff3c4',
      depth: 0.14, backing: '#1f5a6e', backingColor: '#164454', margin: 0.7,
    });
  }

  // Parked pickup truck + trailer with a boat on it (along the shore, facing +X).
  {
    const T = createLocalPlacer(launchB, truck.x, truck.z, Math.PI / 2, 0);
    T.box(2.25, 0.7, 5.0, '#f28b6b', 0, 0.92, 0);
    T.box(2.15, 0.76, 1.75, '#f28b6b', 0, 1.72, 0.9);
    T.box(1.95, 0.66, 1.5, '#8fd0e8', 0, 1.72, 0.98);
    T.box(2.3, 0.2, 5.05, '#fff8e8', 0, 1.3, 0);
    T.box(2.28, 0.3, 0.26, '#2f3a4a', 0, 0.78, -2.55);
    for (const sx of [-1, 1]) for (const lz of [-1.55, 1.55]) {
      T.cyl(0.44, 0.44, 0.28, 10, '#242b33', sx * 1.07, 0.44, lz, 0, 0, Math.PI / 2);
      T.cyl(0.2, 0.2, 0.3, 8, '#dfe4e8', sx * 1.07, 0.44, lz, 0, 0, Math.PI / 2);
    }
    // Trailer and tie-downs.
    T.box(0.34, 0.16, 4.6, '#3d4650', 0, 0.62, 4.95);
    T.beam(0, 0.62, 2.6, 0, 0.62, 3.15, 0.16, '#3d4650');
    T.box(2.0, 0.18, 1.3, '#3d4650', 0, 0.82, 5.0);
    T.box(0.2, 0.9, 0.2, '#f4efe2', 0, 1.1, 6.95);
    for (const sx of [-1, 1]) T.cyl(0.34, 0.34, 0.22, 10, '#242b33', sx * 1.0, 0.4, 5.15, 0, 0, Math.PI / 2);
    // Boat sitting on the trailer.
    T.box(1.9, 0.6, 4.0, '#31a7b8', 0, 1.42, 5.0);
    T.box(2.05, 0.18, 4.2, '#fff8e8', 0, 1.78, 5.0);
    T.box(1.5, 0.46, 1.0, '#31a7b8', 0, 1.35, 7.35);
    T.box(0.9, 0.36, 0.65, '#31a7b8', 0, 1.25, 8.15);
    T.box(0.42, 0.7, 0.42, '#2f3a4a', 0, 1.0, 2.65);
    T.box(0.05, 0.55, 0.05, '#f4efe2', 0, 2.1, 6.9);
  }

  // Kayak rack + loose paddles beside the shack.
  {
    const K = createLocalPlacer(launchB, 165.2, 54.0, 0.14, 0);
    for (const lx of [-1.35, 1.35]) {
      K.box(0.22, 0.9, 2.7, '#7a5a3d', lx, 0.45, 0);
    }
    for (let r = 0; r < 2; r++) {
      K.box(2.8, 0.16, 0.34, '#8a6a46', 0, 0.35 + r * 0.62, -0.9);
      K.box(2.8, 0.16, 0.34, '#8a6a46', 0, 0.35 + r * 0.62, 0.9);
    }
    ['#f6c64a', '#f25f5c', '#31a7b8', '#5ac18e'].forEach((col, i) => {
      const lx = -1.05 + i * 0.7;
      K.box(0.62, 0.24, 3.3, col, lx, 0.64 + (i % 2) * 0.62, 0);
      K.cone(0.28, 0.62, 4, col, lx, 0.64 + (i % 2) * 0.62, 1.92, Math.PI / 2, Math.PI / 4, 0);
      K.cone(0.28, 0.62, 4, col, lx, 0.64 + (i % 2) * 0.62, -1.92, -Math.PI / 2, Math.PI / 4, 0);
    });
    K.beam(-0.9, 0.3, 2.0, 0.9, 0.95, 2.4, 0.06, '#c99a63');
    K.box(0.36, 0.12, 0.5, '#f6c64a', 0.95, 0.98, 2.42);
  }

  // Marina main dock + finger docks.
  const D = createLocalPlacer(launchB, 0, 0, 0, 0);
  const dockTop = -1.45;
  const plankCols = ['#c99a63', '#b88853', '#d4a771', '#ad7d4a'];
  // Main pier from shore out over the water.
  for (let x = dock.x0, i = 0; x <= dock.x1; x += 1.15, i++) {
    D.box(1.06, 0.22, 2.7, plankCols[i % 4], x, dockTop - 0.11, dock.z);
  }
  D.box(dock.x1 - dock.x0 + 0.8, 0.3, 0.22, '#8a603a', (dock.x0 + dock.x1) / 2, dockTop - 0.05, dock.z - 1.35);
  D.box(dock.x1 - dock.x0 + 0.8, 0.3, 0.22, '#8a603a', (dock.x0 + dock.x1) / 2, dockTop - 0.05, dock.z + 1.35);
  for (const x of [189, 196, 204, 212, 220, 228]) {
    for (const sz of [-1.25, 1.25]) {
      D.cyl(0.17, 0.2, 3.4, 6, '#6e4a30', x, dockTop - 1.72, dock.z + sz);
      D.cyl(0.24, 0.24, 0.3, 7, '#4f3624', x, dockTop + 0.12, dock.z + sz);
    }
  }
  // Finger docks running south into the marina slips.
  for (let fi = 0; fi < dock.fingerXs.length; fi++) {
    const fx = dock.fingerXs[fi];
    for (let z = dock.fingerZ0, i = 0; z <= dock.fingerZ1; z += 1.12, i++) {
      D.box(1.24, 0.22, 1.04, plankCols[(i + fi) % 4], fx, dockTop - 0.11, z);
    }
    for (const z of [dock.fingerZ0 + 1.2, dock.fingerZ0 + 7, dock.fingerZ1 - 0.8]) {
      for (const sx of [-0.48, 0.48]) {
        D.cyl(0.13, 0.16, 3.3, 6, '#6e4a30', fx + sx, dockTop - 1.66, z);
        D.cyl(0.19, 0.19, 0.24, 7, '#4f3624', fx + sx, dockTop + 0.1, z);
      }
    }
  }
  // A little step/ramp from the beach down to the main dock shore end.
  D.box(3.4, 0.18, 2.6, '#c99a63', dock.x0 - 1.2, -0.85, dock.z, 0, 0, 0.36);

  // Channel marker buoys guiding boats out from the ramp.
  for (let i = 0; i < 4; i++) {
    for (const [sz, col] of [[-1, '#f25f5c'], [1, '#5ac18e']]) {
      const bx = 212 + i * 9.5;
      const bz = ramp.z + sz * 6.3;
      launchB.cyl(0.32, 0.42, 0.9, 8, col, bx, -2.1, bz);
      launchB.cyl(0.06, 0.08, 1.2, 5, '#f4efe2', bx, -1.2, bz);
      launchB.cone(0.24, 0.36, 6, col, bx, -0.55, bz);
      glow.sphere(0.16, '#ffe8a8', bx, -0.32, bz, 1, 1, 1, 5, 3);
    }
  }
}

// ---------------------------------------------------------------------------
// World builder
// ---------------------------------------------------------------------------
function buildBeachWorld(track, kit) {
  const T = kit.THREE;
  const group = kit.group;
  const rand = kit.rand;
  const MIN = kit.MIN_FROM_TRACK;
  const WO = kit.WALL_OFFSET;

  // Ocean + sandy island.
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

  // Shore foam ring hugging the beach.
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

  // Landmark coordinates.
  const pools = [[-42, -99], [-42, -81], [-42, -63]];
  const tiki = { x: 12, z: -10 };
  const volley = { x: 44, z: 26, yaw: 0.32 };
  const boat = {
    arch: { x: 168, z: 32 },
    ramp: { apronX1: 168.5, apronX2: 190.5, slopeX2: 208.5, z: 32, halfW: 4.3, topY: 0.16, botY: -2.75 },
    shack: { x: 172, z: 56, yaw: -Math.PI / 2 },
    truck: { x: 166, z: 66 },
    dock: {
      x0: 189, x1: 228, z: 50,
      fingerXs: [194, 200, 206, 212, 218, 224],
      fingerZ0: 50, fingerZ1: 64,
    },
  };
  const vendorTaco = { x: 24, z: 38, yaw: 0.15 };
  const vendorFruit = { x: 28, z: 8, yaw: 0.1 };
  const lgSpots = [
    { x: 32, z: -146 },
    (() => { const p = track.poseAt(500, WO + 12.5); return { x: p.x, z: p.z }; })(),
    (() => { const p = track.poseAt(740, WO + 12.5); return { x: p.x, z: p.z }; })(),
  ];

  const avoidZones = [
    ...SHOPS.map((s) => ({ x: s.x, z: s.z, r: 9.5 })),
    { x: tiki.x, z: tiki.z, r: 11 },
    { x: volley.x, z: volley.z, r: 13 },
    ...SANDCASTLES.map((c) => ({ x: c.x, z: c.z, r: 3.6 * c.s + 1.0 })),
    ...pools.map(([x, z]) => ({ x, z, r: 6.6 })),
    { x: 178, z: 29, r: 14 },
    { x: boat.shack.x, z: boat.shack.z, r: 15 },
    { x: boat.truck.x, z: boat.truck.z, r: 7 },
    { x: vendorTaco.x, z: vendorTaco.z, r: 5.5 },
    { x: vendorFruit.x, z: vendorFruit.z, r: 4.5 },
    ...lgSpots.map((p) => ({ x: p.x, z: p.z, r: 6.5 })),
    { x: 174, z: 12, r: 9 },
  ];

  // --- Ground-level boardwalk around the U-shaped bay + tide pools ------------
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
        const p = track.poseAt(s, side * (WO + 1.8));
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
      const gateLat = WO + 1.7;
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
  }

  // Tide pools on the U-shaped bay peninsula (kept smaller to fit the sandcastles).
  for (const [z, seed] of [[-99, 861], [-81, 862], [-63, 863]]) {
    const rim = kit.createSandPatch(-42, z, 4.9, '#e2c88e', seed);
    rim.position.y = 0.018;
    group.add(rim);
    const pool = kit.createSandPatch(-42, z, 3.9, '#3fa9cc', seed + 10);
    pool.position.y = 0.026;
    group.add(pool);
    const pool2 = kit.createSandPatch(-42, z, 2.2, '#67c4df', seed + 20);
    pool2.position.y = 0.032;
    group.add(pool2);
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
    // Big pavilion with a striped roof + sign.
    const PX = xEnd - 8;
    pb.box(12, 4.4, 8.0, '#f4e6c8', PX, 3.1, z0);
    pb.box(13.8, 0.6, 9.8, '#f28b6b', PX, 5.6, z0);
    pb.cone(8.4, 3.4, 4, '#31a7b8', PX, 7.6, z0, 0, Math.PI / 4, 0);
    pb.box(2.4, 2.9, 0.25, '#2f5a6e', PX, 2.3, z0 + 4.15);
    for (const dx of [-4.2, 4.2]) pb.box(2.4, 1.9, 0.25, '#8fd0e8', PX + dx, 3.2, z0 + 4.12);
    // Benches & lamps.
    for (let k = 0; k < 5; k++) {
      pb.box(2.4, 0.18, 0.7, '#a9744a', xStart + 18 + k * 15, 1.28, z0 + (k % 2 ? 2.8 : -2.8));
      pb.box(2.4, 0.62, 0.16, '#a9744a', xStart + 18 + k * 15, 1.55, z0 + (k % 2 ? 3.1 : -3.1));
    }
    group.add(pb.mesh('pier', vcMaterial(), true, true));

    // Ferris wheel on the pier deck (animated) at the far end.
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

  // --- New shared builders for the lively beach dressing ---------------------
  const shopsB = createBuilder(kit);
  const funB = createBuilder(kit);
  const launchB = createBuilder(kit);
  const lifeB = createBuilder(kit);
  const glow = createBuilder(kit);

  // Boardwalk promenades and storefront rows.
  addPromenade(kit, shopsB, 'A');
  addPromenade(kit, shopsB, 'B');
  addPromenade(kit, shopsB, 'C');
  for (const spec of SHOPS) buildShop(kit, shopsB, glow, spec);
  // Lamps along the shop rows.
  for (const [x, z] of [[-0.8, -101.9], [26, -101.9], [40, -101.9], [54, -101.9], [67.5, -101.9]]) addPromenadeLamp(shopsB, glow, x, z);
  for (const [x, z] of [[-81.2, -101], [-81.2, -88], [-81.2, -56], [-81.2, -43.5]]) addPromenadeLamp(shopsB, glow, x, z);
  for (const [x, z] of [[-6.4, -83], [-6.4, -70.5], [-6.4, -43.5]]) addPromenadeLamp(shopsB, glow, x, z);

  // Tiki bar in the centre of the beach.
  buildTikiBar(kit, funB, lifeB, glow, tiki);

  // Beach volleyball court with players and an animated ball.
  const volleyBall = (() => {
    const { x, z, yaw } = volley;
    const P = createLocalPlacer(funB, x, z, yaw, 0);
    P.box(18.4, 0.05, 9.4, '#eed7a2', 0, 0.03, 0);
    for (const lz of [-4.3, 4.3]) P.box(18.0, 0.035, 0.14, '#fff8e8', 0, 0.07, lz);
    for (const lx of [-8.8, 8.8]) P.box(0.14, 0.035, 8.6, '#fff8e8', lx, 0.07, 0);
    P.box(0.14, 0.035, 8.6, '#fff8e8', 0, 0.07, 0);
    for (const lz of [-4.78, 4.78]) P.cyl(0.1, 0.12, 2.55, 6, '#f4efe2', 0, 1.28, lz);
    P.box(0.07, 0.08, 9.3, '#f4efe2', 0, 2.26, 0);
    P.box(0.06, 0.08, 9.3, '#f4efe2', 0, 1.34, 0);
    for (let k = 1; k < 12; k++) {
      P.box(0.055, 0.9, 0.08, k % 2 ? '#dce8ee' : '#f4efe2', 0, 1.8, -4.1 + k * 0.74);
    }
    for (let k = 1; k < 6; k++) P.box(0.04, 0.03, 8.8, '#dce8ee', 0, 1.4 + k * 0.15, 0);
    // Team benches.
    P.box(2.4, 0.16, 0.5, '#c99a63', -10.5, 0.48, 0);
    P.box(2.4, 0.16, 0.5, '#c99a63', 10.5, 0.48, 0);
    for (const lx of [-11.4, -9.6, 9.6, 11.4]) P.box(0.14, 0.48, 0.42, '#a9794b', lx, 0.24, 0);
    const teamA = '#31a7b8', teamB = '#f25f5c';
    const players = [
      [-5.2, -2.5, teamA], [-5.2, 0, teamA], [-5.2, 2.5, teamA],
      [5.2, -2.5, teamB], [5.2, 0, teamB], [5.2, 2.5, teamB],
    ];
    players.forEach(([lx, lz, col], i) => {
      const wp = localPoint(x, z, yaw, lx, lz);
      const faceYaw = yaw + (lx < 0 ? Math.PI / 2 : -Math.PI / 2);
      addPerson(lifeB, wp.x, wp.z, {
        yaw: faceYaw, pose: i % 2 ? 'stand' : 'walk', top: col, bottom: '#fff8e8',
        skin: pick(SKIN_TONES, rand), hair: pick(HAIR_COLORS, rand), scale: 0.98,
      });
    });
    // Substitutes on the benches.
    for (const [lx, col] of [[-10.5, teamA], [10.5, teamB]]) {
      const wp = localPoint(x, z, yaw, lx, 0);
      addPerson(lifeB, wp.x, wp.z + 0.02, {
        yaw: yaw + (lx < 0 ? Math.PI / 2 : -Math.PI / 2), pose: 'sit', top: col, bottom: '#fff8e8',
        skin: pick(SKIN_TONES, rand), hair: pick(HAIR_COLORS, rand), scale: 0.9, y: 0.18,
      });
    }
    // Painted "volleyball" flag sign on a post.
    P.cyl(0.07, 0.09, 3.1, 6, '#f4efe2', -11.2, 1.55, -4.6);
    P.box(1.8, 0.8, 0.1, '#31a7b8', -10.3, 2.75, -4.6, 0, yaw, 0);
    const ball = new T.Mesh(
      new T.IcosahedronGeometry(0.24, 1),
      new T.MeshLambertMaterial({ color: '#fff6d8', flatShading: true }),
    );
    ball.castShadow = true;
    ball.name = 'volleyball';
    group.add(ball);
    return ball;
  })();

  // Sandcastle competition across the island and outer beaches.
  for (const spec of SANDCASTLES) addSandcastle(funB, kit, spec);

  // Boat launch: staging pad, ramp, arch, shack, trailer, kayak rack, marina.
  {
    const pad = kit.createSandPatch(172, 55, 14.5, '#dfc896', 611);
    pad.position.y = 0.016;
    group.add(pad);
    buildBoatLaunch(kit, launchB, glow, boat);
  }

  // Beach lifeguard towers (first one moved to the wide north beach).
  const umbrellaColors = ['#f25f5c', '#f6c64a', '#31a7b8', '#ff8a4c', '#f47ea5', '#5ac18e'];
  for (let li = 0; li < lgSpots.length; li++) {
    const p = lgSpots[li];
    const lift = 3.4;
    for (const sx of [-1.9, 1.9]) for (const sz of [-1.9, 1.9]) funB.box(0.36, lift, 0.36, '#f4efe2', p.x + sx, lift / 2, p.z + sz);
    funB.box(5.4, 0.4, 5.4, '#f4efe2', p.x, lift + 0.2, p.z);
    funB.box(4.4, 3.1, 4.4, '#f28b6b', p.x, lift + 1.95, p.z);
    funB.box(5.0, 0.38, 5.0, '#fff8e8', p.x, lift + 3.7, p.z);
    funB.box(3.2, 1.3, 0.22, '#2f5a6e', p.x, lift + 2.25, p.z + 2.25);
    funB.beam(p.x, lift + 3.8, p.z, p.x + 0.1, lift + 7.4, p.z, 0.18, '#f4efe2');
    funB.box(2.4, 1.3, 0.14, '#f6c64a', p.x + 1.3, lift + 6.8, p.z);
    for (let k = 0; k < 5; k++) funB.box(2.0, 0.28, 0.5, '#f4efe2', p.x - 2.0, lift - k * 0.62, p.z + 3.2 + k * 0.55);
    group.add(kit.createSandPatch(p.x, p.z, 12, '#f4e2b4', 500 + li));
  }

  // Beach vendors: three boardwalk carts, a taco van and a fruit stand.
  addCart(kit, funB, lifeB, glow, {
    x: 10.5, z: -100.8, yaw: Math.PI, name: 'GELATO', body: '#f47ea5', trim: '#fff8e8',
    awning: ['#f47ea5', '#fff8e8'], goods: ['#fff6df', '#f7a8c4', '#8fd0e8'], board: '#7a2e44', y0: 0.11, vendorTop: '#fff8e8',
  });
  addCart(kit, funB, lifeB, glow, {
    x: -4.6, z: -56.6, yaw: -Math.PI / 2, name: 'HOT DOGS', body: '#e8483f', trim: '#fff8e8',
    awning: ['#e8483f', '#f6c64a'], goods: ['#c96f3a', '#f6c64a', '#e8483f'], board: '#7a241c', y0: 0.11, vendorTop: '#f6c64a',
  });
  addCart(kit, funB, lifeB, glow, {
    x: -79.2, z: -71.6, yaw: Math.PI / 2, name: 'JUICE', body: '#5ac18e', trim: '#fff8e8',
    awning: ['#5ac18e', '#fff8e8'], goods: ['#ff9f43', '#f6c64a', '#f25f5c'], board: '#245a4a', y0: 0.11, vendorTop: '#fff8e8',
  });
  addFoodTruck(kit, funB, lifeB, glow, {
    x: vendorTaco.x, z: vendorTaco.z, yaw: vendorTaco.yaw, name: 'TACOS', body: '#f6c64a',
    trim: '#fff8e8', accent: '#f25f5c', board: '#7a241c',
  });
  addFruitStand(kit, funB, lifeB, glow, vendorFruit);

  // --- Palms, umbrellas, towels, beachgoers and boardwalk strollers --------
  const placer = kit.placement(coast, avoidZones);
  const placeMany = (count, minTrack, minCoast, clearance, minAvoid = 0.8, tries = 280) => {
    const out = [];
    for (let i = 0; i < count; i++) {
      const p = placer.placePoint(minTrack, minCoast, clearance, minAvoid, tries);
      if (p) out.push(p);
    }
    return out;
  };
  const clearOf = (x, z, extra = 1.5) => (
    kit.pointInPolygon(x, z, coast)
    && kit.distToPolygonEdge(x, z, coast) > extra
    && kit.distToCenterline(track, x, z) > MIN + extra
    && avoidZones.every((a) => Math.hypot(x - a.x, z - a.z) > a.r + 0.2)
  );
  const nearOffset = (x, z, yaw, lx, lz, fallbackZ = 0) => {
    let p = localPoint(x, z, yaw, lx, lz);
    if (clearOf(p.x, p.z)) return p;
    p = localPoint(x, z, yaw, -lx, lz);
    if (clearOf(p.x, p.z)) return p;
    p = localPoint(x, z, yaw, lx, -lz);
    if (clearOf(p.x, p.z)) return p;
    return { x, z: z + fallbackZ };
  };

  // Palms.
  const palmSpots = placeMany(98, MIN + 5.5, 3, 5.0, 1.0, 260);
  const palm = palmTrunkGeo();
  const trunkItems = palmSpots.map((p, i) => ({ x: p.x, z: p.z, ry: i * 1.7, s: 1.15 + (i % 5) * 0.16, y: 0.02 }));
  const leafItems = trunkItems.filter((_, i) => i % 6 !== 5).map((it) => ({ ...it }));
  group.add(instancedMesh(palm.geo, trunkItems, new T.MeshLambertMaterial({ color: '#9a7550', flatShading: true }), { name: 'palm-trunks' }));
  group.add(instancedMesh(palmLeavesGeo(palm.top), leafItems, new T.MeshLambertMaterial({ color: '#3f9a52', flatShading: true }), { name: 'palm-leaves' }));

  // Umbrella clusters with striped towels and sunbathers.
  const umbrellas = [];
  const umbrellaSpots = placeMany(66, MIN + 5.0, 3.0, 4.2, 1.0, 320);
  const addUmbrella = (x, z, sc, col) => {
    lifeB.cyl(0.1, 0.13, 3.8 * sc, 5, '#f4efe2', x, 1.9 * sc, z);
    umbrellas.push({ x, y: 3.75 * sc, z, ry: rand() * TAU, s: sc * 1.25, color: col });
    umbrellas.push({ x, y: 4.03 * sc, z, ry: rand() * TAU, s: sc * 0.62, color: '#fff8e8' });
  };
  const towelPairs = TOWEL_PAIRS;
  for (let i = 0; i < umbrellaSpots.length; i++) {
    const p = umbrellaSpots[i];
    const sc = 1.15 + rand() * 0.6;
    const col = umbrellaColors[i % umbrellaColors.length];
    addUmbrella(p.x, p.z, sc, col);
    // Towel tucked beside the umbrella.
    const ta = rand() * TAU;
    const tp = nearOffset(p.x, p.z, ta, 2.65, 0, 0.4);
    const pair = towelPairs[i % towelPairs.length];
    const tYaw = ta + Math.PI / 2 + (rand() - 0.5) * 0.5;
    addTowel(lifeB, tp.x, tp.z, tYaw, pair);
    // Cooler / beach bag / bucket next to some towels.
    if (i % 3 === 0) {
      const cp = localPoint(tp.x, tp.z, tYaw, 1.65, 0.25);
      if (clearOf(cp.x, cp.z)) {
        lifeB.box(0.78, 0.45, 0.46, i % 2 ? '#f4efe2' : '#31a7b8', cp.x, 0.28, cp.z, 0, tYaw, 0);
        lifeB.box(0.8, 0.1, 0.48, '#e8483f', cp.x, 0.55, cp.z, 0, tYaw, 0);
      }
    } else if (i % 3 === 1) {
      const bp = localPoint(tp.x, tp.z, tYaw, -1.65, 0.3);
      if (clearOf(bp.x, bp.z)) {
        lifeB.box(0.48, 0.4, 0.34, pick(SWIM_COLORS, rand), bp.x, 0.22, bp.z, 0, tYaw + 0.4, 0);
      }
    }
    // 1–2 people lounging on / beside the towel.
    const onTowel = rand() < 0.55;
    if (onTowel) {
      const pp = localPoint(tp.x, tp.z, tYaw, (rand() - 0.5) * 0.35, (rand() - 0.5) * 0.25);
      addPerson(lifeB, pp.x, pp.z, { ...randomPerson(rand, 'lie'), yaw: tYaw + (rand() < 0.5 ? Math.PI : 0), y: 0.085 });
    } else {
      const pp = nearOffset(tp.x, tp.z, tYaw, 0.2, 0.95, 0);
      addPerson(lifeB, pp.x, pp.z, { ...randomPerson(rand, 'sit'), yaw: tYaw + Math.PI, y: 0.05 });
    }
    if (rand() < 0.55) {
      const sp = nearOffset(tp.x, tp.z, tYaw, 1.3, -0.85, 0.6);
      addPerson(lifeB, sp.x, sp.z, { ...randomPerson(rand, rand() < 0.5 ? 'stand' : 'walk'), yaw: rand() * TAU });
    }
  }

  // Extra towel-only spots with loungers (some with their own small parasol).
  const extraTowelSpots = placeMany(28, MIN + 4.2, 2.8, 3.8, 0.8, 280);
  for (let i = 0; i < extraTowelSpots.length; i++) {
    const p = extraTowelSpots[i];
    const yaw = rand() * TAU;
    addTowel(lifeB, p.x, p.z, yaw, towelPairs[(i + 3) % towelPairs.length]);
    if (i % 3 === 0) addUmbrella(p.x, p.z, 0.95 + rand() * 0.3, umbrellaColors[(i + 2) % umbrellaColors.length]);
    const peopleN = 1 + (rand() < 0.45 ? 1 : 0);
    for (let k = 0; k < peopleN; k++) {
      const lx = peopleN === 2 ? (k === 0 ? -0.45 : 0.55) : 0;
      const pp = localPoint(p.x, p.z, yaw, lx, 0.05);
      if (k === 0 && rand() < 0.55) addPerson(lifeB, pp.x, pp.z, { ...randomPerson(rand, 'lie'), yaw, y: 0.085 });
      else addPerson(lifeB, pp.x, pp.z, { ...randomPerson(rand, 'sit'), yaw: yaw + Math.PI, y: 0.05 });
    }
  }
  group.add(instancedMesh(new T.ConeGeometry(1.95, 0.8, 10), umbrellas, new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), { name: 'beach-umbrellas' }));

  // Standalone beachgoers walking / playing across the sand.
  const walkerSpots = placeMany(38, MIN + 3.0, 2.6, 2.4, 0.4, 240);
  for (const p of walkerSpots) {
    const yaw = rand() * TAU;
    const pose = rand() < 0.55 ? 'walk' : 'stand';
    addPerson(lifeB, p.x, p.z, { ...randomPerson(rand, pose), yaw });
    if (rand() < 0.35) {
      const cp = localPoint(p.x, p.z, yaw, 0.65, 0.35);
      if (clearOf(cp.x, cp.z, 1.0)) {
        addPerson(lifeB, cp.x, cp.z, {
          pose: rand() < 0.5 ? 'walk' : 'stand', scale: 0.62 + rand() * 0.1,
          skin: pick(SKIN_TONES, rand), hair: pick(HAIR_COLORS, rand),
          top: pick(SWIM_COLORS, rand), bottom: pick(SWIM_COLORS, rand),
          yaw: yaw + (rand() - 0.5) * 0.4, hat: rand() < 0.4 ? '#f6c64a' : null,
        });
      }
    }
  }

  // Shoppers and strollers on the boardwalk promenades.
  const promPeople = [
    [15.5, -100.7, 'walk', 0, 0.11], [23.5, -99.8, 'stand', 0.8, 0.11], [29.5, -101.3, 'walk', 0.1, 0.11],
    [37.5, -99.9, 'stand', -0.5, 0.11], [43.5, -101.2, 'walk', 0.2, 0.11], [51.5, -99.8, 'stand', 0.9, 0.11],
    [57.5, -101.2, 'walk', 0.1, 0.11], [64.5, -99.9, 'stand', -0.7, 0.11],
    [-79.5, -88, 'walk', 1.6, 0.11], [-78.6, -83.5, 'stand', 2.0, 0.11], [-79.8, -65, 'walk', -1.6, 0.11],
    [-78.8, -60.5, 'stand', -2.2, 0.11], [-79.5, -50, 'walk', 1.6, 0.11], [-78.6, -44.5, 'stand', 2.4, 0.11],
    [-4.8, -80, 'walk', 0, 0.11], [-3.7, -74.5, 'stand', 0, 0.11], [-4.8, -68, 'walk', 0.1, 0.11],
    [-3.8, -62.5, 'stand', 0.2, 0.11], [-4.8, -49, 'walk', 0, 0.11],
  ];
  for (const [x, z, pose, yaw, y] of promPeople) {
    addPerson(lifeB, x, z, { ...randomPerson(rand, pose), yaw, y, skin: pick(SKIN_TONES, rand), hair: pick(HAIR_COLORS, rand), top: pick(SWIM_COLORS, rand), bottom: pick(SWIM_COLORS, rand) });
    if (rand() < 0.3) {
      const side = localPoint(x, z, yaw, 0.6, 0.35);
      addPerson(lifeB, side.x, side.z, {
        pose: 'walk', scale: 0.64, yaw, y, skin: pick(SKIN_TONES, rand), hair: pick(HAIR_COLORS, rand),
        top: pick(SWIM_COLORS, rand), bottom: pick(SWIM_COLORS, rand), hat: rand() < 0.5 ? '#f6c64a' : null,
      });
    }
  }

  // People on the pier and around its pavilion.
  const pierPeople = [
    [166, 10.2, 0.3], [172, 13.8, 2.6], [180, 10.4, 0.2], [188, 13.7, 2.8], [197, 10.1, 0.1],
    [206, 14.0, 2.9], [215, 10.2, 0.3], [222, 13.6, 2.5], [236, 15.4, 1.6], [242, 9.6, 4.2],
  ];
  for (const [x, z, yaw] of pierPeople) {
    addPerson(lifeB, x, z, { ...randomPerson(rand, rand() < 0.5 ? 'walk' : 'stand'), yaw, y: 0.86, skin: pick(SKIN_TONES, rand), hair: pick(HAIR_COLORS, rand), top: pick(SWIM_COLORS, rand), bottom: pick(SWIM_COLORS, rand) });
  }

  // Boardwalk shoppers and queue near the boat launch.
  const launchPeople = [
    [166, 47.5, Math.PI / 2, 'stand'], [166.8, 50.5, 1.9, 'walk'], [168, 60.5, 1.2, 'stand'],
    [170.2, 41.6, -1.3, 'stand'], [173, 39.8, 0.2, 'walk'], [167.2, 36.8, -1.8, 'stand'],
    [176, 47, 1.1, 'walk'], [165, 58.5, 0.8, 'stand'],
  ];
  for (const [x, z, yaw, pose] of launchPeople) {
    addPerson(lifeB, x, z, { ...randomPerson(rand, pose), yaw, y: 0.02, skin: pick(SKIN_TONES, rand), hair: pick(HAIR_COLORS, rand), top: pick(SWIM_COLORS, rand), bottom: pick(SWIM_COLORS, rand) });
  }

  // Boardwalk shop-side props: benches, bins and a few extra surfboards.
  for (const [x, z] of [[22.5, -100.9], [36.5, -100.9], [50.5, -100.9], [64.5, -100.9], [-81.4, -74.5], [-81.4, -58.5], [-6.2, -53.5], [-6.2, -44.5]]) {
    funB.box(1.7, 0.14, 0.52, '#a9744a', x, 0.63, z, 0, x > 0 ? Math.PI / 2 : 0, 0);
    funB.box(1.7, 0.5, 0.14, '#a9744a', x, 0.9, z, 0, x > 0 ? Math.PI / 2 : 0, 0);
    funB.box(0.14, 0.5, 0.5, '#6e5238', x, 0.38, z, 0, x > 0 ? Math.PI / 2 : 0, 0);
  }

  // --- Rocks, surfers, boats, seagulls --------------------------------------
  const rockSpots = placeMany(40, MIN + 5.5, 0.8, 3.0, 0.8, 170);
  const rockGeo = jitterRockGeo(kit, 1, 808, 0.28);
  const rocks = rockSpots.map((p, i) => ({
    x: p.x, y: 0.3, z: p.z, ry: i * 1.3, s: 1.2 + (i % 4) * 0.65,
    sy: 0.6 + (i % 3) * 0.16, color: ['#b9a58a', '#a8947b', '#c9b69c'][i % 3],
  }));
  group.add(instancedMesh(rockGeo, rocks, new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), { name: 'shore-rocks' }));

  // Add the new merged static meshes.
  group.add(shopsB.mesh('boardwalk-shops', vcMaterial(), true, true));
  group.add(funB.mesh('beach-attractions', vcMaterial(), true, true));
  group.add(lifeB.mesh('beach-life', vcMaterial(), true, true));
  group.add(launchB.mesh('boat-launch', vcMaterial(), true, true));
  group.add(glow.mesh('beach-glow', new T.MeshBasicMaterial({ vertexColors: true }), false, false));

  // Moored motorboats bobbing in the marina slips.
  const moored = [];
  {
    const slipXs = [197, 203, 209, 215, 221];
    const boatSpecs = [
      ['#fff8e8', '#31a7b8', '#f28b6b'], ['#f28b6b', '#fff8e8', null], ['#31a7b8', '#fff8e8', '#f6c64a'],
      ['#f6c64a', '#2f5a6e', null], ['#5ac18e', '#fff8e8', '#f47ea5'],
    ];
    for (let i = 0; i < 4; i++) {
      const [color, trim, canopy] = boatSpecs[i];
      const mesh = makeMotorboatMesh(kit, color, trim, canopy, 0.78, `moored-boat-${i}`);
      const x = slipXs[i];
      mesh.position.set(x, -2.35, 58.0);
      mesh.rotation.y = Math.PI;
      group.add(mesh);
      moored.push({ mesh, x, z: 58.0, phase: i * 1.3, baseYaw: Math.PI });
    }
    // A little dinghy in the last empty slip.
    const dinghy = makeMotorboatMesh(kit, '#c99a63', '#fff8e8', null, 0.55, 'dinghy');
    dinghy.position.set(slipXs[4], -2.38, 58.4);
    dinghy.rotation.y = Math.PI;
    group.add(dinghy);
    moored.push({ mesh: dinghy, x: slipXs[4], z: 58.4, phase: 2.2, baseYaw: Math.PI });
  }

  // A motorboat cruising slowly past the launch channel.
  const cruiseBoat = makeMotorboatMesh(kit, '#fff8e8', '#f25f5c', '#f6c64a', 0.85, 'launch-cruiser');
  group.add(cruiseBoat);

  // Surfers and swimmers riding the surf near the shore.
  const surfers = [];
  {
    const surferSpots = [];
    for (let i = 0; i < coast.length && surferSpots.length < 6; i += 17) {
      const p = coast[i];
      const dx = p.x - track.bounds.centerX, dz = p.z - track.bounds.centerZ;
      const dl = Math.hypot(dx, dz) || 1;
      const x = p.x + (dx / dl) * (16 + (i % 3) * 5);
      const z = p.z + (dz / dl) * (16 + (i % 3) * 5);
      // Keep clear of the pier and boat-launch docks.
      if (x > 146 && z > -6 && z < 76) continue;
      if (!Number.isFinite(x)) continue;
      surferSpots.push({ x, z, i });
    }
    surferSpots.forEach((spot, si) => {
      const sb = createBuilder(kit);
      const boardCol = ['#fff8e8', '#f6c64a', '#31a7b8', '#f28b6b'][si % 4];
      sb.box(0.72, 0.09, 2.6, boardCol, 0, 0.08, 0);
      sb.cone(0.3, 0.55, 4, boardCol, 0, 0.08, 1.55, Math.PI / 2, Math.PI / 4, 0);
      addPerson(sb, 0, 0, {
        y: 0.12, pose: 'stand', scale: 0.82, yaw: 0, top: pick(SWIM_COLORS, rand), bottom: pick(SWIM_COLORS, rand),
        skin: pick(SKIN_TONES, rand), hair: pick(HAIR_COLORS, rand), sunglasses: true,
      });
      const mesh = sb.mesh('surfer', vcMaterial(), true, true);
      mesh.position.set(spot.x, -2.2, spot.z);
      mesh.rotation.y = si * 1.1;
      group.add(mesh);
      surfers.push({ mesh, x: spot.x, z: spot.z, phase: si * 1.7 });
    });
  }

  // Sailboats circling offshore, as before.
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
    const boatMesh = bb2.mesh('sailboat', vcMaterial(), true, false);
    const a = (i / 6) * TAU + 0.4;
    const rad = 288 + (i % 2) * 36;
    boatMesh.position.set(Math.cos(a) * rad, -2.2, Math.sin(a) * rad);
    boatMesh.userData = { a, rad, speed: 0.018 + i * 0.003 };
    group.add(boatMesh);
    boats.push(boatMesh);
  }

  // Seagulls circling overhead.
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

  // Update loop for water, boats, volleyball, surfers, gulls.
  const vc = Math.cos(volley.yaw), vs = Math.sin(volley.yaw);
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
    for (const b of moored) {
      b.mesh.position.y = -2.35 + Math.sin(time * 1.5 + b.phase) * 0.11;
      b.mesh.rotation.z = Math.sin(time * 1.2 + b.phase) * 0.035;
      b.mesh.rotation.x = Math.sin(time * 1.0 + b.phase * 1.4) * 0.018;
    }
    // Launch cruiser loops slowly in the bay, clear of the pier and marina.
    {
      const a = time * 0.17 + 0.6;
      const cx = 264 + Math.cos(a) * 14;
      const cz = 38 + Math.sin(a) * 16;
      const dx = -Math.sin(a) * 14;
      const dz = Math.cos(a) * 16;
      cruiseBoat.position.set(cx, -2.3 + Math.sin(time * 1.8) * 0.14, cz);
      cruiseBoat.rotation.y = Math.atan2(dx, dz);
      cruiseBoat.rotation.z = Math.sin(time * 1.6) * 0.04;
    }
    // Volleyball arcs back and forth across the net.
    {
      const bx = 4.4 * Math.sin(time * 1.75);
      const bz = 1.4 * Math.sin(time * 1.15 + 0.5);
      const by = 2.65 + 1.55 * Math.abs(Math.sin(time * 1.75));
      volleyBall.position.set(volley.x + vc * bx + vs * bz, by, volley.z - vs * bx + vc * bz);
    }
    for (const s of surfers) {
      s.mesh.position.y = water.waveHeight(s.x, s.z, time) + 0.06;
      s.mesh.rotation.z = Math.sin(time * 1.7 + s.phase) * 0.08;
      s.mesh.rotation.x = Math.sin(time * 1.3 + s.phase) * 0.06;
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
