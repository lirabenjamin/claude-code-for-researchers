import React from 'react';
import data from './data.json';
import {ANIMATE, C, SANS, useShown, useStep} from './ui';

// Charts drawn from the Zenodo replication package (src/data.json, built by scripts/build_data.py).
// In the live deck they answer to hover and clicks; key presses move them through their builds.

type Est = {b: number; lo: number; hi: number; p: number; n: number};
type Outcome = keyof typeof data.effects;

const num = (x: number, d = 3) => `${x < 0 ? '−' : x > 0 ? '+' : ''}${Math.abs(x).toFixed(d)}`;
// Three decimals, or four when rounding would cross a star threshold (p = .0998 must not read as .100 with a dagger).
export const pval = (p: number) => {
  if (p < 0.001) return 'p < .001';
  const d = stars(Number(p.toFixed(3))) === stars(p) ? 3 : 4;
  return `p = ${p.toFixed(d).replace(/^0/, '')}`;
};
// Significance marks, computed from each estimate's p-value in data.json.
export const stars = (p: number) => (p < 0.001 ? '***' : p < 0.01 ? '**' : p < 0.05 ? '*' : p < 0.1 ? '†' : '');
const P_FILL = C.mute;
const sig = (e: Est) => e.lo > 0 || e.hi < 0;

// The estimate label to the right of each row, centred on the row at `y`: effect size with raised stars, and the
// p-value in small light type underneath (stacked, so the plot can take the width).
export const EstLabel: React.FC<{x: number; y: number; est: Est; size: number; weight: number}> = ({x, y, est, size, weight}) => (
  <g style={{fontVariantNumeric: 'tabular-nums'}}>
    <text x={x} y={y + 2} fontSize={size} fill={C.ink}>
      <tspan fontWeight={weight}>{num(est.b)}</tspan>
      <tspan fontSize={size * 0.8} baselineShift="super">
        {stars(est.p)}
      </tspan>
    </text>
    <text x={x} y={y + 2 + size * 0.8} fontSize={size * 0.68} fill={P_FILL}>
      {pval(est.p)}
    </text>
  </g>
);

// Chart caption: what the axis shows. Stars sit on the estimates; there is no star legend.
export const Caption: React.FC<{left: number; width: number}> = ({left, width}) => (
  <div style={{marginLeft: left, width, textAlign: 'center', fontSize: 22, color: C.soft}}>
    Standard deviations. Bars are 95% CIs
  </div>
);
const comma = (n: number) => n.toLocaleString('en-US');
const ticks = (lo: number, hi: number, step: number) => {
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v * 100) / 100);
  return out;
};
// Marks glide to their new positions and fade in or out, but only when ANIMATE (src/ui.tsx) is on; otherwise instant.
const transition = (live: boolean, ms = 650) => (live && ANIMATE ? `transform ${ms}ms cubic-bezier(.3,.7,.2,1), opacity 250ms` : 'none');

const Tip: React.FC<{x: number; y: number; children: React.ReactNode}> = ({x, y, children}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      transform: 'translate(-50%, calc(-100% - 14px))',
      background: C.ink,
      color: C.paper,
      fontSize: 22,
      lineHeight: 1.4,
      padding: '12px 18px',
      borderRadius: 4,
      pointerEvents: 'none',
      whiteSpace: 'nowrap',
      fontVariantNumeric: 'tabular-nums',
      zIndex: 5,
    }}
  >
    {children}
  </div>
);

// ---------------------------------------------------------------------------------------------
// Item chart: the two survey composites, then the five items under them.

const GROUPS: {key: Outcome; label: string; items: [keyof typeof data.items, string][]}[] = [
  {key: 'intrinsic', label: 'Intrinsic motivation', items: [['importance', 'Subject is important'], ['enjoyable', 'Class is enjoyable'], ['interest', 'Subject is interesting']]},
  {key: 'confidence', label: 'Confidence', items: [['confidence', 'I am doing well'], ['progress', 'I am making progress']]},
];

// Single items sit behind the composites: same marks, drawn fainter.
const ITEM_OPACITY = 0.45;

