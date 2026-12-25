// City circuit theme: "Metro Grand Prix"
// Sleek night-drive synthwave / electro-house: four-on-the-floor kick, offbeat
// open hats, crisp claps, gliding octave synth bass, gated pads, bright chord
// stabs, sparkling 16th-note arpeggiators and a confident neon lead hook.
// 124 BPM · F# minor (A major relative) · 32 bars ≈ 61.9 s loop.

// 8-bar progression: F#m9 | Dmaj9 | Aadd9 | Eadd9 | F#m9 | Dmaj9 | Bm9 | Eadd9
const CHORDS = [
  { root: 42, pad: [54, 57, 61, 64, 68], stab: [69, 73, 76, 80], arp: [66, 69, 73, 76, 80, 85], spark: [78, 81, 85, 88, 92] }, // F#m9
  { root: 38, pad: [50, 54, 57, 61, 64], stab: [66, 69, 73, 76], arp: [62, 66, 69, 73, 76, 81], spark: [74, 78, 81, 85, 88] }, // Dmaj9
  { root: 45, pad: [57, 61, 64, 69, 71], stab: [69, 73, 76, 83], arp: [69, 73, 76, 81, 83, 85], spark: [76, 81, 85, 88, 93] }, // Aadd9
  { root: 40, pad: [52, 56, 59, 64, 66], stab: [68, 71, 76, 78], arp: [64, 68, 71, 76, 78, 83], spark: [76, 80, 83, 88, 92] }, // Eadd9
  { root: 42, pad: [54, 57, 61, 64, 68], stab: [69, 73, 76, 80], arp: [66, 69, 73, 76, 80, 85], spark: [78, 81, 85, 88, 92] }, // F#m9
  { root: 38, pad: [50, 54, 57, 61, 64], stab: [66, 69, 73, 76], arp: [62, 66, 69, 73, 76, 81], spark: [74, 78, 81, 85, 88] }, // Dmaj9
  { root: 47, pad: [47, 50, 54, 57, 61], stab: [66, 69, 73, 76], arp: [59, 62, 66, 69, 73, 78], spark: [74, 78, 83, 86, 90] }, // Bm9
  { root: 40, pad: [52, 56, 59, 64, 66], stab: [68, 71, 76, 78], arp: [64, 68, 71, 76, 78, 83], spark: [76, 80, 83, 88, 92] }, // Eadd9
];

// 16th-note arpeggio contour over the 6-note chord pools, alternating each bar.
const ARP_EVEN = [0, 1, 2, 3, 4, 5, 4, 3, 2, 3, 4, 5, 4, 3, 2, 1];
const ARP_ODD = [0, 2, 1, 3, 2, 4, 3, 5, 4, 5, 3, 4, 2, 3, 1, 2];

// 3-on / 1-off 16th gate for the chopped synthwave pad.
const GATE_MAP = new Set([0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14]);

// Gliding octave bass: [semitone offset from root, duration in steps, accent]
const BASS = [
  [0, 2.9, 1.0], null, [12, 1.6, 0.85], null,
  [0, 2.5, 0.96], null, [12, 1.6, 0.83], [12, 0.9, 0.74],
  [0, 2.8, 1.0], null, [12, 1.6, 0.85], [0, 0.9, 0.74],
  [0, 2.5, 0.95], null, [12, 1.6, 0.83], [12, 0.9, 0.74],
];

// Lead hooks: [local step, midi note, duration in steps] per phrase bar.
const HOOK_A_BARS = [
  [[0, 73, 2], [2, 76, 2], [4, 78, 4], [8, 76, 2], [10, 73, 2], [12, 71, 2], [14, 69, 2]],
  [[0, 78, 2], [2, 81, 2], [4, 85, 4], [8, 81, 2], [10, 78, 2], [12, 76, 2], [14, 78, 2]],
  [[0, 76, 2], [2, 73, 2], [4, 69, 2], [6, 71, 2], [8, 73, 2], [10, 76, 2], [12, 81, 4]],
  [[0, 80, 2], [2, 78, 2], [4, 76, 4], [8, 71, 2], [10, 76, 2], [12, 78, 2], [14, 80, 2]],
  [[0, 81, 2], [2, 85, 2], [4, 80, 2], [6, 78, 2], [8, 76, 2], [10, 73, 2], [12, 76, 2], [14, 78, 2]],
  [[0, 81, 4], [4, 78, 2], [6, 76, 2], [8, 78, 2], [10, 81, 2], [12, 85, 4]],
  [[0, 83, 2], [2, 81, 2], [4, 78, 4], [8, 76, 2], [10, 74, 2], [12, 73, 2], [14, 76, 2]],
  [[0, 83, 2], [2, 80, 2], [4, 78, 2], [6, 76, 2], [8, 71, 2], [10, 76, 2], [12, 80, 2], [14, 76, 2]],
];

