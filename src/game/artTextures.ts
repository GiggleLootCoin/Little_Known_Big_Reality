import * as THREE from 'three';

export interface ArtTexturePack {
  clothNormal: THREE.CanvasTexture;
  clothRoughness: THREE.CanvasTexture;
  skinNormal: THREE.CanvasTexture;
  reliefNormal: THREE.CanvasTexture;
  leafOliveMap: THREE.CanvasTexture;
  leafBambooMap: THREE.CanvasTexture;
  leafPalmMap: THREE.CanvasTexture;
  grassTuftMap: THREE.CanvasTexture;
  eyeMap: THREE.CanvasTexture;
  featherMap: THREE.CanvasTexture;
  fabricWool: THREE.CanvasTexture;
  fabricBuckskin: THREE.CanvasTexture;
  fabricSilk: THREE.CanvasTexture;
  frescoSurface: THREE.CanvasTexture;
  frescoAtlantis: THREE.CanvasTexture;
  frescoTartaria: THREE.CanvasTexture;
  frescoLemuria: THREE.CanvasTexture;
  frescoShaolin: THREE.CanvasTexture;
  frescoAntiquity: THREE.CanvasTexture;
  frescoIceRing: THREE.CanvasTexture;
  frescoTribal: THREE.CanvasTexture;
  bookcaseAtlasMap: THREE.CanvasTexture;
  bookcaseAtlasNormal: THREE.CanvasTexture;
  bookcaseAtlasRoughness: THREE.CanvasTexture;
  manuscriptPageMap: THREE.CanvasTexture;
  disposeAll: () => void;
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 31.7) * 43758.5453123;
  return s - Math.floor(s);
}

function makeColorTex(canvas: HTMLCanvasElement, maxAniso: number, repeat = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = repeat > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeat > 1) tex.repeat.set(repeat, repeat);
  tex.needsUpdate = true;
  return tex;
}

