# CLOUD9 CLIMB — Flick to the Sky

> **60 seconds. 9 floors. One sky.**
> A mouse-only aim climber for the Cloud9 booth — built for the
> **Cloud9 × JetBrains: Sky's the Limit Hackathon 2026 — Category 3 (Event Mini Game)**.

![CLOUD9 CLIMB title screen](docs/screenshots/01-title.png)

**Status:** Prototype v1 — the full 60-second loop, the booth/kiosk mode and the
second-screen leaderboard all run in the browser with zero dependencies.

> Live demo URL: _added after the first GitHub Pages deploy — see
> [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)._

---

## The idea in one breath

A visitor walks up to the Cloud9 booth. One click starts a 60-second run:
click the glowing **sky orbs** that pop up across the screen, dodge the
**storm fog**, and climb from **Floor 1** to **Floor 9 — Cloud 9**.
The sky itself is the progress bar: it moves from *First Light* through
*Clear Sky*, *Golden Hour* and *Storm Dusk* to a **Cloud 9 aurora** that
opens a 10-second **×2 finale**.

Type three initials on the on-screen pad, and your run drops into
**TODAY'S TOP 9** — shown on the game screen and on a second monitor.

Every visitor on the same day faces the **same sky** (a date-seeded spawn
script), so the daily leaderboard is a fair fight.

## Screenshots

| Playing | Storm fog (floor 7+) | Cloud 9 finale |
|---|---|---|
| ![gameplay](docs/screenshots/03-playing.png) | ![storm](docs/screenshots/05-storm-fog.png) | ![finale](docs/screenshots/06-cloud9-finale.png) |

| Result + initials pad | In-page TOP 9 | Second screen |
|---|---|---|
| ![result](docs/screenshots/07-result.png) | ![leaderboard](docs/screenshots/08-leaderboard.png) | ![second screen](docs/screenshots/09-second-screen.png) |

## What it does

**Player loop**
- 60-second run, **mouse only**, no tutorial: one click starts the game.
- Click an orb → points × combo multiplier × finale multiplier, and
  *Altitude Points* that push you up the floors.
- Orbs shrink and speed up as you climb; from **floor 7** **storm fog**
  spawns — clicking it costs points, breaks the combo and can drop you a floor.
- Reach **floor 9** → the sky opens into the *Cloud 9* aurora and a
  10-second **×2 finale** plays out (the run ends when the finale is over).
- On-screen stats: accuracy, fastest hit, max combo, floor reached.
- Three-letter **initials pad** (A–Z grid, click only) — remembers your last
  initials so a second run is one click away from the board.

**Booth-ready**
- `?kiosk=1` — fullscreen on first click, hidden cursor + reticle,
  **attract-mode demo** after 20 s idle, **auto-reset** after 15 s on the
  result/leaderboard screens.
- `leaderboard.html` — **second-screen live leaderboard** ("TODAY'S TOP 9" +
  "MOST IMPROVED"), synchronised offline through `BroadcastChannel` +
  `localStorage` **storage events** with a polling fallback.
- **Daily reset at local midnight**; daily **seed** = same sky for everyone.
- **100 % offline**: no CDN, no fonts to download, no analytics, no network
  requests at runtime. Runs by double-clicking `index.html`.
- **Original audio**: every sound is synthesised live with the Web Audio API
  (oscillators only) — no samples, no licensed music.

**Accessible by default**
- Color-independent shape cues (orbs are round with a sparkle; fog is a
  jagged cloud with a bolt), large targets and 1920×1080 typography.
- `prefers-reduced-motion` reduces particles and disables screen shake.
- Flicker is kept well below 3 Hz; sound is optional (mute toggle, sound
  never carries gameplay information).

**Private by design**
- No account, no login, no personal data: only 3-letter initials live in
  `localStorage` on the booth machine. The board is keyed by local date.

## Play it

```bash
# 1) simplest — just open the file
open index.html            # macOS  (or double-click it)
# start a local web server instead (any static server works)
python3 -m http.server 8000
#   game        -> http://localhost:8000/index.html
#   kiosk mode  -> http://localhost:8000/index.html?kiosk=1
#   second screen -> http://localhost:8000/leaderboard.html
```

**Controls:** mouse click / tap only (`pointerdown`). Keyboard is optional:
A–Z + Backspace + Enter work only while the initials pad is showing.

**URL parameters**

| Parameter | Effect |
|---|---|
| `?kiosk=1` | Booth mode: fullscreen on first click, reticle cursor, attract demo after 20 s, auto-reset after 15 s |
| `?mute=1` | Start muted |
| `?debug=1` | Debug overlay: state, fps, slot/active counters, altitude |
| `leaderboard.html?admin=1` | Shows the operator "reset today's board" button |

## Two-screen booth setup

1. Player screen: open `index.html?kiosk=1`, press **F11** (fullscreen) if the
   click didn't already do it.
2. Second screen: open `leaderboard.html` in another window and drag it to the
   second display (F11). It updates **within ~2 s** (usually instantly).
3. That's it — both pages are static files. Full operator steps:
   [docs/BOOTH_GUIDE.md](docs/BOOTH_GUIDE.md).

## Tech stack

- **Vanilla JavaScript (ES5-style classic scripts) + Canvas 2D** — no build,
  no bundler, no framework, no npm install.
- **Web Audio API** — live-synthesised SFX.
- **localStorage** (schema `c9climb.board.v1`) + **BroadcastChannel** +
  `storage` event + 2 s polling fallback.
- `requestAnimationFrame` loop with a clamped delta and `performance.now()`
  timing, so a background tab can never silently steal a run.
