# AGENTS.md

Working notes for agents editing this repo. `CLAUDE.md` points here; this file
is the source of truth, so add things here rather than there.

This is a personal site — one author, deployed straight from `main`. There is no
review step to catch a mistake before it is live, which is what most of the
rules below are about.

## Commands

```bash
npm run dev             # Vite dev server
npm run build           # tsc -b && vite build  (typecheck is part of the build)
npm run lint            # eslint; CI runs this before building
npm run preview         # serve the built site from dist/
```

CI runs `npm ci`, `npm run lint`, `npm run build`, and publishes `dist/` to
GitHub Pages. A push to `main` deploys. There is no staging.

## The map

```text
src/
  main.tsx            entry; applies the stored theme before first paint
  App.tsx             routes
  index.css           the design tokens — :root palette, fonts, borders
  styles/             CSS shared across pages, imported from main.tsx
  components/         shared UI; a component's CSS sits beside it
    terminal/         the nav bar's command line: data, hook, markup
  pages/              one component per route; its CSS beside it, or in a
                      same-named folder when one file got too big to search
    home/ projects/ guestbook/ blog/ media/    one file per part of the page
    business/         the workbook: its facts, its sheets as data, the page
    poetry/           the collection's world, its words and facts, the book,
                      and the pages under /poetry (prose, in-print, the book)
    travel/           the hub's parts, and one page per section (/travel/tsj …)
    transmission/     a post page: the shared frame, and each post's own stage
  content/            transmissions, as .mdx — prose only, no frontmatter
  data/               posts.ts, postBodies.ts, poems.ts + poemContent.tsx,
                      routeMeta.ts, buttons.ts; each has more than one consumer
  hooks/ utils/ types/
scripts/              vite plugins (feed, letterboxd, github, prerender,
                      build-info, wordcounts) and local tooling (capture-*,
                      make-buttons.mjs, make-posters.mjs, make-spines.mjs,
                      make-traces.mjs, make-nabla-svg.mjs, woff2-drop-table.mjs,
                      visual.mjs, fetch-fonts.mjs, optimize-images.mjs) — see
                      the header of each
worker/               Cloudflare Worker: guestbook entries and the visit count
nowplaying/           Cloudflare Worker: what Spotify is playing, for /media's
                      cassette; owns no data, deployed by hand (DEPLOY.md)
public/               static assets; og/ cards are generated and committed
                      (og/pages/ holds a page's own card, a photograph of it)
```

Nine pages keep their CSS in a folder rather than one file. Some of them for the
same reason: the single file had grown past the point where you could search
it. `blog/`, `media/`, `travel/` and `poetry/` started that way, because each page is a world of its
own, with its own components, art and tokens. `transmission/` holds the post page, which is
one shared frame and a stage per post, so it is split by post. Every one has an `index.css` whose `@import` order *is* the cascade — read
the comment at the top before reordering. `components/terminal/` is split by kind instead: tables,
state, markup.

## Invariants

These are the things that are load-bearing and not obvious from the file you
happen to be editing. Breaking one usually fails silently.

**`src/data/routeMeta.ts` has two consumers and they must not drift.** The
pages read it through `useDocumentMeta()` at runtime; `scripts/prerenderPlugin.ts`
bakes the same values into a real HTML file per route at build time. The second
one exists so a social scraper that never runs JS sees the route's own card
instead of the homepage's. Change the shape of one and the other must follow.

**`src/data/posts.ts` is the single source for every transmission.** The feed
(`scripts/feedPlugin.ts`), the archive page, the prerendered per-post HTML, and
the OG cards all read from it. A post that exists as an `.mdx` file but not here
is invisible to all four.

**Post bodies are split out of the bundle; pages are deliberately not.** Each
`.mdx` body is its own chunk (`src/data/postBodies.ts`), fetched when its post
opens, when a link to it is hovered or focused (`usePostPrefetch`), or — on a
direct visit — up front, because `prerenderPlugin` writes a `modulepreload` for
that post's chunk into its HTML and `main.tsx` waits for it before the first
render. The pages themselves stay eagerly imported in `App.tsx`, in their
existing order, because the stylesheet is one file assembled in module-graph
order: lazy-loading a page moves its CSS behind `print.css` (see below) and
reorders the cascade. That was measured at about 15 kB gzipped over the current
split, which is not worth a cascade that changes silently. If you split pages
anyway, diff the built CSS against the previous build byte for byte.

