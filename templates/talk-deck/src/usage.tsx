import React from 'react';
import data from './data.json';
import {C, SANS, Slide, Step, SwapTitle, fade, notes, slide, useShown, useStep} from './ui';

// Usage slide: one takeaway at a time. Left, the takeaway as a big number and one line; right, the chart behind it.
// Each key press crossfades both sides together; nothing changes position. Data: src/data.json `chats`
// (tool logs, built by scripts/build_data.py).

const ch = data.chats;
const N = ch.n;
const pct = (n: number) => `${Math.round((n / N) * 100)}%`;
type Grp = keyof typeof ch.groups;

const GRP: Record<Grp, {label: string; col: string}> = {
  TM: {label: 'Finished materials', col: C.teach},
  ISF: {label: 'Teaching advice', col: C.support},
  GU: {label: 'General chat', col: C.general},
};
const SUBLABEL: Record<string, string> = {
  'Lecture Material Prep': 'Lecture material',
  'Homework & Exams': 'Homework and exams',
  'Syllabus Design': 'Syllabus design',
  'Student Report/Grading': 'Student reports',
  Differentiation: 'Differentiation',
  'Misconception Correction': 'Misconceptions',
  'Student Stress Mgmt': 'Student stress',
  'Feedback Tool': 'Feedback',
  'Teacher Wellbeing': 'Teacher wellbeing',
  'Performance Analysis': 'Performance analysis',
  'Student Support': 'Student support',
};
const FADED = 0.25;
const RIGHT_W = 900;
const BODY_H = 640;
const LEFT_TOP = 170;

// Opacity of build `i` of a slide whose builds replace each other: in from `i`, out at `i + 1`.
const useOnly = (i: number, last: boolean) => {
  const a = useShown(i);
  const b = useShown(i + 1);
  return last ? a : a * (1 - b);
};

// The takeaway: number on top, one short line under it.
const Takeaway: React.FC<{v: string; color?: string; children: React.ReactNode}> = ({v, color = C.ink, children}) => (
  <div>
    <div style={{fontSize: 150, fontWeight: 300, lineHeight: 0.9, color}}>{v}</div>
    <div style={{fontSize: 32, lineHeight: 1.35, marginTop: 28}}>{children}</div>
  </div>
);