- One fixed 1920×1080 logical stage, CSS-scaled to any window (letterboxed
  16:9).

## Project structure

```
cloud9_climb/
├── index.html                 game (title, countdown, HUD, result, initials, top 9)
├── leaderboard.html           second-screen leaderboard
├── css/
│   ├── style.css              game UI (1920x1080 logical stage)
│   └── leaderboard.css        second screen layout
├── js/
│   ├── config.js              EVERY tuning number (single source of truth)
│   ├── util.js                math, seeded RNG, scoring, formatting
│   ├── sky-script.js          deterministic daily spawn script
│   ├── storage.js             leaderboard store (versioned, daily reset)
│   ├── audio.js               Web Audio SFX synthesis
│   ├── sky.js                 5 procedural sky phases + aurora
│   ├── game.js                state machine, run loop, hit test, HUD, FX
│   ├── ui.js                  DOM screens, initials pad, leaderboard render
│   ├── main.js                boot, scaling, pointer mapping, RAF loop
│   └── leaderboard-page.js    second-screen renderer + sync
├── tests/
│   ├── tests.html             open in any browser (offline unit tests)
│   └── tests.js               20 tests: scoring, RNG, sky script, storage
├── tools/
│   ├── balance_sim.py         Monte-Carlo difficulty check (no deps)
│   └── playtest_smoke.py      Playwright smoke test + screenshot generator
├── docs/
│   ├── DESIGN.md              full design + technical spec
│   ├── BOOTH_GUIDE.md         operator one-pager
│   ├── DEMO_VIDEO_SCRIPT.md   3-minute demo storyboard + recording checklist
│   ├── SUBMISSION_COPY_EN.md  ready-to-paste Devpost copy (English)
│   ├── JETBRAINS_TOOLING.md   which JetBrains tool did what (filled during build)
│   ├── jetbrains-session-log.md  log of the real Junie CLI sessions (2026-12-31)
│   ├── jetbrains-sessions/     transcripts of those Junie CLI sessions
│   ├── ASSET_LEDGER.md        originality / licensing ledger
│   ├── RELEASE_CHECKLIST.md   pre-submission checklist
│   └── screenshots/           generated by tools/playtest_smoke.py
├── AI_SHOWCASE.md             bonus-prize write-up (filled from real sessions)
├── METHODOLOGY.md             methodology write-up for the submission
└── LICENSE                    MIT
```

## Testing & verification

| Check | How | Result (2026-12-31 re-run) |
|---|---|---|
| Unit tests | open `tests/tests.html` | **20 / 20 pass** |
| Keyboard / screen-reader check | Playwright feature check (Space/M/Enter + `#sr-status` text) | **pass** — 0 console errors |
| Headless play-through | `python3 tools/playtest_smoke.py` | **PASS** — title → countdown → hit → miss → floor-up → fog penalty → Cloud 9 finale → result → initials → TOP 9 → second screen → kiosk demo; 0 console errors |
| Difficulty curve | `python3 tools/balance_sim.py` | casual ~floor 6, average ~floor 7, good ~floor 8 (22 % reach Cloud 9), expert ~floor 9 (85 %) |
| Offline | DevTools → Network → Offline, reload | no requests after load; fully playable |

The difficulty model (approximate, from `tools/balance_sim.py`):

| Player profile | Median floor | p90 floor | Reach Cloud 9 | Median score |
|---|---|---|---|---|
| casual (react 0.75–1.05 s, hit 80 %) | 6 | 7 | 0 % | 1,180 |
| average (react 0.55–0.80 s, hit 90 %) | 7 | 8 | 1 % | 1,504 |
| good (react 0.40–0.60 s, hit 96 %) | 8 | 9 | 22 % | 1,866 |
| expert (react 0.28–0.42 s, hit 99 %) | 9 | 9 | 85 % | 2,370 |

## Built with JetBrains

**JetBrains Junie — the AI Coding Agent — via Junie CLI 26.12.2 (build 4327.13, EAP)** was used for the final accessibility, keyboard and title-polish pass (commit `88e8c86`), running headless on this project folder with a custom OpenAI-compatible model profile. The hackathon's free JetBrains codes were out of stock for our registration, so no JetBrains IDE, JetBrains Air or AI Ultimate credits were used.

- **Demo video (YouTube, 1:34, public):** https://youtu.be/-FUR7JdORmc
- **Live demo (GitHub Pages):** https://zin5037-debug.github.io/cloud9-climb/
- **Devpost project:** https://devpost.com/software/cloud9-climb-flick-to-the-sky
- See [docs/JETBRAINS_TOOLING.md](docs/JETBRAINS_TOOLING.md),
  [docs/jetbrains-session-log.md](docs/jetbrains-session-log.md),
  [docs/jetbrains-sessions/](docs/jetbrains-sessions/) and
  [AI_SHOWCASE.md](AI_SHOWCASE.md).

## Licences & originality

- Code: **MIT** (see [LICENSE](LICENSE)).
- Art: 100 % procedural Canvas 2D drawing — no image files, no stock art.
- Audio: 100 % synthesised Web Audio — no audio files.
- Fonts: system font stack only — no webfonts.
- Third-party libraries / data: **none** (GRID esports data is optional for
  Category 3 and is not used).
- See [docs/ASSET_LEDGER.md](docs/ASSET_LEDGER.md).

Fan-made project for the Cloud9 × JetBrains: Sky's the Limit Hackathon 2026.
Not endorsed by Cloud9, JetBrains or GRID; all trademarks belong to their owners.
