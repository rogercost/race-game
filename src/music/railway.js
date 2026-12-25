// Railway — "Whistle Stop": rolling steam-train boogie / rail-country racer (116 BPM).
// E blues/mixolydian over E7–A7–B7: chugging boogie bass, clackety rim 16ths,
// honky-tonk keys, reedy harmonica plucks, whistling hook with brass harmony,
// and station-bell sparkle. 32 bars ≈ 66 s loop, four 8-bar sections.

const CH = {
  E7: {
    pad: [52, 59, 62, 68], // E3 B3 D4 G#4
    keys: [64, 68, 71, 74], // E4 G#4 B4 D5
    harm: [64, 68, 71, 74],
    boogie: [40, 40, 44, 47, 50, 47, 44, 47], // E E G# B D B G# B
    walk: [40, 44, 47, 50],
    dyad: [68, 71],
    bell: 88,
    bellEcho: 83,
    sparkle: [76, 80, 83, 88],
  },
  A7: {
    pad: [57, 61, 64, 67], // A3 C#4 E4 G4
    keys: [61, 64, 67, 69], // C#4 E4 G4 A4
    harm: [61, 64, 67, 69],
    boogie: [45, 45, 49, 52, 55, 52, 49, 52], // A A C# E G E C# E
    walk: [45, 49, 52, 55],
    dyad: [64, 67],
    bell: 81,
    bellEcho: 88,
    sparkle: [73, 76, 81, 85],
  },
  B7: {
    pad: [59, 63, 66, 69], // B3 D#4 F#4 A4
    keys: [63, 66, 69, 71], // D#4 F#4 A4 B4
    harm: [63, 66, 69, 71],
    boogie: [47, 47, 51, 54, 57, 54, 51, 54], // B B D# F# A F# D# F#
    walk: [47, 51, 54, 57],
    dyad: [66, 69],
    bell: 83,
    bellEcho: 87,
    sparkle: [71, 75, 78, 83],
  },
};

// Four 8-bar sections: intro-groove, hook, bridge, hook reprise.
const PROG = [
  ['E7', 'E7', 'A7', 'A7', 'E7', 'E7', 'B7', 'A7'],
  ['E7', 'E7', 'A7', 'A7', 'E7', 'B7', 'A7', 'B7'],
  ['A7', 'A7', 'E7', 'E7', 'A7', 'A7', 'B7', 'B7'],
  ['E7', 'E7', 'A7', 'A7', 'E7', 'B7', 'A7', 'E7'],
];

// Melody entries are [localStep, midi, lengthInSteps].
const H0 = [[0, 76, 2], [3, 80, 1], [4, 83, 2], [7, 81, 1], [8, 80, 2], [11, 76, 1], [12, 78, 1], [13, 80, 1], [14, 81, 2]];
const H1 = [[0, 83, 3], [4, 80, 1.5], [6, 78, 1], [7, 76, 1], [8, 74, 2], [11, 76, 1], [12, 80, 2], [14, 76, 1.5]];
const H2 = [[0, 81, 2], [3, 85, 1], [4, 88, 2], [7, 86, 1], [8, 85, 2], [11, 81, 1], [12, 79, 2], [14, 78, 1]];
const H3 = [[0, 81, 3], [4, 79, 1.5], [6, 81, 1], [7, 83, 1], [8, 85, 2], [11, 83, 1], [12, 81, 2.5], [15, 76, 1]];
const H4 = [[0, 76, 2], [3, 80, 1], [4, 83, 2], [7, 85, 1], [8, 83, 2], [11, 80, 1], [12, 78, 1], [13, 76, 1], [14, 74, 2]];
const H5 = [[0, 80, 2], [3, 83, 1], [4, 86, 2], [7, 83, 1], [8, 81, 2], [11, 80, 1], [12, 78, 1], [13, 76, 1], [14, 74, 1.5]];
const H6 = [[0, 83, 2], [3, 81, 1], [4, 78, 2], [7, 81, 1], [8, 83, 2], [11, 86, 1], [12, 83, 1], [13, 81, 1], [14, 78, 2]];
const H7 = [[0, 81, 2], [3, 85, 1], [4, 88, 2], [7, 86, 1], [8, 85, 2], [11, 83, 1], [12, 81, 2], [14, 79, 2]];
const H_TURN = [[0, 83, 2], [3, 81, 1], [4, 78, 2], [7, 81, 1], [8, 83, 2], [10, 85, 1], [11, 83, 1], [12, 81, 2.5]];
const H_FINAL = [[0, 83, 2], [3, 80, 1], [4, 76, 2], [7, 78, 1], [8, 80, 2], [10, 83, 1], [11, 86, 1], [12, 83, 1], [13, 80, 1], [14, 76, 1.5]];

