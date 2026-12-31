import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { HarmonicAudioEngine, FootstepSurface } from './audio';
import { CharacterVisual } from './characters';
import {
  ARCHWAY_Z,
  ArtifactDef,
  CAMPFIRE_POS,
  CAMPFIRE_SEAT_POS,
  CharacterDef,
  DISCOVERY_NODES,
  DiscoveryNodeDef,
  HIDDEN_Y,
  LibraryLecternDef,
  REALM_META,
  RealmLayer,
  SURFACE_Y,
  TechStationDef,
  TIME_MACHINE_POS,
  TimeTravelGuestDef,
} from './data';
import { buildDualWorld, NodeVisual, WorldRefs } from './geometry';
import { ArtifactVisual, LibraryLecternVisual, TechStationVisual } from './realms';
import { generateProceduralTextures, ProceduralTexturePack } from './textures';
import type { GameSaveData, GraphicsQuality } from './saveSystem';
import { CharacterAppearance, PRESET_CHARACTER_PROFILES } from './characterTypes';
import { buildPlayerAvatar, PlayerAvatarRig, updatePlayerAvatar } from './playerAvatar';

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

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _lookTarget = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _colorOut = new THREE.Color();
const _burstColor = new THREE.Color();

const SURFACE_SKY_BG = new THREE.Color(0x5c80a8);
const SURFACE_SKY_TOP = new THREE.Color(0x0e2a54);
const SURFACE_SKY_MID = new THREE.Color(0x3b6fa2);
const SURFACE_SKY_HOR = new THREE.Color(0xdfb282);

