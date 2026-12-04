/* Where the sun is, for any place, right now. A low-precision solar position
 * (good to a fraction of a degree), which is plenty to say day, dawn, dusk
 * or night. Nothing here is invented: it is astronomy and the place's clock. */
import { useEffect, useState } from 'react';

const RAD = Math.PI / 180;

export type SkyState = 'day' | 'dawn' | 'dusk' | 'night';
export const SKY_WORD: Record<SkyState, string> = { day: 'day', dawn: 'dawn', dusk: 'dusk', night: 'night' };

export function sun(lat: number, lng: number, date: Date) {
  const d = date.getTime() / 86400000 - 10957.5; // days since J2000.0
  const g = (357.529 + 0.98560028 * d) * RAD;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * d) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
  // Local hour angle of the sun: 0 at solar noon, ±180 at solar midnight,
  // positive in the afternoon.
  let ha = (gmst * 15 + lng - ra / RAD) % 360;
  if (ha > 180) ha -= 360;
  if (ha < -180) ha += 360;
  const alt = Math.asin(
    Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(ha * RAD),
  ) / RAD;
  const state: SkyState = alt > 0 ? 'day' : alt > -12 ? (ha > 0 ? 'dusk' : 'dawn') : 'night';
  return { alt, ha, state };
}

const fmt = new Map<string, Intl.DateTimeFormat>();
export function clock(tz: string, date: Date) {
  let f = fmt.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    fmt.set(tz, f);
  }
  return f.format(date);
}

export function weekday(tz: string, date: Date) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'long' }).format(date);
}

/** The time, re-read every `ms`, so the clocks and skies move while the page
 * is open. */
export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Great-circle distance in km. */
export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const dLat = (b.lat - a.lat) * RAD;
  const dLng = (b.lng - a.lng) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
