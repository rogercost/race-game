// Safari — "Savanna Sprint" (118 BPM, D major, 16th-note grid)
// Sunny afrobeat / highlife grand prix: bright interlocking marimba-style
// plucks and keys, buoyant syncopated bass, 16th-note shakers & hats, rim
// clicks, answering congas/toms, handclaps, low kick pulse and a singable
// whistle hook with synth-lead and brass answers.
//
// Form (32 bars = 4 passes of the 8-bar progression
//   D6/9 | D6/9 | Bm7 | G6/9 | D/F# | A6/9 | G6/9 | A6/9):
//   bars  0- 3  intro groove: rhythm section + marimba interlock, no lead
//   bars  4- 7  hook pickup (hook bars 4-7 on whistle), claps, light congas
//   bars  8-15  full chorus: 8-bar whistle hook, keys stabs, congas, fills
//   bars 16-19  breakdown: shaker + rim + marimba A + bell answers
//   bars 20-23  rebuild: synth lead takes hook bars 4-7, build into climax
//   bars 24-31  climax: whistle + lead double, brass stabs, full percussion

const D69 = {
  root: 38, alt: 45, pop: 47, octave: 50, // D2, A2 (5th), B2 (6th), D3
  pad: [62, 66, 69, 71, 76], // D F# A B E
  stab: [78, 81],
  brass: [74, 78],
  marA: [66, 69, 74, 69, 74, 78],
  marB: [78, 81, 83, 81],
  bell: [78, 81, 86],
};

const Bm7 = {
  root: 35, alt: 42, pop: 45, octave: 47, // B1, F#2, A2 (7th), B2
  pad: [59, 62, 66, 69], // B D F# A
  stab: [74, 78],
  brass: [71, 74],
  marA: [66, 69, 71, 69, 74, 78],
  marB: [81, 78, 83, 81],
  bell: [78, 83, 86],
};

const G69 = {
  root: 43, alt: 50, pop: 52, octave: 55, // G2, D3 (5th), E3 (6th), G3
  pad: [55, 59, 62, 64, 69], // G B D E A
  stab: [71, 74],
  brass: [67, 71],
  marA: [67, 71, 74, 71, 76, 74],
  marB: [79, 81, 83, 79],
  bell: [79, 83, 86],
};

const DF = {
  root: 42, alt: 50, pop: 45, octave: 54, // F#2, D3 (chord b3), A2, F#3
  pad: [54, 57, 62, 66, 69], // F# A D F# A (D/F#)
  stab: [69, 74],
  brass: [66, 69],
  marA: [66, 69, 74, 69, 74, 81],
  marB: [78, 81, 83, 78],
  bell: [78, 81, 86],
};

const A69 = {
  root: 45, alt: 52, pop: 54, octave: 57, // A2, E3 (5th), F#3 (6th), A3
  pad: [57, 61, 64, 66, 71], // A C# E F# B
  stab: [73, 76],
  brass: [69, 73],
  marA: [64, 69, 73, 69, 76, 73],
  marB: [81, 83, 85, 81],
  bell: [76, 81, 85],
};

const CHORDS = [D69, D69, Bm7, G69, DF, A69, G69, A69];

