import * as THREE from 'three';
import { ArtTexturePack, generateArtTextures } from './artTextures';
import realWoodUrl from '../assets/images/tex_real_wood_1798321052711.jpg';
import realStoneUrl from '../assets/images/tex_travertine_hq_1798549428319.jpg';
import realFlagstoneUrl from '../assets/images/tex_courtyard_flagstone_hq_1798549428216.jpg';
import realFabricUrl from '../assets/images/tex_fabric_weave_hq_1798549427718.jpg';
import realMeadowUrl from '../assets/images/tex_meadow_ground_hq_1798549428615.jpg';
import realBarkUrl from '../assets/images/tex_ultra_bark_1798541887150.jpg';
import realMarbleUrl from '../assets/images/tex_ultra_marble_1798541886482.jpg';
import skyPanoramaUrl from '../assets/images/tex_sky_clear_cumulus_1798549427440.jpg';

export interface ProceduralTexturePack {
  limestoneMap: THREE.CanvasTexture;
  limestoneNormal: THREE.CanvasTexture;
  limestoneRoughness: THREE.CanvasTexture;

  travertineMap: THREE.CanvasTexture;
  travertineNormal: THREE.CanvasTexture;
  travertineRoughness: THREE.CanvasTexture;

  obsidianMarbleMap: THREE.CanvasTexture;
  obsidianMarbleNormal: THREE.CanvasTexture;
  obsidianMarbleRoughness: THREE.CanvasTexture;

  brassMap: THREE.CanvasTexture;
  brassNormal: THREE.CanvasTexture;
  brassRoughness: THREE.CanvasTexture;

  courtyardFloorMap: THREE.CanvasTexture;
  courtyardFloorEmissive: THREE.CanvasTexture;
  courtyardFloorNormal: THREE.CanvasTexture;
  courtyardFloorRoughness: THREE.CanvasTexture;

  cavernFloorMap: THREE.CanvasTexture;
  cavernFloorEmissive: THREE.CanvasTexture;
  cavernFloorNormal: THREE.CanvasTexture;
  cavernFloorRoughness: THREE.CanvasTexture;

  cavernWallMap: THREE.CanvasTexture;
  cavernWallNormal: THREE.CanvasTexture;
  cavernWallRoughness: THREE.CanvasTexture;

  glacialIceMap: THREE.CanvasTexture;
  glacialIceNormal: THREE.CanvasTexture;
  glacialIceRoughness: THREE.CanvasTexture;

  woodPlankMap: THREE.CanvasTexture;
  woodPlankNormal: THREE.CanvasTexture;

  walnutWoodMap: THREE.CanvasTexture;
  walnutWoodNormal: THREE.CanvasTexture;
  walnutWoodRoughness: THREE.CanvasTexture;

  glowSprite: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  akashicTabletMap: THREE.CanvasTexture;
  groundMap: THREE.CanvasTexture;
  groundNormal: THREE.CanvasTexture;
  groundRoughness: THREE.CanvasTexture;
  flagstoneMap: THREE.CanvasTexture;
  flagstoneNormal: THREE.CanvasTexture;
  flagstoneRoughness: THREE.CanvasTexture;
  fabricWeaveMap: THREE.CanvasTexture;
  fabricWeaveNormal: THREE.CanvasTexture;
  fabricWeaveRoughness: THREE.CanvasTexture;
  skyPanoramaMap: THREE.Texture;
  art: ArtTexturePack;

  disposeAll: () => void;
}

