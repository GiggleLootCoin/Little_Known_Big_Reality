import type { RealmLayer } from './data';
import surfaceImg from '../assets/images/realm_surface_sanctuary_1798739800272.jpg';
import hiddenImg from '../assets/images/realm_hidden_sanctuary_1798739799214.jpg';
import atlantisImg from '../assets/images/realm_atlantis_citadel_1798739800404.jpg';
import beyondIceImg from '../assets/images/realm_beyond_ice_wall_1798739801788.jpg';
import antiquityImg from '../assets/images/realm_ancient_wonders_1798739803807.jpg';
import shaolinLemuriaImg from '../assets/images/realm_shaolin_lemuria_1798739802877.jpg';

export interface PortalGlowDef {
  u: number;
  v: number;
  rx: number;
  ry: number;
  color: string; // "r, g, b"
  speed: number;
  phase: number;
  kind: 'radial' | 'ring' | 'beam';
}

export interface WaterfallStripDef {
  u: number;
  vTop: number;
  vBottom: number;
  widthU: number;
  color: string;
}

export interface RealmArtConfig {
  imageSrc: string;
  cssFilter?: string;
  tintOverlay?: string;
  ambientTone: 'gold' | 'cyan' | 'emerald' | 'sakura' | 'ice' | 'amber';
  skyMaxV: number;
  walkBand: { minV: number; maxV: number };
  showAirship?: boolean;
  airshipCount?: number;
  showBirds: boolean;
  birdCount: number;
  showWolfCompanion: boolean;
  portalGlows: PortalGlowDef[];
  waterfalls: WaterfallStripDef[];
  campfireUV: [number, number];
  timeMachineUV: [number, number];
  archwayUV: [number, number];
  particleColor: string;
  particleSecondary: string;
  particleCount: number;
  horizonGlow: string;
  floorShadowColor: string;
}

