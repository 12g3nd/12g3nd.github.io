import { tier } from '../pages/projects/data';

/**
 * The faces each world draws its first screen in, so they can be fetched the
 * moment a link to it is pointed at (usePostPrefetch).
 *
 * Every @font-face in index.html is `font-display: swap` and is only requested
 * once something on screen uses it. The worlds each bring faces no other page
 * uses, so an in-app visit to one used to mount it in a fallback face and
 * swap a beat later: /projects showed its title in a plain grey sans over
 * empty tiles before Bagel Fat One arrived, which read as a "basic version"
 * of the page. The outgoing page takes 300ms to leave, which is usually long
 * enough for these to land if they are asked for at intent rather than mount.
 *
 * The same table puts a preload for each face in the world's own prerendered
 * HTML (scripts/prerenderPlugin.ts), which runs in Node, so this file holds
 * data only; the loader is src/utils/preloadRouteAssets.ts.
 *
 * Descriptors are what `document.fonts.load()` takes. A family that is not in
 * index.html resolves to nothing rather than failing, so a face dropped from
 * a page only wastes its line here; a face added to a page should be added.
 * Checked in Firefox against the faces each page had loaded once it settled:
 * a preloaded face the page never sets is a wasted request and a warning.
 */
export const FONTS: [prefix: string, faces: string[]][] = [
  ['/projects', ["400 1em 'Bagel Fat One'", "400 1em 'Schibsted Grotesk'", "800 1em 'Schibsted Grotesk'", "400 1em 'IBM Plex Mono'"]],
  ['/blog', ["400 1em 'Rubik Glitch'", "700 1em 'Silkscreen'", "400 1em 'Space Mono'", "400 1em 'Source Serif 4'"]],
  ['/media', ["600 1em 'EB Garamond'", "italic 400 1em 'IM Fell English'", "600 1em 'Libre Franklin'"]],
  ['/guestbook', ["400 1em 'Yesteryear'", "italic 600 1em 'Fraunces'", "400 1em 'Libre Franklin'"]],
  ['/poetry', ["italic 400 1em 'Bodoni Moda'", "400 1em 'Bodoni Moda'", "400 1em 'Courier Prime'"]],
  ['/business', ["800 1em 'Archivo'", "400 1em 'Archivo'", "italic 400 1em 'Source Serif 4'", "400 1em 'IBM Plex Mono'"]],
  ['/travel', ["400 1em 'Bodoni Moda'", "500 1em 'Cormorant SC'", "400 1em 'Cormorant Garamond'", "italic 400 1em 'Instrument Serif'"]],
];

/* The pictures on a world's first screen, for the same reason: /projects
 * opened on five empty tiles for a moment before its featured shots came in.
 * Only the stills; the two loops stay preload="none" and play on screen. */
export const PICTURES: Record<string, () => string[]> = {
  '/projects': () => tier('selected').flatMap((p) => (p.shot ? [p.shot] : [])),
};