The text of Obvious Culprits is split the same way and for the same reason:
`src/pages/poetry/book.ts` loads the book's JSON as its own chunk, every
/poetry page's HTML preloads it, `main.tsx` waits for it on a direct visit,
`usePostPrefetch` fetches it when a link to /poetry is pointed at, and the
pages suspend on `useBook()` until it is in, so one never draws without its
ground. Nothing outside /poetry may import the JSON or `book.ts`'s result
statically, or the 23 kB comes back into every page.

**`src/data/poems.ts` holds the records; `poemContent.tsx` holds the verse.**
Same split as `posts.ts` + `content/*.mdx`, and it is not stylistic. `poems.ts`
is imported directly by `scripts/prerenderPlugin.ts` — which runs inside
`vite.config`'s module graph — and read as *text* by
`scripts/capture-og-cards.mjs`. Neither survives a file that pulls in React, so
the JSX has to live in the other file. Keep every metadata field a plain string
literal, or the card generator stops seeing it. A poem with a record but no
verse renders as a blank sheet, which looks deliberate; `missingContent()` in
`poemContent.tsx` is what catches that.

**Plugin order in `vite.config.ts` is not arbitrary.** MDX must run with
`enforce: 'pre'` so the JSX it emits reaches `@vitejs/plugin-react`, and
`prerenderPlugin()` must come last because it rewrites the HTML Vite has already
emitted.

**`src/utils/theme.ts` duplicates literals in `src/main.tsx` on purpose.** The
theme class is applied before first paint to avoid a flash, which means
`main.tsx` cannot import the helper it would otherwise use. If you change the
storage key or the class name, change both.

**`public/fonts/` is committed, and the `@font-face` block in `index.html` is
generated.** The webfonts are self-hosted rather than loaded from Google, which
is what lets the rules be inlined in the `<head>` — the browser knows every font
URL before it leaves the head instead of waiting on a third-party stylesheet
first. Everything between the two `generated fonts` markers is rewritten
wholesale by `scripts/fetch-fonts.mjs`, so hand-edits there are lost; change the
script and re-run it. It is deliberately not part of `npm run build`, so neither
a build nor CI depends on Google being reachable. If you change which families
or weights the design uses, update the `FACES` list in `scripts/visual.mjs` too
— that is what the screenshot harness blocks on, and a face missing there is a
silent race rather than an error.

The faces each world's first screen is set in are listed once, in
`src/data/routeAssets.ts`, and read twice: `usePostPrefetch` loads them when a
link to the world is pointed at, and `prerenderPlugin` writes a font preload
for each into that world's own HTML. A face a page never sets is a wasted
request, so check a change against the faces the page has actually loaded.
Doto arrives from Google with a STAT table Firefox rejects; `fetch-fonts.mjs`
drops it after download (`woff2-drop-table.mjs`).

Nabla, the hero's colour face, is hosted as Google's COLRv1 cut, which Safari
cannot draw: its fallback outlines are solid boxes. Browsers without COLRv1 get
`nabla-svg{,-light}-400-latin.woff2` instead (the `@supports` rule in
`src/pages/home/cards.css`), Google's OpenType-SVG cut with the claim's two
palettes baked in by `scripts/make-nabla-svg.mjs`, because font-palette does not
reach SVG glyphs. Change the `--claim` palettes and re-run it. Playwright's
WebKit on Windows draws COLRv1 and never takes this path; only an Apple device
shows it.

Plain http is moved to https by the first script in `index.html`, for the live
hosts only. The site sits behind Cloudflare, which serves http unless "Always
Use HTTPS" is on, and the guestbook Worker allow-lists https origins only, so a
page left on http shows the log offline and the counter as dashes.

