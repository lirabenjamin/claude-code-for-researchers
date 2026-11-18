---
name: pipeline-audit
description: Audit a research data-code-output-manuscript pipeline for correctness and consistency. Use this skill whenever the user wants to verify their analysis pipeline, check for bugs in statistical code, find hardcoded numbers in a manuscript, or ensure narrative descriptions match the actual results. Trigger phrases include "check my pipeline", "audit my code", "make sure my results are consistent", "verify my manuscript", "find magic numbers", "is this ready to submit", "scrub internal language", or any request to do a full review of a research project's code and writeup before submission or public release.
---

# Research Pipeline Audit

This skill performs a comprehensive audit of a research project to ensure the data → code → output → manuscript pipeline is correct, clean, and internally consistent. It is designed to run with a capable model and catch errors a human reviewer might miss.

## The Five Audit Tasks

Run all five in sequence. Report findings for each before moving to the next.

---

### Task 1: Statistical Method Correctness

Goal: verify that the code actually implements what it claims to implement.

#### 1a. Data integrity (precondition — run before anything else)

- **Duplicate participants.** Check that the unit-of-observation column (PROLIFIC_PID, participant_id, session_id, etc.) has no repeated values in any analytic frame. People retake surveys, panels duplicate-deliver, joins fan out — any of these silently inflate N and bias estimates because re-takers are no longer randomly assigned.
  - Look for `n_distinct(pid) == nrow(df)` checks or equivalent assertions.
  - If absent, run `df %>% count(pid) %>% filter(n > 1)` yourself.
  - Verify the dedup rule (typically: keep the FIRST attempt by RecordedDate / created_at — treatment is randomized at first contact, so re-takes are contaminated by exposure to the prior run). If the script keeps the LAST attempt or arbitrary attempt, flag it.
- **Joins fanning out.** After every left/inner join, verify nrow didn't grow unexpectedly.
- **Filter ordering.** Check that exclusions are applied to the right frame at the right time (e.g., bot-check exclusions should join the bot-check file before the analytic glm, not after).
- **Missing-value handling.** Verify `NA` participants aren't accidentally swept into a category by `==` (which returns `NA`, not `FALSE`) — use `!is.na(x) & x == "Y"` patterns.

For every analytic data frame: assert `nrow == n_distinct(pid)` and report any failure.

#### 1b. Statistical methods

- Read all analysis scripts. Understand what each function does.
- For every statistical method used (DiD, TWFE, SDiD, regression, mixed models, meta-analysis, etc.), verify:
  - The model formula is correct for the stated estimand
  - Fixed effects, weights, and clustering are applied correctly
  - The outcome variable and treatment indicator are coded correctly
  - Pre/post and treatment/control splits are defined correctly
  - Any optimization problems (e.g. cvxpy) have correct objective, constraints, and variable shapes
  - Standard errors and confidence intervals are computed correctly
  - **Every reported statistic is paired with its own p-value.** For each "estimate (statistic, p)" in the output, trace both numbers to the same model object AND the same parameter. Fitted objects carry several estimates (intercept, slope, limit estimate) next to one headline p-value, and pulling the label from one and the p from another produces a result that is wrong but plausible. Flag any emit/print that takes an estimate and a p-value from different fields (e.g., `fit$coefficients[1]` with `test$pval`).
  - **Check the parameterization a package uses before naming a parameter.** The same test is parameterized differently across sources, so the parameter that carries the test can switch. Known trap: in Egger (1997), the *intercept* of z on precision is the asymmetry test; in `metafor::regtest()` (default `predictor = "sei"`), the asymmetry test is the *slope* (`zval`, `dfs`, `pval`) and the intercept is the limit estimate (`est`, the effect at SE = 0). Report Egger as "t(df) = zval, p = pval", never as "intercept = …, p = pval".
- Flag any discrepancy between what the code does and what the methods section says it does
- Check for off-by-one errors in indexing, period definitions, or subsetting
- Check that transformations (standardization, log, etc.) are applied consistently across train/test or pre/post splits

Report: list of confirmed-correct methods, and any bugs or discrepancies found with file + line number. Always include a data-integrity verdict at the top (unique-PID assertion passed/failed for each analytic frame).

---

### Task 2: Remove Dead Code

Goal: the codebase should contain only what is needed to reproduce the manuscript.

- Trace the full execution path from raw data to final manuscript figures, tables, and numbers
- Identify code that is never called, produces outputs not used in the manuscript, or is clearly exploratory (ad hoc prints, scratch computations, commented-out blocks that are not needed)
- Do NOT remove:
  - Robustness checks that are referenced in the paper (even if in supplementary)
  - Functions that are called indirectly
  - Any code the user has explicitly flagged as intentional
- Propose a clean list of what to remove, with justification for each item
- If a `run_all.sh` or equivalent entry point exists, verify it actually reproduces all outputs

Report: list of dead code with file + line numbers and a recommendation (remove / keep / ask user).

---

### Task 3: Hunt for Magic Numbers

Goal: every number appearing in the manuscript should be generated by code, not typed by hand.

- Read the full manuscript (`.tex`, `.Rmd`, `.qmd`, or equivalent)
- Find every numeric value: effect sizes, sample sizes, percentages, p-values, confidence intervals, means, test statistics, dates, counts
- For each number, determine whether it is:
  - **Generated**: piped in from code output via `\input{}`, `\Sexpr{}`, `params$`, inline R, or equivalent → OK
  - **Hardcoded**: typed directly into the prose → FLAG
