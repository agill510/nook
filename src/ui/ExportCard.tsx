import { useState } from 'react';
import { View } from 'react-native';

import { pickTextFile, saveFile, stamp } from '../lib/backup';
import { booksCsv, importCsv } from '../lib/exportCsv';
import { bookDetails, HAS_OL } from '../lib/openlib';
import { useStore } from '../lib/store';
import { Btn, Card, T } from './kit';
import { C, S } from './theme';

/** Export every book as a CSV (Numbers, Excel, Google Sheets), or add books from one. */
export function ExportCard() {
  const { state, set, remember } = useStore();
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const count = state.logs.length + state.reading.length + state.want.length;

  const exp = async () => {
    setMsg(null);
    try {
      if (await saveFile(`nook-books-${stamp()}.csv`, booksCsv(state), 'text/csv', 'public.comma-separated-values-text', 'Your Nook books')) {
        setMsg({ text: 'Exported. It opens in Numbers, Excel or Google Sheets.' });
      }
    } catch {
      setMsg({ text: 'Couldn’t export. Try again.', bad: true });
    }
  };

  const imp = async () => {
    setMsg(null);
    try {
      const text = await pickTextFile(['text/csv', 'text/comma-separated-values', 'public.comma-separated-values-text']);
      if (text == null) return;
      const r = importCsv(state, text);
      if (!r.added) {
        setMsg({ text: r.skipped ? 'No books found. Use a CSV exported from Nook.' : 'Those books are already here.', bad: !!r.skipped });
        return;
      }
      set((cur) => importCsv(cur, text).state);
      setMsg({ text: `Added ${r.added} ${r.added === 1 ? 'entry' : 'entries'}.` });
      // Fill in covers and details the CSV couldn't carry.
      if (HAS_OL) {
        const missing = Object.values(r.state.books).filter((b) => !b.full);
        for (const b of missing) {
          const d = await bookDetails(b.id).catch(() => null);
          if (d) remember(d);
        }
      }
    } catch {
      setMsg({ text: 'Couldn’t read that file.', bad: true });
    }
  };

  return (
    <Card style={{ gap: S(3) }}>
      <T v="h3">Spreadsheet</T>
      <T v="label">Export a .csv of every book you’ve read (dates, ratings), what you’re reading and what you want to read, or import one to add books.</T>
      <View style={{ flexDirection: 'row', gap: S(2) }}>
        <Btn label="Export .csv" icon="download-outline" small onPress={exp} disabled={count === 0} style={{ flex: 1 }} />
        <Btn label="Import .csv" icon="push-outline" kind="ghost" small onPress={imp} style={{ flex: 1 }} />
      </View>
      {msg ? <T v="small" color={msg.bad ? C.danger : C.volt}>{msg.text}</T> : null}
    </Card>
  );
}
