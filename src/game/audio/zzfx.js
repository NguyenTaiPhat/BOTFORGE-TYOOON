/*
 * ZzFX - Zuper Zmall Zound Zynth v1.4.0 (ES Module Adaptation for BOTFORGE TYCOON)
 * Upstream: https://github.com/KilledByAPixel/ZzFX
 *
 * MIT License — Copyright (c) 2019 - Frank Force
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 */

export const ZZFX_DEFAULT_SAMPLE_RATE = 44100;

/**
 * Pure ZzFX v1.4.0 21-parameter PCM synthesizer (zero DOM / AudioContext dependency).
 * Parameter order:
 * [volume, randomness, frequency, attack, sustain, release, shape, shapeCurve,
 *  slide, deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, modulation,
 *  bitCrush, delay, sustainVolume, decay, tremolo, filter]
 */
export function buildZzfxSamples(
  volume = 1,
  randomness = 0.05,
  frequency = 220,
  attack = 0,
  sustain = 0,
  release = 0.1,
  shape = 0,
  shapeCurve = 1,
  slide = 0,
  deltaSlide = 0,
  pitchJump = 0,
  pitchJumpTime = 0,
  repeatTime = 0,
  noise = 0,
  modulation = 0,
  bitCrush = 0,
  delay = 0,
  sustainVolume = 1,
  decay = 0,
  tremolo = 0,
  filter = 0,
  sampleRate = ZZFX_DEFAULT_SAMPLE_RATE
) {
  const PI2 = Math.PI * 2;
  const abs = Math.abs;
  const sign = (v) => (v < 0 ? -1 : 1);

  let startSlide = (slide *= (500 * PI2) / sampleRate / sampleRate);
  let startFrequency = (frequency *=
    (1 + randomness * 2 * Math.random() - randomness) * (PI2 / sampleRate));
  let modOffset = 0;
  let repeat = 0;
  let crush = 0;
  let jump = 1;
  let t = 0;
  let i = 0;
  let s = 0;
  let f = 0;

  // Smooth Butterworth LP/HP filter (Q=0.707 prevents metallic resonant ringing!)
  const quality = 0.707;
  const w = (PI2 * abs(filter) * 2) / sampleRate;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / 2 / quality;
  const a0 = 1 + alpha;
  const a1 = (-2 * cos) / a0;
  const a2 = (1 - alpha) / a0;
  const b0 = (1 + sign(filter) * cos) / 2 / a0;
  const b1 = -(sign(filter) + cos) / a0;
  const b2 = b0;
  let x2 = 0;
  let x1 = 0;
  let y2 = 0;
  let y1 = 0;

  const minAttack = 9;
  attack = attack * sampleRate || minAttack;
  decay *= sampleRate;
  sustain *= sampleRate;
  release *= sampleRate;
  delay *= sampleRate;
  deltaSlide *= (500 * PI2) / sampleRate ** 3;
  modulation *= PI2 / sampleRate;
  pitchJump *= PI2 / sampleRate;
  pitchJumpTime *= sampleRate;
  repeatTime = (repeatTime * sampleRate) | 0;

  const length = (attack + decay + sustain + release + delay) | 0;
  const buf = new Float32Array(length > 0 ? length : 0);

  for (; i < length; buf[i++] = Math.max(-1, Math.min(1, s * volume))) {
    if (!(++crush % ((bitCrush * 100) | 0))) {
      s = shape
        ? shape > 1
          ? shape > 2
            ? shape > 3
              ? shape > 4
                ? (t / PI2) % 1 < shapeCurve / 2
                  ? 1
                  : -1 // 5: square duty
                : Math.sin(t ** 3) // 4: noise
              : Math.max(Math.min(Math.tan(t), 1), -1) // 3: tan
            : 1 - (((2 * t) / PI2) % 2 + 2) % 2 // 2: saw
          : 1 - 4 * abs(Math.round(t / PI2) - t / PI2) // 1: triangle
        : Math.sin(t); // 0: sin

      s =
        (repeatTime ? 1 - tremolo + tremolo * Math.sin((PI2 * i) / repeatTime) : 1) *
        (shape > 4 ? s : sign(s) * abs(s) ** shapeCurve) *
        (i < attack
          ? i / attack
          : i < attack + decay
            ? 1 - ((i - attack) / decay) * (1 - sustainVolume)
            : i < attack + decay + sustain
              ? sustainVolume
              : i < length - delay
                ? ((length - i - delay) / release) * sustainVolume
                : 0);

      s = delay
        ? s / 2 +
          (delay > i
            ? 0
            : (i < length - delay ? 1 : (length - i) / delay) * (buf[(i - delay) | 0] / 2 / (volume || 1)))
        : s;

      if (filter) {
        s = y1 = b2 * x2 + b1 * (x2 = x1) + b0 * (x1 = s) - a2 * y2 - a1 * (y2 = y1);
      }
    }

    f = (frequency += slide += deltaSlide) * Math.cos(modulation * modOffset++);
    t += f + f * noise * (((i * i * PI2) % 2) - 1);

    if (jump && ++jump > pitchJumpTime) {
      frequency += pitchJump;
      startFrequency += pitchJump;
      jump = 0;
    }

    if (repeatTime && !(++repeat % repeatTime)) {
      frequency = startFrequency;
      slide = startSlide;
      jump ||= 1;
    }
  }

  return buf;
}

