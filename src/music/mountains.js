// Alpine Ascent — Mountains circuit theme (E major, 132 BPM).
// A soaring alpine eurobeat-orchestral anthem: wide detuned pads, sun-on-snow
// bell/pluck arpeggios, a heroic ascending whistle lead, galloping bass and
// four-on-the-floor drums with tom fills and builds that feel like climbing.

const CHORDS = [
  { root: 40, pad: [52, 59, 64, 68, 71], air: [76, 80, 83], stab: [64, 68, 71], arp: [76, 80, 83, 88] }, // E
  { root: 35, pad: [47, 54, 59, 63, 66], air: [71, 75, 78], stab: [63, 66, 71], arp: [78, 83, 87, 90] }, // B
  { root: 37, pad: [49, 56, 61, 64, 68], air: [73, 76, 80], stab: [61, 64, 68], arp: [76, 80, 85, 88] }, // C#m
  { root: 33, pad: [45, 52, 57, 61, 64], air: [69, 73, 76], stab: [61, 64, 69], arp: [76, 81, 85, 88] }, // A
];

// 8-bar progression: E  B  C#m  A | E  B  A  B
const PROG = [0, 1, 2, 3, 0, 1, 3, 1];

// Melodies: per bar, [localStep, midi, lengthInSteps].
const THEME_A = [
  [[0, 76, 4], [4, 80, 2], [6, 83, 4], [10, 80, 2], [12, 83, 2], [14, 80, 2]],
  [[0, 78, 2], [2, 83, 2], [4, 87, 4], [8, 85, 2], [10, 83, 2], [12, 78, 4]],
  [[0, 85, 3], [4, 83, 2], [6, 80, 2], [8, 76, 4], [12, 80, 2], [14, 83, 2]],
  [[0, 85, 2], [2, 81, 2], [4, 85, 2], [6, 88, 4], [10, 85, 2], [12, 81, 4]],
  [[0, 83, 4], [4, 80, 4], [8, 76, 2], [10, 80, 2], [12, 83, 2], [14, 80, 2]],
  [[0, 87, 3], [4, 85, 2], [6, 83, 2], [8, 78, 2], [10, 83, 2], [12, 87, 4]],
  [[0, 88, 2], [2, 85, 2], [4, 81, 4], [8, 85, 2], [10, 88, 2], [12, 85, 4]],
  [[0, 83, 2], [2, 87, 2], [4, 85, 2], [6, 83, 2], [8, 87, 2], [10, 90, 5]],
];

const THEME_B = [
  [[0, 83, 2], [2, 80, 2], [4, 83, 2], [6, 88, 4], [10, 83, 2], [12, 80, 2], [14, 83, 2]],
  [[0, 85, 3], [4, 87, 2], [6, 90, 4], [10, 87, 2], [12, 85, 2], [14, 83, 2]],
  [[0, 88, 3], [4, 85, 2], [6, 83, 2], [8, 80, 2], [10, 83, 2], [12, 85, 4]],
  [[0, 81, 2], [2, 85, 2], [4, 88, 4], [8, 85, 2], [10, 88, 2], [12, 85, 2], [14, 81, 2]],
  [[0, 88, 2], [2, 83, 2], [4, 80, 2], [6, 76, 2], [8, 80, 2], [10, 83, 2], [12, 88, 4]],
  [[0, 90, 3], [4, 87, 2], [6, 85, 2], [8, 83, 2], [10, 85, 2], [12, 87, 4]],
  [[0, 88, 2], [2, 85, 2], [4, 81, 2], [6, 85, 2], [8, 88, 2], [10, 85, 2], [12, 81, 4]],
  [[0, 83, 2], [2, 85, 2], [4, 87, 2], [6, 90, 4], [10, 87, 2], [12, 90, 4]],
];

