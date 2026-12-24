/* Slow Train North: the finale. The week plays back through a train window, then the trip is scored. */
(function () {
  var STN = window.STN;
  var LABEL = STN.parts, SPEEDS = [1, 2.5];

  function play(st, on) {
    var D = STN.dom, el = D.el, A = STN.audio, icon = STN.icon, t = STN.engine.score(st), root = D.$('trip'), speed = SPEEDS[STN.store.get('fast', 0) ? 1 : 0], skip = false, total = 0, wake = null, rush = false;
    root.innerHTML = '<section class="win" aria-label="Train window" title="Select the window to move on"><canvas class="land-view"></canvas><div class="station"><div class="drift"><canvas class="view"></canvas><canvas class="live"></canvas></div></div><div class="gains"></div><div class="plate" hidden></div><div class="bigstamp" aria-hidden="true"></div><div class="daycard"></div></section>' +
      '<aside class="log"><div class="panel total">Points so far<b>0</b></div><div class="panel map-panel"><svg role="img" aria-label="Your route"></svg><svg class="over" aria-hidden="true"></svg></div><div class="panel"><h2>Postcards to send</h2><div class="pcs">' + t.postcards.map(STN.postcardRow).join('') + '</div></div></aside>' +
      '<div class="strip"><div class="frames" aria-hidden="true">' + new Array(8).join('<div class="trio"><div class="frame"></div><div class="frame"></div><div class="frame"></div></div>') + '</div><div class="ctl"><button class="btn" data-x="1" aria-pressed="' + (speed === 1) + '">Normal</button><button class="btn" data-x="2.5" aria-pressed="' + (speed > 1) + '">Fast</button><button class="btn main" data-skip>Skip to the score</button></div></div>';
    STN.quality = 1; var q = function (s) { return root.querySelector(s); }, scene = new STN.Scene(q('canvas'), { hour: 0, train: false, season: st.season, snowy: false, speed: 0 }), live = new STN.Living(q('.live')), EASE = STN.motion.ease, land = -1;
    var view = q('.view'), station = q('.station'), drift = q('.drift'), plate = q('.plate'), gains = q('.gains'), stamp = q('.bigstamp'), card = q('.daycard'), num = q('.total b'), svg = q('svg'), over = q('svg.over'), frames = root.querySelectorAll('.frame'), running = [];
    var pts = STN.drawMap(svg, t, true), route = svg.querySelector('.route'), pins = svg.querySelectorAll('.pin'), at = 0;
    [].forEach.call(pins, function (p) { p.style.opacity = 0.35; }); route.style.opacity = 0.3;
    var NS = 'http://www.w3.org/2000/svg', done = document.createElementNS(NS, 'path'), token = document.createElementNS(NS, 'circle'); done.setAttribute('class', 'route'); token.setAttribute('class', 'token'); token.setAttribute('r', 5.5); over.setAttribute('viewBox', svg.getAttribute('viewBox')); over.appendChild(done); over.appendChild(token); // its own layer, so the land is not redrawn
    if (pts[0]) move(pts[0]); scene.start();

    [].forEach.call(root.querySelectorAll('[data-x]'), function (b) { b.onclick = function () { speed = +b.dataset.x; STN.store.set('fast', speed > 1 ? 1 : 0); [].forEach.call(root.querySelectorAll('[data-x]'), function (c) { c.setAttribute('aria-pressed', c === b); }); running.forEach(function (a) { a.playbackRate = speed; }); }; });
    q('[data-skip]').onclick = function () { skip = true; running.forEach(function (a) { try { a.finish(); } catch (e) { /* already over */ } }); if (wake) wake(); };

    q('.win').onclick = function () { rush = true; scene.leave(); running.slice().forEach(function (a) { try { a.finish(); } catch (e) { /* already over */ } }); if (wake) wake(); }; // on to the next beat

    function wait(ms) { if (skip) return Promise.resolve(); if (STN.calm) ms = Math.min(ms, 500); return new Promise(function (r) { var id = setTimeout(end, ms / speed); function end() { clearTimeout(id); wake = null; r(); } wake = end; }); }
    function anim(e, k, o) { if (skip || STN.calm) o.duration = 1, o.delay = 0; var a = e.animate(k, o); a.playbackRate = speed; running.push(a); return a.finished.catch(function () {}).then(function () { running.splice(running.indexOf(a), 1); }); }
    function move(p) { token.setAttribute('cx', p[0]); token.setAttribute('cy', p[1]); }
    function add(n) {
      var from = total, t0 = performance.now(); total += n; if (skip || STN.calm) { num.textContent = total; return; } var to = total;
      (function f(now) { var u = Math.min(1, Math.max(0, (now - t0) / 420)); if (total !== to) return; num.textContent = Math.round(from + n * u); if (u < 1) requestAnimationFrame(f); })(t0); num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump');
    }
    function chip(text, neg) { var c = el('div', 'gain-chip' + (neg ? ' neg' : ''), text); gains.appendChild(c); return anim(c, [{ transform: 'translateX(46px) scale(.8)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: EASE.soft }); }
    function ride(i, far) { // the token follows the line to stop i; the promise ends a little early, so the station can roll in
      if (i === 0) return wait(500); var a = pts[i - 1], b = pts[i], len = Math.hypot(a[0] - b[0], a[1] - b[1]), ms = (skip || STN.calm) ? 0 : Math.max(far ? 1900 : 0, Math.min(1500, 700 + len * 11)) / speed, base = 'M' + pts.slice(0, i).map(function (p) { return p.join(' '); }).join('L');
      rush = false; return new Promise(function (r) { var t0 = performance.now(); (function f(now) { var u = ms && !skip && !rush ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1, e = u * u * (3 - 2 * u), p = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]; move(p); done.setAttribute('d', base + 'L' + p.join(' ')); if (u < 1) requestAnimationFrame(f); if (u >= (far ? 0.72 : 0.6)) r(); })(t0); });
    }

    async function dayCard(d, end) {
      var W = STN.weather[d.weather], first = t.stops.filter(function (s) { return s.day === d.index; })[0], rows = '';
      card.style.setProperty('--reg', first ? STN.regions[first.region].color : '#7C8A86');
      if (end) {
        if (d.unhurried) rows += '<tr><td>All day in one region</td><td>+4</td></tr>'; if (d.varied) rows += '<tr><td>3 different kinds</td><td>+2</td></tr>'; if (d.over) rows += '<tr><td>Over your energy by ' + d.over + '</td><td>' + D.signed(d.penalty) + '</td></tr>';
        if (!rows) return; card.innerHTML = '<div class="w">' + STN.week[d.index] + ' ends</div><table>' + rows + '</table><div class="ln"></div>'; if (d.bonus + d.penalty) { add(d.bonus + d.penalty); A.play(d.over ? 'no' : 'coin'); }
      } else card.innerHTML = '<div class="big">' + ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][d.index] + '</div><div class="wx wx-' + d.weather + '">' + icon(d.weather) + W.name + '</div><div class="ln"></div>';
      await anim(card, [{ opacity: 0, transform: 'translate(-50%,-30%)' }, { opacity: 1, transform: 'translate(-50%,-50%)' }], { duration: 560, easing: EASE.soft, fill: 'forwards' });
      await wait(end ? 1050 : 650); await anim(card, [{ opacity: 1, transform: 'translate(-50%,-50%)' }, { opacity: 0, transform: 'translate(-50%,-66%)' }], { duration: 300, easing: EASE.in, fill: 'forwards' });
    }
    async function visit(S, i) {
      STN.motion.hold(9000);
      var x = STN.stops[S.id], R = STN.regions[S.region], K = STN.kinds[S.kind];
      var next = new Image(), far = land !== S.region; next.src = STN.art.vector(S.id); scene.want = 560; A.rail(!skip);
      if (far) { land = S.region; if (skip) setLand(S.region, S.slot, S.weather); else scene.tunnel(function () { setLand(S.region, S.slot, S.weather); }); } else scene.wantHour = S.slot;
      await Promise.all([ride(i, far), skip ? 0 : next.decode().catch(function () {}).then(function () { picture(next); })]); if (skip) { A.rail(false); return finishStop(S, i, x); }
      gains.innerHTML = ''; plate.style.setProperty('--reg', R.color); plate.innerHTML = '<div class="w">' + STN.times[S.slot] + ' in ' + x.town + ', ' + R.name + '</div><h2>' + x.name + '</h2><p>' + x.line + '</p>';
      scene.want = 0; A.rail(false); live.play({ kind: S.kind, time: S.slot, weather: S.weather, outdoor: S.outdoor, season: st.season });
      anim(drift, [{ transform: 'translate3d(-5%,0,0)' }, { transform: 'translate3d(0,0,0)', offset: 0.28, easing: 'linear' }, { transform: 'translate3d(2.2%,0,0)' }], { duration: 5200, easing: EASE.out, fill: 'forwards' });
      await anim(station, [{ transform: 'translate3d(102%,0,0)' }, { transform: 'none' }], { duration: 940, easing: EASE.out, fill: 'forwards' }); A.play('arrive'); scene.leave(); scene.stop(); // nothing of the landscape can be seen now
      plate.hidden = false; anim(plate, [{ transform: 'translateY(56px)', opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: EASE.soft });
      await wait(140); stamp.style.setProperty('--k', K.color); stamp.innerHTML = '<span lang="ja">' + K.jp + '</span><small>' + x.town + '</small>';
      await anim(stamp, [{ opacity: 0, transform: 'scale(2.7) rotate(-24deg)' }, { opacity: 1, transform: 'scale(1) rotate(-9deg)' }], { duration: 230, easing: 'cubic-bezier(.6,0,1,.7)', fill: 'forwards' });
      A.play('stamp'); var sr = stamp.getBoundingClientRect(); if (!skip) STN.fx.burst(sr.left + sr.width / 2, sr.top + sr.height / 2, [K.color, '#FFF4CC', K.color], 30, sr.width * 2.2); anim(stamp, [{ transform: 'scale(.93) rotate(-9deg)' }, { transform: 'scale(1) rotate(-9deg)' }], { duration: 520, easing: EASE.spring }); anim(q('.win'), [{ transform: 'none' }, { transform: 'translate(3px,5px)' }, { transform: 'translate(-3px,-2px)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); finishStop(S, i, x);
      chip(D.plural(S.base, 'point')); await wait(150); if (S.timePts) { chip('Best time ' + D.signed(S.timePts)); await wait(150); } if (S.weatherPts) { chip(STN.weather[S.weather].name + ' ' + D.signed(S.weatherPts), S.weatherPts < 0); await wait(150); }
      if (S.fest) { chip(STN.seasons[st.season].festival + ' ' + D.signed(S.fest)); A.play('drum'); if (!skip) STN.fx.fireworks(q('.win').getBoundingClientRect(), 9); await wait(1100); }
      await wait(900); var goal = num.getBoundingClientRect();
      [].forEach.call(gains.children, function (c, n) { var cr = c.getBoundingClientRect(); anim(c, [{ transform: 'none', opacity: 1 }, { transform: 'translate(' + (goal.left + goal.width / 2 - cr.left - cr.width / 2) + 'px,' + (goal.top + goal.height / 2 - cr.top - cr.height / 2) + 'px) scale(.3)', opacity: 0 }], { duration: 460, delay: n * 55, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' }); });
      anim(stamp, [{ opacity: 1, transform: 'rotate(-9deg)' }, { opacity: 0, transform: 'rotate(-9deg) scale(.86)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' });
      anim(plate, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-60px)', opacity: 0 }], { duration: 340, easing: 'ease-in', fill: 'forwards' }).then(function () { plate.hidden = true; plate.getAnimations().forEach(function (a) { a.cancel(); }); });
      scene.want = 560; scene.start(); await anim(station, [{ transform: 'none' }, { transform: 'translate3d(-102%,0,0)' }], { duration: 660, easing: 'cubic-bezier(.6,.02,.85,.5)', fill: 'forwards' }); live.stop(); gains.innerHTML = '';
    }
    function picture(im) { // painted once at the window's size, so sliding it costs nothing
      var z = Math.min(2, window.devicePixelRatio || 1), W = view.clientWidth * z, H = view.clientHeight * z, iw = im.naturalWidth || 600, ih = im.naturalHeight || 400, k = Math.max(W / iw, H / ih); if (!W || !H) return;
      view.width = Math.round(W); view.height = Math.round(H); try { view.getContext('2d').drawImage(im, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k); } catch (e) { /* the station stays plain */ }
    }
    function setLand(region, hour, weather) { scene.region = region; scene.hour = scene.wantHour = hour; scene.weather = weather; scene.snowy = weather === 'snow'; }
    function finishStop(S, i, x) {
      add(S.pts + S.fest); if (pins[i]) { pins[i].style.opacity = 1; } var f = frames[S.day * 3 + S.slot]; f.innerHTML = '<img alt="" src="' + STN.art.url(x.id) + '">';
      [].forEach.call(frames, function (g) { g.classList.remove('now'); }); f.classList.add('now');
    }

    function dawn(d, day) { // each night ends in a tunnel, and morning is at the other side
      var S = t.stops.filter(function (q) { return q.day === d; })[0], reg = S ? S.region : land, go = function () { setLand(reg, 0, day.weather); }; land = reg; if (skip || d === 0) go(); else scene.tunnel(go);
    }

    (async function run() {
      await wait(500);
      for (var d = 0; d < 7; d++) {
        var day = t.days[d]; scene.want = 420; dawn(d, day);
        if (!skip) { dayCard(day, false); await wait(850); } // the sign fades while the train is already on its way
        for (var s = 0; s < 3; s++) {
          scene.wantHour = s; var S = t.stops.filter(function (q) { return q.day === d && q.slot === s; })[0];
          if (S) await visit(S, at++); else { frames[d * 3 + s].innerHTML = '<span style="display:grid;place-items:center;height:100%;color:#B9D3CB">' + icon('cup') + '</span>'; scene.want = 60; await wait(700); }
        }
        if (skip) add(day.bonus + day.penalty); else await dayCard(day, true);
      }
      A.rail(false); await wait(400); scene.leave(); live.stop(); A.play('horn'); await STN.motion.wipe(function () { scene.stop(); record(); STN.tally.show(root, st, t, results); }, true);
    })();

    var kept = null; // what this trip added to the records, saved once
    function record() {
      STN.motion.hold(-1);
      var best = STN.store.get('best', {}), old = best[st.season] || 0, top1 = t.total > old, trips = STN.store.get('trips', { n: 0, sum: 0, top: 0 }), fresh = STN.album.add(t.stops.map(function (s) { return s.id; })), today = '';
      trips.n++; trips.sum += t.total; trips.top = Math.max(trips.top, t.total); STN.store.set('trips', trips);
      if (st.daily) { var had = STN.store.get('daily', null), top = had && had.key === st.daily ? had.score : 0; if (t.total > top) STN.store.set('daily', { key: st.daily, score: t.total }); today = 'Today’s trip, '; }
      if (top1) { best[st.season] = t.total; STN.store.set('best', best); } STN.store.set('save', null);
      kept = { old: old, record: top1, fresh: fresh, today: today, seen: false };
    }
    function results() {
      var old = kept.old, record = kept.record, fresh = kept.fresh, today = kept.today, first = !kept.seen; kept.seen = true; if (first) A.play('finish');
      var next = STN.engine.nextRank(t.total), rows = Object.keys(LABEL).map(function (k) { return '<tr><td>' + LABEL[k] + '</td><td>' + D.plain(t.parts[k]) + '</td></tr>'; }).join('');
      var photos = t.days.map(function (d) { var slots = st.days[d.index].slots.map(function (c) { return c.rest ? '<div class="r" title="Konbini break">' + icon('cup') + '</div>' : '<img alt="' + STN.stops[c.id].name + '" title="' + STN.stops[c.id].name + '" src="' + STN.art.url(c.id) + '">'; }).join(''); return '<figure>' + slots + '<figcaption>' + STN.week[d.index] + ', ' + D.plural(d.pts, 'point') + '</figcaption></figure>'; }).join('');
      root.innerHTML = '<div class="result"><div class="rscroll"><article class="cert"><header><div><p>' + (today ? today + STN.seasons[st.season].name.toLowerCase() : STN.seasons[st.season].name + ' trip') + '</p><h2>' + STN.engine.rank(t.total) + '</h2><p>' + (record ? (old ? 'A new best for this season. The old one was ' + old + '.' : 'Your first finished trip in this season.') : 'Your best in this season is ' + old + '.') + (next ? ' ' + D.plural(next[0] - t.total, 'more point') + ' for ' + next[1] + '.' : '') + '</p></div><div class="sum"><b>0</b>points</div></header>' +
        '<section><h3>Score</h3><table class="rt">' + rows + '</table></section><section><h3>Postcards</h3>' + t.postcards.map(STN.postcardRow).join('') + '<h3 style="margin-top:16px">Stamps</h3><table class="rt">' + STN.kindOrder.map(function (k) { return '<tr><td>' + STN.kinds[k].name + ', ' + D.plural(t.kinds[k].n, 'stamp') + '</td><td>' + t.kinds[k].pts + '</td></tr>'; }).join('') + '</table></section>' +
        '<section style="grid-column:1/-1"><h3>Travel album</h3><p>' + (fresh.length ? D.plural(fresh.length, 'new stop') + ' this trip. ' : 'No new stops this trip. ') + 'You have now visited ' + STN.album.size() + ' of ' + STN.stopIds.length + '.</p></section><section class="photos" aria-label="Your week in pictures">' + photos + '</section></article></div><footer class="rfoot"><button class="btn main" id="rAgain">Travel again</button><button class="btn" id="rTally">Go through the score</button><button class="btn" id="rAlbum">Open the album</button><button class="btn" id="rHome">Title screen</button></footer></div>';
      D.$('rAgain').onclick = on.again; D.$('rHome').onclick = on.home; D.$('rAlbum').onclick = STN.album.show; D.$('rTally').onclick = function () { STN.tally.show(root, st, t, results); };
      var n = q('.sum b'), t0 = performance.now(); if (STN.calm) n.textContent = t.total; else (function f(now) { var u = Math.min(1, Math.max(0, (now - t0) / 1300)); n.textContent = Math.round(t.total * (1 - Math.pow(1 - u, 3))); if (u < 1 && n.isConnected) requestAnimationFrame(f); })(t0);
      [].forEach.call(root.querySelectorAll('.photos img,.photos .r'), function (e, i) { anim(e, [{ opacity: 0, transform: 'translateY(34px) rotate(5deg) scale(.86)' }, { opacity: 1, offset: 0.35 }, { opacity: 1, transform: 'none' }], { duration: 620, delay: 700 + i * 45, easing: EASE.soft, fill: 'backwards' }); });
      D.$('rAgain').focus({ preventScroll: true }); if (record && first) setTimeout(function () { if (n.isConnected) STN.fx.confetti(innerWidth / 2, innerHeight * 0.35, ['#D94B2D', '#FFD27A', '#2B7D4B', '#2F7FB8', '#FBFCF8'], 90); }, 1000); STN.lastResult = t;
    }
  }
  STN.journey = { play: play };
})();
