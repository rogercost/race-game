// Autumn circuit — "Pumpkin Hollow": a cozy-spooky harvest romp in D minor.
// Lilting 12-step (triplet / 6-8-like) groove at 108 BPM:
//   bells + plucks carry the hook, whistle and warm keys/brass answer,
//   a nimble pizzicato bass bounces off shuffling shaker/rim and drifting toms.
// Form (32 bars): A1 (0-7) · B (8-15) · A2 (16-23) · bridge + build (24-31).

const CHORDS = {
  Dm: { root: 38, pad: [50, 53, 57, 62] }, // D3 F3 A3 D4
  Bb: { root: 34, pad: [46, 50, 53, 57] }, // Bb2 D3 F3 A3 (maj7)
  C:  { root: 36, pad: [48, 52, 55, 60] }, // C3 E3 G3 C4
  Gm: { root: 43, pad: [50, 53, 55, 58] }, // D3 F3 G3 Bb3 (Gm7)
  F:  { root: 41, pad: [53, 57, 60, 64] }, // F3 A3 C4 E4 (maj7)
  A7: { root: 33, pad: [45, 52, 55, 61] }, // A2 E3 G3 C#4 (mischievous V7)
};

const PROG = [
  // A1
  'Dm', 'Dm', 'Bb', 'C',
  'Dm', 'Gm', 'A7', 'Dm',
  // B
  'F', 'C', 'Dm', 'Bb',
  'F', 'C', 'Gm', 'A7',
  // A2
  'Dm', 'Dm', 'Bb', 'C',
  'Dm', 'Gm', 'A7', 'Dm',
  // Bridge (24-27) -> Build (28-31), turnaround back to bar 0
  'Dm', 'Bb', 'Gm', 'A7',
  'Dm', 'Bb', 'C', 'A7',
];

// A-section bell hook (8 bars). Each entry: [step, midi, decaySeconds].
const HOOK_A = [
  // Dm
  [[0, 74, 0.34], [2, 77, 0.18], [3, 81, 0.30], [5, 79, 0.16], [6, 77, 0.30], [8, 76, 0.16], [9, 74, 0.26], [11, 72, 0.18]],
  // Dm
  [[0, 77, 0.34], [2, 76, 0.18], [3, 74, 0.30], [5, 77, 0.16], [6, 81, 0.30], [8, 79, 0.16], [9, 77, 0.26], [11, 76, 0.18]],
  // Bb
  [[0, 74, 0.34], [2, 77, 0.18], [3, 82, 0.30], [5, 81, 0.16], [6, 77, 0.30], [8, 74, 0.16], [9, 77, 0.26], [11, 79, 0.18]],
  // C
  [[0, 84, 0.34], [2, 79, 0.18], [3, 76, 0.30], [5, 79, 0.16], [6, 84, 0.30], [8, 81, 0.16], [9, 79, 0.26], [11, 76, 0.18]],
  // Dm
  [[0, 74, 0.34], [2, 77, 0.18], [3, 81, 0.30], [5, 79, 0.16], [6, 81, 0.30], [8, 79, 0.16], [9, 77, 0.26], [11, 76, 0.18]],
  // Gm
  [[0, 79, 0.34], [2, 82, 0.18], [3, 86, 0.30], [5, 84, 0.16], [6, 82, 0.30], [8, 81, 0.16], [9, 79, 0.26], [11, 76, 0.18]],
  // A7
  [[0, 81, 0.34], [2, 79, 0.18], [3, 76, 0.30], [5, 73, 0.16], [6, 76, 0.30], [8, 79, 0.16], [9, 81, 0.26], [11, 85, 0.18]],
  // Dm
  [[0, 86, 0.38], [2, 81, 0.18], [3, 77, 0.30], [5, 76, 0.16], [6, 74, 0.42], [9, 77, 0.22], [11, 76, 0.18]],
];

