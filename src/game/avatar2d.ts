import type { CharacterAppearance } from './characterTypes';
import {
  getCharacterSprite,
  getNaturalCharacterFilter,
  preloadCharacterSprites,
  resolvePlayerSpriteKey,
  SpriteKey,
} from './characterSprites';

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
  jumpOffset?: number;
  highlightRim?: string;
  profileId?: string;
  spriteKeyOverride?: SpriteKey;
  filterOverride?: string;
}

/**
 * Draws a shockingly lifelike, chroma-keyed photorealistic painterly character
 * seamlessly grounded in the 2D scene with soft contact shadow, natural breathing,
 * subtle walking stride bob/lean, and crisp sunlit edge integration.
 */
export function drawCharacter2D(
  ctx: CanvasRenderingContext2D,
  appearance: CharacterAppearance,
  opts: Avatar2DRenderOptions
): void {
  preloadCharacterSprites();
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
    jumpOffset = 0,
    profileId,
    spriteKeyOverride,
    filterOverride,
  } = opts;

  const spriteKey = spriteKeyOverride || resolvePlayerSpriteKey(appearance, profileId);
  const sprite = getCharacterSprite(spriteKey);

  const heightScale = Math.max(0.88, Math.min(1.12, appearance.height || 1));
  const targetH = 192 * scale * heightScale;

  // Natural grounded contact shadow on stone terrace
  if (showGroundShadow) {
    const shFactor = Math.max(0.45, Math.min(1, 1 - jumpOffset * 0.004));
    const sw = targetH * 0.3 * shFactor;
    const sh = Math.max(6, targetH * 0.052 * shFactor);
    const shGrad = ctx.createRadialGradient(x, y + 1, 2, x, y + 1, sw);
    shGrad.addColorStop(0, 'rgba(8, 8, 6, 0.58)');
    shGrad.addColorStop(0.55, 'rgba(8, 8, 6, 0.25)');
    shGrad.addColorStop(1, 'rgba(8, 8, 6, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, sw, sh, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (!sprite) return;

  // Alive organic motion: breathing chest rise, gentle walking stride bob & forward lean
  const breath = Math.sin(time * 2.15) * 0.011;
  const walkBob = sitting ? 0 : Math.abs(Math.sin(walkPhase)) * speedRatio * (targetH * 0.03);
  const walkTilt = sitting ? 0 : Math.sin(walkPhase * 0.5) * speedRatio * 0.045;
  const turnFlip = Math.cos(viewAngle) < -0.15 ? -1 : 1;
  const finalFacing = facing * turnFlip;
  const squashX = Math.max(0.72, Math.abs(Math.cos(viewAngle * 0.55)) * 0.28 + 0.72);
  const sittingDrop = sitting ? targetH * 0.14 : 0;

  const drawH = targetH * (1 + breath);
  const drawW = drawH * sprite.aspect * squashX;

  ctx.save();
  ctx.translate(x, y - jumpOffset - walkBob + sittingDrop);
  ctx.rotate(walkTilt * facing);
  ctx.scale(finalFacing, 1);

  if (filterOverride) {
    ctx.filter = filterOverride;
  } else if (profileId) {
    const f = getNaturalCharacterFilter(profileId);
    if (f) ctx.filter = f;
  }

  // Slight crisp high-quality smoothing
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH, drawW, drawH);
  ctx.restore();
}

/**
 * Draws the shockingly lifelike photorealistic silver-gray timber wolf companion
 * grounded seamlessly beside the explorer with natural breathing & trotting gait.
 */
export function drawWolfCompanion2D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  time: number,
  walkPhase: number,
  speedRatio: number,
  facing: 1 | -1
): void {
  preloadCharacterSprites();
  const sprite = getCharacterSprite('timber_wolf');
  const targetH = 88 * scale;

  // Soft natural contact shadow beneath paws
  const shW = targetH * 0.78;
  const shH = Math.max(5, targetH * 0.1);
  const shGrad = ctx.createRadialGradient(x, y + 1, 2, x, y + 1, shW);
  shGrad.addColorStop(0, 'rgba(8, 10, 12, 0.54)');
  shGrad.addColorStop(0.55, 'rgba(8, 10, 12, 0.22)');
  shGrad.addColorStop(1, 'rgba(8, 10, 12, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(x, y + 1, shW, shH, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!sprite) return;

  const breath = Math.sin(time * 2.6 + 0.8) * 0.014;
  const trotBob = Math.abs(Math.sin(walkPhase + 0.5)) * speedRatio * (targetH * 0.055);
  const trotTilt = Math.sin(walkPhase + 0.5) * speedRatio * 0.032;
  const drawH = targetH * (1 + breath);
  const drawW = drawH * sprite.aspect;

  ctx.save();
  ctx.translate(x, y - trotBob);
  ctx.rotate(trotTilt * facing);
  ctx.scale(facing, 1);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sprite.canvas, -drawW * 0.5, -drawH, drawW, drawH);
  ctx.restore();
}
