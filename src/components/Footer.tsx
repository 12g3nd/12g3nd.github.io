import { Link } from 'react-router-dom';
import { buildInfo } from 'virtual:build-info';
import VisitorCounter from './VisitorCounter';
import ButtonWall from './ButtonWall';
import './Footer.css';
import Sep from './Sep';

export default function Footer() {
  return (
    <footer className="brutalist-footer">
      <div className="webring-container">
        {/* Three columns, two rows. The middle column is the ring and badge
            wall over the copyright; each side column is a roundel stacked on
            its text and centred over it: Phaeton falling over the visit
            count, a phoenix rising from its flames over the motto, which
            says to rise again. In the DOM the ring comes first, so a phone,
            where everything stacks, still leads with it. */}
        <div className="footer-baseline">
        <div className="footer-ring">
        <div className="webring-widget">
          <a href="https://uoftwebring.com/redirect?nav=prev&id=40" className="webring-nav" aria-label="Previous site in the UofT Webring">
            ←
          </a>
          <a href="https://uoftwebring.com" target="_blank" rel="noopener noreferrer" className="webring-logo-link" aria-label="UofT Webring">
            {/* Served from public/ rather than uoftwebring.com. The remote copy
                was the footer's one third-party fetch, and because it is sized
                `height: auto` the footer stood at one height before it arrived
                and another after — a layout shift on every page. Explicit
                dimensions below make that impossible; the link still points at
                the ring, only the image is local. Re-copy the file if the ring
                ever redesigns its logo. */}
            <img
              src="/ring_logo.svg"
              alt=""
              className="webring-logo-img"
              width="28"
              height="28"
            />
          </a>
          <a href="https://uoftwebring.com/redirect?nav=next&id=40" className="webring-nav" aria-label="Next site in the UofT Webring">
            →
          </a>
        </div>

        {/* The button the ring was always missing, plus the badge wall. */}
        <ButtonWall />
        </div>

          {/* The centre column is `auto` and the outer two are equal
              fractions, so the copyright stays optically centred no matter
              how wide the count or the motto get. */}
          <div className="footer-side footer-side--start">
            <span className="footer-art footer-art--phaeton" aria-hidden="true" />
            <VisitorCounter />
          </div>

          <div className="footer-centre">
            <p className="footer-credits">COPYRIGHT © 2026 SRIHITH JARABANA. ALL RIGHTS RESERVED.</p>
            {/* The date of the last commit, not of this page load — see
                scripts/buildInfoPlugin.ts. A stamp that reads "today" every day
                is the version of this everyone got wrong. <time> so the machine
                reading gets the same fact as the human one. */}
            <p className="footer-updated">
              LAST UPDATED <time dateTime={buildInfo.date}>{buildInfo.date}</time>
              {buildInfo.exact && buildInfo.sha && (
                <span className="footer-updated__sha"> <Sep /> {buildInfo.sha}</span>
              )}
              {/* The only route not in the nav, so this is the only way to
                  find it that isn't typing the URL. */}
              <span className="footer-updated__sha"> <Sep /> </span>
              <Link className="footer-index" to="/sitemap">INDEX OF /</Link>
            </p>
          </div>

          {/* Both readings live in the DOM, so a screen reader gets the Latin
              and its translation without needing the hover state that reveals
              the second one visually. */}
          <div className="footer-side footer-side--end">
            <span className="footer-art footer-art--phoenix" aria-hidden="true" />
            <p className="footer-motto" tabIndex={0}>
              <span className="footer-motto__latin">Crescere est resurgere</span>
              <span className="footer-motto__english">To grow is to rise again</span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
