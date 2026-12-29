import * as THREE from 'three';
import { CHARACTERS, CharacterDef, REALM_ORDER, RealmLayer } from './data';
import { ProceduralTexturePack } from './textures';

export interface CharacterVisual {
  def: CharacterDef;
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  eyelids: THREE.Mesh[];
  hitMesh: THREE.Mesh;
  haloRings: THREE.Mesh[];
  glowOrb?: THREE.Mesh;
  threadPoints?: THREE.Points;
  auraSprite: THREE.Sprite;
  baseY: number;
  phase: number;
  met: boolean;
  pulseReact: number;
}

export interface BackgroundNpcVisual {
  realm: RealmLayer;
  group: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  roleAction: 'kata' | 'operateTech' | 'tend';
  phase: number;
}

export interface DynamicTimeGuestVisual {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  eyelids: THREE.Mesh[];
  hitMesh: THREE.Mesh;
  chronoRing: THREE.Mesh;
  robeMat: THREE.MeshPhysicalMaterial;
  mantleMat: THREE.MeshPhysicalMaterial;
  pulseReact: number;
}

function createRobeLathe(height: number, hemR: number, waistR: number, shoulderR: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(hemR, 0),
    new THREE.Vector2(hemR * 0.94, height * 0.16),
    new THREE.Vector2(hemR * 0.74, height * 0.4),
    new THREE.Vector2(waistR * 1.02, height * 0.56),
    new THREE.Vector2(waistR * 0.96, height * 0.68),
    new THREE.Vector2(shoulderR * 1.04, height * 0.86),
    new THREE.Vector2(shoulderR * 0.9, height * 0.96),
    new THREE.Vector2(shoulderR * 0.42, height),
    new THREE.Vector2(0.001, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 36);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = 1 - Math.min(1, y / height);
    const ang = Math.atan2(z, x);
    const fold = Math.sin(ang * 8 + y * 1.6) * 0.02 * t * t;
    const rad = Math.hypot(x, z);
    if (rad > 0.01) {
      const s = (rad + fold) / rad;
      pos.setX(i, x * s);
      pos.setZ(i, z * s);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

// Anatomical tailored upper coat/jacket + tapered waist (for explorers, aviators, inventors, elders in coats)
function createTailoredTorsoLathe(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0.74),
    new THREE.Vector2(0.27, 0.76), // Coat hem below hips
    new THREE.Vector2(0.25, 0.92),
    new THREE.Vector2(0.22, 1.06), // Tailored waist
    new THREE.Vector2(0.25, 1.24), // Ribcage
    new THREE.Vector2(0.28, 1.4), // Chest/shoulders
    new THREE.Vector2(0.22, 1.5),
    new THREE.Vector2(0.11, 1.54), // Collar base
    new THREE.Vector2(0.001, 1.54),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.scale(1.06, 1.0, 0.84);
  geo.computeVertexNormals();
  return geo;
}

// High-resolution vertex-sculpted anatomical human head (smooth jawline, recessed sockets, nose bridge, cheekbones, lips)
function createAnatomicalCraniumGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.132, 48, 36);
  // Rotate so UV u=0.5 faces cleanly forward (+Z)
  geo.rotateY(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Normalize onto unit sphere directions
    const r = Math.hypot(x, y, z) || 1;
    const nx = x / r;
    const ny = y / r;
    const nz = z / r;

    // Overall oval human skull proportions (taller, slightly narrower temples, deeper front-to-back)
    x *= 0.89;
    y *= 1.24;
    z *= 1.06;

    // Taper lower jaw & chin organically
    if (ny < 0.05) {
      const jawT = Math.min(1, (0.05 - ny) / 0.95);
      const narrow = 1.0 - jawT * 0.34;
      x *= narrow;
      if (nz > -0.1) {
        // Gentle forward chin projection
        const chinSpot = Math.exp(-Math.pow(nx * 3.1, 2) - Math.pow((ny + 0.72) * 3.6, 2));
        z += chinSpot * 0.022;
      }
      // Subtle jaw corner width at mid-lower face
      const gonial = Math.exp(-Math.pow((Math.abs(nx) - 0.62) * 4.0, 2) - Math.pow((ny + 0.44) * 3.5, 2));
      x += Math.sign(nx) * gonial * 0.011;
    }

    // Back of cranium occiput bulge & slight crown roundness
    if (nz < 0) {
      const occ = Math.exp(-Math.pow(nx * 2.2, 2) - Math.pow((ny - 0.08) * 2.0, 2));
      z -= occ * 0.018;
    }

    // Front facial plane sculpting (facing +Z)
    if (nz > 0.1) {
      const front = Math.pow(nz, 1.4);

      // Gently flatten face slightly relative to a pure ball
      z -= front * 0.008;

      // Subtle forehead & brow ridge
      const brow = Math.exp(-Math.pow(nx * 2.4, 2) - Math.pow((ny - 0.31) * 7.5, 2));
      z += brow * 0.012 * front;

      // Recessed orbital eye sockets (gives real depth under the brow!)
      const eyeL = Math.exp(-Math.pow((nx + 0.32) * 5.2, 2) - Math.pow((ny - 0.16) * 6.8, 2));
      const eyeR = Math.exp(-Math.pow((nx - 0.32) * 5.2, 2) - Math.pow((ny - 0.16) * 6.8, 2));
      z -= (eyeL + eyeR) * 0.018 * front;

      // Cheekbone zygomatic arches
      const cheekL = Math.exp(-Math.pow((nx + 0.46) * 3.8, 2) - Math.pow((ny + 0.06) * 4.6, 2));
      const cheekR = Math.exp(-Math.pow((nx - 0.46) * 3.8, 2) - Math.pow((ny + 0.06) * 4.6, 2));
      z += (cheekL + cheekR) * 0.014 * front;
      x += (cheekR - cheekL) * 0.007;

      // Smooth sculpted nasal bridge, tip & gentle nostril wings
      const bridge = Math.exp(-Math.pow(nx * 10.5, 2) - Math.pow((ny - 0.06) * 3.6, 2));
      const noseTip = Math.exp(-Math.pow(nx * 8.4, 2) - Math.pow((ny + 0.11) * 8.6, 2));
      const nostrilL = Math.exp(-Math.pow((nx + 0.11) * 14.0, 2) - Math.pow((ny + 0.14) * 12.0, 2));
      const nostrilR = Math.exp(-Math.pow((nx - 0.11) * 14.0, 2) - Math.pow((ny + 0.14) * 12.0, 2));
      z += (bridge * 0.019 + noseTip * 0.031 + (nostrilL + nostrilR) * 0.010) * front;

      // Subtle sculpted upper & lower lips with gentle mouth recess
      const upperLip = Math.exp(-Math.pow(nx * 5.6, 2) - Math.pow((ny + 0.34) * 13.0, 2));
      const mouthLine = Math.exp(-Math.pow(nx * 5.2, 2) - Math.pow((ny + 0.40) * 20.0, 2));
      const lowerLip = Math.exp(-Math.pow(nx * 6.0, 2) - Math.pow((ny + 0.46) * 13.5, 2));
      z += (upperLip * 0.011 + lowerLip * 0.012 - mouthLine * 0.008) * front;
    }

    // Shift origin to chin bottom-center (matching old cranium height 0..0.32)
    pos.setXYZ(i, x, y + 0.16, z);
  }
  geo.computeVertexNormals();
  return geo;
}

const faceTexCache = new Map<string, THREE.CanvasTexture>();

