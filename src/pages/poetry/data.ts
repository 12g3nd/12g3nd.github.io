import { isValidElement, type ReactNode } from 'react';
import { poemsSorted, type Poem } from '../../data/poems';
import { POEM_CONTENT } from '../../data/poemContent';

/* Facts only: every venue, date and link here was checked on 2026-12-04, and
 * every archive copy opened to make sure it holds the page and not a bot
 * check. Nothing in this file is written in the author's voice; that is
 * words.ts. */

export type { Poem };
export const POEMS = poemsSorted;
export const AUTHOR = 'Srihith Jarabana';

// ── The book ──────────────────────────────────────────────────
/**
 * Obvious Culprits, word for word from the book: written at fifteen to
 * eighteen, printed in March 2026 and withdrawn. Nothing in it is edited, and
 * the PDF in public/poetry/ is the same book. The text itself is
 * obvious-culprits.json, loaded on its own by book.ts rather than bundled.
 */
export interface BookPoem { part: string; n: number; slug: string; title: string; heading: string; lines: string[] }
export interface Book { title: string; dedication: string[]; poems: BookPoem[]; acknowledgements: string[]; about: string[] }
export const BOOK_PARTS = ['I', 'II', 'III', 'IV', 'V'] as const;
export const BOOK_PDF = '/poetry/obvious-culprits.pdf';
/** What the PDF holds, said beside the link to it. */
export const BOOK_PDF_NOTE = '54 poems in five parts, 2.6 MB';

/**
 * Site poems that first appeared in the book: where each sits in it. Kept
 * here rather than looked up in the text so the dagger and its note never wait
 * on the book; book.ts checks them against the text in development.
 */
export interface BookRef { slug: string; part: string; n: number }
export const IN_BOOK: Record<string, BookRef> = {
  strawberry: { slug: 'strawberry', part: 'III', n: 29 },
  'perpetual-state-of-wanting-to-sneeze': { slug: 'perpetual-state-of-wanting-to-sneeze', part: 'IV', n: 42 },
  'who-am-i-to-judge-another-sinner': { slug: 'who-am-i-to-judge-another-sinner', part: 'IV', n: 44 },
};

/* The author reading, served from public/poetry/<slug>.mp3 at 64 kbps mono.
 * The lengths are the files' own, rounded, so the control can say how long
 * before anything has loaded; it corrects itself from the file once it has. */
export const READINGS: Record<string, { src: string; secs: number }> = {
  strawberry: { src: '/poetry/strawberry.mp3', secs: 49 },
  'perpetual-state-of-wanting-to-sneeze': { src: '/poetry/perpetual-state-of-wanting-to-sneeze.mp3', secs: 37 },
};

// ── The published record ─────────────────────────────────────
export interface Work {
  title: string;
  /** Form, as the venue printed it. */
  kind: string;
  venue: string;
  where?: string;
  date: string;
  url?: string;
  /** What the url is, when it is not the piece itself. */
  urlLabel?: string;
  /** Wayback Machine copy of url, when it is not in ARCHIVES. */
  archive?: string;
  /** A second place it appeared (the print issue, a second journal). */
  also?: { label: string; url?: string; archive?: string };
  award?: string;
  /** Slug on this site, when the piece is here to read. */
  onSite?: string;
}

const wb = (ts: string, url: string) => `https://web.archive.org/web/${ts}/${url}`;

