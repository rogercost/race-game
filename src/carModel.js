import * as THREE from 'three';

// Low-poly convertible roadster. Forward is local +Z, driver's left is local +X.
const PALETTE = {
  body: '#ee5a47',
  bodyDark: '#d94a39',
  cream: '#f7edd9',
  interior: '#2a3344',
  seat: '#f3e5c8',
  tire: '#252830',
  hub: '#f2e6cf',
  hubCap: '#e8654f',
  glass: '#c4ecf5',
  chrome: '#dfe3e6',
  steel: '#9aa2ab',
  skin: '#e9b58e',
  shirt: '#2f8ea3',
  hat: '#f6e8ca',
  hatBand: '#e6604c',
  headlight: '#fff2c2',
  tail: '#a8352b',
  dark: '#2b2f37',
};

function mat(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
}

function addMesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function loftBodyGeometry(sections) {
  const positions = [];
  const ring = (sec) => {
    const { z, hw, yb, yt } = sec;
    const ym = (yb + yt) / 2 - 0.025;
    return [
      new THREE.Vector3(-hw * 0.8, yb, z),
      new THREE.Vector3(-hw, ym, z),
      new THREE.Vector3(-hw * 0.68, yt, z),
      new THREE.Vector3(hw * 0.68, yt, z),
      new THREE.Vector3(hw, ym, z),
      new THREE.Vector3(hw * 0.8, yb, z),
    ];
  };
  const tri = (a, b, c) => positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const rings = sections.map(ring);
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = rings[i];
    const r1 = rings[i + 1];
    for (let j = 0; j < 6; j++) {
      const a = r0[j];
      const b = r0[(j + 1) % 6];
      const c = r1[(j + 1) % 6];
      const d = r1[j];
      tri(a, b, c);
      tri(a, c, d);
    }
  }
  // End caps
  const back = rings[0];
  const front = rings[rings.length - 1];
  for (let j = 1; j < 5; j++) {
    tri(back[0], back[j + 1], back[j]);
    tri(front[0], front[j], front[j + 1]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function makeWheel() {
  const group = new THREE.Group();
  const tireGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.3, 12);
  tireGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.315, 8);
  hubGeo.rotateZ(Math.PI / 2);
  const capGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.33, 8);
  capGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, mat(PALETTE.tire));
  const hub = new THREE.Mesh(hubGeo, mat(PALETTE.hub));
  const cap = new THREE.Mesh(capGeo, mat(PALETTE.hubCap));
  group.add(tire, hub, cap);
  return group;
}

