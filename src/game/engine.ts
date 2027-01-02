import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HarmonicAudioEngine } from './audio';
import { drawCharacter2D } from './avatar2d';
import { onSpritesReady, preloadCharacterSprites } from './characterSprites';
import { CharacterAppearance, PRESET_CHARACTER_PROFILES } from './characterTypes';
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
import {
  buildPhotorealHuman3D,
  getGuestPhotorealSpec,
  getNpcPhotorealSpec,
  getPlayerPhotorealSpec,
  PhotorealHumanRig,
  syncPhotorealRigSprite,
  updatePhotorealHumanAnimation,
} from './photorealAvatar3d';
import {
  buildEquirectangularSkyTexture,
  REALM_PBR_PALETTES,
} from './pbrMaterials';
import { REALM_ART } from './realmArt';
import type { GameSaveData, GraphicsQuality } from './saveSystem';
import { CompassPin, drawCompassHUD } from './world3d';
import {
  AnimatedWorldHandle,
  buildRealmWorld3D,
  getGroundSurfaceMaterial,
  getTerrainHeight,
  InteractiveUserData,
  tagInteractiveObject,
} from './worldBuilder3d';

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

interface PlacedNpc3D {
  def: CharacterDef;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  yaw: number;
  waitTimer: number;
  walkPhase: number;
  speedRatio: number;
  phase: number;
  stationary: boolean;
  rig: PhotorealHumanRig;
}

interface PlacedWorldPos<T> {
  def: T;
  x: number;
  z: number;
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

interface PulseWave3D {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  radius: number;
  maxRadius: number;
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

function distXZ(x1: number, z1: number, x2: number, z2: number): number {
  return Math.hypot(x1 - x2, z1 - z2);
}

function hexToRgbStr(hex: string): string {
  const c = (hex || '#e8cf9b').replace('#', '');
  const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c.padEnd(6, '8');
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return '232, 207, 155';
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

function colorIntToHex(n: number): string {
  return `#${(n >>> 0).toString(16).padStart(6, '0')}`;
}

function disposeGroupResources(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    if (m.material) {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        mat.dispose();
      }
    }
  });
}

// Pre-allocated math helpers for zero GC inside render loop
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _ndcVec = new THREE.Vector2();
const _projVec = new THREE.Vector3();

/**
 * Full WebGL Three.js Open-World Engine with God-of-War Third-Person Action Camera,
 * Unrestricted Omnidirectional Movement, Unbounded Rolling Terrain, PBR Shaders,
 * Soft Directional Shadows, 39 Unique Articulated Characters, and Full Title Showcase Preservation.
 */
export class SanctuaryEngine {
  private mount: HTMLElement;
  private callbacks: EngineCallbacks;
  private hudCanvas: HTMLCanvasElement;
  private hudCtx: CanvasRenderingContext2D;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private pmremGenerator!: THREE.PMREMGenerator;
  private audio = new HarmonicAudioEngine();

  private isSoftwareGl = false;
  private webglReady = false;
  private rafId = 0;
  private timeoutId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;

  private viewW = 1280;
  private viewH = 720;

  private images: Partial<Record<string, HTMLImageElement>> = {};

  // Lighting & Sky
  private sunLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyTexCache = new Map<RealmLayer, { envTex: THREE.Texture; bgTex: THREE.Texture }>();
  private defaultStudioEnv: THREE.Texture | null = null;

  // World & Actors
  private currentWorld: AnimatedWorldHandle | null = null;
  private actorsGroup = new THREE.Group();
  private playerRig: PhotorealHumanRig | null = null;
  private guestRig: { rig: PhotorealHumanRig; guestId: string; group: THREE.Group } | null = null;
  private unsubSprites: (() => void) | null = null;
  private waypointMesh!: THREE.Mesh;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // Game state
  private mode: 'title' | 'playing' = 'playing';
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
  private pointerLocked = false;
  private transitioning = false;
  private transitionTimer = 0;
  private pendingRealm: RealmLayer | null = null;
  private veilFlash = 0;
  private finaleActive = false;
  private activeProfileId: string | undefined = undefined;

  // Player & Camera Physics (Unbounded 3D coordinates!)
  private playerX = 0;
  private playerZ = 11.4;
  private playerVelX = 0;
  private playerVelZ = 0;
  private playerYaw = 0; // 0 faces North (-Z)
  private camYaw = 0;
  private camPitch = 0.14;
  private camDistanceScale = 1.0;
  private camCurrentPos = new THREE.Vector3(0, 3.0, 15.0);
  private camCurrentLook = new THREE.Vector3(0, 1.5, 11.4);
  private camInitialized = false;

  private walkPhase = 0;
  private speedRatio = 0;
  private jumpHeight = 0;
  private jumpVel = 0;
  private footstepAccum = 0;

  // Navigation & Look Input
  private targetXZ: { x: number; z: number } | null = null;
  private pendingClickAction: (() => void) | null = null;
  private pointerDrag = { active: false, moved: false, startX: 0, startY: 0, lastX: 0, lastY: 0 };
  private hoverLabel: { text: string; sub: string; x: number; y: number } | null = null;
  private mousePos = { x: -100, y: -100 };
  private lastHoverCheck = 0;

  private campfirePos: [number, number] = [-13.6, 4.4];
  private timeMachinePos: [number, number] = [9.4, -5.6];
  private archwayPos: [number, number] = [0, ARCHWAY_Z];

  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private touchSprint = false;
  private gamepadConnected = false;

  private appearance: CharacterAppearance = PRESET_CHARACTER_PROFILES[0].appearance;

  private placedChars: PlacedNpc3D[] = [];
  private placedLecterns: PlacedWorldPos<LibraryLecternDef>[] = [];
  private placedArtifacts: PlacedWorldPos<ArtifactDef>[] = [];
  private placedTech: PlacedWorldPos<TechStationDef>[] = [];
  private placedNodes: PlacedWorldPos<DiscoveryNodeDef>[] = [];

  private bursts: BurstParticle[] = [];
  private pulses: PulseWave3D[] = [];
  private pulseGroup = new THREE.Group();

  private lastEmitTime = 0;
  private lastNearKey = '';

