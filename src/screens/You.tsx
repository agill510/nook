import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { APP_NAME } from '../lib/env';
import { HAS_OL } from '../lib/openlib';
import { pagesLabel } from '../lib/stats';
import { useStore } from '../lib/store';
import { AccountCard } from '../ui/Account';
import { ExportCard } from '../ui/ExportCard';
import { Btn, Card, Confirm, Screen, Stat, T } from '../ui/kit';
import { Logo } from '../ui/Logo';
import { PhotoPicker } from '../ui/PhotoPicker';
import { C, F, R, S } from '../ui/theme';
import { Legal } from '../ui/Legal';

export default function You() {
  const { state, set, reset, cloud } = useStore();
  const [confirm, setConfirm] = useState(false);
  const pages = state.logs.reduce((a, l) => a + (state.books[l.bookId]?.pages ?? 0), 0);
  const books = new Set(state.logs.map((l) => l.bookId)).size;

  return (
    <Screen kicker="Profile" title="You">
      <PhotoPicker photo={state.photo} onChange={(photo) => set((s) => ({ ...s, photo }))} />

      <Card style={{ gap: S(3) }}>
        <T v="label">Your name</T>
        <TextInput value={state.name} onChangeText={(name) => set((s) => ({ ...s, name }))} placeholder="Add your name" placeholderTextColor={C.faint} style={st.input} />
      </Card>

      <Card style={{ flexDirection: 'row', gap: S(3) }}>
        <Stat value={String(books)} label="books read" />
        <Stat value={pagesLabel(pages)} label="pages" />
        <Stat value={String(state.want.length)} label="to read" />
      </Card>

      <Card style={{ gap: S(3) }}>
        <T v="h3">About</T>
        <T v="label">Everything you log is saved to your account, so it’s there on any phone you sign in on.</T>
        <T v="small">{HAS_OL ? 'Book search, details and covers come from Open Library (openlibrary.org), the Internet Archive’s free, open book catalogue.' : 'Running on sample books. Real search and covers come from Open Library in the live app.'}</T>
      </Card>

      <AccountCard cloud={cloud} appName={APP_NAME} />
      <Legal />

      <ExportCard />

      <Btn label="Erase everything" kind="danger" icon="trash-outline" onPress={() => setConfirm(true)} />

      <View style={{ alignItems: 'center', gap: S(2), marginTop: S(6), opacity: 0.6 }}>
        <Logo size={40} bare />
        <T v="small">{APP_NAME} 1.0</T>
        {HAS_OL ? <T v="small" style={{ fontSize: 11, color: C.faint }}>Book data from Open Library</T> : null}
      </View>

      <Confirm open={confirm} title="Erase everything?" body="Your shelf, ratings, goals and want-to-read list will be deleted." yes="Erase" danger onYes={reset} onClose={() => setConfirm(false)} />
    </Screen>
  );
}

const st = StyleSheet.create({
  input: { height: 48, borderRadius: R.sm, backgroundColor: C.surface2, paddingHorizontal: S(3), color: C.text, fontFamily: F.bodyMed, fontSize: 16 },
});
