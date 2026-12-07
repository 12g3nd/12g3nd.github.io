import { FONTS, PICTURES } from '../data/routeAssets';

/* Kept apart from the table it reads because that table is also imported by
 * the prerender plugin, in Node, where there is no document to touch. */

const asked = new Set<string>();

export function preloadRouteAssets(pathname: string) {
  if (typeof document === 'undefined') return;
  const hit = FONTS.find(([p]) => pathname === p || pathname.startsWith(`${p}/`));
  if (!hit || asked.has(hit[0])) return;
  asked.add(hit[0]);
  // Latin text, so only the latin subset of each face is fetched.
  if (document.fonts) for (const face of hit[1]) document.fonts.load(face, 'Aa').catch(() => {});
  for (const src of PICTURES[hit[0]]?.() ?? []) new Image().src = src;
}
