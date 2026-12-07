/* The hub's orrery. Everything orbits home: a place's ring is its real
 * distance from Toronto, and its angle is its own hour of the day (noon at the
 * top, midnight at the bottom), so the whole system turns as the earth does. */
import { useState, type KeyboardEvent } from 'react';
import { everywhere, reached, terminus, CAT_LABEL, CAT_NOTE, type TPlace } from './data';
import { clock, km, sun, SKY_WORD } from './sky';

const R0 = 62;
const R1 = 410;
const DMAX = 16000;
const ring = (d: number) => R0 + (R1 - R0) * Math.log(1 + d / 40) / Math.log(1 + DMAX / 40);
const fmtKm = (d: number) => `${(Math.round(d / 10) * 10).toLocaleString('en-CA')} km`;

const SPARK = 'M0 -11 L2.2 -2.2 L11 0 L2.2 2.2 L0 11 L-2.2 2.2 L-11 0 L-2.2 -2.2Z';

function where(p: TPlace, now: Date) {
  const r = ring(km(terminus, p));
  const a = (sun(p.lat, p.lng, now).ha * Math.PI) / 180;
  return { x: r * Math.sin(a), y: -r * Math.cos(a) };
}

/** Labels for the named bodies, nudged down until they stop overlapping. */
function placeLabels(places: TPlace[], now: Date, k: number) {
  const out = new Map<string, number>();
  const boxes: { x0: number; x1: number; y0: number; y1: number }[] = [];
  const named = places.filter((p) => p.cat === 'tsj' || p.cat === 'future')
    .sort((a, b) => (a.cat === 'tsj' ? -1 : b.cat === 'tsj' ? 1 : where(a, now).y - where(b, now).y));
  for (const p of named) {
    const { x, y } = where(p, now);
    const w = (p.city.length * (p.cat === 'tsj' ? 11 : 8.5) + 6) * k;
    const x0 = x >= 0 ? x + 10 : x - 10 - w;
    let dy = 0;
    for (let tries = 0; tries < 12; tries++) {
      const b = { x0, x1: x0 + w, y0: y + dy - 12 * k, y1: y + dy + 5 * k };
      if (!boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0)) { boxes.push(b); break; }
      dy = dy <= 0 ? -dy + 16 * k : -dy;
    }
    out.set(p.id, dy);
  }
  return out;
}

function Body({ p, now, on, pick, dy }: { p: TPlace; now: Date; on: boolean; pick: (p: TPlace) => void; dy?: number }) {
  const d = km(terminus, p);
  const { state } = sun(p.lat, p.lng, now);
  const { x, y } = where(p, now);
  const label = dy !== undefined;
  const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(p); } };
  return (
    <g className={`or-body or-body--${p.cat}${on ? ' is-on' : ''}`} data-sky={state} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
      role="button" tabIndex={0} aria-label={`${p.city}, ${fmtKm(d)} from Toronto, ${clock(p.tz, now)} there`} onClick={() => pick(p)} onKeyDown={key}>
      <circle className="or-body__hit" r={12} />
      {p.cat === 'tsj' ? <path d={SPARK} transform="scale(1.5)" /> :
        p.cat === 'future' ? <><circle r={7} /><text className="or-q" y={4.5} textAnchor="middle">?</text></> :
        p.cat === 'lived' ? <rect x={-4} y={-4} width={8} height={8} /> :
        p.cat === 'roots' ? <><circle r={6} className="or-ring2" /><circle r={2.6} /></> :
        <circle r={p.cat === 'orbit' ? 2.6 : 3.4} />}
      {label && dy !== 0 && <line className="or-leader" x1={0} y1={0} x2={x >= 0 ? 10 : -10} y2={(dy ?? 0) - 4} />}
      {(label || on) && <text x={x >= 0 ? 12 : -12} y={4 + (dy ?? 0)} textAnchor={x >= 0 ? 'start' : 'end'}>{p.city}</text>}
    </g>
  );
}

