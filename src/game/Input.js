import { clamp } from '../data/format.js';

export class InputManager {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.keys = new Set();
    const isShortScreen = Math.min(window.innerWidth || 1280, window.innerHeight || 800) <= 460;
    this.zoom = isShortScreen ? 0.78 : 0.9;
    this.targetZoom = this.zoom;

    // Multi-touch pinch tracking on canvas
    this._canvasPointers = new Map();
    this._pinchDist = 0;

    // Dedicated docked mobile virtual joystick (independent pointerId for multi-touch with skills)
    this.vjoy = {
      active: false,
      pointerId: null,
      dx: 0,
      dy: 0,
      padEl: null,
      knobEl: null,
    };

    this.joystick = {
      active: false,
      pointerId: null,
      originX: 0,
      originY: 0,
      curX: 0,
      curY: 0,
      dx: 0,
      dy: 0,
      moved: false,
      downTime: 0,
    };

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')) return;
      const key = e.key.toLowerCase();
      this.keys.add(key);

      if (key === ' ' && !e.repeat) {
        e.preventDefault();
        this.callbacks.onTeleportHome?.();
      } else if (key === 'tab' && !e.repeat) {
        e.preventDefault();
        this.callbacks.onToggleModal?.('maps');
      } else if (key === 'c' && !e.repeat) {
        this.callbacks.onToggleModal?.('crafting');
      } else if (key === 'shift' && !e.repeat) {
        this.callbacks.onSkillDash?.();
      } else if (key === 'q' && !e.repeat) {
        this.callbacks.onSkillEmp?.();
      } else if (key === 'e' && !e.repeat) {
        this.callbacks.onSkillHyperbeam?.();
      } else if (key === 'f' && !e.repeat) {
        this.callbacks.onTriggerOverclock?.();
      } else if (key === 'u' && !e.repeat) {
        this.callbacks.onToggleModal?.('upgrades');
      } else if (key === 't' && !e.repeat) {
        this.callbacks.onToggleModal?.('talents');
      } else if (key === 'r' && !e.repeat) {
        this.callbacks.onToggleModal?.('reboot');
      } else if (key === 'm' && !e.repeat) {
        this.callbacks.onToggleModal?.('achievements');
      } else if (key === 'escape') {
        this.callbacks.onCloseModals?.();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this._canvasPointers.clear();
      this._pinchDist = 0;
      this._resetJoystick();
      this._resetVirtualJoystick();
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      this.callbacks.onUserInteract?.();
      this.canvas.setPointerCapture?.(e.pointerId);
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      this._canvasPointers.set(e.pointerId, { x: sx, y: sy });

      // 2-finger pinch-to-zoom on touch screens
      if (this._canvasPointers.size >= 2) {
        this._resetJoystick();
        const pts = [...this._canvasPointers.values()];
        this._pinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        return;
      }

      this.joystick.active = true;
      this.joystick.pointerId = e.pointerId;
      this.joystick.originX = sx;
      this.joystick.originY = sy;
      this.joystick.curX = sx;
      this.joystick.curY = sy;
      this.joystick.dx = 0;
      this.joystick.dy = 0;
      this.joystick.moved = false;
      this.joystick.downTime = performance.now();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (this._canvasPointers.has(e.pointerId)) {
        this._canvasPointers.set(e.pointerId, { x: sx, y: sy });
      }

      if (this._canvasPointers.size >= 2) {
        const pts = [...this._canvasPointers.values()];
        const curDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (this._pinchDist > 12 && curDist > 12) {
          const ratio = curDist / this._pinchDist;
          this.targetZoom = clamp(this.targetZoom * ratio, 0.52, 1.38);
        }
        this._pinchDist = curDist;
        return;
      }

      if (!this.joystick.active || e.pointerId !== this.joystick.pointerId) return;
      const vx = sx - this.joystick.originX;
      const vy = sy - this.joystick.originY;
      const len = Math.hypot(vx, vy);
      if (len > 10) this.joystick.moved = true;
      const maxR = 58;
      const clampedLen = Math.min(len, maxR);
      if (len > 4) {
        this.joystick.curX = this.joystick.originX + (vx / len) * clampedLen;
        this.joystick.curY = this.joystick.originY + (vy / len) * clampedLen;
        this.joystick.dx = (vx / len) * (clampedLen / maxR);
        this.joystick.dy = (vy / len) * (clampedLen / maxR);
      } else {
        this.joystick.curX = sx;
        this.joystick.curY = sy;
        this.joystick.dx = 0;
        this.joystick.dy = 0;
      }
    });

    const endPointer = (e) => {
      this._canvasPointers.delete(e.pointerId);
      if (this._canvasPointers.size < 2) {
        this._pinchDist = 0;
      }
      if (!this.joystick.active || e.pointerId !== this.joystick.pointerId) return;
      const elapsed = performance.now() - this.joystick.downTime;
      if (!this.joystick.moved && elapsed < 320) {
        this.callbacks.onCanvasTap?.(this.joystick.originX, this.joystick.originY);
      }
      this._resetJoystick();
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.08 : 0.08;
        this.targetZoom = clamp(this.targetZoom + delta, 0.56, 1.38);
      },
      { passive: false }
    );
  }

  attachVirtualJoystick(padEl, knobEl) {
    if (!padEl || !knobEl) return;
    this.vjoy.padEl = padEl;
    this.vjoy.knobEl = knobEl;

    const updateFromEvent = (e) => {
      const rect = padEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = Math.max(24, rect.width * 0.36);
      const vx = e.clientX - cx;
      const vy = e.clientY - cy;
      const len = Math.hypot(vx, vy);
      const clamped = Math.min(len, maxR);
      if (len > 4) {
        const nx = (vx / len) * (clamped / maxR);
        const ny = (vy / len) * (clamped / maxR);
        this.vjoy.dx = nx;
        this.vjoy.dy = ny;
        const cssScale = Math.max(0.5, rect.width / Math.max(1, padEl.offsetWidth || rect.width));
        const tx = ((vx / len) * clamped) / cssScale;
        const ty = ((vy / len) * clamped) / cssScale;
        knobEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      } else {
        this.vjoy.dx = 0;
        this.vjoy.dy = 0;
        knobEl.style.transform = 'translate3d(0, 0, 0)';
      }
    };

    padEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      e.stopPropagation();
      this.callbacks.onUserInteract?.();
      padEl.setPointerCapture?.(e.pointerId);
      this.vjoy.active = true;
      this.vjoy.pointerId = e.pointerId;
      padEl.classList.add('active');
      updateFromEvent(e);
    });

    padEl.addEventListener('pointermove', (e) => {
      if (!this.vjoy.active || e.pointerId !== this.vjoy.pointerId) return;
      e.preventDefault();
      updateFromEvent(e);
    });

    const release = (e) => {
      if (!this.vjoy.active || e.pointerId !== this.vjoy.pointerId) return;
      this._resetVirtualJoystick();
    };
    padEl.addEventListener('pointerup', release);
    padEl.addEventListener('pointercancel', release);
  }

  _resetVirtualJoystick() {
    this.vjoy.active = false;
    this.vjoy.pointerId = null;
    this.vjoy.dx = 0;
    this.vjoy.dy = 0;
    if (this.vjoy.padEl) this.vjoy.padEl.classList.remove('active');
    if (this.vjoy.knobEl) this.vjoy.knobEl.style.transform = 'translate3d(0, 0, 0)';
  }

  _resetJoystick() {
    this.joystick.active = false;
    this.joystick.pointerId = null;
    this.joystick.dx = 0;
    this.joystick.dy = 0;
  }

  getMoveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;

    if (x !== 0 || y !== 0) {
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    }
    if (this.vjoy.active && (Math.abs(this.vjoy.dx) > 0.04 || Math.abs(this.vjoy.dy) > 0.04)) {
      return { x: this.vjoy.dx, y: this.vjoy.dy };
    }
    if (this.joystick.active && this.joystick.moved) {
      return { x: this.joystick.dx, y: this.joystick.dy };
    }
    return { x: 0, y: 0 };
  }

  updateZoom(dt) {
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 10);
  }
}