const HOOK_B_BARS = [
  [[0, 81, 2], [2, 80, 2], [4, 78, 2], [6, 76, 2], [8, 78, 2], [10, 81, 2], [12, 85, 4]],
  [[0, 85, 2], [2, 81, 2], [4, 78, 2], [6, 76, 2], [8, 78, 2], [10, 81, 2], [12, 78, 2], [14, 76, 2]],
  [[0, 76, 2], [2, 78, 2], [4, 81, 2], [6, 83, 2], [8, 85, 4], [12, 83, 2], [14, 81, 2]],
  [[0, 80, 2], [2, 78, 2], [4, 76, 6], [10, 78, 2], [12, 80, 2], [14, 83, 2]],
  [[0, 85, 2], [2, 81, 2], [4, 78, 2], [6, 76, 2], [8, 78, 2], [10, 76, 2], [12, 73, 2], [14, 76, 2]],
  [[0, 78, 2], [2, 81, 2], [4, 85, 4], [8, 81, 2], [10, 78, 2], [12, 76, 2], [14, 78, 2]],
  [[0, 74, 2], [2, 76, 2], [4, 78, 2], [6, 81, 2], [8, 83, 4], [12, 81, 2], [14, 78, 2]],
  [[0, 83, 2], [2, 80, 2], [4, 78, 2], [6, 76, 2], [8, 80, 2], [10, 83, 2], [12, 85, 2], [14, 83, 2]],
];

const indexHook = (bars) =>
  bars.map((events) => {
    const m = new Map();
    for (const [s, midi, len] of events) m.set(s, [midi, len]);
    return m;
  });
const HOOK_A = indexHook(HOOK_A_BARS);
const HOOK_B = indexHook(HOOK_B_BARS);

// Bell melody for the breakdown / build (bars 24-27: F#m9, Dmaj9, Aadd9, Eadd9).
const BELL_BARS = [
  [[0, 73], [4, 76], [8, 78], [12, 76]],
  [[0, 78], [4, 81], [8, 85], [12, 81]],
  [[0, 76], [4, 73], [8, 81], [12, 83]],
  [[0, 80], [4, 78], [8, 76], [12, 80]],
];

function playBass(kit, t, note, lenSteps, gain, stepDur, { cutoff = 450, bite = 0.26 } = {}) {
  kit.bass(t, note, {
    gain,
    dur: Math.max(0.09, lenSteps * stepDur * 0.95),
    cutoff,
    q: 0.9,
    attack: 0.008,
    sub: 0.22,
    bite,
  });
}

