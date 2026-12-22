// Per-track leaderboards + remembered driver name.
//
// Global leaderboards are served by the Worker's /api/leaderboards/* endpoints
// (backed by D1) so every device sees the same times. Entries are also cached
// under one localStorage key as an offline fallback:
//   { [trackId]: [{ id, name, time, date, synced }, ...] }

const STORAGE_KEY = 'coastal-hotlap-leaderboards-v1';
const NAME_KEY = 'coastal-hotlap-name';
const MAX_ENTRIES = 10;
const API_BASE = '/api/leaderboards';
const REQUEST_TIMEOUT_MS = 6000;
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

/** A ghost trace is an array of [t, x, z, heading, progress] samples. */
export function validGhost(g) {
  if (!Array.isArray(g) || g.length < 2 || g.length > 6000) return false;
  for (const s of g) {
    if (!Array.isArray(s) || s.length < 5) return false;
    for (let i = 0; i < 5; i++) {
      if (!Number.isFinite(Number(s[i]))) return false;
    }
    if (Number(s[0]) < 0) return false;
  }
  return true;
}

function cleanGhost(g) {
  if (!validGhost(g)) return null;
  return g.map((s) => [
    Math.round(Number(s[0]) * 1000) / 1000,
    Math.round(Number(s[1]) * 100) / 100,
    Math.round(Number(s[2]) * 100) / 100,
    Math.round(Number(s[3]) * 1000) / 1000,
    Math.round(Number(s[4]) * 100) / 100,
  ]);
}

function sortEntries(entries) {
  return entries
    .slice()
    .sort((a, b) => (a.time - b.time) || (String(a.date || '').localeCompare(String(b.date || ''))));
}

function cleanEntry(e, { remote = false } = {}) {
  const ghost = cleanGhost(e.ghost);
  const entry = {
    id: typeof e.id === 'string' && e.id ? e.id : `${e.name}-${e.time}`,
    name: sanitizeName(e.name),
    time: Math.round(e.time * 1000) / 1000,
    date: typeof e.date === 'string' ? e.date : null,
    synced: remote || e.synced === true,
    hasGhost: !!ghost || e.hasGhost === true,
  };
  if (ghost) entry.ghost = ghost;
  return entry;
}

function normalizeEntries(list, { remote = false } = {}) {
  if (!Array.isArray(list)) return [];
  return sortEntries(
    list.filter(validEntry).map((e) => cleanEntry(e, { remote })),
  ).slice(0, MAX_ENTRIES);
}

