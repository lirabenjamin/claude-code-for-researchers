# Alp paper — INFORMS 2026 talk slides

Talk: "Generative AI Can Harm Teaching" (Sungu, Lira, Duckworth), INFORMS Annual 2026, session TD52, Tue 11/3.
Text numbers: the paper Google Doc (Paper tab), read 2026-10-26. Chart data: `src/data.json`, built from the
Zenodo replication package (zenodo.org/records/21414530) with `scripts/build_data.py`, which reruns the paper's own
Figure 2 code and chat-category mapping. The two sources agree to the third decimal.

**Present from `out/alp_informs_live.html`** (one offline file, open in Chrome). Nothing moves until you press a key:
→ / space / PageDown / clicker = next build · ← / PageUp = back · type a slide number then Enter = jump ·
F = full screen · B = black screen · D = dark / light theme (live deck and presenter window only; remembered per browser in localStorage, `?theme=dark` forces it; stills, PDF and MP4 stay light; dark map tiles fall back to `public/map_aegean_dark.png`, baked with `npm run bake-map -- dark`). Mouse clicks never advance: hover a score band on the test-score histogram or a
bar on the usage chart for its count; click the groups on the usage bar. Effect labels carry stars from the data's
p-values († p < .10, * p < .05, ** p < .01, *** p < .001); the slides show no star legend.

**Live editing: `npm run dev`** serves the deck at http://localhost:5180/ and reloads the tab within a second of any
save under `src/` (slides, charts, JSON data, and the `public/` images the slides import). The URL hash keeps the
slide and build (`#10.2`), so a reload lands where you were. It runs in the tmux session `alp-dev`
(`tmux attach -t alp-dev` to watch, `tmux kill-session -t alp-dev` to stop). It builds only the dev bundle in `out/dev/`;
`npm run render` still makes the offline file, stills, PDF and MP4.

**Talk timer** (live deck and presenter window only; never in stills, PDF or MP4): a small gray countdown from 15:00,
top right. It starts on the first key press past the title slide (slide 1, build 0), so a viewer who opens the deck
mid-way never sees it. T = show / hide. R = reset to 15:00 and hold; the next forward key press restarts it. Under
2:00 it turns black; past zero it counts overtime as −0:42. Reloads and slide jumps keep the clock (sessionStorage,
per tab). Rehearsal: add `?timer=SECONDS` before the hash, e.g. `http://localhost:5180/?timer=60#1.0` for a 1-minute
clock.

- `src/slides.tsx` — 27 main slides (through the thank-you slide) plus 14 backups (robustness, detail slides, arm splits, then the hidden limitations, design, overview and weekly-email slides), in the order of the approved restructuring plan
  (the approved restructuring plan); `slide(n, …)` sets how many key presses a slide takes. Every slide with several
  parts builds one part per key press, instantly (no fades: Ben's preference; `ANIMATE` in `src/ui.tsx` turns plain fades back on); stills, PDF and video show the final state.
  Slide numbers are the slide's position in the deck, so inserting a slide renumbers the rest
- `src/charts.tsx` — the interactive charts; `src/ui.tsx` — layout, type, colours
- `src/moderators.tsx` — the outcome chart, one layout for every outcome chart (slides 14–18 and 20): outcomes side by
  side as columns, rows in a fixed order (all students; teacher's prior AI use: light, heavy; teacher's baseline
  performance: below, above median; each moderator with its difference p), one shared x-axis per slide. One reveal
  order everywhere: main effects, then the prior-AI-use block, then the baseline-performance block (one per key press), then each highlighted result in turn (the rest drop to 25% opacity).
  The chart is pinned at a fixed spot (top 300 px), so it never moves between builds or between slides 14→16 and
  17→18; a one-column chart is one column wide, at the same height, centred. Slide 14 shows only the main effects (the
  five single survey items were dropped; the note under the chart keeps their summary)
- `src/toolflow.tsx` — slide 8: full-screen tool screenshots, one per build (`public/tool_login.png`,
  `public/tool_menu.png`, from Ben's PowerPoint teachers_llm_alp.pptx, slides 7–10)
- `src/toolflow.tsx` (`WeeklyEmail`) — slide 9: full-screen screenshot of the weekly usage email (Reminder arm), no builds.
  `public/weekly_email.png` is a processed copy: mail-client header cropped off, the teacher's name replaced by "Öğretmen"
- `src/timeline.tsx` — the slide-10 study timeline (vector, no image)
- `src/map.tsx` — the full-screen study map (Leaflet, Esri Light Gray tiles; the Aegean locations, one view, no fly-to).
  Per-location analytic-sample counts, the experiment box (design numbers, caption, prereg badge) and circle sizes: `src/campuses.json`. Offline, or in
  stills/PDF/video, it shows `public/map_aegean.png`; re-bake it with `npm run bake-map` after changing the view
- Colour rule: greyscale everywhere, except paired optimistic-vs-pessimistic views (slides 3 and 23), whose headings use
  `C.pro` green `#1B7837` and `C.con` red `#B2182B` from `src/ui.tsx`. Charts and pairs of harms (slide 19) stay grey. The slide-6 map also uses `C.con` for the study region and campus circles.
- Conversation categories (slides 10 and 11) have their own colours, the same on every slide: `C.teach` blue `#2166AC` (finished materials), `C.support` orange `#E08214` (teaching advice), `C.general` grey `#999999` (general chat); the paper calls these teaching material preparation, instructional support and general use. The stacked bar, its legend, the sub-category bars and the prompts histogram all use them; slide 11 colours 66% blue and 16% orange.
- Style and workflow rules: ~/.claude/skills/talk-slides/SKILL.md
- Backup links ("Details", "Back", "Model") are white on white: invisible to the audience, still clickable in the same spot in the live deck.
- No section tracker: removed in favor of the repeated questions slide (4), which reopens each results section with the active question in black.
- Wording rules: never a bare "motivation"; always "intrinsic motivation" or "confidence". Say "standardized test scores", never "grades" or "exam scores".
- `npm run render` — builds the live deck, plus backups: `out/stills/`, `out/alp_informs_slides.pdf` (all builds shown), `out/alp_informs_slides.mp4`
- Thank-you QR codes (paper, code and data): `src/qr.json`, rebuilt with `python3 -I scripts/make_qr.py src/qr.json`
  (needs `pip install qrcode==8.0`)
- Rebuild the chart data: `python3 -I scripts/build_data.py <unzipped replication package> src/data.json`
