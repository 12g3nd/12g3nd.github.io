import { useEffect, useRef, useState } from 'react';
import { INK, PAPER, reduced } from './data';

interface SstvProps {
  src: string;
  /** ms for a full frame */
  duration?: number;
  /** called as lines arrive, with progress 0..1 and the newest line's pixels */
  onProgress?: (p: number, row: Uint8ClampedArray | null) => void;
}

/**
 * A poster arriving the way pictures come down from spacecraft and the ISS:
 * slow-scan television, painted top to bottom one line at a time out of the
 * static. It decodes on mount; give it a new key to decode again.
 *
 * The finished <img> is always in the DOM underneath, so the poster is there
 * for anything that does not run the canvas: reduced motion skips straight to
 * it, and so does a screenshot harness that has paused the clock.
 */
export default function Sstv({ src, duration = 2600, onProgress }: SstvProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(() => reduced());

  useEffect(() => {
    const c = canvas.current, box = wrap.current;
    if (!c || !box || done) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(box.clientWidth * dpr)), H = Math.max(1, Math.round(box.clientHeight * dpr));
    c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;

    // Static: a tall strip of ink-and-paper hiss with a few stray pixels of
    // colour, drawn at a jumping offset under the lines not yet arrived.
    const noise = document.createElement('canvas');
    noise.width = W; noise.height = H * 2;
    const nctx = noise.getContext('2d')!;
    const nd = nctx.createImageData(W, H * 2);
    for (let i = 0; i < W * H * 2; i++) {
      const v = Math.random();
      let col = v < 0.42 ? INK : PAPER;
      if (v > 0.965) { const k = Math.floor(Math.random() * 3); col = [k === 0 ? 255 : 30, k === 1 ? 200 : 40, k === 2 ? 255 : 60]; }
      nd.data[i * 4] = col[0]; nd.data[i * 4 + 1] = col[1]; nd.data[i * 4 + 2] = col[2]; nd.data[i * 4 + 3] = 255;
    }
    nctx.putImageData(nd, 0, 0);

    let raf = 0, start = 0;
    const img = new Image();
    img.src = src;
    const frame = document.createElement('canvas');
    frame.width = W; frame.height = H;
    const fctx = frame.getContext('2d')!;
    const step = (t: number) => {
      if (!start) start = t;
      const p = Math.min(1, (t - start) / duration);
      const y = Math.floor(p * H);
      ctx.drawImage(frame, 0, 0, W, y, 0, 0, W, y);
      // the newest lines still wobble while the receiver locks on
      const band = Math.min(y, Math.round(18 * dpr));
      for (let k = 0; k < band; k += 2) {
        const yy = y - band + k, dx = Math.round(Math.sin(t / 40 + yy) * (band - k) * 0.35);
        ctx.drawImage(frame, 0, yy, W, 2, dx, yy, W, 2);
      }
      if (y < H) {
        const off = Math.floor(Math.random() * H);
        ctx.drawImage(noise, 0, off + y + 2, W, H - y - 2, 0, y + 2, W, H - y - 2);
        ctx.fillStyle = '#ff5a1f';
        ctx.fillRect(0, y, W, Math.max(1, Math.round(2 * dpr)));
      }
      onProgress?.(p, y > 0 ? fctx.getImageData(0, Math.max(0, y - 1), W, 1).data : null);
      if (p < 1) raf = requestAnimationFrame(step);
      else setDone(true);
    };
    img.onload = () => {
      // cover-fit the poster into the frame
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      fctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      raf = requestAnimationFrame(step);
    };
    return () => { cancelAnimationFrame(raf); img.onload = null; };
  }, [done, src, duration, onProgress]);

  return (
    <div ref={wrap} className={`tx-scan${done ? '' : ' is-scanning'}`}>
      <img src={src} alt="" decoding="async" />
      {!done && <canvas ref={canvas} aria-hidden="true" />}
    </div>
  );
}
