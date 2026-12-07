/* business.xlsx as data: every sheet, cell, picture and comment, and no
 * React. A cell's `f` is what the formula bar shows: where the claim comes
 * from, never decoration, so a reference has to point at the cell that really
 * holds it (the row numbers below are counted, not decorative; move a row and
 * check the references that land on it). Sizes are rem, so the pictures can be
 * placed with the same arithmetic as the grid. */

import { CONTACT, COVERAGE, DESK, DOORS, ME, RECORD, ROLES, TOOLS } from './data';
import { deere as deereModel } from './models/deere';
import { genius as geniusModel } from './models/genius';

export type SheetId = 'overview' | 'coverage' | 'deere' | 'genius' | 'roles' | 'record' | 'desk' | 'elsewhere';


export type Cell = {
  r: number; c: number; span?: number;
  v: string | number;
  f?: string;
  cls?: string;
  /** Outside link, or a path on this site. */
  href?: string;
  /** Jumps to another sheet. */
  tab?: SheetId;
  /** A cell comment: the red corner, read on hover or selection. */
  note?: string;
  /** The comment is a slot the user has not filled yet. */
  slot?: boolean;
  /** A logo set in the cell; `dark` puts it on ink for marks drawn in white. */
  logo?: { key: string; dark?: boolean };
  /** The number behind a formatted `v`, for the status bar's Sum and Average. */
  n?: number;
  /** A data bar, 0 to 1, as conditional formatting draws one. */
  bar?: number;
  /** A sparkline of these values, drawn across the cell. */
  spark?: number[];
};

export type Pic =
  | { kind: 'shot'; r: number; c: number; w: number; src: string; alt: string; caption: string; href?: string }
  | { kind: 'text'; r: number; c: number; w: number; title: string; sub: string; caption: string; href: string }
  | { kind: 'chart'; r: number; c: number; w: number; caption: string; bars: { label: string; n: number }[] };

export type Sheet = {
  id: SheetId; name: string;
  cols: number[];
  rows: number;
  heights?: Record<number, number>;
  cells: Cell[];
  pics: Pic[];
  /** Where the cursor lands when the sheet opens. */
  start: [number, number];
};

export const ROW_H = 1.85;
export const HEAD_H = 1.75;
export const GUTTER = 2.6;

const [deere, varsity, genius] = COVERAGE;
const mail = `mailto:${CONTACT.email}`;
const hl = (href: string, label?: string) => `=HYPERLINK("${href}"${label ? `,"${label}"` : ''})`;

