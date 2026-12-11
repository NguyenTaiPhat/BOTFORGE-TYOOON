// 16-bit 5-Channel Adaptive Chiptune Sequencer (Web Audio Lookahead Scheduler, zero drift)
// Implements multi-phrase anti-repetition, drum synthesis, adaptive intensity layers & biome filter sweeps.

const NOTE_FREQ = {
  C2: 65.41, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.5, G2: 98.0, Ab2: 103.83, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Ab5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51,
};

function parseNotes(str) {
  return str
    .trim()
    .split(/\s+/)
    .map((tok) => (tok === '.' || tok === 'R' ? 0 : NOTE_FREQ[tok] || 0));
}

function parseDrums(str) {
  return str.trim().split(/\s+/);
}

// 4 rich 64-step (4-bar A-B-C-D) biome tracks + secondary variation pass -> >30s before exact repeat!
export const BIOME_COMPOSITIONS = {
  terra: {
    name: 'Factory Horizon',
    bpm: 126,
    leadWave: 'square',
    leadLpf: 2500,
    leadGain: 0.11,
    echoSend: 0.14,
    // 64 eighth-note steps (4 full bars of 16)
    lead: parseNotes(
      'C5 . E5 G5 . E5 A5 G5 E5 . D5 E5 C5 . G4 . ' +
      'A4 . C5 E5 . D5 C5 B4 G4 . B4 D5 C5 . . . ' +
      'F5 . E5 D5 C5 . E5 G5 A5 . G5 E5 D5 . E5 G5 ' +
      'C5 . D5 E5 G5 . A5 G5 E5 . D5 B4 C5 . . .'
    ),
    leadAlt: parseNotes(
      'E5 . G5 C6 . G5 A5 G5 E5 . G5 A5 G5 . E5 . ' +
      'C5 . E5 A5 . G5 E5 D5 B4 . D5 G5 E5 . . . ' +
      'F5 . A5 G5 E5 . G5 C6 A5 . G5 F5 E5 . D5 C5 ' +
      'D5 . E5 G5 A5 . B5 G5 C6 . G5 E5 C5 . . .'
    ),
    arp: parseNotes(
      'C4 E4 G4 E4 C4 E4 G4 E4 A3 C4 E4 C4 A3 C4 E4 C4 ' +
      'F3 A3 C4 A3 F3 A3 C4 A3 G3 B3 D4 B3 G3 B3 D4 B3 ' +
      'F3 A3 C4 F4 E3 G3 C4 E4 D3 F3 A3 D4 G3 B3 D4 G4 ' +
      'C4 E4 G4 C5 G3 B3 D4 G4 A3 C4 E4 G4 C4 E4 G4 .'
    ),
    bass: parseNotes(
      'C3 . C3 . C3 . G2 . A2 . A2 . A2 . E2 . ' +
      'F2 . F2 . F2 . C3 . G2 . G2 . G2 . B2 . ' +
      'F2 . F2 . E2 . E2 . D2 . D2 . G2 . G2 . ' +
      'C3 . C3 . G2 . G2 . A2 . G2 . C3 . G2 .'
    ),
    drums: parseDrums(
      'K H S H K H S H K H S H K K S O ' +
      'K H S H K H S H K H S H K H S O'
    ),
    intensity: parseNotes(
      'C5 G5 E5 G5 C5 G5 E5 G5 A4 E5 C5 E5 A4 E5 C5 E5 ' +
      'F4 C5 A4 C5 F4 C5 A4 C5 G4 D5 B4 D5 G4 D5 B4 D5'
    ),
  },

  volcano: {
    name: 'Magma Foundry',
    bpm: 136,
    leadWave: 'sawtooth',
    leadLpf: 1950,
    leadGain: 0.1,
    echoSend: 0.12,
    lead: parseNotes(
      'E4 . E4 G4 F4 . E4 D4 E4 . G4 A4 G4 . F4 . ' +
      'E4 . B4 A4 G4 . F4 E4 D4 . F4 G4 E4 . . . ' +
      'A4 . A4 C5 B4 . A4 G4 F4 . G4 A4 G4 . E4 . ' +
      'B4 . A4 G4 F4 . E4 D4 E4 . G4 F4 E4 . . .'
    ),
    leadAlt: parseNotes(
      'E5 . E5 G5 F5 . E5 D5 E5 . B4 C5 B4 . A4 . ' +
      'G4 . B4 E5 D5 . C5 B4 A4 . B4 C5 B4 . . . ' +
      'C5 . B4 A4 G4 . A4 B4 A4 . G4 F4 E4 . G4 A4 ' +
      'B4 . C5 D5 B4 . A4 G4 F4 . D4 F4 E4 . . .'
    ),
    arp: parseNotes(
      'E3 B3 E4 B3 F3 C4 F4 C4 E3 B3 E4 B3 D3 A3 D4 A3 ' +
      'C3 G3 C4 G3 D3 A3 D4 A3 E3 B3 E4 B3 E3 B3 G3 B3 ' +
      'A3 E4 A4 E4 G3 D4 G4 D4 F3 C4 F4 C4 E3 B3 E4 B3 ' +
      'B2 F3 B3 F3 D3 A3 D4 A3 E3 B3 E4 B3 E3 . B2 .'
    ),
    bass: parseNotes(
      'E2 E2 . E2 F2 F2 . F2 E2 E2 . G2 D2 D2 . D2 ' +
      'C2 C2 . C2 D2 D2 . D2 E2 E2 . E2 E2 G2 F2 D2 ' +
      'A2 A2 . A2 G2 G2 . G2 F2 F2 . F2 E2 E2 . E2 ' +
      'B2 B2 . A2 G2 G2 . F2 E2 E2 . D2 E2 . B2 .'
    ),
    drums: parseDrums(
      'K H S K K H S H K H S K K K S O ' +
      'K K S H K H S K K H S K S K S O'
    ),
    intensity: parseNotes(
      'E5 B4 G4 B4 F5 C5 A4 C5 E5 B4 G4 B4 D5 A4 F4 A4 ' +
      'C5 G4 E4 G4 D5 A4 F4 A4 E5 B4 G4 B4 B4 F4 E4 B4'
    ),
  },

  cryo: {
    name: 'Nebula Drift',
    bpm: 108,
    leadWave: 'triangle',
    leadLpf: 3400,
    leadGain: 0.13,
    echoSend: 0.28,
    lead: parseNotes(
      'E5 . . G5 B5 . A5 G5 Fs5 . . D5 E5 . . . ' +
      'G5 . . A5 B5 . D6 B5 A5 . . G5 Fs5 . . . ' +
      'C6 . B5 A5 G5 . Fs5 E5 D5 . E5 Fs5 G5 . A5 . ' +
      'B5 . A5 G5 Fs5 . D5 Fs5 E5 . . . . . . .'
    ),
    leadAlt: parseNotes(
      'B5 . . A5 G5 . Fs5 E5 D5 . Fs5 A5 B5 . . . ' +
      'E6 . D6 B5 A5 . G5 Fs5 G5 . A5 B5 Fs5 . . . ' +
      'A5 . G5 Fs5 E5 . G5 B5 A5 . G5 Fs5 D5 . E5 . ' +
      'G5 . Fs5 E5 D5 . B4 D5 E5 . . . . . . .'
    ),
    arp: parseNotes(
      'E4 B4 E5 G5 E4 B4 E5 G5 D4 A4 D5 Fs5 D4 A4 D5 Fs5 ' +
      'C4 G4 C5 E5 C4 G4 C5 E5 B3 Fs4 B4 D5 B3 Fs4 B4 D5 ' +
      'A3 E4 A4 C5 G3 D4 G4 B4 Fs3 Cs4 Fs4 A4 G3 D4 G4 B4 ' +
      'C4 G4 B4 E5 D4 A4 D5 Fs5 E4 B4 E5 . E4 B4 . .'
    ),
    bass: parseNotes(
      'E2 . . . E2 . B2 . D2 . . . D2 . A2 . ' +
      'C2 . . . C2 . G2 . B2 . . . B2 . Fs2 . ' +
      'A2 . . . G2 . . . Fs2 . . . G2 . . . ' +
      'C3 . . . D3 . . . E2 . . . E2 . B2 .'
    ),
    drums: parseDrums(
      'K . H . . . S . K . H . H . S . ' +
      'K . H . K . S . . . H . K . S O'
    ),
    intensity: parseNotes(
      'E5 B5 G5 B5 E5 B5 G5 B5 D5 A5 Fs5 A5 D5 A5 Fs5 A5 ' +
      'C5 G5 E5 G5 C5 G5 E5 G5 B4 Fs5 D5 Fs5 B4 Fs5 D5 Fs5'
    ),
  },

  aether: {
    name: 'Citadel of Stars',
    bpm: 130,
    leadWave: 'square',
    leadLpf: 2800,
    leadGain: 0.11,
    echoSend: 0.22,
    lead: parseNotes(
      'D5 . Fs5 A5 . A5 B5 A5 Fs5 . E5 D5 E5 . A4 . ' +
      'B4 . D5 Fs5 . E5 D5 Cs5 D5 . Fs5 A5 B5 . . . ' +
      'D6 . Cs6 B5 A5 . Fs5 A5 G5 . Fs5 E5 Fs5 . A5 . ' +
      'B5 . A5 G5 Fs5 . E5 Cs5 D5 . A5 Fs5 D5 . . .'
    ),
    leadAlt: parseNotes(
      'A5 . B5 D6 . Cs6 B5 A5 Fs5 . A5 B5 A5 . Fs5 . ' +
      'G5 . Fs5 E5 D5 . E5 Fs5 E5 . Cs5 A4 B4 . . . ' +
      'B5 . A5 G5 Fs5 . D5 Fs5 E5 . G5 B5 A5 . Cs6 . ' +
      'D6 . Cs6 B5 A5 . Fs5 E5 D5 . . . . . . .'
    ),
    arp: parseNotes(
      'D4 Fs4 A4 D5 D4 Fs4 A4 D5 A3 Cs4 E4 A4 A3 Cs4 E4 A4 ' +
      'B3 D4 Fs4 B4 Fs3 A3 Cs4 Fs4 G3 B3 D4 G4 A3 Cs4 E4 A4 ' +
      'G3 B3 D4 G4 D4 Fs4 A4 D5 E3 G3 B3 E4 A3 Cs4 E4 A4 ' +
      'B3 D4 Fs4 B4 G3 B3 D4 G4 A3 Cs4 E4 A4 D4 Fs4 A4 .'
    ),
    bass: parseNotes(
      'D3 . D3 . D3 . A2 . A2 . A2 . A2 . E2 . ' +
      'B2 . B2 . Fs2 . Fs2 . G2 . G2 . A2 . A2 . ' +
      'G2 . G2 . D3 . D3 . E2 . E2 . A2 . A2 . ' +
      'B2 . B2 . G2 . G2 . A2 . A2 . D3 . A2 .'
    ),
    drums: parseDrums(
      'K H S H K H S H K H S H K K S O ' +
      'K H S H K K S H K H S K S H S O'
    ),
    intensity: parseNotes(
      'D5 A5 Fs5 A5 D5 A5 Fs5 A5 A4 E5 Cs5 E5 A4 E5 Cs5 E5 ' +
      'B4 Fs5 D5 Fs5 Fs4 Cs5 A4 Cs5 G4 D5 B4 D5 A4 E5 Cs5 E5'
    ),
  },
};

