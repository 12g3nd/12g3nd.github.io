/* The coastline, fetched when a section that draws it mounts. It is ~110 KB
 * and the pages are eagerly imported (see App.tsx), so a static import here
 * would put it in front of every visitor on every route. Until it arrives, a
 * map reserves its box and carries data-pending, which the screenshot harness
 * waits on. */
import { useEffect, useState } from 'react';
import type { Fit } from '../../utils/equalEarth';

export type World = { width: number; height: number; fit: Fit; land: string };

let cache: World | null = null;
let loading: Promise<World> | null = null;
const load = () =>
  (loading ??= import('../../data/worldMap').then((m) => {
    cache = { width: m.WORLD_WIDTH, height: m.WORLD_HEIGHT, fit: m.WORLD_FIT, land: m.WORLD_LAND };
    return cache;
  }));

export function useWorld() {
  const [world, setWorld] = useState(cache);
  useEffect(() => {
    if (world) return;
    let live = true;
    void load().then((w) => { if (live) setWorld(w); });
    return () => { live = false; };
  }, [world]);
  return world;
}
