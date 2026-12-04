import PageTransition from '../components/PageTransition';
import useDocumentMeta from '../hooks/useDocumentMeta';
import { routeMeta } from '../data/routeMeta';
import Bookcase from './media/Bookcase';
import './media/index.css';

/* /media is one bookcase, and the bookcase is the page: the all-time picks
   on its shelves, the latest Letterboxd logs leaning at the top, the
   playlists as tapes on the bottom shelf. Everything lives in media/. */
export default function Media() {
  useDocumentMeta(routeMeta.media.title, routeMeta.media.description);
  return (
    <PageTransition>
      <Bookcase />
    </PageTransition>
  );
}
