# Composing a track theme

Every circuit in the game has a procedural Web Audio theme in `src/music/<trackId>.js`.
Races play the selected circuit's theme; menu screens keep the original chill loop
(`src/music/menu.js`). No audio files are involved.

## Read first

- `src/music/kit.js` — the **only** sound API a theme may use. Every voice takes an
  absolute `AudioContext` time `t`. Full options and defaults live there.
- `src/music/menu.js` — a small reference theme using the contract.
- `tools/check-music.mjs` — offline smoke check, gain/duration limits and loop rules.

## Module contract

```js
export default {
  id: 'desert',          // must match the file name and track id
  name: 'Theme Title',
  bpm: 116,              // quarter-note BPM, 50..200
  stepsPerBar: 16,       // 16 = 16th notes, 8 = 8ths, 12 = triplet 8ths; a bar is always 4 beats
  bars: 24,              // loop length sec = bars * 240 / (bpm * stepsPerBar); aim 45-110 s
  swing: 0.04,           // optional 0..0.5: odd steps delayed by swing * stepDur
  filterHz: 5200,        // optional master lowpass (500..16000)
  // volume: 1,          // optional per-theme trim (0.2..1.5)
  schedule(kit, step, time, info) { /* ... */ },
};
```

A bar is always four quarter-note beats (`240 / bpm` seconds). `stepDur = 240 / (bpm * stepsPerBar)`.
The engine calls `schedule(kit, step, time, info)` once per step, ~0.2 s ahead of the
audio clock, and wraps `step` at `bars * stepsPerBar` so the loop is seamless:

- `step` — absolute step index in the loop, `0 .. bars * stepsPerBar - 1`
- `time` — absolute AudioContext time for this step, already swung
- `info` — `{ step, local, bar, bars, stepsPerBar, stepDur, bpm, swing }`
  - `local = step % stepsPerBar`, `bar = Math.floor(step / stepsPerBar)`

Notes may extend past step and bar boundaries (e.g. a pad held for `stepDur * stepsPerBar`
from `local === 0`). Keep tails in the final bar reasonably short so they do not pile up
across loop repeats. Derive everything from `step` / `info`, never from mutable state,
so the loop is identical every pass. Use **only** `kit.*` voices (never `kit.ctx` or raw
Web Audio) so offline validation works.

## Voice cheat-sheet

Melodic/harmonic: `pad(t, durSec, midiNotes[], opts)`, `keys(t, midi, opts)`,
`pluck(t, midi, opts)`, `lead(t, midi, opts)`, `brass(t, midi, opts)`,
`whistle(t, midi, opts)`, `bell(t, midi, opts)`, `bass(t, midi, opts)`,
`tone(t, midi, opts)`.
Convenience: `chord(t, notes, { voice, ...opts })`, `sequence(t, notes, { voice, spacing, ...opts })`
(`null` / `undefined` entries are rests).

Drums/percussion: `kick(t, gain, opts)`, `snare(t, gain, opts)`, `clap(t, gain, opts)`,
`hat(t, gain, opts)`, `openHat(t, gain, opts)`, `shaker(t, gain, opts)`,
`rim(t, gain, opts)`, `tom(t, freq, gain, opts)`, `crash(t, gain, opts)`,
`ride(t, gain, opts)`.

Noise/FX: `noise(t, opts)`, `riser(t, durSec, opts)`, `sparkle(t, notes[], opts)`.

### Typical balanced gains (linear peak)

| voice | gain | voice | gain |
| --- | --- | --- | --- |
| kick | 0.16–0.22 | bass | 0.11–0.17 |
| snare | 0.04–0.07 | pad (whole chord) | 0.03–0.07 |
| clap | 0.04–0.06 | keys/pluck/lead/brass/whistle | 0.035–0.08 per note |
| hats | 0.012–0.03 | bell | 0.03–0.05 |
| shaker | 0.01–0.02 | tom | 0.05–0.09 |
| crash / riser | 0.02–0.045 | sparkle | 0.02–0.04 |

Keep every gain at or below 0.6 (the checker rejects louder single voices).
Remember `pad` gain applies to the whole chord, and more notes mean more energy.

## Musical requirements

- **Original composition.** Do not quote, paraphrase or imitate a specific existing song
  melody (including holiday or traditional tunes). Genre idioms and timbres are fine.
- **This is race music.** Purposeful, forward-driving pulse with a clear beat the player
  can feel while drifting. Build a full arrangement: drum groove + fills, bass locked to
  the kick and chord progression, harmony (pad / keys / stabs), and a memorable melodic
  hook or countermelody.
- **Arrange across the loop.** Use 4- and/or 8-bar sections where layers enter or leave,
  add fills, risers, crashes, sparkles or breakdowns at transitions. Do not repeat one
  static bar for the entire loop and avoid near-silent bars.
- **Match the track and stay distinct.** Each theme has a specific mood brief for its
  setting; make it unmistakable and clearly different from the other circuits' themes.
- **Sane density.** Typically 3–12 voices per step; at most ~40 calls in a single step.
  Avoid stacking dozens of long pads every bar.
- **Loop length.** Aim for 45–110 seconds (`bars * 240 / (bpm * stepsPerBar)`). For 16 steps
  per bar that is roughly 24–48 bars at 120 BPM; for 12 steps per bar 24–48 bars at 108 BPM.

## Validate

```sh
node tools/check-music.mjs <trackId>
```

Fix every `ERROR`. Warnings are worth resolving too (loop length, sparse arrangement,
very dense parts). `src/music/index.js` already imports your file; do not edit it or
any other file.
