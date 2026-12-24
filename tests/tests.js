/* Open tests/index.html in a browser to run these. */
(function () {
  var E = STN.engine, out = [], fails = 0;
  function test(name, f) {
    var msg = ''; try { f(); } catch (e) { msg = e.message; fails++; }
    out.push({ name: name, error: msg });
  }
  function eq(a, b, what) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((what || 'value') + ': got ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b)); }
  function blank(season) {
    var st = E.newGame(season || 'spring', 7); E.choosePostcards(st, st.offer.slice(0, 2));
    st.postcards = []; st.festivals = []; st.coins = 0; st.days.forEach(function (d) { d.weather = 'cloud'; }); return st;
  }
  function put(st, d, s, id) { st.days[d].slots[s] = id === 'rest' ? { rest: true } : { id: id }; }

  /* A plain greedy player: best immediate change in score, minus a little for coins and tiredness. */
  function bot(season, seed, noise) {
    var st = E.newGame(season, seed), guard = 0;
    E.choosePostcards(st, st.offer.slice(0, 2));
    while (st.phase !== 'ready' && guard++ < 60) {
      if (st.phase === 'skies') { var dd = st.days.findIndex(function (d) { return d.weather !== 'sun'; }); E.clearSkies(st, Math.max(0, dd)); continue; }
      if (st.phase === 'fortune') { E.fortune(st, st.offer[0]); continue; }
      var best = null, now = E.score(st);
      st.board.forEach(function (b, i) {
        if (!E.canTake(st, i)) return;
        for (var d = 0; d < 7; d++) for (var s = 0; s < 3; s++) if (E.isEmpty(st, d, s)) {
          var x = STN.stops[b.id], v = E.preview(st, { type: 'take', i: i, d: d, s: s }, now).delta - E.cost(st, i) * 0.4 + b.coins * 0.4 - Math.abs(x.region - d) * noise;
          if (!best || v > best.v) best = { v: v, i: i, d: d, s: s };
        }
      });
      E.take(st, best.i, best.d, best.s);
    }
    return st;
  }
  STN.testBot = bot;

  test('there are 84 stops, 12 in each region, with no repeated id', function () {
    eq(STN.stopIds.length, 84); eq(Object.keys(STN.stops).length, 84);
    STN.regions.forEach(function (r, i) { eq(STN.stopIds.filter(function (id) { return STN.stops[id].region === i; }).length, 12, r.name); });
  });
  test('the same seed gives the same trip', function () { eq(E.newGame('autumn', 99), E.newGame('autumn', 99)); });
  test('skipping cards leaves one coin on each', function () {
    var st = E.newGame('spring', 3); E.choosePostcards(st, st.offer.slice(0, 2));
    E.take(st, 2, 0, 0); eq(st.coins, 3); eq(st.board.map(function (b) { return b.coins; }), [1, 1, 0, 0, 0]);
    var c = st.coins; E.take(st, 0, 0, 1); eq(st.coins >= c + 1, true, 'coin collected');
  });
  test('a stop you cannot afford is refused', function () {
    var st = E.newGame('spring', 3); E.choosePostcards(st, st.offer.slice(0, 2)); st.coins = 1;
    eq(E.take(st, 2, 0, 0), null); eq(st.turn, 0);
  });
  test('a filled slot is refused', function () {
    var st = E.newGame('spring', 3); E.choosePostcards(st, st.offer.slice(0, 2)); E.take(st, 0, 0, 0); eq(E.take(st, 0, 0, 0), null);
  });
  test('best time is worth 2, and 3 for Nature in autumn', function () {
    var st = blank(); put(st, 1, 0, 'arashi'); eq(E.score(st).stops[0].pts, 4);
    var au = blank('autumn'); put(au, 1, 0, 'arashi'); eq(E.score(au).stops[0].pts, 5);
    var no = blank(); put(no, 1, 2, 'arashi'); eq(E.score(no).stops[0].pts, 2);
  });
  test('weather changes outdoor stops and baths', function () {
    [['sun', 1], ['cloud', 0], ['rain', -2], ['snow', -1]].forEach(function (w) { var st = blank(); st.days[0].weather = w[0]; put(st, 0, 0, 'aso'); eq(E.score(st).stops[0].weatherPts, w[1], w[0]); });
    [['sun', 0], ['rain', 1], ['snow', 2]].forEach(function (w) { var st = blank(); st.days[0].weather = w[0]; put(st, 0, 0, 'beppu'); eq(E.score(st).stops[0].weatherPts, w[1], w[0]); });
  });
  test('trains cost energy by day, and the night train covers one region free', function () {
    var st = blank(); put(st, 0, 0, 'kurobuta'); put(st, 0, 1, 'uji'); eq(E.score(st).days[0].used, 1 + 0 + 2);
    st = blank(); put(st, 0, 2, 'kurobuta'); put(st, 1, 0, 'uji'); eq(E.score(st).days[1].used, 1);
  });
  test('going over the limit costs 3 a point', function () {
    var st = blank(); put(st, 0, 0, 'takachiho'); put(st, 0, 1, 'kumamoto'); put(st, 0, 2, 'inasa');
    var d = E.score(st).days[0]; eq([d.used, d.over, d.penalty], [7, 2, -6]); eq(d.unhurried, true); eq(d.varied, true); eq(d.bonus, 6);
  });
  test('a konbini break restores energy and keeps a day in one region', function () {
    var st = blank(); put(st, 0, 0, 'takachiho'); put(st, 0, 1, 'rest'); put(st, 0, 2, 'yatai');
    var d = E.score(st).days[0]; eq(d.used, 3); eq(d.unhurried, true); eq(d.varied, false);
  });
  test('summer afternoons and winter snow are harder', function () {
    var st = blank('summer'); put(st, 0, 1, 'aso'); eq(E.score(st).days[0].used, 3);
    st = blank('winter'); st.days[2].weather = 'snow'; eq(E.dayLimit(st, 2), 4); eq(E.dayLimit(st, 1), 5);
  });
  test('three of a kind gives its perk once', function () {
    var st = blank(); put(st, 0, 0, 'udon'); put(st, 0, 1, 'uji'); st.board[0] = { id: 'miso', coins: 0 };
    eq(E.take(st, 0, 0, 2).perk, 'F'); eq(st.coins, 4);
    st.board[0] = { id: 'gyutan', coins: 0 }; eq(E.take(st, 0, 1, 2).perk, null); eq(st.coins, 4);
  });
  test('Nature and Heritage perks wait for a choice', function () {
    var st = blank(); put(st, 0, 0, 'aso'); put(st, 0, 1, 'kinrin'); st.days[3].weather = 'rain'; st.board[0] = { id: 'biei', coins: 0 };
    E.take(st, 0, 1, 0); eq(st.phase, 'skies'); eq(E.canTake(st, 0), false); E.clearSkies(st, 3); eq(st.days[3].weather, 'sun'); eq(st.phase, 'plan');
    st = blank(); put(st, 0, 0, 'gion'); put(st, 0, 1, 'nikko'); st.board[0] = { id: 'nebuta', coins: 0 };
    E.take(st, 0, 1, 0); eq(st.phase, 'fortune'); eq(st.offer.length, 3); E.fortune(st, st.offer[1]); eq(st.postcards.length, 1); eq(st.phase, 'plan');
  });
  test('rebooking swaps two stops for 2 coins', function () {
    var st = blank(); put(st, 0, 0, 'aso'); put(st, 2, 2, 'uji'); eq(E.rebook(st, [0, 0], [2, 2]), false); st.coins = 2;
    eq(E.rebook(st, [0, 0], [2, 2]), true); eq(st.days[0].slots[0].id, 'uji'); eq(st.days[2].slots[2].id, 'aso'); eq(st.coins, 0);
  });
  test('each trip has 3 festivals on 3 days in 3 regions, with a detour', function () {
    for (var i = 0; i < 200; i++) {
      var f = E.newGame('summer', i * 977).festivals; eq(f.length, 3);
      eq(Object.keys(f.reduce(function (o, x) { o[x.day] = 1; return o; }, {})).length, 3, 'days'); eq(Object.keys(f.reduce(function (o, x) { o[x.region] = 1; return o; }, {})).length, 3, 'regions');
      eq(f.some(function (x) { return Math.abs(x.day - x.region) >= 2; }), true, 'detour');
    }
  });
  test('a festival pays 6 for an evening there, on its own day only', function () {
    var st = blank(); st.festivals = [{ day: 2, region: 5 }]; put(st, 1, 2, 'gono'); put(st, 2, 0, 'gono'); eq(E.score(st).parts.festivals, 0);
    put(st, 2, 2, 'nyuto'); var t = E.score(st); eq(t.parts.festivals, 6); eq(t.stops.map(function (s) { return s.fest; }), [0, 0, 6]); eq(t.days[2].fest, { region: 5, done: true });
  });
  test('a new board costs 2 coins, keeps every stop and leaves the turn alone', function () {
    var st = blank(); eq(E.redeal(st), false); st.coins = 2; var old = st.board.map(function (b) { return b.id; }), n = st.deck.length;
    eq(E.redeal(st), true); eq([st.coins, st.turn, st.board.length, st.deck.length], [0, 0, 5, n]); eq(st.deck.slice(-5), old); eq(st.board.some(function (b) { return old.indexOf(b.id) >= 0; }), false);
  });
  test('a preview is exactly what the move does', function () {
    ['spring', 'winter'].forEach(function (season, n) {
      var st = E.newGame(season, 31 + n), guard = 0; E.choosePostcards(st, st.offer.slice(0, 2));
      while (st.phase !== 'ready' && guard++ < 60) {
        if (st.phase === 'skies') { E.clearSkies(st, 1); continue; } if (st.phase === 'fortune') { E.fortune(st, st.offer[0]); continue; }
        var d = (guard * 3) % 7, s = guard % 3; while (!E.isEmpty(st, d, s)) { s = (s + 1) % 3; if (s === guard % 3) d = (d + 1) % 7; }
        var rest = guard === 5 || guard === 9, i = 0; while (i < 4 && E.canTake(st, i + 1) && (guard + i) % 3) i++;
        var move = rest ? { type: 'rest', d: d, s: s } : { type: 'take', i: i, d: d, s: s }, copy = JSON.stringify(st), p = E.preview(st, move), was = E.score(st).total;
        eq(JSON.stringify(st), copy, 'state untouched'); if (rest) E.konbini(st, d, s); else E.take(st, i, d, s); eq(E.score(st).total - was, p.delta, 'delta at ' + guard);
        var sum = 0; for (var k in p.parts) sum += p.parts[k]; eq(sum, p.delta, 'parts');
      }
      st.coins = 6; var q = E.preview(st, { type: 'move', from: [0, 0], to: [6, 2] }), w = E.score(st).total; E.rebook(st, [0, 0], [6, 2]); eq(E.score(st).total - w, q.delta, 'move');
    });
  });
  test('a trip saved by the first version still opens', function () {
    var st = E.newGame('spring', 5); st.v = 1; delete st.festivals; eq(E.upgrade(st).v, 2); eq(E.score(st).parts.festivals, 0); eq(E.upgrade(null), null); eq(E.upgrade({ v: 9 }), null);
  });
  test('the parts always add up to the total', function () {
    for (var i = 0; i < 6; i++) { var t = E.score(bot('winter', 50 + i, 1)), n = 0; for (var k in t.parts) n += t.parts[k]; eq(n, t.total); }
  });
  test('every scoring step adds up to its points', function () {
    Object.keys(STN.seasons).forEach(function (s) {
      for (var i = 0; i < 12; i++) {
        var st = bot(s, 700 + i, 1.2); if (i % 3 === 0) { st.days[i % 7].slots[1] = { rest: true }; st.days[6].slots[2] = { rest: true }; } var t = E.score(st), all = 0;
        STN.tally.steps(st, t).forEach(function (p) {
          var n = 0; p.lines.forEach(function (l) { n += l.pts; var v = l.cells.filter(function (c) { return c.v !== null; }); if (v.length) eq(v.reduce(function (a, c) { return a + c.v; }, 0), l.pts, p.key + ' ' + l.name); });
          eq(n, t.parts[p.key], s + ' ' + p.key); eq(p.pts, n, p.key); all += n;
        });
        eq(all, t.total, 'all steps');
      }
    });
  });
  test('every season can be played to the end', function () {
    Object.keys(STN.seasons).forEach(function (s) { for (var i = 0; i < 5; i++) { var st = bot(s, 200 + i, 1); eq(st.phase, 'ready', s); eq(E.score(st).stops.length, 21); } });
  });

  var ol = document.getElementById('out');
  out.forEach(function (o) { var li = document.createElement('li'); li.textContent = o.name + (o.error ? ': ' + o.error : ''); if (o.error) li.className = 'no'; ol.appendChild(li); });
  document.getElementById('sum').textContent = (out.length - fails) + ' of ' + out.length + ' passed';
  window.testResult = { total: out.length, fails: out.filter(function (o) { return o.error; }) };
})();
