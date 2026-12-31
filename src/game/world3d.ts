import type { RealmLayer } from './data';

export interface Camera3D {
  x: number;
  y: number; // height above local floor (e.g. 1.72 first-person, 2.35 cinematic chase)
  z: number;
  yaw: number; // radians, 0 = North (-Z), +PI/2 = East (+X)
  pitch: number; // radians, >0 looks slightly down
  focal: number;
  viewW: number;
  viewH: number;
  // Precomputed basis vectors
  fx: number;
  fy: number;
  fz: number;
  rx: number;
  rz: number;
  ux: number;
  uy: number;
  uz: number;
  horizonY: number;
}

export interface ProjectedPoint {
  sx: number;
  sy: number;
  cz: number;
  scale: number;
}

export interface WorldProp3D {
  id: string;
  kind:
    | 'pillar'
    | 'archGate'
    | 'obelisk'
    | 'domePavilion'
    | 'hangar'
    | 'pagodaPillar'
    | 'treeOak'
    | 'treeCypress'
    | 'treePalm'
    | 'treeSakura'
    | 'treePine'
    | 'crystalSpire'
    | 'brazier'
    | 'rockCluster';
  x: number;
  y: number;
  z: number;
  yaw?: number;
  scale?: number;
  colorA?: string;
  colorB?: string;
  accent?: string;
  label?: string;
}

interface GroundPalette {
  plazaLight: [number, number, number];
  plazaDark: [number, number, number];
  trimGold: [number, number, number];
  pathStone: [number, number, number];
  outerBase: [number, number, number];
  outerAlt: [number, number, number];
  waterShallow: [number, number, number];
  waterDeep: [number, number, number];
  horizonTint: [number, number, number];
  sunWarmth: number;
  plazaRadius: number;
  waterRingMin: number;
  waterRingMax: number;
  hasWater: boolean;
  isDark: boolean;
}

const REALM_PALETTES: Record<RealmLayer, GroundPalette> = {
  surface: {
    plazaLight: [224, 212, 186],
    plazaDark: [188, 174, 148],
    trimGold: [228, 188, 108],
    pathStone: [208, 196, 172],
    outerBase: [68, 114, 58],
    outerAlt: [98, 142, 68],
    waterShallow: [42, 142, 162],
    waterDeep: [18, 84, 116],
    horizonTint: [232, 206, 168],
    sunWarmth: 1.08,
    plazaRadius: 17.5,
    waterRingMin: 18.2,
    waterRingMax: 22.8,
    hasWater: true,
    isDark: false,
  },
  hidden: {
    plazaLight: [34, 56, 78],
    plazaDark: [22, 38, 56],
    trimGold: [98, 224, 238],
    pathStone: [48, 76, 102],
    outerBase: [18, 30, 44],
    outerAlt: [28, 48, 66],
    waterShallow: [32, 148, 178],
    waterDeep: [12, 68, 96],
    horizonTint: [28, 62, 88],
    sunWarmth: 0.94,
    plazaRadius: 10.5,
    waterRingMin: 10.8,
    waterRingMax: 12.6,
    hasWater: true,
    isDark: true,
  },
  beyondIce: {
    plazaLight: [198, 218, 232],
    plazaDark: [152, 178, 198],
    trimGold: [124, 226, 244],
    pathStone: [168, 184, 196],
    outerBase: [56, 106, 76],
    outerAlt: [210, 234, 246],
    waterShallow: [44, 138, 174],
    waterDeep: [18, 74, 118],
    horizonTint: [176, 216, 242],
    sunWarmth: 1.02,
    plazaRadius: 16.0,
    waterRingMin: 21.0,
    waterRingMax: 26.5,
    hasWater: true,
    isDark: false,
  },
  atlantis: {
    plazaLight: [232, 236, 234],
    plazaDark: [190, 206, 212],
    trimGold: [236, 198, 108],
    pathStone: [214, 224, 226],
    outerBase: [48, 134, 118],
    outerAlt: [72, 162, 136],
    waterShallow: [42, 182, 204],
    waterDeep: [16, 106, 146],
    horizonTint: [164, 224, 236],
    sunWarmth: 1.08,
    plazaRadius: 14.5,
    waterRingMin: 15.0,
    waterRingMax: 21.5,
    hasWater: true,
    isDark: false,
  },
  tartaria: {
    plazaLight: [214, 194, 164],
    plazaDark: [168, 146, 118],
    trimGold: [232, 168, 86],
    pathStone: [188, 168, 140],
    outerBase: [78, 108, 62],
    outerAlt: [112, 132, 74],
    waterShallow: [54, 138, 152],
    waterDeep: [24, 82, 102],
    horizonTint: [228, 188, 136],
    sunWarmth: 1.06,
    plazaRadius: 16.5,
    waterRingMin: 20.0,
    waterRingMax: 24.0,
    hasWater: true,
    isDark: false,
  },
  lemuria: {
    plazaLight: [218, 224, 212],
    plazaDark: [174, 188, 174],
    trimGold: [118, 236, 198],
    pathStone: [196, 208, 194],
    outerBase: [46, 118, 76],
    outerAlt: [68, 148, 96],
    waterShallow: [46, 186, 168],
    waterDeep: [18, 104, 108],
    horizonTint: [158, 222, 206],
    sunWarmth: 1.05,
    plazaRadius: 14.5,
    waterRingMin: 16.5,
    waterRingMax: 21.5,
    hasWater: true,
    isDark: false,
  },
  shaolin: {
    plazaLight: [198, 192, 182],
    plazaDark: [154, 148, 138],
    trimGold: [216, 156, 78],
    pathStone: [178, 172, 162],
    outerBase: [56, 104, 62],
    outerAlt: [88, 128, 74],
    waterShallow: [54, 142, 144],
    waterDeep: [26, 86, 98],
    horizonTint: [212, 214, 202],
    sunWarmth: 1.04,
    plazaRadius: 15.5,
    waterRingMin: 19.5,
    waterRingMax: 23.0,
    hasWater: true,
    isDark: false,
  },
  antiquity: {
    plazaLight: [228, 198, 146],
    plazaDark: [192, 158, 104],
    trimGold: [242, 196, 88],
    pathStone: [214, 182, 128],
    outerBase: [186, 148, 96],
    outerAlt: [148, 118, 72],
    waterShallow: [38, 156, 168],
    waterDeep: [16, 88, 112],
    horizonTint: [238, 204, 146],
    sunWarmth: 1.1,
    plazaRadius: 15.5,
    waterRingMin: 18.5,
    waterRingMax: 22.8,
    hasWater: true,
    isDark: false,
  },
};

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hash2D(ix: number, iz: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return mix(mix(a, b, ux), mix(c, d, ux), uz);
}

