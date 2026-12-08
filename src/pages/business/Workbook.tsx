import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { CONTACT, COVERAGE, DESK, DOORS, ME, RECORD, ROLES, TOOLS } from './data';
import { logo } from './logos';
import {
  COLS, GUTTER, HEAD_H, SHEETS, colLeft, ref, rowH, rowTop, sheetById,
  type Cell, type Pic, type Sheet, type SheetId,
} from './sheets';
import { activeOf, cellsIn, edge, isOne, one, rectOf, rectRef, tsv, within, type Pt, type Rect, type Rng } from './selection';

/* business.xlsx: one read-only workbook, every claim's source a hover away.
 * The sheets are data (sheets.ts); this draws them, moves the cursor, and
 * sets the same facts as a résumé for print. Tabs are the URL's #hash, written
 * with replaceState so switching sheets adds no history entries; no element
 * carries a sheet's name as its id, so ScrollRestoration finds nothing to
 * scroll to on a direct visit to /business#roles, which is right. */

const rem = (n: number) => `calc(var(--k) * ${n}rem)`;

function useIndex(s: Sheet) {
  return useMemo(() => {
    const at = new Map<string, Cell>();
    const owner = new Map<string, Cell>();
    for (const cell of s.cells) {
      at.set(`${cell.r},${cell.c}`, cell);
      for (let k = 0; k < (cell.span ?? 1); k++) owner.set(`${cell.r},${cell.c + k}`, cell);
    }
    const merges = s.cells.filter((cell) => (cell.span ?? 1) > 1);
    return { at, owner, merges };
  }, [s]);
}

const isOut = (h: string) => /^(https?:|mailto:)/.test(h) || h.endsWith('.pdf');

/* A plain click follows a link, as in Excel. With Shift or Ctrl held the click
   is a selection, so the browser's own Shift-click (new window) and Ctrl-click
   (new tab) are held back; and a link is not draggable, so a drag that starts
   on one selects cells instead of dragging the URL. */
const modClick = (e: MouseEvent) => { if (e.shiftKey || e.ctrlKey || e.metaKey) e.preventDefault(); };

