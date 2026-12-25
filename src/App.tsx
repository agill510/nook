import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HAS_CLOUD, useGuest } from './lib/cloud';
import { HEADLINE, SUBHEAD } from './lib/env';
import { NavCtx, type Nav, type Tab } from './lib/nav';
import { useStore } from './lib/store';
import type { Book } from './lib/types';
import BookSheet from './screens/BookSheet';
import GoalSheet from './screens/GoalSheet';
import Onboarding from './screens/Onboarding';
import Search from './screens/Search';
import Shelf from './screens/Shelf';
import Stats from './screens/Stats';
import You from './screens/You';
import { AuthScreen } from './ui/AuthScreen';
import { Icon, T, type IconName } from './ui/kit';
import { Logo } from './ui/Logo';
import { Animated, Pop, Press as Pressable, Rise, SPRING } from './ui/motion';
import { C, F, S } from './ui/theme';


const TABS: { id: Tab; label: string; icon: IconName; on: IconName }[] = [
  { id: 'shelf', label: 'Shelf', icon: 'book-outline', on: 'book' },
  { id: 'search', label: 'Search', icon: 'search-outline', on: 'search' },
  { id: 'stats', label: 'Stats', icon: 'stats-chart-outline', on: 'stats-chart' },
  { id: 'you', label: 'You', icon: 'person-outline', on: 'person' },
];

const SCREENS = { shelf: Shelf, search: Search, stats: Stats, you: You };


export default function App() {
  const { state, ready, cloud } = useStore();
  // Phone apps only: "Skip for now" on the first screen keeps the app usable without an account.
  const [guest, setGuest] = useGuest();
  useEffect(() => {
    if (cloud.session && guest) setGuest(false);
  }, [cloud.session, guest, setGuest]);
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('shelf');
  const [book, setBook] = useState<Book | null>(null);
  const [goal, setGoal] = useState(false);
  const [focusSearch, setFocusSearch] = useState(false);

  // After erasing everything, land back on the shelf.
  const [wasOnboarded, setWasOnboarded] = useState(state.onboarded);
  if (wasOnboarded !== state.onboarded) {
    setWasOnboarded(state.onboarded);
    if (!state.onboarded) setTab('shelf');
  }

  const nav: Nav = useMemo(
    () => ({
      tab,
      go: (t: Tab) => {
        setFocusSearch(false);
        setTab(t);
      },
      openBook: setBook,
      addBook: () => {
        setFocusSearch(true);
        setTab('search');
      },
      focusSearch,
      editGoal: () => setGoal(true),
    }),
    [tab, focusSearch]
  );

  const blank = <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (!ready) return blank;
  if (HAS_CLOUD) {
    if (!cloud.checked || guest === null) return blank;
    if (!cloud.session && !guest)
      return (
        <AuthScreen

          onSkip={() => setGuest(true)}
          top={
            <>
              <Logo size={84} />
              <T v="h1" style={{ fontSize: 48, lineHeight: 52 }}>{HEADLINE}</T>
              <T v="label" style={{ fontSize: 16, lineHeight: 22 }}>{SUBHEAD}</T>
            </>
          }
        />
      );
    if (!state.onboarded && cloud.session && !cloud.pulled) return blank;
  }
  if (!state.onboarded) return <Onboarding />;

  const Body = SCREENS[tab];

  return (
    <NavCtx.Provider value={nav}>
      <View style={st.root}>
        <Rise key={tab} fade style={{ flex: 1 }}>
          <Body />
        </Rise>
        <View style={[st.tabbar, { paddingBottom: Math.max(insets.bottom - S(3), S(2)) }]}>
          <TabMark index={TABS.findIndex((x) => x.id === tab)} count={TABS.length} />
          {TABS.map((tb) => {
            const on = tb.id === tab;
            return (
              <Pressable key={tb.id} style={st.tab} onPress={() => nav.go(tb.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <Pop on={on}>
                  <Icon name={on ? tb.on : tb.icon} size={23} color={on ? C.ink : C.faint} />
                </Pop>
                <Text style={[st.tabLabel, on && { color: C.text }]}>{tb.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <BookSheet book={book} onClose={() => setBook(null)} />
        <GoalSheet open={goal} onClose={() => setGoal(false)} />
      </View>
    </NavCtx.Provider>
  );
}

/** A short green line above the active tab that glides between tabs. */
function TabMark({ index, count }: { index: number; count: number }) {
  const [w, setW] = useState(0);
  const x = useSharedValue(index);
  useEffect(() => {
    x.value = withSpring(index, SPRING);
  }, [index, x]);
  const slot = w / count;
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * slot + (slot - 28) / 2 }] }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w ? <Animated.View style={[st.mark, style]} /> : null}
    </View>
  );
}

const st = StyleSheet.create({
  mark: { position: 'absolute', top: -1, left: 0, width: 28, height: 3, borderRadius: 2, backgroundColor: C.volt },
  root: { flex: 1, backgroundColor: C.bg },
  tabbar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg, paddingTop: S(2) },
  tab: { flex: 1, alignItems: 'center', gap: 3, minHeight: 48, justifyContent: 'center' },
  tabLabel: { fontFamily: F.bodyMed, fontSize: 11, color: C.faint },
});
