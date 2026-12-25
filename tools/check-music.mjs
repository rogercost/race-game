#!/usr/bin/env node
// Smoke-check procedural music themes without a browser.
// Usage: node tools/check-music.mjs --all
//        node tools/check-music.mjs desert cyberpunk
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TRACKS } from '../src/tracks/index.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MUSIC_DIR = path.resolve(HERE, '../src/music');

export const VOICE_METHODS = [
  'tone', 'pad', 'keys', 'pluck', 'lead', 'brass', 'whistle', 'bell', 'bass',
  'kick', 'snare', 'clap', 'hat', 'openHat', 'shaker', 'rim', 'tom', 'crash', 'ride',
  'noise', 'riser', 'sparkle',
];

export function createMockKit(log) {
  const kit = {};
  for (const name of VOICE_METHODS) {
    kit[name] = (t, ...args) => {
      log.push({ method: name, t, args });
    };
  }
  kit.chord = (t, notes, opts = {}) => {
    const { voice = 'keys', ...rest } = opts;
    if (!Array.isArray(notes) || typeof kit[voice] !== 'function') return;
    for (const m of notes) if (Number.isFinite(m)) kit[voice](t, m, rest);
  };
  kit.sequence = (t, notes, opts = {}) => {
    const { voice = 'pluck', spacing = 0.08, ...rest } = opts;
    if (!Array.isArray(notes) || typeof kit[voice] !== 'function') return;
    notes.forEach((m, i) => {
      if (Number.isFinite(m)) kit[voice](t + i * spacing, m, rest);
    });
  };
  return kit;
}

const isObj = (v) => v !== null && typeof v === 'object';
const finite = (v) => typeof v === 'number' && Number.isFinite(v);

function checkOpts(opts, where, errors, warnings) {
  if (opts === undefined) return;
  if (!isObj(opts)) {
    errors.push(`${where}: options must be an object`);
    return;
  }
  if ('gain' in opts) {
    if (!finite(opts.gain) || opts.gain <= 0) errors.push(`${where}: invalid gain ${opts.gain}`);
    else if (opts.gain > 0.6) errors.push(`${where}: gain ${opts.gain} is too hot (> 0.6)`);
    else if (opts.gain > 0.3) warnings.push(`${where}: high gain ${opts.gain}`);
  }
  if ('pan' in opts && (!finite(opts.pan) || opts.pan < -1 || opts.pan > 1)) {
    errors.push(`${where}: pan ${opts.pan} outside -1..1`);
  }
  for (const key of ['dur', 'decay', 'attack', 'release', 'spacing', 'cutoff', 'cutoffEnd', 'q', 'freq', 'freqEnd']) {
    if (key in opts && (!finite(opts[key]) || opts[key] < 0)) {
      errors.push(`${where}: invalid ${key}=${opts[key]}`);
    }
  }
  if ('frequency' in opts && (!finite(opts.frequency) || opts.frequency < 0)) {
    errors.push(`${where}: invalid frequency`);
  }
}

