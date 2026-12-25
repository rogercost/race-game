import { clamp, dampAngle } from './track.js';
import { CAR } from './physics.js';
import { ROAD_Y } from './trackMesh.js';

/**
 * Rotating top-down chase camera.
 * During a run it follows the car's direction of travel (velocity when moving
 * forward, heading otherwise) and looks down the road, so slides read clearly
 * as the car rotating in frame.
 */
export class ChaseCamera {
  constructor(camera, track, def = null) {
    this.camera = camera;
    this.yaw = 0;
    this.trauma = 0;
    this.menuTime = 0;
    this.menuAngle = 2.38;
    this.menuShift = 0;
    this.menuShiftTarget = 0;
    this.intro = null;
    // Pulled back and tilted further ahead than the original prototype so
    // upcoming corners and braking zones stay in view.
    this.follow = {
      heightBase: 36,
      heightSpeed: 5.5,
      backBase: 15,
      backSpeed: 3.5,
      aheadBase: 9.5,
      aheadSpeed: 4.0,
      fovBase: 40,
      fovSpeed: 5.0,
    };
    this.setTrack(track, def);
  }

  setTrack(track, def = null) {
    this.track = track;
    this.def = def;
    const b = track.bounds;
    const span = Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
    const cfg = def?.camera || {};
    this.menuFocus = cfg.menuFocus || { x: b.centerX, z: b.centerZ };
    this.menuFocusNarrow = cfg.menuFocusNarrow || this.menuFocus;
    // Pull the track preview camera farther back so more of the circuit and
    // surrounding scenery stays in view beside the chooser panel.
    const previewPull = 1.35;
    const baseRadius = cfg.menuRadius ?? clamp(span * 0.95, 120, 270);
    const baseHeight = cfg.menuHeight ?? baseRadius * 0.72;
    this.menuRadius = baseRadius * previewPull;
    this.menuHeight = baseHeight * previewPull;
    this.menuTime = 0;
    this.intro = null;
  }

  snap(car) {
    this.yaw = car.heading;
    this.trauma = 0;
    this.intro = null;
    this.updateFollow(0.016, car);
  }

  /**
   * Begin a zoom-in directly from the track chooser's rotating preview view,
   * so the first race flows seamlessly from the model on screen into the
   * regular chase pose above the car before the countdown ends.
   */
  startMenuIntro(car, duration = 2.45) {
    // Recompute the current menu pose so the transition starts from exactly
    // what the player is looking at.
    this.updateMenu(0);
    const cam = this.camera;
    const focus = this.menuLook || { x: this.menuFocus.x, y: 0, z: this.menuFocus.z };
    this.yaw = car.heading;
    this.trauma = 0;
    this.intro = {
      t: 0,
      hold: 0.2,
      duration: Math.max(0.2, duration),
      fromPos: { x: cam.position.x, y: cam.position.y, z: cam.position.z },
      fromLook: { x: focus.x, y: focus.y ?? 0, z: focus.z },
      fromFov: cam.fov,
    };
    this._applyIntroPose(car, 0);
  }

  /**
   * Begin a restarted run with an establishing shot framing the entire map
   * (all track bounds plus a margin), then ease down into the chase pose.
   */
  startMapIntro(car, duration = 2.45) {
    this.yaw = car.heading;
    this.trauma = 0;
    const pose = this._wholeMapPose();
    this.intro = {
      t: 0,
      // Hold the full-map overview briefly, then zoom down into the chase cam.
      hold: 0.55,
      duration: Math.max(0.2, duration),
      fromPos: pose.pos,
      fromLook: pose.look,
      fromFov: pose.fov,
      distance: pose.distance,
    };
    this._applyIntroPose(car, 0);
  }

