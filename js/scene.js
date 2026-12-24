/* Slow Train North: the moving landscape. One canvas, several layers, each sliding at its own speed. */
(function () {
  var STN = (window.STN = window.STN || {});
  var SKY = [
    { top: [95, 169, 190], low: [250, 222, 180], far: [156, 192, 190], mid: [95, 156, 139], near: [47, 107, 92], fore: [29, 70, 64], sea: [125, 188, 196] },
    { top: [46, 134, 174], low: [210, 234, 228], far: [141, 187, 196], mid: [93, 163, 118], near: [51, 120, 79], fore: [31, 81, 64], sea: [88, 175, 194] },
    { top: [22, 31, 75], low: [226, 128, 92], far: [90, 79, 130], mid: [55, 64, 111], near: [31, 43, 82], fore: [15, 21, 48], sea: [74, 85, 145] }
  ];
  function mix(a, b, t) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * t; }); }
  function css(c, a) { return 'rgba(' + c.map(Math.round).join(',') + ',' + (a === undefined ? 1 : a) + ')'; }
  function hash(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function noise(x) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return hash(i) * (1 - f) + hash(i + 1) * f; }

  STN.quality = 1;
  function Scene(canvas, opt) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.x = 400; this.t = 0; this.speed = 90; this.want = 90;
    this.hour = 0; this.wantHour = 0; this.train = true; this.season = 'spring'; this.weather = null; this.snowy = false; this.sea = false; this.region = -1; this.tun = null; this.snap = null; this.mix = 0;
    for (var k in opt) this[k] = opt[k];
    this.wantHour = this.hour; this.want = this.speed;
  }
  Scene.prototype.start = function () {
    if (this.raf) return; var me = this, last = performance.now();
    (function loop(now) { me.raf = requestAnimationFrame(loop); var raw = Math.max(0, now - last), dt = Math.min(0.05, raw / 1000); last = now; me.pace(raw); me.step(dt); me.draw(); })(last);
  };
  /* On a computer that cannot keep up, the landscape is drawn at a lower resolution. */
  Scene.prototype.pace = function (ms) {
    if (ms > 250) return; this.sum = (this.sum || 0) + ms; this.n = (this.n || 0) + 1; if (this.n < 40) return;
    if (this.sum / this.n > 20.5 && STN.quality > 0.6) STN.quality = Math.max(0.6, STN.quality - 0.2); this.sum = this.n = 0;
  };
  Scene.prototype.stop = function () { cancelAnimationFrame(this.raf); this.raf = 0; };
  Scene.prototype.step = function (dt) {
    if (STN.calm) dt = 0;
    this.mix = Math.max(0, this.mix - dt / 0.9);
    if (this.tun) { this.tun.x -= Math.max(this.speed, 380) * dt * 4.4 * this.c.clientHeight / 600; }
    this.speed += (this.want - this.speed) * (1 - Math.exp(-dt * 2.2)); this.hour += (this.wantHour - this.hour) * (1 - Math.exp(-dt * 1.7));
    this.t += dt; this.x += this.speed * dt;
  };
  /* Changes made in fn appear as a slow cross-fade. */
  Scene.prototype.fade = function (fn) {
    if (!STN.calm && this.c.width && this.raf) { var s = this.snap || (this.snap = document.createElement('canvas')); s.width = this.c.width; s.height = this.c.height; s.getContext('2d').drawImage(this.c, 0, 0); this.mix = 1; }
    fn();
  };
  /* Runs the line through a tunnel. fn is called in the dark, so a new region is waiting at the far end. */
  Scene.prototype.tunnel = function (fn) {
    this.leave(); if (STN.calm || !this.raf) return fn();
    var W = this.c.clientWidth; this.tun = { x: W + 40, len: W * 1.25, fn: fn };
  };
  Scene.prototype.leave = function () { var t = this.tun; this.tun = null; if (t && t.fn) t.fn(); };
  Scene.prototype.draw = function () {
    var c = this.c, g = this.g, dpr = Math.min(2, window.devicePixelRatio || 1) * STN.quality, W = c.clientWidth, H = c.clientHeight, me = this;
    if (!W || !H) return;
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var h = Math.max(0, Math.min(2, this.hour)), i = Math.min(1, Math.floor(h)), f = h - i, p = {}, k = H / 600, off = this.x;
    for (var q in SKY[0]) p[q] = mix(SKY[i][q], SKY[i + 1][q], f);
    if (this.weather === 'rain' || this.weather === 'cloud') for (q in p) p[q] = mix(p[q], [120, 136, 148], this.weather === 'rain' ? 0.42 : 0.2);
    var white = this.snowy || this.weather === 'snow';
    if (white) { p.mid = mix(p.mid, [236, 243, 246], 0.6); p.near = mix(p.near, [226, 236, 242], 0.42); }
    var night = Math.max(0, h - 1);
    var s = g.createLinearGradient(0, 0, 0, H * 0.72); s.addColorStop(0, css(p.top)); s.addColorStop(0.35, css(mix(p.top, p.low, 0.35))); s.addColorStop(1, css(p.low));
    g.fillStyle = s; g.fillRect(0, 0, W, H);
    if (night > 0.2) for (var n = 0; n < 60; n++) { g.fillStyle = 'rgba(255,255,255,' + (night * (0.35 + 0.5 * Math.abs(Math.sin(this.t * 0.7 + n)))) + ')'; g.fillRect(hash(n) * W, hash(n + 90) * H * 0.34, 1.6, 1.6); }
    if (this.weather !== 'rain') {
      var sx = W * (0.74 - h * 0.03), sy = H * (h < 1 ? (this.region === 3 ? 0.17 - h * 0.01 : 0.34 - h * 0.18) : 0.16 + 0.02 * f), r = 34 * k * (h < 1 ? 1.25 - h * 0.35 : 0.9);
      g.fillStyle = css(h < 1 ? mix([217, 72, 43], [255, 253, 242], h) : [255, 246, 218]); g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
    }
    g.fillStyle = night > 0.5 ? 'rgba(190,130,142,.5)' : 'rgba(255,255,255,.66)'; // cloud bars
    for (n = 0; n < 6; n++) { var cx = ((hash(n + 7) * (W + 500) - off * 0.03 - this.t * 4) % (W + 500) + W + 500) % (W + 500) - 250, cy = H * (0.1 + hash(n + 31) * 0.26), cw = (90 + hash(n) * 90) * k; bar(g, cx, cy, cw, 9 * k); bar(g, cx + cw * 0.3, cy - 12 * k, cw * 0.8, 9 * k); bar(g, cx + cw * 0.45, cy + 12 * k, cw * 0.7, 9 * k); }

    function layer(depth, base, amp, scale, col, sharp, cap) {
      var o = off * depth, x, y, pts = [];
      for (x = -10; x <= W + 14; x += 7) { var u = (x + o) / (scale * k); y = noise(u) * 0.68 + noise(u * 2.3 + 40) * 0.24 + noise(u * 5.1 + 90) * 0.08; if (sharp) y = Math.pow(1 - Math.abs(y * 2 - 1), 1.25); pts.push([x, base - y * amp * k]); }
      g.beginPath(); g.moveTo(-10, H); pts.forEach(function (a) { g.lineTo(a[0], a[1]); }); g.lineTo(W + 14, H); g.closePath(); g.fillStyle = css(col); g.fill();
      if (cap) { g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,' + (0.9 - night * 0.35) + ')'; g.beginPath(); g.moveTo(-10, 0); for (n = 0; n < pts.length; n++) g.lineTo(pts[n][0], base - amp * k * 0.7 + Math.sin((pts[n][0] + o) / (9 * k)) * 7 * k); g.lineTo(W + 14, 0); g.fill(); g.restore(); }
    }
    var R = this.region, sea = this.sea || R === 1, amp = [120, 90, 130, 290, 80, 170, 100][R] || 230;
    if (R === 4 || R === 3) each(0.02, 2100 * k, function (x) { peak(x + 300 * k, H * 0.63, 300 * k, 230 * k); });
    layer(0.05, H * 0.62, amp, [320, 380, 320, 210, 420, 260, 460][R] || 230, p.far, true, R === 3 || R === -1 || white);
    if (R === 0) each(0.07, 820 * k, function (x, id) { volcano(x, H * 0.655, 190 * k, (120 + hash(id) * 50) * k, id); });
    haze(H * 0.6, H * 0.13);
    layer(0.12, H * 0.66, R === 3 ? 170 : R === 6 ? 60 : 110, 260, mix(p.far, p.mid, 0.6));
    if (R === 4) skyline();
    if (sea) { s = g.createLinearGradient(0, H * 0.62, 0, H * 0.82); s.addColorStop(0, css(p.sea)); s.addColorStop(1, css(mix(p.sea, p.near, 0.4))); g.fillStyle = s; g.fillRect(0, H * 0.63, W, H * 0.3);
      g.fillStyle = 'rgba(255,255,255,.4)'; for (n = 0; n < 34; n++) { var wy = H * (0.65 + hash(n + 5) * 0.13), wx = ((hash(n) * (W + 120) - off * (0.16 + (wy / H - 0.65) * 1.2)) % (W + 120) + W + 120) % (W + 120) - 60; g.fillRect(wx, wy, 20 + hash(n + 3) * 34, 1.6); }
      if (R === 1) { each(0.17, 420 * k, function (x, id) { islet(x, H * (0.655 + hash(id) * 0.05), (0.7 + hash(id + 3) * 0.8) * k); }); each(0.2, 1500 * k, function (x) { span(x, H * 0.7, 620 * k); }); }
      var gx = W * (0.74 - h * 0.03), glow = g.createLinearGradient(gx - 90 * k, 0, gx + 90 * k, 0); glow.addColorStop(0, 'rgba(255,240,200,0)'); glow.addColorStop(0.5, 'rgba(255,240,200,' + (this.weather === 'rain' ? 0 : 0.3) + ')'); glow.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = glow; g.fillRect(gx - 90 * k, H * 0.63, 180 * k, H * 0.2); }
    else {
      layer(0.24, H * 0.74, 90, 300, p.mid);
      if (R === 2) each(0.24, 640 * k, function (x, id) { pagoda(x, H * 0.75, (0.9 + hash(id) * 0.35) * k); });
      if (R === 6 || R === 5) stripes();
      each(0.24, 170 * k, function (x, id) { // farmhouses with lit windows
        if (hash(id) > (R === 4 ? 0.7 : 0.42)) return; var y = H * 0.745, w = 34 * k; g.fillStyle = css(mix(p.near, [255, 250, 235], 0.72 - night * 0.5)); g.fillRect(x, y - 15 * k, w, 18 * k);
        g.fillStyle = css(p.fore); g.beginPath(); g.moveTo(x - 6 * k, y - 14 * k); g.lineTo(x + w / 2, y - 34 * k); g.lineTo(x + w + 6 * k, y - 14 * k); g.fill();
        g.fillStyle = night > 0.3 ? '#FFD27A' : css(p.top); g.fillRect(x + 6 * k, y - 9 * k, 7 * k, 7 * k); g.fillRect(x + 20 * k, y - 9 * k, 7 * k, 7 * k);
      });
    }
    haze(H * 0.74, H * 0.1);
    layer(0.42, H * 0.84, 46, 340, p.near);
    each(0.42, 58 * k, function (x, id) { // trees
      var e = hash(id + 0.5), y = H * 0.835 - e * 10 * k, z = (0.7 + e * 0.9) * k;
      if (hash(id * 3) > 0.55 && !white) blob(x, y - 16 * z, z, me.season === 'spring' ? (e > 0.4 ? '#F0AFC0' : '#F8D3DB') : me.season === 'autumn' ? (e > 0.5 ? '#D8622F' : '#E8A33A') : css(mix(p.near, p.mid, 0.5)), night);
      else { g.fillStyle = css(mix(p.fore, p.near, 0.25)); g.beginPath(); g.moveTo(x, y - 48 * z); g.lineTo(x + 15 * z, y - 18 * z); g.lineTo(x + 8 * z, y - 19 * z); g.lineTo(x + 19 * z, y + 8 * z); g.lineTo(x - 19 * z, y + 8 * z); g.lineTo(x - 8 * z, y - 19 * z); g.lineTo(x - 15 * z, y - 18 * z); g.fill();
        if (white) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(x, y - 48 * z); g.lineTo(x + 9 * z, y - 30 * z); g.lineTo(x, y - 34 * z); g.lineTo(x - 9 * z, y - 30 * z); g.fill(); } }
    });
    var rail = H * 0.885;
    g.fillStyle = css(mix(p.fore, [150, 140, 125], 0.35)); g.fillRect(0, rail, W, H * 0.03); g.fillStyle = css(p.fore); g.fillRect(0, rail + H * 0.03, W, H);
    if (this.train) {
      each(1, 22 * k, function (x) { g.fillStyle = 'rgba(80,54,42,.9)'; g.fillRect(x, rail + 2 * k, 11 * k, 4 * k); });
      g.fillStyle = '#D9DDDA'; g.fillRect(0, rail, W, 2.4 * k);
      drawTrain(W * 0.5, rail, k * Math.min(1, Math.max(0.55, W / 1100)));
    }
    each(1, 330 * k, function (x) { g.fillStyle = css(p.fore); g.fillRect(x, rail - 170 * k, 5 * k, 180 * k); g.fillRect(x - 22 * k, rail - 160 * k, 48 * k, 4 * k); });
    g.strokeStyle = css(p.fore, 0.8); g.lineWidth = 1.2; g.beginPath(); // wires sag between poles
    for (var a = -((off) % (330 * k)) - 330 * k; a < W + 330 * k; a += 330 * k) for (n = 0; n < 2; n++) { var dx = n ? 24 * k : -18 * k; g.moveTo(a + dx, rail - 160 * k); g.quadraticCurveTo(a + 165 * k + dx, rail - 138 * k, a + 330 * k + dx, rail - 160 * k); }
    g.stroke();
    each(1.7, 120 * k, function (x, id) { var e = hash(id); blob(x, H * 0.985 + e * 8 * k, (1.2 + e) * k, white ? 'rgba(240,246,248,.95)' : css(mix(p.fore, p.near, e * 0.5)), 0); });
    particles();
    if (this.tun) dark(this.tun);
    if (this.mix > 0 && this.snap) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = this.mix * this.mix * (3 - 2 * this.mix); g.drawImage(this.snap, 0, 0, c.width, c.height); g.restore(); }

    function haze(y, d) { var m = g.createLinearGradient(0, y - d, 0, y + d); m.addColorStop(0, css(p.low, 0)); m.addColorStop(0.55, css(p.low, 0.34)); m.addColorStop(1, css(p.low, 0)); g.fillStyle = m; g.fillRect(0, y - d, W, d * 2); }
    function peak(x, y, w, t) { g.fillStyle = css(mix(p.far, p.top, 0.35)); g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.32, y - t * 0.42, x - w * 0.13, y - t); g.lineTo(x + w * 0.13, y - t); g.quadraticCurveTo(x + w * 0.32, y - t * 0.42, x + w, y); g.fill();
      g.fillStyle = 'rgba(255,255,255,' + (0.95 - night * 0.35) + ')'; g.beginPath(); g.moveTo(x - w * 0.13, y - t); g.lineTo(x + w * 0.13, y - t); g.lineTo(x + w * 0.27, y - t * 0.66); g.lineTo(x + w * 0.15, y - t * 0.75); g.lineTo(x + w * 0.06, y - t * 0.6); g.lineTo(x - w * 0.05, y - t * 0.74); g.lineTo(x - w * 0.15, y - t * 0.62); g.lineTo(x - w * 0.27, y - t * 0.66); g.fill(); }
    function volcano(x, y, w, t, id) {
      for (var i = 0; i < 9; i++) { var u = (me.t * 0.07 + i / 9 + hash(id)) % 1; g.fillStyle = night > 0.5 ? 'rgba(190,150,165,' + 0.5 * (1 - u) + ')' : 'rgba(255,250,240,' + 0.8 * (1 - u) + ')'; g.beginPath(); g.arc(x + u * 110 * k + Math.sin(u * 7 + i) * 8 * k, y - t - u * 105 * k, (8 + u * 34) * k, 0, 7); g.fill(); }
      g.fillStyle = css(mix(p.far, p.near, 0.45)); g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.35, y - t * 0.3, x - w * 0.12, y - t); g.quadraticCurveTo(x, y - t * 0.9, x + w * 0.12, y - t); g.quadraticCurveTo(x + w * 0.35, y - t * 0.3, x + w, y); g.fill(); }
    function islet(x, y, z) { g.fillStyle = css(mix(p.mid, p.near, 0.4)); g.beginPath(); g.moveTo(x - 62 * z, y); g.quadraticCurveTo(x - 40 * z, y - 34 * z, x - 8 * z, y - 30 * z); g.quadraticCurveTo(x + 22 * z, y - 44 * z, x + 40 * z, y - 18 * z); g.quadraticCurveTo(x + 58 * z, y - 12 * z, x + 66 * z, y); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 66 * z, y, 136 * z, 1.6 * z); }
    function span(x, y, w) { var c1 = css(mix([250, 246, 234], p.mid, night * 0.55)), h1 = 96 * k; g.fillStyle = c1; g.fillRect(x - w * 0.5, y - 26 * k, w, 4 * k); [-0.27, 0.27].forEach(function (a) { g.fillRect(x + w * a - 3 * k, y - h1, 6 * k, h1 + 6 * k); }); g.strokeStyle = c1; g.lineWidth = 1.8 * k; g.beginPath(); g.moveTo(x - w * 0.5, y - 26 * k); g.quadraticCurveTo(x - w * 0.36, y - 44 * k, x - w * 0.27, y - h1); g.quadraticCurveTo(x, y + 26 * k, x + w * 0.27, y - h1); g.quadraticCurveTo(x + w * 0.36, y - 44 * k, x + w * 0.5, y - 26 * k); g.stroke(); }
    function pagoda(x, y, z) { for (var i = 0; i < 5; i++) { var w = (46 - i * 6) * z, b = y - i * 24 * z; g.fillStyle = css(mix([190, 62, 40], p.near, night * 0.6)); g.fillRect(x - w * 0.5, b - 17 * z, w, 18 * z); if (night > 0.3) { g.fillStyle = '#FFD27A'; g.fillRect(x - 4 * z, b - 12 * z, 8 * z, 9 * z); } g.fillStyle = css(mix(p.fore, [30, 40, 46], 0.4)); g.beginPath(); g.moveTo(x - w * 1.05, b - 14 * z); g.quadraticCurveTo(x - w * 0.6, b - 18 * z, x - w * 0.42, b - 26 * z); g.lineTo(x + w * 0.42, b - 26 * z); g.quadraticCurveTo(x + w * 0.6, b - 18 * z, x + w * 1.05, b - 14 * z); g.fill(); } g.fillRect(x - 1.5 * z, y - 152 * z, 3 * z, 34 * z); }
    function skyline() { [[0.15, 0.55, 62, 0.35], [0.2, 0.8, 74, 0.75]].forEach(function (q, j) { each(q[0], q[2] * k, function (x, id) { var e = hash(id + j * 40), bh = (46 + e * 120 * q[1]) * k, bw = (38 + hash(id + 9) * 22) * k, y = H * 0.735; g.fillStyle = css(mix(p.far, p.near, q[3])); g.fillRect(x, y - bh, bw, bh + 10 * k); if (j) { g.fillStyle = night > 0.25 ? 'rgba(255,214,130,.9)' : 'rgba(255,255,255,.34)'; for (var a = 0; a < 4; a++) for (var b = 0; b < bh / (13 * k) - 1; b++) if (hash(id * 31 + a * 7 + b) > (night > 0.25 ? 0.45 : 0.3)) g.fillRect(x + (5 + a * 9) * k, y - bh + (7 + b * 13) * k, 4.5 * k, 6 * k); } }); });
      each(0.2, 1700 * k, function (x) { var y = H * 0.735, t = 250 * k; g.strokeStyle = css(mix([222, 74, 42], p.near, night * 0.15)); g.lineWidth = 6 * k; g.beginPath(); g.moveTo(x - 46 * k, y); g.quadraticCurveTo(x - 10 * k, y - t * 0.45, x, y - t); g.quadraticCurveTo(x + 10 * k, y - t * 0.45, x + 46 * k, y); g.stroke(); g.lineWidth = 2.4 * k; g.beginPath(); for (var i = 1; i < 8; i++) { var w = 44 * Math.pow(1 - i / 8.4, 1.7) * k; g.moveTo(x - w, y - t * i / 9); g.lineTo(x + w, y - t * i / 9); } g.stroke(); g.fillStyle = '#FFF4DC'; g.fillRect(x - 17 * k, y - t * 0.46, 34 * k, 9 * k); }); }
    function stripes() { var cs = R === 6 ? [[142, 110, 190], [240, 206, 110], [214, 120, 140], [150, 190, 96]] : [[176, 200, 104], [214, 196, 108], [140, 180, 100], [190, 208, 130]]; if (white) return; each(0.3, 210 * k, function (x, id) { var y = H * 0.775; for (var i = 0; i < 4; i++) { g.fillStyle = css(mix(cs[(i + id % 4 + 4) % 4], p.near, 0.25 + night * 0.5)); g.beginPath(); g.moveTo(x + i * 46 * k, y - 16 * k); g.lineTo(x + (i * 46 + 38) * k, y - 16 * k); g.lineTo(x + (i * 58 + 10) * k, y + 34 * k); g.lineTo(x + (i * 58 - 42) * k, y + 34 * k); g.fill(); } }); }
    function dark(t) { // the tunnel: a stone mouth, a dark wall and lamps streaking by
      var a = Math.max(0, t.x), b = Math.min(W, t.x + t.len);
      if (b > a) {
        g.save(); g.beginPath(); g.rect(a, 0, b - a, H); g.clip(); g.fillStyle = '#0B1416'; g.fillRect(a, 0, b - a, H); var gap = 230 * k;
        for (var x = t.x + gap * 0.6; x < t.x + t.len; x += gap) { if (x < -160 * k || x > W + 160 * k) continue; var lg = g.createRadialGradient(x, H * 0.3, 2, x, H * 0.3, 150 * k); lg.addColorStop(0, 'rgba(255,206,120,.75)'); lg.addColorStop(1, 'rgba(255,206,120,0)'); g.fillStyle = lg; g.save(); g.translate(x, 0); g.scale(1.7, 1); g.translate(-x, 0); g.fillRect(x - 150 * k, H * 0.3 - 150 * k, 300 * k, 300 * k); g.restore(); g.fillStyle = '#FFE9B8'; g.fillRect(x - 26 * k, H * 0.3 - 3 * k, 52 * k, 6 * k); }
        g.restore();
      }
      [t.x, t.x + t.len].forEach(function (e, i) { if (e < -60 * k || e > W + 60 * k) return; g.fillStyle = '#5E6A68'; g.fillRect(e - 26 * k, 0, 52 * k, H); g.fillStyle = '#7C8885'; for (var y = 0; y < H; y += 46 * k) g.fillRect(e - 24 * k + (Math.round(y / (46 * k)) % 2) * 6 * k, y + 2 * k, 40 * k, 40 * k); });
      if (t.fn && t.x <= 0 && t.x + t.len >= W) { var fn = t.fn; t.fn = null; fn(); }
      if (t.x + t.len < -60 * k) me.tun = null;
    }

    function each(depth, gap, fn) { var o = off * depth, id = Math.floor(o / gap) - 1; for (; id * gap - o < W + gap; id++) fn(id * gap - o + (depth < 1 || depth > 1 ? hash(id + 0.2) * gap * 0.6 : 0), id); }
    function blob(x, y, z, col, dark) { g.fillStyle = col; g.globalAlpha = 1 - dark * 0.35; g.beginPath(); g.arc(x, y, 18 * z, 0, 7); g.arc(x + 17 * z, y + 7 * z, 14 * z, 0, 7); g.arc(x - 17 * z, y + 7 * z, 14 * z, 0, 7); g.fill(); g.globalAlpha = 1; }
    function drawTrain(cx, base, z) {
      var L = 250 * z, gap = 9 * z, hgt = 78 * z, bob = Math.sin(me.t * 9) * 0.8 * z * Math.min(1, me.speed / 90), y = base - 12 * z - hgt + bob, m;
      for (var c = 0; c < 3; c++) {
        var x = cx - (L * 3 + gap * 2) / 2 + c * (L + gap), front = c === 2;
        g.fillStyle = '#1B2A2E'; g.fillRect(x + 14 * z, base - 16 * z, L - 28 * z, 9 * z); if (c) g.fillRect(x - gap - 2 * z, base - 24 * z, gap + 4 * z, 6 * z);
        for (m = 0; m < 4; m++) { var wx = x + [34, 62, L / z - 62, L / z - 34][m] * z; g.fillStyle = '#2C3B40'; g.beginPath(); g.arc(wx, base - 7 * z, 8 * z, 0, 7); g.fill(); g.strokeStyle = '#8FA0A3'; g.lineWidth = 1.6 * z; var an = me.x / (8 * z) + m; g.beginPath(); g.moveTo(wx - Math.cos(an) * 6 * z, base - 7 * z - Math.sin(an) * 6 * z); g.lineTo(wx + Math.cos(an) * 6 * z, base - 7 * z + Math.sin(an) * 6 * z); g.stroke(); }
        g.save(); g.beginPath(); g.moveTo(x, y + 6 * z); g.quadraticCurveTo(x, y, x + 6 * z, y); g.lineTo(x + L - (front ? 30 : 6) * z, y); g.quadraticCurveTo(x + L - (front ? 6 : 0) * z, y, x + L, y + (front ? 44 : 6) * z); g.lineTo(x + L, y + hgt); g.lineTo(x, y + hgt); g.closePath(); g.clip();
        g.fillStyle = css(mix([245, 231, 196], [176, 160, 158], night * 0.55)); g.fillRect(x, y, L, hgt); g.fillStyle = css(mix([217, 75, 45], [150, 46, 44], night * 0.6)); g.fillRect(x, y + 48 * z, L, hgt); g.fillRect(x, y, L, 8 * z); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x, y + 46 * z, L, 2.4 * z); g.restore();
        for (m = 0; m < 8; m++) { if (front && m === 7) break; var vx = x + (13 + m * 29) * z; g.fillStyle = night > 0.3 ? '#FFDC93' : css(mix(p.top, [255, 255, 255], 0.25)); g.fillRect(vx, y + 16 * z, 21 * z, 23 * z); g.fillStyle = 'rgba(27,42,46,.75)'; if (hash(c * 8 + m) > 0.45) { g.beginPath(); g.arc(vx + 10 * z, y + 29 * z, 4.4 * z, 0, 7); g.fill(); g.fillRect(vx + 4.500 * z, y + 33 * z, 11 * z, 6 * z); } }
        if (front) { g.fillStyle = '#1B2A2E'; g.beginPath(); g.moveTo(x + L - 34 * z, y + 14 * z); g.lineTo(x + L - 17 * z, y + 14 * z); g.lineTo(x + L - 6 * z, y + 40 * z); g.lineTo(x + L - 34 * z, y + 40 * z); g.fill();
          if (night > 0.2) { var b = g.createLinearGradient(x + L, 0, x + L + 300 * z, 0); b.addColorStop(0, 'rgba(255,236,170,' + night * 0.55 + ')'); b.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = b; g.beginPath(); g.moveTo(x + L - 2, y + 56 * z); g.lineTo(x + L + 300 * z, y + 30 * z); g.lineTo(x + L + 300 * z, base + 10 * z); g.lineTo(x + L - 2, y + 64 * z); g.fill(); }
          g.fillStyle = '#FFF4CC'; g.beginPath(); g.arc(x + L - 5 * z, y + 60 * z, 4 * z, 0, 7); g.fill(); }
        if (c === 1) { g.strokeStyle = '#1B2A2E'; g.lineWidth = 2.4 * z; g.beginPath(); g.moveTo(x + 110 * z, y); g.lineTo(x + 130 * z, y - 24 * z); g.lineTo(x + 108 * z, y - 48 * z); g.moveTo(x + 94 * z, y - 48 * z); g.lineTo(x + 124 * z, y - 48 * z); g.stroke(); }
      }
    }
    function particles() {
      var kind = me.weather === 'rain' ? 'rain' : white ? 'snow' : me.weather === 'sun' || me.weather === 'cloud' || !me.weather ? { spring: 'petal', autumn: 'leaf', summer: night > 0.4 ? 'fly' : '' }[me.season] : '', cnt = kind === 'rain' ? 130 : kind === 'snow' ? 110 : kind ? 34 : 0;
      for (n = 0; n < cnt; n++) {
        var v = 0.5 + hash(n + 60), T = me.t, y = (hash(n + 20) * H + T * v * { rain: 720, snow: 60, petal: 44, leaf: 52, fly: 6 }[kind]) % (H + 30) - 15, x = ((hash(n) * (W + 80) - off * 0.5 * v + Math.sin(T * v + n) * 24) % (W + 80) + W + 80) % (W + 80) - 40;
        if (kind === 'rain') { g.strokeStyle = 'rgba(225,240,248,.5)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5 - me.speed * 0.03, y + 18); g.stroke(); }
        else if (kind === 'snow') { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x, y, 1.2 + hash(n + 4) * 2.4, 0, 7); g.fill(); }
        else if (kind === 'fly') { g.fillStyle = 'rgba(214,240,110,' + (0.25 + 0.7 * Math.abs(Math.sin(T * 1.4 + n))) + ')'; g.beginPath(); g.arc(x, H * 0.55 + hash(n + 20) * H * 0.4, 2.4, 0, 7); g.fill(); }
        else { g.save(); g.translate(x, y); g.rotate(T * v * 1.6 + n); g.fillStyle = kind === 'petal' ? (n % 3 ? '#F6BCCA' : '#FCE3E8') : (n % 3 ? '#D8622F' : '#E8A33A'); g.beginPath(); g.ellipse(0, 0, 6, 2.8 * Math.abs(Math.cos(T * v + n)) + 0.8, 0, 0, 7); g.fill(); g.restore(); }
      }
    }
  };
  function bar(g, x, y, w, h) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, h / 2); else g.rect(x, y, w, h); g.fill(); }
  STN.Scene = Scene;

  /* Living pictures: steam, light, evening glow and weather drifting over a still scene. */
  function Living(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.t = 0; this.o = {}; }
  function dot(col) { var c = document.createElement('canvas'); c.width = c.height = 96; var g = c.getContext('2d'), r = g.createRadialGradient(48, 48, 0, 48, 48, 48); r.addColorStop(0, 'rgba(' + col + ',1)'); r.addColorStop(0.35, 'rgba(' + col + ',.45)'); r.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = r; g.fillRect(0, 0, 96, 96); return c; }
  var soft;
  Living.prototype.play = function (o) {
    this.o = o; this.t = 0; if (this.raf || STN.calm) return; if (!soft) soft = { white: dot('255,255,255'), warm: dot('255,206,120') };
    var me = this, last = performance.now(); (function loop(now) { me.raf = requestAnimationFrame(loop); me.t += Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; me.draw(); })(last);
  };
  Living.prototype.stop = function () { cancelAnimationFrame(this.raf); this.raf = 0; };
  Living.prototype.draw = function () {
    var c = this.c, g = this.g, W = c.clientWidth, H = c.clientHeight, t = this.t, o = this.o, i, v, u, x, y, r, k = H / 600, on = Math.min(1, t / 0.9); if (!W || !H) return;
    var z = STN.quality < 1 ? 0.5 : 0.75, cw = Math.round(W * z), ch = Math.round(H * z); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, W, H);
    var wet = o.outdoor && (o.weather === 'rain' || o.weather === 'snow') ? o.weather : '';
    if (wet === 'rain') { g.fillStyle = 'rgba(60,84,104,' + 0.2 * on + ')'; g.fillRect(0, 0, W, H); }
    if (o.time < 2 && !wet && o.weather !== 'rain') for (i = 0; i < 4; i++) { // slanting light
      var a = 0.09 * on * (0.6 + 0.4 * Math.sin(t * 0.6 + i * 1.9)), bx = W * (0.05 + i * 0.2) + Math.sin(t * 0.25 + i) * 24 * k, lg = g.createLinearGradient(bx, 0, bx + W * 0.24, H); lg.addColorStop(0, 'rgba(255,248,214,' + a * 2 + ')'); lg.addColorStop(1, 'rgba(255,248,214,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx + (60 + i * 18) * k, 0); g.lineTo(bx + W * 0.34 + 90 * k, H); g.lineTo(bx + W * 0.2, H); g.fill();
    }
    if (o.kind === 'F' || o.kind === 'B') for (i = 0; i < 20; i++) { // steam
      v = 0.09 + hash(i) * 0.07; u = (t * v + hash(i + 9)) % 1; x = W * (0.3 + hash(i + 4) * 0.4) + Math.sin(u * 5 + i) * 42 * k; y = H * (0.66 - u * 0.56); r = (50 + u * 130) * k; g.globalAlpha = Math.sin(Math.PI * u) * 0.2 * on; g.drawImage(soft.white, x - r, y - r, r * 2, r * 2);
    }
    if (o.time === 2) { g.globalCompositeOperation = 'lighter'; for (i = 0; i < 30; i++) { v = 0.02 + hash(i) * 0.03; u = (t * v + hash(i + 5)) % 1; x = W * hash(i + 2) + Math.sin(t * 0.5 + i) * 26 * k; y = H * (1.05 - u * 1.1); r = (8 + hash(i + 7) * 30) * k; g.globalAlpha = Math.sin(Math.PI * u) * (0.35 + 0.25 * Math.sin(t * 1.7 + i * 2)) * on; g.drawImage(soft.warm, x - r, y - r, r * 2, r * 2); } g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = on;
    if (wet) for (i = 0; i < (wet === 'rain' ? 150 : 130); i++) { v = 0.5 + hash(i + 60); y = (hash(i + 20) * H + t * v * (wet === 'rain' ? 820 : 70) * k) % (H + 40) - 20; x = (hash(i) * (W + 80) + (wet === 'rain' ? -t * v * 90 : Math.sin(t * v + i) * 26) * k) % (W + 80); if (x < 0) x += W + 80; x -= 40; if (wet === 'rain') { g.strokeStyle = 'rgba(230,242,250,.5)'; g.lineWidth = 1.3 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5 * k, y + 24 * k); g.stroke(); } else { g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(x, y, (1.6 + hash(i + 4) * 3.2) * k, 0, 7); g.fill(); } }
    else if (o.outdoor && (o.season === 'spring' || o.season === 'autumn')) for (i = 0; i < 26; i++) { v = 0.5 + hash(i + 60); y = (hash(i + 20) * H + t * v * 62 * k) % (H + 40) - 20; x = ((hash(i) * (W + 100) - t * v * 48 * k + Math.sin(t * v * 1.3 + i) * 34 * k) % (W + 100) + W + 100) % (W + 100) - 50; g.save(); g.translate(x, y); g.rotate(t * v * 1.5 + i); g.fillStyle = o.season === 'spring' ? (i % 3 ? '#F6BCCA' : '#FCE3E8') : (i % 3 ? '#D8622F' : '#E8A33A'); g.beginPath(); g.ellipse(0, 0, 9 * k, (4 * Math.abs(Math.cos(t * v + i)) + 1) * k, 0, 0, 7); g.fill(); g.restore(); }
    g.globalAlpha = 1;
  };
  STN.Living = Living;
})();
