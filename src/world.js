import * as THREE from 'three';
import { createWorldKit, hashString } from './worldKit.js';

/**
 * Build the themed world for a track definition.
 * The shared scene's background/fog are configured from the theme palette and
 * the theme's buildWorld(track, kit) adds scenery through the kit helpers.
 */
export function createWorld(track, def, scene) {
  const palette = def.palette || {};
  if (scene.background && scene.background.isColor) scene.background.set(palette.sky || '#a9dcf1');
  else scene.background = new THREE.Color(palette.sky || '#a9dcf1');
  if (palette.fog) {
    scene.fog = new THREE.Fog(palette.fog.color, palette.fog.near ?? 270, palette.fog.far ?? 760);
  } else {
    scene.fog = null;
  }

  const root = new THREE.Group();
  root.name = `world-${def.id}`;
  scene.add(root);
  const kit = createWorldKit({
    track,
    def,
    root,
    seed: def.seed ?? hashString(def.id || 'track'),
  });
  const built = def.buildWorld(track, kit) || {};
  if (built.group && built.group !== root) root.add(built.group);

  const update = typeof built.update === 'function'
    ? (dt, time) => { kit.runUpdates(dt, time); built.update(dt, time); }
    : (dt, time) => kit.runUpdates(dt, time);

  return {
    scene,
    group: root,
    update,
    coast: built.coast || kit.coast || null,
    landmarkPos: built.landmarkPos || kit.landmarkPos || null,
    trackBounds: track.bounds,
    def,
    track,
  };
}

/** Remove a world group from the scene and release its GPU resources. */
export function disposeObject(root) {
  if (!root) return;
  if (root.parent) root.parent.remove(root);
  const seen = new Set();
  root.traverse((o) => {
    if (o.geometry && !seen.has(o.geometry)) {
      seen.add(o.geometry);
      o.geometry.dispose();
    }
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m && !seen.has(m)) {
          seen.add(m);
          if (typeof m.dispose === 'function') m.dispose();
        }
      }
    }
  });
}
