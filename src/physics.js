// Scratch "Drifting Sim 6" style drift physics, ported to Three.js world units.
//
// The handling model is a continuous-time port of the player-collider script in
// surlo_gamez's Scratch project 877754742 (Drifting Sim 6):
//
//   * a signed engine speed scalar accelerates faster when counter-throttling and
//     coasts with a per-frame friction when no pedal is held;
//   * the world-space velocity vector is nudged toward the nose every step and
//     multiplied by a grip factor, so momentum carries sideways through drifts;
//   * heading is independent of the velocity vector: steering adds yaw torque
//     proportional to sqrt(speed), yaw has inertia, and an alignment torque pulls
//     the nose back toward the actual direction of travel;
//   * wall hits throw the car back off the barrier with a hard elastic bounce,
//     keep most of the tangential scrape and scrub engine speed by impact force.
//
// Scratch runs its physics at 30 Hz. We port the same per-frame factors as exact
// 120 Hz exponential rates and scale the default "cobra" car's top speed to
// 48 m/s (~173 km/h) so long straights are fast, keeping its handling balance
// (grip 0.975, angular friction 0.885 — tightened a touch from the Scratch
// source's 0.98/0.9 for a more precise line — turn speed 0.37, turn resistance
// 0.01 and coast friction 0.99) with a brisker 2.2 s engine spool.
//
// Coordinate convention: local +Z is forward, +Y is up, local +X is the driver's
// left. Heading rotates +Y, so increasing heading is a LEFT turn and a positive
// steering input (right) produces negative yaw. Forward = (sin h, 0, cos h).

import { ROAD_HALF_WIDTH, WALL_OFFSET } from './trackData.js';
import { clamp, smoothstep, wrapAngle } from './track.js';

export const TIMESTEP = 1 / 120;

const DS6_FPS = 30;
// Scratch Drifting Sim 6 default car ("cobra") frame-based constants.
const DS6 = Object.freeze({
  grip: 0.975,
  angularFriction: 0.885,
  coastFriction: 0.99,
  turnSpeedDeg: 0.37,
  turnResistance: 0.01,
  topScalar: 0.28,
  accelScalar: 0.003,
  reverseScalar: 0.15,
  minSteerVelocity: 0.3,
});

const MAX_SPEED = 48; // m/s (~173 km/h) — fast enough to make long straights fun
// Pixels-per-meter so the DS6 top-speed scalar maps onto our 1 km circuits.
const PIXELS_PER_METRE = ((DS6.topScalar / (1 - DS6.grip)) * DS6_FPS) / MAX_SPEED; // ≈ 12.86
const ANGULAR_DECAY = -DS6_FPS * Math.log(DS6.angularFriction); // ≈ 3.161 /s
const ANGULAR_STEADY = DS6.angularFriction / (1 - DS6.angularFriction); // 9
const TURN_SPEED = ANGULAR_DECAY * ANGULAR_STEADY * DS6.turnSpeedDeg * Math.sqrt(PIXELS_PER_METRE / DS6_FPS) * (Math.PI / 6);
const TURN_RESIST = ANGULAR_STEADY * DS6.turnResistance * 0.1 * PIXELS_PER_METRE;

