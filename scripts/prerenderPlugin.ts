// Real HTML entry files per route, written at build time.
//
// The problem this solves: this site is a client-rendered SPA, so every URL
// used to serve the same index.html — one title, one description, and a
// canonical tag that said `https://www.jarabana.com` no matter how deep the
// page. useDocumentMeta() fixes the document *after* React runs, which is fine
// for browsers and JS-executing crawlers and useless for the social scrapers
// that fetch a URL, read the head, and never run a line of script. Sharing
// /blog/whats-a-god-to-a-non-believer produced the generic homepage card, and
// every page in the archive claimed the homepage as its canonical URL.
//
// The fix doesn't need SSR or a framework change: after Vite writes dist/, this
// copies index.html once per route and rewrites the head — title, description,
// canonical, OG, Twitter, and a BlogPosting JSON-LD block for transmissions.
// The same SPA boots underneath, so behaviour is unchanged; the difference is
// only in what a scraper sees before any JS runs.
//
// GitHub Pages serves dist/blog/<slug>/index.html for /blog/<slug>, so these
// files are hit directly and public/404.html's SPA redirect stops being
// involved for any route prerendered here.
//
// Poems get the same treatment as transmissions. Until they had their own
// routes the whole collection was a single URL, so the one piece here that has
// actually won something could not be linked, shared or scraped on its own.

import type { Plugin, Rollup } from 'vite';
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { SITE, staticRoutes } from '../src/data/routeMeta';
import { posts, transmissionOf } from '../src/data/posts';
import { pageOf, poems } from '../src/data/poems';
import { FONTS, PICTURES } from '../src/data/routeAssets';

type Route = {
  /** Route path, no trailing slash except the root. */
  path: string;
  title: string;
  description: string;
  /** Absolute URL of this route's social card. */
  image: string;
  imageAlt: string;
  /** `article` for transmissions, `website` for everything else. */
  ogType: 'website' | 'article';
  /** Emitted as a <script type="application/ld+json"> block when present. */
  jsonLd?: Record<string, unknown>;
  /** Built JS files this route needs beyond the app entry, as `/assets/...` URLs. */
  preload?: string[];
  /** Its own first screen: webfonts and pictures, as site-relative URLs. */
  assets?: { fonts: string[]; images: string[] };
};

/**
 * The latin woff2 behind each of a world's faces (src/data/routeAssets.ts),
 * read from the @font-face rules fetch-fonts.mjs wrote into the shell.
 *
 * In-app, usePostPrefetch asks for these when a link is pointed at. A direct
 * visit has no link: the faces were requested only once the app had run and
 * something on screen used them, so the page drew its first frames in a
 * fallback. A preload in the HTML starts them with the app instead. Only on
 * the world's own page, not under it: the pages below /travel or /blog set
 * their own faces, and a preloaded font nobody uses is a wasted request and a
 * console warning. Loud when a face matches no rule, since that means
 * routeAssets.ts and index.html have drifted.
 */
