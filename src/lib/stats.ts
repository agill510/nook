import { MONTHS, sortKey } from './dates';
import type { Book, Log } from './types';

/**
 * Finished reads newest first, grouped by month ("December 2026"). Reads with only a year go after that year's months
 * ("2024, month unknown"); month-only and undated reads go last under "Date unknown".
 */
export function readsByMonth(logs: Log[]) {
  const dated = logs.filter((l): l is Log & { date: string } => !!l.date && !l.date.startsWith('--'));
  const sorted = [...dated].sort((a, b) => {
    const ka = sortKey(a.date);
    const kb = sortKey(b.date);
    return ka === kb ? b.at - a.at : ka < kb ? 1 : -1;
  });
  const groups: { key: string; label: string; logs: Log[] }[] = [];
  for (const l of sorted) {
    const key = l.date.slice(0, 7);
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) {
      const label = key.length === 4 ? `${key}, month unknown` : `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
      g = { key, label, logs: [] };
      groups.push(g);
    }
    g.logs.push(l);
  }
  const unknown = logs.filter((l) => !l.date || l.date.startsWith('--')).sort((a, b) => b.at - a.at);
  if (unknown.length) groups.push({ key: 'unknown', label: 'Date unknown', logs: unknown });
  return groups;
}

/** True for any date in that year, including year-only and month-and-year dates. */
export const inYearKey = (k: string | null, year: number) => !!k && (k === String(year) || k.startsWith(`${year}-`));

export type YearStats = {
  year: number;
  /** Finished reads (a reread counts again). */
  books: number;
  unique: number;
  pages: number;
  avgRating: number | null;
  perMonth: number[];
  topGenres: { name: string; count: number }[];
  topAuthors: { name: string; count: number; id?: string }[];
  ratingCounts: number[]; // index 0 = 0.5 stars ... 9 = 5 stars
  favourite: Book | null;
  rereads: number;
  /** Longest book finished that year. */
  longest: Book | null;
};

const top = (m: Map<string, number>, n: number) =>
  [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([name, count]) => ({ name, count }));

export function yearStats(logs: Log[], books: Record<string, Book>, ratings: Record<string, number>, year: number): YearStats {
  const inYear = logs.filter((l): l is Log & { date: string } => inYearKey(l.date, year));
  const perMonth = Array(12).fill(0);
  const genres = new Map<string, number>();
  const authors = new Map<string, number>();
  const authorIds = new Map<string, string>();
  const seen = new Set<string>();
  let pages = 0;
  let rereads = 0;
  let longest: Book | null = null;
  for (const l of inYear) {
    if (l.date.length >= 7) perMonth[Number(l.date.slice(5, 7)) - 1]++;
    const b = books[l.bookId];
    pages += b?.pages ?? 0;
    if (b?.pages && (!longest || b.pages > (longest.pages ?? 0))) longest = b;
    if (seen.has(l.bookId)) rereads++;
    else {
      seen.add(l.bookId);
      for (const g of b?.genres ?? []) genres.set(g, (genres.get(g) ?? 0) + 1);
      const a = b?.authors?.[0];
      if (a) authors.set(a, (authors.get(a) ?? 0) + 1);
      if (a && b?.authorIds?.[0]) authorIds.set(a, b.authorIds[0]);
    }
  }
  const ratingCounts = Array(10).fill(0);
  const rated = [...seen].map((id) => ratings[id]).filter((r): r is number => r != null);
  for (const r of rated) ratingCounts[Math.round(r * 2) - 1]++;
  const avgRating = rated.length ? Math.round((rated.reduce((a, b) => a + b, 0) / rated.length) * 10) / 10 : null;
  // Favourite: highest rated this year; ties go to the most recent read.
  let favourite: Book | null = null;
  let best = -1;
  for (const l of [...inYear].sort((a, b) => b.at - a.at)) {
    const r = ratings[l.bookId] ?? -1;
    if (r > best && books[l.bookId]) {
      best = r;
      favourite = books[l.bookId];
    }
  }
  return {
    year,
    books: inYear.length,
    unique: seen.size,
    pages,
    avgRating,
    perMonth,
    topGenres: top(genres, 5),
    topAuthors: top(authors, 3).map((x) => ({ ...x, id: authorIds.get(x.name) })),
    ratingCounts,
    favourite: best >= 0 ? favourite : null,
    rereads,
    longest,
  };
}

/** Years that have at least one read, newest first, always including the current year. */
export function activeYears(logs: Log[], now = new Date()) {
  const ys = new Set(logs.filter((l) => l.date && !l.date.startsWith('--')).map((l) => Number(l.date!.slice(0, 4))));
  ys.add(now.getFullYear());
  return [...ys].sort((a, b) => b - a);
}

export type GoalProgress = { done: number; goal: number; pct: number; left: number; /** Books you'd have read by today at an even pace (current year only). */ expected: number | null; /** Positive = ahead of pace, negative = behind. */ diff: number | null };

export function goalProgress(done: number, goal: number, year: number, now = new Date()): GoalProgress {
  const pct = goal > 0 ? Math.min(1, done / goal) : 0;
  let expected: number | null = null;
  if (year === now.getFullYear()) {
    const start = new Date(year, 0, 1).getTime();
    const end = new Date(year + 1, 0, 1).getTime();
    expected = Math.floor((goal * (now.getTime() - start)) / (end - start));
  }
  return { done, goal, pct, left: Math.max(0, goal - done), expected, diff: expected == null ? null : done - expected };
}

/** "On track", "2 books ahead", "3 books behind", "Goal reached". */
export function paceLabel(g: GoalProgress) {
  if (g.done >= g.goal) return 'Goal reached';
  if (g.diff == null) return `${g.left} short`;
  if (g.diff === 0) return 'On track';
  const n = Math.abs(g.diff);
  return `${n} ${n === 1 ? 'book' : 'books'} ${g.diff > 0 ? 'ahead' : 'behind'}`;
}

export const pagesLabel = (n: number) => (n >= 10000 ? `${Math.round(n / 100) / 10}K` : n.toLocaleString('en-US'));
export const byLine = (b: Book) => b.authors?.slice(0, 2).join(', ') ?? '';
