/* The author's own words on /poetry, kept apart from the facts in data.ts so
 * that changing one never means reading past the other. Edit these as prose:
 * nothing keys off their wording. */

/** The author's line across the collection, one fragment per poem gap, so no
 *  title ever shares a line with it. The fragment holding "poems" carries the
 *  page's h1. */
export const THREAD = ['some of my', 'favourite poems', "I've ever written", 'at various points', 'in my life.'];

/* The statement, kept as runs so the words marked 'c' can be set upright in
 * small capitals inside the italic. */
export type Seg = [string, 'i' | 'c'];
export const CREDO: Seg[][] = [
  [['I started writing poems when I was', 'i'], ['thirteen', 'c'], ['and started taking them seriously a few years later.', 'i']],
  [["I haven't written as much lately, and I'm not happy about that. I need to get", 'i'], ['back into it.', 'c']],
  [['I want to go further: read my poems at open mics, publish more within my community,', 'i']],
  [["and read the older poets closely enough to understand the foundations I'm building on, and what I'm planting for whoever comes after.", 'i']],
  [['A lot of what I pursue is for external rewards. Poetry and writing are among the few things I do', 'i'], ['just for me.', 'c']],
  [["I'll always defend poetry as an art form, and I'll always encourage people to try it.", 'i']],
  [["I've often felt alone on this path, because I don't see many people like me in the poetry community.", 'i']],
  [['Men get told poetry makes them', 'i'], ['soft.', 'c']],
  [['Brown kids are encouraged to look', 'i'], ['past', 'c'], ['the arts.', 'i']],
  [["And admittedly, I look like the last person who'd write a poem.", 'i']],
  [['Still, poetry, and prose with it, holds a part of my life', 'i'], ['nothing else does.', 'c']],
];

/* Poems by other people, in the author's order; Names leads because it is
 * their favourite, and the notes are theirs. A poem hosted with the rights to
 * it (the Poetry Foundation, poets.org) links to its text. One that is only in
 * print links to its publisher's page for the book instead, and says which
 * book, because the only copies of its text online are pirated. To My
 * Valentine is in no collection that could be confirmed, so it goes to the New
 * Yorker issue it first ran in. Every url has a Wayback copy in data.ts, and
 * the copy is what the title opens. */
export interface Loved { t: string; by: string; note?: string; url?: string; book?: string }
export const LOVED: Loved[] = [
  { t: 'Names', by: 'Wendy Cope', book: 'Serious Concerns', url: 'https://www.faber.co.uk/product/9780571167050-serious-concerns/', note: 'my favourite poem of all time' },
  { t: 'The Orange', by: 'Wendy Cope', book: 'The Orange and other poems', url: 'https://www.faber.co.uk/product/9780571389513-the-orange-and-other-poems/' },
  { t: 'Valentine', by: 'Wendy Cope', book: 'Serious Concerns', url: 'https://www.faber.co.uk/product/9780571167050-serious-concerns/' },
  { t: 'Masks', by: 'Shel Silverstein', book: 'Every Thing On It', url: 'https://www.harpercollins.ca/9780061998164/every-thing-on-it/', note: 'it hangs on the wall of my room' },
  { t: 'the tragedy of the leaves', by: 'Charles Bukowski', book: 'Burning in Water, Drowning in Flame', url: 'https://www.harpercollins.ca/9780876851913/burning-in-water-drowning-in-flame/' },
  { t: 'Apostle Town', by: 'Anne Carson', book: 'Plainwater', url: 'https://www.penguinrandomhouse.ca/books/24646/plainwater-by-anne-carson/9780375708428', note: 'U of T alum, Nobel 2026' },
  { t: 'The Road Not Taken', by: 'Robert Frost', url: 'https://www.poetryfoundation.org/poems/44272/the-road-not-taken' },
  { t: 'Admonitions', by: 'Sylvia Plath', book: 'Collected Poems', url: 'https://www.faber.co.uk/product/9780571118380-collected-poems/' },
  { t: 'When You Are Old', by: 'W. B. Yeats', url: 'https://www.poetryfoundation.org/poems/43283/when-you-are-old' },
  { t: 'Hip-Hop Ghazal', by: 'Patricia Smith', url: 'https://www.poetryfoundation.org/poetrymagazine/poems/49642/hip-hop-ghazal' },
  { t: 'Having a Coke with You', by: "Frank O'Hara", url: 'https://poets.org/poem/having-coke-you' },
  { t: 'Tulips', by: 'Sylvia Plath', url: 'https://www.poetryfoundation.org/poems/49013/tulips-56d22ab68fdd0' },
  { t: 'Two Cures for Love', by: 'Wendy Cope', book: 'Serious Concerns', url: 'https://www.faber.co.uk/product/9780571167050-serious-concerns/' },
  { t: 'Observation', by: 'Dorothy Parker', url: 'https://poets.org/poem/observation' },
  { t: 'Harlem', by: 'Langston Hughes', url: 'https://www.poetryfoundation.org/poems/46548/harlem' },
  { t: 'O Small Sad Ecstasy of Love', by: 'Anne Carson', url: 'https://poets.org/poem/o-small-sad-ecstasy-love' },
  { t: 'To My Valentine', by: 'Ogden Nash', book: 'The New Yorker, 1941', url: 'https://www.newyorker.com/magazine/1941/02/15/to-my-valentine' },
];

export const BOOK_NOTE =
  "I wrote Obvious Culprits between fifteen and eighteen. I've left it here as a record of who I was then.";

export const SELECTION = {
  prose: "A selection. I've written more than this; these are the pieces I want to share.",
  print: "A selection. I've been published in more places than this; these are the pieces I want to share.",
};
