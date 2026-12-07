/* How business.xlsx selects, kept apart from the drawing so it can be read on
 * its own. It follows Excel where Excel has an answer:
 *
 * - A selection is a list of ranges. Each range runs from `a`, where it was
 *   started, to `b`, where it was dragged, shift-clicked or shift-arrowed to.
 *   Ctrl-click starts another range; a plain click or arrow starts over.
 * - The active cell, the one the formula bar and the comment belong to, is
 *   always the last range's `a`. That one rule is what makes drag, Shift-click
 *   and Ctrl-click each leave it where Excel does.
 * - A range never cuts a merged cell: it grows until each merge it touches is
 *   inside it.
 * - Ctrl+Arrow jumps to the edge of the data, as Excel's does. */

import { ref, type Cell, type Sheet } from './sheets';

export type Pt = { r: number; c: number };
export type Rng = { a: Pt; b: Pt };
export type Rect = { r0: number; c0: number; r1: number; c1: number };

export const one = (p: Pt): Rng => ({ a: p, b: p });
export const activeOf = (ranges: Rng[]): Pt => ranges[ranges.length - 1].a;

/** A range's rectangle, grown until no merged cell is cut by its edge. */
export function rectOf(g: Rng, merges: Cell[]): Rect {
  const x = {
    r0: Math.min(g.a.r, g.b.r), r1: Math.max(g.a.r, g.b.r),
    c0: Math.min(g.a.c, g.b.c), c1: Math.max(g.a.c, g.b.c),
  };
  for (let grew = true; grew;) {
    grew = false;
    for (const m of merges) {
      const end = m.c + (m.span ?? 1) - 1;
      if (m.r < x.r0 || m.r > x.r1 || end < x.c0 || m.c > x.c1) continue;
      if (m.c < x.c0) { x.c0 = m.c; grew = true; }
      if (end > x.c1) { x.c1 = end; grew = true; }
    }
  }
  return x;
}

/** True when a rectangle is one cell, a merged one included. */
export const isOne = (x: Rect, merges: Cell[]) =>
  x.r0 === x.r1 && (x.c0 === x.c1 || merges.some((m) => m.r === x.r0 && m.c === x.c0 && m.c + (m.span ?? 1) - 1 === x.c1));

export const within = (x: Rect, r: number, c: number) => r >= x.r0 && r <= x.r1 && c >= x.c0 && c <= x.c1;
export const rectRef = (x: Rect) =>
  x.r0 === x.r1 && x.c0 === x.c1 ? ref(x.r0, x.c0) : `${ref(x.r0, x.c0)}:${ref(x.r1, x.c1)}`;

/** Ctrl+Arrow. Inside a block of filled cells it runs to the block's end;
    otherwise it runs to the next filled cell, or the sheet's edge. */
export function edge(from: Pt, d: [number, number], filled: (p: Pt) => boolean, s: Sheet): Pt {
  const inside = (p: Pt) => p.r >= 1 && p.r <= s.rows && p.c >= 0 && p.c < s.cols.length;
  const next = (p: Pt) => ({ r: p.r + d[0], c: p.c + d[1] });
  let p = next(from);
  if (!inside(p)) return from;
  if (filled(from) && filled(p)) {
    while (inside(next(p)) && filled(next(p))) p = next(p);
    return p;
  }
  while (!filled(p) && inside(next(p))) p = next(p);
  return p;
}

/** The cells a selection covers, each once, however the ranges overlap. */
export function cellsIn(rects: Rect[], cells: Cell[]): Cell[] {
  return cells.filter((cell) => rects.some((x) => within(x, cell.r, cell.c)));
}

/** What Ctrl+C puts on the clipboard: each range as tab-separated rows, the
    way a spreadsheet pastes, ranges one after another. */
export function tsv(rects: Rect[], at: Map<string, Cell>): string {
  return rects
    .map((x) => {
      const lines: string[] = [];
      for (let r = x.r0; r <= x.r1; r++) {
        const row: string[] = [];
        for (let c = x.c0; c <= x.c1; c++) row.push(String(at.get(`${r},${c}`)?.v ?? ''));
        lines.push(row.join('\t'));
      }
      return lines.join('\n');
    })
    .join('\n\n');
}
