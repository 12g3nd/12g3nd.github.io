/* /travel/orbit: the places I can go back to without having to pack a bag, as
 * a pixel overworld at home-turf zoom. The real coastlines are rasterised to a
 * few hundred pixels, with the real line between day and night dithered across
 * them, and every place is a sprite. Pressing one opens its dialogue. */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import PageTransition from '../../components/PageTransition';
import useDocumentMeta from '../../hooks/useDocumentMeta';
import { routeMeta } from '../../data/routeMeta';
import { project, type Fit } from '../../utils/equalEarth';
import { everywhere, orbit, terminus, CAT_LABEL, CAT_NOTE, type Cat, type TPlace } from './data';
import { clock, sun, useNow, SKY_WORD } from './sky';
import { useWorld } from './world';
import { figletOrbit } from './figlet';
import Back from './Back';

/* ── projection, backwards ────────────────────────────── */
const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
function unproject(fit: Fit, wx: number, wy: number): [number, number] {
  const x = (wx - fit.tx) / fit.k;
  const y = (fit.ty - wy) / fit.k;
  let l = y / A1;
  for (let i = 0; i < 10; i++) {
    const l2 = l * l, l6 = l2 * l2 * l2;
    const f = l * (A1 + A2 * l2 + l6 * (A3 + A4 * l2)) - y;
    const fp = A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2);
    l -= f / fp;
  }
  const l2 = l * l, l6 = l2 * l2 * l2;
  const lambda = (M * x * (A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2))) / Math.cos(l);
  const phi = Math.asin(Math.max(-1, Math.min(1, Math.sin(l) / M)));
  return [(lambda * 180) / Math.PI, (phi * 180) / Math.PI];
}

/* ── areas ────────────────────────────────────────────── */
const AREAS = [
  { id: 'home', label: 'Home turf', box: { west: -84, east: -70.5, south: 39.5, north: 47.2 } },
  { id: 'gta', label: 'GTA', box: { west: -80.7, east: -78.7, south: 43.15, north: 44.05 } },
] as const;
type AreaId = (typeof AREAS)[number]['id'];
const ASPECT = 2.1;

/* The 1:110m land outline has no lakes, so the Great Lakes come out as land.
 * At home-turf zoom that is the whole picture, so these are cut back out by
 * hand: rough outlines, good to a map pixel or so. */
const LAKES: [number, number][][] = [
  // Ontario
  [[43.25, -79.8], [43.33, -79.75], [43.45, -79.65], [43.58, -79.5], [43.63, -79.38], [43.7, -79.25], [43.83, -79.03], [43.87, -78.8], [43.9, -78.4], [43.95, -78.15], [43.98, -77.75], [43.85, -77.55], [43.92, -77.15], [44.05, -76.95], [44.2, -76.55], [44.15, -76.3], [43.95, -76.25], [43.75, -76.2], [43.47, -76.5], [43.3, -77.0], [43.25, -77.6], [43.35, -78.0], [43.37, -78.5], [43.28, -79.05], [43.2, -79.56]],
  // Erie
  [[42.88, -78.9], [42.85, -79.25], [42.83, -79.6], [42.78, -80.0], [42.57, -80.15], [42.6, -80.5], [42.65, -81.2], [42.3, -81.9], [42.1, -82.4], [41.95, -82.5], [42.05, -83.1], [41.7, -83.45], [41.45, -82.7], [41.5, -81.7], [41.75, -81.25], [41.95, -80.6], [42.13, -80.08], [42.48, -79.33]],
  // Huron and Georgian Bay
  [[43.0, -82.42], [43.31, -81.76], [43.74, -81.72], [44.17, -81.64], [44.5, -81.37], [44.85, -81.45], [45.25, -81.66], [45.22, -81.55], [44.98, -81.25], [44.74, -81.14], [44.57, -80.94], [44.61, -80.59], [44.5, -80.22], [44.52, -80.02], [44.77, -79.93], [44.87, -79.82], [45.34, -80.04], [45.77, -80.55], [45.95, -80.9], [45.97, -81.5], [45.8, -81.75], [45.6, -82.0], [45.7, -82.6], [45.85, -83.2], [45.98, -83.9], [45.42, -83.82], [45.06, -83.43], [44.42, -83.33], [44.27, -83.52], [43.65, -83.85], [44.05, -83.0], [43.85, -82.65], [43.27, -82.53]],
  // Simcoe
  [[44.6, -79.42], [44.45, -79.25], [44.25, -79.35], [44.3, -79.55], [44.4, -79.65], [44.5, -79.55]],
];
const lakesPath = (fit: Fit) => {
  const p = new Path2D();
  for (const lake of LAKES) {
    lake.forEach(([lat, lng], i) => {
      const [x, y] = project(lng, lat, fit);
      if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
    });
    p.closePath();
  }
  return p;
};

