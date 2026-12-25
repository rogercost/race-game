// Rainy Village — Drop 1 circuit theme (112 BPM, 32 bars, ~68.6 s loop).
// Rainy-day jazzhop / lo-fi house with a light two-step swing: warm electric-piano
// minor 7th/9th chords, a soft wide pad, round bass moving with the harmony, a
// plaintive whistle hook (with a soft synth-lead answer), brushed drums with rim
// clicks and swung hats/shakers, bell/EP raindrop arpeggios, and gentle passing
// shower noise sweeps. Wistful and damp, but still a driving race pulse.
//
// Form (B minor / D major):
//   bars  0-3   Intro      Bm9 | Gmaj9 | Dmaj9 | A6/9        pad, EP, rim groove, shower
//   bars  4-7   Lift A     Em9 | Bm9 | Gmaj7 | F#m7         bass + full two-step, whistle
//   bars  8-15  Chorus A   Bm9 | Gmaj9 | Dmaj9 | A6/9 |
//                          Em9 | F#m7 | Gmaj7 | A6/9        full groove, 8-bar whistle hook
//   bars 16-23  Rain B     Gmaj9 | A6/9 | F#m7 | Bm9 |
//                          Em9 | Gmaj9 | A6/9 | F#m7        breakdown, lead melody, build
//   bars 24-31  Final A    Bm9 | Gmaj9 | Dmaj9 | A6/9 |
//                          Em9 | Bm9 | Gmaj7 | F#m7         hook + brass, sparkles, fill

// root = bass MIDI; pad = soft low voicing. Keys comp an octave above pad.
const CH = {
  bm9: { root: 35, pad: [50, 54, 57, 61] }, // B  D  F# A  C#  (Bm9)
  gmaj9: { root: 43, pad: [47, 50, 54, 57] }, // G  B  D  F# A   (Gmaj9)
  dmaj9: { root: 38, pad: [54, 57, 61, 64] }, // D  F# A  C# E   (Dmaj9)
  a69: { root: 45, pad: [49, 52, 54, 59] }, // A  C# E  F# B   (A6/9)
  em9: { root: 40, pad: [52, 55, 59, 62, 66] }, // E  G  B  D  F#  (Em9)
  fsm7: { root: 42, pad: [49, 57, 61, 64] }, // F# A  C# E      (F#m7/9)
  gmaj7: { root: 43, pad: [50, 54, 59, 62] }, // G  B  D  F#     (Gmaj7)
};

const PROG = [
  // Intro (0-3)
  CH.bm9, CH.gmaj9, CH.dmaj9, CH.a69,
  // Lift A (4-7)
  CH.em9, CH.bm9, CH.gmaj7, CH.fsm7,
  // Chorus A (8-15)
  CH.bm9, CH.gmaj9, CH.dmaj9, CH.a69, CH.em9, CH.fsm7, CH.gmaj7, CH.a69,
  // Rain B (16-23)
  CH.gmaj9, CH.a69, CH.fsm7, CH.bm9, CH.em9, CH.gmaj9, CH.a69, CH.fsm7,
  // Final A (24-31)
  CH.bm9, CH.gmaj9, CH.dmaj9, CH.a69, CH.em9, CH.bm9, CH.gmaj7, CH.fsm7,
];

// Melodies are [localStep, midi, lengthInSteps] per bar.

// Whistle pre-hook over the lift (bars 4-7).
const PRE = {
  4: [[0, 71, 3], [3, 74, 1], [4, 76, 3], [7, 78, 1], [8, 76, 4], [12, 71, 2], [14, 74, 2]],
  5: [[0, 73, 3], [3, 71, 1], [4, 69, 3], [7, 71, 1], [8, 73, 4], [12, 74, 2], [14, 76, 2]],
  6: [[0, 74, 3], [3, 71, 1], [4, 69, 4], [8, 71, 2], [10, 74, 2], [12, 78, 4]],
  7: [[0, 76, 3], [3, 73, 1], [4, 69, 4], [8, 71, 2], [10, 73, 2], [12, 76, 2], [14, 78, 2]],
};

