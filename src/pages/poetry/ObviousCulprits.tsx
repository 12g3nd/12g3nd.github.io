import { Fragment } from 'react';
import PageTransition from '../../components/PageTransition';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { routeMeta } from '../../data/routeMeta';
import { BOOK_PDF, BOOK_PDF_NOTE } from './data';
import { useBook } from './book';
import { BOOK_NOTE } from './words';
import { BookText, Frame, Scrape } from './parts';
import { bookAnchor, byPart } from './lib';

/**
 * The book, whole. Deliberately absent from the parts nav: it is reached from
 * the dagger on each poem that came out of it and from the door at the foot of
 * the collection. Here the layers trade places, and the newer poems run faint
 * underneath. A link to a poem or a line in it (#oc-<slug>, #oc-<slug>-l<n>)
 * lands through ScrollRestoration, which waits for the target to mount.
 */
export default function ObviousCulprits() {
  useDocumentMeta(routeMeta.poetryBook.title, routeMeta.poetryBook.description);
  const book = useBook();
  return (
    <PageTransition>
      <Frame view="book">
        <section className="pg-book">
          <Scrape className="pg-book__head"><h1><span>Obvious</span> <span>Culprits</span></h1></Scrape>
          <div className="pg-book__intro">
            <Scrape as="p" className="pg-book__note">{BOOK_NOTE}</Scrape>
            {/* The one obvious thing on a hidden page. */}
            <Scrape className="pg-book__pdf">
              <a href={BOOK_PDF} target="_blank" rel="noreferrer">
                <span className="pg-book__pdf-t">The whole book, as a PDF</span>
                <span className="pg-book__pdf-m">{BOOK_PDF_NOTE}</span>
              </a>
            </Scrape>
          </div>
          <Scrape as="p" className="pg-stars">
            {byPart(book).map(({ part, poems }) => (
              <Fragment key={part}>
                <a href={`#oc-part-${part}`}><b>{part}</b></a>
                {poems.map((p) => <a key={p.slug} href={`#${bookAnchor(p)}`}>{p.title}</a>)}
              </Fragment>
            ))}
          </Scrape>
          <Scrape className="pg-sheet pg-sheet--book"><BookText /></Scrape>
        </section>
      </Frame>
    </PageTransition>
  );
}