function hash2(x: number, y: number, seed = 13): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, period: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;

  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);

  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbmTileable(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let i = 0; i < octaves; i++) {
    sum += smoothNoise(u * freq, v * freq, freq, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function buildNormalFromHeight(height: Float32Array, size: number, strength: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const at = (x: number, y: number) => {
    const xx = ((x % size) + size) % size;
    const yy = ((y % size) + size) % size;
    return height[yy * size + xx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const nx = -dx * invLen;
      const ny = -dy * invLen;
      const nz = invLen;
      const i = (y * size + x) * 4;
      d[i] = Math.round((nx * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function configureColorTex(tex: THREE.CanvasTexture, maxAniso: number, repeat = 1): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function configureDataTex(tex: THREE.CanvasTexture, maxAniso: number, repeat = 1): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Loads a photorealistic asset and upgrades bound CanvasTextures in-place
 * with photo albedo, tangent-space normal map derived from luminance, and roughness map.
 */
function applyPhotoPbrToCanvasSet(
  imageUrl: string,
  targets: Array<{
    albedo: THREE.CanvasTexture;
    normal?: THREE.CanvasTexture;
    roughness?: THREE.CanvasTexture;
    tint?: [number, number, number];
    normalStrength?: number;
    roughMin?: number;
    roughMax?: number;
  }>
): void {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    targets.forEach((t) => {
      const aCanvas = t.albedo.image as HTMLCanvasElement;
      if (!aCanvas || typeof aCanvas.getContext !== 'function') return;
      const size = aCanvas.width || 1024;
      const aCtx = aCanvas.getContext('2d')!;
      aCtx.clearRect(0, 0, size, size);
      aCtx.drawImage(img, 0, 0, size, size);

      const aData = aCtx.getImageData(0, 0, size, size);
      const px = aData.data;
      const height = new Float32Array(size * size);
      const tr = t.tint ? t.tint[0] : 1;
      const tg = t.tint ? t.tint[1] : 1;
      const tb = t.tint ? t.tint[2] : 1;

      for (let i = 0, p = 0; i < px.length; i += 4, p++) {
        const lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
        height[p] = lum;
        if (t.tint) {
          px[i] = Math.min(255, Math.round(px[i] * tr));
          px[i + 1] = Math.min(255, Math.round(px[i + 1] * tg));
          px[i + 2] = Math.min(255, Math.round(px[i + 2] * tb));
        }
      }
      if (t.tint) {
        aCtx.putImageData(aData, 0, 0);
      }
      t.albedo.needsUpdate = true;

      if (t.normal) {
        const nCanvas = t.normal.image as HTMLCanvasElement;
        if (nCanvas && typeof nCanvas.getContext === 'function') {
          const nSize = nCanvas.width || size;
          const nCtx = nCanvas.getContext('2d')!;
          const nImg = nCtx.createImageData(nSize, nSize);
          const nd = nImg.data;
          const strength = t.normalStrength ?? 3.0;
          const scale = size / nSize;

          const sampleH = (nx: number, ny: number) => {
            const sx = ((Math.floor(nx * scale) % size) + size) % size;
            const sy = ((Math.floor(ny * scale) % size) + size) % size;
            return height[sy * size + sx];
          };

          for (let y = 0; y < nSize; y++) {
            for (let x = 0; x < nSize; x++) {
              const dx = (sampleH(x + 1, y) - sampleH(x - 1, y)) * strength;
              const dy = (sampleH(x, y + 1) - sampleH(x, y - 1)) * strength;
              const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
              const idx = (y * nSize + x) * 4;
              nd[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
              nd[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
              nd[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
              nd[idx + 3] = 255;
            }
          }
          nCtx.putImageData(nImg, 0, 0);
          t.normal.needsUpdate = true;
        }
      }

      if (t.roughness) {
        const rCanvas = t.roughness.image as HTMLCanvasElement;
        if (rCanvas && typeof rCanvas.getContext === 'function') {
          const rSize = rCanvas.width || size;
          const rCtx = rCanvas.getContext('2d')!;
          const rImg = rCtx.createImageData(rSize, rSize);
          const rd = rImg.data;
          const rMin = t.roughMin ?? 0.45;
          const rMax = t.roughMax ?? 0.9;
          const scale = size / rSize;

          for (let y = 0; y < rSize; y++) {
            for (let x = 0; x < rSize; x++) {
              const sx = ((Math.floor(x * scale) % size) + size) % size;
              const sy = ((Math.floor(y * scale) % size) + size) % size;
              const lum = height[sy * size + sx];
              const rv = Math.max(0, Math.min(255, Math.round((rMin + (1 - lum) * (rMax - rMin)) * 255)));
              const idx = (y * rSize + x) * 4;
              rd[idx] = rv;
              rd[idx + 1] = rv;
              rd[idx + 2] = rv;
              rd[idx + 3] = 255;
            }
          }
          rCtx.putImageData(rImg, 0, 0);
          t.roughness.needsUpdate = true;
        }
      }
    });
  };
  img.src = imageUrl;
}

function createStoneSet(
  size: number,
  maxAniso: number,
  options: {
    baseRGB: [number, number, number];
    veinRGB: [number, number, number];
    darkRGB: [number, number, number];
    bandFactor: number;
    roughMin: number;
    roughMax: number;
    normalStrength: number;
    seed: number;
    tileRepeat?: number;
    ashlarCourses?: number;
  }
) {
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);
  const courses = options.ashlarCourses ?? 4;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const rowIdx = Math.floor(v * courses);
    const rowFrac = (v * courses) % 1;
    const hSeam = rowFrac < 0.022 || rowFrac > 0.978 ? 1 : 0;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const colFrac = ((u * courses * 0.5 + (rowIdx % 2) * 0.5) % 1 + 1) % 1;
      const vSeam = colFrac < 0.015 || colFrac > 0.985 ? 1 : 0;
      const mortar = Math.max(hSeam, vSeam);

      const n1 = fbmTileable(u, v, 8, 4, options.seed);
      const n2 = fbmTileable(u, v, 20, 3, options.seed + 19);
      const band = Math.sin((v * 7 + n1 * 2.4) * Math.PI * 2) * 0.5 + 0.5;
      const vein = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 4 + v * 6 + n1 * 3.2) * Math.PI))), 10);
      const pores = Math.max(0, 0.52 - n2) * 1.45;

      const mixBand = n1 * (1 - options.bandFactor) + band * options.bandFactor;
      const blockTint = (hash2(rowIdx, Math.floor(u * courses * 0.5 + (rowIdx % 2) * 0.5), options.seed + 3) - 0.5) * 0.09;
      const idx = y * size + x;
      const i = idx * 4;

      let r = options.baseRGB[0] * (0.88 + mixBand * 0.22 + blockTint);
      let g = options.baseRGB[1] * (0.88 + mixBand * 0.22 + blockTint);
      let b = options.baseRGB[2] * (0.88 + mixBand * 0.22 + blockTint);

      r = r * (1 - vein * 0.45) + options.veinRGB[0] * (vein * 0.45);
      g = g * (1 - vein * 0.45) + options.veinRGB[1] * (vein * 0.45);
      b = b * (1 - vein * 0.45) + options.veinRGB[2] * (vein * 0.45);

      const grain = (hash2(x, y, options.seed + 77) - 0.5) * 12;
      const pit = Math.min(1, pores * 0.45);
      r = r * (1 - pit * 0.35) + options.darkRGB[0] * (pit * 0.35) + grain;
      g = g * (1 - pit * 0.35) + options.darkRGB[1] * (pit * 0.35) + grain;
      b = b * (1 - pit * 0.35) + options.darkRGB[2] * (pit * 0.35) + grain;

      if (mortar > 0) {
        r *= 0.62;
        g *= 0.62;
        b *= 0.62;
      }

      aImg.data[i] = Math.max(0, Math.min(255, r));
      aImg.data[i + 1] = Math.max(0, Math.min(255, g));
      aImg.data[i + 2] = Math.max(0, Math.min(255, b));
      aImg.data[i + 3] = 255;

      const hVal = mixBand * 0.52 + n2 * 0.48 - pit * 0.36 - vein * 0.1 - mortar * 0.45;
      height[idx] = hVal;

      const rv = Math.round(
        (options.roughMin +
          (options.roughMax - options.roughMin) * (0.5 * (1 - mixBand) + 0.45 * pit + 0.2 * n2 + mortar * 0.25)) *
          255
      );
      const rc = Math.max(0, Math.min(255, rv));
      rImg.data[i] = rc;
      rImg.data[i + 1] = rc;
      rImg.data[i + 2] = rc;
      rImg.data[i + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const rep = options.tileRepeat ?? 1;
  const map = configureColorTex(new THREE.CanvasTexture(albedoC), maxAniso, rep);
  const roughness = configureDataTex(new THREE.CanvasTexture(roughC), maxAniso, rep);
  const normal = configureDataTex(buildNormalFromHeight(height, size, options.normalStrength), maxAniso, rep);
  return { map, normal, roughness };
}

function createGlacialIceSet(size: number, maxAniso: number) {
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n1 = fbmTileable(u, v, 6, 4, 313);
      const strata = Math.sin((v * 14 + n1 * 2.5) * Math.PI * 2) * 0.5 + 0.5;
      const crack = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 9 - v * 5 + n1 * 2.4) * Math.PI))), 14);
      const idx = y * size + x;
      const i = idx * 4;

      const r = 178 + strata * 54 - crack * 58;
      const g = 216 + strata * 34 - crack * 32;
      const b = 242 + strata * 13 - crack * 10;

      aImg.data[i] = Math.max(0, Math.min(255, r));
      aImg.data[i + 1] = Math.max(0, Math.min(255, g));
      aImg.data[i + 2] = Math.max(0, Math.min(255, b));
      aImg.data[i + 3] = 255;

      height[idx] = n1 * 0.45 + strata * 0.55 - crack * 0.5;
      const rv = Math.round((0.16 + crack * 0.35 + (1 - strata) * 0.14) * 255);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return {
    map: configureColorTex(new THREE.CanvasTexture(albedoC), maxAniso, 2),
    roughness: configureDataTex(new THREE.CanvasTexture(roughC), maxAniso, 2),
    normal: configureDataTex(buildNormalFromHeight(height, size, 3.2), maxAniso, 2),
  };
}

