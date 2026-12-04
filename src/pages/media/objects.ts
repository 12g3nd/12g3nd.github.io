import { type Pick, type Shelf } from './data';
import spines from './spines.json';

/* How the bookcase draws a pick: its physical size, spine colour and face. */

/* Physical sizes in mm: h tall, t thick (the spine), f the face's width. */
export type Dims = { h: number; t: number; f: number };

/* About 0.06 mm a page plus two covers, which is what a paperback measures. */
export const spine = (pages = 120) => Math.max(3, Math.round((pages * 0.06 + 1.5) * 10) / 10);

export function dims(p: Pick, s: Shelf): Dims {
  switch (s.kind) {
    case 'book': {
      const h = p.id === 'buffett' ? 235 : s.key === 'short' ? 178 : s.key === 'poetry' ? 198 : 203;
      return { h, t: spine(p.pages), f: Math.round(h * 0.65) };
    }
    case 'poster': return { h: 190, t: 14, f: 135 };
    case 'box': return { h: 185, t: 14, f: 135 };
    case 'screen': return { h: 190, t: 28, f: 135 };
    case 'record': return { h: 314, t: 4, f: 314 };
    case 'single': return { h: 180, t: 3, f: 180 };
  }
}

/* Spine colour: the average of the cover's left edge, which on most covers
 * is the colour that wraps round onto the spine. Measured once by
 * scripts/make-spines.mjs into spines.json, so the page decodes nothing to
 * draw it and the shelf renders once instead of once per cover. */
const SPINES = spines as Record<string, string>;
export const spineColour = (p: Pick) => (p.cover ? SPINES[p.cover] : undefined);
export const useSpineColours = (picks: Pick[]) =>
  Object.fromEntries(picks.map((p) => [p.id, spineColour(p)]).filter(([, c]) => c)) as Record<string, string>;

export const inkOn = (rgb?: string) => {
  if (!rgb) return '#f5efe2';
  const [r, g, b] = rgb.match(/\d+/g)!.map(Number);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#1b1712' : '#f8f2e6';
};

/* Each spine gets a fixed face from a small set, the way real spines vary. */
export const SPINE_FACES = ["'EB Garamond', serif", "'Libre Franklin', sans-serif", "'Oswald', sans-serif", "'Source Serif 4', serif"];
export const faceFor = (id: string) => SPINE_FACES[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % SPINE_FACES.length];

export type Held =
  | { type: 'pick'; pick: Pick; shelf: Shelf; colour?: string }
  | { type: 'films' };

export const mm = (n: number) => `calc(var(--mm) * ${n})`;

