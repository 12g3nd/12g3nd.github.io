import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import useNowPlaying from '../../hooks/useNowPlaying';
import { FILMS, LAETUS, PLAYLISTS, SHELVES, SITES, coverUrl, type Pick, type Shelf } from './data';
import { dims, faceFor, inkOn, mm, useSpineColours, type Held } from './objects';
import InHand from './InHand';
import Player from './Player';
import { useShelfZoom } from './zoom';

/* The bookcase that is the whole of /media. Built as real boxes in CSS 3D and
 * seen a little from one side, so it has depth. The case holds still: only
 * the thing you point at moves. Books and cases stand fanned, turned most of
 * the way toward you, so their covers show before anyone points at them;
 * pointing at one slides it forward and squares its cover to you. Records
 * sit in a crate you flip through. The word MEDIA stands on top of the case
 * as painted wooden letters, and what each shelf is for is painted on the
 * wall beside it. The cassette player stands on the bottom shelf with the
 * crates; the two playlists are sticky notes on the wall there, and the one
 * you press goes into the deck. Resting the pointer on a shelf zooms the
 * case in on it (zoom.ts). */

const ALL = SHELVES.flatMap((s) => s.picks);
/* Each letter of the sign painted its own colour, like a set of wooden
   letters bought one at a time. */
const SIGN: [string, string][] = [['M', '#b5452f'], ['E', '#d39b2a'], ['D', '#3f7f6e'], ['I', '#2f5d8a'], ['A', '#8a4a7a']];
/* How far the books stand turned toward you, in degrees. */
const FAN = 62;
const by = (key: string) => SHELVES.find((s) => s.key === key)!;
const coarse = () => window.matchMedia('(pointer: coarse)').matches;

/** A box in shelf coordinates: x is its thickness, y its height, z its depth.
 * Two faces, spine and cover. The top only ever showed as a hairline from this
 * height, and every face is one more plane the browser sorts whenever
 * anything in the case moves. */
function Box({ t, h, f, spine, cover, colour, left = 0 }: { t: number; h: number; f: number; spine: ReactNode; cover: ReactNode; colour: string; left?: number }) {
  const face = (w: number, hh: number, transform: string, children: ReactNode, cls: string) => (
    <span className={`s3-face ${cls}`} style={{ width: mm(w), height: mm(hh), left: mm((t - w) / 2), top: mm((h - hh) / 2), transform }}>{children}</span>
  );
  return (
    <span className="s3-box" style={{ width: mm(t), height: mm(h), left: mm(left), '--c': colour} as CSSProperties}>
      {face(t, h, `translateZ(${mm(f / 2)})`, spine, 's3-face--spine')}
      {face(f, h, `rotateY(-90deg) translateZ(${mm(t / 2)})`, cover, 's3-face--cover')}
    </span>
  );
}

/** `fan` stands the object turned that many degrees toward the viewer, its
 * cover showing, and overlapping its neighbour; 0 is spine out. */
function Item({ pick, shelf, colour, open, fan = 0, show = 0.6 }: { pick: Pick; shelf: Shelf; colour?: string; open: (h: Held) => void; fan?: number; show?: number }) {
  const d = dims(pick, shelf);
  const a = (fan * Math.PI) / 180;
  /* Its footprint turned, of which `show` stays clear of the next one. */
  const w = fan ? Math.round((d.t * Math.cos(a) + d.f * Math.sin(a)) * show) : d.t;
  const [pulled, setPulled] = useState(false);
  const src = coverUrl(pick);
  const c = colour ?? '#5b4636';
  const click = () => {
    if (coarse() && !pulled) { setPulled(true); return; }
    open({ type: 'pick', pick, shelf, colour });
  };
  return (
    <button
      type="button"
      className={`s3-item s3-item--${shelf.kind}${fan ? ' s3-item--fan' : ''}${pulled ? ' is-pulled' : ''}`}
      style={{ width: mm(w), height: mm(d.h), '--pull': mm(110 + d.f * 0.5), '--rest': `${fan}deg`, '--ink': inkOn(colour), '--face': faceFor(pick.id) } as CSSProperties}
      onClick={click}
      onBlur={() => setPulled(false)}
      aria-label={`${pick.title}${pick.by ? `, ${pick.by}` : ''}`}
    >
      <Box
        t={d.t} h={d.h} f={d.f} colour={c} left={(w - d.t) / 2}
        spine={<span className="s3-spine"><span className="s3-spine__t">{pick.title}</span>{pick.by && d.t >= 12 && <span className="s3-spine__b">{pick.by.split(' ft. ')[0].split(' ').slice(-1)[0]}</span>}</span>}
        cover={src ? <img src={src} alt="" loading="lazy" /> : <span className="s3-type">{pick.title}</span>}
      />
    </button>
  );
}

