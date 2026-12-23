// Shared low-poly building blocks for the Drop 1 map pack.
// Keeps the ten new worlds compact while giving each one its own landmarks,
// palettes, animated props and scatter.
import * as THREE from 'three';

export const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Vertex-colored mesh builder (merges many primitives into one draw call)
// ---------------------------------------------------------------------------
export function createBuilder(kit) {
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
    m.compose(p.set(x, y, z), qIn || q.identity(), s.set(sx, sy, sz));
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
    sphere(r, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, wSeg = 8, hSeg = 6) {
      return b.add(new THREE.SphereGeometry(r, wSeg, hSeg), color, x, y, z, 0, 0, 0, sx, sy, sz);
    },
    torus(r, tube, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, radial = 5, tubular = 12) {
      return b.add(new THREE.TorusGeometry(r, tube, radial, tubular), color, x, y, z, rx, ry, rz);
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
    mesh(name = '', material = null, cast = true, receive = true) {
      const mat = material || new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
      const mesh = new THREE.Mesh(b.geo(), mat);
      mesh.name = name;
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      return mesh;
    },
  };
  return b;
}

export const vcMaterial = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const vcDoubleMaterial = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });

/** Triangular-prism gable roof geometry. Ridge runs along Z by default, or X when ridgeAlongX. */
export function gableRoofGeo(acrossSpan, alongLength, roofHeight, ridgeAlongX = false) {
  const shape = new THREE.Shape();
  shape.moveTo(-acrossSpan / 2, 0);
  shape.lineTo(acrossSpan / 2, 0);
  shape.lineTo(0, roofHeight);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: alongLength, bevelEnabled: false });
  geo.translate(0, 0, -alongLength / 2);
  if (ridgeAlongX) geo.rotateY(Math.PI / 2);
  return geo;
}

/** Local-space placement helper: lets callers build scenes in local coordinates and merge into a shared builder. */
export function createLocalPlacer(builder, x, z, yaw = 0, y0 = 0) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const P = (lx, lz) => [x + cs * lx + sn * lz, z - sn * lx + cs * lz];
  // Compose local X/Z tilts with the world yaw properly. Passing (rx, yaw, rz)
  // straight into a builder would apply the tilt around the world X axis first.
  const qY = new THREE.Quaternion(), qX = new THREE.Quaternion(), qZ = new THREE.Quaternion();
  const AY = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);
  const eOut = new THREE.Euler();
  const localEuler = (rx, ry, rz) => {
    qY.setFromAxisAngle(AY, yaw + ry);
    if (rx) { qX.setFromAxisAngle(AX, rx); qY.multiply(qX); }
    if (rz) { qZ.setFromAxisAngle(AZ, rz); qY.multiply(qZ); }
    eOut.setFromQuaternion(qY, 'XYZ');
    return eOut;
  };
  return {
    yaw,
    box(w, h, d, color, lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0) {
      const [wx, wz] = P(lx, lz);
      const e = localEuler(rx, ry, rz);
      builder.box(w, h, d, color, wx, y0 + ly, wz, e.x, e.y, e.z);
    },
    cyl(rt, rb, h, seg, color, lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0) {
      const [wx, wz] = P(lx, lz);
      const e = localEuler(rx, ry, rz);
      builder.cyl(rt, rb, h, seg, color, wx, y0 + ly, wz, e.x, e.y, e.z);
    },
    cone(r, h, seg, color, lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0) {
      const [wx, wz] = P(lx, lz);
      const e = localEuler(rx, ry, rz);
      builder.cone(r, h, seg, color, wx, y0 + ly, wz, e.x, e.y, e.z);
    },
    sphere(r, color, lx = 0, ly = 0, lz = 0, sx = 1, sy = 1, sz = 1, ws = 6, hs = 4) {
      const [wx, wz] = P(lx, lz);
      builder.sphere(r, color, wx, y0 + ly, wz, sx, sy, sz, ws, hs);
    },
    ico(r, color, lx = 0, ly = 0, lz = 0, sx = 1, sy = 1, sz = 1, ry = 0, detail = 0) {
      const [wx, wz] = P(lx, lz);
      builder.ico(r, color, wx, y0 + ly, wz, sx, sy, sz, yaw + ry, detail);
    },
    torus(r, tube, color, lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0, radial = 5, tubular = 12) {
      const [wx, wz] = P(lx, lz);
      const e = localEuler(rx, ry, rz);
      builder.torus(r, tube, color, wx, y0 + ly, wz, e.x, e.y, e.z, radial, tubular);
    },
    beam(ax, ay, az, bx, by, bz, th, color, th2 = th) {
      const [wx1, wz1] = P(ax, az), [wx2, wz2] = P(bx, bz);
      builder.beam(wx1, y0 + ay, wz1, wx2, y0 + by, wz2, th, color, th2);
    },
    geo(geo, color, lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0) {
      const [wx, wz] = P(lx, lz);
      const e = localEuler(rx, ry, rz);
      builder.add(geo, color, wx, y0 + ly, wz, e.x, e.y, e.z);
    },
  };
}