const THEME_C = [
  [[0, 76, 2], [2, 80, 2], [4, 83, 4], [8, 88, 4], [12, 83, 2], [14, 80, 2]],
  [[0, 87, 2], [2, 90, 2], [4, 87, 2], [6, 83, 2], [8, 78, 4], [12, 83, 4]],
  [[0, 88, 3], [4, 85, 2], [6, 88, 2], [8, 85, 2], [10, 80, 2], [12, 85, 2], [14, 88, 2]],
  [[0, 88, 4], [4, 85, 2], [6, 88, 2], [8, 85, 4], [12, 81, 4]],
  [[0, 83, 2], [2, 87, 2], [4, 88, 4], [8, 83, 2], [10, 80, 2], [12, 76, 4]],
  [[0, 87, 4], [4, 83, 2], [6, 87, 2], [8, 90, 4], [12, 87, 2], [14, 83, 2]],
  [[0, 85, 2], [2, 88, 2], [4, 85, 2], [6, 81, 2], [8, 85, 2], [10, 88, 2], [12, 85, 2], [14, 81, 2]],
  [[0, 83, 2], [2, 87, 2], [4, 90, 6], [12, 87, 4]],
];

const BREAK_MELODY = [
  [[0, 76, 6], [8, 80, 4], [12, 83, 4]],
  [[0, 87, 6], [8, 83, 4], [12, 78, 4]],
  [[0, 85, 6], [8, 80, 4], [12, 76, 4]],
  [[0, 81, 2], [2, 85, 2], [4, 88, 4], [8, 85, 2], [10, 88, 2], [12, 88, 4]],
];

const BUILD_MELODY = [
  [[0, 76, 2], [2, 80, 2], [4, 83, 2], [6, 88, 4], [10, 83, 2], [12, 88, 4]],
  [[0, 78, 2], [2, 83, 2], [4, 87, 2], [6, 90, 4], [10, 87, 2], [12, 90, 4]],
  [[0, 81, 2], [2, 85, 2], [4, 88, 4], [8, 85, 2], [10, 88, 2], [12, 90, 4]],
  [[0, 83, 2], [2, 87, 2], [4, 90, 6], [12, 87, 4]],
];

const BELL8 = [0, 2, 1, 3, 2, 1, 3, 2];
const BELL16 = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 3, 2, 1];
const PLUCK16 = [0, 1, 2, 3, 2, 1, 0, 1, 0, 1, 2, 3, 2, 3, 2, 1];
// 8th + two 16th "gallop" pattern per beat: steps 0, 2-3, 4, 6-7, ...
const GALLOP = [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1];

const CRASHES = {
  0: 0.026, 4: 0.02, 8: 0.038, 12: 0.022, 16: 0.038, 20: 0.022,
  24: 0.044, 28: 0.024, 32: 0.034, 36: 0.04, 40: 0.046, 44: 0.04, 47: 0.034,
};

const SPARKLES = {
  0: 0.032, 4: 0.026, 8: 0.032, 12: 0.028, 16: 0.032, 20: 0.03,
  24: 0.034, 28: 0.03, 32: 0.036, 34: 0.03, 36: 0.03, 40: 0.036, 44: 0.034, 47: 0.03,
};

// start local step, length in steps, gain
const RISERS = {
  3: [8, 8, 0.03],
  7: [8, 8, 0.034],
  15: [8, 8, 0.034],
  23: [4, 12, 0.038],
  35: [0, 16, 0.036],
  39: [4, 12, 0.04],
  47: [8, 8, 0.028],
};

