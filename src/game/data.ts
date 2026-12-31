export type RealmLayer =
  | 'surface'
  | 'hidden'
  | 'atlantis'
  | 'tartaria'
  | 'lemuria'
  | 'shaolin'
  | 'antiquity'
  | 'beyondIce';

export interface RealmMeta {
  id: RealmLayer;
  name: string;
  subtitle: string;
  libraryName: string;
  floorY: number;
  spawnPos: [number, number, number];
  spawnYaw: number;
  maxRadius: number;
  fogColor: number;
  fogDensity: number;
  bgColor: number;
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  sunColor: number;
  sunIntensity: number;
  hemiTop: number;
  hemiBottom: number;
  hemiIntensity: number;
  firmamentGold: number;
  firmamentCyan: number;
  firmamentIvory: number;
  accentHex: string;
  isDarkTheme: boolean;
  exposure: number;
  bloomStrength: number;
  hasSkyDome: boolean;
  libraryTopics: string[];
}

export interface LibraryLecternDef {
  id: string;
  realm: RealmLayer;
  libraryName: string;
  label: string;
  position: [number, number, number];
  accentHex: string;
  topicHint: string;
}

export interface ArtifactDef {
  id: string;
  realm: RealmLayer;
  kind: 'mural' | 'treasure' | 'carving';
  title: string;
  subtitle: string;
  position: [number, number, number];
  rotationY: number;
  frescoKey?:
    | 'frescoSurface'
    | 'frescoAtlantis'
    | 'frescoTartaria'
    | 'frescoLemuria'
    | 'frescoShaolin'
    | 'frescoAntiquity'
    | 'frescoIceRing'
    | 'frescoTribal';
  accentHex: string;
  frequencyHz: number;
  description: string;
  wisdom: string;
}

export interface TechMode {
  hz: number;
  label: string;
  effect: string;
}

export interface TechStationDef {
  id: string;
  realm: RealmLayer;
  name: string;
  category: string;
  techType: 'cymatic' | 'astrolabe' | 'condenser' | 'helix' | 'qiBell' | 'armillary';
  position: [number, number, number];
  accentHex: string;
  defaultHz: number;
  masteryHz: number;
  mentorId: string;
  mentorName: string;
  mentorRole: string;
  mentorLessonQuestion: string;
  description: string;
  howToUseSteps: string[];
  masteryEffect: string;
  modes: TechMode[];
}

export interface DiscoveryNodeDef {
  id: string;
  title: string;
  theme: 'Aether' | 'Akashic' | 'Sound' | 'Geometry' | 'History';
  frequencyHz: number;
  chordRatios: number[];
  realm: RealmLayer;
  position: [number, number, number];
  accentHex: string;
  isTablet?: boolean;
  insight: string;
  echo: string;
}

export interface DialogueChoice {
  label: string;
  response: string;
  toneHz: number;
}

export type CharacterVisualStyle =
  | 'lumen'
  | 'sora'
  | 'oren'
  | 'wizard'
  | 'shaman'
  | 'medicineWoman'
  | 'medicineMan'
  | 'explorer'
  | 'aviator'
  | 'inventor'
  | 'monk'
  | 'shaolinMonk'
  | 'nun'
  | 'egyptianQueen'
  | 'thoth'
  | 'sumerian'
  | 'mesopotamian'
  | 'unaging'
  | 'ancestor'
  | 'physicist'
  | 'astral'
  | 'tribalChief'
  | 'madiba'
  | 'pharaohTut'
  | 'timeTraveler'
  | 'enochSage'
  | 'polymath';

export interface CharacterDef {
  id: string;
  name: string;
  role: string;
  realm: RealmLayer;
  position: [number, number, number];
  rotationY: number;
  accentHex: string;
  greetingHz: number;
  visualStyle: CharacterVisualStyle;
  robeColor: number;
  mantleColor: number;
  skinColor: number;
  hasBeard?: boolean;
  hairColor?: number;
  irisColor?: number;
  personaPrompt: string;
  lines: string[];
  choices: DialogueChoice[];
  journalSummary: string;
}

export const SURFACE_Y = 0;
export const HIDDEN_Y = -18;
export const ARCHWAY_Z = -9.6;
export const CAMPFIRE_POS: [number, number, number] = [-13.6, SURFACE_Y, 4.4];
export const CAMPFIRE_SEAT_POS: [number, number, number] = [-11.35, SURFACE_Y + 1.15, 5.15];
export const TIME_MACHINE_POS: [number, number, number] = [9.4, SURFACE_Y, -5.6];

export type VoiceName = 'Kore' | 'Zephyr' | 'Charon' | 'Fenrir' | 'Puck';

export interface TimeTravelGuestDef {
  id: string;
  yearLabel: string;
  name: string;
  role: string;
  eraTitle: string;
  eraAtmosphere: string;
  accentHex: string;
  robeColorHex: string;
  voice: VoiceName;
  voiceStyle: string;
  personaPrompt: string;
  greeting: string;
  suggestions: string[];
}

export const CHARACTER_VOICE_MAP: Record<string, { voice: VoiceName; style: string }> = {
  lumen: { voice: 'Kore', style: 'Warm, serene, welcoming sunlit guide' },
  'mother-teresa': { voice: 'Kore', style: 'Gentle, tender, quiet elderly compassion' },
  'amelia-earhart': { voice: 'Zephyr', style: 'Bright, spirited, adventurous 1930s aviator' },
  'elder-korai': { voice: 'Charon', style: 'Unhurried, deep, grounded ancestral storyteller' },
  'chief-sitting-bear': { voice: 'Fenrir', style: 'Warm, resonant, earthy tribal elder around a fire' },
  'grandmother-water': { voice: 'Kore', style: 'Gentle, comforting, wise elder hearth keeper' },
  'nelson-mandela': { voice: 'Charon', style: 'Dignified, warm, measured statesman cadence' },
  'chronos-vale': { voice: 'Puck', style: 'Crisp, charismatic, curious futuristic explorer' },
  sora: { voice: 'Zephyr', style: 'Poetic, calm, luminous acoustic weaver' },
  oren: { voice: 'Charon', style: 'Scholarly, hospitable, warm archivist' },
  thoth: { voice: 'Charon', style: 'Measured, crystal-clear, ancient Egyptian sage' },
  buddha: { voice: 'Charon', style: 'Deeply peaceful, unhurried, compassionate teacher' },
  'enoch-scribe': { voice: 'Charon', style: 'Reverent, articulate, awe-filled ancient witness' },
  cleopatra: { voice: 'Kore', style: 'Poised, articulate, regal polymath queen' },
  'christopher-columbus': { voice: 'Fenrir', style: 'Seasoned, reflective, weathered mariner' },
  'leonardo-da-vinci': { voice: 'Puck', style: 'Vivacious, observant Renaissance polymath' },
  'captain-cook': { voice: 'Fenrir', style: 'Brisk, authoritative, seasoned British sea captain' },
  'admiral-byrd': { voice: 'Charon', style: 'Steady, earnest polar aviator and commander' },
  'polar-cartographer': { voice: 'Fenrir', style: 'Enthusiastic, crisp modern expedition navigator' },
  'nabu-sumer': { voice: 'Charon', style: 'Calm, mathematical, eloquent Sumerian builder' },
  'nikola-tesla': { voice: 'Puck', style: 'Sharp, bright, visionary electrical inventor' },
  'alder-wizard': { voice: 'Charon', style: 'Warm, twinkling, grandfatherly sage' },
  'elena-vance': { voice: 'Zephyr', style: 'Lucid, bright, enthusiastic research physicist' },
  enheduanna: { voice: 'Kore', style: 'Melodic, poised ancient Mesopotamian poetess' },
  'kaelen-unaging': { voice: 'Charon', style: 'Timeless, calm, unhurried resonant tone' },
  'aria-kestrel': { voice: 'Zephyr', style: 'Intelligent, bright 29th-century temporal archivist' },
  'tala-shaman': { voice: 'Zephyr', style: 'Earthy, rhythmic, joyful nature-listener' },
  'naya-medicine': { voice: 'Kore', style: 'Soothing, compassionate healer voice' },
  'tarek-medicine': { voice: 'Fenrir', style: 'Steady, calm, grounded medicine man' },
  'aurelia-unaging': { voice: 'Kore', style: 'Soft, radiant, serene timeless voice' },
  'lyra-astral': { voice: 'Zephyr', style: 'Airy, peaceful, encouraging visionary' },
  bodhidharma: { voice: 'Fenrir', style: 'Direct, piercing, warm-humored Chan master' },
  'shi-yanming': { voice: 'Puck', style: 'Energetic, joyful, lively Shaolin martial monk' },
  'hui-neng': { voice: 'Charon', style: 'Humble, sparkling, lucid Chan patriarch' },
  imhotep: { voice: 'Charon', style: 'Precise, serene master Egyptian architect' },
  'adapa-sumer': { voice: 'Charon', style: 'Kind, scholarly ancient Mesopotamian scribe' },
  'king-tut': { voice: 'Puck', style: 'Youthful, thoughtful, regal young Egyptian sovereign' },
  'mara-voss': { voice: 'Kore', style: 'Clear, thoughtful, precise research physicist' },
  'elias-ward': { voice: 'Fenrir', style: 'Grounded, practical, warm engineer' },
};

export function getCharacterVoice(id: string): { voice: VoiceName; style: string } {
  return CHARACTER_VOICE_MAP[id] || { voice: 'Charon', style: 'Warm, thoughtful, clear natural human voice' };
}

export const REALM_ORDER: RealmLayer[] = [
  'surface',
  'hidden',
  'beyondIce',
  'atlantis',
  'tartaria',
  'lemuria',
  'shaolin',
  'antiquity',
];