export function simulateTheme(theme) {
  const errors = [];
  const warnings = [];
  if (!isObj(theme)) return { errors: ['theme must export an object'], warnings, log: [] };
  if (typeof theme.schedule !== 'function') errors.push('missing schedule(kit, step, time, info) function');

  const bpm = Number(theme.bpm);
  if (!finite(bpm) || bpm < 50 || bpm > 200) errors.push(`bpm ${theme.bpm} must be 50..200`);
  const stepsPerBar = Number(theme.stepsPerBar ?? 16);
  if (!Number.isInteger(stepsPerBar) || stepsPerBar < 4 || stepsPerBar > 32) {
    errors.push(`stepsPerBar ${theme.stepsPerBar} must be an integer 4..32`);
  }
  const bars = Number(theme.bars ?? 8);
  if (!Number.isInteger(bars) || bars < 2 || bars > 128) errors.push(`bars ${theme.bars} must be an integer 2..128`);
  const swing = Number(theme.swing ?? 0);
  if (!finite(swing) || swing < 0 || swing > 0.5) errors.push(`swing ${theme.swing} must be 0..0.5`);
  if (theme.filterHz !== undefined && (!finite(theme.filterHz) || theme.filterHz < 500 || theme.filterHz > 16000)) {
    errors.push(`filterHz ${theme.filterHz} must be 500..16000`);
  }
  if (theme.volume !== undefined && (!finite(theme.volume) || theme.volume <= 0 || theme.volume > 1.5)) {
    errors.push(`volume ${theme.volume} must be 0..1.5`);
  }
  if (typeof theme.schedule !== 'function' || errors.length) {
    return { errors, warnings, log: [], bpm, bars, stepsPerBar, loopSeconds: 0 };
  }

  const stepDur = 240 / (bpm * stepsPerBar);
  const totalSteps = bars * stepsPerBar;
  const loopSeconds = stepDur * totalSteps;
  const log = [];
  const kit = createMockKit(log);
  let t = 1;
  for (let pass = 0; pass < 2 && errors.length < 12; pass++) {
    for (let step = 0; step < totalSteps && errors.length < 12; step++) {
      const info = {
        step,
        local: step % stepsPerBar,
        bar: Math.floor(step / stepsPerBar),
        bars,
        stepsPerBar,
        stepDur,
        bpm,
        swing,
      };
      const swung = t + (step % 2 === 1 ? swing * stepDur : 0);
      try {
        theme.schedule(kit, step, swung, info);
      } catch (err) {
        errors.push(`step ${step}: ${err?.message || err}`);
        break;
      }
      t += stepDur;
    }
  }

  const hist = {};
  let minMidi = Infinity;
  let maxMidi = -Infinity;
  const drumCalls = [];
  let firstLoopCalls = 0;
  const loopEnd = 1 + loopSeconds;

  for (const call of log) {
    const { method, t: ct, args } = call;
    const where = `${method}@${finite(ct) ? ct.toFixed(2) : ct}s`;
    if (!finite(ct)) {
      errors.push(`${where}: non-finite start time`);
      continue;
    }
    if (ct < 0.9 || ct > 1 + loopSeconds * 2 + 12) warnings.push(`${where}: unusual start time`);
    if (ct < loopEnd) firstLoopCalls++;
    hist[method] = (hist[method] || 0) + 1;

    if (method === 'pad') {
      const [dur, notes, opts] = args;
      if (!finite(dur) || dur <= 0.1 || dur > 30) errors.push(`${where}: bad pad duration ${dur}`);
      if (!Array.isArray(notes) || notes.length < 1 || notes.length > 8) errors.push(`${where}: pad notes must be array of 1-8 MIDI numbers`);
      else for (const n of notes) {
        if (!finite(n) || n < 0 || n > 127) errors.push(`${where}: invalid pad MIDI ${n}`);
        else { minMidi = Math.min(minMidi, n); maxMidi = Math.max(maxMidi, n); }
      }
      checkOpts(opts, where, errors, warnings);
    } else if (['tone', 'keys', 'pluck', 'lead', 'brass', 'whistle', 'bell', 'bass'].includes(method)) {
      const [midi, opts] = args;
      if (!finite(midi) || midi < 0 || midi > 127) errors.push(`${where}: invalid MIDI ${midi}`);
      else { minMidi = Math.min(minMidi, midi); maxMidi = Math.max(maxMidi, midi); }
      checkOpts(opts, where, errors, warnings);
    } else if (method === 'sparkle') {
      const [notes, opts] = args;
      if (!Array.isArray(notes)) errors.push(`${where}: sparkle notes must be an array`);
      else for (const n of notes) {
        if (!finite(n) || n < 0 || n > 127) errors.push(`${where}: invalid sparkle MIDI ${n}`);
        else { minMidi = Math.min(minMidi, n); maxMidi = Math.max(maxMidi, n); }
      }
      checkOpts(opts, where, errors, warnings);
    } else if (['kick', 'snare', 'clap', 'hat', 'openHat', 'shaker', 'rim', 'crash', 'ride'].includes(method)) {
      const [gain, opts] = args;
      if (gain !== undefined && (!finite(gain) || gain <= 0 || gain > 0.6)) {
        errors.push(`${where}: invalid gain ${gain}`);
      } else if (finite(gain) && gain > 0.3) warnings.push(`${where}: high gain ${gain}`);
      checkOpts(opts, where, errors, warnings);
      if (method !== 'hat' || ct < loopEnd) drumCalls.push(ct);
    } else if (method === 'tom') {
      const [freq, gain, opts] = args;
      if (!finite(freq) || freq < 30 || freq > 2000) errors.push(`${where}: invalid tom freq ${freq}`);
      if (gain !== undefined && (!finite(gain) || gain <= 0 || gain > 0.6)) errors.push(`${where}: invalid gain ${gain}`);
      checkOpts(opts, where, errors, warnings);
    } else if (method === 'noise') {
      checkOpts(args[0], where, errors, warnings);
    } else if (method === 'riser') {
      const [dur, opts] = args;
      if (!finite(dur) || dur <= 0 || dur > 12) errors.push(`${where}: invalid riser duration ${dur}`);
      checkOpts(opts, where, errors, warnings);
    }
  }

  // Every bar should have some musical activity in the first loop.
  const barDurations = new Array(bars).fill(0);
  for (const call of log) {
    if (!finite(call.t) || call.t < 1 || call.t >= loopEnd) continue;
    const bar = Math.min(bars - 1, Math.floor((call.t - 1) / (stepDur * stepsPerBar)));
    barDurations[bar]++;
  }
  const emptyBars = barDurations.filter((n) => n === 0).length;
  if (emptyBars > Math.max(0, Math.floor(bars * 0.15))) {
    errors.push(`${emptyBars}/${bars} bars have no scheduled notes`);
  }
  for (const [method, count] of Object.entries(hist)) {
    if (count > totalSteps * 4) warnings.push(`very dense ${method} part (${count} calls over 2 loops)`);
  }

  if (loopSeconds < 25) warnings.push(`loop is short: ${loopSeconds.toFixed(1)}s (aim for 40-120s)`);
  if (loopSeconds > 150) warnings.push(`loop is long: ${loopSeconds.toFixed(1)}s (aim for 40-120s)`);
  if (firstLoopCalls < totalSteps) warnings.push(`sparse arrangement: ${firstLoopCalls} events in ${totalSteps} steps`);

  return { errors, warnings, log, bpm, bars, stepsPerBar, stepDur, loopSeconds, hist, eventsPerLoop: firstLoopCalls, minMidi, maxMidi };
}

