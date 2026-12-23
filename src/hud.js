import { clamp } from './track.js';
import { ROAD_HALF_WIDTH } from './trackData.js';

const MINUS = '−';

export function formatTime(t) {
  if (t === null || t === undefined || !Number.isFinite(t)) return '--:--.---';
  const safe = Math.max(0, t);
  const minutes = Math.floor(safe / 60);
  const seconds = Math.floor(safe % 60);
  const ms = Math.floor((safe - Math.floor(safe)) * 1000 + 1e-6);
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function formatDelta(d, { signed = true } = {}) {
  if (d === null || d === undefined || !Number.isFinite(d)) return '';
  const abs = Math.abs(d);
  const body = abs.toFixed(3);
  if (abs < 0.0005) return signed ? `±${body}` : body;
  const sign = d < 0 ? MINUS : '+';
  return `${sign}${body}`;
}

export function formatDeltaShort(d) {
  if (d === null || d === undefined || !Number.isFinite(d)) return '';
  const abs = Math.abs(d);
  const body = abs >= 10 ? abs.toFixed(1) : abs.toFixed(3);
  if (abs < 0.0005) return `±${body}`;
  return `${d < 0 ? MINUS : '+'}${body}`;
}

const DEFAULT_MINIMAP = {
  bg: 'rgba(214, 238, 232, 0.85)',
  land: '#a9d68a',
  shoulder: '#edd8a9',
  road: '#515a6b',
  start: '#fff7e6',
};

/** Rotating minimap: whole circuit stays in view, the map turns so the camera's forward is up. */
export class Minimap {
  constructor(canvas, track, coast, palette = null) {
    this.canvas = canvas;
    this.track = track;
    this.coast = coast || null;
    this.colors = { ...DEFAULT_MINIMAP, ...(palette?.minimap || {}) };
    this.size = 132;
    this.cx = track.bounds.centerX;
    this.cz = track.bounds.centerZ;
    let maxR = 1;
    for (const s of track.samples) maxR = Math.max(maxR, Math.hypot(s.x - this.cx, s.z - this.cz));
    this.scale = 55 / (maxR + 4);
    this.trackPts = track.samples.filter((_, i) => i % 3 === 0).map((s) => ({ x: s.x - this.cx, z: s.z - this.cz }));
    this.branchPts = track.forkBranch
      ? track.forkBranch.samples.filter((_, i) => i % 2 === 0).map((s) => ({ x: s.x - this.cx, z: s.z - this.cz }))
      : null;
    this.coastPts = coast ? coast.map((p) => ({ x: p.x - this.cx, z: p.z - this.cz })) : null;
    this.dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
    canvas.width = this.size * this.dpr;
    canvas.height = this.size * this.dpr;
  }

  _mapPoint(dx, dz, cosY, sinY) {
    const mx = (-dx * cosY + dz * sinY) * this.scale;
    const my = -(dx * sinY + dz * cosY) * this.scale;
    return [this.size / 2 + mx, this.size / 2 + my];
  }

  /** Static north-up preview of the full circuit layout for the track chooser. */
  drawPreview() {
    const s0 = this.track.samples[0];
    this.draw({ car: { x: s0.x, z: s0.z, heading: s0.heading }, camYaw: 0 });
  }

  draw({ car = null, ghostPos = null, camYaw = 0 } = {}) {
    const ctx = this.canvas.getContext('2d');
    const S = this.size;
    const half = S / 2;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, S, S);

    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 3, 0, Math.PI * 2);
    ctx.clip();

    // Soft map background
    ctx.fillStyle = this.colors.bg;
    ctx.fillRect(0, 0, S, S);

    const cosY = Math.cos(camYaw);
    const sinY = Math.sin(camYaw);

    // Island silhouette
    if (this.coastPts && this.coastPts.length > 2) {
      ctx.beginPath();
      this.coastPts.forEach((p, i) => {
        const [x, y] = this._mapPoint(p.x, p.z, cosY, sinY);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = this.colors.land;
      ctx.fill();
    }

    // Circuit: sand shoulder underneath, then asphalt, then dashed center.
    const strokeRoute = (pts, close) => {
      ctx.beginPath();
      pts.forEach((p, i) => {
        const [x, y] = this._mapPoint(p.x, p.z, cosY, sinY);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      if (close) ctx.closePath();
      ctx.strokeStyle = this.colors.shoulder;
      ctx.lineWidth = ROAD_HALF_WIDTH * 2 * this.scale + 2.6;
      ctx.stroke();
      ctx.strokeStyle = this.colors.road;
      ctx.lineWidth = ROAD_HALF_WIDTH * 2 * this.scale;
      ctx.stroke();
    };
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (this.branchPts && this.branchPts.length > 1) strokeRoute(this.branchPts, false);
    strokeRoute(this.trackPts, true);

    // Start/finish tick
    const s0 = this.track.samples[0];
    ctx.beginPath();
    for (const lat of [-ROAD_HALF_WIDTH, ROAD_HALF_WIDTH]) {
      const wx = s0.x + s0.nx * lat - this.cx;
      const wz = s0.z + s0.nz * lat - this.cz;
      const [x, y] = this._mapPoint(wx, wz, cosY, sinY);
      if (lat < 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = this.colors.start;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Ghost dot
    if (ghostPos) {
      const [gx, gy] = this._mapPoint(ghostPos.x - this.cx, ghostPos.z - this.cz, cosY, sinY);
      ctx.beginPath();
      ctx.arc(gx, gy, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx, gy, 3.1, 0, Math.PI * 2);
      ctx.fillStyle = '#63c8ef';
      ctx.fill();
    }

    // Car arrow
    if (car) {
      const [carX, carY] = this._mapPoint(car.x - this.cx, car.z - this.cz, cosY, sinY);
      ctx.save();
      ctx.translate(carX, carY);
      ctx.rotate(camYaw - car.heading);
      ctx.beginPath();
      ctx.moveTo(0, -6.6);
      ctx.lineTo(4.7, 5.4);
      ctx.lineTo(0, 2.9);
      ctx.lineTo(-4.7, 5.4);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = '#223247';
      ctx.lineJoin = 'miter';
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Angular octagonal rim
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4;
      const r = half - 4;
      const px = half + Math.cos(a) * r;
      const py = half + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export class Hud {
  constructor(track, coast, def = null) {
    this.root = document.getElementById('hud');
    this.elTime = document.getElementById('time-current');
    this.elBest = document.getElementById('time-best');
    this.elBestLabel = document.getElementById('best-label');
    this.elDelta = document.getElementById('delta');
    this.elSpeed = document.getElementById('speed-value');
    this.elGauge = document.getElementById('speed-gauge-fill');
    this.elCountdown = document.getElementById('countdown');
    this.elCountdownText = document.getElementById('countdown-text');
    this.elLap = document.getElementById('lap-progress');
    this.elOffroad = document.getElementById('offroad-pill');
    this.elTrackName = document.getElementById('hud-track-name');
    this._canvas = document.getElementById('minimap');
    this.minimap = null;
    this.track = null;
    this._last = {};
    this.setTrack(track, coast, def);
  }

  /** Rebuild the minimap and theme labels when the player picks another circuit. */
  setTrack(track, coast, def = null) {
    this.track = track;
    this.trackDef = def;
    this.minimap = new Minimap(this._canvas, track, coast, def?.palette || null);
    const label = def?.palette?.offroadLabel || 'SAND';
    this.elOffroad.textContent = `OFF TRACK — ${String(label).toUpperCase()}`;
    if (this.elTrackName) this.elTrackName.textContent = def?.name || track.name;
    this._last = {};
  }

  show() {
    this.root.classList.remove('is-hidden');
  }

  hide() {
    this.root.classList.add('is-hidden');
  }

  reset() {
    this._last = {};
    this.elTime.textContent = formatTime(0);
    this.elBest.textContent = '--:--.---';
    this.elDelta.classList.add('is-hidden');
    this.elDelta.classList.remove('is-ahead', 'is-behind');
    this.elSpeed.textContent = '0';
    if (this.elGauge) {
      this.elGauge.style.strokeDashoffset = '100';
      this.elGauge.style.opacity = '0';
    }
    this.elLap.textContent = '0%';
    this.elOffroad.classList.add('is-hidden');
  }

  setBest(bestTime) {
    this.elBest.textContent = bestTime ? formatTime(bestTime) : '--:--.---';
  }

  setBestLabel(label) {
    if (this.elBestLabel) this.elBestLabel.textContent = label;
  }

  _setText(key, el, text) {
    if (this._last[key] === text) return;
    this._last[key] = text;
    el.textContent = text;
  }

  update({ elapsed, bestTime, delta, car, ghostPos, camYaw }) {
    this._setText('time', this.elTime, formatTime(elapsed));
    const kmh = Math.round(car.speed * 3.6);
    this._setText('speed', this.elSpeed, String(kmh));
    const pct = clamp(kmh / 180, 0, 1) * 100;
    this.elGauge.style.strokeDashoffset = String(100 - pct);
    const gaugeOpacity = kmh > 0 ? '1' : '0';
    if (this._last.gaugeOpacity !== gaugeOpacity) {
      this._last.gaugeOpacity = gaugeOpacity;
      this.elGauge.style.opacity = gaugeOpacity;
    }
    const progressPct = Math.round(clamp(car.progress / this.minimap.track.length, 0, 1) * 100);
    this._setText('lap', this.elLap, `${progressPct}%`);

    if (bestTime !== null && delta !== null) {
      const text = formatDelta(delta);
      this._setText('delta', this.elDelta, text);
      const ahead = delta < -0.0005;
      const behind = delta > 0.0005;
      this.elDelta.classList.remove('is-hidden');
      this.elDelta.classList.toggle('is-ahead', ahead);
      this.elDelta.classList.toggle('is-behind', behind);
    } else {
      this.elDelta.classList.add('is-hidden');
    }

    const off = !car.onRoad && car.speed > 1.5;
    this.elOffroad.classList.toggle('is-hidden', !off);

    this.minimap.draw({ car, ghostPos, camYaw });
  }

  showCountdown(text, go = false) {
    if (text === null) {
      this.elCountdown.classList.add('is-hidden');
      return;
    }
    this.elCountdown.classList.remove('is-hidden');
    this.elCountdown.classList.toggle('is-go', go);
    this.elCountdownText.textContent = text;
    // Restart the pop animation.
    this.elCountdownText.classList.remove('pop');
    void this.elCountdownText.offsetWidth;
    this.elCountdownText.classList.add('pop');
  }
}