function getRealisticFaceTexture(
  skinHex: number,
  hairHex: number,
  hasBeard: boolean,
  isFeminine: boolean
): THREE.CanvasTexture {
  const key = `${skinHex.toString(16)}_${hairHex.toString(16)}_${hasBeard ? 1 : 0}_${isFeminine ? 1 : 0}`;
  const cached = faceTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const base = new THREE.Color(skinHex);
  const r0 = Math.round(base.r * 255);
  const g0 = Math.round(base.g * 255);
  const b0 = Math.round(base.b * 255);
  ctx.fillStyle = `rgb(${r0},${g0},${b0})`;
  ctx.fillRect(0, 0, size, size);

  // Subtle organic skin tone micro-mottling & pores (no plastic wax look)
  for (let i = 0; i < 2400; i++) {
    const px = ((i * 73) % size) + Math.sin(i * 1.7) * 5;
    const py = ((i * 137) % size) + Math.cos(i * 2.1) * 5;
    const rad = 1 + (i % 4) * 0.8;
    const warm = i % 2 === 0;
    ctx.fillStyle = warm ? 'rgba(205, 118, 92, 0.032)' : 'rgba(255, 240, 224, 0.025)';
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Face center on rotated sphere UV: u = 0.5 (x=256), eye line ~v=0.45 from top (y=230)
  const cx = size * 0.5;

  // Soft golden forehead illumination & cheek subsurface warmth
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

  // Forehead highlight
  drawSoft(cx, 178, 72, 34, 'rgba(255, 232, 206, 0.14)');
  // Cheekbone warm rose subsurface scatter
  drawSoft(cx - 46, 266, 36, 24, isFeminine ? 'rgba(205, 92, 86, 0.22)' : 'rgba(188, 94, 78, 0.15)');
  drawSoft(cx + 46, 266, 36, 24, isFeminine ? 'rgba(205, 92, 86, 0.22)' : 'rgba(188, 94, 78, 0.15)');
  // Subtle eye socket AO depth
  drawSoft(cx - 28, 226, 24, 15, 'rgba(62, 34, 24, 0.28)');
  drawSoft(cx + 28, 226, 24, 15, 'rgba(62, 34, 24, 0.28)');
  // Soft nose bridge highlight & nostril/under-nose shadow
  drawSoft(cx, 252, 8, 28, 'rgba(255, 238, 220, 0.18)');
  drawSoft(cx, 286, 18, 9, 'rgba(56, 30, 22, 0.30)');
  // Subtle under-lip & jawline shadow
  drawSoft(cx, 336, 22, 10, 'rgba(54, 28, 22, 0.22)');
  drawSoft(cx, 396, 86, 40, 'rgba(42, 24, 18, 0.18)');

  // Painted fine-strand arched eyebrows
  const hairCol = new THREE.Color(hairHex);
  const hr = Math.round(hairCol.r * 255);
  const hg = Math.round(hairCol.g * 255);
  const hb = Math.round(hairCol.b * 255);
  [-1, 1].forEach((side) => {
    const bx0 = cx + side * 12;
    const bx1 = cx + side * 46;
    const by = 205;
    for (let s = 0; s < 26; s++) {
      const t = s / 25;
      const sx = bx0 + (bx1 - bx0) * t;
      const arch = Math.sin(t * Math.PI) * 5.5;
      ctx.strokeStyle = `rgba(${hr},${hg},${hb},${0.45 + Math.sin(t * Math.PI) * 0.4})`;
      ctx.lineWidth = isFeminine ? 1.4 : 2.1;
      ctx.beginPath();
      ctx.moveTo(sx, by - arch + 2);
      ctx.lineTo(sx + side * 2.5, by - arch - 4.5);
      ctx.stroke();
    }
    // Crisp dark upper lash line around eyes
    ctx.strokeStyle = 'rgba(28, 18, 14, 0.72)';
    ctx.lineWidth = isFeminine ? 2.6 : 1.9;
    ctx.beginPath();
    ctx.ellipse(cx + side * 28, 228, 16, 8.5, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  });

  // Natural sculpted painted lips with soft upper-lip cupid bow & corner depth
  const lipC = base.clone().multiplyScalar(0.72).lerp(new THREE.Color(isFeminine ? 0xb4524e : 0x984c45), 0.44);
  const lr = Math.round(lipC.r * 255);
  const lg = Math.round(lipC.g * 255);
  const lb = Math.round(lipC.b * 255);
  ctx.fillStyle = `rgba(${lr},${lg},${lb},0.88)`;
  ctx.beginPath();
  ctx.moveTo(cx - 24, 314);
  ctx.quadraticCurveTo(cx - 10, 304, cx, 309);
  ctx.quadraticCurveTo(cx + 10, 304, cx + 24, 314);
  ctx.quadraticCurveTo(cx + 12, 328, cx, 327);
  ctx.quadraticCurveTo(cx - 12, 328, cx - 24, 314);
  ctx.fill();
  // Crisp mouth crease line
  ctx.strokeStyle = 'rgba(48, 22, 18, 0.56)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 23, 315);
  ctx.quadraticCurveTo(cx, 319, cx + 23, 315);
  ctx.stroke();
  // Subtle lower-lip natural moisture highlight
  drawSoft(cx, 322, 12, 4, 'rgba(255, 228, 222, 0.28)');

  // Subtle realistic facial stubble if bearded
  if (hasBeard) {
    for (let i = 0; i < 1600; i++) {
      const ang = (i / 1600) * Math.PI * 2;
      const sx = cx + Math.sin(ang * 7.3) * 62 * ((i % 19) / 18);
      const sy = 310 + ((i * 29) % 105);
      if (Math.hypot((sx - cx) / 56, (sy - 350) / 58) > 1.0) continue;
      if (sy < 328 && Math.abs(sx - cx) < 25) continue;
      ctx.fillStyle = `rgba(${hr},${hg},${hb},${0.16 + (i % 5) * 0.04})`;
      ctx.fillRect(sx, sy, 1.4, 2.2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  faceTexCache.set(key, tex);
  return tex;
}

function createMantleGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0.24),
    new THREE.Vector2(0.18, 0.25),
    new THREE.Vector2(0.3, 0.21),
    new THREE.Vector2(0.39, 0.08),
    new THREE.Vector2(0.42, -0.06),
    new THREE.Vector2(0.37, -0.17),
    new THREE.Vector2(0.25, -0.13),
    new THREE.Vector2(0.16, 0.02),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.scale(1.04, 1.0, 0.85);
  geo.computeVertexNormals();
  return geo;
}

// Anatomical Trousers + Cuffed Boots (left/right separated legs)
function addTailoredTrousersAndBoots(
  bodyGroup: THREE.Group,
  trouserMat: THREE.Material,
  bootMat: THREE.Material
) {
  [-0.115, 0.115].forEach((lx) => {
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(lx, 0.94, 0),
      new THREE.Vector3(lx * 1.04, 0.56, 0.015),
      new THREE.Vector3(lx, 0.2, -0.005),
    ]);
    const leg = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 14, 0.095, 16, false), trouserMat);
    leg.castShadow = true;
    leg.receiveShadow = true;
    bodyGroup.add(leg);

    // Boot shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.066, 0.24, 16), bootMat);
    shaft.position.set(lx, 0.14, 0.005);
    shaft.castShadow = true;
    bodyGroup.add(shaft);

    // Sculpted leather toe box & heel
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.125, 8, 12), bootMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(lx, 0.044, 0.065);
    shoe.scale.set(0.95, 0.72, 1.15);
    shoe.castShadow = true;
    bodyGroup.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.24), bootMat);
    sole.position.set(lx, 0.012, 0.055);
    bodyGroup.add(sole);
  });
}

