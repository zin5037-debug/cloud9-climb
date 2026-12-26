/*!
 * CLOUD9 CLIMB — js/util.js
 * Pure helpers: math, seeded RNG, formatting, scoring rules.
 * No DOM access, so the same file is loaded by tests/tests.html.
 */
(function (global) {
  'use strict';

  var CC = global.CC = global.CC || {};

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function easeInOutQuad(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  /* xmur3-style string hash -> uint32 (seed material) */
  function hashString(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  }

  /* mulberry32: tiny deterministic PRNG -> function returning [0,1) */
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* local calendar date -> "YYYY-MM-DD" (the leaderboard resets at local midnight) */
  function dailyKey(date) {
    date = date || new Date();
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function dailySeed(dateKey) {
    return hashString('c9climb:v1:' + dateKey);
  }

  /* ---- scoring rules (pure, unit tested) ---- */

  function comboMult(combo, cfg) {
    cfg = cfg || CC.CONFIG.orb;
    var cap = Math.min(Math.max(0, combo), cfg.comboCap);
    return 1 + Math.floor(cap / cfg.comboStep) * cfg.comboStepBonus;
  }

  function hitScore(combo, inFinale, cfg, runCfg) {
    cfg = cfg || CC.CONFIG.orb;
    runCfg = runCfg || CC.CONFIG.run;
    var base = cfg.hitPoints * comboMult(combo, cfg);
    var m = inFinale ? (cfg.finaleMult || 1) : 1;
    return Math.round(base * m);
  }

  function altitudeGain(combo, cfg) {
    cfg = cfg || CC.CONFIG.orb;
    return cfg.hitPoints * comboMult(combo, cfg);
  }

  function floorForAp(ap, thresholds) {
    var th = thresholds || CC.CONFIG.altitude.thresholds;
    var f = 1;
    for (var i = 0; i < th.length; i++) {
      if (ap >= th[i]) f = i + 1;
    }
    return f;
  }

  /* progress 0..1 toward the next floor (1 when already on the top floor) */
  function floorProgress(ap, floor, thresholds) {
    var th = thresholds || CC.CONFIG.altitude.thresholds;
    if (floor >= th.length) return 1;
    var lo = th[floor - 1];
    var hi = th[floor];
    if (hi <= lo) return 1;
    return clamp((ap - lo) / (hi - lo), 0, 1);
  }

  /* ---- formatting ---- */

  function fmtScore(n) {
    n = Math.round(Number(n) || 0);
    var s = String(Math.abs(n));
    var out = '';
    while (s.length > 3) {
      out = ',' + s.slice(-3) + out;
      s = s.slice(0, -3);
    }
    return (n < 0 ? '-' : '') + s + out;
  }

  function fmtAccuracy(acc) {
    return (clamp(acc, 0, 1) * 100).toFixed(1) + '%';
  }

  function fmtMs(ms) {
    if (!ms || ms < 0) return '—';
    return Math.round(ms) + ' ms';
  }

  /* remaining seconds -> "0:59.8" */
  function fmtClock(sec) {
    sec = Math.max(0, sec);
    var m = Math.floor(sec / 60);
    var s = sec - m * 60;
    var whole = Math.floor(s);
    var tenths = Math.floor((s - whole) * 10 + 1e-6);
    return m + ':' + pad2(whole) + '.' + tenths;
  }

  function fmtShortClock(sec) {
    sec = Math.max(0, sec);
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec - m * 60);
    return m + ':' + pad2(s);
  }

  function ordinal(n) {
    var v = n % 100;
    if (v >= 11 && v <= 13) return n + 'th';
    switch (n % 10) {
      case 1: return n + 'st';
      case 2: return n + 'nd';
      case 3: return n + 'rd';
      default: return n + 'th';
    }
  }

  function initialsValid(s) {
    return typeof s === 'string' && /^[A-Z]{3}$/.test(s);
  }

  function sanitizeInitials(s) {
    s = String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
    return s.length === 3 ? s : null;
  }

  function finiteNumber(v, fallback) {
    return (typeof v === 'number' && isFinite(v)) ? v : fallback;
  }

  CC.Util = {
    clamp: clamp,
    lerp: lerp,
    easeOutCubic: easeOutCubic,
    easeInOutQuad: easeInOutQuad,
    hashString: hashString,
    mulberry32: mulberry32,
    dailyKey: dailyKey,
    dailySeed: dailySeed,
    comboMult: comboMult,
    hitScore: hitScore,
    altitudeGain: altitudeGain,
    floorForAp: floorForAp,
    floorProgress: floorProgress,
    fmtScore: fmtScore,
    fmtAccuracy: fmtAccuracy,
    fmtMs: fmtMs,
    fmtClock: fmtClock,
    fmtShortClock: fmtShortClock,
    ordinal: ordinal,
    initialsValid: initialsValid,
    sanitizeInitials: sanitizeInitials,
    finiteNumber: finiteNumber
  };
})(typeof window !== 'undefined' ? window : globalThis);
