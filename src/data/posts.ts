export interface Post {
  /** path segment after /blog/ */
  slug: string;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  /** optional line set under the title on the post page and the /blog card —
   *  the feed and the social card carry the abstract instead */
  subtitle?: string;
  abstract: string;
}

export const posts: Post[] = [
  {
    slug: 'family-resemblances',
    date: '2026-11-24',
    title: 'Family Resemblances',
    abstract:
      'Four grandparents, four portraits: five acres in Guraja, a milk run on a Honda scooter, a jet-lagged night of Telugu, and a sentence I still can’t finish.',
  },
  {
    slug: 'to-let-go',
    date: '2026-10-30',
    title: 'To let go',
    subtitle: 'The teenager critique',
    abstract:
      'On turning twenty next May, the teenage experiences that were supposed to come first, and telling what I want from what I feel I should’ve done.',
  },
  {
    slug: 'youll-pick-it-up',
    date: '2026-09-30',
    title: 'You’ll Pick It Up',
    subtitle: 'A provisional visitor’s guide.',
    abstract:
      'A weekend in London, Ontario, written up as a field guide: a minivan out of Toronto, a Western Grandma shirt, and two threes in a row.',
  },
  {
    slug: 'whats-a-god-to-a-non-believer',
    date: '2026-08-31',
    title: "What's a God to a Non-Believer",
    abstract:
      'On still putting my hands together for a god I stopped believing in at fourteen, the difference between refusing to believe and failing to, and what you do with an inheritance you never signed for.',
  },
  {
    slug: 'performative',
    date: '2026-07-28',
    title: 'Performative',
    abstract:
      "On the word I can't stand being called, the LinkedIn charade I can't stand playing, and not knowing whether refusing to play it is conviction or just losing.",
  },
  {
    slug: 'doesnt-have-to-be-from-anywhere',
    date: '2026-06-22',
    title: "Doesn't Have to Be From Anywhere",
    abstract:
      "A near-midnight GO train between an old hometown and a new one, and what it means to notice a constant while it's still happening, before you find out it was sacred.",
  },
  {
    slug: 'wanting-things',
    date: '2026-05-30',
    title: 'On Wanting Things You Might Not Get',
    abstract:
      'On ambition said out loud, the quiet cost of shrinking your wants, and why failing in public beats never trying at all.',
  },
  {
    slug: 'brutalist-y2k',
    date: '2026-03-26',
    title: 'Embracing Brutalist X Y2K Aesthetics in Web Design',
    abstract:
      'Why I chose to abandon Tailwind for this iteration of my portfolio. The importance of structure over polish in a landscape of identical SaaS sites.',
  },
];

/** Posts newest-first. */
export const postsSorted = [...posts].sort(
  (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
);

/** "2026 / Q2" from a YYYY-MM-DD string (parsed as UTC to avoid TZ drift). */
export function quarterOf(date: string): string {
  const d = new Date(date);
  const q = Math.floor(d.getUTCMonth() / 3) + 1;
  return `${d.getUTCFullYear()} / Q${q}`;
}

/** Unique quarter labels present in the post list, newest-first. */
export const quarters: string[] = Array.from(
  new Set(postsSorted.map((p) => quarterOf(p.date)))
);

/**
 * Posts oldest-first. A post's chronological position is its TRANSMISSION_NN —
 * the archive is append-only and never renumbered, so position is stable.
 */
export const chronological = [...posts].sort(
  (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
);

/** "TRANSMISSION_05" for a slug, or '' when the slug isn't a known post. */
export function transmissionOf(slug: string): string {
  const i = chronological.findIndex((p) => p.slug === slug);
  return i < 0 ? '' : `TRANSMISSION ${String(i + 1).padStart(2, '0')}`;
}
