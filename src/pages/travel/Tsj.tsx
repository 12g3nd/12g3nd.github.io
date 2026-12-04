/* /travel/tsj: the Transmundane Subway Journey as a working night line. The
 * line runs out of Toronto to every reached station and closes back on it;
 * each station is a platform with its name in tile. The maybes are question
 * marks, on the map but never on the line: one only gets a number, and a
 * platform, if I actually go. */
import { useState } from 'react';
import PageTransition from '../../components/PageTransition';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { routeMeta } from '../../data/routeMeta';
import { project } from '../../utils/equalEarth';
import type { Station } from '../../data/travel';
import { future, reached, terminus, CAT_NOTE, type TPlace } from './data';
import { clock, sun, useNow, SKY_WORD } from './sky';
import { Clip, Loop } from './Clip';
import { CLIPS } from './media';
import { Mosaic, StationClock } from './platform';
import { useWorld } from './world';
import Back from './Back';

const code = (p: TPlace) => `TSJ-${String(p.station!.code).padStart(2, '0')}`;

/** A leg drawn the way a line diagram draws it: horizontals, verticals and
 * 45° diagonals only. Straight run first, unless `diagonalFirst`. */
function leg(a: [number, number], b: [number, number], diagonalFirst: boolean) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const d = Math.min(Math.abs(dx), Math.abs(dy));
  const sx = Math.sign(dx), sy = Math.sign(dy);
  const straight: [number, number] = Math.abs(dx) >= Math.abs(dy) ? [sx * (Math.abs(dx) - d), 0] : [0, sy * (Math.abs(dy) - d)];
  const first = diagonalFirst ? [sx * d, sy * d] : straight;
  return `M${a[0]} ${a[1]}L${a[0] + first[0]} ${a[1] + first[1]}L${b[0]} ${b[1]}`;
}

function Sky({ p, now }: { p: TPlace; now: Date }) {
  const s = sun(p.lat, p.lng, now).state;
  return <span className="nl-sky" data-sky={s}>{clock(p.tz, now)} {SKY_WORD[s]}</span>;
}

function LineMap({ now }: { now: Date }) {
  const [hover, setHover] = useState<string | null>(null);
  const world = useWorld();
  // Crop off Antarctica's latitude and the empty Pacific edges.
  const vb = { x: 20, y: 30, w: (world?.width ?? 1000) - 40, h: (world?.height ?? 431) - 70 };
  if (!world) return <div className="tsj-map" style={{ aspectRatio: `${vb.w} / ${vb.h}` }} data-pending="" />;
  const at = (p: TPlace) => project(p.lng, p.lat, world.fit);
  const home = at(terminus);
  // Out to each station in turn, then the line closes back on Toronto by the
  // other elbow, so the loop reads as a loop.
  const stops = [home, ...reached.map(at)];
  const out = stops.slice(1).map((b, i) => leg(stops[i], b, false)).join('');
  const back = leg(stops[stops.length - 1], home, false);
  return (
    <svg className="tsj-map" viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} role="img"
      aria-label={`The TSJ line: Toronto to ${reached.map((p) => p.city).join(', ')} and back. ${future.length} maybes, not connected.`}>
      <path className="tsj-map__land" d={world.land} />
      {future.map((p) => {
        const [x, y] = at(p);
        return (
          <g key={p.id} className={`tsj-map__maybe${hover === p.id ? ' is-on' : ''}`} transform={`translate(${x} ${y})`}
            onMouseEnter={() => setHover(p.id)} onMouseLeave={() => setHover(null)}>
            <title>{`${p.city}, ${p.country}: maybe`}</title>
            <circle r={6.5} />
            <text y={3.6} textAnchor="middle">?</text>
            <text className="tsj-map__maybe-name" y={17} textAnchor="middle">{p.city}</text>
          </g>
        );
      })}
      <path className="tsj-map__casing" d={out + back} />
      <path className="tsj-map__line" d={out} />
      <path className="tsj-map__line tsj-map__line--back" d={back} />
      {reached.map((p) => {
        const [x, y] = at(p);
        return (
          <g key={p.id} className="tsj-map__stn" transform={`translate(${x} ${y})`}>
            <circle r={6} />
            <text x={10} y={-9}>{p.city} <tspan className="tsj-map__code">{code(p)}</tspan></text>
          </g>
        );
      })}
      <g className="tsj-map__stn tsj-map__stn--home" transform={`translate(${home[0]} ${home[1]})`}>
        <circle r={8} />
        <text x={-12} y={-11} textAnchor="end">Toronto</text>
      </g>
      <text className="tsj-map__clock" x={vb.x + 12} y={vb.y + vb.h - 12}>Toronto {clock(terminus.tz, now)}</text>
    </svg>
  );
}

/** The journal set as a pair, the print between them: what I expected on
 * one side, what happened on the other, read across rather than down. Each
 * side leads with its own first line, which is the contrast in brief. */