// Tailored Jacket Lapels + Brass Buttons + Leather Belt
function addJacketTailoring(
  bodyGroup: THREE.Group,
  coatMat: THREE.Material,
  shirtMat: THREE.Material,
  trimMat: THREE.Material,
  beltMat: THREE.Material
) {
  // Inner crisp shirt & cravat/tie V-panel
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.34, 14, 1, false, -0.5, 1.0), shirtMat);
  vest.position.set(0, 1.32, 0.16);
  bodyGroup.add(vest);

  // Coat lapels left & right
  [-1, 1].forEach((side) => {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.34, 0.03), coatMat);
    lapel.position.set(side * 0.088, 1.31, 0.22);
    lapel.rotation.z = side * 0.22;
    lapel.rotation.y = side * 0.26;
    bodyGroup.add(lapel);
  });

  // 4 metallic jacket buttons down center
  for (let i = 0; i < 4; i++) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.01, 12).rotateX(Math.PI / 2), trimMat);
    btn.position.set(0.015, 0.94 + i * 0.1, 0.248);
    bodyGroup.add(btn);
  }

  // Belt & buckle
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.025, 10, 32).rotateX(Math.PI / 2), beltMat);
  belt.scale.set(1.04, 0.86, 1);
  belt.position.y = 1.04;
  bodyGroup.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.025), trimMat);
  buckle.position.set(0, 1.04, 0.225);
  bodyGroup.add(buckle);
}

// Articulated shoulder-pivoted arm + 5-finger sculpted hand (palm + thumb + 4 individually tapered fingers)
function createArticulatedArm(
  side: number,
  sleeveMat: THREE.Material,
  skinMat: THREE.Material,
  trimMat: THREE.Material,
  tailored = false,
  forwardReach = 0.25
): THREE.Group {
  const shoulderPivot = new THREE.Group();
  shoulderPivot.position.set(side * 0.27, 1.43, 0.02);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(side * 0.075, -0.21, 0.09),
    new THREE.Vector3(-side * 0.03, -0.32, forwardReach),
  ]);
  const baseR = tailored ? 0.068 : 0.082;
  const sleeveGeo = new THREE.TubeGeometry(curve, 18, baseR, 14, false);
  const pos = sleeveGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const t = Math.max(0, Math.min(1, -py / 0.34));
    const center = curve.getPoint(t);
    const flare = tailored ? 0.94 - t * 0.14 : 0.84 + Math.pow(t, 1.15) * 0.38;
    pos.setX(i, center.x + (px - center.x) * flare);
    pos.setY(i, center.y + (py - center.y) * flare);
    pos.setZ(i, center.z + (pz - center.z) * flare);
  }
  sleeveGeo.computeVertexNormals();
  const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
  sleeve.castShadow = true;
  shoulderPivot.add(sleeve);

  const wrist = curve.getPoint(1);
  const cuffR = tailored ? 0.064 : 0.092;
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(cuffR, 0.01, 8, 22), trimMat);
  cuff.position.copy(wrist);
  cuff.lookAt(wrist.x - side * 0.08, wrist.y - 0.1, wrist.z + 1);
  shoulderPivot.add(cuff);

  // Articulated 5-Finger Hand
  const handG = new THREE.Group();
  handG.position.set(wrist.x, wrist.y - 0.012, wrist.z + 0.048);

  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 12), skinMat);
  palm.scale.set(0.68, 0.82, 1.18);
  handG.add(palm);

  // Opposable Thumb
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.028, 6, 8), skinMat);
  thumb.position.set(-side * 0.024, 0.018, 0.014);
  thumb.rotation.set(0.55, 0, side * 0.48);
  handG.add(thumb);

  // 4 Individual Tapered Fingers
  const fingerOffsets = [-0.021, -0.007, 0.007, 0.021];
  const fingerLengths = [0.036, 0.042, 0.039, 0.031];
  fingerOffsets.forEach((fx, fi) => {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0068, fingerLengths[fi], 4, 8), skinMat);
    f.position.set(fx, -0.006 - Math.abs(fi - 1.5) * 0.002, 0.048 + fingerLengths[fi] * 0.35);
    f.rotation.x = Math.PI / 2 + 0.22 + fi * 0.03;
    handG.add(f);
  });

  shoulderPivot.add(handG);
  return shoulderPivot;
}

function createStaff(
  bodyGroup: THREE.Group,
  x: number,
  z: number,
  height: number,
  woodMat: THREE.Material,
  ornamentMat: THREE.Material,
  glowHex: number
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(x, 0, z),
    new THREE.Vector3(x + 0.025, height * 0.48, z + 0.02),
    new THREE.Vector3(x - 0.018, height * 0.84, z),
    new THREE.Vector3(x, height, z - 0.02),
  ]);
  const shaft = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.024, 10, false), woodMat);
  shaft.castShadow = true;
  bodyGroup.add(shaft);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 10, 28), ornamentMat);
  collar.position.set(x, height + 0.08, z - 0.02);
  bodyGroup.add(collar);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.068, 2),
    new THREE.MeshPhysicalMaterial({
      color: glowHex,
      emissive: glowHex,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      clearcoat: 1.0,
    })
  );
  gem.position.set(x, height + 0.09, z - 0.02);
  bodyGroup.add(gem);
  return gem;
}

