/* CLOUD9 CLIMB — tests/tests.js
 * Dependency-free unit tests for config, util, sky-script and storage.
 * Results are written to window.__testResults and to the page.
 */
(function () {
  'use strict';

  var CC = window.CC;
  var U = CC.Util;
  var C = CC.CONFIG;
  var results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name: name, ok: true });
    } catch (e) {
      results.push({ name: name, ok: false, error: String((e && e.stack) || e) });
    }
  }

  function assert(cond, msg) {
    if (!cond) throw new Error(msg || 'assertion failed');
  }

  function eq(actual, expected, msg) {
    if (actual !== expected) {
      throw new Error((msg || 'eq') + ': got ' + JSON.stringify(actual) + ', expected ' + JSON.stringify(expected));
    }
  }

  function near(actual, expected, eps, msg) {
    if (Math.abs(actual - expected) > (eps || 1e-9)) {
      throw new Error((msg || 'near') + ': got ' + actual + ', expected ' + expected);
    }
  }

  /* ---------------- util ---------------- */

  test('util: clamp / lerp / easing', function () {
    eq(U.clamp(5, 0, 10), 5);
    eq(U.clamp(-1, 0, 10), 0);
    eq(U.clamp(99, 0, 10), 10);
    eq(U.lerp(0, 10, 0.25), 2.5);
    eq(U.easeOutCubic(0), 0);
    eq(U.easeOutCubic(1), 1);
    near(U.easeOutCubic(0.5), 0.875, 1e-9);
  });

  test('util: hashString is deterministic and uint32', function () {
    var a = U.hashString('2026-12-26');
    var b = U.hashString('2026-12-26');
    var c = U.hashString('2026-12-27');
    eq(a, b);
    assert(a !== c, 'different strings should hash differently');
    assert(a >= 0 && a <= 0xFFFFFFFF, 'uint32 range');
  });

  test('util: mulberry32 is deterministic and in [0,1)', function () {
    var r1 = U.mulberry32(12345);
    var r2 = U.mulberry32(12345);
    var seq1 = [], seq2 = [];
    for (var i = 0; i < 100; i++) {
      seq1.push(r1());
      seq2.push(r2());
      assert(seq1[i] >= 0 && seq1[i] < 1, 'range');
    }
    eq(JSON.stringify(seq1), JSON.stringify(seq2));
    var r3 = U.mulberry32(12346);
    var diff = false;
    for (var j = 0; j < 10; j++) if (r3() !== seq1[j]) { diff = true; break; }
    assert(diff, 'different seed must change sequence');
  });

  test('util: dailyKey uses local calendar day', function () {
    eq(U.dailyKey(new Date(2026, 0, 5)), '2026-01-05');
    eq(U.dailyKey(new Date(2026, 11, 31)), '2026-12-31');
    assert(U.dailySeed('2026-12-26') !== U.dailySeed('2026-12-27'), 'seed differs per day');
    assert(U.dailySeed('2026-12-26') === U.dailySeed('2026-12-26'), 'seed stable per day');
  });

  test('scoring: combo multiplier tiers', function () {
    eq(U.comboMult(0), 1);
    eq(U.comboMult(1), 1);
    eq(U.comboMult(4), 1);
    eq(U.comboMult(5), 1.25);
    eq(U.comboMult(9), 1.25);
    eq(U.comboMult(10), 1.5);
    eq(U.comboMult(14), 1.5);
    eq(U.comboMult(15), 1.75);
    eq(U.comboMult(19), 1.75);
    eq(U.comboMult(20), 2);
    eq(U.comboMult(25), 2);
    eq(U.comboMult(999), 2);
  });

  test('scoring: hitScore applies combo and finale x2', function () {
    eq(U.hitScore(1, false), 10);
    eq(U.hitScore(5, false), 13);   // 10 * 1.25 = 12.5 -> 13
    eq(U.hitScore(10, false), 15);
    eq(U.hitScore(20, false), 20);
    eq(U.hitScore(1, true), 20);
    eq(U.hitScore(20, true), 40);
  });

  test('scoring: altitude gain follows combo', function () {
    eq(U.altitudeGain(1), 10);
    eq(U.altitudeGain(5), 12.5);
    eq(U.altitudeGain(20), 20);
  });

  test('altitude: floor thresholds map monotonically to 1..9', function () {
    var th = C.altitude.thresholds;
    eq(th.length, 9);
    eq(U.floorForAp(-1), 1);
    eq(U.floorForAp(0), 1);
    eq(U.floorForAp(th[1] - 0.01), 1);
    eq(U.floorForAp(th[1]), 2);
    eq(U.floorForAp(th[2] - 0.01), 2);
    eq(U.floorForAp(th[2]), 3);
    eq(U.floorForAp(th[8] - 0.01), 8);
    eq(U.floorForAp(th[8]), 9);
    eq(U.floorForAp(999999), 9);
    for (var i = 1; i < th.length; i++) assert(th[i] > th[i - 1], 'thresholds strictly increasing');
  });

  test('altitude: floorProgress 0..1', function () {
    near(U.floorProgress(45, 1), 0.5, 1e-9);
    eq(U.floorProgress(90, 2), 0);
    eq(U.floorProgress(0, 9), 1);
    eq(U.floorProgress(99999, 9), 1);
  });

  test('format: score / accuracy / ms / clock / ordinal', function () {
    eq(U.fmtScore(0), '0');
    eq(U.fmtScore(999), '999');
    eq(U.fmtScore(1000), '1,000');
    eq(U.fmtScore(1234567), '1,234,567');
    eq(U.fmtAccuracy(0.934), '93.4%');
    eq(U.fmtAccuracy(1), '100.0%');
    eq(U.fmtMs(0), '—');
    eq(U.fmtMs(312.4), '312 ms');
    eq(U.fmtClock(59.8), '0:59.8');
    eq(U.fmtClock(60), '1:00.0');
    eq(U.fmtClock(-3), '0:00.0');
    eq(U.ordinal(1), '1st');
    eq(U.ordinal(2), '2nd');
    eq(U.ordinal(3), '3rd');
    eq(U.ordinal(11), '11th');
    eq(U.ordinal(12), '12th');
    eq(U.ordinal(13), '13th');
    eq(U.ordinal(21), '21st');
    eq(U.ordinal(22), '22nd');
    eq(U.ordinal(101), '101st');
    eq(U.ordinal(111), '111th');
  });

  test('initials: validation and sanitising', function () {
    assert(U.initialsValid('ABC'));
    assert(U.initialsValid('ZZZ'));
    assert(!U.initialsValid('AB'));
    assert(!U.initialsValid('ABCD'));
    assert(!U.initialsValid('ab1'));
    assert(!U.initialsValid(null));
    eq(U.sanitizeInitials('a-b c'), 'ABC');
    eq(U.sanitizeInitials('x'), null);
  });

  /* ---------------- sky script ---------------- */

  test('sky-script: deterministic per date, different across dates', function () {
    var a = CC.SkyScript.build('2026-12-26');
    var b = CC.SkyScript.build('2026-12-26');
    var c = CC.SkyScript.build('2026-12-27');
    eq(a.length, b.length);
    eq(JSON.stringify(a), JSON.stringify(b));
    assert(JSON.stringify(a) !== JSON.stringify(c), 'different day must give a different sky');
  });

  test('sky-script: slots are ordered, in bounds, inside the 60 s run', function () {
    var slots = CC.SkyScript.build('2026-12-26');
    assert(slots.length > 100, 'plenty of slots: ' + slots.length);
    var f = C.field;
    var minX = f.x + f.margin, maxX = f.x + f.w - f.margin;
    var minY = f.y + f.margin, maxY = f.y + f.h - f.margin;
    for (var i = 0; i < slots.length; i++) {
      var s = slots[i];
      eq(s.index, i);
      if (i > 0) assert(s.t > slots[i - 1].t, 't must increase at ' + i);
      assert(s.t > 0 && s.t < C.run.durationSec, 't in run');
      assert(s.x >= minX - 1e-6 && s.x <= maxX + 1e-6, 'x in bounds: ' + s.x);
      assert(s.y >= minY - 1e-6 && s.y <= maxY + 1e-6, 'y in bounds: ' + s.y);
      assert(s.sizeJitter >= 0.9 && s.sizeJitter <= 1.1, 'size jitter');
      assert(s.lifeJitter >= 0.9 && s.lifeJitter <= 1.1, 'life jitter');
    }
  });

  test('sky-script: hazards start at floor 7, every 4th slot', function () {
    var slots = CC.SkyScript.build('2026-12-26');
    for (var i = 0; i < 40; i++) {
      assert(CC.SkyScript.isHazardSlot(slots[i], 1) === false, 'no fog on floor 1');
      assert(CC.SkyScript.isHazardSlot(slots[i], 6) === false, 'no fog on floor 6');
    }
    var fogAt7 = 0;
    for (var j = 0; j < 40; j++) {
      var isFog = CC.SkyScript.isHazardSlot(slots[j], 7);
      eq(isFog, (j % 4) === 3, 'floor 7 every 4th slot');
      if (isFog) fogAt7++;
    }
    eq(fogAt7, 10);
  });

  /* ---------------- storage ---------------- */

  test('storage: addEntry validates, ranks and sorts (score then accuracy)', function () {
    window.localStorage.clear();
    CC.Storage._resetMemory();
    CC.Storage._setClock(function () { return new Date(2026, 11, 26, 10, 0, 0); });

    assert(CC.Storage.addEntry({ initials: 'ab1', score: 10 }) === null, 'bad initials rejected');
    assert(CC.Storage.addEntry({ initials: 'AAA', score: -5 }) === null, 'negative score rejected');

    var r1 = CC.Storage.addEntry({ initials: 'AAA', score: 100, accuracy: 0.5, floor: 3, maxCombo: 4 });
    var r2 = CC.Storage.addEntry({ initials: 'BBB', score: 300, accuracy: 0.93, floor: 7, maxCombo: 12 });
    var r3 = CC.Storage.addEntry({ initials: 'CCC', score: 300, accuracy: 0.95, floor: 8, maxCombo: 14 });
    eq(r1.rank, 1, 'first run is 1st');
    eq(r2.rank, 1, 'higher score takes 1st');
    eq(r3.rank, 1, 'same score, higher accuracy wins the tie');

    /* a lower score lands below the three existing entries */
    var r4 = CC.Storage.addEntry({ initials: 'DDD', score: 150, accuracy: 0.8, floor: 4, maxCombo: 6 });
    eq(r4.rank, 3, 'AAA 100 is pushed to 4th');
    eq(r4.total, 4);

    var top = CC.Storage.topN(3);
    eq(top.length, 3);
    eq(top[0].initials, 'CCC');
    eq(top[1].initials, 'BBB');
    eq(top[2].initials, 'DDD');
    eq(top[0].score, 300);
  });

  test('storage: board resets automatically on a new local day', function () {
    window.localStorage.clear();
    CC.Storage._resetMemory();
    var day = new Date(2026, 11, 26, 23, 59, 0);
    CC.Storage._setClock(function () { return day; });
    CC.Storage.addEntry({ initials: 'DDD', score: 500 });
    eq(CC.Storage.topN(9).length, 1);

    day = new Date(2026, 11, 27, 0, 0, 1);
    eq(CC.Storage.topN(9).length, 0, 'new day -> empty board');
    eq(CC.Storage.readBoard().dateKey, '2026-12-27');
  });

  test('storage: mostImproved finds the biggest first->best jump', function () {
    window.localStorage.clear();
    CC.Storage._resetMemory();
    var t = new Date(2026, 11, 26, 11, 0, 0).getTime();
    CC.Storage._setClock(function () { return new Date(t); });

    CC.Storage.addEntry({ initials: 'AAA', score: 100 }); t += 1000;
    CC.Storage.addEntry({ initials: 'AAA', score: 300 }); t += 1000;
    CC.Storage.addEntry({ initials: 'BBB', score: 500 }); t += 1000;
    CC.Storage.addEntry({ initials: 'BBB', score: 560 }); t += 1000;
    CC.Storage.addEntry({ initials: 'CCC', score: 900 });

    var mi = CC.Storage.mostImproved();
    assert(mi !== null, 'improved exists');
    eq(mi.initials, 'AAA');
    eq(mi.gain, 200);
    eq(mi.from, 100);
    eq(mi.to, 300);
  });

  test('storage: resetToday clears today only and keeps schema', function () {
    var topBefore = CC.Storage.topN(9).length;
    assert(topBefore > 0, 'has entries');
    CC.Storage.resetToday();
    eq(CC.Storage.topN(9).length, 0);
    var board = CC.Storage.readBoard();
    eq(board.schema, CC.CONFIG.storage.schema);
    eq(board.dateKey, CC.Storage.todayKey());
  });

  test('storage: preferences (last initials, mute)', function () {
    window.localStorage.clear();
    CC.Storage._resetMemory();
    eq(CC.Storage.getLastInitials(), 'AAA');
    CC.Storage.setLastInitials('QZX');
    eq(CC.Storage.getLastInitials(), 'QZX');
    CC.Storage.setLastInitials('bad'); // ignored
    eq(CC.Storage.getLastInitials(), 'QZX');
    eq(CC.Storage.isMuted(), false);
    CC.Storage.setMuted(true);
    eq(CC.Storage.isMuted(), true);
    CC.Storage.setMuted(false);
    eq(CC.Storage.isMuted(), false);
  });

  test('storage: corrupt data is discarded safely', function () {
    window.localStorage.clear();
    CC.Storage._resetMemory();
    window.localStorage.setItem(CC.CONFIG.storage.boardKey, '{not valid json');
    eq(CC.Storage.topN(9).length, 0);
    window.localStorage.setItem(CC.CONFIG.storage.boardKey, JSON.stringify({
      schema: 99, dateKey: '2026-12-26', entries: [{ initials: 'AAA', score: 999 }]
    }));
    eq(CC.Storage.topN(9).length, 0, 'wrong schema discarded');
  });

  /* ---------------- report ---------------- */

  var passed = 0, failed = 0;
  var list = document.getElementById('test-results');
  for (var i = 0; i < results.length; i++) {
    var r = results[i];
    var li = document.createElement('li');
    if (r.ok) { passed++; li.className = 'pass'; li.textContent = 'PASS  ' + r.name; }
    else {
      failed++; li.className = 'fail';
      li.textContent = 'FAIL  ' + r.name;
      var pre = document.createElement('span');
      pre.className = 'err'; pre.textContent = r.error;
      li.appendChild(pre);
    }
    list.appendChild(li);
  }
  var summary = document.getElementById('summary');
  summary.textContent = passed + ' passed, ' + failed + ' failed';
  summary.className = failed === 0 ? 'ok' : 'bad';

  window.__testResults = { passed: passed, failed: failed, results: results };
})();
