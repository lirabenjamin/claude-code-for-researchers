import React from 'react';
import L from 'leaflet';
import leafletCss from 'leaflet/dist/leaflet.css';
import {Img} from 'remotion';
import campuses from './campuses.json';
import aegean from '../public/map_aegean.png';
import aegeanDark from '../public/map_aegean_dark.png';
import badge from '../public/prereg_badge.png';
import {C, SANS, SlideNo, fade, useShown, useStep, useTheme} from './ui';

// Study map, full screen and untitled: the Aegean locations. Per-location counts, the experiment box, caption and label
// positions live in src/campuses.json (`steps` holds one view; more would fly between them, one per key press). The live
// deck shows a Leaflet map over Esri tiles; the pre-rendered public/map_aegean.png covers it at rest and replaces the
// tiles when they fail to load.
// Stills and video always use the PNGs. Circles and labels are drawn here with the same Web Mercator maths as Leaflet.

const W = 1920;
const H = 1080;
const TILES = {
  light: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
  dark: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
};
const FALLBACK = {light: [aegean], dark: [aegeanDark]}; // one baked basemap per step and theme
const BAKE = typeof location !== 'undefined' && location.search.includes('bake'); // scripts/bake_map.mjs: tiles only

type DotSpec = {name?: string; group: string[]; dx: number; dy: number};
type PlaceSpec = {name: string; near: string[]; dx: number; dy: number};
type StepSpec = {
  box: {lon: number[]; lat: number[]};
  radius_per_sqrt_teacher?: number;
  dots?: DotSpec[];
  places?: PlaceSpec[];
};
const STEPS = campuses.steps as StepSpec[];
type View = {lat: number; lon: number; zoom: number};
type Pt = [number, number];

// Web Mercator in Leaflet's units (256-px tiles), so a point lands where Leaflet would draw it.
const wx = (lon: number, z: number) => (256 * 2 ** z * (lon + 180)) / 360;
const wy = (lat: number, z: number) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return 256 * 2 ** z * (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI));
};
const unY = (y: number, z: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / (256 * 2 ** z)))) * 180) / Math.PI;

// The largest zoom at which the whole box fits the slide, centred on the box.
const fit = ({box: {lon, lat}}: StepSpec): View => {
  const z = Math.log2(Math.min(W / (wx(lon[1], 0) - wx(lon[0], 0)), H / (wy(lat[0], 0) - wy(lat[1], 0))));
  return {lon: (lon[0] + lon[1]) / 2, lat: unY((wy(lat[0], z) + wy(lat[1], z)) / 2, z), zoom: z};
};
const VIEWS = STEPS.map(fit);
const project = (v: View) => (lat: number, lon: number): Pt => [
  wx(lon, v.zoom) - wx(v.lon, v.zoom) + W / 2,
  wy(lat, v.zoom) - wy(v.lat, v.zoom) + H / 2,
];

// A dot merges one or more locations: summed counts, teacher-weighted centre, area proportional to teachers.
const merge = (ids: string[]) => {
  const ls = ids.map((id) => campuses.locations.find((l) => l.id === id)!);
  const sum = (f: (l: (typeof ls)[number]) => number) => ls.reduce((a, l) => a + f(l), 0);
  const n = sum((l) => l.teachers);
  return {schools: sum((l) => l.schools), teachers: n, students: sum((l) => l.students), observations: sum((l) => l.observations), lat: sum((l) => l.lat * l.teachers) / n, lon: sum((l) => l.lon * l.teachers) / n};
};
const count = (n: number, what: string, bold = true) => (
  <>
    <span style={{fontWeight: bold ? 600 : 400}}>{n.toLocaleString('en-US')}</span> {n === 1 ? what.replace(/s$/, '') : what}
  </>
);
// The experiment box's rows. Row i arrives at build i + 1, in the box and (when it has a `field`) on every dot at once.
type Row = {n: number; what: string; field?: 'schools' | 'teachers' | 'students' | 'observations'; short?: string};
const ROWS = campuses.experiment.totals as Row[];
export const STUDY_MAP_BUILDS = ROWS.length;
// One line that fades in at build `at`; its space is kept before then, so nothing moves.
const Line: React.FC<{at: number; children: React.ReactNode}> = ({at, children}) => {
  const {live} = useStep();
  return <div style={{opacity: useShown(at), transition: fade(live)}}>{children}</div>;
};

const box: React.CSSProperties = {position: 'absolute', background: C.paper, border: `1.5px solid ${C.ink}`, fontFamily: SANS, whiteSpace: 'nowrap', textAlign: 'left'};

