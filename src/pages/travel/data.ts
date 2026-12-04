/* The places of src/data/travel.ts, sorted by what they are to me rather than
 * where they are: a TSJ station, a maybe, home, Roots, Lived, Orbit or Trips.
 * Each section of /travel is one of these. Every place also carries its IANA
 * zone, because every page shows the real hour there. */
import { homes, homeTimeline, stations, visits, type Station } from '../../data/travel';

export type Cat = 'tsj' | 'future' | 'terminus' | 'roots' | 'lived' | 'orbit' | 'trips';

export type TPlace = {
  id: string;
  city: string;
  region?: string;
  country: string;
  lat: number;
  lng: number;
  /** IANA zone, for the place's own clock. */
  tz: string;
  cat: Cat;
  /** Display dates, newest first. */
  when: string[];
  station?: Station;
};

export const CAT_LABEL: Record<Cat, string> = {
  tsj: 'TSJ',
  future: 'Maybe',
  terminus: 'Terminus',
  roots: 'Roots',
  lived: 'Lived',
  orbit: 'Orbit',
  trips: 'Trips',
};

export const CAT_NOTE: Record<Cat, string> = {
  tsj: 'One city, new country, one photograph.',
  future: 'Places I might go.',
  terminus: 'Every journey leaves from here and comes back to it.',
  roots: 'The India summers, and the odd December.',
  lived: 'Where I have lived, oldest first.',
  orbit: 'Places I can go back to without having to pack a bag.',
  trips: 'Places I packed a bag for.',
};

const TZ: Record<string, string> = {
  'london-uk': 'Europe/London',
  columbus: 'America/New_York',
  cleveland: 'America/New_York',
  buffalo: 'America/New_York',
  'new-york': 'America/New_York',
  philadelphia: 'America/New_York',
  boston: 'America/New_York',
  cambridge: 'America/New_York',
  orlando: 'America/New_York',
  chicago: 'America/Chicago',
  naperville: 'America/Chicago',
  dallas: 'America/Chicago',
  'los-angeles': 'America/Los_Angeles',
  anaheim: 'America/Los_Angeles',
  guraja: 'Asia/Kolkata',
  guntur: 'Asia/Kolkata',
  giddenahalli: 'Asia/Kolkata',
  'east-windsor': 'America/New_York',
  washington: 'America/New_York',
  'cocoa-beach': 'America/New_York',
  'winchester-ma': 'America/New_York',
  bibury: 'Europe/London',
  vijayawada: 'Asia/Kolkata',
  hyderabad: 'Asia/Kolkata',
  bengaluru: 'Asia/Kolkata',
};
const tzOf = (id: string) => TZ[id] ?? 'America/Toronto';

const ORBIT = ['niagara-falls', 'richmond-hill', 'brampton', 'cambridge-on', 'breslau', 'st-jacobs', 'arthur', 'waterloo', 'hamilton', 'burlington', 'milton', 'mississauga', 'vaughan', 'pickering', 'whitby', 'oshawa', 'kingston', 'london-on', 'buffalo'];
const ROOTS = ['guraja', 'vijayawada', 'hyderabad', 'bengaluru', 'guntur', 'giddenahalli'];

const visitCat = (id: string): Cat => (ORBIT.includes(id) ? 'orbit' : ROOTS.includes(id) ? 'roots' : 'trips');

export const reached: TPlace[] = stations.map((s) => ({
  id: s.id, city: s.city, region: s.region, country: s.country, lat: s.lat, lng: s.lng,
  tz: tzOf(s.id), cat: 'tsj', when: [s.date], station: s,
}));

/** The shortlist: places I might go, not stations. Unordered and unconnected;
 * one only joins the line, and gets a number, if I actually get there. */