export const ItemChart: React.FC<{at?: number}> = ({at = 0}) => {
  const {live} = useStep();
  const itemsShown = useShown(at + 1);
  const [closed, setClosed] = React.useState<Record<string, boolean>>({});
  const [hover, setHover] = React.useState<string | null>(null);
  const LW = 330; // just wider than the longest label, so the visible chart sits centred
  const PW = 900;
  const d0 = -0.32;
  const d1 = 0.06;
  const x = (v: number) => ((v - d0) / (d1 - d0)) * PW;
  type R = {id: string; label: string; est: Est; head: boolean; group: string};
  const rows: R[] = [];
  GROUPS.forEach((g) => {
    rows.push({id: g.key, label: g.label, est: data.effects[g.key].ate, head: true, group: g.key});
    if (!closed[g.key]) g.items.forEach(([k, l]) => rows.push({id: k, label: l, est: data.items[k], head: false, group: g.key}));
  });
  let y = 30;
  const ys = rows.map((r) => {
    const here = y + (r.head && y > 30 ? 30 : 0);
    y = here + (r.head ? 74 : 62);
    return here;
  });
  const H = 560;
  const hov = rows.find((r) => r.id === hover);
  return (
    <div style={{position: 'relative', height: H + 70, fontFamily: SANS, textAlign: 'left'}}>
      <svg width={LW + PW + 230} height={H} style={{overflow: 'visible'}}>
        <g transform={`translate(${LW},0)`}>
          {ticks(d0, d1, 0.1).map((v) => (
            <g key={v} transform={`translate(${x(v)},0)`}>
              <line y1={0} y2={H - 44} stroke={v === 0 ? C.ink : C.rule} strokeWidth={v === 0 ? 2 : 1} />
              <text y={H - 12} textAnchor="middle" fontSize={22} fill={C.soft}>
                {v === 0 ? '0' : num(v, 1)}
              </text>
            </g>
          ))}
        </g>
        {rows.map((r, i) => {
          const op = r.head ? 1 : ITEM_OPACITY * itemsShown;
          const col = sig(r.est) ? C.ai : C.faint;
          return (
            <g
              key={r.id}
              style={{opacity: op, transform: `translateY(${ys[i]}px)`, transition: transition(live, 450)}}
              onMouseEnter={() => setHover(r.id)}
              onMouseLeave={() => setHover(null)}
              onClick={() => live && r.head && setClosed({...closed, [r.id]: !closed[r.id]})}
            >
              <rect x={0} y={-30} width={LW + PW + 230} height={60} fill={hover === r.id ? C.card : 'transparent'} style={{cursor: live && r.head ? 'pointer' : 'default'}} />
              <text x={LW - 40} y={9} textAnchor="end" fontSize={r.head ? 31 : 27} fontWeight={r.head ? 600 : 400} fill={r.head ? C.ink : C.soft}>
                {r.label}
                {live && r.head ? (closed[r.id] ? '  +' : '  −') : ''}
              </text>
              <rect x={LW + x(r.est.lo)} y={-3} width={x(r.est.hi) - x(r.est.lo)} height={6} fill={C.ink} />
              <circle cx={LW + x(r.est.b)} r={r.head ? 16 : 12} fill={col} stroke={C.paper} strokeWidth={3} />
              <EstLabel x={LW + PW + 40} y={9} est={r.est} size={26} weight={r.head ? 600 : 400} />
            </g>
          );
        })}
      </svg>
      {hov && (
        <Tip x={LW + x(hov.est.b)} y={ys[rows.indexOf(hov)] - 10}>
          <b>{num(hov.est.b)} SD</b>, 95% CI [{num(hov.est.lo)}, {num(hov.est.hi)}]<br />{pval(hov.est.p)}
        </Tip>
      )}
      <Caption left={LW} width={PW} />
    </div>
  );
};

// ---------------------------------------------------------------------------------------------
// Test-score histogram: every experiment-period standardized test score, both arms pooled, in 1-point bins
// (bin k = scores from k to under k + 1; 100 is its own bin). One grey series; y = share of scores. The ceiling build
// shades the 95-100 band (outlined) and turns its bars near-black.

export const ExamHistogram: React.FC<{at?: number}> = ({at = 0}) => {
  const {live} = useStep();
  const ceiling = useShown(at + 1);
  const [hover, setHover] = React.useState<number | null>(null);
  const pd = data.exam.pooled;
  const sh = pd.counts.map((c) => c / pd.n);
  const W = 1500;
  const H = 440;
  const X0 = 0;
  const X1 = 101; // the 100 bin ends at 101
  const x = (v: number) => ((v - X0) / (X1 - X0)) * W;
  const YMAX = 0.12;
  const y = (s: number) => (s / YMAX) * H;
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  return (
    <div style={{position: 'relative', fontFamily: SANS, textAlign: 'left', marginLeft: 70}}>
      <svg width={W} height={H + 90} style={{overflow: 'visible'}}>
        <rect x={x(95)} y={0} width={x(X1) - x(95)} height={H} fill={C.band} stroke={C.ink} strokeWidth={1.5} opacity={ceiling} style={{transition: transition(live)}} />
        {[0, 0.02, 0.04, 0.06, 0.08, 0.1, 0.12].map((v) => (
          <g key={v}>
            <line x1={0} x2={W} y1={H - y(v)} y2={H - y(v)} stroke={C.rule} strokeWidth={v ? 1 : 0} />
            <text x={-14} y={H - y(v) + 7} textAnchor="end" fontSize={20} fill={C.soft}>
              {pct(v)}
            </text>
          </g>
        ))}
        {sh.map((s, i) => {
          const v = pd.lo + i;
          return (
            <rect
              key={v}
              x={x(v)}
              y={H - y(s)}
              width={x(v + 1) - x(v)}
              height={y(s)}
              fill={hover === i ? C.ink : v >= 95 && ceiling > 0.5 ? C.barHi : C.bar}
              style={{transition: live && ANIMATE ? 'fill 250ms ease' : 'none'}}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          );
        })}
        <line x1={0} x2={W} y1={H} y2={H} stroke={C.ink} strokeWidth={1.5} />
        {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((v) => (
          <text key={v} x={x(v + 0.5)} y={H + 32} textAnchor="middle" fontSize={22} fill={C.soft}>
            {v}
          </text>
        ))}
        <text x={W / 2} y={H + 78} textAnchor="middle" fontSize={24} fill={C.soft}>
          Standardized test score
        </text>
        <text x={-70} y={-24} fontSize={22} fill={C.soft}>
          Share of scores
        </text>
      </svg>
      <div
        style={{
          position: 'absolute',
          right: x(X1) - x(95) + 40,
          top: 40,
          width: 520,
          textAlign: 'right',
          fontSize: 34,
          lineHeight: 1.3,
          opacity: ceiling,
          transition: transition(live),
        }}
      >
        <b>{pct(pd.ge95)}</b> scored 95 or more; <b>{pct(pd.eq100)}</b> scored exactly 100.
      </div>
      {hover !== null && (
        <Tip x={x(pd.lo + hover + 0.5)} y={H - y(sh[hover]) - 6}>
          Score {pd.lo + hover === 100 ? '100' : `${pd.lo + hover} to under ${pd.lo + hover + 1}`}: {(sh[hover] * 100).toFixed(1)}% (
          {comma(pd.counts[hover])})
        </Tip>
      )}
    </div>
  );
};
