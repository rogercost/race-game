// Procedural WebAudio voice kit shared by every music theme.
//
// A theme only describes *what* to play (notes, drums, patterns); this kit
// builds the oscillators, filters and envelopes and routes them into the
// theme's output bus. Every method takes an absolute AudioContext time `t` so
// themes can be scheduled sample-accurately a little ahead of the playhead.
//
// Conventions:
//  - Pitch arguments are MIDI note numbers (60 = middle C, C4; 69 = A4 = 440 Hz).
//  - Gains are linear peak amplitudes. Typical balanced levels for a driving
//    loop: kick 0.16-0.22, bass 0.11-0.17, pad 0.03-0.07 per chord, keys/pluck/
//    lead 0.04-0.08 per note, snare 0.04-0.07, hats 0.012-0.03, percussion
//    0.02-0.09. The master music bus adds more gain on top.
//  - `pan` is -1..1 and optional on every voice.
//  - All voices are disposable; the engine creates a fresh kit per theme switch.

export const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

const clampNum = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const safeGain = (g) => Math.max(0.0001, Number.isFinite(g) ? g : 0);

/** Attack to `peak`, hold until `dur` seconds after `t`, then decay to silence. */
function percEnv(param, t, peak, attack, decay) {
  const a = Math.max(0.002, attack);
  const d = Math.max(a + 0.025, decay);
  param.setValueAtTime(0.0001, t);
  param.linearRampToValueAtTime(safeGain(peak), t + a);
  param.exponentialRampToValueAtTime(0.0001, t + d);
}

/** Attack, hold `peak` until `dur`, then release over `release` seconds. */
function susEnv(param, t, peak, attack, dur, release, curve = 'exp') {
  const a = Math.max(0.002, attack);
  const hold = Math.max(t + a + 0.01, t + dur);
  const end = hold + Math.max(0.025, release);
  param.setValueAtTime(0.0001, t);
  param.linearRampToValueAtTime(safeGain(peak), t + a);
  param.setValueAtTime(safeGain(peak), hold);
  if (curve === 'lin') param.linearRampToValueAtTime(0.0001, end);
  else param.exponentialRampToValueAtTime(0.0001, end);
  return end;
}

export class MusicKit {
  constructor(ctx, noise, output) {
    this.ctx = ctx;
    this.noiseBuffer = noise;
    this.out = output;
  }

  // ---- internal routing helpers -------------------------------------------

  _route(pan, destination = this.out) {
    const ctx = this.ctx;
    const p = Number.isFinite(pan) ? clampNum(pan, -1, 1) : 0;
    if (p !== 0 && ctx.createStereoPanner) {
      const sp = ctx.createStereoPanner();
      sp.pan.value = p;
      sp.connect(destination);
      return sp;
    }
    return destination;
  }

  _connect(node, pan, destination = this.out) {
    node.connect(this._route(pan, destination));
    return node;
  }

