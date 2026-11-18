---
name: talk-slides
description: Build or restyle an academic research talk as a minimal, click-to-reveal web deck (React + Remotion), by copying the template deck in templates/talk-deck of claude-code-for-researchers. Use when the user says "make slides", "talk deck", "presentation", "conference talk", "job talk", "seminar", "restyle slides", "slides for my paper", "fix the slides", or asks for any research presentation.
---

# Talk slides (academic research talks)

Codifies a conference talk (INFORMS 2026, a teacher-AI field experiment) that worked well: minimal black-and-white slides, one idea per click, hand-built charts, a live offline HTML deck plus PDF backup. Full rule list with examples: [reference.md](reference.md).

## Setup (once)
The template lives in this repo at `templates/talk-deck/`. It is the real INFORMS deck with the school locations replaced by made-up example sites; its slides show what each component looks like.

```bash
git clone --depth 1 https://github.com/lirabenjamin/claude-code-for-researchers /tmp/ccfr
cp -r /tmp/ccfr/templates/talk-deck ~/talks/<my-talk>   # one folder per talk
cd ~/talks/<my-talk> && npm install
```
Requires Node 18+, Python 3 (for `scripts/*.py` and the PDF step), and Chrome or `npx playwright install chromium` for stills and the map bake.

## Template: copy, never rewrite
Copy the template for each new talk (never edit it in place), `npm install`, then replace content. Its `README.md` documents keys and files.

| Need | Reuse |
|---|---|
| Layout, pinned title, subtitle, slide number | `Slide`, `Footer`, `Note`, `Prose` in `src/ui.tsx` |
| Step clock, reveals, instant builds | `slide(n, …)`, `Reveal`, `useShown`, `useStep`, `fade`/`ANIMATE=false` (`src/ui.tsx`) |
| Title that changes in place ("…especially for…") | `SwapTitle` (`src/ui.tsx`) |
| Speaker notes | `notes(S, text)` (`src/ui.tsx`) |
| Colour tokens, dark mode | `LIGHT`/`DARK`/`C` (CSS variables) in `src/ui.tsx`; toggle in `src/live.tsx` |
| Citations under a claim / under each column | `Cites` (`src/ui.tsx`), `ColumnCites` (`src/slides.tsx`) |
| Forest plot, main effect + moderators, highlight steps | `OutcomeChart` + `ChartStep` script in `src/moderators.tsx` |
| Big number left + chart right, swapping per idea | `Takeaway`, `Categories`, `useOnly` in `src/usage.tsx` |
| Fullscreen study map, per-dot counts, offline PNG | `StudyMap` (`src/map.tsx`), data `src/campuses.json` (example sites), `npm run bake-map [-- dark]` |
| Vector UI replica with crossfading translation | `ToolFlow`, `WeeklyEmail`, `Tr`, `SvgTr` in `src/toolflow.tsx` |
| Example chats as bubbles | `Bubble`, `Conversation`, `type Chat` (`src/slides.tsx`) |
| Repeated questions slide | `QuestionList`, `Questions`, `Back(i)` (`src/slides.tsx`) |
| Green/red two-views pair (opening and closing bookend) | `Pair`, `View`, `Divider` (`src/slides.tsx`) |
| Paragraph reveal with bold newest phrase | `OVERVIEW`, `Chunk` (`src/slides.tsx`) |
| Hidden Details/Back links to backups | `JumpTo`, `withBack`, `PoolLinks` (`src/slides.tsx`) |
| QR codes on the thank-you slide | `QR`, `Thanks` (`src/slides.tsx`); `scripts/make_qr.py` → `src/qr.json` |
| Histogram, item chart, stars, p-values | `ExamHistogram`, `ItemChart`, `stars`, `pval`, `EstLabel` (`src/charts.tsx`) |
| Vector timeline | `Timeline` (`src/timeline.tsx`) |
| Chart data from your replication package | `scripts/build_data.py` (pattern for every `build_*.py`) |
| Live reload | `npm run dev` (`scripts/dev.mjs`, port 5180, hash `#slide.step` survives reload) |
| Offline single file, stills, PDF, MP4 | `npm run render` (`render.sh` + `scripts/inline_deck.py`) |
| Timer, notes overlay, presenter window | `Clock`, `Presenter`, key handler in `src/live.tsx` |

## Workflow
1. **Restructure first, style second.** Draft a slide-by-slide plan (takeaway title, content, reveal steps, REUSE/ADAPT/NEW). Get the user's approval before building. Why: restyling slides that later get cut wastes the most time.
2. **Words in a shared doc.** Plans are plain prose with bold/italics, never tables. Put slide copy in a doc (one heading per slide) so the user rewrites titles there; pull their edits back into `src/slides.tsx` without paraphrasing.
3. **Fact-check every number** against the paper and the data before it goes on a slide. Verify the direction of each effect. Flag paper-vs-data mismatches. Keep an "Ask coauthor" list. Never present a claim the data contradict. Label p ≈ .05–.10 honestly. Exploratory analyses go to backup, titled "Exploratory" and noted "Not preregistered", never into the main talk.
4. **Build in parallel** when possible: one worker per file set, never two workers on the same files. Big restructures go in a git worktree. Commit per change.
5. **The user watches live.** Run `npm run dev` (e.g. in tmux: `tmux new -d -s <deck>-dev 'npm run dev'`) and give them the localhost URL.
6. **Screenshot every step.** Every slide and every reveal step, inspected before reporting, plus a contact sheet. Why: overflow, title drift and chart jumps only show in renders.
7. **Render** (`npm run render`): offline live HTML + PDF backup + stills + MP4. Hand over clickable links.
8. **Publish** only after the privacy gate (below): e.g. GitHub Pages with ONLY `index.html` (the built live file) and `slides.pdf`. Never source, data or history.