export function zzfxNote(semitoneOffset = 0, rootFreq = 440) {
  return rootFreq * 2 ** (semitoneOffset / 12);
}

/**
 * Cached AudioBuffer bank for zero-GC, voice-capped ZzFX playback routed into a custom Web Audio Bus.
 */
export class ZzfxBank {
  constructor(presets = {}) {
    this.presets = presets;
    this._buffers = new Map();
    this._sampleRate = ZZFX_DEFAULT_SAMPLE_RATE;
    this.activeVoices = 0;
    this.maxVoices = 18;
  }

  _getBuffer(ctx, key) {
    if (this._buffers.has(key)) return this._buffers.get(key);
    const raw = this.presets[key];
    if (!raw) return null;

    // Cache deterministic base buffer (randomness applied at playbackRate for zero re-synth overhead!)
    const params = [...raw];
    const randAmount = params[1] != null ? params[1] : 0.05;
    params[1] = 0;
    const sr = ctx.sampleRate || this._sampleRate;
    const samples = buildZzfxSamples(
      params[0],
      params[1],
      params[2],
      params[3],
      params[4],
      params[5],
      params[6],
      params[7],
      params[8],
      params[9],
      params[10],
      params[11],
      params[12],
      params[13],
      params[14],
      params[15],
      params[16],
      params[17],
      params[18],
      params[19],
      params[20],
      sr
    );
    const buffer = ctx.createBuffer(1, Math.max(1, samples.length), sr);
    buffer.getChannelData(0).set(samples);
    const entry = { buffer, randomness: randAmount };
    this._buffers.set(key, entry);
    return entry;
  }

  play(ctx, destination, key, opts = {}) {
    if (!ctx || ctx.state !== 'running' || !destination) return null;
    if (this.activeVoices >= this.maxVoices) return null;

    const entry = this._getBuffer(ctx, key);
    if (!entry) return null;

    const {
      volume = 1.0,
      pitch = 1.0,
      randomScale = 1.0,
      pan = 0,
      delay = 0,
      echoNode = null,
      echoSend = 0,
    } = opts;

    const now = ctx.currentTime + Math.max(0, delay);
    const src = ctx.createBufferSource();
    src.buffer = entry.buffer;
    const jitter = entry.randomness * randomScale * (Math.random() * 2 - 1);
    src.playbackRate.setValueAtTime(Math.max(0.25, pitch * (1 + jitter)), now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, volume), now);

    if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      src.connect(panner).connect(gain);
    } else {
      src.connect(gain);
    }

    gain.connect(destination);

    if (echoNode && echoSend > 0) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(echoSend, now);
      gain.connect(send).connect(echoNode);
    }

    this.activeVoices++;
    src.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        src.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };

    src.start(now);
    return src;
  }

  clearCache() {
    this._buffers.clear();
  }
}
