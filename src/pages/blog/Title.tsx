import { useEffect, useLayoutEffect, useRef } from 'react';
import { reduced } from './data';

/* The page title, in Rubik Glitch, with interference: sixteen horizontal
 * slices of the word that tear sideways, and two copies in the page's two
 * colours that split apart behind it. It happens where the pointer crosses
 * the word, and now and then on its own, the way a weak signal drops out.
 * Never under reduced motion. The real heading is the plain word; every
 * copy is aria-hidden. */

const SLICES = 16;
const WORD = 'Transmissions';

type Span = HTMLSpanElement | null;
interface Rig {
  energy: { current: number };
  raf: { current: number };
  slices: { current: Span[] };
  ghosts: { current: Span[] };
  base: { current: Span };
}

/** one frame of the interference decaying; reschedules itself until quiet */
function settle(rig: Rig) {
  const e = (rig.energy.current *= 0.88);
  const quiet = e < 0.02;
  const r = Math.random;
  rig.slices.current.forEach((s) => {
    if (!s) return;
    s.style.visibility = quiet ? 'hidden' : 'visible';
    // most slices hold, a few tear a long way
    s.style.transform = quiet ? '' : `translateX(${(r() - 0.5) * e * (r() > 0.7 ? 90 : 14)}px)`;
  });
  rig.ghosts.current.forEach((g, i) => {
    if (!g) return;
    g.style.opacity = quiet ? '0' : String(Math.min(0.9, e * 1.4));
    g.style.transform = quiet ? '' : `translateX(${(i ? -1 : 1) * e * 10}px)`;
  });
  if (rig.base.current) rig.base.current.style.visibility = quiet ? 'visible' : 'hidden';
  rig.raf.current = quiet ? 0 : requestAnimationFrame(() => settle(rig));
}

export default function Title() {
  const box = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLHeadingElement>(null);
  const slices = useRef<Span[]>([]);
  const ghosts = useRef<Span[]>([]);
  const base = useRef<Span>(null);
  const energy = useRef(0);
  const raf = useRef(0);
  const lastX = useRef<number | null>(null);

  // Set the word as large as its box allows. Measured, because the face's
  // advance widths are all that CSS could size it by, and they undersell it.
  useLayoutEffect(() => {
    let alive = true;
    const fit = () => {
      const b = box.current, el = word.current;
      if (!b || !el || !alive) return;
      el.style.fontSize = '100px';
      // Rubik Glitch's torn edges overhang its advance widths: leave a margin
      el.style.fontSize = `${Math.min(220, (96 * b.clientWidth) / Math.max(1, el.scrollWidth))}px`;
    };
    fit();
    // measure again once the face itself has arrived; fonts.ready alone can
    // resolve before anything has asked for it
    document.fonts.load("400 100px 'Rubik Glitch'").then(fit, fit);
    const ro = new ResizeObserver(fit);
    if (box.current) ro.observe(box.current);
    return () => { alive = false; ro.disconnect(); };
  }, []);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  useEffect(() => {
    if (reduced()) return;
    let to = 0;
    const kick = () => {
      if (!document.hidden && !raf.current) {
        energy.current = 0.45 + Math.random() * 0.45;
        const rig = { energy, raf, slices, ghosts, base };
        raf.current = requestAnimationFrame(() => settle(rig));
      }
      to = window.setTimeout(kick, 3500 + Math.random() * 6000);
    };
    to = window.setTimeout(kick, 1500);
    return () => clearTimeout(to);
  }, []);

  const run = () => {
    if (!raf.current && energy.current > 0.02) {
      const rig = { energy, raf, slices, ghosts, base };
      raf.current = requestAnimationFrame(() => settle(rig));
    }
  };

  const disturb = (e: React.PointerEvent) => {
    if (reduced()) return;
    const dx = lastX.current === null ? 0 : Math.abs(e.clientX - lastX.current);
    lastX.current = e.clientX;
    energy.current = Math.min(1, energy.current + dx / 70);
    run();
  };

  // A finger never sweeps across the word the way a pointer does, so on a
  // touch screen the word answers a tap with a full burst instead.
  const tap = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' || reduced()) return;
    energy.current = 1;
    run();
  };

  return (
    <div ref={box} className="tx-title-box" onPointerDown={tap} onPointerMove={disturb} onPointerLeave={() => { lastX.current = null; }}>
      <h1 ref={word} className="tx-title">
        <span ref={base}>{WORD}</span>
        {[0, 1].map((i) => (
          <span key={`g${i}`} ref={(el) => { ghosts.current[i] = el; }} aria-hidden="true" className={`tx-title__ghost tx-title__ghost--${i}`}>{WORD}</span>
        ))}
        {Array.from({ length: SLICES }, (_, i) => (
          <span key={i} ref={(el) => { slices.current[i] = el; }} aria-hidden="true" className="tx-title__slice"
            style={{ clipPath: `inset(${(i * 100) / SLICES}% 0 ${100 - ((i + 1) * 100) / SLICES}% 0)` }}>{WORD}</span>
        ))}
      </h1>
    </div>
  );
}
