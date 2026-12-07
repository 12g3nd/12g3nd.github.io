/* The Deere Cyclebook's model, as a sheet. Frozen as published: every figure
 * here is the report's own, from github.com/12g3nd/deere-cyclebook at
 * c81675b (14 Sep 2026), and nothing refreshes. The four assumptions are
 * the report's own controls where it opened (Base, 0%, 0 bps, 28x), and they
 * are fixed: the sheet is the report as published, not a calculator. They
 * stay parameters below only so every figure is worked from them, as the
 * report's are, rather than typed in.
 *
 * The arithmetic is the report's DAX (_Measures.tmdl), line for line:
 *   segment sales  = FY2025 sales x (1 + scenario growth + sales adjustment)
 *   segment margin = scenario margin + margin adjustment
 *   net income     = scenario net income + change in operating profit x (1 - tax)
 *   EPS            = net income / 269.8M diluted shares
 * At Base, 0%, 0 bps and 28x it gives what the report prints: $5.78B of
 * operating profit, $18.07 a share, and $24.13 needed to justify 28x. */

import type { Cell, Sheet } from '../sheets';

type Inputs = Record<string, string>;
const PUBLISHED: Inputs = { 'de.scenario': 'Base', 'de.sales': '0', 'de.margin': '0', 'de.pe': '28' };

/* USD millions. FY2025 is the audited annual report; the tax rate and the
   year-to-date net income are Deere's Q3 FY2026 release (20 Aug 2026). */
const SEGMENTS = [
  { code: 'PPA', name: 'Production & Precision Ag', fy25: 17311, op25: 2671 },
  { code: 'SAT', name: 'Small Ag & Turf', fy25: 10224, op25: 1207 },
  { code: 'CF', name: 'Construction & Forestry', fy25: 11382, op25: 1028 },
] as const;
const SCENARIOS = {
  Bear: { g: [-0.13, 0.1, 0.15], m: [0.11, 0.165, 0.105], ni: 4400 },
  Base: { g: [-0.1, 0.15, 0.2], m: [0.13, 0.18, 0.12], ni: 4875 },
  Bull: { g: [-0.07, 0.18, 0.24], m: [0.15, 0.195, 0.135], ni: 5250 },
} as const;
type Scenario = keyof typeof SCENARIOS;
const YTD_NI = 3808;
const YTD_TAX = 1243;
const SHARES = 269.8;
const CLOSE = 675.74;
const RECORD_EPS = 34.63;
const GUIDE = [4750, 5000];

const QUARTERS: [string, number, number, number, number | null][] = [
  ['FY24 Q1', 12185, 1751, 6.23, null], ['FY24 Q2', 15235, 2370, 8.53, null], ['FY24 Q3', 13152, 1734, 6.29, null], ['FY24 Q4', 11143, 1245, 4.55, null],
  ['FY25 Q1', 8508, 869, 3.19, -0.3], ['FY25 Q2', 12763, 1804, 6.64, -0.16], ['FY25 Q3', 12018, 1289, 4.75, -0.09], ['FY25 Q4', 12394, 1065, 3.93, 0.11],
  ['FY26 Q1', 9611, 656, 2.42, 0.13], ['FY26 Q2', 13369, 1773, 6.55, 0.05], ['FY26 Q3', 12608, 1379, 5.1, 0.05],
];