export class ChiptuneSequencer {
  constructor() {
    this.ctx = null;
    this.bgmBus = null;
    this.echoBus = null;
    this.noiseBuffer = null;

    this.biome = 'terra';
    this.running = false;
    this.stepIndex = 0;
    this.nextStepTime = 0;
    this.timerId = null;

    this.adaptive = {
      boss: false,
      raid: false,
      overclock: false,
      blizzard: false,
      brownout: false,
    };
  }

  attach(ctx, bgmBus, echoBus, noiseBuffer) {
    this.ctx = ctx;
    this.bgmBus = bgmBus;
    this.echoBus = echoBus;
    this.noiseBuffer = noiseBuffer;
  }

  setBiome(mapId) {
    const next = BIOME_COMPOSITIONS[mapId] ? mapId : 'terra';
    if (this.biome === next) return;
    this.biome = next;
    this.stepIndex = 0;
  }

  setAdaptive(state = {}) {
    this.adaptive.boss = !!state.boss;
    this.adaptive.raid = !!state.raid;
    this.adaptive.overclock = !!state.overclock;
    this.adaptive.blizzard = !!state.blizzard;
    this.adaptive.brownout = !!state.brownout;
  }

  start() {
    if (this.running || !this.ctx || !this.bgmBus) return;
    this.running = true;
    this.nextStepTime = this.ctx.currentTime + 0.06;
    this._scheduleLoop();
  }