export const future: TPlace[] = ([
  ['merida', 'Mérida', 'Mexico', 20.97, -89.62, 'America/Merida'],
  ['sao-paulo', 'São Paulo', 'Brazil', -23.55, -46.63, 'America/Sao_Paulo'],
  ['medellin', 'Medellín', 'Colombia', 6.25, -75.56, 'America/Bogota'],
  ['barcelona', 'Barcelona', 'Spain', 41.39, 2.17, 'Europe/Madrid'],
  ['tromso', 'Tromsø', 'Norway', 69.65, 18.96, 'Europe/Oslo'],
  ['rome', 'Rome', 'Italy', 41.9, 12.5, 'Europe/Rome'],
  ['vienna', 'Vienna', 'Austria', 48.21, 16.37, 'Europe/Vienna'],
  ['istanbul', 'Istanbul', 'Türkiye', 41.01, 28.98, 'Europe/Istanbul'],
  ['amman', 'Amman', 'Jordan', 31.95, 35.93, 'Asia/Amman'],
  ['cairo', 'Cairo', 'Egypt', 30.04, 31.24, 'Africa/Cairo'],
  ['cape-town', 'Cape Town', 'South Africa', -33.92, 18.42, 'Africa/Johannesburg'],
  ['lagos', 'Lagos', 'Nigeria', 6.52, 3.38, 'Africa/Lagos'],
  ['lahore', 'Lahore', 'Pakistan', 31.55, 74.34, 'Asia/Karachi'],
  ['kyoto', 'Kyoto', 'Japan', 35.01, 135.77, 'Asia/Tokyo'],
  ['hanoi', 'Hanoi', 'Vietnam', 21.03, 105.85, 'Asia/Ho_Chi_Minh'],
  ['sydney', 'Sydney', 'Australia', -33.87, 151.21, 'Australia/Sydney'],
] as const).map(([id, city, country, lat, lng, tz]) => ({ id, city, country, lat, lng, tz, cat: 'future' as const, when: [] }));

const toronto = homes.find((h) => h.id === 'toronto')!;
export const terminus: TPlace = {
  id: 'toronto', city: 'Toronto', region: 'Ontario', country: 'Canada', lat: toronto.lat, lng: toronto.lng,
  tz: 'America/Toronto', cat: 'terminus', when: [...toronto.lived].reverse(),
};

/** Oldest first, returns included, as the current page's timeline has them. */
export const lived: TPlace[] = homeTimeline.map(({ home, when }, i) => ({
  id: `${home.id}-${i}`, city: home.city, region: home.region, country: home.country, lat: home.lat, lng: home.lng,
  tz: tzOf(home.id), cat: 'lived', when: [when],
}));

const fromVisits = (cat: Cat) =>
  visits.filter((v) => visitCat(v.id) === cat).map((v) => ({
    id: v.id, city: v.city, region: v.region, country: v.country, lat: v.lat, lng: v.lng, tz: tzOf(v.id), cat, when: v.when,
  }));

export const roots = fromVisits('roots');
export const orbit = fromVisits('orbit');
export const trips = fromVisits('trips');

/** One entry per place, for the maps (homes deduplicated). */
export const everywhere: TPlace[] = [
  ...reached, ...future, terminus,
  ...homes.filter((h) => h.id !== 'toronto').map((h) => ({
    id: h.id, city: h.city, region: h.region, country: h.country, lat: h.lat, lng: h.lng, tz: tzOf(h.id), cat: 'lived' as const, when: h.lived,
  })),
  ...roots, ...orbit, ...trips,
];


const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Sort key for a display date like "Apr – May 2024" or "Jul–Aug 2019". */
const dateKey = (w: string) => {
  const y = Number(w.match(/(\d{4})/)?.[1] ?? 0);
  const m = MONTHS.findIndex((mo) => w.startsWith(mo));
  return y * 12 + Math.max(0, m);
};

export type Trip = { when: string; places: TPlace[] };
/** Trips as trips: every date a Trips place was visited, with the places
 * visited on that date together, oldest first. */
export const tripsByDate: Trip[] = (() => {
  const byWhen = new Map<string, TPlace[]>();
  for (const p of trips) for (const w of p.when) byWhen.set(w, [...(byWhen.get(w) ?? []), p]);
  return [...byWhen.entries()].map(([when, places]) => ({ when, places })).sort((a, b) => dateKey(a.when) - dateKey(b.when));
})();
