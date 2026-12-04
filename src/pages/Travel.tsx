import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import useDocumentMeta from '../hooks/useDocumentMeta';
import { routeMeta } from '../data/routeMeta';
import { everywhere, reached, terminus, CAT_NOTE, type TPlace } from './travel/data';
import { clock, useNow } from './travel/sky';
import { Detail, Dial } from './travel/Dial';
import PressTitle from './travel/PressTitle';
import diptych from './travel/media/tsj-diptych.jpg';
import './travel/index.css';

/**
 * Travel, as an orrery print: everywhere I have been, in circles around home,
 * each at its real distance from Toronto and turned to its own hour. Under it,
 * a door to each section, and each section is a world of its own:
 *
 *   /travel/tsj    the Transmundane Subway Journey, as a night line
 *   /travel/lived  every home, as one overnight sleeper
 *   /travel/trips  a motel with a room per trip
 *   /travel/roots  the India summers, as an aerogramme
 *   /travel/orbit  home turf, as a pixel overworld
 *
 * Nothing in them is invented: every clock is the real hour there and every
 * sky is the sun's real height. Like /blog, the worlds are fixed and do not
 * read the site's theme tokens, so the theme toggle does not reach inside.
 */

function Door({ to, title, kicker, note, enter, className }: {
  to: string; title: string; kicker: string; note: string; enter: string; className?: string;
}) {
  return (
    <Link to={`/travel/${to}`} className={`hub-door ${className ?? ''}`}>
      <span className="hub-door__kicker">{kicker}</span>
      <span className="hub-door__title">{title}</span>
      <span className="hub-door__note">{note}</span>
      <span className="hub-door__enter">{enter} <span aria-hidden="true">→</span></span>
      <span className="or-star" aria-hidden="true">✦</span>
    </Link>
  );
}

export default function Travel() {
  useDocumentMeta(routeMeta.travel.title, routeMeta.travel.description);
  const now = useNow();
  const [picked, setPicked] = useState<TPlace>(terminus);
  const st = reached[0].station!;

  return (
    <PageTransition>
      <div className="tw or hub">
        <div className="or-sheet">
          <header className="or-mast">
            <p className="or-mast__corner">Toronto</p>
            <p className="or-mast__corner">{clock(terminus.tz, now)}</p>
            <PressTitle text="TRAVEL" className="or-title" />
          </header>

          <div className="or-stage">
            <aside className="or-key">
              <div className="or-frame">
                <p className="or-key__big">Everywhere at its own hour</p>
                <span className="or-star" aria-hidden="true">✦</span>
                <p className="or-key__small">
                  Every place I've been, in circles around home, better known as Toronto.
                </p>
              </div>
            </aside>
            <Dial now={now} picked={picked.id} onPick={setPicked} />
            <aside className="or-side">
              <div className="or-frame or-frame--detail"><Detail p={picked} now={now} /></div>
            </aside>
          </div>

          <nav className="hub-doors" aria-label="Sections">
            <Link to="/travel/tsj" className="hub-tsj">
              <span className="hub-tsj__art" aria-hidden="true">
                <img src={diptych} alt="" width={900} height={1120} />
                {/* the line runs along the seam: London above it, Toronto below,
                    next to each other the way the line has them */}
                <svg viewBox="0 0 900 1120" preserveAspectRatio="none">
                  <line x1="0" y1="560" x2="900" y2="560" />
                </svg>
                <span className="hub-tsj__stop hub-tsj__stop--a"><b>London <small>TSJ-{String(st.code).padStart(2, '0')}</small></b></span>
                <span className="hub-tsj__stop hub-tsj__stop--b"><b>Toronto <small>terminus</small></b></span>
              </span>
              <span className="hub-tsj__text">
                <span className="hub-door__kicker">The long-running one</span>
                <span className="hub-tsj__title">Transmundane Subway Journey</span>
                <span className="hub-door__note">
                  One city, new country, one photograph. This is an imaginary line that ignores the laws of nature,
                  including geography and time.
                </span>
                <span className="hub-door__enter">Board the line <span aria-hidden="true">→</span></span>
              </span>
            </Link>

            <Door to="lived" kicker="Overnight" title="Lived" note={CAT_NOTE.lived} enter="Ride the sleeper" />
            <Door to="trips" kicker="Vacancy" title="Trips" note={CAT_NOTE.trips} enter="Check in" />
            <Door to="roots" kicker="By air mail" title="Roots" note={CAT_NOTE.roots} enter="Open the letter" />
            <Door to="orbit" kicker="Home turf" title="Orbit" note={CAT_NOTE.orbit} enter="Walk around" />
            <a className="hub-door hub-atlas" href="https://toronto.jarabana.com" target="_blank" rel="noreferrer">
              <span className="hub-door__kicker">A separate line</span>
              <span className="hub-atlas__sign">Toronto <span>by SJ and MK</span></span>
              <span className="hub-door__note">A shared map of the city by r00mates.</span>
              <span className="hub-door__enter">Open the city map <span aria-hidden="true">↗</span></span>
              <span className="or-star" aria-hidden="true">✦</span>
            </a>
          </nav>

          <footer className="or-foot">
            <span>MMXXVI</span>
            <span>{everywhere.filter((p) => p.cat !== 'future').length} places, one centre</span>
            <span>jarabana.com/travel</span>
          </footer>
        </div>
      </div>
    </PageTransition>
  );
}
