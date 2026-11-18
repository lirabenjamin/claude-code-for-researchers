import React from 'react';
import arms from './arms.json';
import {Caption, pval, stars} from './charts';
import {GAP, LW, MOD, Mod, OUTCOME, Outcome, TOP, WIDE, colW, num, ticks} from './moderators';
import {C, SANS} from './ui';

// Backup: the outcome charts of slides 14-20 with the two AI arms estimated separately (src/arms.json, built by
// scripts/build_arms.py from the same specifications as data.json). Same columns, rows, axis rule and placement as
// OutcomeChart; each row holds two estimates, AI Access (grey, upper) and AI Access + Reminder (black, lower).
// Static: everything is visible from the first frame.

type Est = {b: number; lo: number; hi: number; p: number; n: number};
type Pair = {access: Est; reminder: Est; p_eq: number};
const A = arms as unknown as Record<Outcome, {ate: Pair} & Record<Mod, {a: Pair; b: Pair}>>;
const ARM = [
  {k: 'access', label: 'AI Access', col: C.sub, dy: -15},
  {k: 'reminder', label: 'AI Access + Reminder (weekly usage emails)', col: C.ink, dy: 15},
] as const;

// Wider label column than the pooled chart: estimate and p-value sit on one line, so two fit in a row.
const NW = 220;
const ROW = 76;
const HEAD_Y = 34;
const ATE_Y = 100;
const EQ_Y = ATE_Y + 56; // "Arms differ" line under the all-students row
const SEC1 = EQ_Y + 54;
const rowsOf = (sec: number) => [sec + 50, sec + 50 + ROW];
const SEC2 = rowsOf(SEC1)[1] + 84;
const AXIS_Y = rowsOf(SEC2)[1] + 70;
const H = AXIS_Y + 10;

const pairsOf = (o: Outcome) => [A[o].ate, A[o].aiuse.a, A[o].aiuse.b, A[o].perf.a, A[o].perf.b];
const domain = (cols: Outcome[]): [number, number, number] => {
  const es = cols.flatMap((o) => pairsOf(o).flatMap((p) => [p.access, p.reminder]));
  const lo = Math.min(0, ...es.map((e) => e.lo));
  const hi = Math.max(0, ...es.map((e) => e.hi));
  const pad = (hi - lo) * 0.04;
  return [lo - pad, hi + pad, cols.includes('teacher') ? 0.5 : 0.1];
};

const Column: React.FC<{o: Outcome; cw: number; dom: [number, number, number]}> = ({o, cw, dom}) => {
  const PW = cw - LW - NW;
  const [d0, d1, step] = dom;
  const x = (v: number) => LW + ((v - d0) / (d1 - d0)) * PW;
  const grid = (y0: number, y1: number) =>
    ticks(d0, d1, step).map((v) => (
      <line key={v} x1={x(v)} x2={x(v)} y1={y0} y2={y1} stroke={v === 0 ? C.ink : C.rule} strokeWidth={v === 0 ? 2.5 : 1} />
    ));
  const row = (label: string, pr: Pair, y: number, head = false) => (
    <g key={label}>
      <text x={LW - 24} y={y + 10} textAnchor="end" fontSize={head ? 30 : 28} fontWeight={head ? 600 : 400} fill={C.ink}>
        {label}
      </text>
      {ARM.map(({k, col, dy}) => {
        const e = pr[k];
        return (
          <g key={k}>
            <rect x={x(e.lo)} y={y + dy - 3} width={x(e.hi) - x(e.lo)} height={6} fill={col} />
            <circle cx={x(e.b)} cy={y + dy} r={head ? 13 : 12} fill={col} stroke={C.paper} strokeWidth={2.5} />
            <text x={LW + PW + 24} y={y + dy + 8} fontSize={24} fill={col} style={{fontVariantNumeric: 'tabular-nums'}}>
              <tspan fontWeight={head ? 600 : 500}>{num(e.b)}</tspan>
              <tspan fontSize={19} baselineShift="super">
                {stars(e.p)}
              </tspan>
              <tspan fontSize={17} fill={C.mute} dx={10}>
                {pval(e.p)}
              </tspan>
            </text>
          </g>
        );
      })}
    </g>
  );
  const block = (m: Mod, sec: number) => {
    const [ya, yb] = rowsOf(sec);
    return (
      <g>
        <text x={0} y={sec} fontSize={26} fontWeight={600} fill={C.soft}>
          {MOD[m].head}
        </text>
        {grid(ya - ROW / 2, yb + ROW / 2 - 10)}
        {row(MOD[m].groups[0], A[o][m].a, ya)}
        {row(MOD[m].groups[1], A[o][m].b, yb)}
      </g>
    );
  };
  return (
    <svg width={cw} height={H} style={{overflow: 'visible', fontFamily: SANS, display: 'block'}}>
      <text x={0} y={HEAD_Y} fontSize={34} fontWeight={600} fill={C.ink}>
        {OUTCOME[o]}
      </text>
      {grid(ATE_Y - ROW / 2, ATE_Y + ROW / 2)}
      {row(o === 'teacher' ? 'All teachers' : 'All students', A[o].ate, ATE_Y, true)}
      <text x={LW} y={EQ_Y} fontSize={22} fill={C.soft}>
        Arms differ: {pval(A[o].ate.p_eq)}
        {stars(A[o].ate.p_eq)}
      </text>
      {block('aiuse', SEC1)}
      {block('perf', SEC2)}
      {ticks(d0, d1, step).map((v) => (
        <text key={v} x={x(v)} y={AXIS_Y} textAnchor="middle" fontSize={22} fill={C.soft}>
          {v === 0 ? '0' : num(v, 1)}
        </text>
      ))}
    </svg>
  );
};

export const ArmChart: React.FC<{cols: Outcome[]; children?: React.ReactNode}> = ({cols, children}) => {
  const dom = domain(cols);
  const cw = colW(cols.length);
  return (
    <div data-chart="" style={{position: 'absolute', top: TOP - 30, left: (1920 - WIDE) / 2, width: WIDE, textAlign: 'left', fontFamily: SANS}}>
      <div style={{display: 'flex', justifyContent: 'center', gap: 48, fontSize: 22, color: C.soft, marginBottom: 22}}>
        {ARM.map(({k, label, col}) => (
          <div key={k} style={{display: 'flex', alignItems: 'center', gap: 12}}>
            <span style={{width: 18, height: 18, borderRadius: 9, background: col, display: 'inline-block'}} />
            {label}
          </div>
        ))}
      </div>
      <div style={{display: 'flex', gap: GAP}}>
        {cols.map((o) => (
          <Column key={o} o={o} cw={cw} dom={dom} />
        ))}
      </div>
      <div style={{marginTop: 14}}>
        <Caption left={0} width={WIDE} />
      </div>
      <div style={{textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>{children}</div>
    </div>
  );
};
