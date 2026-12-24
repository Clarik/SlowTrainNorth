/* Slow Train North: the rules. No drawing here; every function takes a plain state object. */
(function () {
  var STN = (window.STN = window.STN || {});
  var DAYS = 7, SLOTS = 3, BOARD = 5, ENERGY = 5, BREAKS = 3, REBOOK = 2, REDEAL = 2, FESTIVAL = 6;
  var STAMPS = [0, 0, 0, 3, 5, 8, 12, 16];

  function rand(st) { // mulberry32, kept in the state so a saved trip continues the same way
    st.rng = (st.rng + 0x6D2B79F5) | 0;
    var t = Math.imul(st.rng ^ (st.rng >>> 15), 1 | st.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(st, list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand(st) * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  function pickWeather(st, odds) {
    var r = rand(st), k;
    for (k in odds) { if (odds[k] && (r -= odds[k]) < 0) return k; }
    return 'cloud';
  }

  /* Three festivals on different evenings in different regions. At least one is well off the straight
     run from south to north, so each trip has its own best route. */
  function pickFestivals(st) {
    for (var tries = 0; tries < 60; tries++) {
      var days = shuffle(st, [0, 1, 2, 3, 4, 5, 6]).slice(0, 3).sort(), used = [], far = 0;
      var list = days.map(function (d) {
        var open = [0, 1, 2, 3, 4, 5, 6].filter(function (r) { return Math.abs(r - d) <= 3 && used.indexOf(r) < 0; });
        var r = open[Math.floor(rand(st) * open.length)]; used.push(r); if (Math.abs(r - d) >= 2) far++;
        return { day: d, region: r };
      });
      if (far >= 1 && far <= 2) return list;
    }
    return list;
  }

  function newGame(season, seed) {
    var s = STN.seasons[season];
    var st = { v: 2, season: season, seed: seed, rng: seed | 0, coins: s.coins, breaks: BREAKS, capBonus: 0, freePicks: 0,
      turn: 0, phase: 'postcards', postcards: [], perks: {}, pending: [], days: [], board: [] };
    st.deck = shuffle(st, STN.stopIds);
    st.cardDeck = shuffle(st, Object.keys(STN.postcards));
    st.offer = st.cardDeck.splice(0, 4);
    for (var d = 0; d < DAYS; d++) st.days.push({ weather: pickWeather(st, s.odds), slots: [null, null, null] });
    refill(st);
    st.festivals = pickFestivals(st);
    return st;
  }
  /* Trips saved by the first version had no festivals. They carry on without them. */
  function upgrade(st) {
    if (!st || typeof st !== 'object' || !Array.isArray(st.days) || !Array.isArray(st.board) || !STN.seasons[st.season]) return null;
    if (st.v === 1) { st.v = 2; st.festivals = []; }
    return st.v === 2 ? st : null;
  }
  function refill(st) { while (st.board.length < BOARD && st.deck.length) st.board.push({ id: st.deck.shift(), coins: 0 }); }

  function choosePostcards(st, ids) {
    if (st.phase !== 'postcards' || ids.length !== 2 || ids[0] === ids[1]) return false;
    if (!ids.every(function (i) { return st.offer.indexOf(i) >= 0; })) return false;
    st.postcards = ids.slice(); st.offer = []; st.phase = 'plan';
    return true;
  }

  function cost(st, i) { return st.freePicks > 0 ? 0 : i; }
  function canTake(st, i) { return st.phase === 'plan' && !!st.board[i] && st.coins >= cost(st, i); }
  function isEmpty(st, d, s) { return !!st.days[d] && s >= 0 && s < SLOTS && !st.days[d].slots[s]; }

  function take(st, i, d, s) {
    if (!canTake(st, i) || !isEmpty(st, d, s)) return null;
    var ev = { paid: [], gained: st.board[i].coins, id: st.board[i].id };
    if (st.freePicks > 0) st.freePicks--;
    else for (var k = 0; k < i; k++) { st.board[k].coins++; st.coins--; ev.paid.push(k); }
    st.coins += ev.gained;
    st.board.splice(i, 1);
    st.days[d].slots[s] = { id: ev.id };
    refill(st);
    ev.perk = checkPerks(st, STN.stops[ev.id].kind);
    endTurn(st);
    return ev;
  }
  function konbini(st, d, s) {
    if (st.phase !== 'plan' || st.breaks < 1 || !isEmpty(st, d, s)) return null;
    st.breaks--; st.coins += 3;
    st.days[d].slots[s] = { rest: true };
    var gone = st.board.splice(0, 2);
    gone.forEach(function (c) { st.coins += c.coins; });
    refill(st); endTurn(st);
    return { gone: gone };
  }
  /* Pay to send the whole board to the back of the line and see 5 new stops. */
  function canRedeal(st) { return st.phase === 'plan' && st.coins >= REDEAL && st.deck.length >= BOARD; }
  function redeal(st) {
    if (!canRedeal(st)) return false;
    st.coins -= REDEAL;
    st.board.splice(0).forEach(function (b) { st.deck.push(b.id); });
    refill(st);
    return true;
  }
  function kindCount(st, k) {
    var n = 0;
    st.days.forEach(function (d) { d.slots.forEach(function (c) { if (c && c.id && STN.stops[c.id].kind === k) n++; }); });
    return n;
  }
  function checkPerks(st, k) {
    if (st.perks[k] || kindCount(st, k) < 3) return null;
    st.perks[k] = true;
    if (k === 'F') st.coins += 4;
    if (k === 'B') st.capBonus += 1;
    if (k === 'M') st.freePicks += 2;
    if (k === 'N') st.pending.push('skies');
    if (k === 'H') { st.offer = st.cardDeck.splice(0, 3); st.pending.push('fortune'); }
    return k;
  }
  function endTurn(st) {
    st.turn++;
    st.phase = st.pending.length ? st.pending[0] : planned(st) ? 'ready' : 'plan';
  }
  function resolve(st) { st.pending.shift(); st.phase = st.pending.length ? st.pending[0] : planned(st) ? 'ready' : 'plan'; }
  function clearSkies(st, d) {
    if (st.phase !== 'skies' || !st.days[d]) return false;
    st.days[d].weather = 'sun'; resolve(st); return true;
  }
  function fortune(st, id) {
    if (st.phase !== 'fortune' || st.offer.indexOf(id) < 0) return false;
    st.postcards.push(id); st.offer = []; resolve(st); return true;
  }
  function planned(st) { return st.days.every(function (d) { return d.slots.every(Boolean); }); }

  function canRebook(st) { return (st.phase === 'plan' || st.phase === 'ready') && st.coins >= REBOOK; }
  function rebook(st, a, b) {
    if (!canRebook(st) || (a[0] === b[0] && a[1] === b[1])) return false;
    var A = st.days[a[0]].slots, B = st.days[b[0]].slots, x = A[a[1]];
    if (!x) return false;
    A[a[1]] = B[b[1]]; B[b[1]] = x;
    st.coins -= REBOOK;
    st.phase = planned(st) ? 'ready' : 'plan';
    return true;
  }

  function dayLimit(st, d) { return ENERGY + st.capBonus - (st.season === 'winter' && st.days[d].weather === 'snow' ? 1 : 0); }

  /* Scores the itinerary as it stands, so the same function serves the live total and the finale. */
  function score(st) {
    var t = { stops: [], days: [], coins: st.coins, breaksUsed: BREAKS - st.breaks }, prev = null, total = 0;
    var parts = { stops: 0, time: 0, weather: 0, days: 0, festivals: 0, energy: 0, stamps: 0, regions: 0, ends: 0, postcards: 0, coins: 0 };
    st.days.forEach(function (day, di) {
      var D = { index: di, weather: day.weather, used: 0, rail: 0, filled: 0, limit: dayLimit(st, di), pts: 0, fest: null };
      var here = [], first = true;
      day.slots.forEach(function (c, si) {
        if (!c) return;
        D.filled++;
        if (c.rest) { D.used -= 1; return; }
        var x = STN.stops[c.id], S = { id: c.id, day: di, slot: si, kind: x.kind, region: x.region, outdoor: x.outdoor,
          weather: day.weather, baseEnergy: x.energy, energy: x.energy, base: x.pts, hop: 0, fest: 0 };
        if (st.season === 'summer' && x.outdoor && si === 1) S.energy += 1;
        if (prev !== null) {
          S.hop = Math.abs(x.region - prev);
          S.railCost = first ? Math.max(0, S.hop - 1) : S.hop; // the night train covers one region for free
        } else S.railCost = 0;
        S.onTime = x.times.indexOf(si) >= 0;
        S.timePts = S.onTime ? 2 + (st.season === 'autumn' && x.kind === 'N' ? 1 : 0) : 0;
        S.weatherPts = 0;
        if (x.outdoor) S.weatherPts += { sun: 1, cloud: 0, rain: -2, snow: -1 }[day.weather];
        if (x.kind === 'B') S.weatherPts += { sun: 0, cloud: 0, rain: 1, snow: 2 }[day.weather];
        S.pts = S.base + S.timePts + S.weatherPts;
        D.used += S.energy + S.railCost; D.rail += S.railCost; D.pts += S.pts;
        parts.stops += S.base; parts.time += S.timePts; parts.weather += S.weatherPts;
        prev = x.region; first = false; here.push(S); t.stops.push(S);
      });
      var fest = (st.festivals || []).filter(function (f) { return f.day === di; })[0];
      if (fest) {
        var guest = here.filter(function (s) { return s.slot === 2 && s.region === fest.region; })[0];
        D.fest = { region: fest.region, done: !!guest };
        if (guest) { guest.fest = FESTIVAL; D.pts += FESTIVAL; parts.festivals += FESTIVAL; }
      }
      D.over = Math.max(0, D.used - D.limit);
      D.unhurried = D.filled === 3 && here.length >= 2 && here.every(function (s) { return s.region === here[0].region; });
      D.varied = here.length === 3 && here[0].kind !== here[1].kind && here[1].kind !== here[2].kind && here[0].kind !== here[2].kind;
      D.bonus = (D.unhurried ? 4 : 0) + (D.varied ? 2 : 0);
      D.penalty = D.over * -3;
      D.pts += D.bonus + D.penalty;
      parts.days += D.bonus; parts.energy += D.penalty;
      t.days.push(D);
    });
    t.kinds = {};
    STN.kindOrder.forEach(function (k) {
      var n = t.stops.filter(function (s) { return s.kind === k; }).length;
      t.kinds[k] = { n: n, pts: STAMPS[Math.min(n, 7)] };
      parts.stamps += t.kinds[k].pts;
    });
    t.regions = STN.regions.map(function (_, r) { return t.stops.some(function (s) { return s.region === r; }); });
    var seen = t.regions.filter(Boolean).length;
    parts.regions = seen * 2 + (seen === 7 ? 4 : 0);
    var full = planned(st), one = st.days[0].slots[0], last = t.stops[t.stops.length - 1];
    t.startOk = !!t.stops.length && t.stops[0].day === 0 && t.stops[0].region === 0 && !!one;
    t.endOk = full && !!last && last.region === 6;
    parts.ends = (t.startOk ? 3 : 0) + (t.endOk ? 3 : 0);
    t.postcards = st.postcards.map(function (id) {
      var p = STN.postcards[id], r = p.check(t), ok = r[0] >= r[1];
      if (ok) parts.postcards += p.pts;
      return { id: id, have: Math.min(r[0], r[1]), need: r[1], done: ok, pts: p.pts };
    });
    parts.coins = Math.floor(st.coins / 3);
    for (var k in parts) total += parts[k];
    t.parts = parts; t.total = total;
    return t;
  }

  function clone(st) { return JSON.parse(JSON.stringify(st)); }
  /* Plays a move on a copy, so the answer includes coins, rewards and everything else the move changes.
     move: { type: 'take', i, d, s }, { type: 'rest', d, s } or { type: 'move', from: [d, s], to: [d, s] } */
  function preview(st, move, before) {
    var c = clone(st), ok = move.type === 'take' ? take(c, move.i, move.d, move.s) : move.type === 'rest' ? konbini(c, move.d, move.s) : rebook(c, move.from, move.to);
    if (!ok) return null;
    before = before || score(st);
    var after = score(c), parts = {};
    for (var k in after.parts) if (after.parts[k] !== before.parts[k]) parts[k] = after.parts[k] - before.parts[k];
    return { delta: after.total - before.total, parts: parts, after: after, perk: ok.perk || null };
  }

  STN.ranks = [
    [0, 'Missed the Connection'], [115, 'Day Tripper'], [140, 'Window-Seat Regular'],
    [160, 'Seasoned Traveller'], [180, 'Friend of the Railway'], [200, 'Legend of the Line']
  ];
  function rank(n) { var r = STN.ranks[0]; STN.ranks.forEach(function (x) { if (n >= x[0]) r = x; }); return r[1]; }

  function nextRank(n) { return STN.ranks.filter(function (x) { return x[0] > n; })[0] || null; }

  STN.engine = { newGame: newGame, nextRank: nextRank, choosePostcards: choosePostcards, cost: cost, canTake: canTake, isEmpty: isEmpty, take: take,
    konbini: konbini, clearSkies: clearSkies, fortune: fortune, canRebook: canRebook, rebook: rebook, planned: planned,
    score: score, preview: preview, redeal: redeal, canRedeal: canRedeal, upgrade: upgrade, clone: clone, REDEAL: REDEAL, FESTIVAL: FESTIVAL, BREAKS: BREAKS, rank: rank, dayLimit: dayLimit, STAMPS: STAMPS,
    DAYS: DAYS, SLOTS: SLOTS, BOARD: BOARD, REBOOK: REBOOK };
})();