export const REALM_ART: Record<RealmLayer, RealmArtConfig> = {
  surface: {
    imageSrc: surfaceImg,
    ambientTone: 'gold',
    skyMaxV: 0.42,
    walkBand: { minV: 0.72, maxV: 0.90 },
    showAirship: true,
    airshipCount: 1,
    showBirds: true,
    birdCount: 9,
    showWolfCompanion: true,
    portalGlows: [
      { u: 0.434, v: 0.145, rx: 0.085, ry: 0.036, color: '110, 218, 255', speed: 1.4, phase: 0, kind: 'ring' },
      { u: 0.434, v: 0.24, rx: 0.032, ry: 0.18, color: '126, 224, 255', speed: 1.1, phase: 0.4, kind: 'beam' },
      { u: 0.246, v: 0.48, rx: 0.06, ry: 0.075, color: '255, 206, 110', speed: 1.0, phase: 1.2, kind: 'radial' },
    ],
    waterfalls: [
      { u: 0.80, vTop: 0.61, vBottom: 0.80, widthU: 0.10, color: '210, 250, 255' },
      { u: 0.49, vTop: 0.69, vBottom: 0.78, widthU: 0.055, color: '215, 252, 255' },
    ],
    campfireUV: [0.16, 0.84],
    timeMachineUV: [0.76, 0.81],
    archwayUV: [0.246, 0.62],
    particleColor: '255, 226, 146',
    particleSecondary: '138, 234, 255',
    particleCount: 38,
    horizonGlow: 'rgba(255, 224, 152, 0.14)',
    floorShadowColor: 'rgba(18, 16, 12, 0.48)',
  },
  hidden: {
    imageSrc: hiddenImg,
    ambientTone: 'cyan',
    skyMaxV: 0.24,
    walkBand: { minV: 0.72, maxV: 0.90 },
    showAirship: false,
    showBirds: false,
    birdCount: 0,
    showWolfCompanion: true,
    portalGlows: [
      { u: 0.715, v: 0.56, rx: 0.08, ry: 0.18, color: '72, 224, 255', speed: 1.6, phase: 0, kind: 'radial' },
      { u: 0.505, v: 0.14, rx: 0.09, ry: 0.28, color: '255, 232, 164', speed: 0.85, phase: 0.8, kind: 'beam' },
      { u: 0.295, v: 0.72, rx: 0.045, ry: 0.06, color: '255, 190, 86', speed: 2.3, phase: 1.6, kind: 'radial' },
    ],
    waterfalls: [],
    campfireUV: [0.30, 0.76],
    timeMachineUV: [0.85, 0.78],
    archwayUV: [0.715, 0.66],
    particleColor: '140, 238, 255',
    particleSecondary: '255, 218, 130',
    particleCount: 48,
    horizonGlow: 'rgba(72, 206, 255, 0.12)',
    floorShadowColor: 'rgba(6, 14, 26, 0.58)',
  },
  atlantis: {
    imageSrc: atlantisImg,
    ambientTone: 'cyan',
    skyMaxV: 0.36,
    walkBand: { minV: 0.72, maxV: 0.90 },
    showAirship: false,
    showBirds: true,
    birdCount: 8,
    showWolfCompanion: false,
    portalGlows: [
      { u: 0.456, v: 0.28, rx: 0.032, ry: 0.11, color: '110, 244, 255', speed: 1.5, phase: 0.2, kind: 'radial' },
      { u: 0.562, v: 0.42, rx: 0.032, ry: 0.10, color: '110, 244, 255', speed: 1.7, phase: 1.4, kind: 'radial' },
      { u: 0.81, v: 0.32, rx: 0.032, ry: 0.11, color: '110, 244, 255', speed: 1.3, phase: 2.3, kind: 'radial' },
    ],
    waterfalls: [
      { u: 0.72, vTop: 0.49, vBottom: 0.66, widthU: 0.10, color: '214, 252, 255' },
      { u: 0.75, vTop: 0.67, vBottom: 0.78, widthU: 0.09, color: '214, 252, 255' },
      { u: 0.91, vTop: 0.39, vBottom: 0.49, widthU: 0.075, color: '220, 252, 255' },
    ],
    campfireUV: [0.22, 0.82],
    timeMachineUV: [0.76, 0.82],
    archwayUV: [0.35, 0.66],
    particleColor: '150, 248, 255',
    particleSecondary: '255, 232, 168',
    particleCount: 36,
    horizonGlow: 'rgba(104, 235, 255, 0.12)',
    floorShadowColor: 'rgba(8, 32, 46, 0.45)',
  },
  tartaria: {
    imageSrc: `${import.meta.env.BASE_URL}assets/aistudio/1798743313596_6f1caa01.jpg`,
    ambientTone: 'amber',
    skyMaxV: 0.36,
    walkBand: { minV: 0.72, maxV: 0.90 },
    showAirship: true,
    airshipCount: 2,
    showBirds: true,
    birdCount: 8,
    showWolfCompanion: true,
    portalGlows: [
      { u: 0.50, v: 0.24, rx: 0.11, ry: 0.08, color: '255, 214, 128', speed: 1.2, phase: 0.2, kind: 'radial' },
      { u: 0.34, v: 0.42, rx: 0.06, ry: 0.07, color: '132, 234, 245', speed: 0.95, phase: 1.0, kind: 'radial' },
    ],
    waterfalls: [
      { u: 0.46, vTop: 0.56, vBottom: 0.80, widthU: 0.09, color: '232, 248, 255' },
      { u: 0.68, vTop: 0.58, vBottom: 0.78, widthU: 0.06, color: '232, 248, 255' },
    ],
    campfireUV: [0.18, 0.83],
    timeMachineUV: [0.74, 0.81],
    archwayUV: [0.24, 0.64],
    particleColor: '255, 216, 124',
    particleSecondary: '255, 174, 88',
    particleCount: 44,
    horizonGlow: 'rgba(255, 198, 96, 0.16)',
    floorShadowColor: 'rgba(28, 18, 8, 0.48)',
  },
  lemuria: {
    imageSrc: `${import.meta.env.BASE_URL}assets/aistudio/1798741834450_6dbda81b.jpg`,
    ambientTone: 'emerald',
    skyMaxV: 0.38,
    walkBand: { minV: 0.72, maxV: 0.90 },
    showAirship: false,
    showBirds: true,
    birdCount: 7,
    showWolfCompanion: true,
    portalGlows: [
      { u: 0.58, v: 0.32, rx: 0.08, ry: 0.12, color: '112, 255, 206', speed: 1.35, phase: 0, kind: 'radial' },
      { u: 0.34, v: 0.72, rx: 0.12, ry: 0.06, color: '255, 224, 152', speed: 1.0, phase: 1.4, kind: 'radial' },
    ],
    waterfalls: [
      { u: 0.45, vTop: 0.54, vBottom: 0.76, widthU: 0.07, color: '200, 255, 242' },
    ],
    campfireUV: [0.28, 0.82],
    timeMachineUV: [0.76, 0.82],
    archwayUV: [0.20, 0.65],
    particleColor: '118, 255, 210',
    particleSecondary: '255, 224, 168',
    particleCount: 50,
    horizonGlow: 'rgba(84, 244, 196, 0.14)',
    floorShadowColor: 'rgba(8, 28, 24, 0.46)',
  },
  shaolin: {
    imageSrc: shaolinLemuriaImg,
    ambientTone: 'sakura',
    skyMaxV: 0.35,
    walkBand: { minV: 0.72, maxV: 0.90 },
    showAirship: false,
    showBirds: true,
    birdCount: 9,
    showWolfCompanion: true,
    portalGlows: [
      { u: 0.185, v: 0.62, rx: 0.075, ry: 0.17, color: '82, 255, 162', speed: 1.3, phase: 0.3, kind: 'radial' },
      { u: 0.70, v: 0.36, rx: 0.08, ry: 0.08, color: '255, 212, 126', speed: 0.95, phase: 1.8, kind: 'radial' },
    ],
    waterfalls: [
      { u: 0.12, vTop: 0.20, vBottom: 0.48, widthU: 0.06, color: '215, 255, 245' },
      { u: 0.59, vTop: 0.66, vBottom: 0.86, widthU: 0.12, color: '215, 255, 245' },
      { u: 0.84, vTop: 0.64, vBottom: 0.82, widthU: 0.06, color: '215, 255, 245' },
    ],
    campfireUV: [0.34, 0.81],
    timeMachineUV: [0.76, 0.82],
    archwayUV: [0.185, 0.66],
    particleColor: '255, 186, 210',
    particleSecondary: '255, 232, 168',
    particleCount: 44,
    horizonGlow: 'rgba(255, 218, 178, 0.11)',
    floorShadowColor: 'rgba(14, 24, 18, 0.48)',
  },
  antiquity: {
    imageSrc: antiquityImg,
    ambientTone: 'gold',
    skyMaxV: 0.38,
    walkBand: { minV: 0.72, maxV: 0.90 },
    showAirship: false,
    showBirds: true,
    birdCount: 8,
    showWolfCompanion: true,
    portalGlows: [
      { u: 0.256, v: 0.86, rx: 0.036, ry: 0.048, color: '255, 188, 72', speed: 2.5, phase: 0, kind: 'radial' },
      { u: 0.78, v: 0.30, rx: 0.08, ry: 0.06, color: '255, 224, 134', speed: 0.9, phase: 1.1, kind: 'radial' },
    ],
    waterfalls: [],
    campfireUV: [0.256, 0.86],
    timeMachineUV: [0.74, 0.82],
    archwayUV: [0.19, 0.64],
    particleColor: '255, 224, 132',
    particleSecondary: '255, 164, 72',
    particleCount: 38,
    horizonGlow: 'rgba(255, 206, 112, 0.16)',
    floorShadowColor: 'rgba(38, 22, 8, 0.48)',
  },
  beyondIce: {
    imageSrc: beyondIceImg,
    ambientTone: 'ice',
    skyMaxV: 0.38,
    walkBand: { minV: 0.72, maxV: 0.90 },
    showAirship: false,
    showBirds: true,
    birdCount: 5,
    showWolfCompanion: true,
    portalGlows: [
      { u: 0.295, v: 0.56, rx: 0.12, ry: 0.24, color: '92, 232, 255', speed: 1.35, phase: 0, kind: 'radial' },
      { u: 0.64, v: 0.30, rx: 0.08, ry: 0.06, color: '170, 238, 255', speed: 0.8, phase: 1.2, kind: 'radial' },
    ],
    waterfalls: [],
    campfireUV: [0.18, 0.82],
    timeMachineUV: [0.80, 0.81],
    archwayUV: [0.295, 0.65],
    particleColor: '220, 248, 255',
    particleSecondary: '120, 224, 255',
    particleCount: 46,
    horizonGlow: 'rgba(130, 224, 255, 0.13)',
    floorShadowColor: 'rgba(12, 26, 42, 0.5)',
  },
};

export const SURFACE_KEYART_PREVIEW = surfaceImg;
