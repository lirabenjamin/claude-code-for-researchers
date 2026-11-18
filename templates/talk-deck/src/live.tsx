import React from 'react';
import {createPortal} from 'react-dom';
import {createRoot} from 'react-dom/client';
import {SLIDES} from './slides';
import {C, SANS, SlideNo, Step, THEME_CSS, Theme, ThemeName} from './ui';

// Presenter: nothing moves until Ben presses a key. → / space / PageDown (clickers) = next build,
// ← / PageUp = back, Home / End, a number then Enter = jump to slide, F = full screen, B = black screen,
// N = speaker-notes overlay on this screen (toggle), P = presenter window (notes + next build, follows the deck;
// keys pressed in either window drive the deck), D = dark / light theme.
// Mouse clicks never advance, so the charts can be clicked and hovered freely.
// Talk timer (live deck only; stills, PDF and video never import this file): counts down from 15:00, top right.
// It starts on the first key press that advances past the title slide (slide 1, build 0), so a casual viewer who
// opens the deck mid-way never sees it. T = show / hide it. R = reset to 15:00 and hold; the next forward key press
// restarts it. Under 2:00 it turns black; past 0 it counts overtime as −0:42. ?timer=10 sets the length in seconds
// (rehearsal). Start time lives in sessionStorage, so reloads and hash jumps keep the clock.

const last = SLIDES.length - 1;
const fromHash = (): [number, number] => {
  const [a, b] = location.hash.slice(1).split('.').map(Number);
  const i = Math.min(last, Math.max(0, (a || 1) - 1));
  return [i, Math.min(SLIDES[i].steps, Math.max(0, b || 0))];
};

// Theme: light by default; D toggles dark. ?theme=dark (or light) wins over the viewer's last choice, which lives in
// localStorage. Stills, PDF and video never import this file, so they stay light.
const THEME_KEY = 'alp-theme';
const initialTheme = (): ThemeName => {
  const q = new URLSearchParams(location.search).get('theme');
  if (q === 'dark' || q === 'light') return q;
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};
const applyTheme = (doc: Document, theme: ThemeName) => {
  if (!doc.getElementById('deck-theme')) {
    const st = doc.createElement('style');
    st.id = 'deck-theme';
    st.textContent = THEME_CSS;
    doc.head.appendChild(st);
  }
  doc.documentElement.dataset.theme = theme;
};

