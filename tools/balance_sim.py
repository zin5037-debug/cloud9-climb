#!/usr/bin/env python3
"""CLOUD9 CLIMB — balance simulator (no external dependencies).

Approximates the run loop in js/game.js with a simple player model to check
that the difficulty curve in js/config.js is sensible:

    casual   median floor 6   (never reaches Cloud 9)
    average  median floor 7   (p90 floor 8)
    good     median floor 8   (about 1 in 4 reaches Cloud 9)
    expert   median floor 9   (about 4 in 5 reach Cloud 9)

Keep the constants below in sync with js/config.js. This tool is a model,
not the game: the real loop is browser-timed (requestAnimationFrame + performance.now).

Usage:  python3 tools/balance_sim.py [--seeds 400]
"""
import argparse
import math
import random

CFG = {
    "duration": 60.0,
    "rate_start": 1.55,
    "rate_end": 3.30,
    "max_active": 9,
    "min_sep": 150,
    "field": (80, 160, 1760, 810),
    "margin": 75,
    "life": [2.7, 2.7, 2.45, 2.45, 2.15, 2.15, 1.80, 1.80, 1.45],
    "radius": [72, 72, 64, 64, 56, 56, 49, 49, 42],
    "thresholds": [0, 90, 240, 450, 720, 1000, 1320, 1680, 2000],
    "hazard_from_floor": 7,
    "hazard_every": 4,
    "hazard_life": 2.2,
    "hazard_ap_loss": 120,
    "hazard_score_loss": 80,
    "finale_sec": 10.0,
    "combo_step": 5,
    "combo_step_bonus": 0.25,
    "combo_cap": 20,
    "finale_mult": 2,
}

PROFILES = {
    "casual  (react 0.75-1.05 s, hit 80%)": (0.75, 1.05, 0.80, 0.04),
    "average (react 0.55-0.80 s, hit 90%)": (0.55, 0.80, 0.90, 0.02),
    "good    (react 0.40-0.60 s, hit 96%)": (0.40, 0.60, 0.96, 0.01),
    "expert  (react 0.28-0.42 s, hit 99%)": (0.28, 0.42, 0.99, 0.003),
}


