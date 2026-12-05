// Design tokens shared with the Figma design system (lavender ground, navy primary,
// white panels, yellow + pink accents, pastel interest families).
export const C = {
  bg: '#E4E3F4',
  bg2: '#D8D6EE',
  surface: '#FFFFFF',
  surface2: '#F3F2FB',
  navy: '#25366B',
  navy2: '#3A4C85',
  ink: '#1E2650',
  ink2: '#454C74',
  muted: '#666C90',
  placeholder: '#9A9DB8',
  line: '#CFCDE8',
  lilac: '#B7B3DF',
  yellow: '#F6B12D',
  pink: '#EC81AA',
  focus: '#4A63D9',
  error: '#C2386F',
  ok: '#2F9E77',
  teamInk: '#293F68',
  onNavyMuted: '#C9CBEA',
} as const;

export type Family = 'pink' | 'blue' | 'mint' | 'yellow' | 'custom';

/** Strong family colour (selected chips, card header, tags). */
export const FAM_STRONG: Record<Family, string> = {
  pink: '#F7BCD3',
  blue: '#BCCDF6',
  mint: '#BFE7D7',
  yellow: '#FCD98A',
  custom: '#D9D3F6',
};

/** Soft family tint (unselected chips, card art background). */
export const FAM_TINT: Record<Family, string> = {
  pink: '#FCE6EF',
  blue: '#E6ECFC',
  mint: '#E7F6F0',
  yellow: '#FEF1D2',
  custom: '#EFECFC',
};

export const F = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  display: 'Rubik_700Bold',
  displayMedium: 'Rubik_500Medium',
} as const;

export const R = 16;
