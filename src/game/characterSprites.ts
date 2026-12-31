import explorerWomanUrl from '../assets/images/hero_explorer_woman_1798741396719.jpg';
import rangerManUrl from '../assets/images/hero_ranger_man_1798741396988.jpg';
import mysticWomanUrl from '../assets/images/hero_mystic_woman_1798741397762.jpg';
import sageElderUrl from '../assets/images/hero_sage_elder_1798741398014.jpg';
import regalEmissaryUrl from '../assets/images/npc_regal_emissary_1798741400235.jpg';
import timberWolfUrl from '../assets/images/companion_timber_wolf_1798741398541.jpg';
import type { CharacterAppearance } from './characterTypes';
import type { CharacterDef, TimeTravelGuestDef } from './data';

export type SpriteKey =
  | 'explorer_woman'
  | 'ranger_man'
  | 'mystic_woman'
  | 'sage_elder'
  | 'regal_emissary'
  | 'timber_wolf';

export interface ProcessedSprite {
  key: SpriteKey;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  aspect: number; // width / height
  portraitDataUrl: string;
}

const RAW_URLS: Record<SpriteKey, string> = {
  explorer_woman: explorerWomanUrl,
  ranger_man: rangerManUrl,
  mystic_woman: mysticWomanUrl,
  sage_elder: sageElderUrl,
  regal_emissary: regalEmissaryUrl,
  timber_wolf: timberWolfUrl,
};

// Close-up head/shoulders portrait framing per sprite (relative to trimmed cutout)
const PORTRAIT_FOCUS: Record<SpriteKey, { cx: number; cy: number; size: number }> = {
  explorer_woman: { cx: 0.54, cy: 0.145, size: 0.34 },
  ranger_man: { cx: 0.50, cy: 0.135, size: 0.33 },
  mystic_woman: { cx: 0.52, cy: 0.145, size: 0.33 },
  sage_elder: { cx: 0.52, cy: 0.155, size: 0.36 },
  regal_emissary: { cx: 0.52, cy: 0.14, size: 0.33 },
  timber_wolf: { cx: 0.78, cy: 0.25, size: 0.38 },
};

const processedCache: Partial<Record<SpriteKey, ProcessedSprite>> = {};
const listeners = new Set<() => void>();
let preloadStarted = false;

export function onSpritesReady(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/**
 * Clean, studio-grade chroma-key cutout processor using:
 * 1) Corner-sampled dynamic background color measurement
 * 2) Per-pixel green-excess distance matte for both pure #00FF00 and softer studio greenscreens
 * 3) Edge-connected perimeter flood-fill so interior clothing/eyes remain 100% intact
 * 4) Soft feathered alpha edge + green-spill neutralization so hair strands & fur blend seamlessly
 * 5) Automatic alpha bounding-box trim so every foot/paw sits accurately on the ground line
 */
function processChromaSprite(key: SpriteKey, img: HTMLImageElement): ProcessedSprite {
  const srcW = img.naturalWidth || 768;
  const srcH = img.naturalHeight || 1024;
  // Cap working canvas cleanly for crisp rendering + instant processing on mobile
  const maxDim = 920;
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

  // Sample average studio green from top-left, top-right, bottom-left, bottom-right corners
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

  const isWolf = key === 'timber_wolf';
  // How strongly a pixel behaves like the green studio background
  const bgScore = (r: number, g: number, b: number): number => {
    const maxRB = Math.max(r, b);
    const gExcess = g - maxRB; // High on greenscreen, near 0 or negative on skin/brown/red/gray/white
    const dr = r - br;
    const dg = g - bg;
    const db = b - bb;
    const dist = Math.hypot(dr, dg, db);
    // Normalize into 0..1 where 1 = unmistakable background
    if (isWolf) {
      // Wolf image has natural greenscreen + soft green-tinted floor shadow beneath paws
      const excessCut = gExcess > 24 ? (gExcess - 24) / 38 : 0;
      const distCut = dist < 118 && g > r + 14 && g > b + 14 ? (118 - dist) / 68 : 0;
      return Math.max(0, Math.min(1, Math.max(excessCut, distCut)));
    }
    const excessCut = gExcess > 36 ? (gExcess - 36) / 55 : 0;
    const distCut = dist < 135 && g > r + 24 && g > b + 24 ? (135 - dist) / 72 : 0;
    return Math.max(0, Math.min(1, Math.max(excessCut, distCut)));
  };

  // BFS flood-fill from image borders to identify true exterior background pixels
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
    // Allow generous green-dominant connectivity so gaps between legs/hair/tail clear cleanly
    const isGreenish = g - maxRB > (isWolf ? 14 : 22) && g > (isWolf ? 64 : 78);
    if (isGreenish || bgScore(r, g, b) > 0.25) {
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

  // Also clear small enclosed green islands between arms/belts/legs/hair strands
  for (let p = 0; p < total; p++) {
    const idx = p * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const s = bgScore(r, g, b);

    if (visited[p]) {
      const alpha = s >= 0.85 ? 0 : Math.round((1 - s) * 255);
      data[idx + 3] = alpha;
    } else if (s > 0.72 && g - Math.max(r, b) > (isWolf ? 34 : 58)) {
      // Interior trapped greenscreen gap (e.g. between arm and waist or hair curls)
      data[idx + 3] = 0;
    }

    // Green spill neutralization on semi-transparent hair/fur edges and outer fringe
    if (data[idx + 3] > 0 && g > Math.max(r, b) + 6) {
      const maxRB = Math.max(r, b);
      const excess = g - maxRB;
      const kill = data[idx + 3] < 245 ? 0.92 : excess > (isWolf ? 18 : 30) ? 0.78 : 0.45;
      data[idx + 1] = Math.round(g - excess * kill);
      if (data[idx + 3] < 210) {
        // Subtle warm neutralization so fringe hair never turns lime
        data[idx] = Math.min(255, Math.round(r + excess * 0.08));
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Measure tight non-transparent bounding box for exact ground-anchor alignment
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

  // Generate crisp close-up portrait badge data URL from head/shoulders area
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
    id === 'lyra-astral'
  ) {
    return 'mystic_woman';
  }
  if (
    id === 'cleopatra' ||
    id === 'enheduanna' ||
    id === 'mother-teresa' ||
    id === 'grandmother-water'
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
    id === 'nelson-mandela' ||
    id === 'elder-korai' ||
    id === 'chief-sitting-bear' ||
    id === 'nabu-sumer' ||
    id === 'imhotep' ||
    id === 'adapa-sumer' ||
    id === 'oren'
  ) {
    return 'sage_elder';
  }
  return 'ranger_man';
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

/**
 * Generates a subtle, natural cinematic grading filter per character so crowds
 * display rich believable variety without unnatural neon tint shifts.
 */
export function getNaturalCharacterFilter(idSeed: string): string {
  let h = 0;
  for (let i = 0; i < idSeed.length; i++) {
    h = (h * 31 + idSeed.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(h) % 6;
  const presets = [
    '',
    'brightness(0.96) saturate(0.92) contrast(1.04)',
    'brightness(1.03) saturate(1.08) contrast(1.03)',
    'sepia(0.14) saturate(1.02) brightness(0.97)',
    'hue-rotate(-8deg) saturate(0.94) brightness(0.98)',
    'hue-rotate(10deg) saturate(0.9) brightness(0.99)',
  ];
  return presets[idx];
}