function fbmNoise(x: number, z: number): number {
  return (
    valueNoise(x, z) * 0.56 +
    valueNoise(x * 2.13 + 7.1, z * 2.13 - 3.4) * 0.28 +
    valueNoise(x * 4.41 - 11.3, z * 4.41 + 9.2) * 0.16
  );
}

// =============================================================================
// 512x512 SEAMLESS STONE/TURF TILE + PROCEDURAL WORLD FLOOR SAMPLER
// =============================================================================

const TEX_SIZE = 256;
const stoneTileCache = new Map<RealmLayer, Float32Array>();

function getStoneDetailTile(realm: RealmLayer): Float32Array {
  const cached = stoneTileCache.get(realm);
  if (cached) return cached;

  const data = new Float32Array(TEX_SIZE * TEX_SIZE * 2); // [grain, bump]
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      // Seamless wrapped noise coordinates
      const u = x / TEX_SIZE;
      const v = y / TEX_SIZE;
      const nx = Math.cos(u * Math.PI * 2) * 2.6 + Math.sin(v * Math.PI * 2) * 0.4;
      const nz = Math.sin(u * Math.PI * 2) * 2.6 + Math.cos(v * Math.PI * 2) * 0.4;
      const grain = fbmNoise(nx + 12.4, nz + 8.7);
      const fine = hash2D(x, y) * 0.08;
      // Mortar seams every 64px in staggered ashlar coursing
      const row = Math.floor(y / 64);
      const offsetX = (x + (row % 2) * 128) % 128;
      const localY = y % 64;
      const nearEdge =
        offsetX < 3 || offsetX > 124 || localY < 3 || localY > 60 ? 0.55 : 1.0;

      const idx = (y * TEX_SIZE + x) * 2;
      data[idx] = clamp(0.78 + grain * 0.28 - fine, 0.35, 1.12);
      data[idx + 1] = nearEdge;
    }
  }
  stoneTileCache.set(realm, data);
  return data;
}

// =============================================================================
// CAMERA PROJECTION & GEOMETRY HELPERS
// =============================================================================

export function buildCamera3D(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  viewW: number,
  viewH: number,
  fovDeg = 64
): Camera3D {
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const fx0 = Math.sin(yaw);
  const fz0 = -Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = Math.sin(yaw);

  const fx = fx0 * cp;
  const fy = -sp;
  const fz = fz0 * cp;

  const ux = fx0 * sp;
  const uy = cp;
  const uz = fz0 * sp;

  const focal = (viewH * 0.5) / Math.tan(((fovDeg * Math.PI) / 180) * 0.5);
  const horizonY = viewH * 0.5 - Math.tan(pitch) * focal;

  return {
    x,
    y,
    z,
    yaw,
    pitch,
    focal,
    viewW,
    viewH,
    fx,
    fy,
    fz,
    rx,
    rz,
    ux,
    uy,
    uz,
    horizonY,
  };
}

export function projectPoint3D(cam: Camera3D, wx: number, wy: number, wz: number): ProjectedPoint | null {
  const dx = wx - cam.x;
  const dy = wy - cam.y;
  const dz = wz - cam.z;
  const cz = dx * cam.fx + dy * cam.fy + dz * cam.fz;
  if (cz <= 0.2) return null;
  const cx = dx * cam.rx + dz * cam.rz;
  const cy = dx * cam.ux + dy * cam.uy + dz * cam.uz;
  const invZ = cam.focal / cz;
  return {
    sx: cam.viewW * 0.5 + cx * invZ,
    sy: cam.viewH * 0.5 - cy * invZ,
    cz,
    scale: invZ,
  };
}

export function screenToWorldGround(cam: Camera3D, sx: number, sy: number): { x: number; z: number } | null {
  const nx = (sx - cam.viewW * 0.5) / cam.focal;
  const ny = (cam.viewH * 0.5 - sy) / cam.focal;
  const rayX = cam.fx + cam.rx * nx + cam.ux * ny;
  const rayY = cam.fy + cam.uy * ny;
  const rayZ = cam.fz + cam.rz * nx + cam.uz * ny;
  if (rayY >= -0.015) return null; // Looking above horizon or too grazing
  const t = -cam.y / rayY;
  if (t <= 0 || t > 180) return null;
  return {
    x: cam.x + t * rayX,
    z: cam.z + t * rayZ,
  };
}

// =============================================================================
// SOFTWARE 3D PERSPECTIVE GROUND & WATER CASTER (ULTRA-FAST SCANLINE RENDERER)
// =============================================================================

let offscreenGroundCanvas: HTMLCanvasElement | null = null;
let offscreenGroundCtx: CanvasRenderingContext2D | null = null;
let offscreenImageData: ImageData | null = null;