// Stacked bar of the three groups, then the sub-categories; the group in focus at full colour, the rest faded.
// `sel` = 0 for finished materials in focus, 1 for teaching advice, so the highlight crossfades. `subs` = opacity
// of the sub-category bars, whose space is kept before they arrive.
const Categories: React.FC<{sel: number; subs: number}> = ({sel, subs}) => {
  const {live} = useStep();
  const op = (g: Grp) => (g === 'TM' ? 1 - (1 - FADED) * sel : g === 'ISF' ? FADED + (1 - FADED) * sel : FADED);
  const order: Grp[] = ['TM', 'ISF', 'GU'];
  let acc = 0;
  const stack = order.map((k) => {
    const s = {k, x: (acc / N) * RIGHT_W, w: (ch.groups[k] / N) * RIGHT_W};
    acc += ch.groups[k];
    return s;
  });
  const maxSub = Math.max(...ch.sub.map((s) => s.n));
  const t = fade(live);
  return (
    <div style={{width: RIGHT_W, textAlign: 'left'}}>
      <div style={{fontSize: 24, color: C.soft, marginBottom: 14}}>
        {N.toLocaleString('en-US')} conversations from {ch.teachers} teachers
      </div>
      <svg width={RIGHT_W} height={60} style={{display: 'block'}}>
        {stack.map((s) => (
          <g key={s.k} style={{opacity: op(s.k), transition: t}}>
            <rect x={s.x} y={0} width={s.w - 3} height={60} fill={GRP[s.k].col} />
            <text x={s.x + 14} y={41} fontSize={30} fontWeight={600} fill={s.k === 'GU' ? C.ink : C.paper}>
              {pct(ch.groups[s.k])}
            </text>
          </g>
        ))}
      </svg>
      <div style={{display: 'flex', gap: 30, fontSize: 22, marginTop: 14}}>
        {order.map((k) => (
          <div key={k} style={{display: 'flex', alignItems: 'center', gap: 10, opacity: op(k), transition: t}}>
            <div style={{width: 18, height: 18, background: GRP[k].col}} />
            <span style={{color: k === 'GU' ? C.soft : GRP[k].col}}>{GRP[k].label}</span>
          </div>
        ))}
      </div>
      <div style={{marginTop: 24, opacity: subs, transition: t}}>
        {ch.sub.map((s) => (
          <div key={s.label} style={{display: 'flex', alignItems: 'center', height: 38, fontSize: 24, opacity: op(s.grp as Grp), transition: t}}>
            <div style={{width: 270, textAlign: 'right', paddingRight: 18, color: C.ink, whiteSpace: 'nowrap'}}>{SUBLABEL[s.label] ?? s.label}</div>
            <div style={{height: 20, width: (s.n / maxSub) * 520, background: GRP[s.grp as Grp].col}} />
            <div style={{paddingLeft: 12, color: C.soft, fontVariantNumeric: 'tabular-nums'}}>{pct(s.n)}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Teacher prompts per conversation, all categories together: one equal-width bin per integer from 1 to CUT, no
// catch-all bin; the conversations beyond CUT are counted in a note instead. Bars are centred on their value; the median line runs through its bar's centre.
const Prompts: React.FC = () => {
  const HW = RIGHT_W - 80;
  const HH = 440;
  const CUT = 40;
  const bins = ch.prompts.slice(0, CUT);
  const top = CUT;
  const beyond = ch.prompts.slice(CUT).reduce((a, n) => a + n, 0);
  const max = Math.max(...bins);
  const bw = HW / top;
  const cx = (v: number) => (v - 0.5) * bw; // centre of the bar for value v
  const h = (n: number) => (n ? Math.max(2, (n / max) * (HH - 30)) : 0); // a single conversation stays visible
  return (
    <div style={{width: RIGHT_W, textAlign: 'left'}}>
      <div style={{fontSize: 24, color: C.soft, marginBottom: 30}}>
        {N.toLocaleString('en-US')} conversations from {ch.teachers} teachers
      </div>
      <svg width={RIGHT_W} height={HH + 90} style={{display: 'block', overflow: 'visible'}}>
        <g transform="translate(80,0)">
          {bins.map((n, i) => (
            <rect key={i} x={i * bw + 0.5} y={HH - h(n)} width={bw - 1} height={h(n)} fill={C.alt} />
          ))}
          {[1, 10, 20, 30, 40].map((v) => (
            <text key={v} x={cx(v)} y={HH + 32} textAnchor="middle" fontSize={22} fill={C.soft}>
              {v}
            </text>
          ))}
          <text x={HW} y={HH - 70} textAnchor="end" fontSize={20} fill={C.soft}>
            {beyond} conversations with more than {CUT} prompts (up to {ch.prompts.length}) not shown
          </text>
          {[0, 100, 200, 300].map((v) => (
            <text key={v} x={-14} y={HH - h(v) + 7} textAnchor="end" fontSize={22} fill={C.soft}>
              {v}
            </text>
          ))}
          <line x1={0} x2={HW} y1={HH} y2={HH} stroke={C.ink} strokeWidth={1.5} />
          <text x={HW / 2} y={HH + 76} textAnchor="middle" fontSize={24} fill={C.soft}>
            Teacher prompts per conversation
          </text>
          <g transform={`translate(${cx(ch.median_prompts)},0)`}>
            <line y1={10} y2={HH} stroke={C.ink} strokeDasharray="5 5" strokeWidth={2} />
            <text x={14} y={34} fontFamily={SANS} fontWeight={500} fontSize={30} fill={C.ink}>
              median: {ch.median_prompts} prompts
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
};

// Builds: finished materials (stacked bar only), its sub-category bars, teaching advice, prompts per conversation.
// The title belongs to the category builds until the prompts arrive, then changes in place to its continuation.
// The deck splits these builds over three slides (see below) with the example conversations in between.
const UsageBody: React.FC = () => {
  const {live} = useStep();
  const s0 = 1 - useShown(2);
  const s1 = useOnly(2, false);
  const s2 = useOnly(3, true);
  const subs = useShown(1);
  const sel = useShown(2);
  const cats = 1 - s2;
  const t = fade(live);
  // Right cells centre their chart; left cells pin the number's top, so it sits still whatever the line length.
  const cell = (op: number, top?: number): React.CSSProperties => ({
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: top === undefined ? 'center' : 'flex-start',
    paddingTop: top,
    opacity: op,
    transition: t,
  });
  return (
    <Slide n={10} title={<SwapTitle a="Teachers asked for finished materials" b="…and rarely iterated on them" at={3} />}>
      <div style={{display: 'flex', gap: 80, width: 1600, height: BODY_H, textAlign: 'left'}}>
        <div style={{position: 'relative', width: 620}}>
          <div style={cell(s0, LEFT_TOP)}>
            <Takeaway v={pct(ch.groups.TM)} color={C.teach}>
              of conversations asked for <span style={{color: C.teach}}>finished materials</span>: lectures, homework, exams, syllabi
            </Takeaway>
          </div>
          <div style={cell(s1, LEFT_TOP)}>
            <Takeaway v={pct(ch.groups.ISF)} color={C.support}>
              asked for <span style={{color: C.support}}>teaching advice</span>: differentiation, misconceptions, feedback
            </Takeaway>
          </div>
          <div style={cell(s2, LEFT_TOP)}>
            <Takeaway v={String(ch.median_prompts)}>teacher prompts in the median conversation: little back-and-forth</Takeaway>
          </div>
        </div>
        <div style={{position: 'relative', width: RIGHT_W}}>
          <div style={cell(cats)}>
            <Categories sel={sel} subs={subs} />
          </div>
          <div style={cell(s2)}>
            <Prompts />
          </div>
        </div>
      </div>
    </Slide>
  );
};

// One usage slide showing builds `from`..`to` of UsageBody, so the three parts share one layout and read as one
// slide continuing: A = finished materials (bar, then sub-categories), B = teaching advice, C = prompts.
const part = (from: number, to: number) =>
  slide(to - from, () => {
    const {live, t} = useStep();
    return (
      <Step.Provider value={{live, t: Math.min(t + from, to)}}>
        <UsageBody />
      </Step.Provider>
    );
  });
export const UsageFinished = notes(
  part(0, 1),
  "Paper's labels: teaching material preparation (finished materials), instructional support (teaching advice), general use (general chat).",
);
export const UsageAdvice = part(2, 2);
export const UsagePrompts = part(3, 3);