/* ── Overview: the twenty-second read ─────────────────────────────────── */
const overview: Sheet = {
  id: 'overview', name: 'Overview', start: [7, 0],
  cols: [19, 14.5, 7.5, 7, 8.5, 8.5, 8.5, 8.5], rows: 22, heights: { 1: 5 },
  cells: [
    { r: 1, c: 0, span: 5, v: ME.name, cls: 'name' },
    ...ME.now.map((n, i) => [
      { r: 2 + i, c: 0, v: n.what, f: `=Roles!A${[5, 10, 20][i]}`, cls: 'b' },
      { r: 2 + i, c: 1, v: n.where, f: `=Roles!A${[4, 9, 19][i]}`, ...(n.where === 'FI99 Inc.' ? { href: 'https://fi99.ca', f: hl('https://fi99.ca', 'FI99 Inc.') } : {}) },
      { r: 2 + i, c: 2, v: n.since.replace('expected ', ''), f: i === 2 ? '=DATE(2029,5,1)   expected' : `=DATE(2026,${i === 0 ? 9 : 7},1)`, cls: 'num' },
    ] as Cell[]).flat(),
    { r: 6, c: 0, v: 'Write-up', cls: 'hd' }, { r: 6, c: 1, v: 'Where', cls: 'hd' }, { r: 6, c: 2, v: 'Date', cls: 'hd num' }, { r: 6, c: 3, v: 'Link', cls: 'hd' },
    ...COVERAGE.flatMap((p, i) => [
      { r: 7 + i, c: 0, v: p.title, f: hl(p.links[0].href, p.title), cls: 'b', href: p.links[0].href },
      { r: 7 + i, c: 1, v: p.where, f: `=Coverage!B${5 + i * 6}` },
      { r: 7 + i, c: 2, v: p.date, f: p.date, cls: 'num' },
      { r: 7 + i, c: 3, v: p.links[0].label, f: hl(p.links[0].href), href: p.links[0].href },
    ] as Cell[]),
    { r: 10, c: 0, v: 'Published', cls: 'tot' }, { r: 10, c: 1, v: '', cls: 'tot' }, { r: 10, c: 2, v: '', cls: 'tot' },
    { r: 10, c: 3, v: 3, f: '=COUNTA(A7:A9)', cls: 'num tot' },
    { r: 12, c: 0, v: 'Résumé (PDF)', f: hl(CONTACT.resume), cls: 'cta', href: CONTACT.resume },
    { r: 12, c: 1, v: 'LinkedIn', f: hl(CONTACT.linkedin), href: CONTACT.linkedin },
    { r: 12, c: 2, v: 'GitHub', f: hl(CONTACT.github), href: CONTACT.github },
    { r: 12, c: 3, span: 2, v: CONTACT.email, f: hl(mail), href: mail },
    { r: 14, c: 0, v: 'STEMINATE Hacks', f: '=Record!B4' }, { r: 14, c: 1, v: '2nd of 52 teams', f: '=SOURCE("devpost.com/software/waive")', cls: 'num' },
    { r: 15, c: 0, v: 'DECA Provincial Champion', f: '=Record!B8' }, { r: 15, c: 1, v: '2024, 2025', f: '=Record!A8', cls: 'num' },
    { r: 16, c: 0, v: 'DECA ICDC', f: '=Record!B12' }, { r: 16, c: 1, v: 'Silver Seal', cls: 'num' },
    { r: 18, c: 0, v: 'More sheets', cls: 'dim' },
    { r: 19, c: 0, v: 'Coverage, in full', f: '=Coverage!A1', tab: 'coverage', cls: 'jump' },
    { r: 19, c: 1, v: 'Roles', f: '=Roles!A1', tab: 'roles', cls: 'jump' },
    { r: 19, c: 2, v: 'Record', f: '=Record!A1', tab: 'record', cls: 'jump' },
    { r: 19, c: 3, v: 'Desk', f: '=Desk!A1', tab: 'desk', cls: 'jump' },
    { r: 19, c: 4, v: 'Elsewhere', f: '=Elsewhere!A1', tab: 'elsewhere', cls: 'jump' },
    { r: 20, c: 0, v: 'Deere model', f: "='Deere model'!A1", tab: 'deere', cls: 'jump' },
    { r: 20, c: 1, v: 'Genius study', f: "='Genius study'!A1", tab: 'genius', cls: 'jump' },
  ],
  pics: [{ kind: 'shot', r: 2, c: 5, w: 24, src: deere.shots[0], alt: 'Deere Cyclebook, the Pulse card', caption: 'Picture 1: Deere Cyclebook, Pulse card', href: deere.links[0].href }],
};

/* ── Coverage: each piece as a block, its picture beside it ───────────── */
const BLOCK = 6;
/* A piece with a model sheet links to it from its Open row. */
const MODEL_OF: Partial<Record<string, { id: SheetId; name: string; label: string }>> = {
  deere: { id: 'deere', name: 'Deere model', label: 'Model sheet' },
  genius: { id: 'genius', name: 'Genius study', label: 'Study sheet' },
};
const coverage: Sheet = {
  id: 'coverage', name: 'Coverage', start: [4, 0],
  cols: [6.5, 13, 9, 9.5, 2, 8.5, 8.5, 8.5, 8.5], rows: 4 + BLOCK * 3 + 2,
  heights: { 1: 3.4, ...Object.fromEntries(COVERAGE.flatMap((_, i) => [[4 + i * BLOCK, 2.6], [6 + i * BLOCK, 9.2]])) },
  cells: [
    { r: 1, c: 0, span: 4, v: 'Coverage', cls: 'h1' },
    { r: 2, c: 0, span: 2, v: 'Published, each linked to the work', cls: 'dim' }, { r: 2, c: 3, v: 3, f: '=COUNTA(B4,B10,B16)', cls: 'num b' },
    ...COVERAGE.flatMap((p, i): Cell[] => {
      const R = 4 + i * BLOCK;
      return [
        { r: R, c: 0, v: p.ref, cls: 'ref' },
        { r: R, c: 1, span: 2, v: p.title, f: hl(p.links[0].href, p.title), href: p.links[0].href, cls: 'title',
          note: p.ownWords ?? 'Your one or two lines on this piece go here.', slot: !p.ownWords },
        { r: R, c: 3, v: p.date, cls: 'num b' },
        { r: R + 1, c: 0, v: 'Where', cls: 'dim' }, { r: R + 1, c: 1, span: 3, v: p.where },
        { r: R + 2, c: 0, span: 4, v: p.note, cls: 'wrap' },
        { r: R + 3, c: 0, v: 'Open', cls: 'dim' },
        ...p.links.map((l, j): Cell => ({ r: R + 3, c: 1 + j, v: l.label, f: hl(l.href), href: l.href, cls: j === 0 ? 'go' : '' })),
        ...(MODEL_OF[p.key] ? [{ r: R + 3, c: 3, v: MODEL_OF[p.key]!.label, f: `='${MODEL_OF[p.key]!.name}'!A1`, tab: MODEL_OF[p.key]!.id, cls: 'jump' } as Cell] : []),
      ];
    }),
  ],
  pics: [
    { kind: 'shot', r: 4, c: 5, w: 26, src: deere.shots[0], alt: 'Deere Cyclebook, the Pulse card', caption: 'Picture 1: Deere Cyclebook, Pulse card', href: deere.links[0].href },
    { kind: 'text', r: 4 + BLOCK, c: 5, w: 26, title: varsity.title, sub: 'The Varsity, Business & Labour, 21 September 2026', caption: 'Text box 1: the headline as printed', href: varsity.links[0].href },
    { kind: 'shot', r: 4 + BLOCK * 2, c: 5, w: 26, src: genius.shots[0], alt: 'Manufacturing Genius, the last-round game', caption: 'Picture 2: Manufacturing Genius, the last round', href: genius.links[0].href },
  ],
};

