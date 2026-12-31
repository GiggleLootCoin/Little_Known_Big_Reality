import { HarmonicAudioEngine } from './audio';
import { drawCharacter2D, drawWolfCompanion2D } from './avatar2d';
import {
  getCharacterSprite,
  getNaturalCharacterFilter,
  preloadCharacterSprites,
  resolveGuestSpriteKey,
  resolveNpcSpriteKey,
} from './characterSprites';
import {
  ARCHWAY_Z,
  ARTIFACTS,
  ArtifactDef,
  CAMPFIRE_POS,
  CHARACTERS,
  CharacterDef,
  DISCOVERY_NODES,
  DiscoveryNodeDef,
  LIBRARY_LECTERNS,
  LibraryLecternDef,
  REALM_META,
  RealmLayer,
  TECH_STATIONS,
  TechStationDef,
  TIME_MACHINE_POS,
  TimeTravelGuestDef,
} from './data';
import { REALM_ART, RealmArtConfig } from './realmArt';
import type { GameSaveData, GraphicsQuality } from './saveSystem';
import { CharacterAppearance, PRESET_CHARACTER_PROFILES } from './characterTypes';
import {
  buildCamera3D,
  buildRealmProps3D,
  Camera3D,
  CompassPin,
  drawCompassHUD,
  drawSkyPanorama360,
  drawWorldProp3D,
  projectPoint3D,
  renderPerspectiveGround,
  screenToWorldGround,
  WorldProp3D,
} from './world3d';

export interface EngineCallbacks {
  onStateChange: (snapshot: EngineSnapshot) => void;
  onWebGLFallback?: () => void;
  onTimeMachineOpen?: () => void;
  onLoadProgress?: (progress: number, stage: string) => void;
  onMentorTeach?: (character: CharacterDef, question: string) => void;
}

export interface EngineSnapshot {
  mode: 'title' | 'playing';
  realm: RealmLayer;
  discoveredIds: string[];
  metIds: string[];
  artifactIds: string[];
  discoveredTechIds: string[];
  masteredTechIds: string[];
  techFrequencies: Record<string, number>;
  techPowerLevels: Record<string, number>;
  nearbyNode: DiscoveryNodeDef | null;
  nearbyCharacter: CharacterDef | null;
  nearbyLectern: LibraryLecternDef | null;
  nearbyArtifact: ArtifactDef | null;
  nearbyTech: TechStationDef | null;
  activeNode: DiscoveryNodeDef | null;
  activeCharacter: CharacterDef | null;
  activeLectern: LibraryLecternDef | null;
  activeArtifact: ArtifactDef | null;
  activeTech: TechStationDef | null;
  nearTimeMachine: boolean;
  nearTimeGuest: boolean;
  activeTimeGuest: TimeTravelGuestDef | null;
  summonedGuest: TimeTravelGuestDef | null;
  muted: boolean;
  musicFrequency: number;
  musicVolume: number;
  sfxVolume: number;
  transitioning: boolean;
  nearArchway: boolean;
  nearCampfire: boolean;
  sittingAtFire: boolean;
  pointerLocked: boolean;
  gamepadConnected: boolean;
  veilFlash: number;
  finaleActive: boolean;
  cameraMode: 'first-person' | 'cinematic' | 'overview';
}

interface PlacedItem3D<T> {
  def: T;
  x: number;
  y: number;
  z: number;
  phase: number;
}

interface AmbientMote3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  phase: number;
  secondary: boolean;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  r: number;
  color: string;
}

interface SoaringBird {
  u: number;
  v: number;
  speed: number;
  wingPhase: number;
  size: number;
  dir: 1 | -1;
}

interface AirshipSprite {
  u: number;
  v: number;
  speed: number;
  scale: number;
  bobPhase: number;
}

interface PulseWave3D {
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

interface Renderable3D {
  depth: number;
  draw: () => void;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function hexToRgbStr(hex: string): string {
  const c = (hex || '#e8cf9b').replace('#', '');
  const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c.padEnd(6, '8');
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return '232, 207, 155';
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

function colorIntToHex(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

function distXZ(x1: number, z1: number, x2: number, z2: number): number {
  return Math.hypot(x1 - x2, z1 - z2);
}

/**
 * Full 360-Degree Software-3D Perspective World Engine on Canvas 2D.
 * Zero WebGL fragility — delivers genuine open-world omnidirectional movement,
 * 360-degree camera look, perspective textured stone plazas & reflecting water,
 * depth-sorted 3D monuments & foliage, and photorealistic explorer/NPC figures.
 */
export class SanctuaryEngine {
  private mount: HTMLElement;
  private callbacks: EngineCallbacks;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio = new HarmonicAudioEngine();

  private images: Partial<Record<string, HTMLImageElement>> = {};
  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;

  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;

  // Game state
  private mode: 'title' | 'playing' = 'title';
  private realm: RealmLayer = 'surface';
  private cameraMode: 'first-person' | 'cinematic' | 'overview' = 'cinematic';
  private quality: GraphicsQuality = 'high';
  private lookSensitivity = 1.0;
  private invertY = false;

  private discoveredIds = new Set<string>();
  private metIds = new Set<string>();
  private artifactIds = new Set<string>();
  private discoveredTechIds = new Set<string>();
  private masteredTechIds = new Set<string>();
  private techFrequencies: Record<string, number> = {};
  private techPowerLevels: Record<string, number> = {};

  private activeNode: DiscoveryNodeDef | null = null;
  private activeCharacter: CharacterDef | null = null;
  private activeLectern: LibraryLecternDef | null = null;
  private activeArtifact: ArtifactDef | null = null;
  private activeTech: TechStationDef | null = null;
  private activeTimeGuest: TimeTravelGuestDef | null = null;
  private summonedGuest: TimeTravelGuestDef | null = null;

  private nearbyNode: DiscoveryNodeDef | null = null;
  private nearbyCharacter: CharacterDef | null = null;
  private nearbyLectern: LibraryLecternDef | null = null;
  private nearbyArtifact: ArtifactDef | null = null;
  private nearbyTech: TechStationDef | null = null;
  private nearTimeMachine = false;
  private nearTimeGuest = false;
  private nearArchway = false;
  private nearCampfire = false;

  private sittingAtFire = false;
  private uiOverlayOpen = false;
  private transitioning = false;
  private transitionTimer = 0;
  private pendingRealm: RealmLayer | null = null;
  private veilFlash = 0;
  private finaleActive = false;
  private activeProfileId: string | undefined = undefined;

  // True 3D World Player State (meters, Y = up relative to floorY)
  private playerX = 0;
  private playerZ = 11.4;
  private playerYaw = 0; // 0 = North (-Z)
  private camYaw = 0;
  private camPitch = 0.08;
  private camDistanceScale = 1.0;
  private playerFacing: 1 | -1 = 1;
  private walkPhase = 0;
  private speedRatio = 0;
  private jumpHeight = 0;
  private jumpVel = 0;
  private wolfX = -1.6;
  private wolfZ = 12.2;
  private footstepAccum = 0;

  // Walk-to-target in 3D ground coordinates + drag-look state
  private targetXZ: { x: number; z: number; pulse: number } | null = null;
  private pendingClickAction: (() => void) | null = null;
  private pointerDrag = { active: false, moved: false, startX: 0, startY: 0, lastX: 0, lastY: 0 };
  private hoverLabel: { text: string; sub: string; x: number; y: number } | null = null;
  private mousePos = { x: -100, y: -100 };

  // Current frame camera & landmarks
  private currentCam: Camera3D;
  private campfirePos: [number, number] = [-13.6, 4.4];
  private timeMachinePos: [number, number] = [9.4, -5.6];
  private archwayPos: [number, number] = [0, ARCHWAY_Z];

  // Input
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private touchSprint = false;
  private gamepadConnected = false;

  // Appearance
  private appearance: CharacterAppearance = PRESET_CHARACTER_PROFILES[0].appearance;

  // Placed 3D world entities & architecture for current realm
  private placedChars: PlacedItem3D<CharacterDef>[] = [];
  private placedLecterns: PlacedItem3D<LibraryLecternDef>[] = [];
  private placedArtifacts: PlacedItem3D<ArtifactDef>[] = [];
  private placedTech: PlacedItem3D<TechStationDef>[] = [];
  private placedNodes: PlacedItem3D<DiscoveryNodeDef>[] = [];
  private worldProps: WorldProp3D[] = [];

  // Living world VFX
  private motes: AmbientMote3D[] = [];
  private bursts: BurstParticle[] = [];
  private birds: SoaringBird[] = [];
  private airships: AirshipSprite[] = [];
  private pulses: PulseWave3D[] = [];

  private lastEmitTime = 0;
  private lastNearKey = '';

  constructor(mount: HTMLElement, callbacks: EngineCallbacks) {
    this.mount = mount;
    this.callbacks = callbacks;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'w-full h-full block cursor-pointer select-none';
    this.canvas.style.touchAction = 'none';
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.mount.innerHTML = '';
    this.mount.appendChild(this.canvas);

    this.currentCam = buildCamera3D(0, 2.5, 16, 0, 0.08, 1280, 720, 64);

    for (const s of TECH_STATIONS) {
      this.techFrequencies[s.id] = s.defaultHz;
      this.techPowerLevels[s.id] = 0.55;
    }

    this.handleResize();
    this.rebuildRealmLayout(this.realm);
    this.bindEvents();
    this.emitState(true);
    this.preloadArtwork();

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private preloadArtwork(): void {
    const uniqueUrls = Array.from(new Set(Object.values(REALM_ART).map((r) => r.imageSrc)));
    const total = uniqueUrls.length + 6;
    let loaded = 0;
    let spritesDone = 0;
    this.callbacks.onLoadProgress?.(10, 'Preparing open worlds & lifelike explorers…');

    const bumpProgress = (label: string) => {
      const done = loaded + spritesDone;
      const pct = Math.min(100, Math.round(10 + (done / total) * 90));
      this.callbacks.onLoadProgress?.(pct, done >= total ? 'Sanctuary ready' : label);
    };

    const stageLabels = [
      'Sculpting the Surface Sanctuary…',
      'Illuminating the Subterranean Vault…',
      'Raising the Citadel of Atlantis…',
      'Charting Beyond the Ice Wall…',
      'Awakening the Ancient Wonders…',
      'Kindling the Sacred Mountain Peaks…',
    ];

    uniqueUrls.forEach((url, idx) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (this.disposed) return;
        this.images[url] = img;
        loaded += 1;
        bumpProgress(stageLabels[idx % stageLabels.length]);
      };
      img.onerror = () => {
        if (this.disposed) return;
        loaded += 1;
        bumpProgress('Continuing…');
      };
      img.src = url;
    });

    preloadCharacterSprites((done) => {
      if (this.disposed) return;
      spritesDone = done;
      bumpProgress('Preparing lifelike explorers & companions…');
    });

    window.setTimeout(() => {
      if (!this.disposed) {
        this.callbacks.onLoadProgress?.(100, 'Sanctuary ready');
      }
    }, 4500);
  }

  private rebuildRealmLayout(realm: RealmLayer): void {
    const art = REALM_ART[realm];
    const meta = REALM_META[realm];
    const rMax = Math.max(8, meta.maxRadius - 2.2);

    const clampWorldPos = (wx: number, wz: number): [number, number] => {
      const len = Math.hypot(wx, wz);
      if (len > rMax) {
        const s = rMax / len;
        return [wx * s, wz * s];
      }
      return [wx, wz];
    };

    const chars = CHARACTERS.filter((c) => c.realm === realm);
    const lecterns = LIBRARY_LECTERNS.filter((l) => l.realm === realm);
    const artifacts = ARTIFACTS.filter((a) => a.realm === realm);
    const tech = TECH_STATIONS.filter((t) => t.realm === realm);
    const nodes = DISCOVERY_NODES.filter((n) => n.realm === realm);

    this.placedChars = chars.map((def, i) => {
      const [x, z] = clampWorldPos(def.position[0], def.position[2]);
      return { def, x, y: 0, z, phase: i * 1.13 + 0.4 };
    });
    this.placedLecterns = lecterns.map((def, i) => {
      const [x, z] = clampWorldPos(def.position[0], def.position[2]);
      return { def, x, y: 0, z, phase: i * 0.91 + 0.2 };
    });
    this.placedArtifacts = artifacts.map((def, i) => {
      const [x, z] = clampWorldPos(def.position[0], def.position[2]);
      return { def, x, y: 0, z, phase: i * 1.27 + 0.5 };
    });
    this.placedTech = tech.map((def, i) => {
      const [x, z] = clampWorldPos(def.position[0], def.position[2]);
      return { def, x, y: 0, z, phase: i * 0.83 + 0.3 };
    });
    this.placedNodes = nodes.map((def, i) => {
      const [x, z] = clampWorldPos(def.position[0], def.position[2]);
      return { def, x, y: 0, z, phase: i * 1.07 + 0.6 };
    });

    // Realm-authentic Campfire, Chronos Time Gate & Veil Archway landmarks
    if (realm === 'surface') {
      this.campfirePos = [CAMPFIRE_POS[0], CAMPFIRE_POS[2]];
      this.timeMachinePos = [TIME_MACHINE_POS[0], TIME_MACHINE_POS[2]];
      this.archwayPos = [0, ARCHWAY_Z];
    } else if (realm === 'hidden') {
      this.campfirePos = [-4.4, 5.2];
      this.timeMachinePos = [7.6, -2.2];
      this.archwayPos = [0, -11.5];
    } else {
      this.campfirePos = [-10.2, 6.4];
      this.timeMachinePos = [10.4, -5.8];
      this.archwayPos = [0, -20.5];
    }

    this.worldProps = buildRealmProps3D(realm);

    // Living sky life (birds & airships pan along 360° skybox)
    this.birds = art.showBirds
      ? Array.from({ length: art.birdCount }, () => ({
          u: Math.random(),
          v: 0.08 + Math.random() * 0.25,
          speed: 0.014 + Math.random() * 0.018,
          wingPhase: Math.random() * Math.PI * 2,
          size: 4.2 + Math.random() * 4.2,
          dir: Math.random() > 0.25 ? 1 : -1,
        }))
      : [];

    this.airships = art.showAirship
      ? Array.from({ length: art.airshipCount || 1 }, (_, i) => ({
          u: i === 0 ? 0.14 : 0.66,
          v: i === 0 ? 0.16 : 0.22,
          speed: i === 0 ? 0.005 : -0.004,
          scale: i === 0 ? 1.0 : 0.75,
          bobPhase: i * 2.1,
        }))
      : [];

    // True 3D ambient motes floating through the open plaza around the player
    const spread = Math.min(34, rMax * 0.9);
    this.motes = Array.from({ length: art.particleCount + 12 }, (_, i) => ({
      x: (Math.random() - 0.5) * spread * 2,
      y: 0.4 + Math.random() * 5.2,
      z: (Math.random() - 0.5) * spread * 2,
      vx: (Math.random() - 0.5) * 0.55 + (art.ambientTone === 'sakura' ? 0.45 : 0),
      vy: art.ambientTone === 'sakura' ? -(0.35 + Math.random() * 0.35) : 0.22 + Math.random() * 0.45,
      vz: (Math.random() - 0.5) * 0.55,
      r: 1.5 + Math.random() * 2.6,
      phase: Math.random() * Math.PI * 2,
      secondary: i % 3 === 0,
    }));

    this.bursts = [];
    this.pulses = [];
  }

  private resetPlayerToSpawn(realm: RealmLayer): void {
    const meta = REALM_META[realm];
    this.playerX = meta.spawnPos[0];
    this.playerZ = meta.spawnPos[2];
    this.playerYaw = meta.spawnYaw || 0;
    this.camYaw = this.playerYaw;
    this.camPitch = this.cameraMode === 'overview' ? 0.32 : this.cameraMode === 'cinematic' ? 0.11 : 0.02;
    this.wolfX = this.playerX - 1.5;
    this.wolfZ = this.playerZ + 0.9;
    this.targetXZ = null;
    this.pendingClickAction = null;
    this.sittingAtFire = false;
  }

  private computeActiveCamera(): Camera3D {
    const eyeHeight = this.sittingAtFire ? 1.05 : 1.76;
    const stepBob =
      this.cameraMode === 'first-person' && this.speedRatio > 0.1 && this.jumpHeight === 0
        ? Math.sin(this.walkPhase) * 0.045 * this.speedRatio
        : 0;

    if (this.cameraMode === 'first-person') {
      return buildCamera3D(
        this.playerX,
        eyeHeight + this.jumpHeight + stepBob,
        this.playerZ,
        this.camYaw,
        this.camPitch,
        this.viewW,
        this.viewH,
        66
      );
    }

    const baseDist = (this.cameraMode === 'overview' ? 11.2 : 5.4) * this.camDistanceScale;
    const baseHeight = (this.cameraMode === 'overview' ? 5.8 : 2.35) * this.camDistanceScale;

    // Position camera behind player opposite camYaw forward vector
    const fx0 = Math.sin(this.camYaw);
    const fz0 = -Math.cos(this.camYaw);
    const camX = this.playerX - fx0 * baseDist;
    const camZ = this.playerZ - fz0 * baseDist;
    const camY = Math.max(0.85, baseHeight + this.jumpHeight * 0.45 - Math.sin(this.camPitch) * 0.8);

    return buildCamera3D(
      camX,
      camY,
      camZ,
      this.camYaw,
      clamp(this.camPitch, -0.35, 0.56),
      this.viewW,
      this.viewH,
      62
    );
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('gamepadconnected', this.handleGamepadConnect);
    window.addEventListener('gamepaddisconnected', this.handleGamepadDisconnect);

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: true });
  }

