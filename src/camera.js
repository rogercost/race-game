import { clamp, dampAngle } from './track.js';
import { CAR } from './physics.js';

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
    this.menuRadius = cfg.menuRadius ?? clamp(span * 0.95, 120, 270);
    this.menuHeight = cfg.menuHeight ?? this.menuRadius * 0.72;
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
   * Begin a cinematic descent: start high above the scene and ease down into
   * the regular chase pose above the car before the countdown ends.
   */
  startIntro(car, duration = 2.25) {
    this.yaw = car.heading;
    this.trauma = 0;
    const dx = Math.sin(this.yaw);
    const dz = Math.cos(this.yaw);
    // Slight sideways offset keeps the opening wide shot from feeling flat.
    const ox = Math.sin(this.yaw + 0.32);
    const oz = Math.cos(this.yaw + 0.32);
    this.intro = {
      t: 0,
      duration: Math.max(0.2, duration),
      fromPos: { x: car.x - ox * 34, y: 172, z: car.z - oz * 34 },
      fromLook: { x: car.x + dx * 8, y: 0, z: car.z + dz * 8 },
      fromFov: 34,
    };
    this._applyIntroPose(car, 0);
  }

  addShake(amount) {
    this.trauma = clamp(this.trauma + amount, 0, 1);
  }

  _followPose(car) {
    const f = this.follow;
    const speed = car.speed;
    const speedN = clamp(speed / CAR.maxSpeed, 0, 1);
    const height = f.heightBase + f.heightSpeed * speedN;
    const back = f.backBase + f.backSpeed * speedN;
    const ahead = f.aheadBase + f.aheadSpeed * speedN;
    const fov = f.fovBase + f.fovSpeed * speedN;
    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    return {
      pos: { x: car.x - dx * back, y: height, z: car.z - dz * back },
      look: { x: car.x + dx * ahead, y: 0.6, z: car.z + dz * ahead },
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
    const u = clamp(i.t / i.duration, 0, 1);
    // Smoothstep descent: gentle lift-off and a soft landing into the chase cam.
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
    const cam = this.camera;
    cam.up.set(0, 1, 0);
    cam.position.set(car.x - dx * back + sx, height + sy, car.z - dz * back + sz);
    cam.lookAt(car.x + dx * ahead, 0.6, car.z + dz * ahead);
    if (Math.abs(cam.fov - fov) > 0.02) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  }

  updateMenu(dt) {
    const cam = this.camera;
    this.menuTime += dt;
    const aspect = cam.aspect || 1.7;
    const narrow = aspect < 1.05;
    const focus = narrow ? this.menuFocusNarrow : this.menuFocus;
    const tx = focus.x;
    const tz = focus.z;
    const pull = clamp(1.45 / aspect, 1, 1.9);
    const a = this.menuAngle + Math.sin(this.menuTime * 0.05) * 0.2 + this.menuTime * 0.012;
    const radius = this.menuRadius * pull;
    const height = this.menuHeight * pull;
    cam.up.set(0, 1, 0);
    cam.position.set(tx + Math.sin(a) * radius, height, tz + Math.cos(a) * radius);
    cam.lookAt(tx, 0, tz);
    if (Math.abs(cam.fov - 38) > 0.01) {
      cam.fov = 38;
      cam.updateProjectionMatrix();
    }
  }
}
