import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import NotFound from './NotFound';
import useDocumentMeta from '../hooks/useDocumentMeta';
import { poemBySlug } from '../data/poems';
import { IN_BOOK, READINGS, type Poem } from './poetry/data';
import { useBook } from './poetry/book';
import { Frame, Neighbours, Scrape, Verse } from './poetry/parts';
import { bookHref, hash, revised, seeded } from './poetry/lib';

/**
 * One poem on its own route, so a single piece can be linked, shared and
 * scraped on its own terms. The date and the note sit out in the open ground
 * either side of the verse; a poem that began in Obvious Culprits carries a
 * dagger to it, and when the site's text has been revised from the book's, the
 * earlier text stands in the margin.
 */

/** The title, staged by poem: Strawberry's letters scattered in its red,
 *  Spade's lines stepped down the page in green, the ghazal set plain and
 *  small, and every other title's words pushed apart by a seed. The dagger
 *  rides inside the last word so it never strands on a line of its own. */
function Title({ poem, footnote }: { poem: Poem; footnote?: boolean }) {
  const rnd = seeded(hash(poem.slug));
  const mark = footnote ? <sup className="pg-fn-mark"><a href="#pg-fn" aria-label="Footnote: in Obvious Culprits">†</a></sup> : null;
  const last = (n: number, i: number) => (i === n - 1 ? mark : null);
  let body: ReactNode;
  if (poem.slug === 'strawberry') {
    const cs = [...poem.title];
    body = cs.map((c, i) => <span key={i} style={{ '--y': `${((rnd() - 0.5) * 0.5).toFixed(2)}em` } as CSSProperties}>{c}{last(cs.length, i)}</span>);
  } else if (poem.slug === 'a-ghazal-for-gaza') {
    body = <>{poem.title}{mark}</>;
  } else if (poem.slug === 'a-spade-of-leaves-for-your-tears') {
    const ls = ['A Spade', 'of Leaves', 'for Your', 'Tears'];
    body = ls.map((l, i) => <span key={i} style={{ '--k': i } as CSSProperties}>{l}{last(ls.length, i)}</span>);
  } else {
    const ws = poem.title.split(' ');
    body = ws.map((w, i) => <span key={i} style={{ '--in': `${Math.round(rnd() * 58)}%` } as CSSProperties}>{w}{last(ws.length, i)}</span>);
  }
  return <h1 className="pg-poem__title" data-stage={poem.slug}>{body}</h1>;
}

const clock = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;

/** The author reading. Nothing loads until it is asked for, and it never
 *  plays on its own. */
function Reading({ src, secs, title }: { src: string; secs: number; title: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  const [t, setT] = useState(0);
  const [len, setLen] = useState(secs);
  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    // A browser that refuses (no user gesture it trusts) leaves it paused,
    // which the control already shows; there is nothing else to say.
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  };
  return (
    <div className={`pg-listen ${on ? 'is-on' : ''}`} style={{ '--p': Math.min(1, t / len) } as CSSProperties}>
      <button type="button" onClick={toggle} aria-label={`${on ? 'Pause' : 'Play'} the author reading ${title}`}>
        <span className="pg-listen__glyph" aria-hidden="true">{on ? '❚❚' : '▶'}</span>
        <span>{on ? 'listening' : 'hear me read it'}</span>
      </button>
      <span className="pg-listen__time">{t > 0 ? `${clock(t)} / ` : ''}{clock(len)}</span>
      <span className="pg-listen__bar" aria-hidden="true" />
      <audio ref={ref} src={src} preload="none"
        onLoadedMetadata={(e) => setLen(e.currentTarget.duration || secs)}
        onPlay={() => setOn(true)} onPause={() => setOn(false)}
        onEnded={() => { setOn(false); setT(0); }}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} />
    </div>
  );
}

function Poem({ poem }: { poem: Poem }) {
  const book = useBook();
  // Where the poem sits in the book is known without the book; whether the
  // site's text was revised from it is decided from the book's own lines.
  const b = IN_BOOK[poem.slug];
  const inBook = b && book.poems.find((x) => x.slug === b.slug);
  const earlier = inBook && revised(poem, inBook) ? inBook : undefined;
  const wide = poem.wide || poem.shape;
  const reading = READINGS[poem.slug];
  const date = new Date(poem.date + 'T12:00').toLocaleDateString('en-CA', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <article className={`pg-poem ${wide ? 'pg-poem--wide' : ''} ${earlier ? 'has-earlier' : ''}`}>
      <Scrape className="pg-poem__head"><Title poem={poem} footnote={!!b} /></Scrape>
      <div className="pg-poem__field">
        {earlier ? (
          <Scrape as="aside" className="pg-earlier">
            <Link className="pg-label" to={bookHref(earlier)}>Obvious Culprits {earlier.part}.{earlier.n}, the earlier text</Link>
            <div className="pg-earlier__lines">{earlier.lines.map((l, i) => (l ? <span key={i}>{l}</span> : <i key={i} />))}</div>
          </Scrape>
        ) : (
          <Scrape as="p" className="pg-island pg-island--date">{date}</Scrape>
        )}
        <Scrape className="pg-sheet">
          {reading && <Reading {...reading} title={poem.title} />}
          <Verse poem={poem} className="pg-verse" />
          {b && (
            <p className="pg-fn" id="pg-fn">
              <span aria-hidden="true">†</span>{' '}
              {earlier
                ? <>An earlier, longer version is in <Link to={bookHref(b)}>Obvious Culprits, {b.part}.{b.n}</Link>; it stands in the margin.</>
                : <>Also in <Link to={bookHref(b)}>Obvious Culprits, {b.part}.{b.n}</Link>, as here.</>}
            </p>
          )}
        </Scrape>
        <Scrape as="aside" className="pg-island pg-island--note">
          {earlier && <p className="pg-island__date">{date}</p>}
          {poem.award && <p className="pg-island__award">{poem.award}</p>}
          <p>{poem.note}</p>
        </Scrape>
      </div>
      <Scrape className="pg-next-wrap"><Neighbours poem={poem} /></Scrape>
    </article>
  );
}

export default function PoemPage() {
  const { slug = '' } = useParams();
  const poem = poemBySlug(slug);

  // Called unconditionally (rules of hooks); falls back for the missing case.
  useDocumentMeta(
    poem ? `${poem.title} ✦ Srihith Jarabana` : 'Not Found ✦ Srihith Jarabana',
    poem?.blurb
  );

  if (!poem) return <NotFound />;
  return (
    <PageTransition>
      <Frame view="poem" stage={poem.slug}>
        <Poem key={poem.slug} poem={poem} />
      </Frame>
    </PageTransition>
  );
}