function scheduleBass(kit, t, local, bar, stepDur, sec, root) {
  if (sec === 0) {
    if (local === 0) kit.bass(t, root, { gain: 0.105, dur: stepDur * 7.2, cutoff: 260, attack: 0.03 });
    else if (local === 8) kit.bass(t, root, { gain: 0.092, dur: stepDur * 6.8, cutoff: 260, attack: 0.03 });
    return;
  }
  if (sec === 8 && bar < 35) {
    if (local === 0) kit.bass(t, root, { gain: 0.1, dur: stepDur * 14, cutoff: 250, attack: 0.045 });
    else if (local === 8) kit.bass(t, root, { gain: 0.082, dur: stepDur * 7, cutoff: 250, attack: 0.045 });
    return;
  }
  if (sec === 1 || (sec === 8 && bar === 35)) {
    if (local % 2 === 0) {
      const off = local === 12 ? 12 : local === 14 ? 7 : 0;
      kit.bass(t, root + off, { gain: 0.12, dur: stepDur * 1.7, cutoff: 360, attack: 0.015, bite: 0.12 });
    }
    return;
  }
  const heavy = (sec >= 4 && sec <= 7) || sec >= 10;
  const build = sec === 9;
  const verse = sec === 2 || sec === 3;
  if (!(heavy || build || verse) || !GALLOP[local]) return;
  let off = 0;
  if (heavy) {
    if (local === 7) off = 12;
    else if (local === 14) off = 7;
    else if (local === 15) off = 12;
  } else if (verse) {
    if (local === 7) off = 12;
    else if (local === 15) off = 7;
  } else {
    if (local === 7) off = 12;
    else if (local === 14) off = 7;
    else if (local === 15) off = 12;
  }
  kit.bass(t, root + off, {
    gain: heavy || build ? 0.134 : 0.128,
    dur: stepDur * 1.5,
    cutoff: heavy || build ? 400 : 360,
    attack: 0.012,
    bite: 0.16,
  });
}

function scheduleArp(kit, t, local, sec, c) {
  if (sec === 0) {
    if (local % 2 === 0) {
      const i = local >> 1;
      kit.bell(t, c.arp[BELL8[i]], { gain: 0.036, dur: 0.55, attack: 0.003, pan: i % 2 ? 0.32 : -0.32 });
    }
    return;
  }
  if (sec === 1) {
    kit.bell(t, c.arp[BELL16[local]], { gain: 0.03, dur: 0.34, attack: 0.003, pan: local % 2 ? 0.3 : -0.3 });
    return;
  }
  if (sec === 2) {
    kit.pluck(t, c.arp[PLUCK16[local]], {
      gain: 0.036, dur: 0.17, cutoff: 2800, cutoffEnd: 900, q: 1.8, pan: local % 2 ? 0.28 : -0.28,
    });
    return;
  }
  if (sec === 3) {
    kit.pluck(t, c.arp[PLUCK16[local]], {
      gain: 0.036, dur: 0.17, cutoff: 2900, cutoffEnd: 950, q: 1.8, pan: local % 2 ? 0.28 : -0.28,
    });
    if (local % 2 === 0) {
      const i = local >> 1;
      kit.bell(t, c.arp[BELL8[i]], { gain: 0.026, dur: 0.4, attack: 0.003, pan: i % 2 ? -0.35 : 0.35 });
    }
    return;
  }
  if (sec >= 4 && sec <= 7) {
    kit.bell(t, c.arp[BELL16[local]], { gain: 0.031, dur: 0.32, attack: 0.003, pan: local % 2 ? 0.32 : -0.32 });
    if (local % 2 === 0) {
      const i = local >> 1;
      kit.pluck(t, c.arp[BELL8[i]], {
        gain: 0.033, dur: 0.15, cutoff: 3000, cutoffEnd: 1000, q: 1.9, pan: i % 2 ? -0.3 : 0.3,
      });
    }
    return;
  }
  if (sec === 8) {
    kit.bell(t, c.arp[BELL16[local]], { gain: 0.033, dur: 0.62, attack: 0.004, pan: local % 2 ? 0.38 : -0.38 });
    return;
  }
  if (sec === 9) {
    kit.pluck(t, c.arp[PLUCK16[local]], {
      gain: 0.036, dur: 0.17, cutoff: 3000, cutoffEnd: 950, q: 1.8, pan: local % 2 ? 0.28 : -0.28,
    });
    if (local % 2 === 0) {
      const i = local >> 1;
      kit.bell(t, c.arp[BELL8[i]], { gain: 0.027, dur: 0.4, attack: 0.003, pan: i % 2 ? -0.35 : 0.35 });
    }
    return;
  }
  // Final chorus: full 16th bell + pluck shimmer.
  kit.bell(t, c.arp[BELL16[local]], { gain: 0.032, dur: 0.34, attack: 0.003, pan: local % 2 ? 0.32 : -0.32 });
  kit.pluck(t, c.arp[PLUCK16[local]], {
    gain: 0.034, dur: 0.17, cutoff: 3100, cutoffEnd: 1000, q: 1.9, pan: local % 2 ? -0.28 : 0.28,
  });
}

