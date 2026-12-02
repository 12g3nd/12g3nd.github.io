import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import useDocumentMeta from '../hooks/useDocumentMeta';
import { routeMeta } from '../data/routeMeta';
import Title from './blog/Title';
import PaleBlueDot from './blog/PaleBlueDot';
import { Leader, TapeCard } from './blog/Tape';
import Dial from './blog/Tuner';
import type { Painter } from './blog/Tuner';
import StationLog from './blog/StationLog';
import Colophon from './blog/Colophon';
import { pad2, reduced, stamp, transmissions } from './blog/data';
import './blog/index.css';

/**
 * The transmissions, as a ground station receiving them.
 *
 * Everything received rides one sprocketed tape, newest first, each poster
 * built from public-domain archive images and torn by a band of colour signal.
 * A dial under it tunes along the tape, every station placed by the real date
 * it arrived. Tuning re-scans that poster out of the static, line by line, and
 * draws it into the waterfall under the dial; the readout below says what came
 * in and links to it. Then the full log, and a sign-off.
 *
 * Adding a transmission only lengthens the tape and the log, and moves the
 * leader's number on: nothing reflows. The world is fixed: it does not read
 * the site's theme tokens, so the theme toggle does not reach inside it.
 */
export default function Blog() {
  useDocumentMeta(routeMeta.blog.title, routeMeta.blog.description);

  const [sel, setSel] = useState(transmissions[0].num);
  const [scanKey, setScanKey] = useState(0);
  const [pct, setPct] = useState(0);
  const cards = useRef(new Map<string, HTMLLIElement>());
  const painter = useRef<Painter | null>(null);
  const idx = transmissions.findIndex((x) => x.num === sel);
  const t = transmissions[idx] ?? transmissions[0];

  const tune = useCallback((num: string) => {
    setSel(num);
    setScanKey((k) => k + 1);
    cards.current.get(num)?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  }, []);

  // reduced motion: there is no scan to follow, so draw the poster's trace in one go
  useEffect(() => {
    if (reduced() && t.hybrid) painter.current?.still(t.hybrid);
  }, [t]);

  const onProgress = useCallback((p: number, row: Uint8ClampedArray | null) => {
    setPct(Math.round(p * 100));
    if (row) painter.current?.row(row);
  }, []);

  const locked = pct === 100 || reduced() || !t.hybrid;

  return (
    <PageTransition>
      <div className="tx-world">
        <header className="tx-head">
          <Title />
          <div className="tx-head__side">
            <p className="tx-motto">Ramblings sent outward from a guy stuck on a <PaleBlueDot />.</p>
            {/* Plain anchor, not react-router Link: feed.xml is a real file
                emitted next to index.html, so this has to leave the SPA. */}
            <a className="tx-rss" href="/feed.xml">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2 2h2v2H2zM2 6h2v2H2zM6 2h2v2H6zM2 10h4v4H2zM6 6h2v2H6zM8 8h2v2H8zM10 2h2v2h-2zM10 10h2v4h-2zM12 4h2v6h-2zM6 10h2v4H6zM8 4h2v2H8z" />
              </svg>
              <span>RSS feed</span>
            </a>
          </div>
        </header>

        <div className="tx-tape-wrap">
          <ol className="tx-tape" aria-label="Every transmission received, newest first">
            <Leader />
            {transmissions.map((x) => (
              <TapeCard key={x.slug} t={x} on={x.num === sel} scanKey={scanKey} onTune={() => tune(x.num)} onProgress={onProgress}
                cardRef={(el) => { if (el) cards.current.set(x.num, el); else cards.current.delete(x.num); }} />
            ))}
          </ol>
        </div>

        <div className="tx-tuner">
          <button type="button" className="tx-knob" aria-label="Tune to the next older transmission"
            onClick={() => tune(transmissions[Math.min(transmissions.length - 1, idx + 1)].num)}
            style={{ ['--turn' as string]: `${(idx / Math.max(1, transmissions.length - 1)) * 300 - 150}deg` }}>
            <span />
          </button>
          <Dial sel={sel} onTune={tune} painter={painter} />
          <div className="tx-lcd" aria-live="polite">
            <span>RX {t.num}</span>
            <span>{locked ? 'LOCKED' : `${pad2(pct)}%`}</span>
          </div>
        </div>

        <section className="tx-readout" aria-live="polite" aria-label="Tuned transmission">
          <p className="tx-bignum" aria-hidden="true"><span className="tx-tx">TX_</span>{t.num}</p>
          <article>
            <p className="tx-meta">
              <span>Transmission {t.num}</span>
              <time dateTime={t.date}>{stamp(t.date)}</time>
              <span>{t.words.toLocaleString('en')} words</span>
              <span>{t.minutes} min</span>
            </p>
            <h2 className="tx-readout__title"><Link to={`/blog/${t.slug}`}>{t.title}</Link></h2>
            {t.subtitle && <p className="tx-readout__sub">{t.subtitle}</p>}
            <p className="tx-readout__abs">{t.abstract}</p>
            <Link to={`/blog/${t.slug}`} className="tx-go">Receive transmission {t.num}</Link>
          </article>
        </section>

        <StationLog sel={sel} />
        <Colophon />
      </div>
    </PageTransition>
  );
}
