# Demo Video — 3-minute storyboard & recording checklist

## What the rules say (Cloud9 × JetBrains: Sky's the Limit Hackathon 2026)

| Requirement | Rule text | Our plan |
|---|---|---|
| Length | “should be less than three (3) minutes. Judges are not required to watch beyond three minutes” | **2:45 target**, hard cap 2:55 |
| Content | “should include footage that shows the Project functioning on the device for which it was built” | real desktop browser capture at 1920×1080 (the target device) |
| Hosting | “must be uploaded to and made publicly visible on YouTube and a link to the video must be provided on the submission form” | YouTube **Public** (not Unlisted), title + description in English |
| Audio / marks | “must not include third party trademarks, or copyrighted music or other material unless the Entrant has permission to use such material” | only the game’s own synthesised SFX; no music beds, no third-party clips; JetBrains/Cloud9 product UI only as required by the hackathon |
| Language | “All Submission materials must be in English” | English on-screen text and any narration |
| Voice | **no voice / voice-over requirement anywhere in the rules** | **plan A: no human voice** — large on-screen captions + live game SFX. **plan B (optional): AI text-to-speech narration** (original script), no real person’s voice is recorded or cloned |

**On the “AI voice / no voice” question**
- The rules never ask for the entrant’s voice, a webcam, or a face. A
  caption-only video (with the game’s own sound) is fully compliant.
- If narration is added with a synthetic voice, it is our own script —
  no third-party audio is used. If the result could plausibly be mistaken for
  a real person speaking, tick YouTube’s “altered or synthetic content”
  disclosure when uploading.
- Recommended: **plan A (no voice, big captions)** — zero risk, fastest to
  produce, accessible with sound off.

## Storyboard (time-coded)

| Time | Picture | On-screen caption (English) |
|---|---|---|
| 0:00–0:08 | **Cold open**: the game in full-screen kiosk mode, a run already going — orb click burst on beat | `60 seconds. 9 floors. One sky.` |
| 0:08–0:15 | Title screen (one click to play) → click → `3 · 2 · 1 · GO!` | `CLOUD9 CLIMB — a booth mini game for Cloud9 events. One click to play.` |
| 0:15–0:50 | **Run 1 (real-time, 1×)**: normal hits, combo going up, a floor-up banner (`FLOOR 3 — CLEAR SKY`), the sky turning gold; an empty click and an escaped orb show the combo reset | `Click the glowing sky orbs. Combo ×1 → ×2. The sky is your progress bar.` |
| 0:50–1:10 | Run 1 ends around floor 7–8; storm fog appears on camera; show a fog miss (score −80, combo lost) | `From floor 7: storm fog. Click it and you lose a floor.` |
| 1:10–1:40 | **Run 2 (skilled run, could be 8× speed for the first 30 s then 1×)**: reach **FLOOR 9** → aurora → banner `CLOUD 9 — SKY'S THE LIMIT · FINALE ×2` → ten seconds of ×2 → result screen: score, accuracy, fastest hit, max combo | `Floor 9 = Cloud 9: a 10-second ×2 aurora finale.` |
| 1:40–1:55 | Initials pad: three clicks with the mouse → `SAVE SCORE` → in-page **TODAY'S TOP 9** with the row highlighted, `★ MOST IMPROVED` | `No keyboard. No account. Three clicks on the initials pad.` |
| 1:55–2:15 | **Second screen**: leaderboard.html on a second window updating as a new score saves (side-by-side desktop capture); idle 15 s → auto reset to title → attract demo starts | `Second screen: TODAY'S TOP 9, synced offline. Self-resetting kiosk mode.` |
| 2:15–2:30 | DevTools → Network → Offline → reload → game still plays; check `?kiosk=1` fullscreen + reticle (cursor hidden) | `Fully offline. Same sky for everyone today — date-seeded spawns.` |
| 2:30–2:45 | JetBrains Air screen: WebStorm + Air panel + Junie session (real footage — see `docs/JETBRAINS_TOOLING.md`) | `Built with JetBrains WebStorm, JetBrains Air and AI Coding Agent Junie.` + bonus pointer to `AI_SHOWCASE.md` |
| 2:45–2:55 | End card: game logo, category, links | `CLOUD9 CLIMB — Category 3 · Event Mini Game · link in the submission` |

