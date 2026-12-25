// Christmas circuit theme — "Tinsel Flyer" (124 BPM, D major, 48 bars).
// An original joyful holiday pop-rock sleigh-ride loop: dashing sleigh-bell
// gallop, warm bouncy bass, synth-brass/pluck fanfare, twinkling bell melodies,
// sparkling chime runs and snappy snare/clap/tom fills. No traditional tunes.

const CHORDS = {
  D: {
    root: 38,
    pad: [50, 57, 62, 66], // D3 A3 D4 F#4
    stab: [69, 74, 78], // A4 D5 F#5
    arp: [62, 66, 69, 74, 78, 81],
    twinkle: [74, 78, 81, 86],
  },
  G: {
    root: 43,
    pad: [55, 59, 62, 67], // G3 B3 D4 G4
    stab: [71, 74, 79], // B4 D5 G5
    arp: [59, 62, 67, 71, 74, 79],
    twinkle: [74, 79, 83, 86],
  },
  A: {
    root: 45,
    pad: [57, 61, 64, 69], // A3 C#4 E4 A4
    stab: [73, 76, 81], // C#5 E5 A5
    arp: [61, 64, 69, 73, 76, 81],
    twinkle: [73, 76, 81, 85],
  },
  Bm: {
    root: 47,
    pad: [54, 59, 62, 66], // F#3 B3 D4 F#4
    stab: [71, 74, 78], // B4 D5 F#5
    arp: [59, 62, 66, 71, 74, 78],
    twinkle: [74, 78, 83, 86],
  },
  Em: {
    root: 40,
    pad: [52, 55, 59, 64], // E3 G3 B3 E4
    stab: [67, 71, 76], // G4 B4 E5
    arp: [55, 59, 64, 67, 71, 76],
    twinkle: [71, 76, 79, 83],
  },
};

// 48-bar form, one chord per bar.
const PROG = [
  // Intro (0-7): D D G A | D Bm G A
  'D', 'D', 'G', 'A', 'D', 'Bm', 'G', 'A',
  // Fanfare verse (8-15): D A Bm G | D A G A
  'D', 'A', 'Bm', 'G', 'D', 'A', 'G', 'A',
  // Bell chorus (16-23): G D A Bm | G D A A
  'G', 'D', 'A', 'Bm', 'G', 'D', 'A', 'A',
  // Sleigh-bell bridge + build (24-31): Bm G Em A | Bm G A A
  'Bm', 'G', 'Em', 'A', 'Bm', 'G', 'A', 'A',
  // Final chorus (32-39): D A Bm G | D A G A
  'D', 'A', 'Bm', 'G', 'D', 'A', 'G', 'A',
  // Outro / turnaround (40-47): D D G A | D Bm G A
  'D', 'D', 'G', 'A', 'D', 'Bm', 'G', 'A',
];

// [step, midi, lenSteps] melodic lines. All melodies are original.
const FANFARE = [
  // D
  [[0, 69, 2], [2, 74, 2], [4, 78, 1], [5, 76, 1], [6, 74, 2], [8, 69, 1], [9, 71, 1], [10, 74, 2], [12, 78, 1], [13, 76, 1], [14, 74, 2]],
  // A
  [[0, 76, 2], [2, 73, 2], [4, 76, 1], [5, 78, 1], [6, 76, 2], [8, 81, 2], [10, 76, 2], [12, 73, 1], [13, 76, 1], [14, 81, 2]],
  // Bm
  [[0, 78, 2], [2, 74, 2], [4, 71, 1], [5, 74, 1], [6, 78, 2], [8, 81, 1], [9, 78, 1], [10, 74, 2], [12, 71, 1], [13, 74, 1], [14, 78, 2]],
  // G
  [[0, 79, 2], [2, 74, 2], [4, 71, 1], [5, 74, 1], [6, 79, 2], [8, 78, 1], [9, 76, 1], [10, 74, 2], [12, 71, 2], [14, 74, 1], [15, 76, 1]],
  // D
  [[0, 78, 2], [2, 81, 2], [4, 78, 1], [5, 76, 1], [6, 74, 2], [8, 69, 1], [9, 71, 1], [10, 74, 2], [12, 76, 1], [13, 78, 1], [14, 81, 2]],
  // A
  [[0, 76, 2], [2, 81, 2], [4, 78, 1], [5, 76, 1], [6, 73, 2], [8, 76, 1], [9, 73, 1], [10, 69, 2], [12, 73, 2], [14, 76, 2]],
  // G
  [[0, 79, 2], [2, 78, 1], [3, 76, 1], [4, 74, 2], [6, 71, 2], [8, 74, 1], [9, 76, 1], [10, 79, 2], [12, 81, 2], [14, 79, 1], [15, 76, 1]],
  // A
  [[0, 76, 2], [2, 73, 2], [4, 76, 1], [5, 81, 3], [8, 78, 1], [9, 76, 1], [10, 73, 2], [12, 71, 1], [13, 73, 1], [14, 76, 2]],
];

