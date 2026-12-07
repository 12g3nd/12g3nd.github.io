/* Manufacturing Genius, as a sheet. Frozen as saved: genius-study.json is cut
 * from data/generated/study.json in github.com/12g3nd/manufacturing-genius at
 * 69420c4, whose design was fixed on 25 Oct 2026 before any results, and it
 * is never re-run here. The sheet shows one of the study's 48 saved settings,
 * fixed, and nothing is simulated in the page.
 *
 * The last-round duel is the article's own exact solution (docs/STUDY.md):
 * with A ahead by 5 and a gamble of 10, the payoff to A is [[1, 1/2],
 * [1/2, (3+ρ)/4]], each player gambles with probability 2/(3+ρ), and A's
 * value is (2+ρ)/(3+ρ). At ρ = 1 and ρ = 0 that is the 1/2, 3/4 and 2/3, 2/3
 * the study checks. */

import type { Cell, Sheet } from '../sheets';
import STUDY from './genius-study.json';

type Inputs = Record<string, string>;
const SHOWN: Inputs = { 'mg.delta': '0.75', 'mg.risk': '1.5', 'mg.rho': '0' };

type Policy = 'safe' | 'equilibrium' | 'risky';
const RULES: { p: Policy; label: string }[] = [
  { p: 'safe', label: 'Both play safe' },
  { p: 'equilibrium', label: 'Each chooses (equilibrium)' },
  { p: 'risky', label: 'Both must gamble' },
];

