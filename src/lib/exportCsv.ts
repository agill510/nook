import { MON, MONTHS, niceDay, sortKey, uid } from './dates';
import { bookLink } from './openlib';
import type { State } from './types';

const cell = (v: string | number | undefined | null) => {
  const t = v == null ? '' : String(v);
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

/** "Nov 30, 2026" for exact days; otherwise the app's own wording ("May 2026", "Date unknown"). */
const when = (k: string | null) => (k && k.length === 10 ? `${MON[Number(k.slice(5, 7)) - 1]} ${Number(k.slice(8))}, ${k.slice(0, 4)}` : niceDay(k));

/** Finished books (one row per read, newest first), then Reading and Want to read, as a spreadsheet-friendly CSV. */
export function booksCsv(s: State): string {
  const head = ['Shelf', 'Title', 'Author', 'Year', 'Date finished', 'Your rating', 'Pages', 'Genres', 'Open Library link'];
  const row = (shelf: string, id: string, date: string) => {
    const b = s.books[id];
    return [shelf, b?.title ?? id, b?.authors?.join(' / '), b?.year, date, s.ratings[id], b?.pages, b?.genres?.join(' / '), id.startsWith('demo-') ? '' : bookLink(id)];
  };
  const read = [...s.logs]
    .sort((a, b) => sortKey(b.date).localeCompare(sortKey(a.date)) || b.at - a.at)
    .map((l) => row('Read', l.bookId, when(l.date)));
  const reading = s.reading.map((w) => row('Reading', w.id, ''));
  const want = s.want.map((w) => row('Want to read', w.id, ''));
  return '\ufeff' + [head, ...read, ...reading, ...want].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

/** Split CSV text into rows of cells (handles quotes, doubled quotes, CRLF and a BOM). */
function parseRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let q = false;
  const t = text.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"' && t[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
    } else cur += c;
  }
  row.push(cur);
  if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

const monthIdx = (name: string) => MONTHS.findIndex((m) => m.toLowerCase().startsWith(name.slice(0, 3).toLowerCase()));
const p2 = (n: number) => String(n).padStart(2, '0');

/** Turn the export's wording back into the app's date keys. Also takes YYYY-MM-DD as typed. */
export function parseWhen(raw: string): string | null {
  const s = raw.trim();
  if (!s || (/unknown$/i.test(s) && !/,\s*year unknown/i.test(s))) return null;
  if (/^\d{4}-\d{2}(-\d{2})?$/.test(s) || /^\d{4}$/.test(s)) return s;
  let m = s.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
  if (m && monthIdx(m[1]) >= 0) return `${m[3]}-${p2(monthIdx(m[1]) + 1)}-${p2(Number(m[2]))}`;
  m = s.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (m && monthIdx(m[1]) >= 0) return `${m[2]}-${p2(monthIdx(m[1]) + 1)}`;
  m = s.match(/^Sometime in (\d{4})$/i);
  if (m) return m[1];
  m = s.match(/^([A-Za-z]+),\s*year unknown$/i);
  if (m && monthIdx(m[1]) >= 0) return `--${p2(monthIdx(m[1]) + 1)}`;
  return null;
}

/** Add the books in an exported CSV to the current state (nothing is removed). Rows without an Open Library link are skipped. */
export function importCsv(s: State, text: string): { state: State; added: number; skipped: number } {
  const rows = parseRows(text);
  const head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase());
  const col = (name: string) => head.indexOf(name);
  const [cShelf, cTitle, cAuthor, cYear, cDate, cRate, cPages, cGen, cLink] = ['shelf', 'title', 'author', 'year', 'date finished', 'your rating', 'pages', 'genres', 'open library link'].map(col);
  const next: State = { ...s, books: { ...s.books }, logs: [...s.logs], reading: [...s.reading], want: [...s.want], ratings: { ...s.ratings } };
  let added = 0;
  let skipped = 0;
  let at = Date.now();
  for (const r of rows) {
    const id = (r[cLink] ?? '').match(/works\/(OL\d+W)/)?.[1];
    if (!id) { skipped++; continue; }
    const old = next.books[id];
    next.books[id] = {
      ...old,
      id,
      title: old?.title ?? r[cTitle] ?? id,
      authors: old?.authors ?? (r[cAuthor] ? r[cAuthor].split(' / ') : undefined),
      year: old?.year ?? (Number(r[cYear]) || undefined),
      pages: old?.pages ?? (Number(r[cPages]) || undefined),
      genres: old?.genres ?? (r[cGen] ? r[cGen].split(' / ') : undefined),
    };
    const rating = Number(r[cRate]);
    if (rating >= 0.5 && rating <= 5) next.ratings[id] = Math.round(rating * 2) / 2;
    const shelf = (r[cShelf] ?? '').trim().toLowerCase();
    if (shelf === 'want to read' || shelf === 'reading') {
      const list = shelf === 'reading' ? next.reading : next.want;
      if (!list.some((w) => w.id === id)) { list.push({ id, at: at-- }); added++; }
    } else {
      const date = parseWhen(r[cDate] ?? '');
      if (!next.logs.some((l) => l.bookId === id && l.date === date)) { next.logs.push({ id: uid(), bookId: id, date, at: at-- }); added++; }
    }
  }
  return { state: next, added, skipped };
}
