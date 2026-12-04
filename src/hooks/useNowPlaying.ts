import { useEffect, useState } from 'react';

/* The now-playing Worker (nowplaying/, see DEPLOY.md there). Until it is
   deployed, or while it is down, this fails quietly and reports nothing
   playing: on /media the cassette's reels sit still and its light stays off. */
const NOW_PLAYING_URL = 'https://nowplaying.jarabana.com/now';

const POLL_MS = 30_000;
/* After a failure, wait longer before asking again, so an undeployed or
   broken Worker costs one request every five minutes, not two a minute. */
const BACKOFF_MS = 5 * 60_000;

export type NowPlaying =
  | { playing: true; track: string; artists: string; album: string; art: string | null; url: string | null }
  | { playing: false; last?: { track: string; artists: string; url: string | null } };

/** What Spotify says is playing. Polls while the tab is visible and stops
 * when it is hidden. */
export default function useNowPlaying(): NowPlaying {
  const [now, setNow] = useState<NowPlaying>({ playing: false });

  useEffect(() => {
    let timer = 0;
    let alive = true;

    const tick = async () => {
      if (document.hidden) return;
      let wait = POLL_MS;
      try {
        const res = await fetch(NOW_PLAYING_URL, { cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as NowPlaying;
        if (alive) setNow(data);
      } catch {
        wait = BACKOFF_MS;
        if (alive) setNow({ playing: false });
      }
      if (alive) timer = window.setTimeout(tick, wait);
    };

    const onVisible = () => {
      window.clearTimeout(timer);
      if (!document.hidden) tick();
    };

    tick();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return now;
}
