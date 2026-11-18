import React from 'react';

// One look for the whole deck: black on white, greys for everything secondary, Helvetica throughout. No hue anywhere:
// AI / significant effects are solid black, control and non-significant marks are grey.
// Two palettes with the same keys. LIGHT is the deck (stills, PDF and video always use it); DARK is the live deck's
// optional theme (D key, ?theme=dark). `C.*` are CSS variables, so a theme switch is one attribute on <html>.
export const LIGHT = {
  paper: '#ffffff',
  card: '#f2f2f2', // hover highlight and shaded bands
  ink: '#111111',
  soft: '#666666',
  faint: '#b0b0b0',
  rule: '#e2e2e2',
  ai: '#000000', // AI arm and effects whose 95% CI excludes zero
  alt: '#9e9e9e', // second series (control, optimistic shift)
  // The one exception to greyscale: paired optimistic-vs-pessimistic views (slide 3). Never in charts.
  pro: '#1B7837', // optimistic / positive side
  con: '#B2182B', // pessimistic / negative side
  // Conversation categories (slides 10 and 11): the only other colours, used the same way wherever the categories recur.
  teach: '#2166AC', // finished materials
  support: '#E08214', // teaching advice
  general: '#999999', // general chat
  // Secondary greys with a fixed role.
  sub: '#888888', // slide subtitles, the AI Access arm
  cite: '#aaaaaa', // citations, notes under charts, captions
  dim: '#555555', // model terms other than the coefficient of interest
  mute: '#a8a8a8', // p-values beside effect labels
  gray: '#999999', // grey table text
  band: '#d6d6d6', // shaded histogram band
  bar: '#aaaaaa', // histogram bars
  barHi: '#222222', // highlighted histogram bars
  well: '#eeeeee', // timeline bars and wells
  mid: '#444444', // dark-grey labels on charts
  bubble: '#f2f2f2', // the tool's chat replies
  bubbleInk: '#666666',
  bubbleRule: '#e2e2e2',
  teachBg: '#2166AC', // teacher chat turns: category colour behind white text
  supportBg: '#E08214',
  onColor: '#ffffff', // text on a category colour
  shot: '#d4d4d4', // border around app screenshots
  // Study map.
  mapLabelBg: '#ffffff',
  mapLabelInk: '#777777',
  mapLabelRule: '#dddddd',
  mapLabelLine: '#999999',
  mapLabelName: '#444444',
  mapHalo: '#ffffff',
  mapPill: 'rgba(255,255,255,0.92)',
  mapCredit: '#8a8a8a',
  mapCreditBg: 'rgba(255,255,255,0.8)',
  mapTileBg: '#ececec',
};
export type Palette = typeof LIGHT;
export const DARK: Palette = {
  paper: '#111111',
  card: '#222222',
  ink: '#EDEDED',
  soft: '#A0A0A0',
  faint: '#6A6A6A',
  rule: '#333333',
  ai: '#F2F2F2',
  alt: '#8C8C8C',
  pro: '#5AAE61',
  con: '#EF6B73',
  teach: '#6FA8DC',
  support: '#F0A050',
  general: '#8C8C8C',
  sub: '#8C8C8C',
  cite: '#7A7A7A',
  dim: '#8C8C8C',
  mute: '#7A7A7A',
  gray: '#8C8C8C',
  band: '#2E2E2E',
  bar: '#5E5E5E',
  barHi: '#E0E0E0',
  well: '#2A2A2A',
  mid: '#C8C8C8',
  bubble: '#2A2A2A',
  bubbleInk: '#D6D6D6',
  bubbleRule: '#3A3A3A',
  teachBg: '#2166AC',
  supportBg: '#E08214',
  onColor: '#ffffff',
  shot: '#444444',
  mapLabelBg: '#1C1C1C',
  mapLabelInk: '#B4B4B4',
  mapLabelRule: '#444444',
  mapLabelLine: '#777777',
  mapLabelName: '#E0E0E0',
  mapHalo: '#111111',
  mapPill: 'rgba(17,17,17,0.92)',
  mapCredit: '#8a8a8a',
  mapCreditBg: 'rgba(17,17,17,0.8)',
  mapTileBg: '#262626',
};
const key = (k: string) => '--c-' + k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
export const C = Object.fromEntries(Object.keys(LIGHT).map((k) => [k, `var(${key(k)})`])) as Palette;
const vars = (p: Palette) => Object.entries(p).map(([k, v]) => `${key(k)}:${v};`).join('');
// The palette as CSS: light on :root, dark under <html data-theme="dark">. Injected into every document that renders
// slides (this one at import; the presenter window by live.tsx).
export const THEME_CSS = `:root{${vars(LIGHT)}}:root[data-theme="dark"]{${vars(DARK)}}`;
export const injectTheme = (doc: Document) => {
  if (doc.getElementById('deck-theme')) return;
  const st = doc.createElement('style');
  st.id = 'deck-theme';
  st.textContent = THEME_CSS;
  doc.head.appendChild(st);
};
if (typeof document !== 'undefined') injectTheme(document);
// The few things CSS variables cannot switch (map tiles, the baked basemap) read the theme from here. Only the live
// deck ever provides 'dark'.
export type ThemeName = 'light' | 'dark';
export const Theme = React.createContext<ThemeName>('light');
export const useTheme = () => React.useContext(Theme);
export const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';

