/* /travel/roots: the India summers as an airmail aerogramme: one
 * sheet, folded, addressed from Toronto. Every postmark is a real summer;
 * the clocks are the real time there now. */
import PageTransition from '../../components/PageTransition';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { routeMeta } from '../../data/routeMeta';
import { project } from '../../utils/equalEarth';
import { roots, terminus, CAT_NOTE, type TPlace } from './data';
import { clock, sun, useNow, weekday, SKY_WORD } from './sky';
import { useWorld } from './world';
import Back from './Back';

const year = (w: string) => w.match(/\d{4}/)![0];
// newest first, so the freshest postmark lands on top of the pile
const DATED = [...new Set(roots.flatMap((p) => p.when))].filter((w) => /\d{4}/.test(w))
  .sort((a, b) => Number(year(b)) - Number(year(a)) || (b.startsWith('Dec') ? 1 : 0) - (a.startsWith('Dec') ? 1 : 0));

// India keeps one clock all year and Toronto does not, so the gap is nine and a
// half hours in the summer and ten and a half in the winter.
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const mins = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
function ahead(now: Date) {
  const d = (mins(clock('Asia/Kolkata', now)) - mins(clock(terminus.tz, now)) + 1440) % 1440;
  return `${NUM[Math.floor(d / 60)]}${d % 60 ? ' and a half' : ''}`;
}

function Postmark({ when, i }: { when: string; i: number }) {
  const id = `rt-pm-${i}`;
  return (
    <svg className="rt-postmark" viewBox="0 0 120 120" style={{ ['--tilt' as string]: `${(i % 2 ? 1 : -1) * (6 + i * 5)}deg` }} aria-hidden="true">
      <defs><path id={id} d="M60 60 m-41 0 a41 41 0 1 1 82 0 a41 41 0 1 1 -82 0" /></defs>
      <circle cx="60" cy="60" r="52" />
      <circle cx="60" cy="60" r="30" />
      <text className="rt-postmark__ring"><textPath href={`#${id}`} startOffset="2%">GURAJA · ANDHRA PRADESH · INDIA ·</textPath></text>
      <text className="rt-postmark__yr" x="60" y="58" textAnchor="middle">{year(when)}</text>
      <text className="rt-postmark__mo" x="60" y="73" textAnchor="middle">{when.replace(/\s*\d{4}/, '').toUpperCase()}</text>
    </svg>
  );
}

function IndiaStamp() {
  const world = useWorld();
  if (!world) return <figure className="rt-stamp" data-pending=""><figcaption>India · summers</figcaption></figure>;
  const pts = roots.map((p) => ({ p, xy: project(p.lng, p.lat, world.fit) }));
  const [x0, y0] = project(67, 31, world.fit);
  const [x1, y1] = project(92, 6, world.fit);
  return (
    <figure className="rt-stamp">
      <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} role="img" aria-label={`India, with ${roots.map((r) => r.city).join(', ')} marked`}>
        <path className="rt-stamp__land" d={world.land} />
        {pts.map(({ p, xy }) => (
          <circle key={p.id} className={p.id === 'guraja' ? 'rt-stamp__home' : undefined} cx={xy[0]} cy={xy[1]} r={p.id === 'guraja' ? 1.6 : 1.1} />
        ))}
      </svg>
      <figcaption>India · summers</figcaption>
    </figure>
  );
}

function City({ p, now }: { p: TPlace; now: Date }) {
  const s = sun(p.lat, p.lng, now).state;
  return (
    <li className="rt-city">
      <span className="rt-city__name">{p.city}</span>
      <span className="rt-city__where">{p.region}</span>
      <span className="rt-city__when">{p.when.join(', ')}</span>
      <span className="rt-city__now" data-sky={s}>{weekday(p.tz, now)} {clock(p.tz, now)}, {SKY_WORD[s]}</span>
    </li>
  );
}

export default function Roots() {
  useDocumentMeta(routeMeta.travelRoots.title, routeMeta.travelRoots.description);
  const now = useNow();
  const guraja = roots.find((p) => p.id === 'guraja')!;
  return (
    <PageTransition>
      <div className="tw rt">
        <Back className="rt-back" />
        <h1 className="tw-sr">Roots</h1>
        <article className="rt-sheet" aria-label="Roots, an aerogramme">
          <div className="rt-sheet__inner">
            <header className="rt-top">
              <div className="rt-label"><span>By air mail</span><span lang="fr">Par avion</span></div>
              <p className="rt-aero">Aerogramme</p>
              <IndiaStamp />
            </header>

            <div className="rt-address">
              <div className="rt-postmarks">{DATED.map((w, i) => <Postmark key={w} when={w} i={i} />)}</div>
              <dl>
                <dt>To</dt>
                <dd><b>{guraja.city}</b><br />{guraja.region}, {guraja.country}</dd>
                <dt>From</dt>
                <dd><b>{terminus.city}</b><br />Ontario, Canada</dd>
              </dl>
            </div>

            <div className="rt-fold" aria-hidden="true" />

            <div className="rt-letter">
              <p className="rt-letter__date">{weekday(terminus.tz, now)} {clock(terminus.tz, now)} here, {clock(guraja.tz, now)} there</p>
              <p>{CAT_NOTE.roots} Guraja most years, and the cities on the way there most of those.</p>
              <p>
                It is {SKY_WORD[sun(guraja.lat, guraja.lng, now).state]} in Guraja as you read this, {ahead(now)} hours
                ahead of Toronto.
              </p>
              <ul className="rt-cities">{roots.map((p) => <City key={p.id} p={p} now={now} />)}</ul>
            </div>

            <div className="rt-fold rt-fold--two" aria-hidden="true" />
            <p className="rt-flap">Second fold: moisten and seal. No enclosures permitted.</p>
          </div>
        </article>
      </div>
    </PageTransition>
  );
}
