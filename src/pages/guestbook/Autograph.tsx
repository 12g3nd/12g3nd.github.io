import type { GuestbookEntry } from '../../types/guestbook';
import Ink from './Ink';
import { PENS, fmtNumeric, pick, rng, useFit } from './yearbook';

type Captioned = Pick<GuestbookEntry, 'first_name' | 'last_name' | 'description' | 'created_at'>;

/** The caption the book printed: upright and in the book's own type. The
 *  signature is the only handwriting on the page; a name and three words were
 *  typed, so they are set the way the book sets every other name. */
export function Caption({ e, dates }: { e: Captioned; dates: boolean }) {
  return (
    <div className="yb-cap">
      <h3 className="yb-name">
        {e.first_name} {e.last_name}
      </h3>
      <p className="yb-words">{e.description}</p>
      {dates && <span className="yb-date">{fmtNumeric(e.created_at)}</span>}
    </div>
  );
}

export default function Autograph({ e, dates, narrow }: { e: GuestbookEntry; dates: boolean; narrow: boolean }) {
  // Everything below is seeded by the entry's id, so a signature sits at the
  // same angle, in the same pen, on every visit.
  const r = rng(e.id * 97 + 3);
  const { pen, color } = pick(PENS, e.id);
  const rot = (r() - 0.5) * (narrow ? 6 : 10);
  const dx = (r() - 0.5) * 16;
  // Loose, but never overlapping: each signature only moves inside its own
  // cell. The drop is a margin, so the row grows to hold it rather than the
  // signature spilling into the row below.
  const drop = r() * (narrow ? 1.2 : 2.6);
  const side = pick(['start', 'center', 'end'] as const, e.id * 7 + 1);
  const { box, w, h } = useFit(230, 170);
  return (
    <article className="yb-auto" style={{ marginTop: `${drop.toFixed(2)}rem`, justifySelf: side }}>
      <div className="yb-sig" ref={box} style={{ transform: `translateX(${dx.toFixed(0)}px) rotate(${rot.toFixed(1)}deg)` }}>
        <Ink mode="replay" strokes={e.stroke_data} pen={pen} color={color} width={w} height={h} />
      </div>
      <Caption e={e} dates={dates} />
    </article>
  );
}
