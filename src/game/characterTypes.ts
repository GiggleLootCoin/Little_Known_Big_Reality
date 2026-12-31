export type HairStyleId =
  | 'very_long_flowing'
  | 'waist_waves'
  | 'hip_length_straight'
  | 'floor_length_fantasy'
  | 'layered_long'
  | 'braided_crown'
  | 'flowing_locs'
  | 'high_ponytail'
  | 'half_up_cascade'
  | 'regal_updo'
  | 'loose_curls'
  | 'coily_crown'
  | 'medium_shag'
  | 'short_crop'
  | 'pirate_locks'
  | 'regency_curls';

export type HairTexture = 'straight' | 'wavy' | 'curly' | 'coily' | 'braided' | 'locs';
export type HairParting = 'center' | 'left' | 'right' | 'swept';
export type FringeStyle = 'none' | 'curtain' | 'side' | 'wispy' | 'straight';

export type FaceShape = 'oval' | 'heart' | 'angular' | 'soft' | 'diamond';
export type EyebrowStyle = 'natural' | 'arched' | 'bold' | 'thin';
export type ScarStyle = 'none' | 'cheek' | 'brow' | 'bridge';
export type FacialHairStyle = 'none' | 'stubble' | 'goatee' | 'full' | 'mustache';
export type MakeupStyle = 'none' | 'natural' | 'gold' | 'crimson' | 'smoky';
export type AgeLook = 'young' | 'adult' | 'mature';

export type BodyBuild = 'slender' | 'athletic' | 'broad' | 'curvy';
export type BodyPosture = 'relaxed' | 'heroic' | 'regal';

export type OutfitStyle =
  | 'explorer'
  | 'pirate'
  | 'formal'
  | 'everyday'
  | 'historical'
  | 'fantasy'
  | 'travel'
  | 'armor';

export type CloakStyle = 'none' | 'traveler' | 'crimson' | 'royal' | 'hooded';
export type HatStyle = 'none' | 'tricorn' | 'explorer' | 'tophat' | 'hood' | 'circlet';
export type FootwearStyle = 'boots' | 'tallBoots' | 'sandals' | 'shoes';

export type AccessoryId =
  | 'pendant'
  | 'belt'
  | 'satchel'
  | 'glasses'
  | 'gloves'
  | 'earrings'
  | 'bracers';

export interface CharacterAppearance {
  archetype:
    | 'explorer'
    | 'pirate'
    | 'sage'
    | 'mystic'
    | 'scholar'
    | 'aviator'
    | 'nomad'
    | 'warrior';
  // Hair
  hairStyle: HairStyleId;
  hairLength: number; // 0.25 .. 1.85 (1.5+ is hip/floor length)
  hairVolume: number; // 0.65 .. 1.45
  hairTexture: HairTexture;
  hairParting: HairParting;
  fringeStyle: FringeStyle;
  hairColor: string;
  hairRootColor: string;
  hairHighlightColor: string;
  hairHighlightAmount: number; // 0 .. 1
  // Face
  faceShape: FaceShape;
  skinTone: string;
  eyeColor: string;
  eyeSize: number; // 0.8 .. 1.25
  eyebrowStyle: EyebrowStyle;
  noseSize: number; // 0.75 .. 1.3
  lipFullness: number; // 0.7 .. 1.35
  jawWidth: number; // 0.8 .. 1.22
  cheekboneHeight: number; // 0.8 .. 1.25
  freckles: number; // 0 .. 1
  scars: ScarStyle;
  facialHair: FacialHairStyle;
  makeupStyle: MakeupStyle;
  ageLook: AgeLook;
  // Body
  height: number; // 0.86 .. 1.15
  build: BodyBuild;
  shoulderWidth: number; // 0.86 .. 1.18
  posture: BodyPosture;
  // Wardrobe
  outfitStyle: OutfitStyle;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  cloakStyle: CloakStyle;
  hatStyle: HatStyle;
  footwearStyle: FootwearStyle;
  accessories: AccessoryId[];
}

