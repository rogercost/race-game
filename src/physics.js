// Car physics powered by the Rapier 3D engine (WASM) and its ray-cast vehicle
// controller. The roadster is a dynamic rigid body on four ray-cast suspension
// wheels: weight transfer, body roll and dive, tyre grip limits, braking and
// collisions with the physical barrier walls all come from the simulation.
//
// On top of the base vehicle:
//  - keyboard steering is progressive (holding a direction ramps the applied lock
//    to full over ~0.5 s; releasing straightens the wheels immediately);
//  - a slip-angle drift controller lets sustained steering break the rear loose and
//    hold a steady, catchable drift without braking, and helps the car snap straight
//    when the key is released or counter-steered.
//
// Coordinate convention matches the rendered model: local +Z is forward, +Y is
// up. A heading rotation about Y of `heading` points the car along
// (sin(heading), 0, cos(heading)); the driver's right is (-cos(heading), 0, sin(heading)).

import RAPIER from '@dimforge/rapier3d-compat';
import { ROAD_HALF_WIDTH, WALL_OFFSET, WALL_THICKNESS } from './trackData.js';
import { clamp, smoothstep } from './track.js';

export const TIMESTEP = 1 / 120;

export const CAR = Object.freeze({
  mass: 820,
  // ---- Engine & brakes (Rapier ray-cast vehicle units) --------------------
  maxSpeed: 38, // m/s (~137 km/h)
  engineForce: 18000, // N, total drive force at low speed (all-wheel drive; strong EV-like launch)
  engineCurvePower: 4.0, // force stays near peak through the low/mid range, then tapers hard near top speed
  reverseForce: 4500,
  reverseMaxSpeed: 9,
  driveFrontShare: 0.5, // 0 = rear-wheel drive, 0.5 = even all-wheel drive (keeps all 4 wheels planted under power)
  brakeForce: 28.0, // per-wheel Rapier brake setting before bias
  brakeBias: [0.86, 0.86, 0.74, 0.74], // FL, FR, RL, RR
  linearDamping: 0.02,
  angularDamping: 0.45,
  coastDecel: 1.15, // engine braking / rolling resistance when coasting (m/s^2)
  // ---- Steering ------------------------------------------------------------
  // Speed-sensitive steering lock: full lock targets a turn radius of
  // v^2 / steerRadiusGrip (clamped). Combined with the progressive keyboard ramp
  // and drift controller this lets sustained steering rotate the car tightly.
  steerRadiusLow: 4.6, // tightest turning radius at walking pace (m)
  steerRadiusGrip: 60.0, // lateral acceleration target at full lock (m/s^2); half lock peaks ~2.7 g
  steerRadiusHigh: 60.0, // cap on full-lock turn radius at top speed (m)
  steerRampTime: 0.5, // seconds of sustained steering to reach full lock
  steerRampPower: 0.75, // <1 ramps in faster early, 1 = linear
  // ---- Chassis, wheels & suspension ---------------------------------------
  colliderHalf: [0.84, 0.3, 1.7], // cuboid half extents (x, y, z)
  comOffset: 0.2, // collider center height above body origin (m)
  comOffsetZ: 0.15, // collider center fore/aft shift from body origin (m, + = forward)
  trackHalf: 0.82, // half track width between wheel hard-points (m)
  wheelBaseHalf: 1.12, // half wheelbase (m)
  connY: -0.06, // wheel hard-point height in chassis space (m)
  wheelRadius: 0.37,
  suspensionRest: 0.28,
  maxSuspensionTravel: 0.2,
  suspensionStiffness: 22,
  suspensionCompression: 2.0,
  suspensionRelaxation: 4.0, // firm rebound damping keeps wheels planted under hard braking
  maxSuspensionForce: 12000,
  // Per-axle tyre grip: doubled lateral capability (steady half-lock cornering pulls ~2.65 g,
  // peaks near 2.8 g). The front still bites harder than the loose rear for drift-friendly balance.
  frontFrictionSlip: 3.0,
  rearFrictionSlip: 2.3,
  frontSideFriction: 1.0,
  rearSideFriction: 1.0,
  // ---- Surfaces ------------------------------------------------------------
  offRoadGrip: 0.62, // tyre friction multiplier in sand
  offRoadSide: 0.72, // side-friction stiffness multiplier in sand
  offRoadEngine: 0.55, // drive force multiplier in sand
  offRoadMaxSpeed: 11.5, // sand caps you at roughly this speed (m/s)
  offRoadDrag: 6.5, // extra deceleration above the sand speed cap (m/s^2)
  // ---- Barriers ------------------------------------------------------------
  wallHeight: 1.1, // physical wall height (visual wall is 0.85 m)
  wallFriction: 0.3,
  wallRestitution: 0.12,
  wallHitThreshold: 0.85, // horizontal velocity jump (m/s) that counts as an impact
  // ---- Drift controller & stability assist ----------------------------------
  // Layered on the ray-cast tyres (which have no caster self-alignment):
  //  - held steering into a slide: a yaw controller tracks a target slide angle, so
  //    sustained steering can drift steadily instead of spinning out;
  //  - steering released / counter-steering: yaw is pulled strongly toward the
  //    direction of travel so the car straightens immediately.
  assistMinSpeed: 4.0, // m/s; below this no yaw assist
  assistMinForward: 1.5, // m/s forward speed needed for assist
  driftSlipTarget: 0.35, // rad (~20 deg) target slide angle at full steering lock & speed (slidy drift)
  driftOnsetSpeed: 8.0, // m/s: below this the car simply grips and turns tightly
  driftFullSpeed: 18.0, // m/s: at/above this the full drift target is available
  driftSteerExp: 2.4, // >1 keeps taps/half-lock tidy while full lock gets the bigger slide angle
  driftYawGain: 40.0, // proportional yaw acceleration per rad of slip error (rad/s^2/rad)
  driftYawDamp: 10.0, // derivative damping per rad/s of slip-rate (rad/s^2/(rad/s))
  driftMaxError: 0.6, // rad clamp on slip error fed to the drift controller
  driftMaxBetaDot: 6.0, // rad/s clamp on estimated slip-rate
  assistAlignGain: 3.0, // desired yaw rate per rad of slip angle when aligning (1/s)
  assistMaxYaw: 2.8, // clamp on desired aligning yaw rate (rad/s)
  assistReleaseRate: 18.0, // yaw alignment rate when steering is released (1/s)
  assistCounterRate: 18.0, // yaw alignment rate when counter-steering (1/s)
  assistCounterMinSlip: 0.08, // rad (~4.6 deg): only treat opposing steer as counter-steer above this slip
  // ---- Feel read-outs ------------------------------------------------------
  slideStart: 1.5, // slip speed (m/s) where slideMix begins
  slideFull: 6.0,
  slideMin: 1.9, // lateral slip (m/s) needed to count as sliding for smoke/audio
});