function createWoodPlankSet(size: number, maxAniso: number) {
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const plank = Math.floor(v * 6);
    const seam = (v * 6) % 1 < 0.03 ? 1 : 0;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const grain = Math.sin((v * 48 + smoothNoise(u * 6, v * 18, 18, 71 + plank * 7) * 3.8) * Math.PI) * 0.5 + 0.5;
      const tint = (hash2(plank, 3, 91) - 0.5) * 20;
      const idx = y * size + x;
      const i = idx * 4;

      let r = 104 + grain * 36 + tint;
      let g = 72 + grain * 26 + tint * 0.7;
      let b = 46 + grain * 18 + tint * 0.4;
      if (seam) {
        r *= 0.45;
        g *= 0.45;
        b *= 0.45;
      }

      aImg.data[i] = Math.max(0, Math.min(255, r));
      aImg.data[i + 1] = Math.max(0, Math.min(255, g));
      aImg.data[i + 2] = Math.max(0, Math.min(255, b));
      aImg.data[i + 3] = 255;
      height[idx] = grain * 0.8 - seam * 0.65;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  return {
    map: configureColorTex(new THREE.CanvasTexture(albedoC), maxAniso, 2),
    normal: configureDataTex(buildNormalFromHeight(height, size, 2.8), maxAniso, 2),
  };
}