export interface CharacterProfile {
  id: string;
  name: string;
  title: string;
  portraitTone: string;
  appearance: CharacterAppearance;
  updatedAt: number;
}

export const HAIR_STYLES: Array<{ id: HairStyleId; label: string; category: string; defaultLength: number; defaultTexture: HairTexture }> = [
  { id: 'very_long_flowing', label: 'Very Long Flowing', category: 'Extra Long', defaultLength: 1.25, defaultTexture: 'wavy' },
  { id: 'waist_waves', label: 'Waist-Length Waves', category: 'Extra Long', defaultLength: 1.42, defaultTexture: 'wavy' },
  { id: 'hip_length_straight', label: 'Hip-Length Silk', category: 'Extra Long', defaultLength: 1.58, defaultTexture: 'straight' },
  { id: 'floor_length_fantasy', label: 'Floor-Length Fantasy', category: 'Fantasy', defaultLength: 1.82, defaultTexture: 'wavy' },
  { id: 'layered_long', label: 'Layered Long Cut', category: 'Long', defaultLength: 1.05, defaultTexture: 'straight' },
  { id: 'braided_crown', label: 'Braided Crown & Tails', category: 'Braids', defaultLength: 1.35, defaultTexture: 'braided' },
  { id: 'flowing_locs', label: 'Flowing Locs', category: 'Textured', defaultLength: 1.32, defaultTexture: 'locs' },
  { id: 'high_ponytail', label: 'High Flowing Ponytail', category: 'Updo', defaultLength: 1.15, defaultTexture: 'wavy' },
  { id: 'half_up_cascade', label: 'Half-Up Cascade', category: 'Long', defaultLength: 1.22, defaultTexture: 'wavy' },
  { id: 'regal_updo', label: 'Regal Braided Updo', category: 'Historical', defaultLength: 0.6, defaultTexture: 'braided' },
  { id: 'loose_curls', label: 'Loose Cascading Curls', category: 'Curly', defaultLength: 1.1, defaultTexture: 'curly' },
  { id: 'coily_crown', label: 'Natural Coily Crown', category: 'Textured', defaultLength: 0.72, defaultTexture: 'coily' },
  { id: 'medium_shag', label: 'Medium Layered Shag', category: 'Medium', defaultLength: 0.72, defaultTexture: 'wavy' },
  { id: 'short_crop', label: 'Short Swept Crop', category: 'Short', defaultLength: 0.36, defaultTexture: 'straight' },
  { id: 'pirate_locks', label: 'Corsair Bound Locks', category: 'Historical', defaultLength: 1.2, defaultTexture: 'wavy' },
  { id: 'regency_curls', label: 'Historical Regency Curls', category: 'Historical', defaultLength: 0.96, defaultTexture: 'curly' },
];

export const OUTFIT_STYLES: Array<{ id: OutfitStyle; label: string }> = [
  { id: 'explorer', label: 'Explorer Coat' },
  { id: 'pirate', label: 'Corsair Captain' },
  { id: 'fantasy', label: 'Aetheric Mystic' },
  { id: 'historical', label: 'Renaissance Scholar' },
  { id: 'formal', label: 'Grand Formal' },
  { id: 'travel', label: 'Practical Traveler' },
  { id: 'everyday', label: 'Everyday Tunic' },
  { id: 'armor', label: 'Sanctuary Guard' },
];

export const SKIN_TONES = [
  '#f6dec9',
  '#ecc7a6',
  '#dfb089',
  '#c99268',
  '#a97049',
  '#845032',
  '#5d3722',
  '#3f2518',
];

export const HAIR_COLORS = [
  { label: 'Espresso', hex: '#281810' },
  { label: 'Chestnut', hex: '#54321e' },
  { label: 'Auburn', hex: '#7a351e' },
  { label: 'Copper', hex: '#a84b26' },
  { label: 'Honey Gold', hex: '#c89b56' },
  { label: 'Platinum', hex: '#e6d8be' },
  { label: 'Raven Black', hex: '#14151a' },
  { label: 'Silver Mist', hex: '#b8bec8' },
  { label: 'Moonlit Blue', hex: '#2e4a7a' },
  { label: 'Wine Plum', hex: '#5c2338' },
  { label: 'Emerald', hex: '#1e5245' },
  { label: 'Rose Quartz', hex: '#b86e7d' },
];

