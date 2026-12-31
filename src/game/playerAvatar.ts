import * as THREE from 'three';
import { CharacterAppearance, HairTexture } from './characterTypes';

export interface PlayerAvatarRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  hairSwayPivot: THREE.Group;
  hairLowerPivot: THREE.Group;
  cloakPivot: THREE.Group | null;
  eyelids: THREE.Mesh[];
  stridePhase: number;
  baseHeightScale: number;
  dispose: () => void;
}

export interface AvatarAnimState {
  speed: number; // horizontal speed in m/s (0 = idle, ~6 = walk, ~10 = sprint)
  isSprinting: boolean;
  isGrounded: boolean;
  verticalVel?: number;
  turnRate?: number;
  forcePreview?: 'idle' | 'walk' | 'sprint' | 'turn';
}

function createHairStrandTexture(
  baseHex: string,
  rootHex: string,
  highlightHex: string,
  highlightAmount: number,
  textureType: HairTexture
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, rootHex);
  grad.addColorStop(0.22, baseHex);
  grad.addColorStop(0.78, baseHex);
  grad.addColorStop(1.0, highlightAmount > 0.25 ? highlightHex : baseHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Fine vertical anisotropic hair fiber strands
  const strandCount = textureType === 'coily' || textureType === 'braided' ? 190 : 320;
  for (let i = 0; i < strandCount; i++) {
    const x = (i / strandCount) * 256 + Math.sin(i * 3.1) * 1.4;
    const isHighlight = (i * 37) % 100 < highlightAmount * 68;
    const dark = (i * 19) % 5 === 0;
    ctx.strokeStyle = isHighlight
      ? highlightHex
      : dark
        ? 'rgba(10,8,8,0.28)'
        : 'rgba(255,248,238,0.12)';
    ctx.globalAlpha = isHighlight ? 0.42 + highlightAmount * 0.35 : 0.28;
    ctx.lineWidth = textureType === 'locs' ? 2.4 : 0.9 + (i % 3) * 0.45;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    const waveAmp =
      textureType === 'curly'
        ? 6
        : textureType === 'coily'
          ? 8
          : textureType === 'wavy'
            ? 3.2
            : textureType === 'braided'
              ? 4.8
              : 0.7;
    const freq = textureType === 'coily' ? 0.09 : textureType === 'braided' ? 0.05 : 0.025;
    for (let y = 0; y <= 512; y += 24) {
      ctx.lineTo(x + Math.sin(y * freq + i * 0.7) * waveAmp, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Anisotropic mid-length sheen band
  const sheen = ctx.createLinearGradient(0, 140, 0, 270);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,246,232,0.22)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 140, 256, 130);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createFabricTexture(primaryHex: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven linen/wool grain
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < 256; y += 4) {
    ctx.fillRect(0, y, 256, 1);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < 256; x += 6) {
    ctx.fillRect(x, 0, 1, 256);
  }

  // Subtle gold/accent trim motif near hem edge
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.24;
  ctx.fillRect(0, 232, 256, 5);
  ctx.fillRect(0, 242, 256, 2);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createCustomFaceTexture(a: CharacterAppearance): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = a.skinTone;
  ctx.fillRect(0, 0, size, size);

  // Subtle natural skin grain
  for (let i = 0; i < 1600; i++) {
    const px = (i * 73) % size;
    const py = (i * 137) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(185,105,82,0.03)' : 'rgba(255,244,230,0.025)';
    ctx.fillRect(px, py, 2, 2);
  }

  const cx = size * 0.5;
  const drawSoft = (x: number, y: number, rx: number, ry: number, color: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Forehead, cheeks, eye socket depth, nose bridge & chin shading
  drawSoft(cx, 178, 72, 32, 'rgba(255,236,216,0.14)');
  const cheekAlpha = a.makeupStyle === 'crimson' ? 0.34 : a.makeupStyle === 'gold' ? 0.25 : 0.18;
  drawSoft(cx - 46, 266, 36, 22, `rgba(198,86,82,${cheekAlpha})`);
  drawSoft(cx + 46, 266, 36, 22, `rgba(198,86,82,${cheekAlpha})`);
  drawSoft(cx - 28, 226, 22, 14, 'rgba(54,28,20,0.28)');
  drawSoft(cx + 28, 226, 22, 14, 'rgba(54,28,20,0.28)');
  drawSoft(cx, 254, 7, 26, 'rgba(255,240,225,0.18)');
  drawSoft(cx, 286, 17, 8, 'rgba(50,24,18,0.28)');
  drawSoft(cx, 336, 22, 9, 'rgba(50,24,18,0.2)');

  // Optional smoky/gold eyeshadow
  if (a.makeupStyle === 'smoky' || a.makeupStyle === 'gold') {
    const shade = a.makeupStyle === 'gold' ? 'rgba(218,176,84,0.42)' : 'rgba(32,26,38,0.48)';
    drawSoft(cx - 28, 220, 20, 9, shade);
    drawSoft(cx + 28, 220, 20, 9, shade);
  }

  // Eyebrows
  ctx.strokeStyle = a.hairRootColor || a.hairColor;
  ctx.lineWidth = a.eyebrowStyle === 'bold' ? 7 : a.eyebrowStyle === 'thin' ? 3 : 5;
  ctx.lineCap = 'round';
  const archOffset = a.eyebrowStyle === 'arched' ? -8 : a.eyebrowStyle === 'thin' ? -5 : -3;
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.moveTo(cx + dir * 13, 210);
    ctx.quadraticCurveTo(cx + dir * 29, 204 + archOffset, cx + dir * 45, 213);
    ctx.stroke();
  });

  // Detailed realistic eyes
  const eyeScale = Math.max(0.8, Math.min(1.25, a.eyeSize || 1.0));
  [-1, 1].forEach((dir) => {
    const ex = cx + dir * 28;
    const ey = 228;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(eyeScale, eyeScale);

    // Sclera almond
    ctx.fillStyle = '#f2ede6';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris
    ctx.fillStyle = a.eyeColor;
    ctx.beginPath();
    ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
    ctx.fill();

    // Iris dark limbal ring
    ctx.strokeStyle = 'rgba(18,14,12,0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Pupil
    ctx.fillStyle = '#111014';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Specular catchlight
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(2.1, -2.0, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Upper lash line
    ctx.strokeStyle = '#1b1412';
    ctx.lineWidth = a.makeupStyle === 'smoky' || a.makeupStyle === 'crimson' ? 3.2 : 2.3;
    ctx.beginPath();
    ctx.moveTo(-14, 1);
    ctx.quadraticCurveTo(0, -8.5, 14, 1);
    ctx.stroke();
    ctx.restore();
  });

  // Lips
  const lipH = 8.5 * Math.max(0.7, Math.min(1.35, a.lipFullness || 1.0));
  ctx.fillStyle =
    a.makeupStyle === 'crimson'
      ? '#9b2e35'
      : a.makeupStyle === 'gold'
        ? '#b86858'
        : a.makeupStyle === 'smoky'
          ? '#82464a'
          : '#b46f64';
  ctx.beginPath();
  ctx.ellipse(cx, 314, 21, lipH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(56,22,20,0.52)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 19, 314);
  ctx.quadraticCurveTo(cx, 316, cx + 19, 314);
  ctx.stroke();

  // Freckles
  if (a.freckles > 0.05) {
    const count = Math.round(a.freckles * 110);
    ctx.fillStyle = 'rgba(110,62,38,0.42)';
    for (let i = 0; i < count; i++) {
      const fx = cx + Math.sin(i * 17.3) * 62;
      const fy = 248 + Math.cos(i * 9.7) * 20;
      ctx.beginPath();
      ctx.arc(fx, fy, 1.1 + (i % 2) * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Scars
  if (a.scars !== 'none') {
    ctx.strokeStyle = 'rgba(218,162,144,0.68)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (a.scars === 'brow') {
      ctx.moveTo(cx + 22, 194);
      ctx.lineTo(cx + 36, 240);
    } else if (a.scars === 'cheek') {
      ctx.moveTo(cx - 52, 250);
      ctx.lineTo(cx - 18, 286);
    } else if (a.scars === 'bridge') {
      ctx.moveTo(cx - 18, 246);
      ctx.lineTo(cx + 18, 258);
    }
    ctx.stroke();
  }

  // Age lines
  if (a.ageLook === 'mature') {
    ctx.strokeStyle = 'rgba(66,38,28,0.28)';
    ctx.lineWidth = 1.6;
    for (const fy of [162, 174, 186]) {
      ctx.beginPath();
      ctx.moveTo(cx - 38, fy);
      ctx.quadraticCurveTo(cx, fy - 4, cx + 38, fy);
      ctx.stroke();
    }
  }

  // Facial hair (texture layer on lower face)
  if (a.facialHair !== 'none') {
    ctx.fillStyle = a.hairRootColor || a.hairColor;
    if (a.facialHair === 'stubble') {
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.ellipse(cx, 338, 66, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (a.facialHair === 'mustache' || a.facialHair === 'goatee' || a.facialHair === 'full') {
      ctx.globalAlpha = 0.85;
      // Mustache
      ctx.beginPath();
      ctx.ellipse(cx - 12, 298, 16, 5.5, -0.18, 0, Math.PI * 2);
      ctx.ellipse(cx + 12, 298, 16, 5.5, 0.18, 0, Math.PI * 2);
      ctx.fill();
      if (a.facialHair === 'goatee' || a.facialHair === 'full') {
        ctx.beginPath();
        ctx.ellipse(cx, 338, a.facialHair === 'full' ? 56 : 22, a.facialHair === 'full' ? 44 : 26, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildSculptedHeadGeo(a: CharacterAppearance): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.132, 36, 28);
  geo.rotateY(-Math.PI / 2);
  const pos = geo.attributes.position;

  const shapeX =
    a.faceShape === 'angular' ? 0.92 : a.faceShape === 'heart' ? 0.88 : a.faceShape === 'diamond' ? 0.94 : a.faceShape === 'soft' ? 0.95 : 0.89;
  const jawMult = Math.max(0.8, Math.min(1.22, a.jawWidth || 1.0));
  const cheekMult = Math.max(0.8, Math.min(1.25, a.cheekboneHeight || 1.0));
  const noseMult = Math.max(0.75, Math.min(1.3, a.noseSize || 1.0));

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const r = Math.hypot(x, y, z) || 1;
    const nx = x / r;
    const ny = y / r;
    const nz = z / r;

    x *= shapeX;
    y *= 1.24;
    z *= 1.06;

    if (ny < 0.05) {
      const jawT = Math.min(1, (0.05 - ny) / 0.95);
      x *= 1.0 - jawT * (0.34 / jawMult);
      if (nz > -0.1) {
        const chinSpot = Math.exp(-Math.pow(nx * 3.1, 2) - Math.pow((ny + 0.72) * 3.6, 2));
        z += chinSpot * 0.022;
      }
      const gonial = Math.exp(-Math.pow((Math.abs(nx) - 0.62) * 4.0, 2) - Math.pow((ny + 0.44) * 3.5, 2));
      x += Math.sign(nx) * gonial * 0.012 * jawMult;
    }

    if (nz < 0) {
      const occ = Math.exp(-Math.pow(nx * 2.2, 2) - Math.pow((ny - 0.08) * 2.0, 2));
      z -= occ * 0.018;
    }

    if (nz > 0.1) {
      const front = Math.pow(nz, 1.4);
      z -= front * 0.008;
      const brow = Math.exp(-Math.pow(nx * 2.4, 2) - Math.pow((ny - 0.31) * 7.5, 2));
      z += brow * 0.012 * front;
      const eyeL = Math.exp(-Math.pow((nx + 0.32) * 5.2, 2) - Math.pow((ny - 0.16) * 6.8, 2));
      const eyeR = Math.exp(-Math.pow((nx - 0.32) * 5.2, 2) - Math.pow((ny - 0.16) * 6.8, 2));
      z -= (eyeL + eyeR) * 0.017 * front;
      const cheekL = Math.exp(-Math.pow((nx + 0.46) * 3.8, 2) - Math.pow((ny + 0.06) * 4.6, 2));
      const cheekR = Math.exp(-Math.pow((nx - 0.46) * 3.8, 2) - Math.pow((ny + 0.06) * 4.6, 2));
      z += (cheekL + cheekR) * 0.014 * cheekMult * front;
      const bridge = Math.exp(-Math.pow(nx * 10.5, 2) - Math.pow((ny - 0.06) * 3.6, 2));
      const noseTip = Math.exp(-Math.pow(nx * 8.4, 2) - Math.pow((ny + 0.11) * 8.6, 2));
      z += (bridge * 0.019 + noseTip * 0.032) * noseMult * front;
      const upperLip = Math.exp(-Math.pow(nx * 5.6, 2) - Math.pow((ny + 0.34) * 13.0, 2));
      const lowerLip = Math.exp(-Math.pow(nx * 6.0, 2) - Math.pow((ny + 0.46) * 13.5, 2));
      z += (upperLip * 0.011 + lowerLip * 0.012) * Math.max(0.8, a.lipFullness || 1) * front;
    }

    pos.setXYZ(i, x, y + 0.16, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildPlayerAvatar(a: CharacterAppearance): PlayerAvatarRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = (t: THREE.Texture) => {
    disposables.push(t);
    return t;
  };

  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // Proportions driven by character settings
  const heightScale = Math.max(0.86, Math.min(1.15, a.height || 1.0));
  const shoulderMult = Math.max(0.86, Math.min(1.18, a.shoulderWidth || 1.0));
  const buildX = a.build === 'broad' ? 1.18 : a.build === 'athletic' ? 1.05 : a.build === 'curvy' ? 1.02 : 0.9;
  const hipX = a.build === 'curvy' ? 1.16 : a.build === 'broad' ? 1.08 : a.build === 'athletic' ? 1.0 : 0.92;
  const buildZ = a.build === 'broad' ? 1.14 : a.build === 'slender' ? 0.9 : 1.0;

  bodyRoot.scale.set(heightScale, heightScale, heightScale);

  // Shared materials
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(a.skinTone),
      roughness: 0.62,
      metalness: 0.02,
    })
  );
  const faceTex = trackTex(createCustomFaceTexture(a));
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.58,
      metalness: 0.02,
    })
  );
  const hairTex = trackTex(
    createHairStrandTexture(
      a.hairColor,
      a.hairRootColor || a.hairColor,
      a.hairHighlightColor || a.hairColor,
      a.hairHighlightAmount || 0.3,
      a.hairTexture
    )
  );
  const hairMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: hairTex,
      color: 0xffffff,
      roughness: a.hairTexture === 'coily' ? 0.8 : 0.44,
      metalness: 0.06,
      sheen: 0.72,
      sheenColor: new THREE.Color(a.hairHighlightColor || a.hairColor).lerp(new THREE.Color('#fff5e0'), 0.45),
      sheenRoughness: 0.42,
    })
  );

  const primaryTex = trackTex(createFabricTexture(a.primaryColor, a.accentColor));
  const primaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: primaryTex,
      roughness: a.outfitStyle === 'armor' ? 0.32 : 0.78,
      metalness: a.outfitStyle === 'armor' ? 0.68 : 0.06,
    })
  );
  const secondaryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(a.secondaryColor),
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const accentMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(a.accentColor),
      roughness: 0.24,
      metalness: 0.84,
    })
  );
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: a.accessories.includes('gloves') ? '#261b14' : '#3a281d',
      roughness: 0.68,
      metalness: 0.08,
    })
  );

  // --- Articulated Legs & Footwear (bottom-center grounded at y = 0) ---
  const hipY = 0.86;
  const makeLeg = (side: -1 | 1) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.115 * hipX, hipY, 0);

    const thighGeo = trackGeo(new THREE.CylinderGeometry(0.084 * buildX, 0.068 * buildX, 0.43, 14));
    const thigh = new THREE.Mesh(thighGeo, secondaryMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.42, 0);
    legPivot.add(kneePivot);

    const calfMat = a.footwearStyle === 'tallBoots' ? leatherMat : secondaryMat;
    const calf = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.066 * buildX, 0.052 * buildX, 0.36, 14)), calfMat);
    calf.position.y = -0.18;
    calf.castShadow = true;
    kneePivot.add(calf);

    // Footwear
    const bootColor = a.footwearStyle === 'sandals' ? a.skinTone : '#231812';
    const footMat = trackMat(new THREE.MeshStandardMaterial({ color: bootColor, roughness: 0.62, metalness: 0.1 }));
    const bootH = a.footwearStyle === 'tallBoots' ? 0.36 : a.footwearStyle === 'boots' ? 0.2 : 0.09;
    const bootShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.058, 0.055, bootH, 14)), leatherMat);
    bootShaft.position.y = -0.36 + bootH * 0.5;
    if (a.footwearStyle !== 'sandals') kneePivot.add(bootShaft);

    const shoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.098, 0.075, 0.22)), footMat);
    shoe.position.set(0, -0.402, 0.045);
    shoe.castShadow = true;
    kneePivot.add(shoe);

    // Boot buckle cuff
    if (a.footwearStyle === 'tallBoots' || a.footwearStyle === 'boots') {
      const cuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.06, 0.008, 8, 16).rotateX(Math.PI / 2)), accentMetalMat);
      cuff.position.y = -0.36 + bootH - 0.02;
      kneePivot.add(cuff);
    }

    return { legPivot, kneePivot };
  };

  const leftLegBuilt = makeLeg(-1);
  const rightLegBuilt = makeLeg(1);
  bodyRoot.add(leftLegBuilt.legPivot, rightLegBuilt.legPivot);

  // --- Torso & Layered Wardrobe ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, hipY, 0);
  bodyRoot.add(torsoGroup);

  const coatLen =
    a.outfitStyle === 'fantasy' || a.outfitStyle === 'historical' || a.outfitStyle === 'explorer' || a.outfitStyle === 'pirate'
      ? -0.34
      : a.outfitStyle === 'formal'
        ? -0.2
        : -0.06;

  const torsoPts = [
    new THREE.Vector2(0.001, coatLen),
    new THREE.Vector2(0.24 * hipX, coatLen + 0.04),
    new THREE.Vector2(0.2 * hipX, 0.14),
    new THREE.Vector2(0.165 * buildX, 0.29),
    new THREE.Vector2(0.205 * buildX * shoulderMult, 0.5),
    new THREE.Vector2(0.225 * buildX * shoulderMult, 0.59),
    new THREE.Vector2(0.11, 0.65),
    new THREE.Vector2(0.001, 0.65),
  ];
  const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoPts, 28));
  torsoGeo.scale(1.04, 1.0, 0.78 * buildZ);
  const torsoMesh = new THREE.Mesh(torsoGeo, primaryMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Center front lapel / vest panel for authentic silhouette richness
  const lapel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14 * buildX, 0.44, 0.06)),
    a.outfitStyle === 'armor' ? accentMetalMat : secondaryMat
  );
  lapel.position.set(0, 0.36, 0.145 * buildZ);
  torsoGroup.add(lapel);

  // Collar / Shoulder pauldrons for armor / pirate / explorer
  const collar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.115, 0.024, 10, 22).rotateX(Math.PI / 2)),
    a.outfitStyle === 'armor' ? accentMetalMat : secondaryMat
  );
  collar.position.set(0, 0.625, 0);
  torsoGroup.add(collar);

  if (a.outfitStyle === 'armor' || a.outfitStyle === 'pirate' || a.outfitStyle === 'explorer') {
    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.095, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
        a.outfitStyle === 'armor' ? accentMetalMat : primaryMat
      );
      pauldron.position.set(side * 0.215 * buildX * shoulderMult, 0.56, 0);
      pauldron.rotation.z = -side * 0.42;
      pauldron.scale.set(1.1, 0.75, 1.05);
      torsoGroup.add(pauldron);
    });
  }

  // Accessories: Belt, Pendant, Satchel
  if (a.accessories.includes('belt')) {
    const belt = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.178 * buildX, 0.022, 10, 28).rotateX(Math.PI / 2)),
      leatherMat
    );
    belt.scale.set(1.04, 1, 0.78 * buildZ);
    belt.position.set(0, 0.24, 0);
    torsoGroup.add(belt);

    const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.056, 0.025)), accentMetalMat);
    buckle.position.set(0, 0.24, 0.145 * buildZ + 0.014);
    torsoGroup.add(buckle);
  }

  if (a.accessories.includes('pendant')) {
    const cord = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.095, 0.005, 6, 20).rotateX(Math.PI * 0.36)),
      accentMetalMat
    );
    cord.position.set(0, 0.56, 0.085 * buildZ);
    torsoGroup.add(cord);

    const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.024, 0)), accentMetalMat);
    gem.position.set(0, 0.455, 0.165 * buildZ);
    torsoGroup.add(gem);
  }

  if (a.accessories.includes('satchel')) {
    const strap = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.24, 0.014, 8, 28).rotateY(0.15)),
      leatherMat
    );
    strap.position.set(0.0, 0.38, 0.01);
    strap.rotation.z = 0.78;
    strap.scale.set(0.85, 1.15, 0.78 * buildZ);
    torsoGroup.add(strap);

    const bag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.14, 0.065)), leatherMat);
    bag.position.set(-0.22 * hipX, 0.14, -0.02);
    torsoGroup.add(bag);
  }

  // --- Articulated Arms ---
  const makeArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.228 * buildX * shoulderMult, 0.56, 0);

    const upper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.062, 0.052, 0.3, 12)), primaryMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    armPivot.add(upper);

    const forearmMat = a.accessories.includes('gloves') ? leatherMat : skinMat;
    const fore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.04, 0.27, 12)),
      a.accessories.includes('bracers') ? accentMetalMat : primaryMat
    );
    fore.position.set(0, -0.39, 0.015);
    fore.castShadow = true;
    armPivot.add(fore);

    const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 12, 10)), forearmMat);
    hand.scale.set(0.88, 1.15, 0.65);
    hand.position.set(0, -0.54, 0.022);
    armPivot.add(hand);

    return armPivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torsoGroup.add(leftArm, rightArm);

  // --- Dynamic Cloak / Cape ---
  let cloakPivot: THREE.Group | null = null;
  if (a.cloakStyle !== 'none') {
    cloakPivot = new THREE.Group();
    cloakPivot.position.set(0, 0.6, -0.125 * buildZ);
    const cloakHex =
      a.cloakStyle === 'crimson'
        ? '#7d1820'
        : a.cloakStyle === 'royal'
          ? '#1e3a52'
          : a.cloakStyle === 'hooded'
            ? '#191d24'
            : a.secondaryColor;
    const cloakMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: cloakHex,
        roughness: 0.85,
        metalness: 0.04,
        side: THREE.DoubleSide,
      })
    );
    const cloakShape = new THREE.Shape();
    cloakShape.moveTo(-0.22 * shoulderMult, 0);
    cloakShape.lineTo(0.22 * shoulderMult, 0);
    cloakShape.quadraticCurveTo(0.36 * shoulderMult, -0.56, 0.44 * shoulderMult, -1.08);
    cloakShape.quadraticCurveTo(0, -1.16, -0.44 * shoulderMult, -1.08);
    cloakShape.quadraticCurveTo(-0.36 * shoulderMult, -0.56, -0.22 * shoulderMult, 0);
    const cloakGeo = trackGeo(new THREE.ShapeGeometry(cloakShape, 12));
    // Add gentle natural outward billowing curve
    const cp = cloakGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i);
      const y = cp.getY(i);
      const t = Math.min(1, Math.abs(y) / 1.15);
      cp.setZ(i, -0.04 - t * 0.14 - Math.cos(x * 7) * 0.028 * t);
    }
    cloakGeo.computeVertexNormals();
    const cloakMesh = new THREE.Mesh(cloakGeo, cloakMat);
    cloakMesh.castShadow = true;
    cloakPivot.add(cloakMesh);
    torsoGroup.add(cloakPivot);
  }

  // --- Sculpted Neck & Anatomical Head ---
  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.056, 0.068, 0.13, 14)), skinMat);
  neck.position.set(0, 0.68, 0);
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0.006);
  torsoGroup.add(headGroup);

  const headGeo = trackGeo(buildSculptedHeadGeo(a));
  const headMesh = new THREE.Mesh(headGeo, faceMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 10, 8)), skinMat);
    ear.scale.set(0.42, 1.15, 0.75);
    ear.position.set(side * 0.118, 0.16, -0.005);
    headGroup.add(ear);

    if (a.accessories.includes('earrings')) {
      const hoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.015, 0.003, 6, 14)), accentMetalMat);
      hoop.position.set(side * 0.122, 0.13, -0.004);
      headGroup.add(hoop);
    }
  });

  // Blinking eyelids
  const eyelids: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const lid = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.019, 10, 8)), skinMat);
    lid.position.set(side * 0.036, 0.172, 0.124);
    lid.scale.set(1.15, 0.14, 0.3);
    lid.visible = false;
    eyelids.push(lid);
    headGroup.add(lid);
  });

  // Brass spectacles accessory
  if (a.accessories.includes('glasses')) {
    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.026, 0.0035, 6, 16)), accentMetalMat);
      rim.position.set(side * 0.04, 0.172, 0.139);
      headGroup.add(rim);
    });
    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.004, 0.004)), accentMetalMat);
    bridge.position.set(0, 0.174, 0.142);
    headGroup.add(bridge);
  }

  // --- MULTI-STRAND FLOWING HAIR SYSTEM (Root-to-tip texture + animated sway!) ---
  const hairSwayPivot = new THREE.Group();
  hairSwayPivot.position.set(0, 0.24, 0);
  headGroup.add(hairSwayPivot);

  const hairLowerPivot = new THREE.Group();
  hairLowerPivot.position.set(0, 0.01, -0.08);
  hairSwayPivot.add(hairLowerPivot);

  // Subtle base skull hair wrap (keeps scalp covered beneath layered strands)
  const capGeo = trackGeo(new THREE.SphereGeometry(0.137, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62));
  capGeo.scale(0.92 * Math.max(0.95, a.hairVolume * 0.92), 1.18, 1.07);
  const cap = new THREE.Mesh(capGeo, hairMat);
  cap.position.set(0, -0.08, -0.008);
  cap.castShadow = true;
  hairSwayPivot.add(cap);

  // Adjustable hair length from short crop (0.25) to floor-length fantasy (1.85)
  const lenFactor = Math.max(0.25, Math.min(1.85, a.hairLength || 1.1));
  const volFactor = Math.max(0.65, Math.min(1.45, a.hairVolume || 1.0));
  const strandDrop = 0.22 + lenFactor * 0.72; // 0.40m (short) up to 1.55m (floor length!)

  const addStrand = (
    parent: THREE.Group,
    pts: THREE.Vector3[],
    radius: number,
    withBead = false
  ) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 14, radius * volFactor, 7, false));
    const mesh = new THREE.Mesh(tubeGeo, hairMat);
    mesh.castShadow = true;
    parent.add(mesh);

    if (withBead && pts.length > 2) {
      const beadPos = curve.getPoint(0.76);
      const bead = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(radius * volFactor * 1.15, 0.005, 6, 12)),
        accentMetalMat
      );
      bead.position.copy(beadPos);
      parent.add(bead);
    }
  };

  if (a.hairStyle === 'regal_updo') {
    const bun = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085 * volFactor, 18, 14)), hairMat);
    bun.position.set(0, 0.08, -0.14);
    hairSwayPivot.add(bun);
    const braidHalo = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.125, 0.024 * volFactor, 8, 28).rotateX(Math.PI * 0.42)),
      hairMat
    );
    braidHalo.position.set(0, 0.03, -0.01);
    hairSwayPivot.add(braidHalo);
  } else if (a.hairStyle === 'coily_crown') {
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const elev = (i % 3) * 0.055;
      const puff = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry((0.055 + (i % 2) * 0.016) * volFactor, 12, 10)),
        hairMat
      );
      puff.position.set(
        Math.cos(ang) * (0.105 + (i % 2) * 0.015),
        0.01 + elev - (ang > 0.4 && ang < 2.7 ? 0.02 : 0),
        Math.sin(ang) * 0.11 - 0.02
      );
      hairSwayPivot.add(puff);
    }
  } else if (a.hairStyle === 'high_ponytail') {
    const band = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.04, 0.01, 6, 16)),
      accentMetalMat
    );
    band.position.set(0, 0.05, -0.145);
    hairSwayPivot.add(band);

    for (let i = -3; i <= 3; i++) {
      const spread = i * 0.032 * volFactor;
      const pts = [
        new THREE.Vector3(spread * 0.3, 0.04, -0.065),
        new THREE.Vector3(spread * 0.9, -0.11, -0.18),
        new THREE.Vector3(spread * 1.4, -0.19 - strandDrop * 0.42, -0.24),
        new THREE.Vector3(spread * 1.8 + Math.sin(i) * 0.03, -0.19 - strandDrop * 0.85, -0.22),
      ];
      addStrand(hairLowerPivot, pts, 0.028);
    }
  } else {
    // Full cascading layered multi-strand hair (straight / wavy / curly / braided / locs / long / waist / hip / floor!)
    const isBraid = a.hairStyle === 'braided_crown' || a.hairTexture === 'braided';
    const isLocs = a.hairStyle === 'flowing_locs' || a.hairTexture === 'locs';
    const isCurly =
      a.hairStyle === 'loose_curls' || a.hairStyle === 'regency_curls' || a.hairTexture === 'curly';
    const strandCount = isBraid ? 6 : isLocs ? 14 : a.hairStyle === 'short_crop' ? 7 : 13;

    if (a.hairStyle === 'braided_crown') {
      const halo = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.132, 0.022 * volFactor, 8, 28).rotateX(Math.PI * 0.45)),
        hairMat
      );
      halo.position.set(0, 0.02, -0.005);
      hairSwayPivot.add(halo);
    }

    for (let i = 0; i < strandCount; i++) {
      const t = (i / (strandCount - 1)) * 2 - 1; // -1 .. +1
      const ang = t * Math.PI * 0.72; // wrap around back & sides
      const startX = Math.sin(ang) * 0.125;
      const startZ = -Math.cos(ang) * 0.12 + 0.075;
      const waveFreq = isCurly ? 3.2 : a.hairTexture === 'wavy' ? 1.8 : 0.6;
      const waveAmp = isCurly ? 0.044 : a.hairTexture === 'wavy' ? 0.028 : 0.008;
      const localDrop =
        a.hairStyle === 'short_crop'
          ? 0.24
          : a.hairStyle === 'medium_shag'
            ? 0.42
            : strandDrop * (0.9 + (1 - Math.abs(t)) * 0.16);

      const pts: THREE.Vector3[] = [];
      const steps = localDrop > 0.85 ? 6 : 4;
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const flare = isBraid ? 0.92 : 1.0 + f * 0.55 * volFactor;
        const px = startX * flare + Math.sin(f * Math.PI * waveFreq + i) * waveAmp * f;
        const py = 0.02 - f * localDrop;
        const pz = startZ - f * 0.14 + Math.cos(f * Math.PI * waveFreq + i * 0.7) * waveAmp * 0.85;
        pts.push(new THREE.Vector3(px, py, pz));
      }
      const radius = isBraid ? 0.036 : isLocs ? 0.017 : 0.031;
      addStrand(hairLowerPivot, pts, radius, isLocs || (isBraid && i % 2 === 0));
    }

    // Side framing locks cascading gently over shoulders (iconic Explorer look!)
    if (a.hairStyle !== 'short_crop') {
      [-1, 1].forEach((side) => {
        const lockDrop = Math.min(0.62, strandDrop * 0.52);
        const pts = [
          new THREE.Vector3(side * 0.118, 0.03, 0.055),
          new THREE.Vector3(side * 0.145, -lockDrop * 0.35, 0.075),
          new THREE.Vector3(side * 0.135, -lockDrop * 0.72, 0.055),
          new THREE.Vector3(side * 0.155, -lockDrop, 0.03),
        ];
        addStrand(hairSwayPivot, pts, isBraid ? 0.022 : 0.025, isBraid);
      });
    }
  }

  // Fringe / Bangs & Parting
  if (a.fringeStyle !== 'none') {
    const partShift =
      a.hairParting === 'left' ? -0.04 : a.hairParting === 'right' ? 0.04 : a.hairParting === 'swept' ? 0.06 : 0;
    const count = a.fringeStyle === 'straight' ? 5 : 2;
    for (let i = 0; i < count; i++) {
      const f = (i / (count - 1)) * 2 - 1;
      const sx = f * 0.08 + partShift * 0.4;
      const ex =
        a.fringeStyle === 'curtain'
          ? (i === 0 ? -0.095 : 0.095)
          : a.fringeStyle === 'side'
            ? sx + 0.065
            : sx;
      const pts = [
        new THREE.Vector3(sx, 0.09, 0.085),
        new THREE.Vector3((sx + ex) * 0.5, 0.02, 0.132),
        new THREE.Vector3(ex, a.fringeStyle === 'straight' ? -0.035 : -0.06, 0.115),
      ];
      addStrand(hairSwayPivot, pts, a.fringeStyle === 'wispy' ? 0.015 : 0.022);
    }
  }

  // --- Headwear / Hats ---
  if (a.hatStyle === 'tricorn') {
    const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.25, 0.035, 3)), leatherMat);
    brim.position.set(0, 0.295, 0);
    brim.rotation.y = Math.PI / 6;
    brim.rotation.x = -0.08;
    headGroup.add(brim);
    const crown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.135, 0.11, 18)), leatherMat);
    crown.position.set(0, 0.33, -0.01);
    headGroup.add(crown);
  } else if (a.hatStyle === 'explorer') {
    const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.018, 28)), leatherMat);
    brim.position.set(0, 0.29, 0);
    headGroup.add(brim);
    const crown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.105, 0.135, 0.12, 20)), leatherMat);
    crown.position.set(0, 0.35, 0);
    headGroup.add(crown);
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.132, 0.01, 6, 22).rotateX(Math.PI / 2)), accentMetalMat);
    band.position.set(0, 0.305, 0);
    headGroup.add(band);
  } else if (a.hatStyle === 'tophat') {
    const brim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.016, 28)), secondaryMat);
    brim.position.set(0, 0.295, 0);
    headGroup.add(brim);
    const crown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.135, 0.12, 0.22, 24)), secondaryMat);
    crown.position.set(0, 0.4, 0);
    headGroup.add(crown);
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.125, 0.011, 6, 24).rotateX(Math.PI / 2)), accentMetalMat);
    band.position.set(0, 0.32, 0);
    headGroup.add(band);
  } else if (a.hatStyle === 'circlet') {
    const ring = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.128, 0.008, 8, 28).rotateX(Math.PI / 2)),
      accentMetalMat
    );
    ring.position.set(0, 0.268, 0.006);
    headGroup.add(ring);
    const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.018, 0)), accentMetalMat);
    gem.position.set(0, 0.274, 0.134);
    headGroup.add(gem);
  } else if (a.hatStyle === 'hood') {
    const hoodMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: a.primaryColor,
        roughness: 0.85,
        side: THREE.DoubleSide,
      })
    );
    const hood = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.175, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.68)),
      hoodMat
    );
    hood.rotation.x = -0.34;
    hood.position.set(0, 0.2, -0.045);
    headGroup.add(hood);
  }

  return {
    group,
    bodyRoot,
    torsoGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg: leftLegBuilt.legPivot,
    rightLeg: rightLegBuilt.legPivot,
    leftKnee: leftLegBuilt.kneePivot,
    rightKnee: rightLegBuilt.kneePivot,
    hairSwayPivot,
    hairLowerPivot,
    cloakPivot,
    eyelids,
    stridePhase: 0,
    baseHeightScale: heightScale,
    dispose: () => {
      for (const item of disposables) {
        try {
          item.dispose();
        } catch {
          // Ignore
        }
      }
    },
  };
}