function scheduleBrass(kit, t, local, stepDur, sec, c) {
  const stabs = sec === 3 || (sec >= 4 && sec <= 7) || sec === 9 || sec >= 10;
  if (!stabs) return;
  if (local !== 2 && local !== 6 && local !== 10 && local !== 14) return;
  const gain =
    sec === 3 ? 0.036 :
    sec === 4 || sec === 5 ? 0.043 :
    sec === 9 ? 0.041 :
    sec === 6 || sec === 7 ? 0.047 : 0.05;
  const dur = stepDur * 1.5;
  const pan = local === 2 || local === 10 ? -0.18 : 0.18;
  for (const n of c.stab) {
    kit.brass(t, n, { gain, dur, attack: 0.014, release: 0.09, cutoff: 1200, cutoffPeak: 3400, q: 1.4, detune: 6, pan });
  }
}

function scheduleMelody(kit, t, local, bar, stepDur, sec) {
  let pattern = null;
  let idx = 0;
  let mode = 'solo';
  if (sec === 1) {
    pattern = THEME_A; idx = bar; mode = 'soft';
  } else if (sec === 2 || sec === 3) {
    pattern = THEME_A; idx = bar - 8; mode = sec === 3 ? 'full' : 'solo';
  } else if (sec === 4 || sec === 5) {
    pattern = THEME_B; idx = bar - 16; mode = 'full';
  } else if (sec === 6 || sec === 7) {
    pattern = THEME_C; idx = bar - 24; mode = 'grand';
  } else if (sec === 8) {
    pattern = BREAK_MELODY; idx = bar - 32; mode = 'break';
  } else if (sec === 9) {
    pattern = BUILD_MELODY; idx = bar - 36; mode = 'full';
  } else if (sec === 10 || sec === 11) {
    pattern = THEME_C; idx = bar - 40; mode = 'final';
  }
  if (!pattern) return;
  const notes = pattern[idx];
  if (!notes) return;
  for (const [s, midi, len] of notes) {
    if (s !== local) continue;
    const dur = Math.max(0.14, len * stepDur * 0.88);
    if (mode === 'soft') {
      kit.whistle(t, midi, { gain: 0.046, dur, release: 0.18, attack: 0.05, cutoff: 2600, vibrato: 9, vibratoRate: 5.0, pan: -0.08 });
    } else if (mode === 'solo') {
      kit.whistle(t, midi, { gain: 0.058, dur, release: 0.18, attack: 0.05, cutoff: 2800, vibrato: 9, vibratoRate: 5.2, pan: -0.06 });
    } else if (mode === 'full') {
      kit.whistle(t, midi, { gain: 0.06, dur, release: 0.18, attack: 0.045, cutoff: 2900, vibrato: 9, vibratoRate: 5.2, pan: -0.06 });
      kit.lead(t, midi - 12, { gain: 0.034, dur, release: 0.12, attack: 0.02, cutoff: 2300, q: 1.7, detune: 6, pan: 0.12 });
    } else if (mode === 'break') {
      kit.whistle(t, midi, { gain: 0.05, dur, release: 0.28, attack: 0.07, cutoff: 2400, vibrato: 10, vibratoRate: 4.8, pan: -0.08 });
      kit.bell(t, midi, { gain: 0.024, dur: Math.max(0.55, dur * 1.4), attack: 0.004, pan: 0.28 });
    } else {
      kit.whistle(t, midi, {
        gain: mode === 'final' ? 0.064 : 0.062, dur, release: 0.18, attack: 0.04,
        cutoff: 3000, vibrato: 9, vibratoRate: 5.3, pan: -0.06,
      });
      kit.lead(t, midi - 12, {
        gain: mode === 'final' ? 0.036 : 0.034, dur, release: 0.12, attack: 0.018,
        cutoff: 2400, q: 1.7, detune: 6, pan: 0.12,
      });
      if (mode === 'final') {
        kit.brass(t, midi - 12, {
          gain: 0.04, dur, attack: 0.02, release: 0.12, cutoff: 1500, cutoffPeak: 3200, q: 1.3, detune: 5, pan: 0.2,
        });
      }
    }
  }
}