export const CAR = Object.freeze({
  // ---- Drift Sim 6-derived engine & handling (SI units) --------------------
  maxSpeed: MAX_SPEED, // m/s; steady forward velocity at full throttle
  reverseMaxSpeed: 17.1, // m/s (~62 km/h); DS6's 0.15/0.28 reverse ratio, capped for sanity
  spoolTime: 2.2, // s for engine speed scalar to reach max at full throttle (brisk take-up)
  coastFriction: -DS6_FPS * Math.log(DS6.coastFriction), // ≈ 0.3015 /s engine-speed decay off throttle
  gripDecay: -DS6_FPS * Math.log(DS6.grip), // ≈ 0.4534 /s momentum grip (lower = slidier)
  angularDecay: ANGULAR_DECAY, // ≈ 3.666 /s yaw inertia decay
  turnSpeed: TURN_SPEED, // ≈ 3.609 rad/s² per sqrt(m/s) of steering torque
  turnResist: TURN_RESIST, // ≈ 0.1158 steady self-align rate per (m/s · rad slip)
  steerMinSpeed: (DS6.minSteerVelocity * DS6_FPS) / PIXELS_PER_METRE, // ≈ 0.70 m/s
  reverseAccelFactor: 4, // pressing down while moving forward brakes at 4× engine ramp (2× stronger than DS6)
  brakeFromReverseFactor: 4, // pressing up while rolling backwards brakes at 4× engine ramp
  yawInertiaFactor: 1,
  alignFactor: 1,
  pixelScale: PIXELS_PER_METRE,
  // ---- Collision / barrier handling ----------------------------------------
  colliderHalf: [0.9, 2.0], // oriented car box half extents (x width, z length)
  wallRestitution: 0.62, // hard barrier rebound: reverse the normal component at 62%
  wallHitThreshold: 0.8, // m/s normal impact needed to count as a bump for game feedback
  wallTangentialKeep: 0.86, // tangential velocity kept while scraping the barrier
  wallFrictionLoss: 0.45, // max fraction of engine speed scrubbed by a heavy barrier hit
  wallImpactRef: 28, // normal impact speed (m/s) that reaches the full engine scrub
  // ---- Rideable inner rails (sakura / christmas / whistle) ------------------
  railImpactSlow: 0.5, // up to 50% speed scrub on a hard rail hit
  railRideDrag: 0.35, // velocity drag per second while riding the rail
  railEngineDrag: 1.25, // engine-speed decay per second while riding (keeps speed capped)
  railRideTurnRate: 7.5, // rad/s the rail steers the car toward its tangent
  // ---- Surfaces (added on top of DS6 for this game's runoff) ----------------
  offRoadGrip: 0.2, // extra velocity grip decay multiplier in the runoff (gentle)
  offRoadEngine: 0.8, // drive-force multiplier off the asphalt
  offRoadMaxSpeed: 24, // engine speed cap in the runoff (m/s, ~86 km/h)
  offRoadDrag: 1.0, // extra linear drag in the runoff (m/s²)
  offRoadOverCap: 1.5, // extra drag per m/s above the runoff cap
  // ---- Feel read-outs -------------------------------------------------------
  slideStart: 1.5, // lateral slip speed (m/s) where slideMix begins
  slideFull: 6.0,
  slideMin: 1.9, // lateral slip needed for smoke/audio
  slidingMinSpeed: 4.0,
  // ---- Cosmetic suspension / wheels ----------------------------------------
  wheelRadius: 0.36,
  wheelBaseHalf: 1.18,
  trackHalf: 0.82,
  suspensionRest: 0.25,
  maxVisualSteer: 0.48,
  bodyRollMax: 0.075,
  bodyPitchMax: 0.045,
  // ---- Legacy aliases kept for tuning / tooling -----------------------------
  mass: 820,
});

// A "hard turn" for cosmetic feedback (smoke, tire squeal): the car must both
// slide sideways and carry a real slip angle, so ordinary cornering stays quiet.
export const HARD_TURN = Object.freeze({
  slipStart: 2.5, // m/s lateral slip
  slipFull: 7.0,
  angleStart: 0.30, // rad slip angle (~17°)
  angleFull: 0.62, // rad (~36°)
});

/** 0..1 measure of how hard the car is sliding through a turn. */
export function hardTurnAmount(car) {
  const slip = Math.max(0, Number(car?.slip) || 0);
  const slipAngle = Math.max(0, Number(car?.slipAngle) || 0);
  const slipK = clamp((slip - HARD_TURN.slipStart) / (HARD_TURN.slipFull - HARD_TURN.slipStart), 0, 1);
  const angleK = clamp((slipAngle - HARD_TURN.angleStart) / (HARD_TURN.angleFull - HARD_TURN.angleStart), 0, 1);
  return slipK * angleK;
}

