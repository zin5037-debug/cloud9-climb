/*!
 * CLOUD9 CLIMB — js/main.js
 * Boot: parse URL params, fit the 1920x1080 stage to any window, wire pointer
 * events and run the requestAnimationFrame loop.
 *
 * URL params
 *   ?kiosk=1   booth mode: fullscreen on first click, hidden cursor + reticle,
 *              attract-mode demo after 20 s idle, auto-reset after 15 s
 *   ?mute=1    start muted
 *   ?debug=1   debug overlay (state, fps, slot counters)
 */
(function (global) {
  'use strict';

  var CC = global.CC;

  function parseParams() {
    var out = { kiosk: false, mute: false, debug: false };
    try {
      var q = new global.URLSearchParams(global.location.search);
      out.kiosk = q.get('kiosk') === '1';
      out.mute = q.get('mute') === '1';
      out.debug = q.get('debug') === '1';
    } catch (e) { /* very old browser: plain mode */ }
    return out;
  }

  function fitStage() {
    var stage = global.document.getElementById('stage');
    var vw = global.innerWidth || CC.WIDTH;
    var vh = global.innerHeight || CC.HEIGHT;
    var s = Math.min(vw / CC.WIDTH, vh / CC.HEIGHT);
    var ox = (vw - CC.WIDTH * s) / 2;
    var oy = (vh - CC.HEIGHT * s) / 2;
    stage.style.transform = 'translate(' + ox + 'px,' + oy + 'px) scale(' + s + ')';
  }

  function boot() {
    var params = parseParams();
    var doc = global.document;
    if (params.kiosk) doc.body.classList.add('kiosk');
    if (params.debug) doc.body.classList.add('debug');

    var canvas = doc.getElementById('game');
    var game = new CC.Game(canvas, params);
    var ui = new CC.UI(game);
    game.onStateChange = function (state) { ui.onStateChange(state); };

    if (params.mute || CC.Storage.isMuted()) CC.Audio.setMuted(true);
    ui.applyMuteLabel();

    /* --- pointer mapping: window coords -> 1920x1080 logical coords --- */
    function toLogical(ev) {
      var r = canvas.getBoundingClientRect();
      return {
        x: (ev.clientX - r.left) / r.width * CC.WIDTH,
        y: (ev.clientY - r.top) / r.height * CC.HEIGHT
      };
    }

    canvas.addEventListener('pointerdown', function (ev) {
      var p = toLogical(ev);
      game.setPointer(p.x, p.y, true);
      game.handlePointer(p.x, p.y, game.now());
      if (params.kiosk) requestFullscreenOnce();
    });

    canvas.addEventListener('pointermove', function (ev) {
      var p = toLogical(ev);
      game.setPointer(p.x, p.y, true);
    });

    canvas.addEventListener('pointerleave', function () {
      game.setPointer(game.pointer.x, game.pointer.y, false);
    });

    /* right click has no meaning in the game */
    canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });

    var fullscreenAsked = false;
    function requestFullscreenOnce() {
      if (fullscreenAsked || !doc.documentElement.requestFullscreen) return;
      fullscreenAsked = true;
      try {
        var p = doc.documentElement.requestFullscreen();
        if (p && p.catch) p.catch(function () { /* ignore: user can press F11 */ });
      } catch (e) { /* ignore */ }
    }

    /* tab hidden mid-run: end the run so the timer never silently expires */
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden && game.state === CC.Game.STATE.PLAYING && !game.demo) {
        game.finishRun(game.now(), 'hidden');
      }
    });

    /* --- debug badge --- */
    var badge = doc.getElementById('debug-badge');
    if (params.debug && badge) {
      badge.classList.remove('hidden');
      setInterval(function () {
        badge.textContent = 'state ' + game.state +
          ' · fps ' + game.fps.toFixed(0) +
          ' · active ' + game.active.length +
          ' · slots ' + game.nextSlot + '/' + game.slots.length +
          ' · floor ' + game.floor +
          ' · score ' + game.score;
      }, 250);
    }

    /* --- start --- */
    fitStage();
    global.addEventListener('resize', fitStage);
    game.enterTitle(performance.now());

    var lastFrame = 0;
    function frame(now) {
      if (now - lastFrame > 250) lastFrame = now; // tab was in background
      game.tick(now);
      game.render(now);
      ui.tick(now);
      global.requestAnimationFrame(frame);
    }
    global.requestAnimationFrame(frame);

    /* handy for automated tests / console poking */
    global.__C9 = { game: game, ui: ui, params: params };
  }

  if (global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
