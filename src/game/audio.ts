/**
 * Lush Procedural Web Audio Studio Engine.
 * Composes an uplifting copyright-free neoclassical/ambient progression tuned cleanly
 * to the player's chosen resonant frequency (default 432 Hz, selectable 396-852 Hz),
 * paired with authentic footsteps, birdsong, hearth fire crackle, water lapping,
 * cathedral reverb, voice-speech ducking, and temporal portal sweeps.
 */

export type FootstepSurface = 'stone' | 'grass' | 'wood' | 'ice';

export interface EnvironmentMix {
  outdoor: number;
  fireNear: number;
  waterNear: number;
}

export class HarmonicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;

  private padOscs: Array<{ osc: OscillatorNode; ratio: number }> = [];
  private noiseBuffer: AudioBuffer | null = null;

  private waterGain: GainNode | null = null;
  private fireBedGain: GainNode | null = null;

  private isMuted = false;
  private initialized = false;
  private currentBlend = 0;

  private baseFrequency = 432;
  private musicVolume = 0.72;
  private sfxVolume = 0.78;
  private voiceDucking = false;
  private envMix: EnvironmentMix = { outdoor: 1, fireNear: 0, waterNear: 0 };

  private seqTimer: number | null = null;
  private natureTimer: number | null = null;
  private stepIdx = 0;

  // Lush 4-bar Lydian/Major-9th neoclassical chord progression (just ratios relative to root)
  private readonly chordProgression: number[][] = [
    [0.5, 1.0, 1.25, 1.5, 1.875, 2.25], // I maj9
    [0.45, 0.9375, 1.125, 1.5, 1.875, 2.25], // V / VII
    [0.4167, 0.8333, 1.0, 1.25, 1.5, 1.875], // vi m9
    [0.3333, 0.6667, 1.0, 1.25, 1.5, 2.0], // IV maj7
  ];

  // Expressive gentle pentatonic-lydian melody multipliers
  private readonly melodyPattern: number[] = [
    1.5, 1.875, 2.0, 2.25, 1.5, 1.25, 1.5, 1.875,
    1.5, 2.0, 2.25, 2.5, 2.25, 1.875, 1.5, 1.25,
    1.0, 1.5, 1.875, 2.0, 1.875, 1.5, 1.25, 1.5,
    1.25, 1.5, 2.0, 1.875, 1.5, 1.125, 1.0, 1.5,
  ];

  public init(): void {
    if (this.initialized) {
      this.resume();
      return;
    }
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.isMuted ? 0 : 0.68;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Soft master limiter/compressor prevents clipping while keeping warm fullness
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.01;
      comp.release.value = 0.25;
      comp.connect(master);

      // Smooth stereo warm hall impulse response
      const convolver = ctx.createConvolver();
      const rate = ctx.sampleRate;
      const len = Math.floor(rate * 3.1);
      const irBuffer = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = irBuffer.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.pow(1 - t, 2.35) * (1 - Math.exp(-t * 50));
          data[i] = (Math.random() * 2 - 1) * env * 0.42;
        }
      }
      convolver.buffer = irBuffer;

      const reverbWet = ctx.createGain();
      reverbWet.gain.value = 0.42;
      convolver.connect(reverbWet);
      reverbWet.connect(comp);

      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.65;
      reverbSend.connect(convolver);
      this.reverbSend = reverbSend;

      // Music Bus (volume * voice ducking)
      const musicDuckGain = ctx.createGain();
      musicDuckGain.gain.value = this.voiceDucking ? 0.28 : 1.0;
      musicDuckGain.connect(comp);
      musicDuckGain.connect(reverbSend);
      this.musicDuckGain = musicDuckGain;

      const musicBus = ctx.createGain();
      musicBus.gain.value = this.musicVolume;
      musicBus.connect(musicDuckGain);
      this.musicBus = musicBus;

      // SFX & Nature Bus
      const sfxBus = ctx.createGain();
      sfxBus.gain.value = this.sfxVolume;
      sfxBus.connect(comp);
      this.sfxBus = sfxBus;

      // Reusable Pink/Brown Noise Buffer for Nature Wind, Fire, Water & Footsteps
      const noiseLen = rate * 4;
      const nBuf = ctx.createBuffer(1, noiseLen, rate);
      const out = nBuf.getChannelData(0);
      let b0 = 0,
        b1 = 0,
        b2 = 0;
      for (let i = 0; i < noiseLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        out[i] = (b0 + b1 + b2 + white * 0.02) * 0.45;
      }
      this.noiseBuffer = nBuf;

      // Warm harmonic strings/velvet pad synchronized to baseFrequency
      this.createPadVoice(ctx, musicBus, 0.25, 'sine', 0.085, 0.07);
      this.createPadVoice(ctx, musicBus, 0.5, 'triangle', 0.055, 0.09);
      this.createPadVoice(ctx, musicBus, 0.75, 'sine', 0.045, 0.06);
      this.createPadVoice(ctx, musicBus, 1.0, 'sine', 0.028, 0.11);

      // Gentle courtyard breeze & sparkling pool water bed
      const waterSrc = ctx.createBufferSource();
      waterSrc.buffer = nBuf;
      waterSrc.loop = true;
      const waterFilt = ctx.createBiquadFilter();
      waterFilt.type = 'bandpass';
      waterFilt.frequency.value = 640;
      waterFilt.Q.value = 0.65;
      const waterGain = ctx.createGain();
      waterGain.gain.value = 0.04;
      waterSrc.connect(waterFilt);
      waterFilt.connect(waterGain);
      waterGain.connect(sfxBus);
      waterSrc.start();
      this.waterGain = waterGain;

      // Warm low campfire hearth bed
      const fireSrc = ctx.createBufferSource();
      fireSrc.buffer = nBuf;
      fireSrc.loop = true;
      const fireFilt = ctx.createBiquadFilter();
      fireFilt.type = 'lowpass';
      fireFilt.frequency.value = 280;
      const fireBedGain = ctx.createGain();
      fireBedGain.gain.value = 0;
      fireSrc.connect(fireFilt);
      fireFilt.connect(fireBedGain);
      fireBedGain.connect(sfxBus);
      fireSrc.start();
      this.fireBedGain = fireBedGain;

      this.startSequencers();
      this.initialized = true;
    } catch {
      // AudioContext blocked or unavailable
    }
  }

  private createPadVoice(
    ctx: AudioContext,
    dest: AudioNode,
    ratio: number,
    type: OscillatorType,
    level: number,
    lfoRate: number
  ): void {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = this.baseFrequency * ratio;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.baseFrequency * ratio * 2.4;

    const gain = ctx.createGain();
    gain.gain.value = level;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = lfoRate;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = level * 0.28;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start();

    this.padOscs.push({ osc, ratio });
  }

  private startSequencers(): void {
    if (this.seqTimer !== null) window.clearInterval(this.seqTimer);
    if (this.natureTimer !== null) window.clearInterval(this.natureTimer);

    // Melodic Felt Piano / Harp + Kalimba Arpeggio Loop (every 560ms ~ 107 BPM gentle 8ths)
    this.seqTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicBus || this.isMuted || this.ctx.state !== 'running') return;
      const step = this.stepIdx % 32;
      const chordIdx = Math.floor(step / 8);
      const chord = this.chordProgression[chordIdx];
      const root = this.baseFrequency * 0.5;

      // On downbeat of each bar, sound warm felt-piano bass + chord root
      if (step % 8 === 0) {
        this.playFeltNote(root * chord[0], 0.14, 3.8);
        this.playFeltNote(root * chord[1], 0.1, 3.2);
      }

      // Rolling warm harp arpeggio
      const arpNote = chord[step % chord.length];
      this.playFeltNote(root * arpNote, 0.085, 2.2);

      // Gentle singing melody bell note on musical beats
      if (step % 2 === 0 || step % 7 === 3) {
        const melFreq = root * this.melodyPattern[step];
        const shimmerBoost = this.currentBlend > 0.5 ? 1.15 : 1.0;
        this.playKalimbaNote(melFreq, 0.068 * shimmerBoost, 2.4);
      }

      this.stepIdx++;
    }, 560);

    // Realistic Outdoor Avian Birdsong & Campfire Ember Crackle Loop
    this.natureTimer = window.setInterval(() => {
      if (!this.ctx || !this.sfxBus || this.isMuted || this.ctx.state !== 'running') return;

      if (this.envMix.outdoor > 0.35 && Math.random() < 0.48) {
        this.playSongbirdPhrase();
      }

      if (this.envMix.fireNear > 0.08) {
        const count = this.envMix.fireNear > 0.5 ? 3 : 1;
        for (let i = 0; i < count; i++) {
          if (Math.random() < 0.65) {
            this.playFireCrackle(i * 0.18 + Math.random() * 0.14, this.envMix.fireNear);
          }
        }
      }
    }, 900);
  }

  private playFeltNote(freq: number, peak: number, duration: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq * 2, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 3.4, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 1.1), now + duration * 0.8);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.028);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const subGain = ctx.createGain();
    subGain.gain.value = 0.18;

    osc.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(env);
    env.connect(this.musicBus);

    osc.start(now);
    sub.start(now);
    osc.stop(now + duration + 0.1);
    sub.stop(now + duration + 0.1);
  }

  private playKalimbaNote(freq: number, peak: number, duration: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + duration + 0.08);
  }

  private playSongbirdPhrase(): void {
    if (!this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 2);
    const basePitch = 2100 + Math.random() * 1400;

    for (let i = 0; i < notes; i++) {
      const start = now + i * (0.11 + Math.random() * 0.07);
      const dur = 0.09 + Math.random() * 0.06;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const f0 = basePitch * (1 + i * 0.14);
      const f1 = f0 * (Math.random() > 0.4 ? 1.28 : 0.82);
      osc.frequency.setValueAtTime(f0, start);
      osc.frequency.exponentialRampToValueAtTime(f1, start + dur);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.032, start + 0.016);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(env);
      env.connect(this.sfxBus);
      if (this.reverbSend) env.connect(this.reverbSend);
      osc.start(start);
      osc.stop(start + dur + 0.04);
    }
  }

  private playFireCrackle(offsetSec: number, intensity: number): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + offsetSec;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2600 + Math.random() * 2800;
    hp.Q.value = 3.2;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(0.055 * intensity, start + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, start + 0.038);

    src.connect(hp);
    hp.connect(env);
    env.connect(this.sfxBus);
    src.start(start, Math.random() * 2, 0.06);
  }

  public playFootstep(surface: FootstepSurface, sprinting: boolean): void {
    this.init();
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const vol = sprinting ? 0.16 : 0.11;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    if (surface === 'stone') {
      filter.type = 'bandpass';
      filter.frequency.value = 880 + Math.random() * 220;
      filter.Q.value = 1.6;
    } else if (surface === 'wood') {
      filter.type = 'bandpass';
      filter.frequency.value = 340 + Math.random() * 90;
      filter.Q.value = 2.1;
    } else if (surface === 'ice') {
      filter.type = 'bandpass';
      filter.frequency.value = 2400 + Math.random() * 700;
      filter.Q.value = 1.2;
    } else {
      // grass
      filter.type = 'highpass';
      filter.frequency.value = 1100 + Math.random() * 350;
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + (surface === 'grass' ? 0.11 : 0.075));

    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxBus);
    src.start(now, Math.random() * 2.5, 0.14);

    // Subtle low heel thud on solid stone/wood
    if (surface === 'stone' || surface === 'wood') {
      const thud = ctx.createOscillator();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(surface === 'wood' ? 125 : 92, now);
      thud.frequency.exponentialRampToValueAtTime(42, now + 0.06);
      const tEnv = ctx.createGain();
      tEnv.gain.setValueAtTime(vol * 0.55, now);
      tEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      thud.connect(tEnv);
      tEnv.connect(this.sfxBus);
      thud.start(now);
      thud.stop(now + 0.07);
    }
  }

  public setEnvironmentMix(mix: EnvironmentMix): void {
    this.envMix = mix;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.waterGain) {
      const wLvl = mix.outdoor > 0.2 ? 0.032 + mix.waterNear * 0.085 : 0.02;
      this.waterGain.gain.setTargetAtTime(wLvl, now, 0.3);
    }
    if (this.fireBedGain) {
      this.fireBedGain.gain.setTargetAtTime(mix.fireNear * 0.12, now, 0.25);
    }
  }

  public setMusicFrequency(hz: number): void {
    this.baseFrequency = Math.max(220, Math.min(963, hz));
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.padOscs.forEach(({ osc, ratio }) => {
      osc.frequency.setTargetAtTime(this.baseFrequency * ratio, now, 0.35);
    });
  }

  public getMusicFrequency(): number {
    return this.baseFrequency;
  }

  public setVolumes(musicVol: number, sfxVol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, musicVol));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVol));
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(this.musicVolume, now, 0.12);
    if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(this.sfxVolume, now, 0.12);
  }

  public getVolumes(): { music: number; sfx: number } {
    return { music: this.musicVolume, sfx: this.sfxVolume };
  }

  public setVoiceDucking(ducking: boolean): void {
    this.voiceDucking = ducking;
    if (!this.ctx || !this.musicDuckGain) return;
    const now = this.ctx.currentTime;
    this.musicDuckGain.gain.setTargetAtTime(ducking ? 0.24 : 1.0, now, 0.18);
  }

  public resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.68, now, 0.14);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setRealmBlend(blend: number): void {
    this.currentBlend = Math.max(0, Math.min(1, blend));
  }

  public playBookOpen(): void {
    this.init();
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(2800, now + 0.18);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    src.connect(bp);
    bp.connect(env);
    env.connect(this.sfxBus);
    src.start(now, 0.4, 0.26);
    this.playDiscoveryChime(this.baseFrequency, [1, 1.25]);
  }

  public playTechDialClick(hz: number): void {
    this.init();
    if (!this.ctx || !this.sfxBus || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.035);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.14, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(env);
    env.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.05);
    this.playDiscoveryChime(hz, [1, 1.5]);
  }

  public playTimeJump(): void {
    this.init();
    if (!this.ctx || !this.sfxBus || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [216, 324, 432, 648, 864, 1296].forEach((freq, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq * 0.96, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.02, t + 0.5);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.13, t + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      osc.connect(env);
      env.connect(this.sfxBus!);
      if (this.reverbSend) env.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + 2.6);
    });
  }

  public playDiscoveryChime(baseHz: number, ratios: number[]): void {
    this.init();
    if (!this.ctx || !this.sfxBus || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    ratios.forEach((ratio, idx) => {
      const freq = baseHz * ratio;
      const start = now + idx * 0.1;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const overtone = ctx.createOscillator();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, start);

      const overGain = ctx.createGain();
      overGain.gain.value = 0.08;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.15 / Math.sqrt(idx + 1), start + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 3.2 + idx * 0.3);

      osc.connect(env);
      overtone.connect(overGain);
      overGain.connect(env);

      env.connect(this.sfxBus!);
      if (this.reverbSend) env.connect(this.reverbSend);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + 3.8);
      overtone.stop(start + 3.8);
    });
  }

  public playCharacterGreeting(baseHz = 432): void {
    this.playDiscoveryChime(baseHz, [1, 1.5, 2]);
  }

  public playSoftResponse(baseHz = 528): void {
    this.playDiscoveryChime(baseHz, [1, 1.25]);
  }

  public playAetherPulse(isHidden: boolean): void {
    this.init();
    if (!this.ctx || !this.sfxBus || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const base = isHidden ? 264 : 216;

    [base, base * 1.5, base * 2, base * 3].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq * 0.985, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.25);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + i * 0.04);
      env.gain.linearRampToValueAtTime(0.12 / (i + 1), now + i * 0.04 + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 2.6 + i * 0.2);

      osc.connect(env);
      env.connect(this.sfxBus!);
      if (this.reverbSend) env.connect(this.reverbSend);
      osc.start(now + i * 0.04);
      osc.stop(now + 3.0 + i * 0.2);
    });
  }

  public playVeilTransition(descending: boolean): void {
    this.init();
    if (!this.ctx || !this.sfxBus || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const notes = descending ? [528, 432, 324, 216] : [216, 324, 432, 528];
    notes.forEach((freq, i) => {
      const t = now + i * 0.14;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.13, t + 0.15);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);

      osc.connect(env);
      env.connect(this.sfxBus!);
      if (this.reverbSend) env.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + 2.8);
    });
  }

  public playFinaleHarmony(): void {
    this.init();
    if (!this.ctx || !this.sfxBus || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const chord = [216, 264, 324, 432, 528, 639, 864];
    chord.forEach((freq, idx) => {
      const t = now + idx * 0.22;
      const osc = ctx.createOscillator();
      osc.type = idx < 3 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.11 / Math.sqrt(idx * 0.5 + 1), t + 0.35);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 6.8);

      osc.connect(env);
      env.connect(this.sfxBus!);
      if (this.reverbSend) env.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + 7.2);
    });
  }

  public dispose(): void {
    if (this.seqTimer !== null) window.clearInterval(this.seqTimer);
    if (this.natureTimer !== null) window.clearInterval(this.natureTimer);
    this.seqTimer = null;
    this.natureTimer = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}