// 8-bar whistle hook (bars 8-15, reprised in the final section 24-31).
const HOOK = [
  [[0, 78, 3], [3, 76, 1], [4, 74, 3], [7, 73, 1], [8, 71, 5], [14, 73, 2]],
  [[0, 74, 3], [3, 71, 1], [4, 69, 4], [8, 71, 2], [10, 74, 2], [12, 78, 3], [15, 76, 1]],
  [[0, 76, 2], [2, 74, 2], [4, 73, 3], [7, 74, 1], [8, 76, 4], [12, 78, 2], [14, 81, 2]],
  [[0, 76, 3], [3, 73, 1], [4, 76, 2], [6, 78, 2], [8, 76, 4], [12, 73, 2], [14, 71, 2]],
  [[0, 71, 3], [3, 74, 1], [4, 76, 4], [8, 78, 2], [10, 79, 2], [12, 78, 2], [14, 76, 2]],
  [[0, 73, 3], [3, 76, 1], [4, 78, 4], [8, 76, 2], [10, 73, 2], [12, 69, 4]],
  [[0, 71, 3], [3, 74, 1], [4, 79, 4], [8, 78, 2], [10, 76, 2], [12, 74, 3], [15, 71, 1]],
  [[0, 73, 3], [3, 76, 1], [4, 78, 2], [6, 76, 2], [8, 73, 4], [12, 76, 2], [14, 73, 2]],
];

// Soft synth-lead answer over the Rain B section (bars 16-23).
const LEAD_B = [
  [[2, 74, 2], [4, 79, 2], [6, 78, 2], [8, 74, 4], [14, 71, 2]],
  [[0, 73, 2], [2, 76, 2], [4, 78, 3], [8, 76, 2], [10, 73, 2], [12, 71, 3]],
  [[0, 69, 2], [2, 73, 2], [4, 76, 4], [8, 78, 2], [10, 76, 2], [12, 73, 4]],
  [[0, 74, 3], [3, 73, 1], [4, 71, 4], [8, 69, 2], [10, 71, 2], [12, 73, 2], [14, 74, 2]],
  [[0, 76, 3], [3, 74, 1], [4, 71, 4], [8, 79, 2], [10, 78, 2], [12, 76, 4]],
  [[0, 74, 2], [2, 71, 2], [4, 69, 4], [8, 71, 2], [10, 74, 2], [12, 79, 4]],
  [[0, 78, 2], [2, 76, 2], [4, 73, 4], [8, 76, 2], [10, 78, 2], [12, 81, 4]],
  [[0, 78, 2], [2, 76, 2], [4, 73, 4], [8, 69, 2], [10, 73, 2], [12, 76, 3]],
];

// Bass patterns: [localStep, intervalAboveRoot, gain, durSec].
// Root anchors sit on the kick (steps 0 and 8); pickups lead through the bar.
const BASS = {
  sparse: [
    [0, 0, 0.158, 0.66],
    [6, 7, 0.095, 0.22],
    [8, 0, 0.142, 0.5],
    [14, 0, 0.092, 0.18],
  ],
  break: [
    [0, 0, 0.156, 0.58],
    [6, 7, 0.108, 0.25],
    [8, 0, 0.142, 0.44],
    [10, 12, 0.078, 0.15],
    [12, 7, 0.09, 0.18],
    [14, 0, 0.09, 0.17],
  ],
  fullA: [
    [0, 0, 0.165, 0.62],
    [3, 0, 0.075, 0.13],
    [6, 7, 0.112, 0.24],
    [8, 0, 0.15, 0.48],
    [10, 12, 0.086, 0.15],
    [12, 7, 0.086, 0.17],
    [14, 0, 0.1, 0.19],
  ],
  fullB: [
    [0, 0, 0.165, 0.58],
    [2, 0, 0.07, 0.13],
    [6, 7, 0.112, 0.24],
    [8, 0, 0.15, 0.46],
    [11, 12, 0.082, 0.15],
    [14, 7, 0.098, 0.19],
  ],
};

