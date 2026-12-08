// Removes whole tables from a woff2, or rewrites one, without touching the
// rest of the font.
//
// Google's cut of Doto carries a STAT table that points at name ID 17, which
// its own subsetter removed from the name table. Firefox's sanitizer rejects
// that, logs two errors per file on every page that sets the face, and drops
// the table — so the font has always rendered without it. Dropping it here
// gives the browser the same font it was already using, minus the errors.
//
// Only untransformed tables can be removed this way; glyf, loca and hmtx are
// stored transformed and are refused. STAT is only ever stored as-is.
//
// make-nabla-svg.mjs uses the rewrite half to recolour Nabla's SVG table.
//
// Called by fetch-fonts.mjs after each download, and runnable on its own:
//
//   node scripts/woff2-drop-table.mjs STAT public/fonts/doto-*.woff2

import { readFile, writeFile } from 'node:fs/promises';
import { brotliCompressSync, brotliDecompressSync, constants } from 'node:zlib';
import { pathToFileURL } from 'node:url';

// WOFF2 §5.1: a table's tag is one of these by index, or spelled out (63).
const KNOWN = ('cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT ' +
  'EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR ' +
  'CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx ' +
  'opbd prop trak Zapf Silf Glat Gloc Feat Sill').match(/.{4}\s?/g).map((t) => t.slice(0, 4));

function readBase128(buf, at) {
  let v = 0;
  for (let i = 0; i < 5; i += 1) {
    const b = buf[at + i];
    v = v * 128 + (b & 0x7f);
    if (!(b & 0x80)) return [v, at + i + 1];
  }
  throw new Error('bad UIntBase128');
}

function writeBase128(v) {
  const out = [v & 0x7f];
  for (v = Math.floor(v / 128); v > 0; v = Math.floor(v / 128)) out.unshift((v & 0x7f) | 0x80);
  return Buffer.from(out);
}

const pad4 = (n) => (n + 3) & ~3;

/** Returns the woff2 without the named tables, or the same buffer if it had none of them. */
export function dropTables(buf, drop) {
  return rewriteTables(buf, { drop });
}

/**
 * Drops the tables in `drop` and replaces each table named in `edit` with what
 * its function returns for the old bytes. Returns the same buffer if nothing
 * changed. Like dropping, editing is for untransformed tables only.
 */
export function rewriteTables(buf, { drop = [], edit = {} }) {
  if (buf.toString('latin1', 0, 4) !== 'wOF2') throw new Error('not a woff2');
  if (buf.toString('latin1', 4, 8) === 'ttcf') throw new Error('collections are not handled');
  if (buf.readUInt32BE(28) || buf.readUInt32BE(40)) throw new Error('metadata or private data is not handled');

  const numTables = buf.readUInt16BE(12);
  let at = 48;
  const tables = [];
  for (let i = 0; i < numTables; i += 1) {
    const start = at;
    const flags = buf[at++];
    let tag = KNOWN[flags & 0x3f];
    if ((flags & 0x3f) === 63) { tag = buf.toString('latin1', at, at + 4); at += 4; }
    const named = buf.subarray(start, at);
    const version = flags >> 6;
    let orig, length;
    [orig, at] = readBase128(buf, at);
    const transformed = tag === 'glyf' || tag === 'loca' ? version !== 3 : version !== 0;
    length = orig;
    if (transformed) [length, at] = readBase128(buf, at);
    tables.push({ tag, orig, length, transformed, named, entry: buf.subarray(start, at) });
  }

  const compressedSize = buf.readUInt32BE(20);
  const data = brotliDecompressSync(buf.subarray(at, at + compressedSize));
  const total = tables.reduce((n, t) => n + t.length, 0);
  if (total !== data.length) throw new Error(`table lengths ${total} != stream ${data.length}`);

  let off = 0;
  for (const t of tables) { t.data = data.subarray(off, off + t.length); off += t.length; }

  const gone = tables.filter((t) => drop.includes(t.tag));
  const edited = tables.filter((t) => edit[t.tag] && !drop.includes(t.tag));
  if (!gone.length && !edited.length) return buf;
  for (const t of [...gone, ...edited]) {
    if (t.transformed) throw new Error(`${t.tag} is transformed and cannot be rewritten`);
  }

  // The decoded font's size moves by each table's padded length, and loses a
  // 16-byte directory entry for every table dropped.
  let sfnt = buf.readUInt32BE(16) - gone.reduce((n, t) => n + 16 + pad4(t.orig), 0);
  for (const t of edited) {
    const data = Buffer.from(edit[t.tag](Buffer.from(t.data)));
    sfnt += pad4(data.length) - pad4(t.orig);
    t.data = data;
    t.entry = Buffer.concat([t.named, writeBase128(data.length)]);
  }

  const kept = tables.filter((t) => !drop.includes(t.tag));
  const all = Buffer.concat(kept.map((t) => t.data));
  const stream = brotliCompressSync(all, {
    params: {
      [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_FONT,
      [constants.BROTLI_PARAM_QUALITY]: 11,
      [constants.BROTLI_PARAM_SIZE_HINT]: all.length,
    },
  });

  const dir = Buffer.concat(kept.map((t) => t.entry));
  const header = Buffer.from(buf.subarray(0, 48));
  const length = pad4(48 + dir.length + stream.length);
  header.writeUInt32BE(length, 8);
  header.writeUInt16BE(kept.length, 12);
  header.writeUInt32BE(sfnt, 16);
  header.writeUInt32BE(stream.length, 20);

  const out = Buffer.alloc(length);
  header.copy(out, 0);
  dir.copy(out, 48);
  stream.copy(out, 48 + dir.length);
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [tag, ...files] = process.argv.slice(2);
  if (!tag || !files.length) {
    console.error('usage: node scripts/woff2-drop-table.mjs TAG file.woff2 ...');
    process.exit(1);
  }
  for (const f of files) {
    const before = await readFile(f);
    const after = dropTables(before, [tag]);
    if (after === before) { console.log(`  ${f}: no ${tag}`); continue; }
    await writeFile(f, after);
    console.log(`  ${f}: dropped ${tag}, ${before.length} -> ${after.length} bytes`);
  }
}
