import { clamp } from '../data/format.js';

export class InputManager {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.keys = new Set();
    this.zoom = 0.92;
    this.targetZoom = 0.92;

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
      } else if (key === 'u' && !e.repeat) {
        this.callbacks.onToggleModal?.('upgrades');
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
      this._resetJoystick();
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      this.callbacks.onUserInteract?.();
      this.canvas.setPointerCapture?.(e.pointerId);
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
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
      if (!this.joystick.active || e.pointerId !== this.joystick.pointerId) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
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
        this.targetZoom = clamp(this.targetZoom + delta, 0.58, 1.38);
      },
      { passive: false }
    );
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
    if (this.joystick.active && this.joystick.moved) {
      return { x: this.joystick.dx, y: this.joystick.dy };
    }
    return { x: 0, y: 0 };
  }

  updateZoom(dt) {
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 10);
  }
}
