// Dev tool: build a closed circuit from straights and constant-radius arcs,
// preview it as SVG and evaluate the smoothed result.
//
// Usage:
//   node tools/design-track.mjs '<maneuvers JSON>' [out.svg]
//
// Maneuver JSON is an array of straights and arcs, starting at the origin and
// heading east. Positive arc angles turn right, negative turn left.
// Example (small oval):
//   [{"straight":120},{"arc":{"angle":-90,"radius":25}},{"straight":60},
//    {"arc":{"angle":-90,"radius":25}},{"straight":120},{"arc":{"angle":-90,"radius":25}},
//    {"straight":60},{"arc":{"angle":-90,"radius":25}}]
import { writeFileSync } from 'node:fs';
import { analyzeTrack } from './eval-track.mjs';
import { WALL_OFFSET } from '../src/trackData.js';

const raw = process.argv[2];
if (!raw) {
  console.error('Pass a maneuvers JSON array as the first argument.');
  process.exit(1);
}
const maneuvers = JSON.parse(raw);
const outSvg = process.argv[3] || 'track-design.svg';
const deg = Math.PI / 180;

function build(list) {
  let X = 0, Z = 0, PHI = 0;
  const pts = [{ x: 0, z: 0, phi: 0 }];
  const segs = [];
  for (const m of list) {
    const startIdx = pts.length - 1;
    if (typeof m.straight === 'number') {
      const n = Math.max(1, Math.round(m.straight));
      const x0 = X, z0 = Z, p0 = PHI;
      for (let i = 1; i <= n; i++) {
        pts.push({ x: x0 + Math.cos(p0) * m.straight * (i / n), z: z0 + Math.sin(p0) * m.straight * (i / n), phi: p0 });
      }
      X = x0 + Math.cos(p0) * m.straight;
      Z = z0 + Math.sin(p0) * m.straight;
      segs.push({ label: `S${Math.round(m.straight)}`, x: X, z: Z, phi: PHI / deg, i0: startIdx, i1: pts.length - 1, arc: false });
    } else {
      const { angle, radius } = m.arc;
      const dphi = angle * deg;
      const rSigned = Math.sign(dphi) * radius;
      const n = Math.max(4, Math.round(Math.abs(angle) * deg * radius));
      const x0 = X, z0 = Z, p0 = PHI;
      for (let i = 1; i <= n; i++) {
        const p = p0 + (dphi * i) / n;
        pts.push({ x: x0 + rSigned * (Math.sin(p) - Math.sin(p0)), z: z0 + rSigned * (-Math.cos(p) + Math.cos(p0)), phi: p });
      }
      X = x0 + rSigned * (Math.sin(p0 + dphi) - Math.sin(p0));
      Z = z0 + rSigned * (-Math.cos(p0 + dphi) + Math.cos(p0));
      PHI = p0 + dphi;
      segs.push({
        label: `${angle > 0 ? 'R' : 'L'}${Math.abs(angle)}@${radius}`,
        x: X, z: Z, phi: PHI / deg, i0: startIdx, i1: pts.length - 1, arc: true, angleAbs: Math.abs(angle),
      });
    }
  }
  return { pts, segs, end: { x: X, z: Z, phi: PHI / deg } };
}

const { pts, segs, end } = build(maneuvers);

// Sample control points per maneuver: coarser on straights, denser on arcs so
// tight radii survive the spline. Tangent-continuous joins keep corners smooth.
const cps = [];
for (const sg of segs) {
  const sub = pts.slice(sg.i0, sg.i1 + 1);
  let len = 0;
  for (let i = 1; i < sub.length; i++) len += Math.hypot(sub[i].x - sub[i - 1].x, sub[i].z - sub[i - 1].z);
  const n = sg.arc ? Math.max(1, Math.ceil(sg.angleAbs / 17)) : Math.max(1, Math.ceil(len / 19));
  for (let k = 0; k <= n; k++) {
    const p = sub[Math.round((k / n) * (sub.length - 1))];
    if (cps.length && Math.hypot(p.x - cps[cps.length - 1][0], p.z - cps[cps.length - 1][1]) < 1.0) continue;
    cps.push([p.x, p.z]);
  }
}
if (cps.length > 1 && Math.hypot(cps[cps.length - 1][0], cps[cps.length - 1][1]) < 1.0) cps.pop();

const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z);
const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
const cpsCentered = cps.map(([a, b]) => [+(a - cx).toFixed(1), +(b - cz).toFixed(1)]);

console.log(segs.map((sg, i) => `${String(i + 1).padStart(2)} ${sg.label.padEnd(8)} -> x ${sg.x.toFixed(1).padStart(7)} z ${sg.z.toFixed(1).padStart(7)} head ${sg.phi.toFixed(0).padStart(5)}`).join('\n'));
console.log(`end pose: x ${end.x.toFixed(1)} z ${end.z.toFixed(1)} phi ${end.phi.toFixed(1)} | closure error ${Math.hypot(end.x, end.z).toFixed(1)} m, heading ${(((end.phi % 360) + 360) % 360).toFixed(1)} deg`);
console.log(`bounds x ${Math.min(...xs).toFixed(0)}..${Math.max(...xs).toFixed(0)}, z ${Math.min(...zs).toFixed(0)}..${Math.max(...zs).toFixed(0)}`);
try {
  const a = analyzeTrack(cpsCentered, 1.0);
  console.log(`eval: length ${a.length.toFixed(1)}m, minR ${a.minR.toFixed(1)}m at (${a.minRAt.x.toFixed(1)}, ${a.minRAt.z.toFixed(1)}), minClear ${a.minClear.toFixed(1)}m (need > ${(2 * (WALL_OFFSET + 1)).toFixed(1)})`);
} catch (e) {
  console.log('eval error', e.message);
}
console.log('control points (centered):', JSON.stringify(cpsCentered));

// SVG preview (centered coordinates, padded).
const pad = 24, k = 2;
const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad, minZ = Math.min(...zs) - pad, maxZ = Math.max(...zs) + pad;
const w = maxX - minX, h = maxZ - minZ;
const path = pts.map((p, i) => `${i ? 'L' : 'M'}${(p.x - minX).toFixed(1)},${(p.z - minZ).toFixed(1)}`).join(' ') + ' Z';
const ctrl = cpsCentered.map(([a, b], i) => `<g><circle cx="${(a + cx - minX).toFixed(1)}" cy="${(b + cz - minZ).toFixed(1)}" r="3" fill="#fff" stroke="#333"/><text x="${(a + cx - minX + 5).toFixed(1)}" y="${(b + cz - minZ - 5).toFixed(1)}" font-size="10" fill="#111">${i}</text></g>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * k)}" height="${Math.round(h * k)}" viewBox="0 0 ${w} ${h}">
<rect width="100%" height="100%" fill="#9fd8c8"/>
<path d="${path}" fill="none" stroke="#e9d8a6" stroke-width="25" stroke-linejoin="round"/>
<path d="${path}" fill="none" stroke="#586174" stroke-width="11" stroke-linejoin="round"/>
<path d="${path}" fill="none" stroke="#fff" stroke-width="0.6" stroke-dasharray="4 6" opacity="0.7"/>
${ctrl}
<circle cx="${(0 - minX).toFixed(1)}" cy="${(0 - minZ).toFixed(1)}" r="6" fill="#e74c3c"/>
</svg>`;
writeFileSync(outSvg, svg);
console.log('Wrote', outSvg);
