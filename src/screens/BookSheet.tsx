import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { dayKey, MON, niceDay, roughKey, sortKey } from '../lib/dates';
import { bookDetails } from '../lib/openlib';
import { useStore } from '../lib/store';
import type { Book } from '../lib/types';
import { AuthorPhoto } from '../ui/AuthorPhoto';
import { Cover } from '../ui/Cover';
import { Btn, Icon, Segment, Sheet, T } from '../ui/kit';
import { MonthCalendar } from '../ui/MonthCalendar';
import { MonthYearPicker } from '../ui/MonthYearPicker';
import { StarInput } from '../ui/Stars';
import { C, F, R, S } from '../ui/theme';
import { Pop, Press as Pressable, Rise } from '../ui/motion';

/** Short form for the Save button: "Today", "Mar 4", "Mar 2024", "2024", "Mar". */
const shortWhen = (k: string) => (k.length === 10 ? niceDay(k) : k.startsWith('--') ? MON[Number(k.slice(2)) - 1] : k.length === 4 ? k : `${MON[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`);

/** Everything about one book: details, your rating, finished it, reading / want to read, and your past reads. */
export default function BookSheet({ book: opened, onClose }: { book: Book | null; onClose: () => void }) {
  // Keep showing the last book while the sheet slides away.
  const [last, setLast] = useState<Book | null>(opened);
  if (opened && opened !== last) setLast(opened);
  const book = opened ?? last;
  const { state, remember, finish, removeLog, toggleReading, toggleWant, rate } = useStore();
  const [picking, setPicking] = useState(false);
  const [date, setDate] = useState(() => dayKey(new Date()));
  const [unknown, setUnknown] = useState(false);
  const [mode, setMode] = useState<'day' | 'rough'>('day');
  const [rough, setRough] = useState<{ m: number | null; y: number | null }>(() => ({ m: new Date().getMonth(), y: new Date().getFullYear() }));
  const [justLogged, setJustLogged] = useState(false);
  const [more, setMore] = useState(false);

  const id = book?.id;
  const b: Book | null = book ? { ...book, ...state.books[book.id] } : null;
  const needsDetails = !!b && !b.full;

  function resetWhen() {
    setDate(dayKey(new Date()));
    setUnknown(false);
    setMode('day');
    setRough({ m: new Date().getMonth(), y: new Date().getFullYear() });
  }

  // A different book resets the controls (adjusted during render, not in an effect).
  const [shownId, setShownId] = useState(id);
  if (shownId !== id) {
    setShownId(id);
    setPicking(false);
    resetWhen();
    setJustLogged(false);
    setMore(false);
  }

  // Search results don't carry the description (and trending ones lack pages), so fetch details once and keep them.
  useEffect(() => {
    if (!book || !needsDetails) return;
    let live = true;
    bookDetails(book.id)
      .then((d) => {
        if (live && d) remember(d);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [book, needsDetails, remember]);

  if (!b) return <Sheet open={false} onClose={onClose}>{null}</Sheet>;

  const logs = state.logs.filter((l) => l.bookId === b.id).sort((x, y) => (sortKey(x.date) < sortKey(y.date) ? 1 : sortKey(x.date) > sortKey(y.date) ? -1 : y.at - x.at));
  const reading = state.reading.some((w) => w.id === b.id);
  const wanted = state.want.some((w) => w.id === b.id);
  const rating = state.ratings[b.id] ?? null;
  const meta = [b.year, b.pages ? `${b.pages} pages` : null].filter(Boolean).join(' · ');

  const chosen = unknown ? null : mode === 'day' ? date : roughKey(rough.m, rough.y);
  const save = () => {
    finish(b, chosen);
    setPicking(false);
    resetWhen();
    setJustLogged(true);
  };

  return (
    <Sheet open={!!opened} onClose={onClose} full>
      <ScrollView contentContainerStyle={{ gap: S(5), paddingBottom: S(6) }} showsVerticalScrollIndicator={false}>
        <View style={st.top}>
          <Cover book={b} width={124} radius={4} />
          <View style={{ flex: 1, gap: S(2), paddingTop: S(1) }}>
            <T v="h2">{b.title}</T>
            {meta ? <T v="label">{meta}</T> : null}
          </View>
        </View>

        {b.authors?.length ? (
          <View style={{ gap: S(2) }}>
            {b.authors.slice(0, 2).map((a, i) => (
              <View key={a} style={st.author}>
                <AuthorPhoto id={b.authorIds?.[i]} name={a} size={44} />
                <View style={{ flex: 1 }}>
                  <T v="small">{i === 0 ? 'Written by' : 'With'}</T>
                  <T style={{ fontFamily: F.bodyBold, fontSize: 15 }}>{a}</T>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {b.genres?.length ? (
          <View style={st.tags}>
            {b.genres.map((g) => (
              <View key={g} style={st.tag}>
                <T v="small" color={C.text}>{g}</T>
              </View>
            ))}
          </View>
        ) : null}

        {b.description ? (
          <Pressable onPress={() => setMore((x) => !x)} scale={1} accessibilityRole="button" accessibilityHint={more ? 'Show less' : 'Show the whole description'}>
            <Rise key={more ? 'all' : 'short'} fade>
              <T v="label" style={{ lineHeight: 21 }} numberOfLines={more ? undefined : 5}>{b.description}</T>
            </Rise>
            {b.description.length > 260 ? <T v="small" color={C.volt} style={{ marginTop: S(1) }}>{more ? 'Less' : 'More'}</T> : null}
          </Pressable>
        ) : null}

        <View style={st.box}>
          <T v="label">{rating ? 'Your rating' : 'Rate it'}</T>
          <StarInput value={rating} onChange={(r) => rate(b, r)} />
        </View>

        {picking ? (
          <Rise style={[st.box, { gap: S(4) }]}>
            <T v="label">When did you finish it?</T>
            {!unknown ? (
              <Segment
                value={mode}
                onChange={setMode}
                options={[
                  { id: 'day', label: 'Exact day' },
                  { id: 'rough', label: 'Month / year' },
                ]}
              />
            ) : null}
            {unknown ? null : mode === 'day' ? (
              <MonthCalendar value={date} onChange={setDate} />
            ) : (
              <MonthYearPicker month={rough.m} year={rough.y} onChange={(mm, yy) => setRough({ m: mm, y: yy })} />
            )}
            <Pressable onPress={() => setUnknown((u) => !u)} style={[st.idk, unknown && st.idkOn]} accessibilityRole="checkbox" accessibilityState={{ checked: unknown }}>
              <Icon name={unknown ? 'checkmark-circle' : 'help-circle-outline'} size={20} color={unknown ? C.onInk : C.muted} />
              <T style={{ fontFamily: F.bodyMed, color: unknown ? C.onInk : C.text }}>I don’t know the date</T>
            </Pressable>
            <View style={{ flexDirection: 'row', gap: S(2), alignSelf: 'stretch' }}>
              <Btn label="Cancel" kind="ghost" onPress={() => setPicking(false)} style={{ flex: 1 }} />
              <Btn label={chosen ? `Save · ${shortWhen(chosen)}` : 'Save'} icon="checkmark" onPress={save} style={{ flex: 2.2 }} disabled={!unknown && !chosen} />
            </View>
          </Rise>
        ) : (
          <View style={{ gap: S(2) }}>
            <Btn label={logs.length ? 'Finished it again' : 'Finished it'} icon="checkmark-done" onPress={() => { resetWhen(); setPicking(true); }} />
            {justLogged ? (
              <Pop on={justLogged} style={{ alignItems: 'center' }}>
                <T v="small" color={C.volt} style={{ textAlign: 'center' }}>Logged. It’s on your shelf.</T>
              </Pop>
            ) : null}
            <View style={{ flexDirection: 'row', gap: S(2) }}>
              <Btn label={reading ? 'Reading now' : 'Start reading'} kind="ghost" icon={reading ? 'book' : 'book-outline'} onPress={() => toggleReading(b)} style={{ flex: 1 }} small />
              <Btn label={wanted ? 'On your list' : 'Want to read'} kind="ghost" icon={wanted ? 'bookmark' : 'bookmark-outline'} onPress={() => toggleWant(b)} style={{ flex: 1 }} small />
            </View>
          </View>
        )}

        {logs.length ? (
          <View style={{ gap: S(1) }}>
            <T v="label" style={{ marginBottom: S(1) }}>Your reads</T>
            {logs.map((l) => (
              <View key={l.id} style={st.logRow}>
                <Icon name="checkmark-done" size={16} color={C.volt} />
                <T style={{ flex: 1, fontFamily: F.bodyMed }}>{niceDay(l.date)}</T>
                <Pressable onPress={() => removeLog(l.id)} hitSlop={10} accessibilityLabel={`Remove read on ${niceDay(l.date)}`}>
                  <Icon name="trash-outline" size={18} color={C.faint} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </Sheet>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', gap: S(4) },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: S(2) },
  tag: { paddingHorizontal: S(3), height: 28, borderRadius: R.pill, backgroundColor: C.surface2, justifyContent: 'center' },
  box: { backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: S(4), gap: S(3), alignItems: 'flex-start' },
  idk: { flexDirection: 'row', alignItems: 'center', gap: S(2), alignSelf: 'stretch', height: 46, borderRadius: R.md, paddingHorizontal: S(3), backgroundColor: C.surface2 },
  idkOn: { backgroundColor: C.ink },
  author: { flexDirection: 'row', alignItems: 'center', gap: S(3) },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: S(3), paddingVertical: S(3), borderBottomWidth: 1, borderBottomColor: C.line },
});