## Structure
- **Arc:** question → two views (optimist green / pessimist red) → design (map with counts, tool screenshots, conditions/arms) → questions slide → results, one outcome at a time, each section reopened by the questions slide → mechanisms (the general point; moderation lives in speaker notes) → Summary of results → one-sentence concluding statement → Thank you with QR codes (Paper; Code and data).
- **Questions slide** before each section: current question black, others faded; no labels before colons.
- **Summary of results:** unnumbered one-liners, one per click, same order as the talk.
- **Hide, never delete.** Overview, limitations, design details, robustness, by-arm tables, exploratory moderators go to backup after the thank-you slide. Reach them with invisible "Details"/"Back" links (white on white, fixed corner).
- **Length:** ~18–20 min ≈ 25 main slides with builds.
- **Show, don't tell.** The screens that show what participants saw and did (the game, the chat, survey screens, stimuli, app screenshots) are the talk's evidence and its most memorable part. Never cut them to save time. When a deck must get shorter, cut text slides first: motivation, roadmaps, literature, summaries, and slides that describe in words something a screen already shows. Every study kept in the talk keeps at least one screen of the participant's experience. Before proposing cuts, list the stimulus screens you are keeping and flag any you would drop, with the reason, so the user can veto.

## Visual
- **Minimal:** white background, `"Helvetica Neue", Helvetica, Arial` (never condensed; normal letter-spacing on big numbers), black and grays.
- **Colour only with meaning:** green `#1B7837` / red `#B2182B` for optimist/pessimist pairs; one fixed colour per recurring category, also applied to those words in text. Never hardcode a hex in a slide: use `C.*` tokens so dark mode (D) works.
- **Titles:** pinned at the same height on every slide; takeaway claims, 1–2 balanced lines; follow-up steps use a leading ellipsis ("…especially for teachers higher in baseline AI use"); optional smaller gray `subtitle`.
- **No chrome:** no headers, footers, section trackers, rules or shadows. Centred slide number only.
- **No eyebrow tags:** never a small uppercase label above the title ("STUDY 2 · RESULT", "PART 2"). The title alone carries the slide.
- **No middle dot (·), ever.** Put items on separate lines, or use a comma. Check every new or edited slide for '·'.
- **Applies to every research deck**, including lab-meeting and pilot decks, even when the user asks for "a webpage": the live deck is already a webpage.
- **No method fine print on result slides** (SEs, controls, "Bars are 95% CIs"): backups only.
- **Citations:** small gray footnotes that appear with their claim; on two-column slides, under their own column.
- **Charts:** hand-built SVG in React, no chart library. See reference.md → Charts. Essentials: forest plots with stars after the estimate and small light p-values, no star legend; main effect on top, moderators below in a fixed order; one outcome per full-width chart; geometry fixed across steps (0 px shift); an empty-frame orientation step ("← AI harms | AI helps →") before the first chart; true equal-width histogram bins; highlight = darken key bars + band, fade the rest to ~25%.
- **Takeaway + chart:** big number left, supporting chart right, swapping together per idea.
- **Screenshots** in padded frames. Redraw UI and emails as native vector replicas so translated text crossfades in place.
- **Example chats:** bubbles coloured by category, conversation only (no title, tag or caption); lightly edited translations, with a speaker note saying so.
- **Maps:** fullscreen, no title, private names removed, per-dot counts that sum to the totals, one count per click (box and dot together), subdued dot labels, offline PNG fallback.

## Animation
- Every multi-part idea reveals one item per click; moderator blocks one at a time, then highlight steps.
- Instant builds, no fades (`ANIMATE = false`). Back (←) steps back through builds. PDF shows the final state.
- Paragraph reveals bold only the key phrase of the newest clause (real weight 700; fixed line breaks so nothing reflows).

## Wording
- Plain, short, full sentences. No jargon labels ("Fits:", "directional"). Robustness rows: short sentences saying what was checked and found.
- Make random assignment explicit in the overview.
- Project-specific wording rules (e.g. which outcome names to use) live with the project.

## Presenter
- N = notes overlay, P = presenter window (notes + next build), F = full screen, B = black, D = dark mode, number + Enter = jump.
- Timer: 15:00 countdown top right, starts on the first advance past slide 1; T hides, R resets; `?timer=SECONDS` for rehearsal. Live deck only.
- Speaker notes ship in the public file: write them as if the audience could read them.

## Talk-day safety and privacy gate
- Offline: everything inlined into one HTML file; fallback PNGs for map tiles and remote assets; PDF backup always rendered.
- Before publishing: no partner, school or neighbourhood names; no participant names; site coordinates removed or coarsened; list every speaker note for the user to approve; check every image (crop mail headers, names, logos).
