// Pine Hollow — pine forest lake circuit theme (116 BPM).
// Misty forest folk-tronica in A natural minor / A minor pentatonic:
// warm round bass, wide-filter pads, acoustic-ish plucked figures and keys,
// brushed shaker and hat shuffle, woody rim/tom percussion, handclaps, and a
// wistful whistle melody that gradually opens up across the loop.
//
// Form (40 bars, 16th-note grid, 8-bar sections):
//   0-7   Intro     — mist wash, pad/pluck/bell atmosphere, groove eases in at bar 4
//   8-15  A1        — full groove, whistle states the theme softly
//  16-23  A2        — brighter pads/air pad, busier plucks, fuller whistle variation
//  24-31  B (bridge)— Dm–Dm–Am–Am–F–F–G–G; spacious lift then build back
//  32-39  A3        — open finale variation, rolls cleanly into the loop start

const CHORDS_MAIN = [
  { root: 45, pad: [57, 60, 64, 71], arp: [69, 72, 76, 79, 83] }, // Am(add9)
  { root: 45, pad: [57, 60, 64, 67], arp: [69, 72, 76, 79, 81] }, // Am7
  { root: 41, pad: [53, 57, 60, 64], arp: [65, 69, 72, 76, 79] }, // Fmaj9
  { root: 41, pad: [53, 57, 60, 67], arp: [65, 69, 72, 76, 81] }, // Fadd9
  { root: 36, pad: [48, 55, 62, 64], arp: [64, 67, 72, 74, 79] }, // Cadd9
  { root: 36, pad: [48, 55, 59, 64], arp: [64, 67, 71, 72, 76] }, // Cmaj7
  { root: 43, pad: [55, 59, 62, 64], arp: [67, 71, 74, 76, 79] }, // G6
  { root: 43, pad: [55, 59, 62, 69], arp: [67, 69, 71, 74, 79] }, // G(add9)
];

const CHORDS_BRIDGE = [
  { root: 38, pad: [50, 53, 57, 60], arp: [62, 65, 69, 72, 76] }, // Dm9
  { root: 38, pad: [50, 53, 57, 60], arp: [62, 65, 69, 72, 74] }, // Dm7
  { root: 45, pad: [57, 60, 64, 67], arp: [69, 72, 76, 79, 81] }, // Am7
  { root: 45, pad: [57, 60, 64, 71], arp: [69, 72, 76, 79, 83] }, // Am(add9)
  { root: 41, pad: [53, 57, 60, 64], arp: [65, 69, 72, 76, 79] }, // Fmaj9
  { root: 41, pad: [53, 57, 60, 67], arp: [65, 69, 72, 76, 81] }, // Fadd9
  { root: 43, pad: [55, 59, 62, 64], arp: [67, 71, 74, 76, 79] }, // G6
  { root: 43, pad: [55, 59, 62, 69], arp: [67, 69, 71, 74, 79] }, // G(add9)
];

// Plucked figure patterns: 16-step rows of indices into chord.arp (null = rest).
const PLUCK_INTRO = [0, null, null, 2, null, 1, null, null, 3, null, null, 2, null, 4, null, null];
const PLUCK_MAIN = [0, null, 1, 2, null, 1, 3, null, 2, 4, null, 3, 1, null, 2, null];
const PLUCK_BUSY = [0, 2, null, 1, 2, null, 3, 4, null, 2, 3, null, 1, 2, null, 4];
const PLUCK_SPARSE = [null, null, 2, null, null, 1, null, null, 3, null, null, 4, null, null, 2, null];

