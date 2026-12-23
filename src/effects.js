import * as THREE from 'three';
import { hardTurnAmount } from './physics.js';

const SKID_Y = 0.047;
const SKID_WIDTH_MIN = 0.22;
const SKID_WIDTH_MAX = 0.46;
// Ring-buffer capacity: a full drifting lap is roughly 5-8k quads, so 32768
// keeps every corner's marks for the whole run (and several laps of donuts)
// instead of overwriting early drifts while their smoke is still clearing.
const MAX_SKID_SEGMENTS = 32768;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function makePuffPool(scene, count, color, opacity = 0.92) {
  const geo = new THREE.IcosahedronGeometry(0.34, 0);
  const mat = new THREE.MeshLambertMaterial({
    color,
    flatShading: true,
    transparent: opacity < 1,
    opacity,
    depthWrite: false,
  });
  const items = [];
  for (let i = 0; i < count; i++) {
    // Each puff owns its material so it can fade out over its lifetime,
    // letting the skid marks emerge from behind the smoke.
    const mesh = new THREE.Mesh(geo, mat.clone());
    mesh.visible = false;
    mesh.castShadow = false;
    mesh.renderOrder = 2;
    scene.add(mesh);
    items.push({ mesh, active: false, age: 0, life: 1, s0: 0.5, s1: 1.6, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, drift: 0 });
  }
  return { items, cursor: 0, mat, opacity };
}

function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '#8b6b48').trim());
  const n = m ? parseInt(m[1], 16) : 0x8b6b48;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const h = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Darker off-road tone derived from the track's runoff/terrain palette. */
function offroadTrackColor(def) {
  const p = def?.palette || {};
  const explicit = p.track?.tireTracks || p.tireTracks;
  if (explicit) return new THREE.Color(explicit);
  const label = String(p.offroadLabel || '').toUpperCase();
  if (label.includes('GRASS')) {
    // Darker green, matching grassy off-track ground.
    const [r, g, b] = hexToRgb(p.track?.runoffA || '#67a34e');
    const lum = Math.max(40, Math.min(120, (r * 0.3 + g * 0.59 + b * 0.11) * 0.42));
    return new THREE.Color(rgbToHex(lum * 0.62, lum * 1.34, lum * 0.58));
  }
  const [r, g, b] = hexToRgb(p.track?.runoffB || p.track?.runoffA || '#8b6b48');
  if (label.includes('SNOW')) {
    // Cool, shadowed snow blue-gray.
    return new THREE.Color(rgbToHex(r * 0.64, g * 0.68, b * 0.74));
  }
  // Sand, dust, pine needles and curbs: a darker tone of the visible runoff.
  return new THREE.Color(rgbToHex(r * 0.64, g * 0.62, b * 0.6));
}

/**
 * Tire smoke, sand plumes and skid marks. Purely cosmetic feedback for sliding
 * on asphalt and kicking up dust in the runoff.
 */
export class Effects {
  constructor(scene) {
    this.smoke = makePuffPool(scene, 90, '#f8f4ea', 0.72);
    this.dust = makePuffPool(scene, 30, '#ecd8a9', 0.8);

    // Skid marks as a ring of colored quads in one dynamic mesh.
    this.skidPositions = new Float32Array(MAX_SKID_SEGMENTS * 18);
    this.skidColors = new Float32Array(MAX_SKID_SEGMENTS * 18);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.skidPositions, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(this.skidColors, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, 0);
    this.skidGeo = geo;
    this.skidMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.skidMesh = new THREE.Mesh(geo, this.skidMat);
    this.skidMesh.frustumCulled = false;
    this.skidMesh.renderOrder = 1;
    scene.add(this.skidMesh);
    this.skidCursor = 0;
    this.skidFilled = 0;
    this.skidTrails = [
      { active: false, lx: 0, ly: 0, lz: 0, rx: 0, ry: 0, rz: 0, cx: 0, cy: 0, cz: 0 },
      { active: false, lx: 0, ly: 0, lz: 0, rx: 0, ry: 0, rz: 0, cx: 0, cy: 0, cz: 0 },
    ];
    this._skidColor = new THREE.Color('#101216');
    this.offroadColor = new THREE.Color('#7d6038');

    this.smokeTimer = 0;
    this.dustTimer = 0;
    this.wheelIndex = 0;
    this.skidHold = 0;
    this.skidMarkIntensity = 0;
  }

