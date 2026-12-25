import { describe, expect, it } from '@jest/globals';

import { addDays, dayKey, niceDay, roughKey } from '../lib/dates';
import { DEMO_BOOKS, demoSearch, demoState } from '../lib/demo';
import { booksCsv, importCsv } from '../lib/exportCsv';
import { fromDoc, genresOf } from '../lib/openlib';
import { activeYears, goalProgress, paceLabel, pagesLabel, readsByMonth, yearStats } from '../lib/stats';
import type { Book, Log, State } from '../lib/types';

const books: Record<string, Book> = {
  a: { id: 'a', title: 'A', pages: 300, genres: ['Fantasy', 'Romance'], authors: ['X'] },
  b: { id: 'b', title: 'B', pages: 200, genres: ['Fantasy'], authors: ['Y'] },
  c: { id: 'c', title: 'C', pages: 500, genres: ['Horror'], authors: ['X'] },
};
const log = (id: string, bookId: string, date: string | null, at = 0): Log => ({ id, bookId, date, at });
const empty: State = { onboarded: true, name: 'A', books: {}, logs: [], reading: [], want: [], ratings: {}, goals: {} };

describe('year stats', () => {
  const logs = [log('1', 'a', '2026-01-05'), log('2', 'b', '2026-01-20'), log('3', 'a', '2026-03-02'), log('4', 'c', '2025-12-31')];
  const y = yearStats(logs, books, { a: 4, b: 5 }, 2026);
  it('counts reads, distinct books and rereads in that year only', () => {
    expect([y.books, y.unique, y.rereads]).toEqual([3, 2, 1]);
  });
  it('adds pages per read, rereads included, and finds the longest', () => {
    expect(y.pages).toBe(800);
    expect(y.longest?.id).toBe('a');
  });
  it('splits reads by month', () => {
    expect(y.perMonth.slice(0, 3)).toEqual([2, 0, 1]);
  });
  it('counts genres and authors once per book and averages ratings', () => {
    expect(y.topGenres).toEqual([{ name: 'Fantasy', count: 2 }, { name: 'Romance', count: 1 }]);
    expect(y.topAuthors).toEqual([{ name: 'X', count: 1 }, { name: 'Y', count: 1 }]);
    expect(y.avgRating).toBe(4.5);
  });
  it('picks the top-rated book as favourite, none when unrated', () => {
    expect(y.favourite?.id).toBe('b');
    expect(yearStats(logs, books, {}, 2026).favourite).toBeNull();
  });
});

describe('shelf', () => {
  it('groups newest first by month, undated last', () => {
    const g = readsByMonth([log('1', 'a', '2026-01-05', 1), log('2', 'b', '2026-03-01', 2), log('3', 'c', '2026-03-09', 3), log('4', 'a', null, 4)]);
    expect(g.map((x) => x.label)).toEqual(['March 2026', 'January 2026', 'Date unknown']);
    expect(g[0].logs.map((l) => l.id)).toEqual(['3', '2']);
  });
  it('handles month/year-only dates', () => {
    expect([roughKey(2, 2024), roughKey(null, 2024), roughKey(6, null)]).toEqual(['2024-03', '2024', '--07']);
    const logs = [log('1', 'a', '2024-03-09', 1), log('2', 'b', '2024-03', 2), log('3', 'c', '2024', 3)];
    expect(readsByMonth(logs).map((x) => x.label)).toEqual(['March 2024', '2024, month unknown']);
    expect(activeYears(logs, new Date(2026, 0, 1))).toEqual([2026, 2024]);
  });
});

