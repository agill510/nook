import { addDays, dayKey, uid } from './dates';
import type { Book, Log, State } from './types';

/**
 * Sample shelf for the preview (which can't load Open Library covers).
 * Covers are drawn stand-ins (a colour block with the title), not publisher artwork.
 */
type Row = [string, string, number, number, string, string];
const ROWS: Row[] = [
  ['Project Hail Mary', 'Andy Weir', 2021, 476, 'Sci-fi', '#2F4E6E'],
  ['The Midnight Library', 'Matt Haig', 2020, 304, 'Fiction,Fantasy', '#2A3A5E'],
  ['Atomic Habits', 'James Clear', 2018, 320, 'Self-help', '#B8862E'],
  ['Fourth Wing', 'Rebecca Yarros', 2023, 512, 'Fantasy,Romance', '#5A2A2A'],
  ['Tomorrow, and Tomorrow, and Tomorrow', 'Gabrielle Zevin', 2022, 416, 'Fiction', '#2E6E73'],
  ['Dune', 'Frank Herbert', 1965, 412, 'Sci-fi,Classics', '#A06A3A'],
  ['The Seven Husbands of Evelyn Hugo', 'Taylor Jenkins Reid', 2017, 389, 'Historical,Romance', '#1E5A4A'],
  ['Sapiens', 'Yuval Noah Harari', 2011, 443, 'History,Science', '#C2552E'],
  ['The Psychology of Money', 'Morgan Housel', 2020, 256, 'Business,Psychology', '#3E6E4E'],
  ['Normal People', 'Sally Rooney', 2018, 273, 'Fiction,Romance', '#7A8C5E'],
  ['The Hobbit', 'J.R.R. Tolkien', 1937, 310, 'Fantasy,Classics', '#3B5A2E'],
  ['1984', 'George Orwell', 1949, 328, 'Sci-fi,Classics', '#8C2F25'],
  ['Educated', 'Tara Westover', 2018, 334, 'Memoir', '#6E5A8C'],
  ['Gone Girl', 'Gillian Flynn', 2012, 419, 'Thriller,Mystery', '#33363A'],
  ['The Silent Patient', 'Alex Michaelides', 2019, 336, 'Thriller,Mystery', '#4A5E6E'],
  ['Circe', 'Madeline Miller', 2018, 393, 'Fantasy', '#B5755B'],
  ['The Song of Achilles', 'Madeline Miller', 2011, 378, 'Fantasy,Historical', '#9C6B1E'],
  ['Klara and the Sun', 'Kazuo Ishiguro', 2021, 303, 'Sci-fi,Fiction', '#C49A3A'],
  ['Shoe Dog', 'Phil Knight', 2016, 386, 'Memoir,Business', '#C27A1F'],
  ['Thinking, Fast and Slow', 'Daniel Kahneman', 2011, 499, 'Psychology', '#4E5A5E'],
  ['The Great Gatsby', 'F. Scott Fitzgerald', 1925, 180, 'Classics', '#244B6B'],
  ['Pachinko', 'Min Jin Lee', 2017, 490, 'Historical', '#5E7A8C'],
  ['Where the Crawdads Sing', 'Delia Owens', 2018, 384, 'Mystery,Fiction', '#4A6E3A'],
  ['A Court of Thorns and Roses', 'Sarah J. Maas', 2015, 419, 'Fantasy,Romance', '#6B3A6E'],
  ['The Martian', 'Andy Weir', 2011, 369, 'Sci-fi', '#A8452E'],
  ['Lessons in Chemistry', 'Bonnie Garmus', 2022, 386, 'Historical,Humor', '#2E5E8C'],
  ['Born a Crime', 'Trevor Noah', 2016, 304, 'Memoir,Humor', '#C46C3A'],
  ['The Alchemist', 'Paulo Coelho', 1988, 197, 'Fiction', '#B08A3E'],
  ['Mistborn', 'Brandon Sanderson', 2006, 541, 'Fantasy', '#3A2E4E'],
  ['Deep Work', 'Cal Newport', 2016, 296, 'Self-help,Business', '#2B3A3A'],
];

export const DEMO_BOOKS: Book[] = ROWS.map(([title, author, year, pages, g, tint], i) => ({
  id: `demo-${i + 1}`,
  title,
  authors: [author],
  year,
  pages,
  genres: g.split(','),
  tint,
  cover: null,
  full: true,
  description: `${title} by ${author} (${year}). Sample entry: the real description and cover come from Open Library in the live app.`,
}));

const byId = new Map(DEMO_BOOKS.map((b) => [b.id, b]));
export const demoBook = (id: string) => byId.get(id);

export function demoSearch(q: string): Book[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return DEMO_BOOKS.filter((b) => b.title.toLowerCase().includes(s) || b.authors?.some((a) => a.toLowerCase().includes(s))).slice(0, 20);
}

/** Preview data: about a year of believable reading, ratings, a goal, one book on the go and a want-to-read pile. */
export function demoState(now = new Date()): Partial<State> {
  const read: [number, number, number][] = [
    // [book number, days ago, rating]
    [1, 4, 5], [9, 13, 4.5], [2, 22, 4], [15, 30, 3.5], [3, 41, 4], [16, 55, 5], [10, 63, 3.5], [14, 77, 4],
    [5, 90, 5], [19, 104, 4.5], [11, 121, 4], [13, 137, 4.5], [21, 150, 3.5], [25, 168, 4.5], [27, 185, 4],
    [7, 203, 4], [28, 222, 3], [12, 247, 4.5], [1, 270, 5],
  ];
  const id = (n: number) => `demo-${n}`;
  const logs: Log[] = read.map(([n, back]) => {
    const d = addDays(now, -back);
    return { id: uid(), bookId: id(n), date: dayKey(d), at: d.getTime() };
  });
  const ratings: Record<string, number> = {};
  for (const [n, , r] of read) ratings[id(n)] = r;
  const readingNums = [6];
  const wantNums = [17, 22, 4, 29, 8, 20, 26, 18, 24];
  const keep = new Set([...read.map((r) => id(r[0])), ...[...readingNums, ...wantNums].map(id)]);
  const books: Record<string, Book> = {};
  for (const b of DEMO_BOOKS) if (keep.has(b.id)) books[b.id] = b;
  const shelf = (ns: number[]) => ns.map((n, i) => ({ id: id(n), at: now.getTime() - i * 86400000 }));
  return { books, logs, ratings, reading: shelf(readingNums), want: shelf(wantNums), goals: { [now.getFullYear()]: 24 } };
}
