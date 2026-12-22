import * as THREE from 'three';
import {
  mat,
  addBox,
  addMesh,
  addBeam,
  bodyRing,
  cabinRing,
  roofRing,
  loftGeometry,
  addSideWindow,
  addSideArch,
  mergeBodyMeshes,
  makeSpokeWheel,
  buildWheelSet,
  makePaint,
  makeAccent,
  createCarFrame,
  makeLiveryGroup,
  finalizeCar,
} from '../carKit.js';

// Blackwing GT — low-poly long-hood grand tourer inspired by the white
// Affalterbach track special: wide low body, long vented hood, dark teardrop
// canopy, panamericana-style slatted grille, black splitter and a towering
// twin-strut rear wing, riding on black multi-spoke wheels.

const PALETTE = {
  carbon: '#15191d',
  carbonMid: '#232a30',
  trim: '#1a2024',
  glass: '#1b2830',
  sideGlass: '#0c1115',
  tire: '#0f1215',
  rim: '#2b3238',
  spoke: '#4a545c',
  hub: '#aeb6bb',
  steel: '#aab2b7',
  chrome: '#c7cfd2',
  plate: '#eef1ee',
  headlight: '#e9f1f2',
  headlightGlow: '#c9dde2',
  amber: '#d9862f',
  tail: '#c23a2e',
  tailGlow: '#8a1f16',
  exhaust: '#9aa2a8',
};

