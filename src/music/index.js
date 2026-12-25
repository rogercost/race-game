// Music theme registry. Every circuit gets its own procedural theme;
// the original chill loop remains the menu theme.
import menu from './menu.js';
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

export const MENU_THEME = menu;

export const THEMES = {
  original,
  desert,
  safari,
  mountains,
  pine,
  city,
  farms,
  airport,
  sakura,
  railway,
  cyberpunk,
  paris,
  autumn,
  beach,
  moon,
  rainy,
  aztec,
  christmas,
};

export function getTrackTheme(id) {
  return THEMES[id] || THEMES.original || MENU_THEME;
}