const CHORUS_MELODY = [
  // G
  [[0, 74, 2], [2, 79, 2], [4, 83, 2], [6, 81, 1], [7, 79, 1], [8, 74, 2], [10, 79, 2], [12, 81, 1], [13, 79, 1], [14, 74, 2]],
  // D
  [[0, 78, 2], [2, 81, 2], [4, 86, 2], [6, 81, 1], [7, 78, 1], [8, 74, 2], [10, 78, 2], [12, 81, 2], [14, 78, 2]],
  // A
  [[0, 76, 2], [2, 81, 2], [4, 85, 2], [6, 81, 1], [7, 76, 1], [8, 73, 2], [10, 76, 2], [12, 81, 2], [14, 76, 2]],
  // Bm
  [[0, 78, 2], [2, 83, 2], [4, 86, 1], [5, 83, 1], [6, 81, 2], [8, 78, 2], [10, 74, 2], [12, 78, 1], [13, 81, 1], [14, 83, 2]],
  // G
  [[0, 79, 2], [2, 83, 2], [4, 86, 2], [6, 83, 1], [7, 81, 1], [8, 79, 2], [10, 74, 2], [12, 79, 2], [14, 81, 2]],
  // D
  [[0, 81, 2], [2, 78, 2], [4, 74, 2], [6, 78, 1], [7, 81, 1], [8, 86, 2], [10, 81, 2], [12, 78, 2], [14, 74, 2]],
  // A
  [[0, 76, 2], [2, 73, 2], [4, 76, 2], [6, 81, 2], [8, 85, 2], [10, 81, 2], [12, 76, 2], [14, 73, 2]],
  // A
  [[0, 81, 4], [4, 76, 2], [6, 73, 2], [8, 76, 2], [10, 73, 2], [12, 69, 2], [14, 76, 2]],
];

const BRIDGE_WHISTLE = [
  // Bm
  [[0, 71, 4], [4, 74, 2], [6, 78, 2], [8, 76, 2], [10, 74, 2], [12, 71, 4]],
  // G
  [[0, 74, 4], [4, 79, 2], [6, 78, 2], [8, 76, 2], [10, 74, 2], [12, 71, 4]],
  // Em
  [[0, 76, 4], [4, 79, 2], [6, 83, 2], [8, 81, 2], [10, 79, 2], [12, 76, 4]],
  // A
  [[0, 73, 4], [4, 76, 2], [6, 81, 2], [8, 81, 2], [10, 76, 2], [12, 73, 4]],
];

const BRIDGE_BUILD = [
  // Bm
  [[0, 78, 2], [2, 74, 2], [4, 78, 2], [6, 81, 2], [8, 83, 2], [10, 81, 2], [12, 78, 2], [14, 74, 2]],
  // G
  [[0, 79, 2], [2, 83, 2], [4, 86, 2], [6, 83, 2], [8, 81, 2], [10, 79, 2], [12, 78, 2], [14, 74, 2]],
  // A
  [[0, 76, 2], [2, 81, 2], [4, 76, 2], [6, 81, 2], [8, 73, 2], [10, 76, 2], [12, 81, 2], [14, 85, 2]],
  // A (leads into final chorus)
  [[0, 81, 2], [2, 85, 2], [4, 81, 2], [6, 85, 2]],
];

