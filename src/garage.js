// Garage catalog, car appearance (paint / livery) persistence and helpers.
//
// Saved under one localStorage key:
//   { selected: carId, looks: { [carId]: { color, accent, design } } }

export const GARAGE_STORAGE_KEY = 'polydrift-garage-v1';
export const DEFAULT_CAR_ID = 'original';

export const DESIGNS = [
  { id: 'clean', name: 'Clean', note: 'Single-color paint' },
  { id: 'stripes', name: 'Racing Stripes', note: 'Twin hood & roof stripes' },
  { id: 'side', name: 'Side Stripe', note: 'Body-side accent blade' },
  { id: 'twotone', name: 'Two-Tone', note: 'Accent roof & trim' },
];

export const BODY_SWATCHES = [
  '#d8ebe7', // pale mint (original)
  '#f3f5f4', // pearl white
  '#8d9499', // gunmetal gray
  '#1f2a38', // midnight blue
  '#e85c48', // coral
  '#f2b84b', // sun yellow
  '#2f9bb3', // ocean teal
  '#2f8f5b', // racing green
  '#7b4fc9', // violet
  '#e85ca8', // hot pink
];

export const ACCENT_SWATCHES = [
  '#e85c48', // coral
  '#ff2d45', // neon red
  '#f4bb4c', // gold
  '#2f9bb3', // teal
  '#f4f5f3', // white
  '#161b20', // carbon black
  '#2f8f5b', // green
  '#7b4fc9', // violet
];