  /** Camera pose that fits the entire circuit bounds inside the viewport. */
  _wholeMapPose() {
    const b = this.track.bounds;
    const pad = 22;
    const spanX = (b.maxX - b.minX) + pad * 2;
    const spanZ = (b.maxZ - b.minZ) + pad * 2;
    const aspect = this.camera.aspect || 1.7;
    const fov = aspect < 0.85 ? 55 : 38;
    const tanV = Math.tan((fov * Math.PI) / 360);
    const tanH = tanV * aspect;
    // Tilted top-down view so scenery still reads with some depth.
    const elev = (68 * Math.PI) / 180;
    const c = Math.cos(elev);
    const s = Math.sin(elev);
    const longX = spanX >= spanZ;
    // Map the circuit's longer dimension onto the screen's longer dimension.
    const offsetX = (aspect < 1) === longX;
    const dir = offsetX ? { x: c, y: s, z: 0 } : { x: 0, y: s, z: c };
    // Camera basis for a look-at camera with world up.
    const fwd = { x: -dir.x, y: -dir.y, z: -dir.z };
    let rx = -fwd.z, ry = 0, rz = fwd.x; // cross(fwd, up=(0,1,0))
    const rl = Math.hypot(rx, ry, rz) || 1;
    rx /= rl; ry /= rl; rz /= rl;
    const ux = ry * fwd.z - rz * fwd.y;
    const uy = rz * fwd.x - rx * fwd.z;
    const uz = rx * fwd.y - ry * fwd.x;
    const margin = 0.86;
    const halfX = spanX / 2;
    const halfZ = spanZ / 2;
    let dist = 0;
    for (const px of [-halfX, 0, halfX]) {
      for (const pz of [-halfZ, 0, halfZ]) {
        const pd = px * dir.x + pz * dir.z;
        const pr = Math.abs(px * rx + pz * rz);
        const pu = Math.abs(px * ux + pz * uz);
        dist = Math.max(dist, pd + pr / (margin * tanH), pd + pu / (margin * tanV));
      }
    }
    const centerY = 0;
    return {
      pos: {
        x: b.centerX + dir.x * dist,
        y: centerY + dir.y * dist,
        z: b.centerZ + dir.z * dist,
      },
      look: { x: b.centerX, y: centerY, z: b.centerZ },
      fov,
      distance: dist,
    };
  }

  addShake(amount) {
    this.trauma = clamp(this.trauma + amount, 0, 1);
  }

  _followPose(car) {
    const f = this.follow;
    const gy = car.y ?? 0;
    const speed = car.speed;
    const speedN = clamp(speed / CAR.maxSpeed, 0, 1);
    const height = gy + f.heightBase + f.heightSpeed * speedN;
    const back = f.backBase + f.backSpeed * speedN;
    const ahead = f.aheadBase + f.aheadSpeed * speedN;
    const fov = f.fovBase + f.fovSpeed * speedN;
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    return {
      pos: { x: car.x - dx * back, y: height, z: car.z - dz * back },
      look: { x: car.x + dx * ahead, y: gy + 0.6, z: car.z + dz * ahead },
      fov,
    };
  }

  _applyIntroPose(car, eased) {
    const cam = this.camera;
    const i = this.intro;
    const pose = this._followPose(car);
    const e = eased;
    cam.up.set(0, 1, 0);
    cam.position.set(
      i.fromPos.x + (pose.pos.x - i.fromPos.x) * e,
      i.fromPos.y + (pose.pos.y - i.fromPos.y) * e,
      i.fromPos.z + (pose.pos.z - i.fromPos.z) * e,
    );
    cam.lookAt(
      i.fromLook.x + (pose.look.x - i.fromLook.x) * e,
      i.fromLook.y + (pose.look.y - i.fromLook.y) * e,
      i.fromLook.z + (pose.look.z - i.fromLook.z) * e,
    );
    const fov = i.fromFov + (pose.fov - i.fromFov) * e;
    if (Math.abs(cam.fov - fov) > 0.02) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  }