// (x, y) is the end of the leader line; the label sits on the side the line points to. Optional name, then the counts,
// one per build. The whole label (and its leader line) arrives with the first count. Labels are subdued (grey text,
// light border, plain numbers) so the experiment box leads; the place name stays a little darker.
const Label: React.FC<{x: number; y: number; dx: number; dy: number; name?: string; d: ReturnType<typeof merge>; opacity: number; transition: string}> = ({
  x,
  y,
  dx,
  dy,
  name,
  d,
  opacity,
  transition,
}) => {
  const tr = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'translate(0,-50%)' : 'translate(-100%,-50%)') : dy > 0 ? 'translate(-50%,0)' : 'translate(-50%,-100%)';
  return (
    <div className="map-label" style={{...box, background: C.mapLabelBg, border: `1.5px solid ${C.mapLabelRule}`, left: x, top: y, transform: tr, padding: '8px 16px 10px', color: C.mapLabelInk, opacity, transition}}>
      {name && <div style={{fontSize: 32, fontWeight: 600, marginBottom: 2, color: C.mapLabelName}}>{name}</div>}
      <div style={{fontSize: 26, lineHeight: 1.25}}>
        {ROWS.map((r, i) => r.field && <Line key={r.what} at={i + 1}>{count(d[r.field], r.short ?? r.what, false)}</Line>)}
      </div>
    </div>
  );
};

// Everything drawn on the basemap for one step: circles with leader lines and count labels, plus
// small place names (e.g. the city around a cluster of dots), centred at the teacher-weighted centre plus (dx, dy).
const Overlay: React.FC<{k: number; opacity: number; transition: string}> = ({k, opacity, transition}) => {
  const {live} = useStep();
  const lab = useShown(1); // labels and leader lines arrive with the first count
  const s = STEPS[k];
  const p = project(VIEWS[k]);
  const rk = s.radius_per_sqrt_teacher ?? 0;
  const labels = (s.dots ?? []).map((l) => {
    const d = merge(l.group);
    const at = p(d.lat, d.lon);
    const r = rk * Math.sqrt(d.teachers);
    const len = Math.hypot(l.dx, l.dy);
    return {...l, d, key: l.group.join('+'), at, r, from: [at[0] + (l.dx / len) * (r + 3), at[1] + (l.dy / len) * (r + 3)] as Pt, to: [at[0] + l.dx, at[1] + l.dy] as Pt};
  });
  return (
    <div className="map-overlay" data-step={k} style={{position: 'absolute', inset: 0, opacity, transition, pointerEvents: 'none'}}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        {labels.map((l) => (
          <line key={l.key} x1={l.from[0]} y1={l.from[1]} x2={l.to[0]} y2={l.to[1]} stroke={C.mapLabelLine} strokeWidth={1.5} style={{opacity: lab, transition: fade(live)}} />
        ))}
        {labels.map((l) => (
          <circle key={l.key} className="map-dot" cx={l.at[0]} cy={l.at[1]} r={l.r} fill={C.con} fillOpacity={0.8} stroke={C.paper} strokeWidth={1.5} />
        ))}
      </svg>
      {labels.map((l) => (
        <Label key={l.key} x={l.to[0]} y={l.to[1]} dx={l.dx} dy={l.dy} name={l.name} d={l.d} opacity={lab} transition={fade(live)} />
      ))}
      {(s.places ?? []).map((pl) => {
        const d = merge(pl.near);
        const [x, y] = p(d.lat, d.lon);
        return (
          <div
            key={pl.name}
            className="map-place"
            style={{position: 'absolute', left: x + pl.dx, top: y + pl.dy, transform: 'translate(-50%,-50%)', fontFamily: SANS, fontSize: 26, fontWeight: 600, color: C.ink, textShadow: `0 0 4px ${C.mapHalo}, 0 0 4px ${C.mapHalo}, 0 0 4px ${C.mapHalo}`}}
          >
            {pl.name}
          </div>
        );
      })}
    </div>
  );
};

// Top-right box: the experiment in brief (bold title with the preregistration badge beside it, the caption in small grey,
// then the design numbers one per line).
const Totals: React.FC = () => {
  const {live} = useStep();
  const tile: React.CSSProperties = useTheme() === 'dark' ? {background: '#ffffff', borderRadius: 10, padding: 4, boxSizing: 'border-box'} : {};
  const b: React.CSSProperties = {width: 84, marginLeft: 20, flex: 'none', ...tile};
  const e = campuses.experiment;
  return (
    <div className="map-totals" style={{...box, right: 48, top: 48, padding: '16px 24px 18px'}}>
      <div style={{display: 'flex', alignItems: 'center'}}>
        <div>
          <div style={{fontSize: 32, fontWeight: 700, color: C.ink}}>{e.title}</div>
          <div style={{fontSize: 22, color: C.soft, marginTop: 4}}>{campuses.caption}</div>
        </div>
        {live ? <img src={badge} style={b} /> : <Img src={badge} style={b} />}
      </div>
      <div style={{fontSize: 30, lineHeight: 1.25, color: C.ink, marginTop: 10}}>
        {ROWS.map((r, i) => (
          <Line key={r.what} at={i + 1}>
            {count(r.n, r.what)}
          </Line>
        ))}
      </div>
    </div>
  );
};

