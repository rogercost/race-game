// Moon theme: "Lunar Crater Run" — cosmic electro-funk / space-disco (128 BPM).
// D Dorian, 48-bar loop (~90 s). Deep sub plus syncopated slap bass, shimmering
// pluck arps, wide weightless pads, laser zaps, bell sparkles and a mysterious
// but catchy lead hook. Zero-gravity float meets a hard driving moon-buggy groove.

const CHORDS = [
  {
    root: 38, // D2
    pad: [50, 53, 57, 60, 64], // Dm9
    arp: [62, 65, 69, 72, 74, 76, 77, 81],
    color: 10, // b7 (C) for the bass passing tone
  },
  {
    root: 43, // G2
    pad: [47, 50, 53, 57, 64], // G13 (rootless)
    arp: [67, 69, 71, 74, 76, 77, 79, 83],
    color: 10, // b7 (F)
  },
  {
    root: 34, // Bb1
    pad: [46, 50, 53, 57, 64], // Bbmaj7(#11)
    arp: [70, 74, 76, 77, 81, 82, 86, 88],
    color: 11, // maj7 (A)
  },
  {
    root: 36, // C2
    pad: [48, 55, 60, 62, 64], // Cadd9
    arp: [64, 67, 72, 74, 76, 79, 84, 86],
    color: 10, // b7 (Bb)
  },
  {
    root: 45, // A2
    pad: [45, 52, 55, 62, 64], // A7sus4
    arp: [69, 74, 76, 79, 81, 83, 86, 88],
    color: 10, // b7 (G)
  },
];

// 8-bar progression: Dm9 | G13 | Bbmaj7#11 | Cadd9 | Dm9 | G13 | Bbmaj7#11 | A7sus4
const PROG = [0, 1, 2, 3, 0, 1, 2, 4];

// Slap bass patterns: [localStep, degree, gain, durSteps, slap(1=pop, 0=deep)]
const BASS_A = [
  [0, 'r', 0.155, 2.5, 0],
  [3, 'r', 0.095, 0.7, 1],
  [4, 'r', 0.125, 1.6, 0],
  [6, 'o', 0.105, 0.75, 1],
  [8, 'r', 0.15, 2.2, 0],
  [10, 'f', 0.105, 0.95, 1],
  [11, 'o', 0.095, 0.65, 1],
  [12, 'r', 0.13, 1.5, 0],
  [14, 'o', 0.098, 0.8, 1],
  [15, 'c', 0.092, 0.85, 1],
];

const BASS_B = [
  [0, 'r', 0.155, 2.3, 0],
  [2, 'o', 0.095, 0.7, 1],
  [4, 'r', 0.125, 1.5, 0],
  [6, 'f', 0.105, 0.9, 1],
  [7, 'o', 0.095, 0.65, 1],
  [8, 'r', 0.15, 2.0, 0],
  [10, 'o', 0.098, 0.75, 1],
  [11, 'r', 0.095, 0.7, 1],
  [12, 'r', 0.13, 1.4, 0],
  [14, 'c', 0.098, 0.8, 1],
  [15, 'o', 0.095, 0.85, 1],
];

// Arp patterns: index into chord.arp[8] or null for a rest
const ARP_A = [0, 2, 1, 3, 4, 2, 3, 5, 4, 6, 5, 7, 6, 4, 5, null];
const ARP_B = [4, null, 5, 3, 6, null, 4, 5, null, 7, 4, null, 6, 5, null, 3];
const ARP_C = [7, null, 5, null, null, 4, null, 6, null, null, 5, null, 4, null, 2, null];

// Lead hook over the 8-bar progression: [localStep, midi, durSteps]
const HOOK = [
  [[0, 69, 2.2], [3, 72, 1.8], [6, 74, 1.6], [8, 76, 3.0], [12, 77, 1.4], [14, 76, 1.7]], // Dm9
  [[0, 74, 2.6], [4, 71, 2.2], [7, 74, 1.7], [10, 77, 2.5], [14, 76, 1.7]], // G13
  [[0, 74, 3.2], [4, 77, 1.8], [6, 81, 4.0], [12, 77, 1.7], [14, 76, 1.8]], // Bbmaj7(#11)
  [[0, 76, 2.5], [3, 74, 1.8], [6, 72, 1.8], [8, 67, 2.8], [12, 72, 1.5], [14, 74, 1.8]], // Cadd9
  [[0, 74, 2.0], [2, 76, 1.7], [4, 77, 1.8], [6, 81, 3.2], [10, 79, 1.6], [12, 77, 1.8], [14, 76, 1.8]], // Dm9
  [[0, 74, 2.4], [3, 71, 1.8], [6, 74, 1.5], [8, 77, 2.6], [12, 81, 1.8], [14, 83, 1.8]], // G13
  [[0, 81, 3.0], [4, 77, 1.8], [6, 76, 2.8], [10, 74, 2.4], [13, 72, 1.0], [14, 74, 1.8]], // Bbmaj7(#11)
  [[0, 79, 2.8], [4, 76, 2.0], [6, 74, 1.8], [8, 76, 2.2], [11, 74, 1.4], [12, 69, 3.2]], // A7sus4
];