const OUTRO_TAG = [
  // D
  [[0, 81, 2], [2, 78, 2], [4, 74, 2], [6, 78, 2], [8, 81, 2], [10, 86, 3], [14, 81, 2]],
  // D
  [[0, 78, 2], [2, 81, 2], [4, 86, 2], [6, 81, 1], [7, 78, 1], [8, 74, 2], [10, 78, 2], [12, 81, 2], [14, 86, 2]],
  // G
  [[0, 83, 2], [2, 79, 2], [4, 74, 2], [6, 79, 2], [8, 83, 2], [10, 86, 3], [14, 83, 2]],
  // A
  [[0, 81, 2], [2, 85, 2], [4, 81, 2], [6, 76, 2], [8, 73, 2], [10, 76, 2], [12, 81, 2], [14, 85, 2]],
];

const OUTRO_BUILD = [
  // G
  [[0, 79, 2], [2, 83, 2], [4, 86, 2], [6, 83, 2], [8, 81, 2], [10, 79, 2], [12, 78, 2], [14, 74, 2]],
  // A
  [[0, 76, 2], [2, 81, 2], [4, 76, 2], [6, 81, 2], [8, 73, 2], [10, 76, 2], [12, 81, 2], [14, 85, 2]],
];

// Bass patterns: [step, semitoneOffset, lenSteps, gain]
const BASS_BOUNCE = [
  [0, 0, 3, 0.16],
  [3, 0, 1.6, 0.105],
  [6, 7, 2, 0.12],
  [8, 0, 3, 0.15],
  [11, 0, 1.6, 0.105],
  [14, 12, 2, 0.1],
];
const BASS_DRIVE = [
  [0, 0, 2, 0.16],
  [2, 0, 1.6, 0.105],
  [4, 0, 1.8, 0.135],
  [6, 7, 1.6, 0.1],
  [8, 0, 2, 0.155],
  [10, 0, 1.6, 0.105],
  [12, 0, 1.8, 0.135],
  [14, 12, 1.6, 0.095],
];
const BASS_BRIDGE = [
  [0, 0, 5, 0.155],
  [6, 7, 2.4, 0.105],
  [8, 0, 5, 0.15],
  [14, 12, 2.2, 0.095],
];

const ARP_IDX = [0, 2, 1, 3, 2, 4, 3, 5];
const TOM_RUN = [196, 181, 166, 151, 137, 123, 110, 98];

function HIT(events, local) {
  for (let i = 0; i < events.length; i++) {
    if (events[i][0] === local) return events[i];
  }
  return null;
}

function playBass(kit, t, local, stepDur, chord, pattern, gainMul = 1) {
  for (let i = 0; i < pattern.length; i++) {
    const [s, off, len, g] = pattern[i];
    if (s !== local) continue;
    kit.bass(t, chord.root + off, {
      gain: g * gainMul,
      dur: Math.max(0.09, len * stepDur * 0.88),
      cutoff: 380,
      q: 0.8,
      attack: 0.014,
      sub: 0.24,
      bite: 0.12,
      pan: 0,
    });
  }
}

function arp8(kit, t, local, chord, gain = 0.042) {
  if (local % 2 !== 0) return;
  const k = local / 2;
  const note = chord.arp[ARP_IDX[k]];
  kit.pluck(t, note, {
    gain: k % 2 === 0 ? gain : gain * 0.85,
    dur: 0.3,
    cutoff: 3000,
    cutoffEnd: 750,
    q: 1.5,
    detune: 3,
    pan: k % 2 === 0 ? -0.22 : 0.22,
  });
}

function keysStab(kit, t, chord, gain = 0.037) {
  kit.chord(t, chord.stab, { voice: 'keys', gain, dur: 0.22, cutoff: 2400, attack: 0.008, pan: 0.16 });
}

function brassStab(kit, t, chord, stepDur, gain = 0.028) {
  kit.chord(t, chord.stab, {
    voice: 'brass',
    gain,
    dur: stepDur * 2.4,
    attack: 0.02,
    release: 0.06,
    cutoff: 800,
    cutoffPeak: 2100,
    q: 1.2,
    detune: 4,
    pan: -0.2,
  });
}

