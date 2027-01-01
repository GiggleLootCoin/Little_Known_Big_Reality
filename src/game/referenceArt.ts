import type { ArtifactDef, CharacterDef, DiscoveryNodeDef, LibraryLecternDef, RealmLayer, TechStationDef, TimeTravelGuestDef } from './data';
import type { ArchiveSection } from './worldArchive';

function assetUrl(filename: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}assets/aistudio/${filename}`;
}

export const SHOWCASE_BANNERS = {
  worldArchiveHero: assetUrl('1798742769216_c1eda5f0.jpg'), // Sunlit colonnaded Library of Alexandria & harbor
  travellingLibrarian: assetUrl('1798742389090_11524dd4.jpg'), // Candlelit senior historian writing with quill beside bookcases
  tapInHero: assetUrl('1798743104025_3ba7a7df.jpg'), // Explorer standing before massive glowing cyan stone Time Gate ring
  tapInCouncil: assetUrl('1798742408955_7a77ad53.jpg'), // Candlelit fellowship of scholars gathered over manuscripts
  chronosGateHero: assetUrl('1798743104025_3ba7a7df.jpg'), // Glowing cyan stone Time Portal ring
  chronosGateEgyptian: assetUrl('1798743150073_2ad4dcf5.jpg'), // Glowing cyan Time Portal inside carved Egyptian columns
  chronosGateIce: assetUrl('1798743426869_679fb5e0.jpg'), // Frosted blue Time Portal ring in snowy mountains
  akashicRotunda: assetUrl('1798743177004_fbf3619d.jpg'), // Circular multi-tiered Akashic dome library
  scrollDefault: assetUrl('1798742767485_5dcbab83.jpg'), // Sunlit library colonnade with unrolled papyrus scroll
  campfireHearth: assetUrl('1798742850523_1b7bd19b.jpg'), // Candlelit council of library elders
};

export const REALM_SHOWCASE_IMAGES: Record<RealmLayer, string> = {
  surface: assetUrl('1798741840199_3e392890.jpg'), // Classical Mediterranean limestone citadel overlooking olive valley
  hidden: assetUrl('1798743405125_089c8ea4.jpg'), // Monumental subterranean stone cavern fortress & waterfalls
  beyondIce: assetUrl('1798743313153_59f0d124.jpg'), // Towering Ice Wall framing sunlit green forested valley & spire
  atlantis: assetUrl('1798743416926_d98fed00.jpg'), // Sunlit glass-domed coastal aquatic metropolis
  tartaria: assetUrl('1798743313596_6f1caa01.jpg'), // Sunlit highland golden citadel perched over waterfalls & rainbow
  lemuria: assetUrl('1798743410376_37b30062.jpg'), // Bioluminescent emerald-cyan crystal city with bridges & waterfalls
  shaolin: assetUrl('1798743317068_47cb8837.jpg'), // Radiant Himalayan golden-roofed monastery beside emerald river
  antiquity: assetUrl('1798741837950_1a4baf65.jpg'), // Monumental carved sandstone hieroglyphic temple stairs toward obelisk
};

export const ARCHIVE_SECTION_IMAGES: Record<ArchiveSection, string> = {
  ziggurat: assetUrl('1798742881349_80f754d2.jpg'),
  libraries: assetUrl('1798742784871_b1202283.jpg'),
  'great-year': assetUrl('1798743141091_1e6375de.jpg'),
  area15: assetUrl('1798743132592_6a514d5b.jpg'),
  craft: assetUrl('1798742746798_352f9eda.jpg'),
};

export const ARCHIVE_BOOK_IMAGES: Record<string, string> = {
  'ur-nammu': assetUrl('1798742881349_80f754d2.jpg'), // Monumental terraced Mesopotamian Ziggurat with scholars
  brickmakers: assetUrl('1798742885821_cba8d038.jpg'), // Elder craftsman/monk inspecting manuscript with lens in stone workshop
  alexandria: assetUrl('1798742769216_c1eda5f0.jpg'), // Sunlit Library of Alexandria overlooking Pharos Harbor
  vatican: assetUrl('1798742831033_46267384.jpg'), // Fresco-vaulted Vatican Apostolic Library corridor
  ashurbanipal: assetUrl('1798743172310_c007fce5.jpg'), // Secret stone archive vault with relief carving & floor scrolls
  'great-year': assetUrl('1798743141091_1e6375de.jpg'), // Classical astronomer with telescope, Pharos & Antikythera gear
  area15: assetUrl('1798743132592_6a514d5b.jpg'), // Human astronaut in sunlit ancient carved stone ruins (human-only)
  builders: assetUrl('1798742746798_352f9eda.jpg'), // Master builder inspecting wooden gear mechanism in workshop
};

export const CHARACTER_PORTRAIT_IMAGES: Record<string, string> = {
  lumen: assetUrl('1798741835441_87f933b7.jpg'), // Explorer heroine in leather harness overlooking mountain canyon
  'mother-teresa': assetUrl('1798742790931_57f30a24.jpg'), // Monastic keeper writing by candlelight
  'amelia-earhart': assetUrl('1798742589980_7ed3ba37.jpg'), // Intrepid woman navigator in expedition gear
  'elder-korai': assetUrl('1798742675982_e5b10162.jpg'), // Elder sage with ancient leaf manuscripts
  'chief-sitting-bear': assetUrl('1798742637753_b124821d.jpg'), // Elder wayfinder reading stars and sea from double canoe
  'grandmother-water': assetUrl('1798742632765_b4863cf7.jpg'), // Archival elder pioneer woman with staff & warm fur mantle
  'nelson-mandela': assetUrl('1798742980664_3e4be509.jpg'), // Dignified African sovereign/elder statesman portrait
  'chronos-vale': assetUrl('1798743152488_43deba52.jpg'), // Sky-watcher holding brass astrolabe under full moon
  sora: assetUrl('1798743091294_e8e2d80e.jpg'), // Lyre acoustic chanter beside stone colonnade
  oren: assetUrl('1798742762453_d89a1860.jpg'), // White-bearded archivist in turban & crimson stole by candlelight
  thoth: assetUrl('1798742690374_ee7f11ec.jpg'), // White-bearded classical polymath beside celestial star chart
  buddha: assetUrl('1798742700417_f5f6fdb1.jpg'), // Saffron-robed white-bearded teacher beneath banyan tree
  'enoch-scribe': assetUrl('1798742704050_84780943.jpg'), // Ancient manuscript scribe reading calligraphy codex
  cleopatra: assetUrl('1798742908000_420b21f0.jpg'), // Cleopatra VII close-up portrait in gold laurel crown
  'christopher-columbus': assetUrl('1798742568392_ab54eda3.jpg'), // Christopher Columbus on caravel deck with armillary sphere
  'leonardo-da-vinci': assetUrl('1798742731072_13ac61c2.jpg'), // Leonardo da Vinci candlelit in studio with sketches
  'captain-cook': assetUrl('1798742605554_835d9709.jpg'), // Captain James Cook in naval coat before Antarctic icebergs
  'admiral-byrd': assetUrl('1798742623028_65149443.jpg'), // Seasoned polar commander holding logbook & brass compass
  'polar-cartographer': assetUrl('1798742414288_ead46810.jpg'), // Weathered mountain/polar expeditioner in fur beanie
  'nabu-sumer': assetUrl('1798742682447_41cb74f2.jpg'), // Scribe writing ancient architectural codex by brick window
  'nikola-tesla': assetUrl('1798742734772_6b768cc1.jpg'), // Nikola Tesla at laboratory desk with glowing coil & bulb
  'alder-wizard': assetUrl('1798743161838_45855829.jpg'), // Elder scholar in velvet cap with brass astrolabe & tome
  'elena-vance': assetUrl('1798742742735_5a1706f3.jpg'), // Research mathematician & scholar portrait
  enheduanna: assetUrl('1798743059338_034d0781.jpg'), // Ancient Mediterranean poet-musician playing lyre
  'kaelen-unaging': assetUrl('1798742716296_faa3a181.jpg'), // Indigo-robed keeper examining ancient codex
  'aria-kestrel': assetUrl('1798742650530_c481ff20.jpg'), // Arctic expedition woman archivist in blue monochrome
  'tala-shaman': assetUrl('1798742618377_b8001207.jpg'), // Horseback plains traveler in fur cap
  'naya-medicine': assetUrl('1798742393184_7edbd13a.jpg'), // Photorealistic close-up desert healer with traditional mark
  'tarek-medicine': assetUrl('1798742641837_fc60adbb.jpg'), // Desert caravan guide & medicine traveler
  'aurelia-unaging': assetUrl('1798742970747_914bee92.jpg'), // Luminous queen wearing golden winged diadem
  'lyra-astral': assetUrl('1798743055419_5868fd00.jpg'), // Expressive visionary artist & mystic portrait
  bodhidharma: assetUrl('1798742694234_5e128414.jpg'), // Chan master with white beard reading scripture
  'shi-yanming': assetUrl('1798742727010_fef9def8.jpg'), // Serene East Asian master with topknot & linen robes
  'hui-neng': assetUrl('1798742670660_32e2df51.jpg'), // Sage holding bamboo scroll against golden mountain mist
  imhotep: assetUrl('1798742558068_07cd735a.jpg'), // Egyptian master architect studying pyramid geometry
  'adapa-sumer': assetUrl('1798742738768_5dc1e5b5.jpg'), // Ancient Mediterranean mathematician & scribe drafting geometry
  'king-tut': assetUrl('1798742913941_2d1a62ee.jpg'), // Regally adorned ancient sovereign with gold browband & filigree collar
  'mara-voss': assetUrl('1798743100396_2907c2d6.jpg'), // Ice Wall systems analyst & sky researcher portrait
  'elias-ward': assetUrl('1798742811466_e786542e.jpg'), // Chief engineer & timber-hall technical craftsman
};

export const TECH_STATION_IMAGES: Record<string, string> = {
  'tech-cymatic-surface': assetUrl('1798742750622_cde7b037.jpg'), // Nikola Tesla workshop with luminous harmonic tubes
  'tech-akashic-hidden': assetUrl('1798743177004_fbf3619d.jpg'), // Multi-tiered Akashic archive dome & harmonic floor
  'tech-atlantis-hydro': assetUrl('1798743414615_18156f44.jpg'), // Submerged warm-lit coral rotunda temples
  'tech-tartaria-tesla': assetUrl('1798742734772_6b768cc1.jpg'), // Tesla wireless resonance coil desk
  'tech-shaolin-bell': assetUrl('1798743317068_47cb8837.jpg'), // Himalayan golden-roofed monastery beside emerald river
  'tech-antiquity-armillary': assetUrl('1798743133486_354d9edf.jpg'), // Astronomer beside brass armillary sphere under Milky Way
  'tech-ice-gyro': assetUrl('1798743426869_679fb5e0.jpg'), // Frosted blue Ice Portal ring framing full moon
};

export const DISCOVERY_NODE_IMAGES: Record<string, string> = {
  'gate-sentinels': assetUrl('1798743159310_0dd2ce26.jpg'), // Explorers facing glowing megalithic cipher monolith
  'gate-leviathans': assetUrl('1798743413135_263fbd1a.jpg'), // Sunken stone temple stairs & sunlit ocean rays
  'gate-summers': assetUrl('1798741834450_6dbda81b.jpg'), // Sunlit emerald valley & golden temple citadel
  'gate-tigers': assetUrl('1798743314505_dfe6f208.jpg'), // Mountain pass river valley & cliffside citadel
  'quiet-hum': assetUrl('1798742784871_b1202283.jpg'), // Classical sunlit colonnade of Alexandria
  'living-ground': assetUrl('1798741840199_3e392890.jpg'), // Limestone Mediterranean sanctuary terrace
  'aether-medium': assetUrl('1798743406991_32e80f3a.jpg'), // Subterranean golden citadel & crystal shrine
  'cymatic-architecture': assetUrl('1798743164134_992cb393.jpg'), // Luminous stone arches & flooded acoustics rotunda
  'open-archive': assetUrl('1798743111077_c6ef66da.jpg'), // Lantern-lit secret archive stacks
  'one-reality': assetUrl('1798743166716_ca9a05ad.jpg'), // Night balcony astronomer gazing at celestial vault
};

export const ARTIFACT_IMAGES: Record<string, string> = {
  'art-surface-fresco': assetUrl('1798741840199_3e392890.jpg'),
  'art-surface-astrolabe': assetUrl('1798743133486_354d9edf.jpg'),
  'art-surface-campfire': assetUrl('1798742850523_1b7bd19b.jpg'),
  'art-hidden-relief': assetUrl('1798743135768_e77e01a3.jpg'),
  'art-hidden-emerald': assetUrl('1798743406991_32e80f3a.jpg'),
  'art-atlantis-fresco': assetUrl('1798743421135_66aae118.jpg'),
  'art-atlantis-compass': assetUrl('1798743141091_1e6375de.jpg'),
  'art-tartaria-fresco': assetUrl('1798742807551_92c04fad.jpg'),
  'art-tartaria-sphere': assetUrl('1798742750622_cde7b037.jpg'),
  'art-lemuria-fresco': assetUrl('1798743410376_37b30062.jpg'),
  'art-lemuria-chalice': assetUrl('1798743406991_32e80f3a.jpg'),
  'art-shaolin-scroll': assetUrl('1798742800531_57323809.jpg'),
  'art-shaolin-seal': assetUrl('1798742727010_fef9def8.jpg'),
  'art-antiquity-relief': assetUrl('1798743408703_f7c7484e.jpg'),
  'art-antiquity-tablet': assetUrl('1798743172310_c007fce5.jpg'),
  'art-ice-fresco': assetUrl('1798743429185_6c6bf453.jpg'),
  'art-ice-sextant': assetUrl('1798743423264_73aed1e3.jpg'),
};

export const LECTERN_IMAGES: Record<string, string> = {
  'lib-surface-1': assetUrl('1798742784871_b1202283.jpg'),
  'lib-surface-2': assetUrl('1798742723294_298a2938.jpg'),
  'lib-hidden-1': assetUrl('1798743177004_fbf3619d.jpg'),
  'lib-hidden-2': assetUrl('1798743111077_c6ef66da.jpg'),
  'lib-atlantis-1': assetUrl('1798742769216_c1eda5f0.jpg'),
  'lib-atlantis-2': assetUrl('1798742412246_d3fc39e4.jpg'),
  'lib-atlantis-3': assetUrl('1798742864020_1eb8ba51.jpg'),
  'lib-tartaria-1': assetUrl('1798742807551_92c04fad.jpg'),
  'lib-tartaria-2': assetUrl('1798742896029_ede5ca62.jpg'),
  'lib-tartaria-3': assetUrl('1798742779251_96bb797d.jpg'),
  'lib-lemuria-1': assetUrl('1798743123641_259ebe64.jpg'),
  'lib-lemuria-2': assetUrl('1798743156953_9736d950.jpg'),
  'lib-lemuria-3': assetUrl('1798742760490_244959ab.jpg'),
  'lib-shaolin-1': assetUrl('1798742800531_57323809.jpg'),
  'lib-shaolin-2': assetUrl('1798742670660_32e2df51.jpg'),
  'lib-antiquity-1': assetUrl('1798742767485_5dcbab83.jpg'),
  'lib-antiquity-2': assetUrl('1798742881349_80f754d2.jpg'),
  'lib-ice-1': assetUrl('1798742605554_835d9709.jpg'),
  'lib-ice-2': assetUrl('1798743430897_fff2a42e.jpg'),
};

export function getRealmShowcaseUrl(realm: RealmLayer): string {
  return REALM_SHOWCASE_IMAGES[realm] || SHOWCASE_BANNERS.worldArchiveHero;
}

export function getCharacterPortraitUrl(ch: Pick<CharacterDef, 'id' | 'name' | 'role'>): string {
  if (CHARACTER_PORTRAIT_IMAGES[ch.id]) return CHARACTER_PORTRAIT_IMAGES[ch.id];
  return resolvePortraitByNameOrRole(`${ch.name} ${ch.role}`);
}

export function getTimeGuestPortraitUrl(guest: Pick<TimeTravelGuestDef, 'name' | 'role' | 'yearLabel'>): string {
  return resolvePortraitByNameOrRole(`${guest.name} ${guest.role} ${guest.yearLabel}`);
}

export function resolvePortraitByNameOrRole(query: string): string {
  const q = query.toLowerCase();
  if (q.includes('tesla')) return assetUrl('1798742734772_6b768cc1.jpg');
  if (q.includes('cleopatra') || q.includes('nefertiti')) return assetUrl('1798742908000_420b21f0.jpg');
  if (q.includes('beethoven') || q.includes('mozart') || q.includes('composer')) return assetUrl('1798743083045_11af512d.jpg');
  if (q.includes('shakespeare') || q.includes('playwright')) return assetUrl('1798743071838_f58845d3.jpg');
  if (q.includes('elizabeth')) return assetUrl('1798742924133_6059ac89.jpg');
  if (q.includes('frida') || q.includes('kahlo')) return assetUrl('1798743055419_5868fd00.jpg');
  if (q.includes('ada') || q.includes('lovelace')) return assetUrl('1798742742735_5a1706f3.jpg');
  if (q.includes('vinci') || q.includes('leonardo')) return assetUrl('1798742731072_13ac61c2.jpg');
  if (q.includes('wu') || q.includes('zetian') || q.includes('empress')) return assetUrl('1798743000642_eeccffa1.jpg');
  if (q.includes('mansa') || q.includes('musa') || q.includes('african king') || q.includes('mandela')) return assetUrl('1798742980664_3e4be509.jpg');
  if (q.includes('archimedes') || q.includes('euclid') || q.includes('pythagoras')) return assetUrl('1798742738768_5dc1e5b5.jpg');
  if (q.includes('socrates') || q.includes('plato')) return assetUrl('1798742668420_bb3e929c.jpg');
  if (q.includes('aristotle') || q.includes('aurelius') || q.includes('stoic')) return assetUrl('1798742708038_32a94df1.jpg');
  if (q.includes('columbus')) return assetUrl('1798742568392_ab54eda3.jpg');
  if (q.includes('cook')) return assetUrl('1798742605554_835d9709.jpg');
  if (q.includes('byrd') || q.includes('polar') || q.includes('arctic')) return assetUrl('1798742414288_ead46810.jpg');
  if (q.includes('pirate') || q.includes('captain') || q.includes('mariner') || q.includes('sailor')) return assetUrl('1798742623028_65149443.jpg');
  if (q.includes('wayfinder') || q.includes('polynesian') || q.includes('pacific')) return assetUrl('1798742637753_b124821d.jpg');
  if (q.includes('imhotep') || q.includes('egypt') || q.includes('pharaoh')) return assetUrl('1798742558068_07cd735a.jpg');
  if (q.includes('marco') || q.includes('battuta') || q.includes('caravan')) return assetUrl('1798742641837_fc60adbb.jpg');
  if (q.includes('confucius') || q.includes('laozi') || q.includes('shaolin') || q.includes('chan')) return assetUrl('1798742670660_32e2df51.jpg');
  if (q.includes('buddha') || q.includes('guru') || q.includes('siddhartha')) return assetUrl('1798742700417_f5f6fdb1.jpg');
  if (q.includes('astronomer') || q.includes('khwarizmi') || q.includes('galileo') || q.includes('copernicus')) return assetUrl('1798743100396_2907c2d6.jpg');
  if (q.includes('earhart') || q.includes('aviator') || q.includes('pilot')) return assetUrl('1798742589980_7ed3ba37.jpg');
  if (q.includes('queen') || q.includes('woman') || q.includes('poetess')) return assetUrl('1798742970747_914bee92.jpg');
  return assetUrl('1798742774979_3e0bc960.jpg'); // White-haired arcane historian scholar fallback
}

export function getTechStationImageUrl(tech: Pick<TechStationDef, 'id' | 'realm'>): string {
  return TECH_STATION_IMAGES[tech.id] || getRealmShowcaseUrl(tech.realm);
}

export function getDiscoveryNodeImageUrl(node: Pick<DiscoveryNodeDef, 'id' | 'realm'>): string {
  return DISCOVERY_NODE_IMAGES[node.id] || getRealmShowcaseUrl(node.realm);
}

export function getArtifactImageUrl(artifact: Pick<ArtifactDef, 'id' | 'realm'>): string {
  return ARTIFACT_IMAGES[artifact.id] || getRealmShowcaseUrl(artifact.realm);
}

export function getLecternImageUrl(lectern: Pick<LibraryLecternDef, 'id' | 'realm'>): string {
  return LECTERN_IMAGES[lectern.id] || SHOWCASE_BANNERS.scrollDefault;
}

export function getAllReferencedAssetFilenames(): string[] {
  const urls = new Set<string>([
    ...Object.values(SHOWCASE_BANNERS),
    ...Object.values(REALM_SHOWCASE_IMAGES),
    ...Object.values(ARCHIVE_SECTION_IMAGES),
    ...Object.values(ARCHIVE_BOOK_IMAGES),
    ...Object.values(CHARACTER_PORTRAIT_IMAGES),
    ...Object.values(TECH_STATION_IMAGES),
    ...Object.values(DISCOVERY_NODE_IMAGES),
    ...Object.values(ARTIFACT_IMAGES),
    ...Object.values(LECTERN_IMAGES),
    assetUrl('1798743083045_11af512d.jpg'),
    assetUrl('1798743071838_f58845d3.jpg'),
    assetUrl('1798742924133_6059ac89.jpg'),
    assetUrl('1798743000642_eeccffa1.jpg'),
    assetUrl('1798742668420_bb3e929c.jpg'),
    assetUrl('1798742708038_32a94df1.jpg'),
    assetUrl('1798743100396_2907c2d6.jpg'),
    assetUrl('1798742774979_3e0bc960.jpg'),
    assetUrl('1798741834450_6dbda81b.jpg'),
  ]);
  return Array.from(urls)
    .map((u) => u.split('/assets/aistudio/')[1] || '')
    .filter(Boolean);
}