/** Newest first, like the poems. */
export const IN_PRINT: Work[] = [
  {
    title: 'The Bets Behind the Big Screen', kind: 'feature', venue: 'The Varsity', where: 'Business & Labour, Issue 3',
    date: '2026-09-21', url: 'https://thevarsity.ca/2026/09/21/the-bets-behind-the-big-screen/',
    // The save of 2026-12-04 came back as a 520; this one holds the article.
    archive: wb('20260923152415', 'https://thevarsity.ca/2026/09/21/the-bets-behind-the-big-screen/'),
    also: { label: 'print issue', url: 'https://issuu.com/thevarsity/docs/issue_3_september_22_2026_' },
  },
  {
    title: 'A Ghazal for Gaza', kind: 'poem', venue: 'Scholastic Art & Writing Awards', date: '2024',
    award: 'Silver Medal, International; Gold Key, Canada-at-Large', onSite: 'a-ghazal-for-gaza',
  },
  {
    title: 'The Goldfish with the Eidetic Memory', kind: 'humour', venue: 'The Milking Cat', date: '2023–24',
    url: 'https://www.themilkingcat.com/post/the-goldfish-with-the-eidetic-memory',
  },
  {
    title: 'The Absolutely Deranged Death Note of a Delirious Banker', kind: 'humour', venue: 'The Milking Cat', date: '2023–24',
    url: 'https://www.themilkingcat.com/post/the-absolutely-deranged-death-note-of-a-delirious-banker',
  },
  {
    title: 'The Ghost of Enola Echoes Loud', kind: 'flash fiction', venue: 'Corvus Review', where: 'Issue 21, Fall/Winter 2023, pp. 66–67',
    // The issue itself, which corev.ink no longer links, opened at the piece.
    // Most of Wayback's copies of this PDF (20241211033400 among them) stop at
    // exactly 1 MiB and will not open. 20241114222445, under an older ?ver,
    // is the whole file, byte for byte the size of the live one, and was
    // opened to page 66 on 2026-12-07; id_ serves it bare, so the viewer
    // honours #page. The site also keeps the two pages that are the piece.
    date: '2023-12', url: 'https://img1.wsimg.com/blobby/go/611fabd3-8220-45e3-bf9d-d2a394260000/downloads/Corvus%20Winter%2023.pdf#page=66', urlLabel: 'issue',
    archive: 'https://web.archive.org/web/20241114222445id_/https://img1.wsimg.com/blobby/go/611fabd3-8220-45e3-bf9d-d2a394260000/downloads/Corvus%20Winter%2023.pdf?ver=1704128122822#page=66',
    also: { label: 'saved copy', url: '/poetry/the-ghost-of-enola-echoes-loud.pdf' },
  },
  {
    title: 't-shirts & teapots', kind: 'poem', venue: 'The WEIGHT Journal', date: '2023-11',
    url: 'https://www.theweightjournal.com/legacy/t-shirts-amp-teapots-srihith-jarabana',
  },
  {
    title: 'Across the Table', kind: 'poem', venue: 'Last Leaves Magazine', where: 'Issue 7: Feast, Fall 2023, p. 154',
    date: '2023-10', url: 'https://www.lastleavesmag.com/last-leaves-issues', urlLabel: 'issues page',
    archive: wb('20260808062014', 'https://www.lastleavesmag.com/last-leaves-issues'),
  },
  {
    title: 'A Spade of Leaves for Your Tears', kind: 'poem', venue: 'The Strawberry Anvil', where: 'and Eagle Ink',
    date: '2023-05', also: { label: 'Eagle Ink', url: 'https://drive.google.com/file/d/10_f-2NmtO5BzhUnIZOk1mmeAumQHOzfa/view' },
    award: 'Abbey Park Poetry Contest, winner', onSite: 'a-spade-of-leaves-for-your-tears',
  },
];

/** Prose is whatever in the record is not a poem. */
export const PROSE: Work[] = IN_PRINT.filter((w) => w.kind !== 'poem');

/** The quiet line under In Print. */
export const TEENINK = { label: 'TeenInk', url: 'https://www.teenink.com/users/Solder' };

/**
 * Wayback copies, keyed by original URL. Saved with Save Page Now and each one
 * opened afterwards: Poetry Foundation and Faber sit behind a bot check, and a
 * snapshot of the check page would be a dead link that looks alive.
 */
