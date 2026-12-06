// When each project on /projects was last pushed to, read from GitHub at build.
//
// Same shape as letterboxdPlugin.ts: the date is baked in before deploy and
// handed to the page through a virtual module, so it is as fresh as the last
// build, which the nightly rebuild keeps to within a day. The page says "last
// commit <month>", never "active", so a day's lag is never a false claim.
//
// The repos come from the `repo` field in src/pages/projects/data.ts, which
// is plain data with no React in it for exactly this reason (prerenderPlugin
// reads src/data/poems.ts the same way).
//
// A failed fetch must not fail the build, and must not blank a date that was
// known yesterday: each repo falls back to its entry in the committed cache,
// and a repo in neither keeps the date written in data.ts. Dev servers read
// the cache only, so restarting one does not spend the API's hourly allowance
// (60 an hour without a token; CI passes its GITHUB_TOKEN for more).

import type { Plugin } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PROJECTS } from '../src/pages/projects/data';

const VIRTUAL_ID = 'virtual:github';
const RESOLVED_ID = '\0' + VIRTUAL_ID;
const CACHE_FILE = path.resolve('scripts', 'github.cache.json');

/** 'owner/name' -> 'YYYY-MM' of the last push. */
export type Pushed = Record<string, string>;

async function readCache(): Promise<Pushed> {
  try {
    return JSON.parse(await readFile(CACHE_FILE, 'utf8'));
  } catch {
    return {};
  }
}

async function fetchPushed(repo: string): Promise<string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'jarabana.com build (githubPlugin)',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/repos/${repo}`, { headers, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { pushed_at } = (await res.json()) as { pushed_at?: string };
  if (!pushed_at) throw new Error('no pushed_at');
  return pushed_at.slice(0, 7);
}

async function load(live: boolean): Promise<Pushed> {
  const cache = await readCache();
  if (!live) return cache;

  const repos = PROJECTS.flatMap((p) => (p.repo ? [p.repo] : []));
  const out: Pushed = {};
  const failed: string[] = [];
  await Promise.all(
    repos.map(async (repo) => {
      try {
        out[repo] = await fetchPushed(repo);
      } catch (err) {
        failed.push(`${repo} (${err instanceof Error ? err.message : String(err)})`);
        if (cache[repo]) out[repo] = cache[repo];
      }
    }),
  );

  if (failed.length) console.warn(`[github] ${failed.length} repo(s) fell back to the cache: ${failed.join(', ')}`);
  if (failed.length < repos.length) {
    const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
    await writeFile(CACHE_FILE, JSON.stringify(sorted, null, 2) + '\n', 'utf8');
    console.log(`[github] last push for ${repos.length - failed.length} of ${repos.length} repos`);
  }
  return out;
}

export default function githubPlugin(): Plugin {
  let pushed: Pushed = {};
  let live = false;

  return {
    name: 'sjsys-github',

    configResolved(config) {
      live = config.command === 'build';
    },

    async buildStart() {
      pushed = await load(live);
    },

    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },

    load(id) {
      if (id !== RESOLVED_ID) return null;
      return `export const pushed = ${JSON.stringify(pushed)};`;
    },
  };
}
