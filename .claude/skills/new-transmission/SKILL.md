---
name: new-transmission
description: Use when adding, publishing, or drafting a new blog post ("transmission") on this site — creating the MDX, registering it in posts.ts, generating its social card, giving it a poster for /blog, and verifying the feed and prerendered page. Also use when a post exists but is not appearing on /blog, in feed.xml, or has the wrong social card.
---

# Adding a transmission

A post is not one file. It is one file plus one registration, and four separate
surfaces read the registration. A post that exists as MDX but is missing from
`src/data/posts.ts` is invisible to every one of them — no archive entry, no
feed item, no prerendered page, no social card. That is the failure this
procedure exists to prevent.

## 1. Write the content

`src/content/<slug>.mdx` — **no frontmatter**. The file is prose only; all
metadata lives in step 2. Slugs are lowercase, hyphenated, and permanent: the
slug is the URL, the feed GUID, and the social card filename, so renaming one
after publishing breaks links that already exist.

MDX means JSX is available in the prose. The house convention is a lede
paragraph where a post needs a visual beat before its substance:

```jsx
<p className="lede">One line that sets up what follows.</p>
```

Images go in `public/blog<N>/` at web weight. Full-resolution originals stay
local — the repo `.gitignore` deliberately excludes root-level images so drafts
and source photos never ship.

## 2. Register it

Add to the top of the `posts` array in `src/data/posts.ts`:

```ts
{
  slug: '<slug>',            // must match the .mdx filename exactly
  date: 'YYYY-MM-DD',
  title: '...',
  abstract: '...',           // one or two sentences; used by the feed and the card
}
```

`postsSorted` orders by date, so array position is cosmetic — but keep it
newest-first so the file reads the way the site does.

The abstract is public writing, not a note to self: it is the `<description>` in
`feed.xml`, the text on the social card, and the blurb on `/blog`.

## 3. Give it a poster

Every transmission rides the tape on `/blog` as a 2:3 poster, numbered and
titled by the page itself (the art is wordless). Without one, its place on the
tape runs static: nothing breaks, which is why it is easy to forget.

1. Build it in Affinity from public-domain or CC0 archive images, in the
   series' layers: paper, a deep-space disc of 20px cells breaking up on one
   side, stars, one object as an ink halftone, one element in colour, grain.
   Keep the `.af` in `scripts/fixtures/transmissions/` (gitignored) and add
   each source, with its licence, to `sources.jsonl` there. AI images are
   reference only, never in the poster.
2. Export it at 1600x2400 to `src/pages/blog/art/masters/NN-<slug>.png`.
3. Add an entry for `NN` to `BANDS` in `scripts/make-posters.mjs`: where its
   band of colour tear falls (across open space, clear of the title label at
   the bottom) and a seed. Then:

   ```bash
   node scripts/make-posters.mjs
   ```

4. Commit the master and the two webps it writes next to it, and add the
   sources to `posterCredits` in `src/pages/blog/credits.ts`: that is what
   credits them at the foot of the post.

The word count and reading time need no step: `scripts/wordcountPlugin.ts`
counts the new `.mdx` at build. The leader at the head of the tape moves on to
the next number by itself.

## 4. Generate the social card

```bash
node scripts/capture-og-cards.mjs <slug>
```

Writes `public/og/<slug>.png`. The card carries the post's poster, so make
the poster first; without one the card shows static where it would be. **Commit the PNG.** It is generated locally on
purpose so CI stays a plain `npm ci && vite build` with no browser download.
`scripts/prerenderPlugin.ts` uses the file if it exists and falls back to the
site-wide card if it does not, so forgetting this degrades quietly rather than
404ing — which is exactly why it is easy to forget.

## 5. Its page: framed now, staged later

The post page needs nothing to work: a new transmission gets the shared frame
(`src/pages/transmission/frame.tsx`) on its own, with its poster arriving at
the top and its neighbours at the end. Staging it as its own piece is a
separate, deliberate job, done with the author: a component in
`src/pages/transmission/`, an entry in `stages.ts`, a `.css` file imported from
that folder's `index.css`. Scenes must find their passages by the post's exact
words and never change them. See the existing stages for the pattern.

## 6. Add it to the visual baseline

Add the route to `ROUTES` in `scripts/visual.mjs`, so the post is covered when
anything touches the transmission frame or the post's stage.

## 7. Verify before pushing

```bash
npm run build
```

Then confirm all four surfaces actually picked it up:

- `dist/blog/<slug>/index.html` exists and its `<title>`/OG tags are the post's,
  not the homepage's
- `dist/feed.xml` contains the post
- `/blog` shows it: first on the tape with its poster, first in the station log
- `public/og/<slug>.png` exists and is the new card

A push to `main` deploys. There is no staging step, so this list is the review.
