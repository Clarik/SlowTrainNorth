/* Slow Train North: the title screen and the planning table. */
(function () {
  var STN = window.STN, E = STN.engine, A = STN.audio, icon = STN.icon;
  var $ = function (id) { return document.getElementById(id); };
  var st = null, sel = null, busy = false, scene, drag = null, season = 'spring', shown = { score: null, coins: null }, toastTimer;
  STN.calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('stn.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { if (v === null) localStorage.removeItem('stn.' + k); else localStorage.setItem('stn.' + k, JSON.stringify(v)); } catch (e) { /* storage off: play on */ } }
  };
  STN.store = store;
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function signed(n) { return n > 0 ? '+' + n : n < 0 ? '−' + -n : '0'; }
  function seal(k) { return '<span class="seal" style="--k:' + STN.kinds[k].color + '" lang="ja" title="' + STN.kinds[k].name + '">' + STN.kinds[k].jp + '</span>'; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, STN.calm ? 0 : ms); }); }
  function anim(e, frames, opt) { if (STN.calm) opt.duration = 1; return e.animate(frames, opt).finished.catch(function () {}); }
  STN.dom = { $: $, el: el, seal: seal, signed: signed, plural: plural, wait: wait, anim: anim };

  function show(id) {
    ['title', 'game', 'trip'].forEach(function (s) { $(s).hidden = s !== id; });
    if (id === 'title') { scene.start(); renderTitle(); } else scene.stop();
    hideTip(); window.scrollTo(0, 0);
  }

  /* Title */
  function renderTitle() {
    var best = store.get('best', {}), save = store.get('save', null), colors = { spring: '#D9708C', summer: '#2F7FB8', autumn: '#D8622F', winter: '#4E6C8C' };
    $('seasons').innerHTML = '';
    Object.keys(STN.seasons).forEach(function (k) {
      var s = STN.seasons[k], b = el('button', 'ticket', '<b>' + s.name + '</b><small>' + s.text + '</small>' + (best[k] ? '<small class="best">Best ' + best[k] + '</small>' : ''));
      b.dataset.jp = s.jp; b.dataset.season = k; b.style.setProperty('--tk', colors[k]); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', k === season); b.tabIndex = k === season ? 0 : -1;
      b.onclick = function () { pickSeason(k); };
      $('seasons').appendChild(b);
    });
    $('btnContinue').hidden = !save;
    $('btnContinue').className = 'btn' + (save ? ' main' : ''); $('btnStart').className = 'btn' + (save ? '' : ' main');
    $('btnStart').textContent = save ? 'Start a new trip' : 'Start the trip';
  }
  function pickSeason(k) {
    season = k; A.unlock(); A.play('pick'); scene.season = k; scene.snowy = k === 'winter'; scene.sea = k === 'summer'; scene.wantHour = { spring: 0.25, summer: 1, autumn: 1.75, winter: 0.7 }[k];
    [].forEach.call($('seasons').children, function (b) { var on = b.dataset.season === k; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on) b.focus({ preventScroll: true }); });
  }
  $('seasons').addEventListener('keydown', function (e) {
    var ks = Object.keys(STN.seasons), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); pickSeason(ks[(ks.indexOf(season) + d + ks.length) % ks.length]);
  });

  function begin(seasonKey, seed) {
    A.unlock(); st = E.newGame(seasonKey, seed === undefined ? Math.floor(Math.random() * 2147483647) : seed);
    sel = null; busy = false; shown = { score: null, coins: null }; $('week').innerHTML = ''; $('board').innerHTML = '';
    save(); show('game'); render(); dealIn(); choosePostcards();
  }
  function resume(s) {
    st = s; sel = null; busy = false; shown = { score: null, coins: null }; $('week').innerHTML = ''; $('board').innerHTML = ''; A.unlock();
    show('game'); render(); dealIn();
    if (st.phase === 'postcards') choosePostcards(); else if (st.phase === 'fortune') pickFortune();
  }
  function save() { store.set('save', st); }

  /* Table */
  function render() {
    var t = E.score(st), before = E.score(st).total;
    $('seasonTag').textContent = STN.seasons[st.season].name + ' trip';
    count($('coins'), 'coins', st.coins); count($('score'), 'score', t.total); $('scoreWord').textContent = t.total === 1 ? 'point' : 'points'; $('coinWord').textContent = st.coins === 1 ? 'coin' : 'coins';
    renderWeek(t); renderBoard(); renderActions(); renderSide(t); say(before);
    $('game').classList.toggle('picking', !!sel && sel.type !== 'move');
    $('game').classList.toggle('moving-any', !!sel && sel.type === 'move');
  }
  function count(e, key, to) { // numbers tick to their new value
    var from = shown[key]; shown[key] = to;
    if (from === null || from === to || STN.calm) { e.textContent = to; return; }
    var t0 = performance.now(); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump');
    (function f(now) { var u = Math.min(1, Math.max(0, (now - t0) / 450)); if (shown[key] !== to) return; e.textContent = Math.round(from + (to - from) * u); if (u < 1) requestAnimationFrame(f); })(t0);
  }

  function renderWeek(t) {
    var week = $('week');
    if (!week.children.length) st.days.forEach(function (_, d) {
      var day = el('div', 'day'); day.appendChild(el('div', 'sign'));
      for (var s = 0; s < 3; s++) { var x = el('div', 'slot'); x.dataset.d = d; x.dataset.s = s; day.appendChild(x); }
      day.appendChild(el('div', 'foot')); week.appendChild(day);
    });
    var pick = sel && sel.type !== 'move' ? (sel.type === 'rest' ? null : st.board[sel.i].id) : undefined;
    st.days.forEach(function (day, d) {
      var D = t.days[d], node = week.children[d], regs = t.stops.filter(function (s) { return s.day === d; }).map(function (s) { return s.region; }), skies = st.phase === 'skies';
      var uniq = regs.filter(function (r, i) { return regs.indexOf(r) === i; }), col = uniq.map(function (r) { return STN.regions[r].color; });
      var sign = node.children[0];
      if ((sign.tagName === 'BUTTON') !== skies) { var ns = el(skies ? 'button' : 'div', 'sign'); node.replaceChild(ns, sign); sign = ns; sign._k = ''; }
      var w = STN.weather[day.weather], html = '<span class="jp" lang="ja">' + STN.weekJp[d] + '</span><span class="nm"><b>' + STN.week[d] + '</b><small>' + (uniq.length ? uniq.map(function (r) { return STN.regions[r].short || STN.regions[r].name; }).join(', ') : w.name) + '</small></span><span class="wx wx-' + day.weather + '" title="' + w.name + ': ' + w.text + '">' + icon(day.weather) + '</span><span class="ln"></span>';
      if (sign._k !== html) { sign.innerHTML = html; sign._k = html; }
      sign.style.setProperty('--reg', col.length > 1 ? 'linear-gradient(90deg,' + col.join(',') + ')' : col[0] || '#A9B8B4');
      if (skies) { sign.setAttribute('aria-label', 'Make ' + STN.week[d] + ' sunny (now ' + w.name + ')'); sign.onclick = function () { doSkies(d); }; }
      day.slots.forEach(function (c, s) { renderSlot(node.children[s + 1], c, d, s, t, pick); });
      var pips = '', n = Math.max(D.limit, D.used), i;
      for (i = 0; i < Math.min(n, 12); i++) pips += '<i class="' + (i >= D.limit ? 'over' : i < D.used ? 'on' : '') + '"></i>';
      node.children[4].innerHTML = '<span title="Energy used of ' + D.limit + '" style="display:inline-flex;align-items:center">' + icon('bolt') + '</span><span class="pips">' + pips + '</span>' + (D.over ? '<span class="bad">' + signed(D.penalty) + '</span>' : D.bonus ? '<span title="Day bonus">' + signed(D.bonus) + '</span>' : '') + '<b title="Points this day">' + (D.pts < 0 ? signed(D.pts) : D.pts) + '</b>';
      node.children[4].setAttribute('aria-label', STN.week[d] + ': energy ' + D.used + ' of ' + D.limit + ', ' + D.pts + ' points');
    });
  }
  function renderSlot(box, c, d, s, t, pick) {
    var where = STN.week[d] + ' ' + STN.times[s].toLowerCase(), moving = sel && sel.type === 'move';
    if (!c) {
      var gain = pick !== undefined ? E.preview(st, pick, d, s) : 0, fit = pick ? STN.stops[pick].times.indexOf(s) >= 0 : false;
      if (box._k !== 'empty') { box.innerHTML = ''; var b0 = el('button', 'slot'); box.appendChild(b0); box._k = 'empty'; b0.onclick = function () { clickSlot(d, s); }; }
      var b = box.firstChild; b.className = 'slot empty' + (fit ? ' fit' : '') + (gain < 0 ? ' minus' : '');
      b.innerHTML = '<span class="gain">' + signed(gain) + '</span>' + icon(STN.timeIcon[s], 't') + '<span>' + (fit ? 'Best time' : STN.times[s]) + '</span>';
      b.disabled = !sel; b.setAttribute('aria-label', where + ', empty' + (pick !== undefined ? ', ' + signed(gain) + ' points' : ''));
      box.className = 'slot'; return;
    }
    var key = c.rest ? 'rest' : c.id;
    if (box._k !== key) {
      box._k = key; box.innerHTML = '';
      var e = el('button', 'stop' + (c.rest ? ' rest' : ''));
      if (c.rest) e.innerHTML = icon('cup') + '<span>Konbini break</span>';
      else e.innerHTML = '<img alt="" src="' + STN.art.url(c.id) + '">' + seal(STN.stops[c.id].kind) + '<span class="worth"></span><span class="marks"></span><span class="cap">' + STN.stops[c.id].name + '</span>';
      e.onclick = function () { clickSlot(d, s); };
      if (!c.rest) { e.onmouseenter = function () { stopTip(e, d, s); }; e.onfocus = function () { if (e.matches(':focus-visible')) stopTip(e, d, s); }; e.onmouseleave = e.onblur = hideTip; }
      box.appendChild(e); box.appendChild(el('span', 'hop'));
    }
    box.className = 'slot full' + (moving && sel.d === d && sel.s === s ? ' moving' : '');
    var S = c.rest ? null : t.stops.filter(function (x) { return x.day === d && x.slot === s; })[0], hop = box.querySelector('.hop');
    hop.hidden = !S || !S.railCost; if (S && S.railCost) { hop.innerHTML = icon('train') + ' ' + S.railCost; hop.title = 'Train ride: ' + S.railCost + ' energy'; }
    if (S) {
      box.querySelector('.worth').textContent = S.pts < 0 ? signed(S.pts) : S.pts;
      box.querySelector('.marks').innerHTML = '<span class="' + (S.onTime ? 'ok' : 'no') + '">' + icon(S.onTime ? 'check' : STN.timeIcon[STN.stops[c.id].times[0]]) + '</span>' + (S.weatherPts ? '<span class="' + (S.weatherPts > 0 ? 'ok' : 'no') + '">' + icon(S.weather) + '</span>' : '');
      box.firstChild.setAttribute('aria-label', where + ': ' + STN.stops[c.id].name + ', ' + S.pts + ' points');
    } else box.firstChild.setAttribute('aria-label', where + ': Konbini break');
  }

  function facts(x) {
    return '<span class="pts">' + plural(x.pts, 'pt') + '</span><span class="' + (x.energy < 0 ? 'rest' : '') + '" title="' + (x.energy < 0 ? 'Restores' : 'Costs') + ' energy">' + icon('bolt') + (x.energy < 0 ? '+' + -x.energy : x.energy) + '</span><span title="Best time: ' + x.times.map(function (i) { return STN.times[i]; }).join(' or ') + '">' + x.times.map(function (i) { return icon(STN.timeIcon[i]); }).join('') + '</span>' + (x.outdoor ? '<span title="Outdoors: weather matters">' + icon('leaf') + '</span>' : '');
  }
  function renderBoard() {
    var board = $('board'), old = {}; [].forEach.call(board.children, function (n) { old[n.dataset.id] = n; });
    st.board.forEach(function (b, i) {
      var x = STN.stops[b.id], n = old[b.id], c = E.cost(st, i), poor = !E.canTake(st, i);
      if (!n) {
        n = el('button', 'offer', '<span class="pic"><img alt="" draggable="false" src="' + STN.art.url(b.id) + '"><span class="fare"></span><span class="pile" hidden></span>' + seal(x.kind) + '</span><span class="txt"><span class="where">' + x.town + ', ' + (STN.regions[x.region].short || STN.regions[x.region].name) + '</span><span class="name">' + x.name + '</span><span class="facts">' + facts(x) + '</span></span>');
        n.dataset.id = b.id; n.style.setProperty('--reg', STN.regions[x.region].color); n._new = true;
        n.addEventListener('pointerdown', function (e) { startDrag(e, n); });
        n.onclick = function () { if (n._dragged) { n._dragged = false; return; } clickOffer(n.dataset.id); };
        n.onmouseenter = function () { if (!drag) offerTip(n, x); }; n.onmouseleave = n.onblur = hideTip; n.onfocus = function () { if (n.matches(':focus-visible')) offerTip(n, x); };
      }
      delete old[b.id];
      n.classList.toggle('poor', poor); n.setAttribute('aria-disabled', poor); n.classList.toggle('sel', !!sel && sel.type === 'board' && sel.i === i); n.setAttribute('aria-pressed', !!sel && sel.type === 'board' && sel.i === i);
      n.querySelector('.fare').textContent = c ? plural(c, 'coin') : 'Free';
      var p = n.querySelector('.pile'); p.hidden = !b.coins; p.textContent = '+' + b.coins; p.title = 'Take this stop to collect ' + plural(b.coins, 'coin');
      n.setAttribute('aria-label', x.name + ', ' + x.town + '. ' + STN.kinds[x.kind].name + ', ' + plural(x.pts, 'point') + ', ' + (x.energy < 0 ? 'restores ' + -x.energy : 'costs ' + x.energy) + ' energy, best in the ' + x.times.map(function (q) { return STN.times[q].toLowerCase(); }).join(' or ') + '. ' + (c ? 'Costs ' + plural(c, 'coin') : 'Free') + (b.coins ? ', holds ' + plural(b.coins, 'coin') : ''));
      if (board.children[i] !== n) board.insertBefore(n, board.children[i] || null);
    });
    for (var k in old) old[k].remove();
  }
  function renderActions() {
    var box = $('actions');
    if (st.phase === 'ready') {
      box.innerHTML = '<button class="act go" id="goTrip"><b>' + icon('train') + 'Depart</b>Your week is full. Take the trip and count the points.</button>';
      $('goTrip').onclick = depart;
    } else {
      box.innerHTML = '<button class="act" id="actRest"><b>' + icon('cup') + 'Konbini break</b>Fill a slot with a rest: 3 coins and 1 energy back. ' + (st.breaks ? st.breaks + ' left.' : 'None left.') + '</button>';
      $('actRest').disabled = st.phase !== 'plan' || !st.breaks; $('actRest').classList.toggle('sel', !!sel && sel.type === 'rest');
      $('actRest').onclick = function () { if (busy) return; sel = sel && sel.type === 'rest' ? null : { type: 'rest' }; A.play('pick'); render(); };
    }
    var m = el('button', 'act', '<b>' + icon('swap') + 'Rebook</b>Select a placed stop, then a new slot. 2 coins.'); m.disabled = !E.canRebook(st) || !st.turn;
    m.onclick = function () { say(null, 'Select a stop in your week to move it.'); A.play('pick'); }; box.appendChild(m);
  }
  function renderSide(t) {
    drawMap($('map'), t);
    $('stamps').innerHTML = STN.kindOrder.map(function (k) {
      var K = STN.kinds[k], n = t.kinds[k].n, dots = ''; for (var i = 0; i < 7; i++) dots += '<i class="' + (i < n ? 'on' : '') + (i === 2 && !st.perks[k] ? ' key' : '') + '"></i>';
      return '<div class="srow' + (n ? ' any' : '') + '" style="--k:' + K.color + '" title="At 3 stamps: ' + K.perk + '. ' + K.perkText + '">' + seal(k) + '<div>' + K.name + (st.perks[k] ? '' : ', at 3: ' + K.perk.toLowerCase()) + '<div class="dots">' + dots + '</div></div><b>' + (t.kinds[k].pts || '') + '</b></div>';
    }).join('');
    $('cards').innerHTML = st.postcards.length ? t.postcards.map(postcardRow).join('') : '<div class="pc"><span>None chosen yet</span></div>';
  }
  function postcardRow(p) { var c = STN.postcards[p.id]; return '<div class="pc' + (p.done ? ' done' : '') + '"><span>' + c.text + '</span><small>' + c.to + '</small><span class="p">' + p.pts + '<small>' + p.have + '/' + p.need + '</small></span></div>'; }

  function drawMap(svg, t, live) {
    svg.setAttribute('viewBox', '0 0 ' + STN.map.w + ' ' + STN.map.h);
    if (!svg.firstChild) {
      var lab = [[50, 288, ''], [92, 262, ''], [106, 202, 'end'], [112, 181, 'end'], [206, 222, ''], [208, 150, ''], [150, 40, 'end']];
      svg.innerHTML = '<path class="land" d="' + STN.map.path + '"/>' + STN.regions.map(function (r, i) { return '<text class="rlab" data-r="' + i + '" x="' + lab[i][0] + '" y="' + lab[i][1] + '" text-anchor="' + (lab[i][2] || 'start') + '">' + (r.short || r.name) + '</text>'; }).join('') + '<path class="route"/><g class="pins"></g>';
    }
    var pts = t.stops.map(function (s) { var x = STN.stops[s.id]; return STN.map.project(x.lon, x.lat); });
    [].forEach.call(svg.querySelectorAll('.rlab'), function (e) { e.classList.toggle('seen', t.regions[+e.dataset.r]); });
    svg.querySelector('.route').setAttribute('d', pts.length ? 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') : '');
    svg.querySelector('.pins').innerHTML = pts.map(function (p, i) { return '<circle class="pin" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (live ? 3 : 4) + '" fill="' + STN.regions[t.stops[i].region].color + '"/>'; }).join('');
    return pts;
  }
  STN.drawMap = drawMap; STN.postcardRow = postcardRow;

  function say(_, text) {
    var left = 21 - st.turn, m = text;
    if (!m) {
      if (st.phase === 'skies') m = 'Clear skies! Choose the day that turns sunny.';
      else if (st.phase === 'ready') m = 'All 21 slots are full. Ready to depart.';
      else if (sel && sel.type === 'board') m = 'Choose a day and time for ' + STN.stops[st.board[sel.i].id].name + '.';
      else if (sel && sel.type === 'rest') m = 'Choose a slot for your break.';
      else if (sel && sel.type === 'move') m = 'Choose where this stop should go. It costs 2 coins.';
      else m = st.freePicks ? 'Reserved seat: your next ' + (st.freePicks === 1 ? 'stop is' : st.freePicks + ' stops are') + ' free.' : 'Choose a stop to add to your week.';
    }
    var e = $('say'); if (e.textContent !== m) { e.textContent = m; e.classList.remove('roll'); void e.offsetWidth; e.classList.add('roll'); }
    $('turn').textContent = left ? 'Stop ' + (st.turn + 1) + ' of 21' : 'Week planned'; $('deckLeft').textContent = st.deck.length + ' stops in the deck';
  }

  /* Tooltips */
  var tipTimer, hover = !window.matchMedia || matchMedia('(hover: hover)').matches;
  function placeTip(target, html, above) { // waits a moment so it never flashes up while you are choosing
    clearTimeout(tipTimer); if (!hover) return;
    tipTimer = setTimeout(function () {
      if (!target.isConnected || drag || busy) return;
      var t = $('tip'); t.innerHTML = html; t.hidden = false;
      var r = target.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight, x = above ? r.left : r.right + 10, y = above ? r.top - h - 10 : r.top;
      if (!above && x + w > innerWidth - 8) x = r.left - w - 10;
      t.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px'; t.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + 'px';
    }, 420);
  }
  function hideTip() { clearTimeout(tipTimer); $('tip').hidden = true; }
  function offerTip(n, x) {
    placeTip(n, '<h3>' + x.name + '</h3><div class="w">' + x.town + ', ' + STN.regions[x.region].name + '</div><p>' + x.line + '</p><table><tr><td>Kind</td><td>' + STN.kinds[x.kind].name + '</td></tr><tr><td>Best time</td><td>' + x.times.map(function (i) { return STN.times[i]; }).join(' or ') + '</td></tr><tr><td>Energy</td><td>' + (x.energy < 0 ? 'restores ' + -x.energy : 'costs ' + x.energy) + '</td></tr><tr><td>Weather</td><td>' + (x.outdoor ? 'outdoors' : 'indoors') + '</td></tr></table>', true);
  }
  function stopTip(n, d, s) {
    var S = E.score(st).stops.filter(function (q) { return q.day === d && q.slot === s; })[0]; if (!S) return; var x = STN.stops[S.id], w = STN.weather[S.weather].name;
    placeTip(n, '<h3>' + x.name + '</h3><div class="w">' + x.town + ', ' + STN.regions[x.region].name + '</div><p>' + x.line + '</p><table><tr><td>Stop</td><td>' + S.base + '</td></tr><tr><td>' + (S.onTime ? 'Best time' : 'Best in the ' + x.times.map(function (i) { return STN.times[i].toLowerCase(); }).join(' or ')) + '</td><td>' + signed(S.timePts) + '</td></tr>' + (S.weatherPts ? '<tr><td>' + w + '</td><td>' + signed(S.weatherPts) + '</td></tr>' : '') + '<tr><td>Energy' + (S.railCost ? ', with the train' : '') + '</td><td>' + (S.energy < 0 ? 'restores ' + -S.energy : S.energy) + (S.railCost ? ' and ' + S.railCost : '') + '</td></tr></table>');
  }

  /* Choosing and placing */
  function clickOffer(id) {
    if (busy || st.phase !== 'plan') return; hideTip(); var i = st.board.findIndex(function (b) { return b.id === id; });
    if (!E.canTake(st, i)) { A.play('no'); say(null, 'You need ' + plural(E.cost(st, i), 'coin') + ' for that stop.'); return; }
    sel = sel && sel.type === 'board' && sel.i === i ? null : { type: 'board', i: i }; A.play('pick'); render();
  }
  function clickSlot(d, s) {
    if (busy) return; hideTip(); var full = !!st.days[d].slots[s];
    if (sel && sel.type === 'move') {
      if (sel.d === d && sel.s === s) { sel = null; A.play('pick'); render(); return; }
      return doRebook([sel.d, sel.s], [d, s]);
    }
    if (!sel && full) {
      if (!E.canRebook(st)) { A.play('no'); say(null, 'Moving a stop costs 2 coins.'); return; }
      sel = { type: 'move', d: d, s: s }; A.play('pick'); render(); return;
    }
    if (full) { A.play('no'); say(null, 'That slot is taken.'); return; }
    if (sel && sel.type === 'board') doTake(sel.i, d, s); else if (sel && sel.type === 'rest') doRest(d, s);
  }
  function slotBox(d, s) { return $('week').children[d].children[s + 1]; }
  function rect(e) { return e.getBoundingClientRect(); }

  function boardRects() { var o = {}; [].forEach.call($('board').children, function (n) { o[n.dataset.id] = rect(n); }); return o; }
  function slideBoard(old) { // cards close the gap, new ones flip in
    [].forEach.call($('board').children, function (n, i) {
      var r = rect(n), o = old[n.dataset.id];
      if (o) { if (Math.abs(o.left - r.left) > 1) anim(n, [{ transform: 'translateX(' + (o.left - r.left) + 'px)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' }); }
      else anim(n, [{ transform: 'perspective(700px) rotateX(-92deg)', opacity: 0.3 }, { transform: 'perspective(700px) rotateX(14deg)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 480, delay: 120 + i * 40, easing: 'ease-out', fill: 'backwards' });
    });
  }
  function dealIn() {
    slideBoard({}); A.play('flap');
    [].forEach.call($('week').children, function (d, i) { anim(d, [{ opacity: 0, transform: 'translateY(-22px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 45, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards' }); });
  }
  function flyCard(id, from, to) {
    var g = el('div', 'ghost', '<img alt="" src="' + STN.art.url(id) + '">'); $('fly').appendChild(g);
    g.style.cssText = 'left:0;top:0;width:' + to.width + 'px;height:' + to.height + 'px;transform-origin:0 0';
    var k = from.width / to.width, mx = (from.left + to.left) / 2, my = Math.min(from.top, to.top) - 46, tilt = to.left > from.left ? 7 : -7;
    return anim(g, [{ transform: 'translate(' + from.left + 'px,' + from.top + 'px) scale(' + k + ')' }, { transform: 'translate(' + mx + 'px,' + my + 'px) scale(' + (k + 1.25) / 2 + ') rotate(' + tilt + 'deg)', offset: 0.5 }, { transform: 'translate(' + to.left + 'px,' + to.top + 'px) scale(1)' }], { duration: 460, easing: 'cubic-bezier(.35,.1,.3,1)' }).then(function () { g.remove(); });
  }
  function flyCoins(from, to, n, delay) {
    if (STN.calm) return; for (var i = 0; i < Math.min(n, 6); i++) (function (i) {
      var c = el('i', 'fcoin'); $('fly').appendChild(c); var a = [from.left + from.width / 2, from.top + from.height / 2], b = [to.left + to.width / 2, to.top + to.height / 2];
      c.style.opacity = 0; c.animate([{ opacity: 1, transform: 'translate(' + a[0] + 'px,' + a[1] + 'px)' }, { opacity: 1, transform: 'translate(' + (a[0] + b[0]) / 2 + 'px,' + (Math.min(a[1], b[1]) - 60 - i * 8) + 'px) scale(1.25)', offset: 0.5 }, { opacity: 1, transform: 'translate(' + b[0] + 'px,' + b[1] + 'px) scale(.8)' }], { duration: 520, delay: (delay || 0) + i * 70, easing: 'ease-in-out' }).finished.then(function () { c.remove(); if (i === 0) A.play('coin'); });
    })(i);
  }
  function thud(d, s, kind) {
    var box = slotBox(d, s), e = box.firstChild, r = rect(box); A.play('place');
    anim(e, [{ transform: 'scale(1.13)' }, { transform: 'scale(.965)', offset: 0.45 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    var sl = e.querySelector('.seal'); if (sl) anim(sl, [{ transform: 'scale(3.4) rotate(-26deg)', opacity: 0 }, { transform: 'scale(.86)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 360, delay: 90, easing: 'ease-in', fill: 'backwards' });
    if (kind) { var ring = el('div', 'ring'); ring.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px'; $('fly').appendChild(ring); anim(ring, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.2)' }], { duration: 420, easing: 'ease-out' }).then(function () { ring.remove(); }); }
  }

  async function doTake(i, d, s, from) {
    if (busy) return; busy = true;
    var id = st.board[i].id, olds = boardRects(), node = $('board').children[i], src = from || rect(node.querySelector('.pic')), pile = rect(node), purse = rect($('coinStat'));
    var ev = E.take(st, i, d, s); if (!ev) { busy = false; A.play('no'); sel = null; render(); return; }
    save(); sel = null; hideTip(); A.play('slide'); node.style.visibility = 'hidden';
    ev.paid.forEach(function (k) { flyCoins(purse, olds[Object.keys(olds)[k]], 1, k * 60); });
    if (ev.gained) flyCoins(pile, purse, ev.gained, 120);
    await flyCard(id, src, rect(slotBox(d, s)));
    render(); slideBoard(olds); thud(d, s, true); after(ev.perk);
  }
  async function doRest(d, s) {
    busy = true; var olds = boardRects(), from = rect($('actRest')), purse = rect($('coinStat')); E.konbini(st, d, s); save(); sel = null;
    flyCoins(from, purse, 3, 0); render(); slideBoard(olds); thud(d, s, true); await wait(200); after(null);
  }
  async function doRebook(a, b) {
    busy = true; var A1 = slotBox(a[0], a[1]), B1 = slotBox(b[0], b[1]), ra = rect(A1), rb = rect(B1); sel = null;
    if (!E.rebook(st, a, b)) { busy = false; A.play('no'); render(); return; }
    save(); A.play('slide'); render();
    [[B1, ra, rb], [A1, rb, ra]].forEach(function (m) { if (m[0].classList.contains('full')) anim(m[0].firstChild, [{ transform: 'translate(' + (m[1].left - m[2].left) + 'px,' + (m[1].top - m[2].top) + 'px)', zIndex: 5 }, { transform: 'none', zIndex: 5 }], { duration: 360, easing: 'cubic-bezier(.3,1.2,.4,1)' }); });
    await wait(360); A.play('place'); busy = false;
  }
  function after(perk) {
    busy = false;
    if (perk) { var K = STN.kinds[perk]; toast(perk, K.perk, K.name + ' has 3 stamps. ' + K.perkText); A.play('perk'); }
    if (st.phase === 'fortune') setTimeout(pickFortune, STN.calm ? 0 : 900);
    if (st.phase === 'ready') A.play('arrive');
  }
  function doSkies(d) {
    if (!E.clearSkies(st, d)) return; save(); A.play('perk'); render(); var w = $('week').children[d].querySelector('.wx');
    anim(w, [{ transform: 'scale(.2) rotate(-180deg)' }, { transform: 'scale(1.7) rotate(20deg)', offset: 0.6 }, { transform: 'none' }], { duration: 700, easing: 'ease-out' });
  }
  function toast(k, head, text) { var t = $('toast'); t.hidden = true; void t.offsetWidth; t.innerHTML = seal(k) + '<div><b>' + head + '</b>' + text + '</div>'; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 4200); }

  /* Drag from the board */
  function startDrag(e, n) {
    if (busy || st.phase !== 'plan' || e.button || e.pointerType === 'touch') return;
    drag = { n: n, x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
  }
  addEventListener('pointermove', function (e) {
    if (!drag) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
      var i = st.board.findIndex(function (b) { return b.id === drag.n.dataset.id; });
      if (!E.canTake(st, i)) { drag = null; A.play('no'); say(null, 'You need ' + plural(E.cost(st, i), 'coin') + ' for that stop.'); return; }
      drag.on = true; drag.i = i; sel = { type: 'board', i: i }; hideTip(); render(); A.play('pick');
      drag.g = el('div', 'ghost', '<img alt="" src="' + STN.art.url(drag.n.dataset.id) + '">'); var r = rect(slotBox(0, 0)); drag.w = r.width; drag.h = r.height; drag.g.style.cssText = 'width:' + r.width + 'px;height:' + r.height + 'px;opacity:.94'; $('fly').appendChild(drag.g); drag.n.style.opacity = 0.35;
    }
    drag.g.style.transform = 'translate(' + (e.clientX - drag.w / 2) + 'px,' + (e.clientY - drag.h / 2) + 'px) rotate(' + Math.max(-9, Math.min(9, (e.movementX || 0) * 0.7)) + 'deg)';
    var u = document.elementFromPoint(e.clientX, e.clientY), slot = u && u.closest('.slot.empty'); if (drag.over !== slot) { if (drag.over) drag.over.classList.remove('drop'); if (slot) slot.classList.add('drop'); drag.over = slot; }
  });
  function endDrag(e) {
    if (!drag) return; var D = drag; drag = null; if (!D.on) return;
    D.n._dragged = true; setTimeout(function () { D.n._dragged = false; }, 60); D.n.style.opacity = ''; var r = rect(D.g); D.g.remove();
    if (D.over && e.type === 'pointerup') { var p = D.over.parentNode; doTake(D.i, +p.dataset.d, +p.dataset.s, r); } else { sel = null; render(); }
  }
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
  addEventListener('keydown', function (e) {
    if ($('game').hidden || $('dlg').open || busy || !st) return;
    if (e.key === 'Escape' && sel) { sel = null; render(); }
    if (/^[1-5]$/.test(e.key) && st.board[e.key - 1]) clickOffer(st.board[e.key - 1].id);
  });

  /* Dialogs */
  function open(html, closable) { var d = $('dlg'); d.innerHTML = html; d._stay = !closable; if (!d.open) d.showModal(); d.scrollTop = 0; return d; }
  $('dlg').addEventListener('cancel', function (e) { if (this._stay) e.preventDefault(); });
  $('dlg').addEventListener('click', function (e) { if (e.target === this && !this._stay) this.close(); });
  function pcButton(id) { var c = STN.postcards[id]; return '<button class="postcard" data-id="' + id + '" aria-pressed="false"><span class="top"><span>To:<br>' + c.to + '</span><span class="mark">' + c.pts + '</span></span><span class="ask">' + c.text + '</span></button>'; }
  function choosePostcards() {
    var pick = [], fore = st.days.map(function (d, i) { return '<div>' + STN.week[i] + '<span class="wx-' + d.weather + '">' + icon(d.weather) + '</span>' + STN.weather[d.weather].name + '</div>'; }).join('');
    var d = open('<div class="dbody"><h2>Who gets a postcard?</h2><p>Choose 2. Each one asks for something along the way and pays its points if you manage it.</p><div class="choose">' + st.offer.map(pcButton).join('') + '</div><h3>This week’s forecast</h3><div class="fore">' + fore + '</div></div><div class="dfoot"><span id="pickN">0 of 2 chosen</span><button class="btn" id="pcHelp">How to play</button><button class="btn main" id="pcGo" disabled>Pack the bag</button></div>');
    [].forEach.call(d.querySelectorAll('.postcard'), function (b) {
      b.onclick = function () {
        var i = pick.indexOf(b.dataset.id); if (i >= 0) pick.splice(i, 1); else { if (pick.length === 2) d.querySelector('.postcard[data-id="' + pick.shift() + '"]').setAttribute('aria-pressed', false); pick.push(b.dataset.id); }
        b.setAttribute('aria-pressed', i < 0); A.play('pick'); $('pickN').textContent = pick.length + ' of 2 chosen'; $('pcGo').disabled = pick.length !== 2;
      };
    });
    $('pcGo').onclick = function () { if (E.choosePostcards(st, pick)) { save(); d.close(); A.play('stamp'); render(); } };
    $('pcHelp').onclick = function () { rules(choosePostcards); };
  }
  function pickFortune() {
    if (!st || st.phase !== 'fortune' || $('game').hidden || $('dlg').open) return;
    var d = open('<div class="dbody"><h2>Good fortune</h2><p>You drew a paper fortune at a shrine. Keep 1 more postcard.</p><div class="choose">' + st.offer.map(pcButton).join('') + '</div></div>');
    [].forEach.call(d.querySelectorAll('.postcard'), function (b) { b.onclick = function () { E.fortune(st, b.dataset.id); save(); d.close(); A.play('stamp'); render(); }; });
  }
  function rules(back) {
    var K = STN.kindOrder.map(function (k) { var x = STN.kinds[k]; return '<li>' + seal(k) + '<div><b>' + x.name + ': ' + x.perk + '.</b> ' + x.perkText + '</div></li>'; }).join('');
    var d = open('<div class="dbody"><h2>How to play</h2><p>Plan 7 days across Japan, with a morning, an afternoon and an evening in each. When all 21 slots are full, the train leaves and you score the trip.</p>' +
      '<h3>On your turn</h3><p>Take one stop from the departure board and put it in any empty slot. The first stop is free. For any other, pay 1 coin onto each stop you skip. If a stop has coins on it, taking it gives them to you.</p><p>You can also select a stop and see what it is worth in every slot before you commit.</p>' +
      '<h3>Other moves</h3><p><b>Konbini break</b> (3 per trip): fill a slot with a rest. You get 3 coins and 1 energy that day, and the first 2 stops leave the board.<br><b>Rebook:</b> pay 2 coins to move a placed stop, or swap two.</p>' +
      '<h3>Energy</h3><p>Each day has 5 energy. Stops use it, and baths give some back. Moving between regions uses 1 for each region you cross. The night train between two days covers the first region for free. Each point over the limit costs 3 points.</p>' +
      '<h3>Weather</h3><p>Outdoor stops (' + icon('leaf') + ') score 1 more in sun, 2 less in rain and 1 less in snow. Baths score 1 more in rain and 2 more in snow.</p>' +
      '<h3>Stamps</h3><p>The third stamp of each kind gives a one-time reward.</p><ul class="rules-list">' + K + '</ul>' +
      '<h3>Scoring</h3><table class="rt"><tr><td>Each stop</td><td>its points</td></tr><tr><td>Stop at its best time of day</td><td>+2</td></tr><tr><td>A full day in one region</td><td>+4</td></tr><tr><td>A day with 3 different kinds</td><td>+2</td></tr><tr><td>3, 4, 5, 6 or 7 stamps of one kind</td><td>3, 5, 8, 12 or 16</td></tr><tr><td>Each region visited (all 7: 4 more)</td><td>+2</td></tr><tr><td>Monday morning in Kyushu</td><td>+3</td></tr><tr><td>Last stop in Hokkaido</td><td>+3</td></tr><tr><td>Every 3 coins left</td><td>+1</td></tr></table>' +
      '<h3>Seasons</h3><table class="rt">' + Object.keys(STN.seasons).map(function (k) { var s = STN.seasons[k]; return '<tr><td>' + s.name + '</td><td style="white-space:normal;font-weight:400">' + s.text + '</td></tr>'; }).join('') + '</table></div><div class="dfoot"><button class="btn main" id="rOk">Got it</button></div>', !back);
    $('rOk').onclick = function () { if (typeof back === 'function') back(); else d.close(); };
  }

  function depart() {
    if (busy || st.phase !== 'ready') return; hideTip(); var g = st; A.play('depart'); show('trip');
    STN.journey.play(g, {
      home: function () { st = null; show('title'); }, again: function () { begin(g.season); }
    });
  }

  /* Wiring */
  function tools() { [['btnSound', 'sound', 'mute', 'sound', 'Sound'], ['btnMusic', 'music', 'music', 'music', 'Music']].forEach(function (t) { var on = A.on[t[1]]; $(t[0]).innerHTML = icon(on ? t[3] : t[2]); $(t[0]).classList.toggle('off', !on); $(t[0]).setAttribute('aria-label', t[4] + (on ? ' on' : ' off')); $(t[0]).title = t[4] + (on ? ' on' : ' off'); $(t[0]).onclick = function () { A.toggle(t[1]); tools(); }; }); }
  tools(); $('btnHelp').innerHTML = icon('book'); $('btnHelp').onclick = $('btnRules').onclick = function () { rules(); };
  $('btnHome').onclick = function () { if (!busy) { sel = null; show('title'); } };
  $('btnStart').onclick = function () {
    if (!store.get('save', null)) return begin(season);
    var d = open('<div class="dbody"><h2>Start a new trip?</h2><p>The trip you are planning now will be lost.</p></div><div class="dfoot"><button class="btn" id="keep">Keep planning</button><button class="btn main" id="fresh">Start a new trip</button></div>', true);
    $('keep').onclick = function () { d.close(); }; $('fresh').onclick = function () { d.close(); begin(season); };
  };
  $('btnContinue').onclick = function () { var s = store.get('save', null); if (s && s.v === 1) resume(s); };
  scene = new STN.Scene($('titleScene'), { hour: 0.25, season: 'spring', speed: 110 });
  show('title');

  STN.game = { begin: begin, state: function () { return st; }, busy: function () { return busy; }, load: resume };
})();
