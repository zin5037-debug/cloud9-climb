#!/usr/bin/env python3
"""CLOUD9 CLIMB — headless smoke test + screenshot generator (Playwright).

What it does
  1. serves the repo on a local port with Python's http.server
  2. runs tests/tests.html and requires 0 failures
  3. drives a real Chromium through TITLE -> COUNTDOWN -> PLAYING ->
     RESULT -> LEADERBOARD, checks hit / miss / fog / floor-up / Cloud 9
     finale paths, then opens leaderboard.html and the kiosk attract mode
  4. saves screenshots used by README.md into docs/screenshots/

Requirements:  pip install playwright && playwright install chromium
Run:           python3 tools/playtest_smoke.py
               python3 tools/playtest_smoke.py --no-screenshots

In the Pickle build sandbox (Linux, no system libs) run it like this:
  PLAYWRIGHT_BROWSERS_PATH=/workspace/.ms-playwright \
  LD_LIBRARY_PATH=/workspace/tmp/sysroot/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH \
  python3 tools/playtest_smoke.py
"""
import argparse
import functools
import http.server
import os
import socketserver
import sys
import threading
import time

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "docs", "screenshots")
VIEW = {"width": 1920, "height": 1080}

failures = []


def check(cond, msg):
    if cond:
        print("  ok   " + msg)
    else:
        failures.append(msg)
        print("  FAIL " + msg)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=ROOT)
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, httpd.server_address[1]


def shot(page, name, enabled):
    if enabled:
        os.makedirs(SHOTS, exist_ok=True)
        page.screenshot(path=os.path.join(SHOTS, name))


def orb_point(page, kind="orb"):
    return page.evaluate(
        """(kind) => {
            const g = window.__C9.game;
            const o = g.active.find(x => !x.dead && x.kind === kind);
            if (!o) return null;
            const r = g.canvas.getBoundingClientRect();
            return { x: r.left + o.x * r.width / 1920, y: r.top + o.y * r.height / 1080 };
        }""", kind)


