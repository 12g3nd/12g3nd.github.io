import { Children, isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { MDXComponents } from 'mdx/types';
import { reduced } from '../blog/data';
import type { Transmission } from '../blog/data';
import { Arrival, EndOfTransmission, Rail } from './frame';
import { useActive } from './useActive';

/* 06, You'll Pick It Up, staged as what it says it is: a field guide. The
 * post's own numbered headings become guide entries, each with a plate cut
 * from E. S. Glover's 1872 bird's-eye view of London, Ontario. Three passages
 * are staged, all found by their text, none of it changed:
 *   "Refer to section 2."            a working cross-reference
 *   "I hit a three. Then I hit another."  a scoreboard that turns over with each
 *   "Please allow me a moment before we move on."  the page holds, for a moment */

const plates = import.meta.glob('./art/06-*.webp', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
const plate = (n: number) => plates[`./art/06-${n}.webp`];

const ENTRIES = ['Arriving here', 'Accommodation', 'Identification', 'Local conditions', 'The itinerary', 'Conduct', 'A practical demonstration', 'Other residents', 'Leaving'];

const text = (node: ReactNode): string =>
  typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join('') : isValidElement(node) ? text((node as ReactElement<{ children?: ReactNode }>).props.children) : '';

/** Replace one exact run of text inside a paragraph's children with something else. */
function swap(children: ReactNode, find: string, make: (s: string) => ReactNode): ReactNode {
  return Children.map(children, (c) => {
    if (typeof c !== 'string' || !c.includes(find)) return c;
    const [a, b] = c.split(find);
    return <>{a}{make(find)}{b}</>;
  });
}

/* ── the scoreboard: two lamps, one per three, lit as each sentence is read ── */
function Scoreboard() {
  const [made, setMade] = useState(() => (reduced() ? 2 : 0));
  useEffect(() => {
    if (reduced()) return;
    const on = () => {
      let lit = 0;
      for (const el of document.querySelectorAll('.fg-three')) {
        const on = el.getBoundingClientRect().top < innerHeight * 0.62;
        el.classList.toggle('is-lit', on);
        if (on) lit++;
      }
      setMade(lit);
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  return (
    <div className="fg-score" aria-hidden="true">
      <span className="fg-score__label">Points</span>
      <span key={made} className="fg-score__pts">{made * 3}</span>
      <span className="fg-score__lamps">
        <i className={made > 0 ? 'is-lit' : undefined}>3</i>
        <i className={made > 1 ? 'is-lit' : undefined}>3</i>
      </span>
    </div>
  );
}

/* ── the held beat: the sentence stays put while the page goes on without it ── */
function Beat({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setP(Math.min(1, Math.max(0, (innerHeight * 0.42 - r.top) / Math.max(1, r.height - innerHeight * 0.3))));
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  return (
    <div ref={ref} className="fg-beat">
      <div className="fg-beat__hold">
        {children}
        <span className="fg-beat__bar" aria-hidden="true"><span style={{ transform: `scaleX(${p})` }} /></span>
      </div>
    </div>
  );
}

function useComponents(): MDXComponents {
  return useMemo(() => ({
    h2: ({ children }) => {
      const s = text(children);
      const m = /^(\d+)\.\s*(.*)$/.exec(s);
      const n = m ? Number(m[1]) : 0;
      return (
        <h2 id={`entry-${n}`} className="fg-entry">
          <span className="fg-entry__no">{n}.</span>
          <span className="fg-entry__ttl">{m ? m[2] : s}</span>
          {n > 0 && (
            <span className="fg-plate" aria-hidden="true">
              <img src={plate(n)} alt="" loading="lazy" />
              <span className="fg-plate__cap"><b>Plate {n}</b> London, Ontario, 1872</span>
              {n === 7 && <Scoreboard />}
            </span>
          )}
        </h2>
      );
    },
    p: ({ children }) => {
      const s = text(children);
      if (s.includes('Please allow me a moment before we move on.')) return <Beat><p className="fg-beat__p">{children}</p></Beat>;
      let out: ReactNode = children;
      if (s.includes('Refer to section 2.')) out = swap(out, 'section 2', (w) => <a className="fg-xref" href="#entry-2">{w}</a>);
      const A = 'I hit a three.', B = 'Then I hit another.';
      if (typeof children === 'string' && children.startsWith(`${A} ${B}`)) {
        out = <><span className="fg-three">{A}</span> <span className="fg-three">{B}</span>{children.slice(A.length + B.length + 1)}</>;
      }
      return <p>{out}</p>;
    },
  }), []);
}

export default function FieldGuide({ t, Body }: { t: Transmission; Body: React.ComponentType<{ components?: MDXComponents }> }) {
  const components = useComponents();
  const ids = useMemo(() => ENTRIES.map((_, i) => `entry-${i + 1}`), []);
  const active = useActive(ids);
  return (
    <div className="tx-world pf fg">
      <Arrival t={t} kicker={<p className="fg-kicker">Field guide</p>} />
      <div className="pf-body">
        <article className="pf-text fg-text">
          <Body components={components} />
        </article>
        <Rail t={t} active={active} entriesLabel="Entries" entries={ENTRIES.map((e, i) => ({ id: `entry-${i + 1}`, label: <><b>{i + 1}.</b> {e}</> }))} />
      </div>
      <EndOfTransmission t={t} />
    </div>
  );
}