export function renderPerspectiveGround(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  realm: RealmLayer,
  time: number,
  bufW: number,
  bufH: number
): void {
  const palette = REALM_PALETTES[realm];
  const tile = getStoneDetailTile(realm);

  if (!offscreenGroundCanvas) {
    offscreenGroundCanvas = document.createElement('canvas');
    offscreenGroundCtx = offscreenGroundCanvas.getContext('2d');
  }
  if (!offscreenGroundCanvas || !offscreenGroundCtx) return;

  if (offscreenGroundCanvas.width !== bufW || offscreenGroundCanvas.height !== bufH) {
    offscreenGroundCanvas.width = bufW;
    offscreenGroundCanvas.height = bufH;
    offscreenImageData = offscreenGroundCtx.createImageData(bufW, bufH);
  }
  const imgData = offscreenImageData;
  if (!imgData) return;

  const pixels = imgData.data;
  const scaleY = cam.viewH / bufH;
  const startRow = Math.max(0, Math.floor(cam.horizonY / scaleY) + 1);
  if (startRow >= bufH) return;

  // Fill sky above horizon row transparently so the painted skybox shows cleanly
  const topByteEnd = startRow * bufW * 4;
  pixels.fill(0, 0, topByteEnd);

  const halfW = cam.viewW * 0.5;
  const halfH = cam.viewH * 0.5;
  const invFocal = 1 / cam.focal;
  const dxScreenStep = (cam.viewW / bufW) * invFocal;

  const [plR, plG, plB] = palette.plazaLight;
  const [pdR, pdG, pdB] = palette.plazaDark;
  const [trR, trG, trB] = palette.trimGold;
  const [paR, paG, paB] = palette.pathStone;
  const [obR, obG, obB] = palette.outerBase;
  const [oaR, oaG, oaB] = palette.outerAlt;
  const [wsR, wsG, wsB] = palette.waterShallow;
  const [wdR, wdG, wdB] = palette.waterDeep;
  const [hrR, hrG, hrB] = palette.horizonTint;

  const plazaR2 = palette.plazaRadius * palette.plazaRadius;
  const wMin = palette.waterRingMin;
  const wMax = palette.waterRingMax;

  for (let py = startRow; py < bufH; py++) {
    const sy = (py + 0.5) * scaleY;
    const ny = (halfH - sy) * invFocal;
    const rayY = cam.fy + cam.uy * ny;
    if (rayY >= -0.004) {
      const rowOffset = py * bufW * 4;
      pixels.fill(0, rowOffset, rowOffset + bufW * 4);
      continue;
    }

    const t = -cam.y / rayY;
    // Distance clarity factor (zero murky fog; subtle warm sunlight blend only near far horizon edge)
    const dist = Math.min(140, Math.abs(t));
    const horizonFade = dist > 56 ? Math.min(0.72, (dist - 56) / 68) : 0;

    // Base ray at sx = 0 (nx = -halfW * invFocal)
    const nx0 = -halfW * invFocal;
    let wx = cam.x + t * (cam.fx + cam.rx * nx0 + cam.ux * ny);
    let wz = cam.z + t * (cam.fz + cam.rz * nx0 + cam.uz * ny);
    const stepX = t * cam.rx * dxScreenStep;
    const stepZ = t * cam.rz * dxScreenStep;

    let idx = py * bufW * 4;

    for (let px = 0; px < bufW; px++) {
      const r2 = wx * wx + wz * wz;
      const absX = wx < 0 ? -wx : wx;
      const absZ = wz < 0 ? -wz : wz;

      // Sample seamless stone detail tile (1 tile = 4 meters)
      const tx = Math.floor(wx * 64) & 255;
      const tz = Math.floor(wz * 64) & 255;
      const tIdx = (tz * TEX_SIZE + tx) * 2;
      const grain = tile[tIdx];
      const mortar = tile[tIdx + 1];

      let r = obR;
      let g = obG;
      let b = obB;

      // Cardinal avenues crossing N/S and E/W up to 44 meters (bridging over water canals!)
      const onCardinalPath = (absX < 2.4 && absZ < 44) || (absZ < 2.4 && absX < 44);
      const onRingTrim =
        r2 < plazaR2 &&
        (Math.abs(Math.sqrt(r2) - 4.2) < 0.28 ||
          Math.abs(Math.sqrt(r2) - 10.2) < 0.26 ||
          Math.abs(Math.sqrt(r2) - (palette.plazaRadius - 0.55)) < 0.35);

      // Sunlit distance falloff so closer detail stays rich and vivid
      const nearLight = r2 < 450 ? palette.sunWarmth : 0.96;

      if (onRingTrim || (Math.abs(absX - 2.32) < 0.14 && absZ < 42) || (Math.abs(absZ - 2.32) < 0.14 && absX < 42)) {
        // Inlaid gilded / orichalcum sacred geometry trim
        r = trR * grain;
        g = trG * grain;
        b = trB * grain;
      } else if (onCardinalPath) {
        // Raised stone bridges and avenues with ashlar mortar seams
        const m = mortar * grain * nearLight;
        r = paR * m;
        g = paG * m;
        b = paB * m;
      } else if (r2 < plazaR2) {
        // Checkerboard / Radial travertine courtyard tiles
        const checker = ((Math.floor(wx * 0.5) + Math.floor(wz * 0.5)) & 1) === 0;
        const m = mortar * grain * nearLight;
        if (checker) {
          r = plR * m;
          g = plG * m;
          b = plB * m;
        } else {
          r = pdR * m;
          g = pdG * m;
          b = pdB * m;
        }
      } else {
        const distR = Math.sqrt(r2);
        if (palette.hasWater && distR >= wMin && distR <= wMax) {
          // Crystal clear shallow canal/moat with animated sunlit caustic ripples
          const depthT = Math.sin(((distR - wMin) / (wMax - wMin)) * Math.PI);
          const wave =
            Math.sin(wx * 1.4 + time * 1.9 + Math.cos(wz * 1.1)) * 0.5 +
            Math.cos(wz * 1.6 - time * 1.5) * 0.5;
          const glint = wave > 0.62 ? (wave - 0.62) * 185 : wave * 16;
          r = mix(wsR, wdR, depthT) + glint;
          g = mix(wsG, wdG, depthT) + glint * 1.05;
          b = mix(wsB, wdB, depthT) + glint * 1.12;
        } else {
          // Natural emerald meadow turf, alpine moss, sandstone dunes, or ice field
          const patch =
            0.5 + 0.5 * Math.sin(wx * 0.19 + Math.cos(wz * 0.23)) * Math.cos(wz * 0.17);
          const blade = 0.86 + ((hash2D(Math.floor(wx * 4), Math.floor(wz * 4)) - 0.5) * 0.24);
          r = mix(obR, oaR, patch) * blade;
          g = mix(obG, oaG, patch) * blade;
          b = mix(obB, oaB, patch) * blade;
        }
      }

      if (horizonFade > 0) {
        r = mix(r, hrR, horizonFade);
        g = mix(g, hrG, horizonFade);
        b = mix(b, hrB, horizonFade);
      }

      pixels[idx] = r < 0 ? 0 : r > 255 ? 255 : r;
      pixels[idx + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      pixels[idx + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      pixels[idx + 3] = 255;

      idx += 4;
      wx += stepX;
      wz += stepZ;
    }
  }

  offscreenGroundCtx.putImageData(imgData, 0, 0);

  // Draw smoothly upscaled perspective terrain strip onto main canvas
  const destTop = Math.max(0, Math.floor(startRow * scaleY) - 1);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    offscreenGroundCanvas,
    0,
    startRow,
    bufW,
    bufH - startRow,
    0,
    destTop,
    cam.viewW,
    cam.viewH - destTop + 2
  );
  ctx.restore();
}

// =============================================================================
// 360-DEGREE SEAMLESS SKYBOX + DISTANT CITADEL HORIZON PANORAMA
// =============================================================================

export function drawSkyPanorama360(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  img: HTMLImageElement | undefined,
  realm: RealmLayer,
  skyGradient: { top: string; mid: string; horizon: string }
): void {
  const palette = REALM_PALETTES[realm];
  const horizonDrawY = clamp(cam.horizonY + 12, cam.viewH * 0.14, cam.viewH * 0.92);

  // Base clear sky gradient above horizon
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonDrawY + 12);
  skyGrad.addColorStop(0, skyGradient.top);
  skyGrad.addColorStop(0.55, skyGradient.mid);
  skyGrad.addColorStop(1, skyGradient.horizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, cam.viewW, horizonDrawY + 14);

  if (img && img.complete && img.naturalWidth > 0) {
    // Wrap image smoothly across full 360° yaw using alternating mirror tiles for zero seams!
    const normYaw = (((cam.yaw / (Math.PI * 2)) % 1) + 1) % 1;
    // Let's cover ~120° FOV per tile => 3 full panorama slices across 360°
    const tileW = Math.max(cam.viewW * 1.15, cam.viewH * 2.05);
    const tileH = tileW * (img.naturalHeight / img.naturalWidth);
    // Align landscape's lower third right along cam.horizonY
    const srcHorizonFrac = realm === 'hidden' ? 0.72 : 0.64;
    const drawY = cam.horizonY - tileH * srcHorizonFrac + 8;

    const totalLoopW = tileW * 2; // normal + mirrored for seamless 360° panning
    const scrollX = (normYaw * tileW * 3) % totalLoopW;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, cam.viewW, horizonDrawY + 8);
    ctx.clip();

    const startTile = Math.floor(-scrollX / tileW) - 1;
    const endTile = Math.ceil((cam.viewW + scrollX) / tileW) + 1;

    for (let t = startTile; t <= endTile; t++) {
      const dx = t * tileW - scrollX;
      if (dx + tileW < -4 || dx > cam.viewW + 4) continue;
      const mirrored = ((t % 2) + 2) % 2 === 1;
      ctx.save();
      if (mirrored) {
        ctx.translate(dx + tileW, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, drawY, tileW + 2, tileH);
      } else {
        ctx.drawImage(img, dx, drawY, tileW + 2, tileH);
      }
      ctx.restore();
    }

    // Smoothly blend the base of distant citadels into the perspective ground horizon line
    const [hrR, hrG, hrB] = palette.horizonTint;
    const blendH = Math.max(26, cam.viewH * 0.08);
    const blendG = ctx.createLinearGradient(0, cam.horizonY - blendH * 0.6, 0, horizonDrawY + 8);
    blendG.addColorStop(0, `rgba(${hrR}, ${hrG}, ${hrB}, 0)`);
    blendG.addColorStop(0.75, `rgba(${hrR}, ${hrG}, ${hrB}, 0.55)`);
    blendG.addColorStop(1, `rgba(${hrR}, ${hrG}, ${hrB}, 0.88)`);
    ctx.fillStyle = blendG;
    ctx.fillRect(0, cam.horizonY - blendH * 0.6, cam.viewW, blendH * 1.4);

    ctx.restore();
  }
}

