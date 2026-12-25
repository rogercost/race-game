// Menu theme: the original laid-back coastal synth / lo-fi loop (76 BPM).
// Plays on the menu screens; races use each circuit's own theme from src/music.

const CHORDS = [
  { root: 38, pad: [50, 57, 61, 64] }, // Dmaj9
  { root: 35, pad: [47, 54, 57, 61] }, // Bm9
  { root: 43, pad: [43, 50, 54, 57] }, // Gmaj9
  { root: 45, pad: [45, 52, 61, 66] }, // A6/9
  { root: 38, pad: [50, 57, 61, 64] }, // Dmaj9
  { root: 35, pad: [47, 54, 57, 61] }, // Bm9
  { root: 40, pad: [52, 55, 62, 66] }, // Em9
  { root: 45, pad: [45, 52, 57, 62] }, // A9
];

// Sparse electric-piano pattern per bar: index into [pad0..pad3, pad0+12, pad1+12]
const KEY_PATTERNS = [
  [1, null, 2, 3, null, 2, 4, null],
  [0, null, 3, 2, null, 4, 2, null],
  [1, null, 2, 3, null, 4, 2, null],
  [0, null, 2, 3, null, 2, 5, null],
];

const KEYS_EXT = (chord) => [chord.pad[0], chord.pad[1], chord.pad[2], chord.pad[3], chord.pad[0] + 12, chord.pad[1] + 12];

export default {
  id: 'menu',
  name: 'Coastal Chill',
  bpm: 76,
  stepsPerBar: 8,
  bars: 8,
  swing: 0.131733, // ~52 ms delay on off-beat 8ths
  filterHz: 3800,

  schedule(kit, step, t, info) {
    const { bar, local, stepDur } = info;
    const chord = CHORDS[bar % CHORDS.length];

    if (local === 0) {
      kit.pad(t, stepDur * 8, chord.pad, { gain: 0.1, cutoff: 950, attack: 0.9, release: 1.1 });
      if (bar === 0) kit.sparkle(t + 0.05, [74, 78, 81, 85], { gain: 0.035, spacing: 0.075, decay: 1.4 });
    }

    // Bass: root on beats 1 and 3, fifth pickup near the end of the bar.
    if (local === 0) kit.bass(t, chord.root, { gain: 0.17, dur: 1.25, cutoff: 280, attack: 0.03 });
    if (local === 4) kit.bass(t, chord.root, { gain: 0.13, dur: 0.75, cutoff: 280, attack: 0.03 });
    if (local === 6) kit.bass(t, chord.root + 7, { gain: 0.085, dur: 0.35, cutoff: 280, attack: 0.03 });
    if (local === 7 && bar % 2 === 1) kit.bass(t, chord.root + 12, { gain: 0.06, dur: 0.22, cutoff: 280, attack: 0.03 });

    // Keys
    const idx = KEY_PATTERNS[bar % KEY_PATTERNS.length][local];
    if (idx != null) {
      const ext = KEYS_EXT(chord);
      const note = ext[idx % ext.length] + 12;
      const vel = local === 0 || local === 4 ? 0.085 : 0.062;
      kit.keys(t, note, { gain: vel, dur: 1.1 });
    }

    // Drums
    if (local === 0 || local === 4) kit.kick(t, local === 0 ? 0.21 : 0.17);
    if (local === 7 && bar % 2 === 1) kit.kick(t, 0.085);
    if (local === 2 || local === 6) kit.snare(t, 0.052);
    kit.hat(t, local % 2 === 0 ? 0.026 : 0.015, { decay: 0.035 });
    if (local === 7) kit.openHat(t, 0.022, { decay: 0.16 });
  },
};
