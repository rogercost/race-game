// Cyberpunk track theme — "Neon Fork" (Drop 1 · Cyberpunk).
// Dark synthwave / darksynth in D Phrygian at 132 BPM (~58.2 s loop).
// The 8-bar harmonic cycle is two equal 4-bar neon arches around the
// holo-tower: Dm | Dm | Eb | Dm  ||  Cm | Bb | Gm | Eb (resolving bII -> i).
// Sounds: biting saw bass + pluck, staccato saw arps, wide saw/triangle pad,
// metallic snare/clap/rim backbeat, gated 16th hats, tom fills, risers and a
// brooding saw lead hook. Everything is derived from step info (no state).

const CHORDS = [
  { root: 38, pad: [50, 57, 62, 65], arp: [62, 65, 69, 74, 77, 81] }, // bar 0: Dm (i)
  { root: 38, pad: [50, 57, 62, 65], arp: [62, 65, 69, 74, 77, 81] }, // bar 1: Dm (i)
  { root: 39, pad: [51, 58, 63, 67], arp: [63, 67, 70, 75, 79, 82] }, // bar 2: Eb (bII)
  { root: 38, pad: [50, 57, 62, 65], arp: [62, 65, 69, 74, 77, 81] }, // bar 3: Dm (i)
  { root: 36, pad: [48, 55, 60, 63], arp: [60, 63, 67, 72, 75, 79] }, // bar 4: Cm (bvii)
  { root: 34, pad: [46, 53, 58, 62], arp: [58, 62, 65, 70, 74, 77] }, // bar 5: Bb (bVI)
  { root: 31, pad: [43, 50, 55, 58], arp: [55, 58, 62, 67, 70, 74] }, // bar 6: Gm (iv)
  { root: 39, pad: [51, 58, 63, 67], arp: [63, 67, 70, 75, 79, 82] }, // bar 7: Eb (bII -> D)
];

// Driving 16th bass degrees relative to the chord root: root, fifth, octave.
const BASS_DEG = [0, 0, 12, 0, 0, 12, 0, 7, 0, 0, 12, 0, 7, 0, 12, 7];

// 16-step staccato arpeggio index patterns (null = rest).
const ARP_INTRO = [0, 1, 2, 3, 4, null, 3, 2, 1, 2, 3, 4, 5, null, 4, 3];
const ARP_DROP1 = [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3];
const ARP_BREAK = [0, null, 1, 2, 3, null, 2, 1, 0, null, 2, 3, 4, null, 3, 2];
const ARP_DROP2 = [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 3, 4, 5, 4, 3, 2];

// Brooding 8-bar lead hook: [localStep, midi, durationInSteps].
const LEAD_HOOK = [
  // bar 0 — Dm: D F Eb(b2) D ... A G F
  [[0, 62, 3], [3, 65, 1.5], [5, 63, 1.5], [7, 62, 2.2], [10, 69, 1.5], [12, 67, 1.5], [14, 65, 1.8]],
  // bar 1 — Dm
  [[0, 62, 3.5], [5, 69, 1.5], [7, 65, 1.5], [9, 67, 1.5], [11, 69, 2.5], [14, 72, 1.8]],
  // bar 2 — Eb (lift)
  [[0, 70, 3], [4, 67, 1.4], [6, 70, 1.4], [8, 75, 3.3], [12, 74, 1.4], [14, 70, 1.8]],
  // bar 3 — Dm (settle)
  [[0, 69, 3], [4, 65, 1.4], [6, 63, 1.4], [8, 62, 3.7], [13, 65, 1], [14, 67, 1.5]],
  // bar 4 — Cm (second arch rises)
  [[0, 67, 3], [3, 72, 1.4], [5, 75, 1.4], [7, 74, 1.8], [10, 72, 2.4], [13, 70, 1.4], [15, 72, 1]],
  // bar 5 — Bb
  [[0, 70, 3.3], [5, 74, 1.4], [7, 72, 1.4], [9, 70, 2], [12, 65, 1.4], [14, 67, 1.8]],
  // bar 6 — Gm
  [[0, 67, 3], [4, 70, 1.5], [6, 74, 1.5], [8, 75, 2.5], [11, 74, 1.5], [13, 70, 2.5]],
  // bar 7 — Eb (bII -> i semitone cadence Eb -> D)
  [[0, 70, 2], [2, 67, 1.8], [4, 75, 3.2], [8, 74, 1.5], [10, 70, 1.5], [12, 67, 1.8], [14, 63, 2]],
];

