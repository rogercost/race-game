// Arcade roadster physics on a flat XZ plane — no physics engine.
//
// Model: a velocity vector + heading. Steering turns the heading like a
// bicycle (yaw rate from wheelbase, speed and a speed-limited steering lock).
// Lateral tyre grip pulls the velocity toward the heading at a limited rate;
// when the lateral slip grows, available grip drops off, so slides sustain
// naturally. Braking mid-corner lowers lateral grip to provoke slides.
// Positive lateral velocity / lateral offset is toward the driver's right.

import { ROAD_HALF_WIDTH, MAX_LATERAL } from './trackData.js';
import { clamp, lerp, smoothstep, wrapAngle, moveToward } from './track.js';

export const CAR = Object.freeze({
  carRadius: 0.92,
  maxSpeed: 31, // m/s (~112 km/h)
  engineAccel: 16.0,
  brakeDecel: 18.0,
  reverseAccel: 9.0,
  reverseMaxSpeed: 10.0,
  coastDecel: 2.4,
  coastDrag: 0.12,
  wheelBase: 2.55,
  // Steering lock shrinks with speed, expressed as minimum turning radius.
  turnRadiusLow: 4.1,
  turnRadiusHigh: 21.5,
  turnRadiusExponent: 1.35,
  steerRate: 8.0,
  steerReturnRate: 10.0,
  yawResponse: 12.0,
  gripNormal: 26.0,
  gripSlide: 9.0,
  slideStart: 1.6,
  slideFull: 6.0,
  brakeGripFactor: 0.32,
  brakeSlideMinSpeed: 6.0,
  slideScrub: 0.45,
  // Self-aligning torque (1/s): when sliding, helps the nose swing back
  // toward the direction of travel so slides are easy to catch.
  selfAlign: 1.3,
  slideYawReduction: 0.35,
  offRoadMaxSpeed: 12.0,
  offRoadEngineFactor: 0.62,
  offRoadDrag: 8.0,
  offRoadGripFactor: 0.72,
  wallBounce: 0.22,
  wallImpactScrub: 0.26,
  wallFriction: 3.5,
  wallHitThreshold: 0.8,
});

function freshFields() {
  return {
    x: 0,
    z: 0,
    heading: 0,
    vx: 0,
    vz: 0,
    yawRate: 0,
    steer: 0,
    steerVisual: 0,
    steerAngle: 0,
    vLong: 0,
    vLat: 0,
    speed: 0,
    slip: 0,
    slipAngle: 0,
    sliding: false,
    slideMix: 0,
    onRoad: true,
    lateral: 0,
    s: 0,
    lastS: 0,
    progress: 0,
    trackIndex: 0,
    wallHit: 0,
    wallSide: 0,
    braking: false,
    reversing: false,
    throttle: 0,
  };
}

export function createCarState() {
  const car = freshFields();
  return car;
}

/** Place the car on the start line with a fresh lap. */
export function startCar(car, track) {
  const pose = track.poseAt(0, 0);
  Object.assign(car, freshFields(), {
    x: pose.x,
    z: pose.z,
    heading: pose.heading,
    s: 0,
    lastS: 0,
    progress: 0,
    trackIndex: 0,
  });
  return car;
}

/** Put the car back on the centerline at its current arc position (keeps lap progress). */
export function resetCarToTrack(car, track) {
  const s = ((car.s % track.length) + track.length) % track.length;
  const pose = track.poseAt(s, 0);
  const progress = car.progress;
  Object.assign(car, freshFields(), {
    x: pose.x,
    z: pose.z,
    heading: pose.heading,
    s,
    lastS: s,
    progress,
    trackIndex: Math.round(s / track.ds) % track.count,
  });
  return car;
}

function holdCar(car) {
  // Zero out inputs/motion that came from a step, used while paused/counting down.
  car.vx = 0;
  car.vz = 0;
  car.vLong = 0;
  car.vLat = 0;
  car.speed = 0;
  car.slip = 0;
  car.slipAngle = 0;
  car.sliding = false;
  car.slideMix = 0;
  car.yawRate = 0;
  car.steer = 0;
  car.steerVisual = 0;
  car.steerAngle = 0;
  car.wallHit = 0;
  car.braking = false;
  car.reversing = false;
  car.throttle = 0;
}

