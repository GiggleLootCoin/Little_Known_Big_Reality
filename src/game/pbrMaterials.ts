import * as THREE from 'three';
import type { RealmLayer } from './data';

function hash2D(ix: number, iy: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function seamlessNoise(u: number, v: number, freq: number): number {
  const x = u * freq;
  const y = v * freq;
  const ix0 = Math.floor(x);
  const iy0 = Math.floor(y);
  const fx = x - ix0;
  const fy = y - iy0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const p0 = ((ix0 % freq) + freq) % freq;
  const p1 = (p0 + 1) % freq;
  const q0 = ((iy0 % freq) + freq) % freq;
  const q1 = (q0 + 1) % freq;
  const a = hash2D(p0, q0);
  const b = hash2D(p1, q0);
  const c = hash2D(p0, q1);
  const d = hash2D(p1, q1);
  const m1 = a + (b - a) * ux;
  const m2 = c + (d - c) * ux;
  return m1 + (m2 - m1) * uy;
}

function seamlessFbm(u: number, v: number, baseFreq: number): number {
  return (
    seamlessNoise(u, v, baseFreq) * 0.55 +
    seamlessNoise(u, v, baseFreq * 2) * 0.28 +
    seamlessNoise(u, v, baseFreq * 4) * 0.17
  );
}

function heightToNormalCanvas(heights: Float32Array, size: number, strength: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const sample = (x: number, y: number) => heights[(((y % size) + size) % size) * size + (((x % size) + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hD = sample(x, y - 1);
      const hU = sample(x, y + 1);
      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const invLen = 1 / Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      d[i] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export interface RealmPbrPalette {
  plazaMain: [number, number, number];
  plazaAlt: [number, number, number];
  mortar: [number, number, number];
  goldInlay: [number, number, number];
  terrainA: [number, number, number];
  terrainB: [number, number, number];
  waterShallow: string;
  waterDeep: string;
  fogHex: string;
  fogDensity: number;
  sunHex: string;
  sunIntensity: number;
  ambientHex: string;
  isDark: boolean;
}

export const REALM_PBR_PALETTES: Record<RealmLayer, RealmPbrPalette> = {
  surface: {
    plazaMain: [228, 214, 186],
    plazaAlt: [194, 178, 148],
    mortar: [122, 110, 92],
    goldInlay: [216, 172, 82],
    terrainA: [64, 108, 52],
    terrainB: [98, 134, 62],
    waterShallow: '#2fa0b8',
    waterDeep: '#0d4662',
    fogHex: '#d8cfb8',
    fogDensity: 0.0024,
    sunHex: '#fff0d4',
    sunIntensity: 2.9,
    ambientHex: '#98b4d2',
    isDark: false,
  },
  hidden: {
    plazaMain: [48, 70, 94],
    plazaAlt: [32, 48, 68],
    mortar: [16, 26, 38],
    goldInlay: [94, 224, 238],
    terrainA: [22, 34, 48],
    terrainB: [32, 54, 72],
    waterShallow: '#22a8c8',
    waterDeep: '#0a2f4a',
    fogHex: '#102132',
    fogDensity: 0.0038,
    sunHex: '#9ae4ff',
    sunIntensity: 2.1,
    ambientHex: '#3b6486',
    isDark: true,
  },
  beyondIce: {
    plazaMain: [208, 226, 238],
    plazaAlt: [162, 188, 208],
    mortar: [96, 124, 148],
    goldInlay: [118, 224, 246],
    terrainA: [58, 98, 74],
    terrainB: [214, 236, 246],
    waterShallow: '#3896bc',
    waterDeep: '#10446e',
    fogHex: '#b4d8ec',
    fogDensity: 0.0025,
    sunHex: '#eef8ff',
    sunIntensity: 2.65,
    ambientHex: '#8cb8de',
    isDark: false,
  },
  atlantis: {
    plazaMain: [232, 238, 236],
    plazaAlt: [188, 208, 214],
    mortar: [118, 146, 152],
    goldInlay: [234, 194, 96],
    terrainA: [48, 134, 114],
    terrainB: [74, 162, 134],
    waterShallow: '#36c2d6',
    waterDeep: '#0c5e84',
    fogHex: '#a4dbe6',
    fogDensity: 0.0022,
    sunHex: '#fff6de',
    sunIntensity: 3.0,
    ambientHex: '#84d0dc',
    isDark: false,
  },
  tartaria: {
    plazaMain: [216, 192, 158],
    plazaAlt: [172, 146, 114],
    mortar: [108, 86, 64],
    goldInlay: [228, 162, 76],
    terrainA: [78, 108, 60],
    terrainB: [116, 134, 72],
    waterShallow: '#3d98a8',
    waterDeep: '#164c62',
    fogHex: '#dec098',
    fogDensity: 0.0023,
    sunHex: '#ffe5bd',
    sunIntensity: 2.95,
    ambientHex: '#96acc4',
    isDark: false,
  },
  lemuria: {
    plazaMain: [214, 224, 210],
    plazaAlt: [172, 188, 172],
    mortar: [96, 122, 108],
    goldInlay: [112, 236, 196],
    terrainA: [46, 118, 76],
    terrainB: [66, 146, 94],
    waterShallow: '#32c2ae',
    waterDeep: '#0e585e',
    fogHex: '#9edcd0',
    fogDensity: 0.0024,
    sunHex: '#f6ffe8',
    sunIntensity: 2.75,
    ambientHex: '#7cc2b4',
    isDark: false,
  },
  shaolin: {
    plazaMain: [200, 194, 184],
    plazaAlt: [158, 152, 142],
    mortar: [96, 92, 86],
    goldInlay: [214, 152, 76],
    terrainA: [56, 104, 60],
    terrainB: [88, 126, 72],
    waterShallow: '#389698',
    waterDeep: '#16525e',
    fogHex: '#ced4c8',
    fogDensity: 0.0025,
    sunHex: '#fff0d8',
    sunIntensity: 2.75,
    ambientHex: '#8ea8ba',
    isDark: false,
  },
  antiquity: {
    plazaMain: [228, 196, 142],
    plazaAlt: [192, 158, 104],
    mortar: [128, 98, 58],
    goldInlay: [242, 194, 82],
    terrainA: [192, 154, 98],
    terrainB: [158, 124, 76],
    waterShallow: '#2ca2b0',
    waterDeep: '#0f4e68',
    fogHex: '#e6c696',
    fogDensity: 0.0022,
    sunHex: '#ffebbf',
    sunIntensity: 3.1,
    ambientHex: '#a4b2c8',
    isDark: false,
  },
};

export function createStonePlazaMaterial(
  realm: RealmLayer,
  anisotropy: number,
  repeatX = 14,
  repeatY = 14
): THREE.MeshStandardMaterial {
  const pal = REALM_PBR_PALETTES[realm];
  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const actx = albedo.getContext('2d')!;
  const aImg = actx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rctx = roughC.getContext('2d')!;
  const rImg = rctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const row = Math.floor(y / 128);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const offsetX = (x + (row % 2) * 128) % 256;
      const localY = y % 128;
      const isMortar = offsetX < 5 || offsetX > 250 || localY < 5 || localY > 122;

      const blockId = ((row * 31) ^ Math.floor((x + (row % 2) * 128) / 256) * 17) & 3;
      const grain = seamlessFbm(u, v, 8);
      const micro = seamlessNoise(u, v, 32);
      const vein = Math.sin(u * Math.PI * 6 + grain * 5.2) * 0.5 + 0.5;

      const baseCol = blockId % 2 === 0 ? pal.plazaMain : pal.plazaAlt;
      const i = (y * size + x) * 4;
      if (isMortar) {
        aImg.data[i] = Math.round(pal.mortar[0] * (0.85 + micro * 0.25));
        aImg.data[i + 1] = Math.round(pal.mortar[1] * (0.85 + micro * 0.25));
        aImg.data[i + 2] = Math.round(pal.mortar[2] * (0.85 + micro * 0.25));
        aImg.data[i + 3] = 255;
        heights[y * size + x] = 0.15;
        const rVal = 235;
        rImg.data[i] = rVal;
        rImg.data[i + 1] = rVal;
        rImg.data[i + 2] = rVal;
        rImg.data[i + 3] = 255;
      } else {
        const shade = 0.84 + grain * 0.22 + (vein - 0.5) * 0.08 + (micro - 0.5) * 0.06;
        aImg.data[i] = Math.min(255, Math.round(baseCol[0] * shade));
        aImg.data[i + 1] = Math.min(255, Math.round(baseCol[1] * shade));
        aImg.data[i + 2] = Math.min(255, Math.round(baseCol[2] * shade));
        aImg.data[i + 3] = 255;
        heights[y * size + x] = 0.65 + grain * 0.25 + micro * 0.1;
        const rVal = Math.round(115 + (1 - vein) * 58 + micro * 28);
        rImg.data[i] = rVal;
        rImg.data[i + 1] = rVal;
        rImg.data[i + 2] = rVal;
        rImg.data[i + 3] = 255;
      }
    }
  }
  actx.putImageData(aImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  const normC = heightToNormalCanvas(heights, size, 2.4);

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = anisotropy;

  const normalMap = new THREE.CanvasTexture(normC);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeatX, repeatY);
  normalMap.anisotropy = anisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.anisotropy = anisotropy;

  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap,
    roughness: 0.78,
    metalness: 0.06,
  });
}

export function createTerrainBiomeMaterial(
  realm: RealmLayer,
  anisotropy: number,
  repeat = 76
): THREE.MeshStandardMaterial {
  const pal = REALM_PBR_PALETTES[realm];
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = seamlessFbm(u, v, 6);
      const blade = seamlessNoise(u, v, 48);
      const t = macro;
      const r = pal.terrainA[0] + (pal.terrainB[0] - pal.terrainA[0]) * t;
      const g = pal.terrainA[1] + (pal.terrainB[1] - pal.terrainA[1]) * t;
      const b = pal.terrainA[2] + (pal.terrainB[2] - pal.terrainA[2]) * t;
      const mod = 0.78 + blade * 0.34;
      const i = (y * size + x) * 4;
      img.data[i] = Math.min(255, Math.round(r * mod));
      img.data[i + 1] = Math.min(255, Math.round(g * mod));
      img.data[i + 2] = Math.min(255, Math.round(b * mod));
      img.data[i + 3] = 255;
      heights[y * size + x] = macro * 0.65 + blade * 0.35;
    }
  }
  ctx.putImageData(img, 0, 0);
  const normC = heightToNormalCanvas(heights, size, 1.8);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = anisotropy;

  const normalMap = new THREE.CanvasTexture(normC);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeat, repeat);
  normalMap.anisotropy = anisotropy;

  return new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: realm === 'beyondIce' ? 0.45 : 0.92,
    metalness: realm === 'beyondIce' ? 0.08 : 0.02,
  });
}