// Sculpted realistic human head with textured iris eyes & animated blinking eyelids
function createAnatomicalHead(
  skinMat: THREE.Material,
  hoodMat: THREE.Material,
  trimMat: THREE.Material,
  craniumGeo: THREE.BufferGeometry,
  eyeTex: THREE.Texture,
  featherTex: THREE.Texture,
  def: Pick<CharacterDef, 'visualStyle' | 'skinColor' | 'hasBeard' | 'hairColor' | 'irisColor'>
): { pivot: THREE.Group; eyelids: THREE.Mesh[] } {
  const pivot = new THREE.Group();
  pivot.position.set(0, 1.54, 0);
  const eyelids: THREE.Mesh[] = [];

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.072, 0.17, 20), skinMat);
  neck.position.y = 0.036;
  pivot.add(neck);

  const isFem = def.visualStyle === 'egyptianQueen' || def.visualStyle === 'medicineWoman';
  const faceColorHex = def.skinColor;
  const hairColorHex = def.hairColor ?? (def.visualStyle === 'wizard' ? 0xd9d5ce : 0x2a221c);
  const faceTex = getRealisticFaceTexture(
    faceColorHex,
    hairColorHex,
    Boolean(def.hasBeard || def.visualStyle === 'wizard' || def.visualStyle === 'ancestor'),
    isFem
  );
  const faceMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: faceTex,
    normalMap: (skinMat as THREE.MeshPhysicalMaterial).normalMap || null,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.48,
    metalness: 0.0,
    sheen: 0.24,
    sheenRoughness: 0.56,
    sheenColor: new THREE.Color(0xffc9ae),
    clearcoat: 0.06,
    clearcoatRoughness: 0.65,
  });

  const cranium = new THREE.Mesh(craniumGeo, faceMat);
  cranium.position.set(0, 0.035, 0.01);
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  pivot.add(cranium);

  // Subtle sculpted organic ears sitting naturally against temples
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), skinMat);
    ear.scale.set(0.42, 1.18, 0.78);
    ear.position.set(side * 0.116, 0.182, -0.008);
    ear.rotation.y = side * 0.22;
    pivot.add(ear);
  });

  // Photorealistic Mapped Eyes (detailed iris fibers + moist cornea) + Blinking Upper Eyelids
  const irisTint = new THREE.Color(def.irisColor ?? 0x5c4a38).lerp(new THREE.Color(0xffffff), 0.36);
  const eyeBallMat = new THREE.MeshPhysicalMaterial({
    map: eyeTex,
    color: irisTint,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
  });

  [-1, 1].forEach((side) => {
    const ex = side * 0.041;
    const eyeBall = new THREE.Mesh(new THREE.SphereGeometry(0.018, 18, 16), eyeBallMat);
    eyeBall.rotation.y = -Math.PI / 2;
    eyeBall.position.set(ex, 0.205, 0.112);
    pivot.add(eyeBall);

    // Subtle animated upper eyelid shell sitting snugly over the upper iris arc
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0198, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      skinMat
    );
    lid.position.set(ex, 0.207, 0.112);
    lid.rotation.x = -0.44;
    pivot.add(lid);
    eyelids.push(lid);
  });

  // Natural sculpted beard (soft tapered flow instead of stiff bowl)
  if (def.hasBeard || def.visualStyle === 'wizard' || def.visualStyle === 'ancestor') {
    const beardMat = new THREE.MeshPhysicalMaterial({
      color: hairColorHex,
      roughness: 0.68,
      sheen: 0.44,
      sheenRoughness: 0.52,
      sheenColor: new THREE.Color(hairColorHex).lerp(new THREE.Color(0xffffff), 0.3),
    });
    const beard = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.001, -0.155),
          new THREE.Vector2(0.042, -0.095),
          new THREE.Vector2(0.078, -0.01),
          new THREE.Vector2(0.102, 0.07),
          new THREE.Vector2(0.001, 0.07),
        ],
        28
      ),
      beardMat
    );
    beard.scale.set(0.92, 1.0, 0.88);
    beard.position.set(0, 0.036, 0.034);
    pivot.add(beard);
  }

  // Natural combed hair material with soft anisotropic sunlight sheen
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: hairColorHex,
    roughness: 0.54,
    sheen: 0.52,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color(hairColorHex).lerp(new THREE.Color(0xfff0d8), 0.36),
  });
  const style = def.visualStyle;
  if (style === 'shaolinMonk') {
    const dotMat = new THREE.MeshStandardMaterial({ color: 0xdfb260, roughness: 0.45 });
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 8), dotMat);
        dot.position.set((col - 1) * 0.016, 0.252 + row * 0.014, 0.11 - row * 0.016);
        pivot.add(dot);
      }
    }
  } else if (style === 'wizard') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.032, 32), hoodMat);
    brim.position.set(0, 0.28, 0);
    brim.rotation.x = -0.1;
    pivot.add(brim);

    const cone = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.165, 0),
          new THREE.Vector2(0.125, 0.18),
          new THREE.Vector2(0.075, 0.36),
          new THREE.Vector2(0.02, 0.52),
          new THREE.Vector2(0.001, 0.56),
        ],
        28
      ),
      hoodMat
    );
    cone.position.set(0, 0.28, -0.02);
    cone.rotation.x = -0.22;
    pivot.add(cone);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 12, 32).rotateX(Math.PI / 2), trimMat);
    band.position.set(0, 0.3, 0);
    pivot.add(band);
  } else if (style === 'egyptianQueen' || style === 'thoth') {
    const crown = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.24, -0.08),
          new THREE.Vector2(0.21, 0.08),
          new THREE.Vector2(0.16, 0.22),
          new THREE.Vector2(0.08, 0.29),
          new THREE.Vector2(0.001, 0.31),
        ],
        28
      ),
      hoodMat
    );
    crown.scale.set(1.12, 1.0, 0.86);
    crown.position.set(0, 0.18, -0.03);
    pivot.add(crown);

    const diadem = new THREE.Mesh(new THREE.TorusGeometry(0.146, 0.018, 12, 36).rotateX(Math.PI / 2), trimMat);
    diadem.position.set(0, 0.27, 0.01);
    pivot.add(diadem);

    if (style === 'thoth') {
      const disk = new THREE.Mesh(new THREE.SphereGeometry(0.064, 20, 20), trimMat);
      disk.position.set(0, 0.45, 0.01);
      pivot.add(disk);
      const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.096, 0.014, 10, 28, Math.PI), trimMat);
      crescent.rotation.z = Math.PI;
      crescent.position.set(0, 0.44, 0.01);
      pivot.add(crescent);
    }
  } else if (style === 'explorer') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat);
    hair.position.set(0, 0.185, -0.015);
    pivot.add(hair);

    // Sculpted 18th-Century Tricorne / Captain's Naval Hat
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.148, 0.09, 24), hoodMat);
    cap.position.set(0, 0.27, 0);
    pivot.add(cap);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.018, 3), hoodMat);
    brim.position.set(0, 0.24, 0.01);
    pivot.add(brim);
    const goldRim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.009, 10, 32).rotateX(Math.PI / 2), trimMat);
    goldRim.position.set(0, 0.25, 0.0);
    pivot.add(goldRim);
  } else if (style === 'aviator') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.146, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.65),
      new THREE.MeshStandardMaterial({ color: 0x523620, roughness: 0.56 })
    );
    cap.position.set(0, 0.2, -0.01);
    pivot.add(cap);

    // Leather ear-flaps & aviator brass goggles
    [-1, 1].forEach((s) => {
      const flap = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.06, 6, 8), new THREE.MeshStandardMaterial({ color: 0x48301c, roughness: 0.65 }));
      flap.position.set(s * 0.132, 0.16, -0.005);
      pivot.add(flap);

      const goggleRim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 10, 24), trimMat);
      goggleRim.position.set(s * 0.042, 0.275, 0.128);
      pivot.add(goggleRim);
    });

    const scarfCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0.1),
      new THREE.Vector3(0.16, -0.02, -0.14),
      new THREE.Vector3(0.26, -0.18, -0.32),
    ]);
    pivot.add(new THREE.Mesh(new THREE.TubeGeometry(scarfCurve, 14, 0.042, 10, false), hoodMat));
  } else if (style === 'inventor') {
    // Classic neatly parted swept-back hair
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.142, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.scale.set(0.96, 1.08, 1.05);
    hair.position.set(0, 0.195, -0.016);
    pivot.add(hair);
  } else if (style === 'monk') {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.062, 20, 16), hairMat);
    crown.position.set(0, 0.33, 0);
    pivot.add(crown);
  } else if (style === 'shaman' || style === 'medicineWoman' || style === 'medicineMan') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.64), hairMat);
    hair.position.set(0, 0.19, -0.02);
    pivot.add(hair);
    // Twin woven side-braids hanging beside shoulders
    [-0.125, 0.125].forEach((bx) => {
      const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.24, 6, 10), hairMat);
      braid.position.set(bx, 0.05, 0.04);
      pivot.add(braid);
    });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.144, 0.015, 12, 32).rotateX(Math.PI / 2), trimMat);
    band.position.set(0, 0.25, 0.01);
    pivot.add(band);

    const featherMat = new THREE.MeshStandardMaterial({
      map: featherTex,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.65,
    });
    [-0.08, 0.08].forEach((ox) => {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.24), featherMat);
      f.position.set(ox * 1.4, 0.34, -0.11);
      f.rotation.set(-0.4, ox * 2.2, -ox * 2.4);
      pivot.add(f);
    });
  } else if (style === 'tribalChief') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
    hair.position.set(0, 0.19, -0.02);
    pivot.add(hair);
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 12, 32).rotateX(Math.PI / 2), hoodMat);
    headband.position.set(0, 0.25, 0.01);
    pivot.add(headband);

    // Real Textured Eagle Feathers (alpha-cutout barb cards)
    const featherMat = new THREE.MeshStandardMaterial({
      map: featherTex,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.62,
    });
    for (let f = -5; f <= 5; f++) {
      const fanA = f * 0.24;
      const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.34), featherMat);
      blade.position.set(
        Math.sin(fanA) * 0.2,
        0.38 + (5 - Math.abs(f)) * 0.018,
        -0.1 - Math.cos(fanA) * 0.08
      );
      blade.rotation.set(-0.48, fanA * 0.5, -fanA * 0.92);
      pivot.add(blade);
    }
  } else if (style === 'madiba') {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.142, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshStandardMaterial({ color: def.hairColor ?? 0xdadada, roughness: 0.88 })
    );
    hair.position.set(0, 0.2, -0.015);
    pivot.add(hair);
    [-0.042, 0.042].forEach((gx) => {
      const lensRim = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.003, 8, 20), trimMat);
      lensRim.position.set(gx, 0.194, 0.142);
      pivot.add(lensRim);
    });
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.042, 6).rotateZ(Math.PI / 2), trimMat);
    bridge.position.set(0, 0.196, 0.143);
    pivot.add(bridge);
  } else if (style === 'pharaohTut') {
    const lapisMat = new THREE.MeshPhysicalMaterial({ color: 0x1a3e78, roughness: 0.28, metalness: 0.25, clearcoat: 0.45 });
    const nemes = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.27, -0.14),
          new THREE.Vector2(0.24, 0.04),
          new THREE.Vector2(0.19, 0.2),
          new THREE.Vector2(0.12, 0.3),
          new THREE.Vector2(0.001, 0.33),
        ],
        30
      ),
      trimMat
    );
    nemes.scale.set(1.22, 1.02, 0.88);
    nemes.position.set(0, 0.19, -0.03);
    pivot.add(nemes);
    [0.05, 0.13, 0.21, 0.28].forEach((sy, sIdx) => {
      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(0.195 - sIdx * 0.018, 0.014, 8, 32).rotateX(Math.PI / 2),
        lapisMat
      );
      stripe.scale.set(1.18, 0.88, 1);
      stripe.position.set(0, 0.14 + sy, -0.02);
      pivot.add(stripe);
    });
    const cobraCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.25, 0.142),
      new THREE.Vector3(0, 0.31, 0.168),
      new THREE.Vector3(0, 0.34, 0.155),
    ]);
    pivot.add(new THREE.Mesh(new THREE.TubeGeometry(cobraCurve, 10, 0.011, 8, false), trimMat));
    const royalBeard = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.15, 12), trimMat);
    royalBeard.position.set(0, 0.02, 0.118);
    royalBeard.rotation.x = 0.22;
    pivot.add(royalBeard);
  } else if (style === 'sumerian' || style === 'mesopotamian') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.144, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
    hair.position.set(0, 0.19, -0.02);
    pivot.add(hair);
    const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.152, 0.09, 28), trimMat);
    band1.position.set(0, 0.29, 0);
    pivot.add(band1);
    const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.014, 12, 32).rotateX(Math.PI / 2), hoodMat);
    band2.position.set(0, 0.33, 0);
    pivot.add(band2);
  } else if (style === 'polymath') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.148, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
    hair.position.set(0, 0.185, -0.022);
    pivot.add(hair);
    const beret = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175, 0.142, 0.088, 28),
      new THREE.MeshPhysicalMaterial({ color: 0x7d2228, roughness: 0.72, sheen: 0.7 })
    );
    beret.position.set(0, 0.28, -0.01);
    beret.rotation.z = 0.14;
    pivot.add(beret);
  } else if (style === 'unaging' || style === 'enochSage' || style === 'timeTraveler' || style === 'physicist') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.144, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.64), hairMat);
    hair.position.set(0, 0.19, -0.02);
    pivot.add(hair);
    if (style === 'enochSage') {
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.014, 12, 36).rotateX(Math.PI / 2), trimMat);
      crown.position.set(0, 0.26, 0);
      pivot.add(crown);
    }
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.142, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
    hair.position.set(0, 0.19, -0.02);
    pivot.add(hair);

    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.158, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hoodMat
    );
    hood.scale.set(0.98, 1.08, 1.04);
    hood.position.set(0, 0.19, -0.032);
    hood.rotation.x = -0.45;
    hood.castShadow = true;
    pivot.add(hood);
  }

  return { pivot, eyelids };
}