let physicsReady = false;

/** Kept async for the existing boot sequence; the DS6 port is pure JavaScript. */
export async function initPhysics() {
  physicsReady = true;
}

function quatFromHeading(heading) {
  const half = heading / 2;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

const DEFAULTS = Object.freeze({
  /** Open test pad: no barrier collisions and the surface always counts as asphalt. */
  open: false,
});

export class CarPhysics {
  constructor(track, options = {}) {
    if (!physicsReady) {
      // Tests and dev tools call initPhysics() first; keep direct construction forgiving.
      physicsReady = true;
    }
    this.track = track;
    this.options = { ...DEFAULTS, ...options };
    this.cfg = { ...CAR, ...(options.tuning || {}) };
    this._open = !!this.options.open;

    // Internal simulation state (Scratch globals: speed, x vel, y vel, turn, x, y, direction).
    this.engineSpeed = 0;
    this.vx = 0;
    this.vz = 0;
    this.omega = 0;
    this.heading = 0;
    this.x = 0;
    this.z = 0;
    this.steer = 0;
    this.prevVLong = 0;
    this.bodyRoll = 0;
    this.bodyPitch = 0;

    this.car = {
      x: 0, y: 0, z: 0, heading: 0,
      vx: 0, vy: 0, vz: 0, vLong: 0, vLat: 0, speed: 0,
      slip: 0, slipAngle: 0, slideMix: 0, sliding: false,
      onRoad: true, lateral: 0, s: 0, lastS: 0, progress: 0, trackIndex: 0,
      steer: 0, steerVisual: 0, throttle: 0, brake: 0, braking: false, reversing: false,
      wallHit: 0, wallSide: 0,
      engineSpeed: 0, omega: 0,
      bodyRoll: 0, bodyPitch: 0,
      qx: 0, qy: 0, qz: 0, qw: 1,
      susp: [this.cfg.suspensionRest, this.cfg.suspensionRest, this.cfg.suspensionRest, this.cfg.suspensionRest],
      avgSusp: this.cfg.suspensionRest,
      wheelSteer: [0, 0, 0, 0],
      wheelSpin: [0, 0, 0, 0],
      contacts: [true, true, true, true],
      wheelCount: 4,
    };

    // Compatibility shim for older tooling/tests that read a Rapier-style chassis.
    const self = this;
    this.chassis = {
      translation: () => ({ x: self.x, y: 0, z: self.z }),
      linvel: () => ({ x: self.vx, y: 0, z: self.vz }),
      angvel: () => ({ x: 0, y: self.omega, z: 0 }),
      rotation: () => ({ x: self.car.qx, y: self.car.qy, z: self.car.qz, w: self.car.qw }),
    };

    this.resetToStart();
  }

  // -------------------------------------------------------------------------
  // Run lifecycle
  // -------------------------------------------------------------------------

  _placeAtPose(pose, s, progress) {
    const cfg = this.cfg;
    const q = quatFromHeading(pose.heading);
    const nearest = this.track.nearest(pose.x, pose.z, -1, 30, pose.y ?? null);

    this.engineSpeed = 0;
    this.vx = 0;
    this.vz = 0;
    this.omega = 0;
    this.heading = pose.heading;
    this.x = pose.x;
    this.z = pose.z;
    this.steer = 0;
    this.prevVLong = 0;
    this.bodyRoll = 0;
    this.bodyPitch = 0;

    const car = this.car;
    const L = this.track.length;
    car.x = pose.x;
    car.y = pose.y ?? 0;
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
    car.engineSpeed = 0; car.omega = 0; car.bodyRoll = 0; car.bodyPitch = 0;
    car.susp = [cfg.suspensionRest, cfg.suspensionRest, cfg.suspensionRest, cfg.suspensionRest];
    car.avgSusp = cfg.suspensionRest;
    car.wheelSteer = [0, 0, 0, 0];
    car.wheelSpin = [0, 0, 0, 0];
    car.contacts = [true, true, true, true];
    car.wheelCount = 4;
  }

  /** Put the car on the start line facing down the main straight. */
  resetToStart() {
    const pose = this.track.poseAt(0, 0);
    this._placeAtPose(pose, 0, 0);
    return this.car;
  }

  /** Put the car back on the centerline at its current arc position (keeps lap progress). */
  resetToTrack() {
    const L = this.track.length;
    const s = ((this.car.s % L) + L) % L;
    const pose = this.track.poseAt(s, 0);
    this._placeAtPose(pose, s, this.car.progress);
    return this.car;
  }

  /** Freeze motion in place (used while counting down or when parked). */
  hold() {
    this.engineSpeed = 0;
    this.vx = 0;
    this.vz = 0;
    this.omega = 0;
    this.prevVLong = 0;
    this.steer = 0;
    const car = this.car;
    car.vx = 0; car.vy = 0; car.vz = 0; car.vLong = 0; car.vLat = 0; car.speed = 0;
    car.slip = 0; car.slipAngle = 0; car.slideMix = 0; car.sliding = false;
    car.wallHit = 0; car.throttle = 0; car.brake = 0; car.braking = false; car.reversing = false;
    car.engineSpeed = 0; car.omega = 0; car.steer = 0; car.steerVisual = 0;
    car.wheelSteer = [0, 0, 0, 0];
    return car;
  }

  // -------------------------------------------------------------------------
  // Scratch Drifting Sim 6 physics step
  // -------------------------------------------------------------------------

  /**
   * Advance the simulation by one step (TIMESTEP). Returns the barrier impact
   * speed (m/s) when a wall was hit this step, otherwise 0.
   */
  step(dt, input) {
    const cfg = this.cfg;
    const car = this.car;
    const track = this.track;
    const open = this._open;

    car.wallHit = 0;
    car.wallSide = 0;

    const steer = clamp(input?.steer ?? 0, -1, 1);
    const throttle = clamp(input?.throttle ?? 0, 0, 1);
    const brake = clamp(input?.brake ?? 0, 0, 1);
    // In Scratch, up = +1 and down = -1; holding both cancels out.
    const accelInput = throttle - brake;
    this.steer = steer;

    // Surface state from the previous projection.
    const off = !open && Math.abs(car.lateral) > ROAD_HALF_WIDTH;

    // --- 1) Engine speed scalar (Scratch `speed`) ---------------------------
    let E = this.engineSpeed;
    const accelRate = cfg.maxSpeed / cfg.spoolTime;
    if (accelInput !== 0) {
      let mult = 1;
      if (E < 0 && accelInput > 0) mult = cfg.brakeFromReverseFactor; // braking out of reverse
      if (accelInput < 0) mult = cfg.reverseAccelFactor; // brake first, then reverse
      const engineFactor = off ? cfg.offRoadEngine : 1;
      E += accelInput * accelRate * mult * engineFactor * dt;
    } else {
      // Scratch: speed = speed * friction when no throttle input.
      E *= Math.exp(-cfg.coastFriction * dt);
    }
    E = clamp(E, -cfg.reverseMaxSpeed, cfg.maxSpeed);
    if (off) E = clamp(E, -cfg.offRoadMaxSpeed * 0.5, cfg.offRoadMaxSpeed);
    this.engineSpeed = E;

    // --- 2) Velocity vector: momentum + drive along the nose, then grip decay
    const hx = Math.sin(this.heading);
    const hz = Math.cos(this.heading);
    const gripDecay = cfg.gripDecay * (off ? 1 + cfg.offRoadGrip : 1);
    const gripKeep = Math.exp(-gripDecay * dt);
    let vx = this.vx * gripKeep + E * hx * (1 - gripKeep);
    let vz = this.vz * gripKeep + E * hz * (1 - gripKeep);

    // Runoff drag: bog the car down toward the off-road speed cap.
    if (off) {
      const sp = Math.hypot(vx, vz);
      if (sp > 0.001) {
        const excess = Math.max(0, sp - cfg.offRoadMaxSpeed);
        const decel = cfg.offRoadDrag + excess * cfg.offRoadOverCap;
        const target = Math.max(0, sp - decel * dt);
        vx *= target / sp;
        vz *= target / sp;
      }
    }

    // --- 3) Integrate position ------------------------------------------------
    this.x += vx * dt;
    this.z += vz * dt;

    // --- 4) Barrier collision (Scratch find-normal + bounce + speed scrub) ----
    let near = track.nearest(this.x, this.z, car.trackIndex, 30);
    let wallImpact = 0;
    if (!open) {
      const fx = Math.sin(this.heading);
      const fz = Math.cos(this.heading);
      const rx = -fz;
      const rz = fx;
      // Oriented box lateral extent against the barrier line.
      const relRight = Math.abs(rx * near.nx + rz * near.nz);
      const relFwd = Math.abs(fx * near.nx + fz * near.nz);
      const halfExtent = cfg.colliderHalf[0] * relRight + cfg.colliderHalf[1] * relFwd;
      const wallOffset = track.barrierOffsetAt ? track.barrierOffsetAt(near.s) : WALL_OFFSET;
      const margin = wallOffset - 0.05 - halfExtent;
      const lat = near.lateral;
      const side = lat >= 0 ? 1 : -1;
      const rideRail = !!(track.railRide && track.hasInnerBarrierAt && track.hasInnerBarrierAt(near.s));
      if (Math.abs(lat) > margin) {
        // Inward barrier normal (back toward the track centerline).
        const nx = -side * near.nx;
        const nz = -side * near.nz;
        const push = Math.abs(lat) - margin;
        this.x += nx * push;
        this.z += nz * push;

        const vn = vx * nx + vz * nz;
        if (rideRail) {
          // Rideable inner rail: no bounce. Lock the velocity onto the rail
          // tangent, scrub speed hard, and let the rail steer the nose around
          // the bend so leaning on it carries the car through the corner.
          let vt = vx * near.tx + vz * near.tz;
          if (Math.abs(vt) < 0.5) {
            const fwdDot = Math.sin(this.heading) * near.tx + Math.cos(this.heading) * near.tz;
            const dir0 = fwdDot >= 0 ? 1 : -1;
            vt = Math.max(1.5, Math.hypot(vx, vz) * 0.35) * dir0;
          }
          const dir = vt >= 0 ? 1 : -1;
          const ux = near.tx * dir;
          const uz = near.tz * dir;
          const impact = Math.max(0, -vn);
          const impactKeep = 1 - cfg.railImpactSlow * clamp((impact - 0.6) / 16, 0, 1);
          const along = Math.max(0, vt * dir) * impactKeep * Math.exp(-cfg.railRideDrag * dt);
          vx = ux * along;
          vz = uz * along;
          E *= impactKeep * Math.exp(-cfg.railEngineDrag * dt);
          this.engineSpeed = E;
          const targetHeading = Math.atan2(ux, uz);
          const dh = wrapAngle(targetHeading - this.heading);
          const maxTurn = cfg.railRideTurnRate * dt;
          this.heading = wrapAngle(this.heading + clamp(dh, -maxTurn, maxTurn));
          this.omega *= Math.max(0, 1 - cfg.railRideTurnRate * dt * 0.6);
          wallImpact = Math.max(wallImpact, Math.abs(vn) * 1.15);
          car.wallSide = side;
        } else if (vn < 0) {
          const impact = -vn;
          // Hard, elastic rebound: keep most of the tangential scrape, reverse the
          // normal component with strong restitution so the car is thrown clear
          // of the barrier instead of clinging to it.
          const tvx = vx - vn * nx;
          const tvz = vz - vn * nz;
          vx = tvx * cfg.wallTangentialKeep - cfg.wallRestitution * vn * nx;
          vz = tvz * cfg.wallTangentialKeep - cfg.wallRestitution * vn * nz;
          if (cfg.wallFrictionLoss) {
            // Scrub engine speed by impact severity, but never stall the car dead
            // on a hit (keeps drive available to pull away after the rebound).
            const keep = 1 - cfg.wallFrictionLoss * clamp(impact / cfg.wallImpactRef, 0, 1);
            E = E * Math.max(0.25, keep);
            this.engineSpeed = E;
          }
          wallImpact = impact * (1 + cfg.wallRestitution);
          car.wallSide = side;
        }
      }
    }
    // --- 4b) Circular obstacle collision (e.g. tree trunks / posts) -----------
    if (!open && track.obstacles && track.obstacles.length) {
      const carRadius = 1.0;
      for (const o of track.obstacles) {
        const ox = this.x - o.x, oz = this.z - o.z;
        const dist = Math.hypot(ox, oz);
        const rr = (o.r ?? 1) + carRadius;
        if (dist >= rr || dist < 1e-4) continue;
        const nx = ox / dist, nz = oz / dist;
        const push = rr - dist;
        this.x += nx * push;
        this.z += nz * push;
        const vn = vx * nx + vz * nz;
        if (vn < 0) {
          const impact = -vn;
          const tvx = vx - vn * nx;
          const tvz = vz - vn * nz;
          vx = tvx * cfg.wallTangentialKeep - cfg.wallRestitution * vn * nx;
          vz = tvz * cfg.wallTangentialKeep - cfg.wallRestitution * vn * nz;
          if (cfg.wallFrictionLoss) {
            const keep = 1 - cfg.wallFrictionLoss * clamp(impact / cfg.wallImpactRef, 0, 1);
            E = E * Math.max(0.25, keep);
            this.engineSpeed = E;
          }
          wallImpact = Math.max(wallImpact, impact * (1 + cfg.wallRestitution));
          car.wallSide = 0;
        }
      }
    }
    this.vx = vx;
    this.vz = vz;

    // --- 5) Yaw: steering torque + self-align, integrated with angular inertia -
    const genSpeed = Math.hypot(vx, vz);
    let yawSource = 0; // rad/s² source before angular damping
    if (genSpeed > cfg.steerMinSpeed) {
      // Positive steer = right = clockwise = negative yaw in +Z-forward coordinates.
      yawSource -= cfg.turnSpeed * cfg.yawInertiaFactor * steer * Math.sqrt(genSpeed);
    }
    if (genSpeed > 1e-6 && E > 0) {
      const velDir = Math.atan2(vx, vz);
      const diff = wrapAngle(velDir - this.heading);
      // Scratch rotate amount: wraps the difference, scales by turn resistance,
      // and only aligns while the engine speed scalar is positive.
      yawSource += cfg.angularDecay * cfg.alignFactor * cfg.turnResist * genSpeed * diff;
    }
    const angKeep = Math.exp(-cfg.angularDecay * dt);
    this.omega = this.omega * angKeep + (yawSource / cfg.angularDecay) * (1 - angKeep);
    this.heading = wrapAngle(this.heading + this.omega * dt);

    // --- 6) Read out derived state for rendering, HUD, audio & effects --------
    near = track.nearest(this.x, this.z, near.index, 30);
    car.trackIndex = near.index;
    car.lateral = near.lateral;
    const L = track.length;
    car.s = near.s;
    let ds = near.s - car.lastS;
    if (ds > L / 2) ds -= L;
    else if (ds < -L / 2) ds += L;
    car.progress += ds;
    car.lastS = near.s;

    const cfgCar = car;
    cfgCar.x = this.x;
    cfgCar.y = near.y ?? 0;
    cfgCar.z = this.z;
    cfgCar.heading = this.heading;
    const q = quatFromHeading(this.heading);
    cfgCar.qx = q.x; cfgCar.qy = q.y; cfgCar.qz = q.z; cfgCar.qw = q.w;

    const fx2 = Math.sin(this.heading);
    const fz2 = Math.cos(this.heading);
    const rx2 = -fz2;
    const rz2 = fx2;
    cfgCar.vx = vx;
    cfgCar.vy = 0;
    cfgCar.vz = vz;
    cfgCar.vLong = vx * fx2 + vz * fz2;
    cfgCar.vLat = vx * rx2 + vz * rz2;
    cfgCar.speed = genSpeed;
    cfgCar.slip = Math.abs(cfgCar.vLat);
    cfgCar.slipAngle = Math.atan2(cfgCar.slip, Math.max(Math.abs(cfgCar.vLong), 1));
    cfgCar.slideMix = smoothstep(cfg.slideStart, cfg.slideFull, cfgCar.slip);
    cfgCar.sliding = cfgCar.slip > cfg.slideMin && cfgCar.speed > cfg.slidingMinSpeed;
    cfgCar.engineSpeed = E;
    cfgCar.omega = this.omega;
    cfgCar.steer = steer;
    const visualSteer = -steer * cfg.maxVisualSteer;
    cfgCar.steerVisual = visualSteer === 0 ? 0 : visualSteer;
    cfgCar.throttle = throttle;
    cfgCar.brake = brake;
    cfgCar.braking = brake > 0.05 && cfgCar.vLong > 0.2;
    cfgCar.reversing = cfgCar.vLong < -0.4;
    cfgCar.wallHit = wallImpact;
    cfgCar.onRoad = open ? true : Math.abs(near.lateral) <= ROAD_HALF_WIDTH;

    // Cosmetic body lean / dive and wheel suspension travel.
    const vLong = cfgCar.vLong;
    const rawAccel = (vLong - this.prevVLong) / Math.max(dt, 1e-6);
    this.prevVLong = vLong;
    const accel = clamp(rawAccel, -14, 14);
    const smooth = 1 - Math.exp(-7 * dt);
    const rollTarget = clamp(this.omega * genSpeed * 0.006, -cfg.bodyRollMax, cfg.bodyRollMax);
    const pitchTarget = clamp(-accel * 0.0035, -cfg.bodyPitchMax, cfg.bodyPitchMax);
    this.bodyRoll += (rollTarget - this.bodyRoll) * smooth;
    this.bodyPitch += (pitchTarget - this.bodyPitch) * smooth;
    cfgCar.bodyRoll = this.bodyRoll;
    cfgCar.bodyPitch = this.bodyPitch;

    // Suspension: FL, FR, RL, RR (driver's left is +X).
    const sideLoad = clamp(-this.omega * genSpeed * 0.008, -0.04, 0.04); // right turn compresses left
    const longLoad = clamp(-accel * 0.0025, -0.04, 0.04); // braking dives the front
    const base = 0.012;
    const comp = [
      clamp(base + sideLoad + longLoad, 0, 0.065),
      clamp(base - sideLoad + longLoad, 0, 0.065),
      clamp(base + sideLoad - longLoad, 0, 0.065),
      clamp(base - sideLoad - longLoad, 0, 0.065),
    ];
    let compSum = 0;
    for (let i = 0; i < 4; i++) {
      compSum += comp[i];
      cfgCar.susp[i] = cfg.suspensionRest - comp[i];
      cfgCar.contacts[i] = true;
    }
    cfgCar.avgSusp = cfg.suspensionRest - compSum / 4;
    cfgCar.wheelCount = 4;

    // Wheel visuals: steer the front pair, spin all four with road speed.
    const spinDelta = (cfgCar.vLong / cfg.wheelRadius) * dt;
    for (let i = 0; i < 4; i++) {
      cfgCar.wheelSteer[i] = i < 2 ? cfgCar.steerVisual : 0;
      cfgCar.wheelSpin[i] = (cfgCar.wheelSpin[i] + spinDelta) % (Math.PI * 2000);
    }

    return car.wallHit;
  }

  /** World-space position of the visual car root (ground reference) and body orientation. */
  getVisualRoot() {
    return { x: this.car.x, y: 0, z: this.car.z };
  }
}
