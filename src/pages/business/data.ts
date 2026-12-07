/* Every fact on /business, once. The sheets (sheets.ts) and the printed
 * résumé (Workbook.tsx) both read from here, so the screen and the paper
 * cannot disagree about a date. The words are the author's, from the old page
 * and the résumé; the only edits are two merges: DECA's two provincial wins in
 * one row, and RC Book Club added to the desk. Where this and resume.pdf
 * differ, this is right: the PDF is the author's to fix, never edited here. */

import deerePulse from './art/deere-pulse.webp';
import geniusGame from './art/genius-game.webp';

export const ME = {
  name: 'Srihith Jarabana',
  now: [
    { what: 'Research Associate', where: 'Sartorial Wealth', since: 'Sep 2026' },
    { what: 'Co-founder & Director', where: 'FI99 Inc.', since: 'Jul 2026' },
    { what: 'BCom, Management Specialist (Finance)', where: 'Rotman Commerce', since: 'expected May 2029' },
  ],
  degree: 'Rotman Commerce, BCom. Management Specialist (Finance Focus); Minors in Statistics & Economics',
  city: 'Toronto',
};

export const CONTACT = {
  resume: '/resume.pdf',
  resumeName: 'Srihith-Jarabana-Resume.pdf',
  email: 'srihithjarabana@gmail.com',
  linkedin: 'https://www.linkedin.com/in/srihithjarabana/',
  github: 'https://github.com/12g3nd',
};

export type Piece = {
  key: 'deere' | 'varsity' | 'genius';
  ref: string;
  title: string;
  where: string;
  date: string;
  /** Month as yyyy-mm, for anything plotted in time. */
  ym: string;
  note: string;
  links: { label: string; href: string }[];
  shots: string[];
  /** Words the user has published themself about the piece, quoted exactly. */
  ownWords?: string;
};

/* The centrepiece. The Varsity has no screen: thevarsity.ca sits behind a bot
   check, so its sheet sets the real headline in type instead of a picture. */
export const COVERAGE: Piece[] = [
  {
    key: 'deere', ref: 'EQ-001', title: 'Deere Cyclebook', where: 'NYSE: DE', date: '14 Sep 2026', ym: '2026-09',
    note: 'An equity research report on Deere & Company, built in Power BI. Seven cards run from the latest quarter through the farm cycle to a scenario model and what the share price assumes, and every figure is tagged as reported, guided or assumed.',
    links: [
      { label: 'Report', href: 'https://johndeere.jarabana.com' },
      { label: 'Repo', href: 'https://github.com/12g3nd/deere-cyclebook' },
    ],
    shots: [deerePulse],
    ownWords: "In my last year of high school, my uncle bet me $15 I wouldn't wear an ugly camo John Deere shirt to school. I wore it every Tuesday.",
  },
  {
    key: 'varsity', ref: 'ED-001', title: 'The Bets Behind the Big Screen', where: 'The Varsity, Business & Labour', date: '21 Sep 2026', ym: '2026-09',
    note: "A feature for The Varsity's Business & Labour section asking whether financiers are the real decision-makers in the film industry.",
    links: [{ label: 'Article', href: 'https://thevarsity.ca/2026/09/21/the-bets-behind-the-big-screen/' }],
    shots: [],
  },
  {
    key: 'genius', ref: 'ED-002', title: 'Manufacturing Genius', where: 'Self-published', date: 'Oct 2026', ym: '2026-10',
    note: 'A statistical feature asking what a winning score actually says about the winner when players get to choose how much risk to take. It opens with a last-round game you can play, and every number comes from an exact calculation or a reproducible simulation.',
    links: [
      { label: 'Article', href: 'https://manufacturinggenius.jarabana.com' },
      { label: 'Repo', href: 'https://github.com/12g3nd/manufacturing-genius' },
    ],
    shots: [geniusGame],
  },
];

export type Role = { org: string; role: string; period: string; from: string; to?: string; place: string; note: string; tag?: 'Current' | 'Founder'; project?: string };