  /** Update themed off-road track / dust colors when a new circuit loads. */
  setTrack(def) {
    this.offroadColor.copy(offroadTrackColor(def));
    const p = def?.palette || {};
    if (this.dust.items.length && p.track?.runoffA) {
      const dustCol = new THREE.Color(p.track.runoffA).lerp(new THREE.Color('#ffffff'), 0.25);
      this.dust.mat.color.copy(dustCol);
      for (const it of this.dust.items) it.mesh.material.color.copy(dustCol);
    }
  }

  /** Number of skid quads currently stored (useful for QA/dev overlays). */
  get skidCount() {
    return this.skidFilled;
  }

  reset() {
    this.skidCursor = 0;
    this.skidFilled = 0;
    this.skidGeo.setDrawRange(0, 0);
    this.skidGeo.attributes.position.clearUpdateRanges();
    this.skidGeo.attributes.color.clearUpdateRanges();
    this.skidTrails.forEach((t) => { t.active = false; });
    for (const pool of [this.smoke, this.dust]) {
      for (const it of pool.items) {
        it.active = false;
        it.mesh.visible = false;
      }
    }
    this.smokeTimer = 0;
    this.dustTimer = 0;
    this.skidHold = 0;
    this.skidMarkIntensity = 0;
  }

  _spawn(pool, x, y, z, vx, vy, vz, life, s0, s1) {
    for (let k = 0; k < pool.items.length; k++) {
      const idx = (pool.cursor + k) % pool.items.length;
      const it = pool.items[idx];
      if (it.active) continue;
      pool.cursor = (idx + 1) % pool.items.length;
      it.active = true;
      it.age = 0;
      it.life = life;
      it.s0 = s0;
      it.s1 = s1;
      it.vx = vx;
      it.vy = vy;
      it.vz = vz;
      it.rx = (Math.random() - 0.5) * 3;
      it.rz = (Math.random() - 0.5) * 3;
      it.mesh.position.set(x, y, z);
      it.mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      it.mesh.scale.setScalar(s0);
      it.mesh.material.opacity = pool.opacity;
      it.mesh.visible = true;
      return;
    }
  }

  _skidSegment(trail, cx, cy, cz, dx, dz, width, color) {
    // (dx, dz) is the car's forward axis; its perpendicular is the tire width.
    const half = width / 2;
    const px = -dz * half;
    const pz = dx * half;
    const L = { x: cx + px, z: cz + pz };
    const R = { x: cx - px, z: cz - pz };
    if (!trail.active) {
      trail.active = true;
      trail.cx = cx; trail.cy = cy; trail.cz = cz;
      trail.lx = L.x; trail.ly = cy; trail.lz = L.z;
      trail.rx = R.x; trail.ry = cy; trail.rz = R.z;
      return;
    }
    const dist = Math.hypot(cx - trail.cx, cz - trail.cz);
    if (dist < 0.22) return;
    if (dist > 3.5) {
      // Teleport (reset) — start a new trail instead of drawing a huge streak.
      trail.lx = L.x; trail.ly = cy; trail.lz = L.z;
      trail.rx = R.x; trail.ry = cy; trail.rz = R.z;
      trail.cx = cx; trail.cy = cy; trail.cz = cz;
      return;
    }
    const slot = this.skidCursor;
    this.skidCursor = (this.skidCursor + 1) % MAX_SKID_SEGMENTS;
    if (this.skidFilled < MAX_SKID_SEGMENTS) this.skidFilled++;
    const o = slot * 18;
    const p = this.skidPositions;
    const c = this.skidColors;
    // Wound counter-clockwise from above so the quads face up (+Y).
    const quad = [
      trail.lx, trail.ly, trail.lz,
      R.x, cy, R.z,
      trail.rx, trail.ry, trail.rz,
      trail.lx, trail.ly, trail.lz,
      L.x, cy, L.z,
      R.x, cy, R.z,
    ];
    p.set(quad, o);
    for (let k = 0; k < 6; k++) {
      const co = o + k * 3;
      c[co] = color.r;
      c[co + 1] = color.g;
      c[co + 2] = color.b;
    }
    this.skidGeo.setDrawRange(0, this.skidFilled * 6);
    // Upload only the newly written quad rather than the whole ring buffer.
    this.skidGeo.attributes.position.addUpdateRange(o, 18);
    this.skidGeo.attributes.color.addUpdateRange(o, 18);
    this.skidGeo.attributes.position.needsUpdate = true;
    this.skidGeo.attributes.color.needsUpdate = true;
    trail.lx = L.x; trail.ly = cy; trail.lz = L.z;
    trail.rx = R.x; trail.ry = cy; trail.rz = R.z;
    trail.cx = cx; trail.cy = cy; trail.cz = cz;
  }

