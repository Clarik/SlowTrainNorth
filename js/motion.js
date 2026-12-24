/* Slow Train North: shared movement. Springs, curved flight, card tilt and the passing-train change of screen.
   Everything here moves only transform and opacity, which the browser can keep smooth. */
(function () {
  var STN = (window.STN = window.STN || {});

  function spring(damp, turns) { // a damped spring written out as a CSS linear() easing
    var w = turns * Math.PI * 2, wd = w * Math.sqrt(1 - damp * damp), out = [], i, t;
    for (i = 0; i <= 40; i++) { t = i / 40; out.push(i === 40 ? 1 : (1 - Math.exp(-damp * w * t) * (Math.cos(wd * t) + damp * w / wd * Math.sin(wd * t))).toFixed(4)); }
    return 'linear(' + out.join(',') + ')';
  }
  var can = window.CSS && CSS.supports && CSS.supports('transition-timing-function', 'linear(0,0.5,1)');
  var ease = { spring: can ? spring(0.42, 1.7) : 'cubic-bezier(.2,1.5,.4,1)', soft: can ? spring(0.62, 1.4) : 'cubic-bezier(.2,1.2,.4,1)', out: 'cubic-bezier(.16,.84,.24,1)', in: 'cubic-bezier(.7,0,.84,.3)' };

  function smooth(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  /* A flight from one box to another along a curve, sampled finely so there is no corner in the path. */
  function flight(from, to, turn) { // x and y are where the middle of the card is
    var a = { x: from.left + from.width / 2, y: from.top + from.height / 2 }, c = { x: to.left + to.width / 2, y: to.top + to.height / 2 }, k0 = from.width / to.width, dist = Math.hypot(c.x - a.x, c.y - a.y);
    var b = { x: (a.x + c.x) / 2, y: Math.min(a.y, c.y) - 50 - dist * 0.12 }, dir = c.x >= a.x ? 1 : -1, n = 36, keys = [];
    function at(u) { var e = smooth(u), m = 1 - e; return { x: m * m * a.x + 2 * m * e * b.x + e * e * c.x, y: m * m * a.y + 2 * m * e * b.y + e * e * c.y, k: k0 + (1 - k0) * e + Math.sin(Math.PI * e) * 0.16, r: Math.sin(Math.PI * e) * (turn || 8) * dir }; }
    for (var i = 0; i <= n; i++) { var p = at(i / n); keys.push({ transform: 'translate3d(' + (p.x - to.width / 2).toFixed(2) + 'px,' + (p.y - to.height / 2).toFixed(2) + 'px,0) scale(' + p.k.toFixed(4) + ') rotate(' + p.r.toFixed(2) + 'deg)' }); }
    return { keys: keys, at: at, ms: Math.round(Math.min(720, 400 + dist * 0.28)) };
  }

  /* Cards lean toward the pointer, with a soft light that follows it. */
  function tilt(n) {
    if (STN.calm) return;
    n.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || n.classList.contains('poor')) return; var r = n.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      n.style.setProperty('--ry', ((x - 0.5) * 11).toFixed(2) + 'deg'); n.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg'); n.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); n.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
    });
    n.addEventListener('pointerleave', function () { n.style.setProperty('--ry', '0deg'); n.style.setProperty('--rx', '0deg'); });
  }

  /* A local train rushes past the platform. The screen changes behind it. */
  var body = "<svg xmlns='http://www.w3.org/2000/svg' width='1500' height='900' viewBox='0 0 1500 900' preserveAspectRatio='none'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#3D8FB0'/><stop offset='1' stop-color='#BFE0DD'/></linearGradient></defs><rect width='1500' height='900' fill='#F3E4BE'/><rect width='1500' height='70' fill='#B93A1E'/><rect y='520' width='1500' height='330' fill='#D94B2D'/><rect y='505' width='1500' height='18' fill='#FFF8E6'/><rect y='850' width='1500' height='50' fill='#1B2A2E'/>" +
    [60, 320, 860, 1120].map(function (x, i) { return "<rect x='" + x + "' y='150' width='220' height='270' rx='16' fill='url(#g)'/><path d='M" + (x + 14) + " 400L" + (x + 90) + " 164h44L" + (x + 58) + " 406z' fill='#fff' opacity='.28'/><rect x='" + x + "' y='150' width='220' height='270' rx='16' fill='none' stroke='#C9B482' stroke-width='9'/>" + (i % 2 ? '' : "<circle cx='" + (x + 120) + "' cy='300' r='38' fill='#24373C'/><path d='M" + (x + 60) + " 416q6-74 60-74t60 74z' fill='#24373C'/>"); }).join('') +
    "<rect x='590' y='110' width='220' height='740' fill='#EAD7A8'/><rect x='612' y='150' width='82' height='300' rx='12' fill='url(#g)'/><rect x='706' y='150' width='82' height='300' rx='12' fill='url(#g)'/><path d='M700 110v740M590 110v740M810 110v740' stroke='#B99F66' stroke-width='6'/><rect x='1452' y='0' width='48' height='900' fill='#26363A'/></svg>";
  var nose = "<svg xmlns='http://www.w3.org/2000/svg' width='520' height='900' viewBox='0 0 520 900' preserveAspectRatio='none'><path d='M0 0H250Q400 20 455 330L520 620V850H0Z' fill='#F3E4BE'/><path d='M0 0H250Q300 8 340 70H0Z' fill='#B93A1E'/><path d='M0 520H498L520 620V850H0Z' fill='#D94B2D'/><path d='M0 505H494l5 18H0Z' fill='#FFF8E6'/><path d='M150 130H330Q390 210 425 430H150Z' fill='#1B2A2E'/><path d='M180 410L250 150h50L230 410Z' fill='#fff' opacity='.16'/><circle cx='462' cy='640' r='30' fill='#FFF4CC'/><path d='M0 850H520V900H0Z' fill='#1B2A2E'/></svg>";
  var paint = [body, nose].map(function (svg) { return 'data:image/svg+xml,' + encodeURIComponent(svg); }), held = [];
  function prepare() { [[1500, 900], [520, 900]].forEach(function (z, i) { STN.art.raster(paint[i], z[0], z[1], function (url) { if (!url) return; var im = new Image(); im.src = url; im.decode().then(function () { paint[i] = url; held.push(im); }, function () {}); }); }); }
  var going = null; // the change under way, if any
  /* must: wait for a change that is already running instead of dropping this one. */
  function wipe(change, must) {
    if (going) return must ? going.then(function () { return wipe(change); }) : going;
    if (STN.calm) { change(); return Promise.resolve(); }
    var w = document.createElement('div'), t = document.createElement('div'); w.className = 'wipe'; t.className = 'wipe-train'; t.innerHTML = '<i></i><b></b>'; t.firstChild.style.backgroundImage = 'url("' + paint[0] + '")'; t.lastChild.style.backgroundImage = 'url("' + paint[1] + '")'; w.appendChild(t); document.body.appendChild(w); STN.audio.play('pass');
    var len = t.getBoundingClientRect().width, ms = 1300, W = innerWidth;
    var run = t.animate([{ transform: 'translate3d(' + -len + 'px,0,0)' }, { transform: 'translate3d(' + W + 'px,0,0)' }], { duration: ms, easing: 'cubic-bezier(.42,.12,.58,.88)', fill: 'both' });
    going = new Promise(function (done) {
      var swapped = false, over = false;
      function swap() { if (!swapped) { swapped = true; change(); } }
      function end() { if (over) return; over = true; swap(); w.remove(); going = null; done(); }
      (function look() { if (over) return; if ((run.currentTime || 0) >= ms * 0.42) swap(); else requestAnimationFrame(look); })(); // the train fills the window from about 0.35 to 0.65 of the way
      run.finished.then(end, end); setTimeout(end, ms + 1500); // the second is for a hidden tab
    });
    return going;
  }
  function after(fn) { if (going) going.then(fn); else fn(); } // for windows that must not open over the passing train
  var until = 0; // while cards fly, spare-time work waits
  STN.motion = { prepare: prepare, hold: function (ms) { until = ms < 0 ? 0 : Math.max(until, performance.now() + ms); }, moving: function () { return !!going || performance.now() < until; }, ease: ease, flight: flight, tilt: tilt, wipe: wipe, after: after, lag: function () { return going ? 330 : 0; } };
})();
