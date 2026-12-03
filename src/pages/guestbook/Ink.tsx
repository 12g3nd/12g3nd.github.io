import { useCallback, useEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import type { StrokePoint } from '../../types/guestbook';
import type { Pen } from './yearbook';
import { reduced } from './yearbook';

/* One signature: drawn on the board, or replayed from the stored strokes in
 * the pen picked for that entry. The strokes are never altered, only re-inked. */

const WIDTH: Record<Pen, number> = { ballpoint: 1.5, gel: 2.3 };

function paint(ctx: CanvasRenderingContext2D, strokes: StrokePoint[][], shown: number, pen: Pen, color: string, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = WIDTH[pen];
  let remaining = shown;
  for (const stroke of strokes) {
    if (remaining <= 0) break;
    const n = Math.min(remaining, stroke.length);
    remaining -= stroke.length;
    if (n === 1) {
      // A lone tap reads as a dot rather than a zero-length line.
      ctx.beginPath();
      ctx.arc(stroke[0].x * w, stroke[0].y * h, WIDTH[pen] / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(stroke[0].x * w, stroke[0].y * h);
    for (let i = 1; i < n; i++) ctx.lineTo(stroke[i].x * w, stroke[i].y * h);
    ctx.stroke();
  }
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const MS_PER_POINT = 8;

export default function Ink({
  mode,
  strokes,
  onChange,
  pen,
  color,
  width,
  height,
  className,
  actions,
}: {
  mode: 'replay' | 'draw';
  strokes?: StrokePoint[][];
  onChange?: (s: StrokePoint[][]) => void;
  pen: Pen;
  color: string;
  width: number;
  height: number;
  className?: string;
  /** Draw mode: sits in the row after Clear, on the board's bottom edge. */
  actions?: ReactNode;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const drawn = useRef<StrokePoint[][]>([]);
  const cur = useRef<StrokePoint[] | null>(null);
  const raf = useRef(0);

  const setup = useCallback(() => {
    const c = ref.current;
    if (!c) return null;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const ctx = c.getContext('2d');
    ctx?.scale(dpr, dpr);
    return ctx;
  }, [width, height]);

  const repaint = useCallback(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const all = cur.current ? [...drawn.current, cur.current] : drawn.current;
    paint(ctx, all, Infinity, pen, color, width, height);
  }, [pen, color, width, height]);

  // Resizing the board resets the backing store; repaint what was drawn.
  useEffect(() => {
    if (mode !== 'draw') return;
    setup();
    repaint();
  }, [mode, setup, repaint]);

  const pt = (e: ReactPointerEvent<HTMLCanvasElement>): StrokePoint => {
    const r = ref.current!.getBoundingClientRect();
    return { x: clamp01((e.clientX - r.left) / r.width), y: clamp01((e.clientY - r.top) / r.height) };
  };
  const down = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'draw') return;
    e.preventDefault();
    cur.current = [pt(e)];
    try {
      ref.current?.setPointerCapture(e.pointerId);
    } catch {
      // A pointer the browser no longer tracks; drawing still works uncaptured.
    }
    repaint();
  };
  const move = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'draw' || !cur.current) return;
    cur.current.push(pt(e));
    repaint();
  };
  const up = () => {
    if (mode !== 'draw' || !cur.current) return;
    drawn.current = [...drawn.current, cur.current];
    cur.current = null;
    repaint();
    onChange?.(drawn.current.map((s) => s.map((p) => ({ ...p }))));
  };
  const clear = () => {
    drawn.current = [];
    cur.current = null;
    repaint();
    onChange?.([]);
  };

  // Replay: once, as it scrolls into view. Under reduced motion it is simply
  // there, finished, which is also what the screenshot harness photographs.
  useEffect(() => {
    if (mode !== 'replay') return;
    const c = ref.current;
    const all = strokes ?? [];
    const total = all.reduce((s, x) => s + x.length, 0);
    if (!c || total === 0) return;
    // Reduced motion: no replay to save for later, so paint it now rather than
    // waiting to be scrolled to. A full-page capture never scrolls, and every
    // signature below the fold would otherwise be photographed blank.
    if (reduced()) {
      const ctx = setup();
      if (ctx) paint(ctx, all, total, pen, color, width, height);
      return;
    }
    const run = () => {
      const ctx = setup();
      if (!ctx) return;
      const t0 = performance.now();
      const frame = () => {
        const shown = Math.min(total, Math.floor((performance.now() - t0) / MS_PER_POINT) + 1);
        paint(ctx, all, shown, pen, color, width, height);
        if (shown < total) raf.current = requestAnimationFrame(frame);
      };
      raf.current = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(
      (es, o) => {
        if (es.some((e) => e.isIntersecting)) {
          run();
          o.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(c);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf.current);
    };
  }, [mode, strokes, pen, color, width, height, setup]);

  return (
    <span className={`yb-ink ${className ?? ''}`} style={{ width, height }}>
      <canvas
        ref={ref}
        style={{ width, height, touchAction: mode === 'draw' ? 'none' : undefined }}
        role="img"
        aria-label={mode === 'draw' ? 'Signature drawing area' : 'Visitor signature'}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      {mode === 'draw' && (
        <span className="yb-clear-row">
          <button type="button" className="yb-clear" onClick={clear}>
            Clear
          </button>
          {actions}
        </span>
      )}
    </span>
  );
}
