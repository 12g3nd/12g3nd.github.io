import type { CSSProperties, ReactNode } from 'react';
import { FILMS, coverUrl, lineParts, type Pick } from './data';
import { dims, faceFor, inkOn, spine, type Held } from './objects';

/* Taken off the shelf: the object turns in the hand to its cover, with its
 * facts and my line beside it. The film pile opens the whole Letterboxd log
 * the same way. */

const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso + 'T12:00:00').toLocaleDateString('en-CA', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

/** The line, with any titles it names in italics. */
function Line({ pick }: { pick: Pick }) {
  return <>{lineParts(pick).map((part, i) => (part.title ? <i key={i}>{part.text}</i> : <span key={i}>{part.text}</span>))}</>;
}

export default function InHand({ held, close }: { held: Held; close: () => void }) {
  let body: ReactNode = null;
  let obj: ReactNode = null;

  if (held.type === 'pick') {
    const { pick, shelf, colour } = held;
    const d = dims(pick, shelf);
    const src = coverUrl(pick);
    obj = (
      <div className="bs-hand__obj" style={{ '--w': d.f, '--h': d.h, '--t': d.t, '--c': colour ?? '#5b4636', '--ink': inkOn(colour), '--face': faceFor(pick.id) } as CSSProperties}>
        <span className="bs-hand__front">{src ? <img src={src} alt="" /> : <span className="bs-hand__type">{pick.title}</span>}</span>
        <span className="bs-hand__spine"><span>{pick.title}</span></span>
        <span className="bs-hand__pages" />
      </div>
    );
    body = (
      <>
        <h2>{pick.title}</h2>
        <p className="bs-hand__by">{[pick.by, pick.year].filter(Boolean).join(', ')}</p>
        <p className="bs-hand__facts">{pick.medium}{pick.pages ? `, ${pick.pages} pages, ${spine(pick.pages)} mm thick` : ''}</p>
        {pick.line && <p className="bs-hand__line"><Line pick={pick} /></p>}
        {pick.id === 'neal-fun' && <a href="https://neal.fun" target="_blank" rel="noreferrer">neal.fun ↗</a>}
      </>
    );
  } else {
    body = (
      <>
        <h2>Watched lately</h2>
        <p className="bs-hand__by">Logged on Letterboxd, newest on top.</p>
        <ol className="bs-hand__list bs-hand__list--films">
          {FILMS.map((f) => (
            <li key={f.link}>
              <a href={f.link} target="_blank" rel="noreferrer">{f.title}</a> <span>{f.year}</span>
              <span className="bs-hand__stars" aria-label={`${f.rating} out of 5`}>{f.stars}{f.liked ? ' ♥' : ''}</span>
              <span>{fmtDate(f.logged)}</span>
            </li>
          ))}
        </ol>
        <a href="https://letterboxd.com/solder/" target="_blank" rel="noreferrer">All of it on Letterboxd ↗</a>
      </>
    );
  }

  return (
    <div className="bs-hand" role="dialog" aria-modal="true" aria-label="Taken off the shelf" onClick={close}>
      <div className={`bs-hand__inner${obj ? '' : ' is-list'}`} onClick={(e) => e.stopPropagation()}>
        {obj && <div className="bs-hand__stage">{obj}</div>}
        <div className="bs-hand__card">
          {body}
          <button type="button" className="bs-hand__back" onClick={close} autoFocus>Put it back</button>
        </div>
      </div>
    </div>
  );
}