function createBrassSet(size: number, maxAniso: number) {
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const rowStreak = smoothNoise(0.5, (y / size) * 64, 64, 41);
    for (let x = 0; x < size; x++) {
      const fine = smoothNoise((x / size) * 8, (y / size) * 96, 96, 83);
      const pat = fbmTileable(x / size, y / size, 6, 3, 19);
      const v = rowStreak * 0.5 + fine * 0.35 + pat * 0.15;
      const idx = y * size + x;
      const i = idx * 4;
      height[idx] = v;

      aImg.data[i] = Math.round(218 + (v - 0.5) * 34);
      aImg.data[i + 1] = Math.round(176 + (v - 0.5) * 30);
      aImg.data[i + 2] = Math.round(98 + (v - 0.5) * 24);
      aImg.data[i + 3] = 255;

      const rv = Math.round((0.16 + v * 0.22) * 255);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return {
    map: configureColorTex(new THREE.CanvasTexture(albedoC), maxAniso, 1),
    roughness: configureDataTex(new THREE.CanvasTexture(roughC), maxAniso, 1),
    normal: configureDataTex(buildNormalFromHeight(height, size, 1.5), maxAniso, 1),
  };
}

function createCourtyardFloorSet(size: number, maxAniso: number) {
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const ctx = albedoC.getContext('2d')!;

  const emissiveC = document.createElement('canvas');
  emissiveC.width = size;
  emissiveC.height = size;
  const eCtx = emissiveC.getContext('2d')!;

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  const heightC = document.createElement('canvas');
  heightC.width = size;
  heightC.height = size;
  const hCtx = heightC.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  // Deep weathered ashlar basalt-limestone terrace tone so golden sacred channels pop with contrast!
  const grad = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.52);
  grad.addColorStop(0, '#5a534a');
  grad.addColorStop(0.45, '#4b453d');
  grad.addColorStop(0.8, '#3b3630');
  grad.addColorStop(1, '#2f2b27');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#9c9c9c';
  rCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#888888';
  hCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 950; i++) {
    const px = hash2(i, 1, 5) * size;
    const py = hash2(i, 2, 5) * size;
    const rad = 10 + hash2(i, 3, 5) * 42;
    const dark = hash2(i, 4, 5) > 0.45;
    const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, dark ? 'rgba(24,22,20,0.16)' : 'rgba(138,128,112,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();

    // Subtle specular moisture sheen puddles in carved paving joints
    if (i % 5 === 0) {
      rCtx.fillStyle = 'rgba(72,72,72,0.22)';
      rCtx.beginPath();
      rCtx.arc(px, py, rad * 0.7, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  const ringRadii = [0.195, 0.245, 0.305, 0.365, 0.425, 0.482];
  ringRadii.forEach((rf, idx) => {
    const r = size * rf;
    ctx.strokeStyle = 'rgba(24,20,18,0.68)';
    ctx.lineWidth = idx === 1 || idx === 3 ? 4.2 : 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    hCtx.strokeStyle = '#242424';
    hCtx.lineWidth = 4.2;
    hCtx.beginPath();
    hCtx.arc(cx, cy, r, 0, Math.PI * 2);
    hCtx.stroke();

    const count = 20 + idx * 8;
    const inner = idx === 0 ? size * 0.16 : size * ringRadii[idx - 1];
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + idx * 0.19;
      ctx.strokeStyle = 'rgba(26,22,18,0.52)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();

      hCtx.strokeStyle = '#323232';
      hCtx.lineWidth = 2.6;
      hCtx.beginPath();
      hCtx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      hCtx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      hCtx.stroke();
    }
  });

  // Recessed Glowing Golden Sacred Geometry Terrace Channels (Video 2 look!)
  const drawRecessedGoldPath = (
    drawPath: (c: CanvasRenderingContext2D) => void,
    lineW: number,
    glowHex = '#ffcb6b'
  ) => {
    ctx.save();
    ctx.strokeStyle = '#e7b85a';
    ctx.lineWidth = lineW;
    ctx.beginPath();
    drawPath(ctx);
    ctx.stroke();
    ctx.restore();

    eCtx.save();
    eCtx.strokeStyle = glowHex;
    eCtx.shadowColor = glowHex;
    eCtx.shadowBlur = lineW * 3.8;
    eCtx.lineWidth = lineW;
    eCtx.beginPath();
    drawPath(eCtx);
    eCtx.stroke();
    eCtx.restore();

    rCtx.save();
    rCtx.strokeStyle = '#242424';
    rCtx.lineWidth = lineW + 2;
    rCtx.beginPath();
    drawPath(rCtx);
    rCtx.stroke();
    rCtx.restore();

    hCtx.save();
    hCtx.strokeStyle = '#404040';
    hCtx.lineWidth = lineW + 2;
    hCtx.beginPath();
    drawPath(hCtx);
    hCtx.stroke();
    hCtx.restore();
  };

  drawRecessedGoldPath((c) => c.arc(cx, cy, size * 0.215, 0, Math.PI * 2), 3.6, '#ffd27a');
  drawRecessedGoldPath((c) => c.arc(cx, cy, size * 0.28, 0, Math.PI * 2), 2.2, '#f5ba58');
  drawRecessedGoldPath((c) => c.arc(cx, cy, size * 0.355, 0, Math.PI * 2), 4.0, '#ffd986');
  drawRecessedGoldPath((c) => c.arc(cx, cy, size * 0.448, 0, Math.PI * 2), 3.4, '#ffca68');

  // Ornamental interlocking geometric diamond fretwork ring between 0.355 and 0.448
  const steps = 48;
  drawRecessedGoldPath((c) => {
    for (let i = 0; i < steps; i++) {
      const a0 = (i / steps) * Math.PI * 2;
      const aMid = ((i + 0.5) / steps) * Math.PI * 2;
      const a1 = ((i + 1) / steps) * Math.PI * 2;
      const rIn = size * 0.372;
      const rOut = size * 0.43;
      c.moveTo(cx + Math.cos(a0) * rIn, cy + Math.sin(a0) * rIn);
      c.lineTo(cx + Math.cos(aMid) * rOut, cy + Math.sin(aMid) * rOut);
      c.lineTo(cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn);
    }
  }, 1.8, '#e8a848');

  // 16 Glowing radial golden ley lines radiating outward
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    drawRecessedGoldPath(
      (c) => {
        c.moveTo(cx + Math.cos(a) * size * 0.185, cy + Math.sin(a) * size * 0.185);
        c.lineTo(cx + Math.cos(a) * size * 0.455, cy + Math.sin(a) * size * 0.455);
      },
      i % 4 === 0 ? 3.8 : 2.0,
      i % 4 === 0 ? '#ffe094' : '#f2b755'
    );
  }

  const hData = hCtx.getImageData(0, 0, size, size).data;
  const hArr = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    hArr[i] = hData[i * 4] / 255;
  }

  return {
    map: configureColorTex(new THREE.CanvasTexture(albedoC), maxAniso, 1),
    emissive: configureColorTex(new THREE.CanvasTexture(emissiveC), maxAniso, 1),
    roughness: configureDataTex(new THREE.CanvasTexture(roughC), maxAniso, 1),
    normal: configureDataTex(buildNormalFromHeight(hArr, size, 3.2), maxAniso, 1),
  };
}