function fanfareAt(kit, t, stepDur, ev, final = false) {
  const [, midi, len] = ev;
  const dur = Math.max(0.09, len * stepDur * 0.82);
  const g = final ? 1.06 : 1;
  kit.brass(t, midi, {
    gain: 0.052 * g,
    dur,
    attack: 0.018,
    release: 0.07,
    cutoff: 900,
    cutoffPeak: 2500,
    q: 1.2,
    detune: 4,
    pan: -0.14,
  });
  kit.pluck(t, midi, {
    gain: 0.038 * g,
    dur: Math.min(0.32, dur + 0.06),
    cutoff: 3600,
    cutoffEnd: 1100,
    q: 1.6,
    detune: 3,
    pan: 0.14,
  });
  if (final) kit.bell(t, midi, { gain: 0.025, dur: 0.7, partials: [1, 2, 3], pan: 0.22 });
}

function chimeAt(kit, t, stepDur, ev, { short = false, withBrass = false } = {}) {
  const [, midi, len] = ev;
  const bellDur = short ? 0.5 : Math.min(1.25, Math.max(0.55, len * stepDur * 4.2));
  kit.bell(t, midi, { gain: 0.034, dur: bellDur, partials: [1, 2, 3], pan: 0.18 });
  kit.pluck(t, midi - 12, {
    gain: 0.031,
    dur: 0.24,
    cutoff: 3100,
    cutoffEnd: 900,
    q: 1.4,
    detune: 3,
    pan: -0.18,
  });
  if (withBrass) {
    kit.brass(t, midi - 12, {
      gain: 0.04,
      dur: Math.max(0.08, len * stepDur * 0.78),
      attack: 0.02,
      release: 0.07,
      cutoff: 880,
      cutoffPeak: 2300,
      q: 1.2,
      detune: 4,
      pan: -0.08,
    });
  }
}

function whistleAt(kit, t, stepDur, ev) {
  const [, midi, len] = ev;
  kit.whistle(t, midi, {
    gain: 0.05,
    dur: Math.max(0.15, len * stepDur * 0.88),
    attack: 0.045,
    release: 0.14,
    cutoff: 3200,
    vibrato: 8,
    vibratoRate: 5.2,
    pan: -0.15,
  });
}

// Sleigh-bell bed: shaker 8ths + "dashing" 16th ticks + hats/rim/open-hats.
function sleighBed(kit, t, local, { shaker8 = 0.013, tick = 0.011, hat8 = 0, openHat = 0, rimOff = 0 } = {}) {
  if (local % 2 === 0) {
    const beat = local % 4 === 0;
    if (shaker8) {
      kit.shaker(t, beat ? shaker8 * 1.18 : shaker8, { decay: 0.055, freq: 6500, pan: 0.26 });
    }
    if (beat) {
      if (hat8) kit.hat(t, hat8, { decay: 0.035, freq: 7000, pan: -0.1 });
    } else if (openHat) {
      kit.openHat(t, openHat, { decay: 0.12, freq: 6800, pan: 0.16 });
    } else if (hat8) {
      kit.hat(t, hat8 * 0.68, { decay: 0.035, freq: 7000, pan: -0.1 });
    }
    if (rimOff && !beat) kit.rim(t, rimOff, { freq: 2350, decay: 0.03, pan: 0.34 });
  }
  if (tick && local % 4 === 3) {
    kit.shaker(t, tick, { decay: 0.04, freq: 7600, pan: -0.24 });
  }
}

// Descending tom/snare run over `count` 16th steps starting at `start`.
function fillRun(kit, t, local, start, count) {
  const i = local - start;
  if (i < 0 || i >= count) return;
  const pos = count === 1 ? 0 : i / (count - 1);
  const f = TOM_RUN[Math.round(pos * (TOM_RUN.length - 1))];
  kit.tom(t, f, 0.058 + pos * 0.028, { decay: 0.15 + pos * 0.07, pan: 0.3 - pos * 0.6 });
  if (count >= 4 && i % 2 === 0) {
    kit.snare(t, 0.034 + pos * 0.016, { decay: 0.085, pan: -0.12 });
  }
}