// Electric-piano comping: [localStep, indicesIntoKeys, durSec, pan].
// Keys palette is pad tones + their octave (indices 4..7 are the warm EP register).
const KEY_PATTERNS = {
  sparse: [
    [0, [4, 6], 0.95, -0.18],
    [4, [7], 0.55, 0.2],
    [8, [4, 5], 0.8, -0.12],
    [12, [6], 0.5, 0.18],
  ],
  a: [
    [0, [4, 6], 0.9, -0.2],
    [3, [5], 0.5, 0.2],
    [6, [7], 0.4, 0.14],
    [8, [4, 7], 0.78, -0.15],
    [11, [6], 0.36, 0.2],
    [14, [5], 0.3, 0.14],
  ],
  b: [
    [0, [4, 5, 7], 0.82, -0.15],
    [2, [6], 0.45, 0.2],
    [4, [4, 7], 0.68, -0.1],
    [7, [5], 0.35, 0.22],
    [10, [5, 6], 0.55, -0.18],
    [12, [7], 0.4, 0.18],
    [15, [6], 0.28, 0.2],
  ],
  c: [
    [0, [4, 6], 0.88, -0.18],
    [2, [7], 0.4, 0.2],
    [4, [4, 5], 0.68, -0.12],
    [6, [7], 0.34, 0.18],
    [8, [4, 6, 7], 0.8, -0.15],
    [10, [5], 0.38, 0.2],
    [12, [4, 7], 0.64, -0.12],
    [14, [6], 0.34, 0.18],
    [15, [5], 0.28, 0.2],
  ],
};

// Raindrop bells: [bar, localStep, midi, gain, durSec, pan].
const BELLS = [
  [1, 10, 74, 0.03, 0.85, 0.35],
  [2, 6, 78, 0.028, 0.8, -0.35],
  [5, 10, 78, 0.03, 0.85, 0.3],
  [6, 13, 74, 0.027, 0.75, -0.3],
  [9, 10, 78, 0.03, 0.85, 0.32],
  [12, 13, 79, 0.03, 0.85, -0.3],
  [17, 6, 76, 0.031, 0.85, 0.3],
  [17, 10, 78, 0.026, 0.8, -0.32],
  [19, 10, 74, 0.03, 0.85, 0.3],
  [22, 8, 73, 0.028, 0.8, -0.3],
  [25, 10, 74, 0.03, 0.85, 0.32],
  [30, 13, 78, 0.028, 0.8, -0.3],
  [31, 13, 76, 0.026, 0.3, 0.2],
];

// Ascending bell/keys raindrop runs: [bar, localStep, notes, gain, pan].
const SPARKLES = [
  [10, 6, [78, 81, 85, 88], 0.025, 0.3],
  [13, 10, [73, 76, 78, 81], 0.025, -0.28],
  [21, 12, [74, 78, 83], 0.026, -0.22],
  [26, 6, [78, 81, 85, 88], 0.024, 0.3],
  [28, 10, [76, 79, 83, 86], 0.024, -0.25],
];

// Passing showers / wet-air textures: [bar, localStep, noiseOpts].
const SHOWERS = [
  [0, 0, { type: 'highpass', freq: 5200, q: 0.6, gain: 0.011, attack: 0.5, decay: 1.75, pan: 0.25 }],
  [3, 0, { type: 'bandpass', freq: 700, freqEnd: 2400, q: 0.8, gain: 0.022, attack: 0.65, decay: 1.9, pan: 0.3 }],
  [8, 0, { type: 'highpass', freq: 5600, q: 0.6, gain: 0.011, attack: 0.45, decay: 1.6, pan: -0.25 }],
  [11, 4, { type: 'bandpass', freq: 1500, freqEnd: 3200, q: 0.9, gain: 0.016, attack: 0.45, decay: 1.4, pan: -0.3 }],
  [15, 0, { type: 'bandpass', freq: 1700, freqEnd: 4000, q: 0.8, gain: 0.018, attack: 0.5, decay: 1.7, pan: 0.25 }],
  [16, 0, { type: 'highpass', freq: 5400, q: 0.6, gain: 0.012, attack: 0.5, decay: 1.75, pan: -0.2 }],
  [19, 6, { type: 'bandpass', freq: 1300, freqEnd: 650, q: 0.8, gain: 0.016, attack: 0.45, decay: 1.5, pan: -0.28 }],
  [23, 0, { type: 'bandpass', freq: 850, freqEnd: 3400, q: 0.8, gain: 0.024, attack: 0.55, decay: 1.85, pan: 0.28 }],
  [24, 0, { type: 'highpass', freq: 5800, q: 0.6, gain: 0.012, attack: 0.4, decay: 1.5, pan: 0.22 }],
  [28, 0, { type: 'highpass', freq: 5200, q: 0.6, gain: 0.011, attack: 0.45, decay: 1.6, pan: -0.25 }],
  [30, 8, { type: 'bandpass', freq: 1400, freqEnd: 2800, q: 0.85, gain: 0.015, attack: 0.4, decay: 1.3, pan: 0.3 }],
];

