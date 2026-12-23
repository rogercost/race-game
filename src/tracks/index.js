import original from './original.js';
import desert from './desert.js';
import safari from './safari.js';
import mountains from './mountains.js';
import pine from './pine.js';
import city from './city.js';
import farms from './farms.js';
import airport from './airport.js';
import sakura from './sakura.js';
import railway from './railway.js';
import cyberpunk from './cyberpunk.js';
import paris from './paris.js';
import autumn from './autumn.js';
import beach from './beach.js';
import moon from './moon.js';
import rainy from './rainy.js';
import aztec from './aztec.js';
import christmas from './christmas.js';

export const TRACK_TABS = [
  { id: 'original', label: 'Original Maps' },
  { id: 'drop1', label: 'Drop 1' },
];

export const TRACKS = [
  original, desert, safari, mountains, pine, city, farms, airport,
  sakura, railway, cyberpunk, paris, autumn, beach, moon, rainy, aztec, christmas,
];
export const TRACK_BY_ID = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
export const DEFAULT_TRACK_ID = 'original';

export function getTrackCollection(def) {
  return def?.collection === 'drop1' ? 'drop1' : 'original';
}

export function getTrackDef(id) {
  return TRACK_BY_ID[id] || TRACK_BY_ID[DEFAULT_TRACK_ID];
}