export function createRealisticWaterShader(realm: RealmLayer): THREE.ShaderMaterial {
  const pal = REALM_PBR_PALETTES[realm];
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color(pal.waterShallow) },
      uDeepColor: { value: new THREE.Color(pal.waterDeep) },
      uSkyColor: { value: new THREE.Color(pal.fogHex) },
      uSunColor: { value: new THREE.Color(pal.sunHex) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.52, -0.72).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        wp.y += sin(wp.x * 1.15 + uTime * 1.7) * 0.025 + cos(wp.z * 1.3 - uTime * 1.4) * 0.025;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;

      void main() {
        vec2 p = vWorldPos.xz;
        float w1 = sin(p.x * 1.7 + uTime * 1.9 + cos(p.y * 1.2)) * 0.5;
        float w2 = cos(p.y * 2.1 - uTime * 1.5 + sin(p.x * 1.4)) * 0.5;
        float w3 = sin((p.x + p.y) * 3.4 + uTime * 2.5) * 0.25;
        vec3 n = normalize(vec3((w1 + w3) * 0.14, 1.0, (w2 - w3) * 0.14));
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.4);
        vec3 halfDir = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(n, halfDir), 0.0), 190.0) * 1.65;
        float radial = length(p);
        float edgeFoam = smoothstep(0.35, 0.0, abs(w1 + w2) * 0.4) * 0.08;
        vec3 baseWater = mix(uDeepColor, uShallowColor, clamp(0.45 + w1 * 0.22 + 0.18 * sin(radial * 0.25), 0.0, 1.0));
        vec3 col = mix(baseWater, uSkyColor, clamp(fresnel * 0.85, 0.05, 0.88)) + uSunColor * spec + vec3(edgeFoam);
        float alpha = clamp(0.84 + fresnel * 0.14, 0.82, 0.98);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export function buildEquirectangularSkyTexture(
  img: HTMLImageElement | undefined,
  skyTopHex: string,
  skyMidHex: string,
  skyHorizonHex: string,
  isDark: boolean
): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, skyTopHex);
  g.addColorStop(0.34, skyMidHex);
  g.addColorStop(0.51, skyHorizonHex);
  g.addColorStop(0.68, skyMidHex);
  g.addColorStop(1, isDark ? '#060c14' : '#323a32');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (img && img.complete && img.naturalWidth > 0) {
    // Draw mirror-tiled panoramic band centered smoothly at the horizon line (h * 0.50)
    const sliceW = w * 0.5;
    const drawH = h * 0.56;
    const drawY = h * 0.52 - drawH * 0.82;
    ctx.save();
    ctx.globalAlpha = isDark ? 0.9 : 0.94;
    ctx.drawImage(img, 0, drawY, sliceW + 2, drawH);
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, drawY, sliceW + 2, drawH);
    ctx.restore();
    ctx.restore();

    // Soft zenith & nadir blend so top sky and ground horizon dissolve invisibly
    const topFade = ctx.createLinearGradient(0, Math.max(0, drawY - 12), 0, drawY + drawH * 0.24);
    topFade.addColorStop(0, skyTopHex);
    topFade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, w, drawY + drawH * 0.24);

    const botY = drawY + drawH * 0.72;
    const botFade = ctx.createLinearGradient(0, botY, 0, h * 0.62);
    botFade.addColorStop(0, 'rgba(0,0,0,0)');
    botFade.addColorStop(0.65, skyHorizonHex);
    botFade.addColorStop(1, skyHorizonHex);
    ctx.fillStyle = botFade;
    ctx.fillRect(0, botY, w, h - botY);
  }

  // Radiant golden solar halo high in northern sky
  if (!isDark) {
    const sunX = w * 0.52;
    const sunY = h * 0.27;
    const sg = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 260);
    sg.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
    sg.addColorStop(0.18, 'rgba(255, 236, 178, 0.55)');
    sg.addColorStop(0.55, 'rgba(255, 212, 138, 0.14)');
    sg.addColorStop(1, 'rgba(255, 212, 138, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 260, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}
