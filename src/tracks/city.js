import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Metro Grand Prix — downtown street circuit
// Coordinates are metres on the XZ plane (x right, z "down" on the minimap).
// The lap: start/finish boulevard straight (east) -> T1 left 90° -> right-side
// S-chicane -> top-right left 90° -> top straight with an S-chicane -> long
// sweeping top-left 90° -> square 90° infield chicane -> bottom-left corner.
// ---------------------------------------------------------------------------

const controlPoints = [
  [-142.9, 118.6], [-124.9, 118.6], [-107.0, 118.6], [-89.0, 118.6], [-71.0, 118.6],
  [-54.0, 118.6], [-36.0, 118.6], [-18.0, 118.6], [0.0, 118.6], [18.0, 118.6],
  [36.0, 118.6], [54.0, 118.6], [72.0, 118.6], [89.0, 118.6], [107.0, 118.6],
  [124.9, 118.6], [142.9, 118.6], [149.9, 117.7], [157.2, 114.7], [162.7, 110.4],
  [167.0, 104.9], [170.1, 97.5], [170.9, 90.6], [170.9, 77.6], [170.9, 63.5],
  [170.9, 50.5], [169.5, 40.5], [165.5, 31.4], [161.2, 24.6], [157.2, 15.5],
  [155.8, 5.5], [157.2, -4.4], [161.2, -13.5], [165.5, -20.3], [169.5, -29.5],
  [170.9, -39.4], [170.9, -56.4], [170.9, -73.4], [169.9, -81.3], [166.8, -88.7],
  [161.8, -95.0], [156.2, -99.2], [148.9, -102.3], [140.9, -103.4], [130.9, -103.4],
  [120.9, -103.4], [111.0, -104.8], [101.9, -108.9], [95.1, -113.1], [85.9, -117.2],
  [76.0, -118.6], [66.1, -117.2], [56.9, -113.1], [50.1, -108.9], [41.0, -104.8],
  [31.1, -103.4], [20.1, -103.4], [9.1, -103.4], [-4.7, -101.6], [-16.7, -96.6],
  [-27.7, -88.2], [-36.1, -77.1], [-41.1, -65.2], [-42.9, -51.4], [-42.9, -36.4],
  [-42.9, -21.4], [-43.6, -16.4], [-45.5, -11.7], [-49.2, -6.9], [-53.2, -3.9],
  [-57.9, -2.0], [-62.9, -1.4], [-74.9, -1.4], [-86.9, -1.4], [-92.0, -0.8],
  [-96.6, 1.1], [-101.4, 4.8], [-104.4, 8.9], [-106.3, 13.6], [-106.9, 18.6],
  [-106.9, 36.6], [-107.6, 41.6], [-109.5, 46.3], [-113.2, 51.1], [-117.2, 54.1],
  [-121.9, 56.0], [-126.9, 56.6], [-138.9, 56.6], [-150.9, 56.6], [-156.0, 57.2],
  [-160.6, 59.1], [-165.4, 62.8], [-168.4, 66.9], [-170.3, 71.6], [-170.9, 76.6],
  [-170.9, 90.6], [-170.1, 97.5], [-167.0, 104.9], [-162.7, 110.4], [-157.2, 114.7],
  [-149.9, 117.7],
];

const palette = {
  sky: '#9fd2f2',
  fog: { color: '#c6e2f3', near: 300, far: 860 },
  hemi: { sky: '#eaf6ff', ground: '#8a9099', intensity: 1.25 },
  sun: { color: '#fff3dd', intensity: 2.55 },
  offroadLabel: 'KERB',
  track: {
    asphalt: '#4f5868',
    runoffA: '#ddd8ce',
    runoffB: '#d2ccc1',
    edgeLine: '#f8f5ee',
    cream: '#f8f5ee',
    wallPattern: [
      '#f6f2e9', '#e8483f', '#f6f2e9', '#2f7fd1', '#f6f2e9', '#f6c233', '#f6f2e9',
      '#e8483f', '#f6f2e9', '#2f7fd1', '#f6f2e9', '#f6f2e9', '#2f7fd1', '#f6f2e9',
    ],
    wallInner: '#ebe6dc',
    wallOuter: '#c8c3b9',
    checkerDark: '#2b3340',
    postA: '#e8483f',
    postB: '#f9f6ef',
    finial: '#f6c233',
    flagColors: ['#e8483f', '#f9f6ef', '#2f7fd1', '#f6c233', '#f9f6ef', '#22b3a3'],
  },
  minimap: {
    bg: 'rgba(200, 224, 242, 0.88)',
    land: '#c3ccd2',
    shoulder: '#e8e2d6',
    road: '#3f4756',
    start: '#fff2b3',
  },
};

const TAU = Math.PI * 2;
const FRONT_ROT = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2 };

// ---------------------------------------------------------------------------
// Vertex-coloured geometry builder (merges lots of boxes/prisms into 1 mesh)
// ---------------------------------------------------------------------------

const colorCache = new Map();
function CC(hex) {
  let c = colorCache.get(hex);
  if (!c) {
    c = new THREE.Color(hex);
    colorCache.set(hex, c);
  }
  return c;
}

class Builder {
  constructor() {
    this.pos = [];
    this.col = [];
  }

  tri(a, b, c, color, mul = 1) {
    this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    const r = color.r * mul, g = color.g * mul, bl = color.b * mul;
    this.col.push(r, g, bl, r, g, bl, r, g, bl);
  }

  quad(a, b, c, d, color, mul = 1) {
    this.tri(a, b, c, color, mul);
    this.tri(a, c, d, color, mul);
  }

  box(cx, cy, cz, w, h, d, hex, rot = 0, bright = 1) {
    const c = CC(hex);
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const P = [];
    const signs = [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]];
    for (let i = 0; i < 8; i++) {
      const lx = signs[i][0] * hw, ly = signs[i][1] * hh, lz = signs[i][2] * hd;
      P.push([cx + lx * cs + lz * sn, cy + ly, cz - lx * sn + lz * cs]);
    }
    this.quad(P[4], P[7], P[6], P[5], c, bright);
    this.quad(P[0], P[1], P[2], P[3], c, bright * 0.5);
    this.quad(P[3], P[2], P[6], P[7], c, bright * 0.96);
    this.quad(P[1], P[0], P[4], P[5], c, bright * 0.84);
    this.quad(P[2], P[1], P[5], P[6], c, bright * 0.92);
    this.quad(P[0], P[3], P[7], P[4], c, bright * 0.8);
  }

  /** Elliptical prism / frustum (also used as cylinder when rx === rz). */
  oval(cx, cy, cz, rxB, rzB, rxT, rzT, h, sides, hex, rot = 0, topCap = true, bright = 1) {
    const c = CC(hex);
    const yb = cy - h / 2, yt = cy + h / 2;
    const ring = (rx, rz, y) => {
      const out = [];
      for (let k = 0; k < sides; k++) {
        const a = rot + (k / sides) * TAU;
        out.push([cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz]);
      }
      return out;
    };
    const B = ring(rxB, rzB, yb), T = ring(rxT, rzT, yt);
    for (let k = 0; k < sides; k++) {
      const k2 = (k + 1) % sides;
      this.quad(B[k], B[k2], T[k2], T[k], c, bright * (k % 2 ? 0.93 : 1));
    }
    if (topCap) {
      const ctr = [cx, yt, cz];
      for (let k = 0; k < sides; k++) this.tri(ctr, T[k], T[(k + 1) % sides], c, bright);
    }
  }

  prism(cx, cy, cz, rB, rT, h, sides, hex, rot = 0, topCap = true, bright = 1) {
    this.oval(cx, cy, cz, rB, rB, rT, rT, h, sides, hex, rot, topCap, bright);
  }

  /** Oriented box beam from A to B. zAxis=true puts the second thickness along Z. */
  beam(ax, ay, az, bx, by, bz, tw, th, hex, zAxis = false, bright = 1) {
    const c = CC(hex);
    let dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz) || 1e-6;
    dx /= len; dy /= len; dz /= len;
    let ux, uy, uz;
    if (zAxis) {
      ux = -dy; uy = dx; uz = 0;
      const ul = Math.hypot(ux, uy) || 1e-6;
      ux /= ul; uy /= ul;
    } else {
      ux = dz; uy = 0; uz = -dx;
      const ul = Math.hypot(ux, uz) || 1e-6;
      ux /= ul; uz /= ul;
    }
    const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    const P = [];
    const combos = [[-1, -1, 0], [1, -1, 0], [1, -1, 1], [-1, -1, 1], [-1, 1, 0], [1, 1, 0], [1, 1, 1], [-1, 1, 1]];
    for (const [su, sv, sw] of combos) {
      P.push([
        ax + dx * len * sw + ux * (su * tw / 2) + vx * (sv * th / 2),
        ay + dy * len * sw + uy * (su * tw / 2) + vy * (sv * th / 2),
        az + dz * len * sw + uz * (su * tw / 2) + vz * (sv * th / 2),
      ]);
    }
    this.quad(P[4], P[7], P[6], P[5], c, bright);
    this.quad(P[0], P[1], P[2], P[3], c, bright * 0.55);
    this.quad(P[3], P[2], P[6], P[7], c, bright * 0.96);
    this.quad(P[1], P[0], P[4], P[5], c, bright * 0.84);
    this.quad(P[2], P[1], P[5], P[6], c, bright * 0.92);
    this.quad(P[0], P[3], P[7], P[4], c, bright * 0.8);
  }

  /** Gabled roof (triangular prism), ridge along X (alongX) or Z. */
  gable(cx, y0, cz, w, d, h, hex, alongX = true) {
    const c = CC(hex);
    const w2 = w / 2, d2 = d / 2;
    if (alongX) {
      this.quad([cx - w2, y0, cz + d2], [cx + w2, y0, cz + d2], [cx + w2, y0 + h, cz], [cx - w2, y0 + h, cz], c, 0.98);
      this.quad([cx + w2, y0, cz - d2], [cx - w2, y0, cz - d2], [cx - w2, y0 + h, cz], [cx + w2, y0 + h, cz], c, 0.84);
      this.tri([cx - w2, y0, cz - d2], [cx - w2, y0, cz + d2], [cx - w2, y0 + h, cz], c, 0.9);
      this.tri([cx + w2, y0, cz + d2], [cx + w2, y0, cz - d2], [cx + w2, y0 + h, cz], c, 0.9);
    } else {
      this.quad([cx, y0 + h, cz - d2], [cx, y0 + h, cz + d2], [cx + w2, y0, cz + d2], [cx + w2, y0, cz - d2], c, 0.94);
      this.quad([cx, y0 + h, cz + d2], [cx, y0 + h, cz - d2], [cx - w2, y0, cz - d2], [cx - w2, y0, cz + d2], c, 0.82);
      this.tri([cx - w2, y0, cz + d2], [cx + w2, y0, cz + d2], [cx, y0 + h, cz + d2], c, 0.96);
      this.tri([cx + w2, y0, cz - d2], [cx - w2, y0, cz - d2], [cx, y0 + h, cz - d2], c, 0.94);
    }
  }

  /** Flat rectangle on the ground facing +Y. */
  flatRect(x0, z0, x1, z1, y, hex, bright = 1) {
    const c = CC(hex);
    if (x0 > x1) { const t = x0; x0 = x1; x1 = t; }
    if (z0 > z1) { const t = z0; z0 = z1; z1 = t; }
    this.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], c, bright);
  }

  flatStrip(cx, cz, w, l, y, hex, rot = 0, bright = 1) {
    const c = CC(hex);
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const hw = w / 2, hl = l / 2;
    const T = (lx, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    this.quad(T(-hw, -hl), T(-hw, hl), T(hw, hl), T(hw, -hl), c, bright);
  }

  flatOval(cx, cz, rx, rz, y, sides, hex, rot = 0, bright = 1) {
    const c = CC(hex);
    const ctr = [cx, y, cz];
    const pts = [];
    for (let k = 0; k < sides; k++) {
      const a = rot + (k / sides) * TAU;
      pts.push([cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz]);
    }
    for (let k = 0; k < sides; k++) this.tri(ctr, pts[k], pts[(k + 1) % sides], c, bright);
  }

  flatRing(cx, cz, rx0, rz0, rx1, rz1, y, sides, hex, rot = 0, bright = 1) {
    const c = CC(hex);
    const ring = (rx, rz) => {
      const out = [];
      for (let k = 0; k < sides; k++) {
        const a = rot + (k / sides) * TAU;
        out.push([cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz]);
      }
      return out;
    };
    const O = ring(rx1, rz1), I = ring(rx0, rz0);
    for (let k = 0; k < sides; k++) {
      const k2 = (k + 1) % sides;
      this.quad(O[k], O[k2], I[k2], I[k], c, bright);
    }
  }

  /** Vertical disc facing +Z (facing=1) or -Z (facing=-1). */
  discZ(cx, cy, cz, r, thick, sides, hex, facing = 1) {
    const c = CC(hex);
    const zf = cz + facing * thick / 2, zb = cz - facing * thick / 2;
    const pf = [], pb = [];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * TAU;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      pf.push([x, y, zf]); pb.push([x, y, zb]);
    }
    for (let k = 0; k < sides; k++) {
      const k2 = (k + 1) % sides;
      if (facing > 0) {
        this.tri([cx, cy, zf], pf[k], pf[k2], c, 1.03);
        this.quad(pb[k], pb[k2], pf[k2], pf[k], c, 0.85);
      } else {
        this.tri([cx, cy, zf], pf[k2], pf[k], c, 1.03);
        this.quad(pb[k2], pb[k], pf[k], pf[k2], c, 0.85);
      }
    }
  }

  /** Vertical disc facing +X (facing=1) or -X (facing=-1). */
  discX(cx, cy, cz, r, thick, sides, hex, facing = 1) {
    const c = CC(hex);
    const xf = cx + facing * thick / 2, xb = cx - facing * thick / 2;
    const pf = [], pb = [];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * TAU;
      const y = cy + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      pf.push([xf, y, z]); pb.push([xb, y, z]);
    }
    for (let k = 0; k < sides; k++) {
      const k2 = (k + 1) % sides;
      if (facing > 0) {
        this.tri([xf, cy, cz], pf[k], pf[k2], c, 1.03);
        this.quad(pb[k2], pb[k], pf[k], pf[k2], c, 0.85);
      } else {
        this.tri([xf, cy, cz], pf[k2], pf[k], c, 1.03);
        this.quad(pb[k], pb[k2], pf[k2], pf[k], c, 0.85);
      }
    }
  }

  build(material, castShadow = true, receiveShadow = true) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    return mesh;
  }
}

function addBoxLocal(b, x, z, rot, lx, y, lz, w, h, d, color, bright = 1) {
  const cs = Math.cos(rot), sn = Math.sin(rot);
  b.box(x + lx * cs + lz * sn, y, z - lx * sn + lz * cs, w, h, d, color, rot, bright);
}

// ---------------------------------------------------------------------------
// Building factories (local frame: footprint lw (x) x ld (z), front = +Z)
// ---------------------------------------------------------------------------

function addGlassBands(b, lw, ld, yStart, yEnd, step, glass) {
  for (let y = yStart; y <= yEnd; y += step) {
    b.box(0, y, 0, lw + 0.16, 0.95, ld + 0.16, glass, 0, 1.04);
  }
}

