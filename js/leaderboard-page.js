/*!
 * CLOUD9 CLIMB — js/leaderboard-page.js
 *
 * Second-screen leaderboard (leaderboard.html).
 * Reads the same localStorage board as the game and stays in sync through
 * BroadcastChannel + the window "storage" event, with a 2 s polling fallback
 * for browsers/file:// setups where neither event fires.
 *
 * ?admin=1 shows the operator "reset today's board" button.
 */
(function (global) {
  'use strict';

  var CC = global.CC;
  var U = CC.Util;

  function id(x) { return global.document.getElementById(x); }

  var lastSignature = '';

  function render() {
    var top = CC.Storage.topN(CC.CONFIG.storage.topN);
    var board = CC.Storage.readBoard();
    var listEl = id('lb-list');

    var sig = JSON.stringify(top);
    if (sig === lastSignature) return;
    lastSignature = sig;

    listEl.innerHTML = '';
    for (var i = 0; i < top.length; i++) {
      var e = top[i];
      var li = global.document.createElement('li');
      if (i === 0) li.className = 'first';
      li.innerHTML =
        '<span class="rank">' + (i + 1) + '</span>' +
        '<span class="ini">' + e.initials + '</span>' +
        '<span class="pts">' + U.fmtScore(e.score) + '</span>' +
        '<span class="meta">FLOOR ' + e.floor + ' · ' + U.fmtAccuracy(e.accuracy) + '</span>' +
        '<span class="meta2">×' + e.maxCombo + ' combo</span>';
      listEl.appendChild(li);
    }

    id('lb-empty').classList.toggle('hidden', top.length > 0);

    var mi = CC.Storage.mostImproved();
    id('lb-improved').textContent = mi ?
      ('★ MOST IMPROVED — ' + mi.initials + '  +' + U.fmtScore(mi.gain) +
       '  (' + U.fmtScore(mi.from) + ' → ' + U.fmtScore(mi.to) + ')') : '';

    var d = new Date();
    id('lb-date').textContent = d.toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    id('lb-count').textContent = board.entries.length + (board.entries.length === 1 ? ' run today' : ' runs today');
  }

  function boot() {
    CC.Storage.subscribe(render);
    render();

    /* polling fallback (also picks up a midnight reset) */
    setInterval(render, 2000);

    try {
      var q = new global.URLSearchParams(global.location.search);
      if (q.get('admin') === '1') {
        var btn = id('lb-reset');
        btn.classList.remove('hidden');
        btn.addEventListener('click', function () {
          if (global.confirm('Reset today\'s leaderboard? This cannot be undone.')) {
            lastSignature = '';
            CC.Storage.resetToday();
            render();
          }
        });
      }
    } catch (e) { /* ignore */ }

    /* midnight rollover: re-render after the local date changes */
    var lastDay = U.dailyKey(new Date());
    setInterval(function () {
      var nowDay = U.dailyKey(new Date());
      if (nowDay !== lastDay) { lastDay = nowDay; lastSignature = ''; render(); }
    }, 30000);
  }

  if (global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
