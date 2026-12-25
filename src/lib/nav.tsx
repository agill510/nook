import { createContext, useContext } from 'react';

import type { Book } from './types';

export type Tab = 'shelf' | 'search' | 'stats' | 'you';

export type Nav = {
  tab: Tab;
  go: (t: Tab) => void;
  /** Open the book sheet over whatever tab is showing. */
  openBook: (b: Book) => void;
  /** Jump to Search with the keyboard up, ready to type a book. */
  addBook: () => void;
  /** True right after addBook, so Search focuses its field. */
  focusSearch: boolean;
  /** Open the reading-goal sheet. */
  editGoal: () => void;
};

export const NavCtx = createContext<Nav | null>(null);
export const useNav = () => {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav outside NavCtx');
  return n;
};
