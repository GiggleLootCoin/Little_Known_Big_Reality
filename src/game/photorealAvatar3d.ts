import * as THREE from 'three';
import {
  BespokeStyleSpec,
  buildGuestBespokeSpec,
  buildNpcBespokeSpec,
  buildPlayerBespokeSpec,
  getBespokeVariantSprite,
  getCharacterSprite,
  preloadCharacterSprites,
  ProcessedSprite,
  SpriteKey,
} from './characterSprites';
import type { CharacterAppearance } from './characterTypes';
import type { CharacterDef, TimeTravelGuestDef } from './data';

interface RigAnchors {
  legSplitY: number;
  seamX: number;
  armSplitY: number;
  armStopY: number;
  leftArmMaxX: number;
  rightArmMinX: number;
  headEndY: number;
  neckPivotX: number;
}

const RIG_ANCHORS: Record<SpriteKey, RigAnchors> = {
  explorer_woman: {
    legSplitY: 0.56,
    seamX: 0.545,
    armSplitY: 0.24,
    armStopY: 0.57,
    leftArmMaxX: 0.42,
    rightArmMinX: 0.64,
    headEndY: 0.205,
    neckPivotX: 0.52,
  },
  ranger_man: {
    legSplitY: 0.58,
    seamX: 0.495,
    armSplitY: 0.22,
    armStopY: 0.56,
    leftArmMaxX: 0.37,
    rightArmMinX: 0.63,
    headEndY: 0.195,
    neckPivotX: 0.50,
  },
  mystic_woman: {
    legSplitY: 0.56,
    seamX: 0.515,
    armSplitY: 0.22,
    armStopY: 0.56,
    leftArmMaxX: 0.40,
    rightArmMinX: 0.61,
    headEndY: 0.205,
    neckPivotX: 0.51,
  },
  sage_elder: {
    legSplitY: 0.73,
    seamX: 0.515,
    armSplitY: 0.24,
    armStopY: 0.58,
    leftArmMaxX: 0.36,
    rightArmMinX: 0.64,
    headEndY: 0.225,
    neckPivotX: 0.51,
  },
  regal_emissary: {
    legSplitY: 0.77,
    seamX: 0.565,
    armSplitY: 0.23,
    armStopY: 0.58,
    leftArmMaxX: 0.38,
    rightArmMinX: 0.63,
    headEndY: 0.205,
    neckPivotX: 0.52,
  },
};