function addGroundedFootwear(bodyGroup: THREE.Group, mat: THREE.Material) {
  const bootGeo = new THREE.CapsuleGeometry(0.056, 0.12, 8, 12);
  bootGeo.rotateX(Math.PI / 2);
  [-0.12, 0.12].forEach((fx) => {
    const boot = new THREE.Mesh(bootGeo, mat);
    boot.position.set(fx, 0.044, 0.09);
    boot.scale.set(1.0, 0.72, 1.15);
    boot.castShadow = true;
    bodyGroup.add(boot);
  });
}

function addMalaNecklace(bodyGroup: THREE.Group, beadMat: THREE.Material) {
  const count = 18;
  for (let i = 0; i < count; i++) {
    const t = (i / (count - 1)) * Math.PI * 2;
    const x = Math.sin(t) * 0.19;
    const z = Math.cos(t) * 0.15 + 0.05;
    const y = 1.44 - Math.max(0, Math.cos(t)) * 0.22;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), beadMat);
    bead.position.set(x, y, z);
    bodyGroup.add(bead);
  }
}

export function buildCharacters(
  textures: ProceduralTexturePack,
  _isSoftwareGl: boolean
): {
  groupsByRealm: Record<RealmLayer, THREE.Group>;
  visuals: CharacterVisual[];
} {
  const groupsByRealm: Record<RealmLayer, THREE.Group> = {
    surface: new THREE.Group(),
    hidden: new THREE.Group(),
    beyondIce: new THREE.Group(),
    atlantis: new THREE.Group(),
    tartaria: new THREE.Group(),
    lemuria: new THREE.Group(),
    shaolin: new THREE.Group(),
    antiquity: new THREE.Group(),
  };
  const visuals: CharacterVisual[] = [];

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9b66a,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.25,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e26,
    map: textures.barkMap,
    normalMap: textures.barkNormal,
    roughness: 0.78,
  });

  const leatherBootMat = new THREE.MeshStandardMaterial({
    color: 0x2c2018,
    roughness: 0.56,
  });

  const shirtWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xefe9dc,
    normalMap: textures.art.clothNormal,
    roughness: 0.76,
  });

  const craniumGeo = createAnatomicalCraniumGeo();
  const tailoredTorsoGeo = createTailoredTorsoLathe();
  const robeGeo = createRobeLathe(1.5, 0.48, 0.25, 0.28);
  const mantleGeo = createMantleGeometry();

  const sharedHitGeo = new THREE.CapsuleGeometry(0.72, 1.4, 8, 14);
  const sharedHitMat = new THREE.MeshBasicMaterial({ visible: false });
  const shadowGeo = new THREE.PlaneGeometry(1.42, 1.42).rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  const quartzRingMat = new THREE.MeshPhysicalMaterial({
    color: 0x8ef2fa,
    roughness: 0.14,
    metalness: 0.2,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.72,
  });

  CHARACTERS.forEach((def, idx) => {
    const group = new THREE.Group();
    group.position.set(def.position[0], def.position[1], def.position[2]);
    group.rotation.y = def.rotationY;

    const bodyGroup = new THREE.Group();
    group.add(bodyGroup);

    const haloRings: THREE.Mesh[] = [];
    let glowOrb: THREE.Mesh | undefined;
    let threadPoints: THREE.Points | undefined;
    const accent = new THREE.Color(def.accentHex);

    // Real soft ground contact shadow (no artificial glowing hoop around feet!)
    const sh = new THREE.Mesh(shadowGeo, shadowMat);
    sh.position.y = 0.022;
    group.add(sh);

    const isTailoredCoat =
      def.visualStyle === 'inventor' ||
      def.visualStyle === 'explorer' ||
      def.visualStyle === 'aviator' ||
      def.visualStyle === 'madiba' ||
      def.visualStyle === 'timeTraveler' ||
      def.visualStyle === 'physicist';

    const isBuckskin =
      def.visualStyle === 'tribalChief' ||
      def.visualStyle === 'shaman' ||
      def.visualStyle === 'medicineWoman' ||
      def.visualStyle === 'medicineMan';

    const isRoyalSilk =
      def.visualStyle === 'pharaohTut' ||
      def.visualStyle === 'egyptianQueen' ||
      def.visualStyle === 'thoth' ||
      def.visualStyle === 'sumerian' ||
      def.visualStyle === 'mesopotamian' ||
      def.visualStyle === 'unaging';

    const garmentMap = isTailoredCoat
      ? textures.art.fabricWool
      : isBuckskin
        ? textures.art.fabricBuckskin
        : textures.art.fabricSilk;

    const robeMat = new THREE.MeshPhysicalMaterial({
      color: def.robeColor,
      map: isBuckskin ? garmentMap : textures.fabricWeaveMap,
      normalMap: textures.fabricWeaveNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: textures.fabricWeaveRoughness,
      roughness: isTailoredCoat ? 0.72 : isBuckskin ? 0.84 : isRoyalSilk ? 0.56 : 0.78,
      metalness: isRoyalSilk ? 0.08 : 0.02,
      sheen: isBuckskin ? 0.34 : 0.68,
      sheenRoughness: 0.58,
      sheenColor: new THREE.Color(def.robeColor).lerp(new THREE.Color(0xffffff), 0.32),
    });

    const mantleMat = new THREE.MeshPhysicalMaterial({
      color: def.mantleColor,
      map: isBuckskin ? textures.art.fabricBuckskin : textures.fabricWeaveMap,
      normalMap: textures.fabricWeaveNormal,
      normalScale: new THREE.Vector2(0.62, 0.62),
      roughnessMap: textures.fabricWeaveRoughness,
      roughness: 0.64,
      metalness: def.visualStyle === 'pharaohTut' ? 0.28 : 0.08,
      sheen: 0.66,
      sheenRoughness: 0.54,
      sheenColor: new THREE.Color(def.mantleColor).lerp(new THREE.Color(0xfff4d6), 0.35),
    });

    const skinMat = new THREE.MeshPhysicalMaterial({
      color: def.skinColor,
      normalMap: textures.art.skinNormal,
      normalScale: new THREE.Vector2(0.26, 0.26),
      roughness: 0.54,
      metalness: 0.0,
      sheen: 0.18,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(0xffd2b8),
      clearcoat: 0.08,
      clearcoatRoughness: 0.62,
    });

    if (isTailoredCoat) {
      // Genuine separate trousers, boots, tailored jacket, lapels, collar, belt
      const trouserMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(def.robeColor).multiplyScalar(0.72),
        map: textures.art.fabricWool,
        normalMap: textures.art.clothNormal,
        roughness: 0.78,
      });
      addTailoredTrousersAndBoots(bodyGroup, trouserMat, leatherBootMat);

      const coat = new THREE.Mesh(tailoredTorsoGeo, robeMat);
      coat.castShadow = true;
      coat.receiveShadow = true;
      bodyGroup.add(coat);

      addJacketTailoring(bodyGroup, robeMat, shirtWhiteMat, brassMat, leatherBootMat);
    } else if (isBuckskin) {
      // Tunic over fringed moccasins + woven tribal mantle
      const tunic = new THREE.Mesh(createRobeLathe(1.44, 0.36, 0.24, 0.27), robeMat);
      tunic.castShadow = true;
      tunic.receiveShadow = true;
      bodyGroup.add(tunic);

      const blanket = new THREE.Mesh(mantleGeo, mantleMat);
      blanket.position.y = 1.32;
      blanket.castShadow = true;
      bodyGroup.add(blanket);

      const suedeBelt = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.03, 10, 32).rotateX(Math.PI / 2), leatherBootMat);
      suedeBelt.position.y = 0.98;
      bodyGroup.add(suedeBelt);

      addGroundedFootwear(bodyGroup, leatherBootMat);
    } else {
      const robe = new THREE.Mesh(robeGeo, robeMat);
      robe.castShadow = true;
      robe.receiveShadow = true;
      bodyGroup.add(robe);

      const mantle = new THREE.Mesh(mantleGeo, mantleMat);
      mantle.position.y = 1.33;
      mantle.castShadow = true;
      bodyGroup.add(mantle);

      const sash = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.034, 12, 36).rotateX(Math.PI / 2), brassMat);
      sash.position.y = 1.01;
      bodyGroup.add(sash);

      addGroundedFootwear(bodyGroup, leatherBootMat);
    }

    const leftArm = createArticulatedArm(-1, robeMat, skinMat, brassMat, isTailoredCoat);
    const rightArm = createArticulatedArm(1, robeMat, skinMat, brassMat, isTailoredCoat);
    bodyGroup.add(leftArm);
    bodyGroup.add(rightArm);

    const { pivot: headGroup, eyelids } = createAnatomicalHead(
      skinMat,
      mantleMat,
      brassMat,
      craniumGeo,
      textures.art.eyeMap,
      textures.art.featherMap,
      def
    );
    bodyGroup.add(headGroup);

    // Character props / historical gear (realistic brass & wood rather than generic neon orbs)
    if (def.visualStyle === 'shaolinMonk') {
      addMalaNecklace(bodyGroup, woodMat);
      glowOrb = createStaff(bodyGroup, 0.42, 0.14, 1.94, woodMat, brassMat, accent.getHex());
    } else if (def.visualStyle === 'lumen' || def.visualStyle === 'monk') {
      const crest = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.018, 14, 56), brassMat);
      crest.position.set(0, 1.62, -0.22);
      bodyGroup.add(crest);
      haloRings.push(crest);
    } else if (def.visualStyle === 'sora' || def.visualStyle === 'astral' || def.visualStyle === 'physicist') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.014, 10, 48), quartzRingMat);
      ring.position.y = 1.24;
      ring.rotation.set(0.48, 0, 0.35);
      bodyGroup.add(ring);
      haloRings.push(ring);
    } else if (
      def.visualStyle === 'oren' ||
      def.visualStyle === 'thoth' ||
      def.visualStyle === 'sumerian' ||
      def.visualStyle === 'mesopotamian' ||
      def.visualStyle === 'enochSage'
    ) {
      const tablet = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.42, 0.024),
        new THREE.MeshStandardMaterial({
          map: textures.akashicTabletMap,
          roughness: 0.28,
          metalness: 0.2,
        })
      );
      tablet.position.set(0, 1.22, 0.42);
      tablet.rotation.x = -0.35;
      bodyGroup.add(tablet);
      glowOrb = tablet;

      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 10, 36), brassMat);
      frame.position.set(0, 1.22, 0.41);
      frame.rotation.x = -0.35;
      bodyGroup.add(frame);
      haloRings.push(frame);
    } else if (def.visualStyle === 'pharaohTut') {
      glowOrb = createStaff(bodyGroup, 0.38, 0.22, 1.56, brassMat, brassMat, 0xf7cf74);
      const ankhLoop = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 10, 28), brassMat);
      ankhLoop.position.set(0.38, 1.72, 0.2);
      bodyGroup.add(ankhLoop);
      haloRings.push(ankhLoop);
    } else if (def.visualStyle === 'polymath') {
      const comp1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.004, 0.34, 8), brassMat);
      comp1.position.set(-0.24, 1.22, 0.36);
      comp1.rotation.z = 0.28;
      bodyGroup.add(comp1);
    } else if (def.visualStyle === 'tribalChief') {
      const gorget = new THREE.Mesh(
        new THREE.CylinderGeometry(0.135, 0.135, 0.022, 24),
        new THREE.MeshPhysicalMaterial({ color: 0x3a9fa6, roughness: 0.28, clearcoat: 0.55 })
      );
      gorget.rotation.x = Math.PI / 2 - 0.18;
      gorget.position.set(0, 1.32, 0.26);
      bodyGroup.add(gorget);
      glowOrb = createStaff(bodyGroup, 0.4, 0.18, 1.88, woodMat, brassMat, 0xe89448);
    } else if (def.visualStyle === 'inventor') {
      glowOrb = createStaff(bodyGroup, 0.42, 0.16, 1.88, brassMat, brassMat, 0x8ef8ff);
      const coil1 = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 10, 28).rotateX(Math.PI / 2), brassMat);
      coil1.position.set(0.42, 1.72, 0.14);
      bodyGroup.add(coil1);
      haloRings.push(coil1);
    } else if (
      def.visualStyle === 'wizard' ||
      def.visualStyle === 'shaman' ||
      def.visualStyle === 'medicineMan' ||
      def.visualStyle === 'medicineWoman' ||
      def.visualStyle === 'ancestor'
    ) {
      glowOrb = createStaff(bodyGroup, 0.42, 0.14, 1.92, woodMat, brassMat, accent.getHex());
    } else if (def.visualStyle === 'unaging') {
      const ptCount = 12;
      const positions = new Float32Array(ptCount * 3);
      for (let i = 0; i < ptCount; i++) {
        const a = (i / ptCount) * Math.PI * 2;
        positions[i * 3] = Math.cos(a) * 0.52;
        positions[i * 3 + 1] = 0.5 + (i / ptCount) * 1.6;
        positions[i * 3 + 2] = Math.sin(a) * 0.52;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      threadPoints = new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({
          size: 0.055,
          map: textures.glowSprite,
          color: 0xffe8a8,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      bodyGroup.add(threadPoints);
    }

    // Subtle invisible auraSprite unless player approaches directly (zero cloudy white blobs over faces!)
    const auraSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: accent,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    auraSprite.position.y = 1.44;
    auraSprite.scale.set(1.3, 1.3, 1);
    auraSprite.visible = false;
    group.add(auraSprite);

    const hitMesh = new THREE.Mesh(sharedHitGeo, sharedHitMat);
    hitMesh.position.y = 1.15;
    hitMesh.userData = { charId: def.id };
    hitMesh.layers.set(1);
    group.add(hitMesh);

    groupsByRealm[def.realm].add(group);

    visuals.push({
      def,
      group,
      bodyGroup,
      headGroup,
      leftArm,
      rightArm,
      eyelids,
      hitMesh,
      haloRings,
      glowOrb,
      threadPoints,
      auraSprite,
      baseY: 0,
      phase: idx * 1.47,
      met: false,
      pulseReact: 0,
    });
  });

  for (const r of REALM_ORDER) {
    if (!groupsByRealm[r]) groupsByRealm[r] = new THREE.Group();
  }

  return { groupsByRealm, visuals };
}