// Tom fills: bar -> localStep -> [freq, gain].
const FILL_TOMS = {
  7: { 8: [155, 0.07], 10: [135, 0.075], 12: [110, 0.085], 14: [90, 0.09], 15: [78, 0.085] },
  15: { 8: [160, 0.07], 10: [140, 0.075], 11: [124, 0.075], 12: [108, 0.082], 13: [96, 0.08], 14: [86, 0.088], 15: [76, 0.085] },
  22: { 10: [145, 0.065], 14: [110, 0.075] },
  23: { 8: [155, 0.072], 10: [135, 0.078], 12: [112, 0.082], 13: [100, 0.08], 14: [88, 0.088], 15: [78, 0.092] },
  27: { 13: [145, 0.07], 14: [110, 0.08], 15: [86, 0.085] },
  31: { 8: [158, 0.072], 10: [138, 0.078], 12: [112, 0.086], 13: [100, 0.082], 14: [88, 0.09], 15: [78, 0.094] },
};

// Snare rolls: bar -> localStep -> gain.
const FILL_SNARES = {
  7: { 8: 0.028, 10: 0.032, 11: 0.036, 12: 0.042, 13: 0.046, 14: 0.051, 15: 0.056 },
  15: { 8: 0.03, 10: 0.034, 11: 0.038, 12: 0.044, 13: 0.048, 14: 0.053, 15: 0.058 },
  23: { 0: 0.03, 2: 0.034, 4: 0.038, 6: 0.044, 8: 0.032, 9: 0.036, 10: 0.04, 11: 0.044, 12: 0.048, 13: 0.052, 14: 0.056, 15: 0.06 },
  27: { 13: 0.034, 14: 0.04, 15: 0.046 },
  31: { 8: 0.03, 10: 0.034, 11: 0.038, 12: 0.044, 13: 0.048, 14: 0.053, 15: 0.059 },
};

