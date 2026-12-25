import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import type { Book } from '../lib/types';
import { Cover } from './Cover';
import { Press as Pressable, Rise } from './motion';
import { C, S } from './theme';
import { useGrid } from './useGrid';

export type ShelfItem = { key: string; book: Book; below?: ReactNode; label?: string };

const COLS = 3;

/**
 * Books standing on shelves, three to a row: each row sits on a hairline shelf with a faint,
 * short reflection of the covers' bottom edges. Rows fade up into place one after another.
 */
export function ShelfRows({ items, onOpen, start = 0 }: { items: ShelfItem[]; onOpen: (b: Book) => void; start?: number }) {
  const gap = S(4);
  const pad = S(3);
  const w = useGrid(COLS, gap, S(5) + pad);
  const h = Math.round(w * 1.5);
  const refl = Math.round(h * 0.12);
  const rows: ShelfItem[][] = [];
  for (let i = 0; i < items.length; i += COLS) rows.push(items.slice(i, i + COLS));
  return (
    <View style={{ gap: S(6) }}>
      {rows.map((row, ri) => (
        <Rise key={ri} i={start + ri} still={start + ri > 8}>
          <View style={[st.shelf, { top: h }]} />
          <View style={{ flexDirection: 'row', gap, paddingHorizontal: pad }}>
            {row.map((it) => (
              <Pressable key={it.key} onPress={() => onOpen(it.book)} style={{ width: w }} accessibilityLabel={it.label ?? it.book.title}>
                <Cover book={it.book} width={w} radius={3} style={st.cover} />
                <View style={[st.reflection, { height: refl }]} pointerEvents="none">
                  <View style={{ transform: [{ scaleY: -1 }] }}>
                    <Cover book={it.book} width={w} radius={3} />
                  </View>
                </View>
                {it.below ? <View style={{ marginTop: S(2), alignItems: 'center' }}>{it.below}</View> : null}
              </Pressable>
            ))}
          </View>
        </Rise>
      ))}
    </View>
  );
}

const soft = Platform.OS === 'web' ? ({ filter: 'blur(2px)', maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.6), transparent)', WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.6), transparent)' } as object) : null;

const st = StyleSheet.create({
  shelf: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth * 2, backgroundColor: C.line },
  cover: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  reflection: { overflow: 'hidden', opacity: 0.18, ...soft },
});
