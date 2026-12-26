/*!
 * CLOUD9 CLIMB — js/audio.js
 *
 * Every sound is synthesized live with the Web Audio API (oscillators only).
 * There are no audio files, no samples and no licensed music anywhere in the
 * project, which keeps the demo video free of third-party audio claims.
 */
(function (global) {
  'use strict';

  var CC = global.CC = global.CC || {};

  var ctx = null;
  var master = null;
  var muted = false;
  var unlocked = false;

  var PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36];

  function ensure() {
    if (ctx) return ctx;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = CC.CONFIG.audio.masterGain;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null;
      master = null;
    }
    return ctx;
  }

  /* One enveloped oscillator note. opts: {freq, endFreq, type, dur, gain, when, attack} */
  function tone(opts) {
    if (muted) return;
    var c = ensure();
    if (!c) return;
    try {
      var t0 = c.currentTime + (opts.when || 0);
      var dur = Math.max(0.02, opts.dur || 0.12);
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = opts.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, opts.freq), t0);
      if (opts.endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), t0 + dur);
      }
      var peak = opts.gain || 0.12;
      var attack = Math.min(dur * 0.5, opts.attack || 0.008);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (e) { /* audio is never allowed to break gameplay */ }
  }

  function arpeggio(freqs, opts) {
    opts = opts || {};
    for (var i = 0; i < freqs.length; i++) {
      tone({
        freq: freqs[i],
        type: opts.type || 'triangle',
        dur: opts.dur || 0.16,
        gain: opts.gain || 0.11,
        when: (opts.step || 0.08) * i
      });
    }
  }

  var SFX = {
    unlock: function () {
      var c = ensure();
      if (c && c.state === 'suspended' && !unlocked) {
        try { c.resume(); } catch (e) {}
      }
      unlocked = true;
    },
    setMuted: function (flag) { muted = !!flag; },
    isMuted: function () { return muted; },

    ui: function () { tone({ freq: 660, type: 'sine', dur: 0.06, gain: 0.07 }); },

    countdown: function (label) {
      if (label === 'GO!') {
        tone({ freq: 880, type: 'triangle', dur: 0.28, gain: 0.14 });
        tone({ freq: 1320, type: 'sine', dur: 0.24, gain: 0.08, when: 0.02 });
      } else {
        tone({ freq: 440, type: 'triangle', dur: 0.1, gain: 0.1 });
      }
    },

    /* rising pentatonic blip: the higher your combo, the higher the note */
    hit: function (combo) {
      var step = PENTATONIC[Math.min(Math.max(0, combo - 1), PENTATONIC.length - 1)];
      var f = 523.25 * Math.pow(2, step / 12);
      tone({ freq: f, type: 'sine', dur: 0.1, gain: 0.15 });
      tone({ freq: f * 2, type: 'sine', dur: 0.06, gain: 0.05, when: 0.015 });
    },

    miss: function () {
      tone({ freq: 200, endFreq: 130, type: 'triangle', dur: 0.13, gain: 0.08 });
    },

    hazard: function () {
      tone({ freq: 170, endFreq: 55, type: 'sawtooth', dur: 0.34, gain: 0.16 });
      tone({ freq: 90, endFreq: 45, type: 'square', dur: 0.22, gain: 0.06, when: 0.02 });
    },

    floorUp: function (floor) {
      var base = 392 * Math.pow(2, Math.max(0, floor - 2) / 24);
      arpeggio([base, base * 1.25, base * 1.5, base * 2], { step: 0.075, dur: 0.2, gain: 0.1 });
    },

    finale: function () {
      arpeggio([523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093], { step: 0.09, dur: 0.42, gain: 0.12 });
      tone({ freq: 261.63, type: 'sine', dur: 0.9, gain: 0.06, when: 0.05 });
    },

    tick: function () {
      tone({ freq: 880, type: 'square', dur: 0.04, gain: 0.06 });
    },

    timeUp: function () {
      tone({ freq: 523.25, type: 'triangle', dur: 0.22, gain: 0.12 });
      tone({ freq: 392, type: 'triangle', dur: 0.3, gain: 0.12, when: 0.16 });
    }
  };

  CC.Audio = SFX;
})(typeof window !== 'undefined' ? window : globalThis);