// Sparse whistled mystery line during the zero-gravity break (bars 24-27)
const BREAK_LINE = [
  [[2, 69, 2.5], [6, 72, 2.0], [10, 74, 3.0]],
  [[2, 71, 3.0], [8, 74, 2.5], [12, 77, 3.0]],
  [[0, 81, 5.0], [8, 77, 3.0], [12, 76, 3.0]],
  [[0, 76, 3.0], [4, 74, 2.5], [8, 72, 4.0]],
];

const CLIMAX_PICKUP = [76, 72, 79, 79, 76, 79, 76, 72];

const KICK = { pitch: 122, end: 43, decay: 0.31, pitchTime: 0.12 };

function bassMidi(chord, deg) {
  if (deg === 'r') return chord.root;
  if (deg === 'o') return chord.root + 12;
  if (deg === 'f') return chord.root + 7;
  return chord.root + chord.color;
}

function playBassEvent(kit, t, stepDur, chord, ev, scale) {
  const [, deg, gain, durSteps, slap] = ev;
  const midi = bassMidi(chord, deg);
  const dur = durSteps * stepDur;
  if (slap) {
    kit.bass(t, midi, {
      gain: gain * scale, dur, cutoff: 1250, q: 1.7, attack: 0.004,
      sub: 0.12, bite: 0.5, pan: -0.04,
    });
  } else {
    kit.bass(t, midi, {
      gain: gain * scale, dur, cutoff: 430, q: 1.1, attack: 0.009,
      sub: 0.34, bite: 0.27,
    });
  }
}

function playLead(kit, t, stepDur, ev, style) {
  const [, midi, durSteps] = ev;
  const dur = durSteps * stepDur * 0.9;
  if (style === 'a') {
    kit.lead(t, midi, {
      gain: 0.046, dur, cutoff: 2150, q: 2.0, detune: 7, wave: 'sawtooth',
      attack: 0.018, release: 0.16, vibrato: 9, vibratoRate: 5.1, pan: -0.06,
    });
  } else if (style === 'b') {
    kit.lead(t, midi, {
      gain: 0.051, dur, cutoff: 2750, q: 1.9, detune: 8, wave: 'sawtooth',
      attack: 0.014, release: 0.15, vibrato: 10, vibratoRate: 5.4, pan: -0.04,
    });
  } else {
    kit.lead(t, midi, {
      gain: 0.054, dur, cutoff: 3200, q: 1.8, detune: 9, wave: 'sawtooth',
      attack: 0.012, release: 0.14, vibrato: 10, vibratoRate: 5.6, pan: -0.03,
    });
    kit.lead(t, midi - 12, {
      gain: 0.022, dur, cutoff: 1300, q: 1.2, detune: 4, wave: 'triangle',
      attack: 0.02, release: 0.18, pan: 0.12,
    });
  }
}

function laserZap(kit, t, midi, pan, gain) {
  kit.pluck(t, midi, {
    gain, dur: 0.11, wave: 'sawtooth', cutoff: 5200, cutoffEnd: 1000,
    q: 6, detune: 12, pan,
  });
}