let sharedContactShadowTex: THREE.CanvasTexture | null = null;
function getContactShadowTexture(): THREE.CanvasTexture {
  if (sharedContactShadowTex) return sharedContactShadowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    g.addColorStop(0, 'rgba(6, 8, 12, 0.58)');
    g.addColorStop(0.55, 'rgba(6, 8, 12, 0.24)');
    g.addColorStop(1, 'rgba(6, 8, 12, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedContactShadowTex = tex;
  return tex;
}

const rigTextureCache = new Map<string, THREE.CanvasTexture>();

function getOrCreateRigTexture(sprite: ProcessedSprite, cacheKey: string, anisotropy: number): THREE.CanvasTexture {
  const existing = rigTextureCache.get(cacheKey);
  if (existing && existing.image === sprite.canvas) return existing;
  if (existing) existing.dispose();

  const tex = new THREE.CanvasTexture(sprite.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  rigTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Builds a PlaneGeometry anchored around pivot `(px, py)` in normalized image coords,
 * mapping UVs cleanly to `(nx0..nx1, ny0..ny1)`.
 */
function buildSegmentPlane(
  W: number,
  H: number,
  nx0: number,
  ny0: number,
  nx1: number,
  ny1: number,
  px: number,
  py: number
): THREE.BufferGeometry {
  const segW = Math.max(0.01, (nx1 - nx0) * W);
  const segH = Math.max(0.01, (ny1 - ny0) * H);
  const geo = new THREE.PlaneGeometry(segW, segH, 1, 1);

  const centerOffsetX = ((nx0 + nx1) * 0.5 - px) * W;
  const centerOffsetY = (py - (ny0 + ny1) * 0.5) * H;
  geo.translate(centerOffsetX, centerOffsetY, 0);

  const uv = geo.attributes.uv;
  // PlaneGeometry vertex order: 0=top-left, 1=top-right, 2=bottom-left, 3=bottom-right
  uv.setXY(0, nx0, 1 - ny0);
  uv.setXY(1, nx1, 1 - ny0);
  uv.setXY(2, nx0, 1 - ny1);
  uv.setXY(3, nx1, 1 - ny1);
  uv.needsUpdate = true;

  return geo;
}

export interface PhotorealHumanRig {
  root: THREE.Group;
  facingPivot: THREE.Group;
  hipsPivot: THREE.Group;
  torsoGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  shadowDisc: THREE.Mesh;
  spec: BespokeStyleSpec;
  profileId?: string;
  anisotropy: number;
  baseH: number;
  baseW: number;
  hipWorldY: number;
  populated: boolean;
}

function disposeSegmentChildren(group: THREE.Object3D): void {
  const toRemove = [...group.children];
  for (const child of toRemove) {
    disposeSegmentChildren(child);
    const m = child as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    if (m.material) {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) mat.dispose();
    }
    group.remove(child);
  }
}

export function buildPhotorealHuman3D(
  spec: BespokeStyleSpec,
  anisotropy = 4,
  profileId?: string
): PhotorealHumanRig {
  preloadCharacterSprites();

  const root = new THREE.Group();
  const shadowGeo = new THREE.PlaneGeometry(1.05, 0.72);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.015;
  root.add(shadowDisc);

  const facingPivot = new THREE.Group();
  root.add(facingPivot);

  const hipsPivot = new THREE.Group();
  facingPivot.add(hipsPivot);

  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();
  hipsPivot.add(leftLeg, rightLeg);

  const torsoGroup = new THREE.Group();
  hipsPivot.add(torsoGroup);

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  const headGroup = new THREE.Group();
  torsoGroup.add(leftArm, rightArm, headGroup);

  const rig: PhotorealHumanRig = {
    root,
    facingPivot,
    hipsPivot,
    torsoGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    headGroup,
    shadowDisc,
    spec,
    profileId,
    anisotropy,
    baseH: 1.78 * spec.heightScale,
    baseW: 1.15 * spec.heightScale * spec.widthScale,
    hipWorldY: 0.75 * spec.heightScale,
    populated: false,
  };

  syncPhotorealRigSprite(rig);
  return rig;
}

/**
 * Populates or refreshes the 6 articulated 3D photographic cutout planes on a human rig.
 * Safe to call repeatedly when sprites finish async loading.
 */
export function syncPhotorealRigSprite(rig: PhotorealHumanRig): boolean {
  const sprite = getBespokeVariantSprite(rig.spec) || getCharacterSprite(rig.spec.baseKey);
  if (!sprite) {
    // Invisible hit-volume proxy so clicking/hovering works immediately before async load completes
    if (rig.torsoGroup.children.length === 0) {
      const hitGeo = new THREE.BoxGeometry(0.65, rig.baseH, 0.45);
      hitGeo.translate(0, rig.baseH * 0.5, 0);
      const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.layers.set(1);
      rig.torsoGroup.add(hitMesh);
    }
    return false;
  }

  if (rig.populated) return true;

  // Dispose initial proxy or stale segments cleanly
  disposeSegmentChildren(rig.leftLeg);
  disposeSegmentChildren(rig.rightLeg);
  disposeSegmentChildren(rig.leftArm);
  disposeSegmentChildren(rig.rightArm);
  disposeSegmentChildren(rig.headGroup);
  // Clear torso direct children except leftArm, rightArm, headGroup
  for (const child of [...rig.torsoGroup.children]) {
    if (child !== rig.leftArm && child !== rig.rightArm && child !== rig.headGroup) {
      const m = child as THREE.Mesh;
      m.geometry?.dispose();
      if (m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mm) => mm.dispose());
      }
      rig.torsoGroup.remove(child);
    }
  }

  const H = 1.8 * rig.spec.heightScale;
  const W = H * sprite.aspect * rig.spec.widthScale;
  rig.baseH = H;
  rig.baseW = W;

  const baseAnc = RIG_ANCHORS[sprite.key];
  const flipped = Boolean(rig.spec.flipPose);
  const anc: RigAnchors = flipped
    ? {
        legSplitY: baseAnc.legSplitY,
        seamX: 1 - baseAnc.seamX,
        armSplitY: baseAnc.armSplitY,
        armStopY: baseAnc.armStopY,
        leftArmMaxX: 1 - baseAnc.rightArmMinX,
        rightArmMinX: 1 - baseAnc.leftArmMaxX,
        headEndY: baseAnc.headEndY,
        neckPivotX: 1 - baseAnc.neckPivotX,
      }
    : baseAnc;

  const hipY = (1 - anc.legSplitY) * H;
  rig.hipWorldY = hipY;
  rig.hipsPivot.position.set(0, hipY, 0);

  const tex = getOrCreateRigTexture(sprite, rig.spec.cacheKey, rig.anisotropy);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.34,
    transparent: false,
    side: THREE.DoubleSide,
    roughness: 0.86,
    metalness: 0.03,
  });

  // Silhouette shadow caster so directional sun shadows match exact human body & limbs
  const depthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });

  const makePartMesh = (geo: THREE.BufferGeometry, zOffset: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.z = zOffset;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.customDepthMaterial = depthMat;
    mesh.layers.set(1);
    return mesh;
  };

  const legOverlap = 0.025;
  const seamX = anc.seamX;
  const legSplitY = anc.legSplitY;
  const headEndY = anc.headEndY;

  // 1. Left Leg (hinges at left hip)
  const lHipNx = Math.max(0.28, seamX * 0.65);
  rig.leftLeg.position.set((lHipNx - 0.5) * W, 0, -0.026);
  rig.leftLeg.add(
    makePartMesh(
      buildSegmentPlane(W, H, 0, legSplitY - 0.02, seamX + legOverlap, 1.0, lHipNx, legSplitY),
      0
    )
  );

  // 2. Right Leg (hinges at right hip)
  const rHipNx = Math.min(0.72, seamX + 0.14);
  rig.rightLeg.position.set((rHipNx - 0.5) * W, 0, 0.026);
  rig.rightLeg.add(
    makePartMesh(
      buildSegmentPlane(W, H, seamX - legOverlap, legSplitY - 0.02, 1.0, 1.0, rHipNx, legSplitY),
      0
    )
  );

  // 3. Core Torso
  const torsoMesh = makePartMesh(
    buildSegmentPlane(W, H, anc.leftArmMaxX - 0.015, headEndY - 0.02, anc.rightArmMinX + 0.015, legSplitY + 0.03, 0.5, legSplitY),
    0
  );
  rig.torsoGroup.add(torsoMesh);

  // Optional Lower Skirt/Coat Apron for long-robed explorers
  if (rig.spec.hasCoatOrSkirt) {
    const skirtMesh = makePartMesh(
      buildSegmentPlane(W, H, 0, anc.armStopY, 1.0, legSplitY + 0.03, 0.5, legSplitY),
      0.008
    );
    rig.torsoGroup.add(skirtMesh);
  }

  // 4. Left Arm (hinges at left shoulder)
  rig.leftArm.position.set((anc.leftArmMaxX - 0.5) * W, (legSplitY - anc.armSplitY) * H, -0.038);
  rig.leftArm.add(
    makePartMesh(
      buildSegmentPlane(W, H, 0, anc.armSplitY, anc.leftArmMaxX + 0.025, legSplitY + 0.02, anc.leftArmMaxX, anc.armSplitY),
      0
    )
  );

  // 5. Right Arm (hinges at right shoulder)
  rig.rightArm.position.set((anc.rightArmMinX - 0.5) * W, (legSplitY - anc.armSplitY) * H, 0.042);
  rig.rightArm.add(
    makePartMesh(
      buildSegmentPlane(W, H, anc.rightArmMinX - 0.025, anc.armSplitY, 1.0, legSplitY + 0.02, anc.rightArmMinX, anc.armSplitY),
      0
    )
  );

  // 6. Head & Hair (hinges at neck pivot)
  rig.headGroup.position.set((anc.neckPivotX - 0.5) * W, (legSplitY - headEndY) * H, 0.018);
  rig.headGroup.add(
    makePartMesh(
      buildSegmentPlane(W, H, 0, 0, 1.0, headEndY + 0.03, anc.neckPivotX, headEndY),
      0
    )
  );

  rig.populated = true;
  return true;
}