const TIMER_LEN = (() => {
  const v = Number(new URLSearchParams(location.search).get('timer'));
  return v > 0 ? v * 1000 : 15 * 60 * 1000;
})();
const store = {
  get: (k: string) => {
    try {
      return sessionStorage.getItem('alp-timer-' + k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string | null) => {
    try {
      v === null ? sessionStorage.removeItem('alp-timer-' + k) : sessionStorage.setItem('alp-timer-' + k, v);
    } catch {
      /* private window: the timer still works, it just forgets on reload */
    }
  },
};
type Timer = {start: number | null; armed: boolean; hidden: boolean};
const loadTimer = (): Timer => ({
  start: Number(store.get('start')) || null,
  armed: store.get('armed') === '1',
  hidden: store.get('hidden') === '1',
});
const saveTimer = (t: Timer) => {
  store.set('start', t.start === null ? null : String(t.start));
  store.set('armed', t.armed ? '1' : null);
  store.set('hidden', t.hidden ? '1' : null);
};

const Clock: React.FC<{timer: Timer}> = ({timer}) => {
  const [now, setNow] = React.useState(Date.now());
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  if (timer.hidden || (timer.start === null && !timer.armed)) return null;
  const left = TIMER_LEN - (timer.start === null ? 0 : now - timer.start);
  const sec = left >= 0 ? Math.ceil(left / 1000) : Math.floor(-left / 1000);
  const txt = `${left < 0 ? '\u2212' : ''}${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  return (
    <div
      data-talk-timer
      style={{position: 'absolute', top: 18, right: 28, fontSize: 22, fontFamily: SANS, fontVariantNumeric: 'tabular-nums', color: left < 120000 ? C.ink : C.faint, zIndex: 10, pointerEvents: 'none'}}
    >
      {txt}
    </div>
  );
};

const Deck: React.FC = () => {
  const [[i, s], setPos] = React.useState(fromHash);
  const [scale, setScale] = React.useState(1);
  const [black, setBlack] = React.useState(false);
  const [showNotes, setShowNotes] = React.useState(false);
  const [pop, setPop] = React.useState<Window | null>(null);
  const [theme, setTheme] = React.useState<ThemeName>(initialTheme);
  const typed = React.useRef('');
  const [timer, setTimerState] = React.useState(loadTimer);
  const setTimer = (f: (t: Timer) => Timer) =>
    setTimerState((t) => {
      const n = f(t);
      saveTimer(n);
      return n;
    });
  const pos = React.useRef([i, s]);
  pos.current = [i, s];

  React.useEffect(() => {
    applyTheme(document, theme);
    if (pop && !pop.closed) applyTheme(pop.document, theme);
  }, [theme, pop]);

  React.useEffect(() => {
    history.replaceState(null, '', `#${i + 1}.${s}`);
  }, [i, s]);

  // In-deck links (e.g. slide 15's note to the item-level backup) change the hash; follow them.
  React.useEffect(() => {
    const go = () => setPos(fromHash());
    addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);

  React.useEffect(() => {
    const fit = () => setScale(Math.min(innerWidth / 1920, innerHeight / 1080));
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, []);

  React.useEffect(() => {
    const next = () => setPos(([a, b]) => (b < SLIDES[a].steps ? [a, b + 1] : a < last ? [a + 1, 0] : [a, b]));
    const prev = () => setPos(([a, b]) => (b > 0 ? [a, b - 1] : a > 0 ? [a - 1, SLIDES[a - 1].steps] : [a, b]));
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (/^[0-9]$/.test(k)) {
        typed.current += k;
        return;
      }
      if (k === 'Enter' && typed.current) {
        const n = Math.min(last, Math.max(0, Number(typed.current) - 1));
        typed.current = '';
        setPos([n, 0]);
        return;
      }
      typed.current = '';
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) {
        const [a, b] = pos.current;
        setTimer((t) => (t.start === null && (t.armed || (a === 0 && b === 0)) ? {...t, start: Date.now(), armed: true} : t));
        next();
      }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) prev();
      else if (k === 'Home') setPos([0, 0]);
      else if (k === 'End') setPos([last, SLIDES[last].steps]);
      else if (k === 'f' || k === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      else if (k === 'b' || k === 'B' || k === '.') setBlack((v) => !v);
      else if (k === 'n' || k === 'N') setShowNotes((v) => !v);
      else if (k === 'd' || k === 'D')
        setTheme((v) => {
          const n = v === 'dark' ? 'light' : 'dark';
          try {
            localStorage.setItem(THEME_KEY, n);
          } catch {
            /* private window: the theme still switches, it just forgets on reload */
          }
          return n;
        });
      else if (k === 't' || k === 'T') setTimer((t) => ({...t, hidden: !t.hidden}));
      else if (k === 'r' || k === 'R') setTimer((t) => ({...t, start: null, armed: true}));
      else if (k === 'p' || k === 'P') {
        const w = pop && !pop.closed ? pop : window.open('', 'alp-presenter', 'width=1000,height=760');
        if (!w) return;
        w.document.title = 'Presenter notes';
        w.document.body.style.margin = '0';
        w.addEventListener('beforeunload', () => setPop(null));
        w.focus();
        setPop(w);
      }
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', onKey);
    pop?.addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
      pop?.removeEventListener('keydown', onKey);
    };
  }, [pop]);

  const S = SLIDES[i];
  return (
    <div style={{position: 'fixed', inset: 0, background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SANS}}>
      <div style={{width: 1920, height: 1080, transform: `scale(${scale})`, flex: 'none', position: 'relative', background: C.paper}}>
        <Theme.Provider value={theme}>
          <Step.Provider value={{live: true, t: s}}>
            <SlideNo.Provider value={i + 1}>
              <S key={i} />
            </SlideNo.Provider>
          </Step.Provider>
        </Theme.Provider>
        <Clock timer={timer} />
      </div>
      {black && <div style={{position: 'fixed', inset: 0, background: '#000'}} />}
      {pop && !pop.closed && createPortal(<Theme.Provider value={theme}><Presenter i={i} s={s} timer={timer} /></Theme.Provider>, pop.document.body)}
      {showNotes && (
        <div style={{position: 'fixed', left: 16, right: 16, bottom: 16, background: 'rgba(0,0,0,.85)', color: '#fff', fontSize: 22, lineHeight: 1.4, padding: '14px 20px', borderRadius: 6}}>
          {S.notes ?? 'No notes for this slide.'}
        </div>
      )}
    </div>
  );
};

// Presenter window: where we are, this slide's notes, and a small preview of what the next key press shows.
const Presenter: React.FC<{i: number; s: number; timer: Timer}> = ({i, s, timer}) => {
  const [ni, ns] = s < SLIDES[i].steps ? [i, s + 1] : i < last ? [i + 1, 0] : [i, s];
  const N = SLIDES[ni];
  const k = 0.42;
  return (
    <div style={{fontFamily: SANS, padding: 24, background: C.paper, color: C.ink, minHeight: '100vh', boxSizing: 'border-box', position: 'relative'}}>
      <Clock timer={timer} />
      <div style={{fontSize: 18, color: C.soft}}>
        Slide {i + 1} of {last + 1}, build {s} of {SLIDES[i].steps}
      </div>
      <div style={{fontSize: 30, lineHeight: 1.4, margin: '14px 0 26px', whiteSpace: 'pre-line'}}>{SLIDES[i].notes ?? 'No notes for this slide.'}</div>
      <div style={{fontSize: 18, color: C.soft, marginBottom: 8}}>Next{ni === i && ns === s ? ' (end of deck)' : ''}</div>
      <div style={{width: 1920 * k, height: 1080 * k, overflow: 'hidden', border: `1px solid ${C.rule}`}}>
        <div style={{width: 1920, height: 1080, transform: `scale(${k})`, transformOrigin: '0 0', position: 'relative', background: C.paper}}>
          <Step.Provider value={{live: true, t: ns}}>
            <SlideNo.Provider value={ni + 1}>
              <N key={ni} />
            </SlideNo.Provider>
          </Step.Provider>
        </div>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<Deck />);
