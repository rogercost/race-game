// Desert circuit theme: "Cactus Canyon" (116 BPM, D Phrygian-dominant / D minor).
// Dusty desert-rock racer with a spaghetti-western / surf-twang swagger:
// low-slung saw plucks, a vibrato twang lead, galloping toms, stomping kick
// and snare with handclaps and tambourine-like shaker, driving bite-y bass,
// and a lonely whistle over the half-time adobe-outpost breakdown.

const BASS_BASE = { cutoff: 520, q: 1.05, sub: 0.22, bite: 0.28, attack: 0.012 };

const CHORDS = {
  Dm: { root: 38, pad: [50, 57, 62, 65], riff: [50, 57, 62, 65, 69, 74], brass: [57, 62, 65, 69] },
  Eb: { root: 39, pad: [51, 58, 63, 67], riff: [51, 58, 63, 67, 70, 75], brass: [58, 63, 67, 70] },
  C:  { root: 36, pad: [48, 55, 60, 64], riff: [48, 55, 60, 64, 67, 72], brass: [55, 60, 64, 67] },
  Bb: { root: 34, pad: [50, 53, 58, 62], riff: [46, 53, 58, 62, 65, 70], brass: [58, 62, 65, 70] },
  A:  { root: 33, pad: [45, 52, 57, 61], riff: [45, 52, 57, 61, 64, 69], brass: [57, 61, 64, 69] },
};

// 32 bars: intro (8) · A (8) · B lift (8) · C breakdown + build (4) · D finale (4)
const PROG = [
  'Dm', 'Dm', 'Dm', 'Dm', 'Dm', 'C', 'Bb', 'A',
  'Dm', 'C', 'Bb', 'A', 'Dm', 'C', 'Bb', 'A',
  'Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', 'Dm', 'A',
  'Dm', 'Eb', 'Bb', 'A',
  'Dm', 'C', 'Bb', 'A',
];

// Pluck riff index patterns (index into chord.riff, null = rest)
const RIFF_INTRO1 = [0, null, null, 1, null, null, 2, null, 0, null, 1, null, null, 3, 2, null];
const RIFF_INTRO2 = [0, null, 1, 0, null, null, 2, null, 0, null, 1, null, null, 3, 2, null];
const RIFF_A = [0, null, 1, 0, null, 2, 1, null, 0, null, 1, 2, null, 3, 2, null];
const RIFF_B = [0, null, 1, 2, 0, null, 2, null, 0, 1, null, 2, 0, null, 3, 2];

// Pad settings per section
const PAD_CFG = {
  i1: { gain: 0.032, cutoff: 900, attack: 0.4, release: 0.8 },
  i2: { gain: 0.036, cutoff: 1000, attack: 0.35, release: 0.7 },
  i3: { gain: 0.042, cutoff: 1100, attack: 0.3, release: 0.65 },
  A:  { gain: 0.046, cutoff: 1150, attack: 0.25, release: 0.6 },
  B:  { gain: 0.05, cutoff: 1300, attack: 0.2, release: 0.55 },
  C:  { gain: 0.06, cutoff: 1250, attack: 0.45, release: 0.85 },
  D:  { gain: 0.052, cutoff: 1350, attack: 0.2, release: 0.55 },
};

