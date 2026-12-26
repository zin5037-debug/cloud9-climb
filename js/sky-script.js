/*!
 * CLOUD9 CLIMB — js/sky-script.js
 *
 * "Today's sky is the same for everyone."
 * Each local calendar day has one deterministic spawn script built from a
 * seeded PRNG, so every visitor on the booth floor faces the same orb
 * sequence and the daily TOP 9 is a fair comparison. The script depends only
 * on the date key, never on player input.
 */
(function (global) {
  'use strict';

  var CC = global.CC = global.CC || {};
  var U = CC.Util;

  /**
   * Build the spawn script for one day.
   * @param {string} dateKey  "YYYY-MM-DD" (local date)
   * @param {object} [cfg]    defaults to CC.CONFIG
   * @returns {Array<{index:number,t:number,x:number,y:number,sizeJitter:number,lifeJitter:number}>}
   */
  function build(dateKey, cfg) {
    cfg = cfg || CC.CONFIG;
    var duration = cfg.run.durationSec;
    var rng = U.mulberry32(U.dailySeed(dateKey));

    var f = cfg.field;
    var sp = cfg.spawn;
    var minX = f.x + f.margin;
    var maxX = f.x + f.w - f.margin;
    var minY = f.y + f.margin;
    var maxY = f.y + f.h - f.margin;
    var sep2 = sp.minSeparation * sp.minSeparation;

    var slots = [];
    var recent = [];
    var t = 0;
    var index = 0;
    var guard = 0;

    while (guard++ < 5000) {
      var rate = sp.rateStart + (sp.rateEnd - sp.rateStart) * Math.min(1, t / duration);
      var u = 1 - rng();
      if (u < 1e-9) u = 1e-9;
      t += -Math.log(u) / rate;
      if (t >= duration - 1e-4) break;

      /* drop slots that fell out of the separation window */
      while (recent.length && (t - recent[0].t) > sp.separationWindowSec) recent.shift();

      var x = (minX + maxX) / 2;
      var y = (minY + maxY) / 2;
      for (var attempt = 0; attempt < sp.positionTries; attempt++) {
        x = minX + rng() * (maxX - minX);
        y = minY + rng() * (maxY - minY);
        var ok = true;
        for (var k = 0; k < recent.length; k++) {
          var dx = x - recent[k].x;
          var dy = y - recent[k].y;
          if (dx * dx + dy * dy < sep2) { ok = false; break; }
        }
        if (ok) break;
      }

      var slot = {
        index: index++,
        t: t,
        x: x,
        y: y,
        sizeJitter: 1 - cfg.orb.sizeJitter / 2 + rng() * cfg.orb.sizeJitter,
        lifeJitter: 1 - cfg.orb.lifeJitter / 2 + rng() * cfg.orb.lifeJitter
      };
      slots.push(slot);
      recent.push({ t: t, x: x, y: y });
    }

    return slots;
  }

  /* Deterministic hazard assignment: while the player is on floor >= fromFloor,
   * every Nth spawn slot is storm fog instead of an orb. */
  function isHazardSlot(slot, floor, cfg) {
    cfg = cfg || CC.CONFIG;
    var h = cfg.hazard;
    if (floor < h.fromFloor) return false;
    return (slot.index % h.everyNth) === (h.everyNth - 1);
  }

  CC.SkyScript = { build: build, isHazardSlot: isHazardSlot };
})(typeof window !== 'undefined' ? window : globalThis);
