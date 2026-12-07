import { useEffect, useRef, type CSSProperties } from 'react';
import { reduced } from './data';

/* A rocket in type, standing faint behind the station log's table and
 * lifting on three engines: the way out, drawn the way a teletype would.
 *
 * The rocket is fixed art; everything around it is drawn a frame at a time
 * from seeded noise, so it moves the same way on every visit and the
 * screenshot harness (reduced motion) always photographs the same still. Two
 * layers share one grid: the hull, smoke and stars in ink, the flame alone in
 * the signal orange, because colour in this world only ever arrives as
 * interference. It writes text into two <pre>s and never re-renders through
 * React, and it stops when it is off screen or the tab is hidden. */

/* 41 columns, the main engine on column 20 and the boosters on 8.5 and 31.5.
   {N} is the latest transmission's number, read down the hull. */
const HULL = [
  '                    .',
  '                   /^\\',
  '                  /:::\\',
  '                 /:/ \\:\\',
  '                /:/   \\:\\',
  '               /:/  .  \\:\\',
  '              /:/  /|\\  \\:\\',
  '             /_/__/_|_\\__\\_\\',
  '             |.-----------.|',
  '             ||  .-----.  ||',
  '             ||  | .-. |  ||',
  '             ||  | | | |  ||',
  '             ||  | \'-\' |  ||',
  '             ||  \'-----\'  ||',
  '             ||     {0}     ||',
  '             ||     {1}     ||',
  '             ||     {2}     ||',
  '             ||     {3}     ||',
  '             ||     {4}     ||',
  '             |\'-----------\'|',
  '             |o===========o|',
  '             |  ||     ||  |',
  '             |  ||  @  ||  |',
  '             |  ||     ||  |',
  '             |o===========o|',
  '        /\\   |.-----------.|   /\\',
  '       /::\\  ||[]  [ ]  []||  /::\\',
  '       |::|  ||  _______  ||  |::|',
  '       |::|  || |=======| ||  |::|',
  '       |::|  || |=======| ||  |::|',
  '       |::|  || |_______| ||  |::|',
  '       |::|  ||           ||  |::|',
  '       |::|==|\'-----------\'|==|::|',
  '       |::|  |o===========o|  |::|',
  '      /|::|\\ |   |  |  |   | /|::|\\',
  '     / |::| \\|   |  |  |   |/ |::| \\',
  '    /__|::|__\\___|__|__|___/__|::|__\\',
  '       \\__/   \\___________/   \\__/',
  '       /__\\    \\_|_|_|_|_/    /__\\',
  '                /_______\\',
];

const W = 63; // grid width; the hull sits in the middle
const OFF = (W - 41) >> 1;
const PLUME = 20; // rows of fire and smoke below the hull
export const ROCKET_ROWS = HULL.length + PLUME;
const FPS = 12;

// Hot to cool. The flame's own layer only ever holds these.
const FIRE = ['.', ':', '+', '*', '%', '#', '@'];
const SMOKE = [' ', '.', '.', '-', '~', 'o', 'O', '0', '@'];