// ---------------------------------------------------------------------------
// Geometry merging + instancing helpers
// ---------------------------------------------------------------------------
export function mergeGeos(parts) {
  const pos = [];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  for (const part of parts) {
    const src = part.geo;
    const g = src.index ? src.toNonIndexed() : src.clone();
    const rot = part.rot || [0, 0, 0];
    e.set(rot[0], rot[1], rot[2]);
    q.setFromEuler(e);
    const sc = part.scale ?? 1;
    const sx = Array.isArray(sc) ? sc[0] : sc;
    const sy = Array.isArray(sc) ? sc[1] : sc;
    const sz = Array.isArray(sc) ? sc[2] : sc;
    const pp = part.pos || [0, 0, 0];
    m.compose(p.set(pp[0], pp[1], pp[2]), q, s.set(sx, sy, sz));
    g.applyMatrix4(m);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) pos.push(a.getX(i), a.getY(i), a.getZ(i));
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

export function instancedMesh(geo, items, material, { name = 'instances', cast = true, receive = true, color = null } = {}) {
  const mat = material || new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let hasColor = false;
  items.forEach((it, i) => {
    dummy.position.set(it.x, it.y ?? 0, it.z);
    dummy.rotation.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0);
    const sc = it.s ?? 1;
    dummy.scale.set((it.sx ?? sc), (it.sy ?? sc), (it.sz ?? sc));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (it.color) {
      mesh.setColorAt(i, col.set(it.color));
      hasColor = true;
    }
  });
  if (hasColor && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  if (!hasColor && color) mesh.setColorAt(0, col.set(color));
  mesh.name = name;
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  mesh.frustumCulled = false;
  return mesh;
}

export function scatterSpots(kit, coast, count, { minTrack, minCoast = 2.6, clearance = 2.2, avoid = [], minAvoid = 0.8, tries = 180 }) {
  const placer = kit.placement(coast, avoid);
  const spots = [];
  for (let i = 0; i < count; i++) {
    const p = placer.placePoint(minTrack, minCoast, clearance, minAvoid, tries);
    if (p) spots.push(p);
  }
  return spots;
}

export function addFlatDisc(kit, x, z, radius, color, seed = 1, y = 0.012, segs = 12, jitter = 0.12) {
  return kit.createSandPatch(x, z, radius, color, seed);
}

export function jitterRockGeo(kit, radius = 1, seed = 1, amount = 0.26) {
  const base = new THREE.IcosahedronGeometry(radius, 0);
  const g = base.index ? base.toNonIndexed() : base;
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = kit.hash(x * 12.31 + y * 7.17 + z * 19.73 + seed * 3.7);
    const f = 1 + amount * (n * 2 - 1);
    pos.setXYZ(i, x * f, y * f * 0.9, z * f);
  }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// Instanced tree geometries (built once per world; tinted per instance)
// ---------------------------------------------------------------------------
export function trunkGeo(height = 1, rTop = 0.11, rBot = 0.17, seg = 6) {
  const g = new THREE.CylinderGeometry(rTop, rBot, height, seg);
  g.translate(0, height / 2, 0);
  return g;
}

export function pineCanopyGeo() {
  const parts = [];
  const tiers = [
    [0.75, 1.35, 1.25],
    [0.57, 1.1, 2.05],
    [0.37, 0.9, 2.85],
  ];
  for (const [r, h, y] of tiers) {
    const g = new THREE.ConeGeometry(r, h, 7);
    parts.push({ geo: g, pos: [0, y, 0] });
  }
  return mergeGeos(parts);
}

export function roundCanopyGeo() {
  const parts = [];
  const blobs = [
    [0.78, 0, 2.55, 0],
    [0.56, 0.48, 2.35, 0.2],
    [0.52, -0.42, 2.42, -0.28],
    [0.48, 0.05, 3.12, -0.32],
    [0.46, 0.1, 2.25, 0.55],
  ];
  for (const [r, x, y, z] of blobs) {
    parts.push({ geo: new THREE.IcosahedronGeometry(r, 0), pos: [x, y, z] });
  }
  return mergeGeos(parts);
}

export function palmTrunkGeo() {
  const parts = [];
  let px = 0, py = 0, pz = 0;
  for (let k = 0; k < 5; k++) {
    const t = k / 5;
    const nx = Math.pow(t + 0.2, 1.8) * 0.55;
    const ny = py + 1.05;
    const seg = new THREE.CylinderGeometry(0.13 - t * 0.04, 0.18 - t * 0.045, 1.12, 6);
    // lean the trunk segment towards +x
    const rotZ = -Math.atan2(nx - px, ny - py) * 0.9;
    parts.push({ geo: seg, pos: [(px + nx) / 2, (py + ny) / 2, pz], rot: [0, 0, rotZ] });
    px = nx; py = ny;
  }
  return { geo: mergeGeos(parts), top: [px, py, pz] };
}

export function palmLeavesGeo(top) {
  const parts = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    const droop = k % 2 === 0 ? -0.42 : -0.26;
    const len = k % 2 === 0 ? 1.9 : 1.55;
    const g = new THREE.ConeGeometry(0.24, len, 4);
    // Point the cone outward from the crown, then droop it down.
    const dir = new THREE.Vector3(Math.cos(a), droop, Math.sin(a)).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const e = new THREE.Euler().setFromQuaternion(quat);
    parts.push({
      geo: g,
      pos: [top[0] + dir.x * len * 0.45, top[1] + dir.y * len * 0.45, top[2] + dir.z * len * 0.45],
      rot: [e.x, e.y, e.z],
    });
  }
  return mergeGeos(parts);
}

