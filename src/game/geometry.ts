import * as THREE from 'three';
import {
  BackgroundNpcVisual,
  buildBackgroundNPCs,
  buildCharacters,
  CharacterVisual,
  createDynamicTimeGuestVisual,
  DynamicTimeGuestVisual,
} from './characters';
import {
  ARCHWAY_Z,
  CAMPFIRE_POS,
  CAMPFIRE_SEAT_POS,
  DISCOVERY_NODES,
  DiscoveryNodeDef,
  HIDDEN_Y,
  RealmLayer,
  SURFACE_Y,
  TIME_MACHINE_POS,
} from './data';
import {
  ArtifactVisual,
  buildExtraRealms,
  LibraryLecternVisual,
  TechStationVisual,
} from './realms';
import {
  AnimatedPropUniforms,
  createBalustradeArc,
  createCandleUnit,
  createDramaticMountainRing,
  createGlowingLotus,
} from './props';
import { ProceduralTexturePack } from './textures';

export interface NodeVisual {
  def: DiscoveryNodeDef;
  group: THREE.Group;
  core: THREE.Mesh;
  ringOuter: THREE.Mesh;
  ringInner: THREE.Mesh;
  halo: THREE.Sprite;
  beam: THREE.Mesh;
  hitMesh: THREE.Mesh;
  baseY: number;
  phase: number;
  discovered: boolean;
  resonance: number;
  pulseReact: number;
}

export interface CrystalFloat {
  group: THREE.Group;
  baseY: number;
  amp: number;
  speed: number;
  rotSpeed: number;
  phase: number;
}

export interface WildlifeVisual {
  realm: RealmLayer;
  group: THREE.Group;
  kind: 'bird' | 'butterfly' | 'koi';
  wingL?: THREE.Object3D;
  wingR?: THREE.Object3D;
  tail?: THREE.Object3D;
  center: THREE.Vector3;
  radius: number;
  speed: number;
  phase: number;
  baseY: number;
}

export interface WorldRefs {
  surfaceGroup: THREE.Group;
  hiddenGroup: THREE.Group;
  passageGroup: THREE.Group;
  beyondIceGroup: THREE.Group;
  atlantisGroup: THREE.Group;
  tartariaGroup: THREE.Group;
  lemuriaGroup: THREE.Group;
  shaolinGroup: THREE.Group;
  antiquityGroup: THREE.Group;
  nodes: NodeVisual[];
  characters: CharacterVisual[];
  backgroundNpcs: BackgroundNpcVisual[];
  lecterns: LibraryLecternVisual[];
  artifacts: ArtifactVisual[];
  techStations: TechStationVisual[];
  wildlife: WildlifeVisual[];
  floatingCrystals: CrystalFloat[];
  extraFloatingOrbs: Array<{ obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }>;
  hoveringScrolls: THREE.Group[];
  propellers: THREE.Object3D[];
  waterUniforms: Array<{ uTime: { value: number } }>;
  aetherUniforms: Array<{ uTime: { value: number }; uBoost: { value: number } }>;
  veilUniforms: { uTime: { value: number }; uIntensity: { value: number } };
  campfireUniforms: { uTime: { value: number } };
  campfireLight: THREE.PointLight;
  swayUniforms: Array<{ uTime: { value: number } }>;
  propUniforms: AnimatedPropUniforms[];
  mandalaMat: THREE.MeshStandardMaterial;
  godRays: THREE.Mesh[];
  surfaceDust: THREE.Points;
  hiddenDust: THREE.Points;
  extraDustClouds: THREE.Points[];
  archPortalLight: THREE.PointLight;
  timeMachineRings: THREE.Mesh[];
  timeMachineCore: THREE.Mesh;
  timeMachineHitMesh: THREE.Mesh;
  timeGuest: DynamicTimeGuestVisual;
  dispose: () => void;
}

// --- Custom Smooth GLSL Water Shader (calm reflective pools with concentric ripples) ---
function createWaterMaterial(options: {
  shallowColor: number;
  deepColor: number;
  skyColor: number;
  sunColor: number;
  sunDir: THREE.Vector3;
  rippleStrength: number;
  opacity: number;
}): { material: THREE.ShaderMaterial; uniforms: { uTime: { value: number } } } {
  const uniforms = {
    uTime: { value: 0 },
    uShallow: { value: new THREE.Color(options.shallowColor) },
    uDeep: { value: new THREE.Color(options.deepColor) },
    uSky: { value: new THREE.Color(options.skyColor) },
    uSunColor: { value: new THREE.Color(options.sunColor) },
    uSunDir: { value: options.sunDir.clone().normalize() },
    uRipple: { value: options.rippleStrength },
    uOpacity: { value: options.opacity },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      uniform float uRipple;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vWave;

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float d = length(position.xz);
        float w1 = sin(d * 2.4 - uTime * 1.15) * 0.018;
        float w2 = sin(wp.x * 1.15 + uTime * 0.72) * cos(wp.z * 0.95 - uTime * 0.58) * 0.014;
        float w = (w1 + w2) * uRipple;
        wp.y += w;
        vWorldPos = wp.xyz;
        vWave = w;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      uniform vec3 uSky;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uRipple;
      uniform float uOpacity;

      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vWave;

      float hash21w(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }

      float voronoiCaustic(vec2 p) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float minD = 1.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            float h = hash21w(n + g);
            vec2 o = vec2(0.5 + 0.4 * sin(uTime * 1.1 + h * 6.2831), 0.5 + 0.4 * cos(uTime * 0.9 + h * 6.2831));
            float d = length(g + o - f);
            minD = min(minD, d);
          }
        }
        return pow(clamp(minD, 0.0, 1.0), 3.0);
      }

      float waveHeight(vec2 p) {
        float d = length(p);
        float h = sin(d * 3.2 - uTime * 1.45) * 0.026;
        h += sin(p.x * 1.9 + p.y * 1.2 + uTime * 0.95) * 0.017;
        h += cos(p.x * 1.1 - p.y * 2.4 - uTime * 0.72) * 0.014;
        h += sin(d * 7.8 - uTime * 2.3) * 0.007;
        h += cos(p.x * 4.5 - p.y * 3.9 + uTime * 1.8) * 0.005;
        return h * uRipple;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float eps = 0.07;
        float h0 = waveHeight(p);
        float hx = waveHeight(p + vec2(eps, 0.0));
        float hz = waveHeight(p + vec2(0.0, eps));
        vec3 n = normalize(vec3((h0 - hx) * 2.35, 1.0, (h0 - hz) * 2.35));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.0);
        fresnel = clamp(fresnel * 0.96 + 0.14, 0.0, 1.0);

        float dist = length(vUv - 0.5) * 2.0;
        vec3 waterCol = mix(uDeep, uShallow, smoothstep(0.0, 1.0, dist * 0.88));

        // Crisp Voronoi underwater light caustics
        float c1 = voronoiCaustic(p * 1.15 + n.xz * 0.55);
        float c2 = voronoiCaustic(p * 1.85 - n.xz * 0.45 + vec2(uTime * 0.08, -uTime * 0.06));
        float caust = clamp(c1 * 0.65 + c2 * 0.55, 0.0, 1.0);
        waterCol += mix(uShallow, uSunColor, 0.45) * caust * 0.34;

        // Crisp Fresnel sky + bright drifting cloud reflection tint + sunlit glitter sparkles
        vec3 reflDir = reflect(-viewDir, n);
        float skyCloudBand = smoothstep(0.35, 0.85, sin(reflDir.x * 4.2 + uTime * 0.06) * cos(reflDir.z * 3.8 - uTime * 0.04) * 0.5 + 0.5);
        vec3 skyRefl = mix(uSky, vec3(0.96, 0.98, 1.0), skyCloudBand * 0.32 * smoothstep(0.0, 0.5, reflDir.y));

        vec3 halfDir = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(n, halfDir), 0.0), 140.0);
        float glitter = pow(max(dot(n, halfDir), 0.0), 28.0) * (0.28 + 0.22 * sin(p.x * 9.0 + p.y * 7.0 + uTime * 4.5));

        vec3 col = mix(waterCol, skyRefl, fresnel * 0.78);
        col += uSunColor * (spec * 1.55 + glitter * 0.45);

        // Crisp clear shoreline rim
        float edge = smoothstep(0.9, 1.0, dist);
        col += uShallow * edge * 0.2;

        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });

  return { material, uniforms };
}

