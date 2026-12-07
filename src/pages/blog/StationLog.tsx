import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { rng, silence, stamp, transmissions } from './data';
import Rocket from './Rocket';

/* The way out, small: a disc of deep space with every transmission plotted on
 * one path from home (the blue pixel), oldest nearest, newest furthest. */
function Chart({ sel, hover }: { sel: string; hover: string | null }) {
  const outward = useMemo(() => [...transmissions].reverse(), []);
  const path = useRef<SVGPathElement>(null);
  const [pts, setPts] = useState<[number, number][]>([]);
  const cells = useMemo(() => {
    const out: [number, number][] = [];
    const C = 8, R = 92, cx = 100, cy = 100, r = rng(1977);
    for (let y = 0; y < 200; y += C) for (let x = 0; x < 200; x += C) {
      const d = Math.hypot(x + C / 2 - cx, y + C / 2 - cy);
      // the eastern edge comes apart in cells, like the posters' discs
      const on = (x - cx) / R > 0.2 && d > R - 26 ? r() < Math.max(0, (R + 6 - d) / 32) : d < R;
      if (on) out.push([x, y]);
    }
    return out;
  }, []);
  const stars = useMemo(() => {
    const r = rng(41);
    return Array.from({ length: 60 }, () => [20 + r() * 160, 20 + r() * 160]);
  }, []);
  // spaced evenly along the path; read once it exists to measure
  useEffect(() => {
    const p = path.current;
    if (!p) return;
    const L = p.getTotalLength();
    setPts(outward.map((_, i) => {
      const q = p.getPointAtLength(L * (0.08 + (i * 0.88) / Math.max(1, outward.length - 1)));
      return [q.x, q.y];
    }));
  }, [outward]);
  return (
    <figure className="tx-chart">
      <svg viewBox="0 0 200 200" role="img" aria-label="The way out: each transmission plotted in order from home, newest furthest">
        {cells.map(([x, y]) => <rect key={`${x},${y}`} x={x} y={y} width={8} height={8} className="tx-chart__sky" />)}
        {stars.map(([x, y], i) => <rect key={i} x={x} y={y} width={1.4} height={1.4} className="tx-chart__star" />)}
        <path ref={path} d="M34,150 C 70,150 92,120 104,96 S 136,52 166,44" className="tx-chart__path" />
        <rect x={31} y={147} width={5} height={5} className="tx-chart__home" />
        {pts.map(([x, y], i) => {
          const t = outward[i];
          return (
            <g key={t.num} transform={`translate(${x} ${y})`}
              className={`tx-chart__dot${t.num === sel ? ' is-on' : ''}${t.num === hover ? ' is-hover' : ''}`}>
              <rect x={-3.5} y={-3.5} width={7} height={7} />
              {t.num === hover && <text x={6} y={-6}>{t.num}</text>}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/** Every transmission as a plain table: the page's index that needs nothing to work. */
export default function StationLog({ sel }: { sel: string }) {
  const [hover, setHover] = useState<string | null>(null);
  return (
    <section className="tx-log" aria-labelledby="tx-log-h">
      <h2 id="tx-log-h" className="tx-log__head">Station log</h2>
      <div className="tx-log__body">
        <Chart sel={sel} hover={hover} />
        <div className="tx-log__table">
        <Rocket num={transmissions[0].num} />
        <table className="tx-table">
          <thead>
            <tr>
              <th scope="col">No.</th>
              <th scope="col">Received</th>
              <th scope="col">Transmission</th>
              <th scope="col" className="tx-num">Words</th>
              <th scope="col" className="tx-num">Silence before</th>
            </tr>
          </thead>
          <tbody onMouseLeave={() => setHover(null)}>
            {transmissions.map((t, i) => (
              <tr key={t.slug} className={t.num === sel ? 'is-on' : undefined}
                onMouseEnter={() => setHover(t.num)} onFocus={() => setHover(t.num)} onBlur={() => setHover(null)}>
                <td className="tx-table__no">{t.num}</td>
                <td><time dateTime={t.date}>{stamp(t.date)}</time></td>
                <td><Link to={`/blog/${t.slug}`}>{t.title}</Link></td>
                <td className="tx-num">{t.words.toLocaleString('en')}</td>
                <td className="tx-num">{silence[i] === null ? 'first contact' : `${silence[i]} days`}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
    </section>
  );
}