export default {
  id: 'moon',
  name: 'Lunar Crater Run',
  bpm: 128,
  stepsPerBar: 16,
  bars: 48,
  swing: 0.07,
  filterHz: 11000,
  volume: 1.0,

  schedule(kit, step, t, info) {
    const { local, bar, stepDur } = info;
    const cycle = bar % 8;
    const chord = CHORDS[PROG[cycle]];
    const barDur = stepDur * 16;
    const isLast = bar === 47;

    const introSoft = bar < 4;
    const introBuild = bar >= 4 && bar < 8;
    const grooveA = bar >= 8 && bar < 16;
    const hookA = bar >= 16 && bar < 24;
    const breakCalm = bar >= 24 && bar < 28;
    const breakBuild = bar >= 28 && bar < 32;
    const hookB = bar >= 32 && bar < 40;
    const climax = bar >= 40 && bar < 48;
    const grooveAll = grooveA || hookA || hookB || climax;
    const grooveHeavy = grooveAll || (breakBuild && bar >= 30);

    // ---- floating wide pad ------------------------------------------------
    if (local === 0) {
      const padDur = barDur * (isLast ? 0.92 : 1);
      if (breakCalm) {
        kit.pad(t, padDur, chord.pad, {
          gain: 0.07, cutoff: 3400, q: 0.4, attack: 0.5, release: 0.65,
          detune: 7, shimmer: 0.58, pan: -0.08,
        });
        kit.pad(t, padDur, [chord.arp[4], chord.arp[6]], {
          gain: 0.026, cutoff: 4200, q: 0.3, attack: 0.9, release: 0.8,
          detune: 9, shimmer: 0.65, pan: 0.24,
        });
      } else {
        const soft = introSoft || introBuild;
        kit.pad(t, padDur, chord.pad, {
          gain: soft ? 0.062 : 0.054,
          cutoff: soft ? 3150 : 2450,
          q: 0.45,
          attack: soft ? 0.55 : 0.26,
          release: isLast ? 0.22 : soft ? 0.55 : 0.38,
          detune: 7,
          shimmer: 0.55,
        });
      }
    }

    // ---- shimmering pluck arpeggio ----------------------------------------
    if (introSoft) {
      if (local === 2 || local === 6 || local === 10 || local === 14) {
        const idx = local === 2 ? 1 : local === 6 ? 3 : local === 10 ? 4 : 6;
        kit.pluck(t, chord.arp[idx], {
          gain: 0.028, dur: 0.34, wave: 'triangle', cutoff: 2500, cutoffEnd: 1200,
          q: 1.6, detune: 5, pan: local === 6 || local === 14 ? 0.28 : -0.28,
        });
      }
    } else {
      let pat;
      let gain;
      let cutoff;
      let cutoffEnd;
      let dur;
      let wave;
      let q;
      if (breakCalm) {
        pat = ARP_C; gain = 0.031; cutoff = 2700; cutoffEnd = 1300; dur = 0.34; wave = 'triangle'; q = 1.6;
      } else if (breakBuild && bar < 30) {
        pat = ARP_A; gain = 0.03; cutoff = 2300; cutoffEnd = 950; dur = 0.2; wave = 'sawtooth'; q = 2.1;
      } else if (introBuild) {
        pat = ARP_A; gain = 0.03; cutoff = 2700; cutoffEnd = 950; dur = 0.18; wave = 'sawtooth'; q = 2.2;
      } else {
        pat = cycle % 2 === 0 ? ARP_A : ARP_B;
        gain = climax ? 0.038 : 0.034;
        cutoff = climax ? 3500 : 3150;
        cutoffEnd = 950;
        dur = 0.16;
        wave = 'sawtooth';
        q = 2.3;
      }
      const idx = pat[local];
      if (idx != null) {
        const accent = local % 4 === 0;
        const note = chord.arp[idx];
        kit.pluck(t, note, {
          gain: gain * (accent ? 1.15 : 0.85),
          dur, wave, cutoff, cutoffEnd, q, detune: 6,
          pan: idx % 2 ? 0.32 : -0.32,
        });
        if (climax && accent) {
          kit.pluck(t, note + 12, {
            gain: 0.024, dur: 0.22, wave: 'triangle', cutoff: 4300, cutoffEnd: 1800,
            q: 1.8, detune: 4, pan: idx % 2 ? -0.38 : 0.38,
          });
        }
      }
    }

    // ---- deep sub + syncopated slap bass ----------------------------------
    if (introSoft) {
      if (local === 0) {
        kit.bass(t, chord.root, {
          gain: 0.155, dur: 5.5 * stepDur, cutoff: 340, q: 1.0, attack: 0.02,
          sub: 0.36, bite: 0.12,
        });
      } else if (local === 8) {
        kit.bass(t, chord.root, {
          gain: 0.125, dur: 3.8 * stepDur, cutoff: 340, q: 1.0, attack: 0.02,
          sub: 0.36, bite: 0.12,
        });
      } else if (bar >= 2 && (local === 4 || local === 12)) {
        kit.bass(t, chord.root, {
          gain: 0.11, dur: 2.2 * stepDur, cutoff: 420, q: 1.1, attack: 0.012,
          sub: 0.32, bite: 0.2,
        });
      } else if (bar >= 2 && local === 14) {
        kit.bass(t, chord.root + 12, {
          gain: 0.085, dur: 0.8 * stepDur, cutoff: 1100, q: 1.6, attack: 0.005,
          sub: 0.14, bite: 0.42,
        });
      }
    } else if (breakCalm) {
      if (local === 0) {
        kit.bass(t, chord.root, {
          gain: 0.16, dur: 6.2 * stepDur, cutoff: 300, q: 1.0, attack: 0.025,
          sub: 0.4, bite: 0.1,
        });
      } else if (local === 8) {
        kit.bass(t, chord.root + 7, {
          gain: 0.12, dur: 3.6 * stepDur, cutoff: 320, q: 1.0, attack: 0.02,
          sub: 0.36, bite: 0.12,
        });
      } else if (local === 14) {
        kit.bass(t, chord.root + 12, {
          gain: 0.075, dur: 0.7 * stepDur, cutoff: 1000, q: 1.5, attack: 0.006,
          sub: 0.16, bite: 0.38,
        });
      }
    } else {
      const pattern = cycle % 2 === 0 ? BASS_A : BASS_B;
      const scale = introBuild ? 0.92 : breakBuild && bar < 30 ? 0.9 : 1;
      for (const ev of pattern) {
        if (ev[0] === local) playBassEvent(kit, t, stepDur, chord, ev, scale);
      }
    }

    // ---- lead hook / break whistle ----------------------------------------
    if (hookA || hookB || climax) {
      for (const ev of HOOK[cycle]) {
        if (ev[0] === local) playLead(kit, t, stepDur, ev, hookA ? 'a' : hookB ? 'b' : 'c');
      }
      if ((hookB || climax) && local === 0) {
        const first = HOOK[cycle][0];
        kit.bell(t, first[1] + 12, {
          gain: climax ? 0.032 : 0.03, dur: 1.2, attack: 0.004, pan: 0.38,
        });
      }
      if (climax && local === 15) {
        kit.lead(t, CLIMAX_PICKUP[cycle], {
          gain: 0.04, dur: 0.75 * stepDur, cutoff: 2600, q: 1.8, detune: 6,
          wave: 'sawtooth', attack: 0.008, release: 0.1, pan: 0.18,
        });
      }
    }
    if (breakCalm) {
      for (const ev of BREAK_LINE[cycle]) {
        if (ev[0] === local) {
          kit.whistle(t, ev[1], {
            gain: 0.04, dur: ev[2] * stepDur * 0.9, cutoff: 2500, release: 0.24,
            attack: 0.05, vibrato: 8, vibratoRate: 4.8, pan: 0.16,
          });
        }
      }
    }

    // ---- keys / brass stabs ----------------------------------------------
    const stab = chord.pad.slice(-3).map((n) => n + 12);
    if (((introBuild && bar >= 6) || grooveAll) && (local === 6 || local === 11)) {
      kit.chord(t, stab, {
        voice: 'keys', gain: 0.046, dur: local === 6 ? 0.48 : 0.32, attack: 0.01,
        cutoff: 2550, octave: 0.14, pan: local === 6 ? -0.2 : 0.2,
      });
    }
    if ((hookB || climax) && local === 3) {
      kit.chord(t, stab, {
        voice: 'brass', gain: 0.038, dur: 0.1, release: 0.09, attack: 0.014,
        cutoff: 1100, cutoffPeak: 3200, q: 1.4, detune: 6, pan: -0.25,
      });
    }
    if (climax && local === 14) {
      kit.chord(t, stab, {
        voice: 'brass', gain: 0.036, dur: 0.08, release: 0.08, attack: 0.012,
        cutoff: 1200, cutoffPeak: 3400, q: 1.4, detune: 6, pan: 0.25,
      });
    }
    if (breakCalm && local === 4) {
      kit.keys(t, chord.arp[5], {
        gain: 0.036, dur: 1.0, attack: 0.02, cutoff: 3000, octave: 0.18, pan: -0.24,
      });
      kit.keys(t, chord.arp[7], {
        gain: 0.032, dur: 1.1, attack: 0.02, cutoff: 3200, octave: 0.18, pan: 0.24,
      });
    }

    // ---- bell sparkles / twinkles / laser zaps ----------------------------
    if (introSoft || introBuild) {
      if (local === 0) kit.bell(t, chord.arp[7], { gain: 0.034, dur: 1.6, attack: 0.004, pan: -0.22 });
      if (local === 6) kit.bell(t, chord.arp[5], { gain: 0.031, dur: 1.3, attack: 0.004, pan: 0.26 });
      if (local === 11) kit.bell(t, chord.arp[6], { gain: 0.03, dur: 1.2, attack: 0.004, pan: -0.16 });
      if (bar === 3 && local === 12) {
        kit.sparkle(t, [chord.arp[4] + 12, chord.arp[6] + 12, chord.arp[7] + 12], {
          gain: 0.026, spacing: 0.08, decay: 1.5, pan: 0.22,
        });
      }
    }
    if (breakCalm) {
      if (local === 2) kit.bell(t, chord.arp[7], { gain: 0.034, dur: 1.7, attack: 0.005, pan: 0.34 });
      if (local === 10) kit.bell(t, chord.arp[5], { gain: 0.03, dur: 1.5, attack: 0.005, pan: -0.34 });
      if (bar === 25 && local === 7) laserZap(kit, t, chord.arp[7] + 12, 0.36, 0.028);
      if (bar === 26 && local === 8) {
        kit.sparkle(t, [chord.arp[4] + 12, chord.arp[5] + 12, chord.arp[7] + 12], {
          gain: 0.028, spacing: 0.09, decay: 2.0, pan: 0.2,
        });
      }
      if (bar === 27 && local === 11) laserZap(kit, t, chord.arp[5] + 12, -0.36, 0.026);
      if (bar === 27 && local === 12) {
        kit.sparkle(t, [chord.arp[4] + 12, chord.arp[5] + 12, chord.arp[6] + 12, chord.arp[7] + 12], {
          gain: 0.028, spacing: 0.07, decay: 1.3, pan: -0.2,
        });
      }
    }
    if (local === 0) {
      if (bar === 0) kit.sparkle(t, [74, 77, 81, 84, 86], { gain: 0.028, spacing: 0.09, decay: 2.0, pan: 0.22 });
      if (bar === 8) kit.sparkle(t, [81, 84, 86, 88, 93], { gain: 0.026, spacing: 0.08, decay: 1.7, pan: -0.22 });
      if (bar === 16) kit.sparkle(t, [86, 88, 93, 96], { gain: 0.026, spacing: 0.08, decay: 1.6, pan: 0.24 });
      if (bar === 24) kit.sparkle(t, [96, 93, 88, 86, 81], { gain: 0.03, spacing: 0.11, decay: 2.4, pan: -0.26 });
      if (bar === 32) kit.sparkle(t, [86, 88, 93, 96, 98], { gain: 0.027, spacing: 0.075, decay: 1.6, pan: 0.25 });
      if (bar === 40) kit.sparkle(t, [88, 93, 96, 98, 100], { gain: 0.028, spacing: 0.07, decay: 1.7, pan: -0.25 });
    }
    if (grooveAll && cycle === 3) {
      if (local === 13) laserZap(kit, t, chord.arp[7] + 12, 0.38, 0.03);
      if (local === 14) laserZap(kit, t, chord.arp[5] + 12, -0.38, 0.028);
    }
    if (climax && cycle === 1 && local === 7) laserZap(kit, t, chord.arp[6] + 12, 0.34, 0.028);
    if (breakBuild && bar === 30) {
      if (local === 13) laserZap(kit, t, chord.arp[7] + 12, 0.34, 0.03);
      if (local === 14) laserZap(kit, t, chord.arp[5] + 12, -0.34, 0.028);
    }

    // ---- drums ------------------------------------------------------------
    // kick
    if (introSoft) {
      if (local === 0) kit.kick(t, bar < 2 ? 0.12 : 0.14, KICK);
      if (local === 8) kit.kick(t, 0.115, KICK);
      if (bar >= 2 && (local === 4 || local === 12)) kit.kick(t, local === 4 ? 0.12 : 0.13, KICK);
    } else if (breakCalm) {
      if (local === 0 && (bar === 24 || bar === 26)) {
        kit.tom(t, bar === 24 ? 74 : 58, bar === 24 ? 0.075 : 0.06, {
          end: 38, decay: 0.55, pitchTime: 0.26, pan: bar === 24 ? -0.1 : 0.1,
        });
      }
    } else {
      if (local === 0) kit.kick(t, grooveHeavy ? 0.2 : 0.18, KICK);
      if (local === 4) kit.kick(t, grooveHeavy ? 0.17 : 0.155, KICK);
      if (local === 8) kit.kick(t, grooveHeavy ? 0.195 : 0.175, KICK);
      if (local === 12) kit.kick(t, grooveHeavy ? 0.175 : 0.16, KICK);
      if (local === 14 && cycle % 2 === 1 && cycle !== 7) kit.kick(t, 0.1, KICK);
      if (local === 10 && (cycle === 2 || cycle === 6)) kit.kick(t, 0.095, KICK);
    }

    // clap, snare, rim
    if (breakCalm) {
      if (local === 12) kit.clap(t, 0.036, { freq: 1100, decay: 0.17, pan: 0.14 });
      if (local === 4) kit.rim(t, 0.032, { freq: 1750, decay: 0.035, pan: -0.2 });
      if (local === 10) kit.rim(t, 0.024, { freq: 1950, decay: 0.03, pan: 0.24 });
    } else {
      const hasClap = grooveAll || (introBuild && bar >= 6) || breakBuild;
      if (hasClap && (local === 4 || local === 12)) {
        const soft = breakBuild && bar < 30;
        kit.clap(t, soft ? 0.036 : 0.043, { freq: 1250, decay: 0.15, pan: -0.08 });
        if (!soft) kit.snare(t, 0.039, { freq: 1850, decay: 0.105, body: 190, pan: 0.08 });
      }
      if (hasClap && cycle % 2 === 1 && cycle !== 7 && local === 15) {
        kit.snare(t, 0.022, { freq: 2050, decay: 0.07, body: 200, pan: 0.14 });
      }
      if (bar === 31 && local >= 8) {
        const roll = { 8: 0.02, 10: 0.025, 12: 0.032, 13: 0.038, 14: 0.046, 15: 0.054 }[local];
        if (roll) kit.snare(t, roll, { freq: 1950, decay: 0.085, body: 205, pan: 0.05 });
      }
      if (grooveAll && ((cycle % 2 === 1 && local === 7) || (cycle === 2 && local === 9))) {
        kit.rim(t, 0.03, { freq: 1800, decay: 0.03, pan: 0.26 });
      }
    }

    // hats, shaker, ride
    if (introSoft) {
      if (local % 2 === 0) kit.shaker(t, 0.014, { decay: 0.06, freq: 5600, attack: 0.014, pan: -0.22 });
      if (bar >= 2 && (local === 2 || local === 6 || local === 10 || local === 14)) {
        kit.openHat(t, 0.013, { decay: 0.12, pan: 0.2 });
      }
      if (bar >= 3 && local % 2 === 1) kit.shaker(t, 0.009, { decay: 0.04, freq: 6200, attack: 0.008, pan: 0.18 });
    } else if (breakCalm) {
      if (local % 2 === 0) {
        kit.shaker(t, 0.012, { decay: 0.07, freq: 5000, attack: 0.02, pan: -0.24 });
        kit.ride(t, local % 4 === 0 ? 0.017 : 0.012, {
          decay: 0.34, freq: 5900, pan: local % 4 === 0 ? -0.26 : 0.26,
        });
      }
      if (local === 2 || local === 6 || local === 10 || local === 14) {
        kit.openHat(t, 0.011, { decay: 0.12, pan: 0.2 });
      }
    } else {
      const light = introBuild || (breakBuild && bar < 30);
      const offbeat = local === 2 || local === 6 || local === 10 || local === 14;
      if (offbeat) {
        kit.openHat(t, light ? 0.014 : 0.017, { decay: 0.13, freq: 6800, pan: 0.22 });
      } else {
        const accent = local % 4 === 0;
        kit.hat(t, (accent ? 0.022 : 0.013) * (light ? 0.9 : 1), {
          decay: accent ? 0.05 : 0.032, freq: 7200, pan: local % 2 ? 0.16 : -0.16,
        });
        if (!light && local % 2 === 1) {
          kit.shaker(t, 0.0115, { decay: 0.05, freq: 5800, attack: 0.01, pan: -0.22 });
        }
      }
    }

    // crashes, low impacts, risers
    if (local === 0) {
      if (bar === 0) kit.crash(t, 0.028, { decay: 1.8, freq: 4500, pan: -0.15 });
      if (bar === 8) kit.crash(t, 0.04, { decay: 1.5, pan: -0.1 });
      if (bar === 16) kit.crash(t, 0.041, { decay: 1.5, pan: 0.1 });
      if (bar === 24) kit.crash(t, 0.026, { decay: 2.1, freq: 5000, pan: 0.2 });
      if (bar === 28) kit.crash(t, 0.022, { decay: 1.2, freq: 4800, pan: -0.2 });
      if (bar === 32) kit.crash(t, 0.043, { decay: 1.5, pan: -0.12 });
      if (bar === 40) kit.crash(t, 0.044, { decay: 1.6, pan: 0.12 });
      if (bar === 44) kit.crash(t, 0.032, { decay: 1.3, freq: 5200, pan: 0.18 });

      const impact = [0, 8, 16, 32, 40].includes(bar) ? 0.076 : [24, 44].includes(bar) ? 0.06 : 0;
      if (impact) {
        kit.tom(t, 74, impact, { end: 40, decay: 0.52, pitchTime: 0.24 });
        kit.noise(t, {
          type: 'lowpass', freq: 300, freqEnd: 70, q: 0.6,
          gain: impact * 0.55, attack: 0.006, decay: 0.6,
        });
      }
    }
    if (local === 8 && (bar === 7 || bar === 15 || bar === 23 || bar === 39)) {
      kit.riser(t, 8 * stepDur * 0.98, {
        gain: 0.032, freq: 480, freqEnd: 5600, q: 1.1, pan: bar % 2 ? 0.1 : -0.1,
      });
    }
    if (bar === 27 && local === 8) {
      kit.riser(t, 8 * stepDur * 0.98, { gain: 0.022, freq: 400, freqEnd: 3600, q: 1.1, pan: 0.12 });
    }
    if (bar === 30 && local === 0) {
      kit.riser(t, 32 * stepDur * 0.985, { gain: 0.038, freq: 260, freqEnd: 6500, q: 1.1, pan: -0.08 });
    }
    if (bar === 47 && local === 0) {
      kit.riser(t, 16 * stepDur * 0.98, { gain: 0.036, freq: 420, freqEnd: 6200, q: 1.1, pan: 0.1 });
    }

    // tom fills at section ends
    if (bar === 7) {
      if (local === 14) kit.tom(t, 131, 0.055, { decay: 0.18, pitchTime: 0.1, pan: -0.18 });
      if (local === 15) kit.tom(t, 104, 0.062, { decay: 0.2, pitchTime: 0.12, pan: 0.18 });
    }
    if (bar === 15 || bar === 23 || bar === 39) {
      const fill = bar === 39
        ? [[11, 147, 0.055, -0.22], [12, 165, 0.062, 0.22], [13, 131, 0.066, -0.14], [14, 104, 0.07, 0.14], [15, 82, 0.075, -0.08]]
        : [[12, 165, 0.062, -0.2], [13, 139, 0.064, 0.12], [14, 110, 0.068, -0.1], [15, 87, 0.073, 0.16]];
      for (const [l, f, g, p] of fill) {
        if (l === local) kit.tom(t, f, g, { decay: 0.2, pitchTime: 0.11, pan: p });
      }
    }
    if (bar === 31) {
      if (local === 12) kit.tom(t, 160, 0.062, { decay: 0.18, pitchTime: 0.1, pan: -0.2 });
      if (local === 13) kit.tom(t, 131, 0.066, { decay: 0.19, pitchTime: 0.1, pan: 0.1 });
      if (local === 14) kit.tom(t, 110, 0.07, { decay: 0.2, pitchTime: 0.11, pan: -0.12 });
      if (local === 15) kit.tom(t, 82, 0.076, { decay: 0.22, pitchTime: 0.12, pan: 0.16 });
    }
    if (bar === 47) {
      const fill = [
        [8, 196, 0.055, 0.24], [10, 165, 0.06, -0.22], [11, 147, 0.062, 0.12],
        [12, 131, 0.066, -0.16], [13, 110, 0.07, 0.16], [14, 98, 0.074, -0.1], [15, 82, 0.078, 0.12],
      ];
      for (const [l, f, g, p] of fill) {
        if (l === local) kit.tom(t, f, g, { decay: 0.22, pitchTime: 0.12, pan: p });
      }
    }
  },
};
