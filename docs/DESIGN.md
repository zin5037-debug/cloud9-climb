# CLOUD9 CLIMB — Design & Technical Specification

- **Version:** 1.0.0 (prototype v1)
- **Date:** 2026-12-26
- **Category:** Cloud9 × JetBrains: Sky's the Limit Hackathon 2026 — **Category 3 (Event Mini Game)**
- **One-liner:** 60 seconds. 9 floors. One sky.

---

## 1. What we are making, and for whom

**Audience**

- **Booth visitor** — queued at a Cloud9 event, holding a mouse for the first
  time in a minute, surrounded by noise, with no patience for a tutorial.
- **Booth operator** — a volunteer running a PC + a second display; needs the
  game to start with one click, reset itself, and work when the venue Wi-Fi
  does not.
- **Cloud9 / event team** — wants a memorable, shareable moment that makes a
  line feel shorter and gives fans a reason to come back the same day.

**Problem**

An esports booth mini game has to survive all of these at once:

| Constraint | What it means for the design |
|---|---|
| Attention span of a queue | one-sentence rules, one-button start, a run ends in ≤ 60 s |
| Different skill levels | floor ladder from casual (floor 6) to expert (floor 9) |
| Shared PC / shared mouse | no profiles, no accounts, 3-letter initials only |
| Flaky convention Wi-Fi | zero network requests at runtime |
| Long event day | self-resetting kiosk mode, daily reset, “attract” demo |
| Fair competition | everyone plays the **same sky** each day (date-seeded) |
| Accessibility | shape cues, reduced motion, no reliance on audio/colour |
| Licensing | 100 % original: procedural art, synthesised sound, zero deps |

**Design pillars**

1. **Instant** — one click, one sentence, no tutorial screen.
2. **Fair** — same sky for every visitor today; leaderboard resets daily.
3. **Booth-proof** — offline, self-resetting, low-maintenance, readable from 3 m.
4. **Original** — own name, art, sound, code; inspired by *Cloud9 / sky / 9*,
   not copies of any game's content.

---

## 2. Core loop & state machine

```
                click / tap anywhere on the title
        ┌───────────────────────────────────────────────┐
        ▼                                               │
   ┌─────────┐  2.4 s   ┌────────────┐   60 s       ┌──────────────────┐
   │COUNTDOWN│─────────▶│  PLAYING   │─────────────▶│      RESULT      │
   │ 3·2·1·GO│          │            │  or finale  │ stats + initials │
   └─────────┘          └────────────┘  window end  └────────┬─────────┘
        ▲                    │                              │ SAVE SCORE
        │                    │ (kiosk: idle 20 s)           ▼
        │                    ▼                       ┌──────────────────┐
   ┌────┴────┐         ┌─────────┐                   │    LEADERBOARD   │
   │  TITLE  │◀────────│  DEMO   │                   │  TOP 9 + improved│
   └─────────┘  run end│ (bot)   │                   └────────┬─────────┘
        ▲              └─────────┘                            │ PLAY AGAIN → COUNTDOWN
        └──────────── kiosk: idle 15 s (RESULT / LEADERBOARD) ─┘
```

| State | Enter when | Leaves when |
|---|---|---|
| `TITLE` | boot, or kiosk idle reset | click anywhere / `PLAY` → `COUNTDOWN` · kiosk idle 20 s → `DEMO` |
| `COUNTDOWN` | previous state starts a run | `countdownEndsAt` (2.4 s) → `PLAYING` |
| `PLAYING` | countdown ends | `runEndMs` (60 s) or finale end → `RESULT`; tab hidden → `RESULT` (`reason: hidden`) |
| `RESULT` | run ends | `SAVE SCORE` → `LEADERBOARD` · kiosk idle 15 s → `TITLE` |
| `LEADERBOARD` | score saved | `PLAY AGAIN` → `COUNTDOWN` · kiosk idle 15 s → `TITLE` |
| `DEMO` | kiosk: `TITLE` idle 20 s | any click → `COUNTDOWN` · demo run ends → `TITLE` |

