export interface DiscoverySource {
  id: string;
  title: string;
  organization: string;
  url: string;
}

export interface DiscoveryFact {
  text: string;
  sourceIds: string[];
}

export interface ArtifactDiscovery {
  id: string;
  worldId: string;
  title: string;
  period: string;
  civilization: string;
  description: string;
  significance: string;
  preview: 'astronomy' | 'inscription' | 'ankh' | 'seal' | 'bell' | 'engine' | 'lamp' | 'solar' | 'transit' | 'monolith' | 'keystone';
  classification: 'Historical context with fictional artifact' | 'Speculative fiction';
  verifiedContext: DiscoveryFact[];
  scholarlyInterpretations: string[];
  fictionalStory: string | null;
  sourceIds: string[];
}

export const DISCOVERY_SOURCES: DiscoverySource[] = [
  {
    id: 'british-museum-ankh',
    title: 'The ankh',
    organization: 'The British Museum',
    url: 'https://www.britishmuseum.org/collection/term/x30621',
  },
  {
    id: 'met-astronomy',
    title: 'Astronomy in Ancient Egypt',
    organization: 'The Metropolitan Museum of Art',
    url: 'https://www.metmuseum.org/toah/hd/astr/hd_astr.htm',
  },
  {
    id: 'met-egypt',
    title: 'Egypt in the New Kingdom (ca. 1550–1070 B.C.)',
    organization: 'The Metropolitan Museum of Art',
    url: 'https://www.metmuseum.org/toah/hd/nking/hd_nking.htm',
  },
  {
    id: 'britannica-castle',
    title: 'Castle architecture',
    organization: 'Encyclopaedia Britannica',
    url: 'https://www.britannica.com/technology/castle-architecture',
  },
  {
    id: 'britannica-seal',
    title: 'Seal (heraldry)',
    organization: 'Encyclopaedia Britannica',
    url: 'https://www.britannica.com/topic/seal-heraldry',
  },
  {
    id: 'britannica-bell',
    title: 'Bell',
    organization: 'Encyclopaedia Britannica',
    url: 'https://www.britannica.com/art/bell-music',
  },
  {
    id: 'science-museum-industrial-city',
    title: 'World’s first industrial city',
    organization: 'Science and Industry Museum',
    url: 'https://www.scienceandindustrymuseum.org.uk/objects-and-stories/worlds-first-industrial-city',
  },
  {
    id: 'science-museum-railways',
    title: 'The first railways',
    organization: 'Science and Industry Museum',
    url: 'https://www.scienceandindustrymuseum.org.uk/objects-and-stories/first-railways',
  },
  {
    id: 'britannica-gas-lighting',
    title: 'Gas lighting',
    organization: 'Encyclopaedia Britannica',
    url: 'https://www.britannica.com/technology/gas-lighting',
  },
];

