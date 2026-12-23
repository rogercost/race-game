// Dev tool: validate every registered track's geometry, world build and (optionally) autopilot lap.
// Usage: node tools/check-tracks.mjs [--sim]
import * as THREE from 'three';
import { TRACKS } from '../src/tracks/index.js';
import { Track } from '../src/track.js';
import { createWorld, disposeObject } from '../src/world.js';
import { analyzeTrack } from './eval-track.mjs';
import { WALL_OFFSET, WALL_THICKNESS } from '../src/trackData.js';

const runSim = process.argv.includes('--sim');
const laneWidth = 2 * WALL_OFFSET + 2 * WALL_THICKNESS;
let failed = false;

for (const def of TRACKS) {
  const a = analyzeTrack(def.controlPoints, 1.0, def.elevation || null);
  const minClearNeed = laneWidth + 3;
  const problems = [];
  if (!(a.length >= 800 && a.length <= 1600)) problems.push(`length ${a.length.toFixed(1)}`);
  if (!(a.minR >= 16)) problems.push(`minR ${a.minR.toFixed(1)}`);
  if (!(a.minClear > minClearNeed)) problems.push(`clearance ${a.minClear.toFixed(1)} < ${minClearNeed.toFixed(1)}`);

  let worldInfo = '';
  try {
    const track = new Track(def);
    const scene = new THREE.Scene();
    const world = createWorld(track, def, scene);
    let meshes = 0;
    let instanced = 0;
    world.group.traverse((o) => { if (o.isMesh) meshes++; if (o.isInstancedMesh) instanced++; });
    let coastPts = world.coast ? world.coast.length : 0;
    if (!world.coast || coastPts < 3) problems.push('world has no coast polygon (minimap)');
    if (meshes < 5) problems.push(`world only has ${meshes} meshes`);
    if (typeof world.update !== 'function') problems.push('world.update missing');
    world.update(0.016, 0.5);
    worldInfo = `meshes ${meshes} (instanced ${instanced}), coast ${coastPts}`;
    disposeObject(world.group);
  } catch (err) {
    problems.push(`world build failed: ${err.message}`);
  }

  let simInfo = '';
  if (runSim && problems.length === 0) {
    try {
      const { simulateLap } = await import('./sim-lap.mjs');
      const r = simulateLap({ aLat: 12, trackDef: def });
      simInfo = ` sim: finished=${r.finished} t=${r.time.toFixed(1)}s hits=${r.wallHits} off=${r.offroadTime.toFixed(2)}s`;
      if (!r.finished) problems.push('autopilot did not finish');
    } catch (err) {
      problems.push(`sim failed: ${err.message}`);
    }
  }

  if (problems.length) failed = true;
  console.log(
    `${problems.length ? 'FAIL' : 'ok  '} ${def.id.padEnd(10)} ${String(def.name).padEnd(20)} len ${a.length.toFixed(0).padStart(5)}m  minR ${a.minR.toFixed(1).padStart(5)}  clear ${a.minClear.toFixed(1).padStart(5)}  ${worldInfo}${simInfo}${problems.length ? '  !! ' + problems.join('; ') : ''}`,
  );
}

if (failed) process.exit(1);
