import { Modal, Platform, StyleSheet, View } from 'react-native';
import { interpolate, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { inYearKey, pagesLabel, type YearStats } from '../lib/stats';
import { useStore } from '../lib/store';
import { Cover } from '../ui/Cover';
import { Icon, T } from '../ui/kit';
import { Logo } from '../ui/Logo';
import { Avatar } from '../ui/PhotoPicker';
import { C, F, R, S } from '../ui/theme';
import { Animated, Press as Pressable, usePresence } from '../ui/motion';

/** A shareable "year in books" card, sized to screenshot cleanly. */
export default function YearCard({ open, onClose, stats, goal }: { open: boolean; onClose: () => void; stats: YearStats; goal?: number }) {
  const { state } = useStore();
  const insets = useSafeAreaInsets();
  const [mounted, p] = usePresence(open, 200);
  const scrim = useAnimatedStyle(() => ({ opacity: p.value }));
  const card = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(p.value, [0, 1], [0.88, 1]) }, { translateY: interpolate(p.value, [0, 1], [24, 0]) }] }));
  const recent = [...state.logs]
    .filter((l) => inYearKey(l.date, stats.year))
    .sort((a, b) => b.at - a.at)
    .map((l) => state.books[l.bookId])
    .filter((b, i, a) => b && a.findIndex((x) => x?.id === b.id) === i)
    .slice(0, 6);
  const who = state.name ? `${state.name}'s` : 'My';
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[st.scrim, { paddingTop: insets.top + S(4), paddingBottom: insets.bottom + S(4) }, scrim]}>
        <Animated.View style={[st.card, card]}>
          <View style={st.head}>
            <Logo size={34} />
            <T v="small" style={{ letterSpacing: 1.5 }}>{stats.year} IN BOOKS</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S(3) }}>
            {state.photo ? <Avatar photo={state.photo} size={48} /> : null}
            <T style={[st.who, { flex: 1 }]}>{who} year in books</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: S(3) }}>
            <T style={st.big}>{stats.books}</T>
            <T v="label" style={{ marginBottom: S(5), fontSize: 16 }}>{goal ? `of ${goal} books${stats.books >= goal ? ' ✓' : ''}` : stats.books === 1 ? 'book' : 'books'}</T>
          </View>
          <View style={st.row}>
            <Fact k="Pages" v={pagesLabel(stats.pages)} />
            <Fact k="Top genre" v={stats.topGenres[0]?.name ?? '–'} />
            <Fact k="Avg" v={stats.avgRating != null ? `${stats.avgRating}★` : '–'} />
          </View>
          <View style={st.covers}>
            {recent.map((b) => (b ? <Cover key={b.id} book={b} width={78} radius={4} /> : null))}
          </View>
          {stats.favourite ? (
            <T v="small">
              Favourite: <T v="small" color={C.text}>{stats.favourite.title}</T>
            </T>
          ) : null}
        </Animated.View>
        <T v="small" style={{ textAlign: 'center', marginTop: S(4) }}>{Platform.OS === 'web' ? 'Screenshot to share' : 'Take a screenshot to share it'}</T>
        <Pressable onPress={onClose} style={st.close} accessibilityRole="button">
          <Icon name="close" size={18} />
          <T style={{ fontFamily: F.bodyBold, fontSize: 15 }}>Close</T>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <T v="small">{k}</T>
      <T style={{ fontFamily: F.bodyBold, fontSize: 16 }} numberOfLines={1}>{v}</T>
    </View>
  );
}

const st = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(251,250,243,0.97)', justifyContent: 'center', paddingHorizontal: S(5) },
  card: { backgroundColor: C.surface, borderRadius: R.lg + 6, borderWidth: 1, borderColor: C.line, padding: S(5), gap: S(4) },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  who: { fontFamily: F.display, fontSize: 30, lineHeight: 34, color: C.text },
  big: { fontFamily: F.display, fontSize: 116, lineHeight: 120, color: C.volt, letterSpacing: -3 },
  row: { flexDirection: 'row', gap: S(3), paddingVertical: S(3), borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line },
  covers: { flexDirection: 'row', flexWrap: 'wrap', gap: S(2) },
  close: { alignSelf: 'center', flexDirection: 'row', gap: S(2), alignItems: 'center', marginTop: S(4), height: 44, paddingHorizontal: S(5), borderRadius: R.pill, backgroundColor: C.surface2 },
});