function makeCutoutTex(canvas: HTMLCanvasElement, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function makeDataTex(canvas: HTMLCanvasElement, maxAniso: number, repeat = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.needsUpdate = true;
  return tex;
}

function createWovenClothMaps(maxAniso: number) {
  const size = 512;
  const nCanvas = document.createElement('canvas');
  nCanvas.width = size;
  nCanvas.height = size;
  const nCtx = nCanvas.getContext('2d')!;
  const nImg = nCtx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warp = Math.sin(x * 1.25);
      const weft = Math.sin(y * 1.25);
      const twill = Math.sin((x + y) * 0.72) * 0.48;
      const micro = Math.sin(x * 0.14 + y * 0.11) * 0.24;
      const dx = (warp * 0.52 + twill * 0.4 + micro) * 0.44;
      const dy = (weft * 0.52 - twill * 0.4 + micro) * 0.44;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = (y * size + x) * 4;
      nImg.data[i] = Math.round(((-dx * inv) * 0.5 + 0.5) * 255);
      nImg.data[i + 1] = Math.round(((-dy * inv) * 0.5 + 0.5) * 255);
      nImg.data[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      nImg.data[i + 3] = 255;

      const rVal = Math.round(166 + Math.sin(x * 0.65) * 20 + Math.cos(y * 0.65) * 20);
      rImg.data[i] = rVal;
      rImg.data[i + 1] = rVal;
      rImg.data[i + 2] = rVal;
      rImg.data[i + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    clothNormal: makeDataTex(nCanvas, maxAniso, 8),
    clothRoughness: makeDataTex(rCanvas, maxAniso, 8),
  };
}

function createSkinNormalMap(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const p1 = Math.sin(x * 0.64 + Math.cos(y * 0.31) * 1.4);
      const p2 = Math.cos(y * 0.68 + Math.sin(x * 0.27) * 1.4);
      const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const micro = (n - Math.floor(n) - 0.5) * 0.3;
      const dx = (p1 * 0.25 + micro) * 0.22;
      const dy = (p2 * 0.25 + micro) * 0.22;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = (y * size + x) * 4;
      img.data[i] = Math.round(((-dx * inv) * 0.5 + 0.5) * 255);
      img.data[i + 1] = Math.round(((-dy * inv) * 0.5 + 0.5) * 255);
      img.data[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return makeDataTex(c, maxAniso, 4);
}

function createCarvedReliefNormal(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgb(128,128,255)';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgb(185,168,245)';
  ctx.lineWidth = 5;
  for (let r = 36; r <= 220; r += 30) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgb(78,94,235)';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * 32, 256 + Math.sin(a) * 32);
    ctx.lineTo(256 + Math.cos(a) * 238, 256 + Math.sin(a) * 238);
    ctx.stroke();
  }
  return makeDataTex(c, maxAniso, 1);
}

// High-definition painted olive/oak botanical leaf-spray branch with crisp midrib veins & alpha cutout
function createOliveLeafSpray(maxAniso: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);

  const drawTwig = (x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, w: number) => {
    ctx.strokeStyle = '#5a4632';
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
  };

  drawTwig(256, 492, 252, 310, 256, 62, 6);
  drawTwig(254, 380, 175, 315, 92, 240, 4);
  drawTwig(258, 355, 340, 295, 424, 222, 4);
  drawTwig(254, 248, 165, 190, 96, 128, 3.2);
  drawTwig(258, 228, 345, 176, 412, 118, 3.2);

  const drawLeaf = (x: number, y: number, ang: number, len: number, wid: number, hueShift: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);

    const grad = ctx.createLinearGradient(0, -len, 0, 0);
    const r0 = Math.round(48 + hueShift * 18);
    const g0 = Math.round(92 + hueShift * 26);
    const b0 = Math.round(42 + hueShift * 12);
    const r1 = Math.round(94 + hueShift * 28);
    const g1 = Math.round(138 + hueShift * 30);
    const b1 = Math.round(70 + hueShift * 16);
    grad.addColorStop(0, `rgb(${r1},${g1},${b1})`);
    grad.addColorStop(0.6, `rgb(${Math.round((r0 + r1) * 0.5)},${Math.round((g0 + g1) * 0.5)},${Math.round((b0 + b1) * 0.5)})`);
    grad.addColorStop(1, `rgb(${r0},${g0},${b0})`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-wid, -len * 0.3, -wid * 0.88, -len * 0.78, 0, -len);
    ctx.bezierCurveTo(wid * 0.88, -len * 0.78, wid, -len * 0.3, 0, 0);
    ctx.closePath();
    ctx.fill();

    // Fine leaf edge & center vein
    ctx.strokeStyle = 'rgba(176,204,132,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, -len * 0.9);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(160,192,118,0.28)';
    ctx.lineWidth = 1.0;
    for (let v = 1; v <= 4; v++) {
      const vy = -len * (v * 0.18 + 0.08);
      const vw = wid * 0.52 * (1 - Math.abs(v - 2.2) * 0.2);
      ctx.beginPath();
      ctx.moveTo(0, vy);
      ctx.lineTo(-vw, vy - len * 0.09);
      ctx.moveTo(0, vy);
      ctx.lineTo(vw, vy - len * 0.09);
      ctx.stroke();
    }
    ctx.restore();
  };

  for (let i = 0; i < 42; i++) {
    const t = i / 41;
    const branch = i % 5;
    let bx = 256;
    let by = 440 - t * 365;
    let ang = (i % 2 === 0 ? -1 : 1) * (0.45 + hash(i * 3) * 0.72);
    if (branch === 1) {
      bx = 248 - hash(i * 7) * 155;
      by = 370 - hash(i * 11) * 135;
      ang = -0.8 - (hash(i * 13) - 0.4) * 1.1;
    } else if (branch === 2) {
      bx = 264 + hash(i * 17) * 155;
      by = 345 - hash(i * 19) * 130;
      ang = 0.8 + (hash(i * 23) - 0.4) * 1.1;
    } else if (branch === 3) {
      bx = 246 - hash(i * 29) * 145;
      by = 235 - hash(i * 31) * 110;
      ang = -0.65 + (hash(i * 37) - 0.5) * 0.9;
    } else if (branch === 4) {
      bx = 266 + hash(i * 41) * 145;
      by = 220 - hash(i * 43) * 105;
      ang = 0.65 + (hash(i * 47) - 0.5) * 0.9;
    }
    drawLeaf(bx, by, ang, 64 + hash(i * 5) * 32, 22 + hash(i * 9) * 10, hash(i * 15));
  }

  return makeCutoutTex(c, maxAniso);
}