export function Detail({ p, now }: { p: TPlace; now: Date }) {
  const s = sun(p.lat, p.lng, now).state;
  return (
    <div className="or-detail">
      <p className="or-detail__cat">{p.cat === 'terminus' ? 'Home' : CAT_LABEL[p.cat]}{p.station && `, TSJ-${String(p.station.code).padStart(2, '0')}`}</p>
      <h2>{p.city}</h2>
      <p className="or-detail__where">{[p.region, p.country].filter(Boolean).join(', ')}</p>
      <dl>
        <div><dt>From home</dt><dd>{p.cat === 'terminus' ? 'here' : fmtKm(km(terminus, p))}</dd></div>
        <div><dt>There now</dt><dd>{clock(p.tz, now)}, {SKY_WORD[s]}</dd></div>
        {p.when[0] && <div><dt>When</dt><dd>{p.cat === 'terminus' ? 'Since Sep 2025' : p.when.join('; ')}</dd></div>}
      </dl>
      <p className="or-detail__note">{p.cat === 'terminus' ? 'Where I live now. Every journey leaves from here and comes back to it.' : CAT_NOTE[p.cat]}</p>
    </div>
  );
}

/** The dial. The maybes are left off unless asked for: they are not places I
 * have been. */
export function Dial({ now, picked, onPick, maybes = false }: { now: Date; picked: string; onPick: (p: TPlace) => void; maybes?: boolean }) {
  const bodies = everywhere.filter((p) => p.cat !== 'terminus' && (maybes || p.cat !== 'future'));
  const pickHome = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(terminus); } };
  const tor = sun(terminus.lat, terminus.lng, now).ha;
  // the dial shrinks to a third on a phone, so its type is set twice as big there
  const [k] = useState(() => (window.matchMedia('(max-width: 640px)').matches ? 2 : 1));
  const labels = placeLabels(bodies, now, k);
  return (
    <svg className="or-sys" viewBox="-470 -470 940 940" role="group" aria-label="Every place orbiting Toronto">
      <defs>
        <pattern id="or-stipple" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="#3e0b0b" />
        </pattern>
        <pattern id="or-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(230,220,198,0.06)" strokeWidth="2" />
        </pattern>
      </defs>
      <path className="or-night" d="M-440 0 A440 440 0 0 0 440 0 Z" fill="url(#or-hatch)" />
      <text className="or-axis" x="0" y="-448" textAnchor="middle">NOON</text>
      <text className="or-axis" x="0" y="462" textAnchor="middle">MIDNIGHT</text>
      <text className="or-axis or-axis--pm" x="452" y="4">6 PM</text>
      <text className="or-axis or-axis--am" x="-452" y="4" textAnchor="end">6 AM</text>
      {[100, 1000, 10000].map((d) => (
        <g key={d}>
          <circle className="or-scale" r={ring(d)} />
          <text className="or-scale__t" x={ring(d) * 0.7071 + 4} y={-ring(d) * 0.7071 - 4}>{d.toLocaleString('en-CA')} km</text>
        </g>
      ))}
      {reached.map((p) => <circle key={p.id} className="or-orbit" r={ring(km(terminus, p))} />)}
      <line className="or-needle" x1="0" y1="0" x2={Math.sin(tor * Math.PI / 180) * 54} y2={-Math.cos(tor * Math.PI / 180) * 54} />
      <g className={`or-home-g${picked === terminus.id ? ' is-on' : ''}`} role="button" tabIndex={0} aria-label={`Home, Toronto, ${clock(terminus.tz, now)}`}
        onClick={() => onPick(terminus)} onKeyDown={pickHome}>
        <circle className="or-home" r={R0 - 22} />
        <circle r={R0 - 22} fill="url(#or-stipple)" />
        <text className="or-home__t" y="4" textAnchor="middle">HOME</text>
      </g>
      {bodies.map((p) => <Body key={p.id} p={p} now={now} on={picked === p.id} pick={onPick} dy={labels.get(p.id)} />)}
    </svg>
  );
}
