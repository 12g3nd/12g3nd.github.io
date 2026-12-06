import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** Ceiling on how long we keep waiting for an incoming page to grow tall enough. */
const RESTORE_BUDGET_MS = 1000;
const STORAGE_KEY = 'sjsys_scroll_positions';

type Positions = Record<string, number>;

function loadPositions(): Positions {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Positions) : {};
  } catch {
    return {}; // storage blocked; restoration degrades to scroll-to-top
  }
}

function savePositions(positions: Positions) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
  } catch { /* not worth breaking a navigation over */ }
}

function maxScroll() {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

/**
 * Scroll position per history entry: the top of the page on a new navigation,
 * and the offset you left behind when you go back or forward to one you have
 * already seen.
 *
 * Not react-router's `<ScrollRestoration>`, which only exists for data routers
 * and would need `createBrowserRouter` in place of `<BrowserRouter>`.
 *
 * The router swaps the route without reloading the document, so without this
 * the offset simply survived into the new page — opening a transmission from
 * halfway down /blog opened the post halfway down too, and the browser's scroll
 * anchoring then nudged it somewhere else again as the new page laid out at a
 * different height. Leaving `POP` to the browser is not an alternative: it
 * restores at popstate, which on a client-rendered site is before React has
 * rendered the route, so it clamps the offset against a near-empty document.
 * Measured, that put a return to /projects at 2772 instead of 2417, and on
 * another probe at 0.
 *
 * Three things here are load-bearing:
 *
 * `behavior: 'instant'`. `html` sets `scroll-behavior: smooth` for in-page
 * jumps, and a bare `scrollTo` inherits it — the page would animate its way up
 * while PageTransition is cross-fading, and the incoming page could mount
 * mid-flight and be seen scrolling itself to the top.
 *
 * The wait before a restore. `AnimatePresence mode="wait"` holds the outgoing
 * page for its 300ms exit before the incoming one mounts, so restoring on the
 * location change applies the offset against the *old* page's height: asking
 * for 2417 while a short post is still up lands at ~700 and stays there. So a
 * restore polls on rAF until the document can actually reach the target, and
 * scrolls once. Nothing is scrolled while it waits, which is also why the
 * outgoing page is not seen jumping. Overshoot needs no handling — when the
 * document shrinks under the current offset the browser clamps it for us, so a
 * return to a page that is now shorter is already sitting where the budget
 * would put it.
 *
 * Positions are keyed on `location.key`, which the router keeps in
 * `history.state`, so they survive a reload — hence sessionStorage rather than
 * a module-level map. A key with no recorded offset means an entry from before
 * this tab's history, and the answer for it is the top of the page.
 */
/**
 * Scroll to the element a `#hash` names, once it exists. The same wait as a
 * restore and for the same reason: a link to /#connect from another page lands
 * while the outgoing page is still on its way out, and the section does not
 * mount until it has gone. A link within the page already on screen glides
 * there; anything else jumps, so the new page is not seen scrolling itself.
 * Returns a cancel for a navigation that supersedes it.
 *
 * `glide` is only ever true for a link within the current page. A direct load
 * can find its target already mounted too (main.tsx holds the first render
 * for a post's body or /poetry's book, so the page arrives whole), but its
 * webfonts are usually still arriving: a glide aimed at where the target was
 * then ended about 1,100px short of a poem deep in /poetry/obvious-culprits
 * once Bodoni had loaded and reflowed the book above it. So a load jumps and
 * holds the target, for as long as fonts are still loading as well.
 */
function scrollToHash(id: string, glide: boolean) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const here = document.getElementById(id);
  if (here && glide) {
    here.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'start' });
    return () => {};
  }
  if (!here) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  const deadline = performance.now() + RESTORE_BUDGET_MS * 2;
  let frame = 0;
  let done = false;
  // Images above the target keep arriving after the jump and push it up the
  // page, so hold it in place for a moment after landing — unless the visitor
  // starts scrolling, which means they have taken over.
  const settleFor = 900;
  let landedAt = 0;
  const stop = () => { done = true; };
  window.addEventListener('wheel', stop, { passive: true });
  window.addEventListener('touchstart', stop, { passive: true });
  window.addEventListener('keydown', stop);
  const step = (now: number) => {
    if (done) return;
    const el = document.getElementById(id);
    if (el) {
      const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      if (Math.abs(el.getBoundingClientRect().top - margin) > 1) {
        el.scrollIntoView({ behavior: 'instant', block: 'start' });
      }
      if (!landedAt) landedAt = now;
      const fontsPending = document.fonts?.status === 'loading';
      if (now - landedAt < settleFor || (fontsPending && now < deadline)) frame = requestAnimationFrame(step);
      return;
    }
    if (now < deadline) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => {
    done = true;
    cancelAnimationFrame(frame);
    window.removeEventListener('wheel', stop);
    window.removeEventListener('touchstart', stop);
    window.removeEventListener('keydown', stop);
  };
}

