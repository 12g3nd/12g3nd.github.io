/* The hub's TRAVEL, set like a print that slips in the press. Each letter is
 * cut into thin bands. Drag the pointer across and the bands at the height it
 * crosses are pulled the way it is moving, harder the faster it goes, then
 * spring back. Behind them a second impression in the red ink shows through
 * where the paper slipped, the way a misregistered plate does.
 *
 * After the hover on GAZE at gaze.thevarsity.ca, which tears its letters into
 * alternating bands by where the pointer sits. This one answers the pointer's
 * speed rather than its position, tears only near the line it crosses, and
 * misregisters instead of glitching. */
import { useEffect, useRef } from 'react';
import './press.css';

const BANDS = 26;
// a spring per band: pull back toward zero, shed an eighth of the speed a frame
const PULL = 0.07;
const KEEP = 0.87;
const MAX_V = 34;

// a fixed tear per band, so a drag rips unevenly but the same way every time
const TEAR = Array.from({ length: BANDS }, (_, i) => 0.55 + 0.9 * (((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1));

type Letter = { el: HTMLElement; bands: HTMLElement[]; ghost: HTMLElement; pos: Float32Array; vel: Float32Array; live: boolean };

export default function PressTitle({ text, className }: { text: string; className?: string }) {
  const root = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const h = root.current;
    if (!h || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const letters: Letter[] = [...h.querySelectorAll<HTMLElement>('.press-l')].map((el) => ({
      el,
      bands: [...el.querySelectorAll<HTMLElement>('.press-l__band')],
      ghost: el.querySelector<HTMLElement>('.press-l__ghost')!,
      pos: new Float32Array(BANDS),
      vel: new Float32Array(BANDS),
      live: false,
    }));
    let raf = 0;
    let last: { x: number; t: number } | null = null;

    const settle = (L: Letter) => {
      L.live = false;
      L.pos.fill(0);
      L.vel.fill(0);
      L.el.classList.remove('is-live');
      for (const b of L.bands) { b.style.transform = ''; b.style.textShadow = ''; }
      L.ghost.style.transform = '';
      L.ghost.style.opacity = '';
    };

    const frame = () => {
      raf = 0;
      let moving = false;
      for (const L of letters) {
        if (!L.live) continue;
        let sum = 0, peak = 0, fast = 0;
        for (let i = 0; i < BANDS; i++) {
          L.vel[i] = (L.vel[i] - PULL * L.pos[i]) * KEEP;
          L.pos[i] += L.vel[i];
          const p = L.pos[i], v = L.vel[i];
          sum += p;
          peak = Math.max(peak, Math.abs(p));
          fast = Math.max(fast, Math.abs(v));
          L.bands[i].style.transform = `translateX(${p.toFixed(2)}px)`;
          // a smear trailing the band while it is still moving quickly
          L.bands[i].style.textShadow = Math.abs(v) > 0.8 ? `${(-v * 2.2).toFixed(1)}px 0 0 rgba(230, 220, 198, 0.22)` : '';
        }
        if (peak < 0.1 && fast < 0.05) { settle(L); continue; }
        const mean = sum / BANDS;
        L.ghost.style.transform = `translate(${(-mean * 0.5).toFixed(2)}px, ${(peak * 0.06).toFixed(2)}px)`;
        L.ghost.style.opacity = String(Math.min(0.9, peak / 16));
        moving = true;
      }
      if (moving) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      const t = performance.now();
      if (last) {
        const dt = Math.max(8, t - last.t);
        const vx = ((e.clientX - last.x) / dt) * 16; // px per frame at 60fps
        for (const L of letters) {
          const r = L.el.getBoundingClientRect();
          const gx = Math.exp(-(((e.clientX - (r.left + r.width / 2)) / (r.width * 0.7)) ** 2));
          if (gx < 0.04) continue;
          const py = (e.clientY - r.top) / r.height;
          for (let i = 0; i < BANDS; i++) {
            const gy = Math.exp(-((((i + 0.5) / BANDS - py) / 0.15) ** 2));
            L.vel[i] = Math.max(-MAX_V, Math.min(MAX_V, L.vel[i] + vx * 0.34 * gx * gy * TEAR[i]));
          }
          if (!L.live) { L.live = true; L.el.classList.add('is-live'); }
        }
        if (!raf) raf = requestAnimationFrame(frame);
      }
      last = { x: e.clientX, t };
    };
    const onLeave = () => { last = null; };

    h.addEventListener('pointermove', onMove);
    h.addEventListener('pointerleave', onLeave);
    return () => {
      h.removeEventListener('pointermove', onMove);
      h.removeEventListener('pointerleave', onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  const step = 100 / BANDS;
  return (
    <h1 ref={root} className={`press ${className ?? ''}`} aria-label={text}>
      {[...text].map((ch, i) => (
        <span key={i} className="press-l" aria-hidden="true">
          <span className="press-l__ghost">{ch}</span>
          <span className="press-l__main">{ch}</span>
          {Array.from({ length: BANDS }, (_, b) => (
            // each band overlaps the next by a hair so no seam shows at rest;
            // the sides are left open so serifs past the advance aren't cut
            <span key={b} className="press-l__band"
              style={{ clipPath: `inset(${(b * step).toFixed(3)}% -25% ${Math.max(0, 100 - (b + 1) * step - 0.2).toFixed(3)}% -25%)` }}>
              {ch}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}
