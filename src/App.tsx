import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  Gamepad2,
  Gem,
  Globe,
  GraduationCap,
  HelpCircle,
  Library,
  Loader2,
  Mic,
  MicOff,
  Radio,
  RotateCcw,
  Save,
  Send,
  Sliders,
  Sparkles,
  Square,
  User,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import {
  ARTIFACTS,
  CharacterDef,
  CHARACTERS,
  DISCOVERY_NODES,
  getCharacterVoice,
  REALM_META,
  REALM_ORDER,
  RealmLayer,
  TECH_STATIONS,
  TimeTravelGuestDef,
  VoiceName,
} from './game/data';
import { EngineSnapshot, SanctuaryEngine } from './game/engine';
import {
  clearGameSave,
  GameSaveData,
  GameSettings,
  GraphicsQuality,
  loadGameSave,
  loadSettings,
  saveSettings,
  writeGameSave,
} from './game/saveSystem';
import {
  CharacterProfile,
  HAIR_COLORS,
  HAIR_STYLES,
  loadActiveProfileId,
  loadCharacterProfiles,
  OUTFIT_STYLES,
  saveActiveProfileId,
  saveCharacterProfiles,
} from './game/characterTypes';
import { CinematicLoader } from './components/CinematicLoader';
import { WorldArchive } from './components/WorldArchive';
import { TapIn } from './components/TapIn';
import { CharacterCreatorModal } from './components/CharacterCreatorModal';
import { CharacterPortraitBadge } from './components/CharacterPortraitBadge';
import { ArtworkFrame } from './components/ArtworkFrame';
import {
  getArtifactImageUrl,
  getCharacterPortraitUrl,
  getDiscoveryNodeImageUrl,
  getLecternImageUrl,
  getRealmShowcaseUrl,
  getTechStationImageUrl,
  getTimeGuestPortraitUrl,
  SHOWCASE_BANNERS,
} from './game/referenceArt';
import lkbrKeyartUrl from './assets/images/lkbr_keyart.jpg';

const TAP_IN_WORKER_API = 'https://tap-in-ai.gigglelootcoin.workers.dev';

function getConverseApiBases(): string[] {
  if (typeof window === 'undefined') return [''];
  const host = window.location.hostname || '';
  if (host.endsWith('github.io')) return [TAP_IN_WORKER_API];
  return ['', TAP_IN_WORKER_API];
}

const FREQUENCY_PRESETS = [
  { hz: 396, label: '396 Hz · Grounding' },
  { hz: 417, label: '417 Hz · Renewal' },
  { hz: 432, label: '432 Hz · Earth Calm' },
  { hz: 528, label: '528 Hz · Golden Resonance' },
  { hz: 639, label: '639 Hz · Heart Harmony' },
  { hz: 741, label: '741 Hz · Lucid Focus' },
  { hz: 852, label: '852 Hz · Crestline' },
];

const ERA_PRESETS = [
  { year: '3000 BC', label: '3000 BC · Sumer & Khem' },
  { year: '1492', label: '1492 · Open Voyages' },
  { year: '1899', label: '1899 · Tesla’s Lab' },
  { year: '1947', label: '1947 · Polar Flight' },
  { year: '2480', label: '2480 · Aether Age' },
];

const TOTAL_RECORDS = DISCOVERY_NODES.length;
const TOTAL_ARTIFACTS = ARTIFACTS.length;
const TOTAL_VOICES = CHARACTERS.length;
const TOTAL_TECH = TECH_STATIONS.length;

type JournalTab = 'voices' | 'tech' | 'scrolls' | 'artifacts' | 'records' | 'archives' | 'tap-in';

export interface ChatCitation {
  url: string;
  title?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  citations?: ChatCitation[];
}

interface ArchivedScroll {
  id: string;
  realmName: string;
  libraryName: string;
  title: string;
  category: string;
  frequencyHz: number;
  content: string;
  reflection: string;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SanctuaryEngine | null>(null);
  const joystickBaseRef = useRef<HTMLDivElement | null>(null);
  const joystickKnobRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const greetRequestIdRef = useRef(0);
  const visitCountRef = useRef<Record<string, number>>({});
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsReqIdRef = useRef(0);
  const lastSpokenRef = useRef<{ text: string; voice: VoiceName; style: string } | null>(null);
  const pendingMentorQuestionRef = useRef<{ charId: string; question: string } | null>(null);

