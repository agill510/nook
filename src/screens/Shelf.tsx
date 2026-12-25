import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useNav } from '../lib/nav';
import { byLine, goalProgress, inYearKey, paceLabel, readsByMonth } from '../lib/stats';
import { useStore } from '../lib/store';
import { Cover } from '../ui/Cover';
import { Card, Empty, Icon, Screen, Segment, T } from '../ui/kit';
import { ShelfRows } from '../ui/ShelfRows';
import { Stars } from '../ui/Stars';
import { C, F, R, S } from '../ui/theme';
import { Grow, Press as Pressable, Rise } from '../ui/motion';

type View_ = 'read' | 'reading' | 'want';

export default function Shelf() {
  const { state } = useStore();
  const nav = useNav();
  const [view, setView] = useState<View_>('read');
  const months = useMemo(() => readsByMonth(state.logs), [state.logs]);
  const year = new Date().getFullYear();
  const goal = state.goals[year];
  const doneThisYear = state.logs.filter((l) => inYearKey(l.date, year)).length;
  const first = state.name.trim().split(/\s+/)[0];

  return (
    <Screen
      kicker={first ? `${first}’s` : 'My'}
      title="Bookshelf"
      footer={
        <Pressable onPress={nav.addBook} style={({ pressed }) => [st.add, pressed && { opacity: 0.85 }]} accessibilityRole="button" accessibilityLabel="Add books">
          <Icon name="add" size={20} color={C.onInk} />
          <T style={st.addText}>Add books</T>
        </Pressable>
      }>
      <GoalStrip goal={goal} done={doneThisYear} year={year} onPress={nav.editGoal} />

      <Segment
        value={view}
        onChange={setView}
        options={[
          { id: 'read', label: `Read  ${state.logs.length}` },
          { id: 'reading', label: `Reading  ${state.reading.length}` },
          { id: 'want', label: `Want  ${state.want.length}` },
        ]}
      />

      {view === 'read' ? (
        months.length === 0 ? (
          <Empty icon="book-outline" title="Nothing finished yet" body="Search for a book you’ve read and tap Finished it." action="Find a book" onAction={() => nav.go('search')} />
        ) : (
          months.map((g, gi) => (
            <View key={g.key} style={{ gap: S(4), marginTop: S(2) }}>
              <View style={st.monthHead}>
                <T style={st.section}>{g.label}</T>
                <T v="small">{g.logs.length} {g.logs.length === 1 ? 'book' : 'books'}</T>
              </View>
              <ShelfRows
                start={gi * 2}
                onOpen={nav.openBook}
                items={g.logs
                  .filter((l) => state.books[l.bookId])
                  .map((l) => ({
                    key: l.id,
                    book: state.books[l.bookId],
                    label: `${state.books[l.bookId].title}, finished ${l.date ?? 'date unknown'}`,
                    below: <Stars value={state.ratings[l.bookId] ?? 0} size={12} empty={C.faint} />,
                  }))}
              />
            </View>
          ))
        )
      ) : view === 'reading' ? (
        state.reading.length === 0 ? (
          <Empty icon="book-outline" title="Not reading anything" body="Open a book and tap Start reading. It sits here until you finish it." action="Find a book" onAction={() => nav.go('search')} />
        ) : (
          <View style={{ gap: S(3) }}>
            {state.reading.map((w, i) => {
              const b = state.books[w.id];
              if (!b) return null;
              return (
                <Rise key={w.id} i={i}>
                <Card onPress={() => nav.openBook(b)} style={st.readingRow}>
                  <Cover book={b} width={64} radius={3} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <T style={st.title} numberOfLines={2}>{b.title}</T>
                    <T v="small" numberOfLines={1}>{byLine(b)}</T>
                    <T v="small" color={C.volt}>{b.pages ? `${b.pages} pages · ` : ''}Tap when you finish</T>
                  </View>
                  <Icon name="chevron-forward" size={18} color={C.faint} />
                </Card>
                </Rise>
              );
            })}
          </View>
        )
      ) : state.want.length === 0 ? (
        <Empty icon="bookmark-outline" title="Nothing on the pile" body="Save books you want to read. They move off here once you start them." action="Find a book" onAction={() => nav.go('search')} />
      ) : (
        <ShelfRows onOpen={nav.openBook} items={state.want.filter((w) => state.books[w.id]).map((w) => ({ key: w.id, book: state.books[w.id] }))} />
      )}
    </Screen>
  );
}

/** This year's goal at a glance, or an invitation to set one. */
export function GoalStrip({ goal, done, year, onPress }: { goal?: number; done: number; year: number; onPress: () => void }) {
  if (!goal)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [st.setGoal, pressed && { opacity: 0.8 }]} accessibilityRole="button">
        <Icon name="flag-outline" size={18} color={C.volt} />
        <T style={{ flex: 1, fontFamily: F.bodyMed }}>Set a {year} reading goal</T>
        <Icon name="chevron-forward" size={18} color={C.faint} />
      </Pressable>
    );
  const g = goalProgress(done, goal, year);
  return (
    <Card onPress={onPress} style={{ gap: S(3) }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <T style={{ fontFamily: F.display, fontSize: 26, lineHeight: 30 }}>
          {done} <T v="label">of {goal} in {year}</T>
        </T>
        <T v="small" color={g.done >= g.goal || (g.diff ?? 0) >= 0 ? C.volt : C.muted}>{paceLabel(g)}</T>
      </View>
      <View style={st.track}>
        <Grow axis="width" value={Math.max(2, g.pct * 100)} style={st.fill} delay={150} />
      </View>
    </Card>
  );
}

const st = StyleSheet.create({
  monthHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: S(2) },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: S(2.5) },
  add: { position: 'absolute', bottom: S(4), alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: S(2), height: 52, paddingLeft: S(5), paddingRight: S(6), borderRadius: R.pill, backgroundColor: C.ink, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  addText: { fontFamily: F.bodyBold, fontSize: 15, color: C.onInk },
  section: { fontFamily: F.bodyBold, fontSize: 16, color: C.text },
  readingRow: { flexDirection: 'row', alignItems: 'center', gap: S(4), padding: S(3) },
  title: { fontFamily: F.bodyBold, fontSize: 16 },
  setGoal: { flexDirection: 'row', alignItems: 'center', gap: S(3), height: 52, borderRadius: R.md, paddingHorizontal: S(4), borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line },
  track: { height: 8, borderRadius: 4, backgroundColor: C.surface2, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: C.volt },
});
