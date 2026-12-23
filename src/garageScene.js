// Dedicated indoor garage showroom used by the Garage screen so the menu car
// never sits on (or intersects) the active race map.
import * as THREE from 'three';
import { createBuilder, addPixelSign } from './tracks/drop1Kit.js';

export function createGarageScene() {
  const group = new THREE.Group();
  group.name = 'garage-showroom';
  const body = createBuilder({});
  const glow = createBuilder({});

  // Floor slab + tiled apron
  const W = 58, D = 58, WALL_H = 11;
  body.box(W, 0.4, D, '#252b33', 0, -0.2, 0);
  body.box(30, 0.05, 30, '#303844', 0, 0.025, 0);
  // floor expansion joints / tiles
  for (let k = -14; k <= 14; k += 4.2) {
    body.box(0.08, 0.02, 30, '#222932', k, 0.055, 0);
    body.box(30, 0.02, 0.08, '#222932', 0, 0.055, k);
  }
  // yellow bay markings around the turntable
  for (const [x, z, w, d] of [
    [-10.5, -10.5, 9, 0.35], [-15, -6, 0.35, 9],
    [10.5, -10.5, 9, 0.35], [15, -6, 0.35, 9],
    [-10.5, 12.5, 9, 0.35], [-15, 16, 0.35, 8],
    [10.5, 12.5, 9, 0.35], [15, 16, 0.35, 8],
  ]) body.box(w, 0.03, d, '#e8b93f', x, 0.07, z);
  // hazard stripes at bay entrance
  for (let k = -6; k <= 6; k++) {
    body.box(1.0, 0.03, 1.8, k % 2 === 0 ? '#e8b93f' : '#222730', k * 1.5, 0.06, 18.5, 0, 0, 0.5);
  }

  // Walls (outer shell) with wainscot + trim
  const wallCol = '#3b4551', wallDark = '#2c343e', trim = '#55616d';
  // back wall (z = -D/2)
  body.box(W, WALL_H, 0.8, wallCol, 0, WALL_H / 2, -D / 2);
  body.box(W, 2.2, 0.9, wallDark, 0, 1.1, -D / 2 + 0.03);
  body.box(W + 0.4, 0.32, 1.0, trim, 0, 2.3, -D / 2 + 0.05);
  // front wall (behind camera mostly) with wide open door bay visual
  body.box(W, WALL_H, 0.8, wallCol, 0, WALL_H / 2, D / 2);
  body.box(20, 8.5, 0.9, wallDark, 0, 4.25, D / 2 - 0.05);
  for (let k = 0; k < 5; k++) body.box(18.5, 0.14, 0.95, trim, 0, 1.4 + k * 1.6, D / 2 - 0.1);
  body.box(W, 2.2, 0.9, wallDark, 0, 1.1, D / 2 - 0.03);
  // side walls
  for (const sx of [-1, 1]) {
    body.box(0.8, WALL_H, D, wallCol, sx * W / 2, WALL_H / 2, 0);
    body.box(0.9, 2.2, D, wallDark, sx * (W / 2 - 0.03), 1.1, 0);
    body.box(1.0, 0.32, D + 0.2, trim, sx * (W / 2 - 0.05), 2.3, 0);
    // vertical steel columns
    for (const z of [-20, -7, 7, 20]) body.box(1.1, WALL_H, 1.1, '#4d5864', sx * (W / 2 - 0.55), WALL_H / 2, z);
  }
  // roof trusses + hanging light panels
  for (const z of [-18, -6, 6, 18]) {
    body.box(W, 0.55, 0.55, '#2c343e', 0, WALL_H + 0.4, z);
    for (const x of [-18, -6, 6, 18]) {
      body.box(0.28, 0.8, 0.4, '#3f4a56', x, WALL_H, z);
      glow.box(2.8, 0.18, 0.7, '#fff4d6', x, WALL_H - 0.5, z);
    }
  }
  // large industrial skylight panels on the roof plane (glow)
  for (let k = -2; k <= 2; k++) glow.box(7.5, 0.12, 2.2, '#dcecff', k * 9.5, WALL_H + 0.72, 0);

  // Roll-up garage door on back wall
  body.box(18.6, 8.4, 0.5, '#202730', 0, 4.2, -D / 2 + 0.55);
  for (let k = 0; k < 9; k++) {
    body.box(17.4, 0.72, 0.26, k % 2 ? '#68737f' : '#5d6874', 0, 0.85 + k * 0.86, -D / 2 + 0.85);
  }
  for (let k = 0; k < 5; k++) body.box(17.5, 0.14, 0.3, '#47515c', 0, 1.2 + k * 1.72, -D / 2 + 0.99);
  // hazard-striped door frame
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 8; k++) {
      body.box(0.75, 1.02, 0.55, k % 2 ? '#e8b93f' : '#1f242b', sx * 9.7, 0.55 + k * 1.02, -D / 2 + 0.5, 0, 0, 0);
    }
  }
  for (let k = 0; k < 18; k++) {
    body.box(1.02, 0.65, 0.55, k % 2 ? '#e8b93f' : '#1f242b', -9.2 + k * 1.08, 8.65, -D / 2 + 0.5);
  }
  // Big lit GARAGE sign over the door (separate glow mesh)
  addPixelSign(glow, 'POLYDRIFT', {
    x: 0, y: 10.15, z: -D / 2 + 0.95, yaw: 0, pixel: 0.34, color: '#ffe27a',
    depth: 0.26, backing: '#182029', backingColor: '#121820', margin: 0.65,
  });
  addPixelSign(glow, 'GARAGE', {
    x: 0, y: 11.15, z: -D / 2 + 0.95, yaw: 0, pixel: 0.34, color: '#ff5a5a',
    depth: 0.26, margin: 0.5,
  });
  // hanging bay number sign
  addPixelSign(glow, '01', {
    x: 19, y: 8.6, z: -D / 2 + 0.7, yaw: 0, pixel: 0.75, color: '#62f7ff',
    depth: 0.3, backing: '#182029', backingColor: '#121820', margin: 0.7,
  });

  // Turntable under the car
  body.cyl(4.2, 4.35, 0.14, 28, '#20262e', 0, 0.07, 0);
  body.cyl(3.85, 3.85, 0.06, 28, '#3a434f', 0, 0.16, 0);
  glow.torus(3.55, 0.07, '#62f7ff', 0, 0.2, 0, Math.PI / 2, 0, 0, 4, 36);
  glow.torus(4.0, 0.06, '#ff3ea5', 0, 0.17, 0, Math.PI / 2, 0, 0, 4, 36);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    body.box(0.5, 0.025, 0.16, '#aab4bf', Math.cos(a) * 3.25, 0.19, Math.sin(a) * 3.25, 0, -a, 0);
  }

  // Tool bench + pegboard along the left wall
  {
    const bx = -W / 2 + 2.4;
    body.box(2.2, 1.0, 15, '#7a5436', bx, 0.55, -2);
    body.box(2.5, 0.16, 15.4, '#d9a441', bx, 1.12, -2);
    for (const z of [-8.5, -2, 4.5]) body.box(1.9, 0.9, 2.4, '#5c5f65', bx, 0.48, z);
    // red rolling tool chest
    body.box(1.8, 1.5, 4.4, '#c9342f', bx + 0.1, 0.78, 6.2);
    body.box(1.85, 0.1, 4.45, '#8f1f1c', bx + 0.1, 1.55, 6.2);
    for (let k = 0; k < 4; k++) {
      body.box(0.06, 0.06, 3.6, '#d7dde2', bx + 1.03, 0.35 + k * 0.32, 6.2);
      body.box(0.1, 0.12, 0.8, '#222730', bx + 1.05, 0.35 + k * 0.32, 6.2);
    }
    for (const dz of [-1.7, 1.7]) body.cyl(0.24, 0.24, 0.2, 8, '#1f2329', bx + 0.2, 0.24, 6.2 + dz, 0, 0, Math.PI / 2);
    // pegboard on wall with tool silhouettes
    body.box(0.22, 4.2, 16, '#3f6f8f', -W / 2 + 0.75, 4.3, -1);
    body.box(0.28, 0.25, 16.2, '#d9a441', -W / 2 + 0.85, 6.45, -1);
    body.box(0.28, 0.25, 16.2, '#d9a441', -W / 2 + 0.85, 2.15, -1);
    const toolCols = ['#d7dde2', '#e8b93f', '#c9342f', '#232830', '#8fa0ae'];
    for (let k = 0; k < 12; k++) {
      const z = -7.5 + k * 1.18;
      body.box(0.16, 1.5 + (k % 3) * 0.5, 0.28, toolCols[k % toolCols.length], -W / 2 + 1.0, 4.9, z);
      if (k % 2 === 0) body.box(0.16, 0.42, 0.8, toolCols[(k + 2) % toolCols.length], -W / 2 + 1.0, 5.45, z);
    }
    // oil cans & parts trays on the bench
    for (let k = 0; k < 6; k++) {
      body.cyl(0.24, 0.28, 0.75, 8, ['#e8b93f', '#4f8fbf', '#c9342f', '#7d8b96'][k % 4], bx, 1.58, -7.2 + k * 2.2);
    }
    body.box(1.2, 0.16, 2.6, '#55616d', bx, 1.25, 1.8);
    body.box(1.1, 0.12, 2.4, '#2f7d9a', bx, 1.26, -4.2);
  }

  // Tire rack & oil drums along the right wall
  {
    const bx = W / 2 - 3.0;
    for (const z of [-12, 10]) {
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          const tz = z + col * 1.9;
          const ty = 0.55 + row * 1.25;
          body.cyl(0.68, 0.68, 1.1, 12, '#1c2026', bx - 0.2, ty, tz, 0, 0, 0);
          body.cyl(0.3, 0.3, 1.14, 10, '#4b535d', bx - 0.2, ty, tz);
          body.torus(0.68, 0.1, '#2e343c', bx - 0.2, ty, tz, Math.PI / 2, 0, 0, 4, 14);
        }
      }
      // rack uprights
      for (const dz of [-0.7, 5.8]) body.box(0.22, 5.2, 0.22, '#e8b93f', bx + 0.25, 2.6, z + dz);
      for (let r = 0; r < 3; r++) body.box(2.0, 0.12, 6.6, '#5c6672', bx + 0.1, 0.15 + r * 1.25, z + 2.6);
    }
    for (let k = 0; k < 4; k++) {
      body.cyl(0.62, 0.62, 1.45, 12, ['#c9342f', '#3f6f8f', '#e8b93f', '#4a4f57'][k], bx + 0.2, 0.74, -2.5 + k * 1.55);
      body.cyl(0.66, 0.66, 0.12, 12, '#222730', bx + 0.2, 1.35, -2.5 + k * 1.55);
    }
    // wall banners
    for (const [z, col] of [[-9, '#c9342f'], [9, '#2f7d9a']]) {
      body.box(0.18, 4.2, 5.0, col, W / 2 - 0.65, 6.6, z);
      body.box(0.22, 0.5, 5.1, '#f4f1e8', W / 2 - 0.72, 8.7, z);
      body.box(0.22, 2.0, 2.4, '#f4f1e8', W / 2 - 0.74, 6.5, z);
    }
  }

  // Engine hoist / jack, cones, buckets, and spare parts around the bay
  {
    // two-post lift frame by the left-front corner
    const lx = -16, lz = 12;
    for (const dz of [-3.4, 3.4]) {
      body.box(0.65, 6.8, 0.65, '#2f7d9a', lx, 3.4, lz + dz);
      body.box(1.4, 0.4, 1.4, '#222730', lx, 0.2, lz + dz);
      body.box(1.1, 0.4, 0.7, '#e8b93f', lx + 1.4, 1.8, lz + dz);
      body.box(1.1, 0.4, 0.7, '#e8b93f', lx - 1.4, 1.8, lz + dz);
    }
    body.box(0.55, 0.55, 7.4, '#2f7d9a', lx, 6.8, lz);
    // traffic cones
    for (const [cx, cz] of [[11, -13], [13.5, -9], [-12, 11], [13, 14]]) {
      body.box(0.75, 0.14, 0.75, '#222730', cx, 0.08, cz);
      body.cone(0.34, 1.2, 8, '#f26b2e', cx, 0.72, cz);
      body.cyl(0.2, 0.27, 0.22, 8, '#f4f1e8', cx, 0.72, cz);
    }
    // red floor jack
    body.box(1.2, 0.28, 2.6, '#c9342f', 12, 0.25, 5);
    body.box(0.35, 1.3, 0.35, '#2b3038', 12, 0.75, 3.9);
    body.box(0.32, 0.18, 2.6, '#2b3038', 12, 0.2, 5.8);
    for (const dz of [-0.8, 0.8]) body.cyl(0.24, 0.24, 0.2, 8, '#15181d', 12 + dz, 0.24, 5, 0, 0, Math.PI / 2);
    // shelves with boxes and bottles (right-front corner)
    const sx = 20, sz = -4;
    for (let r = 0; r < 4; r++) body.box(2.4, 0.14, 6.4, '#6a7480', sx, 0.5 + r * 1.45, sz);
    for (const dz of [-3.1, 3.1]) body.box(0.18, 5.8, 0.18, '#4b5560', sx, 2.9, sz + dz);
    for (let r = 0; r < 4; r++) {
      for (let k = 0; k < 4; k++) {
        const c = ['#d9a441', '#8b5a3c', '#3f6f8f', '#c9342f', '#e6e0d4'][(r + k) % 5];
        body.box(0.9 + (k % 2) * 0.25, 0.78, 1.05, c, sx + (k % 2 ? -0.25 : 0.25), 0.95 + r * 1.45, sz - 2.4 + k * 1.6);
      }
    }
    // spare body panels / exhaust pipes leaning on back wall left
    for (let k = 0; k < 3; k++) {
      body.box(0.2, 2.2, 0.8, ['#c9342f', '#e8b93f', '#d7dde2'][k], -19 + k * 1.1, 1.5, -22.5, 0, 0, 0.18);
    }
  }

  group.add(body.mesh('garage-body', new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), true, true));
  group.add(glow.mesh('garage-glow', new THREE.MeshBasicMaterial({ vertexColors: true }), false, false));
  return group;
}