  const [webglFailed, setWebglFailed] = useState(false);
  const [loadProgress, setLoadProgress] = useState(6);
  const [loadStage, setLoadStage] = useState('Awakening the Four Gates…');
  const [loadingFading, setLoadingFading] = useState(false);
  const [loadingDismissed, setLoadingDismissed] = useState(false);
  const [minIntroElapsed, setMinIntroElapsed] = useState(false);
  const [techFeedback, setTechFeedback] = useState<{ stationId: string; text: string; isMastery: boolean } | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [journalTab, setJournalTab] = useState<JournalTab>('voices');
  const [realmsOpen, setRealmsOpen] = useState(false);
  const [timeModalOpen, setTimeModalOpen] = useState(false);
  const [audioMenuOpen, setAudioMenuOpen] = useState(false);
  const [mockupOpen, setMockupOpen] = useState(false);
  const [prologueOpen, setPrologueOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [finaleDismissed, setFinaleDismissed] = useState(false);
  const [hudVisible, setHudVisible] = useState(true);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [savedGame, setSavedGame] = useState<GameSaveData | null>(() => loadGameSave());
  const [touchSprint, setTouchSprint] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<CharacterProfile[]>(() => loadCharacterProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    const initial = loadCharacterProfiles();
    return loadActiveProfileId(initial);
  });
  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];

  // Voice synthesis controls
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const voiceEnabledRef = useRef(voiceEnabled);
  voiceEnabledRef.current = voiceEnabled;

  // Time Machine form state
  const [timeYearInput, setTimeYearInput] = useState('1901');
  const [timePersonInput, setTimePersonInput] = useState('');
  const [timeLoading, setTimeLoading] = useState(false);
  const [timeError, setTimeError] = useState<string | null>(null);

  // Live AI Character Dialogue state
  const [chatByChar, setChatByChar] = useState<Record<string, ChatMessage[]>>({});
  const [chatInput, setChatInput] = useState('');
  const [greetLoading, setGreetLoading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Hands-Free Live Voice Chat state
  const [handsFree, setHandsFree] = useState(false);
  const [speechActive, setSpeechActive] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const speechRecognitionRef = useRef<any>(null);
  const speechSilenceTimerRef = useRef<any>(null);
  const handsFreeRef = useRef(handsFree);
  handsFreeRef.current = handsFree;
  const speakingRef = useRef(speaking);
  speakingRef.current = speaking;
  const isStreamingRef = useRef(false);
  const accumulatedSpeechRef = useRef('');

  // Massive Library AI Scroll Reader state
  const [activeScroll, setActiveScroll] = useState<ArchivedScroll | null>(null);
  const [scrollLoading, setScrollLoading] = useState(false);
  const [scrollError, setScrollError] = useState<string | null>(null);
  const [savedScrolls, setSavedScrolls] = useState<ArchivedScroll[]>([]);

  const [snap, setSnap] = useState<EngineSnapshot>({
    mode: 'title',
    realm: 'surface',
    discoveredIds: [],
    metIds: [],
    artifactIds: [],
    discoveredTechIds: [],
    masteredTechIds: [],
    techFrequencies: {},
    techPowerLevels: {},
    nearbyNode: null,
    nearbyCharacter: null,
    nearbyLectern: null,
    nearbyArtifact: null,
    nearbyTech: null,
    activeNode: null,
    activeCharacter: null,
    activeLectern: null,
    activeArtifact: null,
    activeTech: null,
    nearTimeMachine: false,
    nearTimeGuest: false,
    activeTimeGuest: null,
    summonedGuest: null,
    muted: false,
    musicFrequency: 432,
    musicVolume: 0.72,
    sfxVolume: 0.78,
    transitioning: false,
    nearArchway: false,
    nearCampfire: false,
    sittingAtFire: false,
    pointerLocked: false,
    gamepadConnected: false,
    veilFlash: 0,
    finaleActive: false,
    cameraMode: 'cinematic',
  });

  const snapRef = useRef(snap);
  snapRef.current = snap;

  const stopSpeaking = useCallback(() => {
    ttsReqIdRef.current++;
    if (ttsAudioRef.current) {
      try {
        ttsAudioRef.current.pause();
        ttsAudioRef.current.src = '';
      } catch {
        // Ignore cleanup errors
      }
      ttsAudioRef.current = null;
    }
    setSpeaking(false);
    engineRef.current?.setVoiceDucking(false);
  }, []);

  const speakResponse = useCallback(
    async (text: string, voice: VoiceName, style: string, force = false) => {
      const clean = text.trim();
      if (!clean) return;
      lastSpokenRef.current = { text: clean, voice, style };
      if (!force && (!voiceEnabledRef.current || snapRef.current.muted)) return;

      stopSpeaking();
      const reqId = ttsReqIdRef.current;

      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: clean, voice, style }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (ttsReqIdRef.current !== reqId || !data?.audioBase64) return;
        if (!force && (!voiceEnabledRef.current || snapRef.current.muted)) return;

        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
        ttsAudioRef.current = audio;
        setSpeaking(true);
        engineRef.current?.setVoiceDucking(true);

        const cleanup = () => {
          if (ttsAudioRef.current === audio) {
            ttsAudioRef.current = null;
          }
          if (ttsReqIdRef.current === reqId) {
            setSpeaking(false);
            engineRef.current?.setVoiceDucking(false);
          }
        };
        audio.onended = cleanup;
        audio.onerror = cleanup;
        await audio.play().catch(cleanup);
      } catch {
        if (ttsReqIdRef.current === reqId) {
          setSpeaking(false);
          engineRef.current?.setVoiceDucking(false);
        }
      }
    },
    [stopSpeaking]
  );

  useEffect(() => {
    const touchCapable =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
    setIsTouchDevice(touchCapable);
  }, []);

  // Ensure the animated full-screen key-artwork intro plays smoothly like a cinematic trailer
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMinIntroElapsed(true);
    }, 2800);
    return () => window.clearTimeout(timer);
  }, []);

  // Trigger fade-out once both WebGL loading and minimum intro beat complete
  useEffect(() => {
    if (loadingDismissed || loadingFading || loadProgress < 100 || !minIntroElapsed) return;
    setLoadingFading(true);
  }, [loadProgress, minIntroElapsed, loadingFading, loadingDismissed]);

  // Complete fade-out and dismiss the loader cleanly (separate effect so state change never cancels timer)
  useEffect(() => {
    if (!loadingFading || loadingDismissed) return;
    const timer = window.setTimeout(() => {
      setLoadingDismissed(true);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [loadingFading, loadingDismissed]);

  const dismissLoadingNow = useCallback(() => {
    setLoadingFading(true);
  }, []);

  useEffect(() => {
    if (!mountRef.current) return;
    let engine: SanctuaryEngine;
    try {
      engine = new SanctuaryEngine(mountRef.current, {
        onStateChange: (next) => {
          setSnap(next);
        },
        onWebGLFallback: () => {
          setWebglFailed(true);
          setLoadingDismissed(true);
        },
        onLoadProgress: (progress, stage) => {
          setLoadProgress(Math.max(0, Math.min(100, Math.round(progress))));
          if (stage) setLoadStage(stage);
        },
        onMentorTeach: (character, question) => {
          setJournalOpen(false);
          setRealmsOpen(false);
          setTimeModalOpen(false);
          setAudioMenuOpen(false);
          setTechFeedback(null);
          pendingMentorQuestionRef.current = { charId: character.id, question };
        },
        onTimeMachineOpen: () => {
          setJournalOpen(false);
          setRealmsOpen(false);
          setAudioMenuOpen(false);
          setMockupOpen(false);
          setTimeModalOpen(true);
        },
      });
    } catch {
      setWebglFailed(true);
      setLoadingDismissed(true);
      return;
    }
    engineRef.current = engine;
    const initialSettings = loadSettings();
    engine.setGraphicsQuality(initialSettings.graphicsQuality);
    engine.setControlSettings({
      lookSensitivity: initialSettings.lookSensitivity,
      invertY: initialSettings.invertY,
    });
    const initProfiles = loadCharacterProfiles();
    const initProfileId = loadActiveProfileId(initProfiles);
    const initProfile = initProfiles.find((p) => p.id === initProfileId) || initProfiles[0];
    if (initProfile) {
      engine.setPlayerAppearance(initProfile.appearance, initProfile.id);
    }
    return () => {
      stopSpeaking();
      engine.dispose();
      engineRef.current = null;
    };
  }, [stopSpeaking]);

  // Keep live 3D player avatar synchronized whenever profile or appearance changes
  useEffect(() => {
    if (!activeProfile) return;
    engineRef.current?.setPlayerAppearance(activeProfile.appearance, activeProfile.id);
  }, [activeProfile]);

  const handleUpdateProfiles = useCallback((next: CharacterProfile[], nextActiveId: string) => {
    setProfiles(next);
    setActiveProfileId(nextActiveId);
    saveCharacterProfiles(next);
    saveActiveProfileId(nextActiveId);
    const chosen = next.find((p) => p.id === nextActiveId);
    if (chosen) {
      engineRef.current?.setPlayerAppearance(chosen.appearance, chosen.id);
    }
  }, []);

  const handleSelectProfile = useCallback((id: string) => {
    setActiveProfileId(id);
    saveActiveProfileId(id);
    setProfiles((curr) => {
      const chosen = curr.find((p) => p.id === id);
      if (chosen) engineRef.current?.setPlayerAppearance(chosen.appearance, chosen.id);
      return curr;
    });
  }, []);

  const handleContinueSave = useCallback(
    (data: GameSaveData) => {
      if (data.activeProfileId) {
        const match = profiles.find((p) => p.id === data.activeProfileId);
        if (match) {
          setActiveProfileId(match.id);
          saveActiveProfileId(match.id);
          engineRef.current?.setPlayerAppearance(match.appearance, match.id);
        }
      }
      engineRef.current?.continueFromSave(data);
    },
    [profiles]
  );

  const cycleQuickAppearance = useCallback(
    (kind: 'hairStyle' | 'hairColor' | 'outfitStyle', dir: 1 | -1) => {
      const curr = profiles.find((p) => p.id === activeProfileId) || profiles[0];
      if (!curr) return;
      const app = { ...curr.appearance };
      if (kind === 'hairStyle') {
        const idx = Math.max(0, HAIR_STYLES.findIndex((h) => h.id === app.hairStyle));
        const nextStyle = HAIR_STYLES[(idx + dir + HAIR_STYLES.length) % HAIR_STYLES.length];
        app.hairStyle = nextStyle.id;
        app.hairLength = nextStyle.defaultLength;
        app.hairTexture = nextStyle.defaultTexture;
      } else if (kind === 'hairColor') {
        const idx = Math.max(0, HAIR_COLORS.findIndex((c) => c.hex.toLowerCase() === app.hairColor.toLowerCase()));
        app.hairColor = HAIR_COLORS[(idx + dir + HAIR_COLORS.length) % HAIR_COLORS.length].hex;
      } else {
        const idx = Math.max(0, OUTFIT_STYLES.findIndex((o) => o.id === app.outfitStyle));
        app.outfitStyle = OUTFIT_STYLES[(idx + dir + OUTFIT_STYLES.length) % OUTFIT_STYLES.length].id;
      }
      const updated: CharacterProfile = { ...curr, appearance: app, updatedAt: Date.now() };
      const nextList = profiles.map((p) => (p.id === curr.id ? updated : p));
      handleUpdateProfiles(nextList, updated.id);
    },
    [profiles, activeProfileId, handleUpdateProfiles]
  );

  // Persist settings and push live updates to the engine
  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      if (patch.graphicsQuality) {
        engineRef.current?.setGraphicsQuality(next.graphicsQuality);
      }
      if (patch.lookSensitivity !== undefined || patch.invertY !== undefined) {
        engineRef.current?.setControlSettings({
          lookSensitivity: next.lookSensitivity,
          invertY: next.invertY,
        });
      }
      return next;
    });
  }, []);

  const performSave = useCallback((manual = false) => {
    const engine = engineRef.current;
    if (!engine) return;
    const data = engine.getSaveSnapshot();
    const ok = writeGameSave(data);
    if (ok) {
      setSavedGame(data);
      if (manual) {
        setSaveNotice('Progress saved locally');
        window.setTimeout(() => setSaveNotice(null), 2400);
      }
    } else if (manual) {
      setSaveNotice('Storage unavailable');
      window.setTimeout(() => setSaveNotice(null), 2400);
    }
  }, []);

  // Periodic local auto-save while exploring + save on pagehide/beforeunload
  useEffect(() => {
    if (snap.mode !== 'playing') return;
    const interval = window.setInterval(() => performSave(false), 6000);
    const onHide = () => performSave(false);
    window.addEventListener('pagehide', onHide);
    window.addEventListener('beforeunload', onHide);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('beforeunload', onHide);
    };
  }, [snap.mode, performSave]);

  // Auto-save when changing realms
  useEffect(() => {
    if (snap.mode === 'playing') {
      performSave(false);
    }
  }, [snap.realm, snap.mode, performSave]);

  // Keep engine pointer lock synced cleanly when React modal overlays open/close
  useEffect(() => {
    engineRef.current?.setUiOverlayOpen(
      journalOpen ||
        realmsOpen ||
        timeModalOpen ||
        audioMenuOpen ||
        mockupOpen ||
        prologueOpen ||
        howToPlayOpen ||
        creatorOpen
    );
  }, [journalOpen, realmsOpen, timeModalOpen, audioMenuOpen, mockupOpen, prologueOpen, howToPlayOpen, creatorOpen]);

  // Stop voice cleanly if muted, voice disabled, or dialogue closed
  useEffect(() => {
    if (snap.muted || !voiceEnabled) {
      stopSpeaking();
    }
  }, [snap.muted, voiceEnabled, stopSpeaking]);

  useEffect(() => {
    if (!snap.activeCharacter && !snap.activeTimeGuest) {
      stopSpeaking();
      lastSpokenRef.current = null;
    }
  }, [snap.activeCharacter?.id, snap.activeTimeGuest?.id, stopSpeaking]);

  // Request a live, unique greeting from Gemini whenever a figure is approached for the first time
  const fetchCharacterGreeting = useCallback(
    async (ch: NonNullable<EngineSnapshot['activeCharacter']>) => {
      const reqId = ++greetRequestIdRef.current;
      const visitNum = (visitCountRef.current[ch.id] || 0) + 1;
      visitCountRef.current[ch.id] = visitNum;

      setGreetLoading(true);
      setChatError(null);
      try {
        const current = snapRef.current;
        const res = await fetch('/api/greet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: ch.name,
            role: ch.role,
            realm: REALM_META[ch.realm].name,
            personaPrompt: ch.personaPrompt,
            context: {
              recordsFound: current.discoveredIds.length,
              treasuresFound: current.artifactIds.length,
              figuresMet: current.metIds.length,
              visitNumber: visitNum,
              seed: Math.floor(Math.random() * 100000),
            },
          }),
        });
        const data = await res.json();
        if (greetRequestIdRef.current !== reqId) return;
        if (!res.ok) {
          throw new Error(data.error || 'Unable to reach AI greeting service.');
        }
        setChatByChar((prev) => ({
          ...prev,
          [ch.id]: [...(prev[ch.id] || []), { role: 'model', text: data.greeting }],
        }));
        engineRef.current?.playResponseTone(ch.greetingHz * 1.15);
        const vp = getCharacterVoice(ch.id);
        void speakResponse(data.greeting, vp.voice, vp.style);
      } catch (err) {
        if (greetRequestIdRef.current !== reqId) return;
        setChatError(err instanceof Error ? err.message : 'Unable to receive greeting right now.');
      } finally {
        if (greetRequestIdRef.current === reqId) {
          setGreetLoading(false);
        }
      }
    },
    [speakResponse]
  );

  useEffect(() => {
    const ch = snap.activeCharacter;
    const guest = snap.activeTimeGuest;
    setChatError(null);
    setChatInput('');
    if (ch) {
      const pending = pendingMentorQuestionRef.current;
      if (pending && pending.charId === ch.id) {
        pendingMentorQuestionRef.current = null;
        void sendCharacterMessage(pending.question, ch);
        return;
      }
      const existing = chatByChar[ch.id];
      if (!existing || existing.length === 0) {
        fetchCharacterGreeting(ch);
      } else {
        const lastModel = [...existing].reverse().find((m) => m.role === 'model');
        if (lastModel) {
          const vp = getCharacterVoice(ch.id);
          lastSpokenRef.current = { text: lastModel.text, voice: vp.voice, style: vp.style };
        }
      }
      return;
    }
    if (guest) {
      const existing = chatByChar[guest.id];
      const lastModel = existing ? [...existing].reverse().find((m) => m.role === 'model') : null;
      lastSpokenRef.current = {
        text: lastModel?.text || guest.greeting,
        voice: guest.voice,
        style: guest.voiceStyle,
      };
      return;
    }
    greetRequestIdRef.current++;
    setGreetLoading(false);
  }, [snap.activeCharacter?.id, snap.activeTimeGuest?.id, fetchCharacterGreeting]);

  // Clear tech toast feedback when closing or switching stations
  useEffect(() => {
    if (!snap.activeTech) {
      setTechFeedback(null);
    } else if (techFeedback && techFeedback.stationId !== snap.activeTech.id) {
      setTechFeedback(null);
    }
  }, [snap.activeTech?.id]);

  // Auto-scroll live dialogue transcript
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatByChar, snap.activeCharacter?.id, snap.activeTimeGuest?.id, chatLoading, greetLoading]);

  // Fetch a fresh unique AI manuscript whenever a library lectern is opened
  const fetchLibraryScroll = useCallback(async (lectern: NonNullable<EngineSnapshot['activeLectern']>) => {
    setScrollLoading(true);
    setScrollError(null);
    setActiveScroll(null);
    try {
      const meta = REALM_META[lectern.realm];
      const randomTopic =
        meta.libraryTopics[Math.floor(Math.random() * meta.libraryTopics.length)] || lectern.topicHint;
      const res = await fetch('/api/library-scroll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          realm: meta.name,
          libraryName: lectern.libraryName,
          topicHint: `${lectern.topicHint}. Also touch on: ${randomTopic}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to draw scroll from the archive.');
      }
      const entry: ArchivedScroll = {
        id: `${lectern.id}-${Date.now()}`,
        realmName: meta.name,
        libraryName: lectern.libraryName,
        title: data.title,
        category: data.category,
        frequencyHz: data.frequencyHz,
        content: data.content,
        reflection: data.reflection,
      };
      setActiveScroll(entry);
      setSavedScrolls((prev) => [entry, ...prev].slice(0, 32));
      engineRef.current?.playResponseTone(data.frequencyHz || 528);
    } catch (err) {
      setScrollError(err instanceof Error ? err.message : 'Unable to reach archive service.');
    } finally {
      setScrollLoading(false);
    }
  }, []);

  useEffect(() => {
    if (snap.activeLectern) {
      fetchLibraryScroll(snap.activeLectern);
    } else {
      setActiveScroll(null);
      setScrollError(null);
    }
  }, [snap.activeLectern?.id, fetchLibraryScroll]);

  // Hands-free continuous speech recognition
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setSpeechActive(true);
      };

      rec.onresult = (event: any) => {
        if (!handsFreeRef.current || speakingRef.current || isStreamingRef.current) return;
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        const candidate = (final || interim).trim();
        if (candidate) {
          accumulatedSpeechRef.current = candidate;
          setInterimText(candidate);
          // Auto-send after 1.15s of silence
          if (speechSilenceTimerRef.current) clearTimeout(speechSilenceTimerRef.current);
          speechSilenceTimerRef.current = setTimeout(() => {
            const toSend = accumulatedSpeechRef.current;
            accumulatedSpeechRef.current = '';
            setInterimText('');
            if (toSend && !speakingRef.current && !isStreamingRef.current) {
              void sendCharacterMessage(toSend);
            }
          }, 1150);
        }
      };

      rec.onerror = (e: any) => {
        if (e.error === 'no-speech') return;
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          setHandsFree(false);
          setSpeechActive(false);
        }
      };

      rec.onend = () => {
        setSpeechActive(false);
        if (
          handsFreeRef.current &&
          !speakingRef.current &&
          !isStreamingRef.current &&
          (snapRef.current.activeCharacter || snapRef.current.activeTimeGuest)
        ) {
          try {
            rec.start();
          } catch {
            // Already started
          }
        }
      };

      speechRecognitionRef.current = rec;
    } catch {
      setSpeechSupported(false);
    }

    return () => {
      try {
        speechRecognitionRef.current?.stop();
      } catch {
        // cleanup
      }
      if (speechSilenceTimerRef.current) clearTimeout(speechSilenceTimerRef.current);
    };
  }, []);

  // Manage speech recognition activation based on hands-free mode and audio playback
  useEffect(() => {
    const rec = speechRecognitionRef.current;
    if (!rec) return;

    const shouldListen =
      handsFree &&
      !speaking &&
      (snap.activeCharacter || snap.activeTimeGuest) &&
      !snap.muted;

    if (shouldListen) {
      try {
        rec.start();
      } catch {
        // Already started
      }
    } else {
      try {
        rec.stop();
      } catch {
        // Already stopped
      }
      setSpeechActive(false);
      setInterimText('');
      if (speechSilenceTimerRef.current) clearTimeout(speechSilenceTimerRef.current);
    }
  }, [handsFree, speaking, snap.activeCharacter?.id, snap.activeTimeGuest?.id, snap.muted]);

  useEffect(() => {
    if (!snap.activeCharacter && !snap.activeTimeGuest) {
      setInterimText('');
      setHandsFree(false);
    }
  }, [snap.activeCharacter?.id, snap.activeTimeGuest?.id]);

  // Live AI conversation send handler (supports streaming & live Google Search citations)
  const sendCharacterMessage = async (textToSend: string, overrideChar?: CharacterDef) => {
    const ch = overrideChar || snap.activeCharacter;
    const guest = overrideChar ? null : snap.activeTimeGuest;
    const targetId = ch?.id || guest?.id;
    const trimmed = textToSend.trim();
    if (!targetId || !trimmed || chatLoading || (!overrideChar && greetLoading)) return;

    // Pause mic while transmitting
    try {
      speechRecognitionRef.current?.stop();
    } catch {
      // safe
    }
    setInterimText('');
    accumulatedSpeechRef.current = '';
    if (speechSilenceTimerRef.current) clearTimeout(speechSilenceTimerRef.current);

    const history = chatByChar[targetId] || [];
    const nextHistory: ChatMessage[] = [...history, { role: 'user', text: trimmed }];
    setChatByChar((prev) => ({ ...prev, [targetId]: nextHistory }));
    setChatInput('');
    setChatError(null);
    setChatLoading(true);
    isStreamingRef.current = true;
    const toneHz = ch ? ch.greetingHz * 1.12 : 528;
    engineRef.current?.playResponseTone(toneHz);

    try {
      const current = snapRef.current;
      const payload = {
        name: ch ? ch.name : guest!.name,
        role: ch ? ch.role : `${guest!.role} (${guest!.yearLabel})`,
        realm: ch ? REALM_META[ch.realm].name : guest!.eraTitle,
        personaPrompt: ch ? ch.personaPrompt : guest!.personaPrompt,
        message: trimmed,
        history,
        context: {
          recordsFound: current.discoveredIds.length,
          treasuresFound: current.artifactIds.length,
          figuresMet: current.metIds.length,
        },
      };

      const bases = getConverseApiBases();
      let res: Response | null = null;
      for (const base of bases) {
        try {
          const attempt = await fetch(`${base}/api/converse/stream`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (attempt.ok && attempt.body) {
            res = attempt;
            break;
          }
        } catch {
          // Try next configured backend
        }
      }

      if (!res || !res.body) {
        let fallbackRes: Response | null = null;
        let lastErr: unknown = new Error('Unable to converse right now.');
        for (const base of bases) {
          try {
            const attempt = await fetch(`${base}/api/converse`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            });
            if (attempt.ok) {
              fallbackRes = attempt;
              break;
            }
            lastErr = new Error(`Backend responded with ${attempt.status}`);
          } catch (err) {
            lastErr = err;
          }
        }
        if (!fallbackRes) throw lastErr;
        const fallbackData = await fallbackRes.json();
        setChatByChar((prev) => ({
          ...prev,
          [targetId]: [
            ...(prev[targetId] || nextHistory),
            { role: 'model', text: fallbackData.reply, citations: fallbackData.citations },
          ],
        }));
        engineRef.current?.playResponseTone(ch ? ch.greetingHz * 1.25 : 639);
        const vp = ch ? getCharacterVoice(ch.id) : { voice: guest!.voice, style: guest!.voiceStyle };
        void speakResponse(fallbackData.reply, vp.voice, vp.style);
        return;
      }

      // Add placeholder model message for real-time text streaming
      setChatByChar((prev) => ({
        ...prev,
        [targetId]: [...(prev[targetId] || nextHistory), { role: 'model', text: '' }],
      }));

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let lineBuffer = '';
      let accumulated = '';
      let citations: ChatCitation[] = [];
      let streamError: string | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        lineBuffer += decoder.decode(value, { stream: true });
        const lines = lineBuffer.split('\n');
        lineBuffer = lines.pop() ?? '';
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data: ')) continue;
          let data: { type?: string; text?: string; reply?: string; citations?: ChatCitation[]; error?: string };
          try {
            data = JSON.parse(line.slice(6));
          } catch {
            continue;
          }
          if (data.type === 'delta' && data.text) {
            accumulated += data.text;
            setChatByChar((prev) => {
              const curr = prev[targetId] || [];
              if (curr.length === 0) return prev;
              const updated = [...curr];
              updated[updated.length - 1] = {
                ...updated[updated.length - 1],
                text: accumulated,
              };
              return { ...prev, [targetId]: updated };
            });
          } else if (data.type === 'done') {
            if (data.citations) citations = data.citations;
            if (data.reply) accumulated = data.reply;
          } else if (data.type === 'error') {
            streamError = data.error || 'Conversation stream interrupted.';
            break;
          }
        }
        if (streamError) break;
      }

      if (streamError || !accumulated.trim()) {
        // Remove empty placeholder message so no blank bubble stays stuck in transcript
        if (!accumulated.trim()) {
          setChatByChar((prev) => {
            const curr = prev[targetId] || [];
            if (curr.length > 0 && curr[curr.length - 1].role === 'model' && !curr[curr.length - 1].text.trim()) {
              return { ...prev, [targetId]: curr.slice(0, -1) };
            }
            return prev;
          });
        }
        throw new Error(streamError || 'No reply received. Please try again.');
      }

      // Finalize message with citations
      setChatByChar((prev) => {
        const curr = prev[targetId] || [];
        if (curr.length === 0) return prev;
        const updated = [...curr];
        updated[updated.length - 1] = {
          role: 'model',
          text: accumulated,
          citations: citations.length > 0 ? citations : undefined,
        };
        return { ...prev, [targetId]: updated };
      });

      engineRef.current?.playResponseTone(ch ? ch.greetingHz * 1.25 : 639);
      const vp = ch ? getCharacterVoice(ch.id) : { voice: guest!.voice, style: guest!.voiceStyle };
      void speakResponse(accumulated, vp.voice, vp.style);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Could not receive a live response right now.');
    } finally {
      setChatLoading(false);
      isStreamingRef.current = false;
    }
  };

  // Time Machine jump handler
  const handleTimeJump = async (e?: React.FormEvent, overrideYear?: string, overridePerson?: string) => {
    if (e) e.preventDefault();
    const yearValue = (overrideYear ?? timeYearInput).trim();
    if (!yearValue || timeLoading) return;

    setTimeLoading(true);
    setTimeError(null);
    try {
      const res = await fetch('/api/time-travel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year: yearValue,
          person: (overridePerson ?? timePersonInput).trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Chronos Gate could not lock onto that year.');
      }
      const guest = data as TimeTravelGuestDef;
      setTimeModalOpen(false);
      setChatError(null);
      setChatInput('');
      setChatByChar((prev) => ({
        ...prev,
        [guest.id]: [{ role: 'model', text: guest.greeting }],
      }));
      engineRef.current?.summonTimeTravelGuest(guest);
      void speakResponse(guest.greeting, guest.voice, guest.voiceStyle);
    } catch (err) {
      setTimeError(err instanceof Error ? err.message : 'Time jump could not be completed.');
    } finally {
      setTimeLoading(false);
    }
  };

  // Keyboard shortcuts J (Journal), R (Realms), T (Time Machine) guarded when typing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (snap.mode !== 'playing') return;
      if (e.code === 'KeyJ') {
        setRealmsOpen(false);
        setTimeModalOpen(false);
        setAudioMenuOpen(false);
        setJournalOpen((v) => {
          const next = !v;
          if (next) engineRef.current?.playBookOpen();
          return next;
        });
      } else if (e.code === 'KeyR') {
        setJournalOpen(false);
        setTimeModalOpen(false);
        setAudioMenuOpen(false);
        setRealmsOpen((v) => !v);
      } else if (e.code === 'KeyT') {
        engineRef.current?.closeOverlay();
        setJournalOpen(false);
        setRealmsOpen(false);
        setAudioMenuOpen(false);
        setTimeModalOpen((v) => !v);
      } else if (e.code === 'KeyV') {
        if (snap.activeCharacter || snap.activeTimeGuest) {
          setHandsFree((v) => !v);
        }
      } else if (e.code === 'KeyH') {
        setHudVisible((v) => !v);
      } else if (e.code === 'Escape') {
        if (journalOpen) setJournalOpen(false);
        if (realmsOpen) setRealmsOpen(false);
        if (timeModalOpen) setTimeModalOpen(false);
        if (audioMenuOpen) setAudioMenuOpen(false);
        if (mockupOpen) setMockupOpen(false);
        if (howToPlayOpen) setHowToPlayOpen(false);
        if (creatorOpen) setCreatorOpen(false);
        if (prologueOpen) {
          stopSpeaking();
          setPrologueOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snap.mode, journalOpen, realmsOpen, timeModalOpen, audioMenuOpen, mockupOpen, howToPlayOpen, creatorOpen, prologueOpen, stopSpeaking]);

  // Virtual Joystick handlers (touch / mobile)
  const updateJoystick = (clientX: number, clientY: number) => {
    const base = joystickBaseRef.current;
    const knob = joystickKnobRef.current;
    if (!base || !knob) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    engineRef.current?.setJoystickInput(dx / maxR, dy / maxR);
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    joyPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerId.current = null;
    if (joystickKnobRef.current) {
      joystickKnobRef.current.style.transform = 'translate(0px, 0px)';
    }
    engineRef.current?.setJoystickInput(0, 0);
  };

  const realmMeta = REALM_META[snap.realm];
  const isDark = realmMeta.isDarkTheme;
  const recordCount = snap.discoveredIds.length;
  const artifactCount = snap.artifactIds.length;
  const metCount = snap.metIds.length;
  const masteredTechCount = snap.masteredTechIds.length;
  const showOverlayCard = Boolean(
    snap.activeNode ||
      snap.activeCharacter ||
      snap.activeTimeGuest ||
      snap.activeLectern ||
      snap.activeArtifact ||
      snap.activeTech ||
      journalOpen ||
      realmsOpen ||
      timeModalOpen ||
      mockupOpen ||
      howToPlayOpen ||
      creatorOpen
  );

  const dockSurface = isDark ? 'surface-dock-cyan' : 'surface-dock';
  const cardSurface = isDark ? 'surface-obsidian-cyan text-[#edf4f8]' : 'surface-obsidian text-[#f4efe6]';
  const accentText = isDark ? 'text-[#89e3ee]' : 'text-[#e8cf9b]';
  const accentBorder = isDark ? 'border-[#89e3ee]/50' : 'border-[#e8cf9b]/50';
  const activeNavBtn = isDark
    ? 'text-[#89e3ee] bg-[#89e3ee]/10'
    : 'text-[#e8cf9b] bg-[#e8cf9b]/10';
  const iconBtnCls =
    'inline-flex items-center gap-1.5 px-3 py-2 text-[11px] font-medium tracking-[0.06em] uppercase text-white/82 hover:text-white hover:bg-white/6 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40';

  const activeDialogueId = snap.activeCharacter?.id || snap.activeTimeGuest?.id || null;
  const activeMessages = activeDialogueId ? chatByChar[activeDialogueId] || [] : [];

  const artifactKindLabel = (kind: 'mural' | 'treasure' | 'carving') => {
    if (kind === 'mural') return 'Fresco Mural';
    if (kind === 'carving') return 'Carved Stele';
    return 'Hidden Treasure';
  };

  if (webglFailed) {
    const gameUrl = 'https://gigglelootcoin.github.io/Little_Known_Big_Reality/';
    const chromeIntent = 'intent://gigglelootcoin.github.io/Little_Known_Big_Reality/#Intent;scheme=https;package=com.android.chrome;end';
    return (
      <main className="min-h-screen w-full overflow-y-auto bg-[#111923] text-[#f4ede1]">
        <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-5 px-5 py-8 sm:px-8">
          <div className="rounded-2xl border border-[#d7b879]/30 bg-gradient-to-br from-[#202a37] via-[#17212d] to-[#251e18] p-6 text-center shadow-2xl sm:p-10">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#d7b879]/50 bg-[#d7b879]/10">
              <Globe className="h-7 w-7 text-[#d7b879]" />
            </div>
            <p className="mb-2 text-[10px] uppercase tracking-[.35em] text-[#d7b879]">Graphics recovery</p>
            <h1 className="font-display text-3xl tracking-wide sm:text-5xl">Little Known Big Reality</h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[#c9c3b8]">
              The 2D canvas engine could not start in this browser view. Your game and progress have not been deleted. Try reopening it in Chrome or refreshing the page.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button onClick={() => window.location.reload()} className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#d7b879] px-4 py-3 text-sm font-semibold text-[#171513]">
                <RotateCcw className="h-4 w-4" /> Retry Game Engine
              </button>
              <a href={chromeIntent} className="flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[#d7b879]/40 bg-white/5 px-4 py-3 text-sm font-semibold text-[#f4ede1]">
                <ExternalLink className="h-4 w-4" /> Open directly in Chrome
              </a>
            </div>
            <a href={gameUrl} className="mt-4 inline-block text-xs text-[#d7b879] underline underline-offset-4">Copy/open the game address in another browser</a>
          </div>
          <section className="rounded-xl border border-white/10 bg-black/20 p-5">
            <h2 className="mb-3 text-sm font-semibold text-[#d7b879]">Quick Android fix</h2>
            <ol className="space-y-2 text-xs leading-5 text-[#c9c3b8]">
              <li>1. Open the game in Google Chrome instead of the in-app browser.</li>
              <li>2. In Chrome, open Settings → Site settings → JavaScript and allow it.</li>
              <li>3. Update Chrome from Google Play, close and reopen it, then reload the game.</li>
              <li>4. If canvas graphics still fail, restart the phone and try again.</li>
            </ol>
          </section>
          <p className="text-center text-[10px] text-white/40">This recovery screen appears only when the canvas renderer fails to initialize.</p>
        </div>
      </main>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#181d24]">
      {/* Dedicated 2D Painterly Canvas Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full touch-none select-none cursor-pointer"
        aria-label="Interactive 2D painted sanctuary world"
      />

      {/* Subtle Center Aim Reticle while Pointer Locked */}
      {snap.mode === 'playing' && !showOverlayCard && snap.pointerLocked && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="w-1.5 h-1.5 rounded-full border border-white/75 bg-white/35" />
        </div>
      )}

      {/* Luminous Veil Crossing Shimmer */}
      {snap.veilFlash > 0.01 && (
        <div
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            opacity: snap.veilFlash,
            background:
              'radial-gradient(circle at 50% 48%, rgba(255,244,214,0.92) 0%, rgba(122,224,234,0.58) 48%, rgba(24,34,54,0.28) 100%)',
          }}
        />
      )}

      {/* FULL-SCREEN ANIMATED KEY-ARTWORK LOADING SCREEN */}
      {!loadingDismissed && !webglFailed && (
        <CinematicLoader
          progress={loadProgress}
          stage={loadStage}
          fadingOut={loadingFading}
          onEnterNow={dismissLoadingNow}
        />
      )}

      {/* TITLE / LANDING SCREEN OVERLAY (Inspired by Reference Image 1 · Uncropped Original Logo) */}
      {snap.mode === 'title' && loadingDismissed && !creatorOpen && (
        <div className="absolute inset-0 z-30 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto pointer-events-none">
          {/* Subtle left/right edge scrims so center painted hero stays bright & crystal clear */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-y-0 left-0 w-72 sm:w-96"
            style={{ background: 'linear-gradient(90deg, rgba(6,9,14,0.8) 0%, rgba(6,9,14,0.4) 65%, rgba(6,9,14,0) 100%)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-y-0 right-0 w-72 sm:w-96 hidden lg:block"
            style={{ background: 'linear-gradient(270deg, rgba(6,9,14,0.78) 0%, rgba(6,9,14,0.36) 65%, rgba(6,9,14,0) 100%)' }}
          />

          <div className="relative z-10 flex-1 flex flex-col lg:flex-row items-stretch justify-between gap-5 min-h-0">
            {/* LEFT NAVIGATION RAIL */}
            <div className="w-full lg:w-[270px] xl:w-[290px] flex flex-col gap-3 pointer-events-auto shrink-0">
              {/* Brand Header with Exact Untouched Logo */}
              <div className="flex items-center gap-3 mb-1">
                <img
                  src={lkbrKeyartUrl}
                  alt="Little Known Big Reality emblem"
                  className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl object-contain bg-[#090c12]/90 p-0.5 border border-[#e8cf9b]/80 shadow-[0_8px_28px_rgba(0,0,0,0.7)] shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="font-display text-2xl sm:text-[26px] font-semibold tracking-[0.04em] leading-none text-[#f7e7c0] text-shadow-cinema">
                    Little Known
                    <span className="block text-[#ffffff] mt-0.5">Big Reality</span>
                  </h1>
                  <div className="font-mono-tech text-[9px] tracking-[0.18em] uppercase text-[#e8cf9b]/90 mt-1">
                    Explore · Discover · Learn
                  </div>
                </div>
              </div>

              {/* Action Stack */}
              <div className="flex flex-col gap-1.5">
                {savedGame ? (
                  <button
                    type="button"
                    onClick={() => handleContinueSave(savedGame)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-md border border-[#f5dfa9] bg-[#d8b468] text-[#090c12] font-body text-[12px] font-bold tracking-[0.16em] uppercase shadow-[0_8px_24px_rgba(216,180,104,0.38)] hover:bg-[#f2d68a] cursor-pointer text-left"
                  >
                    <Compass className="w-4 h-4 shrink-0" />
                    <span>Continue Adventure</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.startExperience()}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-md border border-[#f5dfa9] bg-[#d8b468] text-[#090c12] font-body text-[12px] font-bold tracking-[0.16em] uppercase shadow-[0_8px_24px_rgba(216,180,104,0.38)] hover:bg-[#f2d68a] cursor-pointer text-left"
                  >
                    <Compass className="w-4 h-4 shrink-0" />
                    <span>Start Exploring</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    clearGameSave();
                    setSavedGame(null);
                    engineRef.current?.startNewAdventure();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 rounded-md border border-[#d8b468]/45 bg-[#0b1018]/86 text-[#f5efe4] font-body text-[11px] font-semibold tracking-[0.14em] uppercase hover:bg-[#e8cf9b]/16 hover:border-[#f5dfa9] cursor-pointer text-left"
                >
                  <Sparkles className="w-4 h-4 text-[#e8cf9b] shrink-0" />
                  <span>New Adventure</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCreatorOpen(true)}
                  className="w-full flex items-center gap-3 px-4 py-2 rounded-md border border-[#d8b468]/55 bg-[#0b1018]/88 text-[#fae6b8] font-body text-[11px] font-semibold tracking-[0.14em] uppercase hover:bg-[#e8cf9b]/20 cursor-pointer text-left"
                >
                  <User className="w-4 h-4 text-[#e8cf9b] shrink-0" />
                  <span>Character Creator</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (savedGame) handleContinueSave(savedGame);
                    else engineRef.current?.startExperience();
                    setJournalTab('tap-in');
                    setJournalOpen(true);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 rounded-md border border-[#4f9df0]/75 bg-[#0a182d]/90 text-[#d8ecff] font-body text-[11px] font-semibold tracking-[0.14em] uppercase hover:bg-[#142c4f] cursor-pointer text-left"
                >
                  <Zap className="w-4 h-4 text-[#6ec4ff] shrink-0" />
                  <span>Tap In AI</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (savedGame) handleContinueSave(savedGame);
                    else engineRef.current?.startExperience();
                    setJournalTab('archives');
                    setJournalOpen(true);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 rounded-md border border-[#d8b468]/40 bg-[#0b1018]/86 text-[#f5efe4] font-body text-[11px] font-semibold tracking-[0.14em] uppercase hover:bg-white/10 cursor-pointer text-left"
                >
                  <Library className="w-4 h-4 text-[#e8cf9b] shrink-0" />
                  <span>Akashic Records</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (savedGame) handleContinueSave(savedGame);
                    else engineRef.current?.startExperience();
                    setRealmsOpen(true);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 rounded-md border border-[#d8b468]/40 bg-[#0b1018]/86 text-[#f5efe4] font-body text-[11px] font-semibold tracking-[0.14em] uppercase hover:bg-white/10 cursor-pointer text-left"
                >
                  <Globe className="w-4 h-4 text-[#e8cf9b] shrink-0" />
                  <span>World Atlas</span>
                </button>

                <button
                  type="button"
                  onClick={() => setHowToPlayOpen(true)}
                  className="w-full flex items-center gap-3 px-4 py-2 rounded-md border border-[#d8b468]/35 bg-[#0b1018]/84 text-[#f5efe4] font-body text-[11px] font-semibold tracking-[0.14em] uppercase hover:bg-white/10 cursor-pointer text-left"
                >
                  <BookOpen className="w-4 h-4 text-[#e8cf9b] shrink-0" />
                  <span>How to Play</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPrologueOpen(true);
                    void speakResponse(
                      'What if the world held more secrets than anyone ever thought to look for? Welcome to Little Known Big Reality — an extraordinary interactive painted world where exploration, history, mystery, knowledge and imagination come together.',
                      'Fenrir',
                      'deep wise cinematic narration',
                      true
                    );
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 rounded-md border border-[#d8b468]/35 bg-[#0b1018]/84 text-[#f5efe4] font-body text-[11px] font-semibold tracking-[0.14em] uppercase hover:bg-white/10 cursor-pointer text-left"
                >
                  <HelpCircle className="w-4 h-4 text-[#e8cf9b] shrink-0" />
                  <span>About the World</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMockupOpen(true)}
                  className="w-full flex items-center gap-3 px-4 py-2 rounded-md border border-white/18 bg-[#0b1018]/78 text-white/80 font-body text-[11px] font-semibold tracking-[0.14em] uppercase hover:bg-white/10 cursor-pointer text-left"
                >
                  <Eye className="w-4 h-4 text-[#e8cf9b] shrink-0" />
                  <span>Key Artwork</span>
                </button>
              </div>
            </div>

            {/* RIGHT PANEL: Choose Your Character + Quick Appearance + Settings */}
            <div className="w-full lg:w-[295px] xl:w-[315px] flex flex-col gap-3 pointer-events-auto shrink-0 self-start">
              <div className="rounded-xl border border-[#d8b468]/55 bg-[#0a0f18]/88 p-3.5 shadow-[0_12px_36px_rgba(0,0,0,0.65)]">
                <div className="flex items-center justify-between mb-2.5 pb-1.5 border-b border-[#d8b468]/25">
                  <span className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-[#f3dfb6]">
                    Choose Your Character
                  </span>
                  <button
                    type="button"
                    onClick={() => setCreatorOpen(true)}
                    className="text-[9px] font-mono-tech uppercase tracking-[0.12em] text-[#e8cf9b] hover:underline cursor-pointer"
                  >
                    Customize
                  </button>
                </div>

                {/* 4x2 Playable Character Grid */}
                <div className="grid grid-cols-4 gap-1.5 mb-3">
                  {profiles.slice(0, 8).map((p) => {
                    const selected = p.id === activeProfile.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        title={`${p.name} · ${p.title}`}
                        onClick={() => handleSelectProfile(p.id)}
                        className={`flex flex-col items-center p-1.5 rounded-md border transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#f5dfa9] bg-[#e8cf9b]/22'
                            : 'border-white/12 bg-white/5 hover:border-[#d8b468]/55'
                        }`}
                      >
                        <CharacterPortraitBadge
                          profile={p}
                          className="w-9 h-9 rounded border border-white/25 mb-1"
                        />
                        <span className="text-[9px] text-white/90 truncate w-full text-center font-medium">
                          {p.name.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Quick Live 2D Appearance Cyclers */}
                <div className="space-y-1.5 text-[10px]">
                  <div className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-white/5 border border-white/10">
                    <button type="button" onClick={() => cycleQuickAppearance('hairStyle', -1)} className="px-1.5 text-[#e8cf9b] cursor-pointer" aria-label="Previous hair style">◀</button>
                    <span className="truncate text-white/90 font-medium">
                      Hair: {HAIR_STYLES.find((h) => h.id === activeProfile.appearance.hairStyle)?.label || 'Flowing'}
                    </span>
                    <button type="button" onClick={() => cycleQuickAppearance('hairStyle', 1)} className="px-1.5 text-[#e8cf9b] cursor-pointer" aria-label="Next hair style">▶</button>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-white/5 border border-white/10">
                    <button type="button" onClick={() => cycleQuickAppearance('hairColor', -1)} className="px-1.5 text-[#e8cf9b] cursor-pointer" aria-label="Previous hair color">◀</button>
                    <span className="flex items-center gap-1.5 truncate text-white/90 font-medium">
                      Color:
                      <span
                        className="w-3 h-3 rounded-full border border-white/40 inline-block"
                        style={{ backgroundColor: activeProfile.appearance.hairColor }}
                      />
                    </span>
                    <button type="button" onClick={() => cycleQuickAppearance('hairColor', 1)} className="px-1.5 text-[#e8cf9b] cursor-pointer" aria-label="Next hair color">▶</button>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-white/5 border border-white/10">
                    <button type="button" onClick={() => cycleQuickAppearance('outfitStyle', -1)} className="px-1.5 text-[#e8cf9b] cursor-pointer" aria-label="Previous outfit style">◀</button>
                    <span className="truncate text-white/90 font-medium">
                      Outfit: {OUTFIT_STYLES.find((o) => o.id === activeProfile.appearance.outfitStyle)?.label || 'Explorer'}
                    </span>
                    <button type="button" onClick={() => cycleQuickAppearance('outfitStyle', 1)} className="px-1.5 text-[#e8cf9b] cursor-pointer" aria-label="Next outfit style">▶</button>
                  </div>
                </div>
              </div>

              {/* Compact Quick Game Settings */}
              <div className="rounded-xl border border-[#d8b468]/45 bg-[#0a0f18]/86 p-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.6)]">
                <div className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-[#f3dfb6] pb-1.5 mb-2.5 border-b border-[#d8b468]/20">
                  Game Settings
                </div>
                <div className="space-y-2.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-white/80">Graphics</span>
                    <div className="flex gap-1">
                      {(['low', 'medium', 'high', 'cinematic'] as GraphicsQuality[]).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => updateSettings({ graphicsQuality: q })}
                          className={`px-1.5 py-0.5 rounded border text-[9px] font-mono-tech uppercase cursor-pointer ${
                            settings.graphicsQuality === q
                              ? 'border-[#e8cf9b] bg-[#e8cf9b] text-[#090c12] font-bold'
                              : 'border-white/15 text-white/70 hover:text-white'
                          }`}
                        >
                          {q === 'cinematic' ? 'Cine' : q === 'medium' ? 'Med' : q}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="block">
                    <div className="flex justify-between text-white/75 mb-1">
                      <span>Camera Sensitivity</span>
                      <span className="font-mono-tech text-[#e8cf9b]">{settings.lookSensitivity.toFixed(1)}×</span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={220}
                      value={Math.round(settings.lookSensitivity * 100)}
                      onChange={(e) => updateSettings({ lookSensitivity: Number(e.target.value) / 100 })}
                      className="studio-range w-full cursor-pointer"
                    />
                  </label>
                  <div className="flex items-center justify-between">
                    <span className="text-white/80">Voice Chat (Tap In)</span>
                    <button
                      type="button"
                      onClick={() => setVoiceEnabled((v) => !v)}
                      className={`px-2.5 py-0.5 rounded border text-[9px] font-mono-tech uppercase cursor-pointer ${
                        voiceEnabled ? 'border-[#e8cf9b]/60 bg-[#e8cf9b]/20 text-[#f3dfb6]' : 'border-white/15 text-white/55'
                      }`}
                    >
                      {voiceEnabled ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM BAR: Tagline + Circular Gold Icon Dock */}
          <div className="relative z-10 mt-3 pt-2 flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
            <div className="px-4 py-1.5 rounded-md border border-[#d8b468]/45 bg-[#090d14]/84 font-display text-xs sm:text-sm tracking-[0.06em] text-[#f3dfb6]">
              A Journey Beyond Time, Space and Reality
            </div>

            <div className="flex items-center gap-2">
              {[
                { label: 'Journal', icon: BookOpen, action: () => { if (savedGame) handleContinueSave(savedGame); else engineRef.current?.startExperience(); setJournalOpen(true); } },
                { label: 'Guide', icon: HelpCircle, action: () => setHowToPlayOpen(true) },
                { label: 'Tap In', icon: Zap, action: () => { if (savedGame) handleContinueSave(savedGame); else engineRef.current?.startExperience(); setJournalTab('tap-in'); setJournalOpen(true); } },
                { label: 'Map', icon: Globe, action: () => { if (savedGame) handleContinueSave(savedGame); else engineRef.current?.startExperience(); setRealmsOpen(true); } },
                { label: 'Avatar', icon: User, action: () => setCreatorOpen(true) },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className="flex flex-col items-center gap-0.5 cursor-pointer group"
                >
                  <span className="w-9 h-9 rounded-full border border-[#e8cf9b]/70 bg-[#0b1018]/90 flex items-center justify-center text-[#f3dfb6] group-hover:bg-[#e8cf9b] group-hover:text-[#090c12] transition-colors">
                    <item.icon className="w-4 h-4" />
                  </span>
                  <span className="text-[9px] font-mono-tech uppercase text-white/80">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FULL-SCREEN 2D CHARACTER CREATOR MODAL */}
      {creatorOpen && (
        <CharacterCreatorModal
          profiles={profiles}
          activeProfileId={activeProfile.id}
          onSelectProfile={handleSelectProfile}
          onUpdateProfiles={handleUpdateProfiles}
          onClose={() => setCreatorOpen(false)}
          onApplyAndPlay={(saved) => {
            setCreatorOpen(false);
            engineRef.current?.setPlayerAppearance(saved.appearance, saved.id);
            if (snap.mode !== 'playing') {
              if (savedGame) handleContinueSave(savedGame);
              else engineRef.current?.startExperience();
            }
            engineRef.current?.setCameraMode('cinematic');
          }}
        />
      )}

      {/* HOW TO PLAY / ONBOARDING MODAL */}
      {howToPlayOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080c]/84 p-4 sm:p-8"
          onClick={() => setHowToPlayOpen(false)}
        >
          <div
            className="surface-obsidian relative max-w-2xl w-full max-h-[82vh] overflow-y-auto rounded-xl p-6 sm:p-8 text-[#e9e3d7] animate-gentle-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-white/10">
              <div>
                <div className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#e8cf9b]/85 mb-1">
                  Explorer&apos;s Guide
                </div>
                <h2 className="font-display text-3xl font-medium text-[#faf6ee]">
                  How to Play
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setHowToPlayOpen(false)}
                className="p-1.5 rounded-md text-white/65 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                aria-label="Close guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-sm leading-relaxed">
              <div className="rounded-lg border border-white/10 bg-white/4 p-4">
                <div className="font-mono-tech text-[10px] tracking-[0.16em] uppercase text-[#e8cf9b] mb-2">
                  Touch / Mobile
                </div>
                <ul className="space-y-1.5 text-white/85 text-xs">
                  <li>Left/Right joystick (customizable) to walk in every direction.</li>
                  <li>Drag anywhere on the screen to look around 360°, or tap terrain to walk there.</li>
                  <li>Tap <strong>Sprint</strong> to run, <strong>Jump</strong> to leap, <strong>Pulse</strong> for aether wave.</li>
                  <li>Tap any character, scroll, artifact, or instrument to interact.</li>
                </ul>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/4 p-4">
                <div className="font-mono-tech text-[10px] tracking-[0.16em] uppercase text-[#e8cf9b] mb-2">
                  Keyboard &amp; Mouse
                </div>
                <ul className="space-y-1.5 text-white/85 text-xs">
                  <li><strong>WASD / Arrows</strong> to walk in 360°, <strong>Shift</strong> to sprint.</li>
                  <li><strong>Drag Mouse</strong> to look 360° (<strong>Q / C</strong> turn, <strong>Scroll</strong> zoom, <strong>Click Ground</strong> walk).</li>
                  <li><strong>F</strong> to jump, <strong>Space</strong> to emit Aetheric Pulse.</li>
                  <li><strong>E</strong> to interact, <strong>R</strong> Realms, <strong>J</strong> Journal, <strong>T</strong> Time Gate.</li>
                  <li><strong>H</strong> toggles clean Zen view, <strong>M</strong> mutes audio.</li>
                </ul>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/4 p-4">
                <div className="font-mono-tech text-[10px] tracking-[0.16em] uppercase text-[#e8cf9b] mb-2">
                  Realms &amp; Discovery
                </div>
                <p className="text-white/85 text-xs">
                  Walk through the Veil Archway or open <strong>Realms</strong> to visit all 8 interconnected worlds: Surface Sanctuary, Hidden Dome, Beyond the Ice Wall, Atlantis, Tartaria, Lemuria, Shaolin Monastery, and Cradle of Antiquity.
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/4 p-4">
                <div className="font-mono-tech text-[10px] tracking-[0.16em] uppercase text-[#e8cf9b] mb-2">
                  Progress &amp; Settings
                </div>
                <p className="text-white/85 text-xs">
                  Your discoveries, realm, tuned instruments, and position auto-save locally in your browser. Open the top-right <strong>Settings</strong> icon anytime to tune graphics quality, look sensitivity, Invert Y, joystick size, and audio.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PROLOGUE & WISDOM MODAL */}
      {prologueOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080c]/82 p-4 sm:p-8"
          onClick={() => {
            stopSpeaking();
            setPrologueOpen(false);
          }}
        >
          <div
            className="surface-obsidian relative max-w-2xl w-full max-h-[82vh] overflow-y-auto rounded-xl p-7 sm:p-10 text-[#e9e3d7] animate-gentle-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-5 mb-6 border-b border-white/10">
              <div>
                <div className="font-mono-tech text-[10px] tracking-[0.22em] uppercase text-[#e8cf9b]/85 mb-2">
                  Prologue · Narrated Reflection
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#faf6ee] tracking-[0.02em] leading-tight">
                  Little Known Big Reality
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (speaking) {
                      stopSpeaking();
                    } else {
                      void speakResponse(
                        'What if the world held more secrets than anyone ever thought to look for? Welcome to Little Known Big Reality — an extraordinary interactive painted world where exploration, history, mystery, knowledge and imagination come together.',
                        'Fenrir',
                        'deep wise cinematic narration',
                        true
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#e8cf9b]/40 bg-[#e8cf9b]/8 text-[#e8cf9b] text-[11px] font-medium tracking-[0.08em] uppercase hover:bg-[#e8cf9b]/18 transition-colors cursor-pointer"
                >
                  {speaking ? <Square className="w-3 h-3 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{speaking ? 'Stop' : 'Listen'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setPrologueOpen(false);
                  }}
                  className="p-1.5 rounded-md text-white/65 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                  aria-label="Close prologue"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="space-y-4 text-[14.5px] leading-[1.75] text-[#e5e0d6] font-body font-normal">
              <p className="font-display text-lg font-medium text-[#f0d9a8] leading-snug tracking-[0.03em]">
                Explore the hidden. Question the known. Discover the unexpected.
              </p>
              <p>What if the world held more secrets than anyone ever thought to look for?</p>
              <p>
                Welcome to <strong className="text-[#faf6ee] font-medium">Little Known Big Reality</strong> — an
                extraordinary interactive painted world where exploration, history, mystery, knowledge and imagination
                come together.
              </p>
              <p>
                This isn&apos;t just a journey through beautiful landscapes. It&apos;s an invitation to investigate the
                mysteries of existence, explore forgotten places, encounter fascinating minds and discover ideas that
                challenge familiar ways of thinking.
              </p>
              <p>
                Your journey begins in the Surface Sanctuary: a breathtaking limestone courtyard surrounded by an
                extraordinary landscape. But beneath this seemingly peaceful place lies something remarkable. A hidden
                sanctuary. A different layer of reality. A world waiting to be discovered.
              </p>
              <p>
                Venture beneath the veil and explore a collection of distinctive realms, including{' '}
                <strong className="text-[#e8cf9b] font-medium">
                  Atlantis, Tartaria, Lemuria, Shaolin, Antiquity
                </strong>{' '}
                and the lands beyond the ice.
              </p>
              <p>
                Discover magnificent architecture, forgotten libraries, ancient inscriptions, mysterious artifacts, hidden
                chambers and extraordinary environments. Search for discoveries scattered throughout the world. Uncover
                historical records, explore ancient knowledge and investigate the stories connected to each place.
              </p>

              <div className="pt-4 border-t border-white/10">
                <div className="font-display text-lg font-medium text-[#f0d9a8] mb-1">
                  Meet the Minds Behind the Mysteries
                </div>
                <p>
                  Encounter fascinating historical figures, thinkers, explorers, inventors, sages and other intriguing
                  characters. Engage in conversations, ask questions, exchange ideas and explore different perspectives
                  through interactive AI-powered dialogue.
                </p>
              </div>

              <div className="pt-4 border-t border-white/10">
                <div className="font-display text-lg font-medium text-[#f0d9a8] mb-1">
                  Enter the Libraries of Forgotten Knowledge
                </div>
                <p>
                  Explore remarkable archives filled with subjects including ancient civilizations, sound, frequencies,
                  geometry, history, cymatics and the mysterious concept of Aether. Discover interactive records,
                  uncover artifacts and collect knowledge as you travel.
                </p>
              </div>

              <div className="pt-4 border-t border-white/10">
                <div className="font-display text-lg font-medium text-[#f0d9a8] mb-1">
                  Experiment. Discover. Experience.
                </div>
                <p>
                  Interact with unusual technological stations, explore harmonic frequencies, investigate sound and
                  resonance, and experiment with remarkable mechanisms scattered throughout the realms.
                </p>
              </div>

              <div className="pt-4 border-t border-white/10">
                <div className="font-display text-lg font-medium text-[#f0d9a8] mb-1">Travel Through Time</div>
                <p>
                  Step into the Time Machine and explore different historical periods. Encounter notable figures and
                  investigate how different eras, discoveries and ideas connect.
                </p>
              </div>

              <div className="pt-4 border-t border-white/10">
                <div className="font-display text-lg font-medium text-[#f0d9a8] mb-1">
                  Four Mysterious Gates. Countless Questions.
                </div>
                <p>
                  The legendary{' '}
                  <strong className="text-[#faf6ee] font-medium">
                    Sentinels Gate, Leviathans Gate, Summers Gate
                  </strong>{' '}
                  and <strong className="text-[#faf6ee] font-medium">Tigers Gate</strong> form part of the wider
                  mystery surrounding the world. Their stories, passages and the lands associated with them invite
                  further exploration.
                </p>
              </div>

              <p className="pt-2 text-[#e9e3d7]">
                Every location has something to reveal. Every artifact has a story. Every conversation can open another
                line of thought.
              </p>
              <p className="text-[#e9e3d7]">
                There is no need to rush. Look closer. Ask questions. Follow your curiosity. Discover things you might
                otherwise never have encountered.
              </p>
              <p className="text-[#e9e3d7]">
                This is a world designed for people who love exploring, learning, questioning, imagining and thinking
                beyond the familiar.
              </p>

              <div className="pt-6 mt-2 border-t border-[#e8cf9b]/25 text-center">
                <div className="font-display text-xl font-medium text-[#e8cf9b] tracking-[0.04em] mb-1">
                  Little Known Big Reality
                </div>
                <p className="font-display italic text-base text-[#cbc5b8]">
                  The greatest discovery might not be what you find. It might be what you begin to question.
                </p>
              </div>
            </div>

            <div className="mt-7 pt-5 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setPrologueOpen(false);
                  engineRef.current?.startExperience();
                }}
                className="px-7 py-2.5 rounded-md border border-[#e8cf9b] bg-[#e8cf9b] text-[#0d1016] text-[11px] font-medium uppercase tracking-[0.18em] hover:bg-[#f4e2bc] transition-colors cursor-pointer"
              >
                Step Into Sanctuary
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISION CONCEPT LIGHTBOX */}
      {mockupOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080c]/86 p-4 sm:p-8"
          onClick={() => setMockupOpen(false)}
        >
          <div
            className="surface-obsidian relative max-w-5xl w-full rounded-xl p-3 sm:p-4 animate-gentle-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-3 px-1">
              <div>
                <div className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#e8cf9b]/80">
                  Art Direction
                </div>
                <div className="font-display text-2xl font-medium text-[#faf6ee] tracking-[0.02em]">
                  Sanctuary Vision Concept
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMockupOpen(false)}
                className="p-1.5 rounded-md text-white/70 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                aria-label="Close vision concept"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={lkbrKeyartUrl}
              alt="Little Known Big Reality official key artwork"
              className="w-full h-auto max-h-[75vh] object-contain rounded-lg"
            />
          </div>
        </div>
      )}

      {/* ACTIVE EXPLORATION HUD */}
      {snap.mode === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
          {/* Top Bar */}
          {!hudVisible ? (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setHudVisible(true)}
                className={`pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-[10px] font-mono-tech uppercase tracking-[0.14em] text-white/75 hover:text-white transition-colors cursor-pointer ${dockSurface}`}
                title="Show HUD (H)"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>HUD · H</span>
              </button>
            </div>
          ) : (
            <div className="flex items-start justify-between gap-4">
              {/* Unboxed Editorial Realm Header */}
              <div className="select-none text-shadow-cinema">
                <div className="font-display text-xl sm:text-2xl font-semibold tracking-[0.06em] leading-none text-[#ffffff] flex items-center gap-2.5">
                  <span>{realmMeta.name}</span>
                  {snap.gamepadConnected && (
                    <span
                      className={`inline-flex items-center gap-1 font-mono-tech text-[9px] tracking-[0.14em] uppercase ${accentText}`}
                      title="Game controller connected"
                    >
                      <Gamepad2 className="w-3.5 h-3.5" />
                      <span className="hidden lg:inline">Pad</span>
                    </span>
                  )}
                </div>
                <div className="mt-1.5 font-mono-tech text-[10px] sm:text-[11px] font-medium tracking-[0.1em] uppercase text-[#f0ebe1]/90 flex flex-wrap items-center gap-2">
                  <span title="Ancient tech mastered">
                    {masteredTechCount}/{TOTAL_TECH} Tech
                  </span>
                  <span aria-hidden="true" className="opacity-45">
                    ·
                  </span>
                  <span title="Resonant records">
                    {recordCount}/{TOTAL_RECORDS} Records
                  </span>
                  <span aria-hidden="true" className="opacity-45 hidden sm:inline">
                    ·
                  </span>
                  <span title="Murals & hidden treasures" className="hidden sm:inline">
                    {artifactCount}/{TOTAL_ARTIFACTS} Artifacts
                  </span>
                  <span aria-hidden="true" className="opacity-45 hidden md:inline">
                    ·
                  </span>
                  <span title="Voices met" className="hidden md:inline">
                    {metCount}/{TOTAL_VOICES} Voices
                  </span>
                </div>
              </div>

              {/* Unified Smoked Obsidian Dock */}
              <div className="pointer-events-auto relative shrink-0">
                <div className={`flex items-center rounded-lg overflow-hidden ${dockSurface}`}>
                  <button
                    type="button"
                    onClick={() => {
                      engineRef.current?.closeOverlay();
                      setJournalOpen(false);
                      setRealmsOpen(false);
                      setAudioMenuOpen(false);
                      setTimeModalOpen((v) => !v);
                    }}
                    className={`${iconBtnCls} ${timeModalOpen ? activeNavBtn : ''}`}
                    title="Open Chronos Time Machine (T)"
                  >
                    <Clock className={`w-3.5 h-3.5 ${accentText}`} />
                    <span className="hidden sm:inline">Time Gate</span>
                  </button>

                  <span className="w-px h-4 bg-white/10" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => {
                      engineRef.current?.closeOverlay();
                      setJournalOpen(false);
                      setTimeModalOpen(false);
                      setAudioMenuOpen(false);
                      setRealmsOpen((v) => !v);
                    }}
                    disabled={snap.transitioning}
                    className={`${iconBtnCls} ${realmsOpen ? activeNavBtn : ''}`}
                    title="Travel between realms (R)"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Realms</span>
                  </button>

                  <span className="w-px h-4 bg-white/10" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => {
                      engineRef.current?.closeOverlay();
                      setJournalOpen(false);
                      setRealmsOpen(false);
                      setAudioMenuOpen(false);
                      setTimeModalOpen(false);
                      setCreatorOpen(true);
                    }}
                    className={iconBtnCls}
                    title="Customize Character Appearance"
                  >
                    <User className={`w-3.5 h-3.5 ${accentText}`} />
                    <span className="hidden lg:inline">Avatar</span>
                  </button>

                  <span className="w-px h-4 bg-white/10" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => {
                      const nextMode =
                        snap.cameraMode === 'first-person'
                          ? 'cinematic'
                          : snap.cameraMode === 'cinematic'
                            ? 'overview'
                            : 'first-person';
                      engineRef.current?.setCameraMode(nextMode);
                    }}
                    className={iconBtnCls}
                    title="Switch Camera View (First Person / Cinematic TPV / Overview)"
                  >
                    <Eye className={`w-3.5 h-3.5 ${accentText}`} />
                    <span className="hidden sm:inline">
                      {snap.cameraMode === 'first-person'
                        ? '1st'
                        : snap.cameraMode === 'cinematic'
                          ? 'TPV'
                          : 'Overview'}
                    </span>
                  </button>

                  <span className="w-px h-4 bg-white/10" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => {
                      engineRef.current?.closeOverlay();
                      setRealmsOpen(false);
                      setTimeModalOpen(false);
                      setAudioMenuOpen(false);
                      setJournalOpen((v) => {
                        const next = !v;
                        if (next) engineRef.current?.playBookOpen();
                        return next;
                      });
                    }}
                    className={`${iconBtnCls} ${journalOpen ? activeNavBtn : ''}`}
                    title="Open Akashic Journal (J)"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Journal</span>
                  </button>

                  <span className="w-px h-4 bg-white/10" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => {
                      setRealmsOpen(false);
                      setJournalOpen(false);
                      setTimeModalOpen(false);
                      setAudioMenuOpen((v) => !v);
                    }}
                    className={`${iconBtnCls} font-mono-tech ${audioMenuOpen ? activeNavBtn : ''}`}
                    title="Audio Studio & Frequency Tuning"
                  >
                    <Sliders className={`w-3.5 h-3.5 ${accentText}`} />
                    <span className="hidden md:inline">{snap.musicFrequency} Hz</span>
                  </button>

                  <span className="w-px h-4 bg-white/10" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => engineRef.current?.toggleMute()}
                    className="p-2 text-white/80 hover:text-white hover:bg-white/6 transition-colors cursor-pointer"
                    aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
                    title={snap.muted ? 'Unmute (M)' : 'Mute (M)'}
                  >
                    {snap.muted ? (
                      <VolumeX className="w-3.5 h-3.5 text-[#f29b9b]" />
                    ) : (
                      <Volume2 className={`w-3.5 h-3.5 ${accentText}`} />
                    )}
                  </button>

                  <span className="w-px h-4 bg-white/10" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => setHudVisible(false)}
                    className="p-2 text-white/70 hover:text-white hover:bg-white/6 transition-colors cursor-pointer"
                    aria-label="Hide HUD"
                    title="Zen / Hide HUD (H)"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                  </button>

                  <span className="w-px h-4 bg-white/10" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setJournalOpen(false);
                      setRealmsOpen(false);
                      setTimeModalOpen(false);
                      setAudioMenuOpen(false);
                      setFinaleDismissed(false);
                      engineRef.current?.resetToTitle();
                    }}
                    className="p-2 text-white/70 hover:text-white hover:bg-white/6 transition-colors cursor-pointer"
                    aria-label="Return to title screen"
                    title="Return to title"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Unified Settings, Graphics & Audio Studio Popover */}
                {audioMenuOpen && (
                  <div
                    className={`absolute right-0 top-12 w-80 max-h-[80vh] overflow-y-auto rounded-xl p-5 animate-gentle-in z-40 ${cardSurface}`}
                  >
                    <div className="flex items-start justify-between pb-3 mb-4 border-b border-white/10">
                      <div>
                        <div className={`font-mono-tech text-[10px] tracking-[0.18em] uppercase ${accentText}`}>
                          Performance &amp; Controls
                        </div>
                        <div className="font-display text-xl font-medium text-[#faf6ee] leading-tight mt-0.5">
                          Settings &amp; Graphics
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAudioMenuOpen(false)}
                        className="p-1 rounded-md text-white/60 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                        aria-label="Close settings"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Graphics Quality Presets */}
                    <div className="mb-4">
                      <div className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-white/55 mb-2">
                        Graphics Quality
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(['low', 'medium', 'high', 'cinematic'] as GraphicsQuality[]).map((q) => {
                          const active = settings.graphicsQuality === q;
                          return (
                            <button
                              key={q}
                              type="button"
                              onClick={() => updateSettings({ graphicsQuality: q })}
                              className={`px-1.5 py-1.5 rounded-md border font-mono-tech text-[10px] capitalize transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#e8cf9b] bg-[#e8cf9b] text-[#0d1016] font-semibold'
                                  : 'border-white/12 bg-white/4 text-white/80 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              {q}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="space-y-3 mb-4 pb-4 border-b border-white/10">
                      <label className="block">
                        <div className="flex justify-between text-[11px] tracking-[0.04em] text-white/80 mb-1.5">
                          <span>Look Sensitivity</span>
                          <span className={`font-mono-tech ${accentText}`}>{settings.lookSensitivity.toFixed(1)}×</span>
                        </div>
                        <input
                          type="range"
                          min={40}
                          max={220}
                          value={Math.round(settings.lookSensitivity * 100)}
                          onChange={(e) => updateSettings({ lookSensitivity: Number(e.target.value) / 100 })}
                          className="studio-range w-full cursor-pointer"
                        />
                      </label>

                      <label className="block">
                        <div className="flex justify-between text-[11px] tracking-[0.04em] text-white/80 mb-1.5">
                          <span>Joystick Size</span>
                          <span className={`font-mono-tech ${accentText}`}>{Math.round(settings.joystickSize * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={80}
                          max={135}
                          value={Math.round(settings.joystickSize * 100)}
                          onChange={(e) => updateSettings({ joystickSize: Number(e.target.value) / 100 })}
                          className="studio-range w-full cursor-pointer"
                        />
                      </label>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] tracking-[0.04em] text-white/80">Invert Y Look</span>
                        <button
                          type="button"
                          onClick={() => updateSettings({ invertY: !settings.invertY })}
                          className={`px-3 py-1 rounded-md border font-mono-tech text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                            settings.invertY
                              ? `${accentBorder} bg-white/8 ${accentText}`
                              : 'border-white/14 bg-transparent text-white/55 hover:text-white/85'
                          }`}
                        >
                          {settings.invertY ? 'On' : 'Off'}
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-[11px] tracking-[0.04em] text-white/80">Left-Handed Controls</span>
                        <button
                          type="button"
                          onClick={() => updateSettings({ leftHandedControls: !settings.leftHandedControls })}
                          className={`px-3 py-1 rounded-md border font-mono-tech text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                            settings.leftHandedControls
                              ? `${accentBorder} bg-white/8 ${accentText}`
                              : 'border-white/14 bg-transparent text-white/55 hover:text-white/85'
                          }`}
                        >
                          {settings.leftHandedControls ? 'On' : 'Off'}
                        </button>
                      </div>
                    </div>

                    {/* Frequency & Audio */}
                    <div className="mb-4">
                      <div className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-white/55 mb-2">
                        Tuning Reference
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {FREQUENCY_PRESETS.map((preset) => {
                          const active = snap.musicFrequency === preset.hz;
                          return (
                            <button
                              key={preset.hz}
                              type="button"
                              onClick={() => engineRef.current?.setMusicFrequency(preset.hz)}
                              className={`px-2 py-1.5 rounded-md border font-mono-tech text-[11px] transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#e8cf9b] bg-[#e8cf9b] text-[#0d1016] font-medium'
                                  : 'border-white/12 bg-white/4 text-white/80 hover:bg-white/10 hover:text-white'
                              }`}
                              title={preset.label}
                            >
                              {preset.hz}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-3 mb-4">
                      <label className="block">
                        <div className="flex justify-between text-[11px] tracking-[0.04em] text-white/80 mb-1.5">
                          <span>Ambient Music</span>
                          <span className={`font-mono-tech ${accentText}`}>{Math.round(snap.musicVolume * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(snap.musicVolume * 100)}
                          onChange={(e) =>
                            engineRef.current?.setAudioVolumes(Number(e.target.value) / 100, snap.sfxVolume)
                          }
                          className="studio-range w-full cursor-pointer"
                        />
                      </label>

                      <label className="block">
                        <div className="flex justify-between text-[11px] tracking-[0.04em] text-white/80 mb-1.5">
                          <span>World &amp; Foley</span>
                          <span className={`font-mono-tech ${accentText}`}>{Math.round(snap.sfxVolume * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={Math.round(snap.sfxVolume * 100)}
                          onChange={(e) =>
                            engineRef.current?.setAudioVolumes(snap.musicVolume, Number(e.target.value) / 100)
                          }
                          className="studio-range w-full cursor-pointer"
                        />
                      </label>
                    </div>

                    <div className="flex items-center justify-between pt-3 mb-3 border-t border-white/10">
                      <span className="text-[11px] tracking-[0.04em] text-white/80">Auto-Speak Voices</span>
                      <button
                        type="button"
                        onClick={() => setVoiceEnabled((v) => !v)}
                        className={`px-3 py-1 rounded-md border font-mono-tech text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                          voiceEnabled
                            ? `${accentBorder} bg-white/8 ${accentText}`
                            : 'border-white/14 bg-transparent text-white/55 hover:text-white/85'
                        }`}
                      >
                        {voiceEnabled ? 'On' : 'Off'}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => performSave(true)}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-[#e8cf9b]/45 bg-[#e8cf9b]/10 text-[#f3dfb6] font-mono-tech text-[10px] uppercase tracking-[0.14em] hover:bg-[#e8cf9b]/20 transition-colors cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Game</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAudioMenuOpen(false);
                          setHowToPlayOpen(true);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-white/15 bg-white/5 text-white/80 font-mono-tech text-[10px] uppercase tracking-[0.12em] hover:bg-white/10 transition-colors cursor-pointer"
                        title="How to Play"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Help</span>
                      </button>
                    </div>
                    {saveNotice && (
                      <div className="mt-2 text-center font-mono-tech text-[10px] tracking-[0.1em] uppercase text-[#e8cf9b]">
                        {saveNotice}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CHRONOS TIME MACHINE MODAL */}
          {timeModalOpen && (
            <div
              className={`pointer-events-auto self-center w-full max-w-lg max-h-[82vh] overflow-y-auto rounded-xl animate-gentle-in ${cardSurface}`}
            >
              <ArtworkFrame
                src={SHOWCASE_BANNERS.chronosGateHero}
                alt="Chronos Harmonic Gate Portal"
                variant="banner"
                scrim
                className="h-32 sm:h-36 w-full border-b border-white/10 flex items-end"
              >
                <div className="relative z-10 w-full px-6 py-4 flex items-end justify-between gap-4">
                  <div>
                    <div className={`font-mono-tech text-[10px] tracking-[0.2em] uppercase ${accentText} flex items-center gap-1.5 mb-1`}>
                      <Clock className="w-3 h-3" />
                      <span>Chronos Harmonic Gate</span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[0.02em] text-[#faf6ee] leading-none">
                      Travel to Any Year
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTimeModalOpen(false)}
                    className="p-1.5 rounded-md bg-black/45 border border-white/15 text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                    aria-label="Close time machine"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </ArtworkFrame>
              <div className="p-6 sm:p-7 pt-5">

              <p className="text-[13px] font-normal text-white/75 leading-relaxed mb-5">
                Dial any year across antiquity, golden ages, or the distant future—and optionally name someone you wish
                to meet face-to-face by the Chronos Gate.
              </p>

              <form onSubmit={(e) => handleTimeJump(e)} className="space-y-5">
                <div>
                  <label className={`block font-mono-tech text-[10px] uppercase tracking-[0.16em] ${accentText} mb-2`}>
                    Target Year or Era
                  </label>
                  <input
                    type="text"
                    value={timeYearInput}
                    onChange={(e) => setTimeYearInput(e.target.value)}
                    placeholder="e.g. 3000 BC, 1492, 1901, 1947, 2099"
                    disabled={timeLoading}
                    className="w-full bg-white/5 border border-white/16 rounded-md px-3.5 py-2.5 text-sm font-normal text-white outline-none focus:border-[#e8cf9b]/70 placeholder:text-white/35 transition-colors"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {ERA_PRESETS.map((preset) => (
                      <button
                        key={preset.year}
                        type="button"
                        disabled={timeLoading}
                        onClick={() => setTimeYearInput(preset.year)}
                        className={`px-2.5 py-1 rounded-md border text-[11px] font-mono-tech transition-colors cursor-pointer ${
                          timeYearInput.trim() === preset.year
                            ? 'border-[#e8cf9b]/70 bg-[#e8cf9b]/14 text-[#e8cf9b]'
                            : 'border-white/10 bg-white/3 text-white/70 hover:bg-white/8 hover:text-white'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className={`block font-mono-tech text-[10px] uppercase tracking-[0.16em] ${accentText} mb-2`}>
                    Person to Meet (Optional)
                  </label>
                  <input
                    type="text"
                    value={timePersonInput}
                    onChange={(e) => setTimePersonInput(e.target.value)}
                    placeholder="Leave blank for an authentic witness, or name a figure"
                    disabled={timeLoading}
                    className="w-full bg-white/5 border border-white/16 rounded-md px-3.5 py-2.5 text-sm font-normal text-white outline-none focus:border-[#e8cf9b]/70 placeholder:text-white/35 transition-colors"
                  />
                </div>

                {timeError && (
                  <div className="text-xs text-[#f5b4b4] border border-[#f5b4b4]/35 bg-[#3b1515]/40 rounded-md px-3.5 py-2.5">
                    {timeError}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                  {snap.summonedGuest ? (
                    <button
                      type="button"
                      onClick={() => {
                        setTimeModalOpen(false);
                        engineRef.current?.reopenTimeGuest();
                      }}
                      className={`text-xs ${accentText} hover:underline cursor-pointer`}
                    >
                      Return to {snap.summonedGuest.name} ({snap.summonedGuest.yearLabel})
                    </button>
                  ) : (
                    <span className="text-[11px] text-white/45">Voice greets you upon arrival</span>
                  )}

                  <button
                    type="submit"
                    disabled={timeLoading || !timeYearInput.trim()}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md border border-[#e8cf9b] bg-[#e8cf9b] text-[#0d1016] text-[11px] font-medium uppercase tracking-[0.16em] hover:bg-[#f4e2bc] disabled:opacity-45 cursor-pointer transition-colors"
                  >
                    {timeLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Tuning Gate…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Jump Through Time</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
              </div>
            </div>
          )}

          {/* Realms Passage Overlay */}
          {realmsOpen && (
            <div
              className={`pointer-events-auto self-center w-full max-w-lg max-h-[76vh] overflow-y-auto rounded-xl p-6 sm:p-7 my-auto animate-gentle-in ${cardSurface}`}
            >
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10 mb-3">
                <div>
                  <div className={`font-mono-tech text-[10px] tracking-[0.2em] uppercase ${accentText} mb-1.5`}>
                    Eight Connected Layers
                  </div>
                  <h2 className="font-display text-3xl font-medium tracking-[0.02em] text-[#faf6ee] leading-tight">
                    Travel Between Realms
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setRealmsOpen(false)}
                  className="p-1.5 rounded-md text-white/65 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                  aria-label="Close realms menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="divide-y divide-white/8">
                {REALM_ORDER.map((id: RealmLayer) => {
                  const r = REALM_META[id];
                  const active = snap.realm === id;
                  const countVoices = CHARACTERS.filter((c) => c.realm === id).length;
                  const countTreasures = ARTIFACTS.filter((a) => a.realm === id).length;
                  const countTech = TECH_STATIONS.filter((t) => t.realm === id).length;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setRealmsOpen(false);
                        if (!active) engineRef.current?.travelToRealm(id);
                      }}
                      className={`w-full text-left flex items-center justify-between gap-3.5 px-2.5 py-3 transition-colors cursor-pointer rounded-md ${
                        active ? 'bg-white/8' : 'hover:bg-white/4'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <ArtworkFrame
                          src={getRealmShowcaseUrl(id)}
                          alt={r.name}
                          variant="thumbnail"
                          className={`w-20 h-13 sm:w-24 sm:h-14 rounded-lg border shrink-0 ${
                            active ? 'border-[#e8cf9b]/80 ring-1 ring-[#e8cf9b]/40' : 'border-white/15'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="font-display text-lg sm:text-xl font-medium tracking-[0.02em] flex items-center gap-2 text-[#faf6ee]">
                            <span className="truncate">{r.name}</span>
                            {active && (
                              <span className={`font-mono-tech text-[9px] uppercase tracking-[0.18em] ${accentText} shrink-0`}>
                                Current
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-normal text-white/62 mt-0.5 truncate">{r.subtitle}</div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 flex items-center gap-2.5">
                        <span className="font-mono-tech text-[10px] tracking-[0.06em] text-white/55">
                          {countVoices}V · {countTreasures}A{countTech > 0 ? ` · ${countTech}T` : ''}
                        </span>
                        <ChevronRight className={`w-4 h-4 ${active ? accentText : 'text-white/35'}`} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tabbed Akashic Journal Modal Overlay */}
          {journalOpen && (
            <div
              className={`pointer-events-auto self-center w-full max-w-2xl max-h-[76vh] flex flex-col rounded-xl p-6 sm:p-7 my-auto animate-gentle-in ${cardSurface}`}
            >
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <div className={`font-mono-tech text-[10px] tracking-[0.2em] uppercase ${accentText} mb-1.5`}>
                    Living Memory Hall
                  </div>
                  <h2 className="font-display text-3xl font-medium tracking-[0.02em] text-[#faf6ee] leading-tight">
                    Akashic Journal
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setJournalOpen(false)}
                  className="p-1.5 rounded-md text-white/65 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                  aria-label="Close journal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Minimal Underline Tabs */}
              <div className="flex items-center gap-5 border-b border-white/10 text-xs font-medium tracking-[0.06em] mt-3 mb-5 overflow-x-auto">
                {(
                  [
                    { id: 'voices', label: 'Voices', count: `${metCount}/${TOTAL_VOICES}` },
                    { id: 'tech', label: 'Ancient Tech', count: `${masteredTechCount}/${TOTAL_TECH}` },
                    { id: 'scrolls', label: 'Scrolls', count: `${savedScrolls.length}` },
                    { id: 'artifacts', label: 'Artifacts', count: `${artifactCount}/${TOTAL_ARTIFACTS}` },
                    { id: 'records', label: 'Records', count: `${recordCount}/${TOTAL_RECORDS}` },
                    { id: 'archives', label: 'World Archive', count: 'NEW' },
                    { id: 'tap-in', label: 'Tap In', count: 'AI' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setJournalTab(tab.id)}
                    className={`pb-3 border-b-2 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                      journalTab === tab.id
                        ? `border-[#e8cf9b] text-[#ffffff] font-semibold`
                        : 'border-transparent text-white/60 hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="font-mono-tech text-[10px] opacity-75">{tab.count}</span>
                  </button>
                ))}
              </div>

              <div className="overflow-y-auto pr-1 flex-1 space-y-4">
                {journalTab === 'tech' && (
                  <div className="divide-y divide-white/10">
                    {TECH_STATIONS.map((st) => {
                      const discovered = snap.discoveredTechIds.includes(st.id);
                      const mastered = snap.masteredTechIds.includes(st.id);
                      const sameRealm = snap.realm === st.realm;
                      const currentHz = snap.techFrequencies[st.id] ?? st.defaultHz;
                      return (
                        <div key={st.id} className="py-4 first:pt-0 space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              <ArtworkFrame
                                src={getTechStationImageUrl(st)}
                                alt={st.name}
                                variant="thumbnail"
                                className="w-14 h-14 rounded-lg border border-white/15 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-display text-lg font-semibold text-[#faf6ee]">
                                    {st.name}
                                  </span>
                                  {mastered ? (
                                    <span className="inline-flex items-center gap-1 font-mono-tech text-[9px] uppercase tracking-[0.12em] text-[#5eead4]">
                                      <CheckCircle2 className="w-3 h-3" /> Mastered
                                    </span>
                                  ) : discovered ? (
                                    <span className="font-mono-tech text-[9px] uppercase tracking-[0.12em] text-[#f0d9a8]">
                                      Discovered · {currentHz} Hz
                                    </span>
                                  ) : (
                                    <span className="font-mono-tech text-[9px] uppercase tracking-[0.12em] text-white/45">
                                      Unvisited
                                    </span>
                                  )}
                                </div>
                                <div className={`font-mono-tech text-[10px] uppercase tracking-[0.1em] ${accentText} mt-0.5`}>
                                  {REALM_META[st.realm].name} · {st.category} · Target {st.masteryHz} Hz
                                </div>
                              </div>
                            </div>
                            {sameRealm ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setJournalOpen(false);
                                  engineRef.current?.learnTechWithMentor(st.id);
                                }}
                                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border ${accentBorder} bg-white/6 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#faf6ee] hover:bg-[#e8cf9b] hover:text-[#0b0e14] transition-colors cursor-pointer`}
                              >
                                <GraduationCap className="w-3.5 h-3.5" />
                                <span>Ask {st.mentorName.split(' ')[0]}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setJournalOpen(false);
                                  engineRef.current?.travelToRealm(st.realm);
                                }}
                                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/15 bg-white/4 text-[10px] font-medium uppercase tracking-[0.1em] text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                              >
                                <span>Visit Realm</span>
                                <ChevronRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                          <p className="text-[13px] font-normal text-white/82 leading-relaxed">
                            {st.description}
                          </p>
                          <div className="pt-1 text-xs text-white/70 space-y-1">
                            {st.howToUseSteps.map((step, idx) => (
                              <div key={idx} className="flex items-start gap-2">
                                <span className={`font-mono-tech text-[10px] ${accentText} shrink-0 mt-0.5`}>
                                  0{idx + 1}
                                </span>
                                <span>{step}</span>
                              </div>
                            ))}
                          </div>
                          <div className="text-[11px] font-medium text-white/60 pt-1">
                            Mentor: <span className="text-[#faf6ee]">{st.mentorName}</span> ({st.mentorRole})
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {journalTab === 'voices' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                    {CHARACTERS.map((ch) => {
                      const met = snap.metIds.includes(ch.id);
                      return (
                        <div key={ch.id} className={`pb-3.5 border-b border-white/8 flex items-start gap-3 ${met ? '' : 'opacity-55'}`}>
                          <ArtworkFrame
                            src={getCharacterPortraitUrl(ch)}
                            alt={met ? ch.name : 'Undiscovered Voice'}
                            variant="portrait"
                            className={`w-12 h-12 rounded-lg border shrink-0 ${
                              met ? 'border-[#e8cf9b]/45' : 'border-white/10 grayscale'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-display text-lg font-medium text-[#faf6ee] truncate">
                                {met ? ch.name : 'Undiscovered Voice'}
                              </span>
                              <span className={`font-mono-tech text-[10px] ${accentText} shrink-0`}>
                                {REALM_META[ch.realm].name}
                              </span>
                            </div>
                            <div className="font-mono-tech text-[10px] uppercase tracking-[0.08em] text-white/50 mt-0.5 truncate">
                              {ch.role}
                            </div>
                            {met && (
                              <p className="text-xs font-normal leading-relaxed text-white/78 mt-1.5">{ch.journalSummary}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {journalTab === 'scrolls' && (
                  <div className="divide-y divide-white/8">
                    {savedScrolls.length === 0 ? (
                      <p className="text-sm font-normal text-white/60 py-8 text-center">
                        Approach any library lectern across the eight realms to draw an original manuscript.
                      </p>
                    ) : (
                      savedScrolls.map((sc) => (
                        <div key={sc.id} className="py-3.5 first:pt-0">
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="font-display text-xl font-medium text-[#faf6ee]">{sc.title}</span>
                            <span className={`font-mono-tech text-[10px] ${accentText} whitespace-nowrap`}>
                              {sc.realmName} · {sc.frequencyHz} Hz
                            </span>
                          </div>
                          <p className="text-[13px] font-normal leading-relaxed text-white/80 mt-1.5">{sc.content}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {journalTab === 'artifacts' && (
                  <div className="divide-y divide-white/8">
                    {ARTIFACTS.map((art) => {
                      const found = snap.artifactIds.includes(art.id);
                      return (
                        <div key={art.id} className={`py-3.5 first:pt-0 flex items-start gap-3.5 ${found ? '' : 'opacity-55'}`}>
                          <ArtworkFrame
                            src={getArtifactImageUrl(art)}
                            alt={found ? art.title : 'Uninspected Artifact'}
                            variant="thumbnail"
                            className={`w-14 h-14 rounded-lg border shrink-0 ${
                              found ? 'border-[#e8cf9b]/40' : 'border-white/10 grayscale'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="font-display text-xl font-medium text-[#faf6ee] truncate">
                                {found ? art.title : 'Uninspected Artifact'}
                              </span>
                              <span className={`font-mono-tech text-[10px] ${accentText} whitespace-nowrap shrink-0`}>
                                {REALM_META[art.realm].name} · {art.frequencyHz} Hz
                              </span>
                            </div>
                            <div className="font-mono-tech text-[10px] uppercase tracking-[0.08em] text-white/50 mt-0.5">
                              {artifactKindLabel(art.kind)}
                            </div>
                            {found && (
                              <p className="text-[13px] font-normal leading-relaxed text-white/80 mt-1.5">
                                {art.description}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {journalTab === 'archives' && <WorldArchive onSummonGuest={(year, person) => { setJournalOpen(false); void handleTimeJump(undefined, year, person); }} />}

                {journalTab === 'tap-in' && <TapIn onSummonGuest={(year, person) => { setJournalOpen(false); void handleTimeJump(undefined, year, person); }} />}

                {journalTab === 'records' && (
                  <div className="divide-y divide-white/8">
                    {DISCOVERY_NODES.map((node) => {
                      const unlocked = snap.discoveredIds.includes(node.id);
                      return (
                        <div key={node.id} className={`py-3.5 first:pt-0 flex items-start gap-3.5 ${unlocked ? '' : 'opacity-55'}`}>
                          <ArtworkFrame
                            src={getDiscoveryNodeImageUrl(node)}
                            alt={unlocked ? node.title : 'Unawakened Resonance'}
                            variant="thumbnail"
                            className={`w-14 h-14 rounded-lg border shrink-0 ${
                              unlocked ? 'border-[#e8cf9b]/40' : 'border-white/10 grayscale'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="font-display text-xl font-medium text-[#faf6ee] truncate">
                                {unlocked ? node.title : 'Unawakened Resonance'}
                              </span>
                              <span className={`font-mono-tech text-[10px] ${accentText} whitespace-nowrap shrink-0`}>
                                {node.theme} · {node.frequencyHz} Hz
                              </span>
                            </div>
                            {unlocked && (
                              <p className="text-[13px] font-normal leading-relaxed text-white/80 mt-1.5">{node.insight}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Bottom Area */}
          <div className="flex flex-col items-center justify-end gap-3">
            {/* Live AI Character or Time Machine Guest Dialogue Card */}
            {!journalOpen && !realmsOpen && !timeModalOpen && (snap.activeCharacter || snap.activeTimeGuest) && (
              <div className={`pointer-events-auto w-full max-w-xl rounded-xl p-5 sm:p-6 animate-gentle-in ${cardSurface}`}>
                {(() => {
                  const ch = snap.activeCharacter;
                  const guest = snap.activeTimeGuest;
                  const displayName = ch ? ch.name : guest!.name;
                  const displayRole = ch ? ch.role : `${guest!.role} · ${guest!.yearLabel}`;
                  const suggestions = ch ? ch.choices.map((c) => c.label) : guest!.suggestions;

                  return (
                    <>
                      <div className="flex items-start justify-between gap-4 pb-3.5 mb-4 border-b border-white/10">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <ArtworkFrame
                            src={ch ? getCharacterPortraitUrl(ch) : getTimeGuestPortraitUrl(guest!)}
                            alt={displayName}
                            variant="portrait"
                            className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border border-[#e8cf9b]/45 shadow-lg shrink-0"
                          />
                          <div className="min-w-0">
                            <div
                              className={`font-mono-tech text-[10px] tracking-[0.18em] uppercase ${accentText} mb-1 flex items-center gap-1.5`}
                            >
                              {guest ? <Clock className="w-3 h-3 shrink-0" /> : <Sparkles className="w-3 h-3 shrink-0" />}
                              <span className="truncate">{displayRole}</span>
                            </div>
                            <h2 className="font-display text-2xl sm:text-3xl font-medium leading-none tracking-[0.02em] text-[#faf6ee] truncate">
                              {displayName}
                            </h2>
                            {guest && (
                              <div className="text-xs font-normal text-[#92e2ec]/85 mt-1 truncate">{guest.eraAtmosphere}</div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (!speechSupported) {
                                setChatError('Speech recognition is not supported in this browser. Please type below.');
                                return;
                              }
                              setHandsFree((v) => !v);
                            }}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border font-mono-tech text-[10px] uppercase tracking-[0.1em] cursor-pointer transition-colors ${
                              handsFree
                                ? 'border-[#5eead4]/60 bg-[#0d3b38]/55 text-[#99f6e4]'
                                : 'border-white/14 bg-white/4 text-white/75 hover:border-white/30 hover:text-white'
                            }`}
                            title="Toggle Hands-Free Live Voice Chat (V)"
                          >
                            {handsFree ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
                            <span className="hidden sm:inline">{handsFree ? 'Voice ON' : 'Voice'}</span>
                          </button>

                          {speaking ? (
                            <button
                              type="button"
                              onClick={stopSpeaking}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border ${accentBorder} bg-white/8 font-mono-tech text-[10px] uppercase tracking-[0.1em] ${accentText} hover:bg-white/14 cursor-pointer transition-colors`}
                              title="Stop speaking"
                            >
                              <Square className="w-2.5 h-2.5 fill-current" />
                              <span>Stop</span>
                            </button>
                          ) : (
                            lastSpokenRef.current && (
                              <button
                                type="button"
                                onClick={() => {
                                  const last = lastSpokenRef.current;
                                  if (last) void speakResponse(last.text, last.voice, last.style, true);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-white/14 bg-white/4 font-mono-tech text-[10px] uppercase tracking-[0.1em] text-white/75 hover:border-white/30 hover:text-white cursor-pointer transition-colors"
                                title="Hear last response aloud"
                              >
                                <Volume2 className="w-3 h-3" />
                                <span>Speak</span>
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              stopSpeaking();
                              setHandsFree(false);
                              engineRef.current?.closeOverlay();
                            }}
                            className="p-1.5 rounded-md text-white/60 hover:text-white hover:bg-white/8 transition-colors cursor-pointer"
                            aria-label="Close dialogue"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Conversation transcript */}
                      <div ref={chatScrollRef} className="max-h-56 overflow-y-auto space-y-3.5 pr-1 mb-4 select-text">
                        {activeMessages.map((msg, i) => (
                          <div key={i} className="space-y-1.5">
                            <div
                              className={`text-[14.5px] leading-[1.68] ${
                                msg.role === 'user'
                                  ? `text-right ${accentText} italic font-normal`
                                  : 'text-left text-[#f0ebe1] font-normal'
                              }`}
                            >
                              {msg.role === 'user' ? `“${msg.text}”` : msg.text}
                            </div>
                            {msg.role === 'model' && msg.citations && msg.citations.length > 0 && (
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px]">
                                <span className="inline-flex items-center gap-1 font-mono-tech text-[9px] text-[#7dd8e6]/80 uppercase tracking-[0.14em]">
                                  <Globe className="w-2.5 h-2.5" /> Sources
                                </span>
                                {msg.citations.slice(0, 3).map((cit, cIdx) => (
                                  <a
                                    key={cIdx}
                                    href={cit.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-[#b8e8ef] hover:text-white border-b border-[#7dd8e6]/30 hover:border-[#7dd8e6] transition-colors pb-px"
                                  >
                                    <span className="max-w-[140px] truncate">{cit.title || 'Source'}</span>
                                    <ExternalLink className="w-2.5 h-2.5 opacity-65" />
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}

                        {/* Calm static hands-free listening line */}
                        {handsFree && (
                          <div className="rounded-md border border-[#5eead4]/30 bg-[#0d2a29]/45 px-3.5 py-2 text-xs flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 text-[#99f6e4] font-normal overflow-hidden">
                              <Mic className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                {speaking
                                  ? `${displayName} is speaking`
                                  : interimText
                                    ? `Hearing: “${interimText}”`
                                    : 'Listening · Speak naturally'}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setHandsFree(false)}
                              className="font-mono-tech text-[10px] uppercase tracking-[0.1em] text-[#99f6e4]/80 hover:text-white underline cursor-pointer shrink-0"
                            >
                              Pause
                            </button>
                          </div>
                        )}

                        {(greetLoading || chatLoading) && (
                          <div className="flex items-center gap-2 text-xs font-normal text-white/65 py-1">
                            <Loader2 className={`w-3.5 h-3.5 animate-spin ${accentText}`} />
                            <span>
                              {greetLoading
                                ? `${displayName} turns to greet you…`
                                : 'Consulting memory & live web…'}
                            </span>
                          </div>
                        )}
                        {chatError && (
                          <div className="text-xs text-[#f5b4b4] border border-[#f5b4b4]/35 bg-[#3b1515]/40 rounded-md px-3 py-2 flex items-center justify-between gap-3">
                            <span>{chatError}</span>
                            {activeMessages.length === 0 && !greetLoading && ch && (
                              <button
                                type="button"
                                onClick={() => fetchCharacterGreeting(ch)}
                                className="underline shrink-0 cursor-pointer"
                              >
                                Retry
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Quick suggested questions */}
                      {suggestions.length > 0 &&
                        activeMessages.length <= 1 &&
                        !chatLoading &&
                        !greetLoading && (
                          <div className="flex flex-col sm:flex-row gap-2 mb-3.5">
                            {suggestions.map((label) => (
                              <button
                                key={label}
                                type="button"
                                onClick={() => sendCharacterMessage(label)}
                                className="text-left px-3 py-2 rounded-md border border-white/12 bg-white/3 text-xs font-normal text-white/85 leading-snug hover:bg-white/8 hover:border-white/25 hover:text-white transition-colors cursor-pointer flex-1"
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        )}

                      {/* Real-time AI prompt input */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          sendCharacterMessage(chatInput);
                        }}
                        className="flex items-center gap-2 pt-3 border-t border-white/10"
                      >
                        <input
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder={`Ask ${displayName} anything…`}
                          disabled={chatLoading || greetLoading}
                          className="flex-1 bg-white/5 border border-white/14 rounded-md px-3.5 py-2 text-sm font-normal text-white outline-none focus:border-[#e8cf9b]/65 placeholder:text-white/35 transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!speechSupported) {
                              setChatError('Speech recognition is not supported in this browser.');
                              return;
                            }
                            setHandsFree((v) => !v);
                          }}
                          className={`p-2 rounded-md border transition-colors cursor-pointer ${
                            handsFree
                              ? 'border-[#5eead4]/60 bg-[#0d3b38]/55 text-[#99f6e4]'
                              : 'border-white/14 bg-white/4 text-white/70 hover:text-white hover:border-white/30'
                          }`}
                          title="Hands-Free Voice Mode (V)"
                          aria-label="Hands-free voice mode"
                        >
                          <Mic className="w-4 h-4" />
                        </button>
                        <button
                          type="submit"
                          disabled={chatLoading || greetLoading || !chatInput.trim()}
                          className={`p-2 rounded-md border ${accentBorder} bg-white/6 ${accentText} hover:bg-[#e8cf9b] hover:text-[#0d1016] disabled:opacity-35 cursor-pointer transition-colors`}
                          aria-label="Send message"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </form>
                    </>
                  );
                })()}
              </div>
            )}

            {/* Interactive Ancient Tech Workbench Card */}
            {!journalOpen &&
              !realmsOpen &&
              !timeModalOpen &&
              !snap.activeCharacter &&
              !snap.activeTimeGuest &&
              snap.activeTech && (
                <div
                  className={`pointer-events-auto w-full max-w-2xl max-h-[82vh] overflow-y-auto rounded-xl animate-gentle-in ${cardSurface}`}
                >
                  {(() => {
                    const tech = snap.activeTech;
                    const activeHz = snap.techFrequencies[tech.id] ?? tech.defaultHz;
                    const mastered = snap.masteredTechIds.includes(tech.id);
                    const power = snap.techPowerLevels[tech.id] ?? (mastered ? 1 : 0.3);
                    const powerPct = Math.round(Math.max(0, Math.min(1, power)) * 100);
                    const distHz = Math.abs(activeHz - tech.masteryHz);
                    const aligned = distHz <= 14;
                    const feedback = techFeedback?.stationId === tech.id ? techFeedback : null;

                    return (
                      <>
                        <ArtworkFrame
                          src={getTechStationImageUrl(tech)}
                          alt={tech.name}
                          variant="banner"
                          scrim
                          className="h-32 sm:h-36 w-full border-b border-white/10 flex items-end"
                        >
                          <div className="relative z-10 w-full px-5 sm:px-6 py-4 flex items-end justify-between gap-4">
                            <div>
                              <div
                                className={`font-mono-tech text-[10px] font-medium tracking-[0.18em] uppercase ${accentText} flex flex-wrap items-center gap-2 mb-1`}
                              >
                                <Cpu className="w-3.5 h-3.5" />
                                <span>{tech.category}</span>
                                <span aria-hidden="true" className="opacity-45">·</span>
                                {mastered ? (
                                  <span className="inline-flex items-center gap-1 text-[#5eead4]">
                                    <CheckCircle2 className="w-3 h-3" /> Mastered
                                  </span>
                                ) : (
                                  <span>Target {tech.masteryHz} Hz</span>
                                )}
                              </div>
                              <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-tight tracking-[0.04em] text-[#ffffff]">
                                {tech.name}
                              </h2>
                            </div>
                            <button
                              type="button"
                              onClick={() => engineRef.current?.closeOverlay()}
                              className="p-1.5 rounded-md bg-black/45 border border-white/15 text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                              aria-label="Close instrument console"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </ArtworkFrame>

                        <div className="p-5 sm:p-6 pt-4">
                        <p className="text-[13.5px] font-normal leading-relaxed text-[#ece6da] mb-4">
                          {tech.description}
                        </p>

                        {/* Live Frequency Dial & Resonance Output */}
                        <div className="rounded-lg border border-white/12 bg-white/4 p-4 mb-4 space-y-3">
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-white/75">
                              Harmonic Frequency Dial
                            </span>
                            <div className="flex items-baseline gap-2 font-mono-tech">
                              <span className={`text-lg font-semibold ${aligned || mastered ? 'text-[#5eead4]' : accentText}`}>
                                {activeHz} Hz
                              </span>
                              <span className="text-[11px] text-white/55">/ {tech.masteryHz} Hz</span>
                            </div>
                          </div>

                          <input
                            type="range"
                            min={396}
                            max={852}
                            step={1}
                            value={activeHz}
                            onChange={(e) => {
                              setTechFeedback(null);
                              engineRef.current?.setTechFrequencyLive(tech.id, Number(e.target.value));
                            }}
                            className="studio-range w-full cursor-pointer"
                            aria-label="Tune instrument frequency"
                          />

                          <div className="flex items-center justify-between gap-3 text-[11px] font-mono-tech">
                            <span className="text-white/65">
                              Resonance Output: <strong className="text-white">{powerPct}%</strong>
                            </span>
                            <span className={aligned || mastered ? 'text-[#5eead4]' : 'text-white/65'}>
                              {mastered
                                ? 'Harmonic Lock Active'
                                : aligned
                                  ? 'In Lock Range · Press Activate'
                                  : `Offset ${distHz} Hz`}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-200"
                              style={{
                                width: `${powerPct}%`,
                                background:
                                  aligned || mastered
                                    ? 'linear-gradient(90deg, #5eead4 0%, #f0d9a8 100%)'
                                    : 'linear-gradient(90deg, #89e3ee 0%, #e8cf9b 100%)',
                              }}
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                const res = engineRef.current?.activateTechStation(tech.id);
                                if (!res) return;
                                if (res.masteredNow) {
                                  setTechFeedback({
                                    stationId: tech.id,
                                    isMastery: true,
                                    text: `Mastery Unlocked — ${tech.masteryEffect}`,
                                  });
                                } else if (res.distanceHz === 0) {
                                  setTechFeedback({
                                    stationId: tech.id,
                                    isMastery: true,
                                    text: `Harmonic Beam Activated at ${tech.masteryHz} Hz.`,
                                  });
                                } else {
                                  setTechFeedback({
                                    stationId: tech.id,
                                    isMastery: false,
                                    text: `Charged, ${res.distanceHz} Hz off target. Slide closer to ${tech.masteryHz} Hz or consult ${tech.mentorName.split(' ')[0]}.`,
                                  });
                                }
                              }}
                              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-md font-body text-[11px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                                aligned || mastered
                                  ? 'bg-[#e8cf9b] text-[#090c12] hover:bg-[#fff0c8] border border-[#f5dfa9]'
                                  : 'bg-white/10 text-white hover:bg-white/18 border border-white/25'
                              }`}
                            >
                              <Zap className="w-3.5 h-3.5" />
                              <span>{mastered ? 'Pulse Beam' : 'Activate & Harmonize'}</span>
                            </button>

                            <span className="font-mono-tech text-[10px] text-white/55">
                              Lock window: ±14 Hz
                            </span>
                          </div>

                          {feedback && (
                            <div
                              className={`rounded-md px-3.5 py-2 text-xs font-medium border ${
                                feedback.isMastery
                                  ? 'border-[#5eead4]/50 bg-[#0d3533]/65 text-[#b5fbf0]'
                                  : 'border-[#e8cf9b]/40 bg-[#2a2314]/60 text-[#f5e3be]'
                              }`}
                            >
                              {feedback.text}
                            </div>
                          )}
                        </div>

                        {/* Preset Harmonic Modes */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
                          {tech.modes.map((mode) => {
                            const selected = activeHz === mode.hz;
                            return (
                              <button
                                key={mode.hz}
                                type="button"
                                onClick={() => {
                                  setTechFeedback(null);
                                  engineRef.current?.tuneTechStation(tech.id, mode.hz);
                                }}
                                className={`text-left px-3 py-2.5 rounded-md border transition-colors cursor-pointer ${
                                  selected
                                    ? `${accentBorder} bg-white/10`
                                    : 'border-white/12 bg-white/3 hover:bg-white/8 hover:border-white/25'
                                }`}
                              >
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="font-display text-sm font-semibold text-[#faf6ee] truncate">
                                    {mode.label}
                                  </span>
                                  <span className={`font-mono-tech text-[10px] font-medium ${accentText} shrink-0`}>
                                    {mode.hz}
                                  </span>
                                </div>
                                <p className="text-[11px] font-normal text-white/70 mt-1 leading-snug">{mode.effect}</p>
                              </button>
                            );
                          })}
                        </div>

                        {/* How to Use + Dedicated Mentor Lesson */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/12">
                          <div>
                            <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-white/65 mb-2">
                              How to Operate
                            </div>
                            <ol className="space-y-1.5 text-xs font-normal text-[#e5dfd3]">
                              {tech.howToUseSteps.map((step, idx) => (
                                <li key={idx} className="flex items-start gap-2 leading-snug">
                                  <span className={`font-mono-tech text-[10px] font-semibold ${accentText} shrink-0 mt-0.5`}>
                                    0{idx + 1}
                                  </span>
                                  <span>{step}</span>
                                </li>
                              ))}
                            </ol>
                          </div>

                          <div className="rounded-lg border border-white/12 bg-white/4 p-3.5 flex flex-col justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <ArtworkFrame
                                src={getCharacterPortraitUrl({ id: tech.mentorId, name: tech.mentorName, role: tech.mentorRole })}
                                alt={tech.mentorName}
                                variant="portrait"
                                className="w-11 h-11 rounded-lg border border-[#e8cf9b]/40 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#e8cf9b] mb-0.5">
                                  Instrument Mentor
                                </div>
                                <div className="font-display text-base font-semibold text-[#ffffff] truncate">
                                  {tech.mentorName}
                                </div>
                                <div className="text-[11px] font-normal text-white/70 truncate">{tech.mentorRole}</div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => engineRef.current?.learnTechWithMentor(tech.id)}
                              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md border border-[#e8cf9b]/60 bg-[#e8cf9b]/14 text-[#f7e5be] text-[11px] font-semibold uppercase tracking-[0.1em] hover:bg-[#e8cf9b] hover:text-[#0b0e14] transition-colors cursor-pointer"
                            >
                              <GraduationCap className="w-3.5 h-3.5" />
                              <span>Learn from {tech.mentorName.split(' ')[0]}</span>
                            </button>
                          </div>
                        </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}

            {/* Wall Mural, Stele Carving & Hidden Treasure Inspection Card */}
            {!journalOpen &&
              !realmsOpen &&
              !timeModalOpen &&
              !snap.activeCharacter &&
              !snap.activeTimeGuest &&
              !snap.activeTech &&
              snap.activeArtifact && (
                <div
                  className={`pointer-events-auto w-full max-w-lg max-h-[82vh] overflow-y-auto rounded-xl animate-gentle-in ${cardSurface}`}
                >
                  <ArtworkFrame
                    src={getArtifactImageUrl(snap.activeArtifact)}
                    alt={snap.activeArtifact.title}
                    variant="banner"
                    scrim
                    className="h-36 sm:h-40 w-full border-b border-white/10 flex items-end"
                  >
                    <div className="relative z-10 w-full px-5 sm:px-6 py-4 flex items-end justify-between gap-4">
                      <div className="min-w-0">
                        <div
                          className={`font-mono-tech text-[10px] tracking-[0.18em] uppercase ${accentText} flex items-center gap-1.5 mb-1`}
                        >
                          <Gem className="w-3 h-3 shrink-0" />
                          <span>{artifactKindLabel(snap.activeArtifact.kind)}</span>
                          <span aria-hidden="true" className="opacity-45">·</span>
                          <span>{snap.activeArtifact.frequencyHz} Hz</span>
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl font-medium leading-tight tracking-[0.02em] text-[#faf6ee]">
                          {snap.activeArtifact.title}
                        </h2>
                        <div className="text-xs font-normal text-white/70 mt-0.5 truncate">{snap.activeArtifact.subtitle}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => engineRef.current?.closeOverlay()}
                        className="p-1.5 rounded-md bg-black/45 border border-white/15 text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
                        aria-label="Close inspection"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </ArtworkFrame>
                  <div className="p-5 sm:p-6 pt-4">
                    <p className="text-[14px] font-normal leading-[1.7] text-[#ebe5d9] mb-4 select-text">
                      {snap.activeArtifact.description}
                    </p>
                    <div className={`font-display italic text-lg ${accentText} pt-3 border-t border-white/10 select-text`}>
                      “{snap.activeArtifact.wisdom}”
                    </div>
                  </div>
                </div>
              )}

            {/* Massive Library Scroll Reader Card */}
            {!journalOpen &&
              !realmsOpen &&
              !timeModalOpen &&
              !snap.activeCharacter &&
              !snap.activeTimeGuest &&
              !snap.activeTech &&
              !snap.activeArtifact &&
              snap.activeLectern && (
                <div
                  className={`pointer-events-auto w-full max-w-xl max-h-[82vh] overflow-y-auto rounded-xl animate-gentle-in ${cardSurface}`}
                >
                  <ArtworkFrame
                    src={getLecternImageUrl(snap.activeLectern)}
                    alt={snap.activeLectern.libraryName}
                    variant="banner"
                    scrim
                    className="h-32 sm:h-36 w-full border-b border-white/10 flex items-end"
                  >
                    <div className="relative z-10 w-full px-5 sm:px-6 py-4 flex items-end justify-between gap-4">
                      <div className="min-w-0">
                        <div
                          className={`font-mono-tech text-[10px] tracking-[0.18em] uppercase ${accentText} flex items-center gap-1.5 mb-1`}
                        >
                          <Library className="w-3 h-3 shrink-0" />
                          <span className="truncate">{snap.activeLectern.libraryName}</span>
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl font-medium leading-tight tracking-[0.02em] text-[#faf6ee]">
                          {activeScroll ? activeScroll.title : snap.activeLectern.label}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => engineRef.current?.closeOverlay()}
                        className="p-1.5 rounded-md bg-black/45 border border-white/15 text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
                        aria-label="Close scroll"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </ArtworkFrame>

                  <div className="p-5 sm:p-6 pt-4">
                  {scrollLoading && (
                    <div className="flex items-center gap-2.5 py-6 text-xs font-normal text-white/70">
                      <Loader2 className={`w-3.5 h-3.5 animate-spin ${accentText}`} />
                      <span>Retrieving an unsealed manuscript from the archive…</span>
                    </div>
                  )}

                  {scrollError && (
                    <div className="text-xs text-[#f5b4b4] border border-[#f5b4b4]/35 bg-[#3b1515]/40 rounded-md px-3.5 py-2.5 mb-3">
                      {scrollError}
                    </div>
                  )}

                  {activeScroll && !scrollLoading && (
                    <>
                      <div className={`font-mono-tech text-[10px] uppercase tracking-[0.14em] ${accentText} mb-2.5`}>
                        {activeScroll.category} · {activeScroll.frequencyHz} Hz
                      </div>
                      <p className="text-[14px] font-normal leading-[1.72] text-[#ebe5d9] mb-4 select-text">
                        {activeScroll.content}
                      </p>
                      <div className={`font-display italic text-lg ${accentText} pt-3 border-t border-white/10 mb-4 select-text`}>
                        “{activeScroll.reflection}”
                      </div>
                    </>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => fetchLibraryScroll(snap.activeLectern!)}
                      disabled={scrollLoading}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md border ${accentBorder} bg-white/5 text-[11px] font-medium tracking-[0.1em] uppercase text-[#faf6ee] hover:bg-[#e8cf9b] hover:text-[#0d1016] disabled:opacity-40 cursor-pointer transition-colors`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Draw Another Scroll</span>
                    </button>
                  </div>
                  </div>
                </div>
              )}

            {/* Akashic Record Insight Card */}
            {!journalOpen &&
              !realmsOpen &&
              !timeModalOpen &&
              !snap.activeCharacter &&
              !snap.activeTimeGuest &&
              !snap.activeTech &&
              !snap.activeArtifact &&
              !snap.activeLectern &&
              snap.activeNode && (
                <div
                  className={`pointer-events-auto w-full max-w-lg max-h-[82vh] overflow-y-auto rounded-xl animate-gentle-in ${cardSurface}`}
                >
                  <ArtworkFrame
                    src={getDiscoveryNodeImageUrl(snap.activeNode)}
                    alt={snap.activeNode.title}
                    variant="banner"
                    scrim
                    className="h-32 sm:h-36 w-full border-b border-white/10 flex items-end"
                  >
                    <div className="relative z-10 w-full px-5 sm:px-6 py-4 flex items-end justify-between gap-4">
                      <div>
                        <div
                          className={`font-mono-tech text-[10px] tracking-[0.18em] uppercase ${accentText} flex items-center gap-2 mb-1`}
                        >
                          <span>{snap.activeNode.theme}</span>
                          <span aria-hidden="true" className="opacity-45">·</span>
                          <span>{snap.activeNode.frequencyHz} Hz</span>
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl font-medium leading-tight tracking-[0.02em] text-[#faf6ee]">
                          {snap.activeNode.title}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => engineRef.current?.closeOverlay()}
                        className="p-1.5 rounded-md bg-black/45 border border-white/15 text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
                        aria-label="Close insight"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </ArtworkFrame>
                  <div className="p-5 sm:p-6 pt-4">
                    <p className="text-[14px] font-normal leading-[1.7] text-[#ebe5d9] mb-4 select-text">
                      {snap.activeNode.insight}
                    </p>
                    <div className={`font-display italic text-lg ${accentText} pt-3 border-t border-white/10 select-text`}>
                      “{snap.activeNode.echo}”
                    </div>
                  </div>
                </div>
              )}

            {/* Grand Awakening Finale Payoff Banner */}
            {!showOverlayCard && snap.finaleActive && !finaleDismissed && (
              <div
                className={`pointer-events-auto w-full max-w-md text-center rounded-xl px-7 py-6 animate-gentle-in ${cardSurface}`}
              >
                <div className={`font-mono-tech text-[10px] tracking-[0.22em] uppercase ${accentText} mb-2`}>
                  Sanctuary Harmonized
                </div>
                <p className="font-display text-3xl font-medium tracking-[0.02em] text-[#faf6ee] leading-tight mb-2">
                  The little-known truth is the big reality.
                </p>
                <p className="text-xs font-normal leading-relaxed text-white/75 mb-5">
                  Every realm, library, and luminous voice now resonates together in one continuous chord.
                </p>
                <button
                  type="button"
                  onClick={() => setFinaleDismissed(true)}
                  className={`px-6 py-2 rounded-md border ${accentBorder} text-[11px] font-medium uppercase tracking-[0.16em] text-[#faf6ee] hover:bg-[#e8cf9b] hover:text-[#0d1016] cursor-pointer transition-colors`}
                >
                  Continue Exploring
                </button>
              </div>
            )}

            {/* Contextual Proximity Prompts (clean rectilinear dock with keycap badge) */}
            {hudVisible && !showOverlayCard && snap.nearbyCharacter && (
              <button
                type="button"
                onClick={() => engineRef.current?.interactNearby()}
                className={`pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-md text-xs tracking-[0.04em] text-[#faf6ee] hover:bg-white/10 transition-colors cursor-pointer animate-gentle-in ${dockSurface}`}
              >
                <span className="keycap">E</span>
                <span>Speak with {snap.nearbyCharacter.name}</span>
              </button>
            )}

            {hudVisible && !showOverlayCard && !snap.nearbyCharacter && snap.nearTimeGuest && snap.summonedGuest && (
              <button
                type="button"
                onClick={() => engineRef.current?.interactNearby()}
                className={`pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-md text-xs tracking-[0.04em] text-[#faf6ee] hover:bg-white/10 transition-colors cursor-pointer animate-gentle-in ${dockSurface}`}
              >
                <span className="keycap">E</span>
                <span>
                  Speak with {snap.summonedGuest.name} ({snap.summonedGuest.yearLabel})
                </span>
              </button>
            )}

            {hudVisible &&
              !showOverlayCard &&
              !snap.nearbyCharacter &&
              !snap.nearTimeGuest &&
              snap.nearTimeMachine && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactNearby()}
                  className={`pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-md text-xs tracking-[0.04em] text-[#faf6ee] hover:bg-white/10 transition-colors cursor-pointer animate-gentle-in ${dockSurface}`}
                >
                  <span className="keycap">E</span>
                  <span>Open Chronos Time Machine</span>
                </button>
              )}

            {hudVisible &&
              !showOverlayCard &&
              !snap.nearbyCharacter &&
              !snap.nearTimeGuest &&
              !snap.nearTimeMachine &&
              snap.nearbyTech && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactNearby()}
                  className={`pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-md text-xs font-medium tracking-[0.04em] text-[#ffffff] hover:bg-white/12 transition-colors cursor-pointer animate-gentle-in ${dockSurface}`}
                >
                  <span className="keycap">E</span>
                  <span>
                    {snap.masteredTechIds.includes(snap.nearbyTech.id) ? 'Pulse' : 'Operate'} {snap.nearbyTech.name}
                  </span>
                </button>
              )}

            {hudVisible &&
              !showOverlayCard &&
              !snap.nearbyCharacter &&
              !snap.nearTimeGuest &&
              !snap.nearTimeMachine &&
              !snap.nearbyTech &&
              snap.nearbyArtifact && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactNearby()}
                  className={`pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-md text-xs tracking-[0.04em] text-[#faf6ee] hover:bg-white/10 transition-colors cursor-pointer animate-gentle-in ${dockSurface}`}
                >
                  <span className="keycap">E</span>
                  <span>Inspect {snap.nearbyArtifact.title}</span>
                </button>
              )}

            {hudVisible &&
              !showOverlayCard &&
              !snap.nearbyCharacter &&
              !snap.nearTimeGuest &&
              !snap.nearTimeMachine &&
              !snap.nearbyTech &&
              !snap.nearbyArtifact &&
              snap.nearbyLectern && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactNearby()}
                  className={`pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-md text-xs tracking-[0.04em] text-[#faf6ee] hover:bg-white/10 transition-colors cursor-pointer animate-gentle-in ${dockSurface}`}
                >
                  <span className="keycap">E</span>
                  <span>Read {snap.nearbyLectern.label}</span>
                </button>
              )}

            {hudVisible &&
              !showOverlayCard &&
              !snap.nearbyCharacter &&
              !snap.nearTimeGuest &&
              !snap.nearTimeMachine &&
              !snap.nearbyTech &&
              !snap.nearbyArtifact &&
              !snap.nearbyLectern &&
              snap.nearbyNode && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactNearby()}
                  className={`pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-md text-xs tracking-[0.04em] text-[#faf6ee] hover:bg-white/10 transition-colors cursor-pointer animate-gentle-in ${dockSurface}`}
                >
                  <span className="keycap">E</span>
                  <span>{snap.nearbyNode.title}</span>
                </button>
              )}

            {hudVisible &&
              !showOverlayCard &&
              !snap.nearbyCharacter &&
              !snap.nearTimeGuest &&
              !snap.nearTimeMachine &&
              !snap.nearbyTech &&
              !snap.nearbyArtifact &&
              !snap.nearbyLectern &&
              !snap.nearbyNode &&
              snap.nearCampfire &&
              !snap.sittingAtFire && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.sitAtCampfire()}
                  className={`pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-md text-xs tracking-[0.04em] text-[#faf6ee] hover:bg-white/10 transition-colors cursor-pointer animate-gentle-in ${dockSurface}`}
                >
                  <span className="keycap">E</span>
                  <span>Sit Around the Fire</span>
                </button>
              )}

            {!showOverlayCard && snap.sittingAtFire && (
              <div
                className={`pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-4 py-2.5 rounded-lg animate-gentle-in ${cardSurface}`}
              >
                <span className={`font-mono-tech text-[10px] tracking-[0.16em] uppercase ${accentText} px-1.5`}>
                  Council Hearth
                </span>
                <span className="w-px h-4 bg-white/12" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactCharacterById('chief-sitting-bear')}
                  className="px-3 py-1.5 rounded-md border border-white/14 text-xs font-normal text-white/90 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Chief Sitting Bear
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactCharacterById('grandmother-water')}
                  className="px-3 py-1.5 rounded-md border border-white/14 text-xs font-normal text-white/90 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Grandmother Running Water
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.standFromCampfire()}
                  className="px-3 py-1.5 rounded-md border border-white/10 text-xs font-normal text-white/60 hover:text-white hover:bg-white/8 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Stand Up
                </button>
              </div>
            )}

            {hudVisible &&
              !showOverlayCard &&
              !snap.nearbyCharacter &&
              !snap.nearTimeGuest &&
              !snap.nearTimeMachine &&
              !snap.nearbyTech &&
              !snap.nearbyArtifact &&
              !snap.nearbyLectern &&
              !snap.nearbyNode &&
              !snap.nearCampfire &&
              snap.nearArchway && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactNearby()}
                  className={`pointer-events-auto inline-flex items-center gap-3 px-4 py-2.5 rounded-md text-xs tracking-[0.04em] text-[#faf6ee] hover:bg-white/10 transition-colors cursor-pointer animate-gentle-in ${dockSurface}`}
                >
                  <span className="keycap">E</span>
                  <span>{isDark ? 'Ascend to the Courtyard' : 'Step Through the Veil'}</span>
                </button>
              )}

            {/* Whisper-quiet unboxed keycap strip */}
            {hudVisible && !isTouchDevice && !showOverlayCard && (
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[10px] font-mono-tech tracking-[0.08em] uppercase text-white/68 text-shadow-cinema select-none">
                <span className="inline-flex items-center gap-1.5">
                  <span className="keycap">WASD</span> Walk 360°
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="keycap">Drag</span> Look 360°
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="keycap">Q / C</span> Turn
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="keycap">Shift</span> Sprint
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="keycap">F</span> Jump
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="keycap">E</span> Interact
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="keycap">T</span> Time
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="keycap">Space</span> Pulse
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="keycap">R</span> Realms
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="keycap">J</span> Journal
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="keycap">H</span> Zen
                </span>
              </div>
            )}
          </div>

          {/* Action Buttons Cluster (respects Left-Handed Controls layout) */}
          {hudVisible && (
            <div
              className={`pointer-events-auto fixed bottom-6 flex flex-col gap-2 ${
                settings.leftHandedControls ? 'left-5 items-start' : 'right-5 items-end'
              }`}
            >
              {isTouchDevice && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTouchSprint((prev) => {
                        const next = !prev;
                        engineRef.current?.setTouchSprint(next);
                        return next;
                      });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md font-mono-tech text-[10px] tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                      touchSprint
                        ? 'border border-[#e8cf9b] bg-[#e8cf9b] text-[#090c12] font-semibold'
                        : `${dockSurface} text-[#faf6ee] hover:bg-white/10`
                    }`}
                    aria-label={touchSprint ? 'Disable sprint' : 'Enable sprint'}
                    title="Toggle Sprint"
                  >
                    <Wind className="w-3.5 h-3.5" />
                    <span>{touchSprint ? 'Run' : 'Walk'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.jump()}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#faf6ee] hover:bg-white/10 transition-colors cursor-pointer ${dockSurface}`}
                    aria-label="Jump"
                    title="Jump (F)"
                  >
                    <ArrowUp className={`w-3.5 h-3.5 ${accentText}`} />
                    <span>Jump</span>
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.emitAetherPulse()}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-md font-mono-tech text-[10px] tracking-[0.16em] uppercase text-[#faf6ee] hover:bg-white/10 transition-colors cursor-pointer ${dockSurface}`}
                title="Emit Aetheric Pulse (Space)"
                aria-label="Emit Aetheric Pulse"
              >
                <Radio className={`w-3.5 h-3.5 ${accentText}`} />
                <span>Pulse</span>
              </button>
            </div>
          )}

          {/* Mobile Touch Virtual Joystick (resizable + Left-Handed swap) */}
          {hudVisible && isTouchDevice && (
            <div
              ref={joystickBaseRef}
              onPointerDown={handleJoyDown}
              onPointerMove={handleJoyMove}
              onPointerUp={handleJoyUp}
              onPointerCancel={handleJoyUp}
              style={{
                width: `${Math.round(96 * settings.joystickSize)}px`,
                height: `${Math.round(96 * settings.joystickSize)}px`,
              }}
              className={`pointer-events-auto fixed bottom-6 rounded-full border flex items-center justify-center touch-none ${
                settings.leftHandedControls ? 'right-5' : 'left-5'
              } ${
                isDark
                  ? 'bg-[#0a1320]/65 border-[#89e3ee]/32'
                  : 'bg-[#12100d]/62 border-[#e8cf9b]/32'
              }`}
              aria-label="Movement joystick"
            >
              <div
                ref={joystickKnobRef}
                style={{
                  width: `${Math.round(40 * settings.joystickSize)}px`,
                  height: `${Math.round(40 * settings.joystickSize)}px`,
                }}
                className={`rounded-full border ${
                  isDark
                    ? 'bg-[#89e3ee]/38 border-[#c6f3f8]/55'
                    : 'bg-[#e8cf9b]/40 border-[#f5e7c6]/60'
                }`}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
