import { Fragment, type ReactNode } from 'react';
import Sep from '../components/Sep';

/**
 * Renders a plain string with each " · " swapped for a Sep. For copy that
 * lives in data (project credits, shelf labels, page metas), so the source can
 * keep writing the separator as text and the page still gets the mark.
 */
export function withSeps(text: string): ReactNode {
  const parts = text.split(' · ');
  if (parts.length === 1) return text;
  return parts.map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <> <Sep /> </>}
      {part}
    </Fragment>
  ));
}

/** The same string for places only text can go: titles, attributes. */
export const plainSeps = (text: string) => text.split(' · ').join(', ');