def wait_orb(page, kind="orb", timeout=10000):
    page.wait_for_function(
        """(kind) => {
            const g = window.__C9.game;
            return g.state === 'PLAYING' && g.active.some(o => !o.dead && o.kind === kind);
        }""", arg=kind, timeout=timeout)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-screenshots", action="store_true")
    args = ap.parse_args()
    shots_on = not args.no_screenshots

    httpd, port = start_server()
    base = "http://127.0.0.1:%d" % port
    print("serving %s at %s" % (ROOT, base))

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            ctx = browser.new_context(viewport=VIEW)
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append("pageerror: %s" % e))
            page.on("console", lambda m: errors.append("console %s: %s" % (m.type, m.text))
                    if m.type == "error" else None)

            # ---- 1. unit tests ----
            print("\n[1] unit tests (tests/tests.html)")
            page.goto(base + "/tests/tests.html")
            page.wait_for_function("window.__testResults !== undefined", timeout=15000)
            res = page.evaluate("window.__testResults")
            check(res["failed"] == 0, "unit tests: %d passed, %d failed" % (res["passed"], res["failed"]))
            for r in res["results"]:
                if not r["ok"]:
                    print("      " + r["name"] + " :: " + str(r.get("error", ""))[:400])

            # ---- 2. game flow ----
            print("\n[2] game flow (index.html)")
            page.goto(base + "/index.html")
            page.wait_for_function("window.__C9 !== undefined && window.__C9.game.state === 'TITLE'", timeout=10000)
            time.sleep(0.5)
            shot(page, "01-title.png", shots_on)

            page.mouse.click(960, 540)            # click anywhere on the title screen
            page.wait_for_function("window.__C9.game.state === 'COUNTDOWN'", timeout=3000)
            check(True, "title click -> COUNTDOWN")
            time.sleep(0.7)
            shot(page, "02-countdown.png", shots_on)

            page.wait_for_function("window.__C9.game.state === 'PLAYING'", timeout=6000)
            check(True, "countdown -> PLAYING")

            wait_orb(page)
            pt = orb_point(page)
            page.mouse.click(pt["x"], pt["y"])
            time.sleep(0.15)
            st = page.evaluate("(() => { const g = window.__C9.game; return {hits: g.hits, score: g.score, combo: g.combo}; })()")
            check(st["hits"] == 1 and st["score"] > 0, "clicking an orb registers a hit (+%s)" % st["score"])
            time.sleep(1.1)
            shot(page, "03-playing.png", shots_on)

            # empty click -> miss, combo resets
            page.mouse.click(120, 960)
            st2 = page.evaluate("(() => { const g = window.__C9.game; return {misclicks: g.misclicks, combo: g.combo}; })()")
            check(st2["misclicks"] == 1 and st2["combo"] == 0, "empty click counts as a miss and resets combo")

            # floor up: put altitude just below the next threshold, then hit an orb
            wait_orb(page)
            page.evaluate("""() => {
                const g = window.__C9.game, C = CC.CONFIG;
                g.altitude = C.altitude.thresholds[g.floor] - 5;   // one hit from the next floor
            }""")
            pt = orb_point(page)
            page.mouse.click(pt["x"], pt["y"])
            time.sleep(0.2)
            fl = page.evaluate("window.__C9.game.floor")
            check(fl == 2, "floor rises to 2 at the altitude threshold (floor=%s)" % fl)
            time.sleep(0.25)
            shot(page, "04-floor-up.png", shots_on)

            # jump to floor 7 -> storm fog appears (floor >= 7, every 4th slot)
            page.evaluate("""() => {
                const g = window.__C9.game;
                g.altitude = CC.CONFIG.altitude.thresholds[6] + 1;
                g.floor = 7;
                g.sky.setPhaseImmediate(3);
            }""")
            wait_orb(page, "fog", timeout=12000)
            check(True, "storm fog spawns on floor 7+")
            time.sleep(0.3)
            shot(page, "05-storm-fog.png", shots_on)

            # clicking fog: penalty + combo reset
            fog = orb_point(page, "fog")
            page.evaluate("window.__C9.game.combo = 7")
            before = page.evaluate("(() => { const g = window.__C9.game; return {score: g.score, altitude: g.altitude}; })()")
            page.mouse.click(fog["x"], fog["y"])
            time.sleep(0.15)
            after = page.evaluate("""(() => { const g = window.__C9.game;
                return {fogHits: g.fogHits, combo: g.combo, score: g.score, altitude: g.altitude, floor: g.floor}; })()""")
            check(after["fogHits"] == 1, "fog click counted as a fog hit")
            check(after["combo"] == 0, "fog click resets combo")
            check(after["score"] < before["score"], "fog click costs points (%s -> %s)" % (before["score"], after["score"]))
            time.sleep(0.3)

            # jump to the edge of Cloud 9 and hit an orb -> finale
            wait_orb(page)
            page.evaluate("""() => {
                const g = window.__C9.game;
                g.altitude = CC.CONFIG.altitude.thresholds[8] - 1;
                g.floor = 8;
                g.sky.setPhaseImmediate(3);
            }""")
            pt = orb_point(page)
            page.mouse.click(pt["x"], pt["y"])
            time.sleep(0.3)
            fin = page.evaluate("""(() => { const g = window.__C9.game;
                return {floor: g.floor, finale: g.finaleStartMs !== null, banner: g.banner && g.banner.title}; })()""")
            check(fin["floor"] == 9 and fin["finale"], "reaching floor 9 starts the Cloud 9 finale")
            check(fin["banner"] == "CLOUD 9", "Cloud 9 banner shown")
            time.sleep(0.5)
            shot(page, "06-cloud9-finale.png", shots_on)

            # end the finale quickly -> RESULT
            page.evaluate("window.__C9.game.finaleEndMs = performance.now() + 120")
            page.wait_for_function("window.__C9.game.state === 'RESULT'", timeout=3000)
            check(True, "finale end -> RESULT")
            r = page.evaluate("window.__C9.game.result")
            check(r["reachedCloud9"] is True and r["floor"] == 9, "result carries reachedCloud9 / floor 9")
            check(0 <= r["accuracy"] <= 1, "accuracy in range (%.3f)" % r["accuracy"])
            time.sleep(0.3)
            shot(page, "07-result.png", shots_on)

            # initials pad: type Q X Z with the on-screen keys and save
            for letter in ("Q", "X", "Z"):
                page.click("#initials-grid .key[data-letter='%s']" % letter)
            initials = page.evaluate("window.__C9.ui.initials")
            check(initials == "QXZ", "on-screen keypad enters initials (%s)" % initials)
            page.click("#btn-save")
            page.wait_for_function("window.__C9.game.state === 'LEADERBOARD'", timeout=3000)
            top = page.evaluate("CC.Storage.topN(9)")
            check(len(top) == 1 and top[0]["initials"] == "QXZ", "score saved to leaderboard (QXZ)")
            time.sleep(0.3)
            shot(page, "08-leaderboard.png", shots_on)

            page.click("#btn-again")
            page.wait_for_function("window.__C9.game.state === 'COUNTDOWN'", timeout=3000)
            check(True, "PLAY AGAIN -> COUNTDOWN")

            # ---- 3. second screen ----
            print("\n[3] second-screen leaderboard (leaderboard.html)")
            lb = ctx.new_page()
            lb.goto(base + "/leaderboard.html")
            time.sleep(0.5)
            rows = lb.evaluate("document.querySelectorAll('#lb-list li').length")
            first = lb.evaluate("document.querySelector('#lb-list .ini') && document.querySelector('#lb-list .ini').textContent")
            check(rows == 1 and first == "QXZ", "leaderboard.html renders the saved run (%d rows, %s)" % (rows, first))
            shot(lb, "09-second-screen.png", shots_on)
            lb.close()

            # ---- 4. kiosk mode ----
            print("\n[4] kiosk mode (index.html?kiosk=1)")
            kp = ctx.new_page()
            kp.goto(base + "/index.html?kiosk=1")
            kp.wait_for_function("window.__C9 !== undefined && window.__C9.game.state === 'TITLE'", timeout=10000)
            check(kp.evaluate("document.body.classList.contains('kiosk')"), "kiosk class applied")
            kp.evaluate("window.__C9.game.lastInputAt = performance.now() - 21000")
            kp.wait_for_function("window.__C9.game.state === 'DEMO'", timeout=4000)
            check(True, "idle title -> attract DEMO")
            time.sleep(0.8)
            shot(kp, "10-kiosk-demo.png", shots_on)
            kp.mouse.click(960, 540)
            kp.wait_for_function("window.__C9.game.state === 'COUNTDOWN'", timeout=3000)
            check(True, "click during DEMO starts a real run")
            kp.close()

            # ---- 5. console errors ----
            print("\n[5] console / page errors")
            check(len(errors) == 0, "0 console/page errors (%d found)" % len(errors))
            for e in errors[:15]:
                print("      " + e)

            browser.close()
    finally:
        httpd.shutdown()

    print("\n==============================================")
    if failures:
        print("SMOKE TEST FAILED (%d):" % len(failures))
        for f in failures:
            print("  - " + f)
        sys.exit(1)
    print("SMOKE TEST OK  — unit tests + game flow + second screen + kiosk")
    if shots_on:
        print("screenshots -> " + SHOTS)


if __name__ == "__main__":
    main()