function hash(x: number, y: number, s: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise, so smoke billows instead of fizzing. */
function noise(x: number, y: number, s: number) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const ENGINES = [
  { x: OFF + 20, w: 4, len: 11 }, // main
  { x: OFF + 8.5, w: 1.5, len: 7 },
  { x: OFF + 31.5, w: 1.5, len: 7 },
];

// Stars, placed once, kept clear of the hull's own columns.
const STARS = Array.from({ length: 46 }, (_, i) => {
  const r = HULL.length + PLUME;
  let x = Math.floor(hash(i, 1, 7) * W);
  const y = Math.floor(hash(i, 2, 7) * (r - 8));
  if (x > OFF + 2 && x < OFF + 39 && y > 0) x = hash(i, 3, 7) < 0.5 ? Math.floor(hash(i, 4, 7) * (OFF + 1)) : OFF + 40 + Math.floor(hash(i, 5, 7) * (W - OFF - 40));
  return { x, y, period: 9 + Math.floor(hash(i, 6, 7) * 23), phase: Math.floor(hash(i, 8, 7) * 40) };
});

function frame(f: number, num: string) {
  const label = `TX-${num}`.padEnd(5).slice(0, 5);
  const ink: string[][] = [];
  const fire: string[][] = [];
  for (let y = 0; y < ROCKET_ROWS; y++) {
    ink.push(new Array(W).fill(' '));
    fire.push(new Array(W).fill(' '));
  }

  for (const s of STARS) {
    const t = (f + s.phase) % s.period;
    ink[s.y][s.x] = t === 0 ? '*' : t === 1 || t === s.period - 1 ? '+' : t < s.period / 2 ? '.' : ' ';
  }

  // Smoke first, under the flame: a cloud that widens and rolls away below.
  for (let r = 0; r < PLUME; r++) {
    const y = HULL.length + r;
    const spread = 3 + r * 1.25;
    const drift = f * 0.55;
    for (let x = 0; x < W; x++) {
      const dx = Math.abs(x - (OFF + 20)) / spread;
      if (dx > 1.25) continue;
      const fade = Math.min(1, r / 7) * (1 - Math.max(0, r - PLUME + 6) / 7);
      const n = noise(x * 0.32, (r - drift) * 0.42, 11) * 0.75 + noise(x * 0.9, (r - drift) * 1.1, 12) * 0.25;
      const d = (n - dx * 0.55) * fade * 1.5;
      if (d > 0.18) ink[y][x] = SMOKE[Math.min(SMOKE.length - 1, Math.floor(d * SMOKE.length))];
    }
  }

  // Fire: a hot core under each nozzle that flickers in length and lean.
  for (const [i, e] of ENGINES.entries()) {
    const len = e.len + Math.floor(hash(f, i, 3) * 4);
    for (let r = 0; r < len; r++) {
      const y = HULL.length + r;
      const t = r / len;
      const half = e.w * (1 - t * 0.55) + 0.4;
      const lean = (noise(f * 0.7, i * 5 + r * 0.3, 5) - 0.5) * t * 2.2;
      for (let x = Math.floor(e.x - half - 1); x <= Math.ceil(e.x + half + 1); x++) {
        if (x < 0 || x >= W) continue;
        const dx = Math.abs(x - e.x - lean) / half;
        const heat = 1 - dx * 0.8 - t * 0.85 + (hash(x, y, f) - 0.5) * 0.35;
        if (heat <= 0.05) continue;
        fire[y][x] = FIRE[Math.min(FIRE.length - 1, Math.floor(heat * FIRE.length))];
        ink[y][x] = ' ';
      }
    }
  }

  HULL.forEach((line, y) => {
    const text = line.replace(/\{(\d)\}/g, (_, k: string) => label[+k]);
    for (let x = 0; x < text.length; x++) if (text[x] !== ' ') { ink[y][OFF + x] = text[x]; fire[y][OFF + x] = ' '; }
  });

  return { ink: ink.map((l) => l.join('')).join('\n'), fire: fire.map((l) => l.join('')).join('\n') };
}

export default function Rocket({ num }: { num: string }) {
  const box = useRef<HTMLDivElement>(null);
  const inkRef = useRef<HTMLPreElement>(null);
  const fireRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const el = box.current, ink = inkRef.current, fire = fireRef.current;
    if (!el || !ink || !fire) return;
    let f = 0, timer = 0, seen = false;
    const draw = () => {
      const fr = frame(f, num);
      ink.textContent = fr.ink;
      fire.textContent = fr.fire;
    };
    draw();
    if (reduced()) return;

    const run = () => {
      window.clearInterval(timer);
      timer = 0;
      if (!seen || document.hidden) return;
      timer = window.setInterval(() => { f++; draw(); }, 1000 / FPS);
    };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    io.observe(el);
    document.addEventListener('visibilitychange', run);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', run);
      window.clearInterval(timer);
    };
  }, [num]);

  return (
    <div className="tx-rocket" ref={box} aria-hidden="true" style={{ '--rows': ROCKET_ROWS, '--cols': W } as CSSProperties}>
      <pre className="tx-rocket__ink" ref={inkRef} />
      <pre className="tx-rocket__fire" ref={fireRef} />
    </div>
  );
}
