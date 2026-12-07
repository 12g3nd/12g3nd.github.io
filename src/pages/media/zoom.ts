import { useEffect, useRef } from 'react';

/* Rest the pointer on a shelf and the case glides in on it; move off the case and it glides back out.
 *
 * The bays are 3D and catch no pointer events of their own, so which bay the
 * pointer is on is worked out from the bays' resting rectangles, measured
 * once while the case is unzoomed. The pointer is mapped back through the
 * current zoom before it is tested, and the zoom never moves a bay further
 * than its own growth, so the pointer that chose a bay stays on that bay
 * after the zoom lands. Without that the case would chase the pointer from
 * shelf to shelf. Off for touch and for reduced motion.
 *
 * The glide is a plain CSS transition on the scene. A view transition was
 * tried and measured: capturing the 3D case cost up to 200ms per glide on a
 * slowed CPU, where the transition dropped no frames.
 *
 * Even so, a glide re-draws all ~160 planes of the case at a new scale, and
 * where Firefox renders without the GPU that measured 250-530ms stalls on
 * every glide, and 50-200ms at the start of one even with it. So each glide
 * in is timed, and a machine that stutters through one gets the case held
 * still for the rest of the visit: the zoom is a nicety, a shelf that lurches
 * under the pointer is a bug. */

const DWELL = 260;
const LEAVE = 420;
const MAX = 1.55;
/* A glide that holds up a frame this long, or three frames past JANK, is a
   glide this machine cannot draw. Module scope: it lasts the visit, across
   leaving /media and coming back, and resets on a reload. */
const STALL = 120;
const JANK = 50;
let tooSlow = false;
/** Whether a glide here has already stuttered. The lifted book (Bookcase.tsx)
 *  reads it too: on a machine like that it appears at once rather than
 *  costing a dozen slow frames to grow. */
export const caseIsSlow = () => tooSlow;

type Rect = { x: number; y: number; w: number; h: number };
type View = { s: number; ox: number; oy: number; dx: number; dy: number };
const REST: View = { s: 1, ox: 0, oy: 0, dx: 0, dy: 0 };

/** Returns the refs for the room (where the pointer is watched) and the
 * scene (what is zoomed). */
export function useShelfZoom(on: boolean) {
  const room = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const state = useRef({ rects: [] as Rect[], view: REST, at: -1, pending: -1, timer: 0, left: 0, top: 0 });

  useEffect(() => {
    const r = room.current, sc = scene.current;
    if (!r || !sc) return;
    const st = state.current;
    const apply = (v: View) => {
      st.view = v;
      sc.style.transformOrigin = `${v.ox}px ${v.oy}px`;
      sc.style.transform = v.s === 1 ? '' : `translate(${v.dx}px, ${v.dy}px) scale(${v.s})`;
    };
    const reset = () => { clearTimeout(st.timer); st.at = -1; st.pending = -1; apply(REST); };
    const still = window.matchMedia('(pointer: coarse), (prefers-reduced-motion: reduce)').matches;
    if (!on || still || tooSlow) { reset(); return; }

    /* Resting rectangles, relative to the scene's own box. */
    const measure = () => {
      const was = st.view;
      /* measured at rest, not partway through a glide */
      sc.style.transition = 'none';
      sc.style.transform = '';
      const base = sc.getBoundingClientRect();
      const home = r.getBoundingClientRect();
      st.left = base.left - home.left; st.top = base.top - home.top;
      st.rects = [...sc.querySelectorAll<HTMLElement>('.s3-bay')].map((b) => {
        const q = b.getBoundingClientRect();
        return { x: q.left - base.left, y: q.top - base.top, w: q.width, h: q.height };
      });
      apply(was);
      void sc.offsetWidth;
      sc.style.transition = '';
    };
    measure();

    let watch = 0;
    const timeGlide = () => {
      cancelAnimationFrame(watch);
      let last = performance.now(), slow = 0;
      const end = last + 700;
      const tick = (t: number) => {
        const gap = t - last;
        last = t;
        if (gap > JANK) slow++;
        if (gap > STALL || slow >= 3) {
          tooSlow = true;
          stop();
          return;
        }
        if (t < end) watch = requestAnimationFrame(tick);
      };
      watch = requestAnimationFrame(tick);
    };

    const zoomTo = (i: number) => {
      st.at = i;
      if (i < 0) return apply(REST);
      const b = st.rects[i];
      /* The sticky nav covers the top of the window, so the shelf is centred
         in what is left below it; centred on the window, the top shelf slid
         up under the nav. */
      const top = Math.max(0, document.querySelector('.brutalist-nav')?.getBoundingClientRect().bottom ?? 0);
      const room = window.innerHeight - top;
      const s = Math.min(MAX, (window.innerWidth * 0.92) / b.w, (room * 0.8) / b.h);
      if (s <= 1.02) return apply(REST);
      const ox = b.x + b.w / 2, oy = b.y + b.h / 2;
      const box = r.getBoundingClientRect();
      const sceneLeft = box.left + st.left, sceneTop = box.top + st.top;
      /* Toward the middle of the window, but never further than the bay grew. */
      const clamp = (v: number, lim: number) => Math.max(-lim, Math.min(lim, v));
      const dx = clamp(window.innerWidth / 2 - (sceneLeft + ox), ((s - 1) * b.w) / 2);
      const dy = clamp(top + room / 2 - (sceneTop + oy), ((s - 1) * b.h) / 2);
      apply({ s, ox, oy, dx, dy });
      timeGlide();
    };

    const bayAt = (e: PointerEvent) => {
      const base = r.getBoundingClientRect();
      const v = st.view;
      /* The pointer in the scene's resting coordinates. */
      const px = e.clientX - base.left - st.left, py = e.clientY - base.top - st.top;
      const x = v.ox + (px - v.ox - v.dx) / v.s, y = v.oy + (py - v.oy - v.dy) / v.s;
      return st.rects.findIndex((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const i = bayAt(e);
      if (i === st.pending) return;
      st.pending = i;
      clearTimeout(st.timer);
      if (i === st.at) return;
      st.timer = window.setTimeout(() => zoomTo(i), i < 0 ? LEAVE : DWELL);
    };
    const leave = () => { clearTimeout(st.timer); st.pending = -1; st.timer = window.setTimeout(() => zoomTo(-1), LEAVE); };
    const resize = () => { reset(); measure(); };

    function stop() {
      cancelAnimationFrame(watch);
      r!.removeEventListener('pointermove', move);
      r!.removeEventListener('pointerleave', leave);
      window.removeEventListener('resize', resize);
      reset();
    }

    r.addEventListener('pointermove', move);
    r.addEventListener('pointerleave', leave);
    window.addEventListener('resize', resize);
    return stop;
  }, [on]);
  return { room, scene };
}
