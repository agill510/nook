/** A book as the app keeps it. Filled from Open Library search, then topped up with details (pages, genres, description). */
export type Book = {
  /** Open Library work id, e.g. "OL82563W". Sample books use "demo-…". */
  id: string;
  title: string;
  authors?: string[];
  /** Open Library author ids, same order as authors (for author photos). */
  authorIds?: string[];
  /** First published. */
  year?: number;
  /** Open Library cover id. Null when there is no cover. */
  cover?: number | null;
  /** Fallback cover image URL (Google Books) when Open Library has none. */
  coverSrc?: string;
  pages?: number;
  genres?: string[];
  description?: string;
  /** Details have been fetched once (so a book with no page count isn't fetched again and again). */
  full?: boolean;
  /** Sample books only: the colour of the drawn stand-in cover. */
  tint?: string;
};

/** One finished read. A book read twice has two logs. */
export type Log = {
  id: string;
  bookId: string;
  /**
   * When it was finished, as precisely as the person remembers:
   * YYYY-MM-DD (day), YYYY-MM (month and year), YYYY (year only), --MM (month only), or null (no idea).
   */
  date: string | null;
  at: number;
};

export type Shelved = { id: string; at: number };

export type State = {
  onboarded: boolean;
  name: string;
  /** Profile photo as a small JPEG data URI. */
  photo?: string | null;
  /** Sign-up answers (optional). Genres are Open Library subject slugs for a future recommendations feed. */
  profile?: Profile;
  /** Every book the person has touched, keyed by Open Library id, so the app works offline. */
  books: Record<string, Book>;
  logs: Log[];
  /** Currently reading, newest first. */
  reading: Shelved[];
  /** Want to read, newest first. */
  want: Shelved[];
  /** 0.5 to 5 in half steps. One rating per book. */
  ratings: Record<string, number>;
  /** Reading goal per year: { "2026": 24 }. */
  goals: Record<string, number>;
};

export type Profile = { age?: number | null; home?: string; genres?: string[] };
