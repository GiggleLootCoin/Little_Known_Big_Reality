import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Plus,
  RotateCw,
  Save,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACCESSORY_OPTIONS,
  AccessoryId,
  AgeLook,
  BodyBuild,
  BodyPosture,
  CharacterAppearance,
  CharacterProfile,
  cloneAppearance,
  createProfileId,
  EYE_COLORS,
  EyebrowStyle,
  FaceShape,
  FacialHairStyle,
  FootwearStyle,
  FringeStyle,
  HAIR_COLORS,
  HAIR_STYLES,
  HairParting,
  HairTexture,
  HatStyle,
  MakeupStyle,
  OUTFIT_STYLES,
  ScarStyle,
  SKIN_TONES,
  WARDROBE_SWATCHES,
  CloakStyle,
} from '../game/characterTypes';
import { drawCharacter2D, drawWolfCompanion2D } from '../game/avatar2d';
import { SURFACE_KEYART_PREVIEW } from '../game/realmArt';
import { CharacterPortraitBadge } from './CharacterPortraitBadge';

type CreatorTab = 'profiles' | 'hair' | 'face' | 'body' | 'outfit' | 'extras';
type LightPreset = 'golden' | 'studio' | 'mystic';
type AnimPreset = 'idle' | 'walk' | 'sprint' | 'turn';

interface CharacterCreatorModalProps {
  profiles: CharacterProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onUpdateProfiles: (next: CharacterProfile[], activeId: string) => void;
  onClose: () => void;
  onApplyAndPlay: (profile: CharacterProfile) => void;
}