export const EYE_COLORS = [
  { label: 'Hazel', hex: '#6c5a32' },
  { label: 'Amber', hex: '#b57b2e' },
  { label: 'Sky Blue', hex: '#4a85b8' },
  { label: 'Sapphire', hex: '#285296' },
  { label: 'Emerald', hex: '#2e7d5e' },
  { label: 'Dark Brown', hex: '#382216' },
  { label: 'Silver Grey', hex: '#7c8b99' },
  { label: 'Violet', hex: '#6b4ca0' },
];

export const WARDROBE_SWATCHES = [
  '#7e1e22', // Crimson Coat
  '#1b283b', // Midnight Navy
  '#2c3c2e', // Forest Pine
  '#4e3626', // Aged Leather
  '#e8cf9b', // Sanctuary Gold
  '#f0e9db', // Ivory Linen
  '#3b2747', // Royal Plum
  '#1d4b57', // Aegean Teal
  '#17191e', // Obsidian
  '#8c6239', // Bronze Saddle
];

export const ACCESSORY_OPTIONS: Array<{ id: AccessoryId; label: string }> = [
  { id: 'pendant', label: 'Aether Pendant' },
  { id: 'belt', label: 'Buckled Belt' },
  { id: 'satchel', label: 'Field Satchel' },
  { id: 'glasses', label: 'Brass Spectacles' },
  { id: 'gloves', label: 'Leather Gloves' },
  { id: 'earrings', label: 'Gold Earrings' },
  { id: 'bracers', label: 'Arm Bracers' },
];

