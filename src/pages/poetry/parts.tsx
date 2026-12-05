import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { poemNeighbours } from '../../data/poems';
import { POEM_CONTENT } from '../../data/poemContent';
import { FootnoteList, PoemScope } from '../../components/poetry/footnotes';
import useMediaQuery from '../../hooks/useMediaQuery';
import { AUTHOR, POEMS, poemLines, type Poem } from './data';
import { useBook } from './book';
import { bookAnchor, byPart, to, type View, type WLink } from './lib';

/* What every /poetry page shares: the faint book under it, the patches scraped
 * clear of it, the header, and the pieces more than one page sets (a work's
 * links, the verse, the book as written). The helpers behind them are in
 * lib.ts. */

/* Obvious Culprits has no place here on purpose: it is found through the
 * footnote on each poem that came out of it, and the door at the foot of the
 * collection. */
const PARTS: { seg?: string; label: string; view: View }[] = [
  { label: 'Poems', view: 'home' },
  { seg: 'prose', label: 'Prose', view: 'prose' },
  { seg: 'in-print', label: 'In Print', view: 'print' },
];

/**
 * The book, faint, under every page. On the book's own page it trades places
 * with the collection: the newer poems go faint underneath instead, repeated
 * until they fill the ground.
 */
function Ground({ inverse }: { inverse?: boolean }) {
  const book = useBook();
  return (
    <div className="pg-ground" aria-hidden="true">
      {inverse
        ? Array.from({ length: 8 }, (_, k) => POEMS.map((p) => (
            <p key={k + p.slug}><b>{p.title}</b> {poemLines(p.slug).filter(Boolean).join(' / ')}</p>
          )))
        : book.poems.map((p) => <p key={p.slug}><b>{p.title}</b> {p.lines.filter(Boolean).join(' / ')}</p>)}
    </div>
  );
}

/** A patch scraped clear of the ground: anything that has to read sharp. */
export function Scrape({ children, className = '', style, as: Tag = 'div' }: {
  children: ReactNode; className?: string; style?: CSSProperties; as?: 'div' | 'p' | 'section' | 'aside';
}) {
  return <Tag className={`pg-scrape ${className}`} style={style}>{children}</Tag>;
}

/**
 * The page itself. It suspends until the book is in (book.ts), because the
 * ground is drawn from it. Under reduced motion `is-still` stops every entrance, which
 * is also what the screenshot harness photographs. `stage` colours a staged
 * poem's page (see base.css).
 */
export function Frame({ view, stage, children }: { view: View; stage?: string; children: ReactNode }) {
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  return (
    <div className={`pg ${still ? 'is-still' : ''}`} data-stage={stage}>
      <Ground inverse={view === 'book'} />
      <div className="pg-layer">
        <header className="pg-head">
          <Scrape><Link to={to()} className="pg-head__by">{AUTHOR}</Link></Scrape>
          <Scrape>
            <nav className="pg-parts" aria-label="Parts of the page">
              {PARTS.map((p) => (
                <Link key={p.label} to={to(p.seg)}
                  aria-current={p.view === view || (view === 'poem' && p.view === 'home') ? 'page' : undefined}>
                  {p.label}
                </Link>
              ))}
            </nav>
          </Scrape>
        </header>
        {children}
      </div>
    </div>
  );
}

export function LinkRow({ links, className }: { links: WLink[]; className: string }) {
  return (
    <span className={className}>
      {links.map((l, i) =>
        l.to ? <Link key={i} to={l.to}>{l.label}</Link>
          : <a key={i} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>)}
    </span>
  );
}

/**
 * The verse. Wide poems never wrap and the shape poem never reflows: both
 * scroll sideways inside their own box, and the shape opens centred.
 */
export function Verse({ poem, className = '' }: { poem: Poem; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && poem.shape) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [poem.slug, poem.shape]);
  const kind = poem.shape ? 'pv--shape' : poem.wide ? 'pv--wide' : '';
  return (
    <PoemScope slug={poem.slug}>
      <div className={`pv ${kind} ${className}`}>
        <div className="pv__scroll" ref={ref}>
          <div className="pv__lines">{POEM_CONTENT[poem.slug]}</div>
        </div>
        {poem.footnotes && <FootnoteList notes={poem.footnotes} />}
      </div>
    </PoemScope>
  );
}

export function Neighbours({ poem }: { poem: Poem }) {
  const { prev, next } = poemNeighbours(poem.slug);
  const cell = (p: Poem | undefined, side: 'prev' | 'next') =>
    p ? (
      <Link className={`pg-next__${side}`} to={to(p.slug)}>
        <span>{side === 'prev' ? 'newer' : 'older'}</span> {p.title}
      </Link>
    ) : <span className={`pg-next__${side} is-empty`} aria-hidden="true" />;
  return (
    <nav className="pg-next" aria-label="More poems">
      {cell(prev, 'prev')}
      <Link className="pg-next__all" to={to()}>all poems</Link>
      {cell(next, 'next')}
    </nav>
  );
}

/**
 * Obvious Culprits as written: dedication, five parts, acknowledgements and
 * the note about the author, word for word from the book. Every poem and every
 * line has an id, so a footnote can land on it.
 */
export function BookText() {
  const book = useBook();
  return (
    <div className="pg-text">
      <section className="pg-text__front">
        <div className="pg-text__dedication">{book.dedication.map((l, i) => <p key={i}>{l}</p>)}</div>
      </section>
      {byPart(book).map(({ part, poems }) => (
        <section key={part} className="pg-text__part" id={`oc-part-${part}`} aria-label={`Part ${part}`}>
          <h2 className="pg-text__partno">{part}</h2>
          {poems.map((p) => (
            <article key={p.slug} className="pg-text__poem" id={bookAnchor(p)}>
              <h3 className="pg-text__title">{p.heading}</h3>
              <div className="pg-text__lines">
                {p.lines.map((l, i) => l
                  ? <span key={i} id={bookAnchor(p, i)} className="pg-text__line">{l}</span>
                  : <i key={i} className="pg-text__gap" aria-hidden="true" />)}
              </div>
            </article>
          ))}
        </section>
      ))}
      <section className="pg-text__back">
        <h2 className="pg-text__backhead">Acknowledgements</h2>
        {book.acknowledgements.map((p, i) => <p key={i}>{p}</p>)}
        <h2 className="pg-text__backhead">About the Author</h2>
        {book.about.map((p, i) => <p key={i}>{p}</p>)}
      </section>
    </div>
  );
}
