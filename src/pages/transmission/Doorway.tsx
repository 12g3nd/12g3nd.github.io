import { isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { MDXComponents } from 'mdx/types';
import type { Transmission } from '../blog/data';
import { Arrival, EndOfTransmission, Rail } from './frame';
import type { Entry } from './frame';
import { useActive } from './useActive';

/* 05, What's a God to a Non-Believer, staged as a long passage with thresholds.
 * Every scene is found by the post's own text or its own markup; no word of it
 * changes.
 *   the arrival       a stepped temple doorway, ink, that the reading passes through
 *   "lingering in the doorway"   a figure standing on that threshold, in the margin
 *   "Nothing to observe. Nobody home."  the page empties around that paragraph
 *   "These days I prefer the starfish."  the starfish, whole, in the margin
 *   each section break   the same starfish regrowing its lost arm, a little more each time
 *   "Hindu." / "I had."  said out loud, alone on the page
 *   the two older lines  scraps from an old notebook
 *   "Jarabana."       the name, given the room it asks for
 *   the I don't knows  a stack, one admission under another
 *   a few passages     the page takes on their colour while they are read: Diwali's
 *                      lamplight, the temple in Guraja, the ash of a funeral, a
 *                      cathedral's blue, pastel temples, a Ramadan dusk
 *   the last section   the purple LED light of the last photograph */

/* Where the page changes colour: from the paragraph that opens with `from`
 * to the one that opens with `to`, in RGB. All light enough for ink text. */
const TINTS: { from: string; to: string; rgb: [number, number, number] }[] = [
  { from: 'Diwali felt different.', to: "I didn't have the language for separating", rgb: [244, 218, 160] },
  { from: 'Last summer, I went to India alone', to: 'All I know is what it looked like', rgb: [243, 196, 140] },
  { from: 'My paternal grandfather died', to: 'Maybe ritual sometimes exists', rgb: [208, 204, 197] },
  { from: 'In July 2025, between high school and university', to: 'The Sistine Chapel does', rgb: [197, 211, 240] },
  { from: 'Some of the ones I have seen in Andhra', to: 'Some of the ones I have seen in Andhra', rgb: [240, 207, 218] },
  { from: 'For the past few Ramadans', to: 'Sometime in 2024', rgb: [196, 223, 212] },
];
const PAPER_RGB = [239, 230, 210], LED_RGB = [203, 188, 240];

const text = (node: ReactNode): string =>
  typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join('') : isValidElement(node) ? text((node as ReactElement<{ children?: ReactNode }>).props.children) : '';

/* ── a pixel starfish on a 23x23 grid; one arm grows back as `regrown` goes 0 to 1 ── */
function Starfish({ regrown = 1, size = 92, mark = true }: { regrown?: number; size?: number; mark?: boolean }) {
  const cells = useMemo(() => {
    const N = 23, c = (N - 1) / 2, out: [number, number, boolean][] = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const px = x - c, py = y - c, r = Math.hypot(px, py);
      if (r < 3.6) { out.push([x, y, false]); continue; }
      for (let a = 0; a < 5; a++) {
        const ang = (-90 + a * 72) * Math.PI / 180;
        const reach = a === 1 ? 3.2 + (c - 3.2) * regrown : c;
        const along = px * Math.cos(ang) + py * Math.sin(ang), across = Math.abs(-px * Math.sin(ang) + py * Math.cos(ang));
        if (along > 0 && along <= reach && across < 3.3 * (1 - along / (c + 7))) { out.push([x, y, mark && a === 1 && along > 3.2]); break; }
      }
    }
    return out;
  }, [regrown, mark]);
  return (
    <svg className="g5-star" viewBox="0 0 23 23" width={size} height={size} aria-hidden="true">
      {cells.map(([x, y, newer]) => <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} className={newer ? 'is-new' : undefined} />)}
    </svg>
  );
}

/* ── the gopuram doorway, small, with someone standing on the threshold ── */
function Threshold() {
  return (
    <svg className="g5-door" viewBox="0 0 40 60" aria-hidden="true">
      <path d="M2 60V30h4v-6h4v-6h4v-6h4V6h4V2h4v4h4v6h4v6h4v6h4v6V60H24V42a4 4 0 0 0-8 0v18Z" />
      <rect x="17.5" y="47" width="3" height="3" className="g5-door__head" />
      <rect x="17" y="50.5" width="4" height="9.5" className="g5-door__body" />
    </svg>
  );
}

/* ── the paragraph about nothing: the page clears around it while it is read ── */
function Void({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const stage = ref.current?.closest('.g5');
    const on = () => {
      const r = ref.current?.getBoundingClientRect();
      if (!r || !stage) return;
      stage.classList.toggle('is-void', r.top < innerHeight * 0.25 && r.bottom > innerHeight * 0.75);
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => { removeEventListener('scroll', on); stage?.classList.remove('is-void'); };
  }, []);
  return <div ref={ref} className="g5-void"><div className="g5-void__hold">{children}</div></div>;
}