// Whistle melodies: [step, midi, lengthInSteps] per bar of each 8-bar section.
// A minor pentatonic (A C D E G) with wistful natural-minor B and F colors.
const MEL_A1 = [
  [[2, 69, 2], [4, 72, 2], [6, 76, 2], [8, 74, 4], [12, 72, 2], [14, 69, 2]],
  [[0, 76, 3], [4, 74, 2], [6, 72, 2], [8, 69, 3], [11, 67, 1], [12, 69, 2], [14, 72, 2]],
  [[0, 74, 2], [2, 72, 2], [4, 69, 4], [8, 72, 2], [10, 74, 2], [12, 76, 4]],
  [[0, 72, 3], [4, 69, 2], [6, 67, 2], [8, 69, 4]],
  [[2, 76, 2], [4, 79, 2], [6, 81, 2], [8, 79, 4], [12, 76, 2], [14, 74, 2]],
  [[0, 72, 3], [3, 74, 1], [4, 76, 2], [6, 79, 6], [12, 76, 2], [14, 74, 2]],
  [[0, 74, 3], [4, 76, 2], [6, 74, 2], [8, 71, 3], [11, 69, 1], [12, 67, 2], [14, 69, 2]],
  [[0, 74, 6], [8, 69, 6]],
];

const MEL_A2 = [
  [[2, 72, 2], [4, 76, 2], [6, 79, 2], [8, 81, 3], [11, 79, 1], [12, 76, 2], [14, 74, 2]],
  [[0, 72, 2], [2, 76, 2], [4, 79, 4], [8, 76, 2], [10, 74, 2], [12, 72, 4]],
  [[0, 72, 2], [2, 76, 2], [4, 79, 3], [8, 76, 2], [10, 74, 2], [12, 72, 4]],
  [[0, 69, 2], [2, 72, 2], [4, 76, 4], [8, 74, 2], [10, 72, 2], [12, 69, 4]],
  [[2, 76, 2], [4, 79, 2], [6, 81, 2], [8, 79, 3], [11, 76, 1], [12, 74, 2], [14, 72, 2]],
  [[0, 76, 3], [4, 79, 2], [6, 81, 2], [8, 79, 4], [12, 76, 2], [14, 74, 2]],
  [[0, 74, 2], [2, 71, 2], [4, 74, 2], [6, 76, 2], [8, 79, 4], [12, 76, 2], [14, 74, 2]],
  [[0, 74, 4], [4, 72, 2], [6, 71, 2], [8, 69, 2], [10, 71, 2], [12, 74, 4]],
];

const MEL_B = [
  [[0, 74, 3], [4, 77, 2], [6, 76, 2], [8, 74, 4], [12, 72, 2], [14, 74, 2]],
  [[0, 77, 3], [4, 81, 2], [6, 79, 2], [8, 77, 4], [12, 76, 2], [14, 74, 2]],
  [[0, 76, 2], [2, 79, 2], [4, 81, 4], [8, 79, 2], [10, 76, 2], [12, 74, 4]],
  [[0, 72, 2], [2, 76, 2], [4, 79, 2], [6, 81, 2], [8, 81, 6]],
  [[2, 77, 2], [4, 81, 2], [6, 79, 2], [8, 76, 4], [12, 74, 2], [14, 72, 2]],
  [[0, 74, 3], [4, 77, 2], [6, 79, 2], [8, 81, 4], [12, 79, 2], [14, 76, 2]],
  [[0, 74, 3], [4, 79, 2], [6, 76, 2], [8, 74, 4], [12, 71, 2], [14, 74, 2]],
  [[0, 76, 2], [2, 79, 2], [4, 81, 4], [8, 79, 2], [10, 76, 2], [12, 74, 4]],
];

const MEL_A3 = [
  [[2, 69, 2], [4, 72, 2], [6, 76, 2], [8, 74, 4], [12, 72, 2], [14, 69, 1], [15, 72, 1]],
  [[0, 76, 3], [4, 74, 2], [6, 72, 2], [8, 69, 3], [11, 67, 1], [12, 69, 2], [14, 72, 2]],
  [[0, 74, 2], [2, 72, 2], [4, 69, 4], [8, 72, 2], [10, 74, 2], [12, 76, 4]],
  [[0, 72, 3], [4, 69, 2], [6, 67, 2], [8, 69, 4]],
  [[2, 76, 2], [4, 79, 2], [6, 81, 2], [8, 79, 3], [11, 76, 1], [12, 74, 2], [14, 72, 2]],
  [[0, 76, 3], [4, 79, 2], [6, 81, 2], [8, 79, 4], [12, 76, 2], [14, 74, 2]],
  [[0, 74, 2], [2, 71, 2], [4, 74, 2], [6, 76, 2], [8, 79, 4], [12, 76, 2], [14, 74, 2]],
  [[0, 74, 4], [4, 72, 2], [6, 71, 2], [8, 69, 6]],
];

