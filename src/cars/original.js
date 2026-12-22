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
  makeDishWheel,
  buildWheelSet,
  makePaint,
  makeAccent,
  createCarFrame,
  makeLiveryGroup,
  finalizeCar,
} from '../carKit.js';

// Low-poly retro wedge coupe (the original PolyDrift car): pale two-door with
// a black roof and pillars, rectangular lamps in black housings, blank front
// plate, black bumper openings and beltline trim, amber corner markers, a
// modest body-color rear spoiler and pale gray dish wheels.

const PALETTE = {
  roof: '#1b2126',
  carbon: '#171c20',
  carbonMid: '#252b30',
  trim: '#1a2024',
  glass: '#1c2a32',
  interior: '#1d2125',
  seat: '#524e47',
  seatDark: '#3b3834',
  steering: '#22272b',
  tire: '#14171b',
  rim: '#b9bfbe',
  rimInner: '#939a9a',
  rimCenter: '#737a7a',
  steel: '#a7afb1',
  chrome: '#cfd5d5',
  plate: '#eef1ee',
  headlight: '#e3e8e6',
  headlightGlow: '#cfd6d2',
  amber: '#d9862f',
  tail: '#a8382d',
  tailGlow: '#7d2119',
  exhaust: '#8d949b',
};

export function buildOriginal({ look, ghost = false }) {
  const { root, chassis, body } = createCarFrame('original', ghost);
  const paint = makePaint(look?.color || '#d8ebe7');
  const accentMat = makeAccent(look?.accent || '#e85c48');

  const bodyMat = paint.body;
  const bodyShadeMat = paint.shade;
  const roofMat = mat(PALETTE.roof, { side: THREE.DoubleSide });
  const carbonMat = mat(PALETTE.carbon, { side: THREE.DoubleSide });
  const carbonMidMat = mat(PALETTE.carbonMid);
  const trimMat = mat(PALETTE.trim);
  const interiorMat = mat(PALETTE.interior);
  const seatMat = mat(PALETTE.seat);
  const seatDarkMat = mat(PALETTE.seatDark);
  const steeringMat = mat(PALETTE.steering);
  const chromeMat = mat(PALETTE.chrome);
  const plateMat = mat(PALETTE.plate);
  const amberMat = new THREE.MeshLambertMaterial({
    color: PALETTE.amber,
    emissive: '#8a4c12',
    emissiveIntensity: 0.25,
    flatShading: true,
  });
  const amberSideMat = mat(PALETTE.amber);
  const glassMat = new THREE.MeshLambertMaterial({
    color: PALETTE.glass,
    flatShading: true,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sideWindowMat = mat('#0e1418', { side: THREE.DoubleSide });
  const headlightMat = new THREE.MeshLambertMaterial({
    color: PALETTE.headlight,
    emissive: PALETTE.headlightGlow,
    emissiveIntensity: 0.45,
    flatShading: true,
  });
  const tailMat = new THREE.MeshLambertMaterial({
    color: PALETTE.tail,
    emissive: PALETTE.tailGlow,
    emissiveIntensity: 0.35,
    flatShading: true,
  });

  // --- Clean wedge body shell -----------------------------------------------
  const bodySections = [
    { z: -2.12, hw: 0.70, yb: 0.30, yt: 0.78 },
    { z: -1.86, hw: 0.79, yb: 0.23, yt: 0.88 },
    { z: -1.40, hw: 0.84, yb: 0.19, yt: 0.885 },
    { z: -0.90, hw: 0.85, yb: 0.185, yt: 0.86 },
    { z: -0.25, hw: 0.83, yb: 0.175, yt: 0.835 },
    { z: 0.45, hw: 0.82, yb: 0.175, yt: 0.835 },
    { z: 0.72, hw: 0.83, yb: 0.18, yt: 0.83 },
    { z: 1.20, hw: 0.86, yb: 0.19, yt: 0.76 },
    { z: 1.65, hw: 0.85, yb: 0.20, yt: 0.67 },
    { z: 1.98, hw: 0.80, yb: 0.22, yt: 0.60 },
    { z: 2.16, hw: 0.72, yb: 0.25, yt: 0.54 },
    { z: 2.25, hw: 0.64, yb: 0.275, yt: 0.465 },
  ];
  const shell = addMesh(body, loftGeometry(bodySections, bodyRing), bodyMat);
  shell.name = 'body-shell';

  addBox(body, 1.42, 0.1, 3.95, carbonMat, 0, 0.16, -0.05);
  addBox(body, 1.26, 0.05, 0.13, trimMat, 0, 0.835, 0.66);
  addBox(body, 0.5, 0.018, 0.028, trimMat, -0.12, 0.866, 0.66, 0, 0.08, 0);

  // --- Nose: black lamp housings, lamps, bumper and plate -------------------
  const HOOD_Z0 = 0.70;
  const HOOD_Z1 = 2.06;
  const HOOD_Y0 = 0.86;
  const HOOD_Y1 = 0.60;
  const hoodTilt = Math.atan2(HOOD_Y0 - HOOD_Y1, HOOD_Z1 - HOOD_Z0);
  const hoodY = (z) => HOOD_Y0 + ((z - HOOD_Z0) * (HOOD_Y1 - HOOD_Y0)) / (HOOD_Z1 - HOOD_Z0);

  for (const sx of [-1, 1]) {
    addBox(body, 0.325, 0.022, 0.5, trimMat, sx * 0.52, hoodY(1.9) + 0.024, 1.9, hoodTilt);
    addBox(body, 0.4, 0.105, 0.34, trimMat, sx * 0.52, 0.595, 2.045, 0.17, 0, 0);
    addBox(body, 0.42, 0.03, 0.37, carbonMat, sx * 0.52, 0.552, 2.04, 0.17, 0, 0);
    addBox(body, 0.275, 0.078, 0.035, headlightMat, sx * 0.52, 0.601, 2.216, 0.12, 0, 0);
  }

  addBox(body, 0.56, 0.045, 0.04, trimMat, 0, 0.558, 2.238);
  addBox(body, 1.34, 0.17, 0.075, trimMat, 0, 0.405, 2.225);
  addBox(body, 1.42, 0.065, 0.075, bodyShadeMat, 0, 0.515, 2.225);
  for (const sx of [-1, 1]) {
    addBox(body, 0.32, 0.13, 0.065, carbonMat, sx * 0.42, 0.3, 2.21);
    addBox(body, 0.36, 0.018, 0.07, trimMat, sx * 0.42, 0.345, 2.225);
    addBox(body, 0.16, 0.078, 0.05, amberMat, sx * 0.7, 0.405, 2.21);
    addBox(body, 0.055, 0.078, 0.05, plateMat, sx * 0.6, 0.405, 2.212);
  }
  addBox(body, 0.52, 0.18, 0.035, trimMat, 0, 0.45, 2.257);
  addBox(body, 0.46, 0.15, 0.03, plateMat, 0, 0.45, 2.276);
  addBox(body, 1.58, 0.06, 0.28, carbonMat, 0, 0.215, 2.11);
  addBox(body, 1.44, 0.05, 0.06, trimMat, 0, 0.205, 2.245);

  // --- Greenhouse: lower, tighter two-tone roof and black side glass -------
  const cabinSections = [
    { z: 0.62, hw: 0.79, yb: 0.82, yt: 0.845 },
    { z: 0.48, hw: 0.77, yb: 0.83, yt: 0.9 },
    { z: 0.1, hw: 0.66, yb: 0.83, yt: 1.29 },
    { z: -0.24, hw: 0.67, yb: 0.83, yt: 1.33 },
    { z: -0.64, hw: 0.67, yb: 0.83, yt: 1.33 },
    { z: -1.02, hw: 0.67, yb: 0.83, yt: 1.25 },
    { z: -1.38, hw: 0.72, yb: 0.83, yt: 1.05 },
    { z: -1.64, hw: 0.78, yb: 0.83, yt: 0.895 },
  ];
  const cabin = addMesh(body, loftGeometry(cabinSections, cabinRing), glassMat);
  cabin.name = 'cabin-glass';
  cabin.renderOrder = 3;

  const roofSections = [
    { z: 0.1, hw: 0.63, yb: 1.275, yt: 1.315 },
    { z: -0.2, hw: 0.70, yb: 1.3, yt: 1.35 },
    { z: -0.62, hw: 0.70, yb: 1.3, yt: 1.35 },
    { z: -0.98, hw: 0.64, yb: 1.26, yt: 1.315 },
  ];
  addMesh(body, loftGeometry(roofSections, roofRing), roofMat);

  for (const sx of [-1, 1]) {
    addBeam(body, new THREE.Vector3(sx * 0.765, 0.84, 0.615), new THREE.Vector3(sx * 0.60, 1.31, 0.10), 0.072, 0.08, roofMat);
    addBeam(body, new THREE.Vector3(sx * 0.625, 1.30, 0.09), new THREE.Vector3(sx * 0.655, 1.34, -0.95), 0.05, 0.045, trimMat);
    addSideWindow(
      body, sx,
      [
        [0.60, 0.84],
        [0.15, 1.275],
        [-0.2, 1.325],
        [-0.88, 1.305],
        [-1.35, 1.035],
        [-1.62, 0.875],
        [-1.62, 0.845],
      ],
      0.795, 0.605, 0.845, 1.325, sideWindowMat,
    );
    addBox(body, 0.035, 0.045, 2.12, trimMat, sx * 0.795, 0.835, -0.48);
  }

  // --- Interior visible through the glass -----------------------------------
  addBox(body, 1.16, 0.11, 0.34, interiorMat, 0, 0.885, 0.39);
  addBox(body, 0.18, 0.17, 0.72, carbonMidMat, 0, 0.9, -0.1);
  addBox(body, 1.08, 0.08, 0.18, interiorMat, 0, 0.86, -1.5);
  for (const sx of [0.27, -0.27]) {
    addBox(body, 0.36, 0.1, 0.44, seatDarkMat, sx, 0.875, -0.16);
    addBox(body, 0.37, 0.43, 0.125, seatMat, sx, 1.0, -0.44, -0.13);
    addBox(body, 0.22, 0.155, 0.11, seatMat, sx, 1.25, -0.5, -0.13);
    addBox(body, 0.05, 0.39, 0.06, seatDarkMat, sx * 1.12, 0.99, -0.44, -0.13);
  }
  const wheelRim = addMesh(body, new THREE.TorusGeometry(0.125, 0.026, 4, 10), steeringMat, 0.27, 0.985, 0.225);
  wheelRim.rotation.x = -0.5;
  addBox(body, 0.04, 0.04, 0.28, steeringMat, 0.27, 0.93, 0.34, 0.65);
  addBox(body, 0.12, 0.035, 0.04, steeringMat, 0.27, 0.985, 0.225, -0.5);

  // --- Flanks: black beltline stripe, sills, arches, handles and markers ----
  for (const sx of [-1, 1]) {
    addBox(body, 0.022, 0.045, 2.22, trimMat, sx * 0.85, 0.535, -0.42);
    addBox(body, 0.028, 0.04, 1.7, trimMat, sx * 0.842, 0.225, -0.02);
    addBox(body, 0.03, 0.042, 0.14, trimMat, sx * 0.843, 0.7, -0.44);
    addBox(body, 0.03, 0.06, 0.15, amberSideMat, sx * 0.852, 0.56, 0.64);
    addSideArch(body, sx, 1.2, 0.365, 0.408, trimMat);
    addSideArch(body, sx, -1.2, 0.365, 0.455, trimMat);
    addBox(body, 0.09, 0.035, 0.065, trimMat, sx * 0.83, 0.875, 0.48);
    addBox(body, 0.17, 0.095, 0.095, trimMat, sx * 0.94, 0.905, 0.45, 0, sx * -0.24, 0);
  }

  // --- Rear: body-color spoiler, dark hatch trim, lamps, bumper, exhaust ---
  addBox(body, 1.12, 0.04, 0.09, trimMat, 0, 0.915, -1.66);
  for (const sx of [-1, 1]) {
    addBox(body, 0.08, 0.12, 0.13, carbonMat, sx * 0.53, 0.925, -1.94);
  }
  const spoiler = addBox(body, 1.58, 0.06, 0.28, bodyMat, 0, 1.0, -1.98, 0.07);
  spoiler.name = 'rear-spoiler';
  addBox(body, 1.52, 0.035, 0.03, carbonMat, 0, 0.972, -2.105, 0.07);

  addBox(body, 1.3, 0.16, 0.055, trimMat, 0, 0.66, -2.105);
  for (const sx of [-1, 1]) {
    addBox(body, 0.36, 0.075, 0.04, tailMat, sx * 0.43, 0.675, -2.14);
    addBox(body, 0.11, 0.05, 0.04, amberSideMat, sx * 0.18, 0.67, -2.14);
  }
  addBox(body, 1.4, 0.14, 0.1, bodyShadeMat, 0, 0.36, -2.12);
  addBox(body, 1.34, 0.045, 0.085, trimMat, 0, 0.27, -2.125);
  addBox(body, 0.42, 0.14, 0.03, plateMat, 0, 0.49, -2.148);
  const exhaust = addMesh(body, new THREE.CylinderGeometry(0.06, 0.068, 0.22, 10, 1), mat(PALETTE.exhaust));
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.4, 0.305, -2.16);
  const exhaustCore = addMesh(body, new THREE.CylinderGeometry(0.043, 0.043, 0.225, 10, 1), carbonMat);
  exhaustCore.rotation.x = Math.PI / 2;
  exhaustCore.position.set(0.4, 0.305, -2.165);

  mergeBodyMeshes(body);

  // --- Garage liveries (accent-colored, added after merging) ----------------
  const liveryGroups = {
    stripes: makeLiveryGroup(body, 'stripes'),
    side: makeLiveryGroup(body, 'side'),
    twotone: makeLiveryGroup(body, 'twotone'),
  };
  for (const sx of [-1, 1]) {
    // Twin racing stripes down the hood.
    addBox(liveryGroups.stripes, 0.15, 0.024, 1.24, accentMat, sx * 0.17, hoodY(1.42) + 0.036, 1.42, hoodTilt);
    // ...and across the roof.
    addBox(liveryGroups.stripes, 0.15, 0.022, 1.02, accentMat, sx * 0.17, 1.365, -0.42);
    // Side stripe blade between the wheel arches.
    addBox(liveryGroups.side, 0.03, 0.12, 1.38, accentMat, sx * 0.858, 0.41, 0.0);
    addBox(liveryGroups.side, 0.03, 0.045, 0.5, accentMat, sx * 0.852, 0.61, 1.62);
  }
  // Two-tone accent roof skin + mirror caps.
  const roofAccent = loftGeometry(
    roofSections.map((s) => ({ ...s, hw: s.hw + 0.022, yb: s.yb + 0.012, yt: s.yt + 0.016 })),
    roofRing,
  );
  addMesh(liveryGroups.twotone, roofAccent, accentMat);
  for (const sx of [-1, 1]) {
    addBox(liveryGroups.twotone, 0.16, 0.09, 0.09, accentMat, sx * 0.945, 0.91, 0.45, 0, sx * -0.24, 0);
  }

  const wheels = buildWheelSet(chassis, (side) => makeDishWheel(side, {
    tire: PALETTE.tire,
    carbon: PALETTE.carbon,
    rim: PALETTE.rim,
    rimInner: PALETTE.rimInner,
    rimCenter: PALETTE.rimCenter,
  }));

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
