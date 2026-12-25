// Sakura Ridge — Japanese-flavored melodic synth / city-pop racer (116 BPM).
// E minor pentatonic (with F# dorian color) over an 8-bar city-pop cycle:
// Em9 | Cmaj7 | Gmaj7 | D6/9 | Em9 | Cmaj7 | Am9 | Bm7
// 32 bars: intro/groove (0-7) → full hook (8-15) → airy breakdown bridge (16-19)
// → koto lift (20-23) → full hook finale with lead doubling (24-31).

const PAD = [
  [52, 59, 62, 66, 71], // Em9
  [48, 55, 59, 64, 67], // Cmaj7
  [50, 55, 59, 62, 66], // Gmaj7/G
  [50, 57, 62, 64, 66], // D6/9
  [52, 59, 62, 66, 71], // Em9
  [48, 55, 59, 64, 67], // Cmaj7
  [57, 60, 64, 67, 71], // Am9
  [47, 54, 59, 62, 66], // Bm7
];

const AIR = [
  [74, 78, 83],
  [72, 76, 83],
  [74, 79, 86],
  [76, 78, 81],
  [74, 78, 83],
  [72, 76, 83],
  [76, 79, 83],
  [74, 78, 83],
];

const ROOT = [40, 36, 43, 38, 40, 36, 45, 35]; // E2 C2 G2 D2 E2 C2 A2 B1

const KOTO_POOL = [
  [76, 79, 81, 83, 86, 88],
  [72, 76, 79, 83, 84, 88],
  [74, 79, 81, 83, 86, 88],
  [74, 76, 78, 81, 83, 86],
  [76, 79, 81, 83, 86, 88],
  [72, 76, 79, 83, 84, 88],
  [69, 72, 76, 79, 81, 84],
  [71, 74, 78, 81, 83, 86],
];

// Koto 16th-step patterns (indices into KOTO_POOL, null = rest).
const K1 = [0, null, 1, 2, null, 3, 2, null, 1, null, 2, 3, 4, null, 3, 2];
const K2 = [0, 1, null, 2, 3, null, 2, 1, 0, null, 2, 3, null, 4, 3, 2];
const K3 = [null, null, 2, null, null, 3, null, null, 1, null, null, 4, null, 3, null, 2];
const K4 = [0, null, 1, 2, null, 3, 2, 1, null, 2, 3, null, 1, 2, 3, 4];
const K5 = [0, null, null, 2, null, 3, null, 1, null, null, 2, null, 4, null, 3, null];
const K6 = [0, null, 1, null, 2, null, 3, null, 4, null, 3, null, 2, null, 1, null];

const KOTO_BAR = [
  K6, K5, K1, K5, K1, K2, K1, K2, // 0-7   intro → groove → first hook
  K1, K2, K4, K2, K1, K2, K4, K2, // 8-15  full hook
  K3, K5, K3, K5,                 // 16-19 breakdown bridge
  K1, K2, K4, K2,                 // 20-23 koto lift
  K1, K2, K4, K2, K1, K2, K4, K2, // 24-31 final hook
];

// Melodic lines: [localStep, midi, lengthInSteps].
const HOOK = [
  [[0, 83, 3], [3, 81, 1], [4, 79, 2], [6, 81, 2], [8, 83, 2], [10, 86, 2.5], [12, 83, 2], [14, 81, 2]],
  [[0, 79, 3], [3, 76, 1], [4, 79, 2], [6, 81, 2], [8, 79, 3.5], [12, 76, 1.5], [14, 74, 2]],
  [[0, 74, 2], [2, 76, 2], [4, 79, 2], [6, 81, 2], [8, 83, 2], [10, 81, 2], [12, 79, 2], [14, 76, 2]],
  [[0, 81, 2], [2, 83, 2], [4, 81, 2], [6, 78, 2], [8, 76, 3], [11, 74, 1], [12, 76, 3]],
  [[0, 83, 3], [3, 81, 1], [4, 79, 2], [6, 81, 2], [8, 83, 2], [10, 86, 2], [12, 86, 2], [14, 83, 2]],
  [[0, 79, 2], [2, 81, 2], [4, 83, 3], [7, 81, 1], [8, 79, 3], [11, 76, 1], [12, 79, 3]],
  [[0, 76, 2], [2, 79, 2], [4, 81, 3], [7, 84, 1], [8, 83, 2], [10, 81, 2], [12, 79, 3]],
  [[0, 78, 2], [2, 76, 2], [4, 74, 3], [7, 71, 1], [8, 76, 2], [10, 78, 2], [12, 74, 2], [14, 71, 2]],
];

