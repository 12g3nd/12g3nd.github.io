import { useState, type CSSProperties } from 'react';
import type { NowPlaying } from '../../hooks/useNowPlaying';
import { PLAYLISTS } from './data';

/* A playlist as a thing you could hold: a personal cassette player with the
 * playlist as the tape. The keys step through its tracks and play opens the
 * one under the head on Spotify; the spools wind across as you go. The reels
 * only turn, and the light only comes on, when Spotify says something is
 * playing. Which tape is in is decided by the notes beside it. */

function Walkman({ now, tape }: { now: NowPlaying; tape: number }) {
  const [at, setAt] = useState(0);
  const pl = PLAYLISTS[tape];
  const t = pl.tracks[at];

  return (
    <div className={`pw-body${now.playing ? ' is-playing' : ''}`} style={{ '--p': pl.tracks.length > 1 ? at / (pl.tracks.length - 1) : 0 } as CSSProperties}>
      <div className="pw-keys" role="group" aria-label="Transport">
        <button type="button" onClick={() => setAt((v) => Math.max(0, v - 1))} aria-label="Previous track"><span aria-hidden="true">◀◀</span></button>
        <a className="pw-key--play" href={t.url} target="_blank" rel="noreferrer" aria-label={`Play ${t.title} on Spotify`}><span aria-hidden="true">▶</span></a>
        <button type="button" onClick={() => setAt((v) => Math.min(pl.tracks.length - 1, v + 1))} aria-label="Next track"><span aria-hidden="true">▶▶</span></button>
      </div>
      <div className="pw-face">
        <p className="pw-brand" aria-hidden="true"><b>SJ</b> Stereo cassette player <span className={`pw-led${now.playing ? ' is-on' : ''}`} /></p>
        {/* The light and the reels say it to the eye; this says it aloud. */}
        <p className="sr-only" role="status">
          {now.playing ? `Playing on Spotify now: ${now.track}, ${now.artists}` : 'Nothing playing on Spotify right now'}
        </p>
        <div className="pw-window">
          <div className="pw-tape">
            <span className="pw-tape__label" aria-label={pl.label}>
              <span className="pw-tape__side" aria-hidden="true">A</span>
              <span className="pw-tape__name" aria-hidden="true">{pl.name}</span>
            </span>
            <span className="pw-tape__reels" aria-hidden="true">
              <span className="pw-reel pw-reel--l"><span /></span>
              <span className="pw-tape__run" />
              <span className="pw-reel pw-reel--r"><span /></span>
            </span>
          </div>
        </div>
        <p className="pw-cue">
          <span className="pw-cue__n">{String(at + 1).padStart(3, '0')}</span>
          <span className="pw-cue__t"><b>{t.title}</b> {t.artist}</span>
        </p>
      </div>
      <span className="pw-stripe" aria-hidden="true" />
    </div>
  );
}

export default function Player({ now, tape }: { now: NowPlaying; tape: number }) {
  return (
    <div className="mplayer">
      {/* A new tape starts from its first track. */}
      <Walkman key={tape} now={now} tape={tape} />
    </div>
  );
}