function assetsFor(shell: string, routePath: string): Route['assets'] {
  const hit = FONTS.find(([prefix]) => prefix === routePath);
  if (!hit) return undefined;

  const rules = [...shell.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => {
    const get = (prop: string) => body.match(new RegExp(`${prop}:\\s*([^;]+);`))?.[1].trim() ?? '';
    const [lo, hi = lo] = get('font-weight').split(/\s+/).map(Number);
    return {
      family: get('font-family').replace(/['"]/g, ''),
      style: get('font-style') || 'normal',
      lo,
      hi,
      src: get('src').match(/url\('([^']+)'\)/)?.[1] ?? '',
    };
  });

  const fonts = hit[1].map((face) => {
    const m = face.match(/^(?:(italic)\s+)?(\d+)\s+\S+\s+'([^']+)'$/);
    if (!m) throw new Error(`[prerender] cannot read the face "${face}" in routeAssets.ts`);
    const [, italic, weight, family] = m;
    const rule = rules.find((r) => r.family === family && r.style === (italic ? 'italic' : 'normal') &&
      r.lo <= +weight && +weight <= r.hi && r.src.endsWith('-latin.woff2'));
    if (!rule) throw new Error(`[prerender] no latin @font-face in index.html for "${face}" (${routePath})`);
    return rule.src;
  });

  return {
    // The shell already preloads its own two faces; a second link would only
    // repeat them.
    fonts: [...new Set(fonts)].filter((src) => !shell.includes(`rel="preload" href="${src}"`)),
    images: PICTURES[routePath]?.() ?? [],
  };
}

const DEFAULT_CARD = '/og-card.png';
const DEFAULT_CARD_ALT =
  "SJ'S WORLD — Srihith Jarabana. Businessman by craft. Builds things he probably shouldn't be able to.";

/** Escape for an HTML attribute value. */
function attr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Escape for an HTML text node (the <title>). */
function text(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Replace one tag's content, loudly.
 *
 * A silent miss here would ship a page whose canonical URL still points at the
 * homepage — exactly the bug this plugin exists to fix — so a pattern that
 * stops matching (because index.html was edited) fails the build instead.
 */
function sub(html: string, pattern: RegExp, replacement: string, label: string): string {
  if (!pattern.test(html)) {
    throw new Error(
      `[prerender] no <${label}> tag matched in index.html — the head changed shape, ` +
        `so prerendered metadata would be silently wrong. Update scripts/prerenderPlugin.ts.`
    );
  }
  return html.replace(pattern, replacement);
}

function renderHead(html: string, route: Route): string {
  // Every prerendered route is served as <path>/index.html, and the host 301s
  // the slashless form to the trailing slash. A canonical that names the
  // redirecting URL points search engines at a hop rather than at the page, so
  // the trailing slash is part of the canonical URL for everything but root.
  const url = route.path === '/' ? SITE : `${SITE}${route.path}/`;

  let out = html;
  out = sub(out, /<title>[\s\S]*?<\/title>/, `<title>${text(route.title)}</title>`, 'title');
  out = sub(
    out,
    /<meta name="description" content="[^"]*"\s*\/>/,
    `<meta name="description" content="${attr(route.description)}" />`,
    'meta name=description'
  );
  out = sub(
    out,
    /<meta property="og:title" content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${attr(route.title)}" />`,
    'meta og:title'
  );
  out = sub(
    out,
    /<meta property="og:description" content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${attr(route.description)}" />`,
    'meta og:description'
  );
  out = sub(
    out,
    /<meta property="og:type" content="[^"]*"\s*\/>/,
    `<meta property="og:type" content="${route.ogType}" />`,
    'meta og:type'
  );
  out = sub(
    out,
    /<meta property="og:url" content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${attr(url)}" />`,
    'meta og:url'
  );
  out = sub(
    out,
    /<meta property="og:image" content="[^"]*"\s*\/>/,
    `<meta property="og:image" content="${attr(SITE + route.image)}" />`,
    'meta og:image'
  );
  out = sub(
    out,
    /<meta property="og:image:alt" content="[^"]*"\s*\/>/,
    `<meta property="og:image:alt" content="${attr(route.imageAlt)}" />`,
    'meta og:image:alt'
  );
  out = sub(
    out,
    /<meta name="twitter:title" content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${attr(route.title)}" />`,
    'meta twitter:title'
  );
  out = sub(
    out,
    /<meta name="twitter:description" content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${attr(route.description)}" />`,
    'meta twitter:description'
  );
  out = sub(
    out,
    /<meta name="twitter:image" content="[^"]*"\s*\/>/,
    `<meta name="twitter:image" content="${attr(SITE + route.image)}" />`,
    'meta twitter:image'
  );
  out = sub(
    out,
    /<meta name="twitter:image:alt" content="[^"]*"\s*\/>/,
    `<meta name="twitter:image:alt" content="${attr(route.imageAlt)}" />`,
    'meta twitter:image:alt'
  );
  out = sub(
    out,
    /<link rel="canonical" href="[^"]*"\s*\/>/,
    `<link rel="canonical" href="${attr(url)}" />`,
    'link rel=canonical'
  );

  if (route.preload?.length) {
    // Next to the entry script, so the browser requests the post body (or, on
    // /poetry, the book) alongside the app instead of after the app has run
    // and asked for it.
    const links = route.preload
      .map((href) => `<link rel="modulepreload" crossorigin href="${attr(href)}">`)
      .join('\n    ');
    out = sub(
      out,
      /(<script type="module"[^>]*><\/script>)/,
      `$1\n    ${links}`,
      'script type=module'
    );
  }

  if (route.assets && (route.assets.fonts.length || route.assets.images.length)) {
    // Beside the shell's own font preloads, so all of a page's faces are
    // asked for before the parser leaves the head.
    const links = [
      ...route.assets.fonts.map(
        (href) => `<link rel="preload" href="${attr(href)}" as="font" type="font/woff2" crossorigin />`
      ),
      ...route.assets.images.map((href) => `<link rel="preload" href="${attr(href)}" as="image" />`),
    ].join('\n    ');
    out = sub(
      out,
      /(<!-- BEGIN generated fonts[^>]*-->)/,
      `$1\n    ${links}`,
      'generated fonts marker'
    );
  }

  if (route.jsonLd) {
    // `</script>` inside JSON would close this block early; nothing in a post
    // abstract should contain it, but escaping costs one replace.
    const json = JSON.stringify(route.jsonLd, null, 2).replace(/</g, '\\u003c');
    out = out.replace(
      '</head>',
      `  <script type="application/ld+json">\n${json}\n    </script>\n  </head>`
    );
  }

  return out;
}

