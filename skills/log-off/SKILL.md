---
name: log-off
description: End-of-session wrap-up — updates the global todo.md and comms.md, writes a per-project current_state.md handoff, commits/pushes the project repo if applicable, and creates a handoff briefing for the next session. Use when the user says "log off", "wrap up", "call it a night", "done for today", or is ending a work session.
---

# Log Off

End-of-session ritual that wraps up the day's work, updates tracking files, and creates a handoff so the next session picks up instantly without re-onboarding.

> **Setup note:** Replace `{{WORKSPACE}}` below with the folder that holds your global tracking files (e.g., `~/notes/chat/` or `~/Documents/claude-workspace/`). Replace `{{PHONE}}` with your iMessage-capable phone number (or remove the notify step entirely).

## Tracking model (read this first)

- **todo.md** — ONE global, portfolio-wide file at `{{WORKSPACE}}/todo.md`. Cross-project.
  Keeping `{{WORKSPACE}}` under version control is recommended.
- **comms.md** — ONE global file at `{{WORKSPACE}}/comms.md`.
- **current_state.md** — PROJECT-SPECIFIC. Written to `<project repo root>/current_state.md`,
  where the project repo root is the git root of the session's working directory. Each project
  keeps its own cold-start handoff. This is NOT global.

This skill does not pause for confirmation before writing files. Step 2 presents the recap and
Step 3 proceeds immediately after. The user can still interrupt during the recap if something
needs fixing before the writes happen. (If you prefer a confirmation gate, add "wait for the
user to confirm" at the end of Step 2.)

---

## Step 1: Review the Session (read-only)

Gather context about what happened this session. Run these in parallel where possible.

### 1a. Determine the project repo
- Run `git rev-parse --show-toplevel` from the session's working directory.
- If it returns a path, that is the **project repo root** — `current_state.md` goes at
  `<repo root>/current_state.md`.
- If it fails (not inside a git repo), there is nowhere project-specific to write
  `current_state.md`. Tell the user and **skip the per-project current_state write**
  (Steps 3c and 4). Still do the global todo + comms updates.

### 1b. Global files
- Read `todo.md` at `{{WORKSPACE}}/todo.md`
- Read `comms.md` at `{{WORKSPACE}}/comms.md`

### 1c. Per-project current_state
- Read `<repo root>/current_state.md` (if it exists)

### 1d. Session history
- Review the conversation history for:
  - Tasks completed
  - Decisions made
  - New items that came up
  - Open questions or blockers
  - Files created or modified

### 1e. Git status
- If inside a git repo (from 1a): run `git status` and `git diff --stat` to see what changed.
- If not a repo: skip silently.

---

## Step 2: Present the Session Recap

Present a structured session recap:

```
## Log Off — [DATE, TIME]

### Done this session:
- [completed items]

### Still open / changed:
- [items that shifted, new blockers, deferred work]

### Decisions made:
- [key decisions or directions chosen]

### Open questions:
- [anything unresolved that needs attention next time]

### Proposed file updates:
- todo.md (global): [what will change]
- comms.md (global): [what will be logged]
- current_state.md (<repo root>/current_state.md): [what the handoff will say]
```

If not in a git repo, say so and note that current_state.md will be skipped this session.

Show the recap, then continue immediately to Step 3 — no confirmation needed. If the user
interjects with a correction, incorporate it before writing.

---

## Step 3: Update Files

Continuing directly from Step 2:

### 3a. `todo.md` (global)
Path: `{{WORKSPACE}}/todo.md`

- Mark completed items as done (e.g., `[x]`)
- Add new items that emerged during the session (with context)
- Reorder by current priority if needed
- Do NOT delete items without the user's approval

### 3b. `comms.md` (global)
Path: `{{WORKSPACE}}/comms.md`

Prepend a dated "Log Off" entry at the top:
```
## Log Off — [DATE, TIME]

**Session summary:** [1-2 sentence overview of what happened]

**Completed:**
- [items finished]

**Still open:**
- [items carried forward]

**Decisions:**
- [key choices made]

**Next session should start with:**
- [top priority for next time]
```

### 3c. `current_state.md` (per-project)
Path: `<project repo root>/current_state.md`

Skip this step if the session is not inside a git repo (Step 1a).

**Overwrite entirely** with a fresh handoff briefing. This is a cold-start file — written so
that a new session in this project can pick up without any re-onboarding:

```
# Current State — [DATE, TIME]

## What we were working on
[Brief description of the session's focus]

## Where we stopped
[Exactly what was in progress when we wrapped up]

## What's next
[Concrete next actions, ordered by priority]

## Blockers / Context that would be lost
[Anything non-obvious that the next session needs to know — decisions in flux, waiting on someone, tricky details]

## Key files touched this session
[List of files modified, created, or relevant to pick up work]
```

---

## Step 4: Git (project repo only)

Skip if the session is not inside a git repo (Step 1a).

The global `todo.md` and `comms.md` live in `{{WORKSPACE}}`, not in the session's project repo.
Do NOT git them from a project-repo session; if `{{WORKSPACE}}` is its own repo, commit them there.

Commit the project repo's tracking files:

1. Stage `current_state.md` (and any other tracking files that live in this repo):
   `git add current_state.md`
2. Commit with message: `Log off — [DATE]: [1-line summary]`

3. Push to remote: `git push`

If git push fails, note it in the summary and don't block the rest of the wrap-up.

---

## Step 5: Notify + Bedtime Nudge

### iMessage notification
Send a brief summary via iMessage:

```bash
osascript -e 'tell application "Messages"
  set targetService to 1st service whose service type = iMessage
  set targetBuddy to buddy "{{PHONE}}" of targetService
  send "Session wrapped up. [1-line summary]. current_state.md is ready for next time." to targetBuddy
end tell'
```

### Bedtime nudge
Check the current time. If it's past 11:00 PM:
- Add a gentle reminder: "It's past 11 — nice work today. Go get some rest."
- Keep it light, not preachy.

If it's before 11:00 PM, skip the nudge.

---

## Error Handling

- If the global `todo.md` doesn't exist: create it with a basic structure
- If the global `comms.md` doesn't exist: create it with the log-off entry
- If `<repo root>/current_state.md` doesn't exist: create it (this is expected on first run in a project)
- If the session is not in a git repo: skip the per-project current_state write and the git step; still do the global todo + comms updates
- If git push fails: note it in the summary, don't block the rest of the wrap-up
- Always complete the log-off with whatever is available

---

## Quick Mode

Confirmation is no longer required for a normal log-off (see Tracking model).
"Quick Mode" now means something narrower: skip the Step 2 recap output entirely and write
everything silently.

If the user says "quick log off" or "quick wrap up":
- Skip presenting the Step 2 recap
- Still update the global todo.md and comms.md
- Still write the per-project current_state.md (if in a git repo)
- Still do git commit/push if applicable
- Still send iMessage notification
- Still check bedtime
