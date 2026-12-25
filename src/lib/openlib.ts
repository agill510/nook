import { DEMO_BOOKS, demoBook, demoSearch } from './demo';
import type { Book } from './types';

/**
 * Open Library (openlibrary.org) client: search, trending, details and cover URLs.
 * Free, no key and no account. Builds made with EXPO_PUBLIC_BOOKS=demo (the demo, 
 * which can't load outside images) use the sample shelf in demo.ts instead.
 */
export const HAS_OL = process.env.EXPO_PUBLIC_BOOKS !== 'demo';
const BASE = 'https://openlibrary.org';
const FIELDS = 'key,title,author_name,author_key,first_publish_year,cover_i,number_of_pages_median,subject';

export const coverUrl = (id: number | null | undefined, size: 'S' | 'M' | 'L' = 'M') => (id ? `https://covers.openlibrary.org/b/id/${id}-${size}.jpg` : null);
/** Author photo; ?default=false makes Open Library answer 404 (not a blank image) when there's none, so the UI can show initials. */
export const authorPhotoUrl = (olid: string | undefined, size: 'S' | 'M' | 'L' = 'M') => (olid && HAS_OL ? `https://covers.openlibrary.org/a/olid/${olid}-${size}.jpg?default=false` : null);
export const bookLink = (id: string) => `https://openlibrary.org/works/${id}`;

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`Open Library ${res.status}`);
  return (await res.json()) as T;
}

/** Open Library subjects are long and messy ("Fiction, science fiction, general", "nyt:…"); map them onto a short genre list. */
const GENRES: [string, RegExp][] = [
  ['Fantasy', /fantasy|dragons|magic|wizards/],
  ['Sci-fi', /science fiction|space|dystopia|time travel|robots/],
  ['Mystery', /mystery|detective|crime/],
  ['Thriller', /thriller|suspense|espionage/],
  ['Horror', /horror|ghost|supernatural/],
  ['Romance', /romance|love stories/],
  ['Historical', /historical fiction/],
  ['Young adult', /young adult|juvenile|teen|children/],
  ['Classics', /classic/],
  ['Graphic novel', /comic|graphic novel|manga/],
  ['Poetry', /poetry|poems/],
  ['Humor', /humor|humour|comedy/],
  ['Biography', /biography|autobiography/],
  ['Memoir', /memoir/],
  ['History', /^history|world history|history and criticism|military history/],
  ['Self-help', /self-help|self-actualization|success|habits|motivation/],
  ['Business', /business|economics|finance|management|entrepreneur/],
  ['Psychology', /psychology/],
  ['Philosophy', /philosophy/],
  ['Science', /^science|physics|biology|astronomy|evolution/],
  ['True crime', /true crime/],
];

export function genresOf(subjects: string[] | undefined): string[] | undefined {
  if (!subjects?.length) return undefined;
  const subs = subjects.slice(0, 60).map((s) => s.toLowerCase());
  const out = GENRES.filter(([, re]) => subs.some((s) => re.test(s))).map(([g]) => g);
  if (!out.length) out.push(subs.some((s) => /fiction|novel/.test(s) && !/nonfiction/.test(s)) ? 'Fiction' : 'Nonfiction');
  return out.slice(0, 3);
}

type Doc = { key: string; title: string; author_name?: string[]; author_key?: string[]; first_publish_year?: number; cover_i?: number; number_of_pages_median?: number; subject?: string[] };

export const fromDoc = (d: Doc): Book => ({
  id: d.key.replace('/works/', ''),
  title: d.title,
  authors: d.author_name?.slice(0, 3),
  authorIds: d.author_key?.slice(0, 3),
  year: d.first_publish_year,
  cover: d.cover_i ?? null,
  pages: d.number_of_pages_median,
  genres: genresOf(d.subject),
});

export async function searchBooks(q: string): Promise<Book[]> {
  if (!q.trim()) return [];
  if (!HAS_OL) return demoSearch(q);
  const data = await get<{ docs: Doc[] }>(`/search.json?${new URLSearchParams({ q: q.trim(), limit: '20', fields: FIELDS })}`);
  return data.docs.filter((d) => d.key?.startsWith('/works/')).map(fromDoc);
}

/** What people are reading this week, shown before the person types anything. */
export async function trendingBooks(): Promise<Book[]> {
  if (!HAS_OL) return DEMO_BOOKS.slice(0, 12);
  const data = await get<{ works: Doc[] }>('/trending/weekly.json?limit=24');
  return data.works.filter((d) => d.key?.startsWith('/works/') && d.cover_i).slice(0, 18).map(fromDoc);
}

/** Page count, genres and description, which trending results and CSV imports don't always carry. */
export async function bookDetails(id: string): Promise<Book | null> {
  if (!HAS_OL) return demoBook(id) ?? null;
  const [s, w] = await Promise.all([
    get<{ docs: Doc[] }>(`/search.json?${new URLSearchParams({ q: `key:/works/${id}`, limit: '1', fields: FIELDS })}`).catch(() => null),
    get<{ title?: string; description?: string | { value: string }; subjects?: string[]; covers?: number[]; authors?: { author?: { key?: string } }[] }>(`/works/${id}.json`).catch(() => null),
  ]);
  if (!s && !w) throw new Error('Open Library unreachable');
  const doc = s?.docs[0];
  const base: Book = doc
    ? fromDoc(doc)
    : { id, title: w?.title ?? 'Untitled', cover: w?.covers?.find((c) => c > 0) ?? null, genres: genresOf(w?.subjects), authorIds: w?.authors?.map((a) => a.author?.key?.replace('/authors/', '')).filter((k): k is string => !!k) };
  const raw = typeof w?.description === 'string' ? w.description : w?.description?.value;
  // Descriptions often end with source notes or link lists; keep the first paragraphs only.
  const description = raw?.split(/\r?\n-{3,}|\r?\n\s*\(\[source\]|\r?\n\s*\[?Source/i)[0].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim();
  const coverSrc = base.cover ? undefined : await googleCover(base.title, base.authors?.[0]);
  return { ...base, description: description || undefined, coverSrc, full: true };
}

/**
 * Backup cover from Google Books (free, no key at this volume) for the few books Open Library has no cover for.
 * Only asked once per book, when its details are fetched.
 */
export async function googleCover(title: string, author?: string): Promise<string | undefined> {
  try {
    const q = `intitle:${title}${author ? ` inauthor:${author}` : ''}`;
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?${new URLSearchParams({ q, maxResults: '3', printType: 'books', fields: 'items(volumeInfo/imageLinks)' })}`);
    if (!res.ok) return undefined;
    const data = (await res.json()) as { items?: { volumeInfo?: { imageLinks?: { thumbnail?: string } } }[] };
    const url = data.items?.map((i) => i.volumeInfo?.imageLinks?.thumbnail).find(Boolean);
    return url?.replace(/^http:/, 'https:').replace('&edge=curl', '');
  } catch {
    return undefined;
  }
}