/** Advance the car by one fixed step. Mutates car; returns car.wallHit (0 if none). */
export function stepCar(car, input, track, dt) {
  const C = CAR;
  const steerTarget = clamp(input?.steer ?? 0, -1, 1);
  const throttle = clamp(input?.throttle ?? 0, 0, 1);
  const brake = clamp(input?.brake ?? 0, 0, 1);

  car.wallHit = 0;
  car.wallSide = 0;

  // Smooth digital steering into a progressive input.
  const turningIn = Math.abs(steerTarget) > Math.abs(car.steer) || steerTarget * car.steer < 0;
  const steerRate = turningIn ? C.steerRate : C.steerReturnRate;
  car.steer = moveToward(car.steer, steerTarget, steerRate * dt);

  // Car frame: forward f, right-of-driver r.
  const sinH = Math.sin(car.heading);
  const cosH = Math.cos(car.heading);
  const fx = sinH;
  const fz = cosH;
  const rx = -cosH;
  const rz = sinH;

  let vLong = car.vx * fx + car.vz * fz;
  let vLat = car.vx * rx + car.vz * rz;
  const startVL = vLong;
  const onRoad = car.onRoad;
  const maxV = onRoad ? C.maxSpeed : C.offRoadMaxSpeed;

  // --- Longitudinal forces -------------------------------------------------
  let braking = false;
  if (brake > 0) {
    if (vLong > 0.25) {
      braking = true;
      vLong = Math.max(0, vLong - brake * C.brakeDecel * (onRoad ? 1 : 0.8) * dt);
    } else {
      // Reverse.
      const revMax = onRoad ? C.reverseMaxSpeed : C.offRoadMaxSpeed * 0.6;
      vLong = Math.max(-revMax, vLong - brake * C.reverseAccel * dt);
    }
  } else if (throttle > 0) {
    if (vLong < maxV) {
      const engineA = C.engineAccel * (onRoad ? 1 : C.offRoadEngineFactor);
      vLong += throttle * engineA * clamp(1 - Math.max(vLong, 0) / maxV, 0, 1) * dt;
    }
  } else {
    // Coasting.
    const decel = (C.coastDecel + C.coastDrag * Math.abs(vLong)) * dt;
    vLong = moveToward(vLong, 0, decel);
  }

  // Deep sand runoff: heavy drag above the off-road speed limit.
  if (!onRoad) {
    if (vLong > C.offRoadMaxSpeed) {
      vLong = Math.max(C.offRoadMaxSpeed, vLong - C.offRoadDrag * dt);
    } else if (vLong < -C.offRoadMaxSpeed * 0.6) {
      vLong = Math.min(-C.offRoadMaxSpeed * 0.6, vLong + C.offRoadDrag * dt);
    }
  }

  // --- Lateral grip --------------------------------------------------------
  const absLat = Math.abs(vLat);
  const slideMix = smoothstep(C.slideStart, C.slideFull, absLat);
  const brakingSlide = braking && startVL > C.brakeSlideMinSpeed;
  let grip = lerp(C.gripNormal * (brakingSlide ? C.brakeGripFactor : 1), C.gripSlide, slideMix);
  if (!onRoad) grip *= C.offRoadGripFactor;
  vLat -= clamp(vLat, -grip * dt, grip * dt);

  // Sliding scrubs a little speed; sand adds lateral drag too.
  if (slideMix > 0) {
    vLong = moveToward(vLong, 0, C.slideScrub * absLat * slideMix * dt);
  }
  if (!onRoad) {
    vLat = moveToward(vLat, 0, 4.0 * dt);
  }

  // --- Steering / yaw ------------------------------------------------------
  const absVL = Math.abs(vLong);
  const speedN = clamp(absVL / C.maxSpeed, 0, 1);
  const minRadius = lerp(C.turnRadiusLow, C.turnRadiusHigh, Math.pow(speedN, C.turnRadiusExponent));
  const steerMax = Math.atan(C.wheelBase / minRadius);
  const steerAngle = car.steer * steerMax;
  // Positive steer = right = negative yaw (rotation.y decreases when turning right).
  const yawSteer = -(vLong / C.wheelBase) * Math.tan(steerAngle) * (1 - C.slideYawReduction * slideMix);
  // Self-aligning: rotate the nose back toward the velocity when sliding forward.
  const yawAlign = vLong > 2 ? -C.selfAlign * Math.atan2(vLat, Math.max(vLong, 3)) : 0;
  const yawTarget = yawSteer + yawAlign;
  car.yawRate += (yawTarget - car.yawRate) * (1 - Math.exp(-C.yawResponse * dt));

  // --- Integrate -----------------------------------------------------------
  car.vx = fx * vLong + rx * vLat;
  car.vz = fz * vLong + rz * vLat;
  car.x += car.vx * dt;
  car.z += car.vz * dt;
  car.heading = wrapAngle(car.heading + car.yawRate * dt);

  // --- Barrier collision ---------------------------------------------------
  let near = track.nearest(car.x, car.z, car.trackIndex);
  let lateral = near.lateral;
  if (Math.abs(lateral) > MAX_LATERAL) {
    const side = Math.sign(lateral);
    const clamped = side * MAX_LATERAL;
    // Reconstruct position clamped to the barrier line.
    car.x = near.cx + near.tx * near.along + near.nx * clamped;
    car.z = near.cz + near.tz * near.along + near.nz * clamped;
    const ox = near.nx * side;
    const oz = near.nz * side;
    const vOut = car.vx * ox + car.vz * oz;
    if (vOut > 0) {
      car.wallHit = vOut;
      car.wallSide = side;
      // Remove outward velocity with a little bounce.
      let vOutAfter = -vOut * C.wallBounce;
      // Tangential component gets scrubbed on hard hits, gently rubbed otherwise.
      let vTan = car.vx * near.tx + car.vz * near.tz;
      if (vOut > C.wallHitThreshold) {
        vTan *= 1 - C.wallImpactScrub * clamp(vOut / 6, 0.25, 1);
      } else {
        vTan = moveToward(vTan, 0, C.wallFriction * dt);
      }
      car.vx = near.tx * vTan + ox * vOutAfter;
      car.vz = near.tz * vTan + oz * vOutAfter;
      lateral = clamped;
    }
    near = track.nearest(car.x, car.z, near.index, 2);
  }

  // --- Track progress & surface -------------------------------------------
  car.trackIndex = near.index;
  car.lateral = near.lateral;
  car.s = near.s;
  car.onRoad = Math.abs(near.lateral) <= ROAD_HALF_WIDTH;
  let ds = near.s - car.lastS;
  if (ds > track.length / 2) ds -= track.length;
  else if (ds < -track.length / 2) ds += track.length;
  car.progress += ds;
  car.lastS = near.s;

  // --- Derived values for visuals / audio ---------------------------------
  const sinH2 = Math.sin(car.heading);
  const cosH2 = Math.cos(car.heading);
  const fx2 = sinH2;
  const fz2 = cosH2;
  const rx2 = -cosH2;
  const rz2 = sinH2;
  car.vLong = car.vx * fx2 + car.vz * fz2;
  car.vLat = car.vx * rx2 + car.vz * rz2;
  car.speed = Math.hypot(car.vx, car.vz);
  car.slip = Math.abs(car.vLat);
  car.slipAngle = Math.atan2(car.slip, Math.max(Math.abs(car.vLong), 1));
  car.slideMix = smoothstep(C.slideStart, C.slideFull, car.slip);
  car.sliding = car.slip > C.slideStart + 0.4 && car.speed > 5;
  car.steerAngle = -car.steer * lerp(0.5, 0.22, speedN);
  car.steerVisual = car.steerAngle;
  car.braking = braking || brake > 0;
  car.reversing = car.vLong < -0.4;
  car.throttle = throttle;
  return car.wallHit;
}

export { holdCar, ROAD_HALF_WIDTH, MAX_LATERAL };
