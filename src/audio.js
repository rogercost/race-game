// Procedural WebAudio: engine, tires, sand, wind, ocean ambience, UI/world SFX
// and a step-sequenced generated soundtrack. No audio files.
// Menus play a chill synth / lo-fi loop; every circuit has its own driving theme
// from src/music/<trackId>.js, selected automatically when a race starts.

import { CAR, hardTurnAmount } from './physics.js';
import { MusicKit } from './music/kit.js';
import { MENU_THEME, getTrackTheme } from './music/index.js';

const SFX_VOLUME_KEY = 'coastal-hotlap-sfx-volume';
const MUSIC_VOLUME_KEY = 'coastal-hotlap-music-volume';
const DEFAULT_SFX_VOLUME = 0.8;
const DEFAULT_MUSIC_VOLUME = 0.8;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Map car telemetry to tire-sound synth parameters.
 * Only a hard turn/slide triggers squeal (lateral slip speed supplies energy,
 * slip angle gates it off for gentle cornering); speed raises amplitude/pitch;
 * hard braking adds a longitudinal lockup scrub layer.
 */
export function tireMixForCar(car) {
  const speed = Math.max(0, car?.speed || 0);
  const slip = Math.max(0, car?.slip || 0);
  const onRoad = !!car?.onRoad;
  const speedN = clamp(speed / CAR.maxSpeed, 0, 1);

  const slideSpeedK = clamp((slip - 1.6) / 7.0, 0, 1);
  const hardTurnK = hardTurnAmount(car);
  const squealK = Math.pow(slideSpeedK, 0.85) * Math.pow(hardTurnK, 0.8);
  // Tire/road sound power scales steeply with speed; keep low-speed slides audible.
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
    this.stepDur = 0.125;
    this.bpm = 120;
    this.trackId = 'original';
    this.activeTheme = null;
    this.kit = null;
    this.themeBus = null;
    this._themeWarned = false;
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

    // --- Tire squeal, sand rumble, wind ------------------------------------
    this._setupTireAudio();

    // Off-road slides (grass, snow, dirt) use pure band-passed noise hiss.
    this.offroadHiss = this._noiseLoop('bandpass', 1900, 2.2, 0.0, this.sfx);

    this.sand = this._noiseLoop('lowpass', 480, 0.6, 0.0, this.sfx);
    this.wind = this._noiseLoop('bandpass', 520, 0.55, 0.0, this.sfx);

    // --- Music scheduler ---------------------------------------------------
    this.stepIndex = 0;
    this.nextStep = ctx.currentTime + 0.2;
    this._activateTheme(MENU_THEME, true);
    if (this.musicTimer) clearInterval(this.musicTimer);
    this.musicTimer = setInterval(() => this._scheduleMusic(), 55);
  }

  /**
   * Asphalt tire sound, built from first principles rather than as a synth tone:
   *
   *  - Contact vibration is broadband stick-slip excitation, not a clean pitch.
   *    Two detuned wheel voices push noise through narrow resonant bands around
   *    the tire tread/pipe modes (~0.8-1.3 kHz) and the horn-effect sheen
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
    this.tireBus.gain.value = 0.55;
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

      // Quiet tonal core so the resonant noise keeps a recognizable pitch.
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

  /** Select the circuit whose theme plays when a race starts. */
  setTrack(trackId) {
    if (!trackId || trackId === this.trackId) return;
    this.trackId = trackId;
    if (this.ready && this.activeTheme && this.activeTheme.id !== 'menu') {
      this._activateTheme(getTrackTheme(this.trackId));
    }
  }

  /** Swap the active theme on a fresh bus so the previous loop fades out cleanly. */
  _activateTheme(theme, immediate = false) {
    if (!this.ctx || !theme || !this.musicGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const prevBus = this.themeBus;
    if (prevBus) {
      try {
        prevBus.gain.cancelScheduledValues(now);
        prevBus.gain.setValueAtTime(Math.max(0.0001, prevBus.gain.value), now);
        prevBus.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      } catch { /* ignore */ }
      setTimeout(() => {
        try { prevBus.disconnect(); } catch { /* ignore */ }
      }, 1600);
    }
    const bus = ctx.createGain();
    const trim = clamp(Number.isFinite(theme.volume) ? theme.volume : 1, 0.2, 1.5);
    bus.gain.value = 0.0001;
    bus.connect(this.musicGain);
    if (immediate) {
      bus.gain.setValueAtTime(trim, now);
    } else {
      bus.gain.setValueAtTime(0.0001, now);
      bus.gain.linearRampToValueAtTime(trim, now + 0.28);
    }
    const filterTarget = clamp(Number.isFinite(theme.filterHz) ? theme.filterHz : 4800, 800, 16000);
    if (this.filter) this.filter.frequency.setTargetAtTime(filterTarget, now, 0.12);
    this.themeBus = bus;
    this.activeTheme = theme;
    this.kit = new MusicKit(ctx, this.noise, bus);
    this.bpm = clamp(Number(theme.bpm) || 120, 50, 200);
    const stepsPerBar = Math.max(1, Math.round(Number(theme.stepsPerBar) || 16));
    this.stepDur = 240 / (this.bpm * stepsPerBar);
    this.stepIndex = 0;
    this.nextStep = now + (immediate ? 0.15 : 0.12);
    this._themeWarned = false;
  }

  _scheduleMusic() {
    const ctx = this.ctx;
    const theme = this.activeTheme;
    if (!this.ready || !ctx || ctx.state !== 'running' || !theme || !this.kit) return;
    const now = ctx.currentTime;
    const horizon = now + 0.22;
    // If we fell far behind (tab hidden etc.), jump back to now.
    if (this.nextStep < now - 0.5) this.nextStep = now + 0.06;
    const stepDur = this.stepDur;
    const stepsPerBar = Math.max(1, Math.round(Number(theme.stepsPerBar) || 16));
    const bars = Math.max(1, Math.round(Number(theme.bars) || 8));
    const totalSteps = stepsPerBar * bars;
    const swing = clamp(Number(theme.swing) || 0, 0, 0.5);
    let guard = 0;
    while (this.nextStep < horizon && guard < 16) {
      const step = this.stepIndex % totalSteps;
      const bar = Math.floor(step / stepsPerBar);
      const local = step % stepsPerBar;
      const t = this.nextStep + (step % 2 === 1 ? swing * stepDur : 0);
      try {
        theme.schedule(this.kit, step, t, {
          step,
          local,
          bar,
          bars,
          stepsPerBar,
          stepDur,
          bpm: this.bpm,
          swing,
        });
      } catch (err) {
        if (!this._themeWarned) {
          this._themeWarned = true;
          console.warn(`[music] theme "${theme.id}" failed at step ${step}`, err);
        }
      }
      this.nextStep += stepDur;
      this.stepIndex = (this.stepIndex + 1) % totalSteps;
      guard++;
    }
  }

  /** Filtered noise burst used by collision SFX. */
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

    // Menu screens keep the chill loop; races/replays use the circuit's theme.
    const wantedTheme = state === 'menu' ? MENU_THEME : getTrackTheme(this.trackId);
    if (this.activeTheme !== wantedTheme) this._activateTheme(wantedTheme);

    let musicTarget = 0.72;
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
        musicTarget = 0.62;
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
        musicTarget = 0.72;
      } else if (state === 'finished') {
        engineTarget = 0.015;
        musicTarget = 0.62;
      } else if (state === 'paused') {
        engineTarget = 0.008;
        musicTarget = 0.19;
      }
    } else if (state === 'menu') {
      musicTarget = 0.7;
      windTarget = 0.012;
    }

    const now = ctx.currentTime;
    this._lastMusicTarget = musicTarget;
    this.engOsc1.frequency.setTargetAtTime(engFreq, now, 0.05);
    this.engOsc2.frequency.setTargetAtTime(engFreq * 0.5, now, 0.05);
    this.engFilter.frequency.setTargetAtTime(engFilterFreq, now, 0.06);
    this.engGain.gain.setTargetAtTime(engineTarget, now, 0.08);

    // --- Tire layers -------------------------------------------------------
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