export const PRESET_CHARACTER_PROFILES: CharacterProfile[] = [
  {
    id: 'preset-crimson-explorer',
    name: 'Lyra Voss',
    title: 'Crimson Explorer',
    portraitTone: '#7e1e22',
    updatedAt: 1,
    appearance: {
      archetype: 'explorer',
      hairStyle: 'very_long_flowing',
      hairLength: 1.38,
      hairVolume: 1.22,
      hairTexture: 'wavy',
      hairParting: 'side' as HairParting,
      fringeStyle: 'curtain',
      hairColor: '#54321e',
      hairRootColor: '#281810',
      hairHighlightColor: '#a8703e',
      hairHighlightAmount: 0.45,
      faceShape: 'heart',
      skinTone: '#e5b892',
      eyeColor: '#2e7d5e',
      eyeSize: 1.08,
      eyebrowStyle: 'arched',
      noseSize: 0.94,
      lipFullness: 1.12,
      jawWidth: 0.9,
      cheekboneHeight: 1.14,
      freckles: 0.25,
      scars: 'none',
      facialHair: 'none',
      makeupStyle: 'natural',
      ageLook: 'adult',
      height: 1.02,
      build: 'athletic',
      shoulderWidth: 0.98,
      posture: 'heroic',
      outfitStyle: 'explorer',
      primaryColor: '#7e1e22',
      secondaryColor: '#2b2019',
      accentColor: '#e8cf9b',
      cloakStyle: 'crimson',
      hatStyle: 'none',
      footwearStyle: 'tallBoots',
      accessories: ['pendant', 'belt', 'satchel', 'gloves', 'earrings'],
    },
  },
  {
    id: 'preset-sea-captain',
    name: 'Capt. Henrik Vale',
    title: 'Navigator & Corsair',
    portraitTone: '#1b283b',
    updatedAt: 2,
    appearance: {
      archetype: 'pirate',
      hairStyle: 'pirate_locks',
      hairLength: 1.08,
      hairVolume: 1.12,
      hairTexture: 'wavy',
      hairParting: 'center',
      fringeStyle: 'none',
      hairColor: '#1b1412',
      hairRootColor: '#100c0a',
      hairHighlightColor: '#4c382c',
      hairHighlightAmount: 0.25,
      faceShape: 'angular',
      skinTone: '#cfa07a',
      eyeColor: '#6c5a32',
      eyeSize: 0.96,
      eyebrowStyle: 'bold',
      noseSize: 1.08,
      lipFullness: 0.94,
      jawWidth: 1.12,
      cheekboneHeight: 1.05,
      freckles: 0.1,
      scars: 'brow',
      facialHair: 'full',
      makeupStyle: 'none',
      ageLook: 'adult',
      height: 1.08,
      build: 'broad',
      shoulderWidth: 1.12,
      posture: 'heroic',
      outfitStyle: 'pirate',
      primaryColor: '#1b283b',
      secondaryColor: '#4e3626',
      accentColor: '#d9ae62',
      cloakStyle: 'traveler',
      hatStyle: 'tricorn',
      footwearStyle: 'tallBoots',
      accessories: ['belt', 'satchel', 'gloves', 'bracers'],
    },
  },
  {
    id: 'preset-solar-sage',
    name: 'Aurelia Dawn',
    title: 'Solar Keeper',
    portraitTone: '#b08b46',
    updatedAt: 3,
    appearance: {
      archetype: 'sage',
      hairStyle: 'floor_length_fantasy',
      hairLength: 1.78,
      hairVolume: 1.28,
      hairTexture: 'wavy',
      hairParting: 'center',
      fringeStyle: 'wispy',
      hairColor: '#d8b468',
      hairRootColor: '#9e7838',
      hairHighlightColor: '#f7ecc8',
      hairHighlightAmount: 0.65,
      faceShape: 'oval',
      skinTone: '#f2d3b8',
      eyeColor: '#4a85b8',
      eyeSize: 1.12,
      eyebrowStyle: 'natural',
      noseSize: 0.9,
      lipFullness: 1.15,
      jawWidth: 0.88,
      cheekboneHeight: 1.1,
      freckles: 0.15,
      scars: 'none',
      facialHair: 'none',
      makeupStyle: 'gold',
      ageLook: 'young',
      height: 1.01,
      build: 'slender',
      shoulderWidth: 0.94,
      posture: 'regal',
      outfitStyle: 'fantasy',
      primaryColor: '#f0e9db',
      secondaryColor: '#1d4b57',
      accentColor: '#e8cf9b',
      cloakStyle: 'royal',
      hatStyle: 'circlet',
      footwearStyle: 'sandals',
      accessories: ['pendant', 'earrings', 'belt'],
    },
  },
  {
    id: 'preset-hooded-mystic',
    name: 'Kaelen Shade',
    title: 'Veil Walker',
    portraitTone: '#17191e',
    updatedAt: 4,
    appearance: {
      archetype: 'mystic',
      hairStyle: 'flowing_locs',
      hairLength: 1.32,
      hairVolume: 1.15,
      hairTexture: 'locs',
      hairParting: 'center',
      fringeStyle: 'none',
      hairColor: '#181414',
      hairRootColor: '#100c0c',
      hairHighlightColor: '#665038',
      hairHighlightAmount: 0.35,
      faceShape: 'diamond',
      skinTone: '#8a5636',
      eyeColor: '#b57b2e',
      eyeSize: 1.02,
      eyebrowStyle: 'bold',
      noseSize: 1.0,
      lipFullness: 1.05,
      jawWidth: 1.02,
      cheekboneHeight: 1.15,
      freckles: 0,
      scars: 'cheek',
      facialHair: 'stubble',
      makeupStyle: 'none',
      ageLook: 'adult',
      height: 1.06,
      build: 'athletic',
      shoulderWidth: 1.06,
      posture: 'relaxed',
      outfitStyle: 'travel',
      primaryColor: '#1c2028',
      secondaryColor: '#363b45',
      accentColor: '#7fd6e2',
      cloakStyle: 'hooded',
      hatStyle: 'hood',
      footwearStyle: 'boots',
      accessories: ['pendant', 'bracers', 'gloves', 'belt'],
    },
  },
  {
    id: 'preset-elder-archivist',
    name: 'Archivist Merlin',
    title: 'Lore Master',
    portraitTone: '#3c434d',
    updatedAt: 5,
    appearance: {
      archetype: 'scholar',
      hairStyle: 'hip_length_straight',
      hairLength: 1.48,
      hairVolume: 1.1,
      hairTexture: 'straight',
      hairParting: 'center',
      fringeStyle: 'none',
      hairColor: '#c4c9d1',
      hairRootColor: '#8d949e',
      hairHighlightColor: '#eceff4',
      hairHighlightAmount: 0.55,
      faceShape: 'oval',
      skinTone: '#e8c4a4',
      eyeColor: '#7c8b99',
      eyeSize: 0.96,
      eyebrowStyle: 'bold',
      noseSize: 1.06,
      lipFullness: 0.9,
      jawWidth: 1.0,
      cheekboneHeight: 1.02,
      freckles: 0.1,
      scars: 'none',
      facialHair: 'full',
      makeupStyle: 'none',
      ageLook: 'mature',
      height: 1.05,
      build: 'slender',
      shoulderWidth: 1.02,
      posture: 'regal',
      outfitStyle: 'historical',
      primaryColor: '#2c3c2e',
      secondaryColor: '#4e3626',
      accentColor: '#e8cf9b',
      cloakStyle: 'royal',
      hatStyle: 'explorer',
      footwearStyle: 'boots',
      accessories: ['glasses', 'satchel', 'pendant', 'belt'],
    },
  },
  {
    id: 'preset-pirate-queen',
    name: 'Sera Redwind',
    title: 'Privateer Captain',
    portraitTone: '#6b222a',
    updatedAt: 6,
    appearance: {
      archetype: 'pirate',
      hairStyle: 'braided_crown',
      hairLength: 1.44,
      hairVolume: 1.24,
      hairTexture: 'braided',
      hairParting: 'center',
      fringeStyle: 'side',
      hairColor: '#7a351e',
      hairRootColor: '#3f1b10',
      hairHighlightColor: '#c46232',
      hairHighlightAmount: 0.5,
      faceShape: 'heart',
      skinTone: '#dfb089',
      eyeColor: '#b57b2e',
      eyeSize: 1.06,
      eyebrowStyle: 'arched',
      noseSize: 0.95,
      lipFullness: 1.1,
      jawWidth: 0.94,
      cheekboneHeight: 1.12,
      freckles: 0.42,
      scars: 'none',
      facialHair: 'none',
      makeupStyle: 'crimson',
      ageLook: 'adult',
      height: 1.01,
      build: 'curvy',
      shoulderWidth: 0.98,
      posture: 'heroic',
      outfitStyle: 'pirate',
      primaryColor: '#5c2338',
      secondaryColor: '#1f1a18',
      accentColor: '#e8cf9b',
      cloakStyle: 'crimson',
      hatStyle: 'tricorn',
      footwearStyle: 'tallBoots',
      accessories: ['earrings', 'belt', 'pendant', 'bracers'],
    },
  },
  {
    id: 'preset-aviator',
    name: 'Theo Mercer',
    title: 'Skyship Engineer',
    portraitTone: '#4e3626',
    updatedAt: 7,
    appearance: {
      archetype: 'aviator',
      hairStyle: 'medium_shag',
      hairLength: 0.68,
      hairVolume: 1.05,
      hairTexture: 'wavy',
      hairParting: 'left',
      fringeStyle: 'side',
      hairColor: '#3b2416',
      hairRootColor: '#22140c',
      hairHighlightColor: '#754e34',
      hairHighlightAmount: 0.3,
      faceShape: 'angular',
      skinTone: '#c99268',
      eyeColor: '#4a85b8',
      eyeSize: 1.0,
      eyebrowStyle: 'natural',
      noseSize: 1.02,
      lipFullness: 0.98,
      jawWidth: 1.06,
      cheekboneHeight: 1.02,
      freckles: 0.15,
      scars: 'none',
      facialHair: 'mustache',
      makeupStyle: 'none',
      ageLook: 'adult',
      height: 1.04,
      build: 'athletic',
      shoulderWidth: 1.06,
      posture: 'heroic',
      outfitStyle: 'historical',
      primaryColor: '#4e3626',
      secondaryColor: '#1b283b',
      accentColor: '#e8cf9b',
      cloakStyle: 'none',
      hatStyle: 'tophat',
      footwearStyle: 'boots',
      accessories: ['glasses', 'satchel', 'gloves', 'belt'],
    },
  },
  {
    id: 'preset-celestial-scholar',
    name: 'Nadia Solis',
    title: 'Aetheric Scholar',
    portraitTone: '#1d4b57',
    updatedAt: 8,
    appearance: {
      archetype: 'warrior',
      hairStyle: 'loose_curls',
      hairLength: 1.24,
      hairVolume: 1.32,
      hairTexture: 'curly',
      hairParting: 'center',
      fringeStyle: 'wispy',
      hairColor: '#b8bec8',
      hairRootColor: '#5c6a80',
      hairHighlightColor: '#8ee6f5',
      hairHighlightAmount: 0.58,
      faceShape: 'diamond',
      skinTone: '#f0d6c2',
      eyeColor: '#6b4ca0',
      eyeSize: 1.1,
      eyebrowStyle: 'thin',
      noseSize: 0.92,
      lipFullness: 1.08,
      jawWidth: 0.9,
      cheekboneHeight: 1.16,
      freckles: 0.08,
      scars: 'none',
      facialHair: 'none',
      makeupStyle: 'smoky',
      ageLook: 'young',
      height: 1.0,
      build: 'slender',
      shoulderWidth: 0.96,
      posture: 'regal',
      outfitStyle: 'armor',
      primaryColor: '#1b283b',
      secondaryColor: '#1d4b57',
      accentColor: '#89e3ee',
      cloakStyle: 'royal',
      hatStyle: 'circlet',
      footwearStyle: 'tallBoots',
      accessories: ['pendant', 'bracers', 'earrings', 'belt'],
    },
  },
];

