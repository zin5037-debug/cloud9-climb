# Release & submission checklist

> **Actual outcome (2026-12-31):** the hackathon's free JetBrains All Products Pack /
> AI Ultimate codes were out of stock when our registration was processed (Devpost
> notice 2026-12-30). The JetBrains tool actually used is **JetBrains Junie — AI
> Coding Agent — via Junie CLI 26.12.2 (EAP)** with a custom OpenAI-compatible model
> profile; six sessions are logged in `docs/jetbrains-session-log.md` and
> `docs/jetbrains-sessions/` (commit `88e8c86`). No JetBrains IDE, JetBrains Air or
> AI Ultimate credits were used. The checklist below is the original plan and is
> kept for reference.

*Cloud9 × JetBrains: Sky's the Limit Hackathon 2026 — Category 3 (Event Mini Game)*
Hard deadline: **2027-01-12 11:00 a.m. Pacific = 2027-01-13 04:00 KST**
Internal hard stop: **2027-01-12 18:00 KST** (10-hour buffer).

---

## 0. Registration & JetBrains access

- [ ] Cloud9 × JetBrains hackathon registration submitted on Devpost
      (all 5 personal-experience answers come from the entrant, truthfully)
- [ ] Confirmation e-mail received → JetBrains codes arrive by e-mail within
      **5 business days, while supplies last**
- [ ] JetBrains Account (use the **same e-mail** for both codes)
- [ ] Redeem **All Products Pack** code first (gives the IDE licence), then
      **AI Ultimate** code (needs an IDE/All Products Pack licence or trial)
- [ ] Install **WebStorm** (via JetBrains Toolbox); install **JetBrains Air**
      plugin; sign in; confirm Junie + AI credits are active
- [ ] Record the first JetBrains session in `docs/jetbrains-session-log.md`

## 1. Build in the open (real JetBrains evidence)

- [ ] Open the `cloud9_climb` folder in WebStorm (initial `.idea/` created)
- [ ] Run at least one real **JetBrains Air + Junie** session per task area
      and log it (prompt → diff → review → commit)
- [ ] Add WebStorm run configuration(s): serve locally + open `tests/tests.html`
- [ ] Commit `.idea/` project files (NOT `workspace.xml` / `shelf/`),
      `.air/`, `.junie/` only after checking for personal paths
- [ ] Write `docs/JETBRAINS_TOOLING.md` from the real log
- [ ] Write `AI_SHOWCASE.md` from the real log (delete the DRAFT banner)

## 2. Privacy / exposure sweep — must be ZERO

From the repo root (Linux/macOS shell). Keep the private blocklist **outside**
this repository (a local file, password manager note or env var):

```bash
# 1) no personal strings anywhere in the working tree
#    PRIVATE_TERMS is a regex of the entrant's private strings
#    (real name / personal handle / e-mail domain / employer, etc.)
PRIVATE_TERMS='…'
grep -rnEi "$PRIVATE_TERMS" --exclude-dir=.git --exclude-dir=node_modules .
# expect: no matches

# 2) commit authors must be the brand only
git log --format='%an <%ae>' | sort -u

# 3) no machine-specific absolute paths in committed IDE folders
git ls-files | grep -Ei '(^|/)(\.idea|\.junie|\.air)/' \
  | xargs -r grep -nE '/Users/|C:\\Users|/home/[^/]+/' ; echo "exit=$?"  # expect: no matches

# 4) no accidental large/secrets files
git ls-files | grep -Ei '\.(env|pem|key|zst|jsonl|parquet|sqlite|duckdb)$' ; echo "exit=$?"
```

- [ ] `git config user.name "StudioSoulver"` and a GitHub **noreply** e-mail
      (never the personal Gmail) before the first commit
- [ ] No `.idea/workspace.xml`, `.idea/shelf/`, `.idea/httpRequests/`,
      `.junie/cache`, `.air/cache` committed (already in `.gitignore`)
- [ ] Visual check of every screenshot in `docs/screenshots/` (no browser
      chrome, no personal tabs, no OS user name, no e-mail)
- [ ] YouTube channel used for the demo has no real name, no personal
      e-mail in its About/contact section, and the description contains no
      personal contact
