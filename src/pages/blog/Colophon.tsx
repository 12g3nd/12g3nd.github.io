import { useEffect, useRef, useState } from 'react';
import { record1bit, reduced } from './data';

/* Short lines ending on the edge of the Golden Record. Broken so they lengthen
 * to the middle and shorten again: the ragged left edge then runs as a second
 * arc, parallel to the disc. Change the words and the break points go with
 * them; check the left edge still curves. */
const LETTER = [
  'essays and logs,',
  'a mixture of words,',
  'even talking to 0uter 5pace,',
  'append-only. each one goes out',
  'roughly once a month, and',
  'the feed gets them too.',
];

/* The S is the Cool S, the one drawn in the margin of every exercise book,
 * from its usual six strokes and two crossings on a 60 x 100 grid. */
const COOL_S = 'M0,20 L30,0 L60,20 M0,20 L0,40 L30,60 L30,80 M30,20 L30,40 L60,60 L60,80 L30,100 L0,80 L0,60 L15,50 M60,20 L60,40 L45,50';
/* The underline: a sine that decays as it goes, ending in one pixel. */
const WAVE = 'M' + Array.from({ length: 121 }, (_, i) => {
  const x = i * 3;
  return `${x},${(14 + Math.sin(x / 9) * 11 * (1 - x / 380) ** 1.4).toFixed(1)}`;
}).join(' L');

/** Written in order once it is in view: the greeting, the S, the name, then the signal. */
function Signature() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(() => reduced());
  useEffect(() => {
    const el = ref.current;
    if (!el || on) return;
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { setOn(true); io.disconnect(); }
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [on]);
  return (
    <div ref={ref} className={`tx-sig${on ? ' is-on' : ''}`}>
      <p className="tx-sig__l1">Yours truly,</p>
      <p className="tx-sig__l2" aria-label="Srihith Jarabana">
        <svg className="tx-sig__s" viewBox="-5 -5 70 110" aria-hidden="true">
          <path d={COOL_S} className="tx-sig__s-ghost" pathLength={1} />
          <path d={COOL_S} className="tx-sig__s-ink" pathLength={1} />
        </svg>
        <span className="tx-sig__name" aria-hidden="true">rihith Jarabana</span>
      </p>
      <svg className="tx-sig__wave" viewBox="-2 0 380 30" aria-hidden="true">
        <path d={WAVE} pathLength={1} />
        <rect x={366} y={10} width={8} height={8} />
      </svg>
    </div>
  );
}

export default function Colophon() {
  // each line ends where the disc's edge is at that height (rem)
  const R = 17, LH = 2.35, mid = (LETTER.length - 1) / 2;
  return (
    <section className="tx-colophon" aria-label="About these transmissions">
      <Signature />
      <img className="tx-record" src={record1bit} alt="" loading="lazy" />
      <p className="tx-letter">
        {LETTER.map((l, i) => {
          const y = (i - mid) * LH;
          return <span key={i} style={{ marginRight: `${Math.sqrt(Math.max(0, R * R - y * y)) + 1.5}rem` }}>{l}</span>;
        })}
      </p>
      <p className="tx-record__credit">The Voyager Golden Record, NASA/JPL, public domain.</p>
    </section>
  );
}
