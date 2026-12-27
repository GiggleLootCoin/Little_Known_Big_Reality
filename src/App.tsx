import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Eye,
  Gem,
  Globe,
  Library,
  Loader2,
  Mic,
  MicOff,
  Radio,
  RotateCcw,
  Send,
  Sliders,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ARTIFACTS,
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
import type { EngineSnapshot, SanctuaryEngine } from './game/engine';
import mockupImgUrl from './assets/images/sanctuary_visual_mockup_1798321055043.jpg';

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

type JournalTab = 'voices' | 'scrolls' | 'artifacts' | 'records';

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

function splitSpeechText(text: string, maxLength = 180): string[] {
  const normalized = text.replace(/\\s+/g, ' ').trim();
  if (!normalized) return [];
  const sentences = normalized.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [normalized];
  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    const part = sentence.trim();
    if (!part) continue;
    if (part.length <= maxLength) {
      if (current && (current.length + part.length + 1) > maxLength) {
        chunks.push(current);
        current = part;
      } else {
        current = current ? current + ' ' + part : part;
      }
      continue;
    }
    if (current) {
      chunks.push(current);
      current = '';
    }
    let fragment = '';
    for (const word of part.split(/\\s+/)) {
      if (fragment && fragment.length + word.length + 1 > maxLength) {
        chunks.push(fragment);
        fragment = word;
      } else {
        fragment = fragment ? fragment + ' ' + word : word;
      }
    }
    if (fragment) current = fragment;
  }
  if (current) chunks.push(current);
  return chunks;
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

  const [webglFailed, setWebglFailed] = useState(false);
  const [engineReady, setEngineReady] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [journalTab, setJournalTab] = useState<JournalTab>('voices');
  const [realmsOpen, setRealmsOpen] = useState(false);
  const [timeModalOpen, setTimeModalOpen] = useState(false);
  const [audioMenuOpen, setAudioMenuOpen] = useState(false);
  const [mockupOpen, setMockupOpen] = useState(false);
  const [prologueOpen, setPrologueOpen] = useState(false);
  const [finaleDismissed, setFinaleDismissed] = useState(false);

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
    techFrequencies: {},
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
    veilFlash: 0,
    finaleActive: false,
    cameraMode: 'first-person',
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
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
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
      const stillAllowed = () =>
        ttsReqIdRef.current === reqId &&
        (force || (voiceEnabledRef.current && !snapRef.current.muted));

      setSpeaking(true);
      engineRef.current?.setVoiceDucking(true);

      const speakOnDevice = async () => {
        if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
        const chunks = splitSpeechText(clean, 180);
        for (const chunk of chunks) {
          if (!stillAllowed()) return;
          await new Promise<void>((resolve) => {
            const utterance = new SpeechSynthesisUtterance(chunk);
            utterance.lang = 'en-US';
            utterance.rate = 0.96;
            const availableVoices = window.speechSynthesis.getVoices();
            utterance.voice = availableVoices.find((candidate) => /^en(-|_)/i.test(candidate.lang)) || null;
            let settled = false;
            const finish = () => {
              if (settled) return;
              settled = true;
              window.clearTimeout(safetyTimer);
              resolve();
            };
            const safetyTimer = window.setTimeout(finish, Math.max(12000, chunk.length * 180));
            utterance.onend = finish;
            utterance.onerror = finish;
            window.speechSynthesis.speak(utterance);
          });
        }
      };

      try {
        // Prefer the natural server-generated voice. The device engine is only a fallback.
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: clean, voice, style }),
        });
        if (!stillAllowed()) return;
        if (!res.ok) {
          await speakOnDevice();
          return;
        }
        const data = await res.json();
        if (!stillAllowed()) return;
        if (!data?.audioBase64) {
          await speakOnDevice();
          return;
        }

        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
        ttsAudioRef.current = audio;
        const played = await new Promise<boolean>((resolve) => {
          audio.onended = () => resolve(true);
          audio.onerror = () => resolve(false);
          audio.play().then(() => undefined).catch(() => resolve(false));
        });
        if (ttsAudioRef.current === audio) ttsAudioRef.current = null;
        if (!played && stillAllowed()) await speakOnDevice();
      } catch {
        if (stillAllowed()) await speakOnDevice();
      } finally {
        if (ttsReqIdRef.current === reqId) {
          ttsAudioRef.current = null;
          setSpeaking(false);
          engineRef.current?.setVoiceDucking(false);
        }
      }
    },
    [stopSpeaking]
  );

  const prologueContentRef = useRef<HTMLDivElement | null>(null);
  const readPrologueAloud = useCallback(() => {
    const fullPrologue = prologueContentRef.current?.innerText?.trim();
    if (!fullPrologue) return;
    void speakResponse(fullPrologue, 'Fenrir', 'Warm, expressive, measured documentary narration with natural pauses', true);
  }, [speakResponse]);

  useEffect(() => {
    const touchCapable =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0);
    setIsTouchDevice(touchCapable);
  }, []);

  useEffect(() => {
    let disposed = false;
    let engine: SanctuaryEngine | null = null;

    import('./game/engine')
      .then(({ SanctuaryEngine: LoadedSanctuaryEngine }) => {
        if (disposed || !mountRef.current) return;
        engine = new LoadedSanctuaryEngine(mountRef.current, {
          onStateChange: (next) => {
            setSnap(next);
          },
          onWebGLFallback: () => {
            setWebglFailed(true);
          },
          onTimeMachineOpen: () => {
            setJournalOpen(false);
            setRealmsOpen(false);
            setAudioMenuOpen(false);
            setMockupOpen(false);
            setTimeModalOpen(true);
          },
        });
        engineRef.current = engine;
        setEngineReady(true);
      })
      .catch((error) => {
        console.error('Unable to load the 3D game engine:', error);
        if (!disposed) setWebglFailed(true);
      });

    return () => {
      disposed = true;
      stopSpeaking();
      engine?.dispose();
      if (engineRef.current === engine) engineRef.current = null;
    };
  }, [stopSpeaking]);

  // Keep engine pointer lock synced cleanly when React modal overlays open/close
  useEffect(() => {
    engineRef.current?.setUiOverlayOpen(
      journalOpen || realmsOpen || timeModalOpen || audioMenuOpen || mockupOpen
    );
  }, [journalOpen, realmsOpen, timeModalOpen, audioMenuOpen, mockupOpen]);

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
  const sendCharacterMessage = async (textToSend: string) => {
    const ch = snap.activeCharacter;
    const guest = snap.activeTimeGuest;
    const targetId = ch?.id || guest?.id;
    const trimmed = textToSend.trim();
    if (!targetId || !trimmed || chatLoading || greetLoading) return;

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
      const res = await fetch('/api/converse/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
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
        }),
      });

      if (!res.ok || !res.body) {
        // Fallback to standard converse endpoint if stream fails
        const fallbackRes = await fetch('/api/converse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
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
          }),
        });
        const fallbackData = await fallbackRes.json();
        if (!fallbackRes.ok) throw new Error(fallbackData.error || 'Unable to converse.');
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
      let accumulated = '';
      let citations: ChatCitation[] = [];
      let pendingLine = '';

      const processStreamLine = (line: string) => {
        if (!line.startsWith('data:')) return;
        let data: any;
        try {
          data = JSON.parse(line.slice(5).trim());
        } catch {
          return;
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
          throw new Error(data.error || 'Conversation error');
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        pendingLine += decoder.decode(value || new Uint8Array(), { stream: !done });
        const lines = pendingLine.split(/\r?\n/);
        pendingLine = lines.pop() || '';
        for (const line of lines) processStreamLine(line);
        if (done) break;
      }
      if (pendingLine.trim()) processStreamLine(pendingLine.trim());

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
  const handleTimeJump = async (e?: React.FormEvent, overrideYear?: string) => {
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
          person: timePersonInput.trim() || undefined,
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
      } else if (e.code === 'Escape') {
        if (journalOpen) setJournalOpen(false);
        if (realmsOpen) setRealmsOpen(false);
        if (timeModalOpen) setTimeModalOpen(false);
        if (audioMenuOpen) setAudioMenuOpen(false);
        if (mockupOpen) setMockupOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [snap.mode, journalOpen, realmsOpen, timeModalOpen, audioMenuOpen, mockupOpen]);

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
      mockupOpen
  );

  const surfaceControlBg = isDark
    ? 'bg-[#0b121e]/95 text-white border-[#72dce8]/65 hover:bg-[#152236] hover:border-[#8ef0fa] shadow-[0_6px_24px_rgba(0,0,0,0.6)] font-semibold'
    : 'bg-[#12161e]/94 text-white border-[#f2d28b]/70 hover:bg-[#1d2330] hover:border-[#f8e1a6] shadow-[0_6px_24px_rgba(0,0,0,0.55)] font-semibold';

  const cardSurface = isDark
    ? 'bg-[#0b111c]/96 border-[#72d9e4]/55 text-white shadow-[0_20px_50px_rgba(0,0,0,0.75)]'
    : 'bg-[#11151d]/96 border-[#f0cf88]/60 text-white shadow-[0_20px_50px_rgba(0,0,0,0.72)]';

  const activeDialogueId = snap.activeCharacter?.id || snap.activeTimeGuest?.id || null;
  const activeMessages = activeDialogueId ? chatByChar[activeDialogueId] || [] : [];

  const artifactKindLabel = (kind: 'mural' | 'treasure' | 'carving') => {
    if (kind === 'mural') return 'Fresco Mural';
    if (kind === 'carving') return 'Carved Stele';
    return 'Hidden Treasure';
  };

  if (webglFailed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#18202c] text-[#f4ede1] p-8 text-center">
        <div className="max-w-md space-y-4">
          <h1 className="font-display text-4xl tracking-wide">Little Known Big Reality</h1>
          <p className="text-sm text-[#c9c3b8] leading-relaxed">
            This interactive 3D sanctuary requires WebGL graphics support. Please open it in a WebGL-enabled browser.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#181d24]">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={mountRef}
        className={`absolute inset-0 w-full h-full ${
          snap.pointerLocked ? 'cursor-none' : 'cursor-grab active:cursor-grabbing'
        }`}
        aria-label="Interactive 3D sanctuary viewport"
      />

      {/* Branded startup loading screen using the real app icon */}
      {!engineReady && (
        <div
          className="absolute inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden px-5 text-center"
          role="status"
          aria-live="polite"
          aria-label="Loading Little Known Big Reality"
          style={{
            background: 'radial-gradient(ellipse at 50% 38%, #27364a 0%, #111b2a 48%, #050911 100%)',
          }}
        >
          <video
            className="absolute inset-0 h-full w-full object-cover"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            poster={`${import.meta.env.BASE_URL}favicon.ico`}
          >
            <source src={`${import.meta.env.BASE_URL}assets/aistudio/00576f92-fc49-4dcd-bdfc-f51f7ddf585a_a2ff5806.mp4`} type="video/mp4" />
          </video>
          <div className="absolute inset-0 pointer-events-none" style={{
            background: 'linear-gradient(180deg, rgba(3,8,15,.58) 0%, rgba(5,10,18,.42) 38%, rgba(3,7,13,.82) 100%)',
          }} />
          <div className="absolute inset-0 pointer-events-none" style={{
            background: 'radial-gradient(ellipse at 50% 42%, rgba(8,18,30,.08) 0%, rgba(3,7,13,.48) 78%)',
          }} />
          <div className="absolute inset-0 pointer-events-none opacity-25" style={{
            backgroundImage: 'linear-gradient(rgba(244,219,164,0.075) 1px, transparent 1px), linear-gradient(90deg, rgba(244,219,164,0.075) 1px, transparent 1px)',
            backgroundSize: '54px 54px',
            maskImage: 'radial-gradient(ellipse at center, black 0%, transparent 76%)',
          }} />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d9bd83]/70 to-transparent" />
          <div className="relative z-10 flex w-full max-w-xl flex-col items-center animate-veil-in">
            <div className="relative mb-8 flex items-center justify-center">
              <div className="absolute h-64 w-64 rounded-full border border-[#d9bd83]/15 animate-[logoOrbit_12s_linear_infinite]" />
              <div className="absolute h-56 w-56 rounded-full border border-[#8ddbe5]/20 animate-[logoOrbit_18s_linear_infinite_reverse]" />
              <div className="absolute h-48 w-48 rounded-full bg-[#8ddbe5]/10 blur-3xl animate-pulse" />
              <div className="relative h-44 w-44 overflow-hidden rounded-[2rem] border border-[#e8d3a5]/60 bg-[#080d16] p-2 shadow-[0_0_28px_rgba(141,219,229,0.22),0_0_85px_rgba(212,174,105,0.18)] sm:h-52 sm:w-52">
                <img
                  src={`${import.meta.env.BASE_URL}favicon.ico`}
                  alt="Little Known Big Reality app icon"
                  className="h-full w-full rounded-[1.5rem] object-contain"
                  style={{ animation: 'iconFloat 4.8s ease-in-out infinite', filter: 'drop-shadow(0 8px 22px rgba(0,0,0,.55))' }}
                />
                <div className="pointer-events-none absolute inset-2 rounded-[1.5rem] border border-white/15" />
                <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-[1.5rem] bg-gradient-to-b from-white/15 to-transparent" />
              </div>
            </div>
            <div className="mb-3 flex items-center gap-3 text-[9px] font-bold uppercase tracking-[0.42em] text-[#d9bd83] sm:text-[10px]">
              <span className="h-px w-8 bg-[#d9bd83]/60" />
              The world is waiting
              <span className="h-px w-8 bg-[#d9bd83]/60" />
            </div>
            <h1 className="max-w-3xl font-display text-3xl font-black leading-[1.08] tracking-[0.075em] text-[#fff9ed] sm:text-5xl"
              style={{ textShadow: '0 3px 24px rgba(0,0,0,.95), 0 0 28px rgba(141,219,229,.16)' }}>
              LITTLE KNOWN<br /><span className="text-[#e7c98f]">BIG REALITY</span>
            </h1>
            <p className="mt-4 max-w-sm font-body text-[10px] font-medium uppercase leading-relaxed tracking-[0.25em] text-[#c4d4df] sm:text-xs">
              Explore the hidden. Question the known.
            </p>
            <div className="mt-11 h-[3px] w-52 overflow-hidden rounded-full bg-white/10 shadow-[0_0_18px_rgba(141,219,229,.12)]">
              <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-transparent via-[#f4dba4] to-[#8ddbe5]"
                style={{ animation: 'loadingSweep 1.8s cubic-bezier(.4,0,.2,1) infinite' }} />
            </div>
            <p className="mt-5 font-body text-[9px] font-bold uppercase tracking-[0.34em] text-[#e4c88f]/85 sm:text-[10px]">
              Opening the gates · Preparing your experience
            </p>
          </div>
          <style>{`@keyframes loadingSweep { 0% { transform: translateX(-120%); } 100% { transform: translateX(270%); } }
            @keyframes iconFloat { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-7px) scale(1.025); } }
            @keyframes logoOrbit { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            @media (prefers-reduced-motion: reduce) { .animate-pulse { animation: none !important; } }`}</style>
        </div>
      )}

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

      {/* TITLE SCREEN OVERLAY */}
      {snap.mode === 'title' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-between py-14 px-6 pointer-events-none">

          <div className="relative z-10 flex flex-col items-center text-center mt-8 sm:mt-14 animate-veil-in">
            <svg
              width="44"
              height="28"
              viewBox="0 0 44 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="mb-5 opacity-90"
              aria-hidden="true"
            >
              <circle cx="17" cy="14" r="10.5" stroke="#f4dba4" strokeWidth="1.2" />
              <circle cx="27" cy="14" r="10.5" stroke="#f4dba4" strokeWidth="1.2" />
              <circle cx="22" cy="14" r="1.8" fill="#f7e7be" />
            </svg>

            <h1
              className="font-display text-white font-bold tracking-[0.06em] leading-[1.08]"
              style={{
                fontSize: 'clamp(2.5rem, 6vw, 4.6rem)',
                textShadow: '0 4px 18px rgba(0,0,0,0.85), 0 1px 4px rgba(0,0,0,0.9)',
                textWrap: 'balance',
              }}
            >
              Little Known Big Reality
            </h1>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-center gap-3.5 mb-4 sm:mb-8 pointer-events-auto animate-gentle-in">
            <button
              type="button"
              onClick={() => engineRef.current?.startExperience()}
              className="px-11 py-4 rounded-full border-2 border-[#f4d48c] bg-[#10151e]/94 text-white font-body text-sm font-bold tracking-[0.18em] uppercase shadow-[0_10px_30px_rgba(0,0,0,0.65)] transition-all duration-150 hover:bg-[#f2d48c] hover:text-[#12161e] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f5dfa8] cursor-pointer whitespace-nowrap"
            >
              Step In
            </button>
            <button
              type="button"
              onClick={() => setMockupOpen(true)}
              className="inline-flex items-center gap-2 px-6 py-4 rounded-full border border-white/45 bg-[#10151e]/85 text-white/95 font-body text-xs font-bold tracking-[0.14em] uppercase shadow-[0_8px_24px_rgba(0,0,0,0.55)] transition-all duration-150 hover:bg-white/16 hover:border-[#f4d48c] cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-4 h-4 text-[#f4d48c]" />
              <span>Concept Mockup</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPrologueOpen(true);
                window.setTimeout(readPrologueAloud, 80);
              }}
              className="inline-flex items-center gap-2 px-6 py-4 rounded-full border border-[#f4d48c]/75 bg-[#10151e]/85 text-[#f4d48c] font-body text-xs font-bold tracking-[0.14em] uppercase shadow-[0_8px_24px_rgba(0,0,0,0.55)] transition-all duration-150 hover:bg-[#f4d48c]/20 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-[#f4d48c]" />
              <span>Prologue & Wisdom</span>
            </button>
          </div>
        </div>
      )}

      {/* PROLOGUE & WISDOM MODAL */}
      {prologueOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-8"
          onClick={() => {
            stopSpeaking();
            setPrologueOpen(false);
          }}
        >
          <div
            className="relative max-w-2xl w-full max-h-[82vh] overflow-y-auto rounded-3xl border border-[#f4d48c]/65 bg-[#0e131c] p-6 sm:p-8 text-[#e2e8f0] shadow-2xl animate-gentle-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/20">
              <div>
                <div className="text-[11px] font-bold tracking-[0.15em] uppercase text-[#f4d48c] mb-1">
                  Explore The Hidden · Question The Known
                </div>
                <div className="font-display text-xl sm:text-2xl font-bold text-white tracking-wide">
                  Little Known Big Reality
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (speaking) {
                      stopSpeaking();
                    } else {
                      readPrologueAloud();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#f4d48c]/50 bg-[#f4d48c]/15 text-[#f4d48c] text-xs font-bold hover:bg-[#f4d48c]/30 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{speaking ? 'Stop Voice' : 'Listen'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    setPrologueOpen(false);
                  }}
                  className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/12 cursor-pointer"
                  aria-label="Close prologue"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div ref={prologueContentRef} className="space-y-4 text-xs sm:text-sm leading-relaxed text-[#dbe4ee] font-body">
              <p className="font-display text-sm sm:text-base font-bold text-[#f7dca0] tracking-wide">
                Explore the hidden. Question the known. Discover the unexpected.
              </p>
              <p>
                What if the world held more secrets than anyone ever thought to look for?
              </p>
              <p>
                Welcome to <strong className="text-white">Little Known Big Reality</strong> — an extraordinary interactive 3D experience where exploration, history, mystery, knowledge and imagination come together.
              </p>
              <p>
                This isn't just a journey through beautiful landscapes. It's an invitation to investigate the mysteries of existence, explore forgotten places, encounter fascinating minds and discover ideas that challenge familiar ways of thinking.
              </p>
              <p>
                Your journey begins in the Surface Sanctuary: a breathtaking limestone courtyard surrounded by an extraordinary landscape. But beneath this seemingly peaceful place lies something remarkable. A hidden sanctuary. A different layer of reality. A world waiting to be discovered.
              </p>
              <p>
                Venture beneath the veil and explore a collection of distinctive realms, including <strong className="text-[#f4d48c]">Atlantis, Tartaria, Lemuria, Shaolin, Antiquity</strong> and the lands beyond the ice.
              </p>
              <p>
                Discover magnificent architecture, forgotten libraries, ancient inscriptions, mysterious artifacts, hidden chambers and extraordinary environments. Search for discoveries scattered throughout the world. Uncover historical records, explore ancient knowledge and investigate the stories connected to each place.
              </p>

              <div className="pt-2 border-t border-white/15">
                <div className="font-display text-sm font-bold text-[#f4d48c] mb-1">Meet the Minds Behind the Mysteries</div>
                <p>
                  Encounter fascinating historical figures, thinkers, explorers, inventors, sages and other intriguing characters. Engage in conversations, ask questions, exchange ideas and explore different perspectives through interactive AI-powered dialogue.
                </p>
              </div>

              <div className="pt-2 border-t border-white/15">
                <div className="font-display text-sm font-bold text-[#f4d48c] mb-1">Enter the Libraries of Forgotten Knowledge</div>
                <p>
                  Explore remarkable archives filled with subjects including ancient civilizations, sound, frequencies, geometry, history, cymatics and the mysterious concept of Aether. Discover interactive records, uncover artifacts and collect knowledge as you travel.
                </p>
              </div>

              <div className="pt-2 border-t border-white/15">
                <div className="font-display text-sm font-bold text-[#f4d48c] mb-1">Experiment. Discover. Experience.</div>
                <p>
                  Interact with unusual technological stations, explore harmonic frequencies, investigate sound and resonance, and experiment with remarkable mechanisms scattered throughout the realms.
                </p>
              </div>

              <div className="pt-2 border-t border-white/15">
                <div className="font-display text-sm font-bold text-[#f4d48c] mb-1">Travel Through Time</div>
                <p>
                  Step into the Time Machine and explore different historical periods. Encounter notable figures and investigate how different eras, discoveries and ideas connect.
                </p>
              </div>

              <div className="pt-2 border-t border-white/15">
                <div className="font-display text-sm font-bold text-[#f4d48c] mb-1">Four Mysterious Gates. Countless Questions.</div>
                <p>
                  The legendary <strong className="text-white">Sentinels Gate, Leviathan Gate, Summers Gate</strong> and <strong className="text-white">the Fourth Gate</strong> form part of the wider mystery surrounding the world. The fourth gate's historical name remains unconfirmed. Their stories, passages and the lands associated with them invite further exploration.
                </p>
              </div>

              <p className="pt-2 text-white/90">
                Every location has something to reveal. Every artifact has a story. Every conversation can open another line of thought.
              </p>
              <p className="text-white/90">
                There is no need to rush. Look closer. Ask questions. Follow your curiosity. Discover things you might otherwise never have encountered.
              </p>
              <p className="text-white/90">
                This is a world designed for people who love exploring, learning, questioning, imagining and thinking beyond the familiar.
              </p>

              <div className="pt-3 border-t border-[#f4d48c]/30 text-center">
                <div className="font-display text-base font-bold text-[#f4d48c] tracking-wide mb-1">
                  Little Known Big Reality
                </div>
                <p className="text-xs italic text-[#cbd5e1]">
                  The greatest discovery might not be what you find. It might be what you begin to question.
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/20 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setPrologueOpen(false);
                  engineRef.current?.startExperience();
                }}
                className="px-6 py-2.5 rounded-full border border-[#f4d48c] bg-[#f4d48c] text-[#11151d] text-xs font-bold uppercase tracking-[0.1em] hover:bg-[#ffe7aa] cursor-pointer"
              >
                Step Into Sanctuary
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONCEPT MOCKUP LIGHTBOX */}
      {mockupOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 sm:p-8"
          onClick={() => setMockupOpen(false)}
        >
          <div
            className="relative max-w-4xl w-full rounded-2xl border border-[#f4d48c]/65 bg-[#0e131c] p-3 sm:p-4 shadow-2xl animate-gentle-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 pb-2.5 px-1">
              <div className="font-display text-lg sm:text-xl font-bold text-[#f4d48c] tracking-wide">
                Sanctuary Vision Concept
              </div>
              <button
                type="button"
                onClick={() => setMockupOpen(false)}
                className="p-1.5 rounded-full text-white/85 hover:text-white hover:bg-white/12 cursor-pointer"
                aria-label="Close mockup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={mockupImgUrl}
              alt="Little Known Big Reality sanctuary visual concept"
              className="w-full h-auto max-h-[75vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}

      {/* ACTIVE EXPLORATION HUD */}
      {snap.mode === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
          {/* Top Bar */}
          <div className="flex items-start justify-between gap-4">
            <div
              className="font-body text-xs sm:text-sm font-semibold tracking-[0.04em] flex flex-wrap items-center gap-2.5 px-4 py-2 rounded-full bg-[#0e131c]/90 border border-[#f2d28b]/45 text-white shadow-[0_4px_20px_rgba(0,0,0,0.5)]"
            >
              <span className="font-display text-sm sm:text-base tracking-[0.05em] font-bold text-[#f7dca0]">
                {realmMeta.name}
              </span>
              <span aria-hidden="true" className="text-white/50">
                ·
              </span>
              <span className="tabular-nums text-white" title="Resonant records">
                {recordCount}/{TOTAL_RECORDS} Records
              </span>
              <span aria-hidden="true" className="text-white/50 hidden sm:inline">
                ·
              </span>
              <span className="tabular-nums text-white hidden sm:inline" title="Murals & hidden treasures">
                {artifactCount}/{TOTAL_ARTIFACTS} Treasures
              </span>
              <span aria-hidden="true" className="text-white/50 hidden md:inline">
                ·
              </span>
              <span className="tabular-nums text-white hidden md:inline" title="Voices met">
                {metCount}/{TOTAL_VOICES} Voices
              </span>
            </div>

            <div className="pointer-events-auto relative flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  engineRef.current?.closeOverlay();
                  setJournalOpen(false);
                  setRealmsOpen(false);
                  setAudioMenuOpen(false);
                  setTimeModalOpen((v) => !v);
                }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${surfaceControlBg}`}
                title="Open Chronos Time Machine (T)"
              >
                <Clock className="w-3.5 h-3.5 text-[#f4d48c]" />
                <span className="hidden sm:inline">Time Gate</span>
              </button>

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
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${surfaceControlBg}`}
                title="Travel between realms (R)"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Realms</span>
              </button>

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
                className={`flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${surfaceControlBg}`}
                title="Switch Camera View (First Person / Cinematic TPV / Overview)"
              >
                <Eye className="w-3.5 h-3.5 text-[#f4d48c]" />
                <span className="hidden sm:inline">
                  {snap.cameraMode === 'first-person'
                    ? '1st Person'
                    : snap.cameraMode === 'cinematic'
                      ? 'Cinematic TPV'
                      : 'Overview'}
                </span>
              </button>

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
                className={`flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${surfaceControlBg}`}
                title="Open Akashic Journal (J)"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Journal</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRealmsOpen(false);
                  setJournalOpen(false);
                  setTimeModalOpen(false);
                  setAudioMenuOpen((v) => !v);
                }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap tabular-nums ${surfaceControlBg}`}
                title="Audio Studio & Frequency Tuning"
              >
                <Sliders className="w-3.5 h-3.5 text-[#f4d48c]" />
                <span className="hidden md:inline">{snap.musicFrequency} Hz</span>
              </button>

              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${surfaceControlBg}`}
                aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
                title={snap.muted ? 'Unmute (M)' : 'Mute (M)'}
              >
                {snap.muted ? <VolumeX className="w-4 h-4 text-[#fca5a5]" /> : <Volume2 className="w-4 h-4 text-[#f4d48c]" />}
                <span className="hidden lg:inline">{snap.muted ? 'Muted' : 'Sound ON'}</span>
              </button>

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
                className={`p-2 rounded-full border transition-colors cursor-pointer ${surfaceControlBg}`}
                aria-label="Return to title screen"
                title="Return to title"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {/* Audio Studio Tuner Popover */}
              {audioMenuOpen && (
                <div
                  className={`absolute right-0 top-12 w-80 rounded-2xl border p-4 shadow-2xl animate-gentle-in z-40 ${cardSurface}`}
                >
                  <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-white/18">
                    <div>
                      <div className="text-[11px] font-bold tracking-[0.12em] uppercase text-[#f4d48c]">
                        Harmonic Soundscape
                      </div>
                      <div className="font-display text-lg font-bold text-white">Audio & Frequency Tuner</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAudioMenuOpen(false)}
                      className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
                      aria-label="Close audio tuner"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mb-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#cbd5e1] mb-2">
                      Music Tuning Reference
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {FREQUENCY_PRESETS.map((preset) => {
                        const active = snap.musicFrequency === preset.hz;
                        return (
                          <button
                            key={preset.hz}
                            type="button"
                            onClick={() => engineRef.current?.setMusicFrequency(preset.hz)}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                              active
                                ? 'border-[#f4d48c] bg-[#f4d48c] text-[#11151d]'
                                : 'border-white/22 bg-white/6 text-white hover:bg-white/14'
                            }`}
                            title={preset.label}
                          >
                            {preset.hz} Hz
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-3 mb-3.5">
                    <label className="block">
                      <div className="flex justify-between text-xs font-semibold text-[#e2e8f0] mb-1">
                        <span>Ambient Music</span>
                        <span className="tabular-nums text-[#f4d48c]">{Math.round(snap.musicVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(snap.musicVolume * 100)}
                        onChange={(e) =>
                          engineRef.current?.setAudioVolumes(Number(e.target.value) / 100, snap.sfxVolume)
                        }
                        className="w-full accent-[#f4d48c] cursor-pointer"
                      />
                    </label>

                    <label className="block">
                      <div className="flex justify-between text-xs font-semibold text-[#e2e8f0] mb-1">
                        <span>Nature & World SFX</span>
                        <span className="tabular-nums text-[#f4d48c]">{Math.round(snap.sfxVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(snap.sfxVolume * 100)}
                        onChange={(e) =>
                          engineRef.current?.setAudioVolumes(snap.musicVolume, Number(e.target.value) / 100)
                        }
                        className="w-full accent-[#f4d48c] cursor-pointer"
                      />
                    </label>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-white/18">
                    <span className="text-xs font-semibold text-[#e2e8f0]">Auto-Speak Character Voices</span>
                    <button
                      type="button"
                      onClick={() => setVoiceEnabled((v) => !v)}
                      className={`px-3 py-1 rounded-full border text-xs font-bold transition-colors cursor-pointer ${
                        voiceEnabled
                          ? 'border-[#f4d48c] bg-[#f4d48c]/20 text-[#f4d48c]'
                          : 'border-white/25 bg-white/6 text-white/75'
                      }`}
                    >
                      {voiceEnabled ? 'Voice ON' : 'Voice OFF'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CHRONOS TIME MACHINE MODAL */}
          {timeModalOpen && (
            <div
              className={`pointer-events-auto self-center w-full max-w-lg max-h-[78vh] overflow-y-auto rounded-2xl border p-6 my-auto shadow-2xl animate-gentle-in ${cardSurface}`}
            >
              <div className="flex items-start justify-between gap-4 pb-3 border-b border-white/20 mb-4">
                <div>
                  <div className="text-xs font-semibold tracking-[0.12em] uppercase text-[#f4d48c] flex items-center gap-1.5 mb-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Chronos Harmonic Gate</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl tracking-wide font-bold text-white">
                    Travel to Any Year
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setTimeModalOpen(false)}
                  className="p-1.5 rounded-full text-white/85 hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Close time machine"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-[#dbe4ee] leading-relaxed mb-4">
                Dial any year across antiquity, golden ages, or the distant future—and optionally name someone you wish to meet face-to-face by the Chronos Gate.
              </p>

              <form onSubmit={(e) => handleTimeJump(e)} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#f4d48c] mb-1.5">
                    Target Year or Era
                  </label>
                  <input
                    type="text"
                    value={timeYearInput}
                    onChange={(e) => setTimeYearInput(e.target.value)}
                    placeholder="e.g. 3000 BC, 1492, 1901, 1947, 2099"
                    disabled={timeLoading}
                    className="w-full bg-white/10 border border-white/30 rounded-xl px-4 py-2.5 text-sm font-semibold text-white outline-none focus:border-[#f4d48c] placeholder:text-[#94a3b8]"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {ERA_PRESETS.map((preset) => (
                      <button
                        key={preset.year}
                        type="button"
                        disabled={timeLoading}
                        onClick={() => setTimeYearInput(preset.year)}
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-colors cursor-pointer ${
                          timeYearInput.trim() === preset.year
                            ? 'border-[#f4d48c] bg-[#f4d48c]/22 text-[#f4d48c]'
                            : 'border-white/20 bg-white/6 text-[#e2e8f0] hover:bg-white/14'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#f4d48c] mb-1.5">
                    Person to Meet (Optional)
                  </label>
                  <input
                    type="text"
                    value={timePersonInput}
                    onChange={(e) => setTimePersonInput(e.target.value)}
                    placeholder="Leave blank for an authentic local witness, or type a name (e.g. Nikola Tesla, Cleopatra)"
                    disabled={timeLoading}
                    className="w-full bg-white/10 border border-white/30 rounded-xl px-4 py-2.5 text-sm font-medium text-white outline-none focus:border-[#f4d48c] placeholder:text-[#94a3b8]"
                  />
                </div>

                {timeError && (
                  <div className="text-xs font-semibold text-[#fca5a5] border border-[#fca5a5]/45 bg-[#3b1515]/50 rounded-lg px-3 py-2">
                    {timeError}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {snap.summonedGuest ? (
                    <button
                      type="button"
                      onClick={() => {
                        setTimeModalOpen(false);
                        engineRef.current?.reopenTimeGuest();
                      }}
                      className="text-xs font-semibold text-[#7be8f2] hover:underline cursor-pointer"
                    >
                      Speak again with {snap.summonedGuest.name} ({snap.summonedGuest.yearLabel})
                    </button>
                  ) : (
                    <span className="text-xs text-[#94a3b8]">Voice greets you automatically upon arrival</span>
                  )}

                  <button
                    type="submit"
                    disabled={timeLoading || !timeYearInput.trim()}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-[#f4d48c] bg-[#f4d48c] text-[#11151d] text-xs font-bold uppercase tracking-[0.1em] hover:bg-[#ffe7aa] disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    {timeLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Tuning Gate…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Jump Through Time</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Realms Passage Overlay */}
          {realmsOpen && (
            <div
              className={`pointer-events-auto self-center w-full max-w-lg max-h-[74vh] overflow-y-auto rounded-2xl border p-6 my-auto shadow-2xl animate-gentle-in ${cardSurface}`}
            >
              <div className="flex items-start justify-between gap-4 pb-3 border-b border-white/20 mb-4">
                <div>
                  <div className="text-xs font-semibold tracking-[0.12em] uppercase text-[#f4d48c] mb-1">
                    Infinite Flat Plane · Overhead Horizon
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl tracking-wide font-bold text-white">
                    Travel Between Realms
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setRealmsOpen(false)}
                  className="p-1.5 rounded-full text-white/85 hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Close realms menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2.5">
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
                      className={`w-full text-left flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'border-[#f4d48c] bg-white/14'
                          : 'border-white/22 hover:bg-white/12 hover:border-white/45'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-display text-lg sm:text-xl font-bold tracking-wide flex items-center gap-2 text-white">
                          <span className="truncate">{r.name}</span>
                          {active && (
                            <span className="text-[11px] font-body font-bold uppercase tracking-[0.12em] text-[#f4d48c]">
                              Here
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-medium text-[#d5dde8] mt-0.5 truncate">{r.subtitle}</div>
                      </div>
                      <div className="text-right text-xs font-semibold text-[#e6edf5] shrink-0 tabular-nums">
                        <div>
                          {countVoices} voices · {countTreasures} art{countTech > 0 ? ` · ${countTech} tech` : ''}
                        </div>
                        <div className="mt-0.5 flex items-center justify-end text-[#f4d48c]">
                          <ChevronRight className="w-4 h-4" />
                        </div>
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
              className={`pointer-events-auto self-center w-full max-w-2xl max-h-[74vh] flex flex-col rounded-2xl border p-6 my-auto shadow-2xl animate-gentle-in ${cardSurface}`}
            >
              <div className="flex items-start justify-between gap-4 pb-3 border-b border-white/20">
                <div>
                  <div className="text-xs font-semibold tracking-[0.12em] uppercase text-[#f4d48c] mb-1">
                    Living Memory Hall
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl tracking-wide font-bold text-white">
                    Akashic Journal
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setJournalOpen(false)}
                  className="p-1.5 rounded-full text-white/85 hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Close journal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-5 border-b border-white/20 text-xs sm:text-sm font-semibold tracking-[0.04em] mt-2 mb-4 overflow-x-auto">
                {(
                  [
                    { id: 'voices', label: `Voices (${metCount}/${TOTAL_VOICES})` },
                    { id: 'scrolls', label: `Library Scrolls (${savedScrolls.length})` },
                    { id: 'artifacts', label: `Treasures & Art (${artifactCount}/${TOTAL_ARTIFACTS})` },
                    { id: 'records', label: `Records (${recordCount}/${TOTAL_RECORDS})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setJournalTab(tab.id)}
                    className={`pb-2.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                      journalTab === tab.id
                        ? 'border-[#f4d48c] text-[#f4d48c] font-bold'
                        : 'border-transparent text-[#cbd5e1] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="overflow-y-auto pr-1 flex-1 space-y-4">
                {journalTab === 'voices' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3">
                    {CHARACTERS.map((ch) => {
                      const met = snap.metIds.includes(ch.id);
                      return (
                        <div
                          key={ch.id}
                          className={`pb-3 border-b border-white/14 ${met ? '' : 'opacity-65'}`}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-display text-base font-bold text-white">
                              {met ? ch.name : 'Undiscovered Voice'}
                            </span>
                            <span className="text-[11px] font-semibold text-[#f4d48c] shrink-0">
                              {REALM_META[ch.realm].name}
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#cbd5e1] mt-0.5">
                            {ch.role}
                          </div>
                          {met && (
                            <p className="text-xs leading-relaxed text-[#e8eef5] mt-1.5">
                              {ch.journalSummary}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {journalTab === 'scrolls' && (
                  <div className="space-y-3">
                    {savedScrolls.length === 0 ? (
                      <p className="text-sm font-medium text-[#d5dde8] py-6 text-center">
                        Approach any library lectern across the eight realms to draw an original manuscript.
                      </p>
                    ) : (
                      savedScrolls.map((sc) => (
                        <div key={sc.id} className="pb-3.5 border-b border-white/16 last:border-b-0">
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="font-display text-lg font-bold tracking-wide text-white">{sc.title}</span>
                            <span className="text-xs font-semibold tabular-nums text-[#f4d48c] whitespace-nowrap">
                              {sc.realmName} · {sc.frequencyHz} Hz
                            </span>
                          </div>
                          <p className="text-sm leading-relaxed text-[#e8eef5] mt-1.5">{sc.content}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {journalTab === 'artifacts' && (
                  <div className="space-y-3">
                    {ARTIFACTS.map((art) => {
                      const found = snap.artifactIds.includes(art.id);
                      return (
                        <div
                          key={art.id}
                          className={`pb-3.5 border-b border-white/16 last:border-b-0 ${
                            found ? '' : 'opacity-65'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="font-display text-lg font-bold tracking-wide text-white">
                              {found ? art.title : 'Uninspected Mural / Artifact'}
                            </span>
                            <span className="text-xs font-semibold tabular-nums text-[#f4d48c] whitespace-nowrap">
                              {REALM_META[art.realm].name} · {art.frequencyHz} Hz
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#cbd5e1] mt-0.5">
                            {artifactKindLabel(art.kind)}
                          </div>
                          {found && (
                            <p className="text-sm leading-relaxed text-[#e8eef5] mt-1.5">{art.description}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {journalTab === 'records' && (
                  <div className="space-y-3">
                    {DISCOVERY_NODES.map((node) => {
                      const unlocked = snap.discoveredIds.includes(node.id);
                      return (
                        <div
                          key={node.id}
                          className={`pb-3.5 border-b border-white/16 last:border-b-0 ${
                            unlocked ? '' : 'opacity-65'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="font-display text-lg font-bold tracking-wide text-white">
                              {unlocked ? node.title : 'Unawakened Resonance'}
                            </span>
                            <span className="text-xs font-semibold tabular-nums text-[#f4d48c] whitespace-nowrap">
                              {node.theme} · {node.frequencyHz} Hz
                            </span>
                          </div>
                          {unlocked && (
                            <p className="text-sm leading-relaxed text-[#e8eef5] mt-1.5">{node.insight}</p>
                          )}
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
              <div
                className={`pointer-events-auto w-full max-w-xl rounded-2xl border p-5 sm:p-6 animate-gentle-in ${cardSurface}`}
              >
                {(() => {
                  const ch = snap.activeCharacter;
                  const guest = snap.activeTimeGuest;
                  const displayName = ch ? ch.name : guest!.name;
                  const displayRole = ch ? ch.role : `${guest!.role} · ${guest!.yearLabel}`;
                  const suggestions = ch ? ch.choices.map((c) => c.label) : guest!.suggestions;

                  return (
                    <>
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div>
                          <div className="text-xs font-semibold tracking-[0.09em] uppercase text-[#f4d48c] mb-1 flex items-center gap-1.5">
                            {guest ? <Clock className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                            <span>{displayRole}</span>
                          </div>
                          <h2 className="font-display text-2xl sm:text-[28px] font-bold leading-tight tracking-[0.03em] text-white">
                            {displayName}
                          </h2>
                          {guest && (
                            <div className="text-xs font-medium text-[#9fe6f0] mt-0.5">{guest.eraAtmosphere}</div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              if (!speechSupported) {
                                setChatError('Speech recognition is not supported in this browser. Please type below.');
                                return;
                              }
                              setHandsFree((v) => !v);
                            }}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-all ${
                              handsFree
                                ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200 shadow-[0_0_15px_rgba(52,211,153,0.35)]'
                                : 'border-white/30 bg-white/8 text-white/90 hover:border-[#f4d48c] hover:text-[#f4d48c]'
                            }`}
                            title="Toggle Hands-Free Live Voice Chat (V)"
                          >
                            {handsFree ? (
                              <Mic className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
                            ) : (
                              <MicOff className="w-3.5 h-3.5" />
                            )}
                            <span className="hidden sm:inline">{handsFree ? 'Hands-Free ON' : 'Hands-Free (V)'}</span>
                            <span className="sm:hidden">{handsFree ? 'ON' : 'Voice'}</span>
                          </button>

                          {speaking ? (
                            <button
                              type="button"
                              onClick={stopSpeaking}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#f4d48c]/65 bg-[#f4d48c]/18 text-xs font-bold text-[#f4d48c] hover:bg-[#f4d48c] hover:text-[#11151d] cursor-pointer transition-colors"
                              title="Stop speaking"
                            >
                              <Square className="w-3 h-3 fill-current" />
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
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-white/30 bg-white/8 text-xs font-semibold text-white/90 hover:border-[#f4d48c] hover:text-[#f4d48c] cursor-pointer transition-colors"
                                title="Hear last response aloud"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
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
                            className="p-1.5 rounded-full text-white/85 hover:text-white hover:bg-white/10 cursor-pointer"
                            aria-label="Close dialogue"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      {/* Conversation transcript */}
                      <div
                        ref={chatScrollRef}
                        className="max-h-56 overflow-y-auto space-y-3 pr-1 mb-3.5"
                      >
                        {activeMessages.map((msg, i) => (
                          <div key={i} className="space-y-1">
                            <div
                              className={`text-[15px] leading-relaxed font-medium ${
                                msg.role === 'user' ? 'text-right text-[#f4d48c] italic' : 'text-left text-white'
                              }`}
                            >
                              {msg.role === 'user' ? `“${msg.text}”` : msg.text}
                            </div>
                            {msg.role === 'model' && msg.citations && msg.citations.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6de3f0] uppercase tracking-wider">
                                  <Globe className="w-3 h-3 text-[#6de3f0]" /> Live Web:
                                </span>
                                {msg.citations.slice(0, 3).map((cit, cIdx) => (
                                  <a
                                    key={cIdx}
                                    href={cit.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/8 hover:bg-white/16 text-[#e0f7fa] text-[11px] font-medium border border-[#5adbe6]/35 transition-colors"
                                  >
                                    <span className="max-w-[130px] truncate">{cit.title || 'Source'}</span>
                                    <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}

                        {/* Hands-free listening indicator & live voice preview */}
                        {handsFree && (
                          <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-3.5 py-2.5 text-xs flex items-center justify-between gap-3 animate-gentle-in">
                            <div className="flex items-center gap-2.5 text-emerald-200 font-medium overflow-hidden">
                              <span className="relative flex h-2.5 w-2.5 shrink-0">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                              </span>
                              <span className="truncate">
                                {speaking
                                  ? `${displayName} is speaking…`
                                  : interimText
                                    ? `Hearing: “${interimText}”`
                                    : 'Hands-Free Listening · Speak naturally anytime…'}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setHandsFree(false)}
                              className="text-[11px] font-semibold uppercase text-emerald-300 hover:text-white underline cursor-pointer shrink-0"
                            >
                              Pause
                            </button>
                          </div>
                        )}

                        {(greetLoading || chatLoading) && (
                          <div className="flex items-center gap-2 text-sm font-medium text-[#d5dde8] py-1">
                            <Loader2 className="w-4 h-4 animate-spin text-[#f4d48c]" />
                            <span>
                              {greetLoading
                                ? `${displayName} turns to greet you…`
                                : 'Searching the live web & answering…'}
                            </span>
                          </div>
                        )}
                        {chatError && (
                          <div className="text-xs font-semibold text-[#fca5a5] border border-[#fca5a5]/45 bg-[#3b1515]/50 rounded-lg px-3 py-2 flex items-center justify-between gap-3">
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
                          <div className="flex flex-col sm:flex-row gap-2 mb-3">
                            {suggestions.map((label) => (
                              <button
                                key={label}
                                type="button"
                                onClick={() => sendCharacterMessage(label)}
                                className="text-left px-3.5 py-2 rounded-xl border border-[#f4d48c]/45 bg-white/8 text-xs sm:text-[13px] font-semibold text-white leading-snug hover:bg-white/16 transition-colors cursor-pointer flex-1"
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
                        className="flex items-center gap-2 pt-2.5 border-t border-white/18"
                      >
                        <input
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder={`Ask ${displayName} anything…`}
                          disabled={chatLoading || greetLoading}
                          className="flex-1 bg-white/10 border border-white/30 rounded-full px-4 py-2.5 text-sm font-medium text-white outline-none focus:border-[#f4d48c] placeholder:text-[#cbd5e1]"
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
                          className={`p-2.5 rounded-full border transition-colors cursor-pointer ${
                            handsFree
                              ? 'border-emerald-400 bg-emerald-500/30 text-emerald-200'
                              : 'border-white/30 bg-white/10 text-white/80 hover:text-white hover:border-[#f4d48c]'
                          }`}
                          title="Hands-Free Voice Mode (V)"
                          aria-label="Hands-free voice mode"
                        >
                          <Mic className="w-4 h-4" />
                        </button>
                        <button
                          type="submit"
                          disabled={chatLoading || greetLoading || !chatInput.trim()}
                          className="p-2.5 rounded-full border border-[#f4d48c]/70 bg-[#f4d48c]/18 text-white hover:bg-[#f4d48c] hover:text-[#11151d] disabled:opacity-40 cursor-pointer transition-colors"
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

            {/* Interactive Resonance Tech Station Console Card */}
            {!journalOpen && !realmsOpen && !timeModalOpen && !snap.activeCharacter && !snap.activeTimeGuest && snap.activeTech && (
              <div
                className={`pointer-events-auto w-full max-w-xl rounded-2xl border p-5 sm:p-6 animate-gentle-in ${cardSurface}`}
              >
                {(() => {
                  const tech = snap.activeTech;
                  const activeHz = snap.techFrequencies[tech.id] ?? tech.defaultHz;
                  return (
                    <>
                      <div className="flex items-start justify-between gap-4 mb-2.5">
                        <div>
                          <div className="text-xs font-semibold tracking-[0.1em] uppercase text-[#f4d48c] flex items-center gap-1.5 mb-1">
                            <Activity className="w-3.5 h-3.5" />
                            <span>Interactive Instrument</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{activeHz} Hz Active</span>
                          </div>
                          <h2 className="font-display text-2xl sm:text-[26px] font-bold leading-tight tracking-[0.02em] text-white">
                            {tech.name}
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => engineRef.current?.closeOverlay()}
                          className="p-1.5 rounded-full text-white/85 hover:text-white hover:bg-white/10 cursor-pointer"
                          aria-label="Close instrument console"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      <p className="text-sm font-medium leading-relaxed text-[#e8eef5] mb-4">{tech.description}</p>

                      <div className="space-y-2.5">
                        {tech.modes.map((mode) => {
                          const selected = activeHz === mode.hz;
                          return (
                            <button
                              key={mode.hz}
                              type="button"
                              onClick={() => engineRef.current?.tuneTechStation(tech.id, mode.hz)}
                              className={`w-full text-left px-4 py-3 rounded-xl border transition-colors cursor-pointer ${
                                selected
                                  ? 'border-[#f4d48c] bg-white/16'
                                  : 'border-white/22 hover:bg-white/10 hover:border-white/45'
                              }`}
                            >
                              <div className="flex items-baseline justify-between gap-3">
                                <span className="font-display text-lg font-bold tracking-wide text-white">{mode.label}</span>
                                <span className="text-xs font-bold tabular-nums text-[#f4d48c]">{mode.hz} Hz</span>
                              </div>
                              <p className="text-xs font-medium text-[#d8e1eb] mt-0.5 leading-relaxed">{mode.effect}</p>
                            </button>
                          );
                        })}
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
                  className={`pointer-events-auto w-full max-w-lg rounded-2xl border p-5 sm:p-6 animate-gentle-in ${cardSurface}`}
                >
                  <div className="flex items-start justify-between gap-4 mb-2.5">
                    <div>
                      <div className="text-xs font-semibold tracking-[0.1em] uppercase text-[#f4d48c] flex items-center gap-2 mb-1">
                        <Gem className="w-3.5 h-3.5" />
                        <span>{artifactKindLabel(snap.activeArtifact.kind)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{snap.activeArtifact.frequencyHz} Hz</span>
                      </div>
                      <h2 className="font-display text-2xl sm:text-[26px] font-bold leading-tight tracking-[0.02em] text-white">
                        {snap.activeArtifact.title}
                      </h2>
                      <div className="text-xs font-semibold text-[#cbd5e1] mt-0.5">{snap.activeArtifact.subtitle}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.closeOverlay()}
                      className="p-1.5 rounded-full text-white/85 hover:text-white hover:bg-white/10 cursor-pointer"
                      aria-label="Close inspection"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <p className="text-[15px] font-medium leading-relaxed text-[#f1f5f9] mb-3.5">
                    {snap.activeArtifact.description}
                  </p>
                  <div className="text-sm font-medium italic text-[#f4d48c] pt-3 border-t border-white/18">
                    “{snap.activeArtifact.wisdom}”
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
                  className={`pointer-events-auto w-full max-w-xl rounded-2xl border p-5 sm:p-6 animate-gentle-in ${cardSurface}`}
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <div className="text-xs font-semibold tracking-[0.1em] uppercase text-[#f4d48c] flex items-center gap-1.5 mb-1">
                        <Library className="w-3.5 h-3.5" />
                        <span>{snap.activeLectern.libraryName}</span>
                      </div>
                      <h2 className="font-display text-2xl sm:text-[26px] font-bold leading-tight tracking-[0.02em] text-white">
                        {activeScroll ? activeScroll.title : snap.activeLectern.label}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.closeOverlay()}
                      className="p-1.5 rounded-full text-white/85 hover:text-white hover:bg-white/10 cursor-pointer"
                      aria-label="Close scroll"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {scrollLoading && (
                    <div className="flex items-center gap-2.5 py-6 text-sm font-medium text-[#e2e8f0]">
                      <Loader2 className="w-4 h-4 animate-spin text-[#f4d48c]" />
                      <span>Retrieving an unsealed manuscript from the archive…</span>
                    </div>
                  )}

                  {scrollError && (
                    <div className="text-xs font-semibold text-[#fca5a5] border border-[#fca5a5]/45 bg-[#3b1515]/50 rounded-lg px-3 py-2.5 mb-3">
                      {scrollError}
                    </div>
                  )}

                  {activeScroll && !scrollLoading && (
                    <>
                      <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[#f4d48c] mb-2">
                        {activeScroll.category} · {activeScroll.frequencyHz} Hz
                      </div>
                      <p className="text-[15px] font-medium leading-relaxed text-[#f1f5f9] mb-3.5">{activeScroll.content}</p>
                      <div className="text-sm font-medium italic text-[#f4d48c] pt-3 border-t border-white/18 mb-4">
                        “{activeScroll.reflection}”
                      </div>
                    </>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => fetchLibraryScroll(snap.activeLectern!)}
                      disabled={scrollLoading}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#f4d48c]/65 bg-white/8 text-xs font-bold tracking-[0.06em] text-white hover:bg-[#f4d48c] hover:text-[#11151d] disabled:opacity-45 cursor-pointer transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Draw Another Scroll</span>
                    </button>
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
                  className={`pointer-events-auto w-full max-w-lg rounded-2xl border p-5 sm:p-6 animate-gentle-in ${cardSurface}`}
                >
                  <div className="flex items-start justify-between gap-4 mb-2.5">
                    <div>
                      <div className="text-xs font-semibold tracking-[0.1em] uppercase text-[#f4d48c] flex items-center gap-2 mb-1">
                        <span>{snap.activeNode.theme}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{snap.activeNode.frequencyHz} Hz</span>
                      </div>
                      <h2 className="font-display text-2xl sm:text-[26px] font-bold leading-tight tracking-[0.02em] text-white">
                        {snap.activeNode.title}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.closeOverlay()}
                      className="p-1.5 rounded-full text-white/85 hover:text-white hover:bg-white/10 cursor-pointer"
                      aria-label="Close insight"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <p className="text-[15px] font-medium leading-relaxed text-[#f1f5f9] mb-3.5">{snap.activeNode.insight}</p>
                  <div className="text-sm font-medium italic text-[#f4d48c] pt-3 border-t border-white/18">
                    “{snap.activeNode.echo}”
                  </div>
                </div>
              )}

            {/* Grand Awakening Finale Payoff Banner */}
            {!showOverlayCard && snap.finaleActive && !finaleDismissed && (
              <div
                className={`pointer-events-auto w-full max-w-md text-center rounded-2xl border px-6 py-4 animate-gentle-in ${cardSurface}`}
              >
                <div className="text-xs font-bold tracking-[0.12em] uppercase text-[#f4d48c] mb-1">
                  Sanctuary Harmonized
                </div>
                <p className="font-display text-2xl font-bold tracking-wide text-white mb-1.5">
                  The little-known truth is the big reality.
                </p>
                <p className="text-sm font-medium leading-relaxed text-[#e2e8f0] mb-3">
                  Every realm, library, and luminous voice now resonates together in one continuous chord.
                </p>
                <button
                  type="button"
                  onClick={() => setFinaleDismissed(true)}
                  className="px-5 py-2 rounded-full border border-[#f4d48c] text-xs font-bold tracking-[0.06em] text-white hover:bg-[#f4d48c] hover:text-[#11151d] cursor-pointer transition-colors"
                >
                  Continue Exploring
                </button>
              </div>
            )}

            {/* Contextual Proximity Prompts */}
            {!showOverlayCard && snap.nearbyCharacter && (
              <button
                type="button"
                onClick={() => engineRef.current?.interactNearby()}
                className={`pointer-events-auto px-5 py-2.5 rounded-full border text-xs tracking-[0.06em] transition-colors cursor-pointer animate-gentle-in ${surfaceControlBg}`}
              >
                <span>Speak with {snap.nearbyCharacter.name}</span>
                <span aria-hidden="true" className="mx-2 opacity-50">
                  ·
                </span>
                <span className="opacity-85">Press E</span>
              </button>
            )}

            {!showOverlayCard && !snap.nearbyCharacter && snap.nearTimeGuest && snap.summonedGuest && (
              <button
                type="button"
                onClick={() => engineRef.current?.interactNearby()}
                className={`pointer-events-auto px-5 py-2.5 rounded-full border text-xs tracking-[0.06em] transition-colors cursor-pointer animate-gentle-in ${surfaceControlBg}`}
              >
                <span>
                  Speak with {snap.summonedGuest.name} ({snap.summonedGuest.yearLabel})
                </span>
                <span aria-hidden="true" className="mx-2 opacity-50">
                  ·
                </span>
                <span className="opacity-85">Press E</span>
              </button>
            )}

            {!showOverlayCard &&
              !snap.nearbyCharacter &&
              !snap.nearTimeGuest &&
              snap.nearTimeMachine && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactNearby()}
                  className={`pointer-events-auto px-5 py-2.5 rounded-full border text-xs tracking-[0.06em] transition-colors cursor-pointer animate-gentle-in ${surfaceControlBg}`}
                >
                  <span>Open Chronos Time Machine</span>
                  <span aria-hidden="true" className="mx-2 opacity-50">
                    ·
                  </span>
                  <span className="opacity-85">Press E</span>
                </button>
              )}

            {!showOverlayCard &&
              !snap.nearbyCharacter &&
              !snap.nearTimeGuest &&
              !snap.nearTimeMachine &&
              snap.nearbyTech && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactNearby()}
                  className={`pointer-events-auto px-5 py-2.5 rounded-full border text-xs tracking-[0.06em] transition-colors cursor-pointer animate-gentle-in ${surfaceControlBg}`}
                >
                  <span>Operate {snap.nearbyTech.name}</span>
                  <span aria-hidden="true" className="mx-2 opacity-50">
                    ·
                  </span>
                  <span className="opacity-85">Press E</span>
                </button>
              )}

            {!showOverlayCard &&
              !snap.nearbyCharacter &&
              !snap.nearTimeGuest &&
              !snap.nearTimeMachine &&
              !snap.nearbyTech &&
              snap.nearbyArtifact && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactNearby()}
                  className={`pointer-events-auto px-5 py-2.5 rounded-full border text-xs tracking-[0.06em] transition-colors cursor-pointer animate-gentle-in ${surfaceControlBg}`}
                >
                  <span>Inspect {snap.nearbyArtifact.title}</span>
                  <span aria-hidden="true" className="mx-2 opacity-50">
                    ·
                  </span>
                  <span className="opacity-85">Press E</span>
                </button>
              )}

            {!showOverlayCard &&
              !snap.nearbyCharacter &&
              !snap.nearTimeGuest &&
              !snap.nearTimeMachine &&
              !snap.nearbyTech &&
              !snap.nearbyArtifact &&
              snap.nearbyLectern && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactNearby()}
                  className={`pointer-events-auto px-5 py-2.5 rounded-full border text-xs tracking-[0.06em] transition-colors cursor-pointer animate-gentle-in ${surfaceControlBg}`}
                >
                  <span>Read {snap.nearbyLectern.label}</span>
                  <span aria-hidden="true" className="mx-2 opacity-50">
                    ·
                  </span>
                  <span className="opacity-85">Press E</span>
                </button>
              )}

            {!showOverlayCard &&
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
                  className={`pointer-events-auto px-5 py-2.5 rounded-full border text-xs tracking-[0.06em] transition-colors cursor-pointer animate-gentle-in ${surfaceControlBg}`}
                >
                  <span>{snap.nearbyNode.title}</span>
                  <span aria-hidden="true" className="mx-2 opacity-50">
                    ·
                  </span>
                  <span className="opacity-85">Press E</span>
                </button>
              )}

            {!showOverlayCard &&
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
                  className={`pointer-events-auto px-5 py-2.5 rounded-full border text-xs tracking-[0.06em] transition-colors cursor-pointer animate-gentle-in ${surfaceControlBg}`}
                >
                  <span>Sit Around the Fire</span>
                  <span aria-hidden="true" className="mx-2 opacity-50">
                    ·
                  </span>
                  <span className="opacity-85">Press E</span>
                </button>
              )}

            {!showOverlayCard && snap.sittingAtFire && (
              <div
                className={`pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-4 py-2.5 rounded-full border animate-gentle-in ${cardSurface}`}
              >
                <span className="text-[11px] tracking-[0.08em] uppercase opacity-75 px-1">Council Hearth</span>
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactCharacterById('chief-sitting-bear')}
                  className="px-3.5 py-1.5 rounded-full border border-white/25 text-xs hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Chief Sitting Bear
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.interactCharacterById('grandmother-water')}
                  className="px-3.5 py-1.5 rounded-full border border-white/25 text-xs hover:bg-white/15 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Grandmother Running Water
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.standFromCampfire()}
                  className="px-3.5 py-1.5 rounded-full border border-white/20 text-xs opacity-80 hover:opacity-100 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Stand Up (Esc)
                </button>
              </div>
            )}

            {!showOverlayCard &&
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
                  className={`pointer-events-auto px-5 py-2.5 rounded-full border text-xs tracking-[0.06em] transition-colors cursor-pointer animate-gentle-in ${surfaceControlBg}`}
                >
                  <span>{isDark ? 'Ascend to the Courtyard' : 'Step Through the Veil'}</span>
                  <span aria-hidden="true" className="mx-2 opacity-50">
                    ·
                  </span>
                  <span className="opacity-85">Press E</span>
                </button>
              )}

            {/* Subtle Desktop Control Hint */}
            {!isTouchDevice && !showOverlayCard && (
              <div
                className="text-xs font-semibold tracking-[0.04em] px-4 py-1.5 rounded-full bg-[#0e131c]/88 border border-white/25 text-white shadow-[0_4px_16px_rgba(0,0,0,0.45)]"
              >
                WASD Move · Shift Sprint · Drag or Click to Look · E Interact · T Time Gate · Space Pulse · R Realms · J Journal
              </div>
            )}
          </div>

          {/* Aetheric Pulse Button */}
          <button
            type="button"
            onClick={() => engineRef.current?.emitAetherPulse()}
            className={`pointer-events-auto fixed right-5 bottom-6 flex items-center gap-2 px-4 py-3 rounded-full border text-xs tracking-[0.08em] uppercase transition-colors cursor-pointer ${surfaceControlBg}`}
            title="Emit Aetheric Pulse (Space)"
            aria-label="Emit Aetheric Pulse"
          >
            <Radio className="w-4 h-4" />
            <span>Pulse</span>
          </button>

          {/* Mobile Touch Virtual Joystick */}
          {isTouchDevice && (
            <div
              ref={joystickBaseRef}
              onPointerDown={handleJoyDown}
              onPointerMove={handleJoyMove}
              onPointerUp={handleJoyUp}
              onPointerCancel={handleJoyUp}
              className={`pointer-events-auto fixed left-5 bottom-6 w-24 h-24 rounded-full border flex items-center justify-center touch-none ${
                isDark
                  ? 'bg-[#121c2c]/62 border-[#7fdce6]/32'
                  : 'bg-[#2a241c]/58 border-[#f4dba4]/34'
              }`}
              aria-label="Movement joystick"
            >
              <div
                ref={joystickKnobRef}
                className={`w-10 h-10 rounded-full border ${
                  isDark
                    ? 'bg-[#7fdce6]/42 border-[#c2f2f7]/60'
                    : 'bg-[#f4dba4]/46 border-[#fff3d2]/65'
                }`}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
