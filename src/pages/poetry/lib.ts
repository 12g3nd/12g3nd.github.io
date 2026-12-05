import { BOOK, BOOK_PARTS, IN_BOOK, TEENINK, archiveOf, poemLines, type BookPoem, type Poem, type Work } from './data';

/* The helpers the /poetry pages share that are not components: paths, seeds,
 * a work's links, and where a poem sits in the book. parts.tsx holds the
 * components, so that file only exports components and fast refresh keeps
 * working on it. */

export const ROOT = '/poetry';
export const to = (seg?: string) => (seg ? `${ROOT}/${seg}` : ROOT);

export type View = 'home' | 'poem' | 'prose' | 'print' | 'book';

export const year = (p: Poem) => p.date.slice(0, 4);

/** mulberry32: every placement on these pages is seeded, so a title sits in
 *  the same spot on every visit and the screenshot harness sees one page. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;

/** Lines of verse in a poem, blank stanza breaks excluded. */
export const lineCount = (slug: string) => poemLines(slug).filter(Boolean).length;

// ── Works ─────────────────────────────────────────────────────
export interface WLink { label: string; to?: string; href?: string }
export function workLinks(w: Work): WLink[] {
  const out: WLink[] = [];
  if (w.onSite) out.push({ label: 'read', to: to(w.onSite) });
  if (w.url) out.push({ label: w.urlLabel ?? 'original', href: w.url });
  const a = archiveOf(w.url, w.archive);
  if (a) out.push({ label: 'archived', href: a });
  if (w.also?.url) {
    out.push({ label: w.also.label, href: w.also.url });
    const aa = archiveOf(w.also.url, w.also.archive);
    if (aa) out.push({ label: 'archived', href: aa });
  }
  return out;
}
export const teenInkLinks: WLink[] = [
  { label: TEENINK.label, href: TEENINK.url },
  ...(archiveOf(TEENINK.url) ? [{ label: 'archived', href: archiveOf(TEENINK.url) }] : []),
];
export const workDate = (w: Work) => {
  const [y, m] = w.date.split('-');
  return m ? `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'][+m - 1]} ${y}` : y;
};

// ── The book ──────────────────────────────────────────────────
export const bookByPart = BOOK_PARTS.map((part) => ({ part, poems: BOOK.poems.filter((p) => p.part === part) }));
export const bookAnchor = (p: BookPoem, line?: number) => `oc-${p.slug}${line == null ? '' : `-l${line}`}`;
export const bookHref = (b?: BookPoem) => `${to('obvious-culprits')}${b ? '#' + bookAnchor(b) : ''}`;

export const bookPoemOf = (p: Poem): BookPoem | undefined =>
  IN_BOOK[p.slug] ? BOOK.poems.find((b) => b.slug === IN_BOOK[p.slug]) : undefined;

const norm = (l: string) => l.replace(/\s+/g, ' ').trim().toLowerCase();
/** True when the site's text is not the book's, word for word. Decided from
 *  the texts, so a poem revised later moves its earlier text into the margin
 *  without anyone having to remember to say so. */
export function revised(p: Poem, b: BookPoem) {
  const a = poemLines(p.slug).filter(Boolean).map(norm);
  const c = b.lines.filter(Boolean).map(norm);
  return a.length !== c.length || a.some((l, i) => l !== c[i]);
}