// --- Threshold Veil Shader (translucent shimmering portal membrane) ---
function createVeilMaterial(): {
  material: THREE.ShaderMaterial;
  uniforms: { uTime: { value: number }; uIntensity: { value: number } };
} {
  const uniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 1.0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vWorldPos;

      void main() {
        vec2 c = vUv - vec2(0.5, 0.44);
        float d = length(vec2(c.x * 1.1, c.y * 0.82));

        // Concentric harmonic veil ripples
        float ring1 = 0.5 + 0.5 * sin(d * 22.0 - uTime * 1.6);
        float ring2 = 0.5 + 0.5 * sin(vUv.y * 16.0 - uTime * 1.1 + sin(vUv.x * 9.0 + uTime * 0.5));
        float aurora = ring1 * 0.55 + ring2 * 0.45;

        // Soft vertical falloff & rim glow
        float edge = smoothstep(0.52, 0.22, d);
        vec3 gold = vec3(0.98, 0.82, 0.48);
        vec3 cyan = vec3(0.38, 0.86, 0.92);
        vec3 violet = vec3(0.68, 0.58, 0.94);

        vec3 col = mix(gold, cyan, smoothstep(0.1, 0.8, vUv.y + 0.12 * sin(uTime * 0.6)));
        col = mix(col, violet, smoothstep(0.55, 1.0, abs(c.x) * 2.1) * 0.55);

        float alpha = edge * (0.18 + aurora * 0.24) * uIntensity;
        // Thin luminous rim around arch perimeter
        float rim = smoothstep(0.41, 0.46, d) * smoothstep(0.51, 0.46, d);
        col += mix(gold, cyan, 0.5) * rim * 1.4;
        alpha += rim * 0.35;

        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
      }
    `,
  });
  return { material, uniforms };
}

// --- Smooth Column built via LatheGeometry ---
function createFlutedColumnGeometry(height: number, radius: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius * 1.52, 0),
    new THREE.Vector2(radius * 1.52, height * 0.04),
    new THREE.Vector2(radius * 1.38, height * 0.06),
    new THREE.Vector2(radius * 1.42, height * 0.085),
    new THREE.Vector2(radius * 1.18, height * 0.115),
    new THREE.Vector2(radius * 1.04, height * 0.16),
    // Subtle classical entasis curve along shaft
    new THREE.Vector2(radius * 1.06, height * 0.38),
    new THREE.Vector2(radius * 0.99, height * 0.65),
    new THREE.Vector2(radius * 0.89, height * 0.85),
    // Necking & flared capital
    new THREE.Vector2(radius * 0.95, height * 0.875),
    new THREE.Vector2(radius * 0.92, height * 0.89),
    new THREE.Vector2(radius * 1.24, height * 0.935),
    new THREE.Vector2(radius * 1.46, height * 0.965),
    new THREE.Vector2(radius * 1.46, height),
    new THREE.Vector2(0.001, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.computeVertexNormals();
  return geo;
}

// --- Sculpted Quartz Crystal Point Geometry (6-sided smooth faceted spire) ---
function createQuartzCrystalGeometry(radius: number, height: number, bevel = 0.08): THREE.BufferGeometry {
  const sides = 6;
  const bodyH = height * 0.72;
  const tipH = height;
  const baseR = radius * 0.88;
  const midR = radius;
  const shoulderR = radius * (1 - bevel);

  const rings: Array<{ y: number; r: number; twist: number }> = [
    { y: 0, r: baseR * 0.15, twist: 0 },
    { y: height * 0.05, r: baseR, twist: 0 },
    { y: bodyH * 0.55, r: midR, twist: 0.03 },
    { y: bodyH, r: shoulderR, twist: 0.06 },
    { y: bodyH + (tipH - bodyH) * 0.92, r: radius * 0.14, twist: 0.06 },
    { y: tipH, r: 0.002, twist: 0.06 },
  ];

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let rIdx = 0; rIdx < rings.length; rIdx++) {
    const ring = rings[rIdx];
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * Math.PI * 2 + ring.twist;
      positions.push(Math.cos(a) * ring.r, ring.y, Math.sin(a) * ring.r);
      uvs.push(s / sides, ring.y / height);
    }
  }

  const stride = sides + 1;
  for (let rIdx = 0; rIdx < rings.length - 1; rIdx++) {
    for (let s = 0; s < sides; s++) {
      const a = rIdx * stride + s;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// --- Smooth Parabolic Beveled Archway ---
function createArchFrameGeometry(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  depth: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-outerW, 0);
  shape.lineTo(-outerW, outerH * 0.54);
  shape.bezierCurveTo(-outerW, outerH * 0.96, -outerW * 0.36, outerH, 0, outerH);
  shape.bezierCurveTo(outerW * 0.36, outerH, outerW, outerH * 0.96, outerW, outerH * 0.54);
  shape.lineTo(outerW, 0);
  shape.lineTo(innerW, 0);
  shape.lineTo(innerW, innerH * 0.54);
  shape.bezierCurveTo(innerW, innerH * 0.9, innerW * 0.36, innerH, 0, innerH);
  shape.bezierCurveTo(-innerW * 0.36, innerH, -innerW, innerH * 0.9, -innerW, innerH * 0.54);
  shape.lineTo(-innerW, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.11,
    bevelSegments: 5,
    curveSegments: 36,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

type TreeSpecies = 'olive' | 'cypress' | 'willow' | 'blossom';

// --- Photorealistic Botanical Multi-Species Trees (Gnarled Bark + Root Flares + Distinct Canopy Profiles) ---
function createOrganicTree(
  barkMat: THREE.MeshStandardMaterial,
  leafMat: THREE.MeshStandardMaterial,
  seed: number,
  heightScale: number,
  species: TreeSpecies = 'olive'
): THREE.Group {
  const group = new THREE.Group();
  const rnd = (n: number) => {
    const x = Math.sin(seed * 91.7 + n * 47.3) * 43758.5453;
    return x - Math.floor(x);
  };

  const specHeightMult = species === 'cypress' ? 1.55 : species === 'willow' ? 1.15 : species === 'blossom' ? 0.92 : 1.0;
  const h = 4.9 * heightScale * specHeightMult;
  const leanFactor = species === 'cypress' ? 0.18 : 0.78;
  const leanX = (rnd(1) - 0.5) * leanFactor;
  const leanZ = (rnd(2) - 0.5) * leanFactor;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.08, 0),
    new THREE.Vector3(leanX * 0.35, h * 0.34, leanZ * 0.32),
    new THREE.Vector3(-leanX * 0.22, h * 0.68, leanZ * 0.55),
    new THREE.Vector3(leanX * 0.38, h * 0.96, -leanZ * 0.14),
  ]);
  const trunkRadius = (species === 'cypress' ? 0.17 : 0.24) * heightScale;
  const trunkGeo = new THREE.TubeGeometry(trunkCurve, 22, trunkRadius, 12, false);
  const tPos = trunkGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const py = tPos.getY(i);
    const t = Math.max(0, Math.min(1, py / h));
    const center = trunkCurve.getPoint(t);
    const flare = t < 0.14 ? 1.56 - t * 2.5 : 1.18 - t * 0.74;
    tPos.setX(i, center.x + (tPos.getX(i) - center.x) * flare);
    tPos.setZ(i, center.z + (tPos.getZ(i) - center.z) * flare);
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // 4 grounded organic root buttresses flaring out naturally into the soil
  const rootCount = species === 'cypress' ? 3 : 4;
  for (let rt = 0; rt < rootCount; rt++) {
    const rAng = (rt / rootCount) * Math.PI * 2 + rnd(200 + rt) * 0.65;
    const rLen = (0.72 + rnd(210 + rt) * 0.48) * heightScale;
    const rCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(rAng) * trunkRadius * 0.45, 0.52 * heightScale, Math.sin(rAng) * trunkRadius * 0.45),
      new THREE.Vector3(Math.cos(rAng) * rLen * 0.55, 0.18 * heightScale, Math.sin(rAng) * rLen * 0.55),
      new THREE.Vector3(Math.cos(rAng) * rLen, -0.09, Math.sin(rAng) * rLen),
    ]);
    const rGeo = new THREE.TubeGeometry(rCurve, 8, trunkRadius * 0.36, 7, false);
    const rPos = rGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const py = rPos.getY(i);
      const t = Math.max(0, Math.min(1, 1 - py / (0.55 * heightScale)));
      const pt = rCurve.getPoint(t);
      const s = 1.05 - t * 0.58;
      rPos.setX(i, pt.x + (rPos.getX(i) - pt.x) * s);
      rPos.setZ(i, pt.z + (rPos.getZ(i) - pt.z) * s);
    }
    rGeo.computeVertexNormals();
    const rMesh = new THREE.Mesh(rGeo, barkMat);
    rMesh.castShadow = true;
    rMesh.receiveShadow = true;
    group.add(rMesh);
  }

  const branchTips: THREE.Vector3[] = [trunkCurve.getPoint(1)];
  const branchCount = species === 'cypress' ? 5 : 7;
  for (let b = 0; b < branchCount; b++) {
    const ang = (b / branchCount) * Math.PI * 2 + rnd(10 + b) * 0.7;
    const startT = species === 'cypress' ? 0.32 + (b / branchCount) * 0.48 : 0.44 + rnd(20 + b) * 0.38;
    const startPt = trunkCurve.getPoint(startT);
    const len = (species === 'cypress' ? 0.72 + rnd(30 + b) * 0.42 : 1.85 + rnd(30 + b) * 1.15) * heightScale;
    const rise = species === 'cypress' ? len * 1.48 : species === 'willow' ? len * 0.24 : len * 0.74;
    const midPt = new THREE.Vector3(
      startPt.x + Math.cos(ang) * len * 0.55,
      startPt.y + rise * 0.65,
      startPt.z + Math.sin(ang) * len * 0.55
    );
    const tipPt = new THREE.Vector3(
      startPt.x + Math.cos(ang) * len,
      startPt.y + (species === 'willow' ? -0.4 * heightScale : rise),
      startPt.z + Math.sin(ang) * len
    );
    branchTips.push(tipPt);

    const bCurve = new THREE.CatmullRomCurve3([startPt, midPt, tipPt]);
    const bGeo = new THREE.TubeGeometry(bCurve, 10, 0.088 * heightScale, 8, false);
    const bMesh = new THREE.Mesh(bGeo, barkMat);
    bMesh.castShadow = true;
    group.add(bMesh);
  }

  // Denser layered foliage sprays with deeper shaded inner core and sunlit outer crown tips
  const cardSize = (species === 'cypress' ? 1.42 : 1.98) * heightScale;
  const cardGeo = new THREE.PlaneGeometry(cardSize, cardSize);
  const sprayCount = species === 'cypress' ? 86 : 78;
  const canopy = new THREE.InstancedMesh(cardGeo, leafMat, sprayCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const shadeColor = new THREE.Color();
  const palettes: Record<TreeSpecies, number[]> = {
    olive: [0xb4cca0, 0xcadcb6, 0x9eb88c, 0xdce8c8, 0x8ea97c],
    cypress: [0x587f52, 0x456940, 0x6b9462, 0x3b5c37, 0x7ba46f],
    willow: [0xb2d492, 0xc8e49e, 0x98bc7a, 0xdbf0b6, 0x86ab6c],
    blossom: [0xf7d0d6, 0xecbac2, 0xfce6e8, 0xc8d8b4, 0xf0c2cb],
  };
  const palette = palettes[species];

  for (let i = 0; i < sprayCount; i++) {
    let sunFactor = 0.85;
    if (species === 'cypress') {
      const tH = i / sprayCount;
      const y = h * (0.24 + tH * 0.86);
      const rad = (1 - Math.pow(tH, 1.32)) * 0.92 * heightScale + 0.1;
      const a = i * 2.39996;
      dummy.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad);
      const s = (0.76 + (1 - tH) * 0.46) * (0.85 + rnd(40 + i) * 0.38);
      dummy.scale.set(s * 0.85, s * 1.18, s);
      sunFactor = 0.72 + tH * 0.42;
    } else {
      const tip = branchTips[i % branchTips.length];
      const radialNorm = rnd(40 + i);
      const r = (0.2 + radialNorm * (species === 'willow' ? 1.48 : 1.24)) * heightScale;
      const a = rnd(70 + i) * Math.PI * 2;
      const yNorm = rnd(90 + i);
      const yOff = (species === 'willow' ? yNorm * -1.6 + 0.38 : (yNorm - 0.34) * 1.08) * heightScale;
      dummy.position.set(tip.x + Math.cos(a) * r, tip.y + yOff, tip.z + Math.sin(a) * r);
      const s = 0.82 + rnd(110 + i) * 0.62;
      dummy.scale.set(s, s, s);
      // Darker shaded interior sprays, brighter warm sunlit top & exterior sprays
      sunFactor = 0.62 + yNorm * 0.36 + radialNorm * 0.22;
    }
    dummy.rotation.set(
      (rnd(150 + i) - 0.5) * 1.55,
      rnd(170 + i) * Math.PI * 2,
      (rnd(190 + i) - 0.5) * 1.35
    );
    dummy.updateMatrix();
    canopy.setMatrixAt(i, dummy.matrix);
    color.setHex(palette[i % palette.length]);
    shadeColor.setRGB(
      Math.min(1.0, color.r * sunFactor * 1.02),
      Math.min(1.0, color.g * sunFactor),
      Math.min(1.0, color.b * sunFactor * 0.96)
    );
    canopy.setColorAt(i, shadeColor);
  }
  canopy.instanceMatrix.needsUpdate = true;
  if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true;
  canopy.computeBoundingSphere();
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  group.add(canopy);

  return group;
}

// --- Smooth Soft Particle Dust Field ---
function createFloatingDust(
  count: number,
  radius: number,
  yMin: number,
  yMax: number,
  colors: number[],
  sprite: THREE.CanvasTexture,
  size: number,
  opacity: number
): THREE.Points {
  const positions = new Float32Array(count * 3);
  const colArr = new Float32Array(count * 3);
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = yMin + Math.random() * (yMax - yMin);
    positions[i * 3 + 2] = Math.sin(a) * r;

    color.setHex(colors[i % colors.length]);
    colArr[i * 3] = color.r;
    colArr[i * 3 + 1] = color.g;
    colArr[i * 3 + 2] = color.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));

  const mat = new THREE.PointsMaterial({
    size,
    map: sprite,
    vertexColors: true,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  return new THREE.Points(geo, mat);
}

// --- Curved Smooth Volumetric Light Shaft (soft Fresnel falloff) ---
function createLightShaft(
  topRadius: number,
  bottomRadius: number,
  height: number,
  colorHex: number,
  opacity: number
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 32, 1, true);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float fresnel = abs(dot(normalize(vNormal), normalize(vViewPos)));
        float softEdge = pow(fresnel, 1.9);
        float vertical = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
        float alpha = softEdge * vertical * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

// --- Main Dual-World Builder ---
export function buildDualWorld(
  textures: ProceduralTexturePack,
  isSoftwareGl: boolean
): WorldRefs {
  const surfaceGroup = new THREE.Group();
  const hiddenGroup = new THREE.Group();
  const passageGroup = new THREE.Group();
  const waterUniforms: Array<{ uTime: { value: number } }> = [];
  const swayUniforms: Array<{ uTime: { value: number } }> = [];
  const propUniforms: AnimatedPropUniforms[] = [];
  const floatingCrystals: CrystalFloat[] = [];
  const godRays: THREE.Mesh[] = [];
  const nodes: NodeVisual[] = [];

  // Shared high-craft PBR materials
  const limestoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.limestoneMap,
    normalMap: textures.limestoneNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: textures.limestoneRoughness,
    roughness: 0.72,
    metalness: 0.04,
  });

  const travertineMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.travertineMap,
    normalMap: textures.travertineNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: textures.travertineRoughness,
    roughness: 0.66,
    metalness: 0.05,
  });

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6c173,
    map: textures.brassMap,
    normalMap: textures.brassNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: textures.brassRoughness,
    metalness: 0.94,
    roughness: 0.24,
    anisotropy: 0.75,
    anisotropyRotation: Math.PI / 2,
    clearcoat: 0.25,
    clearcoatRoughness: 0.25,
  });

  const courtyardFloorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.courtyardFloorMap,
    emissive: 0xffd275,
    emissiveMap: textures.courtyardFloorEmissive,
    emissiveIntensity: 1.15,
    normalMap: textures.courtyardFloorNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.courtyardFloorRoughness,
    roughness: 0.68,
    metalness: 0.14,
  });

  const cavernWallMat = new THREE.MeshPhysicalMaterial({
    color: 0x9aa9c2,
    map: textures.cavernWallMap,
    normalMap: textures.cavernWallNormal,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: textures.cavernWallRoughness,
    roughness: 0.42,
    metalness: 0.14,
    clearcoat: 0.36,
    clearcoatRoughness: 0.28,
    side: THREE.DoubleSide,
  });

  const mandalaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.cavernFloorMap,
    emissive: 0xffffff,
    emissiveMap: textures.cavernFloorEmissive,
    emissiveIntensity: 1.65,
    normalMap: textures.cavernFloorNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.cavernFloorRoughness,
    roughness: 0.36,
    metalness: 0.36,
  });

  const barkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.barkMap,
    normalMap: textures.barkNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.88,
    metalness: 0.02,
  });

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.art.leafOliveMap,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.68,
    metalness: 0.01,
  });

  // Natural dual-frequency wind sway on tree foliage (gust wave + fine leaf flutter)
  leafMat.onBeforeCompile = (shader) => {
    const uTime = { value: 0 };
    shader.uniforms.uTime = uTime;
    swayUniforms.push({ uTime });
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec4 wInst = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wInst = instanceMatrix * wInst;
      #endif
      float hFlex = clamp((wInst.y - 0.4) * 0.22, 0.0, 1.2);
      float gust = sin(uTime * 1.15 + wInst.x * 0.35 + wInst.z * 0.28) * 0.16;
      float flutter = cos(uTime * 2.95 + wInst.x * 1.8 - wInst.z * 1.4 + uv.y * 2.0) * 0.055;
      float sway = (gust + flutter) * hFlex;
      transformed.x += sway;
      transformed.z += sway * 0.65;
      transformed.y += flutter * 0.35 * hFlex;
      `
    );
  };

  // High-spec iridescent quartz & amethyst crystal shader (locked 60fps performance)
  const makeCrystalMat = (colorHex: number, emissiveHex: number, emissiveInt = 0.85) =>
    new THREE.MeshPhysicalMaterial({
      color: colorHex,
      emissive: emissiveHex,
      emissiveIntensity: emissiveInt,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.85,
      transparent: true,
      opacity: 0.9,
    });

  const cyanCrystalMat = makeCrystalMat(0x70f2ff, 0x1ea6bd, 0.92);
  const amberCrystalMat = makeCrystalMat(0xf7cf86, 0xd48e32, 0.82);
  const violetCrystalMat = makeCrystalMat(0xb28cf8, 0x6734c4, 0.96);

  // =========================================================================
  // 1. SURFACE SANCTUARY (y = 0)
  // =========================================================================
  // =========================================================================
  // 1. SURFACE SANCTUARY — PERFECTLY FLAT INFINITE PLANE (y = 0)
  // =========================================================================
  // Flat boundless terrain extending seamlessly into horizon atmospheric haze (zero hills/ridges)
  const terrainGeo = new THREE.PlaneGeometry(640, 640, 1, 1);
  terrainGeo.rotateX(-Math.PI / 2);
  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.groundMap,
    normalMap: textures.groundNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.groundRoughness,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.position.y = SURFACE_Y - 0.16;
  terrain.receiveShadow = true;
  surfaceGroup.add(terrain);

  // Crisp ancient Mediterranean flagstone cardinal causeways + courtyard perimeter apron
  const pathMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.flagstoneMap,
    normalMap: textures.flagstoneNormal,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: textures.flagstoneRoughness,
    roughness: 0.78,
    metalness: 0.04,
  });
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((ang) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 130).rotateX(-Math.PI / 2), pathMat);
    strip.position.set(Math.sin(ang) * 84, SURFACE_Y - 0.13, Math.cos(ang) * 84);
    strip.rotation.y = ang;
    strip.receiveShadow = true;
    surfaceGroup.add(strip);
  });

  // Natural flagstone outer apron transition connecting the stepped courtyard curb into the meadow
  const apronGeo = new THREE.RingGeometry(19.6, 23.6, 72);
  apronGeo.rotateX(-Math.PI / 2);
  const apron = new THREE.Mesh(apronGeo, pathMat);
  apron.position.y = SURFACE_Y - 0.135;
  apron.receiveShadow = true;
  surfaceGroup.add(apron);

  // =========================================================================
  // 1B. LIVING MEADOW GRASS, WILDFLOWERS, HORIZON TREELINE & NATURAL WILDLIFE
  // =========================================================================
  const meadowGrassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.art.grassTuftMap,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.82,
  });
  meadowGrassMat.onBeforeCompile = (shader) => {
    const uTime = { value: 0 };
    shader.uniforms.uTime = uTime;
    swayUniforms.push({ uTime });
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec4 wInst = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wInst = instanceMatrix * wInst;
      #endif
      float hTip = max(0.0, uv.y);
      float gustWave = sin(uTime * 1.45 + wInst.x * 0.22 + wInst.z * 0.18) * 0.16;
      float breeze = cos(uTime * 2.85 + wInst.x * 0.72 - wInst.z * 0.54) * 0.085;
      float sway = (gustWave + breeze) * hTip * hTip;
      transformed.x += sway;
      transformed.z += sway * 0.58;
      `
    );
  };

  const grassPlaneA = new THREE.PlaneGeometry(1.35, 1.05);
  grassPlaneA.translate(0, 0.48, 0);
  const grassCount = 1150;
  const grassInstA = new THREE.InstancedMesh(grassPlaneA, meadowGrassMat, grassCount);
  const grassInstB = new THREE.InstancedMesh(grassPlaneA.clone().rotateY(Math.PI * 0.48), meadowGrassMat, grassCount);
  const gDummy = new THREE.Object3D();
  const gCol = new THREE.Color();
  const grassPal = [0x9dc274, 0x8eb466, 0xafd082, 0xc0d68a, 0x7ea55a, 0xd0d894];
  for (let i = 0; i < grassCount; i++) {
    const a = (i * 2.399963) % (Math.PI * 2);
    const tR = (i / grassCount);
    const r = 21.8 + Math.pow(tR, 0.72) * 58 + ((i * 17) % 13) * 0.45;
    // Keep cardinal stone causeways clear of grass blades
    const gx = Math.cos(a) * r;
    const gz = Math.sin(a) * r;
    const onCauseway = Math.abs(gx) < 2.6 || Math.abs(gz) < 2.6;
    const radFinal = onCauseway ? r + 3.4 : r;
    const s = 0.74 + ((i * 11) % 7) * 0.11;
    gDummy.position.set(Math.cos(a) * radFinal, SURFACE_Y - 0.16, Math.sin(a) * radFinal);
    gDummy.rotation.set(0, a + (i % 7) * 0.42, 0);
    gDummy.scale.set(s * 1.08, s, s * 1.08);
    gDummy.updateMatrix();
    grassInstA.setMatrixAt(i, gDummy.matrix);
    grassInstB.setMatrixAt(i, gDummy.matrix);
    gCol.setHex(grassPal[i % grassPal.length]);
    grassInstA.setColorAt(i, gCol);
    grassInstB.setColorAt(i, gCol);
  }
  grassInstA.instanceMatrix.needsUpdate = true;
  grassInstB.instanceMatrix.needsUpdate = true;
  if (grassInstA.instanceColor) grassInstA.instanceColor.needsUpdate = true;
  if (grassInstB.instanceColor) grassInstB.instanceColor.needsUpdate = true;
  grassInstA.receiveShadow = true;
  grassInstB.receiveShadow = true;
  surfaceGroup.add(grassInstA, grassInstB);

  // Scattered meadow wildflowers swaying in the breeze (white daisies, buttercups, lavender)
  const flowerCount = 420;
  const flowerHeadGeo = new THREE.OctahedronGeometry(0.11, 1);
  flowerHeadGeo.scale(1.15, 0.52, 1.15);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  flowerMat.onBeforeCompile = (shader) => {
    const uTime = { value: 0 };
    shader.uniforms.uTime = uTime;
    swayUniforms.push({ uTime });
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec4 wInst = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wInst = instanceMatrix * wInst;
      #endif
      float fSway = (sin(uTime * 1.45 + wInst.x * 0.22 + wInst.z * 0.18) * 0.12 + cos(uTime * 2.85 + wInst.x * 0.72) * 0.06);
      transformed.x += fSway;
      transformed.z += fSway * 0.55;
      `
    );
  };
  const flowerInst = new THREE.InstancedMesh(flowerHeadGeo, flowerMat, flowerCount);
  const fPal = [0xfff8e2, 0xffdc5e, 0xe8b8ff, 0xf9e6a8, 0xd4c8fa, 0xffb8a4];
  for (let i = 0; i < flowerCount; i++) {
    const a = (i * 2.399963 + 0.8) % (Math.PI * 2);
    const r = 22.8 + Math.pow(i / flowerCount, 0.78) * 46 + ((i * 29) % 11) * 0.42;
    const fx = Math.cos(a) * r;
    const fz = Math.sin(a) * r;
    if (Math.abs(fx) < 2.8 || Math.abs(fz) < 2.8) {
      gDummy.position.set(fx + 3.2, SURFACE_Y + 0.14 + (i % 4) * 0.06, fz + 3.2);
    } else {
      gDummy.position.set(fx, SURFACE_Y + 0.14 + (i % 4) * 0.06, fz);
    }
    const fs = 0.72 + (i % 5) * 0.15;
    gDummy.rotation.set(0, a, 0);
    gDummy.scale.set(fs, fs, fs);
    gDummy.updateMatrix();
    flowerInst.setMatrixAt(i, gDummy.matrix);
    gCol.setHex(fPal[i % fPal.length]);
    flowerInst.setColorAt(i, gCol);
  }
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  surfaceGroup.add(flowerInst);

  // Sculpted Multi-Ridge Horizon Mountain Ranges encircling the Flat Plane (zero half-sphere blobs!)
  const innerPeaks = createDramaticMountainRing({
    innerRadius: 152,
    outerRadius: 215,
    maxHeight: 28,
    baseColorHex: 0x364454,
    peakColorHex: 0x8998aa,
    valleyMistHex: 0x1a2634,
    seed: 11,
  });
  innerPeaks.position.y = SURFACE_Y - 0.3;
  surfaceGroup.add(innerPeaks);

  const outerPeaks = createDramaticMountainRing({
    innerRadius: 205,
    outerRadius: 268,
    maxHeight: 42,
    baseColorHex: 0x283648,
    peakColorHex: 0xaab9cc,
    valleyMistHex: 0x182436,
    seed: 29,
  });
  outerPeaks.position.y = SURFACE_Y - 0.3;
  surfaceGroup.add(outerPeaks);

  // Iconic Central Summit Peak Citadel with Radiant Halo Ring & Vertical Light Beacon
  // (echoing the signature horizon silhouette of Little Known Big Reality key artwork)
  const summitGroup = new THREE.Group();
  summitGroup.position.set(0, SURFACE_Y - 0.5, -168);

  const summitMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d63,
    roughness: 0.78,
    metalness: 0.08,
    flatShading: true,
  });
  const summitPeak = new THREE.Mesh(new THREE.ConeGeometry(42, 68, 9), summitMat);
  summitPeak.position.y = 33;
  summitPeak.rotation.y = 0.4;
  summitGroup.add(summitPeak);

  const snowCap = new THREE.Mesh(
    new THREE.ConeGeometry(21, 34, 9),
    new THREE.MeshStandardMaterial({ color: 0xe6f0fa, roughness: 0.58, metalness: 0.04, flatShading: true })
  );
  snowCap.position.y = 51;
  snowCap.rotation.y = 0.4;
  summitGroup.add(snowCap);

  // Radiant halo ring hovering around the summit peak
  const summitHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfff0c8,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const summitHaloRing = new THREE.Mesh(new THREE.TorusGeometry(30, 1.35, 14, 72).rotateX(Math.PI / 2), summitHaloMat);
  summitHaloRing.position.y = 63;
  summitGroup.add(summitHaloRing);

  // Vertical heavenly beacon beam piercing skyward
  const summitBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 4.6, 150, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfff2d2,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  summitBeam.position.y = 128;
  summitGroup.add(summitBeam);
  surfaceGroup.add(summitGroup);

  // Four Monumental Elemental Gates framing the outer Sanctuary vistas
  // (Golden Solar, Sapphire Ice, Emerald Verdant, Crimson Ember — echoing the key artwork)
  const elementalGates: Array<{
    x: number;
    z: number;
    rotY: number;
    stoneHex: number;
    glowHex: number;
    coreHex: number;
    trimHex: number;
  }> = [
    { x: -32, z: -26, rotY: 0.62, stoneHex: 0xcab693, glowHex: 0xffb83a, coreHex: 0xfff0ad, trimHex: 0xf4c86a }, // Sentinels (Gold)
    { x: 32, z: -26, rotY: -0.62, stoneHex: 0x8eaac4, glowHex: 0x2ec4ff, coreHex: 0xd9f7ff, trimHex: 0x7fd8f5 }, // Leviathans (Sapphire)
    { x: -36, z: 12, rotY: 1.98, stoneHex: 0x748f70, glowHex: 0x2ef078, coreHex: 0xd6ffe2, trimHex: 0x6ce39a }, // Summers (Emerald)
    { x: 36, z: 12, rotY: -1.98, stoneHex: 0x5c4744, glowHex: 0xff4622, coreHex: 0xffd2b8, trimHex: 0xf27d52 }, // Tigers (Crimson)
  ];

  elementalGates.forEach((eg) => {
    const gGroup = new THREE.Group();
    gGroup.position.set(eg.x, SURFACE_Y, eg.z);
    gGroup.rotation.y = eg.rotY;

    const gStoneMat = new THREE.MeshStandardMaterial({
      color: eg.stoneHex,
      map: textures.travertineMap,
      normalMap: textures.travertineNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.68,
      metalness: 0.06,
    });
    const gTrimMat = new THREE.MeshStandardMaterial({
      color: eg.trimHex,
      roughness: 0.28,
      metalness: 0.86,
      emissive: new THREE.Color(eg.glowHex),
      emissiveIntensity: 0.28,
    });

    const gPlinth = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.9, 3.8), gStoneMat);
    gPlinth.position.y = 0.45;
    gPlinth.receiveShadow = true;
    gPlinth.castShadow = true;
    gGroup.add(gPlinth);

    const gFrame = new THREE.Mesh(createArchFrameGeometry(4.4, 9.6, 2.75, 7.6, 1.85), gStoneMat);
    gFrame.position.y = 0.9;
    gFrame.castShadow = true;
    gFrame.receiveShadow = true;
    gGroup.add(gFrame);

    const gInnerTrim = new THREE.Mesh(createArchFrameGeometry(2.96, 7.82, 2.66, 7.52, 2.02), gTrimMat);
    gInnerTrim.position.y = 0.9;
    gGroup.add(gInnerTrim);

    // Radiant inner elemental portal membrane
    const pShape = new THREE.Shape();
    pShape.moveTo(-2.68, 0);
    pShape.lineTo(-2.68, 7.52 * 0.54);
    pShape.bezierCurveTo(-2.68, 7.52 * 0.9, -2.68 * 0.36, 7.52, 0, 7.52);
    pShape.bezierCurveTo(2.68 * 0.36, 7.52, 2.68, 7.52 * 0.9, 2.68, 7.52 * 0.54);
    pShape.lineTo(2.68, 0);
    pShape.closePath();
    const pGeo = new THREE.ShapeGeometry(pShape, 32);

    const pBack = new THREE.Mesh(
      pGeo,
      new THREE.MeshBasicMaterial({
        color: eg.glowHex,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    pBack.position.y = 0.9;
    gGroup.add(pBack);

    const pCore = new THREE.Mesh(
      new THREE.CircleGeometry(2.05, 32),
      new THREE.MeshBasicMaterial({
        color: eg.coreHex,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    pCore.position.set(0, 4.35, 0.02);
    gGroup.add(pCore);

    if (!isSoftwareGl) {
      const gLight = new THREE.PointLight(eg.glowHex, 12, 24, 1.6);
      gLight.position.set(0, 4.5, 1.4);
      gGroup.add(gLight);
    }

    const gCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), gTrimMat);
    gCrest.position.set(0, 11.4, 0);
    gGroup.add(gCrest);

    surfaceGroup.add(gGroup);
  });

  const horizonTreeCard = new THREE.PlaneGeometry(16, 14);
  horizonTreeCard.translate(0, 6.4, 0);
  const horizonLeafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.art.leafOliveMap,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  horizonLeafMat.onBeforeCompile = (shader) => {
    const uTime = { value: 0 };
    shader.uniforms.uTime = uTime;
    swayUniforms.push({ uTime });
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vec4 wInst = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wInst = instanceMatrix * wInst;
      #endif
      float hTip = clamp(uv.y, 0.0, 1.0);
      transformed.x += sin(uTime * 0.9 + wInst.x * 0.08 + wInst.z * 0.08) * 0.35 * hTip;
      `
    );
  };
  const horizonInstA = new THREE.InstancedMesh(horizonTreeCard, horizonLeafMat, 80);
  const horizonInstB = new THREE.InstancedMesh(horizonTreeCard.clone().rotateY(Math.PI * 0.45), horizonLeafMat, 80);
  const hColor = new THREE.Color();
  const hPal = [0x6e8c58, 0x5c7c4a, 0x7c9864, 0x527244];
  for (let i = 0; i < 80; i++) {
    const a = (i / 80) * Math.PI * 2;
    const r = 146 + ((i * 19) % 26);
    const s = 0.78 + ((i * 13) % 6) * 0.15;
    gDummy.position.set(Math.cos(a) * r, SURFACE_Y - 0.25, Math.sin(a) * r);
    gDummy.rotation.set(0, a * 1.4, 0);
    gDummy.scale.set(s * 1.25, s, s * 1.25);
    gDummy.updateMatrix();
    horizonInstA.setMatrixAt(i, gDummy.matrix);
    horizonInstB.setMatrixAt(i, gDummy.matrix);
    hColor.setHex(hPal[i % hPal.length]);
    horizonInstA.setColorAt(i, hColor);
    hColor.setHex(hPal[(i + 1) % hPal.length]);
    horizonInstB.setColorAt(i, hColor);
  }
  horizonInstA.instanceMatrix.needsUpdate = true;
  horizonInstB.instanceMatrix.needsUpdate = true;
  if (horizonInstA.instanceColor) horizonInstA.instanceColor.needsUpdate = true;
  if (horizonInstB.instanceColor) horizonInstB.instanceColor.needsUpdate = true;
  surfaceGroup.add(horizonInstA, horizonInstB);

  // Animated Living Fauna: Sculpted Soaring Bird Flocks, Meadow Butterflies & Swimming Koi
  const wildlife: WildlifeVisual[] = [];
  const birdBodyMat = new THREE.MeshStandardMaterial({ color: 0x3b404c, roughness: 0.65 });
  const birdCrestMat = new THREE.MeshStandardMaterial({ color: 0xd8d6cf, roughness: 0.68, side: THREE.DoubleSide });
  const birdWingMat = new THREE.MeshStandardMaterial({ color: 0x2f3542, roughness: 0.66, side: THREE.DoubleSide });

  // Build swept realistic soaring wing shape (inner camber + tapered feather tip swept back toward -Z)
  const makeWingGeo = (side: 1 | -1) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.14);
    shape.quadraticCurveTo(side * 0.38, 0.24, side * 0.72, 0.08);
    shape.quadraticCurveTo(side * 0.98, -0.06, side * 1.08, -0.22);
    shape.quadraticCurveTo(side * 0.66, -0.14, side * 0.28, -0.12);
    shape.lineTo(0, -0.12);
    shape.closePath();
    const g = new THREE.ShapeGeometry(shape, 10);
    g.rotateX(Math.PI / 2);
    return g;
  };
  const birdWingGeoR = makeWingGeo(1);
  const birdWingGeoL = makeWingGeo(-1);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(-0.04, 0);
  tailShape.lineTo(-0.18, -0.32);
  tailShape.lineTo(0.18, -0.32);
  tailShape.lineTo(0.04, 0);
  tailShape.closePath();
  const birdTailGeo = new THREE.ShapeGeometry(tailShape, 4);
  birdTailGeo.rotateX(Math.PI / 2);

  const birdBodyGeo = new THREE.CapsuleGeometry(0.062, 0.34, 6, 10);
  birdBodyGeo.rotateX(Math.PI / 2);
  const birdHeadGeo = new THREE.SphereGeometry(0.056, 10, 8);
  const birdBeakGeo = new THREE.ConeGeometry(0.022, 0.09, 6);
  birdBeakGeo.rotateX(Math.PI / 2);
  const birdBeakMat = new THREE.MeshStandardMaterial({ color: 0xc9964a, roughness: 0.5 });

  const birdOutdoors: RealmLayer[] = ['surface', 'beyondIce', 'atlantis', 'tartaria', 'lemuria', 'shaolin', 'antiquity'];

  birdOutdoors.forEach((rKey, rIdx) => {
    const count = rKey === 'surface' ? 14 : 5;
    for (let b = 0; b < count; b++) {
      const bg = new THREE.Group();
      const bScale = 0.85 + (b % 4) * 0.16;
      const body = new THREE.Mesh(birdBodyGeo, birdBodyMat);
      bg.add(body);

      const breast = new THREE.Mesh(birdHeadGeo, birdCrestMat);
      breast.scale.set(0.95, 0.72, 1.35);
      breast.position.set(0, -0.022, 0.04);
      bg.add(breast);

      const head = new THREE.Mesh(birdHeadGeo, birdCrestMat);
      head.position.set(0, 0.032, 0.22);
      bg.add(head);

      const beak = new THREE.Mesh(birdBeakGeo, birdBeakMat);
      beak.position.set(0, 0.022, 0.295);
      bg.add(beak);

      const wingL = new THREE.Mesh(birdWingGeoL, b % 3 === 0 ? birdCrestMat : birdWingMat);
      const wingR = new THREE.Mesh(birdWingGeoR, b % 3 === 0 ? birdCrestMat : birdWingMat);
      wingL.position.set(-0.04, 0.02, 0.04);
      wingR.position.set(0.04, 0.02, 0.04);
      bg.add(wingL, wingR);

      const tail = new THREE.Mesh(birdTailGeo, birdWingMat);
      tail.position.set(0, 0.01, -0.18);
      bg.add(tail);

      bg.scale.setScalar(bScale);
      if (rKey === 'surface') surfaceGroup.add(bg);
      wildlife.push({
        realm: rKey,
        group: bg,
        kind: 'bird',
        wingL,
        wingR,
        tail,
        center: new THREE.Vector3(((b % 5) - 2) * 5.2, 0, (rIdx - 3) * 3.5 + ((b % 3) - 1) * 4.5),
        radius: 15 + (b % 6) * 5.4,
        speed: 0.2 + (b % 5) * 0.048,
        phase: b * 1.15 + rIdx * 1.3,
        baseY: 11.5 + (b % 7) * 2.35,
      });
    }
  });

  // Meadow Butterflies hovering around surface urn flowers
  const bFlyColors = [0xf6cf68, 0x72d8f0, 0xf4a48c, 0xffe896];
  const bfWingGeo = new THREE.PlaneGeometry(0.09, 0.11);
  bfWingGeo.translate(0.045, 0, 0);
  const bfWingGeoL = new THREE.PlaneGeometry(0.09, 0.11);
  bfWingGeoL.translate(-0.045, 0, 0);
  for (let i = 0; i < 10; i++) {
    const fg = new THREE.Group();
    const wMat = new THREE.MeshStandardMaterial({
      color: bFlyColors[i % bFlyColors.length],
      side: THREE.DoubleSide,
      roughness: 0.45,
    });
    const wL = new THREE.Mesh(bfWingGeoL, wMat);
    const wR = new THREE.Mesh(bfWingGeo, wMat);
    fg.add(wL, wR);
    surfaceGroup.add(fg);
    const a = (i / 10) * Math.PI * 2;
    wildlife.push({
      realm: 'surface',
      group: fg,
      kind: 'butterfly',
      wingL: wL,
      wingR: wR,
      center: new THREE.Vector3(Math.cos(a) * 11, 0, Math.sin(a) * 11),
      radius: 1.8 + (i % 3) * 0.8,
      speed: 1.1 + (i % 4) * 0.22,
      phase: i * 1.1,
      baseY: SURFACE_Y + 1.35 + (i % 3) * 0.25,
    });
  }

  // Swimming Koi Fish inside Surface Reflection Pool
  const koiColors = [0xe86c2c, 0xf4e8d2, 0xf09638];
  for (let i = 0; i < 6; i++) {
    const kg = new THREE.Group();
    const kMat = new THREE.MeshStandardMaterial({ color: koiColors[i % koiColors.length], roughness: 0.32 });
    const kBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.26, 4, 8).rotateX(Math.PI / 2), kMat);
    kg.add(kBody);
    const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.12), kMat);
    tail.material = new THREE.MeshStandardMaterial({ color: koiColors[i % koiColors.length], side: THREE.DoubleSide });
    tail.rotation.y = Math.PI / 2;
    tail.position.z = -0.19;
    kg.add(tail);
    surfaceGroup.add(kg);
    wildlife.push({
      realm: 'surface',
      group: kg,
      kind: 'koi',
      tail,
      center: new THREE.Vector3(0, 0, 0),
      radius: 2.3 + (i % 3) * 1.1,
      speed: 0.42 + (i % 2) * 0.12,
      phase: i * 1.05,
      baseY: SURFACE_Y - 0.24,
    });
  }

  // 8 slender architectural crystalline frequency pylons around the courtyard perimeter
  const pylonGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.42, 0),
      new THREE.Vector2(0.32, 0.22),
      new THREE.Vector2(0.16, 0.48),
      new THREE.Vector2(0.11, 2.45),
      new THREE.Vector2(0.22, 2.65),
      new THREE.Vector2(0.14, 2.82),
      new THREE.Vector2(0.001, 2.82),
    ],
    24
  );
  const pylonTipGeo = new THREE.OctahedronGeometry(0.19, 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * 18.6;
    const pz = Math.sin(a) * 18.6;
    const pg = new THREE.Group();
    const base = new THREE.Mesh(pylonGeo, travertineMat);
    base.castShadow = true;
    base.receiveShadow = true;
    pg.add(base);
    const tip = new THREE.Mesh(
      pylonTipGeo,
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfce096 : 0x8ef0f8 })
    );
    tip.position.y = 3.12;
    pg.add(tip);
    const haloSp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: i % 2 === 0 ? 0xf7cf74 : 0x72e4f0,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    haloSp.position.y = 3.12;
    haloSp.scale.set(1.5, 1.5, 1);
    pg.add(haloSp);
    const filament = createLightShaft(0.04, 0.14, 18, i % 2 === 0 ? 0xf7cf74 : 0x72e4f0, 0.045);
    filament.position.y = 12.2;
    filament.renderOrder = 3;
    pg.add(filament);
    pg.position.set(px, SURFACE_Y, pz);
    surfaceGroup.add(pg);
  }


  // Main honed limestone courtyard annular deck (leaves center open for reflective pool!)
  const deckShape = new THREE.Shape();
  deckShape.absarc(0, 0, 19.2, 0, Math.PI * 2, false);
  const poolHole = new THREE.Path();
  poolHole.absarc(0, 0, 6.2, 0, Math.PI * 2, true);
  deckShape.holes.push(poolHole);

  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 4,
    curveSegments: 72,
  });
  deckGeo.rotateX(Math.PI / 2);
  // Remap UVs smoothly to 0..1 across the 38.4m courtyard disk so mosaic aligns perfectly
  const dPos = deckGeo.attributes.position;
  const dUv = deckGeo.attributes.uv;
  for (let i = 0; i < dPos.count; i++) {
    const ux = (dPos.getX(i) + 19.4) / 38.8;
    const uz = (dPos.getZ(i) + 19.4) / 38.8;
    dUv.setXY(i, ux, uz);
  }
  dUv.needsUpdate = true;
  const deck = new THREE.Mesh(deckGeo, courtyardFloorMat);
  deck.position.y = SURFACE_Y;
  deck.receiveShadow = true;
  surfaceGroup.add(deck);

  // Subtle brass inlaid trim rings on courtyard floor
  [6.36, 9.6, 13.8, 17.6].forEach((r, idx) => {
    const ringGeo = new THREE.TorusGeometry(r, idx === 1 ? 0.055 : 0.04, 14, 96);
    ringGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, brassMat);
    ring.position.y = SURFACE_Y + 0.032;
    ring.receiveShadow = true;
    surfaceGroup.add(ring);
  });

  // Outer stepped travertine perimeter terrace curb (3 smooth stepped tiers)
  for (let step = 0; step < 2; step++) {
    const r = 19.35 + step * 1.15;
    const stepGeo = new THREE.TorusGeometry(r, 0.36 - step * 0.06, 16, 84);
    stepGeo.rotateX(Math.PI / 2);
    stepGeo.scale(1, 0.55, 1);
    const stepMesh = new THREE.Mesh(stepGeo, travertineMat);
    stepMesh.position.y = SURFACE_Y - 0.12 - step * 0.16;
    stepMesh.receiveShadow = true;
    surfaceGroup.add(stepMesh);
  }

  // Central reflective courtyard pool basin + smooth sculpted travertine lip
  const poolRimGeo = new THREE.TorusGeometry(6.2, 0.34, 24, 96);
  poolRimGeo.rotateX(Math.PI / 2);
  poolRimGeo.scale(1, 0.45, 1);
  const poolRim = new THREE.Mesh(poolRimGeo, travertineMat);
  poolRim.position.y = SURFACE_Y + 0.08;
  poolRim.castShadow = true;
  poolRim.receiveShadow = true;
  surfaceGroup.add(poolRim);

  const poolBasinGeo = new THREE.CylinderGeometry(6.3, 5.6, 0.65, 64);
  const poolBasinMat = new THREE.MeshStandardMaterial({
    color: 0x385762,
    roughness: 0.35,
    metalness: 0.08,
  });
  const poolBasin = new THREE.Mesh(poolBasinGeo, poolBasinMat);
  poolBasin.position.y = SURFACE_Y - 0.55;
  poolBasin.receiveShadow = true;
  surfaceGroup.add(poolBasin);

  // Submerged brass sacred ring glowing gently under the courtyard water
  const subRingGeo = new THREE.TorusGeometry(3.2, 0.08, 16, 72);
  subRingGeo.rotateX(Math.PI / 2);
  const subRing = new THREE.Mesh(subRingGeo, brassMat);
  subRing.position.y = SURFACE_Y - 0.22;
  surfaceGroup.add(subRing);

  // Mirror-Dark Reflective Courtyard Water Surface (Video 2 look!)
  const sunDir = new THREE.Vector3(0.55, 0.42, -0.52).normalize();
  const surfaceWater = createWaterMaterial({
    shallowColor: 0x22687e,
    deepColor: 0x071824,
    skyColor: 0x7cb2e4,
    sunColor: 0xffe4a8,
    sunDir,
    rippleStrength: 0.72,
    opacity: 0.94,
  });
  waterUniforms.push(surfaceWater.uniforms);
  const poolWaterGeo = new THREE.CircleGeometry(6.16, 72);
  poolWaterGeo.rotateX(-Math.PI / 2);
  const poolWater = new THREE.Mesh(poolWaterGeo, surfaceWater.material);
  poolWater.position.y = SURFACE_Y - 0.09;
  poolWater.renderOrder = 2;
  surfaceGroup.add(poolWater);

  // Carved Classical Stone Balustrades framing the Reflecting Pool Rim (open cleanly at North/South causeway)
  surfaceGroup.add(
    createBalustradeArc({
      radius: 6.45,
      startAngle: -Math.PI * 0.4,
      endAngle: Math.PI * 0.4,
      balusterCount: 16,
      stoneMat: travertineMat,
      brassMat,
    })
  );
  surfaceGroup.add(
    createBalustradeArc({
      radius: 6.45,
      startAngle: Math.PI * 0.6,
      endAngle: Math.PI * 1.4,
      balusterCount: 16,
      stoneMat: travertineMat,
      brassMat,
    })
  );

  // Outer Terrace Stone Balustrade Segments framing the courtyard plaza (clear approach openings preserved)
  [
    [-Math.PI * 0.36, -Math.PI * 0.08],
    [Math.PI * 0.08, Math.PI * 0.36],
    [Math.PI * 0.64, Math.PI * 0.92],
    [Math.PI * 1.08, Math.PI * 1.36],
  ].forEach(([a0, a1]) => {
    surfaceGroup.add(
      createBalustradeArc({
        radius: 18.85,
        startAngle: a0,
        endAngle: a1,
        balusterCount: 12,
        stoneMat: limestoneMat,
        brassMat,
      })
    );
  });

  // Graceful rounded stepping-stone causeway across the pool (leading straight to Threshold Archway)
  const steppingGeo = new THREE.CylinderGeometry(1.12, 1.24, 0.24, 32);
  const stepPositions = [4.35, 1.85, -0.65, -3.15, -5.3];
  stepPositions.forEach((z, idx) => {
    const stone = new THREE.Mesh(steppingGeo, limestoneMat);
    stone.position.set(Math.sin(idx * 0.7) * 0.12, SURFACE_Y - 0.06, z);
    stone.scale.set(1.22, 1, 0.86);
    stone.castShadow = true;
    stone.receiveShadow = true;
    surfaceGroup.add(stone);

    const inlay = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.025, 12, 48).rotateX(Math.PI / 2),
      brassMat
    );
    inlay.position.set(stone.position.x, SURFACE_Y + 0.068, z);
    inlay.scale.set(1.22, 1, 0.86);
    surfaceGroup.add(inlay);
  });

  // Luminous Golden & Icy-Cyan Lotus Blossoms + Expanding Ripples across the Mirror Pool!
  const padGeo = new THREE.CircleGeometry(0.42, 18, 0.18, Math.PI * 1.82);
  padGeo.rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x265232, roughness: 0.56, side: THREE.DoubleSide });

  [
    [2.5, 2.3, 1.05, true],
    [-3.1, 1.9, 0.96, false],
    [3.8, -1.9, 1.12, false],
    [-2.8, -3.3, 0.92, true],
    [4.4, 0.8, 0.88, true],
    [-4.3, -0.9, 1.08, false],
    [1.9, -4.1, 0.98, true],
    [-1.7, 3.6, 0.94, false],
  ].forEach(([lx, lz, ls, isGold], idx) => {
    const x = lx as number;
    const z = lz as number;
    const s = ls as number;
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(x, SURFACE_Y - 0.075, z);
    pad.rotation.y = idx * 1.35;
    pad.scale.setScalar(s);
    pad.receiveShadow = true;
    surfaceGroup.add(pad);

    const lotus = createGlowingLotus({
      colorHex: isGold ? 0xffe49e : 0xaef6ff,
      emissiveHex: isGold ? 0xffbf4d : 0x52e2ff,
      textures,
      uniformsOut: propUniforms,
      phase: idx * 0.27,
      scale: s * 1.08,
      withRipple: true,
    });
    lotus.position.set(x, SURFACE_Y - 0.068, z);
    surfaceGroup.add(lotus);
  });

  // Curving Classical Colonnade (East & West arcs framing the sanctuary, never boxing it in!)
  const colGeo = createFlutedColumnGeometry(6.2, 0.36);
  const arcSegments = [
    { start: -Math.PI * 0.34, end: Math.PI * 0.34 },
    { start: Math.PI * 0.66, end: Math.PI * 1.34 },
  ];
  const colRadius = 15.2;
  arcSegments.forEach((seg) => {
    const count = 6;
    const archPts: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) {
      const a = seg.start + (seg.end - seg.start) * (i / (count - 1));
      const x = Math.cos(a) * colRadius;
      const z = Math.sin(a) * colRadius;
      const col = new THREE.Mesh(colGeo, i % 2 === 0 ? travertineMat : limestoneMat);
      col.position.set(x, SURFACE_Y, z);
      col.castShadow = true;
      col.receiveShadow = true;
      surfaceGroup.add(col);

      // Brass neck ring accent
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.032, 12, 28).rotateX(Math.PI / 2), brassMat);
      ring.position.set(x, SURFACE_Y + 5.45, z);
      surfaceGroup.add(ring);

      archPts.push(new THREE.Vector3(x, SURFACE_Y + 6.45, z));

      // Contact shadow beneath column base
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 1.9).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          map: textures.contactShadow,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        })
      );
      sh.position.set(x, SURFACE_Y + 0.025, z);
      surfaceGroup.add(sh);
    }
    // Sweeping continuous curved entablature beam crowning each colonnade arc
    const beamCurve = new THREE.CatmullRomCurve3(archPts);
    const cleanBeamGeo = new THREE.TubeGeometry(beamCurve, 44, 0.36, 18, false);
    const bPos = cleanBeamGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const py = bPos.getY(i);
      bPos.setY(i, SURFACE_Y + 6.45 + (py - (SURFACE_Y + 6.45)) * 0.68);
    }
    cleanBeamGeo.computeVertexNormals();
    const cleanBeam = new THREE.Mesh(cleanBeamGeo, travertineMat);
    cleanBeam.castShadow = true;
    cleanBeam.receiveShadow = true;
    surfaceGroup.add(cleanBeam);

    // Subtle brass cornice molding crowning the beam
    const crownPts = archPts.map((p) => new THREE.Vector3(p.x, p.y + 0.28, p.z));
    const crownGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crownPts), 44, 0.055, 12, false);
    const crown = new THREE.Mesh(crownGeo, brassMat);
    surfaceGroup.add(crown);
  });

  // Grand Carved Travertine Threshold Archway (z = ARCHWAY_Z = -9.6)
  const archGroup = new THREE.Group();
  archGroup.position.set(0, SURFACE_Y, ARCHWAY_Z);

  const outerArch = new THREE.Mesh(createArchFrameGeometry(3.85, 8.2, 2.38, 6.6, 1.45), travertineMat);
  outerArch.castShadow = true;
  outerArch.receiveShadow = true;
  archGroup.add(outerArch);

  const innerTrim = new THREE.Mesh(createArchFrameGeometry(2.54, 6.82, 2.32, 6.56, 1.62), brassMat);
  archGroup.add(innerTrim);

  // Crowned golden vesica piscis / harmonic halo perched above the archway keystone
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 16, 64), brassMat);
  haloRing.position.set(0, 8.95, 0);
  archGroup.add(haloRing);

  const haloOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 28, 28),
    new THREE.MeshBasicMaterial({ color: 0xfbe5a8 })
  );
  haloOrb.position.set(0, 8.95, 0);
  archGroup.add(haloOrb);

  // Shimmering Energy Veil inside the archway opening
  const veil = createVeilMaterial();
  const veilShape = new THREE.Shape();
  veilShape.moveTo(-2.35, 0);
  veilShape.lineTo(-2.35, 6.56 * 0.54);
  veilShape.bezierCurveTo(-2.35, 6.56 * 0.9, -2.35 * 0.36, 6.56, 0, 6.56);
  veilShape.bezierCurveTo(2.35 * 0.36, 6.56, 2.35, 6.56 * 0.9, 2.35, 6.56 * 0.54);
  veilShape.lineTo(2.35, 0);
  veilShape.closePath();
  const veilGeo = new THREE.ShapeGeometry(veilShape, 36);
  // Normalize UVs to 0..1 across archway opening
  const vp = veilGeo.attributes.position;
  const vuv = veilGeo.attributes.uv;
  for (let i = 0; i < vp.count; i++) {
    vuv.setXY(i, (vp.getX(i) + 2.35) / 4.7, vp.getY(i) / 6.56);
  }
  vuv.needsUpdate = true;
  const veilMesh = new THREE.Mesh(veilGeo, veil.material);
  veilMesh.position.z = 0.02;
  veilMesh.renderOrder = 3;
  archGroup.add(veilMesh);

  // Warm beckoning glow emanating from the archway threshold
  const archPortalLight = new THREE.PointLight(0x88dce2, 8.5, 22, 1.8);
  archPortalLight.position.set(0, 3.2, 0.8);
  archGroup.add(archPortalLight);

  // Warm Beeswax Candle Clusters flanking the Threshold Archway Piers
  [-3.2, 3.2].forEach((cx, ci) => {
    const pillarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.72, 16), travertineMat);
    pillarBase.position.set(cx, 0.36, 0.85);
    pillarBase.castShadow = true;
    archGroup.add(pillarBase);

    const candle = createCandleUnit({
      height: 0.34,
      brassMat,
      textures,
      uniformsOut: propUniforms,
      phase: ci * 1.8,
      addPointLight: true,
      lightIntensity: 4.5,
      lightDistance: 10,
      scale: 1.45,
    });
    candle.position.set(cx, 0.72, 0.85);
    archGroup.add(candle);
  });

  surfaceGroup.add(archGroup);

  // Multi-Species Organic Mediterranean & Botanical Trees (never identical clones)
  const treeCoords: Array<[number, number, number, TreeSpecies]> = [
    [-16.8, -12.5, 1.15, 'olive'],
    [-19.2, -3.5, 1.05, 'cypress'],
    [-17.4, 10.6, 1.18, 'willow'],
    [-9.5, 17.8, 0.95, 'blossom'],
    [10.2, 17.4, 1.12, 'olive'],
    [17.6, 10.2, 1.06, 'blossom'],
    [19.4, -4.2, 1.2, 'cypress'],
    [16.2, -13.2, 1.08, 'willow'],
    [-7.8, -18.2, 1.25, 'cypress'],
    [7.8, -18.2, 1.22, 'cypress'],
    [-25.5, -18, 1.35, 'olive'],
    [25.2, -16.5, 1.3, 'willow'],
    [-24.0, 14.5, 1.28, 'olive'],
    [23.5, 15.0, 1.24, 'blossom'],
  ];
  treeCoords.forEach(([x, z, s, species], idx) => {
    const tree = createOrganicTree(barkMat, leafMat, idx * 7 + 5, s, species);
    tree.position.set(x, SURFACE_Y - 0.1, z);
    tree.rotation.y = idx * 1.17;
    surfaceGroup.add(tree);
  });

  // Sculpted stone urn planters with layered botanical olive shrubs
  const planterPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.55, 0),
    new THREE.Vector2(0.45, 0.25),
    new THREE.Vector2(0.68, 0.65),
    new THREE.Vector2(0.76, 0.85),
    new THREE.Vector2(0.64, 0.92),
    new THREE.Vector2(0.52, 0.72),
    new THREE.Vector2(0.001, 0.72),
  ];
  const planterGeo = new THREE.LatheGeometry(planterPts, 28);
  const shrubCardGeo = new THREE.PlaneGeometry(0.92, 0.92);
  [
    [-4.2, 10.6],
    [4.2, 10.6],
    [-4.6, -7.8],
    [4.6, -7.8],
  ].forEach(([px, pz], uIdx) => {
    const p = new THREE.Group();
    const urn = new THREE.Mesh(planterGeo, travertineMat);
    urn.castShadow = true;
    urn.receiveShadow = true;
    p.add(urn);
    for (let s = 0; s < 5; s++) {
      const card = new THREE.Mesh(shrubCardGeo, leafMat);
      const a = (s / 5) * Math.PI * 2 + uIdx * 0.4;
      card.position.set(Math.cos(a) * 0.16, 1.06, Math.sin(a) * 0.16);
      card.rotation.set((s % 2 === 0 ? 1 : -1) * 0.25, a, 0.15);
      card.castShadow = true;
      p.add(card);
    }
    p.position.set(px, SURFACE_Y, pz);
    surfaceGroup.add(p);
  });

  // Curved sculptural stone benches resting along the outer courtyard
  const benchGeo = new THREE.CapsuleGeometry(0.32, 2.2, 12, 24);
  benchGeo.rotateZ(Math.PI / 2);
  benchGeo.scale(1, 0.52, 1.25);
  [
    { x: -11.4, z: 8.8, rot: 0.65 },
    { x: 11.4, z: 8.8, rot: -0.65 },
  ].forEach(({ x, z, rot }) => {
    const bg = new THREE.Group();
    const seat = new THREE.Mesh(benchGeo, limestoneMat);
    seat.position.y = 0.56;
    seat.castShadow = true;
    seat.receiveShadow = true;
    bg.add(seat);
    [-0.95, 0.95].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.5, 20), travertineMat);
      leg.position.set(lx, 0.25, 0);
      leg.castShadow = true;
      bg.add(leg);
    });
    bg.position.set(x, SURFACE_Y, z);
    bg.rotation.y = rot;
    surfaceGroup.add(bg);
  });

  // =========================================================================
  // 1C. TRIBAL COUNCIL CAMPFIRE CIRCLE (Interactive Sit-Around-Fire Hearth)
  // =========================================================================
  const campfireGroup = new THREE.Group();
  campfireGroup.position.set(CAMPFIRE_POS[0], SURFACE_Y, CAMPFIRE_POS[2]);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x736c63,
    map: textures.travertineMap,
    normalMap: textures.travertineNormal,
    roughness: 0.88,
  });
  const charredLogMat = new THREE.MeshStandardMaterial({
    color: 0x3b281c,
    map: textures.woodPlankMap,
    normalMap: textures.woodPlankNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.9,
  });
  const cedarSeatMat = new THREE.MeshStandardMaterial({
    color: 0x754e30,
    map: textures.woodPlankMap,
    normalMap: textures.woodPlankNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.78,
  });

  // 14 Sculpted Organic River Boulders circling the Hearth Pit (smooth harmonic displaced spheres)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const boulderGeo = new THREE.SphereGeometry(0.24 + (i % 3) * 0.04, 18, 14);
    const bp = boulderGeo.attributes.position;
    for (let k = 0; k < bp.count; k++) {
      const vx = bp.getX(k);
      const vy = bp.getY(k);
      const vz = bp.getZ(k);
      const disp = 1 + 0.14 * Math.sin(vx * 9 + i) * Math.cos(vz * 8 + i * 1.7) + 0.08 * Math.sin(vy * 11);
      bp.setXYZ(k, vx * disp, vy * disp * 0.65, vz * disp * 0.92);
    }
    boulderGeo.computeVertexNormals();
    const stone = new THREE.Mesh(boulderGeo, stoneMat);
    stone.position.set(Math.cos(a) * 1.04, 0.1, Math.sin(a) * 1.04);
    stone.rotation.set(i * 0.25, a, 0.08);
    stone.castShadow = true;
    stone.receiveShadow = true;
    campfireGroup.add(stone);
  }

  // Glowing Ember Coal Bed
  const coalBed = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({
      color: 0x361206,
      emissive: 0xff5a18,
      emissiveIntensity: 1.5,
      roughness: 0.85,
    })
  );
  coalBed.scale.set(1.15, 0.32, 1.15);
  coalBed.position.y = 0.04;
  campfireGroup.add(coalBed);

  // Crossed Teepee Firewood Logs
  for (let l = 0; l < 5; l++) {
    const la = (l / 5) * Math.PI * 2 + 0.2;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.45, 12), charredLogMat);
    log.position.set(Math.cos(la) * 0.28, 0.36, Math.sin(la) * 0.28);
    log.rotation.z = Math.cos(la) * 0.62;
    log.rotation.x = -Math.sin(la) * 0.62;
    log.castShadow = true;
    campfireGroup.add(log);
  }

  // Custom Animated GLSL Campfire Flame Shader (3 intersecting planes)
  const campfireUniforms = { uTime: { value: 0 } };
  const flameMat = new THREE.ShaderMaterial({
    uniforms: campfireUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float sway = sin(uTime * 5.2 + uv.y * 5.0 + pos.x * 2.5) * 0.16 * uv.y;
        pos.x += sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      void main() {
        vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y);
        float n1 = noise(vec2(p.x * 3.5, vUv.y * 4.2 - uTime * 3.8));
        float n2 = noise(vec2(p.x * 6.5 + 3.1, vUv.y * 7.5 - uTime * 5.4));
        float turb = n1 * 0.65 + n2 * 0.35;
        float shape = (1.0 - vUv.y) * 0.72 - abs(p.x) * (1.15 + vUv.y * 0.55) + turb * 0.42;
        float alpha = smoothstep(0.05, 0.42, shape) * smoothstep(1.0, 0.68, vUv.y);
        vec3 outerOrange = vec3(1.0, 0.36, 0.06);
        vec3 midGold = vec3(1.0, 0.74, 0.22);
        vec3 coreWhite = vec3(1.0, 0.96, 0.76);
        vec3 col = mix(outerOrange, midGold, smoothstep(0.15, 0.48, shape));
        col = mix(col, coreWhite, smoothstep(0.45, 0.78, shape) * (1.0 - vUv.y * 0.6));
        gl_FragColor = vec4(col * 1.35, clamp(alpha, 0.0, 0.92));
      }
    `,
  });
  const flamePlaneGeo = new THREE.PlaneGeometry(1.15, 1.55, 8, 12);
  [0, Math.PI / 3, (Math.PI * 2) / 3].forEach((ry) => {
    const fMesh = new THREE.Mesh(flamePlaneGeo, flameMat);
    fMesh.position.y = 0.78;
    fMesh.rotation.y = ry;
    fMesh.renderOrder = 4;
    campfireGroup.add(fMesh);
  });

  const campfireLight = new THREE.PointLight(0xff8c38, 10.5, 18, 1.6);
  campfireLight.position.set(0, 1.25, 0);
  campfireGroup.add(campfireLight);
  surfaceGroup.add(campfireGroup);

  // Sculpted Split-Timber Hearth Benches (bark cradle + real oak plank seat + notched legs)
  const plankSeatGeo = new THREE.BoxGeometry(1.75, 0.09, 0.48, 8, 1, 4);
  const cradleLogGeo = new THREE.CylinderGeometry(0.18, 0.19, 1.68, 16, 1, false, 0, Math.PI);
  cradleLogGeo.rotateZ(Math.PI / 2);
  const placeLogSeat = (wx: number, wz: number) => {
    const lg = new THREE.Group();
    const plankTop = new THREE.Mesh(plankSeatGeo, cedarSeatMat);
    plankTop.position.y = 0.36;
    plankTop.castShadow = true;
    plankTop.receiveShadow = true;
    lg.add(plankTop);

    const underside = new THREE.Mesh(cradleLogGeo, barkMat);
    underside.position.y = 0.315;
    underside.rotation.x = Math.PI;
    underside.castShadow = true;
    lg.add(underside);

    [-0.64, 0.64].forEach((sx) => {
      const chock = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.24, 14), barkMat);
      chock.position.set(sx, 0.12, 0);
      chock.castShadow = true;
      chock.receiveShadow = true;
      lg.add(chock);
    });

    lg.position.set(wx, SURFACE_Y, wz);
    lg.lookAt(CAMPFIRE_POS[0], SURFACE_Y, CAMPFIRE_POS[2]);
    surfaceGroup.add(lg);
  };
  placeLogSeat(CAMPFIRE_SEAT_POS[0], CAMPFIRE_SEAT_POS[2]);
  placeLogSeat(CAMPFIRE_POS[0] - 0.9, CAMPFIRE_POS[2] + 2.25);
  placeLogSeat(CAMPFIRE_POS[0] + 0.75, CAMPFIRE_POS[2] - 2.3);

  // =========================================================================
  // 1D. CHRONOS TIME MACHINE GATE & SUMMONABLE VISITOR (Surface Courtyard)
  // =========================================================================
  const timeGateGroup = new THREE.Group();
  timeGateGroup.position.set(TIME_MACHINE_POS[0], SURFACE_Y, TIME_MACHINE_POS[2]);

  const timeBase = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(1.42, 0),
        new THREE.Vector2(1.32, 0.16),
        new THREE.Vector2(1.06, 0.32),
        new THREE.Vector2(0.95, 0.44),
        new THREE.Vector2(0.001, 0.44),
      ],
      32
    ),
    travertineMat
  );
  timeBase.castShadow = true;
  timeBase.receiveShadow = true;
  timeGateGroup.add(timeBase);

  const timeTimberCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.98, 0.085, 16, 48).rotateX(Math.PI / 2),
    cedarSeatMat
  );
  timeTimberCollar.position.y = 0.42;
  timeGateGroup.add(timeTimberCollar);

  const timePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.92, 24), travertineMat);
  timePedestal.position.y = 0.88;
  timePedestal.castShadow = true;
  timeGateGroup.add(timePedestal);

  const timeMachineRings: THREE.Mesh[] = [];
  const outerChrono = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.055, 16, 72), brassMat);
  outerChrono.position.y = 2.05;
  timeGateGroup.add(outerChrono);
  timeMachineRings.push(outerChrono);

  const midChrono = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.042, 16, 64), brassMat);
  midChrono.position.y = 2.05;
  midChrono.rotation.y = Math.PI * 0.35;
  timeGateGroup.add(midChrono);
  timeMachineRings.push(midChrono);

  const innerChrono = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.032, 14, 56), brassMat);
  innerChrono.position.y = 2.05;
  innerChrono.rotation.x = Math.PI * 0.25;
  timeGateGroup.add(innerChrono);
  timeMachineRings.push(innerChrono);

  const timeMachineCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 3),
    new THREE.MeshPhysicalMaterial({
      color: 0x74e8f5,
      emissive: 0x3ec8dc,
      emissiveIntensity: 0.95,
      roughness: 0.08,
      metalness: 0.14,
      clearcoat: 1.0,
    })
  );
  timeMachineCore.position.y = 2.05;
  timeGateGroup.add(timeMachineCore);

  const timeHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: 0x74e8f5,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  timeHalo.position.y = 2.05;
  timeHalo.scale.set(2.4, 2.4, 1);
  timeGateGroup.add(timeHalo);

  const timeMachineHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  timeMachineHitMesh.position.y = 1.65;
  timeMachineHitMesh.userData = { timeMachine: true };
  timeMachineHitMesh.layers.set(1);
  timeGateGroup.add(timeMachineHitMesh);

  surfaceGroup.add(timeGateGroup);

  const timeGuest = createDynamicTimeGuestVisual(textures);
  timeGuest.group.position.set(TIME_MACHINE_POS[0] - 2.1, SURFACE_Y, TIME_MACHINE_POS[2] + 0.95);
  timeGuest.group.rotation.y = 0.35;
  surfaceGroup.add(timeGuest.group);

  const surfaceDust = createFloatingDust(
    55,
    18,
    0.8,
    8.5,
    [0xffe8a6, 0xf2cb7c],
    textures.glowSprite,
    0.09,
    0.25
  );
  surfaceGroup.add(surfaceDust);

  // =========================================================================
  // 1E. THE FOUR GREAT MONUMENTAL GATES (Sentinels, Leviathans, Summers, Tigers)
  // =========================================================================
  const cinnabarMat = new THREE.MeshPhysicalMaterial({
    color: 0x8d2b22,
    map: textures.travertineMap,
    normalMap: textures.travertineNormal,
    roughness: 0.42,
    metalness: 0.06,
    clearcoat: 0.48,
    clearcoatRoughness: 0.28,
  });
  const obsidianMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.obsidianMarbleMap,
    normalMap: textures.obsidianMarbleNormal,
    roughnessMap: textures.obsidianMarbleRoughness,
    roughness: 0.24,
    metalness: 0.32,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });
  const marbleGateMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbf7f0,
    map: textures.limestoneMap,
    normalMap: textures.limestoneNormal,
    roughnessMap: textures.limestoneRoughness,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.28,
    clearcoatRoughness: 0.32,
  });

  // Shared classical sculpted column LatheGeometry (flared plinth → entasis shaft → astragal → echinus)
  const gateColProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.92, 0.0),
    new THREE.Vector2(0.92, 0.34),
    new THREE.Vector2(0.82, 0.46),
    new THREE.Vector2(0.76, 0.72),
    new THREE.Vector2(0.68, 0.88),
    new THREE.Vector2(0.71, 3.2),
    new THREE.Vector2(0.62, 6.4),
    new THREE.Vector2(0.56, 7.6),
    new THREE.Vector2(0.66, 7.82),
    new THREE.Vector2(0.58, 7.98),
    new THREE.Vector2(0.84, 8.22),
    new THREE.Vector2(0.96, 8.5),
    new THREE.Vector2(0.0, 8.5),
  ];
  const gateSculptedColGeo = new THREE.LatheGeometry(gateColProfile, 32);

  // Shared stepped monumental podium helper
  const buildSteppedGateBase = (primaryMat: THREE.Material, inlayMat: THREE.Material) => {
    const baseGrp = new THREE.Group();
    const low = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.38, 5.0), primaryMat);
    low.position.y = 0.19;
    low.castShadow = true;
    low.receiveShadow = true;
    baseGrp.add(low);

    const mid = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.32, 3.9), inlayMat);
    mid.position.y = 0.54;
    mid.castShadow = true;
    mid.receiveShadow = true;
    baseGrp.add(mid);

    const top = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.18, 3.2), primaryMat);
    top.position.y = 0.79;
    top.castShadow = true;
    top.receiveShadow = true;
    baseGrp.add(top);

    const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(11.72, 0.06, 4.02), brassMat);
    brassTrim.position.y = 0.69;
    baseGrp.add(brassTrim);
    return baseGrp;
  };

  // Shared bronze ceremonial brazier helper
  const buildGateBrazier = (glowColor: number, x: number, z: number) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(x, 0, z);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.1, 16), obsidianMat);
    ped.position.y = 0.55;
    ped.castShadow = true;
    bGrp.add(ped);
    const bowlProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.18, 0.05),
      new THREE.Vector2(0.42, 0.28),
      new THREE.Vector2(0.48, 0.42),
      new THREE.Vector2(0.40, 0.42),
      new THREE.Vector2(0.28, 0.22),
      new THREE.Vector2(0.0, 0.18),
    ];
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlProfile, 24), brassMat);
    bowl.position.y = 1.08;
    bGrp.add(bowl);
    const ember = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 1),
      new THREE.MeshStandardMaterial({
        color: glowColor,
        emissive: glowColor,
        emissiveIntensity: 2.2,
        roughness: 0.2,
      })
    );
    ember.position.y = 1.56;
    bGrp.add(ember);
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: glowColor,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    glow.position.y = 1.62;
    glow.scale.set(2.2, 2.2, 1);
    bGrp.add(glow);
    return bGrp;
  };

  // Shared entablature with cornice & gold frieze inlay
  const buildEntablature = (primaryMat: THREE.Material, accentMat: THREE.Material, glowColor: number) => {
    const eGrp = new THREE.Group();
    eGrp.position.y = 9.15;
    const architrave = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.46, 1.95), primaryMat);
    architrave.position.y = 0.0;
    architrave.castShadow = true;
    architrave.receiveShadow = true;
    eGrp.add(architrave);

    const frieze = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.68, 1.68), accentMat);
    frieze.position.y = 0.56;
    frieze.castShadow = true;
    eGrp.add(frieze);

    const glowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.07, 1.74),
      new THREE.MeshStandardMaterial({
        color: glowColor,
        emissive: glowColor,
        emissiveIntensity: 1.75,
        roughness: 0.15,
      })
    );
    glowStrip.position.y = 0.56;
    eGrp.add(glowStrip);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.34, 2.38), primaryMat);
    cornice.position.y = 1.07;
    cornice.castShadow = true;
    eGrp.add(cornice);

    const crestRim = new THREE.Mesh(new THREE.BoxGeometry(10.95, 0.08, 2.48), brassMat);
    crestRim.position.y = 1.24;
    eGrp.add(crestRim);
    return eGrp;
  };

  // 1. THE SENTINELS GATE (East: [42, SURFACE_Y, 0], yaw = -Math.PI / 2)
  const sentinelsGate = new THREE.Group();
  sentinelsGate.position.set(42, SURFACE_Y, 0);
  sentinelsGate.rotation.y = -Math.PI / 2;
  sentinelsGate.add(buildSteppedGateBase(limestoneMat, obsidianMat));

  [-3.8, 3.8].forEach((px) => {
    const col = new THREE.Mesh(gateSculptedColGeo, limestoneMat);
    col.position.set(px, 0.88, 0);
    col.castShadow = true;
    col.receiveShadow = true;
    sentinelsGate.add(col);

    [1.65, 5.1, 8.65].forEach((ry) => {
      const bRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.055, 14, 32).rotateX(Math.PI / 2), brassMat);
      bRing.position.set(px, ry, 0);
      sentinelsGate.add(bRing);
    });
  });

  sentinelsGate.add(buildEntablature(limestoneMat, obsidianMat, 0xf2c875));
  sentinelsGate.add(buildGateBrazier(0xffcb66, -2.55, 2.35));
  sentinelsGate.add(buildGateBrazier(0xffcb66, 2.55, 2.35));

  const sEmblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.09, 16, 40), brassMat);
  sEmblemRing.position.set(0, 9.7, 0.92);
  sentinelsGate.add(sEmblemRing);
  const sBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.50, 2), amberCrystalMat);
  sBeacon.position.set(0, 11.15, 0);
  sentinelsGate.add(sBeacon);

  // Sculpted armored sentinel statues flanking the approach
  [-5.6, 5.6].forEach((sx) => {
    const sPed = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.55, 1.45), obsidianMat);
    sPed.position.set(sx, 0.78, 1.45);
    sPed.castShadow = true;
    sentinelsGate.add(sPed);

    const sCap = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 1.62), brassMat);
    sCap.position.set(sx, 1.58, 1.45);
    sentinelsGate.add(sCap);

    const robeProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.46, 0.0),
      new THREE.Vector2(0.42, 0.85),
      new THREE.Vector2(0.32, 1.45),
      new THREE.Vector2(0.38, 1.92),
      new THREE.Vector2(0.24, 2.08),
      new THREE.Vector2(0.0, 2.12),
    ];
    const sBody = new THREE.Mesh(new THREE.LatheGeometry(robeProfile, 24), marbleGateMat);
    sBody.position.set(sx, 1.64, 1.45);
    sBody.castShadow = true;
    sentinelsGate.add(sBody);

    const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), brassMat);
    pauldronL.position.set(sx - 0.36, 3.45, 1.45);
    pauldronL.scale.set(1.0, 0.72, 1.0);
    sentinelsGate.add(pauldronL);
    const pauldronR = pauldronL.clone();
    pauldronR.position.x = sx + 0.36;
    sentinelsGate.add(pauldronR);

    const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), brassMat);
    sHead.position.set(sx, 3.92, 1.45);
    sentinelsGate.add(sHead);
    const sCrest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.44), obsidianMat);
    sCrest.position.set(sx, 4.18, 1.45);
    sentinelsGate.add(sCrest);

    const sStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 4.1, 14), brassMat);
    sStaff.position.set(sx + (sx > 0 ? -0.42 : 0.42), 3.68, 1.65);
    sentinelsGate.add(sStaff);
  });
  surfaceGroup.add(sentinelsGate);

  // 2. LEVIATHANS GATE (North: [0, SURFACE_Y, -42], yaw = 0)
  const leviathansGate = new THREE.Group();
  leviathansGate.position.set(0, SURFACE_Y, -42);
  leviathansGate.rotation.y = 0;
  leviathansGate.add(buildSteppedGateBase(obsidianMat, cavernWallMat));

  [-3.8, 3.8].forEach((px) => {
    const col = new THREE.Mesh(gateSculptedColGeo, obsidianMat);
    col.position.set(px, 0.88, 0);
    col.castShadow = true;
    col.receiveShadow = true;
    leviathansGate.add(col);

    [1.65, 5.1, 8.65].forEach((ry) => {
      const waveRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.06, 14, 32).rotateX(Math.PI / 2), brassMat);
      waveRing.position.set(px, ry, 0);
      leviathansGate.add(waveRing);
    });

    // Twin sculpted sweeping Leviathan bronze crests
    const sHorn = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.13, 14, 32, Math.PI * 0.88), brassMat);
    sHorn.position.set(px + (px > 0 ? 1.05 : -1.05), 10.65, 0);
    sHorn.rotation.z = px > 0 ? -0.55 : 0.55;
    leviathansGate.add(sHorn);
  });

  leviathansGate.add(buildEntablature(cavernWallMat, obsidianMat, 0x5adbe6));
  leviathansGate.add(buildGateBrazier(0x5adbe6, -2.55, 2.35));
  leviathansGate.add(buildGateBrazier(0x5adbe6, 2.55, 2.35));

  const lBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 2), cyanCrystalMat);
  lBeacon.position.set(0, 11.2, 0);
  leviathansGate.add(lBeacon);
  const lHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: 0x5adbe6,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  lHalo.position.set(0, 11.2, 0);
  lHalo.scale.set(4.0, 4.0, 1);
  leviathansGate.add(lHalo);
  surfaceGroup.add(leviathansGate);

  // 3. SUMMERS GATE (South: [0, SURFACE_Y, 42], yaw = Math.PI)
  const summersGate = new THREE.Group();
  summersGate.position.set(0, SURFACE_Y, 42);
  summersGate.rotation.y = Math.PI;
  summersGate.add(buildSteppedGateBase(marbleGateMat, limestoneMat));

  [-3.8, 3.8].forEach((px) => {
    const col = new THREE.Mesh(gateSculptedColGeo, marbleGateMat);
    col.position.set(px, 0.88, 0);
    col.castShadow = true;
    col.receiveShadow = true;
    summersGate.add(col);

    [1.65, 5.1, 8.65].forEach((ry) => {
      const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.055, 14, 32).rotateX(Math.PI / 2), brassMat);
      goldRing.position.set(px, ry, 0);
      summersGate.add(goldRing);
    });
  });

  summersGate.add(buildEntablature(marbleGateMat, travertineMat, 0xffd982));
  summersGate.add(buildGateBrazier(0xffd378, -2.55, 2.35));
  summersGate.add(buildGateBrazier(0xffd378, 2.55, 2.35));

  // Radiating gilded solar corona crest above Summers Gate
  const sunCrest = new THREE.Group();
  sunCrest.position.set(0, 10.75, 0);
  const coronaRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.08, 16, 48), brassMat);
  sunCrest.add(coronaRing);
  for (let r = 0; r < 18; r++) {
    const rAng = (r / 17) * Math.PI - Math.PI / 2;
    const isMajor = r % 2 === 0;
    const ray = new THREE.Mesh(new THREE.ConeGeometry(isMajor ? 0.08 : 0.05, isMajor ? 1.85 : 1.15, 8), brassMat);
    const rad = isMajor ? 1.72 : 1.38;
    ray.position.set(Math.sin(rAng) * rad, Math.cos(rAng) * rad, 0);
    ray.rotation.z = -rAng;
    sunCrest.add(ray);
  }
  summersGate.add(sunCrest);
  const sumBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 2), amberCrystalMat);
  sumBeacon.position.set(0, 10.75, 0);
  summersGate.add(sumBeacon);
  surfaceGroup.add(summersGate);

  // 4. TIGERS GATE (West: [-42, SURFACE_Y, 0], yaw = Math.PI / 2)
  const tigersGate = new THREE.Group();
  tigersGate.position.set(-42, SURFACE_Y, 0);
  tigersGate.rotation.y = Math.PI / 2;
  tigersGate.add(buildSteppedGateBase(obsidianMat, cinnabarMat));

  [-3.8, 3.8].forEach((px) => {
    const col = new THREE.Mesh(gateSculptedColGeo, cinnabarMat);
    col.position.set(px, 0.88, 0);
    col.castShadow = true;
    col.receiveShadow = true;
    tigersGate.add(col);

    [1.65, 5.1, 8.65].forEach((ry) => {
      const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 14, 32).rotateX(Math.PI / 2), brassMat);
      oRing.position.set(px, ry, 0);
      tigersGate.add(oRing);
    });
  });

  // Layered lacquered pagoda roof eaves with upturned bronze finials
  const roofLow = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.48, 2.55), cinnabarMat);
  roofLow.position.y = 9.55;
  roofLow.castShadow = true;
  tigersGate.add(roofLow);

  const roofMid = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.24, 2.85), obsidianMat);
  roofMid.position.y = 9.92;
  roofMid.castShadow = true;
  tigersGate.add(roofMid);

  const roofTop = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.34, 3.1), cinnabarMat);
  roofTop.position.y = 10.22;
  roofTop.castShadow = true;
  tigersGate.add(roofTop);

  [-6.2, 6.2].forEach((rx) => {
    const horn = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.085, 12, 24, Math.PI * 0.65), brassMat);
    horn.position.set(rx, 10.65, 0);
    horn.rotation.z = rx > 0 ? -0.35 : Math.PI - 0.35;
    tigersGate.add(horn);
  });

  tigersGate.add(buildGateBrazier(0xe8643c, -2.55, 2.35));
  tigersGate.add(buildGateBrazier(0xe8643c, 2.55, 2.35));

  // Sculpted crouching guardian tiger statues flanking the approach
  [-5.6, 5.6].forEach((tx) => {
    const tigPed = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.25, 2.0), obsidianMat);
    tigPed.position.set(tx, 0.62, 1.45);
    tigPed.castShadow = true;
    tigersGate.add(tigPed);

    const tigCap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 2.15), brassMat);
    tigCap.position.set(tx, 1.28, 1.45);
    tigersGate.add(tigCap);

    // Sculpted arched feline spine via TubeGeometry
    const spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tx, 1.62, 0.72),
      new THREE.Vector3(tx, 1.88, 1.38),
      new THREE.Vector3(tx, 1.98, 1.95),
    ]);
    const tigSpine = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 18, 0.34, 14, false), cinnabarMat);
    tigSpine.castShadow = true;
    tigersGate.add(tigSpine);

    const tigTailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tx, 1.56, 0.62),
      new THREE.Vector3(tx + (tx > 0 ? 0.25 : -0.25), 1.88, 0.42),
      new THREE.Vector3(tx + (tx > 0 ? 0.1 : -0.1), 2.32, 0.56),
    ]);
    tigersGate.add(new THREE.Mesh(new THREE.TubeGeometry(tigTailCurve, 12, 0.06, 8, false), brassMat));

    const tigHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), obsidianMat);
    tigHead.position.set(tx, 2.08, 2.18);
    tigHead.scale.set(1.0, 0.92, 1.18);
    tigHead.castShadow = true;
    tigersGate.add(tigHead);

    [-0.18, 0.18].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), brassMat);
      ear.position.set(tx + ex, 2.38, 2.1);
      tigersGate.add(ear);
    });
  });

  const tigBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.50, 2),
    new THREE.MeshPhysicalMaterial({
      color: 0xe65538,
      emissive: 0xd63518,
      emissiveIntensity: 1.65,
      roughness: 0.1,
      metalness: 0.2,
      clearcoat: 1.0,
    })
  );
  tigBeacon.position.set(0, 11.2, 0);
  tigersGate.add(tigBeacon);
  surfaceGroup.add(tigersGate);

  // =========================================================================
  // 2. SEAMLESS DESCENT / ASCENT PASSAGE (Connecting Archway y=0 → Hidden y=-18)
  // =========================================================================
  const rampCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, SURFACE_Y - 0.12, ARCHWAY_Z - 0.4),
    new THREE.Vector3(0, -4.5, ARCHWAY_Z - 7.8),
    new THREE.Vector3(0, -11.5, ARCHWAY_Z - 12.2),
    new THREE.Vector3(0, HIDDEN_Y + 0.04, ARCHWAY_Z - 6.8),
  ]);
  const rampGeo = new THREE.TubeGeometry(rampCurve, 44, 2.25, 20, false);
  const rPos = rampGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    // Flatten tunnel gently into an inviting arched corridor
    const py = rPos.getY(i);
    const px = rPos.getX(i);
    if (px !== 0) {
      rPos.setX(i, px * 1.15);
    }
    rPos.setY(i, py);
  }
  rampGeo.computeVertexNormals();
  const rampShellMat = new THREE.MeshStandardMaterial({
    color: 0x3b485c,
    map: textures.cavernWallMap,
    normalMap: textures.cavernWallNormal,
    roughness: 0.58,
    metalness: 0.12,
    side: THREE.BackSide,
  });
  const rampTunnel = new THREE.Mesh(rampGeo, rampShellMat);
  passageGroup.add(rampTunnel);

  // Glowing golden rib arches guiding descent
  for (let i = 1; i <= 7; i++) {
    const t = i / 8;
    const pt = rampCurve.getPoint(t);
    const tan = rampCurve.getTangent(t);
    const rib = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.045, 12, 40), brassMat);
    rib.position.copy(pt);
    rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
    passageGroup.add(rib);
  }

  // =========================================================================
  // 3. THE HIDDEN LAYER — Luminous Subterranean Sanctuary (y = -18)
  // =========================================================================
  // Expansive sculpted dome cavern (smooth high-segment organic stone ribs)
  const domeGeo = new THREE.SphereGeometry(32, 64, 36, 0, Math.PI * 2, 0, Math.PI * 0.56);
  domeGeo.scale(1.06, 0.72, 1.06);
  const dp = domeGeo.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const vx = dp.getX(i);
    const vy = dp.getY(i);
    const vz = dp.getZ(i);
    const ang = Math.atan2(vz, vx);
    // Smooth organic scalloped limestone ribs curving skyward to the central oculus
    const flutes = Math.sin(ang * 12) * 0.85 * Math.cos((vy / 23) * Math.PI * 0.45);
    const gentle = Math.sin(vx * 0.21 + vy * 0.28) * Math.cos(vz * 0.19) * 0.65;
    const radialScale = 1 + (flutes + gentle) / 34;
    dp.setX(i, vx * radialScale);
    dp.setZ(i, vz * radialScale);
  }
  domeGeo.computeVertexNormals();
  const cavernDome = new THREE.Mesh(domeGeo, cavernWallMat);
  cavernDome.position.set(0, HIDDEN_Y - 1.2, 0);
  hiddenGroup.add(cavernDome);

  // Wet Basalt Cavern Base & Stepped Terraced Ledges around the Luminous Spring (Video 1!)
  const cavernBaseGeo = new THREE.CircleGeometry(96, 84);
  cavernBaseGeo.rotateX(-Math.PI / 2);
  const cavernBaseMat = new THREE.MeshPhysicalMaterial({
    color: 0x151d2b,
    map: textures.cavernWallMap,
    normalMap: textures.cavernWallNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.cavernWallRoughness,
    roughness: 0.34,
    metalness: 0.18,
    clearcoat: 0.46,
    clearcoatRoughness: 0.22,
  });
  const cavernBase = new THREE.Mesh(cavernBaseGeo, cavernBaseMat);
  cavernBase.position.y = HIDDEN_Y - 0.52;
  cavernBase.receiveShadow = true;
  hiddenGroup.add(cavernBase);

  // Carved Wet Basalt Stepped Terraces & Stone Ledges emerging along the pool shoreline
  for (let tier = 0; tier < 3; tier++) {
    const rIn = 15.2 + tier * 2.4;
    const rOut = rIn + 2.55;
    const ledgeShape = new THREE.Shape();
    ledgeShape.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    const innerHole = new THREE.Path();
    innerHole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
    ledgeShape.holes.push(innerHole);
    const ledgeGeo = new THREE.ExtrudeGeometry(ledgeShape, {
      depth: 0.42 + tier * 0.38,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 2,
      curveSegments: 48,
    });
    ledgeGeo.rotateX(Math.PI / 2);
    const ledge = new THREE.Mesh(ledgeGeo, cavernBaseMat);
    ledge.position.y = HIDDEN_Y - 0.12 + tier * 0.34;
    ledge.receiveShadow = true;
    hiddenGroup.add(ledge);
  }

  // Luminous Turquoise Underground Spring Water Ring with Bright Caustics (Video 1!)
  const hiddenWater = createWaterMaterial({
    shallowColor: 0x6ef6ff,
    deepColor: 0x0a3b54,
    skyColor: 0x52c8e8,
    sunColor: 0xaef8ff,
    sunDir: new THREE.Vector3(0, 1, 0),
    rippleStrength: 0.85,
    opacity: 0.92,
  });
  waterUniforms.push(hiddenWater.uniforms);
  const springGeo = new THREE.CircleGeometry(29.5, 72);
  springGeo.rotateX(-Math.PI / 2);
  const springMesh = new THREE.Mesh(springGeo, hiddenWater.material);
  springMesh.position.y = HIDDEN_Y - 0.22;
  springMesh.renderOrder = 2;
  hiddenGroup.add(springMesh);

  // Recessed Arched Glowing Temple Sanctuary Alcoves carved along outer cavern perimeter (Video 1!)
  [
    { x: -19.5, z: -15.5, ry: 0.72 },
    { x: 19.5, z: -15.5, ry: -0.72 },
  ].forEach(({ x, z, ry }, aIdx) => {
    const alcoveG = new THREE.Group();
    alcoveG.position.set(x, HIDDEN_Y + 0.65, z);
    alcoveG.rotation.y = ry;
    const alcoveFrame = new THREE.Mesh(createArchFrameGeometry(3.1, 6.2, 1.9, 4.9, 1.4), cavernWallMat);
    alcoveG.add(alcoveFrame);

    const innerBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 4.9),
      new THREE.MeshBasicMaterial({ color: 0x261d14 })
    );
    innerBackdrop.position.set(0, 2.45, -0.55);
    alcoveG.add(innerBackdrop);

    const shrineCandle = createCandleUnit({
      height: 0.55,
      brassMat,
      textures,
      uniformsOut: propUniforms,
      phase: aIdx * 2.1,
      addPointLight: true,
      lightIntensity: 9.5,
      lightDistance: 16,
      scale: 1.85,
    });
    shrineCandle.position.set(0, 0.2, -0.15);
    alcoveG.add(shrineCandle);
    hiddenGroup.add(alcoveG);
  });

  // Central Honed Slate Sanctuary Dais with Glowing Flower of Life Mandala
  const daisGeo = new THREE.CylinderGeometry(14.8, 16.0, 0.72, 72);
  const daisSidesMat = new THREE.MeshStandardMaterial({
    color: 0x2c3648,
    roughness: 0.55,
    metalness: 0.22,
  });
  const dais = new THREE.Mesh(daisGeo, daisSidesMat);
  dais.position.y = HIDDEN_Y - 0.36;
  dais.receiveShadow = true;
  hiddenGroup.add(dais);

  // Top inlaid mandala disk (slightly offset on Y to prevent Z-fighting)
  const mandalaDiskGeo = new THREE.CircleGeometry(14.6, 84);
  mandalaDiskGeo.rotateX(-Math.PI / 2);
  const mandalaDisk = new THREE.Mesh(mandalaDiskGeo, mandalaMat);
  mandalaDisk.position.y = HIDDEN_Y + 0.015;
  mandalaDisk.receiveShadow = true;
  hiddenGroup.add(mandalaDisk);

  // Beveled brass outer rim encircling the glowing floor mandala
  const daisRim = new THREE.Mesh(
    new THREE.TorusGeometry(14.72, 0.14, 18, 96).rotateX(Math.PI / 2),
    brassMat
  );
  daisRim.position.y = HIDDEN_Y + 0.03;
  hiddenGroup.add(daisRim);

  // Smooth concentric golden harmonic rings orbiting slowly on low plinths
  const innerHalo = new THREE.Mesh(
    new THREE.TorusGeometry(5.6, 0.045, 16, 80).rotateX(Math.PI / 2),
    brassMat
  );
  innerHalo.position.y = HIDDEN_Y + 0.06;
  hiddenGroup.add(innerHalo);

  // Sweeping interior curved limestone vault pillars supporting the cavern dome
  const cavernColGeo = createFlutedColumnGeometry(17.5, 0.72);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(a) * 19.2;
    const z = Math.sin(a) * 19.2;
    const col = new THREE.Mesh(cavernColGeo, cavernWallMat);
    col.position.set(x, HIDDEN_Y - 0.45, z);
    hiddenGroup.add(col);

    // Subtle brass luminous ring collars on subterranean pillars
    [2.8, 7.6, 12.2].forEach((ry, idx) => {
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.76 - idx * 0.05, 0.05, 14, 36).rotateX(Math.PI / 2),
        brassMat
      );
      collar.position.set(x, HIDDEN_Y + ry, z);
      hiddenGroup.add(collar);
    });
  }

  // Luminous Oculus Shaft descending directly down over the central Flower of Life
  const oculusRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.2, 0.18, 20, 72).rotateX(Math.PI / 2),
    brassMat
  );
  oculusRing.position.set(0, HIDDEN_Y + 20.6, 0);
  hiddenGroup.add(oculusRing);

  const oculusGlow = new THREE.Mesh(
    new THREE.CircleGeometry(4.05, 48).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xeef9ff })
  );
  oculusGlow.position.set(0, HIDDEN_Y + 20.8, 0);
  hiddenGroup.add(oculusGlow);

  const oculusShaft = createLightShaft(3.8, 7.8, 22, 0x8ae6ef, 0.11);
  oculusShaft.position.set(0, HIDDEN_Y + 10.2, 0);
  oculusShaft.renderOrder = 4;
  hiddenGroup.add(oculusShaft);
  godRays.push(oculusShaft);

  const warmOculusShaft = createLightShaft(1.6, 4.2, 21, 0xf8d890, 0.085);
  warmOculusShaft.position.set(0, HIDDEN_Y + 10.0, 0);
  warmOculusShaft.renderOrder = 4;
  hiddenGroup.add(warmOculusShaft);
  godRays.push(warmOculusShaft);

  // Suspended Translucent Crystal Formations (floating clusters around cavern & central spire)
  const crystalMats = [cyanCrystalMat, amberCrystalMat, violetCrystalMat];
  const primarySpireGeo = createQuartzCrystalGeometry(0.62, 3.6);
  const secondarySpireGeo = createQuartzCrystalGeometry(0.36, 2.2);

  // Central suspended chandelier crystal cluster beneath the oculus
  const centerCrystal = new THREE.Group();
  const mainUp = new THREE.Mesh(createQuartzCrystalGeometry(0.82, 4.4), cyanCrystalMat);
  centerCrystal.add(mainUp);
  const mainDown = new THREE.Mesh(createQuartzCrystalGeometry(0.82, 4.1), cyanCrystalMat);
  mainDown.rotation.x = Math.PI;
  centerCrystal.add(mainDown);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const shard = new THREE.Mesh(secondarySpireGeo, i % 2 === 0 ? amberCrystalMat : violetCrystalMat);
    shard.position.set(Math.cos(a) * 1.15, -0.4 + (i % 2) * 0.8, Math.sin(a) * 1.15);
    shard.rotation.set(Math.sin(a) * 0.45, a, Math.cos(a) * 0.45);
    centerCrystal.add(shard);
  }
  const cBrass = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.045, 16, 64),
    brassMat
  );
  cBrass.rotation.x = Math.PI * 0.42;
  centerCrystal.add(cBrass);
  centerCrystal.position.set(0, HIDDEN_Y + 8.4, 0);
  hiddenGroup.add(centerCrystal);
  floatingCrystals.push({
    group: centerCrystal,
    baseY: HIDDEN_Y + 8.4,
    amp: 0.42,
    speed: 0.55,
    rotSpeed: 0.14,
    phase: 0,
  });

  // Ring of 10 gracefully suspended crystal clusters circling the spring pools
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    const rad = 16.4 + (i % 2) * 2.8;
    const cy = HIDDEN_Y + 4.4 + (i % 3) * 2.1;
    const cg = new THREE.Group();
    const mat = crystalMats[i % crystalMats.length];

    const cMain = new THREE.Mesh(primarySpireGeo, mat);
    cMain.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    cg.add(cMain);

    const cTail = new THREE.Mesh(secondarySpireGeo, mat);
    cTail.rotation.x = Math.PI + 0.1;
    cg.add(cTail);

    const cSide = new THREE.Mesh(secondarySpireGeo, crystalMats[(i + 1) % crystalMats.length]);
    cSide.position.set(0.45, 0.25, 0.18);
    cSide.rotation.z = -0.52;
    cSide.scale.setScalar(0.75);
    cg.add(cSide);

    cg.position.set(Math.cos(a) * rad, cy, Math.sin(a) * rad);
    cg.scale.setScalar(0.88 + (i % 3) * 0.18);
    hiddenGroup.add(cg);

    floatingCrystals.push({
      group: cg,
      baseY: cy,
      amp: 0.34 + (i % 3) * 0.12,
      speed: 0.42 + (i % 4) * 0.12,
      rotSpeed: (i % 2 === 0 ? 1 : -1) * 0.11,
      phase: i * 0.9,
    });
  }

  // Cathedral-Scale Multi-Faceted Amethyst & Ice-Quartz Crystal Clusters emerging from the Wet Basalt Pool!
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.18;
    const rad = 18.2 + (i % 3) * 2.2;
    const baseG = new THREE.Group();
    const isAmethyst = i % 3 !== 1;
    const mat = isAmethyst ? violetCrystalMat : cyanCrystalMat;
    const tallH = 5.4 + (i % 4) * 1.45;
    const tall = new THREE.Mesh(createQuartzCrystalGeometry(0.88, tallH), mat);
    tall.rotation.set(Math.sin(a) * 0.26, a, -Math.cos(a) * 0.24);
    baseG.add(tall);

    for (let s = 0; s < 3; s++) {
      const sa = a + (s - 1) * 0.75;
      const side = new THREE.Mesh(
        createQuartzCrystalGeometry(0.42 + s * 0.08, tallH * (0.45 + s * 0.12)),
        s === 1 ? cyanCrystalMat : violetCrystalMat
      );
      side.position.set(Math.cos(sa) * 0.78, -0.15, Math.sin(sa) * 0.78);
      side.rotation.set(Math.sin(sa) * 0.42, sa, -Math.cos(sa) * 0.42);
      baseG.add(side);
    }

    baseG.position.set(Math.cos(a) * rad, HIDDEN_Y - 0.35, Math.sin(a) * rad);
    hiddenGroup.add(baseG);
  }

  // Hanging Ceiling Crystal Stalactites encircling the Luminous Cavern Oculus (Video 1!)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const rad = 6.2 + (i % 3) * 2.6;
    const stal = new THREE.Mesh(
      createQuartzCrystalGeometry(0.28 + (i % 3) * 0.08, 2.8 + (i % 4) * 0.9),
      i % 2 === 0 ? cyanCrystalMat : violetCrystalMat
    );
    stal.position.set(Math.cos(a) * rad, HIDDEN_Y + 19.6, Math.sin(a) * rad);
    stal.rotation.x = Math.PI;
    hiddenGroup.add(stal);
  }

  // Subtle Bioluminescent Light Motes rising gently through the cavern
  const hiddenDust = createFloatingDust(
    240,
    24,
    HIDDEN_Y + 0.5,
    HIDDEN_Y + 15.5,
    [0x6ce4ed, 0xf7cd78, 0xbba4f8, 0x93f2dc],
    textures.glowSprite,
    0.29,
    0.72
  );
  hiddenGroup.add(hiddenDust);

  // Soft Return Portal Arch on the North Edge of the Hidden Layer (z = -14.2)
  const returnArch = new THREE.Group();
  returnArch.position.set(0, HIDDEN_Y, -14.2);
  const retFrame = new THREE.Mesh(createArchFrameGeometry(2.65, 5.8, 1.75, 4.75, 0.95), travertineMat);
  returnArch.add(retFrame);
  const retTrim = new THREE.Mesh(createArchFrameGeometry(1.88, 4.9, 1.72, 4.72, 1.05), brassMat);
  returnArch.add(retTrim);
  const retVeilShape = new THREE.Shape();
  retVeilShape.moveTo(-1.72, 0);
  retVeilShape.lineTo(-1.72, 4.72 * 0.54);
  retVeilShape.bezierCurveTo(-1.72, 4.72 * 0.9, -1.72 * 0.36, 4.72, 0, 4.72);
  retVeilShape.bezierCurveTo(1.72 * 0.36, 4.72, 1.72, 4.72 * 0.9, 1.72, 4.72 * 0.54);
  retVeilShape.lineTo(1.72, 0);
  retVeilShape.closePath();
  const retVeilGeo = new THREE.ShapeGeometry(retVeilShape, 32);
  const rvp = retVeilGeo.attributes.position;
  const rvuv = retVeilGeo.attributes.uv;
  for (let i = 0; i < rvp.count; i++) {
    rvuv.setXY(i, (rvp.getX(i) + 1.72) / 3.44, rvp.getY(i) / 4.72);
  }
  rvuv.needsUpdate = true;
  const retVeil = new THREE.Mesh(retVeilGeo, veil.material);
  retVeil.position.z = 0.02;
  retVeil.renderOrder = 3;
  returnArch.add(retVeil);
  hiddenGroup.add(returnArch);

  // =========================================================================
  // 3B. VISIBLE AETHER CURRENTS (Flowing translucent amber & cyan light ribbons)
  // =========================================================================
  const aetherUniforms: Array<{ uTime: { value: number }; uBoost: { value: number } }> = [];
  const createAetherStream = (
    points: THREE.Vector3[],
    radius: number,
    colorA: number,
    colorB: number,
    speed: number,
    opacity: number
  ) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, 56, radius, 12, false);
    const uniforms = {
      uTime: { value: 0 },
      uBoost: { value: 0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uSpeed: { value: speed },
      uOpacity: { value: opacity },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uBoost;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uSpeed;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float flow = 0.5 + 0.5 * sin(vUv.x * 20.0 - uTime * uSpeed * 3.0);
          float pulse = pow(0.5 + 0.5 * sin(vUv.x * 6.2831 - uTime * uSpeed * 1.4), 3.0);
          float endFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
          vec3 col = mix(uColorA, uColorB, 0.5 + 0.5 * sin(vUv.x * 9.0 + uTime * 0.5));
          col *= (0.9 + pulse * 0.95 + uBoost * 1.1);
          float alpha = endFade * (0.28 + flow * 0.42 + pulse * 0.25) * (uOpacity + uBoost * 0.25);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    });
    aetherUniforms.push(uniforms);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 3;
    return mesh;
  };

  // Sweeping luminous Aether conduits weaving between the cavern pillars & central chandelier
  for (let i = 0; i < 6; i++) {
    const a1 = (i / 6) * Math.PI * 2;
    const a2 = a1 + Math.PI * 0.65;
    const stream = createAetherStream(
      [
        new THREE.Vector3(Math.cos(a1) * 18.6, HIDDEN_Y + 3.8 + (i % 2) * 1.8, Math.sin(a1) * 18.6),
        new THREE.Vector3(Math.cos(a1 + 0.3) * 11.4, HIDDEN_Y + 7.2 + (i % 3) * 1.1, Math.sin(a1 + 0.3) * 11.4),
        new THREE.Vector3(Math.cos(a2 - 0.3) * 4.5, HIDDEN_Y + 8.6, Math.sin(a2 - 0.3) * 4.5),
        new THREE.Vector3(Math.cos(a2) * 18.2, HIDDEN_Y + 4.4, Math.sin(a2) * 18.2),
      ],
      0.11,
      i % 2 === 0 ? 0x5be2ed : 0xf7c96e,
      i % 2 === 0 ? 0xf7cf7c : 0x62d9e8,
      0.65 + (i % 3) * 0.14,
      0.46
    );
    hiddenGroup.add(stream);
  }

  // Graceful guiding floor Aether streams linking the central dais to every subterranean node & Rotunda
  [
    [new THREE.Vector3(0, HIDDEN_Y + 0.08, 0.2), new THREE.Vector3(-4.2, HIDDEN_Y + 0.1, 2.2), new THREE.Vector3(-5.6, HIDDEN_Y + 0.12, 4.6)],
    [new THREE.Vector3(0, HIDDEN_Y + 0.08, 0.2), new THREE.Vector3(-5.0, HIDDEN_Y + 0.1, -0.8), new THREE.Vector3(-10.0, HIDDEN_Y + 0.12, -2.2)],
    [new THREE.Vector3(0, HIDDEN_Y + 0.08, 0.2), new THREE.Vector3(5.2, HIDDEN_Y + 0.1, -0.2), new THREE.Vector3(10.4, HIDDEN_Y + 0.12, -1.0)],
    [new THREE.Vector3(0, HIDDEN_Y + 0.08, 0.2), new THREE.Vector3(3.8, HIDDEN_Y + 0.1, -2.8), new THREE.Vector3(7.8, HIDDEN_Y + 0.12, -5.2)],
    [new THREE.Vector3(0, HIDDEN_Y + 0.08, 0.2), new THREE.Vector3(-0.3, HIDDEN_Y + 0.1, -5.2), new THREE.Vector3(-0.8, HIDDEN_Y + 0.12, -10.8)],
  ].forEach((pts, i) => {
    hiddenGroup.add(
      createAetherStream(
        pts,
        0.048,
        i % 2 === 0 ? 0xf5c86b : 0x5ee0eb,
        i % 2 === 0 ? 0x62dce8 : 0xf5c86b,
        0.9,
        0.62
      )
    );
  });

  // =========================================================================
  // 3C. AKASHIC ARCHIVE ROTUNDA (Open curved gallery + tall crystal memory spires + floating scrolls)
  // =========================================================================
  const rotundaGroup = new THREE.Group();
  const hoveringScrolls: THREE.Group[] = [];
  const rotundaStart = -0.78;
  const rotundaEnd = 0.22;
  const spireCount = 7;

  // Curved smooth travertine gallery bench wall backing the Archive
  const galleryPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = rotundaStart - 0.08 + ((rotundaEnd - rotundaStart) + 0.16) * (i / 14);
    galleryPts.push(new THREE.Vector3(Math.cos(a) * 13.85, HIDDEN_Y + 0.6, Math.sin(a) * 13.85));
  }
  const galleryCurve = new THREE.CatmullRomCurve3(galleryPts);
  const galleryWall = new THREE.Mesh(
    new THREE.TubeGeometry(galleryCurve, 32, 0.42, 16, false),
    travertineMat
  );
  galleryWall.scale.y = 1.1;
  rotundaGroup.add(galleryWall);

  // Tall translucent crystal memory spires & hovering golden light-scrolls
  const tabletScrollGeo = new THREE.PlaneGeometry(0.58, 0.88);
  const scrollMatBase = new THREE.MeshStandardMaterial({
    map: textures.akashicTabletMap,
    emissive: 0xf4c76c,
    emissiveMap: textures.akashicTabletMap,
    emissiveIntensity: 1.1,
    roughness: 0.16,
    metalness: 0.18,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });

  for (let i = 0; i < spireCount; i++) {
    const a = rotundaStart + ((rotundaEnd - rotundaStart) * i) / (spireCount - 1);
    const r = 13.15;
    const sx = Math.cos(a) * r;
    const sz = Math.sin(a) * r;
    const h = 4.8 + (i === 3 ? 2.1 : (i % 2) * 1.1);

    const spire = new THREE.Mesh(createQuartzCrystalGeometry(0.46, h), i % 2 === 0 ? cyanCrystalMat : amberCrystalMat);
    spire.position.set(sx, HIDDEN_Y, sz);
    spire.rotation.y = a;
    rotundaGroup.add(spire);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.035, 12, 32).rotateX(Math.PI / 2),
      brassMat
    );
    collar.position.set(sx, HIDDEN_Y + 0.85, sz);
    rotundaGroup.add(collar);

    // Every other spire hosts a gently hovering luminous Akashic light-scroll
    if (i % 2 === 1) {
      const sg = new THREE.Group();
      const scroll = new THREE.Mesh(tabletScrollGeo, scrollMatBase);
      sg.add(scroll);
      const sRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.018, 12, 48), brassMat);
      sg.add(sRing);
      sg.position.set(Math.cos(a) * 11.4, HIDDEN_Y + 2.35, Math.sin(a) * 11.4);
      sg.lookAt(0, HIDDEN_Y + 2.35, 0);
      sg.userData = { baseY: HIDDEN_Y + 2.35, phase: i * 1.4 };
      rotundaGroup.add(sg);
      hoveringScrolls.push(sg);
    }
  }
  hiddenGroup.add(rotundaGroup);

  // =========================================================================
  // 3D. EXTRA REALMS (Atlantis, Tartaria, Lemuria, Shaolin, Antiquity) + ARTIFACTS + TECH + 27 FIGURES + DISCIPLES
  // =========================================================================
  const extraRealms = buildExtraRealms(textures, isSoftwareGl);
  surfaceGroup.add(extraRealms.surfaceLibraryGroup);
  surfaceGroup.add(extraRealms.artifactsByRealm.surface);
  surfaceGroup.add(extraRealms.techByRealm.surface);
  hiddenGroup.add(extraRealms.artifactsByRealm.hidden);
  hiddenGroup.add(extraRealms.techByRealm.hidden);

  extraRealms.lecterns.forEach((l) => {
    if (l.def.realm === 'hidden') hiddenGroup.add(l.group);
  });
  extraRealms.waterUniforms.forEach((u) => waterUniforms.push(u));
  extraRealms.swayUniforms.forEach((u) => swayUniforms.push(u));
  extraRealms.propUniforms.forEach((u) => propUniforms.push(u));

  // Mount outdoor wildlife birds onto their respective realm groups
  wildlife.forEach((w) => {
    if (w.kind === 'bird') {
      if (w.realm === 'beyondIce') extraRealms.beyondIceGroup.add(w.group);
      else if (w.realm === 'atlantis') extraRealms.atlantisGroup.add(w.group);
      else if (w.realm === 'tartaria') extraRealms.tartariaGroup.add(w.group);
      else if (w.realm === 'lemuria') extraRealms.lemuriaGroup.add(w.group);
      else if (w.realm === 'shaolin') extraRealms.shaolinGroup.add(w.group);
      else if (w.realm === 'antiquity') extraRealms.antiquityGroup.add(w.group);
    }
  });

  const builtChars = buildCharacters(textures, isSoftwareGl);
  surfaceGroup.add(builtChars.groupsByRealm.surface);
  hiddenGroup.add(builtChars.groupsByRealm.hidden);
  extraRealms.beyondIceGroup.add(builtChars.groupsByRealm.beyondIce);
  extraRealms.atlantisGroup.add(builtChars.groupsByRealm.atlantis);
  extraRealms.tartariaGroup.add(builtChars.groupsByRealm.tartaria);
  extraRealms.lemuriaGroup.add(builtChars.groupsByRealm.lemuria);
  extraRealms.shaolinGroup.add(builtChars.groupsByRealm.shaolin);
  extraRealms.antiquityGroup.add(builtChars.groupsByRealm.antiquity);

  const builtBg = buildBackgroundNPCs(textures);
  surfaceGroup.add(builtBg.groupsByRealm.surface);
  hiddenGroup.add(builtBg.groupsByRealm.hidden);
  extraRealms.beyondIceGroup.add(builtBg.groupsByRealm.beyondIce);
  extraRealms.atlantisGroup.add(builtBg.groupsByRealm.atlantis);
  extraRealms.tartariaGroup.add(builtBg.groupsByRealm.tartaria);
  extraRealms.lemuriaGroup.add(builtBg.groupsByRealm.lemuria);
  extraRealms.shaolinGroup.add(builtBg.groupsByRealm.shaolin);
  extraRealms.antiquityGroup.add(builtBg.groupsByRealm.antiquity);

  // =========================================================================
  // 4. INTERACTIVE DISCOVERY NODES (6 Akashic Records — Orbs & Floating Tablets)
  // =========================================================================
  const pedPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.68, 0),
    new THREE.Vector2(0.62, 0.14),
    new THREE.Vector2(0.42, 0.24),
    new THREE.Vector2(0.28, 0.52),
    new THREE.Vector2(0.32, 0.88),
    new THREE.Vector2(0.56, 1.08),
    new THREE.Vector2(0.58, 1.18),
    new THREE.Vector2(0.001, 1.18),
  ];
  const pedestalGeo = new THREE.LatheGeometry(pedPts, 32);
  const orbGeo = new THREE.OctahedronGeometry(0.34, 3);
  const tabletGeo = new THREE.BoxGeometry(0.56, 0.84, 0.045);
  const outerRingGeo = new THREE.TorusGeometry(0.68, 0.026, 14, 56);
  const innerRingGeo = new THREE.TorusGeometry(0.5, 0.022, 14, 48);
  const hitGeo = new THREE.SphereGeometry(1.3, 12, 12);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  DISCOVERY_NODES.forEach((def, idx) => {
    const group = new THREE.Group();
    const [nx, ny, nz] = def.position;
    group.position.set(nx, ny, nz);

    const accent = new THREE.Color(def.accentHex);

    const ped = new THREE.Mesh(pedestalGeo, def.realm === 'surface' ? travertineMat : daisSidesMat);
    ped.castShadow = def.realm === 'surface';
    ped.receiveShadow = true;
    group.add(ped);

    const pedCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.032, 14, 48).rotateX(Math.PI / 2),
      brassMat
    );
    pedCollar.position.y = 1.16;
    group.add(pedCollar);

    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 1.8).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      })
    );
    sh.position.y = 0.025;
    group.add(sh);

    const baseY = def.isTablet ? 1.98 : 1.85;
    let core: THREE.Mesh;

    if (def.isTablet) {
      // Sculpted luminous Akashic Record crystal tablet with etched golden glyph texture
      const tabMat = new THREE.MeshStandardMaterial({
        map: textures.akashicTabletMap,
        emissive: accent,
        emissiveMap: textures.akashicTabletMap,
        emissiveIntensity: 1.35,
        roughness: 0.12,
        metalness: 0.22,
        transparent: true,
        opacity: 0.94,
      });
      core = new THREE.Mesh(tabletGeo, tabMat);
    } else {
      const coreMat = new THREE.MeshPhysicalMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: 1.55,
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 1.0,
      });
      core = new THREE.Mesh(orbGeo, coreMat);
    }
    core.position.y = baseY;
    group.add(core);

    const ringOuter = new THREE.Mesh(outerRingGeo, brassMat);
    ringOuter.position.y = baseY;
    group.add(ringOuter);

    const ringInner = new THREE.Mesh(innerRingGeo, brassMat);
    ringInner.position.y = baseY;
    group.add(ringInner);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: accent,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.position.y = baseY;
    halo.scale.set(2.4, 2.4, 1);
    group.add(halo);

    const beam = createLightShaft(0.14, 0.46, 5.2, accent.getHex(), 0.085);
    beam.position.y = baseY + 2.1;
    beam.renderOrder = 3;
    group.add(beam);

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.y = baseY;
    hitMesh.userData = { nodeId: def.id };
    hitMesh.layers.set(1);
    group.add(hitMesh);

    if (def.realm === 'surface') surfaceGroup.add(group);
    else hiddenGroup.add(group);

    nodes.push({
      def,
      group,
      core,
      ringOuter,
      ringInner,
      halo,
      beam,
      hitMesh,
      baseY,
      phase: idx * 1.13,
      discovered: false,
      resonance: 0,
      pulseReact: 0,
    });
  });

  const dispose = () => {
    const seenGeo = new Set<THREE.BufferGeometry>();
    const seenMat = new Set<THREE.Material>();
    [surfaceGroup, hiddenGroup, passageGroup].forEach((grp) => {
      grp.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          seenGeo.add((obj as THREE.Mesh).geometry);
        }
        const mat = (obj as THREE.Mesh).material;
        if (mat) {
          if (Array.isArray(mat)) mat.forEach((m) => seenMat.add(m));
          else seenMat.add(mat);
        }
      });
    });
    seenGeo.forEach((g) => g.dispose());
    seenMat.forEach((m) => m.dispose());
    extraRealms.dispose();
  };

  return {
    surfaceGroup,
    hiddenGroup,
    passageGroup,
    beyondIceGroup: extraRealms.beyondIceGroup,
    atlantisGroup: extraRealms.atlantisGroup,
    tartariaGroup: extraRealms.tartariaGroup,
    lemuriaGroup: extraRealms.lemuriaGroup,
    shaolinGroup: extraRealms.shaolinGroup,
    antiquityGroup: extraRealms.antiquityGroup,
    nodes,
    characters: builtChars.visuals,
    backgroundNpcs: builtBg.npcs,
    lecterns: extraRealms.lecterns,
    artifacts: extraRealms.artifacts,
    techStations: extraRealms.techStations,
    wildlife,
    floatingCrystals,
    extraFloatingOrbs: extraRealms.floatingOrbs,
    hoveringScrolls,
    propellers: extraRealms.propellers,
    waterUniforms,
    aetherUniforms,
    veilUniforms: veil.uniforms,
    campfireUniforms,
    campfireLight,
    swayUniforms,
    propUniforms,
    mandalaMat,
    godRays,
    surfaceDust,
    hiddenDust,
    extraDustClouds: extraRealms.dustClouds,
    archPortalLight,
    timeMachineRings,
    timeMachineCore,
    timeMachineHitMesh,
    timeGuest,
    dispose,
  };
}