  updateIntro(dt, car) {
    if (!this.intro) {
      this.updateFollow(dt, car);
      return;
    }
    const i = this.intro;
    i.t += dt;
    const hold = i.hold ?? 0;
    const u = clamp((i.t - hold) / Math.max(0.05, i.duration - hold), 0, 1);
    // Smoothstep zoom: hold wide, then ease into the chase pose.
    const e = u * u * (3 - 2 * u);
    this._applyIntroPose(car, e);
    if (u >= 1) {
      this.intro = null;
      this.updateFollow(0.016, car);
    }
  }

  updateFollow(dt, car) {
    const f = this.follow;
    const speed = car.speed;
    const speedN = clamp(speed / CAR.maxSpeed, 0, 1);
    let targetYaw;
    if (speed > 3.2 && car.vLong > 1.2) {
      targetYaw = Math.atan2(car.vx, car.vz);
    } else {
      targetYaw = car.heading;
    }
    if (!Number.isFinite(targetYaw)) targetYaw = car.heading;
    this.yaw = dampAngle(this.yaw, targetYaw, 4.3, Math.max(dt, 0.0001));

    const height = f.heightBase + f.heightSpeed * speedN;
    const back = f.backBase + f.backSpeed * speedN;
    const ahead = f.aheadBase + f.aheadSpeed * speedN;
    const fov = f.fovBase + f.fovSpeed * speedN;

    // Light shake on barrier hits.
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const shake = this.trauma * this.trauma;
    const sx = (Math.random() - 0.5) * shake * 0.9;
    const sz = (Math.random() - 0.5) * shake * 0.9;
    const sy = (Math.random() - 0.5) * shake * 0.5;

    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    const gy = car.y ?? 0;
    const cam = this.camera;
    cam.up.set(0, 1, 0);
    cam.position.set(car.x - dx * back + sx, gy + height + sy, car.z - dz * back + sz);
    cam.lookAt(car.x + dx * ahead, gy + 0.6, car.z + dz * ahead);
    if (Math.abs(cam.fov - fov) > 0.02) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  }

  /** Close-up showroom orbit around the player's car in the garage. */
  enterGarage() {
    this.garageTime = 0;
    this.garageAngle = 0.6;
    this.garageElev = 0.21;
    this.garageDragged = false;
  }

  /** Drag-to-orbit: horizontal drag spins around the car, vertical changes height. */
  orbitGarage(dx, dy) {
    if (this.garageAngle === undefined) this.enterGarage();
    this.garageDragged = true;
    this.garageAngle += dx * 0.008;
    this.garageElev = clamp((this.garageElev ?? 0.21) - dy * 0.0045, 0.06, 1.28);
  }

  updateGarage(dt, car) {
    const cam = this.camera;
    if (this.garageAngle === undefined) this.enterGarage();
    this.garageTime = (this.garageTime || 0) + dt;
    // Gentle idle sway/turntable until the viewer grabs the car to orbit it.
    if (!this.garageDragged) {
      this.garageAngle = 0.6 + Math.sin(this.garageTime * 0.22) * 0.14 + this.garageTime * 0.04;
    }
    const aspect = cam.aspect || 1.7;
    const narrow = aspect < 1.0;
    const wide = clamp((aspect - 1.0) / 0.55, 0, 1);
    const heading = car.heading || 0;
    const ang = heading + this.garageAngle;
    const el = clamp(this.garageElev ?? 0.21, 0.06, 1.28);
    const radius = narrow ? 15.4 : 9.4 + (1 - wide) * 1.4;
    const cosEl = Math.cos(el);
    const sinEl = Math.sin(el);
    const centerY = (car.y ?? 0) + ROAD_Y + 0.6;
    const cx = car.x;
    const cz = car.z;
    cam.up.set(0, 1, 0);
    cam.position.set(
      cx + Math.sin(ang) * cosEl * radius,
      centerY + sinEl * radius,
      cz + Math.cos(ang) * cosEl * radius,
    );
    // Camera-space basis at the orbit centre, so the car can be framed in the
    // open area left of the panel (or the top strip on portrait screens).
    const rx = Math.cos(ang);
    const rz = -Math.sin(ang);
    const ux = -Math.sin(ang) * sinEl;
    const uy = cosEl;
    const uz = -Math.cos(ang) * sinEl;
    const shiftRight = narrow ? 0 : 1.0 + (1 - wide) * 0.3;
    const shiftDown = narrow ? 3.35 : 0;
    cam.lookAt(
      cx + rx * shiftRight - ux * shiftDown,
      centerY - uy * shiftDown,
      cz + rz * shiftRight - uz * shiftDown,
    );
    const fov = narrow ? 40 : 36;
    if (Math.abs(cam.fov - fov) > 0.02) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  }

