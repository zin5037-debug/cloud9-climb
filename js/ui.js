/*!
 * CLOUD9 CLIMB — js/ui.js
 *
 * DOM overlay screens: title, countdown, result + initials pad, leaderboard.
 * Kept separate from js/game.js so the Canvas game can be tested headless.
 */
(function (global) {
  'use strict';

  var CC = global.CC = global.CC || {};
  var U = CC.Util;
  var C = CC.CONFIG;

  function id(x) { return global.document.getElementById(x); }

  function UI(game) {
    this.game = game;
    this.doc = global.document;

    this.screens = {
      title: id('screen-title'),
      countdown: id('screen-countdown'),
      result: id('screen-result'),
      leaderboard: id('screen-leaderboard')
    };

    this.initials = 'AAA';
    this.activeSlot = 0;
    this._lastCd = null;
    this.srStatus = id('sr-status');
    this._lastFloor = 0;

    this.buildInitialsGrid();
    this.wire();
    this.applyMuteLabel();
  }

  UI.prototype.show = function (name) {
    for (var k in this.screens) {
      if (!Object.prototype.hasOwnProperty.call(this.screens, k)) continue;
      this.screens[k].classList.toggle('hidden', k !== name);
    }
  };

  UI.prototype.buildInitialsGrid = function () {
    var self = this;
    var grid = id('initials-grid');
    grid.innerHTML = '';
    for (var i = 0; i < 26; i++) {
      var letter = String.fromCharCode(65 + i);
      var b = this.doc.createElement('button');
      b.type = 'button';
      b.className = 'key';
      b.textContent = letter;
      b.setAttribute('data-letter', letter);
      b.addEventListener('click', function (ev) {
        self.pressLetter(ev.currentTarget.getAttribute('data-letter'));
      });
      grid.appendChild(b);
    }
    var del = this.doc.createElement('button');
    del.type = 'button';
    del.className = 'key key-del';
    del.textContent = '⌫';
    del.setAttribute('aria-label', 'Delete letter');
    del.addEventListener('click', function () { self.pressDelete(); });
    grid.appendChild(del);

    var slotBox = id('initials-slots');
    slotBox.innerHTML = '';
    this.slotEls = [];
    for (var s = 0; s < 3; s++) {
      var el = this.doc.createElement('span');
      el.className = 'initial-slot';
      slotBox.appendChild(el);
      this.slotEls.push(el);
    }
  };

  UI.prototype.wire = function () {
    var self = this;
    var g = this.game;

    /* whole title screen is a big PLAY button */
    this.screens.title.addEventListener('pointerdown', function () {
      if (g.state === CC.Game.STATE.TITLE) {
        g.audio.unlock();
        g.startCountdown(g.now());
      }
    });
    id('btn-play').addEventListener('click', function () {
      if (g.state === CC.Game.STATE.TITLE) {
        g.audio.unlock();
        g.startCountdown(g.now());
      }
    });

    id('btn-mute').addEventListener('click', function (ev) {
      ev.stopPropagation();
      var next = !g.audio.isMuted();
      g.audio.setMuted(next);
      CC.Storage.setMuted(next);
      self.applyMuteLabel();
    });

    id('btn-del').addEventListener('click', function () { self.pressDelete(); });
    id('btn-save').addEventListener('click', function () { self.saveScore(); });
    id('btn-again').addEventListener('click', function () { g.playAgain(); });

    this.doc.addEventListener('keydown', function (ev) {
      var k = ev.key;
      if ((k === 'm' || k === 'M') && g.state !== CC.Game.STATE.RESULT) {
        var next = !g.audio.isMuted();
        g.audio.setMuted(next);
        CC.Storage.setMuted(next);
        self.applyMuteLabel();
        ev.preventDefault();
        return;
      }
      if (g.state === CC.Game.STATE.TITLE) {
        if (k === 'Enter' || k === ' ') {
          g.audio.unlock();
          g.startCountdown(g.now());
          ev.preventDefault();
        }
      } else if (g.state === CC.Game.STATE.LEADERBOARD) {
        if (k === 'Enter') {
          g.playAgain();
          ev.preventDefault();
        }
      } else if (g.state === CC.Game.STATE.RESULT) {
        if (/^[a-zA-Z]$/.test(k)) {
          self.pressLetter(k.toUpperCase());
          ev.preventDefault();
        } else if (k === 'Backspace') {
          self.pressDelete();
          ev.preventDefault();
        } else if (k === 'Enter') {
          if (!id('btn-save').disabled) self.saveScore();
          ev.preventDefault();
        }
      }
    });

    CC.Storage.subscribe(function () {
      if (g.state === CC.Game.STATE.TITLE) self.renderTitle();
      if (g.state === CC.Game.STATE.LEADERBOARD) self.renderLeaderboard();
    });
  };

  UI.prototype.applyMuteLabel = function () {
    var b = id('btn-mute');
    b.textContent = this.game.audio.isMuted() ? 'SOUND: OFF' : 'SOUND: ON';
    b.classList.toggle('muted', this.game.audio.isMuted());
  };

  UI.prototype.announce = function (msg) {
    if (this.srStatus && this.srStatus.textContent !== msg) this.srStatus.textContent = msg;
  };

  /* ---------------- state transitions ---------------- */

  UI.prototype.onStateChange = function (state) {
    switch (state) {
      case CC.Game.STATE.TITLE:
        this.show('title');
        this.renderTitle();
        break;
      case CC.Game.STATE.COUNTDOWN:
        this._lastCd = null;
        this.show('countdown');
        this.updateCountdown(this.game.now());
        this.announce('Get ready');
        this._lastFloor = 0;
        break;
      case CC.Game.STATE.PLAYING:
        this.show(null);
        this._lastFloor = 1;
        this.announce('Run started. Click the glowing sky orbs and avoid the storm fog.');
        break;
      case CC.Game.STATE.DEMO:
        this.show(null);
        break;
      case CC.Game.STATE.RESULT:
        this.show('result');
        this.renderResult();
        this.announce('Run complete. ' + this.game.result.score + ' points, reached floor ' + this.game.result.floor + ' of 9.');
        break;
      case CC.Game.STATE.LEADERBOARD:
        this.show('leaderboard');
        this.renderLeaderboard();
        this.announce('Score saved. Today top 9 shown.');
        break;
      default:
        this.show(null);
        break;
    }
  };

  UI.prototype.tick = function (now) {
    if (this.game.state === CC.Game.STATE.COUNTDOWN) this.updateCountdown(now);
    if (this.game.state === CC.Game.STATE.PLAYING && this.game.floor > 1 && this.game.floor !== this._lastFloor) {
      this._lastFloor = this.game.floor;
      this.announce('Floor ' + this.game.floor + ' - ' + CC.FLOOR_NAMES[this.game.floor - 1]);
    }
  };

  UI.prototype.updateCountdown = function (now) {
    var label = this.game.getCountdownLabel(now);
    if (label !== this._lastCd) {
      this._lastCd = label;
      var el = id('countdown-label');
      el.textContent = label;
      el.classList.remove('pop');
      void el.offsetWidth;          /* restart CSS animation */
      el.classList.add('pop');
      this.screens.countdown.classList.toggle('go', label === 'GO!');
    }
  };

  /* ---------------- title ---------------- */

  UI.prototype.renderTitle = function () {
    var el = id('title-top3');
    el.innerHTML = '';
    var top = CC.Storage.topN(3);
    if (!top.length) {
      var empty = this.doc.createElement('li');
      empty.className = 'empty';
      empty.textContent = 'No runs yet today — be the first to climb.';
      el.appendChild(empty);
    } else {
      for (var i = 0; i < top.length; i++) {
        var e = top[i];
        var li = this.doc.createElement('li');
        li.innerHTML =
          '<span class="rank">' + (i + 1) + '</span>' +
          '<span class="ini">' + e.initials + '</span>' +
          '<span class="pts">' + U.fmtScore(e.score) + '</span>';
        el.appendChild(li);
      }
    }
    var d = new Date();
    id('title-date').textContent =
      d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) +
      ' · same sky for everyone';
  };

  /* ---------------- result + initials ---------------- */

  UI.prototype.renderResult = function () {
    var r = this.game.result;
    if (!r) return;
    id('result-kicker').textContent = r.reachedCloud9 ? 'CLOUD 9 FINALE COMPLETE' : 'RUN COMPLETE';
    id('result-title').textContent = r.reachedCloud9 ? 'CLOUD 9 REACHED!' : 'TIME UP!';
    id('result-score').textContent = U.fmtScore(r.score);
    id('stat-accuracy').textContent = U.fmtAccuracy(r.accuracy);
    id('stat-fastest').textContent = U.fmtMs(r.fastestMs);
    id('stat-combo').textContent = String(r.maxCombo);
    id('stat-floor').textContent = r.floor + ' / ' + C.altitude.maxFloor;

    this.initials = CC.Storage.getLastInitials();
    this.activeSlot = 0;
    this.renderInitials();
  };

  UI.prototype.pressLetter = function (letter) {
    var arr = this.initials.split('');
    arr[this.activeSlot] = letter;
    this.initials = arr.join('');
    this.activeSlot = (this.activeSlot + 1) % 3;
    this.renderInitials();
  };

  UI.prototype.pressDelete = function () {
    var arr = this.initials.split('');
    arr[this.activeSlot] = '_';
    this.initials = arr.join('');
    this.renderInitials();
  };

  UI.prototype.renderInitials = function () {
    for (var i = 0; i < 3; i++) {
      var ch = this.initials[i];
      this.slotEls[i].textContent = (ch === '_' || !ch) ? '·' : ch;
      this.slotEls[i].classList.toggle('active', i === this.activeSlot);
      this.slotEls[i].classList.toggle('blank', ch === '_' || !ch);
    }
    id('btn-save').disabled = !/^[A-Z]{3}$/.test(this.initials);
  };

  UI.prototype.saveScore = function () {
    if (!/^[A-Z]{3}$/.test(this.initials)) return;
    this.game.submitScore(this.initials);
  };

  /* ---------------- leaderboard ---------------- */

  UI.prototype.renderLeaderboard = function () {
    var listEl = id('board-list');
    listEl.innerHTML = '';
    var top = CC.Storage.topN(C.storage.topN);
    var mineId = this.game.lastEntry && this.game.lastEntry.entry ? this.game.lastEntry.entry.id : null;

    for (var i = 0; i < top.length; i++) {
      var e = top[i];
      var li = this.doc.createElement('li');
      if (mineId && e.id === mineId) li.className = 'me';
      li.innerHTML =
        '<span class="rank">' + (i + 1) + '</span>' +
        '<span class="ini">' + e.initials + '</span>' +
        '<span class="pts">' + U.fmtScore(e.score) + '</span>' +
        '<span class="meta">Floor ' + e.floor + ' · ' + U.fmtAccuracy(e.accuracy) + '</span>';
      listEl.appendChild(li);
    }
    if (!top.length) {
      var empty = this.doc.createElement('li');
      empty.className = 'empty';
      empty.textContent = 'No scores yet.';
      listEl.appendChild(empty);
    }

    var mi = CC.Storage.mostImproved();
    id('board-improved').textContent = mi ?
      ('MOST IMPROVED · ' + mi.initials + '  +' + U.fmtScore(mi.gain) + '  (' + U.fmtScore(mi.from) + ' → ' + U.fmtScore(mi.to) + ')') : '';
  };

  CC.UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