// B-section whistle hook (8 bars) over F C Dm Bb / F C Gm A7.
const HOOK_B = [
  // F
  [[0, 81, 0.42], [2, 84, 0.18], [3, 81, 0.30], [5, 79, 0.18], [6, 77, 0.36], [8, 81, 0.20], [9, 79, 0.20], [11, 77, 0.18]],
  // C
  [[0, 76, 0.40], [2, 79, 0.18], [3, 84, 0.32], [5, 81, 0.18], [6, 79, 0.34], [8, 76, 0.20], [9, 79, 0.20], [11, 81, 0.18]],
  // Dm
  [[0, 81, 0.42], [2, 77, 0.18], [3, 74, 0.32], [5, 77, 0.18], [6, 79, 0.34], [8, 81, 0.20], [9, 79, 0.20], [11, 77, 0.18]],
  // Bb
  [[0, 74, 0.40], [2, 77, 0.18], [3, 82, 0.32], [5, 81, 0.18], [6, 79, 0.34], [8, 77, 0.20], [9, 74, 0.20], [11, 77, 0.18]],
  // F
  [[0, 77, 0.38], [2, 81, 0.18], [3, 84, 0.32], [5, 81, 0.18], [6, 79, 0.30], [8, 81, 0.20], [9, 84, 0.20], [11, 81, 0.18]],
  // C
  [[0, 79, 0.40], [2, 76, 0.18], [3, 72, 0.30], [5, 76, 0.18], [6, 79, 0.34], [8, 84, 0.20], [9, 79, 0.20], [11, 76, 0.18]],
  // Gm
  [[0, 79, 0.42], [2, 82, 0.18], [3, 86, 0.32], [5, 84, 0.18], [6, 82, 0.34], [8, 79, 0.20], [9, 77, 0.20], [11, 74, 0.18]],
  // A7
  [[0, 73, 0.42], [2, 76, 0.18], [3, 79, 0.30], [5, 81, 0.18], [6, 79, 0.34], [8, 76, 0.20], [9, 73, 0.20], [11, 76, 0.20]],
];

// Bridge: lantern-lit celesta arpeggio over Dm Bb Gm A7.
const BRIDGE_BELL = [
  [[0, 74, 0.55], [3, 77, 0.42], [6, 81, 0.50], [9, 79, 0.40], [11, 77, 0.32]],
  [[0, 74, 0.55], [3, 77, 0.42], [6, 82, 0.50], [9, 81, 0.40], [11, 77, 0.32]],
  [[0, 79, 0.55], [3, 82, 0.42], [6, 86, 0.50], [9, 84, 0.40], [11, 82, 0.32]],
  [[0, 81, 0.55], [3, 79, 0.42], [6, 76, 0.50], [9, 73, 0.40], [11, 76, 0.34]],
];

// Build: hook lift over Dm Bb C A7 leading back into the A1 downbeat.
const BUILD_BELL = [
  [[0, 74, 0.34], [2, 77, 0.18], [3, 81, 0.30], [5, 79, 0.16], [6, 81, 0.30], [8, 86, 0.18], [9, 84, 0.26], [11, 81, 0.18]],
  [[0, 77, 0.34], [2, 82, 0.18], [3, 86, 0.30], [5, 84, 0.16], [6, 82, 0.30], [8, 81, 0.18], [9, 79, 0.26], [11, 77, 0.18]],
  [[0, 76, 0.34], [2, 79, 0.18], [3, 84, 0.30], [5, 86, 0.16], [6, 84, 0.30], [8, 81, 0.18], [9, 79, 0.26], [11, 76, 0.18]],
  [[0, 81, 0.34], [2, 79, 0.18], [3, 76, 0.30], [5, 73, 0.16], [6, 76, 0.30], [8, 79, 0.18], [9, 81, 0.26], [11, 73, 0.20]],
];

// Pizzicato-style bass: root / fifth / octave bounce with a chromatic approach pickup.
const BASS_FULL = [
  { s: 0, iv: 0, g: 0.16, d: 0.30 },
  { s: 3, iv: 7, g: 0.115, d: 0.18 },
  { s: 5, iv: 0, g: 0.095, d: 0.14 },
  { s: 6, iv: 0, g: 0.14, d: 0.26 },
  { s: 8, iv: 7, g: 0.11, d: 0.17 },
  { s: 10, iv: 12, g: 0.10, d: 0.16 },
  { s: 11, iv: 'approach', g: 0.095, d: 0.14 },
];

const BASS_LIGHT = [
  { s: 0, iv: 0, g: 0.14, d: 0.34 },
  { s: 3, iv: 7, g: 0.09, d: 0.22 },
  { s: 6, iv: 0, g: 0.12, d: 0.30 },
  { s: 9, iv: 7, g: 0.085, d: 0.20 },
  { s: 11, iv: 'approach', g: 0.08, d: 0.16 },
];