Timing uses `performance.now()` only. `dt` is clamped to 50 ms so a sleeping
tab can never fast-forward the run; if the tab is hidden mid-run the run ends
immediately (`visibilitychange`).

---

## 3. Mechanics & numbers (all values live in `js/config.js`)

### 3.1 The run

| Item | Value |
|---|---|
| Run length | **60 s** (or: 10 s Cloud 9 finale after reaching floor 9, whichever ends first) |
| Spawn rate | 1.55 orbs/s at t = 0 → 3.30 orbs/s at t = 60 (linear) |
| Max active targets | 9 |
| Spawn separation | ≥ 150 px from slots spawned in the previous 0.9 s |
| Playable field | x 80–1840, y 160–970, with 75 px inner margin (1920×1080 logical) |
| Orb hit slop | +8 px radius |

### 3.2 Floors, sky phases and target scaling

| Floor | Altitude Points (cumulative) | Sky phase | Orb radius | Orb life | Notes |
|---|---|---|---|---|---|
| 1 | 0 | First Light | 72 px | 2.70 s | start |
| 2 | 90 | First Light | 72 px | 2.70 s | |
| 3 | 240 | Clear Sky | 64 px | 2.45 s | |
| 4 | 450 | Clear Sky | 64 px | 2.45 s | |
| 5 | 720 | Golden Hour | 56 px | 2.15 s | |
| 6 | 1,000 | Golden Hour | 56 px | 2.15 s | |
| 7 | 1,320 | Storm Dusk | 49 px | 1.80 s | **storm fog** appears |
| 8 | 1,680 | Storm Dusk | 49 px | 1.80 s | storm fog |
| 9 | 2,000 | **Cloud 9** (aurora) | 42 px | 1.45 s | **10 s finale ×2**; fog stops, floor is locked |

Every spawn also gets a deterministic jitter: radius ×0.92–1.08, life ×0.94–1.06.

**Altitude Points (AP)**: every hit adds `10 × comboMult(combo)` —
the same value as the base score before multipliers.
The floor is `max{ f : AP ≥ thresholds[f] }`.

### 3.3 Combo multiplier

| Consecutive hits | Multiplier |
|---|---|
| 1 – 4 | ×1.00 |
| 5 – 9 | ×1.25 |
| 10 – 14 | ×1.50 |
| 15 – 19 | ×1.75 |
| 20 + | ×2.00 |

Combo resets to 0 on: an escaped orb, an empty click, or a storm-fog hit.

### 3.4 Score

```
points per hit = round( 10 × comboMult(combo) × (inFinale ? 2 : 1) )
```

- combo 1 → 10
- combo 5 → 13 (10 × 1.25 = 12.5 → 13)
- combo 10 → 15
- combo 20, during Cloud 9 finale → 40

### 3.5 Storm fog (hazard)

| Rule | Value |
|---|---|
| Appears when | floor ≥ 7 (never during the Cloud 9 finale) |
| Which slots | every 4th slot of the day's script (`slot.index % 4 === 3`) |
| Life | 2.2 s |
| On click | combo → 0, AP −120, score −80 (score floors at 0); the floor can drop; screen shake; red banner |
| Ignored | harmless (it just fades) |
| Visual | jagged 16-point “cloud” polygon, lightning bolt glyph, red danger ring — a *different shape* from the round orb, so colour is never the only cue |

### 3.6 Cloud 9 finale

- Triggered the moment floor 9 is reached.
- Lasts `min(10 s, time left in the run)`; during it every hit scores **×2**
  and the sky is the aurora phase. After the finale window the run ends.
- The floor is **locked at 9** once reached (a late fog click still costs
  score/combo, but cannot pull you back down).

### 3.7 Result metrics

- **Accuracy** = hits ÷ (hits + escaped orbs + empty clicks + fog hits)
- **Fastest hit** = minimum (click time − orb spawn time) of the run
- **Max combo**, **Floor reached**, **Score**

---

## 4. Fairness: “Today's sky is the same for everyone”

`js/sky-script.js` builds one spawn script per local calendar day:

1. `seed = xmur3("c9climb:v1:" + dateKey)` → `mulberry32(seed)` PRNG.
2. Walk time `t` from 0: inter-arrival = `−ln(1−r)/rate(t)` with
   `rate(t) = 1.55 + (3.30−1.55)·t/60`.
3. Position: rejection-sample inside the playfield until it is ≥ 150 px from the
   last slots of the previous 0.9 s.
4. Store `{index, t, x, y, sizeJitter, lifeJitter}`.

Properties
- identical for every visitor on that date — a fair daily TOP 9, a “daily
  challenge” feel, and no leaderboard luck;
- independent of player actions (slots are generated once, up front);
- the *hazard* state is derived deterministically: `slot.index % 4 === 3` while
  the player's floor ≥ 7.

---

## 5. Experience design

### 5.1 HUD layout (1920 × 1080)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  SCORE            COMBO        TIME LEFT              FLOOR                   │
│  1,420            12 ×1.50          0:47.3            7 / 9   STORM DUSK     │
│                                                       ▓▓▓▓▓▓▓░░░░░░░░░░       │
│                                                                              │
│                          ●  (orb: white core, accent glow,                    │
│                               sparkle glyph, life ring)                       │
│                                                                              │
│            ✹ (fog: jagged cloud + bolt + red ring)        ●                    │
│                                                                              │
│                    “Click the glowing sky orbs · avoid the storm fog” (6 s)  │
│                                                 SOUND: ON                     │
└──────────────────────────────────────────────────────────────────────────────┘
```

**Feedback layers on every event**

| Event | Visual | Audio (synth) | Haptic-equivalent |
|---|---|---|---|
| Hit | burst particles, expanding ring, `+15 ×1.50` float, combo up | pentatonic blip rising with combo (higher combo → higher note) | — |
| Combo tier up | multiplier chip turns accent colour | (same hit sound, higher note) | — |
| Floor up | 1.7 s banner “FLOOR 5 — GOLDEN HOUR”, sky cross-fades 1.2 s | rising 4-note arpeggio | — |
| Floor 9 | 2.6 s banner “CLOUD 9 — SKY'S THE LIMIT · FINALE ×2”, aurora | big 7-note fanfare | — |
| Orb escaped | floating “MISSED”, combo chip goes dim | soft low blip | — |
| Empty click | floating “MISS”, combo reset | short low triangle | — |
| Fog hit | red banner, screen shake, `−80 FOG` | descending sawtooth | shake (off with reduced motion) |
| Last 5 s | timer turns amber and pulses | 1 tick per second | — |
| Time up | result card | two-note “time up” | — |

### 5.2 Onboarding (no tutorial)

- Title = one screen: name, tagline, **three numbered lines** (click orbs ·
  dodge storm fog · reach Cloud 9 in 60 s), a pulsing `CLICK TO PLAY` button.
- The whole title screen is clickable.
- During the first 6 s of a run a single hint line fades out at the bottom.
- The life ring around every orb telegraphs expiry without text.

### 5.3 Kiosk / booth behaviour (`?kiosk=1`)

| Moment | Behaviour |
|---|---|
| First click anywhere | requests fullscreen (user-gesture safe; F11 fallback) |
| Cursor | hidden over the canvas; drawn reticle (circle + crosshair) instead |
| Title idle ≥ 20 s | `DEMO` — a bot plays a scripted-quality run (93 % hit chance, 320–740 ms delay) with a “LIVE DEMO · CLICK ANYWHERE TO PLAY” ribbon |
| Any click during DEMO | immediately starts a real run (countdown) |
| RESULT idle ≥ 15 s | back to `TITLE` |
| LEADERBOARD idle ≥ 15 s | back to `TITLE` |
| Mid-run tab hidden | run ends safely (result screen) — no ghost scores |
| Midnight | board dateKey changes → board appears empty for the new day |

### 5.4 Second screen (`leaderboard.html`)

- Full-viewport layout: “TODAY'S TOP 9” (rank, initials, score, floor,
  accuracy, max combo), run count, date, “★ MOST IMPROVED”.
- Sync: `BroadcastChannel('c9climb')` + `window storage` event + **2 s polling
  fallback** (works on file:// too).
- `?admin=1` → operator-only “RESET TODAY'S BOARD” (with confirm).
- Empty state: “Waiting for the first climber…”.

---

## 6. Accessibility

| Concern | Approach |
|---|---|
| Colour blindness | Orbs and fog differ in **shape** (circle + sparkle vs. jagged cloud + bolt) and in ring colour; the sky palette is decorative only |
| Motion sensitivity | `prefers-reduced-motion: reduce` → burst particles 16 → 4, no screen shake, CSS animations off |
| Photosensitivity | storm flicker is a product of two low-frequency sines (< 1 Hz), capped at alpha 0.2; no strobe |
| Low vision / distance | 1920×1080 stage; HUD numbers ≥ 50 px; 3.5 m viewing distance tested in layout math; high contrast text shadow/band |
| Audio | optional — every gameplay cue has a visual twin; mute button + `?mute=1` persisted |
| Motor | Mouse-only; large hit areas (+8 px slop); no drag, no double click, no rapid alternating keys; keyboard optional for initials |
| Cognitive | one-sentence rules; no menus, no config; 60 s hard stop |

---

## 7. Technical architecture

### 7.1 Module map (load order = `index.html` script order)

| File | Responsibility | Pure / DOM |
|---|---|---|
| `js/config.js` | every tuning constant + `FLOOR_NAMES` | pure |
| `js/util.js` | math, formatting, xmur3 + mulberry32, scoring rules (`comboMult`, `hitScore`, `altitudeGain`, `floorForAp`, `floorProgress`) | pure |
| `js/sky-script.js` | deterministic daily spawn script + `isHazardSlot` | pure |
| `js/storage.js` | leaderboard store (`c9climb.board.v1`), daily reset, schema validation, most-improved, prefs, cross-tab notify | DOM-light (localStorage) |
| `js/audio.js` | Web Audio synth SFX (`hit(combo)`, `miss`, `hazard`, `floorUp`, `finale`, `tick`, `countdown`, `timeUp`) | DOM-light |
| `js/sky.js` | 5 sky palettes, blending, procedural stars/clouds/aurora/storm flicker | Canvas |
| `js/game.js` | state machine, run loop, hit test, scoring, floor logic, FX, HUD, banners, reticle, debug overlay | Canvas |
| `js/ui.js` | DOM screens, initials pad (A–Z + ⌫), result fill, in-page TOP 9, storage subscription | DOM |
| `js/main.js` | URL params, stage scaling, pointer mapping, fullscreen, visibility handling, RAF loop | DOM |
| `js/leaderboard-page.js` | second-screen renderer, sync, admin reset | DOM |

`window.__C9 = { game, ui, params }` is exposed for tests and console poking.

### 7.2 Local storage schema

```json
// c9climb.board.v1
{
  "schema": 1,
  "dateKey": "2026-12-26",
  "entries": [
    {
      "id": "em1a2b3c-x9y8z7",
      "initials": "QXZ",
      "score": 1866,
      "accuracy": 0.964,
      "fastestMs": 312,
      "floor": 8,
      "maxCombo": 23,
      "hits": 118,
      "misses": 4,
      "at": 1798246800000
    }
  ]
}
```

- Sort order: **score ↓ → accuracy ↓ → earliest `at` ↑** (first to reach a score wins the tie).
- Board keeps up to 300 entries, displays top 9.
- `dateKey` ≠ today → treated as a fresh board (automatic midnight reset).
- Wrong `schema`, invalid JSON or bad entries are discarded safely.
- Preferences: `c9climb.lastInitials.v1` (`"AAA"` default), `c9climb.muted.v1` (`"0"/"1"`).
- If `localStorage` throws (private mode / blocked), a module-level in-memory
  object keeps the board working for the session.

### 7.3 Rendering & performance budget

- Fixed 1920×1080 canvas, scaled with a CSS `transform: translate() scale()` on
  the stage; all DOM overlays share the same transform.
- Per frame: 1 gradient fill + glow + ≤ 150 stars + 9 clouds (≈ 60 arcs) +
  3 aurora strokes + ≤ 9 targets + ≤ 420 particles.
- Particle cap 420 (oldest dropped); rings/floats filtered by expiry.
- `requestAnimationFrame`; delta clamped to 50 ms; `performance.now()` timing.
- Target: 60 fps on integrated graphics at 1080p (measured 60 fps in the
  headless Chromium smoke test at 1920×1080).
- No image decoding, no font download, no network.

### 7.4 Edge cases handled

| Case | Behaviour |
|---|---|
| Tab hidden while PLAYING | `visibilitychange` → finish run (`reason: hidden`), result screen |
| Long frame / tab sleep | `dt` clamp 50 ms; spawn loop catches up only by slot time |
| Clicking during COUNTDOWN | ignored |
| Double-click on PLAY / title | state guard: second click is a no-op |
| localStorage blocked | memory fallback |
| Corrupt board JSON | discarded → fresh board |
| Day rollover while open | `readBoard()` compares `dateKey`; `leaderboard-page.js` re-renders on change |
| Two tabs open | `storage` event + BroadcastChannel + polling |
| Board > 300 entries | trimmed to 300 after sort |
| Score never negative | floor at 0 after fog penalty |
| `?kiosk=1` fullscreen denied | ignored; F11 still works |
| Small window | letterboxed 16:9 stage, pointer map uses canvas bounding box |
| Very fast repeat hits | no rate limit needed; a slot can be hit once (`o.dead`) |

---

## 8. Testing & verification

- **Unit tests** (`tests/tests.html`): 20 tests — RNG determinism, hash, date
  keys, combo tiers, score formula, altitude mapping, progress, formatting,
  initials validation, sky-script determinism/bounds/hazard cadence, storage
  ranking/tie-break/daily-reset/most-improved/reset/prefs/corrupt-data.
- **Smoke test** (`tools/playtest_smoke.py`): real Chromium run —
  title → countdown → hit (+10) → empty-click miss → floor up → fog spawn →
  fog penalty → Cloud 9 finale → result → keypad initials `QXZ` → save →
  leaderboard → PLAY AGAIN → second screen → kiosk demo → click-to-play.
  0 console/page errors. Regenerates `docs/screenshots/`.
- **Balance simulation** (`tools/balance_sim.py`): 300 seeds per profile
  (table in README).
- **Manual QA**: see `docs/RELEASE_CHECKLIST.md`.

---

## 9. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Difficulty too hard/easy | all numbers in `config.js`; `balance_sim.py` re-run after any change |
| Judge opens `file://` | classic scripts (no ES modules), no fetch → works from file:// |
| Projector is 1280×720 | letterboxed stage scales; HUD is large |
| No audio device | everything works with sound off; mute persisted |
| Kiosk visitor leaves mid-run | idle auto-reset; visibility handling |
| Two screens on different origins | same origin (same folder/host) required for storage sync — both pages come from the same deployment |
| Someone edits localStorage | local leaderboard is a booth toy; no online trust claimed |
| Cloud9/JetBrains/Riot marks | no logos or game assets; text-only event attribution; original name/art/audio |

---

## 10. Future work (v2 ideas)

- Optional AI-generated background art drop-in (still original) with
  `assets/bg/` hook — **not shipped**; procedural sky is the default.
- Shareable result card (canvas → PNG) and QR code to the leaderboard URL.
- Tournament mode (best of 3 windows) and a “beat the staff” ghost score.
- Multi-language HUD switch (EN / KO / JA).
- HiDPI canvas factor for 4K displays.
- Optional GRID challenge data (the rules allow it for Category 3; not needed).

---

## 11. Change log

| Version | Date | Notes |
|---|---|---|
| 1.0.0 | 2026-12-26 | Prototype v1: full loop, kiosk mode, second screen, daily seed, 5 sky phases, 20 unit tests, smoke test, balance sim |