// Map chrome on every step: the slide number in a white pill, bottom centre, and the basemap credit, bottom right.
const Chrome: React.FC<{n: number}> = ({n}) => {
  const pos = React.useContext(SlideNo);
  return (
  <>
    <div style={{position: 'absolute', bottom: 34, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div className="slide-num" style={{fontFamily: SANS, fontSize: 22, color: C.soft, background: C.mapPill, borderRadius: 999, padding: '3px 16px'}}>
        {pos || n}
      </div>
    </div>
    <div className="map-credit" style={{position: 'absolute', right: 0, bottom: 0, fontFamily: SANS, fontSize: 16, color: C.mapCredit, background: C.mapCreditBg, padding: '3px 8px'}}>
      Basemap: Esri, HERE, Garmin, © OpenStreetMap contributors
    </div>
  </>
  );
};

const frame: React.CSSProperties = {position: 'absolute', inset: 0, width: W, height: H, overflow: 'hidden', background: C.paper};
const fill: React.CSSProperties = {position: 'absolute', inset: 0, width: W, height: H};

// Stills and video: the build clock picks the step; the pre-rendered basemaps and overlays cross-fade.
const StaticMap: React.FC<{n: number}> = ({n}) => {
  const o = STEPS.map((_, k) => (k ? useShown(k) : 1)); // STEPS is fixed, so the hook order never changes
  return (
    <div style={frame}>
      {FALLBACK.light.map((src, k) => (
        <Img key={k} src={src} style={{...fill, opacity: o[k]}} />
      ))}
      {STEPS.map((_, k) => (
        <Overlay key={k} k={k} opacity={o[k] * (1 - (o[k + 1] ?? 0))} transition="none" />
      ))}
      <Totals />
      <Chrome n={n} />
    </div>
  );
};

// Live deck: Leaflet flies between the steps. Once the map settles, the step's PNG (the same view, baked from the same
// tiles) fades in on top, so slow tiles never show as blur or holes, and the circles and labels appear. Any tile error
// switches to the PNGs alone, cross-fading between steps, for the rest of the talk.
const LiveMap: React.FC<{step: number; n: number}> = ({step, n}) => {
  const theme = useTheme();
  const el = React.useRef<HTMLDivElement>(null);
  const map = React.useRef<L.Map>();
  const [settled, setSettled] = React.useState(true);
  const [offline, setOffline] = React.useState(!BAKE && typeof navigator !== 'undefined' && !navigator.onLine);

  React.useEffect(() => {
    if (!document.getElementById('leaflet-css')) {
      const st = document.createElement('style');
      st.id = 'leaflet-css';
      // Fractional zooms scale the tiles, which leaves hairline seams between them. A 1-px overlap hides the seams; the
      // normal blend mode stops the overlap from showing as a light line (Leaflet's default is plus-lighter).
      st.textContent =
        String(leafletCss) + '.leaflet-container img.leaflet-tile{width:257px!important;height:257px!important;mix-blend-mode:normal}';
      document.head.appendChild(st);
    }
    const v = VIEWS[step];
    const m = L.map(el.current!, {
      center: [v.lat, v.lon],
      zoom: v.zoom,
      zoomSnap: 0,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
      touchZoom: false,
      fadeAnimation: !BAKE,
    });
    const tiles = L.tileLayer(TILES[theme], {maxNativeZoom: 16, maxZoom: 18, crossOrigin: true});
    tiles.on('load', () => (document.body.dataset.mapReady = '1'));
    tiles.on('loading', () => delete document.body.dataset.mapReady);
    if (!BAKE) tiles.on('tileerror', () => setOffline(true));
    tiles.addTo(m);
    m.on('moveend', () => setSettled(true));
    map.current = m;
    return () => {
      m.remove();
    };
  }, []);

  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const v = VIEWS[step];
    if (offline) {
      map.current?.setView([v.lat, v.lon], v.zoom, {animate: false});
      return;
    }
    setSettled(false);
    map.current?.flyTo([v.lat, v.lon], v.zoom, {duration: 1.0});
  }, [step]);

  return (
    <div style={frame} className="study-map" data-step={step} data-mode={offline ? 'fallback' : 'live'} data-settled={settled ? '1' : '0'}>
      {/* zIndex 0 keeps Leaflet's panes (z-index 400) below the PNGs and labels. */}
      <div ref={el} className="map-tiles" style={{...fill, zIndex: 0, background: C.mapTileBg, opacity: offline ? 0 : 1}} />
      {FALLBACK[theme].map((src, k) => (
        <img
          key={k}
          src={src}
          style={{...fill, opacity: !BAKE && (offline || settled) && k === step ? 1 : 0, transition: fade(true)}}
        />
      ))}
      {!BAKE && (
        <>
          {STEPS.map((_, k) => (
            <Overlay key={k} k={k} opacity={(offline || settled) && k === step ? 1 : 0} transition={fade(true, 200)} />
          ))}
          <Totals />
          <Chrome n={n} />
        </>
      )}
    </div>
  );
};

export const StudyMap: React.FC<{n: number}> = ({n}) => {
  const {live, t} = useStep();
  const theme = useTheme();
  return live ? <LiveMap key={theme} n={n} step={Math.max(0, Math.min(STEPS.length - 1, Math.round(t)))} /> : <StaticMap n={n} />;
};
