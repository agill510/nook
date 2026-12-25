/**
 * Nook visual system: "Reading room".
 * Warm off-white paper, near-black ink for text and pill buttons, one light leaf green for stars, progress and highlights.
 * Playfair Display for titles (a bookish serif no other studio app uses), Montserrat for everything else.
 */
export const C = {
  bg: '#FBFAF3',
  surface: '#FFFFFF',
  surface2: '#F1F0E6',
  shelf: '#ECEBE2',
  line: '#E5E3D7',
  text: '#17171A',
  muted: '#6E6D66',
  faint: '#A8A69B',
  /** Leaf green: stars, bars, progress, small highlights. */
  volt: '#3FA463',
  /** Text or icons on leaf green. */
  voltInk: '#FFFFFF',
  /** Black pills (primary buttons, selected chips) and the text on them. */
  ink: '#17171A',
  onInk: '#FBFAF3',
  danger: '#D93A3A',
};

export const F = {
  display: 'PlayfairDisplay_600SemiBold',
  displayItalic: 'PlayfairDisplay_400Regular_Italic',
  displayMed: 'Montserrat_600SemiBold',
  body: 'Montserrat_400Regular',
  bodyMed: 'Montserrat_500Medium',
  bodyBold: 'Montserrat_600SemiBold',
};

export const R = { sm: 10, md: 16, lg: 22, pill: 999 };
export const S = (n: number) => n * 4;