- Pay special attention to numbers in the abstract, results section, and figure/table captions — these are highest risk
- If the codebase uses a results file (e.g. `results.tex`, `numbers.tex`, `output/stats.csv`), verify the numbers in that file match what the analysis code produces

Report: list of hardcoded numbers with manuscript location (line number or paragraph), the value, and whether a corresponding code output exists that could replace it.

---

### Task 4: Narrative–Results Consistency

Goal: what the paper says should match what the numbers show.

- For every quantitative claim in the manuscript, find the corresponding number in the output
- Flag mismatches such as:
  - Claiming significance when p > .05 (or whatever threshold is stated)
  - Claiming non-significance when p < threshold
  - Describing a direction of effect (e.g. "remote students performed worse") that contradicts the sign of the coefficient
  - Citing a specific value (e.g. "a 0.3 GPA decrease") that does not match the output
  - Describing group differences that are not statistically supported
  - Overstating effect size or precision
  - A test statistic printed next to a p-value it did not produce (see Task 1b, statistic/p pairing)
- Also check:
  - Figure descriptions match what the figure actually shows
  - Table notes and column headers match the model being reported
  - Footnotes citing specific numbers are accurate

Report: list of consistent claims (brief), and any mismatches with manuscript location + the actual value from the output.

---

### Task 5: External Readiness (no internal language)

Goal: everything that ships (the manuscript, supplement, cover letter, response letter, figure and table notes, the public code, and its comments and README) should read cleanly to an outsider: a reviewer, an editor, or someone cloning the replication repo. It should not reveal the project's revision history, internal deliberation, or who said what.

Scan every submitted file and every file in the public code/replication package. Flag:

- **Revision-history language**: "earlier/previous/prior versions of this work", "in an earlier draft", "we now", "we previously", "originally", "was X, now Y", "changed from", "updated to", "the old/new spec", "no longer", "as before".
- **Internal reviewer or coauthor references**: "a reviewer concerned that…", "[Name]'s comment", "per [name]", "[name]'s edit", "as [name] suggested", first names of collaborators, personal nicknames, or pre-empting an imagined reviewer ("a skeptic might…" framed as rebuttal of an internal critique).
- **Internal thinking or workflow notes**: TODO, FIXME, XXX, TK, "check this", "not sure", "hack", "temporary", "for now", "placeholder", "[run pipeline]" stubs, fact-check IDs (A4, B27…), and changelog-style comments narrating bug fixes ("fixed the bug where…", "Figure 2 used to…").
- **Leftover artifacts**: commented-out alternative text in `.tex`, `\iffalse` blocks, `% old:` lines, tracked-changes macros (`\DIFadd`, `\DIFdel`), unused `\label`s pointing at cut figures, and file names like `*_old`, `*_v2`, `*_final_FINAL`.
- **Blind-review leaks** (when the venue is anonymized): author names, affiliations, funders, lab names, emails, identifying repository links (a figshare/OSF/GitHub record that lists an author), self-citations not in the venue's anonymized form, "our previous work (Name, year)", and file metadata (PDF Author field, `.docx` creator).

Suggested sweep (adapt the paths):
```bash
grep -rniE "earlier version|previous version|prior version|earlier draft|we now|originally|no longer|used to|was [0-9.]+|reviewer|TODO|FIXME|XXX|\bTK\b|hack|for now|placeholder|DIFadd|DIFdel|iffalse" manuscript/*.tex code/ README* \
  --include='*.tex' --include='*.py' --include='*.R' --include='*.qmd' --include='*.md' --include='*.sh'
grep -rniE "<collaborator first and last names>" manuscript/ code/
pdfinfo manuscript/*.pdf | grep -i "author\|creator"
```
Grep hits are candidates, not verdicts: "reviewer" in a cited paper title or "no longer" in a substantive claim is fine. Read each hit in context.

Fix by stating the current fact affirmatively ("Table S10 compares the main estimate with an alternative specification"), not by explaining what changed. Do not replace deleted internal rationale with new over-explaining sentences. Code comments may explain *why* the code does something, but not the history of how it got there; that belongs in git.

Report: list of hits with file + line, the offending text, and a proposed neutral rewrite or deletion.

---

## How to Run This Audit

1. Ask the user for:
   - The root directory of the project (or confirm you can see it)
   - The main manuscript file path
   - The entry point script (e.g. `run_all.sh`) if one exists
   - Any files to exclude (e.g. old versions, archived code)

2. Start by building a map of the project:
   ```
   data/ → code/ → output/ → manuscript
   ```
   Understand which scripts produce which outputs, and which outputs are cited in the manuscript.

3. Run all five tasks. Be thorough — the value of this audit is catching things humans miss.

4. Produce a final report organized by task, with:
   - A summary verdict (clean / issues found)
   - Itemized findings with file paths and line numbers
   - Recommended actions (fix, remove, replace with code-generated value, etc.)

---

## Output Format

```
## Pipeline Audit Report

### Task 1: Statistical Correctness
[PASS / ISSUES FOUND]
- ...

### Task 2: Dead Code
[CLEAN / ITEMS TO REMOVE]
- ...

### Task 3: Magic Numbers
[CLEAN / HARDCODED VALUES FOUND]
- ...

### Task 4: Narrative Consistency
[CONSISTENT / MISMATCHES FOUND]
- ...

### Task 5: External Readiness
[CLEAN / INTERNAL LANGUAGE FOUND]
- ...

### Summary
[Overall verdict and prioritized action list]
```

Keep findings actionable. For each issue, say exactly what the problem is, where it is, and what to do about it.
