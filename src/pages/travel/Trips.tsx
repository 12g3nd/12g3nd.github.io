/* /travel/trips: a roadside motel at night, one room per trip.
 * A room's lamp follows the local time where that trip went: off in their
 * daylight, on in their evening, out again in their small hours. */
import { useEffect, useState } from 'react';
import PageTransition from '../../components/PageTransition';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { routeMeta } from '../../data/routeMeta';
import { tripsByDate, CAT_NOTE, type TPlace, type Trip } from './data';
import { clock, sun, useNow, weekday, SKY_WORD } from './sky';
import Back from './Back';

type Light = 'day' | 'low' | 'lit' | 'asleep';
function lamp(p: TPlace, now: Date): Light {
  const s = sun(p.lat, p.lng, now).state;
  if (s === 'day') return 'day';
  const h = Number(clock(p.tz, now).slice(0, 2));
  if (h >= 1 && h < 6) return 'asleep';
  return s === 'night' ? 'lit' : 'low';
}
const LAMP_WORD: Record<Light, string> = { day: 'daylight, lamp off', low: 'getting dark, lamp on', lit: 'night, lamp on', asleep: 'small hours, lights out' };
const DOORS = ['#2a9d8f', '#e76f51', '#e9c46a', '#5c7fd6'];
const room = (i: number) => 101 + i;

function KeyTag({ t, i, now, onClose }: { t: Trip; i: number; now: Date; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <>
      <div className="mo-scrim" onClick={onClose} />
      <div className="mo-key" role="dialog" aria-label={`Room ${room(i)}, ${t.when}`} style={{ ['--tag' as string]: DOORS[i % DOORS.length] }}>
        <div className="mo-key__tag">
          <span className="mo-key__ring" aria-hidden="true" />
          <span className="mo-key__no">{room(i)}</span>
          <span className="mo-key__when">{t.when}</span>
        </div>
        <ul className="mo-key__places">
          {t.places.map((p) => (
            <li key={p.id}>
              <span className="mo-key__city">{p.city}</span>
              <span className="mo-key__where">{[p.region, p.country].filter(Boolean).join(', ')}</span>
              <span className="mo-key__now">{weekday(p.tz, now)}, {clock(p.tz, now)} there, {SKY_WORD[sun(p.lat, p.lng, now).state]}.</span>
            </li>
          ))}
        </ul>
        <button type="button" className="mo-key__close" onClick={onClose}>Hand the key back</button>
      </div>
    </>
  );
}

export default function Trips() {
  useDocumentMeta(routeMeta.travelTrips.title, routeMeta.travelTrips.description);
  const now = useNow();
  const [open, setOpen] = useState<number | null>(null);
  const lit = tripsByDate.filter((t) => { const l = lamp(t.places[0], now); return l === 'lit' || l === 'low'; }).length;

  return (
    <PageTransition>
      <div className="tw mo">
        <header className="mo-head">
          <Back className="mo-back" />
          <h1 className="tw-sr">Trips</h1>
          <div className="mo-sign" aria-hidden="true">
            <span className="mo-sign__motel">Motel</span>
            <span className="mo-sign__word">TRIPS</span>
            <span className="mo-sign__vacancy"><b>No</b> Vacancy</span>
          </div>
          <p className="mo-lede">
            {CAT_NOTE.trips} One room per trip, oldest first. Each room's lamp keeps the time where that trip went, so the
            rooms go dark as their night gets late. {lit} of {tripsByDate.length} are on right now.
          </p>
        </header>

        <section className="mo-building" aria-label="Rooms">
          <div className="mo-fascia"><span>Rooms {room(0)} to {room(tripsByDate.length - 1)}</span></div>
          <ul className="mo-rooms">
            {tripsByDate.map((t, i) => {
              const l = lamp(t.places[0], now);
              return (
                <li key={t.when} className="mo-room" style={{ ['--door' as string]: DOORS[i % DOORS.length] }}>
                  <button type="button" className="mo-room__door" onClick={() => setOpen(i)} aria-haspopup="dialog"
                    aria-label={`Room ${room(i)}: ${t.places.map((p) => p.city).join(', ')}, ${t.when}. ${LAMP_WORD[l]}.`}>
                    <span className="mo-room__no">{room(i)}</span>
                    <span className="mo-room__knob" />
                  </button>
                  <span className="mo-room__window" data-light={l} aria-hidden="true"><span className="mo-room__curtain" /></span>
                  <span className="mo-room__plate">
                    <span>{t.places.map((p) => p.city).join(', ')}</span>
                    <small>{t.when}</small>
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="mo-walk" />
        </section>
        <div className="mo-lot" aria-hidden="true" />

        {open !== null && <KeyTag t={tripsByDate[open]} i={open} now={now} onClose={() => setOpen(null)} />}
      </div>
    </PageTransition>
  );
}
