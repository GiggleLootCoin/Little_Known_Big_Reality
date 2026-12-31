/**
 * Procedural Studio Audio Engine — Little Known Big Reality
 * ---------------------------------------------------------
 * 100% original, copyright-free, non-repetitive generative music using
 * Web Audio lookahead scheduling (`ctx.currentTime`), realm-specific modes
 * and timbres (felt piano, bowed cello swell, crystal harp, bamboo flute,
 * guzheng/oud pluck, cathedral brass-organ pad, bronze temple bells),
 * Markov-weighted evolving phrasing with macro musical sections, plus
 * stereopanned realistic nature ambiance (multi-species birdsong, wind gusts,
 * water lapping & droplets, campfire hearth crackle, crickets, polar wind)
 * and tactile ancient-technology foley & harmonic hum.
 */

import type { RealmLayer } from './data';

export type FootstepSurface = 'stone' | 'grass' | 'wood' | 'ice';

export interface EnvironmentMix {
  outdoor: number;
  fireNear: number;
  waterNear: number;
}

interface RealmMusicProfile {
  /** Base register multiplier relative to user's chosen Hz (e.g. 432) */
  octaveMult: number;
  /** Beat step duration in seconds (quarter/eighth feel) */
  stepSec: number;
  /** Distinct chord progressions (ratios relative to root) for non-repetitive sections */
  progressions: number[][][];
  /** Melodic scale ratios (one-to-two octaves) */
  scale: number[];
  /** Relative instrument weights */
  pianoWeight: number;
  harpWeight: number;
  fluteWeight: number;
  stringWeight: number;
  bellWeight: number;
  pluckWeight: number;
  /** Nature profile tuning */
  windCenterHz: number;
  windLevel: number;
  birdChance: number;
  cricketChance: number;
  dropletChance: number;
  reverbMix: number;
  padWarmth: number;
}

