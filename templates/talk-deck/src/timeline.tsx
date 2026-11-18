import React from 'react';
import {C, fade, useShown, useStep} from './ui';

// Slide 8 study timeline, drawn as vector shapes and live text (no raster image).
// Four phases on one black axis; the intervention period is a solid bar, every other phase a dot. Every result in the
// deck uses the May endline, so the June follow-up (appendix-only, teachers) is left off.
// Builds: phase i (date, name, axis mark, lines) fades in at build i; the axis is there from the start, and each
// semester band arrives with its first phase.
const W = 1600;
const PHASES = [
  {w: 360, date: 'August–December 2024', name: 'Pre-period', lines: ['Baseline standardized test scores collected']},
  {w: 360, date: 'January 2025', name: 'Training', lines: ['Teachers receive AI training and complete questionnaires']},
  {
    w: 520,
    date: 'February–May 2025',
    name: 'Intervention Period',
    lines: ['Treated teachers use AI tool', 'Control teachers teach as usual', 'Standardized test scores collected'],
    bar: true,
  },
  {w: 360, date: 'May 2025', name: 'Endline', lines: ['Teachers and students complete questionnaires']},
];
const centers = PHASES.map((_, i) => PHASES.slice(0, i).reduce((s, p) => s + p.w, 0) + PHASES[i].w / 2);
const BAR = 190; // half-length of the Feb–May bar
const AXIS_H = 44;

// Semester band: Fall under the pre-period, Winter Break under training, Spring under the intervention and endline.
const BANDS = [
  {label: 'Fall Semester 2024', x0: 10, x1: PHASES[0].w - 10, at: 0},
  {label: 'Winter Break', x0: PHASES[0].w + 10, x1: PHASES[0].w + PHASES[1].w - 10, at: 1},
  {label: 'Spring Semester 2025', x0: PHASES[0].w + PHASES[1].w + 10, x1: W - 10, at: 2},
];

const Row: React.FC<{
  children: (p: (typeof PHASES)[number], i: number) => React.ReactNode;
  op: number[];
  live: boolean;
  style?: React.CSSProperties;
}> = ({children, op, live, style}) => (
  <div style={{display: 'flex', width: W, ...style}}>
    {PHASES.map((p, i) => (
      <div key={p.name} style={{width: p.w, padding: '0 14px', boxSizing: 'border-box', opacity: op[i], transition: fade(live)}}>
        {children(p, i)}
      </div>
    ))}
  </div>
);

export const Timeline: React.FC = () => {
  const {live} = useStep();
  const op = [useShown(0), useShown(1), useShown(2), useShown(3)];
  return (
    <div style={{width: W}}>
      <Row op={op} live={live} style={{fontSize: 26, color: C.soft}}>
        {(p) => <div style={{display: 'flex', justifyContent: 'center', whiteSpace: 'nowrap'}}>{p.date}</div>}
      </Row>
      <Row op={op} live={live} style={{fontSize: 40, fontWeight: 500, marginTop: 10, letterSpacing: -0.5}}>
        {(p) => p.name}
      </Row>
      <svg width={W} height={AXIS_H} viewBox={`0 0 ${W} ${AXIS_H}`} style={{display: 'block', marginTop: 14}}>
        <line x1={0} x2={W - 14} y1={AXIS_H / 2} y2={AXIS_H / 2} stroke={C.ink} strokeWidth={2} />
        <path d={`M ${W - 16} ${AXIS_H / 2 - 7} L ${W} ${AXIS_H / 2} L ${W - 16} ${AXIS_H / 2 + 7} Z`} fill={C.ink} />
        {PHASES.map((p, i) =>
          p.bar ? (
            <rect key={p.name} x={centers[i] - BAR} y={AXIS_H / 2 - 6} width={2 * BAR} height={12} fill={C.ai} style={{opacity: op[i], transition: fade(live)}} />
          ) : (
            <circle key={p.name} cx={centers[i]} cy={AXIS_H / 2} r={9} fill={C.ai} style={{opacity: op[i], transition: fade(live)}} />
          ),
        )}
      </svg>
      <Row op={op} live={live} style={{fontSize: 29, lineHeight: 1.35, marginTop: 14}}>
        {(p) =>
          p.lines.map((l, j) => (
            <div key={l} style={{marginTop: j === 2 ? 16 : 0}}>
              {l}
            </div>
          ))
        }
      </Row>
      <div style={{position: 'relative', width: W, height: 64, marginTop: 44}}>
        {BANDS.map((b) => (
          <div
            key={b.label}
            style={{
              position: 'absolute',
              left: b.x0,
              width: b.x1 - b.x0,
              height: '100%',
              background: C.well,
              color: C.soft,
              fontSize: 28,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: op[b.at],
              transition: fade(live),
            }}
          >
            {b.label}
          </div>
        ))}
      </div>
    </div>
  );
};
