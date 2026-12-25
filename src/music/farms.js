// Farms theme: "Barnyard Bend" — a sunny country-rock hoedown at 124 BPM.
// Banjo-ish pluck runs, a fiddle-ish lead, bouncy root-fifth bass, stomp-clap
// shuffle drums and a playful handclap breakdown. G major, 24 bars (~93 s).

const TOTAL_BARS = 24;

const CH = {
  G:  { root: 43, triad: [55, 59, 62],     pad: [55, 59, 62, 67], banjo: [67, 71, 74, 79] }, // G
  C:  { root: 48, triad: [55, 60, 64],     pad: [55, 60, 64, 67], banjo: [67, 72, 76, 79] }, // C
  D:  { root: 50, triad: [57, 62, 66],     pad: [57, 62, 66, 69], banjo: [66, 69, 74, 78] }, // D
  D7: { root: 50, triad: [57, 60, 62, 66], pad: [57, 60, 62, 66], banjo: [66, 69, 72, 78] }, // D7
  Em: { root: 40, triad: [55, 59, 64],     pad: [52, 55, 59, 64], banjo: [64, 67, 71, 76] }, // Em
  A7: { root: 45, triad: [57, 61, 64, 67], pad: [57, 61, 64, 67], banjo: [64, 67, 69, 73] }, // A7
};

// Intro (0-3) | A (4-11) | B (12-19) | breakdown (20-21) | outro/turnaround (22-23)
const PROG = [
  'G', 'G', 'C', 'D7',
  'G', 'C', 'G', 'D', 'Em', 'C', 'D7', 'G',
  'C', 'G', 'Em', 'C', 'A7', 'D', 'C', 'D7',
  'G', 'C', 'G', 'D7',
];

// Melody events: [localStep, midi, holdSteps]
const BANJO_MELODY = {
  // Intro hook
  0: [[0, 67, 2], [2, 71], [3, 74], [4, 79, 2], [6, 74], [7, 71], [8, 74], [10, 71], [11, 74], [12, 79, 2], [14, 76], [15, 74]],
  1: [[0, 67, 2], [2, 71], [3, 74], [4, 79, 2], [6, 81], [7, 79], [8, 76], [10, 74], [11, 71], [12, 74, 2], [14, 71], [15, 74]],
  2: [[0, 72, 2], [2, 76], [3, 79], [4, 76], [6, 72], [7, 76], [8, 79, 2], [10, 76], [11, 72], [12, 76], [13, 79], [14, 76], [15, 72]],
  3: [[0, 74, 2], [2, 78], [3, 81], [4, 78], [6, 74], [7, 72], [8, 74, 2], [10, 78], [11, 81], [12, 72], [13, 74], [14, 78], [15, 81]],
  // A-section call 1
  4: [[0, 79, 2], [2, 74], [3, 71], [4, 74, 2], [6, 76], [7, 74], [8, 71], [10, 74], [11, 79], [12, 83, 2], [14, 81], [15, 79]],
  5: [[0, 79, 2], [2, 76], [3, 72], [4, 76, 2], [6, 79], [7, 76], [8, 72], [10, 76], [11, 79], [12, 79, 2], [14, 76], [15, 74]],
  // A-section call 2
  8: [[0, 76, 2], [2, 79], [3, 83], [4, 79, 2], [6, 76], [7, 74], [8, 71], [10, 74], [11, 76], [12, 79, 2], [14, 83], [15, 79]],
  9: [[0, 79, 2], [2, 76], [3, 72], [4, 76, 2], [6, 79], [7, 81], [8, 79], [10, 76], [11, 79], [12, 81, 2], [14, 76], [15, 74]],
  // Playful breakdown call
  20: [[0, 79, 2], [2, 74], [3, 71], [6, 74, 2], [10, 79], [11, 74], [12, 71], [14, 74]],
  21: [[0, 72, 2], [2, 76], [3, 79], [6, 84, 2], [8, 79], [10, 76], [11, 72]],
  // Outro / turnaround
  22: [[0, 79, 2], [2, 74], [3, 71], [4, 74, 2], [6, 76], [7, 74], [8, 71], [10, 74], [11, 79], [12, 83, 2], [14, 81], [15, 79]],
  23: [[0, 74, 2], [2, 78], [3, 81], [4, 78, 2], [6, 74], [7, 72], [8, 74, 2], [10, 78], [11, 81], [12, 84, 2], [14, 78]],
};

