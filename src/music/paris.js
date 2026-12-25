// Paris Grand Prix — chic French house meets grand-prix fanfare (124 BPM).
// D minor: four-on-the-floor disco-house pulse, funky octave bass, lush
// Dm(maj9) pads, sparkling arpeggios, accordion/musette lead trading phrases
// with a triumphant synth-brass fanfare. 40 bars = 5 x 8-bar chord cycles.

const CHORDS = {
  // Dm(maj9): D F A C# E
  dm: {
    root: 38,
    fifth: 7,
    pad: [50, 53, 57, 61, 64],
    stab: [62, 65, 69, 73],
    arp: [74, 77, 81, 85, 88, 89],
  },
  // Bbmaj9: Bb D F A C
  bb: {
    root: 34,
    fifth: 7,
    pad: [46, 53, 57, 60, 62],
    stab: [58, 62, 65, 69],
    arp: [70, 74, 77, 81, 84, 86],
  },
  // A7(b13): A C# E G F
  a13: {
    root: 33,
    fifth: 7,
    pad: [45, 52, 55, 61, 65],
    stab: [57, 61, 64, 67],
    arp: [69, 73, 76, 77, 79, 81],
  },
  // Gm9: G Bb D F A
  gm: {
    root: 31,
    fifth: 7,
    pad: [43, 50, 53, 57, 60],
    stab: [55, 58, 62, 65],
    arp: [67, 70, 74, 77, 81, 84],
  },
  // Em7b5: E G Bb D
  em: {
    root: 40,
    fifth: 6,
    pad: [52, 55, 58, 62, 64],
    stab: [64, 67, 70, 74],
    arp: [64, 67, 70, 74, 76, 79],
  },
  // A7(b9): A C# E G Bb
  a7b9: {
    root: 33,
    fifth: 7,
    pad: [45, 52, 55, 58, 64],
    stab: [57, 61, 64, 67],
    arp: [70, 73, 76, 79, 82, 85],
  },
};

const PROGRESSION = ['dm', 'dm', 'bb', 'a13', 'dm', 'gm', 'em', 'a7b9'];

const ARP_INDEX = [0, 1, 2, 3, 2, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 5];

// Funky octave bass patterns per 16th step: [semitoneOffset, gain, lengthInSteps]
const BASS_A = {
  0: [0, 0.155, 2.0],
  2: [12, 0.075, 0.9],
  3: [0, 0.07, 0.8],
  4: [0, 0.135, 1.8],
  6: [12, 0.08, 0.9],
  7: [7, 0.065, 0.8],
  8: [0, 0.145, 1.9],
  10: [12, 0.08, 0.9],
  11: [0, 0.065, 0.8],
  12: [0, 0.13, 1.7],
  13: [12, 0.07, 0.8],
  14: [7, 0.08, 0.9],
  15: [12, 0.075, 0.8],
};

const BASS_B = {
  0: [0, 0.155, 2.0],
  1: [12, 0.06, 0.8],
  2: [0, 0.085, 0.9],
  4: [0, 0.135, 1.7],
  5: [12, 0.06, 0.8],
  6: [12, 0.085, 0.9],
  8: [0, 0.145, 1.9],
  10: [12, 0.08, 0.9],
  11: [7, 0.065, 0.8],
  12: [0, 0.13, 1.7],
  14: [12, 0.085, 0.9],
  15: [7, 0.07, 0.8],
};

// Original accordion/musette phrase, 8 bars: [step, midi, lengthInSteps]
const ACCORDION = [
  [[0, 69, 3], [4, 74, 2], [6, 76, 1], [7, 77, 2], [10, 76, 1], [11, 74, 2], [14, 73, 2]],
  [[0, 74, 4], [6, 77, 2], [8, 76, 2], [10, 74, 2], [12, 69, 3]],
  [[0, 70, 3], [4, 74, 2], [6, 77, 2], [8, 81, 3], [11, 79, 1], [12, 77, 2], [14, 74, 2]],
  [[0, 76, 3], [4, 73, 2], [6, 76, 1], [7, 77, 2], [10, 76, 2], [12, 73, 3]],
  [[0, 74, 3], [3, 77, 1], [4, 81, 2], [6, 79, 1], [7, 77, 2], [10, 76, 1], [11, 74, 2], [14, 73, 2]],
  [[0, 70, 2], [2, 74, 2], [4, 79, 3], [7, 77, 1], [8, 74, 2], [10, 70, 2], [12, 72, 2], [14, 74, 2]],
  [[0, 76, 3], [4, 74, 2], [6, 70, 2], [8, 67, 2], [10, 70, 2], [12, 74, 3]],
  [[0, 73, 3], [4, 76, 2], [6, 73, 2], [8, 70, 2], [10, 69, 2], [12, 76, 2], [14, 73, 2]],
];