  constructor(mount: HTMLElement, callbacks: EngineCallbacks) {
    this.mount = mount;
    this.callbacks = callbacks;

    this.detectSoftwareWebGL();

    // Transparent 2D overlay canvas for Title Screen Art & Lightweight 3D World HUD
    this.hudCanvas = document.createElement('canvas');
    this.hudCanvas.className = 'absolute inset-0 w-full h-full pointer-events-none select-none';
    this.hudCanvas.style.zIndex = '2';
    const ctx = this.hudCanvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D HUD canvas context');
    this.hudCtx = ctx;

    this.mount.innerHTML = '';
    this.initWebGLRenderer();
    this.mount.appendChild(this.hudCanvas);

    for (const s of TECH_STATIONS) {
      this.techFrequencies[s.id] = s.defaultHz;
      this.techPowerLevels[s.id] = 0.55;
    }

    this.handleResize();
    this.rebuildPlayerRig();
    this.rebuildRealmLayout(this.realm);
    this.resetPlayerToSpawn(this.realm);
    this.unsubSprites = onSpritesReady(() => {
      if (this.disposed) return;
      if (this.playerRig) syncPhotorealRigSprite(this.playerRig);
      if (this.guestRig) syncPhotorealRigSprite(this.guestRig.rig);
      for (const pc of this.placedChars) syncPhotorealRigSprite(pc.rig);
    });
    this.bindEvents();
    this.emitState(true);
    this.preloadArtwork();

    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  private detectSoftwareWebGL(): void {
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) {
        this.isSoftwareGl = true;
        return;
      }
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param) || '');
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      this.isSoftwareGl = true;
    }
  }

  private initWebGLRenderer(): void {
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      console.error('WebGL initialization failed:', err);
      this.callbacks.onWebGLFallback?.();
      throw err;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const dom = this.renderer.domElement;
    dom.className = 'w-full h-full block cursor-pointer select-none';
    dom.style.position = 'absolute';
    dom.style.inset = '0';
    dom.style.zIndex = '1';
    dom.style.touchAction = 'none';
    this.mount.appendChild(dom);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.15, 950);
    this.raycaster.layers.enable(1);
    this.raycaster.layers.set(1);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.defaultStudioEnv = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.defaultStudioEnv;

    // 3-Point Warm Sun + Cool Hemisphere Atmospheric Light Rig
    this.hemiLight = new THREE.HemisphereLight(0x9ec4ea, 0x5e4c36, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffebd0, 3.2);
    this.sunLight.position.set(28, 42, -24);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(4096, 4096);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 160;
    this.sunLight.shadow.camera.left = -42;
    this.sunLight.shadow.camera.right = 42;
    this.sunLight.shadow.camera.top = 42;
    this.sunLight.shadow.camera.bottom = -42;
    this.sunLight.shadow.bias = -0.0002;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0x8dbce8, 0.65);
    this.fillLight.position.set(-24, 18, 28);
    this.scene.add(this.fillLight);

    // Subtle glowing gold click-to-walk destination ring
    const wpGeo = new THREE.RingGeometry(0.42, 0.58, 32);
    wpGeo.rotateX(-Math.PI / 2);
    this.waypointMesh = new THREE.Mesh(
      wpGeo,
      new THREE.MeshBasicMaterial({ color: '#ffd978', transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    this.waypointMesh.visible = false;
    this.scene.add(this.waypointMesh);

    this.scene.add(this.actorsGroup);
    this.scene.add(this.pulseGroup);
    this.webglReady = true;
  }

  private preloadArtwork(): void {
    const uniqueUrls = Array.from(new Set(Object.values(REALM_ART).map((r) => r.imageSrc)));
    const total = uniqueUrls.length + 6;
    let loaded = 0;
    let spritesDone = 0;
    this.callbacks.onLoadProgress?.(10, 'Sculpting open 3D realms & atmospheric skyboxes…');

    const bumpProgress = (label: string) => {
      const done = loaded + spritesDone;
      const pct = Math.min(100, Math.round(10 + (done / total) * 90));
      this.callbacks.onLoadProgress?.(pct, done >= total ? 'Sanctuary ready' : label);
    };

    const stageLabels = [
      'Illuminating the Surface Sanctuary…',
      'Awakening the Subterranean Vault…',
      'Raising the Citadel of Atlantis…',
      'Charting Beyond the Ice Wall…',
      'Restoring the Ancient Wonders…',
      'Kindling the Sacred Peaks…',
    ];

    uniqueUrls.forEach((url, idx) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (this.disposed) return;
        this.images[url] = img;
        loaded += 1;
        // Refresh current realm skybox once its artwork loads
        if (REALM_ART[this.realm].imageSrc === url) {
          this.skyTexCache.delete(this.realm);
          this.applyRealmEnvironment(this.realm);
        }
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
      bumpProgress('Preparing explorer customization…');
    });

    window.setTimeout(() => {
      if (!this.disposed) {
        this.callbacks.onLoadProgress?.(100, 'Sanctuary ready');
      }
    }, 4500);
  }

  private applyRealmEnvironment(realm: RealmLayer): void {
    if (!this.webglReady) return;
    const pal = REALM_PBR_PALETTES[realm];
    const meta = REALM_META[realm];
    const art = REALM_ART[realm];

    this.scene.fog = new THREE.FogExp2(pal.fogHex, pal.fogDensity);
    this.renderer.toneMappingExposure = pal.isDark ? 1.18 : 1.06;

    this.sunLight.color.set(pal.sunHex);
    this.sunLight.intensity = pal.sunIntensity;
    this.hemiLight.color.set(colorIntToHex(meta.hemiTop));
    this.hemiLight.groundColor.set(colorIntToHex(meta.hemiBottom));
    this.hemiLight.intensity = pal.isDark ? 0.85 : 0.72;

    let cached = this.skyTexCache.get(realm);
    if (!cached) {
      const img = this.images[art.imageSrc];
      const bgTex = buildEquirectangularSkyTexture(
        img,
        colorIntToHex(meta.skyTop),
        colorIntToHex(meta.skyMid),
        colorIntToHex(meta.skyHorizon),
        pal.isDark
      );
      const envTex = this.pmremGenerator.fromEquirectangular(bgTex).texture;
      cached = { bgTex, envTex };
      this.skyTexCache.set(realm, cached);
    }

    this.scene.background = cached.bgTex;
    this.scene.environment = cached.envTex;
  }

  private rebuildPlayerRig(): void {
    if (this.playerRig) {
      this.actorsGroup.remove(this.playerRig.root);
      disposeGroupResources(this.playerRig.root);
    }
    const anisotropy = this.webglReady ? this.renderer.capabilities.getMaxAnisotropy() : 2;
    this.playerRig = buildPhotorealHuman3D(
      getPlayerPhotorealSpec(this.appearance, this.activeProfileId),
      anisotropy,
      this.activeProfileId
    );
    this.actorsGroup.add(this.playerRig.root);
  }

  private syncGuestRig(): void {
    if (!this.summonedGuest) {
      if (this.guestRig) {
        this.actorsGroup.remove(this.guestRig.group);
        disposeGroupResources(this.guestRig.group);
        this.guestRig = null;
      }
      return;
    }

    if (this.guestRig && this.guestRig.guestId === this.summonedGuest.id) return;

    if (this.guestRig) {
      this.actorsGroup.remove(this.guestRig.group);
      disposeGroupResources(this.guestRig.group);
    }

    const anisotropy = this.webglReady ? this.renderer.capabilities.getMaxAnisotropy() : 2;
    const rig = buildPhotorealHuman3D(getGuestPhotorealSpec(this.summonedGuest), anisotropy);
    const gx = this.timeMachinePos[0] - 2.1;
    const gz = this.timeMachinePos[1] + 1.1;
    const gy = getTerrainHeight(this.realm, gx, gz);
    rig.root.position.set(gx, gy, gz);
    tagInteractiveObject(rig.root, {
      interactKind: 'timeGuest',
      interactId: this.summonedGuest.id,
      label: this.summonedGuest.name,
      sub: `${this.summonedGuest.yearLabel} · ${this.summonedGuest.role}`,
      worldX: gx,
      worldZ: gz,
    });
    this.actorsGroup.add(rig.root);
    this.guestRig = { rig, guestId: this.summonedGuest.id, group: rig.root };
  }

  private rebuildRealmLayout(realm: RealmLayer): void {
    // Dispose prior realm scenery & NPCs cleanly
    if (this.currentWorld) {
      this.scene.remove(this.currentWorld.group);
      this.currentWorld.dispose();
      this.currentWorld = null;
    }
    for (const pc of this.placedChars) {
      this.actorsGroup.remove(pc.rig.root);
      disposeGroupResources(pc.rig.root);
    }
    this.placedChars = [];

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

    const localChars = CHARACTERS.filter((c) => c.realm === realm);
    const visitingChars = CHARACTERS.filter((c) => c.realm !== realm);
    const selectedVisitors = visitingChars.filter((_, i) => (i + realm.length) % 3 === 0).slice(0, 8);
    const allRealmChars = [...localChars, ...selectedVisitors];

    const lecterns = LIBRARY_LECTERNS.filter((l) => l.realm === realm);
    const artifacts = ARTIFACTS.filter((a) => a.realm === realm);
    const tech = TECH_STATIONS.filter((t) => t.realm === realm);
    const nodes = DISCOVERY_NODES.filter((n) => n.realm === realm);

    this.placedNodes = nodes.map((def) => ({ def, x: def.position[0], z: def.position[2] }));
    this.placedLecterns = lecterns.map((def) => ({ def, x: def.position[0], z: def.position[2] }));
    this.placedArtifacts = artifacts.map((def) => ({ def, x: def.position[0], z: def.position[2] }));
    this.placedTech = tech.map((def) => ({ def, x: def.position[0], z: def.position[2] }));

    const anisotropy = this.webglReady ? this.renderer.capabilities.getMaxAnisotropy() : 1;
    this.currentWorld = buildRealmWorld3D(realm, {
      anisotropy,
      maxShadows: !this.isSoftwareGl && this.quality !== 'low',
      campfirePos: this.campfirePos,
      timeMachinePos: this.timeMachinePos,
      archwayPos: this.archwayPos,
      nodes: this.placedNodes,
      lecterns: this.placedLecterns,
      artifacts: this.placedArtifacts,
      techStations: this.placedTech,
    });
    this.scene.add(this.currentWorld.group);

    // Build all UNIQUE non-repeating photorealistic 3D NPCs (locals + visiting ambassadors) for this realm!
    this.placedChars = allRealmChars.map((def, i) => {
      const rig = buildPhotorealHuman3D(getNpcPhotorealSpec(def), anisotropy, def.id);
      let x = def.position[0];
      let z = def.position[2];
      if (i >= localChars.length) {
        const ang = (i / selectedVisitors.length) * Math.PI * 2;
        const rad = 7.5 + (i % 3) * 2.2;
        x = Math.cos(ang) * rad;
        z = Math.sin(ang) * rad;
      }
      const gy = getTerrainHeight(realm, x, z);
      rig.root.position.set(x, gy, z);

      tagInteractiveObject(rig.root, {
        interactKind: 'character',
        interactId: def.id,
        label: def.name,
        sub: def.role,
        worldX: x,
        worldZ: z,
      });
      this.actorsGroup.add(rig.root);

      const stationary = def.id === 'chief-sitting-bear' || def.id === 'grandmother-water';
      return {
        def,
        x,
        z,
        homeX: x,
        homeZ: z,
        targetX: x,
        targetZ: z,
        yaw: def.rotationY,
        waitTimer: 1.4 + (i % 6) * 0.9,
        walkPhase: (i * 0.8) % (Math.PI * 2),
        speedRatio: 0,
        phase: i * 1.13 + 0.4,
        stationary,
        rig,
      };
    });

    this.applyRealmEnvironment(realm);
    this.syncGuestRig();
  }

  private resetPlayerToSpawn(realm: RealmLayer): void {
    const meta = REALM_META[realm];
    this.playerX = meta.spawnPos[0];
    this.playerZ = meta.spawnPos[2];
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.playerYaw = meta.spawnYaw;
    this.camYaw = meta.spawnYaw;
    this.camPitch = this.cameraMode === 'overview' ? 0.34 : 0.14;
    this.jumpHeight = 0;
    this.jumpVel = 0;
    this.targetXZ = null;
    this.sittingAtFire = false;
    this.camInitialized = false;
    this.updateProximity();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('gamepadconnected', this.handleGamepadConnect);
    window.addEventListener('gamepaddisconnected', this.handleGamepadDisconnect);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
    dom.addEventListener('contextmenu', this.handleContextMenu);
  }

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handlePointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    if (locked !== this.pointerLocked) {
      this.pointerLocked = locked;
      this.emitState(true);
    }
  };

  private handleResize = (): void => {
    const rect = this.mount.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || window.innerWidth));
    const h = Math.max(240, Math.round(rect.height || window.innerHeight));
    this.viewW = w;
    this.viewH = h;

    const qualityCap = this.quality === 'low' ? 1 : this.quality === 'medium' ? 1.35 : 1.75;
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, qualityCap);

    this.hudCanvas.width = Math.round(w * dpr);
    this.hudCanvas.height = Math.round(h * dpr);
    this.hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.webglReady) {
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  };

  private handleGamepadConnect = (): void => {
    this.gamepadConnected = true;
    this.emitState(true);
  };

  private handleGamepadDisconnect = (): void => {
    this.gamepadConnected = false;
    this.emitState(true);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    this.keys.add(e.code);
    if (this.mode !== 'playing') return;

    if (e.code === 'KeyE') {
      e.preventDefault();
      if (!this.uiOverlayOpen && !this.hasActiveOverlay()) {
        this.interactNearby();
      }
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (!this.uiOverlayOpen && !this.hasActiveOverlay()) {
        this.emitAetherPulse();
      }
    } else if (e.code === 'KeyF') {
      e.preventDefault();
      if (!this.uiOverlayOpen && !this.hasActiveOverlay()) {
        this.jump();
      }
    } else if (e.code === 'KeyV') {
      e.preventDefault();
      if (!this.uiOverlayOpen && !this.hasActiveOverlay()) {
        const order: Array<'cinematic' | 'first-person' | 'overview'> = ['cinematic', 'first-person', 'overview'];
        const next = order[(order.indexOf(this.cameraMode) + 1) % order.length];
        this.setCameraMode(next);
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'playing' || this.uiOverlayOpen || this.hasActiveOverlay()) return;
    this.audio.init();
    this.audio.resume();

    if (this.pointerLocked) {
      // In Pointer Lock free-look mode, left click interacts with center crosshair target or emits subtle click
      if (e.button === 0) {
        this.interactCenterCrosshair();
      }
      return;
    }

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
    if (this.mode !== 'playing' || this.uiOverlayOpen || this.hasActiveOverlay()) return;

    if (this.pointerLocked) {
      const ySign = this.invertY ? -1 : 1;
      this.camYaw = wrapAngle(this.camYaw + e.movementX * 0.0028 * this.lookSensitivity);
      this.camPitch = clamp(this.camPitch + e.movementY * 0.0024 * this.lookSensitivity * ySign, -1.18, 1.25);
      this.mousePos = { x: this.viewW * 0.5, y: this.viewH * 0.5 };
      return;
    }

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mousePos = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    if (!this.pointerDrag.active) return;

    const dx = e.clientX - this.pointerDrag.lastX;
    const dy = e.clientY - this.pointerDrag.lastY;
    this.pointerDrag.lastX = e.clientX;
    this.pointerDrag.lastY = e.clientY;

    if (Math.hypot(e.clientX - this.pointerDrag.startX, e.clientY - this.pointerDrag.startY) > 6) {
      this.pointerDrag.moved = true;
    }

    if (this.pointerDrag.moved) {
      const ySign = this.invertY ? -1 : 1;
      this.camYaw = wrapAngle(this.camYaw + dx * 0.0046 * this.lookSensitivity);
      this.camPitch = clamp(this.camPitch + dy * 0.0038 * this.lookSensitivity * ySign, -1.18, 1.25);
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.pointerDrag.active) return;
    const wasMoved = this.pointerDrag.moved;
    this.pointerDrag.active = false;
    if (wasMoved || this.mode !== 'playing' || this.uiOverlayOpen || this.hasActiveOverlay()) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    // 1. Raycast exact interactive 3D object first!
    const picked = this.pickInteractiveAtNDC(
      (sx / Math.max(1, this.viewW)) * 2 - 1,
      -(sy / Math.max(1, this.viewH)) * 2 + 1
    );
    if (picked) {
      const d = distXZ(this.playerX, this.playerZ, picked.worldX, picked.worldZ);
      if (d <= 5.4) {
        this.triggerInteractiveData(picked);
      } else {
        this.targetXZ = { x: picked.worldX, z: picked.worldZ };
        this.pendingClickAction = () => this.triggerInteractiveData(picked);
        if (this.sittingAtFire) this.standFromCampfire();
      }
      return;
    }

    // 2. If empty world/sky/ground clicked with mouse on desktop, offer Pointer Lock free-look OR ground click walk
    if (e.pointerType === 'mouse' && e.button === 0) {
      // Shift/Right/Center or double feel vs smooth click-to-look: engage Pointer Lock on canvas click so God-of-War mouse steering feels instant!
      try {
        this.renderer.domElement.requestPointerLock?.();
      } catch {
        // Fallback smoothly to ground click-to-walk below
      }
      return;
    }

    // Touch tap-to-walk anywhere in unlimited 3D terrain!
    _ndcVec.set((sx / Math.max(1, this.viewW)) * 2 - 1, -(sy / Math.max(1, this.viewH)) * 2 + 1);
    this.raycaster.setFromCamera(_ndcVec, this.camera);
    const hitPoint = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hitPoint)) {
      this.targetXZ = { x: hitPoint.x, z: hitPoint.z };
      this.pendingClickAction = null;
      if (this.sittingAtFire) this.standFromCampfire();
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.mode !== 'playing' || this.uiOverlayOpen) return;
    this.camDistanceScale = clamp(this.camDistanceScale + e.deltaY * 0.001, 0.55, 2.8);
  };

  private interactCenterCrosshair(): void {
    const picked = this.pickInteractiveAtNDC(0, 0);
    if (picked && distXZ(this.playerX, this.playerZ, picked.worldX, picked.worldZ) <= 9.5) {
      this.triggerInteractiveData(picked);
    } else {
      this.interactNearby();
    }
  }

  private pickInteractiveAtNDC(ndcX: number, ndcY: number): InteractiveUserData | null {
    _ndcVec.set(ndcX, ndcY);
    this.raycaster.setFromCamera(_ndcVec, this.camera);
    const hits = this.raycaster.intersectObjects(this.scene.children, true);
    for (const h of hits) {
      if (h.distance > 65) continue;
      let obj: THREE.Object3D | null = h.object;
      while (obj) {
        if (obj.userData?.interact) {
          return obj.userData.interact as InteractiveUserData;
        }
        obj = obj.parent;
      }
    }
    return null;
  }

  private triggerInteractiveData(data: InteractiveUserData): void {
    // Release pointer lock gently so modal conversations can be clicked easily
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }

    switch (data.interactKind) {
      case 'character': {
        const ch = CHARACTERS.find((c) => c.id === data.interactId);
        if (ch) this.activateCharacter(ch);
        break;
      }
      case 'timeGuest': {
        if (this.summonedGuest) {
          this.activeTimeGuest = this.summonedGuest;
          this.audio.playCharacterGreeting(528);
          this.emitState(true);
        }
        break;
      }
      case 'tech': {
        const st = TECH_STATIONS.find((t) => t.id === data.interactId);
        if (st) {
          this.discoveredTechIds.add(st.id);
          this.activeTech = st;
          this.audio.playTechActivate(this.techFrequencies[st.id] ?? st.defaultHz, 0.85);
          this.emitState(true);
        }
        break;
      }
      case 'lectern': {
        const l = LIBRARY_LECTERNS.find((x) => x.id === data.interactId);
        if (l) {
          this.activeLectern = l;
          this.audio.playBookOpen();
          this.emitState(true);
        }
        break;
      }
      case 'artifact': {
        const a = ARTIFACTS.find((x) => x.id === data.interactId);
        if (a) {
          this.artifactIds.add(a.id);
          this.activeArtifact = a;
          this.audio.playDiscoveryChime(a.frequencyHz, [1, 1.25, 1.5]);
          this.spawnWorldBurst(data.worldX, 1.4, data.worldZ, a.accentHex, 24);
          this.emitState(true);
        }
        break;
      }
      case 'node': {
        const n = DISCOVERY_NODES.find((x) => x.id === data.interactId);
        if (n) {
          this.discoveredIds.add(n.id);
          this.activeNode = n;
          this.audio.playDiscoveryChime(n.frequencyHz, n.chordRatios);
          this.spawnWorldBurst(data.worldX, 1.5, data.worldZ, n.accentHex, 24);
          this.checkFinale();
          this.emitState(true);
        }
        break;
      }
      case 'campfire':
        if (this.sittingAtFire) this.standFromCampfire();
        else this.sitAtCampfire();
        break;
      case 'timeMachine':
        this.audio.playTimeJump();
        this.callbacks.onTimeMachineOpen?.();
        break;
      case 'archway':
        this.travelToRealm(this.realm === 'surface' ? 'hidden' : 'surface');
        break;
    }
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
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.metIds.add(charDef.id);
    this.activeCharacter = charDef;
    this.audio.playCharacterGreeting(charDef.greetingHz);
    const placed = this.placedChars.find((c) => c.def.id === charDef.id);
    if (placed) {
      this.spawnWorldBurst(placed.x, 1.4, placed.z, charDef.accentHex, 20);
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

  private spawnWorldBurst(wx: number, wy: number, wz: number, color: string, count: number): void {
    if (!this.webglReady) return;
    _projVec.set(wx, getTerrainHeight(this.realm, wx, wz) + wy, wz).project(this.camera);
    if (_projVec.z > 1) return;
    const sx = (_projVec.x * 0.5 + 0.5) * this.viewW;
    const sy = (-_projVec.y * 0.5 + 0.5) * this.viewH;
    this.spawnBurst(sx, sy, color, count);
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
      pointerLocked: this.pointerLocked,
      gamepadConnected: this.gamepadConnected,
      veilFlash: this.veilFlash,
      finaleActive: this.finaleActive,
      cameraMode: this.cameraMode,
    });
  }

  private updateProximity(): void {
    const maxD = 4.4;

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
    this.nearCampfire = distXZ(this.playerX, this.playerZ, this.campfirePos[0], this.campfirePos[1]) < 4.5;
    this.nearTimeMachine = distXZ(this.playerX, this.playerZ, this.timeMachinePos[0], this.timeMachinePos[1]) < 4.8;
    this.nearArchway = distXZ(this.playerX, this.playerZ, this.archwayPos[0], this.archwayPos[1]) < 5.0;
    this.nearTimeGuest = Boolean(
      this.summonedGuest &&
      distXZ(this.playerX, this.playerZ, this.timeMachinePos[0] - 2.1, this.timeMachinePos[1] + 1.1) < 4.4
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

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl && this.mode === 'playing') {
      this.afterDraw(() => {
        this.rafId = requestAnimationFrame(this.loop);
      });
    } else {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  private afterDraw(cb: () => void): void {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        this.timeoutId = window.setTimeout(cb, 65);
        return;
      }
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.timeoutId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          this.timeoutId = window.setTimeout(cb, 55);
        }
      };
      this.timeoutId = window.setTimeout(poll, 5);
    } catch {
      this.timeoutId = window.setTimeout(cb, 65);
    }
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    this.update(dt);
    this.render();
    this.scheduleNextTick();
  };

  private update(dt: number): void {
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

    // Animate current WebGL realm (water shader, spinning astrolabes, crackling campfire, birds, motes)
    this.currentWorld?.update(this.elapsed, dt);

    // 2D burst particles on HUD
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const bp = this.bursts[i];
      bp.life += dt;
      bp.x += bp.vx * dt;
      bp.y += bp.vy * dt;
      bp.vy += 120 * dt;
      if (bp.life >= bp.maxLife) this.bursts.splice(i, 1);
    }

    // Expanding 3D Aether Pulse Torus Rings
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const pw = this.pulses[i];
      pw.radius += dt * 16.5;
      const t = pw.radius / pw.maxRadius;
      pw.mesh.scale.setScalar(pw.radius);
      pw.mat.opacity = Math.max(0, (1 - t) * 0.9);
      if (pw.radius >= pw.maxRadius) {
        this.pulseGroup.remove(pw.mesh);
        pw.mesh.geometry.dispose();
        pw.mat.dispose();
        this.pulses.splice(i, 1);
      }
    }

    // UNRESTRICTED OMNIDIRECTIONAL OPEN-WORLD MOVEMENT & GOD OF WAR CONTROLS
    if (this.mode === 'playing' && !this.uiOverlayOpen && !this.hasActiveOverlay()) {
      let strafe = this.joyX;
      let forward = -this.joyY;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;

      if (this.keys.has('KeyQ')) this.camYaw = wrapAngle(this.camYaw - 2.1 * dt);
      if (this.keys.has('KeyC')) this.camYaw = wrapAngle(this.camYaw + 2.1 * dt);

      const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
      const pad = pads && pads[0];
      if (pad) {
        if (Math.abs(pad.axes[0]) > 0.16) strafe += pad.axes[0];
        if (Math.abs(pad.axes[1]) > 0.16) forward -= pad.axes[1];
        if (Math.abs(pad.axes[2]) > 0.16) {
          this.camYaw = wrapAngle(this.camYaw + pad.axes[2] * 2.5 * this.lookSensitivity * dt);
        }
        if (Math.abs(pad.axes[3]) > 0.16) {
          const ySign = this.invertY ? -1 : 1;
          this.camPitch = clamp(this.camPitch + pad.axes[3] * 1.8 * ySign * dt, -1.15, 1.2);
        }
      }

      const sprinting = this.touchSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      const inputLen = Math.hypot(strafe, forward);

      let desiredVx = 0;
      let desiredVz = 0;

      if (inputLen > 0.08) {
        this.targetXZ = null;
        this.pendingClickAction = null;
        if (this.sittingAtFire) this.standFromCampfire();

        const nS = strafe / Math.max(1, inputLen);
        const nF = forward / Math.max(1, inputLen);

        // Camera-relative world movement direction (camYaw=0 faces North -Z)
        const fx0 = Math.sin(this.camYaw);
        const fz0 = -Math.cos(this.camYaw);
        const rx = Math.cos(this.camYaw);
        const rz = Math.sin(this.camYaw);

        const moveX = fx0 * nF + rx * nS;
        const moveZ = fz0 * nF + rz * nS;
        const speed = sprinting ? 13.8 : 7.8;

        desiredVx = moveX * speed;
        desiredVz = moveZ * speed;
        // Hero rotates gracefully toward travel direction (atan2(moveX, moveZ) since character front face is +Z!)
        this.playerYaw = Math.atan2(moveX, moveZ);
      } else if (this.targetXZ) {
        const dx = this.targetXZ.x - this.playerX;
        const dz = this.targetXZ.z - this.playerZ;
        const d = Math.hypot(dx, dz);
        if (d < 0.55) {
          this.targetXZ = null;
          if (this.pendingClickAction) {
            const fn = this.pendingClickAction;
            this.pendingClickAction = null;
            fn();
          }
        } else {
          const spd = d > 3.5 ? 9.6 : Math.max(3.6, d * 2.6);
          const dirX = dx / d;
          const dirZ = dz / d;
          desiredVx = dirX * spd;
          desiredVz = dirZ * spd;
          this.playerYaw = Math.atan2(dirX, dirZ);
        }
      }

      // Exponential acceleration & deceleration inertia
      const accelRate = desiredVx !== 0 || desiredVz !== 0 ? 11.0 : 9.8;
      const blend = 1 - Math.exp(-accelRate * dt);
      this.playerVelX += (desiredVx - this.playerVelX) * blend;
      this.playerVelZ += (desiredVz - this.playerVelZ) * blend;

      this.playerX += this.playerVelX * dt;
      this.playerZ += this.playerVelZ * dt;

      // Infinite seamless exploration across outer horizon up to 540m terrain sheet radius
      const worldEdge = 540;
      const pDist = Math.hypot(this.playerX, this.playerZ);
      if (pDist > worldEdge) {
        this.playerX = (this.playerX / pDist) * worldEdge;
        this.playerZ = (this.playerZ / pDist) * worldEdge;
      }

      const actualSpeed = Math.hypot(this.playerVelX, this.playerVelZ);
      this.speedRatio = clamp(actualSpeed / 12.2, 0, 1.12);

      // Waypoint ground marker
      if (this.targetXZ) {
        this.waypointMesh.visible = true;
        this.waypointMesh.position.set(
          this.targetXZ.x,
          getTerrainHeight(this.realm, this.targetXZ.x, this.targetXZ.z) + 0.08,
          this.targetXZ.z
        );
        const pulseS = 1 + 0.16 * Math.sin(this.elapsed * 6);
        this.waypointMesh.scale.setScalar(pulseS);
      } else {
        this.waypointMesh.visible = false;
      }

      // Dynamic footsteps synchronized to actual stride velocity & surface terrain
      if (this.speedRatio > 0.08 && this.jumpHeight === 0) {
        this.walkPhase += dt * (5.6 + this.speedRatio * 7.2);
        this.footstepAccum += dt * (this.speedRatio > 0.8 ? 3.2 : 2.0 + this.speedRatio * 0.65);
        if (this.footstepAccum >= 1) {
          this.footstepAccum = 0;
          const surfaceMat = getGroundSurfaceMaterial(this.realm, this.playerX, this.playerZ);
          this.audio.playFootstep(surfaceMat, this.speedRatio > 0.8);
        }
      }

      // Jump gravity
      if (this.jumpHeight > 0 || this.jumpVel !== 0) {
        this.jumpHeight += this.jumpVel * dt;
        this.jumpVel -= 19.2 * dt;
        if (this.jumpHeight <= 0) {
          this.jumpHeight = 0;
          this.jumpVel = 0;
        }
      }

      // Smooth FOV sprint swell (God of War dynamic speed feel)
      const targetFov = sprinting && this.speedRatio > 0.65 ? 63 : 56;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
        this.camera.updateProjectionMatrix();
      }

      this.updateProximity();
    } else {
      const stopBlend = 1 - Math.exp(-10 * dt);
      this.playerVelX += (0 - this.playerVelX) * stopBlend;
      this.playerVelZ += (0 - this.playerVelZ) * stopBlend;
      this.speedRatio = Math.max(0, this.speedRatio - dt * 8);
      this.waypointMesh.visible = false;
    }

    // Update God-of-War Spring-Arm 3D Camera BEFORE billboard tracking so zero frame lag occurs
    const playerGroundY = getTerrainHeight(this.realm, this.playerX, this.playerZ);
    this.updateCameraRig(dt, playerGroundY);

    const camX = this.camera.position.x;
    const camZ = this.camera.position.z;

    // Update Player Photorealistic 3D Avatar
    if (this.playerRig) {
      this.playerRig.root.visible = this.mode === 'playing' && this.cameraMode !== 'first-person';
      this.playerRig.root.position.set(this.playerX, playerGroundY, this.playerZ);
      updatePhotorealHumanAnimation(this.playerRig, {
        time: this.elapsed,
        walkPhase: this.walkPhase,
        speedRatio: this.speedRatio,
        camX,
        camZ,
        worldX: this.playerX,
        worldZ: this.playerZ,
        sitting: this.sittingAtFire,
        jumpOffset: this.jumpHeight,
      });
    }

    // Directional Sun Shadow frustum glides seamlessly with Hero across all kilometers of open world
    if (this.webglReady) {
      this.sunLight.position.set(this.playerX + 26, playerGroundY + 42, this.playerZ - 24);
      this.sunLight.target.position.set(this.playerX, playerGroundY, this.playerZ);
      this.sunLight.target.updateMatrixWorld();
    }

    // Update Living Non-Repeating Photorealistic 3D NPCs (Strolling, Breathing, Turning & Conversing!)
    for (const c of this.placedChars) {
      const dPlayer = distXZ(c.x, c.z, this.playerX, this.playerZ);
      const isConversing = this.activeCharacter?.id === c.def.id;

      if (c.stationary || isConversing || dPlayer < 5.2) {
        c.speedRatio = Math.max(0, c.speedRatio - dt * 3.5);
        c.yaw = Math.atan2(this.playerX - c.x, this.playerZ - c.z);
      } else if (c.waitTimer > 0) {
        c.speedRatio = Math.max(0, c.speedRatio - dt * 3.2);
        c.waitTimer -= dt;
        if (c.waitTimer <= 0) {
          const ang = (this.elapsed * 0.73 + c.phase * 2.7) % (Math.PI * 2);
          const rad = 1.6 + ((c.phase * 3.1 + this.elapsed) % 2.4);
          c.targetX = c.homeX + Math.cos(ang) * rad;
          c.targetZ = c.homeZ + Math.sin(ang) * rad;
        }
      } else {
        const dx = c.targetX - c.x;
        const dz = c.targetZ - c.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.28) {
          c.waitTimer = 3.5 + ((c.phase * 1.9 + this.elapsed * 0.1) % 4.5);
          c.speedRatio = Math.max(0, c.speedRatio - dt * 3.2);
        } else {
          const strollSpeed = 1.3;
          const step = Math.min(d, strollSpeed * dt);
          c.x += (dx / d) * step;
          c.z += (dz / d) * step;
          c.speedRatio = Math.min(0.45, c.speedRatio + dt * 2.4);
          c.walkPhase += dt * (4.6 + c.speedRatio * 4.8);
          c.yaw = Math.atan2(dx, dz);
        }
      }

      const gy = getTerrainHeight(this.realm, c.x, c.z);
      c.rig.root.position.set(c.x, gy, c.z);
      updatePhotorealHumanAnimation(c.rig, {
        time: this.elapsed,
        walkPhase: c.walkPhase,
        speedRatio: c.speedRatio,
        camX,
        camZ,
        worldX: c.x,
        worldZ: c.z,
        speaking: isConversing,
        phaseOffset: c.phase,
      });

      // Keep raycast metadata coordinates synced with live NPC positions
      if (c.rig.root.userData?.interact) {
        (c.rig.root.userData.interact as InteractiveUserData).worldX = c.x;
        (c.rig.root.userData.interact as InteractiveUserData).worldZ = c.z;
      }
    }

    // Animate Summoned Time Guest
    if (this.guestRig && this.summonedGuest) {
      const gx = this.timeMachinePos[0] - 2.1;
      const gz = this.timeMachinePos[1] + 1.1;
      updatePhotorealHumanAnimation(this.guestRig.rig, {
        time: this.elapsed,
        walkPhase: 0,
        speedRatio: 0,
        camX,
        camZ,
        worldX: gx,
        worldZ: gz,
        speaking: this.activeTimeGuest?.id === this.summonedGuest.id,
      });
    }

    // Throttled Hover Raycast Label
    if (this.mode === 'playing' && !this.hasActiveOverlay() && !this.uiOverlayOpen) {
      if (this.elapsed - this.lastHoverCheck > 0.05) {
        this.lastHoverCheck = this.elapsed;
        this.updateHoverLabel();
      }
    } else {
      this.hoverLabel = null;
    }
  }

  private updateCameraRig(dt: number, playerGroundY: number): void {
    const fx = Math.sin(this.camYaw);
    const fz = -Math.cos(this.camYaw);
    const rx = Math.cos(this.camYaw);
    const rz = Math.sin(this.camYaw);

    const cosP = Math.cos(this.camPitch);
    const sinP = Math.sin(this.camPitch);

    if (this.cameraMode === 'first-person') {
      const eyeY = playerGroundY + 1.66 + this.jumpHeight;
      _v1.set(this.playerX, eyeY, this.playerZ);
      _v2.set(
        this.playerX + fx * cosP * 10,
        eyeY - sinP * 10,
        this.playerZ + fz * cosP * 10
      );
      this.camera.position.copy(_v1);
      this.camera.lookAt(_v2);
      this.camInitialized = true;
      return;
    }

    // God-of-War Right-Shoulder Spring Arm ('cinematic') or Wide Epic Vista ('overview')
    const baseDist = this.cameraMode === 'overview' ? 9.8 : 3.25;
    const dist = baseDist * this.camDistanceScale;
    const shoulderOffset = this.cameraMode === 'overview' ? 0 : 0.62 * clamp(dist / 3.4, 0.55, 1.35);

    const focusY = playerGroundY + (this.cameraMode === 'overview' ? 1.85 : 1.48) + this.jumpHeight * 0.6;
    _v2.set(
      this.playerX + rx * shoulderOffset,
      focusY,
      this.playerZ + rz * shoulderOffset
    );

    let desX = _v2.x - fx * cosP * dist;
    let desY = _v2.y + sinP * dist + 0.25;
    let desZ = _v2.z - fz * cosP * dist;

    // Ground/terrain clearance anti-clipping
    const minGround = getTerrainHeight(this.realm, desX, desZ) + 0.42;
    if (desY < minGround) desY = minGround;

    _v1.set(desX, desY, desZ);

    if (!this.camInitialized) {
      this.camCurrentPos.copy(_v1);
      this.camCurrentLook.copy(_v2);
      this.camInitialized = true;
    } else {
      const damp = 1 - Math.exp(-15.5 * dt);
      this.camCurrentPos.lerp(_v1, damp);
      this.camCurrentLook.lerp(_v2, damp);
    }

    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
  }

  private updateHoverLabel(): void {
    const ndcX = this.pointerLocked ? 0 : (this.mousePos.x / Math.max(1, this.viewW)) * 2 - 1;
    const ndcY = this.pointerLocked ? 0 : -(this.mousePos.y / Math.max(1, this.viewH)) * 2 + 1;
    const picked = this.pickInteractiveAtNDC(ndcX, ndcY);
    if (!picked) {
      this.hoverLabel = null;
      return;
    }
    const gy = getTerrainHeight(this.realm, picked.worldX, picked.worldZ);
    _projVec.set(picked.worldX, gy + 2.15, picked.worldZ).project(this.camera);
    if (_projVec.z > 1) {
      this.hoverLabel = null;
      return;
    }
    this.hoverLabel = {
      text: picked.label,
      sub: picked.sub,
      x: (_projVec.x * 0.5 + 0.5) * this.viewW,
      y: (-_projVec.y * 0.5 + 0.5) * this.viewH,
    };
  }

  private render(): void {
    if (this.mode === 'title') {
      if (this.webglReady) {
        this.renderer.domElement.style.display = 'none';
      }
      this.renderTitleHeroScene();
      return;
    }

    if (this.webglReady) {
      this.renderer.domElement.style.display = 'block';
      this.renderer.render(this.scene, this.camera);
    }

    // Draw clean lightweight HUD overlay (Compass + Bursts + Hover Nameplate)
    const ctx = this.hudCtx;
    ctx.clearRect(0, 0, this.viewW, this.viewH);

    // Interactive sparkles
    if (this.bursts.length > 0) {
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
    }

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
      drawCompassHUD(ctx, this.viewW, this.camYaw, this.playerX, this.playerZ, pins);
    }

    if (this.hoverLabel) {
      this.drawFloatingTag(ctx, this.hoverLabel.text, this.hoverLabel.sub, this.hoverLabel.x, this.hoverLabel.y);
    }
  }

  /** Preserves the iconic golden-hour hero overview landing framing on Title screen. */
  private renderTitleHeroScene(): void {
    const ctx = this.hudCtx;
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

  private drawFloatingTag(
    ctx: CanvasRenderingContext2D,
    title: string,
    sub: string,
    x: number,
    y: number
  ): void {
    ctx.save();
    ctx.font = '600 13px Inter, sans-serif';
    const w1 = ctx.measureText(title).width;
    ctx.font = '500 11px Inter, sans-serif';
    const w2 = ctx.measureText(sub).width;
    const bw = Math.max(w1, w2) + 28;
    const bh = 42;
    const bx = clamp(x - bw * 0.5, 12, this.viewW - bw - 12);
    const by = clamp(y - bh * 0.5, 14, this.viewH - bh - 14);

    ctx.fillStyle = 'rgba(10, 16, 26, 0.88)';
    ctx.strokeStyle = 'rgba(240, 200, 120, 0.65)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff4da';
    ctx.font = '600 13px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, bx + bw * 0.5, by + 18);
    ctx.fillStyle = 'rgba(240, 210, 148, 0.88)';
    ctx.font = '500 11px Inter, sans-serif';
    ctx.fillText(sub, bx + bw * 0.5, by + 33);
    ctx.restore();
  }

  // =========================================================================
  // PUBLIC API (100% COMPATIBLE WITH APP.TSX)
  // =========================================================================

  public setUiOverlayOpen(open: boolean): void {
    this.uiOverlayOpen = open;
    if (open && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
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
    this.rebuildPlayerRig();
    this.rebuildRealmLayout(this.realm);
    this.mode = 'playing';
    this.playerX = Number(data.playerPos?.[0]) || REALM_META[this.realm].spawnPos[0];
    this.playerZ = Number(data.playerPos?.[2]) || REALM_META[this.realm].spawnPos[2];
    this.playerYaw = Number(data.yaw) || 0;
    this.camYaw = this.playerYaw;
    this.camPitch = clamp(Number(data.pitch) || 0.14, -1.15, 1.2);
    this.camInitialized = false;
    this.emitState(true);
  }

  public setPlayerAppearance(appearance: CharacterAppearance, profileId?: string): void {
    this.appearance = appearance;
    if (profileId) this.activeProfileId = profileId;
    this.rebuildPlayerRig();
  }

  public getSaveSnapshot(): GameSaveData {
    const vols = this.audio.getVolumes();
    const gy = getTerrainHeight(this.realm, this.playerX, this.playerZ);
    return {
      version: 1,
      savedAt: Date.now(),
      realm: this.realm,
      playerPos: [this.playerX, gy + 1.72, this.playerZ],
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
    if (this.webglReady) {
      this.renderer.shadowMap.enabled = !this.isSoftwareGl && quality !== 'low';
    }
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
      this.jumpVel = 7.8;
      this.audio.playFootstep(getGroundSurfaceMaterial(this.realm, this.playerX, this.playerZ), true);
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
    if (this.webglReady) {
      const geo = new THREE.RingGeometry(0.88, 1.0, 48);
      geo.rotateX(-Math.PI / 2);
      const mat = new THREE.MeshBasicMaterial({
        color: this.realm === 'hidden' ? '#78e8ff' : '#ffdf88',
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        this.playerX,
        getTerrainHeight(this.realm, this.playerX, this.playerZ) + 0.12,
        this.playerZ
      );
      this.pulseGroup.add(mesh);
      this.pulses.push({ mesh, mat, radius: 1.0, maxRadius: 26 });
    }
  }

  public interactNearby(): void {
    this.audio.init();
    this.audio.resume();
    if (this.nearbyCharacter) {
      this.activateCharacter(this.nearbyCharacter);
    } else if (this.nearTimeGuest && this.summonedGuest) {
      if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock?.();
      this.activeTimeGuest = this.summonedGuest;
      this.audio.playCharacterGreeting(528);
      this.emitState(true);
    } else if (this.nearbyTech) {
      if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock?.();
      this.discoveredTechIds.add(this.nearbyTech.id);
      this.activeTech = this.nearbyTech;
      this.audio.playTechActivate(this.techFrequencies[this.nearbyTech.id] ?? this.nearbyTech.defaultHz, 0.9);
      this.emitState(true);
    } else if (this.nearbyLectern) {
      if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock?.();
      this.activeLectern = this.nearbyLectern;
      this.audio.playBookOpen();
      this.emitState(true);
    } else if (this.nearbyArtifact) {
      if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock?.();
      this.artifactIds.add(this.nearbyArtifact.id);
      this.activeArtifact = this.nearbyArtifact;
      this.audio.playDiscoveryChime(this.nearbyArtifact.frequencyHz, [1, 1.25, 1.5]);
      this.emitState(true);
    } else if (this.nearbyNode) {
      if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock?.();
      this.discoveredIds.add(this.nearbyNode.id);
      this.activeNode = this.nearbyNode;
      this.audio.playDiscoveryChime(this.nearbyNode.frequencyHz, this.nearbyNode.chordRatios);
      this.checkFinale();
      this.emitState(true);
    } else if (this.nearCampfire) {
      if (this.sittingAtFire) this.standFromCampfire();
      else this.sitAtCampfire();
    } else if (this.nearTimeMachine) {
      if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock?.();
      this.audio.playTimeJump();
      this.callbacks.onTimeMachineOpen?.();
    } else if (this.nearArchway) {
      this.travelToRealm(this.realm === 'surface' ? 'hidden' : 'surface');
    }
  }

  public sitAtCampfire(): void {
    this.playerX = this.campfirePos[0] + 1.85;
    this.playerZ = this.campfirePos[1] + 0.65;
    this.playerYaw = Math.atan2(-1.85, -0.65);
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
        this.spawnWorldBurst(placed.x, 1.5, placed.z, '#ffe4a0', 30);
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
    this.camPitch = mode === 'overview' ? 0.36 : mode === 'cinematic' ? 0.14 : 0.02;
    this.emitState(true);
  }

  public setVoiceDucking(ducking: boolean): void {
    this.audio.setVoiceDucking(ducking);
  }

  public summonTimeTravelGuest(guest: TimeTravelGuestDef): void {
    this.summonedGuest = guest;
    this.activeTimeGuest = guest;
    this.syncGuestRig();
    this.audio.init();
    this.audio.resume();
    this.audio.playTimeJump();
    this.spawnWorldBurst(this.timeMachinePos[0], 1.6, this.timeMachinePos[1], guest.accentHex, 34);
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
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.closeOverlay();
    this.mode = 'title';
    this.sittingAtFire = false;
    this.emitState(true);
  }

  public dispose(): void {
    this.disposed = true;
    this.unsubSprites?.();
    cancelAnimationFrame(this.rafId);
    clearTimeout(this.timeoutId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('gamepadconnected', this.handleGamepadConnect);
    window.removeEventListener('gamepaddisconnected', this.handleGamepadDisconnect);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    if (this.webglReady) {
      const dom = this.renderer.domElement;
      dom.removeEventListener('pointerdown', this.handlePointerDown);
      window.removeEventListener('pointermove', this.handlePointerMove);
      window.removeEventListener('pointerup', this.handlePointerUp);
      dom.removeEventListener('wheel', this.handleWheel);
      dom.removeEventListener('contextmenu', this.handleContextMenu);
      this.currentWorld?.dispose();
      for (const pc of this.placedChars) disposeGroupResources(pc.rig.root);
      if (this.playerRig) disposeGroupResources(this.playerRig.root);
      if (this.guestRig) disposeGroupResources(this.guestRig.group);
      for (const cached of this.skyTexCache.values()) {
        cached.bgTex.dispose();
        cached.envTex.dispose();
      }
      this.defaultStudioEnv?.dispose();
      this.pmremGenerator?.dispose();
      this.renderer?.dispose();
    }
    this.audio.dispose();
    this.mount.innerHTML = '';
  }
}
