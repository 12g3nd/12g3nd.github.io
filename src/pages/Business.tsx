import PageTransition from '../components/PageTransition';
import useDocumentMeta from '../hooks/useDocumentMeta';
import { routeMeta } from '../data/routeMeta';
import Workbook from './business/Workbook';
import './business/index.css';

/* /business is business.xlsx: a read-only workbook whose formula bar shows
   where each claim comes from. The facts are in business/data.ts, the sheets
   in business/sheets.ts, and the page in business/Workbook.tsx. */
export default function Business() {
  useDocumentMeta(routeMeta.business.title, routeMeta.business.description);
  return (
    <PageTransition>
      <Workbook />
    </PageTransition>
  );
}