export default function prerenderPlugin(): Plugin {
  let outDir = 'dist';

  return {
    name: 'sjsys-prerender',
    apply: 'build',

    configResolved(config) {
      outDir = config.build.outDir;
    },

    async writeBundle(_options, bundle) {
      const root = path.resolve(outDir);

      // Post bodies are split out of the main bundle (src/data/postBodies.ts),
      // so a transmission's HTML names its own chunk up front. Without this a
      // direct visit fetches the app, runs it, and only then asks for the text
      // the visitor came for. Loud when a post has no chunk: that means the
      // glob stopped matching, and every post would quietly go back to waiting.
      const chunks = Object.values(bundle).filter(
        (file): file is Rollup.OutputChunk => file.type === 'chunk'
      );
      const chunkFor = (source: string, what: string): string[] => {
        const chunk = chunks.find((c) => c.facadeModuleId?.endsWith(source));
        if (!chunk) {
          throw new Error(
            `[prerender] no chunk for ${source.slice(1)} — ${what} no ` +
              `longer split the way scripts/prerenderPlugin.ts expects.`
          );
        }
        // Its own imports too, minus anything the entry already loads.
        const entry = chunks.find((c) => c.isEntry);
        const loaded = new Set([entry?.fileName, ...(entry?.imports ?? [])]);
        return [chunk.fileName, ...chunk.imports]
          .filter((file) => !loaded.has(file))
          .map((file) => `/${file}`);
      };
      const bodyChunkFor = (slug: string) => chunkFor(`/src/content/${slug}.mdx`, 'post bodies are');
      // Every /poetry page is drawn over the book, which is split out the same
      // way (src/pages/poetry/book.ts) and waited for the same way.
      const bookChunk = chunkFor('/src/pages/poetry/obvious-culprits.json', 'the book is');
      const isPoetry = (p: string) => /^\/poetry(\/|$)/.test(p);
      const shell = await readFile(path.join(root, 'index.html'), 'utf8');

      // Per-post cards are generated separately (scripts/capture-og-cards.mjs)
      // and committed, so a post without one falls back to the site card rather
      // than pointing at a 404.
      const cardFor = async (slug: string) => {
        const rel = `/og/${slug}.png`;
        try {
          await access(path.join(root, 'og', `${slug}.png`));
          return rel;
        } catch {
          return DEFAULT_CARD;
        }
      };

      // A page's own card is a photograph of the page (capture-page-cards.mjs),
      // kept apart in og/pages/ so a page can never share a name with a post.
      const routes: Route[] = await Promise.all(staticRoutes.map(async (r) => {
        const own = r.cardAlt ? await cardFor(`pages/${r.path.slice(1)}`) : DEFAULT_CARD;
        return {
          path: r.path,
          title: r.title,
          description: r.description,
          image: own,
          imageAlt: own === DEFAULT_CARD ? DEFAULT_CARD_ALT : r.cardAlt!,
          ogType: 'website' as const,
          preload: isPoetry(r.path) ? bookChunk : undefined,
          assets: assetsFor(shell, r.path),
        };
      }));

      // Poems. `CreativeWork` rather than `BlogPosting`: this is a poem in a
      // collection, and `isPartOf` is what says which collection.
      for (const poem of poems) {
        const url = `${SITE}/poetry/${poem.slug}/`;
        const image = await cardFor(poem.slug);
        routes.push({
          path: `/poetry/${poem.slug}`,
          preload: bookChunk,
          title: `${poem.title} ✦ Srihith Jarabana`,
          description: poem.blurb,
          image,
          imageAlt: `${poem.title} — a poem by Srihith Jarabana`,
          ogType: 'article',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'CreativeWork',
            '@id': url,
            name: poem.title,
            headline: poem.title,
            description: poem.blurb,
            genre: 'Poetry',
            datePublished: poem.date,
            url,
            mainEntityOfPage: { '@type': 'WebPage', '@id': url },
            image: SITE + image,
            author: { '@type': 'Person', name: 'Srihith Jarabana', url: SITE },
            position: pageOf(poem.slug),
            isPartOf: {
              '@type': 'Collection',
              name: 'Selected Poems',
              url: `${SITE}/poetry`,
            },
            // Only present where there is one — an empty award key would claim
            // a distinction the poem does not hold.
            ...(poem.award ? { award: poem.award } : {}),
          },
        });
      }

      for (const post of posts) {
        const url = `${SITE}/blog/${post.slug}/`;
        const image = await cardFor(post.slug);
        routes.push({
          path: `/blog/${post.slug}`,
          title: `${post.title} ✦ Srihith Jarabana`,
          description: post.abstract,
          image,
          imageAlt: `${transmissionOf(post.slug)} — ${post.title}`,
          ogType: 'article',
          preload: bodyChunkFor(post.slug),
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.title,
            description: post.abstract,
            // Posts carry a date but no time; the archive is append-only, so
            // published and modified are the same instant by design.
            datePublished: post.date,
            dateModified: post.date,
            url,
            mainEntityOfPage: { '@type': 'WebPage', '@id': url },
            image: SITE + image,
            author: { '@type': 'Person', name: 'Srihith Jarabana', url: SITE },
            publisher: { '@type': 'Person', name: 'Srihith Jarabana', url: SITE },
            isPartOf: {
              '@type': 'Blog',
              name: 'Transmissions',
              url: `${SITE}/blog`,
            },
          },
        });
      }

      for (const route of routes) {
        const html = renderHead(shell, route);
        // '/' overwrites dist/index.html itself, which is the point: the
        // homepage's metadata then comes from routeMeta like everything else.
        const dir = route.path === '/' ? root : path.join(root, route.path);
        await mkdir(dir, { recursive: true });
        await writeFile(path.join(dir, 'index.html'), html, 'utf8');
      }

      console.log(
        `[prerender] ${routes.length} routes ` +
          `(${posts.length} transmissions, ${poems.length} poems)`
      );
    },
  };
}
