# AI_SHOWCASE.md — How we built CLOUD9 CLIMB with JetBrains Junie

*Bonus entry: **Best AI-Powered Workflow Story***

Everything below happened. Each story maps to a Junie CLI session copied into
[`docs/jetbrains-sessions/`](docs/jetbrains-sessions/), a row in
[`docs/jetbrains-session-log.md`](docs/jetbrains-session-log.md), and commit
`88e8c86`.

## TL;DR

- **What we built with JetBrains tools:** the final accessibility, keyboard and
  title-polish pass of CLOUD9 CLIMB was made with **JetBrains Junie (Junie CLI
  26.12.2 EAP)**, the JetBrains AI Coding Agent, running headless in the
  project folder.
- **Single most useful AI moment:** Junie added the full screen-reader live
  region across three files (`index.html`, `css/style.css`, `js/ui.js`) in one
  pass, following the existing state-machine names instead of inventing new ones.
- **Most important thing a human had to catch:** Junie's first CSS spacing fix
  looked right to the model but *removed* the spaces ("Click the glowingsky
  orbs"). Only a visual check of the rendered title screen caught it; the fix
  had to be redone a different way.

## The build at a glance

| | |
|---|---|
| Period | 2026-12-31 08:16 – 08:28 KST (6 sessions, ~12 min) |
| Tool | **JetBrains Junie CLI 26.12.2 (build 4327.13, EAP)** — AI Coding Agent |
| Agent | Junie, primary model via a **custom OpenAI-compatible profile** (`--model custom:gemini`, Gemini Flash-Lite endpoint through a local bridge) |
| JetBrains account codes | none used — the free All Products Pack / AI Ultimate codes were out of stock for our registration (Devpost notice 2026-12-30) |
| Commit | `88e8c86` — 4 files changed (`index.html`, `css/style.css`, `js/ui.js`, screenshots) |
| Verification | 20 unit tests pass · Playwright smoke test pass · Playwright feature check pass · 0 console errors |

## The workflow (what we actually did)

1. **Plan first.** We listed the three gaps found in review: title instructions
   showed a spacing defect, the game had no keyboard start/mute, and the
   canvas-only HUD was silent to screen readers.
2. **One task per session.** Each session got one narrow, testable prompt and
   no permission to run commands; verification was done outside Junie with the
   project's own tests.
3. **Prompt → agent edit → diff review → test → commit.** Every diff was read
   by hand before committing; one was rejected (Story 3).
4. **Log everything.** Session transcripts were copied into the repo so judges
   can check the prompts and edits.

## Session stories

### Story 1 — Keyboard shortcuts that don't break the initials pad
- **Tool / agent:** Junie CLI, custom model profile
- **Prompt (excerpt):** `"Edit ONLY js/ui.js to add keyboard shortcuts … (1) when g.state === CC.Game.STATE.TITLE and the key is 'Enter' or ' ' (space): call g.audio.unlock(); g.startCountdown(g.now()) … (2) when the key is 'm' or 'M' and g.state !== CC.Game.STATE.RESULT: toggle mute exactly the way the #btn-mute click handler does … (3) when g.state === CC.Game.STATE.LEADERBOARD and the key is 'Enter': call g.playAgain() …"`
- **What it produced:** a restructured `keydown` handler in `js/ui.js` that
  keeps the result-screen A–Z/Backspace/Enter behaviour intact (+29 −9).
- **What I kept / changed / rejected:** kept as written. Playwright confirmed:
  Space → COUNTDOWN, `M` → "SOUND: OFF", typing `m` on the result screen
  enters the initial "M" instead of muting, Enter saves the score and Enter on
  the leaderboard starts the next run.
- **Evidence:** commit `88e8c86`, transcript `docs/jetbrains-sessions/03-082002-keyboard-shortcuts.md`

### Story 2 — A screen-reader voice for a canvas game
- **Tool / agent:** Junie CLI
- **Prompt (excerpt):** `"Add a screen-reader live status region (three files: index.html, css/style.css, js/ui.js) … <div id=\"sr-status\" class=\"sr-only\" role=\"status\" aria-live=\"polite\"></div> … announce 'Run complete. ' + score + ' points, reached floor ' + floor + ' of 9.' …"`
- **What it produced:** `#sr-status` in `index.html`, a `.sr-only` rule in
  `css/style.css`, and `UI.prototype.announce()` with announcements for
  countdown, run start, result summary, saved score and floor-ups
  (`'Floor ' + floor + ' - ' + CC.FLOOR_NAMES[floor - 1]`).
- **What I kept / changed / rejected:** kept, then fixed in a follow-up
  (Story 3b): the first run announced "Run started…" and then immediately
  replaced it with "Floor 1 – FIRST LIGHT".
- **Evidence:** commit `88e8c86`, transcripts `04-082114-sr-live-status.md`, `05-082449-floor1-fix.md`

### Story 3 — The spacing fix that had to be rejected
- **Tool / agent:** Junie CLI
- **Prompt (excerpt, session 1):** `"In index.html, the three items in the <ul class=\"how\"> list render with visible double spaces … Fix the HTML inside those three <li> items …"` → Junie read the files and correctly reported nothing was wrong in the HTML (it made no change).
- **Prompt (excerpt, session 2):** `"Fix ONLY in css/style.css: change '.how li' gap from 18px to 0 and add margin-right:18px to '.how .n'"`
- **What it produced:** the CSS edit — which **removed the space entirely**
  because a trailing space inside a flex item is trimmed.
- **What I kept / changed / rejected:** rejected. Re-prompted in session 6:
  `"wrap the descriptive text of each of the three <li> items … inside its own <span> … set .how li gap back to 18px and remove the margin-right"` →
  correct single-space rendering, confirmed on `docs/screenshots/01-title.png`.
- **Evidence:** commit `88e8c86`, transcripts `02-081829-css-gap-attempt.md`, `06-082702-spacing-correct-fix.md`

### Story 3b — A QA catch turned into a third prompt
- **Tool / agent:** Junie CLI
- **Prompt (excerpt):** `"in onStateChange PLAYING case, set this._lastFloor = 1; before the announce call. Also in UI.prototype.tick … only announce floors 2 and above."`
- **What it produced:** a two-line fix in `js/ui.js`.
- **Evidence:** transcript `05-082449-floor1-fix.md`

## Where AI helped most

- Translating a precise written instruction into edits that respected the
  existing code structure (state constants, `id()` helper, `CC.FLOOR_NAMES`)
  without reformatting unrelated code.
- A multi-file change (`index.html` + CSS + JS) done in one pass.
- Fast read-only exploration of the file tree when the task was "is the cause
  even here?".

## Where a human had to step in

- **Premise checking.** Session 1 accepted our wrong premise ("the HTML has
  double spaces"); the real cause was a flex `gap`. A human reading the CSS
  wrote the right prompt.
- **Visual verification.** The session-2 fix passed the model's own reasoning
  but broke the title screen; only looking at the screenshot caught it.
- **Behaviour verification.** Every change was proven with Playwright
  (keyboard, mute, initials, announcements) — not taken on the agent's word.

## Numbers

- 6 Junie sessions, 4 accepted edits, 1 rejected edit, 1 read-only session
  (~12 minutes wall-clock, 08:16 → 08:28 KST).
- Request size in a session: ~130–140 KB of context (measured in the local
  OpenAI-compatible bridge log).

## Evidence

- `docs/jetbrains-session-log.md` — row-by-row log
- `docs/jetbrains-sessions/` — all six transcripts
- `.junie/guidelines.md` — project rules given to Junie (`--trust-project`)
- Commit: `88e8c86`
- Screenshots: `docs/screenshots/01-title.png` … `10-kiosk-demo.png`

## What we would do differently

- With a JetBrains IDE or JetBrains Air available (our free-code request arrived
  after the codes were gone), we would run Junie inside the IDE with project-wide
  inspections and the diff view, and keep the AI Ultimate credits for harder
  refactors.
- Give the agent the rendered result (screenshot) as part of the loop for
  visual CSS tasks, instead of trusting a text-only change.

---

### How this file is scored (from the rules)

> “Eligible Bonus Prize Submissions will be evaluated based on **how clearly
> and completely they show the team’s use of JetBrains IDEs, AI Coding Agent
> Junie or JetBrains Air to build the Project**.”

A direct URL to a dedicated write-up file in the public repository
(`AI_SHOWCASE.md`) is an accepted bonus entry format.