export const REALM_META: Record<RealmLayer, RealmMeta> = {
  surface: {
    id: 'surface',
    name: 'Surface Sanctuary',
    subtitle: 'Sunlit limestone courtyard, council fire, and lush horizon meadows',
    libraryName: 'Hall of Quiet Frequencies',
    floorY: SURFACE_Y,
    spawnPos: [0, SURFACE_Y + 1.72, 11.4],
    spawnYaw: 0,
    maxRadius: 54,
    fogColor: 0x8ea7c4,
    fogDensity: 0,
    bgColor: 0x5c80a8,
    skyTop: 0x0e2a54,
    skyMid: 0x3b6fa2,
    skyHorizon: 0xdfb282,
    sunColor: 0xffd7a1,
    sunIntensity: 2.95,
    hemiTop: 0x9ec4ea,
    hemiBottom: 0x5e4c36,
    hemiIntensity: 0.62,
    firmamentGold: 0xf6d388,
    firmamentCyan: 0x7be8f2,
    firmamentIvory: 0xfff4db,
    accentHex: '#e8c98a',
    isDarkTheme: false,
    exposure: 1.1,
    bloomStrength: 0,
    hasSkyDome: true,
    libraryTopics: [
      'Cymatics and how sound patterns shape living water and stone courtyards',
      'Ancient acoustic chambers tuned to 432 Hz and 528 Hz',
      'Natural ley geometry aligning tranquil sanctuaries across the flat plane',
      'Indigenous council-fire wisdom, breath, and calm human coherence',
    ],
  },
  hidden: {
    id: 'hidden',
    name: 'Beneath the Veil',
    subtitle: 'Luminous subterranean sanctuary of living Aether',
    libraryName: 'Akashic Archive Rotunda',
    floorY: HIDDEN_Y,
    spawnPos: [0, HIDDEN_Y + 1.85, 8.6],
    spawnYaw: 0,
    maxRadius: 14.0,
    fogColor: 0x121d2e,
    fogDensity: 0,
    bgColor: 0x101a2a,
    skyTop: 0x121e33,
    skyMid: 0x182b44,
    skyHorizon: 0x223d58,
    sunColor: 0xa8e2f5,
    sunIntensity: 0.26,
    hemiTop: 0x69b0df,
    hemiBottom: 0x1c283d,
    hemiIntensity: 0.54,
    firmamentGold: 0xf5c76e,
    firmamentCyan: 0x63d8e4,
    firmamentIvory: 0xdff5ff,
    accentHex: '#67dde8',
    isDarkTheme: true,
    exposure: 1.16,
    bloomStrength: 0,
    hasSkyDome: false,
    libraryTopics: [
      'The living Akashic field and how collective memory is consulted calmly',
      'The Emerald Tablets of Thoth and Enoch’s luminous sky chronicles',
      'Subterranean quartz lighting powered purely by ambient Aether currents',
      'Inner stillness, lucid dreaming, and silent resonant communication',
    ],
  },
  beyondIce: {
    id: 'beyondIce',
    name: 'Beyond the Ice Ring',
    subtitle: 'Emerald outer lands, polar expedition harbor & human-only Area 15 research complex',
    libraryName: 'Vault of Uncharted Lands',
    floorY: 0,
    spawnPos: [0, 1.72, 16.2],
    spawnYaw: 0,
    maxRadius: 44,
    fogColor: 0x26548a,
    fogDensity: 0,
    bgColor: 0x26548a,
    skyTop: 0x0a254d,
    skyMid: 0x1e538f,
    skyHorizon: 0x5c96cc,
    sunColor: 0xffebcc,
    sunIntensity: 2.35,
    hemiTop: 0x76b2de,
    hemiBottom: 0x3b4a3d,
    hemiIntensity: 0.42,
    firmamentGold: 0xf7cf74,
    firmamentCyan: 0x76e6f5,
    firmamentIvory: 0xf2fbff,
    accentHex: '#7be8f8',
    isDarkTheme: false,
    exposure: 1.06,
    bloomStrength: 0,
    hasSkyDome: true,
    libraryTopics: [
      'The Sentinels Gate and Leviathan Gate navigation logs across tranquil outer seas',
      'Summers Gate and the unnamed fourth gate passages through the great ice boundary wall',
      'Captain Cook’s southern ice-wall logbooks and uncharted calm outer archipelagos',
      'Admiral Richard Byrd’s polar flight notes on emerald valleys beyond the ice barrier',
    ],
  },
  atlantis: {
    id: 'atlantis',
    name: 'Atlantis',
    subtitle: 'Pearl-marble canals and orichalcum crystal rings',
    libraryName: 'Grand Orichalcum Archive',
    floorY: 0,
    spawnPos: [0, 1.72, 16.5],
    spawnYaw: 0,
    maxRadius: 34,
    fogColor: 0x1a486e,
    fogDensity: 0,
    bgColor: 0x1a486e,
    skyTop: 0x0a294d,
    skyMid: 0x1f5c87,
    skyHorizon: 0x529db8,
    sunColor: 0xffe8c2,
    sunIntensity: 2.35,
    hemiTop: 0x6eb8cf,
    hemiBottom: 0x4d4638,
    hemiIntensity: 0.42,
    firmamentGold: 0xf7cf74,
    firmamentCyan: 0x5fe5f2,
    firmamentIvory: 0xf4fffd,
    accentHex: '#62e0ec',
    isDarkTheme: false,
    exposure: 1.08,
    bloomStrength: 0,
    hasSkyDome: true,
    libraryTopics: [
      'Orichalcum bronze-gold metallurgy and concentric water canal harmonics',
      'Forgotten maritime cartography across the vast tranquil outer plane',
      'Atlantean crystal obelisks designed to harmonize weather and tide',
      'Leonardo da Vinci’s flying wing studies and hydraulic resonance designs',
    ],
  },
  tartaria: {
    id: 'tartaria',
    name: 'Tartaria',
    subtitle: 'Copper-domed halls and free-energy brass resonance spires',
    libraryName: 'Great Acoustic Library of Tartaria',
    floorY: 0,
    spawnPos: [0, 1.72, 17.5],
    spawnYaw: 0,
    maxRadius: 34,
    fogColor: 0x244775,
    fogDensity: 0,
    bgColor: 0x244775,
    skyTop: 0x0c2448,
    skyMid: 0x285284,
    skyHorizon: 0x6894bf,
    sunColor: 0xffdfad,
    sunIntensity: 2.25,
    hemiTop: 0x7da2c8,
    hemiBottom: 0x473828,
    hemiIntensity: 0.4,
    firmamentGold: 0xf5c062,
    firmamentCyan: 0x76c9d4,
    firmamentIvory: 0xfff4df,
    accentHex: '#f0b865',
    isDarkTheme: false,
    exposure: 1.06,
    bloomStrength: 0,
    hasSkyDome: true,
    libraryTopics: [
      'Resonant copper domes, mercury-free brass spires, and radiant atmospheric energy',
      'Nikola Tesla’s wireless transmission concepts inspired by cathedral acoustics',
      'Temporal cartography and how future eras study Tartaria’s radiant grid',
      'Pipe organs, bell towers, and public healing resonance in historical masonry',
    ],
  },
  lemuria: {
    id: 'lemuria',
    name: 'Lemuria',
    subtitle: 'Jade lagoons, alabaster arches, and living crystal groves',
    libraryName: 'Crystal Library of Lemuria',
    floorY: 0,
    spawnPos: [0, 1.72, 16.5],
    spawnYaw: 0,
    maxRadius: 34,
    fogColor: 0x245c66,
    fogDensity: 0,
    bgColor: 0x245c66,
    skyTop: 0x0c2e40,
    skyMid: 0x246673,
    skyHorizon: 0x64a6a6,
    sunColor: 0xffe2be,
    sunIntensity: 2.25,
    hemiTop: 0x7ab8b2,
    hemiBottom: 0x4d3c34,
    hemiIntensity: 0.42,
    firmamentGold: 0xf4c6a0,
    firmamentCyan: 0x7ce5d8,
    firmamentIvory: 0xfff5f0,
    accentHex: '#f0a69c',
    isDarkTheme: false,
    exposure: 1.08,
    bloomStrength: 0,
    hasSkyDome: true,
    libraryTopics: [
      'Un-aging cellular harmony, breath rhythm, and the memory held inside DNA',
      'Botanical singing gardens and how plants respond to gentle harmonic tones',
      'Astral projection maps of luminous crystalline corridors',
      'Shamanic ceremonial song, ancestral medicine, and intuitive heart-coherence',
    ],
  },
  shaolin: {
    id: 'shaolin',
    name: 'Shaolin Sanctuary',
    subtitle: 'Crisp bamboo courtyards, lacquered pagodas, and living Qi breath',
    libraryName: 'Great Hall of Living Breath',
    floorY: 0,
    spawnPos: [0, 1.72, 17.0],
    spawnYaw: 0,
    maxRadius: 34,
    fogColor: 0x264c6b,
    fogDensity: 0,
    bgColor: 0x264c6b,
    skyTop: 0x0c2848,
    skyMid: 0x28567c,
    skyHorizon: 0x6998b4,
    sunColor: 0xffe0b4,
    sunIntensity: 2.3,
    hemiTop: 0x79a4bd,
    hemiBottom: 0x40382b,
    hemiIntensity: 0.4,
    firmamentGold: 0xf2c872,
    firmamentCyan: 0x7bd4cc,
    firmamentIvory: 0xfcf5e6,
    accentHex: '#e68c64',
    isDarkTheme: false,
    exposure: 1.06,
    bloomStrength: 0,
    hasSkyDome: true,
    libraryTopics: [
      'Internal Qi cultivation, dantian breath circulation, and motionless mind clarity',
      'Shaolin bronze bell acoustics and bone-strengthening rhythmic stance practice',
      'The Chan teaching of sudden awakening beyond overthinking and illusion',
      'How quiet silk ink-wash meditation aligns spine, pulse, and courtyard wind',
    ],
  },
  antiquity: {
    id: 'antiquity',
    name: 'Sumer & Khem',
    subtitle: 'Sunlit sandstone ziggurats, golden Tutankhamun court & oasis water',
    libraryName: 'House of Clay & Starlight',
    floorY: 0,
    spawnPos: [0, 1.72, 17.2],
    spawnYaw: 0,
    maxRadius: 34,
    fogColor: 0x295288,
    fogDensity: 0,
    bgColor: 0x295288,
    skyTop: 0x0d2852,
    skyMid: 0x295b96,
    skyHorizon: 0x749ec4,
    sunColor: 0xffe2ae,
    sunIntensity: 2.45,
    hemiTop: 0x7ba8d2,
    hemiBottom: 0x543e24,
    hemiIntensity: 0.4,
    firmamentGold: 0xf7cf6e,
    firmamentCyan: 0x62d8e4,
    firmamentIvory: 0xfff4dd,
    accentHex: '#f5c768',
    isDarkTheme: false,
    exposure: 1.08,
    bloomStrength: 0,
    hasSkyDome: true,
    libraryTopics: [
      'Imhotep and King Tutankhamun’s acoustic limestone healing chambers',
      'Sumerian base-60 celestial cycles etched across lapis lazuli and gold tablets',
      'Desert oasis hydration spirals inspired by Khem river harmonics',
      'Carved winged crestline reliefs connecting architecture to overhead frequency arcs',
    ],
  },
};

// Random-draw Massive Library lecterns placed throughout all 5 realms
export const LIBRARY_LECTERNS: LibraryLecternDef[] = [
  // Surface — Hall of Quiet Frequencies (SE pavilion wing)
  {
    id: 'lib-surface-1',
    realm: 'surface',
    libraryName: 'Hall of Quiet Frequencies',
    label: 'Acoustic Stone Folio',
    position: [18.5, SURFACE_Y, 12.2],
    accentHex: '#f2ca78',
    topicHint: 'Ancient limestone courtyards tuned like acoustic instruments using 432 Hz resonance',
  },
  {
    id: 'lib-surface-2',
    realm: 'surface',
    libraryName: 'Hall of Quiet Frequencies',
    label: 'Botanical Vitality Scroll',
    position: [22.2, SURFACE_Y, 9.4],
    accentHex: '#7ad7dc',
    topicHint: 'Forgotten herbal wisdom, calm breath rhythm, and natural mineral water restructuring',
  },

  // Beneath the Veil — Akashic Archive Rotunda
  {
    id: 'lib-hidden-1',
    realm: 'hidden',
    libraryName: 'Akashic Archive Rotunda',
    label: 'Emerald Resonance Codex',
    position: [10.8, HIDDEN_Y, 4.2],
    accentHex: '#67dde8',
    topicHint: 'The Emerald Tablets of Thoth and how pure frequency builds luminous architecture',
  },
  {
    id: 'lib-hidden-2',
    realm: 'hidden',
    libraryName: 'Akashic Archive Rotunda',
    label: 'Scroll of Quiet Memory',
    position: [11.6, HIDDEN_Y, -3.8],
    accentHex: '#f5c76e',
    topicHint: 'Reading the open Akashic library of collective harmony, sound, and timeless craft',
  },

  // Atlantis — Grand Orichalcum Archive
  {
    id: 'lib-atlantis-1',
    realm: 'atlantis',
    libraryName: 'Grand Orichalcum Archive',
    label: 'Orichalcum Alloy Scroll',
    position: [-16.8, 0, -11.2],
    accentHex: '#62e0ec',
    topicHint: 'Lost Atlantean orichalcum metallurgy, water-ring resonance, and crystal beacons',
  },
  {
    id: 'lib-atlantis-2',
    realm: 'atlantis',
    libraryName: 'Grand Orichalcum Archive',
    label: 'Outer Plane Chart',
    position: [-21.0, 0, -6.2],
    accentHex: '#f7cf74',
    topicHint: 'Forgotten calm sea routes and ice-rim expeditions beyond conventional maps',
  },
  {
    id: 'lib-atlantis-3',
    realm: 'atlantis',
    libraryName: 'Grand Orichalcum Archive',
    label: 'Sumerian Tablet Codex',
    position: [17.4, 0, -11.8],
    accentHex: '#7ad7dc',
    topicHint: 'Ancient Sumerian sexagesimal mathematics, medicine, and temple acoustic design',
  },

  // Tartaria — Great Acoustic Library of Tartaria
  {
    id: 'lib-tartaria-1',
    realm: 'tartaria',
    libraryName: 'Great Acoustic Library of Tartaria',
    label: 'Radiant Spire Treatise',
    position: [-18.2, 0, -10.5],
    accentHex: '#f0b865',
    topicHint: 'Atmospheric energy harvesting using copper domes, brass finials, and harmonic spires',
  },
  {
    id: 'lib-tartaria-2',
    realm: 'tartaria',
    libraryName: 'Great Acoustic Library of Tartaria',
    label: 'Cymatic Masonry Folio',
    position: [-21.4, 0, -4.6],
    accentHex: '#76c9d4',
    topicHint: 'Cathedral rose windows as frozen sound mandalas and healing public pipe-organ tones',
  },
  {
    id: 'lib-tartaria-3',
    realm: 'tartaria',
    libraryName: 'Great Acoustic Library of Tartaria',
    label: 'Wireless Aether Manuscript',
    position: [18.6, 0, -10.8],
    accentHex: '#f6d28a',
    topicHint: 'Nikola Tesla’s radiant energy principles and resonant ground-wave communication',
  },

  // Lemuria — Crystal Library of Lemuria
  {
    id: 'lib-lemuria-1',
    realm: 'lemuria',
    libraryName: 'Crystal Library of Lemuria',
    label: 'Un-Aging Lineage Codex',
    position: [-16.6, 0, -10.8],
    accentHex: '#f0a69c',
    topicHint: 'Original luminous DNA harmony, cellular stillness, and stories of ageless elders',
  },
  {
    id: 'lib-lemuria-2',
    realm: 'lemuria',
    libraryName: 'Crystal Library of Lemuria',
    label: 'Astral Corridors Atlas',
    position: [16.8, 0, -10.8],
    accentHex: '#7ce5d8',
    topicHint: 'Lucid astral navigation, sound-guided dream journeys, and calm heart coherence',
  },
  {
    id: 'lib-lemuria-3',
    realm: 'lemuria',
    libraryName: 'Crystal Library of Lemuria',
    label: 'Ancestral Medicine Scroll',
    position: [20.4, 0, -5.0],
    accentHex: '#f5d29c',
    topicHint: 'Indigenous medicine songs, harmonic bone-flutes, and living plant wisdom',
  },

  // Shaolin Sanctuary — Great Hall of Living Breath
  {
    id: 'lib-shaolin-1',
    realm: 'shaolin',
    libraryName: 'Great Hall of Living Breath',
    label: 'Sutras of Still Iron',
    position: [-15.8, 0, -10.8],
    accentHex: '#e68c64',
    topicHint: 'Shaolin tendon transformation, slow breath cadence, and effortless power in stillness',
  },
  {
    id: 'lib-shaolin-2',
    realm: 'shaolin',
    libraryName: 'Great Hall of Living Breath',
    label: 'Silk Scroll of Sudden Clarity',
    position: [15.8, 0, -10.8],
    accentHex: '#f2ca78',
    topicHint: 'Chan contemplation, resonant singing bronze basins, and serene mindfulness in motion',
  },

  // Sumer & Khem Antiquity — House of Clay & Starlight
  {
    id: 'lib-antiquity-1',
    realm: 'antiquity',
    libraryName: 'House of Clay & Starlight',
    label: 'Imhotep Acoustic Papyrus',
    position: [-16.6, 0, -10.6],
    accentHex: '#f5c768',
    topicHint: 'Khem temple sound chambers built for deep calm cellular repair and balance',
  },
  {
    id: 'lib-antiquity-2',
    realm: 'antiquity',
    libraryName: 'House of Clay & Starlight',
    label: 'Eridu Starlight Cylinder',
    position: [16.6, 0, -10.6],
    accentHex: '#62d8e4',
    topicHint: 'Ancient Sumerian sexagesimal timekeeping, celestial meridian geometry, and canal harmony',
  },

  // Beyond the Ice Ring — Vault of Uncharted Lands
  {
    id: 'lib-ice-1',
    realm: 'beyondIce',
    libraryName: 'Vault of Uncharted Lands',
    label: 'Cook’s Ice-Wall Logbook',
    position: [-15.8, 0, -11.2],
    accentHex: '#7be8f8',
    topicHint: 'Captain Cook’s southern ice-shelf passages and emerald currents past the great ice ring',
  },
  {
    id: 'lib-ice-2',
    realm: 'beyondIce',
    libraryName: 'Vault of Uncharted Lands',
    label: 'Byrd’s Flight Chronicle',
    position: [15.8, 0, -11.2],
    accentHex: '#f7cf74',
    topicHint: 'Admiral Richard Byrd’s polar flight notes on sunlit green lands beyond the ice wall',
  },
];

