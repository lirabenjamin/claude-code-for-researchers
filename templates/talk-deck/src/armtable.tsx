import React from 'react';
import arms from './arms.json';
import diffs from './arm_diffs.json';
import adoption from './adoption.json';
import usage from './usage_arms.json';
import {C} from './ui';

// Two backup tables: the two AI arms side by side, with tests that the arms differ.
// Adoption: src/adoption.json `arms` (scripts/build_adoption.py) for levels and the used / conversations tests;
//   src/usage_arms.json `teacher` (scripts/build_usage_arms.py) for the prompts / words per teacher tests.
// Usage: src/usage_arms.json (scripts/build_usage_arms.py).
// Outcomes: src/arms.json (scripts/build_arms.py) for effects vs control; src/arm_diffs.json (scripts/build_arm_diffs.py)
//   for Reminder - Access with its CI (p = arms.json's p_eq, the Wald test).

const star = (p: number) => (p < 0.001 ? '***' : p < 0.01 ? '**' : p < 0.05 ? '*' : p < 0.1 ? '†' : '');
const pf = (p: number) => (p >= 0.995 ? '1.00' : p < 0.001 ? '<.001' : p.toFixed(p < 0.01 ? 3 : 2).replace(/^0/, ''));
const sd = (b: number) => (b < 0 ? '−' : '+') + Math.abs(b).toFixed(2);
const sgn = (b: number) => (b < 0 ? '−' : '') + Math.abs(b).toFixed(2);
const pct = (k: number, n: number) => `${Math.round((100 * k) / n)}%`;
const num = (x: number) => (Number.isInteger(x) ? x.toLocaleString('en-US') : x.toFixed(1));

const GRAY = C.gray;
const MAIN = 27;
const SMALL = 21;

const Sub: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{fontSize: SMALL, color: GRAY, marginTop: 2}}>{children}</div>
);
const Light: React.FC<{children: React.ReactNode}> = ({children}) => (
  <span style={{fontSize: SMALL + 2, color: GRAY, marginLeft: 10}}>{children}</span>
);
// A p-value: bold black when below .05 (also inside grey text), plain otherwise.
const P: React.FC<{p: number}> = ({p}) => <span style={p < 0.05 ? {fontWeight: 700, color: C.ink} : undefined}>{pf(p)}</span>;

type Row = {label: string; a: React.ReactNode; r: React.ReactNode; d: React.ReactNode};
type Group = {head: string; note?: string; rows: Row[]};

const TD: React.CSSProperties = {padding: '7px 18px', fontSize: MAIN, whiteSpace: 'nowrap', verticalAlign: 'top'};
const RULE = `1px solid ${C.rule}`;

