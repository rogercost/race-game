// Airport — "Runway Rush": jet-age high-velocity big-beat / techno / drum-and-brass
// racer at 140 BPM. Straight-line runway drive: punchy four-on-the-floor kick,
// rolling 16th bass, propeller-like repeating pluck arpeggios, synth-brass fanfare
// stabs, risers and a soaring afterburner lead hook.

// ---- voices / helpers -------------------------------------------------------

function kickHit(kit, t, gain, extra = false) {
  if (extra) kit.kick(t, gain, { pitch: 150, end: 52, decay: 0.2, pitchTime: 0.09 });
  else kit.kick(t, gain, { pitch: 132, end: 46, decay: 0.3, pitchTime: 0.12 });
}

function stabChord(kit, t, notes, gain, dur, spread = 0.24, opts = {}) {
  notes.forEach((m, i) => {
    const p = notes.length > 1 ? (i - (notes.length - 1) / 2) * spread : 0;
    kit.brass(t, m, {
      gain: gain * (i === notes.length - 1 ? 1.0 : 0.9),
      dur,
      release: 0.09,
      attack: opts.attack ?? 0.022,
      wave: 'sawtooth',
      cutoff: opts.cutoff ?? 800,
      cutoffPeak: opts.cutoffPeak ?? 3000,
      q: 1.4,
      detune: 6,
      pan: p,
    });
  });
}

// Two-bar synth-brass fanfare call (variant 0) and response (variant 1).
function playFanfare(kit, t, local, stepDur, chord, variant, gainScale, stopAfter8) {
  const single = (g, steps) =>
    kit.brass(t, chord.top, {
      gain: g * gainScale,
      dur: stepDur * steps,
      release: 0.08,
      attack: 0.02,
      wave: 'sawtooth',
      cutoff: 900,
      cutoffPeak: 3200,
      q: 1.5,
      detune: 6,
      pan: 0.18,
    });
  const chordHit = (g, steps) => stabChord(kit, t, chord.stab, g * gainScale, stepDur * steps, 0.26);
  if (variant === 0) {
    if (local === 0) chordHit(0.054, 2.2);
    if (local === 3) single(0.056, 1.3);
    if (local === 6) chordHit(0.045, 1.5);
    if (local === 8) chordHit(0.052, 2.0);
    if (local === 11) single(0.055, 1.3);
    if (local === 14 && !stopAfter8) single(0.052, 1.2);
  } else {
    if (local === 0) chordHit(0.052, 2.0);
    if (local === 4) chordHit(0.047, 1.6);
    if (local === 8) single(0.057, 1.4);
    if (local === 10 && !stopAfter8) chordHit(0.046, 1.5);
    if (local === 12 && !stopAfter8) single(0.055, 1.4);
    if (local === 14 && !stopAfter8) chordHit(0.05, 1.4);
  }
}

// Descending 16th-note tom/snare fill across local steps 12..15.
function playFill(kit, t, local, stepDur, heavy) {
  if (local < 12) return;
  const i = local - 12;
  const freqs = [215, 175, 140, 108];
  kit.tom(t, freqs[i], 0.062 + i * 0.008, {
    decay: 0.2,
    pitchTime: 0.12,
    pan: i % 2 ? 0.28 : -0.28,
  });
  if (heavy) {
    kit.tom(t, freqs[i] * 1.5, 0.04 + i * 0.004, {
      decay: 0.13,
      pitchTime: 0.08,
      pan: i % 2 ? -0.3 : 0.3,
    });
  }
  kit.snare(t, 0.032 + i * 0.006, { decay: 0.09 });
  if (local === 15) kit.snare(t + stepDur * 0.5, heavy ? 0.05 : 0.042, { decay: 0.08 });
}