function addRoofClutter(b, lw, ld, topY, spec, rand) {
  const spx = Math.max(0.4, lw / 2 - 2.3), spz = Math.max(0.4, ld / 2 - 2.1);
  const corners = [[-spx, -spz], [spx, -spz], [spx, spz], [-spx, spz]];
  const pick = () => corners[Math.floor(rand() * corners.length)];

  if (spec.helipad) {
    b.prism(0, topY + 0.08, 0, 3.05, 3.05, 0.16, 16, '#39424e');
    b.prism(0, topY + 0.17, 0, 2.55, 2.55, 0.06, 16, '#f6c233');
    b.prism(0, topY + 0.22, 0, 2.1, 2.1, 0.06, 16, '#39424e');
    b.box(-0.55, topY + 0.29, 0, 0.34, 0.08, 1.5, '#f8f5ee');
    b.box(0.55, topY + 0.29, 0, 0.34, 0.08, 1.5, '#f8f5ee');
    b.box(0, topY + 0.29, 0, 1.1, 0.08, 0.34, '#f8f5ee');
    return;
  }
  if (spec.garden) {
    b.box(0, topY + 0.1, 0, lw - 1.8, 0.2, ld - 1.8, '#7ab85f');
    const gx = Math.max(0.3, lw / 2 - 2.0), gz = Math.max(0.3, ld / 2 - 2.0);
    for (const [sx, sz, h] of [[-1, -1, 0.8], [1, 1, 0.95], [1, -1, 0.7]]) {
      b.box(sx * gx, topY + 0.42, sz * gz, 1.2, 0.55, 1.2, '#4f9a48', 0.5 + rand() * 0.5);
    }
    b.box(0, topY + 0.28, 0, 0.8, 0.18, 0.8, '#f6c233', 0.4);
    return;
  }
  // Mechanical penthouse on one corner.
  const [px, pz] = pick();
  b.box(px, topY + 0.72, pz, 2.25, 1.45, 1.95, spec.trim);
  b.box(px, topY + 1.5, pz, 2.45, 0.16, 2.15, spec.roof || '#4b5563');
  b.box(px - 0.5, topY + 0.6, pz + 0.99, 0.7, 0.9, 0.08, '#39424e');
  // AC units on another corner.
  const [ax, az] = pick();
  b.box(ax, topY + 0.34, az, 1.15, 0.68, 0.95, '#b9bec4');
  b.box(ax, topY + 0.71, az, 0.8, 0.1, 0.65, '#5a6470');
  if (spec.waterTank) {
    const [wx, wz] = pick();
    b.box(wx, topY + 0.15, wz, 1.95, 0.3, 1.95, '#6d5a49');
    b.prism(wx, topY + 1.55, wz, 1.0, 0.94, 1.75, 10, '#9a7654');
    b.prism(wx, topY + 2.82, wz, 1.08, 0.05, 0.8, 10, '#5b4c40');
    b.box(wx, topY + 1.9, wz, 2.06, 0.12, 2.06, '#6d5a49');
  }
  if (spec.antenna) {
    const [nx, nz] = pick();
    b.prism(nx, topY + 1.7, nz, 0.09, 0.05, 3.4, 5, '#3f4854');
    b.box(nx, topY + 2.5, nz, 0.9, 0.1, 0.1, '#3f4854');
    b.box(nx, topY + 3.0, nz, 0.6, 0.1, 0.1, '#3f4854');
  }
}

function buildTower(b, spec, lw, ld, rand) {
  const h = spec.h;
  const body = spec.body;
  const trim = spec.trim || '#e9e5db';
  const glass = spec.glass || '#5d8fbb';
  const roofC = spec.roof || '#4a515d';
  const accent = spec.accent || '#e8483f';
  const style = spec.style || 'ribbon';

  b.box(0, 0.22, 0, lw + 0.9, 0.44, ld + 0.9, '#c1beb6');
  // Podium with glazed storefront ring + canopy.
  const podH = 3.6;
  b.box(0, 0.44 + podH / 2, 0, lw + 0.7, podH, ld + 0.7, spec.podium || trim);
  b.box(0, 0.44 + 1.55, 0, lw + 0.82, 1.7, ld + 0.82, '#43648c');
  const bays = Math.max(3, Math.round(lw / 3.2));
  for (let i = 1; i < bays; i++) {
    const x = -lw / 2 - 0.41 + (i / bays) * (lw + 0.82);
    b.box(x, 0.44 + 1.55, (ld + 0.82) / 2 + 0.03, 0.18, 1.7, 0.1, spec.podium || trim);
    b.box(x, 0.44 + 1.55, -(ld + 0.82) / 2 - 0.03, 0.18, 1.7, 0.1, spec.podium || trim);
  }
  b.box(0, 0.44 + 2.72, (ld + 0.7) / 2 + 0.72, Math.min(4.6, lw * 0.48), 0.22, 1.5, accent);
  b.box(0, 0.44 + 1.3, (ld + 0.7) / 2 + 0.06, 1.8, 2.5, 0.16, '#2f3d4f');
  b.box(0, 0.44 + podH + 0.16, 0, lw + 0.95, 0.32, ld + 0.95, trim);

  const y0 = 0.44 + podH + 0.32;
  const shaftH = Math.max(2, h - y0);
  b.box(0, y0 + shaftH / 2, 0, lw, shaftH, ld, body);
  const yMid = y0 + shaftH / 2;

  if (style === 'curtain') {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.box(sx * lw / 2, yMid, sz * ld / 2, 0.62, shaftH, 0.62, trim);
    }
    b.box(0, yMid, ld / 2 + 0.07, 0.3, shaftH, 0.16, trim);
    b.box(0, yMid, -ld / 2 - 0.07, 0.3, shaftH, 0.16, trim);
    b.box(lw / 2 + 0.07, yMid, 0, 0.16, shaftH, 0.3, trim);
    b.box(-lw / 2 - 0.07, yMid, 0, 0.16, shaftH, 0.3, trim);
    for (let y = y0 + 1.1; y < h - 0.8; y += 2.7) {
      b.box(0, y, 0, lw + 0.18, 0.3, ld + 0.18, trim, 0, 0.97);
    }
  } else {
    addGlassBands(b, lw, ld, y0 + 1.5, h - 1.0, 2.7, glass);
    if (spec.stripe) {
      b.box(0, yMid, ld / 2 + 0.05, 1.15, shaftH, 0.18, spec.stripe);
      b.box(0, yMid, -ld / 2 - 0.05, 1.15, shaftH, 0.18, spec.stripe);
      b.box(lw / 2 + 0.05, yMid, 0, 0.18, shaftH, 1.15, spec.stripe);
      b.box(-lw / 2 - 0.05, yMid, 0, 0.18, shaftH, 1.15, spec.stripe);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.box(sx * lw / 2, yMid, sz * ld / 2, 0.5, shaftH, 0.5, trim);
    }
  }

  // Cornice and roof deck.
  b.box(0, h + 0.22, 0, lw + 0.58, 0.44, ld + 0.58, trim);
  b.box(0, h + 0.5, 0, lw - 0.7, 0.14, ld - 0.7, roofC);
  let topY = h + 0.57;
  let crownTop = topY;

  if (spec.stepped) {
    const w2 = lw * 0.66, d2 = ld * 0.66, h2 = 2.5;
    b.box(0, topY + h2 / 2, 0, w2, h2, d2, body);
    b.box(0, topY + h2 * 0.55, 0, w2 + 0.16, 0.95, d2 + 0.16, glass, 0, 1.04);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(sx * w2 / 2, topY + h2 / 2, sz * d2 / 2, 0.5, h2, 0.5, trim);
    b.box(0, topY + h2 + 0.15, 0, w2 + 0.44, 0.3, d2 + 0.44, trim);
    b.box(0, topY + h2 + 0.36, 0, w2 - 0.5, 0.12, d2 - 0.5, roofC);
    topY += h2 + 0.42;
    if (spec.spire) {
      const w3 = w2 * 0.52, d3 = d2 * 0.52, h3 = 1.3;
      b.box(0, topY + h3 / 2, 0, w3, h3, d3, trim);
      b.box(0, topY + h3 + 0.12, 0, w3 + 0.34, 0.24, d3 + 0.34, trim);
      b.box(0, topY + h3 + 0.3, 0, w3 - 0.4, 0.12, d3 - 0.4, roofC);
      topY += h3 + 0.36;
    }
    crownTop = topY;
    if (spec.spire) {
      const sh = spec.spire;
      b.prism(0, topY + sh / 2, 0, 0.18, 0.05, sh, 6, '#4a5361');
      b.box(0, topY + sh * 0.45, 0, 0.9, 0.1, 0.1, '#4a5361');
      b.box(0, topY + sh * 0.7, 0, 0.6, 0.1, 0.1, '#4a5361');
      topY += sh;
    }
  } else {
    addRoofClutter(b, lw, ld, topY, spec, rand);
    crownTop = topY + 1.6;
  }
  if (spec.antenna && !spec.stepped) crownTop = topY + 3.4;
  return { topY, crownTop };
}

function buildApartment(b, spec, lw, ld, rand) {
  const h = spec.h;
  const body = spec.body;
  const trim = spec.trim || '#f1ece2';
  const glass = spec.glass || '#6f9dc6';
  const roofC = spec.roof || '#4b5563';
  const accent = spec.accent || '#e8483f';

  b.box(0, 0.22, 0, lw + 0.8, 0.44, ld + 0.8, '#c1beb6');
  b.box(0, 0.44 + h / 2, 0, lw, h, ld, body);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box(sx * lw / 2, 0.44 + h / 2, sz * ld / 2, 0.52, h, 0.52, trim);
  }
  addGlassBands(b, lw, ld, 3.3, h - 1.1, 2.9, glass);
  // Entrance + ground-floor windows on the front.
  const fz = ld / 2;
  b.box(0, 2.6, fz + 0.62, 2.7, 0.2, 1.35, accent);
  b.box(0, 1.6, fz + 0.06, 1.5, 2.25, 0.14, '#3a4654');
  b.box(-lw * 0.27, 1.8, fz + 0.05, lw * 0.24, 1.5, 0.1, '#43648c');
  b.box(lw * 0.27, 1.8, fz + 0.05, lw * 0.24, 1.5, 0.1, '#43648c');
  if (spec.balconies) {
    const bw = lw * 0.52;
    for (let y = 3.3; y < h - 1.4; y += 2.9) {
      b.box(0, y - 0.52, fz + 0.42, bw, 0.14, 0.85, trim);
      b.box(0, y - 0.2, fz + 0.82, bw, 0.4, 0.08, '#6f7a86');
      b.box(-bw / 2 + 0.05, y - 0.32, fz + 0.42, 0.08, 0.5, 0.85, '#6f7a86');
      b.box(bw / 2 - 0.05, y - 0.32, fz + 0.42, 0.08, 0.5, 0.85, '#6f7a86');
    }
  }
  b.box(0, h + 0.2, 0, lw + 0.5, 0.4, ld + 0.5, trim);
  b.box(0, h + 0.46, 0, lw - 0.7, 0.14, ld - 0.7, roofC);
  const topY = h + 0.53;
  addRoofClutter(b, lw, ld, topY, spec, rand);
  return { topY, crownTop: topY + 1.6 };
}

function buildShop(b, spec, lw, ld, rand) {
  const h = spec.h || 4.6;
  const body = spec.body;
  const trim = spec.trim || '#f3ede2';
  const roofC = spec.roof || '#4b5563';
  const fz = ld / 2;
  const awn = spec.awning || ['#e8483f', '#f7f3ea'];
  const accent = spec.accent || awn[0];

  b.box(0, 0.2, 0, lw + 0.7, 0.4, ld + 0.7, '#c1beb6');
  b.box(0, 0.4 + h / 2, 0, lw, h, ld, body);
  // Storefront glazing + door.
  b.box(-lw * 0.14, 2.05, fz + 0.04, lw * 0.56, 1.85, 0.12, '#4a6d96');
  b.box(-lw * 0.14, 2.55, fz + 0.1, lw * 0.56, 0.1, 0.06, trim);
  b.box(lw * 0.3, 1.58, fz + 0.04, 0.95, 2.3, 0.14, spec.door || '#2f5a6e');
  b.box(lw * 0.3, 2.82, fz + 0.06, 1.34, 0.14, 0.16, trim);
  for (const sx of [-1, 1]) {
    b.box(sx * (lw / 2 + 0.04), 2.05, ld * 0.1, 0.12, 1.55, ld * 0.42, '#4a6d96');
    b.box(sx * (lw / 2 + 0.04), 2.05, -ld * 0.25, 0.12, 1.55, ld * 0.2, '#4a6d96');
  }
  b.box(-lw * 0.1, 2.05, -fz - 0.04, lw * 0.5, 1.6, 0.12, '#4a6d96');
  // Striped awning.
  const n = Math.max(3, Math.round(lw / 1.7));
  const sw = (lw * 0.84) / n;
  const awY = Math.min(h - 0.85, 3.2);
  for (let i = 0; i < n; i++) {
    const x = -lw * 0.42 + sw * (i + 0.5);
    b.box(x, awY, fz + 0.76, sw + 0.02, 0.16, 1.45, i % 2 === 0 ? awn[0] : awn[1]);
  }
  b.box(0, awY - 0.22, fz + 1.46, lw * 0.84, 0.34, 0.1, awn[0]);
  // Shop sign band.
  const signCols = spec.sign || [accent, '#f7f3ea', '#2f7fd1'];
  const nb = 3;
  const bw = (lw * 0.58) / nb;
  const signY = h - 0.42;
  b.box(0, signY, fz + 0.08, lw * 0.58 + 0.26, 0.74, 0.12, '#3b4452');
  for (let i = 0; i < nb; i++) {
    b.box(-lw * 0.29 + bw * (i + 0.5), signY, fz + 0.13, bw - 0.1, 0.48, 0.08, signCols[i % signCols.length]);
  }
  // Cornice + roof deck.
  b.box(0, h + 0.2, 0, lw + 0.45, 0.4, ld + 0.45, trim);
  b.box(0, h + 0.46, 0, lw - 0.55, 0.14, ld - 0.55, roofC);
  const topY = h + 0.53;

  if (spec.roofSign) {
    const pw = Math.min(lw - 2.4, 7.6), ph = 1.75;
    const pz = ld / 2 - 1.55;
    b.box(-pw * 0.32, topY + 0.95, pz, 0.18, 1.9, 0.18, '#3c4450');
    b.box(pw * 0.32, topY + 0.95, pz, 0.18, 1.9, 0.18, '#3c4450');
    b.box(0, topY + 2.1, pz, pw + 0.3, ph + 0.3, 0.2, '#3c4450');
    b.box(0, topY + 2.1, pz + 0.2, pw + 0.6, 0.16, 0.4, accent);
    const cols = spec.roofSign;
    const k = cols.length;
    const cw = pw / k;
    for (let i = 0; i < k; i++) {
      b.box(-pw / 2 + cw * (i + 0.5), topY + 2.1, pz + 0.15, cw - 0.08, ph, 0.08, cols[i % k]);
    }
  } else {
    // Small roof hatch + AC.
    b.box(-lw / 2 + 2.2, topY + 0.45, -ld / 2 + 2.0, 1.7, 0.9, 1.5, trim);
    b.box(lw / 2 - 2.2, topY + 0.34, ld / 2 - 2.3, 1.1, 0.68, 0.9, '#b9bec4');
    b.box(lw / 2 - 2.2, topY + 0.71, ld / 2 - 2.3, 0.78, 0.1, 0.62, '#5a6470');
  }
  return { topY, crownTop: topY + 1.6 };
}

