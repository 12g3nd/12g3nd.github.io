import { Children, isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { MDXComponents } from 'mdx/types';
import { reduced } from '../blog/data';
import type { Transmission } from '../blog/data';
import { Arrival, EndOfTransmission, Rail } from './frame';

/* 04, Performative, staged as a performance and then the person. The page
 * opens in the skin of a polished professional network (a generic one: no
 * real brand, name or logo), every paragraph a post card. At "So, here's where
 * I actually am." the skin glitches and tears away to the raw transmission.
 * Scenes are found by the post's own text:
 *   the fake post                        a convincing feed post
 *   "painting, poetry, and music"        the real world showing through the skin
 *   "I'll probably open LinkedIn after publishing"  one notification, back again */

const text = (node: ReactNode): string =>
  typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join('') : isValidElement(node) ? text((node as ReactElement<{ children?: ReactNode }>).props.children) : '';

const SEEP = 'painting, poetry, and music';

function useComponents(): MDXComponents {
  return useMemo(() => ({
    p: ({ children }) => {
      const s = text(children);
      if (s.includes(SEEP)) {
        return (
          <p>
            {Children.map(children, (c) => {
              if (typeof c !== 'string' || !c.includes(SEEP)) return c;
              const [a, b] = c.split(SEEP);
              return <>{a}<span className="g4-seep">{SEEP}</span>{b}</>;
            })}
          </p>
        );
      }
      if (s.includes("I'll probably open LinkedIn after publishing")) return <p className="g4-last">{children}<span className="g4-badge" aria-hidden="true">1</span></p>;
      return <p>{children}</p>;
    },
  }), []);
}

export default function Performance({ t, Body }: { t: Transmission; Body: React.ComponentType<{ components?: MDXComponents }> }) {
  const components = useComponents();
  const stage = useRef<HTMLDivElement>(null);
  const [skinned, setSkinned] = useState(true);
  const [tearing, setTearing] = useState(false);
  const was = useRef(true);

  // The skin comes off when the line that says where he actually is reaches
  // the middle of the screen, and goes back on if the reader scrolls above it.
  useEffect(() => {
    let off = 0;
    const on = () => {
      const lede = stage.current?.querySelector('.g4-text .lede');
      if (!lede) return;
      const now = lede.getBoundingClientRect().top > innerHeight * 0.55;
      if (now === was.current) return;
      was.current = now;
      setSkinned(now);
      if (!now && !reduced()) {
        setTearing(true);
        clearTimeout(off);
        off = window.setTimeout(() => setTearing(false), 900);
      }
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => { removeEventListener('scroll', on); clearTimeout(off); };
  }, []);

  return (
    <div ref={stage} className={`tx-world pf g4${skinned ? ' is-skinned' : ''}${tearing ? ' is-tearing' : ''}`}>
      <Arrival t={t} />
      <div className="pf-body">
        <article className="pf-text g4-text"><Body components={components} /></article>
        <Rail t={t} />
      </div>
      <EndOfTransmission t={t} />
    </div>
  );
}
