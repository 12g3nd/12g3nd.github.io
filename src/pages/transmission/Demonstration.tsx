import { Children, isValidElement, useEffect, useMemo, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { MDXComponents } from 'mdx/types';
import { reduced } from '../blog/data';
import type { Transmission } from '../blog/data';
import { Arrival, EndOfTransmission, Rail } from './frame';
import { useActive } from './useActive';

/* 01, Embracing Brutalist X Y2K Aesthetics in Web Design, staged as its own
 * demonstration: the page wears each aesthetic while the essay discusses it.
 *   the opening      the template it describes: white, soft sans, rounded
 *                    corners, a hero fading into a gradient
 *   "This post aims to make a firm argument for the alternative."  the template tears
 *   "Let's start off simple with Y2K."  chrome, iridescence, scan lines, pixel type
 *   "Now for Brutalism"                 default type, black on white, the bare grid
 *   "So what happens when you put them together?"  the hybrid: this site's own world
 *   the last sentence                   set as the thing it argues for
 * The figures are numbered as exhibits. Every scene is found by the post's own
 * text; none of it changes. */

const text = (node: ReactNode): string =>
  typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join('') : isValidElement(node) ? text((node as ReactElement<{ children?: ReactNode }>).props.children) : '';

const TEAR = 'This post aims to make a firm argument for the alternative.';
const FINAL = "And if you take anything away from this, take this: it's always better to create something polarizing than something entirely forgettable.";
const ZONES: [string, string, string][] = [
  ["Let's start off simple with Y2K.", 'y2k', 'Y2K'],
  ['Now for Brutalism', 'brutal', 'Brutalism'],
  ['So what happens when you put them together?', 'hybrid', 'Together'],
];

/** Wrap one exact sentence, wherever it sits among a paragraph's children. */
function mark(children: ReactNode, find: string, cls: string, attr?: Record<string, string>): ReactNode {
  return Children.map(children, (c) => {
    if (typeof c !== 'string' || !c.includes(find)) return c;
    const [a, b] = c.split(find);
    return <>{a}<span className={cls} {...attr}>{find}</span>{b}</>;
  });
}

function useComponents(): MDXComponents {
  return useMemo(() => ({
    p: ({ children, className }) => {
      const s = text(children);
      const zone = ZONES.find(([start]) => s.startsWith(start));
      if (zone) return <p id={`zone-${zone[1]}`} data-zone={zone[1]} className={className}>{children}</p>;
      if (s.includes(TEAR)) return <p className={className}>{mark(children, TEAR, 'g1-tear', { 'data-tear': '' })}</p>;
      if (s.includes(FINAL)) return <p className={className}>{mark(children, FINAL, 'g1-final')}</p>;
      return <p className={className}>{children}</p>;
    },
  }), []);
}

export default function Demonstration({ t, Body }: { t: Transmission; Body: React.ComponentType<{ components?: MDXComponents }> }) {
  const components = useComponents();
  const stage = useRef<HTMLDivElement>(null);
  const ids = useMemo(() => ['zone-template', ...ZONES.map(([, z]) => `zone-${z}`)], []);
  const active = useActive(ids);

  // Which aesthetic the page is wearing: the last marker above the middle of
  // the screen. Leaving the template glitches the page once, on the way out.
  useEffect(() => {
    let was = 'template', off = 0;
    const on = () => {
      const s = stage.current;
      if (!s) return;
      const mid = innerHeight * 0.5;
      const tear = s.querySelector('[data-tear]');
      let zone = tear && tear.getBoundingClientRect().top < mid ? 'plain' : 'template';
      for (const el of s.querySelectorAll<HTMLElement>('[data-zone]')) if (el.getBoundingClientRect().top < mid) zone = el.dataset.zone!;
      if (zone === was) return;
      if (was === 'template' && !reduced()) {
        s.classList.add('is-tearing');
        clearTimeout(off);
        off = window.setTimeout(() => s.classList.remove('is-tearing'), 900);
      }
      was = zone;
      s.dataset.zone = zone;
    };
    on();
    addEventListener('scroll', on, { passive: true });
    // each aesthetic sets its own type, which reflows the text with no scroll
    // to report it, so the zone is checked again whenever the text resizes
    const ro = new ResizeObserver(on);
    const art = stage.current?.querySelector('.g1-text');
    if (art) ro.observe(art);
    return () => { removeEventListener('scroll', on); ro.disconnect(); clearTimeout(off); };
  }, []);

  return (
    <div ref={stage} className="tx-world pf g1" data-zone="template">
      <Arrival t={t} />
      <div className="pf-body">
        <article className="pf-text g1-text">
          <span id="zone-template" className="g1-anchor" />
          <Body components={components} />
        </article>
        <Rail t={t} active={active} entriesLabel="On display"
          entries={[{ id: 'zone-template', label: 'The template' }, ...ZONES.map(([, z, label]) => ({ id: `zone-${z}`, label }))]} />
      </div>
      <EndOfTransmission t={t} />
    </div>
  );
}
