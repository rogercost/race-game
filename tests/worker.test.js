import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import { TRACKS } from '../src/tracks/index.js';

class FakeStatement {
  constructor(db, sql, params = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }

  bind(...params) {
    return new FakeStatement(this.db, this.sql, params);
  }

  async run() {
    this.db.run(this.sql, this.params);
    return { success: true };
  }

  async all() {
    return { results: this.db.run(this.sql, this.params) };
  }
}

class FakeD1 {
  constructor() {
    this.rows = new Map();
  }

  prepare(sql) {
    return new FakeStatement(this, sql);
  }

  async batch(statements) {
    for (const statement of statements) await statement.run();
  }

  run(sql, params) {
    if (sql.startsWith('INSERT INTO leaderboard_entries')) {
      const [id, trackId, name, time, date, ghost = null] = params;
      this.rows.set(id, { id, track_id: trackId, name, time, date, ghost });
      return [];
    }
    if (sql.startsWith('INSERT OR IGNORE INTO leaderboard_entries')) {
      const [id, trackId, name, time, date, ghost = null] = params;
      if (!this.rows.has(id)) this.rows.set(id, { id, track_id: trackId, name, time, date, ghost });
      return [];
    }
    if (sql.startsWith('UPDATE leaderboard_entries SET ghost = ?')) {
      const [ghost, id, trackId] = params;
      const row = this.rows.get(id);
      if (row && row.track_id === trackId && !row.ghost) row.ghost = ghost;
      return [];
    }
    if (sql.startsWith('SELECT id, name, time, date,') && sql.includes('has_ghost')) {
      const [trackId, limit] = params;
      return [...this.rows.values()]
        .filter((r) => r.track_id === trackId)
        .sort((a, b) => (a.time - b.time)
          || String(a.date).localeCompare(String(b.date))
          || a.id.localeCompare(b.id))
        .slice(0, limit)
        .map(({ id, name, time, date, ghost }) => ({ id, name, time, date, has_ghost: ghost ? 1 : 0 }));
    }
    if (sql.startsWith('SELECT ghost FROM leaderboard_entries WHERE id = ? AND track_id = ?')) {
      const [entryId, trackId] = params;
      const row = this.rows.get(entryId);
      return row && row.track_id === trackId ? [{ ghost: row.ghost ?? null }] : [];
    }
    throw new Error(`Unexpected SQL: ${sql}`);
  }
}

function call(db, path, init = {}) {
  const request = new Request(`https://example.com${path}`, init);
  return worker.fetch(request, { DB: db });
}

test('worker lists, submits, sorts and caps global leaderboard entries', async () => {
  const db = new FakeD1();
  let res = await call(db, '/api/leaderboards/desert');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { entries: [] });

  for (let i = 0; i < 12; i++) {
    res = await call(db, '/api/leaderboards/desert', {
      method: 'POST',
      body: JSON.stringify({ name: ` Driver ${i} `, time: 30 + i }),
    });
    assert.equal(res.status, 200);
  }
  res = await call(db, '/api/leaderboards/desert');
  const { entries } = await res.json();
  assert.equal(entries.length, 10);
  assert.equal(entries[0].name, 'Driver 0');
  assert.equal(entries[0].time, 30);
  assert.equal(entries[9].time, 39);
});

test('worker accepts every registered track, including Drop 1 maps', async () => {
  const db = new FakeD1();
  for (const { id } of TRACKS) {
    let res = await call(db, `/api/leaderboards/${id}`);
    assert.equal(res.status, 200, `${id} list should be allowed`);
    assert.deepEqual(await res.json(), { entries: [] });

    res = await call(db, `/api/leaderboards/${id}`, {
      method: 'POST',
      body: JSON.stringify({ name: 'Tester', time: 42 }),
    });
    assert.equal(res.status, 200, `${id} submit should be allowed`);
    assert.equal(db.rows.get((await res.json()).entry.id).track_id, id);
  }
});

test('worker returns rank and highlights entry, ignores invalid input', async () => {
  const db = new FakeD1();
  await call(db, '/api/leaderboards/city', {
    method: 'POST',
    body: JSON.stringify({ name: 'Slow', time: 60 }),
  });
  let res = await call(db, '/api/leaderboards/city', {
    method: 'POST',
    body: JSON.stringify({ name: 'A'.repeat(40), time: 40.1234 }),
  });
  const body = await res.json();
  assert.equal(body.rank, 1);
  assert.equal(body.entry.name, 'A'.repeat(16));
  assert.equal(body.entry.time, 40.123);
  assert.equal(body.entries[0].id, body.entry.id);

  for (let i = 0; i < 9; i++) {
    await call(db, '/api/leaderboards/city', {
      method: 'POST',
      body: JSON.stringify({ name: `Racer ${i}`, time: 30 + i }),
    });
  }
  res = await call(db, '/api/leaderboards/city', {
    method: 'POST',
    body: JSON.stringify({ name: 'Too slow', time: 999 }),
  });
  const last = await res.json();
  assert.equal(last.rank, null);
  assert.equal(last.entries.length, 10);

  for (const bad of [
    { name: 'X', time: 0 },
    { name: 'X', time: -5 },
    { name: 'X', time: 'fast' },
  ]) {
    res = await call(db, '/api/leaderboards/city', { method: 'POST', body: JSON.stringify(bad) });
    assert.equal(res.status, 400);
  }
  res = await call(db, '/api/leaderboards/city', { method: 'POST', body: '{oops' });
  assert.equal(res.status, 400);
  res = await call(db, '/api/leaderboards/unknown');
  assert.equal(res.status, 404);
  res = await call(db, '/api/leaderboards/city', { method: 'DELETE' });
  assert.equal(res.status, 405);
  res = await call(db, '/api/nope');
  assert.equal(res.status, 404);
});

