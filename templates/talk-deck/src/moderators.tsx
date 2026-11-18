import React from 'react';
import data from './data.json';
import {Caption, EstLabel, pval, stars} from './charts';
import {C, SANS, fade, useStep} from './ui';

// Outcome chart, one layout for every outcome (intrinsic motivation, confidence, test scores, teacher beliefs), one
// outcome per chart at full width: all students, then the teacher's prior AI use (light, heavy), then the teacher's
// baseline performance (below, above median). The arms backups (src/armchart.tsx) reuse the geometry with two columns.
// The chart is pinned to a fixed spot on the slide (absolute position, not centred in the body), so titles of one or
// two lines and notes under it never move it. Rows that are not shown yet keep their space at opacity 0.
// Numbers come straight from src/data.json (built from the replication package).

type Est = {b: number; lo: number; hi: number; p: number; n: number};
export type Outcome = keyof typeof data.effects;
type Block = 'ate' | 'aiuse' | 'perf';
export type Mod = Exclude<Block, 'ate'>;
// A highlight target: a whole block (`grades.perf`) or one row of a moderator block (`teacher.aiuse.a`).
export type Cell = `${Outcome}.${Block}` | `${Outcome}.${Mod}.${'a' | 'b'}`;

export const OUTCOME: Record<Outcome, string> = {
  intrinsic: 'Intrinsic motivation',
  confidence: 'Confidence',
  grades: 'Standardized test scores',
  teacher: 'Teacher beliefs about AI',
};
// Column headings that replace OUTCOME on the outcome chart: the teacher-beliefs column shows the survey question itself.
const HEAD: Partial<Record<Outcome, string>> = {
  teacher: '“What overall impact do you believe AI tools have on students’ learning outcomes?”',
};
// One-line item description under a column heading (survey items as worded in src/charts.tsx ITEMS and the
// composites in code/main/primary_2x2.py). Test scores and teacher beliefs (whose heading is the question) need none.
const ITEMS: Partial<Record<Outcome, string>> = {
  intrinsic: 'Items: subject is interesting, class is enjoyable, subject is important',
  confidence: 'Items: I am doing well, I am making progress',
};
export const MOD: Record<Mod, {head: string; groups: [string, string]}> = {
  aiuse: {head: 'Teacher’s prior AI use', groups: ['Light', 'Heavy']},
  perf: {head: 'Teacher’s baseline performance', groups: ['Below median', 'Above median']},
};

export const num = (x: number, d = 3) => `${x < 0 ? '−' : x > 0 ? '+' : ''}${Math.abs(x).toFixed(d)}`;
const sig = (e: Est) => e.lo > 0 || e.hi < 0;
export const ticks = (lo: number, hi: number, step: number) => {
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v * 100) / 100);
  return out;
};

// One x-axis for every column on the slide.
const domain = (o: Outcome): [number, number, number] => {
  const e = data.effects[o];
  const es = [e.ate, e.perf.a, e.perf.b, e.aiuse.a, e.aiuse.b];
  const lo = Math.min(0, ...es.map((e) => e.lo));
  const hi = Math.max(0, ...es.map((e) => e.hi));
  const pad = (hi - lo) * 0.04;
  return [lo - pad, hi + pad, o === 'teacher' ? 0.5 : 0.1];
};

// Geometry (px), sized to fill the slide below a two-line title. Column = row labels + plot + estimate labels. The
// chart spans WIDE px; the arms backups split it into columns (two columns: 2 * colW(2) + GAP).
export const LW = 200;
const NW = 130;
export const GAP = 60;
export const WIDE = 1700;
export const colW = (k: number) => (WIDE - (k - 1) * GAP) / k;
export const TOP = 285; // the chart's top edge on the 1080-px slide, the same on every slide
const ROW = 60;
// Vertical layout of one column. Row y is the row centre; section and difference y are text baselines. The heading
// sits a little high so the item line under it fits without moving the rows (same on every slide).
const HEAD_Y = 22;
const ITEM_Y = 54;
const ATE_Y = 100;
const SEC1 = 160;
const rowsOf = (sec: number) => [sec + 44, sec + 44 + ROW];
const diffY = (sec: number) => sec + 44 + ROW + 46;
const SEC2 = diffY(SEC1) + 52;
const AXIS_Y = diffY(SEC2) + 44; // tick labels
const H = AXIS_Y + 10;

