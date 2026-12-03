import type { GuestbookEntry } from '../../types/guestbook';
import Autograph from './Autograph';
import Corner from './Corner';

/** One page of the back pages. The page that holds the blank corner is the
 *  only one whose heading is read out; the rest repeat it as print. */
export default function Leaf({
  rows,
  dates,
  narrow,
  folio,
  sign,
  heading = 'Autographs',
  long,
}: {
  rows: GuestbookEntry[];
  dates: boolean;
  narrow: boolean;
  folio?: number;
  sign?: boolean;
  heading?: string;
  long?: boolean;
}) {
  return (
    <div className={`yb-leaf${long ? ' yb-leaf--long' : ''}`}>
      <h2 className="yb-print" aria-hidden={!sign}>{heading}</h2>
      <div className={`yb-scrawl${sign ? ' yb-scrawl--sign' : ''}`}>
        {sign && <Corner />}
        {rows.map((e) => <Autograph key={e.id} e={e} dates={dates} narrow={narrow} />)}
      </div>
      {folio !== undefined && <span className="yb-folio" aria-hidden="true">{folio}</span>}
    </div>
  );
}
