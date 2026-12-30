# Methodology — CLOUD9 CLIMB

*Category 3 · Event Mini Game — Cloud9 × JetBrains: Sky's the Limit Hackathon 2026*

## The problem in one sentence

A Cloud9 booth has a queue, a shared mouse, an unknown skill range and
usually unreliable Wi-Fi — and the game has to turn a stranger into a
player, a score and a reason to come back later in about 20 seconds.

## Our approach

**1. Start from the booth, not from a game idea.**
We listed every constraint a booth mini game has to survive (queue time,
shared PC, no accounts, flaky network, all-day operation) and turned each
one into a requirement: a ≤ 60 s run, one-click start, no tutorial, zero
network requests, a kiosk mode that resets itself, and an offline leaderboard
on a second screen. Those requirements drive the design more than the
“aim trainer” genre does.

**2. Make the progress visible in the world.**
Instead of a loading bar, the **sky is the progress bar**. Five procedural
sky phases — *First Light → Clear Sky → Golden Hour → Storm Dusk → Cloud 9
aurora* — mark nine altitude floors. Reaching floor 9 opens a 10-second ×2
**Cloud 9 finale**. That turns the hackathon's “Sky's the Limit” theme into
the actual difficulty and reward curve.

**3. Make a daily leaderboard fair.**
Every visitor on the same calendar day plays exactly the same spawn script:
a date-seeded PRNG (`xmur3` → `mulberry32`) generates one deterministic
sequence of target times and positions. Player actions never change the
script. So “TODAY'S TOP 9” compares players on the same sky, and the board
resets automatically at local midnight. It also creates a lightweight
“daily challenge” reason to come back to the booth.

**4. Reward consistency, not just speed.**
A hit is worth its base points × a combo multiplier (+0.25× every 5
consecutive hits, capped at 2×), and it also earns *Altitude Points* that
push the player up the floor ladder. An escaped orb, an empty click or a
storm-fog click breaks the combo. Storm fog only appears from floor 7, so
the first half of a run is pure rhythm, and the last third adds a
“don't click the wrong thing” decision.

**5. Tune with a model, not by feel.**
All numbers live in one file (`js/config.js`). A small Monte-Carlo model
(`tools/balance_sim.py`) replays the same rules for four player profiles:

| Profile | Median floor | Reach Cloud 9 |
|---|---|---|
| casual (0.75–1.05 s reaction, 80 % hit) | 6 | 0 % |
| average (0.55–0.80 s, 90 %) | 7 | ~1 % |
| good (0.40–0.60 s, 96 %) | 8 | ~22 % |
| expert (0.28–0.42 s, 99 %) | 9 | ~85 % |

Cloud 9 is deliberately a goal worth chasing — reachable, but not given away.
The thresholds were adjusted until this spread appeared (see the git history
of `js/config.js` / this document).

**6. Build the complete booth loop, not a demo.**
The submission includes the things a booth volunteer actually needs:
`?kiosk=1` (fullscreen, hidden cursor + reticle, 20 s idle attract demo with
a bot, 15 s auto-reset), a second-screen leaderboard (`leaderboard.html`)
that syncs offline, an on-screen A–Z initials pad (no keyboard needed), a
daily reset, a mute toggle and an operator one-pager
(`docs/BOOTH_GUIDE.md`).

**7. Keep it original and dependency-free.**
Vanilla JS + Canvas 2D + Web Audio + localStorage. No framework, no build,
no CDN, no image or audio files: every sky, cloud, orb and sound is generated
at runtime. That makes the project 100 % offline, tiny, fast to load, and
free of third-party asset licences. The GRID esports data (optional for
Category 3) is not used.

**8. Verify it.**
- 20 unit tests for the pure logic (`tests/tests.html`).
- A Playwright smoke test that drives the real game from title to leaderboard
  and regenerates the screenshots (`tools/playtest_smoke.py`).
- A balance simulation (`tools/balance_sim.py`).
- Manual checks from `docs/RELEASE_CHECKLIST.md` (offline, 1280×720, second
  screen, kiosk idle).

## What makes it different from a generic aim trainer

- **The score is a climb**: floors change orb size, orb lifetime, sky phase
  and hazards — not just spawn speed.
- **Same sky for everyone today** (deterministic daily script) → fair,
  repeatable daily competition.
- **Cloud 9 finale**: reaching floor 9 changes the game (×2, aurora, finale
  timer) instead of only stopping the clock.
- **Designed for two screens**: an offline second-monitor leaderboard was a
  first-class requirement during design, not an add-on.
- **Zero-asset, zero-network, zero-install**.

## What we would do with more time

- A shareable result card (canvas → PNG) and a QR code to the leaderboard.
- Hopper/“beat the staff” ghost score for events.
- A Korean / Japanese HUD switch for international events.
- Optional AI-art background variants (still original) behind a toggle.

## 9. Built with JetBrains Junie

The final polish pass — keyboard shortcuts (Enter/Space to start, `M` to mute,
Enter on the leaderboard to play again), a screen-reader live status region
(`#sr-status`) and the title-instruction spacing fix — was made with **JetBrains
Junie (AI Coding Agent) via Junie CLI 26.12.2 EAP**, running headless in the
project folder with a custom OpenAI-compatible model profile. Six sessions are
logged with transcripts in `docs/jetbrains-sessions/` (commit `88e8c86`); one
first attempt at the spacing fix was rejected after visual review and redone.
No JetBrains IDE, JetBrains Air or AI Ultimate credits were used (the free
hackathon codes were out of stock for our registration).
