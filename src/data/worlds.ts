import type { InteractiveTarget } from '../engine/interaction';

export type WorldCategory =
  | 'Ancient Civilizations'
  | 'Medieval Age'
  | 'Modern History'
  | 'Fictional Futures'
  | 'Mysterious Dimensions';

export type WorldEnvironment = 'ancient' | 'medieval' | 'modern' | 'future' | 'unknown';

export interface TemporalWorld {
  id: string;
  title: string;
  era: string;
  year: string;
  category: WorldCategory;
  summary: string;
  coordinates: string;
  duration: string;
  classification: 'Historical inspiration' | 'Speculative fiction';
  environment: WorldEnvironment;
  environmentAssets: string[];
  loadingStage: string;
  palette: {
    sky: string;
    fog: string;
    ground: string;
    accent: string;
  };
  interactiveObjects: InteractiveTarget[];
  discoveryIds: string[];
}

export const TEMPORAL_WORLDS: TemporalWorld[] = [
  {
    id: 'kemet-sun-temple',
    title: 'Sanctum of the Solar Disc',
    era: 'New Kingdom Egypt',
    year: '1340 BCE',
    category: 'Ancient Civilizations',
    summary:
      'Walk among monumental sandstone columns, distant pyramids, and objects inspired by ancient Egyptian history.',
    coordinates: '25.7188° N, 32.6573° E',
    duration: '15–25 min',
    classification: 'Historical inspiration',
    environment: 'ancient',
    environmentAssets: ['procedural/egyptian-temple', 'procedural/giza-pyramids'],
    loadingStage: 'Carving the Solar Temple',
    palette: { sky: '#17120c', fog: '#17120c', ground: '#30251a', accent: '#D8B46A' },
    interactiveObjects: [
      {
        id: 'solar-astrolabe',
        title: 'Solar Astrolabe of Heliopolis',
        subtitle: 'Astronomical Instrument · 1340 BCE',
        promptLabel: 'Inspect Solar Astrolabe',
        description: 'An imagined object inspired by ancient Egyptian skywatching.',
        details:
          'This instrument and its story are fictional. Ancient Egyptian sky observation is part of the historical context that inspired it.',
        position: [-3.2, 1.45, 1.5],
        radius: 3.3,
        category: 'artifact',
      },
      {
        id: 'foundation-stele',
        title: 'Stele of the Eternal Horizon',
        subtitle: 'Carved Sandstone Monument · 1340 BCE',
        promptLabel: 'Read Foundation Stele',
        description: 'A fictional stele inspired by temple inscriptions; its text is imagined.',
        details:
          'The sanctuary and inscription are fictional. The design is inspired by the documented tradition of monumental temples and carved reliefs in ancient Egypt.',
        position: [3.2, 1.6, -3.5],
        radius: 3.4,
        category: 'inscription',
      },
      {
        id: 'ankh-altar',
        title: 'Sanctuary Ankh Relic',
        subtitle: 'Ceremonial Bronze & Gold · New Kingdom',
        promptLabel: 'Examine Ankh Relic',
        description: 'A TIMELESS-created object drawing on the ancient ankh sign for life.',
        details:
          'The ankh is an ancient Egyptian symbol associated with life. This specific relic and its connection to the time machine are fictional.',
        position: [-3.2, 1.45, -10.0],
        radius: 3.3,
        category: 'artifact',
      },
      {
        id: 'chronos-portal',
        title: 'The Chronos Solar Gate',
        subtitle: 'TIMELESS Transit Portal',
        promptLabel: 'Open Destination Portals',
        description: 'Choose a destination across five distinct dimensions.',
        details: 'Select a destination to begin a cinematic journey through time.',
        position: [0, 2.35, -17.75],
        radius: 4.5,
        category: 'portal',
      },
    ],
    discoveryIds: ['solar-astrolabe', 'foundation-stele', 'ankh-altar'],
  },
  {
    id: 'medieval-castle-village',
    title: 'The Keep at Ashenford',
    era: 'High Middle Ages',
    year: '12th century CE',
    category: 'Medieval Age',
    summary:
      'Explore a stone keep, village lanes, a market square, and everyday objects inspired by medieval life.',
    coordinates: 'A fictional European valley',
    duration: '15–25 min',
    classification: 'Historical inspiration',
    environment: 'medieval',
    environmentAssets: ['procedural/medieval-castle', 'procedural/medieval-village'],
    loadingStage: 'Raising the Castle Keep',
    palette: { sky: '#121923', fog: '#18202a', ground: '#30302b', accent: '#c9aa72' },
    interactiveObjects: [
      {
        id: 'castle-seal',
        title: 'The Castellan’s Seal',
        subtitle: 'Wax seal · Medieval-inspired',
        promptLabel: 'Inspect the Castellan’s Seal',
        description: 'A fictional wax seal styled after medieval document seals.',
        details:
          'Wax seals were used to authenticate documents in medieval Europe. This crest, castle, and document are fictional.',
        position: [-3.2, 1.2, -3.5],
        radius: 3.4,
        category: 'artifact',
      },
      {
        id: 'village-bell',
        title: 'The Village Bell',
        subtitle: 'Bronze bell · Medieval-inspired',
        promptLabel: 'Examine the Village Bell',
        description: 'An imagined community bell inspired by medieval bell traditions.',
        details:
          'Bells were used to mark time and call communities together. This village and its bell are a fictional scene, not a reconstruction of a specific place.',
        position: [3.2, 1.7, -7],
        radius: 3.4,
        category: 'artifact',
      },
      {
        id: 'castle-transit-gate',
        title: 'The Ashenford Time Gate',
        subtitle: 'TIMELESS Transit Portal',
        promptLabel: 'Open Destination Portals',
        description: 'Travel from this imagined village to another destination.',
        details: 'Choose any destination to continue your journey.',
        position: [0, 2.35, -15],
        radius: 4,
        category: 'portal',
      },
    ],
    discoveryIds: ['castle-seal', 'village-bell'],
  },
  {
    id: 'industrial-revolution',
    title: 'The Foundry District',
    era: 'Industrial Revolution',
    year: '1880 CE',
    category: 'Modern History',
    summary:
      'Walk a gaslit industrial street among brick workshops, iron machinery, and early city transport.',
    coordinates: 'A fictional 19th-century city',
    duration: '10–20 min',
    classification: 'Historical inspiration',
    environment: 'modern',
    environmentAssets: ['procedural/industrial-street', 'procedural/steam-transport'],
    loadingStage: 'Lighting the Foundry District',
    palette: { sky: '#111820', fog: '#192127', ground: '#292722', accent: '#d29355' },
    interactiveObjects: [
      {
        id: 'steam-engine',
        title: 'Workshop Steam Engine',
        subtitle: 'Industrial machinery · 19th century',
        promptLabel: 'Inspect the Steam Engine',
        description: 'An educational composite model inspired by steam-powered machinery.',
        details:
          'Steam engines powered factories, mines, and transportation during the Industrial Revolution. This machine is an educational composite, not a surviving historical artifact.',
        position: [-3.2, 1.2, -4],
        radius: 3.5,
        category: 'artifact',
      },
      {
        id: 'street-lamp',
        title: 'Gas Street Lamp',
        subtitle: 'Urban technology · 19th century',
        promptLabel: 'Examine the Gas Lamp',
        description: 'A lantern marks the shift toward illuminated city streets.',
        details:
          'Gas lighting spread through many cities during the 19th century, changing night-time streets and public life. This lamp belongs to the fictional Foundry District.',
        position: [3.2, 1.5, -8],
        radius: 3.5,
        category: 'artifact',
      },
      {
        id: 'foundry-transit-gate',
        title: 'The Foundry Time Gate',
        subtitle: 'TIMELESS Transit Portal',
        promptLabel: 'Open Destination Portals',
        description: 'Choose another point in time from this historic-inspired street.',
        details: 'Select a portal to begin your next journey.',
        position: [0, 2.35, -15],
        radius: 4,
        category: 'portal',
      },
    ],
    discoveryIds: ['steam-engine', 'street-lamp'],
  },
  {
    id: 'neo-heliopolis-2190',
    title: 'Neo-Heliopolis Citadel',
    era: 'Solaris Epoch',
    year: '2190 CE',
    category: 'Fictional Futures',
    summary:
      'A speculative solar city of luminous towers, intelligent infrastructure, and imagined transit technology.',
    coordinates: 'Imagined future Cairo',
    duration: '20–30 min',
    classification: 'Speculative fiction',
    environment: 'future',
    environmentAssets: ['procedural/futurist-citadel', 'procedural/solar-transit'],
    loadingStage: 'Synchronizing the Solar Citadel',
    palette: { sky: '#081425', fog: '#10243a', ground: '#101c2a', accent: '#51d7d1' },
    interactiveObjects: [
      {
        id: 'solar-oracle',
        title: 'Solar Oracle Node',
        subtitle: 'Speculative technology · 2190',
        promptLabel: 'Connect to the Solar Oracle',
        description: 'An imagined civic intelligence coordinating the city’s solar grid.',
        details:
          'The Solar Oracle, its artificial intelligence, and this future society are fictional. They are speculative design concepts, not predictions or historical claims.',
        position: [-3.2, 1.3, -4],
        radius: 3.5,
        category: 'artifact',
      },
      {
        id: 'skyline-transit',
        title: 'Magnetic Skyway',
        subtitle: 'Imagined transportation · 2190',
        promptLabel: 'Inspect the Magnetic Skyway',
        description: 'A conceptual silent transit line glides above the city.',
        details:
          'This zero-emission magnetic transit system is speculative fiction created for TIMELESS.',
        position: [3.2, 1.5, -8],
        radius: 3.5,
        category: 'artifact',
      },
      {
        id: 'future-transit-gate',
        title: 'The Solaris Time Gate',
        subtitle: 'TIMELESS Transit Portal',
        promptLabel: 'Open Destination Portals',
        description: 'Step between the imagined future and other dimensions.',
        details: 'Choose another destination to continue your journey.',
        position: [0, 2.35, -15],
        radius: 4,
        category: 'portal',
      },
    ],
    discoveryIds: ['solar-oracle', 'skyline-transit'],
  },
  {
    id: 'aether-chronos-rift',
    title: 'The Chronos Rift',
    era: 'Uncharted Continuum',
    year: 'Outside Time',
    category: 'Mysterious Dimensions',
    summary:
      'A fictional dimension of floating ruins, fractured horizons, and hidden monuments beyond recorded history.',
    coordinates: 'A fictional dimension',
    duration: '15–20 min',
    classification: 'Speculative fiction',
    environment: 'unknown',
    environmentAssets: ['procedural/floating-ruins', 'procedural/chronos-monuments'],
    loadingStage: 'Stabilizing the Uncharted Continuum',
    palette: { sky: '#100b1b', fog: '#1c1230', ground: '#1d1730', accent: '#bd86ff' },
    interactiveObjects: [
      {
        id: 'rift-monolith',
        title: 'The Unwritten Monolith',
        subtitle: 'Imaginary monument · Outside time',
        promptLabel: 'Read the Unwritten Monolith',
        description: 'Its markings shift whenever the fractured sky changes.',
        details:
          'The monument, inscriptions, and dimension are entirely fictional. There is no historical record or archaeological evidence for this place.',
        position: [-3.2, 1.6, -4],
        radius: 3.5,
        category: 'inscription',
      },
      {
        id: 'rift-keystone',
        title: 'Keystone of the Fourth Horizon',
        subtitle: 'Imaginary relic · Outside time',
        promptLabel: 'Examine the Keystone',
        description: 'A suspended prism refracts light from an impossible sky.',
        details:
          'This relic and all associated lore are invented for TIMELESS and are not historical discoveries.',
        position: [3.2, 1.4, -8],
        radius: 3.5,
        category: 'artifact',
      },
      {
        id: 'rift-transit-gate',
        title: 'The Rift Time Gate',
        subtitle: 'TIMELESS Transit Portal',
        promptLabel: 'Open Destination Portals',
        description: 'Return to the recorded timeline or travel to another imagined world.',
        details: 'Select a portal to travel to another dimension.',
        position: [0, 2.35, -15],
        radius: 4,
        category: 'portal',
      },
    ],
    discoveryIds: ['rift-monolith', 'rift-keystone'],
  },
];

export function getWorldById(id: string | undefined): TemporalWorld {
  const legacyIds: Record<string, string> = {
    'alexandria-archive': 'kemet-sun-temple',
    'apollo-orbital-1969': 'industrial-revolution',
  };
  const resolvedId = id ? legacyIds[id] ?? id : undefined;
  return TEMPORAL_WORLDS.find((world) => world.id === resolvedId) ?? TEMPORAL_WORLDS[0];
}
