// Track theme: aztec — "Sun Temple" (Drop 1 · Aztec Jungle)
// 120 BPM, 40 bars (~80 s seamless loop). D minor pentatonic (D F G A C)
// over natural-minor temple chords. Ritual tom / rim / shaker / clap groove,
// deep four-on-the-floor kick, pulsing bass ostinato, stone-marimba keys,
// sharp pluck sequences, warm pads and pan-flute / ocarina whistle leads.

const CHORDS = {
  Dm: { root: 38, pad: [50, 57, 62, 65, 69], arp: [62, 65, 69, 74, 77, 81] },
  Bb: { root: 34, pad: [46, 53, 58, 62, 65], arp: [58, 62, 65, 70, 74, 77] },
  C:  { root: 36, pad: [48, 55, 60, 64, 67], arp: [60, 64, 67, 72, 76, 79] },
  F:  { root: 41, pad: [48, 53, 57, 60, 65], arp: [57, 60, 65, 69, 72, 77] },
  G:  { root: 43, pad: [50, 55, 58, 62, 67], arp: [55, 58, 62, 67, 70, 74] },
  Am: { root: 45, pad: [45, 52, 57, 60, 64], arp: [57, 60, 64, 69, 72, 76] },
};

// 8-bar temple progressions.
const PROG_MAIN = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'F', 'G', 'Am'];
const PROG_BRIDGE = ['Dm', 'Bb', 'F', 'G', 'Dm', 'Bb', 'C', 'Am'];

// ---- melodic material (entries are [midi, lengthInSteps] or null) ---------

// Main 8-bar pan-flute / ocarina hook (D minor pentatonic).
const FLUTE_A = [
  [[81, 3], null, null, [79, 1], [77, 2], null, [74, 2], null, [77, 1.5], null, [79, 2], null, [81, 1], [84, 2], null, [81, 1]],
  [[86, 3], null, null, [84, 1], [81, 2], null, [79, 2], null, [81, 3], null, null, [77, 1], [79, 2], null, [77, 2], null],
  [[77, 2], null, [82, 3], null, null, null, [81, 2], null, [79, 1], [77, 2], null, null, [74, 2], null, [77, 2], null],
  [[79, 2], null, [81, 1], [79, 1], [76, 2], null, [79, 2], null, [84, 3], null, null, [81, 1], [79, 2], null, [76, 2], null],
  [[81, 2], null, [84, 2], null, [86, 3], null, null, [84, 1], [81, 2], null, [79, 1], [77, 2], null, [79, 1], [81, 2], null],
  [[77, 3], null, null, [81, 1], [84, 2], null, [81, 2], null, [79, 2], null, [77, 3], null, null, [79, 1], [81, 2], null],
  [[86, 2], null, [84, 1], [82, 1], [81, 2], null, [79, 3], null, null, [81, 1], [82, 2], null, [81, 2], null, [79, 2], null],
  [[76, 2], null, [79, 1], [81, 2], null, [84, 2], null, [81, 1], [79, 2], null, [76, 3], null, null, [74, 1], [72, 2], null],
];

// Climax variation: same first half, climbing second half.
const FLUTE_D = [
  FLUTE_A[0],
  FLUTE_A[1],
  FLUTE_A[2],
  FLUTE_A[3],
  [[81, 2], null, [84, 2], null, [86, 3], null, null, [84, 1], [86, 2], null, [84, 1], [81, 2], null, [84, 1], [86, 2], null],
  [[84, 3], null, null, [86, 1], [84, 2], null, [81, 2], null, [84, 2], null, [86, 2], null, [84, 1], [81, 1], [84, 2], null],
  [[86, 2], null, [84, 1], [82, 1], [84, 2], null, [86, 2], null, [84, 2], null, [82, 2], null, [81, 2], null, [79, 2], null],
  [[81, 2], null, [84, 2], null, [86, 3], null, null, [84, 1], [81, 2], null, [79, 1], [81, 2], null, [84, 2], null, [86, 1]],
];