const ARCHIVES: Record<string, string> = {
  // Poems by others, on authorized pages (2026-12-05).
  'https://www.poetryfoundation.org/poems/44272/the-road-not-taken': wb('20261205012020', 'https://www.poetryfoundation.org/poems/44272/the-road-not-taken'),
  'https://www.poetryfoundation.org/poems/43283/when-you-are-old': wb('20261205012044', 'https://www.poetryfoundation.org/poems/43283/when-you-are-old'),
  'https://www.poetryfoundation.org/poetrymagazine/poems/49642/hip-hop-ghazal': wb('20261205012121', 'https://www.poetryfoundation.org/poetrymagazine/poems/49642/hip-hop-ghazal'),
  'https://poets.org/poem/having-coke-you': wb('20261205012159', 'https://poets.org/poem/having-coke-you'),
  'https://www.poetryfoundation.org/poems/49013/tulips-56d22ab68fdd0': wb('20261205012228', 'https://www.poetryfoundation.org/poems/49013/tulips-56d22ab68fdd0'),
  'https://poets.org/poem/observation': wb('20261205012254', 'https://poets.org/poem/observation'),
  'https://www.poetryfoundation.org/poems/46548/harlem': wb('20261205012321', 'https://www.poetryfoundation.org/poems/46548/harlem'),
  'https://poets.org/poem/o-small-sad-ecstasy-love': wb('20261205012349', 'https://poets.org/poem/o-small-sad-ecstasy-love'),
  // ...and the books, or the issue, the rest are printed in (2026-12-05).
  'https://www.faber.co.uk/product/9780571167050-serious-concerns/': wb('20261205013005', 'https://www.faber.co.uk/product/9780571167050-serious-concerns/'),
  'https://www.faber.co.uk/product/9780571389513-the-orange-and-other-poems/': wb('20261205013036', 'https://www.faber.co.uk/product/9780571389513-the-orange-and-other-poems/'),
  'https://www.harpercollins.ca/9780061998164/every-thing-on-it/': wb('20261205013147', 'https://www.harpercollins.ca/9780061998164/every-thing-on-it/'),
  'https://www.harpercollins.ca/9780876851913/burning-in-water-drowning-in-flame/': wb('20261205013229', 'https://www.harpercollins.ca/9780876851913/burning-in-water-drowning-in-flame/'),
  'https://www.penguinrandomhouse.ca/books/24646/plainwater-by-anne-carson/9780375708428': wb('20261205013257', 'https://www.penguinrandomhouse.ca/books/24646/plainwater-by-anne-carson/9780375708428'),
  'https://www.faber.co.uk/product/9780571118380-collected-poems/': wb('20261205013419', 'https://www.faber.co.uk/product/9780571118380-collected-poems/'),
  'https://www.newyorker.com/magazine/1941/02/15/to-my-valentine': wb('20261205013509', 'https://www.newyorker.com/magazine/1941/02/15/to-my-valentine'),
  // The author's own published record (2026-12-04).
  'https://issuu.com/thevarsity/docs/issue_3_september_22_2026_': wb('20261204222404', 'https://issuu.com/thevarsity/docs/issue_3_september_22_2026_'),
  'https://www.theweightjournal.com/legacy/t-shirts-amp-teapots-srihith-jarabana': wb('20261204222438', 'https://www.theweightjournal.com/legacy/t-shirts-amp-teapots-srihith-jarabana'),
  'https://www.teenink.com/users/Solder': wb('20261204222509', 'https://www.teenink.com/users/Solder'),
  'https://www.themilkingcat.com/post/the-absolutely-deranged-death-note-of-a-delirious-banker': wb('20261204222605', 'https://www.themilkingcat.com/post/the-absolutely-deranged-death-note-of-a-delirious-banker'),
  'https://www.themilkingcat.com/post/the-goldfish-with-the-eidetic-memory': wb('20261204222633', 'https://www.themilkingcat.com/post/the-goldfish-with-the-eidetic-memory'),
  'https://www.lastleavesmag.com/last-leaves-issues': wb('20261204222727', 'https://www.lastleavesmag.com/last-leaves-issues'),
  'https://drive.google.com/file/d/10_f-2NmtO5BzhUnIZOk1mmeAumQHOzfa/view': wb('20261204222757', 'https://drive.google.com/file/d/10_f-2NmtO5BzhUnIZOk1mmeAumQHOzfa/view'),
};
export const archiveOf = (url?: string, own?: string) => own ?? (url ? ARCHIVES[url] : undefined);

// ── Plain text of the site poems, line by line ────────────────
function flatten(node: ReactNode, out: string[]): void {
  if (node == null || typeof node === 'boolean') return;
  if (typeof node === 'string' || typeof node === 'number') { out.push(String(node)); return; }
  if (Array.isArray(node)) { node.forEach((n) => flatten(n, out)); return; }
  if (isValidElement(node)) {
    if (node.type === 'br') { out.push('\n'); return; }
    // Footnote markers are components; their number is not part of the line.
    if (typeof node.type === 'function') return;
    flatten((node.props as { children?: ReactNode }).children, out);
  }
}

const linesCache = new Map<string, string[]>();
/** A poem's lines as plain text, stanza breaks as empty strings. */
export function poemLines(slug: string): string[] {
  const hit = linesCache.get(slug);
  if (hit) return hit;
  const out: string[] = [];
  flatten(POEM_CONTENT[slug], out);
  const lines = out.join('').split('\n').map((l) => l.replace(/\s+/g, ' ').trim());
  while (lines.length && !lines[0]) lines.shift();
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  linesCache.set(slug, lines);
  return lines;
}
