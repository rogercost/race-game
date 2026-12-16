import * as THREE from 'three';

const SKID_Y = 0.047;
const SKID_WIDTH = 0.22;
const MAX_SKID_SEGMENTS = 900;

function makePuffPool(scene, count, color, opacity = 0.92) {
  const geo = new THREE.IcosahedronGeometry(0.34, 0);
  const mat = new THREE.MeshLambertMaterial({ color, flatShading: true, transparent: opacity < 1, opacity });
  const items = [];
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    mesh.castShadow = false;
    scene.add(mesh);
    items.push({ mesh, active: false, age: 0, life: 1, s0: 0.5, s1: 1.6, vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, drift: 0 });
  }
  return { items, cursor: 0 };
}

/**
 * Tire smoke, sand plumes and skid marks. Purely cosmetic feedback for sliding
 * on asphalt and kicking up dust in the runoff.
 */
export class Effects {
  constructor(scene) {
    this.smoke = makePuffPool(scene, 20, '#f8f4ea', 0.9);
    this.dust = makePuffPool(scene, 26, '#ecd8a9', 0.95);

    // Skid marks as a ring of quads in one dynamic mesh.
    this.skidPositions = new Float32Array(MAX_SKID_SEGMENTS * 18);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.skidPositions, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, 0);
    this.skidGeo = geo;
    this.skidMat = new THREE.MeshBasicMaterial({
      color: '#2a2d34',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    this.skidMesh = new THREE.Mesh(geo, this.skidMat);
    this.skidMesh.frustumCulled = false;
    this.skidMesh.renderOrder = 2;
    scene.add(this.skidMesh);
    this.skidCount = 0;
    this.skidTrails = [
      { active: false, lx: 0, ly: 0, lz: 0, rx: 0, ry: 0, rz: 0, cx: 0, cy: 0, cz: 0 },
      { active: false, lx: 0, ly: 0, lz: 0, rx: 0, ry: 0, rz: 0, cx: 0, cy: 0, cz: 0 },
    ];

    this.smokeTimer = 0;
    this.dustTimer = 0;
    this.wheelIndex = 0;
  }

  reset() {
    this.skidCount = 0;
    this.skidGeo.setDrawRange(0, 0);
    this.skidTrails.forEach((t) => { t.active = false; });
    for (const pool of [this.smoke, this.dust]) {
      for (const it of pool.items) {
        it.active = false;
        it.mesh.visible = false;
      }
    }
    this.smokeTimer = 0;
    this.dustTimer = 0;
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
      it.mesh.visible = true;
      return;
    }
  }

  _skidSegment(trail, cx, cy, cz, dx, dz) {
    // Perpendicular in the ground plane.
    const px = -dz * (SKID_WIDTH / 2);
    const pz = dx * (SKID_WIDTH / 2);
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
    if (this.skidCount >= MAX_SKID_SEGMENTS) {
      trail.cx = cx; trail.cy = cy; trail.cz = cz;
      trail.lx = L.x; trail.ly = cy; trail.lz = L.z;
      trail.rx = R.x; trail.ry = cy; trail.rz = R.z;
      return;
    }
    const o = this.skidCount * 18;
    const p = this.skidPositions;
    const quad = [
      trail.lx, trail.ly, trail.lz,
      trail.rx, trail.ry, trail.rz,
      R.x, cy, R.z,
      trail.lx, trail.ly, trail.lz,
      R.x, cy, R.z,
      L.x, cy, L.z,
    ];
    p.set(quad, o);
    this.skidCount++;
    this.skidGeo.setDrawRange(0, this.skidCount * 6);
    this.skidGeo.attributes.position.needsUpdate = true;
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
    const rightX = -Math.cos(car.heading);
    const rightZ = Math.sin(car.heading);
    const onRoad = car.onRoad;

    // --- Skid marks & tire smoke on asphalt --------------------------------
    const skidding = onRoad && car.slip > 2.3 && speed > 5.5;
    if (skidding) {
      for (let w = 0; w < 2; w++) {
        const lx = w === 0 ? 0.87 : -0.87;
        const wp = this._wheelWorld(car, lx, -1.14);
        this._skidSegment(this.skidTrails[w], wp.x, SKID_Y, wp.z, rightX, rightZ);
      }
      this.smokeTimer -= dt;
      if (this.smokeTimer <= 0) {
        this.smokeTimer = 0.045;
        const lx = this.wheelIndex++ % 2 === 0 ? 0.87 : -0.87;
        const wp = this._wheelWorld(car, lx, -1.22);
        const strength = Math.min(1, (car.slip - 2.0) / 5.5);
        this._spawn(
          this.smoke,
          wp.x + (Math.random() - 0.5) * 0.2,
          0.35,
          wp.z + (Math.random() - 0.5) * 0.2,
          -car.vx * 0.08 + (Math.random() - 0.5) * 0.7,
          0.7 + Math.random() * 0.5,
          -car.vz * 0.08 + (Math.random() - 0.5) * 0.7,
          0.45 + 0.3 * strength,
          0.42,
          1.5 + 0.7 * strength,
        );
      }
    } else {
      this.skidTrails[0].active = false;
      this.skidTrails[1].active = false;
      this.smokeTimer = 0;
    }

    // --- Sand plumes off-road ----------------------------------------------
    if (!onRoad && speed > 2.5) {
      this.dustTimer -= dt;
      if (this.dustTimer <= 0) {
        this.dustTimer = 0.035;
        const lx = this.wheelIndex++ % 2 === 0 ? 0.87 : -0.87;
        const wp = this._wheelWorld(car, lx, -1.25);
        const pace = Math.min(1, speed / 14);
        this._spawn(
          this.dust,
          wp.x + (Math.random() - 0.5) * 0.25,
          0.22,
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
