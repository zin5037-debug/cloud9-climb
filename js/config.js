/*!
 * CLOUD9 CLIMB — Flick to the Sky
 * js/config.js — single source of truth for every tuning number.
 *
 * No dependencies, no modules: classic script so the game also runs by
 * double-clicking index.html (file://) with zero build step.
 */
(function (global) {
  'use strict';

  var CC = global.CC = global.CC || {};

  CC.VERSION = '1.0.0';
  CC.WIDTH = 1920;   // logical playfield resolution (16:9)
  CC.HEIGHT = 1080;

  CC.CONFIG = {
    version: '1.0.0',

    /* ---------- run timing (seconds) ---------- */
    run: {
      durationSec: 60,          // one run = 60 seconds
      finaleSec: 10,            // reaching Cloud 9 ends the run after this finale window
      countdownSec: 2.4,        // 3 · 2 · 1 · GO!  (0.6 s each)
      kioskResultIdleSec: 15,   // kiosk: RESULT screen auto-returns to TITLE after idle
      kioskLeaderboardIdleSec: 15,
      kioskDemoIdleSec: 20      // kiosk: TITLE screensaver demo starts after idle
    },

    /* ---------- playable field (logical px, 1920x1080) ---------- */
    field: { x: 80, y: 160, w: 1760, h: 810, margin: 75 },

    /* ---------- spawn schedule ---------- */
    spawn: {
      rateStart: 1.55,           // orbs per second at t = 0
      rateEnd: 3.30,             // orbs per second at t = 60
      maxActiveOrbs: 9,
      minSeparation: 150,        // px between orbs spawned within the window below
      separationWindowSec: 0.9,
      positionTries: 12
    },

    /* ---------- orbs, combo and score ---------- */
    orb: {
      hitPoints: 10,
      hitSlop: 8,                // px of extra forgiveness on click hit-test
      comboStep: 5,              // every 5 consecutive hits adds one combo tier
      comboStepBonus: 0.25,      // +0.25x per tier, capped at comboCap
      comboCap: 20,              // 20+ combo -> 2.0x
      finaleMult: 2,             // score multiplier during the Cloud 9 finale
      // indexed by floor - 1 (floors 1..9)
      lifeByFloor: [2.7, 2.7, 2.45, 2.45, 2.15, 2.15, 1.8, 1.8, 1.45],
      radiusByFloor: [72, 72, 64, 64, 56, 56, 49, 49, 42],
      sizeJitter: 0.16,          // radius = base * (1 - 0.08 .. 1 + 0.08)
      lifeJitter: 0.12           // life   = base * (0.94 .. 1.06)
    },

    /* ---------- altitude (floor) progression ---------- */
    altitude: {
      // cumulative Altitude Points needed to stand on floor 1..9
      // (tuned with tools/balance_sim.py: casual ends ~floor 6, good ~8, expert ~9)
      thresholds: [0, 90, 240, 450, 720, 1000, 1320, 1680, 2000],
      maxFloor: 9
    },

    /* ---------- storm fog hazard ---------- */
    hazard: {
      fromFloor: 7,              // fog only appears from floor 7 upward
      everyNth: 4,               // every 4th spawn slot becomes fog while active
      lifeSec: 2.2,
      apLoss: 120,               // can drop the player a floor
      scoreLoss: 80
    },

    /* ---------- sky phases ---------- */
    sky: {
      // floor -> sky phase index (0..4), see js/sky.js
      phaseByFloor: [0, 0, 1, 1, 2, 2, 3, 3, 4],
      blendSec: 1.2,
      starCount: 150,
      cloudCount: 9
    },

    /* ---------- local storage ---------- */
    storage: {
      boardKey: 'c9climb.board.v1',
      lastInitialsKey: 'c9climb.lastInitials.v1',
      mutedKey: 'c9climb.muted.v1',
      schema: 1,
      maxEntries: 300,
      topN: 9
    },

    /* ---------- audio ---------- */
    audio: { masterGain: 0.5 }
  };

  /* floor -> friendly sky name (shown in the floor-up banner) */
  CC.FLOOR_NAMES = [
    'FIRST LIGHT', 'FIRST LIGHT',
    'CLEAR SKY', 'CLEAR SKY',
    'GOLDEN HOUR', 'GOLDEN HOUR',
    'STORM DUSK', 'STORM DUSK',
    'CLOUD 9'
  ];
})(typeof window !== 'undefined' ? window : globalThis);