export interface PhotorealAnimInput {
  time: number;
  walkPhase: number;
  speedRatio: number;
  camX: number;
  camZ: number;
  worldX: number;
  worldZ: number;
  sitting?: boolean;
  speaking?: boolean;
  jumpOffset?: number;
  phaseOffset?: number;
}

export function updatePhotorealHumanAnimation(
  rig: PhotorealHumanRig,
  input: PhotorealAnimInput
): void {
  if (!rig.populated) {
    syncPhotorealRigSprite(rig);
  }

  const {
    time,
    walkPhase,
    speedRatio,
    camX,
    camZ,
    worldX,
    worldZ,
    sitting = false,
    speaking = false,
    jumpOffset = 0,
    phaseOffset = 0,
  } = input;

  // Cylindrical billboard: orient smoothly toward camera azimuth around Y axis
  // so photographic humans always retain full realistic silhouette & shadows at all 360° camera orbits!
  const dxCam = camX - worldX;
  const dzCam = camZ - worldZ;
  if (dxCam * dxCam + dzCam * dzCam > 0.0004) {
    rig.facingPivot.rotation.y = Math.atan2(dxCam, dzCam);
  }

  const isMoving = !sitting && speedRatio > 0.03;
  const s = Math.min(1.15, Math.max(0, speedRatio));
  const sinW = Math.sin(walkPhase);
  const cosW = Math.cos(walkPhase);

  const breath = Math.sin(time * 2.1 + phaseOffset) * 0.012;
  const strideBob = isMoving ? Math.abs(sinW) * s * (rig.baseH * 0.036) : 0;
  const sitDrop = sitting ? -rig.baseH * 0.14 : 0;

  rig.hipsPivot.position.y = rig.hipWorldY + jumpOffset + strideBob + sitDrop;

  // Contact shadow shrinks subtly on jump
  const shScale = Math.max(0.45, 1 - jumpOffset * 0.35);
  rig.shadowDisc.scale.set(rig.baseW * 0.72 * shScale, 1, rig.baseW * 0.72 * shScale);

  // Leg swing & foot lift
  const leftSwing = isMoving ? sinW * 0.23 * s : 0;
  const rightSwing = isMoving ? -sinW * 0.23 * s : 0;
  const leftLift = isMoving ? Math.max(0, cosW) * rig.baseH * 0.044 * s : 0;
  const rightLift = isMoving ? Math.max(0, -cosW) * rig.baseH * 0.044 * s : 0;

  rig.leftLeg.rotation.z = leftSwing;
  rig.leftLeg.position.y = leftLift;
  rig.rightLeg.rotation.z = rightSwing;
  rig.rightLeg.position.y = rightLift;

  // Upper torso breathing & agile forward stride lean
  const idleSway = isMoving ? 0 : Math.sin(time * 0.85 + phaseOffset) * 0.016;
  const torsoLean = isMoving ? -0.042 * s - sinW * 0.014 * s : idleSway;
  rig.torsoGroup.rotation.z = torsoLean;
  rig.torsoGroup.scale.set(1 + breath * 0.35, 1 + breath, 1);

  // Natural arm counter-swing & alive conversational gesturing
  const armSwing = isMoving ? sinW * 0.19 * s : Math.sin(time * 1.3 + phaseOffset) * 0.022;
  const speakGesture = speaking ? Math.sin(time * 4.3 + phaseOffset) * 0.095 : 0;
  rig.leftArm.rotation.z = armSwing - speakGesture * 0.5;
  rig.rightArm.rotation.z = -armSwing + speakGesture;

  // Attentive head poise & nod
  const headLook = speaking
    ? Math.sin(time * 2.8 + phaseOffset) * 0.036
    : Math.sin(time * 0.65 + phaseOffset) * 0.026;
  rig.headGroup.rotation.z = -torsoLean * 0.45 + headLook;
}

export function getPlayerPhotorealSpec(appearance: CharacterAppearance, profileId?: string): BespokeStyleSpec {
  return buildPlayerBespokeSpec(appearance, profileId);
}

export function getNpcPhotorealSpec(def: CharacterDef): BespokeStyleSpec {
  return buildNpcBespokeSpec(def);
}

export function getGuestPhotorealSpec(guest: TimeTravelGuestDef): BespokeStyleSpec {
  return buildGuestBespokeSpec(guest);
}