function scheduleDrums(kit, t, local, bar, sec) {
  const coreBreak = sec === 8 && bar < 35;

  // Kick
  if (coreBreak) {
    if (local === 0 || local === 8) {
      kit.kick(t, 0.14, { pitch: 104, end: 44, decay: 0.32, pitchTime: 0.11 });
    }
  } else {
    if (local === 0 || local === 4 || local === 8 || local === 12) {
      const g = sec === 0 ? 0.175 : local === 0 ? 0.21 : 0.195;
      kit.kick(t, g, { pitch: 126, end: 46, decay: 0.28, pitchTime: 0.12 });
    }
    if (((sec >= 4 && sec <= 7) || sec >= 10) && local === 14) {
      kit.kick(t, 0.115, { pitch: 120, end: 46, decay: 0.2, pitchTime: 0.09 });
    }
  }

  // Backbeat / rim
  if (sec === 0) {
    if (local === 4 || local === 12) kit.rim(t, 0.032, { freq: 1850, decay: 0.035, pan: 0.14 });
  } else if (coreBreak) {
    if (local % 4 === 0) kit.rim(t, 0.027, { freq: 1900, decay: 0.04, pan: local % 8 === 0 ? -0.16 : 0.16 });
  } else if (local === 4 || local === 12) {
    if (sec === 1) {
      kit.snare(t, 0.052, { pan: 0.05 });
    } else {
      const big = (sec >= 6 && sec <= 7) || sec >= 10;
      kit.snare(t, big ? 0.064 : 0.059, { pan: 0.05 });
      kit.clap(t, big ? 0.05 : 0.043, { pan: -0.08, decay: 0.15 });
    }
  }

  // Hats, shaker, ride
  if (sec === 0) {
    if (local % 2 === 0) kit.hat(t, local % 4 === 0 ? 0.018 : 0.014, { pan: 0.18, decay: 0.04 });
    else kit.shaker(t, 0.008, { pan: local % 4 === 1 ? -0.3 : 0.3, decay: 0.05 });
  } else if (coreBreak) {
    if (local % 2 === 0) kit.shaker(t, 0.011, { pan: local % 4 === 0 ? -0.32 : 0.32, decay: 0.05 });
    if (bar >= 33 && (local === 2 || local === 6 || local === 10 || local === 14)) {
      kit.hat(t, 0.013, { pan: 0.2, decay: 0.045 });
    }
  } else {
    const big = (sec >= 6 && sec <= 7) || sec >= 10;
    if (local % 4 === 0) kit.hat(t, big ? 0.023 : sec === 1 ? 0.021 : 0.022, { pan: 0.2, decay: 0.04 });
    if (local === 2 || local === 6 || local === 10 || local === 14) {
      kit.openHat(t, big ? 0.025 : sec === 1 ? 0.02 : 0.022, { decay: 0.13, pan: -0.22 });
    }
    if (local % 2 === 1) {
      kit.shaker(t, big ? 0.013 : 0.011, { pan: local % 4 === 1 ? -0.32 : 0.32, decay: 0.05 });
    }
    if (big && (local === 0 || local === 8)) {
      kit.ride(t, 0.018, { decay: 0.26, pan: 0.3 });
    }
  }

  // Galloping tom pickups
  const gallop = (sec >= 4 && sec <= 7) || sec === 9 || sec >= 10;
  if (gallop) {
    if (local === 3) kit.tom(t, 232, 0.058, { decay: 0.12, pitchTime: 0.07, pan: -0.22 });
    else if (local === 7) kit.tom(t, 200, 0.056, { decay: 0.12, pitchTime: 0.07, pan: 0.22 });
    else if (local === 11 || local === 15) {
      const fillBar = bar === 7 || bar === 11 || bar === 15 || bar === 19 || bar === 23 ||
        bar === 31 || bar === 35 || bar === 39 || bar === 47;
      if (!fillBar) {
        if (local === 11) kit.tom(t, 172, 0.056, { decay: 0.12, pitchTime: 0.07, pan: -0.18 });
        else kit.tom(t, 148, 0.062, { decay: 0.13, pitchTime: 0.08, pan: 0.18 });
      }
    }
  }
}