// =============================================================================
// REAL 3D ARCHITECTURAL & NATURE PROP GENERATORS PER REALM
// =============================================================================

export function buildRealmProps3D(realm: RealmLayer): WorldProp3D[] {
  const props: WorldProp3D[] = [];

  if (realm === 'surface') {
    // Inner courtyard fluted travertine columns around central circle (r = 14.5m)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      props.push({
        id: `surf-col-${i}`,
        kind: 'pillar',
        x: Math.cos(a) * 15.2,
        y: 0,
        z: Math.sin(a) * 15.2,
        scale: 1.08,
        colorA: '#dfd2b8',
        colorB: '#9e8f76',
        accent: '#f0ca78',
      });
    }
    // 4 Cardinal Archway Gates bridging N/S/E/W
    props.push(
      { id: 'gate-n', kind: 'archGate', x: 0, y: 0, z: -38, yaw: 0, scale: 1.35, accent: '#78e6f5', label: 'North Gate' },
      { id: 'gate-e', kind: 'archGate', x: 38, y: 0, z: 0, yaw: Math.PI / 2, scale: 1.35, accent: '#f2ca78', label: 'East Gate' },
      { id: 'gate-s', kind: 'archGate', x: 0, y: 0, z: 38, yaw: 0, scale: 1.35, accent: '#f2ca78', label: 'South Gate' },
      { id: 'gate-w', kind: 'archGate', x: -38, y: 0, z: 0, yaw: Math.PI / 2, scale: 1.35, accent: '#8cffc8', label: 'West Gate' }
    );
    // Outer ring of Mediterranean cypress & lush oaks across all 360°
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.18;
      const dist = 25 + (i % 3) * 6.5;
      // Keep cardinal pathways clear
      if (Math.abs(Math.cos(a)) < 0.16 || Math.abs(Math.sin(a)) < 0.16) continue;
      props.push({
        id: `surf-tree-${i}`,
        kind: i % 2 === 0 ? 'treeOak' : 'treeCypress',
        x: Math.cos(a) * dist,
        y: 0,
        z: Math.sin(a) * dist,
        scale: 0.9 + (i % 3) * 0.22,
      });
    }
    props.push({
      id: 'surf-library-dome',
      kind: 'domePavilion',
      x: 20.5,
      y: 0,
      z: 11.0,
      scale: 1.22,
      colorA: '#e2d4ba',
      colorB: '#b9934c',
      accent: '#f4ce78',
    });
  } else if (realm === 'hidden') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      props.push({
        id: `hid-col-${i}`,
        kind: 'crystalSpire',
        x: Math.cos(a) * 11.8,
        y: 0,
        z: Math.sin(a) * 11.8,
        scale: 1.05,
        accent: i % 2 === 0 ? '#67dde8' : '#f5c76e',
      });
    }
    props.push({ id: 'hid-arch', kind: 'archGate', x: 0, y: 0, z: -11.5, yaw: 0, scale: 1.1, accent: '#67dde8' });
  } else if (realm === 'atlantis') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.22;
      if (Math.abs(Math.cos(a)) < 0.16 || Math.abs(Math.sin(a)) < 0.16) continue;
      props.push({
        id: `atl-col-${i}`,
        kind: i % 2 === 0 ? 'pillar' : 'obelisk',
        x: Math.cos(a) * 13.8,
        y: 0,
        z: Math.sin(a) * 13.8,
        scale: 1.15,
        colorA: '#eef4f4',
        colorB: '#a6c4ca',
        accent: '#62e0ec',
      });
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.3;
      if (Math.abs(Math.cos(a)) < 0.18 || Math.abs(Math.sin(a)) < 0.18) continue;
      props.push({
        id: `atl-palm-${i}`,
        kind: 'treePalm',
        x: Math.cos(a) * 24.5,
        y: 0,
        z: Math.sin(a) * 24.5,
        scale: 1.05 + (i % 3) * 0.15,
      });
    }
    props.push({ id: 'atl-dome', kind: 'domePavilion', x: -19, y: 0, z: -9, scale: 1.3, colorA: '#edf5f5', colorB: '#62e0ec', accent: '#f7cf74' });
  } else if (realm === 'tartaria') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.25;
      props.push({
        id: `tar-dome-${i}`,
        kind: i % 2 === 0 ? 'domePavilion' : 'pillar',
        x: Math.cos(a) * (i % 2 === 0 ? 22 : 14.5),
        y: 0,
        z: Math.sin(a) * (i % 2 === 0 ? 22 : 14.5),
        scale: i % 2 === 0 ? 1.25 : 1.05,
        colorA: '#d9c5a6',
        colorB: '#48a496', // oxidized copper patina dome!
        accent: '#f0b865',
      });
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.15;
      if (Math.abs(Math.cos(a)) < 0.16 || Math.abs(Math.sin(a)) < 0.16) continue;
      props.push({
        id: `tar-tree-${i}`,
        kind: 'treeOak',
        x: Math.cos(a) * 27,
        y: 0,
        z: Math.sin(a) * 27,
        scale: 1.0,
      });
    }
  } else if (realm === 'lemuria') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.2;
      props.push({
        id: `lem-crys-${i}`,
        kind: i % 2 === 0 ? 'crystalSpire' : 'treePalm',
        x: Math.cos(a) * (i % 2 === 0 ? 13.8 : 23.5),
        y: 0,
        z: Math.sin(a) * (i % 2 === 0 ? 13.8 : 23.5),
        scale: 1.1,
        accent: '#7ce5d8',
      });
    }
    props.push({ id: 'lem-pav', kind: 'domePavilion', x: 18, y: 0, z: -8, scale: 1.18, colorA: '#e8eee8', colorB: '#5ad8b8', accent: '#f4c6a0' });
  } else if (realm === 'shaolin') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.28;
      if (Math.abs(Math.cos(a)) < 0.16 || Math.abs(Math.sin(a)) < 0.16) continue;
      props.push({
        id: `sha-pil-${i}`,
        kind: i % 2 === 0 ? 'pagodaPillar' : 'treeSakura',
        x: Math.cos(a) * (i % 2 === 0 ? 14.5 : 22.0),
        y: 0,
        z: Math.sin(a) * (i % 2 === 0 ? 14.5 : 22.0),
        scale: 1.12,
        accent: '#f094a8',
      });
    }
    props.push({ id: 'sha-gate', kind: 'archGate', x: 0, y: 0, z: -20, yaw: 0, scale: 1.2, accent: '#e66c54' });
  } else if (realm === 'antiquity') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.35;
      props.push({
        id: `ant-ob-${i}`,
        kind: i % 2 === 0 ? 'obelisk' : 'pillar',
        x: Math.cos(a) * 14.6,
        y: 0,
        z: Math.sin(a) * 14.6,
        scale: 1.2,
        colorA: '#d9b578',
        colorB: '#9e7840',
        accent: '#f5c768',
      });
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.18;
      if (Math.abs(Math.cos(a)) < 0.18 || Math.abs(Math.sin(a)) < 0.18) continue;
      props.push({
        id: `ant-palm-${i}`,
        kind: 'treePalm',
        x: Math.cos(a) * 24.5,
        y: 0,
        z: Math.sin(a) * 24.5,
        scale: 1.05,
      });
    }
  } else if (realm === 'beyondIce') {
    // Human-only Area 15 steel research hangars + glacial crystal formations + polar pines
    props.push(
      { id: 'ice-hangar-1', kind: 'hangar', x: 24, y: 0, z: -14, yaw: -0.4, scale: 1.4, label: 'AREA 15 HANGAR A' },
      { id: 'ice-hangar-2', kind: 'hangar', x: -24, y: 0, z: -16, yaw: 0.4, scale: 1.3, label: 'AREA 15 RESEARCH' }
    );
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.25;
      if (Math.abs(Math.cos(a)) < 0.16 || Math.abs(Math.sin(a)) < 0.16) continue;
      props.push({
        id: `ice-prop-${i}`,
        kind: i % 2 === 0 ? 'crystalSpire' : 'treePine',
        x: Math.cos(a) * (i % 2 === 0 ? 15.2 : 28.0),
        y: 0,
        z: Math.sin(a) * (i % 2 === 0 ? 15.2 : 28.0),
        scale: 1.15,
        accent: '#7be8f8',
      });
    }
  }

  return props;
}