const Table: React.FC<{cols: string[]; groups: Group[]}> = ({cols, groups}) => (
  <table style={{borderCollapse: 'collapse', textAlign: 'left', color: C.ink}}>
    <thead>
      <tr style={{borderTop: `2px solid ${C.ink}`, borderBottom: `1px solid ${C.ink}`}}>
        {cols.map((h, i) => (
          <th key={h} style={{...TD, fontWeight: 600, textAlign: i === 3 ? 'right' : 'left'}}>
            {h}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {groups.map((g, gi) => {
        const single = g.rows.length === 1;
        const head = (
          <td style={{...TD, fontWeight: 700, paddingTop: 14}}>
            {g.head}
            {g.note && <span style={{fontWeight: 400, fontSize: SMALL + 2, color: GRAY, marginLeft: 16}}>{g.note}</span>}
          </td>
        );
        const cells = (r: Row, pad: number) => (
          <>
            <td style={{...TD, paddingTop: pad}}>{r.a}</td>
            <td style={{...TD, paddingTop: pad}}>{r.r}</td>
            <td style={{...TD, paddingTop: pad, textAlign: 'right'}}>{r.d}</td>
          </>
        );
        const top = gi > 0 ? RULE : undefined;
        if (single)
          return (
            <tr key={g.head} style={{borderTop: top}}>
              {head}
              {cells(g.rows[0], 14)}
            </tr>
          );
        return (
          <React.Fragment key={g.head}>
            <tr style={{borderTop: top}}>
              {head}
              <td colSpan={3} />
            </tr>
            {g.rows.map((r) => (
              <tr key={r.label}>
                <td style={{...TD, paddingLeft: 46}}>{r.label}</td>
                {cells(r, 7)}
              </tr>
            ))}
          </React.Fragment>
        );
      })}
      <tr style={{borderTop: `2px solid ${C.ink}`}}>
        <td colSpan={4} />
      </tr>
    </tbody>
  </table>
);

const Caption: React.FC<{lines: React.ReactNode[]}> = ({lines}) => (
  <div style={{marginTop: 12, maxWidth: 1700, fontSize: 20, lineHeight: 1.45, color: GRAY, textAlign: 'center'}}>
    {lines.map((l, i) => (
      <div key={i}>{l}</div>
    ))}
  </div>
);

// ---- Adoption and usage (treated teachers only) ----------------------------------------------------------------
const A = adoption.arms;
const U = usage;
const mm = (s: {median: number; mean: number}) => `median ${num(s.median)}, mean ${num(s.mean)}`;
// Main test, then the clustered-regression p on means, small and grey underneath.
const Two: React.FC<{p: number; means?: number}> = ({p, means}) => (
  <>
    <P p={p} />
    {means !== undefined && (
      <Sub>
        means: <P p={means} />
      </Sub>
    )}
  </>
);
const TREATED = 'Treated teachers only; no control comparison';

const ADOPTION: Group[] = [
  {
    head: 'Adoption',
    note: TREATED,
    rows: [
      {
        label: 'Used the tool at least once',
        a: <>{pct(A.access.users, A.access.n_treated)}<Light>{A.access.users}/{A.access.n_treated}</Light></>,
        r: <>{pct(A.reminder.users, A.reminder.n_treated)}<Light>{A.reminder.users}/{A.reminder.n_treated}</Light></>,
        d: <Two p={A.tests.adopt_fisher_p} means={A.tests.adopt_lpm_p} />,
      },
      {label: 'Conversations per teacher', a: mm(A.access.convs), r: mm(A.reminder.convs), d: <Two p={A.tests.convs_mwu_p} means={A.tests.convs_ols_p} />},
      {label: 'Prompts per teacher', a: mm(A.access.prompts), r: mm(A.reminder.prompts), d: <Two p={U.teacher.prompts.mwu_p} means={U.teacher.prompts.ols_p} />},
      {label: 'Words written per teacher', a: mm(A.access.words), r: mm(A.reminder.words), d: <Two p={U.teacher.words.mwu_p} means={U.teacher.words.ols_p} />},
    ],
  },
  {
    head: 'Usage',
    note: 'Conversations of treated teachers',
    rows: [
      {
        label: 'Share finished materials',
        a: <>{pct(U.access.tm, U.access.conversations)}<Light>{U.access.tm}/{U.access.conversations}</Light></>,
        r: <>{pct(U.reminder.tm, U.reminder.conversations)}<Light>{U.reminder.tm}/{U.reminder.conversations}</Light></>,
        d: <Two p={U.tests.tm_lpm_p} />,
      },
      {
        label: 'Share teaching advice',
        a: <>{pct(U.access.isf, U.access.conversations)}<Light>{U.access.isf}/{U.access.conversations}</Light></>,
        r: <>{pct(U.reminder.isf, U.reminder.conversations)}<Light>{U.reminder.isf}/{U.reminder.conversations}</Light></>,
        d: <Two p={U.tests.isf_lpm_p} />,
      },
      {
        label: 'Prompts per conversation',
        a: `median ${num(U.access.prompts_median)}, mean ${num(U.access.prompts_mean)}`,
        r: `median ${num(U.reminder.prompts_median)}, mean ${num(U.reminder.prompts_mean)}`,
        d: <Two p={U.tests.prompts_mwu_teacher_p} means={U.tests.prompts_ols_p} />,
      },
    ],
  },
];

export const ArmAdoptionTable: React.FC = () => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    <Table cols={['Outcome', 'AI Access', 'AI Access + Reminder', 'Arms differ (p)']} groups={ADOPTION} />
    <Caption
      lines={[
        <>
          Treated teachers in the analytic sample: AI Access {A.access.n_treated}, AI Access + Reminder {A.reminder.n_treated} (non-users count as zero);{' '}
          {U.access.conversations} and {U.reminder.conversations} conversations.
        </>,
        <>Used the tool: Fisher’s exact test. Per-teacher counts: Mann–Whitney. Prompts per conversation: Mann–Whitney on teacher medians.</>,
        <>Means: OLS, SEs clustered by school–department (per teacher) or by teacher (per conversation). Shares: linear probability model clustered by teacher.</>,
      ]}
    />
  </div>
);

// ---- Outcomes vs control ------------------------------------------------------------------------------------------
type K = 'intrinsic' | 'confidence' | 'grades' | 'teacher';
type Est = {b: number; lo: number; hi: number; p: number};
const ci = (r: Est) => `[${sgn(r.lo)}, ${sgn(r.hi)}]`;
const Eff: React.FC<{r: Est}> = ({r}) => (
  <>
    {sd(r.b)}
    <span style={{display: 'inline-block', width: 28, textAlign: 'left'}}>{star(r.p)}</span>
    <Light>p = {pf(r.p)}</Light>
    <Sub>{ci(r)}</Sub>
  </>
);
const Diff: React.FC<{k: K}> = ({k}) => {
  const d = diffs[k];
  return (
    <>
      {sd(d.b)} <span style={{fontSize: SMALL + 2, color: GRAY}}>{ci(d)}</span>
      <Sub>
        p = <P p={arms[k].ate.p_eq} />
      </Sub>
    </>
  );
};
const row = (label: string, k: K): Row => ({label, a: <Eff r={arms[k].ate.access} />, r: <Eff r={arms[k].ate.reminder} />, d: <Diff k={k} />});

const OUTCOMES: Group[] = [
  {head: 'Intrinsic motivation and confidence', rows: [row('Intrinsic motivation', 'intrinsic'), row('Confidence', 'confidence')]},
  {head: 'Standardized test scores', rows: [row('Standardized test scores', 'grades')]},
  {head: 'Teacher beliefs', rows: [row('Teacher beliefs about AI', 'teacher')]},
];

const n = (k: K) =>
  `AI Access ${arms[k].ate.access.n.toLocaleString('en-US')}, AI Access + Reminder ${arms[k].ate.reminder.n.toLocaleString('en-US')}, control ${arms[k].ate.n_control.toLocaleString('en-US')}`;

export const ArmOutcomeTable: React.FC = () => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
    <Table cols={['Outcome', 'AI Access', 'AI Access + Reminder', 'Reminder − Access']} groups={OUTCOMES} />
    <Caption
      lines={[
        <>N, student–course survey responses: {n('intrinsic')}.</>,
        <>N, student–course test scores: {n('grades')}. N, belief-survey teachers: {n('teacher')}.</>,
        <>Effects in SD vs control, 95% CI in brackets: OLS on both arm indicators, baseline control for test scores and beliefs.</>,
        <>Arm difference: Wald test of equal effects. SEs clustered by school–department.</>,
      ]}
    />
  </div>
);
