import { films } from 'virtual:letterboxd';
import playlistsRaw from './playlists.json';

/* The /media collection: the all-time picks, the Letterboxd log, and the two
 * playlists, with the facts the bookcase needs to draw each object honestly.
 *
 * Page counts and years are from common editions and release dates, not
 * measured from the user's own copies; where a fact was not certain it is
 * left out rather than guessed (Rattlesnake's year, neal.fun's). */

export type Kind = 'book' | 'record' | 'single' | 'poster' | 'screen' | 'box';

export type Pick = {
  id: string;
  title: string;
  by?: string;
  year?: string;
  /** For a museum label: what the thing physically is. */
  medium: string;
  cover?: string;
  /** Books: printed pages, which decides spine width on the bookshelf. */
  pages?: number;
  /** The user's own words. Never drafted. */
  line?: string;
  /** Rich line: words the line names as titles, set in italics. */
  titles?: string[];
};

export type Shelf = { key: string; label: string; kind: Kind; art: string; picks: Pick[] };

export const SHELVES: Shelf[] = [
  {
    key: 'books', label: 'Books', kind: 'book', art: '/Media/Books.png',
    picks: [
      { id: 'east-of-eden', title: 'East of Eden', by: 'John Steinbeck', year: '1952', medium: 'Novel, paperback', cover: 'east-of-eden', pages: 601 },
      { id: 'martin-dressler', title: 'Martin Dressler: The Tale of an American Dreamer', by: 'Steven Millhauser', year: '1996', medium: 'Novel, paperback', cover: 'martin-dressler', pages: 293 },
      { id: 'song-of-solomon', title: 'Song of Solomon', by: 'Toni Morrison', year: '1977', medium: 'Novel, paperback', cover: 'song-of-solomon', pages: 337 },
      {
        id: 'stoner', title: 'Stoner', by: 'John Williams', year: '1965', medium: 'Novel, paperback', cover: 'stoner', pages: 278,
        line: "A book about the small things in the big picture. It's a book I recommend to anyone, regardless of their phase of life.",
      },
      {
        id: 'the-crucible', title: 'The Crucible', by: 'Arthur Miller', year: '1953', medium: 'Play, paperback', cover: 'the-crucible', pages: 143,
        line: 'I voice acted John Proctor in AP English, and that really showed me a new way of connecting with this play and literature.',
      },
    ],
  },
  {
    key: 'poetry', label: 'Poetry', kind: 'book', art: '/Media/Poetry.png',
    picks: [
      { id: 'ariel', title: 'Ariel', by: 'Sylvia Plath', year: '1965', medium: 'Poems, paperback', cover: 'ariel', pages: 96 },
      { id: 'night-sky', title: 'Night Sky With Exit Wounds', by: 'Ocean Vuong', year: '2016', medium: 'Poems, paperback', cover: 'night-sky', pages: 89 },
      {
        id: 'serious-concerns', title: 'Serious Concerns', by: 'Wendy Cope', year: '1992', medium: 'Poems, paperback', cover: 'serious-concerns', pages: 80,
        line: 'Poems that both inspire and made me laugh. British wit at its finest. Favourites: Names, The Orange, Valentine.',
        titles: ['Names', 'The Orange', 'Valentine'],
      },
    ],
  },
  {
    key: 'albums', label: 'Albums', kind: 'record', art: '/Media/Albums.png',
    picks: [
      { id: 'beerbongs', title: 'beerbongs & bentleys', by: 'Post Malone', year: '2018', medium: 'Album, 18 tracks', cover: 'beerbongs' },
      { id: 'songs-lenker', title: 'songs', by: 'Adrienne Lenker', year: '2020', medium: 'Album, 11 tracks', cover: 'songs-lenker' },
      { id: 'red-barn', title: 'Live on Red Barn Radio I & II', by: 'Tyler Childers', year: '2018', medium: 'Live album', cover: 'red-barn' },
      { id: 'around-fur', title: 'Around Fur', by: 'Deftones', year: '1997', medium: 'Album, 10 tracks', cover: 'around-fur' },
    ],
  },
  {
    key: 'songs', label: 'Songs', kind: 'single', art: '/Media/Songs.png',
    picks: [
      {
        id: 'sicko-mode', title: 'SICKO MODE', by: 'Travis Scott ft. Drake', year: '2018', medium: 'Single', cover: 'sicko-mode',
        line: "My theme song, especially Drake's verse, mainly during my teenage years.",
      },
      { id: 'rattlesnake', title: 'Rattlesnake', by: 'Jack Van Cleaf ft. Zach Bryan', medium: 'Single', cover: 'rattlesnake' },
      { id: 'run-away', title: 'Run Away With Me', by: 'Carly Rae Jepsen', year: '2015', medium: 'Single', cover: 'run-away' },
      { id: 'not-fair', title: 'NOT FAIR', by: 'The Kid LAROI ft. Corbin', year: '2020', medium: 'Single', cover: 'not-fair' },
      { id: 'fast-car', title: 'Fast Car', by: 'Tracy Chapman', year: '1988', medium: 'Single', cover: 'fast-car' },
    ],
  },
  {
    key: 'films', label: 'Films', kind: 'poster', art: '/Media/Films.png',
    picks: [
      { id: 'catch-me', title: 'Catch Me If You Can', year: '2002', medium: 'Feature film', cover: 'catch-me' },
      { id: '10-things', title: '10 Things I Hate About You', year: '1999', medium: 'Feature film', cover: '10-things' },
      { id: 'sith', title: 'Star Wars: Episode III - Revenge of the Sith', year: '2005', medium: 'Feature film', cover: 'sith' },
      { id: 'mr-fox', title: 'Fantastic Mr. Fox', year: '2009', medium: 'Feature film, stop motion', cover: 'mr-fox' },
    ],
  },
  {
    key: 'tv', label: 'TV', kind: 'screen', art: '/Media/TV.png',
    picks: [
      { id: 'suits', title: 'Suits', year: '2011–2019', medium: 'Series, 9 seasons', cover: 'suits' },
      { id: 'henry-danger', title: 'Henry Danger', year: '2014–2020', medium: 'Series, 5 seasons', cover: 'henry-danger' },
      { id: 'mindhunter', title: 'Mindhunter', year: '2017–2019', medium: 'Series, 2 seasons', cover: 'mindhunter' },
      { id: 'south-park', title: 'South Park', year: '1997–', medium: 'Series, animated', cover: 'south-park' },
    ],
  },
  {
    key: 'games', label: 'Games', kind: 'box', art: '/Media/Games.png',
    picks: [
      { id: 'minecraft', title: 'Minecraft', year: '2011', medium: 'Video game', cover: 'minecraft' },
      { id: 'new-vegas', title: 'Fallout: New Vegas', year: '2010', medium: 'Video game', cover: 'new-vegas' },
      { id: 'halo-3', title: 'Halo 3', year: '2007', medium: 'Video game, Xbox 360', cover: 'halo-3' },
      { id: 'stardew', title: 'Stardew Valley', year: '2016', medium: 'Video game', cover: 'stardew' },
    ],
  },
  {
    key: 'short', label: 'Short works', kind: 'book', art: '/Media/Other.png',
    picks: [
      { id: 'yellow-wallpaper', title: 'The Yellow Wallpaper', by: 'Charlotte Perkins Gilman', year: '1892', medium: 'Short story', cover: 'yellow-wallpaper', pages: 64 },
      { id: 'omelas', title: 'The Ones Who Walk Away from Omelas', by: 'Ursula K. Le Guin', year: '1973', medium: 'Short story', cover: 'omelas', pages: 40 },
      { id: 'buffett', title: 'Shareholder Letters', by: 'Warren Buffett', year: '1965–', medium: 'Letters, annual', pages: 860 },
    ],
  },
  {
    key: 'web', label: 'On the web', kind: 'screen', art: '/Media/Other.png',
    picks: [{ id: 'neal-fun', title: 'neal.fun', by: 'Neal Agarwal', medium: 'Website' }],
  },
];

