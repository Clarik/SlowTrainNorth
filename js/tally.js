/* Slow Train North: the count. After the journey, each way of scoring is worked out on its own, with buttons to go on or back. */
(function () {
  var STN = (window.STN = window.STN || {});

  function join(list) { return list.map(function (n, i) { return (i ? (n < 0 ? ' − ' : ' + ') : n < 0 ? '−' : '') + Math.abs(n); }).join(''); }
  function sum(list) { return list.reduce(function (a, b) { return a + b; }, 0); }

  /* The whole calculation as data. Every step has lines, and the lines of a step add up to its points.
     A line: { name, calc, pts, cells: [{ d, s, v }], kind }. v is the part of the points that comes from that slot. */
  function steps(st, t) {
    var E = STN.engine, out = [], none = { time: 'No stop was at its best time.', weather: 'The weather changed nothing this week.', days: 'No day earned a bonus this week.' };
    function cell(s, key) { return { d: s.day, s: s.slot, v: key ? s[key] : null }; }
    function on(d) { return t.stops.filter(function (s) { return s.day === d; }); }
    function put(key, rule, lines) { out.push({ key: key, name: STN.parts[key], rule: rule, lines: lines, none: lines.length ? '' : none[key] || 'Nothing to count here.', pts: t.parts[key] }); }
    function perDay(key) {
      return STN.week.map(function (w, d) {
        var l = on(d).filter(function (s) { return s[key]; }), v = l.map(function (s) { return s[key]; });
        return { name: w, calc: l.length > 1 ? join(v) : l.length ? STN.stops[l[0].id].name : '', pts: sum(v), cells: l.map(function (s) { return cell(s, key); }) };
      }).filter(function (l) { return l.cells.length; });
    }
    function short(r) { return STN.regions[r].short || STN.regions[r].name; }

    put('stops', 'Every stop is worth the points on its card.', perDay('base'));
    put('time', 'A stop at its best time of day scores 2.' + (st.season === 'autumn' ? ' In autumn, a Nature stop scores 3.' : ''), perDay('timePts'));
    put('weather', 'Outdoor stops gain 1 in sun, and lose 2 in rain or 1 in snow. Baths gain 1 in rain and 2 in snow.', perDay('weatherPts'));
    put('days', 'A full day in one region scores 4. A day with 3 different kinds scores 2.', t.days.filter(function (D) { return D.bonus; }).map(function (D) {
      return { name: STN.week[D.index], calc: [D.unhurried ? 'one region 4' : '', D.varied ? '3 kinds 2' : ''].filter(Boolean).join(' + '), pts: D.bonus, cells: on(D.index).map(function (s) { return cell(s); }) };
    }));
    put('festivals', 'Each festival evening you spend in its region scores ' + E.FESTIVAL + '.', t.days.filter(function (D) { return D.fest; }).map(function (D) {
      return { name: STN.week[D.index] + ' evening', calc: short(D.fest.region) + (D.fest.done ? '' : ', missed'), pts: D.fest.done ? E.FESTIVAL : 0, cells: D.fest.done ? [{ d: D.index, s: 2, v: E.FESTIVAL }] : [] };
    }));
    put('energy', 'Each energy over a day’s limit costs 3 points.', t.days.map(function (D) {
      var used = Math.max(0, D.used); return { name: STN.week[D.index], calc: D.over ? used + ' used, limit ' + D.limit + ': ' + D.over + ' × −3' : used + ' used, limit ' + D.limit, pts: D.over ? D.penalty : 0, cells: D.over ? on(D.index).map(function (s) { return cell(s); }) : [] };
    }));
    put('stamps', '3, 4, 5, 6 or 7 stamps of one kind score 3, 5, 8, 12 or 16.', STN.kindOrder.map(function (k) {
      var n = t.kinds[k].n; return { name: STN.kinds[k].name, kind: k, calc: n + (n === 1 ? ' stamp' : ' stamps'), pts: t.kinds[k].pts, cells: t.stops.filter(function (s) { return s.kind === k; }).map(function (s) { return cell(s); }) };
    }));
    var regions = STN.regions.map(function (R, r) { return { name: R.name, calc: t.regions[r] ? '' : 'not visited', pts: t.regions[r] ? 2 : 0, cells: t.stops.filter(function (s) { return s.region === r; }).map(function (s) { return cell(s); }) }; });
    if (t.regions.every(Boolean)) regions.push({ name: 'All 7 regions', calc: '', pts: 4, cells: [] });
    put('regions', 'Each region you visit scores 2. Visiting all 7 scores 4 more.', regions);
    var a = t.stops[0], z = t.stops[t.stops.length - 1];
    put('ends', 'Starting on Monday in Kyushu scores 3. Finishing in Hokkaido scores 3.', a ? [
      { name: 'Start', calc: STN.stops[a.id].name + ', ' + short(a.region), pts: t.startOk ? 3 : 0, cells: t.startOk ? [{ d: a.day, s: a.slot, v: 3 }] : [] },
      { name: 'Finish', calc: STN.stops[z.id].name + ', ' + short(z.region), pts: t.endOk ? 3 : 0, cells: t.endOk ? [{ d: z.day, s: z.slot, v: 3 }] : [] }
    ] : []);
    put('postcards', 'A postcard pays its points if you did what it asked.', t.postcards.map(function (p) { return { name: STN.postcards[p.id].text, calc: p.done ? 'done' : p.have + ' of ' + p.need, pts: p.done ? p.pts : 0, cells: [], long: true }; }));
    put('coins', 'Every 3 coins left over score 1.', [{ name: st.coins + (st.coins === 1 ? ' coin' : ' coins') + ' left', calc: '1 for every 3', pts: t.parts.coins, cells: [] }]);
    return out;
  }

  function show(root, st, t, done) {
    var D = STN.dom, A = STN.audio, M = STN.motion, FX = STN.fx, el = D.el, icon = STN.icon, list = steps(st, t), N = list.length, at = -1, run = 0;
    var before = list.map(function (_, i) { return sum(list.slice(0, i).map(function (p) { return p.pts; })); });
    root.innerHTML = '<div class="tally"><nav class="tline" aria-label="Ways of scoring"><span class="ttrain" aria-hidden="true"><i>' + icon('train') + '</i></span>' + list.map(function (p, i) { return '<button class="tst" data-i="' + i + '"><i></i><span>' + p.name + '</span></button>'; }).join('') + '</nav>' +
      '<section class="tboard" aria-label="Your week">' + st.days.map(function (day, d) {
        return '<div class="td"><div class="tdn"><b>' + STN.week[d] + '</b>' + icon(day.weather) + '</div>' + day.slots.map(function (c, s) { return '<div class="tc" data-c="' + d + s + '">' + (!c || c.rest ? '<div class="r">' + icon('cup') + '</div>' : '<img alt="' + STN.stops[c.id].name + '" src="' + STN.art.url(c.id) + '"><span class="cap">' + STN.stops[c.id].name + '</span>') + '<b class="tv"></b></div>'; }).join('') + '</div>';
      }).join('') + '</section>' +
      '<section class="tcalc"><header aria-live="polite"></header><ul></ul><div class="tsub"><span></span><b>0</b></div><div class="ttot"><span>Total so far</span><b>0</b></div></section>' +
      '<footer class="tfoot"><button class="btn" id="tPrev">Previous</button><button class="btn" id="tSkip">See the result</button><button class="btn main" id="tNext">Next</button></footer></div>';
    var q = function (s) { return root.querySelector(s); }, box = q('.tally'), head = q('.tcalc header'), rows = q('.tcalc ul'), sub = q('.tsub b'), tot = q('.ttot b'), board = q('.tboard'), prev = q('#tPrev'), next = q('#tNext'), stations = root.querySelectorAll('.tst');

    function tick(e, to, ms) { // counts to a number; a later call takes over
      var from = e._n || 0; e._n = to; if (STN.calm || !ms || from === to) { e.textContent = D.plain(to); return; }
      var t0 = performance.now(); (function f(now) { if (e._n !== to || !e.isConnected) return; var u = Math.min(1, Math.max(0, (now - t0) / ms)); e.textContent = D.plain(Math.round(from + (to - from) * (1 - Math.pow(1 - u, 3)))); if (u < 1) requestAnimationFrame(f); })(t0);
    }
    function middle(e, z) { var r = e.getBoundingClientRect(); return { left: r.left + r.width / 2 - z / 2, top: r.top + r.height / 2 - z / 2, width: z, height: z }; }
    function clear() { [].forEach.call(document.querySelectorAll('.tchip'), function (c) { c.remove(); }); }
    function fly(text, from, to, neg, wait) { // a number travels along a curve
      if (STN.calm) return Promise.resolve(); var c = el('div', 'tchip' + (neg ? ' neg' : ''), text), f = M.flight(middle(from, 30), middle(to, 30), 5); c.style.opacity = 0; D.$('fly').appendChild(c);
      return c.animate(f.keys.map(function (k, i) { return { transform: k.transform, opacity: i > 33 ? 0 : 1 }; }), { duration: Math.min(440, f.ms * 0.68), delay: wait || 0, easing: 'linear' }).finished.catch(function () {}).then(function () { c.remove(); });
    }
    function pop(e, big) { D.anim(e, [{ transform: 'scale(' + (big || 1.5) + ')' }, { transform: 'none' }], { duration: 480, easing: M.ease.spring }); }

    async function go(i) {
      var my = ++run, P = list[i], dir = i < at ? -1 : 1, count = 0; at = i; clear(); M.hold(2500);
      q('.ttrain').style.transform = 'translate3d(' + i * 100 + '%,0,0)';
      [].forEach.call(stations, function (b, j) { b.className = 'tst' + (j === i ? ' now' : j < i ? ' past' : ''); b.firstChild.textContent = j < i ? D.plain(list[j].pts) : ''; if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); b.setAttribute('aria-label', list[j].name + (j < i ? ', ' + D.plural(list[j].pts, 'point') : '')); });
      head.innerHTML = '<small>' + (i + 1) + ' of ' + N + '</small><h2>' + P.name + '</h2><p>' + P.rule + '</p>';
      rows.innerHTML = P.none ? '<li class="in"><span class="n">' + P.none + '</span></li>' : P.lines.map(function (l) { return '<li class="' + (l.pts ? '' : 'zero') + (l.long ? ' long' : '') + '">' + (l.kind ? D.seal(l.kind) : '') + '<span class="n">' + l.name + '</span><span class="c">' + l.calc + '</span><b>' + D.plain(l.pts) + '</b></li>'; }).join(''); rows.scrollTop = 0;
      q('.tsub span').textContent = P.name; tick(sub, 0, 0); sub.className = ''; tick(tot, before[i], 350); q('.ttot span').textContent = 'Total so far';
      var uses = P.lines.some(function (l) { return l.cells.length; }); board.classList.toggle('some', uses);
      [].forEach.call(board.querySelectorAll('.tc'), function (c) { c.className = 'tc'; c.lastChild.textContent = ''; });
      prev.disabled = !i; next.textContent = i === N - 1 ? 'See the result' : 'Next'; q('#tSkip').style.visibility = i === N - 1 ? 'hidden' : '';
      D.anim(head, [{ opacity: 0, transform: 'translate3d(' + dir * 34 + 'px,0,0)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: M.ease.out });
      await D.wait(430);
      for (var k = 0; k < P.lines.length; k++) {
        if (my !== run) return; var l = P.lines[k], li = rows.children[k], to = li.lastChild; li.classList.add('in');
        if (rows.scrollHeight > rows.clientHeight) rows.scrollTop = li.offsetTop - rows.clientHeight / 2;
        var chips = l.cells.map(function (c, n) { // the stops of this line light up, and their points fly into the sum
          var e = board.querySelector('[data-c="' + c.d + c.s + '"]'); e.classList.add('lit'); if (c.v !== null) { e.lastChild.textContent = D.signed(c.v); e.lastChild.className = 'tv' + (c.v < 0 ? ' neg' : ''); }
          D.anim(e, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.35 }, { transform: 'none' }], { duration: 420, delay: n * 60, easing: 'ease-out' });
          return c.v === null ? null : fly(D.signed(c.v), e.lastChild, to, c.v < 0, 30 + n * 55);
        }).filter(Boolean);
        if (l.pts || l.cells.length) A.play(l.pts < 0 ? 'no' : 'pick');
        if (chips.length) await Promise.all(chips); else await D.wait(l.pts ? 300 : 110);
        if (my !== run) return; li.classList.add('got'); if (l.pts) pop(to); count += l.pts; tick(sub, count, 260); sub.className = count < 0 ? 'neg' : '';
        l.cells.forEach(function (c) { var e = board.querySelector('[data-c="' + c.d + c.s + '"]'); e.classList.remove('lit'); e.classList.add('was'); });
        await D.wait(l.pts ? 70 : 30);
      }
      if (my !== run) return; tick(sub, P.pts, 0); sub.className = P.pts < 0 ? 'neg' : '';
      if (P.pts) { await D.wait(220); if (my !== run) return; await fly(D.signed(P.pts), sub, tot, P.pts < 0); if (my !== run) return; pop(tot, 1.22); A.play(P.pts < 0 ? 'no' : 'coin'); if (P.pts > 0) { var r = tot.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, ['#FFB43A', '#FFF4CC'], 18, 150); } }
      tick(tot, before[i] + P.pts, 420); if (i === N - 1) q('.ttot span').textContent = 'Final score'; box.dataset.done = i;
    }
    function leave() { run++; clear(); removeEventListener('keydown', keys); done(); }
    function on() { if (at < 0) return; A.play('pick'); if (at === N - 1) leave(); else go(at + 1); }
    function back() { if (at > 0) { A.play('pick'); go(at - 1); if (at === 0) next.focus({ preventScroll: true }); } }
    function keys(e) {
      if (!box.isConnected) return removeEventListener('keydown', keys); if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || D.$('dlg').open) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); on(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
    }
    next.onclick = on; prev.onclick = back; q('#tSkip').onclick = function () { if (at >= 0) leave(); };
    [].forEach.call(stations, function (b) { b.onclick = function () { if (at >= 0) { A.play('pick'); go(+b.dataset.i); } }; });
    addEventListener('keydown', keys); next.focus({ preventScroll: true });
    M.after(function () { if (box.isConnected && at < 0) go(0); });
  }

  STN.tally = { steps: steps, show: show };
})();
