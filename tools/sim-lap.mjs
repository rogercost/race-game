// Dev tool: drive a full lap with a drift-aware autopilot using the real
// Scratch Drifting Sim 6-derived car physics to validate the circuit, handling
// and approximate lap time.
//
// The controller uses the same model as the car: it asks for a path-curvature
// yaw rate, computes the slip angle needed to generate that cornering force with
// the DS6 grip model, then applies inverse yaw dynamics to pick the steering.
// Usage: node tools/sim-lap.mjs [aLat=8] [verbose] [trackId]
import { initPhysics, CarPhysics, TIMESTEP } from '../src/physics.js';
import { Track, clamp, wrapAngle } from '../src/track.js';

await initPhysics();

export function simulateLap({ aLat = 8, verbose = false, maxTime = 180, trackDef = null } = {}) {
  const track = new Track(trackDef);
  const phys = new CarPhysics(track);
  const car = phys.car;
  const p = phys.cfg;
  const L = track.length;
  let t = 0;
  let wallHits = 0;
  let maxSpeed = 0;
  let maxSlipAngle = 0;
  let maxSlip = 0;
  let maxLateral = 0;
  let offroadTime = 0;
  let minSpeed = Infinity;
  let lastLog = -1;
  let lastHitLog = -9;

  while (t < maxTime && car.progress < L) {
    const speed = car.speed;
    const genSpeed = Math.hypot(car.vx, car.vz);

    // Drift-aware pure-pursuit controller (outputs an analogue steering value).
    const ld = clamp(8 + speed * 0.5, 5, 26);
    const target = track.poseAt(car.s + ld, 0);
    const dx = target.x - car.x;
    const dz = target.z - car.z;
    const dirT = Math.atan2(dx, dz);

    let steer = 0;
    if (genSpeed > 0.8) {
      const velDir = Math.atan2(car.vx, car.vz);
      const alphaV = wrapAngle(dirT - velDir);
      const wdesV = clamp(alphaV * 4, -3, 3); // desired yaw rate of the velocity vector
      // Steady DS6 cornering: gripDecay * engineSpeed * sin(slip) = |yawRate| * speed.
      const sinSlip = (-wdesV * genSpeed) / (p.gripDecay * Math.max(Math.abs(car.engineSpeed), 1));
      const delta = Math.asin(clamp(sinSlip, -Math.sin(0.85), Math.sin(0.85)));
      const headingTarget = dirT - delta;
      const omegaHDes = wdesV + 10 * wrapAngle(headingTarget - car.heading);
      const sAlign = car.engineSpeed > 0
        ? p.angularDecay * p.turnResist * genSpeed * wrapAngle(velDir - car.heading)
        : 0;
      const sTotal = p.angularDecay * omegaHDes + 10 * (omegaHDes - car.omega);
      if (genSpeed > p.steerMinSpeed) {
        steer = clamp(-(sTotal - sAlign) / (p.turnSpeed * Math.sqrt(genSpeed)), -1, 1);
      }
    }

    // Curvature-based speed target over the braking horizon.
    const horizon = 6 + (speed * speed) / 8;
    let maxKappa = 0;
    for (let d = 2; d <= horizon; d += 2) {
      const i0 = Math.floor((car.s + d) / track.ds) % track.count;
      const i1 = (i0 + 2) % track.count;
      const k = Math.abs(wrapAngle(track.samples[i1].heading - track.samples[i0].heading)) / (2 * track.ds);
      if (k > maxKappa) maxKappa = k;
    }
    const vTarget = maxKappa > 1e-4 ? Math.sqrt(aLat / maxKappa) : 99;
    let throttle = 0;
    let brake = 0;
    if (speed > vTarget + 0.3) brake = clamp((speed - vTarget) / 2.2, 0.15, 1);
    else if (speed < vTarget - 0.2) throttle = 1;
    else throttle = 0.3;

    const hit = phys.step(TIMESTEP, { steer, throttle, brake });
    if (hit > p.wallHitThreshold) {
      wallHits++;
      if (verbose && t - lastHitLog > 0.5) {
        lastHitLog = t;
        console.log(`  wall hit t=${t.toFixed(2)} s=${car.s.toFixed(1)} v=${hit.toFixed(1)} lat=${car.lateral.toFixed(1)}`);
      }
    }
    if (!car.onRoad) offroadTime += TIMESTEP;
    maxSpeed = Math.max(maxSpeed, car.speed);
    if (t > 1) minSpeed = Math.min(minSpeed, car.speed);
    maxSlipAngle = Math.max(maxSlipAngle, car.slipAngle);
    maxSlip = Math.max(maxSlip, car.slip);
    maxLateral = Math.max(maxLateral, Math.abs(car.lateral));
    if (verbose && Math.floor(t / 5) !== lastLog) {
      lastLog = Math.floor(t / 5);
      console.log(`  t=${t.toFixed(1)}s s=${car.s.toFixed(0)} v=${(car.speed * 3.6).toFixed(0)}km/h lat=${car.lateral.toFixed(1)} slip=${(car.slipAngle * 57.3).toFixed(0)}°`);
    }
    t += TIMESTEP;
  }
  return {
    finished: car.progress >= L,
    time: t,
    lapLength: L,
    avgSpeed: L / t,
    maxSpeed,
    minSpeed,
    maxSlipAngle: maxSlipAngle * 57.3,
    maxSlip,
    maxLateral,
    wallHits,
    offroadTime,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const aLat = Number(process.argv[2] ?? 8);
  const verbose = process.argv[3] === 'verbose';
  const trackId = process.argv[4] || (process.argv[3] && process.argv[3] !== 'verbose' ? process.argv[3] : null);
  let trackDef = null;
  if (trackId) {
    const mod = await import(`../src/tracks/${trackId}.js`);
    trackDef = mod.default;
  }
  const r = simulateLap({ aLat, verbose, trackDef });
  console.log(
    `finished=${r.finished} lap=${r.time.toFixed(2)}s avg=${r.avgSpeed.toFixed(1)}m/s max=${r.maxSpeed.toFixed(1)}m/s (${(r.maxSpeed * 3.6).toFixed(0)} km/h) min=${r.minSpeed.toFixed(1)} maxSlipAngle=${r.maxSlipAngle.toFixed(1)}° wallHits=${r.wallHits} offroad=${r.offroadTime.toFixed(2)}s`,
  );
}
