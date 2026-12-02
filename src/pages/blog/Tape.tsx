import { useEffect, useMemo, useRef } from 'react';
import Sstv from './Sstv';
import { BLUE, INK, PAPER, SIGNAL, nextNum, reduced, rng, stamp } from './data';
import type { Transmission } from './data';

/** A silhouette for a poster: one edge, chosen by the seed, comes apart in pixels. */
function useDissolveMask(seed: number, W = 400, H = 600) {
  return useMemo(() => {
    const C = 16, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const r = rng(seed * 9973 + 7);
    const side = seed % 4;
    const depth = 4 + Math.floor(r() * 4);
    for (let gy = 0; gy < H / C; gy++) for (let gx = 0; gx < W / C; gx++) {
      const into = side === 0 ? gx : side === 1 ? W / C - 1 - gx : side === 2 ? gy : H / C - 1 - gy;
      if (into >= depth) continue;
      if (r() > (into + 0.5) / depth) ctx.clearRect(gx * C, gy * C, C, C);
    }
    return c.toDataURL();
  }, [seed, W, H]);
}
const masked = (url: string) => ({ maskImage: `url(${url})`, WebkitMaskImage: `url(${url})` });

/** Live ink-and-paper hiss with a few stray pixels of colour. Slow, so a strip
 *  of it reads as noise rather than a strobe; one still frame under reduced motion. */
function Static() {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const W = 40, H = 100;
    c.width = W; c.height = H;
    const ctx = c.getContext('2d')!;
    const draw = () => {
      const d = ctx.createImageData(W, H);
      for (let i = 0; i < W * H; i++) {
        const v = Math.random();
        const col = v > 0.985 ? (v > 0.993 ? SIGNAL : BLUE) : v < 0.42 ? INK : PAPER;
        d.data[i * 4] = col[0]; d.data[i * 4 + 1] = col[1]; d.data[i * 4 + 2] = col[2]; d.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(d, 0, 0);
    };
    draw();
    if (reduced()) return;
    const id = window.setInterval(draw, 160);
    return () => clearInterval(id);
  }, []);
  return <canvas ref={cv} className="tx-static" aria-hidden="true" />;
}

/* The poster's own type, live HTML laid over the art rather than baked into
 * it: the number up top, the title on a paper label, and the foot strip. It
 * sits outside the dissolve mask, so the art breaks apart under it while the
 * type holds. */
function PosterType({ t }: { t: Transmission }) {
  return (
    <div className="tx-pt" aria-hidden="true">
      <span className="tx-pt__num"><span className="tx-tx">TX_</span>{t.num}</span>
      <span className="tx-pt__title"><span>{t.title}</span></span>
      <span className="tx-pt__foot"><b>$J</b><span>{stamp(t.date)}</span><b>{t.num}</b></span>
    </div>
  );
}

export function TapeCard({ t, on, scanKey, onTune, onProgress, cardRef }: {
  t: Transmission; on: boolean; scanKey: number; onTune: () => void;
  onProgress: (p: number, row: Uint8ClampedArray | null) => void;
  cardRef: (el: HTMLLIElement | null) => void;
}) {
  const mask = useDissolveMask(Number(t.num));
  // the lens: where a mouse rests, the signal comes through clean, in colour
  const lens = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--lx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--ly', `${e.clientY - r.top}px`);
  };
  return (
    <li ref={cardRef} className={`tx-card${on ? ' is-on' : ''}`} id={`tx-${t.num}`}>
      <button type="button" className="tx-card__art" onClick={onTune} onPointerMove={lens} aria-pressed={on}
        aria-label={`Tune to transmission ${t.num}: ${t.title}`} style={masked(mask)}>
        {!t.hybrid ? <span className="tx-scan"><Static /></span>
          : on ? <Sstv key={scanKey} src={t.hybrid} onProgress={onProgress} />
          : <span className="tx-scan"><img src={t.hybrid} alt="" loading="lazy" decoding="async" /></span>}
        {t.poster && <img className="tx-lens" src={t.poster} alt="" loading="lazy" decoding="async" />}
      </button>
      <PosterType t={t} />
    </li>
  );
}

/* The head of the tape: blank leader running static where the next
 * transmission will land. Newest is at the left, so the next arrival goes
 * here, ahead of everything received. It is not on the dial or in the log;
 * it has not arrived. */
export function Leader() {
  const mask = useDissolveMask(Number(nextNum), 240, 600);
  return (
    <li className="tx-leader" aria-label={`Transmission ${nextNum}: awaiting signal`}>
      <div className="tx-leader__art" style={masked(mask)}><Static /></div>
      <span className="tx-leader__num" aria-hidden="true"><span className="tx-tx">TX_</span>{nextNum}</span>
      <span className="tx-leader__msg" aria-hidden="true">Awaiting signal</span>
    </li>
  );
}