function buildStation(b, spec, lw, ld, rand) {
  b.box(0, 0.2, 0, lw + 0.8, 0.4, ld + 0.8, '#c1beb6');
  const bodyH = 4.3;
  b.box(0, 0.4 + bodyH / 2, 0, lw - 1.4, bodyH, ld - 2.0, '#ede7db');
  b.box(0, 0.95, 0, lw - 1.34, 0.9, ld - 1.94, '#2f8fb0');
  const fz = (ld - 2.0) / 2;
  // Ticket hall glazing + doors.
  for (const x of [-4.6, 4.6]) b.box(x, 2.5, fz + 0.05, 2.5, 1.9, 0.12, '#4a6d96');
  for (const x of [-1.25, 1.25]) {
    b.box(x, 1.75, fz + 0.05, 1.5, 2.45, 0.14, '#2f5a6e');
    b.box(x, 3.12, fz + 0.06, 1.9, 0.16, 0.18, '#f7f3ea');
  }
  for (const sx of [-1, 1]) {
    b.box(sx * ((lw - 1.4) / 2 + 0.04), 2.3, -0.3, 0.12, 1.7, 3.6, '#4a6d96');
    b.box(sx * ((lw - 1.4) / 2 + 0.04), 2.3, -2.5, 0.12, 1.7, 0.8, '#4a6d96');
  }
  b.box(0, 4.56, 0, lw - 1.1, 0.26, ld - 1.8, '#f7f3ea');
  b.box(0, 4.74, 0, lw - 1.6, 0.22, ld - 2.2, '#3b4654');
  // Skylight.
  b.box(0, 4.9, -0.9, 7.4, 0.22, 2.1, '#8fd0ea');
  for (const x of [-2.4, 0, 2.4]) b.box(x, 4.98, -0.9, 0.18, 0.16, 2.2, '#f7f3ea');

  // Platform canopy stepping down towards the street (local +z).
  const postZ = ld / 2 + 1.3;
  for (const x of [-6.8, -2.3, 2.3, 6.8]) {
    b.box(x, 2.0, postZ, 0.2, 3.2, 0.2, '#3b4654');
    b.box(x, 0.55, postZ, 0.42, 0.5, 0.42, '#3b4654');
  }
  b.box(0, 3.68, ld / 2 - 0.1, lw - 0.3, 0.14, 1.7, '#8fd0ea');
  b.box(0, 3.5, postZ - 0.35, lw - 0.3, 0.14, 1.6, '#7cc4e2');
  b.box(0, 3.3, postZ + 0.85, lw - 0.3, 0.14, 1.3, '#6cb8d8');
  for (const x of [-6.8, -2.3, 2.3, 6.8]) {
    b.box(x, 3.62, ld / 2 - 0.1, 0.16, 0.14, 1.75, '#f7f3ea');
    b.box(x, 3.44, postZ - 0.35, 0.16, 0.14, 1.65, '#f7f3ea');
    b.box(x, 3.24, postZ + 0.85, 0.16, 0.14, 1.35, '#f7f3ea');
  }
  // Horizontal canopy fascia.
  b.box(0, 3.05, postZ + 1.5, lw - 0.2, 0.32, 0.14, '#2f8fb0');

  // Rooftop "M" metro sign facing the street.
  const sz = 1.6;
  b.box(0, 6.4, sz, 3.9, 2.5, 0.22, '#f7f3ea');
  b.box(0, 6.4, sz + 0.13, 3.5, 2.1, 0.16, '#2f7fd1');
  b.beam(-0.95, 5.65, sz + 0.24, -0.95, 7.15, sz + 0.24, 0.36, 0.14, '#f8f5ee', true);
  b.beam(0.95, 5.65, sz + 0.24, 0.95, 7.15, sz + 0.24, 0.36, 0.14, '#f8f5ee', true);
  b.beam(-0.95, 7.1, sz + 0.24, 0.0, 6.1, sz + 0.24, 0.34, 0.14, '#f8f5ee', true);
  b.beam(0.95, 7.1, sz + 0.24, 0.0, 6.1, sz + 0.24, 0.34, 0.14, '#f8f5ee', true);
  b.box(-1.5, 5.2, sz, 0.18, 1.2, 0.18, '#3b4654');
  b.box(1.5, 5.2, sz, 0.18, 1.2, 0.18, '#3b4654');

  // Station clock on the east side of the roof.
  const cx = 5.2, cy = 5.95, cz = 1.75;
  b.box(cx, cy - 0.1, cz, 2.15, 2.3, 0.28, '#e8483f');
  b.discZ(cx, cy, cz + 0.17, 0.95, 0.14, 14, '#f8f5ee', 1);
  b.box(cx, cy + 0.42, cz + 2, 0.14, 0.72, 0.08, '#2f3b4d');
  b.box(cx + 0.24, cy, cz + 2, 0.56, 0.14, 0.08, '#2f3b4d');
  b.box(cx - 0.62, cy, cz + 2, 0.2, 0.2, 0.08, '#2f3b4d');
  b.box(cx + 0.62, cy, cz + 2, 0.2, 0.2, 0.08, '#2f3b4d');
  b.box(cx, cy + 0.62, cz + 2, 0.2, 0.2, 0.08, '#2f3b4d');
  b.box(cx, cy - 0.62, cz + 2, 0.2, 0.2, 0.08, '#2f3b4d');
  b.box(cx, 5.6, cz - 0.0, 0.2, 1.0, 0.2, '#3b4654');
  return { topY: 7.4, crownTop: 7.6 };
}

function buildCivic(b, spec, lw, ld, rand) {
  // Grand domed civic hall with columned portico (local 22 x 14, front +z).
  b.box(0, 0.3, 0, lw + 2.2, 0.6, ld + 2.4, '#cfc9bd');
  b.box(0, 0.68, 0.4, lw + 1.2, 0.25, ld + 1.4, '#dcd5c8');
  for (let i = 0; i < 3; i++) {
    b.box(0, 0.16 + i * 0.22, ld / 2 + 2.25 - i * 0.45, 12.4 - i * 0.8, 0.22, 1.3, i % 2 ? '#d6cfc2' : '#cec7ba');
  }
  const baseY = 0.8;
  const bodyH = 6.4;
  b.box(0, baseY + bodyH / 2, -0.6, lw - 2, bodyH, ld - 3.2, '#eae0cc');
  // End pavilions.
  for (const sx of [-1, 1]) {
    const px = sx * (lw / 2 - 2.6);
    b.box(px, baseY + bodyH / 2, 0.8, 4.6, bodyH, ld - 4.0, '#e5dac5');
    b.box(px, baseY + bodyH + 0.2, 0.8, 5.1, 0.4, ld - 3.5, '#d4c8b1');
    for (const wx of [-1.1, 1.1]) {
      b.box(px + wx, baseY + 3.1, 0.8 + (ld - 4.0) / 2 + 0.04, 0.85, 2.9, 0.14, '#4a6d96');
    }
    b.box(px, baseY + 3.1, 0.8 - (ld - 4.0) / 2 - 0.04, 2.4, 2.4, 0.14, '#4a6d96');
  }
  b.box(0, baseY + bodyH + 0.18, -0.6, lw - 1.4, 0.4, ld - 2.6, '#f2ece0');
  // Tall side windows on the main hall.
  for (const sx of [-1, 1]) {
    for (const wz of [-3.4, -0.8, 1.8]) {
      b.box(sx * (lw / 2 - 1.03), baseY + 3.4, wz, 0.12, 2.8, 1.1, '#4a6d96');
    }
  }
  // Portico columns + entablature + pediment.
  const colZ = ld / 2 - 0.6;
  for (let i = 0; i < 6; i++) {
    const cx = -6.25 + i * 2.5;
    b.prism(cx, baseY + 3.2, colZ, 0.38, 0.33, 6.4, 8, '#f6f2e8');
    b.box(cx, baseY + 0.15, colZ, 1.05, 0.3, 1.05, '#ded7ca');
    b.box(cx, baseY + 6.28, colZ, 1.05, 0.26, 1.05, '#f6f2e8');
  }
  b.box(0, baseY + 6.62, colZ - 0.45, 15.0, 0.8, 3.7, '#efe7d7');
  b.gable(0, baseY + 7.02, colZ - 0.45, 15.4, 3.7, 2.35, '#e3d6bf', true);
  b.discZ(0, baseY + 7.85, colZ - 0.45 + 1.86, 0.72, 0.12, 12, '#f6c233', 1);
  // Recessed doors behind columns.
  b.box(0, baseY + 2.0, ld / 2 - 2.6, 2.9, 4.0, 0.24, '#31506b');
  b.box(0, baseY + 4.08, ld / 2 - 2.55, 3.4, 0.24, 0.3, '#f6f2e8');
  // Drum + patina dome.
  const dz = -1.4;
  const drumBase = baseY + bodyH + 0.38;
  b.prism(0, drumBase + 1.05, dz, 3.65, 3.65, 2.1, 16, '#e9dfcc');
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    b.box(Math.sin(a) * 3.5, drumBase + 1.05, dz + Math.cos(a) * 3.5, 0.5, 1.8, 0.5, k % 2 ? '#f6f2e8' : '#4a6d96', a);
  }
  b.box(0, drumBase + 2.2, dz, 7.7, 0.3, 7.7, '#f2ece0', Math.PI / 4);
  b.prism(0, drumBase + 2.35 + 1.85, dz, 3.45, 0.32, 3.7, 16, '#3f9a92');
  b.prism(0, drumBase + 2.35 + 3.7 + 0.42, dz, 0.58, 0.42, 0.84, 8, '#f2ece0');
  b.prism(0, drumBase + 2.35 + 3.7 + 0.84 + 0.5, dz, 0.5, 0.02, 1.0, 8, '#3f9a92');
  b.prism(0, drumBase + 2.35 + 3.7 + 0.84 + 1.05, dz, 0.26, 0.26, 0.45, 8, '#f6c233');
  const spireBase = drumBase + 2.35 + 3.7 + 0.84 + 1.2;
  b.beam(0, spireBase, dz, 0, spireBase + 2.1, dz, 0.28, 0.28, '#4a5360');
  b.prism(0, spireBase + 2.16, dz, 0.2, 0.16, 0.16, 6, '#f6c233');
  b.box(0.7, spireBase + 1.68, dz, 1.05, 0.62, 0.08, '#e8483f');
  b.box(0.7, spireBase + 1.68, dz, 1.05, 0.2, 0.1, '#f8f5ee');
  return { topY: spireBase + 2.0, crownTop: spireBase + 2.0 };
}

// ---------------------------------------------------------------------------
// Building placement table — every footprint verified against kit.distToCenterline
// and the landmass coast. w = world X extent, d = world Z extent, front = street side.
// ---------------------------------------------------------------------------

const BUILDINGS = [
  // Pocket (outside the sweep / left straight): old-town corner + fairground
  { id: 'p1', x: -70, z: -56, w: 13, d: 13, front: 'S', kind: 'tower', h: 19, style: 'curtain', body: '#5f93c4', trim: '#e8e4da', roof: '#3c4654', accent: '#f6c233', antenna: true },
  { id: 'p2', x: -68, z: -36, w: 11, d: 11, front: 'S', kind: 'apartment', h: 12, body: '#d9b98f', trim: '#f1ebe0', glass: '#6f9cc4', roof: '#a8563f', accent: '#2f7fd1', waterTank: true, balconies: true },
  { id: 'p3', x: -112, z: -32, w: 13, d: 12, front: 'E', kind: 'apartment', h: 9.5, body: '#cf7a5f', trim: '#efe6d6', glass: '#77a6cf', roof: '#5a6472', accent: '#f6c233', balconies: true },

  // North block: shop row facing the top straight (front N)
  { id: 'nA', x: 8, z: -78.5, w: 12, d: 8, front: 'N', kind: 'shop', h: 4.4, body: '#f0e9dc', roof: '#c0553f', awning: ['#e8483f', '#f7f3ea'], sign: ['#f6c233', '#e8483f', '#2f7fd1'], accent: '#e8483f' },
  { id: 'nB', x: 24, z: -78.5, w: 12, d: 8, front: 'N', kind: 'shop', h: 4.8, body: '#e9c76b', roof: '#5a6472', awning: ['#2f7fd1', '#f7f3ea'], sign: ['#e8483f', '#f7f3ea', '#22b3a3'], accent: '#2f7fd1' },
  { id: 'nC', x: 40, z: -80, w: 12, d: 8, front: 'N', kind: 'shop', h: 4.3, body: '#7fc4b4', roof: '#3b4654', awning: ['#e8483f', '#f7f3ea'], sign: ['#f6c233', '#2f7fd1', '#f7f3ea'], accent: '#e8483f' },
  { id: 'nD', x: 58, z: -84, w: 14, d: 9, front: 'N', kind: 'shop', h: 5.2, body: '#e6d9c0', roof: '#b05743', awning: ['#22b3a3', '#f7f3ea'], sign: ['#f6c233', '#2f7fd1', '#e8483f'], accent: '#22b3a3', roofSign: ['#e8483f', '#f6c233', '#2f7fd1', '#f7f3ea'] },
  { id: 'nE', x: 78, z: -84, w: 12, d: 9, front: 'N', kind: 'shop', h: 4.6, body: '#e58a76', roof: '#4b5563', awning: ['#f6c233', '#f7f3ea'], sign: ['#2f7fd1', '#f7f3ea', '#f6c233'], accent: '#f6c233', roofSign: ['#22b3a3', '#f7f3ea', '#e8483f', '#f6c233'] },
  { id: 'nF', x: 97, z: -82, w: 12, d: 9, front: 'N', kind: 'shop', h: 4.5, body: '#d6dde3', roof: '#3b7f86', awning: ['#e8483f', '#f7f3ea'], sign: ['#f6c233', '#e8483f', '#22b3a3'], accent: '#e8483f' },

  // North row 2: skyline facing Skyline Avenue / park (front S)
  { id: 'nG', x: 18, z: -57, w: 13, d: 13, front: 'S', kind: 'tower', h: 18, style: 'ribbon', body: '#e4d2b4', trim: '#f3ede2', glass: '#6f9dc6', roof: '#4b5563', accent: '#e8483f', stripe: '#c96a55' },
  { id: 'nH', x: 38, z: -55, w: 12, d: 12, front: 'S', kind: 'tower', h: 14, style: 'curtain', body: '#6fa6d4', trim: '#ece8de', roof: '#3c4654', accent: '#2f7fd1', antenna: true },
  { id: 'nI', x: 58, z: -56, w: 14, d: 12, front: 'S', kind: 'apartment', h: 10.8, body: '#c96a55', trim: '#f0e7d8', glass: '#77a6cf', roof: '#5a6472', accent: '#f6c233', balconies: true, waterTank: true },
  { id: 'nJ', x: 78, z: -56, w: 14, d: 12, front: 'S', kind: 'apartment', h: 12.5, body: '#7fbfb2', trim: '#f2ede2', glass: '#5d8fbb', roof: '#3b7f86', accent: '#f6c233', garden: true },
  { id: 'nK', x: 99, z: -57, w: 12, d: 12, front: 'S', kind: 'tower', h: 17, style: 'ribbon', body: '#e8cfa9', trim: '#f5efe4', glass: '#5d8fbb', roof: '#b05743', accent: '#2f7fd1', stripe: '#2f7fd1' },

  // East block (Skyline Square): tower cluster around the plaza
  { id: 'eM', x: 100, z: -18, w: 14, d: 14, front: 'W', kind: 'tower', h: 24, style: 'curtain', body: '#5b8fc4', trim: '#ede9df', roof: '#39424e', accent: '#f6c233', antenna: true },
  { id: 'eN', x: 101, z: 5, w: 14, d: 14, front: 'W', kind: 'tower', h: 18, style: 'ribbon', body: '#e9d7bb', trim: '#f5f0e6', glass: '#6f9dc6', roof: '#3b7f86', accent: '#e8483f', stripe: '#4f869c' },
  { id: 'eO', x: 100, z: 26, w: 12, d: 12, front: 'W', kind: 'tower', h: 13, style: 'ribbon', body: '#cf7a5f', trim: '#f2e8da', glass: '#6f9dc6', roof: '#5a6472', accent: '#f6c233' },
  { id: 'eP', x: 124, z: -17, w: 16, d: 16, front: 'E', kind: 'tower', h: 24, style: 'curtain', body: '#4f86bb', trim: '#f0ece2', glass: '#5d8fbb', roof: '#333c48', accent: '#f6c233', stepped: true, spire: 3.0, beacon: true },
  { id: 'eQ', x: 126, z: 6, w: 15, d: 15, front: 'E', kind: 'tower', h: 22, style: 'ribbon', body: '#efece4', trim: '#f5f1e8', glass: '#5d8fbb', roof: '#39424e', accent: '#22b3a3', stripe: '#2f8fb0', helipad: true },
  { id: 'eR', x: 124, z: 27, w: 14, d: 14, front: 'E', kind: 'tower', h: 15, style: 'ribbon', body: '#d9916a', trim: '#f4ecdf', glass: '#6f9dc6', roof: '#4b5563', accent: '#2f7fd1' },

  // West strip: apartments along Library Lane / left straight (front W)
  { id: 'wS', x: -16, z: -50, w: 10, d: 14, front: 'W', kind: 'apartment', h: 12.5, body: '#e8cfa9', trim: '#f5efe4', glass: '#6f9dc6', roof: '#b05743', accent: '#2f7fd1', balconies: true },
  { id: 'wT', x: -16, z: -28, w: 10, d: 14, front: 'W', kind: 'apartment', h: 9.5, body: '#e58a76', trim: '#f4ece0', glass: '#6f9dc6', roof: '#4b5563', accent: '#f6c233' },
  { id: 'wU', x: -16, z: -4, w: 10, d: 18, front: 'W', kind: 'tower', h: 15, style: 'ribbon', body: '#7fbfb2', trim: '#f2ede2', glass: '#5585b3', roof: '#3b7f86', accent: '#e8483f', stripe: '#f2ede2' },
  { id: 'wV', x: -16, z: 20, w: 10, d: 16, front: 'W', kind: 'apartment', h: 11, body: '#e0d6c4', trim: '#f4efe6', glass: '#6f9dc6', roof: '#5a6472', accent: '#22b3a3', waterTank: true },

  // South block between Market St and the boulevard promenade
  { id: 'sW1', x: 11, z: 64, w: 14, d: 14, front: 'S', kind: 'apartment', h: 11.5, body: '#d9916a', trim: '#f5ead9', glass: '#6f9dc6', roof: '#b05743', accent: '#2f7fd1', balconies: true },
  { id: 'sW2', x: 30, z: 64, w: 13, d: 14, front: 'S', kind: 'apartment', h: 8.8, body: '#efeae0', trim: '#dcd5c7', glass: '#6f9dc6', roof: '#4b5563', accent: '#e8483f', waterTank: true },
  { id: 'sW3', x: 47, z: 65, w: 12, d: 12, front: 'S', kind: 'apartment', h: 10.2, body: '#eac466', trim: '#f7f2e6', glass: '#5585b3', roof: '#3b7f86', accent: '#e8483f', garden: true },
  { id: 'sX1', x: 10, z: 92, w: 12, d: 10, front: 'S', kind: 'shop', h: 4.5, body: '#f0e9dc', roof: '#c0553f', awning: ['#e8483f', '#f7f3ea'], sign: ['#2f7fd1', '#f6c233', '#e8483f'], accent: '#e8483f' },
  { id: 'sX2', x: 27, z: 92, w: 14, d: 10, front: 'S', kind: 'shop', h: 5.4, body: '#e9c76b', roof: '#4b5563', awning: ['#2f7fd1', '#f7f3ea'], sign: ['#e8483f', '#f7f3ea', '#22b3a3'], accent: '#2f7fd1', roofSign: ['#e8483f', '#f6c233', '#f7f3ea', '#2f7fd1'] },
  { id: 'sX3', x: 46, z: 92, w: 12, d: 10, front: 'S', kind: 'shop', h: 4.2, body: '#84c4b6', roof: '#37475c', awning: ['#f6c233', '#f7f3ea'], sign: ['#e8483f', '#f7f3ea', '#2f7fd1'], accent: '#f6c233' },

  // South-east block around the arena
  { id: 'y1', x: 112, z: 56, w: 12, d: 12, front: 'S', kind: 'apartment', h: 13.5, body: '#e4d2b4', trim: '#f5efe4', glass: '#6f9dc6', roof: '#3b7f86', accent: '#e8483f', balconies: true },
  { id: 'y2', x: 112, z: 72, w: 10, d: 12, front: 'W', kind: 'apartment', h: 9.5, body: '#cf7a5f', trim: '#f2e8da', glass: '#6f9dc6', roof: '#4b5563', accent: '#f6c233', waterTank: true },
  { id: 'y3', x: 116, z: 89, w: 11, d: 11, front: 'S', kind: 'apartment', h: 8.2, body: '#7fc4b4', trim: '#f2ede2', glass: '#5585b3', roof: '#5a6472', accent: '#e8483f' },

  // East end of Market Street (bookend tower on the right straight)
  { id: 'eS', x: 138, z: 54, w: 10, d: 10, front: 'N', kind: 'tower', h: 16, style: 'ribbon', body: '#e8cfa9', trim: '#f5efe4', glass: '#5d8fbb', roof: '#2f7c80', accent: '#e8483f', stripe: '#c96a55' },

  // South-west civic district
  { id: 'sw2', x: -78, z: 58, w: 12, d: 12, front: 'N', kind: 'apartment', h: 13, body: '#e9d7bb', trim: '#f5f0e6', glass: '#6f9dc6', roof: '#b05743', accent: '#2f7fd1', waterTank: true },
  { id: 'sw4', x: -24, z: 62, w: 12, d: 12, front: 'S', kind: 'apartment', h: 10.8, body: '#7fbfb2', trim: '#f2ede2', glass: '#5585b3', roof: '#3b7f86', accent: '#e8483f', garden: true },
  { id: 'sw5', x: -24, z: 86, w: 12, d: 11, front: 'S', kind: 'shop', h: 5.2, body: '#f0e6d6', roof: '#c0553f', awning: ['#2f7fd1', '#f7f3ea'], sign: ['#f6c233', '#e8483f', '#2f7fd1'], accent: '#2f7fd1' },

  // Outer south side of the boulevard (front N, facing the start straight)
  { id: 'z2', x: -12, z: 143, w: 12, d: 9, front: 'N', kind: 'shop', h: 5.0, body: '#e58a76', roof: '#4b5563', awning: ['#22b3a3', '#f7f3ea'], sign: ['#f6c233', '#f7f3ea', '#e8483f'], accent: '#22b3a3', roofSign: ['#e8483f', '#f7f3ea', '#2f7fd1', '#f6c233'] },
  { id: 'z3', x: 16, z: 143, w: 12, d: 9, front: 'N', kind: 'shop', h: 4.6, body: '#84c4b6', roof: '#37475c', awning: ['#f6c233', '#f7f3ea'], sign: ['#e8483f', '#f7f3ea', '#2f7fd1'], accent: '#f6c233' },
  { id: 'z4', x: 44, z: 143, w: 12, d: 9, front: 'N', kind: 'shop', h: 5.2, body: '#f0e9dc', roof: '#c0553f', awning: ['#e8483f', '#f7f3ea'], sign: ['#2f7fd1', '#f7f3ea', '#f6c233'], accent: '#e8483f', roofSign: ['#f6c233', '#2f7fd1', '#f7f3ea', '#e8483f'] },
  { id: 'z5', x: 72, z: 143.5, w: 16, d: 8.5, front: 'N', kind: 'station', accent: '#2f7fd1' },
  { id: 'z6', x: 104, z: 142, w: 12, d: 9, front: 'N', kind: 'shop', h: 4.3, body: '#e9c76b', roof: '#4b5563', awning: ['#2f7fd1', '#f7f3ea'], sign: ['#e8483f', '#f6c233', '#22b3a3'], accent: '#2f7fd1' },

  // Outer north side of the top straight (front S, facing the track)
  { id: 'g1', x: 8, z: -128, w: 12, d: 9, front: 'S', kind: 'shop', h: 4.5, body: '#e58a76', roof: '#4b5563', awning: ['#2f7fd1', '#f7f3ea'], sign: ['#f6c233', '#f7f3ea', '#e8483f'], accent: '#2f7fd1' },
  { id: 'g2', x: 32, z: -129, w: 12, d: 9, front: 'S', kind: 'shop', h: 5.0, body: '#e8cfa9', roof: '#b05743', awning: ['#e8483f', '#f7f3ea'], sign: ['#2f7fd1', '#f6c233', '#e8483f'], accent: '#e8483f', roofSign: ['#2f7fd1', '#f7f3ea', '#f6c233', '#e8483f'] },

  // Outer east side of the right straight (front W)
  { id: 'h1', x: 197, z: -56, w: 9, d: 12, front: 'W', kind: 'shop', h: 4.6, body: '#f0e9dc', roof: '#3b7f86', awning: ['#2f7fd1', '#f7f3ea'], sign: ['#f6c233', '#e8483f', '#f7f3ea'], accent: '#2f7fd1' },
  { id: 'h0', x: 197, z: -40, w: 9, d: 12, front: 'W', kind: 'shop', h: 5.0, body: '#84c4b6', roof: '#c0553f', awning: ['#f6c233', '#f7f3ea'], sign: ['#e8483f', '#f7f3ea', '#22b3a3'], accent: '#f6c233' },
  { id: 'h5', x: 197, z: 22, w: 9, d: 12, front: 'W', kind: 'shop', h: 4.5, body: '#e9c76b', roof: '#4b5563', awning: ['#e8483f', '#f7f3ea'], sign: ['#2f7fd1', '#f7f3ea', '#f6c233'], accent: '#e8483f', roofSign: ['#e8483f', '#f7f3ea', '#2f7fd1', '#f6c233'] },
  { id: 'h2', x: 197, z: 56, w: 9, d: 12, front: 'W', kind: 'shop', h: 5.0, body: '#cf7a5f', roof: '#4b5563', awning: ['#f6c233', '#f7f3ea'], sign: ['#e8483f', '#f7f3ea', '#22b3a3'], accent: '#f6c233', roofSign: ['#2f7fd1', '#f6c233', '#e8483f', '#f7f3ea'] },
  { id: 'h4', x: 195, z: 90, w: 9, d: 10, front: 'W', kind: 'shop', h: 4.4, body: '#f0e9dc', roof: '#3b7f86', awning: ['#22b3a3', '#f7f3ea'], sign: ['#f6c233', '#2f7fd1', '#e8483f'], accent: '#22b3a3' },
];

