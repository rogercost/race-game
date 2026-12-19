// Runway Rush — Airport circuit.
//
// Layout (metres on the XZ plane, x right / z down on the minimap):
//   • Start/finish on the long runway straight (z = +52, eastbound, 265 m).
//   • Fast 52 m-radius sweepers at both ends (east reaches x ≈ 182, west x ≈ -187).
//   • North straight westbound interrupted by an apron chicane:
//     left / right / right / left through 26 m-radius corners dipping to z = +7.
// The infield between the straights holds the terminal apron (west) and the
// hangar apron (east); the north strip has radar, parking and fuel farm, and a
// parallel taxiway/runway strip runs along the south side.

export default {
  id: 'airport',
  name: 'Runway Rush',
  themeLabel: 'Airport · Airfield',
  shortLabel: 'Airport',
  blurb: 'Blast down the runway straight, sweep both ends and thread the apron chicane.',
  seed: 20260412,
  controlPoints: [
    // Main runway straight (start/finish, eastbound)
    [-110, 52], [-86, 52], [-62, 52], [-38, 52], [-14, 52], [10, 52], [34, 52], [58, 52], [82, 52], [106, 52],
    // East sweeper (r = 52, centre 130, 0)
    [143.46, 50.23], [156, 45.03], [166.77, 36.77], [175.03, 26], [180.23, 13.46], [182, 0],
    [180.23, -13.46], [175.03, -26], [166.77, -36.77], [156, -45.03], [143.46, -50.23],
    // North straight westbound
    [113.5, -52],
    // Apron chicane: left, right, right, left (r = 26)
    [88.97, -50.73], [81.72, -47.03], [75.97, -41.28], [72.27, -34.03],
    [69.73, -10.97], [66.03, -3.72], [60.28, 2.03], [53.03, 5.73],
    [35.5, 7],
    [17.97, 5.73], [10.72, 2.03], [4.97, -3.72], [1.27, -10.97],
    [-1.27, -34.03], [-4.97, -41.28], [-10.72, -47.03], [-17.97, -50.73],
    // North straight westbound
    [-44.17, -52], [-62.33, -52], [-80.5, -52], [-98.67, -52], [-116.83, -52],
    // West sweeper (r = 52, centre -135, 0)
    [-148.46, -50.23], [-161, -45.03], [-171.77, -36.77], [-180.03, -26], [-185.23, -13.46], [-187, 0],
    [-185.23, 13.46], [-180.03, 26], [-171.77, 36.77], [-161, 45.03], [-148.46, 50.23],
  ],
  palette: {
    sky: '#8fc9ee',
    fog: { color: '#bfe0f2', near: 300, far: 860 },
    hemi: { sky: '#e7f4ff', ground: '#7f8c84', intensity: 1.32 },
    sun: { color: '#fff3df', intensity: 2.7 },
    offroadLabel: 'GRASS',
    track: {
      asphalt: '#3f4854',
      runoffA: '#d6dcd7',
      runoffB: '#ccd4ce',
      edgeLine: '#f5f7f3',
      cream: '#f7f6ef',
      wallPattern: ['#f4f6f3', '#f4f6f3', '#f4c22e', '#f4f6f3', '#f4f6f3', '#de5346', '#f4f6f3', '#f4f6f3', '#2f76c8', '#f4c22e', '#f4f6f3', '#f4f6f3', '#de5346', '#2f76c8'],
      wallInner: '#e9edea',
      wallOuter: '#c4cdd1',
      checkerDark: '#1f2833',
      postA: '#de5346',
      postB: '#f7f7f1',
      finial: '#f4c22e',
      flagColors: ['#2f76c8', '#f4c22e', '#de5346', '#f7f7f1', '#2f76c8'],
    },
    minimap: {
      bg: 'rgba(196, 224, 240, 0.86)',
      land: '#9cc47c',
      shoulder: '#cfd6d3',
      road: '#3f4854',
      start: '#f4c22e',
    },
  },
  camera: { menuFocus: { x: -90, z: 35 }, menuRadius: 190, menuHeight: 132 },
  buildWorld(track, kit) {
    return buildAirportWorld(track, kit);
  },
};

