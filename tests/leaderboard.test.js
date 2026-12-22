import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  loadLeaderboard,
  addLeaderboardEntry,
  cacheLeaderboard,
  loadPlayerName,
  savePlayerName,
  sanitizeName,
  rankForTime,
  fetchGlobalLeaderboard,
  submitGlobalLeaderboardEntry,
  syncGlobalLeaderboard,
  refreshGlobalLeaderboard,
  validGhost,
  fetchEntryGhost,
  cacheEntryGhost,
  DEFAULT_NAME,
} from '../src/leaderboard.js';

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => map.clear(),
  };
}

beforeEach(() => {
  globalThis.localStorage = makeStorage();
});

test('names are sanitized and persisted', () => {
  assert.equal(sanitizeName('  Alice   B  '), 'Alice B');
  assert.equal(sanitizeName(''), DEFAULT_NAME);
  assert.equal(sanitizeName(null), DEFAULT_NAME);
  assert.equal(sanitizeName('abcdefghijklmnopqrstuvwxyz'), 'abcdefghijklmnop');
  assert.equal(sanitizeName('bad\u0000name'), 'badname');

  assert.equal(loadPlayerName(), '');
  savePlayerName('  Speedy   Sam ');
  assert.equal(loadPlayerName(), 'Speedy Sam');
  savePlayerName('');
  assert.equal(loadPlayerName(), '');
});

test('leaderboard keeps each track separate and sorts fastest first', () => {
  assert.deepEqual(loadLeaderboard('desert'), []);
  addLeaderboardEntry('desert', { name: 'Alice', time: 42.5 });
  addLeaderboardEntry('desert', { name: 'Bob', time: 39.125 });
  addLeaderboardEntry('city', { name: 'Cara', time: 50.0 });
  const desert = loadLeaderboard('desert');
  assert.deepEqual(desert.map((e) => e.name), ['Bob', 'Alice']);
  assert.deepEqual(desert.map((e) => e.time), [39.125, 42.5]);
  assert.deepEqual(loadLeaderboard('city').map((e) => e.name), ['Cara']);
  assert.deepEqual(loadLeaderboard('farms'), []);
});

test('leaderboard returns rank and highlights the new entry; top 10 only', () => {
  const first = addLeaderboardEntry('pine', { name: 'A', time: 50 });
  assert.equal(first.rank, 1);
  const faster = addLeaderboardEntry('pine', { name: 'B', time: 40 });
  assert.equal(faster.rank, 1);
  assert.equal(faster.entry.name, 'B');
  assert.equal(faster.entries[0].id, faster.entry.id);
  const slower = addLeaderboardEntry('pine', { name: 'C', time: 60 });
  assert.equal(slower.rank, 3);

  for (let i = 0; i < 12; i++) addLeaderboardEntry('pine', { name: `P${i}`, time: 30 + i });
  const entries = loadLeaderboard('pine');
  assert.equal(entries.length, 10);
  assert.equal(entries[0].time, 30);
  assert.equal(entries[9].time, 39);

  const missed = addLeaderboardEntry('pine', { name: 'Slow', time: 999 });
  assert.equal(missed.rank, null);
  assert.equal(loadLeaderboard('pine').length, 10);
  assert.equal(rankForTime('pine', 25), 1);
});

test('invalid times are ignored and storage failures are silent', () => {
  assert.equal(addLeaderboardEntry('farms', { name: 'X', time: NaN }).entry, null);
  assert.equal(addLeaderboardEntry('farms', { name: 'X', time: -3 }).entry, null);
  assert.deepEqual(loadLeaderboard('farms'), []);

  globalThis.localStorage = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); },
    removeItem() { throw new Error('denied'); },
  };
  assert.doesNotThrow(() => addLeaderboardEntry('farms', { name: 'X', time: 12 }));
  assert.doesNotThrow(() => loadLeaderboard('farms'));
  assert.doesNotThrow(() => savePlayerName('Y'));
  assert.doesNotThrow(() => loadPlayerName());
});

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() { return data; },
  };
}

test('refreshGlobalLeaderboard fetches, sanitizes, sorts and caches remote entries', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return jsonResponse({
      entries: [
        { id: 'b', name: '  Bob  ', time: 41.23456, date: '2026-01-02T00:00:00.000Z' },
        { id: 'a', name: 'Alice', time: 39.1, date: '2026-01-01T00:00:00.000Z' },
        { id: 'bad', name: 'X', time: -1 },
      ],
    });
  };
  const entries = await refreshGlobalLeaderboard('desert', { fetchImpl });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/leaderboards/desert');
  assert.equal(calls[0].options.method, 'GET');
  assert.deepEqual(entries.map((e) => e.name), ['Alice', 'Bob']);
  assert.deepEqual(entries.map((e) => e.time), [39.1, 41.235]);
  assert.ok(entries.every((e) => e.synced === true));
  const cached = loadLeaderboard('desert');
  assert.deepEqual(cached.map((e) => e.id), ['a', 'b']);
  assert.ok(cached.every((e) => e.synced === true));

  const direct = await fetchGlobalLeaderboard('safari', { fetchImpl });
  assert.equal(calls[1].url, '/api/leaderboards/safari');
  assert.equal(direct[0].name, 'Alice');
});