export default {
  id: 'christmas',
  name: 'Tinsel Flyer',
  bpm: 124,
  stepsPerBar: 16,
  bars: 48,
  swing: 0.03,
  filterHz: 9500,
  volume: 1.1,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const sec = Math.floor(bar / 8);
    const sb = bar % 8;
    const chord = CHORDS[PROG[bar]];

    // ---- Warm pad on every chord change (short tail on the final bar).
    if (local === 0) {
      const soft = sec === 3 && sb < 4;
      const last = bar === info.bars - 1;
      kit.pad(t, stepDur * 16 * 0.88, chord.pad, {
        gain: soft ? 0.048 : 0.05,
        cutoff: soft ? 1300 : 1550,
        attack: soft ? 0.3 : 0.16,
        release: last ? 0.22 : 0.3,
        q: 0.6,
        detune: 4,
      });
    }

    // ================= Section 0: Intro (sleigh bells + pluck + pad) =========
    if (sec === 0) {
      arp8(kit, t, local, chord, 0.043);
      playBass(kit, t, local, stepDur, chord, BASS_BOUNCE, sb < 4 ? 0.88 : 0.97);
      if (sb < 4) {
        sleighBed(kit, t, local, {
          shaker8: 0.014,
          tick: sb >= 2 ? 0.01 : 0,
          rimOff: 0.018,
        });
      } else {
        sleighBed(kit, t, local, { shaker8: 0.014, tick: 0.011, hat8: 0.017, rimOff: 0.016 });
      }
      if (local === 0) kit.kick(t, 0.2);
      else if (local === 8) kit.kick(t, 0.17);
      if (sb >= 4) {
        if (local === 4 || local === 12) {
          kit.kick(t, 0.135);
          kit.snare(t, 0.045, { decay: 0.11 });
        }
        if (local === 0 || local === 8) {
          kit.bell(t, chord.arp[5], { gain: 0.026, dur: 0.85, partials: [1, 2, 3], pan: 0.22 });
        }
      }
      if (sb === 0 && local === 0) {
        kit.sparkle(t, chord.twinkle, { gain: 0.028, spacing: 0.07, decay: 1.0, pan: 0.18 });
      }
      if (sb === 4 && local === 0) {
        kit.sparkle(t, chord.twinkle, { gain: 0.026, spacing: 0.07, decay: 1.0, pan: -0.18 });
      }
      if (sb === 7 && local === 8) {
        kit.riser(t, stepDur * 8, { gain: 0.026, freq: 450, freqEnd: 5200, q: 1.1, pan: 0.05 });
      }
      if (sb === 7 && local >= 14) fillRun(kit, t, local, 14, 2);
    }

    // ================= Section 1: Fanfare verse ==============================
    else if (sec === 1) {
      const ev = HIT(FANFARE[sb], local);
      if (ev) fanfareAt(kit, t, stepDur, ev, false);
      playBass(kit, t, local, stepDur, chord, BASS_BOUNCE, 1);
      sleighBed(kit, t, local, {
        shaker8: 0.014,
        tick: 0.011,
        hat8: 0.019,
        openHat: sb % 2 === 1 ? 0.015 : 0,
      });
      if (local === 0) kit.kick(t, 0.21);
      else if (local === 4 || local === 12) kit.kick(t, 0.14);
      else if (local === 8) kit.kick(t, 0.2);
      if (local === 4 || local === 12) kit.snare(t, 0.054, { decay: 0.12 });
      if (local === 2 || local === 6 || local === 10 || local === 14) {
        keysStab(kit, t, chord, local === 14 ? 0.041 : 0.036);
      }
      if (sb === 0 && local === 0) {
        kit.crash(t, 0.032, { decay: 1.0, pan: 0.14 });
        kit.sparkle(t, chord.twinkle, { gain: 0.026, spacing: 0.07, decay: 1.0, pan: -0.18 });
      }
      if (sb === 7 && local === 8) {
        kit.riser(t, stepDur * 8, { gain: 0.028, freq: 420, freqEnd: 5600, q: 1.15, pan: -0.06 });
      }
      if (sb === 7 && local >= 12) fillRun(kit, t, local, 12, 4);
    }

    // ================= Section 2: Bell chorus ================================
    else if (sec === 2) {
      const ev = HIT(CHORUS_MELODY[sb], local);
      if (ev) chimeAt(kit, t, stepDur, ev);
      playBass(kit, t, local, stepDur, chord, BASS_DRIVE, 1);
      sleighBed(kit, t, local, { shaker8: 0.012, tick: 0.014, hat8: 0.018, openHat: 0.016 });
      if (local === 0) kit.kick(t, 0.21);
      else if (local === 4 || local === 12) kit.kick(t, 0.145);
      else if (local === 8) kit.kick(t, 0.2);
      else if (local === 14 && sb % 2 === 1) kit.kick(t, 0.095);
      if (local === 4 || local === 12) {
        kit.snare(t, 0.054, { decay: 0.12 });
        kit.clap(t, 0.038, { decay: 0.15, pan: 0.12 });
      }
      if (local === 0 || local === 8) brassStab(kit, t, chord, stepDur, 0.028);
      if (local === 2 || local === 6 || local === 10 || local === 14) keysStab(kit, t, chord, 0.036);
      if (sb === 0 && local === 0) {
        kit.crash(t, 0.035, { decay: 1.05, pan: 0.14 });
        kit.sparkle(t, chord.twinkle, { gain: 0.028, spacing: 0.068, decay: 1.05, pan: 0.16 });
      }
      if (sb === 4 && local === 0) {
        kit.crash(t, 0.026, { decay: 0.85, pan: -0.14 });
        kit.sparkle(t, chord.twinkle, { gain: 0.024, spacing: 0.068, decay: 0.95, pan: -0.16 });
      }
      if (sb === 3 && local >= 14) fillRun(kit, t, local, 14, 2);
      if (sb === 7 && local >= 12) fillRun(kit, t, local, 12, 4);
    }

    // ================= Section 3: Bridge + build =============================
    else if (sec === 3) {
      if (sb < 4) {
        const ev = HIT(BRIDGE_WHISTLE[sb], local);
        if (ev) whistleAt(kit, t, stepDur, ev);
        playBass(kit, t, local, stepDur, chord, BASS_BRIDGE, 1);
        arp8(kit, t, local, chord, 0.028);
        sleighBed(kit, t, local, { shaker8: 0.013, tick: 0.01, rimOff: 0.03 });
        if (local === 0) kit.kick(t, 0.145);
        else if (local === 8) kit.kick(t, 0.125);
        if (sb === 0 && local === 0) {
          kit.sparkle(t, chord.twinkle, { gain: 0.026, spacing: 0.085, decay: 1.3, pan: 0.16 });
        }
        if (sb === 2 && local === 0) {
          kit.sparkle(t, chord.twinkle, { gain: 0.022, spacing: 0.085, decay: 1.2, pan: -0.18 });
        }
        if (sb === 3 && local >= 14) fillRun(kit, t, local, 14, 2);
      } else {
        const ev = HIT(BRIDGE_BUILD[sb - 4], local);
        if (ev) chimeAt(kit, t, stepDur, ev, { withBrass: sb >= 6 });
        const boost = sb >= 6 ? 1 : 0.88;
        playBass(kit, t, local, stepDur, chord, BASS_DRIVE, sb >= 6 ? 1.02 : 0.96);
        sleighBed(kit, t, local, {
          shaker8: 0.013,
          tick: 0.012,
          hat8: 0.018,
          openHat: sb % 2 === 1 ? 0.015 : 0,
        });
        if (local === 0) kit.kick(t, 0.18 * boost);
        else if (local === 8) kit.kick(t, 0.17 * boost);
        else if (local === 4 || local === 12) kit.kick(t, 0.13 * boost);
        if (local === 4) kit.snare(t, 0.05, { decay: 0.11 });
        if (local === 12 && sb < 7) kit.snare(t, 0.05, { decay: 0.11 });
        if (sb >= 6 && (local === 4 || local === 12)) {
          kit.clap(t, 0.032, { decay: 0.14, pan: 0.12 });
        }
        if (local === 2 || local === 6 || local === 10 || local === 14) keysStab(kit, t, chord, 0.034);
        if (sb >= 6 && (local === 0 || local === 8)) brassStab(kit, t, chord, stepDur, 0.026);
        if (sb === 4 && local === 0) kit.crash(t, 0.023, { decay: 0.75, pan: -0.12 });
        if (sb === 7) {
          // Bar 31: snare roll + tom run + riser into the final chorus.
          if (local === 4) {
            kit.riser(t, stepDur * 12, { gain: 0.036, freq: 340, freqEnd: 6600, q: 1.2, pan: 0 });
          }
          if (local >= 8) {
            const p = (local - 8) / 7;
            kit.snare(t, 0.028 + p * 0.03, { decay: 0.08, pan: local % 2 ? 0.1 : -0.1 });
          }
          if (local >= 12) fillRun(kit, t, local, 12, 4);
          if (local === 14) kit.clap(t, 0.036, { decay: 0.14, pan: 0.1 });
        }
      }
    }

    // ================= Section 4: Final chorus ===============================
    else if (sec === 4) {
      const ev = HIT(FANFARE[sb], local);
      if (ev) fanfareAt(kit, t, stepDur, ev, true);
      playBass(kit, t, local, stepDur, chord, BASS_DRIVE, 1.05);
      sleighBed(kit, t, local, { shaker8: 0.013, tick: 0.015, hat8: 0.019, openHat: 0.016 });
      if (local === 0) kit.kick(t, 0.22);
      else if (local === 4 || local === 12) kit.kick(t, 0.15);
      else if (local === 8) kit.kick(t, 0.21);
      else if (local === 14 && sb % 2 === 1) kit.kick(t, 0.1);
      else if (local === 15 && sb === 7) kit.kick(t, 0.08);
      if (local === 4 || local === 12) {
        kit.snare(t, 0.058, { decay: 0.12 });
        kit.clap(t, 0.04, { decay: 0.15, pan: 0.12 });
      }
      if (local === 0 || local === 8) brassStab(kit, t, chord, stepDur, 0.028);
      if (local === 2 || local === 6 || local === 10 || local === 14) keysStab(kit, t, chord, 0.038);
      if (sb === 0 && local === 0) {
        kit.crash(t, 0.038, { decay: 1.1, pan: 0.14 });
        kit.sparkle(t, chord.twinkle, { gain: 0.03, spacing: 0.065, decay: 1.15, pan: 0.16 });
      }
      if (sb === 4 && local === 0) {
        kit.crash(t, 0.03, { decay: 0.9, pan: -0.14 });
        kit.sparkle(t, chord.twinkle, { gain: 0.026, spacing: 0.065, decay: 1.0, pan: -0.18 });
      }
      if (sb === 3 && local >= 12) fillRun(kit, t, local, 12, 4);
      if (sb === 7) {
        if (local === 8) {
          kit.riser(t, stepDur * 8, { gain: 0.032, freq: 400, freqEnd: 6400, q: 1.15, pan: 0.06 });
        }
        if (local >= 8) fillRun(kit, t, local, 8, 8);
      }
    }

    // ================= Section 5: Outro / turnaround =========================
    else {
      if (sb < 4) {
        const ev = HIT(OUTRO_TAG[sb], local);
        if (ev) chimeAt(kit, t, stepDur, ev, { withBrass: true });
        playBass(kit, t, local, stepDur, chord, BASS_DRIVE, 1.03);
        sleighBed(kit, t, local, { shaker8: 0.012, tick: 0.014, hat8: 0.018, openHat: 0.015 });
        if (local === 0) kit.kick(t, 0.21);
        else if (local === 4 || local === 12) kit.kick(t, 0.145);
        else if (local === 8) kit.kick(t, 0.2);
        if (local === 4 || local === 12) {
          kit.snare(t, 0.055, { decay: 0.12 });
          kit.clap(t, 0.036, { decay: 0.15, pan: 0.12 });
        }
        if (local === 0 || local === 8) brassStab(kit, t, chord, stepDur, 0.027);
        if (local === 2 || local === 6 || local === 10 || local === 14) keysStab(kit, t, chord, 0.036);
        if (sb === 0 && local === 0) {
          kit.crash(t, 0.036, { decay: 1.0, pan: 0.14 });
          kit.sparkle(t, chord.twinkle, { gain: 0.028, spacing: 0.068, decay: 1.05, pan: -0.16 });
        }
        if (sb === 3 && local >= 14) fillRun(kit, t, local, 14, 2);
      } else if (sb < 6) {
        // Bars 44-45: playful sleigh-bell + pluck interlude.
        playBass(kit, t, local, stepDur, chord, BASS_BOUNCE, 0.94);
        arp8(kit, t, local, chord, 0.041);
        sleighBed(kit, t, local, {
          shaker8: 0.015,
          tick: 0.012,
          rimOff: 0.022,
          openHat: local === 6 || local === 14 ? 0.014 : 0,
        });
        if (local === 0) kit.kick(t, 0.19);
        else if (local === 8) kit.kick(t, 0.17);
        if (local === 4 || local === 12) kit.rim(t, 0.032, { freq: 2050, decay: 0.035, pan: 0.2 });
        if (local === 0 || local === 10) {
          kit.bell(t, chord.arp[4], { gain: 0.027, dur: 0.9, partials: [1, 2, 3], pan: 0.22 });
        } else if (local === 6 || local === 14) {
          kit.bell(t, chord.arp[5], { gain: 0.025, dur: 0.85, partials: [1, 2, 3], pan: -0.2 });
        }
        if (sb === 4 && local === 0) {
          kit.sparkle(t, chord.twinkle, { gain: 0.024, spacing: 0.075, decay: 1.05, pan: 0.16 });
        }
        if (sb === 5 && local >= 14) fillRun(kit, t, local, 14, 2);
      } else {
        // Bars 46-47: lift back into the loop.
        const ev = HIT(OUTRO_BUILD[sb - 6], local);
        if (ev) chimeAt(kit, t, stepDur, ev, { withBrass: true, short: bar === info.bars - 1 });
        playBass(kit, t, local, stepDur, chord, BASS_DRIVE, 1.02);
        sleighBed(kit, t, local, { shaker8: 0.013, tick: 0.015, hat8: 0.018, openHat: 0.015 });
        if (local === 0) kit.kick(t, 0.21);
        else if (local === 4 || local === 12) kit.kick(t, 0.145);
        else if (local === 8) kit.kick(t, 0.2);
        if (local === 4) kit.snare(t, 0.055, { decay: 0.12 });
        if (local === 12 && sb === 6) kit.snare(t, 0.055, { decay: 0.12 });
        if (local === 4 || (local === 12 && sb === 6)) {
          kit.clap(t, 0.037, { decay: 0.15, pan: 0.12 });
        }
        if (local === 2 || local === 6 || local === 10 || local === 14) keysStab(kit, t, chord, 0.037);
        if (local === 0 || local === 8) brassStab(kit, t, chord, stepDur, 0.027);
        if (sb === 6 && local === 0) {
          kit.crash(t, 0.03, { decay: 0.9, pan: -0.14 });
          kit.sparkle(t, chord.twinkle, { gain: 0.026, spacing: 0.068, decay: 1.0, pan: 0.16 });
        }
        if (sb === 7) {
          if (local === 0) kit.crash(t, 0.028, { decay: 0.7, pan: 0.12 });
          if (local === 4) {
            kit.riser(t, stepDur * 12, { gain: 0.036, freq: 360, freqEnd: 6600, q: 1.2, pan: 0 });
          }
          if (local >= 8) fillRun(kit, t, local, 8, 8);
          if (local === 8) {
            kit.sparkle(t, [74, 78, 81, 85, 86], { gain: 0.026, spacing: 0.06, decay: 0.9, pan: -0.14 });
          }
        }
      }
    }
  },
};
