import { useEffect, useState } from 'react';

/* The guestbook as a yearbook's back pages: logic shared by the page and the
 * Home strip. Markup lives in the .tsx files beside this one; this file holds
 * no components so React Refresh can hot-swap them. */

// The live form's copy, carried over word for word into the book.
export const COPY = {
  first: 'First Name',
  firstPh: 'e.g. Obi-Wan',
  last: 'Last Name',
  lastPh: 'e.g. Kenobi or K.',
  words: "How you'd describe yourself in 3 words (or any 3 words I suppose)",
  wordsPh: 'curious. builder. caffeinated.',
  sig: 'Sign your name / Leave a fun drawing',
  submit: 'Sign the log →',
  submitting: 'Signing…',
  pending: "Your entry is pending review — it'll appear once approved.",
  dates: 'Show dates',
  infinite: 'Infinite scroll',
  newer: '← Newer',
  older: 'Older →',
  offline: 'The log is offline for a moment.',
  retry: 'Try again',
  empty: 'No entries yet. Be the first.',
};

// Must match the Worker's limits (worker/index.ts), or the form accepts what
// the Worker then refuses.
export const MAX_NAME = 40;
export const MAX_WORDS = 120;

/** Strokes are stored normalised against the original 300x110 pad, so every
 *  board and replay keeps that aspect or the signatures stretch. */
export const SIG_ASPECT = 300 / 110;

// Three rows of two a page: enough that no page looks unsigned, few enough
// that every signature keeps clear paper round it.
export const PER_PAGE = 6;
export const SPREAD = PER_PAGE * 2;
// The blank corner fills most of the first left page, leaving room for one row.
export const FIRST_LEFT = 2;

// ── deterministic choice, so a signature looks the same on every visit and
//    the screenshot harness photographs the same page every run ──────────────
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = <T,>(list: readonly T[], seed: number) => list[Math.floor(rng(seed * 7919 + 13)() * list.length)];

export type Pen = 'ballpoint' | 'gel';

// Whatever pen was going round: each entry gets one, picked by its id.
export const PENS: readonly { pen: Pen; color: string }[] = [
  { pen: 'ballpoint', color: '#1c3a9e' },
  { pen: 'ballpoint', color: '#1d1d22' },
  { pen: 'gel', color: '#6a2c9c' },
  { pen: 'gel', color: '#c42a6e' },
  { pen: 'gel', color: '#17784f' },
  { pen: 'ballpoint', color: '#b3242b' },
];
// The visitor's own pen: the first ballpoint, as if handed the nearest one.
export const OWN_PEN = PENS[0];

// created_at is a SQLite datetime in UTC ("2026-06-02 16:23:57").
export function fmtNumeric(created: string) {
  const d = new Date(created.replace(' ', 'T') + (created.endsWith('Z') ? '' : 'Z'));
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${String(d.getUTCFullYear()).slice(2)}`;
}

export const reduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Paged by default, infinite on request, and neither remembered: hidden dates
 * and a book with an end are the state this page should open in every time.
 * The first spread is shorter because the blank corner takes most of a page.
 */
export function usePaging<T>(items: T[]) {
  const first = PER_PAGE + FIRST_LEFT;
  const [infinite, setInfinite] = useState(false);
  const [page, setPage] = useState(0);
  const n = items.length;
  const pages = n <= first ? 1 : 1 + Math.ceil((n - first) / SPREAD);
  const current = Math.min(page, pages - 1);
  const start = current === 0 ? 0 : first + (current - 1) * SPREAD;
  const end = current === 0 ? first : start + SPREAD;
  return {
    infinite,
    toggleInfinite: () => {
      setInfinite((v) => !v);
      setPage(0);
    },
    page: current,
    setPage,
    pages,
    paged: n > first,
    visible: infinite ? items : items.slice(start, end),
  };
}

/** Width a signature box can have inside its container, at the stored aspect. */
export function useFit(max: number, min = 180) {
  // A callback ref held in state, not a ref object: the box is measured in an
  // effect, so render never reads a ref.
  const [el, box] = useState<HTMLDivElement | null>(null);
  const [w, setW] = useState(max);
  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const cw = Math.floor(e.contentRect.width);
      if (cw > 0) setW(Math.max(min, Math.min(max, cw)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [el, max, min]);
  return { box, w, h: Math.round(w / SIG_ASPECT) };
}

export function useNarrow(px: number) {
  const q = `(max-width: ${px}px)`;
  const [n, setN] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setN(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [q]);
  return n;
}
