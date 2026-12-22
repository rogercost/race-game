import * as THREE from 'three';
import { shadeHex } from '../garage.js';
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
  makeAccent,
  createCarFrame,
  makeLiveryGroup,
  finalizeCar,
} from '../carKit.js';

// Crimson Proto — low-poly hypercar concept: a clean painted version of the
// low cab-forward wedge shape (no neon wireframe). Glossy body paint, tinted
// canopy, slim lamps, side intakes, diffuser and alloy wheels.

const PALETTE = {
  carbon: '#151b21',
  carbonMid: '#1e262e',
  trim: '#141a20',
  glass: '#1b2830',
  sideGlass: '#0b1014',
  roof: '#171d23',
  headlight: '#eef4f2',
  headlightGlow: '#d2dcd9',
  amber: '#d9862f',
  tail: '#b5372c',
  tailGlow: '#7c2017',
  plate: '#eef1ee',
  steel: '#aab2b7',
  tire: '#101418',
  rim: '#9fa8b0',
  barrel: '#1e252c',
  spoke: '#c3cad0',
  hub: '#5d666e',
  exhaust: '#8d959b',
};

function makeHyperPaint(hex) {
  const mk = (color, extra = {}) => new THREE.MeshPhongMaterial({
    color,
    specular: '#93b5c8',
    shininess: 55,
    flatShading: true,
    ...extra,
  });
  const body = mk(hex, { side: THREE.DoubleSide });
  const shade = mk(shadeHex(hex, -0.1), { side: THREE.DoubleSide });
  const light = mk(shadeHex(hex, 0.1));
  const setColor = (next) => {
    body.color.set(next);
    shade.color.set(shadeHex(next, -0.1));
    light.color.set(shadeHex(next, 0.1));
  };
  return { body, shade, light, setColor };
}

