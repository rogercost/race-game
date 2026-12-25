// Original track theme: "Lighthouse Loop" (Original · Coastal).
// Bright, breezy D-major indie-synth-rock / yacht-rock at 122 BPM:
// bouncy melodic bass, crisp backbeat, 16th hats/shaker, plucked arps,
// warm pad, brass stabs and a singable lead hook with a little coastal sparkle.

// --- Harmony (D major) -------------------------------------------------------

const D = {
  root: 38, // D2
  pad: [50, 57, 62, 66], // D3 A3 D4 F#4
  arp: [62, 66, 69, 74, 78, 81], // D4 F#4 A4 D5 F#5 A5
};
const A = {
  root: 45, // A2
  pad: [52, 57, 61, 64], // E3 A3 C#4 E4
  arp: [61, 64, 69, 73, 76, 81], // C#4 E4 A4 C#5 E5 A5
};
const Bm = {
  root: 47, // B2
  pad: [47, 54, 59, 62, 66], // B2 F#3 B3 D4 F#4
  arp: [59, 62, 66, 71, 74, 78], // B3 D4 F#4 B4 D5 F#5
};
const G = {
  root: 43, // G2
  pad: [43, 50, 55, 59, 62], // G2 D3 G3 B3 D4
  arp: [59, 62, 67, 71, 74, 79], // B3 D4 G4 B4 D5 G5
};
const AC = {
  root: 37, // C#2
  pad: [49, 52, 57, 61], // C#3 E3 A3 C#4
  arp: [61, 64, 69, 73, 76, 81], // C#4 E4 A4 C#5 E5 A5
};

// 24 bars = intro (0-3), groove (4-7), hook (8-15), bridge/lift (16-19), final hook (20-23)
const CHORD_BY_BAR = [
  D, A, Bm, G,
  D, AC, Bm, G,
  D, A, Bm, G,
  D, A, G, A,
  Bm, G, D, A,
  D, AC, Bm, G,
];

// --- Melodic material --------------------------------------------------------

// Singable 8-bar lead hook (bars 8-15), entries: [step, midi, lengthInSteps]
const HOOK = [
  // D
  [[0, 78, 1.6], [2, 76, 1.4], [4, 74, 2.4], [6, 76, 1.4], [8, 78, 1.4], [10, 81, 2.2], [12, 78, 1.4], [14, 76, 1.4]],
  // A
  [[0, 73, 2.4], [4, 76, 1.4], [6, 73, 1.4], [8, 69, 1.5], [10, 71, 1.4], [12, 73, 1.4], [14, 76, 2.2]],
  // Bm
  [[0, 74, 2.4], [2, 78, 1.4], [4, 76, 1.4], [6, 74, 1.4], [8, 71, 1.5], [10, 74, 1.4], [12, 78, 2.2], [14, 76, 1.4]],
  // G
  [[0, 74, 3.2], [6, 71, 1.4], [8, 74, 1.4], [10, 79, 2.2], [12, 78, 1.4], [14, 76, 1.4]],
  // D
  [[0, 78, 2.2], [2, 81, 1.4], [4, 78, 1.4], [6, 76, 1.4], [8, 74, 1.4], [10, 76, 1.4], [12, 78, 1.4], [14, 81, 1.4]],
  // A
  [[0, 76, 2.4], [2, 73, 1.4], [4, 76, 1.4], [6, 81, 2.2], [8, 79, 1.4], [10, 76, 1.4], [12, 73, 1.4], [14, 76, 1.4]],
  // G
  [[0, 71, 1.4], [2, 74, 1.4], [4, 79, 2.2], [6, 78, 1.4], [8, 76, 1.4], [10, 74, 1.4], [12, 71, 2.4]],
  // A
  [[0, 69, 1.4], [2, 73, 1.4], [4, 76, 1.4], [8, 78, 1.4], [10, 76, 1.4], [12, 73, 1.4], [14, 76, 2.2]],
];

// Breezy whistle bridge (bars 16-19), entries: [step, midi, lengthInSteps]
const WHISTLE = [
  // Bm
  [[0, 71, 3.2], [4, 74, 1.4], [6, 78, 2.4], [10, 76, 1.4], [12, 74, 2.2]],
  // G
  [[0, 71, 3.2], [4, 74, 1.4], [6, 79, 2.4], [10, 78, 1.4], [12, 76, 1.4], [14, 74, 1.6]],
  // D
  [[0, 78, 2.4], [4, 81, 1.4], [6, 78, 1.4], [8, 76, 1.4], [10, 74, 1.4], [12, 69, 1.6], [14, 74, 1.6]],
  // A (rising into the final hook)
  [[0, 76, 2.4], [4, 73, 1.4], [6, 76, 1.4], [8, 81, 2.4], [12, 79, 1.4], [14, 76, 1.6]],
];