describe('reading goal', () => {
  it('compares progress with an even pace through the year', () => {
    const mid = new Date(2026, 3, 1, 12); // a quarter of the way: 5.9 books expected
    const g = goalProgress(4, 24, 2026, mid);
    expect(g.expected).toBe(5);
    expect(paceLabel(g)).toBe('1 book behind');
    expect(paceLabel(goalProgress(8, 24, 2026, mid))).toBe('3 books ahead');
    expect(paceLabel(goalProgress(24, 24, 2026, mid))).toBe('Goal reached');
    expect(goalProgress(5, 12, 2024, mid)).toMatchObject({ expected: null, left: 7 });
    expect(goalProgress(30, 12, 2026, mid).pct).toBe(1);
  });
});

describe('helpers', () => {
  it('formats pages and days', () => {
    expect([pagesLabel(950), pagesLabel(4200), pagesLabel(12345)]).toEqual(['950', '4,200', '12.3K']);
    const now = new Date(2026, 11, 8);
    expect([niceDay(dayKey(now), now), niceDay(dayKey(addDays(now, -1)), now), niceDay('2025-03-04', now)]).toEqual(['Today', 'Yesterday', 'Mar 4, 2025']);
  });
  it('maps Open Library results and tidies subjects into genres', () => {
    const b = fromDoc({ key: '/works/OL1W', title: 'T', author_name: ['A', 'B'], first_publish_year: 2001, cover_i: 77, number_of_pages_median: 320, subject: ['Fiction, fantasy, epic', 'Dragons', 'nyt:hardcover'] });
    expect(b).toMatchObject({ id: 'OL1W', year: 2001, cover: 77, pages: 320, authors: ['A', 'B'], genres: ['Fantasy'] });
    expect(genresOf(['Fiction, general'])).toEqual(['Fiction']);
    expect(genresOf(['Investing', 'Personal finance'])).toEqual(['Business']);
    expect(genresOf(undefined)).toBeUndefined();
  });
  it('demo data is consistent', () => {
    expect(new Set(DEMO_BOOKS.map((b) => b.id)).size).toBe(DEMO_BOOKS.length);
    const s = demoState();
    for (const l of s.logs!) expect(s.books![l.bookId]).toBeDefined();
    for (const w of [...s.want!, ...s.reading!]) expect(s.books![w.id]).toBeDefined();
    expect(demoSearch('weir').length).toBe(2);
  });
});

it('csv lists reads newest first, then reading and want to read, with quoting', () => {
  const csv = booksCsv({
    ...empty,
    books: { OL1W: { id: 'OL1W', title: 'Dune', year: 1965, authors: ['Frank Herbert'] }, OL2W: { id: 'OL2W', title: 'Say "Hi", Bob' } },
    logs: [log('a', 'OL1W', '2026-05', 1), log('b', 'OL2W', '2026-11-30', 2)],
    reading: [{ id: 'OL1W', at: 3 }],
    want: [{ id: 'OL2W', at: 3 }],
    ratings: { OL1W: 4.5 },
  });
  const rows = csv.trim().split('\r\n');
  expect(rows[1]).toContain('"Say ""Hi"", Bob"');
  expect(rows[1]).toContain('"Nov 30, 2026"');
  expect(rows[2]).toContain('May 2026');
  expect(rows[2]).toContain('4.5');
  expect(rows[2]).toContain('https://openlibrary.org/works/OL1W');
  expect(rows[3].startsWith('Reading')).toBe(true);
  expect(rows[4].startsWith('Want to read')).toBe(true);
});

it('csv import reads the export back', () => {
  const s0: State = { ...empty, books: { OL1W: { id: 'OL1W', title: 'Dune', pages: 412 } }, logs: [log('a', 'OL1W', '2026-09-11', 1)], want: [{ id: 'OL1W', at: 2 }], ratings: { OL1W: 4 } };
  const r = importCsv(empty, booksCsv(s0));
  expect(r.added).toBe(2);
  expect(r.state.logs[0].date).toBe('2026-09-11');
  expect(r.state.books.OL1W.pages).toBe(412);
  expect(r.state.ratings.OL1W).toBe(4);
  expect(r.state.want[0].id).toBe('OL1W');
  expect(importCsv(r.state, booksCsv(s0)).added).toBe(0);
});
