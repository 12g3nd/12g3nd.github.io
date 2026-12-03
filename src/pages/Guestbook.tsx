import { useState } from 'react';
import PageTransition from '../components/PageTransition';
import useDocumentMeta from '../hooks/useDocumentMeta';
import { routeMeta } from '../data/routeMeta';
import useGuestbook from '../hooks/useGuestbook';
import Leaf from './guestbook/Leaf';
import { COPY, FIRST_LEFT, PER_PAGE, useNarrow, usePaging } from './guestbook/yearbook';
import './guestbook/index.css';

/* The guestbook as the back pages of a yearbook: everyone's signature at
 * their own angle in whatever pen was going round, and a blank corner on the
 * first page to sign in. A world of its own, like /blog: it reads none of the
 * site's theme tokens, so the theme toggle does not reach inside it. */
export default function Guestbook() {
  const { entries, loading, error, retry } = useGuestbook();
  /* Not persisted on purpose. Hidden is the state this page should open in
     every time; remembering one curious click would quietly make the reveal
     the default forever. Paging resets the same way, in usePaging. */
  const [dates, setDates] = useState(false);
  const narrow = useNarrow(860);
  const p = usePaging(entries);

  useDocumentMeta(routeMeta.guestbook.title, routeMeta.guestbook.description);

  const go = (n: number) => {
    p.setPage(n);
    document.querySelector('.yb-book')?.scrollIntoView({ block: 'start' });
  };
  const cut = p.page === 0 ? FIRST_LEFT : PER_PAGE;
  // Counted from the page the visitor signs on, which is page 1.
  const folio = 1 + p.page * 2;
  const ok = !loading && !error;

  return (
    <PageTransition>
      <div className="yb">
        <header className="yb-head">
          <h1 className="yb-title">Guestbook</h1>
          {/* Ribbon bookmarks, hanging over the top edge of the book. */}
          <div className="yb-tabs">
            <button type="button" className="yb-tabs__btn" aria-pressed={dates} onClick={() => setDates((v) => !v)}>
              {COPY.dates}
            </button>
            {p.paged && (
              <button type="button" className="yb-tabs__btn" aria-pressed={p.infinite} onClick={p.toggleInfinite}>
                {COPY.infinite}
              </button>
            )}
          </div>
        </header>

        {loading && (
          <div className="yb-book" aria-label="Loading">
            <div className="yb-leaf" />
            {!narrow && <div className="yb-leaf" />}
          </div>
        )}

        {!loading && error && (
          // The browser's own message ("Failed to fetch") means nothing to a
          // visitor; it stays in the tooltip for whoever is debugging.
          <p className="yb-notice" title={error}>
            {COPY.offline} <button type="button" onClick={retry}>{COPY.retry}</button>
          </p>
        )}

        {ok && !p.infinite && (
          <div className={`yb-book${narrow ? ' yb-book--single' : ''}`} key={p.page}>
            <Leaf rows={p.visible.slice(0, cut)} dates={dates} narrow={narrow} folio={folio} sign={p.page === 0} />
            <Leaf rows={p.visible.slice(cut)} dates={dates} narrow={narrow} folio={folio + 1} heading="Keep in Touch" />
          </div>
        )}

        {ok && p.infinite && (
          // Unbound: one long page that everyone signed, top to bottom.
          <div className="yb-long">
            <Leaf rows={entries} dates={dates} narrow={narrow} sign long />
            <p className="yb-end">That's everyone. {entries.length} entries.</p>
          </div>
        )}

        {ok && entries.length === 0 && <p className="yb-end">{COPY.empty}</p>}

        {ok && p.paged && !p.infinite && (
          <nav className="yb-pager" aria-label="Guestbook pages">
            <button type="button" className="yb-pager__step" onClick={() => go(p.page - 1)} disabled={p.page === 0}>
              {COPY.newer}
            </button>
            <ol className="yb-pager__pages">
              {Array.from({ length: p.pages }, (_, n) => (
                <li key={n}>
                  <button
                    type="button"
                    className="yb-pager__page"
                    onClick={() => go(n)}
                    aria-current={n === p.page ? 'page' : undefined}
                    aria-label={`Page ${n + 1}`}
                  >
                    {n + 1}
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" className="yb-pager__step" onClick={() => go(p.page + 1)} disabled={p.page === p.pages - 1}>
              {COPY.older}
            </button>
          </nav>
        )}
      </div>
    </PageTransition>
  );
}
