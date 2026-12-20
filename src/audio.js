// Procedural WebAudio: engine, tyres, sand, wind, ocean ambience, UI/world SFX
// and a generated chill synth / lo-fi music loop. No audio files.

import { CAR } from './physics.js';

const STEP_DUR = 60 / 76 / 2; // 8th note at 76 BPM
const SWING = 0.052;
const STEPS_PER_BAR = 8;
const BARS = 8;
const TOTAL_STEPS = STEPS_PER_BAR * BARS;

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

const SFX_VOLUME_KEY = 'coastal-hotlap-sfx-volume';
const MUSIC_VOLUME_KEY = 'coastal-hotlap-music-volume';
const DEFAULT_SFX_VOLUME = 0.8;
const DEFAULT_MUSIC_VOLUME = 0.8;

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Map car telemetry to tyre-sound synth parameters.
 * Lateral slip speed sets energy; slip angle gates squeal (a tyre at a small
 * angle scrubs, a tyre at a big angle squeals); speed raises amplitude/pitch;
 * hard braking adds a longitudinal lockup scrub layer.
 */
export function tireMixForCar(car) {
  const speed = Math.max(0, car?.speed || 0);
  const slip = Math.max(0, car?.slip || 0);
  const slipAngle = Math.max(0, car?.slipAngle || 0);
  const onRoad = !!car?.onRoad;
  const speedN = clamp(speed / CAR.maxSpeed, 0, 1);

  const slideSpeedK = clamp((slip - 1.6) / 7.0, 0, 1);
  const slideAngleK = clamp((slipAngle - 0.10) / 0.55, 0, 1);
  const squealK = Math.pow(slideSpeedK, 0.85) * (0.30 + 0.70 * Math.pow(slideAngleK, 0.8));
  // Tyre/road sound power scales steeply with speed; keep low-speed slides audible.
  const speedEnergy = 0.18 + 0.82 * Math.pow(clamp(speed / 36, 0, 1), 0.75);
  const brakeInput = clamp(((car?.brake || 0) - 0.35) / 0.65, 0, 1);
  const brakeScrub = onRoad ? brakeInput * clamp((speed - 3) / 15, 0, 1) * 0.8 : 0;

  // Real tread/pipe resonances sit around 0.8-1.3 kHz; speed and harder slip
  // raise the squeal, while lockup scrub drags it down and darkens it.
  const freq = 740 + speedN * 320 + squealK * 240 - brakeScrub * 60;
  const squealDrive = Math.max(Math.pow(squealK, 0.7), brakeScrub * 0.22);
  return {
    squealK,
    brakeScrub,
    speedN,
    freq,
    squeal: onRoad ? 0.8 * squealDrive * speedEnergy : 0,
    grind: onRoad
      ? 0.5 * Math.pow(Math.min(1.15, squealK * 0.85 + brakeScrub), 0.8) * (0.5 + 0.5 * speedEnergy)
      : 0,
    hiss: onRoad
      ? 0.115 * Math.min(1.2, squealK * 0.8 + brakeScrub * 0.9) * speedEnergy
      : 0,
    grindLowFreq: 205 + speedN * 130 + squealK * 90 + brakeScrub * 60,
    grindMidFreq: 470 + speedN * 180 + squealK * 150 + brakeScrub * 160,
    hissFreq: 3000 + speedN * 900 + squealK * 700,
  };
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.muted = false;
    try {
      this.muted = localStorage.getItem('coastal-hotlap-muted') === '1';
    } catch { /* ignore */ }
    this.sfxVolume = this._loadVolume(SFX_VOLUME_KEY, DEFAULT_SFX_VOLUME);
    this.musicVolume = this._loadVolume(MUSIC_VOLUME_KEY, DEFAULT_MUSIC_VOLUME);
    this.musicTimer = null;
    this.nextStep = 0;
    this.stepIndex = 0;
    this.musicLevel = 0.5;
    this._lastMusicTarget = 0.5;
  }

  _loadVolume(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const v = Number(raw);
      if (!Number.isFinite(v)) return fallback;
      return clamp(v, 0, 1);
    } catch {
      return fallback;
    }
  }

  /** Must be called from a user gesture. Safe to call repeatedly. */
  init() {
    if (this.ready) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._setup();
      this.ready = true;
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch (err) {
      console.warn('[audio] unavailable', err);
      this.ctx = null;
      this.ready = false;
    }
  }

  _noiseBuffer(seconds = 2.0) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  /** Smooth looping random control signal (for jitter, flutter and texture). */
  _controlBuffer(seconds, knotRate) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    const knotCount = Math.max(2, Math.round(seconds * knotRate));
    const knots = new Float32Array(knotCount);
    for (let i = 0; i < knotCount; i++) {
      const r = Math.random() * 2 - 1;
      knots[i] = Math.sign(r) * Math.pow(Math.abs(r), 0.7);
    }
    for (let i = 0; i < len; i++) {
      const pos = (i / len) * knotCount;
      const i0 = Math.floor(pos) % knotCount;
      const i1 = (i0 + 1) % knotCount;
      const frac = pos - Math.floor(pos);
      const s = 0.5 - 0.5 * Math.cos(frac * Math.PI);
      data[i] = knots[i0] * (1 - s) + knots[i1] * s;
    }
    return buf;
  }

  _noiseLoop(filterType, freq, q, gain, destination) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    if (q !== undefined) filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(destination);
    src.start();
    return { src, filter, gain: g };
  }

  _setup() {
    const ctx = this.ctx;
    this.noise = this._noiseBuffer(2.0);

    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(ctx.destination);

    this.sfx = ctx.createGain();
    this.sfx.gain.value = this.sfxVolume;
    this.sfx.connect(this.master);

    const musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 3800;
    musicFilter.Q.value = 0.4;
    this.filter = musicFilter;
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0.0;
    this.musicGain.connect(musicFilter).connect(this.master);

    // --- Ambient ocean hiss ------------------------------------------------
    const ocean = this._noiseLoop('lowpass', 330, 0.5, 0.042, this.sfx);
    const oceanLfo = ctx.createOscillator();
    oceanLfo.frequency.value = 0.11;
    const oceanLfoGain = ctx.createGain();
    oceanLfoGain.gain.value = 0.014;
    oceanLfo.connect(oceanLfoGain).connect(ocean.gain.gain);
    oceanLfo.start();
    this.ocean = ocean;

    // --- Engine ------------------------------------------------------------
    this.engOsc1 = ctx.createOscillator();
    this.engOsc1.type = 'sawtooth';
    this.engOsc1.frequency.value = 52;
    this.engOsc2 = ctx.createOscillator();
    this.engOsc2.type = 'square';
    this.engOsc2.frequency.value = 26;
    const eng2Gain = ctx.createGain();
    eng2Gain.gain.value = 0.42;
    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 340;
    engFilter.Q.value = 1.0;
    this.engFilter = engFilter;
    this.engGain = ctx.createGain();
    this.engGain.gain.value = 0.0;
    this.engOsc1.connect(engFilter);
    this.engOsc2.connect(eng2Gain).connect(engFilter);
    engFilter.connect(this.engGain).connect(this.sfx);
    // Gentle idle lope
    const lope = ctx.createOscillator();
    lope.frequency.value = 6.2;
    const lopeGain = ctx.createGain();
    lopeGain.gain.value = 2.2;
    lope.connect(lopeGain).connect(this.engOsc1.frequency);
    lope.start();
    this.engOsc1.start();
    this.engOsc2.start();

    // --- Tyre squeal, sand rumble, wind ------------------------------------
    this._setupTireAudio();

    // Off-road slides (grass, snow, dirt) use pure band-passed noise hiss.
    this.offroadHiss = this._noiseLoop('bandpass', 1900, 2.2, 0.0, this.sfx);

    this.sand = this._noiseLoop('lowpass', 480, 0.6, 0.0, this.sfx);
    this.wind = this._noiseLoop('bandpass', 520, 0.55, 0.0, this.sfx);

    // --- Music scheduler ---------------------------------------------------
    this.nextStep = ctx.currentTime + 0.15;
    this.stepIndex = 0;
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = setInterval(() => this._scheduleMusic(), 55);
  }

  /**
   * Asphalt tyre sound, built from first principles rather than as a synth tone:
   *
   *  - Contact vibration is broadband stick-slip excitation, not a clean pitch.
   *    Two detuned wheel voices push noise through narrow resonant bands around
   *    the tyre tread/pipe modes (~0.8-1.3 kHz) and the horn-effect sheen
   *    (~2-3.5 kHz), with only a quiet harmonic core for definition.
   *  - The contact patch is chaotic: amplitude flutter and pitch waver are
   *    driven by smooth random control signals (~4-30 Hz), not pure sine LFOs.
   *  - Low-mid band-passed noise supplies the rubbery grind/rumble, and a
   *    broad high band adds abrasion sizzle ("shhhh"). Both scale with slip.
   *  - A short falling "yelp" one-shot marks the transition from grip to slide
   *    (and hard braking lockup) so slides start with a characteristic bite.
   */
  _setupTireAudio() {
    const ctx = this.ctx;
    this.tireBus = ctx.createGain();
    this.tireBus.gain.value = 0.9;
    this.tireBus.connect(this.sfx);

    this.tireFlutterBuf = this._controlBuffer(3.2, 36);
    this.tireWanderBuf = this._controlBuffer(5.5, 4.2);

    // Narrow harmonic core: strong fundamental with modest upper partials.
    const sqReal = new Float32Array(7);
    const sqImag = new Float32Array([0, 1.0, 0.34, 0.18, 0.09, 0.045, 0.02]);
    const squealWave = ctx.createPeriodicWave(sqReal, sqImag);
    this.tireChirpWave = ctx.createPeriodicWave(
      new Float32Array(5),
      new Float32Array([0, 1.0, 0.42, 0.2, 0.1]),
    );

    this.squealGain = ctx.createGain();
    this.squealGain.gain.value = 0;
    this.squealGain.connect(this.tireBus);

    // Two wheel voices (left/right) slightly detuned and panned for width/beating.
    const voiceDefs = [
      { pan: -0.42, detune: 0.968, offset: 0.13, flutterRate: 0.96 },
      { pan: 0.42, detune: 1.038, offset: 0.87, flutterRate: 1.045 },
    ];
    const bandDefs = [
      { ratio: 1.0, q: 8.5, gain: 5.2 },    // tread / pipe resonance ~0.8-1.3 kHz
      { ratio: 1.96, q: 11.0, gain: 2.8 },  // upper structural mode
      { ratio: 2.78, q: 3.8, gain: 1.15 },  // horn / air-pumping sheen (2-3.5 kHz)
    ];

    this.tireVoices = voiceDefs.map((def) => {
      const voiceOut = ctx.createGain();
      voiceOut.gain.value = 0.5;
      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = def.pan;
        voiceOut.connect(pan).connect(this.squealGain);
      } else {
        voiceOut.connect(this.squealGain);
      }

      const am = ctx.createGain();
      am.gain.value = 0.66;
      am.connect(voiceOut);

      // Noise excitation through tuned resonant bands.
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const bands = bandDefs.map((bd) => {
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1000 * def.detune * bd.ratio;
        filter.Q.value = bd.q;
        const g = ctx.createGain();
        g.gain.value = bd.gain;
        src.connect(filter).connect(g).connect(am);
        return { filter, ratio: bd.ratio };
      });
      src.start(0, def.offset);

      // Quiet tonal core so the resonant noise keeps a recognisable pitch.
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(squealWave);
      osc.frequency.value = 1000 * def.detune;
      const toneGain = ctx.createGain();
      toneGain.gain.value = 0.48;
      osc.connect(toneGain).connect(am);
      osc.start();

      // Slow pitch wander and faster ragged stick-slip flutter.
      const wanderSrc = ctx.createBufferSource();
      wanderSrc.buffer = this.tireWanderBuf;
      wanderSrc.loop = true;
      wanderSrc.start(0, def.offset * 0.61);
      const wanderPitch = ctx.createGain();
      wanderPitch.gain.value = 52; // cents
      wanderSrc.connect(wanderPitch);
      wanderPitch.connect(osc.detune);
      for (const b of bands) wanderPitch.connect(b.filter.detune);

      const flutterSrc = ctx.createBufferSource();
      flutterSrc.buffer = this.tireFlutterBuf;
      flutterSrc.loop = true;
      flutterSrc.playbackRate.value = def.flutterRate;
      flutterSrc.start(0, def.offset * 0.77);
      const flutterPitch = ctx.createGain();
      flutterPitch.gain.value = 11; // cents
      flutterSrc.connect(flutterPitch);
      flutterPitch.connect(osc.detune);
      for (const b of bands) flutterPitch.connect(b.filter.detune);
      const flutterAmp = ctx.createGain();
      flutterAmp.gain.value = 0.3;
      flutterSrc.connect(flutterAmp).connect(am.gain);

      return { osc, bands, detune: def.detune, flutterSrc, flutterBaseRate: def.flutterRate };
    });

    // Low-mid rubber grind, shared between the wheels.
    this.grindAM = ctx.createGain();
    this.grindAM.gain.value = 0.7;
    this.grindGain = ctx.createGain();
    this.grindGain.gain.value = 0;
    this.grindAM.connect(this.grindGain).connect(this.tireBus);
    this.grindLow = this._noiseLoop('bandpass', 250, 0.95, 1.0, this.grindAM);
    this.grindMid = this._noiseLoop('bandpass', 540, 1.25, 0.6, this.grindAM);

    // Broad abrasion / horn hiss.
    this.hissAM = ctx.createGain();
    this.hissAM.gain.value = 0.72;
    this.hissGain = ctx.createGain();
    this.hissGain.gain.value = 0;
    this.hissAM.connect(this.hissGain).connect(this.tireBus);
    this.hissBand = this._noiseLoop('bandpass', 3400, 0.62, 1.0, this.hissAM);
    this.hissAir = this._noiseLoop('bandpass', 6200, 1.4, 0.45, this.hissAM);

    // Shared rough texture for the grind and hiss layers.
    const texSrc = ctx.createBufferSource();
    texSrc.buffer = this.tireFlutterBuf;
    texSrc.loop = true;
    texSrc.playbackRate.value = 0.83;
    const texGrind = ctx.createGain();
    texGrind.gain.value = 0.24;
    texSrc.connect(texGrind).connect(this.grindAM.gain);
    const texHiss = ctx.createGain();
    texHiss.gain.value = 0.18;
    texSrc.connect(texHiss).connect(this.hissAM.gain);
    texSrc.start(0, 0.37);

    this._tireSquealArmed = true;
    this._tireBrakeArmed = true;
    this._lastTireChirp = -10;
  }

  /** Short contact-break "yelp" when a slide or hard braking first bites. */
  _tireChirp(strength, freq, brake = false) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.004;
    const k = clamp(strength, 0.15, 1);
    const f0 = clamp(freq, 700, 1500);
    const out = ctx.createGain();
    out.gain.value = 1;
    out.connect(this.tireBus);

    const osc = ctx.createOscillator();
    osc.setPeriodicWave(this.tireChirpWave);
    const fPeak = f0 * (brake ? 1.32 : 1.48);
    const fEnd = f0 * (brake ? 0.92 : 1.04);
    osc.frequency.setValueAtTime(fPeak, now);
    osc.frequency.exponentialRampToValueAtTime(fEnd, now + 0.16);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f0 * 1.4;
    bp.Q.value = 1.1;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.11 * k, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + (brake ? 0.16 : 0.14));
    osc.connect(bp).connect(env).connect(out);
    osc.start(now);
    osc.stop(now + 0.2);

    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = f0 * (brake ? 1.6 : 1.9);
    nf.Q.value = 1.4;
    const nenv = ctx.createGain();
    nenv.gain.setValueAtTime(0.0001, now);
    nenv.gain.linearRampToValueAtTime(0.1 * k, now + 0.008);
    nenv.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    src.connect(nf).connect(nenv).connect(out);
    src.start(now, Math.random() * 1.5);
    src.stop(now + 0.16);
    src.onended = () => out.disconnect();
  }

  // -------------------------------------------------------------------------
  // Music
  // -------------------------------------------------------------------------

  _scheduleMusic() {
    const ctx = this.ctx;
    if (!this.ready || !ctx || ctx.state !== 'running') return;
    const horizon = ctx.currentTime + 0.22;
    // If we fell far behind (tab hidden etc.), jump back to now.
    if (this.nextStep < ctx.currentTime - 0.5) this.nextStep = ctx.currentTime + 0.06;
    let guard = 0;
    while (this.nextStep < horizon && guard < 12) {
      this._scheduleStep(this.stepIndex, this.nextStep);
      this.nextStep += STEP_DUR;
      this.stepIndex = (this.stepIndex + 1) % TOTAL_STEPS;
      guard++;
    }
  }

  _scheduleStep(stepIndex, baseTime) {
    const bar = Math.floor(stepIndex / STEPS_PER_BAR);
    const s = stepIndex % STEPS_PER_BAR;
    const chord = CHORDS[bar];
    const t = baseTime + (s % 2 === 1 ? SWING : 0);

    if (s === 0) {
      this._playPad(t, STEP_DUR * STEPS_PER_BAR, chord.pad);
      // little lift / swell on the first bar of the progression
      if (bar === 0) this._playSparkle(t + 0.05, [74, 78, 81, 85]);
    }

    // Bass: root on beat 1 and 3, fifth pickup near the end of the bar.
    if (s === 0) this._playBass(t, chord.root, 1.25, 0.17);
    if (s === 4) this._playBass(t, chord.root, 0.75, 0.13);
    if (s === 6) this._playBass(t, chord.root + 7, 0.35, 0.085);
    if (s === 7 && bar % 2 === 1) this._playBass(t, chord.root + 12, 0.22, 0.06);

    // Keys
    const pat = KEY_PATTERNS[bar % KEY_PATTERNS.length];
    const idx = pat[s];
    if (idx !== null && idx !== undefined) {
      const ext = [chord.pad[0], chord.pad[1], chord.pad[2], chord.pad[3], chord.pad[0] + 12, chord.pad[1] + 12];
      const note = ext[idx % ext.length] + 12; // lift slightly for presence
      const vel = s === 0 || s === 4 ? 0.085 : 0.062;
      this._playKey(t, note, vel, 1.1);
    }

    // Drums
    if (s === 0 || s === 4) this._playKick(t, s === 0 ? 0.21 : 0.17);
    if (s === 7 && bar % 2 === 1) this._playKick(t, 0.085);
    if (s === 2 || s === 6) this._playSnare(t, 0.052);
    const hatGain = s % 2 === 0 ? 0.026 : 0.015;
    this._playHat(t, hatGain, 0.035);
    if (s === 7) this._playHat(t, 0.022, 0.16);
  }

  _playPad(t, dur, notes) {
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(0.1, t + 0.9);
    out.gain.setValueAtTime(0.1, t + dur - 0.2);
    out.gain.linearRampToValueAtTime(0.0001, t + dur + 1.1);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 950;
    lp.Q.value = 0.5;
    lp.connect(out).connect(this.musicGain);
    const end = t + dur + 1.2;
    for (const m of notes) {
      for (const [type, detune, amp] of [['triangle', -5, 0.52], ['sine', 6, 0.48]]) {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = midiToFreq(m);
        osc.detune.value = detune;
        const g = ctx.createGain();
        g.gain.value = amp;
        osc.connect(g).connect(lp);
        osc.start(t);
        osc.stop(end);
      }
    }
  }

  _playKey(t, midi, gain, dur) {
    const ctx = this.ctx;
    const f = midiToFreq(midi);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2100;
    lp.connect(env).connect(this.musicGain);
    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = f;
    o1.connect(lp);
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = f * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.16;
    o2.connect(g2).connect(lp);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  _playBass(t, midi, dur, gain) {
    const ctx = this.ctx;
    // Chord roots are already written in the bass register (MIDI 35–45 ≈ 62–110 Hz).
    const f = midiToFreq(midi);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 280;
    lp.connect(env).connect(this.musicGain);
    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = f * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.24;
    o1.connect(lp);
    o2.connect(g2).connect(lp);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  _playKick(t, gain) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, t);
    osc.frequency.exponentialRampToValueAtTime(46, t + 0.13);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    osc.connect(env).connect(this.musicGain);
    osc.start(t);
    osc.stop(t + 0.34);
  }

  _noiseBurst(t, type, freq, q, gain, decay, destination = this.musicGain) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    // Random offset so bursts sound less repetitive
    const offset = Math.random() * 1.5;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    src.connect(filter).connect(env).connect(destination);
    src.start(t, offset);
    src.stop(t + decay + 0.04);
  }

  _playSnare(t, gain) {
    this._noiseBurst(t, 'bandpass', 1750, 0.9, gain, 0.13);
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.08);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain * 0.55, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    osc.connect(env).connect(this.musicGain);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  _playHat(t, gain, decay) {
    this._noiseBurst(t, 'highpass', 6800, 0.7, gain, decay);
  }

  _playSparkle(t, notes) {
    const ctx = this.ctx;
    notes.forEach((m, i) => {
      const t0 = t + i * 0.075;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = midiToFreq(m);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(0.035, t0 + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4);
      osc.connect(env).connect(this.musicGain);
      osc.start(t0);
      osc.stop(t0 + 1.5);
    });
  }

  // -------------------------------------------------------------------------
  // SFX & continuous state
  // -------------------------------------------------------------------------

  _sfxBeep(freq, start, dur, gain, type = 'triangle') {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(env).connect(this.sfx);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  countdownBeep(go = false) {
    if (!this.ready) return;
    const t = this.ctx.currentTime + 0.01;
    if (go) {
      this._sfxBeep(880, t, 0.42, 0.2, 'triangle');
      this._sfxBeep(1318.5, t, 0.34, 0.09, 'sine');
    } else {
      this._sfxBeep(440, t, 0.16, 0.17, 'triangle');
    }
  }

  finishChime() {
    if (!this.ready) return;
    const t = this.ctx.currentTime + 0.04;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._sfxBeep(f, t + i * 0.085, 0.55, 0.13, 'triangle');
      this._sfxBeep(f * 2, t + i * 0.085, 0.35, 0.035, 'sine');
    });
  }

  wallThud(intensity = 1) {
    if (!this.ready) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.005;
    const k = clamp(intensity, 0.15, 1);
    this._noiseBurst(t, 'lowpass', 300, 0.6, 0.22 * k, 0.16, this.sfx);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(54, t + 0.14);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.26 * k, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(env).connect(this.sfx);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  uiClick() {
    if (!this.ready) return;
    this._sfxBeep(660, this.ctx.currentTime + 0.005, 0.07, 0.07, 'sine');
  }

  _set(param, value, tau = 0.06) {
    if (!this.ready) return;
    param.setTargetAtTime(value, this.ctx.currentTime, tau);
  }

  /**
   * Per-frame continuous mix. state: 'menu' | 'countdown' | 'racing' | 'paused' | 'finished'.
   */
  update(state, car) {
    if (!this.ready) return;
    const ctx = this.ctx;
    if (ctx.state === 'suspended') return;

    let musicTarget = 0.5;
    let engineTarget = 0;
    let engFreq = 56;
    let engFilterFreq = 330;
    let tireMix = { squeal: 0, grind: 0, hiss: 0, squealK: 0, brakeScrub: 0, speedN: 0, freq: 1000, grindLowFreq: 250, grindMidFreq: 540, hissFreq: 3400 };
    let offroadHissTarget = 0;
    let offroadHissFreq = 1900;
    let sandTarget = 0;
    let windTarget = 0;

    if (state !== 'racing') {
      this._tireSquealArmed = true;
      this._tireBrakeArmed = true;
    }

    if (car) {
      const speedN = clamp(car.speed / CAR.maxSpeed, 0, 1);
      const throttle = car.throttle || 0;
      // Higher-revving engine note as the coupe picks up speed.
      engFreq = 56 + speedN * 205 + throttle * 16;
      engFilterFreq = 330 + speedN * 1900 + throttle * 220;
      if (state === 'countdown') {
        engineTarget = 0.036;
        musicTarget = 0.42;
      } else if (state === 'racing') {
        // Default engine level sits a touch under the music bus.
        engineTarget = 0.034 + 0.058 * speedN + 0.026 * throttle;
        tireMix = tireMixForCar(car);
        const nowCtx = ctx.currentTime;
        if (car.onRoad) {
          // Grip -> slide onset gets a short contact-break chirp; re-arm once quiet.
          if (tireMix.squealK > 0.18) {
            if (this._tireSquealArmed) {
              this._tireSquealArmed = false;
              if (nowCtx - this._lastTireChirp > 0.28) {
                this._lastTireChirp = nowCtx;
                this._tireChirp(clamp(0.3 + tireMix.squealK * 0.9, 0.25, 1), tireMix.freq, false);
              }
            }
          } else if (tireMix.squealK < 0.05) {
            this._tireSquealArmed = true;
          }
          if (tireMix.brakeScrub > 0.16) {
            if (this._tireBrakeArmed) {
              this._tireBrakeArmed = false;
              if (nowCtx - this._lastTireChirp > 0.28) {
                this._lastTireChirp = nowCtx;
                this._tireChirp(clamp(0.25 + tireMix.brakeScrub * 0.7, 0.2, 0.9), tireMix.freq * 0.9, true);
              }
            }
          } else if (tireMix.brakeScrub < 0.05) {
            this._tireBrakeArmed = true;
          }
        } else {
          this._tireSquealArmed = true;
          this._tireBrakeArmed = true;
          const hissK = clamp((car.slip - 1.8) / 5.0, 0, 1);
          offroadHissTarget = 0.13 * hissK * clamp(car.speed / 8, 0, 1);
          offroadHissFreq = 1700 + hissK * 800;
        }
        sandTarget = car.onRoad ? 0 : clamp(car.speed / 14, 0, 1) * 0.16;
        windTarget = speedN * speedN * 0.085;
        musicTarget = 0.5;
      } else if (state === 'finished') {
        engineTarget = 0.015;
        musicTarget = 0.42;
      } else if (state === 'paused') {
        engineTarget = 0.008;
        musicTarget = 0.13;
      }
    } else if (state === 'menu') {
      musicTarget = 0.48;
      windTarget = 0.012;
    }

    const now = ctx.currentTime;
    this._lastMusicTarget = musicTarget;
    this.engOsc1.frequency.setTargetAtTime(engFreq, now, 0.05);
    this.engOsc2.frequency.setTargetAtTime(engFreq * 0.5, now, 0.05);
    this.engFilter.frequency.setTargetAtTime(engFilterFreq, now, 0.06);
    this.engGain.gain.setTargetAtTime(engineTarget, now, 0.08);

    // --- Tyre layers -------------------------------------------------------
    this.squealGain.gain.setTargetAtTime(tireMix.squeal, now, 0.04);
    this.grindGain.gain.setTargetAtTime(tireMix.grind, now, 0.045);
    this.hissGain.gain.setTargetAtTime(tireMix.hiss, now, 0.045);
    const flutterRate = 0.8 + 0.45 * tireMix.speedN + 0.25 * tireMix.squealK + 0.15 * tireMix.brakeScrub;
    for (const voice of this.tireVoices) {
      voice.osc.frequency.setTargetAtTime(tireMix.freq * voice.detune, now, 0.055);
      voice.flutterSrc.playbackRate.setTargetAtTime(voice.flutterBaseRate * flutterRate, now, 0.08);
      for (const band of voice.bands) {
        band.filter.frequency.setTargetAtTime(tireMix.freq * voice.detune * band.ratio, now, 0.055);
      }
    }
    this.grindLow.filter.frequency.setTargetAtTime(tireMix.grindLowFreq, now, 0.06);
    this.grindMid.filter.frequency.setTargetAtTime(tireMix.grindMidFreq, now, 0.06);
    this.hissBand.filter.frequency.setTargetAtTime(tireMix.hissFreq, now, 0.06);

    this.offroadHiss.filter.frequency.setTargetAtTime(offroadHissFreq, now, 0.05);
    this.offroadHiss.gain.gain.setTargetAtTime(offroadHissTarget, now, 0.05);
    this.sand.gain.gain.setTargetAtTime(sandTarget, now, 0.08);
    this.wind.gain.gain.setTargetAtTime(windTarget, now, 0.1);
    this.musicGain.gain.setTargetAtTime(musicTarget * this.musicVolume, now, 0.25);
  }

  setSfxVolume(volume) {
    this.sfxVolume = clamp(Number(volume) || 0, 0, 1);
    try { localStorage.setItem(SFX_VOLUME_KEY, String(this.sfxVolume)); } catch { /* ignore */ }
    if (this.ready) this.sfx.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.03);
  }

  setMusicVolume(volume) {
    this.musicVolume = clamp(Number(volume) || 0, 0, 1);
    try { localStorage.setItem(MUSIC_VOLUME_KEY, String(this.musicVolume)); } catch { /* ignore */ }
    if (this.ready) {
      this.musicGain.gain.setTargetAtTime(this._lastMusicTarget * this.musicVolume, this.ctx.currentTime, 0.06);
    }
  }

  setMuted(muted) {
    this.muted = !!muted;
    try {
      localStorage.setItem('coastal-hotlap-muted', this.muted ? '1' : '0');
    } catch { /* ignore */ }
    if (this.ready) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, this.ctx.currentTime, 0.04);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }
}
