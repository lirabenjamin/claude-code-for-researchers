import React from 'react';
import data from './data.json';
import {ToolAdoption} from './adoption';
import {ScatterBeliefs as ScatterBeliefsSlide, ScatterUsage} from './scatter';
import {ExamHistogram, ItemChart} from './charts';
import {UsageAdvice, UsageFinished, UsagePrompts} from './usage';
import {STUDY_MAP_BUILDS, StudyMap} from './map';
import {OutcomeChart} from './moderators';
import {ExperienceGrid, experienceCaption} from './experience';
import {ArmChart} from './armchart';
import {ArmAdoptionTable, ArmOutcomeTable} from './armtable';
import {EstimationSlide} from './model';
import {Timeline as TimelineFigure} from './timeline';
import {TOOL_STEPS, ToolFlow, WeeklyEmail} from './toolflow';
import qr from './qr.json';
import badge from '../public/prereg_badge.png';
import {Img} from 'remotion';
import {C, Cites, Footer, Note, Prose, Reveal, SANS, Slide, SlideDef, SwapTitle, fade, notes, slide, useShown, useStep, useTheme} from './ui';

// Order and wording follow the approved restructuring plan
// with Ben's 2026-11-02 amendments. Text numbers come from the paper (Google Doc, Paper tab); charts read src/data.json,
// rebuilt from the Zenodo replication package by scripts/build_data.py; both agree to the third decimal.
// slide(n, ...) = the slide takes n key presses before the deck moves on.

const Big: React.FC<{v: string; color?: string; children: React.ReactNode}> = ({v, color = C.ai, children}) => (
  <div style={{flex: 1}}>
    <div style={{fontSize: 200, fontWeight: 300, lineHeight: 0.9, color}}>{v}</div>
    <div style={{fontSize: 32, lineHeight: 1.35, marginTop: 24, maxWidth: 620, marginInline: 'auto'}}>{children}</div>
  </div>
);

const Title = slide(0, () => (
  <Slide>
    <div style={{textAlign: 'center'}}>
      <div style={{fontSize: 128, fontWeight: 500, lineHeight: 1.0, letterSpacing: -4}}>
        Generative AI
        <br />
        Can Harm Teaching
      </div>
      <div style={{fontSize: 38, marginTop: 64}}>Alp Sungu, Benjamin Lira, Angela L. Duckworth</div>
      <div style={{fontSize: 28, color: C.soft, marginTop: 12}}>University of Pennsylvania</div>
    </div>
    <Footer>INFORMS Annual Meeting 2026</Footer>
  </Slide>
));

// Builds: 60%, then one third, then the gap.
const Adoption = slide(2, () => (
  <Slide n={2} title="Teachers already use generative AI">
    <div style={{display: 'flex', gap: 80, marginTop: 10, width: 1400}}>
      <Big v="60%">of U.S. K-12 teachers used an AI tool last school year<FigCite /></Big>
      <Reveal at={1} style={{flex: 1, display: 'flex'}}>
        <Big v="⅓">use it every week<FigCite /></Big>
      </Reveal>
    </div>
    <Reveal at={2} style={{marginTop: 80}}>
      <Prose>No causal evidence on its effects on students.</Prose>
    </Reveal>
  </Slide>
));
// Source line directly under a figure's label; it fades in with the figure.
const FigCite = () => <div style={{fontSize: 19, color: C.cite, marginTop: 10}}>Gallup & Walton Family Foundation 2025</div>;

// One column of a green/red pair (slides 3 and 21). The heading arrives with the first line, then one line per key
// press (line i at build at + i). `dim` fades the column when the other side takes the stage.
const View: React.FC<{name: string; color: string; lines: string[]; at: number; dim?: boolean}> = ({name, color, lines, at, dim}) => {
  const {live} = useStep();
  return (
    <div style={{flex: 1, opacity: dim ? 0.4 : 1, transition: fade(live, 250)}}>
      <Reveal at={at}>
        <div style={{fontWeight: 500, fontSize: 56, color}}>{name}</div>
      </Reveal>
      {lines.map((t, i) => (
        <Reveal key={t} at={at + i} style={{fontSize: 33, lineHeight: 1.4, marginTop: 26}}>
          {t}
        </Reveal>
      ))}
    </div>
  );
};