## Shot list to capture (once the build is final)

1. `title` — 1920×1080, ~4 s, with a fresh board (or a full board for a “lived-in” look).
2. `run1` — a genuine casual run (no scripts), ~60 s real-time, includes floor-up banner and a fog penalty.
3. `run2` — a skilled run that reaches floor 9 (real play; if needed record several attempts).
4. `result` — stats + initials pad, type `QXZ`, save.
5. `leaderboard-inpage` — with highlight row.
6. `second-screen` — two windows side by side: game on the left, leaderboard on the right; save a new score and show the row appear.
7. `idle-reset` — title → demo after 20 s (can be sped up with a cut).
8. `offline` — DevTools network offline + reload (or if Wi-Fi is already off, show the network indicator).
9. `jetbrains` — WebStorm with the Air tool window + a Junie session; real footage only.

## Recording checklist

- [ ] 1920×1080, 60 fps; closed DevTools unless the shot needs them
- [ ] Clean browser profile / window: no bookmark bar, no personal tabs, no email, no user-name in the title bar
- [ ] No real name, email address or company name anywhere on screen (use initials `QXZ`, `ACE`, `NOVA` on the board)
- [ ] No third-party music; game SFX only (mute the system sounds)
- [ ] Total length ≤ 2:55
- [ ] All on-screen text in English
- [ ] Captions are legible at 720p playback (≥ 28 px at 1080p)
- [ ] The video shows the game **working end-to-end** (start → play → score → initials → leaderboard)
- [ ] If narration is used: original script only; synthetic voice disclosed on YouTube if realistic
- [ ] Upload to YouTube as **Public**; fill title/description (see below); add `#Cloud9 #JetBrains` if desired

## YouTube metadata (suggestion)

**Title**
`CLOUD9 CLIMB — 60-second booth mini game (Cloud9 × JetBrains: Sky's the Limit Hackathon 2026, Category 3)`

**Description**
```
CLOUD9 CLIMB — Flick to the Sky.
A 60-second, mouse-only aim climber for the Cloud9 booth.
Category 3 (Event Mini Game) — Cloud9 × JetBrains: Sky's the Limit Hackathon 2026.

Live demo:  <DEMO_URL>
Code:       <REPO_URL>
Bonus write-up: <AI_SHOWCASE_URL>

0:00 Hook
0:08 The 60-second loop
1:10 Cloud 9 finale (floor 9)
1:40 Initials + TODAY'S TOP 9
1:55 Second-screen offline leaderboard
2:15 Offline / kiosk mode
2:30 Built with JetBrains WebStorm, JetBrains Air and Junie

Original code, procedural art and synthesised audio. No third-party assets.
```

## Voice-over script (optional — for AI TTS or text captions)

> Sixty seconds. Nine floors. One sky.
> This is CLOUD9 CLIMB — a booth mini game for Cloud9 events. Click once and you're in.
> Click the glowing sky orbs. Every hit builds your combo — one point two five, one
> point five, up to double points at a twenty-hit streak. Your altitude pushes you up
> the floors, and the sky climbs with you: first light, clear sky, golden hour.
> From floor seven, storm fog rolls in. Click it and you lose points, your combo,
> and maybe a floor.
> Reach floor nine — Cloud 9 — and the aurora opens. Ten seconds. Double points.
> Then it's over: accuracy, fastest hit, max combo. Enter three initials with the
> mouse. No keyboard, no account.
> Today's top nine appears on screen and on a second monitor, synced offline.
> Every visitor today gets the same sky. The board resets at midnight, and the
> kiosk resets itself for the next player.
> It runs fully offline, in one browser window, with zero dependencies.
> Built with JetBrains WebStorm, JetBrains Air and Junie.
> CLOUD9 CLIMB. Flick to the sky.