function createBambooLeafSpray(maxAniso: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);

  const drawBlade = (x: number, y: number, ang: number, len: number, wid: number, tone: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, 0, 0, -len);
    g.addColorStop(0, `rgb(${44 + Math.round(tone * 20)},${84 + Math.round(tone * 28)},${34 + Math.round(tone * 14)})`);
    g.addColorStop(1, `rgb(${98 + Math.round(tone * 30)},${148 + Math.round(tone * 32)},${56 + Math.round(tone * 18)})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-wid, -len * 0.28, -wid * 0.55, -len * 0.72, 0, -len);
    ctx.bezierCurveTo(wid * 0.55, -len * 0.72, wid, -len * 0.28, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(182,216,120,0.45)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -len * 0.92);
    ctx.stroke();
    ctx.restore();
  };

  ctx.strokeStyle = '#4e6b32';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(256, 480);
  ctx.quadraticCurveTo(248, 300, 260, 120);
  ctx.stroke();

  for (let i = 0; i < 34; i++) {
    const cx = 135 + hash(i * 3) * 245;
    const cy = 125 + hash(i * 5) * 290;
    const a = (hash(i * 7) - 0.5) * 2.5;
    drawBlade(cx, cy, a, 95 + hash(i * 11) * 65, 11 + hash(i * 13) * 5, hash(i * 17));
  }
  return makeCutoutTex(c, maxAniso);
}

function createPalmLeafFrond(maxAniso: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);

  ctx.strokeStyle = '#5c7c38';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(256, 495);
  ctx.quadraticCurveTo(254, 260, 256, 42);
  ctx.stroke();

  for (let side of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const py = 460 - t * 395;
      const len = Math.sin(0.25 + t * Math.PI * 0.78) * 195;
      ctx.save();
      ctx.translate(256, py);
      ctx.rotate(side * (0.95 - t * 0.52));
      const g = ctx.createLinearGradient(0, 0, 0, -len);
      g.addColorStop(0, '#3a6c30');
      g.addColorStop(1, '#79b350');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-13, -len * 0.35, -7, -len * 0.8, 0, -len);
      ctx.bezierCurveTo(7, -len * 0.8, 13, -len * 0.35, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  return makeCutoutTex(c, maxAniso);
}

function createGrassTuftMap(maxAniso: number): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);

  for (let i = 0; i < 28; i++) {
    const bx = 46 + (i / 27) * 420 + (hash(i * 3) - 0.5) * 14;
    const h = 210 + hash(i * 7) * 235;
    const lean = (hash(i * 11) - 0.5) * 95;
    const g = ctx.createLinearGradient(bx, s, bx + lean, s - h);
    g.addColorStop(0, '#2e4e22');
    g.addColorStop(0.55, '#4b7e34');
    g.addColorStop(1, '#8eb84e');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - 11, s);
    ctx.quadraticCurveTo(bx - 4 + lean * 0.45, s - h * 0.55, bx + lean, s - h);
    ctx.quadraticCurveTo(bx + 5 + lean * 0.45, s - h * 0.55, bx + 11, s);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp tiny golden & cream meadow wildflowers woven into tuft tips
  for (let f = 0; f < 5; f++) {
    const fx = 90 + f * 82 + (hash(f * 13) - 0.5) * 24;
    const fy = 150 + hash(f * 19) * 110;
    ctx.fillStyle = f % 2 === 0 ? '#f7eab2' : '#f2c268';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(a) * 8, fy + Math.sin(a) * 8, 6, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c97a26';
    ctx.beginPath();
    ctx.arc(fx, fy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  return makeCutoutTex(c, maxAniso);
}

function createRealisticEyeMap(maxAniso: number): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const cx = s / 2;
  const cy = s / 2;

  const sclera = ctx.createRadialGradient(cx, cy, 42, cx, cy, 128);
  sclera.addColorStop(0, '#f7f4ef');
  sclera.addColorStop(0.75, '#eae2d8');
  sclera.addColorStop(1, '#cfaca2');
  ctx.fillStyle = sclera;
  ctx.fillRect(0, 0, s, s);

  // Crisp iris disk
  const irisR = 54;
  const irisGrad = ctx.createRadialGradient(cx, cy, 18, cx, cy, irisR);
  irisGrad.addColorStop(0, '#d8d4cc');
  irisGrad.addColorStop(0.78, '#b8b4aa');
  irisGrad.addColorStop(1, '#343638');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris striations
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(28,30,34,0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20);
    ctx.lineTo(cx + Math.cos(a) * 51, cy + Math.sin(a) * 51);
    ctx.stroke();
  }

  // Deep pupil + moist glint
  ctx.fillStyle = '#090b0f';
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.arc(cx - 10, cy - 10, 6.5, 0, Math.PI * 2);
  ctx.fill();

  return makeColorTex(c, maxAniso);
}

function createEagleFeatherMap(maxAniso: number): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);

  const g = ctx.createLinearGradient(0, s, 0, 12);
  g.addColorStop(0, '#f4efe6');
  g.addColorStop(0.66, '#efe7d6');
  g.addColorStop(0.7, '#221d1a');
  g.addColorStop(1, '#120f0d');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(128, 250);
  ctx.bezierCurveTo(86, 195, 84, 65, 128, 12);
  ctx.bezierCurveTo(172, 65, 170, 195, 128, 250);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#d8ceb8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 252);
  ctx.lineTo(128, 18);
  ctx.stroke();
  return makeCutoutTex(c, maxAniso);
}

function createFabricAlbedo(
  maxAniso: number,
  kind: 'wool' | 'buckskin' | 'silk'
): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(s, s);

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const i = (y * s + x) * 4;
      let v = 225;
      if (kind === 'wool') {
        const herringbone = ((Math.floor(x / 6) % 2 === 0 ? x + y : x - y) % 8 === 0) ? -14 : 6;
        const thread = Math.sin(x * 0.9) * 6 + Math.cos(y * 0.9) * 6;
        const grain = (hash(x * 13 + y * 29) - 0.5) * 14;
        v = 222 + herringbone + thread + grain;
      } else if (kind === 'buckskin') {
        const suede = Math.sin(x * 0.08 + Math.cos(y * 0.06) * 2) * 12;
        const pore = (hash(x * 7 + y * 19) - 0.5) * 22;
        v = 216 + suede + pore;
      } else {
        const damask = Math.sin(x * 0.12) * Math.sin(y * 0.12) * 14;
        const sheen = Math.sin((x + y) * 0.04) * 8;
        v = 236 + damask + sheen;
      }
      const cl = Math.max(150, Math.min(255, Math.round(v)));
      img.data[i] = cl;
      img.data[i + 1] = cl;
      img.data[i + 2] = cl;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return makeColorTex(c, maxAniso, 3);
}

function drawFrescoBorder(ctx: CanvasRenderingContext2D, w: number, h: number, gold: string, trim: string) {
  ctx.strokeStyle = gold;
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = trim;
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  [
    [48, 48],
    [w - 48, 48],
    [48, h - 48],
    [w - 48, h - 48],
  ].forEach(([cx, cy]) => {
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function buildFrescoCanvas(
  style: 'surface' | 'atlantis' | 'tartaria' | 'lemuria' | 'shaolin' | 'antiquity' | 'iceRing' | 'tribal'
): HTMLCanvasElement {
  const w = 1024;
  const h = 768;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  if (style === 'surface') {
    const sky = ctx.createLinearGradient(0, 0, 0, 500);
    sky.addColorStop(0, '#14447d');
    sky.addColorStop(0.65, '#3b7ec2');
    sky.addColorStop(1, '#c9b48a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 500);

    const earth = ctx.createLinearGradient(0, 500, 0, h);
    earth.addColorStop(0, '#8b714a');
    earth.addColorStop(1, '#392a18');
    ctx.fillStyle = earth;
    ctx.fillRect(0, 500, w, h - 500);

    // Distant horizon green forest band
    ctx.fillStyle = '#3c6234';
    ctx.beginPath();
    ctx.moveTo(0, 500);
    for (let x = 0; x <= w; x += 28) {
      ctx.lineTo(x, 456 - Math.sin(x * 0.018) * 16 - hash(x) * 14);
    }
    ctx.lineTo(w, 500);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#e5d4b2';
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const cx = w / 2 + i * 112;
      ctx.fillRect(cx - 12, 330, 24, 170);
      ctx.fillStyle = '#c2a673';
      ctx.fillRect(cx - 16, 322, 32, 10);
      ctx.fillStyle = '#e5d4b2';
    }

    const pool = ctx.createLinearGradient(140, 510, 140, 700);
    pool.addColorStop(0, '#165568');
    pool.addColorStop(1, '#0d313d');
    ctx.fillStyle = pool;
    ctx.fillRect(140, 515, w - 280, 185);
    ctx.strokeStyle = '#f5d282';
    ctx.lineWidth = 3;
    for (let r = 24; r <= 96; r += 24) {
      ctx.beginPath();
      ctx.arc(w / 2, 608, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFrescoBorder(ctx, w, h, '#c99b44', '#f8dfa2');
  } else if (style === 'iceRing') {
    const sky = ctx.createLinearGradient(0, 0, 0, 440);
    sky.addColorStop(0, '#0f3a6e');
    sky.addColorStop(0.65, '#3375b4');
    sky.addColorStop(1, '#8cc2e6');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 440);

    const sea = ctx.createLinearGradient(0, 440, 0, h);
    sea.addColorStop(0, '#165166');
    sea.addColorStop(1, '#0b2d3b');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 440, w, h - 440);

    ctx.fillStyle = '#dceef9';
    ctx.beginPath();
    ctx.moveTo(40, 445);
    ctx.lineTo(95, 250);
    ctx.lineTo(220, 225);
    ctx.lineTo(355, 285);
    ctx.lineTo(395, 445);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#cde6f7';
    ctx.beginPath();
    ctx.moveTo(625, 445);
    ctx.lineTo(680, 270);
    ctx.lineTo(835, 215);
    ctx.lineTo(955, 265);
    ctx.lineTo(985, 445);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3b7d48';
    ctx.beginPath();
    ctx.moveTo(395, 445);
    ctx.lineTo(465, 385);
    ctx.lineTo(560, 388);
    ctx.lineTo(625, 445);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3a271a';
    ctx.beginPath();
    ctx.moveTo(445, 560);
    ctx.lineTo(575, 560);
    ctx.lineTo(555, 590);
    ctx.lineTo(465, 590);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8f0dc';
    [480, 512, 542].forEach((mx, i) => {
      const mh = i === 1 ? 82 : 64;
      ctx.beginPath();
      ctx.moveTo(mx, 555);
      ctx.lineTo(mx, 555 - mh);
      ctx.lineTo(mx + 26, 555 - mh * 0.35);
      ctx.closePath();
      ctx.fill();
    });
    drawFrescoBorder(ctx, w, h, '#e2bd6b', '#88e8f5');
  } else if (style === 'tribal') {
    const sky = ctx.createLinearGradient(0, 0, 0, 490);
    sky.addColorStop(0, '#131d33');
    sky.addColorStop(0.55, '#3b334e');
    sky.addColorStop(1, '#c9723c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 490);

    const earth = ctx.createLinearGradient(0, 490, 0, h);
    earth.addColorStop(0, '#5a3a22');
    earth.addColorStop(1, '#26170d');
    ctx.fillStyle = earth;
    ctx.fillRect(0, 490, w, h - 490);

    const cx = w / 2;
    const fireGlow = ctx.createRadialGradient(cx, 545, 10, cx, 545, 185);
    fireGlow.addColorStop(0, 'rgba(255,244,185,0.95)');
    fireGlow.addColorStop(0.32, 'rgba(255,148,48,0.65)');
    fireGlow.addColorStop(1, 'rgba(255,120,24,0)');
    ctx.fillStyle = fireGlow;
    ctx.beginPath();
    ctx.arc(cx, 545, 185, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(cx - 48, 575);
    ctx.quadraticCurveTo(cx - 18, 430, cx, 405);
    ctx.quadraticCurveTo(cx + 24, 430, cx + 48, 575);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.moveTo(cx - 24, 575);
    ctx.quadraticCurveTo(cx, 465, cx + 24, 575);
    ctx.closePath();
    ctx.fill();
    drawFrescoBorder(ctx, w, h, '#d99a4e', '#f7d688');
  } else if (style === 'atlantis') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0f394c');
    bg.addColorStop(0.6, '#185e73');
    bg.addColorStop(1, '#0b2736');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2 + 12;
    [255, 204, 150, 96, 44].forEach((r, idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? '#f6d47d' : '#7aeaf5';
      ctx.lineWidth = idx === 0 ? 5.5 : 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.strokeStyle = '#7aeaf5';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx - 280, cy);
    ctx.lineTo(cx + 280, cy);
    ctx.moveTo(cx, cy - 280);
    ctx.lineTo(cx, cy + 280);
    ctx.stroke();

    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 68);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.3, '#88f4ff');
    grad.addColorStop(1, 'rgba(136,244,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 68, 0, Math.PI * 2);
    ctx.fill();
    drawFrescoBorder(ctx, w, h, '#e8bf68', '#7aeaf5');
  } else if (style === 'tartaria') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#221b16');
    bg.addColorStop(0.5, '#35281f');
    bg.addColorStop(1, '#1b1511');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    ctx.strokeStyle = 'rgba(245,204,118,0.92)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 195, 625);
    ctx.lineTo(cx - 195, 340);
    ctx.bezierCurveTo(cx - 195, 175, cx - 62, 118, cx, 72);
    ctx.bezierCurveTo(cx + 62, 118, cx + 195, 175, cx + 195, 340);
    ctx.lineTo(cx + 195, 625);
    ctx.stroke();

    ctx.strokeStyle = '#7ce2ec';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 65, 340 + Math.sin(a) * 65, 65, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawFrescoBorder(ctx, w, h, '#e8b964', '#7ce2ec');
  } else if (style === 'lemuria') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#14383b');
    bg.addColorStop(0.55, '#255c5e');
    bg.addColorStop(1, '#322628');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    for (let y = 110; y <= 650; y += 5) {
      const t = (y - 110) / 540;
      const x1 = cx + Math.sin(t * Math.PI * 5) * 115;
      const x2 = cx - Math.sin(t * Math.PI * 5) * 115;
      ctx.fillStyle = '#f4b8a8';
      ctx.fillRect(x1 - 3, y - 3, 6, 6);
      ctx.fillStyle = '#8ef0e2';
      ctx.fillRect(x2 - 3, y - 3, 6, 6);
    }
    drawFrescoBorder(ctx, w, h, '#e8b59a', '#8ef0e2');
  } else if (style === 'shaolin') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#efe6d2');
    bg.addColorStop(0.65, '#dfd1b6');
    bg.addColorStop(1, '#c8b693');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(42,46,52,0.72)';
    ctx.beginPath();
    ctx.moveTo(60, 620);
    ctx.lineTo(240, 290);
    ctx.lineTo(410, 470);
    ctx.lineTo(610, 230);
    ctx.lineTo(830, 460);
    ctx.lineTo(960, 620);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(165,42,36,0.9)';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 - 20, 155, 0.25, Math.PI * 2 - 0.14);
    ctx.stroke();

    ctx.fillStyle = '#a82b22';
    ctx.fillRect(w - 150, h - 170, 56, 56);
    drawFrescoBorder(ctx, w, h, '#8c3b28', '#2a2c2e');
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#132a52');
    bg.addColorStop(0.62, '#1f4478');
    bg.addColorStop(1, '#7a5a2f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    ctx.fillStyle = '#d4a652';
    ctx.fillRect(cx - 210, 540, 420, 75);
    ctx.fillRect(cx - 150, 465, 300, 75);
    ctx.fillRect(cx - 95, 395, 190, 70);

    ctx.fillStyle = '#f8d26e';
    ctx.beginPath();
    ctx.arc(cx, 235, 42, 0, Math.PI * 2);
    ctx.fill();
    drawFrescoBorder(ctx, w, h, '#e8bc5c', '#62d8e4');
  }

  return c;
}

function createBookcaseAtlasMaps(maxAniso: number) {
  const s = 1024;
  const aC = document.createElement('canvas');
  aC.width = s;
  aC.height = s;
  const ctx = aC.getContext('2d')!;

  const nC = document.createElement('canvas');
  nC.width = s;
  nC.height = s;
  const nCtx = nC.getContext('2d')!;

  const rC = document.createElement('canvas');
  rC.width = s;
  rC.height = s;
  const rCtx = rC.getContext('2d')!;

  // Dark walnut interior recess
  ctx.fillStyle = '#180f0a';
  ctx.fillRect(0, 0, s, s);
  nCtx.fillStyle = 'rgb(128,128,255)';
  nCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#9a9a9a';
  rCtx.fillRect(0, 0, s, s);

  const leatherColors = [
    '#5e221b', '#274234', '#23334c', '#4a2b1d', '#6e4726', '#3d1c28', '#2a3d42', '#523a28', '#7a5228',
  ];
  const goldColors = ['#d4aa52', '#e4be6c', '#b88c3a'];
  const shelfRows = 5;
  const rowH = Math.floor(s / shelfRows);

  for (let row = 0; row < shelfRows; row++) {
    const yTop = row * rowH;
    const shelfPlankH = 18;
    const shelfBottomY = yTop + rowH - shelfPlankH;

    // Deep recess shadow under upper shelf
    const recessGrad = ctx.createLinearGradient(0, yTop, 0, yTop + 44);
    recessGrad.addColorStop(0, 'rgba(6,4,2,0.92)');
    recessGrad.addColorStop(1, 'rgba(6,4,2,0)');
    ctx.fillStyle = recessGrad;
    ctx.fillRect(0, yTop, s, 44);

    let bx = 12;
    let bIdx = 0;
    while (bx < s - 32) {
      const seed = row * 97 + bIdx * 13;
      const bw = 20 + Math.floor(hash(seed) * 24);
      if (bx + bw > s - 12) break;
      const bh = rowH - shelfPlankH - 18 - Math.floor(hash(seed + 1) * 38);
      const by = shelfBottomY - bh;

      const baseCol = leatherColors[Math.floor(hash(seed + 2) * leatherColors.length)];
      const spineGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
      spineGrad.addColorStop(0, '#160d08');
      spineGrad.addColorStop(0.22, baseCol);
      spineGrad.addColorStop(0.55, baseCol);
      spineGrad.addColorStop(0.85, '#1d120c');
      spineGrad.addColorStop(1, '#0e0805');
      ctx.fillStyle = spineGrad;
      ctx.fillRect(bx, by, bw - 2, bh);

      // Normal bevel across rounded spine
      const nGrad = nCtx.createLinearGradient(bx, by, bx + bw, by);
      nGrad.addColorStop(0, 'rgb(70,128,230)');
      nGrad.addColorStop(0.3, 'rgb(108,128,250)');
      nGrad.addColorStop(0.5, 'rgb(128,128,255)');
      nGrad.addColorStop(0.7, 'rgb(148,128,250)');
      nGrad.addColorStop(1, 'rgb(186,128,230)');
      nCtx.fillStyle = nGrad;
      nCtx.fillRect(bx, by, bw - 2, bh);

      rCtx.fillStyle = '#6c6c6c';
      rCtx.fillRect(bx, by, bw - 2, bh);

      // Gold leaf horizontal spine ribs & title plate
      const gold = goldColors[bIdx % goldColors.length];
      ctx.fillStyle = gold;
      const ribPositions = [0.16, 0.2, 0.44, 0.72, 0.86];
      ribPositions.forEach((rf) => {
        const ry = by + Math.round(bh * rf);
        ctx.fillRect(bx + 3, ry, bw - 8, 2);
        nCtx.fillStyle = 'rgb(128,175,245)';
        nCtx.fillRect(bx + 2, ry - 1, bw - 6, 3);
      });
      if (hash(seed + 4) > 0.35) {
        ctx.fillStyle = hash(seed + 5) > 0.5 ? '#8c2a22' : '#1b1815';
        ctx.fillRect(bx + 4, by + Math.round(bh * 0.24), bw - 10, Math.round(bh * 0.14));
        ctx.strokeStyle = gold;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bx + 4, by + Math.round(bh * 0.24), bw - 10, Math.round(bh * 0.14));
      }

      bx += bw + (hash(seed + 7) > 0.85 ? 6 : 1);
      bIdx++;
    }

    // Oiled walnut horizontal shelf plank with beveled lip highlight
    const plankGrad = ctx.createLinearGradient(0, shelfBottomY, 0, yTop + rowH);
    plankGrad.addColorStop(0, '#593720');
    plankGrad.addColorStop(0.25, '#422716');
    plankGrad.addColorStop(1, '#22130a');
    ctx.fillStyle = plankGrad;
    ctx.fillRect(0, shelfBottomY, s, shelfPlankH);

    ctx.fillStyle = 'rgba(218,172,110,0.22)';
    ctx.fillRect(0, shelfBottomY, s, 2);

    nCtx.fillStyle = 'rgb(128,168,245)';
    nCtx.fillRect(0, shelfBottomY, s, 5);
    nCtx.fillStyle = 'rgb(128,90,240)';
    nCtx.fillRect(0, yTop + rowH - 4, s, 4);
    rCtx.fillStyle = '#484848';
    rCtx.fillRect(0, shelfBottomY, s, shelfPlankH);
  }

  return {
    bookcaseAtlasMap: makeColorTex(aC, maxAniso, 1),
    bookcaseAtlasNormal: makeDataTex(nC, maxAniso, 1),
    bookcaseAtlasRoughness: makeDataTex(rC, maxAniso, 1),
  };
}

function createIlluminatedManuscriptMap(maxAniso: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 768;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  // Aged creamy vellum parchment spread
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.65);
  bg.addColorStop(0, '#f3e5c3');
  bg.addColorStop(0.65, '#e2ca98');
  bg.addColorStop(1, '#b69460');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Center gutter shadow between left and right pages
  const gutter = ctx.createLinearGradient(w * 0.5 - 42, 0, w * 0.5 + 42, 0);
  gutter.addColorStop(0, 'rgba(65,42,20,0)');
  gutter.addColorStop(0.45, 'rgba(55,34,14,0.42)');
  gutter.addColorStop(0.5, 'rgba(32,18,8,0.68)');
  gutter.addColorStop(0.55, 'rgba(55,34,14,0.42)');
  gutter.addColorStop(1, 'rgba(65,42,20,0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(w * 0.5 - 42, 0, 84, h);

  // Ornate gilded page borders
  [
    [34, 34, w * 0.5 - 64, h - 68],
    [w * 0.5 + 30, 34, w * 0.5 - 64, h - 68],
  ].forEach(([rx, ry, rw, rh]) => {
    ctx.strokeStyle = '#9a6e28';
    ctx.lineWidth = 4;
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.strokeStyle = '#5c261c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx + 8, ry + 8, rw - 16, rh - 16);
  });

  // Left page: Illuminated Crimson & Gold Drop Cap + Calligraphic Lines
  ctx.fillStyle = '#8b241c';
  ctx.fillRect(66, 68, 108, 108);
  ctx.strokeStyle = '#dfb04c';
  ctx.lineWidth = 5;
  ctx.strokeRect(66, 68, 108, 108);
  ctx.fillStyle = '#f8df8a';
  ctx.font = 'bold 74px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A', 120, 124);

  ctx.strokeStyle = '#382516';
  for (let row = 0; row < 22; row++) {
    const ly = 78 + row * 28;
    const xStart = row < 5 ? 190 : 66;
    const xEnd = w * 0.5 - 52 - (row % 5 === 4 ? 75 : 0);
    ctx.lineWidth = row === 0 ? 3.2 : 2.1;
    ctx.beginPath();
    let x = xStart;
    while (x < xEnd) {
      const wordLen = 14 + Math.floor(hash(row * 31 + x) * 32);
      const nextX = Math.min(xEnd, x + wordLen);
      ctx.moveTo(x, ly + Math.sin(x * 0.25) * 1.4);
      ctx.lineTo(nextX, ly - Math.cos(nextX * 0.25) * 1.2);
      x = nextX + 7;
    }
    ctx.stroke();
  }

  // Right page: Sacred Harmonic Astrolabe / Cymatic Diagram + Annotations
  const dcx = w * 0.75;
  const dcy = h * 0.38;
  ctx.strokeStyle = '#2d4662';
  ctx.lineWidth = 2.4;
  [165, 138, 104, 62, 26].forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? '#9c6e26' : '#244866';
    ctx.lineWidth = idx === 0 ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(dcx, dcy, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = i % 3 === 0 ? '#8c261d' : 'rgba(56,37,22,0.55)';
    ctx.lineWidth = i % 3 === 0 ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.moveTo(dcx + Math.cos(a) * 26, dcy + Math.sin(a) * 26);
    ctx.lineTo(dcx + Math.cos(a) * 165, dcy + Math.sin(a) * 165);
    ctx.stroke();
  }
  ctx.fillStyle = '#e5b84b';
  ctx.beginPath();
  ctx.arc(dcx, dcy, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#382516';
  ctx.lineWidth = 2.0;
  for (let row = 0; row < 5; row++) {
    const ly = 540 + row * 28;
    const xStart = w * 0.5 + 56;
    const xEnd = w - 62 - (row === 4 ? 110 : 0);
    ctx.beginPath();
    let x = xStart;
    while (x < xEnd) {
      const wordLen = 16 + Math.floor(hash(row * 47 + x) * 28);
      const nextX = Math.min(xEnd, x + wordLen);
      ctx.moveTo(x, ly);
      ctx.lineTo(nextX, ly + Math.sin(nextX * 0.2) * 1.2);
      x = nextX + 7;
    }
    ctx.stroke();
  }

  return makeColorTex(c, maxAniso, 1);
}

export function generateArtTextures(maxAniso: number): ArtTexturePack {
  const { clothNormal, clothRoughness } = createWovenClothMaps(maxAniso);
  const skinNormal = createSkinNormalMap(maxAniso);
  const reliefNormal = createCarvedReliefNormal(maxAniso);

  const leafOliveMap = createOliveLeafSpray(maxAniso);
  const leafBambooMap = createBambooLeafSpray(maxAniso);
  const leafPalmMap = createPalmLeafFrond(maxAniso);
  const grassTuftMap = createGrassTuftMap(maxAniso);
  const eyeMap = createRealisticEyeMap(maxAniso);
  const featherMap = createEagleFeatherMap(maxAniso);

  const fabricWool = createFabricAlbedo(maxAniso, 'wool');
  const fabricBuckskin = createFabricAlbedo(maxAniso, 'buckskin');
  const fabricSilk = createFabricAlbedo(maxAniso, 'silk');

  const frescoSurface = makeColorTex(buildFrescoCanvas('surface'), maxAniso);
  const frescoAtlantis = makeColorTex(buildFrescoCanvas('atlantis'), maxAniso);
  const frescoTartaria = makeColorTex(buildFrescoCanvas('tartaria'), maxAniso);
  const frescoLemuria = makeColorTex(buildFrescoCanvas('lemuria'), maxAniso);
  const frescoShaolin = makeColorTex(buildFrescoCanvas('shaolin'), maxAniso);
  const frescoAntiquity = makeColorTex(buildFrescoCanvas('antiquity'), maxAniso);
  const frescoIceRing = makeColorTex(buildFrescoCanvas('iceRing'), maxAniso);
  const frescoTribal = makeColorTex(buildFrescoCanvas('tribal'), maxAniso);

  const { bookcaseAtlasMap, bookcaseAtlasNormal, bookcaseAtlasRoughness } = createBookcaseAtlasMaps(maxAniso);
  const manuscriptPageMap = createIlluminatedManuscriptMap(maxAniso);

  const all = [
    clothNormal,
    clothRoughness,
    skinNormal,
    reliefNormal,
    leafOliveMap,
    leafBambooMap,
    leafPalmMap,
    grassTuftMap,
    eyeMap,
    featherMap,
    fabricWool,
    fabricBuckskin,
    fabricSilk,
    frescoSurface,
    frescoAtlantis,
    frescoTartaria,
    frescoLemuria,
    frescoShaolin,
    frescoAntiquity,
    frescoIceRing,
    frescoTribal,
    bookcaseAtlasMap,
    bookcaseAtlasNormal,
    bookcaseAtlasRoughness,
    manuscriptPageMap,
  ];

  return {
    clothNormal,
    clothRoughness,
    skinNormal,
    reliefNormal,
    leafOliveMap,
    leafBambooMap,
    leafPalmMap,
    grassTuftMap,
    eyeMap,
    featherMap,
    fabricWool,
    fabricBuckskin,
    fabricSilk,
    frescoSurface,
    frescoAtlantis,
    frescoTartaria,
    frescoLemuria,
    frescoShaolin,
    frescoAntiquity,
    frescoIceRing,
    frescoTribal,
    bookcaseAtlasMap,
    bookcaseAtlasNormal,
    bookcaseAtlasRoughness,
    manuscriptPageMap,
    disposeAll: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
