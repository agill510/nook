import { useId } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { C } from './theme';

/**
 * Nook mark: an open book with soft rounded pages and no lines, in a single colour (paper on leaf green),
 * the same drawing as the app icon (brand/nook-icon-openbook.svg). No letters.
 */
const PAGE = 'M48.5 31C41 25 30 24 21 25.5Q16.5 26.3 16.5 31V68.5Q16.5 73 21 72.5C30 71.3 40.5 72.5 48.5 78Z';
const COVER = 'M11.5 34V74Q11.5 79 17 78.3C29 76.8 41 78 50 84C59 78 71 76.8 83 78.3Q88.5 79 88.5 74V34';
const FIT = 'translate(50 50) scale(0.88) translate(-50 -51.4)';

export function Logo({ size = 108, bare }: { size?: number; bare?: boolean }) {
  const id = `nook${useId().replace(/:/g, '')}`;
  const ink = bare ? C.text : C.bg;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Nook logo">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#49A96B" />
          <Stop offset="0.5" stopColor={C.volt} />
          <Stop offset="1" stopColor="#3B995D" />
        </LinearGradient>
      </Defs>
      {bare ? null : <Rect width={100} height={100} rx={30} fill={`url(#${id})`} />}
      <G transform={FIT}>
        <Path d={PAGE} fill={ink} />
        <Path d={PAGE} fill={ink} transform="translate(100 0) scale(-1 1)" />
        <Path d={COVER} fill="none" stroke={ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      </G>
    </Svg>
  );
}