/* ── The two model sheets: each piece's own numbers, frozen as published ── */

/* ── Roles: an org band holds its roles ──────────────────────────────── */
const roleRows = (() => {
  const cells: Cell[] = [];
  let r = 3;
  cells.push({ r, c: 0, v: 'Org / role', cls: 'hd' }, { r, c: 1, v: 'Place', cls: 'hd' }, { r, c: 2, v: 'Period', cls: 'hd' });
  const heights: Record<number, number> = { 1: 3.4 };
  const orgs = [...new Set(ROLES.map((x) => x.org))];
  const LOGO: Record<string, { key: string; dark?: boolean }> = {
    'Sartorial Wealth': { key: 'sartorial', dark: true }, 'FI99 Inc.': { key: 'fi99-mark' },
    'Rotman School of Management': { key: 'rotman' }, 'Big Brothers Big Sisters': { key: 'bbbs', dark: true },
  };
  for (const org of orgs) {
    const roles = ROLES.filter((x) => x.org === org);
    r += 1;
    heights[r] = 2.6;
    const span = org === 'Sartorial Wealth' ? 'May 2026 to now' : roles[0].period;
    cells.push({ r, c: 0, v: org, cls: 'org', logo: LOGO[org] }, { r, c: 1, v: roles[0].place, cls: 'org dim' }, { r, c: 2, v: span, cls: 'org num' });
    for (const role of roles) {
      r += 1;
      cells.push({ r, c: 0, v: role.role, cls: 'b ind', f: '=RESUME!Experience' }, { r, c: 2, v: role.period, cls: 'num' });
      if (role.tag) cells.push({ r, c: 1, v: role.tag, cls: `chip chip--${role.tag.toLowerCase()}` });
      r += 1;
      heights[r] = 4.4;
      cells.push({ r, c: 0, span: 3, v: role.note, cls: 'wrap ind' });
    }
  }
  r += 2;
  heights[r] = 2.6;
  cells.push({ r, c: 0, v: 'Rotman Commerce, BCom', cls: 'org', logo: { key: 'uoft' } }, { r, c: 1, v: 'Toronto', cls: 'org dim' }, { r, c: 2, v: 'expected May 2029', cls: 'org num' });
  r += 1;
  cells.push({ r, c: 0, span: 3, v: 'Management Specialist (Finance Focus); Minors in Statistics & Economics', cls: 'ind' });
  return { cells, heights, rows: r + 3 };
})();
const roles: Sheet = {
  id: 'roles', name: 'Roles', start: [5, 0],
  cols: [26, 11, 12, 8.5, 8.5, 8.5], rows: roleRows.rows, heights: roleRows.heights,
  cells: [{ r: 1, c: 0, span: 3, v: 'Roles', cls: 'h1' }, ...roleRows.cells],
  pics: [],
};

/* ── Record: awards, and a chart of everything counted by year ───────── */
/* Counted by year on purpose: the record holds no months for the awards. */
const perYear = (() => {
  const years = ['2021', '2022', '2023', '2024', '2025', '2026'];
  const all = [
    ...ROLES.map((x) => x.from.slice(0, 4)),
    ...COVERAGE.map((x) => x.ym.slice(0, 4)),
    ...RECORD.flatMap((x) => x.year.split(', ').map((y) => (y.length === 2 ? `20${y}` : y))),
  ];
  return years.map((y) => ({ label: y, n: all.filter((a) => a === y).length }));
})();
const record: Sheet = {
  id: 'record', name: 'Record', start: [4, 1],
  cols: [7.5, 27, 11, 2, 8.5, 8.5, 8.5, 8.5], rows: 16, heights: { 1: 3.4 },
  cells: [
    { r: 1, c: 0, span: 3, v: 'Record', cls: 'h1' },
    { r: 3, c: 0, v: 'Year', cls: 'hd' }, { r: 3, c: 1, v: 'Award / credential', cls: 'hd' }, { r: 3, c: 2, v: 'Kind', cls: 'hd' },
    ...RECORD.flatMap((a, i): Cell[] => [
      { r: 4 + i * 2, c: 0, v: a.year, cls: 'num' },
      { r: 4 + i * 2, c: 1, v: a.item, cls: 'b', ...(a.project ? { f: '=SOURCE("devpost.com/software/waive")', href: '/projects' } : {}) },
      { r: 4 + i * 2, c: 2, v: a.kind, cls: 'dim' },
    ]),
  ],
  pics: [{ kind: 'chart', r: 3, c: 4, w: 28, caption: 'Chart 1: everything on the record, counted by year', bars: perYear }],
};

