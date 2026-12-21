import { clamp, wrapAngle, Track } from './track.js';
import { CarPhysics, TIMESTEP, CAR } from './physics.js';
import { ROAD_Y, buildTrackMeshes } from './trackMesh.js';
import { createWorld, disposeObject } from './world.js';
import { TRACKS, TRACK_BY_ID, DEFAULT_TRACK_ID, getTrackDef } from './tracks/index.js';
import { ChaseCamera } from './camera.js';
import { Hud } from './hud.js';
import { loadSave, commitRun, LapRecorder, GhostPlayer } from './ghost.js';
import {
  loadPlayerName,
  savePlayerName,
  loadLeaderboard,
  addLeaderboardEntry,
  refreshGlobalLeaderboard,
  submitGlobalLeaderboardEntry,
  cacheLeaderboard,
  sanitizeName,
  MAX_NAME_LENGTH,
  DEFAULT_NAME,
} from './leaderboard.js';
import { formatTime, formatDeltaShort } from './hud.js';

const FIXED_DT = TIMESTEP;
const MAX_STEPS = 16;
const COUNTDOWN_2 = 0.85;
const COUNTDOWN_1 = 1.7;
const GO_TIME = 2.55;
const GO_FLASH = 0.85;
const TOUCH_KEY = 'coastal-hotlap-touch';
const TRACK_KEY = 'coastal-hotlap-track';
const ZERO_INPUT = Object.freeze({ steer: 0, throttle: 0, brake: 0 });

const $ = (id) => document.getElementById(id);
const SCREEN_IDS = ['screen-menu', 'screen-tracks', 'screen-settings', 'screen-pause', 'screen-results'];
const PRIMARY_BUTTONS = {
  menu: 'btn-play',
  tracks: 'btn-start',
  settings: 'btn-settings-back',
  pause: 'btn-resume',
  results: 'btn-again',
};

export class Game {
  constructor(ctx) {
    const rawCamera = ctx.camera;
    Object.assign(this, ctx);
    this.threeCamera = rawCamera;
    this.cameraCtrl = null;
    this.state = 'menu';
    this.activeScreen = 'menu';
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
    this._leaderboardReq = 0;
    this.playerName = loadPlayerName();
    this._sunWide = null;
    this.trackMesh = null;
    this.world = null;
    this.physics = null;
    this.hud = null;
    this.currentDef = null;

    // Restore the last chosen circuit if it still exists.
    let storedTrack = null;
    try { storedTrack = localStorage.getItem(TRACK_KEY); } catch { /* ignore */ }
    const initialTrack = storedTrack && TRACK_BY_ID[storedTrack] ? storedTrack : DEFAULT_TRACK_ID;
    this._loadTrack(initialTrack);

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
    // 'auto' follows device detection; 'on' / 'off' are explicit overrides.
    this.touchMode = storedTouch === '1' ? 'on' : storedTouch === '0' ? 'off' : 'auto';
    this.touchChoice = this.touchMode === 'auto' ? this.detectedTouch : this.touchMode === 'on';

    this._buildTrackPicker();
    this._bindUi();
    this._applyTouchUi();
    this._applySettingsUi();
    this._applyMuteUi();
    this._refreshMenu();
    this.syncCarVisual(0.016);
    this.ghostRoadster.root.visible = false;
    this.hud.hide();
    this.hud.showCountdown(null);
    this.showScreen('menu');
    this.camera.updateMenu(0);
    this._updateSun(this.track.bounds.centerX, this.track.bounds.centerZ, true);
    this.world.update(0, 0);
  }

  // -------------------------------------------------------------------------
  // Track loading
  // -------------------------------------------------------------------------

