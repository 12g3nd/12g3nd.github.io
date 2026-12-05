import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import PageTransition from '../../components/PageTransition';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { routeMeta } from '../../data/routeMeta';
import { IN_PRINT, PROSE, type Work } from './data';
import { SELECTION } from './words';
import { Frame, LinkRow, Scrape } from './parts';
import { teenInkLinks, to, workDate, workLinks } from './lib';

/* Prose and In Print: the published record, a work to an entry, alternating
 * between the two pages of the spread. Prose is the same record with the
 * poems taken out. */

function WorkEntry({ w, i }: { w: Work; i: number }) {
  return (
    <Scrape className={`pg-work pg-work--${i % 2 ? 'r' : 'l'}`} style={{ '--i': i } as CSSProperties}>
      <p className="pg-work__title">{w.onSite ? <Link to={to(w.onSite)}>{w.title}</Link> : w.title}</p>
      <p className="pg-work__venue">{w.venue}{w.where ? `, ${w.where}` : ''}</p>
      <p className="pg-work__meta">{w.kind}, {workDate(w)}{w.award ? `. ${w.award}` : ''}</p>
      <LinkRow links={workLinks(w)} className="pg-work__links" />
    </Scrape>
  );
}

function Record({ view }: { view: 'prose' | 'print' }) {
  const list = view === 'prose' ? PROSE : IN_PRINT;
  return (
    <Frame view={view}>
      <section className="pg-record">
        <Scrape className="pg-record__head"><h1>{view === 'prose' ? 'Prose' : 'In Print'}</h1></Scrape>
        <Scrape as="p" className="pg-record__sel">{SELECTION[view]}</Scrape>
        <div className="pg-record__list">{list.map((w, i) => <WorkEntry key={w.title} w={w} i={i} />)}</div>
        {view === 'print' && <Scrape as="p" className="pg-quiet">More early work on <LinkRow links={teenInkLinks} className="pg-quiet__links" /></Scrape>}
      </section>
    </Frame>
  );
}

export function PoetryProse() {
  useDocumentMeta(routeMeta.poetryProse.title, routeMeta.poetryProse.description);
  return <PageTransition><Record view="prose" /></PageTransition>;
}

export function PoetryInPrint() {
  useDocumentMeta(routeMeta.poetryInPrint.title, routeMeta.poetryInPrint.description);
  return <PageTransition><Record view="print" /></PageTransition>;
}
