# Asset & licensing ledger

*Goal: every pixel, sound and line in this repository is original or
properly licensed — no third-party trademarks, music, fonts or assets.*

## Runtime assets

| Kind | Source | Licence / basis | Where |
|---|---|---|---|
| Code (JS / HTML / CSS) | Original for this project | MIT (`LICENSE`) | `js/`, `css/`, `index.html`, `leaderboard.html` |
| Sky, clouds, stars, aurora, orbs, fog, particles | Procedural Canvas 2D drawing at runtime | Original | `js/sky.js`, `js/game.js` |
| UI layout, typography, icons (sparkle, bolt, ▸, ⌫) | CSS + Canvas paths | Original | `css/`, `js/game.js` |
| Sound effects | Web Audio API oscillators synthesised live | Original | `js/audio.js` |
| Music | **None** (by design — no music beds) | — | — |
| Fonts | System font stack only (`Segoe UI`, `Liberation Sans`, `system-ui`, `-apple-system`, `Arial`, monospace fallbacks) | No webfonts bundled or downloaded | `css/style.css`, `js/game.js` |
| Images / photos | **None** | — | — |
| Third-party libraries | **None** (no npm, no CDN) | — | — |
| GRID esports data | **Not used** (optional for Category 3) | — | — |
| Screenshots in `docs/screenshots/` | Captured from our own game by `tools/playtest_smoke.py` | Original | `docs/screenshots/` |

## Trademarks & event attribution

- No Cloud9, JetBrains, GRID or Riot Games logos, artwork, characters,
  names or assets appear in the game.
- Text mentions of “Cloud9 × JetBrains: Sky’s the Limit Hackathon 2026” are
  factual attribution of the event the project was built for.
- “Cloud9 / Cloud 9” in the game name and the “Cloud 9” floor is used as the
  idiom *cloud nine* + the sky theme; the event and its theme are textually
  referenced only.
- The game does not recreate any Riot Games title; there is no Riot-derived
  content (rules: original names, artwork, assets and presentation).

## Tools used to build (not shipped)

- JetBrains WebStorm, JetBrains Air, Junie — see `docs/JETBRAINS_TOOLING.md`.
- Python 3 + Playwright (dev verification only, `tools/`; not part of the
  runtime).
- No paid asset packs, no stock footage, no audio samples.

## If v2 adds anything

Record the new item here (source, licence, proof of permission) before
committing it. Any AI-generated background art must be from a tool whose
terms allow commercial/competition use, and it must be listed below with
the prompt and a note that it was generated for this project.
