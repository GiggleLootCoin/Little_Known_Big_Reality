import type { CharacterAppearance } from './characterTypes';
import {
  BespokeStyleSpec,
  buildNpcBespokeSpec,
  buildPlayerBespokeSpec,
  getBespokeVariantSprite,
  getCharacterSprite,
  getNaturalCharacterFilter,
  preloadCharacterSprites,
  ProcessedSprite,
  SpriteKey,
} from './characterSprites';
import type { CharacterDef } from './data';

export interface Avatar2DRenderOptions {
  x: number;
  y: number;
  scale: number;
  time: number;
  walkPhase: number;
  speedRatio: number; // 0 idle .. 1 sprint
  facing: 1 | -1; // 1 right, -1 left
  viewAngle?: number;
  windStrength?: number;
  showGroundShadow?: boolean;
  sitting?: boolean;
  speaking?: boolean;
  jumpOffset?: number;
  highlightRim?: string;
  profileId?: string;
  phaseOffset?: number;
  spriteKeyOverride?: SpriteKey;
  bespokeSpec?: BespokeStyleSpec;
  filterOverride?: string;
}

interface RigAnchors {
  legSplitY: number; // fraction of height where lower legs divide
  seamX: number; // horizontal divider between left and right boot/leg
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

/**
 * Core articulated human drawer used for BOTH the Player Explorer and all NPCs/Time Guests.
 * Renders split stepping legs & shadow shift, arm counter-swing, organic breathing chest rise,
 * cloth/cape flutter, natural idle weight-shifting, and conversational head gestures.
 */
export function drawArticulatedHuman(
  ctx: CanvasRenderingContext2D,
  sprite: ProcessedSprite,
  opts: Avatar2DRenderOptions
): void {
  const {
    x,
    y,
    scale,
    time,
    walkPhase,
    speedRatio,
    facing,
    viewAngle = 0,
    showGroundShadow = true,
    sitting = false,
    speaking = false,
    jumpOffset = 0,
    phaseOffset = 0,
    profileId,
    bespokeSpec,
    filterOverride,
  } = opts;

  const heightScale = bespokeSpec?.heightScale ?? 1.0;
  const targetH = 192 * scale * heightScale;
  const rig = RIG_ANCHORS[sprite.key];

  const isMoving = !sitting && speedRatio > 0.03;
  const s = Math.min(1.15, Math.max(0, speedRatio));
  const sinW = Math.sin(walkPhase);
  const cosW = Math.cos(walkPhase);

  // Subtle squash horizontally only when looking nearly straight away/toward
  const squashX = Math.max(0.76, Math.abs(Math.cos(viewAngle * 0.52)) * 0.24 + 0.76);
  const widthScale = bespokeSpec?.widthScale ?? 1.0;
  const drawW = targetH * sprite.aspect * squashX * widthScale;
  const drawH = targetH;

  // Dual footstep shadows that separate & pulse realistically during stride
  if (showGroundShadow) {
    const shFactor = Math.max(0.45, Math.min(1, 1 - jumpOffset * 0.004));
    const strideSep = isMoving ? sinW * drawW * 0.12 * s : 0;
    const sw = targetH * 0.26 * shFactor;
    const sh = Math.max(4, targetH * 0.048 * shFactor);

    const drawFootShadow = (fx: number, liftRatio: number) => {
      const rScale = 1 - liftRatio * 0.28;
      const g = ctx.createRadialGradient(fx, y + 1, 1, fx, y + 1, sw * rScale);
      g.addColorStop(0, `rgba(8, 8, 6, ${0.5 * rScale})`);
      g.addColorStop(0.55, `rgba(8, 8, 6, ${0.2 * rScale})`);
      g.addColorStop(1, 'rgba(8, 8, 6, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(fx, y + 1, sw * rScale, sh * rScale, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    if (isMoving) {
      drawFootShadow(x - strideSep * facing, Math.max(0, cosW));
      drawFootShadow(x + strideSep * facing, Math.max(0, -cosW));
    } else {
      drawFootShadow(x, 0);
    }
  }

  // Natural anatomical rhythm
  const breath = Math.sin(time * 2.05 + phaseOffset) * 0.012;
  const idleSwayX = isMoving ? 0 : Math.sin(time * 0.85 + phaseOffset) * (drawW * 0.014);
  const idleWeightTilt = isMoving ? 0 : Math.sin(time * 0.85 + phaseOffset) * 0.018;
  // Heel-strike vertical bounce twice per full gait cycle (abs sin)
  const strideBob = isMoving ? Math.abs(sinW) * s * (targetH * 0.036) : 0;
  const forwardLean = isMoving ? 0.045 * s + sinW * 0.014 * s : idleWeightTilt;
  const sittingDrop = sitting ? targetH * 0.14 : 0;

  ctx.save();
  ctx.translate(x + idleSwayX, y - jumpOffset - strideBob + sittingDrop);
  ctx.scale(facing, 1);

  if (filterOverride) {
    ctx.filter = filterOverride;
  } else if (profileId) {
    const f = getNaturalCharacterFilter(profileId);
    if (f) ctx.filter = f;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const sw = sprite.width;
  const sh = sprite.height;

  // Compute split boundaries in source & destination coordinates
  const seamX = rig.seamX;
  const legSplitY = rig.legSplitY;
  const headEndY = rig.headEndY;

  // 1. LOWER BODY: Articulated Left & Right Stepping Legs (drawn grounded behind coat waist)
  const leftSwing = isMoving ? sinW * 0.24 * s : 0;
  const rightSwing = isMoving ? -sinW * 0.24 * s : 0;
  const leftLift = isMoving ? Math.max(0, cosW) * (targetH * 0.048) * s : 0;
  const rightLift = isMoving ? Math.max(0, -cosW) * (targetH * 0.048) * s : 0;
  const legOverlap = 0.025;

  const hipDestY = -drawH * (1 - legSplitY);
  const legDestH = drawH * (1 - legSplitY);

  // Left Leg (src: 0 .. seamX + overlap)
  {
    const srcW = sw * (seamX + legOverlap);
    const srcY = sh * (legSplitY - 0.02);
    const srcH = sh - srcY;
    const dstW = drawW * (seamX + legOverlap);
    const hipX = -drawW * (0.5 - seamX * 0.55);

    ctx.save();
    ctx.translate(hipX, hipDestY - leftLift);
    ctx.rotate(leftSwing);
    ctx.drawImage(
      sprite.canvas,
      0,
      srcY,
      srcW,
      srcH,
      -drawW * 0.5 - hipX,
      -drawH * 0.02,
      dstW,
      legDestH + drawH * 0.02
    );
    ctx.restore();
  }

  // Right Leg (src: seamX - overlap .. 1.0)
  {
    const sx0 = sw * (seamX - legOverlap);
    const srcW = sw - sx0;
    const srcY = sh * (legSplitY - 0.02);
    const srcH = sh - srcY;
    const dstW = drawW * (1 - (seamX - legOverlap));
    const hipX = drawW * (seamX - 0.5 + 0.07);

    ctx.save();
    ctx.translate(hipX, hipDestY - rightLift);
    ctx.rotate(rightSwing);
    ctx.drawImage(
      sprite.canvas,
      sx0,
      srcY,
      srcW,
      srcH,
      drawW * (seamX - 0.5 - legOverlap) - hipX,
      -drawH * 0.02,
      dstW,
      legDestH + drawH * 0.02
    );
    ctx.restore();
  }

  // 2. UPPER TORSO + ARMS + HEAD (pivots at hips with forward stride lean + chest breath)
  ctx.save();
  ctx.translate(0, hipDestY);
  ctx.rotate(forwardLean);
  ctx.scale(1 + breath * 0.35, 1 + breath);

  // Mid Torso Core (between leftArmMaxX..rightArmMinX from headEndY down to legSplitY)
  {
    const srcY = sh * (headEndY - 0.02);
    const srcBottom = sh * (legSplitY + 0.025);
    const srcH = srcBottom - srcY;
    const dstTop = -drawH * (legSplitY - headEndY + 0.02);
    const dstH = drawH * (legSplitY - headEndY + 0.045);

    const sxL = sw * rig.leftArmMaxX;
    const sxR = sw * rig.rightArmMinX;
    ctx.drawImage(
      sprite.canvas,
      sxL,
      srcY,
      sxR - sxL,
      srcH,
      drawW * (rig.leftArmMaxX - 0.5),
      dstTop,
      drawW * (rig.rightArmMinX - rig.leftArmMaxX),
      dstH
    );

    // Lower skirt/hem edge for robed characters (anchors waist, flutters softly at hem)
    if (bespokeSpec?.hasCoatOrSkirt) {
      const hemFlutter = (isMoving ? sinW * 0.045 * s : Math.sin(time * 1.4 + phaseOffset) * 0.01);
      const waistY = -drawH * (legSplitY - rig.armStopY);
      ctx.save();
      ctx.translate(0, waistY);
      ctx.transform(1, 0, hemFlutter, 1, 0, 0);
      ctx.drawImage(
        sprite.canvas,
        0,
        sh * rig.armStopY,
        sw,
        sh * (legSplitY - rig.armStopY + 0.03),
        -drawW * 0.5,
        0,
        drawW,
        drawH * (legSplitY - rig.armStopY + 0.03)
      );
      ctx.restore();
    }
  }

  // Left & Right Arms (swing in counter-phase to legs!)
  const armBaseSwing = isMoving ? sinW * 0.2 * s : Math.sin(time * 1.3 + phaseOffset) * 0.022;
  const speakGesture = speaking ? Math.sin(time * 4.4 + phaseOffset) * 0.09 : 0;

  // Left Arm (back-swing arm)
  {
    const shoulderX = drawW * (rig.leftArmMaxX - 0.5);
    const shoulderY = -drawH * (legSplitY - rig.armSplitY);
    const armH = sh * (legSplitY - rig.armSplitY + 0.02);
    const armDstH = drawH * (legSplitY - rig.armSplitY + 0.02);
    const armSrcW = sw * (rig.leftArmMaxX + 0.02);
    const armDstW = drawW * (rig.leftArmMaxX + 0.02);

    ctx.save();
    ctx.translate(shoulderX, shoulderY);
    ctx.rotate(-armBaseSwing + speakGesture * 0.5);
    ctx.drawImage(
      sprite.canvas,
      0,
      sh * rig.armSplitY,
      armSrcW,
      armH,
      -drawW * (rig.leftArmMaxX + 0.5 - 0.5),
      0,
      armDstW,
      armDstH
    );
    ctx.restore();
  }

  // Right Arm (forward-reaching arm)
  {
    const sx0 = sw * (rig.rightArmMinX - 0.02);
    const shoulderX = drawW * (rig.rightArmMinX - 0.5);
    const shoulderY = -drawH * (legSplitY - rig.armSplitY);
    const armH = sh * (legSplitY - rig.armSplitY + 0.02);
    const armDstH = drawH * (legSplitY - rig.armSplitY + 0.02);
    const armSrcW = sw - sx0;
    const armDstW = drawW * (1 - (rig.rightArmMinX - 0.02));

    ctx.save();
    ctx.translate(shoulderX, shoulderY);
    ctx.rotate(armBaseSwing - speakGesture);
    ctx.drawImage(
      sprite.canvas,
      sx0,
      sh * rig.armSplitY,
      armSrcW,
      armH,
      -drawW * 0.02,
      0,
      armDstW,
      armDstH
    );
    ctx.restore();
  }

  // 3. HEAD & FLOWING HAIR: Subtle alive glance, stabilization & conversational nod
  {
    const neckX = drawW * (rig.neckPivotX - 0.5);
    const neckY = -drawH * (legSplitY - headEndY);
    const headLook = speaking
      ? Math.sin(time * 2.8 + phaseOffset) * 0.035
      : Math.sin(time * 0.65 + phaseOffset) * 0.028;
    const headCounter = -forwardLean * 0.45 + headLook;

    ctx.save();
    ctx.translate(neckX, neckY);
    ctx.rotate(headCounter);
    ctx.drawImage(
      sprite.canvas,
      0,
      0,
      sw,
      sh * (headEndY + 0.03),
      -neckX - drawW * 0.5,
      -drawH * headEndY,
      drawW,
      drawH * (headEndY + 0.03)
    );
    ctx.restore();
  }

  ctx.restore(); // torso
  ctx.restore(); // root
}

/**
 * Draws the customizable player explorer with tailored colors & lifelike gait.
 */
export function drawCharacter2D(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  opts: Avatar2DRenderOptions
): void {
  preloadCharacterSprites();
  const spec = opts.bespokeSpec || buildPlayerBespokeSpec(appearance, opts.profileId);
  const sprite = getBespokeVariantSprite(spec) || getCharacterSprite(spec.baseKey);
  if (!sprite) return;
  drawArticulatedHuman(ctx, sprite, { ...opts, bespokeSpec: spec });
}

/**
 * Draws an articulated, unique-looking NPC using their bespoke wardrobe, skin, hair,
 * headwear, height variation, and natural idle/strolling/speaking motion.
 */
export function drawNpc2D(
  ctx: CanvasRenderingContext2D,
  def: CharacterDef,
  opts: Omit<Avatar2DRenderOptions, 'bespokeSpec' | 'profileId'> & { phaseOffset: number }
): void {
  preloadCharacterSprites();
  const spec = buildNpcBespokeSpec(def);
  const sprite = getBespokeVariantSprite(spec) || getCharacterSprite(spec.baseKey);
  if (!sprite) return;
  drawArticulatedHuman(ctx, sprite, {
    ...opts,
    profileId: def.id,
    bespokeSpec: spec,
  });
}
