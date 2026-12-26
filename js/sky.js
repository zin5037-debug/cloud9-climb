/*!
 * CLOUD9 CLIMB — js/sky.js
 *
 * The sky IS the progress bar. Five procedural sky phases show how high the
 * player has climbed; reaching floor 9 opens the "Cloud 9" aurora.
 * Everything here is drawn with Canvas 2D primitives — no image assets.
 */
(function (global) {
  'use strict';

  var CC = global.CC = global.CC || {};
  var U = CC.Util;

  var PHASES = [
    { /* 0 */ name: 'FIRST LIGHT', top: [18, 40, 104], mid: [40, 96, 180], bottom: [122, 188, 246],
      accent: [164, 228, 255], glow: 0.34, star: 0.0, cloudAlpha: 0.30, cloud: [255, 255, 255], aurora: 0 },
    { /* 1 */ name: 'CLEAR SKY', top: [16, 84, 184], mid: [70, 146, 232], bottom: [184, 230, 255],
      accent: [255, 240, 170], glow: 0.42, star: 0.0, cloudAlpha: 0.40, cloud: [255, 255, 255], aurora: 0 },
    { /* 2 */ name: 'GOLDEN HOUR', top: [64, 48, 132], mid: [212, 104, 112], bottom: [255, 188, 108],
      accent: [255, 214, 110], glow: 0.50, star: 0.12, cloudAlpha: 0.42, cloud: [255, 228, 206], aurora: 0 },
    { /* 3 */ name: 'STORM DUSK', top: [12, 16, 48], mid: [40, 34, 88], bottom: [86, 68, 128],
      accent: [186, 196, 255], glow: 0.10, star: 0.30, cloudAlpha: 0.55, cloud: [58, 64, 108], aurora: 0 },
    { /* 4 */ name: 'CLOUD 9', top: [6, 4, 28], mid: [34, 22, 96], bottom: [62, 42, 142],
      accent: [126, 255, 216], glow: 0.35, star: 0.92, cloudAlpha: 0.20, cloud: [214, 220, 255], aurora: 1 }
  ];

  function rgba(c, a) {
    return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a + ')';
  }

  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function mixPhase(a, b, t) {
    return {
      name: t < 0.5 ? a.name : b.name,
      top: mix(a.top, b.top, t),
      mid: mix(a.mid, b.mid, t),
      bottom: mix(a.bottom, b.bottom, t),
      accent: mix(a.accent, b.accent, t),
      glow: U.lerp(a.glow, b.glow, t),
      star: U.lerp(a.star, b.star, t),
      cloudAlpha: U.lerp(a.cloudAlpha, b.cloudAlpha, t),
      cloud: mix(a.cloud, b.cloud, t),
      aurora: U.lerp(a.aurora, b.aurora, t)
    };
  }

  function Sky() {
    this.from = 0;
    this.to = 0;
    this.blend = 1;
    this._stars = null;
    this._clouds = null;
  }

  Sky.prototype.reset = function () {
    this.from = 0; this.to = 0; this.blend = 1;
  };

  Sky.prototype.currentPhase = function () {
    return this.blend >= 0.5 ? this.to : this.from;
  };

  Sky.prototype.setPhase = function (phase) {
    phase = U.clamp(phase | 0, 0, PHASES.length - 1);
    if (phase === this.to) return;
    this.from = this.currentPhase();
    this.to = phase;
    this.blend = 0;
  };

  Sky.prototype.setPhaseImmediate = function (phase) {
    phase = U.clamp(phase | 0, 0, PHASES.length - 1);
    this.from = phase;
    this.to = phase;
    this.blend = 1;
  };

  Sky.prototype.update = function (dt) {
    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt / CC.CONFIG.sky.blendSec);
      if (this.blend >= 1) this.from = this.to;
    }
  };

  Sky.prototype.palette = function () {
    if (this.from === this.to || this.blend >= 1) return PHASES[this.to];
    var t = U.easeOutCubic(this.blend);
    return mixPhase(PHASES[this.from], PHASES[this.to], t);
  };

  Sky.prototype._decor = function () {
    if (this._stars) return;
    var W = CC.WIDTH, H = CC.HEIGHT;
    var rng = U.mulberry32(0x51A7C0DE);
    var stars = [];
    for (var i = 0; i < CC.CONFIG.sky.starCount; i++) {
      stars.push({
        x: rng() * W,
        y: rng() * H * 0.78,
        r: 0.8 + rng() * 2.2,
        p: rng() * Math.PI * 2,
        s: 0.6 + rng() * 1.8
      });
    }
    var clouds = [];
    for (var j = 0; j < CC.CONFIG.sky.cloudCount; j++) {
      var puffs = [];
      var n = 5 + Math.floor(rng() * 3);
      for (var k = 0; k < n; k++) {
        puffs.push({
          dx: (k - (n - 1) / 2) * 38 + (rng() - 0.5) * 20,
          dy: (rng() - 0.5) * 26,
          r: 28 + rng() * 30
        });
      }
      clouds.push({
        x: rng() * (W + 700) - 350,
        y: 180 + rng() * 640,
        scale: 0.8 + rng() * 1.1,
        speed: 5 + rng() * 11,
        alpha: 0.7 + rng() * 0.5,
        puffs: puffs
      });
    }
    this._stars = stars;
    this._clouds = clouds;
  };

  Sky.prototype.draw = function (ctx, W, H, tSec) {
    this._decor();
    var p = this.palette();

    /* 1. gradient */
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgba(p.top, 1));
    g.addColorStop(0.56, rgba(p.mid, 1));
    g.addColorStop(1, rgba(p.bottom, 1));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    /* 2. low sun glow */
    var gx = W * 0.74, gy = H * 0.32;
    var sun = ctx.createRadialGradient(gx, gy, 12, gx, gy, 560);
    sun.addColorStop(0, rgba(p.accent, 0.52 * p.glow));
    sun.addColorStop(0.35, rgba(p.accent, 0.18 * p.glow));
    sun.addColorStop(1, rgba(p.accent, 0));
    ctx.fillStyle = sun;
    ctx.fillRect(gx - 560, gy - 560, 1120, 1120);

    /* 3. stars */
    if (p.star > 0.01) {
      for (var i = 0; i < this._stars.length; i++) {
        var s = this._stars[i];
        var tw = 0.55 + 0.45 * Math.sin(tSec * s.s + s.p);
        ctx.fillStyle = 'rgba(255,255,255,' + (p.star * tw).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    /* 4. clouds (parallax drift) */
    for (var j = 0; j < this._clouds.length; j++) {
      var c = this._clouds[j];
      var cx = ((c.x + tSec * c.speed) % (W + 700)) - 350;
      ctx.fillStyle = rgba(p.cloud, (p.cloudAlpha * c.alpha).toFixed(3));
      ctx.beginPath();
      for (var k = 0; k < c.puffs.length; k++) {
        var pf = c.puffs[k];
        var px = cx + pf.dx * c.scale;
        var py = c.y + pf.dy * c.scale;
        var pr = pf.r * c.scale;
        ctx.moveTo(px + pr, py);
        ctx.arc(px, py, pr, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    /* 5. aurora (Cloud 9) */
    var aw = U.clamp(p.aurora, 0, 1);
    if (aw > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      var cols = [[70, 240, 200], [140, 110, 255], [255, 120, 220]];
      for (var r = 0; r < 3; r++) {
        var lg = ctx.createLinearGradient(0, 0, W, 0);
        lg.addColorStop(0, rgba(cols[r], 0));
        lg.addColorStop(0.3, rgba(cols[r], 1));
        lg.addColorStop(0.7, rgba(cols[(r + 1) % 3], 1));
        lg.addColorStop(1, rgba(cols[r], 0));
        ctx.strokeStyle = lg;
        ctx.globalAlpha = 0.2 * aw;
        ctx.lineWidth = 112 - r * 26;
        ctx.beginPath();
        for (var x = -40; x <= W + 40; x += 24) {
          var y = 196 + r * 96 +
            Math.sin(x * 0.0032 + tSec * (0.5 + r * 0.17) + r * 1.7) * 64 +
            Math.sin(x * 0.0011 - tSec * 0.3) * 38;
          if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    /* 6. gentle storm flicker (well under 3 Hz — WCAG photosensitivity safe) */
    var stormW = (this.to === 3 ? this.blend : 0) + (this.from === 3 ? 1 - this.blend : 0);
    if (stormW > 0.05) {
      var fl = Math.max(0, Math.sin(tSec * 1.7 + 0.4) * Math.sin(tSec * 3.3));
      if (fl > 0.93) {
        var a = (fl - 0.93) * 1.6 * stormW;
        ctx.fillStyle = 'rgba(225,230,255,' + Math.min(0.2, a).toFixed(3) + ')';
        ctx.fillRect(0, 0, W, H);
      }
    }
  };

  Sky.PHASES = PHASES;
  CC.Sky = Sky;
})(typeof window !== 'undefined' ? window : globalThis);
