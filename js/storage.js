/*!
 * CLOUD9 CLIMB — js/storage.js
 *
 * Offline-first leaderboard store.
 *   - everything lives in localStorage (no network, no accounts, no cookies)
 *   - the board resets automatically at local midnight (dateKey in the schema)
 *   - schema is versioned: entries from another schema/date are discarded
 *   - safe when localStorage is blocked (falls back to an in-memory object)
 *   - cross-tab sync: BroadcastChannel + window "storage" event
 */
(function (global) {
  'use strict';

  var CC = global.CC = global.CC || {};
  var U = CC.Util;

  var mem = Object.create(null);
  var clock = null;              // test hook: function () -> Date
  var bc = null;
  var bcTried = false;
  var storageBound = false;
  var listeners = [];

  function cfg() { return CC.CONFIG.storage; }

  function nowDate() { return clock ? clock() : new Date(); }
  function todayKey() { return U.dailyKey(nowDate()); }

  function lsGet(key) {
    try {
      if (global.localStorage) return global.localStorage.getItem(key);
    } catch (e) { /* storage blocked */ }
    return (key in mem) ? mem[key] : null;
  }

  function lsSet(key, value) {
    mem[key] = value;
    try { if (global.localStorage) global.localStorage.setItem(key, value); } catch (e) { /* quota / blocked */ }
  }

  function lsRemove(key) {
    delete mem[key];
    try { if (global.localStorage) global.localStorage.removeItem(key); } catch (e) { /* blocked */ }
  }

  function freshBoard(dateKey) {
    return { schema: cfg().schema, dateKey: dateKey, entries: [] };
  }

  function cleanEntry(e) {
    if (!e || typeof e !== 'object') return null;
    if (!U.initialsValid(e.initials)) return null;
    var score = Number(e.score);
    if (!isFinite(score) || score < 0) return null;
    var accuracy = Number(e.accuracy);
    if (!isFinite(accuracy)) accuracy = 0;
    var at = Number(e.at);
    if (!isFinite(at)) at = 0;
    return {
      id: typeof e.id === 'string' ? e.id.slice(0, 48) : '',
      initials: e.initials,
      score: Math.round(score),
      accuracy: U.clamp(accuracy, 0, 1),
      fastestMs: Number(e.fastestMs) > 0 ? Math.round(Number(e.fastestMs)) : 0,
      floor: U.clamp(Math.round(Number(e.floor) || 1), 1, CC.CONFIG.altitude.maxFloor),
      maxCombo: Math.max(0, Math.round(Number(e.maxCombo) || 0)),
      hits: Math.max(0, Math.round(Number(e.hits) || 0)),
      misses: Math.max(0, Math.round(Number(e.misses) || 0)),
      at: at
    };
  }

  function sortEntries(list) {
    list.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      return a.at - b.at;
    });
    return list;
  }

  function readBoard(dateOverride) {
    var today = dateOverride || todayKey();
    var raw = lsGet(cfg().boardKey);
    var board = null;
    if (raw) {
      try { board = JSON.parse(raw); } catch (e) { board = null; }
    }
    var ok = board && board.schema === cfg().schema &&
             board.dateKey === today && Array.isArray(board.entries);
    if (!ok) board = freshBoard(today);

    var out = [];
    for (var i = 0; i < board.entries.length; i++) {
      var c = cleanEntry(board.entries[i]);
      if (c) out.push(c);
    }
    board.entries = sortEntries(out).slice(0, cfg().maxEntries);
    return board;
  }

  function writeBoard(board) {
    lsSet(cfg().boardKey, JSON.stringify(board));
    if (bc) { try { bc.postMessage({ type: 'board' }); } catch (e) {} }
  }

  function makeId() {
    return 'e' + nowDate().getTime().toString(36) + '-' +
      Math.random().toString(36).slice(2, 8);
  }

  /* Add one finished run. Returns { rank, entry, total } or null if invalid. */
  function addEntry(input) {
    var entry = cleanEntry(input);
    if (!entry) return null;
    if (!entry.id) entry.id = makeId();
    if (!entry.at) entry.at = nowDate().getTime();

    var board = readBoard();
    board.entries.push(entry);
    sortEntries(board.entries);
    if (board.entries.length > cfg().maxEntries) board.entries.length = cfg().maxEntries;
    writeBoard(board);

    var rank = 0;
    for (var i = 0; i < board.entries.length; i++) {
      if (board.entries[i].id === entry.id) { rank = i + 1; break; }
    }
    return { rank: rank, entry: entry, total: board.entries.length };
  }

  function topN(n) {
    var board = readBoard();
    return board.entries.slice(0, n || cfg().topN);
  }

  /* "Most Improved": biggest jump between a player's first and best run today
   * (needs at least two runs with the same initials). */
  function mostImproved() {
    var board = readBoard();
    var by = Object.create(null);
    for (var i = 0; i < board.entries.length; i++) {
      var e = board.entries[i];
      (by[e.initials] = by[e.initials] || []).push(e);
    }
    var best = null;
    Object.keys(by).forEach(function (key) {
      var list = by[key].slice().sort(function (a, b) { return a.at - b.at; });
      if (list.length < 2) return;
      var first = list[0].score;
      var top = list[0];
      for (var j = 1; j < list.length; j++) {
        if (list[j].score > top.score) top = list[j];
      }
      var gain = top.score - first;
      if (gain > 0 && (!best || gain > best.gain)) {
        best = { initials: key, from: first, to: top.score, gain: gain };
      }
    });
    return best;
  }

  function resetToday() {
    writeBoard(freshBoard(todayKey()));
  }

  function clearAll() {
    lsRemove(cfg().boardKey);
    lsRemove(cfg().lastInitialsKey);
    lsRemove(cfg().mutedKey);
  }

  /* ---------- preferences ---------- */

  function getLastInitials() {
    var raw = lsGet(cfg().lastInitialsKey);
    return U.initialsValid(raw) ? raw : 'AAA';
  }

  function setLastInitials(initials) {
    if (U.initialsValid(initials)) lsSet(cfg().lastInitialsKey, initials);
  }

  function isMuted() { return lsGet(cfg().mutedKey) === '1'; }
  function setMuted(flag) { lsSet(cfg().mutedKey, flag ? '1' : '0'); }

  /* ---------- cross-tab notifications ---------- */

  function emit() {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](); } catch (e) {}
    }
  }

  function subscribe(fn) {
    listeners.push(fn);

    if (!bcTried) {
      bcTried = true;
      try {
        if (typeof global.BroadcastChannel === 'function') bc = new global.BroadcastChannel('c9climb');
      } catch (e) { bc = null; }
      if (bc) {
        bc.onmessage = function () { emit(); };
      }
    }

    if (!storageBound && typeof global.addEventListener === 'function') {
      storageBound = true;
      global.addEventListener('storage', function (ev) {
        if (!ev || ev.key === null || ev.key === cfg().boardKey) emit();
      });
    }
  }

  /* ---------- test hooks ---------- */
  function _setClock(fn) { clock = fn || null; }
  function _resetMemory() {
    mem = Object.create(null);
    listeners = [];
  }

  CC.Storage = {
    todayKey: todayKey,
    readBoard: readBoard,
    addEntry: addEntry,
    topN: topN,
    mostImproved: mostImproved,
    resetToday: resetToday,
    clearAll: clearAll,
    getLastInitials: getLastInitials,
    setLastInitials: setLastInitials,
    isMuted: isMuted,
    setMuted: setMuted,
    subscribe: subscribe,
    _setClock: _setClock,
    _resetMemory: _resetMemory
  };
})(typeof window !== 'undefined' ? window : globalThis);