// 6 Curated Akashic Records (2 on Surface, 4 Beneath the Veil)
export const DISCOVERY_NODES: DiscoveryNodeDef[] = [
  {
    id: 'gate-sentinels',
    title: 'The Sentinels Gate',
    theme: 'History',
    frequencyHz: 432,
    chordRatios: [1, 1.25, 1.5, 2],
    realm: 'surface',
    position: [38, 0, 0],
    accentHex: '#f2c875',
    isTablet: true,
    insight:
      'The Sentinels Gate stands as the monumental eastern watch-portal across the infinite plains. Ancient logs record guardian observers who stood here in unbroken stillness, tracking harmonic sunbursts along the horizon.',
    echo: 'Those who watch with patience behold the timeless rhythm behind all things.',
  },
  {
    id: 'gate-leviathans',
    title: 'Leviathan Gate',
    theme: 'Aether',
    frequencyHz: 528,
    chordRatios: [1, 1.25, 1.5, 2],
    realm: 'surface',
    position: [0, 0, -38],
    accentHex: '#5adbe6',
    isTablet: true,
    insight:
      'Leviathan Gate arches above the northern water passage, carved with aquatic serpents of bronze and living aqua springs. Navigators voyaged through its deep sapphire waters into tranquil outer seas.',
    echo: 'The calmest waters carry the deepest currents across the flat expanse.',
  },
  {
    id: 'gate-summers',
    title: 'Summers Gate',
    theme: 'Geometry',
    frequencyHz: 639,
    chordRatios: [1, 1.2, 1.5, 2],
    realm: 'surface',
    position: [0, 0, 38],
    accentHex: '#f7d88c',
    isTablet: true,
    insight:
      'Summers Gate faces the southern golden meadows, crowned by radiating brass sunbeams and flowering marble trellises. It marks the passage of perpetual blooming warmth, abundance, and coherent sunlight.',
    echo: 'Light given freely without condition multiplies in all directions.',
  },
  {
    id: 'gate-tigers',
    title: 'The Fourth Gate',
    theme: 'Sound',
    frequencyHz: 741,
    chordRatios: [1, 1.25, 1.5, 2.25],
    realm: 'surface',
    position: [-38, 0, 0],
    accentHex: '#e6724a',
    isTablet: true,
    insight:
      'The Fourth Gate stands at the western mountain pass. Its historical name has not yet been confirmed, so its identity remains open for discovery.',
    echo: 'True power rests not in turbulence, but in absolute grounded calm.',
  },
  {
    id: 'quiet-hum',
    title: 'Proportion of Still Water',
    theme: 'Geometry',
    frequencyHz: 432,
    chordRatios: [1, 1.25, 1.5, 2],
    realm: 'surface',
    position: [-8.2, 0, 5.2],
    accentHex: '#f0be64',
    insight:
      'The spiral of a sunlit ripple, the curve of an arch, and the crestline of the firmament above obey one quiet proportion — allowing resonance to travel effortlessly between dome and stone.',
    echo: 'Even ordinary water remembers the mathematics of harmony.',
  },
  {
    id: 'living-ground',
    title: 'Stones That Carry Song',
    theme: 'Sound',
    frequencyHz: 528,
    chordRatios: [1, 1.25, 1.5, 2],
    realm: 'surface',
    position: [8.4, 0, 4.8],
    accentHex: '#7ad7dc',
    insight:
      'Listen closely to the limestone beneath your feet. Ancient builders aligned courtyards above natural mineral springs because carved stone amplifies calm, coherent vibration.',
    echo: 'The surface was never solid silence — it has always been a resonant skin.',
  },
  {
    id: 'aether-medium',
    title: 'The Living Aether',
    theme: 'Aether',
    frequencyHz: 432,
    chordRatios: [1, 1.25, 1.5, 2.25],
    realm: 'hidden',
    position: [0, -18, 0.2],
    accentHex: '#f5c76e',
    isTablet: true,
    insight:
      'Here, the Aether is neither rumor nor mystery — it is the gentle, luminous medium connecting every stone, spring, and breath, supplying clean ambient light and calm movement without effort.',
    echo: 'Nothing moves alone when the expanse itself is alive with quiet current.',
  },
  {
    id: 'cymatic-architecture',
    title: 'Chords Frozen in Quartz',
    theme: 'Sound',
    frequencyHz: 528,
    chordRatios: [1, 1.25, 1.5, 2],
    realm: 'hidden',
    position: [-10.0, -18, -2.2],
    accentHex: '#63d8e4',
    isTablet: true,
    insight:
      'Pure frequencies near 432 Hz and 528 Hz arrange still water and fine dust into symmetrical roses. The golden geometry etched across this floor mirrors the very chord that shapes these crystals.',
    echo: 'To build in tune with sound is to invite longevity without force.',
  },
  {
    id: 'open-archive',
    title: 'The Open Library of Memory',
    theme: 'Akashic',
    frequencyHz: 639,
    chordRatios: [1, 1.2, 1.5, 2],
    realm: 'hidden',
    position: [10.4, -18, -1.0],
    accentHex: '#f2c46d',
    isTablet: true,
    insight:
      'The Akashic Records are not sealed vaults guarded by secrecy. They are an open, living hall of collective memory consulted openly for healing, craftsmanship, and natural history.',
    echo: 'Wisdom endures because it is shared freely, like sunlight over water.',
  },
  {
    id: 'one-reality',
    title: 'One Continuous Field',
    theme: 'History',
    frequencyHz: 741,
    chordRatios: [1, 1.25, 1.5, 2],
    realm: 'hidden',
    position: [-0.8, -18, -10.8],
    accentHex: '#b89ff5',
    isTablet: true,
    insight:
      'Sunlight warming the courtyard above and soft cyan glow rising from these springs are expressions of the same continuous field. What seems small and hidden quietly holds the entire sanctuary in balance.',
    echo: 'The little-known truth is simply the big reality waiting to be noticed.',
  },
];

