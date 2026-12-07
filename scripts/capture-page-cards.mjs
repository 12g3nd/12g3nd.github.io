// A page's own social card: the page itself, photographed -> public/og/pages/
//
// The transmissions and poems get cards drawn from a template
// (capture-og-cards.mjs). A page that is already a picture of itself is better
// shown as it is, so this opens the built site and photographs one element of
// it at 1200x630. Which routes have a card is decided by `cardAlt` in
// src/data/routeMeta.ts; prerenderPlugin.ts picks the PNG up when it exists.
//
// It photographs a *built* site, for the same reason scripts/visual.mjs does:
// the dev server renders its first loads differently. Reduced motion, so the
// page is in its finished state (on /business, the cursor already on the
// work), and the clock is not pinned, which nothing on these pages reads.
//
//   npm run build && npx vite preview --port 4173      # in one terminal
//   node scripts/capture-page-cards.mjs [base-url]     # default localhost:4173
//
// Run locally and commit the PNGs, like every other card. Re-run when the page
// changes in a way the card would show.

import { chromium } from 'playwright';
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';

const BASE = process.argv[2] || 'http://localhost:4173';
const OUT_DIR = path.resolve('public', 'og', 'pages');
const W = 1200;
const H = 630;

// `frame` is the element that becomes the card, cropped to its top 630px.
const PAGES = [{ route: '/business', name: 'business', frame: '.wb' }];

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  // Tall enough that the frame runs past the card, so the crop is the page's
  // own top edge and never the bottom of a short viewport.
  const context = await browser.newContext({ viewport: { width: W, height: 1000 }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  const page = await context.newPage();

  for (const p of PAGES) {
    await page.goto(BASE + p.route, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const frame = page.locator(p.frame);
    await frame.waitFor();
    // Images in the frame are lazy; make them arrive before the shutter.
    await page.evaluate(async (sel) => {
      const imgs = [...document.querySelectorAll(`${sel} img`)];
      imgs.forEach((i) => { i.loading = 'eager'; });
      await Promise.all(imgs.map((i) => i.decode().catch(() => {})));
    }, p.frame);
    const box = await frame.boundingBox();
    if (!box || box.height < H) throw new Error(`${p.route}: ${p.frame} is shorter than the card`);
    const out = path.join(OUT_DIR, `${p.name}.png`);
    await page.screenshot({ path: out, clip: { x: box.x, y: box.y, width: W, height: H } });
    console.log(`card ${p.route.padEnd(12)} ${((await stat(out)).size / 1024).toFixed(0)} KB`);
  }

  await browser.close();
}

await main();