// `op(part)`: opacity of one part of the column: 'head', 'ate', or `${mod}.${'title' | 'a' | 'b' | 'diff'}`.
const Column: React.FC<{
  o: Outcome;
  cw: number;
  dom: [number, number, number];
  op: (part: string) => number;
  live: boolean;
  dirs?: [string, string];
}> = ({o, cw, dom, op, live, dirs}) => {
  const PW = cw - LW - NW;
  const [d0, d1, step] = dom;
  const x = (v: number) => LW + ((v - d0) / (d1 - d0)) * PW;
  const e = data.effects[o];
  const f = {transition: fade(live, 250)};
  // Grid lines run only through the rows of a block, never through headings or difference lines.
  const grid = (y0: number, y1: number) =>
    ticks(d0, d1, step).map((v) => (
      <line key={v} x1={x(v)} x2={x(v)} y1={y0} y2={y1} stroke={v === 0 ? C.ink : C.rule} strokeWidth={v === 0 ? 2.5 : 1} />
    ));
  const row = (label: string, est: Est, y: number, head = false, opacity = 1) => (
    <g key={label} style={{opacity, ...f}}>
      <text x={LW - 24} y={y + 10} textAnchor="end" fontSize={head ? 30 : 28} fontWeight={head ? 600 : 400} fill={C.ink}>
        {label}
      </text>
      <rect x={x(est.lo)} y={y - 4} width={x(est.hi) - x(est.lo)} height={8} fill={C.ink} />
      <circle cx={x(est.b)} cy={y} r={head ? 18 : 16} fill={sig(est) ? C.ai : C.faint} stroke={C.paper} strokeWidth={3} />
      <EstLabel x={LW + PW + 24} y={y} est={est} size={28} weight={head ? 600 : 500} />
    </g>
  );
  const block = (m: Mod, sec: number) => {
    const [ya, yb] = rowsOf(sec);
    const pi = e[m].p_int;
    return (
      <g>
        <text x={0} y={sec} fontSize={26} fontWeight={600} fill={C.soft} style={{opacity: op(`${m}.title`), ...f}}>
          {MOD[m].head}
        </text>
        <g style={{opacity: Math.max(op(`${m}.a`), op(`${m}.b`)), ...f}}>{grid(ya - ROW / 2, yb + ROW / 2 - 10)}</g>
        {row(MOD[m].groups[0], e[m].a, ya, false, op(`${m}.a`))}
        {row(MOD[m].groups[1], e[m].b, yb, false, op(`${m}.b`))}
        <text x={LW} y={diffY(sec)} fontSize={22} fill={C.soft} style={{opacity: op(`${m}.diff`), ...f}}>
          Difference between groups, {pval(pi)}
          {stars(pi)}
        </text>
      </g>
    );
  };
  return (
    <svg width={cw} height={H} style={{overflow: 'visible', fontFamily: SANS, display: 'block'}}>
      <text x={0} y={HEAD_Y} fontSize={34} fontWeight={600} fill={C.ink} style={{opacity: op('head'), ...f}}>
        {HEAD[o] ?? OUTCOME[o]}
      </text>
      {ITEMS[o] && (
        <text x={0} y={ITEM_Y} fontSize={22} fill={C.cite} style={{opacity: op('head'), ...f}}>
          {ITEMS[o]}
        </text>
      )}
      <g style={{opacity: op('ate'), ...f}}>
        {grid(ATE_Y - ROW / 2, ATE_Y + ROW / 2)}
        {row(o === 'teacher' ? 'All teachers' : 'All students', e.ate, ATE_Y, true)}
      </g>
      {block('aiuse', SEC1)}
      {block('perf', SEC2)}
      {/* Orientation frame: the zero line through every row, with which way is harm and which is help on either side. */}
      <g style={{opacity: op('frame'), ...f}}>
        <line x1={x(0)} x2={x(0)} y1={ATE_Y - ROW / 2} y2={rowsOf(SEC2)[1] + ROW / 2 - 10} stroke={C.ink} strokeWidth={2.5} />
        {dirs && (
          <>
            <text x={x(0) - 24} y={ATE_Y + 9} textAnchor="end" fontSize={26} fill={C.soft}>
              {dirs[0]}
            </text>
            <text x={x(0) + 24} y={ATE_Y + 9} fontSize={26} fill={C.soft}>
              {dirs[1]}
            </text>
          </>
        )}
      </g>
      {ticks(d0, d1, step).map((v) => (
        <text key={v} x={x(v)} y={AXIS_Y} textAnchor="middle" fontSize={22} fill={C.soft} style={{opacity: op('axis'), ...f}}>
          {v === 0 ? '0' : num(v, 1)}
        </text>
      ))}
    </svg>
  );
};

