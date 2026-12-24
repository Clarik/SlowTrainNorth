/* Slow Train North: the title screen and the planning table. */
(function () {
  var STN = window.STN, E = STN.engine, A = STN.audio, FX = STN.fx, M = STN.motion, icon = STN.icon, store = STN.store;
  var $ = function (id) { return document.getElementById(id); };
  var st = null;        // the trip being planned
  var T = null;         // its score, kept up to date by render()
  var sel = null;       // { type: 'board', i } | { type: 'rest' } | { type: 'book' } | { type: 'move', d, s }
  var undo = null;      // the trip as it was before the last move
  var busy = false, drag = null, keys = false, scene, season = 'spring', shown = { score: null, coins: null };
  STN.calm = !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hover = !window.matchMedia || matchMedia('(hover: hover)').matches;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function signed(n) { return n > 0 ? '+' + n : n < 0 ? '−' + -n : '0'; }
  function plain(n) { return n < 0 ? signed(n) : '' + n; }
  function seal(k) { return '<span class="seal" style="--k:' + STN.kinds[k].color + '" lang="ja">' + STN.kinds[k].jp + '</span>'; }
  function bub(ic, color) { return '<span class="bub" style="--k:' + color + '">' + icon(ic) + '</span>'; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, STN.calm ? 0 : ms); }); }
  function anim(e, frames, opt) { if (STN.calm) { opt.duration = 1; opt.delay = 0; } return e.animate(frames, opt).finished.catch(function () {}); }
  function rect(e) { return e.getBoundingClientRect(); }
  function regName(r) { return STN.regions[r].short || STN.regions[r].name; }
  function times(x, word) { return x.times.map(function (i) { return word ? STN.times[i].toLowerCase() : STN.times[i]; }).join(' or '); }
  STN.dom = { $: $, el: el, seal: seal, bub: bub, signed: signed, plain: plain, plural: plural, wait: wait, anim: anim, regName: regName };

  function show(id) {
    ['title', 'game', 'trip'].forEach(function (s) { $(s).hidden = s !== id; });
    if (id === 'title') { STN.quality = 1; scene.start(); renderTitle(); } else scene.stop();
    hideTip(); toasts = []; $('toast').hidden = true; $('coach').hidden = true; window.scrollTo(0, 0);
  }

  /* ---------- Title ---------- */
  function loadSave() { // null unless the saved trip can really be played
    try {
      var s = E.upgrade(store.get('save', null)); if (!s) return null;
      var ids = s.board.map(function (b) { return b.id; }).concat(s.deck); s.days.forEach(function (d) { d.slots.forEach(function (c) { if (c && !c.rest) ids.push(c.id); }); });
      if (s.days.length !== 7 || !ids.every(function (id) { return STN.stops[id]; }) || !s.postcards.concat(s.offer).every(function (id) { return STN.postcards[id]; })) return null;
      E.score(s); return s;
    } catch (e) { return null; }
  }
  function renderTitle() {
    var best = store.get('best', {}), save = loadSave(), colors = { spring: '#D9708C', summer: '#2F7FB8', autumn: '#D8622F', winter: '#4E6C8C' };
    $('seasons').innerHTML = '';
    Object.keys(STN.seasons).forEach(function (k) {
      var s = STN.seasons[k], b = el('button', 'ticket', '<b>' + s.name + '</b><small>' + s.text + '</small>' + (best[k] ? '<small class="best">Best ' + best[k] + ', ' + E.rank(best[k]) + '</small>' : ''));
      b.dataset.jp = s.jp; b.dataset.season = k; b.style.setProperty('--tk', colors[k]); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', k === season); b.tabIndex = k === season ? 0 : -1;
      b.onclick = function () { pickSeason(k); }; $('seasons').appendChild(b);
    });
    $('btnContinue').hidden = !save; if (save) $('btnContinue').textContent = 'Continue your ' + STN.seasons[save.season].name.toLowerCase() + ' trip';
    $('btnStart').className = 'btn' + (save ? '' : ' main'); $('btnStart').textContent = save ? 'Start a new trip' : 'Start the trip';
    var day = STN.daily.make(STN.daily.key()), score = STN.daily.best();
    $('btnDaily').innerHTML = icon('day') + 'Today’s trip: ' + STN.seasons[day.season].name.toLowerCase() + (score ? ', best ' + score : '');
    $('btnAlbum').innerHTML = icon('album') + 'Album: ' + STN.album.size() + ' of ' + STN.stopIds.length; $('btnRules').innerHTML = icon('book') + 'How to play';
  }
  function sceneSeason(k) { scene.season = k; scene.snowy = k === 'winter'; scene.region = { spring: 2, summer: 1, autumn: 3, winter: 6 }[k]; scene.wantHour = { spring: 0.25, summer: 1, autumn: 1.75, winter: 0.7 }[k]; }
  function pickSeason(k) {
    season = k; store.set('season', k); A.unlock(); A.play('pick'); scene.fade(function () { sceneSeason(k); });
    [].forEach.call($('seasons').children, function (b) { var on = b.dataset.season === k; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on) b.focus({ preventScroll: true }); });
  }
  $('seasons').addEventListener('keydown', function (e) {
    var ks = Object.keys(STN.seasons), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); pickSeason(ks[(ks.indexOf(season) + d + ks.length) % ks.length]);
  });

  function warm() { STN.art.warm((st ? st.board.map(function (b) { return b.id; }).concat(st.deck) : []).concat(STN.stopIds)); }
  function setUp(s) { st = s; warm(); sel = null; undo = null; busy = false; shown = { score: null, coins: null }; $('week').innerHTML = ''; $('board').innerHTML = ''; A.unlock(); show('game'); render(); dealIn(); }
  function begin(seasonKey, seed, daily) {
    var s = E.newGame(seasonKey, seed === undefined ? Math.floor(Math.random() * 2147483647) : seed); if (daily) s.daily = daily;
    setUp(s); save(); M.after(choosePostcards);
  }
  function resume(s) { setUp(s); M.after(ask); }
  function ask() { if (!st || $('game').hidden || $('dlg').open) return; if (st.phase === 'postcards') choosePostcards(); else if (st.phase === 'fortune') pickFortune(); } // a choice the trip cannot go on without
  $('dlg').addEventListener('close', ask);
  function save() { store.set('save', st); }

  /* ---------- Table ---------- */
  function render() {
    T = E.score(st);
    $('seasonTag').textContent = (st.daily ? 'Today’s trip, ' + STN.seasons[st.season].name.toLowerCase() : STN.seasons[st.season].name + ' trip');
    count($('coins'), 'coins', st.coins); count($('score'), 'score', T.total);
    $('scoreWord').textContent = T.total === 1 ? 'point' : 'points'; $('coinWord').textContent = st.coins === 1 ? 'coin' : 'coins';
    var c = $('game').classList; c.toggle('picking', !!sel && (sel.type === 'board' || sel.type === 'rest')); c.toggle('moving-any', !!sel && sel.type === 'move'); c.toggle('booking', !!sel && sel.type === 'book');
    renderWeek(); renderBoard(); renderActions(); renderSide(); say(); coach();
  }
  function count(e, key, to) { // numbers tick to their new value
    var from = shown[key]; shown[key] = to;
    if (from === null || from === to || STN.calm) { e.textContent = plain(to); return; }
    var t0 = performance.now(); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump');
    (function f(now) { if (shown[key] !== to) return; var u = Math.min(1, Math.max(0, (now - t0) / 450)); e.textContent = plain(Math.round(from + (to - from) * u)); if (u < 1) requestAnimationFrame(f); })(t0);
  }
  function moveFor(d, s) { // the move that choosing this slot would make
    if (!sel || sel.type === 'book') return null;
    if (sel.type === 'move') return sel.d === d && sel.s === s ? null : { type: 'move', from: [sel.d, sel.s], to: [d, s] };
    return st.days[d].slots[s] ? null : sel.type === 'rest' ? { type: 'rest', d: d, s: s } : { type: 'take', i: sel.i, d: d, s: s };
  }

  function renderWeek() {
    var week = $('week'), skies = st.phase === 'skies', allSun = st.days.every(function (d) { return d.weather === 'sun'; });
    if (!week.children.length) st.days.forEach(function (_, d) {
      var day = el('div', 'day'); day.appendChild(el('div', 'sign'));
      for (var s = 0; s < 3; s++) { var x = el('div', 'slot'); x.dataset.d = d; x.dataset.s = s; day.appendChild(x); }
      var foot = el('button', 'foot'); foot.onmouseenter = foot.onfocus = function () { dayTip(foot, d); }; foot.onmouseleave = foot.onblur = hideTip; foot.onclick = function () { dayTip(foot, d, true); };
      day.appendChild(foot); week.appendChild(day);
    });
    st.days.forEach(function (day, d) {
      var node = week.children[d], sign = node.children[0], w = STN.weather[day.weather], uniq = [];
      T.stops.forEach(function (s) { if (s.day === d && uniq.indexOf(s.region) < 0) uniq.push(s.region); });
      if ((sign.tagName === 'BUTTON') !== skies) { var ns = el(skies ? 'button' : 'div', 'sign'); node.replaceChild(ns, sign); sign = ns; }
      var names = uniq.map(regName).join(', '), html = '<span class="jp" lang="ja">' + STN.weekJp[d] + '</span><span class="nm"><b>' + STN.week[d] + '</b><small>' + w.name + '</small></span><span class="wx wx-' + day.weather + '">' + icon(day.weather) + '</span><span class="band">' + names + '</span>';
      if (sign._k !== html) { sign.innerHTML = html; sign._k = html; }
      sign.title = w.name + ': ' + w.text.toLowerCase() + (names ? '. ' + names : '');
      if (uniq.length) sign.style.setProperty('--reg', uniq.length > 1 ? 'linear-gradient(90deg,' + uniq.map(function (r) { return STN.regions[r].deep; }).join(',') + ')' : STN.regions[uniq[0]].deep); else sign.style.removeProperty('--reg');
      if (skies) { sign.disabled = day.weather === 'sun' && !allSun; sign.setAttribute('aria-label', 'Make ' + STN.week[d] + ' sunny. It is now ' + w.name.toLowerCase()); sign.onclick = function () { doSkies(d); }; }
      node.classList.toggle('arr', T.stops.some(function (q) { return q.day === d && q.slot === 0 && q.railCost; }));
      day.slots.forEach(function (c, s) { renderSlot(node.children[s + 1], c, d, s); });
    });
    renderFeet();
  }
  function renderFeet(after) { // with a score to compare against, shows what a move would do to each day
    T.days.forEach(function (D, d) {
      var N = after ? after.days[d] : D, foot = $('week').children[d].children[4], lim = N.limit, top = Math.max(lim, D.used, N.used), html = '', i;
      for (i = 0; i < Math.min(top, 14); i++) html += '<i class="' + (i < N.used ? (i >= lim ? 'over' : 'on') : i < D.used ? 'on' : '') + (i < Math.max(D.used, N.used) && i >= Math.min(D.used, N.used) ? ' soon' : '') + '"></i>';
      foot.innerHTML = icon('bolt') + '<span class="pips">' + html + '</span><b class="' + (N.pts < 0 || N.over ? 'bad' : '') + '">' + plain(N.pts) + '</b>';
      foot.classList.toggle('will', N.pts !== D.pts); foot.setAttribute('aria-label', STN.week[d] + ': ' + N.used + ' of ' + lim + ' energy used, ' + plural(N.pts, 'point'));
    });
  }
  function festTag(f) { return '<span class="fest" style="--reg:' + STN.regions[f.region].deep + '">' + icon('lantern') + regName(f.region) + ' +' + E.FESTIVAL + '</span>'; }
  function renderSlot(box, c, d, s) {
    var where = STN.week[d] + ' ' + STN.times[s].toLowerCase(), move = moveFor(d, s), P = move && E.preview(st, move, T), fest = s === 2 && T.days[d].fest, x;
    if (!c) {
      if (box._k !== 'empty') {
        box.innerHTML = ''; box._k = 'empty'; x = el('button', 'slot'); box.appendChild(x);
        x.onclick = function () { clickSlot(d, s); }; x.onmouseenter = x.onfocus = function () { hoverSlot(d, s, x); }; x.onmouseleave = x.onblur = leaveSlot;
      }
      var b = box.firstChild, id = sel && sel.type === 'board' ? st.board[sel.i].id : sel && sel.type === 'move' ? st.days[sel.d].slots[sel.s].id : null, fit = !!id && STN.stops[id].times.indexOf(s) >= 0;
      b.className = 'slot empty' + (P && fit ? ' fit' : '') + (P && P.delta < 0 ? ' minus' : '');
      b.innerHTML = (P ? '<span class="gain">' + signed(P.delta) + '</span>' : '') + icon(STN.timeIcon[s], 't') + '<span>' + (P && fit ? 'Best time' : STN.times[s]) + '</span>' + (fest ? festTag(fest) : '');
      b.disabled = !P; b.setAttribute('aria-label', where + ', empty' + (fest ? ', festival in ' + regName(fest.region) : '') + (P ? ', ' + signed(P.delta) + ' points' : ''));
      box.className = 'slot'; return;
    }
    var key = c.rest ? 'rest' : c.id;
    if (box._k !== key) {
      box._k = key; box.innerHTML = ''; x = el('button', 'stop' + (c.rest ? ' rest' : ''));
      if (c.rest) x.innerHTML = icon('cup') + '<span>Konbini break</span><span class="swap"></span>';
      else { x.innerHTML = '<img alt="" src="' + STN.art.url(c.id) + '">' + seal(STN.stops[c.id].kind) + '<span class="top"><span class="marks"></span><span class="worth"></span></span><span class="cap">' + STN.stops[c.id].name + '</span><span class="swap"></span>'; x.style.setProperty('--reg', STN.regions[STN.stops[c.id].region].color); }
      x.onclick = function () { clickSlot(d, s); };
      x.onmouseenter = function () { if (moveFor(d, s)) hoverSlot(d, s, x); else stopTip(x, d, s); }; x.onfocus = function () { if (x.matches(':focus-visible')) x.onmouseenter(); }; x.onmouseleave = x.onblur = leaveSlot;
      box.appendChild(x); box.appendChild(el('span', 'hop'));
    }
    x = box.firstChild; box.className = 'slot full' + (sel && sel.type === 'move' && sel.d === d && sel.s === s ? ' moving' : '');
    var S = c.rest ? null : T.stops.filter(function (q) { return q.day === d && q.slot === s; })[0], hop = box.lastChild, sw = x.querySelector('.swap');
    hop.hidden = !S || !S.railCost; if (S && S.railCost) hop.innerHTML = icon('train') + ' ' + S.railCost;
    sw.textContent = P ? signed(P.delta) : ''; sw.classList.toggle('minus', !!P && P.delta < 0);
    if (S) {
      x.querySelector('.worth').textContent = plain(S.pts + S.fest);
      x.querySelector('.marks').innerHTML = (fest ? '<span class="' + (fest.done ? 'ok' : 'no') + '">' + icon('lantern') + '</span>' : '') + (S.weatherPts ? '<span class="' + (S.weatherPts > 0 ? 'ok' : 'no') + '">' + icon(S.weather) + '</span>' : '') + '<span class="' + (S.onTime ? 'ok' : 'no') + '">' + icon(S.onTime ? 'check' : STN.timeIcon[STN.stops[c.id].times[0]]) + '</span>';
      x.setAttribute('aria-label', where + ': ' + STN.stops[c.id].name + ', ' + plural(S.pts + S.fest, 'point') + (P ? ', swap ' + signed(P.delta) : ''));
    } else x.setAttribute('aria-label', where + ': Konbini break' + (P ? ', swap ' + signed(P.delta) : ''));
  }

  function facts(x) {
    return '<span class="pts">' + plural(x.pts, 'pt') + '</span><span class="' + (x.energy < 0 ? 'rest' : '') + '">' + icon('bolt') + (x.energy < 0 ? '+' + -x.energy : x.energy) + '</span><span>' + x.times.map(function (i) { return icon(STN.timeIcon[i]); }).join('') + '</span>' + (x.outdoor ? '<span>' + icon('leaf') + '</span>' : '');
  }
  function wanted(r) { return T.days.some(function (D, d) { return D.fest && !D.fest.done && D.fest.region === r && !st.days[d].slots[2]; }); }
  function renderBoard() {
    var board = $('board'), old = {}; [].forEach.call(board.children, function (n) { old[n.dataset.id] = n; });
    st.board.forEach(function (b, i) {
      var x = STN.stops[b.id], n = old[b.id], c = E.cost(st, i), poor = !E.canTake(st, i), on = !!sel && sel.type === 'board' && sel.i === i;
      if (!n) {
        n = el('button', 'offer', '<span class="pic"><img alt="" draggable="false" src="' + STN.art.url(b.id) + '"><span class="fare"></span><span class="pile" hidden></span>' + (STN.album.has(b.id) ? '' : '<span class="fresh">New</span>') + seal(x.kind) + '</span><span class="band"></span><span class="txt"><span class="name">' + x.name + '<span class="where">' + x.town + '</span></span><span class="facts">' + facts(x) + '</span></span>');
        n.dataset.id = b.id; n.style.setProperty('--reg', STN.regions[x.region].deep);
        M.tilt(n); n.addEventListener('pointerdown', function (e) { startDrag(e, n); });
        n.onclick = function () { if (n._dragged) { n._dragged = false; return; } clickOffer(n.dataset.id); };
        n.onmouseenter = function () { if (!drag && !busy) { offerTip(n, x); spot(x.id); } }; n.onmouseleave = n.onblur = function () { hideTip(); spot(null); }; n.onfocus = function () { if (n.matches(':focus-visible')) offerTip(n, x); };
      }
      delete old[b.id]; n.style.visibility = '';
      n.classList.toggle('poor', poor); n.setAttribute('aria-disabled', poor); n.classList.toggle('sel', on); n.setAttribute('aria-pressed', on);
      n.querySelector('.band').innerHTML = (wanted(x.region) ? icon('lantern') : '') + regName(x.region);
      n.querySelector('.fare').textContent = c ? plural(c, 'coin') : 'Free';
      var p = n.querySelector('.pile'); p.hidden = !b.coins; p.textContent = '+' + b.coins;
      n.setAttribute('aria-label', x.name + ', ' + x.town + ', ' + STN.regions[x.region].name + '. ' + STN.kinds[x.kind].name + ', ' + plural(x.pts, 'point') + ', ' + (x.energy < 0 ? 'restores ' + -x.energy : 'costs ' + x.energy) + ' energy, best in the ' + times(x, 1) + (x.outdoor ? ', outdoors' : '') + '. ' + (c ? 'Costs ' + plural(c, 'coin') : 'Free') + (b.coins ? ', holds ' + plural(b.coins, 'coin') : ''));
      if (board.children[i] !== n) board.insertBefore(n, board.children[i] || null);
    });
    for (var k in old) old[k].remove();
  }

  var ACTS = {
    goTrip: { ic: 'train', name: 'Depart', note: '', tip: 'Take the trip and score it.' },
    actRest: { ic: 'cup', name: 'Konbini break', tip: 'Fill a slot with a rest. You gain 3 coins and 1 energy that day, and the first 2 stops leave the board.' },
    actDeal: { ic: 'deal', name: 'New board', tip: 'Swap all 5 stops for new ones. This does not use a turn. Coins lying on the old stops are lost.' },
    actBook: { ic: 'swap', name: 'Rebook', tip: 'Move a placed stop to another slot, or swap two. This does not use a turn.' },
    actBack: { ic: 'back', name: 'Take back', tip: 'Undo your last move.' }
  };
  function renderActions() {
    var ready = st.phase === 'ready', placed = T.days.some(function (D) { return D.filled; });
    var can = { goTrip: ready, actRest: st.phase === 'plan' && st.breaks > 0, actDeal: E.canRedeal(st), actBook: E.canRebook(st) && placed, actBack: !!undo };
    var note = { goTrip: '', actRest: st.breaks + ' left', actDeal: plural(E.REDEAL, 'coin'), actBook: plural(E.REBOOK, 'coin'), actBack: '' };
    for (var id in ACTS) { var a = ACTS[id], b = $(id); if (!b._k) { b.innerHTML = icon(a.ic) + '<b>' + a.name + '</b><span></span>'; b._k = 1; b.setAttribute('aria-describedby', 'say'); } b.lastChild.textContent = note[id]; b.setAttribute('aria-disabled', !can[id]); b.setAttribute('aria-label', a.name + (note[id] ? ', ' + note[id] : '') + '. ' + a.tip); }
    $('goTrip').hidden = !ready; $('actRest').hidden = $('actDeal').hidden = ready;
    $('actRest').classList.toggle('sel', !!sel && sel.type === 'rest'); $('actBook').classList.toggle('sel', !!sel && (sel.type === 'book' || sel.type === 'move'));
  }
  Object.keys(ACTS).forEach(function (id) {
    var b = $(id), a = ACTS[id];
    b.onmouseenter = function () { placeTip(b, '<h3>' + a.name + '</h3><p style="margin:3px 0 0">' + a.tip + '</p>', true); }; b.onmouseleave = b.onblur = hideTip;
    b.onclick = function () {
      if (busy || !st) return; hideTip();
      if (b.getAttribute('aria-disabled') === 'true') { A.play('no'); return say({ actRest: 'You have no breaks left.', actDeal: 'A new board costs ' + E.REDEAL + ' coins.', actBook: T.stops.length ? 'Rebooking costs ' + E.REBOOK + ' coins.' : 'There is nothing to rebook yet.', actBack: 'There is no move to take back.' }[id]); }
      if (id === 'goTrip') depart(); else if (id === 'actDeal') doRedeal(); else if (id === 'actBack') doBack();
      else { var type = id === 'actRest' ? 'rest' : 'book', off = sel && (sel.type === type || type === 'book' && sel.type === 'move'); sel = off ? null : { type: type }; A.play('pick'); render(); }
    };
  });

  function renderSide() {
    drawMap($('map'), T);
    var box = $('stamps');
    if (!box.children.length) STN.kindOrder.forEach(function (k) { var b = el('button', 'sk'); b.dataset.k = k; b.style.setProperty('--k', STN.kinds[k].color); b.onmouseenter = b.onfocus = function () { kindTip(b, k); }; b.onmouseleave = b.onblur = hideTip; b.onclick = function () { kindTip(b, k, true); }; box.appendChild(b); });
    [].forEach.call(box.children, function (b) {
      var k = b.dataset.k, n = T.kinds[k].n, got = st.perks[k]; b.className = 'sk' + (n ? ' any' : '') + (n === 2 && !got ? ' near' : '');
      b.innerHTML = seal(k) + '<b>' + (got ? n : n + '/3') + '</b><span>' + (T.kinds[k].pts ? plural(T.kinds[k].pts, 'pt') : STN.kinds[k].name) + '</span>';
      b.setAttribute('aria-label', STN.kinds[k].name + ': ' + plural(n, 'stamp') + ', ' + plural(T.kinds[k].pts, 'point') + '. ' + (got ? 'Reward taken' : 'At 3: ' + STN.kinds[k].perk));
    });
    $('cards').innerHTML = T.postcards.length ? T.postcards.map(postcardRow).join('') : '<div class="pc"><span>None chosen yet</span></div>';
  }
  function postcardRow(p) { var c = STN.postcards[p.id]; return '<div class="pc' + (p.done ? ' done' : '') + '" data-id="' + p.id + '"><span>' + c.text + '</span><small>' + c.to + '</small><span class="p">' + plural(p.pts, 'pt') + '<small>' + (p.done ? 'Done' : p.have + '/' + p.need) + '</small></span></div>'; }

  /* The map. after: a score to show as a dashed route. live: the journey screen, with smaller pins. */
  function drawMap(svg, t, live, after) {
    if (!svg.firstChild) {
      var lab = [[50, 289, ''], [92, 263, ''], [106, 202, 'end'], [112, 180, 'end'], [STN.map.w - 2, 223, 'end'], [STN.map.w - 2, 150, 'end'], [150, 40, 'end']];
      svg.setAttribute('viewBox', '0 0 ' + STN.map.w + ' ' + STN.map.h);
      svg.innerHTML = '<path class="land" d="' + STN.map.path + '"/><path class="route" pathLength="1"/><path class="route dash"/><g class="pins"></g><circle class="spot" r="5" visibility="hidden"/>' + STN.regions.map(function (r, i) { return '<text class="rlab" data-r="' + i + '" x="' + lab[i][0] + '" y="' + lab[i][1] + '" text-anchor="' + (lab[i][2] || 'start') + '"></text>'; }).join('');
    }
    function line(q) { var p = q.stops.map(function (s) { var x = STN.stops[s.id]; return STN.map.project(x.lon, x.lat); }); return { p: p, d: p.length ? 'M' + p.map(function (a) { return a[0].toFixed(1) + ' ' + a[1].toFixed(1); }).join('L') : '' }; }
    var L = line(t);
    [].forEach.call(svg.querySelectorAll('.rlab'), function (e) { var r = +e.dataset.r, f = t.days.filter(function (d) { return d.fest && d.fest.region === r; })[0]; e.textContent = regName(r) + (f ? ', ' + STN.week[f.index] : ''); e.classList.toggle('seen', t.regions[r]); e.classList.toggle('party', !!f && !f.fest.done); });
    svg.querySelector('.route').setAttribute('d', L.d); svg.querySelector('.dash').setAttribute('d', after ? line(after).d : ''); svg.classList.toggle('dim', !!after);
    svg.querySelector('.pins').innerHTML = L.p.map(function (p, i) { return '<circle class="pin" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (live ? 3 : 4) + '" fill="' + STN.regions[t.stops[i].region].color + '"/>'; }).join('');
    return L.p;
  }
  function spot(id) { var c = $('map').querySelector('.spot'); if (!c) return; if (!id && sel && sel.type === 'board') id = st.board[sel.i].id; if (id) { var p = STN.map.project(STN.stops[id].lon, STN.stops[id].lat); c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); } c.setAttribute('visibility', id ? 'visible' : 'hidden'); }
  STN.drawMap = drawMap; STN.postcardRow = postcardRow;

  function say(text) {
    var m = text, left = 21 - st.turn;
    if (!m) {
      if (st.phase === 'skies') m = 'Clear skies! Choose the day that turns sunny.';
      else if (sel && sel.type === 'board') m = 'Choose a day and time for ' + STN.stops[st.board[sel.i].id].name + '.';
      else if (sel && sel.type === 'rest') m = 'Choose a slot for your break.';
      else if (sel && sel.type === 'book') m = 'Choose the stop you want to move.';
      else if (sel && sel.type === 'move') m = 'Choose its new slot, or a stop to swap with.';
      else if (st.phase === 'ready') m = 'Your week is full. Depart when you are ready.';
      else m = st.freePicks ? 'Reserved seat: your next ' + (st.freePicks === 1 ? 'stop is' : st.freePicks + ' stops are') + ' free.' : 'Choose a stop to add to your week.';
    }
    var e = $('say'); if (e.textContent !== m) { e.textContent = m; e.classList.remove('roll'); void e.offsetWidth; e.classList.add('roll'); }
    $('turn').textContent = left ? 'Stop ' + (st.turn + 1) + ' of 21' : 'Week planned'; $('deckLeft').textContent = st.deck.length + ' stops in the deck';
    spot(null);
  }

  /* ---------- First-trip guide ---------- */
  function coach() {
    var box = $('coach'), step = store.get('coach', 0), node, text, up;
    if (step === 'done' || st.phase === 'postcards' || $('game').hidden) { box.hidden = true; return; }
    if (st.turn >= 5 || st.phase === 'ready') { store.set('coach', 'done'); box.hidden = true; return; }
    if (st.phase !== 'plan' || (sel && sel.type !== 'board')) { box.hidden = true; return; }
    if (sel) { if (st.turn > 1) { box.hidden = true; return; } node = $('board').children[0]; up = false; text = 'Each slot shows how your score would change there. Amber frames are its best time of day.' + (hover ? ' Point at a slot to see why.' : ''); }
    else if (st.turn === 0) { node = $('board').children[0]; text = 'Choose a stop. The first one is free, and each one further along costs 1 coin more.'; }
    else if (st.turn === 1) { var d = Math.max(0, T.days.findIndex(function (D) { return D.filled; })); node = $('week').children[d].children[4]; text = 'This is the day’s energy. Stops and trains use it up, and baths give some back. Going over the limit costs points.'; }
    else if (st.turn === 2 && (st.festivals || []).length) { node = slotBox(st.festivals[0].day, 2); text = 'A lantern marks a festival. Spend that evening in the region it names for ' + E.FESTIVAL + ' points.'; }
    else if (st.turn === 3) { node = $('stamps'); up = true; text = 'The third stamp of each kind gives a reward. Select a stamp to see which.'; }
    else { node = $('actions'); text = 'Nothing you like? Take a break, pay for a new board, or take back your last move.'; }
    box.innerHTML = text + '<button>Hide these tips</button>'; box.lastChild.onclick = function () { store.set('coach', 'done'); box.hidden = true; };
    box.hidden = false; var r = rect(node), h = box.offsetHeight, w = box.offsetWidth, x = Math.max(10, Math.min(innerWidth - w - 10, r.left)), y = up ? r.bottom + 12 : r.top - h - 12;
    if (y < 8) { y = r.bottom + 12; up = true; } if (y + h > innerHeight - 8) { y = Math.max(8, r.top - h - 12); up = false; }
    box.className = 'coach ' + (up ? 'up' : 'down'); box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.setProperty('--ax', Math.max(12, Math.min(w - 30, r.left - x + Math.min(r.width, 120) / 2 - 9)) + 'px');
  }

  /* ---------- Details on hover ---------- */
  var tipTimer;
  function placeTip(target, html, above, now) {
    clearTimeout(tipTimer); if (!hover && !now) return;
    tipTimer = setTimeout(function () {
      if (!target.isConnected || drag || busy || $('dlg').open) return;
      var t = $('tip'); t.innerHTML = html; t.hidden = false;
      var r = rect(target), w = t.offsetWidth, h = t.offsetHeight, x = above ? r.left : r.right + 10, y = above ? r.top - h - 10 : r.top;
      if (!above && x + w > innerWidth - 8) x = r.left - w - 10;
      if (above && y < 8) y = r.bottom + 10;
      t.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px'; t.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + 'px';
    }, now ? 0 : 380);
  }
  function hideTip() { clearTimeout(tipTimer); $('tip').hidden = true; }
  function row(a, n, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + a + '</td><td' + (typeof n === 'number' && n ? ' class="' + (n < 0 ? 'neg' : 'pos') + '"' : '') + '>' + (typeof n === 'number' ? signed(n) : n) + '</td></tr>'; }
  function head(x) { return '<h3>' + x.name + '</h3><div class="w">' + x.town + ', ' + STN.regions[x.region].name + '</div><p>' + x.line + '</p>'; }
  function offerTip(n, x) {
    placeTip(n, head(x) + '<table>' + row('Kind', STN.kinds[x.kind].name) + row('Best time', times(x)) + row('Energy', x.energy < 0 ? 'restores ' + -x.energy : 'costs ' + x.energy) + row('Weather', x.outdoor ? 'outdoors' : 'indoors') + row('Album', STN.album.has(x.id) ? 'visited' : 'new') + '</table>', true);
  }
  function stopTip(n, d, s, now) {
    var S = T.stops.filter(function (q) { return q.day === d && q.slot === s; })[0]; if (!S) return; var x = STN.stops[S.id];
    placeTip(n, head(x) + '<table>' + row('Stop', S.base) + row(S.onTime ? 'Best time' : 'Best in the ' + times(x, 1), S.timePts) + (S.weatherPts ? row(STN.weather[S.weather].name, S.weatherPts) : '') + (S.fest ? row('Festival', S.fest) : '') + row('Points here', '' + plain(S.pts + S.fest), 'sum') + '</table><p style="margin-bottom:0">Energy: ' + (S.energy < 0 ? 'restores ' + -S.energy : S.energy) + (S.railCost ? ', and ' + S.railCost + ' for the train' : '') + '</p>', false, now);
  }
  function hoverSlot(d, s, node) { // a full preview of the move: why it scores, the energy and the new route
    var m = moveFor(d, s), P = m && E.preview(st, m, T); if (!P || busy) return;
    renderFeet(P.after); drawMap($('map'), T, false, P.after); if (!node) return;
    var rows = ''; for (var k in P.parts) rows += row(STN.parts[k], P.parts[k]);
    placeTip(node, '<h3>' + STN.week[d] + ' ' + STN.times[s].toLowerCase() + '</h3><table>' + (rows || row('Nothing changes', '0')) + (rows ? row('Your score', P.delta, 'sum') : '') + '</table>' + (P.perk ? '<p style="margin-bottom:0"><b>' + STN.kinds[P.perk].perk + ':</b> ' + STN.kinds[P.perk].perkText + '</p>' : ''));
  }
  function leaveSlot() { hideTip(); if (st && T && !busy && !$('game').hidden) { renderFeet(); drawMap($('map'), T); } }
  function dayTip(n, d, now) {
    var D = T.days[d], here = T.stops.filter(function (s) { return s.day === d; }), pts = 0, use = 0, back = 0, rests = st.days[d].slots.filter(function (c) { return c && c.rest; }).length;
    here.forEach(function (s) { pts += s.pts; if (s.energy > 0) use += s.energy; else back -= s.energy; }); back += rests;
    placeTip(n, '<h3>' + STN.week[d] + ', ' + STN.weather[D.weather].name.toLowerCase() + '</h3><div class="w">' + STN.weather[D.weather].text + '</div><table>' + row('Energy limit', '' + D.limit) + row('Stops use', '' + use) + (D.rail ? row('Trains use', '' + D.rail) : '') + (back ? row('Rest gives back', '' + back) : '') + '</table><table style="margin-top:8px">' + row('Stops', '' + plain(pts)) + (D.unhurried ? row('All day in one region', 4) : '') + (D.varied ? row('3 different kinds', 2) : '') + (D.fest ? row('Festival in ' + regName(D.fest.region), D.fest.done ? E.FESTIVAL : 0) : '') + (D.over ? row('Over the limit by ' + D.over, D.penalty) : '') + row('Points this day', '' + plain(D.pts), 'sum') + '</table>', true, now);
  }
  function kindTip(n, k, now) {
    var K = STN.kinds[k], c = T.kinds[k].n; placeTip(n, '<h3>' + K.name + ', ' + plural(c, 'stamp') + '</h3><p>' + (st.perks[k] ? 'Reward taken: ' : 'Reward at 3: ') + '<b>' + K.perk + '.</b> ' + K.perkText + '</p><table>' + [3, 4, 5, 6, 7].map(function (q) { return row(q === 7 ? '7 or more stamps' : q + ' stamps', plural(E.STAMPS[q], 'point'), Math.min(c, 7) === q ? 'sum' : ''); }).join('') + '</table>', false, now);
  }
  function scoreTip(now) { var rows = ''; for (var k in T.parts) if (T.parts[k]) rows += row(STN.parts[k], '' + plain(T.parts[k])); placeTip($('scoreStat'), '<h3>Score so far</h3><table>' + rows + row('Total', '' + plain(T.total), 'sum') + '</table><p style="margin-bottom:0">' + E.rank(T.total) + '</p>', true, now); }
  $('scoreStat').onmouseenter = $('scoreStat').onfocus = function () { if (st) scoreTip(); }; $('scoreStat').onmouseleave = $('scoreStat').onblur = hideTip; $('scoreStat').onclick = function () { scoreTip(true); };
  addEventListener('scroll', hideTip, true); addEventListener('resize', function () { hideTip(); if (st && !$('game').hidden) coach(); });

  /* ---------- Choosing and placing ---------- */
  function slotBox(d, s) { return $('week').children[d].children[s + 1]; }
  function clickOffer(id) {
    if (busy) return; hideTip(); var i = st.board.findIndex(function (b) { return b.id === id; });
    if (st.phase !== 'plan') { A.play('no'); return; }
    if (!E.canTake(st, i)) { A.play('no'); say('You need ' + plural(E.cost(st, i), 'coin') + ' for that stop.'); return; }
    sel = sel && sel.type === 'board' && sel.i === i ? null : { type: 'board', i: i }; A.play('pick'); render();
    if (sel && keys) focusSlot(0, 0, 1, 0, true);
  }
  function clickSlot(d, s) {
    if (busy) return; hideTip(); var full = st.days[d].slots[s];
    if (sel && sel.type === 'move') { if (sel.d === d && sel.s === s) { sel = null; A.play('pick'); return render(); } return doRebook([sel.d, sel.s], [d, s]); }
    if (full && (!sel || sel.type === 'book')) {
      if (st.phase !== 'plan' && st.phase !== 'ready') { A.play('no'); return; }
      if (!E.canRebook(st)) { A.play('no'); say('Moving a stop costs ' + E.REBOOK + ' coins.'); if (!hover) stopTip(slotBox(d, s).firstChild, d, s, true); return; }
      sel = { type: 'move', d: d, s: s }; A.play('pick'); render(); if (!hover) stopTip(slotBox(d, s).firstChild, d, s, true); return;
    }
    if (full) { A.play('no'); say('That slot is taken.'); return; }
    if (sel && sel.type === 'board') doTake(sel.i, d, s); else if (sel && sel.type === 'rest') doRest(d, s);
  }
  function focusSlot(d, s, dx, dy, stay) { // the next slot in that direction that can be chosen
    for (var n = 0; n < 21; n++) {
      if (!(stay && n === 0)) { if (dx) { d += dx; if (d > 6) { d = 0; s = (s + 1) % 3; } if (d < 0) { d = 6; s = (s + 2) % 3; } } else { s += dy; if (s > 2) { s = 0; d = (d + 1) % 7; } if (s < 0) { s = 2; d = (d + 6) % 7; } } }
      var b = slotBox(d, s).firstChild; if (!b.disabled) { b.focus({ preventScroll: true }); return; }
    }
  }

  function boardRects() { var o = {}; [].forEach.call($('board').children, function (n) { o[n.dataset.id] = rect(n); }); return o; }
  function slideBoard(old, lag) { // cards close the gap, new ones flip in
    [].forEach.call($('board').children, function (n, i) {
      var r = rect(n), o = old[n.dataset.id];
      if (o) { if (Math.abs(o.left - r.left) > 1) anim(n, [{ transform: 'translateX(' + (o.left - r.left) + 'px)' }, { transform: 'none' }], { duration: 560, delay: i * 25, easing: M.ease.soft, fill: 'backwards' }); }
      else anim(n, [{ transform: 'perspective(800px) translateY(26px) rotateX(-88deg)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'perspective(800px) translateY(0) rotateX(0deg)', opacity: 1 }], { duration: 700, delay: (lag || 0) + 90 + i * 60, easing: M.ease.soft, fill: 'backwards' });
    });
  }
  function dealIn() {
    var lag = M.lag(); slideBoard({}, lag); A.play('flap');
    [].forEach.call($('week').children, function (d, i) { anim(d, [{ opacity: 0, transform: 'translateY(-34px)' }, { opacity: 1, offset: 0.4 }, { opacity: 1, transform: 'none' }], { duration: 640, delay: lag + i * 55, easing: M.ease.soft, fill: 'backwards' }); });
  }
  function flyCard(id, from, to) {
    var g = el('div', 'ghost', '<img alt="" src="' + STN.art.url(id) + '">'), f = M.flight(from, to), col = STN.kinds[STN.stops[id].kind].color; $('fly').appendChild(g); g.style.cssText = 'left:0;top:0;width:' + to.width + 'px;height:' + to.height + 'px;'; g.style.transform = f.keys[0].transform;
    M.hold(1600); if (!STN.calm) { var t0 = performance.now(), last = 0; (function trail(now) { var u = (now - t0) / f.ms; if (u >= 0.96 || !g.isConnected) return; if (now - last > 24 && u > 0.08) { last = now; var p = f.at(u); FX.dust(p.x, p.y, to.width * p.k * 0.42, ['#FFF4CC', '#FFD27A', col]); } requestAnimationFrame(trail); })(t0); }
    return anim(g, f.keys, { duration: f.ms, easing: 'linear', fill: 'forwards' }).then(function () { g.remove(); });
  }
  function flyCoins(from, to, n, delay) {
    if (STN.calm) return; for (var i = 0; i < Math.min(n, 6); i++) (function (i) {
      var c = el('i', 'fcoin'); $('fly').appendChild(c); var a = [from.left + from.width / 2, from.top + from.height / 2], b = [to.left + to.width / 2, to.top + to.height / 2];
      c.style.opacity = 0; c.animate([{ opacity: 1, transform: 'translate(' + a[0] + 'px,' + a[1] + 'px)' }, { opacity: 1, transform: 'translate(' + (a[0] + b[0]) / 2 + 'px,' + (Math.min(a[1], b[1]) - 60 - i * 8) + 'px) scale(1.25)', offset: 0.5 }, { opacity: 1, transform: 'translate(' + b[0] + 'px,' + b[1] + 'px) scale(.8)' }], { duration: 520, delay: (delay || 0) + i * 70, easing: 'ease-in-out' }).finished.catch(function () {}).then(function () { c.remove(); if (i === 0) A.play('coin'); });
    })(i);
  }
  function thud(d, s) {
    var box = slotBox(d, s), e = box.firstChild, r = rect(box), ring = el('div', 'ring'); A.play('place');
    anim(e, [{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 620, easing: M.ease.spring });
    for (var a = 0; a < 7; a++) for (var c = 0; c < 3; c++) { var far = Math.hypot((a - d) * 1.2, c - s); if (far > 0 && far < 2.7) anim(slotBox(a, c), [{ transform: 'none' }, { transform: 'translate(' + (a - d) * 3.5 / far + 'px,' + (c - s) * 3.5 / far + 'px)', offset: 0.3 }, { transform: 'none' }], { duration: 420, delay: 30 + far * 45, easing: 'ease-in-out' }); }
    $('map').querySelector('.route').animate(STN.calm ? [] : [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: STN.calm ? 1 : 1100, easing: 'cubic-bezier(.3,.1,.2,1)' });
    var sl = e.querySelector('.seal'); if (sl) anim(sl, [{ transform: 'scale(3.4) rotate(-26deg)', opacity: 0 }, { transform: 'scale(.86)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 380, delay: 90, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'backwards' });
    ring.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px'; $('fly').appendChild(ring); anim(ring, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.2)' }], { duration: 560, easing: M.ease.out }).then(function () { ring.remove(); });
  }

  async function doTake(i, d, s, from) {
    if (busy) return; busy = true; var was = T, snap = JSON.stringify(st), id = st.board[i].id, order = st.board.map(function (b) { return b.id; }), olds = boardRects(), node = $('board').children[i], src = from || rect(node.querySelector('.pic')), purse = rect($('coinStat'));
    var ev = E.take(st, i, d, s); if (!ev) { busy = false; sel = null; A.play('no'); return render(); }
    undo = snap; save(); sel = null; hideTip(); $('coach').hidden = true; A.play('slide'); node.style.visibility = 'hidden';
    ev.paid.forEach(function (k) { flyCoins(purse, olds[order[k]], 1, k * 60); }); if (ev.gained) flyCoins(olds[id], purse, ev.gained, 120);
    await flyCard(id, src, rect(slotBox(d, s)));
    settle(olds, d, s, was, ev.perk);
  }
  function doRest(d, s) {
    if (busy) return; busy = true; var was = T, snap = JSON.stringify(st), olds = boardRects(); if (!E.konbini(st, d, s)) { busy = false; return A.play('no'); }
    undo = snap; save(); sel = null; hideTip(); flyCoins(rect($('actRest')), rect($('coinStat')), 3, 0); settle(olds, d, s, was, null);
  }
  function settle(olds, d, s, was, perk) {
    busy = false; render(); slideBoard(olds); thud(d, s); FX.float(rect(slotBox(d, s)), signed(T.total - was.total), T.total < was.total); cheer(was, perk);
    if (keys) { if (st.phase === 'ready') $('goTrip').focus(); else if (st.phase === 'plan') $('board').children[0].focus({ preventScroll: true }); }
    if (st.phase === 'fortune') setTimeout(pickFortune, STN.calm ? 0 : 1000); if (st.phase === 'ready') A.play('arrive');
  }
  function doRedeal() {
    var snap = JSON.stringify(st); if (!E.redeal(st)) return A.play('no'); undo = snap; save(); sel = null; A.play('flap'); render(); slideBoard({});
  }
  function doRebook(a, b) {
    if (busy) return; var was = T, snap = JSON.stringify(st), ra = rect(slotBox(a[0], a[1])), rb = rect(slotBox(b[0], b[1])); sel = null; hideTip();
    if (!E.rebook(st, a, b)) { A.play('no'); return render(); }
    undo = snap; save(); render(); A.play('slide'); FX.float(rb, signed(T.total - was.total), T.total < was.total);
    [[slotBox(b[0], b[1]), ra, rb], [slotBox(a[0], a[1]), rb, ra]].forEach(function (m) { if (m[0].classList.contains('full')) anim(m[0].firstChild, [{ transform: 'translate(' + (m[1].left - m[2].left) + 'px,' + (m[1].top - m[2].top) + 'px)', zIndex: 5 }, { transform: 'none', zIndex: 5 }], { duration: 560, easing: M.ease.soft }); });
    cheer(was, null);
  }
  function doBack() {
    if (!undo || busy) return; var olds = boardRects(); st = JSON.parse(undo); undo = null; sel = null; save(); toasts = []; $('toast').hidden = true; A.play('slide'); render(); slideBoard(olds); say('Your last move is undone.');
  }
  function doSkies(d) {
    if (!E.clearSkies(st, d)) return; save(); A.play('perk'); render(); var w = $('week').children[d].querySelector('.wx');
    anim(w, [{ transform: 'scale(.2) rotate(-180deg)' }, { transform: 'scale(1.7) rotate(20deg)', offset: 0.6 }, { transform: 'none' }], { duration: 700, easing: 'ease-out' });
  }

  /* Rewards: stamp perks, festivals reached and postcards completed */
  var toasts = [], toastTimer;
  function cheer(was, perk) {
    if (perk) { var K = STN.kinds[perk]; toast(seal(perk), K.perk, K.name + ' has 3 stamps. ' + K.perkText); A.play('perk'); }
    T.days.forEach(function (D, d) {
      if (!D.fest || !D.fest.done || (was.days[d].fest && was.days[d].fest.done)) return;
      toast(bub('lantern', STN.regions[D.fest.region].deep), STN.seasons[st.season].festival, 'You will be in ' + regName(D.fest.region) + ' on ' + STN.week[d] + ' evening: +' + E.FESTIVAL + ' points.'); A.play('drum'); FX.fireworks(rect(slotBox(d, 2)), 4);
    });
    T.postcards.forEach(function (p) {
      var o = was.postcards.filter(function (q) { return q.id === p.id; })[0]; if (!p.done || !o || o.done) return;
      toast(bub('mail', '#23683F'), 'Postcard ready', STN.postcards[p.id].text + ': +' + p.pts + ' points.'); var n = $('cards').querySelector('[data-id="' + p.id + '"]'), r = rect(n); if (r.width && r.top < innerHeight) FX.confetti(r.left + r.width / 2, r.top, ['#FFD27A', '#FBFCF8', '#D94B2D', '#8FE3D6'], 26); anim(n, [{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'none' }], { duration: 420 });
    });
  }
  function toast(mark, title, text) { toasts.push([mark, title, text]); if ($('toast').hidden) nextToast(); }
  function nextToast() {
    var t = $('toast'), q = toasts.shift(); clearTimeout(toastTimer); t.hidden = true; if (!q) return; void t.offsetWidth;
    t.innerHTML = q[0] + '<div><b>' + q[1] + '</b>' + q[2] + '</div>'; t.hidden = false; toastTimer = setTimeout(nextToast, toasts.length ? 2200 : 3800);
  }

  /* ---------- Dragging and keys ---------- */
  function startDrag(e, n) { if (busy || st.phase !== 'plan' || e.button || e.pointerType === 'touch') return; drag = { n: n, x: e.clientX, y: e.clientY, on: false }; }
  addEventListener('pointermove', function (e) {
    if (!drag) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
      var i = st.board.findIndex(function (b) { return b.id === drag.n.dataset.id; });
      if (!E.canTake(st, i)) { drag = null; A.play('no'); say('You need ' + plural(E.cost(st, i), 'coin') + ' for that stop.'); return; }
      drag.on = true; drag.i = i; sel = { type: 'board', i: i }; hideTip(); render(); A.play('pick'); $('coach').hidden = true;
      var r = rect(slotBox(0, 0)); drag.w = r.width; drag.h = r.height; drag.g = el('div', 'ghost', '<img alt="" src="' + STN.art.url(drag.n.dataset.id) + '">'); drag.g.style.cssText = 'width:' + r.width + 'px;height:' + r.height + 'px;opacity:.9'; $('fly').appendChild(drag.g); drag.n.style.opacity = 0.35;
    }
    drag.g.style.transform = 'translate(' + (e.clientX - drag.w / 2) + 'px,' + (e.clientY - drag.h / 2) + 'px) rotate(' + Math.max(-9, Math.min(9, (e.movementX || 0) * 0.7)) + 'deg)';
    var u = document.elementFromPoint(e.clientX, e.clientY), slot = u && u.closest('.slot.empty');
    if (drag.over !== slot) { if (drag.over) { drag.over.classList.remove('drop'); leaveSlot(); } if (slot) { slot.classList.add('drop'); hoverSlot(+slot.parentNode.dataset.d, +slot.parentNode.dataset.s); } drag.over = slot; }
  });
  function endDrag(e) {
    if (!drag) return; var D = drag; drag = null; if (!D.on) return;
    D.n._dragged = true; setTimeout(function () { D.n._dragged = false; }, 60); D.n.style.opacity = ''; var r = rect(D.g); D.g.remove(); if (D.over) D.over.classList.remove('drop');
    if (D.over && e.type === 'pointerup') doTake(D.i, +D.over.parentNode.dataset.d, +D.over.parentNode.dataset.s, r); else { sel = null; render(); }
  }
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
  addEventListener('pointerdown', function (e) { keys = false; if (!hover && !e.target.closest('.tip')) hideTip(); }, true);
  addEventListener('keydown', function (e) {
    keys = true; if ($('game').hidden || $('dlg').open || busy || !st || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { hideTip(); if (sel) { sel = null; render(); } }
    else if (/^[1-5]$/.test(e.key) && st.board[e.key - 1]) clickOffer(st.board[e.key - 1].id);
    else if (e.key === 'z' || e.key === 'Z') $('actBack').click();
    else if (/^Arrow/.test(e.key) && document.activeElement) {
      var box = document.activeElement.closest('.day>.slot'), v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!box || !v) return;
      e.preventDefault(); focusSlot(+box.dataset.d, +box.dataset.s, v[0], v[1]);
    }
  });

  /* ---------- Dialogs during a trip ---------- */
  function pcButton(id) { var c = STN.postcards[id]; return '<button class="postcard" data-id="' + id + '" aria-pressed="false"><span class="top"><span>To:<br>' + c.to + '</span><span class="mark">' + c.pts + '</span></span><span class="ask">' + c.text + '</span></button>'; }
  function choosePostcards() {
    if (!st || st.phase !== 'postcards' || $('game').hidden) return;
    var pick = [], fore = st.days.map(function (d, i) { var f = T.days[i].fest; return '<div>' + STN.week[i] + '<span class="wx-' + d.weather + '">' + icon(d.weather) + '</span>' + STN.weather[d.weather].name + (f ? '<em style="--reg:' + STN.regions[f.region].deep + '">' + regName(f.region) + '</em>' : '') + '</div>'; }).join('');
    var d = STN.open('<div class="dbody"><h2>Who gets a postcard?</h2><p>Choose 2. Each one asks for something along the way and pays its points if you manage it.</p><div class="choose">' + st.offer.map(pcButton).join('') + '</div><h3>The week ahead' + (st.festivals.length ? ', with 3 festival evenings' : '') + '</h3><div class="fore">' + fore + '</div></div><div class="dfoot"><span id="pickN">0 of 2 chosen</span><button class="btn" id="pcHelp">How to play</button><button class="btn main" id="pcGo" disabled>Pack the bag</button></div>', true);
    [].forEach.call(d.querySelectorAll('.postcard'), function (b) {
      b.onclick = function () {
        var i = pick.indexOf(b.dataset.id); if (i >= 0) pick.splice(i, 1); else { if (pick.length === 2) d.querySelector('.postcard[data-id="' + pick.shift() + '"]').setAttribute('aria-pressed', false); pick.push(b.dataset.id); }
        b.setAttribute('aria-pressed', i < 0); A.play('pick'); $('pickN').textContent = pick.length + ' of 2 chosen'; $('pcGo').disabled = pick.length !== 2;
      };
    });
    $('pcGo').onclick = function () { if (E.choosePostcards(st, pick)) { save(); d.close(); A.play('stamp'); render(); } }; $('pcHelp').onclick = function () { STN.rules(choosePostcards); };
  }
  function pickFortune() {
    if (!st || st.phase !== 'fortune' || $('game').hidden || $('dlg').open) return; hideTip();
    var d = STN.open('<div class="dbody"><h2>Good fortune</h2><p>You drew a paper fortune at a shrine. Keep 1 more postcard.</p><div class="choose">' + st.offer.map(pcButton).join('') + '</div></div>', true);
    [].forEach.call(d.querySelectorAll('.postcard'), function (b) { b.onclick = function () { var was = T; if (!E.fortune(st, b.dataset.id)) return; save(); d.close(); A.play('stamp'); render(); if (T.total > was.total) FX.float(rect($('cards')), signed(T.total - was.total)); if (st.phase === 'ready') A.play('arrive'); }; });
  }
  function depart() {
    if (busy || st.phase !== 'ready') return; var g = st; undo = null; sel = null; busy = true; A.play('depart');
    M.wipe(function () { busy = false; show('trip'); STN.journey.play(g, { home: function () { M.wipe(function () { st = null; show('title'); }); }, again: function () { M.wipe(function () { begin(g.season); }); } }); });
  }

  /* ---------- Wiring ---------- */
  function tools() { [['btnSound', 'sound', 'mute', 'Sound'], ['btnMusic', 'music', 'music', 'Music']].forEach(function (t) { var on = A.on[t[1]], b = $(t[0]); b.innerHTML = icon(on || t[1] === 'music' ? t[1] : t[2]); b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', t[3]); b.title = t[3] + (on ? ' on' : ' off'); b.onclick = function () { A.toggle(t[1]); tools(); }; }); }
  tools(); $('btnHelp').innerHTML = icon('book'); $('btnHelp').onclick = $('btnRules').onclick = function () { STN.rules(); };
  $('btnAlbum').onclick = function () { STN.album.show(); };
  $('btnHome').onclick = function () { if (!busy) { sel = null; M.wipe(function () { show('title'); }); } };
  function fresh(go) { // ask first if a trip would be lost
    if (!loadSave()) return go();
    var d = STN.open('<div class="dbody"><h2>Start a new trip?</h2><p>The trip you are planning now will be lost.</p></div><div class="dfoot"><button class="btn" id="keep">Keep planning</button><button class="btn main" id="fresh">Start a new trip</button></div>');
    $('keep').onclick = function () { d.close(); }; $('fresh').onclick = function () { d.close(); go(); };
  }
  $('btnStart').onclick = function () { fresh(function () { M.wipe(function () { begin(season); }); }); };
  $('btnDaily').onclick = function () { var t = STN.daily.make(STN.daily.key()); fresh(function () { M.wipe(function () { begin(t.season, t.seed, t.key); }); }); };
  $('btnContinue').onclick = function () { var s = loadSave(); if (s) M.wipe(function () { resume(s); }); else renderTitle(); };
  season = STN.seasons[store.get('season', '')] ? store.get('season', '') : 'spring';
  scene = new STN.Scene($('titleScene'), { hour: 0.25, season: season, speed: 110 }); sceneSeason(season); scene.hour = scene.wantHour; show('title'); setTimeout(function () { M.prepare(); warm(); }, 900);

  STN.game = { begin: begin, state: function () { return st; }, busy: function () { return busy; }, load: resume };
})();