  private handleResize = (): void => {
    const rect = this.mount.getBoundingClientRect();
    this.viewW = Math.max(1, Math.round(rect.width || window.innerWidth));
    this.viewH = Math.max(1, Math.round(rect.height || window.innerHeight));
    const maxDpr = this.quality === 'low' ? 1 : this.quality === 'medium' ? 1.5 : 2;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.canvas.width = Math.max(1, Math.floor(this.viewW * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.viewH * this.dpr));
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (this.uiOverlayOpen && e.code !== 'Escape') return;

    this.keys.add(e.code);

    if (this.mode === 'playing' && !this.hasActiveOverlay()) {
      if (e.code === 'KeyF') {
        e.preventDefault();
        this.jump();
      } else if (e.code === 'Space') {
        e.preventDefault();
        this.emitAetherPulse();
      } else if (e.code === 'KeyE' || e.code === 'Enter') {
        this.interactNearby();
      }
    }
    if (e.code === 'Escape' && this.hasActiveOverlay()) {
      this.closeOverlay();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleGamepadConnect = (): void => {
    this.gamepadConnected = true;
    this.emitState(true);
  };

  private handleGamepadDisconnect = (): void => {
    this.gamepadConnected = false;
    this.emitState(true);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'playing' || this.uiOverlayOpen || this.hasActiveOverlay()) return;
    this.audio.init();
    this.audio.resume();
    this.pointerDrag = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.mousePos = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    if (!this.pointerDrag.active) return;
    const dx = e.clientX - this.pointerDrag.lastX;
    const dy = e.clientY - this.pointerDrag.lastY;
    const totalMove = Math.hypot(e.clientX - this.pointerDrag.startX, e.clientY - this.pointerDrag.startY);

    if (totalMove > 7) {
      this.pointerDrag.moved = true;
      const sens = (this.lookSensitivity || 1) * 0.0046;
      // Seamless 360° horizontal orbit & vertical tilt
      this.camYaw = wrapAngle(this.camYaw + dx * sens);
      const ySign = this.invertY ? -1 : 1;
      this.camPitch = clamp(this.camPitch + dy * sens * 0.72 * ySign, -0.34, 0.52);
    }

    this.pointerDrag.lastX = e.clientX;
    this.pointerDrag.lastY = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.pointerDrag.active) return;
    const wasTap = !this.pointerDrag.moved;
    this.pointerDrag.active = false;
    if (!wasTap || this.mode !== 'playing' || this.uiOverlayOpen || this.hasActiveOverlay()) return;

    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    // 1. Check if player clicked on a 3D interactive figure/object/landmark
    const hit = this.pickInteractiveAt(sx, sy);
    if (hit) {
      this.targetXZ = { x: hit.x, z: hit.z, pulse: 0 };
      this.pendingClickAction = hit.action;
      if (distXZ(this.playerX, this.playerZ, hit.x, hit.z) < 4.4) {
        this.pendingClickAction = null;
        this.targetXZ = null;
        hit.action();
      }
      return;
    }

    // 2. Cast exact 3D ground ray at cursor/tap and walk there across the 3D terrain!
    const groundPt = screenToWorldGround(this.currentCam, sx, sy);
    if (groundPt) {
      const rMax = Math.max(8, REALM_META[this.realm].maxRadius - 2.0);
      const dist = Math.hypot(groundPt.x, groundPt.z);
      const gx = dist > rMax ? (groundPt.x / dist) * rMax : groundPt.x;
      const gz = dist > rMax ? (groundPt.z / dist) * rMax : groundPt.z;
      this.targetXZ = { x: gx, z: gz, pulse: 1.0 };
      this.pendingClickAction = null;
      if (this.sittingAtFire) this.standFromCampfire();
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.mode !== 'playing' || this.uiOverlayOpen) return;
    this.camDistanceScale = clamp(this.camDistanceScale + e.deltaY * 0.0008, 0.72, 1.85);
  };

