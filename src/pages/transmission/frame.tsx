import { useEffect, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import type { MDXComponents } from 'mdx/types';
import { Link } from 'react-router-dom';
import Sstv from '../blog/Sstv';
import { silence, stamp, transmissions } from '../blog/data';
import type { Transmission } from '../blog/data';
import { posterCredits } from '../blog/credits';

/* The parts every transmission shares, whatever its stage: the arrival, the
 * receiver rail, and the end of the transmission. A stage dresses them; it
 * does not replace them, so every post still reads the same way at the edges.
 * Plain, at the bottom, is all three around the words as written: what a
 * transmission gets until it is staged. */

export function Arrival({ t, kicker, children }: { t: Transmission; kicker?: ReactNode; children?: ReactNode }) {
  const i = transmissions.indexOf(t);
  return (
    <header className="pf-arrival">
      <div className="pf-arrival__poster">
        {t.hybrid && <Sstv src={t.hybrid} duration={2800} />}
      </div>
      <div className="pf-arrival__copy">
        {kicker}
        <p className="pf-arrival__num"><span className="tx-tx">TX_</span>{t.num}</p>
        <h1 className="pf-arrival__title">{t.title}</h1>
        {t.subtitle && <p className="pf-arrival__sub">{t.subtitle}</p>}
        <dl className="pf-facts">
          <div><dt>Received</dt><dd><time dateTime={t.date}>{stamp(t.date)}</time></dd></div>
          <div><dt>Words</dt><dd>{t.words.toLocaleString('en')}</dd></div>
          <div><dt>Reading</dt><dd>{t.minutes} min</dd></div>
          <div><dt>Silence before</dt><dd>{silence[i] === null ? 'first contact' : `${silence[i]} days`}</dd></div>
        </dl>
        {children}
      </div>
    </header>
  );
}

/** How much of the transmission has come in: the reading position, as signal received. */
function useReceived() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setP(max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0);
    };
    on();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); };
  }, []);
  return p;
}

export interface Entry { id: string; label: ReactNode }

/** `children`: anything a stage adds to the receiver, under the meter. */
export function Rail({ t, entries, active, entriesLabel = 'Sections', children }: { t: Transmission; entries?: Entry[]; active?: string | null; entriesLabel?: string; children?: ReactNode }) {
  const p = useReceived();
  const cells = 24, lit = Math.round(p * cells);
  return (
    <aside className="pf-rail" aria-label="Receiver">
      <div className="pf-lcd" role="status">
        <span>RX {t.num}</span>
        <span>{p >= 0.995 ? 'COMPLETE' : `${String(Math.round(p * 100)).padStart(2, '0')}%`}</span>
      </div>
      <div className="pf-meter" aria-hidden="true">
        {Array.from({ length: cells }, (_, i) => <span key={i} className={i < lit ? 'is-lit' : undefined} />)}
      </div>
      {children}
      {entries && entries.length > 0 && (
        <nav className="pf-entries" aria-label={entriesLabel}>
          <p className="pf-rail__label">{entriesLabel}</p>
          <ol>
            {entries.map((e) => (
              <li key={e.id} className={e.id === active ? 'is-on' : undefined}><a href={`#${e.id}`}>{e.label}</a></li>
            ))}
          </ol>
        </nav>
      )}
      <Link className="pf-back" to="/blog">All transmissions</Link>
    </aside>
  );
}

/** `unfinished`: a transmission that ends without an end: no mark, only the cursor it stopped at. */
export function EndOfTransmission({ t, unfinished = false }: { t: Transmission; unfinished?: boolean }) {
  const i = transmissions.indexOf(t);
  const older = transmissions[i + 1], newer = transmissions[i - 1];
  const credits = posterCredits[t.slug];
  return (
    <footer className="pf-end">
      {unfinished
        ? <p className="pf-end__mark is-open" aria-label={`Transmission ${t.num} ends unfinished`} />
        : <p className="pf-end__mark">End of transmission <b>{t.num}</b></p>}
      {credits && (
        <div className="pf-credits">
          <p className="pf-rail__label">The poster</p>
          <ul>
            {credits.map((c) => (
              <li key={c.url}><a href={c.url} target="_blank" rel="noopener noreferrer">{c.work}</a>. {c.licence}.</li>
            ))}
          </ul>
        </div>
      )}
      <nav className="pf-neighbours" aria-label="Neighbouring transmissions">
        {[older && { t: older, rel: 'Before it' }, newer && { t: newer, rel: 'After it' }].filter(Boolean).map((n) => {
          const { t: o, rel } = n as { t: Transmission; rel: string };
          return (
            <Link key={o.slug} to={`/blog/${o.slug}`} className="pf-neighbour">
              {o.hybrid && <img src={o.hybrid} alt="" loading="lazy" />}
              <span className="pf-neighbour__rel">{rel}</span>
              <span className="pf-neighbour__num"><span className="tx-tx">TX_</span>{o.num}</span>
              <span className="pf-neighbour__title">{o.title}</span>
            </Link>
          );
        })}
      </nav>
      <a className="tx-rss pf-rss" href="/feed.xml">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h2v2H2zM2 6h2v2H2zM6 2h2v2H6zM2 10h4v4H2zM6 6h2v2H6zM8 8h2v2H8zM10 2h2v2h-2zM10 10h2v4h-2zM12 4h2v6h-2zM6 10h2v4H6zM8 4h2v2H8z" /></svg>
        <span>RSS feed</span>
      </a>
    </footer>
  );
}

/** The shared frame alone, for a transmission that has no stage of its own. */
export function Plain({ t, Body }: { t: Transmission; Body: ComponentType<{ components?: MDXComponents }> }) {
  return (
    <div className="tx-world pf">
      <Arrival t={t} />
      <div className="pf-body">
        <article className="pf-text"><Body /></article>
        <Rail t={t} />
      </div>
      <EndOfTransmission t={t} />
    </div>
  );
}