// Tom fills: [localStep, freq, gain] keyed by bar.
const FILLS = {
  7: [[12, 185, 0.055], [13, 158, 0.062], [14, 132, 0.07], [15, 106, 0.078]],
  15: [[12, 170, 0.06], [13, 146, 0.065], [14, 122, 0.072], [15, 98, 0.08]],
  31: [[12, 176, 0.058], [13, 150, 0.065], [14, 124, 0.072], [15, 100, 0.08]],
};

export default {
  id: 'rainy',
  name: 'Rainy Village',
  bpm: 112,
  stepsPerBar: 16,
  bars: 32,
  swing: 0.08, // light 16th shuffle: odd steps ~11 ms late
  filterHz: 5400,
  volume: 1.25,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const barDur = stepDur * 16;
    const chord = PROG[bar % PROG.length];
    const K = [...chord.pad, ...chord.pad.map((n) => n + 12)]; // EP comping palette

    const section = bar < 4 ? 'intro' : bar < 8 ? 'build' : bar < 16 ? 'a2' : bar < 24 ? 'b' : 'final';
    const isFull = section === 'build' || section === 'a2' || section === 'final';

    // ---------- soft wide pad (two detuned halves, panned L / R) ----------
    if (local === 0) {
      const bed = section === 'b' ? 1.1 : section === 'final' ? 1.05 : 1;
      const rel = bar === 31 ? 0.35 : 0.55;
      kit.pad(t, barDur * 0.94, chord.pad, {
        gain: 0.036 * bed, cutoff: 1000, attack: 0.36, release: rel,
        detune: 7, pan: -0.4, shimmer: 0.5,
      });
      kit.pad(t, barDur * 0.94, chord.pad, {
        gain: 0.034 * bed, cutoff: 1200, attack: 0.44, release: rel,
        detune: 9, pan: 0.4, shimmer: 0.42,
      });
    }

    // ---------- round bass, locked to the kick and moving with the chords ----------
    let bassPat;
    if (section === 'intro') bassPat = 'sparse';
    else if (section === 'b') bassPat = bar < 18 ? 'sparse' : bar < 20 ? 'break' : bar === 23 ? 'fullA' : bar % 2 === 0 ? 'fullB' : 'fullA';
    else bassPat = bar % 2 === 0 ? 'fullA' : 'fullB';
    for (const [s, iv, g, d] of BASS[bassPat]) {
      if (s !== local) continue;
      kit.bass(t, chord.root + iv, {
        gain: g, dur: d, cutoff: 340, q: 0.75, attack: 0.015, sub: 0.27, bite: 0.07,
      });
    }

    // ---------- electric-piano comping ----------
    let keyPat;
    if (section === 'intro') keyPat = bar < 2 ? 'sparse' : 'a';
    else if (section === 'build') keyPat = bar % 2 === 0 ? 'a' : 'b';
    else if (section === 'a2') keyPat = ['b', 'a', 'c', 'a'][bar % 4];
    else if (section === 'b') keyPat = bar < 18 ? 'sparse' : bar < 20 ? 'a' : ['b', 'a', 'c', 'b'][bar % 4];
    else keyPat = ['c', 'b', 'a', 'c'][bar % 4];
    for (const [s, idxs, durSec, pan] of KEY_PATTERNS[keyPat]) {
      if (s !== local) continue;
      const gain = (idxs.length >= 3 ? 0.038 : 0.047) * (s === 0 ? 1.1 : 1);
      for (const idx of idxs) {
        kit.keys(t, K[idx], { gain, dur: durSec, attack: 0.012, cutoff: 1950, octave: 0.14, pan });
      }
    }

    // ---------- warm brass stabs lift the final section (off-beat, soft) ----------
    if (section === 'final' && bar !== 31 && local === 10) {
      for (const m of [chord.pad[2] + 12, chord.pad[3] + 12]) {
        kit.brass(t, m, {
          gain: 0.034, dur: 0.22, release: 0.1, attack: 0.018, cutoff: 850, cutoffPeak: 1900,
          q: 1.1, detune: 4, pan: 0.28,
        });
      }
    }

    // ---------- drums: brushed two-step groove ----------
    // Kick: quarter-note 1 and 3 core (steps 0, 8) with a pushed ghost on the "and" of 2.
    if (local === 0) {
      const g = section === 'intro' ? 0.155 : section === 'build' ? 0.19 : section === 'a2' ? 0.2 : section === 'b' ? (bar < 20 ? 0.165 : 0.18) : 0.205;
      kit.kick(t, g);
    }
    if (local === 8) {
      const g = section === 'intro' ? 0.125 : section === 'build' ? 0.16 : section === 'a2' ? 0.17 : section === 'b' ? (bar < 20 ? 0.14 : 0.155) : 0.178;
      kit.kick(t, g);
    }
    if (local === 10) {
      if (section === 'build' && bar % 2 === 1) kit.kick(t, 0.075);
      else if (section === 'a2' && bar % 2 === 0) kit.kick(t, 0.08);
      else if (section === 'b' && bar >= 20) kit.kick(t, 0.07);
      else if (section === 'final') kit.kick(t, 0.082);
    }
    if (local === 14) {
      if (section === 'a2' && bar % 2 === 1 && bar !== 15) kit.kick(t, 0.07);
      else if (section === 'final' && bar % 2 === 1 && bar !== 31) kit.kick(t, 0.07);
    }

    // Hats on straight 8ths (left-leaning) and shaker on swung 16ths (right).
    if (local % 2 === 0) {
      const accent = local % 4 === 0;
      const hg = section === 'intro' ? (accent ? 0.02 : 0.013)
        : section === 'b' ? (accent ? 0.022 : 0.015)
          : (accent ? 0.026 : 0.017);
      let open = false;
      if (section === 'build') open = local === 14 && bar % 2 === 1;
      else if (section === 'a2') open = (local === 14 && bar % 2 === 1) || (local === 6 && bar % 4 === 2);
      else if (section === 'b') open = local === 14 && bar % 2 === 1;
      else if (section === 'final') open = (local === 14 && bar % 2 === 1) || (local === 6 && bar % 2 === 0);
      if (open) {
        kit.openHat(t, section === 'final' ? 0.017 : 0.015, { decay: 0.14, freq: 6600, pan: 0.28 });
      } else {
        kit.hat(t, hg, { decay: accent ? 0.05 : 0.034, freq: 6900, pan: accent ? -0.18 : 0.18 });
      }
    } else {
      if (isFull || section === 'b' || (section === 'intro' && bar >= 2)) {
        kit.hat(t, section === 'final' ? 0.01 : 0.0085, { decay: 0.027, freq: 7600, pan: 0.3 });
      }
      const acc = local === 3 || local === 7 || local === 11 || local === 15;
      const sg = section === 'intro' ? (acc ? 0.014 : 0.0105)
        : section === 'b' ? (acc ? 0.015 : 0.012)
          : section === 'final' ? (acc ? 0.018 : 0.015)
            : (acc ? 0.016 : 0.013);
      kit.shaker(t, sg, { decay: 0.05, freq: 5200, attack: 0.012, pan: -0.28 });
    }

    // Backbeat: rims in the intro, brush snare + rim clicks when full, clap in final.
    if (section === 'intro') {
      if (local === 4) kit.rim(t, 0.04, { freq: 1700, decay: 0.035, pan: -0.18 });
      if (local === 12) {
        kit.rim(t, 0.045, { freq: 1700, decay: 0.035, pan: -0.18 });
        if (bar >= 2) kit.snare(t, 0.03, { decay: 0.11, freq: 1700, body: 185, pan: 0.05 });
      }
      if (local === 7 || local === 15) kit.rim(t, 0.022, { freq: 1880, decay: 0.025, pan: 0.24 });
    }

    if (isFull) {
      if (local === 4 || local === 12) {
        const first = local === 4;
        const sg = section === 'final' ? 0.055 : section === 'a2' ? 0.052 : 0.048;
        kit.snare(t, sg, { decay: first ? 0.12 : 0.13, freq: 1750, body: 190, pan: first ? 0.04 : -0.04 });
        kit.rim(t, 0.028, { freq: 1740, decay: 0.03, pan: -0.22 });
        if (section === 'final') kit.clap(t, 0.034, { decay: 0.14, freq: 1180, pan: first ? -0.14 : 0.14 });
      }
      if (bar !== 7 && bar !== 15 && bar !== 31) {
        if (local === 15 && bar % 2 === 0) kit.rim(t, 0.028, { freq: 1880, decay: 0.028, pan: 0.24 });
        if (local === 7 && bar % 4 === 1) kit.rim(t, 0.026, { freq: 1860, decay: 0.026, pan: 0.24 });
      }
    }

    if (section === 'b') {
      if (bar < 20) {
        // Breakdown: rim clicks carry the backbeat, ride ticks add a brushed shimmer.
        if (local === 4) kit.rim(t, 0.046, { freq: 1720, decay: 0.034, pan: -0.2 });
        if (local === 12) {
          kit.rim(t, 0.048, { freq: 1720, decay: 0.034, pan: -0.2 });
          kit.snare(t, 0.028, { decay: 0.1, freq: 1720, body: 186, pan: 0.06 });
        }
        if (local === 6 || local === 14) kit.ride(t, 0.014, { decay: 0.24, freq: 5600, pan: -0.2 });
        if (local === 7 || local === 15) kit.rim(t, 0.024, { freq: 1880, decay: 0.025, pan: 0.24 });
      } else if (bar < 23) {
        // Build back: brush snare returns under the lead.
        if (local === 4 || local === 12) {
          const first = local === 4;
          kit.rim(t, 0.038, { freq: 1720, decay: 0.032, pan: -0.2 });
          kit.snare(t, 0.036, { decay: 0.11, freq: 1730, body: 188, pan: first ? 0.05 : -0.05 });
        }
        if (bar % 2 === 1 && (local === 7 || local === 15)) kit.rim(t, 0.025, { freq: 1860, decay: 0.026, pan: 0.24 });
      } else if (local === 4) {
        // Bar 23 downbeat backbeat; the last four steps become a snare/tom run.
        kit.rim(t, 0.034, { freq: 1720, decay: 0.03, pan: -0.2 });
        kit.snare(t, 0.05, { decay: 0.12, freq: 1740, body: 188, pan: 0.05 });
      }
    }

    // Tom fills at phrase endings, plus the bar-3 rim pickup and bar-23 roll.
    if (bar === 3) {
      if (local === 13) kit.rim(t, 0.032, { freq: 1650, decay: 0.035, pan: 0.2 });
      if (local === 14) kit.rim(t, 0.037, { freq: 1850, decay: 0.035, pan: 0.05 });
      if (local === 15) kit.snare(t, 0.04, { decay: 0.11, freq: 1720, body: 188, pan: -0.05 });
    }
    if (FILLS[bar]) {
      for (const [s, freq, gain] of FILLS[bar]) {
        if (s !== local) continue;
        const pan = s === 12 ? 0.26 : s === 13 ? 0.08 : s === 14 ? -0.08 : -0.24;
        kit.tom(t, freq, gain, { decay: 0.2, pitchTime: 0.12, end: freq * 0.56, pan });
      }
      if (bar === 15 && local === 15) kit.snare(t, 0.034, { decay: 0.1, freq: 1720, body: 186, pan: 0.04 });
      if (bar === 31 && local === 13) kit.snare(t, 0.03, { decay: 0.09, freq: 1720, body: 186, pan: 0.04 });
      if (bar === 31 && local === 15) kit.snare(t, 0.04, { decay: 0.1, freq: 1720, body: 186, pan: -0.04 });
    }
    if (bar === 23) {
      if (local === 12) {
        kit.snare(t, 0.03, { decay: 0.09, freq: 1720, body: 186, pan: 0.06 });
        kit.tom(t, 150, 0.052, { decay: 0.17, pitchTime: 0.1, end: 86, pan: 0.15 });
      }
      if (local === 13) {
        kit.snare(t, 0.036, { decay: 0.09, freq: 1720, body: 186, pan: -0.04 });
        kit.rim(t, 0.028, { freq: 1850, decay: 0.028, pan: 0.24 });
      }
      if (local === 14) kit.snare(t, 0.043, { decay: 0.095, freq: 1720, body: 186, pan: 0.04 });
      if (local === 15) {
        kit.snare(t, 0.05, { decay: 0.1, freq: 1720, body: 186, pan: -0.04 });
        kit.tom(t, 112, 0.068, { decay: 0.2, pitchTime: 0.12, end: 64, pan: -0.18 });
      }
    }

    // ---------- melodies ----------
    let line = null;
    let voice = 'whistle';
    if (section === 'build') line = PRE[bar];
    else if (section === 'a2') line = HOOK[bar - 8];
    else if (section === 'b') {
      line = LEAD_B[bar - 16];
      voice = 'lead';
    } else if (section === 'final') line = HOOK[bar - 24];

    if (line) {
      for (const [s, midi, len] of line) {
        if (s !== local) continue;
        const endTight = bar === 31 ? 0.72 : 0.9; // keep the final bar's tail short
        const dur = Math.max(0.16, len * stepDur * endTight * (voice === 'lead' ? 0.92 : 1));
        if (voice === 'whistle') {
          const gain = section === 'build' ? 0.047 : section === 'final' ? 0.053 : 0.051;
          kit.whistle(t, midi, {
            gain, dur, release: 0.12, attack: 0.035, cutoff: 2500,
            vibrato: 8, vibratoRate: 4.8, pan: 0.14,
          });
        } else {
          kit.lead(t, midi, {
            gain: 0.043, dur, release: 0.12, attack: 0.02, wave: 'sawtooth',
            cutoff: 1750, q: 1.2, detune: 5, vibrato: 5, vibratoRate: 4.9, pan: -0.12,
          });
        }
      }
    }

    // ---------- bell / EP raindrops ----------
    for (const [b, s, midi, gain, dur, pan] of BELLS) {
      if (bar === b && local === s) kit.bell(t, midi, { gain, dur, attack: 0.004, pan });
    }
    for (const [b, s, notes, gain, pan] of SPARKLES) {
      if (bar === b && local === s) kit.sparkle(t, notes, { gain, spacing: 0.085, decay: 0.75, pan });
    }

    // ---------- passing showers, wet air, crashes, risers ----------
    for (const [b, s, opts] of SHOWERS) {
      if (bar === b && local === s) kit.noise(t, opts);
    }

    if (local === 0) {
      if (bar === 0) kit.crash(t, 0.022, { decay: 0.7, freq: 4400, pan: 0.1 });
      else if (bar === 8) kit.crash(t, 0.032, { decay: 0.85, freq: 4300, pan: -0.15 });
      else if (bar === 24) kit.crash(t, 0.04, { decay: 0.9, freq: 4200, pan: 0.15 });
      else if (bar === 28) kit.crash(t, 0.028, { decay: 0.7, freq: 4500, pan: -0.2 });
    }

    if (local === 8) {
      const rd = stepDur * 8;
      if (bar === 3) kit.riser(t, rd, { gain: 0.022, freq: 500, freqEnd: 4000, q: 1.1, pan: 0.12 });
      else if (bar === 7) kit.riser(t, rd, { gain: 0.028, freq: 350, freqEnd: 5200, q: 1.15, pan: 0.1 });
      else if (bar === 15) kit.riser(t, rd, { gain: 0.02, freq: 400, freqEnd: 4200, q: 1.0, pan: -0.1 });
      else if (bar === 23) kit.riser(t, rd, { gain: 0.036, freq: 320, freqEnd: 6200, q: 1.2, pan: 0.1 });
    }
  },
};
