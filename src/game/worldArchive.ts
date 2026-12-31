export type ArchiveSection = 'ziggurat' | 'libraries' | 'great-year' | 'area15' | 'craft';

export interface ArchiveEntry {
  id: string;
  title: string;
  era: string;
  category: string;
  body: string;
  detail: string[];
  source?: string;
  sourceLabel?: string;
}

export const ARCHIVE_SECTIONS: { id: ArchiveSection; label: string; kicker: string }[] = [
  { id: 'ziggurat', label: 'The Ziggurat', kicker: 'Mesopotamian architecture' },
  { id: 'libraries', label: 'The Great Libraries', kicker: 'Human memory across ages' },
  { id: 'great-year', label: 'The Great Year', kicker: 'The 25,920-year world clock' },
  { id: 'area15', label: 'Area 15', kicker: 'A human-only classified zone' },
  { id: 'craft', label: 'Build & Learn', kicker: 'The ancient builders’ workshop' },
];

export const ARCHIVE_BOOKS: ArchiveEntry[] = [
  {
    id: 'ur-nammu',
    title: 'The House That Rises in Stages',
    era: 'c. 21st century BCE · Ur',
    category: 'Ziggurat dossier',
    body: 'In the southern Mesopotamian city of Ur, King Ur-Nammu began a great stepped temple platform dedicated to the moon god Nanna. Its surviving lower mass is principally mudbrick, with a more durable fired-brick outer skin in places. The structure was not a pyramid tomb: it was a raised sacred complex within a living city. The upper shrine has not survived, so its exact appearance is reconstructed from archaeology, texts and comparison with other Mesopotamian temples.',
    detail: [
      'Purpose: a monumental temple platform and sacred landmark within the city.',
      'Core: sun-dried mudbrick, laid in thick courses; fired brick was used where greater durability was needed.',
      'Facing and bonding: baked bricks and bitumen mortar are documented in Mesopotamian building traditions; the exact recipe varied by place and period.',
      'Water management: builders had to protect the mudbrick mass from rain and rising damp with drainage, baked-brick surfaces and careful platform design.',
      'Access: monumental stairways and sloping approaches connected the lower terrace to upper levels. The precise original construction sequence is not completely known.',
      'People: quarry workers, brick makers, carriers, surveyors, scribes, skilled masons, overseers and temple authorities all had roles. Do not reduce the workforce to a single myth about how it was built.'
    ],
    source: 'https://www.britannica.com/topic/ziggurat',
    sourceLabel: 'Encyclopaedia Britannica · Ziggurat'
  },
  {
    id: 'brickmakers',
    title: 'Clay, Straw, Sun and Fire',
    era: 'Mesopotamia · practical craft',
    category: 'Materials notebook',
    body: 'A ziggurat begins with thousands upon thousands of bricks. Fine local clay was mixed with water and often temper such as chopped straw, pressed into moulds, released and dried in the sun. Selected bricks were fired in kilns for harder, more weather-resistant surfaces. The choice depended on local soil, fuel, transport, climate and the part of the building being made.',
    detail: [
      'Test local clay for shrinkage and cracking before mass production.',
      'Prepare consistent mould sizes so courses bond predictably.',
      'Dry sun-dried bricks slowly and evenly; wet cores are vulnerable.',
      'Fire facing bricks in controlled kilns and reject warped or under-fired batches.',
      'Lay courses with staggered joints, monitor plumb and level, and record quantities on tablets.',
      'In the game workshop, players can compare brick recipes and see simulated strength, weight, drying time and resource cost.'
    ]
  },
  {
    id: 'alexandria',
    title: 'The Mouseion and Library of Alexandria',
    era: 'Ptolemaic Egypt · from the 3rd century BCE',
    category: 'Library catalogue',
    body: 'The Library of Alexandria belonged to a wider royal scholarly institution associated with the Mouseion, or community of the Muses. Ancient accounts describe collecting texts, supporting scholars and organising learning. The collection’s size, catalogue and precise history remain debated; the familiar story of one single catastrophic fire destroying every scroll is an oversimplification. The game presents the library as a reconstructed, explorable scholarly quarter, while marking uncertain details as reconstructions.',
    detail: [
      'Explore colonnaded courts, lecture rooms, copyists’ spaces, scroll storage and a harbour-facing scholarly quarter.',
      'Read surviving ancient works in modern translations and clearly labelled public-domain editions.',
      'Compare ancient testimony with modern archaeological and historical interpretations.',
      'Meet fictional librarians who explain what is known, what is inferred and what remains unknown.',
      'The in-world archive may contain invented lost works, clearly labelled as original game fiction.'
    ],
    source: 'https://www.britannica.com/topic/Library-of-Alexandria',
    sourceLabel: 'Encyclopaedia Britannica · Library of Alexandria'
  },
  {
    id: 'vatican',
    title: 'The Vatican Apostolic Library',
    era: 'Vatican City · formal foundation in 1475',
    category: 'Library catalogue',
    body: 'The Vatican Apostolic Library preserves manuscripts, printed books, coins and other historical collections. It is a real research institution with access rules, conservation requirements and catalogues; it is not an unrestricted public reading room for every item. The game recreates a fictionalised architectural reading complex and offers accessible texts that are public domain or licensed for use.',
    detail: [
      'Explore manuscript rooms, cataloguing desks, conservation studios and reading halls.',
      'Learn how archivists describe provenance, date, language, material and condition.',
      'Use facsimiles and catalogue records rather than handling fragile originals.',
      'Search open-access digital collections and public-domain texts.',
      'Fictional secret stacks are story locations, not claims about real restricted holdings.'
    ],
    source: 'https://www.vaticanlibrary.va/',
    sourceLabel: 'Vatican Apostolic Library · Official site'
  },
  {
    id: 'ashurbanipal',
    title: 'The Library of Ashurbanipal',
    era: '7th century BCE · Nineveh',
    category: 'Library catalogue',
    body: 'The royal library associated with the Assyrian king Ashurbanipal preserved thousands of clay tablets and fragments. Its texts include myths, omens, medicine, rituals, lexical lists and scholarly works. The tablets are a remarkable window into scribal learning and the deliberate collection of knowledge in the ancient Near East.',
    detail: [
      'Examine cuneiform impressions and learn how wedge marks were made with a stylus.',
      'Compare a tablet’s transliteration, translation and museum catalogue description.',
      'Discover how scribes copied, collated and corrected texts.',
      'The game’s tablet room includes puzzles based on authentic writing-system principles.'
    ],
    source: 'https://www.britishmuseum.org/collection/galleries/assyria',
    sourceLabel: 'The British Museum · Assyria collection'
  },
  {
    id: 'great-year',
    title: 'The Great Year and the Turning Sky',
    era: 'Astronomical learning archive',
    category: 'World clock',
    body: 'Within Little Known Big Reality, the world’s great clock is a 25,920-year cycle called the Great Year. Its 12 symbolic ages each span 2,160 years. This is the game’s canonical cosmology and the framework used by its mentors, maps and ancient observatories. The archive also explains the real-world astronomical concept of axial precession, so players can distinguish the game’s idealised clock from measured scientific models.',
    detail: [
      'Game-world arithmetic: 25,920 years ÷ 12 ages = 2,160 years per age.',
      'The familiar 25,920 figure is an idealised value often derived from 72 years per degree × 360 degrees; it is not a precise constant measured by modern astronomy.',
      'Axial precession is the slow change in the direction of Earth’s rotational axis, which changes the position of the equinoxes against the background stars.',
      'In the game, the Great Clock is represented through a level horizon, a turning celestial framework, seasonal markers and monumental observatories.',
      'Players collect observations, compare calendars and question how ancient cultures encoded long cycles in architecture and story.'
    ],
    source: 'https://science.nasa.gov/solar-system/skywatching/what-is-precession/',
    sourceLabel: 'NASA · Precession'
  },
  {
    id: 'area15',
    title: 'Area 15: The Human Question',
    era: 'Modern era · fictional investigation zone',
    category: 'Investigation file',
    body: 'Area 15 is an original fictional location inspired by the secrecy and mythology surrounding restricted research facilities. Every person discovered here is human. Players investigate hangars, laboratories, records rooms, test ranges and security systems. The mystery is what people are building, testing and hiding—not the discovery of extraterrestrial beings.',
    detail: [
      'Interview human engineers, pilots, administrators, guards and former contractors.',
      'Compare witness accounts with physical evidence and dated documents.',
      'Investigate aircraft, sensor systems, materials science, communications and experimental prototypes.',
      'Separate verified evidence, testimony, speculation and deliberately planted misinformation.',
      'No alien characters, little green visitors or extraterrestrial species are hidden in this location.'
    ]
  },
  {
    id: 'builders',
    title: 'The Master Builders’ Field Manual',
    era: 'An in-world reconstruction based on ancient craft',
    category: 'Construction manual',
    body: 'The builder mentors are fictional time-travelling teachers whose lessons are grounded in documented ancient materials, tools and engineering constraints. They are not presented as recovered eyewitnesses. Their task is to teach players to reason like practical builders: measure, test, document, revise and respect the limits of evidence.',
    detail: [
      'Survey: establish a level datum, mark the footprint and check diagonals for squareness.',
      'Foundation: investigate soil bearing capacity, water table, drainage and settlement before raising heavy walls.',
      'Material trials: test clay mixes, brick dimensions, drying, firing and mortar compatibility.',
      'Lifting and transport: plan ramps, sledges, rollers, ropes, staging platforms and safe work sequences.',
      'Quality control: inspect each course, stagger joints, check plumb and level, and log repairs.',
      'Construction planning: estimate labour, food, water, fuel, timber, transport and seasonal constraints.',
      'Completion: protect surfaces, provide maintenance routes and document every design decision.'
    ]
  }
];
