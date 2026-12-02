import { paleBlueDot } from './data';

/* "pale blue dot", in the header sentence: a link to NASA's page with Sagan's
 * words, and on hover or focus the photograph itself, with its credit. */
const NASA_URL = 'https://science.nasa.gov/mission/voyager/voyager-1s-pale-blue-dot/';

export default function PaleBlueDot() {
  return (
    <span className="tx-pbd">
      <a className="tx-pbd__link" href={NASA_URL} target="_blank" rel="noopener noreferrer" aria-describedby="tx-pbd-card">
        pale blue dot
      </a>
      <span className="tx-pbd__card" id="tx-pbd-card" role="tooltip">
        <span className="tx-pbd__frame">
          <img src={paleBlueDot} alt="Earth as a single bright pixel in a band of scattered sunlight, seen from Voyager 1." loading="lazy" />
        </span>
        <span className="tx-pbd__credit">
          Pale Blue Dot (detail), Voyager 1, 14 Feb 1990, from 6 billion km. Reprocessed 2020. NASA/JPL-Caltech, public domain.
        </span>
      </span>
    </span>
  );
}
