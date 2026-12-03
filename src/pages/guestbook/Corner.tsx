import { useState } from 'react';
import type { FormEvent } from 'react';
import type { StrokePoint } from '../../types/guestbook';
import { WORKER_URL } from '../../hooks/useGuestbook';
import { Caption } from './Autograph';
import Ink from './Ink';
import RemovalSlip from './RemovalSlip';
import { COPY, MAX_NAME, MAX_WORDS, OWN_PEN, useFit } from './yearbook';

/* The blank corner at the top of the first page, where the visitor signs.
 * Posts to /sign exactly as the old form did; the entry lands unapproved and
 * the corner says so in plain words. */
export default function Corner() {
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [words, setWords] = useState('');
  const [strokes, setStrokes] = useState<StrokePoint[][]>([]);
  const [state, setState] = useState<'idle' | 'submitting' | 'pending'>('idle');
  const [error, setError] = useState('');
  const [slip, setSlip] = useState(false);
  const { box, w, h } = useFit(300, 200);

  const complete = first.trim() !== '' && last.trim() !== '' && words.trim() !== '' && strokes.some((s) => s.length > 0);
  // Once everything is in, the small note on the card hands over to the big
  // button below it, and stays handed over while the entry is sending.
  const ready = complete && state !== 'pending';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!complete || state !== 'idle') return;
    setState('submitting');
    setError('');
    try {
      const res = await fetch(`${WORKER_URL}/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: first.trim(),
          last_name: last.trim(),
          description: words.trim(),
          stroke_data: strokes,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? `That didn't go through (${res.status}).`);
      }
      setState('pending');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "That didn't go through. Try again in a moment.");
      setState('idle');
    }
  };

  if (state === 'pending') {
    const entry = { first_name: first.trim(), last_name: last.trim(), description: words.trim(), created_at: '' };
    return (
      <div className="yb-corner yb-corner--done" role="status">
        <div className="yb-auto yb-auto--yours">
          <div className="yb-sig" ref={box} style={{ transform: 'rotate(-3deg)' }}>
            <Ink mode="replay" strokes={strokes} pen={OWN_PEN.pen} color={OWN_PEN.color} width={w} height={h} />
          </div>
          <Caption e={entry} dates={false} />
        </div>
        <div className="yb-slip">
          <strong>With the editor</strong>
          <span>{COPY.pending}</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <form className="yb-corner" onSubmit={submit} aria-label="Sign the guestbook">
        <label className="yb-field">
          <span>{COPY.first}</span>
          <input value={first} onChange={(e) => setFirst(e.target.value)} placeholder={COPY.firstPh} maxLength={MAX_NAME} autoComplete="given-name" />
        </label>
        <label className="yb-field">
          <span>{COPY.last}</span>
          <input value={last} onChange={(e) => setLast(e.target.value)} placeholder={COPY.lastPh} maxLength={MAX_NAME} autoComplete="family-name" />
        </label>
        <label className="yb-field yb-field--wide">
          <span>{COPY.words}</span>
          <span className="yb-input">
            <input value={words} onChange={(e) => setWords(e.target.value)} maxLength={MAX_WORDS} aria-describedby="yb-words-eg" />
            {/* The usual example, struck out by someone who knew better. */}
            <span id="yb-words-eg" className="yb-eg" hidden={words !== ''}>
              <s>{COPY.wordsPh}</s> hello. there. high&#8209;ground.
            </span>
          </span>
        </label>
        <div className="yb-signrow">
          <div className="yb-field" ref={box}>
            <span>{COPY.sig}</span>
            <Ink
              mode="draw"
              pen={OWN_PEN.pen}
              color={OWN_PEN.color}
              width={w}
              height={h}
              onChange={setStrokes}
              className="yb-board"
              actions={
                !ready && (
                  <button type="submit" className="yb-submit" disabled>
                    {COPY.submit}
                  </button>
                )
              }
            />
          </div>
          <p className="yb-disclosure">
            Entries are <strong>public</strong> once approved. Don't include personal information. To request removal,{' '}
            <button type="button" className="yb-disclosure__slip" onClick={() => setSlip(true)}>fill out a removal slip</button>.
          </p>
        </div>
        {/* The slot is always there, empty until the form is complete, so the
            button arriving does not push the signatures below it down. */}
        <div className="yb-sendslot">
          {ready && (
            <button type="submit" className="yb-send" disabled={state === 'submitting'}>
              {state === 'submitting' ? COPY.submitting : COPY.submit}
            </button>
          )}
          {error && <p className="yb-error" role="alert">{error}</p>}
        </div>
      </form>
      <RemovalSlip open={slip} onClose={() => setSlip(false)} />
    </>
  );
}
