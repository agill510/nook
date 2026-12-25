import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';

import { useNav } from '../lib/nav';
import { HAS_OL, searchBooks, trendingBooks } from '../lib/openlib';
import { byLine } from '../lib/stats';
import { useStore } from '../lib/store';
import type { Book } from '../lib/types';
import { Cover } from '../ui/Cover';
import { Icon, Screen, T } from '../ui/kit';
import { ShelfRows } from '../ui/ShelfRows';
import { C, F, R, S } from '../ui/theme';
import { Pop, Press as Pressable, Rise } from '../ui/motion';

export default function Search() {
  const { state, toggleWant } = useStore();
  const nav = useNav();
  const [q, setQ] = useState('');
  const [res, setRes] = useState<{ q: string; items: Book[]; error?: boolean } | null>(null);
  const [trending, setTrending] = useState<Book[]>([]);

  useEffect(() => {
    trendingBooks().then(setTrending).catch(() => {});
  }, []);

  // Search as you type, 350 ms after the last keystroke.
  const term = q.trim();
  useEffect(() => {
    if (term.length < 2) return;
    let live = true;
    const t = setTimeout(() => {
      searchBooks(term)
        .then((items) => live && setRes({ q: term, items }))
        .catch(() => live && setRes({ q: term, items: [], error: true }));
    }, 350);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [term]);
  const busy = term.length >= 2 && res?.q !== term;
  const results = term.length >= 2 && res ? res.items : null;
  const error = !!term && !!res?.error && res.q === term;

  const readIds = new Set(state.logs.map((l) => l.bookId));
  const readingIds = new Set(state.reading.map((w) => w.id));
  const wanted = new Set(state.want.map((w) => w.id));

  return (
    <Screen kicker="Find a book" title="Search">
      <View style={st.bar}>
        <Icon name="search" size={19} color={C.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Titles or authors"
          placeholderTextColor={C.faint}
          style={st.input}
          returnKeyType="search"
          autoCorrect={false}
          clearButtonMode="while-editing"
          autoFocus={nav.focusSearch}
        />
        {busy ? <ActivityIndicator color={C.muted} /> : q ? (
          <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel="Clear search">
            <Icon name="close-circle" size={19} color={C.faint} />
          </Pressable>
        ) : null}
      </View>

      {error ? <T v="label">Couldn’t reach the book database. Check your connection and try again.</T> : null}

      {results ? (
        results.length === 0 && !busy && !error ? (
          <T v="label" style={{ textAlign: 'center', marginTop: S(8) }}>No books match “{term}”.</T>
        ) : (
          <View style={{ gap: S(1) }}>
            {results.map((b, i) => {
              const on = wanted.has(b.id);
              const status = readIds.has(b.id) ? 'Read' : readingIds.has(b.id) ? 'Reading' : null;
              return (
                <Rise key={`${res?.q}-${b.id}`} i={i} still={i > 10}>
                <Pressable onPress={() => nav.openBook(b)} scale={0.98} style={({ pressed }) => [st.row, pressed && { backgroundColor: C.surface }]}>
                  <Cover book={b} width={50} radius={3} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <T style={st.title} numberOfLines={2}>{b.title}</T>
                    <T v="small" numberOfLines={1}>{[byLine(b), b.year].filter(Boolean).join(' · ') || ' '}</T>
                    {status ? <T v="small" color={C.volt}>{status}</T> : null}
                  </View>
                  <Pressable onPress={() => toggleWant(b)} hitSlop={10} style={st.save} accessibilityLabel={on ? 'Remove from want to read' : 'Add to want to read'}>
                    <Pop on={on}>
                      <Icon name={on ? 'bookmark' : 'bookmark-outline'} size={21} color={on ? C.volt : C.muted} />
                    </Pop>
                  </Pressable>
                </Pressable>
                </Rise>
              );
            })}
          </View>
        )
      ) : (
        <View style={{ gap: S(3) }}>
          <T style={st.section}>Trending this week</T>
          <ShelfRows onOpen={nav.openBook} items={trending.map((b) => ({ key: b.id, book: b }))} />
        </View>
      )}

      <T v="small" style={{ textAlign: 'center', marginTop: S(6), color: C.faint }}>
        {HAS_OL ? 'Book data and covers from Open Library.' : 'Sample books. Real search and covers come from Open Library in the live app.'}
      </T>
    </Screen>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: S(2), height: 50, borderRadius: R.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, paddingHorizontal: S(4) },
  input: { flex: 1, color: C.text, fontFamily: F.body, fontSize: 16, height: '100%', outlineStyle: 'none' } as object,
  row: { flexDirection: 'row', alignItems: 'center', gap: S(3), paddingVertical: S(2), paddingHorizontal: S(1), borderRadius: R.sm },
  title: { fontFamily: F.bodyBold, fontSize: 16 },
  save: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  section: { fontFamily: F.bodyBold, fontSize: 16, color: C.text },
});