const CINEMATIC_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.0 },
    uContrast: { value: 1.045 },
    uSaturation: { value: 1.08 },
    uWarmth: { value: 0.015 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uVignette;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uWarmth;
    varying vec2 vUv;

    float ditherHash(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = max(texel.rgb, vec3(0.0));

      // Gentle optical filmic S-curve contrast
      col = pow(col, vec3(1.0 / 1.02));
      col = (col - 0.5) * uContrast + 0.5;
      col = max(col, vec3(0.0));

      // Subtle split-tone: warm sunlit highlights, cool sapphire deep shadows
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = vec3(0.95, 0.98, 1.05);
      vec3 highlightTint = vec3(1.0 + uWarmth, 1.0 + uWarmth * 0.45, 1.0 - uWarmth * 0.55);
      col *= mix(shadowTint, highlightTint, smoothstep(0.15, 0.85, lum));

      // Refined saturation boost
      float gray = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(gray), col, uSaturation);

      // Soft optical lens vignette
      vec2 centered = (vUv - 0.5) * vec2(1.08, 1.0);
      float vig = 1.0 - smoothstep(0.42, 0.96, length(centered)) * uVignette;
      col *= vig;

      // Imperceptible anti-banding film dither
      col += (ditherHash(vUv * vec2(1920.0, 1080.0)) - 0.5) * (1.0 / 255.0);

      gl_FragColor = vec4(max(col, vec3(0.0)), texel.a);
    }
  `,
};

interface BurstParticle {
  mesh: THREE.Sprite;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

function createSkyDome(skyTex?: THREE.Texture): THREE.Mesh {
  const geo = new THREE.SphereGeometry(280, 56, 32);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTop: { value: SURFACE_SKY_TOP.clone() },
      uMid: { value: SURFACE_SKY_MID.clone() },
      uHorizon: { value: SURFACE_SKY_HOR.clone() },
      uSunDir: { value: new THREE.Vector3(0.55, 0.34, -0.58).normalize() },
      uSunGlow: { value: new THREE.Color(0xffe9be) },
      uEraTint: { value: new THREE.Color(0xffffff) },
      uStarIntensity: { value: 0.35 },
      uSkyTex: { value: skyTex || null },
      uHasSkyTex: { value: skyTex ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunGlow;
      uniform vec3 uEraTint;
      uniform float uStarIntensity;
      uniform sampler2D uSkyTex;
      uniform float uHasSkyTex;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * noise2(p);
          p = rot * p * 2.03 + vec2(11.3, 7.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        // Clean azure zenith down to crisp sunlit horizon (no murky haze wash)
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
        col = mix(col, uTop, smoothstep(0.24, 0.82, h));

        // Sample strictly the UPPER sky half (v: 0.515..0.985) of the cumulus panorama so clouds never flip
        if (uHasSkyTex > 0.5) {
          float az = atan(d.z, d.x) / 6.2831853 + 0.5;
          float panoV = 0.515 + clamp(d.y * 0.46, 0.0, 0.465);
          vec2 pUv = vec2(az * 2.0 + uTime * 0.0018, panoV);
          vec3 pano = texture2D(uSkyTex, pUv).rgb;
          float panoWeight = smoothstep(-0.04, 0.06, d.y) * smoothstep(0.95, 0.28, d.y);
          vec3 tintedPano = pano * mix(vec3(1.0), mix(uHorizon, uMid, clamp(d.y * 1.4, 0.0, 1.0)) * 1.18, 0.22);
          col = mix(col, tintedPano, panoWeight * 0.84);
        }

        // Subtle high-zenith evening stars only when darkness/twilight calls for them
        if (uStarIntensity > 0.05 && d.y > 0.26) {
          vec2 starUv = vec2(atan(d.z, d.x) * 52.0, d.y * 104.0);
          vec2 cell = floor(starUv);
          vec2 f = fract(starUv) - 0.5;
          float rnd = hash21(cell);
          if (rnd > 0.89) {
            vec2 offset = vec2(hash21(cell + 17.3) - 0.5, hash21(cell + 43.1) - 0.5) * 0.65;
            float dist = length(f - offset);
            float twinkle = 0.72 + 0.28 * sin(uTime * (2.0 + rnd * 3.0) + rnd * 40.0);
            float star = smoothstep(0.13, 0.0, dist) * twinkle * smoothstep(0.28, 0.62, d.y);
            vec3 starCol = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.94, 0.82), fract(rnd * 13.7));
            col += starCol * star * uStarIntensity * 0.55;
          }
        }

        float sunAlign = max(dot(d, uSunDir), 0.0);

        // Dual drifting volumetric cloud decks (crisp sunlit cream tops, cool slate-blue shadowed undersides)
        if (d.y > 0.05) {
          float altMask = smoothstep(0.05, 0.20, d.y) * smoothstep(0.99, 0.72, d.y);

          // Deck 1: lower bold fair-weather cumulus sweeping steadily across the sky
          vec2 cUv1 = (d.xz / (d.y + 0.24)) * 0.92 + vec2(uTime * 0.019, uTime * 0.005);
          float cShape1 = fbm(cUv1);
          float cBillow1 = fbm(cUv1 * 2.25 - vec2(uTime * 0.007, 0.0));
          float density1 = smoothstep(0.49, 0.74, cShape1 * 0.68 + cBillow1 * 0.32);
          float litShift1 = fbm(cUv1 + normalize(uSunDir.xz + vec2(0.001)) * 0.11);
          float rimLight1 = smoothstep(0.32, 0.82, litShift1);
          vec3 cShadow1 = mix(vec3(0.56, 0.66, 0.78), uMid * 0.88, 0.38);
          vec3 cTop1 = mix(vec3(0.98, 0.97, 0.94), uSunGlow * 1.12, pow(sunAlign, 2.2) * 0.55);
          vec3 cCol1 = mix(cShadow1, cTop1, clamp(rimLight1 * 0.78 + cBillow1 * 0.28, 0.0, 1.0));
          col = mix(col, cCol1, density1 * altMask * 0.66);

          // Deck 2: higher faster wispy cirrus catching golden sunlight
          vec2 cUv2 = (d.xz / (d.y + 0.16)) * 1.75 + vec2(uTime * 0.032, -uTime * 0.008);
          float cShape2 = fbm(cUv2);
          float cDetail2 = fbm(cUv2 * 2.8 + vec2(uTime * 0.011, 0.0));
          float density2 = smoothstep(0.58, 0.86, cShape2 * 0.62 + cDetail2 * 0.38);
          vec3 cCol2 = mix(vec3(0.86, 0.91, 0.97), uSunGlow * 1.08, pow(sunAlign, 2.5) * 0.55);
          col = mix(col, cCol2, density2 * altMask * 0.34);
        }

        // Crisp solar disc + subtle clear-sky corona
        col += uSunGlow * (pow(sunAlign, 18.0) * 0.14 + pow(sunAlign, 72.0) * 0.26 + pow(sunAlign, 380.0) * 1.35);
        col *= uEraTint;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

interface DriftingCloud {
  group: THREE.Group;
  speed: number;
  baseX: number;
  baseZ: number;
  baseY: number;
  span: number;
}

function createDriftingClouds(): { group: THREE.Group; clouds: DriftingCloud[] } {
  const group = new THREE.Group();
  const clouds: DriftingCloud[] = [];

  // Shared sculpted puff geometry tinted warm cream on top & cool blue-grey underneath (zero haze/fog!)
  const puffGeo = new THREE.SphereGeometry(1, 14, 12);
  const posAttr = puffGeo.attributes.position;
  const colArr = new Float32Array(posAttr.count * 3);
  const cTop = new THREE.Color(0xfffaf0);
  const cBot = new THREE.Color(0xa6b9cf);
  const tmp = new THREE.Color();
  for (let i = 0; i < posAttr.count; i++) {
    const ny = THREE.MathUtils.clamp((posAttr.getY(i) + 1) * 0.5, 0, 1);
    const smoothT = ny * ny * (3 - 2 * ny);
    tmp.copy(cBot).lerp(cTop, smoothT);
    colArr[i * 3] = tmp.r;
    colArr[i * 3 + 1] = tmp.g;
    colArr[i * 3 + 2] = tmp.b;
  }
  puffGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));

  const cloudMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
    emissive: new THREE.Color(0x3a4a5e),
    emissiveIntensity: 0.22,
  });

  const rnd = (seed: number) => {
    const x = Math.sin(seed * 91.7) * 43758.5453;
    return x - Math.floor(x);
  };

  const count = 18;
  for (let i = 0; i < count; i++) {
    const cg = new THREE.Group();
    const puffs = 5 + (i % 4);
    const scaleBase = 1.0 + rnd(i * 13 + 3) * 0.95;

    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      const t = (p / Math.max(1, puffs - 1)) - 0.5;
      const sx = (4.2 + rnd(i * 31 + p * 7) * 3.8) * scaleBase;
      const sy = (1.6 + rnd(i * 37 + p * 11) * 1.9 + (1 - Math.abs(t) * 1.5) * 1.1) * scaleBase;
      const sz = (3.4 + rnd(i * 41 + p * 5) * 2.8) * scaleBase;
      puff.scale.set(sx, sy, sz);
      puff.position.set(
        t * 14.5 * scaleBase + (rnd(i * 19 + p) - 0.5) * 3.0,
        (1 - Math.abs(t) * 1.4) * 1.5 * scaleBase + (rnd(i * 23 + p) - 0.5) * 0.8,
        (rnd(i * 29 + p) - 0.5) * 4.5 * scaleBase
      );
      cg.add(puff);
    }

    const angle = (i / count) * Math.PI * 2 + rnd(i * 7) * 0.35;
    const dist = 42 + rnd(i * 17 + 5) * 115;
    const baseX = Math.cos(angle) * dist;
    const baseZ = Math.sin(angle) * dist;
    const baseY = 44 + rnd(i * 43 + 9) * 28;
    cg.position.set(baseX, baseY, baseZ);
    cg.rotation.y = rnd(i * 53) * Math.PI * 2;
    group.add(cg);

    clouds.push({
      group: cg,
      speed: 1.15 + rnd(i * 61 + 2) * 1.65,
      baseX,
      baseZ,
      baseY,
      span: 195,
    });
  }

  return { group, clouds };
}

export class SanctuaryEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private skyDome!: THREE.Mesh;
  private cloudGroup!: THREE.Group;
  private driftingClouds: DriftingCloud[] = [];

  private textures!: ProceduralTexturePack;
  private world!: WorldRefs;
  private audio = new HarmonicAudioEngine();

  private isSoftwareGl = false;
  private graphicsQuality: GraphicsQuality = 'high';
  private useComposer = true;
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private hiddenLights: THREE.PointLight[] = [];

  private burstPool: BurstParticle[] = [];

  private pulseRing!: THREE.Mesh;
  private pulseDome!: THREE.Mesh;
  private pulseActive = false;
  private pulseRadius = 0;
  private pulseOrigin = new THREE.Vector3();
  private pulseBoost = 0;

  private mode: 'title' | 'playing' = 'title';
  private realm: RealmLayer = 'surface';
  private realmBlend = 0;
  private targetBlend = 0;
  private cameraMode: 'first-person' | 'cinematic' | 'overview' = 'first-person';

  private playerPos = new THREE.Vector3(0, SURFACE_Y + 1.72, 11.4);
  private playerVel = new THREE.Vector3();
  private playerAvatar: PlayerAvatarRig | null = null;
  private activeProfileId = PRESET_CHARACTER_PROFILES[0].id;
  private prevYaw = 0;
  private verticalVel = 0;
  private jumpOffset = 0;
  private isGrounded = true;
  private yaw = 0;
  private pitch = 0.04;
  private targetYaw = 0;
  private targetPitch = 0.04;
  private currentFov = 58;
  private lookSensitivity = 1.0;
  private invertY = false;

  private transitioning = false;
  private transitionProgress = 0;
  private transitionFrom = new THREE.Vector3();
  private transitionTo = new THREE.Vector3();
  private transitionTargetRealm: RealmLayer = 'hidden';
  private transitionCooldown = 0;
  private veilFlash = 0;

  private enteringFromTitle = false;
  private enterProgress = 0;

  private discoveredIds = new Set<string>();
  private metIds = new Set<string>();
  private artifactIds = new Set<string>();
  private discoveredTechIds = new Set<string>();
  private masteredTechIds = new Set<string>();
  private techFrequencies: Record<string, number> = {};
  private techPowerLevels: Record<string, number> = {};
  private gamepadConnected = false;
  private prevGamepadButtons: boolean[] = [];

  private nearbyNode: NodeVisual | null = null;
  private nearbyChar: CharacterVisual | null = null;
  private nearbyLectern: LibraryLecternVisual | null = null;
  private nearbyArtifact: ArtifactVisual | null = null;
  private nearbyTech: TechStationVisual | null = null;

  private activeNode: DiscoveryNodeDef | null = null;
  private activeChar: CharacterDef | null = null;
  private activeLectern: LibraryLecternDef | null = null;
  private activeArtifact: ArtifactDef | null = null;
  private activeTech: TechStationDef | null = null;

  private nearArchway = false;
  private nearCampfire = false;
  private nearTimeMachine = false;
  private nearTimeGuest = false;
  private sittingAtFire = false;
  private finaleActive = false;
  private finaleIntensity = 0;

  private activeTimeGuest: TimeTravelGuestDef | null = null;
  private summonedGuest: TimeTravelGuestDef | null = null;
  private eraTintColor = new THREE.Color(0xffffff);
  private strideAccum = 0;

  private keys = new Set<string>();
  private joystick = { x: 0, y: 0 };
  private touchSprint = false;
  private isDragging = false;
  private pointerLocked = false;
  private uiBlockingPointer = false;
  private dragMoved = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lastEmitTime = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl =
      typeof navigator !== 'undefined' &&
      (Boolean(navigator.webdriver) || /HeadlessChrome|PhantomJS/i.test(navigator.userAgent));

    const ok = this.initScene();
    if (!ok) {
      this.callbacks.onWebGLFallback?.();
      return;
    }

    this.attachEvents();
    this.emitState(true);
    this.lastTime = performance.now();
    this.tick();
  }

  private createSafeRenderer(preferFast: boolean): THREE.WebGLRenderer | null {
    const attempts: Array<{ antialias: boolean; powerPreference: WebGLPowerPreference }> = preferFast
      ? [
          { antialias: true, powerPreference: 'high-performance' },
          { antialias: false, powerPreference: 'default' },
        ]
      : [{ antialias: false, powerPreference: 'default' }];

    for (const opts of attempts) {
      const canvas = document.createElement('canvas');
      const ctxAttrs: WebGLContextAttributes = {
        alpha: false,
        antialias: opts.antialias,
        depth: true,
        stencil: false,
        powerPreference: opts.powerPreference,
        preserveDrawingBuffer: false,
        failIfMajorPerformanceCaveat: false,
      };
      const rawCtx =
        (canvas.getContext('webgl2', ctxAttrs) as WebGL2RenderingContext | null) ||
        (canvas.getContext('webgl', ctxAttrs) as WebGLRenderingContext | null);
      if (!rawCtx || rawCtx.isContextLost()) {
        continue;
      }
      try {
        return new THREE.WebGLRenderer({
          canvas,
          context: rawCtx,
          antialias: opts.antialias,
          alpha: false,
          powerPreference: opts.powerPreference,
          failIfMajorPerformanceCaveat: false,
        });
      } catch {
        // Try next safer WebGL configuration without crashing
      }
    }
    return null;
  }

  private detectSoftwareContext(renderer: THREE.WebGLRenderer): boolean {
    try {
      const gl = renderer.getContext();
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      const maxTex = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 0;
      return (
        /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa|ANGLE.*SwiftShader|VirtualBox|VMware/i.test(gpu) ||
        maxTex < 4096
      );
    } catch {
      return true;
    }
  }

  private initScene(): boolean {
    try {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;

      this.callbacks.onLoadProgress?.(12, 'Initializing physically based renderer');
      const createdRenderer = this.createSafeRenderer(!this.isSoftwareGl);
      if (!createdRenderer) {
        console.warn('[SanctuaryEngine] WebGL context unavailable; switching to fallback view.');
        return false;
      }
      this.renderer = createdRenderer;
      if (!this.isSoftwareGl) {
        this.isSoftwareGl = this.detectSoftwareContext(this.renderer);
      }

      // Suppress spurious gl.validateProgram false positives (error 1282) in WebGL
      this.renderer.debug.checkShaderErrors = false;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      // Full crisp retina clarity up to DPR 2.0 (1.0 on software GL to prevent context loss)
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2.0));
      this.renderer.setSize(width, height);
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.container.appendChild(this.renderer.domElement);

      this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
      this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);

      this.scene = new THREE.Scene();
      this.scene.background = SURFACE_SKY_BG.clone();
      // Zero atmospheric fog/haze anywhere in the world for a crystal-clear view
      this.scene.fog = null;

      this.camera = new THREE.PerspectiveCamera(56, width / height, 0.15, 420);
      this.camera.position.set(0, 4.0, 15.8);
      this.camera.lookAt(0, 2.2, -6);

      this.callbacks.onLoadProgress?.(28, 'Baking studio environment lighting');
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      try {
        this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        this.scene.environmentIntensity = 0.94;
      } catch {
        this.scene.environment = null;
      } finally {
        pmrem.dispose();
      }

      this.callbacks.onLoadProgress?.(46, 'Synthesizing high-resolution stone, flora & sky maps');
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.textures = generateProceduralTextures(maxAniso);

      this.skyDome = createSkyDome(this.textures.skyPanoramaMap);
      this.scene.add(this.skyDome);

      const cloudLayer = createDriftingClouds();
      this.cloudGroup = cloudLayer.group;
      this.driftingClouds = cloudLayer.clouds;
      this.scene.add(this.cloudGroup);

      this.hemiLight = new THREE.HemisphereLight(0xb8d5f5, 0x5d4935, 0.84);
      this.scene.add(this.hemiLight);

      // Expanded golden-hour shadow frustum capped at 2048 to stay fast and prevent GPU context loss
      const maxShadowSize = this.isSoftwareGl ? 1024 : Math.min(2048, this.renderer.capabilities.maxTextureSize || 2048);
      this.sunLight = new THREE.DirectionalLight(0xffe4bd, 3.35);
      this.sunLight.position.set(38, 28, -32);
      this.sunLight.castShadow = !this.isSoftwareGl;
      this.sunLight.shadow.mapSize.width = maxShadowSize;
      this.sunLight.shadow.mapSize.height = maxShadowSize;
      this.sunLight.shadow.camera.near = 4;
      this.sunLight.shadow.camera.far = 152;
      this.sunLight.shadow.camera.left = -56;
      this.sunLight.shadow.camera.right = 56;
      this.sunLight.shadow.camera.top = 56;
      this.sunLight.shadow.camera.bottom = -56;
      this.sunLight.shadow.bias = -0.00012;
      this.sunLight.shadow.normalBias = 0.018;
      this.sunLight.shadow.radius = 1.55;
      this.scene.add(this.sunLight);

      this.rimLight = new THREE.DirectionalLight(0xc6ddff, 1.02);
      this.rimLight.position.set(-24, 18, 28);
      this.scene.add(this.rimLight);

      const hCyan1 = new THREE.PointLight(0x5adbe6, 26, 38, 1.45);
      hCyan1.position.set(-10, HIDDEN_Y + 6.5, 4);
      const hCyan2 = new THREE.PointLight(0x58d4e8, 22, 34, 1.45);
      hCyan2.position.set(11, HIDDEN_Y + 5.8, -4);
      const hAmber = new THREE.PointLight(0xf5c46b, 32, 38, 1.4);
      hAmber.position.set(0, HIDDEN_Y + 8.5, 0);
      const hViolet = new THREE.PointLight(0xb094f2, 24, 34, 1.45);
      hViolet.position.set(0, HIDDEN_Y + 7.2, -13);
      const hFill = new THREE.PointLight(0x88b4e8, 20, 44, 1.2);
      hFill.position.set(0, HIDDEN_Y + 14.5, 2);

      this.hiddenLights = [hCyan1, hCyan2, hAmber, hViolet, hFill];
      this.hiddenLights.forEach((l) => this.scene.add(l));

      this.callbacks.onLoadProgress?.(68, 'Constructing eight interconnected realms');
      this.world = buildDualWorld(this.textures, this.isSoftwareGl);

      for (const ts of this.world.techStations) {
        this.techFrequencies[ts.def.id] = ts.activeHz;
        this.techPowerLevels[ts.def.id] = ts.powerLevel;
      }
      this.callbacks.onLoadProgress?.(86, 'Calibrating cinematic shaders & acoustics');

      this.scene.add(this.world.surfaceGroup);
      this.scene.add(this.world.passageGroup);
      this.scene.add(this.world.hiddenGroup);
      this.scene.add(this.world.beyondIceGroup);
      this.scene.add(this.world.atlantisGroup);
      this.scene.add(this.world.tartariaGroup);
      this.scene.add(this.world.lemuriaGroup);
      this.scene.add(this.world.shaolinGroup);
      this.scene.add(this.world.antiquityGroup);
      this.syncRealmVisibility();

      // Mount customizable 3D player avatar directly into the live world
      this.playerAvatar = buildPlayerAvatar(PRESET_CHARACTER_PROFILES[0].appearance);
      this.playerAvatar.group.position.set(0, SURFACE_Y, 10.6);
      this.scene.add(this.playerAvatar.group);

      this.pulseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.84, 1.0, 72).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: 0x74e8f0,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        })
      );
      this.pulseRing.visible = false;
      this.pulseRing.renderOrder = 5;
      this.scene.add(this.pulseRing);

      this.pulseDome = new THREE.Mesh(
        new THREE.SphereGeometry(1, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshBasicMaterial({
          color: 0xf7d688,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        })
      );
      this.pulseDome.visible = false;
      this.pulseDome.renderOrder = 5;
      this.scene.add(this.pulseDome);

      _raycaster.layers.set(1);

      for (let i = 0; i < 48; i++) {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.textures.glowSprite,
            color: 0xffffff,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        sp.visible = false;
        this.scene.add(sp);
        this.burstPool.push({ mesh: sp, vel: new THREE.Vector3(), life: 0, maxLife: 1 });
      }

      if (!this.isSoftwareGl) {
        try {
          const dpr = this.renderer.getPixelRatio();
          const rt = new THREE.WebGLRenderTarget(
            Math.max(1, Math.floor(width * dpr)),
            Math.max(1, Math.floor(height * dpr)),
            { type: THREE.HalfFloatType }
          );
          this.composer = new EffectComposer(this.renderer, rt);
          this.composer.addPass(new RenderPass(this.scene, this.camera));
          // Keep bloom disabled by default so the world stays crisp and completely free of haze
          this.bloomPass = new UnrealBloomPass(
            new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
            0.0,
            0.22,
            1.0
          );
          this.bloomPass.enabled = false;
          this.composer.addPass(this.bloomPass);
          const gradePass = new ShaderPass(CINEMATIC_GRADE_SHADER);
          this.composer.addPass(gradePass);
          this.composer.addPass(new OutputPass());
        } catch {
          this.composer = null;
        }
      }

      this.callbacks.onLoadProgress?.(100, 'Sanctuary ready');
      return true;
    } catch (err) {
      console.error('[SanctuaryEngine] Failed to initialize 3D scene:', err);
      return false;
    }
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private handleContextRestored = () => {
    this.lastTime = performance.now();
    this.tick();
  };

  private attachEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('gamepadconnected', this.onGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.onGamepadDisconnected);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  private onResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    try {
      if (this.composer) this.composer.setSize(width, height);
      if (this.bloomPass) {
        this.bloomPass.resolution.set(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2)));
      }
    } catch {
      // Ignore resize errors if context was reset
    }
  };

  private onWindowBlur = () => {
    this.keys.clear();
    this.isDragging = false;
  };

  private onGamepadConnected = () => {
    this.gamepadConnected = true;
    this.emitState(true);
  };

  private onGamepadDisconnected = () => {
    this.gamepadConnected = false;
    this.prevGamepadButtons = [];
    this.emitState(true);
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer?.domElement;
    this.emitState(true);
  };

  private onPointerLockError = () => {
    this.pointerLocked = false;
  };

  public releasePointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore in restricted iframe
    }
  }

  public setUiOverlayOpen(open: boolean): void {
    this.uiBlockingPointer = open;
    if (open) this.releasePointerLock();
  }

  private hasActiveCard(): boolean {
    return Boolean(
      this.activeNode ||
        this.activeChar ||
        this.activeLectern ||
        this.activeArtifact ||
        this.activeTech ||
        this.activeTimeGuest
    );
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (document.activeElement?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      if (e.code === 'Escape') {
        (document.activeElement as HTMLElement).blur();
      }
      return;
    }

    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      if (this.mode === 'playing') e.preventDefault();
    }

    if (this.mode === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startExperience();
      return;
    }

    if (this.mode !== 'playing') return;

    if (code === 'Escape') {
      if (this.hasActiveCard()) {
        this.closeOverlay();
      } else if (this.sittingAtFire) {
        this.standFromCampfire();
      }
      return;
    }

    if (code === 'Space') {
      this.emitAetherPulse();
      return;
    }

    if (code === 'KeyF') {
      this.jump();
      return;
    }

    if (code === 'KeyE') {
      if (this.hasActiveCard()) {
        this.closeOverlay();
      } else {
        this.interactNearby();
      }
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private tryLockPointer(): void {
    if (this.hasActiveCard() || this.uiBlockingPointer || this.mode !== 'playing') return;
    try {
      const dom = this.renderer?.domElement;
      if (dom && document.pointerLockElement !== dom && typeof dom.requestPointerLock === 'function') {
        const maybePromise = dom.requestPointerLock() as unknown as Promise<void> | undefined;
        if (maybePromise && typeof maybePromise.catch === 'function') {
          maybePromise.catch(() => {
            // Smooth drag-look fallback works seamlessly if iframe blocks pointer lock
          });
        }
      }
    } catch {
      // Seamless fallback
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    if (this.mode !== 'playing') return;
    if (this.pointerLocked) {
      // Click while pointer-locked fires center reticle raycast
      this.handleCanvasTap(window.innerWidth / 2, window.innerHeight / 2);
      return;
    }
    this.isDragging = true;
    this.dragMoved = 0;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.mode !== 'playing') return;

    if (this.pointerLocked) {
      const sens = 0.0022 * this.lookSensitivity;
      const ySign = this.invertY ? -1 : 1;
      this.targetYaw -= e.movementX * sens;
      this.targetPitch = Math.max(-0.68, Math.min(0.75, this.targetPitch - e.movementY * sens * ySign));
      // Immediate camera feedback for zero pointer-lock lag
      this.yaw = this.targetYaw;
      this.pitch = this.targetPitch;
      return;
    }

    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.dragMoved += Math.hypot(dx, dy);

    if (this.enteringFromTitle) this.enteringFromTitle = false;

    const sens = 0.0048 * this.lookSensitivity;
    const ySign = this.invertY ? -1 : 1;
    this.targetYaw -= dx * sens;
    this.targetPitch = Math.max(-0.68, Math.min(0.75, this.targetPitch - dy * sens * ySign));
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.isDragging) return;
    this.isDragging = false;
    if (this.mode === 'playing' && this.dragMoved < 9) {
      const hitAnything = this.handleCanvasTap(e.clientX, e.clientY);
      if (!hitAnything && e.pointerType === 'mouse' && !this.hasActiveCard() && !this.uiBlockingPointer) {
        this.tryLockPointer();
      }
    }
  };

  private handleCanvasTap(clientX: number, clientY: number): boolean {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_pointer, this.camera);

    const hits: THREE.Object3D[] = [];
    for (const c of this.world.characters) if (c.def.realm === this.realm) hits.push(c.hitMesh);
    for (const l of this.world.lecterns) if (l.def.realm === this.realm) hits.push(l.hitMesh);
    for (const a of this.world.artifacts) if (a.def.realm === this.realm) hits.push(a.hitMesh);
    for (const t of this.world.techStations) if (t.def.realm === this.realm) hits.push(t.hitMesh);
    for (const n of this.world.nodes) if (n.def.realm === this.realm) hits.push(n.hitMesh);
    if (this.realm === 'surface') {
      hits.push(this.world.timeMachineHitMesh);
      if (this.summonedGuest && this.world.timeGuest.group.visible) {
        hits.push(this.world.timeGuest.hitMesh);
      }
    }

    const intersects = _raycaster.intersectObjects(hits, false);
    if (intersects.length > 0) {
      const data = intersects[0].object.userData;
      if (data.charId) {
        const ch = this.world.characters.find((c) => c.def.id === data.charId);
        if (ch) this.activateCharacter(ch);
      } else if (data.timeGuest && this.summonedGuest) {
        this.activateTimeGuest(this.summonedGuest);
      } else if (data.timeMachine) {
        this.releasePointerLock();
        this.callbacks.onTimeMachineOpen?.();
      } else if (data.lecternId) {
        const lv = this.world.lecterns.find((l) => l.def.id === data.lecternId);
        if (lv) this.activateLectern(lv);
      } else if (data.artifactId) {
        const av = this.world.artifacts.find((a) => a.def.id === data.artifactId);
        if (av) this.activateArtifact(av);
      } else if (data.techId) {
        const tv = this.world.techStations.find((t) => t.def.id === data.techId);
        if (tv) this.activateTech(tv);
      } else if (data.nodeId) {
        const found = this.world.nodes.find((n) => n.def.id === data.nodeId);
        if (found) this.activateNode(found);
      }
      return true;
    }
    return false;
  }

  // --- Public UI Controls ---
  public startExperience(): void {
    if (this.mode === 'playing') return;
    this.audio.init();
    this.audio.playDiscoveryChime(432, [1, 1.5, 2]);
    this.mode = 'playing';
    this.enteringFromTitle = true;
    this.enterProgress = 0;
    this.playerPos.set(0, SURFACE_Y + 1.72, 11.4);
    this.verticalVel = 0;
    this.jumpOffset = 0;
    this.isGrounded = true;
    this.yaw = 0;
    this.targetYaw = 0;
    this.pitch = 0.05;
    this.targetPitch = 0.05;
    this.emitState(true);
  }

  public startNewAdventure(): void {
    this.discoveredIds.clear();
    this.metIds.clear();
    this.artifactIds.clear();
    this.discoveredTechIds.clear();
    this.masteredTechIds.clear();
    for (const n of this.world.nodes) n.discovered = false;
    for (const c of this.world.characters) c.met = false;
    for (const a of this.world.artifacts) a.discovered = false;
    for (const t of this.world.techStations) {
      t.mastered = false;
      t.activeHz = t.def.defaultHz;
      t.powerLevel = 0.4;
      t.holoUniforms.uFreq.value = t.def.defaultHz;
      t.holoUniforms.uPower.value = 0.4;
      t.holoUniforms.uMastered.value = 0;
      this.techFrequencies[t.def.id] = t.def.defaultHz;
      this.techPowerLevels[t.def.id] = 0.4;
    }
    this.realm = 'surface';
    this.realmBlend = 0;
    this.targetBlend = 0;
    this.summonedGuest = null;
    if (this.world.timeGuest?.group) this.world.timeGuest.group.visible = false;
    this.syncRealmVisibility();
    this.audio.setRealm('surface');
    this.mode = 'title';
    this.startExperience();
  }

  public continueFromSave(data: GameSaveData): void {
    this.audio.init();
    this.audio.playDiscoveryChime(data.musicFrequency || 432, [1, 1.5, 2]);
    if (data.activeProfileId) {
      this.activeProfileId = data.activeProfileId;
    }
    this.discoveredIds = new Set(data.discoveredIds || []);
    this.metIds = new Set(data.metIds || []);
    this.artifactIds = new Set(data.artifactIds || []);
    this.discoveredTechIds = new Set(data.discoveredTechIds || []);
    this.masteredTechIds = new Set(data.masteredTechIds || []);
    this.techFrequencies = { ...(data.techFrequencies || {}) };
    this.techPowerLevels = { ...(data.techPowerLevels || {}) };

    for (const n of this.world.nodes) n.discovered = this.discoveredIds.has(n.def.id);
    for (const c of this.world.characters) c.met = this.metIds.has(c.def.id);
    for (const a of this.world.artifacts) a.discovered = this.artifactIds.has(a.def.id);
    for (const t of this.world.techStations) {
      const hz = this.techFrequencies[t.def.id];
      const pw = this.techPowerLevels[t.def.id];
      if (typeof hz === 'number') {
        t.activeHz = hz;
        t.holoUniforms.uFreq.value = hz;
      }
      if (typeof pw === 'number') {
        t.powerLevel = pw;
        t.holoUniforms.uPower.value = pw;
      }
      t.mastered = this.masteredTechIds.has(t.def.id);
      t.holoUniforms.uMastered.value = t.mastered ? 1.0 : 0.0;
    }

    const validRealm: RealmLayer = REALM_META[data.realm] ? data.realm : 'surface';
    this.realm = validRealm;
    this.realmBlend = validRealm === 'hidden' ? 1 : 0;
    this.targetBlend = this.realmBlend;
    this.syncRealmVisibility();
    this.audio.setRealm(validRealm);
    this.audio.setMusicFrequency(data.musicFrequency || 432);
    this.audio.setVolumes(data.musicVolume ?? 0.72, data.sfxVolume ?? 0.8);
    this.audio.setMuted(Boolean(data.muted));

    const meta = REALM_META[validRealm];
    this.playerPos.set(
      Number.isFinite(data.playerPos?.[0]) ? data.playerPos[0] : meta.spawnPos[0],
      meta.floorY + 1.72,
      Number.isFinite(data.playerPos?.[2]) ? data.playerPos[2] : meta.spawnPos[2]
    );
    this.verticalVel = 0;
    this.jumpOffset = 0;
    this.isGrounded = true;
    this.yaw = Number.isFinite(data.yaw) ? data.yaw : meta.spawnYaw;
    this.targetYaw = this.yaw;
    this.pitch = Number.isFinite(data.pitch) ? Math.max(-0.68, Math.min(0.75, data.pitch)) : 0.04;
    this.targetPitch = this.pitch;
    this.mode = 'playing';
    this.enteringFromTitle = false;
    this.emitState(true);
  }

  public setPlayerAppearance(appearance: CharacterAppearance, profileId?: string): void {
    if (profileId) this.activeProfileId = profileId;
    if (!this.scene || this.disposed) return;
    const prevPos = this.playerAvatar ? this.playerAvatar.group.position.clone() : new THREE.Vector3(0, SURFACE_Y, 10.6);
    const prevRot = this.playerAvatar ? this.playerAvatar.group.rotation.y : 0;
    const prevVis = this.playerAvatar ? this.playerAvatar.group.visible : true;
    if (this.playerAvatar) {
      this.scene.remove(this.playerAvatar.group);
      this.playerAvatar.dispose();
    }
    const nextAvatar = buildPlayerAvatar(appearance);
    nextAvatar.group.position.copy(prevPos);
    nextAvatar.group.rotation.y = prevRot;
    nextAvatar.group.visible = prevVis;
    this.scene.add(nextAvatar.group);
    this.playerAvatar = nextAvatar;
  }

  public getSaveSnapshot(): GameSaveData {
    const vols = this.audio.getVolumes();
    return {
      version: 1,
      savedAt: Date.now(),
      realm: this.realm,
      playerPos: [this.playerPos.x, this.playerPos.y, this.playerPos.z],
      yaw: this.yaw,
      pitch: this.pitch,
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
    this.graphicsQuality = quality;
    if (!this.renderer || this.disposed) return;
    const rawDpr = window.devicePixelRatio || 1;
    if (this.isSoftwareGl || quality === 'low') {
      this.renderer.setPixelRatio(Math.min(rawDpr, 1.0));
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      this.useComposer = false;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(rawDpr, 1.25));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.useComposer = Boolean(this.composer);
    } else if (quality === 'high') {
      this.renderer.setPixelRatio(Math.min(rawDpr, 1.75));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.useComposer = Boolean(this.composer);
    } else {
      // cinematic
      this.renderer.setPixelRatio(Math.min(rawDpr, 2.0));
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      this.useComposer = Boolean(this.composer);
    }
    this.renderer.shadowMap.needsUpdate = true;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    try {
      if (this.composer && this.useComposer) {
        this.composer.setSize(width, height);
      }
    } catch {
      this.useComposer = false;
    }
    const meta = REALM_META[this.realm];
    if (this.cloudGroup) {
      this.cloudGroup.visible = meta.hasSkyDome && !meta.isDarkTheme && quality !== 'low';
    }
  }

  public setControlSettings(opts: { lookSensitivity?: number; invertY?: boolean }): void {
    if (typeof opts.lookSensitivity === 'number' && Number.isFinite(opts.lookSensitivity)) {
      this.lookSensitivity = Math.max(0.4, Math.min(2.2, opts.lookSensitivity));
    }
    if (typeof opts.invertY === 'boolean') {
      this.invertY = opts.invertY;
    }
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public jump(): void {
    if (this.mode !== 'playing' || this.sittingAtFire || this.transitioning) return;
    if (!this.isGrounded) return;
    this.isGrounded = false;
    this.verticalVel = 6.2;
    this.audio.init();
    this.audio.playFootstep(
      this.realm === 'beyondIce' ? 'ice' : this.realm === 'surface' ? 'grass' : 'stone',
      true
    );
  }

  public setJoystickInput(x: number, y: number): void {
    this.joystick.x = x;
    this.joystick.y = y;
  }

  public emitAetherPulse(): void {
    if (this.mode !== 'playing') return;
    this.audio.playAetherPulse(this.realm === 'hidden');
    this.pulseActive = true;
    this.pulseRadius = 0.4;
    this.pulseBoost = 1.0;
    const floorY = REALM_META[this.realm].floorY;
    this.pulseOrigin.set(this.playerPos.x, floorY + 0.14, this.playerPos.z);

    this.pulseRing.visible = true;
    this.pulseRing.position.copy(this.pulseOrigin);
    this.pulseRing.scale.setScalar(0.5);
    (this.pulseRing.material as THREE.MeshBasicMaterial).color.setHex(this.realm === 'hidden' ? 0x6ce8f2 : 0xf7ce74);

    this.pulseDome.visible = true;
    this.pulseDome.position.set(this.playerPos.x, floorY + 0.06, this.playerPos.z);
    this.pulseDome.scale.setScalar(0.5);
    (this.pulseDome.material as THREE.MeshBasicMaterial).color.setHex(this.realm === 'hidden' ? 0x8ef2ff : 0xffe4a0);

    this.spawnBurst(this.playerPos.x, floorY + 0.9, this.playerPos.z, REALM_META[this.realm].accentHex, 16);
  }

  public interactNearby(): void {
    if (this.nearbyChar) {
      this.activateCharacter(this.nearbyChar);
    } else if (this.nearTimeGuest && this.summonedGuest) {
      this.activateTimeGuest(this.summonedGuest);
    } else if (this.nearTimeMachine) {
      this.releasePointerLock();
      this.callbacks.onTimeMachineOpen?.();
    } else if (this.nearbyTech) {
      this.activateTech(this.nearbyTech);
    } else if (this.nearbyArtifact) {
      this.activateArtifact(this.nearbyArtifact);
    } else if (this.nearbyLectern) {
      this.activateLectern(this.nearbyLectern);
    } else if (this.nearbyNode) {
      this.activateNode(this.nearbyNode);
    } else if (this.nearCampfire && !this.sittingAtFire) {
      this.sitAtCampfire();
    } else if (this.nearArchway) {
      this.toggleRealm();
    }
  }

  public sitAtCampfire(): void {
    if (this.realm !== 'surface' || this.sittingAtFire) return;
    this.audio.init();
    this.audio.playSoftResponse(432);
    this.sittingAtFire = true;
    this.playerVel.set(0, 0, 0);
    const dx = CAMPFIRE_POS[0] - CAMPFIRE_SEAT_POS[0];
    const dz = CAMPFIRE_POS[2] - CAMPFIRE_SEAT_POS[2];
    this.targetYaw = Math.atan2(-dx, -dz);
    this.targetPitch = -0.04;
    this.releasePointerLock();
    this.emitState(true);
  }

  public standFromCampfire(): void {
    if (!this.sittingAtFire) return;
    this.sittingAtFire = false;
    this.playerPos.set(CAMPFIRE_SEAT_POS[0] + 0.55, SURFACE_Y + 1.72, CAMPFIRE_SEAT_POS[2] + 0.45);
    this.targetPitch = 0.04;
    this.emitState(true);
  }

  public interactCharacterById(charId: string): void {
    const ch = this.world.characters.find((c) => c.def.id === charId);
    if (ch) {
      this.activateCharacter(ch);
    }
  }

  public tuneTechStation(stationId: string, hz: number): void {
    const station = this.world.techStations.find((s) => s.def.id === stationId);
    if (!station) return;
    const clampedHz = Math.round(Math.max(396, Math.min(852, hz)));
    station.activeHz = clampedHz;
    station.holoUniforms.uFreq.value = clampedHz;
    station.pulseReact = 0.72;
    this.discoveredTechIds.add(stationId);
    const distFromMastery = Math.abs(clampedHz - station.def.masteryHz);
    const resonanceScore = Math.max(0.28, 1 - distFromMastery / 220);
    station.powerLevel = Math.max(station.mastered ? 1.0 : 0.28, resonanceScore);
    station.holoUniforms.uPower.value = station.powerLevel;
    this.techFrequencies = { ...this.techFrequencies, [stationId]: clampedHz };
    this.techPowerLevels = { ...this.techPowerLevels, [stationId]: station.powerLevel };
    this.audio.playTechDialClick(clampedHz);
    this.spawnBurst(station.def.position[0], station.def.position[1] + 1.5, station.def.position[2], station.def.accentHex, 14);
    this.emitState(true);
  }

  public setTechFrequencyLive(stationId: string, hz: number): void {
    const station = this.world.techStations.find((s) => s.def.id === stationId);
    if (!station) return;
    const clampedHz = Math.round(Math.max(396, Math.min(852, hz)));
    station.activeHz = clampedHz;
    station.holoUniforms.uFreq.value = clampedHz;
    const distFromMastery = Math.abs(clampedHz - station.def.masteryHz);
    const resonanceScore = Math.max(0.25, 1 - distFromMastery / 220);
    station.powerLevel = station.mastered ? Math.max(0.95, resonanceScore) : resonanceScore;
    station.holoUniforms.uPower.value = station.powerLevel;
    this.techFrequencies = { ...this.techFrequencies, [stationId]: clampedHz };
    this.techPowerLevels = { ...this.techPowerLevels, [stationId]: station.powerLevel };
    this.audio.setTechHum(clampedHz, 0.03 + resonanceScore * 0.045);
    this.emitState(false);
  }

  public activateTechStation(stationId: string): { masteredNow: boolean; distanceHz: number } {
    const station = this.world.techStations.find((s) => s.def.id === stationId);
    if (!station) return { masteredNow: false, distanceHz: 999 };
    this.discoveredTechIds.add(stationId);
    const distanceHz = Math.abs(station.activeHz - station.def.masteryHz);
    const locked = distanceHz <= 14;
    station.pulseReact = 1.0;

    if (locked) {
      const newlyMastered = !station.mastered;
      station.mastered = true;
      station.activeHz = station.def.masteryHz;
      station.powerLevel = 1.0;
      station.holoUniforms.uFreq.value = station.def.masteryHz;
      station.holoUniforms.uPower.value = 1.15;
      station.holoUniforms.uMastered.value = 1.0;
      this.masteredTechIds.add(stationId);
      this.techFrequencies = { ...this.techFrequencies, [stationId]: station.def.masteryHz };
      this.techPowerLevels = { ...this.techPowerLevels, [stationId]: 1.0 };
      this.audio.playTechMastery(station.def.masteryHz);
      this.emitAetherPulse();
      this.spawnBurst(station.def.position[0], station.def.position[1] + 2.0, station.def.position[2], '#ffe4a0', 32);
      this.emitState(true);
      return { masteredNow: newlyMastered, distanceHz: 0 };
    }

    station.powerLevel = Math.max(0.35, 1 - distanceHz / 220);
    station.holoUniforms.uPower.value = station.powerLevel;
    this.techPowerLevels = { ...this.techPowerLevels, [stationId]: station.powerLevel };
    this.audio.playTechActivate(station.activeHz, station.powerLevel);
    this.spawnBurst(station.def.position[0], station.def.position[1] + 1.5, station.def.position[2], station.def.accentHex, 18);
    this.emitState(true);
    return { masteredNow: false, distanceHz };
  }

  public learnTechWithMentor(techId: string): void {
    const station = this.world.techStations.find((s) => s.def.id === techId);
    if (!station) return;
    const mentor = this.world.characters.find((c) => c.def.id === station.def.mentorId);
    if (!mentor) return;
    this.activateCharacter(mentor);
    this.callbacks.onMentorTeach?.(mentor.def, station.def.mentorLessonQuestion);
  }

  public playResponseTone(hz: number): void {
    this.audio.playSoftResponse(hz);
  }

  public playBookOpen(): void {
    this.audio.playBookOpen();
  }

  public setMusicFrequency(hz: number): void {
    this.audio.init();
    this.audio.setMusicFrequency(hz);
    this.audio.playSoftResponse(hz);
    this.emitState(true);
  }

  public setAudioVolumes(musicVol: number, sfxVol: number): void {
    this.audio.setVolumes(musicVol, sfxVol);
    this.emitState(true);
  }

  public setCameraMode(mode: 'first-person' | 'cinematic' | 'overview'): void {
    this.cameraMode = mode;
    this.emitState(true);
  }

  public setVoiceDucking(ducking: boolean): void {
    this.audio.setVoiceDucking(ducking);
  }

  public summonTimeTravelGuest(guest: TimeTravelGuestDef): void {
    this.audio.init();
    this.audio.playTimeJump();
    this.clearActiveCards();
    this.summonedGuest = guest;
    this.activeTimeGuest = guest;
    this.sittingAtFire = false;
    this.veilFlash = 0.88;

    // Tint sky & courtyard lights gently to reflect the visited era's atmosphere
    this.eraTintColor.set(guest.accentHex).lerp(new THREE.Color(0xffffff), 0.52);

    // Reveal and style the summoned 3D Time Guest standing beside the Chronos Gate
    this.world.timeGuest.group.visible = true;
    this.world.timeGuest.robeMat.color.set(guest.robeColorHex);
    this.world.timeGuest.mantleMat.color.set(guest.accentHex);
    this.world.timeGuest.pulseReact = 1.0;

    // Teleport cleanly to Surface Sanctuary courtyard facing the Chronos Gate & guest
    if (this.realm !== 'surface') {
      this.realm = 'surface';
      this.realmBlend = 0;
      this.targetBlend = 0;
      this.syncRealmVisibility();
      this.audio.setRealm('surface');
    }
    this.playerPos.set(TIME_MACHINE_POS[0] - 4.0, SURFACE_Y + 1.72, TIME_MACHINE_POS[2] + 3.2);
    this.yaw = Math.atan2(-(TIME_MACHINE_POS[0] - 1.5 - this.playerPos.x), -(TIME_MACHINE_POS[2] - this.playerPos.z));
    this.targetYaw = this.yaw;
    this.pitch = 0.04;
    this.targetPitch = 0.04;

    this.spawnBurst(TIME_MACHINE_POS[0], SURFACE_Y + 2.0, TIME_MACHINE_POS[2], guest.accentHex, 28);
    this.spawnBurst(TIME_MACHINE_POS[0] - 2.1, SURFACE_Y + 1.5, TIME_MACHINE_POS[2] + 0.95, guest.accentHex, 18);
    this.emitState(true);
  }

  public reopenTimeGuest(): void {
    if (!this.summonedGuest) return;
    this.activateTimeGuest(this.summonedGuest);
  }

  public closeOverlay(): void {
    if (!this.hasActiveCard()) return;
    this.activeNode = null;
    this.activeChar = null;
    this.activeLectern = null;
    this.activeArtifact = null;
    this.activeTech = null;
    this.activeTimeGuest = null;
    this.emitState(true);
  }

  public toggleMute(): void {
    const next = !this.audio.getMuted();
    this.audio.init();
    this.audio.setMuted(next);
    this.emitState(true);
  }

  public toggleRealm(): void {
    if (this.transitioning || this.mode !== 'playing') return;
    const target: RealmLayer = this.realm === 'hidden' ? 'surface' : 'hidden';
    this.travelToRealm(target);
  }

  public travelToRealm(targetRealm: RealmLayer): void {
    if (this.transitioning || this.mode !== 'playing' || targetRealm === this.realm) return;
    this.beginRealmTransition(targetRealm);
  }

  public resetToTitle(): void {
    this.releasePointerLock();
    this.mode = 'title';
    this.realm = 'surface';
    this.realmBlend = 0;
    this.targetBlend = 0;
    this.transitioning = false;
    this.sittingAtFire = false;
    this.nearCampfire = false;
    this.closeOverlay();
    this.nearbyNode = null;
    this.nearbyChar = null;
    this.nearbyLectern = null;
    this.nearbyArtifact = null;
    this.nearbyTech = null;
    this.keys.clear();
    this.joystick = { x: 0, y: 0 };
    this.syncRealmVisibility();
    this.audio.setRealm('surface');
    this.audio.setTechHum(432, 0);
    this.emitState(true);
  }

  private syncRealmVisibility(): void {
    const t = this.transitionTargetRealm;
    this.world.surfaceGroup.visible = this.realm === 'surface' || (this.transitioning && t === 'surface');
    this.world.hiddenGroup.visible = this.realm === 'hidden' || (this.transitioning && t === 'hidden');
    this.world.passageGroup.visible = this.realm === 'surface' || this.realm === 'hidden';
    this.world.beyondIceGroup.visible = this.realm === 'beyondIce' || (this.transitioning && t === 'beyondIce');
    this.world.atlantisGroup.visible = this.realm === 'atlantis' || (this.transitioning && t === 'atlantis');
    this.world.tartariaGroup.visible = this.realm === 'tartaria' || (this.transitioning && t === 'tartaria');
    this.world.lemuriaGroup.visible = this.realm === 'lemuria' || (this.transitioning && t === 'lemuria');
    this.world.shaolinGroup.visible = this.realm === 'shaolin' || (this.transitioning && t === 'shaolin');
    this.world.antiquityGroup.visible = this.realm === 'antiquity' || (this.transitioning && t === 'antiquity');
  }

  private beginRealmTransition(targetRealm: RealmLayer): void {
    this.audio.init();
    this.audio.playVeilTransition(targetRealm === 'hidden');
    this.sittingAtFire = false;
    this.nearCampfire = false;
    this.transitioning = true;
    this.transitionProgress = 0;
    this.transitionTargetRealm = targetRealm;
    this.transitionFrom.copy(this.playerPos);
    this.activeNode = null;
    this.activeChar = null;
    this.activeLectern = null;
    this.activeArtifact = null;
    this.activeTech = null;
    this.nearbyNode = null;
    this.nearbyChar = null;
    this.nearbyLectern = null;
    this.nearbyArtifact = null;
    this.nearbyTech = null;
    this.nearArchway = false;

    const meta = REALM_META[targetRealm];
    this.transitionTo.set(meta.spawnPos[0], meta.spawnPos[1], meta.spawnPos[2]);
    this.targetYaw = meta.spawnYaw;
    this.targetPitch = 0.04;
    this.targetBlend = targetRealm === 'hidden' ? 1 : 0;
    this.syncRealmVisibility();
    this.emitState(true);
  }

  private clearActiveCards(): void {
    this.activeNode = null;
    this.activeChar = null;
    this.activeLectern = null;
    this.activeArtifact = null;
    this.activeTech = null;
    this.activeTimeGuest = null;
    this.releasePointerLock();
  }

  private activateTimeGuest(guest: TimeTravelGuestDef): void {
    this.audio.playCharacterGreeting(528);
    this.world.timeGuest.pulseReact = 1.0;
    this.clearActiveCards();
    this.activeTimeGuest = guest;
    this.spawnBurst(TIME_MACHINE_POS[0] - 2.1, SURFACE_Y + 1.5, TIME_MACHINE_POS[2] + 0.95, guest.accentHex, 14);
    this.emitState(true);
  }

  private activateNode(nodeVis: NodeVisual): void {
    this.audio.playDiscoveryChime(nodeVis.def.frequencyHz, nodeVis.def.chordRatios);
    nodeVis.discovered = true;
    this.discoveredIds.add(nodeVis.def.id);
    this.clearActiveCards();
    this.activeNode = nodeVis.def;
    this.spawnBurst(nodeVis.def.position[0], nodeVis.def.position[1] + nodeVis.baseY, nodeVis.def.position[2], nodeVis.def.accentHex, 24);
    this.checkFinale();
    this.emitState(true);
  }

  private activateCharacter(charVis: CharacterVisual): void {
    this.audio.playCharacterGreeting(charVis.def.greetingHz);
    charVis.met = true;
    charVis.pulseReact = 1.0;
    this.metIds.add(charVis.def.id);
    this.clearActiveCards();
    this.activeChar = charVis.def;
    this.spawnBurst(charVis.def.position[0], charVis.def.position[1] + 1.5, charVis.def.position[2], charVis.def.accentHex, 14);
    this.checkFinale();
    this.emitState(true);
  }

  private activateLectern(lv: LibraryLecternVisual): void {
    this.audio.playBookOpen();
    lv.opened = true;
    lv.pulseReact = 1.0;
    this.clearActiveCards();
    this.activeLectern = lv.def;
    this.spawnBurst(lv.def.position[0], lv.def.position[1] + lv.baseY, lv.def.position[2], lv.def.accentHex, 18);
    this.emitState(true);
  }

  private activateArtifact(av: ArtifactVisual): void {
    this.audio.playDiscoveryChime(av.def.frequencyHz, [1, 1.25, 1.5, 2]);
    av.discovered = true;
    av.pulseReact = 1.0;
    this.artifactIds.add(av.def.id);
    this.clearActiveCards();
    this.activeArtifact = av.def;
    this.spawnBurst(av.def.position[0], av.def.position[1] + av.baseY, av.def.position[2], av.def.accentHex, 22);
    this.emitState(true);
  }

  private activateTech(tv: TechStationVisual): void {
    this.discoveredTechIds.add(tv.def.id);
    this.audio.playTechDialClick(tv.activeHz);
    this.audio.setTechHum(tv.activeHz, 0.032 + tv.powerLevel * 0.04);
    tv.pulseReact = 1.0;
    this.clearActiveCards();
    this.activeTech = tv.def;
    this.spawnBurst(tv.def.position[0], tv.def.position[1] + 1.6, tv.def.position[2], tv.def.accentHex, 20);
    this.emitState(true);
  }

  private checkFinale(): void {
    if (this.finaleActive) return;
    if (this.discoveredIds.size >= DISCOVERY_NODES.length && this.metIds.size >= 3) {
      this.finaleActive = true;
      this.audio.playFinaleHarmony();
      this.emitAetherPulse();
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: string, count = 20): void {
    const col = _burstColor.set(colorHex);
    let spawned = 0;
    for (let i = 0; i < this.burstPool.length && spawned < count; i++) {
      const p = this.burstPool[i];
      if (p.life > 0) continue;
      p.mesh.visible = true;
      p.mesh.position.set(x, y, z);
      const m = p.mesh.material as THREE.SpriteMaterial;
      m.color.copy(col);
      m.opacity = 0.92;
      const s = 0.26 + Math.random() * 0.34;
      p.mesh.scale.set(s, s, 1);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.72;
      const speed = 1.6 + Math.random() * 2.8;
      p.vel.set(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed * 0.72 + 0.65,
        Math.sin(phi) * Math.sin(theta) * speed
      );
      p.maxLife = 1.3 + Math.random() * 0.85;
      p.life = p.maxLife;
      spawned++;
    }
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    this.updateWorldAnimations(dt);
    this.updateAetherPulse(dt);

    if (this.mode === 'title') {
      this.updateTitleCamera();
    } else {
      this.updatePlaying(dt);
    }

    this.updateAtmosphere(dt);
    this.updateBurstParticles(dt);

    const gl = this.renderer.getContext();
    if (!gl || (typeof gl.isContextLost === 'function' && gl.isContextLost())) {
      return;
    }

    if (this.useComposer && this.composer) {
      try {
        this.composer.render();
      } catch {
        this.composer = null;
        this.useComposer = false;
        this.renderer.render(this.scene, this.camera);
      }
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || (typeof gl.isContextLost === 'function' && gl.isContextLost())) {
      return;
    }
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTitleCamera(): void {
    const t = this.elapsed * 0.14;
    const cx = Math.sin(t) * 2.2;
    const cz = 13.8 + Math.cos(t * 0.65) * 0.45;
    const cy = 1.65 + Math.sin(t * 0.5) * 0.1;
    this.camera.position.set(cx, cy, cz);
    _lookTarget.set(0, 1.32, 9.2);
    this.camera.lookAt(_lookTarget);

    if (this.playerAvatar) {
      this.playerAvatar.group.visible = true;
      this.playerAvatar.group.position.set(0, SURFACE_Y, 10.6);
      this.playerAvatar.group.rotation.y = Math.sin(t * 0.5) * 0.25;
      updatePlayerAvatar(this.playerAvatar, 0.016, this.elapsed, {
        speed: 0,
        isSprinting: false,
        isGrounded: true,
        forcePreview: 'idle',
      });
    }
  }

  private updatePlaying(dt: number): void {
    if (this.transitionCooldown > 0) this.transitionCooldown -= dt;

    if (this.enteringFromTitle) {
      const hasInput =
        this.keys.has('KeyW') ||
        this.keys.has('KeyS') ||
        this.keys.has('KeyA') ||
        this.keys.has('KeyD') ||
        this.keys.has('ArrowUp') ||
        this.keys.has('ArrowDown') ||
        this.keys.has('ArrowLeft') ||
        this.keys.has('ArrowRight') ||
        Math.abs(this.joystick.x) > 0.05 ||
        Math.abs(this.joystick.y) > 0.05;

      if (hasInput || this.isDragging || this.pointerLocked) {
        this.enteringFromTitle = false;
      } else {
        this.enterProgress = Math.min(1, this.enterProgress + dt * 2.4);
        const ease = 1 - Math.pow(1 - this.enterProgress, 3);
        this.camera.position.lerp(this.playerPos, ease * 0.28 + 0.14);
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.y = THREE.MathUtils.damp(this.camera.rotation.y, this.yaw, 14, dt);
        this.camera.rotation.x = THREE.MathUtils.damp(this.camera.rotation.x, this.pitch, 14, dt);
        if (this.enterProgress >= 1) this.enteringFromTitle = false;
      }
    }

    if (this.transitioning) {
      this.transitionProgress = Math.min(1, this.transitionProgress + dt * 1.12);
      const ease =
        this.transitionProgress < 0.5
          ? 4 * Math.pow(this.transitionProgress, 3)
          : 1 - Math.pow(-2 * this.transitionProgress + 2, 3) / 2;

      const midPeak = Math.sin(this.transitionProgress * Math.PI);
      this.veilFlash = Math.pow(midPeak, 1.8) * 0.9;

      if (this.transitionProgress >= 0.5 && this.realm !== this.transitionTargetRealm) {
        this.realm = this.transitionTargetRealm;
        this.playerPos.copy(this.transitionTo);
        this.yaw = this.targetYaw;
        this.pitch = this.targetPitch;
        this.syncRealmVisibility();
      } else if (
        this.transitionProgress < 0.5 &&
        (this.realm === 'surface' || this.realm === 'hidden') &&
        (this.transitionTargetRealm === 'surface' || this.transitionTargetRealm === 'hidden')
      ) {
        this.playerPos.lerpVectors(this.transitionFrom, this.transitionTo, ease);
      }

      this.realmBlend = this.transitionTargetRealm === 'hidden' ? ease : this.realm === 'hidden' ? 1 - ease : 0;
      this.audio.setRealmBlend(this.realmBlend);

      this.camera.position.copy(this.playerPos);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(this.pitch, this.yaw, 0);

      if (this.transitionProgress >= 1) {
        this.transitioning = false;
        this.realm = this.transitionTargetRealm;
        this.playerPos.copy(this.transitionTo);
        this.veilFlash = 0;
        this.transitionCooldown = 1.4;
        this.syncRealmVisibility();
        this.audio.setRealm(this.realm);
        this.emitState(true);
      } else {
        this.emitState(false);
      }
      return;
    }

    this.veilFlash = THREE.MathUtils.damp(this.veilFlash, 0, 7, dt);
    if (!this.pointerLocked) {
      this.yaw = THREE.MathUtils.damp(this.yaw, this.targetYaw, 34, dt);
      this.pitch = THREE.MathUtils.damp(this.pitch, this.targetPitch, 34, dt);
    }

    // Poll Web Gamepad API for ultra-responsive console controller support
    let gpForward = 0;
    let gpRight = 0;
    let gpSprint = false;
    try {
      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads.find((p) => p && p.connected);
      if (pad) {
        if (!this.gamepadConnected) {
          this.gamepadConnected = true;
          this.emitState(true);
        }
        const dead = (v: number) => (Math.abs(v) < 0.14 ? 0 : Math.sign(v) * Math.pow((Math.abs(v) - 0.14) / 0.86, 1.35));
        gpRight = dead(pad.axes[0] || 0);
        gpForward = -dead(pad.axes[1] || 0);
        const lookX = dead(pad.axes[2] || 0);
        const lookY = dead(pad.axes[3] || 0);
        if (Math.abs(lookX) > 0 || Math.abs(lookY) > 0) {
          if (this.enteringFromTitle) this.enteringFromTitle = false;
          const ySign = this.invertY ? -1 : 1;
          this.targetYaw -= lookX * 2.4 * this.lookSensitivity * dt;
          this.targetPitch = Math.max(
            -0.68,
            Math.min(0.75, this.targetPitch - lookY * 1.9 * this.lookSensitivity * ySign * dt)
          );
        }
        gpSprint = Boolean(pad.buttons[7]?.pressed || pad.buttons[10]?.pressed); // RT / R2 or L3

        const pressed = (idx: number) => {
          const down = Boolean(pad.buttons[idx]?.pressed);
          const was = Boolean(this.prevGamepadButtons[idx]);
          this.prevGamepadButtons[idx] = down;
          return down && !was;
        };
        if (pressed(0)) {
          if (!this.hasActiveCard()) this.interactNearby();
        }
        if (pressed(1)) {
          if (this.hasActiveCard()) this.closeOverlay();
          else if (this.sittingAtFire) this.standFromCampfire();
        }
        if (pressed(2)) {
          this.emitAetherPulse();
        }
        if (pressed(3)) {
          const next =
            this.cameraMode === 'first-person'
              ? 'cinematic'
              : this.cameraMode === 'cinematic'
                ? 'overview'
                : 'first-person';
          this.setCameraMode(next);
        }
      }
    } catch {
      // Gamepad API blocked in sandbox
    }

    let inputForward = -this.joystick.y + gpForward;
    let inputRight = this.joystick.x + gpRight;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputRight -= 1;

    if (this.sittingAtFire) {
      // Pressing WASD while seated stands cleanly back up
      if (Math.abs(inputForward) > 0.2 || Math.abs(inputRight) > 0.2) {
        this.standFromCampfire();
      } else {
        this.playerPos.x = THREE.MathUtils.damp(this.playerPos.x, CAMPFIRE_SEAT_POS[0], 9, dt);
        this.playerPos.y = THREE.MathUtils.damp(
          this.playerPos.y,
          CAMPFIRE_SEAT_POS[1] + Math.sin(this.elapsed * 1.4) * 0.012,
          9,
          dt
        );
        this.playerPos.z = THREE.MathUtils.damp(this.playerPos.z, CAMPFIRE_SEAT_POS[2], 9, dt);
        this.camera.position.copy(this.playerPos);
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.set(this.pitch, this.yaw, 0);
        return;
      }
    }

    _fwd.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    _right.crossVectors(_fwd, _up).normalize();
    _move.set(0, 0, 0).addScaledVector(_fwd, inputForward).addScaledVector(_right, inputRight);
    if (_move.lengthSq() > 1) _move.normalize();

    const isSprinting =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || gpSprint || this.touchSprint) &&
      _move.lengthSq() > 0.05;
    const moveSpeed = isSprinting ? 10.2 : 6.1;
    const dampRate = _move.lengthSq() > 0.02 ? 18.0 : 14.0;

    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, _move.x * moveSpeed, dampRate, dt);
    this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, _move.z * moveSpeed, dampRate, dt);

    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.z += this.playerVel.z * dt;

    // Smooth NPC collision push-out so player glides cleanly around characters
    for (const c of this.world.characters) {
      if (c.def.realm !== this.realm) continue;
      const dx = this.playerPos.x - c.def.position[0];
      const dz = this.playerPos.z - c.def.position[2];
      const d = Math.hypot(dx, dz);
      const minDist = 0.78;
      if (d > 0.001 && d < minDist) {
        const push = (minDist - d) / d;
        this.playerPos.x += dx * push;
        this.playerPos.z += dz * push;
      }
    }

    // Responsive smooth FOV boost while sprinting
    const targetFov = isSprinting ? 62.5 : 58;
    if (Math.abs(this.currentFov - targetFov) > 0.05) {
      this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 7, dt);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    const speedMag = Math.hypot(this.playerVel.x, this.playerVel.z);
    const meta = REALM_META[this.realm];
    const groundY = meta.floorY;

    // Real vertical velocity, gravity & landing cushion
    if (!this.isGrounded || this.jumpOffset > 0 || this.verticalVel > 0) {
      this.verticalVel -= 18.5 * dt;
      this.jumpOffset += this.verticalVel * dt;
      if (this.jumpOffset <= 0) {
        this.jumpOffset = 0;
        if (this.verticalVel < -2.5) {
          this.audio.playFootstep(
            this.realm === 'beyondIce' ? 'ice' : this.realm === 'surface' ? 'stone' : 'grass',
            false
          );
        }
        this.verticalVel = 0;
        this.isGrounded = true;
      }
    }

    const bob =
      this.isGrounded
        ? Math.sin(this.elapsed * (isSprinting ? 10.5 : 7.8)) * Math.min(1, speedMag / 5.5) * 0.036
        : 0;
    this.playerPos.y = groundY + 1.72 + this.jumpOffset + bob;

    const pDist = Math.hypot(this.playerPos.x, this.playerPos.z);

    // Sync realistic footsteps to actual stride distance & surface material
    if (this.isGrounded && speedMag > 0.45 && !this.sittingAtFire) {
      this.strideAccum += speedMag * dt;
      const strideLen = isSprinting ? 1.52 : 1.75;
      if (this.strideAccum >= strideLen) {
        this.strideAccum -= strideLen;
        let surface: FootstepSurface = 'stone';
        if (this.realm === 'beyondIce') {
          surface = pDist < 17.5 ? 'wood' : 'ice';
        } else if (this.realm === 'surface') {
          surface = pDist < 19.6 ? 'stone' : 'grass';
        } else if (this.realm === 'lemuria') {
          surface = pDist < 11.2 ? 'stone' : 'grass';
        }
        this.audio.playFootstep(surface, isSprinting);
      }
    } else {
      this.strideAccum = 0.6;
    }

    if (this.realm === 'surface') {
      const dist = pDist;
      if (dist > meta.maxRadius) {
        const s = meta.maxRadius / dist;
        this.playerPos.x *= s;
        this.playerPos.z *= s;
      }
      const onCauseway = Math.abs(this.playerPos.x) < 1.35 && this.playerPos.z > -6.4 && this.playerPos.z < 6.4;
      if (!onCauseway && dist < 6.25 && dist > 0.001) {
        const push = 6.25 / dist;
        this.playerPos.x *= push;
        this.playerPos.z *= push;
      }

      const fireDist = Math.hypot(this.playerPos.x - CAMPFIRE_POS[0], this.playerPos.z - CAMPFIRE_POS[2]);
      const nextNearFire = fireDist < 4.2;
      if (nextNearFire !== this.nearCampfire) {
        this.nearCampfire = nextNearFire;
        this.emitState(true);
      }

      const timeDist = Math.hypot(this.playerPos.x - TIME_MACHINE_POS[0], this.playerPos.z - TIME_MACHINE_POS[2]);
      const nextNearTime = timeDist < 4.1;
      const guestDist = Math.hypot(
        this.playerPos.x - (TIME_MACHINE_POS[0] - 2.1),
        this.playerPos.z - (TIME_MACHINE_POS[2] + 0.95)
      );
      const nextNearGuest = Boolean(this.summonedGuest) && guestDist < 4.2;
      if (nextNearTime !== this.nearTimeMachine || nextNearGuest !== this.nearTimeGuest) {
        this.nearTimeMachine = nextNearTime;
        this.nearTimeGuest = nextNearGuest;
        this.emitState(true);
      }

      this.audio.setEnvironmentMix({
        outdoor: 1.0,
        fireNear: Math.max(0, Math.min(1, 1 - fireDist / 12)),
        waterNear: Math.max(0, Math.min(1, 1 - Math.abs(dist - 6.5) / 8)),
      });

      const nearArch = Math.abs(this.playerPos.x) < 2.25 && this.playerPos.z < ARCHWAY_Z + 3.2;
      if (nearArch !== this.nearArchway) {
        this.nearArchway = nearArch;
        this.emitState(true);
      }
      if (this.transitionCooldown <= 0 && Math.abs(this.playerPos.x) < 2.05 && this.playerPos.z < ARCHWAY_Z + 0.65) {
        this.beginRealmTransition('hidden');
        return;
      }
    } else if (this.realm === 'hidden') {
      if (this.nearCampfire || this.nearTimeMachine || this.nearTimeGuest) {
        this.nearCampfire = false;
        this.nearTimeMachine = false;
        this.nearTimeGuest = false;
        this.emitState(true);
      }
      this.audio.setEnvironmentMix({ outdoor: 0, fireNear: 0, waterNear: 0.55 });
      const dist = pDist;
      if (dist > meta.maxRadius) {
        const s = meta.maxRadius / dist;
        this.playerPos.x *= s;
        this.playerPos.z *= s;
      }
      const nearRet = Math.abs(this.playerPos.x) < 2.0 && this.playerPos.z < -11.4;
      if (nearRet !== this.nearArchway) {
        this.nearArchway = nearRet;
        this.emitState(true);
      }
      if (this.transitionCooldown <= 0 && Math.abs(this.playerPos.x) < 1.7 && this.playerPos.z < -13.15) {
        this.beginRealmTransition('surface');
        return;
      }
    } else {
      if (this.nearCampfire || this.nearTimeMachine || this.nearTimeGuest) {
        this.nearCampfire = false;
        this.nearTimeMachine = false;
        this.nearTimeGuest = false;
        this.emitState(true);
      }
      this.audio.setEnvironmentMix({
        outdoor: this.realm === 'beyondIce' ? 0.35 : 0.85,
        fireNear: 0,
        waterNear: this.realm === 'atlantis' || this.realm === 'lemuria' ? 0.72 : 0.28,
      });
      const dist = pDist;
      if (dist > meta.maxRadius) {
        const s = meta.maxRadius / dist;
        this.playerPos.x *= s;
        this.playerPos.z *= s;
      }
      if (this.nearArchway) {
        this.nearArchway = false;
        this.emitState(true);
      }
    }

    // Sync customized 3D player avatar with live physics, locomotion, wind hair & camera mode
    const turnRate = Math.max(-2, Math.min(2, (this.yaw - this.prevYaw) / Math.max(dt, 0.001)));
    this.prevYaw = this.yaw;
    if (this.playerAvatar) {
      this.playerAvatar.group.visible = this.cameraMode !== 'first-person' && !this.sittingAtFire;
      this.playerAvatar.group.position.set(
        this.playerPos.x,
        groundY + this.jumpOffset,
        this.playerPos.z
      );
      this.playerAvatar.group.rotation.y = this.yaw + Math.PI;
      updatePlayerAvatar(this.playerAvatar, dt, this.elapsed, {
        speed: speedMag,
        isSprinting,
        isGrounded: this.isGrounded,
        verticalVel: this.verticalVel,
        turnRate,
      });
    }

    if (this.cameraMode === 'first-person' || this.sittingAtFire) {
      this.camera.position.copy(this.playerPos);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(this.pitch, this.yaw, 0);
    } else if (this.cameraMode === 'cinematic') {
      const camDist = 3.2;
      const camHeight = 0.85;
      const cx = this.playerPos.x + Math.sin(this.yaw) * camDist;
      const cz = this.playerPos.z + Math.cos(this.yaw) * camDist;
      const cy = this.playerPos.y + camHeight;
      this.camera.position.set(cx, cy, cz);
      this.camera.lookAt(this.playerPos.x, this.playerPos.y - 0.15, this.playerPos.z);
    } else {
      const cx = this.playerPos.x;
      const cy = this.playerPos.y + 8.2;
      const cz = this.playerPos.z + 9.0;
      this.camera.position.set(cx, cy, cz);
      this.camera.lookAt(this.playerPos.x, this.playerPos.y - 0.3, this.playerPos.z);
    }

    // Proximity Detection for Characters, Tech, Artifacts, Lecterns, and Records
    let closestChar: CharacterVisual | null = null;
    let bestCharD = 4.6;
    for (const c of this.world.characters) {
      if (c.def.realm !== this.realm) continue;
      const d = Math.hypot(this.playerPos.x - c.def.position[0], this.playerPos.z - c.def.position[2]);
      if (d < bestCharD) {
        bestCharD = d;
        closestChar = c;
      }
    }

    let closestTech: TechStationVisual | null = null;
    let bestTechD = 4.4;
    for (const t of this.world.techStations) {
      if (t.def.realm !== this.realm) continue;
      const d = Math.hypot(this.playerPos.x - t.def.position[0], this.playerPos.z - t.def.position[2]);
      if (d < bestTechD) {
        bestTechD = d;
        closestTech = t;
      }
    }

    let closestArtifact: ArtifactVisual | null = null;
    let bestArtD = 4.6;
    for (const a of this.world.artifacts) {
      if (a.def.realm !== this.realm) continue;
      const d = Math.hypot(this.playerPos.x - a.def.position[0], this.playerPos.z - a.def.position[2]);
      if (d < bestArtD) {
        bestArtD = d;
        closestArtifact = a;
      }
    }

    let closestLectern: LibraryLecternVisual | null = null;
    let bestLecternD = 4.4;
    for (const l of this.world.lecterns) {
      if (l.def.realm !== this.realm) continue;
      const d = Math.hypot(this.playerPos.x - l.def.position[0], this.playerPos.z - l.def.position[2]);
      if (d < bestLecternD) {
        bestLecternD = d;
        closestLectern = l;
      }
    }

    let closestNode: NodeVisual | null = null;
    let bestNodeD = 4.5;
    for (const n of this.world.nodes) {
      if (n.def.realm !== this.realm) continue;
      const d = Math.hypot(this.playerPos.x - n.def.position[0], this.playerPos.z - n.def.position[2]);
      if (d < bestNodeD) {
        bestNodeD = d;
        closestNode = n;
      }
    }

    if (
      closestChar !== this.nearbyChar ||
      closestTech !== this.nearbyTech ||
      closestArtifact !== this.nearbyArtifact ||
      closestNode !== this.nearbyNode ||
      closestLectern !== this.nearbyLectern
    ) {
      this.nearbyChar = closestChar;
      this.nearbyTech = closestTech;
      this.nearbyArtifact = closestArtifact;
      this.nearbyNode = closestNode;
      this.nearbyLectern = closestLectern;
      this.emitState(true);
    }
  }

  private updateAetherPulse(dt: number): void {
    this.pulseBoost = THREE.MathUtils.damp(this.pulseBoost, this.finaleActive ? 0.65 : 0, 2.2, dt);

    if (!this.pulseActive) return;
    this.pulseRadius += dt * 11.5;
    const maxR = 22;
    const t = this.pulseRadius / maxR;

    if (t >= 1) {
      this.pulseActive = false;
      this.pulseRing.visible = false;
      this.pulseDome.visible = false;
      return;
    }

    const fade = Math.sin(t * Math.PI) * (1 - t * 0.65);
    this.pulseRing.scale.setScalar(this.pulseRadius);
    (this.pulseRing.material as THREE.MeshBasicMaterial).opacity = fade * 0.85;

    this.pulseDome.scale.set(this.pulseRadius, this.pulseRadius * 0.36, this.pulseRadius);
    (this.pulseDome.material as THREE.MeshBasicMaterial).opacity = fade * 0.16;

    for (const n of this.world.nodes) {
      if (n.def.realm !== this.realm) continue;
      const d = Math.hypot(n.def.position[0] - this.pulseOrigin.x, n.def.position[2] - this.pulseOrigin.z);
      if (Math.abs(d - this.pulseRadius) < 1.8) n.pulseReact = 1.0;
    }
    for (const c of this.world.characters) {
      if (c.def.realm !== this.realm) continue;
      const d = Math.hypot(c.def.position[0] - this.pulseOrigin.x, c.def.position[2] - this.pulseOrigin.z);
      if (Math.abs(d - this.pulseRadius) < 1.8) c.pulseReact = 1.0;
    }
    for (const t of this.world.techStations) {
      if (t.def.realm !== this.realm) continue;
      const d = Math.hypot(t.def.position[0] - this.pulseOrigin.x, t.def.position[2] - this.pulseOrigin.z);
      if (Math.abs(d - this.pulseRadius) < 1.8) t.pulseReact = 1.0;
    }
  }

  private updateWorldAnimations(dt: number): void {
    const t = this.elapsed;

    if (this.finaleActive) {
      this.finaleIntensity = THREE.MathUtils.damp(this.finaleIntensity, 1, 1.2, dt);
    }

    for (const w of this.world.waterUniforms) w.uTime.value = t;
    for (const a of this.world.aetherUniforms) {
      a.uTime.value = t;
      a.uBoost.value = this.pulseBoost + this.finaleIntensity * 0.8;
    }
    const skyMat = this.skyDome.material as THREE.ShaderMaterial;
    if (skyMat?.uniforms?.uTime) skyMat.uniforms.uTime.value = t;

    // 3D drifting parallax cumulus clouds moving across outdoor realms
    if (this.cloudGroup && this.cloudGroup.visible) {
      for (const c of this.driftingClouds) {
        const span2 = c.span * 2;
        const rawX = c.baseX + t * c.speed;
        const wrappedX = ((((rawX + c.span) % span2) + span2) % span2) - c.span;
        c.group.position.set(wrappedX, c.baseY + Math.sin(t * 0.12 + c.baseZ * 0.05) * 0.85, c.baseZ);
      }
    }

    this.world.veilUniforms.uTime.value = t;
    this.world.veilUniforms.uIntensity.value = 1 + this.finaleIntensity * 0.5;
    this.world.campfireUniforms.uTime.value = t;
    this.world.campfireLight.intensity = 9.5 + Math.sin(t * 9.5) * 1.4 + Math.cos(t * 15.2) * 0.8;
    if (this.realm === 'beyondIce') {
      for (const prop of this.world.propellers) {
        prop.rotation.z += dt * 22.0;
      }
    }
    for (const s of this.world.swayUniforms) s.uTime.value = t;
    for (const p of this.world.propUniforms) p.uTime.value = t;

    // Living wildlife: soaring birds, meadow butterflies, swimming koi fish
    for (const w of this.world.wildlife) {
      if (w.realm !== this.realm) continue;
      if (w.kind === 'bird') {
        const ang = t * w.speed + w.phase;
        const nextX = w.center.x + Math.cos(ang) * w.radius;
        const nextZ = w.center.z + Math.sin(ang) * w.radius;
        const nextY = w.baseY + Math.sin(t * 0.65 + w.phase) * 1.35 + Math.cos(ang * 2.0) * 0.55;
        w.group.position.set(nextX, nextY, nextZ);
        w.group.rotation.y = -ang;
        // Natural banking lean into circular thermal glide + subtle pitch during climbs
        const pitchSlope = Math.cos(t * 0.65 + w.phase) * 0.09;
        w.group.rotation.x = -pitchSlope;
        w.group.rotation.z = 0.24 + Math.sin(t * 0.8 + w.phase) * 0.07;
        const glideCycle = Math.sin(t * 0.72 + w.phase);
        const flapAmp = glideCycle > 0.05 ? Math.sin(t * 7.2 + w.phase) * 0.56 : 0.1 + Math.sin(t * 1.4 + w.phase) * 0.06;
        if (w.wingL) w.wingL.rotation.z = flapAmp;
        if (w.wingR) w.wingR.rotation.z = -flapAmp;
        if (w.tail) w.tail.rotation.x = Math.sin(t * 1.9 + w.phase) * 0.08;
      } else if (w.kind === 'butterfly') {
        const ang = t * w.speed + w.phase;
        w.group.position.set(
          w.center.x + Math.cos(ang) * w.radius + Math.sin(ang * 2.3) * 0.45,
          w.baseY + Math.sin(t * 2.8 + w.phase) * 0.28,
          w.center.z + Math.sin(ang * 1.4) * w.radius
        );
        w.group.rotation.y = -ang + Math.PI * 0.5;
        const flutter = Math.sin(t * 16.0 + w.phase) * 0.72;
        if (w.wingL) w.wingL.rotation.z = flutter;
        if (w.wingR) w.wingR.rotation.z = -flutter;
      } else if (w.kind === 'koi') {
        const ang = t * w.speed + w.phase;
        w.group.position.set(
          w.center.x + Math.cos(ang) * w.radius,
          w.baseY + Math.sin(t * 1.8 + w.phase) * 0.02,
          w.center.z + Math.sin(ang) * w.radius
        );
        w.group.rotation.y = -ang;
        if (w.tail) w.tail.rotation.y = Math.sin(t * 6.5 + w.phase) * 0.34;
      }
    }

    this.world.mandalaMat.emissiveIntensity =
      1.25 + Math.sin(t * 0.85) * 0.25 + this.pulseBoost * 0.65 + this.finaleIntensity * 0.9;

    for (const c of this.world.floatingCrystals) {
      c.group.position.y = c.baseY + Math.sin(t * c.speed + c.phase) * c.amp;
      c.group.rotation.y += c.rotSpeed * dt;
    }
    for (const fo of this.world.extraFloatingOrbs) {
      fo.obj.position.y = fo.baseY + Math.sin(t * fo.speed + fo.phase) * fo.amp;
      fo.obj.rotation.y += 0.35 * dt;
    }
    for (const sg of this.world.hoveringScrolls) {
      const baseY = sg.userData.baseY as number;
      const phase = sg.userData.phase as number;
      sg.position.y = baseY + Math.sin(t * 1.15 + phase) * 0.14;
      sg.rotation.y += Math.sin(t * 0.5 + phase) * 0.002;
    }

    this.world.surfaceDust.visible = false;
    this.world.hiddenDust.visible = false;
    this.world.extraDustClouds.forEach((d) => {
      d.visible = false;
    });
    this.world.archPortalLight.intensity = 7.8 + Math.sin(t * 1.4) * 1.6 + this.finaleIntensity * 6;

    // Interactive Tech Stations (GLSL standing-wave shader + spinning brass gimbals + mastery light pillar)
    let closestHumGain = 0;
    let closestHumHz = 432;
    for (const ts of this.world.techStations) {
      if (ts.def.realm !== this.realm) continue;
      ts.pulseReact = THREE.MathUtils.damp(ts.pulseReact, 0, 2.4, dt);
      ts.holoUniforms.uTime.value = t;
      ts.holoUniforms.uPower.value = THREE.MathUtils.damp(
        ts.holoUniforms.uPower.value,
        ts.powerLevel + ts.pulseReact * 0.45,
        4.0,
        dt
      );
      ts.holoUniforms.uMastered.value = THREE.MathUtils.damp(
        ts.holoUniforms.uMastered.value,
        ts.mastered ? 1.0 : 0.0,
        2.5,
        dt
      );
      const freqRatio = (ts.activeHz / 432) * (ts.mastered ? 1.25 : 1.0);
      ts.gimbalOuter.rotation.y = t * 0.65 * freqRatio;
      ts.gimbalOuter.rotation.x = Math.sin(t * 0.5) * 0.55;
      ts.gimbalInner.rotation.z = -t * 0.9 * freqRatio;
      ts.gimbalInner.rotation.y = Math.cos(t * 0.6) * 0.45;
      ts.coreOrb.rotation.y = t * 1.15 * freqRatio;
      ts.coreOrb.position.y = 1.72 + Math.sin(t * 2.1) * (ts.mastered ? 0.1 : 0.05);

      const beamAlpha = ts.mastered ? 0.24 + Math.sin(t * 2.4) * 0.04 : ts.pulseReact * 0.22;
      if (beamAlpha > 0.01) {
        ts.energyBeam.visible = true;
        const bMat = ts.energyBeam.material as THREE.MeshBasicMaterial;
        bMat.opacity = beamAlpha;
        bMat.color.set(ts.mastered ? '#ffe4a0' : ts.def.accentHex);
      } else {
        ts.energyBeam.visible = false;
      }

      const isNear = this.nearbyTech === ts;
      const haloScale = 2.4 + (ts.mastered ? 1.2 : 0) + ts.pulseReact * 0.8 + (isNear ? 0.4 : 0);
      ts.halo.scale.set(haloScale, haloScale, 1);
      (ts.halo.material as THREE.SpriteMaterial).opacity =
        0.48 + (ts.mastered ? 0.3 : 0) + (isNear ? 0.22 : 0) + ts.pulseReact * 0.24;

      // Subtle continuous spatial hum when near or actively tuning this tech station
      const dist = Math.hypot(this.playerPos.x - ts.def.position[0], this.playerPos.z - ts.def.position[2]);
      if (dist < 11.5 || this.activeTech?.id === ts.def.id) {
        const prox = this.activeTech?.id === ts.def.id ? 1.0 : Math.max(0, 1 - dist / 11.5);
        const level = prox * (ts.mastered ? 0.062 : 0.036);
        if (level > closestHumGain) {
          closestHumGain = level;
          closestHumHz = ts.activeHz;
        }
      }
    }
    this.audio.setTechHum(closestHumHz, closestHumGain);

    // Wall Murals, Carvings & Hidden Treasures
    for (const av of this.world.artifacts) {
      if (av.def.realm !== this.realm) continue;
      av.pulseReact = THREE.MathUtils.damp(av.pulseReact, 0, 2.5, dt);
      if (av.def.kind === 'treasure') {
        av.focalMesh.rotation.y = t * 0.65 + av.phase;
        av.focalMesh.position.y = 1.62 + Math.sin(t * 1.5 + av.phase) * 0.06;
      }
      const isNear = this.nearbyArtifact === av;
      (av.halo.material as THREE.SpriteMaterial).opacity = 0.36 + (isNear ? 0.38 : 0) + av.pulseReact * 0.3;
    }

    // Interactive Library Lecterns
    for (const lv of this.world.lecterns) {
      if (lv.def.realm !== this.realm) continue;
      lv.pulseReact = THREE.MathUtils.damp(lv.pulseReact, 0, 2.5, dt);
      const bob = Math.sin(t * 1.45 + lv.phase) * 0.08;
      lv.scrollMesh.position.y = lv.baseY + bob;
      lv.scrollMesh.rotation.y = t * 0.42 + lv.phase;
      lv.ringMesh.position.y = lv.baseY + bob;
      lv.ringMesh.rotation.z = t * 0.36;
      const isNear = this.nearbyLectern === lv;
      (lv.halo.material as THREE.SpriteMaterial).opacity = 0.45 + (isNear ? 0.32 : 0) + lv.pulseReact * 0.28;
    }

    // Animated Background Disciples, Shaolin Martial Artists & Tech Operators
    for (const bg of this.world.backgroundNpcs) {
      if (bg.realm !== this.realm) continue;
      const p = bg.phase;
      if (bg.roleAction === 'kata') {
        // Coordinated slow Shaolin Tai-Chi / Kung-Fu flowing form
        bg.torso.rotation.y = Math.sin(t * 0.75 + p) * 0.28;
        bg.torso.position.y = Math.sin(t * 1.5 + p) * 0.04;
        bg.leftArm.rotation.x = -0.35 + Math.sin(t * 1.5 + p) * 0.48;
        bg.leftArm.rotation.z = -0.25 + Math.cos(t * 0.75 + p) * 0.22;
        bg.rightArm.rotation.x = -0.35 + Math.cos(t * 1.5 + p) * 0.48;
        bg.rightArm.rotation.z = 0.25 - Math.sin(t * 0.75 + p) * 0.22;
      } else if (bg.roleAction === 'operateTech') {
        // Engineers / Scribes gently gesturing over glowing consoles
        bg.torso.position.y = Math.sin(t * 1.2 + p) * 0.015;
        bg.leftArm.rotation.x = -0.4 + Math.sin(t * 1.8 + p) * 0.18;
        bg.rightArm.rotation.x = -0.4 + Math.cos(t * 2.1 + p) * 0.22;
        bg.headGroup.rotation.y = Math.sin(t * 0.9 + p) * 0.16;
      } else {
        // Botanical healers tending flora/crystals
        bg.torso.position.y = Math.sin(t * 1.1 + p) * 0.018;
        bg.rightArm.rotation.x = -0.25 + Math.sin(t * 1.3 + p) * 0.25;
        bg.headGroup.rotation.y = Math.sin(t * 0.6 + p) * 0.2;
      }
    }

    // All 27 Principal Characters: Gaze Tracking, Conversational Arm Gestures & Auras
    for (const ch of this.world.characters) {
      if (ch.def.realm !== this.realm) continue;
      ch.pulseReact = THREE.MathUtils.damp(ch.pulseReact, 0, 2.5, dt);
      const isNear = this.nearbyChar === ch || this.activeChar === ch.def;
      ch.bodyGroup.position.y = Math.sin(t * 1.35 + ch.phase) * 0.022;
      ch.bodyGroup.rotation.z = Math.sin(t * 0.8 + ch.phase) * 0.012;

      // Smooth anatomical head-tracking toward traveler when nearby!
      const dx = this.playerPos.x - ch.def.position[0];
      const dz = this.playerPos.z - ch.def.position[2];
      const dist = Math.hypot(dx, dz);
      let desiredHeadYaw = Math.sin(t * 0.45 + ch.phase) * 0.08;
      if (dist < 8.5) {
        const angleToPlayer = Math.atan2(dx, dz) - ch.def.rotationY;
        const wrapped = Math.atan2(Math.sin(angleToPlayer), Math.cos(angleToPlayer));
        desiredHeadYaw = THREE.MathUtils.clamp(wrapped, -0.78, 0.78);
      }
      ch.headGroup.rotation.y = THREE.MathUtils.damp(ch.headGroup.rotation.y, desiredHeadYaw, 5.5, dt);
      ch.headGroup.rotation.x = THREE.MathUtils.damp(
        ch.headGroup.rotation.x,
        isNear ? -0.04 + Math.sin(t * 1.8) * 0.03 : 0,
        4.5,
        dt
      );

      // Gentle expressive hand gesture when speaking or welcoming
      const targetArmX = isNear ? -0.22 + Math.sin(t * 2.2 + ch.phase) * 0.14 : Math.sin(t * 0.9 + ch.phase) * 0.05;
      ch.rightArm.rotation.x = THREE.MathUtils.damp(ch.rightArm.rotation.x, targetArmX, 5, dt);
      ch.leftArm.rotation.x = THREE.MathUtils.damp(ch.leftArm.rotation.x, Math.cos(t * 0.9 + ch.phase) * 0.05, 5, dt);

      // Lifelike periodic eyelid blinking
      const blinkCycle = (t * 0.28 + ch.phase * 0.73) % 1;
      const blinkAmt = blinkCycle > 0.94 ? Math.sin(((blinkCycle - 0.94) / 0.06) * Math.PI) : 0;
      for (const lid of ch.eyelids) {
        lid.rotation.x = -0.35 + blinkAmt * 0.9;
      }

      ch.haloRings.forEach((r, idx) => {
        r.rotation.y = t * (idx % 2 === 0 ? 0.38 : -0.32) + idx;
        if (ch.def.visualStyle === 'unaging') {
          r.rotation.z = t * (idx === 0 ? 0.45 : -0.45);
        }
      });
      if (ch.glowOrb) ch.glowOrb.rotation.y = t * 0.72;
      if (ch.threadPoints) {
        ch.threadPoints.rotation.y = t * 0.24;
        ch.threadPoints.position.y = Math.sin(t * 1.2 + ch.phase) * 0.08;
      }

      ch.auraSprite.visible = false;
    }

    // Chronos Time Machine Astrolabe Gimbal & Summoned Visitor
    if (this.realm === 'surface') {
      const spinBoost = this.nearTimeMachine || this.activeTimeGuest ? 1.8 : 1.0;
      const [r0, r1, r2] = this.world.timeMachineRings;
      if (r0) r0.rotation.y = t * 0.42 * spinBoost;
      if (r1) {
        r1.rotation.x = t * 0.65 * spinBoost;
        r1.rotation.z = Math.sin(t * 0.5) * 0.4;
      }
      if (r2) {
        r2.rotation.y = -t * 0.9 * spinBoost;
        r2.rotation.z = t * 0.55 * spinBoost;
      }
      this.world.timeMachineCore.rotation.y = t * 1.1;
      this.world.timeMachineCore.position.y = 2.05 + Math.sin(t * 1.8) * 0.08;

      const tg = this.world.timeGuest;
      if (tg.group.visible) {
        tg.pulseReact = THREE.MathUtils.damp(tg.pulseReact, 0, 2.5, dt);
        tg.bodyGroup.position.y = Math.sin(t * 1.35) * 0.022;
        tg.chronoRing.rotation.z = t * 0.52;
        tg.chronoRing.rotation.y = -t * 0.34;
        const dx = this.playerPos.x - tg.group.position.x;
        const dz = this.playerPos.z - tg.group.position.z;
        const dist = Math.hypot(dx, dz);
        let desiredHeadYaw = Math.sin(t * 0.5) * 0.12;
        if (dist < 8.5) {
          const angleToPlayer = Math.atan2(dx, dz) - tg.group.rotation.y;
          desiredHeadYaw = THREE.MathUtils.clamp(Math.atan2(Math.sin(angleToPlayer), Math.cos(angleToPlayer)), -0.78, 0.78);
        }
        tg.headGroup.rotation.y = THREE.MathUtils.damp(tg.headGroup.rotation.y, desiredHeadYaw, 5.5, dt);
        const speaking = Boolean(this.activeTimeGuest) || this.nearTimeGuest;
        tg.rightArm.rotation.x = THREE.MathUtils.damp(
          tg.rightArm.rotation.x,
          speaking ? -0.24 + Math.sin(t * 2.4) * 0.15 : Math.sin(t * 0.9) * 0.05,
          5,
          dt
        );
        const blinkCycle = (t * 0.28 + 0.41) % 1;
        const blinkAmt = blinkCycle > 0.94 ? Math.sin(((blinkCycle - 0.94) / 0.06) * Math.PI) : 0;
        for (const lid of tg.eyelids) {
          lid.rotation.x = -0.35 + blinkAmt * 0.9;
        }
      }
    }

    // Discovery Nodes
    for (const n of this.world.nodes) {
      if (n.def.realm !== this.realm) continue;
      n.pulseReact = THREE.MathUtils.damp(n.pulseReact, 0, 2.5, dt);
      const isNear = this.nearbyNode === n;
      const targetRes = n.discovered ? 1 : isNear ? 0.65 : 0;
      n.resonance = THREE.MathUtils.damp(n.resonance, targetRes, 4.5, dt);

      const bob = Math.sin(t * 1.6 + n.phase) * 0.095;
      n.core.position.y = n.baseY + bob;
      n.core.rotation.y = t * (n.def.isTablet ? 0.32 : 0.45 + n.resonance * 0.8) + n.phase;
      if (!n.def.isTablet) n.core.rotation.x = Math.sin(t * 0.8 + n.phase) * 0.25;

      n.ringOuter.position.y = n.baseY + bob;
      n.ringOuter.rotation.x = t * 0.52 + n.phase;
      n.ringOuter.rotation.y = t * 0.31;

      n.ringInner.position.y = n.baseY + bob;
      n.ringInner.rotation.y = -t * 0.68 + n.phase;
      n.ringInner.rotation.z = t * 0.44;

      const coreMat = n.core.material as THREE.MeshStandardMaterial;
      coreMat.emissiveIntensity =
        1.25 + n.resonance * 0.85 + n.pulseReact * 1.2 + this.finaleIntensity * 0.6 + Math.sin(t * 2.1 + n.phase) * 0.14;

      n.halo.position.y = n.baseY + bob;
      const haloScale = 2.15 + n.resonance * 0.75 + n.pulseReact * 1.15 + Math.sin(t * 1.8 + n.phase) * 0.14;
      n.halo.scale.set(haloScale, haloScale, 1);
      (n.halo.material as THREE.SpriteMaterial).opacity = Math.min(
        0.95,
        0.48 + n.resonance * 0.28 + n.pulseReact * 0.3
      );
    }
  }

  private updateAtmosphere(dt: number): void {
    const meta = REALM_META[this.realm];
    const rate = 3.6;

    // Unconditional zero atmospheric fog/haze everywhere for a crystal-clear world
    if (this.scene.fog !== null) {
      this.scene.fog = null;
    }

    if (this.scene.background instanceof THREE.Color) {
      _colorA.setHex(meta.bgColor);
      this.scene.background.lerp(_colorA, Math.min(1, dt * rate));
    }

    this.skyDome.visible = meta.hasSkyDome;
    if (this.cloudGroup) {
      this.cloudGroup.visible = meta.hasSkyDome && !meta.isDarkTheme && this.graphicsQuality !== 'low';
    }
    const skyMat = this.skyDome.material as THREE.ShaderMaterial;
    if (skyMat?.uniforms?.uTop) {
      skyMat.uniforms.uTop.value.lerp(_colorA.setHex(meta.skyTop), Math.min(1, dt * rate));
      skyMat.uniforms.uMid.value.lerp(_colorB.setHex(meta.skyMid), Math.min(1, dt * rate));
      skyMat.uniforms.uHorizon.value.lerp(_colorOut.setHex(meta.skyHorizon), Math.min(1, dt * rate));
      if (skyMat.uniforms.uEraTint) {
        const targetTint = this.realm === 'surface' && this.summonedGuest ? this.eraTintColor : _colorA.setHex(0xffffff);
        skyMat.uniforms.uEraTint.value.lerp(targetTint, Math.min(1, dt * 2.5));
      }
      if (skyMat.uniforms.uStarIntensity) {
        const targetStars =
          this.realm === 'surface'
            ? 0.42
            : this.realm === 'atlantis' || this.realm === 'tartaria' || this.realm === 'lemuria'
              ? 0.55
              : 0.25;
        skyMat.uniforms.uStarIntensity.value = THREE.MathUtils.damp(
          skyMat.uniforms.uStarIntensity.value,
          targetStars,
          rate,
          dt
        );
      }
    }

    this.sunLight.color.lerp(_colorA.setHex(meta.sunColor), Math.min(1, dt * rate));
    this.sunLight.intensity = THREE.MathUtils.damp(
      this.sunLight.intensity,
      meta.sunIntensity + this.finaleIntensity * 0.35,
      rate,
      dt
    );
    this.rimLight.intensity = THREE.MathUtils.damp(this.rimLight.intensity, meta.isDarkTheme ? 0.16 : 0.42, rate, dt);
    this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, meta.hemiIntensity + this.finaleIntensity * 0.12, rate, dt);
    this.hemiLight.color.lerp(_colorA.setHex(meta.hemiTop), Math.min(1, dt * rate));
    this.hemiLight.groundColor.lerp(_colorB.setHex(meta.hemiBottom), Math.min(1, dt * rate));

    const hAmt = this.realm === 'hidden' ? 1.15 + this.finaleIntensity * 0.35 : 0;
    this.hiddenLights.forEach((l, idx) => {
      const base = [26, 22, 32, 24, 20][idx];
      l.intensity = THREE.MathUtils.damp(l.intensity, base * hAmt, rate, dt);
    });

    this.renderer.toneMappingExposure = THREE.MathUtils.damp(
      this.renderer.toneMappingExposure,
      meta.exposure + this.finaleIntensity * 0.06,
      rate,
      dt
    );
    if (this.bloomPass) {
      this.bloomPass.enabled = false;
    }
  }

  private updateBurstParticles(dt: number): void {
    for (const p of this.burstPool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(0.95);
      p.vel.y -= 0.4 * dt;
      const ratio = p.life / p.maxLife;
      (p.mesh.material as THREE.SpriteMaterial).opacity = ratio * 0.9;
      const s = 0.16 + ratio * 0.36;
      p.mesh.scale.set(s, s, 1);
    }
  }

  private emitState(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastEmitTime < 65) return;
    this.lastEmitTime = now;
    const vols = this.audio.getVolumes();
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
      nearbyNode: this.nearbyNode ? this.nearbyNode.def : null,
      nearbyCharacter: this.nearbyChar ? this.nearbyChar.def : null,
      nearbyLectern: this.nearbyLectern ? this.nearbyLectern.def : null,
      nearbyArtifact: this.nearbyArtifact ? this.nearbyArtifact.def : null,
      nearbyTech: this.nearbyTech ? this.nearbyTech.def : null,
      activeNode: this.activeNode,
      activeCharacter: this.activeChar,
      activeLectern: this.activeLectern,
      activeArtifact: this.activeArtifact,
      activeTech: this.activeTech,
      nearTimeMachine: this.nearTimeMachine,
      nearTimeGuest: this.nearTimeGuest,
      activeTimeGuest: this.activeTimeGuest,
      summonedGuest: this.summonedGuest,
      muted: this.audio.getMuted(),
      musicFrequency: this.audio.getMusicFrequency(),
      musicVolume: vols.music,
      sfxVolume: vols.sfx,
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

  public dispose(): void {
    this.disposed = true;
    this.releasePointerLock();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('gamepadconnected', this.onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.onGamepadDisconnected);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);

    if (this.renderer?.domElement) {
      this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    }

    if (this.cloudGroup) {
      const seenCloudGeo = new Set<THREE.BufferGeometry>();
      const seenCloudMat = new Set<THREE.Material>();
      this.cloudGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) seenCloudGeo.add((obj as THREE.Mesh).geometry);
        const m = (obj as THREE.Mesh).material;
        if (m) {
          if (Array.isArray(m)) m.forEach((mm) => seenCloudMat.add(mm));
          else seenCloudMat.add(m);
        }
      });
      seenCloudGeo.forEach((g) => g.dispose());
      seenCloudMat.forEach((m) => m.dispose());
    }
    this.burstPool.forEach((p) => (p.mesh.material as THREE.SpriteMaterial).dispose());
    this.playerAvatar?.dispose();
    this.playerAvatar = null;
    this.world?.dispose();
    this.textures?.disposeAll();
    this.audio.dispose();
    this.composer?.dispose();
    this.renderer?.dispose();
    if (this.renderer?.domElement && this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