const PROFILES_KEY = 'lkbr_profiles_v1';
const ACTIVE_PROFILE_KEY = 'lkbr_active_profile_v1';

export function cloneAppearance(a: CharacterAppearance): CharacterAppearance {
  return {
    ...a,
    accessories: [...a.accessories],
  };
}

export function loadCharacterProfiles(): CharacterProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return PRESET_CHARACTER_PROFILES.map((p) => ({ ...p, appearance: cloneAppearance(p.appearance) }));
    const parsed = JSON.parse(raw) as CharacterProfile[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return PRESET_CHARACTER_PROFILES.map((p) => ({ ...p, appearance: cloneAppearance(p.appearance) }));
    }
    return parsed.map((p) => ({
      ...p,
      appearance: {
        ...PRESET_CHARACTER_PROFILES[0].appearance,
        ...p.appearance,
        accessories: Array.isArray(p.appearance?.accessories)
          ? p.appearance.accessories
          : PRESET_CHARACTER_PROFILES[0].appearance.accessories,
      },
    }));
  } catch {
    return PRESET_CHARACTER_PROFILES.map((p) => ({ ...p, appearance: cloneAppearance(p.appearance) }));
  }
}

export function saveCharacterProfiles(profiles: CharacterProfile[]): void {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage errors
  }
}

export function loadActiveProfileId(profiles: CharacterProfile[]): string {
  try {
    const saved = localStorage.getItem(ACTIVE_PROFILE_KEY);
    if (saved && profiles.some((p) => p.id === saved)) return saved;
  } catch {
    // Ignore
  }
  return profiles[0]?.id || PRESET_CHARACTER_PROFILES[0].id;
}

export function saveActiveProfileId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_PROFILE_KEY, id);
  } catch {
    // Ignore
  }
}

export function createProfileId(): string {
  return `char-${Date.now()}-${Math.floor(Math.random() * 9999)}`;
}