/** Records leaning back in a crate. Flip the front one forward to see the next. */
function Crate({ shelf, w, open, scale = 1 }: { shelf: Shelf; w: number; open: (h: Held) => void; scale?: number }) {
  const [front, setFront] = useState(0);
  const size = Math.round(dims(shelf.picks[0], shelf).h * scale);
  return (
    <div className="s3-crate" style={{ width: mm(w), height: mm(size * 0.95) }}>
      <div className="s3-crate__back" aria-hidden="true" />
      {shelf.picks.map((p, i) => {
        const pos = i - front;
        return (
          <button
            key={p.id} type="button"
            className="s3-sleeve"
            data-pos={pos < 0 ? 'past' : pos === 0 ? 'front' : pos < 5 ? 'behind' : 'far'}
            style={{ width: mm(size), height: mm(size), '--i': pos, left: mm((w - size) / 2) } as CSSProperties}
            onClick={() => (pos === 0 ? open({ type: 'pick', pick: p, shelf }) : setFront(i))}
            tabIndex={pos === 0 ? 0 : -1}
            aria-label={`${p.title}, ${p.by}`}
          >
            <img src={coverUrl(p)} alt="" loading="lazy" />
          </button>
        );
      })}
      {/* After the sleeves, for the same reason as the board's edge. */}
      <div className="s3-crate__bin" aria-hidden="true" />
      <div className="s3-crate__flip">
        <button type="button" onClick={() => setFront((f) => Math.max(0, f - 1))} disabled={front === 0} aria-label="Flip back">‹</button>
        <span>{front + 1}/{shelf.picks.length}</span>
        <button type="button" onClick={() => setFront((f) => Math.min(shelf.picks.length - 1, f + 1))} disabled={front === shelf.picks.length - 1} aria-label="Flip forward">›</button>
      </div>
    </div>
  );
}

/** What a bay is for, painted on the wall beside it in one word. */
type Wall = { word: string; side: 'l' | 'r' };

function Board({ h, label, children, wall }: { h: number; label: string; children: ReactNode; wall?: Wall }) {
  return (
    <div className="s3-bay" style={{ height: mm(h) }} role="group" aria-label={label}>
      {wall && (
        <p className={`s3-wall s3-wall--${wall.side}`}>
          <span className="s3-wall__word">{wall.word}</span>
        </p>
      )}
      {/* The board's top is painted on the bay's back as the floor running
          away from you, not built as a flat plane: Firefox drew any such
          plane over the things standing on it, whatever their depth. */}
      <span className="s3-floor" aria-hidden="true" />
      <div className="s3-bay__row">{children}</div>
      <div className="s3-board" aria-hidden="true"><span className="s3-board__edge" /></div>
    </div>
  );
}

/** The cassette player, drawn in px, shrunk to stand on the shelf at the
 * case's scale. Measured once and again only when the case is resized. */
