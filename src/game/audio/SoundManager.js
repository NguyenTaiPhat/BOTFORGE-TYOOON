// BOTFORGE Audio v5.1 — Crisp Dry ZzFX + Custom Punchy Web Audio Laser/Factory/Barrier Synth + 5-Ch Adaptive Chiptune
// Zero slapback echo, zero ring-modulation wobble, distance-attenuated factory audio & tight punchy combat SFX.

import { ZzfxBank, zzfxNote } from './zzfx.js';
import { ChiptuneSequencer } from './ChiptuneSequencer.js';

// Hand-tuned ZzFX v1.4.0 presets: ZERO modulation, ZERO delay, smooth Butterworth LPF (negative filter)
// [vol, rand, freq, atk, sus, rel, shape, curve, slide, dSlide, jump, jTime, rep, noise, mod, crush, delay, susVol, dec, trem, filter]
export const ZZFX_PRESETS = {
  mineHit:     [0.32, 0.05, 310, 0.002, 0.012, 0.038, 1, 0.9, -12, 0, 0, 0, 0, 0.16, 0, 0, 0, 0.65, 0.008, 0, -2000],
  critSpark:   [0.48, 0.04, 1080, 0.002, 0.018, 0.072, 5, 0.45, 8, 0, 420, 0.02, 0, 0.04, 0, 0, 0, 0.8, 0.015, 0, -4200],
  collect:     [0.44, 0.03, 587, 0.003, 0.018, 0.085, 1, 0.9, 6, 0, 320, 0.035, 0, 0, 0, 0, 0, 0.8, 0.018, 0, 0],
  deposit:     [0.42, 0.03, 420, 0.003, 0.022, 0.075, 1, 1.0, 9, 0, 180, 0.035, 0, 0, 0, 0, 0, 0.75, 0.018, 0, -2800],
  sellCoin:    [0.34, 0.03, 1046, 0.002, 0.016, 0.07, 5, 0.45, 0, 0, 392, 0.026, 0, 0, 0, 0, 0, 0.75, 0.014, 0, -4000],
  cloneZap:    [0.38, 0.04, 740, 0.003, 0.022, 0.08, 5, 0.55, 14, 0, 260, 0.035, 0, 0, 0, 0, 0, 0.7, 0.018, 0, -3400],
  padTick:     [0.3, 0.02, 440, 0.002, 0.012, 0.042, 5, 0.55, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.008, 0, -3000],
  dashWhoosh:  [0.48, 0.05, 420, 0.003, 0.03, 0.12, 4, 1.1, -18, 0, 0, 0, 0, 0.6, 0, 0, 0, 0.5, 0.02, 0, -1800],
  boostPad:    [0.52, 0.03, 340, 0.003, 0.045, 0.16, 2, 1.0, 24, 0.35, 240, 0.05, 0, 0.1, 0, 0, 0, 0.75, 0.02, 0, -3000],
  empBlast:    [0.68, 0.03, 175, 0.004, 0.07, 0.24, 2, 1.3, -16, 0.15, -55, 0.06, 0, 0.55, 0, 0.18, 0, 0.6, 0.04, 0, -1350],
  iceEmp:      [0.62, 0.03, 820, 0.004, 0.065, 0.24, 1, 1.1, -18, 0, 280, 0.04, 0, 0.3, 0, 0.08, 0, 0.65, 0.04, 0, -3400],
  hyperbeam:   [0.56, 0.02, 360, 0.006, 0.09, 0.2, 2, 1.0, 20, 0.25, 420, 0.065, 0, 0.12, 0, 0.06, 0, 0.8, 0.03, 0, -3000],
  overclock:   [0.62, 0.02, 260, 0.006, 0.12, 0.24, 2, 1.0, 26, 0.4, 390, 0.08, 0, 0.08, 0, 0.06, 0, 0.85, 0.035, 0, -3200],
  rogueBoom:   [0.64, 0.05, 145, 0.003, 0.06, 0.21, 4, 1.4, -10, 0, 0, 0, 0, 0.78, 0, 0.28, 0, 0.55, 0.045, 0, -1200],
  playerHit:   [0.58, 0.05, 165, 0.002, 0.04, 0.13, 2, 1.5, -18, 0, -45, 0.035, 0, 0.5, 0, 0.22, 0, 0.5, 0.03, 0, -1350],
  crateBreak:  [0.54, 0.05, 250, 0.003, 0.03, 0.12, 4, 1.1, -6, 0, 360, 0.04, 0, 0.48, 0, 0.14, 0, 0.65, 0.02, 0, -2400],
  bossRoar:    [0.7, 0.03, 110, 0.012, 0.16, 0.3, 2, 1.6, -7, 0.08, -30, 0.1, 0, 0.62, 0, 0.3, 0, 0.7, 0.06, 0, -900],
  alarm:       [0.4, 0.02, 680, 0.004, 0.045, 0.085, 5, 0.55, -12, 0, 0, 0, 0.11, 0, 0, 0, 0, 0.75, 0.016, 0, -2600],
  warp:        [0.52, 0.02, 290, 0.01, 0.09, 0.2, 0, 1.0, 22, 0.28, 320, 0.07, 0, 0.04, 0, 0, 0, 0.75, 0.035, 0, 0],
  craft:       [0.48, 0.02, 440, 0.003, 0.045, 0.13, 5, 0.5, 5, 0, 293, 0.05, 0, 0.1, 0, 0, 0, 0.8, 0.02, 0, -3400],
  chainStep:   [0.46, 0.02, 523, 0.003, 0.03, 0.11, 5, 0.5, 8, 0, 260, 0.035, 0, 0.04, 0, 0, 0, 0.8, 0.018, 0, -3600],
  obeliskTick: [0.34, 0.03, 620, 0.003, 0.022, 0.07, 1, 0.8, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.015, 0, -3200],
  blizzard:    [0.5, 0.04, 300, 0.05, 0.16, 0.3, 4, 1.0, -4, 0, 0, 0, 0, 0.82, 0, 0, 0, 0.6, 0.07, 0, -1250],
  uiClick:     [0.24, 0.02, 760, 0.002, 0.009, 0.026, 1, 0.9, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.006, 0, -3400],
  uiOpen:      [0.26, 0.02, 480, 0.003, 0.016, 0.048, 1, 0.9, 10, 0, 160, 0.02, 0, 0, 0, 0, 0, 0.7, 0.009, 0, -3200],
  uiClose:     [0.22, 0.02, 540, 0.003, 0.012, 0.042, 1, 0.9, -12, 0, 0, 0, 0, 0, 0, 0, 0, 0.65, 0.009, 0, -2800],
  uiError:     [0.38, 0.02, 210, 0.003, 0.032, 0.085, 2, 1.2, -6, 0, -50, 0.036, 0, 0.06, 0, 0.1, 0, 0.7, 0.018, 0, -1600],
};

