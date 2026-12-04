/* The TSJ platform's fittings: the station name laid in tile on the wall, and
 * the clock that hangs beside it. */
import { useEffect, useRef, useState } from 'react';
import { clock } from './sky';

/** A word laid in square tiles, sampled from real type, the way platform
 * walls approximate letters with whole tiles. */
export function Mosaic({ text, rows = 11, fg, bg, grout = '#1a1816', className, label }: {
  text: string; rows?: number; fg: string; bg: string; grout?: string; className?: string; label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  // the screenshot harness waits on data-pending; the face has to load first
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    let live = true;
    const font = (px: number) => `400 ${px}px 'Jersey 25'`;
    document.fonts.load(font(200), text).then(() => {
      const c = ref.current;
      if (!live || !c) return;
      const big = 220;
      const off = document.createElement('canvas');
      const o = off.getContext('2d', { willReadFrequently: true })!;
      o.font = font(big);
      const m = o.measureText(text);
      const asc = m.actualBoundingBoxAscent;
      const ink = asc + m.actualBoundingBoxDescent;
      off.width = Math.ceil(m.width) + 4;
      off.height = Math.ceil(ink) + 4;
      o.font = font(big);
      o.fillStyle = '#000';
      o.fillText(text, 2, asc + 2);
      const cell = off.height / rows;
      const cols = Math.ceil(off.width / cell) + 2;
      const all = rows + 4;
      const data = o.getImageData(0, 0, off.width, off.height).data;
      const tile = 22;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = cols * tile * dpr;
      c.height = all * tile * dpr;
      c.style.aspectRatio = `${cols} / ${all}`;
      const x = c.getContext('2d')!;
      x.scale(dpr, dpr);
      x.fillStyle = grout;
      x.fillRect(0, 0, cols * tile, all * tile);
      let seed = text.length * 97;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let r = 0; r < all; r++) {
        for (let k = 0; k < cols; k++) {
          const sx = Math.floor((k - 1 + 0.5) * cell);
          const sy = Math.floor((r - 2 + 0.5) * cell);
          const on = sx >= 0 && sy >= 0 && sx < off.width && sy < off.height && data[(sy * off.width + sx) * 4 + 3] > 110;
          x.fillStyle = on ? fg : bg;
          x.fillRect(k * tile + 1, r * tile + 1, tile - 2, tile - 2);
          // every tile glazed a little differently
          x.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${rnd() * 0.08})`;
          x.fillRect(k * tile + 1, r * tile + 1, tile - 2, tile - 2);
        }
      }
      setDrawn(true);
    });
    return () => { live = false; };
  }, [text, rows, fg, bg, grout]);
  return <canvas ref={ref} className={`nl-mosaic ${className ?? ''}`} role="img" aria-label={label} data-pending={drawn ? undefined : ''} />;
}

export function StationClock({ tz, now }: { tz: string; now: Date }) {
  const [h, m] = clock(tz, now).split(':').map(Number);
  const ha = ((h % 12) + m / 60) * 30;
  const ma = m * 6;
  return (
    <svg className="nl-clock" viewBox="-50 -50 100 100" role="img" aria-label={`Local time ${clock(tz, now)}`}>
      <circle r="47" className="nl-clock__rim" />
      <circle r="42" className="nl-clock__face" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x="-1.6" y="-39" width="3.2" height={i % 3 ? 5 : 9} transform={`rotate(${i * 30})`} className="nl-clock__tick" />
      ))}
      <rect x="-2.2" y="-22" width="4.4" height="26" transform={`rotate(${ha})`} className="nl-clock__hand" />
      <rect x="-1.4" y="-34" width="2.8" height="38" transform={`rotate(${ma})`} className="nl-clock__hand" />
      <circle r="3" className="nl-clock__pin" />
    </svg>
  );
}