// Fiddle events: [localStep, midi, holdSteps, harmonyMidi (double-stop) | null]
const FIDDLE = {
  // A-section answers to the banjo call
  6:  [[0, 79, 2, 74], [2, 83, 1, 79], [3, 81], [4, 79, 2, 74], [6, 76], [7, 74], [8, 79, 1, 74], [10, 83, 1, 79], [11, 81], [12, 79, 2, 74], [14, 76], [15, 74]],
  7:  [[0, 78, 2, 74], [2, 81, 1, 78], [3, 78], [4, 74, 2, 69], [6, 78], [7, 81], [8, 86, 2, 83], [10, 83, 1, 78], [11, 81], [12, 78, 2, 74], [14, 81, 1, 78], [15, 78]],
  10: [[0, 78, 2, 74], [2, 81, 1, 78], [3, 84, 1, 81], [4, 81, 2, 78], [6, 78], [7, 74], [8, 78, 1, 74], [10, 81, 1, 78], [11, 84, 1, 81], [12, 81, 2, 78], [14, 78], [15, 74]],
  11: [[0, 79, 2, 74], [2, 83, 1, 79], [3, 86, 1, 83], [4, 83, 2, 79], [6, 81], [7, 79], [8, 74, 2, 71], [10, 79, 1, 74], [11, 81], [12, 83, 2, 79], [14, 81], [15, 79]],
  // B-section main tune
  12: [[0, 76, 2, 72], [2, 79, 1, 76], [4, 84, 2, 79], [6, 79], [7, 76], [8, 79, 1, 76], [10, 81], [11, 79], [12, 76, 1, 72], [13, 74], [14, 72], [15, 74]],
  13: [[0, 74, 2, 71], [2, 71], [3, 74], [4, 79, 2, 74], [6, 76], [7, 74], [8, 71], [10, 74], [11, 79], [12, 83, 2, 79], [14, 81], [15, 79]],
  14: [[0, 79, 2, 76], [2, 83, 1, 79], [4, 79, 2, 76], [6, 76], [7, 79], [8, 83, 1, 79], [10, 79], [11, 76], [12, 76, 2, 71], [14, 79], [15, 83]],
  15: [[0, 84, 2, 79], [2, 79], [3, 76], [4, 79, 2, 76], [6, 84, 1, 79], [7, 83], [8, 84, 2, 79], [10, 81], [11, 79], [12, 76, 2, 72], [14, 72], [15, 76]],
  16: [[0, 76, 2, 73], [2, 73], [3, 76], [4, 81, 2, 76], [6, 79], [7, 76], [8, 73, 1, 69], [10, 76], [11, 81], [12, 79, 2, 76], [13, 76], [14, 73], [15, 76]],
  17: [[0, 78, 2, 74], [2, 74], [3, 78], [4, 81, 2, 78], [6, 86, 1, 83], [7, 81], [8, 78, 1, 74], [10, 81], [11, 86, 1, 83], [12, 81, 2, 78], [14, 78], [15, 74]],
  18: [[0, 76, 2, 72], [2, 79], [3, 84], [4, 79, 2, 76], [6, 76], [7, 79], [8, 81, 1, 76], [10, 79], [11, 76], [12, 74, 2, 72], [14, 79], [15, 81]],
  19: [[0, 78, 2, 74], [2, 81, 1, 78], [3, 84, 1, 81], [4, 81, 2, 78], [6, 78], [7, 74], [8, 72, 1, 69], [10, 74], [11, 78], [12, 81, 2, 78], [13, 84], [14, 81, 1, 78], [15, 78]],
  // Fiddle pick-up out of the breakdown
  21: [[12, 72], [13, 74], [14, 76], [15, 79]],
  // Outro tune
  22: [[0, 74, 2, 71], [4, 79, 2, 74], [8, 74, 2, 71], [12, 83, 2, 79], [14, 81], [15, 79]],
  23: [[0, 78, 2, 74], [2, 81, 1, 78], [3, 84, 1, 81], [4, 81, 2, 78], [6, 78], [7, 74], [8, 78, 1, 74], [10, 81, 1, 78], [11, 84, 1, 81], [12, 86, 2, 81]],
};