export const coverUrl = (p: Pick) => (p.cover ? `/Media/covers/${p.cover}.webp` : undefined);

/* Letterboxd, newest log first, as the live page orders its preview. */
export type Film = (typeof films)[number];
export const FILMS: Film[] = [...films]
  .map((film, i) => ({ film, i }))
  .sort((a, b) => (b.film.logged ?? '').localeCompare(a.film.logged ?? '') || a.i - b.i)
  .map(({ film }) => film);

/* Spotify, read once from each playlist's public embed (no credentials), the
 * first 100 tracks, into playlists.json. A snapshot, not a feed: re-read it
 * by hand when a playlist changes enough to matter. Titles are kept in their
 * decorative Unicode for display, with a plain label for screen readers,
 * which announce "𝕋ℍ𝔼 𝕃𝔸𝔼𝕋𝕌𝕊" a codepoint at a time or skip it. */
type RawTrack = { title: string; artist: string; ms: number; uri: string };
type RawList = { id: string; name: string; cover?: string; tracks: RawTrack[] };
export type Track = { title: string; artist: string; length: string; url: string };
export type Playlist = { id: string; name: string; label: string; url: string; cover?: string; tracks: Track[] };

const LABELS: Record<string, string> = {
  '3O7K2iaWUxqpCaWfxJxiKf': 'A Purgatory of Safe & Insufferable',
  '5rf3uGwkVsXQtUxiEYALE3': 'The Laetus Tape',
};
const mmss = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const PLAYLISTS: Playlist[] = (playlistsRaw as RawList[]).map((p) => ({
  id: p.id,
  name: p.name,
  label: LABELS[p.id] ?? p.name,
  url: `https://open.spotify.com/playlist/${p.id}`,
  cover: p.cover,
  tracks: p.tracks.map((t) => ({
    title: t.title, artist: t.artist, length: mmss(t.ms),
    url: `https://open.spotify.com/track/${t.uri.split(':').pop()}`,
  })),
}));

/* The tape a player starts with. */
export const LAETUS = Math.max(0, PLAYLISTS.findIndex((p) => p.id === '5rf3uGwkVsXQtUxiEYALE3'));

/* Small-web sites stuck up on the wall beside neal.fun. Each was checked
 * live when it went up. */
export const SITES = [
  { name: 'Kagi Small Web', what: 'a random personal blog', url: 'https://kagi.com/smallweb' },
  { name: 'Bored Button', what: 'press it', url: 'https://www.boredbutton.com/' },
  { name: 'Radio Garden', what: 'spin the globe, hear a station', url: 'https://radio.garden/' },
  { name: 'WindowSwap', what: "someone else's window", url: 'https://www.window-swap.com/' },
  { name: 'The Useless Web', what: 'take me somewhere useless', url: 'https://theuselessweb.com/' },
];

/** Splits a line around the titles it names, for italic setting. */
export function lineParts(p: Pick): { text: string; title: boolean }[] {
  if (!p.line) return [];
  if (!p.titles?.length) return [{ text: p.line, title: false }];
  const re = new RegExp(`(${p.titles.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
  return p.line.split(re).filter(Boolean).map((text) => ({ text, title: p.titles!.includes(text) }));
}
