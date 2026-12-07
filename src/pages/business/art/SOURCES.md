# Where the pictures on /business come from

Nothing here is drawn. Nothing in this folder but the images is imported, so
this note never ships.

## Screens

Captured on 2026-12-06 in headless Chromium at 1440x900 with reduced motion,
then resized to 840px wide webp. Both sites are the author's own.

| file | page |
|---|---|
| `deere-pulse.webp` | https://johndeere.jarabana.com, scrolled to the Pulse card |
| `genius-game.webp` | https://manufacturinggenius.jarabana.com, first screen |

## Logos

Each was downloaded on 2026-12-06 from the organisation's own site. They are
shown as they are, at their own proportions, never redrawn or cropped. The two
SVGs that run past 100 KB, and the BBBS PNG at 2700px wide, were rasterised to
72px tall for a mark that is drawn about 23px tall. All marks are the
trademarks of their owners.

| file | source | found on |
|---|---|---|
| `logos/sartorial.png` | https://sartorialwealth.com/wp-content/uploads/2026/03/SW-Logos-27.png | sartorialwealth.com, header. Cream, for dark grounds |
| `logos/fi99-mark.svg` | the inline `<svg aria-label="99">` in the header of https://fi99.ca/ | fi99.ca, copied verbatim, `xmlns` added |
| `logos/rotman.png` | https://pxl-rotmanutorontoca.terminalfour.net/prod01/prod01/media/rotman/t4-testing/images/footer-logo.svg | rotman.utoronto.ca, footer |
| `logos/uoft.png` | https://pxl-rotmanutorontoca.terminalfour.net/prod01/prod01/media/rotman/t4-testing/images/header-logo-black.svg | rotman.utoronto.ca, header (the U of T signature) |
| `logos/bbbs.png` | https://haltonhamilton.bigbrothersbigsisters.ca/wp-content/uploads/sites/256/2023/08/BBBS-horizontal_On-Black.png | the Halton and Hamilton agency's site, header. White text, for dark grounds |

Not shown, because no authentic mark was found: the Toronto Student
Investment Counsel (no site of its own) and the BMO Finance Research and
Trading Lab (its page carries only Rotman's signature; the bank's logo is not
the lab's).

## The model sheets

Not art, but the same kind of record. Both are the author's own published work,
frozen as published.

| sheet | from | at |
|---|---|---|
| Deere model | `data/*.csv` and the DAX measures in github.com/12g3nd/deere-cyclebook; shown at Base, 0%, 0 bps, 28x; the arithmetic was checked against the report's own export in `web/data/` (Base, and Bull +5% −100 bps at 32x) | c81675b, 2026-09-14 |
| Genius study | `data/generated/study.json` in github.com/12g3nd/manufacturing-genius, cut to `models/genius-study.json`; shown at δ 0.75, a 1.5, ρ 0; the duel is `docs/STUDY.md`'s exact solution | 69420c4, design fixed 2026-10-25 |