const share = (n: number) => `${(n * 100).toFixed(1)}%`;
const pts = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(2)}`;
const dec = (n: number) => n.toFixed(3);

function geniusSheet(inp: Inputs): Sheet {
  const d = Number(inp['mg.delta']), a = Number(inp['mg.risk']), rho = Number(inp['mg.rho']);
  const cell = STUDY.cells.find((x) => x.d === d && x.a === a && x.rho === rho) ?? STUDY.cells[0];
  const w = (3 + rho) / 4;
  const gamble = 2 / (3 + rho);
  const value = (2 + rho) / (3 + rho);
  const key = `"${d}|${a}|${rho}"`;

  const fixed = (r: number, k: string, label: string, note: string): Cell[] => [
    { r, c: 0, v: label },
    { r, c: 1, v: inp[k], f: inp[k], cls: 'b' },
    { r, c: 2, span: 4, v: note, cls: 'dim' },
  ];
  const na = (r: number, c: number): Cell => ({
    r, c, v: '#N/A', f: `=XLOOKUP(${key},Study!Key,Study!Exact)`, cls: 'num err',
    note: 'There is no better player to pick when the two are equally able, so the study leaves this undefined.',
  });

  const cells: Cell[] = [
    { r: 1, c: 0, span: 5, v: 'Manufacturing Genius, the study', cls: 'h1' },
    { r: 2, c: 0, span: 6, v: `As saved 25 Oct 2026: 48 settings, ${STUDY.replicates.toLocaleString('en-US')} contests each, seed ${STUDY.seed}. Frozen: nothing here is re-run.`, cls: 'dim' },

    { r: 4, c: 0, v: 'Setting', cls: 'hd' }, { r: 4, c: 1, v: 'Value', cls: 'hd' }, { r: 4, c: 2, span: 4, v: 'One of the study’s 48 saved settings', cls: 'hd' },
    ...fixed(5, 'mg.delta', 'Ability gap between the two, δ', 'in units of one round’s noise'),
    ...fixed(6, 'mg.risk', 'Size of the last-round gamble, a', 'a gamble adds or takes away a, at even odds'),
    ...fixed(7, 'mg.rho', 'Correlation of the two gambles, ρ', '1 means both gambles land the same way'),

    { r: 9, c: 0, v: 'The last round, solved', cls: 'hd' }, { r: 9, c: 1, v: 'B safe', cls: 'hd num' }, { r: 9, c: 2, v: 'B gambles', cls: 'hd num' }, { r: 9, c: 3, span: 3, v: '', cls: 'hd' },
    { r: 10, c: 0, span: 6, v: 'A leads 105 to 100 and a gamble moves a score 10 either way. Each cell is A’s expected share of the prize.', cls: 'dim' },
    { r: 11, c: 0, v: 'A safe' }, { r: 11, c: 1, v: '1.000', n: 1, f: '=1', cls: 'num' }, { r: 11, c: 2, v: '0.500', n: 0.5, f: '=1/2', cls: 'num' },
    { r: 12, c: 0, v: 'A gambles' }, { r: 12, c: 1, v: '0.500', n: 0.5, f: '=1/2', cls: 'num' }, { r: 12, c: 2, v: dec(w), n: w, f: '=(3+$B$7)/4', cls: 'num' },
    { r: 13, c: 0, v: 'Each gambles this often' }, { r: 13, c: 1, v: share(gamble), n: gamble, f: '=2/(3+$B$7)', cls: 'num' },
    { r: 13, c: 2, span: 4, v: 'neither can do better by changing alone', cls: 'dim' },
    { r: 14, c: 0, v: 'A’s expected share', cls: 'b' }, { r: 14, c: 1, v: dec(value), n: value, f: '=(2+$B$7)/(3+$B$7)', cls: 'num b big' },
    { r: 14, c: 2, span: 4, v: 'down from 1.000 if neither could gamble', cls: 'dim' },

    { r: 16, c: 0, v: 'Rule for the last round', cls: 'hd' }, { r: 16, c: 1, v: 'Better player wins', cls: 'hd num' }, { r: 16, c: 2, v: 'Simulated', cls: 'hd num' },
    { r: 16, c: 3, v: '95% interval', cls: 'hd num' }, { r: 16, c: 4, v: 'Winner overstated by', cls: 'hd num' }, { r: 16, c: 5, v: 'Winner retested', cls: 'hd num' },
    ...RULES.flatMap(({ p, label }, i): Cell[] => {
      const r = 17 + i;
      const pol = cell.p[p];
      const ex = cell.exact?.[p] ?? null;
      return [
        { r, c: 0, v: label, cls: p === 'equilibrium' ? 'b' : '' },
        ex === null ? na(r, 1) : { r, c: 1, v: share(ex), n: ex, f: `=XLOOKUP(${key},Study!Key,Study!Exact_${p})`, cls: 'num b', bar: ex },
        pol.acc ? { r, c: 2, v: share(pol.acc[0]), n: pol.acc[0], f: `=XLOOKUP(${key},Study!Key,Study!Accuracy_${p})`, cls: 'num' } : na(r, 2),
        pol.acc ? { r, c: 3, v: `${share(pol.acc[1])}–${share(pol.acc[2])}`, f: '=WILSON(C' + r + ',10000)', cls: 'num dim' } : { r, c: 3, v: '', cls: 'num' },
        { r, c: 4, v: pts(pol.over), n: pol.over, f: `=XLOOKUP(${key},Study!Key,Study!Overstatement_${p})`, cls: 'num' },
        { r, c: 5, v: pts(pol.fresh), n: pol.fresh, f: `=XLOOKUP(${key},Study!Key,Study!Fresh_${p})`, cls: 'num' },
      ];
    }),
    { r: 21, c: 0, span: 6, v: '“Better player wins” is exact; the rest is the simulation. Overstated is the winner’s per-round score minus their true ability. Retested is the same winner on a fresh round with no gambling.', cls: 'wrap dim' },
    { r: 22, c: 0, span: 6, v: 'At picking the better player, letting each choose never beats making both play safe in this setup. Against making both gamble, it can go either way.', f: '=SOURCE("docs/STUDY.md, What the setup already decides")', cls: 'wrap' },
  ];

  return {
    id: 'genius', name: 'Genius study', start: [18, 1],
    cols: [19.5, 11, 10.5, 13, 12, 11], rows: 26, heights: { 1: 3.4, 14: 2.3, 21: 3.6, 22: 2.6 },
    cells, pics: [],
  };
}

export const genius: Sheet = geniusSheet(SHOWN);