// Side-profile thumbnail markup for each car card. `{body}`, `{accent}`, `{shade}`
// and `{glow}` tokens are replaced with the current look colors by carCardSvg().
const CAR_ART = {
  original: `
    <polygon points="8,49 12,41 28,36 50,26 82,22 112,27 143,35 153,44 152,52 138,56 24,56 10,53" fill="{body}" stroke="{shade}" stroke-width="1"/>
    <polygon points="50,27 82,22 104,26 96,36 44,37" fill="#1b2126"/>
    <polygon points="84,22.5 106,26.5 111,33 92,34" fill="#26323a"/>
    <polygon points="109,29 142,36 134,38 106,35" fill="{shade}"/>
    <rect x="26" y="39" width="6" height="4" fill="#e3e8e6"/>
    <rect x="10" y="45" width="10" height="4" fill="{accent}"/>
    <polygon points="132,31 156,30 155,34 134,35" fill="{accent}"/>
    <circle cx="45" cy="55" r="10" fill="#14171b"/><circle cx="45" cy="55" r="5.6" fill="#b9bfbe"/>
    <circle cx="124" cy="55" r="10" fill="#14171b"/><circle cx="124" cy="55" r="5.6" fill="#b9bfbe"/>
  `,
  wedge: `
    <polygon points="7,50 10,42 22,37 52,34 70,15 118,15 136,33 153,37 155,49 148,55 16,55 8,52" fill="{body}" stroke="{shade}" stroke-width="1"/>
    <polygon points="53,35 71,18 91,18 91,35" fill="#45a9be"/>
    <polygon points="96,18 116,18 130,32 96,35" fill="#3d9fb3"/>
    <rect x="91.5" y="17" width="4" height="19" fill="{body}"/>
    <polygon points="70,15 118,15 121,19 68,19" fill="{shade}"/>
    <polygon points="60,30 66,25 70,25 64,30" fill="{accent}"/>
    <polygon points="71,30 77,25 81,25 75,30" fill="{accent}"/>
    <rect x="9" y="43" width="9" height="5" fill="#1a2024"/>
    <circle cx="18" cy="45.5" r="3.3" fill="#f2f5ee"/><circle cx="18" cy="45.5" r="1.6" fill="#c9d2cd"/>
    <rect x="7" y="49" width="24" height="4" fill="#20272c"/>
    <polygon points="132,32 153,35 150,40 130,37" fill="{shade}"/>
    <polygon points="120,58 155,55 154,60 120,61" fill="#20272c"/>
    <circle cx="44" cy="55" r="10.8" fill="#171b1f"/><circle cx="44" cy="55" r="5.6" fill="#858d92"/>
    <circle cx="126" cy="55" r="10.8" fill="#171b1f"/><circle cx="126" cy="55" r="5.6" fill="#858d92"/>
  `,
  supercar: `
    <polygon points="6,52 10,44 26,39 58,35 78,21 100,18 119,21 131,35 150,39 156,49 150,55 18,56 8,55" fill="{body}" stroke="{shade}" stroke-width="1"/>
    <polygon points="78,22 100,18.5 116,21 110,33 72,34" fill="#171c20"/>
    <polygon points="82,22.5 96,20 100,31 87,32" fill="#2f4049"/>
    <polygon points="113,23 126,34 112,33" fill="#212a30"/>
    <polygon points="60,35 66,31 70,36 63,37" fill="#161b1f"/>
    <polygon points="8,49 18,46 22,52 10,53" fill="#161b1f"/>
    <polygon points="25,44 37,40 38,45 27,48" fill="#161b1f"/>
    <rect x="7" y="51" width="26" height="3.4" fill="#14181c"/>
    <polygon points="10,39 15,39 17,42 11,42" fill="#e9edf0"/>
    <polygon points="128,52 157,52 154,57 126,57" fill="#161b1f"/>
    <polygon points="136,22 155,18 156,23 137,27" fill="{glow}" stroke="#171c20" stroke-width="1.6"/>
    <rect x="132" y="25" width="3.4" height="13" fill="#171c20"/>
    <rect x="145" y="23" width="3.4" height="12" fill="#171c20"/>
    <circle cx="44" cy="56" r="10.6" fill="#0f1215"/><circle cx="44" cy="56" r="5.4" fill="#242b31" stroke="#8b959c" stroke-width="1.2"/>
    <circle cx="127" cy="56" r="10.6" fill="#0f1215"/><circle cx="127" cy="56" r="5.4" fill="#242b31" stroke="#8b959c" stroke-width="1.2"/>
  `,
  hyper: `
    <polygon points="5,54 10,47 22,43 56,39 78,24 104,19 124,23 137,38 153,42 158,51 152,57 18,58 7,57" fill="{body}" stroke="{shade}" stroke-width="1"/>
    <polygon points="78,25 103,20 121,23 112,35 71,36" fill="#182730"/>
    <polygon points="83,26 98,22 102,33 87,34" fill="#405a68"/>
    <polygon points="76,26 92,21 82,35 68,36" fill="#2a3e4a"/>
    <polygon points="60,41 70,38 78,42 64,45" fill="#eef4f2"/>
    <polygon points="8,52 30,49 36,56 10,57" fill="#161b20"/>
    <polygon points="24,45 44,40 57,41 40,47" fill="#161b20"/>
    <polygon points="136,42 156,46 153,50 134,46" fill="#b5372c"/>
    <rect x="24" y="48" width="50" height="2.5" fill="{accent}"/>
    <circle cx="45" cy="57" r="11" fill="#111418"/><circle cx="45" cy="57" r="6" fill="#9fa8b0"/><circle cx="45" cy="57" r="2.2" fill="#3b444c"/>
    <circle cx="128" cy="57" r="11" fill="#111418"/><circle cx="128" cy="57" r="6" fill="#9fa8b0"/><circle cx="128" cy="57" r="2.2" fill="#3b444c"/>
  `,
};

export const CAR_CATALOG = [
  {
    id: 'original',
    name: 'Coastal Coupe',
    tagline: 'Original retro wedge',
    defaultLook: { color: '#d8ebe7', accent: '#e85c48', design: 'clean' },
  },
  {
    id: 'wedge',
    name: 'Apex 80',
    tagline: 'Boxy ’80s rally hatch',
    defaultLook: { color: '#8d9499', accent: '#4c545a', design: 'stripes' },
  },
  {
    id: 'supercar',
    name: 'Blackwing GT',
    tagline: 'Long-hood grand tourer',
    defaultLook: { color: '#f3f5f4', accent: '#161b20', design: 'clean' },
  },
  {
    id: 'hyper',
    name: 'Crimson Proto',
    tagline: 'Low-slung hypercar concept',
    defaultLook: { color: '#a32a36', accent: '#e8edf0', design: 'clean' },
  },
];

export const CAR_BY_ID = Object.fromEntries(CAR_CATALOG.map((c) => [c.id, c]));
const DESIGN_IDS = new Set(DESIGNS.map((d) => d.id));