type VB = { x: number; y: number; w: number; h: number };
function viewOf(id: AreaId, fit: Fit): VB {
  const { west, east, south, north } = AREAS.find((r) => r.id === id)!.box;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i <= 8; i++) {
    const lng = west + ((east - west) * i) / 8, lat = south + ((north - south) * i) / 8;
    for (const [px, py] of [project(lng, south, fit), project(lng, north, fit), project(west, lat, fit), project(east, lat, fit)]) {
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
    }
  }
  let w = x1 - x0, h = y1 - y0;
  if (w / h > ASPECT) h = w / ASPECT; else w = h * ASPECT;
  return { x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h };
}

/* ── sprites, 8 by 8 ──────────────────────────────────── */
const INK: Record<string, string> = {
  R: '#d8433a', W: '#f3ead2', B: '#2a1d14', D: '#6b3b1f', C: '#e7c98f', Y: '#f4c542', G: '#2f8a3e', g: '#1f6a2e',
  F: '#3c7fd1', O: '#f3ead2', K: '#f4c542', k: '#5a4410', P: '#e05a9a',
};
const SPRITE: Record<Cat, string[]> = {
  tsj: ['..RRRR..', '.RRRRRR.', 'RRRRRRRR', '.WWWWWW.', '.WBWWBW.', '.WWWWWW.', '.WWDDWW.', '.WWDDWW.'],
  terminus: ['.Y....Y.', 'YYY..YYY', '.C....C.', '.CCCCCC.', '.CYCCYC.', '.CCDDCC.', '.CCDDCC.', 'CCCDDCCC'],
  lived: ['...RR...', '..RRRR..', '.RRRRRR.', 'RRRRRRRR', '.CCCCCC.', '.CYCCDC.', '.CCCCDC.', '.CCCCDC.'],
  roots: ['..GGGG..', '.GgGGgG.', 'GGGGGGGG', 'GgGGGGgG', '.GGGGGG.', '...DD...', '...DD...', '..DDDD..'],
  trips: ['.BFFFF..', '.BFFFFF.', '.BFFFF..', '.B......', '.B......', '.B......', '.B......', 'BBB.....'],
  orbit: ['........', '...OO...', '..OPPO..', '.OPPPPO.', '.OPPPPO.', '..OPPO..', '...OO...', '........'],
  future: ['KKKKKKKK', 'Kk....kK', 'K.YYYY.K', 'K....Y.K', 'K...Y..K', 'K......K', 'K...Y..K', 'KKKKKKKK'],
};
const PRIORITY: Cat[] = ['terminus', 'tsj', 'future', 'lived', 'roots', 'trips', 'orbit'];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hash = (x: number, y: number) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
const rgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const PAL = {
  sea: rgb('#24407a'), sea2: rgb('#2f56a0'), land: rgb('#3f8a3a'), land2: rgb('#357a33'), coast: rgb('#d9b85a'),
  nsea: rgb('#0b1530'), nsea2: rgb('#122046'), nland: rgb('#173322'), nland2: rgb('#132b1c'), ncoast: rgb('#5a4b22'),
};

type Placed = { p: TPlace; px: number; py: number };