  _loadTrack(id) {
    const def = getTrackDef(id);
    if (this.trackMesh) {
      disposeObject(this.trackMesh);
      this.trackMesh = null;
    }
    if (this.world) {
      disposeObject(this.world.group);
      this.world = null;
    }
    const track = new Track(def);
    const world = createWorld(track, def, this.scene);
    const trackMesh = buildTrackMeshes(track, def.palette);
    this.scene.add(trackMesh);
    this.track = track;
    this.world = world;
    this.trackMesh = trackMesh;
    this.currentDef = def;
    this.trackId = def.id;
    this.physics = new CarPhysics(track);
    this.car = this.physics.car;
    this.physics.resetToStart();
    if (!this.cameraCtrl) {
      this.cameraCtrl = new ChaseCamera(this.threeCamera, track, def);
    } else {
      this.cameraCtrl.setTrack(track, def);
    }
    this.camera = this.cameraCtrl;
    if (!this.hud) {
      this.hud = new Hud(track, world.coast, def);
    } else {
      this.hud.setTrack(track, world.coast, def);
    }
    this.save = loadSave(def.id);
    this._applyTheme(def);
    if (this.effects) this.effects.setTrack(def);
  }

  _applyTheme(def) {
    const p = def.palette || {};
    if (this.hemi && p.hemi) {
      this.hemi.color.set(p.hemi.sky || '#dff1ff');
      this.hemi.groundColor.set(p.hemi.ground || '#93a076');
      if (Number.isFinite(p.hemi.intensity)) this.hemi.intensity = p.hemi.intensity;
    }
    if (this.sun && p.sun) {
      this.sun.color.set(p.sun.color || '#fff2da');
      if (Number.isFinite(p.sun.intensity)) this.sun.intensity = p.sun.intensity;
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && p.sky) meta.setAttribute('content', p.sky);
  }

  _cornerCount(track) {
    // Approximate number of corners: sustained curvature lobes (radius < 55 m).
    const n = track.count;
    const s = track.samples;
    let inCorner = false;
    let count = 0;
    for (let i = 0; i < n; i++) {
      const a = s[(i - 3 + n) % n];
      const b = s[(i + 3) % n];
      const dHeading = Math.abs(wrapAngle(b.heading - a.heading));
      const kappa = dHeading / (6 * track.ds);
      const sharp = kappa > 1 / 55;
      if (sharp && !inCorner) count++;
      inCorner = sharp;
    }
    return Math.max(1, count);
  }

  selectTrack(id) {
    if (this.state !== 'menu') return;
    if (!TRACK_BY_ID[id] || id === this.trackId) return;
    this._loadTrack(id);
    try { localStorage.setItem(TRACK_KEY, id); } catch { /* ignore */ }
    this.effects.reset();
    this.ghostRoadster.root.visible = false;
    this.ghostPos = null;
    this.ghostPlayer = null;
    this.syncCarVisual(0.016);
    this.camera.updateMenu(0);
    this.world.update(0, this.worldTime);
    this._updateSun(this.track.bounds.centerX, this.track.bounds.centerZ, true);
    this._refreshMenu();
  }

  // -------------------------------------------------------------------------
  // UI wiring
  // -------------------------------------------------------------------------

  _buildTrackPicker() {
    const grid = $('track-grid');
    if (!grid) return;
    grid.innerHTML = '';
    this._trackTiles = new Map();
    for (const def of TRACKS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'track-tile';
      btn.dataset.trackId = def.id;
      btn.setAttribute('aria-pressed', 'false');

      const swatch = document.createElement('span');
      swatch.className = 'track-swatch';
      swatch.setAttribute('aria-hidden', 'true');
      const sky = def.palette?.sky || '#a9dcf1';
      const road = def.palette?.track?.asphalt || '#596172';
      const runoff = def.palette?.track?.runoffA || '#ecd6a2';
      const accent = def.palette?.track?.postA || '#e9604c';
      swatch.style.background = `linear-gradient(135deg, ${sky} 0 40%, ${runoff} 40% 58%, ${road} 58% 74%, ${accent} 74% 100%)`;

      const labels = document.createElement('span');
      labels.className = 'track-tile-labels';
      const nameEl = document.createElement('span');
      nameEl.className = 'track-tile-name';
      nameEl.textContent = def.shortLabel || def.name;
      labels.append(nameEl);

      const bestEl = document.createElement('span');
      bestEl.className = 'track-tile-best';
      bestEl.dataset.bestFor = def.id;

      btn.append(swatch, labels, bestEl);
      btn.addEventListener('click', () => {
        this.audio.init();
        this.audio.uiClick();
        this.selectTrack(def.id);
      });
      grid.appendChild(btn);
      this._trackTiles.set(def.id, { btn, best: bestEl });
    }
  }

