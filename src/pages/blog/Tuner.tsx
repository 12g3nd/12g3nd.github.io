import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DAY, INK, MONTHS, PAPER, SIGNAL, newest, oldest, rng, time, transmissions } from './data';

/** What the page hands the waterfall: one arriving line, or a whole poster at once. */
/** What the page hands the waterfall while a poster scans in: one line at a time. */
export interface Painter {
  row: (row: Uint8ClampedArray) => void;
}

const FALL_H = 44;
/* The waterfall's noise is seeded, not Math.random: a still trace (reduced
 * motion, and so the screenshot harness) must come out the same on every load. */
const SEED = 4412;
const CARRIER = [150, 138, 118];

/**
 * The tuning dial: a scale of weeks and months with every transmission set at
 * the real date it arrived, newest at the left. A hundred transmissions crowd
 * nothing; they only sit closer together, and the month labels thin out.
 *
 * Under it, the waterfall, the way a receiver's sits under its frequency
 * scale. Every line is the noise floor and a faint carrier at each station
 * that has ever transmitted; at the needle it draws the poster that is
 * arriving now, line by line, in paper, signal and ink.
 */
export default function Dial({ sel, onTune, painter, still }: {
  sel: string;
  onTune: (num: string) => void;
  painter: React.MutableRefObject<Painter | null>;
  /** under reduced motion, nothing scans: the poster whose whole trace to draw at once */
  still?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const fall = useRef<HTMLCanvasElement>(null);
  const stillImg = useRef<HTMLImageElement | null>(null);
  const [w, setW] = useState(1000);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pad = 28, H = 70;
  const x = useCallback((t: number) => pad + ((newest - t) / Math.max(DAY, newest - oldest)) * (w - pad * 2), [w]);
  const months = useMemo(() => {
    const out: { t: number; label: string }[] = [];
    const d = new Date(oldest); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1);
    while (d.getTime() <= newest) {
      out.push({ t: d.getTime(), label: d.getUTCMonth() === 0 ? String(d.getUTCFullYear()) : MONTHS[d.getUTCMonth()] });
      d.setUTCMonth(d.getUTCMonth() + 1);
    }
    return out;
  }, []);
  const weeks = useMemo(() => {
    const out: number[] = [];
    for (let t = newest; t >= oldest; t -= 7 * DAY) out.push(t);
    return out;
  }, []);
  // labels stay readable however long the archive gets: every nth month
  const monthGap = (w - pad * 2) / Math.max(1, (newest - oldest) / (30.4 * DAY));
  const labelEvery = Math.max(1, Math.ceil(38 / monthGap));
  const idx = transmissions.findIndex((t) => t.num === sel);
  const cur = transmissions[idx] ?? transmissions[0];
  const nx = x(time(cur.date));
  // the waterfall reads the needle from a ref, so tuning moves the signal
  // without wiping the history already drawn
  const needle = useRef(nx);
  useEffect(() => { needle.current = nx; }, [nx]);

  useEffect(() => {
    const c = fall.current;
    if (!c) return;
    const W = Math.max(1, Math.round(w));
    // a resize clears a canvas; carry what was already drawn across it
    const had = c.width > 1 && c.height === FALL_H;
    const prev = document.createElement('canvas');
    if (had) { prev.width = c.width; prev.height = c.height; prev.getContext('2d')!.drawImage(c, 0, 0); }
    c.width = W; c.height = FALL_H;
    const ctx = c.getContext('2d')!;
    const stations = transmissions.map((t) => Math.round(x(time(t.date))));
    const band = Math.round(Math.min(110, Math.max(40, W * 0.08)));
    let rand = rng(SEED);
    let pending: HTMLImageElement | null = null;
    const line = (row: Uint8ClampedArray | null) => {
      ctx.drawImage(c, 0, 0, W, FALL_H - 2, 0, 2, W, FALL_H - 2);
      const img = ctx.createImageData(W, 2);
      const srcW = row ? row.length / 4 : 0, left = Math.round(needle.current - band / 2);
      for (let px = 0; px < W; px++) {
        let col = rand() < 0.05 ? INK : PAPER;
        if (stations.some((s) => Math.abs(px - s) < 1) && rand() < 0.55) col = CARRIER;
        if (row && px >= left && px < left + band) {
          const k = Math.floor(((px - left) / band) * srcW) * 4;
          const v = 1 - (0.3 * row[k] + 0.59 * row[k + 1] + 0.11 * row[k + 2]) / 255 + (rand() - 0.5) * 0.3;
          col = v > 0.62 ? INK : v > 0.36 ? SIGNAL : PAPER;
        }
        for (const yy of [0, 1]) {
          const o = (yy * W + px) * 4;
          img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    };
    // A whole poster's trace in one go, for reduced motion, where nothing
    // scans. Drawn from scratch, a fresh noise floor that covers the whole
    // canvas and then the trace, from a restarted seed: so its pixels depend
    // only on the width and the poster, never on what was drawn before.
    //
    // Drawn by the dial itself whenever it sets up, not requested by the page:
    // a request could arrive before the dial had set up, and then nothing drew
    // it. And once the poster has loaded it is kept, so a later resize redraws
    // the trace in the same frame instead of waiting on a load: a full-page
    // screenshot resizes the viewport, and was catching the noise floor alone.
    const paintStill = (im: HTMLImageElement) => {
      const t = document.createElement('canvas');
      t.width = band; t.height = FALL_H / 2;
      const tc = t.getContext('2d', { willReadFrequently: true })!;
      tc.drawImage(im, 0, 0, band, FALL_H / 2);
      rand = rng(SEED + 1);
      for (let y = 0; y < FALL_H / 2; y++) line(null);
      for (let y = 0; y < FALL_H / 2; y++) line(tc.getImageData(0, y, band, 1).data);
    };
    const drawStill = (src: string) => {
      const kept = stillImg.current;
      if (kept && kept.dataset.src === src && kept.complete && kept.naturalWidth) { paintStill(kept); return; }
      const im = new Image();
      im.dataset.src = src;
      pending = im;
      // marked until it paints, so the screenshot harness waits for it
      // (data-pending, see scripts/visual.mjs)
      c.dataset.pending = '';
      im.onerror = () => { delete c.dataset.pending; };
      im.onload = () => {
        stillImg.current = im;
        paintStill(im);
        delete c.dataset.pending;
      };
      im.src = src;
    };
    if (had) ctx.drawImage(prev, 0, 0, W, FALL_H);
    else for (let y = 0; y < FALL_H / 2; y++) line(null);
    painter.current = { row: line };
    if (still) drawStill(still);
    // a trace still loading for the old width must not paint over the new one
    return () => {
      painter.current = null;
      if (pending) { pending.onload = null; pending.onerror = null; }
      delete c.dataset.pending;
    };
  }, [w, x, painter, still]);

  const pickAt = (clientX: number) => {
    const r = wrap.current!.getBoundingClientRect();
    const px = clientX - r.left;
    let best = transmissions[0], bd = Infinity;
    for (const t of transmissions) { const d = Math.abs(x(time(t.date)) - px); if (d < bd) { bd = d; best = t; } }
    onTune(best.num);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0;
    if (e.key === 'Home') { e.preventDefault(); onTune(transmissions[0].num); }
    else if (e.key === 'End') { e.preventDefault(); onTune(transmissions[transmissions.length - 1].num); }
    else if (step) { e.preventDefault(); onTune(transmissions[Math.min(transmissions.length - 1, Math.max(0, idx + step))].num); }
  };

  return (
    <div ref={wrap} className="tx-dial" role="slider" tabIndex={0}
      aria-label="Tuning dial, newest at the left" aria-valuemin={1} aria-valuemax={transmissions.length}
      aria-valuenow={transmissions.length - idx} aria-valuetext={`Transmission ${cur.num}: ${cur.title}`}
      onKeyDown={onKey}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pickAt(e.clientX); }}
      onPointerMove={(e) => { if (e.buttons) pickAt(e.clientX); }}>
      <svg width={w} height={H} aria-hidden="true">
        {weeks.map((t) => <line key={t} x1={x(t)} x2={x(t)} y1={44} y2={50} className="tx-tick" />)}
        {months.map((m, i) => (
          <g key={m.t}>
            <line x1={x(m.t)} x2={x(m.t)} y1={38} y2={50} className="tx-tick tx-tick--major" />
            {i % labelEvery === 0 && <text x={x(m.t) + 4} y={64} className="tx-month">{m.label}</text>}
          </g>
        ))}
        <line x1={pad} x2={w - pad} y1={50} y2={50} className="tx-tick" />
        {transmissions.map((t) => {
          const sx = x(time(t.date));
          return <rect key={t.num} x={sx - 4} y={24} width={8} height={8} className={`tx-station${t.num === sel ? ' is-on' : ''}`} />;
        })}
        <g className="tx-needle" style={{ transform: `translateX(${nx}px)` }}>
          <line x1={0} x2={0} y1={2} y2={H} />
          <rect x={-17} y={0} width={34} height={20} />
          <text x={0} y={14} textAnchor="middle">{cur.num}</text>
        </g>
      </svg>
      <div className="tx-fall">
        <canvas ref={fall} aria-hidden="true" />
        <span className="tx-fall__needle" style={{ transform: `translateX(${nx}px)` }} />
      </div>
    </div>
  );
}
