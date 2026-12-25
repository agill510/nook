import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { MON } from '../lib/dates';
import { useNav } from '../lib/nav';
import { activeYears, pagesLabel, yearStats } from '../lib/stats';
import { useStore } from '../lib/store';
import { AuthorPhoto } from '../ui/AuthorPhoto';
import { Cover } from '../ui/Cover';
import { Btn, Card, Chip, Empty, Screen, T } from '../ui/kit';
import { Grow, Rise } from '../ui/motion';
import { Stars } from '../ui/Stars';
import { C, F, R, S } from '../ui/theme';
import { GoalStrip } from './Shelf';
import YearCard from './YearCard';

export default function Stats() {
  const { state } = useStore();
  const nav = useNav();
  const years = useMemo(() => activeYears(state.logs), [state.logs]);
  const [year, setYear] = useState(years[0]);
  const [card, setCard] = useState(false);
  const y = useMemo(() => yearStats(state.logs, state.books, state.ratings, year), [state, year]);
  const maxMonth = Math.max(1, ...y.perMonth);
  const maxGenre = Math.max(1, ...y.topGenres.map((g) => g.count));
  const maxRating = Math.max(1, ...y.ratingCounts);
  const thisYear = year === new Date().getFullYear();
  const goal = state.goals[year];

  return (
    <Screen kicker="Your reading" title="Stats">
      {years.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S(2) }}>
          {years.map((yr) => (
            <Chip key={yr} label={String(yr)} on={yr === year} onPress={() => setYear(yr)} />
          ))}
        </ScrollView>
      ) : null}

      {thisYear || goal ? <GoalStrip goal={goal} done={y.books} year={year} onPress={thisYear ? nav.editGoal : () => {}} /> : null}

      {y.books === 0 ? (
        <Empty icon="stats-chart-outline" title={`No books in ${year} yet`} body="Finish a book and your stats build up here." action="Find a book" onAction={() => nav.go('search')} />
      ) : (
        <>
          <Rise key={year} style={{ gap: S(1) }}>
            <T style={st.hero}>{y.books}</T>
            <T v="label" style={{ fontSize: 16 }}>{y.books === 1 ? 'book' : 'books'} in {year}</T>
          </Rise>

          <View style={st.trio}>
            <Mini value={pagesLabel(y.pages)} label="pages" />
            <Mini value={y.avgRating != null ? `${y.avgRating}★` : '–'} label="avg rating" />
            <Mini value={y.books ? String(Math.round(y.pages / y.books)) : '–'} label="pages per book" />
          </View>

          <Card style={{ gap: S(4) }}>
            <T v="h3">By month</T>
            <View style={st.bars}>
              {y.perMonth.map((n, i) => (
                <View key={i} style={st.barCol}>
                  <T v="small" style={{ fontSize: 10, color: n ? C.muted : 'transparent' }}>{n}</T>
                  <Grow key={`${year}-${i}`} value={Math.max(3, (n / maxMonth) * 96)} delay={i * 30} style={[st.bar, { backgroundColor: n ? C.volt : C.line }]} />
                  <T v="small" style={{ fontSize: 10 }}>{MON[i][0]}</T>
                </View>
              ))}
            </View>
          </Card>

          {y.topGenres.length ? (
            <Card style={{ gap: S(3) }}>
              <T v="h3">Top genres</T>
              {y.topGenres.map((g) => (
                <View key={g.name} style={{ gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <T style={{ fontFamily: F.bodyMed, fontSize: 15 }}>{g.name}</T>
                    <T v="small">{g.count}</T>
                  </View>
                  <View style={st.track}>
                    <Grow axis="width" value={(g.count / maxGenre) * 100} style={st.fill} />
                  </View>
                </View>
              ))}
            </Card>
          ) : null}

          {y.avgRating != null ? (
            <Card style={{ gap: S(4) }}>
              <T v="h3">Your ratings</T>
              <View style={[st.bars, { height: 70 }]}>
                {y.ratingCounts.map((n, i) => (
                  <View key={i} style={[st.barCol, { justifyContent: 'flex-end' }]}>
                    <Grow key={`${year}-r${i}`} value={Math.max(3, (n / maxRating) * 60)} delay={i * 30} style={[st.bar, { backgroundColor: n ? C.volt : C.line }]} />
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Stars value={0.5} size={11} />
                <Stars value={5} size={11} />
              </View>
            </Card>
          ) : null}

          {y.favourite ? (
            <Card onPress={() => y.favourite && nav.openBook(y.favourite)} style={st.fav}>
              <Cover book={y.favourite} width={72} radius={5} />
              <View style={{ flex: 1, gap: 4 }}>
                <T v="small">Your top book of {year}</T>
                <T v="h2" numberOfLines={2}>{y.favourite.title}</T>
                {state.ratings[y.favourite.id] ? <Stars value={state.ratings[y.favourite.id]} size={13} /> : null}
              </View>
            </Card>
          ) : null}

          {y.topAuthors.length ? (
            <Card style={{ gap: S(2) }}>
              <T v="h3">Most-read authors</T>
              {y.topAuthors.map((d, i) => (
                <View key={d.name} style={st.dirRow}>
                  <T style={{ fontFamily: F.display, fontSize: 22, color: C.faint, width: 22 }}>{i + 1}</T>
                  <AuthorPhoto id={d.id} name={d.name} size={40} />
                  <T style={{ flex: 1, fontFamily: F.bodyMed }}>{d.name}</T>
                  <T v="small">{d.count} {d.count === 1 ? 'book' : 'books'}</T>
                </View>
              ))}
            </Card>
          ) : null}

          {y.longest ? (
            <Card onPress={() => y.longest && nav.openBook(y.longest)} style={st.fav}>
              <Cover book={y.longest} width={48} radius={4} />
              <View style={{ flex: 1, gap: 2 }}>
                <T v="small">Longest read</T>
                <T style={{ fontFamily: F.bodyBold, fontSize: 16 }} numberOfLines={1}>{y.longest.title}</T>
                <T v="small">{y.longest.pages} pages</T>
              </View>
            </Card>
          ) : null}

          <Btn label={`Your ${year} in books`} icon="sparkles-outline" onPress={() => setCard(true)} />
        </>
      )}
      <YearCard open={card} onClose={() => setCard(false)} stats={y} goal={goal} />
    </Screen>
  );
}

function Mini({ value, label }: { value: string; label: string }) {
  return (
    <View style={st.mini}>
      <T style={{ fontFamily: F.display, fontSize: 28, lineHeight: 34, color: C.text }}>{value}</T>
      <T v="small">{label}</T>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { fontFamily: F.display, fontSize: 112, lineHeight: 116, color: C.volt, letterSpacing: -2 },
  trio: { flexDirection: 'row', gap: S(2) },
  mini: { flex: 1, backgroundColor: C.surface, borderRadius: R.md, borderWidth: 1, borderColor: C.line, padding: S(3) },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 130 },
  barCol: { flex: 1, alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 4 },
  track: { height: 8, borderRadius: 4, backgroundColor: C.surface2, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: C.volt },
  fav: { flexDirection: 'row', alignItems: 'center', gap: S(4) },
  dirRow: { flexDirection: 'row', alignItems: 'center', gap: S(3), paddingVertical: S(1) },
});
