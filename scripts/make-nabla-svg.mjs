// Nabla for Safari -> public/fonts/nabla-svg{,-light}-400-latin.woff2
//
// The hero's claim is set in Nabla, a colour font. fetch-fonts.mjs asks Google
// as Chrome, so what is hosted is the COLRv1 cut, and Safari cannot draw COLRv1:
// it falls back to the cut's plain outlines, which in this font are solid
// boxes. On an iPhone the claim was a row of green bricks.
//
// Google serves Safari a different cut, with an OpenType-SVG table instead of
// COLR. Its colours are written as `var(--colorN, #default)`, but Safari reads
// only the defaults and font-palette does not reach SVG glyphs, so the
// --claim repaint in src/pages/home/cards.css would be lost and the claim would
// come out in the font's fairground yellows. This script downloads that cut and
// rewrites the defaults to the claim's greens, once per theme, since the light
// palette cannot be swapped in at runtime either. cards.css sends only browsers
// without COLRv1 to these files, so nobody else downloads them.
//
// Keep PALETTES in step with the two @font-palette-values rules in cards.css.
// Only latin is cut: the claim is plain English.
//
// Like make-buttons.mjs, deliberately not part of `npm run build`; the output is
// committed. Run it again if the claim's colours change:
//
//   node scripts/make-nabla-svg.mjs

import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { rewriteTables } from './woff2-drop-table.mjs';

const SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 ' +
  '(KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';

// Slot -> colour, as in cards.css (--claim and --claim-light).
const PALETTES = {
  'nabla-svg-400-latin.woff2': [
    '#3ee07f', '#0b5e30', '#1d9a52', '#178746', '#3ee07f',
    '#86f2b0', '#3ee07f', '#86f2b0', '#d6ffe6', '#ffffff',
  ],
  'nabla-svg-light-400-latin.woff2': [
    '#13914a', '#053d1d', '#0a6232', '#08532a', '#13914a',
    '#2fbf6c', '#13914a', '#2fbf6c', '#8fe6b4', '#e9fff1',
  ],
};

/** The SVG table with every palette default replaced; layout per OpenType's SVG spec. */
function recolour(table, colours) {
  const listAt = table.readUInt32BE(2);
  const count = table.readUInt16BE(listAt);
  const entries = [];
  const docs = new Map(); // old offset -> new text, since glyph ranges may share a document
  for (let i = 0; i < count; i += 1) {
    const e = listAt + 2 + i * 12;
    const entry = {
      start: table.readUInt16BE(e),
      end: table.readUInt16BE(e + 2),
      offset: table.readUInt32BE(e + 4),
      length: table.readUInt32BE(e + 8),
    };
    entries.push(entry);
    if (docs.has(entry.offset)) continue;
    let doc = table.subarray(listAt + entry.offset, listAt + entry.offset + entry.length);
    if (doc[0] === 0x1f && doc[1] === 0x8b) doc = gunzipSync(doc);
    let seen = 0;
    const text = doc.toString('utf8').replace(/var\(--color(\d+),\s*[^)]+\)/g, (_, n) => {
      seen += 1;
      const c = colours[Number(n)];
      if (!c) throw new Error(`palette slot ${n} has no colour`);
      return `var(--color${n}, ${c})`;
    });
    if (!seen) throw new Error('a document with no palette colours; the cut has changed');
    docs.set(entry.offset, Buffer.from(text, 'utf8'));
  }

  const head = 10;
  const dirLen = 2 + count * 12;
  const placed = new Map();
  let at = dirLen;
  for (const [old, doc] of docs) { placed.set(old, at); at += doc.length; }

  const out = Buffer.alloc(head + at);
  out.writeUInt16BE(0, 0);
  out.writeUInt32BE(head, 2);
  out.writeUInt16BE(count, head);
  entries.forEach((e, i) => {
    const p = head + 2 + i * 12;
    out.writeUInt16BE(e.start, p);
    out.writeUInt16BE(e.end, p + 2);
    out.writeUInt32BE(placed.get(e.offset), p + 4);
    out.writeUInt32BE(docs.get(e.offset).length, p + 8);
  });
  for (const [old, doc] of docs) doc.copy(out, head + placed.get(old));
  return out;
}

const css = await (await fetch('https://fonts.googleapis.com/css2?family=Nabla&display=swap', {
  headers: { 'User-Agent': SAFARI },
})).text();
const url = css.match(/\/\*\s*latin\s*\*\/\s*@font-face\s*\{[^}]*url\((https:[^)]+\.woff2)\)/)?.[1];
if (!url) throw new Error('no latin face in the Safari stylesheet');

const res = await fetch(url, { headers: { 'User-Agent': SAFARI } });
if (!res.ok) throw new Error(`download failed (${res.status})`);
const font = Buffer.from(await res.arrayBuffer());

for (const [name, colours] of Object.entries(PALETTES)) {
  let found = false;
  const out = rewriteTables(font, {
    edit: { 'SVG ': (t) => { found = true; return recolour(t, colours); } },
  });
  if (!found) throw new Error('the Safari cut has no SVG table; Google changed what it serves');
  await writeFile(path.resolve('public', 'fonts', name), out);
  console.log(`  ${name.padEnd(36)} ${(out.length / 1024).toFixed(1)} KB`);
}
