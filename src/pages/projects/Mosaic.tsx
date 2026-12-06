import { Fragment, useEffect, useRef, useState, type PointerEvent } from 'react';
import { PEOPLE, PROJECTS, STACK, firstNames, relationsOf, tier, type Project, type Tier } from './data';
import { Detail, Loop, RelationLines } from './parts';

/* The grid of the work itself. The five that lead are big and in colour, with
 * FI99 and Toronto playing their recordings in place; everything else is drawn
 * in line, traced from its own screen, and comes up in colour where you look.
 * Point at a tile and lines run to whatever it is really related to; press it
 * and it opens across the grid, under its row. One open at a time. */

const SECTIONS: { tier: Tier; title: string }[] = [
  { tier: 'selected', title: 'Featured' },
  { tier: 'index', title: 'Everything else' },
  { tier: 'earlier', title: 'Archived / Older' },
];

type Pick = { by: 'stack' | 'people'; name: string };
const keysOf = (p: Pick) => new Set((p.by === 'stack' ? STACK : PEOPLE).find((x) => x.name === p.name)?.keys ?? []);

/** A quiet control beside the first heading: every stack item and every
 *  collaborator, folded away until asked for. Picking one lights its
 *  projects across the page. */
function Filter({ pick, onPick }: { pick: Pick | null; onPick: (p: Pick | null) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const group = (title: string, by: Pick['by'], items: { name: string; keys: string[] }[]) => (
    <div className="pmo-filter__group">
      <h3>{title}</h3>
      <ul>
        {items.map((it) => {
          const on = pick?.by === by && pick.name === it.name;
          return (
            <li key={it.name}>
              <button type="button" aria-pressed={on} onClick={() => { onPick(on ? null : { by, name: it.name }); setOpen(false); }}>
                {it.name}<sup>{it.keys.length}</sup>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <div className="pmo-filter" ref={ref}>
      {pick && (
        <button type="button" className="pmo-filter__on" onClick={() => onPick(null)} aria-label={`Clear the filter: ${pick.name}`}>
          {pick.name}
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2 2 8" stroke="currentColor" strokeWidth="1.4" fill="none" /></svg>
        </button>
      )}
      <button type="button" className="pmo-filter__toggle" aria-expanded={open} aria-controls="pmo-filter-panel" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 12 10" aria-hidden="true"><path d="M0 1h12M2 5h8M4 9h4" stroke="currentColor" strokeWidth="1.3" fill="none" /></svg>
        Filter
      </button>
      {open && (
        <div className="pmo-filter__panel" id="pmo-filter-panel">
          {group('Stack', 'stack', STACK)}
          {group('People', 'people', PEOPLE)}
        </div>
      )}
    </div>
  );
}

const panelId = (key: string) => `pmo-panel-${key}`;
const trace = (p: Project) => `/projects/trace/${p.key}.png`;

function Face({ p }: { p: Project }) {
  if (p.tier === 'selected') {
    return (
      <span className="pmo-face pmo-face--colour">
        {p.loop && p.shot ? <Loop className="pmo-img" src={p.loop} poster={p.shot} />
          : p.shot ? <img className="pmo-img" src={p.shot} alt="" />
          : null}
      </span>
    );
  }
  if (p.shot) {
    return (
      <span className={`pmo-face pmo-face--drawn${p.tall ? ' is-tall' : ''}`}>
        <img className="pmo-img pmo-img--line" src={trace(p)} alt="" loading="lazy" />
        <img className="pmo-img pmo-img--colour" src={p.shot} alt="" loading="lazy" />
      </span>
    );
  }
  if (p.artefact) {
    return (
      <span className="pmo-face pmo-face--shell">
        <code>{p.artefact.lines.filter(Boolean).slice(0, 5).join('\n')}</code>
      </span>
    );
  }
  return (
    <span className="pmo-face pmo-face--words">
      <span>{p.summary}</span>
    </span>
  );
}

function Opened({ p, onJump, onClose }: { p: Project; onJump: (k: string) => void; onClose: () => void }) {
  return (
    <div className={`pmo-open pmo-open--${p.key}`} id={panelId(p.key)} role="region" aria-label={p.name}>
      <div className="pmo-open__media">
        {p.loop && p.shot ? <Loop className="pmo-open__main" src={p.loop} poster={p.shot} alt={`${p.name}, screen recording`} />
          : p.shot ? <img className={`pmo-open__main${p.tall ? ' is-tall' : ''}`} src={p.shot} alt={p.shotAlt ?? `${p.name}, screenshot`} />
          : p.artefact ? <figure className="pmo-open__shell"><pre>{p.artefact.lines.join('\n')}</pre><figcaption>{p.artefact.caption}</figcaption></figure>
          : <p className="pmo-open__none">{p.status === 'Internal' ? 'Kept in-house: nothing to show.' : 'No public screen yet.'}</p>}
        {p.extra && (
          <figure className="pmo-open__extra">
            <img src={p.extra.src} alt={p.extra.caption} loading="lazy" />
            <figcaption>{p.extra.caption}</figcaption>
          </figure>
        )}
      </div>
      <Detail p={p} onJump={onJump} showArtefact={!!p.shot} />
      <button type="button" className="pmo-close" onClick={onClose} aria-label={`Close ${p.name}`}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13" stroke="currentColor" strokeWidth="1.6" fill="none" /></svg>
      </button>
    </div>
  );
}

export default function Mosaic() {
  const [open, setOpen] = useState<string | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(null);
      setPick(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* A pick from the index decides what is lit. Without one, pointing at a
     tile dims the rest, but only when there is something to point at: the
     related tiles stay lit. */
  const picked = pick ? keysOf(pick) : null;
  const near = picked ?? (hot ? new Set([hot, ...relationsOf(hot).map((r) => r.other)]) : null);
  const lit = !!picked || (!!near && near.size > 1);

  /* Hover is a mouse thing. A tap would otherwise leave the page dimmed until
     the next tap somewhere else. */
  const enter = (k: string) => (e: PointerEvent) => e.pointerType === 'mouse' && setHot(k);

  const jump = (k: string) => {
    setOpen(k);
    requestAnimationFrame(() => document.querySelector(`[data-k="${k}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  };

  return (
    <div className="pmo" ref={root}>
      <header className="pmo-head">
        <h1>Projects</h1>
      </header>


      {SECTIONS.map((s) => {
        const list = tier(s.tier);
        const hits = picked ? list.filter((p) => picked.has(p.key)).length : null;
        return (
          <section key={s.tier} className={`pmo-sec pmo-sec--${s.tier}`} aria-labelledby={`pmo-h-${s.tier}`}>
            <div className="pmo-sec__head">
              <h2 id={`pmo-h-${s.tier}`}>
                {s.title} <span className="pmo-sec__n">{hits ?? list.length}</span>
                {hits !== null && <span className="pmo-sec__of">of {list.length}</span>}
              </h2>
              {s.tier === 'selected' && <Filter pick={pick} onPick={setPick} />}
            </div>
            <div className="pmo-grid">
              {list.map((p) => {
                const names = firstNames(p);
                const cls = ['pmo-tile', `pmo-tile--${p.key}`];
                if (open === p.key) cls.push('is-open');
                if (lit && !near?.has(p.key)) cls.push('is-dim');
                if (lit && !picked && near?.has(p.key) && hot !== p.key) cls.push('is-near');
                return (
                  <Fragment key={p.key}>
                    <article className={cls.join(' ')} data-k={p.key} onPointerEnter={enter(p.key)} onPointerLeave={() => setHot(null)}>
                      <button
                        type="button"
                        onClick={() => setOpen((o) => (o === p.key ? null : p.key))}
                        onFocus={(e) => e.currentTarget.matches(':focus-visible') && setHot(p.key)}
                        onBlur={() => setHot(null)}
                        aria-expanded={open === p.key}
                        aria-controls={panelId(p.key)}
                      >
                        <Face p={p} />
                        {p.under && <span className="pmo-mark">{p.under}</span>}
                        {p.metric && (
                          <span className="pmo-stat">
                            <b>{p.metric.value}</b>
                            <small>{p.metric.label}</small>
                          </span>
                        )}
                        <span className="pmo-cap">
                          <b>{p.name}</b>
                          <i>{p.status}</i>
                          {names && <small>with {names}</small>}
                        </span>
                      </button>
                    </article>
                    {open === p.key && <Opened p={p} onJump={jump} onClose={() => setOpen(null)} />}
                  </Fragment>
                );
              })}
            </div>
          </section>
        );
      })}

      {pick && (
        <p className="pmo-picked" role="status">
          <span><b>{pick.name}</b> {picked?.size} of {PROJECTS.length}</span>
          <button type="button" onClick={() => setPick(null)}>Clear</button>
        </p>
      )}

      <RelationLines root={root} focus={hot ?? open} tick={open} />
    </div>
  );
}
