/**
 * Per-route title and description, in one place.
 *
 * Two consumers read this, and they must not drift:
 *   - the pages, through useDocumentMeta(), which updates the live document
 *   - scripts/prerenderPlugin.ts, which bakes the same values into a real HTML
 *     file per route at build time, so a social scraper that never runs JS sees
 *     the route's own card instead of the homepage's
 *
 * Blog posts and poems aren't listed here — their metadata comes from
 * src/data/posts.ts and src/data/poems.ts, which are already the one source
 * for the feed, the archive and the collection.
 */

/** Origin, no trailing slash. Every canonical/OG URL must be absolute. */
export const SITE = 'https://www.jarabana.com';

export type RouteMeta = {
  /** Path as routed, no trailing slash (except the root). */
  path: string;
  title: string;
  description: string;
  /**
   * Alt text for the route's own social card, public/og/pages/<path>.png,
   * made by scripts/capture-page-cards.mjs. Only the prerender reads it. A
   * route without one, or whose PNG is missing, gets the site-wide card.
   */
  cardAlt?: string;
};

export const routeMeta = {
  home: {
    path: '/',
    title: 'Srihith Jarabana',
    description:
      "Srihith Jarabana's personal corner of the internet — projects, writing, poetry, and the things that make up a worldview.",
  },
  projects: {
    path: '/projects',
    title: 'Projects ✦ Srihith Jarabana',
    description:
      'Things Srihith Jarabana has built — personal projects, the FI99 studio, and a viral Snapchat lens.',
  },
  business: {
    path: '/business',
    title: 'Business ✦ Srihith Jarabana',
    description:
      'The business and finance side of Srihith Jarabana (research experience, competition track record, and investment write-ups).',
    cardAlt: 'business.xlsx, a spreadsheet open on its Overview sheet: Srihith Jarabana, three write-ups, and a picture of the Deere Cyclebook.',
  },
  media: {
    path: '/media',
    title: 'Media ✦ Srihith Jarabana',
    description:
      'Books, poetry, albums, films, and games Srihith Jarabana enjoys — plus current playlists and Letterboxd ratings.',
  },
  travel: {
    path: '/travel',
    title: 'Travel ✦ Srihith Jarabana',
    description:
      'Everywhere Srihith Jarabana has been, in circles around Toronto, each at its own hour: the Transmundane Subway Journey, every home, every trip.',
  },
  travelTsj: {
    path: '/travel/tsj',
    title: 'Transmundane Subway Journey ✦ Srihith Jarabana',
    description:
      'One city, new country, one photograph. An imaginary line out of Toronto that ignores the laws of nature, including geography and time.',
  },
  travelLived: {
    path: '/travel/lived',
    title: 'Lived ✦ Srihith Jarabana',
    description: 'Every place Srihith Jarabana has lived, oldest first, as one overnight sleeper train.',
  },
  travelTrips: {
    path: '/travel/trips',
    title: 'Trips ✦ Srihith Jarabana',
    description: 'A roadside motel with one room for every trip Srihith Jarabana packed a bag for.',
  },
  travelRoots: {
    path: '/travel/roots',
    title: 'Roots ✦ Srihith Jarabana',
    description: 'The India summers, as an airmail aerogramme from Toronto to Guraja.',
  },
  travelOrbit: {
    path: '/travel/orbit',
    title: 'Orbit ✦ Srihith Jarabana',
    description: 'Places Srihith Jarabana can go back to without having to pack a bag, as a pixel overworld.',
  },
  poetry: {
    path: '/poetry',
    title: 'Poetry ✦ Srihith Jarabana',
    description: 'A selection of poems Srihith Jarabana has written, including award-winning work.',
  },
  // Obvious Culprits is not in the /poetry nav; it is reached from inside the
  // page. It is listed here anyway so the prerenderer writes it a real HTML
  // file, which is what lets a direct link to it, or to a poem in it, load.
  poetryProse: {
    path: '/poetry/prose',
    title: 'Prose ✦ Srihith Jarabana',
    description: 'Prose by Srihith Jarabana: a feature in The Varsity, humour in The Milking Cat, and flash fiction in Corvus Review.',
  },
  poetryInPrint: {
    path: '/poetry/in-print',
    title: 'In Print ✦ Srihith Jarabana',
    description: "Where Srihith Jarabana's poems and prose have been published, from The Varsity to the Scholastic Art & Writing Awards.",
  },
  poetryBook: {
    path: '/poetry/obvious-culprits',
    title: 'Obvious Culprits ✦ Srihith Jarabana',
    description: 'Obvious Culprits, the 54 poems Srihith Jarabana wrote between fifteen and eighteen, in full.',
  },
  blog: {
    path: '/blog',
    title: 'Transmissions ✦ Srihith Jarabana',
    description: 'Essays and logs by Srihith Jarabana on ambition, design, and whatever else.',
  },
  guestbook: {
    path: '/guestbook',
    title: 'Guestbook ✦ Srihith Jarabana',
    description:
      "Visitors who've signed Srihith Jarabana's guestbook (drawn signatures and three words each).",
  },
  sitemap: {
    path: '/sitemap',
    title: 'Index of / ✦ Srihith Jarabana',
    description:
      'Every page on this site, listed the way a web server would have told you about it.',
  },
} as const satisfies Record<string, RouteMeta>;

/** Every static route, for the prerenderer to walk. */
export const staticRoutes: readonly RouteMeta[] = Object.values(routeMeta);