const CIVIC = { id: 'civic-hall', x: -52, z: 72, w: 22, d: 14 };
const STADIUM_POS = { x: 80, z: 68 };
const CLOCK_POS = { x: 41, z: -23 };
const FOUNTAIN_POS = { x: 41, z: 4 };
const FERRIS_POS = { x: -86, z: -40 };
const BILLBOARD_PARK = { x: 69, z: 31 };
const BILLBOARD_ROOF = { x: 78, z: -56, y: 13.07 };

// ---------------------------------------------------------------------------
// Landmarks
// ---------------------------------------------------------------------------

function buildClockTower(b) {
  // Local coords around tower centre (fan-shaped plaza footprint ~ 8 x 8).
  b.box(0, 0.25, 0, 8.8, 0.5, 8.8, '#cfc9bd');
  b.box(0, 0.66, 0, 7.8, 0.36, 7.8, '#dcd5c8');
  // Lower stone block.
  b.box(0, 3.6, 0, 6.6, 5.9, 6.6, '#e2d6bf');
  b.box(0, 6.62, 0, 7.1, 0.34, 7.1, '#cdbfa6');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box(sx * 3.3, 3.6, sz * 3.3, 0.85, 5.9, 0.85, '#cbbfa8');
  }
  // Arched doorway (south) + tall windows on the four sides.
  b.box(0, 2.3, 3.33, 1.7, 3.0, 0.2, '#2f5a6e');
  b.discZ(0, 3.8, 3.4, 0.85, 0.16, 12, '#2f5a6e', 1);
  for (const d of [1, -1]) {
    b.box(0, 4.9, d * 3.34, 1.0, 1.9, 0.18, '#3f5f86');
    b.discZ(0, 5.85, d * 3.42, 0.5, 0.14, 10, '#3f5f86', d);
    b.box(d * 3.34, 4.9, 0, 0.18, 1.9, 1.0, '#3f5f86');
    b.discX(d * 3.42, 5.85, 0, 0.5, 0.14, 10, '#3f5f86', d);
  }
  // Brick shaft.
  const shaftY0 = 6.8, shaftY1 = 22.2;
  b.box(0, (shaftY0 + shaftY1) / 2, 0, 5.5, shaftY1 - shaftY0, 5.5, '#c9705a');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box(sx * 2.75, (shaftY0 + shaftY1) / 2, sz * 2.75, 0.72, shaftY1 - shaftY0, 0.72, '#efe4cf');
  }
  for (const y of [10.5, 18.4]) {
    b.box(0, y, 0, 5.86, 0.42, 5.86, '#efe4cf');
  }
  for (const y of [10.0, 14.2, 18.4]) {
    b.box(0, y, 2.78, 0.9, 2.3, 0.16, '#3b587c');
    b.box(0, y, -2.78, 0.9, 2.3, 0.16, '#3b587c');
    b.box(2.78, y, 0, 0.16, 2.3, 0.9, '#3b587c');
    b.box(-2.78, y, 0, 0.16, 2.3, 0.9, '#3b587c');
    b.box(0, y - 1.2, 2.9, 1.2, 0.14, 0.22, '#efe4cf');
    b.box(0, y - 1.2, -2.9, 1.2, 0.14, 0.22, '#efe4cf');
    b.box(2.9, y - 1.2, 0, 0.22, 0.14, 1.2, '#efe4cf');
    b.box(-2.9, y - 1.2, 0, 0.22, 0.14, 1.2, '#efe4cf');
  }
  // Clock stage.
  const csY0 = shaftY1, csY1 = 26.2;
  b.box(0, (csY0 + csY1) / 2, 0, 6.2, csY1 - csY0, 6.2, '#efe6d2');
  b.box(0, csY0 + 0.14, 0, 6.9, 0.42, 6.9, '#d8cbb1');
  b.box(0, csY1 + 0.1, 0, 7.2, 0.46, 7.2, '#d8cbb1');
  const cy = 24.4;
  for (const d of [1, -1]) {
    // Z faces
    b.discZ(0, cy, d * 3.1, 1.72, 0.24, 16, '#2f3b4d', d);
    b.discZ(0, cy, d * 3.14, 1.52, 0.2, 16, '#f8f5ee', d);
    b.box(0, cy + 0.62, d * 3.28, 0.14, 0.62, 0.08, '#2b3340');
    b.box(0.28, cy + 0.05, d * 3.28, 0.62, 0.14, 0.08, '#2b3340');
    for (const [tx, ty] of [[0, 1.28], [1.28, 0], [0, -1.28], [-1.28, 0]]) {
      b.box(tx, cy + ty, d * 3.27, 0.2, 0.2, 0.08, '#2b3340');
    }
    // X faces
    b.discX(d * 3.1, cy, 0, 1.72, 0.24, 16, '#2f3b4d', d);
    b.discX(d * 3.14, cy, 0, 1.52, 0.2, 16, '#f8f5ee', d);
    b.box(d * 3.28, cy + 0.62, 0, 0.08, 0.62, 0.14, '#2b3340');
    b.box(d * 3.28, cy + 0.05, 0.28, 0.08, 0.14, 0.62, '#2b3340');
    for (const [ty, tz] of [[1.28, 0], [0, 1.28], [-1.28, 0], [0, -1.28]]) {
      b.box(d * 3.27, cy + ty, tz, 0.08, 0.2, 0.2, '#2b3340');
    }
  }
  // Belfry.
  const by0 = csY1 + 0.32, by1 = 29.2;
  b.box(0, (by0 + by1) / 2, 0, 4.7, by1 - by0, 4.7, '#efe6d2');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.box(sx * 2.15, (by0 + by1) / 2, sz * 2.15, 0.55, by1 - by0, 0.55, '#d8cbb1');
  }
  b.box(0, (by0 + by1) / 2, 2.36, 2.5, 1.8, 0.14, '#2f3b4d');
  b.box(0, (by0 + by1) / 2, -2.36, 2.5, 1.8, 0.14, '#2f3b4d');
  b.box(2.36, (by0 + by1) / 2, 0, 0.14, 1.8, 2.5, '#2f3b4d');
  b.box(-2.36, (by0 + by1) / 2, 0, 0.14, 1.8, 2.5, '#2f3b4d');
  b.box(0, by1 + 0.26, 0, 5.8, 0.46, 5.8, '#d8cbb1');
  // Spire + golden finial.
  const spY0 = by1 + 0.5;
  b.prism(0, spY0 + 2.7, 0, 4.15, 0.14, 5.4, 4, '#2f8f8a', Math.PI / 4);
  b.prism(0, spY0 + 5.6, 0, 0.34, 0.16, 0.6, 8, '#f6c233');
  b.prism(0, spY0 + 6.7, 0, 0.15, 0.04, 1.6, 6, '#f6c233');
  b.beam(0, spY0 + 7.2, 0, 0.9, spY0 + 7.2, 0, 0.09, 0.09, '#4a5360');
  // Corner pinnacles.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.prism(sx * 2.35, by1 + 0.85, sz * 2.35, 0.34, 0.04, 1.5, 4, '#2f8f8a', Math.PI / 4);
  }
}