function useMapWidth(ref: React.RefObject<HTMLElement | null>) {
  const [w, setW] = useState(1000);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

function Dialogue({ p, now }: { p: TPlace; now: Date }) {
  const s = sun(p.lat, p.lng, now).state;
  // home needs no dates or gloss: where it is, and the hour there, is enough
  const lines = p.cat === 'terminus'
    ? `${p.city}, ${p.country}. It's ${clock(p.tz, now)} there, ${SKY_WORD[s]}.`
    : `${p.city}, ${p.country}. It's ${clock(p.tz, now)} there, ${SKY_WORD[s]}. ${p.when.length ? p.when.join('; ') + '.' : ''} ${CAT_NOTE[p.cat]}`;
  // typed out once per place (the parent keys this by place); instant under reduced motion
  const [n, setN] = useState(() => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 999 : 0));
  useEffect(() => {
    if (n >= 400) return;
    const id = setInterval(() => setN((k) => { if (k >= 400) clearInterval(id); return k + 2; }), 18);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- started once; it stops itself
  }, []);
  return (
    <div className="px-dialogue" role="status" aria-live="polite">
      <div className="px-dialogue__text">
        <p className="px-dialogue__name">{CAT_LABEL[p.cat]}</p>
        <p className="px-dialogue__line" aria-label={lines}>{lines.slice(0, n)}<span className="px-caret" aria-hidden="true">▼</span></p>
      </div>
    </div>
  );
}

// Homes inside the home-turf box (Columbus is outside it).
const nearHomes = everywhere.filter((p) => p.cat === 'lived' && p.lat > 42 && p.lng > -84);
const PLACES = [terminus, ...nearHomes, ...orbit];
const MENUS: [string, TPlace[]][] = [['Orbit', orbit], ['Home', [terminus]], ['Lived nearby', nearHomes]];

