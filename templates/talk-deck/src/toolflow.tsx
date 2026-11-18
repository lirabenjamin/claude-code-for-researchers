import React from 'react';
import {C, SANS, SlideNo, fade, useShown, useStep, useTheme} from './ui';

// The tool, full screen and untitled, redrawn as a vector replica of Ben's screenshots (public/tool_login.png,
// public/tool_menu.png) so every label can crossfade in place from Turkish to English. Turkish strings are copied
// exactly as the screenshots show them (the tool drops some diacritics, e.g. "Giris Yap", "Ders Plani Tasarlayici").
// Builds: 0 log-in (Turkish), 1 log-in (English), 2 workspace (Turkish), 3 workspace (English),
// 4 spotlight on the twelve assistants, 5 spotlight on the guided form.
// Each screen sits in a padded white frame with a thin gray border, centred, clear of the slide edges and the number.
// The workspace is drawn at the screenshot's native size (2332 x 1314) and scaled to fit; every string shares a grid
// cell with its translation, so each box fits the longer of the two and nothing moves when the language changes.
export const TOOL_STEPS = 5;
const W = 1920;
const H = 1080;
const PAD = 32; // white inner padding between screen and frame border
const FRAME_TOP = 22; // frame top edge; the frame's bottom stays above the slide number (top ~1016)
const NW = 2332; // workspace, native size
const NH = 1314;
const MH = 900; // workspace height on the slide
const S = MH / NH; // native -> slide scale
const MW = Math.round(NW * S); // its width (1597): ~128 px outer margin each side
const ML = Math.round((W - MW) / 2); // workspace left edge
const MT = FRAME_TOP + 1 + PAD; // workspace top edge (frame top + 1 px border + padding)
const CY = MT + MH / 2; // vertical centre shared by both frames
const LW = 868; // log-in screen, native size
const LH = 764;
// Layout of the workspace in native px. Button rows and panel bottom are measured from the rendered replica.
const BTN_TOP = 11;
const BTN_H = 72;
const ROW_GAP = 26;
const PANEL_TOP = 299;
const PANEL_BOTTOM = 790;
const SPOTS = [
  {at: 4, x0: 4, x1: 2316, y0: 3, y1: PANEL_TOP - 11},
  {at: 5, x0: 4, x1: 2316, y0: PANEL_TOP - 7, y1: PANEL_BOTTOM + 12},
];
const LANG_MS = 400;

// Crossfade weight of build k: on from k, off once build `until` lands.
const useBetween = (k: number, until?: number) => {
  const on = useShown(k);
  const off = useShown(until ?? 99);
  return until === undefined ? on : on * (1 - off);
};

// One string in both languages, stacked in the same grid cell; the box takes the size of the longer one.
const Tr: React.FC<{tr: React.ReactNode; en: React.ReactNode; p: number; style?: React.CSSProperties}> = ({tr, en, p, style}) => {
  const {live} = useStep();
  const f = fade(live, LANG_MS);
  return (
    <div style={{display: 'grid', ...style}}>
      <div style={{gridArea: '1 / 1', opacity: 1 - p, transition: f}}>{tr}</div>
      <div style={{gridArea: '1 / 1', opacity: p, transition: f}}>{en}</div>
    </div>
  );
};

const Spot: React.FC<{s: (typeof SPOTS)[number]; op: number}> = ({s, op}) => {
  const {live} = useStep();
  const [x0, x1, y0, y1] = [ML + s.x0 * S, ML + s.x1 * S, MT + s.y0 * S, MT + s.y1 * S];
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: op, transition: fade(live, 250)}}>
      <path
        d={`M0 0H${W}V${H}H0Z M${x0} ${y0}V${y1}H${x1}V${y0}Z`}
        fill={C.paper}
        fillOpacity={0.72}
        fillRule="evenodd"
      />
      <rect x={x0 + 2} y={y0 + 2} width={x1 - x0 - 4} height={y1 - y0 - 4} fill="none" stroke={C.ink} strokeWidth={4} />
    </svg>
  );
};

