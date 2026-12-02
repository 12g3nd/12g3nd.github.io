/* What /blog knows about each transmission. Everything shown on the page is a
 * fact about a post: its number, date, title, subtitle, abstract, word count,
 * and the days of silence before it. Nothing here is invented telemetry. */
import { postsSorted, transmissionOf } from '../../data/posts';
import type { Post } from '../../data/posts';
import { wordcounts } from 'virtual:wordcounts';

/* Posters are drawn from their masters by scripts/make-posters.mjs. A post
 * with no poster yet is not an error: its place on the tape runs static. */
const art = import.meta.glob('./art/*.webp', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;

export interface Transmission extends Post {
  /** "05" */
  num: string;
  words: number;
  minutes: number;
  /** the poster as drawn, which the lens reveals */
  poster?: string;
  /** the same, torn by a band of colour signal, which the tape shows */
  hybrid?: string;
}

export const transmissions: Transmission[] = postsSorted.map((p) => {
  const num = transmissionOf(p.slug).split(' ')[1] ?? '';
  const words = wordcounts[p.slug] ?? 0;
  return {
    ...p,
    num,
    words,
    // the same rate as the post rail (PostLayout), so both pages agree
    minutes: Math.max(1, Math.round(words / 200)),
    poster: art[`./art/${num}-poster.webp`],
    hybrid: art[`./art/${num}-hybrid.webp`] ?? art[`./art/${num}-poster.webp`],
  };
});

export const record1bit = art['./art/golden-record-1bit.webp'];
export const paleBlueDot = art['./art/pale-blue-dot.webp'];

export const DAY = 86400000;
export const time = (d: string) => Date.parse(d + 'T00:00:00Z');
export const newest = time(transmissions[0].date);
export const oldest = time(transmissions[transmissions.length - 1].date);
export const pad2 = (n: number) => String(n).padStart(2, '0');
/** the number the next transmission will carry */
export const nextNum = pad2(Number(transmissions[0].num) + 1);

/** days since the one before; null for the first */
export const silence = transmissions.map((t, i) =>
  i < transmissions.length - 1 ? Math.round((time(t.date) - time(transmissions[i + 1].date)) / DAY) : null,
);

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
export { MONTHS };
/** "2026-11-24" → "24 NOV 2026" */
export function stamp(date: string): string {
  const d = new Date(date + 'T00:00:00Z');
  return `${pad2(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** seeded, so every visit draws the same shapes */
export function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/* The page's three inks, for the canvases. The same values as the CSS tokens
 * in world.css; canvas cannot read a custom property cheaply per pixel. */
export const PAPER = [239, 230, 210], INK = [27, 23, 18], SIGNAL = [255, 90, 31], BLUE = [47, 107, 255];