// ---------------------------------------------------------------------------
// Scatter helper that places instanced trunk + canopy meshes
// ---------------------------------------------------------------------------
export function addTreeScatter(kit, group, spots, {
  trunkMat = null,
  canopyGeos = [],
  colors = ['#4f9a44'],
  name = 'trees',
  trunkScale = [0.85, 1.15],
  treeScale = [0.85, 1.35],
  baseScale = 2.1,
} = {}) {
  if (!spots.length) return;
  const tMat = trunkMat || new THREE.MeshLambertMaterial({ color: '#7a5a3c', flatShading: true });
  const cMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
  const rng = kit.mulberry32(spots.length * 7919 + 17);
  const trunks = [];
  const canopies = canopyGeos.map(() => []);
  spots.forEach((p) => {
    // Base canopy geometry is modelled at ~3 m; scale it to full tree size.
    const s = kit.lerp(treeScale[0], treeScale[1], rng()) * baseScale;
    const ry = rng() * TAU;
    const ts = kit.lerp(trunkScale[0], trunkScale[1], rng()) * s;
    const py = p.y ?? 0;
    trunks.push({ x: p.x, y: py, z: p.z, ry, s: ts, color: p.trunkColor || null });
    const idx = Math.floor(rng() * canopyGeos.length);
    const color = colors[Math.floor(rng() * colors.length)];
    canopies[idx].push({ x: p.x, y: py, z: p.z, ry, s, color });
  });
  const trunkMesh = instancedMesh(trunkGeo(1), trunks, tMat, { name: `${name}-trunks`, cast: true });
  group.add(trunkMesh);
  canopies.forEach((items, i) => {
    if (!items.length) return;
    const mesh = instancedMesh(canopyGeos[i], items, cMat, { name: `${name}-canopy-${i}`, cast: true });
    group.add(mesh);
  });
}

// ---------------------------------------------------------------------------
// Common backdrop helpers
// ---------------------------------------------------------------------------
export function addWideGround(kit, group, { colorA, colorB, y = -2.5, seed = 11, size = 1300 }) {
  const ground = kit.createGroundPlane({ size, segments: 34, colorA, colorB, y, seed });
  group.add(ground);
  return ground;
}