const HOOK_B = [H0, H1, H2, H3, H4, H6, H7, H_TURN];
const HOOK_D = [H0, H1, H2, H3, H5, H6, H7, H_FINAL];

// Short pre-hook whistle call in bars 4–7 of the intro.
const INTRO_LEAD = [
  [[0, 76, 2], [2, 78, 1], [3, 80, 2], [6, 83, 2], [8, 81, 1], [9, 80, 1], [10, 76, 2], [12, 78, 2], [14, 80, 2]],
  [[0, 83, 2], [3, 80, 1], [4, 76, 3], [8, 78, 2], [10, 74, 2], [12, 71, 2], [14, 76, 2]],
  [[0, 78, 2], [3, 81, 1], [4, 83, 2], [7, 81, 1], [8, 78, 2], [10, 75, 2], [12, 78, 2], [14, 81, 2]],
  [[0, 81, 2], [3, 79, 1], [4, 76, 2], [6, 79, 1], [7, 81, 1], [8, 79, 2], [11, 76, 1], [12, 73, 3]],
];

// Bridge melody over A7 A7 E7 E7 A7 A7 B7 B7.
const BRIDGE = [
  [[0, 81, 3], [4, 79, 2], [6, 81, 1], [7, 83, 1], [8, 85, 3], [12, 83, 1], [13, 81, 1], [14, 79, 2]],
  [[0, 81, 2], [3, 79, 1], [4, 76, 3], [8, 73, 1], [9, 76, 1], [10, 79, 2], [12, 76, 3]],
  [[0, 76, 2], [2, 80, 1], [3, 83, 3], [7, 81, 1], [8, 80, 2], [11, 76, 1], [12, 78, 1], [13, 80, 1], [14, 83, 2]],
  [[0, 83, 2], [3, 80, 1], [4, 78, 2], [7, 76, 1], [8, 74, 3], [12, 76, 1], [13, 78, 1], [14, 80, 1], [15, 83, 1]],
  [[0, 85, 2], [3, 83, 1], [4, 81, 2], [7, 79, 1], [8, 76, 2], [11, 79, 1], [12, 81, 3]],
  [[0, 79, 2], [3, 76, 1], [4, 73, 2], [7, 76, 1], [8, 79, 2], [10, 81, 1], [11, 83, 1], [12, 85, 3]],
  [[0, 83, 2], [3, 81, 1], [4, 78, 2], [7, 75, 1], [8, 78, 2], [11, 81, 1], [12, 83, 2], [14, 86, 2]],
  [[0, 83, 2], [3, 81, 1], [4, 78, 2], [7, 81, 1], [8, 83, 2], [11, 85, 1], [12, 83, 1], [13, 81, 1], [14, 78, 2]],
];

// Harmonica (reedy pluck) riffs: [localStep, [notes], lengthInSteps].
const RIFF_E1 = [
  [0, [76], 1.4], [2, [79], 0.8], [3, [81], 0.8], [4, [79, 83], 1.2],
  [6, [81], 0.8], [7, [79], 0.8], [8, [76], 1.4], [10, [74], 0.8],
  [11, [76], 0.8], [12, [76, 81], 1.2], [14, [79], 0.8], [15, [76], 0.8],
];
const RIFF_E2 = [
  [0, [76, 83], 2.0], [3, [81], 0.8], [4, [79, 83], 1.2], [6, [86], 0.8],
  [7, [83], 0.8], [8, [81], 1.4], [10, [79], 0.8], [11, [76], 0.8],
  [12, [74], 1.6], [14, [71], 1.2],
];
const shiftRiff = (riff, semis) => riff.map(([s, notes, len]) => [s, notes.map((m) => m + semis), len]);
const RIFF_A1 = shiftRiff(RIFF_E1, 5);
const RIFF_A2 = shiftRiff(RIFF_E2, 5);

// Pick a chord tone 3–9 semitones under the lead note for the brass harmony.
function harmonyBelow(midi, chord) {
  let best = null;
  for (const tone of chord.harm) {
    const k = Math.floor((midi - 3 - tone) / 12);
    if (k < 0) continue;
    const p = tone + k * 12;
    if (best === null || p > best) best = p;
  }
  return best === null ? midi - 5 : best;
}