function playLeadNote(kit, t, midi, len, stepDur, gain, cutoff, doubleBrass) {
  const d = len * stepDur * 0.92;
  kit.lead(t, midi, {
    gain,
    dur: d,
    release: 0.09,
    attack: 0.012,
    wave: 'sawtooth',
    cutoff,
    q: 1.6,
    detune: 7,
    vibrato: 5.5,
    vibratoRate: 5.4,
    pan: -0.06,
  });
  if (doubleBrass) {
    kit.brass(t, midi - 12, {
      gain: 0.048,
      dur: d * 0.95,
      release: 0.09,
      attack: 0.03,
      wave: 'sawtooth',
      cutoff: 850,
      cutoffPeak: 3100,
      q: 1.5,
      detune: 6,
      pan: 0.16,
    });
  }
}

// ---- harmony: E minor, 8-bar cycle (Em C G D | Em C Am B) -------------------

const CH_EM = { root: 40, pad: [52, 55, 59, 62], arp: [64, 67, 71, 76], stab: [59, 64, 67], top: 71 };
const CH_C = { root: 36, pad: [48, 52, 55, 59], arp: [60, 64, 67, 72], stab: [55, 60, 64], top: 72 };
const CH_G = { root: 43, pad: [55, 59, 62, 66], arp: [67, 71, 74, 79], stab: [59, 62, 67], top: 74 };
const CH_D = { root: 38, pad: [54, 57, 62, 66], arp: [62, 66, 69, 74], stab: [57, 62, 66], top: 74 };
const CH_AM = { root: 45, pad: [52, 55, 60, 64], arp: [64, 69, 72, 76], stab: [57, 60, 64], top: 72 };
const CH_B = { root: 47, pad: [54, 59, 63, 66], arp: [63, 66, 71, 75], stab: [59, 63, 66], top: 75 };

const PROG = [CH_EM, CH_C, CH_G, CH_D, CH_EM, CH_C, CH_AM, CH_B];

// ---- rhythmic patterns (16 steps per bar) -----------------------------------

const ARP_SPIN = [0, 1, 2, 1, 0, 1, 3, 1, 0, 1, 2, 1, 0, 2, 3, 2];
const ARP_TURBO = [0, 2, 1, 2, 0, 2, 3, 2, 0, 2, 1, 2, 0, 3, 2, 3];

const BASS_PULSE = [0, null, 0, null, 0, null, 7, null, 0, null, 0, null, 0, null, 12, 7];
const BASS_DRIVE_A = [0, 0, 0, 0, 0, 0, 12, 0, 0, 0, 0, 0, 0, 0, 12, 0];
const BASS_DRIVE_B = [0, 0, 0, 0, 0, 0, 12, 0, 0, 0, 0, 0, 0, 7, 12, 7];
const BASS_BREAK = [0, null, null, 0, null, null, 7, null, 0, null, null, 12, null, null, 7, null];

const HAT_V = [0.021, 0.012, 0.012, 0.015, 0.021, 0.012, 0.012, 0.015, 0.021, 0.012, 0.012, 0.015, 0.021, 0.012, 0.011, 0.014];

// Afterburner lead hook: [localStep, midi, lengthInSteps] over the 8-bar cycle.
const HOOK = [
  [[0, 71, 2], [2, 76, 2], [4, 79, 4], [8, 78, 2], [10, 76, 2], [12, 74, 2], [14, 71, 2]],
  [[0, 76, 4], [4, 79, 2], [6, 81, 2], [8, 79, 4], [12, 72, 2], [14, 74, 2]],
  [[0, 74, 2], [2, 79, 2], [4, 83, 4], [8, 81, 2], [10, 79, 2], [12, 78, 2], [14, 79, 2]],
  [[0, 81, 4], [4, 78, 2], [6, 81, 2], [8, 86, 4], [12, 83, 2], [14, 81, 2]],
  [[0, 79, 2], [2, 83, 2], [4, 88, 4], [8, 86, 2], [10, 83, 2], [12, 79, 2], [14, 83, 2]],
  [[0, 84, 4], [4, 83, 2], [6, 79, 2], [8, 81, 2], [10, 79, 2], [12, 76, 4]],
  [[0, 76, 2], [2, 81, 2], [4, 84, 4], [8, 83, 2], [10, 81, 2], [12, 79, 2], [14, 76, 2]],
  [[0, 78, 2], [2, 83, 2], [4, 87, 2], [6, 83, 2], [8, 78, 2], [10, 81, 2], [12, 83, 4]],
];