function buildStadium(b) {
  // Local frame around stadium centre; oval arena with pitch, stands, floodlights.
  const sides = 22;
  b.oval(0, 0.06, 0, 21.4, 15.4, 21.4, 15.4, 0.12, sides, '#d5d0c5', 0, true);
  // Lower blue accent ring + concrete facade.
  b.oval(0, 0.95, 0, 18.7, 12.7, 18.6, 12.6, 1.8, sides, '#2f7fd1');
  b.oval(0, 3.95, 0, 18.35, 12.35, 17.6, 11.75, 4.2, sides, '#e3ded4');
  b.oval(0, 4.2, 0, 18.46, 12.46, 18.36, 12.36, 0.85, sides, '#4b6f9c', 0, false);
  // Upper bowl (steel blue) with glazed band.
  b.oval(0, 8.25, 0, 16.0, 10.5, 15.3, 10.0, 4.6, sides, '#3f6694');
  b.oval(0, 8.35, 0, 16.08, 10.58, 16.0, 10.5, 0.7, sides, '#9fd0ea', 0, false);
  // Entrance accents on north + south ends.
  for (const d of [1, -1]) {
    b.box(0, 3.2, d * 12.3, 7.2, 4.8, 1.0, '#e8483f');
    b.box(0, 5.85, d * 12.3, 8.0, 0.45, 1.3, '#f7f3ea');
    b.box(0, 3.0, d * 12.85, 3.4, 3.4, 0.3, '#2b3340');
    b.box(-2.2, 3.1, d * 12.85, 0.8, 3.8, 0.3, '#f7f3ea');
    b.box(2.2, 3.1, d * 12.85, 0.8, 3.8, 0.3, '#f7f3ea');
  }
  // Canopy ring.
  b.oval(0, 10.7, 0, 14.7, 9.4, 14.25, 9.05, 0.95, sides, '#f2efe7', 0, false);
  b.flatRing(0, 0, 12.35, 7.55, 14.25, 9.05, 11.18, sides, '#f8f5ec');
  b.flatRing(0, 0, 13.5, 8.55, 14.4, 9.18, 11.19, sides, '#2f7fd1');
  // Pitch (visible from above inside the bowl).
  b.flatOval(0, 0, 12.35, 7.55, 10.55, sides, '#57a653');
  // Mowing stripes.
  for (let i = 0; i < 10; i++) {
    const x = -9.0 + i * 1.8 + 0.9;
    b.flatRect(x - 0.88, -4.4 + 1.8, x + 0.88, 4.4 - 1.8, 10.575, i % 2 ? '#62b25b' : '#55a350');
  }
  // Field markings.
  const ly = 10.6, lc = '#f7f5ee';
  b.flatRect(-8.6, -4.5, 8.6, -4.32, ly, lc);
  b.flatRect(-8.6, 4.32, 8.6, 4.5, ly, lc);
  b.flatRect(-8.6, -4.5, -8.42, 4.5, ly, lc);
  b.flatRect(8.42, -4.5, 8.6, 4.5, ly, lc);
  b.flatRect(-0.09, -4.4, 0.09, 4.4, ly, lc);
  b.flatRing(0, 0, 1.75, 1.75, 1.95, 1.95, ly, 18, lc);
  b.flatOval(0, 0, 0.22, 0.22, ly + 0.005, 8, lc);
  for (const sx of [-1, 1]) {
    const x0 = sx * 8.45, x1 = sx * 5.4;
    b.flatRect(Math.min(x0, x1), -2.2, Math.max(x0, x1), -2.02, ly, lc);
    b.flatRect(Math.min(x0, x1), 2.02, Math.max(x0, x1), 2.2, ly, lc);
    b.flatRect(sx > 0 ? 5.22 : -5.4, -2.2, sx > 0 ? 5.4 : -5.22, 2.2, ly, lc);
    // Goals.
    b.box(sx * 8.85, 10.6 + 0.7, 0, 0.16, 1.4, 1.9, '#f7f5ee');
  }
  // Four corner floodlight masts.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const mx = sx * 14.1, mz = sz * 9.5;
    b.prism(mx, 0.3, mz, 0.5, 0.4, 0.6, 6, '#8f979f');
    b.prism(mx, 8.2, mz, 0.28, 0.17, 15.4, 6, '#3b4654');
    const yaw = Math.atan2(-mx, -mz);
    b.box(mx, 16.35, mz, 4.0, 1.5, 0.55, '#2f3742', yaw);
    const fx = mx + Math.sin(yaw) * 0.34, fz = mz + Math.cos(yaw) * 0.34;
    b.box(fx, 16.35, fz, 3.5, 1.1, 0.16, '#fff2b8', yaw);
    b.box(fx + Math.sin(yaw) * 0.12, 16.35, fz + Math.cos(yaw) * 0.12, 3.5, 0.14, 0.1, '#2f3742', yaw);
    b.box(mx, 15.4, mz, 2.8, 0.16, 0.24, '#3b4654', yaw);
  }
}

function buildFountainStatics(b) {
  // Local coords around fountain centre.
  b.oval(0, 0.42, 0, 5.7, 5.7, 5.5, 5.5, 0.85, 20, '#e9e3d6', 0, false);
  b.flatRing(0, 0, 4.5, 4.5, 5.5, 5.5, 0.86, 20, '#f3eee3');
  b.flatOval(0, 0, 4.55, 4.55, 0.68, 24, '#58b7dc');
  b.flatRing(0, 0, 3.7, 3.7, 3.95, 3.95, 0.7, 24, '#9fdff4');
  // Central pedestal & mid bowl.
  b.prism(0, 1.25, 0, 1.45, 1.05, 1.95, 10, '#dcd5c6');
  b.oval(0, 2.3, 0, 2.3, 2.3, 2.6, 2.6, 0.38, 16, '#f1ece1');
  b.flatOval(0, 0, 2.2, 2.2, 2.47, 20, '#8fd7ef');
  b.prism(0, 3.0, 0, 0.52, 0.36, 1.15, 8, '#dcd5c6');
  b.prism(0, 3.75, 0, 0.34, 0.34, 0.45, 8, '#f6c233');
  b.prism(0, 4.1, 0, 0.12, 0.04, 0.5, 6, '#f6c233');
  // Four little side jets.
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + k * Math.PI / 2;
    b.prism(Math.sin(a) * 3.0, 1.0, Math.cos(a) * 3.0, 0.3, 0.24, 0.7, 6, '#dcd5c6');
  }
}

function buildFerrisFrame(b) {
  // Local frame: wheel plane = XY plane (hub at y=10.5, z=0).
  b.box(0, 0.25, 0, 14.5, 0.5, 5.6, '#cfc9be');
  b.box(0, 0.56, 0, 12.0, 0.14, 4.2, '#e0d9cb');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.beam(sx * 5.8, 0.6, sz * 2.3, sx * 0.45, 10.4, sz * 0.75, 0.42, 0.42, '#f1ede4');
  }
  // Cross braces.
  b.beam(-4.2, 3.4, 2.05, 4.2, 3.4, 2.05, 0.2, 0.2, '#e8483f');
  b.beam(-4.2, 3.4, -2.05, 4.2, 3.4, -2.05, 0.2, 0.2, '#e8483f');
  b.beam(-3.0, 6.0, 1.65, 3.0, 6.0, 1.65, 0.18, 0.18, '#2f7fd1');
  b.beam(-3.0, 6.0, -1.65, 3.0, 6.0, -1.65, 0.18, 0.18, '#2f7fd1');
  b.box(0, 10.5, 0, 2.0, 2.0, 2.5, '#3a4450');
  b.prism(0, 10.5, 1.36, 0.8, 0.8, 0.24, 10, '#f6c233', 0, true);
  // Ticket booth beside the wheel.
  b.box(4.6, 1.7, 2.6, 2.6, 2.6, 2.2, '#e8483f');
  b.box(4.6, 3.05, 2.6, 3.2, 0.26, 2.8, '#f7f3ea');
  b.box(4.6, 1.75, 3.73, 1.5, 1.1, 0.12, '#4a6d96');
  for (let i = 0; i < 4; i++) {
    b.box(4.6 - 1.05 + i * 0.7, 2.85, 4.0, 0.7, 0.16, 0.8, i % 2 ? '#f7f3ea' : '#f6c233');
  }
}

function buildFerrisWheel(b) {
  // Wheel in local XY plane (hub at origin).
  const R = 8.1, rIn = 6.85, segs = 16;
  const pts = [], pin = [];
  for (let k = 0; k < segs; k++) {
    const a = (k / segs) * TAU;
    pts.push([Math.cos(a) * R, Math.sin(a) * R]);
    pin.push([Math.cos(a) * rIn, Math.sin(a) * rIn]);
  }
  const lightCols = ['#e8483f', '#f6c233', '#2f7fd1', '#22b3a3'];
  for (let k = 0; k < segs; k++) {
    const k2 = (k + 1) % segs;
    b.beam(pts[k][0], pts[k][1], 0, pts[k2][0], pts[k2][1], 0, 0.2, 0.34, '#f4f1e8', true);
    b.beam(pin[k][0], pin[k][1], 0, pin[k2][0], pin[k2][1], 0, 0.13, 0.2, '#dfe4ea', true);
    b.beam(pts[k][0], pts[k][1], 0, pin[k2][0], pin[k2][1], 0, 0.1, 0.16, '#cfd6dd', true);
    b.beam(0, 0, 0, pts[k][0], pts[k][1], 0, 0.12, 0.16, '#dfe4ea', true);
    const col = lightCols[k % lightCols.length];
    b.box(pts[k][0], pts[k][1], 0.26, 0.32, 0.32, 0.3, col);
    b.box(pts[k][0], pts[k][1], -0.26, 0.32, 0.32, 0.3, col);
  }
  b.prism(0, 0, 0, 1.2, 1.2, 0.5, 12, '#f6c233', 0, true);
  // rotate hub cylinder axis? prism is Y-axis; add a decorative star instead.
  b.box(0, 0, 0, 1.8, 1.8, 0.6, '#e8483f');
  b.box(0, 0, 0, 1.1, 1.1, 0.7, '#f7f3ea', Math.PI / 4);
}

// ---------------------------------------------------------------------------
// World assembly
// ---------------------------------------------------------------------------