// Bridge / mist section: slow lyrical flute melody over PROG_BRIDGE.
const FLUTE_C = [
  [[81, 4], null, null, null, [79, 2], null, [77, 4], null, null, null, [74, 3], null, null, [77, 3], null, null],
  [[77, 4], null, null, null, [82, 4], null, null, null, [81, 3], null, null, [79, 3], null, null, [77, 2], null],
  [[84, 5], null, null, null, null, [81, 3], null, null, [79, 2], null, [77, 4], null, null, null, [81, 2], null],
  [[86, 4], null, null, null, [82, 3], null, null, [81, 3], null, null, [79, 4], null, null, null, [81, 2], null],
  [[77, 3], null, null, [81, 3], null, null, [86, 4], null, null, null, [84, 2], null, [81, 4], null, null, null],
  [[82, 4], null, null, null, [81, 2], null, [79, 3], null, null, [77, 3], null, null, [74, 4], null, null, null],
  [[76, 3], null, null, [79, 3], null, null, [81, 3], null, null, [84, 4], null, null, null, [81, 3], null, null],
  [[79, 2], null, [81, 3], null, null, [84, 3], null, null, [81, 2], null, [79, 2], null, [76, 2], null, [74, 2], null],
];

// Short ocarina answers that trade with the pluck riff in section B.
const FLUTE_B = {
  1: [null, [81, 2], null, null, [79, 1.5], null, [81, 2], null, null, null, [84, 2], null, [81, 1.5], null, [79, 2], null],
  3: [null, [79, 2], null, null, [76, 2], null, [79, 1.5], null, null, null, [81, 2], null, [79, 1.5], null, [76, 2], null],
  5: [null, [84, 2], null, null, [81, 1.5], null, [84, 2], null, null, null, [81, 2], null, [79, 1.5], null, [77, 2], null],
  7: [null, [76, 2], null, null, [81, 2], null, null, [84, 2], null, null, [81, 1.5], null, [79, 1.5], null, [76, 2], null],
};

// Sharp 16th-note pluck riff (8 bars over PROG_MAIN).
const PLUCK_RIFF = [
  [74, null, 77, 74, 81, null, 77, null, 74, 77, null, 81, 79, 77, null, 74],
  [74, null, 77, 74, 84, null, 81, 79, 77, null, 74, 77, 81, null, 77, null],
  [70, null, 74, 70, 77, null, 74, null, 70, 74, null, 77, 79, 77, null, 74],
  [72, null, 76, 72, 79, null, 76, null, 72, 76, null, 79, 81, 79, null, 76],
  [74, null, 77, 74, 81, null, 84, 81, 86, null, 84, 81, 79, null, 77, 74],
  [77, null, 81, 77, 84, null, 81, null, 77, 81, null, 84, 86, 84, null, 81],
  [79, null, 82, 79, 86, null, 82, null, 79, 82, null, 86, 84, 82, null, 79],
  [76, null, 81, 76, 84, null, 81, null, 76, 81, 79, 76, 74, null, 72, null],
];

// ---- rhythmic material ------------------------------------------------------

const TOM_LOW = 88;
const TOM_MID = 124;
const TOM_HIGH = 154;
const panForTom = (f) => (f < 105 ? -0.3 : f < 138 ? 0.08 : 0.32);

const TOM_GROOVE_A = [
  [3, TOM_LOW, 0.075], [6, TOM_MID, 0.06], [7, TOM_HIGH, 0.048],
  [11, TOM_LOW, 0.07], [14, TOM_HIGH, 0.056],
];
const TOM_GROOVE_B = [
  [1, TOM_HIGH, 0.048], [3, TOM_MID, 0.06], [6, TOM_LOW, 0.07], [7, TOM_HIGH, 0.05],
  [10, TOM_LOW, 0.065], [11, TOM_MID, 0.055], [14, TOM_MID, 0.06], [15, TOM_HIGH, 0.048],
];
const TOM_SPARSE = [
  [0, TOM_LOW, 0.058], [6, TOM_MID, 0.046], [10, TOM_HIGH, 0.038], [14, TOM_LOW, 0.05],
];

const RIM_PATTERN = [
  [2, 1350, 0.044], [5, 1850, 0.036], [7, 1350, 0.04],
  [10, 1850, 0.042], [13, 1350, 0.038], [15, 1850, 0.032],
];

