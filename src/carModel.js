import * as THREE from 'three';

// Low-poly retro wedge coupe modelled after the second reference image:
// pale mint-white two-door with a black roof and pillars, rectangular lamps in
// black housings, blank white front plate, black bumper openings and beltline
// trim, amber corner markers, a modest body-colour rear spoiler and black
// tyres with pale grey dish wheels. Forward is local +Z, up is +Y, the driver's
// left is local +X.

const PALETTE = {
  body: '#d8ebe7',
  bodyShade: '#b8d0cc',
  bodyLight: '#e9f6f2',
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

// ---------------------------------------------------------------------------
// Materials & geometry helpers
// ---------------------------------------------------------------------------

const MAT_CACHE = new Map();
function mat(color, extra = {}) {
  // Reuse equivalent flat-shaded materials so opaque bodywork can be merged.
  const key = color + '|' + Object.keys(extra).sort().map((k) => `${k}:${String(extra[k])}`).join(',');
  if (!MAT_CACHE.has(key)) {
    MAT_CACHE.set(key, new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra }));
  }
  return MAT_CACHE.get(key);
}

function addBox(parent, sx, sy, sz, material, x, y, z, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

function addMesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function addBeam(parent, a, b, width, thick, material) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, thick, len), material);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
  parent.add(mesh);
  return mesh;
}

// Faceted cross-sections: bottom edge, lower flank, shoulder, upper flank, top.
function bodyRing({ z, hw, yb, yt }) {
  const h = yt - yb;
  return [
    new THREE.Vector3(-hw * 0.66, yb, z),
    new THREE.Vector3(-hw * 0.97, yb + h * 0.10, z),
    new THREE.Vector3(-hw, yb + h * 0.50, z),
    new THREE.Vector3(-hw * 0.91, yb + h * 0.86, z),
    new THREE.Vector3(-hw * 0.70, yt, z),
    new THREE.Vector3(hw * 0.70, yt, z),
    new THREE.Vector3(hw * 0.91, yb + h * 0.86, z),
    new THREE.Vector3(hw, yb + h * 0.50, z),
    new THREE.Vector3(hw * 0.97, yb + h * 0.10, z),
    new THREE.Vector3(hw * 0.66, yb, z),
  ];
}

function cabinRing({ z, hw, yb, yt }) {
  const h = yt - yb;
  return [
    new THREE.Vector3(-hw * 0.82, yb, z),
    new THREE.Vector3(-hw, yb + h * 0.18, z),
    new THREE.Vector3(-hw * 0.88, yb + h * 0.82, z),
    new THREE.Vector3(-hw * 0.66, yt, z),
    new THREE.Vector3(hw * 0.66, yt, z),
    new THREE.Vector3(hw * 0.88, yb + h * 0.82, z),
    new THREE.Vector3(hw, yb + h * 0.18, z),
    new THREE.Vector3(hw * 0.82, yb, z),
  ];
}

function roofRing({ z, hw, yb, yt }) {
  const h = yt - yb;
  return [
    new THREE.Vector3(-hw * 0.86, yb, z),
    new THREE.Vector3(-hw, yb + h * 0.24, z),
    new THREE.Vector3(-hw * 0.93, yb + h * 0.84, z),
    new THREE.Vector3(-hw * 0.84, yt, z),
    new THREE.Vector3(hw * 0.84, yt, z),
    new THREE.Vector3(hw * 0.93, yb + h * 0.84, z),
    new THREE.Vector3(hw, yb + h * 0.24, z),
    new THREE.Vector3(hw * 0.86, yb, z),
  ];
}