def combo_mult(combo):
    cap = min(max(0, combo), CFG["combo_cap"])
    return 1.0 + (cap // CFG["combo_step"]) * CFG["combo_step_bonus"]


def floor_for_ap(ap):
    f = 1
    for i, th in enumerate(CFG["thresholds"]):
        if ap >= th:
            f = i + 1
    return f


def gen_slots(rng):
    """Same algorithm as CC.SkyScript.build() (date-seeded in the game)."""
    slots = []
    t = 0.0
    idx = 0
    x0, y0, w, h = CFG["field"]
    m = CFG["margin"]
    min_x, max_x = x0 + m, x0 + w - m
    min_y, max_y = y0 + m, y0 + h - m
    recent = []
    while True:
        rate = CFG["rate_start"] + (CFG["rate_end"] - CFG["rate_start"]) * (t / CFG["duration"])
        u = max(1e-9, 1 - rng.random())
        t += -math.log(u) / rate
        if t >= CFG["duration"] - 1e-4:
            break
        while recent and t - recent[0][0] > 0.9:
            recent.pop(0)
        x = (min_x + max_x) / 2
        y = (min_y + max_y) / 2
        for _ in range(12):
            x = min_x + rng.random() * (max_x - min_x)
            y = min_y + rng.random() * (max_y - min_y)
            if all((x - rx) ** 2 + (y - ry) ** 2 >= CFG["min_sep"] ** 2 for _, rx, ry in recent):
                break
        slots.append({
            "t": t, "x": x, "y": y, "idx": idx,
            "size": 0.92 + 0.16 * rng.random(),
            "life": 0.94 + 0.12 * rng.random(),
        })
        recent.append((t, x, y))
        idx += 1
    return slots


def simulate(seed, react_min, react_max, p_hit, p_fog):
    rng = random.Random(seed * 7919 + 13)
    slots = gen_slots(random.Random(seed))

    dt = 0.02
    t = 0.0
    active = []
    pending = []
    combo = 0
    score = 0
    ap = 0.0
    floor = 1
    hits = misses = misclicks = foghits = 0
    max_combo = 0
    finale_end = None
    next_click_ok = 0.0
    si = 0

    while t < CFG["duration"]:
        while si < len(slots) and slots[si]["t"] <= t:
            s = slots[si]
            si += 1
            if len(active) < CFG["max_active"]:
                kind = "orb"
                if floor >= CFG["hazard_from_floor"] and s["idx"] % CFG["hazard_every"] == CFG["hazard_every"] - 1:
                    kind = "fog"
                r = CFG["radius"][floor - 1] * s["size"]
                life = (CFG["hazard_life"] if kind == "fog" else CFG["life"][floor - 1]) * s["life"]
                active.append({"born": t, "expire": t + life, "kind": kind, "clicked": False})

        for o in active:
            if not o["clicked"] and t >= o["expire"]:
                o["clicked"] = True
                if o["kind"] == "orb":
                    misses += 1
                    combo = 0
        active = [o for o in active if not (o["clicked"] and t >= o["expire"])]

        targeted = {id(p[1]) for p in pending}
        if t >= next_click_ok:
            cands = [o for o in active if not o["clicked"] and o["kind"] == "orb" and id(o) not in targeted]
            if cands:
                o = min(cands, key=lambda o: o["expire"])
                ct = t + rng.uniform(react_min, react_max)
                if ct < o["expire"]:
                    pending.append((ct, o, "hit" if rng.random() < p_hit else "miss"))

        new_pending = []
        for ct, o, res in pending:
            if ct <= t:
                next_click_ok = t + 0.15
                if o["clicked"] or t >= o["expire"]:
                    continue
                o["clicked"] = True
                if res == "hit":
                    hits += 1
                    combo += 1
                    max_combo = max(max_combo, combo)
                    m = combo_mult(combo)
                    ap += 10 * m
                    floor = max(floor, floor_for_ap(ap))
                    in_fin = finale_end is not None and t < finale_end
                    score += round(10 * m * (CFG["finale_mult"] if in_fin else 1))
                    if floor >= 9 and finale_end is None:
                        finale_end = min(CFG["duration"], t + CFG["finale_sec"])
                else:
                    misses += 1
                    misclicks += 1
                    combo = 0
            else:
                new_pending.append((ct, o, res))
        pending = new_pending

        for o in active:
            if o["kind"] == "fog" and not o["clicked"] and rng.random() < p_fog * dt:
                o["clicked"] = True
                foghits += 1
                combo = 0
                ap = max(0.0, ap - CFG["hazard_ap_loss"])
                score = max(0, score - CFG["hazard_score_loss"])
                floor = floor_for_ap(ap)

        t += dt
        if finale_end is not None and t >= finale_end:
            break

    return {
        "score": score, "floor": floor, "hits": hits, "misses": misses,
        "max_combo": max_combo, "ap": round(ap, 1), "dur": round(t, 1),
    }


def pct(sorted_vals, q):
    if not sorted_vals:
        return 0
    i = min(len(sorted_vals) - 1, max(0, int(len(sorted_vals) * q)))
    return sorted_vals[i]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seeds", type=int, default=300)
    args = ap.parse_args()

    print("CLOUD9 CLIMB — balance simulation")
    print("thresholds:", CFG["thresholds"])
    print("spawn rate: %.2f -> %.2f orbs/s   max active: %d" % (
        CFG["rate_start"], CFG["rate_end"], CFG["max_active"]))
    print()
    print("%-38s %8s %8s %8s %8s %9s %9s" % (
        "profile", "medF", "p90F", "reach9", "medAP", "medScore", "p90Score"))
    for name, (a, b, p, pf) in PROFILES.items():
        res = [simulate(s, a, b, p, pf) for s in range(1, args.seeds + 1)]
        floors = sorted(r["floor"] for r in res)
        aps = sorted(r["ap"] for r in res)
        scores = sorted(r["score"] for r in res)
        reach9 = sum(1 for r in res if r["floor"] >= 9) / len(res) * 100
        print("%-38s %8d %8d %7.0f%% %8.1f %9d %9d" % (
            name, pct(floors, 0.5), pct(floors, 0.9), reach9,
            pct(aps, 0.5), pct(scores, 0.5), pct(scores, 0.9)))
    print()
    print("Interpretation: a visitor who can click quickly should still end around")
    print("floor 6-7; Cloud 9 (finale) is a goal worth chasing, not a giveaway.")


if __name__ == "__main__":
    main()