**The 88x31 buttons in `public/buttons/` are generated and committed.**
`scripts/make-buttons.mjs` draws them: the badge strip is rendered in headless
Chromium because 7px type needs a real text renderer, and the site's own button
is resampled to 1x (what other people hotlink) and 2x. Deliberately not part of
`npm run build`, like `fetch-fonts.mjs`.

Adding or removing a badge means editing `BADGES` in the script *and*
`src/data/buttons.ts` — the script draws it, the data file decides whether it
is shown and where it points. Keep the badge count **even**: the footer renders
one row with the site's own button spliced into the midpoint, so an odd total
puts it half a button off centre. Every badge must be true of this site or
plainly a joke; what must never go in is a counterfeit of somebody else's mark,
which is a lie about them rather than a joke about yourself.

The button artwork itself is not in the repo — `scripts/fixtures/` is
gitignored — so `make-buttons.mjs` falls back to the committed
`srihith@2x.png`, which is a lossless copy of it at the same size. That keeps
`public/buttons/` reproducible from a clean checkout; the fixture is only
needed the day the button is redrawn.

**The /blog posters are generated from committed masters.** Each is built in
Affinity from public-domain and CC0 archive images; the `.af` files live in
`scripts/fixtures/transmissions/` (gitignored) with `sources.jsonl`, which
records every source and its licence. What is committed is the lossless
1600x2400 export of each, in `src/pages/blog/art/masters/`, and the two webps
`scripts/make-posters.mjs` draws from it: the poster, and the same torn by a
band of colour signal, which is what the tape shows. Deliberately not part of
`npm run build`, like `make-buttons.mjs`. A transmission with no poster is not
an error: its place on the tape runs static, which is why the new-transmission
skill has a step for it. Nothing imports the masters, so they never ship.

**Word counts come from `virtual:wordcounts`, for /blog and the post rail
alike.** `scripts/wordcountPlugin.ts` counts each `.mdx` body at build from
its syntax tree. The post rail used to count the rendered column,
which included the title and subtitle and ran words together wherever two
elements touched; the two pages then disagreed about one fact. Do not measure
off the page again.

**Each transmission is staged by its own text.** `src/pages/transmission/`
gives every post page a shared frame (the poster arriving, a receiver rail, an
end with credits and neighbours), and a post listed in `stages.ts` its own
stage: palette, type and scenes. A scene finds its passage by matching the
post's exact words, a heading or a sentence, never by position, and changes how
it is set, never what it says. The catch: edit a sentence a scene is keyed to
and that scene quietly switches off, with no error. Transmissions are
append-only, so this should not come up; if a correction is ever made, search
the stage for the old wording first. A post with no stage gets the frame
alone, which is the right state for a new one until it is staged.