export function buildHyper({ look, ghost = false }) {
  const { root, chassis, body } = createCarFrame('hyper', ghost);
  const paint = makeHyperPaint(look?.color || '#a32a36');
  const accentMat = makeAccent(look?.accent || '#e8edf0');

  const bodyMat = paint.body;
  const shadeMat = paint.shade;
  const carbonMat = mat(PALETTE.carbon, { side: THREE.DoubleSide });
  const carbonMidMat = mat(PALETTE.carbonMid);
  const trimMat = mat(PALETTE.trim);
  const roofMat = mat(PALETTE.roof, { side: THREE.DoubleSide });
  const steelMat = mat(PALETTE.steel);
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
    emissiveIntensity: 0.5,
    flatShading: true,
  });
  const tailMat = new THREE.MeshLambertMaterial({
    color: PALETTE.tail,
    emissive: PALETTE.tailGlow,
    emissiveIntensity: 0.4,
    flatShading: true,
  });
  const amberMat = new THREE.MeshLambertMaterial({
    color: PALETTE.amber,
    emissive: '#8a4c12',
    emissiveIntensity: 0.25,
    flatShading: true,
  });

  // --- Low cab-forward body shell (kept narrow enough for wheels to clear) ---
  const bodySections = [
    { z: -2.12, hw: 0.8, yb: 0.3, yt: 0.76 },
    { z: -1.92, hw: 0.87, yb: 0.23, yt: 0.86 },
    { z: -1.22, hw: 0.89, yb: 0.2, yt: 0.86 },
    { z: -0.45, hw: 0.84, yb: 0.19, yt: 0.78 },
    { z: 0.4, hw: 0.84, yb: 0.19, yt: 0.76 },
    { z: 1.12, hw: 0.89, yb: 0.2, yt: 0.77 },
    { z: 1.76, hw: 0.84, yb: 0.22, yt: 0.67 },
    { z: 2.08, hw: 0.73, yb: 0.25, yt: 0.55 },
    { z: 2.26, hw: 0.58, yb: 0.28, yt: 0.43 },
  ];
  addMesh(body, loftGeometry(bodySections, bodyRing), bodyMat);
  addBox(body, 1.36, 0.1, 3.96, carbonMat, 0, 0.2, -0.02);

  // Hood surface helper: height + slope along the front deck.
  const hoodPts = [
    [0.4, 0.76],
    [1.12, 0.77],
    [1.76, 0.67],
    [2.08, 0.55],
    [2.26, 0.43],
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

  // --- Canopy: tinted glasshouse with dark roof and side windows ------------
  const cabinSections = [
    { z: 0.8, hw: 0.74, yb: 0.75, yt: 0.79 },
    { z: 0.48, hw: 0.71, yb: 0.75, yt: 0.94 },
    { z: -0.06, hw: 0.63, yb: 0.75, yt: 1.16 },
    { z: -0.7, hw: 0.63, yb: 0.75, yt: 1.18 },
    { z: -1.2, hw: 0.69, yb: 0.75, yt: 1.02 },
    { z: -1.68, hw: 0.78, yb: 0.75, yt: 0.83 },
  ];
  const cabin = addMesh(
    body,
    loftGeometry(cabinSections, (s) => cabinRing({ ...s, shoulder: 0.84, top: 0.72 })),
    glassMat,
  );
  cabin.name = 'cabin-glass';
  cabin.renderOrder = 3;

  const roofSections = [
    { z: 0.04, hw: 0.56, yb: 1.11, yt: 1.15 },
    { z: -0.22, hw: 0.63, yb: 1.15, yt: 1.195 },
    { z: -0.64, hw: 0.63, yb: 1.15, yt: 1.21 },
    { z: -0.95, hw: 0.56, yb: 1.09, yt: 1.14 },
  ];
  addMesh(body, loftGeometry(roofSections, roofRing), roofMat);

  for (const sx of [-1, 1]) {
    addBeam(body, new THREE.Vector3(sx * 0.78, 0.79, 0.77), new THREE.Vector3(sx * 0.57, 1.16, 0.03), 0.06, 0.07, roofMat);
    addBeam(body, new THREE.Vector3(sx * 0.58, 1.17, 0.0), new THREE.Vector3(sx * 0.6, 1.19, -0.92), 0.04, 0.04, roofMat);
    addSideWindow(
      body, sx,
      [
        [0.74, 0.78],
        [0.2, 1.12],
        [-0.2, 1.18],
        [-0.86, 1.16],
        [-1.32, 0.97],
        [-1.62, 0.82],
        [-1.62, 0.79],
      ],
      0.79, 0.6, 0.79, 1.18, sideWindowMat,
    );
    addBox(body, 0.03, 0.04, 2.24, trimMat, sx * 0.805, 0.8, -0.44);
    // Normal door mirror on a short stalk.
    addBox(body, 0.1, 0.03, 0.05, carbonMat, sx * 0.86, 0.87, 0.44);
    addBox(body, 0.15, 0.07, 0.085, carbonMat, sx * 0.95, 0.91, 0.4, 0, sx * -0.22, 0);
  }
  // Dark cabin interior visible through the glass.
  addBox(body, 1.12, 0.05, 1.48, trimMat, 0, 0.785, -0.36);
  addBox(body, 1.06, 0.1, 0.26, carbonMidMat, 0, 0.86, 0.42);
  for (const sx of [-0.25, 0.25]) {
    addBox(body, 0.32, 0.34, 0.11, carbonMidMat, sx, 0.96, -0.42, -0.14);
    addBox(body, 0.19, 0.13, 0.09, carbonMidMat, sx, 1.14, -0.49, -0.14);
  }

  // --- Front: flush headlamps, intake, splitter ------------------------------
  for (const sx of [-1, 1]) {
    const hp = hoodAt(1.94);
    addBox(body, 0.24, 0.05, 0.34, trimMat, sx * 0.52, hp.y + 0.022, 1.94, hp.slope);
    addBox(body, 0.17, 0.02, 0.24, headlightMat, sx * 0.52, hp.y + 0.052, 1.94, hp.slope);
    // Side intake in the front bumper.
    addBox(body, 0.24, 0.1, 0.06, carbonMat, sx * 0.47, 0.32, 2.165, 0.1, sx * -0.22, 0);
    addBox(body, 0.08, 0.05, 0.035, amberMat, sx * 0.64, 0.42, 2.02);
  }
  addBox(body, 0.86, 0.13, 0.06, carbonMat, 0, 0.37, 2.245, 0.42);
  addBox(body, 1.24, 0.12, 0.1, shadeMat, 0, 0.31, 2.14);
  addBox(body, 1.5, 0.05, 0.26, carbonMat, 0, 0.205, 2.06);
  addBox(body, 1.36, 0.035, 0.06, trimMat, 0, 0.185, 2.22);
  addBox(body, 0.3, 0.075, 0.03, plateMat, 0, 0.29, 2.265);

  // --- Flanks: flush skirts, intakes, arches ---------------------------------
  for (const sx of [-1, 1]) {
    addBox(body, 0.04, 0.06, 1.84, carbonMat, sx * 0.832, 0.215, -0.02);
    addBox(body, 0.035, 0.2, 0.46, carbonMat, sx * 0.852, 0.54, -0.62);
    addBox(body, 0.03, 0.035, 0.13, carbonMat, sx * 0.848, 0.58, -0.3);
    addSideArch(body, sx, 1.2, 0.365, 0.45, carbonMat, 0.9);
    addSideArch(body, sx, -1.2, 0.365, 0.462, carbonMat, 0.9);
  }

  // --- Rear: light bar, diffuser, exhausts -----------------------------------
  addBox(body, 1.22, 0.13, 0.055, trimMat, 0, 0.66, -2.12);
  for (const sx of [-1, 1]) {
    addBox(body, 0.42, 0.06, 0.04, tailMat, sx * 0.4, 0.675, -2.152);
    addBox(body, 0.09, 0.05, 0.04, amberMat, sx * 0.14, 0.665, -2.152);
  }
  addBox(body, 1.4, 0.12, 0.1, shadeMat, 0, 0.38, -2.06);
  addBox(body, 1.34, 0.12, 0.16, carbonMat, 0, 0.255, -2.03);
  for (let i = -2; i <= 2; i++) {
    addBox(body, 0.035, 0.15, 0.26, trimMat, i * 0.25, 0.235, -2.08);
  }
  addBox(body, 0.18, 0.11, 0.035, trimMat, 0, 0.49, -2.16);
  addBox(body, 0.14, 0.08, 0.03, plateMat, 0, 0.49, -2.175);
  for (const x of [-0.3, 0.3]) {
    addMesh(body, new THREE.CylinderGeometry(0.045, 0.05, 0.2, 10, 1), mat(PALETTE.exhaust), x, 0.31, -2.14).rotation.x = Math.PI / 2;
    addMesh(body, new THREE.CylinderGeometry(0.03, 0.03, 0.205, 8, 1), carbonMat, x, 0.31, -2.15).rotation.x = Math.PI / 2;
  }

  mergeBodyMeshes(body);

  // --- Garage liveries -------------------------------------------------------
  const liveryGroups = {
    stripes: makeLiveryGroup(body, 'stripes'),
    side: makeLiveryGroup(body, 'side'),
    twotone: makeLiveryGroup(body, 'twotone'),
  };
  for (const sx of [-1, 1]) {
    // Twin accent stripes following the three hood slopes + roof.
    const hA = hoodAt(0.82);
    addBox(liveryGroups.stripes, 0.13, 0.025, 0.6, accentMat, sx * 0.15, hA.y + 0.018, 0.82, hA.slope);
    const hB = hoodAt(1.44);
    addBox(liveryGroups.stripes, 0.13, 0.025, 0.62, accentMat, sx * 0.15, hB.y + 0.018, 1.44, hB.slope);
    const hC = hoodAt(1.92);
    addBox(liveryGroups.stripes, 0.13, 0.025, 0.3, accentMat, sx * 0.15, hC.y + 0.02, 1.92, hC.slope);
    addBox(liveryGroups.stripes, 0.13, 0.024, 0.78, accentMat, sx * 0.15, 1.222, -0.44);
    // Flush accent side blade.
    addBox(liveryGroups.side, 0.025, 0.1, 1.4, accentMat, sx * 0.851, 0.47, -0.05);
  }
  const roofAccent = loftGeometry(
    roofSections.map((s) => ({ ...s, hw: s.hw + 0.02, yb: s.yb + 0.012, yt: s.yt + 0.016 })),
    roofRing,
  );
  addMesh(liveryGroups.twotone, roofAccent, accentMat);
  for (const sx of [-1, 1]) {
    addBox(liveryGroups.twotone, 0.145, 0.065, 0.08, accentMat, sx * 0.955, 0.915, 0.4, 0, sx * -0.22, 0);
  }

  const wheels = buildWheelSet(chassis, (side) => makeSpokeWheel(side, {
    tire: PALETTE.tire,
    rim: PALETTE.rim,
    barrel: PALETTE.barrel,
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