// Original synth-brass fanfare, 8 bars: [step, midi, lengthInSteps]
const FANFARE = [
  [[0, 74, 1], [1, 77, 1], [2, 81, 2], [4, 86, 3], [8, 81, 1], [9, 85, 1], [10, 81, 2], [12, 77, 2], [14, 74, 2]],
  [[0, 74, 2], [2, 81, 2], [4, 86, 3], [8, 81, 1], [9, 77, 1], [10, 74, 2], [12, 73, 2], [14, 76, 2]],
  [[0, 70, 1], [1, 74, 1], [2, 77, 2], [4, 82, 3], [8, 77, 1], [9, 81, 1], [10, 82, 2], [12, 77, 2], [14, 74, 2]],
  [[0, 69, 1], [1, 73, 1], [2, 76, 2], [4, 79, 2], [6, 77, 2], [8, 76, 2], [10, 73, 2], [12, 69, 3]],
  [[0, 74, 1], [1, 77, 1], [2, 81, 2], [4, 86, 3], [8, 81, 1], [9, 85, 1], [10, 86, 2], [12, 85, 2], [14, 81, 2]],
  [[0, 67, 1], [1, 70, 1], [2, 74, 2], [4, 79, 3], [8, 77, 1], [9, 79, 1], [10, 82, 2], [12, 81, 2], [14, 79, 2]],
  [[0, 64, 1], [1, 67, 1], [2, 70, 2], [4, 76, 3], [8, 74, 2], [10, 70, 2], [12, 67, 2], [14, 70, 2]],
  [[0, 69, 1], [1, 73, 1], [2, 76, 2], [4, 79, 3], [8, 76, 1], [9, 73, 1], [10, 70, 2], [12, 73, 2], [14, 76, 2]],
];

const CRASH_BARS = [0, 8, 16, 28, 32, 36];
const SPARKLE_BARS = [0, 4, 8, 16, 20, 28, 32, 36];
const RISER_BARS = [7, 15, 27, 35, 39];

function melodyKind(bar) {
  if ((bar >= 8 && bar <= 15) || (bar >= 20 && bar <= 23) || (bar >= 24 && bar <= 27) || (bar >= 32 && bar <= 35)) {
    return 'accordion';
  }
  if ((bar >= 16 && bar <= 19) || (bar >= 28 && bar <= 31) || (bar >= 36 && bar <= 39)) {
    return 'fanfare';
  }
  return null;
}

function playAccordion(kit, t, bar, local, stepDur) {
  const soft = bar >= 24 && bar <= 27;
  const events = ACCORDION[bar % 8];
  for (const [s, midi, len] of events) {
    if (s !== local) continue;
    kit.lead(t, midi, {
      gain: soft ? 0.04 : 0.052,
      dur: stepDur * len * 0.86,
      release: 0.09,
      attack: 0.024,
      wave: 'sawtooth',
      cutoff: soft ? 1600 : 2100,
      q: 1.2,
      detune: 11,
      vibrato: 9,
      vibratoRate: 6.1,
      pan: 0.14,
    });
    // A little bell glint on long notes in the finale.
    if (len >= 3 && bar >= 32) {
      kit.bell(t, midi + 12, { gain: 0.02, dur: 0.75, pan: 0.32 });
    }
  }
}

function playFanfare(kit, t, bar, local, stepDur) {
  const events = FANFARE[bar % 8];
  for (const [s, midi, len] of events) {
    if (s !== local) continue;
    const dur = len * stepDur * 0.82;
    kit.brass(t, midi, {
      gain: 0.046,
      dur,
      release: 0.1,
      attack: 0.022,
      cutoff: 780,
      cutoffPeak: 3400,
      q: 1.3,
      detune: 6,
      pan: -0.12,
    });
    if (len >= 2) {
      kit.brass(t, midi - 12, {
        gain: 0.03,
        dur,
        release: 0.1,
        attack: 0.026,
        cutoff: 640,
        cutoffPeak: 2500,
        q: 1.2,
        detune: 6,
        pan: 0.16,
      });
    }
  }
}