  private pickInteractiveAt(sx: number, sy: number): { x: number; z: number; action: () => void } | null {
    const cam = this.currentCam;

    // Check closest matching item on screen (characters first)
    for (const pc of this.placedChars) {
      const pr = projectPoint3D(cam, pc.x, 0.9, pc.z);
      if (pr && pr.cz < 48 && Math.hypot(sx - pr.sx, sy - pr.sy) < Math.max(30, pr.scale * 0.65)) {
        return { x: pc.x, z: pc.z, action: () => this.activateCharacter(pc.def) };
      }
    }

    if (this.summonedGuest) {
      const gx = this.timeMachinePos[0] - 2.0;
      const gz = this.timeMachinePos[1] + 1.0;
      const pr = projectPoint3D(cam, gx, 0.9, gz);
      if (pr && pr.cz < 48 && Math.hypot(sx - pr.sx, sy - pr.sy) < Math.max(30, pr.scale * 0.65)) {
        return {
          x: gx,
          z: gz,
          action: () => {
            this.activeTimeGuest = this.summonedGuest;
            this.audio.playCharacterGreeting(528);
            this.emitState(true);
          },
        };
      }
    }

    for (const st of this.placedTech) {
      const pr = projectPoint3D(cam, st.x, 1.2, st.z);
      if (pr && pr.cz < 48 && Math.hypot(sx - pr.sx, sy - pr.sy) < Math.max(26, pr.scale * 0.75)) {
        return {
          x: st.x,
          z: st.z,
          action: () => {
            this.discoveredTechIds.add(st.def.id);
            this.activeTech = st.def;
            this.audio.playTechActivate(this.techFrequencies[st.def.id] ?? st.def.defaultHz, 0.85);
            this.emitState(true);
          },
        };
      }
    }

    for (const l of this.placedLecterns) {
      const pr = projectPoint3D(cam, l.x, 0.85, l.z);
      if (pr && pr.cz < 48 && Math.hypot(sx - pr.sx, sy - pr.sy) < Math.max(24, pr.scale * 0.65)) {
        return {
          x: l.x,
          z: l.z,
          action: () => {
            this.activeLectern = l.def;
            this.audio.playBookOpen();
            this.emitState(true);
          },
        };
      }
    }

    for (const a of this.placedArtifacts) {
      const pr = projectPoint3D(cam, a.x, 0.9, a.z);
      if (pr && pr.cz < 48 && Math.hypot(sx - pr.sx, sy - pr.sy) < Math.max(24, pr.scale * 0.65)) {
        return {
          x: a.x,
          z: a.z,
          action: () => {
            this.artifactIds.add(a.def.id);
            this.activeArtifact = a.def;
            this.audio.playDiscoveryChime(a.def.frequencyHz, [1, 1.25, 1.5]);
            this.spawnBurst(pr.sx, pr.sy, a.def.accentHex, 24);
            this.emitState(true);
          },
        };
      }
    }

    for (const n of this.placedNodes) {
      const pr = projectPoint3D(cam, n.x, 1.1, n.z);
      if (pr && pr.cz < 64 && Math.hypot(sx - pr.sx, sy - pr.sy) < Math.max(26, pr.scale * 0.72)) {
        return {
          x: n.x,
          z: n.z,
          action: () => {
            this.discoveredIds.add(n.def.id);
            this.activeNode = n.def;
            this.audio.playDiscoveryChime(n.def.frequencyHz, n.def.chordRatios);
            this.spawnBurst(pr.sx, pr.sy, n.def.accentHex, 24);
            this.checkFinale();
            this.emitState(true);
          },
        };
      }
    }

    const firePr = projectPoint3D(cam, this.campfirePos[0], 0.5, this.campfirePos[1]);
    if (firePr && firePr.cz < 48 && Math.hypot(sx - firePr.sx, sy - firePr.sy) < Math.max(28, firePr.scale * 0.95)) {
      return { x: this.campfirePos[0], z: this.campfirePos[1], action: () => this.sitAtCampfire() };
    }

    const tmPr = projectPoint3D(cam, this.timeMachinePos[0], 1.6, this.timeMachinePos[1]);
    if (tmPr && tmPr.cz < 55 && Math.hypot(sx - tmPr.sx, sy - tmPr.sy) < Math.max(32, tmPr.scale * 1.15)) {
      return {
        x: this.timeMachinePos[0],
        z: this.timeMachinePos[1],
        action: () => {
          this.audio.playTimeJump();
          this.callbacks.onTimeMachineOpen?.();
        },
      };
    }

    const archPr = projectPoint3D(cam, this.archwayPos[0], 2.5, this.archwayPos[1]);
    if (archPr && archPr.cz < 55 && Math.hypot(sx - archPr.sx, sy - archPr.sy) < Math.max(38, archPr.scale * 1.65)) {
      return {
        x: this.archwayPos[0],
        z: this.archwayPos[1],
        action: () => {
          const nextRealm: RealmLayer = this.realm === 'surface' ? 'hidden' : 'surface';
          this.travelToRealm(nextRealm);
        },
      };
    }

    return null;
  }

  private hasActiveOverlay(): boolean {
    return Boolean(
      this.activeNode ||
      this.activeCharacter ||
      this.activeLectern ||
      this.activeArtifact ||
      this.activeTech ||
      this.activeTimeGuest
    );
  }

  private activateCharacter(charDef: CharacterDef): void {
    this.metIds.add(charDef.id);
    this.activeCharacter = charDef;
    this.audio.playCharacterGreeting(charDef.greetingHz);
    const placed = this.placedChars.find((c) => c.def.id === charDef.id);
    if (placed) {
      const pr = projectPoint3D(this.currentCam, placed.x, 1.3, placed.z);
      if (pr) this.spawnBurst(pr.sx, pr.sy, charDef.accentHex, 20);
    }
    this.checkFinale();
    this.emitState(true);
  }