const BRIDGE = [
  [[0, 86, 3], [3, 83, 1], [4, 81, 2], [6, 79, 2], [8, 83, 3], [11, 81, 1], [12, 79, 3]],
  [[0, 79, 2], [2, 76, 2], [4, 79, 2], [6, 81, 2], [8, 83, 3], [11, 81, 1], [12, 84, 3]],
  [[0, 83, 2], [2, 81, 2], [4, 79, 3], [7, 76, 1], [8, 74, 2], [10, 76, 2], [12, 79, 3]],
  [[0, 81, 2], [2, 83, 2], [4, 81, 2], [6, 78, 2], [8, 76, 2], [10, 74, 2], [12, 76, 2], [14, 78, 2]],
];

// Bass patterns: [localStep, semitoneOffsetFromRoot, durSec, gain].
const BASS_INTRO = [
  [0, 0, 0.44, 0.15],
  [6, 7, 0.16, 0.1],
  [8, 0, 0.34, 0.138],
  [12, 12, 0.18, 0.1],
  [14, 7, 0.14, 0.095],
];

const BASS_BREAK = [
  [0, 0, 0.52, 0.145],
  [5, 7, 0.16, 0.098],
  [6, 12, 0.16, 0.102],
  [8, 0, 0.34, 0.132],
  [10, 7, 0.14, 0.098],
  [12, 12, 0.18, 0.106],
  [14, 7, 0.16, 0.1],
];

const BASS_FULL = [
  [0, 0, 0.34, 0.158],
  [2, 0, 0.1, 0.092],
  [4, 0, 0.2, 0.132],
  [6, 7, 0.16, 0.118],
  [8, 0, 0.28, 0.148],
  [10, 12, 0.14, 0.108],
  [11, 7, 0.1, 0.098],
  [12, 0, 0.2, 0.128],
  [14, 7, 0.16, 0.112],
  [15, 12, 0.1, 0.09],
];

// Drifting bell petals: [localStep, poolIndex, octaveShift, pan, gain].
const BELL_BARS = [
  [[2, 3, 12, -0.45, 0.028], [6, 4, 12, 0.4, 0.026], [10, 2, 12, 0.15, 0.022], [14, 5, 12, -0.25, 0.021]],
  [[1, 4, 12, 0.35, 0.027], [5, 2, 12, -0.4, 0.022], [9, 3, 12, 0.25, 0.026], [13, 5, 12, -0.3, 0.022]],
  [[0, 2, 12, -0.35, 0.025], [4, 4, 12, 0.45, 0.028], [10, 3, 12, 0.1, 0.022], [14, 2, 12, -0.2, 0.022]],
  [[3, 3, 12, 0.3, 0.025], [6, 4, 12, -0.4, 0.027], [9, 2, 12, 0.35, 0.023], [14, 3, 12, 0.05, 0.023]],
];

function schedBass(kit, t, root, pat, local, scale) {
  for (const [at, off, dur, g] of pat) {
    if (at !== local) continue;
    kit.bass(t, root + off, {
      gain: g * scale, dur, cutoff: 430, q: 0.8, attack: 0.012, sub: 0.26, bite: 0.13,
    });
  }
}

function schedLine(kit, t, line, local, stepDur, opts = {}) {
  const { gain = 0.056, lead = false, airy = false } = opts;
  for (const [at, midi, len] of line) {
    if (at !== local) continue;
    const dur = Math.max(0.09, len * stepDur * 0.88);
    kit.whistle(t, midi, {
      gain: gain * (len <= 1 ? 0.86 : 1),
      dur,
      attack: airy ? 0.045 : 0.03,
      release: airy ? 0.2 : 0.14,
      cutoff: airy ? 3200 : 2900,
      vibrato: airy ? 10 : 8,
      vibratoRate: 5.1,
      pan: 0.06,
    });
    if (lead) {
      kit.lead(t, midi - 12, {
        gain: 0.03, dur, attack: 0.02, release: 0.12, wave: 'sawtooth',
        cutoff: 1900, q: 1.1, detune: 6, pan: -0.28,
      });
    }
  }
}

