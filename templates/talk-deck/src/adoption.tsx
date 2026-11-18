import React from 'react';
import a from './adoption.json';
import {C, Reveal, SANS, Slide, fade, slide, useShown, useStep} from './ui';

// Tool adoption among treated teachers (data: src/adoption.json, built by scripts/build_adoption.py).
// Build 0: share of treated teachers with at least one conversation. Builds 1-3: the per-teacher histograms, zeros
// included, one per key press (conversations, prompts, words). All three keep their space from the start.

type Dist = (typeof a.dist)['convs'];

// True histogram: equal-width bins on a linear x-axis from 0 to the maximum, contiguous bars, y = number of teachers.
// Non-users (value 0) sit in the first bin, shaded light grey. Median = dashed line at its true x position.
const W = 470;
const H = 230;
const nice = (v: number) => {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= v)!;
};
const fmt = (v: number) => (Number.isInteger(v) ? v.toLocaleString('en-US') : v.toFixed(1));

const Panel: React.FC<{title: string; d: Dist}> = ({title, d}) => {
  const span = d.counts.length * d.w;
  const sx = (v: number) => (v / span) * W;
  const ymax = Math.ceil(Math.max(...d.counts) / 10) * 10;
  const sy = (n: number) => H - (n / ymax) * H;
  const bw = sx(d.w);
  const xstep = nice(span / 5);
  const xticks = Array.from({length: Math.floor(span / xstep) + 1}, (_, i) => i * xstep);
  const ystep = ymax > 30 ? 20 : 10;
  const yticks = Array.from({length: Math.floor(ymax / ystep) + 1}, (_, i) => i * ystep);
  const mx = sx(d.median);
  return (
    <div style={{width: W + 60, textAlign: 'left'}}>
      <div style={{fontSize: 28, marginBottom: 40, paddingLeft: 60}}>{title}</div>
      <svg width={W + 60} height={H + 50} style={{overflow: 'visible', fontFamily: SANS}}>
        <g transform="translate(60,0)">
          {yticks.map((v) => (
            <g key={v}>
              <line x1={0} x2={W} y1={sy(v)} y2={sy(v)} stroke={C.rule} strokeWidth={1} />
              <text x={-12} y={sy(v) + 8} fontSize={24} fill={C.soft} textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          {d.counts.map((n, i) => (
            <rect key={i} x={i * bw} y={sy(n)} width={bw} height={H - sy(n)} fill={C.ai} />
          ))}
          <rect x={0} y={sy(d.zeros)} width={bw} height={H - sy(d.zeros)} fill={C.faint} />
          <line x1={0} x2={W} y1={H} y2={H} stroke={C.soft} strokeWidth={2} />
          {xticks.map((v) => (
            <text key={v} x={sx(v)} y={H + 34} fontSize={24} fill={C.ink} textAnchor="middle">
              {fmt(v)}
            </text>
          ))}
          <line x1={mx} x2={mx} y1={-30} y2={H} stroke={C.soft} strokeWidth={3} strokeDasharray="8 6" />
          <text x={mx + 10} y={-10} fontSize={24} fill={C.ink}>
            median {fmt(d.median)}
          </text>
        </g>
      </svg>
    </div>
  );
};

const PANELS: [string, Dist][] = [
  ['Conversations per teacher', a.dist.convs],
  ['Prompts per teacher', a.dist.prompts],
  ['Words written per teacher', a.dist.words],
];

export const ToolAdoption = slide(PANELS.length, () => {
  const {live} = useStep();
  const first = useShown(1);
  const pct = `${Math.round(a.pct_users * 100)}%`;
  return (
    <Slide n={10} title="Most teachers did adopt the AI tool">
      <div style={{fontSize: 150, fontWeight: 300, lineHeight: 0.9}}>{pct}</div>
      <div style={{fontSize: 32, marginTop: 14}}>of treated teachers had at least one conversation</div>
      <div style={{display: 'flex', gap: 20, marginTop: 48}}>
        {PANELS.map(([title, d], i) => (
          <Reveal key={title} at={i + 1}>
            <Panel title={title} d={d} />
          </Reveal>
        ))}
      </div>
      <div style={{display: 'flex', alignItems: 'center', gap: 12, fontSize: 24, color: C.soft, marginTop: 10, opacity: first, transition: fade(live)}}>
        <div style={{width: 18, height: 18, background: C.faint}} />
        never used the tool ({a.n_treated - a.users} teachers)
      </div>
    </Slide>
  );
});