- [ ] Devpost profile = `StudioSoulver` only
- [ ] `README.md`, `METHODOLOGY.md`, `AI_SHOWCASE.md`, docs: no real name /
      company / e-mail

## 3. Repository

- [ ] GitHub repo is **public**, default branch `main`
- [ ] `LICENSE` (MIT) at root → GitHub detects it and shows it in About
- [ ] About: description, website (demo URL), topics
      (`cloud9`, `jetbrains`, `hackathon`, `canvas`, `javascript`, `game`, `booth`)
- [ ] `README.md` has the live demo URL and screenshots
- [ ] `git ls-files` contains: `index.html`, `leaderboard.html`, `js/*`,
      `css/*`, `tests/*`, `tools/*`, `docs/*`, `LICENSE`, `README.md`,
      `METHODOLOGY.md`, `AI_SHOWCASE.md`
- [ ] No GRID data, no secrets, no `.mp4`/`.mov` (link YouTube instead)

## 4. Deploy (free, no server)

- [ ] GitHub → **Settings → Pages** → Deploy from branch `main` → `/ (root)`
- [ ] `https://<user>.github.io/<repo>/` loads in a private window
- [ ] `…/?kiosk=1`, `…/leaderboard.html`, `…/tests/tests.html` all return 200
- [ ] Check the live URL on another device / another browser
- [ ] Fixed URL written into the Devpost “Try it out” links and README

## 5. Demo video (≤ 3:00, YouTube **Public**)

- [ ] Follow `docs/DEMO_VIDEO_SCRIPT.md` (2:45 target)
- [ ] Shows the game **working end-to-end** on desktop
- [ ] English captions; game’s own sound only (no third-party music)
- [ ] No personal data visible (clean browser profile, no bookmarks bar)
- [ ] Uploaded as **Public**; title and description filled
- [ ] Video URL opens in a private window

## 6. Devpost submission form

- [ ] Category: **Category 3 — Event Mini Game**
- [ ] Project name, elevator pitch, description (`docs/SUBMISSION_COPY_EN.md`)
- [ ] “Which JetBrains tools did you use and what did each one do?” (from `docs/JETBRAINS_TOOLING.md`)
- [ ] Methodology write-up (`METHODOLOGY.md`)
- [ ] Working demo URL + repo URL + video URL
- [ ] Bonus link: direct URL to `AI_SHOWCASE.md` on GitHub, e.g.
      `https://github.com/<user>/<repo>/blob/main/AI_SHOWCASE.md`
- [ ] Testing instructions (no login needed)
- [ ] All text in English
- [ ] Save as draft → final review → **submit before 2027-01-12 18:00 KST**
- [ ] Screenshot the confirmation page and the submission entry (evidence)

## 7. Final QA matrix (before submitting)

- [ ] `python3 tools/playtest_smoke.py` → PASS
- [ ] `tests/tests.html` → 20 / 20
- [ ] `python3 tools/balance_sim.py` → expected spread
- [ ] Chrome / Edge / Firefox / Safari latest: title → run → save → top 9
- [ ] 1280×720 window: letterboxed, HUD readable
- [ ] `?kiosk=1`: fullscreen, reticle, demo after 20 s, auto-reset after 15 s
- [ ] `leaderboard.html` in a second window: updates within 2 s, resets at midnight
- [ ] DevTools → Network → Offline: reload and play a full run
- [ ] Mute toggle persists after reload
- [ ] Initials pad: 26 letters + ⌫, default = last initials, SAVE disabled until 3 letters
- [ ] Check console for errors (should be 0)

## 8. Time plan (from 2026-12-26)

| When (KST) | What |
|---|---|
| 12/26–12/27 | Register; wait for JetBrains codes (≤ 5 business days); connect GitHub |
| 12/28–12/31 | Install WebStorm + Air + Junie; first real JetBrains sessions; repo + Pages live |
| 1/1–1/5 | Polish v1.1 (visuals, balance, accessibility), write `AI_SHOWCASE.md` from real log |
| 1/6–1/9 | Record demo video (2:45); upload YouTube; update README links |
| 1/10–1/11 | Final QA matrix; privacy sweep; Devpost draft |
| **1/12 18:00** | **Hard stop — submit** (deadline 1/13 04:00 KST) |