const Divider: React.FC<{at: number}> = ({at}) => {
  const {live} = useStep();
  return <div style={{width: 1.5, background: C.ink, opacity: useShown(at), transition: fade(live, 250)}} />;
};

// Citations for a two-column slide: each column's cites sit at the bottom of the slide under that column (same width,
// gap and divider slot as the columns above), stacked in reveal order, each fading in with the claim it backs.
type Cite = [number, string];
const ColumnCites: React.FC<{left?: Cite[]; right?: Cite[]}> = ({left = [], right = []}) => {
  const {live} = useStep();
  const col = (items: Cite[]) => (
    <div style={{flex: 1}}>
      {items.map(([at, text]) => (
        <div key={text} style={{opacity: useShown(at), transition: fade(live)}}>
          {text}
        </div>
      ))}
    </div>
  );
  return (
    <div style={{position: 'absolute', bottom: 76, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div style={{display: 'flex', alignItems: 'flex-end', gap: 70, width: 1500, fontSize: 19, lineHeight: 1.35, color: C.cite}}>
        {col(left)}
        <div style={{width: 1.5}} />
        {col(right)}
      </div>
    </div>
  );
};

// The opening pair and the closing pair share this layout, so the close reads as a bookend.
const Pair: React.FC<{left: [string, string[]]; right: [string, string[]]; cites?: {left?: Cite[]; right?: Cite[]}}> = ({
  left,
  right,
  cites,
}) => {
  const r = 1 + left[1].length;
  return (
    <>
      <div style={{display: 'flex', gap: 70, marginTop: 10, width: 1500}}>
        <View name={left[0]} color={C.pro} at={1} dim={useShown(r) > 0.5} lines={left[1]} />
        <Divider at={r} />
        <View name={right[0]} color={C.con} at={r} lines={right[1]} />
      </div>
      {cites && <ColumnCites {...cites} />}
    </>
  );
};

const TwoViews = slide(5, () => (
  <Slide n={3} title="AI could increase or decrease the quality of teaching">
    <Pair
      left={['Optimistic', ['High-quality content.', 'Time freed for rehearsal, relationships and differentiation.']]}
      right={[
        'Pessimistic',
        [
          'Teachers offload the pedagogical thinking.',
          'Materials come out polished but generic.',
          'Time saved might not be reinvested.',
        ],
      ]}
      cites={{
        left: [[1, 'Oreopoulos et al. 2024']],
        right: [
          [4, 'Doshi & Hauser 2024'],
          [5, 'Farber et al. 2014'],
        ],
      }}
    />
  </Slide>
));

// Overview (slide 2): Ben's paragraph (Coedit "Alp INFORMS: Overview slide rewrite", 2026-11-03), one idea per key
// press. The whole paragraph is laid out from the start (unrevealed chunks at opacity 0), so nothing moves as it fills.
// The newest chunk's key phrase is bold (real weight 700, instant swap) until the next chunk appears. Line breaks are
// fixed ("|" = break) and chosen so every line fits with its key phrase bold, so the paragraph never rewraps; only
// words after a bold phrase on the same line shift a few pixels.
const OVERVIEW: [string, string][] = [
  ['We randomly assigned teachers to get an AI assistant or teach as usual.|', 'randomly assigned'],
  ['Most adopted it, mostly delegating rather than co-creating.|', 'delegating'],
  ['Their students found class less interesting, enjoyable, and important.|', 'less interesting, enjoyable, and important'],
  ['Standardized test scores held on average but fell for students|of weaker teachers.', 'fell for students|of weaker teachers'],
  ['Teachers did not update their views on AI.', 'did not update their views on AI'],
];
const lines = (t: string) => t.split('|').flatMap((part, j) => (j ? [<br key={j} />, part] : [part]));
const Chunk: React.FC<{i: number; text: string; phrase: string}> = ({i, text, phrase}) => {
  const {live} = useStep();
  const shown = useShown(i);
  const next = useShown(i + 1);
  const bold = shown > 0.5 && next < 0.5;
  const [pre, post] = text.split(phrase);
  return (
    <span style={{opacity: shown, transition: fade(live)}}>
      {lines(pre)}
      <span className="ov-key" style={{fontWeight: bold ? 700 : 400}}>{lines(phrase)}</span>
      {lines(post)}{' '}
    </span>
  );
};
const Overview = slide(OVERVIEW.length - 1, () => (
  <Slide n={2} title="Overview">
    <div style={{width: 1520, textAlign: 'left', fontSize: 46, lineHeight: 1.5, whiteSpace: 'nowrap'}}>
      {OVERVIEW.map(([text, phrase], i) => (
        <Chunk key={i} i={i} text={text} phrase={phrase} />
      ))}
    </div>
  </Slide>
));

// Summary of results (end of the talk): one short line per idea of the Overview, same order, one per key press.
const TAKE_HOME = [
  'Most teachers adopted AI, mostly delegating rather than co-creating.',
  'Their students found those classes less interesting, enjoyable, and important.',
  'Confidence fell less, mostly among students of weaker teachers.',
  'On average, standardized test scores did not change.',
  'But students of lower-performing teachers had learning losses.',
  'Teachers did not update their views on AI.',
];
const Summary = slide(TAKE_HOME.length - 1, () => (
  <Slide n={2} title="Summary of results">
    <div style={{textAlign: 'left'}}>
      {TAKE_HOME.map((line, i) => (
        <Reveal key={i} at={i} style={{fontSize: 40, lineHeight: 1.3, marginBottom: 40}}>
          {line}
        </Reveal>
      ))}
    </div>
  </Slide>
));

// One question per results section, in deck order ('Why was AI harmful?' has no question of its own).
const QUESTIONS = [
  'Do teachers use the tool?',
  'What do they use it for?',
  'How do students feel about their classes?',
  'Do students learn more or less?',
  'What do teachers come to believe about AI?',
];

// The question list. Without `active` the questions arrive one per key press (slide 4). With `active` (the copies
// that open each results section) all five show at once, the active one in black and the rest faded.
const QuestionList: React.FC<{active?: number}> = ({active}) => (
  <Slide n={4} title="Five questions about what happens when teachers use AI">
    <div style={{width: 1300, textAlign: 'left'}}>
      {QUESTIONS.map((q, i) => (
        <Reveal
          key={q}
          at={active === undefined ? i : 0}
          style={{marginBottom: 40}}
        >
          <div style={{display: 'flex', gap: 36, fontSize: 44, lineHeight: 1.3, opacity: active === undefined || active === i ? 1 : 0.3}}>
            <div style={{width: 40, minWidth: 40, color: C.soft}}>{i + 1}</div>
            <div>{q}</div>
          </div>
        </Reveal>
      ))}
    </div>
  </Slide>
);

const Questions = slide(QUESTIONS.length - 1, () => <QuestionList />);
const Back = (active: number) => slide(0, () => <QuestionList active={active} />);
const [QAdoption, QUsage, QSurvey, QScores, QBeliefs] = QUESTIONS.map((_, i) => Back(i));

// A column of counts, one row per build: big number right-aligned in a fixed-width column, label left-aligned beside
// it on the same baseline, so the numbers line up like a table.
const Chain: React.FC<{items: [string, string][]}> = ({items}) => (
  <div style={{display: 'flex', flexDirection: 'column', gap: 18, textAlign: 'left'}}>
    {items.map(([v, l], i) => (
      <Reveal key={l} at={i} style={{display: 'flex', alignItems: 'baseline', gap: 36}}>
        <div style={{width: 330, textAlign: 'right', fontSize: 96, lineHeight: 1, fontVariantNumeric: 'tabular-nums'}}>{v}</div>
        <div style={{width: 445, fontSize: 34, color: C.soft, whiteSpace: 'nowrap'}}>{l}</div>
      </Reveal>
    ))}
  </div>
);

// Preregistration badge (Ben's image, public/prereg_badge.png), top right, outside the pinned title's line.
const Badge: React.FC = () => {
  const {live} = useStep();
  // Dark theme: the badge (white background) sits on a white rounded tile, so it reads as intentional.
  const tile: React.CSSProperties = useTheme() === 'dark' ? {background: '#ffffff', borderRadius: 14, padding: 6, boxSizing: 'border-box'} : {};
  const style: React.CSSProperties = {position: 'absolute', top: 28, right: 48, width: 128, ...tile};
  return live ? <img src={badge} style={style} /> : <Img src={badge} style={style} />;
};

// Builds: schools, clusters, teachers, students, observations, one per key press.
const Design = slide(4, () => (
  <Slide n={5} title="A preregistered field experiment in 14 Turkish schools">
    <Badge />
    <Chain
      items={[
        ['14', 'schools, grades 5–12'],
        ['85', 'school–department clusters'],
        ['193', 'teachers'],
        ['2,816', 'students'],
        ['14,198', 'student–course observations'],
      ]}
    />
  </Slide>
));

// Full-screen map, no title: the Aegean campuses; the experiment box and the dot labels build one count per key press.
// Numbers and positions: src/campuses.json.
const Schools = slide(STUDY_MAP_BUILDS, () => <StudyMap n={7} />);

const ARMS: [string, string, string, string][] = [
  ['📚', 'Control', 'Business-as-usual professional development', C.alt],
  ['🤖', 'AI Access', 'A one-hour training and a custom GPT-4o tool built on the national curriculum', C.ai],
  ['🤖📧', 'AI Access + Reminder', '+ weekly emails showing each teacher’s own usage, as a nudge', C.ai],
];

// Builds: one arm per key press, then the comparison.
const Arms = slide(3, () => (
  <Slide n={7} title={'\u00a0'}>
    {/* No title (an empty line keeps the body where it was), and an invisible copy of the old top note holds its space. */}
    <Note style={{fontSize: 28, marginBottom: 50, visibility: 'hidden'}}>Unit of randomization: the school–department</Note>
    <Cites items={[[0, 'Unit of randomization: the school–department']]} />
    <div style={{display: 'flex', gap: 60, width: 1500}}>
      {ARMS.map(([e, h, d, col], i) => (
        <Reveal key={h} at={i} style={{flex: 1}}>
          <div style={{fontSize: 120, lineHeight: 1, marginBottom: 28}}>{e}</div>
          <div style={{borderTop: `6px solid ${col}`, paddingTop: 18}}>
            <div style={{fontSize: 36, fontWeight: 600}}>{h}</div>
            <div style={{fontSize: 29, color: C.soft, marginTop: 10, lineHeight: 1.35}}>{d}</div>
          </div>
        </Reveal>
      ))}
    </div>
    <Reveal at={3}>
      <Prose size={30} style={{marginTop: 60}}>
        Both AI arms are <b>pooled</b> and compared with control.
        <br />
        Estimates are <b>intent-to-treat</b>.
      </Prose>
    </Reveal>
    <div style={{position: 'absolute', bottom: 40, right: 160, zIndex: 2, fontSize: 19, color: C.cite}}>
      <JumpTo slide={PoolTable}>Details</JumpTo>
    </div>
  </Slide>
));

// Full-screen screenshots of the tool, no title: log-in, workspace, the assistants, the guided form.
const Tool = slide(TOOL_STEPS, () => <ToolFlow n={8} />);

// Full-screen screenshot of the weekly usage email, no title, no builds.
const Email = slide(1, () => <WeeklyEmail n={9} />);

// Builds: the four phases one at a time.
const Timeline = slide(3, () => (
  <Slide n={9} title="Timeline">
    <TimelineFigure />
  </Slide>
));

// Two of the four conversations in the paper's Figure 4 ("Examples of Teacher Chatbot Use"), from the tool logs,
// translated by the authors. Text is copied from the figure, except the first teacher turn, reworded into natural
// English (Ben, 2026-11-03); […] marks the figure's own cuts.
type Chat = [boolean, string][];
const LESSON: Chat = [
  [true, 'Can you make me a lesson plan on how atomic theory changed over time?\nCourse: Chemistry, 9th grade.'],
  [false, 'Here is a concise plan:\n1. Objective: explain how atomic theories changed.\n2. Activity: timeline discussion.\n3. Assessment: short-answer quiz.\n[…]'],
  [true, 'Thank you, that’s suitable.'],
  [false, 'You’re welcome.'],
];
// Instructional-support example from the tool logs (not in Figure 4), translated by the authors; […] marks our cuts.
// A leading ** bolds a turn.
const GEOGRAPHY: Chat = [
  [true, 'Grade: [11]   Unit: [Turkish agriculture and livestock]\nWeekly hours: [4]   Hours for the unit: [4]'],
  [false, 'Great, you will teach 11th graders about agriculture and livestock in Turkey. […] Are there errors or misunderstandings that students often have on this topic? […]'],
  [true, 'They make mistakes on where agricultural products are distributed on the map.'],
  [false, 'I see, they struggle with the distribution of agricultural products on the map. […] How are you teaching this topic right now? If you like, I can suggest activities or explanations that address these misunderstandings directly.'],
  [true, '**Suggest, please.'],
  [false, 'Of course! Here are a few suggestions: 1.\u00a0Visual aids and map work […] 2.\u00a0Group work and discussion […] 3.\u00a0Analysis of wrong examples […]'],
];

// Teacher turns are filled with the conversation's category colour; the tool's replies are grey. The newest teacher
// turn gets an outline. `compact` shrinks type and spacing for longer conversations.
const Bubble: React.FC<{teacher: boolean; text: string; at: number; col: string; compact?: boolean}> = ({teacher, text, at, col, compact}) => {
  const {t} = useStep();
  const latest = t >= at && t < at + 1;
  return (
    <Reveal at={at} style={{display: 'flex', justifyContent: teacher ? 'flex-start' : 'flex-end', marginBottom: compact ? 14 : 20}}>
      <div
        style={{
          maxWidth: compact ? 1400 : 1300,
          whiteSpace: 'pre-line',
          fontSize: compact ? (teacher ? 34 : 29) : teacher ? 40 : 34,
          lineHeight: compact ? 1.35 : 1.4,
          padding: compact ? '10px 22px' : '14px 26px',
          background: teacher ? col : C.bubble,
          color: teacher ? C.onColor : C.bubbleInk,
          border: teacher ? 'none' : `1px solid ${C.bubbleRule}`,
          outline: latest && teacher ? `3px solid ${col}` : 'none',
          outlineOffset: 4,
          fontWeight: text.startsWith('**') ? 700 : undefined,
        }}
      >
        {text.replace(/^\*\*/, '')}
      </div>
    </Reveal>
  );
};

// One message per key press. Teacher turns take the colour of the example's conversation category (C.teach / C.support).
const Conversation: React.FC<{chat: Chat; col: string; compact?: boolean}> = ({chat, col, compact}) => (
  <div style={{width: 1600, textAlign: 'left'}}>
    {chat.map(([teacher, text], i) => (
      <Bubble key={i} teacher={teacher} text={text} at={i} col={col} compact={compact} />
    ))}
  </div>
);

const LessonExample = notes(
  slide(LESSON.length - 1, () => (
    <Slide n={12}>
      <Conversation chat={LESSON} col={C.teachBg} />
    </Slide>
  )),
  'Translations from the tool logs, lightly edited for natural English.',
);

const GeographyExample = slide(GEOGRAPHY.length - 1, () => (
  <Slide n={13}>
    <Conversation chat={GEOGRAPHY} col={C.supportBg} compact />
  </Slide>
));

// Outcome charts follow one reveal order, one outcome per chart: main effect, then the prior-AI-use block, then the
// baseline-performance block, then each highlighted result in turn. Each outcome stays on one slide, so the chart never
// moves; a title can change in place at the highlight.
const Motivation = slide(4, () => (
  <Slide n={14} title={<SwapTitle a="AI lowered students’ intrinsic motivation" b="…especially for teachers higher in baseline AI use" at={4} />}>
    <OutcomeChart
      o="intrinsic"
      dirs={['← AI harms', 'AI helps →']}
      script={[{show: 2, frame: true}, {show: 2}, {show: 3}, {show: 4}, {show: 4, hl: ['intrinsic.aiuse']}]}
    >
      <Note style={{marginTop: 14, fontSize: 19, color: C.cite}}>
        <JumpTo slide={Items}>Details</JumpTo>
      </Note>
    </OutcomeChart>
    <Cites items={[[0, 'Fredricks et al. 2004']]} />
  </Slide>
));

const Confidence = slide(3, () => (
  <Slide n={15} title="Confidence fell less">
    <OutcomeChart
      o="confidence"
      script={[{show: 2}, {show: 3}, {show: 4}, {show: 4, hl: ['confidence.perf']}]}
    />
  </Slide>
));

// Builds: the pooled test-score histogram, the ceiling, then the test-score effect chart (main effect) in its fixed place.
// The title belongs to the histogram until the effect chart arrives.
const Exams = slide(2, () => {
  const {live} = useStep();
  const eff = useShown(2);
  const n = data.exam.control.n + data.exam.ai.n;
  return (
    <Slide
      n={17}
      title={eff > 0.5 ? 'On average, AI did not move standardized test scores' : 'Standardized test scores bunched near the ceiling'}
    >
      <div style={{opacity: 1 - eff, transition: fade(live, 250)}}>
        <ExamHistogram />
        <Note style={{marginTop: 10}}>All {n.toLocaleString('en-US')} student–course scores from the experiment period.</Note>
      </div>
      <OutcomeChart o="grades" script={[{show: 2}]} opacity={eff} />
    </Slide>
  );
});

const ExamWho = notes(
  slide(2, () => (
    <Slide n={18} title="…but it did harm students of lower-performing teachers">
      <OutcomeChart o="grades" script={[{show: 3}, {show: 4}, {show: 4, hl: ['grades.perf']}]} />
    </Slide>
  )),
  'Test-score effects may take longer than one semester to build.',
);

const Channels = notes(
  slide(2, () => (
    <Slide n={17} title="Why was AI harmful?">
      <div style={{display: 'flex', gap: 70, width: 1500}}>
        <View
          name="Effort signal"
          color={C.ai}
          at={1}
          lines={["AI-made materials lack the teacher's own style, so students read them as fake or low‑effort."]}
        />
        <Divider at={2} />
        <View
          name="Skill substitution"
          color={C.ai}
          at={2}
          lines={['Teachers offload the pedagogical reasoning that makes materials work, and their skills erode.']}
        />
      </div>
      <ColumnCites
        left={[[1, 'Doshi & Hauser 2024'], [1, 'Moon et al. 2026']]}
        right={[[2, 'Otis et al. 2026'], [2, "Dell'Acqua 2022"]]}
      />
    </Slide>
  )),
  'Effort signal: consistent with this, intrinsic motivation fell most among students of teachers who already used AI heavily. ' +
    'Skill substitution: consistent with this, students of weaker teachers, who could least compensate, lost standardized test scores and confidence.',
);

const Beliefs = slide(6, () => (
  <Slide n={20} title="Teachers did not update their views on AI" subtitle="even as their students’ intrinsic motivation fell">
    <OutcomeChart
      o="teacher"
      dirs={['← Teachers think AI hurts students', 'Teachers think AI helps students →']}
      script={[{show: 0}, {show: 1}, {show: 2, frame: true}, {show: 2}, {show: 3}, {show: 4}, {show: 4, hl: ['teacher.aiuse.a', 'teacher.perf.a']}]}
    >
      <Note style={{marginTop: 14, fontSize: 19, color: C.cite}}>
        <JumpTo slide={ScatterBeliefs}>Details</JumpTo>
      </Note>
    </OutcomeChart>
  </Slide>
));

// Same geometry as the arms slide (column width, rule, type sizes), so the two read as siblings; emoji on top.
// Builds: one column per key press.
type Column = [string, string, string];
const EmojiColumns = (n: number, title: string, cols: Column[]) =>
  slide(cols.length - 1, () => (
    <Slide n={n} title={title}>
      <div style={{display: 'flex', gap: 60, width: 1500}}>
        {cols.map(([e, h, d], i) => (
          <Reveal key={h} at={i} style={{flex: 1}}>
            <div style={{fontSize: 120, lineHeight: 1, marginBottom: 28}}>{e}</div>
            <div style={{borderTop: `6px solid ${C.ai}`, paddingTop: 18}}>
              <div style={{fontSize: 36, fontWeight: 600}}>{h}</div>
              <div style={{fontSize: 29, color: C.soft, marginTop: 10, lineHeight: 1.35}}>{d}</div>
            </div>
          </Reveal>
        ))}
      </div>
    </Slide>
  ));

const Limits = EmojiColumns(20, 'Limitations', [
  ['📅', 'Duration', 'We observe one semester.'],
  ['🛠️', 'Tool specificity', 'We test one AI tool design.'],
  ['🔓', 'Contamination', 'Control teachers could use free AI tools.'],
]);

// Closing statement: the sentence alone, centred, no title bar and no builds.
const Implications = notes(
  slide(0, () => (
    <Slide n={21}>
      <div style={{maxWidth: 1400, fontSize: 88, fontWeight: 500, lineHeight: 1.15, letterSpacing: 'normal', color: C.ai, textWrap: 'balance'} as React.CSSProperties}>
        AI should complement teachers, not replace them
      </div>
    </Slide>
  )),
  'Levers: guardrails on how deeply AI enters core instruction; targeted support for weaker teachers; evaluate before scaling. ' +
    'Guardrails answer the effort-signal channel; targeted support answers skill substitution. ' +
    'Our results do not say AI has no role in schools: it can automate routine administrative tasks and give quick access to curricular resources. ' +
    'Tools that reduce the effort teachers invest may undermine the outcomes they are meant to improve.',
);

// QR code drawn from the module grid in src/qr.json (scripts/make_qr.py): black modules on white, 4-module quiet zone.
const QR: React.FC<{code: {url: string; modules: string[]}; label: string; size: number}> = ({code, label, size}) => {
  const n = code.modules.length;
  const q = 4;
  const dark = useTheme() === 'dark'; // the quiet zone becomes a white rounded tile on the dark slide
  return (
    <div>
      <svg width={size} height={size} viewBox={`0 0 ${n + 2 * q} ${n + 2 * q}`} shapeRendering="crispEdges" style={{display: 'block'}}>
        <rect width={n + 2 * q} height={n + 2 * q} fill="#ffffff" rx={dark ? 3 : 0} />
        <path
          fill="#000000"
          d={code.modules
            .flatMap((row, y) => [...row].map((c, x) => (c === '1' ? `M${x + q} ${y + q}h1v1h-1z` : '')))
            .join('')}
        />
      </svg>
      <div style={{fontSize: 24, color: C.soft, marginTop: 6}}>{label}</div>
    </div>
  );
};

const Thanks = slide(0, () => (
  <Slide>
    <div style={{textAlign: 'center'}}>
      <div style={{fontSize: 110, fontWeight: 500, letterSpacing: -4}}>Thank you</div>
      <div style={{fontSize: 34, marginTop: 24}}>Your Name, you@university.edu</div>
      <div style={{display: 'flex', gap: 160, justifyContent: 'center', marginTop: 48}}>
        <QR code={qr.paper} label="Paper" size={300} />
        <QR code={qr.code} label="Code and data" size={300} />
      </div>
    </div>
  </Slide>
));


// Backup, after the thank-you slide.
// Robustness section of the paper and Appendix S2 to S4, one short line per check, one check per key press.
const CHECKS: [string, string][] = [
  ['Attrition', 'Response rates did not differ by condition. Lee bounds stay negative.'],
  ['Within-school variation', 'Every school had AI and control teachers.'],
  ['Fixed effects', 'Still negative, though smaller, with department, school and student fixed effects.'],
  ['Single items', 'No one survey item drives the result.'],
  ['Arms and dosage', 'Same pattern for each AI arm and for AI-teacher share.'],
];

const Robustness = slide(CHECKS.length - 1, () => (
  <Slide n={25} title="Robustness checks">
    <div style={{width: 1600, textAlign: 'left'}}>
      {CHECKS.map(([k, v], i) => (
        <Reveal key={k} at={i} style={{display: 'flex', gap: 40, borderTop: `1px solid ${C.rule}`, padding: '24px 0', fontSize: 30}}>
          <div style={{width: 360, minWidth: 360, fontWeight: 500}}>{k}</div>
          <div style={{whiteSpace: 'nowrap'}}>{v}</div>
        </Reveal>
      ))}
    </div>
    <Cites items={[[0, 'Lee (2009)']]} />
  </Slide>
));

// Backup: the item-level chart behind slide 15's note (the note links here; "Back" returns).
const Items = slide(1, () => (
  <Slide n={28} title="No single survey item drives the result">
    <ItemChart />
    <Note style={{marginTop: 4}}>
      <JumpTo slide={Motivation}>Back</JumpTo>
    </Note>
  </Slide>
));

// Backups reached by a small "Details" link; each gets a "Back" link (bottom right) to the slide it came from.
const withBack = (S: SlideDef, to: () => React.FC): SlideDef =>
  slide(S.steps, () => (
    <>
      <S />
      <div style={{position: 'absolute', bottom: 40, right: 160, zIndex: 2, fontFamily: SANS, fontSize: 19, color: C.cite}}>
        <JumpTo slide={to()}>Back</JumpTo>
      </div>
    </>
  ));
const Model = withBack(EstimationSlide, () => Arms);
const ScatterBeliefs = withBack(ScatterBeliefsSlide, () => Beliefs);

// Backups reached from the arms slide's "Details": the two AI arms side by side, adoption and usage first, then the
// outcomes. On both, "Back" returns to the arms slide and "Model" opens the Estimation slide (whose "Back" also returns
// to the arms slide).
const PoolLinks = () => (
  <div style={{position: 'absolute', bottom: 40, right: 160, zIndex: 2, display: 'flex', gap: 28, fontSize: 19, color: C.cite}}>
    <JumpTo slide={Model}>Model</JumpTo>
    <JumpTo slide={Arms}>Back</JumpTo>
  </div>
);
const PoolTable = slide(0, () => (
  <Slide n={0} title="The two AI arms look alike: adoption and usage">
    <ArmAdoptionTable />
    <PoolLinks />
  </Slide>
));
const PoolOutcomes = slide(0, () => (
  <Slide n={0} title="The two AI arms look alike: outcomes">
    <ArmOutcomeTable />
    <PoolLinks />
  </Slide>
));

// Backup, last: the outcome charts with the two AI arms estimated separately (no links; reached by navigation).
const ArmsSurvey = slide(0, () => (
  <Slide n={33} title="By treatment arm: intrinsic motivation and confidence">
    <ArmChart cols={['intrinsic', 'confidence']} />
  </Slide>
));
const ArmsScores = slide(0, () => (
  <Slide n={34} title="By treatment arm: standardized test scores">
    <ArmChart cols={['grades']} />
  </Slide>
));
const ArmsBeliefs = slide(0, () => (
  <Slide n={35} title="By treatment arm: teacher beliefs about AI">
    <ArmChart cols={['teacher']} />
  </Slide>
));

// Backup, very last: exploratory (not preregistered) moderation by teacher experience (src/experience.json, built by
// scripts/build_experience.py with the outcome charts' moderator specification). No links, no builds.
const Experience = slide(0, () => (
  <Slide n={0} title="Exploratory: by teacher experience">
    <ExperienceGrid />
    <div style={{position: 'absolute', bottom: 76, left: 160, right: 160, textAlign: 'center', fontSize: 19, lineHeight: 1.35, color: C.cite}}>
      {experienceCaption().map((l) => (
        <div key={l}>{l}</div>
      ))}
    </div>
  </Slide>
));

export const SLIDES = [
  Title,
  Adoption,
  TwoViews,
  Questions,
  Schools,
  Tool,
  Arms,
  Timeline,
  QAdoption,
  ToolAdoption,
  QUsage,
  UsageFinished,
  LessonExample,
  UsageAdvice,
  GeographyExample,
  UsagePrompts,
  QSurvey,
  Motivation,
  Confidence,
  QScores,
  Exams,
  ExamWho,
  QBeliefs,
  Beliefs,
  Channels,
  Summary,
  Implications,
  Thanks,
  Robustness,
  Items,
  ScatterBeliefs,
  ScatterUsage,
  Model,
  PoolTable,
  PoolOutcomes,
  ArmsSurvey,
  ArmsScores,
  ArmsBeliefs,
  // Hidden from the talk, reachable by navigation:
  Limits,
  Design,
  Overview,
  Email,
  Experience,
];

// In-deck link: jumps the live deck to another slide (its first build). Inert in stills and video. White on the white
// slide, so the audience never sees it; Ben clicks it in its usual spot.
function JumpTo({slide: target, children}: {slide: React.FC; children: React.ReactNode}) {
  return (
    <a href={`#${SLIDES.indexOf(target as (typeof SLIDES)[number]) + 1}.0`} style={{color: C.paper, textDecoration: 'none', cursor: 'pointer'}}>
      {children}
    </a>
  );
}
