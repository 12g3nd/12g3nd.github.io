// The two short screen recordings /projects plays: fi99.ca's rocket and the
// Toronto map flying in to a neighbourhood. Both are what the live sites do
// when a person is there, recorded rather than described.
//
//   node scripts/capture-loops.mjs [name ...]   (default: both)
//
// Needs ffmpeg on the PATH. Deliberately not part of `npm run build`, like
// make-posters.mjs: the outputs are committed, and a build should not depend on
// a browser recording a third-party site.
//
// Playwright records the whole visit as webm; ffmpeg then keeps the stretch
// worth looping (`from`, `for`, in seconds, chosen by watching a recording),
// drops the audio, scales it to the width the page shows and encodes VP9. If a
// site changes its timing, re-pick those two numbers rather than the waits.
// The page uses public/projects/<name>.jpg (capture-previews.mjs) as the poster
// and shows only that under reduced motion, so the loop is never the only way
// to see the project.

import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const OUT_DIR = path.resolve('public', 'projects');
const SIZE = { width: 1280, height: 640 };

const LOOPS = {
  // A mouse sweep: the rocket tracks the cursor, and the headline types its
  // second word while it does.
  fi99: {
    from: 1.3, for: 8.7,
    run: async (page) => {
      await page.goto('https://fi99.ca', { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      for (let i = 0; i < 40; i++) {
        await page.mouse.move(300 + i * 18, 200 + Math.sin(i / 4) * 120);
        await page.waitForTimeout(120);
      }
      await page.waitForTimeout(1000);
    },
  },
  // The flat night map, then the camera flies down into Kensington Market.
  toronto: {
    from: 3.4, for: 4.6,
    run: async (page) => {
      await page.goto('https://toronto.jarabana.com', { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500);
      await page.getByText('Kensington Market').last().click();
      await page.waitForTimeout(6000);
    },
  },
};

async function main() {
  const only = process.argv.slice(2);
  const names = only.length ? only.filter((n) => n in LOOPS) : Object.keys(LOOPS);
  if (!names.length) {
    console.error(`no loops matched. known: ${Object.keys(LOOPS).join(', ')}`);
    process.exitCode = 1;
    return;
  }

  // WebGL has to be on for either site to draw anything worth recording.
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const name of names) {
    const { from, for: dur, run } = LOOPS[name];
    const dir = await mkdtemp(path.join(tmpdir(), `loop-${name}-`));
    const context = await browser.newContext({ viewport: SIZE, recordVideo: { dir, size: SIZE } });
    const page = await context.newPage();
    process.stdout.write(`recording ${name.padEnd(8)} ... `);
    try {
      await run(page);
    } finally {
      await context.close();
    }
    const [raw] = await readdir(dir);
    const out = path.join(OUT_DIR, `${name}.webm`);
    execFileSync('ffmpeg', [
      '-v', 'error', '-y', '-ss', String(from), '-t', String(dur), '-i', path.join(dir, raw),
      '-an', '-vf', 'scale=960:-2', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '40', '-row-mt', '1', out,
    ]);
    await rm(dir, { recursive: true, force: true });
    console.log(`ok (${Math.round((await stat(out)).size / 1024)} KB)`);
  }
  await browser.close();
}

main();