function readAll() {
  try {
    const raw = getStorage().getItem(STORAGE_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    const out = {};
    for (const [trackId, list] of Object.entries(data)) {
      out[trackId] = normalizeEntries(list);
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

/** Returns the sorted top times (fastest first) cached locally for a track. */
export function loadLeaderboard(trackId) {
  const all = readAll();
  return all[trackId] || [];
}

/** Replace the local cache for a track with entries from the global board. */
export function cacheLeaderboard(trackId, entries) {
  if (typeof trackId !== 'string' || !trackId || !Array.isArray(entries)) return;
  const all = readAll();
  // Keep any ghost traces we already have locally for the same entry ids.
  const prev = new Map((all[trackId] || []).filter((e) => e.ghost).map((e) => [e.id, e.ghost]));
  all[trackId] = normalizeEntries(entries, { remote: true }).map((e) => {
    if (e.ghost) return e;
    const g = prev.get(e.id);
    return g ? { ...e, ghost: g, hasGhost: true } : e;
  });
  writeAll(all);
}

/** Attach a fetched ghost trace to a cached entry so replays work offline too. */
export function cacheEntryGhost(trackId, entryId, ghost) {
  const clean = cleanGhost(ghost);
  if (!clean || typeof trackId !== 'string' || typeof entryId !== 'string') return false;
  const all = readAll();
  const list = all[trackId];
  if (!Array.isArray(list)) return false;
  const entry = list.find((e) => e.id === entryId);
  if (!entry) return false;
  entry.ghost = clean;
  entry.hasGhost = true;
  writeAll(all);
  return true;
}

/**
 * Add a run to the local (offline) leaderboard. Returns the new entries (top
 * 10), the 1-based rank of this run (or null when it missed the top 10) and
 * the entry. The entry stays marked unsynced until uploaded to the global API.
 */
export function addLeaderboardEntry(trackId, { name, time, date = null, ghost = null }) {
  const t = Number(time);
  const clean = cleanGhost(ghost);
  const entry = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name: sanitizeName(name),
    time: Math.round(t * 1000) / 1000,
    date: date || new Date().toISOString(),
    synced: false,
    hasGhost: !!clean,
  };
  if (clean) entry.ghost = clean;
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

/** Rank a given time would take among the current cached entries (1-based). */
export function rankForTime(trackId, time) {
  const entries = loadLeaderboard(trackId);
  let rank = 1;
  for (const e of entries) {
    if (e.time < time) rank++;
  }
  return rank;
}

async function requestJson(url, options = {}) {
  const {
    timeoutMs = REQUEST_TIMEOUT_MS,
    fetchImpl = globalThis.fetch,
    headers = {},
    ...fetchOptions
  } = options;
  if (typeof fetchImpl !== 'function') throw new Error('fetch unavailable');
  let controller = null;
  let timer = null;
  if (typeof AbortController !== 'undefined') {
    controller = new AbortController();
    timer = setTimeout(() => controller.abort(), timeoutMs);
  }
  try {
    const response = await fetchImpl(url, {
      ...fetchOptions,
      headers: {
        accept: 'application/json',
        ...(fetchOptions.body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...headers,
      },
      signal: controller ? controller.signal : fetchOptions.signal,
    });
    if (!response || !response.ok) {
      throw new Error(`Leaderboard request failed (${response ? response.status : 'no response'})`);
    }
    return await response.json();
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

/** Fetch the global top-10 leaderboard for a track from the Worker API. */
export async function fetchGlobalLeaderboard(trackId, options = {}) {
  const data = await requestJson(`${API_BASE}/${encodeURIComponent(trackId)}`, {
    ...options,
    method: 'GET',
  });
  if (!data || !Array.isArray(data.entries)) throw new Error('Invalid leaderboard response');
  return normalizeEntries(data.entries, { remote: true });
}

/** Upload one finished lap to the global leaderboard (optionally with its ghost). */
export async function submitGlobalLeaderboardEntry(trackId, { name, time, ghost = null }, options = {}) {
  const body = { name: sanitizeName(name), time: Number(time) };
  const clean = cleanGhost(ghost);
  if (clean) body.ghost = clean;
  const data = await requestJson(`${API_BASE}/${encodeURIComponent(trackId)}`, {
    ...options,
    method: 'POST',
    body: JSON.stringify(body),
  });
  if (!data || !Array.isArray(data.entries)) throw new Error('Invalid leaderboard response');
  const rank = Number.isInteger(data.rank) && data.rank > 0 && data.rank <= MAX_ENTRIES
    ? data.rank
    : null;
  return {
    entries: normalizeEntries(data.entries, { remote: true }),
    rank,
    entry: data.entry && validEntry(data.entry) ? cleanEntry(data.entry, { remote: true }) : null,
  };
}

/** Fetch one leaderboard entry's saved ghost trace (used to watch / race ghosts). */
export async function fetchEntryGhost(trackId, entryId, options = {}) {
  const data = await requestJson(
    `${API_BASE}/${encodeURIComponent(trackId)}/${encodeURIComponent(entryId)}/ghost`,
    { ...options, method: 'GET' },
  );
  const ghost = cleanGhost(data?.ghost);
  if (!ghost) throw new Error('Invalid ghost response');
  return ghost;
}

/** Upload local-only entries (legacy or made while offline) without duplicating them. */
export async function syncGlobalLeaderboard(trackId, entries, options = {}) {
  const payload = (Array.isArray(entries) ? entries : [])
    .filter(validEntry)
    .slice(0, MAX_ENTRIES)
    .map((e) => {
      const out = {
        id: e.id,
        name: sanitizeName(e.name),
        time: Math.round(Number(e.time) * 1000) / 1000,
        date: e.date,
      };
      const g = cleanGhost(e.ghost);
      if (g) out.ghost = g;
      return out;
    });
  const data = await requestJson(`${API_BASE}/${encodeURIComponent(trackId)}/sync`, {
    ...options,
    method: 'POST',
    body: JSON.stringify({ entries: payload }),
  });
  if (!data || !Array.isArray(data.entries)) throw new Error('Invalid leaderboard response');
  return normalizeEntries(data.entries, { remote: true });
}

/**
 * Fetch the latest global leaderboard and update the local cache. Any unsynced
 * local entries are uploaded first so existing/offline times are preserved.
 */
export async function refreshGlobalLeaderboard(trackId, options = {}) {
  const pending = loadLeaderboard(trackId).filter((e) => !e.synced);
  const entries = pending.length > 0
    ? await syncGlobalLeaderboard(trackId, pending, options)
    : await fetchGlobalLeaderboard(trackId, options);
  cacheLeaderboard(trackId, entries);
  return entries;
}
