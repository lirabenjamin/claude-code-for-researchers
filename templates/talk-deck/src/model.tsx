import React from 'react';
import {C, Reveal, Slide, slide} from './ui';

// Estimation slide: the main model, a plain-words legend (one line per key press), then the moderation model.
// Specification from the replication package: code/main/primary_2x2.py (run_reg, compute_panel) and
// code/main/primary_moderators_full.py (run_interaction). OLS, pooled AI indicator, no fixed effects, SEs clustered by
// school-department. Baseline control only for test scores (Term 1 score) and teacher beliefs (baseline belief).
// Math is hand-set: STIX (ships with macOS) with Times New Roman as fallback, real Greek, true sub/superscripts.

const MATH = '"STIX Two Text", STIXGeneral, "Times New Roman", serif';
const DIM = C.dim; // every term except the coefficient of interest

// Italic variable (Latin or Greek).
const V: React.FC<{children: React.ReactNode; em?: boolean}> = ({children, em}) => (
  <i style={{color: em ? C.ink : undefined, fontWeight: em ? 700 : undefined}}>{children}</i>
);
// Upright multi-letter name (AI, pre).
const R: React.FC<{children: React.ReactNode}> = ({children}) => <span style={{fontStyle: 'normal'}}>{children}</span>;
// Base with a subscript and/or superscript stacked on its right.
const S: React.FC<{base: React.ReactNode; sub?: React.ReactNode; sup?: React.ReactNode}> = ({base, sub, sup}) => (
  <span style={{whiteSpace: 'nowrap'}}>
    {base}
    <span style={{display: 'inline-flex', flexDirection: 'column', verticalAlign: sup && sub ? '0.5em' : sub ? '-0.28em' : '0.45em', fontSize: '0.62em', lineHeight: sup && sub ? 0.92 : 1.05, marginLeft: '0.04em', textAlign: 'left'}}>
      {sup && <span style={{paddingLeft: '0.18em'}}>{sup}</span>}
      {sub && <span>{sub}</span>}
    </span>
  </span>
);
const Op: React.FC<{children: React.ReactNode}> = ({children}) => <span style={{margin: '0 0.28em', fontStyle: 'normal'}}>{children}</span>;
const Dot = () => <span style={{margin: '0 0.08em'}}>·</span>;

const Y = <S base={<V>Y</V>} sub={<V>ic</V>} />;
const YPre = <S base={<V>Y</V>} sup={<R>pre</R>} sub={<V>ic</V>} />;
const AI = <S base={<R>AI</R>} sub={<V>d</V>} />;
const Eps = <S base={<V>ε</V>} sub={<V>ic</V>} />;

const Eq: React.FC<{size: number; children: React.ReactNode}> = ({size, children}) => (
  <div style={{fontFamily: MATH, fontSize: size, color: DIM, lineHeight: 1.3, whiteSpace: 'nowrap'}}>{children}</div>
);

const LEGEND: React.ReactNode[] = [
  <><i>i</i> student (or teacher), <i>c</i> course, <i>d</i> school–department (unit of randomization)</>,
  <><b style={{color: C.ink}}>β</b>: effect of giving teachers AI (intent-to-treat, both AI arms pooled)</>,
  <>γ: baseline control for test scores and teacher beliefs (students had no pre-survey)</>,
  <>Standard errors clustered by school–department</>,
];

// Builds: the main model, then one legend line per key press, then the moderation model.
export const EstimationSlide = slide(LEGEND.length + 1, () => (
  <Slide n={0} title="Estimation">
    <Eq size={76}>
      {Y}
      <Op>=</Op>
      <V>α</V>
      <Op>+</Op>
      <V em>β</V>
      <Dot />
      {AI}
      <Op>+</Op>
      <V>γ</V>
      <Dot />
      {YPre}
      <Op>+</Op>
      {Eps}
    </Eq>
    <div style={{marginTop: 34, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 28, color: C.soft, lineHeight: 1.3}}>
      {LEGEND.map((l, i) => (
        <Reveal key={i} at={i + 1}>
          {l}
        </Reveal>
      ))}
    </div>
    <Reveal at={LEGEND.length + 1} style={{marginTop: 64}}>
      <Eq size={50}>
        {Y}
        <Op>=</Op>
        <V>α</V>
        <Op>+</Op>
        <S base={<V>β</V>} sub="1" />
        <Dot />
        {AI}
        <Op>+</Op>
        <S base={<V>β</V>} sub="2" />
        <Dot />
        <V>M</V>
        <Op>+</Op>
        <S base={<V em>β</V>} sub={<b style={{color: C.ink}}>3</b>} />
        <Dot />
        <span style={{fontStyle: 'normal'}}>(</span>
        {AI}
        <Op>×</Op>
        <V>M</V>
        <span style={{fontStyle: 'normal'}}>)</span>
        <Op>+</Op>
        <V>γ</V>
        <Dot />
        {YPre}
        <Op>+</Op>
        {Eps}
      </Eq>
      <div style={{marginTop: 18, fontSize: 28, color: C.soft, lineHeight: 1.3}}>
        <b style={{color: C.ink}}>β₃</b>: does the effect differ by the teacher’s prior AI use or baseline performance?
        <br />
        <i>M</i> = 1 if the teacher is above the median
      </div>
    </Reveal>
  </Slide>
));
