import React from 'react';
import d from './scatter.json';
import {C, SANS, Slide, fade, slide, useShown, useStep} from './ui';

// Backup: two descriptive teacher-level scatterplots (data: src/scatter.json, built by scripts/build_scatter.py).
// One dot per treated teacher; y = mean intrinsic motivation of the teacher's surveyed students (SD units, as in the
// paper); dot area = number of linked students. Build 0: dots. Build 1: OLS line, 95% band and the fit numbers (top-right corner).

const W = 1100;
const H = 460;
const Y0 = -1;
const Y1 = 1;
const sy = (v: number) => H - ((v - Y0) / (Y1 - Y0)) * H;
const rad = (n: number) => 1.6 * Math.sqrt(n);
const num = (v: number, k = 2) => v.toFixed(k).replace('-', '−').replace(/^0\./, '.').replace(/^−0\./, '−.');
const pval = (p: number) => (p < 0.001 ? 'p < .001' : `p = ${num(p, p < 0.01 ? 3 : 2)}`);

type Fit = (typeof d)['A']['fit'];

const Scatter: React.FC<{
  pts: number[][];
  band: number[][];
  fit: Fit;
  sx: (v: number) => number;
  xticks: [number, string][];
  xlabel: string;
  slopeUnit: string;
  jitter?: number;
}> = ({pts, band, fit, sx, xticks, xlabel, slopeUnit, jitter = 0}) => {
  const {live} = useStep();
  const line = useShown(1);
  const up = band.map(([x, , , hi]) => `${sx(x)},${sy(hi)}`);
  const lo = band.map(([x, , l]) => `${sx(x)},${sy(l)}`).reverse();
  const stat = `r = ${num(fit.r)}, ${pval(fit.p)}`;
  const slopeTxt = `slope = ${num(fit.slope, 3)} SD per ${slopeUnit}`;
  const boxW = Math.max(stat.length * 12.5, slopeTxt.length * 9.5) + 28; // rough text widths at 24px / 18px
  return (
    <div style={{textAlign: 'left'}}>
      <svg width={W + 120} height={H + 100} style={{overflow: 'visible', fontFamily: SANS}}>
        <g transform="translate(110,10)">
          {[-1, -0.5, 0, 0.5, 1].map((v) => (
            <g key={v}>
              <line x1={0} x2={W} y1={sy(v)} y2={sy(v)} stroke={v === 0 ? C.faint : C.rule} strokeWidth={v === 0 ? 2 : 1} />
              <text x={-14} y={sy(v) + 8} fontSize={24} fill={C.soft} textAnchor="end">
                {v === 0 ? '0' : num(v, 1)}
              </text>
            </g>
          ))}
          <text transform={`translate(-82,${H / 2}) rotate(-90)`} fontSize={26} fill={C.ink} textAnchor="middle">
            Students' intrinsic motivation (SD)
          </text>
          {pts.map(([x, y, n], i) => (
            // Deterministic jitter spreads teachers who share an integer x; the fit uses the true x.
            <circle key={i} cx={sx(x + (jitter ? (((i * 37) % 11) / 10 - 0.5) * jitter : 0))} cy={sy(y)} r={rad(n)} fill="#9e9e9e" fillOpacity={0.35} stroke="#7a7a7a" strokeOpacity={0.5} strokeWidth={1} />
          ))}
          <g style={{opacity: line, transition: fade(live)}}>
            <polygon points={[...up, ...lo].join(' ')} fill={C.ink} fillOpacity={0.1} />
            <polyline points={band.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')} fill="none" stroke={C.ai} strokeWidth={4} />
            {/* Fit numbers in the top-right corner (y > .75 SD), which holds no dots on either slide. */}
            <rect x={W - 4 - boxW} y={4} width={boxW} height={66} rx={6} fill={C.paper} fillOpacity={0.85} />
            <text x={W - 16} y={32} fontSize={24} fill={C.mid} textAnchor="end">
              {stat}
            </text>
            <text x={W - 16} y={58} fontSize={18} fill={C.soft} textAnchor="end">
              {slopeTxt}
            </text>
          </g>
          <line x1={0} x2={W} y1={H} y2={H} stroke={C.soft} strokeWidth={2} />
          {xticks.map(([v, s]) => (
            <text key={v} x={sx(v)} y={H + 36} fontSize={24} fill={C.ink} textAnchor="middle">
              {s}
            </text>
          ))}
          <text x={W / 2} y={H + 82} fontSize={26} fill={C.ink} textAnchor="middle">
            {xlabel}
          </text>
        </g>
      </svg>
    </div>
  );
};

const Caption: React.FC<{n: number}> = ({n}) => (
  <div style={{position: 'absolute', bottom: 80, left: 0, right: 0, textAlign: 'center', fontSize: 20, color: C.cite}}>
    {`Descriptive; usage and beliefs were not randomized. N = ${n} treated teachers. Dot area = number of surveyed students.`}
  </div>
);

// A. x = change in the teacher's belief about AI's impact on students' learning (May minus baseline, 1-5 item).
const ax = (v: number) => ((v + 4.5) / 8) * W;
export const ScatterBeliefs = slide(1, () => (
  <Slide n={0} title="Teachers with less intrinsically motivated students did not grow more skeptical of AI">
    <Scatter
      pts={d.A.pts}
      band={d.A.band}
      fit={d.A.fit}
      sx={ax}
      xticks={[-4, -3, -2, -1, 0, 1, 2, 3].map((v) => [v, v > 0 ? `+${v}` : num(v, 0)])}
      xlabel="Change in teacher's belief about AI's impact on students' learning (May minus baseline)"
      slopeUnit="point"
      jitter={0.35}
    />
    <Caption n={d.n_A} />
  </Slide>
));

// B. x = the teacher's conversations with the tool on a log(1 + x) axis (fits better than linear); non-users at 0.
const lmax = Math.log1p(100);
const bx = (v: number) => (Math.log1p(v) / lmax) * W;
export const ScatterUsage = slide(1, () => (
  <Slide n={0} title="Students' intrinsic motivation did not fall with heavier AI use">
    <Scatter
      pts={d.B.pts}
      band={d.B.band.map(([l, ...r]) => [Math.expm1(l), ...r])}
      fit={d.B.fit}
      sx={bx}
      xticks={[0, 1, 3, 10, 30, 100].map((v) => [v, String(v)])}
      xlabel="Teacher's conversations with the AI tool (log scale; 0 = never used it)"
      slopeUnit="log(1 + conversations)"
    />
    <Caption n={d.n_with_students} />
  </Slide>
));
