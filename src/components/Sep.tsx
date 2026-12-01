import './Sep.css';

/**
 * The site's separator, in place of the middle dot: the four-point star from
 * the Y2K mark, small, in the colour of the text around it.
 *
 * A middle dot is whatever the current font says it is, which here meant a
 * different weight and height in Space Mono, the reading serif and the
 * heading face. This is one shape everywhere.
 *
 * Decorative, so it is hidden from assistive tech; the text either side of it
 * keeps its spaces, so the words still read apart.
 */
export default function Sep() {
  return <span className="sep" aria-hidden="true" />;
}
