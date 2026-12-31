import React, { useEffect, useRef } from 'react';
import lkbrKeyartUrl from '../assets/images/lkbr_keyart.jpg';

interface CinematicLoaderProps {
  progress: number;
  stage: string;
  fadingOut: boolean;
  onEnterNow?: () => void;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  alpha: number;
  hue: 'gold' | 'cyan' | 'emerald' | 'crimson' | 'white';
}

const PORTAL_GLOWS = [
  // Relative to the centered cover-scaled square artwork (0..1)
  { u: 0.19, v: 0.16, color: '255, 200, 88', radius: 0.16, speed: 1.1, phase: 0.0 }, // Golden solar gate
  { u: 0.82, v: 0.16, color: '84, 218, 255', radius: 0.16, speed: 1.3, phase: 1.5 }, // Sapphire ice gate
  { u: 0.18, v: 0.66, color: '72, 255, 134', radius: 0.16, speed: 1.2, phase: 3.1 }, // Emerald forest gate
  { u: 0.83, v: 0.67, color: '255, 78, 42', radius: 0.16, speed: 1.4, phase: 4.4 },  // Crimson ember gate
  { u: 0.50, v: 0.09, color: '255, 240, 190', radius: 0.22, speed: 0.9, phase: 0.7 }, // Mountain halo peak
];