// Pluck arpeggio figures: [step, index into chord tones (pad + 12)].
const PLUCK_B = [[1, 1], [2, 2], [4, 1], [5, 3], [7, 2], [8, 1], [10, 0], [11, 1]];
const PLUCK_A2 = [[1, 2], [4, 3], [7, 2], [10, 1]];

// Descending leaf-bounce tom fills on the last four triplet steps of a phrase.
const LEAF_FILL = [
  [8, 200, 0.058, 0.34],
  [9, 165, 0.064, -0.22],
  [10, 132, 0.07, 0.28],
  [11, 104, 0.078, -0.12],
];

export default {
  id: 'autumn',
  name: 'Pumpkin Hollow',
  bpm: 108,
  stepsPerBar: 12,
  bars: 32,
  swing: 0.05,
  filterHz: 6800,
  volume: 1.1,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const chord = CHORDS[PROG[bar]];
    const nextRoot = CHORDS[PROG[(bar + 1) % PROG.length]].root;
    const k = chord.pad.map((n) => n + 12);

    const inA1 = bar < 8;
    const inA1a = bar < 4;
    const inB = bar >= 8 && bar < 16;
    const inA2 = bar >= 16 && bar < 24;
    const inBridge = bar >= 24 && bar < 28;
    const inBuild = bar >= 28;
    const fillBar = bar === 7 || bar === 15 || bar === 23 || bar === 31;
    const barDur = stepDur * 12;

    // ---- Pad bed -----------------------------------------------------------
    if (local === 0) {
      const padOpts = inBridge
        ? { gain: 0.06, cutoff: 900, attack: 0.5, release: 0.7 }
        : inB
          ? { gain: 0.05, cutoff: 1250, attack: 0.25, release: 0.5 }
          : inA2 || inBuild
            ? { gain: 0.052, cutoff: 1150, attack: 0.3, release: 0.5 }
            : { gain: 0.05, cutoff: 1050, attack: 0.35, release: 0.5 };
      kit.pad(t, barDur, chord.pad, padOpts);

      if (bar === 0 || bar === 8 || bar === 16 || bar === 28) {
        kit.crash(t, bar === 8 ? 0.026 : bar === 16 ? 0.032 : 0.03, { decay: 1.25, freq: 4200, pan: 0.05 });
      }
      if (bar === 4 || bar === 12 || bar === 20 || bar === 24 || bar === 28) {
        kit.sparkle(t + 0.03, chord.pad.map((n) => n + 24), { gain: 0.026, spacing: 0.06, decay: 1.1 });
      }
      if (bar === 6 || bar === 14) {
        kit.riser(t, stepDur * 24, { gain: 0.028, freq: 360, freqEnd: 5200, q: 1.1, pan: -0.05 });
      }
      if (bar === 30) {
        kit.riser(t, stepDur * 24, { gain: 0.036, freq: 280, freqEnd: 6500, q: 1.1, pan: -0.05 });
      }
    }

    // ---- Bass --------------------------------------------------------------
    const bassPat = inBridge ? BASS_LIGHT : BASS_FULL;
    for (const e of bassPat) {
      if (e.s !== local) continue;
      const midi = e.iv === 'approach' ? nextRoot - 1 : chord.root + e.iv;
      kit.bass(t, midi, {
        gain: e.g, dur: e.d, cutoff: 340, q: 0.9, attack: 0.012, sub: 0.2, bite: 0.1,
      });
    }

    // ---- Shaker / hats -----------------------------------------------------
    const shakerGain =
      local === 0 || local === 6 ? 0.018
        : local === 3 || local === 9 ? 0.016
          : local === 2 || local === 5 || local === 8 || local === 11 ? 0.014
            : 0.011;
    kit.shaker(t, inBridge ? shakerGain * 0.85 : shakerGain, {
      decay: 0.055, freq: 5600, attack: 0.012, pan: 0.25,
    });

    if (!inBridge) {
      const hatGain = inA1a ? 0.019 : 0.022;
      if (local === 2 || local === 5 || local === 8) {
        kit.hat(t, hatGain, { decay: 0.04, freq: 7200, pan: -0.3 });
      }
      if (local === 11) {
        if (bar % 2 === 1) kit.openHat(t, 0.02, { decay: 0.13, freq: 6400, pan: -0.28 });
        else kit.hat(t, hatGain, { decay: 0.05, freq: 7200, pan: -0.3 });
      }
    } else if (local === 5 || local === 11) {
      kit.hat(t, 0.014, { decay: 0.05, freq: 6500, pan: -0.25 });
    }

    // ---- Backbeat (rim / snare / clap) ------------------------------------
    if (local === 3) {
      if (inBridge) {
        kit.rim(t, 0.045, { freq: 1650, decay: 0.035, pan: 0.15 });
      } else if (inA1) {
        kit.rim(t, 0.05, { freq: 1700, decay: 0.032, pan: 0.15 });
        if (!inA1a) kit.clap(t, 0.03, { decay: 0.12, freq: 1300, pan: -0.1 });
      } else {
        kit.snare(t, 0.048, { decay: 0.12, freq: 1800, pan: 0.08 });
        kit.rim(t, 0.036, { freq: 1750, decay: 0.03, pan: 0.15 });
      }
    }
    if (local === 9 && !fillBar) {
      if (inBridge) {
        kit.rim(t, 0.045, { freq: 1650, decay: 0.035, pan: 0.15 });
      } else if (inA1) {
        kit.rim(t, 0.05, { freq: 1700, decay: 0.032, pan: 0.15 });
        if (!inA1a) kit.clap(t, 0.032, { decay: 0.13, freq: 1300, pan: -0.1 });
      } else {
        kit.snare(t, 0.05, { decay: 0.13, freq: 1800, pan: 0.08 });
        kit.rim(t, 0.036, { freq: 1750, decay: 0.03, pan: 0.15 });
        kit.clap(t, 0.034, { decay: 0.14, freq: 1250, pan: -0.1 });
      }
    }

    // ---- Kick --------------------------------------------------------------
    const kickOpts = { pitch: 126, end: 45, decay: 0.26, pitchTime: 0.12 };
    if (local === 0) kit.kick(t, inBridge ? 0.15 : 0.21, kickOpts);
    if (local === 6) kit.kick(t, inBridge ? 0.12 : 0.17, kickOpts);
    if (inBridge) {
      if (local === 10 && bar % 2 === 1) kit.kick(t, 0.06, { ...kickOpts, decay: 0.16 });
    } else if (!fillBar) {
      if (local === 10 && bar % 2 === 0) kit.kick(t, 0.09, { ...kickOpts, decay: 0.17 });
      if (local === 8 && bar % 2 === 1) kit.kick(t, 0.1, { ...kickOpts, decay: 0.19 });
    }

    // ---- Toms (bouncing leaves) -------------------------------------------
    if (bar === 3 && (local === 10 || local === 11)) {
      if (local === 10) kit.tom(t, 185, 0.052, { end: 112, decay: 0.16, pitchTime: 0.1, pan: 0.3 });
      else kit.tom(t, 138, 0.06, { end: 82, decay: 0.2, pitchTime: 0.12, pan: -0.25 });
    }
    if (inA1 && bar >= 4 && bar <= 6 && local === 11) {
      kit.tom(t, 140, 0.05, { end: 84, decay: 0.2, pitchTime: 0.12, pan: -0.3 });
    }
    if (!fillBar && (inB || inA2 || inBuild)) {
      if (local === 5) {
        kit.tom(t, 195, inBuild ? 0.055 : 0.05, { end: 115, decay: 0.16, pitchTime: 0.1, pan: 0.35 });
      }
      if (local === 11) {
        kit.tom(t, 140, inBuild ? 0.065 : 0.06, { end: 82, decay: 0.2, pitchTime: 0.12, pan: -0.3 });
      }
    }
    if (fillBar) {
      for (const [s, freq, gain, pan] of LEAF_FILL) {
        if (s === local) kit.tom(t, freq, gain, { end: freq * 0.6, decay: 0.2, pitchTime: 0.12, pan });
      }
    }

    // ---- Keys comping ------------------------------------------------------
    if (inBridge) {
      if (local === 2) kit.chord(t, [k[1], k[2]], { voice: 'keys', gain: 0.042, dur: 0.7, pan: -0.15 });
      if (local === 9) kit.chord(t, [k[2], k[3]], { voice: 'keys', gain: 0.038, dur: 0.6, pan: -0.15 });
    } else if (inB) {
      if (local === 2) kit.chord(t, [k[1], k[2]], { voice: 'keys', gain: 0.04, dur: 0.5, pan: -0.15 });
      if (local === 8) kit.chord(t, [k[2], k[3]], { voice: 'keys', gain: 0.038, dur: 0.45, pan: -0.15 });
    } else if (inA1a) {
      if (local === 2) kit.chord(t, [k[1], k[2]], { voice: 'keys', gain: 0.04, dur: 0.5, pan: -0.15 });
      if (local === 8) kit.chord(t, [k[2], k[3]], { voice: 'keys', gain: 0.038, dur: 0.45, pan: -0.15 });
      if (local === 11) kit.keys(t, k[1], { gain: 0.034, dur: 0.28, pan: -0.15 });
    } else {
      if (local === 2) kit.chord(t, [k[1], k[2], k[3]], { voice: 'keys', gain: 0.04, dur: 0.5, pan: -0.15 });
      if (local === 5) kit.chord(t, [k[2], k[3]], { voice: 'keys', gain: 0.035, dur: 0.3, pan: -0.15 });
      if (local === 8) kit.chord(t, [k[1], k[2], k[3]], { voice: 'keys', gain: 0.04, dur: 0.45, pan: -0.15 });
      if (local === 11) kit.chord(t, [k[1], k[2]], { voice: 'keys', gain: 0.035, dur: 0.3, pan: -0.15 });
    }

    // ---- Brass warmth ------------------------------------------------------
    if (!inBridge && !inA1a) {
      const p = chord.pad;
      if (local === 0) {
        kit.chord(t, [p[1] + 12, p[2] + 12, p[3] + 12], {
          voice: 'brass', gain: 0.032, dur: 0.3, cutoff: 620, cutoffPeak: 1900,
          attack: 0.025, release: 0.1, pan: 0.1,
        });
      }
      if (local === 6 && (inB || inA2 || inBuild) && bar % 2 === 1) {
        kit.chord(t, [p[2] + 12, p[3] + 12], {
          voice: 'brass', gain: 0.028, dur: 0.22, cutoff: 650, cutoffPeak: 1700,
          attack: 0.02, release: 0.08, pan: 0.1,
        });
      }
    }

    // ---- Bells / whistle hooks --------------------------------------------
    if (inA1 || inA2) {
      for (const e of HOOK_A[bar % 8]) {
        if (e[0] !== local) continue;
        kit.bell(t, e[1], { gain: inA2 ? 0.044 : 0.042, dur: e[2], attack: 0.004, pan: 0.12 });
        if (inA2) {
          kit.whistle(t, e[1], {
            gain: 0.03, dur: e[2] * 0.85, attack: 0.025, release: 0.08,
            cutoff: 2900, vibrato: 6, vibratoRate: 5.2, pan: -0.18,
          });
        }
      }
    }
    if (inB) {
      for (const e of HOOK_B[bar - 8]) {
        if (e[0] !== local) continue;
        kit.whistle(t, e[1], {
          gain: 0.052, dur: e[2], attack: 0.03, release: 0.1,
          cutoff: 3000, vibrato: 7, vibratoRate: 5.0, pan: -0.1,
        });
      }
    }
    if (inBridge) {
      for (const e of BRIDGE_BELL[bar - 24]) {
        if (e[0] !== local) continue;
        kit.bell(t, e[1], { gain: 0.042, dur: e[2], attack: 0.004, pan: 0.12 });
      }
    }
    if (inBuild) {
      for (const e of BUILD_BELL[bar - 28]) {
        if (e[0] !== local) continue;
        kit.bell(t, e[1], { gain: 0.044, dur: e[2], attack: 0.004, pan: 0.12 });
        if (bar >= 30) {
          kit.whistle(t, e[1], {
            gain: 0.034, dur: e[2] * 0.85, attack: 0.025, release: 0.08,
            cutoff: 3000, vibrato: 6, vibratoRate: 5.2, pan: -0.18,
          });
        }
      }
    }

    // ---- Plucks ------------------------------------------------------------
    if (inB || inBuild) {
      for (const [s, ti] of PLUCK_B) {
        if (s !== local) continue;
        kit.pluck(t, k[ti], {
          gain: inBuild ? 0.04 : 0.044, dur: 0.2, attack: 0.004, wave: 'triangle',
          cutoff: 2600, cutoffEnd: 800, q: 1.6, detune: 3, pan: -0.28,
        });
      }
    }
    if (inA2) {
      for (const [s, ti] of PLUCK_A2) {
        if (s !== local) continue;
        kit.pluck(t, k[ti], {
          gain: 0.036, dur: 0.22, attack: 0.004, wave: 'triangle',
          cutoff: 2600, cutoffEnd: 800, q: 1.6, detune: 3, pan: 0.32,
        });
      }
    }
  },
};