export function addLand(kit, group, track, opts) {
  const land = kit.createLandmass(track, opts);
  group.add(land.group);
  kit.setCoast(land.coast);
  return land;
}

// ---------------------------------------------------------------------------
// Low-poly villager / beachgoer figure built out of a few colored primitives
// ---------------------------------------------------------------------------
export function addPerson(builder, x, z, {
  y = 0,
  yaw = 0,
  scale = 1,
  pose = 'stand',
  skin = '#f1c27d',
  hair = '#3b2a20',
  top = '#f25f5c',
  bottom = '#2f7fd1',
  legs = null,
  hat = null,
  umbrella = null,
  sunglasses = false,
} = {}) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const W = (lx, lz) => [x + cs * lx + sn * lz, z - sn * lx + cs * lz];
  const s = scale;
  const box = (w, h, d, color, lx, ly, lz, rx = 0) => {
    const [wx, wz] = W(lx, lz);
    builder.box(w * s, h * s, d * s, color, wx, y + ly * s, wz, rx, yaw, 0);
  };
  const sphere = (r, color, lx, ly, lz, sy = 1, sz = 1) => {
    const [wx, wz] = W(lx, lz);
    builder.sphere(r * s, color, wx, y + ly * s, wz, 1, sy, sz, 5, 3);
  };
  const cyl = (rt, rb, h, seg, color, lx, ly, lz) => {
    const [wx, wz] = W(lx, lz);
    builder.cyl(rt * s, rb * s, h * s, seg, color, wx, y + ly * s, wz);
  };
  const cone = (r, h, seg, color, lx, ly, lz) => {
    const [wx, wz] = W(lx, lz);
    builder.cone(r * s, h * s, seg, color, wx, y + ly * s, wz);
  };
  const legColor = legs || skin;

  if (pose === 'lie') {
    box(0.42, 0.2, 0.72, top, 0, 0.14, 0.06);
    box(0.44, 0.19, 0.28, bottom, 0, 0.14, -0.42);
    box(0.16, 0.17, 0.66, legColor, -0.12, 0.12, -0.88);
    box(0.16, 0.17, 0.66, legColor, 0.12, 0.12, -0.88);
    box(0.11, 0.13, 0.5, skin, -0.3, 0.12, 0.16);
    box(0.11, 0.13, 0.5, skin, 0.3, 0.12, 0.16);
    sphere(0.16, skin, 0, 0.18, 0.57, 1, 1);
    sphere(0.17, hair, 0, 0.23, 0.52, 0.62, 0.9);
    if (sunglasses) box(0.22, 0.06, 0.05, '#22303c', 0, 0.2, 0.69);
    if (umbrella) {
      cyl(0.03, 0.03, 2.0, 5, '#4a4f55', 0.4, 0.45, -0.3);
      cone(0.78, 0.34, 8, umbrella, 0.4, 1.5, -0.3);
    }
    return;
  }

  if (pose === 'sit') {
    box(0.44, 0.24, 0.3, bottom, 0, 0.44, 0);
    box(0.42, 0.5, 0.26, top, 0, 0.82, 0);
    box(0.17, 0.18, 0.62, legColor, -0.13, 0.25, 0.3);
    box(0.17, 0.18, 0.62, legColor, 0.13, 0.25, 0.3);
    box(0.11, 0.46, 0.14, skin, -0.29, 0.76, 0.06);
    box(0.11, 0.46, 0.14, skin, 0.29, 0.76, 0.06);
    sphere(0.17, skin, 0, 1.18, 0, 1, 1);
    sphere(0.175, hair, 0, 1.24, -0.03, 0.66, 1);
    if (hat) {
      cyl(0.26, 0.26, 0.045, 8, hat, 0, 1.3, 0);
      cyl(0.15, 0.17, 0.17, 8, hat, 0, 1.39, 0);
    }
    if (umbrella) {
      cyl(0.03, 0.03, 2.15, 5, '#4a4f55', 0.35, 1.05, 0.08);
      cone(0.8, 0.35, 5 + 3, umbrella, 0.35, 2.2, 0.08);
    }
    return;
  }

  // Standing / walking figure. `walk` swings the limbs for a mid-stride pose.
  const swing = pose === 'walk' ? 0.15 : 0;
  const legHz = pose === 'walk' ? 0.5 : 0.68;
  box(0.17, legHz, 0.2, legColor, -0.13, pose === 'walk' ? 0.38 : 0.36, swing);
  box(0.17, legHz, 0.2, legColor, 0.13, pose === 'walk' ? 0.38 : 0.36, -swing);
  box(0.48, 0.26, 0.3, bottom, 0, 0.81, 0);
  box(0.44, 0.54, 0.28, top, 0, 1.21, 0);
  box(0.11, 0.5, 0.14, skin, -0.29, 1.17, -swing * 0.8);
  box(0.11, 0.5, 0.14, skin, 0.29, 1.17, swing * 0.8);
  sphere(0.17, skin, 0, 1.6, 0, 1, 1);
  sphere(0.175, hair, 0, 1.66, -0.03, 0.64, 1);
  if (sunglasses) box(0.22, 0.06, 0.05, '#22303c', 0, 1.63, 0.16);
  if (hat) {
    cyl(0.27, 0.27, 0.045, 8, hat, 0, 1.72, 0);
    cyl(0.16, 0.17, 0.17, 8, hat, 0, 1.81, 0);
  }
  if (umbrella) {
    cyl(0.03, 0.03, 2.22, 5, '#4a4f55', 0.33, 1.13, 0.06);
    cone(0.82, 0.36, 8, umbrella, 0.33, 2.31, 0.06);
    cyl(0.03, 0.04, 0.14, 5, umbrella, 0.33, 2.52, 0.06);
  }
}

