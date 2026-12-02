import { isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { MDXComponents } from 'mdx/types';
import type { Transmission } from '../blog/data';
import { Arrival, EndOfTransmission, Rail } from './frame';
import balloon from './art/07-balloon.webp';

/* 07, To let go, staged as one long unbroken read with the balloon from its
 * poster tethered in the margin. It opens on "I can see the CN Tower from my
 * bedroom window", so the tether runs down to that skyline; as the reading goes
 * on the city drops away below and the page lightens toward sky. Scenes, found
 * by the post's own text:
 *   "I'm not sure I've let go of anything."  the rope goes taut, still holding
 *   "thanks for reading this."             the tether lets go; the balloon rises off */


const text = (node: ReactNode): string =>
  typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join('') : isValidElement(node) ? text((node as ReactElement<{ children?: ReactNode }>).props.children) : '';

const LAST = "Nothing's going to change in six months";

/* A pixel skyline of Toronto: low blocks and the tower, on a 60 x 40 grid. */
function Skyline() {
  const cells = useMemo(() => {
    const out: [number, number, number][] = []; // x, y, width
    const blocks = [[0, 30, 6], [6, 26, 5], [11, 32, 4], [15, 22, 4], [19, 28, 6], [36, 24, 5], [41, 30, 4], [45, 20, 5], [50, 27, 6], [56, 31, 4]];
    for (const [x, top, w] of blocks) out.push([x, top, w]);
    out.push([29, 2, 1], [28, 10, 3], [27, 15, 5], [29, 12, 1], [28, 20, 3], [27, 26, 5], [26, 34, 7]);
    return out;
  }, []);
  return (
    <svg className="g7-city" viewBox="0 0 60 40" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      {cells.map(([x, y, w], i) => <rect key={i} x={x} y={y} width={w} height={40 - y} />)}
      <rect x={29} y={2} width={1} height={38} />
      <rect x={28} y={14} width={3} height={2} className="g7-city__pod" />
    </svg>
  );
}

function useComponents(): MDXComponents {
  return useMemo(() => ({
    p: ({ children }) => {
      const s = text(children);
      if (s.startsWith(LAST)) return <p data-last="">{children}</p>;
      return <p>{children}</p>;
    },
  }), []);
}

export default function Tether({ t, Body }: { t: Transmission; Body: React.ComponentType<{ components?: MDXComponents }> }) {
  const components = useComponents();
  const stage = useRef<HTMLDivElement>(null);
  const [free, setFree] = useState(false);

  useEffect(() => {
    const on = () => {
      const s = stage.current, art = s?.querySelector('.g7-text');
      if (!s || !art) return;
      const r = art.getBoundingClientRect();
      // how far up the balloon is: the share of the transmission read
      const rise = Math.min(1, Math.max(0, (innerHeight * 0.5 - r.top) / Math.max(1, r.height)));
      s.style.setProperty('--rise', rise.toFixed(4));
      const last = s.querySelector<HTMLElement>('[data-last]');
      if (last) {
        const lr = last.getBoundingClientRect();
        s.classList.toggle('is-taut', lr.top < innerHeight * 0.7 && lr.bottom > innerHeight * 0.45);
        // it lets go once the last line has been read, and is caught again if the reader goes back
        setFree(lr.bottom < innerHeight * 0.62);
      }
    };
    on();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); };
  }, []);

  return (
    <div ref={stage} className={`tx-world pf g7${free ? ' is-free' : ''}`}>
      <Arrival t={t} />
      <div className="pf-body">
        <div className="g7-margin" aria-hidden="true">
          <div className="g7-sky">
            <div className="g7-balloon"><img src={balloon} alt="" /></div>
            <span className="g7-rope" />
            <div className="g7-ground"><Skyline /></div>
          </div>
        </div>
        <article className="pf-text g7-text"><Body components={components} /></article>
        <Rail t={t}>
          {/* on a phone the margin is gone, so the balloon rides in the receiver bar */}
          <span className="g7-pocket" aria-hidden="true"><img src={balloon} alt="" /></span>
        </Rail>
      </div>
      <EndOfTransmission t={t} />
    </div>
  );
}