function loftGeometry(sections, ringFn) {
  const positions = [];
  const tri = (a, b, c) => positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const rings = sections.map(ringFn);
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i];
    const r1 = rings[i + 1];
    const n = r0.length;
    for (let j = 0; j < n; j++) {
      const a = r0[j];
      const b = r0[(j + 1) % n];
      const c = r1[(j + 1) % n];
      const d = r1[j];
      tri(a, b, c);
      tri(a, c, d);
    }
  }
  const cap = (ring, flip) => {
    const c = new THREE.Vector3();
    for (const p of ring) c.add(p);
    c.multiplyScalar(1 / ring.length);
    for (let j = 0; j < ring.length; j++) {
      const a = ring[j];
      const b = ring[(j + 1) % ring.length];
      if (flip) tri(c, b, a);
      else tri(c, a, b);
    }
  };
  cap(rings[0], true);
  cap(rings[rings.length - 1], false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Opaque black side window / hatch sail panel. `pts` are [z, y] pairs; x is
 * interpolated from the wide beltline to the narrower roof rail so the glass
 * sits flush on the sloped greenhouse (no separate B-pillar, like the reference).
 */
function addSideWindow(parent, sx, pts, xBottom, xTop, yBottom, yTop, material) {
  const verts = pts.map(([z, y]) => {
    const t = Math.min(1, Math.max(0, (y - yBottom) / (yTop - yBottom)));
    const x = xBottom + (xTop - xBottom) * t + 0.004;
    return new THREE.Vector3(sx * x, y, z);
  });
  const positions = [];
  const pushTri = (a, b, c) => positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  // Fan from the front-lower corner across the roof/rear edge: fills the big
  // angular side-window shape cleanly.
  for (let i = 1; i < verts.length - 1; i++) pushTri(verts[0], verts[i], verts[i + 1]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  parent.add(mesh);
  return mesh;
}

/** Angular black wheel-arch lip wrapping the upper half of a wheel. */
function addSideArch(parent, sx, wz, rIn, rOut, material, x = 0.868) {
  const cx = sx * x;
  const cy = 0.36;
  const N = 8;
  const a0 = (-10 * Math.PI) / 180;
  const a1 = (190 * Math.PI) / 180;
  const outer = [];
  const inner = [];
  for (let i = 0; i < N; i++) {
    const a = a0 + ((a1 - a0) * i) / (N - 1);
    outer.push([wz + Math.cos(a) * rOut, cy + Math.sin(a) * rOut]);
    inner.push([wz + Math.cos(a) * rIn, cy + Math.sin(a) * rIn]);
  }
  const positions = [];
  const tri = (a, b, c) => positions.push(cx, a[1], a[0], cx, b[1], b[0], cx, c[1], c[0]);
  for (let i = 0; i < N - 1; i++) {
    tri(outer[i], outer[i + 1], inner[i + 1]);
    tri(outer[i], inner[i + 1], inner[i]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  parent.add(mesh);
  return mesh;
}

/**
 * Merge all opaque, untextured body meshes that share a material into one mesh
 * each. Tinted glass stays separate; this keeps the faceted coupe to a handful
 * of draw calls.
 */
function mergeBodyMeshes(body) {
  const groups = new Map();
  for (const child of [...body.children]) {
    if (!child.isMesh || child.isInstancedMesh) continue;
    const m = child.material;
    if (!m || m.isMeshBasicMaterial || m.transparent || m.map) continue;
    child.updateMatrix();
    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    g.applyMatrix4(child.matrix);
    if (!groups.has(m)) groups.set(m, []);
    groups.get(m).push(g);
    body.remove(child);
  }
  for (const [material, geos] of groups) {
    let total = 0;
    for (const g of geos) total += g.attributes.position.count;
    const positions = new Float32Array(total * 3);
    const normals = new Float32Array(total * 3);
    let offset = 0;
    for (const g of geos) {
      const pos = g.attributes.position;
      const nor = g.attributes.normal;
      positions.set(pos.array, offset * 3);
      if (nor && nor.array.length === pos.array.length) normals.set(nor.array, offset * 3);
      offset += pos.count;
      g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.computeBoundingSphere();
    body.add(new THREE.Mesh(geo, material));
  }
}

// ---------------------------------------------------------------------------
// Wheels: black tyres with pale grey dish covers
// ---------------------------------------------------------------------------

function makeWheel(sideSign) {
  const group = new THREE.Group();
  const tire = addMesh(group, new THREE.CylinderGeometry(0.36, 0.36, 0.26, 16, 1), mat(PALETTE.tire));
  tire.rotation.z = Math.PI / 2;
  const dish = addMesh(group, new THREE.CylinderGeometry(0.25, 0.25, 0.272, 14, 1), mat(PALETTE.rim));
  dish.rotation.z = Math.PI / 2;
  const inner = addMesh(group, new THREE.CylinderGeometry(0.17, 0.17, 0.281, 12, 1), mat(PALETTE.rimInner));
  inner.rotation.z = Math.PI / 2;
  const center = addMesh(group, new THREE.CylinderGeometry(0.06, 0.06, 0.288, 8, 1), mat(PALETTE.rimCenter));
  center.rotation.z = Math.PI / 2;
  // A dark ring behind the dish hints at the wheel barrel from the outside.
  const shadow = addMesh(group, new THREE.CylinderGeometry(0.262, 0.262, 0.255, 14, 1), mat(PALETTE.carbon));
  shadow.rotation.z = Math.PI / 2;
  shadow.position.x = sideSign * 0.004;
  return group;
}

// ---------------------------------------------------------------------------
// Car assembly
// ---------------------------------------------------------------------------

export function createRoadster({ ghost = false } = {}) {
  const root = new THREE.Group();
  root.name = ghost ? 'ghost-roadster' : 'roadster';
  const chassis = new THREE.Group();
  root.add(chassis);
  const body = new THREE.Group();
  body.name = 'body';
  chassis.add(body);

  const bodyMat = mat(PALETTE.body, { side: THREE.DoubleSide });
  const bodyShadeMat = mat(PALETTE.bodyShade, { side: THREE.DoubleSide });
  const bodyLightMat = mat(PALETTE.bodyLight);
  const roofMat = mat(PALETTE.roof, { side: THREE.DoubleSide });
  const carbonMat = mat(PALETTE.carbon, { side: THREE.DoubleSide });
  const carbonMidMat = mat(PALETTE.carbonMid);
  const trimMat = mat(PALETTE.trim);
  const interiorMat = mat(PALETTE.interior);
  const seatMat = mat(PALETTE.seat);
  const seatDarkMat = mat(PALETTE.seatDark);
  const steeringMat = mat(PALETTE.steering);
  const steelMat = mat(PALETTE.steel);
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

  // Dark floor pan so the shell reads solid from below.
  addBox(body, 1.42, 0.1, 3.95, carbonMat, 0, 0.16, -0.05);
  // Cowl panel and wiper.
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
    // Black wedge cover running back along the front fender top.
    addBox(body, 0.325, 0.022, 0.5, trimMat, sx * 0.52, hoodY(1.9) + 0.024, 1.9, hoodTilt);
    // Low black lamp pod blending into the wedge nose.
    addBox(body, 0.4, 0.105, 0.34, trimMat, sx * 0.52, 0.595, 2.045, 0.17, 0, 0);
    addBox(body, 0.42, 0.03, 0.37, carbonMat, sx * 0.52, 0.552, 2.04, 0.17, 0, 0);
    // Rectangular pale lens in the pod's front face.
    addBox(body, 0.275, 0.078, 0.035, headlightMat, sx * 0.52, 0.601, 2.216, 0.12, 0, 0);
  }

  // Narrow black grille slit between the lamps.
  addBox(body, 0.56, 0.045, 0.04, trimMat, 0, 0.558, 2.238);
  // Black front bumper band and lower openings.
  addBox(body, 1.34, 0.17, 0.075, trimMat, 0, 0.405, 2.225);
  addBox(body, 1.42, 0.065, 0.075, bodyShadeMat, 0, 0.515, 2.225);
  for (const sx of [-1, 1]) {
    addBox(body, 0.32, 0.13, 0.065, carbonMat, sx * 0.42, 0.3, 2.21);
    addBox(body, 0.36, 0.018, 0.07, trimMat, sx * 0.42, 0.345, 2.225);
    // Amber front corner indicator.
    addBox(body, 0.16, 0.078, 0.05, amberMat, sx * 0.7, 0.405, 2.21);
    addBox(body, 0.055, 0.078, 0.05, plateMat, sx * 0.6, 0.405, 2.212);
  }
  // Blank white front plate (dark frame behind it).
  addBox(body, 0.52, 0.18, 0.035, trimMat, 0, 0.45, 2.257);
  addBox(body, 0.46, 0.15, 0.03, plateMat, 0, 0.45, 2.276);
  // Black splitter lip.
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

  // Black roof cap (slightly lower and sleeker than before).
  const roofSections = [
    { z: 0.1, hw: 0.63, yb: 1.275, yt: 1.315 },
    { z: -0.2, hw: 0.70, yb: 1.3, yt: 1.35 },
    { z: -0.62, hw: 0.70, yb: 1.3, yt: 1.35 },
    { z: -0.98, hw: 0.64, yb: 1.26, yt: 1.315 },
  ];
  addMesh(body, loftGeometry(roofSections, roofRing), roofMat);

  // Pillars and window frames: black A-pillars plus one large opaque side
  // window / hatch sail shape per side (no B-pillar, like the reference).
  for (const sx of [-1, 1]) {
    addBeam(body, new THREE.Vector3(sx * 0.765, 0.84, 0.615), new THREE.Vector3(sx * 0.60, 1.31, 0.10), 0.072, 0.08, roofMat);
    // Roof drip rail.
    addBeam(body, new THREE.Vector3(sx * 0.625, 1.30, 0.09), new THREE.Vector3(sx * 0.655, 1.34, -0.95), 0.05, 0.045, trimMat);
    // Big angular side glass / black C-pillar sail.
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
    // Beltline / window trim.
    addBox(body, 0.035, 0.045, 2.12, trimMat, sx * 0.795, 0.835, -0.48);
  }

  // --- Interior visible through the glass -----------------------------------
  // Dashboard, centre console, two taupe seats with headrests, steering wheel.
  addBox(body, 1.16, 0.11, 0.34, interiorMat, 0, 0.885, 0.39);
  addBox(body, 0.18, 0.17, 0.72, carbonMidMat, 0, 0.9, -0.1);
  addBox(body, 1.08, 0.08, 0.18, interiorMat, 0, 0.86, -1.5); // rear parcel shelf
  for (const sx of [0.27, -0.27]) {
    // Seat base, backrest and separate headrest.
    addBox(body, 0.36, 0.1, 0.44, seatDarkMat, sx, 0.875, -0.16);
    addBox(body, 0.37, 0.43, 0.125, seatMat, sx, 1.0, -0.44, -0.13);
    addBox(body, 0.22, 0.155, 0.11, seatMat, sx, 1.25, -0.5, -0.13);
    addBox(body, 0.05, 0.39, 0.06, seatDarkMat, sx * 1.12, 0.99, -0.44, -0.13);
  }
  // Steering wheel on the driver's side (+X) and its column.
  const wheelRim = addMesh(body, new THREE.TorusGeometry(0.125, 0.026, 4, 10), steeringMat, 0.27, 0.985, 0.225);
  wheelRim.rotation.x = -0.5;
  addBox(body, 0.04, 0.04, 0.28, steeringMat, 0.27, 0.93, 0.34, 0.65);
  addBox(body, 0.12, 0.035, 0.04, steeringMat, 0.27, 0.985, 0.225, -0.5);

  // --- Flanks: black beltline stripe, sills, arches, handles and markers ----
  for (const sx of [-1, 1]) {
    // Thin black beltline stripe down the body side.
    addBox(body, 0.022, 0.045, 2.22, trimMat, sx * 0.85, 0.535, -0.42);
    // Thin black lower rocker trim.
    addBox(body, 0.028, 0.04, 1.7, trimMat, sx * 0.842, 0.225, -0.02);
    // Door handle.
    addBox(body, 0.03, 0.042, 0.14, trimMat, sx * 0.843, 0.7, -0.44);
    // Amber side marker behind the front wheel.
    addBox(body, 0.03, 0.06, 0.15, amberSideMat, sx * 0.852, 0.56, 0.64);

    // Thick angular black wheel-arch lips around both wheels.
    addSideArch(body, sx, 1.2, 0.365, 0.408, trimMat);
    addSideArch(body, sx, -1.2, 0.365, 0.455, trimMat);

    // Black door mirror.
    addBox(body, 0.09, 0.035, 0.065, trimMat, sx * 0.83, 0.875, 0.48);
    addBox(body, 0.17, 0.095, 0.095, trimMat, sx * 0.94, 0.905, 0.45, 0, sx * -0.24, 0);
  }

  // --- Rear: body-colour spoiler, dark hatch trim, lamps, bumper, exhaust ---
  // Rear hatch glass edge / deck trim.
  addBox(body, 1.12, 0.04, 0.09, trimMat, 0, 0.915, -1.66);
  // Low body-colour rear spoiler on two short black stanchions.
  for (const sx of [-1, 1]) {
    addBox(body, 0.08, 0.12, 0.13, carbonMat, sx * 0.53, 0.925, -1.94);
  }
  const spoiler = addBox(body, 1.58, 0.06, 0.28, bodyMat, 0, 1.0, -1.98, 0.07);
  spoiler.name = 'rear-spoiler';
  addBox(body, 1.52, 0.035, 0.03, carbonMat, 0, 0.972, -2.105, 0.07);

  // Rear lamp panel, lamps and blank plate.
  addBox(body, 1.3, 0.16, 0.055, trimMat, 0, 0.66, -2.105);
  for (const sx of [-1, 1]) {
    addBox(body, 0.36, 0.075, 0.04, tailMat, sx * 0.43, 0.675, -2.14);
    addBox(body, 0.11, 0.05, 0.04, amberSideMat, sx * 0.18, 0.67, -2.14);
  }
  addBox(body, 1.4, 0.14, 0.1, bodyShadeMat, 0, 0.36, -2.12);
  addBox(body, 1.34, 0.045, 0.085, trimMat, 0, 0.27, -2.125);
  addBox(body, 0.42, 0.14, 0.03, plateMat, 0, 0.49, -2.148);
  // Single exhaust tip.
  const exhaust = addMesh(body, new THREE.CylinderGeometry(0.06, 0.068, 0.22, 10, 1), mat(PALETTE.exhaust));
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.4, 0.305, -2.16);
  const exhaustCore = addMesh(body, new THREE.CylinderGeometry(0.043, 0.043, 0.225, 10, 1), carbonMat);
  exhaustCore.rotation.x = Math.PI / 2;
  exhaustCore.position.set(0.4, 0.305, -2.165);


  // Merge opaque body pieces by material before adding the wheels.
  mergeBodyMeshes(body);

  // --- Wheels ---------------------------------------------------------------
  const wheels = [];
  const wheelDefs = [
    { name: 'fl', x: 0.82, z: 1.2, steer: true, side: 1 },
    { name: 'fr', x: -0.82, z: 1.2, steer: true, side: -1 },
    { name: 'rl', x: 0.82, z: -1.2, steer: false, side: 1 },
    { name: 'rr', x: -0.82, z: -1.2, steer: false, side: -1 },
  ];
  for (const def of wheelDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, 0.36, def.z);
    const wheel = makeWheel(def.side);
    pivot.add(wheel);
    chassis.add(pivot);
    wheels.push({ name: def.name, x: def.x, z: def.z, steer: def.steer, pivot, wheel });
  }

  chassis.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    const isGlass = m && m.transparent;
    o.castShadow = !isGlass;
    o.receiveShadow = false;
  });

  if (ghost) {
    const ghostMat = new THREE.MeshBasicMaterial({
      color: '#a9e6ff',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    chassis.traverse((o) => {
      if (o.isMesh) {
        o.material = ghostMat;
        o.castShadow = false;
        o.receiveShadow = false;
        o.renderOrder = 5;
      }
    });
  }

  let meshCount = 0;
  chassis.traverse((o) => { if (o.isMesh) meshCount++; });

  return {
    root,
    chassis,
    body,
    wheels,
    steeringWheels: wheels.filter((w) => w.steer).map((w) => w.pivot),
    meshCount,
  };
}
