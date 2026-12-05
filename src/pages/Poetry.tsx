import { Fragment, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import useDocumentMeta from '../hooks/useDocumentMeta';
import { routeMeta } from '../data/routeMeta';
import { IN_PRINT, POEMS, PROSE, archiveOf, type Poem } from './poetry/data';
import { CREDO, LOVED, THREAD, type Loved } from './poetry/words';
import { Frame, Scrape } from './poetry/parts';
import { bookHref, lineCount, seeded, to, year } from './poetry/lib';
// Every /poetry stylesheet, imported once from here; see the comment at the
// top of that file before reordering.
import './poetry/index.css';

/* The collection. Obvious Culprits runs faint under the page; the author's
 * line, in the largest capitals, and the poem titles, at sizes taken from how
 * long each poem is, sit in places scraped clear of it. One item to a line, so
 * the line and the titles never share a row, and the titles alternate between
 * a left page and a right. */

type Item = { kind: 'thread'; text: string } | { kind: 'poem'; poem: Poem; n: number };
/** The line's fragments spread evenly through the poems, newest first. */
function weave(): Item[] {
  const out: Item[] = [];
  let k = 0;
  POEMS.forEach((poem, i) => {
    while (k < THREAD.length && Math.round((k * POEMS.length) / THREAD.length) <= i) out.push({ kind: 'thread', text: THREAD[k++] });
    out.push({ kind: 'poem', poem, n: i });
  });
  while (k < THREAD.length) out.push({ kind: 'thread', text: THREAD[k++] });
  return out;
}

/** Big, and bigger for the longer poems. */
const sizeOf = (p: Poem) => 2.4 + Math.max(0, lineCount(p.slug) - 10) * 0.095;

function Spread() {
  const items = weave();
  const rnd = seeded(1897);
  return (
    <div className="pg-spread">
      {items.map((it, i) => {
        const style = { '--i': i, '--in': `${Math.round(rnd() * 34)}%`, '--drop': `${(1.2 + rnd() * 1.6).toFixed(2)}rem` } as CSSProperties;
        if (it.kind === 'thread') {
          // The page's title is a word of the author's line, set like the
          // rest of it with a hint of red behind.
          const [before, after] = it.text.split('poems');
          return after === undefined
            ? <Scrape as="p" key={i} className="pg-thread" style={style}>{it.text}</Scrape>
            : <Scrape key={i} className="pg-thread" style={style}>{before}<h1 className="pg-poems">poems</h1>{after}</Scrape>;
        }
        const { poem: p, n } = it;
        return (
          <Scrape key={p.slug} className={`pg-title pg-title--${n % 2 ? 'l' : 'r'} ${n % 3 === 1 ? 'is-roman' : ''}`}
            style={{ ...style, '--size': `${sizeOf(p).toFixed(2)}rem` } as CSSProperties}>
            <Link to={to(p.slug)} data-stage={p.slug}>
              <span className="pg-title__t">{p.title}</span>
              <span className="pg-title__y">{year(p)}</span>
            </Link>
          </Scrape>
        );
      })}
    </div>
  );
}

/** The statement, one justified block at the foot of the collection, the
 *  book's door beside it. */
function Credo() {
  return (
    <section className="pg-credo" aria-labelledby="pg-credo-h">
      <Scrape as="p" className="pg-credo__h"><span className="pg-label" id="pg-credo-h">On poetry</span></Scrape>
      <Scrape as="p" className="pg-credo__block">
        {CREDO.flat().map(([t, k], j) => (
          <Fragment key={j}>{j > 0 && ' '}<span className={`pg-credo__${k}`}>{t}</span></Fragment>
        ))}
      </Scrape>
    </section>
  );
}

/** The title opens the Wayback copy, which stays put when a page moves or a
 *  book goes out of print. */
function LovedEntry({ l }: { l: Loved }) {
  const href = archiveOf(l.url) ?? l.url;
  return (
    <span className="pg-loved__item">
      {href
        ? <a className="pg-loved__t" href={href} target="_blank" rel="noreferrer">{l.t}</a>
        : <span className="pg-loved__t">{l.t}</span>}{' '}
      <span className="pg-loved__by">{l.by}</span>
      {l.note && <span className="pg-loved__note">{l.note}</span>}
      {l.book && <span className="pg-loved__book">in <i>{l.book}</i></span>}
    </span>
  );
}

function LovedList() {
  return (
    <section className="pg-loved" aria-labelledby="pg-loved-h">
      <Scrape as="p" className="pg-loved__h"><span className="pg-label" id="pg-loved-h">Poems by other people I love</span></Scrape>
      <Scrape as="p" className="pg-loved__run">
        {LOVED.map((l) => <LovedEntry key={l.t} l={l} />)}
      </Scrape>
      <Scrape as="p" className="pg-hail">
        If you want to talk poetry or writing with me, please <Link to="/#connect">hit me up</Link>.
      </Scrape>
    </section>
  );
}

export default function Poetry() {
  useDocumentMeta(routeMeta.poetry.title, routeMeta.poetry.description);
  return (
    <PageTransition>
      <Frame view="home">
        <Spread />
        <div className="pg-lower">
          <Scrape as="section" className="pg-lower__col">
            <Link className="pg-label" to={to('prose')}>Prose</Link>
            {PROSE.map((w) => <p key={w.title} className="pg-lower__item"><em>{w.title}</em> <span>{w.venue}</span></p>)}
          </Scrape>
          <Scrape as="section" className="pg-lower__col pg-lower__col--r">
            <Link className="pg-label" to={to('in-print')}>In Print</Link>
            {[...new Set(IN_PRINT.map((w) => w.venue))].map((v) => <p key={v} className="pg-lower__venue">{v}</p>)}
          </Scrape>
        </div>
        <div className="pg-foot">
          <Credo />
          {/* The book's one door from here, in a face of its own. */}
          <Link className="pg-door" to={bookHref()}>Obvious Culprits</Link>
        </div>
        <LovedList />
      </Frame>
    </PageTransition>
  );
}
