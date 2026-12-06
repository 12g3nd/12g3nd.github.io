import { useEffect, useRef, useState, type RefObject } from 'react';
import { pushed } from 'virtual:github';
import { byKey, joinNames, month, relationsOf, type Project } from './data';

/* The pieces of an open project, and the lines between related ones. */

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A muted screen recording that plays only while it is on screen. Under
 *  reduced motion it is the poster alone, as a plain image: nothing moves, and
 *  the screenshot harness (which runs reduced) waits for it like any other. */
export function Loop({ src, poster, className, alt = '' }: { src: string; poster: string; className?: string; alt?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [still] = useState(reduced);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.35 });
    io.observe(v);
    return () => io.disconnect();
  }, [src]);
  if (still) return <img className={className} src={poster} alt={alt} />;
  return <video ref={ref} className={className} src={src} poster={poster} muted loop playsInline preload="none" aria-label={alt || undefined} />;
}


/** Started is fixed by hand; the last push is GitHub's, as of the last build. */
function dateLine(p: Project) {
  const last = (p.repo && pushed[p.repo]) || p.touched;
  const bits: string[] = [];
  if (p.started) bits.push(`Started ${month(p.started)}`);
  if (last) bits.push(`${bits.length ? 'last' : 'Last'} commit ${month(last)}`);
  return bits.length ? bits.join(', ') : 'Start date not on record';
}

function Links({ p }: { p: Project }) {
  if (!p.links.length) {
    return <p className="pmo-links pmo-links--none">{p.status === 'Internal' ? 'Proprietary, kept in-house' : 'Private repo'}</p>;
  }
  return (
    <p className="pmo-links">
      {p.links.map((l, i) => (
        <a key={l.href} className={i === 0 ? 'pmo-link pmo-link--main' : 'pmo-link'} href={l.href} target="_blank" rel="noreferrer">
          {l.text}
          <svg className="pmo-arrow" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 8 8 2M3.5 2H8v4.5" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
        </a>
      ))}
    </p>
  );
}

/** The words half of an open project. `artefact` is left out when the
 *  picture side is already showing it. */
export function Detail({ p, onJump, showArtefact }: { p: Project; onJump: (key: string) => void; showArtefact: boolean }) {
  const rel = relationsOf(p.key);
  return (
    <div className="pmo-detail">
      <h3 className="pmo-detail__name">{p.name}</h3>
      <p className="pmo-detail__meta">
        <span className={`pmo-status pmo-status--${p.status.replace(' ', '-').toLowerCase()}`}>{p.status}</span>
        {p.under && <span className="pmo-under">{p.under === 'FI99' ? 'under FI99' : 'at Sartorial'}</span>}
        <span className="pmo-dates">{dateLine(p)}</span>
      </p>
      {p.metric && (
        <p className="pmo-detail__metric">
          <b>{p.metric.value}</b> <span>{p.metric.label}</span>
          {p.metric.note && <small>{p.metric.note}</small>}
        </p>
      )}
      {p.metric?.proof && (
        <p className="pmo-proof">
          <span className="pmo-proof__label">Source</span>
          {p.metric.proof.map((l) => (
            <span key={l.href} className="pmo-proof__item">
              <a href={l.href} target="_blank" rel="noreferrer">{l.text}</a>
              <a className="pmo-proof__copy" href={l.archived} target="_blank" rel="noreferrer" aria-label={`${l.text}, archived copy`}>archived</a>
            </span>
          ))}
          {p.metric.aside && <small>{p.metric.aside}</small>}
        </p>
      )}
      <p className="pmo-detail__summary">{p.summary}</p>
      {p.body && <p className="pmo-detail__body">{p.body}</p>}
      {p.with && <p className="pmo-with">Built with {joinNames(p.with)}</p>}
      <ul className="pmo-stack" aria-label="Stack">{p.stack.map((s) => <li key={s}>{s}</li>)}</ul>
      <Links p={p} />
      {showArtefact && p.artefact && (
        <figure className="pmo-artefact">
          <pre>{p.artefact.lines.join('\n')}</pre>
          <figcaption>{p.artefact.caption}</figcaption>
        </figure>
      )}
      {rel.length > 0 && (
        <ul className="pmo-rel" aria-label="Related">
          {rel.map((r) => (
            <li key={r.other}>
              <button type="button" onClick={() => onJump(r.other)}>{byKey[r.other].name}</button>
              <span>{r.why}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type Line = { d: string; x: number; y: number; why: string; id: string };

/** Lines for real relations, drawn over the laid-out page between tiles that
 *  carry `data-k`. Only the relations touching `focus` are drawn, each reason
 *  labelled once. Measures the DOM, so it redraws when `tick` changes or the
 *  window resizes. */
export function RelationLines({ root, focus, tick }: { root: RefObject<HTMLElement | null>; focus: string | null; tick?: unknown }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const draw = () => {
      if (!focus) return setLines([]);
      const box = el.getBoundingClientRect();
      setSize({ w: el.scrollWidth, h: el.scrollHeight });
      const at = (k: string) => {
        const r = el.querySelector(`[data-k="${k}"]`)?.getBoundingClientRect();
        return r && r.width ? { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 } : null;
      };
      const out: Line[] = [];
      for (const r of relationsOf(focus)) {
        const a = at(focus), b = at(r.other);
        if (!a || !b) continue;
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
        const bow = Math.min(120, len * 0.18);
        const cx = mx - (dy / len) * bow, cy = my + (dx / len) * bow;
        out.push({ d: `M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`, x: (a.x + 2 * cx + b.x) / 4, y: (a.y + 2 * cy + b.y) / 4, why: r.why, id: focus + r.other });
      }
      setLines(out);
    };
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [root, focus, tick]);
  if (!lines.length) return null;
  return (
    <svg className="pmo-lines" width={size.w} height={size.h} aria-hidden="true">
      {lines.map((l) => <path key={l.id} d={l.d} />)}
      {/* One label per reason: four lines out of FI99 say the same thing once. */}
      {lines.filter((l, i) => lines.findIndex((m) => m.why === l.why) === i).map((l) => (
        <text key={l.id + 't'} x={l.x} y={l.y} textAnchor="middle">{l.why}</text>
      ))}
    </svg>
  );
}
