import { isValidElement, useEffect, useMemo, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { MDXComponents } from 'mdx/types';
import type { Transmission } from '../blog/data';
import { Arrival, EndOfTransmission, Rail } from './frame';
import { useActive } from './useActive';
import arch from './art/08-arch.webp';

/* 08, Family Resemblances, staged as four portrait rooms. Each grandparent's
 * section opens under the niche arch of the Kalamkari panel on its poster,
 * filled with one of Kalamkari's four natural dyes, and the page takes on that
 * dye's light while the room is read. Scenes are found by the post's own text:
 *   "It's nothing, but it's also not nothing."  alone
 *   the flood          the power goes out while it is read
 *   "he's lost the sight in one eye"  his indigo fades toward grey
 *   the jet-lag night  the room is lamplit
 *   the two slices     facing panels
 *   the last sentence  no end mark; a cursor, waiting */


const ROOMS = [
  { name: 'Ammamma', dye: 'madder' },
  { name: 'Chittata', dye: 'indigo' },
  { name: 'Nayanamma', dye: 'turmeric' },
  { name: 'V Thata', dye: 'iron' },
];

const text = (node: ReactNode): string =>
  typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join('') : isValidElement(node) ? text((node as ReactElement<{ children?: ReactNode }>).props.children) : '';

/** Paragraphs whose reading puts the whole stage in a state: [opening words, class]. */
const SCENES: [string, string][] = [
  ['There was a flood in Guraja recently.', 'is-powercut'],
  ['In recent years, he’s lost the sight in one eye', 'is-fading'],
  ['When I arrived at the house, everybody went to sleep', 'is-lamplit'],
  ['We talked the whole night.', 'is-lamplit'],
];

function useComponents(): MDXComponents {
  return useMemo(() => ({
    h2: ({ children }) => {
      const name = text(children);
      const i = ROOMS.findIndex((r) => r.name === name);
      return (
        <h2 id={`room-${i + 1}`} className={`g8-room g8-room--${ROOMS[i]?.dye ?? 'madder'}`}>
          <span className="g8-room__arch" aria-hidden="true"><img src={arch} alt="" /></span>
          <span className="g8-room__no" aria-hidden="true">{i + 1} / 4</span>
          <span className="g8-room__name">{children}</span>
        </h2>
      );
    },
    p: ({ children }) => {
      const s = text(children).trim();
      const scene = SCENES.find(([start]) => s.startsWith(start));
      if (scene) return <p data-scene={scene[1]}>{children}</p>;
      if (s === 'It’s nothing, but it’s also not nothing.') return <p className="g8-alone">{children}</p>;
      if (s.startsWith('I’d always seen slices of her life.')) {
        const [a, b] = s.split(/(?<=\.)\s+/);
        return <p className="g8-slices"><span>{a}</span><span>{b}</span></p>;
      }
      if (s.endsWith('I genuinely don’t know how to finish that sentence.')) return <p className="g8-last">{children}<span className="g8-cursor" aria-hidden="true" /></p>;
      return <p>{children}</p>;
    },
  }), []);
}

export default function Rooms({ t, Body }: { t: Transmission; Body: React.ComponentType<{ components?: MDXComponents }> }) {
  const components = useComponents();
  const stage = useRef<HTMLDivElement>(null);
  const ids = useMemo(() => ROOMS.map((_, i) => `room-${i + 1}`), []);
  const active = useActive(ids);

  // The room being read colours the page; a scene paragraph crossing the
  // middle of the screen puts the stage into its state, and out again after.
  useEffect(() => {
    const s = stage.current;
    if (!s) return;
    s.dataset.room = active ? active.split('-')[1] : '0';
  }, [active]);
  useEffect(() => {
    const on = () => {
      const s = stage.current;
      if (!s) return;
      const live = new Set<string>();
      for (const el of s.querySelectorAll<HTMLElement>('[data-scene]')) {
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight * 0.55 && r.bottom > innerHeight * 0.4) live.add(el.dataset.scene!);
      }
      for (const [, cls] of SCENES) s.classList.toggle(cls, live.has(cls));
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);

  return (
    <div ref={stage} className="tx-world pf g8" data-room="0">
      <Arrival t={t} />
      <div className="pf-body">
        <article className="pf-text g8-text"><Body components={components} /></article>
        <Rail t={t} active={active} entriesLabel="Rooms"
          entries={ROOMS.map((r, i) => ({ id: `room-${i + 1}`, label: <><i className={`g8-swatch g8-swatch--${r.dye}`} />{r.name}</> }))} />
      </div>
      <EndOfTransmission t={t} unfinished />
    </div>
  );
}
