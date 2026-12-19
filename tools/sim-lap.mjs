// Dev tool: drive a full lap with a pure-pursuit autopilot using the real
// Rapier car physics to validate the circuit, handling and approximate lap time.
// Usage: node tools/sim-lap.mjs [aLat=9.5] [verbose] [trackId]
import { initPhysics, CarPhysics, TIMESTEP } from '../src/physics.js';
import { Track, clamp, wrapAngle } from '../src/track.js';

await initPhysics();

export function simulateLap({ aLat = 9.5, verbose = false, maxTime = 180, trackDef = null } = {}) {
  const track = new Track(trackDef);
  const phys = new CarPhysics(track);
  const car = phys.car;
  const L = track.length;
  let t = 0;
  let wallHits = 0;
  let maxSpeed = 0;
  let maxSlipAngle = 0;
  let maxSlip = 0;
  let offroadTime = 0;
  let minSpeed = Infinity;
  let lastLog = -1;

  while (t < maxTime && car.progress < L) {
    const speed = car.speed;
    // Pure-pursuit steering toward a point ahead on the centerline.
    const ld = clamp(6 + speed * 0.46, 8, 26);
    const target = track.poseAt(car.s + ld, 0);
    const dx = target.x - car.x;
    const dz = target.z - car.z;
    const alpha = wrapAngle(Math.atan2(dx, dz) - car.heading);
    const steer = clamp(-alpha * 2.4, -1, 1);

    // Curvature-based target speed over the braking horizon.
    const horizon = 8 + (speed * speed) / (2 * 7.0);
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
    if (speed > vTarget + 0.5) brake = clamp((speed - vTarget) / 3.5, 0.25, 1);
    else if (speed < vTarget - 0.15) throttle = 1;
    else throttle = 0.3;

    const hit = phys.step(TIMESTEP, { steer, throttle, brake });
    if (hit > 0) {
      wallHits++;
      if (verbose) console.log(`  wall hit t=${t.toFixed(2)} s=${car.s.toFixed(1)} v=${hit.toFixed(1)} lat=${car.lateral.toFixed(1)}`);
    }
    if (!car.onRoad) offroadTime += TIMESTEP;
    maxSpeed = Math.max(maxSpeed, car.speed);
    if (t > 1) minSpeed = Math.min(minSpeed, car.speed);
    maxSlipAngle = Math.max(maxSlipAngle, car.slipAngle);
    maxSlip = Math.max(maxSlip, car.slip);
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
    wallHits,
    offroadTime,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const aLat = Number(process.argv[2] ?? 9.5);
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
