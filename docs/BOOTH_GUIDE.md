# CLOUD9 CLIMB — Booth Operator Guide

One page for the volunteer running the booth. No technical knowledge needed.

## What you need

- 1 laptop / PC with Chrome or Edge (any modern browser)
- 1 mouse (the game is mouse-only)
- Optional: a second monitor or TV for the live leaderboard
- No internet connection required (fully offline)

## Set-up (2 minutes)

1. Copy the `cloud9_climb` folder to the PC (USB stick is fine).
2. **Player screen** — open `index.html` in Chrome, then add `?kiosk=1`:
   `file:///.../cloud9_climb/index.html?kiosk=1`
   (Press `F11` for fullscreen if the first click didn’t do it for you.)
3. **Second screen (optional)** — open `leaderboard.html` in a second window
   and drag it to the other display, then `F11`.
4. Click once on the player screen to test a quick run. Click `SAVE SCORE`
   with the default initials `AAA`. Both screens should show the entry.
5. When ready, press `leaderboard.html?admin=1` → **RESET TODAY'S BOARD**
   (or leave it if you want to keep the test run).

> Both pages must be opened from the **same folder** (same address in the
> address bar) so they can share the leaderboard. Using a small local web
> server also works: `python3 -m http.server 8000` → `http://localhost:8000/index.html?kiosk=1`
> and `http://localhost:8000/leaderboard.html`.

## What the visitor sees (`?kiosk=1`)

| Step | What happens |
|---|---|
| Idle 20 s | A bot plays a live demo. Ribbon: **LIVE DEMO · CLICK ANYWHERE TO PLAY** |
| Visitor clicks the screen | 3 · 2 · 1 · GO! → 60-second run |
| Run | Click glowing **sky orbs**, avoid the **storm fog** (from floor 7). Reach floor 9 for the ×2 Cloud 9 finale |
| Time up | Result screen: score, accuracy, fastest hit, max combo, floor |
| Initials | Tap 3 letters on the A–Z grid → **SAVE SCORE** |
| Leaderboard | TODAY'S TOP 9, your row is highlighted; **PLAY AGAIN** |
| Idle 15 s | Automatically returns to the title/game demo for the next visitor |

The board resets itself at **local midnight** (same sky for everyone that day).

## During the event

- **Reset the leaderboard**: open `leaderboard.html?admin=1` → `RESET TODAY'S BOARD` → confirm.
- **Sound**: the `SOUND: ON / OFF` pill (bottom-right) toggles it; the choice is remembered.
- **Stuck or wrong state?** Press `F5` to reload. Nothing is lost — the board is saved.
- **Someone left mid-run?** Wait 15 s on the result screen; it resets by itself.
- **Screen looks cropped?** Press `F11`; the game always scales to a 16:9 stage.

## Troubleshooting

| Symptom | Fix |
|---|---|
| No sound | Browsers block audio until the first click — click the screen once. Check the SOUND pill. |
| Second screen doesn't update | Make sure both windows come from the same folder/address. It also refreshes every 2 s by itself. |
| Second screen is a black box with an old score | Reload (`F5`). If the date changed after midnight, it resets automatically. |
| "Reset" button missing | Add `?admin=1` to the leaderboard URL: `leaderboard.html?admin=1` |
| Kiosk keeps showing the demo | That's the attract mode — click anywhere to start a real run. |
| Game feels small on a 4K TV | Use `F11`; leave browser zoom at 100 %. |
| Two runs by the same initials? | That's fine — "MOST IMPROVED" compares your first and best run today. |

## Privacy / data

- No account, no login, no internet, no analytics.
- The machine stores only: 3-letter initials, score, accuracy, fastest hit,
  floor, max combo, hit/miss counts and a timestamp — local to this browser.
- To wipe everything: browser settings → clear site data, or
  `leaderboard.html?admin=1` → RESET.

## End of the day

- Optional: screenshot the second screen (it's the day's wall of fame).
- Leave the pages open: the board clears itself at midnight for the next day.
