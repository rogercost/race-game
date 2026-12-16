// Keyboard + on-screen touch controls.

const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const GAS_KEYS = ['ArrowUp', 'KeyW'];
const BRAKE_KEYS = ['ArrowDown', 'KeyS'];
const DRIVE_KEYS = new Set([...LEFT_KEYS, ...RIGHT_KEYS, ...GAS_KEYS, ...BRAKE_KEYS]);
const TOUCH_ACTIONS = ['left', 'right', 'gas', 'brake'];

export class Input {
  constructor() {
    this.keys = new Set();
    this.touchPointers = { left: new Set(), right: new Set(), gas: new Set(), brake: new Set() };
    this.touchElements = { left: [], right: [], gas: [], brake: [] };
    this._onKeyDown = (e) => {
      if (!DRIVE_KEYS.has(e.code)) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      this.keys.add(e.code);
      e.preventDefault();
    };
    this._onKeyUp = (e) => {
      if (DRIVE_KEYS.has(e.code)) {
        this.keys.delete(e.code);
        e.preventDefault();
      }
    };
    this._onBlur = () => this.clear();
    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp, { passive: false });
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.clear();
    });

    document.querySelectorAll('[data-touch]').forEach((el) => {
      const action = el.dataset.touch;
      if (!TOUCH_ACTIONS.includes(action)) return;
      this.touchElements[action].push(el);
      const down = (e) => {
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        this.touchPointers[action].add(e.pointerId);
        el.classList.add('is-pressed');
      };
      const up = (e) => {
        if (!this.touchPointers[action].has(e.pointerId)) return;
        this.touchPointers[action].delete(e.pointerId);
        if (this.touchPointers[action].size === 0) el.classList.remove('is-pressed');
      };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('lostpointercapture', up);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }

  _down(codes) {
    for (const c of codes) if (this.keys.has(c)) return true;
    return false;
  }

  _touch(action) {
    return this.touchPointers[action].size > 0;
  }

  /** Combined driving controls from keyboard + touch. steer: +1 right, -1 left. */
  getControls() {
    const left = this._down(LEFT_KEYS) || this._touch('left');
    const right = this._down(RIGHT_KEYS) || this._touch('right');
    const gas = this._down(GAS_KEYS) || this._touch('gas');
    const brake = this._down(BRAKE_KEYS) || this._touch('brake');
    return {
      steer: (right ? 1 : 0) - (left ? 1 : 0),
      throttle: gas ? 1 : 0,
      brake: brake ? 1 : 0,
    };
  }

  clear() {
    this.keys.clear();
    for (const action of TOUCH_ACTIONS) {
      this.touchPointers[action].clear();
      for (const el of this.touchElements[action]) el.classList.remove('is-pressed');
    }
  }
}
