import { use } from 'react';
import { IN_BOOK, type Book } from './data';

/*
 * The text of Obvious Culprits, fetched as its own chunk rather than bundled.
 * It runs faint under every /poetry page, but nothing outside /poetry needs it,
 * and in the main bundle it was about 23 kB gzipped on every page of the site.
 *
 * Three things fetch it, the same three that fetch a transmission's body
 * (src/data/postBodies.ts):
 *   - a direct visit: prerenderPlugin writes a modulepreload for the chunk
 *     into every /poetry page's HTML, and main.tsx waits for it before the
 *     first render, so the page is never drawn without its ground
 *   - pointing at a link to /poetry (usePostPrefetch), which is usually
 *     longer than the fetch before the click lands
 *   - the page itself, through useBook(), which suspends until it is in
 *
 * It never rejects. A chunk that fails to load gives an empty book: the
 * pages render without their ground, the dagger and its note still stand
 * (IN_BOOK is not in the chunk), the PDF link still works, and the next
 * /poetry page tries the fetch again.
 */

const EMPTY: Book = { title: 'Obvious Culprits', dedication: [], poems: [], acknowledgements: [], about: [] };

let book: Book | undefined;
let pending: Promise<Book> | undefined;

export function loadBook(): Promise<Book> {
  pending ??= import('./obvious-culprits.json').then(
    (m) => {
      book = m.default as Book;
      if (import.meta.env.DEV) checkRefs(book);
      return book;
    },
    () => {
      pending = undefined;
      return EMPTY;
    },
  );
  return pending;
}

/** Fetch the book if a path is a /poetry page; resolves at once otherwise. */
export function preloadBook(pathname: string): Promise<void> {
  return /^\/poetry(\/|$)/.test(pathname) ? loadBook().then(() => {}) : Promise.resolve();
}

/** The book, suspending the page until it is in. Synchronous once loaded, so
 *  a page whose book main.tsx already waited for renders in one pass. */
export function useBook(): Book {
  return book ?? use(loadBook());
}

/** IN_BOOK is kept by hand so the footnote never waits; say so loudly in
 *  development if it ever stops matching the book. */
function checkRefs(b: Book) {
  for (const [site, ref] of Object.entries(IN_BOOK)) {
    const p = b.poems.find((x) => x.slug === ref.slug);
    if (!p || p.part !== ref.part || p.n !== ref.n) {
      console.error(`[poetry] IN_BOOK['${site}'] says ${ref.part}.${ref.n}, the book says ${p ? `${p.part}.${p.n}` : 'no such poem'}`);
    }
  }
}