  stop() {
    this.running = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  _scheduleLoop() {
    if (!this.running) return;
    if (!this.ctx || this.ctx.state !== 'running') {
      this.timerId = setTimeout(() => this._scheduleLoop(), 80);
      return;
    }

    // Clamp if tab woke up from long pause
    if (this.nextStepTime < this.ctx.currentTime - 0.25) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
    }

    const lookahead = 0.11;
    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      const comp = BIOME_COMPOSITIONS[this.biome] || BIOME_COMPOSITIONS.terra;
      const tempoMult = this.adaptive.overclock
        ? 1.09
        : this.adaptive.boss || this.adaptive.raid
          ? 1.05
          : this.adaptive.brownout
            ? 0.92
            : 1.0;
      const stepDur = 60 / (comp.bpm * tempoMult) / 2; // 8th-note steps

      this._scheduleStep(comp, this.stepIndex, this.nextStepTime, stepDur);
      this.stepIndex++;
      this.nextStepTime += stepDur;
    }

    this.timerId = setTimeout(() => this._scheduleLoop(), 25);
  }

  _scheduleStep(comp, step, time, stepDur) {
    const pass = Math.floor(step / 64) & 1; // Alternates main & alt lead every 64 steps (>30s cycle!)
    const idx64 = step % 64;
    const isIntense = this.adaptive.overclock || this.adaptive.boss || this.adaptive.raid;
    const muffleScale = this.adaptive.blizzard || this.adaptive.brownout ? 0.45 : 1.0;

    // Gentle timbral LPF sweep over 64 steps (prevents static ear fatigue)
    const sweep = 0.85 + 0.2 * Math.sin((idx64 / 64) * Math.PI * 2);

    // 1. LEAD MELODY (clean, crisp 16-bit chiptune — zero slapback echo!)
    const leadArr = pass === 1 && comp.leadAlt ? comp.leadAlt : comp.lead;
    const leadFreq = leadArr[idx64 % leadArr.length];
    if (leadFreq > 0) {
      this._playSynthNote(
        leadFreq,
        time,
        stepDur * 0.78,
        comp.leadWave,
        comp.leadGain * (isIntense ? 1.08 : 1.0),
        comp.leadLpf * sweep * muffleScale
      );
    }

    // 2. ARPEGGIO / HARMONY PAD (soft crisp background texture)
    const arpFreq = comp.arp[idx64 % comp.arp.length];
    if (arpFreq > 0) {
      this._playSynthNote(
        arpFreq,
        time,
        stepDur * 0.65,
        'triangle',
        0.048,
        1550 * sweep * muffleScale
      );
    }

    // 3. PUNCHY SUB BASS (felt foundation)
    const bassFreq = comp.bass[idx64 % comp.bass.length];
    if (bassFreq > 0) {
      this._playSynthNote(
        bassFreq,
        time,
        stepDur * 0.82,
        this.biome === 'volcano' ? 'sawtooth' : 'triangle',
        this.biome === 'volcano' ? 0.13 : 0.17,
        520 * muffleScale
      );
    }

    // 4. SYNTHESIZED DRUMS (Kick, Snare, Hi-Hat)
    const drumTok = comp.drums[step % comp.drums.length];
    if (drumTok === 'K') {
      this._playKick(time, isIntense ? 0.24 : 0.18);
    } else if (drumTok === 'S') {
      this._playSnare(time, isIntense ? 0.13 : 0.095, muffleScale);
    } else if (drumTok === 'H' || drumTok === 'O') {
      this._playHiHat(time, drumTok === 'O', isIntense ? 0.065 : 0.045, muffleScale);
    }

    // 5. ADAPTIVE INTENSITY LAYER (Activates dynamically during Overclock / Boss / Raid!)
    if (isIntense && comp.intensity) {
      const intFreq = comp.intensity[step % comp.intensity.length];
      if (intFreq > 0) {
        this._playSynthNote(
          intFreq,
          time,
          stepDur * 0.42,
          'square',
          0.046,
          2500 * muffleScale
        );
      }
      // Extra driving off-beat hi-hat pulse
      if (step % 2 === 1 && drumTok !== 'S') {
        this._playHiHat(time + stepDur * 0.5, false, 0.032, muffleScale);
      }
    }
  }

  _playSynthNote(freq, time, dur, wave, gainVal, lpfFreq) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(180, lpfFreq), time);
    filter.Q.setValueAtTime(0.7, time);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gainVal, time + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.03, dur));

    osc.connect(filter).connect(g).connect(this.bgmBus);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  _playKick(time, gainVal) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);

    osc.connect(g).connect(this.bgmBus);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  _playSnare(time, gainVal, muffleScale = 1) {
    const ctx = this.ctx;
    // Crisp bandpass noise burst
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1850 * muffleScale, time);
      bp.Q.setValueAtTime(0.9, time);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(gainVal, time);
      ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
      src.connect(bp).connect(ng).connect(this.bgmBus);
      src.start(time);
      src.stop(time + 0.12);
    }
    // Snare body snap
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, time);
    osc.frequency.exponentialRampToValueAtTime(110, time + 0.055);
    const og = ctx.createGain();
    og.gain.setValueAtTime(gainVal * 0.6, time);
    og.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);
    osc.connect(og).connect(this.bgmBus);
    osc.start(time);
    osc.stop(time + 0.08);
  }

  _playHiHat(time, open, gainVal, muffleScale = 1) {
    if (!this.noiseBuffer) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(Math.max(2500, 6800 * muffleScale), time);
    const dur = open ? 0.11 : 0.038;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(hp).connect(g).connect(this.bgmBus);
    src.start(time);
    src.stop(time + dur + 0.015);
  }
}
