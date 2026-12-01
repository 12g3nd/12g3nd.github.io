import { useEffect, useRef, useState } from 'react';

/**
 * A speaker button beside the phonetic spelling that plays the name said
 * aloud (public/audio/name.m4a, a voice memo trimmed and levelled with
 * ffmpeg, metadata stripped). The audio element is made on the first press,
 * so a visitor who never presses it never downloads it. Pressing it again
 * while it plays stops it.
 */
export default function SayName() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = () => {
    if (!audio.current) {
      const a = new Audio('/audio/name.m4a');
      a.addEventListener('ended', () => setPlaying(false));
      a.addEventListener('pause', () => setPlaying(false));
      a.addEventListener('play', () => setPlaying(true));
      audio.current = a;
    }
    const a = audio.current;
    if (a.paused) {
      a.currentTime = 0;
      a.play().catch(() => setPlaying(false));
    } else {
      a.pause();
    }
  };

  return (
    <button
      type="button"
      className={`say-name${playing ? ' is-playing' : ''}`}
      onClick={toggle}
      aria-label={playing ? 'Stop pronunciation' : 'Hear how to say Srihith Jarabana'}
      title="Hear it"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path className="say-name__cone" d="M3 9h4l5-4v14l-5-4H3z" />
        <path className="say-name__wave say-name__wave--1" d="M15.5 9.2a4 4 0 0 1 0 5.6" />
        <path className="say-name__wave say-name__wave--2" d="M18.4 6.4a8 8 0 0 1 0 11.2" />
      </svg>
    </button>
  );
}
