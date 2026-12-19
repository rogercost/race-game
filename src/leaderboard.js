// Per-track local leaderboards + remembered driver name.
// Stored as { [trackId]: [{ id, name, time, date }, ...] } under one localStorage key.

const STORAGE_KEY = 'coastal-hotlap-leaderboards-v1';
const NAME_KEY = 'coastal-hotlap-name';
const MAX_ENTRIES = 10;
export const MAX_NAME_LENGTH = 16;
export const DEFAULT_NAME = 'Racer';

function memoryStorage() {
  const mem = new Map();
  return {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { mem.set(k, String(v)); },
    removeItem: (k) => { mem.delete(k); },
  };
}

function getStorage() {
  try {
    if (typeof localStorage !== 'undefined') {
      const probe = '__coastal_lb_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage;
    }
  } catch {
    // Private mode / storage disabled — fall back to memory.
  }
  return memoryStorage();
}

export function sanitizeName(raw) {
  const cleaned = String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NAME_LENGTH);
  return cleaned || DEFAULT_NAME;
}

export function loadPlayerName() {
  try {
    const raw = getStorage().getItem(NAME_KEY);
    if (raw === null) return '';
    return sanitizeName(raw) === DEFAULT_NAME && raw.trim() === '' ? '' : String(raw).slice(0, MAX_NAME_LENGTH);
  } catch {
    return '';
  }
}

export function savePlayerName(name) {
  try {
    const raw = String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH);
    getStorage().setItem(NAME_KEY, raw);
    return raw;
  } catch {
    return sanitizeName(name);
  }
}

function validEntry(e) {
  return e && typeof e.name === 'string' && e.name.trim() && Number.isFinite(e.time) && e.time > 0;
}

function sortEntries(entries) {
  return entries
    .slice()
    .sort((a, b) => (a.time - b.time) || (String(a.date || '').localeCompare(String(b.date || ''))));
}

function readAll() {
  try {
    const raw = getStorage().getItem(STORAGE_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    const out = {};
    for (const [trackId, list] of Object.entries(data)) {
      if (!Array.isArray(list)) continue;
      out[trackId] = sortEntries(
        list
          .filter(validEntry)
          .map((e) => ({
            id: typeof e.id === 'string' ? e.id : `${e.name}-${e.time}`,
            name: sanitizeName(e.name),
            time: Math.round(e.time * 1000) / 1000,
            date: typeof e.date === 'string' ? e.date : null,
          })),
      ).slice(0, MAX_ENTRIES);
    }
    return out;
  } catch {
    return {};
  }
}

function writeAll(all) {
  try {
    getStorage().setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore quota / privacy errors.
  }
}

/** Returns the sorted top times (fastest first) for a track. */
export function loadLeaderboard(trackId) {
  const all = readAll();
  return all[trackId] || [];
}

/**
 * Add a run to a track's leaderboard. Returns the new entries (top 10), the
 * 1-based rank of this run (or null when it missed the top 10) and the entry.
 */
export function addLeaderboardEntry(trackId, { name, time, date = null }) {
  const t = Number(time);
  const entry = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name: sanitizeName(name),
    time: Math.round(t * 1000) / 1000,
    date: date || new Date().toISOString(),
  };
  if (!Number.isFinite(entry.time) || entry.time <= 0) {
    return { entries: loadLeaderboard(trackId), rank: null, entry: null };
  }
  const all = readAll();
  const list = sortEntries([...(all[trackId] || []), entry]);
  const index = list.findIndex((e) => e.id === entry.id);
  const rank = index >= 0 ? index + 1 : null;
  all[trackId] = list.slice(0, MAX_ENTRIES);
  writeAll(all);
  return {
    entries: all[trackId],
    rank: rank !== null && rank <= MAX_ENTRIES ? rank : null,
    entry,
  };
}

/** Rank a given time would take among the current entries (1-based). */
export function rankForTime(trackId, time) {
  const entries = loadLeaderboard(trackId);
  let rank = 1;
  for (const e of entries) {
    if (e.time < time) rank++;
  }
  return rank;
}
