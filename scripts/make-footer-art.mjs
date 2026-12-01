// Turns two public-domain prints into the faint pair in the footer: Phaeton
// falling (Goltzius, The Four Disgracers, 1588) over the visit count, and a
// phoenix rising from its nest of flames over the motto, which says to rise
// again.
//
// The sources are open-access scans, CC0, via Wikimedia Commons:
//   https://commons.wikimedia.org/wiki/File:Phaeton,_from_The_Four_Disgracers_MET_DP108230.jpg
//   https://commons.wikimedia.org/wiki/File:Fabel_van_de_feniks,_RP-P-OB-5266.jpg (Rijksmuseum)
// They are not in the repo (scripts/fixtures/ is gitignored); download them
// there under the names below to regenerate. The Phaeton is already a
// roundel; the phoenix is a rectangular plate, cut to a circle around the
// bird so the two match.
//
// The output is ink only: black, with the print's darkness as alpha and the
// paper gone. Footer.css uses each as a mask, so the site decides the colour
// and it follows the theme.
//   node scripts/make-footer-art.mjs

import sharp from 'sharp';

const JOBS = [
  // source, output, the square around the roundel's circle in the scan
  { src: 'scripts/fixtures/phaeton-goltzius-met.jpg', out: 'public/footer-phaeton.webp', crop: { left: 40, top: 42, width: 1830, height: 1830 } },
  { src: 'scripts/fixtures/phoenix-rijksmuseum.jpg', out: 'public/footer-phoenix.webp', crop: { left: 560, top: 230, width: 3300, height: 3300 } },
];
const SIZE = 400;
// Paper sits around 220 and the heaviest hatching near 30. Everything at or
// above PAPER becomes transparent; the ramp to INK keeps the engraving's tone.
const PAPER = 205;
const INK = 45;

for (const { src, out, crop } of JOBS) {
  const { data, info } = await sharp(src)
    .extract(crop)
    .resize(SIZE, SIZE, { kernel: 'lanczos3' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const r = SIZE / 2;
  const px = Buffer.alloc(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x;
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r);
      // Soft edge just inside the outer rule, so nothing of the sheet survives.
      const edge = Math.min(1, Math.max(0, r - 2 - d));
      const ink = Math.min(1, Math.max(0, (PAPER - data[i]) / (PAPER - INK)));
      px[i * 4 + 3] = Math.round(255 * ink * edge);
    }
  }

  await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } })
    // WebP keeps the alpha at a fraction of a PNG's weight; the footer is on
    // every page, so it is worth it.
    .webp({ quality: 78, alphaQuality: 55 })
    .toFile(out);
  console.log(out);
}