// Bass patterns: [step, semitoneOffset, gain, lengthInSteps]
const FULL_BASS = [
  [0, 0, 0.165, 2.6],
  [2, 0, 0.1, 1.3],
  [4, 12, 0.118, 1.4],
  [6, 0, 0.125, 1.5],
  [8, 0, 0.16, 2.6],
  [10, 12, 0.11, 1.4],
  [12, 7, 0.12, 1.5],
  [14, 12, 0.102, 1.3],
];
const LIGHT_BASS = [
  [0, 0, 0.13, 2.8],
  [4, 0, 0.095, 1.5],
  [8, 0, 0.125, 2.6],
  [12, 7, 0.095, 1.5],
  [14, 12, 0.085, 1.3],
];

const ARP16 = [0, 2, 1, 3, 2, 4, 3, 5, 4, 3, 2, 4, 1, 3, 2, 1];
const ARP8 = [0, 2, 1, 3, 2, 4, 3, 2];

// Diatonic ascending sparkle runs for section landmarks (D major tones)
const SPARKLES = [
  [0, [74, 78, 81, 86], 0.026],
  [4, [78, 81, 86], 0.02],
  [8, [74, 78, 81, 86, 90], 0.03],
  [12, [78, 81, 86], 0.024],
  [18, [78, 81, 86], 0.02],
  [20, [74, 78, 81, 86, 90], 0.032],
];

