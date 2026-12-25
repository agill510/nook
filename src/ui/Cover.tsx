import { Image } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { coverUrl, HAS_OL } from '../lib/openlib';
import type { Book } from '../lib/types';
import { C, F } from './theme';

const TINTS = ['#2F4E6E', '#5A2A2A', '#3B5A2E', '#6E5A8C', '#8C5A25', '#2E6E73', '#4A3C7A', '#7A3A4E'];
const tintFor = (id: string) => TINTS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];

/** A 2:3 book cover. Real Open Library artwork when there is one; otherwise a drawn cloth cover with the title and author. */
export function Cover({ book, width, style, radius = 6 }: { book: Book; width: number; style?: StyleProp<ViewStyle>; radius?: number }) {
  const h = Math.round(width * 1.5);
  const uri = HAS_OL ? coverUrl(book.cover, width > 120 ? 'L' : 'M') ?? book.coverSrc ?? null : null;
  const box = [{ width, height: h, borderRadius: radius }, s.box, style];
  if (uri) return <Image source={{ uri }} style={box as object} contentFit="cover" transition={150} accessibilityLabel={book.title} recyclingKey={book.id} />;
  const big = width >= 140;
  return (
    <View style={[box, { backgroundColor: book.tint ?? tintFor(book.id), padding: Math.max(6, width * 0.09), justifyContent: 'space-between' }]} accessibilityLabel={book.title}>
      <View style={[s.band, { height: Math.max(2, width * 0.025) }]} />
      <View>
        <Text numberOfLines={4} style={{ fontFamily: F.display, color: '#FFF8EC', fontSize: Math.max(11, width * (big ? 0.12 : 0.14)), lineHeight: Math.max(12, width * (big ? 0.135 : 0.155)) }}>
          {book.title}
        </Text>
        {width >= 70 && book.authors?.[0] ? <Text numberOfLines={1} style={{ fontFamily: F.bodyMed, color: 'rgba(255,248,236,0.65)', fontSize: Math.max(9, width * 0.07), marginTop: 3 }}>{book.authors[0]}</Text> : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: C.surface2, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.08)' },
  band: { backgroundColor: 'rgba(255,248,236,0.35)', borderRadius: 2 },
});