  _bindUi() {
    // Initialize audio on the very first user gesture (browser autoplay rules).
    window.addEventListener('pointerdown', () => this.audio.init(), { once: true, capture: true });

    // Wizard home: Play / Settings.
    $('btn-play').addEventListener('click', () => {
      this.audio.init();
      this.audio.uiClick();
      this.showScreen('tracks');
      this._refreshMenu();
    });
    $('btn-settings').addEventListener('click', () => {
      this.audio.init();
      this.audio.uiClick();
      this._applySettingsUi();
      this.showScreen('settings');
    });
    $('btn-tracks-back').addEventListener('click', () => {
      this.audio.uiClick();
      this.showScreen('menu');
    });
    $('btn-settings-back').addEventListener('click', () => {
      this.audio.uiClick();
      this.showScreen('menu');
    });

    $('btn-start').addEventListener('click', () => {
      this.audio.init();
      this.startRun();
    });

    // Driver name for the leaderboards.
    const nameInput = $('player-name');
    if (nameInput) {
      nameInput.value = this.playerName || '';
      nameInput.addEventListener('input', (e) => {
        this.playerName = e.target.value.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, MAX_NAME_LENGTH);
        savePlayerName(this.playerName);
      });
      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.playerName = nameInput.value;
          savePlayerName(this.playerName);
          nameInput.blur();
          if (this.state === 'menu') this.startRun();
        }
      });
    }

    // Volume sliders in Settings.
    for (const [id, key] of [['sfx-volume', 'sfx'], ['music-volume', 'music']]) {
      const slider = $(id);
      if (!slider) continue;
      slider.addEventListener('input', (e) => {
        const v = Number(e.target.value) / 100;
        if (key === 'sfx') this.audio.setSfxVolume(v);
        else this.audio.setMusicVolume(v);
        this._applySettingsUi();
      });
    }

    // Touch controls mode in Settings (auto / on / off).
    document.querySelectorAll('[data-touch-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.init();
        this.audio.uiClick();
        this.setTouchMode(btn.dataset.touchMode, true);
      });
    });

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
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (this.state === 'racing' || this.state === 'countdown') {
          e.preventDefault();
          this.pause();
        } else if (this.state === 'paused') {
          e.preventDefault();
          this.resume();
        } else if (this.state === 'menu' && (this.activeScreen === 'tracks' || this.activeScreen === 'settings')) {
          e.preventDefault();
          this.showScreen('menu');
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
        if (this.state === 'menu' && this.activeScreen === 'menu') {
          e.preventDefault();
          this.showScreen('tracks');
          this._refreshMenu();
        } else if (this.state === 'menu' && this.activeScreen === 'tracks') {
          e.preventDefault();
          this.startRun();
        } else if (this.state === 'finished') {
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
    this.touchChoice = this.touchMode === 'auto' ? this.detectedTouch : this.touchMode === 'on';
    document.body.classList.toggle('touch-on', this.touchChoice);
  }

  _applySettingsUi() {
    const sfxPct = Math.round(clamp(Number(this.audio?.sfxVolume ?? 0.8), 0, 1) * 100);
    const musicPct = Math.round(clamp(Number(this.audio?.musicVolume ?? 0.8), 0, 1) * 100);
    const sfx = $('sfx-volume');
    const music = $('music-volume');
    if (sfx) sfx.value = String(sfxPct);
    if (music) music.value = String(musicPct);
    const sfxOut = $('sfx-volume-value');
    if (sfxOut) sfxOut.textContent = `${sfxPct}%`;
    const musicOut = $('music-volume-value');
    if (musicOut) musicOut.textContent = `${musicPct}%`;
    document.querySelectorAll('[data-touch-mode]').forEach((btn) => {
      const selected = btn.dataset.touchMode === this.touchMode;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
  }

  setTouchMode(mode, persist = true) {
    this.touchMode = mode === 'on' || mode === 'off' ? mode : 'auto';
    if (persist) {
      try {
        localStorage.setItem(TOUCH_KEY, this.touchMode === 'auto' ? 'auto' : this.touchMode === 'on' ? '1' : '0');
      } catch { /* ignore */ }
    }
    this._applyTouchUi();
    this._applySettingsUi();
  }

  setTouchChoice(enabled, persist = true) {
    this.setTouchMode(enabled ? 'on' : 'off', persist);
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

  _renderLeaderboard(listEl, entries, { highlightId = null, emptyText = '' } = {}) {
    if (!listEl) return;
    listEl.innerHTML = '';
    if (!entries || entries.length === 0) {
      const li = document.createElement('li');
      li.className = 'leaderboard-empty';
      li.textContent = emptyText || 'No times yet.';
      listEl.appendChild(li);
      return;
    }
    entries.forEach((entry, i) => {
      const li = document.createElement('li');
      li.className = 'leaderboard-row';
      if (highlightId && entry.id === highlightId) li.classList.add('is-you');
      const rank = document.createElement('span');
      rank.className = 'lb-rank';
      rank.textContent = String(i + 1);
      const name = document.createElement('span');
      name.className = 'lb-name';
      name.textContent = entry.name;
      const time = document.createElement('span');
      time.className = 'lb-time';
      time.textContent = formatTime(entry.time);
      li.append(rank, name, time);
      listEl.appendChild(li);
    });
  }

  _refreshMenu() {
    const def = this.currentDef;
    if (!def) return;

    // Track picker tiles: selection + per-track best.
    if (this._trackTiles) {
      for (const [id, tile] of this._trackTiles) {
        const selected = id === this.trackId;
        tile.btn.classList.toggle('is-selected', selected);
        tile.btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
        const tileSave = id === this.trackId ? this.save : loadSave(id);
        tile.best.textContent = tileSave.best ? formatTime(tileSave.best.time) : '';
        tile.best.classList.toggle('has-time', !!tileSave.best);
      }
    }

    const nameEl = $('track-name');
    if (nameEl) nameEl.textContent = def.name;
    const blurbEl = $('track-blurb');
    if (blurbEl) blurbEl.textContent = def.blurb || '';
    const statsEl = $('track-stats');
    if (statsEl) {
      statsEl.innerHTML = '';
      const lenItem = document.createElement('div');
      lenItem.className = 'track-stat';
      const lenVal = document.createElement('b');
      lenVal.textContent = `${Math.round(this.track.length)} m`;
      const lenLab = document.createElement('span');
      lenLab.textContent = 'lap';
      lenItem.append(lenVal, lenLab);
      const cornerItem = document.createElement('div');
      cornerItem.className = 'track-stat';
      const cVal = document.createElement('b');
      cVal.textContent = String(this._cornerCount(this.track));
      const cLab = document.createElement('span');
      cLab.textContent = 'corners';
      cornerItem.append(cVal, cLab);
      statsEl.append(lenItem, cornerItem);
    }

    const best = this.save.best;
    const strip = $('menu-best');
    if (strip) {
      if (best) {
        strip.innerHTML = `<span class="best-label">Best lap</span><strong>${formatTime(best.time)}</strong>`;
        strip.classList.remove('is-empty');
      } else {
        strip.innerHTML = `<span class="best-label">Best lap</span><strong>—</strong>`;
        strip.classList.add('is-empty');
      }
    }

    const lbTitle = $('leaderboard-track-name');
    if (lbTitle) lbTitle.textContent = def.name;
    this._renderLeaderboard($('menu-leaderboard'), loadLeaderboard(def.id), {
      emptyText: 'No times yet — be the first on the board!',
    });
    this._refreshGlobalLeaderboard(def.id);

    const input = $('player-name');
    if (input && document.activeElement !== input) input.value = this.playerName || '';
  }

  _refreshGlobalLeaderboard(trackId) {
    const req = ++this._leaderboardReq;
    refreshGlobalLeaderboard(trackId)
      .then((entries) => {
        if (req !== this._leaderboardReq || this.trackId !== trackId) return;
        if (this.state !== 'menu') return;
        this._renderLeaderboard($('menu-leaderboard'), entries, {
          emptyText: 'No times yet — be the first on the board!',
        });
      })
      .catch(() => {
        // Offline or no API (e.g. Vite dev): keep showing the cached local board.
      });
  }

  _submitGlobalEntry(trackId, results, payload) {
    submitGlobalLeaderboardEntry(trackId, payload)
      .then((remote) => {
        if (results !== this.results) return;
        cacheLeaderboard(trackId, remote.entries);
        results.leaderboardEntries = remote.entries;
        results.rank = remote.rank;
        if (remote.entry) results.entryId = remote.entry.id;
        if (this.state === 'finished') {
          this._populateResults();
        } else if (this.state === 'menu' && this.trackId === trackId) {
          // A menu refresh may have raced this upload; show the fresh board.
          this._leaderboardReq++;
          this._renderLeaderboard($('menu-leaderboard'), remote.entries, {
            emptyText: 'No times yet — be the first on the board!',
          });
        }
      })
      .catch(() => {
        // Offline: the locally added fallback entry remains on screen.
      });
  }

  _escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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

    const rankNote = $('results-rank-note');
    if (rankNote) {
      if (r.rank) {
        rankNote.textContent = `${r.playerName} — #${r.rank} on ${this.currentDef.name}!`;
        rankNote.classList.add('is-ranked');
      } else {
        rankNote.textContent = `${r.playerName} — outside the top 10 this run`;
        rankNote.classList.remove('is-ranked');
      }
    }
    const resultsTrack = $('results-track-name');
    if (resultsTrack) resultsTrack.textContent = this.currentDef.name;
    this._renderLeaderboard($('results-leaderboard'), r.leaderboardEntries || [], {
      highlightId: r.entryId,
      emptyText: 'No leaderboard times yet.',
    });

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
    for (const id of SCREEN_IDS) {
      $(id).classList.toggle('is-hidden', id !== `screen-${name}`);
    }
    this.activeScreen = name || null;
    document.body.classList.toggle('has-overlay', !!name);
    this._pendingFocus = name && PRIMARY_BUTTONS[name] ? name : null;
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
    const expected = key === 'pause' ? 'paused' : key === 'results' ? 'finished' : 'menu';
    this._pendingFocus = null;
    if (this.state !== expected || this.activeScreen !== key) return;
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
    this.physics.resetToStart();
    this.ghostRoadster.root.visible = false;
    this.effects.reset();
    this.camera.trauma = 0;
    this.camera.startIntro(this.car);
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
    this.syncCarVisual(0.016);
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
    this.save = loadSave(this.trackId);
    this._refreshMenu();
    this.physics.resetToStart();
    this.effects.reset();
    this.syncCarVisual(0.016);
    this.camera.updateMenu(0);
    this.world.update(0, this.worldTime);
    this._updateSun(this.track.bounds.centerX, this.track.bounds.centerZ, true);
    this.showScreen('menu');
    this.audio.uiClick();
  }

  resetToTrack() {
    if (this.state !== 'racing') return;
    this.physics.resetToTrack();
    this.physAcc = 0;
    this.effects.reset();
    this.syncCarVisual(0.016);
    this.camera.snap(this.car);
    this.audio.uiClick();
  }

  finishRun() {
    const time = this.elapsed;
    const samples = this.recorder.finish(time, this.car);
    const trackId = this.trackId;
    const result = commitRun(this.save, { time, samples }, trackId);
    this.save = result.save;
    const playerName = sanitizeName(this.playerName || DEFAULT_NAME);
    const lb = addLeaderboardEntry(trackId, { name: playerName, time });
    this.results = {
      time,
      isNewBest: result.isNewBest,
      delta: result.delta,
      prevBestTime: result.prevBestTime,
      bestTime: this.save.best.time,
      topSpeed: this.runTopSpeed,
      playerName,
      rank: lb.rank,
      entryId: lb.entry ? lb.entry.id : null,
      leaderboardEntries: lb.entries,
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
    this._submitGlobalEntry(trackId, this.results, { name: playerName, time });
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

    this.syncCarVisual(dt);
    this.camera.updateIntro(dt, this.car);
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
      const hit = this.physics.step(FIXED_DT, ctrl);
      if (hit > maxHit) maxHit = hit;
      this.physAcc -= FIXED_DT;
      steps++;
    }
    if (steps === MAX_STEPS) this.physAcc = 0;
    this.car.wallHit = maxHit;
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    if (maxHit > 0.8 && this.wallCooldown <= 0) {
      this.wallCooldown = 0.2;
      this.camera.addShake(clamp(maxHit / 16, 0.18, 0.6));
      this.audio.wallThud(clamp(maxHit / 9, 0.25, 1));
    }

    this.runTopSpeed = Math.max(this.runTopSpeed, this.car.speed);
    this.syncCarVisual(dt);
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
    // Let the drift coupe roll to a gentle stop behind the results card.
    this.physAcc += dt;
    let steps = 0;
    while (this.physAcc >= FIXED_DT && steps < MAX_STEPS) {
      this.physics.step(FIXED_DT, ZERO_INPUT);
      this.physAcc -= FIXED_DT;
      steps++;
    }
    if (steps === MAX_STEPS) this.physAcc = 0;
    this.syncCarVisual(dt);
    this.camera.updateFollow(dt, this.car);
    this.effects.update(dt, this.car);
    this._updateSun(this.car.x, this.car.z, false);
  }

  // -------------------------------------------------------------------------
  // Visual sync
  // -------------------------------------------------------------------------

  syncCarVisual(_dt) {
    const car = this.car;
    const root = this.roadster.root;
    // Yaw + position come from the Drifting Sim 6-derived physics state; body
    // lean/dive and wheel travel are cosmetic suspension read-outs, so the
    // wheels stay planted while the coupe rolls and pitches over them.
    const vr = this.physics.getVisualRoot();
    root.position.set(vr.x, vr.y + ROAD_Y, vr.z);
    root.quaternion.set(car.qx, car.qy, car.qz, car.qw);
    if (this.roadster.body) {
      this.roadster.body.rotation.x = car.bodyPitch || 0;
      this.roadster.body.rotation.z = car.bodyRoll || 0;
    }
    for (let i = 0; i < this.roadster.wheels.length; i++) {
      const w = this.roadster.wheels[i];
      w.pivot.position.y = car.avgSusp + CAR.wheelRadius - car.susp[i];
      w.pivot.rotation.y = w.steer ? car.wheelSteer[i] : 0;
      w.wheel.rotation.x = car.wheelSpin[i];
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
      const r = wide ? 230 : 46;
      const cam = sun.shadow.camera;
      cam.left = -r;
      cam.right = r;
      cam.top = r;
      cam.bottom = -r;
      cam.near = 4;
      cam.far = 260;
      cam.updateProjectionMatrix();
    }
  }
}
