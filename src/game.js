import * as THREE from 'three';
import { clamp, wrapAngle, Track } from './track.js';
import { CarPhysics, TIMESTEP, CAR } from './physics.js';
import { ROAD_Y, buildTrackMeshes } from './trackMesh.js';
import { createWorld, disposeObject } from './world.js';
import { TRACKS, TRACK_BY_ID, DEFAULT_TRACK_ID, TRACK_TABS, getTrackDef, getTrackCollection } from './tracks/index.js';
import { ChaseCamera } from './camera.js';
import { Hud, Minimap } from './hud.js';
import { loadSave, commitRun, LapRecorder, GhostPlayer, compressGhostSamples } from './ghost.js';
import {
  loadPlayerName,
  savePlayerName,
  loadLeaderboard,
  addLeaderboardEntry,
  refreshGlobalLeaderboard,
  submitGlobalLeaderboardEntry,
  fetchEntryGhost,
  cacheEntryGhost,
  cacheLeaderboard,
  sanitizeName,
  MAX_NAME_LENGTH,
  DEFAULT_NAME,
} from './leaderboard.js';
import {
  CAR_CATALOG,
  CAR_BY_ID,
  DESIGNS,
  BODY_SWATCHES,
  ACCENT_SWATCHES,
  loadGarage,
  saveGarage,
  carCardSvg,
  placementForTime,
} from './garage.js';
import { formatTime, formatDeltaShort } from './hud.js';
import { createGarageScene } from './garageScene.js';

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
const SCREEN_IDS = ['screen-menu', 'screen-tracks', 'screen-garage', 'screen-options', 'screen-settings', 'screen-pause', 'screen-results', 'screen-ghost'];
const PRIMARY_BUTTONS = {
  menu: 'btn-play',
  tracks: 'btn-start',
  garage: 'btn-garage-tracks',
  options: 'btn-options-settings',
  settings: 'btn-settings-back',
  pause: 'btn-resume',
  results: 'btn-again',
  ghost: 'btn-ghost-race',
};
const DOUBLE_R_MS = 500;
const FULLSCREEN_TOGGLE_SELECTOR = '[data-fullscreen-toggle]';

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
    this._resultsBoardReq = 0;
    this._lastRPress = 0;
    this._toastTimer = null;
    this.raceGhost = null;
    this.spectate = null;
    this._ghostReturn = null;
    this.playerName = loadPlayerName();
    this._sunWide = null;
    this._introFog = null;
    this.trackMesh = null;
    this.world = null;
    this.physics = null;
    this.hud = null;
    this.currentDef = null;

    // Garage: saved car selection + paint/livery looks, then build the player
    // car and matching translucent ghost from that selection.
    this.garage = loadGarage();
    this.roadster = null;
    this.ghostRoadster = null;
    this._buildCars();
    this.garageScene = createGarageScene();
    this.garageScene.visible = false;
    this.scene.add(this.garageScene);
    this._garageSavedEnv = null;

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
    this._buildGarageUi();
    this._bindUi();
    this._applyTouchUi();
    this._applySettingsUi();
    this._applyMuteUi();
    this._applyFullscreenUi();
    this._renderGarageUi();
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
    this._restoreIntroFog();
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
    const minimapCanvas = $('track-minimap');
    this.menuMinimap = minimapCanvas ? new Minimap(minimapCanvas, track, world.coast, def.palette || null) : null;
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
    if (this.audio) this.audio.setTrack(def.id);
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
    this.raceGhost = null;
    this._setGhostTint(false);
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
    if (this._trackTabs) this._setTrackTab(getTrackCollection(this.currentDef), false);
    this._refreshMenu();
  }

  // -------------------------------------------------------------------------
  // Garage (car selection, paint, livery and driver name)
  // -------------------------------------------------------------------------

  _buildCars() {
    if (this.roadster) this.roadster.dispose();
    if (this.ghostRoadster) this.ghostRoadster.dispose();
    const id = this.garage.selected;
    const look = { ...this.garage.looks[id] };
    this.roadster = this.buildCar(id, { look });
    this.scene.add(this.roadster.root);
    this.ghostRoadster = this.buildCar(id, { ghost: true, look });
    this.ghostRoadster.root.visible = false;
    this.scene.add(this.ghostRoadster.root);
    this._setGhostTint(!!(this.raceGhost || this.spectate));
  }

  /** Personal-best ghosts are cyan; other racers' ghosts are gold. */
  _setGhostTint(isOpponent) {
    const mat = this.ghostRoadster?.ghostMaterial;
    if (mat) mat.color.set(isOpponent ? '#ffd36b' : '#a9e6ff');
  }

  _garageLook() {
    return this.garage.looks[this.garage.selected];
  }

  selectGarageCar(carId) {
    if (!CAR_BY_ID[carId] || carId === this.garage.selected) return;
    this.garage.selected = carId;
    this.garage = saveGarage(this.garage);
    this._buildCars();
    this.syncCarVisual(0.016);
    this.ghostRoadster.root.visible = false;
    this._renderGarageUi();
    this.audio.uiClick();
  }

  updateGarageLook(patch) {
    const id = this.garage.selected;
    const merged = { ...this.garage.looks[id], ...patch };
    this.garage.looks[id] = merged;
    this.garage = saveGarage(this.garage);
    this.roadster.applyLook(this.garage.looks[id]);
    this._renderGarageUi();
  }

  _buildGarageUi() {
    const carGrid = $('car-grid');
    this._carTiles = new Map();
    if (carGrid) {
      carGrid.innerHTML = '';
      for (const car of CAR_CATALOG) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'car-card';
        btn.dataset.carId = car.id;
        btn.setAttribute('aria-pressed', 'false');
        const art = document.createElement('span');
        art.className = 'car-card-art-wrap';
        art.innerHTML = carCardSvg(car.id, this.garage.looks[car.id]);
        const labels = document.createElement('span');
        labels.className = 'car-card-labels';
        const nm = document.createElement('span');
        nm.className = 'car-card-name';
        nm.textContent = car.name;
        const tag = document.createElement('span');
        tag.className = 'car-card-tag';
        tag.textContent = car.tagline;
        labels.append(nm, tag);
        btn.append(art, labels);
        btn.addEventListener('click', () => {
          this.audio.init();
          this.selectGarageCar(car.id);
        });
        carGrid.appendChild(btn);
        this._carTiles.set(car.id, { btn, art });
      }
    }

    const makeSwatches = (containerId, colors, key) => {
      const container = $(containerId);
      const map = new Map();
      if (!container) return map;
      container.innerHTML = '';
      for (const color of colors) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'swatch';
        btn.dataset.color = color;
        btn.style.setProperty('--swatch', color);
        btn.setAttribute('aria-label', `${key === 'color' ? 'Paint' : 'Accent'} ${color}`);
        btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', () => {
          this.audio.uiClick();
          this.updateGarageLook({ [key]: color });
        });
        container.appendChild(btn);
        map.set(color, btn);
      }
      return map;
    };
    this._bodySwatches = makeSwatches('body-swatches', BODY_SWATCHES, 'color');
    this._accentSwatches = makeSwatches('accent-swatches', ACCENT_SWATCHES, 'accent');

    const designs = $('garage-designs');
    this._designButtons = new Map();
    if (designs) {
      designs.innerHTML = '';
      for (const d of DESIGNS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'design-btn';
        btn.dataset.design = d.id;
        btn.setAttribute('aria-pressed', 'false');
        btn.textContent = d.name;
        btn.addEventListener('click', () => {
          this.audio.uiClick();
          this.updateGarageLook({ design: d.id });
        });
        designs.appendChild(btn);
        this._designButtons.set(d.id, btn);
      }
    }
  }

  _renderGarageUi() {
    const id = this.garage.selected;
    const car = CAR_BY_ID[id];
    const look = this.garage.looks[id];
    if (!car || !look) return;
    if (this._carTiles) {
      for (const [carId, tile] of this._carTiles) {
        const selected = carId === id;
        tile.btn.classList.toggle('is-selected', selected);
        tile.btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
        tile.art.innerHTML = carCardSvg(carId, this.garage.looks[carId]);
      }
    }
    const nameEl = $('garage-preview-name');
    if (nameEl) nameEl.textContent = car.name;
    const tagEl = $('garage-preview-tagline');
    if (tagEl) tagEl.textContent = car.tagline;
    const colorVal = $('garage-color-value');
    if (colorVal) colorVal.textContent = look.color.toUpperCase();
    const accentVal = $('garage-accent-value');
    if (accentVal) accentVal.textContent = look.accent.toUpperCase();
    const colorInput = $('garage-color');
    if (colorInput && colorInput.value !== look.color) colorInput.value = look.color;
    const accentInput = $('garage-accent');
    if (accentInput && accentInput.value !== look.accent) accentInput.value = look.accent;
    if (this._bodySwatches) {
      for (const [color, btn] of this._bodySwatches) {
        const sel = color === look.color;
        btn.classList.toggle('is-selected', sel);
        btn.setAttribute('aria-pressed', sel ? 'true' : 'false');
      }
    }
    if (this._accentSwatches) {
      for (const [color, btn] of this._accentSwatches) {
        const sel = color === look.accent;
        btn.classList.toggle('is-selected', sel);
        btn.setAttribute('aria-pressed', sel ? 'true' : 'false');
      }
    }
    if (this._designButtons) {
      for (const [designId, btn] of this._designButtons) {
        const sel = designId === look.design;
        btn.classList.toggle('is-selected', sel);
        btn.setAttribute('aria-pressed', sel ? 'true' : 'false');
      }
    }
    const note = $('garage-design-note');
    if (note) {
      const d = DESIGNS.find((x) => x.id === look.design) || DESIGNS[0];
      note.textContent = `${d.name} — ${d.note}`;
    }
    for (const inputId of ['garage-name', 'player-name', 'results-name-input']) {
      const el = $(inputId);
      if (el && document.activeElement !== el) el.value = this.playerName || '';
    }
  }

  /** Update the remembered driver name and keep all name fields in sync. */
  _setPlayerName(raw, { source = null, persist = true } = {}) {
    const cleaned = String(raw ?? '').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, MAX_NAME_LENGTH);
    this.playerName = cleaned;
    if (persist) savePlayerName(cleaned);
    for (const id of ['garage-name', 'player-name', 'results-name-input']) {
      const el = $(id);
      if (el && el !== source && document.activeElement !== el) el.value = cleaned;
    }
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
      btn.dataset.collection = getTrackCollection(def);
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

    // Map-pack tabs: Original Maps / Drop 1.
    this._trackTabs = new Map();
    const tabEls = document.querySelectorAll('[data-track-tab]');
    if (tabEls.length) {
      tabEls.forEach((tabBtn) => {
        this._trackTabs.set(tabBtn.dataset.trackTab, tabBtn);
        tabBtn.addEventListener('click', () => {
          this.audio.init();
          this.audio.uiClick();
          this._setTrackTab(tabBtn.dataset.trackTab);
        });
      });
    } else {
      for (const tab of TRACK_TABS) this._trackTabs.set(tab.id, null);
    }
    this._setTrackTab(getTrackCollection(this.currentDef), false);
  }

  _setTrackTab(tab, persist = true) {
    if (!this._trackTabs || !this._trackTabs.has(tab)) tab = 'original';
    this.trackTab = tab;
    for (const [id, tabBtn] of this._trackTabs) {
      if (!tabBtn) continue;
      const selected = id === tab;
      tabBtn.classList.toggle('is-selected', selected);
      tabBtn.setAttribute('aria-selected', selected ? 'true' : 'false');
      tabBtn.tabIndex = selected ? 0 : -1;
    }
    if (this._trackTiles) {
      for (const [id, tile] of this._trackTiles) {
        const show = getTrackCollection(TRACK_BY_ID[id]) === tab;
        tile.btn.classList.toggle('is-hidden', !show);
      }
    }
    const grid = $('track-grid');
    if (grid) {
      grid.dataset.collection = tab;
      if (persist) {
        // keep the list scrolled to the top when switching packs
        const panel = grid.closest('.tracks-panel');
        if (panel) panel.scrollTop = 0;
      }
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
    $('btn-garage').addEventListener('click', () => {
      this.audio.init();
      this.audio.uiClick();
      this._renderGarageUi();
      this.showScreen('garage');
    });
    $('btn-options').addEventListener('click', () => {
      this.audio.init();
      this.audio.uiClick();
      this.showScreen('options');
    });
    $('btn-options-back').addEventListener('click', () => {
      this.audio.uiClick();
      this.showScreen('menu');
    });
    $('btn-options-settings').addEventListener('click', () => {
      this.audio.init();
      this.audio.uiClick();
      this._applySettingsUi();
      this.showScreen('settings');
    });
    $('btn-tracks-back').addEventListener('click', () => {
      this.audio.uiClick();
      this.showScreen('menu');
    });
    $('btn-garage-back').addEventListener('click', () => {
      this.audio.uiClick();
      this.showScreen('menu');
    });
    $('btn-garage-done').addEventListener('click', () => {
      this.audio.uiClick();
      this._refreshMenu();
      this.showScreen('menu');
    });
    $('btn-garage-tracks').addEventListener('click', () => {
      this.audio.uiClick();
      this._refreshMenu();
      this.showScreen('tracks');
    });
    $('btn-settings-back').addEventListener('click', () => {
      this.audio.uiClick();
      this.showScreen('options');
    });

    $('btn-start').addEventListener('click', () => {
      this.audio.init();
      this.raceGhost = null;
      this.startRun();
    });

    // Ghost replay viewer controls.
    $('btn-ghost-race').addEventListener('click', () => this._raceGhostEntry());
    $('btn-ghost-replay').addEventListener('click', () => this._replayGhostView());
    $('btn-ghost-back').addEventListener('click', () => this._exitGhostView());

    // Driver name (synced between garage, track chooser and race results).
    const nameInput = $('player-name');
    if (nameInput) {
      nameInput.value = this.playerName || '';
      nameInput.addEventListener('input', (e) => this._setPlayerName(e.target.value, { source: nameInput }));
      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this._setPlayerName(nameInput.value, { source: nameInput });
          nameInput.blur();
          if (this.state === 'menu') {
            this.raceGhost = null;
            this.startRun();
          }
        }
      });
    }
    const garageName = $('garage-name');
    if (garageName) {
      garageName.value = this.playerName || '';
      garageName.addEventListener('input', (e) => this._setPlayerName(e.target.value, { source: garageName }));
      garageName.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this._setPlayerName(garageName.value, { source: garageName });
          garageName.blur();
        }
      });
    }
    const garageColor = $('garage-color');
    if (garageColor) {
      garageColor.addEventListener('input', (e) => this.updateGarageLook({ color: e.target.value }));
    }
    const garageAccent = $('garage-accent');
    if (garageAccent) {
      garageAccent.addEventListener('input', (e) => this.updateGarageLook({ accent: e.target.value }));
    }
    // Drag anywhere in the showroom area to orbit the car freely.
    const showcase = document.querySelector('.garage-showcase');
    if (showcase) {
      let drag = null;
      showcase.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
        try { showcase.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        showcase.classList.add('is-dragging');
        e.preventDefault();
      });
      showcase.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        drag.x = e.clientX;
        drag.y = e.clientY;
        this.cameraCtrl?.orbitGarage(dx, dy);
      });
      const endDrag = (e) => {
        if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
        drag = null;
        showcase.classList.remove('is-dragging');
        try { showcase.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      };
      showcase.addEventListener('pointerup', endDrag);
      showcase.addEventListener('pointercancel', endDrag);
    }
    const resultsName = $('results-name-input');
    if (resultsName) {
      resultsName.addEventListener('input', (e) => this._setPlayerName(e.target.value, { source: resultsName }));
      resultsName.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          resultsName.blur();
          this._addResultToLeaderboard();
        }
      });
    }
    $('btn-add-leaderboard').addEventListener('click', () => this._addResultToLeaderboard());
    $('btn-skip-leaderboard').addEventListener('click', () => this._skipLeaderboard());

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

    // Mobile fullscreen toggle (browser UI hidden during play).
    document.querySelectorAll(FULLSCREEN_TOGGLE_SELECTOR).forEach((btn) => {
      btn.addEventListener('click', () => this.toggleFullscreen());
    });
    document.addEventListener('fullscreenchange', () => this._applyFullscreenUi());
    document.addEventListener('webkitfullscreenchange', () => this._applyFullscreenUi());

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
        if (this.state === 'spectating') {
          if (e.code === 'Escape') {
            e.preventDefault();
            this._exitGhostView();
          }
        } else if (this.state === 'racing' || this.state === 'countdown') {
          e.preventDefault();
          this.pause();
        } else if (this.state === 'paused') {
          e.preventDefault();
          this.resume();
        } else if (this.state === 'menu' && this.activeScreen === 'settings') {
          e.preventDefault();
          this.showScreen('options');
        } else if (this.state === 'menu' && (this.activeScreen === 'tracks' || this.activeScreen === 'options' || this.activeScreen === 'garage')) {
          e.preventDefault();
          this.showScreen('menu');
        }
        return;
      }
      if (e.code === 'KeyR') {
        // Single R does nothing; double-tap R quickly completely restarts the run.
        const now = performance.now();
        if (this._lastRPress && now - this._lastRPress <= DOUBLE_R_MS) {
          this._lastRPress = 0;
          if (this.state === 'racing' || this.state === 'countdown' || this.state === 'paused') {
            e.preventDefault();
            this.restartRun();
          }
        } else {
          this._lastRPress = now;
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
          this.raceGhost = null;
          this.startRun();
        } else if (this.state === 'menu' && this.activeScreen === 'garage') {
          e.preventDefault();
          this._refreshMenu();
          this.showScreen('tracks');
        } else if (this.state === 'menu' && this.activeScreen === 'options') {
          e.preventDefault();
          this._applySettingsUi();
          this.showScreen('settings');
        } else if (this.state === 'menu' && this.activeScreen === 'settings') {
          e.preventDefault();
          this.showScreen('options');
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

  _fullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  _isStandalone() {
    try {
      return (
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) ||
        window.navigator.standalone === true
      );
    } catch {
      return false;
    }
  }

  _fullscreenSupported() {
    const el = document.documentElement;
    return !!(
      document.fullscreenEnabled ||
      document.webkitFullscreenEnabled ||
      el.requestFullscreen ||
      el.webkitRequestFullscreen
    );
  }

  _applyFullscreenUi() {
    const active = !!this._fullscreenElement();
    const standalone = this._isStandalone();
    document.body.classList.toggle('is-fullscreen', active);
    document.body.classList.toggle('is-standalone', standalone);
    document.querySelectorAll(FULLSCREEN_TOGGLE_SELECTOR).forEach((btn) => {
      btn.setAttribute('aria-label', active ? 'Exit full screen' : 'Enter full screen');
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.title = active ? 'Exit full screen' : 'Full screen';
    });
  }

  async _enterFullscreen() {
    const el = document.documentElement;
    try {
      if (el.requestFullscreen) {
        try {
          await el.requestFullscreen({ navigationUI: 'hide' });
        } catch {
          await el.requestFullscreen();
        }
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } catch {
      // Blocked by browser policy or an embedded frame; point phone users to
      // the Home Screen fallback instead of failing silently.
      this._toast('Full screen unavailable — add to Home Screen for full screen.');
    }
    this._applyFullscreenUi();
  }

  _exitFullscreen() {
    try {
      if (document.exitFullscreen) {
        const p = document.exitFullscreen();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } catch {
      /* ignore */
    }
    this._applyFullscreenUi();
  }

  toggleFullscreen() {
    this.audio.init();
    this.audio.uiClick();
    if (this._isStandalone()) return;
    if (!this._fullscreenSupported()) {
      this._toast('On iPhone, tap Share → Add to Home Screen for full screen.');
      return;
    }
    if (this._fullscreenElement()) this._exitFullscreen();
    else this._enterFullscreen();
  }

  _renderLeaderboard(listEl, entries, { highlightId = null, emptyText = '', source = 'menu' } = {}) {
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
      li.className = 'leaderboard-row is-clickable';
      if (highlightId && entry.id === highlightId) li.classList.add('is-you');
      li.tabIndex = 0;
      li.setAttribute('role', 'button');
      const canReplay = entry.hasGhost === true || Array.isArray(entry.ghost);
      li.title = canReplay
        ? `Watch ${entry.name}'s run or race against their ghost`
        : `Check for ${entry.name}'s ghost replay`;
      const pick = () => this._openGhostEntry(entry, source);
      li.addEventListener('click', pick);
      li.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          pick();
        }
      });
      const rank = document.createElement('span');
      rank.className = 'lb-rank';
      rank.textContent = String(i + 1);
      const name = document.createElement('span');
      name.className = 'lb-name';
      name.textContent = entry.name;
      const time = document.createElement('span');
      time.className = 'lb-time';
      time.textContent = formatTime(entry.time);
      const ghost = document.createElement('span');
      ghost.className = 'lb-ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.textContent = '▶';
      li.append(rank, name, time, ghost);
      listEl.appendChild(li);
    });
  }

  _refreshMenu() {
    const def = this.currentDef;
    if (!def) return;
    if (this.menuMinimap) this.menuMinimap.drawPreview();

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
      source: 'menu',
    });
    this._refreshGlobalLeaderboard(def.id);

    for (const inputId of ['player-name', 'garage-name', 'results-name-input']) {
      const input = $(inputId);
      if (input && document.activeElement !== input) input.value = this.playerName || '';
    }
  }

  _refreshGlobalLeaderboard(trackId) {
    const req = ++this._leaderboardReq;
    refreshGlobalLeaderboard(trackId)
      .then((entries) => {
        if (req !== this._leaderboardReq || this.trackId !== trackId) return;
        if (this.state !== 'menu') return;
        this._renderLeaderboard($('menu-leaderboard'), entries, {
          emptyText: 'No times yet — be the first on the board!',
          source: 'menu',
        });
      })
      .catch(() => {
        // Offline or no API (e.g. Vite dev): keep showing the cached local board.
      });
  }

  /** Pull the latest global board after a lap so the placement shown in the
   *  "add to leaderboard?" prompt reflects every known time. */
  _refreshResultsBoard(trackId, results) {
    const req = ++this._resultsBoardReq;
    refreshGlobalLeaderboard(trackId)
      .then((entries) => {
        if (req !== this._resultsBoardReq || results !== this.results) return;
        results.leaderboardEntries = entries;
        if (results.leaderboardStatus === 'prompt') {
          results.placement = placementForTime(entries, results.time);
        }
        if (this.state === 'finished') this._populateResults();
        else if (this.state === 'menu' && this.trackId === trackId) {
          this._renderLeaderboard($('menu-leaderboard'), entries, {
            emptyText: 'No times yet — be the first on the board!',
            source: 'menu',
          });
        }
      })
      .catch(() => {
        // Offline or no API (e.g. Vite dev): keep the cached local board.
      });
  }

  /** User confirmed adding this lap to the leaderboard from the results prompt. */
  _addResultToLeaderboard() {
    const r = this.results;
    if (this.state !== 'finished' || !r || r.leaderboardStatus !== 'prompt') return;
    this.audio.init();
    this.audio.uiClick();
    const input = $('results-name-input');
    if (input) this._setPlayerName(input.value, { source: input });
    const name = sanitizeName(this.playerName || DEFAULT_NAME);
    if (!this.playerName || !this.playerName.trim()) this._setPlayerName(name);
    r.playerName = name;
    r.leaderboardStatus = 'submitting';
    const trackId = this.trackId;
    ++this._resultsBoardReq; // invalidate any in-flight board refresh
    this._populateResults();

    submitGlobalLeaderboardEntry(trackId, { name, time: r.time, ghost: r.ghost })
      .then((remote) => {
        cacheLeaderboard(trackId, remote.entries);
        if (this.results === r) {
          r.leaderboardEntries = remote.entries;
          r.rank = remote.rank;
          if (remote.rank) r.placement = remote.rank;
          if (remote.entry) r.entryId = remote.entry.id;
          r.leaderboardStatus = 'added';
          if (this.state === 'finished') this._populateResults();
        }
        if (this.state === 'menu' && this.trackId === trackId) {
          this._leaderboardReq++;
          this._renderLeaderboard($('menu-leaderboard'), remote.entries, {
            emptyText: 'No times yet — be the first on the board!',
            source: 'menu',
          });
        }
      })
      .catch(() => {
        // Offline / no API: save the run on the local board (synced later).
        const lb = addLeaderboardEntry(trackId, { name, time: r.time, ghost: r.ghost });
        if (this.results !== r) return;
        r.leaderboardEntries = lb.entries;
        r.rank = lb.rank;
        if (lb.rank) r.placement = lb.rank;
        r.entryId = lb.entry ? lb.entry.id : null;
        r.addedOffline = true;
        r.leaderboardStatus = 'added';
        if (this.state === 'finished') this._populateResults();
      });
  }

  _skipLeaderboard() {
    const r = this.results;
    if (this.state !== 'finished' || !r || r.leaderboardStatus !== 'prompt') return;
    this.audio.uiClick();
    r.leaderboardStatus = 'skipped';
    this._populateResults();
    const btn = $('btn-again');
    if (btn) btn.focus({ preventScroll: true });
  }

  // -------------------------------------------------------------------------
  // Ghost replays (click a leaderboard entry to watch or race its ghost)
  // -------------------------------------------------------------------------

  _toast(text) {
    const el = $('toast');
    if (!el) return;
    if (this._toastTimer) {
      clearTimeout(this._toastTimer);
      this._toastTimer = null;
    }
    if (!text) {
      el.classList.add('is-hidden');
      el.textContent = '';
      return;
    }
    el.textContent = text;
    el.classList.remove('is-hidden');
    this._toastTimer = setTimeout(() => {
      this._toastTimer = null;
      const t = $('toast');
      if (t) t.classList.add('is-hidden');
    }, 2600);
  }

  async _resolveEntryGhost(trackId, entry) {
    if (Array.isArray(entry.ghost) && entry.ghost.length >= 2) return entry.ghost;
    if (entry.hasGhost === false || !entry.id) return null;
    try {
      const ghost = await fetchEntryGhost(trackId, entry.id);
      entry.ghost = ghost;
      entry.hasGhost = true;
      cacheEntryGhost(trackId, entry.id, ghost);
      return ghost;
    } catch {
      return null;
    }
  }

  async _openGhostEntry(entry, source = 'menu') {
    if (!entry) return;
    const allowed = (this.state === 'menu' && this.activeScreen === 'tracks')
      || (this.state === 'finished' && this.activeScreen === 'results');
    if (!allowed) return;
    const trackId = this.trackId;
    this.audio.init();
    this.audio.uiClick();
    const displayName = sanitizeName(entry.name);
    this._toast(`Loading ${displayName}'s ghost…`);
    const ghost = await this._resolveEntryGhost(trackId, entry);
    if (!ghost) {
      this._toast(`No ghost replay is saved for ${displayName}'s run yet.`);
      return;
    }
    if (this.trackId !== trackId) return;
    const stillAllowed = (this.state === 'menu' && this.activeScreen === 'tracks')
      || (this.state === 'finished' && this.activeScreen === 'results');
    if (!stillAllowed) return;
    this._startGhostView({ name: displayName, time: entry.time, samples: ghost, source });
  }

  _startGhostView({ name, time, samples, source }) {
    this._ghostReturn = { state: this.state, screen: this.activeScreen, source };
    this.spectate = {
      name,
      time,
      samples,
      player: new GhostPlayer(samples),
      duration: Math.max(0.1, Number(samples[samples.length - 1][0]) || 0.1),
      elapsed: 0,
      finished: false,
    };
    this._blurActive();
    this.input.clear();
    this.hud.showCountdown(null);
    this.hud.hide();
    this.state = 'spectating';
    this.roadster.root.visible = false;
    this.ghostRoadster.root.visible = true;
    this._setGhostTint(true);
    this.showScreen('ghost');
    this._populateGhostView();
    this._syncSpectateGhost(0.016, true);
    this._toast(null);
  }

  _ghostSampleAt(sp, t) {
    const clamped = Math.max(0, Math.min(t, sp.duration - 0.001));
    const p = sp.player.sampleAt(clamped);
    if (p) return p;
    const last = sp.samples[sp.samples.length - 1];
    return { x: last[1], z: last[2], heading: last[3] };
  }

  _syncSpectateGhost(dt, snap = false) {
    const sp = this.spectate;
    if (!sp) return;
    const t = Math.min(sp.elapsed, sp.duration - 0.001);
    const a = this._ghostSampleAt(sp, t);
    const probe = 0.05;
    const b = this._ghostSampleAt(sp, t + probe);
    const vx = (b.x - a.x) / probe;
    const vz = (b.z - a.z) / probe;
    const speed = Math.hypot(vx, vz);
    const gp = sp.player.progressAt ? sp.player.progressAt(t) : 0;
    const gy = this.track.elevationAt(gp);
    const fake = { x: a.x, y: gy, z: a.z, heading: a.heading, vx, vz, speed, vLong: speed };
    const g = this.ghostRoadster.root;
    g.visible = true;
    g.position.set(a.x, gy + ROAD_Y + 0.02, a.z);
    g.rotation.set(0, a.heading, 0);
    if (snap) {
      this.cameraCtrl.yaw = a.heading;
      this.cameraCtrl.trauma = 0;
      this.cameraCtrl.intro = null;
    }
    this.cameraCtrl.updateFollow(snap ? 0.016 : dt, fake);
    this._updateSun(a.x, a.z, false);
  }

  _populateGhostView() {
    const sp = this.spectate;
    if (!sp) return;
    const nameEl = $('ghost-view-name');
    if (nameEl) nameEl.textContent = sp.name;
    const timeEl = $('ghost-view-time');
    if (timeEl) timeEl.textContent = formatTime(sp.time);
    const trackEl = $('ghost-view-track');
    if (trackEl) trackEl.textContent = this.currentDef?.name || '';
    this._updateGhostViewHud();
  }

  _updateGhostViewHud() {
    const sp = this.spectate;
    if (!sp) return;
    const elapsed = $('ghost-view-elapsed');
    if (elapsed) elapsed.textContent = formatTime(sp.elapsed);
    const status = $('ghost-view-status');
    if (status) {
      status.textContent = sp.finished ? 'FINISHED' : 'PLAYING';
      status.classList.toggle('is-playing', !sp.finished);
    }
    const fill = $('ghost-view-progress-fill');
    if (fill) {
      const pct = clamp((sp.elapsed / sp.duration) * 100, 0, 100);
      fill.style.width = `${pct.toFixed(1)}%`;
    }
  }

  _updateSpectating(dt) {
    const sp = this.spectate;
    if (!sp) return;
    if (!sp.finished) {
      sp.elapsed = Math.min(sp.duration, sp.elapsed + dt);
      if (sp.elapsed >= sp.duration - 1e-6) {
        sp.elapsed = sp.duration;
        sp.finished = true;
      }
    }
    this._syncSpectateGhost(dt, false);
    this.effects.update(dt, null);
    this._updateGhostViewHud();
  }

  _replayGhostView() {
    if (this.state !== 'spectating' || !this.spectate) return;
    this.audio.uiClick();
    this.spectate.elapsed = 0;
    this.spectate.finished = false;
    this._syncSpectateGhost(0.016, true);
    this._updateGhostViewHud();
  }

  _raceGhostEntry() {
    if (this.state !== 'spectating' || !this.spectate) return;
    const { name, time, samples } = this.spectate;
    this.audio.init();
    this.audio.uiClick();
    this.spectate = null;
    this._ghostReturn = null;
    this.raceGhost = { name, time, samples };
    this.ghostRoadster.root.visible = false;
    this.roadster.root.visible = true;
    this.ghostPos = null;
    this.ghostPlayer = null;
    this.startRun();
  }

  _exitGhostView() {
    if (this.state !== 'spectating') return;
    const ret = this._ghostReturn || { state: 'menu', screen: 'tracks' };
    this.spectate = null;
    this._ghostReturn = null;
    this.roadster.root.visible = true;
    this.ghostRoadster.root.visible = false;
    this._setGhostTint(false);
    this.ghostPos = null;
    this.ghostPlayer = null;
    this.input.clear();
    this._blurActive();
    this.audio.uiClick();
    this._toast(null);
    if (ret.state === 'finished') {
      this.state = 'finished';
      this.showScreen('results');
      this._populateResults();
      this.syncCarVisual(0.016);
      this.cameraCtrl.updateFollow(0.016, this.car);
      this._updateSun(this.car.x, this.car.z, false);
    } else {
      this.state = 'menu';
      this.save = loadSave(this.trackId);
      this._refreshMenu();
      this.physics.resetToStart();
      this.effects.reset();
      this.syncCarVisual(0.016);
      this.cameraCtrl.updateMenu(0);
      this.world.update(0, this.worldTime);
      this._updateSun(this.track.bounds.centerX, this.track.bounds.centerZ, true);
      this.showScreen('tracks');
    }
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

    const status = r.leaderboardStatus || 'prompt';
    const prompt = $('results-lb-prompt');
    if (prompt) prompt.classList.toggle('is-hidden', status !== 'prompt' && status !== 'submitting');
    if (status === 'prompt' || status === 'submitting') {
      const place = r.rank || r.placement || 1;
      const placeEl = $('results-placement');
      if (placeEl) placeEl.textContent = `#${place}`;
      const titleEl = $('results-placement-title');
      if (titleEl) titleEl.textContent = `You placed #${place}!`;
      const subEl = $('results-placement-sub');
      if (subEl) {
        subEl.textContent = place <= 10
          ? `Add your name to the ${this.currentDef.name} leaderboard?`
          : `That's outside the top 10 — add your time to the board anyway?`;
      }
      const nameInput = $('results-name-input');
      if (nameInput && document.activeElement !== nameInput) nameInput.value = this.playerName || '';
      const submitting = status === 'submitting';
      const addBtn = $('btn-add-leaderboard');
      if (addBtn) {
        addBtn.disabled = submitting;
        addBtn.textContent = submitting ? 'Adding…' : 'Add to Leaderboard';
      }
      const skipBtn = $('btn-skip-leaderboard');
      if (skipBtn) skipBtn.disabled = submitting;
    }
    const rankNote = $('results-rank-note');
    if (rankNote) {
      rankNote.classList.toggle('is-hidden', status === 'prompt');
      rankNote.classList.remove('is-ranked');
      if (status === 'prompt') {
        rankNote.textContent = '';
      } else if (status === 'submitting') {
        rankNote.textContent = 'Adding your time to the leaderboard…';
      } else if (status === 'added') {
        if (r.rank) {
          rankNote.textContent = `Added ${r.playerName} — #${r.rank} on ${this.currentDef.name}!`;
          rankNote.classList.add('is-ranked');
        } else {
          rankNote.textContent = `Added ${r.playerName} — #${r.placement} (outside the top 10)`;
        }
      } else if (status === 'skipped') {
        rankNote.textContent = 'Not added to the leaderboard — your best lap is still saved.';
      }
    }
    const resultsTrack = $('results-track-name');
    if (resultsTrack) resultsTrack.textContent = this.currentDef.name;
    this._renderLeaderboard($('results-leaderboard'), r.leaderboardEntries || [], {
      highlightId: r.entryId,
      emptyText: 'No leaderboard times yet.',
      source: 'results',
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

  /** Swap the active race map out for the dedicated indoor garage room. */
  _setGarageMode(on) {
    if (!this.garageScene) return;
    this.garageScene.visible = !!on;
    if (this.world) this.world.group.visible = !on;
    if (this.trackMesh) this.trackMesh.visible = !on;
    if (on) {
      if (!this._garageSavedEnv) {
        this._garageSavedEnv = {
          bg: this.scene.background && this.scene.background.isColor ? this.scene.background.getHex() : null,
          fog: this.scene.fog,
        };
      }
      this.scene.background = new THREE.Color('#0c1118');
      this.scene.fog = null;
      if (this.hemi) {
        this.hemi.color.set('#eef4ff');
        this.hemi.groundColor.set('#6c7480');
        this.hemi.intensity = 1.5;
      }
      if (this.sun) {
        this.sun.color.set('#fff4e4');
        this.sun.intensity = 2.6;
      }
    } else {
      if (this._garageSavedEnv) {
        if (this._garageSavedEnv.bg !== null) this.scene.background = new THREE.Color(this._garageSavedEnv.bg);
        this.scene.fog = this._garageSavedEnv.fog;
        this._garageSavedEnv = null;
      }
      this._applyTheme(this.currentDef);
    }
  }

  showScreen(name) {
    const prev = this.activeScreen;
    for (const id of SCREEN_IDS) {
      $(id).classList.toggle('is-hidden', id !== `screen-${name}`);
    }
    this.activeScreen = name || null;
    if (this.cameraCtrl) this.cameraCtrl.setMenuShift(name === 'tracks' ? 1 : 0);
    document.body.classList.toggle('has-overlay', !!name);
    this._pendingFocus = name && PRIMARY_BUTTONS[name] ? name : null;
    if (name === 'tracks' && this._trackTabs && this.currentDef) {
      this._setTrackTab(getTrackCollection(this.currentDef), false);
    }
    if (this.state === 'menu' && this.cameraCtrl) {
      if (name === 'garage') {
        // Park the car on a turntable inside the dedicated garage room.
        this.showroomPose = { x: 0, y: 0, z: 0, heading: 0.55 };
        this._setGarageMode(true);
        this.cameraCtrl.enterGarage();
        this.cameraCtrl.updateGarage(0, this.showroomPose);
        this._updateSun(0, 0, false);
      } else if (prev === 'garage') {
        this._setGarageMode(false);
        this.showroomPose = null;
        this.syncCarVisual(0.016);
        this.cameraCtrl.updateMenu(0);
        this._updateSun(this.track.bounds.centerX, this.track.bounds.centerZ, true);
      }
    }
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
    const expected = key === 'pause' ? 'paused' : key === 'results' ? 'finished' : key === 'ghost' ? 'spectating' : 'menu';
    this._pendingFocus = null;
    if (this.state !== expected || this.activeScreen !== key) return;
    const el = $(PRIMARY_BUTTONS[key]);
    if (el && document.activeElement !== el) el.focus({ preventScroll: true });
  }

  startRun() {
    const fromSelection = this.state === 'menu' && this.activeScreen === 'tracks';
    this.audio.init();
    this._blurActive();
    ++this._resultsBoardReq;
    this.showScreen(null);
    this._pendingFocus = null;
    this.ghostPlayer = null;
    const personalBest = this.save.best;
    const opponent = this.raceGhost && Array.isArray(this.raceGhost.samples) && this.raceGhost.samples.length >= 2
      ? this.raceGhost
      : null;
    const ghostSource = opponent
      ? { time: opponent.time, samples: opponent.samples }
      : personalBest
        ? { time: personalBest.time, samples: personalBest.samples }
        : null;
    this.prevBestTime = ghostSource ? ghostSource.time : null;
    this._setGhostTint(!!opponent);
    this.physics.resetToStart();
    this.ghostRoadster.root.visible = false;
    this.effects.reset();
    this.camera.trauma = 0;
    if (fromSelection) {
      this.camera.startMenuIntro(this.car);
    } else {
      this.camera.startMapIntro(this.car);
      this._widenIntroFog(this.camera.intro?.distance || 0);
    }
    this.recorder = new LapRecorder(this.car);
    if (ghostSource) {
      this.ghostPlayer = new GhostPlayer(ghostSource.samples);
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
    this.hud.setBestLabel(opponent ? 'GHOST' : 'BEST');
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

  _widenIntroFog(distance) {
    const fog = this.scene.fog;
    if (!fog || this._introFog) return;
    const wideNear = Math.max(fog.near, distance * 1.75);
    const wideFar = Math.max(fog.far, distance * 3.5);
    this._introFog = { fog, near: fog.near, far: fog.far, wideNear, wideFar };
    fog.near = wideNear;
    fog.far = wideFar;
  }

  _updateIntroFog() {
    const saved = this._introFog;
    if (!saved) return;
    const intro = this.camera.intro;
    if (!intro) {
      this._restoreIntroFog();
      return;
    }
    const hold = intro.hold ?? 0;
    const u = clamp((intro.t - hold) / Math.max(0.05, intro.duration - hold), 0, 1);
    const eased = u * u * (3 - 2 * u);
    saved.fog.near = saved.wideNear + (saved.near - saved.wideNear) * eased;
    saved.fog.far = saved.wideFar + (saved.far - saved.wideFar) * eased;
  }

  _restoreIntroFog() {
    const saved = this._introFog;
    if (!saved) return;
    saved.fog.near = saved.near;
    saved.fog.far = saved.far;
    this._introFog = null;
  }

  toMenu() {
    this._restoreIntroFog();
    this._blurActive();
    this.input.clear();
    this.state = 'menu';
    this.raceGhost = null;
    this._setGhostTint(false);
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
    const entries = loadLeaderboard(trackId);
    const placement = placementForTime(entries, time);
    this.results = {
      time,
      isNewBest: result.isNewBest,
      delta: result.delta,
      prevBestTime: result.prevBestTime,
      bestTime: this.save.best.time,
      topSpeed: this.runTopSpeed,
      playerName: this.playerName ? sanitizeName(this.playerName) : '',
      rank: null,
      placement,
      entryId: null,
      leaderboardEntries: entries,
      leaderboardStatus: 'prompt',
      addedOffline: false,
      ghost: compressGhostSamples(samples),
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
    // Refresh the global board in the background and update the placement note;
    // the entry is only added once the player confirms in the prompt.
    this._refreshResultsBoard(trackId, this.results);
  }

  // -------------------------------------------------------------------------
  // Per-frame update
  // -------------------------------------------------------------------------

  update(dt) {
    this._applyPendingFocus();
    const paused = this.state === 'paused';
    const inGarage = this.state === 'menu' && this.activeScreen === 'garage';
    if (!paused) this.worldTime += dt;
    if (!inGarage) this.world.update(paused ? 0 : dt, this.worldTime);

    switch (this.state) {
      case 'menu':
        if (this.activeScreen === 'garage') {
          const pose = this.showroomPose || this.car;
          this.syncCarVisual(dt);
          this.camera.updateGarage(dt, pose);
          this._updateSun(pose.x, pose.z, false);
        } else {
          this.camera.updateMenu(dt);
          this._updateSun(this.track.bounds.centerX, this.track.bounds.centerZ, true);
        }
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
      case 'spectating':
        this._updateSpectating(dt);
        break;
      default:
        break;
    }
    this.audio.update(this.state, this.state === 'menu' || this.state === 'spectating' ? null : this.car);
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
    this._updateIntroFog();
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
    const groundY = car.y ?? 0;
    root.position.set(vr.x, groundY + ROAD_Y, vr.z);
    root.quaternion.set(car.qx, car.qy, car.qz, car.qw);
    if ((car.speed ?? 0) > 0.2 && this.track.elevationDef) {
      const slope = (this.track.elevationAt((car.s ?? 0) + 1.2) - this.track.elevationAt((car.s ?? 0) - 1.2)) / 2.4;
      if (Math.abs(slope) > 0.002) {
        root.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.atan(slope) * 0.85));
      }
    }
    if (this.state === 'menu' && this.activeScreen === 'garage' && this.showroomPose) {
      const sp = this.showroomPose;
      const h = sp.heading || 0;
      root.position.set(sp.x, (sp.y ?? 0) + ROAD_Y, sp.z);
      root.quaternion.set(0, Math.sin(h / 2), 0, Math.cos(h / 2));
    }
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
    let gy = 0;
    if (this.track.elevationDef) {
      const gp = this.ghostPlayer && this.ghostPlayer.progressAt
        ? this.ghostPlayer.progressAt(this.state === 'countdown' ? 0 : this.elapsed)
        : 0;
      gy = this.track.elevationAt(gp);
    }
    g.position.set(this.ghostPos.x, gy + ROAD_Y + 0.02, this.ghostPos.z);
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
