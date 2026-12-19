// Cactus Canyon — Desert circuit.
//
// Layout (metres on the XZ plane, x right / z down on the minimap):
//   • Start/finish on the 64 m canyon straight along the top (z ≈ -120, eastbound).
//   • Fast right-hand T1 sweeper (r ≈ 56) drops south onto the right-hand straight,
//     then a long flowing left sweeper feeds the saguaro esses (R/L kinks).
//   • A tight 172° right hairpin at the far east swings the track back west.
//   • The bottom back-section carries a gentle wave, a left-right chicane and a
//     sweeping return around the west canyon wall (r ≈ 56 / 48) to the start.
// The infield holds the adobe outpost, oasis, rock arch, windmill ranch, skeleton
// flats, gold mine, fire lookout and an old ruin; layered red mesas ring the
// horizon outside the landmass.

export default {
  id: 'desert',
  name: 'Cactus Canyon',
  themeLabel: 'Desert · Dunes',
  shortLabel: 'Desert',
  blurb: 'Sun-baked sweepers, tight canyon esses and a dusty hairpin past an adobe outpost.',
  seed: 20261218,
  controlPoints: [
    // Top canyon straight (start/finish, eastbound)
    [-70.5, -119.7], [-56.5, -119.7], [-42.5, -119.7], [-28.5, -119.7],
    [-13.6, -117.8], [0.2, -112.1], [12.9, -102.4], [21.9, -90.4], [27.6, -76.5], [29.5, -61.7],
    // Right-hand straight south
    [29.5, -48.7], [29.5, -36.8], [29.5, -23.8], [29.5, -11.9],
    // Long left sweeper into the esses
    [30.8, -1.9], [34, 6.5], [39.7, 14.8], [46.4, 20.8], [55.2, 25.5], [63.9, 27.8],
    // Flowing straight + right/left kinks
    [75.8, 29.4], [87.7, 31.1], [93.4, 32.6], [97.9, 34.7], [102.6, 38.3], [105.8, 42],
    [111.1, 49.2], [116.4, 56.5], [120.4, 61], [125.4, 64.4], [130, 66.4], [135.9, 67.6],
    [147.8, 68.6], [159.8, 69.6],
    // Hairpin (172°, r ≈ 24)
    [165.6, 70.9], [171, 73.6], [175.5, 77.5], [178.9, 82.4], [181, 88], [181.7, 94],
    [180.8, 99.9], [178.5, 105.4], [174.9, 110.2], [170.3, 114], [164.8, 116.5], [158.9, 117.5],
    // Bottom back-section with gentle wave
    [146.1, 118.2], [132.2, 118.9], [119.3, 119.6], [102.3, 118.4], [90.5, 116.1], [78.7, 113.8],
    [66.9, 111.5], [55.2, 109.3], [38.1, 108.1],
    // Bottom-left kink
    [29.1, 108.5], [20.2, 109], [9.5, 108.3], [-0.7, 104.9], [-12.5, 99.4], [-25.2, 93.5],
    [-37, 88], [-46.5, 84.9], [-55.5, 84.1],
    // Bottom straight west
    [-67.5, 84.3], [-78.5, 84.5], [-90.5, 84.7], [-101.5, 84.9],
    // Sweeping left-side canyon corners
    [-113.3, 83.9], [-124.7, 80.3], [-135.8, 73.9], [-144.6, 65.8], [-151.4, 56.1], [-157.7, 44.7],
    [-163.5, 34.2], [-169.8, 22.8], [-175.7, 12.3], [-179.6, 3.1], [-181.5, -6.7], [-181.3, -16.8],
    [-179.1, -26.6], [-174.8, -38.9], [-170.9, -50.2], [-166.7, -62.5], [-162.8, -73.8],
    // Final sweeper back onto the top straight
    [-155.3, -89.1], [-144.2, -102], [-131.2, -111.3], [-115.4, -117.6], [-98.5, -119.7], [-84.5, -119.7],
  ],
  palette: {
    sky: '#9fd3d6',
    fog: { color: '#efd3ab', near: 290, far: 840 },
    hemi: { sky: '#fff0d4', ground: '#b56f4a', intensity: 1.28 },
    sun: { color: '#fff1d2', intensity: 2.85 },
    offroadLabel: 'SAND',
    track: {
      asphalt: '#675d56',
      runoffA: '#e9c07b',
      runoffB: '#dfb46d',
      edgeLine: '#f8eed9',
      cream: '#f8eed9',
      wallPattern: ['#f5e6c8', '#f5e6c8', '#c9583a', '#f5e6c8', '#f5e6c8', '#2f9a9a', '#f5e6c8', '#e0a33a', '#f5e6c8', '#c9583a', '#f5e6c8', '#2f9a9a', '#f5e6c8', '#e0a33a'],
      wallInner: '#ecd7b2',
      wallOuter: '#cfa270',
      checkerDark: '#3a2d28',
      postA: '#c9583a',
      postB: '#f8eed9',
      finial: '#2f9a9a',
      flagColors: ['#c9583a', '#f8eed9', '#2f9a9a', '#e6b24a', '#f8eed9'],
    },
    minimap: {
      bg: 'rgba(244, 222, 182, 0.88)',
      land: '#e2b577',
      shoulder: '#efd3a0',
      road: '#5f554f',
      start: '#f8eed9',
    },
  },
  camera: { menuFocus: { x: -63, z: -10 }, menuRadius: 190, menuHeight: 134 },
  buildWorld(track, kit) {
    return buildDesertWorld(track, kit);
  },
};