// Woody tom fills: bar -> [step, freq, gain, pan]
const TOM_FILLS = {
  7: [[12, 196, 0.05, -0.3], [13, 165, 0.058, -0.1], [14, 139, 0.068, 0.1], [15, 117, 0.078, 0.28]],
  15: [[13, 196, 0.052, -0.2], [14, 156, 0.062, 0.05], [15, 123, 0.075, 0.25]],
  23: [[12, 207, 0.052, -0.3], [13, 175, 0.062, -0.1], [14, 147, 0.072, 0.1], [15, 117, 0.082, 0.28]],
  27: [[14, 175, 0.048, -0.15], [15, 147, 0.06, 0.15]],
  31: [[12, 196, 0.048, -0.3], [13, 165, 0.058, -0.1], [14, 139, 0.068, 0.1], [15, 110, 0.08, 0.28]],
  35: [[14, 175, 0.048, -0.15], [15, 147, 0.06, 0.15]],
  39: [[12, 196, 0.055, -0.3], [13, 165, 0.065, -0.1], [14, 139, 0.075, 0.1], [15, 117, 0.085, 0.28]],
};

const CRASHES = { 4: 0.022, 8: 0.034, 16: 0.03, 24: 0.028, 28: 0.026, 32: 0.036 };

// bar -> [gain, freq, freqEnd, pan]
const RISERS = {
  7: [0.028, 350, 4200, 0.18],
  15: [0.024, 400, 4600, -0.18],
  23: [0.03, 450, 5200, 0.18],
  31: [0.032, 450, 5600, -0.18],
  39: [0.018, 500, 2800, 0.12],
};

// bar -> [notes, gain, spacing, decay, pan]
const SPARKLES = {
  0: [[69, 72, 76, 79, 81], 0.026, 0.085, 1.6, 0.28],
  8: [[69, 72, 76, 79], 0.02, 0.08, 1.4, -0.25],
  16: [[69, 72, 76, 79, 81, 84], 0.024, 0.075, 1.5, 0.28],
  24: [[62, 65, 69, 72, 76], 0.024, 0.085, 1.6, -0.26],
  32: [[69, 72, 76, 79, 81, 84], 0.026, 0.07, 1.5, 0.28],
};

const BELLS = {
  0: { at: 0, midi: 69, gain: 0.032, pan: -0.3, dur: 2.2 },
  15: { at: 12, midi: 69, gain: 0.03, pan: 0.26, dur: 1.8 },
  23: { at: 12, midi: 74, gain: 0.028, pan: -0.26, dur: 1.8 },
  31: { at: 12, midi: 81, gain: 0.028, pan: 0.26, dur: 1.6 },
  39: { at: 12, midi: 69, gain: 0.026, pan: -0.26, dur: 1.5 },
};

const sectionOf = (bar) => {
  if (bar < 8) return 'intro';
  if (bar < 16) return 'a1';
  if (bar < 24) return 'a2';
  if (bar < 32) return 'b';
  return 'a3';
};

