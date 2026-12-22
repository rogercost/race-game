import * as THREE from 'three';
import { shadeHex } from './garage.js';

// Shared procedural building blocks for PolyDrift's low-poly garage cars.
// Convention for every car: forward is local +Z, up is +Y, driver's left is +X,
// wheel centers sit at x = +/-0.82, z = +/-1.2 with radius 0.36 so all bodies
// share the same physics footprint and cosmetic suspension sync.

export const WHEEL_RADIUS = 0.36;
export const WHEEL_Z = 1.2;

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------

const MAT_CACHE = new Map();
export function mat(color, extra = {}) {
  const key = color + '|' + Object.keys(extra).sort().map((k) => `${k}:${String(extra[k])}`).join(',');
  if (!MAT_CACHE.has(key)) {
    const m = new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });
    m.userData.shared = true;
    MAT_CACHE.set(key, m);
  }
  return MAT_CACHE.get(key);
}

/** Per-car body paint set (base / shade / highlight) that can be recolored live. */
export function makePaint(hex) {
  const extra = { side: THREE.DoubleSide };
  const setColor = (next) => {
    body.color.set(next);
    shade.color.set(shadeHex(next, -0.12));
    light.color.set(shadeHex(next, 0.09));
  };
  const body = new THREE.MeshLambertMaterial({ color: hex, flatShading: true, ...extra });
  const shade = new THREE.MeshLambertMaterial({ color: shadeHex(hex, -0.12), flatShading: true, ...extra });
  const light = new THREE.MeshLambertMaterial({ color: shadeHex(hex, 0.09), flatShading: true });
  setColor(hex);
  return { body, shade, light, setColor };
}

/**
 * Accent / livery material. `kind: 'lambert' | 'glow' | 'line'` picks the
 * renderer type; glow + line materials ignore lighting and stay vivid.
 */
export function makeAccent(hex, { kind = 'lambert', emissive = false, opacity = 1 } = {}) {
  let material;
  const set = (next) => {
    material.color.set(next);
    if (emissive && material.emissive) material.emissive.set(next);
  };
  if (kind === 'glow') {
    material = new THREE.MeshBasicMaterial({ color: hex, toneMapped: false, transparent: opacity < 1, opacity });
  } else if (kind === 'line') {
    material = new THREE.LineBasicMaterial({ color: hex, toneMapped: false, transparent: opacity < 1, opacity });
  } else {
    material = new THREE.MeshLambertMaterial({
      color: hex,
      flatShading: true,
      side: THREE.DoubleSide,
      ...(emissive ? { emissive: hex, emissiveIntensity: 0.55 } : {}),
    });
  }
  material.userData.accentSet = set;
  return material;
}

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

export function addBox(parent, sx, sy, sz, material, x, y, z, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

export function addMesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function addBeam(parent, a, b, width, thick, material) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, thick, len), material);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
  parent.add(mesh);
  return mesh;
}

export function addCylinder(parent, rTop, rBottom, height, radial, material, x, y, z, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, height, radial, 1), material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

