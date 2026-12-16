// Dev tool: drive a lap with a simple pure-pursuit autopilot to validate
// circuit drivability, physics tuning and approximate lap time.
// Usage: node tools/sim-lap.mjs [lateralAccel=14] [maxSpeedFactor=1]
import { Track, clamp, wrapAngle } from '../src/track.js';
import { createCarState, startCar, stepCar, CAR } from '../src/physics.js';

const aLatComfort = Number(process.argv[2] ?? 14);
const dt = 1 / 120;

export function simulateLap({ aLat = aLatComfort, verbose = false } = {}) {
  const track = new Track();
  const car = createCarState();
  startCar(car, track);
  const L = track.length;
  let t = 0;
  let wallHits = 0;
  let wallTime = 0;
  let offroadTime = 0;
  let maxSpeed = 0;
  let maxSlip = 0;
  let minSpeed = Infinity;
  const history = [];
  let nextLog = 0;

  while (t < 120 && car.progress < L) {
    const speed = car.speed;
    // Lookahead target on the centerline.
    const ld = clamp(6 + speed * 0.42, 8, 20);
    const target = track.poseAt(car.s + ld, 0);
    const dx = target.x - car.x;
    const dz = target.z - car.z;
    const targetAngle = Math.atan2(dx, dz);
    const alpha = wrapAngle(targetAngle - car.heading);
    const steer = clamp(-alpha * 2.2, -1, 1);

    // Curvature-based target speed (max over the braking horizon ahead).
    const brakeHorizon = 8 + speed * speed / (2 * aLat) * 1.15;
    let maxKappa = 0;
    const step = 2;
    for (let d = 2; d <= brakeHorizon; d += step) {
      const i0 = Math.floor((car.s + d) / track.ds) % track.count;
      const i1 = (i0 + 2) % track.count;
      const k = Math.abs(wrapAngle(track.samples[i1].heading - track.samples[i0].heading)) / (2 * track.ds);
      maxKappa = Math.max(maxKappa, k);
    }
    const vTarget = maxKappa > 1e-4 ? Math.sqrt(aLat / maxKappa) : 99;
    let throttle = 0;
    let brake = 0;
    if (speed > vTarget + 0.6) brake = clamp((speed - vTarget) / 4, 0.3, 1);
    else if (speed < vTarget) throttle = 1;
    else throttle = 0.35;

    const hit = stepCar(car, { steer, throttle, brake }, track, dt);
    if (hit > 0) {
      wallHits++;
      if (verbose) console.log(`wall hit at t=${t.toFixed(2)} s=${car.s.toFixed(1)} v=${hit.toFixed(1)} lat=${car.lateral.toFixed(1)}`);
    }
    if (Math.abs(car.lateral) > 11.5) wallTime += dt;
    if (!car.onRoad) offroadTime += dt;
    maxSpeed = Math.max(maxSpeed, car.speed);
    if (car.progress > 30) minSpeed = Math.min(minSpeed, car.speed);
    maxSlip = Math.max(maxSlip, car.slip);
    if (t >= nextLog) {
      history.push({ t, s: car.s, progress: car.progress, x: car.x, z: car.z, speed: car.speed, slip: car.slip, onRoad: car.onRoad, heading: car.heading });
      nextLog += 0.25;
    }
    t += dt;
  }
  return {
    finished: car.progress >= L,
    time: t,
    lapLength: L,
    avgSpeed: L / t,
    maxSpeed,
    minSpeed,
    maxSlip,
    wallHits,
    wallTime,
    offroadTime,
    topSpeed: CAR.maxSpeed,
    history,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = simulateLap({ verbose: true });
  console.log(`finished=${r.finished} lap=${r.time.toFixed(2)}s avg=${r.avgSpeed.toFixed(1)}m/s max=${r.maxSpeed.toFixed(1)}m/s (${(r.maxSpeed * 3.6).toFixed(0)} km/h) min=${r.minSpeed.toFixed(1)} maxSlip=${r.maxSlip.toFixed(1)}m/s wallHits=${r.wallHits} wallTime=${r.wallTime.toFixed(2)}s offroad=${r.offroadTime.toFixed(2)}s`);
}
