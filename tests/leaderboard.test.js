import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  loadLeaderboard,
  addLeaderboardEntry,
  loadPlayerName,
  savePlayerName,
  sanitizeName,
  rankForTime,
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
