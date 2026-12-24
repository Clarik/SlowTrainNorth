/* Slow Train North: sparks, confetti and floating numbers, drawn on one canvas above the page. */
(function () {
  var STN = (window.STN = window.STN || {}), cv, g, bits = [], raf = 0, last = 0;
  function start() {
    if (!cv) { cv = document.getElementById('fx'); g = cv.getContext('2d'); }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  function loop(now) {
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight, dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    bits = bits.filter(function (b) {
      if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0 && b.onStart) b.onStart(); return true; }
      b.t += dt; if (b.t >= b.life) return false;
      b.vx *= 1 - b.drag * dt; b.vy = b.vy * (1 - b.drag * dt) + b.fall * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      var u = 1 - b.t / b.life; g.globalAlpha = Math.min(1, u * 1.8); g.fillStyle = b.c;
      if (b.flat) { g.save(); g.translate(b.x, b.y); g.rotate(b.t * b.spin); g.scale(1, Math.abs(Math.cos(b.t * b.spin * 1.4)) + 0.15); g.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2); g.restore(); }
      else { g.beginPath(); g.arc(b.x, b.y, b.r * u + 0.4, 0, 7); g.fill(); g.globalAlpha *= 0.35; g.beginPath(); g.arc(b.x - b.vx * 0.03, b.y - b.vy * 0.03, b.r * u * 0.8 + 0.3, 0, 7); g.fill(); }
      return true;
    });
    g.globalAlpha = 1;
    if (bits.length) raf = requestAnimationFrame(loop); else { raf = 0; g.clearRect(0, 0, W, H); }
  }
  function burst(x, y, colors, n, power, wait, onStart) {
    if (STN.calm) return;
    for (var i = 0; i < n; i++) { var a = i / n * 6.283 + Math.random() * 0.2, v = power * (0.55 + Math.random() * 0.5); bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.6 + Math.random() * 1.8, c: colors[i % colors.length], t: 0, life: 0.7 + Math.random() * 0.5, drag: 2.1, fall: 120, wait: wait || 0, onStart: i ? null : onStart }); }
    start();
  }
  STN.fx = {
    burst: burst,
    dust: function (x, y, spread, colors) { for (var i = 0; i < 2; i++) bits.push({ x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * spread * 0.7, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, r: 1.2 + Math.random() * 2.2, c: colors[Math.floor(Math.random() * colors.length)], t: 0, life: 0.45 + Math.random() * 0.4, drag: 1.5, fall: 60, wait: 0 }); start(); },
    fireworks: function (r, n) {
      var sets = [['#FFD27A', '#FFF4CC'], ['#FF7A59', '#FFD27A'], ['#8FE3D6', '#FFFFFF'], ['#F6A6C4', '#FFF4CC']];
      for (var i = 0; i < n; i++) burst(r.left + r.width * (0.18 + 0.64 * Math.random()), r.top + r.height * (0.15 + 0.4 * Math.random()), sets[i % 4], 34, 90 + Math.min(260, r.width * 0.22), 0.02 + i * 0.2, function () { STN.audio.play('spark'); });
    },
    confetti: function (x, y, colors, n) {
      if (STN.calm) return;
      for (var i = 0; i < n; i++) bits.push({ x: x + (Math.random() - 0.5) * 40, y: y, vx: (Math.random() - 0.5) * 460, vy: -160 - Math.random() * 330, r: 3 + Math.random() * 3.5, c: colors[i % colors.length], t: 0, life: 1.4 + Math.random() * 0.9, drag: 1.1, fall: 560, wait: 0, flat: true, spin: 3 + Math.random() * 7 });
      start();
    },
    float: function (r, text, neg) {
      if (STN.calm) return; var e = document.createElement('div'); e.className = 'float' + (neg ? ' neg' : ''); e.textContent = text; e.style.left = r.left + r.width / 2 + 'px'; e.style.top = r.top + r.height / 2 + 'px'; document.getElementById('fly').appendChild(e);
      e.animate([{ transform: 'translate(-50%,-30%) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-70%) scale(1.2)', opacity: 1, offset: 0.25 }, { transform: 'translate(-50%,-110%) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%,-190%)', opacity: 0 }], { duration: 1150, easing: 'ease-out' }).finished.catch(function () {}).then(function () { e.remove(); });
    }
  };
})();