  _wheelWorld(car, lx, lz) {
    const ch = Math.cos(car.heading), sh = Math.sin(car.heading);
    return {
      x: car.x + lx * ch + lz * sh,
      z: car.z - lx * sh + lz * ch,
    };
  }

  update(dt, car) {
    // Update active puffs.
    for (const pool of [this.smoke, this.dust]) {
      for (const it of pool.items) {
        if (!it.active) continue;
        it.age += dt;
        const t = it.age / it.life;
        if (t >= 1) {
          it.active = false;
          it.mesh.visible = false;
          continue;
        }
        const ease = 1 - (1 - t) * (1 - t);
        const grow = it.s0 + (it.s1 - it.s0) * ease;
        const fade = t > 0.62 ? 1 - (t - 0.62) / 0.38 : 1;
        it.mesh.scale.setScalar(grow * fade);
        // Thin the smoke progressively so skid marks show through/behind it.
        it.mesh.material.opacity = pool.opacity * Math.pow(1 - t, 0.82);
        it.mesh.position.x += it.vx * dt;
        it.mesh.position.y += it.vy * dt;
        it.mesh.position.z += it.vz * dt;
        it.vy = Math.max(0.15, it.vy - 1.2 * dt);
        it.vx *= 1 - 1.6 * dt;
        it.vz *= 1 - 1.6 * dt;
        it.mesh.rotation.x += it.rx * dt;
        it.mesh.rotation.z += it.rz * dt;
      }
    }

    if (!car) return;

    const speed = car.speed;
    const forwardX = Math.sin(car.heading);
    const forwardZ = Math.cos(car.heading);
    const onRoad = car.onRoad;
    const baseY = car.y || 0;

    // How hard is the car turning / sliding? Drives smoke amount and mark strength.
    const slipK = clamp((car.slip - 0.8) / 4.5, 0, 1);
    const steerK = Math.abs(car.steer || 0) * clamp((speed - 2.5) / 12, 0, 1);
    const turnIntensity = clamp(Math.max(slipK, steerK * 0.9), 0, 1);

    if (onRoad) {
      // --- Skid marks on asphalt --------------------------------------------
      // Marks appear on firm turns and linger for a short tail after recovery.
      const turningMark = speed > 3.2 && turnIntensity > 0.12;
      if (turningMark) {
        this.skidHold = 0.3;
        this.skidMarkIntensity = Math.max(this.skidMarkIntensity * 0.5, turnIntensity);
      } else {
        this.skidHold = Math.max(0, this.skidHold - dt);
      }
      const marking = speed > 3.0 && (turningMark || this.skidHold > 0);
      if (marking) {
        const markIntensity = turningMark
          ? turnIntensity
          : Math.max(0.18, this.skidMarkIntensity * (this.skidHold / 0.3));
        const width = SKID_WIDTH_MIN + (SKID_WIDTH_MAX - SKID_WIDTH_MIN) * markIntensity;
        // Gentle turns leave softer marks; hard slides are deep black.
        const shade = 0.2 - 0.17 * markIntensity;
        this._skidColor.setRGB(shade, shade * 1.04, shade * 1.08);
        for (let w = 0; w < 2; w++) {
          const lx = w === 0 ? 0.82 : -0.82;
          const wp = this._wheelWorld(car, lx, -1.2);
          this._skidSegment(this.skidTrails[w], wp.x, baseY + SKID_Y, wp.z, forwardX, forwardZ, width, this._skidColor);
        }
      } else {
        this.skidTrails[0].active = false;
        this.skidTrails[1].active = false;
      }

      // --- Tire smoke: only billows on a hard turn / slide -------------------
      const smokeK = hardTurnAmount(car);
      if (speed > 4 && smokeK > 0) {
        this.smokeTimer -= dt;
        if (this.smokeTimer <= 0) {
          this.smokeTimer = 0.085 - 0.06 * smokeK;
          const puffs = smokeK > 0.72 ? 2 : 1;
          for (let k = 0; k < puffs; k++) {
            const lx = this.wheelIndex++ % 2 === 0 ? 0.82 : -0.82;
            const wp = this._wheelWorld(car, lx, -1.26);
            this._spawn(
              this.smoke,
              wp.x + (Math.random() - 0.5) * 0.26,
              baseY + 0.36,
              wp.z + (Math.random() - 0.5) * 0.26,
              car.vx * 0.42 + (Math.random() - 0.5) * (0.6 + smokeK * 0.8),
              0.65 + Math.random() * 0.6 + smokeK * 0.35,
              car.vz * 0.42 + (Math.random() - 0.5) * (0.6 + smokeK * 0.8),
              0.36 + 0.34 * smokeK + Math.random() * 0.06,
              0.42 + 0.16 * smokeK,
              1.35 + 1.15 * smokeK,
            );
          }
        }
      } else {
        this.smokeTimer = 0;
      }
    } else {
      // --- Off-road: always leave tracks close to the surface color ---------
      this.smokeTimer = 0;
      this.skidHold = 0;
      if (speed > 1.2) {
        this._skidColor.copy(this.offroadColor);
        const width = 0.3;
        for (let w = 0; w < 2; w++) {
          const lx = w === 0 ? 0.82 : -0.82;
          const wp = this._wheelWorld(car, lx, -1.2);
          this._skidSegment(this.skidTrails[w], wp.x, baseY + SKID_Y, wp.z, forwardX, forwardZ, width, this._skidColor);
        }
      } else {
        this.skidTrails[0].active = false;
        this.skidTrails[1].active = false;
      }
    }

    // --- Off-road dust plumes ----------------------------------------------
    if (!onRoad && speed > 2.5) {
      this.dustTimer -= dt;
      if (this.dustTimer <= 0) {
        this.dustTimer = 0.035;
        const lx = this.wheelIndex++ % 2 === 0 ? 0.82 : -0.82;
        const wp = this._wheelWorld(car, lx, -1.28);
        const pace = Math.min(1, speed / 14);
        this._spawn(
          this.dust,
          wp.x + (Math.random() - 0.5) * 0.25,
          baseY + 0.22,
          wp.z + (Math.random() - 0.5) * 0.25,
          -car.vx * 0.12 + (Math.random() - 0.5) * 1.2,
          0.55 + Math.random() * 0.6,
          -car.vz * 0.12 + (Math.random() - 0.5) * 1.2,
          0.38 + 0.25 * pace,
          0.34,
          1.0 + 0.7 * pace,
        );
      }
    } else {
      this.dustTimer = 0;
    }
  }
}
