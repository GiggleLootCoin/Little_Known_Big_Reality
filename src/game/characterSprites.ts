import explorerWomanUrl from '../assets/images/hero_explorer_woman_1798741396719.jpg';
import rangerManUrl from '../assets/images/hero_ranger_man_1798741396988.jpg';
import mysticWomanUrl from '../assets/images/hero_mystic_woman_1798741397762.jpg';
import sageElderUrl from '../assets/images/hero_sage_elder_1798741398014.jpg';
import regalEmissaryUrl from '../assets/images/npc_regal_emissary_1798741400235.jpg';
import type { CharacterAppearance } from './characterTypes';
import type { CharacterDef, CharacterVisualStyle, TimeTravelGuestDef } from './data';

export type SpriteKey =
  | 'explorer_woman'
  | 'ranger_man'
  | 'mystic_woman'
  | 'sage_elder'
  | 'regal_emissary';

export interface ProcessedSprite {
  key: SpriteKey;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  aspect: number; // width / height
  portraitDataUrl: string;
}

export interface BespokeStyleSpec {
  cacheKey: string;
  baseKey: SpriteKey;
  robeRgb: [number, number, number];
  mantleRgb: [number, number, number];
  skinRgb: [number, number, number];
  hairRgb: [number, number, number];
  accentHex: string;
  removeWizardHat?: boolean;
  removeCrown?: boolean;
  monkShaved?: boolean;
  flipPose?: boolean;
  heightScale: number;
  widthScale: number;
  hasCoatOrSkirt: boolean;
}

const RAW_URLS: Record<SpriteKey, string> = {
  explorer_woman: explorerWomanUrl,
  ranger_man: rangerManUrl,
  mystic_woman: mysticWomanUrl,
  sage_elder: sageElderUrl,
  regal_emissary: regalEmissaryUrl,
};

const PORTRAIT_FOCUS: Record<SpriteKey, { cx: number; cy: number; size: number }> = {
  explorer_woman: { cx: 0.54, cy: 0.145, size: 0.34 },
  ranger_man: { cx: 0.50, cy: 0.135, size: 0.33 },
  mystic_woman: { cx: 0.52, cy: 0.145, size: 0.33 },
  sage_elder: { cx: 0.52, cy: 0.155, size: 0.36 },
  regal_emissary: { cx: 0.52, cy: 0.14, size: 0.33 },
};

const processedCache: Partial<Record<SpriteKey, ProcessedSprite>> = {};
const variantCache = new Map<string, ProcessedSprite>();
const listeners = new Set<() => void>();
let preloadStarted = false;