function createCavernMandalaSet(size: number, maxAniso: number) {
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const ctx = albedoC.getContext('2d')!;

  const emissiveC = document.createElement('canvas');
  emissiveC.width = size;
  emissiveC.height = size;
  const eCtx = emissiveC.getContext('2d')!;

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rCtx = roughC.getContext('2d')!;

  const heightC = document.createElement('canvas');
  heightC.width = size;
  heightC.height = size;
  const hCtx = heightC.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.5);
  grad.addColorStop(0, '#2a3546');
  grad.addColorStop(0.5, '#202838');
  grad.addColorStop(1, '#141a24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#5c5c5c';
  rCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const px = hash2(i, 7, 23) * size;
    const py = hash2(i, 9, 23) * size;
    const rad = 20 + hash2(i, 11, 23) * 58;
    const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, hash2(i, 13, 23) > 0.5 ? 'rgba(98,136,158,0.09)' : 'rgba(14,18,24,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const drawGlowStroke = (
    drawPath: (c: CanvasRenderingContext2D) => void,
    goldColor: string,
    glowColor: string,
    lineW: number
  ) => {
    ctx.save();
    ctx.strokeStyle = goldColor;
    ctx.lineWidth = lineW;
    ctx.beginPath();
    drawPath(ctx);
    ctx.stroke();
    ctx.restore();

    eCtx.save();
    eCtx.strokeStyle = glowColor;
    eCtx.shadowColor = glowColor;
    eCtx.shadowBlur = lineW * 3.5;
    eCtx.lineWidth = lineW;
    eCtx.beginPath();
    drawPath(eCtx);
    eCtx.stroke();
    eCtx.restore();

    rCtx.save();
    rCtx.strokeStyle = '#202020';
    rCtx.lineWidth = lineW + 2;
    rCtx.beginPath();
    drawPath(rCtx);
    rCtx.stroke();
    rCtx.restore();

    hCtx.save();
    hCtx.strokeStyle = '#d4d4d4';
    hCtx.lineWidth = lineW + 2;
    hCtx.beginPath();
    drawPath(hCtx);
    hCtx.stroke();
    hCtx.restore();
  };

  [0.14, 0.24, 0.34, 0.38, 0.44, 0.475].forEach((rf, i) => {
    const glow = i === 1 || i === 3 ? '#f4c56a' : i === 4 ? '#5ed2de' : '#d6a54f';
    drawGlowStroke((c) => c.arc(cx, cy, size * rf, 0, Math.PI * 2), '#e5bd6c', glow, i === 3 ? 3.4 : 2.2);
  });

  const fr = size * 0.08;
  drawGlowStroke((c) => c.arc(cx, cy, fr, 0, Math.PI * 2), '#f2cb79', '#f7ca70', 2.4);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    drawGlowStroke((c) => c.arc(cx + Math.cos(a) * fr, cy + Math.sin(a) * fr, fr, 0, Math.PI * 2), '#ecc46e', '#f2bd62', 2.0);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const dist = i % 2 === 0 ? fr * 2 : fr * Math.sqrt(3);
    drawGlowStroke(
      (c) => c.arc(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, fr, 0, Math.PI * 2),
      '#d5b26c',
      i % 2 === 0 ? '#5fd4e0' : '#d9a756',
      1.4
    );
  }

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const inner = i % 2 === 0 ? 0.24 : 0.34;
    drawGlowStroke(
      (c) => {
        c.moveTo(cx + Math.cos(a) * size * inner, cy + Math.sin(a) * size * inner);
        c.lineTo(cx + Math.cos(a) * size * 0.475, cy + Math.sin(a) * size * 0.475);
      },
      '#dcb568',
      i % 6 === 0 ? '#f6cc76' : i % 2 === 0 ? '#6ad7e0' : '#b79cf2',
      i % 6 === 0 ? 2.8 : 1.4
    );
  }

  const hData = hCtx.getImageData(0, 0, size, size).data;
  const hArr = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    hArr[i] = hData[i * 4] / 255;
  }

  return {
    map: configureColorTex(new THREE.CanvasTexture(albedoC), maxAniso, 1),
    emissive: configureColorTex(new THREE.CanvasTexture(emissiveC), maxAniso, 1),
    roughness: configureDataTex(new THREE.CanvasTexture(roughC), maxAniso, 1),
    normal: configureDataTex(buildNormalFromHeight(hArr, size, 3.1), maxAniso, 1),
  };
}

function createGlowSprite(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.14, 'rgba(255,248,224,0.55)');
  g.addColorStop(0.32, 'rgba(255,236,195,0.1)');
  g.addColorStop(0.55, 'rgba(255,236,195,0.0)');
  g.addColorStop(1, 'rgba(255,236,195,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadow(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(12,10,8,0.58)');
  g.addColorStop(0.52, 'rgba(12,10,8,0.24)');
  g.addColorStop(1, 'rgba(12,10,8,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createBarkSet(size: number, maxAniso: number) {
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const aCtx = albedoC.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const ridge = fbmTileable(u * 3.0, v * 0.5, 10, 4, 67);
      const streak = Math.sin((u * 18 + ridge * 3.8) * Math.PI * 2) * 0.5 + 0.5;
      const val = ridge * 0.6 + streak * 0.4;
      const idx = y * size + x;
      const i = idx * 4;
      height[idx] = val;
      aImg.data[i] = Math.round(78 + val * 48);
      aImg.data[i + 1] = Math.round(64 + val * 40);
      aImg.data[i + 2] = Math.round(48 + val * 30);
      aImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  return {
    map: configureColorTex(new THREE.CanvasTexture(albedoC), maxAniso, 2),
    normal: configureDataTex(buildNormalFromHeight(height, size, 3.6), maxAniso, 2),
  };
}