export default {
  id: 'railway',
  name: 'Whistle Stop',
  bpm: 116,
  stepsPerBar: 16,
  bars: 32,
  swing: 0.08,
  filterHz: 6200,
  volume: 1.2,

  schedule(kit, step, t, info) {
    const { local, bar, stepDur } = info;
    const barDur = stepDur * 16;
    const barIndex = bar % 32;
    const sec = Math.floor(barIndex / 8);
    const b = barIndex % 8;
    const ch = CH[PROG[sec][b]];

    const fillBar = b === 7;
    const grooveFull = sec === 1 || sec === 3;
    const bridgeLite = sec === 2 && b < 4;

    // ---- pads ----
    if (sec === 2) {
      if (b % 2 === 0 && local === 0) {
        kit.pad(t, barDur * 2 - 0.05, ch.pad, {
          gain: 0.052, attack: 0.14, release: 0.32, cutoff: 1250, q: 0.5,
          detune: 5, shimmer: 0.42, pan: 0.05,
        });
      }
    } else if (local === 0) {
      const pg = sec === 3 ? 0.044 : sec === 1 ? 0.042 : 0.038;
      kit.pad(t, barDur * 0.96, ch.pad, {
        gain: pg, attack: 0.1, release: 0.24, cutoff: 1400, q: 0.5,
        detune: 5, shimmer: 0.42,
      });
    }

    // ---- bass: walking bridge / chugga-chugga boogie ----
    if (sec === 2 && b < 4) {
      if (local % 4 === 0) {
        const i = local / 4;
        const g = [0.155, 0.12, 0.14, 0.125][i];
        kit.bass(t, ch.walk[i], {
          gain: g, dur: stepDur * 3.3, cutoff: 400, bite: 0.12, attack: 0.018, sub: 0.28,
        });
      }
    } else if (local % 2 === 0) {
      const i = local / 2;
      const factor = sec === 0 ? 0.95 : sec === 1 ? 1.0 : sec === 2 ? 0.86 : 1.06;
      const baseG = [0.158, 0.1, 0.124, 0.104, 0.14, 0.104, 0.118, 0.104][i];
      const lenSteps = [1.65, 1.0, 1.22, 1.0, 1.6, 1.0, 1.18, 1.0][i];
      kit.bass(t, ch.boogie[i], {
        gain: baseG * factor,
        dur: stepDur * lenSteps,
        cutoff: 420,
        bite: sec === 1 || sec === 3 ? 0.18 : 0.14,
        attack: 0.012,
        sub: 0.26,
      });
    }

    // ---- honky-tonk keys ----
    const keysActive = sec !== 2 || b >= 4;
    if (keysActive && (local === 2 || local === 6 || local === 10 || local === 14)) {
      const strong = local === 2 || local === 10;
      const factor = sec === 3 ? 1.08 : sec === 2 ? 0.85 : 1.0;
      const g = (strong ? 0.033 : 0.028) * factor;
      for (const m of ch.keys) {
        kit.keys(t, m, {
          gain: g, dur: 0.17, attack: 0.005, cutoff: 2500, pan: strong ? -0.12 : 0.12,
        });
      }
    }
    const graceActive = sec === 1 || sec === 3 || (b >= 4 && (sec === 0 || sec === 2));
    if (graceActive && (local === 3 || local === 11)) {
      kit.keys(t, ch.keys[ch.keys.length - 1], {
        gain: 0.023, dur: 0.11, attack: 0.004, cutoff: 2700, pan: 0.16,
      });
    }

    // ---- lead: train-whistle hook + brass harmony ----
    let melody = null;
    let leadGain = 0;
    let harmGain = 0;
    if (sec === 0) {
      if (b >= 4) {
        melody = INTRO_LEAD[b - 4];
        leadGain = 0.056;
        harmGain = b >= 6 ? 0.03 : 0;
      }
    } else if (sec === 1) {
      melody = HOOK_B[b];
      leadGain = 0.058;
      harmGain = 0.042;
    } else if (sec === 2) {
      melody = BRIDGE[b];
      leadGain = 0.05;
      harmGain = b >= 4 ? 0.032 : 0;
    } else {
      melody = HOOK_D[b];
      leadGain = 0.062;
      harmGain = 0.05;
    }
    if (melody) {
      for (const [s, midi, len] of melody) {
        if (s !== local) continue;
        const dur = Math.max(0.12, stepDur * len * 0.9);
        kit.whistle(t, midi, {
          gain: leadGain, dur, release: 0.14, attack: 0.045,
          cutoff: 2850, vibrato: 8, vibratoRate: 5.2, pan: -0.08,
        });
        if (harmGain > 0) {
          kit.brass(t, harmonyBelow(midi, ch), {
            gain: harmGain, dur: dur * 0.88, release: 0.11, attack: 0.03,
            cutoff: 760, cutoffPeak: 2100, q: 1.2, detune: 4, pan: 0.14,
          });
        }
      }
    }

    // ---- harmonica: intro riffs, then reedy off-beat chugs ----
    if (sec === 0 && b < 4) {
      const riff = b === 0 ? RIFF_E1 : b === 1 ? RIFF_E2 : b === 2 ? RIFF_A1 : RIFF_A2;
      for (const [s, notes, len] of riff) {
        if (s !== local) continue;
        const dur = Math.max(0.1, stepDur * len * 0.85);
        for (const m of notes) {
          kit.pluck(t, m, {
            gain: (notes.length > 1 ? 0.031 : 0.038) * (b >= 2 ? 0.88 : 1),
            dur, attack: 0.006, wave: 'sawtooth', cutoff: 3100, cutoffEnd: 1400,
            q: 2.3, detune: 3, pan: notes.length > 1 ? 0.12 : -0.04,
          });
        }
      }
    }
    const stabActive = sec === 1 || sec === 3 || (sec === 2 && b >= 4);
    if (stabActive && (local === 11 || (local === 3 && b % 2 === 1))) {
      const g = sec === 3 ? 0.033 : sec === 2 ? 0.027 : 0.03;
      for (const m of ch.dyad) {
        kit.pluck(t, m, {
          gain: g, dur: 0.13, attack: 0.005, wave: 'sawtooth',
          cutoff: 3000, cutoffEnd: 1500, q: 2.2, detune: 4, pan: -0.18,
        });
      }
    }

    // ---- kick & snare: piston shuffle ----
    if (bridgeLite) {
      if (local === 0) kit.kick(t, 0.165);
      else if (local === 4) kit.kick(t, 0.1);
      else if (local === 8) kit.kick(t, 0.15);
      else if (local === 12) kit.kick(t, 0.105);
      if (local === 4 || local === 12) kit.snare(t, 0.042);
    } else {
      const kf = sec === 0 ? 0.95 : sec === 2 ? 0.88 : sec === 3 ? 1.02 : 1.0;
      if (local === 0) kit.kick(t, 0.208 * kf);
      else if (local === 4) kit.kick(t, 0.148 * kf);
      else if (local === 8) kit.kick(t, 0.188 * kf);
      else if (local === 12) kit.kick(t, 0.152 * kf);
      else if (local === 14 && !fillBar && (grooveFull || (sec === 0 && b % 2 === 1))) kit.kick(t, 0.07);
      else if (local === 10 && !fillBar && grooveFull && b % 2 === 1) kit.kick(t, 0.066);

      const sf = sec === 1 || sec === 3 ? 1.0 : 0.92;
      if (local === 4) kit.snare(t, 0.056 * sf);
      else if (local === 12) kit.snare(t, 0.06 * sf);
      else if (local === 7) kit.snare(t, 0.019);
      else if (local === 9 && grooveFull) kit.snare(t, 0.015);
      else if (local === 15 && !fillBar) kit.snare(t, 0.022);

      if (sec === 2 && b >= 4 && (local === 4 || local === 12)) {
        kit.clap(t, 0.032, { pan: 0.12 });
      }
    }

    // ---- clackety rim 16ths ("chugga-chugga") ----
    const rimMod = local % 4;
    const rimGain = (rimMod === 2 ? 0.027 : rimMod === 3 ? 0.021 : rimMod === 0 ? 0.023 : 0.014) * (bridgeLite ? 0.9 : 1);
    kit.rim(t, rimGain, {
      freq: local % 2 === 0 ? 1680 : 2140,
      decay: local % 2 === 0 ? 0.03 : 0.022,
      pan: local % 2 === 0 ? -0.32 : 0.32,
    });

    // ---- hats / shaker ----
    if (bridgeLite) {
      if (local % 4 === 2) kit.shaker(t, 0.013, { pan: 0.25 });
    } else if (sec === 0) {
      if (local % 4 === 2) kit.shaker(t, 0.014, { pan: 0.25 });
      if (local === 14 && b % 2 === 1 && !fillBar) kit.openHat(t, 0.014, { pan: 0.18, decay: 0.12 });
    } else if (sec === 2) {
      if (local % 4 === 2) kit.hat(t, 0.019, { pan: 0.22 });
      if (local === 14 && b % 2 === 1) kit.openHat(t, 0.016, { pan: 0.18, decay: 0.14 });
    } else {
      if (local % 4 === 2) kit.hat(t, sec === 3 ? 0.02 : 0.018, { pan: 0.22 });
      if (local === 14 && b % 2 === 1) kit.openHat(t, 0.017, { pan: 0.18, decay: 0.15 });
    }

    // ---- chugging toms ----
    if (bridgeLite) {
      if (local === 2) kit.tom(t, 112, 0.04, { pan: -0.2, decay: 0.17 });
      else if (local === 10) kit.tom(t, 136, 0.038, { pan: 0.2, decay: 0.17 });
    } else if (grooveFull || (sec === 2 && b >= 4)) {
      const tf = sec === 2 ? 0.78 : 1;
      if (local === 2) kit.tom(t, 118, 0.058 * tf, { pan: -0.25, decay: 0.17 });
      else if (local === 6) kit.tom(t, 158, 0.052 * tf, { pan: 0.22, decay: 0.15 });
      else if (local === 10 && !fillBar) kit.tom(t, 104, 0.062 * tf, { pan: -0.18, decay: 0.18 });
      else if (local === 14 && !fillBar) kit.tom(t, 142, 0.056 * tf, { pan: 0.25, decay: 0.15 });
    } else {
      if (local === 2) kit.tom(t, 110, 0.05, { pan: -0.22, decay: 0.17 });
      else if (local === 10 && !fillBar) kit.tom(t, 138, 0.048, { pan: 0.22, decay: 0.17 });
      else if (local === 6 && b >= 4) kit.tom(t, 158, 0.038, { pan: 0.12, decay: 0.15 });
    }

    // ---- section crashes, station bell + sparkle, risers ----
    if (local === 0) {
      if (b === 0) {
        kit.crash(t, [0.034, 0.038, 0.024, 0.04][sec], { decay: 1.3, pan: sec % 2 === 0 ? 0.16 : -0.16 });
        kit.bell(t, ch.bell, {
          gain: sec === 2 ? 0.026 : 0.033, dur: 1.7, partials: [1, 2.4, 3.6], pan: 0.22,
        });
        kit.sparkle(t + stepDur * 0.5, ch.sparkle, { gain: 0.026, spacing: 0.065, decay: 1.0, pan: -0.18 });
      }
      if (fillBar) {
        kit.riser(t, stepDur * 15.5, {
          gain: [0.025, 0.029, 0.031, 0.029][sec],
          freq: 340, freqEnd: 5400, q: 1.3, pan: -0.1,
        });
      }
    }
    if (sec === 2 && b % 2 === 0 && local === 8) {
      kit.bell(t, ch.bellEcho, { gain: 0.025, dur: 1.2, partials: [1, 2.4, 3.6], pan: -0.24 });
    }

    // ---- tom fills into the next section ----
    if (fillBar) {
      const fills = [
        { 12: [168, 0.055, -0.25], 13: [146, 0.06, -0.05], 14: [122, 0.066, 0.12], 15: [98, 0.072, 0.26] },
        { 10: [180, 0.05, -0.28], 11: [162, 0.055, -0.12], 12: [146, 0.06, 0.04], 13: [128, 0.064, 0.16], 14: [112, 0.07, 0.24], 15: [94, 0.076, 0.3] },
        { 10: [176, 0.052, -0.28], 11: [158, 0.058, -0.12], 12: [140, 0.062, 0.04], 13: [122, 0.068, 0.16], 14: [106, 0.074, 0.24], 15: [90, 0.08, 0.3] },
        { 10: [182, 0.055, -0.28], 11: [164, 0.06, -0.12], 12: [148, 0.065, 0.04], 13: [130, 0.07, 0.16], 14: [112, 0.078, 0.24], 15: [92, 0.085, 0.3] },
      ][sec];
      const hit = fills[local];
      if (hit) kit.tom(t, hit[0], hit[1], { pan: hit[2], decay: 0.2, pitchTime: 0.13 });
      if (local === 12 && sec >= 1) kit.snare(t, 0.04);
      if (local === 14 && sec >= 1) kit.snare(t, 0.05);
      if (local === 15 && sec >= 2) kit.snare(t, 0.045);
    }
  },
};