export default function Orbit() {
  useDocumentMeta(routeMeta.travelOrbit.title, routeMeta.travelOrbit.description);
  const now = useNow(60000);
  const world = useWorld();
  const [area, setArea] = useState<AreaId>('home');
  const [sel, setSel] = useState<TPlace>(terminus);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cssW = useMapWidth(wrap);
  // at least four screen pixels to a map pixel, so sprites stay tappable
  const W = Math.round(Math.max(150, Math.min(320, cssW / 4)));
  const H = Math.round(W / ASPECT);
  const vb = useMemo(() => (world ? viewOf(area, world.fit) : null), [area, world]);

  const placed: Placed[] = useMemo(() => {
    const out: Placed[] = [];
    if (!world || !vb) return out;
    const taken: { x: number; y: number }[] = [];
    const order = [...PLACES].sort((a, b) => PRIORITY.indexOf(a.cat) - PRIORITY.indexOf(b.cat));
    for (const p of order) {
      const [wx, wy] = project(p.lng, p.lat, world.fit);
      const px = Math.round(((wx - vb.x) / vb.w) * W);
      const py = Math.round(((wy - vb.y) / vb.h) * H);
      if (px < 2 || py < 6 || px > W - 2 || py > H - 1) continue;
      if (taken.some((t) => Math.abs(t.x - px) < 9 && Math.abs(t.y - py) < 9)) continue;
      taken.push({ x: px, y: py });
      out.push({ p, px, py });
    }
    return out;
  }, [vb, W, H, world]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !world || !vb) return;
    c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.setTransform(W / vb.w, 0, 0, H / vb.h, (-vb.x * W) / vb.w, (-vb.y * H) / vb.h);
    ctx.fillStyle = '#000';
    ctx.fill(new Path2D(world.land));
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fill(lakesPath(world.fit));
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
    const mask = ctx.getImageData(0, 0, W, H).data;
    const land = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && mask[(y * W + x) * 4 + 3] > 110;
    const img = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const isLand = land(x, y);
        const coast = isLand && (!land(x + 1, y) || !land(x - 1, y) || !land(x, y + 1) || !land(x, y - 1));
        const [lng, lat] = unproject(world.fit, vb.x + ((x + 0.5) / W) * vb.w, vb.y + ((y + 0.5) / H) * vb.h);
        const alt = Number.isFinite(lng) && Math.abs(lng) <= 180 ? sun(lat, lng, now).alt : 0;
        // fully lit above the horizon, fully dark past civil dusk, dithered between
        const dark = Math.min(1, Math.max(0, -alt / 8));
        const night = dark * 16 > BAYER[(y % 4) * 4 + (x % 4)];
        const h = hash(x, y) % 23;
        const c2 = isLand
          ? coast ? (night ? PAL.ncoast : PAL.coast) : h < 6 ? (night ? PAL.nland2 : PAL.land2) : (night ? PAL.nland : PAL.land)
          : h === 0 && y % 3 === 0 ? (night ? PAL.nsea2 : PAL.sea2) : (night ? PAL.nsea : PAL.sea);
        const i = (y * W + x) * 4;
        img.data[i] = c2[0]; img.data[i + 1] = c2[1]; img.data[i + 2] = c2[2]; img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    for (const { p, px, py } of placed) {
      const rows = SPRITE[p.cat];
      const ox = px - 4, oy = py - 8;
      // a one-pixel outline, then the sprite
      ctx.fillStyle = '#0a0a12';
      rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') ctx.fillRect(ox + i - 1, oy + j - 1, 3, 3); }));
      rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { ctx.fillStyle = INK[ch]; ctx.fillRect(ox + i, oy + j, 1, 1); } }));
    }
  }, [vb, W, H, placed, now, world]);

  const pick = (p: TPlace) => {
    setSel(p);
    // a place this area's map has no room for moves it to the smaller area
    // that shows it
    if (!placed.some((q) => q.p.id === p.id)) {
      const b = AREAS.find((x) => x.id === 'gta')!.box;
      setArea(p.lng >= b.west && p.lng <= b.east && p.lat >= b.south && p.lat <= b.north ? 'gta' : 'home');
    }
  };
  const here = placed.find((q) => q.p.id === sel.id);

  return (
    <PageTransition>
      <div className="tw px px--orbit">
        <header className="px-head">
          <Back className="px-back" />
          <pre className="px-figlet" aria-hidden="true">{figletOrbit}</pre>
          <h1 className="tw-sr">Orbit</h1>
          <p className="px-sub">
            Places I can go back to without having to pack a bag. The starting area. The shadow is night, where it is
            right now.
          </p>
        </header>

        <div className="px-frame">
          <div className="px-tabs" role="tablist" aria-label="Area">
            {AREAS.map((a) => (
              <button key={a.id} type="button" role="tab" aria-selected={area === a.id} onClick={() => setArea(a.id)}>{a.label}</button>
            ))}
          </div>
          <div className="px-map" ref={wrap} data-pending={world ? undefined : ''}>
            <canvas ref={canvas} className="px-canvas" role="img" aria-label={`Pixel map, ${AREAS.find((a) => a.id === area)!.label}`} />
            {placed.map(({ p, px, py }) => (
              <button key={p.id} type="button" className="px-hit" aria-label={`${p.city}, ${CAT_LABEL[p.cat]}`} aria-pressed={sel.id === p.id}
                style={{ left: `${((px - 5) / W) * 100}%`, top: `${((py - 9) / H) * 100}%`, width: `${(10 / W) * 100}%`, height: `${(10 / H) * 100}%` } as CSSProperties}
                onClick={() => pick(p)} />
            ))}
            {placed.map(({ p, px, py }) => (
              <span key={`l-${p.id}`} className={`px-label px-label--${p.cat}`} aria-hidden="true"
                style={{ left: `${((px + 6) / W) * 100}%`, top: `${((py - 6) / H) * 100}%` }}>{p.city}</span>
            ))}
            {here && (
              <span className="px-cursor" aria-hidden="true" style={{ left: `${(here.px / W) * 100}%`, top: `${((here.py - 9) / H) * 100}%` }}>▼</span>
            )}
          </div>
          <Dialogue key={sel.id} p={sel} now={now} />
        </div>

        <section className="px-menus" aria-label="Every place">
          {MENUS.map(([name, list]) => (
            <div key={name} className="px-menu">
              <h2>{name}</h2>
              <ul>
                {list.map((p) => (
                  <li key={p.id}><button type="button" aria-pressed={sel.id === p.id} onClick={() => pick(p)}>{p.city}</button></li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </div>
    </PageTransition>
  );
}