let physicsReady = false;

/** Initialise the Rapier WASM module. Must be awaited once before creating a CarPhysics. */
export async function initPhysics() {
  if (physicsReady) return;
  await RAPIER.init();
  physicsReady = true;
}

function quatFromHeading(heading) {
  const half = heading / 2;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

/** Rotate a local vector by a quaternion (x, y, z, w). */
function rotateVec(q, vx, vy, vz) {
  const { x: qx, y: qy, z: qz, w: qw } = q;
  const tx = 2 * (qy * vz - qz * vy);
  const ty = 2 * (qz * vx - qx * vz);
  const tz = 2 * (qx * vy - qy * vx);
  return {
    x: vx + qw * tx + (qy * tz - qz * ty),
    y: vy + qw * ty + (qz * tx - qx * tz),
    z: vz + qw * tz + (qx * ty - qy * tx),
  };
}

const DEFAULTS = Object.freeze({
  /** Open test pad: no barrier colliders and the surface always counts as asphalt. */
  open: false,
});

export class CarPhysics {
  constructor(track, options = {}) {
    if (!physicsReady) {
      throw new Error('initPhysics() must be awaited before creating CarPhysics');
    }
    this.track = track;
    this.options = { ...DEFAULTS, ...options };
    // Start from CAR and allow test/tuning overrides via options.tuning.
    this.cfg = { ...CAR, ...(options.tuning || {}) };
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = TIMESTEP;

    // Steering state: effective input magnitude ramps up while a direction is held
    // (finer taps at first, full lock after ~0.5 s) and resets instantly on release.
    this.steer = 0;
    this.steerDir = 0;
    this.steerHold = 0;
    this.prevBeta = 0;
    this.prevBetaValid = false;
    this._surfaceOffRoad = false;
    this.car = {
      x: 0, y: 0, z: 0, heading: 0,
      vx: 0, vy: 0, vz: 0, vLong: 0, vLat: 0, speed: 0,
      slip: 0, slipAngle: 0, slideMix: 0, sliding: false,
      onRoad: true, lateral: 0, s: 0, lastS: 0, progress: 0, trackIndex: 0,
      steer: 0, steerVisual: 0, throttle: 0, brake: 0, braking: false, reversing: false,
      wallHit: 0, wallSide: 0,
      qx: 0, qy: 0, qz: 0, qw: 1,
      susp: [this.cfg.suspensionRest, this.cfg.suspensionRest, this.cfg.suspensionRest, this.cfg.suspensionRest],
      avgSusp: this.cfg.suspensionRest,
      wheelSteer: [0, 0, 0, 0],
      wheelSpin: [0, 0, 0, 0],
      contacts: [true, true, true, true],
      wheelCount: 4,
    };

    this._createGround();
    if (!this.options.open) this._createBarriers();
    this._createCar();
    this._settleAtRest();
    this.resetToStart();
  }

  // -------------------------------------------------------------------------
  // World construction
  // -------------------------------------------------------------------------

  _createGround() {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this.groundCollider = this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(700, 0.5, 700).setTranslation(0, -0.5, 0).setFriction(1.0),
      body,
    );
    this.groundHandle = this.groundCollider.handle;
  }

  _createBarriers() {
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const count = this.track.count;
    const chunk = 4;
    const halfT = WALL_THICKNESS / 2 + 0.05;
    const halfH = this.cfg.wallHeight / 2;
    for (const side of [-1, 1]) {
      const lat = side * (WALL_OFFSET + WALL_THICKNESS / 2);
      for (let i = 0; i < count; i += chunk) {
        const len = Math.min(chunk, count - i) * this.track.ds;
        const sMid = (i * this.track.ds + len / 2) % this.track.length;
        const pose = this.track.poseAt(sMid, lat);
        const desc = RAPIER.ColliderDesc.cuboid(halfT, halfH, len / 2 + 0.22)
          .setTranslation(pose.x, halfH, pose.z)
          .setRotation(quatFromHeading(pose.heading))
          .setFriction(this.cfg.wallFriction)
          .setRestitution(this.cfg.wallRestitution);
        this.world.createCollider(desc, body);
      }
    }
  }

  _createCar() {
    const b = this.chassis = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(0, 0.8, 0)
        .setCanSleep(false)
        .setCcdEnabled(true)
        .setLinearDamping(this.cfg.linearDamping)
        .setAngularDamping(this.cfg.angularDamping),
    );
    this.collider = this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(...this.cfg.colliderHalf)
        .setTranslation(0, this.cfg.comOffset, this.cfg.comOffsetZ || 0)
        .setMass(this.cfg.mass)
        .setFriction(0.35)
        .setRestitution(0.08),
      b,
    );
    const vehicle = this.vehicle = this.world.createVehicleController(b);
    vehicle.setIndexForwardAxis = 2; // +Z is forward, +Y is up (default)
    this.wheelDefs = [
      { name: 'fl', x: this.cfg.trackHalf, z: this.cfg.wheelBaseHalf, front: true },
      { name: 'fr', x: -this.cfg.trackHalf, z: this.cfg.wheelBaseHalf, front: true },
      { name: 'rl', x: this.cfg.trackHalf, z: -this.cfg.wheelBaseHalf, front: false },
      { name: 'rr', x: -this.cfg.trackHalf, z: -this.cfg.wheelBaseHalf, front: false },
    ];
    for (const w of this.wheelDefs) {
      vehicle.addWheel(
        { x: w.x, y: this.cfg.connY, z: w.z },
        { x: 0, y: -1, z: 0 },
        { x: 1, y: 0, z: 0 },
        this.cfg.suspensionRest,
        this.cfg.wheelRadius,
      );
      const i = vehicle.numWheels() - 1;
      vehicle.setWheelSuspensionStiffness(i, this.cfg.suspensionStiffness);
      vehicle.setWheelSuspensionCompression(i, this.cfg.suspensionCompression);
      vehicle.setWheelSuspensionRelaxation(i, this.cfg.suspensionRelaxation);
      vehicle.setWheelMaxSuspensionTravel(i, this.cfg.maxSuspensionTravel);
      vehicle.setWheelMaxSuspensionForce(i, this.cfg.maxSuspensionForce);
      vehicle.setWheelFrictionSlip(i, i < 2 ? this.cfg.frontFrictionSlip : this.cfg.rearFrictionSlip);
      vehicle.setWheelSideFrictionStiffness(i, i < 2 ? this.cfg.frontSideFriction : this.cfg.rearSideFriction);
    }
  }

  _setWheelInputs(wheelSteer, engineTotal, brakeValue, braking) {
    const v = this.vehicle;
    for (let i = 0; i < 4; i++) {
      const front = i < 2;
      v.setWheelSteering(i, front ? wheelSteer : 0);
      // Split drive force front/rear according to driveFrontShare (within an axle 50/50).
      const share = front ? this.cfg.driveFrontShare : 1 - this.cfg.driveFrontShare;
      v.setWheelEngineForce(i, engineTotal * share * 0.5);
      v.setWheelBrake(i, braking ? brakeValue * this.cfg.brakeBias[i] : 0);
    }
  }

  _applySurfaceGrip(offRoad) {
    this._surfaceOffRoad = offRoad;
    const v = this.vehicle;
    const gripMul = offRoad ? this.cfg.offRoadGrip : 1;
    const sideMul = offRoad ? this.cfg.offRoadSide : 1;
    const frontSlip = this.cfg.frontFrictionSlip * gripMul;
    const rearSlip = this.cfg.rearFrictionSlip * gripMul;
    const frontSide = this.cfg.frontSideFriction * sideMul;
    const rearSide = this.cfg.rearSideFriction * sideMul;
    for (let i = 0; i < 4; i++) {
      v.setWheelFrictionSlip(i, i < 2 ? frontSlip : rearSlip);
      v.setWheelSideFrictionStiffness(i, i < 2 ? frontSide : rearSide);
    }
  }

  /** Let the suspension settle once so we know the static ride height. */
  _settleAtRest() {
    this._setWheelInputs(0, 0, 40, true); // brakes on, steering centred
    for (let i = 0; i < 150; i++) {
      this.vehicle.updateVehicle(TIMESTEP);
      this.world.step();
    }
    this.restY = this.chassis.translation().y;
    let s = 0;
    for (let i = 0; i < 4; i++) s += this.vehicle.wheelSuspensionLength(i) ?? this.cfg.suspensionRest;
    this.restSusp = s / 4;
    this.chassis.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.chassis.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  // -------------------------------------------------------------------------
  // Run lifecycle
  // -------------------------------------------------------------------------

  _placeAtPose(pose, s, progress) {
    const q = quatFromHeading(pose.heading);
    const c = this.chassis;
    c.setTranslation({ x: pose.x, y: this.restY, z: pose.z }, true);
    c.setRotation(q, true);
    c.setLinvel({ x: 0, y: 0, z: 0 }, true);
    c.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.steer = 0;
    this.steerDir = 0;
    this.steerHold = 0;
    this.prevBeta = 0;
    this.prevBetaValid = false;
    this._setWheelInputs(0, 0, 0, false);
    this._applySurfaceGrip(false);

    const car = this.car;
    const L = this.track.length;
    const nearest = this.track.nearest(pose.x, pose.z);
    car.x = pose.x;
    car.y = this.restY;
    car.z = pose.z;
    car.vx = 0; car.vy = 0; car.vz = 0; car.vLong = 0; car.vLat = 0; car.speed = 0;
    car.heading = pose.heading;
    car.qx = q.x; car.qy = q.y; car.qz = q.z; car.qw = q.w;
    car.slip = 0; car.slipAngle = 0; car.slideMix = 0; car.sliding = false;
    car.onRoad = true; car.lateral = 0;
    car.s = ((s % L) + L) % L;
    car.lastS = car.s;
    car.progress = progress;
    car.trackIndex = nearest.index;
    car.steer = 0; car.steerVisual = 0; car.throttle = 0; car.brake = 0;
    car.braking = false; car.reversing = false; car.wallHit = 0; car.wallSide = 0;
    car.susp = [this.restSusp, this.restSusp, this.restSusp, this.restSusp];
    car.avgSusp = this.restSusp;
    car.wheelSteer = [0, 0, 0, 0];
    car.wheelSpin = [0, 0, 0, 0];
    car.contacts = [true, true, true, true];
    car.wheelCount = 4;
  }

  /** Put the roadster on the start line facing down the main straight. */
  resetToStart() {
    const pose = this.track.poseAt(0, 0);
    this._placeAtPose(pose, 0, 0);
    return this.car;
  }

  /** Put the roadster back on the centerline at its current arc position (keeps lap progress). */
  resetToTrack() {
    const L = this.track.length;
    const s = ((this.car.s % L) + L) % L;
    const pose = this.track.poseAt(s, 0);
    this._placeAtPose(pose, s, this.car.progress);
    return this.car;
  }

  /** Freeze motion in place (used while counting down or when parked). */
  hold() {
    const c = this.chassis;
    c.setLinvel({ x: 0, y: 0, z: 0 }, true);
    c.setAngvel({ x: 0, y: 0, z: 0 }, true);
    const car = this.car;
    car.vx = 0; car.vy = 0; car.vz = 0; car.vLong = 0; car.vLat = 0; car.speed = 0;
    car.slip = 0; car.slipAngle = 0; car.slideMix = 0; car.sliding = false;
    car.wallHit = 0; car.throttle = 0; car.braking = false; car.reversing = false;
    return car;
  }

  // -------------------------------------------------------------------------
  // Simulation step
  // -------------------------------------------------------------------------

  /** Advance the simulation by one fixed step (TIMESTEP). Returns the impact speed if a barrier was hit. */
  step(dt, input) {
    const car = this.car;
    const vehicle = this.vehicle;
    const body = this.chassis;
    car.wallHit = 0;
    car.wallSide = 0;

    const targetSteer = clamp(input?.steer ?? 0, -1, 1);
    const throttle = clamp(input?.throttle ?? 0, 0, 1);
    const brake = clamp(input?.brake ?? 0, 0, 1);

    // Progressive keyboard steering: holding a direction ramps the applied lock from
    // gentle to full over ~steerRampTime (so taps give fine adjustments and a sustained
    // hold unlocks harder turns); releasing the key straightens immediately.
    const steerDir = targetSteer > 0 ? 1 : targetSteer < 0 ? -1 : 0;
    if (steerDir === 0) {
      this.steerDir = 0;
      this.steerHold = 0;
      this.steer = 0;
    } else {
      if (steerDir !== this.steerDir) {
        this.steerDir = steerDir;
        this.steerHold = 0;
      }
      this.steerHold = Math.min(this.cfg.steerRampTime, this.steerHold + dt);
      const ramp = this.cfg.steerRampTime > 0
        ? Math.pow(clamp(this.steerHold / this.cfg.steerRampTime, 0, 1), this.cfg.steerRampPower)
        : 1;
      this.steer = steerDir * Math.abs(targetSteer) * ramp;
    }

    // Speed-sensitive steering lock (see this.cfg.steerRadiusGrip).
    const wheelBase = this.cfg.wheelBaseHalf * 2;
    const speedSq = car.vLong * car.vLong;
    const lockRadius = Math.max(this.cfg.steerRadiusLow, Math.min(this.cfg.steerRadiusHigh, speedSq / this.cfg.steerRadiusGrip));
    const lockAngle = Math.atan(wheelBase / lockRadius);
    const steerAngle = this.steer * lockAngle;
    // Positive input = steer right = negative wheel angle around +Y.
    const wheelSteer = -steerAngle;

    // Longitudinal controls.
    const onRoad = car.onRoad;
    const surfaceFactor = onRoad ? 1 : this.cfg.offRoadEngine;
    let engineTotal = 0;
    let brakeValue = 0;
    let braking = false;
    if (brake > 0.01 && car.vLong > 0.35) {
      braking = true;
      brakeValue = brake * this.cfg.brakeForce;
    } else if (throttle > 0.01) {
      const power = clamp(1 - Math.pow(Math.max(car.vLong, 0) / this.cfg.maxSpeed, this.cfg.engineCurvePower), 0, 1);
      engineTotal = -this.cfg.engineForce * throttle * power * surfaceFactor;
    } else if (brake > 0.01) {
      // Stopped or already reversing: brake pedal becomes reverse throttle.
      const power = clamp(1 - Math.pow(Math.max(-car.vLong, 0) / this.cfg.reverseMaxSpeed, 2), 0, 1);
      engineTotal = this.cfg.reverseForce * brake * power * surfaceFactor;
    }
    this._setWheelInputs(wheelSteer, engineTotal, brakeValue, braking);

    // 1) Ray-cast suspension + tyre impulses (against the ground only).
    vehicle.updateVehicle(dt, undefined, undefined, (col) => col.handle === this.groundHandle);

    // 1b) Yaw stability assist: makes the loose rear end catchable on a keyboard.
    this._applyYawAssist(dt, steerDir);

    // 2) Coasting resistance (engine braking / rolling drag) and deep sand drag.
    const coasting = throttle <= 0.01 && brake <= 0.01;
    {
      const v = body.linvel();
      let sp = Math.hypot(v.x, v.z);
      if (sp > 0.05) {
        let targetSpeed = sp;
        if (coasting && sp > 0.3) targetSpeed = Math.max(0, targetSpeed - this.cfg.coastDecel * dt);
        if (!car.onRoad && !this.options.open && sp > this.cfg.offRoadMaxSpeed) {
          targetSpeed = Math.max(this.cfg.offRoadMaxSpeed, targetSpeed - this.cfg.offRoadDrag * dt);
        }
        if (targetSpeed < sp) {
          const k = (sp - targetSpeed) / sp;
          body.applyImpulse({ x: -v.x * this.cfg.mass * k, y: 0, z: -v.z * this.cfg.mass * k }, true);
        }
      }
    }

    // 3) Rigid-body step (gravity, walls, ground contacts) and impact detection.
    const before = body.linvel();
    this.world.step();
    const after = body.linvel();
    const dvx = after.x - before.x;
    const dvz = after.z - before.z;
    const horizontalDv = Math.hypot(dvx, dvz);
    if (horizontalDv > this.cfg.wallHitThreshold) {
      car.wallHit = horizontalDv;
    }

    // 4) Derive render/gameplay state from the simulated chassis.
    this._readDerived(wheelSteer, braking, throttle, brake);
    return car.wallHit;
  }

  /**
   * Drift controller + self-aligning yaw assist layered on the ray-cast vehicle.
   * Rapier's tyres do not model caster self-alignment, so without help a loose car
   * either plows or spins. While the driver steers into a slide, a yaw controller
   * tracks a target slip angle; when steering is released (or counter-steered) yaw
   * is pulled toward the direction of travel so the car straightens right away.
   */
  _applyYawAssist(dt, steerDir) {
    const cfg = this.cfg;
    const body = this.chassis;
    const car = this.car;
    if (car.wheelCount < 2) return;
    const q = body.rotation();
    const v = body.linvel();
    // Forward direction projected on the ground plane from the chassis orientation.
    let fx = 2 * (q.x * q.z + q.w * q.y);
    let fz = 1 - 2 * (q.x * q.x + q.y * q.y);
    const fl = Math.hypot(fx, fz) || 1;
    fx /= fl;
    fz /= fl;
    const speed = Math.hypot(v.x, v.z);
    if (speed < cfg.assistMinSpeed) return;
    const vLong = v.x * fx + v.z * fz;
    if (vLong < cfg.assistMinForward) return;
    const heading = Math.atan2(fx, fz);
    const velDir = Math.atan2(v.x, v.z);
    const beta = Math.atan2(Math.sin(velDir - heading), Math.cos(velDir - heading));
    const absBeta = Math.abs(beta);
    const w = body.angvel();
    const betaDot = this.prevBetaValid
      ? clamp((beta - this.prevBeta) / dt, -cfg.driftMaxBetaDot, cfg.driftMaxBetaDot)
      : 0;
    this.prevBeta = beta;
    this.prevBetaValid = true;

    if (steerDir === 0) {
      // Steering released: strongly settle yaw and line the nose up with travel.
      this._alignYaw(body, beta, cfg.assistReleaseRate, dt);
      return;
    }
    if (Math.sign(beta) !== steerDir && absBeta >= cfg.assistCounterMinSlip) {
      // Opposing steer while the car is already sliding the other way: catch the slide.
      this._alignYaw(body, beta, cfg.assistCounterRate, dt);
      return;
    }
    // Steering into the corner: a slip-angle controller sets up and holds a steady drift.
    // The target slide angle grows with sustained steering (progressive ramp) and speed,
    // so quick taps / low-speed corners stay tidy while a held key lets the rear step out.
    const speedFactor = smoothstep(cfg.driftOnsetSpeed, cfg.driftFullSpeed, speed);
    const steerFactor = Math.pow(Math.min(1, Math.abs(this.steer)), cfg.driftSteerExp);
    const target = steerDir * cfg.driftSlipTarget * speedFactor * steerFactor;
    const err = clamp(beta - target, -cfg.driftMaxError, cfg.driftMaxError);
    const correction = cfg.driftYawGain * err + cfg.driftYawDamp * betaDot;
    body.setAngvel({ x: w.x, y: w.y + correction * dt, z: w.z }, true);
  }

  _alignYaw(body, beta, rate, dt) {
    const cfg = this.cfg;
    const w = body.angvel();
    const desiredYaw = clamp(beta * cfg.assistAlignGain, -cfg.assistMaxYaw, cfg.assistMaxYaw);
    const factor = 1 - Math.exp(-rate * dt);
    body.setAngvel({ x: w.x, y: w.y + (desiredYaw - w.y) * factor, z: w.z }, true);
  }

  _readDerived(wheelSteer, braking, throttle, brake) {
    const car = this.car;
    const body = this.chassis;
    const vehicle = this.vehicle;
    const t = body.translation();
    const q = body.rotation();
    const v = body.linvel();

    // Forward direction from the chassis orientation, projected on the ground plane.
    let fx = 2 * (q.x * q.z + q.w * q.y);
    let fz = 1 - 2 * (q.x * q.x + q.y * q.y);
    const fl = Math.hypot(fx, fz) || 1;
    fx /= fl;
    fz /= fl;
    const rx = -fz;
    const rz = fx;

    car.x = t.x;
    car.y = t.y;
    car.z = t.z;
    car.heading = Math.atan2(fx, fz);
    car.qx = q.x; car.qy = q.y; car.qz = q.z; car.qw = q.w;
    car.vx = v.x; car.vy = v.y; car.vz = v.z;
    car.vLong = v.x * fx + v.z * fz;
    car.vLat = v.x * rx + v.z * rz;
    car.speed = Math.hypot(v.x, v.z);
    car.slip = Math.abs(car.vLat);
    car.slipAngle = Math.atan2(car.slip, Math.max(Math.abs(car.vLong), 1));
    car.slideMix = smoothstep(this.cfg.slideStart, this.cfg.slideFull, car.slip);

    let suspSum = 0;
    let contactCount = 0;
    for (let i = 0; i < 4; i++) {
      const len = vehicle.wheelSuspensionLength(i);
      car.susp[i] = len === null ? this.cfg.suspensionRest : len;
      suspSum += car.susp[i];
      const inContact = vehicle.wheelIsInContact(i);
      car.contacts[i] = inContact;
      if (inContact) contactCount++;
      car.wheelSteer[i] = vehicle.wheelSteering(i) ?? 0;
      const rot = vehicle.wheelRotation(i);
      car.wheelSpin[i] = rot === null ? 0 : -rot;
    }
    car.avgSusp = suspSum / 4;
    car.wheelCount = contactCount;
    car.sliding = car.slip > this.cfg.slideMin && car.speed > 6 && contactCount >= 2;

    car.steer = this.steer;
    car.steerVisual = wheelSteer;
    car.throttle = throttle;
    car.brake = brake;
    car.braking = braking || brake > 0.1;
    car.reversing = car.vLong < -0.4;

    // Track projection: lateral offset, arc position and lap progress.
    const L = this.track.length;
    const near = this.track.nearest(t.x, t.z, car.trackIndex, 30);
    car.trackIndex = near.index;
    car.lateral = near.lateral;
    car.s = near.s;
    let ds = near.s - car.lastS;
    if (ds > L / 2) ds -= L;
    else if (ds < -L / 2) ds += L;
    car.progress += ds;
    car.lastS = near.s;

    const offRoad = this.options.open ? false : Math.abs(near.lateral) > ROAD_HALF_WIDTH;
    car.onRoad = !offRoad;
    if (offRoad !== this._surfaceOffRoad) this._applySurfaceGrip(offRoad);
  }

  /** World-space position of the visual car root (ground reference) and body orientation. */
  getVisualRoot() {
    const car = this.car;
    const ride = this.cfg.connY - car.avgSusp - this.cfg.wheelRadius;
    const off = rotateVec({ x: car.qx, y: car.qy, z: car.qz, w: car.qw }, 0, ride, 0);
    return { x: car.x + off.x, y: car.y + off.y, z: car.z + off.z };
  }
}
