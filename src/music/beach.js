// Boardwalk Beach — sunny surf-rock / tropical-pop racer theme (116 BPM, D major).
// 32-bar loop (~66 s) in four 8-bar sections:
//   A (0-7)   Hook statement:  whistle carries the singable surf hook, band builds at bar 4.
//   B (8-15)  Call & response: twangy surf-guitar pluck trades 2-bar phrases with whistle/keys
//             over a mixolydian bVII (Cadd9) detour, with horn stabs and ride groove.
//   C (16-23) Breakdown -> finale: EP melody over a lydian Dmaj7#11 sparkle, then whistle +
//             keys take the hook to the top with full drums, toms and a riser into D.
//   D (24-31) Full-band reprise of the hook with doubled keys, extra kit comping and fills.
// Everything is derived from `step`/`info`; no mutable state.

// ---- Harmony (all original) -------------------------------------------------
// Each bar: bass root (MIDI) + pad voicing. Mix of D major / lydian (#11) / mixolydian (bVII).
const CHORDS = [
  // A — hook (bars 0-7)
  { root: 38, pad: [57, 62, 66, 71] },      // D6/9
  { root: 38, pad: [57, 62, 66, 73] },      // Dmaj7
  { root: 43, pad: [59, 62, 67, 71, 76] },  // G6/9
  { root: 45, pad: [57, 62, 64, 67] },      // A7sus4
  { root: 47, pad: [59, 62, 66, 69] },      // Bm7
  { root: 43, pad: [55, 59, 62, 66] },      // Gmaj7
  { root: 40, pad: [55, 59, 62, 67] },      // Em7
  { root: 45, pad: [57, 61, 64, 67] },      // A7
  // B — call & response, mixolydian colour (bars 8-15)
  { root: 38, pad: [57, 62, 66, 71] },      // D6/9
  { root: 36, pad: [55, 60, 64, 67, 74] },  // Cadd9 (bVII)
  { root: 43, pad: [59, 62, 67, 71, 76] },  // G6/9
  { root: 45, pad: [57, 61, 64, 67] },      // A7
  { root: 47, pad: [59, 62, 66, 69] },      // Bm7
  { root: 42, pad: [54, 57, 61, 64] },      // F#m7
  { root: 40, pad: [55, 59, 62, 67] },      // Em7
  { root: 45, pad: [57, 61, 64, 66, 71] },  // A6/9
  // C — lydian lift, breakdown then climax (bars 16-23)
  { root: 38, pad: [57, 62, 66, 71] },      // D6/9
  { root: 38, pad: [56, 62, 66, 73] },      // Dmaj7#11
  { root: 42, pad: [54, 57, 61, 64] },      // F#m7
  { root: 47, pad: [59, 62, 66, 69] },      // Bm7
  { root: 43, pad: [59, 62, 67, 71, 76] },  // G6/9
  { root: 45, pad: [57, 61, 64, 67, 71] },  // A9
  { root: 36, pad: [55, 60, 64, 67, 74] },  // Cadd9
  { root: 45, pad: [57, 62, 64, 67] },      // A7sus4
  // D — full-band hook reprise (bars 24-31)
  { root: 38, pad: [57, 62, 66, 71] },      // D6/9
  { root: 38, pad: [57, 62, 66, 73] },      // Dmaj7
  { root: 43, pad: [59, 62, 67, 71, 76] },  // G6/9
  { root: 45, pad: [57, 62, 64, 67] },      // A7sus4
  { root: 47, pad: [59, 62, 66, 69] },      // Bm7
  { root: 43, pad: [55, 59, 62, 66] },      // Gmaj7
  { root: 40, pad: [55, 59, 62, 67] },      // Em7
  { root: 45, pad: [57, 61, 64, 67] },      // A7
];

// ---- Melodies: per-bar tuples of [localStep, midi, lengthInSteps] -----------