// Pre-index melodies by [bar][local] once at load (immutable; no schedule state).
function indexByBar(map) {
  const out = Array.from({ length: TOTAL_BARS }, () =>
    Array.from({ length: 16 }, () => []));
  for (const [b, list] of Object.entries(map)) {
    for (const ev of list) {
      if (out[+b] && out[+b][ev[0]]) out[+b][ev[0]].push(ev);
    }
  }
  return out;
}
const BANJO_AT = indexByBar(BANJO_MELODY);
const FIDDLE_AT = indexByBar(FIDDLE);

const ROLL16 = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 0]; // local 0..14, rest on 15
const ROLL8 = [0, 1, 2, 3, 2, 1, 2, 3]; // even steps 0,2,...,14
const BASS_A = [
  [0, 0, 7, 0, 0, 12, 0, 7],
  [0, 0, 7, 0, 0, 7, 0, 12],
];

export default {
  id: 'farms',
  name: 'Barnyard Bend',
  bpm: 124,
  stepsPerBar: 16,
  bars: TOTAL_BARS,
  swing: 0.08,
  filterHz: 9000,
  volume: 1.45,

  schedule(kit, step, t, info) {
    const { local, bar, stepDur } = info;
    const chord = CH[PROG[bar]];
    const isIntro = bar < 4;
    const isA = bar >= 4 && bar < 12;
    const isB = bar >= 12 && bar < 20;
    const isBreak = bar === 20 || bar === 21;
    const isOutro = bar >= 22;
    const isFillBar = bar === 11 || bar === 19 || bar === 23;
    const fullGroove = isA || isB || isOutro;

    // ---- stomp (woody low thud) -------------------------------------------
    if (local === 0) {
      kit.noise(t, { type: 'lowpass', freq: 170, freqEnd: 55, q: 0.8, gain: 0.05, attack: 0.003, decay: 0.12 });
    }
    if (isBreak && local === 8) {
      kit.noise(t, { type: 'lowpass', freq: 170, freqEnd: 55, q: 0.8, gain: 0.055, attack: 0.003, decay: 0.12 });
    }

    // ---- kick --------------------------------------------------------------
    if (local === 0) {
      kit.kick(t, isB || isOutro ? 0.21 : isIntro ? 0.19 : 0.20, { decay: 0.28 });
    } else if (local === 8) {
      kit.kick(t, isB || isOutro ? 0.18 : isIntro ? 0.16 : isBreak ? 0.16 : 0.17, { decay: 0.26 });
    } else if (local === 14) {
      if ((isA || isB || isOutro) && !(isOutro && bar === 23)) {
        kit.kick(t, isB || isOutro ? 0.11 : 0.10, { decay: 0.2 });
      } else if (isIntro && bar >= 1) {
        kit.kick(t, 0.095, { decay: 0.2 });
      }
    } else if (local === 6) {
      if (isB || isOutro) kit.kick(t, 0.09, { decay: 0.2 });
      else if (isA && bar % 2 === 1) kit.kick(t, 0.075, { decay: 0.2 });
      else if (isIntro && bar === 3) kit.kick(t, 0.075, { decay: 0.2 });
    }

    // ---- snare shuffle & handclaps ----------------------------------------
    if (fullGroove) {
      if (local === 4) kit.snare(t, isB || isOutro ? 0.06 : 0.058, { decay: 0.12 });
      if (local === 12 && !isFillBar) kit.snare(t, isB || isOutro ? 0.066 : 0.064, { decay: 0.12 });
      if (local === 7 || local === 15) {
        kit.snare(t, isB || isOutro ? 0.026 : 0.022, { decay: 0.06, freq: 1900 });
      }
      if (local === 4) kit.clap(t, isB || isOutro ? 0.048 : 0.038, { decay: 0.14 });
      if (local === 12) kit.clap(t, isB || isOutro ? 0.052 : 0.042, { decay: 0.14 });
      if ((isB || isOutro) && local === 14) kit.clap(t, 0.028, { decay: 0.1 });
    } else if (isIntro) {
      if (bar === 0) {
        if (local === 4) kit.clap(t, 0.045, { decay: 0.14 });
        if (local === 12) kit.clap(t, 0.05, { decay: 0.14 });
      } else {
        if (local === 4 || local === 12) {
          kit.snare(t, 0.045, { decay: 0.11 });
          kit.clap(t, local === 4 ? 0.032 : 0.035, { decay: 0.13 });
        }
      }
    } else if (isBreak) {
      if (local === 4) kit.clap(t, 0.055, { decay: 0.15 });
      if (local === 12) kit.clap(t, 0.06, { decay: 0.15 });
      if (local === 14) kit.clap(t, 0.036, { decay: 0.1 });
      if (bar === 21 && local === 15) kit.clap(t, 0.04, { decay: 0.1 });
    }

    // ---- hats & shaker -----------------------------------------------------
    if (fullGroove) {
      if (local === 2 || local === 6 || local === 10 || local === 14) {
        if (local === 14 && bar % 2 === 0) kit.openHat(t, 0.022, { decay: 0.14 });
        else kit.hat(t, local === 14 ? 0.018 : 0.021, { decay: 0.04 });
      }
      if (local % 2 === 1) {
        kit.shaker(t, isB || isOutro ? 0.014 : 0.011, { decay: 0.05, pan: 0.35 });
      }
    } else if (isIntro && bar >= 1) {
      if (local === 2 || local === 6 || local === 10 || local === 14) {
        kit.hat(t, 0.017, { decay: 0.04 });
      }
      if (bar >= 2 && local % 2 === 1) kit.shaker(t, 0.011, { decay: 0.05, pan: 0.35 });
    }

    // ---- woody rim accents ------------------------------------------------
    if (isIntro && bar >= 2 && (local === 3 || local === 11)) kit.rim(t, 0.017, { pan: -0.25 });
    if (isA && (local === 3 || local === 11)) kit.rim(t, 0.019, { pan: -0.25 });
    if (isB && (local === 2 || local === 10)) kit.rim(t, 0.019, { pan: -0.25 });
    if (isOutro && (local === 3 || local === 11)) kit.rim(t, 0.019, { pan: -0.25 });
    if (isBreak && (local === 2 || local === 6 || local === 10 || local === 14)) {
      kit.rim(t, 0.021, { freq: 1850, decay: 0.03, pan: -0.25 });
    }

    // ---- fills, crash, sparkle, riser -------------------------------------
    if (bar === 3 && local >= 13) {
      kit.snare(t, local === 15 ? 0.07 : local === 14 ? 0.06 : 0.045, { decay: 0.08 });
    }
    if (bar === 11) {
      if (local === 12) kit.tom(t, 210, 0.065, { decay: 0.18, pan: 0.2 });
      if (local === 13) kit.snare(t, 0.045, { decay: 0.07 });
      if (local === 14) kit.tom(t, 170, 0.075, { decay: 0.18, pan: -0.15 });
      if (local === 15) kit.snare(t, 0.065, { decay: 0.09 });
    }
    if (bar === 19) {
      if (local === 12) kit.snare(t, 0.05, { decay: 0.09 });
      if (local === 13) kit.tom(t, 200, 0.065, { decay: 0.18, pan: 0.2 });
      if (local === 14) kit.tom(t, 165, 0.075, { decay: 0.18, pan: -0.15 });
      if (local === 15) kit.snare(t, 0.07, { decay: 0.1 });
    }
    if (bar === 23) {
      if (local === 12) kit.tom(t, 220, 0.07, { decay: 0.18, pan: 0.2 });
      if (local === 13) { kit.snare(t, 0.048, { decay: 0.08 }); kit.tom(t, 185, 0.07, { decay: 0.18, pan: 0.1 }); }
      if (local === 14) { kit.snare(t, 0.055, { decay: 0.09 }); kit.tom(t, 150, 0.08, { decay: 0.18, pan: -0.15 }); }
      if (local === 15) { kit.snare(t, 0.07, { decay: 0.1 }); kit.tom(t, 115, 0.085, { decay: 0.2, pan: -0.25 }); }
    }
    if (local === 0 && (bar === 0 || bar === 4 || bar === 8 || bar === 12 || bar === 22)) {
      kit.crash(t, bar === 8 ? 0.028 : bar === 0 ? 0.038 : 0.042, { decay: 1.1, pan: bar % 8 === 4 ? 0.2 : -0.15 });
    }
    if (local === 0 && bar === 0) {
      kit.sparkle(t, [79, 83, 86, 91], { gain: 0.026, spacing: 0.055, decay: 1.2, pan: 0.25 });
    }
    if (local === 0 && bar === 12) {
      kit.sparkle(t, [76, 79, 84, 88], { gain: 0.024, spacing: 0.055, decay: 1.2, pan: 0.25 });
    }
    if (local === 0 && bar === 22) {
      kit.sparkle(t, [79, 83, 86, 91], { gain: 0.03, spacing: 0.055, decay: 1.2, pan: 0.25 });
    }
    if ((bar === 3 || bar === 21 || bar === 23) && local === 8) {
      kit.riser(t, stepDur * 8, { gain: bar === 21 ? 0.032 : 0.036, freq: 380, freqEnd: 6000, q: 1.4, pan: -0.15 });
    }

    // ---- bass: bouncy root-fifth walk -------------------------------------
    const bassOpts = { cutoff: 380, q: 1.1, sub: 0.22, bite: 0.1, attack: 0.012 };
    if (isIntro && bar < 2) {
      if (local === 0) kit.bass(t, chord.root, { ...bassOpts, gain: 0.14, dur: 0.42 });
      if (local === 4) kit.bass(t, chord.root + 7, { ...bassOpts, gain: 0.1, dur: 0.22 });
      if (local === 8) kit.bass(t, chord.root, { ...bassOpts, gain: 0.125, dur: 0.36 });
      if (local === 12) kit.bass(t, chord.root + 7, { ...bassOpts, gain: 0.1, dur: 0.22 });
      if (local === 14) kit.bass(t, chord.root + 12, { ...bassOpts, gain: 0.08, dur: 0.14 });
    } else if (isBreak) {
      if (local === 0) kit.bass(t, chord.root, { ...bassOpts, gain: 0.15, dur: 0.44 });
      if (local === 8) kit.bass(t, chord.root, { ...bassOpts, gain: 0.13, dur: 0.32 });
      if (local === 12) kit.bass(t, chord.root + 7, { ...bassOpts, gain: 0.115, dur: 0.24 });
      if (local === 14) kit.bass(t, chord.root + 7, { ...bassOpts, gain: 0.1, dur: 0.18 });
      if (bar === 21 && local === 15) kit.bass(t, chord.root + 12, { ...bassOpts, gain: 0.08, dur: 0.1 });
    } else {
      const pattern = BASS_A[bar % 2];
      if (local % 2 === 0) {
        const idx = local / 2;
        const off = pattern[idx];
        const gain = local === 0 ? 0.15 : local === 8 ? 0.14 : 0.115;
        const dur = local === 0 ? 0.32 : local === 8 ? 0.28 : 0.21;
        kit.bass(t, chord.root + off, { ...bassOpts, gain, dur });
      } else if ((isB || isOutro) && local === 15) {
        kit.bass(t, chord.root + 12, { ...bassOpts, gain: 0.08, dur: 0.1 });
      }
    }

    // ---- keys chops & pad --------------------------------------------------
    if ((isIntro && bar >= 2) && (local === 4 || local === 12)) {
      kit.chord(t, chord.triad, { voice: 'keys', gain: 0.027, dur: 0.13, cutoff: 2400, attack: 0.008, pan: 0.15 });
    }
    if (fullGroove && (local === 4 || local === 12)) {
      kit.chord(t, chord.triad, { voice: 'keys', gain: 0.029, dur: 0.13, cutoff: 2600, attack: 0.008, pan: 0.15 });
    }
    if ((isB || isOutro) && local === 14) {
      kit.chord(t, chord.triad, { voice: 'keys', gain: 0.022, dur: 0.1, cutoff: 2400, attack: 0.008, pan: 0.15 });
    }
    if (local === 0) {
      let padGain = 0;
      let padCut = 1400;
      let padDur = stepDur * 15;
      let padAttack = 0.08;
      if (isIntro && bar >= 2) { padGain = 0.036; padCut = 1400; padDur = stepDur * 14; }
      else if (isA) { padGain = 0.026; padCut = 1200; }
      else if (isB) { padGain = 0.042; padCut = 1600; padAttack = 0.06; }
      else if (isBreak) { padGain = 0.048; padCut = 1500; padAttack = 0.05; }
      else if (isOutro) { padGain = 0.048; padCut = 1600; padAttack = 0.05; padDur = bar === 23 ? stepDur * 14 : stepDur * 15; }
      if (padGain > 0) {
        kit.pad(t, padDur, chord.pad, { gain: padGain, cutoff: padCut, attack: padAttack, release: 0.24, detune: 4 });
      }
    }

    // ---- banjo: melody calls, rolls and breakdown -------------------------
    for (const ev of BANJO_AT[bar][local]) {
      const hold = ev[2] || 1;
      const accent = local === 0 || local === 4 || local === 8 || local === 12;
      kit.pluck(t, ev[1], {
        gain: accent ? 0.05 : 0.039,
        dur: Math.min(0.45, Math.max(0.11, hold * stepDur * 0.95)),
        attack: 0.003,
        wave: 'sawtooth',
        cutoff: 3200,
        cutoffEnd: 800,
        q: 2.8,
        detune: 5,
        pan: -0.35,
      });
    }
    if (isA && (bar === 6 || bar === 7 || bar === 10 || bar === 11) && local % 2 === 0) {
      const note = chord.banjo[ROLL8[local / 2]];
      kit.pluck(t, note, {
        gain: local === 0 || local === 8 ? 0.032 : 0.027,
        dur: 0.18,
        attack: 0.003,
        wave: 'sawtooth',
        cutoff: 2800,
        cutoffEnd: 850,
        q: 2.6,
        detune: 5,
        pan: -0.42,
      });
    }
    if (isB && local <= 14) {
      const note = chord.banjo[ROLL16[local]];
      kit.pluck(t, note, {
        gain: local % 4 === 0 ? 0.03 : 0.023,
        dur: 0.13,
        attack: 0.003,
        wave: 'sawtooth',
        cutoff: 2800,
        cutoffEnd: 850,
        q: 2.6,
        detune: 5,
        pan: -0.42,
      });
    }

    // ---- fiddle: answers, B-section tune, double stops --------------------
    for (const ev of FIDDLE_AT[bar][local]) {
      const hold = ev[2] || 1;
      const dur = Math.max(0.1, hold * stepDur * 0.92);
      const accent = hold >= 2;
      const opts = {
        gain: accent ? 0.055 : 0.046,
        dur,
        attack: 0.022,
        release: 0.08,
        wave: 'sawtooth',
        cutoff: 2050,
        q: 1.5,
        detune: 5,
        vibrato: accent ? 12 : 5,
        vibratoRate: 5.6,
        pan: 0.28,
      };
      kit.lead(t, ev[1], opts);
      if (Number.isFinite(ev[3])) {
        kit.lead(t, ev[3], { ...opts, gain: accent ? 0.033 : 0.027, cutoff: 1750, detune: 3, pan: 0.36 });
      }
    }
  },
};