export default {
  id: 'city',
  name: 'Metro Grand Prix',
  bpm: 124,
  stepsPerBar: 16,
  bars: 32,
  swing: 0,
  filterHz: 13000,
  volume: 0.97,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const barDur = stepDur * 16;
    const chord = CHORDS[bar % 8];

    const intro1 = bar < 4;                    // bars 0-3: stripped intro groove
    const intro2 = bar >= 4 && bar < 8;        // bars 4-7: groove opens, stabs enter
    const grooveA = bar >= 8 && bar < 16;      // bars 8-15: Hook A
    const lift = bar >= 16 && bar < 24;        // bars 16-23: Hook B, ride + shaker
    const breakdown = bar === 24 || bar === 25; // bars 24-25: pads, bells, arp, shaker
    const build = bar === 26 || bar === 27;    // bars 26-27: drums return, riser + roll
    const finale = bar >= 28;                  // bars 28-31: Hook B second half

    // ---------- pads & shimmer ----------
    if (local === 0) {
      if (breakdown) {
        kit.pad(t, barDur * 0.94, chord.pad, {
          gain: 0.06, cutoff: 1900, attack: 0.3, release: 0.46, detune: 8, shimmer: 0.55,
        });
      } else {
        const padGain = intro1 ? 0.036 : build ? 0.046 : finale ? 0.048 : 0.044;
        kit.pad(t, barDur * 0.94, chord.pad, {
          gain: padGain,
          cutoff: lift || finale ? 1700 : 1450,
          attack: 0.16,
          release: 0.34,
          detune: 7,
          shimmer: 0.52,
        });
      }
      if (bar === 0 || bar === 8 || bar === 16 || bar === 24 || bar === 28) {
        kit.sparkle(t, chord.spark, {
          gain: bar === 24 ? 0.024 : 0.03,
          spacing: 0.068,
          decay: 1.3,
          pan: bar === 0 || bar === 16 || bar === 28 ? -0.22 : 0.22,
        });
      }
      if (bar === 0) kit.crash(t, 0.032, { decay: 1.3, freq: 4300 });
      else if (bar === 4 || bar === 20) kit.crash(t, 0.022, { decay: 1.1, freq: 4600, pan: 0.1 });
      else if (bar === 8 || bar === 16) kit.crash(t, 0.04, { decay: 1.3, freq: 4300 });
      else if (bar === 24) kit.crash(t, 0.028, { decay: 1.4, freq: 4000, pan: -0.1 });
      else if (bar === 28) kit.crash(t, 0.044, { decay: 1.35, freq: 4400 });
    }
    if ((bar === 12 || bar === 20 || bar === 30) && local === 8) {
      kit.sparkle(t, chord.spark.slice(1), { gain: 0.022, spacing: 0.06, decay: 1.1, pan: bar === 12 ? 0.3 : -0.3 });
    }

    // Gated pad chop (3-on / 1-off 16ths) on the upper chord voices.
    const gateHere =
      (bar >= 4 && bar <= 23) || bar === 27 || finale || (bar === 26 && local % 2 === 0);
    if (gateHere && GATE_MAP.has(local)) {
      const gateNotes = [chord.pad[2] + 12, chord.pad[3] + 12, chord.pad[4] + 12];
      kit.pad(t, stepDur * 0.92, gateNotes, {
        gain: 0.036,
        cutoff: 2200,
        attack: 0.006,
        release: 0.07,
        detune: 6,
        shimmer: 0.24,
        wave: 'sawtooth',
      });
    }

    // ---------- sparkling arpeggiator ----------
    {
      const pattern = bar % 2 === 0 ? ARP_EVEN : ARP_ODD;
      const note = chord.arp[pattern[local]];
      let g = local % 4 === 0 ? 0.048 : local % 2 === 0 ? 0.04 : 0.032;
      if (intro1) g *= 0.9;
      else if (breakdown) g *= 0.82;
      kit.pluck(t, note, {
        gain: g,
        dur: stepDur * 1.55,
        attack: 0.004,
        wave: 'sawtooth',
        cutoff: breakdown ? 2900 : 3600,
        cutoffEnd: 1100,
        q: 1.9,
        detune: 6,
        pan: local % 2 === 0 ? -0.3 : 0.3,
      });
    }

    // ---------- gliding octave bass ----------
    if (breakdown) {
      if (local === 0 || local === 8) {
        playBass(kit, t, chord.root, 6.8, 0.105, stepDur, { cutoff: 250, bite: 0.08 });
      }
    } else if (intro1) {
      if (local % 2 === 0) {
        const up = (local / 2) % 2 === 1;
        playBass(kit, t, chord.root + (up ? 12 : 0), 1.7, up ? 0.105 : 0.122, stepDur, {
          cutoff: 380,
          bite: 0.15,
        });
      }
    } else {
      const entry = BASS[local];
      if (entry) {
        const [semi, len, accent] = entry;
        const scale = build ? (bar === 26 ? 0.9 : 0.94) : intro2 ? 0.95 : finale ? 1.03 : 1;
        playBass(kit, t, chord.root + semi, len, 0.135 * accent * scale, stepDur, {
          cutoff: semi ? 520 : 430,
          bite: semi ? 0.24 : 0.28,
        });
      }
    }

    // ---------- chord stabs ----------
    const keysStab = (gain, dur, cutoff) =>
      kit.chord(t, chord.stab, { voice: 'keys', gain, dur, cutoff, octave: 0.2, pan: 0.08 });
    const brassStab = (gain, dur) =>
      kit.chord(t, chord.stab.slice(0, 3), {
        voice: 'brass',
        gain,
        dur,
        attack: 0.014,
        release: 0.08,
        cutoff: 1100,
        cutoffPeak: 3600,
        q: 1.3,
        detune: 6,
        pan: -0.06,
      });

    if (intro2) {
      if (local === 6 || local === 14) keysStab(0.045, 0.42, 2500);
    } else if (grooveA) {
      if (local === 2 || local === 10) keysStab(0.043, 0.3, 2700);
      if (local === 6 || local === 14) brassStab(0.046, 0.14);
    } else if (lift || finale) {
      if (local % 4 === 2) keysStab(0.042, 0.24, 2900);
      if (local === 2 || local === 10) brassStab(0.048, 0.16);
    } else if (build) {
      if (bar === 26 && (local === 6 || local === 14)) keysStab(0.042, 0.3, 2400);
      if (bar === 27 && local % 4 === 2) keysStab(0.044, 0.24, 2600);
    }

    // ---------- neon lead hook ----------
    if (grooveA || lift || finale) {
      const phraseBar = grooveA ? bar - 8 : lift ? bar - 16 : bar - 24;
      const ev = (grooveA ? HOOK_A : HOOK_B)[phraseBar].get(local);
      if (ev) {
        const [midi, len] = ev;
        kit.lead(t, midi, {
          gain: 0.06,
          dur: Math.max(0.1, len * stepDur * 0.88),
          release: 0.15,
          attack: 0.012,
          wave: 'sawtooth',
          cutoff: 3200,
          q: 1.6,
          detune: 7,
          vibrato: len >= 3 ? 7 : 0,
          vibratoRate: 5.6,
          pan: 0.04,
        });
      }
    }
    if (bar === 27 && local === 14) {
      kit.lead(t, 83, {
        gain: 0.052,
        dur: stepDur * 1.6,
        release: 0.12,
        attack: 0.01,
        cutoff: 3100,
        q: 1.6,
        detune: 6,
        pan: 0.04,
      });
    }

    // ---------- bell melody (breakdown / build) ----------
    if (breakdown || build) {
      const phrase = BELL_BARS[bar - 24];
      for (let i = 0; i < phrase.length; i++) {
        if (phrase[i][0] === local) {
          kit.bell(t, phrase[i][1], {
            gain: 0.04,
            dur: stepDur * 7.5,
            attack: 0.004,
            pan: i % 2 === 0 ? -0.2 : 0.2,
          });
        }
      }
    }

    // ---------- drums ----------
    // Four-on-the-floor kick (drops out for the two-bar breakdown).
    if (!breakdown && local % 4 === 0) {
      const kg = build
        ? bar === 26
          ? 0.17
          : 0.18
        : intro1
          ? local === 0 || local === 8
            ? 0.19
            : 0.18
          : local === 0 || local === 8
            ? 0.2
            : 0.185;
      kit.kick(t, kg, { pitch: 136, end: 47, decay: 0.29, pitchTime: 0.11 });
    }

    // Clap + snare backbeat on beats 2 and 4; rim clicks in the breakdown.
    const backbeat = local === 4 || local === 12;
    if (backbeat && !breakdown) {
      if (!(intro1 && bar < 2)) {
        const cg = intro1 ? 0.044 : build ? (bar === 26 ? 0.045 : 0.048) : finale ? 0.052 : 0.05;
        kit.clap(t, cg, { decay: 0.15, freq: 1250, pan: 0.05 });
        if (bar >= 8) {
          kit.snare(t, lift || finale ? 0.032 : 0.028, { decay: 0.11, freq: 1900, pan: -0.05 });
        }
      }
    }
    if (breakdown && backbeat) kit.rim(t, 0.034, { freq: 1800, decay: 0.035, pan: 0.12 });
    if (breakdown && (local === 7 || local === 15)) kit.rim(t, 0.02, { freq: 1600, decay: 0.03, pan: -0.12 });

    // Offbeat open hats (+ ride sheen in the lift and finale).
    if (local % 4 === 2) {
      let og = 0.024;
      if (intro1) og = 0.021;
      else if (breakdown) og = 0.013;
      else if (build) og = bar === 26 ? 0.02 : 0.022;
      else if (finale) og = 0.026;
      kit.openHat(t, og, {
        decay: 0.13,
        freq: local % 8 === 2 ? 7200 : 6900,
        pan: local % 8 === 2 ? 0.14 : -0.14,
      });
      if (lift || finale) kit.ride(t, 0.013, { decay: 0.2, freq: 6300, pan: -0.22 });
    }

    // Closed 16th hats on the "e" and "a" of each beat.
    if (local % 2 === 1 && !breakdown) {
      if (intro1) {
        if (local % 4 === 3) kit.hat(t, 0.012, { decay: 0.04, freq: 7000, pan: 0.16 });
      } else {
        kit.hat(t, local % 4 === 3 ? 0.015 : 0.01, {
          decay: 0.04,
          freq: 7000,
          pan: local % 4 === 1 ? -0.18 : 0.18,
        });
      }
    }

    // Stereo shaker 16ths from the groove section onwards.
    if (bar >= 8) {
      const sg = (local % 4 === 2 ? 0.014 : 0.01) * (breakdown ? 0.88 : 1);
      kit.shaker(t, sg, { decay: 0.055, freq: 5200, pan: local % 2 ? 0.28 : -0.28 });
    }

    // Riser sweeps into the section changes and the loop restart.
    if ((bar === 7 || bar === 15 || bar === 23 || bar === 31) && local === 8) {
      const rg = bar === 15 ? 0.036 : bar === 31 ? 0.03 : 0.032;
      kit.riser(t, stepDur * 8, { gain: rg, freq: 420, freqEnd: 6500, q: 1.1 });
    }
    if (bar === 27 && local === 0) {
      kit.riser(t, stepDur * 16, { gain: 0.04, freq: 360, freqEnd: 7600, q: 1.1 });
    }

    // Fills: snare pickups and descending tom runs at phrase ends.
    if (bar === 3) {
      if (local === 14) kit.snare(t, 0.03, { decay: 0.1, pan: -0.05 });
      if (local === 15) kit.snare(t, 0.038, { decay: 0.11, pan: -0.05 });
    }
    if (bar === 7 || bar === 11 || bar === 19 || bar === 29) {
      if (local === 14) kit.snare(t, 0.032, { decay: 0.1, pan: -0.05 });
      if (local === 15) kit.snare(t, 0.04, { decay: 0.11, pan: -0.05 });
      if (local === 15) kit.tom(t, 130, 0.05, { decay: 0.18, pan: 0.1 });
    }
    if (bar === 15 || bar === 23) {
      if (local >= 12) kit.snare(t, [0.03, 0.036, 0.042, 0.05][local - 12], { decay: 0.1, pan: -0.05 });
      if (local === 14) kit.tom(t, 150, 0.058, { decay: 0.2, pan: 0.12 });
      if (local === 15) kit.tom(t, 108, 0.068, { decay: 0.22, pan: -0.12 });
    }
    if (bar === 27) {
      if (local === 4 || local === 6) kit.snare(t, 0.024, { decay: 0.08, pan: -0.04 });
      if (local === 8 || local === 10) kit.snare(t, 0.03, { decay: 0.09, pan: -0.04 });
      if (local >= 12) kit.snare(t, [0.034, 0.04, 0.046, 0.054][local - 12], { decay: 0.1, pan: -0.04 });
    }
    if (bar === 31) {
      if (local === 12) kit.tom(t, 172, 0.052, { decay: 0.18, pan: 0.14 });
      if (local === 13) kit.tom(t, 148, 0.058, { decay: 0.19, pan: 0.06 });
      if (local === 14) kit.tom(t, 124, 0.064, { decay: 0.2, pan: -0.06 });
      if (local === 15) kit.tom(t, 100, 0.07, { decay: 0.22, pan: -0.14 });
      if (local === 14) kit.snare(t, 0.04, { decay: 0.1, pan: -0.05 });
      if (local === 15) kit.snare(t, 0.05, { decay: 0.11, pan: -0.05 });
    }
  },
};