export default function ScrollRestoration() {
  const { key, hash, pathname } = useLocation();
  const navigationType = useNavigationType();

  const positions = useRef<Positions>(null!);
  if (positions.current === null) positions.current = loadPositions();

  const currentKey = useRef(key);
  const currentPath = useRef(pathname);
  const offset = useRef(0);
  const firstRender = useRef(true);

  // The live offset of whichever entry is on screen. Read on navigation, where
  // it is still the outgoing page's, and written back under that page's key.
  useEffect(() => {
    const onScroll = () => { offset.current = window.scrollY; };
    const park = () => {
      positions.current[currentKey.current] = offset.current;
      savePositions(positions.current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    // A reload or a tab close is the one exit that never runs the effect below.
    window.addEventListener('pagehide', park);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', park);
    };
  }, []);

  useEffect(() => {
    const hashId = hash ? decodeURIComponent(hash.slice(1)) : '';

    if (firstRender.current) {
      firstRender.current = false;
      currentKey.current = key;
      // A direct load of /#connect: the browser looked for the target before
      // React had rendered it, so do it now that it can be found.
      return hashId ? scrollToHash(hashId, false) : undefined;
    }

    positions.current[currentKey.current] = offset.current;
    currentKey.current = key;
    savePositions(positions.current);
    const samePage = pathname === currentPath.current;
    currentPath.current = pathname;

    // A plain `<a href="#…">` is the browser's own fragment navigation, and
    // the router hears it as a POP; so is back or forward between two places
    // on one page. The browser has already scrolled for both, and the entry
    // it made carries no router state, so its key is the shared 'default'.
    // Restoring "this entry's offset" here used to snap the page back to
    // wherever 'default' was last left: a title in the contents of
    // /poetry/obvious-culprits went nowhere, and so could any other plain
    // in-page link (a transmission's rail, the TSJ diagram, a footnote).
    if (navigationType === 'POP' && samePage) {
      offset.current = window.scrollY;
      return;
    }

    // A link to a section of a page goes to that section, not the top.
    if (hashId && navigationType !== 'POP') {
      const cancel = scrollToHash(hashId, true);
      return cancel;
    }

    const target = navigationType === 'POP' ? positions.current[key] ?? 0 : 0;

    if (target === 0) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      offset.current = 0;
      return;
    }

    let frame = 0;
    let done = false;
    const deadline = performance.now() + RESTORE_BUDGET_MS;

    // Someone who starts scrolling while we are waiting has said where they
    // want to be, and it is not our business to overrule them.
    const abandon = () => { done = true; };
    window.addEventListener('wheel', abandon, { passive: true });
    window.addEventListener('touchstart', abandon, { passive: true });
    window.addEventListener('keydown', abandon);

    const step = () => {
      if (done) return;
      if (maxScroll() >= target || performance.now() >= deadline) {
        window.scrollTo({ top: Math.min(target, maxScroll()), left: 0, behavior: 'instant' });
        offset.current = window.scrollY;
        return;
      }
      frame = requestAnimationFrame(step);
    };
    step();

    return () => {
      done = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('wheel', abandon);
      window.removeEventListener('touchstart', abandon);
      window.removeEventListener('keydown', abandon);
    };
  }, [key, hash, pathname, navigationType]);

  return null;
}
