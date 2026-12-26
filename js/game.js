/*!
 * CLOUD9 CLIMB — js/game.js
 *
 * Core game: state machine, 60-second run loop, hit-test, HUD and effects.
 *
 * States: TITLE -> COUNTDOWN -> PLAYING -> RESULT -> LEADERBOARD -> TITLE
 *         (kiosk) TITLE -> DEMO (attract bot) -> TITLE
 */
(function (global) {
  'use strict';

  var CC = global.CC = global.CC || {};
  var U = CC.Util;
  var C = CC.CONFIG;

  var STATE = {
    BOOT: 'BOOT',
    TITLE: 'TITLE',
    COUNTDOWN: 'COUNTDOWN',
    PLAYING: 'PLAYING',
    RESULT: 'RESULT',
    LEADERBOARD: 'LEADERBOARD',
    DEMO: 'DEMO'
  };

  var FONT_UI = '"Segoe UI", "Liberation Sans", system-ui, -apple-system, "Helvetica Neue", Arial, "Noto Sans CJK KR", sans-serif';
  var FONT_MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';

  function rgba(c, a) {
    return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + a + ')';
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function Game(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = opts || {};
    this.kiosk = !!this.opts.kiosk;
    this.debug = !!this.opts.debug;
    this.reduceMotion = !!(global.matchMedia &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches);

    this.sky = new CC.Sky();
    this.audio = CC.Audio;

    this.state = STATE.BOOT;
    this.stateSince = 0;
    this.lastNow = 0;
    this.dt = 0.016;
    this.fps = 60;

    this.pointer = { x: 0, y: 0, inside: false };
    this.lastInputAt = 0;
    this.onStateChange = null;

    this.resetRun();
    this.dateKey = U.dailyKey(new Date());
  }

  Game.STATE = STATE;

  /* ------------------------------------------------------------------ */
  /* clock helpers                                                       */
  /* ------------------------------------------------------------------ */

  Game.prototype.now = function () {
    if (typeof performance !== 'undefined' && performance.now) return performance.now();
    return Date.now();
  };

  Game.prototype.setState = function (name, now) {
    this.state = name;
    this.stateSince = now || this.now();
    if (typeof this.onStateChange === 'function') this.onStateChange(name, this);
  };

  Game.prototype.markInput = function (now) {
    this.lastInputAt = now || this.now();
  };

  /* ------------------------------------------------------------------ */
  /* run lifecycle                                                       */
  /* ------------------------------------------------------------------ */

  Game.prototype.resetRun = function () {
    this.score = 0;
    this.altitude = 0;
    this.floor = 1;
    this.combo = 0;
    this.maxCombo = 0;
    this.hits = 0;
    this.escaped = 0;
    this.misclicks = 0;
    this.fogHits = 0;
    this.bestReactionMs = 0;
    this.reactionSum = 0;
    this.reactionCount = 0;

    this.active = [];
    this.particles = [];
    this.floats = [];
    this.rings = [];
    this.slots = [];
    this.nextSlot = 0;

    this.finaleStartMs = null;
    this.finaleEndMs = null;
    this.banner = null;
    this.shake = 0;

    this.playStartMs = 0;
    this.runEndMs = 0;
    this.elapsed = 0;
    this.countdownEndsAt = 0;
    this.lastCountdownLabel = null;
    this.lastTickSec = -1;
    this.demo = false;
    this.result = null;
    this.lastEntry = null;
  };

  Game.prototype.enterTitle = function (now) {
    now = now || this.now();
    this.resetRun();
    this.sky.setPhaseImmediate(0);
    this.markInput(now);
    this.setState(STATE.TITLE, now);
  };

  Game.prototype.startCountdown = function (now) {
    now = now || this.now();
    this.resetRun();
    this.dateKey = U.dailyKey(new Date());
    this.slots = CC.SkyScript.build(this.dateKey);
    this.sky.setPhaseImmediate(0);
    this.countdownEndsAt = now + C.run.countdownSec * 1000;
    this.markInput(now);
    this.setState(STATE.COUNTDOWN, now);
  };

  Game.prototype.beginPlay = function (now) {
    this.playStartMs = now;
    this.runEndMs = now + C.run.durationSec * 1000;
    this.elapsed = 0;
    this.markInput(now);
    this.setState(STATE.PLAYING, now);
  };

  Game.prototype.startDemo = function (now) {
    this.resetRun();
    this.dateKey = U.dailyKey(new Date());
    this.slots = CC.SkyScript.build(this.dateKey);
    this.sky.setPhaseImmediate(0);
    this.demo = true;
    this.playStartMs = now;
    this.runEndMs = now + C.run.durationSec * 1000;
    this.setState(STATE.DEMO, now);
  };

  Game.prototype.finishRun = function (now, reason) {
    if (this.demo) { this.enterTitle(now); return; }
    var misses = this.escaped + this.misclicks + this.fogHits;
    var attempts = this.hits + misses;
    var accuracy = attempts > 0 ? this.hits / attempts : 0;
    this.result = {
      score: this.score,
      floor: this.floor,
      accuracy: accuracy,
      hits: this.hits,
      misses: misses,
      escaped: this.escaped,
      misclicks: this.misclicks,
      fogHits: this.fogHits,
      maxCombo: this.maxCombo,
      fastestMs: this.reactionCount ? Math.round(this.bestReactionMs) : 0,
      avgMs: this.reactionCount ? Math.round(this.reactionSum / this.reactionCount) : 0,
      reachedCloud9: this.finaleStartMs !== null,
      reason: reason,
      durationSec: Math.round(this.elapsed * 10) / 10,
      dateKey: this.dateKey
    };
    this.audio.timeUp();
    this.markInput(now);
    this.setState(STATE.RESULT, now);
  };

  /* UI calls this with the 3-letter initials chosen on the result screen. */
  Game.prototype.submitScore = function (initials) {
    if (!U.initialsValid(initials) || !this.result) return null;
    var payload = {
      initials: initials,
      score: this.result.score,
      accuracy: this.result.accuracy,
      fastestMs: this.result.fastestMs,
      floor: this.result.floor,
      maxCombo: this.result.maxCombo,
      hits: this.result.hits,
      misses: this.result.misses
    };
    var res = CC.Storage.addEntry(payload);
    if (res) {
      this.lastEntry = res;
      CC.Storage.setLastInitials(initials);
      this.markInput(this.now());
      this.setState(STATE.LEADERBOARD, this.now());
    }
    return res;
  };

  Game.prototype.playAgain = function () {
    this.audio.unlock();
    this.startCountdown(this.now());
  };

  /* ------------------------------------------------------------------ */
  /* timing accessors used by the DOM UI                                 */
  /* ------------------------------------------------------------------ */

  Game.prototype.getCountdownLabel = function (now) {
    var remain = this.countdownEndsAt - now;
    if (remain <= 0) return 'GO!';
    var per = (C.run.countdownSec * 1000) / 4;   // 600 ms per step
    var elapsedC = C.run.countdownSec * 1000 - remain;
    var idx = U.clamp(Math.floor(elapsedC / per), 0, 3);
    return ['3', '2', '1', 'GO!'][idx];
  };

  Game.prototype.getRunEndMs = function () {
    if (this.finaleStartMs !== null) return Math.min(this.runEndMs, this.finaleEndMs);
    return this.runEndMs;
  };

  Game.prototype.getRemainingMs = function (now) {
    return Math.max(0, this.getRunEndMs() - now);
  };

  Game.prototype.inFinale = function (now) {
    return this.finaleStartMs !== null && now < this.finaleEndMs;
  };

  /* ------------------------------------------------------------------ */
  /* frame loop                                                          */
  /* ------------------------------------------------------------------ */

  Game.prototype.tick = function (now) {
    var dt = this.lastNow ? (now - this.lastNow) / 1000 : 0.016;
    if (dt < 0) dt = 0;
    if (dt > 0.05) dt = 0.05;               // clamp: no time jumps after tab sleep
    this.lastNow = now;
    this.dt = dt;
    if (dt > 0) {
      var instFps = 1 / dt;
      this.fps = this.fps * 0.95 + instFps * 0.05;
    }

    this.sky.update(dt);

    switch (this.state) {
      case STATE.COUNTDOWN: {
        var label = this.getCountdownLabel(now);
        if (label !== this.lastCountdownLabel) {
          this.lastCountdownLabel = label;
          this.audio.countdown(label);
        }
        if (now >= this.countdownEndsAt) this.beginPlay(now);
        break;
      }
      case STATE.PLAYING:
      case STATE.DEMO:
        this.updatePlay(now);
        break;
      case STATE.TITLE:
        if (this.kiosk && now - this.lastInputAt >= C.run.kioskDemoIdleSec * 1000) {
          this.startDemo(now);
        }
        break;
      case STATE.RESULT:
        if (this.kiosk && now - this.lastInputAt >= C.run.kioskResultIdleSec * 1000) {
          this.enterTitle(now);
        }
        break;
      case STATE.LEADERBOARD:
        if (this.kiosk && now - this.lastInputAt >= C.run.kioskLeaderboardIdleSec * 1000) {
          this.enterTitle(now);
        }
        break;
      default:
        break;
    }

    this.updateFx(dt, now);
  };

  Game.prototype.updatePlay = function (now) {
    var elapsed = (now - this.playStartMs) / 1000;
    this.elapsed = elapsed;

    /* end: 60 s elapsed, or the Cloud 9 finale window is over */
    if (now >= this.runEndMs || (this.finaleStartMs !== null && now >= this.finaleEndMs)) {
      this.finishRun(now, this.finaleStartMs !== null ? 'finale' : 'timeup');
      return;
    }

    /* spawn due slots from today's deterministic sky script */
    while (this.nextSlot < this.slots.length && this.slots[this.nextSlot].t <= elapsed) {
      this.spawnSlot(this.slots[this.nextSlot], now);
      this.nextSlot++;
    }

    /* orbs that timed out become misses and break the combo */
    for (var i = this.active.length - 1; i >= 0; i--) {
      var o = this.active[i];
      if (!o.dead && now >= o.expireMs) {
        o.dead = true;
        if (o.kind === 'orb') this.onOrbEscaped(o, now);
      }
    }
    if (this.active.length) {
      this.active = this.active.filter(function (o) { return !o.dead; });
    }

    /* demo: the attract-mode bot plays instead of a person */
    if (this.demo) this.updateBot(now);

    /* final 5-second countdown ticks */
    if (!this.demo && elapsed > C.run.durationSec - 5) {
      var sec = Math.ceil(C.run.durationSec - elapsed);
      if (sec > 0 && sec !== this.lastTickSec) {
        this.lastTickSec = sec;
        this.audio.tick();
      }
    }
  };

  Game.prototype.spawnSlot = function (slot, now) {
    if (this.active.length >= C.spawn.maxActiveOrbs) return;

    var isFog = this.finaleStartMs === null && CC.SkyScript.isHazardSlot(slot, this.floor);
    var kind = isFog ? 'fog' : 'orb';
    var r = C.orb.radiusByFloor[this.floor - 1] * slot.sizeJitter;
    var life = (isFog ? C.hazard.lifeSec : C.orb.lifeByFloor[this.floor - 1]) * slot.lifeJitter;

    var o = {
      slot: slot,
      x: slot.x,
      y: slot.y,
      r: r,
      kind: kind,
      spawnMs: now,
      expireMs: now + life * 1000,
      dead: false,
      phase: (slot.index * 1.7) % 6.283
    };

    if (this.demo) {
      o.botWillHit = Math.random() < 0.93;
      o.botClickMs = now + 320 + Math.random() * 420;
    }

    this.active.push(o);
  };

  /* ------------------------------------------------------------------ */
  /* pointer input                                                       */
  /* ------------------------------------------------------------------ */

  Game.prototype.setPointer = function (x, y, inside) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.inside = !!inside;
  };

  Game.prototype.handlePointer = function (x, y, now) {
    now = now || this.now();
    this.markInput(now);

    if (this.state === STATE.TITLE || this.state === STATE.DEMO) {
      this.audio.unlock();
      this.startCountdown(now);
      return;
    }
    if (this.state === STATE.PLAYING && !this.demo) {
      this.hitTest(x, y, now);
    }
  };

  Game.prototype.hitTest = function (x, y, now) {
    var target = null;
    for (var i = this.active.length - 1; i >= 0; i--) {
      var o = this.active[i];
      if (o.dead) continue;
      var dx = x - o.x;
      var dy = y - o.y;
      var rr = o.r + C.orb.hitSlop;
      if (dx * dx + dy * dy <= rr * rr) { target = o; break; }
    }

    if (!target) { this.onEmptyClick(x, y, now); return; }
    if (target.kind === 'orb') this.onOrbHit(target, now);
    else this.onFogHit(target, now);
  };

  Game.prototype.onOrbHit = function (o, now) {
    if (o.dead) return;
    o.dead = true;

    this.combo += 1;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.hits += 1;

    var mult = U.comboMult(this.combo);
    var inFinale = this.inFinale(now);
    var pts = U.hitScore(this.combo, inFinale);
    this.score += pts;
    this.altitude += U.altitudeGain(this.combo);

    var rt = Math.max(0, now - o.spawnMs);
    this.reactionSum += rt;
    this.reactionCount += 1;
    if (!this.bestReactionMs || rt < this.bestReactionMs) this.bestReactionMs = rt;

    var accent = this.sky.palette().accent;
    this.addBurst(o.x, o.y, o.r, accent, now);
    this.floats.push({
      x: o.x, y: o.y - o.r * 0.35, text: '+' + pts, sub: '×' + mult.toFixed(2),
      born: now, until: now + 700, tone: inFinale ? 'gold' : 'bright'
    });
    this.audio.hit(this.combo);

    var nf = U.floorForAp(this.altitude);
    if (nf > this.floor) this.raiseFloor(nf, now);
  };

  Game.prototype.raiseFloor = function (floor, now) {
    this.floor = floor;
    this.sky.setPhase(C.sky.phaseByFloor[floor - 1]);

    if (floor >= C.altitude.maxFloor && this.finaleStartMs === null) {
      this.finaleStartMs = now;
      this.finaleEndMs = Math.min(this.runEndMs, now + C.run.finaleSec * 1000);
      this.banner = {
        title: 'CLOUD 9', sub: "SKY'S THE LIMIT · FINALE ×2",
        born: now, until: now + 2600, big: true
      };
      this.audio.finale();
    } else {
      this.banner = {
        title: 'FLOOR ' + floor, sub: CC.FLOOR_NAMES[floor - 1],
        born: now, until: now + 1700, big: false
      };
      this.audio.floorUp(floor);
    }
  };

  Game.prototype.onFogHit = function (o, now) {
    if (o.dead) return;
    o.dead = true;

    this.fogHits += 1;
    this.combo = 0;
    this.altitude = Math.max(0, this.altitude - C.hazard.apLoss);
    this.score = Math.max(0, this.score - C.hazard.scoreLoss);

    var nf = U.floorForAp(this.altitude);
    if (this.finaleStartMs !== null) nf = C.altitude.maxFloor; // Cloud 9 is locked once reached
    if (nf < this.floor) {
      this.floor = nf;
      this.sky.setPhase(C.sky.phaseByFloor[nf - 1]);
      this.banner = {
        title: 'STORM HIT', sub: 'FLOOR ' + nf + ' · COMBO LOST',
        born: now, until: now + 1400, big: false, bad: true
      };
    } else {
      this.banner = {
        title: 'STORM HIT', sub: '−' + C.hazard.scoreLoss + ' POINTS · COMBO LOST',
        born: now, until: now + 1200, big: false, bad: true
      };
    }

    this.shake = this.reduceMotion ? 0 : 1;
    this.floats.push({
      x: o.x, y: o.y, text: '−' + C.hazard.scoreLoss, sub: 'FOG',
      born: now, until: now + 800, tone: 'bad'
    });
    this.audio.hazard();
  };

  Game.prototype.onEmptyClick = function (x, y, now) {
    this.misclicks += 1;
    this.combo = 0;
    this.floats.push({ x: x, y: y, text: 'MISS', sub: '', born: now, until: now + 550, tone: 'dim' });
    this.audio.miss();
  };

  Game.prototype.onOrbEscaped = function (o, now) {
    this.combo = 0;
    this.escaped += 1;
    if (!this.demo) {
      this.floats.push({ x: o.x, y: o.y, text: 'MISSED', sub: '', born: now, until: now + 600, tone: 'dim' });
    }
  };

  Game.prototype.updateBot = function (now) {
    var pick = null;
    for (var i = 0; i < this.active.length; i++) {
      var o = this.active[i];
      if (o.dead || o.kind !== 'orb' || !o.botWillHit) continue;
      if (now >= o.botClickMs && now < o.expireMs) {
        if (!pick || o.expireMs < pick.expireMs) pick = o;
      }
    }
    if (pick) this.onOrbHit(pick, now);
  };

  /* ------------------------------------------------------------------ */
  /* effects                                                             */
  /* ------------------------------------------------------------------ */

  Game.prototype.addBurst = function (x, y, r, color, now) {
    var n = this.reduceMotion ? 4 : 16;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 180 + Math.random() * 420;
      this.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 80,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 3 + Math.random() * 5,
        color: color
      });
    }
    if (this.particles.length > 420) this.particles.splice(0, this.particles.length - 420);
    this.rings.push({ x: x, y: y, r0: r * 0.55, r1: r * 1.75, born: now, until: now + 340, color: color });
  };

  Game.prototype.updateFx = function (dt, now) {
    var i;
    for (i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
      p.vx *= (1 - 1.2 * dt);
    }
    if (this.floats.length) {
      this.floats = this.floats.filter(function (f) { return f.until > now; });
    }
    if (this.rings.length) {
      this.rings = this.rings.filter(function (r) { return r.until > now; });
    }
    if (this.banner && now >= this.banner.until) this.banner = null;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.4);
  };

  /* ------------------------------------------------------------------ */
  /* rendering                                                           */
  /* ------------------------------------------------------------------ */

  Game.prototype.render = function (now) {
    var ctx = this.ctx;
    var W = CC.WIDTH;
    var H = CC.HEIGHT;

    ctx.save();
    if (this.shake > 0.01 && !this.reduceMotion) {
      var sh = this.shake * 14;
      ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    }

    this.sky.draw(ctx, W, H, now / 1000);

    if (this.state === STATE.PLAYING || this.state === STATE.DEMO) {
      this.drawOrbs(ctx, now);
      this.drawFx(ctx, now);
      this.drawHud(ctx, now);
      this.drawBanner(ctx, now);
      if (this.state === STATE.DEMO) this.drawDemoRibbon(ctx, now);
    }

    if (this.kiosk && (this.state === STATE.TITLE || this.state === STATE.PLAYING || this.state === STATE.DEMO)) {
      this.drawReticle(ctx);
    }
    if (this.debug) this.drawDebug(ctx, now);

    ctx.restore();
  };

  Game.prototype.drawOrbs = function (ctx, now) {
    for (var i = 0; i < this.active.length; i++) {
      var o = this.active[i];
      if (o.kind === 'orb') this.drawOrb(ctx, o, now);
      else this.drawFog(ctx, o, now);
    }
  };

  Game.prototype.drawOrb = function (ctx, o, now) {
    var acc = this.sky.palette().accent;
    var span = Math.max(1, o.expireMs - o.spawnMs);
    var remain = U.clamp((o.expireMs - now) / span, 0, 1);
    var pulse = 1 + 0.05 * Math.sin((now / 1000) * 6.5 + o.phase);
    var r = o.r * pulse;
    var x = o.x, y = o.y;

    ctx.save();

    /* soft glow */
    var glow = ctx.createRadialGradient(x, y, r * 0.1, x, y, r * 1.7);
    glow.addColorStop(0, 'rgba(255,255,255,0.95)');
    glow.addColorStop(0.42, rgba(acc, 0.8));
    glow.addColorStop(1, rgba(acc, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.7, 0, Math.PI * 2);
    ctx.fill();

    /* solid orb */
    var body = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.08, x, y, r);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.55, rgba(acc, 0.92));
    body.addColorStop(1, rgba(acc, 0.58));
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    /* shape cue (color-independent): small 4-point sparkle */
    ctx.fillStyle = 'rgba(20,30,70,0.72)';
    ctx.beginPath();
    var s = r * 0.34;
    ctx.moveTo(x, y - s);
    ctx.lineTo(x + s * 0.28, y - s * 0.28);
    ctx.lineTo(x + s, y);
    ctx.lineTo(x + s * 0.28, y + s * 0.28);
    ctx.lineTo(x, y + s);
    ctx.lineTo(x - s * 0.28, y + s * 0.28);
    ctx.lineTo(x - s, y);
    ctx.lineTo(x - s * 0.28, y - s * 0.28);
    ctx.closePath();
    ctx.fill();

    /* life ring: shrinks as the orb is about to fade */
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.45 + 0.45 * remain).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(x, y, r + 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remain);
    ctx.stroke();

    ctx.restore();
  };

  Game.prototype.drawFog = function (ctx, o, now) {
    var span = Math.max(1, o.expireMs - o.spawnMs);
    var remain = U.clamp((o.expireMs - now) / span, 0, 1);
    var rot = (now / 1000) * 0.35 + o.phase;
    var r = o.r;

    ctx.save();
    ctx.translate(o.x, o.y);

    /* jagged storm cloud (shape cue differs from round orbs) */
    ctx.save();
    ctx.rotate(rot);
    ctx.beginPath();
    for (var i = 0; i < 16; i++) {
      var a = (i / 16) * Math.PI * 2;
      var rr = (i % 2 === 0) ? r * 1.08 : r * 0.64;
      var px = Math.cos(a) * rr;
      var py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(16,20,44,0.88)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(190,198,255,0.78)';
    ctx.stroke();
    ctx.restore();

    /* lightning bolt glyph */
    ctx.beginPath();
    ctx.moveTo(-r * 0.12, -r * 0.58);
    ctx.lineTo(r * 0.24, -r * 0.08);
    ctx.lineTo(r * 0.04, -r * 0.05);
    ctx.lineTo(r * 0.18, r * 0.58);
    ctx.lineTo(-r * 0.24, r * 0.02);
    ctx.lineTo(-r * 0.03, r * 0.0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,214,102,0.96)';
    ctx.fill();

    /* danger ring */
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(255,96,120,' + (0.35 + 0.45 * remain).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remain);
    ctx.stroke();

    ctx.restore();
  };

  Game.prototype.drawFx = function (ctx, now) {
    var i;
    for (i = 0; i < this.rings.length; i++) {
      var rg = this.rings[i];
      var k = 1 - (rg.until - now) / Math.max(1, rg.until - rg.born);
      var rr = U.lerp(rg.r0, rg.r1, U.easeOutCubic(k));
      ctx.strokeStyle = rgba(rg.color, (1 - k) * 0.8);
      ctx.lineWidth = 8 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rr, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      ctx.fillStyle = rgba(p.color, U.clamp(p.life / 0.6, 0, 1));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * U.clamp(p.life / 0.6, 0.2, 1), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    for (i = 0; i < this.floats.length; i++) {
      var f = this.floats[i];
      var span = Math.max(1, f.until - f.born);
      var kk = U.clamp((f.until - now) / span, 0, 1);   // 1 -> 0
      var rise = (1 - kk) * 52;
      var alpha = Math.min(1, kk / 0.35);
      var col = f.tone === 'bad' ? '255,110,130' :
                f.tone === 'gold' ? '255,224,120' :
                f.tone === 'dim' ? '210,220,240' : '255,255,255';
      ctx.fillStyle = 'rgba(' + col + ',' + (alpha * 0.95).toFixed(3) + ')';
      ctx.font = '800 44px ' + FONT_MONO;
      ctx.fillText(f.text, f.x, f.y - rise);
      if (f.sub) {
        ctx.font = '700 26px ' + FONT_MONO;
        ctx.fillText(f.sub, f.x, f.y - rise + 28);
      }
    }
  };

  Game.prototype.drawHud = function (ctx, now) {
    var W = CC.WIDTH;
    var H = CC.HEIGHT;

    /* top gradient band for legibility */
    var band = ctx.createLinearGradient(0, 0, 0, 150);
    band.addColorStop(0, 'rgba(4,8,24,0.62)');
    band.addColorStop(1, 'rgba(4,8,24,0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, W, 150);

    ctx.textBaseline = 'alphabetic';

    /* --- left: score + combo --- */
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = '600 22px ' + FONT_UI;
    ctx.fillText('SCORE', 64, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 66px ' + FONT_MONO;
    ctx.fillText(U.fmtScore(this.score), 64, 112);

    if (this.combo > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = '600 22px ' + FONT_UI;
      ctx.fillText('COMBO', 400, 44);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 52px ' + FONT_MONO;
      ctx.fillText(String(this.combo), 400, 104);
      ctx.fillStyle = rgba(this.sky.palette().accent, 0.98);
      ctx.font = '800 36px ' + FONT_MONO;
      ctx.fillText('×' + U.comboMult(this.combo).toFixed(2), 400 + 70 + String(this.combo).length * 28, 100);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.30)';
      ctx.font = '600 22px ' + FONT_UI;
      ctx.fillText('COMBO —', 400, 44);
    }

    /* --- center: timer --- */
    var remainMs = this.getRemainingMs(now);
    var remainSec = remainMs / 1000;
    var isFinale = this.finaleStartMs !== null;
    var urgent = !isFinale && remainSec <= 10;

    ctx.textAlign = 'center';
    ctx.fillStyle = isFinale ? rgba(this.sky.palette().accent, 0.95) : 'rgba(255,255,255,0.62)';
    ctx.font = '700 24px ' + FONT_UI;
    ctx.fillText(isFinale ? 'FINALE ×2' : 'TIME LEFT', W / 2, 44);

    var pulse = urgent ? 1 + 0.04 * Math.sin((now / 1000) * 10) : 1;
    ctx.save();
    ctx.translate(W / 2, 112);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = isFinale ? rgba(this.sky.palette().accent, 1) :
                    (remainSec <= 10 ? '#ffd166' : '#ffffff');
    ctx.font = '800 84px ' + FONT_MONO;
    ctx.fillText(U.fmtClock(remainSec), 0, 0);
    ctx.restore();

    /* --- right: floor + progress --- */
    var bx = W - 64 - 420;
    var accent = this.sky.palette().accent;

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.font = '600 22px ' + FONT_UI;
    ctx.fillText('FLOOR', bx, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 50px ' + FONT_MONO;
    ctx.fillText(this.floor + ' / ' + C.altitude.maxFloor, bx, 98);

    ctx.textAlign = 'right';
    ctx.fillStyle = rgba(accent, 0.95);
    ctx.font = '700 22px ' + FONT_UI;
    ctx.fillText(CC.FLOOR_NAMES[this.floor - 1], W - 64, 96);

    /* progress bar */
    var prog = U.floorProgress(this.altitude, this.floor);
    roundRect(ctx, bx, 112, 420, 14, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fill();
    if (prog > 0) {
      roundRect(ctx, bx, 112, Math.max(14, 420 * prog), 14, 7);
      ctx.fillStyle = rgba(accent, 0.95);
      ctx.fill();
    }
    /* tick marks every floor */
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (var t = 1; t < 9; t++) {
      var tx = bx + (420 * t) / 9;
      ctx.fillRect(tx - 1, 131, 2, 7);
    }

    /* --- first-seconds hint --- */
    if (!this.demo && this.elapsed < 6) {
      var ha = this.elapsed < 4.5 ? 1 : Math.max(0, 1 - (this.elapsed - 4.5) / 1.5);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,' + (0.72 * ha).toFixed(3) + ')';
      ctx.font = '600 28px ' + FONT_UI;
      ctx.fillText('Click the glowing sky orbs  ·  avoid the storm fog', W / 2, H - 34);
    }
  };

  Game.prototype.drawBanner = function (ctx, now) {
    var b = this.banner;
    if (!b) return;
    var W = CC.WIDTH;
    var total = Math.max(1, b.until - b.born);
    var k = U.clamp((now - b.born) / total, 0, 1);
    var alpha = k < 0.12 ? k / 0.12 : (k > 0.78 ? (1 - k) / 0.22 : 1);
    var scale = k < 0.22 ? 0.82 + 0.18 * U.easeOutCubic(k / 0.22) : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';

    var cx = W / 2;
    var cy = 330;
    var accent = b.bad ? [255, 120, 140] : this.sky.palette().accent;

    /* glow behind text */
    var g = ctx.createRadialGradient(cx, cy - 30, 10, cx, cy - 30, b.big ? 640 : 460);
    g.addColorStop(0, rgba(accent, 0.3));
    g.addColorStop(1, rgba(accent, 0));
    ctx.fillStyle = g;
    ctx.fillRect(cx - 700, cy - 380, 1400, 620);

    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.font = '900 ' + (b.big ? 128 : 96) + 'px ' + FONT_UI;
    ctx.fillStyle = 'rgba(255,255,255,0.98)';
    ctx.fillText(b.title, 0, 0);
    ctx.font = '800 ' + (b.big ? 48 : 40) + 'px ' + FONT_UI;
    ctx.fillStyle = rgba(accent, 0.98);
    ctx.fillText(b.sub, 0, b.big ? 74 : 62);
    ctx.restore();
  };

  Game.prototype.drawDemoRibbon = function (ctx, now) {
    var W = CC.WIDTH;
    var H = CC.HEIGHT;
    var a = 0.72 + 0.28 * Math.sin((now / 1000) * 3);
    ctx.save();
    ctx.textAlign = 'center';
    roundRect(ctx, W / 2 - 330, H - 104, 660, 56, 28);
    ctx.fillStyle = 'rgba(4,8,24,0.62)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
    ctx.font = '700 26px ' + FONT_UI;
    ctx.fillText('LIVE DEMO  ·  CLICK ANYWHERE TO PLAY', W / 2, H - 68);
    ctx.restore();
  };

  Game.prototype.drawReticle = function (ctx) {
    if (!this.pointer.inside) return;
    var x = this.pointer.x, y = this.pointer.y;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 32, y); ctx.lineTo(x - 9, y);
    ctx.moveTo(x + 9, y); ctx.lineTo(x + 32, y);
    ctx.moveTo(x, y - 32); ctx.lineTo(x, y - 9);
    ctx.moveTo(x, y + 9); ctx.lineTo(x, y + 32);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  Game.prototype.drawDebug = function (ctx, now) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = '600 20px ' + FONT_MONO;
    var lines = [
      'state ' + this.state + (this.demo ? ' (demo)' : ''),
      'fps ' + this.fps.toFixed(0),
      'slots ' + this.nextSlot + '/' + this.slots.length + '  active ' + this.active.length,
      'score ' + this.score + '  ap ' + Math.round(this.altitude) + '  floor ' + this.floor,
      'combo ' + this.combo + ' ×' + U.comboMult(this.combo).toFixed(2),
      'hits ' + this.hits + ' esc ' + this.escaped + ' mis ' + this.misclicks + ' fog ' + this.fogHits,
      'elapsed ' + this.elapsed.toFixed(2) + 's'
    ];
    for (var i = 0; i < lines.length; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(W_LEFT(), 150 + i * 26 - 18, 420, 24);
      ctx.fillStyle = '#9dffb0';
      ctx.fillText(lines[i], W_LEFT() + 6, 150 + i * 26);
    }
    ctx.restore();
    function W_LEFT() { return 8; }
  };

  CC.Game = Game;
})(typeof window !== 'undefined' ? window : globalThis);