// Section-start crashes / sparkles / risers keyed by bar.
const CRASHES = {
  0: 0.038, 4: 0.032, 8: 0.04, 12: 0.032, 16: 0.042, 20: 0.032,
  24: 0.027, 28: 0.03, 32: 0.045, 36: 0.036, 40: 0.042, 42: 0.028, 44: 0.032,
};
const SPARKLES = { 16: 0.028, 24: 0.023, 32: 0.03, 36: 0.022, 40: 0.028 };
const RISERS = {
  6: { bars: 2, gain: 0.036, freq: 380, freqEnd: 5600 },
  14: { bars: 2, gain: 0.038, freq: 420, freqEnd: 6000 },
  22: { bars: 2, gain: 0.032, freq: 320, freqEnd: 5000 },
  28: { bars: 4, gain: 0.042, freq: 160, freqEnd: 7200 },
  30: { bars: 2, gain: 0.03, freq: 900, freqEnd: 8500 },
  38: { bars: 2, gain: 0.038, freq: 360, freqEnd: 6600 },
  46: { bars: 2, gain: 0.04, freq: 300, freqEnd: 7000 },
};

export default {
  id: 'airport',
  name: 'Runway Rush',
  bpm: 140,
  stepsPerBar: 16,
  bars: 48, // 48 × 240 / (140 × 16) ≈ 82.3 s loop
  swing: 0.025,
  filterHz: 10500,
  volume: 1.1,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const chord = PROG[bar % 8];

    // 8-bar sections
    const inA = bar < 4; // 0-7   Takeoff Roll (spool up, then brass enters)
    const introB = bar >= 4 && bar < 8;
    const s1 = bar >= 8 && bar < 16; // 8-15  Runway Rush (full groove + fanfare)
    const s2 = bar >= 16 && bar < 24; // 16-23 Afterburner (lead hook)
    const brk = bar >= 24 && bar < 28; // 24-27 Engine Room breakdown
    const bld = bar >= 28 && bar < 32; // 28-31 Ignition build-up
    const clx = bar >= 32 && bar < 40; // 32-39 Full Throttle climax
    const fan = bar >= 40 && bar < 44; // 40-43 Victory fanfare
    const turn = bar >= 44 && bar < 48; // 44-47 Loop turnaround
    const full = s1 || s2 || clx || fan || turn;

    // ---- transitions: crashes, sparkles, risers ----------------------------
    if (local === 0) {
      const crashGain = CRASHES[bar];
      if (crashGain) kit.crash(t, crashGain, { decay: bar === 24 ? 1.0 : 1.25, freq: 4200, pan: 0.06 });
      const spGain = SPARKLES[bar];
      if (spGain) kit.sparkle(t, [76, 79, 83, 88, 91, 95], { gain: spGain, spacing: 0.068, decay: 0.95, pan: 0.15 });
      const r = RISERS[bar];
      if (r) kit.riser(t, r.bars * 16 * stepDur, { gain: r.gain, freq: r.freq, freqEnd: r.freqEnd, q: 1.2, pan: 0.1 });
      if (bar === 47) kit.riser(t, 16 * stepDur, { gain: 0.032, freq: 1100, freqEnd: 8200, q: 1.5, pan: -0.15 });
    }
    if (bar === 27 && local === 8) {
      kit.riser(t, 8 * stepDur, { gain: 0.03, freq: 500, freqEnd: 4600, q: 1.3, pan: 0.1 });
    }

    // ---- harmony pad --------------------------------------------------------
    if (local === 0 && !inA) {
      let pGain = 0.04;
      let pCut = 1200;
      let pAtk = 0.16;
      let pRel = 0.42;
      if (introB) { pGain = 0.038; pCut = 1050; pAtk = 0.2; }
      else if (brk) { pGain = 0.056; pCut = 1000; pAtk = 0.25; pRel = 0.5; }
      else if (bld) { pGain = 0.048; pCut = 1200; pAtk = 0.18; pRel = 0.45; }
      else if (clx) { pGain = 0.042; pCut = 1350; pAtk = 0.12; pRel = 0.4; }
      else if (turn) { pGain = 0.046; pCut = 1150; pAtk = 0.14; pRel = 0.38; }
      kit.pad(t, stepDur * 16, chord.pad, {
        gain: pGain, cutoff: pCut, attack: pAtk, release: pRel, detune: 6, q: 0.5, pan: 0,
      });
    }

    // ---- propeller pluck arpeggio (every 16th) ------------------------------
    const arpPat = clx || fan || turn ? ARP_TURBO : ARP_SPIN;
    let arpCut = 3000;
    let arpMul = 1;
    if (inA) arpCut = 1600;
    else if (introB) arpCut = 2200;
    else if (s1) arpCut = 3000;
    else if (s2) arpCut = 3200;
    else if (brk) { arpCut = 1300; arpMul = 0.92; }
    else if (bld) { arpCut = 1500 + (bar - 28) * 560; arpMul = 0.95 + (bar - 28) * 0.02; }
    else if (clx) arpCut = 3600;
    else if (fan) arpCut = 3400;
    else if (turn) arpCut = 3100;
    const arpAccent = local % 4 === 0 ? 1.08 : local % 2 === 0 ? 0.94 : 0.84;
    kit.pluck(t, chord.arp[arpPat[local]], {
      gain: 0.046 * arpMul * arpAccent,
      dur: 0.16,
      attack: 0.004,
      wave: 'sawtooth',
      cutoff: arpCut,
      cutoffEnd: 650,
      q: 2.2,
      detune: 4,
      pan: local % 2 === 0 ? -0.36 : 0.36,
    });

    // ---- shaker / hats / ride propulsion ------------------------------------
    const shAccent = local % 4 === 0;
    kit.shaker(t, (shAccent ? 0.014 : 0.0105) * (inA ? 0.85 : brk ? 0.95 : 1), {
      pan: local % 2 === 0 ? -0.24 : 0.24,
      decay: 0.05,
      freq: 5600,
    });

    if (inA) {
      kit.hat(t, HAT_V[local] * 0.88, { decay: 0.04, freq: 6800, pan: local % 2 ? 0.12 : -0.08 });
      if (local === 6 || local === 14) kit.openHat(t, 0.02, { decay: 0.13, freq: 7200, pan: 0.1 });
    } else if (full || introB) {
      const hm = introB ? 0.92 : 1.06;
      kit.hat(t, HAT_V[local] * hm, { decay: 0.04, freq: 6800, pan: local % 2 ? 0.12 : -0.08 });
      if (local === 2 || local === 6 || local === 10 || local === 14) {
        kit.openHat(t, introB ? 0.022 : 0.024, { decay: 0.14, freq: 7200, pan: 0.1 });
      }
    } else if (brk) {
      if (local % 2 === 0) kit.hat(t, local % 4 === 0 ? 0.017 : 0.015, { decay: 0.05, freq: 6400, pan: 0.08 });
      if (local === 14) kit.openHat(t, 0.018, { decay: 0.15, freq: 7000, pan: 0.1 });
    } else if (bld) {
      if (bar === 28) {
        if (local % 2 === 0) {
          kit.hat(t, local % 4 === 0 ? 0.02 : 0.017, { decay: 0.04, freq: 6800, pan: local % 4 === 0 ? -0.08 : 0.12 });
        }
      } else {
        kit.hat(t, HAT_V[local] * 1.02, { decay: 0.04, freq: 6800, pan: local % 2 ? 0.12 : -0.08 });
      }
      if (local === 2 || local === 6 || local === 10 || local === 14) {
        kit.openHat(t, 0.021, { decay: 0.13, freq: 7200, pan: 0.1 });
      }
    }

    if ((s2 || clx || fan || turn) && (local === 2 || local === 6 || local === 10 || local === 14)) {
      kit.ride(t, clx ? 0.02 : 0.018, { decay: 0.26, freq: 5600, pan: 0.2 });
    }

    // ---- drums --------------------------------------------------------------
    if (inA) {
      if (local === 0 || local === 4 || local === 8 || local === 12) kickHit(kit, t, local === 0 || local === 8 ? 0.19 : 0.17);
      if (local === 6 || local === 14) kit.rim(t, 0.03, { freq: 1800, decay: 0.03, pan: -0.18 });
      if (bar === 3 && local >= 12) kit.snare(t, 0.03 + (local - 12) * 0.005, { decay: 0.08 });
    } else if (introB) {
      if (local === 0 || local === 4 || local === 8 || local === 12) kickHit(kit, t, local === 0 || local === 8 ? 0.2 : 0.18);
      if (local === 10) kickHit(kit, t, 0.105, true);
      if (local === 4 || local === 12) kit.snare(t, 0.052, { decay: 0.12 });
      if (bar === 7) playFill(kit, t, local, stepDur, false);
    } else if (s1) {
      if (local === 0 || local === 4 || local === 8 || local === 12) kickHit(kit, t, local === 0 || local === 8 ? 0.2 : 0.185);
      if (local === 10) kickHit(kit, t, 0.11, true);
      if (local === 4 || local === 12) {
        kit.snare(t, 0.06, { decay: 0.12 });
        kit.clap(t, 0.042, { decay: 0.14 });
      }
      if (local === 7 || local === 15) kit.snare(t, 0.018, { decay: 0.06 });
      if (bar === 11 || bar === 15) playFill(kit, t, local, stepDur, bar === 15);
    } else if (s2) {
      if (local === 0 || local === 4 || local === 8 || local === 12) kickHit(kit, t, local === 0 || local === 8 ? 0.2 : 0.185);
      if (local === 10) kickHit(kit, t, 0.11, true);
      if (local === 4 || local === 12) {
        kit.snare(t, 0.06, { decay: 0.12 });
        kit.clap(t, 0.045, { decay: 0.15 });
      }
      if (local === 7 || local === 15) kit.snare(t, 0.018, { decay: 0.06 });
      if (bar === 23 && local >= 8 && local < 12) kit.snare(t, 0.028 + (local - 8) * 0.006, { decay: 0.07 });
      if (bar === 19 || bar === 23) playFill(kit, t, local, stepDur, bar === 23);
    } else if (brk) {
      if (local === 0) kickHit(kit, t, 0.2);
      if (local === 8) kickHit(kit, t, 0.15);
      if (local === 4 || local === 12) kit.rim(t, 0.034, { freq: 1700, decay: 0.035, pan: 0.15 });
      if (bar === 27) {
        if (local >= 8 && local < 12) kit.snare(t, 0.026 + (local - 8) * 0.006, { decay: 0.07 });
        if (local >= 12) playFill(kit, t, local, stepDur, false);
      }
    } else if (bld) {
      const prog = bar - 28;
      if (local === 0 || local === 4 || local === 8 || local === 12) {
        const w = local === 4 || local === 12 ? 0.94 : 1;
        kickHit(kit, t, (0.17 + prog * 0.01) * w);
      }
      if (prog === 0) {
        if (local % 2 === 0) {
          if (local === 4 || local === 12) kit.snare(t, 0.052, { decay: 0.11 });
          else kit.snare(t, 0.028, { decay: 0.08 });
        }
      } else if (prog === 1) {
        if (local === 4 || local === 12) kit.snare(t, 0.055, { decay: 0.11 });
        else kit.snare(t, 0.026 + prog * 0.005 + local * 0.0006, { decay: 0.07 });
      } else if (prog === 2) {
        if (local === 4 || local === 12) {
          kit.snare(t, 0.056, { decay: 0.11 });
          kit.clap(t, 0.04, { decay: 0.14 });
        } else {
          kit.snare(t, 0.03 + local * 0.001, { decay: 0.07 });
        }
      } else {
        if (local === 4 || local === 12) {
          kit.snare(t, 0.058, { decay: 0.1 });
          kit.clap(t, 0.042, { decay: 0.14 });
        }
        const g = 0.03 + local * 0.0016;
        kit.snare(t, g, { decay: 0.06 });
        kit.snare(t + stepDur * 0.5, g * 0.9, { decay: 0.055 });
      }
      if (bar === 31) playFill(kit, t, local, stepDur, true);
    } else if (clx) {
      if (local === 0 || local === 4 || local === 8 || local === 12) kickHit(kit, t, local === 0 || local === 8 ? 0.21 : 0.195);
      if (local === 10) kickHit(kit, t, 0.115, true);
      if (local === 14 && bar % 2 === 1) kickHit(kit, t, 0.095, true);
      if (local === 4 || local === 12) {
        kit.snare(t, 0.064, { decay: 0.12 });
        kit.clap(t, 0.05, { decay: 0.15 });
      }
      if (local === 7 || local === 15) kit.snare(t, 0.019, { decay: 0.06 });
      if (bar === 35 || bar === 39) playFill(kit, t, local, stepDur, true);
    } else if (fan) {
      if (local === 0 || local === 4 || local === 8 || local === 12) kickHit(kit, t, local === 0 || local === 8 ? 0.205 : 0.19);
      if (local === 10) kickHit(kit, t, 0.11, true);
      if (local === 4 || local === 12) {
        kit.snare(t, 0.062, { decay: 0.12 });
        kit.clap(t, 0.048, { decay: 0.15 });
      }
      if (local === 7 || local === 15) kit.snare(t, 0.019, { decay: 0.06 });
      if (bar === 43) playFill(kit, t, local, stepDur, true);
    } else if (turn) {
      if (local === 0 || local === 4 || local === 8 || local === 12) kickHit(kit, t, local === 0 || local === 8 ? 0.2 : 0.185);
      if (local === 10) kickHit(kit, t, 0.108, true);
      if (local === 4 || local === 12) {
        kit.snare(t, 0.06, { decay: 0.12 });
        kit.clap(t, 0.045, { decay: 0.14 });
      }
      if (local === 7 || local === 15) kit.snare(t, 0.018, { decay: 0.06 });
      if (bar === 47) {
        if (local >= 8 && local < 12) kit.snare(t, 0.027 + (local - 8) * 0.006, { decay: 0.07 });
        if (local >= 12) playFill(kit, t, local, stepDur, true);
      }
    }

    // ---- bass --------------------------------------------------------------
    if (inA) {
      const off = BASS_PULSE[local];
      if (off != null) {
        kit.bass(t, chord.root + off, {
          gain: local % 4 === 0 ? 0.14 : 0.12,
          dur: stepDur * 1.45,
          cutoff: 360,
          q: 0.8,
          attack: 0.012,
          sub: 0.22,
          bite: 0.18,
        });
      }
    } else if (brk) {
      const off = BASS_BREAK[local];
      if (off != null) {
        kit.bass(t, chord.root + off, {
          gain: 0.12,
          dur: stepDur * 1.6,
          cutoff: 330,
          q: 0.85,
          attack: 0.014,
          sub: 0.24,
          bite: 0.2,
        });
      }
    } else if (bld && (bar === 28 || bar === 29)) {
      const off = BASS_PULSE[local];
      if (off != null) {
        kit.bass(t, chord.root + off, {
          gain: 0.135,
          dur: stepDur * 1.35,
          cutoff: 380,
          q: 0.8,
          attack: 0.012,
          sub: 0.22,
          bite: 0.2,
        });
      }
    } else {
      const pat = bar % 2 === 0 ? BASS_DRIVE_A : BASS_DRIVE_B;
      const off = pat[local];
      if (off != null) {
        const isOct = off !== 0;
        const accent = local === 0 || local === 8;
        const g = isOct ? 0.118 : accent ? 0.155 : 0.144;
        const cut = clx ? 640 : s2 || turn ? 600 : 540;
        kit.bass(t, chord.root + off, {
          gain: g,
          dur: stepDur * 0.92,
          cutoff: cut,
          q: 0.85,
          attack: 0.01,
          sub: 0.2,
          bite: 0.27,
        });
      }
    }

    // ---- brass: fanfares, horn punches, swells -----------------------------
    if (introB || s1 || turn) {
      const variant = bar % 2 === 0 ? 0 : 1;
      const fillBar = bar === 7 || bar === 11 || bar === 15 || bar === 47;
      const scale = turn ? 1.05 : introB ? 0.94 : 1;
      playFanfare(kit, t, local, stepDur, chord, variant, scale, fillBar);
    }

    if (s2) {
      if (local === 0) stabChord(kit, t, chord.stab, 0.048, stepDur * 2.2, 0.24);
      if (local === 8 && bar !== 23) stabChord(kit, t, chord.stab, 0.043, stepDur * 1.8, 0.22);
      if (local === 14 && bar !== 23) {
        kit.brass(t, chord.top, {
          gain: 0.046, dur: stepDur * 1.3, release: 0.08, attack: 0.022,
          wave: 'sawtooth', cutoff: 850, cutoffPeak: 3100, q: 1.5, detune: 6, pan: 0.18,
        });
      }
    }

    if (brk) {
      if (local === 0) stabChord(kit, t, chord.stab, 0.05, stepDur * 7, 0.22, { attack: 0.18, cutoff: 600, cutoffPeak: 2100 });
    }

    if (bld) {
      if (bar === 28 || bar === 29) {
        if (local === 0) stabChord(kit, t, chord.stab, 0.05, stepDur * 7.5, 0.22, { attack: 0.16, cutoff: 620, cutoffPeak: 2400 });
      } else if (bar === 30) {
        if (local === 0 || local === 4 || local === 8 || local === 12) {
          stabChord(kit, t, chord.stab, 0.052, stepDur * 1.7, 0.24);
        }
      } else {
        if (local === 0 || local === 4 || local === 8 || local === 12) {
          stabChord(kit, t, chord.stab, 0.054, stepDur * 1.6, 0.25);
        }
        if (local === 2 || local === 6 || local === 10 || local === 14) {
          kit.brass(t, chord.top, {
            gain: 0.056, dur: stepDur * 1.2, release: 0.08, attack: 0.02,
            wave: 'sawtooth', cutoff: 900, cutoffPeak: 3300, q: 1.5, detune: 6, pan: 0.18,
          });
        }
      }
    }

    if (clx || fan) {
      if (local === 0) stabChord(kit, t, chord.stab, 0.05, stepDur * 1.7, 0.26);
      if (local === 8) stabChord(kit, t, chord.stab, 0.045, stepDur * 1.5, 0.24);
    }

    // ---- soaring lead hook (+ brass unison in climax / fanfare) ------------
    if (s2 || clx || fan) {
      const hookIdx = s2 ? bar - 16 : clx ? bar - 32 : bar - 40;
      const notes = HOOK[hookIdx];
      for (const [loc, midi, len] of notes) {
        if (loc !== local) continue;
        const g = (clx ? 0.068 : fan ? 0.066 : 0.062) * (len >= 4 ? 1.02 : 0.96);
        playLeadNote(kit, t, midi, len, stepDur, g, clx || fan ? 3500 : 3200, clx || fan);
      }
    }
  },
};