function buildAirportWorld(track, kit) {
  const { THREE, rand, flatMat, shade, hash, pushTri, finishGeo, MIN_FROM_TRACK } = kit;

  // -------------------------------------------------------------------------
  // Shared materials & low-level helpers
  // -------------------------------------------------------------------------
  const glassMat = new THREE.MeshLambertMaterial({ color: '#8fd3e8', emissive: '#2f87a8', emissiveIntensity: 0.45, flatShading: true });
  const glassDarkMat = flatMat('#33566b');
  const whiteMat = flatMat('#f5f5ef');
  const concreteMat = flatMat('#cdd3cf');
  const concreteDarkMat = flatMat('#aeb7b6');
  const tarmacMat = flatMat('#4a525d');
  const yellowMat = flatMat('#f4c22e');
  const blueMat = flatMat('#2f76c8');
  const redMat = flatMat('#de5346');
  const steelMat = flatMat('#98a3aa');
  const steelDarkMat = flatMat('#647079');
  const roofMat = flatMat('#7d8e9a');
  const darkMat = flatMat('#28313b');
  const jetBridgeMat = flatMat('#e4e8e8');
  const dishMat = flatMat('#d7dde0', { side: THREE.DoubleSide });
  const makeBeaconMat = (color, emissive) => new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity: 1.6, flatShading: true });
  const towerBeaconMat = makeBeaconMat('#ff7a66', '#ff2a1a');
  const radarBeaconMat = makeBeaconMat('#ff7a66', '#ff2a1a');
  const taxiBeaconMat = makeBeaconMat('#ff7a66', '#ff2a1a');
  const taxiLandingMat = makeBeaconMat('#fff4c8', '#ffcf3f');
  const navRedMat = new THREE.MeshBasicMaterial({ color: '#ff4a3d' });
  const navGreenMat = new THREE.MeshBasicMaterial({ color: '#4dff7c' });

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const instColorMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const markMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });

  function addMesh(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true) {
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const box = (parent, w, h, d, material, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, cast = true) =>
    addMesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z, rx, ry, rz, cast);
  const cyl = (parent, rt, rb, h, seg, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true) =>
    addMesh(parent, new THREE.CylinderGeometry(rt, rb, h, seg), material, x, y, z, rx, ry, rz, cast);

  /** Flat pavement slab (top at y = 0.08). */
  function slab(x, z, w, d, material, ry = 0) {
    return box(kit.group, w, 0.08, d, material, x, 0.04, z, ry, 0, 0, false);
  }

  function instanced(parent, geometry, material, entries, cast = true, receive = true) {
    const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    entries.forEach((e, i) => {
      dummy.position.set(e.x, e.y, e.z);
      dummy.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0);
      dummy.scale.set(e.sx ?? e.w ?? 1, e.sy ?? e.h ?? 1, e.sz ?? e.d ?? 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(e.color || '#ffffff'));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  }

  // Flat ground markings and small solid boxes get batched into instanced meshes.
  const marks = [];
  const mark = (x, z, w, d, color, y = 0.095, ry = 0) => marks.push({ x, y, z, w, h: 0.02, d, ry, color });
  const props = [];
  const lightItems = [];
  const YEL = '#f4c22e';
  const WHT = '#f4f6f2';

  /** Hand-placed hero: verify distance from the racing centreline before adding. */
  function placeHero(obj, x, z, minClear, footprint = 0) {
    const d = kit.distToCenterline(track, x, z);
    if (d - footprint < minClear) {
      console.warn(`[airport] "${obj.name}" is ${(d - footprint).toFixed(1)} m from the centreline (wanted ${minClear} m)`);
    }
    obj.position.set(x, 0, z);
    kit.group.add(obj);
    return obj;
  }

  let radarDish = null;
  let towerRadar = null;
  let sock = null;
  let taxiPlane = null;

  // -------------------------------------------------------------------------
  // Ground: airfield landmass + grassy backdrop plane (no void)
  // -------------------------------------------------------------------------
  const land = kit.createLandmass(track, {
    margin: 34,
    marginWaves: 4,
    topColor: '#8dbb63',
    capBand: '#d3d8d4',
    rockBand: '#a9b3b6',
    rockDark: '#8f9a9f',
    cliffDrop: -3,
    capHeight: -1.2,
    seed: 409,
  });
  kit.group.add(land.group);
  kit.setCoast(land.coast);
  const coast = land.coast;

  const backdrop = kit.createGroundPlane({ colorA: '#7dac58', colorB: '#6c9c4c', y: -2.3, seed: 11 });
  kit.group.add(backdrop);

  // -------------------------------------------------------------------------
  // Pavement slabs
  // -------------------------------------------------------------------------
  // West infield: terminal apron + landside drop-off lane.
  slab(-123, 9, 62, 38, concreteMat);       // x -154..-92,  z -10..28
  slab(-129, -28.2, 46, 9, tarmacMat);      // x -152..-106, z -32.7..-23.7
  // East infield: hangar apron.
  slab(120.5, 9.5, 55, 37, concreteMat);    // x 93..148,   z -9..28
  // North strip: car park, radar pad, fuel farm pad.
  slab(26, -81, 64, 22, tarmacMat);         // x -6..58,    z -92..-70
  slab(-85, -80, 13, 11, concreteMat);
  slab(112, -80, 28, 12, concreteMat);
  // South strip: parallel runway / taxiway (well outside the racing corridor).
  slab(-8, 83.5, 272, 8, tarmacMat);        // x -144..128, z 79.5..87.5

  // -------------------------------------------------------------------------
  // Hero 1: Terminal building (glass facade, vaulted roof, landside canopy)
  // -------------------------------------------------------------------------
  {
    const term = new THREE.Group();
    term.name = 'terminal';
    const W = 46, D = 12, H = 5.6;
    box(term, W + 2, 0.5, D + 2, concreteDarkMat, 0, 0.25, 0);
    box(term, W, H, D, whiteMat, 0, 0.5 + H / 2, 0);
    // Blue base band + full-height airside glass wall (+z faces the apron).
    box(term, W + 0.2, 1.3, 0.35, blueMat, 0, 1.15, D / 2 + 0.08);
    box(term, W - 1.8, 4.1, 0.3, glassMat, 0, 3.95, D / 2 + 0.06);
    // Landside glazing + blue end cladding.
    box(term, W - 6, 3.4, 0.3, glassMat, 0, 3.9, -(D / 2 + 0.06));
    box(term, 0.4, H + 0.1, D + 0.4, blueMat, -(W / 2 + 0.2), 0.5 + H / 2, 0);
    box(term, 0.4, H + 0.1, D + 0.4, blueMat, W / 2 + 0.2, 0.5 + H / 2, 0);

    // Vaulted steel roof with glass skylights and ridge beam.
    const half = 6.6, rise = 1.9;
    const slope = Math.hypot(half, rise);
    const ang = Math.atan2(rise, half);
    const roofY = 0.5 + H;
    box(term, W + 1.6, 0.32, slope, roofMat, 0, roofY + rise / 2, half / 2, 0, ang);
    box(term, W + 1.6, 0.32, slope, roofMat, 0, roofY + rise / 2, -half / 2, 0, -ang);
    const nY = Math.cos(ang) * 0.22, nZ = Math.sin(ang) * 0.22;
    box(term, 34, 0.12, 2.3, glassMat, 0, roofY + rise / 2 + nY, half / 2 + nZ, 0, ang);
    box(term, 34, 0.12, 2.3, glassMat, 0, roofY + rise / 2 + nY, -(half / 2 + nZ), 0, -ang);
    box(term, W + 1.8, 0.3, 0.5, steelDarkMat, 0, roofY + rise + 0.05, 0);
    // Yellow fascia along the airside eave.
    box(term, W + 1.7, 0.24, 0.42, yellowMat, 0, roofY + 0.02, half + 0.02);

    // Gable end walls closing the roof vault.
    const gs = new THREE.Shape();
    gs.moveTo(-half, 0);
    gs.lineTo(half, 0);
    gs.lineTo(0, rise);
    gs.closePath();
    const gGeo = new THREE.ExtrudeGeometry(gs, { depth: 0.35, bevelEnabled: false });
    gGeo.translate(0, 0, -0.175);
    addMesh(term, gGeo, whiteMat, -(W / 2 + 0.1), roofY, 0, 0, Math.PI / 2, 0);
    addMesh(term, gGeo, whiteMat, W / 2 + 0.1, roofY, 0, 0, Math.PI / 2, 0);

    // Landside entrance doors + drop-off canopy.
    box(term, 16, 0.3, 5.2, blueMat, -2, 3.62, -(D / 2 + 2.7));
    box(term, 10, 2.8, 0.26, glassDarkMat, -2, 1.9, -(D / 2 + 0.1));
    term.position.set(-130, 0, -16);
    placeHero(term, -130, -16, 22, 7);

    // Facade mullions, door header, canopy posts (instanced props, world coords).
    for (let i = -4; i <= 4; i++) {
      props.push({ x: -130 + i * 5, y: 3.95, z: -16 + D / 2 + 0.24, w: 0.26, h: 4.2, d: 0.36, color: '#eef1ee' });
    }
    props.push({ x: -132, y: 1.9, z: -16 - D / 2 - 0.14, w: 10.4, h: 0.3, d: 0.34, color: '#eef1ee' });
    for (const px of [-140, -124]) {
      props.push({ x: px, y: 1.8, z: -16 - D / 2 - 2.7, w: 0.32, h: 3.5, d: 0.32, color: '#8f9aa1' });
    }
  }

  // -------------------------------------------------------------------------
  // Jet bridges (terminal gates -> parked airliners)
  // -------------------------------------------------------------------------
  {
    const bridgeDefs = [
      [-146.4, -8.3, -145.4, 0.9],
      [-119.6, -8.3, -120.4, 2.6],
      [-105.0, -8.3, -101.8, 7.2],
    ];
    bridgeDefs.forEach(([x0, z0, x1, z1]) => {
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      cyl(kit.group, 1.35, 1.35, 2.9, 8, steelMat, x0, 0.08 + 1.45, z0);
      box(kit.group, 2.3, 2.1, len, jetBridgeMat, mx, 0.08 + 2.35, mz, ang);
      box(kit.group, 3.0, 2.4, 1.9, blueMat, x1, 0.08 + 2.35, z1, ang);
      props.push({ x: x1, y: 1.3, z: z1, w: 0.55, h: 2.2, d: 0.55, color: '#5c6870' });
    });
  }

  // -------------------------------------------------------------------------
  // Hero 2: Control tower with glass cab, rotating radar bar and beacon
  // -------------------------------------------------------------------------
  {
    const tw = new THREE.Group();
    tw.name = 'control-tower';
    box(tw, 7, 3.2, 6, whiteMat, 0, 1.6, 0);
    box(tw, 7.15, 0.72, 6.15, blueMat, 0, 2.55, 0);
    box(tw, 7.4, 0.34, 6.4, concreteMat, 0, 3.32, 0);
    box(tw, 1.4, 2.0, 0.24, glassDarkMat, 0, 1.15, 3.06);
    cyl(tw, 1.9, 2.55, 16.5, 8, whiteMat, 0, 3.5 + 8.25, 0);
    cyl(tw, 2.32, 2.4, 2.0, 8, blueMat, 0, 10.6, 0);
    cyl(tw, 3.6, 2.35, 0.9, 10, steelMat, 0, 20.4, 0);
    cyl(tw, 3.7, 3.7, 0.28, 10, concreteMat, 0, 20.98, 0);
    cyl(tw, 2.65, 2.45, 2.8, 8, glassMat, 0, 22.5, 0);
    cyl(tw, 3.3, 3.05, 0.55, 10, whiteMat, 0, 24.18, 0);
    cyl(tw, 1.7, 2.15, 0.4, 8, blueMat, 0, 24.65, 0);
    cyl(tw, 0.1, 0.16, 5.2, 5, steelDarkMat, 0, 27.45, 0);
    addMesh(tw, new THREE.OctahedronGeometry(0.38, 0), towerBeaconMat, 0, 30.2, 0);
    towerRadar = new THREE.Group();
    towerRadar.position.set(0, 25.05, 0);
    box(towerRadar, 4.4, 0.22, 0.5, whiteMat, 0, 0, 0);
    box(towerRadar, 0.5, 0.55, 0.5, blueMat, 0, 0.2, 0);
    tw.add(towerRadar);
    for (const [mx, mz] of [[2.58, 0], [-2.58, 0], [0, 2.58], [0, -2.58]]) {
      props.push({ x: -101 + mx, y: 22.5, z: -20 + mz, w: 0.22, h: 2.8, d: 0.22, color: '#3d5563' });
    }
    placeHero(tw, -101, -20, 22, 4);
  }

  // -------------------------------------------------------------------------
  // Airplane builders
  // -------------------------------------------------------------------------
  function createJet({ length = 20, span = 19, body = '#f4f6f3', accent = '#2f76c8', tail = null }) {
    const g = new THREE.Group();
    const r = length * 0.068;
    const axisY = r + 0.85;
    const fusLen = length * 0.7, noseLen = length * 0.17, tailLen = length * 0.13;
    const bodyMat = flatMat(body), accentMat = flatMat(accent), tailMat = flatMat(tail || accent);

    const fg = new THREE.CylinderGeometry(r, r, fusLen, 8);
    fg.rotateX(Math.PI / 2);
    addMesh(g, fg, bodyMat, 0, axisY, 0);
    const ng = new THREE.ConeGeometry(r, noseLen, 8);
    ng.rotateX(Math.PI / 2);
    addMesh(g, ng, bodyMat, 0, axisY, fusLen / 2 + noseLen / 2);
    const tg = new THREE.ConeGeometry(r, tailLen, 8);
    tg.rotateX(-Math.PI / 2);
    addMesh(g, tg, bodyMat, 0, axisY, -fusLen / 2 - tailLen / 2);

    // Wings + two underwing engines.
    box(g, span, 0.26, length * 0.18, bodyMat, 0, axisY - r * 0.35, -length * 0.03);
    for (const side of [-1, 1]) {
      const eg = new THREE.CylinderGeometry(r * 0.42, r * 0.46, length * 0.14, 7);
      eg.rotateX(Math.PI / 2);
      addMesh(g, eg, accentMat, side * span * 0.27, axisY - r * 0.62, length * 0.045);
    }
    // Swept tail fin, horizontal stabiliser, roof stripe and cockpit glazing.
    box(g, 0.28, length * 0.175, length * 0.115, tailMat, 0, axisY + r + length * 0.07, -length * 0.385, 0, -0.24);
    box(g, span * 0.36, 0.2, length * 0.085, bodyMat, 0, axisY + r * 0.45, -length * 0.435);
    box(g, r * 0.72, 0.16, fusLen * 0.64, accentMat, 0, axisY + r * 0.925, -fusLen * 0.04);
    box(g, r * 0.78, 0.3, 0.7, glassDarkMat, 0, axisY + r * 0.94, fusLen / 2 - 0.45);
    return g;
  }

  function createPropPlane({ body = '#f6f5ef', accent = '#de5346' } = {}) {
    const g = new THREE.Group();
    const bodyMat = flatMat(body), accentMat = flatMat(accent);
    box(g, 1.25, 1.2, 6.2, bodyMat, 0, 1.1, 0);
    box(g, 1.12, 1.0, 0.95, accentMat, 0, 1.08, 3.55);
    const sg = new THREE.ConeGeometry(0.34, 0.75, 6);
    sg.rotateX(Math.PI / 2);
    addMesh(g, sg, accentMat, 0, 1.08, 4.38);
    box(g, 0.16, 3.1, 0.14, darkMat, 0, 1.08, 4.08);
    box(g, 10.4, 0.26, 1.85, bodyMat, 0, 1.82, 0.75);
    box(g, 10.42, 0.09, 0.55, accentMat, 0, 1.985, 0.95);
    box(g, 0.22, 1.5, 1.25, accentMat, 0, 1.95, -2.82, 0, -0.12);
    box(g, 3.9, 0.2, 0.95, bodyMat, 0, 1.45, -2.95);
    box(g, 0.96, 0.58, 1.15, glassDarkMat, 0, 1.78, 2.05);
    return g;
  }

  // -------------------------------------------------------------------------
  // Hero 3: Two curved-roof hangars on the east apron
  // -------------------------------------------------------------------------
  function createHangar({ width = 20, depth = 14, wallH = 4.2, roofRise = 3.4, body = '#e9ece8', roof = '#7d8e9a', trim = '#2f76c8' }) {
    const g = new THREE.Group();
    const bodyMat = flatMat(body);
    const roofMatH = flatMat(roof);
    const trimMat = flatMat(trim);
    const t = 0.6, doorH = 3.4;

    box(g, width + 1.4, 0.3, depth + 1.4, concreteDarkMat, 0, 0.15, 0);
    // Side walls, back wall and front lintel leave a real open doorway.
    box(g, t, wallH, depth, bodyMat, -(width / 2 - t / 2), 0.3 + wallH / 2, 0);
    box(g, t, wallH, depth, bodyMat, width / 2 - t / 2, 0.3 + wallH / 2, 0);
    box(g, width, wallH, t, bodyMat, 0, 0.3 + wallH / 2, -(depth / 2 - t / 2));
    const lintelH = wallH - doorH;
    box(g, width, lintelH, t, bodyMat, 0, 0.3 + doorH + lintelH / 2, depth / 2 - t / 2);
    // Interior floor and dark back wall.
    box(g, width - 1.2, 0.12, depth - 1.2, concreteMat, 0, 0.34, -0.1);
    box(g, width - 1.6, doorH, 0.2, darkMat, 0, 0.4 + doorH / 2, -(depth / 2 - 0.9));
    // Half-slid door panel on the right side of the opening.
    box(g, width * 0.42, doorH, 0.22, trimMat, width * 0.29, 0.4 + doorH / 2, depth / 2 + 0.11);

    // Curved (half-cylinder) roof, axis along x, arching up in y.
    const R = depth / 2 + 0.55;
    const roofGeo = new THREE.CylinderGeometry(R, R, width + 1.4, 12, 1, false, 0, Math.PI);
    roofGeo.rotateZ(Math.PI / 2);
    roofGeo.scale(1, roofRise / R, 1);
    addMesh(g, roofGeo, roofMatH, 0, 0.3 + wallH, 0);
    // Yellow eave fascia and roof ridge stripe.
    box(g, width + 1.5, 0.32, 0.55, yellowMat, 0, 0.3 + wallH + 0.08, depth / 2 + 0.42);
    box(g, width + 1.2, 0.18, 0.9, trimMat, 0, 0.3 + wallH + roofRise + 0.06, 0);
    return g;
  }

  const hangar1 = createHangar({});
  hangar1.name = 'hangar-1';
  placeHero(hangar1, 110, -17, 22, 8);
  const hangar2 = createHangar({ body: '#e4e8e4' });
  hangar2.name = 'hangar-2';
  placeHero(hangar2, 136, -17, 22, 8);
  // Hangar name boards + crates inside hangar 2 (instanced props, world coords).
  props.push({ x: 110, y: 4.12, z: -9.86, w: 4.4, h: 0.62, d: 0.28, color: YEL });
  props.push({ x: 136, y: 4.12, z: -9.86, w: 4.4, h: 0.62, d: 0.28, color: YEL });
  props.push({ x: 138.2, y: 1.11, z: -18.2, w: 1.5, h: 1.5, d: 1.5, color: '#c79a5e' });
  props.push({ x: 136.6, y: 1.0, z: -18.6, w: 1.2, h: 1.25, d: 1.2, color: '#d8b37a' });
  props.push({ x: 135.4, y: 0.95, z: -17.6, w: 1.1, h: 1.1, d: 1.6, ry: 0.4, color: '#2f76c8' });

  // Prop plane tucked inside hangar 1 (visible through the open door).
  {
    const tucked = createPropPlane({ body: '#f6f4ea', accent: '#f4c22e' });
    tucked.name = 'hangar-plane';
    tucked.scale.setScalar(0.8);
    tucked.position.set(107.6, 0.03, -16.4);
    kit.group.add(tucked);
  }

  // -------------------------------------------------------------------------
  // Parked aircraft on the aprons
  // -------------------------------------------------------------------------
  {
    const jetA = createJet({ length: 21, span: 20, body: '#f4f6f3', accent: '#2f76c8' });
    jetA.name = 'airliner-blue';
    jetA.rotation.y = Math.PI;
    placeHero(jetA, -144, 8, 22, 10.5);

    const jetB = createJet({ length: 20, span: 19, body: '#f5f4ee', accent: '#de5346', tail: '#de5346' });
    jetB.name = 'airliner-red';
    jetB.rotation.y = Math.PI;
    placeHero(jetB, -119, 10, 22, 10);

    const jetC = createJet({ length: 15, span: 13.5, body: '#f2f6f5', accent: '#2c9aa6', tail: '#2c9aa6' });
    jetC.name = 'regional-teal';
    jetC.rotation.y = Math.PI;
    placeHero(jetC, -100, 12, 22, 7.5);

    const propE = createPropPlane({ body: '#f7f6f0', accent: '#de5346' });
    propE.name = 'prop-apron';
    propE.rotation.y = Math.PI + 0.22;
    placeHero(propE, 103, 10.5, 18, 3.5);

    const cargo = createJet({ length: 16, span: 16.5, body: '#f3f0e4', accent: '#f4c22e', tail: '#de5346' });
    cargo.name = 'cargo-yellow';
    cargo.rotation.y = Math.PI;
    placeHero(cargo, 131, 10, 22, 8);
  }

  // -------------------------------------------------------------------------
  // Apron & ground markings (all batched into one instanced mesh)
  // -------------------------------------------------------------------------
  // Terminal apron taxilane, gate lead-in lines and stand stop bars.
  mark(-123, 25.8, 55, 0.34, YEL);
  mark(-123, 27.55, 59, 0.22, WHT);
  mark(-144, -6.2, 0.34, 5.2, YEL);
  mark(-144, -3.2, 5.2, 0.34, YEL);
  mark(-119, -5.4, 0.34, 7.2, YEL);
  mark(-119, -1.2, 4.8, 0.34, YEL);
  mark(-100, -2.95, 0.34, 11.1, YEL);
  mark(-100, 3.4, 4.2, 0.34, YEL);
  // Hangar apron taxilane, lead-in lines and cargo stand.
  mark(120.5, 25.8, 51, 0.34, YEL);
  mark(120.5, 27.55, 53, 0.22, WHT);
  mark(110, -1.75, 0.34, 13.5, YEL);
  mark(136, -1.75, 0.34, 13.5, YEL);
  mark(131, 0.8, 5.0, 0.34, YEL);
  // Drop-off lane: yellow curb line and dashed white lane line.
  mark(-129, -24.2, 45, 0.24, YEL);
  for (let x = -149; x <= -109; x += 5.4) mark(x, -28.4, 2.6, 0.2, WHT);
  // North car park stall lines.
  for (let k = 0; k <= 18; k++) {
    const x = -3.6 + k * 3.2;
    mark(x, -87.6, 0.14, 5.2, '#eef0ec');
    mark(x, -74.4, 0.14, 5.2, '#eef0ec');
  }
  // Parallel runway/taxiway strip: edge lines, centre dashes, threshold keys, numbers.
  mark(-8, 79.95, 266, 0.22, WHT);
  mark(-8, 87.05, 266, 0.22, WHT);
  for (let x = -118; x <= 100; x += 9) mark(x, 83.5, 4.4, 0.32, YEL);
  for (let k = 0; k < 6; k++) {
    const z = 80.65 + k * 1.14;
    mark(-138.5, z, 6.0, 0.58, WHT);
    mark(122.5, z, 6.0, 0.58, WHT);
  }
  {
    const font = {
      0: ['###', '# #', '# #', '# #', '###'],
      9: ['###', '# #', '###', '  #', '###'],
      2: ['###', '  #', '###', '#  ', '###'],
      7: ['###', '  #', '  #', ' # ', ' # '],
    };
    const drawDigit = (x0, zc, digit) => {
      const cw = 0.92;
      const rows = font[digit];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (rows[r][c] !== '#') continue;
          mark(x0 + (c + 0.5) * cw, zc + (r - 2) * cw, cw - 0.1, cw - 0.1, WHT);
        }
      }
      return x0 + 3 * cw;
    };
    drawDigit(-132.0, 83.5, 0);
    drawDigit(-132.0 + 3 * 0.92 + 0.35, 83.5, 9);
    drawDigit(108.0, 83.5, 2);
    drawDigit(108.0 + 3 * 0.92 + 0.35, 83.5, 7);
  }
  // Helipad "H".
  mark(-125.75, 73, 0.5, 2.9, WHT, 0.14);
  mark(-124.25, 73, 0.5, 2.9, WHT, 0.14);
  mark(-125, 73, 2.0, 0.5, WHT, 0.14);

  // -------------------------------------------------------------------------
  // Hero 4: Radar station on the north strip (rotating dish + beacon mast)
  // -------------------------------------------------------------------------
  {
    const radar = new THREE.Group();
    radar.name = 'radar-station';
    box(radar, 9, 3.4, 7, whiteMat, 0, 0.08 + 1.7, 0);
    box(radar, 9.15, 0.75, 7.15, blueMat, 0, 2.55, 0);
    box(radar, 9.8, 0.35, 7.8, steelMat, 0, 3.66, 0);
    box(radar, 1.3, 2.1, 0.22, glassDarkMat, -2.6, 1.15, 3.58);
    cyl(radar, 0.7, 1.15, 3.2, 6, steelMat, 2.4, 5.43, -1.1);

    radarDish = new THREE.Group();
    radarDish.position.set(2.4, 7.45, -1.1);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 0.55, 1.15, 10, 1, true), dishMat);
    dish.rotation.x = Math.PI / 2 - 0.38;
    dish.castShadow = true;
    dish.receiveShadow = true;
    radarDish.add(dish);
    const feed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 2.4), steelDarkMat);
    feed.position.set(0, 0.56, 1.35);
    feed.rotation.x = -0.38;
    feed.castShadow = true;
    radarDish.add(feed);
    radar.add(radarDish);
    placeHero(radar, -85, -80, 22, 5);

    // Beacon mast beside the hut.
    props.push({ x: -88.4, y: 0.08 + 4.2, z: -77.6, w: 0.22, h: 8.4, d: 0.22, color: '#d7dcdf' });
    addMesh(kit.group, new THREE.OctahedronGeometry(0.3, 0), radarBeaconMat, -88.4, 8.72, -77.6);
  }

  // -------------------------------------------------------------------------
  // Hero 5: Fuel farm on the north strip (three banded tanks + pump shed)
  // -------------------------------------------------------------------------
  {
    const fuel = new THREE.Group();
    fuel.name = 'fuel-farm';
    const bandCols = ['#de5346', '#f4c22e', '#2f76c8'];
    [-8.5, -1.5, 5.5].forEach((tx, i) => {
      cyl(fuel, 2.5, 2.5, 5.4, 12, whiteMat, tx, 0.08 + 2.7, 0);
      cyl(fuel, 2.56, 2.56, 0.9, 12, flatMat(bandCols[i]), tx, 3.7, 0);
    });
    box(fuel, 14.2, 0.3, 0.3, steelMat, -1.5, 1.5, 2.9);
    box(fuel, 4.5, 2.8, 3.4, whiteMat, 10.2, 0.08 + 1.4, -0.5);
    box(fuel, 5.0, 0.3, 3.9, blueMat, 10.2, 3.03, -0.5);
    placeHero(fuel, 112, -80, 20, 6);
  }

  // -------------------------------------------------------------------------
  // Hero 6: Helipad and windsock on the south strip
  // -------------------------------------------------------------------------
  {
    const pad = new THREE.Group();
    pad.name = 'helipad';
    cyl(pad, 5.0, 5.0, 0.12, 18, concreteMat, 0, 0.06, 0);
    const ringGeo = new THREE.TorusGeometry(4.0, 0.24, 4, 24);
    ringGeo.rotateX(Math.PI / 2);
    addMesh(pad, ringGeo, yellowMat, 0, 0.145, 0, 0, 0, 0, false);
    placeHero(pad, -125, 73, 16, 5);
  }
  {
    const ws = new THREE.Group();
    ws.name = 'windsock';
    cyl(ws, 0.55, 0.78, 0.55, 6, concreteDarkMat, 0, 0.275, 0);
    cyl(ws, 0.1, 0.16, 6.6, 5, whiteMat, 0, 3.55, 0);
    cyl(ws, 0.17, 0.17, 0.5, 5, redMat, 0, 5.9, 0);
    sock = new THREE.Group();
    sock.position.set(0, 6.6, 0);
    const sockCols = ['#ef7a2e', '#f7f5ee', '#ef7a2e', '#f7f5ee'];
    const radii = [0.64, 0.54, 0.44, 0.34, 0.22];
    let sx = 0;
    for (let i = 0; i < 4; i++) {
      const len = 1.15;
      const sg = new THREE.CylinderGeometry(radii[i + 1], radii[i], len, 6, 1, true);
      sg.rotateZ(-Math.PI / 2);
      const sm = new THREE.Mesh(sg, flatMat(sockCols[i], { side: THREE.DoubleSide }));
      sm.position.x = sx + len / 2;
      sm.castShadow = true;
      sock.add(sm);
      sx += len;
    }
    ws.add(sock);
    placeHero(ws, 72, 73, 15, 3);
  }

  // -------------------------------------------------------------------------
  // Parked cars, drop-off traffic, baggage train, fuel truck, containers,
  // light poles and apron clutter — all batched as instanced boxes.
  // -------------------------------------------------------------------------
  const carColors = ['#df5a4b', '#f1f3f0', '#2f76c8', '#f4c22e', '#4d5863', '#62a56d', '#d7dde0', '#e58b3f'];
  function addCar(x, z, ry, color) {
    props.push({ x, y: 0.21, z, w: 1.78, h: 0.24, d: 4.0, ry, color: '#222a32' });
    props.push({ x, y: 0.72, z, w: 1.86, h: 0.82, d: 4.25, ry, color });
    const ox = Math.sin(ry) * 0.25, oz = Math.cos(ry) * 0.25;
    props.push({ x: x + ox, y: 1.38, z: z + oz, w: 1.6, h: 0.62, d: 2.15, ry, color: '#3c566a' });
  }
  {
    // North car park: two rows of bays either side of the aisle.
    for (let k = 0; k < 18; k++) {
      const x = -2.0 + k * 3.2;
      if (rand() < 0.55) addCar(x, -87.5, 0, carColors[Math.floor(rand() * carColors.length)]);
      if (rand() < 0.5) addCar(x, -74.5, Math.PI, carColors[Math.floor(rand() * carColors.length)]);
    }
    // Drop-off lane behind the terminal (cars pointing along x).
    const dropX = [-148.5, -141.5, -121.5, -113.0];
    dropX.forEach((x, i) => addCar(x, -29.7, Math.PI / 2, carColors[(i + 2) % carColors.length]));
    // Service van by the cargo containers.
    addCar(81, -80.2, 0.35, '#f1f3f0');

    // Car park light poles (pole + lamp head).
    for (const [px, pz] of [[-4, -80.5], [56, -80.5], [14, -69.6], [38, -69.6]]) {
      props.push({ x: px, y: 3.1, z: pz, w: 0.22, h: 6.1, d: 0.22, color: '#9aa4aa' });
      props.push({ x: px, y: 6.12, z: pz, w: 1.5, h: 0.24, d: 0.5, color: '#f3f5ee' });
    }
    // Cargo containers between car park and fuel farm.
    props.push({ x: 78, y: 1.38, z: -84, w: 6.2, h: 2.6, d: 2.6, color: '#2f76c8' });
    props.push({ x: 85, y: 1.38, z: -84.4, w: 6.2, h: 2.6, d: 2.6, color: '#de5346' });
    props.push({ x: 79.2, y: 1.38, z: -80.6, w: 6.2, h: 2.6, d: 2.6, ry: 0.06, color: '#f4c22e' });

    // Baggage train along the south edge of the terminal apron.
    const cartGoods = ['#de5346', '#2f76c8', '#f4c22e', '#62a56d', '#e58b3f'];
    props.push({ x: -135.4, y: 0.85, z: 24.8, w: 3.2, h: 1.5, d: 2.0, color: '#f4f5f1' });
    props.push({ x: -135.4, y: 1.72, z: 25.6, w: 1.3, h: 0.5, d: 1.0, color: '#2f76c8' });
    for (let k = 0; k < 5; k++) {
      const cx = -131.4 + k * 2.95;
      props.push({ x: cx, y: 0.78, z: 24.8, w: 2.5, h: 0.5, d: 1.45, color: '#eef1ee' });
      props.push({ x: cx, y: 0.5, z: 24.8, w: 0.2, h: 0.9, d: 1.5, color: '#5c6870' });
      props.push({ x: cx - 0.2, y: 1.38, z: 24.8, w: 1.5, h: 0.8, d: 1.1, color: cartGoods[(k + 1) % cartGoods.length] });
      props.push({ x: cx + 0.95, y: 1.02, z: 24.8, w: 0.6, h: 0.5, d: 1.2, color: cartGoods[(k + 3) % cartGoods.length] });
    }
    // Refuelling truck near stand A.
    props.push({ x: -150.2, y: 0.82, z: 23.6, w: 5.4, h: 1.1, d: 2.2, ry: 0.25, color: '#333c46' });
    props.push({ x: -150.2, y: 1.62, z: 23.6, w: 3.5, h: 1.35, d: 2.1, ry: 0.25, color: '#f4c22e' });
    props.push({ x: -148.0, y: 1.5, z: 24.2, w: 1.5, h: 1.2, d: 2.0, ry: 0.25, color: '#f4f5f1' });
    // Traffic cones along the apron edge near stand C.
    for (let k = 0; k < 5; k++) {
      props.push({ x: -95.5 - k * 0.2, y: 0.35, z: 6 + k * 4.2, w: 0.42, h: 0.62, d: 0.42, color: '#ef7a2e' });
    }
  }

  // -------------------------------------------------------------------------
  // Hero 7: Moving plane taxiing along the parallel strip (animated)
  // -------------------------------------------------------------------------
  {
    taxiPlane = createJet({ length: 14, span: 13.5, body: '#f3f5f2', accent: '#f4c22e', tail: '#2f76c8' });
    taxiPlane.name = 'taxi-plane';
    const r = 14 * 0.068;
    const axisY = r + 0.85;
    // Landing light under the nose, beacon on the spine, red/green nav lights on the wingtips.
    box(taxiPlane, 0.32, 0.24, 0.3, taxiLandingMat, 0, axisY - r * 0.9, 5.25);
    addMesh(taxiPlane, new THREE.OctahedronGeometry(0.24, 0), taxiBeaconMat, 0, axisY + r + 0.16, -2.1);
    box(taxiPlane, 0.24, 0.18, 0.3, navRedMat, -6.72, axisY - r * 0.3, -0.42);
    box(taxiPlane, 0.24, 0.18, 0.3, navGreenMat, 6.72, axisY - r * 0.3, -0.42);
    taxiPlane.rotation.y = Math.PI / 2;
    taxiPlane.position.set(-100, 0.085, 83.5);
    kit.group.add(taxiPlane);
  }

  // Runway / taxiway edge lights and threshold lights (instanced, unlit colours).
  for (let x = -142; x <= 122; x += 8) {
    const idx = Math.round((x + 142) / 8);
    const col = idx % 2 === 0 ? '#fff6cf' : '#ffe27a';
    for (const z of [78.85, 88.15]) {
      lightItems.push({ x, y: 0.26, z, w: 0.34, h: 0.42, d: 0.34, color: col });
    }
  }
  for (let k = 0; k < 7; k++) {
    const z = 80.2 + k * 1.1;
    lightItems.push({ x: -144.8, y: 0.26, z, w: 0.34, h: 0.42, d: 0.34, color: '#59f08a' });
    lightItems.push({ x: 128.8, y: 0.26, z, w: 0.34, h: 0.42, d: 0.34, color: '#ff5a4d' });
  }

  // -------------------------------------------------------------------------
  // Scatter: grass patches, tufts, bushes and round trees (outside all pads)
  // -------------------------------------------------------------------------
  const avoidZones = [
    { x: -123, z: 9, r: 34 },     // terminal apron
    { x: -101, z: -20, r: 8 },    // control tower
    { x: -129, z: -28.5, r: 25 }, // drop-off lane
    { x: 120.5, z: 9.5, r: 30 },  // hangar apron
    { x: 110, z: -19, r: 12 },    // hangar 1
    { x: 136, z: -19, r: 12 },    // hangar 2
    { x: 26, z: -81, r: 34 },     // car park
    { x: -85, z: -80, r: 11 },    // radar station
    { x: 112, z: -80, r: 15 },    // fuel farm
    { x: 81, z: -83, r: 10 },     // cargo containers
    { x: -125, z: 73, r: 7.4 },   // helipad
    { x: 72, z: 73, r: 4.0 },     // windsock
  ];
  for (let x = -144; x <= 128; x += 16) avoidZones.push({ x, z: 83.5, r: 9.4 });

  const { placePoint } = kit.placement(land.coast, avoidZones);

  // Flat lighter-grass patches.
  {
    const pos = [], col = [];
    const tones = ['#9bc86c', '#a6d277', '#8fbd62', '#b0d981'];
    for (let i = 0; i < 54; i++) {
      const p = placePoint(MIN_FROM_TRACK + 1.8, 2.6, 1.7, 1.0, 150);
      if (!p) continue;
      const r = 1.4 + rand() * 2.2;
      const a0 = rand() * Math.PI * 2;
      const tri = [0, 1, 2].map((k) => {
        const a = a0 + (k / 3) * Math.PI * 2 + rand() * 0.5;
        const rr = r * (0.8 + rand() * 0.5);
        return new THREE.Vector3(p.x + Math.cos(a) * rr, 0.016, p.z + Math.sin(a) * rr);
      });
      pushTri(pos, col, tri[0], tri[1], tri[2], shade(tones[i % tones.length], 0.96 + 0.08 * hash(i)));
    }
    if (pos.length) {
      const patches = finishGeo(pos, col, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      patches.receiveShadow = true;
      patches.name = 'grass-patches';
      kit.group.add(patches);
    }
  }

  // Instanced grass tufts.
  {
    const entries = [];
    const tones = ['#6f9f4c', '#7fb057', '#628f44', '#8ab962'];
    for (let i = 0; i < 190; i++) {
      const p = placePoint(MIN_FROM_TRACK + 2.6, 3.4, 1.0, 0.5, 80);
      if (!p) continue;
      const s = 0.7 + rand() * 0.9;
      entries.push({
        x: p.x, y: 0.42 * s, z: p.z,
        sx: s * (0.8 + rand() * 0.4), sy: s, sz: s * (0.8 + rand() * 0.4),
        ry: rand() * Math.PI,
        color: tones[i % tones.length],
      });
    }
    if (entries.length) {
      instanced(kit.group, new THREE.ConeGeometry(0.52, 1.05, 4), instColorMat, entries, false, true).name = 'grass-tufts';
    }
  }

  // Instanced bushes.
  {
    const entries = [];
    const tones = ['#589b52', '#68ab5c', '#4d8c49', '#77b866', '#5ca357'];
    for (let i = 0; i < 120 && entries.length < 40; i++) {
      const p = placePoint(MIN_FROM_TRACK + 4.5, 4.4, 2.6, 1.2, 120);
      if (!p) continue;
      const s = 0.7 + rand() * 0.85;
      entries.push({
        x: p.x, y: 0.52 * s, z: p.z,
        sx: s * (0.9 + rand() * 0.4), sy: s * (0.75 + rand() * 0.35), sz: s * (0.9 + rand() * 0.4),
        rx: rand() * 0.5, ry: rand() * Math.PI * 2,
        color: tones[entries.length % tones.length],
      });
    }
    if (entries.length) {
      instanced(kit.group, new THREE.IcosahedronGeometry(0.85, 0), instColorMat, entries, true, true).name = 'bushes';
    }
  }

  // Round trees scattered around the airfield perimeter.
  {
    const treeSpots = [];
    for (let i = 0; i < 6; i++) {
      const p = placePoint(MIN_FROM_TRACK + 6.5, 5.2, 6.5, 3.0, 220);
      if (p) treeSpots.push([p.x, p.z]);
    }
    for (const [tx, tz] of [[-166, 72], [150, 73]]) {
      if (kit.pointInPolygon(tx, tz, coast) && kit.distToPolygonEdge(tx, tz, coast) > 5 && kit.distToCenterline(track, tx, tz) > MIN_FROM_TRACK + 7) {
        treeSpots.push([tx, tz]);
      }
    }
    for (const [tx, tz] of treeSpots) {
      const tree = kit.createRoundTree(rand, 5.4 + rand() * 2.4, { blobs: 3 });
      tree.position.set(tx, 0, tz);
      tree.rotation.y = rand() * Math.PI * 2;
      kit.group.add(tree);
    }
  }

  // -------------------------------------------------------------------------
  // Perimeter fence: inset ring following the coastline (instanced posts + rails)
  // -------------------------------------------------------------------------
  {
    const cx = track.bounds.centerX, cz = track.bounds.centerZ;
    const inset = 6.2;
    const pts = [];
    for (const p of coast) {
      const dx = p.x - cx, dz = p.z - cz;
      const l = Math.hypot(dx, dz) || 1;
      const q = { x: p.x - (dx / l) * inset, z: p.z - (dz / l) * inset };
      if (!pts.length || Math.hypot(q.x - pts[pts.length - 1].x, q.z - pts[pts.length - 1].z) >= 5.2) pts.push(q);
    }
    while (pts.length > 3 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].z - pts[pts.length - 1].z) < 3.5) pts.pop();
    const items = [];
    const postCol = '#dde3e5', railCol = '#c9d1d5';
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      items.push({ x: a.x, y: 0.85, z: a.z, w: 0.2, h: 1.7, d: 0.2, color: postCol });
      const dx = b.x - a.x, dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      items.push({ x: mx, y: 1.55, z: mz, w: 0.09, h: 0.1, d: len, ry: ang, color: railCol });
      items.push({ x: mx, y: 0.95, z: mz, w: 0.07, h: 0.08, d: len, ry: ang, color: railCol });
    }
    instanced(kit.group, unitBox, instColorMat, items, false, false).name = 'perimeter-fence';
  }

  // -------------------------------------------------------------------------
  // Flush instanced batches
  // -------------------------------------------------------------------------
  instanced(kit.group, unitBox, markMat, marks, false, true).name = 'ground-markings';
  instanced(kit.group, unitBox, instColorMat, props, true, true).name = 'airport-props';
  instanced(kit.group, unitBox, new THREE.MeshBasicMaterial({ color: '#ffffff' }), lightItems, false, false).name = 'runway-lights';

  // -------------------------------------------------------------------------
  // Subtle animation: radar, tower radar, beacons, landing lights, windsock, taxiing jet
  // -------------------------------------------------------------------------
  const blinkers = [
    { mat: towerBeaconMat, phase: 0.0, speed: 3.2 },
    { mat: radarBeaconMat, phase: 1.9, speed: 2.5 },
    { mat: taxiBeaconMat, phase: 0.8, speed: 4.6 },
    { mat: taxiLandingMat, phase: 0.0, speed: 5.4 },
  ];
  const TAXI_MIN = -126;
  const TAXI_SPAN = 236;
  function update(dt, time) {
    if (radarDish) radarDish.rotation.y += dt * 0.85;
    if (towerRadar) towerRadar.rotation.y += dt * 1.5;
    for (const b of blinkers) {
      const k = 0.5 + 0.5 * Math.sin(time * b.speed + b.phase);
      b.mat.emissiveIntensity = 0.3 + 2.6 * k * k * k;
    }
    if (sock) {
      sock.rotation.y = 0.24 + Math.sin(time * 1.25) * 0.3 + Math.sin(time * 2.9) * 0.08;
      sock.rotation.z = -0.2 + Math.sin(time * 1.7 + 0.6) * 0.09;
    }
    if (taxiPlane) {
      taxiPlane.position.x = TAXI_MIN + ((time * 5.4 + 70) % TAXI_SPAN);
    }
  }
  kit.onUpdate(update);

  kit.setLandmark(-101, -20);
  return { group: kit.group, coast: land.coast, landmarkPos: { x: -101, z: -20 } };
}
