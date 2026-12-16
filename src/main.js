import * as THREE from 'three';
import './style.css';
import { Track } from './track.js';
import { createWorld } from './world.js';
import { buildTrackMeshes } from './trackMesh.js';
import { createRoadster } from './carModel.js';
import { Effects } from './effects.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { Hud } from './hud.js';
import { Game } from './game.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
// Cap the render resolution a little lower on touch devices to keep phones smooth.
const isCoarsePointer = (() => {
  try { return window.matchMedia('(pointer: coarse)').matches; } catch { return false; }
})();
const dprCap = isCoarsePointer ? 1.5 : 2;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const track = new Track();
const world = createWorld(track);
const scene = world.scene;

scene.add(buildTrackMeshes(track));

// --- Lighting ---------------------------------------------------------------
const hemi = new THREE.HemisphereLight('#dff1ff', '#93a076', 1.35);
scene.add(hemi);

const sun = new THREE.DirectionalLight('#fff2da', 2.7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.045;
sun.shadow.camera.near = 4;
sun.shadow.camera.far = 240;
scene.add(sun);
scene.add(sun.target);

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.5, 750);

// --- Actors & systems --------------------------------------------------------
const roadster = createRoadster();
scene.add(roadster.root);
const ghostRoadster = createRoadster({ ghost: true });
ghostRoadster.root.visible = false;
scene.add(ghostRoadster.root);

const effects = new Effects(scene);
const input = new Input();
const audio = new AudioEngine();
const hud = new Hud(track, world.coast);

const game = new Game({
  renderer,
  scene,
  camera,
  track,
  world,
  roadster,
  ghostRoadster,
  effects,
  input,
  audio,
  hud,
  sun,
});
window.__game = game;

// --- Resize ------------------------------------------------------------------
function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 60));

// --- Main loop ---------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const raw = (now - last) / 1000;
  last = now;
  // Cap long frames (tab switches etc.) while letting low-FPS devices keep real time.
  const dt = Math.min(0.1, Math.max(0.0001, raw || 0.016));
  game.update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