// A / D hook — carefree rising-and-falling surf tune.
const HOOK_A = [
  [[0, 78, 2], [2, 81, 1], [3, 83, 1], [4, 81, 2], [6, 78, 1], [7, 76, 1], [8, 78, 3], [11, 81, 1], [12, 78, 1], [13, 76, 1], [14, 74, 2]],
  [[0, 73, 2], [2, 76, 1], [3, 78, 1], [4, 81, 3], [7, 78, 1], [8, 76, 1], [9, 74, 1], [10, 76, 2], [12, 78, 2], [14, 81, 1], [15, 83, 1]],
  [[0, 83, 2], [2, 81, 1], [3, 79, 1], [4, 76, 2], [6, 79, 2], [8, 81, 2], [10, 83, 1], [11, 81, 1], [12, 79, 2], [14, 76, 1], [15, 74, 1]],
  [[0, 76, 3], [3, 74, 1], [4, 76, 2], [6, 79, 1], [7, 76, 1], [8, 74, 2], [10, 71, 1], [11, 74, 1], [12, 76, 2], [14, 79, 1], [15, 76, 1]],
  [[0, 78, 2], [2, 81, 1], [3, 83, 1], [4, 81, 2], [6, 78, 1], [7, 76, 1], [8, 74, 3], [11, 76, 1], [12, 78, 2], [14, 74, 1], [15, 71, 1]],
  [[0, 74, 2], [2, 78, 2], [4, 81, 2], [6, 79, 1], [7, 78, 1], [8, 74, 2], [10, 76, 1], [11, 78, 1], [12, 79, 2], [14, 83, 1], [15, 81, 1]],
  [[0, 79, 2], [2, 83, 1], [3, 81, 1], [4, 79, 2], [6, 76, 2], [8, 74, 2], [10, 76, 1], [11, 79, 1], [12, 81, 2], [14, 83, 1], [15, 81, 1]],
  [[0, 81, 2], [2, 79, 1], [3, 76, 1], [4, 73, 2], [6, 76, 1], [7, 79, 1], [8, 81, 3], [11, 79, 1], [12, 76, 2], [14, 73, 1], [15, 76, 1]],
];

// B melody — relaxed, traded between twangy pluck (bars 8-9, 12-13) and whistle/keys (10-11, 14-15).
const HOOK_B = [
  [[0, 76, 2], [2, 78, 1], [3, 81, 1], [4, 78, 2], [6, 76, 2], [8, 74, 2], [10, 76, 1], [11, 78, 1], [12, 81, 3]],
  [[0, 79, 2], [2, 76, 1], [3, 74, 1], [4, 76, 2], [6, 79, 2], [8, 81, 2], [10, 79, 1], [11, 76, 1], [12, 74, 2], [14, 72, 2]],
  [[0, 71, 2], [2, 74, 1], [3, 76, 1], [4, 79, 2], [6, 76, 1], [7, 74, 1], [8, 71, 2], [10, 74, 2], [12, 76, 2], [14, 79, 2]],
  [[0, 81, 3], [3, 79, 1], [4, 76, 2], [6, 73, 2], [8, 76, 2], [10, 79, 1], [11, 81, 1], [12, 79, 2], [14, 76, 2]],
  [[0, 78, 2], [2, 81, 1], [3, 83, 1], [4, 81, 2], [6, 78, 2], [8, 76, 1], [9, 74, 1], [10, 76, 2], [12, 78, 2], [14, 74, 2]],
  [[0, 73, 2], [2, 76, 1], [3, 78, 1], [4, 81, 3], [7, 78, 1], [8, 76, 2], [10, 73, 2], [12, 76, 1], [13, 78, 1], [14, 81, 2]],
  [[0, 79, 2], [2, 83, 1], [3, 81, 1], [4, 79, 2], [6, 76, 2], [8, 74, 2], [10, 76, 1], [11, 79, 1], [12, 83, 2], [14, 81, 1], [15, 79, 1]],
  [[0, 76, 2], [2, 78, 1], [3, 76, 1], [4, 73, 2], [6, 76, 1], [7, 78, 1], [8, 81, 2], [10, 83, 1], [11, 81, 1], [12, 78, 2], [14, 76, 1], [15, 73, 1]],
];