// Step clock. Live deck: `t` is the build number Ben has advanced to, and changes animate with CSS.
// Video/stills: `t` grows with the frame, so the final frame shows every build.
export const Step = React.createContext<{live: boolean; t: number}>({live: false, t: 99});
export const useStep = () => React.useContext(Step);
// The slide's position in the deck (1-based), set by the live deck and the video. Slide numbers come from here, so
// inserting or removing a slide never leaves a stale number.
export const SlideNo = React.createContext(0);

export type SlideDef = React.FC & {steps: number; notes?: string};
// `steps` = number of key presses the slide takes before the deck moves on.
export const slide = (steps: number, Comp: React.FC): SlideDef => Object.assign(Comp, {steps});
// Speaker notes: shown only in the live deck's presenter overlay (press N), never in stills, PDF or video.
export const notes = (S: SlideDef, text: string): SlideDef => Object.assign(S, {notes: text});

export const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
export const useShown = (at: number) => {
  const {live, t} = useStep();
  return live ? (t >= at ? 1 : 0) : ease((t - at) * 1.5);
};
// Builds are instant everywhere (Ben's preference): every transition in the deck goes through ANIMATE, so setting it
// to true brings back plain fades (`ms` long, no movement) in the live deck. Stills and video are always instant.
export const ANIMATE = false;
export const fade = (live: boolean, ms = 250) => (live && ANIMATE ? `opacity ${ms}ms ease` : 'none');

export const Reveal: React.FC<{at?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  at = 0,
  children,
  style,
}) => {
  const {live} = useStep();
  const p = useShown(at);
  return (
    <div style={{opacity: p, transition: fade(live), ...style}}>
      {children}
    </div>
  );
};

// Content slides pin the title at the same height on every slide; the body is centred in the space below it.
// Slides without a title (title slide, thank you) centre everything. Text is centred, and each chart, table or column
// pair is centred as a unit; charts keep their own internal alignment.
// `n` marks a numbered slide; the number shown is the slide's position in the deck (SlideNo), falling back to `n`.
// `subtitle` is a smaller grey line under the title. It is absolutely positioned, so the title and body never move.
export const Slide: React.FC<{
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  n?: number;
  children?: React.ReactNode;
}> = ({
  title,
  subtitle,
  n,
  children,
}) => {
  const pos = React.useContext(SlideNo);
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: C.paper,
        color: C.ink,
        fontFamily: SANS,
        padding: title ? '120px 160px 80px' : '72px 160px 96px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: title ? 'flex-start' : 'center',
        alignItems: 'center',
        textAlign: 'center',
        overflow: 'hidden',
      }}
    >
      {title && (
        <div style={{position: 'relative', maxWidth: 1600, fontSize: 60, fontWeight: 500, lineHeight: 1.12, letterSpacing: -1, textWrap: 'balance'} as React.CSSProperties}>
          {title}
          {subtitle && (
            <div style={{position: 'absolute', top: '100%', left: -200, right: -200, marginTop: 6, fontSize: 36, fontWeight: 400, letterSpacing: -0.4, color: C.sub}}>
              {subtitle}
            </div>
          )}
        </div>
      )}
      <div style={{flex: title ? 1 : 'none', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', marginTop: title ? 40 : 0}}>
        {children}
      </div>
      {n !== undefined && <Footer>{pos || n}</Footer>}
    </div>
  );
};

// A title that changes in place at build `at`: both versions share one grid cell, so the title never moves.
export const SwapTitle: React.FC<{a: string; b: string; at: number}> = ({a, b, at}) => {
  const {live} = useStep();
  const p = useShown(at);
  const cell = (op: number): React.CSSProperties => ({gridArea: '1 / 1', opacity: op, transition: fade(live)});
  return (
    <span style={{display: 'grid', justifyItems: 'center'}}>
      <span style={cell(1 - p)}>{a}</span>
      <span style={cell(p)}>{b}</span>
    </span>
  );
};

// Citations sit as small light-grey footnotes just above the slide number. Each `[at, text]` fades in at the same
// build as the claim it backs; lines keep their slots, so a later cite never shifts an earlier one.
export const Cites: React.FC<{items: [number, string][]}> = ({items}) => (
  <div style={{position: 'absolute', bottom: 76, left: 160, right: 160, textAlign: 'center', fontSize: 19, lineHeight: 1.35, color: C.cite}}>
    {items.map(([at, text]) => (
      <CiteLine key={text} at={at} text={text} />
    ))}
  </div>
);
const CiteLine: React.FC<{at: number; text: string}> = ({at, text}) => {
  const {live} = useStep();
  return <div style={{opacity: useShown(at), transition: fade(live)}}>{text}</div>;
};

// Bottom-centre line: the slide number on content slides, the venue on the title slide.
export const Footer: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{position: 'absolute', bottom: 40, left: 0, right: 0, textAlign: 'center', fontSize: 22, color: C.soft}}>
    {children}
  </div>
);

export const Prose: React.FC<{size?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  size = 36,
  children,
  style,
}) => <div style={{fontSize: size, lineHeight: 1.42, maxWidth: 1500, ...style}}>{children}</div>;

export const Note: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div style={{fontSize: 22, color: C.soft, lineHeight: 1.4, ...style}}>{children}</div>
);