// ---- Log-in screen (native 868 x 764) ----
const LoginScreen: React.FC<{p: number}> = ({p}) => {
  const label: React.CSSProperties = {position: 'absolute', left: 42, fontSize: 30, fontWeight: 700, color: '#0a0a0a'};
  const input: React.CSSProperties = {
    position: 'absolute', left: 42, width: 767, height: 79, boxSizing: 'border-box', border: '2px solid #e5e5e5',
    borderRadius: 10, background: '#ffffff', display: 'flex', alignItems: 'center', paddingLeft: 33, fontSize: 27, color: '#757575',
  };
  const button: React.CSSProperties = {
    position: 'absolute', left: 42, width: 767, height: 79, borderRadius: 8, display: 'flex', alignItems: 'center',
    justifyContent: 'center', fontSize: 28, fontWeight: 600, color: '#ffffff',
  };
  return (
    <div style={{position: 'relative', width: LW, height: LH, background: '#ffffff', fontFamily: SANS}}>
      <div style={{...label, top: 74}}>Email</div>
      <div style={{...input, top: 133}}>you@example.com</div>
      <div style={{...label, top: 258}}>Password</div>
      <div style={{...input, top: 317, letterSpacing: 3}}>{'●'.repeat(8)}</div>
      <div style={{...button, top: 461, background: '#2a4dd0'}}>
        <Tr p={p} tr="Giris Yap" en="Sign in" style={{justifyItems: 'center'}} />
      </div>
      <div style={{...button, top: 573, background: '#171717'}}>
        <Tr p={p} tr="Kullanici Olustur" en="Create account" style={{justifyItems: 'center'}} />
      </div>
      <div style={{position: 'absolute', top: 694, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 18, fontSize: 27}}>
        <Tr p={p} tr="Sifrenizi mi unuttunuz?" en="Forgot your password?" style={{color: '#6b6b6b', justifyItems: 'end'}} />
        <Tr p={p} tr="Parolayi sifirla" en="Reset password" style={{color: '#0a0a0a', textDecoration: 'underline', textUnderlineOffset: 4, justifyItems: 'start'}} />
      </div>
    </div>
  );
};

// ---- Workspace (native 2332 x 1314) ----
const ASSISTANTS: [string, string][] = [
  ['ChatGPT-4', 'ChatGPT-4'],
  ['Ders Plani Tasarlayici', 'Lesson Plan Designer'],
  ['Geri Bildirim Araci', 'Feedback Tool'],
  ['Hata ve Kavram Yanılgısı Düzeltme', 'Error and Misconception Correction'],
  ['İdari İletisim Asistani', 'Administrative Communication Assistant'],
  ['Ödev-Sınav Uretici', 'Homework and Exam Generator'],
  ['Öğrenci Destek ve Strateji Geliştirme Rehberi', 'Student Support and Strategy Guide'],
  ['Öğrenciler için stres yönetimi', 'Stress Management for Students'],
  ['Öğretmen İyi Oluş ve Destek Rehberi', 'Teacher Well-being and Support Guide'],
  ['Performans Analiz ve Geri Bildirim Asistani', 'Performance Analysis and Feedback Assistant'],
  ['Seviye ve İlgiye Göre Farklılaştırma', 'Differentiation by Level and Interest'],
  ['Unite Plani Tasarimi', 'Unit Plan Design'],
];

const DESC_TR =
  "Bu araç, Türkiye'deki öğretmenlere günlük ders planı hazırlarken rehberlik eder. Öğrencilerin ihtiyaçlarına uygun, anlamlı ve katılımcı ders etkinlikleri tasarlamayı kolaylaştırır. Pratik, anlaşılır ve yaratıcı öneriler sunarak öğretmenin hedeflerine ulaşmasını destekler. Ayrıca günlük ders planı tasarımına yönelik basit ve esnek öneriler sunar. Örnek Promptlar Kavram Odaklı Etkinlik Tasarımı \"7. sınıf Fen Bilimleri dersinde 'Maddenin Halleri' konusunu daha somut ve eğlenceli hale getirmek için hangi etkinlikleri kullanabilirim?\" Beceri Geliştirme Çalışmaları \"5. sınıf Türkçe dersinde yazma becerilerini geliştirmek için hangi yaratıcı yazma etkinliklerini önerirsiniz?\" Tartışma ve Katılımı Teşvik Edici Stratejiler \"11. sınıf Sosyal Bilgiler dersinde 'Demokrasi ve İnsan Hakları' konusunu ele alırken öğrencilerin tartışmaya aktif katılımını sağlamak için hangi stratejiler etkili olabilir?\"";