test('refreshGlobalLeaderboard uploads unsynced local entries via /sync', async () => {
  const legacy = addLeaderboardEntry('city', { name: 'Local', time: 55.5 });
  assert.equal(legacy.entry.synced, false);
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return jsonResponse({
      entries: [
        { id: legacy.entry.id, name: 'Local', time: 55.5, date: legacy.entry.date },
        { id: 'r1', name: 'Remote', time: 48.0, date: '2026-01-03T00:00:00.000Z' },
      ],
    });
  };
  const entries = await refreshGlobalLeaderboard('city', { fetchImpl });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, '/api/leaderboards/city/sync');
  assert.equal(calls[0].options.method, 'POST');
  const body = JSON.parse(calls[0].options.body);
  assert.equal(body.entries.length, 1);
  assert.equal(body.entries[0].id, legacy.entry.id);
  assert.deepEqual(entries.map((e) => e.name), ['Remote', 'Local']);
  assert.ok(loadLeaderboard('city').every((e) => e.synced === true));

  // A follow-up refresh uses GET now that everything is synced.
  const fetchImpl2 = async (url, options) => {
    calls.push({ url, options });
    return jsonResponse({ entries: [] });
  };
  await refreshGlobalLeaderboard('city', { fetchImpl: fetchImpl2 });
  assert.equal(calls[1].url, '/api/leaderboards/city');
  assert.equal(calls[1].options.method, 'GET');
});

test('submitGlobalLeaderboardEntry posts sanitized run and parses rank/entry', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return jsonResponse({
      entries: [{ id: 'e1', name: 'Speedy', time: 38.5, date: '2026-01-04T00:00:00.000Z' }],
      rank: 1,
      entry: { id: 'e1', name: 'Speedy', time: 38.5, date: '2026-01-04T00:00:00.000Z' },
    });
  };
  const result = await submitGlobalLeaderboardEntry('pine', { name: '  Speedy  ', time: 38.5004 }, { fetchImpl });
  assert.equal(calls[0].url, '/api/leaderboards/pine');
  assert.equal(calls[0].options.method, 'POST');
  assert.deepEqual(JSON.parse(calls[0].options.body), { name: 'Speedy', time: 38.5004 });
  assert.equal(result.rank, 1);
  assert.equal(result.entry.id, 'e1');
  assert.equal(result.entries[0].name, 'Speedy');

  await assert.rejects(() => submitGlobalLeaderboardEntry('pine', { name: 'X', time: 1 }, {
    fetchImpl: async () => jsonResponse({ error: 'nope' }, 500),
  }));
});

test('syncGlobalLeaderboard sends only valid entries and cacheLeaderboard keeps top 10', async () => {
  let sent = null;
  const fetchImpl = async (url, options) => {
    sent = JSON.parse(options.body);
    return jsonResponse({
      entries: Array.from({ length: 12 }, (_, i) => ({
        id: `id${i}`, name: `P${i}`, time: 20 + i, date: `2026-01-${String(i + 1).padStart(2, '0')}T00:00:00.000Z`,
      })),
    });
  };
  const entries = await syncGlobalLeaderboard('farms', [
    { id: 'local1', name: ' A ', time: 30, date: '2026-01-01T00:00:00.000Z' },
    { id: 'local2', name: 'B', time: NaN },
  ], { fetchImpl });
  assert.equal(sent.entries.length, 1);
  assert.equal(sent.entries[0].name, 'A');
  assert.equal(entries.length, 10);

  cacheLeaderboard('farms', Array.from({ length: 12 }, (_, i) => ({
    id: `c${i}`, name: `C${i}`, time: 10 + i,
  })));
  assert.equal(loadLeaderboard('farms').length, 10);
});

test('leaderboard entries can carry ghost traces for replay', async () => {
  const ghost = [[0, -76, 96.2, 1.57, 0], [0.5, -70.1, 96.2, 1.57, 6.07], [1, -64.2, 96.3, 1.58, 12.1]];
  assert.equal(validGhost(ghost), true);
  assert.equal(validGhost([[0, 0, 0, 0, 0]]), false);
  assert.equal(validGhost([['a', 0, 0, 0, 0], [1, 0, 0, 0, 0]]), false);

  const added = addLeaderboardEntry('desert', { name: 'Ghosty', time: 41.5, ghost });
  assert.equal(added.entry.hasGhost, true);
  assert.equal(added.entries[0].ghost.length, 3);

  cacheLeaderboard('desert', [
    { id: 'remote-1', name: 'Remote', time: 40, date: '2026-01-01T00:00:00.000Z', hasGhost: true },
  ]);
  let cached = loadLeaderboard('desert');
  const remote = cached.find((e) => e.id === 'remote-1');
  assert.equal(remote.hasGhost, true);
  assert.equal(remote.ghost, undefined);

  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return jsonResponse({ entryId: 'remote-1', ghost });
  };
  const fetched = await fetchEntryGhost('desert', 'remote-1', { fetchImpl });
  assert.equal(calls[0].url, '/api/leaderboards/desert/remote-1/ghost');
  assert.equal(fetched.length, 3);
  assert.equal(cacheEntryGhost('desert', 'remote-1', fetched), true);
  cached = loadLeaderboard('desert');
  assert.equal(cached.find((e) => e.id === 'remote-1').ghost.length, 3);

  await assert.rejects(() => fetchEntryGhost('desert', 'x', {
    fetchImpl: async () => jsonResponse({ error: 'nope' }, 404),
  }));

  let sent = null;
  const submitFetch = async (url, options) => {
    sent = JSON.parse(options.body);
    return jsonResponse({
      entries: [{ id: 'z', name: 'Z', time: 22, hasGhost: true }],
      entry: { id: 'z', name: 'Z', time: 22, hasGhost: true },
      rank: 1,
    });
  };
  const sub = await submitGlobalLeaderboardEntry('desert', { name: 'Z', time: 22, ghost }, { fetchImpl: submitFetch });
  assert.equal(sent.ghost.length, 3);
  assert.equal(sub.entry.hasGhost, true);

  // Re-caching the same board keeps locally held ghost data for the same id.
  cacheLeaderboard('desert', cached);
  assert.equal(loadLeaderboard('desert').find((e) => e.id === 'remote-1').ghost.length, 3);
});
