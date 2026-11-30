// Lightweight Web Audio API synthesizer for ROAR Play & Win mini-games
class RoarGameSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private delaySend: GainNode | null = null;
  public muted = false;
  public masterVolume = 0.88;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.buildMasterBus(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private buildMasterBus(ctx: AudioContext) {
    try {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.004;
      comp.release.value = 0.16;

      const master = ctx.createGain();
      master.gain.value = this.masterVolume;

      // Subtle warm slapback room ambience so every chime & wooden clack feels alive
      const delay = ctx.createDelay(0.4);
      delay.delayTime.value = 0.115;
      const fb = ctx.createGain();
      fb.gain.value = 0.18;
      const damp = ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 2400;
      const wet = ctx.createGain();
      wet.gain.value = 0.16;

      delay.connect(damp);
      damp.connect(fb);
      fb.connect(delay);
      damp.connect(wet);
      wet.connect(comp);

      master.connect(comp);
      comp.connect(ctx.destination);

      this.compressor = comp;
      this.masterGain = master;
      this.delaySend = delay as unknown as GainNode;
    } catch {
      this.masterGain = null;
      this.compressor = null;
      this.delaySend = null;
    }
  }

  private getOutput(ctx: AudioContext): AudioNode {
    return this.masterGain || ctx.destination;
  }

  setVolume(vol: number) {
    this.masterVolume = Math.max(0.1, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.03);
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    // Smooth organic attack (avoids harsh click) + natural exponential tail
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.012, duration * 0.18));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    const out = this.getOutput(ctx);
    gain.connect(out);
    if (this.delaySend && duration >= 0.08) {
      gain.connect(this.delaySend as unknown as AudioNode);
    }
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  tick() {
    this.playTone(720, 0.04, 'triangle', 0.045);
  }

  flip() {
    this.playTone(520, 0.07, 'sine', 0.05);
  }

  match() {
    this.playTone(587.33, 0.09, 'sine', 0.07, 0);
    this.playTone(880, 0.14, 'sine', 0.07, 0.07);
  }

  catchGood() {
    this.playTone(660, 0.07, 'triangle', 0.06, 0);
    this.playTone(990, 0.11, 'triangle', 0.06, 0.05);
  }

  catchGolden() {
    this.playTone(784, 0.08, 'sine', 0.08, 0);
    this.playTone(1046.5, 0.09, 'sine', 0.08, 0.06);
    this.playTone(1318.5, 0.16, 'sine', 0.08, 0.12);
  }

  catchBad() {
    this.playTone(190, 0.16, 'sawtooth', 0.055, 0);
    this.playTone(135, 0.2, 'sawtooth', 0.055, 0.08);
  }

  rattle(intensity = 1) {
    // Realistic multi-stick hollow bamboo clatter inside a wooden lacquer cylinder
    const level = Math.max(0.55, Math.min(1.5, intensity));
    const clacks = level > 1.05 ? 6 : 4;
    for (let i = 0; i < clacks; i++) {
      const delay = i * 0.032 + Math.random() * 0.018;
      const woodFreq = 520 + Math.random() * 540;
      const hollowFreq = 1250 + Math.random() * 1100;
      // Hollow wood resonance tap
      this.playPitchSweep(
        woodFreq * 1.18,
        woodFreq * 0.72,
        0.042,
        'triangle',
        0.055 * level,
        delay
      );
      // Dry bamboo stick-on-stick transient click
      this.playNoiseBurst(0.024, hollowFreq, 'bandpass', 0.075 * level, delay, hollowFreq * 0.65);
    }
    // Subtle wooden cylinder body knock
    this.playPitchSweep(245, 138, 0.065, 'sine', 0.06 * level, 0.015);
  }

  bambooStickPop() {
    // Tactile bamboo stick sliding and popping cleanly out of the tube
    this.playNoiseBurst(0.08, 1650, 'bandpass', 0.055, 0, 2400);
    this.playPitchSweep(460, 740, 0.075, 'triangle', 0.07, 0.03);
    this.playTone(987.77, 0.09, 'sine', 0.05, 0.065);
  }

  fortuneReveal() {
    // Warm bronze temple singing bowl + Vietnamese pentatonic đàn tranh chime + parchment whisper
    this.playTone(293.66, 1.35, 'sine', 0.065, 0); // D4 singing bowl fundamental
    this.playTone(296.4, 1.25, 'sine', 0.038, 0.01); // warm shimmer beating overtone
    this.playTone(587.33, 0.85, 'sine', 0.045, 0.03); // D5 harmonic
    // Soft scroll unfurl rustle
    this.playNoiseBurst(0.18, 1900, 'bandpass', 0.032, 0.02, 900);
    // Chill pentatonic arpeggio (D4 -> F#4 -> A4 -> B4 -> D5 -> F#5)
    const pentatonic = [293.66, 369.99, 440.0, 493.88, 587.33, 739.99];
    pentatonic.forEach((freq, idx) => {
      this.playTone(
        freq,
        idx === pentatonic.length - 1 ? 0.95 : 0.42,
        idx % 2 === 0 ? 'triangle' : 'sine',
        0.055,
        0.08 + idx * 0.068
      );
    });
  }

  tarotShuffle() {
    // Soft linen/parchment card riffle
    for (let i = 0; i < 5; i++) {
      this.playNoiseBurst(0.03, 1400 + i * 240, 'bandpass', 0.045, i * 0.035, 950);
    }
    this.playTone(440, 0.14, 'sine', 0.035, 0.14);
  }

  tarotFlip() {
    // Crisp card turn + mystical highland chime
    this.playNoiseBurst(0.06, 2200, 'bandpass', 0.045, 0, 1200);
    this.playTone(523.25, 0.24, 'sine', 0.055, 0.03);
    this.playTone(783.99, 0.36, 'triangle', 0.05, 0.09);
    this.playTone(1046.5, 0.48, 'sine', 0.04, 0.16);
  }

  zenChime() {
    // Gentle chill temple wind-chime note
    const notes = [440, 523.25, 587.33, 659.25, 783.99];
    const base = notes[Math.floor(Math.random() * notes.length)];
    this.playTone(base, 0.95, 'sine', 0.032, 0);
    this.playTone(base * 1.5, 0.75, 'sine', 0.018, 0.06);
  }

  pickupBlock() {
    this.playPitchSweep(420, 690, 0.055, 'sine', 0.048, 0);
    this.playTone(880, 0.03, 'triangle', 0.025, 0.015);
  }

  blockSnap() {
    this.playTone(760, 0.024, 'sine', 0.022, 0);
  }

  placeBlock(cellCount = 3) {
    // Weighted tactile wooden/crystal click-thunk scaled by block mass
    const baseFreq = Math.max(140, 235 - cellCount * 10);
    this.playPitchSweep(baseFreq * 1.4, baseFreq * 0.65, 0.075, 'sine', 0.095, 0);
    this.playTone(540 + cellCount * 22, 0.045, 'triangle', 0.048, 0.01);
    this.playNoiseBurst(0.03, 1900, 'bandpass', 0.035, 0, 800);
  }

  clearLine(combo = 1, lineCount = 1) {
    // Rich escalating harmonic crystal shatter + sub-bass impact + chord shimmer
    const scaleStep = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];
    const base = scaleStep[Math.min(Math.max(combo - 1, 0), scaleStep.length - 1)];

    // Punchy sub-bass thump underneath
    this.playPitchSweep(135 + Math.min(lineCount, 4) * 18, 44, 0.22, 'sine', 0.11, 0);
    // Crisp crystal glass shatter sweep
    this.playNoiseBurst(0.14, 3400 + combo * 240, 'bandpass', 0.065, 0, 1100);

    // Rising sparkling marimba/bell triad
    this.playTone(base, 0.14, 'triangle', 0.085, 0);
    this.playTone(base * 1.25, 0.16, 'sine', 0.075, 0.04);
    this.playTone(base * 1.5, 0.22, 'triangle', 0.085, 0.08);
    if (lineCount >= 2 || combo >= 2) {
      this.playTone(base * 2, 0.28, 'sine', 0.075, 0.12);
    }
    if (lineCount >= 3 || combo >= 4) {
      this.playTone(base * 2.5, 0.34, 'triangle', 0.07, 0.16);
      this.playPitchSweep(180, 38, 0.36, 'sine', 0.13, 0.02);
    }
  }

  blockBombBlast() {
    // Cinema-grade 3x3 bomb shockwave detonation + crackle debris + golden ring!
    this.playPitchSweep(165, 28, 0.56, 'sine', 0.17, 0);
    this.playPitchSweep(260, 42, 0.42, 'sawtooth', 0.085, 0.01);
    this.playNoiseBurst(0.48, 1350, 'lowpass', 0.15, 0, 110);
    this.playNoiseBurst(0.26, 3600, 'bandpass', 0.09, 0.02, 520);
    [523.25, 783.99, 1046.5, 1567.98].forEach((f, idx) => {
      this.playTone(f, 0.24, 'triangle', 0.06, 0.07 + idx * 0.04);
    });
  }

  blockAllClear() {
    // Dazzling full-board clear celestial arpeggio + bass swell
    this.playPitchSweep(150, 36, 0.45, 'sine', 0.13, 0);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.32, idx % 2 === 0 ? 'triangle' : 'sine', 0.075, idx * 0.05);
    });
  }

  blockBombReady() {
    this.playTone(659.25, 0.09, 'sine', 0.06, 0);
    this.playTone(987.77, 0.12, 'triangle', 0.065, 0.05);
    this.playTone(1318.51, 0.18, 'sine', 0.07, 0.1);
  }

  gameOver() {
    this.playTone(330, 0.16, 'triangle', 0.06, 0);
    this.playTone(261.63, 0.22, 'triangle', 0.06, 0.12);
  }

  win() {
    this.playPitchSweep(155, 42, 0.34, 'sine', 0.13, 0);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === notes.length - 1 ? 0.55 : 0.22, 'triangle', 0.085, idx * 0.075);
      if (idx >= 3) {
        this.playTone(n * 1.5, 0.35, 'sine', 0.04, idx * 0.075 + 0.02);
      }
    });
    this.playNoiseBurst(0.32, 5200, 'highpass', 0.055, 0.36, 2200);
  }

  playClick() {
    this.flip();
  }

  playTick() {
    this.tick();
  }

  playCorrect() {
    this.match();
  }

  playWrong() {
    this.catchBad();
  }

  playWin() {
    this.win();
  }

  private lofiTimer: number | null = null;
  private lofiStep = 0;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  public lofiActive = false;

  cubeWhoosh(combo = 1) {
    const base = 440 + Math.min(combo, 10) * 42;
    this.playTone(base, 0.075, 'sine', 0.055, 0);
    this.playTone(base * 1.45, 0.11, 'triangle', 0.05, 0.03);
  }

  cubeWhooshChill(combo = 1) {
    // Soft warm marimba / wooden ceramic ASMR tap
    const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
    const freq = pentatonic[(combo - 1) % pentatonic.length] || 329.63;
    this.playTone(freq, 0.14, 'sine', 0.048, 0);
    this.playTone(freq * 2, 0.09, 'sine', 0.018, 0.02);
  }

  chillBell() {
    this.playTone(528, 0.65, 'sine', 0.06, 0);
    this.playTone(792, 0.55, 'sine', 0.04, 0.12);
    this.playTone(1056, 0.75, 'sine', 0.035, 0.25);
  }

  cubeBlocked() {
    this.playTone(170, 0.09, 'sawtooth', 0.045, 0);
    this.playTone(125, 0.11, 'triangle', 0.05, 0.04);
  }

  cubeSmash() {
    this.playTone(260, 0.08, 'square', 0.06, 0);
    this.playTone(740, 0.12, 'triangle', 0.06, 0.03);
  }

  cubeShuffle() {
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      this.playTone(f, 0.07, 'sine', 0.045, idx * 0.045);
    });
  }

  coinClink() {
    this.playTone(987.77, 0.08, 'sine', 0.055, 0);
    this.playTone(1318.51, 0.14, 'sine', 0.06, 0.055);
  }

  private playLofiChord() {
    if (!this.lofiActive || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Warm Rhodes café jazz progression: Cmaj9 -> Am9 -> Dm9 -> G13
    const chords = [
      [130.81, 261.63, 329.63, 392.0, 493.88, 587.33],
      [110.0, 220.0, 261.63, 329.63, 392.0, 493.88],
      [146.83, 293.66, 349.23, 440.0, 523.25, 659.25],
      [98.0, 246.94, 293.66, 349.23, 440.0, 659.25],
    ];
    const chord = chords[this.lofiStep % chords.length];
    const curStep = this.lofiStep;
    this.lofiStep += 1;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 2.2);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.036, now + 0.28);
    master.gain.exponentialRampToValueAtTime(0.0009, now + 2.35);

    filter.connect(master);
    master.connect(this.getOutput(ctx));

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.035);
      // Warm gentle analog tape detune
      osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 3.5, now);
      osc.connect(filter);
      osc.start(now + idx * 0.035);
      osc.stop(now + 2.45);
    });

    // Gentle Rhodes chime sparkle accent on beat 3
    const sparkle = chord[chord.length - 1] * (curStep % 2 === 0 ? 1 : 2);
    this.playTone(sparkle, 0.55, 'sine', 0.014, 1.15);
  }

  startLofi(): boolean {
    if (this.lofiActive) return true;
    const prevMuted = this.muted;
    if (prevMuted) this.muted = false;
    const ctx = this.ensureContext();
    if (!ctx) return false;

    this.lofiActive = true;
    this.lofiStep = 0;

    // Soft cafe rain / espresso ambient noise bed
    try {
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.4;
      }
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 680;
      filter.Q.value = 0.7;

      const nGain = ctx.createGain();
      nGain.gain.value = 0.015;

      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      src.start();
      this.noiseSource = src;
      this.noiseGain = nGain;
    } catch {
      // ignore noise fallback
    }

    this.playLofiChord();
    this.lofiTimer = window.setInterval(() => {
      this.playLofiChord();
    }, 2400);
    return true;
  }

  private dojoTimer: number | null = null;
  private dojoStep = 0;
  public dojoBgmActive = false;

  private playDojoBar() {
    if (!this.dojoBgmActive || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Energetic Japanese Hirajoshi pentatonic shamisen/koto + Taiko pulse (128 BPM 8th-note steps)
    const melody = [
      293.66, 0, 349.23, 440.0, 587.33, 0, 523.25, 440.0,
      392.0, 0, 440.0, 523.25, 440.0, 349.23, 293.66, 0,
    ];
    const stepMs = 195;
    const idx = this.dojoStep % melody.length;
    this.dojoStep += 1;

    const note = melody[idx];
    if (note > 0) {
      // Plucked shamisen string transient
      this.playTone(note, 0.16, 'triangle', 0.036, 0);
      this.playTone(note * 2, 0.07, 'sine', 0.015, 0);
    }

    // Taiko downbeats & hyoshigi woodblock accent
    if (idx % 4 === 0) {
      this.playPitchSweep(115, 42, 0.16, 'sine', 0.065, 0);
    } else if (idx % 4 === 2) {
      this.playNoiseBurst(0.035, 1900, 'bandpass', 0.025, 0, 1200);
    }
    if (idx === 14) {
      this.playTone(1240, 0.035, 'square', 0.018, stepMs / 2000);
    }
  }

  startDojoBgm(): boolean {
    if (this.dojoBgmActive) return true;
    if (this.lofiActive) this.stopLofi();
    if (this.muted) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.dojoBgmActive = true;
    this.dojoStep = 0;
    this.playDojoBar();
    this.dojoTimer = window.setInterval(() => {
      this.playDojoBar();
    }, 195);
    return true;
  }

  stopDojoBgm() {
    this.dojoBgmActive = false;
    if (this.dojoTimer !== null) {
      window.clearInterval(this.dojoTimer);
      this.dojoTimer = null;
    }
  }

  toggleDojoBgm(): boolean {
    if (this.dojoBgmActive) {
      this.stopDojoBgm();
      return false;
    }
    if (this.muted) {
      this.muted = false;
    }
    return this.startDojoBgm();
  }

  stopLofi() {
    this.lofiActive = false;
    if (this.lofiTimer !== null) {
      window.clearInterval(this.lofiTimer);
      this.lofiTimer = null;
    }
    if (this.noiseSource) {
      try {
        this.noiseSource.stop();
        this.noiseSource.disconnect();
      } catch {
        // ignore
      }
      this.noiseSource = null;
    }
    if (this.noiseGain) {
      try {
        this.noiseGain.disconnect();
      } catch {
        // ignore
      }
      this.noiseGain = null;
    }
  }

  cubeHover() {
    this.playTone(620, 0.025, 'sine', 0.022, 0);
    this.playTone(840, 0.02, 'triangle', 0.015, 0.012);
  }

  fireworkBurst(pitchOffset = 0) {
    const base = 680 + pitchOffset * 110;
    this.playTone(base, 0.06, 'sine', 0.055, 0);
    this.playTone(base * 1.4, 0.09, 'triangle', 0.065, 0.045);
    this.playTone(base * 1.85, 0.14, 'sine', 0.05, 0.09);
    this.playTone(base * 2.25, 0.18, 'triangle', 0.04, 0.13);
  }

  private playNoiseBurst(
    duration: number,
    filterFreq: number,
    filterType: BiquadFilterType = 'lowpass',
    gainVal = 0.09,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const sampleCount = Math.max(256, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, now);
      if (endFreq) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
      }

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutput(ctx));
      src.start(now);
      src.stop(now + duration + 0.02);
    } catch {
      // ignore audio node errors
    }
  }

  private playPitchSweep(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.01, duration * 0.15));
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.getOutput(ctx));
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  victoryFanfare() {
    // Triumphant commercial brass + sub timpani + sparkling chime fanfare + firework shimmer
    this.playPitchSweep(165, 38, 0.38, 'sine', 0.15, 0);
    this.playPitchSweep(190, 42, 0.42, 'sine', 0.16, 0.62);
    const seq: Array<[number, number, number, OscillatorType, number]> = [
      [523.25, 0.18, 0.0, 'triangle', 0.085],
      [659.25, 0.18, 0.09, 'triangle', 0.085],
      [783.99, 0.2, 0.18, 'triangle', 0.09],
      [1046.5, 0.38, 0.28, 'sawtooth', 0.055],
      [1046.5, 0.38, 0.28, 'triangle', 0.09],
      [880.0, 0.15, 0.48, 'sine', 0.07],
      [1046.5, 0.72, 0.62, 'triangle', 0.1],
      [1318.51, 0.72, 0.62, 'sine', 0.08],
      [1567.98, 0.76, 0.66, 'triangle', 0.065],
      [2093.0, 0.52, 0.74, 'sine', 0.05],
    ];
    for (const [f, d, delay, type, g] of seq) {
      this.playTone(f, d, type, g, delay);
    }
    this.playNoiseBurst(0.45, 5600, 'highpass', 0.06, 0.62, 2400);
  }

  candySwap() {
    this.playPitchSweep(420, 680, 0.085, 'sine', 0.045, 0);
    this.playTone(740, 0.055, 'triangle', 0.032, 0.025);
  }

  candyMatch(combo = 1) {
    // Lush rising pentatonic / Lydian bell cascade
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51];
    const base = notes[Math.min(Math.max(combo - 1, 0), notes.length - 1)];
    this.playTone(base, 0.14, 'sine', 0.062, 0);
    this.playTone(base * 1.25, 0.16, 'triangle', 0.052, 0.04);
    this.playTone(base * 1.5, 0.22, 'sine', 0.048, 0.08);
    if (combo >= 2) {
      this.playTone(base * 2, 0.26, 'sine', 0.038, 0.12);
    }
    if (combo >= 4) {
      this.playTone(base * 2.5, 0.3, 'triangle', 0.035, 0.16);
    }
  }

  candyBoom() {
    // Epic sub-bass boom + filtered impact blast + sugar crystal burst
    this.playPitchSweep(155, 34, 0.38, 'sine', 0.13, 0);
    this.playPitchSweep(240, 52, 0.26, 'triangle', 0.09, 0.01);
    this.playNoiseBurst(0.34, 980, 'lowpass', 0.11, 0, 140);
    this.playTone(587.33, 0.16, 'sine', 0.045, 0.06);
    this.playTone(880, 0.2, 'triangle', 0.04, 0.11);
  }

  thunderZap() {
    // High-voltage electric arc crackle + deep rolling thunder rumble
    this.playNoiseBurst(0.14, 3400, 'bandpass', 0.09, 0, 750);
    this.playPitchSweep(2150, 420, 0.15, 'sawtooth', 0.045, 0.01);
    this.playPitchSweep(1640, 290, 0.18, 'square', 0.03, 0.045);
    this.playPitchSweep(110, 38, 0.44, 'sine', 0.11, 0.04);
    this.playNoiseBurst(0.45, 360, 'lowpass', 0.095, 0.06, 95);
  }

  colorBombBlast() {
    // Cosmic prism sweep + resonant chord + sub drop
    this.playPitchSweep(170, 38, 0.42, 'sine', 0.12, 0);
    this.playNoiseBurst(0.32, 2200, 'bandpass', 0.07, 0.02, 420);
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, idx) => {
      this.playTone(f, 0.28, idx % 2 === 0 ? 'sine' : 'triangle', 0.055, idx * 0.035);
    });
  }

  stripedLaser() {
    // Classic Candy Crush Striped row/col sweep zip
    this.playPitchSweep(1480, 340, 0.19, 'sawtooth', 0.055, 0);
    this.playPitchSweep(980, 1960, 0.14, 'sine', 0.06, 0.02);
    this.playNoiseBurst(0.18, 2800, 'bandpass', 0.06, 0, 900);
  }

  wrappedDoubleBoom() {
    // Classic Wrapped Candy double pop-boom!
    this.playPitchSweep(180, 48, 0.18, 'sine', 0.11, 0);
    this.playNoiseBurst(0.16, 850, 'lowpass', 0.09, 0, 180);
    this.playPitchSweep(145, 32, 0.36, 'sine', 0.14, 0.16);
    this.playNoiseBurst(0.3, 1150, 'lowpass', 0.11, 0.16, 120);
    this.playTone(783.99, 0.18, 'triangle', 0.055, 0.2);
  }

  sugarCrushFanfare() {
    // Joyful celebratory Sugar Crush arpeggio + sparkle chimes
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.24, idx % 2 === 0 ? 'triangle' : 'sine', 0.065, idx * 0.055);
    });
  }

  hintChime() {
    this.playTone(880, 0.12, 'sine', 0.042, 0);
    this.playTone(1318.5, 0.18, 'sine', 0.042, 0.07);
  }

  ninjaWhoosh(speedRatio = 1) {
    // Crisp aerodynamic katana air-cut swoosh
    const clamped = Math.min(2.2, Math.max(0.6, speedRatio));
    this.playNoiseBurst(0.11, 1450 * clamped, 'bandpass', 0.055 * Math.min(1.4, clamped), 0, 420);
    this.playPitchSweep(620 * clamped, 240, 0.09, 'sine', 0.03, 0);
  }

  ninjaSlice(combo = 1, isCrit = false) {
    // Crisp wet fruit-splitting slash + melodic katana chime
    this.playNoiseBurst(0.085, 2900, 'highpass', 0.075, 0, 950);
    this.playPitchSweep(540, 175, 0.08, 'triangle', 0.075, 0);
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
    const note = scale[Math.min(Math.max(combo - 1, 0), scale.length - 1)];
    this.playTone(note, 0.14, 'sine', 0.055, 0.01);
    if (isCrit) {
      this.playTone(1567.98, 0.22, 'triangle', 0.07, 0.02);
      this.playTone(2093.0, 0.26, 'sine', 0.05, 0.06);
    }
  }

  ninjaComboBlitz(count = 3) {
    const base = count >= 5 ? 659.25 : 523.25;
    this.playTone(base, 0.12, 'triangle', 0.07, 0);
    this.playTone(base * 1.25, 0.14, 'triangle', 0.075, 0.045);
    this.playTone(base * 1.5, 0.18, 'sine', 0.08, 0.09);
    this.playTone(base * 2, 0.26, 'triangle', 0.075, 0.14);
  }

  ninjaFreeze() {
    [1318.5, 1567.98, 1760, 2093].forEach((f, idx) => {
      this.playTone(f, 0.28, 'sine', 0.05, idx * 0.045);
    });
    this.playNoiseBurst(0.24, 4200, 'highpass', 0.045, 0.02, 1800);
  }

  ninjaFrenzy() {
    this.playPitchSweep(220, 660, 0.24, 'sawtooth', 0.05, 0);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone(f, 0.18, 'triangle', 0.065, 0.06 + idx * 0.05);
    });
  }

  ninjaBomb() {
    // Cinematic sub-bass detonation + debris blast
    this.playPitchSweep(140, 26, 0.62, 'sine', 0.16, 0);
    this.playPitchSweep(220, 38, 0.48, 'sawtooth', 0.08, 0);
    this.playNoiseBurst(0.58, 1200, 'lowpass', 0.14, 0, 95);
    this.playNoiseBurst(0.32, 3200, 'bandpass', 0.08, 0.02, 380);
  }

  ninjaPomegranateHit(hits = 1) {
    const f = 320 + Math.min(hits, 24) * 38;
    this.playTone(f, 0.07, 'triangle', 0.075, 0);
    this.playNoiseBurst(0.055, 2200, 'bandpass', 0.06, 0, 800);
  }

  ninjaPomegranateBoom() {
    this.playPitchSweep(165, 32, 0.45, 'sine', 0.14, 0);
    this.playNoiseBurst(0.4, 1800, 'lowpass', 0.12, 0, 140);
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.playTone(f, 0.28, 'triangle', 0.07, 0.04 + i * 0.04);
    });
  }

  dojoGong() {
    // Authentic bronze temple gong + wooden hyoshigi clapper for Ready/Go transition
    this.playTone(130.81, 1.15, 'sine', 0.12, 0);
    this.playTone(196.0, 0.95, 'triangle', 0.055, 0.01);
    this.playTone(261.63, 0.85, 'sine', 0.04, 0.02);
    this.playNoiseBurst(0.06, 1650, 'bandpass', 0.06, 0, 900);
    this.playTone(1180, 0.045, 'square', 0.024, 0.02);
  }

  dojoScrollOpen() {
    this.playNoiseBurst(0.16, 2100, 'bandpass', 0.055, 0, 620);
    this.playTone(587.33, 0.14, 'sine', 0.045, 0.03);
    this.playTone(880.0, 0.2, 'triangle', 0.05, 0.09);
  }

  bombRaysPreBlast() {
    // Dramatic white light-ray surge right before bomb white-out
    this.playPitchSweep(180, 920, 0.36, 'sawtooth', 0.065, 0);
    this.playNoiseBurst(0.32, 3400, 'bandpass', 0.08, 0, 900);
  }

  mergeDrop() {
    this.playPitchSweep(280, 145, 0.08, 'sine', 0.06, 0);
  }

  mergePop(tier = 1) {
    const base = 340 + Math.min(tier, 9) * 65;
    this.playPitchSweep(base * 0.72, base * 1.4, 0.11, 'sine', 0.08, 0);
    this.playTone(base, 0.14, 'triangle', 0.07, 0.02);
    this.playTone(base * 1.5, 0.18, 'sine', 0.05, 0.06);
    if (tier >= 6) {
      this.playNoiseBurst(0.14, 2400, 'bandpass', 0.06, 0.02, 700);
      this.playTone(base * 2, 0.24, 'triangle', 0.055, 0.09);
    }
  }

  tileTap() {
    this.playTone(620, 0.045, 'triangle', 0.06, 0);
    this.playTone(940, 0.035, 'sine', 0.035, 0.015);
  }

  tileTripleClear(combo = 1) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const base = scale[Math.min(Math.max(combo - 1, 0), scale.length - 1)];
    this.playTone(base, 0.11, 'triangle', 0.07, 0);
    this.playTone(base * 1.25, 0.13, 'sine', 0.065, 0.045);
    this.playTone(base * 1.5, 0.2, 'triangle', 0.07, 0.09);
  }

  liquidPour(pitchIdx = 0) {
    const base = 420 + (pitchIdx % 6) * 55;
    this.playNoiseBurst(0.22, 1350, 'bandpass', 0.045, 0, 720);
    this.playPitchSweep(base, base * 1.48, 0.2, 'sine', 0.055, 0.02);
    this.playTone(base * 1.6, 0.1, 'sine', 0.04, 0.14);
  }

  tubeComplete() {
    this.playTone(987.77, 0.16, 'sine', 0.065, 0);
    this.playTone(1318.51, 0.24, 'triangle', 0.07, 0.07);
    this.playTone(1760.0, 0.3, 'sine', 0.05, 0.14);
  }

  baristaServe(combo = 1) {
    this.playTone(1318.51, 0.18, 'sine', 0.08, 0);
    this.playTone(1760.0, 0.22, 'triangle', 0.065, 0.06);
    if (combo >= 2) {
      this.playTone(2093.0, 0.26, 'sine', 0.06, 0.12);
    }
  }

  baristaWrong() {
    this.playNoiseBurst(0.18, 2200, 'highpass', 0.05, 0, 900);
    this.playTone(185, 0.18, 'sawtooth', 0.05, 0.02);
  }

  boltUnscrew() {
    this.playPitchSweep(460, 880, 0.09, 'triangle', 0.06, 0);
    this.playTone(1120, 0.05, 'sine', 0.04, 0.05);
  }

  boltScrewIn() {
    this.playPitchSweep(780, 380, 0.08, 'triangle', 0.06, 0);
    this.playTone(320, 0.06, 'sine', 0.05, 0.04);
  }

  woodFall() {
    this.playPitchSweep(190, 72, 0.18, 'triangle', 0.08, 0);
    this.playNoiseBurst(0.14, 720, 'lowpass', 0.075, 0.01, 200);
  }

  lattePour() {
    this.playNoiseBurst(0.08, 950, 'bandpass', 0.028, 0, 520);
    this.playTone(420, 0.06, 'sine', 0.022, 0);
  }

  roastCrack(intense = false) {
    this.playNoiseBurst(0.045, intense ? 3400 : 2500, 'highpass', intense ? 0.085 : 0.055, 0, 1100);
    this.playTone(intense ? 1280 : 940, 0.035, 'triangle', 0.045, 0);
  }

  roastDrop() {
    this.playNoiseBurst(0.28, 1800, 'bandpass', 0.075, 0, 420);
    this.playPitchSweep(360, 120, 0.22, 'triangle', 0.07, 0);
  }

  stackLand() {
    this.playPitchSweep(240, 120, 0.07, 'triangle', 0.07, 0);
    this.playTone(340, 0.05, 'sine', 0.04, 0.01);
  }

  stackPerfect(combo = 1) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const base = scale[Math.min(Math.max(combo - 1, 0), scale.length - 1)];
    this.playTone(base, 0.14, 'sine', 0.075, 0);
    this.playTone(base * 1.5, 0.18, 'triangle', 0.06, 0.045);
    if (combo >= 5) {
      this.playTone(base * 2, 0.25, 'sine', 0.065, 0.09);
    }
  }

  pinballFlipper() {
    this.playPitchSweep(180, 420, 0.055, 'triangle', 0.065, 0);
    this.playNoiseBurst(0.035, 1900, 'bandpass', 0.04, 0, 800);
  }

  pinballBumper(combo = 1) {
    const f = 480 + Math.min(combo, 8) * 75;
    this.playTone(f, 0.09, 'triangle', 0.08, 0);
    this.playTone(f * 1.5, 0.12, 'sine', 0.065, 0.025);
  }

  pinballLaunch() {
    this.playPitchSweep(160, 680, 0.22, 'sawtooth', 0.055, 0);
    this.playNoiseBurst(0.14, 1500, 'bandpass', 0.05, 0, 600);
  }

  dashJump() {
    this.playPitchSweep(260, 640, 0.12, 'sine', 0.065, 0);
  }

  dashSwitch() {
    this.playTone(460, 0.045, 'triangle', 0.04, 0);
  }

  wordKey() {
    this.playTone(540, 0.035, 'triangle', 0.045, 0);
  }

  wordWrong() {
    this.playTone(210, 0.12, 'sawtooth', 0.045, 0);
    this.playTone(170, 0.14, 'sawtooth', 0.04, 0.06);
  }

  // --- Realistic Arcade Audio Pack (Plinko, Claw, Coffee Jam, Scratch, Beat Tap) ---
  plinkoPinHit(row = 0, colOffset = 0) {
    // Warm marimba/xylophone harmonic pin ping ascending with depth
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
    const idx = Math.max(0, Math.min(pentatonic.length - 1, Math.floor(row * 0.75 + Math.abs(colOffset) * 0.5)));
    const freq = pentatonic[idx];
    this.playTone(freq, 0.09, 'triangle', 0.055, 0);
    this.playTone(freq * 2, 0.045, 'sine', 0.02, 0.005);
  }

  plinkoBucket(mult = 1) {
    if (mult >= 10) {
      // Huge jackpot bell cascade
      [783.99, 1046.5, 1318.51, 1567.98, 2093.0].forEach((f, i) => {
        this.playTone(f, 0.24, 'triangle', 0.08, i * 0.045);
      });
      this.playNoiseBurst(0.18, 3200, 'bandpass', 0.05, 0.02, 1200);
    } else if (mult >= 2) {
      this.playTone(659.25, 0.12, 'triangle', 0.07, 0);
      this.playTone(987.77, 0.18, 'sine', 0.075, 0.05);
    } else {
      this.playPitchSweep(280, 170, 0.09, 'triangle', 0.06, 0);
      this.playTone(440, 0.08, 'sine', 0.04, 0.02);
    }
  }

  clawServoStep() {
    this.playTone(145, 0.035, 'sawtooth', 0.018, 0);
    this.playNoiseBurst(0.025, 900, 'bandpass', 0.015, 0, 500);
  }

  clawClamp() {
    this.playPitchSweep(380, 160, 0.11, 'square', 0.045, 0);
    this.playNoiseBurst(0.07, 2200, 'bandpass', 0.055, 0.02, 800);
  }

  clawSlip() {
    this.playPitchSweep(460, 175, 0.22, 'triangle', 0.06, 0);
    this.playTone(150, 0.18, 'sine', 0.055, 0.08);
  }

  clawChuteDrop() {
    this.playPitchSweep(240, 95, 0.14, 'triangle', 0.07, 0);
    [659.25, 880, 1174.66, 1567.98].forEach((f, i) => {
      this.playTone(f, 0.2, 'triangle', 0.075, 0.08 + i * 0.055);
    });
  }

  truckHorn() {
    // Classic playful double car horn beep-beep!
    this.playTone(392, 0.09, 'sawtooth', 0.045, 0);
    this.playTone(493.88, 0.09, 'sawtooth', 0.035, 0);
    this.playTone(392, 0.11, 'sawtooth', 0.045, 0.12);
    this.playTone(493.88, 0.11, 'sawtooth', 0.035, 0.12);
  }

  truckDrive() {
    this.playPitchSweep(110, 220, 0.18, 'sawtooth', 0.035, 0);
    this.playNoiseBurst(0.16, 850, 'lowpass', 0.035, 0, 420);
  }

  passengerHop(idx = 0) {
    const scale = [523.25, 659.25, 783.99, 1046.5];
    const f = scale[idx % scale.length];
    this.playPitchSweep(f * 0.78, f * 1.12, 0.075, 'sine', 0.06, 0);
  }

  scratchFoil() {
    // Authentic crisp metallic latex coin-scratch rasp
    this.playNoiseBurst(0.055, 3600 + Math.random() * 900, 'bandpass', 0.042, 0, 1600);
  }

  beatKick() {
    this.playPitchSweep(145, 42, 0.14, 'sine', 0.11, 0);
    this.playNoiseBurst(0.025, 1800, 'lowpass', 0.035, 0, 320);
  }

  beatSnare() {
    this.playNoiseBurst(0.11, 2800, 'highpass', 0.06, 0, 950);
    this.playPitchSweep(220, 115, 0.08, 'triangle', 0.055, 0);
  }

  beatHat(open = false) {
    this.playNoiseBurst(open ? 0.1 : 0.035, 6500, 'highpass', open ? 0.032 : 0.022, 0, 4200);
  }

  beatBass(freq: number) {
    this.playTone(freq, 0.18, 'triangle', 0.065, 0);
  }

  beatNoteHit(lane: number, quality: 'perfect' | 'great' | 'good', combo = 1) {
    const laneNotes = [523.25, 659.25, 783.99, 1046.5];
    const base = laneNotes[lane % 4];
    const vol = quality === 'perfect' ? 0.08 : quality === 'great' ? 0.065 : 0.045;
    this.playTone(base, 0.13, 'triangle', vol, 0);
    if (quality === 'perfect') {
      this.playTone(base * 1.5, 0.16, 'sine', 0.045, 0.015);
      if (combo >= 10) {
        this.playTone(base * 2, 0.18, 'sine', 0.03, 0.03);
      }
    }
  }

  // --- Trending Arcade Pack (Bubble Pop, Brick Breaker, Flappy Eagle, Slither Bean, Knife Hit, Cut Bean) ---
  bubbleShoot() {
    this.playPitchSweep(280, 620, 0.08, 'sine', 0.06, 0);
    this.playTone(720, 0.04, 'triangle', 0.03, 0.015);
  }

  bubbleWallBounce() {
    this.playTone(460, 0.045, 'triangle', 0.045, 0);
  }

  bubblePop(chain = 1) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
    const base = scale[Math.min(Math.max(chain - 1, 0), scale.length - 1)];
    this.playPitchSweep(base * 0.78, base * 1.45, 0.075, 'sine', 0.075, 0);
    this.playTone(base, 0.1, 'triangle', 0.055, 0.015);
  }

  brickPaddle() {
    this.playPitchSweep(310, 490, 0.06, 'triangle', 0.065, 0);
  }

  brickBreak(combo = 1, isHard = false) {
    const base = 420 + Math.min(combo, 12) * 52;
    this.playTone(base, 0.09, isHard ? 'square' : 'triangle', 0.065, 0);
    this.playTone(base * 1.5, 0.1, 'sine', 0.045, 0.02);
    if (isHard) {
      this.playNoiseBurst(0.05, 2400, 'bandpass', 0.045, 0, 900);
    }
  }

  brickPowerup() {
    [587.33, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      this.playTone(f, 0.14, 'triangle', 0.065, i * 0.04);
    });
  }

  brickLaser() {
    this.playPitchSweep(1480, 420, 0.07, 'sawtooth', 0.035, 0);
  }

  eagleFlap() {
    this.playPitchSweep(240, 460, 0.085, 'sine', 0.06, 0);
    this.playNoiseBurst(0.05, 1200, 'bandpass', 0.025, 0, 450);
  }

  eagleScore() {
    this.playTone(880, 0.07, 'triangle', 0.06, 0);
    this.playTone(1318.51, 0.12, 'sine', 0.065, 0.045);
  }

  slitherEat(big = false) {
    const f = big ? 680 : 540 + Math.random() * 160;
    this.playPitchSweep(f * 0.85, f * 1.35, big ? 0.09 : 0.055, 'sine', big ? 0.07 : 0.042, 0);
  }

  slitherBoost() {
    this.playNoiseBurst(0.07, 1650, 'bandpass', 0.028, 0, 620);
  }

  knifeThrow() {
    this.playNoiseBurst(0.06, 2600, 'highpass', 0.045, 0, 900);
    this.playPitchSweep(780, 320, 0.06, 'sine', 0.04, 0);
  }

  knifeStick(combo = 1) {
    // Crisp solid oak thud + metallic blade twang
    this.playPitchSweep(180, 68, 0.08, 'triangle', 0.095, 0);
    this.playNoiseBurst(0.045, 1100, 'lowpass', 0.06, 0, 260);
    this.playTone(520 + Math.min(combo, 10) * 45, 0.055, 'sine', 0.035, 0.01);
  }

  knifeClash() {
    // Metallic clang ricochet!
    this.playTone(1480, 0.16, 'square', 0.055, 0);
    this.playTone(2120, 0.22, 'triangle', 0.05, 0.015);
    this.playNoiseBurst(0.14, 3800, 'highpass', 0.065, 0, 1200);
  }

  barrelShatter() {
    this.playPitchSweep(165, 36, 0.36, 'sine', 0.14, 0);
    this.playNoiseBurst(0.32, 1450, 'lowpass', 0.12, 0, 160);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.2, 'triangle', 0.07, 0.05 + i * 0.04);
    });
  }

  ropeSnip() {
    this.playNoiseBurst(0.065, 3200, 'bandpass', 0.06, 0, 1200);
    this.playPitchSweep(920, 360, 0.065, 'triangle', 0.05, 0);
  }

  airPuff() {
    this.playNoiseBurst(0.14, 1500, 'bandpass', 0.065, 0, 480);
    this.playPitchSweep(320, 140, 0.12, 'sine', 0.045, 0);
  }

  starCollect(idx = 1) {
    const notes = [659.25, 880.0, 1174.66];
    const base = notes[Math.min(Math.max(idx - 1, 0), 2)];
    this.playTone(base, 0.14, 'triangle', 0.075, 0);
    this.playTone(base * 1.5, 0.18, 'sine', 0.06, 0.04);
  }

  praiseChime(tier = 1) {
    const roots = [523.25, 587.33, 659.25, 783.99, 880.0];
    const r = roots[Math.min(Math.max(tier - 1, 0), roots.length - 1)];
    this.playTone(r, 0.14, 'triangle', 0.075, 0);
    this.playTone(r * 1.25, 0.16, 'sine', 0.07, 0.045);
    this.playTone(r * 1.5, 0.22, 'triangle', 0.08, 0.09);
    if (tier >= 3) {
      this.playTone(r * 2, 0.3, 'sine', 0.07, 0.14);
    }
  }

  lightningStrike() {
    // High-voltage electric snap + forked arc crackle + rolling thunder sub-rumble
    this.playNoiseBurst(0.14, 4200, 'highpass', 0.1, 0, 900);
    this.playPitchSweep(2400, 380, 0.14, 'sawtooth', 0.055, 0);
    this.playPitchSweep(1700, 260, 0.18, 'square', 0.035, 0.035);
    this.playPitchSweep(115, 34, 0.48, 'sine', 0.13, 0.04);
    this.playNoiseBurst(0.5, 380, 'lowpass', 0.11, 0.06, 85);
  }

  megaBombBlast() {
    // Deep cinematic explosion thump + crisp shrapnel crackle + golden resonant chime
    this.playPitchSweep(175, 26, 0.58, 'sine', 0.18, 0);
    this.playPitchSweep(280, 40, 0.42, 'sawtooth', 0.085, 0.01);
    this.playNoiseBurst(0.52, 1300, 'lowpass', 0.16, 0, 100);
    this.playNoiseBurst(0.28, 3600, 'bandpass', 0.09, 0.02, 520);
    this.playTone(783.99, 0.24, 'triangle', 0.06, 0.08);
    this.playTone(1046.5, 0.28, 'sine', 0.055, 0.12);
  }

  espressoSplash() {
    // Warm realistic liquid plop + porcelain cup clink
    this.playPitchSweep(290, 640, 0.09, 'sine', 0.075, 0);
    this.playNoiseBurst(0.14, 1800, 'bandpass', 0.06, 0.015, 650);
    this.playTone(1480, 0.14, 'sine', 0.05, 0.03);
    this.playTone(1980, 0.18, 'triangle', 0.04, 0.06);
  }

  // --- 5-Game Hot Trending Studio SFX & Custom Multi-Track BGM Sequencer ---
  private activeBgmTrack: string | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  getActiveBgmTrack(): string | null {
    return this.activeBgmTrack;
  }

  stopGameBgm() {
    this.activeBgmTrack = null;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private tickGameBgm(
    track:
      | 'zuma'
      | 'survivor'
      | 'helix'
      | 'miner'
      | 'archer'
      | 'mahjong'
      | 'motor'
      | 'chess'
      | 'fish'
      | 'tower'
      | 'billiards'
      | 'slingshot'
      | 'solitaire'
      | 'chessmaster'
      | 'tetris'
      | 'dragonflight'
  ) {
    if (this.muted || this.activeBgmTrack !== track) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const step = this.bgmStep % 16;
    const bar = Math.floor(this.bgmStep / 16) % 4;
    this.bgmStep += 1;

    if (track === 'billiards' || track === 'solitaire') {
      // Velvet Jazz Lounge & Upright Bass Groove (94 BPM)
      const bassWalk = [130.81, 146.83, 164.81, 196.0, 174.61, 164.81, 146.83, 123.47];
      const chords = [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 349.23],
      ];
      if (step % 4 === 0) {
        this.playTone(bassWalk[(bar * 2 + Math.floor(step / 8)) % bassWalk.length], 0.36, 'triangle', 0.044, 0);
      }
      if (step === 0 || step === 10) {
        chords[bar].forEach((f, idx) => this.playTone(f, 0.56, 'sine', 0.014, idx * 0.022));
      }
      if (step % 4 === 2) {
        this.playNoiseBurst(0.028, 5200, 'highpass', 0.012, 0, 2900);
      }
      return;
    }

    if (track === 'slingshot') {
      // Playful Highland Percussion & Plucked Acoustic March (120 BPM)
      const roots = [146.83, 164.81, 174.61, 196.0];
      const melody = [587.33, 0, 659.25, 783.99, 880, 0, 783.99, 659.25, 587.33, 0, 523.25, 587.33, 659.25, 0, 440, 0];
      if (step % 4 === 0) {
        this.playPitchSweep(130, 46, 0.12, 'sine', 0.06, 0);
        this.playTone(roots[bar], 0.2, 'triangle', 0.042, 0);
      } else if (step % 4 === 2) {
        this.playNoiseBurst(0.045, 2500, 'bandpass', 0.022, 0, 950);
      }
      const m = melody[step];
      if (m > 0) this.playTone(m, 0.14, 'triangle', 0.028, 0);
      return;
    }

    if (track === 'chessmaster') {
      // Noble Royal Chamber Strings & Harpsichord (84 BPM)
      const roots = [146.83, 130.81, 116.54, 130.81];
      const arp = [293.66, 349.23, 440.0, 587.33, 523.25, 440.0, 349.23, 440.0];
      if (step === 0 || step === 8) {
        this.playTone(roots[bar], 0.85, 'sine', 0.032, 0);
        this.playTone(roots[bar] * 1.5, 0.7, 'triangle', 0.016, 0.02);
      }
      if (step % 2 === 0) {
        const f = arp[(step / 2 + bar) % arp.length];
        this.playTone(f, 0.26, 'triangle', 0.02, 0);
      }
      return;
    }

    if (track === 'tetris') {
      // Iconic Neo-Classical Eastern European Synth-Marimba Groove (132 BPM)
      const lead = [659.25, 0, 493.88, 523.25, 587.33, 0, 523.25, 493.88, 440.0, 0, 440.0, 523.25, 659.25, 0, 587.33, 523.25];
      const bass = [164.81, 123.47, 110.0, 130.81];
      if (step % 4 === 0) {
        this.playPitchSweep(140, 44, 0.12, 'sine', 0.068, 0);
        this.playTone(bass[bar], 0.2, 'triangle', 0.044, 0);
      } else if (step % 4 === 2) {
        this.playNoiseBurst(0.055, 2900, 'highpass', 0.026, 0, 1100);
      }
      const n = lead[step];
      if (n > 0) {
        this.playTone(n, 0.14, 'triangle', 0.032, 0);
        this.playTone(n * 2, 0.06, 'sine', 0.01, 0.01);
      }
      return;
    }

    if (track === 'dragonflight') {
      // Heroic Imperial Dragon Synth-Orchestral Sky Raid (138 BPM)
      const bass = [146.83, 116.54, 130.81, 110.0];
      const heroic = [587.33, 587.33, 0, 698.46, 880.0, 0, 783.99, 698.46, 659.25, 0, 587.33, 523.25, 587.33, 0, 880.0, 0];
      this.playTone(bass[bar] * (step % 2 === 1 ? 2 : 1), 0.11, 'sawtooth', 0.022, 0);
      if (step % 4 === 0) {
        this.playPitchSweep(155, 40, 0.13, 'sine', 0.075, 0);
      } else if (step % 4 === 2) {
        this.playNoiseBurst(0.075, 2600, 'highpass', 0.03, 0, 1000);
      }
      const h = heroic[step];
      if (h > 0) {
        this.playTone(h, 0.15, 'triangle', 0.034, 0);
        this.playTone(h * 1.5, 0.09, 'sine', 0.012, 0.015);
      }
      return;
    }

    if (track === 'mahjong') {
      // Zen Guqin / Bamboo Kalimba Chill Pentatonic (96 BPM)
      const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
      const mel = [0, -1, 2, -1, 4, 5, 4, -1, 3, -1, 2, -1, 0, -1, 4, -1];
      const drones = [130.81, 146.83, 164.81, 130.81];
      if (step === 0 || step === 8) {
        this.playTone(drones[bar], 0.9, 'sine', 0.028, 0);
        this.playTone(drones[bar] * 1.5, 0.7, 'triangle', 0.015, 0.02);
      }
      const m = mel[step];
      if (m >= 0) {
        const f = scale[(m + (bar === 2 ? 1 : 0)) % scale.length];
        this.playTone(f, 0.34, 'triangle', 0.028, 0);
        this.playTone(f * 2, 0.14, 'sine', 0.01, 0.01);
      }
      return;
    }

    if (track === 'motor') {
      // Sunny Highland Acoustic Roadtrip Groove (126 BPM)
      const bass = [130.81, 164.81, 196.0, 146.83];
      const riff = [523.25, 0, 659.25, 587.33, 523.25, 0, 392.0, 440.0, 523.25, 0, 783.99, 659.25, 587.33, 523.25, 440.0, 0];
      if (step % 4 === 0) {
        this.playPitchSweep(125, 44, 0.13, 'sine', 0.068, 0);
        this.playTone(bass[bar], 0.24, 'triangle', 0.045, 0);
      } else if (step % 4 === 2) {
        this.playNoiseBurst(0.065, 2400, 'highpass', 0.028, 0, 900);
      } else {
        this.playNoiseBurst(0.022, 5600, 'highpass', 0.012, 0, 3200);
      }
      const n = riff[step];
      if (n > 0) {
        this.playTone(n, 0.15, 'triangle', 0.028, 0);
      }
      return;
    }

    if (track === 'chess') {
      // Cozy Coffeehouse Rhodes Jazz Lounge (92 BPM)
      const roots = [174.61, 164.81, 146.83, 196.0];
      const upper = [
        [349.23, 440.0, 523.25, 659.25],
        [329.63, 392.0, 493.88, 587.33],
        [293.66, 349.23, 440.0, 523.25],
        [392.0, 493.88, 587.33, 659.25],
      ];
      if (step === 0 || step === 10) {
        this.playTone(roots[bar], 0.72, 'sine', 0.032, 0);
        upper[bar].forEach((f, idx) => this.playTone(f, 0.52, 'sine', 0.015, idx * 0.025));
      } else if (step === 6 || step === 14) {
        const note = upper[bar][(bar + step) % upper[bar].length];
        this.playTone(note, 0.28, 'triangle', 0.02, 0);
      }
      if (step % 4 === 2) {
        this.playNoiseBurst(0.025, 4800, 'bandpass', 0.011, 0, 2600);
      }
      return;
    }

    if (track === 'fish') {
      // Tranquil Lakeside Kalimba & Gentle Ripples (86 BPM)
      const notes = [329.63, 392.0, 440.0, 523.25, 659.25, 783.99];
      const pat = [0, -1, -1, 2, -1, 4, -1, 3, 1, -1, -1, 3, -1, 5, -1, 4];
      if (step === 0) {
        this.playNoiseBurst(0.35, 920, 'bandpass', 0.016, 0, 460);
      }
      const p = pat[step];
      if (p >= 0) {
        const f = notes[(p + bar) % notes.length];
        this.playTone(f, 0.48, 'sine', 0.026, 0);
        this.playTone(f * 2, 0.2, 'sine', 0.008, 0.02);
      }
      return;
    }

    if (track === 'tower') {
      // Heroic Highland Strategy March & Percussion (124 BPM)
      const bass = [146.83, 130.81, 116.54, 130.81];
      const brass = [293.66, 0, 440.0, 440.0, 523.25, 0, 440.0, 392.0, 349.23, 0, 392.0, 440.0, 587.33, 0, 523.25, 0];
      if (step % 4 === 0) {
        this.playPitchSweep(135, 42, 0.14, 'sine', 0.072, 0);
        this.playTone(bass[bar], 0.22, 'triangle', 0.046, 0);
      } else if (step % 4 === 2) {
        this.playNoiseBurst(0.055, 2200, 'bandpass', 0.028, 0, 900);
      }
      const b = brass[step];
      if (b > 0) {
        this.playTone(b, 0.18, 'triangle', 0.032, 0);
        this.playTone(b * 1.5, 0.12, 'sine', 0.012, 0.01);
      }
      return;
    }

    if (track === 'zuma') {
      // Tribal Temple Marimba + Conga + Deep Bass Groove (116 BPM)
      const scale = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 659.25];
      const pattern = [0, -1, 2, 3, 5, -1, 3, 2, 4, -1, 3, 2, 0, 2, 3, -1];
      const bassRoots = [146.83, 146.83, 174.61, 130.81];
      if (step % 4 === 0) {
        this.playPitchSweep(120, 46, 0.14, 'sine', 0.065, 0);
        this.playTone(bassRoots[bar], 0.22, 'triangle', 0.048, 0);
      } else if (step % 4 === 2) {
        this.playPitchSweep(240, 165, 0.06, 'triangle', 0.032, 0);
      } else if (step % 2 === 1) {
        this.playNoiseBurst(0.025, 4200, 'highpass', 0.014, 0, 2600);
      }
      const pIdx = pattern[step];
      if (pIdx >= 0) {
        const f = scale[(pIdx + (bar === 2 ? 1 : 0)) % scale.length];
        this.playTone(f, 0.14, 'triangle', 0.034, 0);
        this.playTone(f * 2, 0.06, 'sine', 0.012, 0.006);
      }
      return;
    }

    if (track === 'survivor') {
      // High-Energy Synthwave Action Hero Pulse (134 BPM)
      const bassBars = [110.0, 87.31, 98.0, 82.41];
      const leadSeq = [
        [440, 0, 523.25, 0, 659.25, 587.33, 523.25, 440, 659.25, 0, 783.99, 659.25, 587.33, 0, 523.25, 0],
        [349.23, 0, 440, 0, 523.25, 493.88, 440, 392, 523.25, 0, 659.25, 587.33, 523.25, 0, 440, 0],
      ];
      const bassF = bassBars[bar] * (step % 2 === 1 ? 2 : 1);
      this.playTone(bassF, 0.11, 'sawtooth', 0.024, 0);
      if (step % 4 === 0) {
        this.playPitchSweep(140, 40, 0.13, 'sine', 0.075, 0);
      } else if (step % 4 === 2) {
        this.playNoiseBurst(0.08, 2400, 'highpass', 0.032, 0, 900);
      } else {
        this.playNoiseBurst(0.022, 6800, 'highpass', 0.014, 0, 4200);
      }
      const leadF = leadSeq[bar % 2][step];
      if (leadF > 0) {
        this.playTone(leadF, 0.13, 'triangle', 0.03, 0);
        this.playTone(leadF * 1.5, 0.08, 'sine', 0.01, 0.01);
      }
      return;
    }

    if (track === 'helix') {
      // Upbeat Tropical House Marimba Bounce (122 BPM)
      const chords = [
        [261.63, 329.63, 392.0],
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63],
        [196.0, 246.94, 293.66],
      ];
      const mel = [523.25, 0, 659.25, 783.99, 0, 659.25, 587.33, 0, 523.25, 0, 783.99, 880.0, 783.99, 0, 659.25, 0];
      if (step % 4 === 0) {
        this.playPitchSweep(130, 44, 0.12, 'sine', 0.068, 0);
      }
      if (step === 0 || step === 6 || step === 10) {
        chords[bar].forEach((f) => this.playTone(f, 0.24, 'sine', 0.016, 0));
      }
      if (step % 4 === 2) {
        this.playNoiseBurst(0.03, 5600, 'highpass', 0.016, 0, 3200);
      }
      const m = mel[step];
      if (m > 0) {
        this.playTone(m, 0.12, 'triangle', 0.03, 0);
      }
      return;
    }

    if (track === 'miner') {
      // Cheerful Highland Acoustic Folk / Banjo-Marimba Adventure (114 BPM)
      const bassLine = [196.0, 146.83, 196.0, 146.83, 130.81, 196.0, 146.83, 196.0];
      const banjo = [392, 493.88, 587.33, 493.88, 659.25, 587.33, 493.88, 392, 523.25, 440, 587.33, 659.25, 587.33, 493.88, 440, 392];
      if (step % 2 === 0) {
        this.playTone(bassLine[(Math.floor(step / 2) + bar * 2) % bassLine.length], 0.16, 'triangle', 0.044, 0);
      } else {
        this.playNoiseBurst(0.025, 3200, 'bandpass', 0.016, 0, 1400);
      }
      if (step % 4 === 0) {
        this.playPitchSweep(110, 48, 0.11, 'sine', 0.045, 0);
      }
      const bNote = banjo[step];
      if (bNote && (step % 2 === 0 || step % 3 === 1)) {
        this.playTone(bNote, 0.11, 'triangle', 0.03, 0);
        this.playTone(bNote * 2, 0.05, 'sine', 0.01, 0.005);
      }
      return;
    }

    if (track === 'archer') {
      // Cinematic Highland Celtic Flute & Adventure Strings (118 BPM)
      const roots = [220.0, 196.0, 174.61, 196.0];
      const flute = [440, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25, 440, 392, 440, 0, 523.25, 493.88, 440, 0];
      if (step === 0 || step === 8) {
        const r = roots[bar];
        this.playTone(r, 0.55, 'triangle', 0.03, 0);
        this.playTone(r * 1.5, 0.5, 'sine', 0.02, 0.02);
      }
      if (step % 4 === 0) {
        this.playPitchSweep(105, 42, 0.14, 'sine', 0.055, 0);
      } else if (step % 4 === 2) {
        this.playNoiseBurst(0.03, 2100, 'bandpass', 0.02, 0, 900);
      }
      const fl = flute[step];
      if (fl > 0) {
        this.playTone(fl, 0.18, 'sine', 0.032, 0);
        this.playTone(fl * 2, 0.08, 'sine', 0.008, 0.015);
      }
    }
  }

  startGameBgm(
    track:
      | 'zuma'
      | 'survivor'
      | 'helix'
      | 'miner'
      | 'archer'
      | 'mahjong'
      | 'motor'
      | 'chess'
      | 'fish'
      | 'tower'
      | 'billiards'
      | 'slingshot'
      | 'solitaire'
      | 'chessmaster'
      | 'tetris'
      | 'dragonflight'
  ): boolean {
    if (this.activeBgmTrack === track) return true;
    this.stopLofi();
    this.stopDojoBgm();
    this.stopGameBgm();
    if (this.muted) this.muted = false;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.activeBgmTrack = track;
    this.bgmStep = 0;
    const stepMsMap: Record<typeof track, number> = {
      zuma: 155,
      survivor: 118,
      helix: 135,
      miner: 155,
      archer: 150,
      mahjong: 210,
      motor: 138,
      chess: 215,
      fish: 235,
      tower: 145,
      billiards: 195,
      slingshot: 145,
      solitaire: 205,
      chessmaster: 230,
      tetris: 122,
      dragonflight: 115,
    };
    this.tickGameBgm(track);
    this.bgmTimer = window.setInterval(() => {
      this.tickGameBgm(track);
    }, stepMsMap[track]);
    return true;
  }

  toggleGameBgm(
    track:
      | 'zuma'
      | 'survivor'
      | 'helix'
      | 'miner'
      | 'archer'
      | 'mahjong'
      | 'motor'
      | 'chess'
      | 'fish'
      | 'tower'
      | 'billiards'
      | 'slingshot'
      | 'solitaire'
      | 'chessmaster'
      | 'tetris'
      | 'dragonflight'
  ): boolean {
    if (this.activeBgmTrack === track) {
      this.stopGameBgm();
      return false;
    }
    return this.startGameBgm(track);
  }

  // Zuma Temple SFX
  zumaShoot() {
    this.playPitchSweep(340, 720, 0.075, 'triangle', 0.065, 0);
    this.playNoiseBurst(0.04, 1800, 'bandpass', 0.03, 0, 650);
  }

  zumaSwap() {
    this.playTone(580, 0.045, 'sine', 0.04, 0);
    this.playTone(760, 0.055, 'triangle', 0.04, 0.025);
  }

  zumaInsert() {
    this.playTone(420, 0.045, 'triangle', 0.055, 0);
    this.playNoiseBurst(0.028, 1500, 'bandpass', 0.025, 0, 700);
  }

  zumaChain(combo = 1) {
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
    const base = notes[Math.min(Math.max(combo - 1, 0), notes.length - 1)];
    this.playPitchSweep(base * 0.85, base * 1.3, 0.09, 'sine', 0.075, 0);
    this.playTone(base, 0.14, 'triangle', 0.07, 0.02);
    this.playTone(base * 1.5, 0.18, 'sine', 0.06, 0.055);
  }

  // Survivor Arena SFX
  survivorShot() {
    this.playPitchSweep(980, 360, 0.055, 'triangle', 0.035, 0);
  }

  survivorHit() {
    this.playNoiseBurst(0.035, 1800, 'bandpass', 0.038, 0, 520);
    this.playTone(260, 0.04, 'square', 0.025, 0);
  }

  survivorGem(combo = 1) {
    const f = 680 + Math.min(combo, 12) * 48;
    this.playTone(f, 0.065, 'sine', 0.045, 0);
    this.playTone(f * 1.5, 0.075, 'triangle', 0.03, 0.02);
  }

  survivorLevelUp() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
      this.playTone(f, 0.2, idx % 2 === 0 ? 'triangle' : 'sine', 0.075, idx * 0.055);
    });
  }

  // Helix Drop SFX
  helixBounce() {
    this.playPitchSweep(230, 510, 0.09, 'sine', 0.07, 0);
    this.playTone(340, 0.05, 'triangle', 0.04, 0.01);
  }

  helixDropFloor(streak = 1) {
    const f = 440 + Math.min(streak, 10) * 65;
    this.playPitchSweep(f * 0.8, f * 1.25, 0.08, 'triangle', 0.065, 0);
  }

  helixSmash() {
    this.playPitchSweep(170, 38, 0.28, 'sine', 0.13, 0);
    this.playNoiseBurst(0.22, 2600, 'bandpass', 0.09, 0, 520);
    this.playTone(783.99, 0.14, 'triangle', 0.06, 0.03);
  }

  // Gold Miner SFX
  minerLaunch() {
    this.playPitchSweep(420, 210, 0.09, 'triangle', 0.06, 0);
    this.playNoiseBurst(0.05, 1900, 'bandpass', 0.035, 0, 800);
  }

  minerGrab(kind: 'gold' | 'diamond' | 'rock' | 'tnt' | 'bag') {
    if (kind === 'diamond') {
      [1046.5, 1318.51, 1567.98].forEach((f, i) => this.playTone(f, 0.14, 'sine', 0.07, i * 0.04));
    } else if (kind === 'gold' || kind === 'bag') {
      this.playTone(659.25, 0.11, 'triangle', 0.07, 0);
      this.playTone(987.77, 0.15, 'sine', 0.065, 0.045);
    } else if (kind === 'tnt') {
      this.megaBombBlast();
    } else {
      this.playPitchSweep(165, 78, 0.12, 'triangle', 0.08, 0);
    }
  }

  minerCashIn() {
    this.playTone(783.99, 0.09, 'triangle', 0.07, 0);
    this.playTone(1046.5, 0.12, 'sine', 0.075, 0.05);
    this.playTone(1318.51, 0.18, 'triangle', 0.075, 0.1);
  }

  // Archer Duel SFX
  archerDraw() {
    this.playPitchSweep(190, 290, 0.08, 'triangle', 0.032, 0);
  }

  archerRelease() {
    this.playNoiseBurst(0.07, 2900, 'highpass', 0.055, 0, 950);
    this.playPitchSweep(640, 210, 0.09, 'triangle', 0.065, 0);
  }

  archerHit(bullseye = false) {
    this.playPitchSweep(240, 95, 0.08, 'triangle', 0.085, 0);
    if (bullseye) {
      [880, 1174.66, 1567.98].forEach((f, i) => this.playTone(f, 0.16, 'triangle', 0.075, i * 0.045));
    } else {
      this.playTone(540, 0.09, 'sine', 0.05, 0.01);
    }
  }

  // --- New 5-Game Hot Trending Organic Studio SFX Pack ---
  mahjongSelect() {
    // Crisp bamboo / ivory tile tap
    this.playPitchSweep(940, 620, 0.045, 'triangle', 0.065, 0);
    this.playNoiseBurst(0.022, 3400, 'bandpass', 0.04, 0, 1400);
  }

  mahjongMatch(combo = 1) {
    // Authentic dual bamboo tile clack + rising Zen pentatonic chime
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const base = scale[Math.min(Math.max(combo - 1, 0), scale.length - 1)];
    this.playNoiseBurst(0.032, 3100, 'bandpass', 0.055, 0, 1200);
    this.playTone(base, 0.18, 'triangle', 0.075, 0.01);
    this.playTone(base * 1.5, 0.24, 'sine', 0.06, 0.055);
    if (combo >= 3) {
      this.playTone(base * 2, 0.3, 'sine', 0.05, 0.1);
    }
  }

  motorRev() {
    this.playPitchSweep(95, 165, 0.09, 'sawtooth', 0.026, 0);
    this.playNoiseBurst(0.06, 620, 'lowpass', 0.025, 0, 260);
  }

  motorFlip() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.16, 'triangle', 0.07, i * 0.04);
    });
  }

  motorFuel() {
    this.playPitchSweep(360, 740, 0.14, 'sine', 0.075, 0);
    this.playTone(987.77, 0.18, 'triangle', 0.065, 0.07);
  }

  gomokuStone(isPlayer = true) {
    // Warm wooden Goban board resonance + crisp ceramic stone click
    const base = isPlayer ? 410 : 345;
    this.playPitchSweep(base * 1.35, base * 0.65, 0.065, 'triangle', 0.09, 0);
    this.playNoiseBurst(0.028, 2200, 'bandpass', 0.045, 0, 800);
    this.playTone(base * 2.1, 0.04, 'sine', 0.03, 0.01);
  }

  fishCast() {
    this.playNoiseBurst(0.14, 2400, 'bandpass', 0.048, 0, 720);
    this.playPitchSweep(540, 220, 0.14, 'sine', 0.05, 0);
  }

  fishSplash() {
    this.playNoiseBurst(0.24, 1550, 'bandpass', 0.075, 0, 420);
    this.playPitchSweep(460, 175, 0.16, 'sine', 0.07, 0.02);
    this.playTone(720, 0.08, 'sine', 0.04, 0.06);
  }

  fishBite() {
    this.playTone(783.99, 0.08, 'triangle', 0.08, 0);
    this.playTone(1046.5, 0.12, 'sine', 0.085, 0.06);
    this.playNoiseBurst(0.09, 1900, 'bandpass', 0.05, 0.02, 700);
  }

  fishCatch(rare = false) {
    const notes = rare ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.playTone(f, 0.22, 'triangle', 0.075, i * 0.05));
    if (rare) this.playNoiseBurst(0.24, 4800, 'highpass', 0.045, 0.15, 2200);
  }

  towerPlace() {
    this.playPitchSweep(240, 480, 0.09, 'triangle', 0.075, 0);
    this.playTone(659.25, 0.12, 'sine', 0.065, 0.04);
  }

  towerShoot(kind: 'espresso' | 'coldbrew' | 'phin' | 'matcha') {
    if (kind === 'espresso') {
      this.playPitchSweep(820, 380, 0.05, 'triangle', 0.04, 0);
    } else if (kind === 'coldbrew') {
      this.playTone(1180, 0.09, 'sine', 0.045, 0);
      this.playNoiseBurst(0.06, 3600, 'highpass', 0.03, 0, 1400);
    } else if (kind === 'phin') {
      this.playPitchSweep(190, 52, 0.18, 'sine', 0.095, 0);
      this.playNoiseBurst(0.14, 1100, 'lowpass', 0.075, 0.01, 220);
    } else {
      this.playPitchSweep(1420, 620, 0.09, 'sawtooth', 0.035, 0);
      this.playTone(1760, 0.08, 'sine', 0.035, 0.01);
    }
  }

  // --- 6 Flagship Blockbuster Games Studio SFX Pack ---
  // 1. Royal Coffee Billiards
  billiardCueHit(power = 0.7) {
    const p = Math.min(1.2, Math.max(0.25, power));
    this.playPitchSweep(260 + p * 120, 95, 0.065, 'triangle', 0.085 * p, 0);
    this.playNoiseBurst(0.032, 2200, 'bandpass', 0.055 * p, 0, 850);
    this.playTone(980, 0.028, 'sine', 0.025 * p, 0.005);
  }

  billiardBallClack(intensity = 0.7) {
    // Authentic phenolic-resin ivory ball impact click
    const p = Math.min(1.2, Math.max(0.18, intensity));
    this.playNoiseBurst(0.018, 4600, 'bandpass', 0.075 * p, 0, 2100);
    this.playTone(2480, 0.024, 'triangle', 0.065 * p, 0);
    this.playTone(3720, 0.016, 'sine', 0.035 * p, 0.003);
  }

  billiardRailBounce(intensity = 0.6) {
    const p = Math.min(1, Math.max(0.2, intensity));
    this.playPitchSweep(155, 68, 0.075, 'sine', 0.07 * p, 0);
    this.playNoiseBurst(0.03, 720, 'lowpass', 0.04 * p, 0, 220);
  }

  billiardPocket(isEightBall = false) {
    // Leather pocket drop rattle + triumphant chime
    this.playPitchSweep(240, 85, 0.14, 'triangle', 0.09, 0);
    this.playNoiseBurst(0.12, 1100, 'lowpass', 0.07, 0.02, 260);
    if (isEightBall) {
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        this.playTone(f, 0.24, 'triangle', 0.08, 0.06 + i * 0.045);
      });
    } else {
      this.playTone(659.25, 0.14, 'triangle', 0.065, 0.06);
      this.playTone(987.77, 0.18, 'sine', 0.065, 0.11);
    }
  }

  // 2. Highland Slingshot Siege
  slingshotStretch() {
    this.playPitchSweep(140, 210, 0.07, 'triangle', 0.03, 0);
  }

  slingshotLaunch(isDragon = false) {
    this.playPitchSweep(190, 560, 0.15, 'triangle', 0.085, 0);
    this.playNoiseBurst(0.12, 1800, 'bandpass', 0.06, 0, 620);
    if (isDragon) {
      this.playPitchSweep(420, 140, 0.28, 'sawtooth', 0.06, 0.04);
      this.playTone(880, 0.18, 'triangle', 0.06, 0.05);
    }
  }

  slingshotSkill() {
    this.playPitchSweep(540, 1320, 0.14, 'sawtooth', 0.055, 0);
    this.playTone(1046.5, 0.16, 'triangle', 0.07, 0.02);
  }

  slingshotMaterialBreak(mat: 'wood' | 'glass' | 'stone' | 'tnt') {
    if (mat === 'tnt') {
      this.megaBombBlast();
    } else if (mat === 'glass') {
      this.playNoiseBurst(0.14, 5400, 'highpass', 0.075, 0, 2600);
      this.playTone(2340, 0.09, 'sine', 0.05, 0);
      this.playTone(3120, 0.11, 'triangle', 0.04, 0.02);
    } else if (mat === 'stone') {
      this.playPitchSweep(150, 48, 0.18, 'triangle', 0.1, 0);
      this.playNoiseBurst(0.16, 980, 'lowpass', 0.09, 0, 180);
    } else {
      this.playPitchSweep(260, 95, 0.11, 'triangle', 0.085, 0);
      this.playNoiseBurst(0.09, 1750, 'bandpass', 0.07, 0, 520);
    }
  }

  // 3. Grand Coffee Solitaire
  cardDeal() {
    this.playNoiseBurst(0.045, 3400, 'bandpass', 0.048, 0, 1400);
    this.playPitchSweep(460, 260, 0.04, 'sine', 0.032, 0);
  }

  cardSnap(toFoundation = false, rank = 1) {
    this.playNoiseBurst(0.035, 2900, 'bandpass', 0.052, 0, 1200);
    if (toFoundation) {
      const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
      const f = notes[Math.min(notes.length - 1, Math.max(0, rank - 1))];
      this.playTone(f, 0.15, 'triangle', 0.07, 0.01);
      this.playTone(f * 1.5, 0.2, 'sine', 0.055, 0.05);
    } else {
      this.playTone(420, 0.045, 'triangle', 0.045, 0);
    }
  }

  // 4. Grandmaster Coffee Chess
  chessMove(isPlayer = true) {
    const f = isPlayer ? 240 : 195;
    this.playPitchSweep(f * 1.4, f * 0.52, 0.085, 'triangle', 0.095, 0);
    this.playNoiseBurst(0.038, 1450, 'lowpass', 0.055, 0, 380);
  }

  chessCapture() {
    this.playPitchSweep(310, 82, 0.11, 'triangle', 0.11, 0);
    this.playNoiseBurst(0.065, 2100, 'bandpass', 0.08, 0, 620);
    this.playTone(587.33, 0.11, 'sine', 0.05, 0.025);
  }

  chessCheck() {
    this.playTone(783.99, 0.16, 'triangle', 0.08, 0);
    this.playTone(1046.5, 0.24, 'sine', 0.08, 0.07);
    this.playTone(1567.98, 0.28, 'triangle', 0.06, 0.14);
  }

  // 5. Imperial Coffee Tetrix
  tetrisMove() {
    this.playTone(360, 0.028, 'triangle', 0.035, 0);
  }

  tetrisRotate() {
    this.playPitchSweep(460, 680, 0.05, 'sine', 0.048, 0);
  }

  tetrisDrop() {
    this.playPitchSweep(175, 58, 0.095, 'triangle', 0.1, 0);
    this.playNoiseBurst(0.045, 1300, 'lowpass', 0.06, 0, 260);
  }

  tetrisLineClear(lines = 1, combo = 1) {
    const base = lines >= 4 ? 659.25 : 523.25 + Math.min(combo, 6) * 45;
    const steps = lines >= 4 ? [1, 1.25, 1.5, 2, 2.5] : lines >= 2 ? [1, 1.25, 1.5, 2] : [1, 1.25, 1.5];
    steps.forEach((mult, idx) => {
      this.playTone(base * mult, lines >= 4 ? 0.28 : 0.18, idx % 2 === 0 ? 'triangle' : 'sine', 0.078, idx * 0.045);
    });
    if (lines >= 4) {
      this.playPitchSweep(150, 36, 0.34, 'sine', 0.13, 0);
      this.playNoiseBurst(0.26, 3800, 'highpass', 0.065, 0.03, 1400);
    }
  }

  // 6. Imperial Dragon Sky Raid
  dragonPlasma(overdrive = false) {
    this.playPitchSweep(overdrive ? 1520 : 1140, overdrive ? 460 : 380, 0.06, overdrive ? 'sawtooth' : 'triangle', overdrive ? 0.042 : 0.032, 0);
  }

  dragonHit() {
    this.playNoiseBurst(0.03, 2100, 'bandpass', 0.035, 0, 700);
    this.playTone(310, 0.035, 'square', 0.022, 0);
  }

  dragonPowerup() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      this.playTone(f, 0.15, 'triangle', 0.072, i * 0.038);
    });
  }

  dragonBossWarning() {
    this.playPitchSweep(280, 140, 0.32, 'sawtooth', 0.07, 0);
    this.playPitchSweep(280, 140, 0.32, 'sawtooth', 0.07, 0.36);
  }

  referralCelebrate() {
    [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51].forEach((f, idx) => {
      this.playTone(f, 0.26, idx % 2 === 0 ? 'triangle' : 'sine', 0.075, idx * 0.055);
    });
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopGameBgm();
      this.stopLofi();
    }
  }

  playFail() {
    this.gameOver();
  }

  coin() {
    this.coinClink();
  }

  reward() {
    this.catchGolden();
  }

  stageClear() {
    this.victoryFanfare();
  }

  toggleLofi(): boolean {
    if (this.lofiActive) {
      this.stopLofi();
      return false;
    }
    this.stopGameBgm();
    return this.startLofi();
  }
}

export const gameSound = new RoarGameSoundEngine();

