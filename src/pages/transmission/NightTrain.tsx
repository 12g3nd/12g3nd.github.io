import { isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import type { MDXComponents } from 'mdx/types';
import { reduced } from '../blog/data';
import type { Transmission } from '../blog/data';
import { Arrival, EndOfTransmission, Rail } from './frame';

/* 03, Doesn't Have to Be From Anywhere, staged as the train itself: a dark
 * carriage, text in the warm LED yellow the post describes. Scenes are found
 * by the post's own text:
 *   "Every so often a light slides by"   lights slide across the window
 *   "I just passed Union."               a station sign, going past
 *   the route                            Oakville, Union, Ajax: the rail is the line
 *   "Ajax is coming up." ... "streetlights, one after another"  the lights turn regular
 *   "And I'll go to bed"                 home, and the lights go out
 *   the sunset from the court            the page warms, back to earlier that day */

const text = (node: ReactNode): string =>
  typeof node === 'string' ? node : Array.isArray(node) ? node.map(text).join('') : isValidElement(node) ? text((node as ReactElement<{ children?: ReactNode }>).props.children) : '';

const UNION = 'I just passed Union.';
const AJAX = 'Ajax is coming up.';
const HOME = "And I'll go to bed";

/* ── the window: lights sliding past, now and then; later, streetlights in rhythm ── */
function Window({ mode }: { mode: 'night' | 'streets' | 'home' }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced() || mode === 'home') return;
    let to = 0;
    const pass = () => {
      const b = box.current;
      if (b && !document.hidden) {
        const l = document.createElement('i');
        const street = mode === 'streets';
        l.style.top = `${street ? 18 : 8 + Math.random() * 84}%`;
        l.style.width = `${street ? 140 : 60 + Math.random() * 220}px`;
        l.style.animationDuration = `${street ? 0.9 : 0.5 + Math.random() * 0.7}s`;
        l.className = street ? 'is-street' : Math.random() < 0.25 ? 'is-sign' : '';
        l.addEventListener('animationend', () => l.remove());
        b.appendChild(l);
      }
      to = window.setTimeout(pass, mode === 'streets' ? 650 : 2500 + Math.random() * 5000);
    };
    to = window.setTimeout(pass, 900);
    return () => clearTimeout(to);
  }, [mode]);
  return <div ref={box} className="g3-window" aria-hidden="true" />;
}

/* ── "I just passed Union.": the sign goes by as the line is read ── */
function Sign({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const on = () => {
      const r = el.getBoundingClientRect();
      const p = (innerHeight - r.top) / (innerHeight + r.height); // 0 entering at the bottom, 1 gone at the top
      el.style.setProperty('--pass', String(Math.min(1, Math.max(0, p))));
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  return <p ref={ref} className="g3-sign"><span>{children}</span></p>;
}

/* ── the line: three stops the post names, and where the reader is between them ── */
function Route({ at }: { at: number }) {
  const stops = ['Oakville', 'Union', 'Ajax'];
  return (
    <div className="g3-route" aria-label={`On the line from Oakville to Ajax`}>
      <p className="pf-rail__label">The line</p>
      <div className="g3-route__line">
        {stops.map((s, i) => <span key={s} className={`g3-stop${at >= i ? ' is-past' : ''}`} style={{ left: `${i * 50}%` }}><b>{s}</b></span>)}
        <span className="g3-train" style={{ left: `${Math.min(100, at * 50)}%` }} />
      </div>
    </div>
  );
}

function useComponents(): MDXComponents {
  return useMemo(() => ({
    p: ({ children }) => {
      const s = text(children).trim();
      if (s === UNION) return <Sign>{children}</Sign>;
      if (s.startsWith(AJAX)) return <p data-anchor="ajax">{children}</p>;
      if (s.startsWith(HOME)) return <p data-anchor="home">{children}</p>;
      return <p>{children}</p>;
    },
  }), []);
}

export default function NightTrain({ t, Body }: { t: Transmission; Body: React.ComponentType<{ components?: MDXComponents }> }) {
  const components = useComponents();
  const stage = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0.4);
  const [mode, setMode] = useState<'night' | 'streets' | 'home'>('night');

  // Where on the line the reader is, and what the window shows: lit by the
  // post's own landmarks, so Union is passed at its sign and Ajax arrives
  // where the post says it is coming up.
  useEffect(() => {
    const on = () => {
      const s = stage.current;
      if (!s) return;
      const art = s.querySelector('.g3-text');
      const union = s.querySelector('.g3-sign'), ajax = s.querySelector('[data-anchor="ajax"]'), home = s.querySelector('[data-anchor="home"]');
      const fig = s.querySelectorAll('.g3-text figure')[1];
      if (!art || !union || !ajax || !home) return;
      const y = (el: Element) => el.getBoundingClientRect().top - innerHeight * 0.5;
      const a0 = y(art), u = y(union), a = y(ajax);
      // 0.4 of the way from Oakville to Union at the top; 1 at the sign; 2 at Ajax
      const pos = u > 0 ? 0.4 + 0.6 * Math.min(1, Math.max(0, -a0 / Math.max(1, u - a0)))
        : a > 0 ? 1 + Math.min(1, -u / Math.max(1, a - u)) : 2;
      setAt(pos);
      const h = y(home);
      setMode(h < 0 ? 'home' : a < 0 ? 'streets' : 'night');
      if (fig) {
        const r = fig.getBoundingClientRect();
        s.style.setProperty('--sunset', String(Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.7)))));
      }
    };
    on();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); };
  }, []);

  return (
    <div ref={stage} className={`tx-world pf g3 is-${mode}`}>
      <Window mode={mode} />
      <Arrival t={t} />
      <div className="pf-body">
        <article className="pf-text g3-text"><Body components={components} /></article>
        <Rail t={t}><Route at={at} /></Rail>
      </div>
      <EndOfTransmission t={t} />
    </div>
  );
}
