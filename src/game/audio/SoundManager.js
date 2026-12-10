export class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastSellTime = 0;
    this.lastMineTime = 0;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(val) {
    this.enabled = !!val;
  }

  _tone(freq, duration, type = 'sine', volume = 0.08, endFreq = null, delay = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playMineTick() {
    const now = performance.now();
    if (now - this.lastMineTime < 130) return;
    this.lastMineTime = now;
    this._tone(310 + Math.random() * 60, 0.055, 'triangle', 0.04, 240);
  }

  playCollect() {
    this._tone(460, 0.07, 'sine', 0.07, 680);
    this._tone(680, 0.08, 'sine', 0.06, 920, 0.045);
  }

  playDeposit() {
    this._tone(340, 0.05, 'triangle', 0.055, 520);
  }

  playPadTick(progress) {
    const freq = 280 + Math.min(1, progress) * 520;
    this._tone(freq, 0.055, 'sine', 0.065, freq * 1.12);
  }

  playUnlock() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((n, idx) => {
      this._tone(n, 0.18, 'triangle', 0.09, n * 1.01, idx * 0.055);
    });
  }

  playSell() {
    const now = performance.now();
    if (now - this.lastSellTime < 85) return;
    this.lastSellTime = now;
    this._tone(880 + Math.random() * 90, 0.08, 'sine', 0.045, 1180);
  }

  playOverclock() {
    this._tone(260, 0.35, 'sawtooth', 0.06, 880);
    this._tone(520, 0.3, 'triangle', 0.08, 1046, 0.14);
  }

  playSatellite() {
    this._tone(740, 0.22, 'sine', 0.07, 440);
    this._tone(880, 0.24, 'sine', 0.07, 580, 0.18);
  }

  playReboot() {
    const notes = [261.6, 329.6, 392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone(n, 0.35, 'triangle', 0.09, n * 1.02, idx * 0.065);
    });
  }
}