function buildDesertWorld(track, kit) {
  const { THREE, rand, flatMat, shade, hash } = kit;
  const group = kit.group;
  const TAU = Math.PI * 2;
  const MIN_T = kit.MIN_FROM_TRACK;
  const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const vcMatDS = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const plainMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
  const sandRng = kit.mulberry32(0xde5e27);

  // -------------------------------------------------------------------------
  // Geometry helpers
  // -------------------------------------------------------------------------

  function createBuilder() {
    const positions = [];
    const colors = [];
    const v = new THREE.Vector3();
    const c = new THREE.Color();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const UP = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();

    function push(geo, color, qIn, x, y, z, sx, sy, sz) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      m.compose(p.set(x, y, z), qIn, s.set(sx, sy, sz));
      c.set(color);
      const attr = g.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        v.fromBufferAttribute(attr, i).applyMatrix4(m);
        positions.push(v.x, v.y, v.z);
        colors.push(c.r, c.g, c.b);
      }
      return b;
    }

    const b = {
      add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, quat = null) {
        if (quat) q.copy(quat);
        else {
          e.set(rx, ry, rz);
          q.setFromEuler(e);
        }
        return push(geo, color, q, x, y, z, sx, sy, sz);
      },
      addColored(geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
        const g0 = geo.index ? geo.toNonIndexed() : geo;
        const g = g0.clone();
        e.set(rx, ry, rz);
        q.setFromEuler(e);
        m.compose(p.set(x, y, z), q, s.set(sx, sy, sz));
        const attr = g.attributes.position;
        const colAttr = g.attributes.color;
        for (let i = 0; i < attr.count; i++) {
          v.fromBufferAttribute(attr, i).applyMatrix4(m);
          positions.push(v.x, v.y, v.z);
          colors.push(colAttr.getX(i), colAttr.getY(i), colAttr.getZ(i));
        }
        return b;
      },
      box(w, h, d, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
        return b.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);
      },
      cyl(rt, rb, h, seg, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
        return b.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y, z, rx, ry, rz);
      },
      cone(r, h, seg, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
        return b.add(new THREE.ConeGeometry(r, h, seg), color, x, y, z, rx, ry, rz);
      },
      ico(r, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ry = 0, detail = 0) {
        return b.add(new THREE.IcosahedronGeometry(r, detail), color, x, y, z, 0, ry, 0, sx, sy, sz);
      },
      beam(ax, ay, az, bx, by, bz, th, color, th2 = th) {
        dir.set(bx - ax, by - ay, bz - az);
        const len = dir.length();
        if (len < 1e-4) return b;
        q.setFromUnitVectors(UP, dir.multiplyScalar(1 / len));
        return push(new THREE.BoxGeometry(th, len, th2), color, q, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, 1, 1, 1);
      },
      geo() {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        geo.computeVertexNormals();
        return geo;
      },
      mesh(name = '', material = vcMat, cast = true, receive = true) {
        const mesh = new THREE.Mesh(b.geo(), material);
        mesh.name = name;
        mesh.castShadow = cast;
        mesh.receiveShadow = receive;
        return mesh;
      },
    };
    return b;
  }

  // Deterministic lumpy rock (jitter is a pure function of vertex position, so no cracks).
  function rockGeo(radius = 1, amount = 0.26, seed = 1) {
    const base = new THREE.IcosahedronGeometry(radius, 0);
    const g = base.index ? base.toNonIndexed() : base;
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const n = hash(x * 12.31 + y * 7.17 + z * 19.73 + seed * 3.7);
      const f = 1 + amount * (n * 2 - 1);
      pos.setXYZ(i, x * f, y * f * 0.92, z * f);
    }
    g.computeVertexNormals();
    return g;
  }

  function lumpyCylinder(rt, rb, h, sides, seed, amount = 0.1, rotY = 0) {
    const g = new THREE.CylinderGeometry(rt, rb, h, sides, 2, false).toNonIndexed();
    g.rotateY(rotY);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const ang = Math.atan2(z, x);
      const f = 1 + amount * (Math.sin(ang * 3 + seed) * 0.6 + Math.sin(ang * 5 + y * 0.21 + seed * 1.9) * 0.4);
      pos.setXYZ(i, x * f, y, z * f);
    }
    g.computeVertexNormals();
    return g;
  }

  // Assign per-face vertex colours based on face normal (up faces = top colour, sides = mid, undersides = dark).
  function paintFaces(geo, { top, mid, dark, seed = 1, topNy = 0.55, darkNy = -0.25 }) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const pos = g.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const col = new THREE.Color();
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const u = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i);
      b.fromBufferAttribute(pos, i + 1);
      c.fromBufferAttribute(pos, i + 2);
      u.subVectors(b, a);
      w.subVectors(c, a);
      n.crossVectors(u, w);
      const nl = n.length() || 1;
      const ny = n.y / nl;
      const base = ny > topNy ? top : ny < darkNy ? dark : mid;
      const f = 0.93 + 0.14 * hash(i * 0.37 + seed * 5.1);
      col.set(base).multiplyScalar(f);
      for (let k = 0; k < 3; k++) {
        cols[(i + k) * 3] = col.r;
        cols[(i + k) * 3 + 1] = col.g;
        cols[(i + k) * 3 + 2] = col.b;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }

  // Irregular flat disc added to a builder (upward-facing winding).
  function addFlatDisc(b, cx, cz, radius, segs, y, color, jitter = 0.1, seed = 1) {
    const r = kit.mulberry32(seed * 7919 + 13);
    const rim = [];
    for (let k = 0; k < segs; k++) {
      const ang = (k / segs) * TAU;
      const rr = radius * (1 + jitter * (r() * 2 - 1));
      rim.push([cx + Math.cos(ang) * rr, cz + Math.sin(ang) * rr]);
    }
    const pts = [];
    for (let k = 0; k < segs; k++) {
      const a = rim[k], c = rim[(k + 1) % segs];
      pts.push(cx, y, cz, c[0], y, c[1], a[0], y, a[1]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    geo.computeVertexNormals();
    b.add(geo, color);
  }

  function instancedMesh(geo, items, { material = vcMat, cast = true, receive = true, name = 'instances' } = {}) {
    const mesh = new THREE.InstancedMesh(geo, material, items.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    items.forEach((it, i) => {
      dummy.position.set(it.x, it.y ?? 0, it.z);
      dummy.rotation.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0);
      const s = it.s ?? 1;
      dummy.scale.set((it.sx ?? 1) * s, (it.sy ?? 1) * s, (it.sz ?? 1) * s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (it.color) mesh.setColorAt(i, col.set(it.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    mesh.name = name;
    mesh.frustumCulled = false;
    return mesh;
  }

  function addLadder(b, x0, y0, z0, x1, y1, z1, width, rungs, color, rungColor = color) {
    const dx = x1 - x0, dz = z1 - z0;
    const hl = Math.hypot(dx, dz) || 1;
    const px = (-dz / hl) * (width / 2), pz = (dx / hl) * (width / 2);
    b.beam(x0 + px, y0, z0 + pz, x1 + px, y1, z1 + pz, 0.1, color);
    b.beam(x0 - px, y0, z0 - pz, x1 - px, y1, z1 - pz, 0.1, color);
    for (let k = 1; k <= rungs; k++) {
      const t = k / (rungs + 1);
      const cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t, cz = z0 + (z1 - z0) * t;
      b.beam(cx + px, cy, cz + pz, cx - px, cy, cz - pz, 0.07, rungColor);
    }
  }

  // Two-colour pennant extending along +x from origin (attach to a pivot at the pole top).
  function createFlagMesh(colorA, colorB, w = 1.5, h = 0.82) {
    const pos = [], col = [];
    const cA = new THREE.Color(colorA), cB = new THREE.Color(colorB);
    const quad = (x0, x1, y0, y1, c) => {
      const p = [
        new THREE.Vector3(x0, y0, 0), new THREE.Vector3(x1, y0, 0), new THREE.Vector3(x1, y1, 0),
        new THREE.Vector3(x0, y0, 0), new THREE.Vector3(x1, y1, 0), new THREE.Vector3(x0, y1, 0),
      ];
      for (const v of p) { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
    };
    quad(0, w, 0, h * 0.52, cB);
    quad(0, w, h * 0.52, h, cA);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, vcMatDS);
    mesh.castShadow = true;
    return mesh;
  }

  // -------------------------------------------------------------------------
  // 1. Landmass + desert backdrop
  // -------------------------------------------------------------------------
  const land = kit.createLandmass(track, {
    margin: 30,
    marginWaves: 4.2,
    topColor: '#dcae6d',
    capBand: '#d79860',
    rockBand: '#b86a44',
    rockDark: '#9a5536',
    cliffDrop: -3.9,
    capHeight: -1.3,
    cliffOut: 1.9,
    seed: 913,
  });
  group.add(land.group);
  const coast = land.coast;
  kit.setCoast(coast);

  const backdrop = kit.createGroundPlane({
    size: 1320,
    segments: 36,
    colorA: '#c9965a',
    colorB: '#b9854e',
    y: -3.55,
    seed: 5,
  });
  group.add(backdrop);

  // -------------------------------------------------------------------------
  // Landmark anchors & scatter placement
  // -------------------------------------------------------------------------
  const P = {
    outpost: { x: -63, z: -16, r: 22 },
    oasis: { x: -99, z: 35, r: 21 },
    arch: { x: -114, z: -40, r: 13 },
    ranch: { x: -43, z: 46, r: 16 },
    skeleton: { x: -4, z: 54, r: 13 },
    mine: { x: -34, z: -72, r: 14 },
    lookout: { x: -128, z: -8, r: 8.5 },
    ruin: { x: -6, z: 10, r: 7.5 },
    sign: { x: -22, z: -96, r: 5.5 },
  };
  const avoidZones = Object.values(P);
  const placer = kit.placement(coast, avoidZones);

  function scatter(count, minTrack, minCoast, clearance, minFromAvoid, tries = 180) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const p = placer.placePoint(minTrack, minCoast, clearance, minFromAvoid, tries);
      if (p) out.push(p);
    }
    return out;
  }

  // --- scatter positions (large -> small so the big items get the best spots) ---
  const duneSpots = scatter(9, MIN_T + 15, 3.2, 10.5, 2.0, 380);
  const boulderSpots = scatter(28, MIN_T + 7, 2.8, 5.2, 1.5, 240);
  const saguaroSpots = scatter(78, MIN_T + 6, 3.0, 3.3, 1.2, 260);
  const agaveSpots = scatter(30, MIN_T + 3.2, 2.4, 2.0, 0.6, 160);
  const shrubSpots = scatter(120, MIN_T + 2.8, 2.2, 1.5, 0.4, 160);
  const rockSpotsA = scatter(46, MIN_T + 3.0, 2.0, 2.0, 0.7, 150);
  const rockSpotsB = scatter(44, MIN_T + 3.0, 2.0, 2.0, 0.7, 150);
  const tuftSpots = scatter(170, MIN_T + 1.9, 1.8, 0.95, 0.2, 130);

  // Hand-picked saguaros framing landmarks and the start straight.
  const handSaguaros = [
    [-28.5, -92.0, 1.0],
    [-45.0, -36.0, 0.86],
    [-83.0, 11.0, 0.94],
    [-44.0, 29.5, 0.8],
    [-24.0, 30.0, 0.9],
    [46.0, 84.0, 0.82],
    [-146.0, 10.0, 0.88],
    [-96.0, -64.0, 0.95],
  ];

  // -------------------------------------------------------------------------
  // 2. Pueblo Outpost (menu focus landmark)
  // -------------------------------------------------------------------------
  const outpost = new THREE.Group();
  outpost.name = 'pueblo-outpost';
  outpost.position.set(P.outpost.x, 0, P.outpost.z);
  outpost.rotation.y = 0.08;
  group.add(outpost);
  {
    const b = createBuilder();
    const ADOBE = '#e8bd88';
    const ADOBE_L = '#efca98';
    const ADOBE_D = '#d9a672';
    const ROOF = '#d39a67';
    const TRIM = '#c7915f';
    const WOOD = '#8a5a3a';
    const WOOD_D = '#6e452c';
    const TEAL = '#2e7d82';
    const TERRA = '#c9583a';
    const CREAM = '#f4e4c3';
    const WARM = '#ffd98a';

    // ---- Main two-storey pueblo (centre -7, -4) ----
    const A = { x: -7, z: -4 };
    b.box(11.4, 0.5, 7.9, TRIM, A.x, 0.25, A.z);
    b.box(11, 4.4, 7.5, ADOBE, A.x, 2.7, A.z);
    b.box(11.6, 0.32, 8.1, ROOF, A.x, 5.06, A.z);
    // parapet rim
    b.box(11.6, 0.42, 0.32, ADOBE_D, A.x, 5.43, A.z + 3.89);
    b.box(11.6, 0.42, 0.32, ADOBE_D, A.x, 5.43, A.z - 3.89);
    b.box(0.32, 0.42, 8.1, ADOBE_D, A.x - 5.64, 5.43, A.z);
    b.box(0.32, 0.42, 8.1, ADOBE_D, A.x + 5.64, 5.43, A.z);
    // upper tier
    b.box(5.4, 2.5, 4.4, ADOBE_L, -9.2, 6.9, -5.0);
    b.box(5.9, 0.28, 4.9, ROOF, -9.2, 8.28, -5.0);
    b.box(5.9, 0.32, 0.28, ADOBE_D, -9.2, 8.58, -2.73);
    b.box(5.9, 0.32, 0.28, ADOBE_D, -9.2, 8.58, -7.27);
    b.box(0.28, 0.32, 4.9, ADOBE_D, -12.0, 8.58, -5.0);
    b.box(0.28, 0.32, 4.9, ADOBE_D, -6.4, 8.58, -5.0);
    // roof vigas (wood beams poking through)
    for (const vx of [-11.6, -9.7, -7.8, -5.9, -4.0]) {
      b.cyl(0.13, 0.13, 1.0, 6, WOOD, vx, 4.55, A.z + 3.95, Math.PI / 2);
      b.cyl(0.13, 0.13, 1.0, 6, WOOD_D, vx, 4.55, A.z - 3.95, Math.PI / 2);
    }
    for (const vx of [-11.2, -9.2, -7.2]) b.cyl(0.12, 0.12, 0.9, 6, WOOD, vx, 7.75, -2.6, Math.PI / 2);
    // lower door + lintel + windows (south face z = -0.25)
    b.box(1.05, 2.0, 0.2, TEAL, -4.4, 1.55, -0.16);
    b.box(1.7, 0.26, 0.42, WOOD, -4.4, 2.72, -0.08);
    for (const wx of [-6.6, -9.7]) {
      b.box(1.0, 1.05, 0.12, WOOD, wx, 2.8, -0.2);
      b.box(0.72, 0.76, 0.16, WARM, wx, 2.8, -0.17);
    }
    // upper windows + tiny balcony door
    for (const wx of [-10.6, -8.1]) {
      b.box(0.86, 0.92, 0.12, WOOD, wx, 7.05, -2.75);
      b.box(0.6, 0.66, 0.16, WARM, wx, 7.05, -2.72);
    }
    // ladder to the roof
    addLadder(b, -3.25, 0.15, 0.62, -3.25, 5.62, -0.42, 0.78, 7, WOOD, WOOD_D);

    // ---- Adobe house B with striped awning (centre 10.5, -6) ----
    const B = { x: 10.5, z: -6 };
    b.box(7.9, 0.42, 5.6, TRIM, B.x, 0.21, B.z);
    b.box(7.5, 3.2, 5.2, ADOBE_L, B.x, 2.02, B.z);
    b.box(8.0, 0.28, 5.7, ROOF, B.x, 3.76, B.z);
    b.box(8.0, 0.34, 0.28, ADOBE_D, B.x, 4.07, B.z + 2.71);
    b.box(8.0, 0.34, 0.28, ADOBE_D, B.x, 4.07, B.z - 2.71);
    b.box(0.28, 0.34, 5.7, ADOBE_D, B.x - 3.86, 4.07, B.z);
    b.box(0.28, 0.34, 5.7, ADOBE_D, B.x + 3.86, 4.07, B.z);
    b.box(0.95, 1.85, 0.18, TERRA, 8.0, 1.42, -3.32);
    b.box(1.5, 0.24, 0.36, WOOD, 8.0, 2.46, -3.26);
    for (const wx of [10.4, 12.4]) {
      b.box(0.95, 0.98, 0.12, WOOD, wx, 2.1, -3.34);
      b.box(0.68, 0.7, 0.16, WARM, wx, 2.1, -3.31);
    }
    // striped awning (terracotta / cream)
    for (let k = 0; k < 5; k++) {
      b.box(1.42, 0.1, 2.3, k % 2 === 0 ? TERRA : CREAM, 7.0 + k * 1.5 + 0.75, 3.02, -2.3, 0.3);
    }
    for (const px of [7.15, 10.55, 13.95]) b.cyl(0.09, 0.09, 2.7, 6, WOOD, px, 1.35, -1.25);
    // crates under the awning
    b.box(0.82, 0.82, 0.82, '#a8754a', 9.3, 0.42, -2.15, 0, 0.2, 0);
    b.box(0.64, 0.64, 0.64, '#b98558', 10.15, 0.34, -2.45, 0, 0.55, 0);
    b.box(0.58, 0.58, 0.58, '#c7915f', 9.42, 1.12, -2.12, 0, -0.15, 0);

    // ---- Watchtower (centre 7, 11.5) ----
    const T = { x: 7, z: 11.5 };
    b.box(5.4, 0.55, 5.4, TRIM, T.x, 0.275, T.z);
    b.box(4.4, 4.4, 4.4, ADOBE, T.x, 2.75, T.z);
    b.box(5.2, 0.28, 5.2, WOOD, T.x, 5.09, T.z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.16, 0.88, 0.16, WOOD_D, T.x + sx * 2.35, 5.66, T.z + sz * 2.35);
    b.box(3.4, 2.3, 3.4, ADOBE_L, T.x, 6.45, T.z);
    b.box(3.6, 0.22, 3.6, ROOF, T.x, 7.68, T.z);
    b.cone(3.05, 2.2, 4, TERRA, T.x, 8.78, T.z, 0, Math.PI / 4, 0);
    b.cyl(0.055, 0.055, 2.3, 6, '#5a4636', T.x, 11.0, T.z);
    b.ico(0.15, '#e6b24a', T.x, 12.2, T.z);
    // upper windows + base door
    for (const wx of [T.x - 0.72, T.x + 0.72]) {
      b.box(0.72, 0.8, 0.12, WOOD, wx, 6.65, T.z + 1.72);
      b.box(0.5, 0.58, 0.16, WARM, wx, 6.65, T.z + 1.75);
    }
    b.box(0.12, 0.8, 0.72, WOOD, T.x + 1.72, 6.65, T.z);
    b.box(0.16, 0.58, 0.5, WARM, T.x + 1.75, 6.65, T.z);
    b.box(0.9, 1.8, 0.18, TEAL, T.x, 1.5, T.z + 2.28);
    b.box(1.45, 0.24, 0.36, WOOD, T.x, 2.52, T.z + 2.36);
    addLadder(b, 9.86, 0.1, 10.6, 9.44, 5.25, 10.6, 1.15, 7, WOOD, WOOD_D);

    // ---- Market stalls ----
    function stall(cx, cz, c1, c2, goods) {
      b.box(3.4, 0.85, 1.3, '#9a6b45', cx, 0.55, cz);
      b.box(3.62, 0.12, 1.5, '#b98558', cx, 1.03, cz);
      for (const sx of [-1.58, 1.58]) for (const sz of [-0.52, 0.52]) b.box(0.12, 2.7, 0.12, WOOD, cx + sx, 1.4, cz + sz);
      for (let k = 0; k < 5; k++) {
        b.box(0.72, 0.1, 2.35, k % 2 === 0 ? c1 : c2, cx - 1.5 + k * 0.75, 2.95, cz + 0.15, 0.24);
      }
      goods.forEach((g, i) => {
        const gx = cx - 1.15 + i * 0.78;
        if (g.kind === 'pot') b.cyl(0.17, 0.22, 0.42, 7, g.color, gx, 1.3, cz, 0, 0, 0);
        else if (g.kind === 'tall') b.cyl(0.14, 0.18, 0.6, 7, g.color, gx, 1.39, cz, 0, 0, 0);
        else b.box(0.52, 0.36, 0.5, g.color, gx, 1.28, cz, 0, 0.25 * (i % 3 - 1), 0);
      });
    }
    stall(-2.2, 8.6, TEAL, CREAM, [{ kind: 'box', color: '#e0a33a' }, { kind: 'pot', color: TERRA }, { kind: 'box', color: '#7fae8a' }, { kind: 'tall', color: '#2f6f7a' }]);
    stall(-13.6, 6.4, TERRA, CREAM, [{ kind: 'pot', color: '#d18a58' }, { kind: 'box', color: '#c9583a' }, { kind: 'tall', color: '#e0a33a' }]);

    // ---- Plaza well (centre -1.5, 1.5) ----
    b.cyl(1.5, 1.62, 0.85, 9, '#cdb08a', -1.5, 0.42, 1.5);
    b.cyl(1.18, 1.18, 0.12, 9, '#2f4a4a', -1.5, 0.86, 1.5);
    b.beam(-2.6, 0.8, 1.5, -2.6, 3.1, 1.5, 0.15, WOOD);
    b.beam(-0.4, 0.8, 1.5, -0.4, 3.1, 1.5, 0.15, WOOD);
    b.beam(-2.72, 2.75, 1.5, -0.28, 2.75, 1.5, 0.14, WOOD_D);
    b.box(0.98, 0.09, 2.7, TERRA, -1.92, 3.28, 1.5, 0, 0, 0.62);
    b.box(0.98, 0.09, 2.7, '#b34d33', -1.08, 3.28, 1.5, 0, 0, -0.62);
    b.cyl(0.26, 0.21, 0.36, 7, '#8a5a3a', -1.2, 0.98, 2.1);

    // ---- Entry gateway (centre 0.5, 16.5) ----
    for (const px of [-2.0, 3.0]) {
      b.box(1.35, 0.5, 1.35, TRIM, px, 0.25, 16.5);
      b.box(1.05, 3.0, 1.05, ADOBE, px, 2.0, 16.5);
      b.box(1.38, 0.22, 1.38, ROOF, px, 3.6, 16.5);
    }
    b.box(6.4, 0.5, 0.68, WOOD, 0.5, 3.86, 16.5);
    b.box(0.4, 0.72, 0.8, WOOD_D, -2.95, 3.86, 16.5);
    b.box(0.4, 0.72, 0.8, WOOD_D, 3.95, 3.86, 16.5);
    for (const px of [-1.4, 0.5, 2.4]) b.box(0.15, 0.5, 0.15, WOOD_D, px, 4.34, 16.5);
    b.box(2.2, 0.62, 0.14, '#d9b078', 0.5, 3.18, 16.2);
    b.beam(-0.35, 3.5, 16.2, -0.35, 3.76, 16.2, 0.05, '#4a3a2e');
    b.beam(1.35, 3.5, 16.2, 1.35, 3.76, 16.2, 0.05, '#4a3a2e');

    // ---- Low adobe perimeter walls ----
    for (const [wx, wz, ww, wd] of [[-10.8, 16.0, 6.2, 0.45], [10.8, 16.0, 4.4, 0.45], [16.3, 4.0, 0.45, 5.0], [-17.0, -8.0, 0.45, 4.6]]) {
      b.box(ww, 0.85, wd, ADOBE_D, wx, 0.42, wz);
      b.box(ww + 0.18, 0.15, wd + 0.16, '#c99567', wx, 0.92, wz);
    }

    // ---- Props: barrels, crates, clay pots ----
    for (const [bx, bz] of [[14.7, -1.9], [15.55, -1.45], [14.95, -0.85]]) {
      b.cyl(0.42, 0.45, 1.05, 8, '#8a5a3a', bx, 0.52, bz);
      b.cyl(0.46, 0.46, 0.12, 8, '#4a3a2e', bx, 0.34, bz);
      b.cyl(0.46, 0.46, 0.12, 8, '#4a3a2e', bx, 0.78, bz);
    }
    b.box(0.92, 0.92, 0.92, '#a8754a', 4.9, 0.46, -9.8, 0, 0.2, 0);
    b.box(0.74, 0.74, 0.74, '#b98558', 5.7, 0.37, -9.5, 0, 0.6, 0);
    b.box(0.68, 0.68, 0.68, '#c7915f', 5.05, 1.2, -9.7, 0, -0.2, 0);
    const pots = [[-0.6, 5.2, '#b96a45'], [-11.2, 9.6, '#d18a58'], [4.2, 3.2, '#a85a3a'], [-8.6, 11.0, '#b96a45'], [12.4, 0.4, '#d18a58']];
    for (const [px, pz, pc] of pots) {
      b.cyl(0.36, 0.26, 0.62, 7, pc, px, 0.31, pz);
      b.cyl(0.16, 0.2, 0.34, 7, pc, px, 0.76, pz);
      b.cyl(0.24, 0.24, 0.09, 7, '#8a4a34', px, 0.95, pz);
    }

    // ---- Bunting rope (flags are a separate double-sided mesh) ----
    const flagPos = [], flagCol = [];
    const flagTones = ['#c9583a', '#f4e4c3', '#2f9a9a', '#e6b24a', '#f4e4c3'];
    function bunting(ax, ay, az, bx, by, bz, sag, count) {
      const at = (t) => [ax + (bx - ax) * t, ay + (by - ay) * t - sag * 4 * t * (1 - t), az + (bz - az) * t];
      const N = count * 2;
      let prev = at(0);
      for (let i = 1; i <= N; i++) {
        const cur = at(i / N);
        b.beam(prev[0], prev[1], prev[2], cur[0], cur[1], cur[2], 0.045, '#6b5544');
        prev = cur;
      }
      for (let k = 0; k < count; k++) {
        const p0 = at((k + 0.12) / count), p1 = at((k + 0.88) / count), pm = at((k + 0.5) / count);
        const apex = [pm[0], pm[1] - 0.62, pm[2]];
        const tri = [...p0, ...apex, ...p1];
        flagPos.push(...tri);
        const c = new THREE.Color(flagTones[k % flagTones.length]);
        for (let j = 0; j < 3; j++) flagCol.push(c.r, c.g, c.b);
      }
    }
    bunting(4.9, 8.5, 10.8, -6.5, 6.8, -2.7, 1.5, 15);
    bunting(6.9, 4.5, -3.6, -2.0, 5.7, -0.6, 0.95, 13);
    bunting(-12.4, 5.7, -0.6, -13.4, 3.35, 6.3, 0.7, 9);

    const mesh = b.mesh('outpost-buildings', vcMat, true, true);
    outpost.add(mesh);

    const buntingGeo = new THREE.BufferGeometry();
    buntingGeo.setAttribute('position', new THREE.Float32BufferAttribute(flagPos, 3));
    buntingGeo.setAttribute('color', new THREE.Float32BufferAttribute(flagCol, 3));
    buntingGeo.computeVertexNormals();
    const buntingMesh = new THREE.Mesh(buntingGeo, vcMatDS);
    buntingMesh.name = 'outpost-bunting';
    buntingMesh.castShadow = true;
    outpost.add(buntingMesh);
  }
  group.add(kit.createSandPatch(P.outpost.x, P.outpost.z, 21, '#d3a56a', 21));
  group.add(kit.createSandPatch(P.outpost.x + 8, P.outpost.z + 9, 9.5, '#dcb078', 22));

  // Animated flag on the outpost watchtower (local coords inside outpost group)
  const flagPivots = [];
  {
    const pivot = new THREE.Group();
    pivot.position.set(7, 11.88, 11.5);
    const flag = createFlagMesh('#c9583a', '#f4e4c3', 1.55, 0.86);
    pivot.add(flag);
    outpost.add(pivot);
    flagPivots.push({ pivot, base: -0.5, phase: 0.4, speed: 3.0 });
  }

  // -------------------------------------------------------------------------
  // 3. Oasis (pool, reeds, palms, deck)
  // -------------------------------------------------------------------------
  const oasis = new THREE.Group();
  oasis.name = 'oasis';
  oasis.position.set(P.oasis.x, 0, P.oasis.z);
  group.add(oasis);
  {
    const wp = createBuilder();
    addFlatDisc(wp, 0, 0, 11.3, 13, 0.016, '#c59a63', 0.055, 41);
    addFlatDisc(wp, 0, 0, 10.0, 12, 0.032, '#7fd0c4', 0.065, 42);
    addFlatDisc(wp, 0.1, 0.1, 8.9, 12, 0.044, '#46b5ad', 0.055, 43);
    addFlatDisc(wp, -0.1, 0.2, 7.3, 11, 0.056, '#2c9896', 0.05, 44);
    addFlatDisc(wp, 2.3, 1.6, 1.45, 7, 0.068, '#e0bb82', 0.16, 45);
    addFlatDisc(wp, -2.7, -2.1, 1.05, 7, 0.068, '#e0bb82', 0.16, 46);
    addFlatDisc(wp, -3.8, -1.6, 0.62, 6, 0.068, '#d9b177', 0.16, 47);
    addFlatDisc(wp, 0.6, 0.4, 0.7, 6, 0.07, '#8fe0d5', 0.2, 48);
    addFlatDisc(wp, -1.4, 2.4, 0.5, 6, 0.072, '#8fe0d5', 0.2, 49);
    const pool = wp.mesh('oasis-pool', vcMatDS, false, true);
    oasis.add(pool);

    // Small wooden deck on the north-east shore
    const db = createBuilder();
    const WOOD = '#a8754a', WOOD_D = '#7a5234';
    for (let k = 0; k < 4; k++) db.box(3.3, 0.13, 0.55, k % 2 ? '#9a6b45' : WOOD, 5.1, 0.16, -8.9 + k * 0.56);
    for (let k = 0; k < 3; k++) db.box(0.55, 0.13, 1.9, k % 2 ? WOOD : '#9a6b45', 3.75 + k * 0.56, 0.16, -7.0);
    for (const [px, pz, ph] of [[6.55, -8.75, 1.15], [3.65, -8.75, 1.15], [3.65, -6.2, 1.0], [6.55, -6.2, 1.0]]) {
      db.cyl(0.11, 0.13, ph, 6, WOOD_D, px, ph / 2, pz);
    }
    db.beam(6.55, 1.12, -8.75, 3.65, 1.12, -8.75, 0.09, '#8a5a3a');
    db.beam(6.55, 0.95, -6.2, 3.65, 0.95, -6.2, 0.09, '#8a5a3a');
    // shore boulders
    const shoreRocks = [[-8.7, 4.4, 1.8, '#b97249'], [-6.4, -7.5, 1.5, '#a8603d'], [8.9, 3.2, 1.9, '#c27b50'], [0.4, 9.9, 1.3, '#b56a44'], [-2.2, -9.8, 1.2, '#c27b50']];
    shoreRocks.forEach(([rx, rz, rs, rc], i) => {
      db.add(rockGeo(1, 0.26, 60 + i), rc, rx, rs * 0.35, rz, 0, i * 1.3, 0, rs, rs * 0.68, rs * 0.9);
    });
    oasis.add(db.mesh('oasis-deck', vcMat, true, true));

    // Palms around the shore
    const palmDefs = [
      [15, 14.6, 6.4], [48, 16.4, 5.7], [92, 13.2, 7.2], [126, 12.0, 6.1], [160, 15.2, 6.8],
      [195, 13.4, 5.8], [228, 12.3, 6.6], [262, 15.4, 6.2], [282, 14.0, 5.6], [332, 16.0, 5.5], [355, 11.9, 6.0],
    ];
    for (const [degA, rad, height] of palmDefs) {
      const a = (degA * Math.PI) / 180;
      const palm = kit.createPalm(rand, height, {
        trunk: '#a67a52',
        tones: ['#3f9a4d', '#4cab59', '#358c46', '#57b35f'],
        leafCount: 9,
      });
      palm.position.set(Math.cos(a) * rad, 0, Math.sin(a) * rad);
      palm.rotation.y = rand() * TAU;
      palm.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      oasis.add(palm);
    }
  }
  // Water glint ring (animated)
  const glintMat = new THREE.MeshBasicMaterial({ color: '#e8fbf5', transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide });
  const glint = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.45, 16), glintMat);
  glint.rotation.x = -Math.PI / 2;
  glint.position.set(-0.4, 0.086, 0.3);
  glint.name = 'oasis-glint';
  oasis.add(glint);
  group.add(kit.createSandPatch(P.oasis.x, P.oasis.z, 19.6, '#d5a96c', 51));
  group.add(kit.createSandPatch(P.oasis.x - 7, P.oasis.z - 8, 8.2, '#deae74', 52));

  // -------------------------------------------------------------------------
  // 4. Rock Arch
  // -------------------------------------------------------------------------
  {
    const archGroup = new THREE.Group();
    archGroup.name = 'rock-arch';
    archGroup.position.set(P.arch.x, 0, P.arch.z);
    archGroup.rotation.y = 0.55;
    group.add(archGroup);

    const W = 8.6, H0 = 5.0, T = 4.5;
    const shape = new THREE.Shape();
    shape.moveTo(-W, 0);
    shape.lineTo(-W, H0);
    shape.absarc(0, H0, W, Math.PI, 0, true);
    shape.lineTo(W, 0);
    shape.lineTo(T, 0);
    shape.lineTo(T, H0);
    shape.absarc(0, H0, T, 0, Math.PI, false);
    shape.lineTo(-T, 0);
    shape.closePath();
    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: 5.0, bevelEnabled: true, bevelThickness: 0.55, bevelSize: 0.6, bevelSegments: 1, curveSegments: 5,
    });
    extrude.translate(0, 0, -2.5);
    const archGeo = paintFaces(extrude, { top: '#e2a474', mid: '#c87749', dark: '#a65a36', seed: 17, topNy: 0.5, darkNy: 0.15 });
    const archMesh = new THREE.Mesh(archGeo, vcMat);
    archMesh.position.y = -0.35;
    archMesh.scale.set(0.96, 0.94, 1);
    archMesh.rotation.y = 0.22;
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    archMesh.name = 'stone-arch';
    archGroup.add(archMesh);

    const rb = createBuilder();
    const archRocks = [
      [-9.3, 1.2, 0.6, 3.2, 2.5, 3.0, '#b56a44'], [9.0, 1.4, -0.8, 3.4, 2.8, 3.1, '#c2784d'],
      [-7.0, 0.5, 3.2, 1.8, 1.3, 1.6, '#a75f3d'], [7.3, 0.45, 2.9, 1.7, 1.2, 1.5, '#b97249'],
      [-8.2, 0.4, -3.0, 1.9, 1.1, 1.7, '#c98458'], [8.1, 0.5, -3.2, 1.6, 1.2, 1.5, '#a75f3d'],
      [0.0, 0.3, 3.6, 1.2, 0.8, 1.0, '#b56a44'], [-3.4, 0.3, 3.8, 0.95, 0.7, 0.9, '#c27b50'],
      [11.4, 0.4, 1.8, 1.4, 1.0, 1.3, '#b56a44'], [-11.0, 0.35, -2.2, 1.3, 0.9, 1.2, '#c2784d'],
    ];
    archRocks.forEach(([x, y, z, sx, sy, sz, col], i) => {
      rb.add(rockGeo(1, 0.28, 80 + i), col, x, y, z, 0, i * 0.9, 0, sx, sy, sz);
    });
    archGroup.add(rb.mesh('arch-rubble', vcMat, true, true));
  }

  // -------------------------------------------------------------------------
  // 5. Windmill Ranch (windmill + tank + trough + corral)
  // -------------------------------------------------------------------------
  const ranch = new THREE.Group();
  ranch.name = 'windmill-ranch';
  ranch.position.set(P.ranch.x, 0, P.ranch.z);
  ranch.rotation.y = 0.1;
  group.add(ranch);
  let windmillRotor = null;
  {
    const b = createBuilder();
    const WOOD = '#8a6242', WOOD_D = '#6e4c32', WOOD_L = '#9a7248';

    // Lattice tower (4 legs, rings, X braces)
    const legBase = 1.65, legTop = 0.55, towerH = 10.8;
    const wAt = (y) => legBase + (legTop - legBase) * (y / towerH);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.beam(sx * legBase, 0, sz * legBase, sx * legTop, towerH, sz * legTop, 0.17, WOOD);
    }
    for (const ry of [2.7, 5.4, 8.1]) {
      const w = wAt(ry);
      for (const s of [-1, 1]) {
        b.beam(-w, ry, s * w, w, ry, s * w, 0.09, WOOD_D);
        b.beam(s * w, ry, -w, s * w, ry, w, 0.09, WOOD_D);
      }
    }
    const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (const [y0, y1] of [[0.15, 2.7], [2.7, 5.4], [5.4, 8.1]]) {
      for (let i = 0; i < 4; i++) {
        const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
        b.beam(ax * wAt(y0), y0, az * wAt(y0), bx * wAt(y1), y1, bz * wAt(y1), 0.06, WOOD_D);
        b.beam(bx * wAt(y0), y0, bz * wAt(y0), ax * wAt(y1), y1, az * wAt(y1), 0.06, WOOD_D);
      }
    }
    // Platform + railing
    b.box(2.3, 0.2, 2.3, WOOD, 0, 10.9, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.08, 0.78, 0.08, WOOD_D, sx * 1.02, 11.38, sz * 1.02);
    for (const s of [-1, 1]) {
      b.beam(-1.02, 11.75, s * 1.02, 1.02, 11.75, s * 1.02, 0.07, WOOD_L);
      b.beam(s * 1.02, 11.75, -1.02, s * 1.02, 11.75, 1.02, 0.07, WOOD_L);
    }
    // Head + tail vane
    const YR = 12.2;
    b.box(0.72, 0.62, 1.35, WOOD_D, 0, YR, 0.25);
    b.beam(0, YR, -0.35, 0, YR, -2.65, 0.12, WOOD);
    b.box(0.09, 1.15, 1.65, '#c9583a', 0, YR + 0.05, -3.3);
    b.box(0.12, 0.34, 1.2, '#f4e4c3', 0, YR + 0.05, -3.45);
    b.cyl(0.2, 0.24, 0.5, 8, '#4a3a2e', 0, YR, 0.85, Math.PI / 2);

    // Water tank on stilts (local -6.2, 4.0)
    const TX = -6.2, TZ = 4.0;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.16, 1.6, 0.16, WOOD_D, TX + sx * 1.25, 0.8, TZ + sz * 1.25);
    b.cyl(1.62, 1.68, 2.5, 10, '#9a6b45', TX, 2.75, TZ);
    for (const hy of [1.95, 2.85, 3.8]) b.cyl(1.72, 1.72, 0.15, 10, '#5a4636', TX, hy, TZ);
    b.cone(2.05, 0.95, 10, WOOD, TX, 4.48, TZ);
    b.beam(TX + 1.5, 2.1, TZ - 0.6, TX + 3.0, 1.25, TZ - 1.8, 0.14, WOOD_D);

    // Trough (local -4.0, -1.6)
    b.box(3.2, 0.62, 1.15, '#9a6b45', -4.0, 0.56, -1.6);
    b.box(2.85, 0.3, 0.82, '#45b3b0', -4.0, 0.68, -1.6);
    b.box(3.34, 0.12, 0.14, WOOD_D, -4.0, 0.9, -1.08);
    b.box(3.34, 0.12, 0.14, WOOD_D, -4.0, 0.9, -2.12);

    // Corral (local 8.4, 2.4)
    const CX = 8.4, CZ = 2.4, RX = 5.3, RZ = 4.0, NP = 14;
    const ring = [];
    for (let k = 0; k < NP; k++) {
      const a = (k / NP) * TAU;
      ring.push([CX + Math.cos(a) * RX, CZ + Math.sin(a) * RZ]);
    }
    for (let k = 0; k < NP; k++) {
      const [px, pz] = ring[k];
      b.box(0.2, 1.35, 0.2, WOOD, px, 0.67, pz, 0, -k * 0.4, 0);
    }
    for (let k = 0; k < NP; k++) {
      if (k === 7) continue; // gate gap on the east side? open toward the windmill (west)
      const [ax, az] = ring[k], [bx, bz] = ring[(k + 1) % NP];
      b.beam(ax, 0.58, az, bx, 0.58, bz, 0.075, WOOD_L);
      b.beam(ax, 1.05, az, bx, 1.05, bz, 0.075, WOOD_L);
    }
    // Gate leaning open
    b.beam(ring[7][0], 0.25, ring[7][1], ring[7][0] + 1.6, 1.15, ring[7][1] + 1.5, 0.09, WOOD_L);
    b.beam(ring[7][0], 0.95, ring[7][1], ring[7][0] + 1.7, 0.95, ring[7][1] + 1.6, 0.08, WOOD_L);

    // Hay bales, barrels, crates
    const hay = [[4.6, -2.2, 0.35], [5.6, -2.7, -0.2], [5.0, -1.1, 1.0]];
    for (const [hx, hz, hry] of hay) {
      b.cyl(0.62, 0.62, 1.1, 9, '#d9b45a', hx, 0.62, hz, 0, hry, Math.PI / 2);
      b.cyl(0.635, 0.635, 0.1, 9, '#b8933f', hx + Math.cos(hry + Math.PI / 2) * 0.0, 0.62, hz, 0, hry, Math.PI / 2);
    }
    b.cyl(0.42, 0.45, 1.05, 8, '#8a5a3a', 2.3, 0.52, 3.4);
    b.cyl(0.46, 0.46, 0.12, 8, '#4a3a2e', 2.3, 0.78, 3.4);
    b.cyl(0.42, 0.45, 1.05, 8, '#8a5a3a', 3.1, 0.52, 2.9);
    b.box(0.85, 0.85, 0.85, '#a8754a', 2.4, 0.43, 2.1, 0, 0.3, 0);

    ranch.add(b.mesh('ranch-static', vcMat, true, true));

    // Rotor (animated)
    const rbt = createBuilder();
    rbt.cyl(0.3, 0.3, 0.6, 8, '#4a3a2e', 0, 0, 0, Math.PI / 2, 0, 0);
    const NB = 16;
    for (let k = 0; k < NB; k++) {
      const a = (k / NB) * TAU;
      const bladeGeo = new THREE.BoxGeometry(0.48, 2.9, 0.07);
      const qz = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), a - Math.PI / 2);
      const qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.46);
      const q = qz.multiply(qy);
      rbt.add(bladeGeo, k % 2 === 0 ? '#d8cbb4' : '#c2ae8c', Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0, 0, 0, 0, 1, 1, 1, q);
    }
    rbt.add(new THREE.TorusGeometry(3.2, 0.06, 4, 18), '#8a7a62', 0, 0, 0.05);
    windmillRotor = rbt.mesh('windmill-rotor', vcMat, true, false);
    windmillRotor.position.set(0, YR, 1.15);
    ranch.add(windmillRotor);
  }

  // -------------------------------------------------------------------------
  // 6. Leviathan Skeleton
  // -------------------------------------------------------------------------
  const skeletonGroup = new THREE.Group();
  skeletonGroup.name = 'leviathan-skeleton';
  skeletonGroup.position.set(P.skeleton.x, 0, P.skeleton.z);
  skeletonGroup.rotation.y = 0.42;
  group.add(skeletonGroup);
  {
    const b = createBuilder();
    const BONE = '#efe4cb', BONE_D = '#e0d2b4', BONE_L = '#f7efdc', DARK = '#3a2c22';
    // Skull
    b.ico(1.45, BONE, -7.0, 0.98, 0, 1.18, 0.86, 0.96);
    b.box(2.1, 0.86, 1.06, BONE_D, -9.0, 0.62, 0);
    b.box(0.6, 0.52, 0.78, BONE, -10.1, 0.45, 0);
    b.box(1.3, 0.3, 1.55, BONE_L, -7.35, 1.56, 0);
    b.ico(0.3, DARK, -7.55, 1.08, 1.08);
    b.ico(0.3, DARK, -7.55, 1.08, -1.08);
    b.box(0.16, 0.14, 0.2, DARK, -10.35, 0.5, 0.2);
    b.box(0.16, 0.14, 0.2, DARK, -10.35, 0.5, -0.2);
    for (const [tx, tz] of [[-9.4, 0.4], [-9.4, -0.4], [-8.8, 0.42], [-8.8, -0.42], [-8.2, 0.4], [-8.2, -0.4]]) {
      b.box(0.18, 0.28, 0.16, '#faf4e4', tx, 0.17, tz);
    }
    // Horns
    for (const s of [-1, 1]) {
      b.beam(-6.7, 1.45, s * 0.95, -5.9, 2.08, s * 2.3, 0.34, BONE_D);
      b.beam(-5.9, 2.08, s * 2.3, -4.45, 2.3, s * 3.12, 0.21, BONE);
      b.beam(-4.45, 2.3, s * 3.12, -3.5, 2.2, s * 3.28, 0.1, BONE_L);
    }
    // Spine
    const yc = (x) => 0.55 + 1.15 * Math.pow(Math.cos((x / 5.6) * Math.PI / 2), 2);
    const zc = (x) => 0.34 * Math.sin(x * 0.55);
    const spineX = [];
    for (let x = -4.5; x <= 4.75; x += 1.03) spineX.push(x);
    spineX.forEach((x, i) => {
      b.box(0.72, 0.42, 0.86, i % 2 === 0 ? BONE : BONE_D, x, yc(x), zc(x));
      if (i % 2 === 0) b.box(0.24, 0.48, 0.3, BONE_D, x, yc(x) + 0.38, zc(x));
    });
    // Ribs
    const ribX = [-4.0, -2.9, -1.8, -0.7, 0.4, 1.5, 2.6, 3.6, 4.4];
    ribX.forEach((xr, idx) => {
      const sf = 0.72 + 0.28 * Math.cos((xr / 4.8) * (Math.PI / 2));
      const y0 = yc(xr) - 0.08;
      const z0 = zc(xr);
      for (const s of [-1, 1]) {
        const p1 = [xr, y0 - 0.45 * sf, z0 + s * (1.5 * sf + 0.18)];
        const p2 = [xr, Math.max(0.42, y0 - 1.28 * sf), z0 + s * (2.0 * sf + 0.14)];
        const p3 = [xr, 0.16, z0 + s * (1.45 * sf + 0.1)];
        b.beam(xr, y0, z0 + s * 0.22, p1[0], p1[1], p1[2], 0.2, idx % 2 ? BONE : BONE_D);
        b.beam(p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], 0.17, BONE);
        b.beam(p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], 0.13, BONE_D);
      }
    });
    // Shoulder blades
    for (const s of [-1, 1]) {
      b.ico(0.95, BONE_D, -4.7, 0.85, s * 1.55, 0.5, 0.95, 0.35, s * 0.2);
    }
    // Loose bones
    b.beam(5.7, 0.14, -1.5, 6.9, 0.14, -0.8, 0.18, BONE);
    b.beam(6.1, 0.12, 1.3, 7.2, 0.12, 1.8, 0.16, BONE_D);
    b.beam(-3.2, 0.12, -3.3, -2.1, 0.12, -3.7, 0.16, BONE);
    b.ico(0.42, BONE, 7.0, 0.2, -1.8, 1.0, 0.8, 1.0);
    skeletonGroup.add(b.mesh('skeleton-bones', vcMat, true, true));
  }
  group.add(kit.createSandPatch(P.skeleton.x, P.skeleton.z, 10.5, '#d6aa70', 61));
  group.add(kit.createSandPatch(P.skeleton.x - 2, P.skeleton.z - 1.5, 6.8, '#deb47c', 62));

  // -------------------------------------------------------------------------
  // 7. Gold Mine Adit (rock outcrop, timber portal, cart & rails)
  // -------------------------------------------------------------------------
  const mineGroup = new THREE.Group();
  mineGroup.name = 'gold-mine';
  mineGroup.position.set(P.mine.x, 0, P.mine.z);
  mineGroup.rotation.y = 0.12;
  group.add(mineGroup);
  {
    const b = createBuilder();
    const ROCK = '#b56a44', ROCK_L = '#c98458', ROCK_D = '#a35f3d';
    const rockParts = [
      [-5.4, 1.9, -4.4, 4.0, 3.7, 3.4, ROCK_D], [0.2, 2.7, -5.0, 4.5, 4.9, 3.6, ROCK_L], [5.4, 2.3, -4.2, 4.0, 4.1, 3.4, ROCK],
      [-3.2, 4.5, -5.2, 3.2, 2.9, 2.8, ROCK_L], [3.2, 4.8, -5.4, 3.3, 3.1, 2.8, ROCK],
      [-6.2, 1.1, 0.8, 2.4, 2.2, 2.6, ROCK], [5.9, 1.2, 0.5, 2.5, 2.4, 2.6, ROCK_L],
      [-2.7, 1.9, 0.5, 2.0, 2.6, 2.3, ROCK_D], [2.8, 1.9, 0.5, 2.0, 2.6, 2.3, ROCK],
      [0.0, 3.95, 0.35, 3.5, 1.85, 2.5, ROCK_L],
      [-7.0, 0.5, 3.8, 1.5, 1.2, 1.5, ROCK_D], [6.4, 0.5, 3.4, 1.6, 1.3, 1.6, ROCK],
      [-3.6, 0.4, 4.8, 1.1, 0.8, 1.0, ROCK_L], [4.2, 0.35, 4.4, 1.0, 0.8, 1.0, ROCK_D],
    ];
    rockParts.forEach(([x, y, z, sx, sy, sz, col], i) => {
      b.add(rockGeo(1, 0.28, 120 + i), col, x, y, z, 0, i * 1.1, 0, sx, sy, sz);
    });
    // Dark adit opening
    b.box(2.9, 2.86, 1.4, '#1f1713', 0, 1.43, 0.5);
    // Timber portal frame
    const WOOD = '#7a5234', WOOD_L = '#8a6242';
    b.box(0.32, 3.15, 0.32, WOOD, -1.55, 1.58, 1.72);
    b.box(0.32, 3.15, 0.32, WOOD, 1.55, 1.58, 1.72);
    b.box(4.1, 0.42, 0.46, WOOD_L, 0, 3.3, 1.72);
    b.box(0.2, 0.2, 1.6, WOOD, -1.55, 2.85, 2.35, 0.62);
    b.beam(-1.5, 2.65, 1.75, -2.05, 3.2, 1.75, 0.18, WOOD);
    b.beam(1.5, 2.65, 1.75, 2.05, 3.2, 1.75, 0.18, WOOD);
    // Rails + sleepers
    for (const sx of [-0.55, 0.55]) b.beam(sx, 0.16, 1.8, sx, 0.16, 8.6, 0.1, '#6a6660');
    for (let z = 2.3; z <= 8.2; z += 1.1) b.box(1.85, 0.1, 0.32, WOOD, 0, 0.07, z);
    // Mine cart
    b.box(1.25, 0.82, 1.85, '#7c6a60', 0, 0.86, 5.3);
    b.box(1.07, 0.2, 1.67, '#3a302a', 0, 1.28, 5.3);
    b.box(1.36, 0.12, 0.16, '#5a4a42', 0, 1.3, 6.22);
    b.box(1.36, 0.12, 0.16, '#5a4a42', 0, 1.3, 4.38);
    for (const sx of [-0.72, 0.72]) for (const sz of [-0.55, 0.55]) {
      b.cyl(0.3, 0.3, 0.16, 8, '#3a332e', sx, 0.34, 5.3 + sz, 0, 0, Math.PI / 2);
    }
    b.ico(0.3, '#e8b43a', -0.2, 1.42, 5.15);
    b.ico(0.24, '#f0c24e', 0.25, 1.4, 5.5);
    b.ico(0.26, '#8a7a70', 0.1, 1.38, 4.95);
    // Props
    b.box(0.88, 0.88, 0.88, '#a8754a', 3.1, 0.44, 3.1, 0, 0.25, 0);
    b.box(0.72, 0.72, 0.72, '#b98558', 3.7, 0.36, 2.2, 0, 0.6, 0);
    b.box(0.68, 0.68, 0.68, '#c7915f', 3.15, 1.22, 3.05, 0, -0.2, 0);
    b.cyl(0.42, 0.45, 1.05, 8, '#8a5a3a', -3.3, 0.52, 3.5);
    b.cyl(0.46, 0.46, 0.12, 8, '#4a3a2e', -3.3, 0.78, 3.5);
    for (const [gx, gz, gr] of [[2.3, 4.3, 0.3], [2.75, 4.05, 0.24], [2.05, 4.05, 0.2], [2.5, 4.55, 0.22]]) {
      b.ico(gr, gx === 2.05 ? '#d9a441' : '#e8b43a', gx, 0.2, gz);
    }
    b.beam(-2.6, 0.1, 4.6, -1.6, 0.5, 5.1, 0.08, '#8a6242');
    b.beam(-1.75, 0.62, 4.95, -1.55, 0.7, 5.3, 0.1, '#6a6660');
    mineGroup.add(b.mesh('mine-mesh', vcMat, true, true));
  }

  // -------------------------------------------------------------------------
  // 8. Fire Lookout Tower
  // -------------------------------------------------------------------------
  const lookout = new THREE.Group();
  lookout.name = 'fire-lookout';
  lookout.position.set(P.lookout.x, 0, P.lookout.z);
  lookout.rotation.y = -0.4;
  group.add(lookout);
  {
    const b = createBuilder();
    const WOOD = '#7a5234', WOOD_L = '#8a6242', WOOD_D = '#6e4c32';
    b.box(4.8, 0.9, 4.8, '#b98a62', 0, 0.45, 0);
    b.box(5.1, 0.2, 5.1, '#c79a70', 0, 0.95, 0);
    b.box(1.5, 0.35, 0.9, '#c79a70', 0, 0.18, 2.9);
    const rockParts = [[-2.9, 0.45, 2.4, 1.6, 1.0, 1.5], [2.9, 0.4, -2.5, 1.7, 1.0, 1.6], [-2.6, 0.35, -2.9, 1.4, 0.9, 1.4], [3.4, 0.35, 1.9, 1.2, 0.8, 1.2]];
    rockParts.forEach(([x, y, z, sx, sy, sz], i) => {
      b.add(rockGeo(1, 0.27, 160 + i), i % 2 ? '#b56a44' : '#c2784d', x, y, z, 0, i * 1.2, 0, sx, sy, sz);
    });
    const legB = 1.55, legT = 1.05, yB = 1.0, yT = 7.4;
    const wAt = (y) => legB + (legT - legB) * ((y - yB) / (yT - yB));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.beam(sx * legB, yB, sz * legB, sx * legT, yT, sz * legT, 0.22, WOOD);
    }
    for (const ry of [2.6, 4.8, 6.6]) {
      const w = wAt(ry);
      for (const s of [-1, 1]) {
        b.beam(-w, ry, s * w, w, ry, s * w, 0.1, WOOD_L);
        b.beam(s * w, ry, -w, s * w, ry, w, 0.1, WOOD_L);
      }
    }
    const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (const [y0, y1] of [[yB, 2.6], [2.6, 4.8], [4.8, 6.6]]) {
      for (let i = 0; i < 4; i++) {
        const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
        b.beam(ax * wAt(y0), y0, az * wAt(y0), bx * wAt(y1), y1, bz * wAt(y1), 0.07, WOOD_D);
        b.beam(bx * wAt(y0), y0, bz * wAt(y0), ax * wAt(y1), y1, az * wAt(y1), 0.07, WOOD_D);
      }
    }
    b.box(3.6, 0.24, 3.6, WOOD_L, 0, 7.52, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.1, 0.82, 0.1, WOOD, sx * 1.58, 8.0, sz * 1.58);
    for (const s of [-1, 1]) {
      b.beam(-1.58, 8.42, s * 1.58, 1.58, 8.42, s * 1.58, 0.08, WOOD_L);
      b.beam(s * 1.58, 8.42, -1.58, s * 1.58, 8.42, 1.58, 0.08, WOOD_L);
    }
    // Cabin
    b.box(2.9, 2.35, 2.9, '#e9c08c', 0, 8.83, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.2, 2.35, 0.2, WOOD, sx * 1.45, 8.83, sz * 1.45);
    const GLASS = '#35707c';
    for (const s of [-1, 1]) {
      b.box(0.72, 0.98, 0.1, '#f4e4c3', 0, 9.0, s * 1.46);
      b.box(0.86, 0.72, 0.12, GLASS, 0, 9.0, s * 1.47);
      b.box(0.1, 0.98, 0.72, '#f4e4c3', s * 1.46, 9.0, 0);
      b.box(0.12, 0.72, 0.86, GLASS, s * 1.47, 9.0, 0);
    }
    b.cone(2.6, 1.75, 4, '#c9583a', 0, 10.88, 0, 0, Math.PI / 4, 0);
    b.box(0.86, 0.7, 0.86, '#f4e4c3', 0, 12.05, 0);
    b.cone(0.8, 0.68, 4, '#c9583a', 0, 12.74, 0, 0, Math.PI / 4, 0);
    b.cyl(0.05, 0.05, 2.2, 6, '#5a4636', 0, 14.12, 0);
    b.ico(0.13, '#e6b24a', 0, 15.26, 0);
    addLadder(b, 2.18, 0.1, 0, 1.66, 7.55, 0, 0.78, 8, WOOD, WOOD_D);
    lookout.add(b.mesh('lookout-mesh', vcMat, true, true));

    const pivot = new THREE.Group();
    pivot.position.set(0, 14.98, 0);
    const flag = createFlagMesh('#2f9a9a', '#f4e4c3', 1.45, 0.8);
    pivot.add(flag);
    lookout.add(pivot);
    flagPivots.push({ pivot, base: -0.6, phase: 2.3, speed: 3.5 });
  }

  // -------------------------------------------------------------------------
  // 9. Infield Adobe Ruin
  // -------------------------------------------------------------------------
  const ruin = new THREE.Group();
  ruin.name = 'adobe-ruin';
  ruin.position.set(P.ruin.x, 0, P.ruin.z);
  ruin.rotation.y = 0.25;
  group.add(ruin);
  {
    const b = createBuilder();
    const ADOBE = '#dcae7a', ADOBE_D = '#c99567', TRIM = '#c7915f';
    // Back wall (along x) with broken top pieces
    b.box(5.4, 1.55, 0.52, ADOBE, 0, 0.78, -2.2);
    b.box(2.1, 0.8, 0.52, ADOBE, -1.5, 1.95, -2.2);
    b.box(1.2, 0.5, 0.52, ADOBE_D, 1.9, 1.8, -2.2);
    b.box(5.6, 0.28, 0.7, TRIM, 0, 0.14, -2.2);
    // East wall (along z) taller fragment
    b.box(0.52, 2.15, 4.3, ADOBE_D, 2.6, 1.08, 0.05);
    b.box(0.52, 0.55, 1.5, ADOBE, 2.6, 2.42, -0.8);
    // Front low broken wall
    b.box(2.9, 0.82, 0.52, ADOBE, -1.2, 0.41, 2.3);
    b.box(1.0, 0.45, 0.52, ADOBE_D, -2.15, 1.03, 2.3);
    // West fragment
    b.box(0.52, 1.15, 2.7, ADOBE_D, -2.5, 0.58, 0.55);
    // Doorway arch stub
    b.box(0.6, 1.9, 0.6, ADOBE, 0.55, 0.95, 2.15);
    b.box(0.6, 1.9, 0.6, ADOBE_D, 2.15, 0.95, 2.15);
    b.box(2.2, 0.5, 0.6, ADOBE, 1.35, 2.05, 2.15);
    // window slit in back wall
    b.box(0.55, 0.85, 0.56, '#4a3a2e', 0.6, 1.0, -2.2);
    // Fallen beam + rubble
    b.beam(-1.9, 0.25, -1.2, 1.4, 1.35, -0.3, 0.18, '#7a5234');
    b.beam(0.4, 0.14, 0.9, 2.0, 0.14, 1.5, 0.16, '#8a6242');
    const rubble = [[-0.6, 0.3, 0.5, 0.8], [1.3, 0.25, 1.0, 0.65], [-2.0, 0.25, 1.6, 0.6], [0.2, 0.25, 3.0, 0.7]];
    rubble.forEach(([x, y, z, s], i) => {
      b.add(rockGeo(1, 0.26, 200 + i), i % 2 ? '#cda074' : '#c58f5e', x, y, z, 0, i * 1.2, 0, s, s * 0.7, s * 0.9);
    });
    ruin.add(b.mesh('ruin-mesh', vcMat, true, true));
  }

  // -------------------------------------------------------------------------
  // 10. "Cactus Canyon" Roadside Sign
  // -------------------------------------------------------------------------
  const sign = new THREE.Group();
  sign.name = 'canyon-sign';
  sign.position.set(P.sign.x, 0, P.sign.z);
  sign.rotation.y = Math.PI + 0.42;
  group.add(sign);
  {
    const b = createBuilder();
    const WOOD = '#7a5234', WOOD_L = '#cfa06a';
    b.box(0.24, 3.4, 0.24, WOOD, -2.4, 1.7, 0);
    b.box(0.24, 3.4, 0.24, WOOD, 2.4, 1.7, 0);
    b.box(0.16, 2.6, 0.16, WOOD, -1.3, 1.3, -0.32, 0, 0, 0.3);
    b.box(0.16, 2.6, 0.16, WOOD, 1.3, 1.3, -0.32, 0, 0, -0.3);
    b.box(5.8, 2.2, 0.24, WOOD_L, 0, 3.2, 0.12);
    b.box(6.1, 0.22, 0.3, WOOD, 0, 4.32, 0.14);
    b.box(6.1, 0.22, 0.3, WOOD, 0, 2.08, 0.14);
    b.box(0.22, 2.24, 0.3, WOOD, -2.96, 3.2, 0.14);
    b.box(0.22, 2.24, 0.3, WOOD, 2.96, 3.2, 0.14);
    // Painted motif on the front (+z)
    b.cyl(0.42, 0.42, 0.1, 10, '#e8b43a', 1.95, 3.72, 0.27, Math.PI / 2, 0, 0);
    b.box(1.5, 0.5, 0.1, '#b5653f', 1.55, 2.72, 0.27);
    b.box(0.85, 0.34, 0.1, '#c97849', 2.45, 2.85, 0.27);
    b.box(0.7, 0.3, 0.1, '#b5653f', 0.85, 2.9, 0.27);
    // Painted saguaro
    b.box(0.32, 1.3, 0.1, '#3f7a49', -1.6, 3.05, 0.27);
    b.box(0.56, 0.25, 0.1, '#3f7a49', -1.87, 2.95, 0.27);
    b.box(0.25, 0.62, 0.1, '#3f7a49', -2.08, 3.2, 0.27);
    b.box(0.5, 0.25, 0.1, '#4a8a52', -1.36, 3.3, 0.27);
    b.box(0.25, 0.5, 0.1, '#4a8a52', -1.16, 3.48, 0.27);
    b.box(5.4, 0.17, 0.1, '#c9583a', 0, 2.24, 0.27);
    b.box(2.6, 0.14, 0.1, '#f4e4c3', -1.2, 2.5, 0.27);
    // Base rocks
    b.add(rockGeo(1, 0.26, 230), '#b56a44', 2.6, 0.3, 0.7, 0, 0.5, 0, 0.9, 0.7, 0.8);
    b.add(rockGeo(1, 0.26, 231), '#c27b50', -2.55, 0.26, 0.75, 0, 0.5, 0, 0.8, 0.62, 0.75);
    b.add(rockGeo(1, 0.26, 232), '#a8603d', 0.4, 0.2, 0.9, 0, 0.5, 0, 0.6, 0.5, 0.6);
    sign.add(b.mesh('sign-mesh', vcMat, true, true));
  }

  // -------------------------------------------------------------------------
  // 11. Layered red mesas on the backdrop (east, north, west, south)
  // -------------------------------------------------------------------------
  function createMesa(radius, height, seed) {
    const b = createBuilder();
    function tier(rt, rb, h, yBase, sides, s, mid, top, dark, rot) {
      const g0 = lumpyCylinder(rt, rb, h, sides, s, 0.09, rot);
      g0.translate(0, yBase + h / 2, 0);
      const g = paintFaces(g0, { top, mid, dark, seed: s, topNy: 0.72, darkNy: -0.3 });
      b.addColored(g);
    }
    tier(radius * 0.9, radius * 1.06, height * 0.22, 0, 10, seed + 0.1, '#c4744c', '#d08a5c', '#9a5a3c', seed);
    tier(radius * 0.7, radius * 0.87, height * 0.42, height * 0.2, 9, seed + 0.5, '#c87247', '#d68b59', '#9f5a3a', seed * 1.7);
    tier(radius * 0.45, radius * 0.65, height * 0.3, height * 0.62, 8, seed + 1.1, '#d27f4f', '#e0a06e', '#a96240', seed * 2.3);
    tier(radius * 0.35, radius * 0.43, height * 0.09, height * 0.92, 7, seed + 1.9, '#d9935f', '#e6b07c', '#b06a45', seed * 3.1);
    // Hoodoo spires around the base
    const spires = [
      [radius * 0.74, radius * 0.24, radius * 0.15, height * 0.42, '#c87247'],
      [-radius * 0.62, -radius * 0.58, radius * 0.12, height * 0.34, '#c07046'],
      [-radius * 0.45, radius * 0.7, radius * 0.09, height * 0.26, '#cf7c4e'],
    ];
    spires.forEach(([sx, sz, sr, sh, scol], i) => {
      tier(sr * 0.72, sr * 1.05, sh * 0.55, 0, 7, seed + 4 + i, scol, '#d9915f', '#9f5a3a', seed + i);
      tier(sr * 0.5, sr * 0.8, sh * 0.45, sh * 0.55, 6, seed + 7 + i, '#d68b59', '#e2a672', '#a96240', seed * 1.3 + i);
    });
    return b.mesh('mesa', vcMat, true, true);
  }
  const mesaDefs = [
    [196, -14, 22, 36, 3],
    [158, -108, 18, 28, 5],
    [48, -196, 21, 32, 7],
    [-92, -192, 18, 26, 9],
    [-224, -122, 18, 30, 11],
    [-246, 34, 16, 24, 13],
    [-112, 172, 19, 30, 15],
    [72, 198, 19, 27, 17],
    [172, 186, 14, 23, 19],
  ];
  for (const [mx, mz, mr, mh, ms] of mesaDefs) {
    const mesa = createMesa(mr, mh, ms);
    mesa.position.set(mx, -3.62, mz);
    mesa.rotation.y = ms * 1.37;
    mesa.name = 'mesa';
    group.add(mesa);
  }

  // -------------------------------------------------------------------------
  // 12. Instanced desert scatter (cacti, agaves, shrubs, grass, rocks, dunes)
  // -------------------------------------------------------------------------

  // ---- Saguaro cactus geometry ----
  function saguaroGeo() {
    const b = createBuilder();
    const G1 = '#4d8a52', G2 = '#5a9a5e', G3 = '#6cab6c';
    b.cyl(0.36, 0.47, 3.9, 7, G1, 0, 1.95, 0);
    b.add(new THREE.SphereGeometry(0.36, 7, 3, 0, TAU, 0, Math.PI / 2), G2, 0, 3.9, 0);
    // subtle rib stripes
    for (const r of [0, 1, 2]) b.cyl(0.475, 0.475, 0.5, 7, '#437b48', 0, 0.6 + r * 1.25, 0);
    const arm = (y, side, len, out, zOff) => {
      b.cyl(0.23, 0.23, out, 6, G1, side * (0.32 + out / 2), y, zOff, 0, 0, Math.PI / 2);
      b.cyl(0.24, 0.27, len, 6, G2, side * (0.32 + out), y + len / 2 - 0.04, zOff);
      b.add(new THREE.SphereGeometry(0.24, 6, 3, 0, TAU, 0, Math.PI / 2), G3, side * (0.32 + out), y + len - 0.04, zOff);
    };
    arm(1.55, -1, 1.45, 0.88, 0.04);
    arm(2.05, 1, 1.12, 0.8, -0.06);
    return b.geo();
  }
  const saguaroTints = ['#ffffff', '#e6f2d9', '#d8e8c8', '#f4edd6', '#cfe2c0', '#eaf0dc'];
  const saguaroItems = [];
  const flowerItems = [];
  const flowerTones = ['#ff8fa3', '#ffd166', '#ff9a6b', '#f26d8a'];
  saguaroSpots.forEach((p, i) => {
    const s = 0.62 + rand() * 0.55;
    const item = { x: p.x, z: p.z, s, ry: rand() * TAU, color: saguaroTints[i % saguaroTints.length] };
    saguaroItems.push(item);
    if (i % 3 === 0) flowerItems.push({ x: p.x, y: 4.22 * s + 0.06, z: p.z, s: 0.85 + rand() * 0.4, color: flowerTones[(i / 3) % flowerTones.length | 0] });
  });
  handSaguaros.forEach(([x, z, s], i) => {
    const item = { x, z, s, ry: (i * 1.9) % TAU, color: saguaroTints[(i + 2) % saguaroTints.length] };
    saguaroItems.push(item);
    if (i % 2 === 0) flowerItems.push({ x, y: 4.22 * s + 0.06, z, s: 0.95, color: flowerTones[i % flowerTones.length] });
  });
  group.add(instancedMesh(saguaroGeo(), saguaroItems, { name: 'saguaros' }));
  {
    const fg = new THREE.IcosahedronGeometry(0.2, 0);
    group.add(instancedMesh(fg, flowerItems, { material: plainMat, cast: false, name: 'cactus-flowers' }));
  }

  // ---- Agave rosette geometry ----
  function agaveGeo() {
    const b = createBuilder();
    const qY = new THREE.Quaternion(), qZ = new THREE.Quaternion();
    const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
    const outer = ['#5e9074', '#689c7c', '#56876d'];
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU + (k % 2) * 0.22;
      const inner = k >= 6;
      const tilt = inner ? 0.34 + (k - 6) * 0.1 : 0.78 + (k % 3) * 0.14;
      const len = inner ? 1.38 : 1.08 + (k % 3) * 0.16;
      const leaf = new THREE.ConeGeometry(0.17, len, 4);
      leaf.translate(0, len / 2, 0);
      qY.setFromAxisAngle(Y, -a);
      qZ.setFromAxisAngle(Z, -tilt);
      const q = qY.clone().multiply(qZ);
      b.add(leaf, inner ? '#7eaf8c' : outer[k % outer.length], Math.cos(a) * 0.1, 0.04, Math.sin(a) * 0.1, 0, 0, 0, 1, 1, 1, q);
    }
    return b.geo();
  }
  const agaveTints = ['#ffffff', '#e6efd8', '#f2e9c8', '#d8e8d0'];
  const agaveItems = agaveSpots.map((p, i) => ({ x: p.x, z: p.z, s: 0.65 + rand() * 0.6, ry: rand() * TAU, color: agaveTints[i % agaveTints.length] }));
  group.add(instancedMesh(agaveGeo(), agaveItems, { name: 'agaves' }));

  // ---- Dry shrubs ----
  function shrubGeo() {
    const b = createBuilder();
    b.add(rockGeo(0.8, 0.24, 301), '#879a5d', 0, 0.56, 0, 0, 0, 0, 1.0, 0.82, 1.0);
    b.add(rockGeo(0.54, 0.25, 302), '#98a86a', 0.56, 0.43, 0.16, 0, 0.5, 0, 1.0, 0.82, 1.0);
    b.add(rockGeo(0.48, 0.25, 303), '#7b8f56', -0.48, 0.38, -0.22, 0, 1.1, 0, 1.0, 0.82, 1.0);
    return b.geo();
  }
  const shrubTints = ['#ffffff', '#e9e6cf', '#dfe6c8', '#f3ead2', '#d6dcc0', '#f0e4c4'];
  const shrubItems = shrubSpots.map((p, i) => ({ x: p.x, z: p.z, s: 0.55 + rand() * 0.62, ry: rand() * TAU, color: shrubTints[i % shrubTints.length] }));
  group.add(instancedMesh(shrubGeo(), shrubItems, { name: 'dry-shrubs' }));

  // ---- Dry grass tufts ----
  function tuftGeo() {
    const b = createBuilder();
    const tones = ['#d2b263', '#c19d52', '#dcc37a', '#b8934c', '#d7ba6e'];
    const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
    const qY = new THREE.Quaternion(), qZ = new THREE.Quaternion();
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + (k % 2) * 0.35;
      const len = 0.55 + (k % 3) * 0.24;
      const tilt = 0.26 + (k % 2) * 0.22 + (k % 3) * 0.08;
      const blade = new THREE.ConeGeometry(0.075, len, 3);
      blade.translate(0, len / 2, 0);
      qY.setFromAxisAngle(Y, -a);
      qZ.setFromAxisAngle(Z, -tilt);
      const q = qY.clone().multiply(qZ);
      b.add(blade, tones[k % tones.length], Math.cos(a) * 0.13, 0.02, Math.sin(a) * 0.13, 0, 0, 0, 1, 1, 1, q);
    }
    return b.geo();
  }
  const tuftTints = ['#ffffff', '#f2e6c8', '#e6d4ac', '#fff2d2', '#dccaa0'];
  const tuftItems = tuftSpots.map((p, i) => ({ x: p.x, z: p.z, s: 0.72 + rand() * 0.78, ry: rand() * TAU, color: tuftTints[i % tuftTints.length] }));
  group.add(instancedMesh(tuftGeo(), tuftItems, { cast: false, name: 'grass-tufts' }));

  // ---- Small rocks + boulders ----
  const rockTones = ['#c9875a', '#b87650', '#d39a6a', '#a86a48', '#c28d68', '#9c7460', '#cf8f60'];
  function rockBatch(spots, seedOff, name, minS, maxS, hMul) {
    const items = spots.map((p, i) => {
      const sx = minS + rand() * (maxS - minS);
      const sy = (0.55 + rand() * 0.5) * hMul;
      const sz = minS + rand() * (maxS - minS);
      return {
        x: p.x, y: sy * 0.36, z: p.z,
        sx, sy, sz,
        rx: (rand() - 0.5) * 0.5, ry: rand() * TAU, rz: (rand() - 0.5) * 0.5,
        color: rockTones[(i + seedOff) % rockTones.length],
      };
    });
    return instancedMesh(rockGeo(1, 0.28, seedOff + 17), items, { material: plainMat, name });
  }
  group.add(rockBatch(rockSpotsA, 1, 'small-rocks-a', 0.55, 1.35, 0.9));
  group.add(rockBatch(rockSpotsB, 4, 'small-rocks-b', 0.5, 1.3, 0.9));
  group.add(rockBatch(boulderSpots, 2, 'boulders', 1.7, 3.1, 1.0));

  // ---- Oasis reeds ----
  function reedGeo() {
    const b = createBuilder();
    for (const [rx, rz, h] of [[0, 0, 1.75], [0.22, 0.12, 1.45], [-0.2, 0.1, 1.55], [0.06, -0.22, 1.3], [-0.14, 0.24, 1.2]]) {
      b.cyl(0.03, 0.045, h, 4, '#6f9a4f', rx, h / 2, rz, rx * 0.12, 0, rz * 0.12);
    }
    b.cyl(0.075, 0.075, 0.38, 5, '#7a4a2c', 0.02, 1.78, 0.01, 0.04, 0, 0.02);
    b.cyl(0.07, 0.07, 0.34, 5, '#8a5632', 0.23, 1.48, 0.13, 0.02, 0, -0.12);
    return b.geo();
  }
  {
    const reeds = [];
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU + (sandRng() - 0.5) * 0.16;
      const degA = ((a * 180) / Math.PI + 360) % 360;
      if (Math.abs(degA - 300) < 24) continue; // keep the deck sector clear
      const rad = 9.15 + sandRng() * 1.05;
      reeds.push({
        x: P.oasis.x + Math.cos(a) * rad, z: P.oasis.z + Math.sin(a) * rad,
        s: 0.72 + sandRng() * 0.62, ry: sandRng() * TAU, y: 0.02,
        color: sandRng() > 0.5 ? '#ffffff' : '#e6efcf',
      });
    }
    group.add(instancedMesh(reedGeo(), reeds, { cast: false, name: 'oasis-reeds' }));
  }

  // ---- Sand dune mounds (inside landmass + backdrop) ----
  function duneGeo(seed) {
    const g = new THREE.SphereGeometry(1, 8, 4, 0, TAU, 0, Math.PI / 2).toNonIndexed();
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const f = 1 + 0.15 * Math.sin(x * 3.7 + z * 2.9 + seed) + 0.07 * Math.sin(x * 8.1 - z * 6.3 + seed * 1.7);
      pos.setXYZ(i, x * f, Math.pow(y, 1.12), z * f);
    }
    g.computeVertexNormals();
    return g;
  }
  const duneTones = ['#e2b87d', '#d7a96d', '#eac28a', '#cfa065', '#ddb277'];
  if (duneSpots.length) {
    const items = duneSpots.map((p, i) => {
      const rx = 5.0 + rand() * 3.2;
      const rz = 4.0 + rand() * 2.8;
      return {
        x: p.x, y: -0.03, z: p.z, sx: rx, sy: 1.25 + rand() * 1.0, sz: rz,
        ry: rand() * TAU, color: duneTones[i % duneTones.length],
      };
    });
    group.add(instancedMesh(duneGeo(3.3), items, { material: plainMat, cast: true, name: 'infield-dunes' }));
  }
  {
    // Exterior dunes on the backdrop, kept clear of mesas, coast and track
    const items = [];
    const mesaPts = mesaDefs.map(([x, z, r]) => ({ x, z, r: r * 1.5 }));
    let guard = 0;
    while (items.length < 18 && guard++ < 500) {
      const ang = rand() * TAU;
      const dist = 168 + rand() * 130;
      const x = Math.cos(ang) * dist * 1.06;
      const z = Math.sin(ang) * dist * 0.86;
      if (kit.pointInPolygon(x, z, coast)) continue;
      if (kit.distToPolygonEdge(x, z, coast) < 12) continue;
      if (kit.distToCenterline(track, x, z) < 62) continue;
      let blocked = false;
      for (const m of mesaPts) if (Math.hypot(x - m.x, z - m.z) < m.r + 16) blocked = true;
      for (const d of items) if (Math.hypot(x - d.x, z - d.z) < 26) blocked = true;
      if (blocked) continue;
      const rx = 10 + rand() * 11;
      items.push({
        x, y: -3.58, z, sx: rx, sy: 2.2 + rand() * 2.6, sz: rx * (0.55 + rand() * 0.35),
        ry: rand() * TAU, color: duneTones[(items.length + 1) % duneTones.length],
      });
    }
    group.add(instancedMesh(duneGeo(7.1), items, { material: plainMat, cast: false, name: 'outer-dunes' }));
  }

  // ---- Sand patch decals (placed after scatter so they fill gaps) ----
  {
    const gd = createBuilder();
    const tones = ['#d2a164', '#deae70', '#d6a668', '#c9985c', '#e1b67c', '#d0a064'];
    let made = 0;
    for (let i = 0; i < 70 && made < 26; i++) {
      const p = placer.placePoint(MIN_T + 2.6, 2.4, 2.8, 1.2, 60);
      if (!p) continue;
      addFlatDisc(gd, p.x, p.z, 2.2 + rand() * 2.8, 9, 0.018, tones[made % tones.length], 0.24, 400 + made);
      made++;
    }
    group.add(gd.mesh('sand-patches', vcMatDS, false, true));
  }

  // -------------------------------------------------------------------------
  // 13. Animated life: circling hawks, rolling tumbleweeds, glinting oasis water
  // -------------------------------------------------------------------------
  const hawks = [];
  {
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.24, 0, 0, -0.26, 1.05, 0.03, -0.02], 3));
    wingGeo.computeVertexNormals();
    const bodyMat = flatMat('#6e4b35');
    const wingMat = new THREE.MeshLambertMaterial({ color: '#7a553c', side: THREE.DoubleSide, flatShading: true });
    const bodyGeo = new THREE.ConeGeometry(0.17, 0.98, 5);
    bodyGeo.rotateX(Math.PI / 2);
    const defs = [
      { cx: -58, cz: -6, radius: 25, height: 16.5, speed: 0.26, phase: 0.0, flap: 4.8 },
      { cx: -58, cz: -6, radius: 33, height: 21.0, speed: 0.2, phase: 2.2, flap: 5.3 },
      { cx: -64, cz: -6, radius: 39, height: 18.0, speed: -0.17, phase: 4.4, flap: 4.5 },
    ];
    for (const d of defs) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      const left = new THREE.Mesh(wingGeo, wingMat);
      const right = new THREE.Mesh(wingGeo.clone(), wingMat);
      right.scale.x = -1;
      g.add(body, left, right);
      g.name = 'hawk';
      group.add(g);
      hawks.push({ obj: g, left, right, ...d });
    }
  }
  const tumbleweeds = [];
  {
    const twGeo = new THREE.IcosahedronGeometry(0.72, 1);
    const twMat = new THREE.MeshLambertMaterial({ color: '#a58553', wireframe: true });
    const defs = [
      { cx: -55, cz: -46, rx: 22, rz: 9, speed: 0.42, phase: 0.3 },
      { cx: -55, cz: -46, rx: 22, rz: 9, speed: -0.33, phase: 3.7 },
      { cx: 55, cz: 65, rx: 14, rz: 7, speed: 0.52, phase: 1.3 },
    ];
    for (const d of defs) {
      const mesh = new THREE.Mesh(twGeo, twMat);
      mesh.name = 'tumbleweed';
      group.add(mesh);
      tumbleweeds.push({ mesh, ...d });
    }
  }

  function update(dt, time) {
    if (windmillRotor) windmillRotor.rotation.z += dt * 1.15;
    for (const fp of flagPivots) {
      fp.pivot.rotation.y = fp.base + Math.sin(time * fp.speed + fp.phase) * 0.34 + Math.sin(time * (fp.speed * 1.8) + fp.phase * 1.6) * 0.12;
    }
    const pulse = 1 + 0.14 * Math.sin(time * 0.9);
    glint.scale.set(pulse, 1 + 0.1 * Math.sin(time * 1.3 + 1), 1);
    glint.rotation.z = time * 0.12;
    glintMat.opacity = 0.26 + 0.12 * (0.5 + 0.5 * Math.sin(time * 1.1 + 0.6));
    for (const h of hawks) {
      const a = time * h.speed + h.phase;
      const r = h.radius + Math.sin(time * 0.3 + h.phase) * 2.0;
      h.obj.position.set(h.cx + Math.sin(a) * r, h.height + Math.sin(time * 0.75 + h.phase) * 0.7, h.cz + Math.cos(a) * r);
      const dirSign = h.speed >= 0 ? 1 : -1;
      h.obj.rotation.y = Math.atan2(Math.cos(a) * dirSign, -Math.sin(a) * dirSign);
      h.obj.rotation.z = 0.24 * dirSign;
      const flap = Math.sin(time * h.flap + h.phase) * 0.52;
      h.left.rotation.z = flap;
      h.right.rotation.z = -flap;
    }
    for (const tw of tumbleweeds) {
      const a = time * tw.speed + tw.phase;
      const x = tw.cx + Math.cos(a) * tw.rx;
      const z = tw.cz + Math.sin(a) * tw.rz;
      tw.mesh.position.set(x, 0.72 + Math.abs(Math.sin(a * 3 + tw.phase)) * 0.22, z);
      tw.mesh.rotation.set(a * 2.1, a * 0.7, a * 1.6);
    }
  }
  kit.onUpdate(update);

  kit.setLandmark(P.outpost.x, P.outpost.z);
  return {
    group,
    coast,
    landmarkPos: { x: P.outpost.x, z: P.outpost.z },
  };
}
