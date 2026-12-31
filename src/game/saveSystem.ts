import type { RealmLayer } from './data';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'cinematic';

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  lookSensitivity: number; // 0.4 .. 2.2
  joystickSize: number; // 0.8 .. 1.35
  leftHandedControls: boolean;
  invertY: boolean;
}

export interface GameSaveData {
  version: 1;
  savedAt: number;
  realm: RealmLayer;
  playerPos: [number, number, number];
  yaw: number;
  pitch: number;
  discoveredIds: string[];
  metIds: string[];
  artifactIds: string[];
  discoveredTechIds: string[];
  masteredTechIds: string[];
  techFrequencies: Record<string, number>;
  techPowerLevels: Record<string, number>;
  musicFrequency: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  activeProfileId?: string;
}

const SAVE_KEY = 'lkbr_save_v1';
const SETTINGS_KEY = 'lkbr_settings_v1';

export function detectRecommendedQuality(): GraphicsQuality {
  if (typeof navigator === 'undefined') return 'medium';
  try {
    const ua = navigator.userAgent || '';
    const isSoftware =
      Boolean(navigator.webdriver) || /HeadlessChrome|PhantomJS|SwiftShader/i.test(ua);
    if (isSoftware) return 'low';

    const cores = navigator.hardwareConcurrency || 4;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);

    if (mem <= 2 || cores <= 2) return 'low';
    if (isMobile) {
      if (mem <= 4 || cores <= 4) return 'medium';
      return 'high';
    }
    if (mem >= 8 && cores >= 8) return 'cinematic';
    return 'high';
  } catch {
    return 'medium';
  }
}

export function loadSettings(): GameSettings {
  const defaults: GameSettings = {
    graphicsQuality: detectRecommendedQuality(),
    lookSensitivity: 1.0,
    joystickSize: 1.0,
    leftHandedControls: false,
    invertY: false,
  };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const validQuality: GraphicsQuality[] = ['low', 'medium', 'high', 'cinematic'];
    return {
      graphicsQuality:
        parsed.graphicsQuality && validQuality.includes(parsed.graphicsQuality)
          ? parsed.graphicsQuality
          : defaults.graphicsQuality,
      lookSensitivity: Math.max(0.4, Math.min(2.2, Number(parsed.lookSensitivity) || 1.0)),
      joystickSize: Math.max(0.8, Math.min(1.35, Number(parsed.joystickSize) || 1.0)),
      leftHandedControls: Boolean(parsed.leftHandedControls),
      invertY: Boolean(parsed.invertY),
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function loadGameSave(): GameSaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameSaveData>;
    if (!parsed || parsed.version !== 1 || !parsed.realm || !Array.isArray(parsed.playerPos)) {
      return null;
    }
    return {
      version: 1,
      savedAt: Number(parsed.savedAt) || Date.now(),
      realm: parsed.realm,
      playerPos: [
        Number(parsed.playerPos[0]) || 0,
        Number(parsed.playerPos[1]) || 1.72,
        Number(parsed.playerPos[2]) || 11.4,
      ],
      yaw: Number(parsed.yaw) || 0,
      pitch: Number(parsed.pitch) || 0.04,
      discoveredIds: Array.isArray(parsed.discoveredIds) ? parsed.discoveredIds : [],
      metIds: Array.isArray(parsed.metIds) ? parsed.metIds : [],
      artifactIds: Array.isArray(parsed.artifactIds) ? parsed.artifactIds : [],
      discoveredTechIds: Array.isArray(parsed.discoveredTechIds) ? parsed.discoveredTechIds : [],
      masteredTechIds: Array.isArray(parsed.masteredTechIds) ? parsed.masteredTechIds : [],
      techFrequencies:
        parsed.techFrequencies && typeof parsed.techFrequencies === 'object' ? parsed.techFrequencies : {},
      techPowerLevels:
        parsed.techPowerLevels && typeof parsed.techPowerLevels === 'object' ? parsed.techPowerLevels : {},
      musicFrequency: Number(parsed.musicFrequency) || 432,
      musicVolume: typeof parsed.musicVolume === 'number' ? Math.max(0, Math.min(1, parsed.musicVolume)) : 0.72,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? Math.max(0, Math.min(1, parsed.sfxVolume)) : 0.8,
      muted: Boolean(parsed.muted),
      activeProfileId: typeof parsed.activeProfileId === 'string' ? parsed.activeProfileId : undefined,
    };
  } catch {
    return null;
  }
}

export function writeGameSave(data: GameSaveData): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearGameSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore storage errors
  }
}