export function buildSupercar({ look, ghost = false }) {
  const { root, chassis, body } = createCarFrame('supercar', ghost);
  const paint = makePaint(look?.color || '#f3f5f4');
  const accentMat = makeAccent(look?.accent || '#161b20');
  const accentGlow = makeAccent(look?.accent || '#161b20', { kind: 'glow' });

  const bodyMat = paint.body;
  const shadeMat = paint.shade;
  const carbonMat = mat(PALETTE.carbon, { side: THREE.DoubleSide });
  const carbonMidMat = mat(PALETTE.carbonMid);
  const trimMat = mat(PALETTE.trim);
  const steelMat = mat(PALETTE.steel);
  const chromeMat = mat(PALETTE.chrome);
  const plateMat = mat(PALETTE.plate);
  const glassMat = new THREE.MeshLambertMaterial({
    color: PALETTE.glass,
    flatShading: true,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sideWindowMat = mat(PALETTE.sideGlass, { side: THREE.DoubleSide });
  const headlightMat = new THREE.MeshLambertMaterial({
    color: PALETTE.headlight,
    emissive: PALETTE.headlightGlow,
    emissiveIntensity: 0.55,
    flatShading: true,
  });
  const tailMat = new THREE.MeshLambertMaterial({
    color: PALETTE.tail,
    emissive: PALETTE.tailGlow,
    emissiveIntensity: 0.55,
    flatShading: true,
  });
  const amberMat = new THREE.MeshLambertMaterial({
    color: PALETTE.amber,
    emissive: '#8a4c12',
    emissiveIntensity: 0.25,
    flatShading: true,
  });

  // --- Wide low body shell ---------------------------------------------------
  const bodySections = [
    { z: -2.14, hw: 0.72, yb: 0.34, yt: 0.74 },
    { z: -1.96, hw: 0.84, yb: 0.24, yt: 0.84 },
    { z: -1.48, hw: 0.89, yb: 0.19, yt: 0.88 },
    { z: -0.92, hw: 0.88, yb: 0.18, yt: 0.86 },
    { z: -0.34, hw: 0.84, yb: 0.18, yt: 0.82 },
    { z: 0.46, hw: 0.84, yb: 0.19, yt: 0.81 },
    { z: 1.1, hw: 0.88, yb: 0.2, yt: 0.81 },
    { z: 1.72, hw: 0.86, yb: 0.21, yt: 0.72 },
    { z: 2.1, hw: 0.8, yb: 0.24, yt: 0.62 },
    { z: 2.3, hw: 0.68, yb: 0.28, yt: 0.52 },
    { z: 2.35, hw: 0.58, yb: 0.31, yt: 0.46 },
  ];
  addMesh(body, loftGeometry(bodySections, bodyRing), bodyMat);
  addBox(body, 1.5, 0.1, 4.0, carbonMat, 0, 0.2, -0.02);

  // --- Teardrop canopy -------------------------------------------------------
  const cabinSections = [
    { z: 0.74, hw: 0.78, yb: 0.79, yt: 0.83 },
    { z: 0.48, hw: 0.75, yb: 0.79, yt: 0.97 },
    { z: -0.06, hw: 0.67, yb: 0.79, yt: 1.2 },
    { z: -0.66, hw: 0.67, yb: 0.79, yt: 1.24 },
    { z: -1.12, hw: 0.7, yb: 0.79, yt: 1.08 },
    { z: -1.64, hw: 0.8, yb: 0.79, yt: 0.87 },
  ];
  const cabin = addMesh(
    body,
    loftGeometry(cabinSections, (s) => cabinRing({ ...s, shoulder: 0.84, top: 0.72 })),
    glassMat,
  );
  cabin.name = 'cabin-glass';
  cabin.renderOrder = 3;

  const roofSections = [
    { z: 0.02, hw: 0.58, yb: 1.14, yt: 1.18 },
    { z: -0.24, hw: 0.66, yb: 1.19, yt: 1.235 },
    { z: -0.62, hw: 0.66, yb: 1.19, yt: 1.245 },
    { z: -0.95, hw: 0.59, yb: 1.12, yt: 1.17 },
  ];
  addMesh(body, loftGeometry(roofSections, roofRing), carbonMat);

  for (const sx of [-1, 1]) {
    addBeam(body, new THREE.Vector3(sx * 0.79, 0.82, 0.71), new THREE.Vector3(sx * 0.58, 1.2, 0.03), 0.065, 0.075, carbonMat);
    addBeam(body, new THREE.Vector3(sx * 0.6, 1.21, 0.0), new THREE.Vector3(sx * 0.62, 1.24, -0.92), 0.045, 0.045, carbonMat);
    addSideWindow(
      body, sx,
      [
        [0.68, 0.82],
        [0.18, 1.17],
        [-0.2, 1.225],
        [-0.86, 1.21],
        [-1.34, 1.0],
        [-1.6, 0.85],
        [-1.6, 0.82],
      ],
      0.8, 0.605, 0.82, 1.225, sideWindowMat,
    );
    addBox(body, 0.035, 0.045, 2.28, trimMat, sx * 0.815, 0.82, -0.44);
    // Side mirror stalk + housing.
    addBox(body, 0.16, 0.03, 0.055, carbonMat, sx * 0.86, 0.86, 0.42);
    addBox(body, 0.16, 0.075, 0.09, carbonMat, sx * 0.95, 0.92, 0.38, 0, sx * -0.24, 0);
  }

  // --- Long hood: surface-following vents ------------------------------------
  const hoodPts = [
    [0.46, 0.81],
    [1.1, 0.81],
    [1.72, 0.72],
    [2.1, 0.62],
    [2.3, 0.52],
  ];
  const hoodAt = (z) => {
    for (let i = 0; i < hoodPts.length - 1; i++) {
      const [z0, y0] = hoodPts[i];
      const [z1, y1] = hoodPts[i + 1];
      if (z <= z1) {
        const t = Math.min(1, Math.max(0, (z - z0) / (z1 - z0)));
        return { y: y0 + (y1 - y0) * t, slope: Math.atan2(y0 - y1, z1 - z0) };
      }
    }
    const [zl, yl] = hoodPts[hoodPts.length - 1];
    return { y: yl, slope: 0 };
  };

  for (const sx of [-1, 1]) {
    // Angled black hood vents seated on the hood surface.
    const v1 = hoodAt(1.0);
    addBox(body, 0.22, 0.026, 0.28, carbonMat, sx * 0.3, v1.y + 0.016, 1.0, v1.slope, sx * 0.2, 0);
    const v2 = hoodAt(1.46);
    addBox(body, 0.18, 0.026, 0.28, carbonMat, sx * 0.32, v2.y + 0.017, 1.46, v2.slope, sx * -0.18, 0);
    // Flush front-fender side vent behind the wheel.
    addBox(body, 0.035, 0.13, 0.26, carbonMat, sx * 0.848, 0.54, 0.66);
    addBox(body, 0.025, 0.022, 0.22, chromeMat, sx * 0.862, 0.55, 0.66);
  }
  // Center hood vent + cowl strip.
  const cv = hoodAt(0.86);
  addBox(body, 0.2, 0.026, 0.24, carbonMat, 0, cv.y + 0.016, 0.86, cv.slope);
  addBox(body, 1.24, 0.045, 0.1, trimMat, 0, 0.835, 0.7);

  // --- Front fascia: slatted grille, slim lamps, carbon intakes & splitter ---
  addBox(body, 1.06, 0.2, 0.08, trimMat, 0, 0.43, 2.345);
  for (let i = -4; i <= 4; i++) {
    addBox(body, 0.036, 0.185, 0.035, i % 2 === 0 ? chromeMat : steelMat, i * 0.108, 0.43, 2.382);
  }
  // Small diamond crest above the grille.
  addBox(body, 0.085, 0.085, 0.03, chromeMat, 0, 0.56, 2.34, 0, 0, Math.PI / 4);
  addBox(body, 0.05, 0.05, 0.035, trimMat, 0, 0.56, 2.345, 0, 0, Math.PI / 4);

  for (const sx of [-1, 1]) {
    // Angular dark headlamp pods with a pale LED brow.
    addBox(body, 0.29, 0.105, 0.2, trimMat, sx * 0.62, 0.565, 2.26, 0.12, sx * -0.3, 0);
    addBox(body, 0.22, 0.028, 0.03, headlightMat, sx * 0.63, 0.61, 2.35, 0.12, sx * -0.3, 0);
    addBox(body, 0.12, 0.045, 0.03, amberMat, sx * 0.78, 0.5, 2.18);
    // Black bumper intakes and splitter.
    addBox(body, 0.34, 0.16, 0.08, carbonMat, sx * 0.56, 0.32, 2.31);
    addBox(body, 0.3, 0.03, 0.09, carbonMat, sx * 0.64, 0.455, 2.325);
  }
  addBox(body, 1.4, 0.14, 0.12, carbonMat, 0, 0.28, 2.27);
  addBox(body, 1.76, 0.05, 0.3, carbonMat, 0, 0.195, 2.14);
  addBox(body, 1.58, 0.04, 0.07, trimMat, 0, 0.18, 2.31);

  // --- Flanks: skirts, handles, vents, arches --------------------------------
  for (const sx of [-1, 1]) {
    addBox(body, 0.05, 0.07, 1.86, carbonMat, sx * 0.835, 0.215, -0.02);
    addBox(body, 0.03, 0.04, 0.14, trimMat, sx * 0.85, 0.52, -0.28);
    addBox(body, 0.03, 0.15, 0.34, carbonMat, sx * 0.858, 0.5, -0.58);
    addSideArch(body, sx, 1.2, 0.365, 0.445, carbonMat, 0.905);
    addSideArch(body, sx, -1.2, 0.365, 0.455, carbonMat, 0.905);
  }

  // --- Rear: deck vents, towering GT wing, diffuser, quad pipes -------------
  addBox(body, 1.1, 0.035, 0.3, carbonMat, 0, 0.875, -1.68);
  for (let i = -2; i <= 2; i++) {
    addBox(body, 0.07, 0.028, 0.3, trimMat, i * 0.17, 0.882, -1.68);
  }
  for (const sx of [-1, 1]) {
    // Wing uprights (goose-neck style).
    addBox(body, 0.06, 0.52, 0.2, carbonMat, sx * 0.61, 1.13, -1.92, -0.16, 0, 0);
    addBox(body, 0.1, 0.08, 0.3, carbonMat, sx * 0.61, 0.93, -1.86);
    // Wing end plates.
    addBox(body, 0.035, 0.24, 0.52, carbonMat, sx * 0.93, 1.4, -1.99, -0.07, 0, 0);
  }
  // Main wing plane + gurney flap.
  addBox(body, 1.84, 0.055, 0.44, carbonMat, 0, 1.415, -2.0, -0.09);
  addBox(body, 1.78, 0.09, 0.035, trimMat, 0, 1.455, -2.21, -0.09);
  addBox(body, 0.06, 0.05, 0.42, carbonMat, 0, 1.38, -1.98, -0.09);

  // Rear lamp bar + lamps.
  addBox(body, 1.34, 0.13, 0.055, trimMat, 0, 0.68, -2.155);
  for (const sx of [-1, 1]) {
    addBox(body, 0.5, 0.055, 0.04, tailMat, sx * 0.42, 0.7, -2.19);
    addBox(body, 0.1, 0.055, 0.04, amberMat, sx * 0.14, 0.68, -2.19);
  }
  addBox(body, 1.5, 0.15, 0.14, shadeMat, 0, 0.41, -2.1);
  addBox(body, 1.52, 0.14, 0.16, carbonMat, 0, 0.255, -2.08);
  for (let i = -2; i <= 2; i++) {
    addBox(body, 0.035, 0.16, 0.3, trimMat, i * 0.26, 0.24, -2.14);
  }
  addBox(body, 0.18, 0.13, 0.035, trimMat, 0, 0.47, -2.19);
  addBox(body, 0.14, 0.1, 0.03, plateMat, 0, 0.47, -2.205);
  for (const x of [-0.26, -0.11, 0.11, 0.26]) {
    addMesh(body, new THREE.CylinderGeometry(0.045, 0.05, 0.22, 10, 1), mat(PALETTE.exhaust), x, 0.31, -2.2).rotation.x = Math.PI / 2;
    addMesh(body, new THREE.CylinderGeometry(0.03, 0.03, 0.225, 8, 1), carbonMat, x, 0.31, -2.21).rotation.x = Math.PI / 2;
  }

  mergeBodyMeshes(body);

  // --- Garage liveries -------------------------------------------------------
  const liveryGroups = {
    stripes: makeLiveryGroup(body, 'stripes'),
    side: makeLiveryGroup(body, 'side'),
    twotone: makeLiveryGroup(body, 'twotone'),
  };
  for (const sx of [-1, 1]) {
    // Twin stripes following the long hood, roof and rear deck.
    const h1 = hoodAt(0.9);
    addBox(liveryGroups.stripes, 0.15, 0.025, 0.62, accentMat, sx * 0.16, h1.y + 0.018, 0.9, h1.slope);
    const h2 = hoodAt(1.44);
    addBox(liveryGroups.stripes, 0.15, 0.025, 0.64, accentMat, sx * 0.16, h2.y + 0.018, 1.44, h2.slope);
    const h3 = hoodAt(1.96);
    addBox(liveryGroups.stripes, 0.15, 0.025, 0.3, accentMat, sx * 0.16, h3.y + 0.02, 1.96, h3.slope);
    addBox(liveryGroups.stripes, 0.15, 0.025, 0.72, accentMat, sx * 0.16, 1.258, -0.56);
    addBox(liveryGroups.stripes, 0.15, 0.025, 0.28, accentMat, sx * 0.16, 0.878, -1.68);
    // Flush accent side blade along the door.
    addBox(liveryGroups.side, 0.028, 0.1, 1.3, accentMat, sx * 0.849, 0.46, -0.05);
  }
  // Two-tone: accent roof skin + mirror caps.
  const roofAccent = loftGeometry(
    roofSections.map((s) => ({ ...s, hw: s.hw + 0.022, yb: s.yb + 0.012, yt: s.yt + 0.016 })),
    roofRing,
  );
  addMesh(liveryGroups.twotone, roofAccent, accentMat);
  for (const sx of [-1, 1]) {
    addBox(liveryGroups.twotone, 0.155, 0.068, 0.085, accentMat, sx * 0.955, 0.922, 0.38, 0, sx * -0.24, 0);
  }

  const wheels = buildWheelSet(chassis, (side) => makeSpokeWheel(side, {
    tire: PALETTE.tire,
    rim: PALETTE.rim,
    barrel: '#1b2025',
    spoke: PALETTE.spoke,
    hub: PALETTE.hub,
    radius: 0.36,
    width: 0.28,
    spokes: 10,
  }), 0.86);

  return finalizeCar({
    root,
    chassis,
    body,
    wheels,
    paint,
    accentMats: [accentMat],
    liveryGroups,
    ghost,
    look,
  });
}