function CellLink({ cell, children }: { cell: Cell; children: ReactNode }) {
  const h = cell.href!;
  const common = { tabIndex: -1, draggable: false, onClick: modClick };
  if (isOut(h)) {
    return (
      <a href={h} {...common} {...(h.endsWith('.pdf') ? { download: CONTACT.resumeName } : h.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>
        {children}
      </a>
    );
  }
  return <Link to={h} {...common}>{children}</Link>;
}

function Chart({ pic }: { pic: Extract<Pic, { kind: 'chart' }> }) {
  const max = Math.max(...pic.bars.map((b) => b.n));
  const W = 320, H = 170, bw = W / pic.bars.length;
  return (
    <svg viewBox={`0 0 ${W} ${H + 26}`} role="img" aria-label={pic.caption}>
      {[0, 0.5, 1].map((t) => <line key={t} x1={0} x2={W} y1={H - t * (H - 18)} y2={H - t * (H - 18)} className="gl" />)}
      {pic.bars.map((b, i) => {
        const h = (b.n / max) * (H - 18);
        return (
          <g key={b.label}>
            <rect x={i * bw + bw * 0.18} y={H - h} width={bw * 0.64} height={h} className={i === pic.bars.length - 1 ? 'hot' : ''} />
            <text x={i * bw + bw / 2} y={H - h - 5} className="v">{b.n || ''}</text>
            <text x={i * bw + bw / 2} y={H + 18} className="x">{b.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function PicBody({ pic }: { pic: Pic }) {
  if (pic.kind === 'chart') return <><Chart pic={pic} /><figcaption>{pic.caption}</figcaption></>;
  const inner = pic.kind === 'shot'
    ? <img src={pic.src} alt={pic.alt} loading="lazy" />
    : <span className="wb-textbox"><b>{pic.title}</b><span>{pic.sub}</span></span>;
  return (
    <>
      {pic.href ? <a href={pic.href} target="_blank" rel="noreferrer">{inner}</a> : inner}
      <figcaption>{pic.caption}</figcaption>
    </>
  );
}

/* Excel's sparkline: the series drawn small inside its cell, last point marked. */
function Spark({ values }: { values: number[] }) {
  const W = 100, H = 24, lo = Math.min(...values), hi = Math.max(...values);
  const pt = (v: number, i: number) => `${(i / (values.length - 1)) * W},${H - 3 - ((v - lo) / (hi - lo || 1)) * (H - 6)}`;
  const last = pt(values[values.length - 1], values.length - 1).split(',');
  return (
    <svg className="wb-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <polyline points={values.map(pt).join(' ')} vectorEffect="non-scaling-stroke" />
      {/* A zero-length line with a round cap: a dot that stays round in an
          SVG stretched to its cell, which a <circle> would not. */}
      <polyline className="end" points={`${last[0]},${last[1]} ${last[0]},${last[1]}`} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

type Drag = 'cell' | 'col' | 'row' | null;
type Box = { l: number; t: number; w: number; h: number };

function Grid({ s, ranges, copied, onCell, onCol, onRow, onAll, onOver, onPeek, onTab, kbd, zoomed }: {
  s: Sheet; ranges: Rng[]; copied: Rect[] | null; kbd: { current: boolean }; zoomed: number;
  onCell: (p: Pt, e: MouseEvent) => void; onCol: (c: number, e: MouseEvent) => void; onRow: (r: number, e: MouseEvent) => void;
  onAll: () => void; onOver: (p: Pt, drag: Drag) => void; onPeek: (c: Cell | null) => void; onTab: (id: SheetId) => void;
}) {
  const { at, owner, merges } = useIndex(s);
  const [hover, setHover] = useState<Cell | null>(null);
  const rows = Array.from({ length: s.rows }, (_, i) => i + 1);
  const rects = ranges.map((g) => rectOf(g, merges));
  const active = activeOf(ranges);
  const activeCell = owner.get(`${active.r},${active.c}`);
  const noteCell = hover?.note ? hover : activeCell?.note ? activeCell : null;
  const colOn = (c: number) => rects.some((x) => c >= x.c0 && c <= x.c1);
  const rowOn = (r: number) => rects.some((x) => r >= x.r0 && r <= x.r1);

  /* The ranges, the active cell and the comment are placed from the cells
     themselves, because a row of wrapped text may grow past its height. */
  const gridRef = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [ants, setAnts] = useState<Box[]>([]);
  const [act, setAct] = useState<Box | null>(null);
  const [noteAt, setNoteAt] = useState<{ l: number; t: number } | null>(null);
  const [size, setSize] = useState(0);
  useEffect(() => { const f = () => setSize((n) => n + 1); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const el = (r: number, c: number) => {
    const o = owner.get(`${r},${c}`);
    return gridRef.current?.querySelector<HTMLElement>(`[data-rc="${o ? `${o.r},${o.c}` : `${r},${c}`}"]`) ?? null;
  };
  const boxOf = (x: Rect): Box | null => {
    const a = el(x.r0, x.c0), b = el(x.r1, x.c1);
    if (!a || !b) return null;
    const l = Math.min(a.offsetLeft, b.offsetLeft), t = Math.min(a.offsetTop, b.offsetTop);
    return { l, t, w: Math.max(a.offsetLeft + a.offsetWidth, b.offsetLeft + b.offsetWidth) - l, h: Math.max(a.offsetTop + a.offsetHeight, b.offsetTop + b.offsetHeight) - t };
  };
  const sig = rects.map((x) => `${x.r0},${x.c0},${x.r1},${x.c1}`).join('|');
  const antSig = copied?.map((x) => `${x.r0},${x.c0},${x.r1},${x.c1}`).join('|') ?? '';
  const last = ranges[ranges.length - 1].b;
  useLayoutEffect(() => {
    setBoxes(rects.map(boxOf).filter((b): b is Box => !!b));
    setAnts((copied ?? []).map(boxOf).filter((b): b is Box => !!b));
    const a = el(active.r, active.c);
    setAct(a ? { l: a.offsetLeft, t: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight } : null);
    const n = noteCell && el(noteCell.r, noteCell.c);
    setNoteAt(n ? { l: n.offsetLeft + n.offsetWidth + 6, t: n.offsetTop - 3 } : null);
    /* Only a key moves the view: a click is already on screen, and the cursor
       walking to the work on load must not scroll the page under a reader. */
    if (kbd.current) { kbd.current = false; el(last.r, last.c)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, antSig, active.r, active.c, last.r, last.c, noteCell, size, s, zoomed]);

  const style: CSSProperties = {
    gridTemplateColumns: [GUTTER, ...s.cols].map(rem).join(' '),
    gridTemplateRows: [rem(HEAD_H), ...rows.map((r) => `minmax(${rem(rowH(s, r))}, auto)`)].join(' '),
  };
  const many = rects.length > 1 || !isOne(rects[0], merges);

  return (
    <div className={`wb-grid${many ? ' is-spread' : ''}${rects.length > 1 ? ' is-multi' : ''}`} ref={gridRef} style={style} role="grid" aria-label={`${s.name} sheet`} aria-rowcount={s.rows} aria-multiselectable="true">
      <span className="wb-corner" title="Select all" onMouseDown={(e) => { e.preventDefault(); onAll(); }} />
      {s.cols.map((_, i) => (
        <span key={i} className={`wb-ch${colOn(i) ? ' on' : ''}`} style={{ gridColumn: i + 2 }}
          onMouseDown={(e) => onCol(i, e)} onMouseEnter={() => onOver({ r: s.rows, c: i }, 'col')}>{COLS[i]}</span>
      ))}
      {rows.map((r) => (
        <div key={r} className="wb-row" role="row" style={{ display: 'contents' }}>
          <span className={`wb-rh${rowOn(r) ? ' on' : ''}`} style={{ gridRow: r + 1 }}
            onMouseDown={(e) => onRow(r, e)} onMouseEnter={() => onOver({ r, c: s.cols.length - 1 }, 'row')}>{r}</span>
          {s.cols.map((_, c) => {
            const k = `${r},${c}`;
            const cell = at.get(k);
            if (!cell && owner.has(k)) return null;
            const cls = `wb-cell ${(cell?.cls ?? '').split(' ').filter(Boolean).map((x) => `c-${x}`).join(' ')}${cell?.note ? ' has-note' : ''}${cell?.slot ? ' is-slot' : ''}${cell?.href || cell?.tab ? ' is-link' : ''}${cell?.bar !== undefined ? ' has-bar' : ''}`;
            return (
              <span key={k} data-rc={k} role="gridcell" aria-selected={rects.some((x) => within(x, r, c))} className={cls}
                style={{ gridRow: r + 1, gridColumn: `${c + 2} / span ${cell?.span ?? 1}`, ...(cell?.bar !== undefined ? { '--bar': `${Math.max(0, Math.min(1, cell.bar)) * 100}%` } : {}) } as CSSProperties}
                onMouseDown={(e) => onCell({ r, c }, e)}
                onClick={(e) => { if (cell?.tab && !e.shiftKey && !e.ctrlKey && !e.metaKey && !many) onTab(cell.tab); }}
                onMouseEnter={() => { setHover(cell ?? null); onPeek(cell ?? null); onOver({ r, c }, 'cell'); }}
                onMouseLeave={() => { setHover(null); onPeek(null); }}>
                {cell?.logo && logo(cell.logo.key) && <img className={`wb-logo${cell.logo.dark ? ' dark' : ''}`} src={logo(cell.logo.key)!} alt="" draggable={false} />}
                {cell?.spark ? <Spark values={cell.spark} />
                  : cell?.cls?.includes('wrap') ? <span className="wb-txt">{cell.v}</span>
                  : cell?.href ? <CellLink cell={cell}>{cell.v}</CellLink> : cell?.v}
              </span>
            );
          })}
        </div>
      ))}
      {boxes.map((b, i) => <span key={i} className="wb-sel" aria-hidden="true" style={{ left: b.l, top: b.t, width: b.w, height: b.h }} />)}
      {many && act && <span className="wb-act" aria-hidden="true" style={{ left: act.l, top: act.t, width: act.w, height: act.h }} />}
      {ants.map((b, i) => <span key={i} className="wb-ants" aria-hidden="true" style={{ left: b.l, top: b.t, width: b.w, height: b.h }} />)}
      {noteCell && noteAt && (
        <span className={`wb-note${noteCell.slot ? ' slot' : ''}`} role="note" style={{ left: noteAt.l, top: noteAt.t }}>
          <b>{noteCell.slot ? 'Empty comment' : `${ME.name}:`}</b>{noteCell.note}
        </span>
      )}
      {s.pics.map((p, i) => (
        <figure key={i} className={`wb-pic wb-pic--${p.kind}`} style={{
          left: rem(colLeft(s, p.c) + 0.4), top: rem(rowTop(s, p.r) + 0.3), width: rem(p.w),
        } as CSSProperties}>
          <PicBody pic={p} />
        </figure>
      ))}
    </div>
  );
}

/* What Ctrl+P gives: the same facts, set as a one-page résumé. */
function PrintResume() {
  return (
    <article className="wb-print">
      <header><h1>{ME.name}</h1><p>{CONTACT.email}  |  linkedin.com/in/srihithjarabana  |  github.com/12g3nd  |  Toronto</p></header>
      <h2>Education</h2>
      <p><b>Rotman Commerce, University of Toronto</b>, BCom, expected May 2029. {ME.degree.split('. ')[1]}</p>
      <h2>Experience</h2>
      {ROLES.map((r) => <div key={r.role}><p className="ln"><b>{r.org}</b>, {r.role}<span>{r.period}</span></p><p>{r.note}</p></div>)}
      <h2>Coverage</h2>
      {COVERAGE.map((c) => <div key={c.key}><p className="ln"><b>{c.title}</b>, {c.where}<span>{c.date}</span></p><p>{c.note} {c.links[0].href}</p></div>)}
      <h2>Record</h2>
      <p>{RECORD.map((r) => `${r.item} (${r.year})`).join('; ')}.</p>
      <h2>Desk and tools</h2>
      <p>{DESK.join('; ')}.</p>
      <p><b>Finance:</b> {TOOLS.finance.join(', ')}. <b>Code:</b> {TOOLS.code.join(', ')}.</p>
      <p><b>Interests:</b> {DOORS.map((d) => d.word).join(', ')}.</p>
    </article>
  );
}

/* Pinch zooms the sheet rather than the page, as it does in a spreadsheet app
 * on a phone. The fingers set --z on the scroller, which workbook.css folds
 * into every length the grid is built from, so the grid is laid out again at
 * the new size, with real scroll extents and sticky headers that still stick.
 * The scroll is moved so the point between the fingers stays under them, and
 * the zoom holds across sheets. The cursor and the comments hide while the
 * fingers are down and are measured again by `settled` once they lift. */
const ZOOM = { min: 0.5, max: 2 };

function usePinchZoom(scroller: RefObject<HTMLDivElement | null>, settled: () => void) {
  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    let z = 1;
    let pinch: { d: number; z: number; x: number; y: number } | null = null;
    const span = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const mid = (t: TouchList) => {
      const r = sc.getBoundingClientRect();
      return { x: (t[0].clientX + t[1].clientX) / 2 - r.left, y: (t[0].clientY + t[1].clientY) / 2 - r.top };
    };
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      const m = mid(e.touches);
      pinch = { d: Math.max(1, span(e.touches)), z, x: (sc.scrollLeft + m.x) / z, y: (sc.scrollTop + m.y) / z };
      sc.classList.add('is-pinching');
    };
    const move = (e: TouchEvent) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      z = Math.min(ZOOM.max, Math.max(ZOOM.min, (pinch.z * span(e.touches)) / pinch.d));
      sc.style.setProperty('--z', String(z));
      const m = mid(e.touches);
      sc.scrollLeft = pinch.x * z - m.x;
      sc.scrollTop = pinch.y * z - m.y;
    };
    const end = (e: TouchEvent) => {
      if (!pinch || e.touches.length >= 2) return;
      pinch = null;
      sc.classList.remove('is-pinching');
      settled();
    };
    // Safari's own pinch arrives as gesture events; refused here, it leaves the page alone.
    const hold = (e: Event) => e.preventDefault();
    sc.addEventListener('touchstart', start, { passive: true });
    sc.addEventListener('touchmove', move, { passive: false });
    sc.addEventListener('touchend', end);
    sc.addEventListener('touchcancel', end);
    sc.addEventListener('gesturestart', hold);
    sc.addEventListener('gesturechange', hold);
    return () => {
      sc.removeEventListener('touchstart', start);
      sc.removeEventListener('touchmove', move);
      sc.removeEventListener('touchend', end);
      sc.removeEventListener('touchcancel', end);
      sc.removeEventListener('gesturestart', hold);
      sc.removeEventListener('gesturechange', hold);
    };
  }, [scroller, settled]);
}

const A1: Pt = { r: 1, c: 0 };
const startOf = (s: Sheet): Pt => ({ r: s.start[0], c: s.start[1] });
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

export default function Workbook() {
  const initial = location.hash.slice(1) as SheetId;
  const [id, setId] = useState<SheetId>(SHEETS.some((x) => x.id === initial) ? initial : 'overview');
  const s = sheetById(id);
  const [still] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  /* Under reduced motion the cursor starts on the work instead of walking to
     it. That is also the state the screenshot harness photographs, with its
     clock paused, so it must not wait on a timer. */
  const [ranges, setRanges] = useState<Rng[]>(() => [one(still ? startOf(s) : A1)]);
  const [copied, setCopied] = useState<Rect[] | null>(null);
  const [peek, setPeek] = useState<Cell | null>(null);
  const { at, owner, merges } = useIndex(s);
  const gridRef = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed] = useState(0);
  usePinchZoom(gridRef, useCallback(() => setZoomed((n) => n + 1), []));
  const drag = useRef<Drag>(null);
  const kbd = useRef(false);

  /* The one authored moment: the cursor walks from A1 to the work. */
  useEffect(() => {
    if (still) return;
    const t = setTimeout(() => setRanges([one(startOf(s))]), 650);
    return () => clearTimeout(t);
  }, [s, still]);

  useEffect(() => {
    const up = () => { drag.current = null; };
    addEventListener('mouseup', up);
    return () => removeEventListener('mouseup', up);
  }, []);

  const reset = (next: SheetId) => {
    setId(next); setPeek(null); setCopied(null);
    setRanges([one(still ? startOf(sheetById(next)) : A1)]);
  };
  const open = (next: SheetId) => {
    reset(next);
    history.replaceState(null, '', next === 'overview' ? location.pathname + location.search : `#${next}`);
    gridRef.current?.scrollTo({ top: 0, left: 0 });
  };

  /* A hash typed into the address bar, or back to an entry another page made,
     is a same-document navigation: nothing remounts, so follow it here. */
  useEffect(() => {
    const follow = () => {
      const next = location.hash.slice(1) || 'overview';
      if (SHEETS.some((x) => x.id === next)) reset(next as SheetId);
    };
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);

  /* A point inside a merged cell means the merged cell. */
  const snap = (p: Pt): Pt => { const o = owner.get(`${p.r},${p.c}`); return o ? { r: o.r, c: o.c } : p; };
  const extend = (b: Pt) => setRanges((rs) => [...rs.slice(0, -1), { a: rs[rs.length - 1].a, b }]);
  const begin = (g: Rng, e: MouseEvent, kind: Drag) => {
    if (e.button !== 0) return;
    if (e.shiftKey || e.ctrlKey || e.metaKey) e.preventDefault();
    gridRef.current?.focus({ preventScroll: true });
    setCopied(null);
    if (e.shiftKey) extend(g.b);
    else if (e.ctrlKey || e.metaKey) setRanges((rs) => [...rs, g]);
    else setRanges([g]);
    drag.current = kind;
  };
  const lastRow = s.rows, lastCol = s.cols.length - 1;
  const onCell = (p: Pt, e: MouseEvent) => begin(one(snap(p)), e, 'cell');
  const onCol = (c: number, e: MouseEvent) => begin({ a: { r: 1, c }, b: { r: lastRow, c } }, e, 'col');
  const onRow = (r: number, e: MouseEvent) => begin({ a: { r, c: 0 }, b: { r, c: lastCol } }, e, 'row');
  const onAll = () => { setCopied(null); setRanges([{ a: A1, b: { r: lastRow, c: lastCol } }]); };
  const onOver = (p: Pt, kind: Drag) => {
    if (!drag.current) return;
    // A drag that started on a header keeps whole columns (or rows) as it
    // crosses into the cells, as it does in Excel.
    if (drag.current === 'col') extend({ r: lastRow, c: p.c });
    else if (drag.current === 'row') extend({ r: p.r, c: lastCol });
    else if (kind === 'cell') extend(p);
  };

  const rects = ranges.map((g) => rectOf(g, merges));
  const active = activeOf(ranges);
  const cur = owner.get(`${active.r},${active.c}`);
  const shown = peek ?? cur;
  const formula = shown ? shown.f ?? String(shown.v) : '';
  const spread = rects.length > 1 || !isOne(rects[0], merges);
  const nameBox = rects.length === 1 && spread ? rectRef(rects[0]) : ref(active.r, active.c);

  /* The status bar does what Excel's does: once more than one cell is
     selected, the count of filled ones, and the sum and average of any
     numbers among them. */
  const picked = cellsIn(rects, s.cells).filter((c) => c.v !== '');
  const nums = picked.map((c) => c.n ?? c.v).filter((v): v is number => typeof v === 'number');
  const status = copied
    ? 'Copied. Paste it anywhere.'
    : spread
      ? [nums.length ? `Average: ${fmt(nums.reduce((a, b) => a + b, 0) / nums.length)}` : '', `Count: ${picked.length}`, nums.length ? `Sum: ${fmt(nums.reduce((a, b) => a + b, 0))}` : ''].filter(Boolean).join('     ')
      : 'Ready';

  const copy = () => {
    navigator.clipboard?.writeText(tsv(rects, at)).then(() => setCopied(rects), () => {});
  };

  const filled = (p: Pt) => { const o = owner.get(`${p.r},${p.c}`); return !!o && o.v !== ''; };
  const usedEnd = (): Pt => ({ r: Math.max(...s.cells.map((c) => c.r)), c: Math.max(...s.cells.map((c) => c.c + (c.span ?? 1) - 1)) });

  const key = (e: KeyboardEvent) => {
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (mod && k === 'a') { e.preventDefault(); onAll(); return; }
    if (mod && k === 'c') { e.preventDefault(); copy(); return; }
    if (k === 'Escape') { setCopied(null); return; }
    if (k === 'Enter' && cur) {
      if (cur.tab) open(cur.tab);
      else if (cur.href) (gridRef.current?.querySelector(`[data-rc="${cur.r},${cur.c}"] a`) as HTMLElement | null)?.click();
      e.preventDefault(); return;
    }

    const last = ranges[ranges.length - 1];
    const from = e.shiftKey && k !== 'Tab' ? last.b : active;
    const d: Record<string, [number, number]> = {
      ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Tab: [0, e.shiftKey ? -1 : 1],
      PageUp: [-10, 0], PageDown: [10, 0],
    };
    let to: Pt | null = null;
    if (k === 'Home') to = mod ? A1 : { r: from.r, c: 0 };
    else if (k === 'End' && mod) to = usedEnd();
    else if (d[k]) {
      const step = d[k];
      if (mod && k.startsWith('Arrow')) to = edge(from, step, filled, s);
      else {
        // Moving right out of a merged cell lands past all of it.
        const o = owner.get(`${from.r},${from.c}`);
        to = { r: from.r + step[0], c: step[1] > 0 && o && !(e.shiftKey && k !== 'Tab') ? o.c + (o.span ?? 1) : from.c + step[1] };
      }
    }
    if (!to) return;
    e.preventDefault();
    to = { r: Math.max(1, Math.min(lastRow, to.r)), c: Math.max(0, Math.min(lastCol, to.c)) };
    kbd.current = true;
    setCopied(null);
    if (e.shiftKey && k !== 'Tab') extend(to);
    else setRanges([one(snap(to))]);
  };

  return (
    <div className="wb">
      <div className="wb-bar">
        <b>business.xlsx</b>
        <nav className="wb-contact" aria-label="Résumé">
          <a className="rz" href={CONTACT.resume} download={CONTACT.resumeName}>Résumé (PDF)</a>
        </nav>
      </div>
      <div className="wb-fx">
        <span className="nm" aria-label="Selected cells">{nameBox}</span>
        <i aria-hidden="true">fx</i>
        <code aria-live="polite">{formula}</code>
      </div>
      <div className="wb-scroll" ref={gridRef} tabIndex={0} onKeyDown={key}
        aria-label="Arrow keys move between cells. Shift extends the selection, Ctrl jumps to the edge of the data, Ctrl+C copies, Enter opens a link.">
        <Grid key={s.id} s={s} ranges={ranges} copied={copied} kbd={kbd} onCell={onCell} onCol={onCol} onRow={onRow} onAll={onAll} onOver={onOver} onPeek={setPeek} onTab={open} zoomed={zoomed} />
      </div>
      <div className="wb-pics-phone">
        {s.pics.map((p, i) => <figure key={i} className={`wb-pic wb-pic--${p.kind}`}><PicBody pic={p} /></figure>)}
      </div>
      <div className="wb-tabs" role="tablist" aria-label="Sheets">
        {SHEETS.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === id} className={x.id === id ? 'on' : ''} onClick={() => open(x.id)}>{x.name}</button>
        ))}
        <span className="wb-status" aria-live="polite">{status}</span>
      </div>
      <PrintResume />
    </div>
  );
}
