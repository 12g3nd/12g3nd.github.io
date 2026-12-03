import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { WORKER_URL } from '../../hooks/useGuestbook';

/* Removal, asked for in the book rather than by email: an errata slip, the
 * thing a yearbook tips in when it got something wrong. It goes to POST
 * /removal, which only records the request; taking an entry down stays a
 * manual step (worker/DEPLOY.md), because the form proves nothing about who
 * is asking. */

const MAX_NAME = 80;
const MAX_NOTE = 500;

export default function RemovalSlip({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const can = name.trim() !== '' && /\S+@\S+\.\S+/.test(email) && state === 'idle';

  const send = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!can) return;
    setState('sending');
    setError('');
    try {
      const res = await fetch(`${WORKER_URL}/removal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), note: note.trim() }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? `The slip didn't go through (${res.status}).`);
      }
      setState('sent');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "The slip didn't go through. Try again in a moment.");
      setState('idle');
    }
  };

  return (
    <dialog ref={ref} className="yb-errata" onClose={onClose} aria-labelledby="yb-errata-title">
      <h2 id="yb-errata-title" className="yb-errata__title">Removal slip</h2>
      {state === 'sent' ? (
        <>
          <p className="yb-errata__done" role="status">Got it. I'll take the entry down and email you once it's gone.</p>
          <button type="button" className="yb-errata__send" onClick={onClose}>Close</button>
        </>
      ) : (
        <form className="yb-errata__form" onSubmit={send}>
          <label className="yb-field">
            <span>Your name, as it is on the entry</span>
            <input value={name} onChange={(ev) => setName(ev.target.value)} maxLength={MAX_NAME} autoComplete="name" required />
          </label>
          <label className="yb-field">
            <span>Your email, so I can tell you it's done</span>
            <input type="email" value={email} onChange={(ev) => setEmail(ev.target.value)} autoComplete="email" required />
          </label>
          <label className="yb-field">
            <span>Anything that helps me find it (optional)</span>
            <textarea value={note} onChange={(ev) => setNote(ev.target.value)} rows={3} maxLength={MAX_NOTE} />
          </label>
          {error && <p className="yb-errata__error" role="alert">{error}</p>}
          <div className="yb-errata__row">
            <button type="button" className="yb-errata__cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="yb-errata__send" disabled={!can}>
              {state === 'sending' ? 'Sending…' : 'Send the slip'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