// ---------------------------------------------------------------------------
// 3x5 pixel font → chunky 3D block sign (no textures / DOM needed)
// ---------------------------------------------------------------------------
const PIXEL_FONT = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['101', '111', '111', '111', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '111', '011'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  0: ['111', '101', '101', '101', '111'],
  1: ['010', '110', '010', '010', '111'],
  2: ['110', '001', '010', '100', '111'],
  3: ['110', '001', '010', '001', '110'],
  4: ['101', '101', '111', '001', '001'],
  5: ['111', '100', '110', '001', '110'],
  6: ['011', '100', '110', '101', '010'],
  7: ['111', '001', '010', '010', '010'],
  8: ['010', '101', '010', '101', '010'],
  9: ['010', '101', '011', '001', '110'],
  '!': ['010', '010', '010', '000', '010'],
  '-': ['000', '000', '111', '000', '000'],
  ' ': ['000', '000', '000', '000', '000'],
};

/** Add a glowing pixel-text sign to a builder; returns its width/height in metres. */
export function addPixelSign(builder, text, {
  x = 0, y = 10, z = 0, yaw = 0, pixel = 1.0, color = '#ff3ea5', depth = 0.45,
  backing = null, backingColor = '#141428', margin = 0.9,
} = {}) {
  const str = String(text).toUpperCase();
  const glyphs = [...str].map((ch) => PIXEL_FONT[ch] || PIXEL_FONT[' ']);
  const cols = glyphs.length * 4 - 1;
  const width = cols * pixel;
  const height = 5 * pixel;
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const place = (lx, ly, lz, w, h, d, col) => {
    const wx = x + cs * lx + sn * lz;
    const wz = z - sn * lx + cs * lz;
    builder.box(w, h, d, col, wx, y + ly, wz, 0, yaw, 0);
  };
  if (backing) {
    place(0, 0, -depth * 0.8, width + margin * 2 * pixel, height + margin * 2 * pixel, depth * 0.7, backingColor);
    place(0, 0, -depth * 0.36, width + margin * 1.3 * pixel, height + margin * 1.3 * pixel, depth * 0.5, backing);
  }
  let cursor = 0;
  for (const g of glyphs) {
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        if (g[row][col] !== '1') continue;
        const lx = (cursor + col) * pixel - width / 2 + pixel / 2;
        const ly = (2 - row) * pixel;
        place(lx, ly, 0, pixel * 0.86, pixel * 0.86, depth, color);
      }
    }
    cursor += 4;
  }
  return { width: width + margin * 2 * pixel, height: height + margin * 2 * pixel };
}