Raw JSX in a post (`<p className="lede">`, `<figure>`, the `post-break` divs)
does not pass through MDX's components, so a stage cannot wrap it; stages that
need those reach them in the DOM after render (05's breaks) or place their scene
next to them (02's countdown). The stages' scroll scenes all fall back to their
finished state under reduced motion, which is also what the screenshot harness
photographs.

**The /blog world ignores the theme on purpose.** `src/pages/blog/world.css`
defines its own `--tx-*` tokens and reads none of the site's, so the theme
toggle does not reach inside it. The canvases draw with the same three inks,
duplicated in `src/pages/blog/data.ts`; change one and change the other.

**/guestbook is a yearbook, and ignores the theme too.** `src/pages/guestbook/`
draws the entries as the back pages of a yearbook and, like /blog, reads none
of the site's tokens. Everything about how an entry looks (its pen, angle and
place in its cell) is seeded from its id in `yearbook.ts`, never
`Math.random`, so a signature sits the same way on every visit and the
screenshot harness sees the same page. The stored strokes are only re-inked,
never changed. The Home preview is `HomeStrip` from the same folder, styled by
the same `yearbook.css`. The removal slip posts to the Worker's `/removal`,
which records a request and deletes nothing; see `worker/DEPLOY.md`.

**/media is one bookcase in CSS 3D, and ignores the theme too.**
`src/pages/media/` builds the case from real planes (a back, two sides,
boards, and a box per pick with a spine and a cover) and reads none of the
site's tokens. Firefox is the browser that punishes it, and the rules it
taught are easy to undo by tidying. A plane that passes through another sends
Firefox's depth sort wrong, so the shelf floor stops inside the side panels
rather than running to the case's outer edge; a flat horizontal plane is drawn
over whatever stands on it, which is why each board's top is painted on the
back as `.s3-floor` instead of built. Changing `z-index` inside the case, an
SVG filter anywhere in it (the wall's worn paint is `wall-noise.png` for that
reason), and every extra face all cost a redraw of the whole case on each frame
something moves, so the boxes have no top or back. The zoom glides with a CSS
transition, not a view transition: capturing the case stalled up to 200ms. It
is off for touch and for reduced motion, which is what the screenshot harness
photographs. Spine colours come from `scripts/make-spines.mjs` into
`spines.json`; `playlists.json` is a snapshot of both playlists read once from
Spotify's public embed, not a feed. The page is measured in a browser nobody
else is driving: a backgrounded tab pauses its animation frames and reads as
lag that is not there.

**/travel is a hub and five worlds, and none of them reads the theme.**
`src/pages/Travel.tsx` is the hub, an orrery of everywhere around Toronto;
each section is its own route and its own world in `src/pages/travel/` (TSJ as
a night line, Lived as a sleeper train, Trips as a motel, Roots as an
aerogramme, Orbit as a pixel overworld). The places are `src/data/travel.ts`;
which section a place belongs to is decided in `src/pages/travel/data.ts`.
Every clock and every day or night shown is real, from the place's zone and
the sun's height there now, so the harness's pinned clock is what holds them
still. The coastline is ~110 KB and the pages are eagerly imported, so
`world.ts` fetches it when a map mounts rather than letting a static import put
it in the main bundle; a map carries `data-pending` until it has arrived, and
so does each tiled station name until its face has loaded. All the stylesheets
are imported once, from the hub, through `travel/index.css`. The clips and the
photographs are the author's own, with their metadata stripped; nothing there
is generated, and nothing should be.

**/poetry is one cream page over a faint book, and ignores the theme too.**
`src/pages/Poetry.tsx` is the collection, `PoemPage.tsx` a poem, and
`src/pages/poetry/` holds the rest: Prose and In Print (`Record.tsx`), the
book (`ObviousCulprits.tsx`), the frame they all share (`parts.tsx`), the facts
(`data.ts`: the published record, the Wayback copies, where the book's poems
sit in it), the book's text (`book.ts`, see the split above) and the author's
words (`words.ts`). Obvious Culprits, written at fifteen to eighteen,
runs faint under every page, and anything sharp sits in a `Scrape`, a patch
cleared of it; on the book's own page the layers trade places. The book is
kept out of the parts nav on purpose: it is reached from the dagger on each
poem that came out of it and from the door at the foot of the collection, and
`/sitemap` leaves it out for the same reason. `IN_BOOK` says which poems
those are and where, kept by hand so the dagger never waits on the book (a
mismatch is logged in development), and `revised()` decides from the two texts whether the book's
version stands in the margin, so a poem revised later moves itself there. A
staged poem (Strawberry, Spade, the ghazal) is staged by its slug in
`PoemPage.tsx` and `base.css`. Every placement is seeded, never `Math.random`.
The book's PDF and the two readings are in `public/poetry/`; the readings are
`preload="none"` and play only when asked. Every outside link carries an
archived copy in `data.ts`, saved and then opened to make sure it holds the
page and not a bot check; add one the same way. Bodoni Moda is the variable
face with an optical-size axis for this page; /travel pins that axis off in
`hub.css`, so a new Bodoni selector there needs adding to that rule.

**/projects is a grid of the work, and ignores the theme too.**
`src/pages/projects/Mosaic.tsx` is the page and `data.ts` the projects, grouped
by weight: five featured, everything else newest started first, and the
archived or older work, which stays open on purpose. The status words are plain facts
(Live, Building, Paused, Code only, Private, Internal, Retired); awards and
virality are numbers in `metric`, never statuses. Every picture is real: the
shots come from `capture-previews.mjs`, the two moving ones from
`capture-loops.mjs`, and the line drawings the index shows until you look are
traced from those same shots by `make-traces.mjs` (ffmpeg's edge detector, not
an SVG filter, because the drawing fades into the photograph under the
pointer). A new drawn shot needs an entry in that script's `SHOTS`, or its
tile has a photograph and no drawing. A project with no screen shows an
excerpt of its own README, never a mock-up. The lines between tiles are only
the pairs in `RELATIONS`. `data.ts` must stay free of React:
`scripts/githubPlugin.ts` imports it to find each `repo` and bakes its last
push into `virtual:github`, which the page prefers to the hand-written
`touched`. The loops play only on screen and are a plain image under reduced
motion, which is what the screenshot harness photographs. The filter beside
Featured lists every stack item and collaborator, tallied from each project's
`stack` and `with`, so it follows the data; picking one lights its projects. A project's `metric`
is worn on its card as a tag. Where something outside the site can back it,
`proof` holds that source and a Wayback copy saved and then opened, as on
/poetry, shown in the open panel; a number with no public page says so in
`aside` instead of linking one that does not show it. The lower two sections are laid out by hand in `mosaic.css` so each row
closes; moving a project between sections means checking that it still does.

**/business is business.xlsx, a read-only workbook, and ignores the theme too.**
`src/pages/business/` holds the facts (`data.ts`), the six sheets as plain data
(`sheets.ts`: cells, comments, pictures, one chart), the two model sheets
(`models/`) and the page that draws them (`Workbook.tsx`). A cell's `f` is what the formula bar shows, and it is
the claim's source, not decoration: `=Roles!A5` has to be the cell that really
says it, so adding or moving a row means checking every reference that lands
on it. Cell classes are bare in the data and prefixed `c-` when drawn, so a
`.b` or `.num` from another page can never reach a cell. The grid and the
pictures are placed by rem arithmetic scaled by `--k` (0.8 on a phone); the
cursor and the comments are measured from the cells instead, because a row of
wrapped text may grow past its height. Tabs are the `#hash`, written with
`replaceState`, and no element has a sheet's name as its id, so
ScrollRestoration has nothing to scroll to. Selecting follows Excel and lives in
`selection.ts`: a selection is a list of ranges (drag, Shift-click to extend,
Ctrl-click to add, the headers for whole rows and columns), the active cell is
always the last range's start, a range grows rather than cut a merged cell,
Ctrl+Arrow jumps to the edge of the data, and Ctrl+C copies the ranges as
tab-separated text. A link in a cell still opens on a plain click; with Shift
or Ctrl held the click selects instead. A two-finger pinch zooms the grid,
not the page (`usePinchZoom`): it sets `--z` on the scroller, which reaches
every length through `--k` and the `calc(var(--z, 1) * …)` on each rem in the
grid's rules, so a new rem in a cell rule needs the same wrapping or it will
not scale. It is not CSS `zoom`, which Safari applies to px and not rem. The
cursor walks from A1 to the work on load; under reduced motion it starts there, without a timer, which is
what the harness photographs with its clock paused.

The two model sheets, Deere and Genius, are frozen at the day each piece was
published, on purpose, and they are not calculators: nothing on them fetches,
nothing is re-run, and nothing can be changed. Deere shows the report where
its four controls open (Base, 0%, 0 bps, 28x), worked through the report's own
arithmetic from its CSVs at the commit named in `models/deere.ts`; Genius shows
one of the 48 settings the study saved, read from `models/genius-study.json`, a
cut of the study's output at the commit named in `models/genius.ts`. The
settings stay parameters in code only so every figure is worked out rather
than typed in. They were briefly dropdowns; the author chose to lock them, so
do not put the controls back, and do not wire in a live price. If either piece
is ever corrected, recut the data from the new commit and change the stamp in
row 2. Ctrl+P prints the same
facts set as a one-page résumé, not the grid. The page is the source of truth:
`public/resume.pdf` is the author's own file, and where it disagrees with
`data.ts` it is the PDF that is behind, so it is never edited here. Opinions
and anything said about a piece go in only in the author's own published
words; a piece without them carries an empty comment (`slot`), marked as
empty, rather than words written for them. Every logo is the org's own, from
its own site, shown at its own proportions; `art/SOURCES.md` records where
each came from, and an org with no authentic mark keeps its name in type. The
two screens are captures of the author's own sites. Its social card is the
page itself, photographed by `scripts/capture-page-cards.mjs` into
`public/og/pages/`; a route opts in with `cardAlt` in `routeMeta.ts`.

**`scripts/letterboxd.cache.json` is committed on purpose.** `letterboxdPlugin`
fetches the ratings at build time and falls back to this file when the feed is
unreachable, so a third party being down does not silently empty `/media`. Do
not "clean it up". `scripts/github.cache.json` is the same bargain for the last
push dates on /projects; dev servers read only the cache, so restarting one
does not spend GitHub's hourly allowance.

**`.impeccable/config.json` is committed on purpose too.** It records *why* a
design-lint rule is suppressed. Deleting it loses the reasoning, not just the
suppression.

**Most design tokens change value between themes, so a raw hex is not always
safe to "tidy up" into a `var()`.** Eleven of the fifteen colour tokens —
including `--accent-primary`, `--bg-surface` and every `--text-rgb` derivative —
are redefined under `.theme-light`. Replacing a hardcoded `#00E5FF` with
`var(--accent-primary)` therefore keeps dark mode identical and silently changes
light mode. Only `--paper-bg`, `--paper-ink`, `--paper-ink-soft` and
`--accent-warm-ink` hold one value in both themes, and no literal outside
`index.css` currently matches any of those. The remaining raw literals are
deliberate: they are colours that are meant *not* to follow the theme.

**`src/styles/print.css` is imported last in `main.tsx`, after `App.tsx`.**
CSS lands in the bundle in module-graph order, so anything imported before App
is overridden by the page stylesheets App pulls in — and print.css exists to
override exactly those. Move that import up and the print rules quietly stop
winning. A poem and the book are what it is written for: `Ctrl+P` on the
collection used to produce the nav, the webring and the counter, and on paper
/poetry drops its faint ground and prints top down.

**`ScrollRestoration` waits for the incoming page before it restores.**
`src/components/ScrollRestoration.tsx` puts a new navigation at the top and a
back or forward one at the offset it recorded for that history entry. Two parts
are load-bearing and both fail quietly. It scrolls with `behavior: 'instant'`
because `html` sets `scroll-behavior: smooth` for in-page jumps and a bare
`scrollTo` inherits it — the page animates its way up while `PageTransition`
cross-fades, and the incoming page can mount mid-flight and be seen scrolling
itself. And a restore polls on rAF until the document is tall enough to reach
the target rather than scrolling straight away, because `AnimatePresence
mode="wait"` holds the outgoing page for its 300ms exit: applied on the location
change, an offset is measured against the *old* page's height and clamps to it.
Leaving any of this to the browser does not work — it restores at popstate,
before React has rendered the route, which is what the ad-hoc `window.scrollTo`
calls in the terminal, the palette and `PostLayout` used to work around.

**The visit counter only writes from the live site.** `COUNTING_HOSTS` in
`src/components/VisitorCounter.tsx` gates the POST on hostname, so local
development reads the number without inflating it. Anything that captures pages
in a browser must not defeat that gate.

**`worker/` is a separate npm project** with its own `package.json` and
lockfile, deployed by hand with wrangler — see `worker/DEPLOY.md`. It holds the
guestbook entries and the visit count in D1. Nothing in the site build touches
it, and a mistake there loses real data.

## Changing anything visual

The site has no tests. What it has instead is `scripts/visual.mjs`, which
screenshots all 21 routes in both themes at three widths and diffs the result
against a stored baseline.

```bash
npm run build && npx vite preview --port 4173   # in one terminal
node scripts/visual.mjs baseline                # before your change
# ...edit, then rebuild...
node scripts/visual.mjs check                   # after
```

Run it against a **built** site, never `npm run dev` — the dev server transforms
modules on demand and the first loads of a run render differently from the later
ones. Rebuild before every check, or you are photographing the previous build.

A full run is about four minutes.

Read the header of that file before trusting it. Getting it repeatable took
pinning the clock, `Math.random`, five storage keys, every CSS animation, the
Worker responses, the webfonts, and the footer's webring logo — that last one
is fetched from another site and sized `height: auto`, so until it was cached
locally the footer was one height when it had arrived and another when it had
not, on every page. The webring logo is now served from `public/` for everyone,
not just the harness, so that particular shift is gone from the real site too.

Images are pinned as well, and that one is easy to re-break. They are
`loading="lazy"` and they sit in boxes CSS has already sized, so an image
arriving changes nothing about the document height — `settle()` cannot see it,
and whether a picture below the fold had loaded when the shutter opened came
down to timing. It showed up as one image present in a run and absent in its
pair, in whichever direction the race fell. `ensureImages()` forces them eager
and waits.

A canvas that loads a picture and paints it has the same problem and no
`<img>` for `ensureImages()` to find. The convention is a `data-pending`
attribute on the element while it is still painting; `settle()` waits until
none are left. The waterfall under /blog's dial is the one that needs it today.
Anything else random that ends up in a shot should be seeded, as that
waterfall's noise is, not left on `Math.random`: the harness pins
`Math.random`, but the order of calls can still vary with load timing.

Two things are deliberately **not** covered: the first-visit nudge state, and
the boot sequence (currently switched off with `BOOT_ENABLED` in `App.tsx`; the
code is kept for a later rework). Both are pinned to the returning-visitor
state so they hold still, which means a change to either will not be caught.

**The harness leans on reduced motion, and it fails silently when something
ignores it.** Every route's content is wrapped in `PageTransition`, which starts
at `opacity: 0` and is animated by framer-motion on `requestAnimationFrame` —
and the harness pauses the clock before it navigates, so those frames never ran.
For a long time every shot in the set was an empty page carrying only the nav
and the footer, the two things that live outside that wrapper, and the diff
reported "78 shots, zero differing pixels" because it was comparing one blank
page against another. `PageTransition` now returns a plain div under reduced
motion, the way `Reveal` and the boot sequence already did. A new component that
animates itself in without honouring reduced motion will drop out of these shots
the same way, and the diff will stay green while it does. If a change you expect
to see does not show up as drift, open the PNG in `scripts/visual/current/`
before concluding it was invisible.

## Procedures worth following exactly

Some jobs on this repo have a step that is easy to skip and silent when
skipped. The first two are written up in `.claude/skills/` — Claude Code loads
them by name, and they are plain Markdown, so read them directly otherwise.

- **`new-transmission`** — a post is an `.mdx` file *plus* a registration in
  `posts.ts` that four separate surfaces read, plus a social card generated
  locally and committed. A post missing from `posts.ts` is invisible everywhere.
- **`verify-visual`** — how to prove a change looks identical: the
  baseline-before-you-edit ordering, the rebuild step, and how to work out
  whether a drift can be your change at all.

Adding a poem is the same shape as adding a transmission, and has no skill yet:
write the record in `src/data/poems.ts` and the verse in `poemContent.tsx`, then
`node scripts/capture-og-cards.mjs <slug>` and commit the PNG. The route, the
prerendered HTML, the contents list on the cover and the entry in `/sitemap`
all follow from the record — but nothing warns you about the missing card,
because a poem without one silently falls back to the site-wide social card.

## Style

Comments here explain *why*, not *what* — see `src/data/routeMeta.ts` or
`.github/workflows/deploy.yml` for the register. Match it. A comment restating
the code is worse than none; a comment recording a constraint someone would
otherwise trip over is the point.

Commit messages are lowercase conventional prefixes (`feat:`, `fix:`, `chore:`,
`ci:`, `style:`) with a body explaining the reasoning when there is any.
