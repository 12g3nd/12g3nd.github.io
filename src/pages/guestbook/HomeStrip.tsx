import type { GuestbookEntry } from '../../types/guestbook';
import Autograph from './Autograph';
import { COPY } from './yearbook';

/* Styled by yearbook.css, which Guestbook.tsx imports; every page is bundled
 * eagerly, so it is always there.
 *
 * The Home preview: one leaf torn from the back pages, the three newest
 * signatures down it in a single column, on the same navy cover. */
export default function HomeStrip({
  entries,
  loading,
  error,
  retry,
}: {
  entries: GuestbookEntry[];
  loading: boolean;
  error: string | null;
  retry: () => void;
}) {
  return (
    <div className="yb yb--strip">
      <div className="yb-leaf yb-leaf--strip">
        {loading && <div className="yb-strip-wait" aria-label="Loading" />}
        {!loading && error && (
          // The browser's own message ("Failed to fetch") means nothing to a
          // visitor; it stays in the tooltip for whoever is debugging.
          <p className="yb-strip-note" role="status" title={error}>
            {COPY.offline}{' '}
            <button type="button" onClick={retry}>{COPY.retry}</button>
          </p>
        )}
        {!loading && !error && entries.length === 0 && <p className="yb-strip-note">{COPY.empty}</p>}
        {!loading && !error && entries.length > 0 && (
          <div className="yb-scrawl">
            {entries.slice(0, 3).map((e) => <Autograph key={e.id} e={e} dates={false} narrow />)}
          </div>
        )}
      </div>
    </div>
  );
}