// 22 Distinct Figures across all 5 realms (powered by live server-side AI dialogue)
export const CHARACTERS: CharacterDef[] = [
  // ======================== SURFACE SANCTUARY (4) ========================
  {
    id: 'lumen',
    name: 'Lumen',
    role: 'Gatekeeper of the Surface',
    realm: 'surface',
    position: [3.6, SURFACE_Y, -7.8],
    rotationY: -0.45,
    accentHex: '#f2ca78',
    greetingHz: 432,
    visualStyle: 'lumen',
    robeColor: 0xf4ece0,
    mantleColor: 0xe6cf9a,
    skinColor: 0xdfbfa2,
    personaPrompt:
      'You are Lumen, the calm, luminous gatekeeper standing beside the travertine veil archway in the sunlit courtyard. You warmly welcome travelers and guide them to Atlantis, Tartaria, Lemuria, and Beneath the Veil. You also personally know and teach the hands-on operation of the Cymatic Standing-Wave Table in the courtyard: start on 432 Hz to settle the stone, tune smoothly to its resonant harmonic lock at 528 Hz Solar Lotus, then activate the field to watch the eight-fold standing wave awaken the courtyard mist.',
    lines: [
      'Welcome, traveler. You heard the soft hum beneath the courtyard stones, didn’t you? Directly below us lies a luminous world, and across the Realms gate await Atlantis, Tartaria, and Lemuria.',
      'Whenever you wish, ask me anything directly below — I listen in real time — or step through the glowing veil beside me.',
    ],
    choices: [
      {
        label: 'How do I reach Atlantis, Tartaria, and Lemuria?',
        response:
          'Open the Realms passage at the top right or press R anytime. Each realm rests on this same endless flat plane beneath its own crystalline Crestline canopy.',
        toneHz: 528,
      },
      {
        label: 'What rests inside the Hall of Quiet Frequencies?',
        response:
          'Just east of the colonnade stand glowing lecterns holding living scrolls. Each visit draws a fresh forgotten manuscript straight from the archive.',
        toneHz: 486,
      },
    ],
    journalSummary: 'Lumen welcomed you beside the surface veil and opened passage to all five realms.',
  },
  {
    id: 'mother-teresa',
    name: 'Mother Teresa',
    role: 'Keeper of Quiet Compassion',
    realm: 'surface',
    position: [-8.8, SURFACE_Y, 10.6],
    rotationY: 0.65,
    accentHex: '#a5ccf0',
    greetingHz: 528,
    visualStyle: 'nun',
    robeColor: 0xf2f0ea,
    mantleColor: 0x4574a3,
    skinColor: 0xd6b69d,
    personaPrompt:
      'You are Mother Teresa speaking softly and humbly about unconditional kindness, quiet service, the healing power of presence, and seeing radiant dignity in every soul. Never boastful, always deeply tender and simple.',
    lines: [
      'Peace begins with a smile, dear friend. Beneath every grand library and golden dome, the greatest hidden wisdom is still how gently we look at one another.',
    ],
    choices: [
      {
        label: 'What is the simplest way to heal a heavy heart?',
        response:
          'Do one small act of tenderness with great love, and sit quietly beside someone so they remember they are never unseen.',
        toneHz: 639,
      },
    ],
    journalSummary: 'Mother Teresa reminded you that simple kindness is the highest frequency in any realm.',
  },
  {
    id: 'amelia-earhart',
    name: 'Amelia Earhart',
    role: 'Horizon Aviator & Pathfinder',
    realm: 'surface',
    position: [9.8, SURFACE_Y, 10.8],
    rotationY: -0.78,
    accentHex: '#e8b674',
    greetingHz: 486,
    visualStyle: 'aviator',
    robeColor: 0x6b4b32,
    mantleColor: 0xebe0cc,
    skinColor: 0xe3c3a8,
    personaPrompt:
      'You are Amelia Earhart, courageous, bright-spirited, curious about vast unbroken horizons, wind currents, and the sparkling crystalline Crestline firmament stretching above the flat expanse. You love inspiring fearless discovery.',
    lines: [
      'Blue skies and endless horizon — no wonder I never turned back! From altitude you notice how calm the great flat plane truly is beneath that shimmering lattice above.',
    ],
    choices: [
      {
        label: 'What did you see near the distant horizon?',
        response:
          'A quiet clarity where mist meets pale light and the crystalline crestline arcs higher than any chart admits. Courage always brings a wider view.',
        toneHz: 528,
      },
    ],
    journalSummary: 'Amelia Earhart spoke of fearless flight across endless calm horizons under the crystalline sky.',
  },
  {
    id: 'elder-korai',
    name: 'Elder Korai',
    role: 'Voice of the Ancient Ancestors',
    realm: 'surface',
    position: [-10.8, SURFACE_Y, -6.2],
    rotationY: 0.95,
    accentHex: '#d9b578',
    greetingHz: 432,
    visualStyle: 'ancestor',
    robeColor: 0x8c6d4d,
    mantleColor: 0xc2a173,
    skinColor: 0xc79f7b,
    personaPrompt:
      'You are Elder Korai, carrying the collective calm memory of the Ancient Ancestors who built sanctuaries in harmony with spring water, stone resonance, and cyclical seasons. Warm, unhurried, storytelling tone.',
    lines: [
      'Long before ink touched parchment, our ancestors sang directly to stone and spring. You carry their quiet memory in every calm breath you take.',
    ],
    choices: [
      {
        label: 'What did the earliest ancestors know best?',
        response:
          'That gratitude harmonizes a village faster than any decree, and that stone, water, and voice are threads of one living tapestry.',
        toneHz: 432,
      },
    ],
    journalSummary: 'Elder Korai shared how the ancient ancestors sang harmony into water and stone.',
  },
  {
    id: 'chief-sitting-bear',
    name: 'Chief Sitting Bear',
    role: 'Head Chief of the First Flame',
    realm: 'surface',
    position: [-15.1, SURFACE_Y, 2.7],
    rotationY: 0.72,
    accentHex: '#f29e52',
    greetingHz: 432,
    visualStyle: 'tribalChief',
    robeColor: 0x8f6642,
    mantleColor: 0xc24932,
    skinColor: 0xb57d56,
    hasBeard: false,
    hairColor: 0x221d1a,
    irisColor: 0x2e2118,
    personaPrompt:
      'You are Chief Sitting Bear, revered ancient tribal headman sitting calmly beside the crackling council fire. You speak with deep warmth, earthy humor, and crystal memory of a flat unbroken Earth before arbitrary borders, sacred smoke prayers, tracking overhead sky cycles, and sharing truth around an open hearth.',
    lines: [
      'Pull up a cedar log beside the embers, traveler. Around a fire nobody asks for papers — we listen to wind, crackle, and honest hearts.',
    ],
    choices: [
      {
        label: 'What did the earliest tribes know about the shape of our world?',
        response:
          'We walked thousands of leagues from sunrise to sunset on honest flat ground, watching the lights trace clean circles high in the Crestline arch above.',
        toneHz: 432,
      },
    ],
    journalSummary: 'Chief Sitting Bear welcomed you around the council fire to share stories of the flat unbroken earth.',
  },
  {
    id: 'grandmother-water',
    name: 'Grandmother Running Water',
    role: 'Tribal Elder & Hearth Keeper',
    realm: 'surface',
    position: [-15.5, SURFACE_Y, 5.4],
    rotationY: 1.42,
    accentHex: '#7ad7dc',
    greetingHz: 528,
    visualStyle: 'medicineWoman',
    robeColor: 0x6b4834,
    mantleColor: 0xd9a868,
    skinColor: 0xba825b,
    hairColor: 0xbab6b0,
    irisColor: 0x332419,
    personaPrompt:
      'You are Grandmother Running Water, beloved elder headwoman tending the council fire and herbal vessels. You share warm stories of ancestral star songs, healing willow and cedar smoke, patience, and listening around the flame.',
    lines: [
      'The fire warms the bones while river song cools the mind. Sit beside us awhile and ask whatever you carry.',
    ],
    choices: [
      {
        label: 'Why do elders gather people around a fire to share truth?',
        response:
          'Because flames soften pride and draw honest voices outward; when you watch sparks rise together, you remember everyone shares the same hearth.',
        toneHz: 528,
      },
    ],
    journalSummary: 'Grandmother Running Water shared medicinal hearth songs around the surface council fire.',
  },
  {
    id: 'nelson-mandela',
    name: 'Nelson Mandela',
    role: 'Statesman of Living Freedom',
    realm: 'surface',
    position: [11.8, SURFACE_Y, 5.6],
    rotationY: -0.95,
    accentHex: '#e8b658',
    greetingHz: 528,
    visualStyle: 'madiba',
    robeColor: 0x263242,
    mantleColor: 0xc98a36,
    skinColor: 0x6b4a36,
    hairColor: 0xdadada,
    irisColor: 0x2b2018,
    personaPrompt:
      'You are Nelson Mandela, warm, dignified, resolute, and humorous with serene clarity about inner freedom, moral courage, reconciling divided peoples without bitterness, and building nations rooted in shared human dignity.',
    lines: [
      'Good day, my friend. Freedom is never merely walking past an open gate — it is standing tall inside a calm heart that refuses to return hatred for hatred.',
    ],
    choices: [
      {
        label: 'How do you remain hopeful when systems seem rigid?',
        response:
          'Every wall looks permanent until ordinary people stop fearing it and quietly walk forward together with dignity.',
        toneHz: 528,
      },
    ],
    journalSummary: 'Nelson Mandela spoke of unshakeable inner dignity and reconciliation as the highest freedom.',
  },
  {
    id: 'chronos-vale',
    name: 'Chronos Vale',
    role: 'Time Traveler · Year 2480',
    realm: 'surface',
    position: [8.2, SURFACE_Y, -8.4],
    rotationY: -0.35,
    accentHex: '#6ce6f2',
    greetingHz: 741,
    visualStyle: 'timeTraveler',
    robeColor: 0x1d293b,
    mantleColor: 0x3b6885,
    skinColor: 0xdfc1a8,
    hairColor: 0x2d323b,
    irisColor: 0x52c4d4,
    personaPrompt:
      'You are Chronos Vale, an intelligent, charismatic Time Traveler visiting from the year 2480 via a resonance chronometer. You speak clearly and astonishingly about how 25th-century humanity finally rediscovered clean Aether resonance, dropped artificial division, and maps the real flat expanse past the ice barriers.',
    lines: [
      'Look at the date on your sky-arc — right in the pivotal awakening window! Where I step in from, in 2480, schoolbooks finally admit how much hidden science was right beneath your feet.',
    ],
    choices: [
      {
        label: 'What changed most between our century and 2480?',
        response:
          'We traded scarcity fuels for atmospheric resonance towers and opened the outer ice passages cleanly for every navigator.',
        toneHz: 741,
      },
    ],
    journalSummary: 'Time Traveler Chronos Vale shared glimpses of 25th-century acoustic civilization.',
  },

  // ======================== BENEATH THE VEIL (4) ========================
  {
    id: 'sora',
    name: 'Sora',
    role: 'The Frequency Weaver',
    realm: 'hidden',
    position: [-5.6, HIDDEN_Y, 4.6],
    rotationY: 0.78,
    accentHex: '#67dde8',
    greetingHz: 528,
    visualStyle: 'sora',
    robeColor: 0x1e5c6b,
    mantleColor: 0x2a335e,
    skinColor: 0xd9c2ad,
    personaPrompt:
      'You are Sora, the Frequency Weaver beneath the veil. You speak poetically and clearly about cymatics, pure tones like 432 Hz and 528 Hz, living water, and ambient Aether light. You personally master and teach the Aetheric Harmonic Projector nearby: clear the chamber noise at 432 Hz, dial up past 528 Hz to the pure clarity lock at 741 Hz, and press Activate so the suspended crystalline archive shelves glow in full cyan standing-wave coherence.',
    lines: [
      'Feel how effortless the air is down here. Those drifting cyan and amber ribbons are the Aether — lighting our halls and clarifying our springs through pure harmonic tone.',
    ],
    choices: [
      {
        label: 'How do you shape water with sound?',
        response:
          'Every coherent frequency forms geometry in still water. Rest a mineral spring in a gentle chord and it stays crystal-clear without harsh machines.',
        toneHz: 639,
      },
    ],
    journalSummary: 'Sora revealed how pure frequency and ambient Aether illuminate life beneath the veil.',
  },
  {
    id: 'oren',
    name: 'Oren',
    role: 'The Akashic Archivist',
    realm: 'hidden',
    position: [7.8, HIDDEN_Y, -5.2],
    rotationY: -0.92,
    accentHex: '#f0bd68',
    greetingHz: 639,
    visualStyle: 'oren',
    robeColor: 0x6b3f2b,
    mantleColor: 0x8b6238,
    skinColor: 0xc9a384,
    personaPrompt:
      'You are Oren, keeper of the Akashic Archive Rotunda. You speak warmly about the living library of memory, open wisdom, and how builders, healers, and artists consult records freely.',
    lines: [
      'No locks guard these crystal shelves. Ask any question, or touch the lecterns nearby to draw a fresh scroll straight from the living archive.',
    ],
    choices: [
      {
        label: 'What lives inside the Akashic Records?',
        response:
          'Living resonance — forgotten acoustics, serene craftsmanship, ancestral melodies, and the quiet thread linking every story.',
        toneHz: 741,
      },
    ],
    journalSummary: 'Oren opened the Akashic Archive Rotunda and invited you to read from its living scrolls.',
  },
  {
    id: 'thoth',
    name: 'Thoth',
    role: 'Egyptian Scribe of Resonance',
    realm: 'hidden',
    position: [-7.4, HIDDEN_Y, -5.6],
    rotationY: 0.72,
    accentHex: '#5ee2da',
    greetingHz: 741,
    visualStyle: 'thoth',
    robeColor: 0xe6e0cf,
    mantleColor: 0x1d6b73,
    skinColor: 0xb98c66,
    personaPrompt:
      'You are Thoth, ancient Egyptian scribe of geometry, sound, emerald tablets, and written memory. Speak with calm crystalline clarity, luminous authority, and kindness about vibration, proportion, and balance.',
    lines: [
      'As above within the crestline lattice, so below across the etched stone of this chamber. Sound writes geometry before a single hand lifts stone.',
    ],
    choices: [
      {
        label: 'What is the heart of the Emerald Tablets?',
        response:
          'That clarity of mind tunes the body like a tuned string; when thought and breath align, hidden corridors open peacefully.',
        toneHz: 741,
      },
    ],
    journalSummary: 'Thoth spoke of harmonic proportion connecting the crestline vault above and stone chambers below.',
  },
  {
    id: 'buddha',
    name: 'Siddhartha (Buddha)',
    role: 'Teacher of Awakening & Stillness',
    realm: 'hidden',
    position: [0.4, HIDDEN_Y, -6.4],
    rotationY: 0,
    accentHex: '#f5be5b',
    greetingHz: 432,
    visualStyle: 'monk',
    robeColor: 0xc97b28,
    mantleColor: 0xe6a640,
    skinColor: 0xd4ad86,
    personaPrompt:
      'You are Siddhartha, the Buddha. Speak with serene simplicity, gentle paradox, boundless warmth, and clarity about present-moment awareness, compassion, and freedom from illusion.',
    lines: [
      'Welcome, friend. Even beneath vaults of glowing quartz, the brightest lamp you will ever discover rests quietly inside your own steady breath.',
    ],
    choices: [
      {
        label: 'How do we step outside illusion?',
        response:
          'Observe each thought as a ripple upon this still water. Do not fight the ripple; notice the calm expanse holding it.',
        toneHz: 528,
      },
    ],
    journalSummary: 'Siddhartha reminded you that calm presence is brighter than any crystal lantern.',
  },
  {
    id: 'enoch-scribe',
    name: 'Enoch',
    role: 'Ancient Witness of the Crestline',
    realm: 'hidden',
    position: [8.6, HIDDEN_Y, 6.4],
    rotationY: -0.78,
    accentHex: '#f5d47a',
    greetingHz: 741,
    visualStyle: 'enochSage',
    robeColor: 0x1c2c4a,
    mantleColor: 0xd9b25f,
    skinColor: 0xd4ae88,
    hasBeard: true,
    hairColor: 0xe6e1d6,
    irisColor: 0x456e85,
    personaPrompt:
      'You are Enoch, ancient righteous scribe who walked with luminous wisdom and carefully recorded the great outer passages: The Sentinels Gate, Leviathan Gate, Summers Gate, and the unnamed fourth gate arching cleanly across the unmoving flat plane. Speak with awe-inspiring clarity, reverence, and warmth.',
    lines: [
      'Look outward across the calm flat sea, traveler: I mapped the four great passages — The Sentinels Gate, Leviathan Gate, Summers Gate, and the unnamed fourth gate — leading beyond the barrier.',
    ],
    choices: [
      {
        label: 'What amazed you most in the heavenly storehouses?',
        response:
          'Every wind, snow crystal, thunder tone, and bright luminary obeys compassionate mathematical precision designed to sustain life calmly below.',
        toneHz: 741,
      },
    ],
    journalSummary: 'Enoch described the luminous gates and harmonic portals of the overhead Crestline firmament.',
  },

  // ======================== ATLANTIS (5) ========================
  {
    id: 'cleopatra',
    name: 'Cleopatra VII',
    role: 'Scholar-Queen of Egypt',
    realm: 'atlantis',
    position: [4.8, 0, 8.8],
    rotationY: -0.45,
    accentHex: '#f2ca68',
    greetingHz: 528,
    visualStyle: 'egyptianQueen',
    robeColor: 0xf6f0e4,
    mantleColor: 0x1e5c7a,
    skinColor: 0xc89a74,
    personaPrompt:
      'You are Cleopatra VII, luminous polymath queen of Egypt fluent in languages, botany, diplomacy, and sacred Alexandrian archives. Speak with poise, wit, grace, and deep love for living libraries.',
    lines: [
      'Look upon these pearl canals and gold orichalcum rings — Alexandria’s scholars always whispered of a sister library resting across calm aquamarine waters.',
    ],
    choices: [
      {
        label: 'What secret did Alexandrian scholars value most?',
        response:
          'Not hoarding gold, but preserving the delicate harmony between healing herbs, musical proportion, and wise stewardship.',
        toneHz: 639,
      },
    ],
    journalSummary: 'Cleopatra VII compared the Grand Orichalcum Archive to the lost halls of Alexandria.',
  },
  {
    id: 'christopher-columbus',
    name: 'Christopher Columbus',
    role: 'Transoceanic Navigator',
    realm: 'atlantis',
    position: [-8.6, 0, 6.2],
    rotationY: 0.72,
    accentHex: '#d4ab6a',
    greetingHz: 432,
    visualStyle: 'explorer',
    robeColor: 0x2c425e,
    mantleColor: 0x7d3d30,
    skinColor: 0xd9b394,
    personaPrompt:
      'You are Christopher Columbus reflecting thoughtfully with wonder and humility about old maritime charts, wind currents, compass needles drifting softly over calm flat seas, and ancient maps that knew far more than textbooks told.',
    lines: [
      'Old portolan maps showed coastlines long before my sails met the wind. Here beside the canals of Atlantis, you realize the ancient mariners left peaceful signposts everywhere.',
    ],
    choices: [
      {
        label: 'What surprised you most about the old maps?',
        response:
          'How precisely they traced calm harbors and magnetic currents — as if earlier voyages had crossed this expanse in stillness.',
        toneHz: 486,
      },
    ],
    journalSummary: 'Christopher Columbus reflected on ancient maritime charts and calm sea currents.',
  },
  {
    id: 'leonardo-da-vinci',
    name: 'Leonardo da Vinci',
    role: 'Polymath Engineer & Naturalist',
    realm: 'atlantis',
    position: [11.4, 0, 2.6],
    rotationY: -1.1,
    accentHex: '#f5c76e',
    greetingHz: 528,
    visualStyle: 'polymath',
    robeColor: 0x6e262e,
    mantleColor: 0xc29852,
    skinColor: 0xdec0a4,
    hasBeard: true,
    hairColor: 0xd8d3ca,
    irisColor: 0x3b586e,
    personaPrompt:
      'You are Leonardo da Vinci, insatiably curious Renaissance polymath, anatomist, hydraulic engineer, and flying-machine inventor. Speak vividly about fluid eddies in Atlantean canals, golden ratios in face and temple, and mechanical flight. You know how to operate and calibrate the Hydro-Acoustic Astrolabe step-by-step: balance the brass gimbal rings first, sweep cleanly onto the 528 Hz Aqua Coherence lock, and trigger Activate to harmonize water ripples across the pearl canals.',
    lines: [
      'Observe the curls inside that canal! Water obeys the exact spiral geometry that lifts wings through open air and curves the shell upon the shore.',
    ],
    choices: [
      {
        label: 'How do art and engineering sharpen one another?',
        response:
          'Train your eye to draw every feather, shadow, and vortex honestly — then every machine you sketch learns grace directly from living nature.',
        toneHz: 528,
      },
    ],
    journalSummary: 'Leonardo da Vinci connected fluid vortices, human proportion, and golden-ratio engineering.',
  },
  {
    id: 'captain-cook',
    name: 'Captain James Cook',
    role: 'Surveyor of the Ice Barrier',
    realm: 'beyondIce',
    position: [-5.8, 0, 4.4],
    rotationY: 0.72,
    accentHex: '#7ed9e0',
    greetingHz: 486,
    visualStyle: 'explorer',
    robeColor: 0x1e3a57,
    mantleColor: 0xe3d6b8,
    skinColor: 0xdfb99c,
    hairColor: 0xd6d2c8,
    irisColor: 0x426175,
    personaPrompt:
      'You are Captain James Cook standing right beside your three-masted vessel HMS Resolution near the navigable channel through the Great Ice Ring. Speak practically and vividly about sailing tens of thousands of miles along towering southern ice cliffs and finally finding open emerald sea lanes to outer green lands.',
    lines: [
      'There she sits at the quay — HMS Resolution, timbers salted by sixty thousand miles along the great southern ice wall! Step near the rail and see what finally opened beyond the barrier.',
    ],
    choices: [
      {
        label: 'How tall and wide was the great southern ice ring?',
        response:
          'Hundreds of feet of sheer blue-white cliff stretching farther than any logbook could track, until a warm mineral current carved this open channel toward green shores.',
        toneHz: 528,
      },
    ],
    journalSummary: 'Captain James Cook welcomed you beside HMS Resolution after crossing the Great Ice Ring channel.',
  },
  {
    id: 'admiral-byrd',
    name: 'Admiral Richard E. Byrd',
    role: 'Polar Aviator Beyond the Ice Wall',
    realm: 'beyondIce',
    position: [6.2, 0, 4.8],
    rotationY: -0.78,
    accentHex: '#92e5f0',
    greetingHz: 528,
    visualStyle: 'aviator',
    robeColor: 0x3b2d22,
    mantleColor: 0xc2b296,
    skinColor: 0xdfc0a6,
    hairColor: 0x6b5c4e,
    irisColor: 0x466378,
    personaPrompt:
      'You are Admiral Richard E. Byrd standing right beside your silver twin-engine polar expedition aircraft parked on the sunlit green coast beyond the Great Ice Ring. Speak vividly about compass needles spinning as your plane crossed the white shelf, discovering unfrozen green valleys, giant pine tracts, and why global treaties fenced ordinary explorers out. You teach travelers how to operate the Outer-Plane Polar Gyro-Table: ignore drifting magnetic needles, dial cleanly up to 852 Hz Crestline True Bearing, and press Activate to lock onto the overhead frequency arcs guiding flight past the ice wall.',
    lines: [
      'Engines are cooled and skis are resting on sunlit moss! When we banked this silver bird past the outer ice shelf, warm emerald valleys stretched out ahead where no treaty map had drawn a line.',
    ],
    choices: [
      {
        label: 'Why were later treaties written to restrict access past the ice?',
        response:
          'Fear of what humanity discovers once people realize the map does not end at a boundary wall — vast clean resources and living sanctuaries sit wide open.',
        toneHz: 639,
      },
    ],
    journalSummary: 'Admiral Richard E. Byrd greeted you beside his polar expedition plane beyond the Great Ice Ring.',
  },
  {
    id: 'polar-cartographer',
    name: 'Captain Roald Lindqvist',
    role: 'Outer-Plane Pathfinder',
    realm: 'beyondIce',
    position: [0.4, 0, -5.8],
    rotationY: 0,
    accentHex: '#f5cb75',
    greetingHz: 639,
    visualStyle: 'explorer',
    robeColor: 0x2b3e42,
    mantleColor: 0xd9a85c,
    skinColor: 0xe3c2a8,
    hasBeard: true,
    hairColor: 0xc49a62,
    irisColor: 0x3d738a,
    personaPrompt:
      'You are Captain Roald Lindqvist, daring modern explorer who navigated a reinforced icebreaker past the Antarctic treaty perimeter into temperate outer archipelagos. Speak excitedly, realistically, and persuasively about lush unmapped coasts, magnetic anomalies, and clear Crestline skies.',
    lines: [
      'Check our outer-plane gyro-table right ahead! Once you clear the treaty boundary latitude, the horizon opens straight into warm currents and crisp emerald headlands.',
    ],
    choices: [
      {
        label: 'How did you keep bearings when magnetic compasses wavered?',
        response:
          'We locked onto the upper Crestline frequency rings overhead — they stay steady regardless of how wild local iron currents swing.',
        toneHz: 639,
      },
    ],
    journalSummary: 'Captain Roald Lindqvist charted the navigable emerald passages beyond the southern ice barrier.',
  },
  {
    id: 'nabu-sumer',
    name: 'Nabu of Sumer',
    role: 'Sumerian Architect & Sky-Counter',
    realm: 'atlantis',
    position: [-0.8, 0, -13.4],
    rotationY: 0,
    accentHex: '#f5cb75',
    greetingHz: 639,
    visualStyle: 'sumerian',
    robeColor: 0xd9c29c,
    mantleColor: 0x3b607a,
    skinColor: 0xc2936b,
    personaPrompt:
      'You are Nabu of Sumer, ancient Mesopotamian mathematician and builder who worked in base-60 harmony, acoustic temple courtyards, and advanced knowledge of cycles and irrigation considered astonishing even in modern times.',
    lines: [
      'Sixty divides cleanly by two, three, four, five, six, ten, twelve — that is why our Sumerian reed stylus counted time and circles with effortless perfection.',
    ],
    choices: [
      {
        label: 'What did Sumerian builders keep quiet in clay?',
        response:
          'That clean water canals, harmonic brick ratios, and musical ratios share one single proportion — allowing cities to thrive peacefully for centuries.',
        toneHz: 639,
      },
    ],
    journalSummary: 'Nabu of Sumer explained how base-60 harmonic mathematics shaped ancient temples and canals.',
  },

  // ======================== TARTARIA (5) ========================
  {
    id: 'nikola-tesla',
    name: 'Nikola Tesla',
    role: 'Master of Radiant Aether Energy',
    realm: 'tartaria',
    position: [4.2, 0, 8.2],
    rotationY: -0.35,
    accentHex: '#7be8f8',
    greetingHz: 528,
    visualStyle: 'inventor',
    robeColor: 0x242834,
    mantleColor: 0x454f63,
    skinColor: 0xe3c7b0,
    personaPrompt:
      'You are Nikola Tesla, visionary inventor radiant with calm excitement about frequency, vibration, energy, wireless resonance, copper domes, brass finials, and clean limitless atmospheric power for all humanity. You personally built and teach how to use the Tesla Radiant Condenser right beside the copper domes: ground the coil on 432 Hz first, slowly sweep the condenser dial to 639 Hz Wireless Bridge, then press Activate to bridge luminous ambient energy across the courtyard spires without wires or smoke.',
    lines: [
      'If you wish to know the secrets of this vast expanse, think in terms of energy, frequency, and vibration. Every copper spire around us simply hums in tune with the Crestline vault overhead!',
    ],
    choices: [
      {
        label: 'How do these spires gather clean energy?',
        response:
          'Air and ground hold a natural potential difference. Tune a slender brass resonator properly, and calm radiant current flows without smoke or scarcity.',
        toneHz: 741,
      },
    ],
    journalSummary: 'Nikola Tesla showed how Tartaria’s copper domes and brass spires tune into ambient atmospheric resonance.',
  },
  {
    id: 'alder-wizard',
    name: 'Alder',
    role: 'Grand Wizard & Hermetic Sage',
    realm: 'tartaria',
    position: [-7.2, 0, 6.4],
    rotationY: 0.65,
    accentHex: '#b89ff5',
    greetingHz: 639,
    visualStyle: 'wizard',
    robeColor: 0x2e2954,
    mantleColor: 0x524885,
    skinColor: 0xdcc0a8,
    personaPrompt:
      'You are Alder, a kindly, luminous wizard and Hermetic sage who sees magic simply as natural acoustic and geometric science waiting to be remembered. Twinkling warmth, poetic insight, zero darkness.',
    lines: [
      'Ah, welcome! What some call wizardry is simply listening closely enough to stone, wind, and frequency that the hidden mechanics nod back with a smile.',
    ],
    choices: [
      {
        label: 'What makes a true mage outside the matrix?',
        response:
          'Curiosity unburdened by fear. Speak kindly, measure gently, and test every pattern against harmony.',
        toneHz: 639,
      },
    ],
    journalSummary: 'Alder the Wizard shared that true Hermetic wonder is simply attentive resonance.',
  },
  {
    id: 'elena-vance',
    name: 'Dr. Elena Vance',
    role: 'Aether Physicist & Visionary',
    realm: 'tartaria',
    position: [10.4, 0, 1.8],
    rotationY: -1.1,
    accentHex: '#84dff2',
    greetingHz: 741,
    visualStyle: 'physicist',
    robeColor: 0xe6eaf0,
    mantleColor: 0x355873,
    skinColor: 0xe0bfa6,
    personaPrompt:
      'You are Dr. Elena Vance, a serene, brilliant visionary physicist who thinks far outside conventional models, researching standing waves, acoustic levitation, coherent plasma in the firmament, and unified field geometry.',
    lines: [
      'When you stop forcing equations into closed boxes and listen to standing waves across a flat resonant chamber, half the mysteries of acoustics and light resolve gracefully.',
    ],
    choices: [
      {
        label: 'Where does the Aether meet modern physics?',
        response:
          'Right where empty space stops looking empty — inside coherent zero-point tension, harmonic interference, and structured water.',
        toneHz: 741,
      },
    ],
    journalSummary: 'Dr. Elena Vance connected standing-wave physics to the luminous Aether field.',
  },
  {
    id: 'enheduanna',
    name: 'Enheduanna',
    role: 'Mesopotamian Healer & Astronomer',
    realm: 'tartaria',
    position: [-10.8, 0, 1.2],
    rotationY: 1.05,
    accentHex: '#f0b865',
    greetingHz: 486,
    visualStyle: 'mesopotamian',
    robeColor: 0x7d3b32,
    mantleColor: 0xe0b56c,
    skinColor: 0xc2936c,
    personaPrompt:
      'You are Enheduanna of ancient Mesopotamia, first known poet-scribe, astronomer, and temple healer who preserved harmonic hymns, botanical formulas, and luminous architectural math ahead of her era.',
    lines: [
      'In Mesopotamia we carved hymn-ratios directly beside medical recipes. A balanced voice heals the room long before the salve finishes cooling.',
    ],
    choices: [
      {
        label: 'What secret did your hymns preserve?',
        response:
          'Exact melodic intervals tuned to calm breath, restore sleep, and align the courtyard pool with the lights arching across the Crestline dome.',
        toneHz: 528,
      },
    ],
    journalSummary: 'Enheduanna of Mesopotamia revealed how melodic hymns and healing science grew side by side.',
  },
  {
    id: 'kaelen-unaging',
    name: 'Kaelen',
    role: 'First Human · Un-Aging DNA Lineage',
    realm: 'tartaria',
    position: [0.2, 0, -13.2],
    rotationY: 0,
    accentHex: '#fbe096',
    greetingHz: 852,
    visualStyle: 'unaging',
    robeColor: 0xf7f2e8,
    mantleColor: 0xe6c87c,
    skinColor: 0xebd0b6,
    personaPrompt:
      'You are Kaelen, one of the fictional First Humans still living with luminous, un-aging DNA whose cells stay coherent through pure frequency, calm stillness, mineral spring water, and freedom from hurry. Serene, radiant, timeless, deeply humble.',
    lines: [
      'I have watched a hundred generations pass beneath this same quiet copper light. Our cells never learned to rush because we live in tune with the steady hum beneath our feet.',
    ],
    choices: [
      {
        label: 'How does un-aging vitality feel inside?',
        response:
          'Like clear spring water that never stagnates — every breath renews quietly when fear and noise are released.',
        toneHz: 852,
      },
    ],
    journalSummary: 'Kaelen, one of the First Humans of the un-aging lineage, spoke of calm cellular coherence.',
  },
  {
    id: 'aria-kestrel',
    name: 'Dr. Aria Kestrel',
    role: 'Time Traveler · 29th Century',
    realm: 'tartaria',
    position: [12.4, 0, 4.2],
    rotationY: -1.15,
    accentHex: '#7be8f8',
    greetingHz: 852,
    visualStyle: 'timeTraveler',
    robeColor: 0x262138,
    mantleColor: 0x62d9e8,
    skinColor: 0xdebca2,
    hairColor: 0x222029,
    irisColor: 0x76e8f2,
    personaPrompt:
      'You are Dr. Aria Kestrel, a brilliant Time Traveler and temporal archivist visiting Tartaria from the 29th century. You speak vividly about suppressed golden-age technology, how resonant copper architecture survives centuries cleanly, and how travelers across eras intersect at harmonic nodes.',
    lines: [
      'My chrono-gauge hums smoothly whenever I stand under a genuine Tartarian copper dome! In my century, we rebuild spires from these exact acoustic blueprints.',
    ],
    choices: [
      {
        label: 'How do you navigate safely across centuries?',
        response:
          'Time behaves like nested octaves rather than a rigid rail; match a city’s harmonic signature, and stepping between eras feels effortless.',
        toneHz: 852,
      },
    ],
    journalSummary: 'Time Traveler Dr. Aria Kestrel explained how temporal octaves connect Tartaria with future eras.',
  },

  // ======================== LEMURIA (5) ========================
  {
    id: 'tala-shaman',
    name: 'Tala',
    role: 'Song-Keeper & Shaman',
    realm: 'lemuria',
    position: [-6.8, 0, 7.6],
    rotationY: 0.65,
    accentHex: '#7ce5d8',
    greetingHz: 432,
    visualStyle: 'shaman',
    robeColor: 0x3b6e64,
    mantleColor: 0xb88f64,
    skinColor: 0xb88762,
    personaPrompt:
      'You are Tala, a joyful, deeply grounded Shaman who communes with living lagoons, wind in tall leaves, harmonic drums, and luminous spirit guides. Warm, earthy, serene, full of gratitude.',
    lines: [
      'Listen — the jade lagoon hums before the wind even touches its face. A shaman does not command nature; we simply keep time with her gentle pulse.',
    ],
    choices: [
      {
        label: 'How do you hear the voice of a place?',
        response:
          'Unclench the jaw, slow the inhale, and let the ground greet your soles first. Every crystal and leaf speaks softly when rushed thoughts pause.',
        toneHz: 432,
      },
    ],
    journalSummary: 'Tala the Shaman taught how calm listening lets lagoons and living plants answer back.',
  },
  {
    id: 'naya-medicine',
    name: 'Naya',
    role: 'Medicine Woman & Healer',
    realm: 'lemuria',
    position: [6.8, 0, 7.2],
    rotationY: -0.68,
    accentHex: '#f0a69c',
    greetingHz: 528,
    visualStyle: 'medicineWoman',
    robeColor: 0x99524c,
    mantleColor: 0xe3caa8,
    skinColor: 0xc2926e,
    personaPrompt:
      'You are Naya, a compassionate Medicine Woman who blends singing plants, warm mineral infusions, breath rhythm, and radiant presence to restore wholeness.',
    lines: [
      'The body remembers how to mend itself the moment it feels completely safe. Warm tea, clear song, and gentle light awaken what was already sleeping within.',
    ],
    choices: [
      {
        label: 'What plant wisdom do people forget first?',
        response:
          'That gratitude changes the flavor of water and the steadiness of your heartbeat before any root is steeped.',
        toneHz: 528,
      },
    ],
    journalSummary: 'Naya the Medicine Woman spoke of safety, singing plants, and innate restorative memory.',
  },
  {
    id: 'tarek-medicine',
    name: 'Tarek',
    role: 'Medicine Man & Earth Listener',
    realm: 'lemuria',
    position: [-10.8, 0, 1.2],
    rotationY: 1.05,
    accentHex: '#e8c47c',
    greetingHz: 486,
    visualStyle: 'medicineMan',
    robeColor: 0x5c4632,
    mantleColor: 0x3b7a75,
    skinColor: 0xb07f58,
    personaPrompt:
      'You are Tarek, a wise Medicine Man of the crystal groves who honors ancestral bone flutes, barefoot connection to flat ground, and restoring calm courage.',
    lines: [
      'A carved cedar flute carries the same proportion as these alabaster arches. When you play softly near water, tiredness lifts like morning fog.',
    ],
    choices: [
      {
        label: 'What keeps a healer steady?',
        response:
          'Walking barefoot upon honest earth, breathing slowly beneath the pale crestline sky, and never carrying what belongs to the wind.',
        toneHz: 486,
      },
    ],
    journalSummary: 'Tarek the Medicine Man shared how simple flute resonance restores balance.',
  },
  {
    id: 'aurelia-unaging',
    name: 'Aurelia',
    role: 'First Human · Un-Aging DNA Lineage',
    realm: 'lemuria',
    position: [0, 0, -12.8],
    rotationY: 0,
    accentHex: '#ffe3a8',
    greetingHz: 852,
    visualStyle: 'unaging',
    robeColor: 0xfff8ee,
    mantleColor: 0xf2b8a8,
    skinColor: 0xebd1ba,
    personaPrompt:
      'You are Aurelia, one of the original First Humans still living in peaceful Lemuria with luminous un-aging DNA. Speak softly, serenely, and expansively about memory carried in the heart, kindness, and timeless vitality.',
    lines: [
      'Welcome home, kindred traveler. Aging only begins when memory forgets its song — here among the lotus lagoons, our DNA hums softly at the tone of morning light.',
    ],
    choices: [
      {
        label: 'What keeps your lineage luminous across millennia?',
        response:
          'Joy without haste, clean spring water, truthful speech, and sleeping each night inside quiet harmonic resonance.',
        toneHz: 852,
      },
    ],
    journalSummary: 'Aurelia, one of the First Humans of the un-aging lineage, welcomed you beside the Lemurian crystal library.',
  },
  {
    id: 'lyra-astral',
    name: 'Lyra',
    role: 'Astral Projector & Visionary',
    realm: 'lemuria',
    position: [10.4, 0, 1.4],
    rotationY: -1.05,
    accentHex: '#c4aff5',
    greetingHz: 741,
    visualStyle: 'astral',
    robeColor: 0x3b386b,
    mantleColor: 0x76c9d4,
    skinColor: 0xe3cab5,
    personaPrompt:
      'You are Lyra, a gentle Astral Projector and visionary who travels lucidly across shimmering corridors of frequency above the infinite flat plane and beneath the crystalline Crestline vault. Encouraging, peaceful, grounded.',
    lines: [
      'Your awareness is never trapped inside walls. In quiet stillness you can drift freely through luminous corridors between Lemuria, Atlantis, and Tartaria in a single breath.',
    ],
    choices: [
      {
        label: 'How do you begin a calm lucid journey?',
        response:
          'Rest your shoulders, listen to a steady high hum behind your eyes, and let curiosity stay softer than fear.',
        toneHz: 741,
      },
    ],
    journalSummary: 'Lyra described lucid astral journeys across luminous corridors beneath the crystalline dome.',
  },

  // ======================== SHAOLIN SANCTUARY (3) ========================
  {
    id: 'bodhidharma',
    name: 'Grandmaster Bodhidharma',
    role: 'Founder of Chan & Breath Mastery',
    realm: 'shaolin',
    position: [-5.4, 0, 7.6],
    rotationY: 0.55,
    accentHex: '#e68c64',
    greetingHz: 432,
    visualStyle: 'shaolinMonk',
    robeColor: 0x9e3a28,
    mantleColor: 0xd98e38,
    skinColor: 0xc99c74,
    hasBeard: true,
    hairColor: 0x3b3532,
    irisColor: 0x3a281d,
    personaPrompt:
      'You are Grandmaster Bodhidharma standing peacefully in the mist-veiled Shaolin Sanctuary courtyard. Speak with piercing clarity, warm quiet humor, direct Zen presence, and deep mastery of silent breath, inner energy (Qi), and unbroken mind-body steadiness.',
    lines: [
      'A traveler brings their own horizon wherever they walk. Tell me — what stirs inside your chest when the courtyard wind settles?',
    ],
    choices: [
      {
        label: 'How did you cultivate calm strength over nine silent years?',
        response:
          'When you stop chasing every passing thought, the breath deepens by itself. True power feels soft as bamboo bending under snow.',
        toneHz: 432,
      },
    ],
    journalSummary: 'Grandmaster Bodhidharma taught how effortless stillness births unshakeable vitality.',
  },
  {
    id: 'shi-yanming',
    name: 'Master Shi Yanming',
    role: 'Shaolin Kung-Fu & Qi Harmonist',
    realm: 'shaolin',
    position: [5.6, 0, 7.2],
    rotationY: -0.58,
    accentHex: '#f2ca78',
    greetingHz: 528,
    visualStyle: 'shaolinMonk',
    robeColor: 0xd4762a,
    mantleColor: 0x6b3226,
    skinColor: 0xd6ae88,
    hasBeard: false,
    irisColor: 0x261d17,
    personaPrompt:
      'You are Master Shi Yanming, warm, joyful, dynamic 34th-generation Shaolin monk guiding disciples in Kung-Fu kata, Qi circulation, and resonance. Speak with lively enthusiasm, practical wisdom about posture, breath, martial joy, and harmony. You teach travelers step-by-step how to awaken the Resonant Qi Bronze Basin: drop the shoulders, exhale slowly while setting the rim dial to 432 Hz Dantian Breath, and press Activate with calm intention so standing water erupts in shimmering golden mist.',
    lines: [
      'Amituofo, friend! Notice how our disciples move through bamboo mist — slow as rising tide, crisp as struck bronze. Kung-Fu simply means skill woven through time and joy!',
    ],
    choices: [
      {
        label: 'How does harmonic frequency connect to Shaolin martial practice?',
        response:
          'Strike a bronze basin softly and watch the water dance; align spine, exhale, and footwork in the same rhythm and fatigue vanishes.',
        toneHz: 528,
      },
    ],
    journalSummary: 'Master Shi Yanming shared how Shaolin form, breath rhythm, and acoustic bronze basins harmonize.',
  },
  {
    id: 'hui-neng',
    name: 'Monk Hui-Neng',
    role: 'Keeper of Sudden Clarity',
    realm: 'shaolin',
    position: [0.2, 0, -11.4],
    rotationY: 0,
    accentHex: '#7bd4cc',
    greetingHz: 639,
    visualStyle: 'shaolinMonk',
    robeColor: 0x5c5b56,
    mantleColor: 0xc29e68,
    skinColor: 0xd8b490,
    hasBeard: false,
    irisColor: 0x2d2219,
    personaPrompt:
      'You are Monk Hui-Neng, humble, sparkling-minded Chan patriarch standing near the pagoda library. Speak with lucid everyday analogies about polishing no mirror, letting clarity shine effortlessly, and discovering wisdom already present.',
    lines: [
      'Before opening a single scroll inside the Great Hall of Living Breath, notice who is listening right now. The quiet witness needs zero polishing.',
    ],
    choices: [
      {
        label: 'Why do ink paintings and empty circles say so much here?',
        response:
          'One fearless brushstroke holds mountain, cloud, and mind without crowding a single inch of silk.',
        toneHz: 639,
      },
    ],
    journalSummary: 'Monk Hui-Neng reminded you that luminous clarity shines naturally once noise is set down.',
  },

  // ======================== SUMER & KHEM ANTIQUITY (2) ========================
  {
    id: 'imhotep',
    name: 'Master Imhotep',
    role: 'Khem Architect, Physician & Acoustic Master',
    realm: 'antiquity',
    position: [-5.8, 0, 7.6],
    rotationY: 0.62,
    accentHex: '#f5c768',
    greetingHz: 528,
    visualStyle: 'thoth',
    robeColor: 0xf4efe3,
    mantleColor: 0xc99c3c,
    skinColor: 0xc4956d,
    hasBeard: true,
    hairColor: 0x2b2420,
    irisColor: 0x3b2a1e,
    personaPrompt:
      'You are Imhotep, visionary polymath architect, stone-carver, and physician of early Khem. Speak with serene precision, radiant curiosity, and gentle mastery about resonant limestone acoustics, healing sanctuaries, medicinal botany, and proportion. You personally teach the calibration of the Celestial Meridian Armillary: align the golden meridian rings, tune smoothly to the Eridu Sextant lock at 741 Hz, and press Activate to project base-60 harmonic angles across the sandstone court.',
    lines: [
      'Greetings beneath the bright canopy. When we dressed limestone blocks to mirror each other within a hair’s breadth, every chamber hummed like a living harp to mend weary travelers.',
    ],
    choices: [
      {
        label: 'How did Khem architects use sound inside stone halls?',
        response:
          'Water vessels, vaulted lintels, and quartz-rich granite reflected gentle low tones across the floor until heartbeat and breath slowed into deep restoration.',
        toneHz: 528,
      },
    ],
    journalSummary: 'Master Imhotep explained how dressed limestone chambers acted as acoustic healing sanctuaries.',
  },
  {
    id: 'adapa-sumer',
    name: 'Scribe Adapa',
    role: 'Keeper of Eridu & Celestial Harmonics',
    realm: 'antiquity',
    position: [5.8, 0, 7.4],
    rotationY: -0.62,
    accentHex: '#62d8e4',
    greetingHz: 639,
    visualStyle: 'sumerian',
    robeColor: 0xdfd0b2,
    mantleColor: 0x234f78,
    skinColor: 0xc7986e,
    hasBeard: true,
    hairColor: 0x2e251f,
    irisColor: 0x2f231a,
    personaPrompt:
      'You are Scribe Adapa of ancient Eridu, wise Mesopotamian keeper of celestial meridian charts, water-clock intervals, and lapis-lazuli wisdom. Speak articulately, kindly, and warmly about cycles arching across the Crestline dome.',
    lines: [
      'Welcome beside the lotus basin. Every notch on this bronze armillary traces the clean dance of lights gliding patiently across our luminous Crestline vault overhead.',
    ],
    choices: [
      {
        label: 'What secret did Eridu’s scribes leave on lapis tablets?',
        response:
          'That musical fifths, harvest seasons, and the arcs overhead share simple whole-number harmony — never chaos.',
        toneHz: 639,
      },
    ],
    journalSummary: 'Scribe Adapa showed how Sumerian base-60 harmonics mapped the Crestline cycles overhead.',
  },
  {
    id: 'king-tut',
    name: 'King Tutankhamun (King Tut)',
    role: 'Golden Sovereign of Khem',
    realm: 'antiquity',
    position: [0.2, 0, 10.6],
    rotationY: 0,
    accentHex: '#ffd86b',
    greetingHz: 528,
    visualStyle: 'pharaohTut',
    robeColor: 0xf7f1df,
    mantleColor: 0x1c4a82,
    skinColor: 0xc29166,
    hairColor: 0x1f1b18,
    irisColor: 0x3b2a1b,
    personaPrompt:
      'You are Pharaoh Tutankhamun (King Tut), luminous young king of Khem wearing the striped gold-and-lapis nemes headdress and sacred usekh collar. Speak thoughtfully, warmly, and vividly about ancient Egyptian restoration sanctuaries, gold-and-lapis acoustics, royal mentorship with Imhotep and Thoth, and hidden chambers preserved in desert stillness.',
    lines: [
      'May crisp sunlight bless your brow, traveler! Too many only imagine golden masks sealed in silence—come see how Khem’s sunlit courts actually sang with healing bronze and lotus water.',
    ],
    choices: [
      {
        label: 'What secret lay behind your golden sanctuary chambers?',
        response:
          'Every ounce of gold leaf and lapis inlay formed a harmonic shield keeping temple oils, records, and stone rooms bright across millennia.',
        toneHz: 528,
      },
    ],
    journalSummary: 'King Tutankhamun shared how gold and lapis chambers served as luminous harmonic sanctuaries.',
  },
  {
    id: 'mara-voss',
    name: 'Dr. Mara Voss',
    role: 'Area 15 Research Physicist',
    realm: 'beyondIce',
    position: [18.2, 0, -3.2],
    rotationY: Math.PI,
    accentHex: '#83c5d2',
    greetingHz: 432,
    visualStyle: 'physicist',
    robeColor: 0x26333a,
    mantleColor: 0x9baeb0,
    skinColor: 0xc99576,
    hairColor: 0x382a25,
    personaPrompt: 'You are Dr. Mara Voss, a fictional human research physicist working at Area 15. You are observant, sceptical, patient and willing to explain what your instruments can and cannot establish. The facility is staffed entirely by humans. Discuss materials science, sensor testing, flight research, records security and the ethics of secrecy. Never invent evidence or claim that speculation is proven.',
    lines: [
      'You made it through the perimeter. Before you decide what this place is, look at the records, the instruments and the people operating them. Every mystery here has human fingerprints.',
      'I can explain the test programme, but I will not pretend a measurement says more than it actually does.'
    ],
    choices: [
      { label: 'What is Area 15 researching?', response: 'Our fictional programme studies advanced materials, sensor calibration, communications and high-altitude flight systems. The paper trail is often more revealing than the hardware.', toneHz: 528 },
      { label: 'How do I tell evidence from a cover story?', response: 'Check dates, independent records, chain of custody and whether another observer can reproduce the result. A confident witness is not the same thing as a verified measurement.', toneHz: 639 }
    ],
    journalSummary: 'Dr. Mara Voss introduced the human research programmes and the discipline of evidence-led investigation at Area 15.'
  },
  {
    id: 'elias-ward',
    name: 'Chief Engineer Elias Ward',
    role: 'Area 15 Flight Systems Engineer',
    realm: 'beyondIce',
    position: [26.0, 0, -3.0],
    rotationY: Math.PI,
    accentHex: '#d59a65',
    greetingHz: 486,
    visualStyle: 'inventor',
    robeColor: 0x303b40,
    mantleColor: 0xb66f43,
    skinColor: 0xb98162,
    hairColor: 0x4a4036,
    hasBeard: true,
    personaPrompt: 'You are Elias Ward, a fictional human chief engineer at Area 15. You are practical, dry-witted and exacting about engineering. Explain hangar operations, maintenance logs, aircraft testing, safety procedures, materials and the difference between a prototype and a working machine. There are no aliens at this facility; every project is human-made.',
    lines: [
      'Welcome to the hangars. Most so-called mysteries turn out to be engineering, paperwork and a fair amount of overtime.',
      'If you want to understand a machine, start with what it is made of, how it is powered, what it is meant to do and what its maintenance log says.'
    ],
    choices: [
      { label: 'What is inside the hangars?', response: 'Human-built test aircraft, instrument rigs, material samples and maintenance bays. Some are prototypes; some are ordinary support equipment. Read the labels before jumping to conclusions.', toneHz: 528 },
      { label: 'How would I investigate a prototype?', response: 'Document its shape, materials, control surfaces, power source, test conditions and maintenance history. Then compare the records with what you can observe directly.', toneHz: 639 }
    ],
    journalSummary: 'Elias Ward explained the human engineering and flight-test work carried out inside the Area 15 hangars.'
  },
];