export default {
  id: 'sakura',
  name: 'Sakura Ridge Blossom Run',
  bpm: 116,
  stepsPerBar: 16,
  bars: 32,
  swing: 0.05,
  filterHz: 9000,
  volume: 1.1,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const barDur = stepDur * 16;
    const ci = bar % 8;
    const pool = KOTO_POOL[ci];
    const intro = bar < 2;
    const breakSec = bar >= 16 && bar < 20;
    const lift = bar >= 20 && bar < 24;
    const fullB = bar >= 8 && bar < 16;
    const finalD = bar >= 24;
    const grooving = bar >= 2 && !breakSec;
    const fillBar = bar === 7 || bar === 15 || bar === 19 || bar === 23 || bar === 31;

    // ---- Airy wide pads ----
    if (local === 0) {
      const padGain = breakSec ? 0.062 : finalD ? 0.058 : fullB ? 0.055 : 0.05;
      kit.pad(t, barDur * 0.97, PAD[ci], {
        gain: padGain, cutoff: 1500, attack: 0.32, release: 0.85, detune: 7, q: 0.6, pan: -0.22,
      });
      if (!intro) {
        const airGain = breakSec ? 0.032 : fullB || finalD ? 0.028 : lift ? 0.027 : 0.022;
        kit.pad(t, barDur * 0.95, AIR[ci], {
          gain: airGain, cutoff: 3300, attack: 0.5, release: 0.8, detune: 9, q: 0.5,
          pan: 0.38, shimmer: 0.6,
        });
      }
    }

    // ---- Koto plucks with grace-note ornaments ----
    const idx = KOTO_BAR[bar][local];
    if (idx !== null && idx !== undefined) {
      const accent = local === 0 || local === 8;
      const kg = (accent ? 0.058 : 0.048) * (breakSec ? 0.9 : 1);
      kit.pluck(t, pool[idx], {
        gain: kg, dur: 0.23, attack: 0.003, wave: 'sawtooth',
        cutoff: 3000, cutoffEnd: 820, q: 2.2, detune: 4, pan: 0.28,
      });
      const wantGrace = bar > 0 && (
        local === 0 || local === 8 ||
        ((fullB || finalD) && (local === 4 || local === 12))
      );
      if (wantGrace) {
        const graceNote = pool[idx < 5 ? idx + 1 : idx - 1];
        kit.pluck(Math.max(0, t - stepDur * 0.42), graceNote, {
          gain: 0.034, dur: 0.09, attack: 0.003, wave: 'sawtooth',
          cutoff: 3600, cutoffEnd: 1400, q: 2.0, detune: 3, pan: 0.32,
        });
      }
    }

    // ---- Flowing melodic bass ----
    if (intro) schedBass(kit, t, ROOT[ci], BASS_INTRO, local, 1);
    else if (breakSec) schedBass(kit, t, ROOT[ci], BASS_BREAK, local, 1);
    else if (lift) schedBass(kit, t, ROOT[ci], BASS_FULL, local, 0.93);
    else schedBass(kit, t, ROOT[ci], BASS_FULL, local, 1);

    // ---- Whistle lead: hook, bridge, finale with soft lead doubling ----
    if (bar >= 4 && bar < 8) schedLine(kit, t, HOOK[bar], local, stepDur, { gain: 0.054 });
    else if (fullB) schedLine(kit, t, HOOK[bar - 8], local, stepDur, { gain: 0.056 });
    else if (breakSec) schedLine(kit, t, BRIDGE[bar - 16], local, stepDur, { gain: 0.057, airy: true });
    else if (finalD) schedLine(kit, t, HOOK[bar - 24], local, stepDur, { gain: 0.058, lead: true });

    // ---- Drifting bell petals ----
    const bellScale = breakSec ? 1.15 : intro ? 0.85 : 1;
    for (const [at, pi, oct, pan, g] of BELL_BARS[bar % 4]) {
      if (at !== local) continue;
      kit.bell(t, pool[pi] + oct, {
        gain: g * bellScale, dur: 1.15, attack: 0.004, pan, partials: [1, 2, 3],
      });
    }

    // ---- Sparkles & crashes at section turns ----
    if (local === 0 && (bar === 4 || bar === 8 || bar === 16 || bar === 20 || bar === 24)) {
      kit.sparkle(t + 0.02, [pool[1], pool[2], pool[3], pool[4]], {
        gain: bar === 8 || bar === 24 ? 0.028 : 0.024,
        spacing: 0.058, decay: 1.15, octave: 12,
        pan: bar % 8 === 0 ? 0.3 : -0.25,
      });
    }
    if (bar === 12 && local === 8) {
      kit.sparkle(t, [pool[2], pool[3], pool[4]], {
        gain: 0.021, spacing: 0.06, decay: 1.0, octave: 12, pan: -0.2,
      });
    }

    if (local === 0) {
      if (bar === 0) kit.crash(t, 0.025, { decay: 1.3, pan: 0.25 });
      else if (bar === 4) kit.crash(t, 0.032, { decay: 1.4, pan: -0.2 });
      else if (bar === 8 || bar === 24) kit.crash(t, 0.04, { decay: 1.5, pan: 0.2 });
      else if (bar === 16) kit.crash(t, 0.026, { decay: 1.6, pan: -0.25 });
      else if (bar === 20) kit.crash(t, 0.029, { decay: 1.4, pan: 0.2 });
      else if (bar === 28) kit.crash(t, 0.024, { decay: 1.2, pan: -0.2 });
    }

    // ---- Risers into section changes ----
    if (local === 8 && (bar === 7 || bar === 23 || bar === 31)) {
      kit.riser(t, stepDur * 8, { gain: 0.023, freq: 340, freqEnd: 5600, q: 1.1, pan: 0.15 });
    }
    if (bar === 19 && local === 0) {
      kit.riser(t, stepDur * 16, { gain: 0.028, freq: 300, freqEnd: 6000, q: 1.1, pan: 0.15 });
    }

    // ---- Drums ----
    if (intro) {
      if (local === 0) {
        kit.kick(t, 0.17);
        kit.tom(t, 98, 0.04, { decay: 0.28, pitchTime: 0.14, pan: -0.1 });
      }
      if (local === 8) kit.kick(t, 0.145);
      if (bar === 1 && local === 14) kit.kick(t, 0.075);
      if (local === 4 || local === 12) kit.rim(t, 0.03, { pan: 0.2 });
      if (local % 2 === 0) kit.hat(t, local % 4 === 0 ? 0.019 : 0.014, { decay: 0.04, pan: 0.16 });
      if (local % 2 === 1) kit.shaker(t, 0.0125, { pan: -0.24 });
      if (local === 14) kit.openHat(t, 0.013, { decay: 0.13, pan: 0.18 });
    } else if (breakSec) {
      const building = bar === 19;
      if (local === 0 || local === 8) kit.kick(t, local === 0 ? 0.16 : 0.14);
      if (building && (local === 4 || local === 12)) kit.kick(t, 0.1);
      if (local === 4 || local === 12) kit.rim(t, 0.032, { pan: 0.18 });
      if (local % 2 === 0) kit.hat(t, local % 4 === 0 ? 0.016 : 0.012, { decay: 0.045, pan: 0.16 });
      if (local % 2 === 1) kit.shaker(t, 0.011, { decay: 0.06, pan: -0.24 });
      if (local === 14 && !building) kit.openHat(t, 0.014, { decay: 0.14, pan: 0.18 });
      if (local === 0) kit.tom(t, 98, 0.04, { decay: 0.3, pitchTime: 0.14, pan: -0.1 });
      if (local === 6) kit.tom(t, 124, 0.03, { decay: 0.2, pitchTime: 0.1, pan: 0.16 });
      if (building) {
        if (local >= 8) kit.snare(t, 0.02 + (local - 8) * 0.004, { decay: 0.12 });
        if (local === 13) kit.tom(t, 150, 0.05, { decay: 0.2, pitchTime: 0.12, pan: 0.12 });
        if (local === 14) kit.tom(t, 120, 0.06, { decay: 0.22, pitchTime: 0.13, pan: -0.05 });
        if (local === 15) kit.tom(t, 94, 0.068, { decay: 0.26, pitchTime: 0.15, pan: -0.15 });
      }
    } else if (grooving) {
      const light = lift;
      // Kick
      if (local === 0) kit.kick(t, light ? 0.175 : 0.185);
      if (local === 4) kit.kick(t, light ? 0.125 : 0.135);
      if (local === 8) kit.kick(t, light ? 0.165 : 0.175);
      if (local === 12) kit.kick(t, light ? 0.13 : 0.14);
      if (local === 7 && (fullB || finalD) && bar % 2 === 0) kit.kick(t, 0.07);
      if (local === 14 && bar === 3) kit.kick(t, 0.08);

      // Snare & clap
      if (local === 4) kit.snare(t, light ? 0.05 : 0.056);
      if (local === 12) kit.snare(t, light ? 0.055 : 0.062);
      if (local === 15 && bar % 2 === 0 && !fillBar) kit.snare(t, 0.02, { decay: 0.1 });
      if (local === 12 && (fullB || finalD || light)) {
        kit.clap(t, light ? 0.03 : 0.04, { pan: -0.12 });
      }
      if (local === 4 && finalD) kit.clap(t, 0.03, { pan: -0.12 });

      // Hats & shaker
      if (local % 2 === 0) {
        const hg = local % 4 === 0 ? (light ? 0.018 : 0.021) : (light ? 0.015 : 0.0175);
        kit.hat(t, hg, { decay: 0.038, pan: 0.16 });
      } else {
        kit.hat(t, light ? 0.008 : 0.0095, { decay: 0.03, pan: 0.16 });
        kit.shaker(t, light ? 0.0115 : 0.0125, { decay: 0.055, pan: -0.24 });
      }
      if (local === 6 && !light) kit.openHat(t, 0.011, { decay: 0.12, pan: 0.2 });
      if (local === 14) kit.openHat(t, 0.015, { decay: 0.14, pan: 0.2 });

      // Rim syncopation
      if (local === 10 && bar % 2 === 1) kit.rim(t, 0.022, { pan: 0.28 });

      // Taiko-ish tom accents
      if (local === 0) kit.tom(t, 96, light ? 0.05 : 0.062, { decay: 0.28, pitchTime: 0.14, pan: -0.12 });
      if (local === 6) kit.tom(t, 124, light ? 0.04 : 0.048, { decay: 0.18, pitchTime: 0.09, pan: 0.16 });

      // Fills
      if (local >= 12) {
        if (bar === 7 || bar === 23) {
          const k = local - 12;
          kit.tom(t, [176, 146, 118, 95][k], [0.058, 0.062, 0.066, 0.07][k], {
            decay: 0.22, pitchTime: 0.13, pan: local % 2 ? 0.15 : -0.1,
          });
        } else if (bar === 15 || bar === 31) {
          if (bar === 31 && local === 11) kit.tom(t, 190, 0.05, { decay: 0.18, pitchTime: 0.1, pan: 0.12 });
          if (bar === 15 && local === 10) kit.tom(t, 190, 0.048, { decay: 0.18, pitchTime: 0.1, pan: 0.12 });
          if (local >= 12) {
            const k = local - 12;
            kit.tom(t, [164, 140, 116, 94][k], [0.06, 0.064, 0.068, 0.072][k], {
              decay: 0.24, pitchTime: 0.14, pan: local % 2 ? 0.15 : -0.1,
            });
            if (bar === 31) kit.snare(t, 0.022 + k * 0.006, { decay: 0.11 });
            else if (local >= 14) kit.snare(t, local === 14 ? 0.03 : 0.036, { decay: 0.11 });
          }
        }
      }
    }
  },
};
