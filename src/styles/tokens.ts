export const COLORS = {
  obsidian: '#100E0A',
  gold: '#D8B46A',
  bronze: '#80502E',
  charcoal: '#29231B',
  ivory: '#E8DDC6',
} as const;

export const TYPOGRAPHY = {
  display: "'Cinzel', serif",
  editorial: "'Cormorant Garamond', serif",
  sans: "'Inter', system-ui, sans-serif",
} as const;

export const SPACING = {
  sectionY: 'py-20 md:py-28 lg:py-32',
  container: 'max-w-7xl mx-auto px-5 sm:px-8 lg:px-12',
} as const;

export const ANIMATION = {
  easeLuxury: 'cubic-bezier(0.22, 1, 0.36, 1)',
  durationFast: 0.25,
  durationMedium: 0.55,
  durationSlow: 0.9,
} as const;

export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;