function scheduleFill(kit, t, local, bar) {
  const sn = (g) => kit.snare(t, g, { decay: 0.09, pan: 0.06 });
  const tm = (freq, g, pan) => kit.tom(t, freq, g, { decay: 0.12, pitchTime: 0.08, pan });

  if (bar === 3) {
    if (local === 12) sn(0.022);
    else if (local === 14) { sn(0.03); tm(190, 0.055, -0.15); }
    else if (local === 15) { sn(0.036); tm(155, 0.058, 0.15); }
  } else if (bar === 7) {
    if (local === 8) sn(0.026);
    else if (local === 10) sn(0.032);
    else if (local === 12) { sn(0.038); tm(235, 0.06, -0.2); }
    else if (local === 13) { sn(0.044); tm(205, 0.06, 0.18); }
    else if (local === 14) { sn(0.05); tm(175, 0.06, -0.16); }
    else if (local === 15) { sn(0.058); tm(145, 0.062, 0.16); }
  } else if (bar === 11) {
    if (local === 14) { sn(0.036); tm(190, 0.056, -0.15); }
    else if (local === 15) { sn(0.052); tm(150, 0.06, 0.15); }
  } else if (bar === 15) {
    if (local === 12) { sn(0.036); tm(240, 0.062, -0.2); }
    else if (local === 13) { sn(0.044); tm(205, 0.062, 0.18); }
    else if (local === 14) { sn(0.052); tm(170, 0.062, -0.16); }
    else if (local === 15) { sn(0.06); tm(140, 0.064, 0.16); }
  } else if (bar === 19) {
    if (local === 14) { sn(0.04); tm(190, 0.058, -0.15); }
    else if (local === 15) { sn(0.055); tm(150, 0.062, 0.15); }
  } else if (bar === 23) {
    if (local === 8) sn(0.028);
    else if (local === 10) { sn(0.034); tm(235, 0.06, -0.22); }
    else if (local === 11) tm(215, 0.06, 0.2);
    else if (local === 12) { sn(0.042); tm(195, 0.062, -0.18); }
    else if (local === 13) { sn(0.048); tm(170, 0.062, 0.18); }
    else if (local === 14) { sn(0.054); tm(150, 0.064, -0.15); }
    else if (local === 15) { sn(0.06); tm(130, 0.066, 0.15); }
  } else if (bar === 31) {
    if (local === 12) { sn(0.04); tm(240, 0.064, -0.2); }
    else if (local === 13) { sn(0.047); tm(205, 0.064, 0.18); }
    else if (local === 14) { sn(0.054); tm(170, 0.064, -0.16); }
    else if (local === 15) { sn(0.06); tm(140, 0.064, 0.16); }
  } else if (bar === 35) {
    if (local === 8) sn(0.028);
    else if (local === 10) sn(0.036);
    else if (local === 12) { sn(0.044); tm(240, 0.06, -0.2); }
    else if (local === 13) { sn(0.05); tm(205, 0.06, 0.18); }
    else if (local === 14) { sn(0.055); tm(170, 0.06, -0.16); }
    else if (local === 15) { sn(0.06); tm(140, 0.062, 0.16); }
  } else if (bar === 39) {
    if (local === 4) sn(0.026);
    else if (local === 6) sn(0.032);
    else if (local === 8) { sn(0.038); tm(245, 0.062, -0.22); }
    else if (local === 9) { sn(0.041); tm(230, 0.062, 0.2); }
    else if (local === 10) { sn(0.044); tm(210, 0.062, -0.2); }
    else if (local === 11) { sn(0.047); tm(195, 0.062, 0.18); }
    else if (local === 12) { sn(0.05); tm(180, 0.062, -0.18); }
    else if (local === 13) { sn(0.053); tm(165, 0.062, 0.18); }
    else if (local === 14) { sn(0.056); tm(150, 0.062, -0.16); }
    else if (local === 15) { sn(0.06); tm(135, 0.064, 0.16); }
  } else if (bar === 47) {
    if (local === 10) { sn(0.036); tm(230, 0.06, -0.2); }
    else if (local === 11) tm(210, 0.06, 0.18);
    else if (local === 12) { sn(0.044); tm(190, 0.062, -0.18); }
    else if (local === 13) { sn(0.049); tm(170, 0.062, 0.18); }
    else if (local === 14) { sn(0.054); tm(150, 0.062, -0.16); }
    else if (local === 15) { sn(0.06); tm(132, 0.064, 0.16); }
  }
}

