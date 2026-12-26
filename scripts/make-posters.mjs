// Draws the web images for the transmission posters on /blog from their masters.
//
//   node scripts/make-posters.mjs
//
// Each poster is built in Affinity from public-domain and CC0 archive images.
// The native .af files live in scripts/fixtures/transmissions/, which is
// gitignored, like the button artwork; what is committed is the lossless
// 1600x2400 export of each, in src/pages/blog/art/masters/NN-slug.png. That
// keeps the page reproducible from a clean checkout: the .af is only needed the
// day a poster is redrawn.
//
// From each master this writes two files next to it, at the size the page
// shows them:
//   NN-poster.webp  the poster as drawn
//   NN-hybrid.webp  the same, torn by one band of colour signal: channels split
//                   and smeared sideways like a datamoshed frame. The tape shows
//                   this one; the clean poster is what the lens reveals.
//
// Deliberately not part of `npm run build`, like make-buttons.mjs: the outputs
// are committed, and a build should not depend on re-deriving them.
//
// A new poster needs an entry in BANDS. Where the tear falls is a choice per
// poster (across open space, not through the title label at the bottom), and
// the seed fixes its slices, so a re-run reproduces it exactly.

import { readdirSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const DIR = path.resolve('src/pages/blog/art');
const MASTERS = path.join(DIR, 'masters');
const W = 800, H = 1200;

/** [top of the band, its height, both as fractions of the poster; seed] */
const BANDS = {
  '01': [0.40, 0.05, 31],
  '02': [0.33, 0.05, 37],
  '03': [0.47, 0.05, 41],
  '04': [0.56, 0.05, 43],
  '05': [0.53, 0.05, 29],
  '06': [0.42, 0.05, 47],
  '07': [0.52, 0.05, 53],
  '08': [0.36, 0.05, 59],
  '09': [0.45, 0.05, 61],
};

function tear(data, [top, height, seed]) {
  let s = seed * 7919;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const y0 = Math.round(top * H), y1 = Math.min(H, y0 + Math.round(height * H));
  const px = (b, x, y, c) => b[(y * W + Math.min(W - 1, Math.max(0, x))) * 3 + c];
  const out = Buffer.from(data);
  // the band: channels pulled apart and saturated, some rows dragged from a point onward
  for (let y = y0; y < y1; y++) {
    const edge = Math.min(y - y0, y1 - y) / 10;
    const drag = rnd() < 0.35 ? Math.floor(rnd() * W) : W;
    const rowShift = Math.round((rnd() - 0.5) * 24);
    for (let x = 0; x < W; x++) {
      const sx = (x >= drag ? drag : x) + rowShift;
      let r = px(data, sx + 9, y, 0), g = px(data, sx, y, 1), b = px(data, sx - 9, y, 2);
      const m = (r + g + b) / 3;
      r = m + (r - m) * 1.7; g = m + (g - m) * 1.7; b = m + (b - m) * 1.7;
      // the band's top and bottom rows break up in a stepped pattern rather than a hard line
      const t = Math.min(1, edge) * (((x >> 2) + (y >> 2)) % 3 === 0 && edge < 1 ? 0 : 1);
      const i = (y * W + x) * 3;
      out[i] = Math.round(out[i] * (1 - t) + Math.max(0, Math.min(255, r)) * t);
      out[i + 1] = Math.round(out[i + 1] * (1 - t) + Math.max(0, Math.min(255, g)) * t);
      out[i + 2] = Math.round(out[i + 2] * (1 - t) + Math.max(0, Math.min(255, b)) * t);
    }
  }
  // and a few thin slices elsewhere knocked out of line, with a colour fringe
  for (let k = 0; k < 4; k++) {
    const sy = Math.floor(rnd() * H), hh = 3 + Math.floor(rnd() * 10), dx = Math.round((rnd() - 0.5) * 70);
    for (let y = sy; y < Math.min(H, sy + hh); y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      out[i] = px(data, x - dx - 4, y, 0); out[i + 1] = px(data, x - dx, y, 1); out[i + 2] = px(data, x - dx + 4, y, 2);
    }
  }
  return out;
}

for (const file of readdirSync(MASTERS).filter((f) => /^\d\d-.+\.png$/.test(f)).sort()) {
  const n = file.slice(0, 2);
  if (!BANDS[n]) throw new Error(`${file}: no entry in BANDS — choose where its tear falls`);
  const { data } = await sharp(path.join(MASTERS, file)).resize(W, H).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const raw = { raw: { width: W, height: H, channels: 3 } };
  await sharp(data, raw).webp({ quality: 88 }).toFile(path.join(DIR, `${n}-poster.webp`));
  await sharp(tear(data, BANDS[n]), raw).webp({ quality: 88 }).toFile(path.join(DIR, `${n}-hybrid.webp`));
  console.log(`  ${n}  ${file}`);
}
