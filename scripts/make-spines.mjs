/* Spine colours, read once here rather than in every visitor's browser: the
 * average of each cover's left edge, the colour that wraps onto the spine.
 * Re-run when a cover changes: node scripts/make-spines.mjs */
import sharp from 'sharp';
import { readdirSync, writeFileSync } from 'node:fs';
const dir = 'public/Media/covers';
const out = {};
for (const f of readdirSync(dir).filter((f) => f.endsWith('.webp')).sort()) {
  const img = sharp(`${dir}/${f}`);
  const { width, height } = await img.metadata();
  const { channels } = await img.extract({ left: 0, top: 0, width: Math.max(1, Math.round(width * 0.12)), height }).stats();
  const [r, g, b] = channels.map((c) => Math.round(c.mean));
  out[f.replace('.webp', '')] = `rgb(${r} ${g} ${b})`;
}
writeFileSync('src/pages/media/spines.json', JSON.stringify(out, null, 2) + '\n');
console.log(Object.keys(out).length, 'spines');