export default {
  id: 'mountains',
  name: 'Alpine Ascent',
  bpm: 132,
  stepsPerBar: 16,
  bars: 48,
  filterHz: 11000,
  volume: 1.03,

  schedule(kit, step, t, info) {
    const { local, bar, stepDur } = info;
    const sec = Math.floor(bar / 4); // 12 four-bar blocks
    const c = CHORDS[PROG[bar % 8]];
    const barSec = stepDur * 16;

    // ---- Pads: wide detuned triangle warmth + cold-bright saw air layer ----
    if (local === 0) {
      const last = bar === 47;
      const brk = sec === 8;
      const peak = ((sec >= 6 && sec <= 7) || sec >= 10);
      const lowGain = brk ? 0.062 : peak ? 0.056 : 0.052;
      const airGain = brk ? 0.038 : peak ? 0.035 : 0.03;
      const lowCut = brk ? 1700 : peak ? 1900 : sec >= 4 ? 1650 : 1400;
      const airCut = brk ? 2900 : peak ? 3000 : sec >= 4 ? 2600 : 2200;
      const atk = brk ? 0.65 : 0.28;
      kit.pad(t, barSec * 0.98, c.pad, {
        gain: lowGain, attack: atk, release: last ? 0.28 : brk ? 0.85 : 0.55,
        cutoff: lowCut, detune: 8, wave: 'triangle', shimmer: 0.46, pan: -0.36,
      });
      kit.pad(t, barSec * 0.98, c.air, {
        gain: airGain, attack: atk + 0.08, release: last ? 0.25 : brk ? 0.85 : 0.5,
        cutoff: airCut, detune: 12, wave: 'sawtooth', shimmer: 0.32, pan: 0.36,
      });
    }

    // ---- Bass, arps, brass, melody, drums, fills ----
    scheduleBass(kit, t, local, bar, stepDur, sec, c.root);
    scheduleArp(kit, t, local, sec, c);
    scheduleBrass(kit, t, local, stepDur, sec, c);
    scheduleMelody(kit, t, local, bar, stepDur, sec);
    scheduleDrums(kit, t, local, bar, sec);
    scheduleFill(kit, t, local, bar);

    // ---- Transitions: crashes, sun-on-snow sparkles, risers ----
    if (local === 0) {
      const crashGain = CRASHES[bar];
      if (crashGain !== undefined) {
        kit.crash(t, crashGain, { decay: bar === 32 ? 2.0 : 1.45, pan: bar % 8 === 0 ? 0.15 : -0.15 });
      }
      const sparkGain = SPARKLES[bar];
      if (sparkGain !== undefined) {
        const run = [c.arp[0], c.arp[1], c.arp[2], c.arp[3], c.arp[2], c.arp[3], c.arp[2], c.arp[1]];
        const slow = bar === 32 || bar === 34;
        kit.sparkle(t + stepDur * 0.5, run, {
          gain: sparkGain,
          spacing: slow ? 0.09 : 0.07,
          decay: slow ? 1.6 : 1.15,
          pan: bar % 8 === 0 ? -0.2 : 0.2,
        });
      }
    }
    const riser = RISERS[bar];
    if (riser && local === riser[0]) {
      kit.riser(t, riser[1] * stepDur, { gain: riser[2], freq: 320, freqEnd: 7200, q: 1.1, pan: 0 });
    }
  },
};
