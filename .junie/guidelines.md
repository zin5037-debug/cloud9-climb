# Project guidelines (CLOUD9 CLIMB)

- Vanilla JavaScript + Canvas 2D, no framework, no build step, no network requests.
- One 1920x1080 logical stage scaled to the window; all UI lives in `index.html` + `css/style.css`.
- Keep `js/config.js` as the single place for tuning numbers.
- Verification before any commit: open `tests/tests.html` (20 unit tests) and run
  `PLAYWRIGHT_BROWSERS_PATH=/workspace/.ms-playwright python3 tools/playtest_smoke.py`.
- Never commit personal names, e-mail addresses, phone numbers or absolute machine paths.
- English copy only in the repo; brand name is "StudioSoulver".
- Commit author: StudioSoulver <studiosoulver@users.noreply.github.com>.
