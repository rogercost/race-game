import original from './original.js';
import desert from './desert.js';
import safari from './safari.js';
import mountains from './mountains.js';
import pine from './pine.js';
import city from './city.js';
import farms from './farms.js';
import airport from './airport.js';

export const TRACKS = [original, desert, safari, mountains, pine, city, farms, airport];
export const TRACK_BY_ID = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
export const DEFAULT_TRACK_ID = 'original';

export function getTrackDef(id) {
  return TRACK_BY_ID[id] || TRACK_BY_ID[DEFAULT_TRACK_ID];
}