export default {
  id: 'cyberpunk',
  name: 'Neon Fork',
  bpm: 132,
  stepsPerBar: 16,
  bars: 32,
  swing: 0.02,
  filterHz: 5800,
  volume: 1.35,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const bar8 = bar % 8;
    const chord = CHORDS[bar8];

    const introA = bar < 4; // bars 0-3: neon rain intro
    const introB = bar >= 4 && bar < 8; // bars 4-7: kick + bass ignite
    const drop1 = bar >= 8 && bar < 16; // bars 8-15: Drop 1 + hook
    const breakdown = bar >= 16 && bar < 20; // bars 16-19: half-time arches
    const rebuild = bar >= 20 && bar < 24; // bars 20-23: groove rebuild + riser
    const drop2 = bar >= 24; // bars 24-31: heavier Drop 2 + hook
    const fullDrums = drop1 || rebuild || drop2;
    const fillBar = bar === 7 || bar === 15 || bar === 23 || bar === 31;

    // ---------- Wide moody pad ----------------
    if (local === 0) {
      const padDur = stepDur * 16;
      if (introA) {
        kit.pad(t, padDur, chord.pad, { wave: 'sawtooth', gain: 0.026, attack: 0.5, release: 0.75, cutoff: 620, q: 0.8, detune: 10, shimmer: 0.25, pan: -0.45 });
        kit.pad(t, padDur, chord.pad, { wave: 'sawtooth', gain: 0.024, attack: 0.55, release: 0.8, cutoff: 880, q: 0.7, detune: 12, shimmer: 0.38, pan: 0.45 });
      } else if (breakdown) {
        kit.pad(t, padDur, chord.pad, { wave: 'sawtooth', gain: 0.028, attack: 0.35, release: 0.7, cutoff: 640, q: 0.9, detune: 10, shimmer: 0.22, pan: -0.5 });
        kit.pad(t, padDur, chord.pad, { wave: 'triangle', gain: 0.026, attack: 0.4, release: 0.75, cutoff: 950, q: 0.7, detune: 12, shimmer: 0.42, pan: 0.5 });
        // airy high layer for the holo-tower glow
        kit.pad(t, padDur, chord.pad.map((n) => n + 12), { wave: 'triangle', gain: 0.016, attack: 0.7, release: 1.0, cutoff: 1900, q: 0.5, detune: 8, shimmer: 0.55, pan: 0 });
      } else {
        kit.pad(t, padDur, chord.pad, { wave: 'sawtooth', gain: 0.029, attack: 0.22, release: 0.62, cutoff: 700, q: 0.85, detune: 10, shimmer: 0.22, pan: -0.46 });
        kit.pad(t, padDur, chord.pad, { wave: 'sawtooth', gain: 0.027, attack: 0.25, release: 0.66, cutoff: 1020, q: 0.75, detune: 12, shimmer: 0.38, pan: 0.46 });
      }
    }

    // ---------- Staccato sequenced arp ----------------
    let arpPat = ARP_DROP1;
    if (introA) arpPat = ARP_INTRO;
    else if (breakdown) arpPat = ARP_BREAK;
    else if (drop2) arpPat = ARP_DROP2;
    const arpIdx = arpPat[local];
    if (arpIdx != null) {
      const note = chord.arp[arpIdx];
      const pan = (local % 2 === 0 ? -1 : 1) * (breakdown ? 0.32 : 0.28);
      let o;
      if (introA) o = { gain: local % 4 === 0 ? 0.036 : 0.028, dur: 0.135, cutoff: 1800, cutoffEnd: 520, q: 2.5, detune: 6, pan };
      else if (introB) o = { gain: local % 4 === 0 ? 0.04 : 0.032, dur: 0.125, cutoff: 2200, cutoffEnd: 580, q: 2.7, detune: 6, pan };
      else if (breakdown) o = { gain: local % 4 === 0 ? 0.038 : 0.031, dur: 0.16, cutoff: 2000, cutoffEnd: 540, q: 2.8, detune: 7, pan };
      else if (drop1) o = { gain: local % 4 === 0 ? 0.047 : 0.039, dur: 0.115, cutoff: 2850, cutoffEnd: 700, q: 3.0, detune: 7, pan };
      else if (drop2) o = { gain: local % 4 === 0 ? 0.05 : 0.042, dur: 0.112, cutoff: 3100, cutoffEnd: 760, q: 3.2, detune: 7, pan };
      else o = { gain: local % 4 === 0 ? 0.043 : 0.036, dur: 0.115, cutoff: 2550, cutoffEnd: 650, q: 2.9, detune: 6, pan };
      kit.pluck(t, note, { wave: 'sawtooth', ...o });
    }

    // ---------- Sawtooth bass with bite + pluck ----------------
    if (introB) {
      const acc = local % 4 === 0 ? 1 : local % 4 === 2 ? 0.9 : 0.82;
      kit.bass(t, chord.root + BASS_DEG[local], { gain: 0.118 * acc, dur: stepDur * 0.9, cutoff: 470, q: 2.7, bite: 0.3, sub: 0.24, attack: 0.007 });
      if (local === 2 || local === 6 || local === 10 || local === 14) {
        kit.pluck(t, chord.root + 12, { gain: 0.026, dur: 0.095, cutoff: 1900, cutoffEnd: 450, q: 2.4, wave: 'sawtooth', detune: 5 });
      }
    } else if (breakdown) {
      let deg = null;
      if (local === 0 || local === 3 || local === 8) deg = 0;
      else if (local === 6 || local === 14) deg = 7;
      else if (local === 11) deg = 12;
      if (deg != null) {
        const acc = local === 0 || local === 8 ? 1 : 0.9;
        kit.bass(t, chord.root + deg, { gain: 0.122 * acc, dur: stepDur * 1.5, cutoff: 360, q: 2.4, bite: 0.28, sub: 0.26, attack: 0.014 });
      }
    } else if (fullDrums) {
      const acc = local % 4 === 0 ? 1 : local % 4 === 2 ? 0.92 : 0.84;
      const g = drop2 ? 0.148 : drop1 ? 0.142 : 0.136;
      const cut = drop2 ? 560 : drop1 ? 520 : 490;
      const bit = drop2 ? 0.4 : drop1 ? 0.37 : 0.35;
      kit.bass(t, chord.root + BASS_DEG[local], { gain: g * acc, dur: stepDur * 0.9, cutoff: cut, q: drop2 ? 3.2 : 3.0, bite: bit, sub: 0.24, attack: 0.006 });
      if (local === 2 || local === 6 || local === 10 || local === 14) {
        kit.pluck(t, chord.root + 12, { gain: drop2 ? 0.038 : drop1 ? 0.033 : 0.03, dur: 0.095, cutoff: drop2 ? 2400 : 2100, cutoffEnd: 460, q: 2.6, wave: 'sawtooth', detune: 6 });
      }
    }

    // ---------- Brooding lead hook (drops only) ----------------
    if (drop1 || drop2) {
      const notes = LEAD_HOOK[bar8];
      for (const [s, midi, dSteps] of notes) {
        if (local !== s) continue;
        const dur = Math.max(0.085, dSteps * stepDur - 0.018);
        const vib = dSteps >= 2.5 ? 8 : 0;
        if (drop2) {
          kit.lead(t, midi, { gain: 0.064, dur, release: 0.115, attack: 0.01, cutoff: 2750, q: 2.2, detune: 8, wave: 'sawtooth', vibrato: vib, vibratoRate: 5.2, pan: -0.05 });
          if (bar8 >= 4) {
            kit.lead(t, midi + 12, { gain: 0.026, dur: Math.max(0.07, dur * 0.82), release: 0.09, attack: 0.012, cutoff: 2300, q: 2.0, detune: 9, wave: 'sawtooth', vibrato: 0, vibratoRate: 5.2, pan: 0.26 });
          }
        } else {
          kit.lead(t, midi, { gain: 0.06, dur, release: 0.11, attack: 0.012, cutoff: 2500, q: 2.1, detune: 7, wave: 'sawtooth', vibrato: vib, vibratoRate: 5.1, pan: -0.06 });
        }
      }
    }

    // ---------- Brass chord stabs (Drop 2 even bars) ----------------
    if (drop2 && bar % 2 === 0 && (local === 0 || local === 6)) {
      const stab = [chord.arp[1], chord.arp[2], chord.arp[3]];
      const pans = [-0.2, 0, 0.2];
      for (let i = 0; i < 3; i++) {
        kit.brass(t, stab[i], { gain: 0.042, dur: 0.2, release: 0.09, attack: 0.018, cutoff: 1000, cutoffPeak: 3200, q: 1.8, detune: 7, wave: 'sawtooth', pan: pans[i] });
      }
    }

    // ---------- Holo-tower bell pings in the breakdown ----------------
    if (bar === 16 && local === 0) kit.bell(t, 74, { gain: 0.03, dur: 1.5, pan: -0.3 });
    if (bar === 17 && local === 10) kit.bell(t, 81, { gain: 0.024, dur: 1.2, pan: 0.3 });
    if (bar === 18 && local === 0) kit.bell(t, 79, { gain: 0.027, dur: 1.4, pan: 0.25 });
    if (bar === 19 && local === 10) kit.bell(t, 74, { gain: 0.023, dur: 1.2, pan: -0.3 });
    if (bar === 21 && local === 6) kit.bell(t, 77, { gain: 0.023, dur: 1.2, pan: 0.25 });

    // ---------- Kick ----------------
    if (introB) {
      if (local % 4 === 0) kit.kick(t, local === 0 ? 0.19 : 0.18, { pitch: 126, end: 46, decay: 0.28, pitchTime: 0.12 });
      if (local === 14 && bar >= 6) kit.kick(t, 0.1, { pitch: 120, end: 48, decay: 0.2, pitchTime: 0.1 });
    } else if (drop1) {
      if (local % 4 === 0) kit.kick(t, local === 0 ? 0.205 : 0.192, { pitch: 128, end: 44, decay: 0.29, pitchTime: 0.12 });
      if (local === 14 && bar % 4 === 2) kit.kick(t, 0.105, { pitch: 122, end: 46, decay: 0.2, pitchTime: 0.1 });
    } else if (breakdown) {
      if (local === 0) kit.kick(t, 0.195, { pitch: 124, end: 44, decay: 0.3, pitchTime: 0.13 });
      if (local === 8) kit.kick(t, 0.185, { pitch: 124, end: 44, decay: 0.3, pitchTime: 0.13 });
    } else if (rebuild) {
      if (local % 4 === 0) kit.kick(t, local === 0 ? 0.2 : 0.188, { pitch: 127, end: 45, decay: 0.29, pitchTime: 0.12 });
    } else if (drop2) {
      if (local % 4 === 0) kit.kick(t, local === 0 ? 0.212 : 0.198, { pitch: 128, end: 44, decay: 0.29, pitchTime: 0.12 });
      if (local === 14 && bar % 4 !== 3) kit.kick(t, 0.108, { pitch: 123, end: 46, decay: 0.2, pitchTime: 0.1 });
    }

    // ---------- Metallic snare / clap / rim backbeat ----------------
    if (introB && (local === 4 || local === 12)) {
      if (bar === 7 && local === 12) {
        kit.clap(t, 0.032, { decay: 0.1, freq: 1560, pan: 0.12 });
      } else {
        kit.snare(t, bar >= 6 ? 0.052 : 0.046, { decay: 0.11, freq: 1800, body: 172, pan: -0.04 });
        if (bar >= 6) kit.clap(t, 0.03, { decay: 0.1, freq: 1560, pan: 0.12 });
      }
    }
    if (fullDrums && (local === 4 || local === 12)) {
      if (local === 4 || !fillBar) {
        kit.snare(t, drop2 ? 0.062 : 0.058, { decay: 0.115, freq: 1850, body: 168, pan: -0.04 });
        kit.clap(t, drop2 ? 0.042 : 0.038, { decay: 0.11, freq: 1580, pan: 0.12 });
        kit.rim(t, drop2 ? 0.022 : 0.02, { freq: 2500, decay: 0.028, pan: -0.16 });
      } else {
        kit.clap(t, 0.04, { decay: 0.11, freq: 1580, pan: 0.12 });
        kit.rim(t, 0.02, { freq: 2500, decay: 0.028, pan: -0.16 });
      }
    }
    if (breakdown && local === 8) {
      kit.snare(t, 0.058, { decay: 0.12, freq: 1820, body: 168, pan: -0.04 });
      kit.clap(t, 0.04, { decay: 0.115, freq: 1560, pan: 0.12 });
      kit.rim(t, 0.018, { freq: 2400, decay: 0.03, pan: -0.16 });
    }
    // Ghost snares
    if (fullDrums && local === 15 && (bar === 9 || bar === 13 || bar === 25 || bar === 29)) {
      kit.snare(t, 0.026, { decay: 0.08, freq: 2000, body: 180, pan: 0.1 });
    }
    if (fullDrums && local === 7 && drop2 && bar % 4 === 0) {
      kit.snare(t, 0.026, { decay: 0.08, freq: 2000, body: 180, pan: -0.1 });
    }

    // ---------- Tight gated hats + rims ----------------
    if (introA) {
      if (local === 6 || local === 14) kit.rim(t, 0.028, { freq: 2100, decay: 0.035, pan: local === 6 ? -0.2 : 0.2 });
      if (bar >= 2 && local % 2 === 0) kit.hat(t, local % 4 === 0 ? 0.014 : 0.011, { decay: 0.03, freq: 7400, pan: local % 4 === 0 ? -0.14 : 0.14 });
    }
    if (introB) {
      if (bar < 6) {
        if (local % 2 === 0) kit.hat(t, local % 4 === 0 ? 0.016 : 0.012, { decay: 0.03, freq: 7500, pan: local % 4 === 0 ? -0.14 : 0.14 });
      } else if (local === 2 || local === 6 || local === 10 || local === 14) {
        kit.openHat(t, 0.017, { decay: 0.07, freq: 7000, pan: local % 4 === 2 ? -0.12 : 0.12 });
      } else {
        kit.hat(t, local % 2 === 0 ? 0.018 : 0.011, { decay: 0.026, freq: 7600, pan: local % 2 === 0 ? -0.15 : 0.15 });
      }
    }
    if (fullDrums) {
      const dz = drop2 ? 1.08 : 1;
      if (local === 2 || local === 6 || local === 10 || local === 14) {
        kit.openHat(t, 0.022 * dz, { decay: drop2 ? 0.08 : 0.07, freq: 7100, pan: local % 4 === 2 ? -0.12 : 0.12 });
      } else {
        kit.hat(t, (local % 2 === 0 ? 0.02 : 0.013) * dz, { decay: 0.026, freq: 7700, pan: local % 2 === 0 ? -0.15 : 0.15 });
      }
    }
    if (breakdown) {
      if (local === 10) kit.openHat(t, 0.017, { decay: 0.09, freq: 7000, pan: 0.12 });
      else if (local % 2 === 0) kit.hat(t, local % 4 === 0 ? 0.016 : 0.012, { decay: 0.032, freq: 7300, pan: local % 4 === 0 ? -0.14 : 0.14 });
      if (local === 6 || local === 14) kit.rim(t, 0.024, { freq: 2200, decay: 0.035, pan: local === 6 ? -0.22 : 0.22 });
    }

    // ---------- Big tom impacts + fills ----------------
    if (local === 0 && (bar === 4 || bar === 8 || bar === 16 || bar === 20 || bar === 24)) {
      const big = bar === 8 || bar === 16 || bar === 24;
      kit.tom(t, big ? 70 : 78, big ? 0.085 : 0.06, { end: 42, decay: 0.34, pitchTime: 0.2 });
    }
    const tomHit = FILL_TOMS[bar] && FILL_TOMS[bar][local];
    if (tomHit) {
      kit.tom(t, tomHit[0], tomHit[1], { end: tomHit[0] * 0.55, decay: 0.24, pitchTime: 0.14, pan: local % 2 === 0 ? -0.12 : 0.12 });
    }
    const snHit = FILL_SNARES[bar] && FILL_SNARES[bar][local];
    if (snHit) {
      kit.snare(t, snHit, { decay: 0.09, freq: 1950, body: 182, pan: 0.05 });
    }

    // ---------- Rain, risers, crashes, sweepers ----------------
    if (local === 0 && ((introA && bar % 2 === 0) || breakdown)) {
      kit.noise(t, { type: 'highpass', freq: 5200, gain: 0.011, attack: 0.25, decay: 1.65, pan: bar % 2 === 0 ? -0.28 : 0.28 });
    }
    if (local === 0) {
      if (bar === 0) kit.crash(t, 0.028, { decay: 1.5, freq: 4600, pan: 0.2 });
      if (bar === 3) kit.riser(t, stepDur * 16, { gain: 0.028, freq: 300, freqEnd: 5200, q: 1.1, pan: -0.15 });
      if (bar === 4) kit.crash(t, 0.03, { decay: 1.1, freq: 4200, pan: -0.2 });
      if (bar === 7) kit.riser(t, stepDur * 16, { gain: 0.032, freq: 320, freqEnd: 6000, q: 1.1, pan: 0.15 });
      if (bar === 8) kit.crash(t, 0.042, { decay: 1.4, freq: 4400, pan: -0.2 });
      if (bar === 12) kit.crash(t, 0.028, { decay: 1.0, freq: 4800, pan: 0.25 });
      if (bar === 16) {
        kit.crash(t, 0.036, { decay: 1.6, freq: 3900, pan: -0.15 });
        kit.noise(t, { type: 'bandpass', freq: 5200, freqEnd: 600, q: 1.3, gain: 0.036, attack: 0.03, decay: 1.3, pan: -0.1 });
      }
      if (bar === 20) kit.crash(t, 0.028, { decay: 1.1, freq: 4500, pan: 0.2 });
      if (bar === 22) kit.riser(t, stepDur * 32, { gain: 0.038, freq: 240, freqEnd: 7600, q: 1.4, pan: 0 });
      if (bar === 24) kit.crash(t, 0.046, { decay: 1.5, freq: 4400, pan: 0.15 });
      if (bar === 28) kit.crash(t, 0.036, { decay: 1.3, freq: 4300, pan: -0.25 });
      if (bar === 31) kit.riser(t, stepDur * 16, { gain: 0.034, freq: 320, freqEnd: 7200, q: 1.2, pan: -0.1 });
    }
    if (bar === 19 && local === 8) {
      kit.riser(t, stepDur * 8, { gain: 0.024, freq: 400, freqEnd: 4200, q: 1.2, pan: 0.1 });
    }
  },
};
