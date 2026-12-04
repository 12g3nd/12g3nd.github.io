/* /travel/lived: every place I've lived, oldest first, as one overnight
 * sleeper. Scrolling moves the train; it slows for each home and its
 * photograph comes by on the platform. The sky outside is the sky at that place
 * right now, so the ride runs through day and night out of order. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import PageTransition from '../../components/PageTransition';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { routeMeta } from '../../data/routeMeta';
import { lived, CAT_LABEL, type TPlace } from './data';
import { clock, sun, useNow, type SkyState, SKY_WORD } from './sky';
import { LIVED_PHOTOS } from './media';
import Back from './Back';

type Stop = { key: string; place: TPlace; weight: number; blip?: boolean; photo?: { src: string; alt: string } };

/** Toronto is home; Ajax is where the summers go, so it is a short request
 * stop before it rather than a home the ride keeps swapping back to. */
const stays = (id: string) => lived.filter((p) => p.id.startsWith(`${id}-`));
const STOPS: Stop[] = [
  ...['columbus', 'kitchener', 'oakville'].map((id) => ({ key: id, place: stays(id)[0], weight: 1.4, photo: LIVED_PHOTOS[id] })),
  { key: 'ajax', place: { ...stays('ajax')[0], when: stays('ajax').flatMap((p) => p.when) }, weight: 0.8, blip: true, photo: LIVED_PHOTOS.ajax },
  { key: 'toronto', place: { ...stays('toronto')[0], when: ['Sep 2025 – present'] }, weight: 1.8, photo: LIVED_PHOTOS.toronto },
];
const TOTAL = STOPS.reduce((s, x) => s + x.weight, 0);
const VH_PER_WEIGHT = 55;

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Eased progress through one stop: fast in, near still at the platform, fast out. */
const halt = (t: number) => 0.5 + 4 * (t - 0.5) ** 3;

function Card({ s, now, print }: { s: Stop; now: Date; print?: boolean }) {
  const p = s.place;
  const sky = sun(p.lat, p.lng, now).state;
  return (
    <div className="sl-card">
      <div className="sl-card__head">
        <p className="sl-card__cat">{s.blip ? 'Lived, summers only' : CAT_LABEL[p.cat]}</p>
        <h2 className="sl-card__city" aria-live="polite">{p.city}</h2>
        <p className="sl-card__where">{[p.region, p.country].filter(Boolean).join(', ')}</p>
      </div>
      <p className="sl-card__clock"><time>{clock(p.tz, now)}</time><span>{SKY_WORD[sky]} outside</span></p>
      {p.when.length > 0 && <p className="sl-card__when">{p.when.join('; ')}</p>}
      {print && s.photo && <img className="sl-card__photo" src={s.photo.src} alt={s.photo.alt} />}
    </div>
  );
}

export default function Lived() {
  useDocumentMeta(routeMeta.travelLived.title, routeMeta.travelLived.description);
  const now = useNow();
  const ride = useRef<HTMLElement>(null);
  const [pos, setPos] = useState({ i: 0, t: 0, x: 0 });
  const [still] = useState(reduced);

  useEffect(() => {
    if (still) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const el = ride.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = el.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / span)) * TOTAL;
      let acc = 0;
      for (let i = 0; i < STOPS.length; i++) {
        const w = STOPS[i].weight;
        if (p <= acc + w || i === STOPS.length - 1) {
          const t = Math.min(1, Math.max(0, (p - acc) / w));
          setPos({ i, t, x: i + halt(t) });
          return;
        }
        acc += w;
      }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, [still]);

  const stop = STOPS[pos.i];
  const sky: SkyState = sun(stop.place.lat, stop.place.lng, now).state;
  // The sign rides past with the platform: right of the window, then centred
  // and still while the train is in, then away to the left.
  const signX = (0.5 - halt(pos.t)) * 220;

  return (
    <PageTransition>
      <div className="tw sl">
        <header className="sl-board">
          <Back className="sl-back" />
          <div className="sl-board__panel" role="img" aria-label="Destination board: Columbus to Toronto, calling at every place I've lived">
            <span className="sl-board__dest">Columbus to Toronto</span>
            <span className="sl-board__call">Calling at {STOPS.slice(1, -1).map((x) => x.place.city + (x.blip ? ' (summers)' : '')).join(', ')}, terminating at Toronto</span>
          </div>
          <h1 className="tw-sr">Lived</h1>
          <p className="sl-board__lede">
            Every place I've lived, oldest first, as one overnight ride. Scroll to ride. The train slows for each one, and
            the sky outside is the sky there right now. <a href="#sl-timetable">Skip to the timetable.</a>
          </p>
        </header>

        {still ? (
          <ol className="sl-still">
            {STOPS.map((s) => <li key={s.key}><Card s={s} now={now} print /></li>)}
          </ol>
        ) : (
          <section ref={ride} className="sl-ride" style={{ height: `${TOTAL * VH_PER_WEIGHT + 100}vh` }} aria-label="The ride">
            <div className="sl-cabin" data-sky={sky} style={{ '--x': pos.x } as CSSProperties}>
              <div className="sl-window">
                <div className="sl-outside">
                  <div className="sl-layer sl-layer--sky" />
                  <div className="sl-layer sl-layer--far" />
                  <div className="sl-layer sl-layer--lights" />
                  <div className="sl-layer sl-layer--mid" />
                  {/* the platform view: this stop's photograph, in as the train
                      slows and gone again as it pulls away */}
                  {stop.photo && (
                    <div className="sl-photo" role="img" aria-label={stop.photo.alt}
                      style={{ backgroundImage: `url(${stop.photo.src})`, opacity: Math.max(0, 1 - Math.abs(pos.t - 0.5) * 3.2), transform: `translateX(${signX}%)` }} />
                  )}
                  <div className="sl-layer sl-layer--poles" />
                  <div className="sl-sign" style={{ transform: `translateX(${signX}%)` }} aria-hidden="true">
                    <span>{stop.place.city}</span>
                  </div>
                </div>
                <div className="sl-window__glare" />
              </div>
              <div className="sl-table"><Card s={stop} now={now} /></div>
              <ol className="sl-progress" aria-hidden="true">
                {STOPS.map((s, i) => <li key={s.key} className={i === pos.i ? 'is-here' : i < pos.i ? 'is-past' : ''} />)}
              </ol>
            </div>
          </section>
        )}

        <section id="sl-timetable" className="sl-timetable" aria-labelledby="sl-tt-h">
          <h2 id="sl-tt-h">Timetable</h2>
          <table>
            <thead><tr><th>Calling at</th><th>Line</th><th>When</th><th>There now</th></tr></thead>
            <tbody>
              {STOPS.map(({ place: p }) => (
                <tr key={p.id} className={`sl-tt--${p.cat}`}>
                  <td>{p.city}<small>{p.country}</small></td>
                  <td>{CAT_LABEL[p.cat]}</td>
                  <td>{p.when.join('; ')}</td>
                  <td>{clock(p.tz, now)} {SKY_WORD[sun(p.lat, p.lng, now).state]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </PageTransition>
  );
}