// Pentatonic semitone ladder for musical sell escalation
const PENTA_SEMITONES = [0, 2, 4, 7, 9, 12, 14, 16];

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;

    // Mixer Bus Nodes
    this.masterCompressor = null;
    this.masterGain = null;
    this.sfxBus = null;
    this.sfxGain = null;
    this.bgmBus = null;
    this.bgmDuckGain = null;
    this.bgmGain = null;

    this.zzfx = new ZzfxBank(ZZFX_PRESETS);
    this.sequencer = new ChiptuneSequencer();

    // Persisted user preferences
    this.enabled = true;
    this.bgmEnabled = false; // OFF by default per user choice
    this.sfxVolume = 0.75; // 0..1 perceptual slider (squared to bus gain)
    this.bgmVolume = 0.55; // 0..1 perceptual slider (squared to bus gain)
    this.currentBiome = 'terra';
    this.isHidden = false;

    // Rate-limiters so rapid multi-beam / factory machines stay super clean and never stutter-echo
    this.lastMineTime = 0;
    this.lastShotTime = 0;
    this.lastTurretTime = 0;
    this.lastEnemyShotTime = 0;
    this.lastCritTime = 0;
    this.lastSellTime = 0;
    this.lastCloneTime = 0;
    this.lastMachineTime = 0;
    this.lastDropperTime = 0;
    this.lastBeltTime = 0;
    this.lastBarrierTime = 0;
    this.lastSweeperTime = 0;
    this.lastObeliskTime = 0;
    this.sellStreak = 0;
    this.beltPhase = 0;
  }

  _sliderToGain(val) {
    const v = Math.max(0, Math.min(1, Number.isFinite(val) ? val : 0.7));
    return v <= 0.001 ? 0 : v * v;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this._buildMixingGraph();
      this._buildNoiseBuffer();
      this.sequencer.attach(this.ctx, this.bgmBus, null, this.noiseBuffer);
      this.sequencer.setBiome(this.currentBiome);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _buildMixingGraph() {
    const ctx = this.ctx;

    // Master Safety Limiter / Compressor (clean headroom, zero pumping)
    this.masterCompressor = ctx.createDynamicsCompressor();
    this.masterCompressor.threshold.setValueAtTime(-10, ctx.currentTime);
    this.masterCompressor.knee.setValueAtTime(14, ctx.currentTime);
    this.masterCompressor.ratio.setValueAtTime(6, ctx.currentTime);
    this.masterCompressor.attack.setValueAtTime(0.004, ctx.currentTime);
    this.masterCompressor.release.setValueAtTime(0.18, ctx.currentTime);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.92, ctx.currentTime);
    this.masterCompressor.connect(this.masterGain).connect(ctx.destination);

    // SFX Bus (100% crisp dry path — zero bathroom slapback!)
    this.sfxBus = ctx.createGain();
    this.sfxGain = ctx.createGain();
    this.sfxBus.connect(this.sfxGain).connect(this.masterCompressor);

    // BGM Bus with dedicated Ducking Bus
    this.bgmBus = ctx.createGain();
    this.bgmDuckGain = ctx.createGain();
    this.bgmDuckGain.gain.setValueAtTime(1.0, ctx.currentTime);
    this.bgmGain = ctx.createGain();
    this.bgmBus.connect(this.bgmDuckGain).connect(this.bgmGain).connect(this.masterCompressor);

    this._applyBusVolumes();
  }

  _applyBusVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.sfxGain) {
      const sg = this.enabled ? this._sliderToGain(this.sfxVolume) : 0;
      this.sfxGain.gain.setTargetAtTime(sg, now, 0.015);
    }
    if (this.bgmGain) {
      const bg = this.bgmEnabled && !this.isHidden ? this._sliderToGain(this.bgmVolume) : 0;
      this.bgmGain.gain.setTargetAtTime(bg, now, 0.04);
    }
  }

  _buildNoiseBuffer() {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.35);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  duckBgm(depth = 0.45, releaseSec = 0.4) {
    if (!this.ctx || !this.bgmDuckGain || !this.bgmEnabled) return;
    const now = this.ctx.currentTime;
    this.bgmDuckGain.gain.cancelScheduledValues(now);
    this.bgmDuckGain.gain.setValueAtTime(this.bgmDuckGain.gain.value, now);
    this.bgmDuckGain.gain.linearRampToValueAtTime(Math.max(0.2, depth), now + 0.015);
    this.bgmDuckGain.gain.linearRampToValueAtTime(1.0, now + 0.04 + releaseSec);
  }

  unlock() {
    if (!this.enabled && !this.bgmEnabled) return;
    this._ensureContext();
    this._applyBusVolumes();
    if (this.bgmEnabled && !this.isHidden) {
      this.sequencer.start();
    }
  }

  setEnabled(val) {
    this.enabled = !!val;
    this._applyBusVolumes();
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(val)));
    this._applyBusVolumes();
  }

  setBgmVolume(val) {
    this.bgmVolume = Math.max(0, Math.min(1, Number(val)));
    this._applyBusVolumes();
  }

  setBgmEnabled(val) {
    this.bgmEnabled = !!val;
    if (this.bgmEnabled) {
      this._ensureContext();
      this._applyBusVolumes();
      if (!this.isHidden) this.sequencer.start();
    } else {
      this.sequencer.stop();
      this._applyBusVolumes();
    }
  }

  setBiome(mapId) {
    this.currentBiome = mapId || 'terra';
    this.sequencer.setBiome(this.currentBiome);
  }

  setAdaptiveState(state) {
    this.sequencer.setAdaptive(state);
  }

  setHidden(hidden) {
    this.isHidden = !!hidden;
    if (this.isHidden) {
      this.sequencer.stop();
    } else if (this.bgmEnabled && this.ctx) {
      this.sequencer.start();
    }
    this._applyBusVolumes();
  }

  _ready() {
    return this.enabled && this.ctx && this.ctx.state === 'running' && this.sfxBus;
  }

  _playZzfx(key, opts = {}) {
    if (!this._ready()) return;
    this.zzfx.play(this.ctx, this.sfxBus, key, {
      ...opts,
      echoNode: null,
      echoSend: 0,
    });
  }

  /**
   * Tight, zero-ring filtered Web Audio synth pulse for precision lasers, shots & machinery.
   */
  _synthSweep({
    type = 'sawtooth',
    f0 = 600,
    f1 = 200,
    dur = 0.06,
    vol = 0.14,
    lpf = 2800,
    delay = 0,
    attack = 0.003,
  }) {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, f0), t);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lpf, t);
    filter.Q.setValueAtTime(0.7, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filter).connect(g).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.015);
  }

  _synthNoise({ dur = 0.04, vol = 0.08, freq = 1800, filterType = 'bandpass', q = 1.0, delay = 0 }) {
    if (!this._ready() || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, t);
    flt.Q.setValueAtTime(q, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(flt).connect(g).connect(this.sfxBus);
    src.start(t);
    src.stop(t + dur + 0.015);
  }

  _playChimeArp(notes, wave = 'square', vol = 0.09, stepSec = 0.055, durSec = 0.16, lpf = 3200) {
    if (!this._ready()) return;
    notes.forEach((freq, idx) => {
      this._synthSweep({
        type: wave,
        f0: freq,
        f1: freq,
        dur: durSec,
        vol,
        lpf,
        delay: idx * stepSec,
        attack: 0.007,
      });
    });
  }

  // ---- 1. PRECISION LASER & COMBAT SHOOTING (CRISP, PUNCHY, ZERO ECHO!) ----

  /**
   * Industrial Mining Beam pulse: warm tight cutter buzz + subtle rock-chip snap.
   * Steady controlled cadence (175ms) so it NEVER stutters or echoes!
   */
  playMineTick(combo = 1, isHyper = false) {
    const now = performance.now();
    if (now - this.lastMineTime < 175) return;
    this.lastMineTime = now;

    const jitter = 0.96 + Math.random() * 0.08;
    const comboLift = Math.min(1.16, 1 + (combo - 1) * 0.22);
    const base = (isHyper ? 420 : 290) * jitter * comboLift;

    // Warm plasma cutter core (triangle + low-passed sawtooth)
    this._synthSweep({
      type: isHyper ? 'sawtooth' : 'triangle',
      f0: base * 1.15,
      f1: base * 0.82,
      dur: 0.065,
      vol: isHyper ? 0.13 : 0.11,
      lpf: isHyper ? 2600 : 1650,
    });
    // Tiny crisp ore-chip transient
    this._synthNoise({
      dur: 0.022,
      vol: isHyper ? 0.075 : 0.055,
      freq: isHyper ? 3200 : 2200,
      filterType: 'bandpass',
      q: 1.2,
    });
  }

  /**
   * Player Combat Laser Shot (shooting Rogue Bots & Bosses):
   * Tight sci-fi arcade "PEW-PUNCH!" — fast laser zip + low punchy thump + crisp muzzle click!
   */
  playLaserShot(isHyper = false) {
    const now = performance.now();
    if (now - this.lastShotTime < 145) return;
    this.lastShotTime = now;

    const j = 0.95 + Math.random() * 0.1;
    // 1. Snappy sci-fi laser transient (fast downward sweep, super tight 55ms!)
    this._synthSweep({
      type: 'sawtooth',
      f0: (isHyper ? 1180 : 940) * j,
      f1: (isHyper ? 240 : 195) * j,
      dur: isHyper ? 0.075 : 0.058,
      vol: isHyper ? 0.17 : 0.145,
      lpf: isHyper ? 3600 : 2800,
      attack: 0.002,
    });
    // 2. Punchy sub-thump body (gives real shooting impact!)
    this._synthSweep({
      type: 'sine',
      f0: (isHyper ? 210 : 175) * j,
      f1: 58,
      dur: 0.052,
      vol: isHyper ? 0.22 : 0.18,
      lpf: 600,
      attack: 0.002,
    });
    // 3. Tiny bright muzzle snap
    this._synthNoise({
      dur: 0.018,
      vol: 0.08,
      freq: 3400,
      filterType: 'highpass',
      q: 0.7,
    });
  }

  /**
   * Defense Pylon Auto-Turret shot (crisp high-tech supporting pew).
   */
  playTurretShot() {
    const now = performance.now();
    if (now - this.lastTurretTime < 220) return;
    this.lastTurretTime = now;

    const j = 0.94 + Math.random() * 0.12;
    this._synthSweep({
      type: 'square',
      f0: 760 * j,
      f1: 270 * j,
      dur: 0.048,
      vol: 0.075,
      lpf: 2400,
      attack: 0.002,
    });
  }

  /**
   * Enemy Rogue Bot / Sector Boss plasma shot (distinct darker sci-fi bolt).
   */
  playEnemyShot(isBoss = false) {
    const now = performance.now();
    if (now - this.lastEnemyShotTime < (isBoss ? 220 : 260)) return;
    this.lastEnemyShotTime = now;

    const j = 0.94 + Math.random() * 0.12;
    this._synthSweep({
      type: 'sawtooth',
      f0: (isBoss ? 340 : 460) * j,
      f1: (isBoss ? 95 : 155) * j,
      dur: isBoss ? 0.11 : 0.068,
      vol: isBoss ? 0.15 : 0.095,
      lpf: isBoss ? 1400 : 1850,
      attack: 0.003,
    });
  }

  // ---- 2. FACTORY CONVEYOR, AUTO-DROPPERS & MACHINES (DISTANCE-ATTENUATED!) ----

  /**
   * Soft tactile mechanical conveyor tick-roll while items ride the belt near player.
   */
  playConveyorRoll(volScale = 1.0) {
    if (volScale <= 0.05) return;
    const now = performance.now();
    if (now - this.lastBeltTime < 230) return;
    this.lastBeltTime = now;

    this.beltPhase = (this.beltPhase + 1) & 1;
    const s = Math.min(1, volScale);
    // Subtle mechanical roller tick (alternating slight pitch so it sounds like real rollers)
    this._synthNoise({
      dur: 0.018,
      vol: 0.032 * s,
      freq: this.beltPhase === 0 ? 1150 : 940,
      filterType: 'bandpass',
      q: 2.2,
    });
    // Very soft low conveyor motor hum pulse
    this._synthSweep({
      type: 'triangle',
      f0: this.beltPhase === 0 ? 96 : 92,
      f1: 86,
      dur: 0.055,
      vol: 0.038 * s,
      lpf: 260,
      attack: 0.006,
    });
  }

  /**
   * Auto-Dropper pneumatic release clunk onto conveyor belt.
   */
  playDropperPlop(volScale = 1.0) {
    if (volScale <= 0.05) return;
    const now = performance.now();
    if (now - this.lastDropperTime < 210) return;
    this.lastDropperTime = now;

    const s = Math.min(1, volScale);
    const j = 0.94 + Math.random() * 0.12;
    // Pneumatic piston thump
    this._synthSweep({
      type: 'triangle',
      f0: 210 * j,
      f1: 95 * j,
      dur: 0.048,
      vol: 0.085 * s,
      lpf: 750,
      attack: 0.002,
    });
    // Tiny air-release puff
    this._synthNoise({
      dur: 0.028,
      vol: 0.042 * s,
      freq: 2100,
      filterType: 'bandpass',
      q: 1.4,
    });
  }

  /**
   * Machine processing item on conveyor belt (Furnace hiss / Laser refine / Robotic stamp + Golden ping).
   */
  playMachineProcess(style = 'stamp', isGolden = false, volScale = 1.0) {
    if (volScale <= 0.05) return;
    const now = performance.now();
    if (now - this.lastMachineTime < 145) return;
    this.lastMachineTime = now;

    const s = Math.min(1, volScale);
    const j = 0.94 + Math.random() * 0.12;

    if (style === 'furnace' || style === 'forge') {
      // Pressurized hot furnace hiss + metallic forge clink
      this._synthNoise({
        dur: 0.055,
        vol: 0.068 * s,
        freq: 1550,
        filterType: 'bandpass',
        q: 1.1,
      });
      this._synthSweep({
        type: 'triangle',
        f0: 320 * j,
        f1: 180 * j,
        dur: 0.045,
        vol: 0.075 * s,
        lpf: 1200,
      });
    } else if (style === 'laser' || style === 'crystal' || style === 'quantum') {
      // Clean high-tech laser/crystal refine zip
      this._synthSweep({
        type: 'sine',
        f0: 640 * j,
        f1: 980 * j,
        dur: 0.05,
        vol: 0.075 * s,
        lpf: 2600,
      });
    } else {
      // Crisp industrial hydraulic stamp ("ka-tink!")
      this._synthSweep({
        type: 'triangle',
        f0: 250 * j,
        f1: 110 * j,
        dur: 0.04,
        vol: 0.09 * s,
        lpf: 900,
      });
      this._synthSweep({
        type: 'square',
        f0: 540 * j,
        f1: 420 * j,
        dur: 0.028,
        vol: 0.045 * s,
        lpf: 1800,
        delay: 0.015,
      });
    }

    if (isGolden) {
      this._synthSweep({
        type: 'triangle',
        f0: 1318.5,
        f1: 1568,
        dur: 0.09,
        vol: 0.1 * s,
        lpf: 3600,
        delay: 0.02,
      });
    }
  }

  // ---- 3. LASER BARRIERS & AETHER LASER SWEEPERS ----

  /**
   * Player bumps into a locked Zone Laser Barrier -> electric forcefield zap!
   */
  playBarrierZap() {
    const now = performance.now();
    if (now - this.lastBarrierTime < 320) return;
    this.lastBarrierTime = now;

    // Electric buzz + sharp forcefield reject snap
    this._synthSweep({
      type: 'sawtooth',
      f0: 195,
      f1: 130,
      dur: 0.11,
      vol: 0.15,
      lpf: 1450,
      attack: 0.002,
    });
    this._synthSweep({
      type: 'square',
      f0: 580,
      f1: 240,
      dur: 0.065,
      vol: 0.09,
      lpf: 2200,
      attack: 0.002,
    });
    this._synthNoise({
      dur: 0.055,
      vol: 0.08,
      freq: 2900,
      filterType: 'bandpass',
      q: 1.5,
    });
  }

  /**
   * Unlocking a Zone Gate -> laser barrier powers down cleanly + open chime!
   */
  playBarrierUnlock() {
    this.duckBgm(0.55, 0.45);
    this._synthSweep({
      type: 'sawtooth',
      f0: 620,
      f1: 110,
      dur: 0.24,
      vol: 0.14,
      lpf: 1900,
    });
    this._playChimeArp([523.25, 659.25, 783.99, 1046.5], 'triangle', 0.095, 0.055, 0.2, 3400);
  }

  /**
   * Aether Laser Sweeper proximity warning pulse (scales smoothly with distance).
   */
  playSweeperHum(volScale = 0.5) {
    if (volScale <= 0.06) return;
    const now = performance.now();
    if (now - this.lastSweeperTime < 260) return;
    this.lastSweeperTime = now;

    const s = Math.min(1, volScale);
    this._synthSweep({
      type: 'sawtooth',
      f0: 175 + s * 65,
      f1: 145 + s * 45,
      dur: 0.095,
      vol: 0.075 * s,
      lpf: 950 + s * 750,
      attack: 0.008,
    });
  }

  /**
   * Cleanly dashing through a Laser Sweeper ("NÉ LASER!").
   */
  playLaserDodge() {
    this._synthSweep({
      type: 'triangle',
      f0: 660,
      f1: 1320,
      dur: 0.095,
      vol: 0.13,
      lpf: 3400,
    });
  }

  /**
   * Getting clipped by a Laser Sweeper.
   */
  playLaserBurn() {
    this._synthSweep({
      type: 'sawtooth',
      f0: 420,
      f1: 110,
      dur: 0.15,
      vol: 0.18,
      lpf: 2100,
    });
    this._synthNoise({
      dur: 0.1,
      vol: 0.11,
      freq: 2400,
      filterType: 'bandpass',
      q: 1.2,
    });
  }

  // ---- 4. CORE GAMEPLAY & MAP MECHANIC SFX ----

  playCrit() {
    const now = performance.now();
    if (now - this.lastCritTime < 140) return;
    this.lastCritTime = now;
    this._playZzfx('critSpark', { volume: 0.88 });
  }

  playCollect(combo = 1) {
    const pitch = Math.min(1.28, 1.0 + (combo - 1) * 0.36);
    this._playZzfx('collect', { volume: 0.9, pitch });
  }

  playDeposit() {
    this._playZzfx('deposit', { volume: 0.85 });
  }

  playPadTick(progress = 0) {
    const pitch = 0.84 + Math.min(1, progress) * 0.82;
    this._playZzfx('padTick', { volume: 0.76, pitch, randomScale: 0.15 });
  }

  playUnlock() {
    this.duckBgm(0.6, 0.35);
    this._playZzfx('craft', { volume: 0.72 });
    this._playChimeArp([523.25, 659.25, 783.99, 1046.5], 'square', 0.085, 0.052, 0.18, 3400);
  }

  playLevelUp() {
    this.duckBgm(0.4, 0.5);
    this._playZzfx('collect', { volume: 0.9, pitch: 1.12 });
    this._playChimeArp([523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98], 'square', 0.09, 0.048, 0.22, 3600);
  }

  playCrateOpen() {
    this._playZzfx('crateBreak', { volume: 0.92 });
    this._playChimeArp([587.33, 880, 1174.66], 'triangle', 0.09, 0.045, 0.15, 3400);
  }

  playShrine() {
    this.duckBgm(0.48, 0.45);
    this._playChimeArp([440, 554.37, 659.25, 880, 1108.73, 1318.51], 'triangle', 0.095, 0.055, 0.24, 3600);
  }

  playBossEnrage() {
    this.duckBgm(0.35, 0.6);
    this._playZzfx('bossRoar', { volume: 0.96 });
  }

  playClone() {
    const now = performance.now();
    if (now - this.lastCloneTime < 120) return;
    this.lastCloneTime = now;
    this._playZzfx('cloneZap', { volume: 0.8 });
  }

  playSell(combo = 1) {
    const now = performance.now();
    if (now - this.lastSellTime < 85) return;
    if (now - this.lastSellTime > 650) this.sellStreak = 0;
    else this.sellStreak = (this.sellStreak + 1) % PENTA_SEMITONES.length;
    this.lastSellTime = now;

    const pitch = zzfxNote(PENTA_SEMITONES[this.sellStreak] * 0.4, 1) * Math.min(1.22, 0.98 + (combo - 1) * 0.22);
    this._playZzfx('sellCoin', { volume: 0.72, pitch });
  }

  playOverclock() {
    this.duckBgm(0.38, 0.5);
    this._playZzfx('overclock', { volume: 0.95 });
    this._playChimeArp([392, 523.25, 659.25, 783.99, 1046.5], 'sawtooth', 0.07, 0.04, 0.18, 3000);
  }

  playSatellite() {
    this._playChimeArp([880, 659.25, 987.77, 783.99], 'square', 0.072, 0.068, 0.16, 3000);
  }

  playDash() {
    this._playZzfx('dashWhoosh', { volume: 0.88 });
  }

  playEmp() {
    this.duckBgm(0.4, 0.42);
    this._playZzfx('empBlast', { volume: 0.96 });
  }

  playIceEmp() {
    this.duckBgm(0.38, 0.45);
    this._playZzfx('iceEmp', { volume: 0.96 });
    this._playZzfx('empBlast', { volume: 0.58, pitch: 1.25 });
  }

  playHyperbeam() {
    this.duckBgm(0.48, 0.4);
    this._playZzfx('hyperbeam', { volume: 0.92 });
  }

  playAlarm() {
    this._playZzfx('alarm', { volume: 0.82 });
  }

  playRogueExplode() {
    this._playZzfx('rogueBoom', { volume: 0.92 });
  }

  playContract() {
    this.duckBgm(0.55, 0.38);
    this._playChimeArp([440, 554.37, 659.25, 880, 1108.73], 'square', 0.085, 0.048, 0.18, 3400);
  }

  playHit() {
    this._playZzfx('playerHit', { volume: 0.92 });
  }

  playWarp() {
    this.duckBgm(0.45, 0.45);
    this._playZzfx('warp', { volume: 0.9 });
  }

  playCraft() {
    this._playZzfx('craft', { volume: 0.9 });
    this._playChimeArp([523.25, 783.99, 1046.5], 'triangle', 0.08, 0.045, 0.16, 3400);
  }

  playReboot() {
    this.duckBgm(0.32, 0.72);
    this._playZzfx('warp', { volume: 0.85, pitch: 0.85 });
    this._playChimeArp(
      [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.51],
      'square',
      0.09,
      0.055,
      0.26,
      3400
    );
  }

  playBoostPad() {
    this._playZzfx('boostPad', { volume: 0.92 });
  }

  playChainVein(step = 1) {
    const pitch = 0.95 + Math.min(3, step) * 0.16;
    this._playZzfx('chainStep', { volume: 0.92, pitch });
    if (step >= 3) {
      this.duckBgm(0.52, 0.38);
      this._playChimeArp([659.25, 783.99, 1046.5, 1318.51], 'square', 0.085, 0.042, 0.18, 3600);
    }
  }

  playBlizzard() {
    this.duckBgm(0.5, 0.45);
    this._playZzfx('blizzard', { volume: 0.9 });
  }

  playObeliskCharge() {
    const now = performance.now();
    if (now - this.lastObeliskTime < 180) return;
    this.lastObeliskTime = now;
    this._playZzfx('obeliskTick', { volume: 0.7 });
  }

  playObeliskComplete() {
    this.duckBgm(0.36, 0.58);
    this._playZzfx('overclock', { volume: 0.85, pitch: 1.14 });
    this._playChimeArp([587.33, 739.99, 880, 1174.66, 1479.98], 'triangle', 0.095, 0.055, 0.25, 3800);
  }

  playRelic(count = 1) {
    this.duckBgm(0.36, 0.58);
    this._playZzfx('collect', { volume: 0.95, pitch: 1.08 + count * 0.08 });
    const notes =
      count >= 3
        ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0]
        : [587.33, 739.99, 880.0, 1174.66];
    this._playChimeArp(notes, 'triangle', 0.095, 0.052, 0.24, 3800);
  }

  playUiClick() {
    this._playZzfx('uiClick', { volume: 0.75 });
  }

  playModalOpen() {
    this._playZzfx('uiOpen', { volume: 0.72 });
  }

  playModalClose() {
    this._playZzfx('uiClose', { volume: 0.68 });
  }

  playError() {
    this._playZzfx('uiError', { volume: 0.8 });
  }
}
