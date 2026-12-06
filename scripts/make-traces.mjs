// The line drawings /projects shows before you look at a project: each one
// traced from that project's own screenshot, white lines on black.
//
//   node scripts/make-traces.mjs
//
// Needs ffmpeg on the PATH (capture-loops.mjs does too). The tracing is
// ffmpeg's Canny edge detector, which keeps type as outlines where a plain
// Laplacian pass (sharp's convolve) lost whole headlines on coloured grounds.
// It is done here rather than as an SVG filter in the browser because the page
// fades the drawing into the photograph on hover, and a live filter under
// anything that moves is what Firefox stutters on.
//
// Re-run after capture-previews.mjs replaces a shot, or the drawing and the
// photograph stop matching. Deliberately not part of `npm run build`, like
// make-posters.mjs: the outputs are committed.
//
// SHOTS mirrors the `shot` field in src/pages/projects/data.ts for every
// project that is drawn; the selected five are shown in colour and need none.

import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import path from 'node:path';

const PUBLIC = path.resolve('public');
const OUT = path.join(PUBLIC, 'projects', 'trace');

const SHOTS = {
  trace: '/projects/trace.jpg',
  lacquer: '/projects/lacquer.jpg',
  fallow: '/projects/fallow.jpg',
  courtiq: '/projects/courtiq.jpg',
  sartorial: '/projects/sartorial.jpg',
  linguascape: '/LinguaPreview.png',
  ploton: '/PlotONPreview.png',
  drift: '/DriftPreview.png',
  krine: '/projects/krine.jpg',
  snapchat: '/filter.png',
  'spring-break': '/SBPPreview.png',
};

mkdirSync(OUT, { recursive: true });
for (const [key, shot] of Object.entries(SHOTS)) {
  const out = path.join(OUT, `${key}.png`);
  // Transparent PNGs are laid on white first, or their empty pixels trace as
  // whatever colour happens to be stored under the alpha.
  execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-i', path.join(PUBLIC, shot),
    '-filter_complex',
    '[0]scale=800:-2,format=rgba[s];color=white,format=rgba[w];[w][s]scale2ref[w][s];[w][s]overlay=shortest=1,format=gray,edgedetect=low=0.06:high=0.18:mode=wires',
    '-frames:v', '1', out,
  ]);
  console.log(`${key.padEnd(13)} ${Math.round(statSync(out).size / 1024)} KB`);
}
