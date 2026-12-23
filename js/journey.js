/* Slow Train North: the finale. The week plays back through a train window, then the trip is scored. */
(function () {
  var STN = window.STN;
  var LABEL = { stops: 'Stops', time: 'Best times', weather: 'Weather', days: 'Good days', energy: 'Too tired', stamps: 'Stamp book', regions: 'Regions visited', ends: 'South and north ends', postcards: 'Postcards', coins: 'Coins left' };

  function play(st, on) {
    var D = STN.dom, el = D.el, A = STN.audio, icon = STN.icon, t = STN.engine.score(st), root = D.$('trip'), speed = 1, skip = false, total = 0, wake = null;
    root.innerHTML = '<section class="win" aria-label="Train window"><canvas></canvas><img class="view" alt=""><div class="gains"></div><div class="plate" hidden></div><div class="bigstamp" aria-hidden="true"></div><div class="daycard"></div></section>' +
      '<aside class="log"><div class="panel total">Points so far<b>0</b></div><div class="panel map-panel"><svg role="img" aria-label="Your route"></svg></div><div class="panel"><h2>Postcards to send</h2><div class="pcs">' + t.postcards.map(STN.postcardRow).join('') + '</div></div></aside>' +
      '<div class="strip"><div class="frames" aria-hidden="true">' + new Array(8).join('<div class="trio"><div class="frame"></div><div class="frame"></div><div class="frame"></div></div>') + '</div><div class="ctl"><button class="btn" data-x="1" aria-pressed="true">Normal</button><button class="btn" data-x="2.500" aria-pressed="false">Fast</button><button class="btn main" data-skip>Skip to the score</button></div></div>';
    var q = function (s) { return root.querySelector(s); }, scene = new STN.Scene(q('canvas'), { hour: 0, train: false, season: st.season, snowy: false, speed: 0 });
    var view = q('.view'), plate = q('.plate'), gains = q('.gains'), stamp = q('.bigstamp'), card = q('.daycard'), num = q('.total b'), svg = q('svg'), frames = root.querySelectorAll('.frame'), running = [];
    var pts = STN.drawMap(svg, t, true), route = svg.querySelector('.route'), pins = svg.querySelectorAll('.pin'), at = 0;
    [].forEach.call(pins, function (p) { p.style.opacity = 0.35; }); route.style.opacity = 0.3;
    var NS = 'http://www.w3.org/2000/svg', done = document.createElementNS(NS, 'path'), token = document.createElementNS(NS, 'circle'); done.setAttribute('class', 'route'); token.setAttribute('class', 'token'); token.setAttribute('r', 5.5); svg.appendChild(done); svg.appendChild(token);
    if (pts[0]) move(pts[0]); scene.start();

    [].forEach.call(root.querySelectorAll('[data-x]'), function (b) { b.onclick = function () { speed = +b.dataset.x; [].forEach.call(root.querySelectorAll('[data-x]'), function (c) { c.setAttribute('aria-pressed', c === b); }); running.forEach(function (a) { a.playbackRate = speed; }); }; });
    q('[data-skip]').onclick = function () { skip = true; running.forEach(function (a) { try { a.finish(); } catch (e) { /* already over */ } }); if (wake) wake(); };

    function wait(ms) { if (skip) return Promise.resolve(); if (STN.calm) ms = Math.min(ms, 500); return new Promise(function (r) { var id = setTimeout(end, ms / speed); function end() { clearTimeout(id); wake = null; r(); } wake = end; }); }
    function anim(e, k, o) { if (skip || STN.calm) o.duration = 1, o.delay = 0; var a = e.animate(k, o); a.playbackRate = speed; running.push(a); return a.finished.catch(function () {}).then(function () { running.splice(running.indexOf(a), 1); }); }
    function move(p) { token.setAttribute('cx', p[0]); token.setAttribute('cy', p[1]); }
    function add(n) {
      var from = total, t0 = performance.now(); total += n; if (skip || STN.calm) { num.textContent = total; return; } var to = total;
      (function f(now) { var u = Math.min(1, Math.max(0, (now - t0) / 420)); if (total !== to) return; num.textContent = Math.round(from + n * u); if (u < 1) requestAnimationFrame(f); })(t0); num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump');
    }
    function chip(text, neg) { var c = el('div', 'gain-chip' + (neg ? ' neg' : ''), text); gains.appendChild(c); return anim(c, [{ transform: 'rotateX(90deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'ease-out' }); }
    function ride(i) { // the token follows the line to stop i
      if (i === 0) return Promise.resolve(); var a = pts[i - 1], b = pts[i], len = Math.hypot(a[0] - b[0], a[1] - b[1]), ms = (skip || STN.calm) ? 0 : Math.min(1500, 500 + len * 14) / speed, base = 'M' + pts.slice(0, i).map(function (p) { return p.join(' '); }).join('L');
      return new Promise(function (r) { var t0 = performance.now(); (function f(now) { var u = ms && !skip ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1, e = u * u * (3 - 2 * u), p = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]; move(p); done.setAttribute('d', base + 'L' + p.join(' ')); if (u < 1) requestAnimationFrame(f); else r(); })(t0); });
    }

    async function dayCard(d, end) {
      var W = STN.weather[d.weather], first = t.stops.filter(function (s) { return s.day === d.index; })[0], rows = '';
      card.style.setProperty('--reg', first ? STN.regions[first.region].color : '#7C8A86');
      if (end) {
        if (d.unhurried) rows += '<tr><td>All day in one region</td><td>+4</td></tr>'; if (d.varied) rows += '<tr><td>3 different kinds</td><td>+2</td></tr>'; if (d.over) rows += '<tr><td>Over your energy by ' + d.over + '</td><td>' + D.signed(d.penalty) + '</td></tr>';
        if (!rows) return; card.innerHTML = '<div class="w">' + STN.week[d.index] + ' ends</div><table>' + rows + '</table><div class="ln"></div>'; if (d.bonus + d.penalty) { add(d.bonus + d.penalty); A.play(d.over ? 'no' : 'coin'); }
      } else card.innerHTML = '<div class="big">' + ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][d.index] + '</div><div class="wx wx-' + d.weather + '">' + icon(d.weather) + W.name + '</div><div class="ln"></div>';
      await anim(card, [{ opacity: 0, transform: 'translate(-50%,-30%)' }, { opacity: 1, transform: 'translate(-50%,-50%)' }], { duration: 320, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'forwards' });
      await wait(end ? 1300 : 900); await anim(card, [{ opacity: 1, transform: 'translate(-50%,-50%)' }, { opacity: 0, transform: 'translate(-50%,-66%)' }], { duration: 240, fill: 'forwards' });
    }
    async function visit(S, i) {
      var x = STN.stops[S.id], R = STN.regions[S.region], K = STN.kinds[S.kind];
      scene.sea = S.region === 1 || S.region === 6 && i % 2 === 0; scene.want = 520; A.rail(!skip); var next = new Image(); next.src = STN.art.url(S.id); await Promise.all([ride(i), skip ? 0 : next.decode().catch(function () {})]); scene.want = 0; A.rail(false); if (skip) return finishStop(S, i, x);
      view.src = STN.art.url(S.id); try { await view.decode(); } catch (e) { /* shown when ready */ }
      gains.innerHTML = ''; plate.style.setProperty('--reg', R.color); plate.innerHTML = '<div class="w">' + STN.times[S.slot] + ' in ' + x.town + ', ' + R.name + '</div><h2>' + x.name + '</h2><p>' + x.line + '</p>'; plate.hidden = false; A.play('arrive');
      anim(plate, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: 160, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards' });
      await anim(view, [{ opacity: 0, transform: 'scale(1.14)' }, { opacity: 1, transform: 'scale(1.04)' }], { duration: 480, easing: 'ease-out', fill: 'forwards' });
      anim(view, [{ opacity: 1, transform: 'scale(1.04)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 2600, fill: 'forwards' });
      await wait(260); stamp.style.setProperty('--k', K.color); stamp.innerHTML = '<span lang="ja">' + K.jp + '</span><small>' + x.town + '</small>';
      await anim(stamp, [{ opacity: 0, transform: 'scale(2.7) rotate(-24deg)' }, { opacity: 1, transform: 'scale(1) rotate(-9deg)' }], { duration: 210, easing: 'cubic-bezier(.6,0,1,.7)', fill: 'forwards' });
      A.play('stamp'); anim(q('.win'), [{ transform: 'none' }, { transform: 'translate(3px,5px)' }, { transform: 'translate(-3px,-2px)' }, { transform: 'none' }], { duration: 170 }); finishStop(S, i, x);
      chip(D.plural(S.base, 'point')); await wait(150); if (S.timePts) { chip('Best time ' + D.signed(S.timePts)); await wait(150); } if (S.weatherPts) chip(STN.weather[S.weather].name + ' ' + D.signed(S.weatherPts), S.weatherPts < 0);
      await wait(1000); anim(stamp, [{ opacity: 1, transform: 'rotate(-9deg)' }, { opacity: 0, transform: 'rotate(-9deg) scale(.9)' }], { duration: 220, fill: 'forwards' });
      anim(plate, [{ opacity: 1 }, { opacity: 0 }], { duration: 220 }).then(function () { plate.hidden = true; }); gains.innerHTML = '';
      await anim(view, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    }
    function finishStop(S, i, x) {
      add(S.pts); if (pins[i]) { pins[i].style.opacity = 1; } var f = frames[S.day * 3 + S.slot]; f.innerHTML = '<img alt="" src="' + STN.art.url(x.id) + '">';
      [].forEach.call(frames, function (g) { g.classList.remove('now'); }); f.classList.add('now');
    }

    (async function run() {
      await wait(500);
      for (var d = 0; d < 7; d++) {
        var day = t.days[d]; scene.weather = day.weather; scene.snowy = day.weather === 'snow'; scene.wantHour = 0; scene.want = 240;
        if (!skip) await dayCard(day, false);
        for (var s = 0; s < 3; s++) {
          scene.wantHour = s; var S = t.stops.filter(function (q) { return q.day === d && q.slot === s; })[0];
          if (S) await visit(S, at++); else { frames[d * 3 + s].innerHTML = '<span style="display:grid;place-items:center;height:100%;color:#B9D3CB">' + icon('cup') + '</span>'; scene.want = 60; await wait(700); }
        }
        if (skip) add(day.bonus + day.penalty); else await dayCard(day, true);
      }
      A.rail(false); await wait(400); scene.stop(); results();
    })();

    function results() {
      var best = STN.store.get('best', {}), old = best[st.season] || 0, record = t.total > old; if (record) { best[st.season] = t.total; STN.store.set('best', best); } STN.store.set('save', null); A.play('finish');
      var next = STN.engine.nextRank(t.total), rows = Object.keys(LABEL).map(function (k) { return '<tr><td>' + LABEL[k] + '</td><td>' + (t.parts[k] < 0 ? D.signed(t.parts[k]) : t.parts[k]) + '</td></tr>'; }).join('');
      var photos = t.days.map(function (d) { var slots = st.days[d.index].slots.map(function (c) { return c.rest ? '<div class="r" title="Konbini break">' + icon('cup') + '</div>' : '<img alt="' + STN.stops[c.id].name + '" title="' + STN.stops[c.id].name + '" src="' + STN.art.url(c.id) + '">'; }).join(''); return '<figure>' + slots + '<figcaption>' + STN.week[d.index] + ', ' + D.plural(d.pts, 'point') + '</figcaption></figure>'; }).join('');
      root.innerHTML = '<div class="result"><div class="rscroll"><article class="cert"><header><div><p>' + STN.seasons[st.season].name + ' trip</p><h2>' + STN.engine.rank(t.total) + '</h2><p>' + (record ? (old ? 'A new best for this season. The old one was ' + old + '.' : 'Your first finished trip in this season.') : 'Your best in this season is ' + old + '.') + (next ? ' ' + D.plural(next[0] - t.total, 'more point') + ' for ' + next[1] + '.' : '') + '</p></div><div class="sum"><b>0</b>points</div></header>' +
        '<section><h3>Score</h3><table class="rt">' + rows + '</table></section><section><h3>Postcards</h3>' + t.postcards.map(STN.postcardRow).join('') + '<h3 style="margin-top:16px">Stamps</h3><table class="rt">' + STN.kindOrder.map(function (k) { return '<tr><td>' + STN.kinds[k].name + ', ' + D.plural(t.kinds[k].n, 'stamp') + '</td><td>' + t.kinds[k].pts + '</td></tr>'; }).join('') + '</table></section>' +
        '<section class="photos" aria-label="Your week in pictures">' + photos + '</section></article></div><footer class="rfoot"><button class="btn main" id="rAgain">Travel again</button><button class="btn" id="rHome">Choose another season</button></footer></div>';
      D.$('rAgain').onclick = on.again; D.$('rHome').onclick = on.home;
      var n = q('.sum b'), t0 = performance.now(); if (STN.calm) n.textContent = t.total; else (function f(now) { var u = Math.min(1, Math.max(0, (now - t0) / 1300)); n.textContent = Math.round(t.total * (1 - Math.pow(1 - u, 3))); if (u < 1 && n.isConnected) requestAnimationFrame(f); })(t0);
      [].forEach.call(root.querySelectorAll('.photos img,.photos .r'), function (e, i) { anim(e, [{ opacity: 0, transform: 'translateY(16px) rotate(4deg)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 500 + i * 50, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'backwards' }); });
      D.$('rAgain').focus({ preventScroll: true }); STN.lastResult = t;
    }
  }
  STN.journey = { play: play };
})();