// C melody — lydian #11 lift, keys in the breakdown then whistle + keys at the climax.
const HOOK_C = [
  [[0, 78, 2], [2, 81, 1], [3, 83, 1], [4, 81, 2], [6, 78, 2], [8, 76, 2], [10, 74, 2], [12, 76, 1], [13, 78, 1], [14, 81, 2]],
  [[0, 80, 2], [2, 81, 1], [3, 78, 1], [4, 73, 2], [6, 76, 1], [7, 78, 1], [8, 80, 2], [10, 81, 1], [11, 80, 1], [12, 78, 2], [14, 73, 2]],
  [[0, 73, 2], [2, 76, 1], [3, 78, 1], [4, 81, 2], [6, 78, 2], [8, 76, 2], [10, 73, 2], [12, 76, 1], [13, 78, 1], [14, 81, 2]],
  [[0, 83, 2], [2, 81, 1], [3, 78, 1], [4, 76, 2], [6, 74, 2], [8, 78, 2], [10, 81, 1], [11, 78, 1], [12, 76, 2], [14, 74, 2]],
  [[0, 83, 2], [2, 81, 1], [3, 79, 1], [4, 76, 2], [6, 79, 2], [8, 81, 2], [10, 83, 1], [11, 81, 1], [12, 79, 2], [14, 76, 1], [15, 74, 1]],
  [[0, 76, 2], [2, 73, 1], [3, 76, 1], [4, 81, 2], [6, 79, 1], [7, 76, 1], [8, 73, 2], [10, 76, 1], [11, 79, 1], [12, 81, 2], [14, 83, 1], [15, 79, 1]],
  [[0, 79, 2], [2, 76, 1], [3, 74, 1], [4, 76, 2], [6, 79, 2], [8, 81, 2], [10, 79, 1], [11, 76, 1], [12, 74, 2], [14, 76, 2]],
  [[0, 79, 2], [2, 76, 1], [3, 74, 1], [4, 76, 2], [6, 74, 2], [8, 76, 2], [10, 79, 1], [11, 81, 1], [12, 79, 2], [14, 76, 1], [15, 73, 1]],
];

// Surf-guitar picking patterns: [localStep, index into ext = pad0..3, pad1+12, pad2+12].
const ARP_FULL = [
  [0, 0], [2, 1], [3, 2], [4, 1], [6, 2], [7, 3],
  [8, 1], [10, 2], [11, 1], [12, 3], [14, 2], [15, 1],
];
const ARP_LITE = [
  [0, 0], [2, 1], [3, 2], [6, 1], [8, 2], [10, 1], [11, 2], [14, 3],
];