// Twang lead melodies: [localStep, midi, durationInSteps] per bar (A, B, D)
const LEAD = {
  // A1 (8-11)
  8: [[0, 69, 2.2], [3, 74, 1.4], [4, 77, 2.4], [7, 75, 1.2], [8, 74, 1.6], [10, 72, 1.0], [11, 69, 2.0], [14, 72, 1.0]],
  9: [[0, 76, 2.2], [3, 79, 1.4], [4, 76, 1.4], [6, 74, 1.4], [8, 72, 2.2], [11, 74, 1.0], [12, 76, 1.8], [14, 79, 1.2]],
  10: [[0, 77, 2.6], [3, 74, 1.4], [4, 77, 1.4], [6, 82, 2.6], [10, 81, 1.2], [11, 79, 1.2], [12, 77, 2.0], [14, 74, 1.0]],
  11: [[0, 76, 2.4], [3, 73, 1.6], [5, 69, 1.4], [7, 71, 1.2], [8, 73, 2.2], [11, 69, 1.2], [12, 67, 1.6], [14, 64, 1.8]],
  // A2 (12-15)
  12: [[0, 69, 2.2], [3, 74, 1.4], [4, 77, 2.4], [7, 75, 1.2], [8, 74, 1.6], [10, 72, 1.0], [11, 69, 2.0], [14, 72, 1.0]],
  13: [[0, 76, 2.2], [3, 79, 1.4], [4, 76, 1.4], [6, 74, 1.4], [8, 72, 2.2], [11, 74, 1.0], [12, 76, 1.8], [14, 79, 1.2]],
  14: [[0, 77, 2.6], [3, 74, 1.4], [4, 77, 1.4], [6, 82, 2.4], [9, 81, 1.2], [10, 79, 1.2], [11, 77, 1.2], [12, 74, 1.6], [14, 77, 1.0]],
  15: [[0, 76, 2.4], [3, 73, 1.6], [5, 69, 1.4], [7, 70, 1.0], [8, 69, 2.4], [12, 73, 1.0], [13, 69, 0.9], [14, 73, 1.0], [15, 76, 1.0]],
  // B1 (16-19)
  16: [[0, 74, 2.2], [3, 77, 1.4], [4, 82, 2.6], [7, 81, 1.0], [8, 79, 1.4], [10, 77, 1.2], [11, 74, 1.8], [14, 77, 1.0]],
  17: [[0, 76, 2.2], [3, 79, 1.4], [4, 84, 2.6], [7, 82, 1.0], [8, 79, 1.4], [10, 76, 1.2], [11, 79, 1.8], [14, 81, 1.0]],
  18: [[0, 81, 2.6], [3, 77, 1.2], [4, 74, 1.4], [6, 75, 1.4], [8, 74, 2.0], [11, 72, 1.2], [12, 69, 1.8], [14, 72, 1.0]],
  19: [[0, 74, 2.4], [3, 77, 1.2], [4, 81, 1.6], [6, 79, 1.2], [8, 77, 2.0], [11, 75, 1.2], [12, 74, 2.8]],
  // B2 (20-23)
  20: [[0, 74, 2.2], [3, 77, 1.4], [4, 82, 2.6], [7, 81, 1.0], [8, 79, 1.4], [10, 77, 1.2], [11, 74, 1.8], [14, 77, 1.0]],
  21: [[0, 76, 2.2], [3, 79, 1.4], [4, 84, 2.6], [7, 82, 1.0], [8, 81, 1.2], [9, 79, 1.0], [10, 76, 1.2], [11, 79, 1.6], [12, 82, 2.0], [14, 84, 1.0]],
  22: [[0, 86, 2.2], [2, 81, 1.2], [4, 77, 1.6], [6, 75, 1.2], [8, 74, 2.2], [11, 77, 1.2], [12, 81, 2.0], [14, 79, 1.0]],
  23: [[0, 76, 2.4], [3, 73, 1.6], [5, 69, 1.4], [7, 73, 1.2], [8, 76, 1.8], [10, 77, 1.2], [11, 76, 1.2], [12, 73, 1.8], [14, 69, 2.4]],
  // D finale (28-31)
  28: [[0, 69, 1.8], [2, 72, 1.0], [3, 74, 1.4], [4, 77, 2.4], [7, 75, 1.2], [8, 74, 1.6], [10, 72, 1.0], [11, 74, 1.2], [12, 69, 1.8], [14, 72, 1.0]],
  29: [[0, 76, 2.2], [3, 79, 1.4], [4, 76, 1.2], [6, 79, 1.2], [8, 81, 2.4], [11, 79, 1.2], [12, 76, 1.8], [14, 74, 1.0]],
  30: [[0, 77, 2.6], [3, 74, 1.2], [4, 77, 1.4], [6, 82, 2.6], [10, 81, 1.2], [11, 79, 1.2], [12, 77, 2.0], [14, 74, 1.0]],
  31: [[0, 76, 2.4], [3, 73, 1.6], [5, 69, 1.4], [7, 70, 1.0], [8, 73, 2.0], [10, 76, 1.2], [11, 81, 1.4], [12, 79, 1.4], [13, 76, 1.0], [14, 73, 1.2], [15, 69, 2.4]],
};

