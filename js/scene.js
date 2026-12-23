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

  function Scene(canvas, opt) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.x = 400; this.t = 0; this.speed = 90; this.want = 90;
    this.hour = 0; this.wantHour = 0; this.train = true; this.season = 'spring'; this.weather = null; this.snowy = false; this.sea = false; this.parts = [];
    for (var k in opt) this[k] = opt[k];
    this.wantHour = this.hour; this.want = this.speed;
  }
  Scene.prototype.start = function () {
    if (this.raf) return; var me = this, last = performance.now();
    (function loop(now) { me.raf = requestAnimationFrame(loop); var dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; me.step(dt); me.draw(); })(last);
  };
  Scene.prototype.stop = function () { cancelAnimationFrame(this.raf); this.raf = 0; };
  Scene.prototype.step = function (dt) {
    if (STN.calm) dt = 0;
    this.speed += (this.want - this.speed) * Math.min(1, dt * 1.6); this.hour += (this.wantHour - this.hour) * Math.min(1, dt * 1.8);
    this.t += dt; this.x += this.speed * dt;
  };
  Scene.prototype.draw = function () {
    var c = this.c, g = this.g, dpr = Math.min(2, window.devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, me = this;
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
      var sx = W * (0.74 - h * 0.03), sy = H * (h < 1 ? 0.34 - h * 0.18 : 0.16 + 0.02 * f), r = 34 * k * (h < 1 ? 1.25 - h * 0.35 : 0.9);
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
    layer(0.05, H * 0.62, 230, 230, p.far, true, true);
    layer(0.12, H * 0.66, 110, 260, mix(p.far, p.mid, 0.6));
    if (this.sea) { s = g.createLinearGradient(0, H * 0.62, 0, H * 0.82); s.addColorStop(0, css(p.sea)); s.addColorStop(1, css(mix(p.sea, p.near, 0.4))); g.fillStyle = s; g.fillRect(0, H * 0.63, W, H * 0.3);
      g.fillStyle = 'rgba(255,255,255,.4)'; for (n = 0; n < 34; n++) { var wy = H * (0.65 + hash(n + 5) * 0.13), wx = ((hash(n) * (W + 120) - off * (0.16 + (wy / H - 0.65) * 1.2)) % (W + 120) + W + 120) % (W + 120) - 60; g.fillRect(wx, wy, 20 + hash(n + 3) * 34, 1.6); } }
    else {
      layer(0.24, H * 0.74, 90, 300, p.mid);
      each(0.24, 170 * k, function (x, id) { // farmhouses with lit windows
        if (hash(id) > 0.42) return; var y = H * 0.745, w = 34 * k; g.fillStyle = css(mix(p.near, [255, 250, 235], 0.72 - night * 0.5)); g.fillRect(x, y - 15 * k, w, 18 * k);
        g.fillStyle = css(p.fore); g.beginPath(); g.moveTo(x - 6 * k, y - 14 * k); g.lineTo(x + w / 2, y - 34 * k); g.lineTo(x + w + 6 * k, y - 14 * k); g.fill();
        g.fillStyle = night > 0.3 ? '#FFD27A' : css(p.top); g.fillRect(x + 6 * k, y - 9 * k, 7 * k, 7 * k); g.fillRect(x + 20 * k, y - 9 * k, 7 * k, 7 * k);
      });
    }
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
})();
