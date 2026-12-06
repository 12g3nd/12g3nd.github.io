import PageTransition from '../components/PageTransition';
import useDocumentMeta from '../hooks/useDocumentMeta';
import { routeMeta } from '../data/routeMeta';
import Mosaic from './projects/Mosaic';
import './projects/index.css';

/* /projects is the grid of the work: the five that lead, everything else, and
   the earlier work, all open. The projects are in projects/data.ts; the page
   is projects/Mosaic.tsx. */
export default function Projects() {
  useDocumentMeta(routeMeta.projects.title, routeMeta.projects.description);
  return (
    <PageTransition>
      <Mosaic />
    </PageTransition>
  );
}