function useComponents(): MDXComponents {
  return useMemo(() => ({
    p: ({ children }) => {
      const s = text(children).trim();
      if (s.startsWith("I couldn't sleep properly")) return <Void><p>{children}</p></Void>;
      if (s.includes('lingering in the doorway')) return <p className="g5-noted"><span className="g5-margin"><Threshold /></span>{children}</p>;
      if (s === 'These days I prefer the starfish.') return <p className="g5-noted g5-starline"><span className="g5-margin"><Starfish size={150} mark={false} /></span>{children}</p>;
      if (s === '"Hindu."' || s === 'I had.') return <p className="g5-said">{children}</p>;
      if (s === 'Jarabana.') return <p className="g5-name">{children}</p>;
      if (s === 'Brown Demigod.') return <p className="g5-scrap-title">{children}</p>;
      if (s.startsWith("I don't know") && s.length < 80) return <p className="g5-idk">{children}</p>;
      return <p>{children}</p>;
    },
  }), []);
}

export default function Doorway({ t, Body }: { t: Transmission; Body: React.ComponentType<{ components?: MDXComponents }> }) {
  const components = useComponents();
  const stage = useRef<HTMLDivElement>(null);
  const article = useRef<HTMLElement>(null);
  const [breaks, setBreaks] = useState<HTMLElement[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);

  // The breaks and the figure are the post's own JSX, which MDX components do
  // not reach, so they are found once the body has rendered: each break gets an
  // id and a starfish, and each section a line in the rail, in its own words.
  useEffect(() => {
    const root = article.current;
    if (!root) return;
    // The body is a lazy chunk and may not be in yet; watch for it rather than
    // polling on animation frames, which stop when the clock is paused (the
    // screenshot harness does that) and then the breaks are never found.
    const find = () => {
      const bs = [...root.querySelectorAll<HTMLElement>('.post-break')];
      if (!bs.length) return false;
      const first = root.querySelector<HTMLElement>('p');
      if (first) first.id = 'part-1';
      bs.forEach((b, i) => { b.id = `part-${i + 2}`; });
      const opening = (el: Element | null) => {
        const words = (el?.textContent ?? '').trim().split(/(?<=[.?!])\s/)[0].split(/\s+/);
        return words.length > 7 ? `${words.slice(0, 6).join(' ')}…` : words.join(' ');
      };
      setBreaks(bs);
      setEntries([first, ...bs].map((el, i) => ({
        id: `part-${i + 1}`,
        label: <><b>{['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][i] ?? i + 1}</b> {opening(i === 0 ? first : el?.nextElementSibling ?? null)}</>,
      })));
      return true;
    };
    if (find()) return;
    const mo = new MutationObserver(() => { if (find()) mo.disconnect(); });
    mo.observe(root, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);

  // The page's colour, from where the reader is: each tint eases in as its
  // passage reaches the lower part of the screen and out once it has gone
  // past the top; the last section takes on the photograph's LED light and
  // keeps it to the end.
  useEffect(() => {
    const root = article.current;
    if (!root || !breaks.length) return;
    const paras = [...root.querySelectorAll('p')];
    const at = (start: string) => paras.find((p) => (p.textContent ?? '').startsWith(start)) ?? null;
    const zones = TINTS.map((z) => ({ a: at(z.from), b: at(z.to), rgb: z.rgb })).filter((z) => z.a && z.b);
    const last = breaks[breaks.length - 1], fig = root.querySelector('figure');
    const on = () => {
      const s = stage.current;
      if (!s) return;
      const vh = innerHeight, ramp = vh * 0.35;
      let w = 0, rgb = PAPER_RGB;
      for (const z of zones) {
        const into = (vh * 0.8 - z.a!.getBoundingClientRect().top) / ramp;
        const left = (z.b!.getBoundingClientRect().bottom - vh * 0.2) / ramp;
        const zw = Math.min(1, Math.max(0, Math.min(into, left)));
        if (zw > w) { w = zw; rgb = z.rgb; }
      }
      let dusk = 0;
      if (last && fig) {
        const a = last.getBoundingClientRect().top, b = fig.getBoundingClientRect().top;
        dusk = Math.min(1, Math.max(0, (vh * 0.85 - a) / Math.max(1, b - a + vh * 0.1)));
        if (dusk > w) { w = dusk; rgb = LED_RGB; }
      }
      const mix = PAPER_RGB.map((p, i) => Math.round(p + (rgb[i] - p) * w));
      s.style.setProperty('--g5-bg', `rgb(${mix.join(' ')})`);
      s.style.setProperty('--dusk', dusk.toFixed(3));
    };
    on();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); };
  }, [breaks]);

  const ids = useMemo(() => entries.map((e) => e.id), [entries]);
  const active = useActive(ids);

  return (
    <div ref={stage} className="tx-world pf g5">
      <Arrival t={t} />
      <div className="pf-body">
        <article ref={article} className="pf-text g5-text">
          <Body components={components} />
        </article>
        <Rail t={t} active={active} entriesLabel="Passages" entries={entries} />
      </div>
      {breaks.map((b, i) => createPortal(<Starfish regrown={(i + 1) / breaks.length} />, b, b.id))}
      <EndOfTransmission t={t} />
    </div>
  );
}
