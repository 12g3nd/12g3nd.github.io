/* A place's footage. It plays muted on a loop and makes a sound only when asked
 * to: the video itself is the switch, and a speaker sign in its corner shows on
 * hover or focus (always, faintly, where there is no hover) and says which way
 * it is set. Under reduced motion it waits on its first frame until played. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Station } from '../../data/travel';
import { CLIPS, type Footage } from './media';

export function Loop({ clip, className }: { clip: Footage; className?: string }) {
  const v = useRef<HTMLVideoElement>(null);
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [sound, setSound] = useState(false);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    el.muted = !sound;
    if (sound) void el.play();
  }, [sound]);
  return (
    <figure className={`tclip ${className ?? ''}`}>
      <button type="button" className="tclip__play" aria-pressed={sound} onClick={() => setSound((x) => !x)}
        aria-label={`Sound for the clip: ${clip.label}`}>
        <video ref={v} className="tclip__video" src={clip.src} poster={clip.poster} muted loop playsInline
          autoPlay={!still} preload="metadata" aria-hidden="true" />
        <span className="tclip__mute" data-on={sound} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path className="tclip__cone" d="M4 9h4l5-4v14l-5-4H4z" />
            {sound
              ? <path d="M16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10" />
              : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
          </svg>
        </span>
      </button>
    </figure>
  );
}

/** A station's clip. A station reached before its footage was cut shows the
 * photograph from its print instead, drifting slowly, with no sound to offer. */
export function Clip({ station, className }: { station: Station; className?: string }) {
  const clip = CLIPS[station.id];
  if (clip) return <Loop clip={clip} className={className} />;
  if (!station.print) return null;
  return (
    <figure className={`tclip ${className ?? ''}`}>
      <div className="tclip__window" style={{ '--print': `url(${station.print})` } as CSSProperties} role="img"
        aria-label={station.printAlt ?? `The photograph from the ${station.city} print`} />
    </figure>
  );
}
