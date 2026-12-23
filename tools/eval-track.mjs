// Dev tool: sanity-check circuit geometry (lap length, corner radii, clearance)
// and emit an SVG preview. Usage: node tools/eval-track.mjs [out.svg]
import { writeFileSync } from 'node:fs';
import { sampleCenterline, evalElevation } from '../src/track.js';
import {
  CONTROL_POINTS,
  ROAD_HALF_WIDTH,
  WALL_OFFSET,
} from '../src/trackData.js';

export function analyzeTrack(controlPoints = CONTROL_POINTS, spacing = 1.0, elevation = null) {
  const { length, count, ds, pts } = sampleCenterline(controlPoints, spacing);
  const ys = elevation ? pts.map((_, i) => evalElevation(elevation, i * ds, length)) : null;
  // Curvature / radius from 3 consecutive samples via circumradius.
  const radii = [];
  for (let i = 0; i < count; i++) {
    const a = pts[(i - 2 + count) % count];
    const b = pts[i];
    const c = pts[(i + 2) % count];
    const ab = Math.hypot(b.x - a.x, b.z - a.z);
    const bc = Math.hypot(c.x - b.x, c.z - b.z);
    const ca = Math.hypot(a.x - c.x, a.z - c.z);
    const area2 = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x));
    const R = area2 > 1e-9 ? (ab * bc * ca) / (2 * area2) : Infinity;
    radii.push(R);
  }
  // Sliding window min radius (4m window) to smooth sampling noise.
  let minR = Infinity;
  let minI = 0;
  for (let i = 0; i < count; i++) {
    let r = Infinity;
    for (let k = -2; k <= 2; k++) r = Math.min(r, radii[(i + k + count) % count]);
    if (r < minR) {
      minR = r;
      minI = i;
    }
  }
  // Self clearance: min distance between samples separated by > 35 m of arc.
  let minClear = Infinity;
  let clearPair = null;
  const minArcSamples = Math.round(35 / ds);
  for (let i = 0; i < count; i += 2) {
    for (let j = i + minArcSamples; j < count; j += 2) {
      if (count - (j - i) < minArcSamples) continue;
      // A crossing/overlap is allowed when one deck is clearly above the other
      // (e.g. a bridge the lap drives over and later passes underneath).
      if (ys && Math.abs(ys[i] - ys[j]) > 4.2) continue;
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z);
      if (d < minClear) {
        minClear = d;
        clearPair = [i, j];
      }
    }
  }
  // Count distinct corners (sustained low radius lobes) as a rough character metric.
  const tight = radii.filter((r) => r < 28).length;
  return { length, count, ds, pts, radii, minR, minRAt: pts[minI], minClear, clearPair, tightFrac: tight / count };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { length, pts, radii, minR, minRAt, minClear, clearPair } = analyzeTrack();
  console.log(`Lap length: ${length.toFixed(1)} m (${pts.length} samples)`);
  console.log(`Min radius: ${minR.toFixed(1)} m at (${minRAt.x.toFixed(1)}, ${minRAt.z.toFixed(1)})`);
  console.log(`Min self-clearance: ${minClear.toFixed(1)} m (need > ${(2 * (WALL_OFFSET + 1)).toFixed(1)})`);
  if (clearPair) {
    console.log(`  between ${JSON.stringify(pts[clearPair[0]])} and ${JSON.stringify(pts[clearPair[1]])}`);
  }
  // Radius histogram
  const bins = [0, 15, 20, 25, 35, 50, 80, 1e9];
  const hist = new Array(bins.length - 1).fill(0);
  for (const r of radii) {
    for (let b = 0; b < bins.length - 1; b++) {
      if (r >= bins[b] && r < bins[b + 1]) { hist[b]++; break; }
    }
  }
  console.log('Radius histogram:', bins.slice(0, -1).map((b, i) => `<${bins[i + 1]}: ${((hist[i] / pts.length) * 100).toFixed(0)}%`).join('  '));

  // SVG preview
  const pad = 30;
  const xs = pts.map((p) => p.x);
  const zs = pts.map((p) => p.z);
  const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad;
  const minZ = Math.min(...zs) - pad, maxZ = Math.max(...zs) + pad;
  const w = maxX - minX, h = maxZ - minZ;
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${(p.x - minX).toFixed(1)},${(p.z - minZ).toFixed(1)}`).join(' ') + ' Z';
  const colorFor = (r) => r < 18 ? '#e74c3c' : r < 26 ? '#e67e22' : r < 40 ? '#f1c40f' : '#2ecc71';
  const dots = pts.filter((_, i) => i % 6 === 0).map((p, idx) => {
    const i = idx * 6;
    return `<circle cx="${(p.x - minX).toFixed(1)}" cy="${(p.z - minZ).toFixed(1)}" r="2" fill="${colorFor(radii[i])}"/>`;
  }).join('');
  const ctrl = CONTROL_POINTS.map(([x, z], i) => `<g><circle cx="${(x - minX).toFixed(1)}" cy="${(z - minZ).toFixed(1)}" r="3.5" fill="#fff" stroke="#333"/><text x="${(x - minX + 6).toFixed(1)}" y="${(z - minZ - 6).toFixed(1)}" font-size="11" fill="#111">${i}</text></g>`).join('');
  const start = pts[0];
  const k = 2.2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * k)}" height="${Math.round(h * k)}" viewBox="0 0 ${w} ${h}">
  <rect width="100%" height="100%" fill="#9fd8c8"/>
  <path d="${path}" fill="none" stroke="#e9d8a6" stroke-width="${(ROAD_HALF_WIDTH * 2 + 13) + 1}" stroke-linejoin="round"/>
  <path d="${path}" fill="none" stroke="#586174" stroke-width="${ROAD_HALF_WIDTH * 2}" stroke-linejoin="round"/>
  <path d="${path}" fill="none" stroke="#ffffff" stroke-width="0.6" stroke-dasharray="4 6" opacity="0.7"/>
  ${dots}${ctrl}
  <circle cx="${(start.x - minX).toFixed(1)}" cy="${(start.z - minZ).toFixed(1)}" r="6" fill="#e74c3c"/>
  <text x="${w / 2}" y="22" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#222">Lap ${length.toFixed(0)}m · min R ${minR.toFixed(1)}m · clearance ${minClear.toFixed(1)}m</text>
</svg>`;
  const out = process.argv[2] || '/tmp/opencode/track.svg';
  writeFileSync(out, svg);
  console.log('Wrote', out);
}
