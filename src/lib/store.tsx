import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { uid } from './dates';
import { demoState } from './demo';
import { DEMO } from './env';
import { useCloudSync, type Cloud } from './sync';
import type { Book, State } from './types';

const KEY = 'nook:v1';

const initial: State = { onboarded: false, name: '', books: {}, logs: [], reading: [], want: [], ratings: {}, goals: {} };

type Ctx = {
  state: State;
  ready: boolean;
  set: (fn: (s: State) => State) => void;
  /** Remember a book (merging in any new details, like pages from a detail fetch). */
  remember: (b: Book) => void;
  /** Log a finished read. Takes the book off Reading and Want to read. */
  finish: (b: Book, date: string | null) => void;
  removeLog: (logId: string) => void;
  toggleReading: (b: Book) => void;
  toggleWant: (b: Book) => void;
  rate: (b: Book, r: number | null) => void;
  setGoal: (year: number, n: number | null) => void;
  reset: () => void;
  /** Account and cloud sync (Supabase). */
  cloud: Cloud<State>;
};

const StoreCtx = createContext<Ctx | null>(null);

/** Nothing worth keeping yet (fresh install or just past signup): an account's data can replace it without asking. */
const isEmpty = (s: State) => s.logs.length === 0 && s.want.length === 0 && s.reading.length === 0 && Object.keys(s.ratings).length === 0;

const merge = (s: State, b: Book): State => {
  const old = s.books[b.id];
  const next: Book = { ...old, ...b };
  // A thin search result must not wipe details already fetched.
  for (const k of ['pages', 'genres', 'description', 'authors', 'authorIds', 'coverSrc', 'year', 'tint', 'full'] as const) if (next[k] == null && old?.[k] != null) (next as Record<string, unknown>)[k] = old[k];
  if (next.cover == null && old?.cover) next.cover = old.cover;
  return { ...s, books: { ...s.books, [b.id]: next } };
};

const without = (list: State['want'], id: string) => list.filter((x) => x.id !== id);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      let loaded: State | null = null;
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) loaded = { ...initial, ...JSON.parse(raw) };
      } catch {}
      if (!loaded && DEMO) loaded = { ...initial, ...demoState() };
      if (loaded) setState(loaded);
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
    }, 300);
  }, [state, ready]);

  const set = useCallback((fn: (s: State) => State) => setState(fn), []);
  const remember = useCallback((b: Book) => setState((s) => merge(s, b)), []);

  const finish = useCallback((b: Book, date: string | null) => {
    setState((s) => {
      const s2 = merge(s, b);
      return { ...s2, logs: [...s2.logs, { id: uid(), bookId: b.id, date, at: Date.now() }], reading: without(s2.reading, b.id), want: without(s2.want, b.id) };
    });
  }, []);

  const removeLog = useCallback((logId: string) => setState((s) => ({ ...s, logs: s.logs.filter((l) => l.id !== logId) })), []);

  const toggleReading = useCallback((b: Book) => {
    setState((s) => {
      const on = s.reading.some((w) => w.id === b.id);
      const s2 = merge(s, b);
      // Starting a book takes it off Want to read.
      return on ? { ...s2, reading: without(s2.reading, b.id) } : { ...s2, reading: [{ id: b.id, at: Date.now() }, ...s2.reading], want: without(s2.want, b.id) };
    });
  }, []);

  const toggleWant = useCallback((b: Book) => {
    setState((s) => {
      const on = s.want.some((w) => w.id === b.id);
      const s2 = merge(s, b);
      return { ...s2, want: on ? without(s2.want, b.id) : [{ id: b.id, at: Date.now() }, ...s2.want] };
    });
  }, []);

  const rate = useCallback((b: Book, r: number | null) => {
    setState((s) => {
      const s2 = merge(s, b);
      const ratings = { ...s2.ratings };
      if (r == null) delete ratings[b.id];
      else ratings[b.id] = r;
      return { ...s2, ratings };
    });
  }, []);

  const setGoal = useCallback((year: number, n: number | null) => {
    setState((s) => {
      const goals = { ...s.goals };
      if (!n) delete goals[year];
      else goals[year] = n;
      return { ...s, goals };
    });
  }, []);

  const reset = useCallback(() => setState(DEMO ? { ...initial, ...demoState() } : initial), []);

  useEffect(() => {
    // Web preview: the page around the phone can ask the app to start over.
    if (!DEMO || typeof window === 'undefined') return;
    const onMsg = (e: MessageEvent) => {
      if (e.data === 'nook:reset') reset();
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [reset]);

  const replace = useCallback((s: State) => setState({ ...initial, ...s }), []);
  const cloud = useCloudSync({ app: 'nook', state, ready, replace, isEmpty, onSignOut: reset });

  return <StoreCtx.Provider value={{ state, ready, set, remember, finish, removeLog, toggleReading, toggleWant, rate, setGoal, reset, cloud }}>{children}</StoreCtx.Provider>;
}

export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
};