// Ceremonial tom fills at section boundaries [step, freq, gain].
const FILLS = {
  7: [[12, TOM_HIGH, 0.07], [13, TOM_HIGH, 0.06], [14, TOM_MID, 0.075], [15, TOM_LOW, 0.085]],
  15: [[12, TOM_HIGH, 0.072], [13, TOM_MID, 0.078], [14, TOM_LOW, 0.085], [15, TOM_MID, 0.07], [15.5, TOM_LOW, 0.062]],
  23: [[12, TOM_HIGH, 0.07], [13, TOM_HIGH, 0.062], [14, TOM_MID, 0.078], [15, TOM_LOW, 0.085], [15.5, TOM_MID, 0.06]],
  31: [[8, TOM_HIGH, 0.055], [9, TOM_HIGH, 0.06], [10, TOM_MID, 0.065], [11, TOM_MID, 0.07],
       [12, TOM_HIGH, 0.065], [13, TOM_MID, 0.075], [14, TOM_HIGH, 0.07], [14.5, TOM_MID, 0.06],
       [15, TOM_LOW, 0.09], [15.5, TOM_LOW, 0.075]],
  39: [[8, TOM_HIGH, 0.06], [9, TOM_HIGH, 0.065], [10, TOM_MID, 0.07], [11, TOM_HIGH, 0.065],
       [12, TOM_MID, 0.075], [13, TOM_LOW, 0.08], [14, TOM_HIGH, 0.07], [14.5, TOM_MID, 0.065],
       [15, TOM_LOW, 0.09], [15.5, TOM_HIGH, 0.07]],
};

// Pulsing bass ostinato [step, intervalFromRoot, gain, durationInSteps].
const BASS_FULL = [
  [0, 0, 0.155, 1.5], [2, 0, 0.125, 1.25], [3, 12, 0.10, 0.85],
  [4, 0, 0.14, 1.35], [6, 0, 0.12, 1.2], [7, 7, 0.10, 0.85],
  [8, 0, 0.155, 1.5], [10, 0, 0.125, 1.25], [11, 12, 0.10, 0.85],
  [12, 0, 0.14, 1.35], [14, 0, 0.12, 1.2], [15, 7, 0.10, 0.85],
];
const BASS_HALF = [
  [0, 0, 0.145, 3.4], [6, 0, 0.105, 1.4], [8, 0, 0.135, 3.2],
  [12, 7, 0.105, 1.6], [14, 12, 0.08, 1.0],
];

// Stone-marimba key patterns: indices into chord.arp (or null).
const KEY_ARP_FULL = [0, null, null, 2, null, 1, null, null, 3, null, 2, null, null, 4, 2, null];
const KEY_ARP_SPARSE = [0, null, 2, null, 3, null, null, 2, null, 4, null, 1, null, 3, null, null];

// ---- helpers ----------------------------------------------------------------

function playWhistleBar(kit, t, stepDur, pattern, local, opts = {}) {
  const ev = pattern[local];
  if (!ev) return;
  const [midi, len] = ev;
  kit.whistle(t, midi, {
    gain: opts.gain ?? 0.062,
    dur: Math.max(0.08, len * stepDur * 0.9),
    attack: 0.04,
    release: 0.14,
    cutoff: 2500,
    vibrato: 8,
    vibratoRate: 5.0,
    pan: opts.pan ?? -0.12,
  });
}

function playBassPattern(kit, t, stepDur, local, root, table, gainMul, bite) {
  for (const [s, interval, gain, steps] of table) {
    if (s !== local) continue;
    kit.bass(t, root + interval, {
      gain: gain * gainMul,
      dur: steps * stepDur,
      cutoff: 330,
      q: 0.8,
      attack: 0.014,
      sub: 0.26,
      bite,
    });
  }
}

function playKeysBar(kit, t, local, chord, pattern, opts) {
  const idx = pattern[local];
  if (idx == null) return;
  kit.keys(t, chord.arp[idx % chord.arp.length], {
    gain: opts.gain,
    dur: opts.dur ?? 0.4,
    attack: 0.008,
    cutoff: opts.cutoff ?? 1900,
    octave: 0.12,
    pan: local % 4 < 2 ? -0.22 : 0.22,
  });
}

function playPluckBar(kit, t, local, pattern, gain) {
  const note = pattern[local];
  if (note == null) return;
  kit.pluck(t, note, {
    gain,
    dur: 0.165,
    attack: 0.003,
    wave: 'sawtooth',
    cutoff: 3000,
    cutoffEnd: 720,
    q: 2.2,
    detune: 5,
    pan: local % 4 < 2 ? -0.28 : 0.28,
  });
}