function BeforeAfter({ st }: { st: Station }) {
  const [lead, ...rest] = st.before ?? [];
  return (
    <div className="tsj-ba">
      <section className="nl-notice tsj-ba__side tsj-ba__side--before" aria-label={`Before ${st.city}`}>
        <p className="nl-notice__head">Before {st.city}</p>
        {lead && <p className="tsj-ba__lead">{lead}</p>}
        <ul className="tsj-ba__list">{rest.map((l) => <li key={l}>{l}</li>)}</ul>
      </section>
      <a className="nl-lightbox nl-lightbox--print tsj-ba__print" href={st.print} target="_blank" rel="noreferrer">
        <img src={st.print} alt={st.printAlt} width={st.printSize?.width} height={st.printSize?.height} />
      </a>
      {st.after && (
        <section className="nl-notice tsj-ba__side tsj-ba__side--after" aria-label={`After ${st.city}`}>
          <p className="nl-notice__head">After {st.city}</p>
          <p className="tsj-ba__lead">{st.after.summary}</p>
          {st.after.days.map((d) => (
            <div key={d.day} className="tsj-ba__day">
              <h3>{d.day}</h3>
              <p>{d.summary}</p>
              <ul className="tsj-ba__list">{d.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

export default function Tsj() {
  useDocumentMeta(routeMeta.travelTsj.title, routeMeta.travelTsj.description);
  const now = useNow();
  const london = reached[0];
  const st = london.station!;

  return (
    <PageTransition>
      <div className="tw nl tsj">
        <header className="nl-entrance">
          <Back className="tsj-back" />
          <h1 className="nl-entrance__title">Transmundane<br />Subway Journey</h1>
          <p className="nl-entrance__lede">
            One city, new country, one photograph. This is an imaginary line that ignores the laws of nature, including
            geography and time.
          </p>
        </header>

        <nav className="nl-diagram tsj-diagram" aria-label="TSJ line diagram">
          {/* one Toronto, not two: the way home is the dotted loop under the
              line, from the last station back to where it starts */}
          <ol style={{ ['--n' as string]: reached.length }}>
            <li className="nl-diagram__stop nl-diagram__stop--terminus"><a href="#tsj-toronto"><span>Toronto</span><small>terminus</small></a></li>
            {reached.map((p) => (
              <li key={p.id} className="nl-diagram__stop nl-diagram__stop--open"><a href={`#tsj-${p.id}`}><span>{p.city}</span><small>{code(p)}</small></a></li>
            ))}
          </ol>
        </nav>

        <section className="tsj-mapwrap" aria-labelledby="tsj-map-h">
          <h2 id="tsj-map-h" className="nl-section-h">The line, on a map</h2>
          <LineMap now={now} />
        </section>

        <section id={`tsj-${london.id}`} className="nl-platform" aria-label={`${london.city} platform`}>
          <div className="nl-wall">
            <Mosaic text="LONDON" fg="#7a1d22" bg="#e8dfc8" label="London, in tile" className="nl-wall__name" />
            <div className="nl-wall__band" />
            <div className="nl-wall__row">
              <div className="nl-wall__code"><span>{code(london)}</span><small>{london.country}, {st.date}</small></div>
              <StationClock tz={london.tz} now={now} />
              <div className="nl-wall__time"><span>Platform clock</span><Sky p={london} now={now} /></div>
            </div>
          </div>
          <div className="nl-lightbox tsj-home-clip">
            <Clip station={st} className="nl-clip" />
          </div>
          <BeforeAfter st={st} />
        </section>

        <section id="tsj-toronto" className="nl-platform" aria-label="Toronto, the terminus">
          <div className="nl-wall nl-wall--green">
            <Mosaic text="TORONTO" fg="#1f4d3a" bg="#e3ddc8" label="Toronto, in tile" className="nl-wall__name" />
            <div className="nl-wall__band nl-wall__band--green" />
            <div className="nl-wall__row">
              <div className="nl-wall__code"><span>Terminus</span><small>{CAT_NOTE.terminus}</small></div>
              <StationClock tz={terminus.tz} now={now} />
              <div className="nl-wall__time"><span>Platform clock</span><Sky p={terminus} now={now} /></div>
            </div>
          </div>
          <div className="nl-lightbox tsj-home-clip">
            <Loop clip={CLIPS.toronto} className="nl-clip" />
            <p className="nl-lightbox__cap">The terminus, from a window.</p>
          </div>
        </section>

        <section className="tsj-maybes" aria-labelledby="tsj-maybe-h">
          <h2 id="tsj-maybe-h" className="nl-section-h">Maybe</h2>
          <p className="nl-section-p">{CAT_NOTE.future}</p>
          <ul>
            {future.map((p) => (
              <li key={p.id} className="tsj-maybe">
                <span className="tsj-maybe__q" aria-hidden="true">?</span>
                <span className="tsj-maybe__city">{p.city}</span>
                <span className="tsj-maybe__country">{p.country}</span>
                <Sky p={p} now={now} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PageTransition>
  );
}