export const CinematicLoader: React.FC<CinematicLoaderProps> = ({
  progress,
  stage,
  fadingOut,
  onEnterNow,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const hues: Mote['hue'][] = ['gold', 'gold', 'gold', 'white', 'cyan', 'emerald', 'crimson'];
    const motes: Mote[] = Array.from({ length: 82 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 2.6,
      vy: 14 + Math.random() * 34,
      vx: (Math.random() - 0.5) * 14,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.3 + Math.random() * 0.65,
      hue: hues[i % hues.length],
    }));

    const colorForHue = (h: Mote['hue']) => {
      if (h === 'cyan') return '132, 232, 255';
      if (h === 'emerald') return '118, 255, 168';
      if (h === 'crimson') return '255, 124, 86';
      if (h === 'white') return '255, 250, 236';
      return '255, 214, 108';
    };

    let lastTime = performance.now();
    const startTime = lastTime;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      const t = (now - startTime) / 1000;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      // Match the exact fitted artwork box so portal glows and summit beam stay aligned at every aspect ratio
      const imgAspect = 720 / 714;
      const isWide = width >= 640;
      const padX = isWide ? 16 : 6;
      const padTop = isWide ? 12 : 12;
      const padBottom = isWide ? 104 : 112;
      const availW = Math.max(1, width - padX * 2);
      const availH = Math.max(1, height - padTop - padBottom);
      let boxW = availW;
      let boxH = availH;
      if (availW / availH > imgAspect) {
        boxH = availH;
        boxW = availH * imgAspect;
      } else {
        boxW = availW;
        boxH = availW / imgAspect;
      }
      const boxX = padX + (availW - boxW) * 0.5;
      const boxY = padTop + (availH - boxH) * 0.5;

      // Subtle breathing elemental glows over the four portals + mountain peak halo
      for (const pg of PORTAL_GLOWS) {
        const pulse = 0.5 + 0.5 * Math.sin(t * pg.speed + pg.phase);
        const gx = boxX + pg.u * boxW;
        const gy = boxY + pg.v * boxH;
        const gr = pg.radius * Math.min(boxW, boxH) * (0.9 + pulse * 0.2);
        const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        g.addColorStop(0, `rgba(${pg.color}, ${0.22 + pulse * 0.18})`);
        g.addColorStop(0.45, `rgba(${pg.color}, ${0.07 + pulse * 0.06})`);
        g.addColorStop(1, `rgba(${pg.color}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Radiant vertical beacon shimmer from the central mountain citadel summit
      const beamX = boxX + boxW * 0.5;
      const beamTopY = Math.max(0, boxY - 12);
      const beamBotY = boxY + boxH * 0.34;
      const beamPulse = 0.72 + 0.28 * Math.sin(t * 2.1);
      const beamW = Math.max(18, boxW * 0.04) + Math.max(8, boxW * 0.02) * beamPulse;
      const beamGrad = ctx.createLinearGradient(beamX - beamW, 0, beamX + beamW, 0);
      beamGrad.addColorStop(0, 'rgba(255, 232, 168, 0)');
      beamGrad.addColorStop(0.5, `rgba(255, 245, 210, ${0.26 * beamPulse})`);
      beamGrad.addColorStop(1, 'rgba(255, 232, 168, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(beamX - beamW, beamTopY, beamW * 2, Math.max(0, beamBotY - beamTopY));

      // Floating magical stardust & golden embers
      for (const m of motes) {
        m.y -= m.vy * dt;
        m.x += (m.vx + Math.sin(t * 0.9 + m.phase) * 10) * dt;
        if (m.y < -12) {
          m.y = height + 10;
          m.x = Math.random() * width;
        }
        if (m.x < -12) m.x = width + 10;
        if (m.x > width + 12) m.x = -10;

        const twinkle = 0.45 + 0.55 * Math.sin(t * 3.2 + m.phase);
        const rgb = colorForHue(m.hue);
        const rad = m.r * (0.85 + twinkle * 0.45);
        const mg = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, rad * 3.8);
        mg.addColorStop(0, `rgba(255, 252, 238, ${m.alpha * twinkle})`);
        mg.addColorStop(0.32, `rgba(${rgb}, ${m.alpha * twinkle * 0.72})`);
        mg.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(m.x, m.y, rad * 3.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle golden diagonal crest sheen sweeping across the center every 4.2s
      const sweepCycle = (t % 4.2) / 4.2;
      if (sweepCycle < 0.48) {
        const sNorm = sweepCycle / 0.48;
        const sx = width * (-0.15 + sNorm * 1.3);
        const sGrad = ctx.createLinearGradient(sx - 90, height * 0.25, sx + 90, height * 0.65);
        sGrad.addColorStop(0, 'rgba(255, 224, 130, 0)');
        sGrad.addColorStop(0.5, 'rgba(255, 238, 178, 0.14)');
        sGrad.addColorStop(1, 'rgba(255, 224, 130, 0)');
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.moveTo(sx - 120, 0);
        ctx.lineTo(sx + 60, 0);
        ctx.lineTo(sx + 200, height);
        ctx.lineTo(sx + 20, height);
        ctx.closePath();
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const clamped = Math.max(2, Math.min(100, progress));

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden bg-[#05070c] transition-opacity duration-700 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Loading Little Known Big Reality"
    >
      {/* Layer 1: Full-bleed edge-to-edge softly blurred ambient fill (eliminates harsh black bars) */}
      <img
        src={lkbrKeyartUrl}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover scale-125 opacity-65 animate-lkbr-bg-drift"
        style={{ filter: 'blur(14px) saturate(1.26) brightness(0.56)' }}
      />

      {/* Layer 2: Full uncropped animated hero artwork sized to fit above the golden loading bar */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-[6px] sm:px-4 pt-3 pb-[112px] sm:pb-[104px]">
        <img
          src={lkbrKeyartUrl}
          alt="Little Known Big Reality"
          className="max-w-full max-h-full w-auto h-auto object-contain rounded-md animate-lkbr-kenburns"
          style={{
            filter: 'contrast(1.06) saturate(1.12)',
            boxShadow: '0 0 64px rgba(0, 0, 0, 0.78), 0 0 32px rgba(255, 196, 86, 0.16)',
          }}
        />
      </div>

      {/* Layer 3: Subtle bottom/edge atmospheric scrims so the magical golden loading bar pops */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(0,0,0,0) 44%, rgba(4,6,12,0.52) 100%), linear-gradient(180deg, rgba(4,6,12,0.28) 0%, rgba(4,6,12,0) 18%, rgba(4,6,12,0) 68%, rgba(4,6,12,0.86) 100%)',
        }}
      />

      {/* Layer 4: Live 60fps Canvas VFX (portal breathing glow, peak beam, rising embers, golden crest sweep) */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 w-full h-full" />

      {/* Layer 5: Magical Golden Light Loading Bar & Stage Readout */}
      <div className="relative z-10 h-full w-full flex flex-col items-center justify-end pb-9 sm:pb-12 px-6">
        <div className="w-full max-w-lg flex flex-col items-center gap-3">
          {/* Stage text & glowing tabular percentage */}
          <div className="w-full flex items-center justify-between gap-4 font-mono-tech text-[11px] sm:text-xs tracking-[0.16em] uppercase text-shadow-cinema">
            <span className="text-[#fff4d8] font-medium truncate">{stage}</span>
            <span className="text-[#ffd878] font-semibold shrink-0">{Math.round(progress)}%</span>
          </div>

          {/* Magical Golden Progress Rail */}
          <div
            className="relative w-full h-3.5 rounded-full p-[2px]"
            style={{
              background: 'linear-gradient(180deg, rgba(255,214,120,0.42) 0%, rgba(120,82,24,0.45) 100%)',
              boxShadow:
                '0 0 24px rgba(255, 196, 72, 0.35), 0 4px 20px rgba(0, 0, 0, 0.8), inset 0 1px 1px rgba(255, 245, 200, 0.45)',
            }}
          >
            <div className="relative w-full h-full rounded-full bg-[#0a0806]/90 overflow-visible">
              {/* Liquid molten-gold bar fill */}
              <div
                className="relative h-full rounded-full transition-all duration-300 ease-out overflow-hidden"
                style={{
                  width: `${clamped}%`,
                  background:
                    'linear-gradient(90deg, #9a5d0c 0%, #e6a82e 38%, #ffe184 72%, #fff8dc 96%, #ffcf64 100%)',
                  boxShadow:
                    '0 0 18px rgba(255, 205, 86, 0.9), 0 0 38px rgba(255, 168, 36, 0.55)',
                }}
              >
                {/* Animated travelling golden shimmer wave inside the fill */}
                <div className="absolute inset-0 animate-gold-shimmer" />
              </div>

              {/* Blazing Magical Star-Orb riding the exact tip of the loading bar */}
              <div
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-300 ease-out"
                style={{ left: `${clamped}%` }}
              >
                {/* Soft radiant amber aura */}
                <div
                  className="w-14 h-14 rounded-full animate-orb-breathe"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,252,226,0.98) 0%, rgba(255,212,92,0.75) 26%, rgba(255,168,36,0.28) 54%, rgba(255,140,20,0) 76%)',
                  }}
                />
                {/* Crisp star flare cross */}
                <div
                  className="absolute inset-0 flex items-center justify-center"
                  aria-hidden="true"
                >
                  <div className="w-10 h-[2px] rounded-full bg-[#fffbe6] shadow-[0_0_10px_#ffd466]" />
                  <div className="absolute w-[2px] h-7 rounded-full bg-[#fffbe6] shadow-[0_0_10px_#ffd466]" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 pt-1 min-h-[2rem]">
            {progress >= 100 && onEnterNow ? (
              <button
                type="button"
                onClick={onEnterNow}
                className="px-7 py-1.5 rounded-full border border-[#ffe18c]/85 bg-[#1a1308]/85 text-[#fff4d4] font-display text-[11px] font-semibold tracking-[0.22em] uppercase shadow-[0_0_24px_rgba(255,196,70,0.45)] hover:bg-[#e8b84b] hover:text-[#0d0a04] transition-colors cursor-pointer"
              >
                Enter Now
              </button>
            ) : (
              <span className="font-display text-[11px] tracking-[0.26em] uppercase text-[#ffe4a0]/90 text-shadow-soft">
                Opening the Four Gates
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