// Lonely whistle melody over the C breakdown (bars 24-27)
const WHISTLE = {
  24: [[0, 69, 4.4], [4, 74, 2.6], [6, 75, 1.4], [8, 74, 3.8], [12, 72, 1.6], [14, 69, 2.6]],
  25: [[0, 70, 3.8], [4, 75, 3.0], [6, 74, 1.4], [8, 75, 2.6], [11, 79, 1.4], [12, 77, 2.2], [14, 75, 1.5]],
  26: [[0, 74, 3.8], [4, 77, 2.6], [6, 79, 1.4], [8, 77, 2.2], [10, 74, 1.6], [12, 70, 2.8]],
  27: [[0, 69, 3.6], [4, 73, 2.6], [6, 76, 1.8], [8, 74, 2.2], [10, 73, 1.6], [12, 69, 4.0]],
};

// Driving bass: [localStep, semitoneOffset, durationInSteps, gain]
const BASS_FULL = [
  [0, 0, 1.8, 0.15], [2, 0, 0.75, 0.095], [3, 0, 0.75, 0.105], [4, 0, 0.9, 0.115],
  [6, 0, 1.4, 0.14], [7, 0, 0.7, 0.095], [8, 0, 1.3, 0.15], [10, 7, 0.75, 0.105],
  [11, 0, 1.2, 0.135], [12, 0, 0.9, 0.11], [14, 12, 0.75, 0.105], [15, 7, 0.75, 0.1],
];
const BASS_BREAK = [
  [0, 0, 2.8, 0.13], [4, 0, 1.4, 0.095], [6, 7, 0.9, 0.09], [8, 0, 2.2, 0.125],
  [12, 0, 1.5, 0.1], [14, 7, 0.8, 0.09],
];
const BASS_BUILD = [
  [0, 0, 1.2, 0.115], [2, 0, 0.9, 0.1], [4, 0, 1.2, 0.11], [6, 0, 0.9, 0.105],
  [8, 0, 1.2, 0.12], [10, 0, 0.9, 0.11], [12, 0, 1.2, 0.125], [14, 0, 0.9, 0.115], [15, 12, 0.7, 0.11],
];

const sectionOf = (bar) => {
  if (bar < 2) return 'i1';
  if (bar < 4) return 'i2';
  if (bar < 8) return 'i3';
  if (bar < 16) return 'A';
  if (bar < 24) return 'B';
  if (bar < 28) return 'C';
  return 'D';
};