export function createRoadster({ ghost = false } = {}) {
  const root = new THREE.Group();
  root.name = ghost ? 'ghost-roadster' : 'roadster';
  const chassis = new THREE.Group();
  root.add(chassis);

  const bodyMat = mat(PALETTE.body, { side: THREE.DoubleSide });
  const creamMat = mat(PALETTE.cream);
  const creamDS = mat(PALETTE.cream, { side: THREE.DoubleSide });
  const darkMat = mat(PALETTE.interior);
  const seatMat = mat(PALETTE.seat);
  const chromeMat = mat(PALETTE.chrome);
  const steelMat = mat(PALETTE.steel);
  const glassMat = new THREE.MeshLambertMaterial({
    color: PALETTE.glass,
    flatShading: true,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
  });

  // --- Body shell ----------------------------------------------------------
  const sections = [
    { z: -1.78, hw: 0.62, yb: 0.38, yt: 0.62 },
    { z: -1.48, hw: 0.82, yb: 0.32, yt: 0.78 },
    { z: -0.62, hw: 0.88, yb: 0.30, yt: 0.8 },
    { z: 0.42, hw: 0.86, yb: 0.30, yt: 0.78 },
    { z: 1.18, hw: 0.8, yb: 0.32, yt: 0.7 },
    { z: 1.68, hw: 0.66, yb: 0.37, yt: 0.6 },
    { z: 1.86, hw: 0.46, yb: 0.43, yt: 0.53 },
  ];
  const body = addMesh(chassis, loftBodyGeometry(sections), bodyMat);
  body.name = 'body';

  // Fender flares over the wheels
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const flare = addMesh(chassis, new THREE.BoxGeometry(0.26, 0.2, 0.98), bodyMat, sx * 0.8, 0.64, sz * 1.14);
      flare.rotation.z = sx * 0.14;
    }
  }

  // Cream racing stripes (hood and rear deck)
  for (const sx of [-1, 1]) {
    const hoodStripe = addMesh(chassis, new THREE.BoxGeometry(0.15, 0.035, 1.16), creamMat, sx * 0.19, 0.725, 1.02);
    hoodStripe.rotation.x = 0.16;
    const noseStripe = addMesh(chassis, new THREE.BoxGeometry(0.15, 0.035, 0.28), creamMat, sx * 0.155, 0.6, 1.72);
    noseStripe.rotation.x = 0.24;
    const deckStripe = addMesh(chassis, new THREE.BoxGeometry(0.15, 0.035, 0.84), creamMat, sx * 0.19, 0.805, -1.05);
    deckStripe.rotation.x = -0.024;
  }

  // --- Cockpit -------------------------------------------------------------
  addMesh(chassis, new THREE.BoxGeometry(1.12, 0.07, 1.06), darkMat, 0, 0.81, -0.1);
  // Seat backs & cushions
  for (const sx of [-1, 1]) {
    const back = addMesh(chassis, new THREE.BoxGeometry(0.42, 0.4, 0.15), seatMat, sx * 0.275, 1.0, -0.43);
    back.rotation.x = -0.15;
    addMesh(chassis, new THREE.BoxGeometry(0.42, 0.09, 0.46), seatMat, sx * 0.275, 0.875, -0.14);
    // Roll hoops behind the seats
    const hoop = addMesh(chassis, new THREE.TorusGeometry(0.215, 0.034, 5, 10, Math.PI), chromeMat, sx * 0.275, 1.06, -0.56);
    hoop.rotation.y = 0;
  }

  // Driver (left seat = local +X)
  addMesh(chassis, new THREE.BoxGeometry(0.3, 0.34, 0.22), mat(PALETTE.shirt), 0.275, 0.98, -0.27);
  const head = addMesh(chassis, new THREE.IcosahedronGeometry(0.16, 1), mat(PALETTE.skin), 0.275, 1.27, -0.24);
  head.rotation.y = 0.3;
  addMesh(chassis, new THREE.CylinderGeometry(0.3, 0.31, 0.04, 9), mat(PALETTE.hat), 0.275, 1.395, -0.24);
  addMesh(chassis, new THREE.CylinderGeometry(0.15, 0.17, 0.13, 9), mat(PALETTE.hat), 0.275, 1.465, -0.24);
  addMesh(chassis, new THREE.CylinderGeometry(0.173, 0.178, 0.045, 9), mat(PALETTE.hatBand), 0.275, 1.42, -0.24);
  // Arms reaching for the wheel
  for (const sx of [-1, 1]) {
    const arm = addMesh(chassis, new THREE.BoxGeometry(0.08, 0.08, 0.36), mat(PALETTE.shirt), 0.275 + sx * 0.17, 1.06, -0.08);
    arm.rotation.x = 0.45;
    arm.rotation.y = sx * -0.22;
  }
  // Steering wheel & column
  const wheelRim = addMesh(chassis, new THREE.TorusGeometry(0.135, 0.028, 5, 10), mat(PALETTE.dark), 0.275, 0.985, 0.19);
  wheelRim.rotation.x = -0.55;
  const column = addMesh(chassis, new THREE.CylinderGeometry(0.028, 0.028, 0.36, 6), mat(PALETTE.dark), 0.275, 0.9, 0.32);
  column.rotation.x = 0.95;

  // --- Windshield ----------------------------------------------------------
  const glass = addMesh(chassis, new THREE.BoxGeometry(1.1, 0.46, 0.035), glassMat, 0, 0.997, 0.393);
  glass.rotation.x = -0.34;
  addMesh(chassis, new THREE.BoxGeometry(1.2, 0.055, 0.07), creamMat, 0, 1.225, 0.31);
  for (const sx of [-1, 1]) {
    const pillar = addMesh(chassis, new THREE.BoxGeometry(0.055, 0.5, 0.055), creamMat, sx * 0.565, 1.0, 0.393);
    pillar.rotation.x = -0.34;
    // Side mirrors
    addMesh(chassis, new THREE.BoxGeometry(0.13, 0.09, 0.08), creamMat, sx * 0.84, 0.88, 0.34);
  }

  // --- Nose & tail details -------------------------------------------------
  for (const sx of [-1, 1]) {
    const lamp = addMesh(chassis, new THREE.CylinderGeometry(0.12, 0.12, 0.09, 8), mat(PALETTE.dark), sx * 0.38, 0.585, 1.84);
    lamp.rotation.x = Math.PI / 2 - 0.25;
    const lens = addMesh(
      chassis,
      new THREE.CylinderGeometry(0.095, 0.095, 0.05, 8),
      new THREE.MeshLambertMaterial({ color: PALETTE.headlight, emissive: '#ffe08a', emissiveIntensity: 0.55, flatShading: true }),
      sx * 0.38,
      0.592,
      1.875,
    );
    lens.rotation.x = Math.PI / 2 - 0.25;
    const tail = addMesh(
      chassis,
      new THREE.BoxGeometry(0.19, 0.09, 0.05),
      new THREE.MeshLambertMaterial({ color: PALETTE.tail, emissive: '#8c2018', emissiveIntensity: 0.35, flatShading: true }),
      sx * 0.42,
      0.62,
      -1.8,
    );
    tail.rotation.x = -0.15;
  }
  addMesh(chassis, new THREE.BoxGeometry(0.54, 0.12, 0.06), mat(PALETTE.dark), 0, 0.47, 1.89);
  addMesh(chassis, new THREE.BoxGeometry(1.28, 0.075, 0.1), chromeMat, 0, 0.45, 1.9);
  addMesh(chassis, new THREE.BoxGeometry(1.36, 0.075, 0.1), chromeMat, 0, 0.47, -1.83);
  addMesh(chassis, new THREE.BoxGeometry(0.32, 0.13, 0.04), creamMat, 0, 0.54, -1.85);
  const exhaust = addMesh(chassis, new THREE.CylinderGeometry(0.05, 0.05, 0.28, 6), steelMat, -0.38, 0.34, -1.88);
  exhaust.rotation.x = Math.PI / 2;

  // --- Wheels --------------------------------------------------------------
  const wheels = [];
  const wheelDefs = [
    { name: 'fl', x: 0.87, z: 1.14, steer: true },
    { name: 'fr', x: -0.87, z: 1.14, steer: true },
    { name: 'rl', x: 0.87, z: -1.14, steer: false },
    { name: 'rr', x: -0.87, z: -1.14, steer: false },
  ];
  for (const def of wheelDefs) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, 0.37, def.z);
    const wheel = makeWheel();
    pivot.add(wheel);
    chassis.add(pivot);
    wheels.push({ ...def, pivot, wheel });
  }

  // Enable shadows on all regular meshes.
  chassis.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
    }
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

  return {
    root,
    chassis,
    wheels,
    steeringWheels: wheels.filter((w) => w.steer).map((w) => w.pivot),
    meshCount: chassis.children.length,
  };
}
