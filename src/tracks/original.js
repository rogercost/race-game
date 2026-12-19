import { CONTROL_POINTS } from '../trackData.js';
import { buildOriginalWorld } from './originalWorld.js';

export default {
  id: 'original',
  name: 'Lighthouse Loop',
  themeLabel: 'Original · Coastal',
  shortLabel: 'Original',
  blurb: 'The classic sunny clifftop circuit: lighthouse, cottage, palms, cove and ocean breeze.',
  controlPoints: CONTROL_POINTS,
  palette: {
    sky: '#a9dcf1',
    fog: { color: '#b9e5f3', near: 270, far: 760 },
    hemi: { sky: '#dff1ff', ground: '#93a076', intensity: 1.35 },
    sun: { color: '#fff2da', intensity: 2.7 },
    offroadLabel: 'SAND',
    track: {
      asphalt: '#596172',
      runoffA: '#ecd6a2',
      runoffB: '#e5cd97',
      edgeLine: '#f7efdd',
      cream: '#f7efdd',
      wallPattern: ['#f7efdd', '#f7efdd', '#f7efdd', '#2f9bb3', '#f7efdd', '#f7efdd', '#eb6a52', '#f7efdd', '#f7efdd', '#2f9bb3', '#f7efdd', '#f7efdd', '#f7efdd', '#2f9bb3'],
      wallInner: '#f2e8d5',
      wallOuter: '#e2d5bf',
      checkerDark: '#333b4a',
      postA: '#e9604c',
      postB: '#fbf1df',
      finial: '#f3bb4c',
      flagColors: ['#ee6a52', '#faf1de', '#2f9bb3', '#f3bb4c', '#faf1de'],
    },
    minimap: {
      bg: 'rgba(214, 238, 232, 0.85)',
      land: '#a9d68a',
      shoulder: '#edd8a9',
      road: '#515a6b',
      start: '#fff7e6',
    },
  },
  camera: { menuFocus: { x: -86, z: 42 }, menuRadius: 182, menuHeight: 130 },
  buildWorld(track, kit) {
    return buildOriginalWorld(track, kit);
  },
};