export default {
  id: 'original',
  name: 'Lighthouse Loop',
  bpm: 122,
  stepsPerBar: 16,
  bars: 24,
  swing: 0.035,
  filterHz: 10500,
  volume: 1.15,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const chord = CHORD_BY_BAR[bar % CHORD_BY_BAR.length];

    const intro = bar < 4;
    const groove = bar >= 4 && bar < 8;
    const hook1 = bar >= 8 && bar < 16;
    const bridge = bar >= 16 && bar < 20;
    const final = bar >= 20;
    const inHook = hook1 || final;
    const full = groove || inHook;

    // ---- Warm pad (one chord per bar) ----
    if (local === 0) {
      kit.pad(t, stepDur * 16, chord.pad, {
        gain: chord.pad.length > 4 ? 0.043 : 0.048,
        cutoff: bridge ? 1550 : inHook ? 1500 : 1300,
        attack: 0.35,
        release: 0.75,
        detune: 5,
        pan: 0,
      });
    }

    // ---- Bass: bouncy and locked to the kick ----
    const bassPat = intro || bridge ? LIGHT_BASS : FULL_BASS;
    const bassMult = intro ? 0.88 : bridge ? (bar === 19 ? 0.95 : 0.82) : groove ? 0.94 : 1;
    for (const [s, off, g, len] of bassPat) {
      if (local === s) {
        kit.bass(t, chord.root + off, {
          gain: g * bassMult,
          dur: stepDur * len,
          cutoff: 400,
          q: 0.85,
          attack: 0.012,
          sub: 0.25,
          bite: 0.14,
        });
      }
    }

    // ---- Bright plucked arpeggio (intro 8ths, groove/hook 16ths) ----
    if (intro) {
      if (local % 2 === 0) {
        const i = local / 2;
        kit.pluck(t, chord.arp[ARP8[i]], {
          gain: i === 0 || i === 4 ? 0.038 : 0.032,
          dur: 0.26,
          cutoff: 2800,
          cutoffEnd: 700,
          q: 1.8,
          detune: 5,
          pan: i % 2 ? 0.3 : -0.3,
        });
      }
    } else if (full) {
      const idx = ARP16[local];
      const accent = local === 0 || local === 8;
      kit.pluck(t, chord.arp[idx], {
        gain: accent ? 0.043 : (hook1 || final ? 0.034 : 0.03),
        dur: 0.2,
        cutoff: 2900,
        cutoffEnd: 700,
        q: 1.8,
        detune: 5,
        pan: local % 2 ? 0.32 : -0.32,
      });
    }

    // ---- Electric-piano comping / bridge arpeggio ----
    const keyVoicing = [chord.arp[2], chord.arp[3], chord.arp[4]];
    if (bridge) {
      if (local % 2 === 0) {
        const i = local / 2;
        kit.keys(t, chord.arp[ARP8[i]], {
          gain: i === 0 || i === 4 ? 0.044 : 0.035,
          dur: 0.55,
          cutoff: 2300,
          pan: i % 2 ? 0.26 : -0.26,
        });
      }
    } else {
      let hit = null; // [gain, lengthInSteps]
      if (intro && bar >= 2) {
        if (local === 0) hit = [0.036, 3.2];
        if (local === 10) hit = [0.03, 1.8];
      } else if (groove) {
        if (local === 0) hit = [0.042, 3.0];
        if (local === 6) hit = [0.032, 1.4];
        if (local === 10) hit = [0.035, 1.8];
      } else if (hook1) {
        if (local === 10) hit = [0.032, 1.5];
      } else if (final) {
        if (local === 6) hit = [0.032, 1.4];
        if (local === 10) hit = [0.034, 1.5];
      }
      if (hit) {
        for (const m of keyVoicing) {
          kit.keys(t, m, {
            gain: hit[0],
            dur: stepDur * hit[1],
            cutoff: 2400,
            pan: 0.2,
          });
        }
      }
    }

    // ---- Lead hook + final-hook bell doubling on long notes ----
    if (hook1) {
      for (const [s, midi, len] of HOOK[bar - 8]) {
        if (local === s) {
          kit.lead(t, midi, {
            gain: 0.058,
            dur: stepDur * len * 0.82,
            release: 0.11,
            cutoff: 3000,
            q: 1.6,
            detune: 7,
            vibrato: len >= 2.2 ? 5 : 0,
            vibratoRate: 5.2,
            pan: 0.05,
          });
        }
      }
    }
    if (final) {
      for (const [s, midi, len] of HOOK[bar - 20]) {
        if (local === s) {
          kit.lead(t, midi, {
            gain: 0.06,
            dur: stepDur * len * 0.82,
            release: 0.11,
            cutoff: 3100,
            q: 1.6,
            detune: 7,
            vibrato: len >= 2.2 ? 5 : 0,
            vibratoRate: 5.2,
            pan: 0.05,
          });
          if (len >= 2.2) {
            kit.bell(t, midi + 12, {
              gain: 0.018,
              dur: 0.9,
              partials: [1, 2],
              pan: 0.32,
            });
          }
        }
      }
    }

    // ---- Breezy whistle in the bridge ----
    if (bridge) {
      for (const [s, midi, len] of WHISTLE[bar - 16]) {
        if (local === s) {
          kit.whistle(t, midi, {
            gain: 0.055,
            dur: stepDur * len * 0.86,
            release: 0.16,
            cutoff: 2600,
            vibrato: 8,
            vibratoRate: 5.1,
            pan: -0.06,
          });
        }
      }
    }

    // ---- Brass stabs on chord arrivals in the hook ----
    if (inHook) {
      const isStab = local === 0 || local === 10 || (final && local === 6);
      if (isStab) {
        const g = local === 0 ? 0.04 : 0.032;
        for (const m of keyVoicing) {
          kit.brass(t, m - 12, {
            gain: g,
            dur: local === 0 ? stepDur * 2.0 : stepDur * 1.2,
            release: 0.08,
            cutoff: 750,
            cutoffPeak: 2500,
            q: 1.3,
            detune: 5,
            pan: 0.18,
          });
        }
      }
    }

    // ---- Drums ----
    if (intro) {
      if (local === 0) kit.kick(t, 0.18);
      if (local === 8) kit.kick(t, 0.165);
      if (local === 14 && bar % 2 === 1) kit.kick(t, 0.1);
    } else if (groove) {
      if (local === 0) kit.kick(t, 0.2);
      if (local === 6) kit.kick(t, 0.125);
      if (local === 8) kit.kick(t, 0.19);
      if (local === 14 && bar % 2 === 1) kit.kick(t, 0.115);
    } else if (inHook) {
      if (local === 0) kit.kick(t, 0.21);
      if (local === 6) kit.kick(t, 0.14);
      if (local === 8) kit.kick(t, 0.2);
      if (local === 14 && bar % 2 === 1) kit.kick(t, 0.125);
    } else if (bridge) {
      if (bar === 19) {
        if (local === 0) kit.kick(t, 0.17);
        if (local === 4) kit.kick(t, 0.13);
        if (local === 8) kit.kick(t, 0.17);
        if (local === 12) kit.kick(t, 0.14);
        if (local === 14) kit.kick(t, 0.11);
      } else {
        if (local === 0) kit.kick(t, 0.16);
        if (local === 8) kit.kick(t, 0.14);
      }
    }

    // Backbeat: rim in intro/bridge, snare + clap in full sections
    if (intro) {
      if (local === 4 || local === 12) kit.rim(t, 0.04, { freq: 1750, decay: 0.035 });
    } else if (groove) {
      if (local === 4) kit.snare(t, 0.055);
      if (local === 12) kit.snare(t, 0.058);
      if (local === 12) kit.clap(t, 0.036);
      if (local === 7 && bar % 2 === 1) kit.rim(t, 0.022);
    } else if (hook1) {
      if (local === 4) kit.snare(t, 0.06);
      if (local === 12) kit.snare(t, 0.06);
      if (local === 12) kit.clap(t, 0.044);
      if (local === 7 && bar % 2 === 1) kit.rim(t, 0.024);
    } else if (final) {
      if (local === 4) kit.snare(t, 0.06);
      if (local === 12) kit.snare(t, 0.06);
      if (local === 4) kit.clap(t, 0.034);
      if (local === 12) kit.clap(t, 0.044);
    } else if (bridge) {
      if (bar === 19) {
        if (local === 4) kit.snare(t, 0.045);
        if (local === 8) kit.snare(t, 0.024);
        if (local === 10) kit.snare(t, 0.03);
        if (local === 11) kit.snare(t, 0.034);
        if (local === 12) { kit.snare(t, 0.04); kit.clap(t, 0.036); }
        if (local === 13) kit.snare(t, 0.046);
        if (local === 14) kit.snare(t, 0.052);
        if (local === 15) kit.snare(t, 0.058);
      } else {
        if (local === 4 || local === 12) kit.rim(t, 0.04, { freq: 1750, decay: 0.035 });
        if (local === 12 && bar >= 17) kit.snare(t, 0.032);
      }
    }

    // Tom fills at section turnarounds
    if (bar === 7 || bar === 15 || bar === 19 || bar === 23) {
      const fill = bar === 23
        ? [[12, 190, 0.065], [13, 150, 0.07], [14, 110, 0.075], [15, 82, 0.08]]
        : [[12, 190, 0.06], [13, 150, 0.066], [14, 115, 0.072], [15, 85, 0.078]];
      for (const [s, freq, g] of fill) {
        if (local === s) kit.tom(t, freq, g, { decay: 0.2, pitchTime: 0.12 });
      }
    }

    // Hats & shaker
    if (intro) {
      if (local % 2 === 0) {
        kit.hat(t, local % 4 === 0 ? 0.022 : 0.016, { decay: 0.04, pan: 0.12 });
        kit.shaker(t, local % 4 === 2 ? 0.014 : 0.01, { decay: 0.055, pan: -0.25 });
      }
    } else if (bridge && bar !== 19) {
      if (local % 2 === 0) kit.hat(t, local % 4 === 0 ? 0.019 : 0.014, { decay: 0.04, pan: 0.1 });
      kit.shaker(t, local % 2 === 0 ? 0.014 : 0.008, { decay: 0.05, pan: -0.22 });
    } else {
      const hatGain = local % 2 === 0 ? (inHook ? 0.024 : 0.021) : (inHook ? 0.013 : 0.011);
      kit.hat(t, hatGain, { decay: 0.04, pan: 0.14 });
      kit.shaker(t, local % 2 === 0 ? 0.015 : 0.009, { decay: 0.055, pan: -0.24 });
      if (local === 14 && (groove || inHook)) {
        kit.openHat(t, inHook ? 0.02 : 0.017, { decay: 0.14, pan: 0.18 });
      }
    }

    // Crashes on section starts
    if (local === 0) {
      if (bar === 0) kit.crash(t, 0.024, { decay: 1.1, pan: -0.15 });
      if (bar === 4) kit.crash(t, 0.02, { decay: 0.9, pan: 0.15 });
      if (bar === 8) kit.crash(t, 0.04, { decay: 1.3, pan: -0.12 });
      if (bar === 12) kit.crash(t, 0.026, { decay: 1.0, pan: 0.12 });
      if (bar === 16) kit.crash(t, 0.024, { decay: 1.2, pan: -0.1 });
      if (bar === 20) kit.crash(t, 0.042, { decay: 1.3, pan: 0.12 });
    }

    // Risers into the hook and into the final hook
    if (bar === 7 && local === 8) {
      kit.riser(t, stepDur * 8, { gain: 0.026, freq: 500, freqEnd: 5000, q: 1.1, pan: -0.15 });
    }
    if (bar === 18 && local === 0) {
      kit.riser(t, stepDur * 32, { gain: 0.032, freq: 350, freqEnd: 6200, q: 1.2, pan: 0.12 });
    }

    // Coastal sparkle accents
    for (const [s, notes, g] of SPARKLES) {
      if (bar === s && local === 0) {
        kit.sparkle(t, notes, { gain: g, spacing: 0.075, decay: 1.3, pan: 0.2 });
      }
    }
  },
};