export const ROLES: Role[] = [
  { org: 'Sartorial Wealth', role: 'Research Associate', period: 'Sep 2026 to now', from: '2026-09', place: 'Toronto', tag: 'Current', project: 'sartorial',
    note: 'Conduct equity and cross-asset research for portfolio managers, building and back-testing models and strategies and analyzing datasets via FactSet and YCharts in Python/SQL to support investment decisions.' },
  { org: 'Sartorial Wealth', role: 'Summer Research Associate', period: 'May to Aug 2026', from: '2026-05', to: '2026-08', place: 'Toronto',
    note: 'Built proprietary research apps, algorithms, and experimental tools for portfolio managers and the CEO, using AI-assisted and agentic development to automate workflows and rapidly prototype new ideas.' },
  { org: 'FI99 Inc.', role: 'Co-founder & Director', period: 'Jul 2026 to now', from: '2026-07', place: 'Toronto', tag: 'Founder', project: 'fi99',
    note: 'Co-founded an incorporated experimental studio with Omar Badawy and Lars Fransen-Molino. Built fi99.ca end-to-end and shipped studio and client projects including PlotON, Fallow, and WR!TE.' },
  { org: 'Rotman School of Management', role: 'Research Assistant, Field Team', period: 'Summer 2026', from: '2026-06', to: '2026-08', place: 'Toronto',
    note: 'Recruited and screened participants for a field experiment across Toronto events, adapting cold outreach and communicating study requirements and incentives across high-volume public interactions.' },
  { org: 'Big Brothers Big Sisters', role: 'Mentor, The Homework Club', period: 'Jul 2021 to Jun 2025', from: '2021-07', to: '2025-06', place: 'Oakville',
    note: 'Mentored elementary-school students through long-term academic and personal support.' },
];

/* ym on an award places it in its year only; nothing shows its month. */
export type Award = { year: string; ym: string; item: string; kind: string; project?: string };

export const RECORD: Award[] = [
  { year: '2026', ym: '2026-06', item: 'STEMINATE Hacks, 2nd of 52 teams (Waive)', kind: 'Hackathon', project: 'waive' },
  { year: '2026', ym: '2026-03', item: 'Bloomberg Market Concepts', kind: 'Certificate' },
  { year: '2024, 2025', ym: '2025-04', item: 'DECA Provincial Champion, twice', kind: 'Case competition' },
  { year: '2025', ym: '2025-02', item: 'Python & Django Full Stack Web Developer Bootcamp', kind: 'Certificate' },
  { year: '2024', ym: '2024-05', item: 'DECA ICDC Silver Seal', kind: 'International' },
  { year: '2024', ym: '2024-03', item: 'BASEF Inspiration Award + Silver Merit', kind: 'Research' },
];

export const DESK = [
  'Toronto Student Investment Counsel (Foundations Program)',
  'BMO Finance Research & Trading Lab',
  'RC Book Club (Events Committee)',
];

export const TOOLS = {
  finance: ['Financial Modelling', 'Backtesting', 'Equity Research', 'Bloomberg Terminal', 'FactSet', 'YCharts'],
  code: ['Python (Pandas, NumPy)', 'SQL', 'R', 'TypeScript', 'React', 'Django', 'Git', 'Agentic Coding'],
};

/* The résumé's Interests line, each pointing at the world that holds it. */
export const DOORS = [
  { word: 'Poetry', to: '/poetry' },
  { word: 'Traveling', to: '/travel' },
  { word: 'Train Watching', to: '/travel' },
  { word: 'Music', to: '/media' },
  { word: 'Succession', to: '/media' },
  { word: 'World Politics' },
  { word: 'American History' },
];

/* Built things that live on /projects: named here, never duplicated. */
export const ELSEWHERE = [
  { name: 'FI99 Inc.', line: 'the studio, and four projects shipped under it', to: '/projects' },
  { name: 'Waive', line: '2nd of 52 teams at STEMINATE Hacks', to: '/projects' },
  { name: 'Sartorial tools', line: 'research apps built for the PMs and the CEO', to: '/projects' },
];