/* ── Desk: affiliations, and the tools split by trade ────────────────── */
const desk: Sheet = {
  id: 'desk', name: 'Desk', start: [4, 0],
  cols: [26, 22, 8.5, 8.5, 8.5], rows: 20, heights: { 1: 3.4 },
  cells: [
    { r: 1, c: 0, span: 2, v: 'Desk', cls: 'h1' },
    { r: 3, c: 0, span: 2, v: 'Affiliation', cls: 'hd' },
    ...DESK.map((d, i): Cell => ({ r: 4 + i, c: 0, span: 2, v: d })),
    { r: 8, c: 0, v: 'Finance', cls: 'hd' }, { r: 8, c: 1, v: 'Code', cls: 'hd' },
    ...TOOLS.finance.map((t, i): Cell => ({ r: 9 + i, c: 0, v: t })),
    ...TOOLS.code.map((t, i): Cell => ({ r: 9 + i, c: 1, v: t })),
    { r: 18, c: 0, v: 'Tools', cls: 'tot' }, { r: 18, c: 1, v: TOOLS.finance.length + TOOLS.code.length, f: '=COUNTA(A9:B16)', cls: 'num tot' },
  ],
  pics: [],
};

/* ── Elsewhere: what lives on other pages ─────────────────────────────── */
const elsewhere: Sheet = {
  id: 'elsewhere', name: 'Elsewhere', start: [4, 0],
  cols: [18, 30, 12, 8.5, 8.5], rows: 18, heights: { 1: 3.4 },
  cells: [
    { r: 1, c: 0, span: 2, v: 'Elsewhere', cls: 'h1' },
    { r: 3, c: 0, v: 'Built', cls: 'hd' }, { r: 3, c: 1, v: 'What', cls: 'hd' }, { r: 3, c: 2, v: 'Page', cls: 'hd' },
    { r: 4, c: 0, v: 'FI99 Inc.', cls: 'b', href: '/projects' }, { r: 4, c: 1, v: 'The studio, and the projects shipped under it' }, { r: 4, c: 2, v: '/projects', href: '/projects', f: hl('/projects') },
    { r: 5, c: 0, v: 'Waive', cls: 'b', href: '/projects' }, { r: 5, c: 1, v: '2nd of 52 teams at STEMINATE Hacks' }, { r: 5, c: 2, v: '/projects', href: '/projects', f: hl('/projects') },
    { r: 6, c: 0, v: 'Sartorial tools', cls: 'b', href: '/projects' }, { r: 6, c: 1, v: 'Research apps built for the PMs and the CEO' }, { r: 6, c: 2, v: '/projects', href: '/projects', f: hl('/projects') },
    { r: 8, c: 0, v: 'Interests', cls: 'hd' }, { r: 8, c: 1, v: 'Where it lives', cls: 'hd' }, { r: 8, c: 2, v: '', cls: 'hd' },
    ...DOORS.map((d, i): Cell[] => [
      { r: 9 + i, c: 0, v: d.word, cls: d.to ? 'b' : '', f: '=RESUME!Interests' },
      d.to ? { r: 9 + i, c: 1, v: d.to, href: d.to, f: hl(d.to) } : { r: 9 + i, c: 1, v: 'not on this site yet', cls: 'dim' },
    ]).flat(),
  ],
  pics: [],
};

export const SHEETS: Sheet[] = [overview, coverage, deereModel, geniusModel, roles, record, desk, elsewhere];
export const COLS = 'ABCDEFGHIJ'.split('');
export const sheetById = (id: string) => SHEETS.find((s) => s.id === id) ?? overview;

/* Geometry, in rem: shared by the selection box and the pictures. */
export const rowH = (s: Sheet, r: number) => s.heights?.[r] ?? ROW_H;
export const rowTop = (s: Sheet, r: number) => { let y = HEAD_H; for (let i = 1; i < r; i++) y += rowH(s, i); return y; };
export const colLeft = (s: Sheet, c: number) => GUTTER + s.cols.slice(0, c).reduce((a, b) => a + b, 0);
export const colsW = (s: Sheet, c: number, span = 1) => s.cols.slice(c, c + span).reduce((a, b) => a + b, 0);
export const ref = (r: number, c: number) => `${COLS[c]}${r}`;