const DESC_EN =
  "This tool guides teachers in Türkiye as they prepare daily lesson plans. It makes it easier to design meaningful, participatory lesson activities that fit students' needs. It helps teachers reach their goals by offering practical, clear and creative suggestions. It also offers simple, flexible suggestions for designing daily lesson plans. Example Prompts Concept-Focused Activity Design \"What activities can I use to make the topic 'States of Matter' more concrete and fun in 7th-grade Science?\" Skill-Building Exercises \"What creative writing activities would you suggest to develop writing skills in 5th-grade Turkish?\" Strategies to Encourage Discussion and Participation \"What strategies could work well to get students to take an active part in discussion when covering 'Democracy and Human Rights' in 11th-grade Social Studies?\"";

const Spinner: React.FC = () => (
  <svg width={16} height={24} viewBox="0 0 16 24" style={{position: 'absolute', right: 10, top: 14}}>
    <rect x={0.75} y={0.75} width={14.5} height={22.5} rx={7} fill="none" stroke="#9a9a9a" strokeWidth={1.5} />
    <path d="M4.5 9.5L8 6l3.5 3.5M4.5 14.5L8 18l3.5-3.5" fill="none" stroke="#333333" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Field: React.FC<{p: number; tr: string; en: string; w: number; spin?: boolean}> = ({p, tr, en, w, spin}) => (
  <div style={{position: 'relative', width: w, height: 52, flex: 'none', background: '#ffffff', borderRadius: 6, overflow: 'hidden', boxSizing: 'border-box', padding: '0 10px', display: 'flex', alignItems: 'center', fontSize: 25, color: '#9ca3af', whiteSpace: 'nowrap'}}>
    <Tr p={p} tr={tr} en={en} />
    {spin && <Spinner />}
  </div>
);

const FieldLabel: React.FC<{p: number; tr: string; en: string}> = ({p, tr, en}) => (
  <Tr p={p} tr={tr} en={en} style={{fontSize: 25, fontWeight: 700, color: '#0a0a0a', whiteSpace: 'nowrap', flex: 'none'}} />
);

const Workspace: React.FC<{p: number}> = ({p}) => (
  <div style={{position: 'absolute', left: 0, top: 0, width: NW, height: NH, transform: `scale(${S})`, transformOrigin: '0 0', background: '#ffffff', fontFamily: SANS, overflow: 'hidden'}}>
    <div style={{position: 'absolute', left: 6, top: 5, right: 18, bottom: 0, background: '#fafafa'}} />
    {/* The twelve assistants; the selected one (Lesson Plan Designer) in green. */}
    <div style={{position: 'absolute', left: 15, top: BTN_TOP, width: 2290, display: 'flex', flexWrap: 'wrap', columnGap: 25, rowGap: ROW_GAP}}>
      {ASSISTANTS.map(([tr, en], i) => (
        <div
          key={en}
          style={{
            height: BTN_H, boxSizing: 'border-box', padding: '0 25px', display: 'flex', alignItems: 'center',
            border: `2px solid ${i === 1 ? '#7a7a7a' : '#8c8c8c'}`, borderRadius: 7, background: i === 1 ? '#487c2f' : '#ffffff',
            fontSize: 25, color: '#111111', whiteSpace: 'nowrap',
          }}
        >
          <Tr p={p} tr={tr} en={en} style={{justifyItems: 'center'}} />
        </div>
      ))}
    </div>
    {/* The selected assistant: description, then the guided form. */}
    <div style={{position: 'absolute', left: 15, top: PANEL_TOP, width: 2284, height: PANEL_BOTTOM - PANEL_TOP, boxSizing: 'border-box', border: '2px solid #8c8c8c', borderRadius: 6, background: '#fafafa', padding: '18px 16px 0'}}>
      <Tr p={p} tr={DESC_TR} en={DESC_EN} style={{fontSize: 25, lineHeight: '36.7px', color: '#111111'}} />
      <div style={{display: 'flex', alignItems: 'center', marginTop: 22, gap: 22}}>
        <FieldLabel p={p} tr="Ders:" en="Subject:" />
        <Field p={p} tr="Ders Seçiniz veya yazınız" en="Select or type a subject" w={378} />
        <FieldLabel p={p} tr="Sınıf:" en="Grade:" />
        <Field p={p} tr="Sınıf Seçiniz veya yazınız" en="Select or type a grade" w={376} />
        <FieldLabel p={p} tr="Tema/Ünite:" en="Theme/Unit:" />
        <Field p={p} tr="Tema/Ünite Seçiniz veya yazınız" en="Select or type a theme/unit" w={376} />
      </div>
      <div style={{display: 'flex', alignItems: 'center', marginTop: 24, gap: 22}}>
        <FieldLabel p={p} tr="Haftalık Ders Saati:" en="Weekly class hours:" />
        <Field p={p} tr="Saat giriniz" en="Enter hours" w={378} spin />
        <FieldLabel p={p} tr="Üniteye Ayrılan Ders Saati:" en="Class hours for this unit:" />
        <Field p={p} tr="Saat giriniz" en="Enter hours" w={378} spin />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 15, height: 67}}>
        <svg width={40} height={70} style={{position: 'absolute', left: 26, top: 4}}>
          <path d="M6 4L24 34L6 64" fill="none" stroke="#111111" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div style={{position: 'absolute', left: '50%', transform: 'translateX(-50%)', height: 67, minWidth: 131, boxSizing: 'border-box', padding: '0 26px', borderRadius: 6, background: '#4e77ef', color: '#ffffff', fontSize: 25, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <Tr p={p} tr="Baslat" en="Start" style={{justifyItems: 'center'}} />
        </div>
      </div>
    </div>
    {/* Chat box at the bottom, cut off by the screen edge as in the screenshot; its placeholder is English already. */}
    <div style={{position: 'absolute', left: 562, top: 1228, width: 1202, height: 130, boxSizing: 'border-box', border: '3px solid #e6e6e6', borderRadius: 22, background: '#fafafa'}}>
      <svg width={34} height={34} style={{position: 'absolute', left: 29, top: 26}}>
        <circle cx={17} cy={17} r={13.5} fill="none" stroke="#222222" strokeWidth={2.2} />
        <path d="M17 11v12M11 17h12" stroke="#222222" strokeWidth={2.2} strokeLinecap="round" />
      </svg>
      <div style={{position: 'absolute', left: 92, top: 25, fontSize: 26, color: '#555555', whiteSpace: 'pre'}}>{'Ask anything. Type @  /  #  !'}</div>
      <svg width={47} height={47} style={{position: 'absolute', left: 1132, top: 18}}>
        <rect width={47} height={47} rx={6} fill="#8a8a8a" />
        <path d="M34 13L13 22l9 3 3 9z M22 25l12-12" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
    <div style={{position: 'absolute', left: 2252, top: 1290, width: 46, height: 46, borderRadius: 23, background: '#5a5a5a'}} />
  </div>
);

export const ToolFlow: React.FC<{n: number}> = ({n}) => {
  const {live} = useStep();
  const pos = React.useContext(SlideNo);
  const pLogin = useBetween(0, 2);
  const enLogin = useShown(1);
  const pMenu = useShown(2);
  const enMenu = useShown(3);
  const spots = [useBetween(4, 5), useBetween(5)];
  const f = fade(live, 250);
  // The tool stays light in the dark theme, as a screenshot of a real app: a white frame with rounded corners.
  const frame: React.CSSProperties = {position: 'absolute', padding: PAD, background: '#ffffff', border: `1px solid ${C.shot}`, borderRadius: useTheme() === 'dark' ? 12 : 0};
  return (
    <div style={{position: 'absolute', inset: 0, background: C.paper, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, opacity: pLogin, transition: f}}>
        <div style={{...frame, left: '50%', top: CY, transform: 'translate(-50%, -50%)'}}>
          <LoginScreen p={enLogin} />
        </div>
      </div>
      <div style={{position: 'absolute', inset: 0, opacity: pMenu, transition: f}}>
        <div style={{...frame, left: ML - PAD - 1, top: FRAME_TOP}}>
          <div style={{position: 'relative', width: MW, height: MH, overflow: 'hidden'}}>
            <Workspace p={enMenu} />
          </div>
        </div>
        {SPOTS.map((s, i) => (
          <Spot key={s.at} s={s} op={spots[i]} />
        ))}
      </div>
      {/* White backing so the number stays legible over the screen. */}
      <div style={{position: 'absolute', bottom: 34, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
        <div style={{background: C.paper, padding: '2px 14px', fontFamily: SANS, fontSize: 22, color: C.soft}}>{pos || n}</div>
      </div>
    </div>
  );
};

// The weekly usage email (AI Access + Reminder arm), redrawn as a generic webmail window, untitled like the tool
// screenshots. Build 0: the Turkish original; build 1: every string crossfades in place to English. Each string sits
// with its translation in one grid cell, so its box fits the longer of the two and nothing moves. The teacher's name
// is replaced by "Öğretmen". Chart values are read off Ben's screenshot of a real email and are approximate.

// Tr in SVG: both strings at the same anchor.
const SvgTr: React.FC<{tr: string; en: string; p: number} & React.SVGProps<SVGTextElement>> = ({tr, en, p, ...rest}) => {
  const {live} = useStep();
  const f = fade(live, LANG_MS);
  return (
    <>
      <text {...rest} style={{opacity: 1 - p, transition: f}}>{tr}</text>
      <text {...rest} style={{opacity: p, transition: f}}>{en}</text>
    </>
  );
};

type Bars = {title: [string, string]; y: [string, string]; dept: number; you: number; max: number; ticks: number[]; goal?: number};
const CHARTS: Bars[] = [
  {title: ['Toplam 8 istem biriktirdiniz', 'You sent 8 prompts in total'], y: ['İstem Sayısı', 'Prompts'], dept: 33, you: 8, max: 54, ticks: [0, 10, 20, 30, 40, 50], goal: 50},
  {title: ['Toplam 3 sohbet yaptınız', 'You had 3 conversations in total'], y: ['Sohbet Sayısı', 'Conversations'], dept: 3.5, you: 3, max: 3.7, ticks: [0, 1, 2, 3]},
  {title: ['Toplam 1 dakika sohbet ettiniz', 'You chatted for 1 minute in total'], y: ['Dakika Sohbet Ettiniz', 'Minutes'], dept: 3.9, you: 1, max: 4.1, ticks: [0, 1, 2, 3, 4]},
];
const CW = 540; // one chart
const CH = 330;
const BAR = '#5a5a5a';

const EmailChart: React.FC<{c: Bars; p: number}> = ({c, p}) => {
  const [l, r, t, b] = [86, 14, 52, 46];
  const pw = CW - l - r;
  const ph = CH - t - b;
  const y = (v: number) => t + ph * (1 - v / c.max);
  const slot = pw / 2;
  const bw = slot * 0.8;
  const txt = {fontFamily: SANS, fill: '#333333'};
  return (
    <svg width={CW} height={CH} style={{display: 'block', overflow: 'visible'}}>
      <SvgTr tr={c.title[0]} en={c.title[1]} p={p} x={l} y={26} fontSize={24} {...txt} />
      <line x1={l} x2={l} y1={t - 6} y2={t + ph} stroke="#555555" strokeWidth={1.5} />
      <line x1={l} x2={l + pw} y1={t + ph} y2={t + ph} stroke="#555555" strokeWidth={1.5} />
      {c.ticks.map((v) => (
        <g key={v}>
          <line x1={l - 6} x2={l} y1={y(v)} y2={y(v)} stroke="#555555" strokeWidth={1.5} />
          <text x={l - 10} y={y(v) + 6} fontSize={17} textAnchor="end" {...txt} fill="#555555">{v}</text>
        </g>
      ))}
      <SvgTr tr={c.y[0]} en={c.y[1]} p={p} x={0} y={0} fontSize={20} textAnchor="middle" {...txt}
        transform={`translate(${l - 52} ${t + ph / 2}) rotate(-90)`} />
      {[c.dept, c.you].map((v, i) => (
        <rect key={i} x={l + slot * i + (slot - bw) / 2} y={y(v)} width={bw} height={t + ph - y(v)} fill={BAR} />
      ))}
      <SvgTr tr="Bölüm ortalaması" en="Department average" p={p} x={l + slot / 2} y={t + ph + 30} fontSize={18} textAnchor="middle" {...txt} fill="#555555" />
      <SvgTr tr="Siz" en="You" p={p} x={l + slot * 1.5} y={t + ph + 30} fontSize={18} textAnchor="middle" {...txt} fill="#555555" />
      {c.goal !== undefined && (
        <>
          <line x1={l} x2={l + pw} y1={y(c.goal)} y2={y(c.goal)} stroke="#d62728" strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
          <SvgTr tr="Hedefiniz 50 istem" en="Your goal: 50 prompts" p={p} x={l + pw / 2} y={y(c.goal) + 26} fontSize={20} textAnchor="middle" {...txt} />
        </>
      )}
    </svg>
  );
};

export const WeeklyEmail: React.FC<{n: number}> = ({n}) => {
  const pos = React.useContext(SlideNo);
  const p = useShown(1); // Turkish -> English
  const body: React.CSSProperties = {fontFamily: SANS, fontSize: 25, lineHeight: 1.36, color: '#222222'};
  const gap = {marginBottom: 14};
  return (
    <div style={{position: 'absolute', inset: 0, background: C.paper, overflow: 'hidden', fontFamily: SANS}}>
      <div style={{position: 'absolute', top: 26, left: 40, right: 40, bottom: 118, border: `1px solid ${C.shot}`, borderRadius: 12, overflow: 'hidden', background: '#ffffff', display: 'flex', flexDirection: 'column'}}>
        {/* Window bar: three neutral dots, no branding. */}
        <div style={{height: 40, flex: 'none', background: '#f1f1f1', borderBottom: '1px solid #e0e0e0', display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 18}}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{width: 13, height: 13, borderRadius: 7, background: '#cfcfcf'}} />
          ))}
        </div>
        <div style={{flex: 1, padding: '20px 56px 0', display: 'flex', flexDirection: 'column'}}>
          <Tr p={p} tr="Bu Haftaki AI Kullanım Raporunuz" en="Your AI Usage Report This Week" style={{fontSize: 34, color: '#1a1a1a', marginBottom: 16}} />
          <div style={{display: 'flex', alignItems: 'center', gap: 16, paddingBottom: 14, borderBottom: '1px solid #e6e6e6', marginBottom: 16}}>
            <div style={{width: 46, height: 46, borderRadius: 23, background: '#c4c4c4', flex: 'none'}} />
            <div style={{fontSize: 22, fontWeight: 700, color: '#222222', flex: 1}}>AI Teaching Assistant team</div>
            <div style={{fontSize: 19, color: '#777777'}}>Sun, Feb 9, 2025</div>
          </div>
          <div style={body}>
            <Tr p={p} tr="Merhaba Öğretmen," en="Hello Teacher," style={{...gap, fontWeight: 700}} />
            <Tr p={p} tr="İşte AI aracını kullanımınıza dair bazı veriler:" en="Here is some data on your use of the AI tool:" style={{marginBottom: 6}} />
            <ul style={{margin: '0 0 14px', paddingLeft: 34}}>
              <li><Tr p={p} tr={<><b>8</b> mesaj gönderdiniz.</>} en={<>You sent <b>8</b> messages.</>} /></li>
              <li><Tr p={p} tr={<><b>3</b> sohbet gerçekleştirdiniz.</>} en={<>You had <b>3</b> conversations.</>} /></li>
              <li><Tr p={p} tr={<>AI'yi toplamda yaklaşık <b>1</b> dakika kullandınız.</>} en={<>You used the AI for about <b>1</b> minute in total.</>} /></li>
            </ul>
            <Tr p={p} tr="Daha fazla keşfetmek için harika bir başlangıç yaptınız! Yeni hafta için başarılar dilerim." en="You've made a great start toward exploring more! Wishing you a successful new week." style={gap} />
            <Tr p={p} tr="Herhangi bir sorunuz olursa bana ulaşabilirsiniz." en="Feel free to reach out with any questions." style={gap} />
            <Tr p={p} tr="Sevgiler" en="Best wishes" />
          </div>
          <div style={{flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: 10}}>
            {CHARTS.map((c) => (
              <EmailChart key={c.y[1]} c={c} p={p} />
            ))}
          </div>
        </div>
      </div>
      <div style={{position: 'absolute', bottom: 76, left: 0, right: 0, textAlign: 'center', fontSize: 19, color: C.cite}}>
        Weekly usage email to AI-arm teachers (Reminder arm). Original in Turkish.
      </div>
      <div style={{position: 'absolute', bottom: 34, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
        <div style={{background: C.paper, padding: '2px 14px', fontSize: 22, color: C.soft}}>{pos || n}</div>
      </div>
    </div>
  );
};
