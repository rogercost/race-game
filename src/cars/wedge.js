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

// Apex 80 — boxy low-poly '80s wedge hatchback: flat angular nose with a black
// grille slot and round lamps, teal-tinted glasshouse with thick pillars, louvered
// hatch and boxy wheel arches, black aero wheels with gray discs.

const PALETTE = {
  glass: '#49b4c8',
  glassDeep: '#2b7f92',
  trim: '#20262b',
  carbon: '#161b1f',
  rubber: '#121519',
  plate: '#eef1ee',
  headlight: '#f4f7ee',
  headlightGlow: '#d7e6cf',
  amber: '#e0952f',
  tail: '#b53a2d',
  tailGlow: '#7c2017',
  steel: '#8d959b',
  exhaust: '#7e868c',
};

export function buildWedge({ look, ghost = false }) {
  const { root, chassis, body } = createCarFrame('wedge', ghost);
  const paint = makePaint(look?.color || '#8d9499');
  const accentMat = makeAccent(look?.accent || '#4c545a', { emissive: true });

  const bodyMat = paint.body;
  const shadeMat = paint.shade;
  const glassMat = new THREE.MeshLambertMaterial({
    color: PALETTE.glass,
    emissive: PALETTE.glassDeep,
    emissiveIntensity: 0.28,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const trimMat = mat(PALETTE.trim);
  const carbonMat = mat(PALETTE.carbon, { side: THREE.DoubleSide });
  const rubberMat = mat(PALETTE.rubber);
  const plateMat = mat(PALETTE.plate);
  const amberMat = new THREE.MeshLambertMaterial({
    color: PALETTE.amber,
    emissive: '#8a4c12',
    emissiveIntensity: 0.3,
    flatShading: true,
  });
  const headlightMat = new THREE.MeshLambertMaterial({
    color: PALETTE.headlight,
    emissive: PALETTE.headlightGlow,
    emissiveIntensity: 0.6,
    flatShading: true,
  });
  const tailMat = new THREE.MeshLambertMaterial({
    color: PALETTE.tail,
    emissive: PALETTE.tailGlow,
    emissiveIntensity: 0.4,
    flatShading: true,
  });

  // --- Body shell: flat hood, upright nose, high hatch deck -----------------
  const bodySections = [
    { z: -2.08, hw: 0.72, yb: 0.36, yt: 0.84 },
    { z: -1.94, hw: 0.84, yb: 0.27, yt: 0.9 },
    { z: -1.36, hw: 0.88, yb: 0.23, yt: 0.9 },
    { z: -0.55, hw: 0.87, yb: 0.22, yt: 0.86 },
    { z: 0.25, hw: 0.87, yb: 0.22, yt: 0.84 },
    { z: 0.86, hw: 0.88, yb: 0.23, yt: 0.81 },
    { z: 1.55, hw: 0.88, yb: 0.24, yt: 0.73 },
    { z: 2.02, hw: 0.82, yb: 0.27, yt: 0.65 },
    { z: 2.22, hw: 0.71, yb: 0.31, yt: 0.55 },
    { z: 2.26, hw: 0.64, yb: 0.34, yt: 0.49 },
  ];
  addMesh(body, loftGeometry(bodySections, bodyRing), bodyMat);
  addBox(body, 1.44, 0.1, 3.9, carbonMat, 0, 0.19, -0.04);

  const HOOD_Z0 = 0.86;
  const HOOD_Z1 = 2.02;
  const HOOD_Y0 = 0.81;
  const HOOD_Y1 = 0.65;
  const hoodTilt = Math.atan2(HOOD_Y0 - HOOD_Y1, HOOD_Z1 - HOOD_Z0);
  const hoodY = (z) => HOOD_Y0 + ((z - HOOD_Z0) * (HOOD_Y1 - HOOD_Y0)) / (HOOD_Z1 - HOOD_Z0);

  // --- Greenhouse: teal-tinted glasshouse, body-color roof cap and pillars --
  const cabinSections = [
    { z: 0.88, hw: 0.81, yb: 0.79, yt: 0.82 },
    { z: 0.68, hw: 0.81, yb: 0.79, yt: 0.95 },
    { z: 0.31, hw: 0.71, yb: 0.79, yt: 1.34 },
    { z: -0.92, hw: 0.72, yb: 0.79, yt: 1.35 },
    { z: -1.42, hw: 0.78, yb: 0.79, yt: 1.12 },
    { z: -1.82, hw: 0.82, yb: 0.79, yt: 0.88 },
  ];
  const cabin = addMesh(
    body,
    loftGeometry(cabinSections, (s) => cabinRing({ ...s, shoulder: 0.9, top: 0.8 })),
    glassMat,
  );
  cabin.name = 'cabin-glass';
  cabin.renderOrder = 2;

  const roofSections = [
    { z: 0.33, hw: 0.72, yb: 1.31, yt: 1.36 },
    { z: 0.04, hw: 0.79, yb: 1.33, yt: 1.4 },
    { z: -0.72, hw: 0.79, yb: 1.33, yt: 1.4 },
    { z: -0.97, hw: 0.73, yb: 1.31, yt: 1.365 },
  ];
  addMesh(body, loftGeometry(roofSections, roofRing), bodyMat);

  for (const sx of [-1, 1]) {
    // A, B and C pillars in body color framing the big teal windows.
    addBeam(body, new THREE.Vector3(sx * 0.81, 0.82, 0.86), new THREE.Vector3(sx * 0.6, 1.35, 0.32), 0.085, 0.095, bodyMat);
    addBeam(body, new THREE.Vector3(sx * 0.81, 0.82, -0.2), new THREE.Vector3(sx * 0.63, 1.38, -0.2), 0.075, 0.08, bodyMat);
    addBeam(body, new THREE.Vector3(sx * 0.66, 1.37, -0.93), new THREE.Vector3(sx * 0.81, 0.85, -1.78), 0.11, 0.095, bodyMat);
    // Black beltline window trim + door handle.
    addBox(body, 0.03, 0.05, 2.42, trimMat, sx * 0.83, 0.805, -0.42);
    addBox(body, 0.035, 0.04, 0.15, trimMat, sx * 0.875, 0.68, -0.5);
    // Hatch side louver trim.
    addBox(body, 0.03, 0.035, 0.52, trimMat, sx * 0.81, 0.86, -1.6, 0.42, 0, 0);
  }
  // Rear hatch lip spoiler + dark window trim under it.
  addBox(body, 1.6, 0.075, 0.24, bodyMat, 0, 0.92, -1.86, 0.1);
  addBox(body, 1.52, 0.035, 0.06, carbonMat, 0, 0.885, -1.985, 0.1);

  // --- Nose: black grille slot, round lamps, bumper and lower intake --------
  addBox(body, 1.08, 0.13, 0.06, trimMat, 0, 0.5, 2.245);
  addBox(body, 0.9, 0.035, 0.065, carbonMat, 0, 0.5, 2.252);
  for (const sx of [-1, 1]) {
    // Dark lamp bezel + round pale lens.
    addMesh(body, new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12, 1), trimMat, sx * 0.53, 0.515, 2.24).rotation.x = Math.PI / 2;
    addMesh(body, new THREE.CylinderGeometry(0.078, 0.078, 0.08, 12, 1), headlightMat, sx * 0.53, 0.515, 2.255).rotation.x = Math.PI / 2;
    addBox(body, 0.13, 0.06, 0.05, amberMat, sx * 0.72, 0.43, 2.2);
  }
  // Body-color front bumper with black lower intake and splitter lip.
  addBox(body, 1.46, 0.16, 0.12, bodyMat, 0, 0.33, 2.21);
  addBox(body, 1.16, 0.11, 0.07, carbonMat, 0, 0.29, 2.25);
  addBox(body, 1.5, 0.055, 0.26, carbonMat, 0, 0.215, 2.08);
  addBox(body, 0.4, 0.11, 0.03, trimMat, 0, 0.33, 2.275);
  addBox(body, 0.35, 0.085, 0.03, plateMat, 0, 0.33, 2.288);
  // Hood crease strips.
  addBox(body, 0.03, 0.02, 1.12, shadeMat, 0.4, hoodY(1.44) + 0.02, 1.44, hoodTilt);
  addBox(body, 0.03, 0.02, 1.12, shadeMat, -0.4, hoodY(1.44) + 0.02, 1.44, hoodTilt);

  // --- Flanks: boxy black arches, sills, mirrors ----------------------------
  for (const sx of [-1, 1]) {
    addSideArch(body, sx, 1.2, 0.365, 0.432, trimMat, 0.895);
    addSideArch(body, sx, -1.2, 0.365, 0.445, trimMat, 0.895);
    addBox(body, 0.035, 0.06, 1.54, trimMat, sx * 0.856, 0.265, -0.02);
    // Door mirror stalk + housing (housing overlaid by accent on two-tone).
    addBox(body, 0.1, 0.035, 0.06, trimMat, sx * 0.84, 0.86, 0.42);
    addBox(body, 0.18, 0.09, 0.09, bodyMat, sx * 0.95, 0.89, 0.4, 0, sx * -0.2, 0);
  }

  // --- Rear: lamp panel, plate, dark bumper, exhaust -------------------------
  addBox(body, 1.32, 0.17, 0.06, trimMat, 0, 0.65, -2.105);
  for (const sx of [-1, 1]) {
    addBox(body, 0.42, 0.105, 0.045, tailMat, sx * 0.42, 0.67, -2.14);
    addBox(body, 0.1, 0.07, 0.045, amberMat, sx * 0.17, 0.66, -2.14);
  }
  addBox(body, 1.44, 0.14, 0.1, shadeMat, 0, 0.36, -2.11);
  addBox(body, 1.42, 0.06, 0.09, trimMat, 0, 0.265, -2.12);
  addBox(body, 0.42, 0.14, 0.03, plateMat, 0, 0.47, -2.15);
  addMesh(body, new THREE.CylinderGeometry(0.055, 0.062, 0.2, 9, 1), mat(PALETTE.exhaust), -0.42, 0.3, -2.17).rotation.x = Math.PI / 2;

  mergeBodyMeshes(body);

  // --- Garage liveries -------------------------------------------------------
  const liveryGroups = {
    stripes: makeLiveryGroup(body, 'stripes'),
    side: makeLiveryGroup(body, 'side'),
    twotone: makeLiveryGroup(body, 'twotone'),
  };
  for (const sx of [-1, 1]) {
    // Twin hood stripes (the Apex 80 signature).
    addBox(liveryGroups.stripes, 0.15, 0.025, 1.14, accentMat, sx * 0.17, hoodY(1.44) + 0.034, 1.44, hoodTilt);
    // Continue across the roof.
    addBox(liveryGroups.stripes, 0.15, 0.024, 1.24, accentMat, sx * 0.17, 1.415, -0.42);
    // Side stripe blade flush between the arches.
    addBox(liveryGroups.side, 0.025, 0.13, 1.26, accentMat, sx * 0.879, 0.47, -0.02);
  }
  const roofAccent = loftGeometry(
    roofSections.map((s) => ({ ...s, hw: s.hw + 0.022, yb: s.yb + 0.014, yt: s.yt + 0.018 })),
    roofRing,
  );
  addMesh(liveryGroups.twotone, roofAccent, accentMat);
  for (const sx of [-1, 1]) {
    addBox(liveryGroups.twotone, 0.175, 0.085, 0.085, accentMat, sx * 0.95, 0.89, 0.4, 0, sx * -0.2, 0);
  }

  const wheels = buildWheelSet(chassis, (side) => makeDishWheel(side, {
    tire: PALETTE.rubber,
    carbon: '#1b2025',
    rim: '#838b91',
    rimInner: '#687076',
    rimCenter: '#4e555b',
  }, 0.36, 0.27), 0.86);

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