export function carCardSvg(carId, look) {
  const art = CAR_ART[carId] || CAR_ART.original;
  const colors = normalizeLook(carId, look);
  const dark = shadeHex(colors.color, -0.22);
  return `<svg class="car-card-art" viewBox="0 0 160 70" role="img" aria-hidden="true">${art
    .replaceAll('{body}', colors.color)
    .replaceAll('{accent}', colors.accent)
    .replaceAll('{shade}', dark)
    .replaceAll('{glow}', colors.accent)}</svg>`;
}

/** Shift a #rrggbb color's HSL lightness by a delta (-1..1). */
export function shadeHex(hex, delta) {
  const c = normalizeHex(hex, '#808080');
  const r = parseInt(c.slice(1, 3), 16) / 255;
  const g = parseInt(c.slice(3, 5), 16) / 255;
  const b = parseInt(c.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  const l2 = Math.min(1, Math.max(0, l + delta));
  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  let r2 = l2;
  let g2 = l2;
  let b2 = l2;
  if (s !== 0) {
    const q = l2 < 0.5 ? l2 * (1 + s) : l2 + s - l2 * s;
    const p = 2 * l2 - q;
    r2 = hue2rgb(p, q, h + 1 / 3);
    g2 = hue2rgb(p, q, h);
    b2 = hue2rgb(p, q, h - 1 / 3);
  }
  const toByte = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0');
  return `#${toByte(r2)}${toByte(g2)}${toByte(b2)}`;
}

export function normalizeHex(value, fallback = '#808080') {
  if (typeof value !== 'string') return fallback;
  let v = value.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(v)) {
    v = `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  }
  return /^#[0-9a-f]{6}$/.test(v) ? v : fallback;
}

export function defaultLookFor(carId) {
  const car = CAR_BY_ID[carId] || CAR_BY_ID[DEFAULT_CAR_ID];
  return { ...car.defaultLook };
}

export function normalizeDesign(id, fallback = 'clean') {
  return DESIGN_IDS.has(id) ? id : fallback;
}

export function normalizeLook(carId, look) {
  const def = defaultLookFor(carId);
  const src = look && typeof look === 'object' ? look : {};
  return {
    color: normalizeHex(src.color, def.color),
    accent: normalizeHex(src.accent, def.accent),
    design: normalizeDesign(src.design, def.design),
  };
}

export function defaultGarage() {
  const looks = {};
  for (const car of CAR_CATALOG) looks[car.id] = { ...car.defaultLook };
  return { selected: DEFAULT_CAR_ID, looks };
}

export function normalizeGarage(data) {
  const out = defaultGarage();
  if (!data || typeof data !== 'object') return out;
  if (typeof data.selected === 'string' && CAR_BY_ID[data.selected]) {
    out.selected = data.selected;
  }
  const looks = data.looks && typeof data.looks === 'object' ? data.looks : {};
  for (const car of CAR_CATALOG) {
    out.looks[car.id] = normalizeLook(car.id, looks[car.id]);
  }
  return out;
}

function memoryStorage() {
  const mem = new Map();
  return {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { mem.set(k, String(v)); },
    removeItem: (k) => { mem.delete(k); },
  };
}

let fallbackStorage = null;
function getStorage() {
  try {
    if (typeof localStorage !== 'undefined') {
      const probe = '__polydrift_garage_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage;
    }
  } catch {
    // Private mode / storage disabled — fall back to memory.
  }
  if (!fallbackStorage) fallbackStorage = memoryStorage();
  return fallbackStorage;
}

export function loadGarage() {
  try {
    const raw = getStorage().getItem(GARAGE_STORAGE_KEY);
    if (!raw) return defaultGarage();
    return normalizeGarage(JSON.parse(raw));
  } catch {
    return defaultGarage();
  }
}

export function saveGarage(garage) {
  const clean = normalizeGarage(garage);
  try {
    getStorage().setItem(GARAGE_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Ignore quota / privacy errors.
  }
  return clean;
}

/**
 * Where a new run would place (1-based) on a leaderboard. Equal times rank after
 * existing entries, matching the server's time-then-date ordering.
 */
export function placementForTime(entries, time) {
  const t = Number(time);
  if (!Number.isFinite(t)) return 1;
  const list = Array.isArray(entries) ? entries : [];
  let rank = 1;
  for (const e of list) {
    if (Number.isFinite(Number(e?.time)) && Number(e.time) <= t) rank++;
  }
  return rank;
}