function buildCityWorld(track, kit) {
  const rand = kit.rand;
  const root = kit.group;
  const cityMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const MIN_TRACK = kit.WALL_OFFSET + kit.WALL_THICKNESS;

  // 1) Landmass & outer backdrop grid ---------------------------------------
  const land = kit.createLandmass(track, {
    margin: 30,
    marginWaves: 3.2,
    topColor: '#b0b8b8',
    capBand: '#c6cacc',
    rockBand: '#8d949a',
    rockDark: '#7c848b',
    cliffDrop: -3,
    capHeight: -1.2,
    cliffOut: 1.2,
    seed: 4242,
  });
  root.add(land.group);
  const coast = land.coast;
  kit.setCoast(coast);

  const ground = kit.createGroundPlane({
    size: 1400,
    segments: 36,
    colorA: '#7e8b98',
    colorB: '#707d8a',
    y: -2.2,
    seed: 11,
  });
  root.add(ground);

  const distCL = (x, z) => kit.distToCenterline(track, x, z);
  const distCoast = (x, z) => kit.distToPolygonEdge(x, z, coast);
  const inCoast = (x, z) => kit.pointInPolygon(x, z, coast);

  // -------------------------------------------------------------------------
  // 2) Ground decals: city blocks, streets, park, plaza, markings
  // -------------------------------------------------------------------------
  const gb = new Builder();
  const PAD = '#ccc9c1';
  const ROAD = '#5a6373';
  const MARK = '#f1eee6';
  const YEL = '#f2d36b';

  // Sidewalk pads under the city blocks.
  gb.flatRect(0, -93, 136, -74, 0.02, PAD);
  gb.flatRect(0, -74, 136, -44, 0.02, PAD);
  gb.flatRect(90, -30, 146, 36, 0.02, PAD);
  gb.flatRect(2, 55, 54, 99, 0.02, PAD);
  gb.flatRect(54, 82, 104, 103.5, 0.024, '#c4c2bc');
  gb.flatRect(55, 92.5, 83, 102.5, 0.03, '#b9bec4'); // parking apron
  gb.flatRect(-24, -64, -8, 32, 0.02, PAD);
  gb.flatRect(132, 48.5, 144, 60, 0.02, PAD);
  gb.flatRect(-85, 51, -71, 65, 0.02, PAD);
  gb.flatRect(-31, 55, -17, 69, 0.02, PAD);
  gb.flatRect(-31, 79, -17, 93, 0.02, PAD);
  // Outer strips.
  gb.flatRect(-26, 134.5, 120, 150, 0.02, PAD);
  gb.flatRect(0, -135, 40, -121, 0.02, PAD);
  gb.flatRect(189, -64, 203, -48, 0.02, PAD);
  gb.flatRect(189, -48, 203, -32, 0.02, PAD);
  gb.flatRect(189, 14, 203, 30, 0.02, PAD);
  gb.flatRect(189, 48, 203, 64, 0.02, PAD);
  gb.flatRect(189, 83, 203, 97, 0.02, PAD);

  // Pocket fairground lawn + oval pad around the Ferris wheel.
  gb.flatOval(FERRIS_POS.x, FERRIS_POS.z, 14.5, 11, 0.015, 24, '#82b968');
  gb.flatOval(FERRIS_POS.x, FERRIS_POS.z, 10.6, 7.6, 0.022, 24, '#d2cfc7');

  // Internal streets.
  gb.flatRect(-90, 39, 150, 46, 0.035, ROAD);      // Market Street
  gb.flatRect(-25, -42, 150, -35, 0.035, ROAD);    // Skyline Avenue
  gb.flatRect(79.5, -42, 86.5, 46, 0.036, ROAD);   // Central Avenue
  gb.flatRect(-5, -42, 3, 46, 0.036, ROAD);        // Library Lane

  // Street center dashes.
  const dashes = (x0, z0, x1, z1, alongX, y) => {
    const lo = alongX ? x0 : z0, hi = alongX ? x1 : z1;
    for (let p = lo; p < hi; p += 5.6) {
      if (alongX) {
        if ((p > -11 && p < 9) || (p > 76 && p < 91)) continue;
        gb.flatRect(p, z0 - 0.11, p + 2.3, z0 + 0.11, y, YEL);
      } else {
        if (p > 34 && p < 51) continue;
        gb.flatRect(x0 - 0.11, p, x0 + 0.11, p + 2.3, y, YEL);
      }
    }
  };
  dashes(-86, 42.5, 146, 42.5, true, 0.05);
  dashes(-22, -38.5, 146, -38.5, true, 0.05);
  dashes(83, -32, 83, 44, false, 0.051);
  dashes(-1, -32, -1, 44, false, 0.051);

  // Zebra crossings.
  const crosswalk = (cx, cz, roadAlongX, y = 0.058) => {
    if (roadAlongX) {
      for (let i = 0; i < 7; i++) {
        const z = cz - 3.0 + i * 1.0;
        gb.flatRect(cx - 1.45, z - 0.28, cx + 1.45, z + 0.28, y, MARK);
      }
    } else {
      for (let i = 0; i < 7; i++) {
        const x = cx - 3.0 + i * 1.0;
        gb.flatRect(x - 0.28, cz - 1.45, x + 0.28, cz + 1.45, y, MARK);
      }
    }
  };
  for (const cx of [-7.5, 5.4]) crosswalk(cx, -38.5, true);
  for (const cx of [76.6, 89.4]) crosswalk(cx, -38.5, true);
  for (const cx of [-7.5, 5.4, 76.6, 89.4]) crosswalk(cx, 42.5, true);
  for (const cz of [-31.5, 35.2, 49.8]) {
    crosswalk(-1, cz, false);
  }
  for (const cz of [-31.5, 35.2]) crosswalk(83, cz, false);
  // Extra mid-block crossing on Market St by the arena.
  crosswalk(58, 42.5, true);
  // Stop lines.
  gb.flatRect(76.0, 39.2, 76.4, 42.3, 0.056, MARK);
  gb.flatRect(89.6, 42.7, 90.0, 45.8, 0.056, MARK);
  gb.flatRect(-9.2, 39.2, -8.8, 42.3, 0.056, MARK);
  gb.flatRect(5.8, 42.7, 6.2, 45.8, 0.056, MARK);

  // Forecourt parking stall lines.
  for (const x of [57, 63, 69, 75, 81]) {
    gb.flatRect(x - 0.09, 94.6, x + 0.09, 100.6, 0.05, MARK);
  }
  gb.flatRect(56.8, 94.5, 81.2, 94.68, 0.05, MARK);

  // Arena plaza.
  gb.flatOval(STADIUM_POS.x, STADIUM_POS.z, 21.5, 15.5, 0.028, 26, '#d5d0c5');
  gb.flatRing(STADIUM_POS.x, STADIUM_POS.z, 20.8, 14.8, 21.5, 15.5, 0.034, 26, '#2f7fd1');

  // Park.
  const px0 = 6, px1 = 76, pz0 = -30, pz1 = 36;
  const lawn = [[8, -28, 30, -1], [51, -28, 74, -1], [8, 9, 30, 32], [51, 9, 74, 32]];
  for (const [x0, z0, x1, z1] of lawn) {
    gb.flatRect(x0, z0, x1, z1, 0.03, '#7fbe63');
    gb.flatRect(x0 + 0.4, z0 + 0.4, x1 - 0.4, z0 + 0.9, 0.034, '#8ccb70');
  }
  // Paths & forecourt.
  gb.flatRect(38, pz0, 44, pz1, 0.04, '#e2dccf');
  gb.flatRect(px0, 1, px1, 7, 0.04, '#e2dccf');
  gb.flatRect(33, pz0, 49, -14, 0.042, '#ddd6c8');
  // Central plaza circles.
  gb.flatOval(FOUNTAIN_POS.x, FOUNTAIN_POS.z, 13, 13, 0.046, 36, '#e6dfcf');
  gb.flatRing(FOUNTAIN_POS.x, FOUNTAIN_POS.z, 11.9, 11.9, 13.0, 13.0, 0.052, 36, '#2f7fd1');
  gb.flatRing(FOUNTAIN_POS.x, FOUNTAIN_POS.z, 6.4, 6.4, 7.4, 7.4, 0.055, 28, '#e8b84a');
  gb.flatOval(FOUNTAIN_POS.x, FOUNTAIN_POS.z, 6.4, 6.4, 0.058, 28, '#efe9db');
  // Clock tower forecourt ring.
  gb.flatOval(CLOCK_POS.x, CLOCK_POS.z, 6.6, 6.6, 0.044, 24, '#d2c9b7');
  gb.flatOval(CLOCK_POS.x, CLOCK_POS.z, 5.6, 5.6, 0.048, 24, '#e0d8c8');

  // South boulevard promenade strip (inside the boulevard barrier).
  gb.flatRect(-32, 98, 138, 105.2, 0.026, '#d0cdc5');
  // Pad under the park billboard (south-east corner of the park).
  gb.flatRect(65.2, 30.1, 72.8, 32.6, 0.044, '#d2cfc7');
  // Small park strip between Market St & civic lawn.
  gb.flatRect(-70, 50, -34, 96, 0.03, '#7fbe63');
  gb.flatRect(-69.4, 50.6, -34.6, 51.2, 0.034, '#8ccb70');
  // South-west gate green (by the bottom-left corner).
  gb.flatRect(-102, 68, -86, 100, 0.03, '#7fbe63');
  gb.flatRect(-101.4, 68.6, -86.6, 69.2, 0.034, '#8ccb70');
  gb.flatOval(-52, 84, 6.8, 6.8, 0.045, 24, '#e2dccf');
  gb.flatRing(-52, 84, 5.8, 5.8, 6.7, 6.7, 0.052, 24, '#e8b84a');
  gb.flatOval(-52, 84, 5.8, 5.8, 0.055, 24, '#efe9db');
  gb.flatRect(-55, 79, -49, 96, 0.042, '#e2dccf');

  const groundMesh = gb.build(cityMat, false, true);
  groundMesh.name = 'city-ground';
  root.add(groundMesh);

  // Small lawns elsewhere (civic strip edges, outer gaps).
  const lawnB = new Builder();
  lawnB.flatRect(-24, -66, -8, -60, 0.03, '#7fbe63');
  lawnB.flatRect(-98, 24, -88, 34, 0.03, '#7fbe63');
  const lawnMesh = lawnB.build(cityMat, false, true);
  root.add(lawnMesh);

  // -------------------------------------------------------------------------
  // 3) Buildings
  // -------------------------------------------------------------------------
  const buildingBoxes = [];

  function footprintOf(spec) {
    const front = spec.front || 'S';
    const rot = FRONT_ROT[front];
    const swap = front === 'E' || front === 'W';
    return { lw: swap ? spec.d : spec.w, ld: swap ? spec.w : spec.d, rot };
  }
  // Verify every hand-placed footprint against the centerline & coast.
  for (const spec of [...BUILDINGS, { ...CIVIC, front: 'S', kind: 'civic' }]) {
    const { lw, ld, rot } = footprintOf(spec);
    const halfDiag = Math.hypot(spec.w, spec.d) / 2;
    const okCenter = distCL(spec.x, spec.z) >= MIN_TRACK + halfDiag + 2;
    let okCorner = true;
    const cs = Math.cos(rot), sn = Math.sin(rot);
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const lx = sx * lw / 2, lz = sz * ld / 2;
      const wx = spec.x + lx * cs + lz * sn, wz = spec.z - lx * sn + lz * cs;
      if (distCL(wx, wz) < MIN_TRACK + 2) okCorner = false;
      if (!inCoast(wx, wz) || distCoast(wx, wz) < 3.5) okCorner = false;
    }
    if (!okCenter || !okCorner) {
      // Never happens with the verified layout; kept as a safety net.
      console.warn(`[city] skipped building ${spec.id}: clearance check failed`);
      spec.skip = true;
    }
    buildingBoxes.push({ x: spec.x, z: spec.z, w: spec.w, d: spec.d, r: halfDiag });
  }

  const topInfo = {};
  for (const spec of BUILDINGS) {
    if (spec.skip) continue;
    const { lw, ld, rot } = footprintOf(spec);
    const b = new Builder();
    let info;
    if (spec.kind === 'tower') info = buildTower(b, spec, lw, ld, rand);
    else if (spec.kind === 'apartment') info = buildApartment(b, spec, lw, ld, rand);
    else if (spec.kind === 'shop') info = buildShop(b, spec, lw, ld, rand);
    else info = buildStation(b, spec, lw, ld, rand);
    const mesh = b.build(cityMat, true, true);
    mesh.position.set(spec.x, 0, spec.z);
    mesh.rotation.y = rot;
    mesh.name = `bldg-${spec.id}`;
    root.add(mesh);
    topInfo[spec.id] = { ...info, mesh };
  }

  // Civic Hall.
  {
    const b = new Builder();
    const { lw, ld, rot } = footprintOf({ ...CIVIC, front: 'S' });
    const info = buildCivic(b, CIVIC, lw, ld, rand);
    const mesh = b.build(cityMat, true, true);
    mesh.position.set(CIVIC.x, 0, CIVIC.z);
    mesh.rotation.y = rot;
    mesh.name = 'civic-hall';
    root.add(mesh);
    topInfo['civic-hall'] = { ...info, mesh };
  }

  // Clock tower.
  {
    const b = new Builder();
    buildClockTower(b);
    const mesh = b.build(cityMat, true, true);
    mesh.position.set(CLOCK_POS.x, 0, CLOCK_POS.z);
    mesh.name = 'clock-tower';
    root.add(mesh);
  }

  // Arena stadium.
  {
    const b = new Builder();
    buildStadium(b);
    const mesh = b.build(cityMat, true, true);
    mesh.position.set(STADIUM_POS.x, 0, STADIUM_POS.z);
    mesh.name = 'arena-stadium';
    root.add(mesh);
  }

  // Fountain (static basin + bowl).
  {
    const b = new Builder();
    buildFountainStatics(b);
    const mesh = b.build(cityMat, true, true);
    mesh.position.set(FOUNTAIN_POS.x, 0, FOUNTAIN_POS.z);
    mesh.name = 'plaza-fountain';
    root.add(mesh);
  }

  // -------------------------------------------------------------------------
  // 4) Animated landmarks: Ferris wheel, fountain spray, billboards, beacon
  // -------------------------------------------------------------------------
  const animated = { billboards: [], gondolas: [], ferrisWheel: null, ferrisRoot: null, spray: null, beacon: null };

  // Ferris wheel.
  {
    const wheelRoot = new THREE.Group();
    wheelRoot.name = 'ferris-wheel';
    wheelRoot.position.set(FERRIS_POS.x, 0, FERRIS_POS.z);
    wheelRoot.rotation.y = 1.0;
    const fb = new Builder();
    buildFerrisFrame(fb);
    wheelRoot.add(fb.build(cityMat, true, true));

    const wb = new Builder();
    buildFerrisWheel(wb);
    const wheelMesh = wb.build(cityMat, true, true);
    wheelMesh.position.set(0, 10.5, 0);
    wheelMesh.name = 'ferris-wheel-rotor';
    wheelRoot.add(wheelMesh);

    const gcols = ['#e8483f', '#f6c233', '#2f7fd1', '#22b3a3', '#f08bb0', '#ef8a3c', '#f4f1e8', '#9b7fe0'];
    for (let k = 0; k < 8; k++) {
      const c = gcols[k % gcols.length];
      const gbld = new Builder();
      gbld.box(0, 0, 0, 2.0, 1.6, 1.65, c);
      gbld.box(0, 0.82, 0, 2.25, 0.2, 1.85, '#f7f3ea');
      gbld.box(0, -0.78, 0, 2.1, 0.16, 1.75, '#3a4450');
      gbld.box(0, 0.25, 0, 2.06, 0.42, 1.71, '#3b5a7a');
      const gm = gbld.build(cityMat, true, true);
      gm.name = `gondola-${k}`;
      wheelRoot.add(gm);
      animated.gondolas.push(gm);
    }
    animated.ferrisWheel = wheelMesh;
    animated.ferrisRoot = wheelRoot;
    root.add(wheelRoot);
  }

  // Fountain spray droplets (InstancedMesh, animated).
  {
    const COUNT = 40;
    const geo = new THREE.IcosahedronGeometry(0.155, 0);
    const mat = new THREE.MeshLambertMaterial({
      color: '#d9f4ff', emissive: '#8fd4f2', emissiveIntensity: 0.55, transparent: true, opacity: 0.92, flatShading: true,
    });
    const spray = new THREE.InstancedMesh(geo, mat, COUNT);
    spray.name = 'fountain-spray';
    spray.frustumCulled = false;
    const drops = [];
    for (let i = 0; i < COUNT; i++) {
      if (i < 24) {
        drops.push({ kind: 0, ang: (i / 24) * TAU + (i % 3) * 0.2, phase: (i * 0.137) % 1, speed: 0.62 + (i % 5) * 0.03 });
      } else {
        drops.push({ kind: 1, ang: ((i - 24) / 16) * TAU + 0.3, phase: (i * 0.173) % 1, speed: 0.85 });
      }
    }
    animated.spray = { mesh: spray, drops };
    root.add(spray);
  }

  // Rooftop animated billboard on nJ (facing south toward the park).
  {
    const x = BILLBOARD_ROOF.x, z = BILLBOARD_ROOF.z, y0 = topInfo.nJ ? topInfo.nJ.topY : BILLBOARD_ROOF.y;
    const bb = new Builder();
    for (const sx of [-3.1, 3.1]) bb.box(sx, y0 + 2.6, 4.0, 0.32, 5.2, 0.32, '#3c4450');
    bb.box(0, y0 + 5.15, 4.15, 8.7, 4.15, 0.22, '#3c4450');
    bb.box(0, y0 + 7.35, 4.15, 8.9, 0.3, 0.5, '#f6c233');
    bb.box(0, y0 + 2.95, 4.85, 8.6, 0.16, 0.9, '#5a6472');
    for (const sx of [-3.1, 3.1]) bb.box(sx, y0 + 2.95, 4.85, 0.12, 0.5, 0.9, '#3c4450');
    // Ticker + logo overlays on both faces of the double-sided screen.
    for (const dir of [1, -1]) {
      const zBase = 4.15 + dir * 0.26;
      bb.box(0, y0 + 3.86, zBase + dir * 0.01, 7.95, 0.62, 0.05, '#1f2733');
      for (const [ox, ow] of [[-2.6, 1.15], [-1.05, 1.3], [1.0, 0.8], [2.55, 1.35]]) {
        bb.box(ox * dir, y0 + 3.86, zBase + dir * 0.04, ow, 0.2, 0.04, '#f8f5ee');
      }
      bb.box(-3.15 * dir, y0 + 6.25, zBase + dir * 0.01, 0.85, 0.85, 0.05, '#f8f5ee');
      bb.box(-1.55 * dir, y0 + 6.42, zBase + dir * 0.01, 2.0, 0.24, 0.05, '#f8f5ee');
      bb.box(-1.8 * dir, y0 + 6.05, zBase + dir * 0.01, 1.5, 0.24, 0.05, '#f8f5ee');
    }
    const frame = bb.build(cityMat, true, true);
    frame.position.set(x, 0, z);
    frame.name = 'billboard-frame-roof';
    root.add(frame);
    for (const dir of [1, -1]) {
      const screenMat = new THREE.MeshBasicMaterial({ color: '#ff4d6d' });
      const screen = new THREE.Mesh(new THREE.BoxGeometry(8.05, 3.55, 0.18), screenMat);
      screen.position.set(x, y0 + 5.15, z + 4.15 + dir * 0.16);
      screen.name = `billboard-screen-roof-${dir > 0 ? 's' : 'n'}`;
      root.add(screen);
      animated.billboards.push({ mat: screenMat, offset: dir > 0 ? 0 : 0.12 });
    }
  }

  // Freestanding animated billboard at the park's south-east corner.
  {
    const x = BILLBOARD_PARK.x, z = BILLBOARD_PARK.z;
    const bb = new Builder();
    for (const sx of [-2.5, 2.5]) bb.box(sx, 4.0, 0, 0.34, 8.0, 0.34, '#3c4450');
    bb.box(0, 8.2, 0.05, 6.9, 3.3, 0.22, '#3c4450');
    bb.box(0, 9.95, 0.05, 7.1, 0.28, 0.5, '#e8483f');
    for (const dir of [1, -1]) {
      const zBase = 0.05 + dir * 0.24;
      bb.box(0, 7.12, zBase + dir * 0.01, 6.2, 0.5, 0.05, '#1f2733');
      for (const [ox, ow] of [[-2.0, 0.9], [-0.75, 1.05], [0.8, 0.65], [1.95, 1.0]]) {
        bb.box(ox * dir, 7.12, zBase + dir * 0.04, ow, 0.17, 0.04, '#f8f5ee');
      }
      bb.box(-2.55 * dir, 8.45, zBase + dir * 0.01, 0.16, 1.7, 0.05, '#f8f5ee');
      bb.box(-2.05 * dir, 9.02, zBase + dir * 0.01, 1.0, 0.2, 0.05, '#f8f5ee');
      bb.box(-2.12 * dir, 8.55, zBase + dir * 0.01, 0.72, 0.2, 0.05, '#f8f5ee');
    }
    const frame = bb.build(cityMat, true, true);
    frame.position.set(x, 0, z);
    frame.name = 'billboard-frame-park';
    root.add(frame);
    for (const dir of [1, -1]) {
      const screenMat = new THREE.MeshBasicMaterial({ color: '#2f7fd1' });
      const screen = new THREE.Mesh(new THREE.BoxGeometry(6.3, 2.75, 0.18), screenMat);
      screen.position.set(x, 8.2, z + 0.05 + dir * 0.15);
      screen.name = `billboard-screen-park-${dir > 0 ? 's' : 'n'}`;
      root.add(screen);
      animated.billboards.push({ mat: screenMat, offset: dir > 0 ? 0.37 : 0.49 });
    }
  }

  // Blinking beacon on the Metro Tower spire.
  if (topInfo.eP) {
    const beaconMat = new THREE.MeshBasicMaterial({ color: '#ff4b3f' });
    const beacon = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 0), beaconMat);
    beacon.position.set(124, topInfo.eP.topY + 0.25, -17);
    beacon.name = 'metro-tower-beacon';
    root.add(beacon);
    animated.beacon = beacon;
  }

  // -------------------------------------------------------------------------
  // 5) Street furniture (merged): hedges, benches, lamps, flags, signals, signs, bins
  // -------------------------------------------------------------------------
  const furn = new Builder();
  const rectBlocked = [
    [4, -32, 78, 38],        // park
    [-27, -44, 151, -29],    // Skyline Ave
    [-91, 38, 151, 47],      // Market St
    [75, -43, 91, 47],       // Central Ave
    [-9, -43, 6, 47],        // Library Lane
    [53, 82, 106, 105.5],    // arena forecourt
    [-70, 49, -34, 97],      // civic lawn
    [55, 50, 105, 86],       // arena plaza
    [-59, 134, 121, 151],    // outer south strip
    [188, -65, 204, 81],     // outer east strip
  ];
  const inRect = (x, z, r, rc) => x > rc[0] - r && x < rc[2] + r && z > rc[1] - r && z < rc[3] + r;

  const hedgeRun = (x0, z0, x1, z1, h = 0.55, t = 0.55, color = '#4f9c4c') => {
    if (Math.abs(z1 - z0) < 0.01) furn.box((x0 + x1) / 2, h / 2, z0, Math.abs(x1 - x0), h, t, color);
    else furn.box(x0, h / 2, (z0 + z1) / 2, t, h, Math.abs(z1 - z0), color);
  };
  // Park hedges with path openings.
  hedgeRun(7, -29.4, 32.5, -29.4);
  hedgeRun(49.5, -29.4, 75, -29.4);
  hedgeRun(7, 35.4, 37.3, 35.4);
  hedgeRun(44.7, 35.4, 75, 35.4);
  hedgeRun(6.6, -29, 6.6, 0.4);
  hedgeRun(6.6, 7.5, 6.6, 35);
  hedgeRun(75.4, -29, 75.4, 0.4);
  hedgeRun(75.4, 7.5, 75.4, 35);
  // Civic lawn hedges.
  hedgeRun(-68.5, 51, -68.5, 95, 0.5, 0.5);
  hedgeRun(-35.5, 51, -35.5, 95, 0.5, 0.5);
  hedgeRun(-68, 50.5, -36, 50.5, 0.5, 0.5);
  hedgeRun(-68, 95.5, -56.2, 95.5, 0.5, 0.5);
  hedgeRun(-48.2, 95.5, -36, 95.5, 0.5, 0.5);
  // Arena plaza low hedge arcs (left/right of entrances).
  for (const [x0, x1, z] of [[-9, -5.5, 83.2], [5.5, 9, 83.2]]) {
    furn.box((x0 + x1) / 2, 0.3, 68 + (z - 68), x1 - x0, 0.6, 0.5, '#4f9c4c');
  }

  // Park/arena flower beds (soil boxes + flower positions).
  const flowerBeds = [
    [20, -16, 12, 2.6], [62, -16, 12, 2.6], [20, 22, 13, 2.6], [64, 22, 11, 2.6],
    [-62, 87, 4.8, 2.2], [-42, 87, 4.8, 2.2],
  ];
  const flowerSpots = [];
  const flowerTones = ['#ff7aa8', '#ffd24a', '#ef5a4c', '#fff6ea', '#b08cf0', '#ff9a3d'];
  flowerBeds.forEach(([cx, cz, bw, bd], bi) => {
    furn.box(cx, 0.16, cz, bw + 0.5, 0.26, bd + 0.5, '#cfc8b8');
    furn.box(cx, 0.25, cz, bw, 0.24, bd, '#856650');
    const n = Math.max(4, Math.floor(bw / 1.15));
    for (let i = 0; i < n; i++) {
      for (const row of [-0.26, 0.26]) {
        const fx = cx - bw / 2 + 0.65 + (i / Math.max(1, n - 1)) * (bw - 1.3 + 0.0) + (rand() - 0.5) * 0.2;
        const fz = cz + row * bd * 2 * 0.8 + (rand() - 0.5) * 0.2;
        flowerSpots.push({ x: fx, z: fz, y: 0.52, s: 0.2 + rand() * 0.1, c: flowerTones[(bi * 3 + i + (row > 0 ? 2 : 0)) % flowerTones.length] });
      }
    }
  });

  // Benches.
  const addBench = (x, z, rot, seat = '#c08a5c') => {
    addBoxLocal(furn, x, z, rot, 0, 0.5, 0, 2.2, 0.14, 0.58, seat);
    addBoxLocal(furn, x, z, rot, 0, 0.84, -0.27, 2.2, 0.5, 0.12, seat);
    for (const lx of [-0.85, 0.85]) addBoxLocal(furn, x, z, rot, lx, 0.25, 0, 0.14, 0.5, 0.54, '#3a424d');
  };
  // Eight benches around the fountain plaza, facing the fountain.
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + TAU / 16;
    const bx = FOUNTAIN_POS.x + Math.sin(a) * 9.4, bz = FOUNTAIN_POS.z + Math.cos(a) * 9.4;
    addBench(bx, bz, Math.atan2(-Math.sin(a), -Math.cos(a)));
  }
  // Path benches in the park.
  addBench(36.2, -8, Math.PI / 2);
  addBench(45.8, -8, -Math.PI / 2);
  addBench(36.2, 24, Math.PI / 2);
  addBench(45.8, 24, -Math.PI / 2);
  // Civic plaza benches.
  addBench(-59.8, 86.6, Math.atan2(7.4, -2.4));
  addBench(-44.2, 86.6, Math.atan2(-7.4, -2.4));
  // Ferris wheel bench facing the wheel.
  addBench(-77.8, -39.2, Math.atan2(-8.2, -0.8));
  // Arena forecourt bench + bus stop bench.
  addBench(60.5, 88, Math.PI / 2);

  // Globe park lamps.
  const addGlobeLamp = (x, z) => {
    furn.prism(x, 0.22, z, 0.26, 0.2, 0.44, 6, '#2f4f48');
    furn.prism(x, 2.0, z, 0.1, 0.08, 3.2, 6, '#2f4f48');
    furn.oval(x, 3.82, z, 0.33, 0.33, 0.4, 0.4, 0.5, 8, '#fff2c2');
    furn.prism(x, 4.18, z, 0.27, 0.05, 0.3, 8, '#2f4f48');
  };
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    addGlobeLamp(FOUNTAIN_POS.x + Math.sin(a) * 11.9, FOUNTAIN_POS.z + Math.cos(a) * 11.9);
  }
  for (const [x, z] of [[8.2, -28.2], [73.8, -28.2], [8.2, 34.2], [73.8, 34.2], [34.8, -15.4], [47.2, -15.4]]) addGlobeLamp(x, z);
  for (const [x, z] of [[-59.6, 81.6], [-44.4, 81.6], [-57.9, 92.6], [-46.1, 92.6]]) addGlobeLamp(x, z);
  for (const [x, z] of [[-77.4, -33.6], [-94.2, -44.6], [-84.6, -47.6]]) addGlobeLamp(x, z);

  // Flagpoles.
  const addFlagpole = (x, z, cA, cB, height = 8.6, yaw = 0) => {
    furn.prism(x, 0.32, z, 0.36, 0.28, 0.64, 6, '#c9c5bc');
    furn.prism(x, 0.64 + (height - 0.64) / 2, z, 0.1, 0.06, height - 0.64, 6, '#e9e7e1');
    furn.prism(x, height + 0.2, z, 0.16, 0.02, 0.4, 6, '#f6c233');
    addBoxLocal(furn, x, z, yaw, 0.98, height - 0.82, 0, 1.6, 0.6, 0.07, cA);
    addBoxLocal(furn, x, z, yaw, 0.98, height - 1.46, 0, 1.6, 0.6, 0.07, cB);
  };
  addFlagpole(54.8, 84, '#e8483f', '#f7f3ea', 8.8);
  addFlagpole(54.8, 88.6, '#2f7fd1', '#f7f3ea', 9.2);
  addFlagpole(54.8, 93.2, '#f6c233', '#2f7fd1', 8.6);
  addFlagpole(-61.8, 82.2, '#e8483f', '#f7f3ea', 8.8);
  addFlagpole(-42.2, 82.2, '#2f7fd1', '#f7f3ea', 8.8);
  addFlagpole(34.4, -15.2, '#2f7fd1', '#f7f3ea', 8.2);
  addFlagpole(47.6, -15.2, '#e8483f', '#f7f3ea', 8.2);

  // Small bins / hydrants.
  for (const [x, z, c] of [[37.2, 12.2, '#2f5d54'], [44.8, -4.2, '#2f5d54'], [-57.4, 80.6, '#2f5d54'], [-46.6, 80.6, '#2f5d54'], [61.4, 89.6, '#2f5d54'], [14, 100.6, '#e8483f'], [70, 100.8, '#e8483f'], [-10, 100.6, '#e8483f'], [118, 146.2, '#e8483f']]) {
    if (c === '#e8483f') {
      furn.prism(x, 0.42, z, 0.17, 0.13, 0.72, 6, c);
      furn.prism(x, 0.86, z, 0.1, 0.16, 0.16, 6, '#e8483f');
    } else {
      furn.prism(x, 0.42, z, 0.3, 0.34, 0.82, 8, c);
      furn.prism(x, 0.88, z, 0.36, 0.3, 0.12, 8, '#3a4450');
    }
  }

  // Traffic lights at the four internal intersections.
  const addTrafficLight = (x, z, tx, tz) => {
    const yaw = Math.atan2(-(tz - z), tx - x);
    furn.prism(x, 0.3, z, 0.27, 0.22, 0.6, 6, '#3b4450');
    furn.prism(x, 2.5, z, 0.14, 0.11, 4.2, 6, '#3b4450');
    addBoxLocal(furn, x, z, yaw, 1.3, 4.45, 0, 2.6, 0.15, 0.15, '#3b4450');
    addBoxLocal(furn, x, z, yaw, 2.35, 4.05, 0, 0.56, 1.3, 0.46, '#2b323c');
    for (const s of [-1, 1]) {
      addBoxLocal(furn, x, z, yaw, 2.35, 4.48, s * 0.24, 0.34, 0.28, 0.08, '#e8483f');
      addBoxLocal(furn, x, z, yaw, 2.35, 4.05, s * 0.24, 0.34, 0.28, 0.08, '#f6c233');
      addBoxLocal(furn, x, z, yaw, 2.35, 3.62, s * 0.24, 0.34, 0.28, 0.08, '#2fbf71');
    }
  };
  addTrafficLight(-6.4, -32.8, -1, -38.5);
  addTrafficLight(4.4, -44.2, -1, -38.5);
  addTrafficLight(77.4, -32.8, 83, -38.5);
  addTrafficLight(88.8, -44.4, 83, -38.5);
  addTrafficLight(-6.4, 47.4, -1, 42.5);
  addTrafficLight(4.4, 37.4, -1, 42.5);
  addTrafficLight(77.4, 47.4, 83, 42.5);
  addTrafficLight(88.8, 37.4, 83, 42.5);

  // Road signs (posts + panels).
  const addSign = (x, z, yaw, kind) => {
    furn.prism(x, 0.2, z, 0.24, 0.2, 0.4, 6, '#9aa0a6');
    furn.prism(x, 1.85, z, 0.09, 0.08, 3.3, 6, '#4a5360');
    if (kind === 'chevron') {
      addBoxLocal(furn, x, z, yaw, 0, 3.05, 0, 1.9, 1.0, 0.14, '#3b4452');
      addBoxLocal(furn, x, z, yaw, 0, 3.05, 0.09, 1.7, 0.8, 0.06, '#f6c233');
      for (const lx of [-0.48, 0.0, 0.48]) addBoxLocal(furn, x, z, yaw, lx, 3.05, 0.13, 0.24, 0.58, 0.05, '#2b323c');
    } else if (kind === 'round') {
      addBoxLocal(furn, x, z, yaw, 0, 3.05, 0, 1.25, 1.25, 0.14, '#e8483f');
      addBoxLocal(furn, x, z, yaw, 0, 3.05, 0.09, 0.92, 0.92, 0.06, '#f8f5ee');
      addBoxLocal(furn, x, z, yaw, 0, 3.05, 0.13, 0.22, 0.62, 0.05, '#2b323c');
      addBoxLocal(furn, x, z, yaw, 0.14, 2.95, 0.13, 0.46, 0.18, 0.05, '#2b323c');
    } else {
      addBoxLocal(furn, x, z, yaw, 0, 3.05, 0, 1.3, 1.3, 0.14, '#2f7fd1');
      addBoxLocal(furn, x, z, yaw, 0, 3.05, 0.09, 1.08, 1.08, 0.06, '#2769b0');
      addBoxLocal(furn, x, z, yaw, -0.16, 3.05, 0.13, 0.2, 0.78, 0.05, '#f8f5ee');
      addBoxLocal(furn, x, z, yaw, 0.2, 3.24, 0.13, 0.42, 0.2, 0.05, '#f8f5ee');
      addBoxLocal(furn, x, z, yaw, 0.2, 3.02, 0.13, 0.42, 0.2, 0.05, '#f8f5ee');
    }
  };
  addSign(152.2, 100.2, -Math.PI / 2, 'chevron');
  addSign(151.6, -84.4, 0, 'blue');
  addSign(-111.0, -5.6, Math.PI / 4, 'chevron');
  addSign(-102.3, 61.3, -Math.PI * 0.75, 'chevron');
  addSign(30, 134.4, Math.PI, 'blue');
  addSign(-26, 134.4, Math.PI, 'chevron');


  // Track-side lamps, both sides of the circuit staggered, arm over the barrier.
  const lampLat = MIN_TRACK + 1.05;
  const extraProps = [[152.2, 100.2], [151.6, -84.4], [-111.0, -5.6], [-102.3, 61.3]];
  for (const side of [-1, 1]) {
    for (let s = 10 + (side > 0 ? 19 : 0); s < track.length; s += 38) {
      const p = track.poseAt(s, side * lampLat);
      if (distCL(p.x, p.z) < MIN_TRACK + 0.6) continue;
      let skip = false;
      for (const [ex, ez] of extraProps) if (Math.hypot(p.x - ex, p.z - ez) < 3.0) skip = true;
      if (skip) continue;
      const yaw = Math.atan2(side * p.nz, -side * p.nx);
      furn.prism(p.x, 0.28, p.z, 0.3, 0.2, 0.56, 6, '#39424e');
      furn.prism(p.x, 3.1, p.z, 0.16, 0.1, 5.4, 6, '#3c4552');
      addBoxLocal(furn, p.x, p.z, yaw, 1.2, 5.62, 0, 2.5, 0.15, 0.15, '#3c4552');
      addBoxLocal(furn, p.x, p.z, yaw, 2.38, 5.56, 0, 0.96, 0.2, 0.42, '#39424e');
      addBoxLocal(furn, p.x, p.z, yaw, 2.38, 5.43, 0, 0.72, 0.09, 0.3, '#fff2bd');
    }
  }

  const furnMesh = furn.build(cityMat, true, true);
  furnMesh.name = 'city-furniture';
  root.add(furnMesh);

  // -------------------------------------------------------------------------
  // 6) Trees (instanced trunks, canopies, cypresses, planters) + flowers
  // -------------------------------------------------------------------------
  const treeSpots = [];
  const addTree = (x, z, kind = 'round', scale = 1, planter = false) => {
    treeSpots.push({ x, z, kind, scale, planter, tone: Math.floor(rand() * 5) });
  };

  // Park lawns.
  addTree(11.5, -24.5, 'round', 1.0, true);
  addTree(22.5, -24, 'round', 1.06, true);
  addTree(12.5, -10.5, 'cypress', 1.0);
  addTree(25, -9.5, 'round', 0.96, true);
  addTree(54, -24.5, 'round', 1.0, true);
  addTree(66, -24.5, 'round', 1.1, true);
  addTree(57, -9.5, 'cypress', 1.0);
  addTree(71, -10, 'round', 0.95, true);
  addTree(11.5, 13, 'round', 0.96, true);
  addTree(24, 12.5, 'round', 1.02, true);
  addTree(12, 27.5, 'cypress', 1.0);
  addTree(24, 28, 'round', 1.05, true);
  addTree(54, 13, 'round', 1.0, true);
  addTree(62, 12.5, 'round', 0.95, true);
  addTree(55, 27.5, 'round', 1.0, true);
  addTree(63, 27, 'cypress', 0.95);
  addTree(72, 18, 'round', 0.9, true);
  // Clock tower forecourt cypresses.
  addTree(35.2, -20.2, 'cypress', 1.05);
  addTree(46.8, -20.2, 'cypress', 1.05);
  addTree(34.8, -28, 'cypress', 0.9);
  addTree(47.2, -28, 'cypress', 0.9);
  // Boulevard promenade trees (inside the circuit, along the start straight).
  for (const x of [-24, -11, 2, 16, 30, 44, 58, 72, 86, 100, 114, 126]) {
    addTree(x, 101.9, 'round', 0.95 + ((x + 30) % 17) * 0.012, true);
  }
  // Trees between the south-block rows.
  addTree(22, 79, 'round', 0.95, true);
  addTree(38, 79, 'round', 1.0, true);
  addTree(52, 79, 'cypress', 0.95);
  // Outer south boulevard gaps.
  for (const x of [-26, 2, 30, 57, 89, 116]) addTree(x, 142.6, 'round', 1.0, true);
  addTree(-64, 142.6, 'round', 1.0, true);
  addTree(-84, 143, 'round', 1.05, true);
  addTree(-104, 141.5, 'round', 0.95, true);
  // Outer north / east gaps.
  addTree(20, -128, 'round', 0.95, true);
  addTree(197, -47.5, 'round', 0.9, true);
  addTree(197, 43.5, 'round', 0.95, true);
  addTree(197, 80, 'round', 0.95, true);
  // Inside the sweeping top-left corner and the bottom-left corner.
  addTree(-10, -70, 'round', 1.0, true);
  addTree(-4, -56, 'round', 0.95, true);
  addTree(-16, -44, 'cypress', 0.95);
  addTree(-150, 84, 'round', 1.0, true);
  addTree(-136, 80, 'round', 0.95, true);
  addTree(-128, 90, 'cypress', 0.95);
  // South-west gate green.
  addTree(-96, 74, 'round', 1.0, true);
  addTree(-91, 88, 'round', 0.95, true);
  addTree(-98.5, 83, 'cypress', 0.95);
  addTree(-96, 96.5, 'round', 1.0, true);
  addTree(-88.5, 79, 'round', 0.95, true);
  // Pocket around the Ferris wheel.
  addTree(-92, -60, 'round', 1.05);
  addTree(-100, -49, 'round', 1.0);
  addTree(-78, -22, 'round', 0.95);
  addTree(-64, -23, 'cypress', 1.0);
  addTree(-58, -68, 'round', 1.0);
  addTree(-84, -63, 'round', 1.05);
  addTree(-66, -46, 'cypress', 0.95);
  addTree(-95.5, -27, 'round', 0.95);
  // Arena forecourt trees along the stadium's south rim.
  addTree(66, 84.2, 'round', 0.95, true);
  addTree(80, 84.2, 'round', 1.0, true);
  addTree(94, 84.2, 'round', 0.95, true);
  // Civic lawn.
  addTree(-65, 55, 'round', 1.05);
  addTree(-41, 55, 'round', 0.95);
  addTree(-65, 91, 'round', 1.0, true);
  addTree(-39, 91, 'round', 0.95, true);
  addTree(-60, 62.5, 'cypress', 0.9);
  addTree(-44, 62.5, 'cypress', 0.9);

  // Scattered greenery via kit.placement (placePoint) — filtered off hardscape.
  const avoidZones = [];
  for (const bx of buildingBoxes) avoidZones.push({ x: bx.x, z: bx.z, r: bx.r + 2.8 });
  avoidZones.push(
    { x: CLOCK_POS.x, z: CLOCK_POS.z, r: 8 },
    { x: STADIUM_POS.x, z: STADIUM_POS.z, r: 23.5 },
    { x: FERRIS_POS.x, z: FERRIS_POS.z, r: 11.5 },
    { x: FOUNTAIN_POS.x, z: FOUNTAIN_POS.z, r: 14 },
    { x: BILLBOARD_PARK.x, z: BILLBOARD_PARK.z, r: 4.5 },
    { x: CIVIC.x, z: CIVIC.z, r: 16 },
  );
  const placement = kit.placement(land.coast, avoidZones);
  const { placePoint } = placement;
  const scatterOk = (x, z, r) => {
    for (const rc of rectBlocked) if (inRect(x, z, r, rc)) return false;
    for (const t of treeSpots) if (Math.hypot(t.x - x, t.z - z) < 4.6) return false;
    return true;
  };
  const scatterTrees = (count, kind) => {
    let got = 0;
    for (let tries = 0; tries < count * 16 && got < count; tries++) {
      const p = placePoint(MIN_TRACK + 5.0, 8.0, 4.3, 1.0, 200);
      if (!p) break;
      if (!scatterOk(p.x, p.z, 2.3)) {
        placement.placed.pop();
        continue;
      }
      addTree(p.x, p.z, kind, kind === 'round' ? 0.9 + rand() * 0.2 : 0.88 + rand() * 0.16, kind === 'round' && rand() < 0.35);
      got++;
    }
  };
  scatterTrees(16, 'round');
  scatterTrees(6, 'cypress');

  // Build instanced meshes.
  const roundTrees = treeSpots.filter((t) => t.kind === 'round');
  const cypressTrees = treeSpots.filter((t) => t.kind === 'cypress');
  const planterTrees = treeSpots.filter((t) => t.planter);
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const roundTones = ['#4f9a44', '#62ad50', '#3f883c', '#79bd5c', '#58a84b'];
  const cypressTones = ['#2f7049', '#3a8052', '#36774b'];
  const trunkTones = ['#7a5a3c', '#86633f', '#6c5138'];

  // Trunks.
  {
    const geo = new THREE.CylinderGeometry(0.16, 0.24, 1, 6);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
    const mesh = new THREE.InstancedMesh(geo, mat, treeSpots.length);
    treeSpots.forEach((t, i) => {
      const baseY = t.planter ? 0.42 : 0;
      const h = (t.kind === 'round' ? 2.35 : 1.1) * t.scale;
      dummy.position.set(t.x, baseY, t.z);
      dummy.rotation.set(0, rand() * TAU, 0);
      dummy.scale.set(t.scale, h, t.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tmpColor.set(trunkTones[i % trunkTones.length]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'tree-trunks';
    mesh.computeBoundingSphere?.();
    root.add(mesh);
  }
  // Round canopies (3 blobs each).
  {
    const geo = new THREE.IcosahedronGeometry(1, 0);
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
    const mesh = new THREE.InstancedMesh(geo, mat, roundTrees.length * 3);
    let idx = 0;
    for (const t of roundTrees) {
      const s = t.scale;
      const trunkH = 2.35 * s + (t.planter ? 0.42 : 0);
      const r = 1.52 * s;
      const tone = roundTones[t.tone % roundTones.length];
      const blobs = [
        [0, trunkH + r * 0.72, 0, r, 0.92 * r],
        [0.5 * r, trunkH + r * 1.02, 0.28 * r, 0.64 * r, 0.6 * r],
        [-0.44 * r, trunkH + r * 0.95, -0.3 * r, 0.58 * r, 0.55 * r],
      ];
      for (let k = 0; k < 3; k++) {
        const [ox, oy, oz, br, bh] = blobs[k];
        dummy.position.set(t.x + ox, oy, t.z + oz);
        dummy.rotation.set(rand() * 0.8, rand() * TAU, rand() * 0.8);
        dummy.scale.set(br, bh, br);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        tmpColor.set(tone).multiplyScalar(k === 0 ? 1 : 0.9 + rand() * 0.16);
        mesh.setColorAt(idx, tmpColor);
        idx++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'tree-canopies';
    mesh.computeBoundingSphere?.();
    root.add(mesh);
  }
  // Cypresses.
  {
    const geo = new THREE.ConeGeometry(1, 1, 6);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
    const mesh = new THREE.InstancedMesh(geo, mat, cypressTrees.length);
    cypressTrees.forEach((t, i) => {
      dummy.position.set(t.x, (t.planter ? 0.42 : 0) + 0.9 * t.scale, t.z);
      dummy.rotation.set(0, rand() * TAU, 0);
      dummy.scale.set(0.95 * t.scale, 4.7 * t.scale, 0.95 * t.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tmpColor.set(cypressTones[i % cypressTones.length]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'tree-cypress';
    mesh.computeBoundingSphere?.();
    root.add(mesh);
  }
  // Planters under street trees.
  {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshLambertMaterial({ color: '#c7c3ba', flatShading: true });
    const mesh = new THREE.InstancedMesh(geo, mat, planterTrees.length);
    planterTrees.forEach((t, i) => {
      dummy.position.set(t.x, 0.24, t.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.95 * t.scale, 0.48, 1.95 * t.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'tree-planters';
    mesh.computeBoundingSphere?.();
    root.add(mesh);
  }
  // Flowers.
  {
    const geo = new THREE.IcosahedronGeometry(1, 0);
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
    const mesh = new THREE.InstancedMesh(geo, mat, flowerSpots.length);
    flowerSpots.forEach((f, i) => {
      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(rand() * 0.6, rand() * TAU, rand() * 0.6);
      dummy.scale.set(f.s, f.s * 0.85, f.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tmpColor.set(f.c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'flower-beds';
    mesh.computeBoundingSphere?.();
    root.add(mesh);
  }

  // -------------------------------------------------------------------------
  // 7) Parked cars & buses (single merged mesh)
  // -------------------------------------------------------------------------
  const veh = new Builder();
  const carCols = ['#e8483f', '#2f7fd1', '#f6c233', '#f1ede4', '#22b3a3', '#ef8a3c', '#34495e', '#c94f8a', '#8b95a3', '#f1ede4'];
  let carIdx = 0;
  const addCar = (x, z, rot, color) => {
    const c = color || carCols[carIdx % carCols.length];
    carIdx++;
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const P = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
    // Large parts via local boxes.
    addBoxLocal(veh, x, z, rot, 0, 0.34, 0, 4.25, 0.3, 1.7, '#2f3640');
    addBoxLocal(veh, x, z, rot, 0, 0.66, 0, 4.05, 0.62, 1.85, c);
    addBoxLocal(veh, x, z, rot, -0.18, 1.22, 0, 2.1, 0.6, 1.66, '#3b5a7a');
    addBoxLocal(veh, x, z, rot, -0.18, 1.58, 0, 1.66, 0.14, 1.5, c);
    for (const wx of [-1.32, 1.32]) for (const wz of [-0.88, 0.88]) {
      addBoxLocal(veh, x, z, rot, wx, 0.32, wz, 0.66, 0.64, 0.28, '#222831');
    }
    for (const wz of [-0.58, 0.58]) {
      const hp = P(2.04, wz);
      veh.box(hp[0], 0.72, hp[1], 0.12, 0.2, 0.34, '#fff3c0', rot);
      const tp = P(-2.04, wz);
      veh.box(tp[0], 0.74, tp[1], 0.12, 0.18, 0.34, '#e8483f', rot);
    }
  };
  const addBus = (x, z, rot, color) => {
    addBoxLocal(veh, x, z, rot, 0, 0.55, 0, 9.5, 0.6, 2.3, '#2f3640');
    addBoxLocal(veh, x, z, rot, 0, 1.7, 0, 9.4, 2.25, 2.45, color);
    addBoxLocal(veh, x, z, rot, 0, 2.9, 0, 9.05, 0.2, 2.2, '#f1ede4');
    addBoxLocal(veh, x, z, rot, 0, 2.28, 0, 9.0, 0.78, 2.52, '#3b5a7a');
    addBoxLocal(veh, x, z, rot, 4.72, 2.1, 0, 0.12, 0.85, 2.05, '#3b5a7a');
    addBoxLocal(veh, x, z, rot, 4.74, 2.92, 0, 0.1, 0.34, 1.4, '#f6c233');
    addBoxLocal(veh, x, z, rot, 0, 1.15, 0, 9.46, 0.35, 2.49, '#f1ede4');
    for (const ax of [-2.0, 2.0]) addBoxLocal(veh, x, z, rot, ax, 3.12, 0, 1.8, 0.26, 1.4, '#c8cdd2');
    for (const wx of [-3.05, 3.05]) for (const wz of [-1.02, 1.02]) {
      addBoxLocal(veh, x, z, rot, wx, 0.5, wz, 1.0, 1.0, 0.36, '#222831');
    }
  };

  // Market St parked cars (along X).
  const mkNorth = [-24, -18, 10, 16, 22, 56, 62, 68, 96, 102, 108, 134];
  const mkSouth = [-22, 12, 18, 54, 60, 94, 100, 124, 130];
  for (const x of mkNorth) addCar(x, 40.05, 0);
  for (const x of mkSouth) addCar(x, 44.95, Math.PI);
  // Skyline Ave parked cars.
  const skNorth = [-22, -16, 12, 18, 26, 44, 52, 68, 74, 98, 120, 132];
  const skSouth = [-24, 14, 22, 46, 60, 66, 100, 114, 126, 138];
  for (const x of skNorth) addCar(x, -41.05, 0);
  for (const x of skSouth) addCar(x, -35.95, Math.PI);
  // Library Lane cars (along Z).
  for (const z of [-26, -18, 8, 16, 24]) addCar(-4.05, z, Math.PI / 2);
  for (const z of [-24, 12, 20, 28]) addCar(2.05, z, -Math.PI / 2);
  // Central Ave cars + a bus.
  for (const z of [-26, -18, -9, 10, 26, 31]) addCar(80.55, z, Math.PI / 2);
  for (const z of [-26, -14, 4, 31]) addCar(85.45, z, -Math.PI / 2);
  addBus(85.45, 18, Math.PI / 2, '#f6c233');
  // Arena forecourt: parked cars + team bus.
  for (const x of [60, 66, 72, 78]) addCar(x, 97.5, Math.PI / 2);
  addBus(70, 88, 0, '#2f7fd1');
  // A couple of parked cars beside the pocket fairground.
  addCar(-75.5, 44.6, 0, '#e8483f');
  addCar(-82.5, 44.6, 0, '#22b3a3');

  const vehMesh = veh.build(cityMat, true, true);
  vehMesh.name = 'parked-vehicles';
  root.add(vehMesh);

  // -------------------------------------------------------------------------
  // 8) Distant outer skyline ring (outside the landmass, on the lower city plane)
  // -------------------------------------------------------------------------
  {
    const ob = new Builder();
    const cx = 0, cz = 0;
    const outerTones = ['#8fa3b6', '#7c92a8', '#a7b5c2', '#6e88a1', '#b6c1ca', '#93a9b8'];
    const count = 18;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * TAU + (rand() - 0.5) * 0.2;
      const dx = Math.sin(ang), dz = Math.cos(ang);
      let maxProj = 0;
      for (const p of coast) {
        const pr = (p.x - cx) * dx + (p.z - cz) * dz;
        if (pr > maxProj) maxProj = pr;
      }
      const d = maxProj + 20 + rand() * 30;
      const x = cx + dx * d, z = cz + dz * d;
      const w = 11 + rand() * 7, dp = 10 + rand() * 6;
      const h = 18 + rand() * 26;
      const tone = outerTones[i % outerTones.length];
      const by = -2.2;
      ob.box(x, by + h / 2, z, w, h, dp, tone);
      for (let y = by + 6; y < by + h - 2; y += 6) {
        ob.box(x, y, z, w + 0.18, 1.4, dp + 0.18, '#c5dcec', 0, 1.02);
      }
      ob.box(x, by + h + 0.35, z, w + 1.0, 0.7, dp + 1.0, '#dfe5ea');
      if (i % 3 === 0) {
        ob.box(x, by + h + 2.4, z, w * 0.55, 3.4, dp * 0.55, tone);
        ob.box(x, by + h + 4.4, z, w * 0.6, 0.5, dp * 0.6, '#dfe5ea');
        ob.prism(x, by + h + 6.6, z, 0.25, 0.08, 4.2, 5, '#5c6b7a');
      } else if (i % 3 === 1) {
        ob.box(x, by + h + 1.4, z, w * 0.5, 2.2, dp * 0.5, tone);
        ob.box(x, by + h + 2.8, z, w * 0.56, 0.45, dp * 0.56, '#dfe5ea');
      }
    }
    const outer = ob.build(cityMat, false, false);
    outer.name = 'outer-skyline';
    root.add(outer);
  }

  // -------------------------------------------------------------------------
  // 9) Subtle animation
  // -------------------------------------------------------------------------
  const mat4 = new THREE.Matrix4();
  const q0 = new THREE.Quaternion();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const hueCol = new THREE.Color();

  function update(dt, time) {
    // Ferris wheel rotation + upright orbiting gondolas.
    if (animated.ferrisWheel) {
      const w = time * 0.26;
      animated.ferrisWheel.rotation.z = w;
      for (let k = 0; k < animated.gondolas.length; k++) {
        const a = w + (k / animated.gondolas.length) * TAU;
        animated.gondolas[k].position.set(Math.cos(a) * 8.1, 10.5 + Math.sin(a) * 8.1 - 1.15, 0);
      }
    }
    // Fountain spray droplets.
    if (animated.spray) {
      const { mesh, drops } = animated.spray;
      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        let t = (time * d.speed + d.phase) % 1;
        let x, y, z, sc;
        if (d.kind === 0) {
          const r = 0.45 + t * 3.5;
          x = FOUNTAIN_POS.x + Math.cos(d.ang) * r;
          z = FOUNTAIN_POS.z + Math.sin(d.ang) * r;
          y = 4.15 + Math.sin(t * Math.PI) * 1.7 - t * 3.55;
          sc = 0.72 + 0.55 * Math.sin(t * Math.PI);
        } else {
          const r = 1.9 + t * 1.35;
          x = FOUNTAIN_POS.x + Math.cos(d.ang) * r;
          z = FOUNTAIN_POS.z + Math.sin(d.ang) * r;
          y = 2.55 + Math.sin(t * Math.PI) * 1.25 - t * 1.95;
          sc = 0.65 + 0.45 * Math.sin(t * Math.PI);
        }
        v3.set(x, y, z);
        s3.set(sc, sc, sc);
        mat4.compose(v3, q0, s3);
        mesh.setMatrixAt(i, mat4);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    // Animated digital billboards cycle hues.
    for (const bb of animated.billboards) {
      const h = (time * 0.06 + bb.offset) % 1;
      hueCol.setHSL(h, 0.78, 0.56);
      bb.mat.color.copy(hueCol);
    }
    // Metro Tower beacon blink.
    if (animated.beacon) {
      const s = 0.85 + 0.45 * (0.5 + 0.5 * Math.sin(time * 4.6));
      animated.beacon.scale.setScalar(s);
    }
  }
  kit.onUpdate(update);

  kit.setLandmark(CLOCK_POS.x, CLOCK_POS.z);

  return { group: root, coast, landmarkPos: { x: CLOCK_POS.x, z: CLOCK_POS.z } };
}

export default {
  id: 'city',
  name: 'Metro Grand Prix',
  themeLabel: 'City · Downtown',
  shortLabel: 'City',
  blurb: 'Downtown street circuit: boulevard straight, tight chicanes and a plaza fountain under the skyline.',
  seed: 20261218,
  controlPoints,
  palette,
  camera: { menuFocus: { x: 48, z: 4 }, menuRadius: 182, menuHeight: 130 },
  buildWorld(track, kit) {
    return buildCityWorld(track, kit);
  },
};