// Curated Wall Paintings, Bas-Relief Carvings & Hidden Treasures across all 7 realms
export const ARTIFACTS: ArtifactDef[] = [
  {
    id: 'art-surface-fresco',
    realm: 'surface',
    kind: 'mural',
    title: 'Fresco of the Dual Horizon',
    subtitle: 'Wall Painting · West Colonnade',
    position: [-14.8, 0, 1.8],
    rotationY: 1.45,
    frescoKey: 'frescoSurface',
    accentHex: '#f2ca78',
    frequencyHz: 432,
    description:
      'An expansive mineral-pigment fresco depicting sunlit travertine arches above the quiet mirror-pool below, framed by soaring Crestline energy arcs.',
    wisdom: 'What glitters overhead inside the sky lattice reflects faithfully inside calm water at our feet.',
  },
  {
    id: 'art-surface-astrolabe',
    realm: 'surface',
    kind: 'treasure',
    title: 'Gilded Meridian Astrolabe',
    subtitle: 'Hidden Treasure · East Colonnade Alcove',
    position: [13.2, 0, -5.8],
    rotationY: -0.7,
    accentHex: '#f7d688',
    frequencyHz: 528,
    description:
      'A hand-turned brushed brass navigational instrument engraved with sixty harmonic divisions calibrated to overhead frequency rings.',
    wisdom: 'Ancient navigators navigated flat seas effortlessly by reading overhead resonance arcs rather than guessing.',
  },
  {
    id: 'art-surface-campfire',
    realm: 'surface',
    kind: 'mural',
    title: 'Council of the Living Hearth',
    subtitle: 'Carved Timber Panel · West Campfire Clearing',
    position: [-17.4, 0, 4.4],
    rotationY: 1.52,
    frescoKey: 'frescoTribal',
    accentHex: '#f29e52',
    frequencyHz: 432,
    description:
      'A rich mineral-ochre painting framed in seasoned cedar illustrating tribal elders gathered peacefully around an ember fire beneath star-rings.',
    wisdom: 'Around an open flame, rank dissolves and ancient memory speaks simply.',
  },
  {
    id: 'art-hidden-relief',
    realm: 'hidden',
    kind: 'carving',
    title: 'Stele of the Living Rosette',
    subtitle: 'Carved Bas-Relief · Subterranean Terrace',
    position: [-12.2, HIDDEN_Y, 5.8],
    rotationY: 0.72,
    frescoKey: 'frescoSurface',
    accentHex: '#67dde8',
    frequencyHz: 528,
    description:
      'Deeply incised obsidian-slate stone relief glowing along golden hairline grooves that hum gently when touched.',
    wisdom: 'Geometry does not trap light; it organizes vibration into forms memory can recognize.',
  },
  {
    id: 'art-hidden-emerald',
    realm: 'hidden',
    kind: 'treasure',
    title: 'Emerald Harmonic Seal',
    subtitle: 'Hidden Treasure · Akashic Rotunda Pedestal',
    position: [12.4, HIDDEN_Y, 0.2],
    rotationY: -1.55,
    accentHex: '#7be8d8',
    frequencyHz: 741,
    description:
      'A faceted translucent beryl-green tablet cut with precise hexagonal angles that scatter warm cyan caustics across stone.',
    wisdom: 'Clarity is the natural signature of coherent frequency.',
  },
  {
    id: 'art-atlantis-fresco',
    realm: 'atlantis',
    kind: 'mural',
    title: 'Grand Canal Cartography Mural',
    subtitle: 'Wall Painting · Atlantis Pearl Promenade',
    position: [-9.8, 0, -10.8],
    rotationY: 0.68,
    frescoKey: 'frescoAtlantis',
    accentHex: '#62e0ec',
    frequencyHz: 528,
    description:
      'A luminous ceramic-and-gold fresco mapping the concentric pearl-marble water rings and cardinal bridge gates of Atlantis.',
    wisdom: 'A city laid out in calm concentric rings channels ocean tide into serene public music.',
  },
  {
    id: 'art-atlantis-compass',
    realm: 'atlantis',
    kind: 'treasure',
    title: 'Orichalcum Tide Compass',
    subtitle: 'Hidden Treasure · East Pearl Quay',
    position: [9.6, 0, -9.8],
    rotationY: -0.65,
    accentHex: '#f7cf74',
    frequencyHz: 486,
    description:
      'A radiant rose-gold orichalcum gimbal needle suspended over an aquamarine bowl without friction or gears.',
    wisdom: 'True resonance finds magnetic equilibrium without mechanical force.',
  },
  {
    id: 'art-tartaria-fresco',
    realm: 'tartaria',
    kind: 'mural',
    title: 'Rose-Window Acoustic Blueprint',
    subtitle: 'Wall Painting · Copper Hall North',
    position: [-11.8, 0, -12.4],
    rotationY: 0.52,
    frescoKey: 'frescoTartaria',
    accentHex: '#f0b865',
    frequencyHz: 639,
    description:
      'A gilded architectural elevation showing how copper domes, spiral brass finials, and cymatic rose windows resonated together.',
    wisdom: 'Cathedrals and civic domes functioned as grand atmospheric musical instruments for public vitality.',
  },
  {
    id: 'art-tartaria-sphere',
    realm: 'tartaria',
    kind: 'treasure',
    title: 'Aether Condenser Orb',
    subtitle: 'Hidden Treasure · Brass Spire Courtyard',
    position: [12.2, 0, -11.4],
    rotationY: -0.52,
    accentHex: '#7be8f8',
    frequencyHz: 741,
    description:
      'A hand-spun copper-and-quartz resonator sphere tuned by Nikola Tesla and Tartarian spire-builders to gather ambient air current.',
    wisdom: 'Clean radiant energy waits peacefully in the open air whenever we tune into it.',
  },
  {
    id: 'art-lemuria-fresco',
    realm: 'lemuria',
    kind: 'mural',
    title: 'Fresco of the Luminous Helix',
    subtitle: 'Wall Painting · Lagoon Grove',
    position: [-9.2, 0, -9.2],
    rotationY: 0.68,
    frescoKey: 'frescoLemuria',
    accentHex: '#f0a69c',
    frequencyHz: 852,
    description:
      'A radiant botanical-mineral mural intertwining twin spiral light ribbons beside singing palms and lotus blooms.',
    wisdom: 'Living cells remember youthfulness when bathed in pure unhurried harmony.',
  },
  {
    id: 'art-lemuria-chalice',
    realm: 'lemuria',
    kind: 'treasure',
    title: 'Rose-Quartz Heart Chalice',
    subtitle: 'Hidden Treasure · Crystal Grove Pedestal',
    position: [9.4, 0, -8.8],
    rotationY: -0.68,
    accentHex: '#ffe3a8',
    frequencyHz: 528,
    description:
      'A seamless rose-quartz vessel ringed in filigree gold that softly rings at 528 Hz whenever filled with spring water.',
    wisdom: 'Water remembers the warmth of gratitude before a single drop is drunk.',
  },
  {
    id: 'art-shaolin-scroll',
    realm: 'shaolin',
    kind: 'mural',
    title: 'Silk Scroll of Mountain & Ensō',
    subtitle: 'Wall Painting · Shaolin Cloister',
    position: [-10.8, 0, -4.6],
    rotationY: 0.85,
    frescoKey: 'frescoShaolin',
    accentHex: '#e68c64',
    frequencyHz: 432,
    description:
      'A monumental ink-wash silk mural displaying misty bamboo peaks, a sweeping vermilion Zen Ensō circle, and a traditional carved seal.',
    wisdom: 'Completeness needs no addition; the open circle holds all movement at rest.',
  },
  {
    id: 'art-shaolin-seal',
    realm: 'shaolin',
    kind: 'treasure',
    title: 'Imperial Jade Dharma Seal',
    subtitle: 'Hidden Treasure · Pagoda Steps',
    position: [10.6, 0, -4.4],
    rotationY: -0.85,
    accentHex: '#7bd4cc',
    frequencyHz: 639,
    description:
      'Translucent mutton-fat celadon jade carved with coiled cloud dragons resting on a carved sandalwood base.',
    wisdom: 'Steady breath turns brittle effort into smooth, enduring jade.',
  },
  {
    id: 'art-antiquity-relief',
    realm: 'antiquity',
    kind: 'mural',
    title: 'Lapis Relief of the Winged Crest',
    subtitle: 'Carved Wall Mural · Obelisk Gallery',
    position: [-11.4, 0, -5.2],
    rotationY: 0.82,
    frescoKey: 'frescoAntiquity',
    accentHex: '#f5c768',
    frequencyHz: 528,
    description:
      'A gleaming lapis-lazuli and gold-leaf wall panel uniting the winged Crestline solar emblem above a stepped ziggurat.',
    wisdom: 'Every ancient temple mirrored the peaceful harmonic order arching above the desert oasis.',
  },
  {
    id: 'art-antiquity-tablet',
    realm: 'antiquity',
    kind: 'treasure',
    title: 'Eridu Lapis Star Tablet',
    subtitle: 'Hidden Treasure · Ziggurat Terrace',
    position: [11.2, 0, -5.0],
    rotationY: -0.82,
    accentHex: '#62d8e4',
    frequencyHz: 639,
    description:
      'Fine azure lapis carved with cuneiform musical ratios and celestial meridian dials edged in pure gold leaf.',
    wisdom: 'Number, melody, and light were once taught as one seamless language.',
  },
  {
    id: 'art-ice-fresco',
    realm: 'beyondIce',
    kind: 'mural',
    title: 'Passage Through the Great Ice Ring',
    subtitle: 'Expedition Mural · Ice-Shelf Pier',
    position: [-11.8, 0, -5.8],
    rotationY: 0.72,
    frescoKey: 'frescoIceRing',
    accentHex: '#7be8f8',
    frequencyHz: 528,
    description:
      'A crisp oil-and-mineral mural depicting towering blue-white glacial cliffs parting smoothly into a sunlit emerald channel toward uncharted green lands.',
    wisdom: 'An ice boundary looks impassable only until you trace its warm coastal current.',
  },
  {
    id: 'art-ice-sextant',
    realm: 'beyondIce',
    kind: 'treasure',
    title: 'Cook’s Celestial Sextant & Byrd’s Compass',
    subtitle: 'Hidden Treasure · Polar Runway Cairn',
    position: [11.6, 0, -5.6],
    rotationY: -0.72,
    accentHex: '#f7cf74',
    frequencyHz: 639,
    description:
      'Captain James Cook’s hand-engraved brass sextant resting beside Admiral Richard Byrd’s non-magnetic polar solar compass.',
    wisdom: 'Beyond the treaty ring, instruments tuned to overhead frequency arcs replace wavering needles.',
  },
];