function Deck({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ k: 1, h: 0 });
  useLayoutEffect(() => {
    const b = box.current, el = inner.current;
    if (!b || !el) return;
    const measure = () => {
      const k = b.clientWidth / el.offsetWidth;
      setFit((f) => (Math.abs(f.k - k) < 0.001 && f.h === el.offsetHeight ? f : { k, h: el.offsetHeight }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(b);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="s3-deck" ref={box} style={{ height: fit.h * fit.k }}>
      <div className="s3-deck__inner" ref={inner} style={{ transform: `scale(${fit.k})` }}>{children}</div>
    </div>
  );
}

export default function Bookcase() {
  const colours = useSpineColours(ALL);
  const [held, setHeld] = useState<Held | null>(null);
  const now = useNowPlaying();
  const [tape, setTape] = useState(LAETUS);
  const { room, scene } = useShelfZoom(!held);
  useEffect(() => {
    if (!held) return;
    const on = (e: KeyboardEvent) => e.key === 'Escape' && setHeld(null);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [held]);

  const row = (keys: string[], show?: number) =>
    keys.flatMap((k) => by(k).picks.map((p) => <Item key={p.id} pick={p} shelf={by(k)} colour={colours[p.id]} open={setHeld} fan={FAN} show={show} />));
  const gap = (w: number) => <span className="s3-gap" style={{ width: mm(w) }} />;
  const web = by('web').picks[0];

  return (
    <div className="s3">
      <div className="s3-room" ref={room}>
        <div className="s3-scene" ref={scene}>
          <div className="s3-case" style={{ width: mm(1100 + 44) }}>
            <h1 className="s3-sign" aria-label="Media">
              {[0, 1, 2, 3, 4].map((z) => (
                <span key={z} className="s3-sign__layer" style={{ '--z': z } as CSSProperties} aria-hidden="true">
                  {SIGN.map(([l, c]) => <span key={l} style={{ '--lc': c } as CSSProperties}>{l}</span>)}
                </span>
              ))}
              <span className="s3-sign__shadow" aria-hidden="true" />
            </h1>
            <span className="s3-side s3-side--l" aria-hidden="true" />
            <span className="s3-side s3-side--r" aria-hidden="true" />
            <span className="s3-crown" aria-hidden="true" />

            <Board h={260} label="Watched lately" wall={{ word: 'Lately', side: 'l' }}>
              {FILMS.slice(0, 3).map((f, i) => (
                <a key={f.link} className="s3-poster" href={f.link} target="_blank" rel="noreferrer"
                  style={{ width: mm(135), height: mm(190), '--lean': `${-8 + i * 3}deg` } as CSSProperties}
                  aria-label={`${f.title}, logged on Letterboxd`}>
                  {f.poster && <img src={f.poster} alt="" loading="lazy" />}
                </a>
              ))}
              {gap(30)}
              <button type="button" className="s3-pile" style={{ width: mm(190) }} onClick={() => setHeld({ type: 'films' })}
                aria-label={`Every film logged, ${FILMS.length}`}>
                {FILMS.slice(3, 10).map((f, i) => (
                  <span key={f.link} className="s3-pile__case" style={{ height: mm(14), '--shift': `${((i * 37) % 9) - 4}px` } as CSSProperties}>{f.title}</span>
                ))}
              </button>
              <span className="s3-tag" style={{ marginLeft: mm(20) }}>{FILMS.length} logged</span>
              <div className="s3-notes" role="group" aria-label="Sites worth an afternoon">
                <button type="button" className="s3-note" onClick={() => setHeld({ type: 'pick', pick: web, shelf: by('web') })}>{web.title}</button>
                {SITES.map((n) => (
                  <a key={n.url} className="s3-note" href={n.url} target="_blank" rel="noreferrer">
                    {n.name}<span className="s3-note__what">{n.what}</span>
                  </a>
                ))}
              </div>
            </Board>

            <Board h={270} label="Books and poetry" wall={{ word: 'Reading', side: 'r' }}>
              <span className="s3-bookend" style={{ width: mm(12), height: mm(170) }} aria-hidden="true" />
              {row(['books'], 0.7)}
              {gap(16)}
              {row(['poetry'], 0.7)}
              <span className="s3-bookend" style={{ width: mm(12), height: mm(170) }} aria-hidden="true" />
              {gap(24)}
              {row(['short'], 0.7)}
            </Board>

            <Board h={250} label="Films, TV and games" wall={{ word: 'Watching', side: 'l' }}>
              {row(['films'], 0.66)}
              {gap(14)}
              {row(['tv'], 0.66)}
              {gap(14)}
              {row(['games'], 0.66)}
            </Board>

            <Board h={350} label="Records and tapes" wall={{ word: 'Listening', side: 'r' }}>
              <Crate shelf={by('albums')} w={270} scale={0.74} open={setHeld} />
              {gap(30)}
              <Crate shelf={by('songs')} w={210} open={setHeld} />
              {gap(40)}
              <Deck><Player now={now} tape={tape} /></Deck>
              <div className="s3-tapes" role="group" aria-label="Tapes">
                {PLAYLISTS.map((p, i) => (
                  <div key={p.id} className={`s3-tape-note${i === tape ? ' is-in' : ''}`} style={{ '--i': i } as CSSProperties}>
                    <button type="button" onClick={() => setTape(i)} aria-pressed={i === tape} aria-label={`Put in ${p.label}`}>
                      <span className="s3-tape-note__name" aria-hidden="true">{p.name}</span>
                      <span className="s3-tape-note__n">{p.tracks.length} tracks{i === tape ? ', in the deck' : ''}</span>
                    </button>
                    <a href={p.url} target="_blank" rel="noreferrer" aria-label={`${p.label} on Spotify`}>Spotify ↗</a>
                  </div>
                ))}
              </div>
            </Board>
          </div>
        </div>
      </div>

      {held && <InHand held={held} close={() => setHeld(null)} />}
    </div>
  );
}
