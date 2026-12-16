import { clamp } from './track.js';
import {
  createCarState,
  startCar,
  resetCarToTrack,
  stepCar,
  holdCar,
} from './physics.js';
import { ROAD_Y } from './trackMesh.js';
import { ChaseCamera } from './camera.js';
import { loadSave, commitRun, LapRecorder, GhostPlayer } from './ghost.js';
import { formatTime, formatDeltaShort } from './hud.js';

const FIXED_DT = 1 / 120;
const MAX_STEPS = 16;
const COUNTDOWN_2 = 0.85;
const COUNTDOWN_1 = 1.7;
const GO_TIME = 2.55;
const GO_FLASH = 0.85;
const TOUCH_KEY = 'coastal-hotlap-touch';
const ZERO_INPUT = Object.freeze({ steer: 0, throttle: 0, brake: 0 });

const $ = (id) => document.getElementById(id);
const PRIMARY_BUTTONS = { menu: 'btn-start', pause: 'btn-resume', results: 'btn-again' };
function focusMapFor(name) {
  return PRIMARY_BUTTONS[name] || null;
}

export class Game {
  constructor(ctx) {
    Object.assign(this, ctx);
    this.state = 'menu';
    this.worldTime = 0;
    this.elapsed = 0;
    this.countdownT = 0;
    this.countdownStage = -1;
    this.goFlashT = 0;
    this.physAcc = 0;
    this.wallCooldown = 0;
    this.ghostPlayer = null;
    this.ghostPos = null;
    this.recorder = null;
    this.prevBestTime = null;
    this.runTopSpeed = 0;
    this.results = null;
    this.save = loadSave();
    this.car = createCarState();
    startCar(this.car, this.track);
    this.vis = { roll: 0, pitch: 0, prevVLong: 0, spin: 0 };
    this.camera = new ChaseCamera(this.camera, this.track);
    this._sunWide = null;

    // Touch controls preference: ask at the start, defaulting to detected device.
    this.detectedTouch = (() => {
      try {
        return (
          (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
          (navigator.maxTouchPoints || 0) > 0
        );
      } catch {
        return false;
      }
    })();
    let storedTouch = null;
    try { storedTouch = localStorage.getItem(TOUCH_KEY); } catch { /* ignore */ }
    this.touchChoice = storedTouch === null ? this.detectedTouch : storedTouch === '1';

    this._bindUi();
    this._applyTouchUi();
    this._applyMuteUi();
    this._refreshMenu();
    this.syncCarVisual(0.016, ZERO_INPUT);
    this.ghostRoadster.root.visible = false;
    this.hud.hide();
    this.hud.showCountdown(null);
    this.showScreen('menu');
    this.camera.updateMenu(0);
    this._updateSun(this.track.bounds.centerX, this.track.bounds.centerZ, true);
    this.world.update(0, 0);
  }

  // -------------------------------------------------------------------------
  // UI wiring
  // -------------------------------------------------------------------------

  _bindUi() {
    // Initialise audio on the very first user gesture (browser autoplay rules).
    window.addEventListener('pointerdown', () => this.audio.init(), { once: true, capture: true });

    $('btn-start').addEventListener('click', () => {
      this.audio.init();
      this.startRun();
    });

    // Touch prompt on the start screen
    for (const [id, choice] of [['touch-yes', true], ['touch-no', false]]) {
      $(id).addEventListener('click', (e) => {
        this.audio.init();
        this.audio.uiClick();
        this.setTouchChoice(choice, true);
        // For pointer clicks, return focus to Start so Enter/Space starts the race.
        if (e.detail > 0) $('btn-start').focus({ preventScroll: true });
      });
    }

    $('btn-reset').addEventListener('click', () => {
      if (this.state === 'racing') this.resetToTrack();
    });
    $('btn-pause').addEventListener('click', () => this.togglePause());
    $('btn-mute').addEventListener('click', () => this.toggleMute());

    $('btn-resume').addEventListener('click', () => this.resume());
    $('btn-restart-pause').addEventListener('click', () => this.restartRun());
    $('btn-menu-pause').addEventListener('click', () => this.toMenu());

    $('btn-again').addEventListener('click', () => this.startRun());
    $('btn-menu-results').addEventListener('click', () => this.toMenu());

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const tag = document.activeElement?.tagName;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (this.state === 'racing' || this.state === 'countdown') {
          e.preventDefault();
          this.pause();
        } else if (this.state === 'paused') {
          e.preventDefault();
          this.resume();
        }
        return;
      }
      if (e.code === 'KeyR') {
        if (this.state === 'racing') {
          e.preventDefault();
          this.resetToTrack();
        } else if (this.state === 'paused') {
          e.preventDefault();
          this.restartRun();
        }
        return;
      }
      if (e.code === 'KeyM') {
        this.toggleMute();
        return;
      }
      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        // Buttons handle Enter natively when focused; this is the fallback path.
        if (tag === 'BUTTON') return;
        if (this.state === 'menu' || this.state === 'finished') {
          e.preventDefault();
          this.startRun();
        } else if (this.state === 'paused') {
          e.preventDefault();
          this.resume();
        }
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && (this.state === 'racing' || this.state === 'countdown')) {
        this.pause();
      }
    });
  }

  _applyTouchUi() {
    document.body.classList.toggle('touch-on', this.touchChoice);
    for (const [id, value] of [['touch-yes', true], ['touch-no', false]]) {
      const el = $(id);
      const selected = this.touchChoice === value;
      el.classList.toggle('is-selected', selected);
      el.setAttribute('aria-pressed', selected ? 'true' : 'false');
    }
    const note = $('device-note');
    if (this.detectedTouch) {
      note.textContent = 'Touch device detected — on-screen buttons are recommended.';
    } else {
      note.textContent = 'Desktop detected — keyboard is ready. Enable buttons for a touchscreen.';
    }
  }

  setTouchChoice(enabled, persist = true) {
    this.touchChoice = !!enabled;
    if (persist) {
      try { localStorage.setItem(TOUCH_KEY, this.touchChoice ? '1' : '0'); } catch { /* ignore */ }
    }
    this._applyTouchUi();
  }

  _applyMuteUi() {
    const muted = !!this.audio.muted;
    document.body.classList.toggle('is-muted', muted);
    const btn = $('btn-mute');
    btn.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
    btn.title = muted ? 'Unmute (M)' : 'Mute (M)';
  }

  toggleMute() {
    this.audio.init();
    this.audio.toggleMute();
    this._applyMuteUi();
    if (!this.audio.muted) this.audio.uiClick();
  }

  _refreshMenu() {
    const best = this.save.best;
    const strip = $('menu-best');
    if (best) {
      strip.innerHTML = `<span class="best-kicker">YOUR BEST LAP</span><strong>${formatTime(best.time)}</strong><span class="ghost-chip">GHOST READY</span>`;
      strip.classList.remove('is-empty');
    } else {
      strip.innerHTML = `<span class="best-kicker">NO TIME SET YET</span><strong>Set the pace</strong>`;
      strip.classList.add('is-empty');
    }
  }

  _populateResults() {
    const r = this.results;
    $('results-time').textContent = formatTime(r.time);
    $('results-best').textContent = formatTime(r.bestTime);
    $('results-top').textContent = `${Math.round(r.topSpeed * 3.6)} km/h`;
    const deltaEl = $('results-delta');
    if (r.delta === null) {
      deltaEl.textContent = 'First lap';
      deltaEl.className = 'is-neutral';
    } else {
      deltaEl.textContent = formatDeltaShort(r.delta);
      deltaEl.className = r.delta < -0.0005 ? 'is-ahead' : r.delta > 0.0005 ? 'is-behind' : 'is-neutral';
    }
    const badge = $('results-badge');
    badge.classList.toggle('is-hidden', !r.isNewBest);
    const list = $('attempts-list');
    list.innerHTML = '';
    this.save.history.forEach((h, i) => {
      const li = document.createElement('li');
      let tag = '';
      if (i === 0 && r.isNewBest) tag = '<span class="attempt-tag is-best">★ NEW BEST</span>';
      else if (i === 0) tag = '<span class="attempt-tag">THIS RUN</span>';
      else if (Math.abs(h.time - r.bestTime) < 0.0005) tag = '<span class="attempt-tag is-best">BEST</span>';
      li.innerHTML = `<span class="attempt-index">${i + 1}</span><span class="attempt-time">${formatTime(h.time)}</span>${tag}`;
      if (i === 0) li.classList.add('is-latest');
      list.appendChild(li);
    });
  }

  showScreen(name) {
    for (const id of ['screen-menu', 'screen-pause', 'screen-results']) {
      $(id).classList.toggle('is-hidden', id !== `screen-${name}`);
    }
    document.body.classList.toggle('has-overlay', !!name);
    this._pendingFocus = name && focusMapFor(name) ? name : null;
  }

  _blurActive() {
    const el = document.activeElement;
    if (el && el !== document.body && typeof el.blur === 'function') el.blur();
  }

  // -------------------------------------------------------------------------
  // State transitions
  // -------------------------------------------------------------------------

  /** Called from update() when a screen was just shown, to set keyboard focus. */
  _applyPendingFocus() {
    const key = this._pendingFocus;
    if (!key) return;
    const expected = { menu: 'menu', pause: 'paused', results: 'finished' }[key];
    this._pendingFocus = null;
    if (this.state !== expected) return;
    const el = $(PRIMARY_BUTTONS[key]);
    if (el && document.activeElement !== el) el.focus({ preventScroll: true });
  }

  startRun() {
    this.audio.init();
    this._blurActive();
    this.showScreen(null);
    this._pendingFocus = null;
    this.ghostPlayer = null;
    const best = this.save.best;
    this.prevBestTime = best ? best.time : null;
    startCar(this.car, this.track);
    this.vis.prevVLong = 0;
    this.ghostRoadster.root.visible = false;
    this.effects.reset();
    this.camera.snap(this.car);
    this.camera.trauma = 0;
    this.recorder = new LapRecorder(this.car);
    if (best) {
      this.ghostPlayer = new GhostPlayer(best.samples);
      this.ghostPos = this.ghostPlayer.sampleAt(0);
      this._syncGhost();
    } else {
      this.ghostPos = null;
    }
    this.elapsed = 0;
    this.countdownT = 0;
    this.countdownStage = 0;
    this.goFlashT = 0;
    this.physAcc = 0;
    this.wallCooldown = 0;
    this.runTopSpeed = 0;
    this.input.clear();
    this.hud.reset();
    this.hud.setBest(this.prevBestTime);
    this.hud.show();
    this.hud.showCountdown('3');
    this.audio.countdownBeep(false);
    this.audio.uiClick();
    this.state = 'countdown';
    this.world.update(0, this.worldTime);
    this.syncCarVisual(0.016, ZERO_INPUT);
    this._updateSun(this.car.x, this.car.z, false);
  }

  _go() {
    this.state = 'racing';
    this.elapsed = 0;
    this.goFlashT = GO_FLASH;
    this.physAcc = 0;
    this.countdownT = 0;
    this.hud.showCountdown('GO!', true);
    this.audio.countdownBeep(true);
  }

  togglePause() {
    if (this.state === 'paused') this.resume();
    else if (this.state === 'racing' || this.state === 'countdown') this.pause();
  }

  pause() {
    if (this.state !== 'racing' && this.state !== 'countdown') return;
    this.prevState = this.state;
    this.state = 'paused';
    this.input.clear();
    this._blurActive();
    this.showScreen('pause');
  }

  resume() {
    if (this.state !== 'paused') return;
    this._blurActive();
    this.showScreen(null);
    this.state = this.prevState || 'racing';
  }

  restartRun() {
    this.startRun();
  }

  toMenu() {
    this._blurActive();
    this.input.clear();
    this.state = 'menu';
    this.hud.hide();
    this.hud.showCountdown(null);
    this.ghostRoadster.root.visible = false;
    this.ghostPos = null;
    this.ghostPlayer = null;
    this.save = loadSave();
    this._refreshMenu();
    startCar(this.car, this.track);
    this.vis.prevVLong = 0;
    this.vis.roll = 0;
    this.vis.pitch = 0;
    this.effects.reset();
    this.syncCarVisual(0.016, ZERO_INPUT);
    this.camera.updateMenu(0);
    this.showScreen('menu');
    this.audio.uiClick();
  }

  resetToTrack() {
    if (this.state !== 'racing') return;
    resetCarToTrack(this.car, this.track);
    this.physAcc = 0;
    this.vis.prevVLong = 0;
    this.vis.roll = 0;
    this.vis.pitch = 0;
    this.effects.reset();
    this.camera.snap(this.car);
    this.audio.uiClick();
  }

  finishRun() {
    const time = this.elapsed;
    const samples = this.recorder.finish(time, this.car);
    const result = commitRun(this.save, { time, samples });
    this.save = result.save;
    this.results = {
      time,
      isNewBest: result.isNewBest,
      delta: result.delta,
      prevBestTime: result.prevBestTime,
      bestTime: this.save.best.time,
      topSpeed: this.runTopSpeed,
    };
    this.state = 'finished';
    this.physAcc = 0;
    this.ghostPos = null;
    this.ghostRoadster.root.visible = false;
    this.hud.showCountdown(null);
    this.hud.hide();
    this.input.clear();
    this._blurActive();
    this._populateResults();
    this.showScreen('results');
    this.audio.finishChime();
  }

  // -------------------------------------------------------------------------
  // Per-frame update
  // -------------------------------------------------------------------------

  update(dt) {
    this._applyPendingFocus();
    const paused = this.state === 'paused';
    if (!paused) this.worldTime += dt;
    this.world.update(paused ? 0 : dt, this.worldTime);

    switch (this.state) {
      case 'menu':
        this.camera.updateMenu(dt);
        this._updateSun(this.track.bounds.centerX, this.track.bounds.centerZ, true);
        break;
      case 'countdown':
        this._updateCountdown(dt);
        break;
      case 'racing':
        this._updateRacing(dt);
        break;
      case 'paused':
        break;
      case 'finished':
        this._updateFinished(dt);
        break;
      default:
        break;
    }
    this.audio.update(this.state, this.state === 'menu' ? null : this.car);
  }

  _updateCountdown(dt) {
    this.countdownT += dt;
    const t = this.countdownT;
    if (this.countdownStage === 0 && t >= COUNTDOWN_2) {
      this.countdownStage = 1;
      this.hud.showCountdown('2');
      this.audio.countdownBeep(false);
    } else if (this.countdownStage === 1 && t >= COUNTDOWN_1) {
      this.countdownStage = 2;
      this.hud.showCountdown('1');
      this.audio.countdownBeep(false);
    } else if (t >= GO_TIME) {
      this._go();
    }

    holdCar(this.car);
    this.syncCarVisual(dt, ZERO_INPUT);
    this.camera.updateFollow(dt, this.car);
    this.effects.update(dt, null);
    if (this.ghostPlayer) {
      this.ghostPos = this.ghostPlayer.sampleAt(0);
      this._syncGhost();
    }
    this.hud.update({
      elapsed: 0,
      bestTime: this.prevBestTime,
      delta: null,
      car: this.car,
      ghostPos: this.ghostPos,
      camYaw: this.camera.yaw,
    });
    this._updateSun(this.car.x, this.car.z, false);
  }

  _updateRacing(dt) {
    this.elapsed += dt;
    const ctrl = this.input.getControls();
    this.physAcc += dt;
    let maxHit = 0;
    let steps = 0;
    while (this.physAcc >= FIXED_DT && steps < MAX_STEPS) {
      const hit = stepCar(this.car, ctrl, this.track, FIXED_DT);
      if (hit > maxHit) maxHit = hit;
      this.physAcc -= FIXED_DT;
      steps++;
    }
    if (steps === MAX_STEPS) this.physAcc = 0;
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    if (maxHit > 0.8 && this.wallCooldown <= 0) {
      this.wallCooldown = 0.2;
      this.camera.addShake(clamp(maxHit / 16, 0.18, 0.6));
      this.audio.wallThud(clamp(maxHit / 9, 0.25, 1));
    }

    this.runTopSpeed = Math.max(this.runTopSpeed, this.car.speed);
    this.syncCarVisual(dt, ctrl);
    this.camera.updateFollow(dt, this.car);
    this.effects.update(dt, this.car);

    if (this.ghostPlayer) {
      const gp = this.ghostPlayer.sampleAt(this.elapsed);
      this.ghostPos = gp;
      if (gp) {
        this.ghostRoadster.root.visible = true;
        this._syncGhost();
      } else {
        this.ghostRoadster.root.visible = false;
      }
    }

    this.recorder.update(this.elapsed, this.car);

    let delta = null;
    if (this.ghostPlayer) {
      delta = this.elapsed - this.ghostPlayer.timeAtProgress(this.car.progress);
    }

    this.hud.update({
      elapsed: this.elapsed,
      bestTime: this.prevBestTime,
      delta,
      car: this.car,
      ghostPos: this.ghostPos,
      camYaw: this.camera.yaw,
    });

    if (this.goFlashT > 0) {
      this.goFlashT -= dt;
      if (this.goFlashT <= 0) this.hud.showCountdown(null);
    }

    this._updateSun(this.car.x, this.car.z, false);

    if (this.car.progress >= this.track.length) {
      this.finishRun();
    }
  }

  _updateFinished(dt) {
    // Let the roadster roll to a gentle stop behind the results card.
    this.physAcc += dt;
    let steps = 0;
    while (this.physAcc >= FIXED_DT && steps < MAX_STEPS) {
      stepCar(this.car, ZERO_INPUT, this.track, FIXED_DT);
      this.physAcc -= FIXED_DT;
      steps++;
    }
    if (steps === MAX_STEPS) this.physAcc = 0;
    this.syncCarVisual(dt, ZERO_INPUT);
    this.camera.updateFollow(dt, this.car);
    this.effects.update(dt, this.car);
    this._updateSun(this.car.x, this.car.z, false);
  }

  // -------------------------------------------------------------------------
  // Visual sync
  // -------------------------------------------------------------------------

  syncCarVisual(dt, _ctrl) {
    const car = this.car;
    const root = this.roadster.root;
    root.position.set(car.x, ROAD_Y, car.z);
    root.rotation.y = car.heading;

    const v = this.vis;
    // Body roll: lean outward through corners + a touch of lateral slip.
    const rollTarget = clamp(car.yawRate * Math.abs(car.vLong) * 0.0052 + car.vLat * 0.0042, -0.1, 0.1);
    const accel = dt > 0.0005 ? (car.vLong - v.prevVLong) / dt : 0;
    v.prevVLong = car.vLong;
    // Dive under braking, squat under acceleration.
    const pitchTarget = clamp(-accel * 0.0026, -0.046, 0.058);
    const k = 1 - Math.exp(-9 * Math.max(dt, 0.0001));
    v.roll += (rollTarget - v.roll) * k;
    v.pitch += (pitchTarget - v.pitch) * k;
    this.roadster.chassis.rotation.z = v.roll;
    this.roadster.chassis.rotation.x = v.pitch;

    for (const pivot of this.roadster.steeringWheels) pivot.rotation.y = car.steerVisual;
    v.spin += (car.vLong / 0.37) * dt;
    for (const w of this.roadster.wheels) {
      w.wheel.rotation.x = v.spin;
    }
  }

  _syncGhost() {
    if (!this.ghostPos) return;
    const g = this.ghostRoadster.root;
    g.visible = true;
    g.position.set(this.ghostPos.x, ROAD_Y + 0.02, this.ghostPos.z);
    g.rotation.y = this.ghostPos.heading;
  }

  _updateSun(fx, fz, wide) {
    const sun = this.sun;
    if (!sun) return;
    sun.position.set(fx + 38, 64, fz + 26);
    sun.target.position.set(fx, 0, fz);
    sun.target.updateMatrixWorld();
    if (this._sunWide !== wide) {
      this._sunWide = wide;
      const r = wide ? 150 : 46;
      const cam = sun.shadow.camera;
      cam.left = -r;
      cam.right = r;
      cam.top = r;
      cam.bottom = -r;
      cam.near = 4;
      cam.far = 240;
      cam.updateProjectionMatrix();
    }
  }
}