// =============================================================================
// SHADED 3D PROP RENDERER (SUNLIT VOLUME + CONTACT SHADOWS)
// =============================================================================

export function drawWorldProp3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  prop: WorldProp3D,
  time: number
): void {
  const base = projectPoint3D(cam, prop.x, prop.y, prop.z);
  if (!base || base.cz > 120) return;

  const s = prop.scale ?? 1;
  const pxScale = base.scale * s;

  // Ground ambient contact shadow
  ctx.save();
  const shW = Math.max(8, pxScale * 1.35);
  const shH = Math.max(3, shW * 0.26);
  const shG = ctx.createRadialGradient(base.sx, base.sy + 1, 1, base.sx, base.sy + 1, shW);
  shG.addColorStop(0, 'rgba(6, 10, 14, 0.45)');
  shG.addColorStop(1, 'rgba(6, 10, 14, 0)');
  ctx.fillStyle = shG;
  ctx.beginPath();
  ctx.ellipse(base.sx, base.sy + 1, shW, shH, 0, 0, Math.PI * 2);
  ctx.fill();

  const colA = prop.colorA || '#dfd2b8';
  const colB = prop.colorB || '#8c7e68';
  const accent = prop.accent || '#f0ca78';

  if (prop.kind === 'pillar' || prop.kind === 'pagodaPillar') {
    const top = projectPoint3D(cam, prop.x, prop.y + 5.2 * s, prop.z);
    if (!top) {
      ctx.restore();
      return;
    }
    const w = Math.max(4, pxScale * 0.44);
    const h = Math.max(8, base.sy - top.sy);
    const grad = ctx.createLinearGradient(base.sx - w, 0, base.sx + w, 0);
    if (prop.kind === 'pagodaPillar') {
      grad.addColorStop(0, '#5a1612');
      grad.addColorStop(0.45, '#b62d22');
      grad.addColorStop(1, '#46100d');
    } else {
      grad.addColorStop(0, colB);
      grad.addColorStop(0.4, colA);
      grad.addColorStop(1, colB);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(base.sx - w, top.sy, w * 2, h);
    // Plinth & Classical Capital
    ctx.fillStyle = prop.kind === 'pagodaPillar' ? '#36322e' : colB;
    ctx.fillRect(base.sx - w * 1.38, base.sy - Math.max(4, h * 0.08), w * 2.76, Math.max(4, h * 0.08));
    ctx.fillStyle = prop.kind === 'pagodaPillar' ? '#d4a64c' : colA;
    ctx.fillRect(top.sx - w * 1.45, top.sy - Math.max(4, h * 0.09), w * 2.9, Math.max(4, h * 0.09));
  } else if (prop.kind === 'obelisk') {
    const tip = projectPoint3D(cam, prop.x, prop.y + 7.2 * s, prop.z);
    const neck = projectPoint3D(cam, prop.x, prop.y + 6.1 * s, prop.z);
    if (!tip || !neck) {
      ctx.restore();
      return;
    }
    const wb = Math.max(5, pxScale * 0.58);
    const wt = wb * 0.58;
    const g = ctx.createLinearGradient(base.sx - wb, 0, base.sx + wb, 0);
    g.addColorStop(0, colB);
    g.addColorStop(0.45, colA);
    g.addColorStop(1, '#584428');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(base.sx - wb, base.sy);
    ctx.lineTo(neck.sx - wt, neck.sy);
    ctx.lineTo(neck.sx + wt, neck.sy);
    ctx.lineTo(base.sx + wb, base.sy);
    ctx.closePath();
    ctx.fill();
    // Golden Pyramidion Cap
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(tip.sx, tip.sy);
    ctx.lineTo(neck.sx + wt, neck.sy);
    ctx.lineTo(neck.sx - wt, neck.sy);
    ctx.closePath();
    ctx.fill();
  } else if (prop.kind === 'archGate') {
    const yRot = prop.yaw ?? 0;
    const span = 2.6 * s;
    const h = 6.0 * s;
    const cxOff = Math.cos(yRot) * span;
    const czOff = Math.sin(yRot) * span;
    const pL0 = projectPoint3D(cam, prop.x - cxOff, prop.y, prop.z - czOff);
    const pR0 = projectPoint3D(cam, prop.x + cxOff, prop.y, prop.z + czOff);
    const pL1 = projectPoint3D(cam, prop.x - cxOff, prop.y + h, prop.z - czOff);
    const pR1 = projectPoint3D(cam, prop.x + cxOff, prop.y + h, prop.z + czOff);
    if (!pL0 || !pR0 || !pL1 || !pR1) {
      ctx.restore();
      return;
    }
    const pillarW = Math.max(4, pxScale * 0.45);
    const stoneG = ctx.createLinearGradient(pL0.sx, 0, pR0.sx, 0);
    stoneG.addColorStop(0, '#a6967c');
    stoneG.addColorStop(0.5, '#e8dcc2');
    stoneG.addColorStop(1, '#8c7e68');
    ctx.fillStyle = stoneG;
    // Left & Right Columns
    ctx.fillRect(pL0.sx - pillarW, pL1.sy, pillarW * 2, pL0.sy - pL1.sy);
    ctx.fillRect(pR0.sx - pillarW, pR1.sy, pillarW * 2, pR0.sy - pR1.sy);
    // Archway Lintel & Arch Crest
    ctx.strokeStyle = '#e8dcc2';
    ctx.lineWidth = Math.max(4, pillarW * 1.6);
    ctx.beginPath();
    ctx.moveTo(pL1.sx, pL1.sy);
    ctx.quadraticCurveTo((pL1.sx + pR1.sx) * 0.5, Math.min(pL1.sy, pR1.sy) - pillarW * 3.2, pR1.sx, pR1.sy);
    ctx.stroke();

    // Subtle luminous portal curtain inside the archway
    const midX = (pL0.sx + pR0.sx) * 0.5;
    const midY = (pL0.sy + pL1.sy) * 0.5;
    const pr = Math.max(12, Math.abs(pR0.sx - pL0.sx) * 0.48);
    const pg = ctx.createRadialGradient(midX, midY, 2, midX, midY, pr * 1.2);
    pg.addColorStop(0, `rgba(255, 255, 255, 0.25)`);
    pg.addColorStop(0.5, accent + '44');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(midX, midY, pr * 0.85, Math.max(14, (pL0.sy - pL1.sy) * 0.48), 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'domePavilion') {
    const top = projectPoint3D(cam, prop.x, prop.y + 6.4 * s, prop.z);
    if (!top) {
      ctx.restore();
      return;
    }
    const rW = Math.max(14, pxScale * 3.1);
    const colH = (base.sy - top.sy) * 0.58;
    // Lower stone colonnade
    for (let k = -2; k <= 2; k++) {
      const cx = base.sx + (k / 2) * rW * 0.78;
      ctx.fillStyle = k === 0 ? colA : colB;
      ctx.fillRect(cx - rW * 0.08, base.sy - colH, rW * 0.16, colH);
    }
    // Cornice entablature
    ctx.fillStyle = colA;
    ctx.fillRect(base.sx - rW * 1.05, base.sy - colH - rW * 0.14, rW * 2.1, rW * 0.16);
    // Sunlit architectural dome
    const domeY = base.sy - colH - rW * 0.12;
    const dg = ctx.createRadialGradient(base.sx - rW * 0.28, domeY - rW * 0.45, 2, base.sx, domeY, rW);
    dg.addColorStop(0, '#fff2cf');
    dg.addColorStop(0.45, colB);
    dg.addColorStop(1, '#263034');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(base.sx, domeY, rW * 0.88, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    // Finial spire
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1.5, pxScale * 0.08);
    ctx.beginPath();
    ctx.moveTo(base.sx, domeY - rW * 0.88);
    ctx.lineTo(base.sx, domeY - rW * 1.32);
    ctx.stroke();
  } else if (prop.kind === 'hangar') {
    const top = projectPoint3D(cam, prop.x, prop.y + 5.6 * s, prop.z);
    if (!top) {
      ctx.restore();
      return;
    }
    const w = Math.max(20, pxScale * 4.4);
    const h = Math.max(12, base.sy - top.sy);
    const metalG = ctx.createLinearGradient(base.sx - w, top.sy, base.sx + w, base.sy);
    metalG.addColorStop(0, '#4f5a64');
    metalG.addColorStop(0.5, '#8c9aa6');
    metalG.addColorStop(1, '#2d363e');
    ctx.fillStyle = metalG;
    ctx.beginPath();
    ctx.moveTo(base.sx - w, base.sy);
    ctx.lineTo(base.sx - w, base.sy - h * 0.45);
    ctx.quadraticCurveTo(base.sx, top.sy - h * 0.3, base.sx + w, base.sy - h * 0.45);
    ctx.lineTo(base.sx + w, base.sy);
    ctx.closePath();
    ctx.fill();
    // Dark Hangar Bay Opening
    ctx.fillStyle = '#0e161d';
    ctx.fillRect(base.sx - w * 0.56, base.sy - h * 0.52, w * 1.12, h * 0.52);
    if (prop.label && w > 34) {
      ctx.fillStyle = 'rgba(210, 232, 248, 0.85)';
      ctx.font = `700 ${Math.max(7, Math.round(w * 0.11))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(prop.label, base.sx, base.sy - h * 0.62);
    }
  } else if (prop.kind === 'crystalSpire') {
    const top = projectPoint3D(cam, prop.x, prop.y + 5.8 * s, prop.z);
    if (!top) {
      ctx.restore();
      return;
    }
    const w = Math.max(5, pxScale * 0.72);
    const h = Math.max(10, base.sy - top.sy);
    const pulse = 0.72 + 0.28 * Math.sin(time * 2.1 + prop.x);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.82 * pulse;
    ctx.beginPath();
    ctx.moveTo(top.sx, top.sy);
    ctx.lineTo(base.sx + w, base.sy - h * 0.25);
    ctx.lineTo(base.sx + w * 0.65, base.sy);
    ctx.lineTo(base.sx - w * 0.65, base.sy);
    ctx.lineTo(base.sx - w, base.sy - h * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(top.sx, top.sy);
    ctx.lineTo(base.sx, base.sy - h * 0.12);
    ctx.lineTo(base.sx - w, base.sy - h * 0.25);
    ctx.closePath();
    ctx.fill();
  } else {
    // Organic Shaded Trees (Oak, Cypress, Palm, Sakura, Polar Pine)
    const hMeters =
      prop.kind === 'treeCypress' ? 6.8 : prop.kind === 'treePalm' ? 6.2 : 5.6;
    const top = projectPoint3D(cam, prop.x, prop.y + hMeters * s, prop.z);
    if (!top) {
      ctx.restore();
      return;
    }
    const h = Math.max(10, base.sy - top.sy);
    const trunkW = Math.max(2, pxScale * 0.22);
    const sway = Math.sin(time * 1.4 + prop.x * 0.4) * Math.min(4, pxScale * 0.08);

    // Trunk
    ctx.fillStyle = '#4a3524';
    ctx.fillRect(base.sx - trunkW, base.sy - h * 0.56, trunkW * 2, h * 0.56);

    if (prop.kind === 'treeCypress') {
      const w = Math.max(6, h * 0.22);
      const cg = ctx.createLinearGradient(base.sx - w, top.sy, base.sx + w, base.sy);
      cg.addColorStop(0, '#3a6e38');
      cg.addColorStop(0.45, '#528e48');
      cg.addColorStop(1, '#1d3c22');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(base.sx + sway * 0.4, base.sy - h * 0.55, w, h * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'treePine') {
      const w = Math.max(8, h * 0.36);
      for (let tier = 0; tier < 3; tier++) {
        const ty = top.sy + tier * h * 0.22;
        const tw = w * (0.52 + tier * 0.26);
        const th = h * 0.34;
        ctx.fillStyle = tier === 0 ? '#3a6e54' : tier === 1 ? '#2c5842' : '#1e4030';
        ctx.beginPath();
        ctx.moveTo(base.sx + sway * (0.5 - tier * 0.15), ty);
        ctx.lineTo(base.sx + tw, ty + th);
        ctx.lineTo(base.sx - tw, ty + th);
        ctx.closePath();
        ctx.fill();
      }
    } else if (prop.kind === 'treePalm') {
      const crownY = top.sy + h * 0.16;
      ctx.strokeStyle = '#4c8e42';
      ctx.lineWidth = Math.max(2, pxScale * 0.22);
      ctx.lineCap = 'round';
      for (let f = -2; f <= 2; f++) {
        const fx = base.sx + f * h * 0.22 + sway;
        const fy = crownY + Math.abs(f) * h * 0.08;
        ctx.beginPath();
        ctx.moveTo(base.sx, crownY);
        ctx.quadraticCurveTo((base.sx + fx) * 0.5, crownY - h * 0.14, fx, fy);
        ctx.stroke();
      }
    } else {
      // Sunlit Oak / Sakura volumetric crown lobes
      const isSakura = prop.kind === 'treeSakura';
      const cR = Math.max(8, h * 0.34);
      const cy = top.sy + cR * 0.9;
      const g = ctx.createRadialGradient(base.sx - cR * 0.35 + sway, cy - cR * 0.3, 2, base.sx + sway, cy, cR * 1.2);
      if (isSakura) {
        g.addColorStop(0, '#ffd4e2');
        g.addColorStop(0.55, '#e888a8');
        g.addColorStop(1, '#8c3e58');
      } else {
        g.addColorStop(0, '#7cb85a');
        g.addColorStop(0.55, '#46823a');
        g.addColorStop(1, '#1e4220');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(base.sx + sway, cy, cR, 0, Math.PI * 2);
      ctx.arc(base.sx - cR * 0.55 + sway, cy + cR * 0.18, cR * 0.68, 0, Math.PI * 2);
      ctx.arc(base.sx + cR * 0.55 + sway, cy + cR * 0.18, cR * 0.68, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

// =============================================================================
// TOP-CENTER CARDINAL COMPASS HUD (360-DEGREE SPATIAL ORIENTATION)
// =============================================================================

export interface CompassPin {
  x: number;
  z: number;
  color: string;
  priority: number;
}

export function drawCompassHUD(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  camYaw: number,
  playerX: number,
  playerZ: number,
  pins: CompassPin[]
): void {
  const barW = Math.min(340, Math.max(200, viewW * 0.32));
  const barH = 26;
  const cx = viewW * 0.5;
  const topY = 16;

  ctx.save();
  // Subtle dark obsidian backing strip (no pill borders, crisp square architectural frame)
  ctx.fillStyle = 'rgba(8, 12, 20, 0.56)';
  ctx.strokeStyle = 'rgba(232, 207, 155, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(cx - barW * 0.5, topY, barW, barH, 4);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.rect(cx - barW * 0.5 + 4, topY, barW - 8, barH);
  ctx.clip();

  const cardinals: Array<{ label: string; angle: number; major: boolean }> = [
    { label: 'N', angle: 0, major: true },
    { label: 'NE', angle: Math.PI * 0.25, major: false },
    { label: 'E', angle: Math.PI * 0.5, major: true },
    { label: 'SE', angle: Math.PI * 0.75, major: false },
    { label: 'S', angle: Math.PI, major: true },
    { label: 'SW', angle: -Math.PI * 0.75, major: false },
    { label: 'W', angle: -Math.PI * 0.5, major: true },
    { label: 'NW', angle: -Math.PI * 0.25, major: false },
  ];

  const pxPerRad = barW / (Math.PI * 0.92);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const c of cardinals) {
    let diff = c.angle - camYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const x = cx + diff * pxPerRad;
    if (x < cx - barW * 0.5 - 14 || x > cx + barW * 0.5 + 14) continue;
    ctx.fillStyle = c.label === 'N' ? '#7be8f8' : c.major ? '#f6e7c4' : 'rgba(255,255,255,0.48)';
    ctx.font = c.major
      ? '700 10.5px "JetBrains Mono", monospace'
      : '500 8.5px "JetBrains Mono", monospace';
    ctx.fillText(c.label, x, topY + barH * 0.52);
  }

  // Nearby uncollected discovery / character pins on compass
  for (const p of pins) {
    const dx = p.x - playerX;
    const dz = p.z - playerZ;
    if (Math.hypot(dx, dz) < 1.2) continue;
    const ang = Math.atan2(dx, -dz);
    let diff = ang - camYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > Math.PI * 0.45) continue;
    const px = cx + diff * pxPerRad;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(px, topY + barH - 4, p.priority > 1 ? 2.6 : 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Center reticle notch
  ctx.save();
  ctx.fillStyle = '#e8cf9b';
  ctx.beginPath();
  ctx.moveTo(cx, topY + 2);
  ctx.lineTo(cx - 3.5, topY - 2);
  ctx.lineTo(cx + 3.5, topY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