  _noiseSource(t, duration, loop = false) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = !!loop || duration > 1.8;
    const bufDur = this.noiseBuffer.duration || 2;
    const span = Math.max(0.02, bufDur - Math.min(duration, bufDur - 0.05));
    const offset = Math.random() * span;
    src.start(t, offset);
    src.stop(t + duration + 0.03);
    return src;
  }

  _burst(t, { type = 'highpass', freq = 3000, freqEnd = null, q = 0.7, gain = 0.04, attack = 0.004, decay = 0.12, pan = 0 } = {}) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bufDur = this.noiseBuffer.duration || 2;
    const offset = Math.random() * Math.max(0.02, bufDur - Math.min(decay + 0.08, bufDur - 0.05));
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(Math.max(40, freq), t);
    if (freqEnd && Number.isFinite(freqEnd)) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + Math.max(0.03, decay));
    }
    filter.Q.value = q;
    const env = ctx.createGain();
    percEnv(env.gain, t, gain, attack, decay);
    src.connect(filter).connect(env);
    this._connect(env, pan);
    src.start(t, offset);
    src.stop(t + Math.max(attack, decay) + 0.08);
    return { src, filter, env };
  }

  // ---- tonal voices --------------------------------------------------------

  /**
   * Generic single oscillator voice.
   * opts: wave, gain, attack, dur (hold time), release, cutoff, cutoffEnd,
   *       filterType, q, detune (cents), pan, freqMul, vibrato (cents), vibratoRate
   */
  tone(t, midi, opts = {}) {
    const ctx = this.ctx;
    const {
      wave = 'sine', gain = 0.07, attack = 0.01, dur = 0.3, release = 0.08,
      cutoff = null, cutoffEnd = null, filterType = 'lowpass', q = 0.7,
      detune = 0, pan = 0, freqMul = 1, vibrato = 0, vibratoRate = 5.5,
    } = opts;
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.value = midiToFreq(midi) * freqMul;
    osc.detune.value = detune;
    const env = ctx.createGain();
    const end = susEnv(env.gain, t, gain, attack, dur, release);
    if (cutoff) {
      const lp = ctx.createBiquadFilter();
      lp.type = filterType;
      lp.frequency.setValueAtTime(Math.max(40, cutoff), t);
      if (cutoffEnd) lp.frequency.exponentialRampToValueAtTime(Math.max(40, cutoffEnd), t + Math.max(0.05, dur));
      lp.Q.value = q;
      osc.connect(lp).connect(env);
    } else {
      osc.connect(env);
    }
    this._connect(env, pan);
    if (vibrato > 0) {
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = vibratoRate;
      const lg = ctx.createGain();
      lg.gain.value = vibrato;
      lfo.connect(lg).connect(osc.detune);
      lfo.start(t);
      lfo.stop(t + end + 0.05);
    }
    osc.start(t);
    osc.stop(t + end + 0.05);
  }

  /** Warm detuned triangle/sine pad chord (one envelope for the whole chord). */
  pad(t, dur, notes, opts = {}) {
    if (!Array.isArray(notes) || notes.length === 0) return;
    const ctx = this.ctx;
    const {
      gain = 0.06, attack = 0.6, release = 1.0, cutoff = 950, q = 0.5,
      detune = 5, pan = 0, wave = 'triangle', shimmer = 0.48,
    } = opts;
    const env = ctx.createGain();
    const a = Math.max(0.02, attack);
    const rel = Math.max(0.05, release);
    const hold = Math.max(t + a, t + dur);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(safeGain(gain), t + a);
    env.gain.setValueAtTime(safeGain(gain), hold);
    env.gain.linearRampToValueAtTime(0.0001, hold + rel);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.max(80, cutoff);
    lp.Q.value = q;
    lp.connect(env);
    this._connect(env, pan);
    const end = hold + rel + 0.08;
    for (const m of notes) {
      if (!Number.isFinite(m)) continue;
      const f = midiToFreq(m);
      const pairs = [[wave, -detune, 1 - shimmer], ['sine', detune, shimmer]];
      for (const [type, cents, amp] of pairs) {
        if (amp <= 0) continue;
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = f;
        osc.detune.value = cents;
        const g = ctx.createGain();
        g.gain.value = amp;
        osc.connect(g).connect(lp);
        osc.start(t);
        osc.stop(end);
      }
    }
  }

  /** Electric-piano style key: sine fundamental + quiet triangle octave. */
  keys(t, midi, opts = {}) {
    const ctx = this.ctx;
    const { gain = 0.075, dur = 1.1, attack = 0.012, cutoff = 2100, octave = 0.16, pan = 0 } = opts;
    const f = midiToFreq(midi);
    const env = ctx.createGain();
    percEnv(env.gain, t, gain, attack, dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    lp.Q.value = 0.5;
    lp.connect(env);
    this._connect(env, pan);
    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = f;
    o1.connect(lp);
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = f * 2;
    const g2 = ctx.createGain();
    g2.gain.value = octave;
    o2.connect(g2).connect(lp);
    o1.start(t);
    o2.start(t);
    o1.stop(t + Math.max(attack, dur) + 0.06);
    o2.stop(t + Math.max(attack, dur) + 0.06);
  }

  /** Short filtered synth pluck (saw/triangle) with a closing low-pass. */
  pluck(t, midi, opts = {}) {
    const ctx = this.ctx;
    const {
      gain = 0.06, dur = 0.28, attack = 0.004, wave = 'sawtooth',
      cutoff = 2600, cutoffEnd = 650, q = 2.0, detune = 4, pan = 0, octave = 0,
    } = opts;
    const f = midiToFreq(midi + octave);
    const env = ctx.createGain();
    percEnv(env.gain, t, gain, attack, dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.max(80, cutoff), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(80, cutoffEnd), t + Math.max(0.04, dur * 0.9));
    lp.Q.value = q;
    lp.connect(env);
    this._connect(env, pan);
    const oscs = detune > 0 ? [[-detune, 0.52], [detune, 0.48]] : [[0, 1]];
    for (const [cents, amp] of oscs) {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.value = f;
      osc.detune.value = cents;
      const g = ctx.createGain();
      g.gain.value = amp;
      osc.connect(g).connect(lp);
      osc.start(t);
      osc.stop(t + Math.max(attack, dur) + 0.05);
    }
  }

  /** Sustained lead synth: two detuned oscillators, low-pass, optional vibrato. */
  lead(t, midi, opts = {}) {
    const ctx = this.ctx;
    const {
      gain = 0.055, dur = 0.3, release = 0.12, attack = 0.012, wave = 'sawtooth',
      cutoff = 2400, q = 1.8, detune = 6, vibrato = 0, vibratoRate = 5.2, pan = 0, octave = 0,
    } = opts;
    const f = midiToFreq(midi + octave);
    const env = ctx.createGain();
    const end = susEnv(env.gain, t, gain, attack, dur, release);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    lp.Q.value = q;
    lp.connect(env);
    this._connect(env, pan);
    const cents = detune > 0 ? [[-detune, 0.55], [detune, 0.45]] : [[0, 1]];
    for (const [c, amp] of cents) {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.value = f;
      osc.detune.value = c;
      const g = ctx.createGain();
      g.gain.value = amp;
      osc.connect(g).connect(lp);
      if (vibrato > 0) {
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = vibratoRate;
        const lg = ctx.createGain();
        lg.gain.value = vibrato;
        lfo.connect(lg).connect(osc.detune);
        lfo.start(t);
        lfo.stop(t + end + 0.06);
      }
      osc.start(t);
      osc.stop(t + end + 0.06);
    }
  }

  /** Brassy synth stab: detuned saws with a filter swell. */
  brass(t, midi, opts = {}) {
    const ctx = this.ctx;
    const {
      gain = 0.055, dur = 0.32, release = 0.1, attack = 0.025, wave = 'sawtooth',
      cutoff = 900, cutoffPeak = 2600, q = 1.4, detune = 5, pan = 0, octave = 0,
    } = opts;
    const f = midiToFreq(midi + octave);
    const env = ctx.createGain();
    const end = susEnv(env.gain, t, gain, attack, dur, release);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    const peakT = t + Math.min(Math.max(0.05, dur * 0.6), 0.18);
    lp.frequency.setValueAtTime(Math.max(80, cutoff), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(100, cutoffPeak), peakT);
    lp.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff * 0.8), Math.max(peakT + 0.05, t + dur));
    lp.Q.value = q;
    lp.connect(env);
    this._connect(env, pan);
    // (filter connects to env above; below only sound sources connect to it)
    const swellEnd = Math.max(peakT + 0.05, t + dur);
    for (const [c, amp] of detune > 0 ? [[-detune, 0.55], [detune, 0.45]] : [[0, 1]]) {
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.value = f;
      osc.detune.value = c;
      const g = ctx.createGain();
      g.gain.value = amp;
      osc.connect(g).connect(lp);
      osc.start(t);
      osc.stop(Math.max(end, swellEnd) + 0.05);
    }
  }

  /** Soft breathy flute / whistle tone. Good for lyrical melodies. */
  whistle(t, midi, opts = {}) {
    const ctx = this.ctx;
    const {
      gain = 0.05, dur = 0.4, release = 0.16, attack = 0.045,
      cutoff = 2600, vibrato = 9, vibratoRate = 5.0, pan = 0, octave = 0,
    } = opts;
    const f = midiToFreq(midi + octave);
    const env = ctx.createGain();
    const end = susEnv(env.gain, t, gain, attack, dur, release);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    lp.Q.value = 0.6;
    lp.connect(env);
    this._connect(env, pan);
    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = f;
    o1.connect(lp);
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = f * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.12;
    o2.connect(g2).connect(lp);
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = vibratoRate;
    const lg = ctx.createGain();
    lg.gain.value = vibrato;
    lfo.connect(lg);
    lg.connect(o1.detune);
    lg.connect(o2.detune);
    lfo.start(t);
    lfo.stop(t + end + 0.06);
    o1.start(t);
    o2.start(t);
    o1.stop(t + end + 0.06);
    o2.stop(t + end + 0.06);
  }

  /** Additive bell / chime voice (sine partials with exponential decay). */
  bell(t, midi, opts = {}) {
    const ctx = this.ctx;
    const { gain = 0.05, dur = 1.4, attack = 0.004, pan = 0, partials = [1, 2, 3], octave = 0 } = opts;
    const f = midiToFreq(midi + octave);
    const env = ctx.createGain();
    percEnv(env.gain, t, gain, attack, dur);
    this._connect(env, pan);
    partials.forEach((ratio, i) => {
      const amp = i === 0 ? 1 : 0.32 / i;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f * ratio;
      const g = ctx.createGain();
      g.gain.value = amp;
      osc.connect(g).connect(env);
      osc.start(t);
      osc.stop(t + Math.max(attack, dur) + 0.05);
    });
  }

  /**
   * Bass voice: sine fundamental + octave triangle sub + optional saw "bite".
   * opts: gain, dur, cutoff, q, attack, sub (0..0.5), bite (0..0.5), pan
   */
  bass(t, midi, opts = {}) {
    const ctx = this.ctx;
    const {
      gain = 0.14, dur = 0.32, cutoff = 300, q = 0.7, attack = 0.02,
      sub = 0.24, bite = 0, pan = 0, octave = 0,
    } = opts;
    const f = midiToFreq(midi + octave);
    const env = ctx.createGain();
    percEnv(env.gain, t, gain, attack, dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    lp.Q.value = q;
    lp.connect(env);
    this._connect(env, pan);
    const stop = t + Math.max(attack, dur) + 0.06;
    const core = ctx.createOscillator();
    core.type = 'sine';
    core.frequency.value = f;
    core.connect(lp);
    core.start(t);
    core.stop(stop);
    if (sub > 0) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f * 2;
      const g = ctx.createGain();
      g.gain.value = sub;
      osc.connect(g).connect(lp);
      osc.start(t);
      osc.stop(stop);
    }
    if (bite > 0) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = bite;
      osc.connect(g).connect(lp);
      osc.start(t);
      osc.stop(stop);
    }
  }

  // ---- drums & percussion --------------------------------------------------

  /** Sine drop kick. opts: pitch, end, decay, pitchTime */
  kick(t, gain = 0.2, opts = {}) {
    const ctx = this.ctx;
    const { pitch = 128, end = 46, decay = 0.3, pitchTime = 0.13 } = opts;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + Math.max(0.03, pitchTime));
    const env = ctx.createGain();
    percEnv(env.gain, t, gain, 0.006, decay);
    osc.connect(env);
    this._connect(env, opts.pan || 0);
    osc.start(t);
    osc.stop(t + Math.max(decay, pitchTime) + 0.06);
  }

  /** Band-passed noise snare with a short triangle body. opts: decay, freq, body */
  snare(t, gain = 0.055, opts = {}) {
    const ctx = this.ctx;
    const { decay = 0.13, freq = 1750, body = 190 } = opts;
    this._burst(t, { type: 'bandpass', freq, q: 0.9, gain, attack: 0.004, decay, pan: opts.pan || 0 });
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(body, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(50, body * 0.63), t + 0.08);
    const env = ctx.createGain();
    percEnv(env.gain, t, gain * 0.55, 0.004, 0.09);
    osc.connect(env);
    this._connect(env, opts.pan || 0);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  /** Layered hand-clap noise bursts. */
  clap(t, gain = 0.05, opts = {}) {
    const { decay = 0.16, freq = 1200, pan = 0 } = opts;
    this._burst(t, { type: 'bandpass', freq, q: 1.1, gain: gain * 0.65, attack: 0.002, decay: 0.02, pan });
    this._burst(t + 0.012, { type: 'bandpass', freq: freq * 1.06, q: 1.1, gain: gain * 0.75, attack: 0.002, decay: 0.02, pan });
    this._burst(t + 0.025, { type: 'bandpass', freq, q: 1.1, gain, attack: 0.003, decay, pan });
  }

  /** Closed hi-hat. opts: decay, freq, pan */
  hat(t, gain = 0.018, opts = {}) {
    const { decay = 0.045, freq = 6800, pan = 0 } = opts;
    this._burst(t, { type: 'highpass', freq, q: 0.7, gain, attack: 0.002, decay, pan });
  }

  /** Open / longer hi-hat. opts: decay (default 0.16), freq, pan */
  openHat(t, gain = 0.02, opts = {}) {
    this.hat(t, gain, { decay: 0.16, ...opts });
  }

  /** Soft shaker burst. opts: decay, freq, attack, pan */
  shaker(t, gain = 0.012, opts = {}) {
    const { decay = 0.06, freq = 5200, attack = 0.014, pan = 0 } = opts;
    this._burst(t, { type: 'bandpass', freq, q: 0.8, gain, attack, decay, pan });
  }

  /** Short rim click. opts: freq, decay */
  rim(t, gain = 0.04, opts = {}) {
    const { freq = 1700, decay = 0.03 } = opts;
    this._burst(t, { type: 'bandpass', freq, q: 2.6, gain, attack: 0.002, decay, pan: opts.pan || 0 });
  }

  /** Tuned sine tom with downward pitch bend. opts: end, decay, pitchTime, pan */
  tom(t, freq = 160, gain = 0.08, opts = {}) {
    const ctx = this.ctx;
    const { end = freq * 0.55, decay = 0.22, pitchTime = 0.15 } = opts;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t + pitchTime);
    const env = ctx.createGain();
    percEnv(env.gain, t, gain, 0.005, decay);
    osc.connect(env);
    this._connect(env, opts.pan || 0);
    osc.start(t);
    osc.stop(t + Math.max(decay, pitchTime) + 0.06);
  }

  /** Crash cymbal wash. opts: decay (default 1.2), freq, pan */
  crash(t, gain = 0.04, opts = {}) {
    const { decay = 1.2, freq = 4200, pan = 0 } = opts;
    this._burst(t, { type: 'highpass', freq, q: 0.5, gain, attack: 0.004, decay, pan });
  }

  /** Metallic ride tick. opts: decay (0.3), freq (5600), pan */
  ride(t, gain = 0.018, opts = {}) {
    const { decay = 0.3, freq = 5600, pan = 0 } = opts;
    this._burst(t, { type: 'bandpass', freq, q: 2.4, gain, attack: 0.003, decay, pan });
  }

  // ---- noise & effects -----------------------------------------------------

  /** Generic filtered noise burst. opts: type, freq, freqEnd, q, gain, attack, decay, pan */
  noise(t, opts = {}) {
    return this._burst(t, opts);
  }

  /** Long rising filtered-noise sweep for transitions/build-ups. */
  riser(t, dur, opts = {}) {
    const ctx = this.ctx;
    const { gain = 0.04, freq = 300, freqEnd = 6500, q = 1.2, pan = 0 } = opts;
    const d = Math.max(0.1, dur);
    const src = this._noiseSource(t, d, true);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(Math.max(40, freq), t);
    bp.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), t + d);
    bp.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(safeGain(gain), t + d * 0.82);
    env.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(bp).connect(env);
    this._connect(env, pan);
  }

  /** Quick ascending/descending sparkle run (arpeggiated chimes). */
  sparkle(t, notes, opts = {}) {
    const ctx = this.ctx;
    const { gain = 0.03, spacing = 0.075, decay = 1.4, pan = 0, octave = 0 } = opts;
    if (!Array.isArray(notes)) return;
    notes.forEach((m, i) => {
      if (!Number.isFinite(m)) return;
      const t0 = t + i * spacing;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = midiToFreq(m + octave);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(safeGain(gain), t0 + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.05, decay));
      osc.connect(env);
      this._connect(env, pan);
      osc.start(t0);
      osc.stop(t0 + Math.max(0.05, decay) + 0.05);
    });
  }

  // ---- convenience ---------------------------------------------------------

  /** Trigger a chord by calling one of this kit's voices per note. opts.voice selects the method. */
  chord(t, notes, opts = {}) {
    const { voice = 'keys', ...rest } = opts;
    if (!Array.isArray(notes) || typeof this[voice] !== 'function') return;
    for (const m of notes) {
      if (Number.isFinite(m)) this[voice](t, m, rest);
    }
  }

  /** Trigger a melodic sequence; null/undefined entries are rests. opts.voice selects the method. */
  sequence(t, notes, opts = {}) {
    const { voice = 'pluck', spacing = 0.08, ...rest } = opts;
    if (!Array.isArray(notes) || typeof this[voice] !== 'function') return;
    notes.forEach((m, i) => {
      if (Number.isFinite(m)) this[voice](t + i * spacing, m, rest);
    });
  }
}