const REALM_PROFILES: Record<RealmLayer, RealmMusicProfile> = {
  surface: {
    octaveMult: 0.5,
    stepSec: 0.58,
    progressions: [
      // Section A: Sunlit Lydian I - V/7 - vi - IV
      [
        [0.5, 1.0, 1.25, 1.5, 1.875, 2.25],
        [0.45, 0.9375, 1.125, 1.5, 1.875, 2.25],
        [0.4167, 0.8333, 1.0, 1.25, 1.5, 1.875],
        [0.3333, 0.6667, 1.0, 1.25, 1.5, 2.0],
      ],
      // Section B: Soaring courtyard ii - IV - I - V
      [
        [0.5625, 1.125, 1.333, 1.6875, 2.0, 2.25],
        [0.3333, 0.6667, 1.0, 1.25, 1.6875, 2.0],
        [0.5, 1.0, 1.25, 1.5, 1.875, 2.5],
        [0.375, 0.75, 1.125, 1.5, 1.875, 2.25],
      ],
      // Section C: Contemplative Golden Hour vi - iii - IV - I
      [
        [0.4167, 0.8333, 1.0, 1.25, 1.5, 2.25],
        [0.3125, 0.625, 0.9375, 1.25, 1.5, 1.875],
        [0.3333, 0.6667, 1.0, 1.333, 1.5, 2.0],
        [0.5, 1.0, 1.25, 1.5, 2.0, 2.5],
      ],
    ],
    scale: [1.0, 1.125, 1.25, 1.40625, 1.5, 1.6667, 1.875, 2.0, 2.25, 2.5],
    pianoWeight: 0.78,
    harpWeight: 0.65,
    fluteWeight: 0.25,
    stringWeight: 0.72,
    bellWeight: 0.2,
    pluckWeight: 0.0,
    windCenterHz: 460,
    windLevel: 0.045,
    birdChance: 0.56,
    cricketChance: 0.24,
    dropletChance: 0.14,
    reverbMix: 0.44,
    padWarmth: 2.3,
  },
  hidden: {
    octaveMult: 0.5,
    stepSec: 0.74,
    progressions: [
      // Ethereal Dorian cavern harmony
      [
        [0.5, 0.75, 1.0, 1.2, 1.5, 1.8],
        [0.3333, 0.6667, 1.0, 1.333, 1.5, 2.0],
        [0.4444, 0.8889, 1.0, 1.333, 1.6667, 2.0],
        [0.5, 0.75, 1.125, 1.5, 1.8, 2.25],
      ],
      [
        [0.4167, 0.8333, 1.0, 1.2, 1.5, 1.875],
        [0.375, 0.75, 1.0, 1.125, 1.5, 1.8],
        [0.5, 1.0, 1.2, 1.5, 2.0, 2.25],
        [0.3333, 0.6667, 1.0, 1.2, 1.5, 2.0],
      ],
    ],
    scale: [1.0, 1.125, 1.2, 1.3333, 1.5, 1.6667, 1.8, 2.0, 2.25, 2.4],
    pianoWeight: 0.3,
    harpWeight: 0.45,
    fluteWeight: 0.32,
    stringWeight: 0.85,
    bellWeight: 0.78,
    pluckWeight: 0.0,
    windCenterHz: 280,
    windLevel: 0.024,
    birdChance: 0.0,
    cricketChance: 0.0,
    dropletChance: 0.52,
    reverbMix: 0.68,
    padWarmth: 1.9,
  },
  atlantis: {
    octaveMult: 0.5,
    stepSec: 0.62,
    progressions: [
      [
        [0.5, 1.0, 1.25, 1.5, 1.875, 2.5],
        [0.375, 0.75, 1.125, 1.5, 1.6875, 2.25],
        [0.3333, 0.6667, 1.0, 1.25, 1.5, 1.875],
        [0.4444, 0.8889, 1.125, 1.5, 2.0, 2.25],
      ],
      [
        [0.5, 0.75, 1.0, 1.406, 1.5, 2.25],
        [0.4167, 0.8333, 1.25, 1.5, 1.875, 2.5],
        [0.3333, 0.6667, 1.0, 1.25, 1.6667, 2.0],
        [0.5, 1.0, 1.25, 1.5, 1.875, 2.25],
      ],
    ],
    scale: [1.0, 1.125, 1.25, 1.40625, 1.5, 1.6875, 1.875, 2.0, 2.25, 2.5],
    pianoWeight: 0.42,
    harpWeight: 0.88,
    fluteWeight: 0.42,
    stringWeight: 0.76,
    bellWeight: 0.52,
    pluckWeight: 0.0,
    windCenterHz: 520,
    windLevel: 0.036,
    birdChance: 0.24,
    cricketChance: 0.08,
    dropletChance: 0.46,
    reverbMix: 0.58,
    padWarmth: 2.2,
  },
  tartaria: {
    octaveMult: 0.5,
    stepSec: 0.66,
    progressions: [
      // Noble Mixolydian cathedral brass & organ feel
      [
        [0.5, 1.0, 1.25, 1.5, 1.8, 2.25],
        [0.4444, 0.8889, 1.125, 1.5, 1.8, 2.0],
        [0.375, 0.75, 1.125, 1.5, 1.6875, 2.25],
        [0.3333, 0.6667, 1.0, 1.25, 1.5, 2.0],
      ],
      [
        [0.5, 0.75, 1.0, 1.25, 1.5, 2.0],
        [0.4167, 0.8333, 1.0, 1.25, 1.5, 1.875],
        [0.3333, 0.6667, 1.0, 1.3333, 1.5, 2.25],
        [0.4444, 0.8889, 1.125, 1.3333, 1.6875, 2.0],
      ],
    ],
    scale: [1.0, 1.125, 1.25, 1.3333, 1.5, 1.6667, 1.8, 2.0, 2.25, 2.5],
    pianoWeight: 0.62,
    harpWeight: 0.44,
    fluteWeight: 0.18,
    stringWeight: 0.92,
    bellWeight: 0.64,
    pluckWeight: 0.0,
    windCenterHz: 420,
    windLevel: 0.035,
    birdChance: 0.28,
    cricketChance: 0.05,
    dropletChance: 0.1,
    reverbMix: 0.62,
    padWarmth: 2.7,
  },
  lemuria: {
    octaveMult: 0.5,
    stepSec: 0.6,
    progressions: [
      [
        [0.5, 1.0, 1.25, 1.5, 1.6667, 2.0],
        [0.4167, 0.8333, 1.0, 1.25, 1.5, 2.0],
        [0.3333, 0.6667, 1.0, 1.25, 1.6667, 2.25],
        [0.5, 0.75, 1.125, 1.5, 1.875, 2.25],
      ],
      [
        [0.5, 1.0, 1.25, 1.6667, 2.0, 2.5],
        [0.375, 0.75, 1.125, 1.5, 1.875, 2.25],
        [0.4167, 0.8333, 1.25, 1.5, 1.6667, 2.0],
        [0.3333, 0.6667, 1.0, 1.25, 1.5, 2.0],
      ],
    ],
    scale: [1.0, 1.125, 1.25, 1.5, 1.6667, 2.0, 2.25, 2.5, 3.0],
    pianoWeight: 0.45,
    harpWeight: 0.86,
    fluteWeight: 0.56,
    stringWeight: 0.72,
    bellWeight: 0.58,
    pluckWeight: 0.25,
    windCenterHz: 560,
    windLevel: 0.042,
    birdChance: 0.64,
    cricketChance: 0.34,
    dropletChance: 0.38,
    reverbMix: 0.54,
    padWarmth: 2.35,
  },
  shaolin: {
    octaveMult: 0.5,
    stepSec: 0.68,
    progressions: [
      // Serene Eastern pentatonic drones & fifths
      [
        [0.5, 0.75, 1.0, 1.5, 1.6667, 2.0],
        [0.4167, 0.8333, 1.0, 1.25, 1.5, 2.0],
        [0.3333, 0.6667, 1.0, 1.3333, 1.5, 2.25],
        [0.5, 0.75, 1.125, 1.5, 2.0, 2.25],
      ],
      [
        [0.5, 1.0, 1.125, 1.5, 1.6667, 2.25],
        [0.375, 0.75, 1.0, 1.5, 1.6667, 2.0],
        [0.3333, 0.6667, 1.0, 1.25, 1.5, 2.0],
        [0.5, 0.75, 1.0, 1.5, 2.0, 2.5],
      ],
    ],
    scale: [1.0, 1.125, 1.25, 1.5, 1.6667, 2.0, 2.25, 2.5],
    pianoWeight: 0.14,
    harpWeight: 0.3,
    fluteWeight: 0.88,
    stringWeight: 0.62,
    bellWeight: 0.66,
    pluckWeight: 0.86,
    windCenterHz: 620,
    windLevel: 0.048,
    birdChance: 0.42,
    cricketChance: 0.18,
    dropletChance: 0.24,
    reverbMix: 0.56,
    padWarmth: 2.0,
  },
  antiquity: {
    octaveMult: 0.5,
    stepSec: 0.64,
    progressions: [
      // Golden desert Phrygian / harmonic fifths
      [
        [0.5, 0.75, 1.0, 1.25, 1.5, 2.0],
        [0.5333, 0.8, 1.0667, 1.5, 1.6, 2.0],
        [0.4167, 0.75, 1.0, 1.25, 1.5, 1.875],
        [0.5, 0.75, 1.0, 1.3333, 1.5, 2.25],
      ],
      [
        [0.5, 1.0, 1.25, 1.5, 1.6, 2.0],
        [0.4444, 0.6667, 1.0, 1.3333, 1.6, 2.0],
        [0.5333, 0.8, 1.0, 1.3333, 1.6, 2.1333],
        [0.5, 0.75, 1.0, 1.25, 1.5, 2.0],
      ],
    ],
    scale: [1.0, 1.0667, 1.25, 1.3333, 1.5, 1.6, 1.875, 2.0, 2.1333, 2.5],
    pianoWeight: 0.24,
    harpWeight: 0.52,
    fluteWeight: 0.64,
    stringWeight: 0.78,
    bellWeight: 0.36,
    pluckWeight: 0.88,
    windCenterHz: 390,
    windLevel: 0.042,
    birdChance: 0.16,
    cricketChance: 0.26,
    dropletChance: 0.12,
    reverbMix: 0.52,
    padWarmth: 2.3,
  },
  beyondIce: {
    octaveMult: 0.5,
    stepSec: 0.72,
    progressions: [
      // Expansive crystalline polar open voicings
      [
        [0.5, 1.0, 1.25, 1.5, 1.875, 2.25],
        [0.4444, 0.8889, 1.125, 1.5, 1.875, 2.25],
        [0.375, 0.75, 1.125, 1.40625, 1.6875, 2.25],
        [0.3333, 0.6667, 1.0, 1.25, 1.5, 2.0],
      ],
      [
        [0.5, 0.75, 1.125, 1.5, 1.875, 2.5],
        [0.3333, 0.6667, 1.0, 1.40625, 1.6875, 2.0],
        [0.4167, 0.8333, 1.25, 1.5, 1.875, 2.25],
        [0.5, 1.0, 1.25, 1.5, 2.0, 2.5],
      ],
    ],
    scale: [1.0, 1.125, 1.25, 1.40625, 1.5, 1.875, 2.0, 2.25, 2.5],
    pianoWeight: 0.52,
    harpWeight: 0.55,
    fluteWeight: 0.28,
    stringWeight: 0.9,
    bellWeight: 0.84,
    pluckWeight: 0.0,
    windCenterHz: 780,
    windLevel: 0.072,
    birdChance: 0.14,
    cricketChance: 0.0,
    dropletChance: 0.1,
    reverbMix: 0.66,
    padWarmth: 2.1,
  },
};