export default {
  id: 'desert',
  name: 'Cactus Canyon',
  bpm: 116,
  stepsPerBar: 16,
  bars: 32,
  swing: 0.028,
  filterHz: 7200,
  volume: 1.15,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const chord = CHORDS[PROG[bar % PROG.length]];
    const sec = sectionOf(bar);
    const full = sec === 'A' || sec === 'B' || sec === 'D';
    const isBuild = bar === 27;

    // ---- harmony: warm sun-baked pad per bar ------------------------------
    if (local === 0) {
      const cfg = PAD_CFG[sec];
      kit.pad(t, stepDur * 16, chord.pad, {
        gain: cfg.gain, cutoff: cfg.cutoff, attack: cfg.attack, release: cfg.release, q: 0.6, pan: 0,
      });
    }

    // ---- section FX: crashes, sparkles, risers ----------------------------
    if (local === 0) {
      if (bar === 0) kit.crash(t, 0.026, { decay: 1.1, pan: 0.18 });
      else if (bar === 8) kit.crash(t, 0.038, { decay: 1.3, pan: 0.18 });
      else if (bar === 16) kit.crash(t, 0.04, { decay: 1.3, pan: 0.18 });
      else if (bar === 24) {
        kit.crash(t, 0.028, { decay: 1.5, pan: -0.15 });
        kit.sparkle(t + 0.03, [74, 77, 81, 86], { gain: 0.03, spacing: 0.07, decay: 1.3, pan: 0.25 });
      } else if (bar === 28) {
        kit.crash(t, 0.044, { decay: 1.35, pan: 0.18 });
        kit.sparkle(t + 0.02, [86, 81, 77, 74], { gain: 0.028, spacing: 0.055, decay: 1.1, pan: -0.25 });
      }
    }
    if (local === 8 && (bar === 7 || bar === 15 || bar === 23)) {
      kit.riser(t, stepDur * 8, { gain: bar === 15 ? 0.03 : 0.027, freq: 320, freqEnd: 5200, q: 1.2, pan: 0.1 });
    }
    if (local === 0 && isBuild) {
      kit.riser(t, stepDur * 16, { gain: 0.034, freq: 220, freqEnd: 5200, q: 1.2, pan: 0.1 });
    }

    // ---- twangy pluck riff (rests during the breakdown) -------------------
    if (sec !== 'C') {
      const pat = sec === 'i1' ? RIFF_INTRO1 : sec === 'i2' ? RIFF_INTRO2
        : (sec === 'B' || sec === 'D') ? RIFF_B : RIFF_A;
      const idx = pat[local];
      if (idx != null) {
        const accent = local === 0 || local === 8 ? 1.2 : local % 4 === 0 ? 1.05 : 0.92;
        const secGain = sec === 'D' ? 1.05 : sec === 'i1' ? 0.85 : 1;
        kit.pluck(t, chord.riff[idx], {
          gain: 0.048 * accent * secGain, dur: 0.15, wave: 'sawtooth',
          cutoff: 3100, cutoffEnd: 760, q: 2.2, detune: 5, pan: -0.28,
        });
      }
    }

    // ---- lead: lonely whistle in C, twang lead in A / B / D ---------------
    if (sec === 'C') {
      const phrase = WHISTLE[bar];
      if (phrase) {
        for (const [at, midi, steps] of phrase) {
          if (local !== at) continue;
          kit.whistle(t, midi, {
            gain: 0.056, dur: steps * stepDur, attack: 0.05, release: 0.2, cutoff: 2500,
            vibrato: 10, vibratoRate: 4.7, pan: 0.14,
          });
        }
      }
    } else {
      const phrase = LEAD[bar];
      if (phrase) {
        for (const [at, midi, steps] of phrase) {
          if (local !== at) continue;
          const isD = sec === 'D';
          kit.lead(t, midi, {
            gain: sec === 'A' ? 0.05 : isD ? 0.055 : 0.052,
            dur: steps * stepDur, release: 0.1, attack: 0.012, wave: 'sawtooth',
            cutoff: 2300, q: 2.0, detune: 5, vibrato: 7, vibratoRate: 5.4, pan: 0.12,
          });
          if (isD) {
            kit.pluck(t, midi, {
              gain: 0.03, dur: 0.15, wave: 'sawtooth', cutoff: 3200, cutoffEnd: 1100,
              q: 2.4, detune: 4, pan: -0.2,
            });
          }
        }
      }
    }

    // ---- cinematic brass chord stabs in the lift and finale ---------------
    if ((sec === 'B' || sec === 'D') && (local === 0 || local === 6)) {
      for (const m of chord.brass) {
        kit.brass(t, m, {
          gain: local === 0 ? 0.034 : 0.028, dur: local === 0 ? 0.24 : 0.14, release: 0.1,
          attack: 0.02, cutoff: 950, cutoffPeak: 2800, q: 1.4, detune: 5, pan: 0.24,
        });
      }
    }

    // ---- bass locked to the kick and chord roots --------------------------
    if (sec === 'i1') {
      if (local === 0) kit.bass(t, chord.root, { ...BASS_BASE, gain: 0.115, dur: 0.32 });
      if (local === 8) kit.bass(t, chord.root, { ...BASS_BASE, gain: 0.095, dur: 0.22 });
    } else if (sec === 'C') {
      const pat = isBuild ? BASS_BUILD : BASS_BREAK;
      for (const [at, off, steps, gain] of pat) {
        if (local !== at) continue;
        kit.bass(t, chord.root + off, { ...BASS_BASE, gain, dur: steps * stepDur });
      }
    } else {
      const scale = sec === 'i2' ? 0.82 : sec === 'i3' ? 0.9 : sec === 'B' ? 1.04 : sec === 'D' ? 1.08 : 1;
      for (const [at, off, steps, gain] of BASS_FULL) {
        if (local !== at) continue;
        kit.bass(t, chord.root + off, { ...BASS_BASE, gain: gain * scale, dur: steps * stepDur });
      }
    }

    // ---- kick --------------------------------------------------------------
    if (sec === 'i1') {
      if (local === 0) kit.kick(t, 0.17);
      if (local === 8) kit.kick(t, 0.14);
    } else if (sec === 'i2') {
      if (local === 0) kit.kick(t, 0.185);
      else if (local === 6) kit.kick(t, 0.14);
      else if (local === 8) kit.kick(t, 0.165);
      else if (local === 11) kit.kick(t, 0.11);
    } else if (sec === 'i3') {
      if (local === 0) kit.kick(t, 0.2);
      else if (local === 6) kit.kick(t, 0.15);
      else if (local === 8) kit.kick(t, 0.18);
      else if (local === 11) kit.kick(t, 0.125);
    } else if (sec === 'A' || sec === 'B') {
      const boost = sec === 'B' ? 1.03 : 1;
      if (local === 0) kit.kick(t, 0.205 * boost);
      else if (local === 6) kit.kick(t, 0.15 * boost);
      else if (local === 8) kit.kick(t, 0.185 * boost);
      else if (local === 11) kit.kick(t, 0.13 * boost);
      else if (local === 14 && bar % 2 === 1) kit.kick(t, 0.105);
    } else if (sec === 'C') {
      if (!isBuild) {
        if (local === 0) kit.kick(t, 0.185);
        else if (local === 8) kit.kick(t, 0.14);
      } else {
        if (local === 0) kit.kick(t, 0.19);
        else if (local === 4) kit.kick(t, 0.125);
        else if (local === 8) kit.kick(t, 0.165);
        else if (local === 12) kit.kick(t, 0.165);
        else if (local === 14) kit.kick(t, 0.105);
      }
    } else if (sec === 'D') {
      if (local === 0) kit.kick(t, 0.22);
      else if (local === 4) kit.kick(t, 0.105);
      else if (local === 6) kit.kick(t, 0.16);
      else if (local === 8) kit.kick(t, 0.2);
      else if (local === 11) kit.kick(t, 0.14);
      else if (local === 14) kit.kick(t, 0.11);
    }

    // ---- snare backbeat -----------------------------------------------------
    if (local === 4 || local === 12) {
      if (sec === 'i2') kit.snare(t, local === 4 ? 0.046 : 0.05);
      else if (sec === 'i3') kit.snare(t, local === 4 ? 0.05 : 0.055);
      else if (sec === 'A') kit.snare(t, local === 4 ? 0.055 : 0.06);
      else if (sec === 'B') kit.snare(t, local === 4 ? 0.058 : 0.064);
      else if (sec === 'D') kit.snare(t, local === 4 ? 0.062 : 0.068);
    }

    // ---- rim clicks ---------------------------------------------------------
    if (bar < 2) {
      if (local === 4 || local === 12) kit.rim(t, 0.04, { freq: 1700, decay: 0.035, pan: -0.25 });
    } else if (bar < 4) {
      if (local === 2 || local === 10) kit.rim(t, 0.028, { freq: 1750, decay: 0.032, pan: -0.25 });
    } else if (sec === 'i3' || sec === 'A') {
      if (local === 4 || local === 12) kit.rim(t, 0.028, { freq: 1700, decay: 0.03, pan: -0.25 });
    } else if (sec === 'B' || sec === 'D') {
      if (local === 5 || local === 13) kit.rim(t, 0.03, { freq: 1850, decay: 0.03, pan: -0.28 });
    } else if (sec === 'C') {
      if (local === 4 || local === 12) kit.rim(t, 0.036, { freq: 1700, decay: 0.04, pan: -0.25 });
    }

    // ---- handclaps ----------------------------------------------------------
    if (local === 4 || local === 12) {
      if (sec === 'i3') {
        if (local === 12) kit.clap(t, 0.038, { pan: 0.2 });
      } else if (sec === 'A') {
        kit.clap(t, 0.04, { pan: 0.2 });
      } else if (sec === 'B' || sec === 'D') {
        kit.clap(t, 0.047, { pan: 0.2 });
      }
    }
    if (isBuild && local === 12) kit.clap(t, 0.04, { pan: 0.2 });
    if (isBuild && local === 15) kit.clap(t, 0.046, { pan: 0.2 });

    // ---- hats: off-beat closed hats with an open-hat lift -------------------
    if (sec !== 'C') {
      const hg = sec === 'i1' ? 0.013 : sec === 'i2' ? 0.015 : sec === 'i3' ? 0.017
        : sec === 'A' ? 0.019 : sec === 'B' ? 0.021 : 0.022;
      if (local === 2 || local === 6 || local === 10) kit.hat(t, hg, { decay: 0.035, pan: 0.14 });
      if (local === 14) kit.openHat(t, hg * 0.98, { decay: 0.13, pan: 0.14 });
    }

    // ---- tambourine-like shaker ---------------------------------------------
    if (sec === 'C' && !isBuild) {
      if (local % 2 === 0) {
        kit.shaker(t, local % 4 === 0 ? 0.017 : 0.013, { decay: 0.06, freq: 5400, attack: 0.014, pan: 0.3 });
      }
    } else if (isBuild) {
      kit.shaker(t, 0.011 + local * 0.0006, { decay: 0.05, freq: 5600, attack: 0.012, pan: 0.3 });
    } else {
      const sg = local % 4 === 0 ? 0.019 : local % 2 === 0 ? 0.014 : 0.0105;
      kit.shaker(t, sg, { decay: 0.046, freq: 5600, attack: 0.012, pan: 0.3 });
    }

    // ---- galloping tom pattern ----------------------------------------------
    if (sec === 'i3' && bar < 7) {
      if (local === 14) kit.tom(t, 140, 0.055, { decay: 0.18, pitchTime: 0.11, pan: 0.2 });
      if (local === 15) kit.tom(t, 88, 0.068, { decay: 0.2, pitchTime: 0.12, pan: -0.2 });
    }
    if (sec === 'C' && !isBuild) {
      if (local === 14) kit.tom(t, 96, 0.062, { decay: 0.2, pitchTime: 0.12, pan: -0.2 });
    }
    if (sec === 'B' || sec === 'D') {
      const dg = sec === 'D' ? 1.12 : 1;
      const tail = bar === 23 || bar === 31;
      if (local === 2) kit.tom(t, 150, 0.05 * dg, { decay: 0.18, pitchTime: 0.11, pan: 0.2 });
      if (local === 3) kit.tom(t, 162, 0.058 * dg, { decay: 0.18, pitchTime: 0.11, pan: 0.2 });
      if (local === 9) kit.tom(t, 118, 0.055 * dg, { decay: 0.19, pitchTime: 0.11, pan: -0.15 });
      if (local === 10) kit.tom(t, 126, 0.062 * dg, { decay: 0.19, pitchTime: 0.11, pan: -0.15 });
      if (!tail && local === 14) kit.tom(t, 142, 0.06 * dg, { decay: 0.19, pitchTime: 0.11, pan: 0.1 });
      if (!tail && local === 15) kit.tom(t, 86, 0.075 * dg, { decay: 0.2, pitchTime: 0.12, pan: -0.2 });
      if (sec === 'D' && local === 7) kit.tom(t, 108, 0.052, { decay: 0.18, pitchTime: 0.11, pan: -0.15 });
    }

    // ---- fills & builds at phrase ends --------------------------------------
    if (bar === 3) {
      if (local === 14) kit.snare(t, 0.034);
      if (local === 15) kit.snare(t, 0.044);
    }
    if (bar === 7) {
      if (local === 13) kit.snare(t, 0.032);
      if (local === 14) {
        kit.snare(t, 0.046);
        kit.tom(t, 150, 0.058, { decay: 0.18, pitchTime: 0.11, pan: 0.2 });
      }
      if (local === 15) {
        kit.snare(t, 0.056);
        kit.tom(t, 96, 0.075, { decay: 0.2, pitchTime: 0.12, pan: -0.2 });
      }
    }
    if (bar === 15) {
      if (local === 13) kit.snare(t, 0.038);
      if (local === 14) {
        kit.snare(t, 0.048);
        kit.tom(t, 150, 0.062, { decay: 0.18, pitchTime: 0.11, pan: 0.2 });
      }
      if (local === 15) {
        kit.snare(t, 0.058);
        kit.tom(t, 96, 0.08, { decay: 0.2, pitchTime: 0.12, pan: -0.2 });
      }
    }
    if (bar === 23) {
      if (local === 10) kit.snare(t, 0.03);
      if (local === 11) kit.snare(t, 0.034);
      if (local === 13) {
        kit.snare(t, 0.044);
        kit.tom(t, 152, 0.062, { decay: 0.18, pitchTime: 0.11, pan: 0.2 });
      }
      if (local === 14) {
        kit.snare(t, 0.05);
        kit.tom(t, 132, 0.068, { decay: 0.19, pitchTime: 0.11, pan: 0 });
      }
      if (local === 15) {
        kit.snare(t, 0.058);
        kit.tom(t, 92, 0.082, { decay: 0.2, pitchTime: 0.12, pan: -0.2 });
      }
    }
    if (isBuild) {
      if (local >= 8 && local <= 15) {
        const roll = [0.022, 0.028, 0.032, 0.036, 0.04, 0.046, 0.052, 0.06];
        kit.snare(t, roll[local - 8]);
      }
      if (local === 12) kit.tom(t, 150, 0.058, { decay: 0.18, pitchTime: 0.11, pan: 0.2 });
      if (local === 14) kit.tom(t, 104, 0.07, { decay: 0.2, pitchTime: 0.11, pan: -0.1 });
      if (local === 15) kit.tom(t, 82, 0.08, { decay: 0.2, pitchTime: 0.12, pan: -0.2 });
    }
    if (bar === 31) {
      if (local === 13) {
        kit.snare(t, 0.04);
        kit.tom(t, 155, 0.055, { decay: 0.18, pitchTime: 0.11, pan: 0.2 });
      }
      if (local === 14) {
        kit.snare(t, 0.052);
        kit.tom(t, 126, 0.07, { decay: 0.19, pitchTime: 0.11, pan: 0 });
      }
      if (local === 15) {
        kit.snare(t, 0.06);
        kit.tom(t, 90, 0.082, { decay: 0.2, pitchTime: 0.12, pan: -0.2 });
      }
    }
  },
};
