import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS } from '../src/tracks/index.js';
import { THEMES, MENU_THEME, getTrackTheme } from '../src/music/index.js';
import { simulateTheme, VOICE_METHODS } from '../tools/check-music.mjs';
import { MusicKit } from '../src/music/kit.js';

const MELODIC = ['pad', 'keys', 'pluck', 'lead', 'brass', 'whistle', 'bell', 'bass', 'tone'];
const DRUMS = ['kick', 'snare', 'clap', 'hat', 'openHat', 'shaker', 'rim', 'tom', 'crash', 'ride'];

test('every circuit has its own procedural theme module', () => {
  assert.equal(TRACKS.length, 18);
  for (const def of TRACKS) {
    const theme = THEMES[def.id];
    assert.ok(theme, `missing theme for ${def.id}`);
    assert.equal(theme.id, def.id);
    assert.equal(typeof theme.schedule, 'function');
    assert.equal(getTrackTheme(def.id), theme);
  }
  assert.equal(getTrackTheme('does-not-exist'), THEMES.original);
  assert.equal(MENU_THEME.id, 'menu');
});

test('music kit exposes every voice method without constructor shadowing', () => {
  const kit = new MusicKit({}, { duration: 2 }, {});
  for (const method of VOICE_METHODS) {
    assert.equal(typeof kit[method], 'function', `MusicKit.${method} is missing`);
  }
  assert.equal(typeof kit.chord, 'function');
  assert.equal(typeof kit.sequence, 'function');
});

test('menu theme keeps the original chill loop contract', () => {
  assert.equal(MENU_THEME.bpm, 76);
  assert.equal(MENU_THEME.bars, 8);
  const result = simulateTheme(MENU_THEME);
  assert.deepEqual(result.errors, []);
});

test('track themes pass offline scheduling validation and arrangement essentials', () => {
  for (const def of TRACKS) {
    const theme = THEMES[def.id];
    const result = simulateTheme(theme);
    assert.deepEqual(result.errors, [], `${def.id}: ${result.errors.join('; ')}`);
    assert.ok(result.loopSeconds >= 35 && result.loopSeconds <= 140, `${def.id} loop ${result.loopSeconds.toFixed(1)}s`);
    assert.ok(result.hist.bass > 0, `${def.id} has no bass part`);
    assert.ok(MELODIC.some((m) => m !== 'bass' && result.hist[m] > 0), `${def.id} has no melodic/harmonic part`);
    assert.ok(DRUMS.some((m) => result.hist[m] > 0), `${def.id} has no percussion part`);
    assert.ok(result.minMidi >= 12 && result.maxMidi <= 110, `${def.id} MIDI range ${result.minMidi}-${result.maxMidi}`);
  }
});

test('track themes are distinct compositions', () => {
  const bpms = new Set();
  const names = new Set();
  for (const def of TRACKS) {
    const theme = THEMES[def.id];
    bpms.add(theme.bpm);
    names.add(theme.name);
  }
  assert.ok(bpms.size >= 8, `expected varied tempos, got ${[...bpms].join(', ')}`);
  assert.equal(names.size, TRACKS.length, 'each theme should have a unique title');
});
