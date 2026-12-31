# Devpost Submission Copy — CLOUD9 CLIMB (English)

> Ready-to-paste text for the Cloud9 × JetBrains: Sky's the Limit Hackathon
> 2026 submission form. Replace everything in `<…>` before submitting.
> Field names follow the usual Devpost “Enter a submission” form; confirm the
> exact labels on the live form.

---

## Project name

**CLOUD9 CLIMB — Flick to the Sky**

## Elevator pitch (≤ 200 chars)

A 60-second, mouse-only aim climber for the Cloud9 booth: click sky orbs, dodge storm fog, climb nine floors to the Cloud9 aurora — with an offline, two-screen daily leaderboard.

## Category

Category 3 — **Event Mini Game**

## Inspiration

A queue at a Cloud9 booth has a shared mouse, a mixed crowd and usually
terrible Wi-Fi. We wanted a game a stranger can start with one click and
finish before they reach the front of the line — and that makes the
hackathon's “Sky's the Limit” theme, not just the score, the thing you climb.

## What it does

CLOUD9 CLIMB is a 60-second, mouse-only reaction/aim game. Glowing sky orbs
pop up across the screen: click them to score and to climb.

- **The sky is the progress bar.** Nine floors are split across five
  procedural sky phases: First Light → Clear Sky → Golden Hour → Storm Dusk →
  the Cloud 9 aurora.
- **Combos and altitude.** Every consecutive hit raises a combo multiplier
  (×1.00 up to ×2.00) and adds Altitude Points that push you up the floor
  ladder.
- **Storm fog** appears from floor 7. Click it and you lose 80 points, your
  combo, and possibly a floor.
- **Cloud 9 finale.** Reach floor 9 and the aurora opens a 10-second ×2
  finale.
- **Booth flow.** Result screen with accuracy, fastest hit, max combo and
  floor; a click-only A–Z initials pad; then TODAY'S TOP 9 on the game screen
  and on a second monitor (`leaderboard.html`).
- **Booth mode.** `?kiosk=1` gives fullscreen on first click, a reticle
  cursor, an attract-mode demo played by a bot after 20 s idle, and an
  auto-reset after 15 s.
- **Fair and offline.** Every visitor on the same local calendar day gets the
  same sky (a date-seeded spawn script). The leaderboard lives in
  localStorage, resets at local midnight, syncs across tabs offline, and the
  game makes zero network requests.

## How we built it

- **Vanilla JavaScript + Canvas 2D** — no framework, no bundler, no npm
  install, no external font or image. One 1920×1080 logical stage is scaled
  to any window.
- **Web Audio API** — every sound effect is a live-synthesised oscillator
  (pentatonic hit blips that rise with the combo, floor arpeggios, a Cloud 9
  fanfare). No audio files, no licensed music.
- **Procedural art** — the five skies, clouds, stars, aurora, orbs and fog
  are all drawn with Canvas primitives at runtime.
- **`js/config.js`** holds every tuning number; `tools/balance_sim.py` is a
  Monte-Carlo model we used to tune the altitude thresholds (casual ~floor 6,
  good ~floor 8, expert ~floor 9).
- **Verification** — 20 unit tests (`tests/tests.html`), a Playwright smoke
  test that drives the real game from title to leaderboard
  (`tools/playtest_smoke.py`), and a manual release checklist.
- **JetBrains Junie (Junie CLI)** — accessibility, keyboard shortcuts and title polish in the final pass; see “Which JetBrains tools did you use and what did each one do?” below (and `docs/JETBRAINS_TOOLING.md`).

## Challenges we ran into

- **Making the difficulty curve readable without a tutorial.** We tuned
  orb radius/life by floor and the Altitude Point thresholds with a
  simulation until the floor distribution felt right.
- **A booth-safe timer.** `requestAnimationFrame` deltas can jump after a
  tab sleep; we clamp delta to 50 ms, time everything with `performance.now()`,
  and end the run if the tab is hidden mid-run.
- **An offline two-screen leaderboard.** `BroadcastChannel` + `localStorage`
  `storage` events synced tabs instantly, but file:// windows don’t always
  fire either, so a 2 s polling fallback guards both.