export default {
  id: 'pine',
  name: 'Pine Hollow',
  bpm: 116,
  stepsPerBar: 16,
  bars: 40,
  swing: 0.06,
  filterHz: 7000,
  volume: 1.0,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const section = sectionOf(bar);
    const b = section === 'b' ? bar - 24 : section === 'a3' ? bar - 32 : bar % 8;
    const chord = section === 'b'
      ? CHORDS_BRIDGE[b]
      : CHORDS_MAIN[(section === 'a3' ? bar - 32 : bar) % 8];
    const root = chord.root;

    // ---- Pad (wide filter, progressively opens) ----------------------------
    if (local === 0) {
      let cutoff = 1350;
      let gain = 0.058;
      let attack = 0.32;
      if (section === 'intro') {
        cutoff = bar < 4 ? 900 + bar * 90 : 1250;
        gain = bar < 4 ? 0.05 : 0.055;
        attack = bar < 2 ? 0.7 : 0.45;
      } else if (section === 'a2') {
        cutoff = 1500;
        gain = 0.06;
        attack = 0.28;
      } else if (section === 'b') {
        cutoff = b < 4 ? 1200 : 1450;
        gain = b < 4 ? 0.058 : 0.062;
        attack = 0.3;
      } else if (section === 'a3') {
        cutoff = 1650;
        gain = 0.064;
        attack = 0.25;
      }
      kit.pad(t, stepDur * 16, chord.pad, {
        gain, cutoff, attack, release: 0.5, q: 0.6, detune: 6, pan: 0, shimmer: 0.5,
      });

      // Soft upper "air" pad enters as the arrangement opens up.
      const air = (section === 'a2' && b >= 4) || (section === 'b' && b >= 4) || section === 'a3';
      if (air) {
        kit.pad(t, stepDur * 16, [chord.pad[2] + 12, chord.pad[3] + 12], {
          gain: 0.02, cutoff: 2500, attack: 0.5, release: 0.55, q: 0.5, detune: 7, pan: 0.28, shimmer: 0.4,
        });
      }
    }

    // ---- Warm round bass, locked to kick and chord --------------------------
    const bo = { cutoff: 320, sub: 0.26, bite: 0.05, attack: 0.014, q: 0.8 };
    if (section === 'intro') {
      if (bar === 2 || bar === 3) {
        if (local === 0) kit.bass(t, root, { ...bo, gain: 0.105, dur: 0.5 });
        if (local === 8) kit.bass(t, root, { ...bo, gain: 0.09, dur: 0.36 });
      } else if (bar >= 4) {
        if (local === 0) kit.bass(t, root, { ...bo, gain: 0.15, dur: 0.32 });
        if (local === 4) kit.bass(t, root, { ...bo, gain: 0.125, dur: 0.22 });
        if (local === 8) kit.bass(t, root, { ...bo, gain: 0.145, dur: 0.32 });
        if (local === 12) kit.bass(t, root, { ...bo, gain: 0.125, dur: 0.22 });
        if (local === 14) kit.bass(t, root + 7, { ...bo, gain: 0.085, dur: 0.18 });
      }
    } else if (section === 'b' && b < 4) {
      if (local === 0) kit.bass(t, root, { ...bo, gain: 0.145, dur: 0.34 });
      if (local === 4) kit.bass(t, root, { ...bo, gain: 0.12, dur: 0.24 });
      if (local === 6) kit.bass(t, root + 7, { ...bo, gain: 0.085, dur: 0.18 });
      if (local === 8) kit.bass(t, root, { ...bo, gain: 0.14, dur: 0.34 });
      if (local === 12) kit.bass(t, root, { ...bo, gain: 0.12, dur: 0.24 });
      if (local === 14) kit.bass(t, root + 7, { ...bo, gain: 0.085, dur: 0.18 });
    } else {
      const full = section === 'a2' || section === 'a3' || (section === 'b' && b >= 4);
      if (local === 0) kit.bass(t, root, { ...bo, gain: 0.155, dur: 0.3 });
      if (local === 2) kit.bass(t, root, { ...bo, gain: 0.105, dur: 0.18 });
      if (local === 4) kit.bass(t, root, { ...bo, gain: 0.14, dur: 0.24 });
      if (local === 6) kit.bass(t, root + 7, { ...bo, gain: 0.095, dur: 0.18 });
      if (local === 8) kit.bass(t, root, { ...bo, gain: 0.15, dur: 0.3 });
      if (local === 10) kit.bass(t, root, { ...bo, gain: 0.105, dur: 0.18 });
      if (local === 12) kit.bass(t, root, { ...bo, gain: 0.14, dur: 0.24 });
      if (local === 14) kit.bass(t, root + 7, { ...bo, gain: 0.09, dur: 0.18 });
      if (local === 15 && full && bar !== 39) kit.bass(t, root + 12, { ...bo, gain: 0.07, dur: 0.14 });
    }

    // ---- Electric-piano / keys comping --------------------------------------
    if (section === 'intro') {
      if (bar < 4) {
        if (local === 4) kit.keys(t, chord.arp[1], { gain: 0.034, dur: 0.85, cutoff: 1800, attack: 0.014, pan: 0.22 });
        if (local === 12) kit.keys(t, chord.arp[3], { gain: 0.032, dur: 0.85, cutoff: 1800, attack: 0.014, pan: -0.18 });
      } else {
        if (local === 4) kit.keys(t, chord.arp[1], { gain: 0.038, dur: 0.6, cutoff: 2000, attack: 0.013, pan: 0.22 });
        if (local === 10) kit.keys(t, chord.arp[3], { gain: 0.038, dur: 0.6, cutoff: 2000, attack: 0.013, pan: 0.22 });
        if (local === 14) kit.keys(t, chord.arp[2], { gain: 0.034, dur: 0.5, cutoff: 2000, attack: 0.013, pan: 0.22 });
      }
    } else if (section === 'b' && b < 4) {
      if (local === 0) {
        kit.chord(t, [chord.arp[0], chord.arp[1], chord.arp[2]], {
          voice: 'keys', gain: 0.032, dur: 1.4, cutoff: 2000, attack: 0.02, pan: 0.18,
        });
      }
      if (local === 6) kit.keys(t, chord.arp[3], { gain: 0.04, dur: 0.7, cutoff: 2100, attack: 0.014, pan: 0.22 });
      if (local === 12) kit.keys(t, chord.arp[1], { gain: 0.036, dur: 0.7, cutoff: 2100, attack: 0.014, pan: 0.22 });
    } else {
      const kg = section === 'a3' ? 1.05 : 1;
      if (local === 3) kit.keys(t, chord.arp[1], { gain: 0.042 * kg, dur: 0.55, cutoff: 2200, attack: 0.012, pan: 0.22 });
      if (local === 6) kit.keys(t, chord.arp[2], { gain: 0.046 * kg, dur: 0.6, cutoff: 2300, attack: 0.012, pan: 0.22 });
      if (local === 11) kit.keys(t, chord.arp[3], { gain: 0.042 * kg, dur: 0.55, cutoff: 2200, attack: 0.012, pan: 0.22 });
      if (local === 14) kit.keys(t, chord.arp[0], { gain: 0.036 * kg, dur: 0.5, cutoff: 2100, attack: 0.012, pan: 0.22 });
    }

    // ---- Acoustic-ish plucked figures ---------------------------------------
    let pluckPat = PLUCK_MAIN;
    let pluckScale = 1;
    if (section === 'intro') {
      pluckPat = bar < 4 ? PLUCK_INTRO : PLUCK_MAIN;
      pluckScale = bar < 4 ? 0.82 : 0.9;
    } else if (section === 'a2') {
      pluckPat = PLUCK_BUSY;
    } else if (section === 'b') {
      pluckPat = b < 4 ? PLUCK_SPARSE : PLUCK_MAIN;
      pluckScale = b < 4 ? 0.9 : 1;
    } else if (section === 'a3') {
      pluckPat = b < 4 ? PLUCK_BUSY : PLUCK_MAIN;
    }
    const pIdx = pluckPat[local];
    if (pIdx != null) {
      const accent = local % 4 === 0;
      const off = local % 2 === 1;
      const pg = (accent ? 0.056 : off ? 0.042 : 0.048) * pluckScale;
      kit.pluck(t, chord.arp[pIdx], {
        gain: pg,
        dur: accent ? 0.28 : 0.24,
        attack: 0.005,
        wave: 'triangle',
        cutoff: 2700,
        cutoffEnd: 600,
        q: 1.4,
        detune: 3,
        pan: -0.28,
      });
    }

    // ---- Whistle lead --------------------------------------------------------
    let mel = null;
    if (section === 'a1') mel = MEL_A1[b];
    else if (section === 'a2') mel = MEL_A2[b];
    else if (section === 'b') mel = MEL_B[b];
    else if (section === 'a3') mel = MEL_A3[b];
    if (mel) {
      for (const [at, midi, len] of mel) {
        if (at !== local) continue;
        const long = len >= 4;
        kit.whistle(t, midi, {
          gain: section === 'a1' ? 0.05 : section === 'a2' ? 0.056 : 0.059,
          dur: len * stepDur * 0.84,
          attack: 0.042,
          release: 0.16,
          cutoff: section === 'a1' ? 2500 : section === 'a2' ? 2750 : 3000,
          vibrato: long ? 9 : 6,
          vibratoRate: 5.0,
          pan: -0.1,
        });
      }
    }

    // ---- Brushed shaker 16th shuffle ----------------------------------------
    if (bar >= 1) {
      if (section === 'intro' && bar === 1) {
        if (local % 2 === 0) {
          kit.shaker(t, local % 4 === 0 ? 0.013 : 0.01, {
            decay: 0.06, freq: 5000, attack: 0.016, pan: local % 4 === 0 ? -0.2 : 0.2,
          });
        }
      } else {
        const brushy = section === 'b' && b < 4;
        let sg = local % 4 === 0 ? 0.018 : local % 2 === 0 ? 0.0135 : 0.0085;
        if (section === 'intro') sg *= 0.75;
        kit.shaker(t, sg, {
          decay: brushy ? 0.075 : 0.052,
          freq: 5100,
          attack: brushy ? 0.018 : 0.014,
          pan: local % 2 === 0 ? -0.2 : 0.2,
        });
      }
    }

    // ---- Hats / open hat / ride ---------------------------------------------
    if ((local === 2 || local === 6 || local === 10 || local === 14) && bar >= 1) {
      let hg = 0.019;
      if (section === 'intro') hg = bar < 4 ? 0.013 : 0.016;
      else if (section === 'b' && b < 4) hg = 0.015;
      else if (section === 'a3') hg = 0.021;
      const open = local === 14 && bar >= 4 && !(section === 'b' && b < 4);
      if (open) {
        kit.openHat(t, hg * 1.15, { decay: 0.13, freq: 7000, pan: 0.3 });
      } else {
        kit.hat(t, hg, { decay: 0.04, freq: 7000, pan: 0.3 });
      }
      if (section === 'a3' && (local === 2 || local === 10)) {
        kit.ride(t, 0.012, { decay: 0.26, freq: 5800, pan: -0.3 });
      }
    }

    // ---- Woody rim + handclap accents ---------------------------------------
    if ((local === 4 || local === 12) && bar >= 1) {
      const main = local === 12;
      let rg = local === 4 ? 0.05 : 0.052;
      if (section === 'intro') rg = bar < 4 ? 0.038 : 0.046;
      else if (section === 'a2' || section === 'a3') rg += 0.002;
      kit.rim(t, rg, { freq: 1720, decay: 0.028, pan: -0.14 });

      let cg = 0;
      if (section === 'intro') cg = bar >= 6 && main ? 0.028 : 0;
      else if (section === 'a1') cg = main ? 0.036 : 0;
      else if (section === 'a2') cg = main ? 0.045 : 0.036;
      else if (section === 'b') cg = b < 4 ? (main ? 0.034 : 0) : (main ? 0.044 : 0.036);
      else cg = main ? 0.048 : 0.04;
      if (cg > 0) kit.clap(t, cg, { decay: 0.15, freq: main ? 1150 : 1250, pan: 0.16 });
    }
    if (local === 7 && bar >= 2) {
      kit.rim(t, section === 'intro' ? 0.018 : 0.022, { freq: 1950, decay: 0.022, pan: 0.2 });
    }
    if (local === 15 && bar >= 4 && bar !== 39) {
      kit.rim(t, 0.024, { freq: 1520, decay: 0.025, pan: 0.2 });
    }

    // ---- Kick ----------------------------------------------------------------
    let k = 0;
    if (section === 'intro') {
      if (bar === 2 || bar === 3) k = local === 0 ? 0.1 : local === 8 ? 0.085 : 0;
      else if (bar >= 4) k = local === 0 ? 0.18 : local === 4 ? 0.145 : local === 8 ? 0.17 : local === 12 ? 0.145 : 0;
    } else if (section === 'a1') {
      k = local === 0 ? 0.2 : local === 4 ? 0.17 : local === 8 ? 0.19 : local === 12 ? 0.17
        : local === 14 && b % 2 === 1 ? 0.08 : 0;
    } else if (section === 'a2') {
      k = local === 0 ? 0.21 : local === 4 ? 0.18 : local === 8 ? 0.2 : local === 12 ? 0.18
        : local === 14 && bar !== 23 ? 0.085 : 0;
    } else if (section === 'b') {
      if (b < 4) {
        k = local === 0 ? 0.17 : local === 4 ? 0.14 : local === 8 ? 0.18 : local === 12 ? 0.15
          : local === 10 && b % 2 === 1 ? 0.065 : 0;
      } else {
        k = local === 0 ? 0.2 : local === 4 ? 0.175 : local === 8 ? 0.2 : local === 12 ? 0.18
          : local === 14 ? 0.085 : 0;
      }
    } else {
      k = local === 0 ? 0.21 : local === 4 ? 0.18 : local === 8 ? 0.2 : local === 12 ? 0.18
        : local === 14 && bar !== 39 ? 0.09 : 0;
    }
    if (k > 0) kit.kick(t, k, { pitch: 125, end: 46, decay: 0.28, pitchTime: 0.12 });

    // ---- Tom fills -----------------------------------------------------------
    const fill = TOM_FILLS[bar];
    if (fill) {
      for (const [at, freq, gain, pan] of fill) {
        if (at !== local) continue;
        kit.tom(t, freq, gain, { decay: 0.15, pitchTime: 0.09, end: freq * 0.6, pan });
      }
    }

    // ---- Transitions, sparkles, bells, mist wash ----------------------------
    if (local === 0 && CRASHES[bar]) {
      kit.crash(t, CRASHES[bar], { decay: 1.1, freq: 4200, pan: bar % 16 === 0 ? -0.25 : 0.25 });
    }
    if (local === 8 && RISERS[bar]) {
      const [gain, freq, freqEnd, pan] = RISERS[bar];
      kit.riser(t, stepDur * 8, { gain, freq, freqEnd, q: 1.1, pan });
    }
    if (local === 0 && SPARKLES[bar]) {
      const [notes, gain, spacing, decay, pan] = SPARKLES[bar];
      kit.sparkle(t, notes, { gain, spacing, decay, pan });
    }
    const bell = BELLS[bar];
    if (bell && bell.at === local) {
      kit.bell(t, bell.midi, { gain: bell.gain, dur: bell.dur, attack: 0.006, pan: bell.pan, partials: [1, 2, 3] });
    }
    if (local === 0 && (bar === 0 || bar === 24)) {
      kit.noise(t, {
        type: 'bandpass',
        freq: bar === 0 ? 650 : 800,
        freqEnd: bar === 0 ? 1700 : 2000,
        q: 0.9,
        gain: 0.022,
        attack: 0.45,
        decay: 1.9,
        pan: bar === 0 ? -0.22 : 0.22,
      });
    }
  },
};
