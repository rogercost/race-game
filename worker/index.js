// Global leaderboard API for PolyDrift.
// GET  /api/leaderboards/:trackId                 -> { entries } (top 10, hasGhost flag)
// POST /api/leaderboards/:trackId                 -> { entries, rank, entry } (optional ghost trace)
// POST /api/leaderboards/:trackId/sync            -> { entries } (idempotent local upload)
// GET  /api/leaderboards/:trackId/:entryId/ghost  -> { entryId, ghost } (saved ghost trace)

const TRACK_IDS = new Set([
  'original',
  'desert',
  'safari',
  'mountains',
  'pine',
  'city',
  'farms',
  'airport',
  'sakura',
  'railway',
  'cyberpunk',
  'paris',
  'autumn',
  'beach',
  'moon',
  'rainy',
  'aztec',
  'christmas',
]);
const MAX_ENTRIES = 10;
const MAX_NAME_LENGTH = 16;
const DEFAULT_NAME = 'Racer';
const MAX_BODY_BYTES = 4 * 1024 * 1024; // room for a full top-10 sync batch with ghost traces
const MAX_TIME_SECONDS = 24 * 60 * 60;
const MAX_GHOST_SAMPLES = 4000;
const ENTRY_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function sanitizeName(raw) {
  const cleaned = String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NAME_LENGTH);
  return cleaned || DEFAULT_NAME;
}

function sanitizeTime(raw) {
  const t = Number(raw);
  if (!Number.isFinite(t) || t <= 0 || t > MAX_TIME_SECONDS) return null;
  return Math.round(t * 1000) / 1000;
}

function sanitizeDate(raw) {
  if (typeof raw === 'string') {
    const ms = Date.parse(raw);
    if (Number.isFinite(ms)) return new Date(ms).toISOString();
  }
  return new Date().toISOString();
}

/** Validate and compact a submitted ghost trace ([t, x, z, heading, progress] rows). */
function sanitizeGhost(raw) {
  if (!Array.isArray(raw)) return null;
  const out = [];
  for (const s of raw.slice(0, MAX_GHOST_SAMPLES)) {
    if (!Array.isArray(s) || s.length < 5) return null;
    const nums = s.slice(0, 5).map(Number);
    if (!nums.every(Number.isFinite)) return null;
    const [t, x, z, heading, progress] = nums;
    if (t < 0 || t > MAX_TIME_SECONDS) return null;
    out.push([
      Math.round(t * 1000) / 1000,
      Math.round(x * 100) / 100,
      Math.round(z * 100) / 100,
      Math.round(heading * 1000) / 1000,
      Math.round(progress * 100) / 100,
    ]);
  }
  return out.length >= 2 ? out : null;
}

function rowToEntry(row) {
  return {
    id: row.id,
    name: row.name,
    time: Number(row.time),
    date: row.date,
    hasGhost: Boolean(row.has_ghost),
  };
}

async function readTop(db, trackId) {
  const { results } = await db
    .prepare(
      "SELECT id, name, time, date, (ghost IS NOT NULL AND ghost != '') AS has_ghost FROM leaderboard_entries WHERE track_id = ? ORDER BY time ASC, date ASC, id ASC LIMIT ?",
    )
    .bind(trackId, MAX_ENTRIES)
    .all();
  return (results || []).map(rowToEntry);
}

async function readJson(request) {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new Error('Body too large');
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON');
  }
}

async function handleList(db, trackId) {
  return json({ entries: await readTop(db, trackId) });
}