- **Deterministic “same sky for everyone”.** The daily spawn script is
  generated once from a date-seeded PRNG; hazards are derived from slot
  index so the script never depends on player input.
- **Keeping it original and licence-clean.** No third-party assets at all:
  procedural art, synth audio, system fonts only. GRID data (optional for
  Category 3) was not needed.

## Accomplishments that we're proud of

- A complete booth loop, not a demo: title → run → result → initials →
  TOP 9 → auto-reset → attract demo.
- A second-screen leaderboard that works with no Wi-Fi.
- A daily-seeded “same sky” fairness rule and an automatic midnight reset.
- A codebase with zero dependencies that runs from a double-click.
- 20 unit tests + an end-to-end smoke test + a balance simulation.
- Accessibility built in: shape cues independent of colour, reduced motion
  support, optional audio, no flicker above 3 Hz.

## What we learned

- A booth game is an operations product as much as a game: idle demo,
  auto-reset, initial pad, offline sync and readability from three metres
  matter as much as the mechanic.
- A tiny simulation of the scoring rule beats guessing at difficulty numbers.
- Deterministic daily content is a cheap way to create fair competition and
  a reason to return.

## What's next for CLOUD9 CLIMB

- A shareable result card (canvas → PNG) and a QR code to the leaderboard.
- A “beat the staff” ghost score / tournament windows for events.
- Multi-language HUD (EN / KO / JA) for international events.
- Optional AI-art background variants behind a toggle (still original art).

## Built With

`javascript`, `canvas-2d`, `web-audio-api`, `html`, `css`, `localstorage`,
`broadcastchannel`, `playwright`, `python`, `jetbrains`, `junie`

## “Which JetBrains tools did you use and what did each one do?”

- **JetBrains Junie — AI Coding Agent (Junie CLI 26.12.2 EAP)** — our coding agent for the final polish pass (commit `88e8c86`), run headless in the project folder with a custom OpenAI-compatible model profile. Junie added keyboard shortcuts (Enter/Space to start, `M` to mute, Enter on the leaderboard to play again) without breaking result-screen initials typing; added an accessible `#sr-status` live region so screen readers announce the countdown, run start, floor-ups, the result summary and the saved score; and corrected the spacing of the title-screen instruction list after a first CSS-only attempt was caught in review. Six sessions with transcripts: `docs/jetbrains-sessions/`, log: `docs/jetbrains-session-log.md`.
- **What we did not use:** JetBrains IDE, JetBrains Air or JetBrains AI Ultimate credits — the hackathon's free codes were out of stock for our registration (Devpost notice, 2026-12-30). Only the free-standing Junie CLI was used, and earlier build steps were done with the entrant's own AI-assisted toolchain.
- `git` / `gh` — repository and GitHub Pages.

## Try it out (testing instructions for judges)

- **Live demo (player):** `https://zin5037-debug.github.io/cloud9-climb` → e.g. `https://<user>.github.io/cloud9-climb/`
- **Booth mode:** `https://zin5037-debug.github.io/cloud9-climb?kiosk=1`
- **Second-screen leaderboard:** `https://zin5037-debug.github.io/cloud9-climbleaderboard.html`
- **Code repository:** `https://github.com/zin5037-debug/cloud9-climb`
- **Demo video (YouTube, public):** `https://youtu.be/-FUR7JdORmc`
- **Bonus write-up (AI_SHOWCASE.md):** `https://github.com/zin5037-debug/cloud9-climb/blob/main/AI_SHOWCASE.md`
- **How to test:** open the live demo in a desktop browser (Chrome, Edge,
  Firefox or Safari). No login, no install, no payment. Click anywhere to
  start; play one 60-second run; enter initials on the on-screen pad; press
  SAVE SCORE. Open `leaderboard.html` in a second window to see the
  second-screen board (it updates within ~2 seconds without any network).
  Everything runs offline.
- **Reset the board:** append `?admin=1` to the leaderboard URL and press
  RESET TODAY'S BOARD.

## Team / members

Solo — individual entry.
