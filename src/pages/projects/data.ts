/* Every project on /projects, grouped by weight: the five that lead
 * (selected, headed Featured), everything else newest started first (index),
 * and the archived or older work (earlier), which stays open on purpose. Words are the author's; the
 * status words are plain facts (Live, Building, Paused, Code only, Private,
 * Internal, Retired). Awards and virality are not statuses: the numbers in
 * `metric` carry them.
 *
 * `started` is when the repo was created (or the work began, where there is no
 * public repo), set by hand because it orders the index and should not move.
 * `touched` is the last push as it stood when written; at build,
 * scripts/githubPlugin.ts reads the live date for every `repo` and the page
 * prefers that. A project with neither shows no date rather than a guess.
 *
 * Pictures: `shot` is a real capture (scripts/capture-previews.mjs); the drawn
 * ones also have a line drawing at /projects/trace/<key>.png
 * (scripts/make-traces.mjs), so a new drawn shot needs an entry there too.
 * `loop` is a screen recording (scripts/capture-loops.mjs) that plays over the
 * shot. Projects with no screen show an excerpt of their own README. */

export type Status = 'Live' | 'Building' | 'Paused' | 'Code only' | 'Private' | 'Internal' | 'Retired';
export type Tier = 'selected' | 'index' | 'earlier';
export type Kind = 'company' | 'product' | 'research' | 'tool' | 'work' | 'social' | 'site';

export type Link = { href: string; text: string };

export type Project = {
  key: string;
  tier: Tier;
  kind: Kind;
  name: string;
  status: Status;
  /** First sentence, or near it, of the author's own description. */
  summary: string;
  /** The rest of the description, as written. */
  body: string;
  stack: string[];
  links: Link[];
  /** 'YYYY-MM' */
  started?: string;
  touched?: string;
  with?: string[];
  /** FI99 / Sartorial, shown as a mark rather than a shelf. */
  under?: 'FI99' | 'Sartorial';
  /** The number the card wears. Where something outside the site can back
   *  it, `proof` is that source with a Wayback copy, saved and then opened to
   *  make sure it holds the page and not a bot check, as /poetry's are. A
   *  number with no public page says so in `aside` rather than linking a page
   *  that does not show it. */
  metric?: {
    value: string;
    label: string;
    note?: string;
    proof?: { href: string; text: string; archived: string }[];
    aside?: string;
  };
  /** 'owner/name' on GitHub, for the last-push date read at build. */
  repo?: string;
  shot?: string;
  /** Tall shots (the lens) are portrait, the rest 2:1 captures. */
  tall?: boolean;
  loop?: string;
  /** A second real picture, shown once the project is open. */
  /** What the shot shows, where it is not a screen of the project. */
  shotAlt?: string;
  extra?: { src: string; caption: string };
  /** A real excerpt for work with no interface to photograph. */
  artefact?: { kind: 'shell' | 'tree'; lines: string[]; caption: string };
  children?: string[];
};