async function handleSubmit(request, db, trackId) {
  let body;
  try {
    body = await readJson(request);
  } catch (err) {
    return json({ error: err.message }, 400);
  }
  const time = sanitizeTime(body?.time);
  if (time === null) return json({ error: 'Invalid time' }, 400);
  const name = sanitizeName(body?.name);
  const ghost = sanitizeGhost(body?.ghost);
  const entry = {
    id: crypto.randomUUID(),
    name,
    time,
    date: new Date().toISOString(),
    hasGhost: !!ghost,
  };
  await db
    .prepare(
      'INSERT INTO leaderboard_entries (id, track_id, name, time, date, ghost) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .bind(entry.id, trackId, entry.name, entry.time, entry.date, ghost ? JSON.stringify(ghost) : null)
    .run();
  const entries = await readTop(db, trackId);
  const index = entries.findIndex((e) => e.id === entry.id);
  return json({ entries, entry, rank: index >= 0 ? index + 1 : null });
}

async function handleSync(request, db, trackId) {
  let body;
  try {
    body = await readJson(request);
  } catch (err) {
    return json({ error: err.message }, 400);
  }
  const list = Array.isArray(body?.entries) ? body.entries.slice(0, MAX_ENTRIES) : [];
  const stmts = [];
  for (const raw of list) {
    const time = sanitizeTime(raw?.time);
    if (time === null) continue;
    const id = typeof raw?.id === 'string' && ENTRY_ID_RE.test(raw.id) ? raw.id : crypto.randomUUID();
    const name = sanitizeName(raw?.name);
    const date = sanitizeDate(raw?.date);
    const ghost = sanitizeGhost(raw?.ghost);
    stmts.push(
      db
        .prepare(
          'INSERT OR IGNORE INTO leaderboard_entries (id, track_id, name, time, date, ghost) VALUES (?, ?, ?, ?, ?, ?)',
        )
        .bind(id, trackId, name, time, date, ghost ? JSON.stringify(ghost) : null),
    );
    if (ghost) {
      stmts.push(
        db
          .prepare(
            "UPDATE leaderboard_entries SET ghost = ? WHERE id = ? AND track_id = ? AND (ghost IS NULL OR ghost = '')",
          )
          .bind(JSON.stringify(ghost), id, trackId),
      );
    }
  }
  if (stmts.length > 0) await db.batch(stmts);
  return json({ entries: await readTop(db, trackId) });
}

async function handleGetGhost(db, trackId, entryId) {
  if (!ENTRY_ID_RE.test(entryId)) return json({ error: 'Ghost not found' }, 404);
  const { results } = await db
    .prepare('SELECT ghost FROM leaderboard_entries WHERE id = ? AND track_id = ?')
    .bind(entryId, trackId)
    .all();
  const row = results && results[0];
  if (!row || !row.ghost) return json({ error: 'Ghost not found' }, 404);
  let ghost;
  try {
    ghost = JSON.parse(row.ghost);
  } catch {
    return json({ error: 'Ghost not found' }, 404);
  }
  const clean = sanitizeGhost(ghost);
  if (!clean) return json({ error: 'Ghost not found' }, 404);
  return json({ entryId, ghost: clean });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const parts = url.pathname.split('/').filter(Boolean);

    if (parts[0] !== 'api' || parts[1] !== 'leaderboards') {
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return json({ error: 'Not found' }, 404);
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { allow: 'GET, POST, OPTIONS' } });
    }

    const trackId = parts[2];
    if (!TRACK_IDS.has(trackId)) return json({ error: 'Unknown track' }, 404);

    const db = env.DB;
    if (!db) return json({ error: 'Leaderboard storage unavailable' }, 503);

    if (parts.length === 3) {
      if (request.method === 'GET') return handleList(db, trackId);
      if (request.method === 'POST') return handleSubmit(request, db, trackId);
      return json({ error: 'Method not allowed' }, 405);
    }

    if (parts.length === 4 && parts[3] === 'sync') {
      if (request.method === 'POST') return handleSync(request, db, trackId);
      return json({ error: 'Method not allowed' }, 405);
    }

    if (parts.length === 5 && parts[4] === 'ghost') {
      if (request.method === 'GET') return handleGetGhost(db, trackId, parts[3]);
      return json({ error: 'Method not allowed' }, 405);
    }

    return json({ error: 'Not found' }, 404);
  },
};
