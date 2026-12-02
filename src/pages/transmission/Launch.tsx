import { Children, isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { MDXComponents } from 'mdx/types';
import { reduced } from '../blog/data';
import type { Transmission } from '../blog/data';
import { Arrival, EndOfTransmission, Rail } from './frame';

/* 02, On Wanting Things You Might Not Get, staged as volume: a want said
 * quietly, then out loud, then launched. Scenes, found by the post's own text:
 *   the coded phrases ("I'd love to", "that it would be cool")  said under the breath
 *   "You shrink the want so the gap ... stays private."  shrinks as it is read
 *   "I'd rather fail than to never know." (first time)  said a little louder
 *   after "Now, onto the substance behind the title."  a countdown, held
 *   the short part that "carries more weight"  launched: full width, lit from below
 *   "Once again, I'd rather fail than to never know."  said at full volume
 *   "Absolutely not."  as loud as the page goes */

const text = (node: ReactNode): string =>
  typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join('') : isValidElement(node) ? text((node as ReactElement<{ children?: ReactNode }>).props.children) : '';

/** Wrap each exact phrase, wherever it sits among a paragraph's text children. */
function wrap(children: ReactNode, phrases: [string, ReactNode | ((s: string) => ReactNode)][]): ReactNode {
  let out: ReactNode[] = Children.toArray(children);
  for (const [find, make] of phrases) {
    out = out.flatMap((c) => {
      if (typeof c !== 'string' || !c.includes(find)) return [c];
      const i = c.indexOf(find);
      const node = typeof make === 'function' ? (make as (s: string) => ReactNode)(find) : make;
      return [c.slice(0, i), node, c.slice(i + find.length)];
    });
  }
  return out.map((c, i) => (isValidElement(c) ? { ...c, key: c.key ?? `w${i}` } : c));
}

const SHRINK = 'You shrink the want so the gap between the want and the result stays private.';
const LOUD = "I'd rather fail than to never know.";
const AGAIN = "Once again, I'd rather fail than to never know.";

/** The sentence about shrinking, shrinking: full size entering, small by the time it leaves. */
function Shrinking({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const on = () => {
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.75 - r.top) / (innerHeight * 0.5)));
      el.style.setProperty('--shrink', p.toFixed(3));
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  return <span ref={ref} className="g2-shrink">{children}</span>;
}

/** A held beat between the lede and the launch: the count runs out as it is scrolled. */
function Countdown() {
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(() => (reduced() ? 0 : 10));
  useEffect(() => {
    if (reduced()) return;
    const on = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      // the hold lasts while the block's top travels from 30% of the screen up by most of its own height
      const p = Math.min(1, Math.max(0, (innerHeight * 0.3 - r.top) / Math.max(1, r.height * 0.8)));
      setN(Math.max(0, 10 - Math.floor(p * 11)));
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  return (
    <div ref={ref} className="g2-count">
      <div className="g2-count__hold">
        <p className="g2-count__n" aria-hidden="true"><span>T–</span>{String(n).padStart(2, '0')}</p>
      </div>
    </div>
  );
}

function useComponents(): MDXComponents {
  return useMemo(() => ({
    p: ({ children, className }) => {
      const s = text(children);
      if (s.includes('"I\'d love to"')) {
        return <p>{wrap(children, [
          ['"I\'d love to"', (w: string) => <span className="g2-soft">{w}</span>],
          ['"that it would be cool"', (w: string) => <span className="g2-soft">{w}</span>],
        ])}</p>;
      }
      if (s.includes(SHRINK)) {
        return <p>{wrap(children, [
          [SHRINK, (w: string) => <Shrinking>{w}</Shrinking>],
          [LOUD, (w: string) => <strong className="g2-louder">{w}</strong>],
        ])}</p>;
      }
      if (s.startsWith("Most big dreams don't land")) {
        return <><Countdown /><p className="g2-launch" data-launch="">{wrap(children, [[AGAIN, (w: string) => <span className="g2-loudest">{w}</span>]])}</p></>;
      }
      if (s.includes('Do I regret it?')) return <p className="g2-close">{children}</p>;
      return <p className={className}>{children}</p>;
    },
  }), []);
}

export default function Launch({ t, Body }: { t: Transmission; Body: React.ComponentType<{ components?: MDXComponents }> }) {
  const components = useComponents();
  const stage = useRef<HTMLDivElement>(null);

  // the launch lights the page from below while the launched part is read
  useEffect(() => {
    const on = () => {
      const el = stage.current?.querySelector('[data-launch]');
      if (!el || !stage.current) return;
      const r = el.getBoundingClientRect();
      stage.current.classList.toggle('is-launch', r.top < innerHeight * 0.75 && r.bottom > innerHeight * 0.2);
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);

  return (
    <div ref={stage} className="tx-world pf g2">
      <Arrival t={t} />
      <div className="pf-body">
        <article className="pf-text g2-text"><Body components={components} /></article>
        <Rail t={t} />
      </div>
      <EndOfTransmission t={t} />
    </div>
  );
}