export default {
  id: 'paris',
  name: 'Paris Grand Prix',
  bpm: 124,
  stepsPerBar: 16,
  bars: 40,
  swing: 0.025,
  filterHz: 11000,
  volume: 1.0,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const barLen = stepDur * 16;
    const chord = CHORDS[PROGRESSION[bar % 8]];
    const phraseBar = bar % 8;
    const isIntro = bar < 8;
    const isBreak = bar >= 24 && bar <= 27;
    const isBreakdownCore = bar === 24 || bar === 25;
    const isBuild = bar === 26 || bar === 27;
    const isFanfare = melodyKind(bar) === 'fanfare';
    const isFill = phraseBar === 7;
    const kind = melodyKind(bar);

    // ---- Harmony: lush minor-major7 pads every bar -------------------------
    if (local === 0) {
      let padGain = 0.052;
      let padCut = 1250;
      if (isIntro) { padGain = 0.045; padCut = 1100; }
      if (isBreak) { padGain = 0.048; padCut = 980; }
      if (bar >= 32) { padGain = 0.058; padCut = 1500; }
      kit.pad(t, barLen * 0.93, chord.pad, {
        gain: padGain,
        cutoff: padCut,
        attack: 0.14,
        release: 0.42,
        q: 0.6,
        detune: 6,
      });
    }

    // ---- Sparkling arpeggio ------------------------------------------------
    const arpOn = !(isIntro && bar < 4 && local % 2 === 1);
    if (arpOn) {
      const idx = ARP_INDEX[local];
      const midi = chord.arp[idx % chord.arp.length];
      const accent = local % 4 === 0;
      let arpGain = accent ? 0.032 : 0.024;
      if (isBreak) arpGain *= 0.82;
      kit.pluck(t, midi, {
        gain: arpGain,
        dur: stepDur * 1.35,
        attack: 0.004,
        wave: 'sawtooth',
        cutoff: 3600,
        cutoffEnd: 1100,
        q: 2.2,
        detune: 3,
        pan: local % 2 === 0 ? -0.34 : 0.34,
      });
    }

    // ---- French-house chord stabs -----------------------------------------
    if (bar >= 8 && !isBreakdownCore && (local === 6 || local === 14)) {
      if (!isBuild || local === 14) {
        kit.chord(t, chord.stab, {
          voice: 'brass',
          gain: 0.032,
          dur: stepDur * 1.1,
          release: 0.08,
          attack: 0.014,
          cutoff: 700,
          cutoffPeak: 3200,
          q: 1.4,
          detune: 5,
          pan: -0.2,
        });
      }
    }

    // ---- Bass: locked to four-on-the-floor, filtered octave funk -----------
    const bassStep = (bar % 2 === 0 ? BASS_A : BASS_B)[local];
    if (bassStep) {
      const [offset, baseGain, lenSteps] = bassStep;
      let cutoff = 620;
      let bite = 0.26;
      let gain = baseGain;
      if (isIntro && bar < 4) { cutoff = 340; bite = 0.08; gain *= 0.9; }
      else if (isIntro) { cutoff = 470; bite = 0.18; gain *= 0.95; }
      else if (isBreakdownCore) { cutoff = 320; bite = 0.08; gain *= 0.88; }
      else if (isBuild) { cutoff = 430 + (local >= 8 ? 220 : 60); bite = 0.2; }
      const semis = offset === 7 ? chord.fifth : offset;
      kit.bass(t, chord.root + semis, {
        gain,
        dur: stepDur * lenSteps,
        cutoff,
        q: 1.3,
        attack: 0.012,
        sub: 0.26,
        bite,
      });
    }

    // ---- Drums -------------------------------------------------------------
    if (!isBreakdownCore && (local === 0 || local === 4 || local === 8 || local === 12)) {
      kit.kick(t, local === 0 ? 0.205 : 0.185, {
        pitch: 132,
        end: 48,
        decay: 0.27,
        pitchTime: 0.11,
      });
    }
    if (isFill && local === 14) kit.kick(t, 0.11, { pitch: 120, end: 46, decay: 0.2 });

    const clapOn = bar >= 4 && !isBreakdownCore;
    if (clapOn && (local === 4 || local === 12)) {
      kit.clap(t, 0.058, { decay: 0.14, freq: 1300, pan: 0.04 });
      kit.snare(t, 0.032, { decay: 0.09, freq: 1900, pan: -0.04 });
    }
    if (isBreakdownCore && (local === 4 || local === 12)) {
      kit.rim(t, 0.036, { freq: 1500, decay: 0.04, pan: 0.12 });
    }

    if (isFanfare && !isFill) {
      if (local === 7) kit.snare(t, 0.026, { decay: 0.07, freq: 1800, pan: 0.1 });
      if (local === 15) kit.snare(t, 0.028, { decay: 0.07, freq: 1850, pan: -0.1 });
    }

    // Crisp hats + open offbeat hats
    const openHatOn = bar >= 4 && !isBreakdownCore;
    if (local % 4 === 2 && openHatOn) {
      kit.openHat(t, 0.022, { decay: 0.11, freq: 7400, pan: 0.18 });
    } else {
      const hatGain = local === 0 ? 0.017 : local % 2 === 0 ? 0.014 : 0.011;
      kit.hat(t, hatGain, { decay: 0.032, freq: 7200, pan: local % 2 === 0 ? -0.22 : 0.22 });
    }

    // Shakers all 16ths, accenting the offbeat
    kit.shaker(t, local % 4 === 2 ? 0.014 : local % 4 === 0 ? 0.01 : 0.0085, {
      decay: 0.05,
      freq: 5400,
      attack: 0.012,
      pan: -0.3,
    });

    // Ride ticks keep the breakdown moving
    if (isBreakdownCore && local % 2 === 0) {
      kit.ride(t, 0.02, { decay: 0.12, freq: 5600, pan: 0.25 });
    }

    // Section-end tom/snare fills
    if (isFill && !isBreakdownCore) {
      if (local === 13) kit.snare(t, 0.044, { decay: 0.08, freq: 1800, pan: -0.12 });
      if (local === 14) {
        kit.snare(t, 0.05, { decay: 0.09, freq: 1750, pan: -0.05 });
        kit.tom(t, 180, 0.06, { decay: 0.18, pan: -0.25 });
      }
      if (local === 15) {
        kit.snare(t, 0.06, { decay: 0.1, freq: 1700, pan: 0.08 });
        kit.tom(t, 130, 0.072, { decay: 0.22, pan: 0.2 });
      }
    }

    // ---- Leads: accordion / fanfare trading phrases ------------------------
    if (kind === 'accordion') {
      playAccordion(kit, t, bar, local, stepDur);
    } else if (kind === 'fanfare') {
      playFanfare(kit, t, bar, local, stepDur);
    }

    // ---- Transitions, sparkles and "grandstand" swells ---------------------
    if (local === 0) {
      if (CRASH_BARS.includes(bar)) {
        kit.crash(t, bar === 32 || bar === 36 ? 0.04 : 0.036, {
          decay: 1.3,
          freq: 4300,
          pan: bar % 16 === 0 ? 0.16 : -0.16,
        });
      }
      if (bar === 20) kit.crash(t, 0.024, { decay: 1.0, freq: 4600, pan: 0.2 });
      if (bar === 4) kit.crash(t, 0.022, { decay: 0.9, freq: 4800, pan: -0.2 });

      if (SPARKLE_BARS.includes(bar)) {
        const notes = [chord.arp[0], chord.arp[1], chord.arp[2], chord.arp[3]];
        kit.sparkle(t + stepDur * 0.5, notes, {
          gain: bar >= 28 ? 0.03 : 0.026,
          spacing: 0.062,
          decay: 1.1,
          pan: 0.3,
        });
      }

      if ([0, 8, 16, 28, 32, 36].includes(bar)) {
        // A warm band-passed crowd-roar swell to paint the grandstands.
        kit.noise(t, {
          type: 'bandpass',
          freq: 900,
          freqEnd: 1500,
          q: 0.6,
          gain: 0.02,
          attack: 0.28,
          decay: 1.3,
          pan: 0.35,
        });
      }

      if (RISER_BARS.includes(bar)) {
        kit.riser(t, barLen * 0.98, {
          gain: 0.032,
          freq: 340,
          freqEnd: 6200,
          q: 1.1,
          pan: -0.1,
        });
      }
    }
  },
};