// One step of the chart. `show[o]`: 0 = column not shown yet (its space is kept), 1 = heading only, 2 = plus the main
// effect and axis, 3 = plus the prior-AI-use block, 4 = plus the baseline-performance block (all rows). Parts not shown
// keep their space.
// `hl`: highlighted results (every other shown result fades to 25%). `frame`: the orientation step, heading and axis
// with the zero line and the `dirs` labels, no rows.
// Standard order per outcome: main effect, prior AI use, baseline performance, then each highlighted result in turn.
export type ChartStep = {show: 0 | 1 | 2 | 3 | 4; hl?: Cell[]; frame?: boolean};

// One outcome, full width. `script[k]` is the state at build `at + k` (the last one holds after it).
// `children` sit under the caption, at a fixed place too. `opacity` fades the whole chart (test-score slide).
// `dirs`: the left and right labels of the orientation step, e.g. ['← AI harms', 'AI helps →'].
export const OutcomeChart: React.FC<{
  o: Outcome;
  script: ChartStep[];
  at?: number;
  opacity?: number;
  dirs?: [string, string];
  children?: React.ReactNode;
}> = ({
  o,
  dirs,
  script,
  at = 0,
  opacity = 1,
  children,
}) => {
  const {live, t} = useStep();
  const s = script[Math.max(0, Math.min(script.length - 1, Math.floor(t - at)))];
  const W = WIDE;
  const op = (part: string) => {
    const lv = s.show;
    if (!lv) return 0;
    if (s.frame) return part === 'head' || part === 'axis' || part === 'frame' ? 1 : 0;
    if (part === 'head') return 1;
    if (part === 'frame') return 0;
    if (lv < 2 || (part.startsWith('aiuse') && lv < 3) || (part.startsWith('perf') && lv < 4)) return 0;
    if (part === 'axis' || !s.hl) return 1;
    const hl = s.hl as string[];
    if (part === 'ate') return hl.includes(`${o}.ate`) ? 1 : 0.25;
    const [m, r] = part.split('.');
    if (hl.includes(`${o}.${m}`)) return 1; // the whole block
    if (r === 'a' || r === 'b') return hl.includes(`${o}.${m}.${r}`) ? 1 : 0.25;
    if (r === 'title') return hl.some((c) => c.startsWith(`${o}.${m}.`)) ? 1 : 0.25; // a row of this block is lit
    return 0.25; // the difference line, when only single rows are lit
  };
  return (
    <div
      data-chart=""
      style={{position: 'absolute', top: TOP, left: (1920 - W) / 2, width: W, textAlign: 'left', fontFamily: SANS, opacity, transition: fade(live, 250)}}
    >
      <Column o={o} cw={W} dom={domain(o)} live={live} op={op} dirs={dirs} />
      {/* The caption is hidden in the talk (backup charts keep theirs) but keeps its space, so nothing under it moves. */}
      <div style={{marginTop: 14, visibility: 'hidden'}}>
        <Caption left={0} width={W} />
      </div>
      <div style={{textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>{children}</div>
    </div>
  );
};