export default {
  id: 'beach',
  name: 'Boardwalk Beach',
  bpm: 116,
  stepsPerBar: 16,
  bars: 32,
  swing: 0.06, // light 16th-note shuffle for a bouncy boardwalk strut
  filterHz: 8000,
  volume: 1.1,

  schedule(kit, step, t, info) {
    const { local, bar, stepDur } = info;
    const sd = stepDur;
    const barLen = sd * 16;

    const chord = CHORDS[bar % CHORDS.length];
    const p = chord.pad;
    const ext = [p[0], p[1], p[2], p[3], p[1] + 12, p[2] + 12];
    const root = chord.root;
    const nextRoot = CHORDS[(bar + 1) % CHORDS.length].root;

    // Section flags: A (0-7), B (8-15), C (16-23), D (24-31).
    const sec = Math.floor(bar / 8) % 4;
    const s8 = bar % 8;
    const a1 = sec === 0 && s8 < 4; // light hook statement
    const a2 = sec === 0 && s8 >= 4; // full hook statement
    const bSec = sec === 1; // trade / call & response
    const cBrk = sec === 2 && s8 < 4; // breakdown
    const cClx = sec === 2 && s8 >= 4; // climax
    const dSec = sec === 3; // full-band reprise
    const full = a2 || bSec || cClx || dSec;

    // ---- Pads ---------------------------------------------------------------
    if (local === 0) {
      const padGain = a1 ? 0.038 : cBrk ? 0.04 : bSec ? 0.046 : cClx ? 0.05 : dSec ? 0.05 : 0.044;
      const padCut = cBrk ? 1150 : a1 ? 1300 : bSec ? 1600 : 1800;
      kit.pad(t, barLen * 0.96, p, {
        gain: padGain, cutoff: padCut, attack: 0.2, release: 0.55,
        detune: 6, shimmer: 0.42, q: 0.6, pan: 0,
      });
    }

    // ---- Twangy surf-guitar arpeggio bed ------------------------------------
    {
      const lite = a1 || cBrk;
      const pat = lite ? ARP_LITE : ARP_FULL;
      const g = a1 ? 0.04 : cBrk ? 0.04 : bSec ? 0.034 : dSec ? 0.046 : 0.042;
      for (const [s, idx] of pat) {
        if (s !== local) continue;
        kit.pluck(t, ext[idx], {
          gain: g, dur: 0.2, attack: 0.004, wave: 'sawtooth',
          cutoff: 2900, cutoffEnd: 620, q: 3.0, detune: 6, pan: -0.28,
        });
      }
    }

    // ---- Bouncy surf-pop bass, locked to the kick ---------------------------
    {
      let note = null;
      let g = 0;
      let len = 1.2;
      if (local === 0) { note = root; g = 0.155; len = 3.1; }
      else if (local === 2) { note = root + 12; g = 0.08; len = 1.1; }
      else if (local === 4) { note = root; g = 0.115; len = 1.5; }
      else if (local === 6) { note = root; g = 0.125; len = 1.7; }
      else if (local === 8) { note = root; g = 0.148; len = 2.8; }
      else if (local === 10) { note = root + 7; g = 0.1; len = 1.2; }
      else if (local === 11) { note = root + 12; g = 0.085; len = 1.0; }
      else if (local === 12) { note = root; g = 0.115; len = 1.5; }
      else if (local === 14) { note = root + 7; g = 0.1; len = 1.4; }
      else if (local === 15) { note = nextRoot + 7; g = 0.09; len = 1.0; } // fifth of the next chord
      const skip =
        (local === 11 && (a1 || cBrk)) ||
        (local === 2 && a1 && s8 % 2 === 0);
      if (note !== null && !skip) {
        kit.bass(t, note, {
          gain: g, dur: sd * len, cutoff: 430, q: 0.9, attack: 0.012,
          sub: 0.26, bite: 0.17, pan: 0,
        });
      }
    }

    // ---- Melodies / trading -------------------------------------------------
    if (sec === 0 || sec === 3) {
      // Hook on whistle (A: statement, D: reprise with keys doubling).
      for (const [s, n, d] of HOOK_A[s8]) {
        if (s !== local) continue;
        kit.whistle(t, n, {
          gain: dSec ? 0.064 : 0.058, dur: Math.max(0.12, d * sd * 0.82),
          attack: 0.028, release: 0.09, cutoff: 3000, vibrato: 8, vibratoRate: 5.2, pan: 0.08,
        });
        if (dSec) {
          kit.keys(t, n, {
            gain: 0.032, dur: Math.max(0.16, d * sd * 0.85),
            attack: 0.01, cutoff: 2600, octave: 0.16, pan: -0.18,
          });
        }
      }
    } else if (bSec) {
      // Twang pluck trades with whistle (+ keys on the closing phrase).
      const pluckLead = s8 < 2 || (s8 >= 4 && s8 < 6);
      const keysDouble = s8 >= 6;
      for (const [s, n, d] of HOOK_B[s8]) {
        if (s !== local) continue;
        if (pluckLead) {
          const pd = Math.max(0.14, Math.min(0.3, d * sd * 0.95));
          kit.pluck(t, n, {
            gain: 0.066, dur: pd, attack: 0.004, wave: 'sawtooth',
            cutoff: 3400, cutoffEnd: 900, q: 3.4, detune: 7, pan: 0.26,
          });
          if (d >= 2) {
            // Surf tremolo double-pick on held notes.
            kit.pluck(t + sd * 0.5, n, {
              gain: 0.038, dur: Math.max(0.1, pd * 0.7), attack: 0.004, wave: 'sawtooth',
              cutoff: 3200, cutoffEnd: 850, q: 3.2, detune: 7, pan: 0.3,
            });
          }
        } else {
          kit.whistle(t, n, {
            gain: 0.058, dur: Math.max(0.12, d * sd * 0.84),
            attack: 0.028, release: 0.09, cutoff: 2900, vibrato: 8, vibratoRate: 5.1, pan: 0.08,
          });
          if (keysDouble) {
            kit.keys(t, n, {
              gain: 0.032, dur: Math.max(0.16, d * sd * 0.88),
              attack: 0.01, cutoff: 2500, octave: 0.16, pan: -0.18,
            });
          }
        }
      }
    } else {
      // C section: keys lead in the breakdown, whistle + keys at the climax.
      if (cBrk) {
        for (const [s, n, d] of HOOK_C[s8]) {
          if (s !== local) continue;
          kit.keys(t, n, {
            gain: 0.06, dur: Math.max(0.18, d * sd * 0.95),
            attack: 0.008, cutoff: 2400, octave: 0.2, pan: -0.12,
          });
        }
      } else {
        for (const [s, n, d] of HOOK_C[s8]) {
          if (s !== local) continue;
          kit.whistle(t, n, {
            gain: 0.062, dur: Math.max(0.12, d * sd * 0.84),
            attack: 0.028, release: 0.09, cutoff: 2900, vibrato: 8, vibratoRate: 5.2, pan: 0.08,
          });
          kit.keys(t, n, {
            gain: 0.032, dur: Math.max(0.16, d * sd * 0.88),
            attack: 0.01, cutoff: 2500, octave: 0.16, pan: -0.18,
          });
        }
      }
    }

    // ---- Keys comping (island EP stabs / bubbles) ---------------------------
    if (local === 2) {
      if (a2 || bSec) {
        kit.chord(t, [p[1], p[2], p[3]], {
          voice: 'keys', gain: 0.04, dur: 0.3, attack: 0.01, cutoff: 2200, octave: 0.12, pan: -0.22,
        });
      } else if (cClx) {
        kit.chord(t, [p[1], p[2], p[3]], {
          voice: 'keys', gain: 0.038, dur: 0.3, attack: 0.01, cutoff: 2200, octave: 0.12, pan: -0.22,
        });
      } else if (dSec) {
        kit.chord(t, [p[1], p[2], p[3]], {
          voice: 'keys', gain: 0.042, dur: 0.28, attack: 0.01, cutoff: 2300, octave: 0.12, pan: -0.22,
        });
      }
    } else if (local === 10) {
      if (a2 || bSec) {
        kit.chord(t, [p[1], p[2], p[3]], {
          voice: 'keys', gain: 0.04, dur: 0.3, attack: 0.01, cutoff: 2200, octave: 0.12, pan: -0.22,
        });
      } else if (cClx) {
        kit.chord(t, [p[1], p[2], p[3]], {
          voice: 'keys', gain: 0.038, dur: 0.3, attack: 0.01, cutoff: 2200, octave: 0.12, pan: -0.22,
        });
      } else if (dSec) {
        kit.chord(t, [p[1], p[2], p[3]], {
          voice: 'keys', gain: 0.042, dur: 0.28, attack: 0.01, cutoff: 2300, octave: 0.12, pan: -0.22,
        });
      }
    } else if (local === 6) {
      if (a1) {
        kit.chord(t, [p[1], p[2]], {
          voice: 'keys', gain: 0.04, dur: 0.34, attack: 0.01, cutoff: 2100, octave: 0.14, pan: -0.2,
        });
      } else if (dSec) {
        kit.chord(t, [p[1], p[2]], {
          voice: 'keys', gain: 0.038, dur: 0.3, attack: 0.01, cutoff: 2200, octave: 0.14, pan: -0.2,
        });
      }
    } else if (local === 14) {
      if (a1) {
        kit.chord(t, [p[2], p[3]], {
          voice: 'keys', gain: 0.038, dur: 0.3, attack: 0.01, cutoff: 2100, octave: 0.14, pan: -0.2,
        });
      } else if (dSec) {
        kit.chord(t, [p[2], p[3]], {
          voice: 'keys', gain: 0.038, dur: 0.28, attack: 0.01, cutoff: 2200, octave: 0.14, pan: -0.2,
        });
      }
    } else if (local === 12 && cBrk) {
      kit.chord(t, [p[1], p[2], p[3]], {
        voice: 'keys', gain: 0.034, dur: 0.42, attack: 0.012, cutoff: 2000, octave: 0.12, pan: -0.2,
      });
    }

    // ---- Sunny horn stabs on the off-beat push (local 10) -------------------
    if (local === 10 && (bSec || cClx || (dSec && s8 % 2 === 0))) {
      const bg = bSec ? 0.034 : dSec ? 0.038 : 0.036;
      kit.chord(t, [p[1], p[2], p[3]], {
        voice: 'brass', gain: bg, dur: 0.22, release: 0.08, attack: 0.02,
        cutoff: 880, cutoffPeak: 2500, q: 1.3, detune: 5, pan: 0.18,
      });
    }

    // ---- Marimba / bell tropical accents ------------------------------------
    if (a1) {
      if (local === 6) kit.bell(t, p[2] + 12, { gain: 0.03, dur: 0.85, pan: 0.34 });
      if (local === 14) kit.bell(t, p[1] + 12, { gain: 0.026, dur: 0.7, pan: 0.34 });
    } else if (a2) {
      if (local === 4) kit.bell(t, p[2] + 12, { gain: 0.027, dur: 0.8, pan: 0.34 });
      if (local === 12) kit.bell(t, p[3] + 12, { gain: 0.025, dur: 0.7, pan: 0.34 });
    } else if (bSec) {
      if (local === 6) kit.bell(t, p[2] + 12, { gain: 0.024, dur: 0.75, pan: 0.34 });
    } else if (cBrk) {
      if (local === 2) kit.bell(t, p[2] + 12, { gain: 0.03, dur: 0.9, pan: 0.34 });
      if (local === 10) kit.bell(t, p[1] + 12, { gain: 0.027, dur: 0.8, pan: 0.34 });
    } else if (cClx) {
      if (local === 4) kit.bell(t, p[3] + 12, { gain: 0.026, dur: 0.8, pan: 0.34 });
      if (local === 12) kit.bell(t, p[2] + 12, { gain: 0.026, dur: 0.75, pan: 0.34 });
    } else if (dSec) {
      if (local === 6) kit.bell(t, p[1] + 12, { gain: 0.028, dur: 0.85, pan: 0.34 });
      if (local === 14) kit.bell(t, p[2] + 12, { gain: 0.028, dur: 0.75, pan: 0.34 });
    }

    // ---- Drums: kick --------------------------------------------------------
    {
      let k = 0;
      if (local === 0) k = a1 || cBrk ? 0.185 : 0.21;
      else if (local === 6) k = a1 || cBrk ? 0.12 : 0.14;
      else if (local === 8) k = a1 || cBrk ? 0.16 : 0.18;
      else if (local === 11 && (a2 || bSec || cClx)) k = 0.1;
      else if (local === 10 && dSec) k = 0.105;
      else if (local === 14 && (bSec || cClx || dSec)) k = 0.11;
      if (k > 0) kit.kick(t, k, { pitch: 122, end: 47, decay: 0.28 });
    }

    // ---- Drums: snare / clap / rim ------------------------------------------
    if (local === 4) kit.snare(t, a1 || cBrk ? 0.05 : 0.06, { decay: 0.13, pan: 0 });
    if (local === 12) kit.snare(t, a1 || cBrk ? 0.056 : 0.064, { decay: 0.14, pan: 0 });
    if (local === 7 && (bSec || dSec)) kit.snare(t, 0.024, { decay: 0.07, pan: 0 });

    if (full) {
      if (local === 4) kit.clap(t, bSec || a2 ? 0.04 : 0.044, { decay: 0.15, pan: 0.1 });
      if (local === 12) kit.clap(t, 0.048, { decay: 0.16, pan: 0.1 });
    } else if (cBrk) {
      if (local === 2 || local === 10) kit.rim(t, 0.022, { freq: 1500, decay: 0.03, pan: 0.2 });
      if (local === 4) kit.rim(t, 0.036, { freq: 1700, decay: 0.035, pan: -0.15 });
      if (local === 12) {
        kit.rim(t, 0.04, { freq: 1700, decay: 0.035, pan: -0.15 });
        kit.clap(t, 0.032, { decay: 0.14, pan: 0.1 });
      }
    }

    // ---- Drums: tom fills at phrase ends ------------------------------------
    if (s8 === 3) {
      if (bar === 19 && local === 12) kit.tom(t, 205, 0.06, { pan: -0.2 });
      if (local === 13) kit.tom(t, 195, 0.06, { pan: -0.15 });
      if (local === 14) kit.tom(t, 155, 0.07, { pan: 0.1 });
      if (local === 15) kit.tom(t, 118, 0.08, { pan: 0.25 });
    } else if (s8 === 7) {
      if (local === 11) kit.tom(t, 215, 0.052, { pan: -0.25 });
      if (local === 12) kit.tom(t, 190, 0.062, { pan: -0.1 });
      if (local === 13) kit.tom(t, 165, 0.07, { pan: 0.05 });
      if (local === 14) kit.tom(t, 135, 0.076, { pan: 0.18 });
      if (local === 15) kit.tom(t, 102, 0.085, { pan: 0.3 });
    }

    // ---- Drums: shaker (swung 8th/16th strut) -------------------------------
    if (local % 2 === 0) {
      const acc = local % 4 === 2;
      kit.shaker(t, acc ? 0.022 : 0.012, {
        decay: acc ? 0.07 : 0.05, freq: 5200, attack: 0.012, pan: 0.32,
      });
    } else if (local === 3 || local === 7 || local === 11 || local === 15) {
      const ghost = full || ((cBrk || a1) && (local === 7 || local === 15));
      if (ghost) {
        kit.shaker(t, 0.011, { decay: 0.038, freq: 5400, attack: 0.01, pan: 0.32 });
      }
    }

    // ---- Drums: hats / ride / open hat --------------------------------------
    if (a1 || a2) {
      if (local === 2 || local === 6 || local === 10) kit.hat(t, 0.02, { decay: 0.04, pan: 0.18 });
      if (local === 14) {
        if (a2) kit.openHat(t, 0.022, { decay: 0.14, pan: 0.18 });
        else kit.hat(t, 0.02, { decay: 0.04, pan: 0.18 });
      }
      if (a2 && (local === 3 || local === 7 || local === 11 || local === 15)) {
        kit.hat(t, 0.011, { decay: 0.03, pan: -0.2 });
      }
    } else if (bSec) {
      if (local % 2 === 0) kit.ride(t, local === 6 || local === 14 ? 0.021 : 0.017, { decay: 0.26, pan: -0.28 });
      else kit.hat(t, 0.011, { decay: 0.03, pan: 0.2 });
      if (local === 14 && s8 % 2 === 0) kit.openHat(t, 0.02, { decay: 0.14, pan: 0.22 });
    } else if (cBrk) {
      if (local === 2 || local === 6 || local === 10 || local === 14) {
        kit.ride(t, 0.015, { decay: 0.24, pan: -0.28 });
      }
      if (local === 14 && s8 % 2 === 1) kit.openHat(t, 0.017, { decay: 0.13, pan: 0.22 });
    } else if (cClx) {
      if (local % 2 === 0) kit.ride(t, local === 6 || local === 14 ? 0.021 : 0.017, { decay: 0.26, pan: -0.28 });
      else kit.hat(t, 0.012, { decay: 0.032, pan: 0.2 });
      if (local === 14) kit.openHat(t, 0.022, { decay: 0.14, pan: 0.22 });
    } else if (dSec) {
      if (local % 2 === 0) kit.ride(t, local === 6 || local === 14 ? 0.022 : 0.018, { decay: 0.27, pan: -0.28 });
      else kit.hat(t, 0.012, { decay: 0.032, pan: 0.2 });
      if (local === 6 && s8 % 2 === 0) kit.openHat(t, 0.02, { decay: 0.12, pan: -0.15 });
      if (local === 14) kit.openHat(t, 0.024, { decay: 0.15, pan: 0.22 });
    }

    // ---- Transitions: crashes, sparkles and risers --------------------------
    if (local === 0) {
      if (bar === 0) kit.crash(t, 0.032, { decay: 1.4, pan: -0.15 });
      else if (bar === 4) kit.crash(t, 0.024, { decay: 1.1, pan: 0.15 });
      else if (bar === 8) kit.crash(t, 0.034, { decay: 1.4, pan: 0.15 });
      else if (bar === 16) kit.crash(t, 0.022, { decay: 1.2, pan: -0.2 });
      else if (bar === 20) kit.crash(t, 0.038, { decay: 1.5, pan: 0.12 });
      else if (bar === 24) kit.crash(t, 0.04, { decay: 1.6, pan: -0.12 });
      else if (bar === 28) kit.crash(t, 0.03, { decay: 1.3, pan: 0.2 });

      if (bar === 0) kit.sparkle(t + 0.02, [81, 86, 90, 93], { gain: 0.028, spacing: 0.065, decay: 1.3, pan: 0.25 });
      else if (bar === 8) kit.sparkle(t + 0.02, [86, 90, 93, 98], { gain: 0.026, spacing: 0.065, decay: 1.3, pan: 0.25 });
      else if (bar === 16) kit.sparkle(t + 0.02, [86, 90, 93, 98], { gain: 0.023, spacing: 0.065, decay: 1.2, pan: 0.25 });
      else if (bar === 20) kit.sparkle(t + 0.02, [83, 86, 88, 91, 95], { gain: 0.027, spacing: 0.062, decay: 1.3, pan: 0.25 });
      else if (bar === 24) kit.sparkle(t + 0.02, [81, 86, 90, 93, 98], { gain: 0.029, spacing: 0.065, decay: 1.4, pan: 0.25 });
      else if (bar === 28) kit.sparkle(t + 0.02, [86, 90, 93, 98], { gain: 0.024, spacing: 0.065, decay: 1.2, pan: 0.25 });

      if (bar === 19) kit.riser(t, barLen, { gain: 0.034, freq: 280, freqEnd: 6500, q: 1.2, pan: 0 });
      else if (bar === 23) kit.riser(t, barLen, { gain: 0.03, freq: 320, freqEnd: 6000, q: 1.1, pan: 0 });
      else if (bar === 31) kit.riser(t, barLen, { gain: 0.038, freq: 340, freqEnd: 7000, q: 1.2, pan: 0 });
    }
    if (local === 8 && bar === 7) {
      kit.riser(t, sd * 8, { gain: 0.026, freq: 500, freqEnd: 6000, q: 1.1, pan: 0 });
    }
  },
};