// Faceted cross-sections: bottom edge, lower flank, shoulder, upper flank, top.
export function bodyRing({ z, hw, yb, yt }) {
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

export function cabinRing({ z, hw, yb, yt, shoulder = 0.82, top = 0.66 }) {
  const h = yt - yb;
  return [
    new THREE.Vector3(-hw * 0.82, yb, z),
    new THREE.Vector3(-hw, yb + h * 0.18, z),
    new THREE.Vector3(-hw * 0.88, yb + h * shoulder, z),
    new THREE.Vector3(-hw * top, yt, z),
    new THREE.Vector3(hw * top, yt, z),
    new THREE.Vector3(hw * 0.88, yb + h * shoulder, z),
    new THREE.Vector3(hw, yb + h * 0.18, z),
    new THREE.Vector3(hw * 0.82, yb, z),
  ];
}

export function roofRing({ z, hw, yb, yt }) {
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

export function loftGeometry(sections, ringFn) {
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
 * Side window / sail panel. `pts` are [z, y] pairs; x is interpolated from the
 * wide beltline to the narrower roof rail so the glass sits flush on the
 * sloped greenhouse.
 */
export function addSideWindow(parent, sx, pts, xBottom, xTop, yBottom, yTop, material, inset = 0.004) {
  const verts = pts.map(([z, y]) => {
    const t = Math.min(1, Math.max(0, (y - yBottom) / (yTop - yBottom)));
    const x = xBottom + (xTop - xBottom) * t + inset;
    return new THREE.Vector3(sx * x, y, z);
  });
  const positions = [];
  const pushTri = (a, b, c) => positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 1; i < verts.length - 1; i++) pushTri(verts[0], verts[i], verts[i + 1]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  parent.add(mesh);
  return mesh;
}

/** Angular wheel-arch lip wrapping the upper half of a wheel. */
export function addSideArch(parent, sx, wz, rIn, rOut, material, x = 0.868, cy = 0.36, aStart = -10, aEnd = 190) {
  const cx = sx * x;
  const N = 8;
  const a0 = (aStart * Math.PI) / 180;
  const a1 = (aEnd * Math.PI) / 180;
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
 * Merge opaque, untextured body meshes that share a material into one mesh each.
 * Leaves transparent glass, basic/emissive-glow materials and line segments alone.
 */
export function mergeBodyMeshes(body) {
  const groups = new Map();
  for (const child of [...body.children]) {
    if (!child.isMesh || child.isInstancedMesh || child.userData.noMerge) continue;
    const m = child.material;
    if (!m || m.isMeshBasicMaterial || m.transparent || m.map) continue;
    child.updateMatrix();
    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    g.applyMatrix4(child.matrix);
    if (!groups.has(m)) groups.set(m, []);
    groups.get(m).push(g);
    body.remove(child);
    child.geometry.dispose();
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

/** Attach a glowing wireframe overlay to a mesh/geometry (used by the hyper car). */
export function addWireOverlay(parent, geometry, material, threshold = 14, position = null, scale = 1) {
  const edges = new THREE.EdgesGeometry(geometry, threshold);
  const lines = new THREE.LineSegments(edges, material);
  if (position) lines.position.copy(position);
  if (scale !== 1) lines.scale.setScalar(scale);
  lines.userData.noMerge = true;
  parent.add(lines);
  return lines;
}

// ---------------------------------------------------------------------------
// Wheels
// ---------------------------------------------------------------------------

/** Classic black tire with a pale dish wheel and dark barrel ring. */
export function makeDishWheel(sideSign, palette, radius = WHEEL_RADIUS, width = 0.26) {
  const group = new THREE.Group();
  const tire = addMesh(group, new THREE.CylinderGeometry(radius, radius, width, 16, 1), mat(palette.tire));
  tire.rotation.z = Math.PI / 2;
  const shadow = addMesh(group, new THREE.CylinderGeometry(radius * 0.73, radius * 0.73, width - 0.005, 14, 1), mat(palette.carbon));
  shadow.rotation.z = Math.PI / 2;
  shadow.position.x = sideSign * 0.004;
  const dish = addMesh(group, new THREE.CylinderGeometry(radius * 0.69, radius * 0.69, width + 0.012, 14, 1), mat(palette.rim));
  dish.rotation.z = Math.PI / 2;
  const inner = addMesh(group, new THREE.CylinderGeometry(radius * 0.47, radius * 0.47, width + 0.021, 12, 1), mat(palette.rimInner));
  inner.rotation.z = Math.PI / 2;
  const center = addMesh(group, new THREE.CylinderGeometry(radius * 0.17, radius * 0.17, width + 0.028, 8, 1), mat(palette.rimCenter));
  center.rotation.z = Math.PI / 2;
  return group;
}

/**
 * Spoked wheel: black tire, alloy rim lip, dark barrel, radial spokes and hub.
 * Optional `glowMaterial` adds a glowing outer ring (hyper car).
 */
export function makeSpokeWheel(sideSign, {
  tire = '#111418',
  rim = '#aab2b8',
  barrel = '#1c2126',
  spoke = '#8f989f',
  hub = '#c9cfd2',
  radius = WHEEL_RADIUS,
  width = 0.27,
  spokes = 10,
  glowMaterial = null,
} = {}) {
  const group = new THREE.Group();
  const tireMesh = addMesh(group, new THREE.CylinderGeometry(radius, radius, width, 18, 1), mat(tire));
  tireMesh.rotation.z = Math.PI / 2;
  // Rim lip sits slightly proud of the tire face.
  const lip = addMesh(group, new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, width + 0.008, 16, 1), mat(rim));
  lip.rotation.z = Math.PI / 2;
  const barrelMesh = addMesh(group, new THREE.CylinderGeometry(radius * 0.61, radius * 0.61, width + 0.016, 14, 1), mat(barrel));
  barrelMesh.rotation.z = Math.PI / 2;
  const faceX = sideSign * (width / 2 + 0.012);
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const spokeMesh = addMesh(
      group,
      new THREE.BoxGeometry(0.022, radius * 0.56, 0.042),
      mat(spoke),
      faceX,
      Math.cos(a) * radius * 0.3,
      Math.sin(a) * radius * 0.3,
    );
    spokeMesh.rotation.x = a;
  }
  const hubMesh = addMesh(group, new THREE.CylinderGeometry(radius * 0.16, radius * 0.16, width + 0.03, 8, 1), mat(hub));
  hubMesh.rotation.z = Math.PI / 2;
  if (glowMaterial) {
    const ring = addMesh(
      group,
      new THREE.TorusGeometry(radius * 0.68, 0.016, 4, 18),
      glowMaterial,
      sideSign * (width / 2 + 0.02),
      0,
      0,
    );
    ring.rotation.y = Math.PI / 2;
    ring.userData.noMerge = true;
  }
  return group;
}

// ---------------------------------------------------------------------------
// Car assembly helpers
// ---------------------------------------------------------------------------

export function buildWheelSet(chassis, makeWheel, trackX = 0.82) {
  const defs = [
    { name: 'fl', x: trackX, z: WHEEL_Z, steer: true, side: 1 },
    { name: 'fr', x: -trackX, z: WHEEL_Z, steer: true, side: -1 },
    { name: 'rl', x: trackX, z: -WHEEL_Z, steer: false, side: 1 },
    { name: 'rr', x: -trackX, z: -WHEEL_Z, steer: false, side: -1 },
  ];
  const wheels = [];
  for (const def of defs) {
    const pivot = new THREE.Group();
    pivot.position.set(def.x, WHEEL_RADIUS, def.z);
    const wheel = makeWheel(def.side);
    pivot.add(wheel);
    chassis.add(pivot);
    wheels.push({ name: def.name, x: def.x, z: def.z, steer: def.steer, pivot, wheel });
  }
  return wheels;
}

/**
 * Finish a car: wire up shadows, optional ghost material, mesh count and the
 * live look applier (recolor paint + accent materials, switch livery groups).
 */
export function finalizeCar({
  root,
  chassis,
  body,
  wheels,
  paint = null,
  accentMats = [],
  liveryGroups = {},
  ghost = false,
  ghostColor = '#a9e6ff',
  look = null,
  extraApply = null,
}) {
  chassis.traverse((o) => {
    if (o.isMesh) {
      const m = o.material;
      const isGlowLine = m && m.isMeshBasicMaterial;
      const isGlass = m && m.transparent;
      o.castShadow = !isGlass && !isGlowLine;
      o.receiveShadow = false;
    }
  });

  let ghostMaterial = null;
  if (ghost) {
    const ghostMat = new THREE.MeshBasicMaterial({
      color: ghostColor,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    ghostMaterial = ghostMat;
    chassis.traverse((o) => {
      if (o.isMesh) {
        o.material = ghostMat;
        o.castShadow = false;
        o.receiveShadow = false;
        o.renderOrder = 5;
      } else if (o.isLine) {
        o.visible = false;
      }
    });
  }

  let meshCount = 0;
  chassis.traverse((o) => { if (o.isMesh) meshCount++; });

  const applyLook = (nextLook) => {
    if (ghost || !nextLook) return;
    if (paint) paint.setColor(nextLook.color);
    for (const m of accentMats) {
      if (typeof m.userData?.accentSet === 'function') m.userData.accentSet(nextLook.accent);
    }
    for (const [id, group] of Object.entries(liveryGroups)) {
      group.visible = id === nextLook.design;
    }
    if (extraApply) extraApply(nextLook);
  };
  if (look) applyLook(look);

  const dispose = () => {
    root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) {
        if (m && !m.userData?.shared && typeof m.dispose === 'function') m.dispose();
      }
    });
    root.removeFromParent();
  };

  return {
    root,
    chassis,
    body,
    wheels,
    steeringWheels: wheels.filter((w) => w.steer).map((w) => w.pivot),
    meshCount,
    paint,
    applyLook,
    ghostMaterial,
    dispose,
  };
}

/** Standard chassis/body scaffolding shared by every builder. */
export function createCarFrame(carId, ghost) {
  const root = new THREE.Group();
  root.name = ghost ? `ghost-${carId}` : `car-${carId}`;
  const chassis = new THREE.Group();
  root.add(chassis);
  const body = new THREE.Group();
  body.name = 'body';
  chassis.add(body);
  return { root, chassis, body };
}

/** Create a named livery group (hidden until its design is selected). */
export function makeLiveryGroup(body, name) {
  const g = new THREE.Group();
  g.name = `livery-${name}`;
  g.visible = false;
  body.add(g);
  return g;
}