export function updatePlayerAvatar(
  rig: PlayerAvatarRig,
  dt: number,
  time: number,
  anim: AvatarAnimState
): void {
  const mode = anim.forcePreview;
  const effectiveSpeed = mode === 'sprint' ? 9.5 : mode === 'walk' ? 5.2 : mode === 'idle' || mode === 'turn' ? 0 : anim.speed;
  const isSprinting = mode === 'sprint' || anim.isSprinting;
  const moveFactor = Math.min(1, effectiveSpeed / 5.5);
  const grounded = mode ? true : anim.isGrounded;

  rig.stridePhase += effectiveSpeed * dt * (isSprinting ? 1.08 : 1.18);

  // Subtle breathing + idle posture
  const breath = Math.sin(time * 2.1) * 0.012;
  const walkBob = grounded ? Math.abs(Math.sin(rig.stridePhase)) * 0.045 * moveFactor : 0.02;
  rig.bodyRoot.position.y = walkBob;

  // Torso forward lean when moving/sprinting
  const targetLean = !grounded ? 0.14 : isSprinting ? 0.16 : 0.06 * moveFactor;
  rig.torsoGroup.rotation.x = THREE.MathUtils.damp(rig.torsoGroup.rotation.x, targetLean, 9, dt);
  rig.torsoGroup.scale.set(1, 1 + breath * 0.4, 1);

  // Articulated legs & knees
  const legAmp = grounded ? (isSprinting ? 0.62 : 0.42) * moveFactor : 0.25;
  const lSin = Math.sin(rig.stridePhase);
  const rSin = Math.sin(rig.stridePhase + Math.PI);
  rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, lSin * legAmp, 12, dt);
  rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, rSin * legAmp, 12, dt);
  rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, Math.max(0, -lSin) * legAmp * 0.72, 12, dt);
  rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, Math.max(0, -rSin) * legAmp * 0.72, 12, dt);

  // Counter-swinging arms
  const armAmp = grounded ? (isSprinting ? 0.56 : 0.34) * moveFactor : 0.35;
  rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, -lSin * armAmp, 11, dt);
  rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -rSin * armAmp, 11, dt);
  rig.leftArm.rotation.z = -0.08 - moveFactor * 0.05;
  rig.rightArm.rotation.z = 0.08 + moveFactor * 0.05;

  // Gentle living head turn + eyelid blink every ~4s
  rig.headGroup.rotation.y = Math.sin(time * 0.65) * 0.08 * (1 - moveFactor * 0.5);
  rig.headGroup.rotation.x = Math.sin(time * 1.1) * 0.025;
  const blink = (time % 4.3) > 4.18;
  for (const lid of rig.eyelids) {
    lid.visible = blink;
    if (blink) lid.scale.y = 0.92;
  }

  // Real-time wind & velocity sway for long flowing hair!
  const windWave = Math.sin(time * 2.4) * 0.04 + Math.sin(time * 4.1) * 0.018;
  const windSide = Math.cos(time * 1.9) * 0.035;
  const trailBack = 0.08 + moveFactor * (isSprinting ? 0.42 : 0.24) + (grounded ? 0 : 0.22);
  rig.hairLowerPivot.rotation.x = THREE.MathUtils.damp(
    rig.hairLowerPivot.rotation.x,
    trailBack + windWave,
    6,
    dt
  );
  rig.hairLowerPivot.rotation.z = THREE.MathUtils.damp(
    rig.hairLowerPivot.rotation.z,
    windSide + (anim.turnRate || 0) * 0.08,
    5,
    dt
  );
  rig.hairSwayPivot.rotation.z = Math.sin(time * 1.7) * 0.012;

  // Dynamic billowing cloak/cape
  if (rig.cloakPivot) {
    const cloakLift = 0.08 + moveFactor * (isSprinting ? 0.52 : 0.3) + (grounded ? 0 : 0.34);
    rig.cloakPivot.rotation.x = THREE.MathUtils.damp(
      rig.cloakPivot.rotation.x,
      cloakLift + Math.sin(time * 3.1) * 0.05,
      5.5,
      dt
    );
    rig.cloakPivot.rotation.z = THREE.MathUtils.damp(
      rig.cloakPivot.rotation.z,
      Math.cos(time * 2.2) * 0.04 + (anim.turnRate || 0) * 0.1,
      5,
      dt
    );
  }
}