export function buildBackgroundNPCs(textures: ProceduralTexturePack): {
  groupsByRealm: Record<RealmLayer, THREE.Group>;
  npcs: BackgroundNpcVisual[];
} {
  const groupsByRealm: Record<RealmLayer, THREE.Group> = {
    surface: new THREE.Group(),
    hidden: new THREE.Group(),
    beyondIce: new THREE.Group(),
    atlantis: new THREE.Group(),
    tartaria: new THREE.Group(),
    lemuria: new THREE.Group(),
    shaolin: new THREE.Group(),
    antiquity: new THREE.Group(),
  };

  const npcs: BackgroundNpcVisual[] = [];
  const craniumGeo = createAnatomicalCraniumGeo();
  const robeGeo = createRobeLathe(1.42, 0.42, 0.23, 0.25);
  const coatGeo = createTailoredTorsoLathe();

  const brassMat = new THREE.MeshPhysicalMaterial({ color: 0xdbb768, metalness: 0.88, roughness: 0.25 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x2c2018, roughness: 0.58 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xefe9dc, roughness: 0.78 });
  const shadowGeo = new THREE.PlaneGeometry(1.36, 1.36).rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });

  const placements: Array<{
    realm: RealmLayer;
    pos: [number, number, number];
    rotY: number;
    robe: number;
    mantle: number;
    skin: number;
    style: CharacterDef['visualStyle'];
    roleAction: BackgroundNpcVisual['roleAction'];
  }> = [
    { realm: 'shaolin', pos: [-9.2, 0, 1.6], rotY: 0.4, robe: 0xc26528, mantle: 0x5c2e22, skin: 0xd6b08a, style: 'shaolinMonk', roleAction: 'kata' },
    { realm: 'shaolin', pos: [9.2, 0, 1.6], rotY: -0.4, robe: 0xc26528, mantle: 0x5c2e22, skin: 0xd8b490, style: 'shaolinMonk', roleAction: 'kata' },
    { realm: 'shaolin', pos: [-4.6, 0, -4.6], rotY: 0.2, robe: 0x62625c, mantle: 0x9c6e3b, skin: 0xd2ac84, style: 'shaolinMonk', roleAction: 'kata' },
    { realm: 'shaolin', pos: [4.6, 0, -4.6], rotY: -0.2, robe: 0x62625c, mantle: 0x9c6e3b, skin: 0xd5af88, style: 'shaolinMonk', roleAction: 'kata' },

    { realm: 'atlantis', pos: [-7.2, 0, 3.8], rotY: 1.1, robe: 0x2a697d, mantle: 0xebe3d2, skin: 0xcfa482, style: 'unaging', roleAction: 'operateTech' },
    { realm: 'atlantis', pos: [7.8, 0, -3.4], rotY: -1.3, robe: 0x2a697d, mantle: 0xe6cf9a, skin: 0xdab290, style: 'unaging', roleAction: 'operateTech' },

    { realm: 'tartaria', pos: [-5.9, 0, 5.4], rotY: 0.9, robe: 0x3b4454, mantle: 0xb88f54, skin: 0xdfc0a4, style: 'physicist', roleAction: 'operateTech' },
    { realm: 'tartaria', pos: [9.2, 0, -5.8], rotY: -0.8, robe: 0x3b4454, mantle: 0xb88f54, skin: 0xd9b89b, style: 'physicist', roleAction: 'operateTech' },

    { realm: 'lemuria', pos: [-8.6, 0, -4.2], rotY: 0.8, robe: 0x457369, mantle: 0xe6baa4, skin: 0xc49572, style: 'shaman', roleAction: 'tend' },
    { realm: 'lemuria', pos: [8.4, 0, -4.0], rotY: -0.8, robe: 0x9c5b56, mantle: 0xa2dcd2, skin: 0xcb9d79, style: 'medicineWoman', roleAction: 'tend' },

    { realm: 'antiquity', pos: [-8.2, 0, -1.6], rotY: 0.95, robe: 0xe8ddc2, mantle: 0x2c5c88, skin: 0xc4966e, style: 'sumerian', roleAction: 'operateTech' },
    { realm: 'antiquity', pos: [8.2, 0, -1.6], rotY: -0.95, robe: 0xe8ddc2, mantle: 0xc89a42, skin: 0xc89870, style: 'thoth', roleAction: 'tend' },

    { realm: 'beyondIce', pos: [-9.2, 0, 5.4], rotY: 0.85, robe: 0x223b52, mantle: 0xb89662, skin: 0xdeb99c, style: 'explorer', roleAction: 'tend' },
    { realm: 'beyondIce', pos: [9.4, 0, 7.2], rotY: -0.9, robe: 0x3f3328, mantle: 0xc2b296, skin: 0xd9b89b, style: 'aviator', roleAction: 'operateTech' },
  ];

  placements.forEach((p, idx) => {
    const group = new THREE.Group();
    group.position.set(p.pos[0], p.pos[1], p.pos[2]);
    group.rotation.y = p.rotY;

    const sh = new THREE.Mesh(shadowGeo, shadowMat);
    sh.position.y = 0.02;
    group.add(sh);

    const torso = new THREE.Group();
    group.add(torso);

    const tailored = p.style === 'explorer' || p.style === 'aviator' || p.style === 'physicist';

    const robeMat = new THREE.MeshPhysicalMaterial({
      color: p.robe,
      map: textures.fabricWeaveMap,
      normalMap: textures.fabricWeaveNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: textures.fabricWeaveRoughness,
      roughness: 0.76,
      sheen: 0.58,
      sheenRoughness: 0.6,
    });
    const mantleMat = new THREE.MeshPhysicalMaterial({
      color: p.mantle,
      map: textures.fabricWeaveMap,
      normalMap: textures.fabricWeaveNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.66,
      sheen: 0.52,
    });
    const skinMat = new THREE.MeshPhysicalMaterial({
      color: p.skin,
      normalMap: textures.art.skinNormal,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughness: 0.55,
      sheen: 0.16,
      sheenColor: new THREE.Color(0xffd2b8),
    });

    if (tailored) {
      const trouserMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(p.robe).multiplyScalar(0.72),
        map: textures.art.fabricWool,
        roughness: 0.8,
      });
      addTailoredTrousersAndBoots(torso, trouserMat, bootMat);
      const coat = new THREE.Mesh(coatGeo, robeMat);
      coat.castShadow = true;
      torso.add(coat);
      addJacketTailoring(torso, robeMat, shirtMat, brassMat, bootMat);
    } else {
      const robe = new THREE.Mesh(robeGeo, robeMat);
      robe.castShadow = true;
      torso.add(robe);
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 10, 28).rotateX(Math.PI / 2), brassMat);
      belt.position.y = 0.96;
      torso.add(belt);
      addGroundedFootwear(torso, bootMat);
    }

    const leftArm = createArticulatedArm(-1, robeMat, skinMat, brassMat, tailored, 0.28);
    const rightArm = createArticulatedArm(1, robeMat, skinMat, brassMat, tailored, 0.28);
    torso.add(leftArm);
    torso.add(rightArm);

    const { pivot: headGroup } = createAnatomicalHead(
      skinMat,
      mantleMat,
      brassMat,
      craniumGeo,
      textures.art.eyeMap,
      textures.art.featherMap,
      {
        visualStyle: p.style,
        skinColor: p.skin,
      }
    );
    headGroup.position.y = tailored ? 1.54 : 1.44;
    torso.add(headGroup);

    if (p.roleAction === 'operateTech') {
      const holoOrb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 2),
        new THREE.MeshPhysicalMaterial({ color: 0x7be8f2, emissive: 0x3ec8d8, emissiveIntensity: 0.45, roughness: 0.14 })
      );
      holoOrb.position.set(0, 1.28, 0.54);
      group.add(holoOrb);

      const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 8, 28).rotateX(Math.PI / 2), brassMat);
      holoRing.position.set(0, 1.18, 0.54);
      group.add(holoRing);
    }

    groupsByRealm[p.realm].add(group);
    npcs.push({
      realm: p.realm,
      group,
      torso,
      headGroup,
      leftArm,
      rightArm,
      roleAction: p.roleAction,
      phase: idx * 0.95,
    });
  });

  return { groupsByRealm, npcs };
}