export const ARTIFACT_DISCOVERIES: ArtifactDiscovery[] = [
  {
    id: 'solar-astrolabe',
    worldId: 'kemet-sun-temple',
    title: 'Solar Astrolabe of Heliopolis',
    period: 'New Kingdom-inspired setting · c. 1550–1070 BCE',
    civilization: 'Ancient Egypt',
    description:
      'This imagined instrument invites visitors to think about how ancient people observed the sky. It is not an excavated Egyptian object, and the design is not presented as a historical instrument.',
    significance:
      'The object itself has no archaeological significance. Its purpose is to introduce the documented place of celestial observation in ancient Egyptian life.',
    preview: 'astronomy',
    classification: 'Historical context with fictional artifact',
    verifiedContext: [
      {
        text: 'Ancient Egyptians observed the night sky and used astronomical knowledge in religious and practical contexts.',
        sourceIds: ['met-astronomy'],
      },
    ],
    scholarlyInterpretations: [],
    fictionalStory: 'The brass rings and their connection to the TIMELESS portal are fictional.',
    sourceIds: ['met-astronomy'],
  },
  {
    id: 'foundation-stele',
    worldId: 'kemet-sun-temple',
    title: 'Stele of the Eternal Horizon',
    period: 'New Kingdom-inspired setting · c. 1550–1070 BCE',
    civilization: 'Ancient Egypt',
    description:
      'A fictional carved monument inspired by Egyptian temple inscriptions. The sanctuary, inscription, and story were created for this experience.',
    significance:
      'The stele is not a historical artifact. It provides a way to discuss the role of monumental temples and carved imagery in ancient Egypt.',
    preview: 'inscription',
    classification: 'Historical context with fictional artifact',
    verifiedContext: [
      {
        text: 'Monumental temples and carved reliefs are part of the surviving material culture of New Kingdom Egypt.',
        sourceIds: ['met-egypt'],
      },
    ],
    scholarlyInterpretations: [],
    fictionalStory: 'The text and dedication shown on the stele are fictional and should not be read as a translation.',
    sourceIds: ['met-egypt'],
  },
  {
    id: 'ankh-altar',
    worldId: 'kemet-sun-temple',
    title: 'Sanctuary Ankh Relic',
    period: 'Ancient Egypt · used across multiple periods',
    civilization: 'Ancient Egypt',
    description:
      'The ankh sign is a recognizable motif in ancient Egyptian art. This particular ceremonial relic is a TIMELESS-created object, not a documented museum artifact.',
    significance:
      'The ankh hieroglyph is associated with life. Seeing it in art offers a starting point for exploring Egyptian writing and religious symbolism.',
    preview: 'ankh',
    classification: 'Historical context with fictional artifact',
    verifiedContext: [
      {
        text: 'The ankh is an ancient Egyptian hieroglyph and symbol associated with life.',
        sourceIds: ['british-museum-ankh'],
      },
    ],
    scholarlyInterpretations: [],
    fictionalStory: 'The relic’s material, sanctuary location, and link to time travel are fictional.',
    sourceIds: ['british-museum-ankh'],
  },
  {
    id: 'castle-seal',
    worldId: 'medieval-castle-village',
    title: 'The Castellan’s Seal',
    period: 'High Middle Ages-inspired setting · 12th century',
    civilization: 'Medieval Europe',
    description:
      'A fictional wax seal styled after seals used on medieval documents. The crest, owner, and charter in TIMELESS are invented.',
    significance:
      'Seals offer a window into how people and institutions marked documents and represented authority. This example is not an original seal.',
    preview: 'seal',
    classification: 'Historical context with fictional artifact',
    verifiedContext: [
      {
        text: 'Seals were used to authenticate documents and were often associated with the authority of the person or institution that issued them.',
        sourceIds: ['britannica-seal'],
      },
      {
        text: 'Medieval castles served defensive and residential purposes, with designs that changed over time and by region.',
        sourceIds: ['britannica-castle'],
      },
    ],
    scholarlyInterpretations: [],
    fictionalStory: 'The Ashenford castle, its castellan, seal design, and charter are fictional.',
    sourceIds: ['britannica-seal', 'britannica-castle'],
  },
  {
    id: 'village-bell',
    worldId: 'medieval-castle-village',
    title: 'The Village Bell',
    period: 'High Middle Ages-inspired setting · 12th century',
    civilization: 'Medieval Europe',
    description:
      'An imagined village bell inspired by the long history of bells in community and religious life. It is not a surviving medieval bell.',
    significance:
      'Bells could communicate across a settlement, making sound an important part of shared public life.',
    preview: 'bell',
    classification: 'Historical context with fictional artifact',
    verifiedContext: [
      {
        text: 'Bells have been used in religious, civic, and musical settings; their roles and traditions vary across places and periods.',
        sourceIds: ['britannica-bell'],
      },
    ],
    scholarlyInterpretations: [],
    fictionalStory: 'The bell’s village, casting date, and specific use in Ashenford are fictional.',
    sourceIds: ['britannica-bell'],
  },
  {
    id: 'steam-engine',
    worldId: 'industrial-revolution',
    title: 'Workshop Steam Engine',
    period: 'Industrial Revolution · 18th–19th centuries',
    civilization: 'Industrial Britain (inspired setting)',
    description:
      'An educational composite model inspired by steam-powered machinery. It is not a replica of one specific surviving engine.',
    significance:
      'Steam power became important to industrial production and transport. Its development reshaped work, cities, and travel.',
    preview: 'engine',
    classification: 'Historical context with fictional artifact',
    verifiedContext: [
      {
        text: 'Manchester’s cotton industry grew rapidly during industrialization, helping transform the city and its economy.',
        sourceIds: ['science-museum-industrial-city'],
      },
      {
        text: 'The Liverpool and Manchester Railway opened in 1830 and was an early inter-city railway serving both passengers and goods.',
        sourceIds: ['science-museum-railways'],
      },
    ],
    scholarlyInterpretations: [],
    fictionalStory: 'The Foundry District and the engine displayed there are fictional composites.',
    sourceIds: ['science-museum-industrial-city', 'science-museum-railways'],
  },
  {
    id: 'street-lamp',
    worldId: 'industrial-revolution',
    title: 'Gas Street Lamp',
    period: 'Industrial Revolution · 19th century',
    civilization: 'Industrial Britain (inspired setting)',
    description:
      'A fictional street fixture inspired by the spread of gas lighting in towns and cities. It is not a specific historical lamp.',
    significance:
      'New forms of street lighting changed how public spaces could be used after dark, though access and adoption varied between cities.',
    preview: 'lamp',
    classification: 'Historical context with fictional artifact',
    verifiedContext: [
      {
        text: 'Gas lighting became an important form of urban illumination during the 19th century.',
        sourceIds: ['britannica-gas-lighting'],
      },
    ],
    scholarlyInterpretations: [],
    fictionalStory: 'This lamp and the street it illuminates belong to the fictional Foundry District.',
    sourceIds: ['britannica-gas-lighting'],
  },
  {
    id: 'solar-oracle',
    worldId: 'neo-heliopolis-2190',
    title: 'Solar Oracle Node',
    period: 'Imagined future · 2190 CE',
    civilization: 'Fictional future civilization',
    description:
      'An imagined civic intelligence coordinating a city-wide solar grid. The technology and society are speculative fiction.',
    significance:
      'This concept invites visitors to consider possible relationships between cities, energy, and automated systems without presenting a prediction.',
    preview: 'solar',
    classification: 'Speculative fiction',
    verifiedContext: [],
    scholarlyInterpretations: [],
    fictionalStory: 'The Solar Oracle, its capabilities, and Neo-Heliopolis are entirely fictional.',
    sourceIds: [],
  },
  {
    id: 'skyline-transit',
    worldId: 'neo-heliopolis-2190',
    title: 'Magnetic Skyway',
    period: 'Imagined future · 2190 CE',
    civilization: 'Fictional future civilization',
    description:
      'A conceptual transit line imagined above a future city. Its design and operation are invented for TIMELESS.',
    significance:
      'The skyway is a storytelling device for exploring how future transport might be imagined; it does not describe an existing system.',
    preview: 'transit',
    classification: 'Speculative fiction',
    verifiedContext: [],
    scholarlyInterpretations: [],
    fictionalStory: 'This transport system and its zero-emission operation are speculative fiction, not a claim about future technology.',
    sourceIds: [],
  },
  {
    id: 'rift-monolith',
    worldId: 'aether-chronos-rift',
    title: 'The Unwritten Monolith',
    period: 'Outside recorded time · fictional setting',
    civilization: 'Imaginary dimension',
    description:
      'A mysterious monument in a fictional dimension. Its changing markings are part of the invented setting, not an archaeological find.',
    significance:
      'The monolith is intended for imaginative exploration only and carries no historical claim.',
    preview: 'monolith',
    classification: 'Speculative fiction',
    verifiedContext: [],
    scholarlyInterpretations: [],
    fictionalStory: 'The monument, symbols, and dimension are entirely fictional.',
    sourceIds: [],
  },
  {
    id: 'rift-keystone',
    worldId: 'aether-chronos-rift',
    title: 'Keystone of the Fourth Horizon',
    period: 'Outside recorded time · fictional setting',
    civilization: 'Imaginary dimension',
    description:
      'A suspended prism from an invented world beyond the recorded timeline. It is not a historical or archaeological object.',
    significance:
      'The keystone is a fictional discovery created to encourage curiosity about the unknown while keeping fiction distinct from evidence.',
    preview: 'keystone',
    classification: 'Speculative fiction',
    verifiedContext: [],
    scholarlyInterpretations: [],
    fictionalStory: 'The keystone, its powers, and its origin are entirely fictional.',
    sourceIds: [],
  },
];

export const getDiscoveryById = (id: string) =>
  ARTIFACT_DISCOVERIES.find((discovery) => discovery.id === id);

export const getSourceById = (id: string) =>
  DISCOVERY_SOURCES.find((source) => source.id === id);