export class HarmonicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private natureBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private reverbWet: GainNode | null = null;

  private padOscs: Array<{ osc: OscillatorNode; filter: BiquadFilterNode; ratio: number }> = [];
  private noiseBuffer: AudioBuffer | null = null;

  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private waterGain: GainNode | null = null;
  private waterFilter: BiquadFilterNode | null = null;
  private fireBedGain: GainNode | null = null;

  // Live Ancient Tech harmonic hum
  private techHumOsc: OscillatorNode | null = null;
  private techHumSub: OscillatorNode | null = null;
  private techHumGain: GainNode | null = null;

  private isMuted = false;
  private initialized = false;
  private currentBlend = 0;
  private currentRealm: RealmLayer = 'surface';

  private baseFrequency = 432;
  private musicVolume = 0.72;
  private sfxVolume = 0.8;
  private voiceDucking = false;
  private envMix: EnvironmentMix = { outdoor: 1, fireNear: 0, waterNear: 0 };

  // Lookahead scheduler state (zero jitter, evolving non-repetitive composition)
  private schedTimer: number | null = null;
  private natureTimer: number | null = null;
  private nextNoteTime = 0;
  private beatIndex = 0;
  private barIndex = 0;
  private sectionIndex = 0;
  private melodyCursor = 4; // index in current scale
  private phraseMemory: number[] = [];
  private phraseRestCounter = 0;
  private footstepSide = 1;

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
      master.gain.value = this.isMuted ? 0 : 0.72;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Mastering dynamics compressor for lush, balanced cinema loudness
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -15;
      comp.knee.value = 20;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.012;
      comp.release.value = 0.28;
      comp.connect(master);

      // Smooth stereo convolution hall IR with gentle high-frequency damping
      const convolver = ctx.createConvolver();
      const rate = ctx.sampleRate;
      const len = Math.floor(rate * 3.6);
      const irBuffer = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = irBuffer.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.pow(1 - t, 2.2) * (1 - Math.exp(-t * 44));
          const raw = (Math.random() * 2 - 1) * env * 0.42;
          // Damp highs slightly over time for realistic stone/wood sanctuary acoustics
          const damp = 0.25 + (1 - t) * 0.55;
          lp = lp + damp * (raw - lp);
          data[i] = lp;
        }
      }
      convolver.buffer = irBuffer;

      const reverbWet = ctx.createGain();
      reverbWet.gain.value = REALM_PROFILES[this.currentRealm].reverbMix;
      convolver.connect(reverbWet);
      reverbWet.connect(comp);
      this.reverbWet = reverbWet;

      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.72;
      reverbSend.connect(convolver);
      this.reverbSend = reverbSend;

      // Music Bus (ducked gently when voices speak)
      const musicDuckGain = ctx.createGain();
      musicDuckGain.gain.value = this.voiceDucking ? 0.24 : 1.0;
      musicDuckGain.connect(comp);
      musicDuckGain.connect(reverbSend);
      this.musicDuckGain = musicDuckGain;

      const musicBus = ctx.createGain();
      musicBus.gain.value = this.musicVolume;
      musicBus.connect(musicDuckGain);
      this.musicBus = musicBus;

      // SFX Bus
      const sfxBus = ctx.createGain();
      sfxBus.gain.value = this.sfxVolume;
      sfxBus.connect(comp);
      this.sfxBus = sfxBus;

      // Nature Bus (scales smoothly with sfxVolume)
      const natureBus = ctx.createGain();
      natureBus.gain.value = this.sfxVolume * 0.95;
      natureBus.connect(comp);
      this.natureBus = natureBus;

      // Reusable smooth pink/brown noise buffer (6 seconds, seamless)
      const noiseLen = rate * 6;
      const nBuf = ctx.createBuffer(1, noiseLen, rate);
      const out = nBuf.getChannelData(0);
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0;
      for (let i = 0; i < noiseLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        b3 = 0.85 * b3 + white * 0.06;
        out[i] = (b0 + b1 + b2 + b3 * 0.5 + white * 0.02) * 0.42;
      }
      this.noiseBuffer = nBuf;

      // Warm evolving orchestral velvet pad synced to baseFrequency
      this.createPadVoice(ctx, musicBus, 0.25, 'sine', 0.075, 0.055, -0.2);
      this.createPadVoice(ctx, musicBus, 0.5, 'triangle', 0.042, 0.078, 0.18);
      this.createPadVoice(ctx, musicBus, 0.75, 'sine', 0.034, 0.048, -0.35);
      this.createPadVoice(ctx, musicBus, 1.0, 'sine', 0.02, 0.095, 0.35);

      // Realistic undulating breeze & wind bed (dual LFO sweep)
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = nBuf;
      windSrc.loop = true;
      const windFilt = ctx.createBiquadFilter();
      windFilt.type = 'bandpass';
      windFilt.frequency.value = REALM_PROFILES[this.currentRealm].windCenterHz;
      windFilt.Q.value = 1.1;

      const windLfo = ctx.createOscillator();
      windLfo.frequency.value = 0.085;
      const windLfoGain = ctx.createGain();
      windLfoGain.gain.value = 190;
      windLfo.connect(windLfoGain);
      windLfoGain.connect(windFilt.frequency);
      windLfo.start();

      const windGain = ctx.createGain();
      windGain.gain.value = REALM_PROFILES[this.currentRealm].windLevel;
      const windPan = this.createPanner(ctx, -0.18);
      windSrc.connect(windFilt);
      windFilt.connect(windGain);
      windGain.connect(windPan);
      windPan.connect(natureBus);
      windSrc.start();
      this.windFilter = windFilt;
      this.windGain = windGain;

      // Realistic shoreline / pool water lapping bed
      const waterSrc = ctx.createBufferSource();
      waterSrc.buffer = nBuf;
      waterSrc.loop = true;
      const waterFilt = ctx.createBiquadFilter();
      waterFilt.type = 'bandpass';
      waterFilt.frequency.value = 620;
      waterFilt.Q.value = 0.72;

      const waterLfo = ctx.createOscillator();
      waterLfo.frequency.value = 0.16;
      const waterLfoGain = ctx.createGain();
      waterLfoGain.gain.value = 210;
      waterLfo.connect(waterLfoGain);
      waterLfoGain.connect(waterFilt.frequency);
      waterLfo.start();

      const waterGain = ctx.createGain();
      waterGain.gain.value = 0.032;
      const waterPan = this.createPanner(ctx, 0.22);
      waterSrc.connect(waterFilt);
      waterFilt.connect(waterGain);
      waterGain.connect(waterPan);
      waterPan.connect(natureBus);
      waterSrc.start();
      this.waterFilter = waterFilt;
      this.waterGain = waterGain;

      // Warm crackling campfire hearth rumble bed
      const fireSrc = ctx.createBufferSource();
      fireSrc.buffer = nBuf;
      fireSrc.loop = true;
      const fireFilt = ctx.createBiquadFilter();
      fireFilt.type = 'lowpass';
      fireFilt.frequency.value = 260;
      const fireBedGain = ctx.createGain();
      fireBedGain.gain.value = 0;
      fireSrc.connect(fireFilt);
      fireFilt.connect(fireBedGain);
      fireBedGain.connect(natureBus);
      fireSrc.start();
      this.fireBedGain = fireBedGain;

      // Subtle continuous ancient-tech resonant hum (ramped up when operating/near a device)
      const humOsc = ctx.createOscillator();
      humOsc.type = 'sine';
      humOsc.frequency.value = 432;
      const humSub = ctx.createOscillator();
      humSub.type = 'triangle';
      humSub.frequency.value = 216;
      const humFilt = ctx.createBiquadFilter();
      humFilt.type = 'lowpass';
      humFilt.frequency.value = 640;
      const humGain = ctx.createGain();
      humGain.gain.value = 0;
      humOsc.connect(humFilt);
      humSub.connect(humFilt);
      humFilt.connect(humGain);
      humGain.connect(sfxBus);
      if (this.reverbSend) humGain.connect(this.reverbSend);
      humOsc.start();
      humSub.start();
      this.techHumOsc = humOsc;
      this.techHumSub = humSub;
      this.techHumGain = humGain;

      this.nextNoteTime = ctx.currentTime + 0.12;
      this.startSchedulers();
      this.initialized = true;
    } catch {
      // Web Audio blocked or unavailable
    }
  }

  private createPanner(ctx: AudioContext, pan: number): AudioNode {
    if (typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      return p;
    }
    return ctx.createGain();
  }

  private createPadVoice(
    ctx: AudioContext,
    dest: AudioNode,
    ratio: number,
    type: OscillatorType,
    level: number,
    lfoRate: number,
    pan: number
  ): void {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = this.baseFrequency * ratio;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.baseFrequency * ratio * REALM_PROFILES[this.currentRealm].padWarmth;

    const gain = ctx.createGain();
    gain.gain.value = level;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = lfoRate;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = level * 0.32;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();

    const panner = this.createPanner(ctx, pan);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(panner);
    panner.connect(dest);
    osc.start();

    this.padOscs.push({ osc, filter, ratio });
  }

  private startSchedulers(): void {
    if (this.schedTimer !== null) window.clearInterval(this.schedTimer);
    if (this.natureTimer !== null) window.clearInterval(this.natureTimer);

    // High-precision Web Audio lookahead scheduler (110ms wake, 320ms lookahead window)
    this.schedTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicBus || this.isMuted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (this.nextNoteTime < now - 0.1) this.nextNoteTime = now + 0.08;

      const profile = REALM_PROFILES[this.currentRealm];
      while (this.nextNoteTime < now + 0.32) {
        this.scheduleMusicStep(this.nextNoteTime, profile);
        // Subtle human rubato timing jitter
        const rubato = (Math.random() - 0.5) * 0.024;
        this.nextNoteTime += Math.max(0.32, profile.stepSec + rubato);
      }
    }, 110);

    // Realistic stereopanned nature ambiance loop
    this.natureTimer = window.setInterval(() => {
      if (!this.ctx || !this.natureBus || this.isMuted || this.ctx.state !== 'running') return;
      const profile = REALM_PROFILES[this.currentRealm];

      if (this.envMix.outdoor > 0.25 && profile.birdChance > 0 && Math.random() < profile.birdChance) {
        this.playBirdsongSpecies();
      }

      if (this.envMix.outdoor > 0.35 && profile.cricketChance > 0 && Math.random() < profile.cricketChance) {
        this.playAmbientCricket();
      }

      if ((this.envMix.waterNear > 0.18 || this.currentRealm === 'hidden') && Math.random() < profile.dropletChance) {
        this.playWaterDroplet();
      }

      if (this.envMix.fireNear > 0.08) {
        const count = this.envMix.fireNear > 0.5 ? 3 : 1;
        for (let i = 0; i < count; i++) {
          if (Math.random() < 0.72) {
            this.playFireCrackle(i * 0.16 + Math.random() * 0.18, this.envMix.fireNear);
          }
        }
      }
    }, 860);
  }

  private scheduleMusicStep(t: number, profile: RealmMusicProfile): void {
    const stepInBar = this.beatIndex % 8;
    const prog = profile.progressions[this.sectionIndex % profile.progressions.length];
    const chord = prog[this.barIndex % prog.length];
    const root = this.baseFrequency * profile.octaveMult;
    const velHuman = 0.84 + Math.random() * 0.32;

    // Bar downbeat: evolving bass + bowed string swell + subtle section breathing
    if (stepInBar === 0) {
      const bassRatio = chord[0];
      if (profile.pianoWeight > 0.15) {
        this.playFeltPiano(t, root * bassRatio, 0.13 * profile.pianoWeight * velHuman, 4.4, -0.22);
      }
      // Harmonic chord pad swell across stereo width
      if (profile.stringWeight > 0.2) {
        const inv = this.barIndex % 2 === 0 ? [1, 2, 3] : [1, 3, 4];
        inv.forEach((ci, idx) => {
          const ratio = chord[ci % chord.length];
          this.playBowedString(
            t + idx * 0.06,
            root * ratio,
            0.036 * profile.stringWeight * velHuman,
            profile.stepSec * 7.8,
            (idx - 1) * 0.42
          );
        });
      }
      // Deep ceremonial bronze chime on section openings
      if (this.barIndex % 4 === 0 && profile.bellWeight > 0.45 && Math.random() < 0.65) {
        this.playBronzeBell(t + 0.04, root * chord[1], 0.055 * profile.bellWeight, 5.2, 0.1);
      }
    }

    // Broken harp / plucked arpeggio with organic rest probability so it breathes
    if (Math.random() < 0.78) {
      const arpIdx =
        stepInBar % 3 === 0
          ? stepInBar % chord.length
          : Math.min(chord.length - 1, Math.floor(Math.random() * chord.length));
      const freq = root * chord[arpIdx];
      const pan = Math.sin(this.beatIndex * 0.6) * 0.45;

      if (profile.pluckWeight > 0.4 && Math.random() < profile.pluckWeight) {
        this.playPluckedString(t, freq * (Math.random() < 0.28 ? 2 : 1), 0.078 * velHuman, 2.6, pan);
      } else if (profile.harpWeight > 0.35 && Math.random() < profile.harpWeight) {
        this.playCrystalHarp(t, freq * (stepInBar > 4 ? 1.0 : 1.0), 0.072 * velHuman, 2.9, pan);
      } else if (profile.pianoWeight > 0.25) {
        this.playFeltPiano(t, freq, 0.07 * profile.pianoWeight * velHuman, 2.6, pan);
      }
    }

    // Markov-weighted singing melody line with phrase mutation & breathing rests
    if (this.phraseRestCounter > 0) {
      this.phraseRestCounter--;
    } else if (stepInBar === 0 || stepInBar === 3 || stepInBar === 5 || (stepInBar === 7 && Math.random() < 0.35)) {
      const scale = profile.scale;
      // Stepwise motion favored, occasional graceful leap
      const jumpRoll = Math.random();
      let delta = 0;
      if (jumpRoll < 0.22) delta = -2;
      else if (jumpRoll < 0.46) delta = -1;
      else if (jumpRoll < 0.72) delta = 1;
      else if (jumpRoll < 0.88) delta = 2;
      else delta = 0;

      // Recall & mutate a previous note occasionally for thematic coherence without exact loops
      if (this.phraseMemory.length >= 6 && Math.random() < 0.28) {
        const memIdx = this.phraseMemory[stepInBar % this.phraseMemory.length];
        this.melodyCursor = Math.max(0, Math.min(scale.length - 1, memIdx + (Math.random() < 0.5 ? 0 : 1)));
      } else {
        this.melodyCursor = Math.max(0, Math.min(scale.length - 1, this.melodyCursor + delta));
      }
      this.phraseMemory.push(this.melodyCursor);
      if (this.phraseMemory.length > 16) this.phraseMemory.shift();

      const melFreq = root * scale[this.melodyCursor];
      const pan = (Math.random() - 0.5) * 0.48;
      const shimmerBoost = this.currentBlend > 0.5 ? 1.12 : 1.0;

      if (profile.fluteWeight > 0.4 && Math.random() < profile.fluteWeight) {
        this.playBreathFlute(t, melFreq, 0.056 * velHuman * shimmerBoost, profile.stepSec * (2.4 + Math.random() * 1.4), pan);
      } else if (profile.bellWeight > 0.55 && Math.random() < 0.45) {
        this.playBronzeBell(t, melFreq, 0.048 * velHuman * shimmerBoost, 3.6, pan);
      } else {
        this.playFeltPiano(t, melFreq, 0.072 * velHuman * shimmerBoost, 3.2, pan);
      }

      // Natural musical rest at phrase ends
      if (stepInBar === 5 && Math.random() < 0.34) {
        this.phraseRestCounter = 2 + Math.floor(Math.random() * 3);
      }
    }

    // Advance bar & evolve macro musical section every 4-8 bars
    this.beatIndex++;
    if (this.beatIndex % 8 === 0) {
      this.barIndex++;
      if (this.barIndex % prog.length === 0 && Math.random() < 0.65) {
        this.sectionIndex = (this.sectionIndex + 1 + (Math.random() < 0.25 ? 1 : 0)) % profile.progressions.length;
      }
    }
  }

  // --- Rich Layered Musical Instrument Voices ---

  private playFeltPiano(t: number, freq: number, peak: number, dur: number, pan: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, t);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.001, t);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.2;

    // Soft felt hammer transient
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4800, freq * 3.8), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(190, freq * 1.15), t + dur * 0.72);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.022);
    env.gain.exponentialRampToValueAtTime(peak * 0.42, t + 0.38);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const panner = this.createPanner(ctx, pan);
    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(env);
    env.connect(panner);
    panner.connect(this.musicBus);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.08);
    osc2.stop(t + dur + 0.08);
  }

  private playBowedString(t: number, freq: number, peak: number, dur: number, pan: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;

    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.setValueAtTime(freq * 0.9985, t);
    const oscB = ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(freq * 1.0015, t);

    // Subtle organic vibrato
    const vib = ctx.createOscillator();
    vib.frequency.value = 4.6 + Math.random() * 0.8;
    const vibGain = ctx.createGain();
    vibGain.gain.value = freq * 0.004;
    vib.connect(vibGain);
    vibGain.connect(oscA.frequency);
    vibGain.connect(oscB.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(260, freq * 1.6), t);
    filter.frequency.linearRampToValueAtTime(Math.max(420, freq * 3.1), t + dur * 0.42);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.3), t + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + dur * 0.36);
    env.gain.setValueAtTime(peak * 0.85, t + dur * 0.62);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const panner = this.createPanner(ctx, pan);
    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(env);
    env.connect(panner);
    panner.connect(this.musicBus);

    vib.start(t);
    oscA.start(t);
    oscB.start(t);
    vib.stop(t + dur + 0.1);
    oscA.stop(t + dur + 0.1);
    oscB.stop(t + dur + 0.1);
  }

  private playCrystalHarp(t: number, freq: number, peak: number, dur: number, pan: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);

    const harm = ctx.createOscillator();
    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 3, t);
    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.14, t);
    harmGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const panner = this.createPanner(ctx, pan);
    osc.connect(env);
    harm.connect(harmGain);
    harmGain.connect(env);
    env.connect(panner);
    panner.connect(this.musicBus);

    osc.start(t);
    harm.start(t);
    osc.stop(t + dur + 0.08);
    harm.stop(t + dur + 0.08);
  }

  private playPluckedString(t: number, freq: number, peak: number, dur: number, pan: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;

    // Guzheng / Oud inspired expressive pluck with slight pitch settle
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 1.009, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.045);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5200, freq * 6), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.25), t + 0.55);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const panner = this.createPanner(ctx, pan);
    osc.connect(filter);
    filter.connect(env);
    env.connect(panner);
    panner.connect(this.musicBus);

    osc.start(t);
    osc.stop(t + dur + 0.08);
  }

  private playBreathFlute(t: number, freq: number, peak: number, dur: number, pan: number): void {
    if (!this.ctx || !this.musicBus || !this.noiseBuffer) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.985, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.14);

    // Gentle breathiness noise layer
    const breath = ctx.createBufferSource();
    breath.buffer = this.noiseBuffer;
    const breathFilt = ctx.createBiquadFilter();
    breathFilt.type = 'bandpass';
    breathFilt.frequency.value = freq * 2;
    breathFilt.Q.value = 3.6;
    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.0001, t);
    breathGain.gain.linearRampToValueAtTime(peak * 0.28, t + 0.18);
    breathGain.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.85);

    const vib = ctx.createOscillator();
    vib.frequency.value = 5.1;
    const vibGain = ctx.createGain();
    vibGain.gain.value = freq * 0.007;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.22);
    env.gain.setValueAtTime(peak * 0.78, t + dur * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const panner = this.createPanner(ctx, pan);
    osc.connect(env);
    breath.connect(breathFilt);
    breathFilt.connect(breathGain);
    breathGain.connect(panner);
    env.connect(panner);
    panner.connect(this.musicBus);

    vib.start(t);
    osc.start(t);
    breath.start(t, Math.random() * 2, dur + 0.1);
    vib.stop(t + dur + 0.1);
    osc.stop(t + dur + 0.1);
  }

  private playBronzeBell(t: number, freq: number, peak: number, dur: number, pan: number): void {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    const partials = [
      { mult: 1.0, amp: 1.0 },
      { mult: 2.0, amp: 0.34 },
      { mult: 2.756, amp: 0.18 },
      { mult: 4.07, amp: 0.08 },
    ];
    const panner = this.createPanner(ctx, pan);
    panner.connect(this.musicBus);

    partials.forEach((p, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * p.mult, t);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak * p.amp, t + 0.014);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur / (1 + idx * 0.45));
      osc.connect(env);
      env.connect(panner);
      osc.start(t);
      osc.stop(t + dur + 0.1);
    });
  }

  // --- Realistic Stereopanned Nature Ambiance ---

  private playBirdsongSpecies(): void {
    if (!this.ctx || !this.natureBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.6;
    const panner = this.createPanner(ctx, pan);
    panner.connect(this.natureBus);
    if (this.reverbSend) panner.connect(this.reverbSend);

    const species = Math.random();
    if (species < 0.38) {
      // Bright melodic songbird warble (3-4 notes)
      const count = 3 + Math.floor(Math.random() * 2);
      const base = 2200 + Math.random() * 1100;
      for (let i = 0; i < count; i++) {
        const start = now + i * (0.1 + Math.random() * 0.06);
        const dur = 0.09 + Math.random() * 0.05;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        const f0 = base * (1 + i * 0.1);
        osc.frequency.setValueAtTime(f0, start);
        osc.frequency.exponentialRampToValueAtTime(f0 * (i % 2 === 0 ? 1.32 : 0.84), start + dur);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(0.022 + Math.random() * 0.012, start + 0.018);
        env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(env);
        env.connect(panner);
        osc.start(start);
        osc.stop(start + dur + 0.04);
      }
    } else if (species < 0.72) {
      // Soft mourning dove / woodland coo (warm low double-note)
      const base = 520 + Math.random() * 90;
      [0, 0.34].forEach((offset, idx) => {
        const start = now + offset;
        const dur = idx === 0 ? 0.24 : 0.38;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base * (idx === 0 ? 1 : 0.94), start);
        osc.frequency.exponentialRampToValueAtTime(base * (idx === 0 ? 1.12 : 0.86), start + dur);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(0.028, start + 0.05);
        env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(env);
        env.connect(panner);
        osc.start(start);
        osc.stop(start + dur + 0.04);
      });
    } else {
      // Delicate distant finch trill
      const base = 3100 + Math.random() * 900;
      for (let i = 0; i < 6; i++) {
        const start = now + i * 0.052;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, start);
        osc.frequency.linearRampToValueAtTime(base * 1.18, start + 0.04);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(0.014, start + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);
        osc.connect(env);
        env.connect(panner);
        osc.start(start);
        osc.stop(start + 0.06);
      }
    }
  }

  private playAmbientCricket(): void {
    if (!this.ctx || !this.natureBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.7;
    const panner = this.createPanner(ctx, pan);
    panner.connect(this.natureBus);

    const freq = 3800 + Math.random() * 650;
    const chirps = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < chirps; i++) {
      const t = now + i * 0.09;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.009, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      osc.connect(env);
      env.connect(panner);
      osc.start(t);
      osc.stop(t + 0.07);
    }
  }

  private playWaterDroplet(): void {
    if (!this.ctx || !this.natureBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.5;
    const panner = this.createPanner(ctx, pan);
    panner.connect(this.natureBus);
    if (this.reverbSend) panner.connect(this.reverbSend);

    const base = 760 + Math.random() * 780;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.75, now + 0.095);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.028 * Math.max(0.4, this.envMix.waterNear), now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(env);
    env.connect(panner);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private playFireCrackle(offsetSec: number, intensity: number): void {
    if (!this.ctx || !this.natureBus || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + offsetSec;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2200 + Math.random() * 3400;
    hp.Q.value = 3.0;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(0.068 * intensity, start + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, start + 0.036 + Math.random() * 0.025);

    const pan = this.createPanner(ctx, (Math.random() - 0.5) * 0.5);
    src.connect(hp);
    hp.connect(env);
    env.connect(pan);
    pan.connect(this.natureBus);
    src.start(start, Math.random() * 3, 0.09);
  }

  // --- Tactile Stereo Foley Footsteps ---

  public playFootstep(surface: FootstepSurface, sprinting: boolean): void {
    this.init();
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const vol = sprinting ? 0.18 : 0.115;
    this.footstepSide *= -1;
    const pan = this.footstepSide * 0.14;
    const panner = this.createPanner(ctx, pan);
    panner.connect(this.sfxBus);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    if (surface === 'stone') {
      filter.type = 'bandpass';
      filter.frequency.value = 820 + Math.random() * 260;
      filter.Q.value = 1.8;
    } else if (surface === 'wood') {
      filter.type = 'bandpass';
      filter.frequency.value = 320 + Math.random() * 95;
      filter.Q.value = 2.4;
    } else if (surface === 'ice') {
      filter.type = 'bandpass';
      filter.frequency.value = 2600 + Math.random() * 820;
      filter.Q.value = 1.4;
    } else {
      filter.type = 'highpass';
      filter.frequency.value = 1050 + Math.random() * 380;
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0001, now + (surface === 'grass' ? 0.12 : 0.08));

    src.connect(filter);
    filter.connect(env);
    env.connect(panner);
    src.start(now, Math.random() * 3.5, 0.15);

    if (surface === 'stone' || surface === 'wood') {
      const thud = ctx.createOscillator();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(surface === 'wood' ? 122 : 90, now);
      thud.frequency.exponentialRampToValueAtTime(38, now + 0.065);
      const tEnv = ctx.createGain();
      tEnv.gain.setValueAtTime(vol * 0.62, now);
      tEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);
      thud.connect(tEnv);
      tEnv.connect(panner);
      thud.start(now);
      thud.stop(now + 0.08);
    }
  }

  // --- Environment & Realm Transitions ---

  public setRealm(realm: RealmLayer): void {
    this.currentRealm = realm;
    const profile = REALM_PROFILES[realm];
    this.currentBlend = realm === 'hidden' ? 1 : 0;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.windFilter) this.windFilter.frequency.setTargetAtTime(profile.windCenterHz, now, 0.8);
    if (this.windGain) this.windGain.gain.setTargetAtTime(profile.windLevel, now, 0.8);
    if (this.reverbWet) this.reverbWet.gain.setTargetAtTime(profile.reverbMix, now, 0.9);
    this.padOscs.forEach(({ filter, ratio }) => {
      filter.frequency.setTargetAtTime(this.baseFrequency * ratio * profile.padWarmth, now, 0.8);
    });
  }

  public setEnvironmentMix(mix: EnvironmentMix): void {
    this.envMix = mix;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const profile = REALM_PROFILES[this.currentRealm];
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(profile.windLevel * (0.4 + mix.outdoor * 0.8), now, 0.45);
    }
    if (this.waterGain) {
      const wLvl = mix.waterNear > 0.05 ? 0.02 + mix.waterNear * 0.088 : this.currentRealm === 'hidden' ? 0.036 : 0.014;
      this.waterGain.gain.setTargetAtTime(wLvl, now, 0.35);
    }
    if (this.waterFilter) {
      this.waterFilter.frequency.setTargetAtTime(480 + mix.waterNear * 340, now, 0.4);
    }
    if (this.fireBedGain) {
      this.fireBedGain.gain.setTargetAtTime(mix.fireNear * 0.13, now, 0.25);
    }
  }

  public setMusicFrequency(hz: number): void {
    this.baseFrequency = Math.max(220, Math.min(963, hz));
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.padOscs.forEach(({ osc, filter, ratio }) => {
      osc.frequency.setTargetAtTime(this.baseFrequency * ratio, now, 0.35);
      filter.frequency.setTargetAtTime(this.baseFrequency * ratio * REALM_PROFILES[this.currentRealm].padWarmth, now, 0.35);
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
    if (this.natureBus) this.natureBus.gain.setTargetAtTime(this.sfxVolume * 0.95, now, 0.12);
  }

  public getVolumes(): { music: number; sfx: number } {
    return { music: this.musicVolume, sfx: this.sfxVolume };
  }

  public setVoiceDucking(ducking: boolean): void {
    this.voiceDucking = ducking;
    if (!this.ctx || !this.musicDuckGain) return;
    this.musicDuckGain.gain.setTargetAtTime(ducking ? 0.22 : 1.0, this.ctx.currentTime, 0.2);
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
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.14);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setRealmBlend(blend: number): void {
    this.currentBlend = Math.max(0, Math.min(1, blend));
  }

  // --- Ancient Tech Live Hum & Mechanical/Harmonic SFX ---

  public setTechHum(hz: number, gain: number): void {
    if (!this.ctx || !this.techHumOsc || !this.techHumSub || !this.techHumGain) return;
    const now = this.ctx.currentTime;
    const clampedHz = Math.max(110, Math.min(1000, hz));
    this.techHumOsc.frequency.setTargetAtTime(clampedHz, now, 0.18);
    this.techHumSub.frequency.setTargetAtTime(clampedHz * 0.5, now, 0.18);
    const targetGain = this.isMuted ? 0 : Math.max(0, Math.min(0.09, gain));
    this.techHumGain.gain.setTargetAtTime(targetGain, now, 0.25);
  }

  public playTechDialClick(hz: number): void {
    this.init();
    if (!this.ctx || !this.sfxBus || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.032);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.14, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
    osc.connect(env);
    env.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + 0.05);
    this.playDiscoveryChime(hz, [1, 1.5]);
  }

  public playTechActivate(hz: number, power = 1): void {
    this.init();
    if (!this.ctx || !this.sfxBus || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const base = Math.max(220, hz * 0.5);
    [1, 1.25, 1.5, 2].forEach((r, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(base * r * 0.94, t);
      osc.frequency.exponentialRampToValueAtTime(base * r, t + 0.36);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.12 * Math.min(1.2, power), t + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
      osc.connect(env);
      env.connect(this.sfxBus!);
      if (this.reverbSend) env.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + 2.3);
    });
  }

  public playTechMastery(hz: number): void {
    this.init();
    if (!this.ctx || !this.sfxBus || this.isMuted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const base = Math.max(220, hz * 0.5);
    const ratios = [1, 1.25, 1.5, 1.875, 2, 2.5, 3];
    ratios.forEach((r, idx) => {
      const t = now + idx * 0.095;
      const osc = ctx.createOscillator();
      osc.type = idx < 3 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(base * r, t);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.13 / Math.sqrt(idx * 0.4 + 1), t + 0.05);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 4.4);
      osc.connect(env);
      env.connect(this.sfxBus!);
      if (this.reverbSend) env.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + 4.8);
    });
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
      const start = now + idx * 0.095;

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
      env.gain.linearRampToValueAtTime(0.14 / Math.sqrt(idx + 1), start + 0.028);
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
    if (this.schedTimer !== null) window.clearInterval(this.schedTimer);
    if (this.natureTimer !== null) window.clearInterval(this.natureTimer);
    this.schedTimer = null;
    this.natureTimer = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}