// 8-bar whistle hook: [localStep, midi, gateSteps] — D major pentatonic colour.
const HOOK = [
  // bar 0 (D)    A B A  F# E D
  [[0, 81, 3], [3, 83, 2], [6, 81, 1.5], [8, 78, 2.5], [11, 76, 1], [12, 74, 3]],
  // bar 1 (D)    E F# A  B D  B A
  [[0, 76, 2], [2, 78, 1], [3, 81, 2.5], [6, 83, 2], [8, 86, 3.2], [12, 83, 1.5], [14, 81, 1.8]],
  // bar 2 (Bm7)  B A F#  E F# A  F#
  [[0, 83, 3], [3, 81, 2], [6, 78, 2], [8, 76, 2], [10, 78, 1], [11, 81, 2.5], [14, 78, 1.8]],
  // bar 3 (G)    E D E  G A  G E D
  [[0, 76, 2], [2, 74, 1], [3, 76, 2], [6, 79, 2], [8, 81, 3], [11, 79, 1], [12, 76, 2.5], [14, 74, 1.8]],
  // bar 4 (D/F#) F# A B A  F# A D—
  [[0, 78, 2.5], [3, 81, 1], [4, 83, 2], [6, 81, 2], [8, 78, 2.5], [11, 81, 1], [12, 86, 3.4]],
  // bar 5 (A)    B A F#  E F# A B
  [[0, 83, 2.5], [3, 81, 1.5], [5, 78, 1.8], [8, 76, 2], [10, 78, 1], [11, 81, 2], [14, 83, 1.8]],
  // bar 6 (G)    G A B— A G E D
  [[0, 79, 2], [2, 81, 1], [3, 83, 2.5], [6, 81, 2], [8, 79, 2], [11, 76, 1], [12, 74, 3]],
  // bar 7 (A)    E F# A B— A F# E F#
  [[0, 76, 2], [2, 78, 1], [3, 81, 2.5], [6, 83, 2], [8, 81, 1.5], [10, 78, 1.5], [12, 76, 2], [14, 78, 1.8]],
];

// Interlocking marimba grids (tresillo 3+3+2 low part, off-gap high answers).
const MAR_A_STEPS = [0, 3, 6, 8, 11, 14];
const MAR_B_STEPS = [2, 5, 10, 13];

const KICK_OPTS = { pitch: 122, end: 46, decay: 0.27, pitchTime: 0.12 };

function bassHit(kit, t, midi, gain, dur) {
  kit.bass(t, midi, { gain, dur, cutoff: 380, q: 0.8, sub: 0.22, bite: 0.1, attack: 0.015 });
}

// "Congas" and low tom answers, spread across the stereo field.
function congaHigh(kit, t, gain) {
  kit.tom(t, 255, gain, { end: 185, decay: 0.12, pitchTime: 0.06, pan: -0.36 });
}
function congaMid(kit, t, gain) {
  kit.tom(t, 198, gain, { end: 138, decay: 0.16, pitchTime: 0.08, pan: 0.3 });
}
function tomLow(kit, t, gain) {
  kit.tom(t, 118, gain, { end: 62, decay: 0.26, pitchTime: 0.16, pan: 0.05 });
}