export function generateProceduralTextures(maxAniso: number): ProceduralTexturePack {
  const limestone = createStoneSet(1024, maxAniso, {
    baseRGB: [216, 204, 182],
    veinRGB: [236, 226, 208],
    darkRGB: [142, 128, 108],
    bandFactor: 0.28,
    roughMin: 0.48,
    roughMax: 0.8,
    normalStrength: 2.5,
    seed: 11,
    tileRepeat: 2,
    ashlarCourses: 6,
  });

  const travertine = createStoneSet(1024, maxAniso, {
    baseRGB: [210, 188, 158],
    veinRGB: [234, 218, 192],
    darkRGB: [130, 106, 80],
    bandFactor: 0.68,
    roughMin: 0.44,
    roughMax: 0.82,
    normalStrength: 2.9,
    seed: 29,
    tileRepeat: 2,
    ashlarCourses: 5,
  });

  const cavernWall = createStoneSet(1024, maxAniso, {
    baseRGB: [44, 52, 68],
    veinRGB: [98, 110, 128],
    darkRGB: [18, 22, 32],
    bandFactor: 0.58,
    roughMin: 0.22,
    roughMax: 0.68,
    normalStrength: 3.4,
    seed: 53,
    tileRepeat: 3,
    ashlarCourses: 4,
  });

  const obsidianMarble = createStoneSet(1024, maxAniso, {
    baseRGB: [24, 28, 34],
    veinRGB: [198, 162, 92],
    darkRGB: [10, 12, 16],
    bandFactor: 0.42,
    roughMin: 0.14,
    roughMax: 0.42,
    normalStrength: 2.2,
    seed: 91,
    tileRepeat: 2,
    ashlarCourses: 1,
  });

  const glacialIce = createGlacialIceSet(512, maxAniso);
  const woodPlank = createWoodPlankSet(512, maxAniso);
  const walnutWood = createWoodPlankSet(512, maxAniso);
  const walnutRoughC = document.createElement('canvas');
  walnutRoughC.width = 512;
  walnutRoughC.height = 512;
  const wrCtx = walnutRoughC.getContext('2d')!;
  wrCtx.fillStyle = '#5c5c5c';
  wrCtx.fillRect(0, 0, 512, 512);
  const walnutRoughness = configureDataTex(new THREE.CanvasTexture(walnutRoughC), maxAniso, 2);

  const brass = createBrassSet(256, maxAniso);
  const courtyardFloor = createCourtyardFloorSet(1024, maxAniso);
  const cavernFloor = createCavernMandalaSet(1024, maxAniso);
  const bark = createBarkSet(512, maxAniso);
  const glowSprite = createGlowSprite();
  const contactShadow = createContactShadow();

  const akashicCanvas = document.createElement('canvas');
  akashicCanvas.width = 512;
  akashicCanvas.height = 768;
  const aCtx = akashicCanvas.getContext('2d')!;
  const aGrad = aCtx.createLinearGradient(0, 0, 0, 768);
  aGrad.addColorStop(0, 'rgba(30, 62, 82, 0.94)');
  aGrad.addColorStop(0.5, 'rgba(18, 44, 66, 0.96)');
  aGrad.addColorStop(1, 'rgba(28, 48, 76, 0.94)');
  aCtx.fillStyle = aGrad;
  aCtx.fillRect(0, 0, 512, 768);

  aCtx.strokeStyle = 'rgba(245, 206, 122, 0.88)';
  aCtx.lineWidth = 4;
  aCtx.strokeRect(28, 28, 456, 712);
  aCtx.strokeStyle = 'rgba(116, 224, 236, 0.5)';
  aCtx.lineWidth = 2;
  aCtx.strokeRect(42, 42, 428, 684);

  aCtx.save();
  aCtx.translate(256, 152);
  aCtx.strokeStyle = '#f8d27d';
  aCtx.lineWidth = 2.6;
  aCtx.beginPath();
  aCtx.arc(0, 0, 52, 0, Math.PI * 2);
  aCtx.stroke();
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    aCtx.beginPath();
    aCtx.arc(Math.cos(ang) * 26, Math.sin(ang) * 26, 26, 0, Math.PI * 2);
    aCtx.stroke();
  }
  aCtx.restore();

  for (let row = 0; row < 9; row++) {
    const y = 260 + row * 46;
    aCtx.strokeStyle = row % 2 === 0 ? 'rgba(248, 212, 130, 0.88)' : 'rgba(114, 226, 238, 0.78)';
    aCtx.lineWidth = row % 3 === 0 ? 2.4 : 1.6;
    aCtx.beginPath();
    const xStart = row === 4 ? 110 : 78;
    const xEnd = row === 4 ? 402 : 434;
    for (let x = xStart; x <= xEnd; x += 6) {
      const wave =
        Math.sin(x * 0.045 + row * 1.3) * (row % 2 === 0 ? 6.5 : 4.2) +
        Math.cos(x * 0.02 + row) * 2.5;
      if (x === xStart) aCtx.moveTo(x, y + wave);
      else aCtx.lineTo(x, y + wave);
    }
    aCtx.stroke();
  }

  const akashicTabletMap = configureColorTex(new THREE.CanvasTexture(akashicCanvas), maxAniso, 1);

  // 1024x1024 High-Definition Flat Terrain Ground Set (Crisp grass tufts, pebbles, warm earth)
  const gSize = 1024;
  const gAlbedoC = document.createElement('canvas');
  gAlbedoC.width = gSize;
  gAlbedoC.height = gSize;
  const gACtx = gAlbedoC.getContext('2d')!;
  const gAImg = gACtx.createImageData(gSize, gSize);

  const gRoughC = document.createElement('canvas');
  gRoughC.width = gSize;
  gRoughC.height = gSize;
  const gRCtx = gRoughC.getContext('2d')!;
  const gRImg = gRCtx.createImageData(gSize, gSize);

  const gHeight = new Float32Array(gSize * gSize);
  for (let y = 0; y < gSize; y++) {
    const v = y / gSize;
    for (let x = 0; x < gSize; x++) {
      const u = x / gSize;
      const macro = fbmTileable(u, v, 6, 4, 101);
      const mid = fbmTileable(u, v, 18, 3, 211);
      const micro = fbmTileable(u, v, 48, 2, 307);
      const blade = Math.sin((u * 64 + mid * 3.4) * Math.PI * 2) * 0.5 + 0.5;
      const idx = y * gSize + x;
      const i = idx * 4;

      const soilMix = Math.max(0, Math.min(1, (0.42 - macro) * 2.5));
      const mossMix = Math.max(0, Math.min(1, (mid - 0.56) * 2.3));
      const speck = (hash2(x, y, 409) - 0.5) * 16;

      let r = 82 + macro * 28 + micro * 18 + blade * 10;
      let g = 114 + macro * 32 + micro * 16 + blade * 12;
      let b = 58 + macro * 18 + micro * 12;

      r = r * (1 - soilMix) + (156 + mid * 24) * soilMix;
      g = g * (1 - soilMix) + (138 + mid * 20) * soilMix;
      b = b * (1 - soilMix) + (104 + mid * 16) * soilMix;

      r = r * (1 - mossMix * 0.48) + 52 * (mossMix * 0.48);
      g = g * (1 - mossMix * 0.48) + 86 * (mossMix * 0.48);
      b = b * (1 - mossMix * 0.48) + 44 * (mossMix * 0.48);

      gAImg.data[i] = Math.max(0, Math.min(255, r + speck));
      gAImg.data[i + 1] = Math.max(0, Math.min(255, g + speck));
      gAImg.data[i + 2] = Math.max(0, Math.min(255, b + speck * 0.7));
      gAImg.data[i + 3] = 255;

      gHeight[idx] = macro * 0.35 + mid * 0.35 + micro * 0.3 + blade * 0.16;
      const rv = Math.round((0.72 + (1 - micro) * 0.24) * 255);
      gRImg.data[i] = rv;
      gRImg.data[i + 1] = rv;
      gRImg.data[i + 2] = rv;
      gRImg.data[i + 3] = 255;
    }
  }
  gACtx.putImageData(gAImg, 0, 0);
  gRCtx.putImageData(gRImg, 0, 0);

  for (let p = 0; p < 820; p++) {
    const px = hash2(p, 1, 513) * gSize;
    const py = hash2(p, 2, 513) * gSize;
    const pr = 1.2 + hash2(p, 3, 513) * 2.8;
    const kind = hash2(p, 4, 513);
    if (kind > 0.88) {
      gACtx.fillStyle = 'rgba(244,234,184,0.68)';
    } else if (kind > 0.45) {
      gACtx.fillStyle = 'rgba(182,168,142,0.58)';
    } else {
      gACtx.fillStyle = 'rgba(116,104,84,0.54)';
    }
    gACtx.beginPath();
    gACtx.ellipse(px, py, pr * 1.25, pr * 0.85, hash2(p, 5, 513) * Math.PI, 0, Math.PI * 2);
    gACtx.fill();
  }

  const groundMap = configureColorTex(new THREE.CanvasTexture(gAlbedoC), maxAniso, 58);
  const groundRoughness = configureDataTex(new THREE.CanvasTexture(gRoughC), maxAniso, 58);
  const groundNormal = configureDataTex(buildNormalFromHeight(gHeight, gSize, 3.2), maxAniso, 58);

  // Dedicated high-detail Mediterranean courtyard flagstone PBR set
  const makePlaceholderCanvas = (size = 512, fill = '#d8ccb8') => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, size, size);
    return c;
  };
  const flagstoneMap = configureColorTex(new THREE.CanvasTexture(makePlaceholderCanvas(512, '#cbbba0')), maxAniso, 6);
  const flagstoneNormal = configureDataTex(new THREE.CanvasTexture(makePlaceholderCanvas(512, '#8080ff')), maxAniso, 6);
  const flagstoneRoughness = configureDataTex(new THREE.CanvasTexture(makePlaceholderCanvas(512, '#a8a8a8')), maxAniso, 6);

  // Dedicated macro raw linen/silk textile weave PBR set for lifelike character garments
  const fabricWeaveMap = configureColorTex(new THREE.CanvasTexture(makePlaceholderCanvas(512, '#e6dfd0')), maxAniso, 4);
  const fabricWeaveNormal = configureDataTex(new THREE.CanvasTexture(makePlaceholderCanvas(512, '#8080ff')), maxAniso, 4);
  const fabricWeaveRoughness = configureDataTex(new THREE.CanvasTexture(makePlaceholderCanvas(512, '#c8c8c8')), maxAniso, 4);

  // Crystal-clear 360 sky panorama with sunlit volumetric white cumulus clouds (zero haze)
  const skyLoader = new THREE.TextureLoader();
  const skyPanoramaMap = skyLoader.load(skyPanoramaUrl);
  skyPanoramaMap.colorSpace = THREE.SRGBColorSpace;
  skyPanoramaMap.wrapS = THREE.RepeatWrapping;
  skyPanoramaMap.wrapT = THREE.ClampToEdgeWrapping;
  skyPanoramaMap.anisotropy = maxAniso;

  // Upgrade material textures in-place from our high-definition photographic textures
  applyPhotoPbrToCanvasSet(realWoodUrl, [
    { albedo: woodPlank.map, normal: woodPlank.normal, normalStrength: 3.1 },
    {
      albedo: walnutWood.map,
      normal: walnutWood.normal,
      roughness: walnutRoughness,
      tint: [0.44, 0.31, 0.21],
      normalStrength: 3.4,
      roughMin: 0.28,
      roughMax: 0.58,
    },
  ]);
  applyPhotoPbrToCanvasSet(realBarkUrl, [
    { albedo: bark.map, normal: bark.normal, normalStrength: 4.4 },
  ]);
  applyPhotoPbrToCanvasSet(realMarbleUrl, [
    {
      albedo: obsidianMarble.map,
      normal: obsidianMarble.normal,
      roughness: obsidianMarble.roughness,
      tint: [0.95, 0.94, 0.92],
      normalStrength: 2.6,
      roughMin: 0.14,
      roughMax: 0.44,
    },
    {
      albedo: cavernWall.map,
      normal: cavernWall.normal,
      roughness: cavernWall.roughness,
      tint: [0.68, 0.78, 0.96],
      normalStrength: 3.4,
      roughMin: 0.24,
      roughMax: 0.62,
    },
  ]);
  applyPhotoPbrToCanvasSet(realStoneUrl, [
    {
      albedo: limestone.map,
      normal: limestone.normal,
      roughness: limestone.roughness,
      tint: [0.97, 0.94, 0.89],
      normalStrength: 3.8,
      roughMin: 0.46,
      roughMax: 0.82,
    },
    {
      albedo: travertine.map,
      normal: travertine.normal,
      roughness: travertine.roughness,
      tint: [0.95, 0.89, 0.80],
      normalStrength: 4.1,
      roughMin: 0.44,
      roughMax: 0.84,
    },
  ]);
  applyPhotoPbrToCanvasSet(realFlagstoneUrl, [
    {
      albedo: flagstoneMap,
      normal: flagstoneNormal,
      roughness: flagstoneRoughness,
      tint: [0.96, 0.94, 0.90],
      normalStrength: 4.2,
      roughMin: 0.56,
      roughMax: 0.90,
    },
  ]);
  applyPhotoPbrToCanvasSet(realFabricUrl, [
    {
      albedo: fabricWeaveMap,
      normal: fabricWeaveNormal,
      roughness: fabricWeaveRoughness,
      normalStrength: 3.4,
      roughMin: 0.68,
      roughMax: 0.94,
    },
  ]);
  applyPhotoPbrToCanvasSet(realMeadowUrl, [
    {
      albedo: groundMap,
      normal: groundNormal,
      roughness: groundRoughness,
      tint: [0.94, 0.96, 0.88],
      normalStrength: 4.4,
      roughMin: 0.74,
      roughMax: 0.98,
    },
  ]);

  const all: THREE.Texture[] = [
    limestone.map,
    limestone.normal,
    limestone.roughness,
    travertine.map,
    travertine.normal,
    travertine.roughness,
    obsidianMarble.map,
    obsidianMarble.normal,
    obsidianMarble.roughness,
    brass.map,
    brass.normal,
    brass.roughness,
    courtyardFloor.map,
    courtyardFloor.emissive,
    courtyardFloor.normal,
    courtyardFloor.roughness,
    cavernFloor.map,
    cavernFloor.emissive,
    cavernFloor.normal,
    cavernFloor.roughness,
    cavernWall.map,
    cavernWall.normal,
    cavernWall.roughness,
    glacialIce.map,
    glacialIce.normal,
    glacialIce.roughness,
    woodPlank.map,
    woodPlank.normal,
    walnutWood.map,
    walnutWood.normal,
    walnutRoughness,
    bark.map,
    bark.normal,
    glowSprite,
    contactShadow,
    akashicTabletMap,
    groundMap,
    groundNormal,
    groundRoughness,
    flagstoneMap,
    flagstoneNormal,
    flagstoneRoughness,
    fabricWeaveMap,
    fabricWeaveNormal,
    fabricWeaveRoughness,
    skyPanoramaMap,
  ];

  const art = generateArtTextures(maxAniso);

  return {
    limestoneMap: limestone.map,
    limestoneNormal: limestone.normal,
    limestoneRoughness: limestone.roughness,
    travertineMap: travertine.map,
    travertineNormal: travertine.normal,
    travertineRoughness: travertine.roughness,
    obsidianMarbleMap: obsidianMarble.map,
    obsidianMarbleNormal: obsidianMarble.normal,
    obsidianMarbleRoughness: obsidianMarble.roughness,
    brassMap: brass.map,
    brassNormal: brass.normal,
    brassRoughness: brass.roughness,
    courtyardFloorMap: courtyardFloor.map,
    courtyardFloorEmissive: courtyardFloor.emissive,
    courtyardFloorNormal: courtyardFloor.normal,
    courtyardFloorRoughness: courtyardFloor.roughness,
    cavernFloorMap: cavernFloor.map,
    cavernFloorEmissive: cavernFloor.emissive,
    cavernFloorNormal: cavernFloor.normal,
    cavernFloorRoughness: cavernFloor.roughness,
    cavernWallMap: cavernWall.map,
    cavernWallNormal: cavernWall.normal,
    cavernWallRoughness: cavernWall.roughness,
    glacialIceMap: glacialIce.map,
    glacialIceNormal: glacialIce.normal,
    glacialIceRoughness: glacialIce.roughness,
    woodPlankMap: woodPlank.map,
    woodPlankNormal: woodPlank.normal,
    walnutWoodMap: walnutWood.map,
    walnutWoodNormal: walnutWood.normal,
    walnutWoodRoughness: walnutRoughness,
    barkMap: bark.map,
    barkNormal: bark.normal,
    glowSprite,
    contactShadow,
    akashicTabletMap,
    groundMap,
    groundNormal,
    groundRoughness,
    flagstoneMap,
    flagstoneNormal,
    flagstoneRoughness,
    fabricWeaveMap,
    fabricWeaveNormal,
    fabricWeaveRoughness,
    skyPanoramaMap,
    art,
    disposeAll: () => {
      all.forEach((t) => t.dispose());
      art.disposeAll();
    },
  };
}