function playToms(kit, t, stepDur, local, table, scale, minStep = 0) {
  for (const [s, f, g] of table) {
    if (s !== local || s < minStep) continue;
    kit.tom(t, f, g * scale, {
      end: f * 0.58,
      decay: 0.24,
      pitchTime: 0.14,
      pan: panForTom(f),
    });
  }
}

const shakerGain = (local) => (local % 4 === 2 ? 0.018 : local % 4 === 0 ? 0.0115 : 0.0085);

export default {
  id: 'aztec',
  name: 'Sun Temple',
  bpm: 120,
  stepsPerBar: 16,
  bars: 40,
  swing: 0.08,
  filterHz: 7000,
  volume: 0.95,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const section = Math.floor(bar / 8); // 0 intro, 1 A, 2 B, 3 bridge, 4 climax
    const progIndex = bar % 8;
    const barLen = stepDur * 16;
    const chordName = section === 3 ? PROG_BRIDGE[progIndex] : PROG_MAIN[progIndex];
    const chord = CHORDS[chordName];
    const fill = FILLS[bar];
    const fillStart = bar === 31 || bar === 39 ? 8 : 12;

    // ---- temple pad ----
    if (local === 0 && (section > 0 || bar >= 4)) {
      if (section === 0) {
        kit.pad(t, barLen, chord.pad, { gain: 0.048, attack: 0.5, release: 0.8, cutoff: 1000, q: 0.5 });
      } else if (section === 3) {
        kit.pad(t, barLen, chord.pad, { gain: 0.06, attack: 0.7, release: 1.0, cutoff: 950, q: 0.5 });
      } else if (section === 4) {
        kit.pad(t, barLen, chord.pad, { gain: 0.06, attack: 0.25, release: 0.6, cutoff: 1550, q: 0.55 });
      } else {
        kit.pad(t, barLen, chord.pad, { gain: 0.052, attack: 0.35, release: 0.7, cutoff: 1150, q: 0.5 });
      }
    }

    // ---- bass ostinato ----
    if (section === 0) {
      if (bar >= 4) playBassPattern(kit, t, stepDur, local, chord.root, BASS_FULL, 0.95, 0.12);
      else if (bar >= 2) playBassPattern(kit, t, stepDur, local, 38, BASS_FULL, 0.88, 0.1);
    } else if (section === 3) {
      if (bar < 28) playBassPattern(kit, t, stepDur, local, chord.root, BASS_HALF, 1.0, 0.05);
      else playBassPattern(kit, t, stepDur, local, chord.root, BASS_FULL, bar < 30 ? 0.95 : 1.0, 0.1);
    } else {
      playBassPattern(kit, t, stepDur, local, chord.root, BASS_FULL, section === 2 ? 1.03 : section === 4 ? 1.05 : 1.0, 0.12);
    }

    // ---- deep steady kick ----
    if (section === 0) {
      if (bar === 0) {
        if (local === 0 || local === 8) kit.kick(t, local === 0 ? 0.14 : 0.12, { pitch: 120, end: 44, decay: 0.34 });
      } else if (bar === 1) {
        if (local % 4 === 0) kit.kick(t, local === 0 ? 0.155 : 0.14, { pitch: 120, end: 44, decay: 0.34 });
      } else if (local % 4 === 0) {
        kit.kick(t, local === 0 ? 0.18 : 0.16, { pitch: 122, end: 44, decay: 0.33 });
      }
      if (bar >= 4 && bar % 2 === 1 && local === 14) kit.kick(t, 0.082, { pitch: 115, end: 46, decay: 0.2 });
    } else if (section === 3) {
      if (bar < 28) {
        if (local === 0 || local === 8) kit.kick(t, local === 0 ? 0.14 : 0.12, { pitch: 116, end: 42, decay: 0.4 });
      } else if (local % 4 === 0) {
        kit.kick(t, local === 0 ? 0.18 : bar === 31 ? 0.17 : 0.155, { pitch: 122, end: 44, decay: 0.33 });
      }
    } else {
      if (local % 4 === 0) {
        const g = section === 4 ? (local === 0 ? 0.205 : 0.18) : (local === 0 ? 0.19 : 0.17);
        kit.kick(t, g, { pitch: 124, end: 44, decay: 0.32 });
      }
      if (local === 14 && bar % 2 === 1) kit.kick(t, 0.085, { pitch: 115, end: 46, decay: 0.2 });
    }

    // ---- shaker ----
    if (section === 0 && bar < 2) {
      if (local % 2 === 0) {
        kit.shaker(t, local % 4 === 0 ? 0.013 : 0.011, { decay: 0.05, freq: 5200, pan: local % 4 === 0 ? -0.18 : 0.18 });
      }
    } else if (section === 3 && bar < 30) {
      if (local % 2 === 0) {
        kit.shaker(t, local % 4 === 0 ? 0.012 : 0.01, { decay: 0.05, freq: 5200, pan: local % 4 === 0 ? -0.18 : 0.18 });
      }
    } else {
      const mul = section === 0 ? 0.9 : section === 3 ? 0.95 : 1.0;
      kit.shaker(t, shakerGain(local) * mul, {
        decay: local % 4 === 2 ? 0.065 : 0.05,
        freq: 5200,
        pan: local % 4 < 2 ? -0.18 : 0.18,
      });
    }

    // ---- rim / woodblock clacks ----
    const rimScale = section === 0 ? (bar < 2 ? 0.8 : 0.95)
      : section === 3 ? (bar < 28 ? 0.62 : bar < 30 ? 0.8 : 0.95)
      : 1.0;
    for (const [s, freq, gain] of RIM_PATTERN) {
      if (s !== local) continue;
      if (section === 3 && bar < 28 && s !== 2 && s !== 7 && s !== 10) continue;
      kit.rim(t, gain * rimScale, { freq, decay: 0.028, pan: freq < 1500 ? -0.28 : 0.28 });
    }

    // ---- hand claps ----
    if (local === 4 || local === 12) {
      const clapOn = (section === 0 && bar >= 4) || section === 1 || section === 2 || section === 4
        || (section === 3 && bar >= 30);
      if (clapOn) {
        const g = section === 3 ? 0.04 : local === 12 ? 0.05 : 0.044;
        kit.clap(t, g, { decay: 0.16, freq: 1200, pan: 0.08 });
      }
    }

    // ---- ritual toms ----
    if (section === 0) {
      const pat = bar % 2 === 0 ? TOM_GROOVE_A : TOM_GROOVE_B;
      playToms(kit, t, stepDur, local, pat, bar < 4 ? 0.76 : 0.92, fill ? fillStart : 0);
    } else if (section === 3) {
      if (bar < 28) {
        playToms(kit, t, stepDur, local, TOM_SPARSE, 0.9);
      } else {
        const pat = bar % 2 === 0 ? TOM_GROOVE_A : TOM_GROOVE_B;
        playToms(kit, t, stepDur, local, pat, bar < 30 ? 0.92 : 1.0, fill ? fillStart : 0);
      }
    } else {
      const pat = bar % 2 === 0 ? TOM_GROOVE_A : TOM_GROOVE_B;
      playToms(kit, t, stepDur, local, pat, section === 4 ? 1.08 : 0.98, fill ? fillStart : 0);
    }

    // ---- ceremonial tom fills ----
    if (fill) {
      for (const [s, f, g] of fill) {
        if (Math.floor(s) !== local) continue;
        const off = (s - Math.floor(s)) * stepDur;
        kit.tom(t + off, f, g, {
          end: f * 0.56,
          decay: 0.24,
          pitchTime: 0.14,
          pan: panForTom(f),
        });
      }
    }

    // ---- stone-marimba keys ----
    if (section === 0 && bar >= 4) {
      playKeysBar(kit, t, local, chord, KEY_ARP_SPARSE, { gain: 0.042, dur: 0.42, cutoff: 1750 });
    } else if (section === 1) {
      playKeysBar(kit, t, local, chord, KEY_ARP_FULL, { gain: 0.048, dur: 0.38, cutoff: 1900 });
    } else if (section === 2) {
      playKeysBar(kit, t, local, chord, KEY_ARP_FULL, { gain: 0.044, dur: 0.36, cutoff: 2000 });
    } else if (section === 3) {
      playKeysBar(kit, t, local, chord, KEY_ARP_SPARSE, {
        gain: bar >= 30 ? 0.05 : 0.045,
        dur: 0.44,
        cutoff: 1700,
      });
    } else if (section === 4) {
      playKeysBar(kit, t, local, chord, KEY_ARP_FULL, { gain: 0.052, dur: 0.36, cutoff: 2200 });
    }

    // ---- whistle / pan flute melodies ----
    if (section === 0) {
      if (bar >= 4) playWhistleBar(kit, t, stepDur, FLUTE_A[progIndex], local, { gain: 0.05, pan: -0.12 });
    } else if (section === 1) {
      playWhistleBar(kit, t, stepDur, FLUTE_A[progIndex], local, { gain: 0.062, pan: -0.12 });
    } else if (section === 2) {
      const answer = FLUTE_B[progIndex];
      if (answer) playWhistleBar(kit, t, stepDur, answer, local, { gain: 0.058, pan: 0.16 });
    } else if (section === 3) {
      playWhistleBar(kit, t, stepDur, FLUTE_C[progIndex], local, { gain: 0.062, pan: -0.15 });
    } else if (section === 4) {
      playWhistleBar(kit, t, stepDur, FLUTE_D[progIndex], local, { gain: 0.066, pan: -0.12 });
    }

    // ---- sharp pluck sequences (sections B and D) ----
    if (section === 2) playPluckBar(kit, t, local, PLUCK_RIFF[progIndex], 0.05);
    if (section === 4) playPluckBar(kit, t, local, PLUCK_RIFF[progIndex], 0.05);

    // ---- section FX: crashes, risers, sparkles, bells, mist ----
    if (local === 0) {
      if (bar === 0) {
        kit.crash(t, 0.026, { decay: 1.1, freq: 4000, pan: -0.1 });
        kit.noise(t, { type: 'bandpass', freq: 700, freqEnd: 350, q: 1.4, gain: 0.016, attack: 0.5, decay: 2.4, pan: 0.2 });
      }
      if (bar === 4) kit.sparkle(t + 0.04, [74, 77, 79, 81, 84], { gain: 0.026, spacing: 0.08, decay: 1.3, pan: 0.15 });
      if (bar === 7) kit.riser(t, stepDur * 16, { gain: 0.032, freq: 320, freqEnd: 6200, q: 1.3 });
      if (bar === 8) kit.crash(t, 0.038, { decay: 1.3, freq: 4200, pan: 0.12 });
      if (bar === 16) kit.crash(t, 0.038, { decay: 1.2, freq: 4400, pan: -0.12 });
      if (bar === 24) {
        kit.crash(t, 0.028, { decay: 1.4, freq: 3800 });
        kit.sparkle(t + 0.04, [86, 84, 81, 79, 77, 74], { gain: 0.03, spacing: 0.085, decay: 1.6, pan: -0.15 });
        kit.noise(t, { type: 'bandpass', freq: 950, freqEnd: 380, q: 1.5, gain: 0.02, attack: 0.35, decay: 2.2, pan: 0.18 });
      }
      if (bar === 25) kit.bell(t, 86, { gain: 0.028, dur: 1.6, pan: 0.2 });
      if (bar === 27) kit.bell(t, 82, { gain: 0.025, dur: 1.5, pan: -0.2 });
      if (bar === 28) kit.sparkle(t + 0.03, [74, 77, 79, 81, 84, 86], { gain: 0.03, spacing: 0.075, decay: 1.5, pan: 0.15 });
      if (bar === 29) kit.bell(t, 86, { gain: 0.026, dur: 1.5, pan: 0.18 });
      if (bar === 31) {
        kit.riser(t, stepDur * 16, { gain: 0.042, freq: 280, freqEnd: 6800, q: 1.3 });
        kit.bell(t, 81, { gain: 0.028, dur: 1.4, pan: -0.18 });
      }
      if (bar === 32) {
        kit.crash(t, 0.045, { decay: 1.4, freq: 4200, pan: 0.1 });
        kit.sparkle(t + 0.03, [74, 77, 79, 81, 84, 86], { gain: 0.03, spacing: 0.06, decay: 1.4, pan: -0.12 });
      }
      if (bar === 36) kit.sparkle(t + 0.04, [86, 84, 81, 79, 77], { gain: 0.024, spacing: 0.08, decay: 1.3, pan: 0.15 });
      if (bar === 39) kit.crash(t, 0.03, { decay: 1.0, freq: 4000 });
    }
    if (bar === 15 && local === 8) kit.riser(t, stepDur * 8, { gain: 0.028, freq: 400, freqEnd: 5200, q: 1.3 });
    if (bar === 23 && local === 8) kit.riser(t, stepDur * 8, { gain: 0.026, freq: 450, freqEnd: 4200, q: 1.4 });
  },
};