const P: Project[] = [
  {
    key: 'waive', tier: 'selected', kind: 'product', name: 'Waive', status: 'Live',
    summary: 'Waive turns an intimidating government notice into a clear path forward before your deadline.',
    body: 'Upload the letter, get your real deadline and the remedy the law already wrote for you. The hard line: AI only reads and translates, while tested code computes every date, routes the remedy, and cites a real statute, so the model can never invent anything that costs you. Placed 2nd of 52 teams at STEMINATE Hacks 2026.',
    stack: ['Next.js', 'TypeScript', 'Vitest', 'Ollama', 'Tailwind CSS', 'Vercel'],
    links: [
      { href: 'https://waivelegal.vercel.app/', text: 'Visit live' },
      { href: 'https://github.com/12g3nd/Waive', text: 'Repo' },
      { href: 'https://devpost.com/software/waive', text: 'Devpost' },
    ],
    started: '2026-06', touched: '2026-06',
    with: ['Skyler Xiao', 'Aryan Thakur', 'Adam Zaidan'],
    metric: {
      value: '2nd', label: 'of 52 teams', note: 'STEMINATE Hacks 2026, 276 participants',
      proof: [
        { href: 'https://devpost.com/software/waive', text: 'Devpost', archived: 'https://web.archive.org/web/20261206100854/https://devpost.com/software/waive' },
        { href: 'https://steminate-hacks-2026.devpost.com/project-gallery', text: 'All 52 entries', archived: 'https://web.archive.org/web/20261206100901/https://steminate-hacks-2026.devpost.com/project-gallery' },
      ],
    },
    repo: '12g3nd/Waive',
    shot: '/projects/waive.jpg',
    extra: { src: '/Waive.jpg', caption: 'The same page in dark mode' },
  },
  {
    key: 'fi99', tier: 'selected', kind: 'company', name: 'FI99 Inc.', status: 'Live',
    summary: 'Co-founded an incorporated studio, and built fi99.ca end-to-end.',
    body: "fi99.ca has a real-time Three.js/WebGL rocket centrepiece converted from a raw OBJ into an optimised wireframe GLB, with cursor-tracking, scroll-driven motion, and particle systems. Omar and Lars ship their own work there too: Watt's Left and the Junior Mining Analyst Workbench are theirs, not mine.",
    stack: ['Astro', 'TypeScript', 'Three.js (WebGL)', 'Tailwind CSS', 'GSAP', 'Lenis'],
    links: [
      { href: 'https://fi99.ca', text: 'Visit live' },
      { href: 'https://fi99.ca/team/', text: 'The team' },
      { href: 'https://github.com/FI99-Inc', text: 'Org' },
    ],
    started: '2026-07', touched: '2026-10',
    with: ['Omar Badawy', 'Lars Fransen-Molino'],
    metric: { value: '4', label: 'projects shipped under it', note: 'incorporated Jul 2026' },
    shot: '/projects/fi99.jpg', loop: '/projects/fi99.webm',
    children: ['write', 'verdant', 'fallow', 'ploton'],
  },
  {
    key: 'write', tier: 'selected', kind: 'product', name: 'WR!TE', status: 'Live', under: 'FI99',
    summary: 'A local-first editor for poems and short stories with the craft tools built in.',
    body: 'Live syllable counts, scansion against a target meter, rhyme-scheme detection, form templates, and version snapshots. The CMU pronouncing dictionary ships with the app, everything lives in IndexedDB, and nothing is sent anywhere.',
    repo: 'FI99-Inc/write',
    stack: ['TypeScript', 'IndexedDB', 'CMU Dict', 'Offline-first'],
    links: [
      { href: 'https://write.fi99.ca', text: 'Visit live' },
      { href: 'https://github.com/FI99-Inc/write', text: 'Repo' },
    ],
    started: '2026-07', touched: '2026-11',
    shot: '/projects/write.jpg',
  },
  {
    key: 'verdant', tier: 'selected', kind: 'research', name: 'VERDANT', status: 'Paused', under: 'FI99',
    summary: 'A falsifiable recommendation engine for sparse, subjective preferences, grown out of a problem we hit in Fallow.',
    body: 'v0.8 completed its preregistered confirmation experiment: cardinal scoring beat the historical formulation across all eleven simulated worlds, but the full policy failed six of the eleven confirmation screens, and the held-out audit was deliberately not run. Paused rather than quietly shipped. A system that cannot reject itself is not much of an experiment.',
    stack: ['Recommender systems', 'Preregistration', 'Simulation'],
    links: [{ href: 'https://fi99.ca/research/verdant/', text: 'Read the research' }],
    started: '2026-08',
    shot: '/projects/verdant.jpg',
  },
  {
    key: 'toronto', tier: 'selected', kind: 'site', name: 'Toronto by SJ and MK', status: 'Live',
    summary: 'A place book and night map of Toronto, kept by two roommates.',
    body: "The bookshop on Bloor, the corner a photo only makes sense on. Either of us can add a place; a place holds many visits, and when we remember the same night differently there's room for both accounts. Drafts and private notes stay between us until both of us publish.",
    stack: ['Python', 'JavaScript', 'SQLite'],
    links: [
      { href: 'https://toronto.jarabana.com', text: 'Open the map' },
      { href: 'https://toronto.jarabana.com/book', text: 'Read the place book' },
    ],
    with: ['Mohid Khan'],
    shot: '/projects/toronto.jpg', loop: '/projects/toronto.webm',
    extra: { src: '/projects/toronto-book.jpg', caption: 'The place book' },
  },

  /* Everything else, newest started first; undated at the end of the run. */
  {
    key: 'aubade', tier: 'index', kind: 'tool', name: 'Aubade', status: 'Building',
    summary: 'A finite, personal morning edition for iPhone: obligations first, then a small edit of the world and something curious to enjoy.',
    body: "Private analysis stays on the device, and it only says you're caught up when every source actually answered. Built from Windows, with the Swift core tested on a hosted macOS runner.",
    repo: '12g3nd/aubade',
    stack: ['Swift', 'iOS', 'GitHub Actions'],
    links: [{ href: 'https://github.com/12g3nd/aubade', text: 'Repo' }],
    started: '2026-09', touched: '2026-09',
    artefact: {
      kind: 'shell',
      caption: 'From the README: a rule the tests hold in place',
      lines: [
        '$ cd core && swift test',
        '',
        'An edition may only say you are caught up',
        'when every source actually answered.',
      ],
    },
  },
  {
    key: 'trace', tier: 'index', kind: 'tool', name: 'Trace', status: 'Code only',
    summary: 'A personal TODO.txt replacement for Windows 11.',
    body: 'The zero-friction feel of typing a line into a text file, with local SQLite storage, priority tags and a global summon hotkey. Its Orbit Sidecar sits in the taskbar with app launchers, a media bay and a system-load readout.',
    repo: '12g3nd/trace',
    stack: ['Svelte', 'TypeScript', 'Rust', 'Tauri'],
    links: [{ href: 'https://github.com/12g3nd/trace', text: 'Repo' }],
    started: '2026-08', touched: '2026-11',
    artefact: {
      kind: 'shell',
      caption: 'From the README: Win+Shift+T, type, Enter',
      lines: [
        'Message X about RC tomorrow ~ rc **',
        '',
        'task      everything before ~',
        'due       tomorrow',
        'context   rc',
        'priority  **',
      ],
    },
    shot: '/projects/trace.jpg', tall: true,
    extra: { src: '/projects/trace-sidecar.jpg', caption: 'The Orbit Sidecar in the taskbar' },
  },
  {
    key: 'lacquer', tier: 'index', kind: 'tool', name: 'lacquer', status: 'Code only',
    summary: 'A fork of pear-devs/pear-desktop, rebuilt as a personal version of Pear tuned to my own machine and theme.',
    body: 'The heavy lifting is upstream; what is mine is the layer on top.',
    repo: '12g3nd/lacquer',
    stack: ['TypeScript', 'JavaScript', 'CSS'],
    links: [
      { href: 'https://github.com/12g3nd/lacquer', text: 'My fork' },
      { href: 'https://github.com/pear-devs/pear-desktop', text: 'Upstream' },
    ],
    started: '2026-08', touched: '2026-09',
    shot: '/projects/lacquer.jpg', shotAlt: 'lacquer full screen, playing Reckoner by Radiohead',
  },
  {
    key: 'fallow', tier: 'index', kind: 'product', name: 'Fallow', status: 'Building', under: 'FI99',
    summary: "Thirteen questions about how your brain actually works, and Fallow matches you to five activities you'd never have thought to search for.",
    body: 'Not about what you already like. An advanced hobby finder for the bored and bold.',
    repo: 'FI99-Inc/fallow',
    stack: ['JavaScript', 'Python', 'PostgreSQL'],
    links: [
      { href: 'https://fallow.fi99.ca', text: 'Visit live' },
      { href: 'https://github.com/FI99-Inc/fallow', text: 'Repo' },
    ],
    started: '2026-08', touched: '2026-08',
    shot: '/projects/fallow.jpg',
  },
  {
    key: 'courtiq', tier: 'index', kind: 'product', name: 'CourtIQ', status: 'Live',
    summary: 'CourtIQ imports your Sleeper NBA league and re-scores it under a different rulebook.',
    body: 'The same player can sit 69th in a category league and 5th in a points league, and CourtIQ shows you the free-throw volume and percentage drag that explain why.',
    repo: '12g3nd/CourtIQ',
    stack: ['TypeScript', 'Next.js', 'Sleeper API', 'Vercel'],
    links: [
      { href: 'https://fantasy-agent-kappa.vercel.app', text: 'Visit live' },
      { href: 'https://github.com/skiller99668/FantasyAgent', text: 'Source repo' },
      { href: 'https://github.com/12g3nd/CourtIQ', text: 'My fork' },
    ],
    started: '2026-08', touched: '2026-08',
    with: ['Skyler Xiao', 'Aryan Thakur', 'Adam Zaidan'],
    shot: '/projects/courtiq.jpg',
  },
  {
    key: 'sartorial', tier: 'index', kind: 'work', name: 'Sartorial Wealth', status: 'Internal', under: 'Sartorial',
    summary: "Where I work as a Research Associate, and build the firm's own tools for the portfolio managers and the CEO.",
    body: 'AI-assisted and agentic development does a lot of the lifting. What they do stays in-house; Sartorial Suite (a set of research tools for the team) and Dual Basis are about as much as I can say.',
    stack: ['Python', 'SQL', 'FactSet', 'Agentic coding'],
    links: [],
    started: '2026-05',
    shot: '/projects/sartorial.jpg', shotAlt: 'The Sartorial Wealth logo',
    extra: { src: '/projects/sartorial-icon.png', caption: 'The icon' },
  },
  {
    key: 'ploton', tier: 'index', kind: 'product', name: 'PlotON', status: 'Building', under: 'FI99',
    summary: "Explore cities across Ontario on an interactive map, weight what matters to you, and compare them side by side.",
    body: "A project I'd been thinking about since Grade 8. Data is still incomplete. The repo is private now.",
    stack: ['Next.js', 'Leaflet', 'Vercel'],
    links: [{ href: 'https://ploton-zeta.vercel.app/', text: 'Visit live' }],
    started: '2026-05',
    with: ['Omar Badawy'],
    shot: '/PlotONPreview.png',
  },
  {
    key: 'personal-atlas', tier: 'index', kind: 'tool', name: 'Personal Atlas', status: 'Private',
    summary: 'A private, offline Windows notebook laid out like a board game.',
    body: 'Life areas are territories on a cream board, pages are tokens, connections are routes. Version history, daily backups, quick capture from anywhere, and no telemetry, account, sync or AI.',
    stack: ['TypeScript', 'Rust', 'Tauri', 'SQLite'],
    links: [],
  },
  {
    key: 'oikist', tier: 'index', kind: 'tool', name: 'oikist', status: 'Building',
    summary: 'An agent-native development environment for Windows, where coding agents are first-class objects rather than processes inside terminal panes.',
    body: 'Every status says how it is known instead of guessing. The first build taught enough that it is starting again from a clean product brief.',
    stack: ['TypeScript', 'Rust', 'Tauri'],
    links: [],
  },

  /* Archived or older, the strongest first: open, never folded. */
  {
    key: 'krine', tier: 'earlier', kind: 'site', name: 'Krine', status: 'Retired',
    summary: 'Founded and solely developed a platform for anonymous messages, from the technical stack to the community guidelines.',
    body: 'Krine is permanently retired as Krine / Closed Network; krine.ca remains online as a read-only static archive with no accounts, posting, likes, reports, or new comments.',
    repo: '12g3nd/Krine',
    stack: ['Python', 'Django', 'PostgreSQL', 'Redis', 'Hugging Face', 'Docker', 'AWS S3'],
    links: [
      { href: 'https://krine.ca/', text: 'Read-only site' },
      { href: 'https://github.com/12g3nd/Krine', text: 'Repo' },
    ],
    started: '2026-01', touched: '2026-09',
    metric: {
      value: '83', label: 'public entries preserved', note: 'final archive',
      proof: [{ href: 'https://krine.ca/', text: 'The archive', archived: 'https://web.archive.org/web/20261206100928/https://krine.ca/' }],
    },
    shot: '/projects/krine.jpg',
  },
  {
    key: 'snapchat', tier: 'earlier', kind: 'social', name: 'VOTE SRIHITH Snapchat filter', status: 'Live',
    summary: 'Made for whenever I ran for a position, as an easy way for people to share my campaign.',
    body: 'It went viral somewhere else in the world. Thought it was funny and creative. (The person in the image is not me.)',
    stack: ['Lens Studio', 'AR'],
    links: [{ href: 'https://www.snapchat.com/lens/5f0f516178844f8a8980e5abb0d93ad0', text: 'View lens' }],
    metric: {
      value: '198K', label: 'lens plays', note: 'as of 4.6.26',
      proof: [{ href: 'https://www.snapchat.com/lens/5f0f516178844f8a8980e5abb0d93ad0', text: 'The lens', archived: 'https://web.archive.org/web/20261206101022/https://www.snapchat.com/lens/5f0f516178844f8a8980e5abb0d93ad0' }],
      aside: "The count is from Snapchat's insights; the public page does not show it.",
    },
    shot: '/filter.png', tall: true,
  },
  {
    key: 'linguascape', tier: 'earlier', kind: 'product', name: 'LinguaScape', status: 'Live',
    summary: 'A language learning app for practising real-world speaking through unscripted conversations with diverse AI personas.',
    body: '',
    repo: '12g3nd/LinguaScape',
    stack: ['React', 'TypeScript'],
    links: [
      { href: 'https://www.jarabana.com/LinguaScape/', text: 'Visit live' },
      { href: 'https://github.com/12g3nd/LinguaScape', text: 'Repo' },
    ],
    started: '2026-05', touched: '2026-06',
    shot: '/LinguaPreview.png',
  },
  {
    key: 'stillwell', tier: 'earlier', kind: 'tool', name: 'Stillwell', status: 'Code only',
    summary: 'An offline Windows photo editor with editable layers and local version history.',
    body: 'Filters, clone and spot-heal, painting and liquify, TIFF, SVG and PSD import, print sizing, borders and PDF export. Originals stay untouched, and the running app blocks every network request.',
    repo: '12g3nd/stillwell',
    stack: ['TypeScript', 'Electron', 'Windows'],
    links: [{ href: 'https://github.com/12g3nd/stillwell', text: 'Repo' }],
    started: '2026-10', touched: '2026-10',
    artefact: {
      kind: 'shell',
      caption: 'From the README',
      lines: [
        '$ npm ci',
        '$ npm start',
        '',
        '# The running application uses bundled',
        '# files and blocks network requests.',
      ],
    },
  },
  {
    key: 'ai-rule-miner', tier: 'earlier', kind: 'tool', name: 'ai-rule-miner', status: 'Code only',
    summary: 'Mines your AI chat history for the places you corrected the model, so the same mistake stops coming back.',
    body: 'Covers Claude, Codex, Cursor and Windsurf. Scores each correction by recency, and emits a standing rule set or updates an MCP server. Ships as two CLIs: the miner and the server.',
    repo: '12g3nd/ai-rule-miner',
    stack: ['Python', 'MCP', 'CLI'],
    links: [{ href: 'https://github.com/12g3nd/ai-rule-miner', text: 'Repo' }],
    started: '2026-08', touched: '2026-08',
    artefact: {
      kind: 'shell',
      caption: 'From the README',
      lines: [
        '$ pip install -e .',
        '$ ai-rule-miner',
        '$ ai-rule-miner --add-stopword "foo"',
        '',
        '# the MCP server',
        'rules://global',
        'analyze_recent_corrections(project_name)',
        'add_pattern(pattern, weight, tag)',
      ],
    },
  },
  {
    key: 'drift', tier: 'earlier', kind: 'tool', name: 'drift', status: 'Code only',
    summary: 'A Chrome extension that replaces the new tab page with a living, procedurally generated landscape made from simple shapes.',
    body: '',
    repo: '12g3nd/drift',
    stack: ['JavaScript', 'HTML'],
    links: [{ href: 'https://github.com/12g3nd/drift', text: 'Repo' }],
    started: '2026-03', touched: '2026-03',
    shot: '/DriftPreview.png',
  },
  {
    key: 'clearwater', tier: 'earlier', kind: 'tool', name: 'The Clearwater Forge', status: 'Code only',
    summary: 'A portfolio backtester: custom stock portfolios against benchmarks, with CAGR, Sharpe ratios and max drawdowns.',
    body: '',
    repo: '12g3nd/TheClearwaterForge',
    stack: ['Streamlit', 'React'],
    links: [{ href: 'https://github.com/12g3nd/TheClearwaterForge', text: 'Repo' }],
    started: '2026-05', touched: '2026-05',
    artefact: {
      kind: 'shell',
      caption: 'From the README',
      lines: [
        '$ pip install -r requirements.txt',
        '$ streamlit run app.py',
      ],
    },
  },
  {
    key: 'frame-loop', tier: 'earlier', kind: 'tool', name: 'frame-loop', status: 'Code only',
    summary: 'A Manifest V3 Chrome extension that loops any HTML5 video between two frame-accurate points.',
    body: 'Built to work where most loopers give up, including players that hide the video element inside a shadow DOM ordinary extensions cannot reach.',
    repo: '12g3nd/frame-loop',
    stack: ['JavaScript', 'Chrome MV3', 'Shadow DOM'],
    links: [{ href: 'https://github.com/12g3nd/frame-loop', text: 'Repo' }],
    started: '2026-08', touched: '2026-08',
    artefact: {
      kind: 'shell',
      caption: 'Keyboard shortcuts, from the README',
      lines: [
        '[   Set A at current frame',
        ']   Set B at current frame',
        '\\   Toggle loop',
        ',   Step back one frame',
        '.   Step forward one frame',
      ],
    },
  },
  {
    key: 'reddit', tier: 'earlier', kind: 'tool', name: 'Reddit Video Opener', status: 'Code only',
    summary: "A Chrome extension for opening Reddit videos in a new tab, which Reddit won't let you do.",
    body: "It uses the fallback stream in each post's .json. No audio yet.",
    repo: '12g3nd/Reddit-Video-Opener',
    stack: ['JavaScript', 'Chrome'],
    links: [{ href: 'https://github.com/12g3nd/Reddit-Video-Opener', text: 'Repo' }],
    started: '2024-06', touched: '2026-05',
  },
  {
    key: 'spring-break', tier: 'earlier', kind: 'site', name: 'Spring Break Project', status: 'Retired',
    summary: 'When I first became a teenager I made a website where I wrote some articles every Spring Break.',
    body: 'Kind of full circle to this website if you think about it. Please do not flame me for my corniness back then.',
    stack: ['Google Sites'],
    links: [{ href: 'https://sites.google.com/view/springbreakproject/', text: 'View live' }],
    shot: '/SBPPreview.png',
  },
];

