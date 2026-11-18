# talk-slides: long-form rules

Companion to `SKILL.md`. Each rule is an explicit preference stated while building the INFORMS 2026 talk on a
teacher AI field experiment (the deck in `templates/talk-deck/` of this repo).

## Workflow
- Order of work: content and slide order first, approved by the user; visual style second.
- The plan lists, per slide: takeaway title, body, reveal steps, source (REUSE / ADAPT / NEW), assets needed or missing.
- Shared doc for words (Google Doc or similar): plans are prose with bold/italics, never tables. Slide copy goes into a
  new doc created with its content, one heading per slide, so the user edits text directly. Pull their edits back; do
  not paraphrase them.
- Fact check: every number, every direction of effect, every claim against the paper and the replication data.
  Record mismatches (paper text vs data, numbers found nowhere in the paper) in an "Ask coauthor" list.
- Never present a claim the data contradict. Say p ≈ .05–.10 results are weaker evidence in plain words.
- Exploratory analyses: backup only, title starts "Exploratory:", caption says "Not preregistered".
- Parallel workers on separate files. Small edits go to the worker already running. Large restructures on a git
  worktree branch. One commit per change, so any change can be reverted alone.
- Dev server in tmux; the URL hash (`#slide.step`) keeps the position across reloads.
- Screenshot every slide and every build (Playwright against `out/dev/` or the live file), inspect each, build a
  contact sheet. Report only after inspection passes.

## Publishing (GitHub Pages)
- A separate public repo holds only `index.html` (copy of the built offline live file) and `slides.pdf`.
- Never push the source repo, data, JSON, scripts or git history.
- Privacy gate first: partner, school and neighbourhood names removed; participant and teacher names removed;
  coordinates rounded to 2 decimals; every speaker note listed for the user (notes ship inside `index.html`); every image
  checked for names, headers, logos.

## Structure
- Arc: question; two views (optimist, pessimist); design (map with counts, tool screenshots translated, conditions);
  questions slide; results one outcome at a time; mechanisms (general point, moderation in speaker notes); Summary of
  results; one-sentence concluding statement; Thank you with QR codes.
- Questions slide: first appearance reveals one question per click; each later copy shows all questions with the
  active one black and the rest faded. No "Label:" prefixes.
- Summary of results: unnumbered one-liners, one per click, same order as the results.
- Concluding statement: one sentence, centred, alone. Levers and implications go to speaker notes.
- Thank you: two QR codes, labelled "Paper" and "Code and data".
- Backup (after Thank you, never deleted): overview, limitations, weekly emails, design details, robustness, by-arm
  tables, exploratory moderators. Reached by "Details" on the main slide and "Back" on the backup, white on white in
  a fixed corner, so the audience never sees them.
- Target 18–20 minutes.

## Visual
- White background, Helvetica Neue (no condensed weights), black text, grays for everything else.
- Big numbers: normal letter-spacing (no tightened tracking).
- Colour has meaning or is absent. Green/red only for optimist/pessimist pairs. Recurring categories keep one colour
  everywhere, including the category words in body text. Charts otherwise grayscale.
- Dark mode: D toggles; palette lightened in `DARK`; stills, PDF and MP4 stay light.
- Titles: same top position on every slide; claims, not topics; at most 2 balanced lines (`text-wrap: balance`).
  Follow-up steps start with "…". Optional gray subtitle, absolutely positioned so nothing moves.
- No headers, footers, section trackers, decorative rules, shadows, accent bars. Slide number centred at the bottom.
- No "·" separators. Use commas, line breaks or periods.
- Result slides carry no method fine print (SEs, controls, clustering, CI definitions, median-split definitions).
  Keep only what the audience needs to read the chart, such as a survey item's wording.
- Citations: small light-gray footnotes, appearing at the same build as their claim. Two-column slides: each
  column's citations sit under that column. No in-text parentheticals.

## Charts
- Hand-built SVG components in React. No chart library.
- Forest plots: point + CI per row; stars after the estimate († p<.10, * p<.05, ** p<.01, *** p<.001); p-values
  small and light; no star legend.
- Row order: main effect on top, then moderator blocks in a fixed order on every chart.
- One outcome per chart, full width. Never two outcomes crammed side by side.
- Shared x-axis within a slide; chart pinned at a fixed top (`TOP` in `src/moderators.tsx`), so geometry shifts 0 px
  between builds and between consecutive slides.
- First chart of a kind opens with an empty frame plus direction labels ("← AI harms", "AI helps →").
- Histograms: equal-width bins, no capped or catch-all bins. Cut the axis and add "N not shown" instead.
- Highlight: darken the key bars, add a visible band, fade non-highlighted rows to ~25% opacity.
- Takeaway layout: big number + one line on the left, chart on the right; each click swaps both together.

## Images, UI, chats, maps
- Screenshots sit in a padded white frame with a thin gray border, clear of the slide edges and the number.
- UI and emails are redrawn as vector replicas at native size; each string shares a grid cell with its translation,
  so Turkish→English crossfades in place with no layout change.
- Example chats: bubbles, teacher turns filled with the category colour, tool replies gray; newest turn outlined.
  No title, tag or caption. Translations lightly edited for idiom; a speaker note says so.
- Maps: fullscreen, no title, slightly zoomed out, private names removed. Per-dot counts sum to the totals in the box.
  Each click adds one count to the box and its dots together. Dot labels subdued. Baked PNG fallback (light and dark).

## Animation
- One item per click for every multi-part idea (reasons, columns, rows, counts, phases, chat turns).
- Instant builds. No fades, slides, zooms or bounces.
- Outcome charts: main effect, then each moderator block, then each highlight.
- Paragraph reveals: the whole paragraph is laid out from the start; the newest clause's key phrase is real bold
  (700) until the next clause; fixed line breaks chosen so bold never reflows a line.
- ← steps back through builds; the PDF shows each slide's final state.

## Wording
- Plain, short, full sentences. No meta labels ("Fits:", "directional", "Note:").
- Robustness rows: STE100-short; say what was checked and what was found.
- Overview states random assignment explicitly ("we randomly assigned…").
- Alp-specific: "intrinsic motivation" or "confidence", never bare "motivation"; "standardized test scores", never
  grades or exam scores; results use the May endline.

## Presenter
- Keys: → / space / PageDown next; ← / PageUp back; number + Enter jump; F full screen; B black; D dark; N notes
  overlay; P presenter window (notes + next build, keys in either window drive the deck).
- Mouse clicks never advance, so charts stay hoverable.
- Timer: 15:00 countdown top right, starts on the first advance past slide 1; T hide/show; R reset and hold;
  black under 2:00, then overtime as −0:42; `?timer=SECONDS` for rehearsal; sessionStorage keeps it across reloads.