const money = (n: number) => Math.round(n).toLocaleString('en-US').replace('-', '−');
const pct = (n: number, d = 1) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n * 100).toFixed(d)}%`;
const share = (n: number) => `${(n * 100).toFixed(1)}%`;
const usd = (n: number) => `$${n.toFixed(2)}`;
const tag = (r: number, kind: 'actual' | 'guidance' | 'model'): Cell => ({ r, c: 6, v: kind.toUpperCase(), cls: `tag tag--${kind}` });
const src = (s: string) => `=SOURCE("${s}")`;

function deereSheet(inp: Inputs): Sheet {
  const scen = (inp['de.scenario'] in SCENARIOS ? inp['de.scenario'] : 'Base') as Scenario;
  const sa = Number(inp['de.sales']) || 0;
  const mb = Number(inp['de.margin']) || 0;
  const pe = Number(inp['de.pe']) || 28;
  const S = SCENARIOS[scen];

  const rows = SEGMENTS.map((seg, i) => {
    const g = S.g[i] + sa;
    const sales = seg.fy25 * (1 + g);
    const m = S.m[i] + mb / 10000;
    return { ...seg, g, sales, m, op: sales * m, op0: seg.fy25 * (1 + S.g[i]) * S.m[i] };
  });
  const fy25 = rows.reduce((a, x) => a + x.fy25, 0);
  const op25 = rows.reduce((a, x) => a + x.op25, 0);
  const sales = rows.reduce((a, x) => a + x.sales, 0);
  const op = rows.reduce((a, x) => a + x.op, 0);
  const op0 = rows.reduce((a, x) => a + x.op0, 0);
  const tax = YTD_TAX / (YTD_NI + YTD_TAX);
  const ni = S.ni + (op - op0) * (1 - tax);
  const eps = ni / SHARES;
  const need = CLOSE / pe;
  const price = eps * pe;
  const inGuide = ni < GUIDE[0] ? 'below the range' : ni > GUIDE[1] ? 'above the range' : 'inside the range';

  const fixed = (r: number, label: string, v: string, note: string): Cell[] => [
    { r, c: 0, v: label },
    { r, c: 1, v, f: v, cls: 'b' },
    { r, c: 2, span: 4, v: note, cls: 'dim' },
  ];
  const sgn = (n: number, unit: string) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}${unit}`;

  const cells: Cell[] = [
    { r: 1, c: 0, span: 5, v: 'Deere Cyclebook, the model', cls: 'h1' },
    { r: 2, c: 0, span: 7, v: 'As published 14 Sep 2026, on Deere’s close of 11 Sep. Frozen: nothing on this sheet updates.', cls: 'dim' },

    { r: 4, c: 0, v: 'Assumption', cls: 'hd' }, { r: 4, c: 1, v: 'As published', cls: 'hd' }, { r: 4, c: 2, span: 5, v: 'Where the report’s four controls open', cls: 'hd' },
    ...fixed(5, 'Scenario', scen, 'Base is the midpoint of management’s guidance'),
    ...fixed(6, 'Sales, all three segments', sgn(sa * 100, '%'), 'added to each segment’s growth'),
    ...fixed(7, 'Margin, all three segments', sgn(mb, ' bps'), 'added to each segment’s margin'),
    ...fixed(8, 'P/E multiple', `${pe}x`, 'what the market pays for a dollar of earnings'),

    { r: 10, c: 0, v: 'Segment, $M', cls: 'hd' }, { r: 10, c: 1, v: 'FY2025 sales', cls: 'hd num' }, { r: 10, c: 2, v: 'Growth', cls: 'hd num' },
    { r: 10, c: 3, v: 'FY2026 sales', cls: 'hd num' }, { r: 10, c: 4, v: 'Margin', cls: 'hd num' }, { r: 10, c: 5, v: 'Op. profit', cls: 'hd num' }, { r: 10, c: 6, v: 'Tag', cls: 'hd' },
    ...rows.flatMap((x, i): Cell[] => {
      const r = 11 + i;
      return [
        { r, c: 0, v: x.name },
        { r, c: 1, v: money(x.fy25), n: x.fy25, f: src('Deere FY2025 annual report'), cls: 'num' },
        { r, c: 2, v: pct(x.g), n: x.g, f: `=SCENARIO!${x.code}_Growth+$B$6`, cls: 'num' },
        { r, c: 3, v: money(x.sales), n: x.sales, f: `=B${r}*(1+C${r})`, cls: 'num' },
        { r, c: 4, v: share(x.m), n: x.m, f: `=SCENARIO!${x.code}_Margin+$B$7/10000`, cls: 'num' },
        { r, c: 5, v: money(x.op), n: x.op, f: `=D${r}*E${r}`, cls: 'num b', bar: x.op / 3200 },
        tag(r, 'model'),
      ];
    }),
    { r: 14, c: 0, v: 'Equipment, FY2026', cls: 'tot' },
    { r: 14, c: 1, v: money(fy25), n: fy25, f: '=SUM(B11:B13)', cls: 'num tot' },
    { r: 14, c: 2, v: pct(sales / fy25 - 1), n: sales / fy25 - 1, f: '=D14/B14-1', cls: 'num tot' },
    { r: 14, c: 3, v: money(sales), n: sales, f: '=SUM(D11:D13)', cls: 'num tot' },
    { r: 14, c: 4, v: share(op / sales), n: op / sales, f: '=F14/D14', cls: 'num tot' },
    { r: 14, c: 5, v: money(op), n: op, f: '=SUM(F11:F13)', cls: 'num tot' },
    { ...tag(14, 'model'), cls: 'tag tag--model tot' },
    { r: 15, c: 0, v: 'Equipment, FY2025 as reported', cls: 'dim' },
    { r: 15, c: 1, v: money(fy25), n: fy25, f: src('Deere FY2025 annual report'), cls: 'num dim' },
    { r: 15, c: 4, v: share(op25 / fy25), n: op25 / fy25, f: '=F15/B15', cls: 'num dim' },
    { r: 15, c: 5, v: money(op25), n: op25, f: src('Deere FY2025 annual report'), cls: 'num dim' },
    tag(15, 'actual'),

    { r: 17, c: 0, v: 'Net income, FY2026', cls: 'hd' }, { r: 17, c: 1, v: '$M', cls: 'hd num' }, { r: 17, c: 2, span: 4, v: '', cls: 'hd' }, { r: 17, c: 6, v: 'Tag', cls: 'hd' },
    { r: 18, c: 0, v: `${scen} case, from the scenario table` }, { r: 18, c: 1, v: money(S.ni), n: S.ni, f: `=SCENARIO!${scen}_Net_Income`, cls: 'num' }, tag(18, 'model'),
    { r: 19, c: 0, v: 'Sales and margin adjustments to op. profit' }, { r: 19, c: 1, v: money(op - op0), n: op - op0, f: `=F14-SCENARIO!${scen}_Operating_Profit`, cls: 'num' }, tag(19, 'model'),
    { r: 20, c: 0, v: 'Tax rate, FY2026 to Q3' }, { r: 20, c: 1, v: share(tax), n: tax, f: `=${YTD_TAX}/(${YTD_NI}+${YTD_TAX})`, cls: 'num' },
    { r: 20, c: 2, span: 4, v: 'taxes over pre-tax income, first three quarters', cls: 'dim' }, tag(20, 'actual'),
    { r: 21, c: 0, v: 'Net income', cls: 'tot' }, { r: 21, c: 1, v: money(ni), n: ni, f: '=B18+B19*(1-B20)', cls: 'num tot' },
    { r: 21, c: 2, span: 4, v: '', cls: 'tot' }, { ...tag(21, 'model'), cls: 'tag tag--model tot' },
    { r: 22, c: 0, v: 'Management’s guidance' }, { r: 22, c: 1, v: '4,750–5,000', f: src('Deere Q3 FY2026 news release, 20 Aug 2026'), cls: 'num' },
    { r: 22, c: 2, span: 4, v: `this case is ${inGuide}`, f: '=IF(B21<4750,"below",IF(B21>5000,"above","inside"))', cls: 'dim' }, tag(22, 'guidance'),
    { r: 23, c: 0, v: 'Diluted shares, millions' }, { r: 23, c: 1, v: '269.8', n: SHARES, f: src('Deere Q3 FY2026 news release'), cls: 'num' }, tag(23, 'actual'),
    { r: 24, c: 0, v: 'EPS', cls: 'b' }, { r: 24, c: 1, v: usd(eps), n: eps, f: '=B21/B23', cls: 'num b big' }, tag(24, 'model'),
    { r: 25, c: 0, v: 'Net income still needed in Q4' }, { r: 25, c: 1, v: money(ni - YTD_NI), n: ni - YTD_NI, f: `=B21-${YTD_NI}`, cls: 'num' },
    { r: 25, c: 2, span: 4, v: `after ${money(YTD_NI)} in the first three quarters`, cls: 'dim' }, tag(25, 'model'),

    { r: 27, c: 0, v: 'What the price assumes', cls: 'hd' }, { r: 27, c: 1, v: '', cls: 'hd num' }, { r: 27, c: 2, span: 4, v: '', cls: 'hd' }, { r: 27, c: 6, v: 'Tag', cls: 'hd' },
    { r: 28, c: 0, v: 'Close, 11 Sep 2026' }, { r: 28, c: 1, v: usd(CLOSE), n: CLOSE, f: src('Nasdaq daily close, DE'), cls: 'num' }, tag(28, 'actual'),
    { r: 29, c: 0, v: 'P/E paid on this case' }, { r: 29, c: 1, v: `${(CLOSE / eps).toFixed(1)}x`, n: CLOSE / eps, f: '=B28/B24', cls: 'num' }, tag(29, 'model'),
    { r: 30, c: 0, v: `EPS the price needs at ${pe}x`, cls: 'b' }, { r: 30, c: 1, v: usd(need), n: need, f: '=B28/B8', cls: 'num b big' },
    { r: 30, c: 2, v: pct(need / eps - 1, 0), n: need / eps - 1, f: '=B30/B24-1', cls: 'num' }, { r: 30, c: 3, span: 3, v: 'against this case', cls: 'dim' }, tag(30, 'model'),
    { r: 31, c: 0, v: `Price at ${pe}x this case` }, { r: 31, c: 1, v: usd(price), n: price, f: '=B24*B8', cls: 'num' },
    { r: 31, c: 2, v: pct(price / CLOSE - 1), n: price / CLOSE - 1, f: '=B31/B28-1', cls: 'num' }, { r: 31, c: 3, span: 3, v: 'against the close', cls: 'dim' }, tag(31, 'model'),
    { r: 32, c: 0, v: 'Record EPS, FY2023' }, { r: 32, c: 1, v: usd(RECORD_EPS), n: RECORD_EPS, f: src('Deere FY2023 earnings release'), cls: 'num' },
    { r: 32, c: 2, v: `${(CLOSE / RECORD_EPS).toFixed(1)}x`, n: CLOSE / RECORD_EPS, f: '=B28/B32', cls: 'num' }, { r: 32, c: 3, span: 3, v: 'what the close pays for the best year', cls: 'dim' }, tag(32, 'actual'),

    { r: 34, c: 0, v: 'Quarter, as reported', cls: 'hd' }, { r: 34, c: 1, v: 'Revenue', cls: 'hd num' }, { r: 34, c: 2, v: 'YoY', cls: 'hd num' },
    { r: 34, c: 3, v: 'Net income', cls: 'hd num' }, { r: 34, c: 4, v: 'EPS', cls: 'hd num' }, { r: 34, c: 5, v: '', cls: 'hd' }, { r: 34, c: 6, v: 'Tag', cls: 'hd' },
    { r: 35, c: 0, v: 'Net income, eleven quarters', cls: 'dim' },
    { r: 35, c: 1, span: 5, v: '', f: '=SPARKLINE(D36:D46)', spark: QUARTERS.map((q) => q[2]) },
    ...QUARTERS.flatMap(([q, rev, qni, qeps, yoy], i): Cell[] => {
      const r = 36 + i;
      return [
        { r, c: 0, v: q },
        { r, c: 1, v: money(rev), n: rev, f: src(`Deere ${q} news release`), cls: 'num' },
        { r, c: 2, v: yoy === null ? '' : pct(yoy, 0), ...(yoy === null ? {} : { n: yoy, f: `=B${r}/B${r - 4}-1` }), cls: 'num' },
        { r, c: 3, v: money(qni), n: qni, f: src(`Deere ${q} news release`), cls: 'num' },
        { r, c: 4, v: usd(qeps), n: qeps, f: src(`Deere ${q} news release`), cls: 'num' },
        tag(r, 'actual'),
      ];
    }),
  ];

  return {
    id: 'deere', name: 'Deere model', start: [24, 1],
    cols: [19, 10, 8.5, 10, 8.5, 10, 8], rows: 48, heights: { 1: 3.4, 24: 2.3, 30: 2.3, 35: 2.2 },
    cells, pics: [],
  };
}

export const deere: Sheet = deereSheet(PUBLISHED);