export function createDynamicTimeGuestVisual(textures: ProceduralTexturePack): DynamicTimeGuestVisual {
  const group = new THREE.Group();
  group.visible = false;

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.42).rotateX(-Math.PI / 2), shadowMat);
  sh.position.y = 0.024;
  group.add(sh);

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6c173,
    map: textures.brassMap,
    normalMap: textures.brassNormal,
    roughnessMap: textures.brassRoughness,
    metalness: 0.92,
    roughness: 0.24,
    clearcoat: 0.25,
  });

  const robeMat = new THREE.MeshPhysicalMaterial({
    color: 0x264462,
    map: textures.fabricWeaveMap,
    normalMap: textures.fabricWeaveNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: textures.fabricWeaveRoughness,
    roughness: 0.64,
    metalness: 0.06,
    sheen: 0.68,
    sheenRoughness: 0.55,
  });

  const mantleMat = new THREE.MeshPhysicalMaterial({
    color: 0x72dce8,
    map: textures.fabricWeaveMap,
    normalMap: textures.fabricWeaveNormal,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughnessMap: textures.fabricWeaveRoughness,
    roughness: 0.54,
    metalness: 0.14,
    sheen: 0.66,
  });

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xd9b89e,
    normalMap: textures.art.skinNormal,
    normalScale: new THREE.Vector2(0.26, 0.26),
    roughness: 0.54,
    sheen: 0.18,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color(0xffd2b8),
    clearcoat: 0.08,
  });

  const bootMat = new THREE.MeshStandardMaterial({ color: 0x2c2018, roughness: 0.58 });

  const robe = new THREE.Mesh(createRobeLathe(1.5, 0.48, 0.25, 0.28), robeMat);
  robe.castShadow = true;
  robe.receiveShadow = true;
  bodyGroup.add(robe);

  const mantle = new THREE.Mesh(createMantleGeometry(), mantleMat);
  mantle.position.y = 1.33;
  mantle.castShadow = true;
  bodyGroup.add(mantle);

  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.032, 12, 36).rotateX(Math.PI / 2), brassMat);
  sash.position.y = 1.01;
  bodyGroup.add(sash);

  addGroundedFootwear(bodyGroup, bootMat);

  const leftArm = createArticulatedArm(-1, robeMat, skinMat, brassMat, false);
  const rightArm = createArticulatedArm(1, robeMat, skinMat, brassMat, false);
  bodyGroup.add(leftArm, rightArm);

  const craniumGeo = createAnatomicalCraniumGeo();
  const { pivot: headGroup, eyelids } = createAnatomicalHead(
    skinMat,
    mantleMat,
    brassMat,
    craniumGeo,
    textures.art.eyeMap,
    textures.art.featherMap,
    {
      visualStyle: 'timeTraveler',
      skinColor: 0xd9b89e,
      hairColor: 0x3b322b,
      irisColor: 0x458096,
    }
  );
  bodyGroup.add(headGroup);

  const chronoRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.018, 12, 48),
    brassMat
  );
  chronoRing.position.set(0, 1.32, 0);
  chronoRing.rotation.x = 0.6;
  bodyGroup.add(chronoRing);

  const hitMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.75, 1.45, 8, 14),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 1.15;
  hitMesh.userData = { timeGuest: true };
  hitMesh.layers.set(1);
  group.add(hitMesh);

  return {
    group,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    eyelids,
    hitMesh,
    chronoRing,
    robeMat,
    mantleMat,
    pulseReact: 0,
  };
}