export function CharacterCreatorModal({
  profiles,
  activeProfileId,
  onSelectProfile,
  onUpdateProfiles,
  onClose,
  onApplyAndPlay,
}: CharacterCreatorModalProps) {
  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];
  const [draft, setDraft] = useState<CharacterAppearance>(() => cloneAppearance(activeProfile.appearance));
  const [draftName, setDraftName] = useState(activeProfile.name);
  const [draftTitle, setDraftTitle] = useState(activeProfile.title);
  const [tab, setTab] = useState<CreatorTab>('hair');
  const [lightPreset, setLightPreset] = useState<LightPreset>('golden');
  const [animPreset, setAnimPreset] = useState<AnimPreset>('idle');
  const [zoom, setZoom] = useState(3.15);
  const [camY, setCamY] = useState(1.05);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastSyncedProfileIdRef = useRef<string>(activeProfile.id);
  const draftRef = useRef<CharacterAppearance>(draft);
  const lightRef = useRef<LightPreset>(lightPreset);
  const orbitRef = useRef({ yaw: 0.18, dragging: false, lastX: 0 });
  const zoomRef = useRef(zoom);
  const camYRef = useRef(camY);
  const animPresetRef = useRef<AnimPreset>(animPreset);
  draftRef.current = draft;
  lightRef.current = lightPreset;
  zoomRef.current = zoom;
  camYRef.current = camY;
  animPresetRef.current = animPreset;

  // Keep draft synced only when user switches to a different profile card
  useEffect(() => {
    if (lastSyncedProfileIdRef.current === activeProfileId) return;
    const p = profiles.find((x) => x.id === activeProfileId);
    if (!p) return;
    lastSyncedProfileIdRef.current = activeProfileId;
    setDraft(cloneAppearance(p.appearance));
    setDraftName(p.name);
    setDraftTitle(p.title);
  }, [activeProfileId, profiles]);

  // Live high-DPI 2D Painterly Character Studio canvas (zero WebGL, zero context loss)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgImg = new Image();
    bgImg.src = SURFACE_KEYART_PREVIEW;

    const resize = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : 420;
      const h = parent ? parent.clientHeight : 520;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let walkPhase = 0;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const w = canvas.clientWidth || 420;
      const h = canvas.clientHeight || 520;
      const lp = lightRef.current;
      const anim = animPresetRef.current;

      if (anim === 'turn' && !orbitRef.current.dragging) {
        orbitRef.current.yaw += dt * 0.9;
      }

      const speedRatio = anim === 'sprint' ? 1.0 : anim === 'walk' ? 0.65 : 0;
      if (speedRatio > 0) {
        walkPhase += dt * (6.2 + speedRatio * 5.0);
      }

      // Rich painted studio backdrop (Sanctuary plate softened gently for contrast)
      if (bgImg.complete && bgImg.naturalWidth > 0) {
        const sc = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight) * 1.06;
        const dw = bgImg.naturalWidth * sc;
        const dh = bgImg.naturalHeight * sc;
        ctx.save();
        ctx.filter =
          lp === 'golden'
            ? 'brightness(0.48) saturate(1.12)'
            : lp === 'mystic'
              ? 'brightness(0.36) hue-rotate(18deg) saturate(1.22)'
              : 'brightness(0.42) saturate(0.7)';
        ctx.drawImage(bgImg, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
        ctx.restore();
      } else {
        ctx.fillStyle = lp === 'mystic' ? '#09131d' : lp === 'golden' ? '#14100d' : '#12161f';
        ctx.fillRect(0, 0, w, h);
      }

      // Soft studio rim glow behind character
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.45, 24, w * 0.5, h * 0.48, Math.max(w, h) * 0.52);
      if (lp === 'golden') {
        glow.addColorStop(0, 'rgba(255, 214, 138, 0.24)');
        glow.addColorStop(1, 'rgba(8, 10, 14, 0.62)');
      } else if (lp === 'mystic') {
        glow.addColorStop(0, 'rgba(116, 232, 255, 0.24)');
        glow.addColorStop(1, 'rgba(6, 12, 20, 0.68)');
      } else {
        glow.addColorStop(0, 'rgba(232, 240, 255, 0.22)');
        glow.addColorStop(1, 'rgba(10, 12, 18, 0.66)');
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Compute zoom & vertical framing so both full-body and close-up face views stay perfectly framed
      const zoomNorm = 3.15 / Math.max(0.95, zoomRef.current);
      const zoomFactor = Math.min(2.2, Math.max(0.75, zoomNorm));
      const baseScale = Math.min(w / 240, h / 260) * 1.04 * zoomFactor;
      const feetY =
        h * 0.84 +
        (camYRef.current - 1.05) * h * 1.35 +
        Math.max(0, zoomFactor - 1) * h * 0.42;

      // Ornate golden stone studio pedestal ring
      ctx.save();
      const pedW = 92 * Math.min(1.5, Math.max(0.8, zoomNorm * 0.85));
      const pedH = 22 * Math.min(1.5, Math.max(0.8, zoomNorm * 0.85));
      const pg = ctx.createLinearGradient(w * 0.5 - pedW, feetY, w * 0.5 + pedW, feetY + pedH);
      pg.addColorStop(0, '#181c22');
      pg.addColorStop(0.5, '#2b3038');
      pg.addColorStop(1, '#14171c');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, feetY + 6, pedW, pedH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lp === 'mystic' ? 'rgba(130, 232, 255, 0.75)' : 'rgba(232, 207, 155, 0.82)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();

      const rimCol =
        lp === 'mystic'
          ? 'rgba(130, 236, 255, 0.55)'
          : lp === 'studio'
            ? 'rgba(255, 255, 255, 0.45)'
            : 'rgba(255, 224, 154, 0.55)';

      drawWolfCompanion2D(
        ctx,
        w * 0.5 - Math.min(92, w * 0.2),
        feetY + 8,
        baseScale * 0.72,
        elapsed,
        walkPhase,
        speedRatio,
        1
      );

      drawCharacter2D(ctx, draftRef.current, {
        x: w * 0.5 + Math.min(18, w * 0.04),
        y: feetY,
        scale: baseScale * 1.08,
        time: elapsed,
        walkPhase,
        speedRatio,
        facing: 1,
        viewAngle: orbitRef.current.yaw,
        windStrength: anim === 'sprint' ? 1.4 : anim === 'walk' ? 1.15 : 0.9,
        highlightRim: rimCol,
        profileId: lastSyncedProfileIdRef.current,
      });

      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const setField = <K extends keyof CharacterAppearance>(key: K, val: CharacterAppearance[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const toggleAccessory = (id: AccessoryId) => {
    setDraft((prev) => ({
      ...prev,
      accessories: prev.accessories.includes(id)
        ? prev.accessories.filter((a) => a !== id)
        : [...prev.accessories, id],
    }));
  };

  const saveCurrentProfile = () => {
    const updated: CharacterProfile = {
      ...activeProfile,
      name: draftName.trim() || activeProfile.name,
      title: draftTitle.trim() || activeProfile.title,
      portraitTone: draft.primaryColor,
      appearance: cloneAppearance(draft),
      updatedAt: Date.now(),
    };
    const next = profiles.map((p) => (p.id === activeProfile.id ? updated : p));
    onUpdateProfiles(next, updated.id);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
    return updated;
  };

  const createNew = () => {
    const newProfile: CharacterProfile = {
      id: createProfileId(),
      name: `Traveler ${profiles.length + 1}`,
      title: 'Custom Explorer',
      portraitTone: draft.primaryColor,
      appearance: cloneAppearance(draft),
      updatedAt: Date.now(),
    };
    onUpdateProfiles([...profiles, newProfile], newProfile.id);
  };

  const duplicateCurrent = () => {
    const copy: CharacterProfile = {
      id: createProfileId(),
      name: `${draftName.trim() || activeProfile.name} Copy`,
      title: draftTitle.trim() || activeProfile.title,
      portraitTone: draft.primaryColor,
      appearance: cloneAppearance(draft),
      updatedAt: Date.now(),
    };
    onUpdateProfiles([...profiles, copy], copy.id);
  };

  const deleteCurrent = () => {
    if (profiles.length <= 1) return;
    const next = profiles.filter((p) => p.id !== activeProfile.id);
    onUpdateProfiles(next, next[0].id);
  };

  const setViewAngle = (view: 'front' | 'side' | 'rear' | 'face') => {
    if (view === 'front') {
      orbitRef.current.yaw = 0;
      setZoom(3.15);
      setCamY(1.02);
    } else if (view === 'side') {
      orbitRef.current.yaw = Math.PI * 0.5;
      setZoom(3.1);
      setCamY(1.02);
    } else if (view === 'rear') {
      orbitRef.current.yaw = Math.PI;
      setZoom(3.15);
      setCamY(1.02);
    } else {
      orbitRef.current.yaw = 0.14;
      setZoom(1.22);
      setCamY(1.58);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#06090f]/95 text-[#f4efe6] flex flex-col lg:flex-row overflow-hidden">
      {/* LEFT: Live 2D Painterly Full-Body Character Preview */}
      <div className="relative flex-1 min-h-[42vh] lg:min-h-0 flex flex-col border-b lg:border-b-0 lg:border-r border-[#d8b468]/25 bg-[#0a0f17]">
        {/* Header bar */}
        <div className="absolute top-3 inset-x-4 z-10 flex items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto">
            <div className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#e8cf9b]">
              2D Character Studio
            </div>
            <div className="font-display text-xl sm:text-2xl text-white font-semibold leading-tight">
              {draftName || 'Custom Character'}
            </div>
          </div>
          <div className="pointer-events-auto flex items-center gap-1.5">
            {(['front', 'side', 'rear', 'face'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setViewAngle(v)}
                className="px-2.5 py-1 rounded border border-[#e8cf9b]/35 bg-[#0c1118]/85 text-[10px] font-mono-tech uppercase tracking-[0.1em] text-[#f3dfb6] hover:bg-[#e8cf9b]/18 cursor-pointer"
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        {/* Dedicated 2D Live Canvas */}
        <div
          onPointerDown={(e) => {
            orbitRef.current.dragging = true;
            orbitRef.current.lastX = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!orbitRef.current.dragging) return;
            const dx = e.clientX - orbitRef.current.lastX;
            orbitRef.current.lastX = e.clientX;
            orbitRef.current.yaw += dx * 0.011;
          }}
          onPointerUp={() => {
            orbitRef.current.dragging = false;
          }}
          onPointerCancel={() => {
            orbitRef.current.dragging = false;
          }}
          className="relative w-full h-full cursor-grab active:cursor-grabbing touch-none overflow-hidden"
        >
          <canvas ref={canvasRef} className="w-full h-full block" />
        </div>

        {/* Preview controls bar */}
        <div className="absolute bottom-3 inset-x-3 sm:inset-x-5 z-10 flex flex-wrap items-center justify-between gap-2 bg-[#090d14]/88 border border-[#d8b468]/30 rounded-lg px-3 py-2">
          <div className="flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5 text-[#e8cf9b]" />
            {(['golden', 'studio', 'mystic'] as LightPreset[]).map((lp) => (
              <button
                key={lp}
                type="button"
                onClick={() => setLightPreset(lp)}
                className={`px-2 py-1 rounded text-[10px] font-mono-tech uppercase cursor-pointer border ${
                  lightPreset === lp
                    ? 'border-[#e8cf9b] bg-[#e8cf9b] text-[#090c12] font-semibold'
                    : 'border-white/15 text-white/75 hover:bg-white/10'
                }`}
              >
                {lp}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <RotateCw className="w-3.5 h-3.5 text-[#e8cf9b]" />
            {(['idle', 'walk', 'sprint', 'turn'] as AnimPreset[]).map((ap) => (
              <button
                key={ap}
                type="button"
                onClick={() => setAnimPreset(ap)}
                className={`px-2 py-1 rounded text-[10px] font-mono-tech uppercase cursor-pointer border ${
                  animPreset === ap
                    ? 'border-[#e8cf9b] bg-[#e8cf9b] text-[#090c12] font-semibold'
                    : 'border-white/15 text-white/75 hover:bg-white/10'
                }`}
              >
                {ap}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 text-[10px] font-mono-tech uppercase text-white/70">
            <span>Zoom</span>
            <input
              type="range"
              min={110}
              max={420}
              value={Math.round(zoom * 100)}
              onChange={(e) => setZoom(Number(e.target.value) / 100)}
              className="studio-range w-24 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* RIGHT: Full Customizer Panel */}
      <div className="w-full lg:w-[460px] xl:w-[500px] h-[58vh] lg:h-full flex flex-col bg-[#0b0f17]">
        {/* Top Close / Tabs */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#e8cf9b]" />
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#e8cf9b]">
              Appearance &amp; Profiles
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close character creator"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex overflow-x-auto border-b border-white/10 bg-[#090c12]">
          {(
            [
              ['profiles', 'Saved'],
              ['hair', 'Hair'],
              ['face', 'Face'],
              ['body', 'Body'],
              ['outfit', 'Outfit'],
              ['extras', 'Extras'],
            ] as Array<[CreatorTab, string]>
          ).map(([t, label]) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex-1 min-w-[58px] whitespace-nowrap py-2.5 px-2 text-[10px] font-mono-tech uppercase tracking-[0.08em] transition-colors cursor-pointer border-b-2 ${
                tab === t
                  ? 'border-[#e8cf9b] text-[#f5dfa9] bg-[#e8cf9b]/8 font-semibold'
                  : 'border-transparent text-white/60 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Scrollable tab body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
          {tab === 'profiles' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[10px] font-mono-tech uppercase text-white/60">Character Name</span>
                  <input
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    maxLength={28}
                    className="mt-1 w-full px-2.5 py-1.5 rounded border border-white/15 bg-white/5 text-white text-xs focus:outline-none focus:border-[#e8cf9b]"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] font-mono-tech uppercase text-white/60">Title / Role</span>
                  <input
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    maxLength={28}
                    className="mt-1 w-full px-2.5 py-1.5 rounded border border-white/15 bg-white/5 text-white text-xs focus:outline-none focus:border-[#e8cf9b]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={createNew}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#e8cf9b]/45 bg-[#e8cf9b]/12 text-[#f3dfb6] text-[10px] font-mono-tech uppercase cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> New
                </button>
                <button
                  type="button"
                  onClick={duplicateCurrent}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-white/15 bg-white/5 text-white/85 text-[10px] font-mono-tech uppercase cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Duplicate
                </button>
                <button
                  type="button"
                  onClick={deleteCurrent}
                  disabled={profiles.length <= 1}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-red-400/35 bg-red-500/10 text-red-200 text-[10px] font-mono-tech uppercase cursor-pointer disabled:opacity-35"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {profiles.map((p) => {
                  const selected = p.id === activeProfile.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectProfile(p.id)}
                      className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#e8cf9b] bg-[#e8cf9b]/14'
                          : 'border-white/12 bg-white/4 hover:bg-white/8'
                      }`}
                    >
                      <CharacterPortraitBadge
                        profile={selected ? { ...p, appearance: draft } : p}
                        className="w-10 h-10 rounded-full border border-[#e8cf9b]/60 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{p.name}</div>
                        <div className="text-[10px] text-white/60 truncate">{p.title}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'hair' && (
            <div className="space-y-4">
              <div>
                <div className="text-[10px] font-mono-tech uppercase text-[#e8cf9b] mb-2">
                  Hairstyle ({HAIR_STYLES.length} Styles · Long to Floor-Length)
                </div>
                <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {HAIR_STYLES.map((hs) => (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          hairStyle: hs.id,
                          hairLength: hs.defaultLength,
                          hairTexture: hs.defaultTexture,
                        }))
                      }
                      className={`px-2.5 py-2 rounded border text-left transition-colors cursor-pointer ${
                        draft.hairStyle === hs.id
                          ? 'border-[#e8cf9b] bg-[#e8cf9b]/18 text-[#fff3d2]'
                          : 'border-white/12 bg-white/4 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      <div className="font-medium text-[11px] leading-tight">{hs.label}</div>
                      <div className="text-[9px] text-white/50 uppercase">{hs.category}</div>
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <div className="flex justify-between text-[11px] mb-1">
                  <span>Hair Length (Short → Waist → Hip → Floor)</span>
                  <span className="font-mono-tech text-[#e8cf9b]">{Math.round(draft.hairLength * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={185}
                  value={Math.round(draft.hairLength * 100)}
                  onChange={(e) => setField('hairLength', Number(e.target.value) / 100)}
                  className="studio-range w-full cursor-pointer"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span>Volume</span>
                    <span className="font-mono-tech text-[#e8cf9b]">{Math.round(draft.hairVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={65}
                    max={145}
                    value={Math.round(draft.hairVolume * 100)}
                    onChange={(e) => setField('hairVolume', Number(e.target.value) / 100)}
                    className="studio-range w-full cursor-pointer"
                  />
                </label>
                <label className="block">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span>Highlights</span>
                    <span className="font-mono-tech text-[#e8cf9b]">{Math.round(draft.hairHighlightAmount * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(draft.hairHighlightAmount * 100)}
                    onChange={(e) => setField('hairHighlightAmount', Number(e.target.value) / 100)}
                    className="studio-range w-full cursor-pointer"
                  />
                </label>
              </div>

              <div>
                <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1.5">Texture</div>
                <div className="flex flex-wrap gap-1.5">
                  {(['straight', 'wavy', 'curly', 'coily', 'braided', 'locs'] as HairTexture[]).map((tx) => (
                    <button
                      key={tx}
                      type="button"
                      onClick={() => setField('hairTexture', tx)}
                      className={`px-2.5 py-1 rounded border capitalize cursor-pointer ${
                        draft.hairTexture === tx ? 'border-[#e8cf9b] bg-[#e8cf9b] text-[#090c12] font-semibold' : 'border-white/15 text-white/75'
                      }`}
                    >
                      {tx}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1.5">Fringe / Bangs</div>
                  <div className="flex flex-wrap gap-1">
                    {(['none', 'curtain', 'side', 'wispy', 'straight'] as FringeStyle[]).map((fr) => (
                      <button
                        key={fr}
                        type="button"
                        onClick={() => setField('fringeStyle', fr)}
                        className={`px-2 py-1 rounded border text-[10px] capitalize cursor-pointer ${
                          draft.fringeStyle === fr ? 'border-[#e8cf9b] bg-[#e8cf9b]/25 text-[#f5dfa9]' : 'border-white/12 text-white/70'
                        }`}
                      >
                        {fr}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1.5">Parting</div>
                  <div className="flex flex-wrap gap-1">
                    {(['center', 'left', 'right', 'swept'] as HairParting[]).map((pt) => (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => setField('hairParting', pt)}
                        className={`px-2 py-1 rounded border text-[10px] capitalize cursor-pointer ${
                          draft.hairParting === pt ? 'border-[#e8cf9b] bg-[#e8cf9b]/25 text-[#f5dfa9]' : 'border-white/12 text-white/70'
                        }`}
                      >
                        {pt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1.5">Main Hair Color</div>
                <div className="flex flex-wrap gap-1.5">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      onClick={() => setField('hairColor', c.hex)}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        draft.hairColor === c.hex ? 'border-[#f5dfa9] scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1.5">Root &amp; Highlight Colors</div>
                <div className="flex flex-wrap gap-1.5">
                  {HAIR_COLORS.slice(0, 8).map((c) => (
                    <button
                      key={`root-${c.hex}`}
                      type="button"
                      title={`Root: ${c.label}`}
                      onClick={() => setField('hairRootColor', c.hex)}
                      className={`w-6 h-6 rounded border cursor-pointer ${
                        draft.hairRootColor === c.hex ? 'border-[#f5dfa9]' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                  <span className="w-px h-6 bg-white/15 mx-0.5" />
                  {HAIR_COLORS.slice(2, 12).map((c) => (
                    <button
                      key={`hi-${c.hex}`}
                      type="button"
                      title={`Highlight: ${c.label}`}
                      onClick={() => setField('hairHighlightColor', c.hex)}
                      className={`w-6 h-6 rounded-full border cursor-pointer ${
                        draft.hairHighlightColor === c.hex ? 'border-[#f5dfa9]' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'face' && (
            <div className="space-y-4">
              <div>
                <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1.5">Skin Tone</div>
                <div className="flex flex-wrap gap-2">
                  {SKIN_TONES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setField('skinTone', hex)}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        draft.skinTone === hex ? 'border-[#f5dfa9] scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1.5">Eye Color</div>
                <div className="flex flex-wrap gap-2">
                  {EYE_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      onClick={() => setField('eyeColor', c.hex)}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        draft.eyeColor === c.hex ? 'border-[#f5dfa9] scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1">Face Shape</div>
                  <div className="flex flex-wrap gap-1">
                    {(['oval', 'heart', 'angular', 'soft', 'diamond'] as FaceShape[]).map((fs) => (
                      <button
                        key={fs}
                        type="button"
                        onClick={() => setField('faceShape', fs)}
                        className={`px-2 py-1 rounded border text-[10px] capitalize cursor-pointer ${
                          draft.faceShape === fs ? 'border-[#e8cf9b] bg-[#e8cf9b] text-[#090c12] font-semibold' : 'border-white/15 text-white/75'
                        }`}
                      >
                        {fs}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1">Eyebrows</div>
                  <div className="flex flex-wrap gap-1">
                    {(['natural', 'arched', 'bold', 'thin'] as EyebrowStyle[]).map((eb) => (
                      <button
                        key={eb}
                        type="button"
                        onClick={() => setField('eyebrowStyle', eb)}
                        className={`px-2 py-1 rounded border text-[10px] capitalize cursor-pointer ${
                          draft.eyebrowStyle === eb ? 'border-[#e8cf9b] bg-[#e8cf9b] text-[#090c12] font-semibold' : 'border-white/15 text-white/75'
                        }`}
                      >
                        {eb}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ['eyeSize', 'Eye Size', 80, 125],
                    ['noseSize', 'Nose', 75, 130],
                    ['lipFullness', 'Lips', 70, 135],
                    ['jawWidth', 'Jawline', 80, 122],
                    ['cheekboneHeight', 'Cheekbones', 80, 125],
                    ['freckles', 'Freckles', 0, 100],
                  ] as const
                ).map(([key, label, min, max]) => (
                  <label key={key} className="block">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span>{label}</span>
                      <span className="font-mono-tech text-[#e8cf9b]">
                        {Math.round((draft[key] as number) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={Math.round((draft[key] as number) * 100)}
                      onChange={(e) => setField(key, Number(e.target.value) / 100)}
                      className="studio-range w-full cursor-pointer"
                    />
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1">Facial Hair</div>
                  <div className="flex flex-wrap gap-1">
                    {(['none', 'stubble', 'goatee', 'full', 'mustache'] as FacialHairStyle[]).map((fh) => (
                      <button
                        key={fh}
                        type="button"
                        onClick={() => setField('facialHair', fh)}
                        className={`px-2 py-1 rounded border text-[10px] capitalize cursor-pointer ${
                          draft.facialHair === fh ? 'border-[#e8cf9b] bg-[#e8cf9b]/25 text-[#f5dfa9]' : 'border-white/12 text-white/70'
                        }`}
                      >
                        {fh}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1">Makeup</div>
                  <div className="flex flex-wrap gap-1">
                    {(['none', 'natural', 'gold', 'crimson', 'smoky'] as MakeupStyle[]).map((mk) => (
                      <button
                        key={mk}
                        type="button"
                        onClick={() => setField('makeupStyle', mk)}
                        className={`px-2 py-1 rounded border text-[10px] capitalize cursor-pointer ${
                          draft.makeupStyle === mk ? 'border-[#e8cf9b] bg-[#e8cf9b]/25 text-[#f5dfa9]' : 'border-white/12 text-white/70'
                        }`}
                      >
                        {mk}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1">Scars</div>
                  <div className="flex flex-wrap gap-1">
                    {(['none', 'cheek', 'brow', 'bridge'] as ScarStyle[]).map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => setField('scars', sc)}
                        className={`px-2 py-1 rounded border text-[10px] capitalize cursor-pointer ${
                          draft.scars === sc ? 'border-[#e8cf9b] bg-[#e8cf9b]/25 text-[#f5dfa9]' : 'border-white/12 text-white/70'
                        }`}
                      >
                        {sc}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1">Age Appearance</div>
                  <div className="flex flex-wrap gap-1">
                    {(['young', 'adult', 'mature'] as AgeLook[]).map((ag) => (
                      <button
                        key={ag}
                        type="button"
                        onClick={() => setField('ageLook', ag)}
                        className={`px-2 py-1 rounded border text-[10px] capitalize cursor-pointer ${
                          draft.ageLook === ag ? 'border-[#e8cf9b] bg-[#e8cf9b]/25 text-[#f5dfa9]' : 'border-white/12 text-white/70'
                        }`}
                      >
                        {ag}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'body' && (
            <div className="space-y-4">
              <label className="block">
                <div className="flex justify-between text-[11px] mb-1">
                  <span>Height</span>
                  <span className="font-mono-tech text-[#e8cf9b]">{Math.round(draft.height * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={86}
                  max={115}
                  value={Math.round(draft.height * 100)}
                  onChange={(e) => setField('height', Number(e.target.value) / 100)}
                  className="studio-range w-full cursor-pointer"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-[11px] mb-1">
                  <span>Shoulder Width</span>
                  <span className="font-mono-tech text-[#e8cf9b]">{Math.round(draft.shoulderWidth * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={86}
                  max={118}
                  value={Math.round(draft.shoulderWidth * 100)}
                  onChange={(e) => setField('shoulderWidth', Number(e.target.value) / 100)}
                  className="studio-range w-full cursor-pointer"
                />
              </label>

              <div>
                <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1.5">Build</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['slender', 'athletic', 'broad', 'curvy'] as BodyBuild[]).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setField('build', b)}
                      className={`py-2 rounded border capitalize cursor-pointer ${
                        draft.build === b ? 'border-[#e8cf9b] bg-[#e8cf9b] text-[#090c12] font-semibold' : 'border-white/15 text-white/75'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1.5">Posture</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['relaxed', 'heroic', 'regal'] as BodyPosture[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setField('posture', p)}
                      className={`py-2 rounded border capitalize cursor-pointer ${
                        draft.posture === p ? 'border-[#e8cf9b] bg-[#e8cf9b] text-[#090c12] font-semibold' : 'border-white/15 text-white/75'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'outfit' && (
            <div className="space-y-4">
              <div>
                <div className="text-[10px] font-mono-tech uppercase text-[#e8cf9b] mb-2">Outfit Style</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {OUTFIT_STYLES.map((os) => (
                    <button
                      key={os.id}
                      type="button"
                      onClick={() => setField('outfitStyle', os.id)}
                      className={`px-3 py-2 rounded border text-left cursor-pointer ${
                        draft.outfitStyle === os.id
                          ? 'border-[#e8cf9b] bg-[#e8cf9b]/18 text-[#fff3d2] font-medium'
                          : 'border-white/12 bg-white/4 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      {os.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1.5">Primary Garment Color</div>
                <div className="flex flex-wrap gap-2">
                  {WARDROBE_SWATCHES.map((hex) => (
                    <button
                      key={`p-${hex}`}
                      type="button"
                      onClick={() => setField('primaryColor', hex)}
                      className={`w-7 h-7 rounded border-2 cursor-pointer ${
                        draft.primaryColor === hex ? 'border-[#f5dfa9] scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1.5">Secondary / Trim Colors</div>
                <div className="flex flex-wrap gap-1.5">
                  {WARDROBE_SWATCHES.slice(0, 7).map((hex) => (
                    <button
                      key={`s-${hex}`}
                      type="button"
                      onClick={() => setField('secondaryColor', hex)}
                      className={`w-6 h-6 rounded border cursor-pointer ${
                        draft.secondaryColor === hex ? 'border-[#f5dfa9]' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <span className="w-px h-6 bg-white/15 mx-0.5" />
                  {['#e8cf9b', '#89e3ee', '#d97a6c', '#eceff4'].map((hex) => (
                    <button
                      key={`a-${hex}`}
                      type="button"
                      onClick={() => setField('accentColor', hex)}
                      className={`w-6 h-6 rounded-full border cursor-pointer ${
                        draft.accentColor === hex ? 'border-[#f5dfa9] scale-110' : 'border-white/25'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1">Cloak</div>
                  <div className="flex flex-col gap-1">
                    {(['none', 'traveler', 'crimson', 'royal', 'hooded'] as CloakStyle[]).map((ck) => (
                      <button
                        key={ck}
                        type="button"
                        onClick={() => setField('cloakStyle', ck)}
                        className={`px-2 py-1 rounded border text-[10px] capitalize cursor-pointer ${
                          draft.cloakStyle === ck ? 'border-[#e8cf9b] bg-[#e8cf9b]/25 text-[#f5dfa9]' : 'border-white/12 text-white/70'
                        }`}
                      >
                        {ck}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1">Headwear</div>
                  <div className="flex flex-col gap-1">
                    {(['none', 'tricorn', 'explorer', 'tophat', 'hood', 'circlet'] as HatStyle[]).map((ht) => (
                      <button
                        key={ht}
                        type="button"
                        onClick={() => setField('hatStyle', ht)}
                        className={`px-2 py-1 rounded border text-[10px] capitalize cursor-pointer ${
                          draft.hatStyle === ht ? 'border-[#e8cf9b] bg-[#e8cf9b]/25 text-[#f5dfa9]' : 'border-white/12 text-white/70'
                        }`}
                      >
                        {ht}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono-tech uppercase text-white/60 mb-1">Footwear</div>
                  <div className="flex flex-col gap-1">
                    {(['tallBoots', 'boots', 'sandals', 'shoes'] as FootwearStyle[]).map((fw) => (
                      <button
                        key={fw}
                        type="button"
                        onClick={() => setField('footwearStyle', fw)}
                        className={`px-2 py-1 rounded border text-[10px] capitalize cursor-pointer ${
                          draft.footwearStyle === fw ? 'border-[#e8cf9b] bg-[#e8cf9b]/25 text-[#f5dfa9]' : 'border-white/12 text-white/70'
                        }`}
                      >
                        {fw === 'tallBoots' ? 'Tall Boots' : fw}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'extras' && (
            <div className="space-y-3">
              <div className="text-[10px] font-mono-tech uppercase text-[#e8cf9b]">
                Mix &amp; Match Accessories
              </div>
              <div className="grid grid-cols-2 gap-2">
                {ACCESSORY_OPTIONS.map((acc) => {
                  const on = draft.accessories.includes(acc.id);
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => toggleAccessory(acc.id)}
                      className={`flex items-center justify-between px-3 py-2.5 rounded border text-left cursor-pointer ${
                        on
                          ? 'border-[#e8cf9b] bg-[#e8cf9b]/18 text-[#fff3d2]'
                          : 'border-white/12 bg-white/4 text-white/70 hover:bg-white/8'
                      }`}
                    >
                      <span>{acc.label}</span>
                      {on && <Check className="w-3.5 h-3.5 text-[#e8cf9b]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Sticky Action Footer */}
        <div className="p-4 border-t border-white/10 bg-[#090c12] flex items-center gap-2">
          <button
            type="button"
            onClick={saveCurrentProfile}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-md border border-[#e8cf9b]/45 bg-white/6 text-[#f3dfb6] font-mono-tech text-[11px] uppercase tracking-[0.14em] hover:bg-white/12 cursor-pointer"
          >
            {savedFeedback ? <Check className="w-4 h-4 text-[#e8cf9b]" /> : <Save className="w-4 h-4" />}
            <span>{savedFeedback ? 'Saved' : 'Save'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const saved = saveCurrentProfile();
              onApplyAndPlay(saved);
            }}
            className="flex-1 px-4 py-3 rounded-md border border-[#f5dfa9] bg-[#e8cf9b] text-[#090c12] font-body text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#fff0c8] cursor-pointer"
          >
            Apply &amp; Enter World
          </button>
        </div>
      </div>
    </div>
  );
}
