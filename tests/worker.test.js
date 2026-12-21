import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';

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
      const [id, trackId, name, time, date] = params;
      this.rows.set(id, { id, track_id: trackId, name, time, date });
      return [];
    }
    if (sql.startsWith('INSERT OR IGNORE INTO leaderboard_entries')) {
      const [id, trackId, name, time, date] = params;
      if (!this.rows.has(id)) this.rows.set(id, { id, track_id: trackId, name, time, date });
      return [];
    }
    if (sql.startsWith('SELECT id, name, time, date FROM leaderboard_entries')) {
      const [trackId, limit] = params;
      return [...this.rows.values()]
        .filter((r) => r.track_id === trackId)
        .sort((a, b) => (a.time - b.time)
          || String(a.date).localeCompare(String(b.date))
          || a.id.localeCompare(b.id))
        .slice(0, limit)
        .map(({ id, name, time, date }) => ({ id, name, time, date }));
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