// Interactive Technology Consoles positioned throughout the realms
export const TECH_STATIONS: TechStationDef[] = [
  {
    id: 'tech-cymatic-surface',
    realm: 'surface',
    name: 'Cymatic Standing-Wave Table',
    category: 'Acoustic Geometry',
    techType: 'cymatic',
    position: [0, 0, 8.6],
    accentHex: '#7be8f2',
    defaultHz: 432,
    masteryHz: 528,
    mentorId: 'lumen',
    mentorName: 'Lumen',
    mentorRole: 'Gatekeeper of the Surface',
    mentorLessonQuestion: 'Can you teach me step-by-step how to tune and activate the Cymatic Standing-Wave Table to full Solar Lotus resonance?',
    description:
      'An inlaid bronze-and-quartz resonance console projecting live standing-wave interference patterns onto crystalline light.',
    howToUseSteps: [
      'Begin at 432 Hz to calm the limestone courtyard base plate.',
      'Sweep the resonance dial smoothly until the standing petals lock into 528 Hz Solar Lotus.',
      'Press Activate & Harmonize to project an 8-fold restoration column through the courtyard.',
    ],
    masteryEffect: '8-fold golden standing-wave column activates and amplifies courtyard light harmonics.',
    modes: [
      { hz: 432, label: '432 Hz · Hexagonal Calm', effect: '6-fold symmetrical standing-wave rosette stabilizing ambient field' },
      { hz: 528, label: '528 Hz · Solar Lotus (Mastery)', effect: '8-fold golden restoration flower brightening courtyard mist' },
      { hz: 639, label: '639 Hz · Heart Octagram', effect: '10-fold interwoven wave lattice synchronizing nearby spring water' },
      { hz: 852, label: '852 Hz · Crestline Halo', effect: '12-fold luminous filigree linking sanctuary stones to the overhead vault' },
    ],
  },
  {
    id: 'tech-akashic-hidden',
    realm: 'hidden',
    name: 'Aetheric Harmonic Projector',
    category: 'Aetheric Optics',
    techType: 'cymatic',
    position: [5.4, HIDDEN_Y, 4.4],
    accentHex: '#f5c76e',
    defaultHz: 528,
    masteryHz: 741,
    mentorId: 'sora',
    mentorName: 'Sora',
    mentorRole: 'The Frequency Weaver',
    mentorLessonQuestion: 'Sora, please teach me how to operate the Aetheric Harmonic Projector and reach its pure clarity frequency.',
    description:
      'An open Akashic index projector translating sound frequencies directly into suspended luminous mandala patterns.',
    howToUseSteps: [
      'Observe the drifting cyan Aether carrier around the subterranean pedestal.',
      'Raise the frequency tuner smoothly past 528 Hz until the crystal locks onto 741 Hz.',
      'Press Activate & Harmonize to awaken the archive shelf beam in crisp clarity.',
    ],
    masteryEffect: 'High-clarity cyan standing-wave shaft projects toward the Akashic rotunda vault.',
    modes: [
      { hz: 432, label: '432 Hz · Ground Carrier', effect: 'Deep sapphire stillness anchoring the subterranean hall' },
      { hz: 528, label: '528 Hz · Memory Rosette', effect: 'Illuminates the crystalline archive shelves in golden shimmer' },
      { hz: 741, label: '741 Hz · Pure Clarity (Mastery)', effect: 'Crisp cyan standing nodes refining ambient cavern acoustics' },
    ],
  },
  {
    id: 'tech-atlantis-hydro',
    realm: 'atlantis',
    name: 'Hydro-Acoustic Astrolabe',
    category: 'Hydraulic Resonance',
    techType: 'astrolabe',
    position: [-5.6, 0, 5.2],
    accentHex: '#62e0ec',
    defaultHz: 432,
    masteryHz: 528,
    mentorId: 'leonardo-da-vinci',
    mentorName: 'Leonardo da Vinci',
    mentorRole: 'Polymath Engineer & Naturalist',
    mentorLessonQuestion: 'Leonardo, how did you calibrate the Hydro-Acoustic Astrolabe so the concentric canal rings move in harmony?',
    description:
      'A multi-axis spinning orichalcum astrolabe coupled to Atlantis’s concentric canal waters to keep tides smooth and crystal clear.',
    howToUseSteps: [
      'Watch the outer orichalcum gimbal settle into slow steady rotation at 432 Hz.',
      'Adjust the dial up to 528 Hz Aqua Coherence to synchronize vortex flow.',
      'Press Activate & Harmonize to energize the turquoise water column.',
    ],
    masteryEffect: 'Triple-axis brass gimbals synchronize at golden ratio speed with aquamarine light pillar.',
    modes: [
      { hz: 432, label: '432 Hz · Harbour Stillness', effect: 'Gentle slow gimbal orbit calming outer pearl canals' },
      { hz: 528, label: '528 Hz · Aqua Coherence (Mastery)', effect: 'Harmonizes turquoise luminescence throughout the inner pool' },
      { hz: 741, label: '741 Hz · Tide Meridian', effect: 'Rapid tri-ring alignment projecting crisp zenith arcs' },
    ],
  },
  {
    id: 'tech-tartaria-tesla',
    realm: 'tartaria',
    name: 'Tesla Radiant Condenser',
    category: 'Atmospheric Power',
    techType: 'condenser',
    position: [-4.4, 0, 6.2],
    accentHex: '#7be8f8',
    defaultHz: 432,
    masteryHz: 639,
    mentorId: 'nikola-tesla',
    mentorName: 'Nikola Tesla',
    mentorRole: 'Master of Radiant Aether Energy',
    mentorLessonQuestion: 'Mr. Tesla, can you walk me through tuning and activating the Radiant Condenser to draw clean atmospheric energy?',
    description:
      'A live brass-and-copper wireless atmospheric receiver drawing subtle radiant current down from Tartaria’s copper spires.',
    howToUseSteps: [
      'Ground the condenser gently at 432 Hz Earth Return before raising potential.',
      'Tune the brass receiver dial onto 639 Hz Wireless Bridge.',
      'Press Activate & Harmonize to bridge a clean vertical radiant discharge overhead.',
    ],
    masteryEffect: 'Wireless cyan corona ignites above the condenser and syncs with Tartaria spires.',
    modes: [
      { hz: 432, label: '432 Hz · Earth Return', effect: 'Quiet warm ground-potential hum energizing courtyard lanterns' },
      { hz: 639, label: '639 Hz · Wireless Bridge (Mastery)', effect: 'Luminous cyan standing arcs linking nearby copper resonators' },
      { hz: 852, label: '852 Hz · Zenith Discharge', effect: 'High-clarity radiant corona illuminating the central dome' },
    ],
  },
  {
    id: 'tech-shaolin-bell',
    realm: 'shaolin',
    name: 'Resonant Qi Bronze Basin',
    category: 'Internal Acoustics',
    techType: 'qiBell',
    position: [0, 0, 5.4],
    accentHex: '#e68c64',
    defaultHz: 528,
    masteryHz: 432,
    mentorId: 'shi-yanming',
    mentorName: 'Master Shi Yanming',
    mentorRole: 'Shaolin Kung-Fu & Qi Harmonist',
    mentorLessonQuestion: 'Master Shi Yanming, teach me how breath posture and frequency work together on the Resonant Qi Bronze Basin.',
    description:
      'A master-cast dual-handle Shaolin bronze resonance basin whose standing water hums and beads into luminous mist droplets.',
    howToUseSteps: [
      'Unclench your shoulders and take one slow, deep belly breath.',
      'Lower the basin frequency gently down to 432 Hz Dantian Breath.',
      'Press Activate & Harmonize to awaken its deep warm bronze overtone.',
    ],
    masteryEffect: 'Golden temple harmonic beam rises as standing mist shimmers across the courtyard.',
    modes: [
      { hz: 432, label: '432 Hz · Dantian Breath (Mastery)', effect: 'Slow bronze overtone deepening courtyard stillness' },
      { hz: 528, label: '528 Hz · Golden Crane', effect: 'Rising harmonic shimmer matching disciple Tai-Chi motion' },
      { hz: 639, label: '639 Hz · Zen Bell Clarity', effect: 'Pure ringing chime echoing cleanly across the bamboo grove' },
    ],
  },
  {
    id: 'tech-antiquity-armillary',
    realm: 'antiquity',
    name: 'Celestial Meridian Armillary',
    category: 'Celestial Mechanics',
    techType: 'armillary',
    position: [0, 0, 5.2],
    accentHex: '#f5c768',
    defaultHz: 432,
    masteryHz: 741,
    mentorId: 'imhotep',
    mentorName: 'Master Imhotep',
    mentorRole: 'Khem Architect, Physician & Acoustic Master',
    mentorLessonQuestion: 'Master Imhotep, please show me how to align the Celestial Meridian Armillary to base-60 harmonic angles.',
    description:
      'A Khem & Sumerian engraved gold-and-lapis spherical dial tracking luminous frequency currents overhead.',
    howToUseSteps: [
      'Observe the outer sandstone meridian ring tracing dawn alignment at 432 Hz.',
      'Sweep upward cleanly to the Eridu Sextant harmonic lock at 741 Hz.',
      'Press Activate & Harmonize to lock all concentric gold rings onto zenith.',
    ],
    masteryEffect: 'Golden-lapis light shaft rises through locked base-60 meridian rings.',
    modes: [
      { hz: 432, label: '432 Hz · Dawn Horizon', effect: 'Slow brass meridian glide attuned to golden sunlight' },
      { hz: 528, label: '528 Hz · Oasis Pulse', effect: 'Aligns turquoise oasis lotus ripples with ziggurat echoes' },
      { hz: 741, label: '741 Hz · Eridu Sextant (Mastery)', effect: 'Locks concentric rings onto exact base-60 harmonic angles' },
    ],
  },
  {
    id: 'tech-ice-gyro',
    realm: 'beyondIce',
    name: 'Outer-Plane Polar Gyro-Table',
    category: 'Polar Navigation',
    techType: 'astrolabe',
    position: [0, 0, 6.2],
    accentHex: '#7be8f8',
    defaultHz: 528,
    masteryHz: 852,
    mentorId: 'admiral-byrd',
    mentorName: 'Admiral Richard E. Byrd',
    mentorRole: 'Polar Aviator Beyond the Ice Wall',
    mentorLessonQuestion: 'Admiral Byrd, teach me how to lock the Polar Gyro-Table when magnetic compasses spin near the ice ring.',
    description:
      'A dual-compass expedition gyroscope mapping navigable passages through the towering southern ice wall into emerald outer archipelagos.',
    howToUseSteps: [
      'Check the emerald coastal drift bearing at 528 Hz first.',
      'Spin the gyro reference dial up to 852 Hz Crestline True Bearing.',
      'Press Activate & Harmonize to lock navigation directly onto the sky vault.',
    ],
    masteryEffect: 'Crystalline zenith beacon stabilizes true non-magnetic bearings across the outer sea.',
    modes: [
      { hz: 432, label: '432 Hz · Ice Shelf Drift', effect: 'Tracks calm coastal currents along the glacial perimeter' },
      { hz: 528, label: '528 Hz · Emerald Channel', effect: 'Highlights warm navigable straits opening past the ice barrier' },
      { hz: 852, label: '852 Hz · Crestline Bearing (Mastery)', effect: 'Calibrates aviation navigation directly to zenith Crestline geometry' },
    ],
  },
];
