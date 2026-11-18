import React from 'react';
import ex from './experience.json';
import {EstLabel, pval, stars} from './charts';
import {OUTCOME, Outcome, num, ticks} from './moderators';
import {C, SANS} from './ui';

// Exploratory backup (not preregistered): main effect by teacher experience, one small forest panel per outcome.
// Numbers come from src/experience.json, built by scripts/build_experience.py with the moderator specification of the
// outcome charts (src/data.json). Static: everything is visible from the first frame.

type Est = {b: number; lo: number; hi: number; p: number; n: number};
const E = ex.effects as Record<Outcome, {less: Est; more: Est; p_int: number}>;
const GROUPS = [
  ['less', 'Less experienced'],
  ['more', 'More experienced'],
] as const;

const PW_ALL = 770; // panel width; two panels plus GAP = 1600
const GAP = 60;
const LW = 250;
const NW = 140;
const HEAD_Y = 30;
const ROW_A = 92;
const ROW = 66;
const DIFF_Y = ROW_A + ROW + 66;
const AXIS_Y = DIFF_Y + 44;
const H = AXIS_Y + 8;

const domain = (os: Outcome[]): [number, number, number] => {
  const es = os.flatMap((o) => [E[o].less, E[o].more]);
  const lo = Math.min(0, ...es.map((e) => e.lo));
  const hi = Math.max(0, ...es.map((e) => e.hi));
  const pad = (hi - lo) * 0.04;
  return [lo - pad, hi + pad, os.includes('teacher') ? 0.5 : 0.1];
};
// Survey outcomes share one axis; test scores and teacher beliefs each get their own.
const DOM: Record<Outcome, [number, number, number]> = {
  intrinsic: domain(['intrinsic', 'confidence']),
  confidence: domain(['intrinsic', 'confidence']),
  grades: domain(['grades']),
  teacher: domain(['teacher']),
};

const Panel: React.FC<{o: Outcome}> = ({o}) => {
  const PW = PW_ALL - LW - NW;
  const [d0, d1, step] = DOM[o];
  const x = (v: number) => LW + ((v - d0) / (d1 - d0)) * PW;
  const e = E[o];
  const ys = [ROW_A, ROW_A + ROW];
  return (
    <svg width={PW_ALL} height={H} style={{overflow: 'visible', fontFamily: SANS, display: 'block'}}>
      <text x={0} y={HEAD_Y} fontSize={30} fontWeight={600} fill={C.ink}>
        {OUTCOME[o]}
      </text>
      {ticks(d0, d1, step).map((v) => (
        <line key={v} x1={x(v)} x2={x(v)} y1={ys[0] - ROW / 2} y2={ys[1] + ROW / 2 - 10} stroke={v === 0 ? C.ink : C.rule} strokeWidth={v === 0 ? 2.5 : 1} />
      ))}
      {GROUPS.map(([k, label], i) => {
        const est = e[k];
        const sig = est.lo > 0 || est.hi < 0;
        return (
          <g key={k}>
            <text x={LW - 20} y={ys[i] + 9} textAnchor="end" fontSize={26} fill={C.ink}>
              {label}
            </text>
            <rect x={x(est.lo)} y={ys[i] - 4} width={x(est.hi) - x(est.lo)} height={8} fill={C.ink} />
            <circle cx={x(est.b)} cy={ys[i]} r={14} fill={sig ? C.ai : C.faint} stroke={C.paper} strokeWidth={3} />
            <EstLabel x={LW + PW + 20} y={ys[i]} est={est} size={26} weight={500} />
          </g>
        );
      })}
      <text x={LW} y={DIFF_Y} fontSize={22} fill={C.soft}>
        Difference between groups, {pval(e.p_int)}
        {stars(e.p_int)}
      </text>
      {ticks(d0, d1, step).map((v) => (
        <text key={v} x={x(v)} y={AXIS_Y} textAnchor="middle" fontSize={22} fill={C.soft}>
          {v === 0 ? '0' : num(v, 1)}
        </text>
      ))}
    </svg>
  );
};

const OS: Outcome[] = ['intrinsic', 'confidence', 'grades', 'teacher'];

export const ExperienceGrid: React.FC = () => (
  <div style={{display: 'grid', gridTemplateColumns: `${PW_ALL}px ${PW_ALL}px`, columnGap: GAP, rowGap: 36, textAlign: 'left', marginTop: -20}}>
    {OS.map((o) => (
      <Panel key={o} o={o} />
    ))}
  </div>
);

// Caption, two lines: what was split and how many teachers fall in each group (numbers from the JSON).
export const experienceCaption = () => {
  const t = ex.teachers;
  const band = (b: string) => b.replace('-', '–');
  return [
    `Not preregistered. Experience is a 1–5 survey band (no year cut-points); groups: bands ${band(ex.split.less)} vs ${band(ex.split.more)}; N teachers ${t.less} vs ${t.more}.`,
    `${t.missing} of ${t.total} teachers have no baseline survey and are left out. Standard deviations; bars are 95% CIs.`,
  ];
};