export function onSpritesReady(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function intToRgb(n: number): [number, number, number] {
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hexToRgb(hex: string): [number, number, number] {
  const c = (hex || '#e8cf9b').replace('#', '');
  const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c.padEnd(6, '8');
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [200, 170, 130];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function recolorPreservingLum(
  r: number,
  g: number,
  b: number,
  targetRgb: [number, number, number],
  strength: number
): [number, number, number] {
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const tLum = Math.max(0.18, (0.299 * targetRgb[0] + 0.587 * targetRgb[1] + 0.114 * targetRgb[2]) / 255);
  const shade = lum / Math.max(0.32, tLum * 0.85 + 0.25);
  const tr = clampByte(targetRgb[0] * Math.min(1.65, shade));
  const tg = clampByte(targetRgb[1] * Math.min(1.65, shade));
  const tb = clampByte(targetRgb[2] * Math.min(1.65, shade));
  return [
    clampByte(r + (tr - r) * strength),
    clampByte(g + (tg - g) * strength),
    clampByte(b + (tb - b) * strength),
  ];
}

/**
 * Clean studio-grade chroma-key cutout processor with flood-fill + green-spill removal.
 */
function processChromaSprite(key: SpriteKey, img: HTMLImageElement): ProcessedSprite {
  const srcW = img.naturalWidth || 768;
  const srcH = img.naturalHeight || 1024;
  const maxDim = 900;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { key, canvas: work, width: w, height: h, aspect: w / h, portraitDataUrl: '' };
  }

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const corners = [
    [4, 4],
    [w - 5, 4],
    [4, h - 5],
    [w - 5, h - 5],
  ];
  let br = 0;
  let bg = 0;
  let bb = 0;
  for (const [cx, cy] of corners) {
    const idx = (cy * w + cx) * 4;
    br += data[idx];
    bg += data[idx + 1];
    bb += data[idx + 2];
  }
  br /= corners.length;
  bg /= corners.length;
  bb /= corners.length;

  const bgScore = (r: number, g: number, b: number): number => {
    const maxRB = Math.max(r, b);
    const gExcess = g - maxRB;
    const dist = Math.hypot(r - br, g - bg, b - bb);
    const excessCut = gExcess > 34 ? (gExcess - 34) / 52 : 0;
    const distCut = dist < 138 && g > r + 22 && g > b + 22 ? (138 - dist) / 72 : 0;
    return Math.max(0, Math.min(1, Math.max(excessCut, distCut)));
  };

  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryPush = (px: number, py: number) => {
    if (px < 0 || py < 0 || px >= w || py >= h) return;
    const p = py * w + px;
    if (visited[p]) return;
    const idx = p * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const maxRB = Math.max(r, b);
    const isGreenish = g - maxRB > 20 && g > 74;
    if (isGreenish || bgScore(r, g, b) > 0.24) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const px = p % w;
    const py = (p - px) / w;
    tryPush(px + 1, py);
    tryPush(px - 1, py);
    tryPush(px, py + 1);
    tryPush(px, py - 1);
  }

  for (let p = 0; p < total; p++) {
    const idx = p * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const s = bgScore(r, g, b);

    if (visited[p]) {
      const alpha = s >= 0.82 ? 0 : Math.round((1 - s) * 255);
      data[idx + 3] = alpha;
    } else if (s > 0.7 && g - Math.max(r, b) > 54) {
      data[idx + 3] = 0;
    }

    if (data[idx + 3] > 0 && g > Math.max(r, b) + 5) {
      const maxRB = Math.max(r, b);
      const excess = g - maxRB;
      const kill = data[idx + 3] < 245 ? 0.94 : excess > 28 ? 0.8 : 0.48;
      data[idx + 1] = Math.round(g - excess * kill);
      if (data[idx + 3] < 210) {
        data[idx] = Math.min(255, Math.round(r + excess * 0.08));
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return { key, canvas: work, width: w, height: h, aspect: w / h, portraitDataUrl: '' };
  }

  const pad = 4;
  const tx = Math.max(0, minX - pad);
  const ty = Math.max(0, minY - pad);
  const tw = Math.min(w - tx, maxX - minX + 1 + pad * 2);
  const th = Math.min(h - ty, maxY - minY + 1 + pad * 2);

  const trimmed = document.createElement('canvas');
  trimmed.width = tw;
  trimmed.height = th;
  const tctx = trimmed.getContext('2d');
  if (tctx) {
    tctx.drawImage(work, tx, ty, tw, th, 0, 0, tw, th);
  }

  const pf = PORTRAIT_FOCUS[key];
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 128;
  pCanvas.height = 128;
  const pctx = pCanvas.getContext('2d');
  let portraitDataUrl = '';
  if (pctx) {
    const bgGrad = pctx.createRadialGradient(64, 42, 8, 64, 64, 88);
    bgGrad.addColorStop(0, '#3e3328');
    bgGrad.addColorStop(1, '#0d1118');
    pctx.fillStyle = bgGrad;
    pctx.fillRect(0, 0, 128, 128);

    const cropSize = Math.min(tw, th) * pf.size;
    const sx = Math.max(0, Math.min(tw - cropSize, tw * pf.cx - cropSize * 0.5));
    const sy = Math.max(0, Math.min(th - cropSize, th * pf.cy - cropSize * 0.45));
    pctx.drawImage(trimmed, sx, sy, cropSize, cropSize, 0, 0, 128, 128);
    portraitDataUrl = pCanvas.toDataURL('image/png');
  }

  return {
    key,
    canvas: trimmed,
    width: tw,
    height: th,
    aspect: tw / th,
    portraitDataUrl,
  };
}

/**
 * Generates an individually tailored photorealistic human sprite variant with luminance-preserving
 * wardrobe, skin tone, natural hair, silhouette proportions, and mirrored stance variations—
 * using 100% genuine studio human photographic detail with zero cartoon shapes.
 */
export function getBespokeVariantSprite(spec: BespokeStyleSpec): ProcessedSprite | null {
  const existing = variantCache.get(spec.cacheKey);
  if (existing) return existing;

  const base = processedCache[spec.baseKey];
  if (!base) return null;

  const w = base.width;
  const h = base.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return base;

  ctx.drawImage(base.canvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const baseKey = spec.baseKey;
  const [skinR, skinG, skinB] = spec.skinRgb;
  const skinShift =
    skinR !== 0 &&
    !(baseKey === 'sage_elder' && skinR > 210 && skinG > 170) &&
    !(baseKey === 'explorer_woman' && skinR > 210 && skinG > 170);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const idx = (y * w + x) * 4;
      const a = d[idx + 3];
      if (a < 18) continue;

      let r = d[idx];
      let g = d[idx + 1];
      let b = d[idx + 2];

      if (baseKey === 'sage_elder' && spec.removeWizardHat) {
        if (ny < 0.088 || (ny < 0.132 && (nx < 0.36 || nx > 0.69))) {
          d[idx + 3] = 0;
          continue;
        }
      }
      if (baseKey === 'regal_emissary' && spec.removeCrown && ny < 0.055) {
        d[idx + 3] = 0;
        continue;
      }

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;
      const isWarmSkin =
        r > 95 &&
        r > g + 10 &&
        g > b + 5 &&
        r - b < 98 &&
        (ny < 0.24 || ny > 0.42);

      // 1. Natural Skin Tone Calibration
      if (skinShift && isWarmSkin && ((ny < 0.22 && nx > 0.36 && nx < 0.68) || (ny > 0.44 && ny < 0.62))) {
        const [nr, ng, nb] = recolorPreservingLum(r, g, b, [skinR, skinG, skinB], 0.74);
        r = nr;
        g = ng;
        b = nb;
      }

      // 2. Natural Hair & Beard Grading
      if (ny < 0.34 && !isWarmSkin && sat < 48) {
        if (baseKey === 'sage_elder' && r > 110 && ny > 0.08 && nx > 0.34 && nx < 0.68) {
          const [nr, ng, nb] = recolorPreservingLum(r, g, b, spec.hairRgb, 0.8);
          r = nr;
          g = ng;
          b = nb;
        } else if (baseKey === 'mystic_woman' && ny < 0.34 && r > 112 && g > 78 && b < 118) {
          const [nr, ng, nb] = recolorPreservingLum(r, g, b, spec.hairRgb, 0.75);
          r = nr;
          g = ng;
          b = nb;
        } else if (baseKey === 'explorer_woman' && ny < 0.29 && r > 62 && g > 40 && b < 78 && nx > 0.26 && nx < 0.64) {
          const [nr, ng, nb] = recolorPreservingLum(r, g, b, spec.hairRgb, 0.62);
          r = nr;
          g = ng;
          b = nb;
        }
      }

      // 3. Luminance-Preserving Real-Cloth Wardrobe Color Calibration
      if (baseKey === 'explorer_woman') {
        if (ny > 0.16 && ny < 0.85 && r > 55 && r > g * 1.38 && r > b * 1.38) {
          const [nr, ng, nb] = recolorPreservingLum(r, g, b, spec.robeRgb, 0.88);
          r = nr;
          g = ng;
          b = nb;
        } else if (ny > 0.42 && ny < 0.82 && !isWarmSkin && sat < 24 && r < 110) {
          const [nr, ng, nb] = recolorPreservingLum(r, g, b, spec.mantleRgb, 0.5);
          r = nr;
          g = ng;
          b = nb;
        }
      } else if (baseKey === 'mystic_woman') {
        if (ny > 0.17 && ny < 0.84 && b > 55 && b > r * 1.28) {
          const [nr, ng, nb] = recolorPreservingLum(r, g, b, spec.robeRgb, 0.9);
          r = nr;
          g = ng;
          b = nb;
        } else if (ny > 0.21 && ny < 0.54 && r > 155 && g > 145 && b > 125) {
          const [nr, ng, nb] = recolorPreservingLum(r, g, b, spec.mantleRgb, 0.58);
          r = nr;
          g = ng;
          b = nb;
        }
      } else if (baseKey === 'regal_emissary') {
        if (ny > 0.16 && ny < 0.90 && r > 50 && r > g * 1.22 && sat > 18) {
          const [nr, ng, nb] = recolorPreservingLum(r, g, b, spec.robeRgb, 0.86);
          r = nr;
          g = ng;
          b = nb;
        } else if (ny > 0.24 && ny < 0.86 && r > 130 && g > 120 && b > 105 && !isWarmSkin) {
          const [nr, ng, nb] = recolorPreservingLum(r, g, b, spec.mantleRgb, 0.65);
          r = nr;
          g = ng;
          b = nb;
        }
      } else if (baseKey === 'sage_elder') {
        if (ny > 0.19 && ny < 0.86 && !isWarmSkin && b >= r - 8 && r < 145) {
          const [nr, ng, nb] = recolorPreservingLum(r, g, b, spec.robeRgb, 0.85);
          r = nr;
          g = ng;
          b = nb;
        } else if (ny > 0.24 && ny < 0.78 && !isWarmSkin && r > 70 && g > 55 && b < 85 && nx > 0.34 && nx < 0.66) {
          const [nr, ng, nb] = recolorPreservingLum(r, g, b, spec.mantleRgb, 0.72);
          r = nr;
          g = ng;
          b = nb;
        }
      } else if (baseKey === 'ranger_man') {
        if (ny > 0.16 && ny < 0.84 && !isWarmSkin && sat < 38) {
          const isOuterCoat = ny < 0.64 && (nx < 0.38 || nx > 0.58 || r < 72);
          const target = isOuterCoat ? spec.robeRgb : spec.mantleRgb;
          const [nr, ng, nb] = recolorPreservingLum(r, g, b, target, isOuterCoat ? 0.82 : 0.64);
          r = nr;
          g = ng;
          b = nb;
        }
      }

      d[idx] = r;
      d[idx + 1] = g;
      d[idx + 2] = b;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Horizontal pose mirroring so characters in the same realm stand with varied silhouettes
  let finalCanvas = canvas;
  if (spec.flipPose) {
    const flipped = document.createElement('canvas');
    flipped.width = w;
    flipped.height = h;
    const fctx = flipped.getContext('2d');
    if (fctx) {
      fctx.translate(w, 0);
      fctx.scale(-1, 1);
      fctx.drawImage(canvas, 0, 0);
      finalCanvas = flipped;
    }
  }

  const variant: ProcessedSprite = {
    key: baseKey,
    canvas: finalCanvas,
    width: w,
    height: h,
    aspect: w / h,
    portraitDataUrl: base.portraitDataUrl,
  };
  variantCache.set(spec.cacheKey, variant);
  return variant;
}

export function preloadCharacterSprites(onProgress?: (loaded: number, total: number) => void): void {
  if (preloadStarted) return;
  preloadStarted = true;
  const entries = Object.entries(RAW_URLS) as Array<[SpriteKey, string]>;
  let done = 0;
  for (const [key, url] of entries) {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      try {
        processedCache[key] = processChromaSprite(key, img);
      } catch {
        // Ignore processing edge case
      }
      done += 1;
      onProgress?.(done, entries.length);
      listeners.forEach((fn) => fn());
    };
    img.onerror = () => {
      done += 1;
      onProgress?.(done, entries.length);
    };
    img.src = url;
  }
}

export function getCharacterSprite(key: SpriteKey): ProcessedSprite | null {
  return processedCache[key] || null;
}

export function resolvePlayerSpriteKey(appearance?: Partial<CharacterAppearance>, profileId?: string): SpriteKey {
  if (profileId === 'preset-crimson-explorer' || profileId === 'preset-pirate-queen') return 'explorer_woman';
  if (profileId === 'preset-sea-captain' || profileId === 'preset-aviator' || profileId === 'preset-hooded-mystic') return 'ranger_man';
  if (profileId === 'preset-solar-sage') return 'mystic_woman';
  if (profileId === 'preset-elder-archivist') return 'sage_elder';
  if (profileId === 'preset-celestial-scholar') return 'regal_emissary';

  if (!appearance) return 'explorer_woman';
  if (appearance.facialHair && appearance.facialHair !== 'none') {
    return appearance.ageLook === 'mature' ? 'sage_elder' : 'ranger_man';
  }
  switch (appearance.archetype) {
    case 'scholar':
    case 'sage':
      return appearance.ageLook === 'mature' ? 'sage_elder' : 'mystic_woman';
    case 'mystic':
      return 'mystic_woman';
    case 'aviator':
    case 'nomad':
      return 'ranger_man';
    case 'warrior':
      return 'regal_emissary';
    case 'pirate':
    case 'explorer':
    default:
      return 'explorer_woman';
  }
}

export function buildPlayerBespokeSpec(appearance: CharacterAppearance, profileId?: string): BespokeStyleSpec {
  const baseKey = resolvePlayerSpriteKey(appearance, profileId);
  const primary = hexToRgb(appearance.primaryColor);
  const secondary = hexToRgb(appearance.secondaryColor);
  const skin = hexToRgb(appearance.skinTone);
  const hair = hexToRgb(appearance.hairColor);
  const hasCoat = baseKey === 'sage_elder' || baseKey === 'regal_emissary';
  const cacheKey = [
    'player',
    baseKey,
    appearance.primaryColor,
    appearance.secondaryColor,
    appearance.skinTone,
    appearance.hairColor,
    appearance.hatStyle,
  ].join('|');

  return {
    cacheKey,
    baseKey,
    robeRgb: primary,
    mantleRgb: secondary,
    skinRgb: skin,
    hairRgb: hair,
    accentHex: appearance.accentColor,
    removeWizardHat: baseKey === 'sage_elder' && appearance.hatStyle === 'none',
    removeCrown: baseKey === 'regal_emissary' && appearance.hatStyle === 'none',
    flipPose: false,
    heightScale: appearance.height || 1,
    widthScale: appearance.shoulderWidth || 1,
    hasCoatOrSkirt: hasCoat,
  };
}

export function resolveNpcSpriteKey(def: CharacterDef): SpriteKey {
  const id = def.id;
  if (
    id === 'lumen' ||
    id === 'amelia-earhart' ||
    id === 'tala-shaman' ||
    id === 'naya-medicine' ||
    id === 'aria-kestrel'
  ) {
    return 'explorer_woman';
  }
  if (
    id === 'sora' ||
    id === 'elena-vance' ||
    id === 'mara-voss' ||
    id === 'aurelia-unaging' ||
    id === 'lyra-astral' ||
    id === 'grandmother-water'
  ) {
    return 'mystic_woman';
  }
  if (
    id === 'cleopatra' ||
    id === 'enheduanna' ||
    id === 'mother-teresa'
  ) {
    return 'regal_emissary';
  }
  if (
    id === 'alder-wizard' ||
    id === 'leonardo-da-vinci' ||
    id === 'thoth' ||
    id === 'enoch-scribe' ||
    id === 'buddha' ||
    id === 'bodhidharma' ||
    id === 'hui-neng' ||
    id === 'elder-korai' ||
    id === 'nabu-sumer' ||
    id === 'imhotep' ||
    id === 'adapa-sumer' ||
    id === 'oren'
  ) {
    return 'sage_elder';
  }
  return 'ranger_man';
}

export function buildNpcBespokeSpec(def: CharacterDef): BespokeStyleSpec {
  const baseKey = resolveNpcSpriteKey(def);
  const style: CharacterVisualStyle = def.visualStyle;
  const keepWizardHat = style === 'wizard' || def.id === 'alder-wizard' || def.id === 'enoch-scribe';
  const keepCrown =
    style === 'egyptianQueen' || style === 'unaging' || def.id === 'cleopatra' || def.id === 'aurelia-unaging';

  const seed = def.id.split('').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 1), 0);
  const heightScale =
    def.id === 'mother-teresa'
      ? 0.91
      : def.id === 'chief-sitting-bear' || def.id === 'bodhidharma'
        ? 1.08
        : 0.94 + ((seed % 14) / 100);
  const widthScale = 0.93 + (((seed >> 2) % 13) / 100);
  const flipPose = seed % 2 === 1;

  return {
    cacheKey: `npc|${def.id}`,
    baseKey,
    robeRgb: intToRgb(def.robeColor),
    mantleRgb: intToRgb(def.mantleColor),
    skinRgb: intToRgb(def.skinColor),
    hairRgb: intToRgb(def.hairColor ?? 0x3b2c20),
    accentHex: def.accentHex,
    removeWizardHat: baseKey === 'sage_elder' && !keepWizardHat,
    removeCrown: baseKey === 'regal_emissary' && !keepCrown,
    monkShaved: style === 'shaolinMonk' || style === 'monk',
    flipPose,
    heightScale,
    widthScale,
    hasCoatOrSkirt: baseKey === 'sage_elder' || baseKey === 'regal_emissary',
  };
}

export function resolveGuestSpriteKey(guest: TimeTravelGuestDef): SpriteKey {
  const name = guest.name.toLowerCase();
  if (/cleopatra|queen|empress|amelia|marie|hypatia|ada|joan|aria|nefertiti|enheduanna|sappho|hatshepsut/.test(name)) {
    return 'regal_emissary';
  }
  if (/da vinci|leonardo|newton|einstein|socrates|plato|aristotle|confucius|buddha|lao|thoth|merlin|enoch|galileo|archimedes/.test(name)) {
    return 'sage_elder';
  }
  return 'ranger_man';
}

export function buildGuestBespokeSpec(guest: TimeTravelGuestDef): BespokeStyleSpec {
  const baseKey = resolveGuestSpriteKey(guest);
  const robeRgb = hexToRgb(guest.robeColorHex || guest.accentHex);
  const mantleRgb = hexToRgb(guest.accentHex);
  return {
    cacheKey: `guest|${guest.id}|${guest.name}`,
    baseKey,
    robeRgb,
    mantleRgb,
    skinRgb: [224, 184, 152],
    hairRgb: [72, 54, 42],
    accentHex: guest.accentHex,
    removeWizardHat: baseKey === 'sage_elder' && !/merlin|wizard/i.test(guest.name),
    removeCrown: baseKey === 'regal_emissary' && !/cleopatra|queen|empress|nefertiti/i.test(guest.name),
    flipPose: guest.name.length % 2 === 1,
    heightScale: 1.01,
    widthScale: 1.0,
    hasCoatOrSkirt: baseKey === 'sage_elder' || baseKey === 'regal_emissary',
  };
}

export function getNaturalCharacterFilter(idSeed: string): string {
  let h = 0;
  for (let i = 0; i < idSeed.length; i++) {
    h = (h * 31 + idSeed.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(h) % 6;
  const presets = [
    '',
    'brightness(0.97) contrast(1.03)',
    'brightness(1.03) saturate(1.04) contrast(1.02)',
    'brightness(0.98) contrast(1.04)',
    'brightness(1.01) saturate(0.96)',
    'brightness(0.99) contrast(1.02)',
  ];
  return presets[idx];
}