  /** Slide the menu preview left (1) for the track chooser, or back to center (0) for home. */
  setMenuShift(target) {
    this.menuShiftTarget = clamp(target, 0, 1);
  }

  updateMenu(dt) {
    const cam = this.camera;
    this.menuTime += dt;
    if (dt > 0) {
      const target = this.menuShiftTarget ?? 0;
      this.menuShift += (target - this.menuShift) * (1 - Math.exp(-6 * dt));
      if (Math.abs(target - this.menuShift) < 0.001) this.menuShift = target;
    }
    const aspect = cam.aspect || 1.7;
    const narrow = aspect < 1.05;
    const focus = narrow ? this.menuFocusNarrow : this.menuFocus;
    const tx = focus.x;
    const tz = focus.z;
    // On phone portrait the chooser is a bottom sheet, so frame the rotating map
    // in the open strip above it instead of behind the panel.
    const stacked = narrow && typeof window !== 'undefined' && window.innerWidth <= 760;
    const mobileShift = stacked ? this.menuShift : 0;
    const pull = clamp(1.45 / aspect, 1, 1.9) * (1 + 0.26 * mobileShift);
    const a = this.menuAngle + Math.sin(this.menuTime * 0.05) * 0.2 + this.menuTime * 0.012;
    const radius = this.menuRadius * pull;
    const height = this.menuHeight * pull;
    // On wide screens the chooser panel covers the right side, so aim slightly
    // right of the focus point to shift the preview model left into the open area.
    const dist = Math.hypot(radius, height);
    const tanH = Math.tan((38 * Math.PI) / 360) * aspect;
    const shift = narrow ? 0 : 0.12 * this.menuShift * dist * tanH;
    let lookX = tx + Math.cos(a) * shift;
    let lookY = 0;
    let lookZ = tz - Math.sin(a) * shift;
    if (mobileShift > 0.001) {
      const vx = lookX - (tx + Math.sin(a) * radius);
      const vy = lookY - height;
      const vz = lookZ - (tz + Math.cos(a) * radius);
      const vLen = Math.hypot(vx, vy, vz) || 1;
      const fx = vx / vLen;
      const fy = vy / vLen;
      const fz = vz / vLen;
      const rLen = Math.hypot(fx, fz) || 1;
      const rx = -fz / rLen;
      const rz = fx / rLen;
      const ux = -rz * fy;
      const uy = rz * fx - rx * fz;
      const uz = rx * fy;
      const visibleH = 2 * vLen * Math.tan((38 * Math.PI) / 360);
      const slide = visibleH * 0.29 * mobileShift;
      lookX -= ux * slide;
      lookY -= uy * slide;
      lookZ -= uz * slide;
    }
    this.menuLook = { x: lookX, y: lookY, z: lookZ };
    cam.up.set(0, 1, 0);
    cam.position.set(tx + Math.sin(a) * radius, height, tz + Math.cos(a) * radius);
    cam.lookAt(lookX, lookY, lookZ);
    if (Math.abs(cam.fov - 38) > 0.01) {
      cam.fov = 38;
      cam.updateProjectionMatrix();
    }
  }
}