export const PROJECTS = P;
export const byKey = Object.fromEntries(P.map((p) => [p.key, p])) as Record<string, Project>;
export const tier = (t: Tier) => P.filter((p) => p.tier === t);

/* Only relations that are true. The page draws a line for each. */
export const RELATIONS: { from: string; to: string; why: string }[] = [
  { from: 'fi99', to: 'write', why: 'shipped under FI99' },
  { from: 'fi99', to: 'verdant', why: 'shipped under FI99' },
  { from: 'fi99', to: 'fallow', why: 'shipped under FI99' },
  { from: 'fi99', to: 'ploton', why: 'shipped under FI99' },
  { from: 'fallow', to: 'verdant', why: 'VERDANT grew out of a problem in Fallow' },
  { from: 'waive', to: 'courtiq', why: 'same team: Skyler, Aryan, Adam' },
];

/** Every stack item and every collaborator, with the projects they are in,
 *  most used first, then by name. */
function tally(of: (p: Project) => string[] | undefined) {
  const m = new Map<string, string[]>();
  for (const p of P) for (const v of of(p) ?? []) m.set(v, [...(m.get(v) ?? []), p.key]);
  return [...m].map(([name, keys]) => ({ name, keys })).sort((a, b) => b.keys.length - a.keys.length || a.name.localeCompare(b.name));
}
export const STACK = tally((p) => p.stack);
export const PEOPLE = tally((p) => p.with);

/** The relations that touch a project, phrased from its side. */
export function relationsOf(key: string) {
  return RELATIONS.filter((r) => r.from === key || r.to === key).map((r) => ({ other: r.from === key ? r.to : r.from, why: r.why }));
}

export const joinNames = (n: string[]) => (n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0]);
export const firstNames = (p: Project) => (p.with ? joinNames(p.with.map((n) => n.split(' ')[0])) : undefined);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const month = (ym?: string) => {
  if (!ym) return undefined;
  const [y, m] = ym.split('-');
  return `${MONTHS[Number(m) - 1]} ${y}`;
};