test('worker stores ghost traces, flags entries and serves them for replay', async () => {
  const db = new FakeD1();
  const ghost = [[0, -76, 96.2, 1.57, 0], [1.5, -70, 96.2, 1.57, 6], [3, -64, 96.3, 1.58, 12]];
  let res = await call(db, '/api/leaderboards/original', {
    method: 'POST',
    body: JSON.stringify({ name: 'Ghost Racer', time: 45.5, ghost }),
  });
  let body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.entry.hasGhost, true);
  assert.equal(body.entries[0].hasGhost, true);
  const id = body.entry.id;

  res = await call(db, `/api/leaderboards/original/${id}/ghost`);
  assert.equal(res.status, 200);
  const ghostBody = await res.json();
  assert.equal(ghostBody.entryId, id);
  assert.deepEqual(ghostBody.ghost[0], [0, -76, 96.2, 1.57, 0]);
  assert.equal(ghostBody.ghost.length, 3);

  // Entry without a ghost still works via the normal endpoint.
  res = await call(db, '/api/leaderboards/original', {
    method: 'POST',
    body: JSON.stringify({ name: 'No Ghost', time: 50 }),
  });
  body = await res.json();
  assert.equal(body.entry.hasGhost, false);
  res = await call(db, `/api/leaderboards/original/${body.entry.id}/ghost`);
  assert.equal(res.status, 404);

  // Invalid ghost payloads are ignored rather than breaking the submission.
  res = await call(db, '/api/leaderboards/original', {
    method: 'POST',
    body: JSON.stringify({ name: 'Bad Ghost', time: 55, ghost: [['nope']] }),
  });
  body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.entry.hasGhost, false);

  // Sync accepts a ghost and backfills an existing local id.
  const syncGhost = [[0, 0, 0, 0, 0], [2, 5, 5, 0.5, 10]];
  res = await call(db, '/api/leaderboards/pine/sync', {
    method: 'POST',
    body: JSON.stringify({
      entries: [{ id: 'local-ghost', name: 'Offline', time: 47, date: '2026-01-01T00:00:00.000Z', ghost: syncGhost }],
    }),
  });
  body = await res.json();
  assert.equal(body.entries[0].id, 'local-ghost');
  assert.equal(body.entries[0].hasGhost, true);
  res = await call(db, '/api/leaderboards/pine/local-ghost/ghost');
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ghost.length, 2);

  res = await call(db, '/api/leaderboards/original/not%20valid/ghost');
  assert.equal(res.status, 404);
  res = await call(db, `/api/leaderboards/original/${id}/ghost`, { method: 'POST' });
  assert.equal(res.status, 405);
});

test('worker sync accepts a full top-10 batch of ghost traces', async () => {
  const db = new FakeD1();
  // Match the compacted 10 Hz ghost size (~10-12 KB each), so the batch is >64 KB.
  const ghost = Array.from({ length: 330 }, (_, i) => [
    i / 10,
    Math.round((-100 + i * 0.5) * 100) / 100,
    Math.round((25.25 + i * 0.25) * 100) / 100,
    1.234,
    i * 3.5,
  ]);
  const entries = Array.from({ length: 10 }, (_, i) => ({
    id: `local-${i}`,
    name: `Racer ${i}`,
    time: 30 + i,
    date: `2026-01-0${(i % 9) + 1}T00:00:00.000Z`,
    ghost,
  }));
  const payload = JSON.stringify({ entries });
  assert.ok(payload.length > 65536, 'test payload exceeds the old 64 KB limit');

  const res = await call(db, '/api/leaderboards/beach/sync', { method: 'POST', body: payload });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.entries.length, 10);
  assert.ok(body.entries.every((e) => e.hasGhost));

  const ghostRes = await call(db, '/api/leaderboards/beach/local-0/ghost');
  assert.equal(ghostRes.status, 200);
  assert.equal((await ghostRes.json()).ghost.length, 330);
});

test('worker sync is idempotent and keeps client ids', async () => {
  const db = new FakeD1();
  const payload = {
    entries: [
      { id: 'local-1', name: 'Alice', time: 42.5, date: '2026-01-01T00:00:00.000Z' },
      { id: 'local-2', name: 'Bob', time: 39.1, date: '2026-01-02T00:00:00.000Z' },
      { id: 'local-3', name: 'Bad', time: -1 },
    ],
  };
  let res = await call(db, '/api/leaderboards/pine/sync', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  assert.equal(res.status, 200);
  let body = await res.json();
  assert.deepEqual(body.entries.map((e) => e.id), ['local-2', 'local-1']);

  res = await call(db, '/api/leaderboards/pine/sync', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  body = await res.json();
  assert.equal(body.entries.length, 2);
  assert.equal(db.rows.size, 2);
});
