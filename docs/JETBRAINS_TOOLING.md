# Which JetBrains tool did we use, and what did it do?

**Tool: JetBrains Junie — the AI Coding Agent — via Junie CLI 26.12.2 (build 4327.13, EAP).**

Junie CLI ran in a Linux terminal on the `cloud9_climb` project folder. It was
configured with a custom OpenAI-compatible model profile (`~/.junie/models`,
`--model custom:gemini`) because the hackathon's free JetBrains All Products
Pack / AI Ultimate codes were sold out before our registration was processed
(Devpost notice, 2026-12-30). Nothing else from JetBrains was claimed or used:
no JetBrains IDE, no JetBrains Air, no AI Ultimate credits.

## What Junie actually did (all in commit `88e8c86`)

| # | Session (KST) | Prompt (short) | Files changed | Result |
|---|---|---|---|---|
| 1 | 08:16 | Inspect the title instructions markup (no edits) | none | Read-only exploration; reported no HTML defect |
| 2 | 08:19 | Spacing fix attempt via CSS flex gap/margin | `css/style.css` | Produced a regression (missing spaces) — reverted in #6 |
| 3 | 08:20 | Keyboard shortcuts: Enter/Space start, M mute, Enter on leaderboard → play again | `js/ui.js` | Working: verified with Playwright |
| 4 | 08:21 | Screen-reader live region `#sr-status` + state/floor announcements | `index.html`, `css/style.css`, `js/ui.js` | Working: verified with Playwright |
| 5 | 08:24 | Stop the Floor 1 tick from overwriting "Run started" | `js/ui.js` | Fixed |
| 6 | 08:27 | Correct spacing fix: wrap each instruction text in its own `<span>`, restore `gap: 18px` | `index.html`, `css/style.css` | Fixed; title screenshot re-checked |

Each session's transcript is saved in [`docs/jetbrains-sessions/`](jetbrains-sessions/),
and the full prompt/outcome table is in [`docs/jetbrains-session-log.md`](jetbrains-session-log.md).

## What was NOT built with Junie

The prototype v1 (game loop, sky renderer, HUD, storage, tests, balance
simulator, booth guide) was written before these Junie sessions by the
entrant's own AI-assisted toolchain. Junie was used for the accessibility,
keyboard and title-polish changes listed above and nothing in this repository
overstates that.

## Draft answer for the Devpost text description

> **AI Coding Agent Junie (JetBrains Junie CLI 26.12.2 EAP)** was our coding
> agent for the final polish pass. Running headless in the project folder with
> a custom OpenAI-compatible model profile, Junie (1) added keyboard shortcuts —
> Enter/Space to start on the title screen, `M` to toggle sound, Enter on the
> leaderboard to play again — without breaking the A–Z initials typing on the
> result screen; (2) added an accessible live region so screen readers announce
> the countdown, run start, floor-ups ("Floor 3 — GOLDEN HOUR"), the result
> summary and the saved score; and (3) fixed the spacing of the title-screen
> instruction list after its first CSS-only attempt was caught in review for
> removing the spaces. Six Junie sessions are logged with transcripts in
> `docs/jetbrains-sessions/`; the changes are in commit `88e8c86` and verified
> by the unit tests (20/20) and the Playwright smoke + feature checks.
>
> We did not use a JetBrains IDE, JetBrains Air or JetBrains AI Ultimate credits
> — the hackathon's free codes were out of stock for our registration — so we
> used the free-standing Junie CLI only and say so plainly.