  private checkFinale(): void {
    if (this.discoveredIds.size >= DISCOVERY_NODES.length && this.metIds.size >= Math.min(8, CHARACTERS.length)) {
      if (!this.finaleActive) {
        this.finaleActive = true;
        this.audio.playFinaleHarmony();
      }
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    const rgb = hexToRgbStr(color);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 48 + Math.random() * 145;
      this.bursts.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.55,
        r: 2.2 + Math.random() * 3.8,
        color: rgb,
      });
    }
  }

  private emitState(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastEmitTime < 65) return;
    this.lastEmitTime = now;

    this.callbacks.onStateChange({
      mode: this.mode,
      realm: this.realm,
      discoveredIds: Array.from(this.discoveredIds),
      metIds: Array.from(this.metIds),
      artifactIds: Array.from(this.artifactIds),
      discoveredTechIds: Array.from(this.discoveredTechIds),
      masteredTechIds: Array.from(this.masteredTechIds),
      techFrequencies: { ...this.techFrequencies },
      techPowerLevels: { ...this.techPowerLevels },
      nearbyNode: this.nearbyNode,
      nearbyCharacter: this.nearbyCharacter,
      nearbyLectern: this.nearbyLectern,
      nearbyArtifact: this.nearbyArtifact,
      nearbyTech: this.nearbyTech,
      activeNode: this.activeNode,
      activeCharacter: this.activeCharacter,
      activeLectern: this.activeLectern,
      activeArtifact: this.activeArtifact,
      activeTech: this.activeTech,
      nearTimeMachine: this.nearTimeMachine,
      nearTimeGuest: this.nearTimeGuest,
      activeTimeGuest: this.activeTimeGuest,
      summonedGuest: this.summonedGuest,
      muted: this.audio.getMuted(),
      musicFrequency: this.audio.getMusicFrequency(),
      musicVolume: this.audio.getVolumes().music,
      sfxVolume: this.audio.getVolumes().sfx,
      transitioning: this.transitioning,
      nearArchway: this.nearArchway,
      nearCampfire: this.nearCampfire,
      sittingAtFire: this.sittingAtFire,
      pointerLocked: false,
      gamepadConnected: this.gamepadConnected,
      veilFlash: this.veilFlash,
      finaleActive: this.finaleActive,
      cameraMode: this.cameraMode,
    });
  }

  private updateProximity(): void {
    const maxD = 4.2;

    let bestChar: CharacterDef | null = null;
    let bestCharD = maxD;
    for (const c of this.placedChars) {
      const d = distXZ(this.playerX, this.playerZ, c.x, c.z);
      if (d < bestCharD) {
        bestCharD = d;
        bestChar = c.def;
      }
    }

    let bestLectern: LibraryLecternDef | null = null;
    let bestLecternD = maxD;
    for (const l of this.placedLecterns) {
      const d = distXZ(this.playerX, this.playerZ, l.x, l.z);
      if (d < bestLecternD) {
        bestLecternD = d;
        bestLectern = l.def;
      }
    }

    let bestArtifact: ArtifactDef | null = null;
    let bestArtifactD = maxD;
    for (const a of this.placedArtifacts) {
      const d = distXZ(this.playerX, this.playerZ, a.x, a.z);
      if (d < bestArtifactD) {
        bestArtifactD = d;
        bestArtifact = a.def;
      }
    }

    let bestTech: TechStationDef | null = null;
    let bestTechD = maxD + 0.6;
    for (const t of this.placedTech) {
      const d = distXZ(this.playerX, this.playerZ, t.x, t.z);
      if (d < bestTechD) {
        bestTechD = d;
        bestTech = t.def;
      }
    }

    let bestNode: DiscoveryNodeDef | null = null;
    let bestNodeD = maxD + 0.8;
    for (const n of this.placedNodes) {
      const d = distXZ(this.playerX, this.playerZ, n.x, n.z);
      if (d < bestNodeD) {
        bestNodeD = d;
        bestNode = n.def;
      }
    }

    this.nearbyCharacter = bestChar;
    this.nearbyLectern = bestLectern;
    this.nearbyArtifact = bestArtifact;
    this.nearbyTech = bestTech;
    this.nearbyNode = bestNode;
    this.nearCampfire = distXZ(this.playerX, this.playerZ, this.campfirePos[0], this.campfirePos[1]) < 4.4;
    this.nearTimeMachine = distXZ(this.playerX, this.playerZ, this.timeMachinePos[0], this.timeMachinePos[1]) < 4.8;
    this.nearArchway = distXZ(this.playerX, this.playerZ, this.archwayPos[0], this.archwayPos[1]) < 5.0;
    this.nearTimeGuest = Boolean(
      this.summonedGuest &&
      distXZ(this.playerX, this.playerZ, this.timeMachinePos[0] - 2.0, this.timeMachinePos[1] + 1.0) < 4.4
    );

    const key = [
      this.nearbyCharacter?.id || '',
      this.nearbyLectern?.id || '',
      this.nearbyArtifact?.id || '',
      this.nearbyTech?.id || '',
      this.nearbyNode?.id || '',
      this.nearCampfire ? '1' : '0',
      this.nearTimeMachine ? '1' : '0',
      this.nearArchway ? '1' : '0',
      this.nearTimeGuest ? '1' : '0',
    ].join('|');

    if (key !== this.lastNearKey) {
      this.lastNearKey = key;
      this.emitState(true);
    }
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    this.update(dt);
    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    const meta = REALM_META[this.realm];

    if (this.transitioning) {
      this.transitionTimer += dt;
      if (this.transitionTimer < 0.36) {
        this.veilFlash = Math.min(1, this.transitionTimer / 0.36);
      } else {
        if (this.pendingRealm) {
          const next = this.pendingRealm;
          this.pendingRealm = null;
          this.realm = next;
          this.rebuildRealmLayout(next);
          this.resetPlayerToSpawn(next);
          this.audio.setRealm(next);
          this.emitState(true);
        }
        this.veilFlash = Math.max(0, 1 - (this.transitionTimer - 0.36) / 0.5);
        if (this.transitionTimer >= 0.88) {
          this.transitioning = false;
          this.veilFlash = 0;
          this.emitState(true);
        }
      }
    } else if (this.veilFlash > 0) {
      this.veilFlash = Math.max(0, this.veilFlash - dt * 1.8);
    }

    // Living sky objects
    for (const b of this.birds) {
      b.u += b.speed * b.dir * dt;
      b.wingPhase += dt * (6.2 + b.speed * 110);
      if (b.dir === 1 && b.u > 1.15) b.u = -0.15;
      if (b.dir === -1 && b.u < -0.15) b.u = 1.15;
    }
    for (const s of this.airships) {
      s.u += s.speed * dt;
      if (s.speed > 0 && s.u > 1.18) s.u = -0.18;
      if (s.speed < 0 && s.u < -0.18) s.u = 1.18;
    }

    // 3D ambient motes drifting across the plaza
    const spread = Math.min(34, meta.maxRadius * 0.9);
    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(this.elapsed * 0.9 + m.phase) * 0.25) * dt;
      m.y += m.vy * dt;
      m.z += (m.vz + Math.cos(this.elapsed * 0.8 + m.phase) * 0.25) * dt;
      if (m.y > 6.2) m.y = 0.25;
      if (m.y < 0.2) m.y = 5.6;
      if (m.x > spread) m.x = -spread;
      if (m.x < -spread) m.x = spread;
      if (m.z > spread) m.z = -spread;
      if (m.z < -spread) m.z = spread;
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const bp = this.bursts[i];
      bp.life += dt;
      bp.x += bp.vx * dt;
      bp.y += bp.vy * dt;
      bp.vy += 120 * dt;
      if (bp.life >= bp.maxLife) this.bursts.splice(i, 1);
    }

    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const pw = this.pulses[i];
      pw.radius += dt * 16.5;
      pw.alpha = Math.max(0, 1 - pw.radius / pw.maxRadius);
      if (pw.radius >= pw.maxRadius) this.pulses.splice(i, 1);
    }

    // Omnidirectional 360-Degree 3D Movement
    if (this.mode === 'playing' && !this.uiOverlayOpen && !this.hasActiveOverlay()) {
      let strafe = this.joyX;
      let forward = -this.joyY; // joyY < 0 pushes forward on screen touch joystick
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;

      // Optional keyboard yaw turning with Q/Z or right stick on gamepad
      if (this.keys.has('KeyQ')) this.camYaw = wrapAngle(this.camYaw - 1.9 * dt);
      if (this.keys.has('KeyC')) this.camYaw = wrapAngle(this.camYaw + 1.9 * dt);

      const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
      const pad = pads && pads[0];
      if (pad) {
        if (Math.abs(pad.axes[0]) > 0.16) strafe += pad.axes[0];
        if (Math.abs(pad.axes[1]) > 0.16) forward -= pad.axes[1];
        if (Math.abs(pad.axes[2]) > 0.16) {
          this.camYaw = wrapAngle(this.camYaw + pad.axes[2] * 2.4 * this.lookSensitivity * dt);
        }
        if (Math.abs(pad.axes[3]) > 0.16) {
          const ySign = this.invertY ? -1 : 1;
          this.camPitch = clamp(this.camPitch + pad.axes[3] * 1.6 * ySign * dt, -0.34, 0.52);
        }
      }

      const sprinting = this.touchSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      const rMax = Math.max(8, meta.maxRadius - 2.0);
      const inputLen = Math.hypot(strafe, forward);

      if (inputLen > 0.08) {
        this.targetXZ = null;
        this.pendingClickAction = null;
        if (this.sittingAtFire) this.standFromCampfire();

        const nS = strafe / Math.max(1, inputLen);
        const nF = forward / Math.max(1, inputLen);

        // Camera forward (fx0, fz0) & camera right (rx, rz)
        const fx0 = Math.sin(this.camYaw);
        const fz0 = -Math.cos(this.camYaw);
        const rx = Math.cos(this.camYaw);
        const rz = Math.sin(this.camYaw);

        const moveX = fx0 * nF + rx * nS;
        const moveZ = fz0 * nF + rz * nS;
        const speed = sprinting ? 13.5 : 7.6;

        this.playerX += moveX * speed * dt;
        this.playerZ += moveZ * speed * dt;
        this.playerYaw = Math.atan2(moveX, -moveZ);
        if (Math.abs(nS) > 0.14) this.playerFacing = nS >= 0 ? 1 : -1;
        this.speedRatio = sprinting ? 1.0 : 0.68;
      } else if (this.targetXZ) {
        this.targetXZ.pulse = Math.max(0, this.targetXZ.pulse - dt * 1.6);
        const dx = this.targetXZ.x - this.playerX;
        const dz = this.targetXZ.z - this.playerZ;
        const d = Math.hypot(dx, dz);
        if (d < 0.45) {
          this.targetXZ = null;
          this.speedRatio = 0;
          if (this.pendingClickAction) {
            const fn = this.pendingClickAction;
            this.pendingClickAction = null;
            fn();
          }
        } else {
          const spd = 9.2;
          const step = Math.min(d, spd * dt);
          const dirX = dx / d;
          const dirZ = dz / d;
          this.playerX += dirX * step;
          this.playerZ += dirZ * step;
          this.playerYaw = Math.atan2(dirX, -dirZ);
          const rightDot = dirX * Math.cos(this.camYaw) + dirZ * Math.sin(this.camYaw);
          if (Math.abs(rightDot) > 0.12) this.playerFacing = rightDot >= 0 ? 1 : -1;
          this.speedRatio = 0.78;
        }
      } else {
        this.speedRatio = Math.max(0, this.speedRatio - dt * 5.2);
      }

      // Clamp player cleanly within circular world radius
      const pDist = Math.hypot(this.playerX, this.playerZ);
      if (pDist > rMax) {
        this.playerX = (this.playerX / pDist) * rMax;
        this.playerZ = (this.playerZ / pDist) * rMax;
      }

      // Footsteps & stride bob
      if (this.speedRatio > 0.08 && this.jumpHeight === 0) {
        this.walkPhase += dt * (6.8 + this.speedRatio * 5.4);
        this.footstepAccum += dt * (this.speedRatio > 0.8 ? 3.2 : 2.1);
        if (this.footstepAccum >= 1) {
          this.footstepAccum = 0;
          const mat = this.realm === 'beyondIce' ? 'ice' : pDist > 21 ? 'grass' : 'stone';
          this.audio.playFootstep(mat, this.speedRatio > 0.8);
        }
      }

      // Jump gravity
      if (this.jumpHeight > 0 || this.jumpVel !== 0) {
        this.jumpHeight += this.jumpVel * dt;
        this.jumpVel -= 18.5 * dt;
        if (this.jumpHeight <= 0) {
          this.jumpHeight = 0;
          this.jumpVel = 0;
        }
      }

      this.updateProximity();
    }

    // Companion wolf trails smoothly behind-left of explorer in 3D space
    const wolfSideX = -Math.cos(this.playerYaw) * 1.45 - Math.sin(this.playerYaw) * 1.1;
    const wolfSideZ = -Math.sin(this.playerYaw) * 1.45 + Math.cos(this.playerYaw) * 1.1;
    const desiredWX = this.playerX + wolfSideX;
    const desiredWZ = this.playerZ + wolfSideZ;
    this.wolfX += (desiredWX - this.wolfX) * Math.min(1, dt * 3.8);
    this.wolfZ += (desiredWZ - this.wolfZ) * Math.min(1, dt * 3.8);

    // Update live hover label
    if (this.mode === 'playing' && !this.hasActiveOverlay() && !this.uiOverlayOpen) {
      this.updateHoverLabel();
    } else {
      this.hoverLabel = null;
    }
  }

  private updateHoverLabel(): void {
    const cam = this.currentCam;
    const { x: mx, y: my } = this.mousePos;

    for (const c of this.placedChars) {
      const pr = projectPoint3D(cam, c.x, 1.0, c.z);
      if (pr && pr.cz < 48 && Math.hypot(mx - pr.sx, my - pr.sy) < Math.max(28, pr.scale * 0.65)) {
        const top = projectPoint3D(cam, c.x, 2.05, c.z);
        this.hoverLabel = { text: c.def.name, sub: c.def.role, x: pr.sx, y: (top ? top.sy : pr.sy - 60) - 10 };
        return;
      }
    }
    for (const st of this.placedTech) {
      const pr = projectPoint3D(cam, st.x, 1.2, st.z);
      if (pr && pr.cz < 48 && Math.hypot(mx - pr.sx, my - pr.sy) < Math.max(24, pr.scale * 0.72)) {
        this.hoverLabel = { text: st.def.name, sub: st.def.category, x: pr.sx, y: pr.sy - 36 };
        return;
      }
    }
    for (const l of this.placedLecterns) {
      const pr = projectPoint3D(cam, l.x, 0.85, l.z);
      if (pr && pr.cz < 48 && Math.hypot(mx - pr.sx, my - pr.sy) < Math.max(22, pr.scale * 0.65)) {
        this.hoverLabel = { text: l.def.label, sub: l.def.libraryName, x: pr.sx, y: pr.sy - 36 };
        return;
      }
    }
    for (const a of this.placedArtifacts) {
      const pr = projectPoint3D(cam, a.x, 0.9, a.z);
      if (pr && pr.cz < 48 && Math.hypot(mx - pr.sx, my - pr.sy) < Math.max(22, pr.scale * 0.65)) {
        this.hoverLabel = { text: a.def.title, sub: a.def.subtitle, x: pr.sx, y: pr.sy - 36 };
        return;
      }
    }
    for (const n of this.placedNodes) {
      const pr = projectPoint3D(cam, n.x, 1.1, n.z);
      if (pr && pr.cz < 64 && Math.hypot(mx - pr.sx, my - pr.sy) < Math.max(24, pr.scale * 0.72)) {
        this.hoverLabel = { text: n.def.title, sub: `${n.def.frequencyHz} Hz · ${n.def.theme}`, x: pr.sx, y: pr.sy - 38 };
        return;
      }
    }
    const tmPr = projectPoint3D(cam, this.timeMachinePos[0], 1.6, this.timeMachinePos[1]);
    if (tmPr && tmPr.cz < 55 && Math.hypot(mx - tmPr.sx, my - tmPr.sy) < Math.max(30, tmPr.scale * 1.15)) {
      this.hoverLabel = { text: 'Chronos Time Gate', sub: 'Summon any historical era', x: tmPr.sx, y: tmPr.sy - 56 };
      return;
    }
    const archPr = projectPoint3D(cam, this.archwayPos[0], 2.5, this.archwayPos[1]);
    if (archPr && archPr.cz < 55 && Math.hypot(mx - archPr.sx, my - archPr.sy) < Math.max(36, archPr.scale * 1.6)) {
      this.hoverLabel = {
        text: this.realm === 'surface' ? 'Enter Hidden Sanctuary' : 'Return to Surface',
        sub: 'Portal Gate',
        x: archPr.sx,
        y: archPr.sy - 48,
      };
      return;
    }
    this.hoverLabel = null;
  }

  private render(): void {
    if (this.mode === 'title') {
      this.renderTitleHeroScene();
      return;
    }

    const ctx = this.ctx;
    const art = REALM_ART[this.realm];
    const meta = REALM_META[this.realm];
    const cam = this.computeActiveCamera();
    this.currentCam = cam;

    ctx.fillStyle = '#090d14';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // 1. Seamless 360° Cylindrical Skybox & Distant Citadel Skyline
    const img = this.images[art.imageSrc];
    drawSkyPanorama360(ctx, cam, img, this.realm, {
      top: colorIntToHex(meta.skyTop),
      mid: colorIntToHex(meta.skyMid),
      horizon: colorIntToHex(meta.skyHorizon),
    });

    // 2. Animated Sky Airships & Birds across 360° skybox
    if (this.realm !== 'surface') {
      this.drawSkyAirships(ctx, cam);
    }
    this.drawSkyBirds(ctx, cam);

    // 3. True 3D Perspective-Projected Ground Plane, Bridges & Reflecting Water Canals
    const bufW = this.quality === 'low' ? 220 : this.quality === 'medium' ? 280 : 340;
    const bufH = Math.round(bufW * (this.viewH / Math.max(1, this.viewW)));
    renderPerspectiveGround(ctx, cam, this.realm, this.elapsed, bufW, Math.max(120, bufH));

    // 4. Ground Click-to-Walk Destination Ring & 3D Aether Pulse Waves
    this.drawGroundIndicators(ctx, cam);

    // 5. Gather ALL 3D Entities, Architecture, Landmarks, Wolf & Player for Back-to-Front Depth Sorting
    const queue: Renderable3D[] = [];

    // Architectural & botanical props (columns, arched gates, pavilions, hangars, oaks, palms, sakura, pines)
    for (const prop of this.worldProps) {
      const pr = projectPoint3D(cam, prop.x, 0, prop.z);
      if (!pr || pr.cz > 125) continue;
      queue.push({
        depth: pr.cz,
        draw: () => drawWorldProp3D(ctx, cam, prop, this.elapsed),
      });
    }

    // Campfire
    const firePr = projectPoint3D(cam, this.campfirePos[0], 0, this.campfirePos[1]);
    if (firePr && firePr.cz < 95) {
      queue.push({
        depth: firePr.cz,
        draw: () => this.drawCampfire3D(ctx, cam),
      });
    }

    // Chronos Time Gate
    const tmPr = projectPoint3D(cam, this.timeMachinePos[0], 0, this.timeMachinePos[1]);
    if (tmPr && tmPr.cz < 105) {
      queue.push({
        depth: tmPr.cz,
        draw: () => this.drawTimeGate3D(ctx, cam),
      });
    }

    // Veil Portal Beacon
    const archPr = projectPoint3D(cam, this.archwayPos[0], 0, this.archwayPos[1]);
    if (archPr && archPr.cz < 105) {
      queue.push({
        depth: archPr.cz,
        draw: () => this.drawVeilPortal3D(ctx, cam),
      });
    }

    // Discovery Crystal Nodes
    for (const n of this.placedNodes) {
      const pr = projectPoint3D(cam, n.x, 0, n.z);
      if (!pr || pr.cz > 95) continue;
      queue.push({
        depth: pr.cz,
        draw: () => this.drawNode3D(ctx, cam, n),
      });
    }

    // Artifacts
    for (const a of this.placedArtifacts) {
      const pr = projectPoint3D(cam, a.x, 0, a.z);
      if (!pr || pr.cz > 85) continue;
      queue.push({
        depth: pr.cz,
        draw: () => this.drawArtifact3D(ctx, cam, a),
      });
    }

    // Library Lecterns
    for (const l of this.placedLecterns) {
      const pr = projectPoint3D(cam, l.x, 0, l.z);
      if (!pr || pr.cz > 85) continue;
      queue.push({
        depth: pr.cz,
        draw: () => this.drawLectern3D(ctx, cam, l),
      });
    }

    // Tech Stations
    for (const st of this.placedTech) {
      const pr = projectPoint3D(cam, st.x, 0, st.z);
      if (!pr || pr.cz > 90) continue;
      queue.push({
        depth: pr.cz,
        draw: () => this.drawTechStation3D(ctx, cam, st),
      });
    }

    // Historical & Fictional NPCs (true depth-sorted photorealistic figures)
    for (const c of this.placedChars) {
      const pr = projectPoint3D(cam, c.x, 0, c.z);
      if (!pr || pr.cz > 85) continue;
      queue.push({
        depth: pr.cz,
        draw: () => this.drawCharacter3D(ctx, cam, c),
      });
    }

    // Summoned Time Travel Guest
    if (this.summonedGuest) {
      const gx = this.timeMachinePos[0] - 2.0;
      const gz = this.timeMachinePos[1] + 1.0;
      const pr = projectPoint3D(cam, gx, 0, gz);
      if (pr && pr.cz < 85) {
        queue.push({
          depth: pr.cz,
          draw: () => this.drawSummonedGuest3D(ctx, cam, gx, gz),
        });
      }
    }

    // Silver Timber Wolf Companion & Player Explorer (in 3rd-person / overview modes)
    if (this.cameraMode !== 'first-person') {
      if (art.showWolfCompanion) {
        const wPr = projectPoint3D(cam, this.wolfX, 0, this.wolfZ);
        if (wPr && wPr.cz > 0.35) {
          const wScale = clamp((0.88 * cam.focal) / wPr.cz / 88, 0.14, 2.2);
          const relYaw = wrapAngle(this.playerYaw - cam.yaw);
          const wFacing: 1 | -1 = Math.sin(relYaw) < -0.15 ? -1 : 1;
          queue.push({
            depth: wPr.cz,
            draw: () =>
              drawWolfCompanion2D(
                ctx,
                wPr.sx,
                wPr.sy,
                wScale,
                this.elapsed,
                this.walkPhase,
                this.speedRatio,
                wFacing
              ),
          });
        }
      }

      const pPr = projectPoint3D(cam, this.playerX, 0, this.playerZ);
      if (pPr && pPr.cz > 0.45) {
        const pScale = clamp((1.84 * cam.focal) / pPr.cz / 192, 0.16, 2.4);
        const relYaw = wrapAngle(this.playerYaw - cam.yaw);
        queue.push({
          depth: pPr.cz,
          draw: () =>
            drawCharacter2D(ctx, this.appearance, {
              x: pPr.sx,
              y: pPr.sy,
              scale: pScale,
              time: this.elapsed,
              walkPhase: this.walkPhase,
              speedRatio: this.speedRatio,
              facing: this.playerFacing,
              viewAngle: relYaw * 0.42,
              sitting: this.sittingAtFire,
              jumpOffset: this.jumpHeight * pPr.scale,
              windStrength: 1.0,
              profileId: this.activeProfileId,
            }),
        });
      }
    }

    // Painter's Algorithm sort (farthest -> nearest)
    queue.sort((a, b) => b.depth - a.depth);
    for (const item of queue) {
      item.draw();
    }

    // 6. Volumetric 3D Ambient Motes
    this.drawAmbientMotes3D(ctx, cam, art);

    // 7. Celebratory interactive sparkles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const bp of this.bursts) {
      const a = Math.max(0, 1 - bp.life / bp.maxLife);
      ctx.fillStyle = `rgba(${bp.color}, ${a})`;
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, bp.r * a + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 8. Top-center Cardinal Compass HUD so player knows orientation in all 360°
    if (!this.hasActiveOverlay() && !this.uiOverlayOpen) {
      const pins: CompassPin[] = [
        ...this.placedNodes
          .filter((n) => !this.discoveredIds.has(n.def.id))
          .map((n) => ({ x: n.x, z: n.z, color: n.def.accentHex, priority: 2 })),
        ...this.placedChars
          .filter((c) => !this.metIds.has(c.def.id))
          .map((c) => ({ x: c.x, z: c.z, color: c.def.accentHex, priority: 1 })),
        { x: this.archwayPos[0], z: this.archwayPos[1], color: '#78e8ff', priority: 2 },
        { x: this.timeMachinePos[0], z: this.timeMachinePos[1], color: '#ffd984', priority: 2 },
      ];
      drawCompassHUD(ctx, this.viewW, cam.yaw, this.playerX, this.playerZ, pins);
    }

    // 9. Crisp hover nameplate
    if (this.hoverLabel) {
      this.drawFloatingTag(ctx, this.hoverLabel.text, this.hoverLabel.sub, this.hoverLabel.x, this.hoverLabel.y);
    }
  }

  /** Preserves the iconic golden-hour hero overview landing framing on Title screen. */
  private renderTitleHeroScene(): void {
    const ctx = this.ctx;
    const art = REALM_ART.surface;
    const img = this.images[art.imageSrc];
    ctx.fillStyle = '#090d14';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    if (img && img.complete && img.naturalWidth > 0) {
      const sc = Math.max(this.viewW / img.naturalWidth, this.viewH / img.naturalHeight);
      const dw = img.naturalWidth * sc;
      const dh = img.naturalHeight * sc;
      const sway = Math.sin(this.elapsed * 0.14) * Math.max(0, (dw - this.viewW) * 0.35);
      ctx.drawImage(img, (this.viewW - dw) * 0.5 - sway, (this.viewH - dh) * 0.5, dw, dh);
    }

    const playerScale = clamp(this.viewH / 285, 1.45, 2.75);
    drawWolfCompanion2D(
      ctx,
      this.viewW * 0.365,
      this.viewH * 0.92,
      playerScale * 0.96,
      this.elapsed,
      0,
      0,
      1
    );
    drawCharacter2D(ctx, this.appearance, {
      x: this.viewW * 0.5,
      y: this.viewH * 0.915,
      scale: playerScale,
      time: this.elapsed,
      walkPhase: 0,
      speedRatio: 0,
      facing: 1,
      windStrength: 1.0,
      profileId: this.activeProfileId,
    });
  }

  private drawSkyAirships(ctx: CanvasRenderingContext2D, cam: Camera3D): void {
    const normYaw = (((cam.yaw / (Math.PI * 2)) % 1) + 1) % 1;
    for (const s of this.airships) {
      let relU = s.u - normYaw;
      while (relU > 0.5) relU -= 1;
      while (relU < -0.5) relU += 1;
      if (Math.abs(relU) > 0.35) continue;

      const x = this.viewW * 0.5 + relU * this.viewW * 1.9;
      const y = cam.horizonY - (0.35 - s.v) * this.viewH * 0.85 + Math.sin(this.elapsed * 0.7 + s.bobPhase) * 6;
      const sc = s.scale * clamp(this.viewH / 760, 0.55, 1.15);
      const dir = s.speed >= 0 ? 1 : -1;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(dir * sc, sc);
      ctx.fillStyle = '#3f2818';
      ctx.beginPath();
      ctx.moveTo(-16, 16);
      ctx.lineTo(14, 16);
      ctx.lineTo(18, 10);
      ctx.lineTo(-18, 10);
      ctx.closePath();
      ctx.fill();
      const eg = ctx.createLinearGradient(-34, -22, 34, 4);
      eg.addColorStop(0, '#c89b62');
      eg.addColorStop(0.45, '#f2d9a8');
      eg.addColorStop(1, '#6b4728');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.ellipse(0, -10, 32, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawSkyBirds(ctx: CanvasRenderingContext2D, cam: Camera3D): void {
    const normYaw = (((cam.yaw / (Math.PI * 2)) % 1) + 1) % 1;
    ctx.save();
    ctx.strokeStyle = 'rgba(25, 32, 42, 0.74)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.6;
    for (const b of this.birds) {
      let relU = b.u - normYaw;
      while (relU > 0.5) relU -= 1;
      while (relU < -0.5) relU += 1;
      if (Math.abs(relU) > 0.35) continue;
      const bx = this.viewW * 0.5 + relU * this.viewW * 1.9;
      const by = Math.max(24, cam.horizonY - (0.38 - b.v) * this.viewH * 0.75);
      const flap = Math.sin(b.wingPhase) * b.size * 0.65;
      ctx.beginPath();
      ctx.moveTo(bx - b.size, by + flap);
      ctx.quadraticCurveTo(bx - b.size * 0.45, by - Math.abs(flap) * 0.4 - 1.5, bx, by);
      ctx.quadraticCurveTo(bx + b.size * 0.45, by - Math.abs(flap) * 0.4 - 1.5, bx + b.size, by + flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawGroundIndicators(ctx: CanvasRenderingContext2D, cam: Camera3D): void {
    if (this.targetXZ) {
      const tp = projectPoint3D(cam, this.targetXZ.x, 0.02, this.targetXZ.z);
      if (tp && tp.cz < 75) {
        const rad = Math.max(8, tp.scale * (0.45 + 0.12 * Math.sin(this.elapsed * 6)));
        ctx.save();
        ctx.strokeStyle = 'rgba(246, 214, 134, 0.85)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(tp.sx, tp.sy, rad, rad * 0.38, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const pw of this.pulses) {
      const pt = projectPoint3D(cam, pw.x, 0.04, pw.z);
      if (!pt) continue;
      const rPx = Math.max(12, pw.radius * pt.scale);
      ctx.save();
      ctx.strokeStyle = `rgba(${pw.color}, ${pw.alpha * 0.85})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(pt.sx, pt.sy, rPx, rPx * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawCampfire3D(ctx: CanvasRenderingContext2D, cam: Camera3D): void {
    const pt = projectPoint3D(cam, this.campfirePos[0], 0, this.campfirePos[1]);
    if (!pt) return;
    const s = clamp(pt.scale * 0.018, 0.25, 1.8);
    const flicker = 0.84 + 0.16 * Math.sin(this.elapsed * 10.2) + 0.08 * Math.sin(this.elapsed * 17.7);

    ctx.save();
    const spill = ctx.createRadialGradient(pt.sx, pt.sy, 4, pt.sx, pt.sy, 86 * s * flicker);
    spill.addColorStop(0, 'rgba(255, 198, 92, 0.48)');
    spill.addColorStop(0.45, 'rgba(255, 118, 28, 0.22)');
    spill.addColorStop(1, 'rgba(255, 82, 12, 0)');
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.ellipse(pt.sx, pt.sy, 86 * s * flicker, 30 * s * flicker, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const sx = pt.sx + Math.cos(a) * 20 * s;
      const sy = pt.sy + Math.sin(a) * 6.8 * s;
      ctx.fillStyle = i % 2 === 0 ? '#5c544a' : '#3a342e';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 6.2 * s, 4.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#332016';
    ctx.lineWidth = Math.max(2, 6 * s);
    ctx.beginPath();
    ctx.moveTo(pt.sx - 15 * s, pt.sy + 3 * s);
    ctx.lineTo(pt.sx + 14 * s, pt.sy - 3 * s);
    ctx.moveTo(pt.sx + 15 * s, pt.sy + 4 * s);
    ctx.lineTo(pt.sx - 13 * s, pt.sy - 2 * s);
    ctx.stroke();

    ctx.globalCompositeOperation = 'lighter';
    for (let t = -1; t <= 1; t++) {
      const lean = Math.sin(this.elapsed * (8.5 + t * 2) + t) * 4 * s;
      const h = (t === 0 ? 40 : 28) * s * flicker;
      const fx = pt.sx + t * 6.5 * s;
      const flg = ctx.createLinearGradient(fx, pt.sy + 2, fx + lean, pt.sy - h);
      flg.addColorStop(0, 'rgba(255, 250, 212, 0.95)');
      flg.addColorStop(0.32, 'rgba(255, 168, 42, 0.85)');
      flg.addColorStop(0.75, 'rgba(232, 68, 12, 0.55)');
      flg.addColorStop(1, 'rgba(180, 24, 6, 0)');
      ctx.fillStyle = flg;
      ctx.beginPath();
      ctx.moveTo(fx - 7 * s, pt.sy + 2);
      ctx.quadraticCurveTo(fx - 4 * s + lean * 0.5, pt.sy - h * 0.65, fx + lean, pt.sy - h);
      ctx.quadraticCurveTo(fx + 6 * s + lean * 0.5, pt.sy - h * 0.55, fx + 7 * s, pt.sy + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawTimeGate3D(ctx: CanvasRenderingContext2D, cam: Camera3D): void {
    const base = projectPoint3D(cam, this.timeMachinePos[0], 0, this.timeMachinePos[1]);
    const center = projectPoint3D(cam, this.timeMachinePos[0], 1.75, this.timeMachinePos[1]);
    if (!base || !center) return;
    const rPx = Math.max(12, center.scale * 1.15);

    ctx.save();
    const sh = ctx.createRadialGradient(base.sx, base.sy, 2, base.sx, base.sy, rPx * 1.25);
    sh.addColorStop(0, 'rgba(8, 10, 14, 0.6)');
    sh.addColorStop(1, 'rgba(8, 10, 14, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(base.sx, base.sy, rPx * 1.25, rPx * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stone plinth
    ctx.fillStyle = '#5c5244';
    ctx.fillRect(base.sx - rPx * 0.85, base.sy - rPx * 0.32, rPx * 1.7, rPx * 0.32);

    ctx.translate(center.sx, center.sy);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, rPx * 1.45);
    glow.addColorStop(0, 'rgba(130, 238, 255, 0.78)');
    glow.addColorStop(0.5, 'rgba(232, 194, 108, 0.32)');
    glow.addColorStop(1, 'rgba(130, 232, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, rPx * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#d8aa4c';
    ctx.lineWidth = Math.max(2, rPx * 0.14);
    ctx.beginPath();
    ctx.arc(0, 0, rPx, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(this.elapsed * 0.85);
    ctx.strokeStyle = '#ffe094';
    ctx.lineWidth = Math.max(1.2, rPx * 0.08);
    ctx.beginPath();
    ctx.ellipse(0, 0, rPx * 0.8, rPx * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, rPx * 0.8, rPx * 0.36, Math.PI * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const core = ctx.createRadialGradient(0, 0, 1, 0, 0, rPx * 0.45);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.45, '#8eeaff');
    core.addColorStop(1, 'rgba(32, 148, 232, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, rPx * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawVeilPortal3D(ctx: CanvasRenderingContext2D, cam: Camera3D): void {
    const base = projectPoint3D(cam, this.archwayPos[0], 0, this.archwayPos[1]);
    const center = projectPoint3D(cam, this.archwayPos[0], 2.4, this.archwayPos[1]);
    if (!base || !center) return;
    const w = Math.max(16, center.scale * 1.45);
    const h = Math.max(24, base.sy - center.sy);

    ctx.save();
    // Carved archway pillars
    ctx.fillStyle = '#c4b89e';
    ctx.fillRect(base.sx - w, center.sy - h * 0.3, w * 0.28, h * 1.3);
    ctx.fillRect(base.sx + w * 0.72, center.sy - h * 0.3, w * 0.28, h * 1.3);
    ctx.strokeStyle = '#e8dcc2';
    ctx.lineWidth = Math.max(3, w * 0.22);
    ctx.beginPath();
    ctx.arc(base.sx, center.sy - h * 0.25, w * 0.86, Math.PI, 0);
    ctx.stroke();

    // Vertical portal aperture energy
    const col = this.realm === 'surface' ? '100, 224, 255' : '255, 214, 128';
    const pg = ctx.createRadialGradient(center.sx, center.sy, 2, center.sx, center.sy, w * 0.95);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(0.45, `rgba(${col}, 0.65)`);
    pg.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(center.sx, center.sy + h * 0.15, w * 0.68, h * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawNode3D(ctx: CanvasRenderingContext2D, cam: Camera3D, n: PlacedItem3D<DiscoveryNodeDef>): void {
    const bobY = 1.05 + Math.sin(this.elapsed * 2.2 + n.phase) * 0.18;
    const base = projectPoint3D(cam, n.x, 0, n.z);
    const pt = projectPoint3D(cam, n.x, bobY, n.z);
    if (!base || !pt) return;
    const sc = clamp(pt.scale * 0.022, 0.24, 1.9);
    const done = this.discoveredIds.has(n.def.id);
    const rgb = hexToRgbStr(done ? '#8cffca' : n.def.accentHex);

    ctx.save();
    const g = ctx.createRadialGradient(pt.sx, pt.sy, 1, pt.sx, pt.sy, 28 * sc);
    g.addColorStop(0, `rgba(${rgb}, ${done ? 0.5 : 0.78})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pt.sx, pt.sy, 28 * sc, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${rgb}, 0.88)`;
    ctx.beginPath();
    ctx.moveTo(pt.sx, pt.sy - 16 * sc);
    ctx.lineTo(pt.sx + 9 * sc, pt.sy + 2 * sc);
    ctx.lineTo(pt.sx, pt.sy + 14 * sc);
    ctx.lineTo(pt.sx - 9 * sc, pt.sy + 2 * sc);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.beginPath();
    ctx.moveTo(pt.sx, pt.sy - 16 * sc);
    ctx.lineTo(pt.sx + 2 * sc, pt.sy + 2 * sc);
    ctx.lineTo(pt.sx - 9 * sc, pt.sy + 2 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 252, 236, 0.9)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  private drawArtifact3D(ctx: CanvasRenderingContext2D, cam: Camera3D, a: PlacedItem3D<ArtifactDef>): void {
    const bobY = 0.95 + Math.sin(this.elapsed * 1.9 + a.phase) * 0.14;
    const pt = projectPoint3D(cam, a.x, bobY, a.z);
    if (!pt) return;
    const sc = clamp(pt.scale * 0.022, 0.24, 1.8);
    const found = this.artifactIds.has(a.def.id);

    ctx.save();
    const rg = ctx.createRadialGradient(pt.sx, pt.sy, 2, pt.sx, pt.sy, 22 * sc);
    rg.addColorStop(0, `rgba(${hexToRgbStr(found ? '#8cffc8' : '#ffd884')}, 0.52)`);
    rg.addColorStop(1, 'rgba(255, 216, 132, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(pt.sx, pt.sy, 22 * sc, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = found ? '#163026' : '#241b12';
    ctx.strokeStyle = found ? '#8cffc8' : '#f2d084';
    ctx.lineWidth = Math.max(1.2, 2.2 * sc);
    ctx.beginPath();
    ctx.arc(pt.sx, pt.sy, 11 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = found ? '#9effd2' : a.def.accentHex;
    ctx.beginPath();
    ctx.arc(pt.sx, pt.sy, 4.6 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawLectern3D(ctx: CanvasRenderingContext2D, cam: Camera3D, l: PlacedItem3D<LibraryLecternDef>): void {
    const pt = projectPoint3D(cam, l.x, 0, l.z);
    if (!pt) return;
    const sc = clamp(pt.scale * 0.022, 0.24, 1.8);

    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 6, 0.45)';
    ctx.beginPath();
    ctx.ellipse(pt.sx, pt.sy + 1, 14 * sc, 4 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a311e';
    ctx.fillRect(pt.sx - 4 * sc, pt.sy - 22 * sc, 8 * sc, 22 * sc);
    ctx.fillStyle = '#fbf0d2';
    ctx.strokeStyle = '#c89b44';
    ctx.lineWidth = Math.max(1, 1.4 * sc);
    ctx.beginPath();
    ctx.moveTo(pt.sx, pt.sy - 28 * sc);
    ctx.lineTo(pt.sx - 13 * sc, pt.sy - 25 * sc);
    ctx.lineTo(pt.sx - 12 * sc, pt.sy - 16 * sc);
    ctx.lineTo(pt.sx, pt.sy - 19 * sc);
    ctx.lineTo(pt.sx + 12 * sc, pt.sy - 16 * sc);
    ctx.lineTo(pt.sx + 13 * sc, pt.sy - 25 * sc);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawTechStation3D(ctx: CanvasRenderingContext2D, cam: Camera3D, st: PlacedItem3D<TechStationDef>): void {
    const pt = projectPoint3D(cam, st.x, 1.15, st.z);
    if (!pt) return;
    const sc = clamp(pt.scale * 0.024, 0.24, 1.9);
    const mastered = this.masteredTechIds.has(st.def.id);
    const col = mastered ? '#ffe48c' : st.def.accentHex;
    const rgb = hexToRgbStr(col);

    ctx.save();
    ctx.translate(pt.sx, pt.sy);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 32 * sc);
    g.addColorStop(0, `rgba(${rgb}, 0.72)`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 32 * sc, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = mastered ? '#ffe8a2' : '#d8b468';
    ctx.lineWidth = Math.max(1.2, 2.2 * sc);
    ctx.beginPath();
    ctx.ellipse(0, 0, 17 * sc, 7 * sc, this.elapsed * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17 * sc, 7 * sc, -this.elapsed * 1.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 4.4 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawCharacter3D(ctx: CanvasRenderingContext2D, cam: Camera3D, c: PlacedItem3D<CharacterDef>): void {
    const pt = projectPoint3D(cam, c.x, 0, c.z);
    if (!pt) return;
    const isNear = this.nearbyCharacter?.id === c.def.id;
    const met = this.metIds.has(c.def.id);
    const drawH = clamp((1.82 * cam.focal) / pt.cz, 22, 420);
    const spriteKey = resolveNpcSpriteKey(c.def);
    const sprite = getCharacterSprite(spriteKey);

    ctx.save();
    ctx.translate(pt.sx, pt.sy);

    if (isNear) {
      const hg = ctx.createRadialGradient(0, 0, 2, 0, 0, drawH * 0.36);
      hg.addColorStop(0, `rgba(${hexToRgbStr(c.def.accentHex)}, 0.55)`);
      hg.addColorStop(1, `rgba(${hexToRgbStr(c.def.accentHex)}, 0)`);
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.ellipse(0, 0, drawH * 0.36, drawH * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const shGrad = ctx.createRadialGradient(0, 1, 2, 0, 1, drawH * 0.25);
    shGrad.addColorStop(0, 'rgba(8, 8, 6, 0.56)');
    shGrad.addColorStop(0.55, 'rgba(8, 8, 6, 0.24)');
    shGrad.addColorStop(1, 'rgba(8, 8, 6, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(0, 1, drawH * 0.25, Math.max(3, drawH * 0.05), 0, 0, Math.PI * 2);
    ctx.fill();

    if (sprite) {
      const breath = Math.sin(this.elapsed * 1.9 + c.phase) * 0.01;
      const finalH = drawH * (1 + breath);
      const drawW = finalH * sprite.aspect;
      // Gently face toward the player horizontally
      const toPlayerRight = (this.playerX - c.x) * cam.rx + (this.playerZ - c.z) * cam.rz;
      const facing: 1 | -1 = toPlayerRight < 0 ? -1 : 1;
      ctx.save();
      ctx.scale(facing, 1);
      const nf = getNaturalCharacterFilter(c.def.id);
      if (nf) ctx.filter = nf;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(sprite.canvas, -drawW * 0.5, -finalH, drawW, finalH);
      ctx.restore();

      if (isNear) {
        this.drawFloatingTag(ctx, c.def.name, met ? 'Talk again · E' : 'Speak · Tap or E', 0, -finalH - 12);
      }
    }
    ctx.restore();
  }

  private drawSummonedGuest3D(ctx: CanvasRenderingContext2D, cam: Camera3D, gx: number, gz: number): void {
    if (!this.summonedGuest) return;
    const pt = projectPoint3D(cam, gx, 0, gz);
    if (!pt) return;
    const drawH = clamp((1.84 * cam.focal) / pt.cz, 24, 420);
    const gKey = resolveGuestSpriteKey(this.summonedGuest);
    const gSprite = getCharacterSprite(gKey);

    ctx.save();
    ctx.translate(pt.sx, pt.sy);
    const gg = ctx.createRadialGradient(0, -drawH * 0.45, 4, 0, -drawH * 0.45, drawH * 0.5);
    gg.addColorStop(0, `rgba(${hexToRgbStr(this.summonedGuest.accentHex)}, 0.42)`);
    gg.addColorStop(1, `rgba(${hexToRgbStr(this.summonedGuest.accentHex)}, 0)`);
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, -drawH * 0.45, drawH * 0.5, 0, Math.PI * 2);
    ctx.fill();

    if (gSprite) {
      const breath = Math.sin(this.elapsed * 2.1) * 0.011;
      const finalH = drawH * (1 + breath);
      const drawW = finalH * gSprite.aspect;
      ctx.save();
      ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(gSprite.canvas, -drawW * 0.5, -finalH, drawW, finalH);
      ctx.restore();
      this.drawFloatingTag(ctx, this.summonedGuest.name, this.summonedGuest.yearLabel, 0, -finalH - 12);
    }
    ctx.restore();
  }

  private drawAmbientMotes3D(ctx: CanvasRenderingContext2D, cam: Camera3D, art: RealmArtConfig): void {
    ctx.save();
    for (const m of this.motes) {
      const pr = projectPoint3D(cam, m.x, m.y, m.z);
      if (!pr || pr.cz > 42) continue;
      const twinkle = 0.45 + 0.55 * Math.sin(this.elapsed * 2.6 + m.phase);
      const rgb = m.secondary ? art.particleSecondary : art.particleColor;
      const rPx = clamp(m.r * (pr.scale * 0.028), 0.9, 6.5);
      if (art.ambientTone === 'sakura') {
        ctx.save();
        ctx.translate(pr.sx, pr.sy);
        ctx.rotate(this.elapsed * 1.4 + m.phase);
        ctx.fillStyle = `rgba(${rgb}, ${0.72 * twinkle})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, rPx * 1.7, rPx * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        const g = ctx.createRadialGradient(pr.sx, pr.sy, 0, pr.sx, pr.sy, rPx * 2.6);
        g.addColorStop(0, `rgba(255, 252, 240, ${0.85 * twinkle})`);
        g.addColorStop(0.4, `rgba(${rgb}, ${0.48 * twinkle})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pr.sx, pr.sy, rPx * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawFloatingTag(ctx: CanvasRenderingContext2D, title: string, sub: string, x: number, y: number): void {
    ctx.save();
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    const w1 = ctx.measureText(title).width;
    ctx.font = '500 10px "JetBrains Mono", monospace';
    const w2 = ctx.measureText(sub).width;
    const padX = 12;
    const boxW = Math.max(w1, w2) + padX * 2;
    const boxH = 38;
    const bx = x - boxW / 2;
    const by = y - boxH;

    ctx.fillStyle = 'rgba(8, 12, 20, 0.88)';
    ctx.strokeStyle = 'rgba(232, 207, 155, 0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 7);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff5dc';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title, x, by + 16);
    ctx.fillStyle = '#e8cf9b';
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.fillText(sub, x, by + 30);
    ctx.restore();
  }

  // =========================================================================
  // PUBLIC API (100% compatible with App.tsx contract)
  // =========================================================================

  public setUiOverlayOpen(open: boolean): void {
    this.uiOverlayOpen = open;
    if (open) {
      this.keys.clear();
      this.joyX = 0;
      this.joyY = 0;
    }
  }

  public startExperience(): void {
    this.audio.init();
    this.audio.resume();
    this.audio.setRealm(this.realm);
    this.mode = 'playing';
    this.resetPlayerToSpawn(this.realm);
    this.emitState(true);
  }

  public startNewAdventure(): void {
    this.discoveredIds.clear();
    this.metIds.clear();
    this.artifactIds.clear();
    this.discoveredTechIds.clear();
    this.masteredTechIds.clear();
    for (const s of TECH_STATIONS) {
      this.techFrequencies[s.id] = s.defaultHz;
      this.techPowerLevels[s.id] = 0.55;
    }
    this.summonedGuest = null;
    this.activeTimeGuest = null;
    this.finaleActive = false;
    this.realm = 'surface';
    this.rebuildRealmLayout('surface');
    this.startExperience();
  }

  public continueFromSave(data: GameSaveData): void {
    this.audio.init();
    this.audio.resume();
    this.realm = REALM_META[data.realm] ? data.realm : 'surface';
    this.discoveredIds = new Set(data.discoveredIds);
    this.metIds = new Set(data.metIds);
    this.artifactIds = new Set(data.artifactIds);
    this.discoveredTechIds = new Set(data.discoveredTechIds);
    this.masteredTechIds = new Set(data.masteredTechIds);
    this.techFrequencies = { ...this.techFrequencies, ...data.techFrequencies };
    this.techPowerLevels = { ...this.techPowerLevels, ...data.techPowerLevels };
    this.audio.setMusicFrequency(data.musicFrequency || 432);
    this.audio.setVolumes(data.musicVolume ?? 0.72, data.sfxVolume ?? 0.8);
    this.audio.setMuted(Boolean(data.muted));
    this.audio.setRealm(this.realm);
    if (data.activeProfileId) {
      this.activeProfileId = data.activeProfileId;
    }
    this.rebuildRealmLayout(this.realm);
    this.mode = 'playing';
    const rMax = Math.max(8, REALM_META[this.realm].maxRadius - 2.0);
    const sx = Number(data.playerPos?.[0]) || REALM_META[this.realm].spawnPos[0];
    const sz = Number(data.playerPos?.[2]) || REALM_META[this.realm].spawnPos[2];
    const dist = Math.hypot(sx, sz);
    this.playerX = dist > rMax ? (sx / dist) * rMax : sx;
    this.playerZ = dist > rMax ? (sz / dist) * rMax : sz;
    this.playerYaw = Number(data.yaw) || 0;
    this.camYaw = this.playerYaw;
    this.camPitch = clamp(Number(data.pitch) || 0.1, -0.34, 0.5);
    this.wolfX = this.playerX - 1.5;
    this.wolfZ = this.playerZ + 0.9;
    this.emitState(true);
  }

  public setPlayerAppearance(appearance: CharacterAppearance, profileId?: string): void {
    this.appearance = appearance;
    if (profileId) this.activeProfileId = profileId;
  }

  public getSaveSnapshot(): GameSaveData {
    const vols = this.audio.getVolumes();
    return {
      version: 1,
      savedAt: Date.now(),
      realm: this.realm,
      playerPos: [this.playerX, REALM_META[this.realm].floorY + 1.72, this.playerZ],
      yaw: this.camYaw,
      pitch: this.camPitch,
      discoveredIds: Array.from(this.discoveredIds),
      metIds: Array.from(this.metIds),
      artifactIds: Array.from(this.artifactIds),
      discoveredTechIds: Array.from(this.discoveredTechIds),
      masteredTechIds: Array.from(this.masteredTechIds),
      techFrequencies: { ...this.techFrequencies },
      techPowerLevels: { ...this.techPowerLevels },
      musicFrequency: this.audio.getMusicFrequency(),
      musicVolume: vols.music,
      sfxVolume: vols.sfx,
      muted: this.audio.getMuted(),
      activeProfileId: this.activeProfileId,
    };
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.quality = quality;
    this.handleResize();
  }

  public setControlSettings(opts: { lookSensitivity?: number; invertY?: boolean }): void {
    if (typeof opts.lookSensitivity === 'number') {
      this.lookSensitivity = clamp(opts.lookSensitivity, 0.4, 2.2);
    }
    if (typeof opts.invertY === 'boolean') {
      this.invertY = opts.invertY;
    }
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public jump(): void {
    if (this.jumpHeight === 0 && !this.sittingAtFire) {
      this.jumpVel = 7.4;
      this.audio.playFootstep('stone', true);
    }
  }

  public setJoystickInput(x: number, y: number): void {
    this.joyX = clamp(x, -1, 1);
    this.joyY = clamp(y, -1, 1);
  }

  public emitAetherPulse(): void {
    this.audio.init();
    this.audio.resume();
    this.audio.playAetherPulse(this.realm === 'hidden');
    this.pulses.push({
      x: this.playerX,
      z: this.playerZ,
      radius: 1.2,
      maxRadius: 24,
      alpha: 1,
      color: this.realm === 'hidden' ? '120, 232, 255' : '255, 224, 140',
    });
  }

  public interactNearby(): void {
    this.audio.init();
    this.audio.resume();
    if (this.nearbyCharacter) {
      this.activateCharacter(this.nearbyCharacter);
    } else if (this.nearTimeGuest && this.summonedGuest) {
      this.activeTimeGuest = this.summonedGuest;
      this.audio.playCharacterGreeting(528);
      this.emitState(true);
    } else if (this.nearbyTech) {
      this.discoveredTechIds.add(this.nearbyTech.id);
      this.activeTech = this.nearbyTech;
      this.audio.playTechActivate(this.techFrequencies[this.nearbyTech.id] ?? this.nearbyTech.defaultHz, 0.9);
      this.emitState(true);
    } else if (this.nearbyLectern) {
      this.activeLectern = this.nearbyLectern;
      this.audio.playBookOpen();
      this.emitState(true);
    } else if (this.nearbyArtifact) {
      this.artifactIds.add(this.nearbyArtifact.id);
      this.activeArtifact = this.nearbyArtifact;
      this.audio.playDiscoveryChime(this.nearbyArtifact.frequencyHz, [1, 1.25, 1.5]);
      this.emitState(true);
    } else if (this.nearbyNode) {
      this.discoveredIds.add(this.nearbyNode.id);
      this.activeNode = this.nearbyNode;
      this.audio.playDiscoveryChime(this.nearbyNode.frequencyHz, this.nearbyNode.chordRatios);
      this.checkFinale();
      this.emitState(true);
    } else if (this.nearCampfire) {
      if (this.sittingAtFire) this.standFromCampfire();
      else this.sitAtCampfire();
    } else if (this.nearTimeMachine) {
      this.audio.playTimeJump();
      this.callbacks.onTimeMachineOpen?.();
    } else if (this.nearArchway) {
      this.travelToRealm(this.realm === 'surface' ? 'hidden' : 'surface');
    }
  }

  public sitAtCampfire(): void {
    this.playerX = this.campfirePos[0] + 1.85;
    this.playerZ = this.campfirePos[1] + 0.65;
    this.playerYaw = Math.atan2(-1.85, 0.65);
    this.sittingAtFire = true;
    this.emitState(true);
  }

  public standFromCampfire(): void {
    this.sittingAtFire = false;
    this.emitState(true);
  }

  public interactCharacterById(charId: string): void {
    const c = CHARACTERS.find((x) => x.id === charId);
    if (!c) return;
    if (c.realm !== this.realm) {
      this.realm = c.realm;
      this.rebuildRealmLayout(this.realm);
      this.resetPlayerToSpawn(this.realm);
      this.audio.setRealm(this.realm);
    }
    this.activateCharacter(c);
  }

  public tuneTechStation(stationId: string, hz: number): void {
    const clampedHz = clamp(Math.round(hz), 100, 1200);
    this.techFrequencies = { ...this.techFrequencies, [stationId]: clampedHz };
    this.audio.playTechDialClick(clampedHz);
    this.emitState(true);
  }

  public setTechFrequencyLive(stationId: string, hz: number): void {
    const clampedHz = clamp(Math.round(hz), 100, 1200);
    const station = TECH_STATIONS.find((s) => s.id === stationId);
    this.techFrequencies = { ...this.techFrequencies, [stationId]: clampedHz };
    const dist = station ? Math.abs(clampedHz - station.masteryHz) : 120;
    const score = Math.max(0, 1 - dist / 220);
    this.techPowerLevels = { ...this.techPowerLevels, [stationId]: Math.max(0.25, score) };
    this.audio.setTechHum(clampedHz, 0.03 + score * 0.045);
    this.emitState(false);
  }

  public activateTechStation(stationId: string): { masteredNow: boolean; distanceHz: number } {
    const station = TECH_STATIONS.find((s) => s.id === stationId);
    if (!station) return { masteredNow: false, distanceHz: 999 };
    this.discoveredTechIds.add(stationId);
    const hz = this.techFrequencies[stationId] ?? station.defaultHz;
    const distanceHz = Math.abs(hz - station.masteryHz);
    const locked = distanceHz <= 14;

    if (locked) {
      const newlyMastered = !this.masteredTechIds.has(stationId);
      this.masteredTechIds.add(stationId);
      this.techFrequencies = { ...this.techFrequencies, [stationId]: station.masteryHz };
      this.techPowerLevels = { ...this.techPowerLevels, [stationId]: 1.0 };
      this.audio.playTechMastery(station.masteryHz);
      this.emitAetherPulse();
      const placed = this.placedTech.find((t) => t.def.id === stationId);
      if (placed) {
        const pt = projectPoint3D(this.currentCam, placed.x, 1.2, placed.z);
        if (pt) this.spawnBurst(pt.sx, pt.sy, '#ffe4a0', 30);
      }
      this.emitState(true);
      return { masteredNow: newlyMastered, distanceHz: 0 };
    }

    const power = Math.max(0.35, 1 - distanceHz / 220);
    this.techPowerLevels = { ...this.techPowerLevels, [stationId]: power };
    this.audio.playTechActivate(hz, power);
    this.emitState(true);
    return { masteredNow: false, distanceHz };
  }

  public learnTechWithMentor(techId: string): void {
    const station = TECH_STATIONS.find((s) => s.id === techId);
    if (!station) return;
    const mentor = CHARACTERS.find((c) => c.id === station.mentorId);
    if (!mentor) return;
    this.activateCharacter(mentor);
    this.callbacks.onMentorTeach?.(mentor, station.mentorLessonQuestion);
  }

  public playResponseTone(hz: number): void {
    this.audio.playSoftResponse(hz);
  }

  public playBookOpen(): void {
    this.audio.playBookOpen();
  }

  public setMusicFrequency(hz: number): void {
    this.audio.setMusicFrequency(hz);
    this.emitState(true);
  }

  public setAudioVolumes(musicVol: number, sfxVol: number): void {
    this.audio.setVolumes(musicVol, sfxVol);
    this.emitState(true);
  }

  public setCameraMode(mode: 'first-person' | 'cinematic' | 'overview'): void {
    this.cameraMode = mode;
    this.camPitch = mode === 'overview' ? 0.32 : mode === 'cinematic' ? 0.11 : 0.02;
    this.emitState(true);
  }

  public setVoiceDucking(ducking: boolean): void {
    this.audio.setVoiceDucking(ducking);
  }

  public summonTimeTravelGuest(guest: TimeTravelGuestDef): void {
    this.summonedGuest = guest;
    this.activeTimeGuest = guest;
    this.audio.init();
    this.audio.resume();
    this.audio.playTimeJump();
    const pt = projectPoint3D(this.currentCam, this.timeMachinePos[0], 1.5, this.timeMachinePos[1]);
    if (pt) this.spawnBurst(pt.sx, pt.sy, guest.accentHex, 34);
    this.emitState(true);
  }

  public reopenTimeGuest(): void {
    if (!this.summonedGuest) return;
    this.activeTimeGuest = this.summonedGuest;
    this.emitState(true);
  }

  public closeOverlay(): void {
    this.activeNode = null;
    this.activeCharacter = null;
    this.activeLectern = null;
    this.activeArtifact = null;
    this.activeTech = null;
    this.activeTimeGuest = null;
    this.audio.setTechHum(432, 0);
    this.emitState(true);
  }

  public toggleMute(): void {
    this.audio.init();
    this.audio.resume();
    this.audio.setMuted(!this.audio.getMuted());
    this.emitState(true);
  }

  public travelToRealm(targetRealm: RealmLayer): void {
    if (this.transitioning || targetRealm === this.realm) return;
    this.audio.init();
    this.audio.resume();
    this.audio.playVeilTransition(targetRealm === 'hidden');
    this.closeOverlay();
    this.transitioning = true;
    this.transitionTimer = 0;
    this.pendingRealm = targetRealm;
    this.emitState(true);
  }

  public resetToTitle(): void {
    this.closeOverlay();
    this.mode = 'title';
    this.sittingAtFire = false;
    this.emitState(true);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('gamepadconnected', this.handleGamepadConnect);
    window.removeEventListener('gamepaddisconnected', this.handleGamepadDisconnect);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    this.audio.dispose();
    if (this.canvas.parentElement === this.mount) {
      this.mount.removeChild(this.canvas);
    }
  }
}