export async function loadTheme(id) {
  const file = path.join(MUSIC_DIR, `${id}.js`);
  if (!fs.existsSync(file)) throw new Error(`missing theme file ${file}`);
  const mod = await import(pathToFileURL(file).href + `?t=${Date.now()}`);
  return mod.default;
}

export async function checkTheme(id) {
  const theme = await loadTheme(id);
  const result = simulateTheme(theme);
  return { id, theme, ...result };
}

async function main() {
  const args = process.argv.slice(2);
  let ids;
  if (args.includes('--all')) ids = TRACKS.map((t) => t.id);
  else ids = args.filter((a) => !a.startsWith('-'));
  if (!ids.length) {
    console.error('Usage: node tools/check-music.mjs --all | <trackId> [...]');
    process.exitCode = 1;
    return;
  }
  let failed = 0;
  for (const id of ids) {
    try {
      const r = await checkTheme(id);
      const top = Object.entries(r.hist || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(' ');
      console.log(`${id}: ${r.bpm} BPM · ${r.bars} bars × ${r.stepsPerBar} steps · ${r.loopSeconds.toFixed(1)}s loop · ${r.eventsPerLoop} events/loop · MIDI ${r.minMidi}-${r.maxMidi}`);
      console.log(`  ${top}`);
      for (const w of r.warnings) console.log(`  warn: ${w}`);
      for (const e of r.errors) console.log(`  ERROR: ${e}`);
      if (r.errors.length) failed++;
    } catch (err) {
      failed++;
      console.log(`${id}: ERROR ${err?.stack || err}`);
    }
  }
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