export default {
  id: 'safari',
  name: 'Savanna Sprint',
  bpm: 118,
  stepsPerBar: 16,
  bars: 32,
  swing: 0.055,
  filterHz: 9200,
  volume: 1.05,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur, stepsPerBar } = info;
    const barDur = stepDur * stepsPerBar;
    const chord = CHORDS[bar % 8];
    const section = bar < 4 ? 'intro' : bar < 8 ? 'a2' : bar < 16 ? 'b' : bar < 20 ? 'c1' : bar < 24 ? 'c2' : 'd';
    const dyn = section === 'intro' ? 0.9 : section === 'a2' ? 0.96 : section === 'c1' ? 0.86 : section === 'c2' ? 0.94 : section === 'd' ? 1.04 : 1;

    // ---- warm pad bed, one sustained chord per bar ----
    if (local === 0) {
      const padGain = section === 'intro' ? 0.036
        : section === 'a2' ? 0.042
        : section === 'b' ? 0.05
        : section === 'c1' ? 0.052
        : section === 'c2' ? 0.048
        : 0.052;
      kit.pad(t, barDur, chord.pad, {
        gain: padGain, attack: 0.18, release: 0.34, cutoff: 1150, q: 0.5, detune: 5, pan: 0,
      });
    }

    // ---- low kick pulse (locked to the bass) ----
    if (section === 'c1') {
      if (local === 0) kit.kick(t, 0.14, KICK_OPTS);
      else if (local === 6) kit.kick(t, 0.08, KICK_OPTS);
      else if (local === 8) kit.kick(t, 0.12, KICK_OPTS);
    } else {
      if (local === 0) kit.kick(t, 0.2, KICK_OPTS);
      else if (local === 6) kit.kick(t, 0.135 * dyn, KICK_OPTS);
      else if (local === 8) kit.kick(t, 0.18, KICK_OPTS);
      else if (local === 14 && bar % 2 === 1) kit.kick(t, 0.1, KICK_OPTS);
      else if (local === 11 && section === 'd') kit.kick(t, 0.105, KICK_OPTS);
    }

    // ---- buoyant syncopated bass ----
    if (section === 'c1') {
      if (local === 0) bassHit(kit, t, chord.root, 0.13, 0.3);
      else if (local === 6) bassHit(kit, t, chord.alt, 0.1, 0.16);
      else if (local === 8) bassHit(kit, t, chord.root, 0.12, 0.26);
      else if (local === 12) bassHit(kit, t, chord.pop, 0.095, 0.16);
    } else {
      if (local === 0) bassHit(kit, t, chord.root, 0.155 * dyn, 0.26);
      else if (local === 3) bassHit(kit, t, chord.root, 0.11 * dyn, 0.11);
      else if (local === 6) bassHit(kit, t, chord.alt, 0.125 * dyn, 0.17);
      else if (local === 8) bassHit(kit, t, chord.root, 0.145 * dyn, 0.23);
      else if (local === 10) bassHit(kit, t, chord.pop, 0.1 * dyn, 0.1);
      else if (local === 12) bassHit(kit, t, chord.alt, 0.12 * dyn, 0.15);
      else if (local === 14) {
        if (bar % 2 === 1) bassHit(kit, t, chord.octave, 0.092 * dyn, 0.1);
        else bassHit(kit, t, chord.root, 0.105 * dyn, 0.11);
      }
    }

    // ---- shaker carrying 16ths (all sections) ----
    const shakerBase = local % 4 === 0 ? 0.014 : local % 2 === 0 ? 0.019 : 0.009;
    const shakerGain = section === 'c1' ? shakerBase * 1.25 : section === 'intro' ? shakerBase * 0.9 : shakerBase;
    kit.shaker(t, shakerGain, { decay: 0.045, freq: 5400, attack: 0.012, pan: -0.28 });

    // ---- hats carrying 16ths, open hats on the offbeat pushes ----
    if (section === 'intro') {
      kit.hat(t, local % 2 === 0 ? 0.01 : 0.007, { decay: 0.03, freq: 6800, pan: 0.24 });
    } else if (section === 'a2') {
      if (local === 14) kit.openHat(t, 0.016, { decay: 0.12, freq: 6400, pan: 0.24 });
      else kit.hat(t, local % 2 === 0 ? 0.012 : 0.009, { decay: 0.03, freq: 6800, pan: 0.24 });
    } else if (section === 'b' || section === 'c2' || section === 'd') {
      const boost = section === 'd' ? 1.1 : 1;
      if (local === 6 || local === 14) {
        kit.openHat(t, section === 'd' ? 0.019 : 0.017, { decay: 0.13, freq: 6400, pan: 0.24 });
      } else {
        kit.hat(t, (local % 2 === 0 ? 0.014 : 0.01) * boost, { decay: 0.03, freq: 6800, pan: 0.24 });
      }
    }

    // ---- rim click interlock (offbeat 8ths + 16th answers) ----
    const rimScale = section === 'c1' ? 1.15 : section === 'intro' ? 0.82 : 1;
    if (local === 2) kit.rim(t, 0.032 * rimScale, { freq: 1750, decay: 0.028, pan: 0.32 });
    else if (local === 7) kit.rim(t, 0.022 * rimScale, { freq: 1650, decay: 0.024, pan: 0.32 });
    else if (local === 10) kit.rim(t, 0.034 * rimScale, { freq: 1750, decay: 0.028, pan: 0.32 });
    else if (local === 15) kit.rim(t, 0.024 * rimScale, { freq: 1650, decay: 0.024, pan: 0.32 });

    // ---- handclaps on 2 and 4 ----
    if ((section === 'a2' || section === 'b' || section === 'c2' || section === 'd') && (local === 4 || local === 12)) {
      const clapGain = section === 'd' ? 0.056 : section === 'b' ? 0.05 : 0.046;
      kit.clap(t, clapGain, { decay: 0.16, freq: 1200, pan: 0.05 });
    }

    // ---- answering congas / toms ----
    const isFill = bar === 7 || bar === 15 || bar === 23 || bar === 31;
    const tomDyn = section === 'd' ? 1.06 : section === 'c2' ? 0.94 : 1;
    if (section === 'intro') {
      if (bar === 3 && local === 14) congaMid(kit, t, 0.048);
      else if (bar === 3 && local === 15) tomLow(kit, t, 0.058);
    } else if (section === 'a2' && !isFill) {
      if (bar % 2 === 0) {
        if (local === 5) congaHigh(kit, t, 0.048);
        else if (local === 13) congaMid(kit, t, 0.055);
      } else {
        if (local === 3) congaHigh(kit, t, 0.042);
        else if (local === 11) congaMid(kit, t, 0.056);
        else if (local === 13) congaHigh(kit, t, 0.048);
      }
    } else if ((section === 'b' || section === 'd') && !isFill) {
      if (bar % 2 === 0) {
        if (local === 3) congaHigh(kit, t, 0.046 * tomDyn);
        else if (local === 5) congaMid(kit, t, 0.054 * tomDyn);
        else if (local === 11) congaHigh(kit, t, 0.044 * tomDyn);
        else if (local === 13) congaMid(kit, t, 0.058 * tomDyn);
      } else {
        if (local === 3) congaHigh(kit, t, 0.044 * tomDyn);
        else if (local === 5) tomLow(kit, t, 0.062 * tomDyn);
        else if (local === 11) congaMid(kit, t, 0.054 * tomDyn);
        else if (local === 13) congaHigh(kit, t, 0.05 * tomDyn);
      }
      if (bar === 11 || bar === 27) {
        if (local === 14) congaMid(kit, t, 0.05);
        else if (local === 15) tomLow(kit, t, 0.062);
      }
    } else if (section === 'c2' && !isFill) {
      if (bar % 2 === 0) {
        if (local === 5) congaHigh(kit, t, 0.046);
        else if (local === 13) congaMid(kit, t, 0.052);
      } else {
        if (local === 3) congaHigh(kit, t, 0.042);
        else if (local === 11) congaMid(kit, t, 0.052);
        else if (local === 13) congaHigh(kit, t, 0.048);
      }
    }

    // ---- tom fills & snare pickups ----
    if (bar === 7) {
      if (local === 10) congaHigh(kit, t, 0.05);
      else if (local === 11) congaHigh(kit, t, 0.042);
      else if (local === 12) congaMid(kit, t, 0.06);
      else if (local === 13) congaMid(kit, t, 0.052);
      else if (local === 14) tomLow(kit, t, 0.066);
      else if (local === 15) tomLow(kit, t, 0.072);
    } else if (bar === 15) {
      if (local === 8) congaHigh(kit, t, 0.05);
      else if (local === 9) congaHigh(kit, t, 0.044);
      else if (local === 10) congaMid(kit, t, 0.056);
      else if (local === 11) congaMid(kit, t, 0.048);
      else if (local === 12) congaHigh(kit, t, 0.052);
      else if (local === 13) congaMid(kit, t, 0.06);
      else if (local === 14) tomLow(kit, t, 0.068);
      else if (local === 15) tomLow(kit, t, 0.075);
    } else if (bar === 19) {
      if (local === 14) congaMid(kit, t, 0.05);
      else if (local === 15) tomLow(kit, t, 0.062);
    } else if (bar === 23) {
      if (local === 8) congaHigh(kit, t, 0.046);
      else if (local === 9) congaHigh(kit, t, 0.044);
      else if (local === 10) congaMid(kit, t, 0.052);
      else if (local === 11) congaMid(kit, t, 0.05);
      else if (local === 12) congaHigh(kit, t, 0.052);
      else if (local === 13) congaMid(kit, t, 0.06);
      else if (local === 14) tomLow(kit, t, 0.068);
      else if (local === 15) tomLow(kit, t, 0.076);
      if (local >= 12) {
        const g = local === 12 ? 0.024 : local === 13 ? 0.03 : local === 14 ? 0.038 : 0.048;
        kit.snare(t, g, { decay: 0.09, freq: 1900, body: 185, pan: -0.1 });
      }
    } else if (bar === 31) {
      if (local === 8) congaHigh(kit, t, 0.052);
      else if (local === 9) congaHigh(kit, t, 0.046);
      else if (local === 10) congaMid(kit, t, 0.06);
      else if (local === 11) congaMid(kit, t, 0.052);
      else if (local === 12) congaHigh(kit, t, 0.056);
      else if (local === 13) congaMid(kit, t, 0.064);
      else if (local === 14) tomLow(kit, t, 0.074);
      else if (local === 15) tomLow(kit, t, 0.082);
      if (local >= 13) {
        const g = local === 13 ? 0.03 : local === 14 ? 0.04 : 0.052;
        kit.snare(t, g, { decay: 0.1, freq: 1900, body: 185, pan: -0.1 });
      }
    }

    // ---- marimba A: low/mid interlocking pluck, tresillo 3+3+2 ----
    const ma = MAR_A_STEPS.indexOf(local);
    if (ma >= 0) {
      const accent = local === 0 || local === 8;
      const marGain = (accent ? 0.06 : 0.05) * (section === 'intro' ? 0.9 : section === 'c1' ? 0.92 : section === 'd' ? 1.04 : 1);
      kit.pluck(t, chord.marA[ma], {
        gain: marGain, dur: accent ? 0.22 : 0.18, attack: 0.003, wave: 'triangle',
        cutoff: 3800, cutoffEnd: accent ? 850 : 750, q: 1.5, detune: 5, pan: -0.24,
      });
    }

    // ---- marimba B: bright keys answers in the gaps (rests in breakdown) ----
    if (section !== 'c1') {
      const mb = MAR_B_STEPS.indexOf(local);
      if (mb >= 0) {
        const accent = local === 2 || local === 10;
        const mbGain = (accent ? 0.046 : 0.04) * (section === 'd' ? 1.06 : section === 'intro' ? 0.9 : 1);
        kit.keys(t, chord.marB[mb], {
          gain: mbGain, dur: accent ? 0.34 : 0.28, attack: 0.005, cutoff: 3600, octave: 0.22, pan: 0.34,
        });
      }
    }

    // ---- electric-piano highlife comp stabs ----
    const stabFull = section === 'b' || section === 'c2' || section === 'd';
    const stabOn = (stabFull && (local === 4 || local === 12))
      || ((section === 'intro' || section === 'a2') && local === 12);
    if (stabOn) {
      const stabGain = section === 'd' ? 0.04 : section === 'intro' ? 0.03 : section === 'a2' ? 0.034 : 0.036;
      const stabPan = local === 4 ? 0.12 : -0.12;
      for (const n of chord.stab) {
        kit.keys(t, n, { gain: stabGain, dur: 0.18, attack: 0.006, cutoff: 3200, octave: 0.1, pan: stabPan });
      }
    }

    // ---- brass horn stabs (climax only) ----
    if (section === 'd' && (local === 4 || local === 12)) {
      for (const n of chord.brass) {
        kit.brass(t, n, {
          gain: 0.038, dur: 0.14, release: 0.09, attack: 0.018,
          cutoff: 1100, cutoffPeak: 3000, q: 1.3, detune: 5, pan: -0.16,
        });
      }
    }

    // ---- bell answers in the breakdown ----
    if (section === 'c1' && (local === 4 || local === 7 || local === 10 || local === 13)) {
      const bellIdx = local === 4 ? 0 : local === 10 ? 2 : 1;
      const bellPan = local === 4 ? -0.28 : local === 7 ? 0.24 : local === 10 ? 0.12 : -0.16;
      kit.bell(t, chord.bell[bellIdx], { gain: 0.034, dur: 0.8, attack: 0.004, pan: bellPan, partials: [1, 2, 3] });
    }

    // ---- lead melody: whistle hook (+ synth lead lead-in & octave double) ----
    const hookNotes = HOOK[bar % 8];
    const whistleOn = section === 'a2' || section === 'b' || section === 'd';
    if (whistleOn || section === 'c2') {
      for (const [ls, midi, gate] of hookNotes) {
        if (local !== ls) continue;
        const hold = gate * stepDur * 0.82;
        if (whistleOn) {
          kit.whistle(t, midi, {
            gain: 0.06, dur: hold, release: 0.11, attack: 0.035,
            cutoff: 3200, vibrato: 9, vibratoRate: 5.0, pan: 0.06,
          });
          if (section === 'd') {
            kit.lead(t, midi - 12, {
              gain: 0.027, dur: hold, release: 0.1, attack: 0.02,
              wave: 'triangle', cutoff: 2800, q: 1.4, detune: 5, vibrato: 6, vibratoRate: 5.0, pan: -0.14,
            });
          }
        } else {
          kit.lead(t, midi, {
            gain: 0.046, dur: hold, release: 0.1, attack: 0.02,
            wave: 'sawtooth', cutoff: 2300, q: 1.6, detune: 6, vibrato: 8, vibratoRate: 5.4, pan: -0.04,
          });
        }
      }
    }

    // ---- transitions: sparkles, crashes, risers ----
    if (local === 0) {
      if (bar === 0) {
        kit.sparkle(t + 0.03, [74, 78, 81, 83, 86], { gain: 0.024, spacing: 0.07, decay: 1.0, pan: 0.1 });
        kit.crash(t, 0.03, { decay: 1.2, freq: 4200, pan: -0.05 });
      } else if (bar === 8) {
        kit.sparkle(t + 0.03, [81, 86, 90, 93], { gain: 0.026, spacing: 0.06, decay: 1.1, pan: -0.1 });
        kit.crash(t, 0.034, { decay: 1.25, freq: 4200, pan: -0.05 });
      } else if (bar === 16) {
        kit.sparkle(t + 0.03, [86, 83, 81, 78, 74], { gain: 0.024, spacing: 0.08, decay: 1.2, pan: 0.12 });
        kit.crash(t, 0.028, { decay: 1.1, freq: 4400, pan: 0.1 });
      } else if (bar === 24) {
        kit.sparkle(t + 0.03, [74, 78, 81, 83, 86, 90, 93], { gain: 0.028, spacing: 0.06, decay: 1.2, pan: 0.08 });
        kit.crash(t, 0.036, { decay: 1.3, freq: 4200, pan: -0.05 });
      } else if (bar === 28) {
        kit.sparkle(t + 0.03, [78, 81, 86], { gain: 0.022, spacing: 0.07, decay: 1.0, pan: -0.12 });
      }

      if (bar === 6 || bar === 14 || bar === 22 || bar === 30) {
        const pan = bar === 14 || bar === 30 ? -0.1 : 0.1;
        kit.riser(t, barDur * 2, { gain: bar === 30 ? 0.03 : 0.026, freq: 380, freqEnd: 5600, q: 1.2, pan });
      } else if (bar === 19) {
        kit.riser(t, barDur, { gain: 0.028, freq: 420, freqEnd: 5000, q: 1.2, pan: 0.08 });
      }
    }
  },
};
