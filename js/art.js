/* Slow Train North: every picture is drawn here, in code, for this game.
   Each scene is a 240 x 160 SVG built from flat shapes with a graded sky, tinted by time of day. */
(function () {
  var STN = (window.STN = window.STN || {});
  var W = 240, H = 160, rnd;

  function seedOf(str) {
    var h = 2166136261, i; for (i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  }
  function n(v) { return Math.round(v * 10) / 10; }
  function rr(a, b) { return a + rnd() * (b - a); }

  // Shapes
  function R(x, y, w, h, f, o) { return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" fill="' + f + '" ' + (o || '') + '/>'; }
  function C(x, y, r, f, o) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + f + '" ' + (o || '') + '/>'; }
  function O(x, y, a, b, f, o) { return '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(a) + '" ry="' + n(b) + '" fill="' + f + '" ' + (o || '') + '/>'; }
  function P(d, f, o) { return '<path d="' + d + '" fill="' + f + '" ' + (o || '') + '/>'; }
  function S(d, c, w, o) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" ' + (o || '') + '/>'; }
  function G(s, t, o) { return '<g transform="' + t + '" ' + (o || '') + '>' + s + '</g>'; }
  function rep(k, f) { var s = '', i; for (i = 0; i < k; i++) s += f(i); return s; }

  var PAL = {
    m: { top: '#5FA9BE', sky: '#F8DDB4', glow: '#FFF1D2', far: '#9CC0BE', mid: '#5F9C8B', near: '#2F6B5C', dark: '#1D4640', water: '#7DBCC4', deep: '#3D8A9B', ink: '#1C3036', wall: '#F7EFDF', wood: '#8A5A3C', lit: '#FBE7B0', red: '#D9482B', cloud: '#FFF7E6' },
    a: { top: '#2E86AE', sky: '#CFE9E4', glow: '#FFFFFF', far: '#8DBBC4', mid: '#5DA376', near: '#33784F', dark: '#1F5140', water: '#58AFC2', deep: '#21778F', ink: '#1B2F38', wall: '#FBF6EA', wood: '#935F3C', lit: '#FFF3CF', red: '#DE4A2A', cloud: '#FFFFFF' },
    e: { top: '#161F4B', sky: '#E07F5C', glow: '#FFD79A', far: '#5A4F82', mid: '#37406F', near: '#1F2B52', dark: '#131B3A', water: '#4A5591', deep: '#232E61', ink: '#0F1530', wall: '#D9C7C0', wood: '#5E3B3C', lit: '#FFD27A', red: '#E0502F', cloud: '#B77A86' }
  };

  function defs(p) {
    return '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.top + '"/><stop offset=".34" stop-color="' + p.top + '" stop-opacity=".72"/><stop offset=".95" stop-color="' + p.sky + '" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.water + '"/><stop offset="1" stop-color="' + p.deep + '"/></linearGradient>' +
      '<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="' + p.sky + '" stop-opacity=".85"/></linearGradient>' +
      '<radialGradient id="g"><stop offset="0" stop-color="' + p.lit + '" stop-opacity=".9"/><stop offset="1" stop-color="' + p.lit + '" stop-opacity="0"/></radialGradient></defs>';
  }
  function sky(p, o) {
    o = o || {};
    var s = R(0, 0, W, H, p.sky) + R(0, 0, W, 104, 'url(#s)');
    if (p === PAL.e) s += rep(14, function () { return C(rr(4, 236), rr(5, 52), rr(0.4, 1), '#fff', 'opacity=".8"'); });
    if (!o.noSun) {
      var x = o.sx || rr(36, 204), y = o.sy || (p === PAL.e ? 30 : p === PAL.m ? 62 : 34);
      s += p === PAL.e ? C(x, y, 11, '#FFF0C9') : C(x, y, p === PAL.m ? 17 : 12, p === PAL.m ? p.red : '#FFFDF2', p === PAL.m ? 'opacity=".92"' : '');
    }
    if (!o.noCloud) s += rep(2, function (i) { return cloud(rr(10, 190), rr(24, 60), rr(0.7, 1.2), p.cloud, i ? 0.55 : 0.8); });
    return s;
  }
  function cloud(x, y, k, f, op) { // long flat bars, like cut paper
    return G('<rect width="46" height="5" rx="2.5"/><rect x="10" y="-6" width="40" height="5" rx="2.5"/><rect x="22" y="6" width="34" height="5" rx="2.5"/>', 'translate(' + n(x) + ' ' + n(y) + ') scale(' + n(k) + ')', 'fill="' + f + '" opacity="' + op + '"');
  }
  function hills(y, amp, f, step) {
    var x = -20, d = 'M-20 170L-20 ' + n(y), st = step || 46, py = y;
    while (x < 260) { var nx = x + rr(st * 0.7, st * 1.3), ny = y + rr(-amp, amp); d += 'C' + n(x + st * 0.4) + ' ' + n(py) + ' ' + n(nx - st * 0.4) + ' ' + n(ny) + ' ' + n(nx) + ' ' + n(ny); x = nx; py = ny; }
    return P(d + 'L' + n(x) + ' 170Z', f);
  }
  function ridge(y, amp, f, snow) { // sharp mountains
    var pts = [[-10, y]], x = -10, s = '', caps = '';
    while (x < 250) { x += rr(16, 30); var top = y - rr(amp * 0.45, amp); pts.push([x, top]); if (snow) caps += P('M' + n(x) + ' ' + n(top) + 'l-9 13 4-2 3 4 3-5 4 3 4-2Z', snow); x += rr(16, 30); pts.push([x, y - rr(0, amp * 0.3)]); }
    s = 'M-10 170' + pts.map(function (q) { return 'L' + n(q[0]) + ' ' + n(q[1]); }).join('') + 'L' + n(x) + ' 170Z';
    return P(s, f) + caps;
  }
  function sea(y, p, waves) {
    return R(0, y, W, H - y, 'url(#w)') + rep(waves === undefined ? 12 : waves, function () { var a = rr(0, 220), b = rr(y + 4, 156), l = rr(8, 26); return S('M' + n(a) + ' ' + n(b) + 'h' + n(l), p.cloud, 1.1, 'opacity=".55"'); });
  }
  function pine(x, y, k, f) { return P('M' + n(x) + ' ' + n(y - 26 * k) + 'l' + n(6 * k) + ' ' + n(10 * k) + 'h' + n(-3 * k) + 'l' + n(6 * k) + ' ' + n(9 * k) + 'h' + n(-7 * k) + 'v' + n(7 * k) + 'h' + n(-4 * k) + 'v' + n(-7 * k) + 'h' + n(-7 * k) + 'l' + n(6 * k) + ' ' + n(-9 * k) + 'h' + n(-3 * k) + 'Z', f); }
  function pines(y, k, f, c) { return rep(c, function (i) { return pine(i * W / c + rr(0, W / c), y + rr(-3, 3), k * rr(0.8, 1.25), f); }); }
  function puff(x, y, k, f) { return C(x, y, 9 * k, f) + C(x + 9 * k, y + 3 * k, 7 * k, f) + C(x - 9 * k, y + 3 * k, 7 * k, f) + C(x + 2 * k, y - 6 * k, 7 * k, f); }
  function steam(x, y, k, p, c) { return rep(c || 3, function (i) { var a = x + (i - 1) * 13 * k; return S('M' + n(a) + ' ' + n(y) + 'c' + n(-6 * k) + ' ' + n(-8 * k) + ' ' + n(6 * k) + ' ' + n(-13 * k) + ' 0 ' + n(-22 * k), p === PAL.e ? '#F3DCD2' : '#FFFFFF', n(3 * k), 'opacity=".72"'); }); }
  function person(x, y, k, f, umb) { return G((umb ? P('M-7 -15a7 6 0 0 1 14 0Z', umb) + S('M0 -15v8', '#222', 0.7) : '') + C(0, -10, 2.2, '#2A2228') + P('M-3 0l1-8h4l1 8Z', f), 'translate(' + n(x) + ' ' + n(y) + ') scale(' + k + ')'); }
  function lantern(x, y, k, p, f) { return (p === PAL.e ? C(x, y, 13 * k, 'url(#g)') : '') + G(R(-2, -7, 4, 2, p.ink) + O(0, 0, 4.6, 5.6, f || p.red) + R(-2, 5, 4, 2, p.ink) + S('M-4 -2h8M-4.5 1h9', '#fff', 0.5, 'opacity=".5"'), 'translate(' + n(x) + ' ' + n(y) + ') scale(' + k + ')'); }
  function roof(x, y, w, h, f, lift) { lift = lift || 5; return P('M' + n(x - w / 2) + ' ' + n(y) + 'q' + n(w * 0.12) + ' ' + n(-lift * 0.2) + ' ' + n(w * 0.22) + ' ' + n(-h) + 'h' + n(w * 0.56) + 'q' + n(w * 0.1) + ' ' + n(h - lift * 0.2) + ' ' + n(w * 0.22) + ' ' + n(h) + 'q' + n(-w * 0.5) + ' ' + n(-lift) + ' ' + n(-w) + ' 0Z', f); }
  function windows(x, y, w, h, c, r, f, chance) { return rep(c * r, function (i) { return rnd() < (chance || 0.7) ? R(x + (i % c) * w / c + w / c * 0.2, y + Math.floor(i / c) * h / r + h / r * 0.22, w / c * 0.6, h / r * 0.5, f) : ''; }); }
  function gate(x, y, k, f, ink) { return G(P('M-24 -36q24 5 48 0l2 -6q-26 5 -52 0Z', ink) + R(-21, -32, 42, 4, f) + R(-17, -34, 5, 34, f) + R(12, -34, 5, 34, f) + R(-20, -23, 40, 3.6, f) + R(-2, -30, 4, 8, ink) + R(-18, -4, 7, 4, ink) + R(11, -4, 7, 4, ink), 'translate(' + n(x) + ' ' + n(y) + ') scale(' + k + ')'); }
  function counter(p, f) { return R(0, 118, W, 42, f || p.wood) + R(0, 118, W, 3, '#fff', 'opacity=".22"') + rep(5, function (i) { return S('M0 ' + (128 + i * 7) + 'h240', '#000', 0.7, 'opacity=".12"'); }); }
  function interior(p) { // a warm shopfront: half curtain, back wall
    var a = p === PAL.e ? '#5B2C3A' : p === PAL.m ? '#E9C894' : '#CFE0D0', b = p === PAL.e ? '#3C2036' : p === PAL.m ? '#D9A869' : '#9DC2B2';
    return R(0, 0, W, H, a) + rep(8, function (i) { return R(i * 30, 34, 15, 90, b, 'opacity=".35"'); }) +
      rep(6, function (i) { return R(4 + i * 39, 0, 37, 30 + (i % 2) * 2, [p.red, '#28457F'][seedN % 2], '') + C(22.5 + i * 39, 15, 6.5, p.wall, 'opacity=".92"'); }) + R(0, 0, W, 5, p.ink);
  }
  var seedN = 0;

  var M = {
    volcano: function (p) {
      return sky(p, { sx: 46 }) + G(puff(128, 32, 1.25, p.cloud) + puff(150, 20, 1.5, p.cloud) + puff(178, 14, 1.2, p.cloud), '', 'opacity=".85"') +
        P('M34 120Q92 100 108 48l8 3 8-4 7 3Q148 102 214 120Z', p.near) + P('M108 48l8 3 8-4 7 3q6 20 14 34l-9-6-6 10-8-14-8 16-6-12-10 9q8-18 10-39Z', p.wood, 'opacity=".75"') + sea(118, p) +
        P('M0 160v-22q40-12 92 2t148-8v28Z', p.dark) + pine(24, 146, 1, p.near) + pine(206, 146, 1.1, p.near);
    },
    fuji: function (p) {
      return sky(p, { sx: 196 }) + hills(98, 5, p.far) + P('M14 108Q84 84 106 34q7-5 14 1 8-6 15 0Q158 86 228 108Z', p.top) +
        P('M106 34q7-5 14 1 8-6 15 0 8 18 17 32l-11-6-6 11-9-13-9 15-8-13-8 10-6-9q8-13 11-28Z', '#fff') + sea(108, p, 8) +
        P('M40 109q60 22 80 40 30-24 82-40Z', p.top, 'opacity=".28"') + rep(3, function (i) { return S('M' + (-6 + i * 5) + ' ' + (10 + i * 16) + 'q34 4 ' + (62 - i * 8) + ' 24', p.wood, 3 - i * 0.6); }) +
        rep(24, function () { return C(rr(2, 66), rr(6, 60), rr(2, 4), rnd() > 0.4 ? '#F6B9C4' : '#FBDCE0'); });
    },
    caldera: function (p) {
      return sky(p) + ridge(92, 40, p.far) + hills(94, 6, p.mid) + O(150, 108, 34, 6, p.water) + hills(120, 7, '#8DBF5F') + hills(140, 5, p.near) +
        rep(4, function (i) { var x = 28 + i * 48 + rr(-8, 8), y = 128 + (i % 2) * 14; return G(P('M-9 0v-9q8-5 15-1l5-7 3 1-1 5-3 2-2 9h-2v-6h-9l-2 6Z', p.wood), 'translate(' + n(x) + ' ' + y + ')'); });
    },
    peaks: function (p) {
      return sky(p, { sx: 60 }) + ridge(98, 74, p.far, '#fff') + ridge(108, 38, p.mid) + hills(116, 4, p.near) + P('M104 114q22 14-6 24T78 160h92q10-16-18-24t-30-22Z', p.water) +
        S('M112 122q14 8-2 16M108 148q18-6 34 6', '#fff', 1.2, 'opacity=".7"') + pines(130, 1, p.dark, 6) + pines(156, 1.4, p.dark, 3);
    },
    waterfall: function (p) {
      return sky(p, { noSun: 1 }) + P('M0 170V34q40-14 84 2l12 134ZM240 170V26q-44-8-92 10l-10 134Z', p.near) + P('M0 170V64q30-6 62 8l20 98ZM240 170V60q-38 0-64 16l-24 94Z', p.dark) +
        P('M88 40q32-8 60-2l-4 90H94Z', '#EAF7F6') + rep(7, function (i) { return S('M' + (95 + i * 8) + ' ' + n(rr(42, 58)) + 'v' + n(rr(40, 66)), p.water, 1.8, 'opacity=".75"'); }) +
        sea(124, p, 8) + O(120, 126, 42, 7, '#fff', 'opacity=".85"') + G(P('M-15 0h30l-5 7h-20Z', p.red) + person(-3, 1, 0.8, '#F4E8D0'), 'translate(172 142)') + pine(22, 58, 1, p.dark) + pine(52, 52, 0.8, p.dark) + pine(190, 46, 0.9, p.dark) + pine(218, 52, 1.1, p.dark);
    },
    lake: function (p) {
      return sky(p, { sx: 178 }) + ridge(94, 40, p.far) + pines(98, 1.15, p.near, 12) + R(0, 96, W, 64, 'url(#w)') + G(pines(98, 1.15, p.near, 12), 'translate(0 194) scale(1 -1)', 'opacity=".28"') +
        rep(6, function (i) { return R(rr(-20, 160), 92 + i * 7, rr(50, 110), 4, '#fff', 'rx="2" opacity=".5"'); }) + rep(5, function (i) { var x = 26 + i * 44 + rr(-8, 8); return S('M' + n(x) + ' 140v' + n(-rr(34, 60)) + 'm0 18l7-9m-7 18l-7-9', p.cloud, 1.8) + S('M' + n(x) + ' 141v12', p.cloud, 1.4, 'opacity=".4"'); });
    },
    bridge: function (p) {
      return sky(p, { sx: 40 }) + hills(96, 6, p.far, 34) + sea(98, p) + P('M0 100q30-20 66 0ZM170 102q34-26 74 0Z', p.near) +
        rep(2, function (i) { var x = 76 + i * 92; return R(x - 4, 30, 3, 92, p.wall) + R(x + 3, 30, 3, 92, p.wall) + R(x - 4, 44, 10, 3, p.wall) + R(x - 4, 62, 10, 3, p.wall); }) +
        S('M0 66Q50 68 77 32q46 82 92 0 26 36 72 34', p.wall, 1.8) + rep(23, function (i) { var x = 5 + i * 10, y = x < 77 ? 66 - 34 * Math.pow(x / 77, 2.4) : x < 169 ? 32 + 40 * (1 - Math.pow((x - 123) / 46, 2)) : 32 + 34 * (1 - Math.pow(1 - (x - 169) / 72, 2)); return S('M' + x + ' ' + n(y) + 'V86', p.wall, 0.7); }) +
        R(0, 85, W, 5, p.wall) + R(0, 90, W, 2, p.ink, 'opacity=".35"') + rep(3, function (i) { return G(S('M-5 0a3 3 0 1 0 .1 0M5 0a3 3 0 1 0 .1 0', p.ink, 1) + S('M-5 3l3-6h5l2 6M-1-3l3 5', p.red, 1.2) + C(1, -9, 1.8, p.ink) + S('M0 -6l3 3', p.ink, 2), 'translate(' + (92 + i * 24) + ' 79)'); });
    },
    ropebridge: function (p) {
      return sky(p, { noSun: 1 }) + hills(56, 14, p.mid) + P('M0 170V50q34 0 58 30l18 90ZM240 170V44q-40 6-60 36l-20 90Z', p.dark) + P('M70 170q20-30 46-32t56 32Z', p.water) + S('M96 158q18-10 40-2', '#fff', 1.4, 'opacity=".7"') +
        S('M44 78Q120 122 196 74M44 62Q120 104 196 58', p.wood, 3.2) + rep(17, function (i) { var x = 48 + i * 9.1, u = (x - 44) / 152, a = 78 * (1 - u) * (1 - u) + 244 * u * (1 - u) + 74 * u * u, b = 62 * (1 - u) * (1 - u) + 208 * u * (1 - u) + 58 * u * u; return S('M' + n(x) + ' ' + n(a) + 'L' + n(x) + ' ' + n(b), p.wood, 1.1) + R(x - 3, a - 1, 5, 2.4, '#C99A63'); }) +
        person(116, 98, 1, p.red) + puff(20, 52, 1.6, p.near) + puff(220, 46, 1.8, p.near) + puff(6, 88, 1.8, p.near) + puff(236, 86, 1.7, p.near);
    },
    islands: function (p) {
      return sky(p, { sx: 58 }) + hills(88, 4, p.far, 30) + sea(90, p, 14) + rep(6, function (i) { var x = 24 + i * 41 + rr(-9, 9), y = 100 + [4, 22, 10, 32, 6, 24][i], k = 0.6 + (y - 100) / 40; return G(O(0, 2, 20, 3, p.deep, 'opacity=".5"') + P('M-16 1q-2-11 4-13t12-1 11 2 4 12Z', p.wall) + P('M-18-9q2-9 10-9 4-7 11-3 10-2 13 8 2 6-6 6t-24 1q-5 0-4-3Z', p.near) + S('M-2-12v-8M6-12l3-8', p.wood, 1.2), 'translate(' + n(x) + ' ' + y + ') scale(' + n(k) + ')'); }) +
        G(P('M-20 0h38l-5 7h-28Z', p.wall) + R(-9, -7, 17, 7, p.red) + windows(-9, -7, 17, 7, 4, 1, p.lit, 1), 'translate(150 148)');
    },
    whirlpool: function (p) {
      return sky(p, { sx: 200 }) + hills(56, 5, p.far) + R(0, 58, W, 102, 'url(#w)') + R(0, 34, W, 3, p.wall) + rep(5, function (i) { return R(20 + i * 50, 37, 4, 22, p.wall); }) +
        rep(6, function (i) { var a = 86 - i * 14, b = 33 - i * 5.4; return O(118, 112, a, b, 'none', 'stroke="' + (i % 2 ? '#fff' : p.deep) + '" stroke-width="' + n(4.6 - i * 0.5) + '" stroke-dasharray="' + n(a * 1.7) + ' ' + n(a * 0.5) + '" transform="rotate(' + (i * 9 - 10) + ' 118 112)" opacity=".85"'); }) + O(118, 113, 8, 3.4, p.ink, 'opacity=".7"') +
        G(P('M-20 0h40l-6 9h-28Z', p.wall) + R(-12, -8, 22, 8, p.red) + R(2, -16, 5, 8, p.ink), 'translate(200 82) rotate(-5)');
    },
    dunes: function (p) {
      return sky(p, { sx: 176 }) + sea(82, p, 6) + P('M0 102q58-34 120-8t120-12v90H0Z', '#EBC98A') + P('M0 102q58-34 120-8-50 12-64 34T0 160Z', '#D7A763') + P('M240 82q-60 22-92 50t-60 38h152Z', '#DDB071') +
        rep(8, function (i) { return S('M' + (120 + i * 6) + ' ' + (106 + i * 7) + 'q30 8 66-6', '#C6904E', 0.9, 'opacity=".6"'); }) + rep(3, function (i) { return person(66 + i * 15, 99 - i * 2, 0.85, [p.red, '#28457F', p.ink][i]); });
    },
    cape: function (p) {
      return sky(p, { sx: 60 }) + sea(96, p, 16) + P('M92 170q8-44 40-62 46-18 118-20v90Z', p.near) + P('M92 170q8-44 40-62l12 4q-20 24-20 58Z', p.dark) + G(P('M-8 0l2-44h12l2 44Z', '#fff') + R(-7.2, -18, 14.4, 7, p.red) + R(-6.4, -36, 12.8, 6, p.red) + R(-7, -50, 14, 6, p.ink) + R(-4, -49, 8, 4, p.lit) + P('M-6-50l6-6 6 6Z', p.red), 'translate(188 96)') +
        P('M182 48l-90-16v18Z', p.lit, 'opacity=".28"') + rep(4, function (i) { return S('M' + (30 + i * 20) + ' ' + n(rr(40, 74)) + 'q4-4 7 0 4-4 7 0', p.ink, 1.3); }) + S('M100 150q-14 4-26 0M112 128q-14 4-24-1', '#fff', 2.4, 'opacity=".8"');
    },
    driftice: function (p) {
      return sky(p, { sx: 170 }) + hills(74, 5, '#DDEBEC') + R(0, 76, W, 84, p.deep) + rep(26, function (i) { var y = 80 + Math.floor(i / 6) * 17 + rr(-3, 3), k = 0.5 + (y - 76) / 80, x = (i % 6) * 44 + rr(-10, 12); return P('M' + n(x) + ' ' + n(y) + 'l' + n(16 * k) + ' ' + n(-6 * k) + ' ' + n(20 * k) + ' ' + n(3 * k) + ' ' + n(4 * k) + ' ' + n(8 * k) + ' ' + n(-20 * k) + ' ' + n(7 * k) + 'Z', i % 3 ? '#F4FAFA' : '#CFE4E8'); }) +
        G(P('M-36 0h70l-9 16h-52Z', p.red) + R(-20, -13, 38, 13, '#fff') + windows(-20, -12, 38, 10, 6, 1, p.deep, 1) + R(-4, -24, 9, 11, p.ink), 'translate(112 108)');
    },
    fields: function (p) {
      var c = ['#7E5BB0', '#9C76C9', '#E9C5DD', '#7E5BB0', '#D7466B', '#9C76C9', '#F1D369', '#7E5BB0'];
      return sky(p) + hills(80, 6, p.far) + hills(90, 4, p.mid) + pines(92, 0.7, p.near, 9) + P('M0 96q120-14 240 0v64H0Z', p.near) + rep(8, function (i) { var a = 82 + i * 10, b = -70 + i * 48; return P('M' + a + ' ' + n(92 + Math.abs(i - 3.5) * 0.6) + 'h7L' + (b + 34) + ' 160H' + b + 'Z', c[i]); }) +
        G(R(0, -12, 26, 12, p.wall) + P('M-3-12l16-11 16 11Z', p.red) + R(10, -8, 6, 8, p.wood), 'translate(176 94)') + rep(3, function (i) { return person(98 + i * 18, 128 + i * 5, 1.1, ['#fff', p.red, '#28457F'][i]); });
    },
    stream: function (p) {
      return R(0, 0, W, H, p.near) + R(0, 0, W, 96, 'url(#f)', 'opacity=".45"') + rep(9, function (i) { return R(8 + i * 28 + rr(-6, 6), -4, rr(5, 11), 96 + rr(0, 12), i % 2 ? p.dark : p.wood, 'opacity=".8"'); }) + rep(16, function (i) { return puff(rr(0, 240), rr(2, 44), rr(0.9, 1.7), [p.mid, '#8DBF5F', p.near][i % 3]); }) +
        P('M150 78q-50 14-40 32t-60 50h170q0-28-36-44t-6-38Z', p.water) + S('M142 88q-26 10-18 20M118 122q-20 18-40 26M150 112q24 14 22 40M132 134q-8 10-10 22', '#fff', 2.6, 'opacity=".85"') + rep(8, function () { var x = rr(20, 220), y = rr(100, 152); return O(x, y, rr(9, 17), rr(5, 8), p.dark) + O(x - 1, y - 3, rr(7, 13), 3.4, '#7FB05A'); });
    },
    bamboo: function (p) {
      return R(0, 0, W, H, '#CFE3A8') + O(120, 78, 46, 70, '#F7F6D0') + rep(26, function (i) { var x = i < 13 ? i * 7.4 : 240 - (i - 13) * 7.4, k = 1 - Math.abs(120 - x) / 170, w = 9 - k * 6; return R(x, 0, w, 140 - k * 26, ['#5E9A4B', '#7DB35A', '#3F7D45'][i % 3]) + rep(6, function (j) { return R(x - 0.4, 10 + j * 23 + (i % 4) * 5, w + 0.8, 1.5, '#2F6238'); }); }) +
        P('M106 112h28l46 58H60Z', '#D9C79A') + P('M106 112L40 170H0v-34ZM134 112l62 58h44v-32Z', p.near) + person(112, 126, 1.2, p.red, p.red) + person(127, 122, 1.05, '#28457F') + rep(12, function (i) { return P('M' + n(rr(0, 240)) + ' ' + n(rr(0, 30)) + 'q10 4 14 14-12-3-14-14Z', '#4F8C46'); });
    },
    cedars: function (p) {
      return R(0, 0, W, H, p.far) + O(124, 60, 60, 66, p.glow, 'opacity=".75"') + rep(7, function (i) { return R(4 + i * 37, 0, 9, 120, p.mid); }) + P('M98 118h48l40 52H56Z', '#CDB78F') + rep(6, function (i) { return S('M' + (96 - i * 7) + ' ' + (122 + i * 8) + 'h' + (52 + i * 14), '#9C8560', 1.5); }) +
        rep(6, function (i) { var x = [-6, 30, 62, 156, 188, 222][i], w = [24, 18, 12, 12, 18, 26][i]; return R(x, 0, w, [150, 136, 124, 124, 136, 152][i], '#6B4637') + R(x + w * 0.62, 0, w * 0.38, [150, 136, 124, 124, 136, 152][i], '#4C3030'); }) + P('M0 146q30-12 66 24H0ZM240 146q-34-12-68 24h68Z', p.near) +
        rep(12, function (i) { return P('M' + n(rr(-10, 230)) + ' ' + n(rr(-4, 20)) + 'l20 5-8 9-16-2Z', i % 2 ? p.near : p.dark); }) + person(118, 128, 1.25, p.red) + person(130, 132, 1.35, '#28457F') + G(R(-2, -14, 4, 14, '#7F7A70') + P('M-7-14h14l-3-5h-8Z', '#5E5A54') + R(-3, -12, 6, 5, p.lit), 'translate(84 134)');
    },
    deer: function (p) {
      function one(x, y, k, flip) { return G(P('M-14-20q12-5 24 0l7-14q2-5 6-2l5 3-1 3-6 2-5 14-1 14h-3l-1-12h-14l-2 12h-3l-2-13-6-5Z', '#B0713F') + C(-8, -17, 1.2, '#F6E4C6') + C(-2, -18, 1.2, '#F6E4C6') + C(4, -16, 1.2, '#F6E4C6') + S('M20-36l-3-9m3 5l5-6m-8 1l-4-2', '#6F4426', 1.4) + P('M-15-20l-3 5 4 1Z', '#fff'), 'translate(' + x + ' ' + y + ') scale(' + (flip ? -k : k) + ' ' + k + ')'); }
      return sky(p, { sx: 50 }) + hills(92, 6, p.mid) + G(rep(5, function (i) { var w = 44 - i * 6; return roof(0, -8 - i * 13, w, 6, p.ink) + R(-w * 0.28, -8 - i * 13, w * 0.56, 8, p.red); }) + S('M0-66v-12', p.ink, 1.6), 'translate(182 100)') + hills(108, 4, p.near) + hills(128, 4, '#8DBF5F') + puff(28, 96, 1.8, p.near) + puff(224, 104, 1.6, p.dark) + one(74, 146, 1.15) + one(158, 138, 0.85, 1) + one(116, 124, 0.6);
    },
    monkeys: function (p) {
      function m(x, y, k) { return G(O(0, -7, 12, 12, '#9A8576') + O(0, -8, 6.5, 7, '#D9705C') + C(-2.6, -9, 1, '#201818') + C(2.6, -9, 1, '#201818') + S('M-2-4.5q2 1.4 4 0', '#7E3328', 0.8) + O(0, -19, 7, 3, '#fff'), 'translate(' + x + ' ' + y + ') scale(' + k + ')'); }
      return sky(p, { noSun: 1 }) + ridge(76, 34, p.far, '#fff') + P('M0 170V74q40-10 80 4t160-8v100Z', '#EFF5F4') + pines(84, 1.1, p.near, 8) + O(120, 130, 108, 30, p.dark) + O(120, 128, 100, 26, p.water) + m(82, 126, 1.05) + m(120, 136, 1.3) + m(164, 124, 1) +
        O(120, 145, 40, 3, '#fff', 'opacity=".35"') + rep(9, function (i) { var a = Math.PI * (1.05 + i * 0.11); return O(120 + Math.cos(a) * 108, 128 + Math.sin(a) * 28, 13, 8, '#6E7B80') + O(120 + Math.cos(a) * 108, 123 + Math.sin(a) * 28, 11, 4, '#fff'); }) + steam(92, 104, 1.3, p) + steam(158, 100, 1.2, p);
    },
    seagate: function (p) {
      return sky(p, { sx: 120, sy: 74 }) + ridge(98, 34, p.far) + hills(98, 4, p.mid) + sea(98, p, 16) + rep(7, function (i) { return R(120 - 26 + i * 3, 104 + i * 7, 52 - i * 6, 2.4, p.glow, 'opacity=".75" rx="1"'); }) +
        G(gate(0, 0, 1.75, p.red, p.ink) + S('M-34-2l5-32M34-2l-5-32', p.red, 5) + R(-38, -20, 76, 3, p.red), 'translate(120 122)') + G(gate(0, 0, 1.75, p.red, p.ink), 'translate(120 123) scale(1 -.35)', 'opacity=".28"') + G(P('M-14 0h28l-4 5h-20Z', p.ink) + person(0, 1, 0.8, p.wall), 'translate(38 126)');
    },
    gates: function (p) {
      return R(0, 0, W, H, p.near) + R(0, 0, W, 80, 'url(#s)', 'opacity=".5"') + O(120, 70, 30, 40, p.glow) + rep(12, function (i) { return puff(rr(0, 240), rr(4, 60), rr(1, 2), i % 2 ? p.mid : p.dark); }) + P('M108 104h24l52 66H56Z', '#C9B89A') + rep(9, function (i) { return S('M' + (107 - i * 5.6) + ' ' + (108 + i * 7) + 'h' + (26 + i * 11.2), '#8F7F66', 1.4); }) +
        rep(6, function (i) { return gate(120, 108 + i * 10.5, 0.75 + i * 0.52, i % 2 ? p.red : '#C23E24', p.ink); });
    },
    stairs: function (p) {
      return sky(p, { sx: 200 }) + hills(78, 12, p.mid) + P('M60 170L112 54h20l56 116Z', '#BDB3A0') + rep(17, function (i) { var y = 60 + i * 6.4, u = (y - 54) / 116; return S('M' + n(112 - 52 * u) + ' ' + n(y) + 'H' + n(132 + 56 * u), '#857B6B', 1.3); }) + P('M0 170V84q46-10 74 20l-14 66ZM240 170V76q-46 0-70 32l18 62Z', p.near) +
        pine(30, 112, 1.6, p.dark) + pine(178, 104, 1.5, p.dark) + G(pine(204, 130, 2, p.dark) + pine(228, 142, 2.2, p.dark) + pine(20, 146, 2.2, p.dark), '') + G(R(-20, -16, 40, 16, p.wall) + R(-20, -16, 40, 2, p.red) + rep(4, function (i) { return R(-19 + i * 12, -16, 3, 16, p.red); }) + roof(0, -14, 62, 15, p.ink, 6), 'translate(122 56)') + person(114, 108, 1, p.red) + person(136, 134, 1.4, '#28457F') + rep(3, function (i) { return lantern(68 - i * 13, 122 + i * 13, 0.9 + i * 0.12, p, p.wall); });
    },
    castle: function (p) {
      return sky(p, { sx: 38 }) + hills(104, 6, p.mid) + P('M68 134q12-18 14-32h78q2 14 14 32Z', '#8C8F8C') + rep(14, function (i) { return S('M' + n(rr(80, 150)) + ' ' + n(rr(106, 130)) + 'h' + n(rr(5, 11)), '#6B6E6C', 1); }) +
        G(rep(4, function (i) { var w = 74 - i * 15, y = -i * 19; return R(-w / 2 + 4, y - 14, w - 8, 14, p.wall) + rep(4 - i, function (j) { return R(-w / 2 + 11 + j * (w - 18) / (4 - i), y - 10, 5, 6, p.ink); }) + roof(0, y - 12, w + 12, 9, p.ink, 4) + (i < 3 ? P('M' + n(-8 + (i % 2) * 2) + ' ' + (y - 13) + 'l8-9 8 9Z', p.wall) + S('M-10 ' + (y - 12) + 'l10-11 10 11', p.ink, 2) : ''); }) + S('M-9-79q-3-3-2-6M9-79q3-3 2-6', '#E9C15A', 2), 'translate(121 103)') +
        sea(134, p, 6) + rep(9, function (i) { return puff(i * 30 + rr(-6, 6), 132 + rr(-3, 3), rr(0.9, 1.4), i % 3 ? '#F4AEBD' : '#FAD3DA'); });
    },
    temple: function (p) {
      return sky(p, { sx: 200 }) + hills(92, 7, p.far) + G(rep(5, function (i) { var w = 40 - i * 5; return roof(0, -6 - i * 14, w, 6, p.ink) + R(-w * 0.26, -6 - i * 14, w * 0.52, 9, p.red); }) + S('M0-66v-15', '#E9C15A', 1.6), 'translate(34 116)') + P('M0 118h240v52H0Z', '#CBBBA0') +
        G(R(-58, -36, 116, 36, p.red) + rep(6, function (i) { return R(-58 + i * 22, -36, 5, 36, '#A33019'); }) + R(-24, -28, 48, 28, p.ink) + roof(0, -34, 158, 24, p.ink, 9) + R(-48, -61, 96, 4, '#E9C15A') + roof(0, -56, 104, 16, p.ink, 5), 'translate(142 120)') + lantern(142, 100, 2.1, p) + rep(5, function (i) { return person(96 + i * 24, 138 + (i % 2) * 10, 1.35, ['#28457F', p.wall, p.red, p.near, p.wall][i]); }) + G(P('M-12 0l2-9h20l2 9Z', '#6B6E6C') + steam(0, -9, 0.8, p), 'translate(66 146)');
    },
    lanes: function (p) {
      return sky(p, { sx: 120, sy: 36, noCloud: 1 }) + P('M0 0l86 48v78L0 170ZM240 0l-86 48v78l86 44Z', p.wood) + P('M0 0l86 48v8L0 30ZM240 0l-86 48v8l86-26Z', p.ink) + P('M0 74l86 8v6L0 92ZM240 74l-86 8v6l86 4Z', p.ink) + P('M86 126h68l86 44H0Z', p === PAL.e ? '#4A4370' : '#B9AE9B') +
        rep(4, function (i) { var a = 4 + i * 20, h = 44 - i * 7; return P('M' + a + ' ' + n(98 - i * 2) + 'h' + (14 - i * 1.6) + 'v' + n(h) + 'h' + (-14 + i * 1.6) + 'Z', p.lit, 'opacity=".9"') + P('M' + (236 - a) + ' ' + n(98 - i * 2) + 'h' + (-14 + i * 1.6) + 'v' + n(h) + 'h' + (14 - i * 1.6) + 'Z', p.lit, 'opacity=".9"') + rep(3, function (j) { return S('M' + n(a + 3 + j * 3.6) + ' ' + n(98 - i * 2) + 'v' + n(h) + 'M' + n(236 - a - 3 - j * 3.6) + ' ' + n(98 - i * 2) + 'v' + n(h), p.wood, 0.9); }); }) +
        rep(4, function (i) { return lantern(14 + i * 20, 62 + i * 5, 1.5 - i * 0.24, p) + lantern(226 - i * 20, 62 + i * 5, 1.5 - i * 0.24, p); }) + person(112, 142, 1.6, p.red, '#E8B04A') + person(136, 134, 1.2, p.wall) + S('M96 140h48M84 152h72', p.lit, 1.6, 'opacity=".35"');
    },
    garden: function (p) {
      return sky(p, { sx: 60 }) + hills(76, 8, p.far) + rep(9, function (i) { return puff(i * 30, 88 + rr(-6, 4), rr(1.2, 1.9), [p.near, p.mid, '#E58FA3'][i % 3]); }) + R(0, 96, W, 64, '#9CC26B') + P('M20 170q-10-36 40-48t120-8 60 56Z', 'url(#w)') + S('M96 122q32-30 66 0', p.red, 6) + S('M94 114q34-30 70 0', p.red, 2.2) + rep(6, function (i) { var u = i / 5, x = 96 + 66 * u, y = 122 - 60 * u * (1 - u); return S('M' + n(x) + ' ' + n(y) + 'v-9', p.red, 2); }) +
        S('M206 146q-10-22-2-40t-20-34', p.wood, 6) + rep(5, function (i) { return O([188, 166, 210, 224, 194][i], [66, 78, 84, 102, 100][i], 24, 7, i % 2 ? p.near : p.dark); }) + G(R(-3, -12, 6, 12, '#8C8F8C') + R(-8, -15, 16, 4, '#8C8F8C') + R(-5, -22, 10, 7, p.lit) + P('M-12-22h24l-7-7h-10Z', '#6B6E6C') + O(0, 1, 10, 2.4, '#6B6E6C'), 'translate(44 142)') + rep(3, function (i) { return G(P('M-7 0q7-5 13 0l5-3v6l-5-3q-6 5-13 0Z', i % 2 ? '#fff' : p.red), 'translate(' + (96 + i * 26) + ' ' + (142 + (i % 2) * 7) + ')'); });
    },
    farmhouse: function (p) {
      function house(x, y, k) { return G(P('M-24 0v-12h48v12Z', p.wall) + rep(4, function (i) { return R(-22 + i * 12, -12, 2, 12, p.wood); }) + R(-6, -9, 10, 9, p.ink) + P('M0-58l33 48h-66Z', '#8A6A48') + P('M0-58l33 48h-13L0-46-20-10h-13Z', '#6A4D35') + R(-6, -27, 12, 8, p.lit) + S('M0-27v8M-6-23h12', p.wood, 1), 'translate(' + x + ' ' + y + ') scale(' + k + ')'); }
      return sky(p) + ridge(80, 48, p.far, '#fff') + pines(94, 1.2, p.near, 11) + R(0, 94, W, 66, '#A9C96B') + house(176, 110, 0.75) + house(118, 116, 0.9) + house(58, 132, 1.3) + rep(5, function (i) { return S('M' + (110 + i * 6) + ' ' + (134 + i * 6) + 'H240', p.near, 1.4, 'stroke-dasharray="2 4"'); }) + puff(214, 122, 1.1, p.mid) + person(118, 146, 1.2, p.red, '#E8B04A');
    },
    canal: function (p) {
      return sky(p, { sx: 120, sy: 34 }) + P('M0 42l60 20v56L0 134ZM240 38l-60 22v58l60 18Z', p === PAL.e ? '#8A4A44' : p.wall) + P('M0 34l62 24v6L0 44ZM240 30l-62 26v6l62-22Z', p.ink) + G(R(-26, -34, 22, 34, p.wall) + roof(-15, -32, 32, 10, p.ink) + R(2, -28, 26, 28, p === PAL.e ? '#73403F' : '#E9D9BC') + roof(15, -26, 36, 10, p.ink), 'translate(120 100)') +
        windows(4, 60, 50, 44, 3, 2, p.lit, 0.95) + windows(186, 60, 50, 44, 3, 2, p.lit, 0.95) + P('M60 118l22-18h76l22 18 60 52H0Z', 'url(#w)') + P('M0 134l60-16 24-18h8L58 126 0 160ZM240 136l-60-18-24-18h-8l34 26 58 34Z', '#A39A88') +
        rep(4, function (i) { return S('M' + (20 + i * 18) + ' ' + (138 - i * 9) + 'v' + (-24 + i * 3), p.ink, 1.8) + lantern(20 + i * 18, 112 - i * 6, 0.85 - i * 0.1, p, p.lit); }) + G(P('M-22 0h44l-7 8h-30Z', p.wood) + person(-6, 1, 1, '#28457F') + person(6, 1, 1, p.red) + S('M16 2l8-26', p.wood, 1.6), 'translate(124 140)') + rep(9, function (i) { return S('M' + n(214 + rr(-22, 22)) + ' ' + n(rr(30, 50)) + 'q-4 18 0 ' + n(rr(30, 52)), '#7DB35A', 1.6); });
    },
    starfort: function (p) {
      var d = '', e = '', i; for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 48 : 92, q = i % 2 ? 36 : 76; d += (i ? 'L' : 'M') + n(120 + Math.cos(a) * r) + ' ' + n(98 + Math.sin(a) * r * 0.56); e += (i ? 'L' : 'M') + n(120 + Math.cos(a) * q) + ' ' + n(97 + Math.sin(a) * q * 0.56); }
      return R(0, 0, W, H, '#B9CFA2') + R(0, 0, W, 34, 'url(#w)') + ridge(34, 16, p.far) + rep(80, function () { return R(rr(0, 236), rr(38, 154), rr(3, 7), rr(3, 6), ['#EDE6D6', '#D9CDB8', '#C77F63', '#9FB58A'][Math.floor(rnd() * 4)]); }) + P(d + 'Z', p.deep, 'stroke="#E7DDC6" stroke-width="5" stroke-linejoin="round"') + P(e + 'Z', p.near) + P(e + 'Z', 'none', 'stroke="#8DBF5F" stroke-width="3" stroke-linejoin="round"') +
        rep(26, function () { var a = rr(0, 6.3), r = rr(20, 44); return C(120 + Math.cos(a) * r, 97 + Math.sin(a) * r * 0.55, rr(2.6, 4.4), rnd() > 0.35 ? '#F4AEBD' : '#FAD3DA'); }) + G(R(-13, -8, 26, 8, p.wall) + roof(0, -6, 34, 8, p.ink) + R(-3, -19, 6, 6, p.red), 'translate(120 102)');
    },
    float: function (p) {
      return sky(p, { noSun: 1, noCloud: 1 }) + rep(7, function (i) { return R(i * 36 - 4, 40 + (i % 3) * 9, 32, 100, p.near) + windows(i * 36 - 2, 46 + (i % 3) * 9, 28, 60, 4, 5, p.lit, 0.4); }) + O(120, 84, 112, 62, 'url(#g)') + R(48, 122, 144, 13, p.ink) + R(48, 122, 144, 3, '#E9C15A') +
        P('M62 122q-14-40 20-58-6-24 22-30 18-12 40 2 26 0 24 28 26 22 12 58Z', '#F6E3B8') + P('M86 122q-16-26 10-44l14 10 26-2 14-8q24 16 10 44Z', '#2C6DB5') + P('M96 78l14 10-6 34H86q-12-24 10-44ZM150 78q24 16 10 44h-16l-8-36Z', p.red) + P('M100 46q22-14 40 2l-2 24q-18 14-36 0Z', '#FFF3DC') + P('M94 50q0-26 26-26t27 26l-8 2-19-8-18 8Z', p.ink) + S('M104 55l11 4M136 55l-11 4', p.ink, 3) + C(111, 62, 2, p.ink) + C(129, 62, 2, p.ink) + S('M112 72q8 4 16 0', p.red, 2.6) + S('M166 40q20 24 4 82', '#E9C15A', 5) + S('M70 92q-12-8-20 4', '#3E8E4E', 6) +
        rep(11, function (i) { return person(18 + i * 21, 152 + (i % 2) * 3, 1.5, [p.wall, p.red, '#2C6DB5'][i % 3], i % 4 === 1 ? '#F4AEBD' : 0); });
    },
    onsen: function (p) {
      return sky(p, { sx: 192, sy: 28 }) + ridge(80, 44, p.far, seedN % 2 ? '#fff' : 0) + hills(92, 6, p.mid) + pines(100, 1.3, p.near, 9) + P('M0 170v-70q60-10 120-4t120-2v76Z', p.dark) + O(120, 132, 98, 29, '#59646B') + O(120, 130, 88, 23, ['#8ECFD0', '#C98E4E', '#D9E9E6', '#7FC3B4'][seedN % 4]) +
        rep(13, function (i) { var a = i * Math.PI * 2 / 13; return O(120 + Math.cos(a) * 97, 131 + Math.sin(a) * 28, rr(11, 17), rr(7, 10), i % 2 ? '#7C878C' : '#667178'); }) + G(O(0, 0, 7, 3, '#F0C5A2') + C(0, -7, 5, '#F0C5A2') + P('M-5.4-8q0-6 5.4-6t5.4 6Z', p.ink) + R(-5, -15, 10, 3, '#fff', 'rx="1.5"'), 'translate(92 130)') + G(O(0, 0, 7, 3, '#E9B48E') + C(0, -7, 5, '#E9B48E') + P('M-5.4-8q0-6 5.4-6t5.4 6Z', '#6F4426') + R(-5, -15, 10, 3, p.red, 'rx="1.5"'), 'translate(146 124)') + steam(106, 100, 1.5, p) + steam(168, 106, 1.1, p) + steam(60, 108, 1, p) + lantern(24, 96, 1.2, p, p.lit);
    },
    ryokan: function (p) {
      return sky(p, { sx: 30 }) + ridge(80, 46, p.far) + pines(96, 1.5, p.dark, 8) + G(rep(3, function (i) { var w = 142 - i * 32, y = -i * 28; return R(-w / 2, y - 24, w, 24, p.wood) + rep(Math.floor(w / 15), function (j) { return R(-w / 2 + 4 + j * 15, y - 18, 10.5, 13, p.lit) + S('M' + n(-w / 2 + 9.2 + j * 15) + ' ' + (y - 18) + 'v13', p.wood, 0.9); }) + S('M' + (-w / 2 - 3) + ' ' + (y - 3) + 'h' + (w + 6), p.ink, 1.6) + roof(0, y - 21, w + 26, 11, p.ink, 5); }) + R(-9, -89, 18, 9, p.wall) + roof(0, -87, 32, 9, p.ink, 4) + R(-22, -19, 44, 19, p.ink) + R(-20, -19, 40, 10, '#28457F') + C(0, -14, 3.6, p.wall), 'translate(120 128)') +
        R(0, 128, W, 32, p === PAL.e ? '#413A66' : '#C6B697') + rep(3, function (i) { return lantern(34 + i * 12, 102 - i, 1, p) + lantern(184 + i * 12, 100 + i, 1, p); }) + person(84, 150, 1.5, '#E6EDF2', p.red) + person(154, 146, 1.4, '#F4AEBD') + steam(196, 74, 1.1, p) + S('M60 136h120M50 146h140', p.lit, 1.5, 'opacity=".3"');
    },
    sandbath: function (p) {
      return sky(p, { sx: 60 }) + hills(74, 4, p.far) + sea(76, p, 10) + P('M0 100q60-10 240 2v68H0Z', '#C9A878') + P('M0 100q60-10 240 2v5Q60 96 0 106Z', '#fff', 'opacity=".7"') + rep(4, function (i) { var x = 34 + i * 56, y = 134 + (i % 2) * 7; return O(x, y, 21, 9, '#8E6F4C') + O(x, y - 3, 19, 7, '#A98660') + G(C(0, 0, 5.6, '#EFC39E') + R(-6, -6.4, 12, 4.4, '#fff', 'rx="2"') + S('M-2.6 1h1.8M1 1h1.8M-1.4 3.4h3', p.ink, 0.8), 'translate(' + (x - 1) + ' ' + (y - 11) + ')') + steam(x + 9, y - 14, 0.65, p, 2); }) +
        rep(3, function (i) { return P('M' + (22 + i * 80) + ' 100l18-28 18 28Z', [p.red, p.wall, '#28457F'][i]) + S('M' + (40 + i * 80) + ' 72v34', p.wood, 1.6); });
    },
    crossing: function (p) {
      return sky(p, { noSun: 1, noCloud: 1 }) + rep(6, function (i) { var w = 42, x = i * 41 - 4, h = [92, 74, 58, 62, 80, 96][i]; return R(x, 104 - h, w, h, [p.near, '#40305E', p.mid][i % 3]) + windows(x + 3, 108 - h, w - 6, h - 12, 5, 7, p.lit, 0.5) + (i % 2 ? '' : R(x + 5, 112 - h, w - 12, 22, ['#E9486E', '#2FB3C4', '#F1B63C'][i / 2 % 3]) + C(x + 20, 123 - h, 6, '#fff', 'opacity=".9"')); }) +
        P('M0 100h240v70H0Z', '#2A2B47') + rep(9, function (i) { return P('M' + (i * 28 - 4) + ' 118h14l-8 13h-15Z', '#F2EDE4'); }) + rep(6, function (i) { return P('M' + (92 + i * 11) + ' 104h7l' + n(-10 + i * 4) + ' 60h-14Z', '#F2EDE4', 'opacity=".85"'); }) + rep(22, function (i) { var y = rr(112, 156); return person(rr(6, 234), y, 0.8 + (y - 100) / 60, [p.red, '#2FB3C4', p.wall, '#F1B63C', '#8E7CC3'][i % 5], i % 5 === 0 ? ['#fff', p.red, '#7FC3B4'][i % 3] : 0); });
    },
    neon: function (p) {
      var night = p === PAL.e, c = ['#E9486E', '#2FB3C4', '#F1B63C', '#8E5BD0', '#F47B3C'];
      return sky(p, { noSun: 1 }) + rep(5, function (i) { var x = i * 48 - 2, h = [98, 82, 106, 88, 100][i]; return R(x, 122 - h, 47, h, night ? [p.near, '#40305E'][i % 2] : ['#E4DAC8', '#C9D6D4'][i % 2]) + rep(3, function (j) { return R(x + 5, 128 - h + j * 26, 37, 20, c[(i + j * 2) % 5], 'rx="2"') + [C(x + 24, 138 - h + j * 26, 6.5, '#fff', 'opacity=".92"'), S('M' + (x + 11) + ' ' + (135 - h + j * 26) + 'h25m-25 6h17', '#fff', 2.6), P('M' + (x + 16) + ' ' + (145 - h + j * 26) + 'l8-14 8 14Z', '#fff', 'opacity=".92"')][(i + j) % 3]; }); }) +
        R(0, 120, W, 40, night ? '#232E61' : '#9AA6A8') + (night ? rep(16, function (i) { return R(rr(0, 220), rr(124, 156), rr(12, 34), 2.4, c[i % 5], 'opacity=".6" rx="1"'); }) : rep(5, function (i) { return R(i * 52, 138, 28, 4, '#fff', 'opacity=".7"'); })) + R(0, 116, W, 5, p.ink) + rep(7, function (i) { return person(14 + i * 35, 118 + (night ? 0 : 26), 1.35, [p.red, p.wall, '#2FB3C4'][i % 3]); });
    },
    tower: function (p) {
      return sky(p, { sx: 196, sy: 30 }) + rep(9, function (i) { var h = rr(22, 54); return R(i * 28 - 6, 128 - h, 25, h, i % 2 ? p.near : p.mid) + windows(i * 28 - 4, 131 - h, 21, h - 6, 4, 4, p.lit, 0.45); }) + O(118, 80, 64, 84, 'url(#g)', 'opacity=".6"') +
        S('M88 140Q112 96 116 34M148 140Q124 96 120 34', p.red, 5) + S('M94 126l42-18M142 126l-42-18M103 104l30-18M133 104l-30-18M110 82l16-14M126 82l-16-14M112 62l12-10M124 62l-12-10', p.red, 2) + R(101, 88, 34, 9, '#fff') + R(102, 90, 32, 3, p.lit) + R(111, 50, 14, 6, '#fff') + S('M118 34V8', p.red, 2.6) + S('M118 26v-7', '#fff', 2.6) + hills(142, 4, p.dark) + pines(152, 1.1, p.dark, 8) + rep(6, function (i) { return C(20 + i * 40, 150, 2, p.lit); });
    },
    nightview: function (p) {
      return sky(p, { sx: 60, sy: 26 }) + hills(62, 7, p.far) + R(0, 66, W, 94, 'url(#w)') + P('M64 66q34 4 30 26t-44 68h140q-44-46-44-68t30-26Z', p.near) + rep(170, function () { var u = rnd(), y = 68 + u * u * 74, w = y < 92 ? 58 - (y - 66) * 1.2 : 26 + (y - 92) * 1.35; return C(120 + (rnd() - 0.5) * 2 * w * 0.86, y, rr(0.5, 1.5), ['#FFD27A', '#FFF0C9', '#F49A5A', '#A8E0E6'][Math.floor(rnd() * 4)]); }) +
        P('M0 170v-30q44-12 86 14l10 16ZM240 170v-36q-44-6-80 20l-8 16Z', p.dark) + S('M212 118q-34-22-70-34', p.ink, 1) + G(R(-9, 0, 18, 11, p.red, 'rx="2"') + windows(-8, 1, 16, 7, 3, 1, p.lit, 1) + S('M0 0v-7', p.ink, 1.4), 'translate(184 108)') + person(34, 146, 1.4, p.ink) + person(44, 148, 1.4, p.ink);
    },
    hillside: function (p) {
      return sky(p, { sx: 60 }) + hills(90, 4, p.far) + sea(92, p, 8) + P('M240 170H40q30-50 84-80T240 40Z', p.near) + rep(17, function (i) { var x = 92 + (i % 6) * 26 + rr(-4, 4), y = 146 - Math.floor(i / 6) * 28 - (i % 6) * 9 + rr(-3, 3); return R(x, y - 12, 20, 12, i % 3 ? p.wall : '#E9D0A8') + P('M' + n(x - 3) + ' ' + n(y - 12) + 'l6-7h14l6 7Z', i % 2 ? '#4C5C6B' : '#8E5B46') + R(x + 4, y - 9, 4, 4, p.deep) + R(x + 12, y - 9, 4, 4, p.deep); }) + S('M70 160q20-18 16-34t26-30', '#D8CDB6', 6) +
        G(P('M-9 0q-3-13 6-16l-1-7 4 3h4l4-3v8q-1 4-5 6 5 4 3 9Z', p.ink) + S('M-8-1q-9 0-7-9', p.ink, 2.4), 'translate(38 156) scale(1.7)');
    },
    station: function (p) {
      return sky(p, { sx: 190 }) + R(0, 70, W, 100, '#8A9AA5') + P('M0 170V120L150 20h90v150Z', '#B9C4CA') + rep(13, function (i) { return P('M' + (14 + i * 12) + ' ' + (160 - i * 9.6) + 'h12v-9.6h200V170H' + (14 + i * 12) + 'Z', i % 2 ? '#D9DFE0' : '#C6CFD2'); }) + rep(9, function (i) { return S('M' + (i * 30) + ' 0L' + (i * 30 + 60) + ' 66', '#5B6B78', 1.6, 'opacity=".7"') + S('M' + (i * 30 + 60) + ' 0L' + (i * 30) + ' 66', '#5B6B78', 1.6, 'opacity=".7"'); }) +
        S('M20 150L170 30', p.ink, 3) + S('M20 158L176 34', p.red, 2.2) + rep(8, function (i) { return person(40 + i * 21, 137 - i * 14.6 + 6, 1, [p.red, '#28457F', p.wall, p.ink][i % 4]); });
    },
    tram: function (p) {
      return sky(p, { sx: 210 }) + hills(74, 9, p.mid) + rep(7, function (i) { var h = rr(28, 48); return R(i * 36 - 4, 118 - h, 32, h, [p.wall, '#E9D0A8', '#C9D6D4'][i % 3]) + P('M' + (i * 36 - 7) + ' ' + n(118 - h) + 'l6-8h26l6 8Z', '#5B6B78') + windows(i * 36, 122 - h, 24, h - 14, 3, 2, p.deep, 0.9); }) + R(0, 118, W, 42, '#9C978C') + S('M0 146h240M0 152h240', '#5C574E', 1.6) + S('M0 44h240', p.ink, 1) +
        G(R(-62, -54, 124, 46, '#F3E4BE', 'rx="6"') + R(-62, -28, 124, 20, '#2E8F6B') + R(-62, -8, 124, 5, p.ink) + rep(7, function (i) { return R(-57 + i * 16.6, -48, 13, 16, p.top, 'rx="1.5"') + (i % 2 ? person(-51 + i * 16.6, -31, 0.9, p.red) : ''); }) + R(-12, -48, 22, 40, '#E2D09F') + R(-9, -45, 7, 26, p.top) + R(1, -45, 7, 26, p.top) + R(-22, -62, 40, 8, p.ink, 'rx="2"') + C(-57, -16, 3, p.lit) + C(-36, -3, 6, p.ink) + C(36, -3, 6, p.ink) + S('M-4-62l10-14-16-12', p.ink, 1.6), 'translate(118 150)');
    },
    coasttrain: function (p) {
      return sky(p, { sx: 60 }) + sea(70, p, 14) + P('M170 72q30-24 70-26v30Z', p.far) + P('M0 124q90-16 240-8v54H0Z', p.near) + R(0, 126, W, 6, '#8C8577') + rep(26, function (i) { return R(i * 10, 132, 5, 4, p.wood); }) + S('M0 126h240', p.wall, 1.8) + G(rep(2, function (c) { var x = c * 92 - 96; return R(x, -40, 88, 36, '#F3E4BE', 'rx="4"') + R(x, -20, 88, 7, p.red) + R(x, -40, 88, 4, '#5B6B78', 'rx="2"') + rep(6, function (i) { return R(x + 6 + i * 13.6, -33, 10, 11, p.top, 'rx="1"'); }) + R(x + 4, -5, 80, 5, p.ink); }) + S('M-8-8h6', p.ink, 3), 'translate(128 126)') +
        S('M20 60V126M200 56V126', p.ink, 2) + S('M-4 66q100 14 204-6 30 4 50 0', p.ink, 0.8) + rep(14, function (i) { return puff(i * 18, 156 + rr(-4, 4), rr(0.8, 1.2), [p.dark, p.near, '#E8B04A'][i % 3]); }) + S('M120 46q5-5 8 0 4-5 8 0M146 36q5-5 8 0 4-5 8 0', p.ink, 1.4);
    },
    gallery: function (p) {
      return sky(p, { noSun: 1 }) + hills(88, 7, p.far) + pines(100, 0.9, p.near, 12) + R(0, 102, W, 58, '#A9C96B') + O(120, 112, 104, 13, '#E9EEEC') + R(16, 82, 208, 30, '#DDE9EA') + O(120, 82, 104, 11, '#fff') + rep(17, function (i) { return R(18 + i * 12.2, 88, 1.2, 28, '#fff'); }) + rep(6, function (i) { return person(44 + i * 30, 116, 1.05, [p.ink, p.red, '#28457F'][i % 3]); }) + R(78, 62, 40, 16, '#fff') + R(132, 56, 30, 22, '#fff') +
        G(R(-20, 2, 44, 5, '#8C8F8C') + P('M-14 2L-4-30 8 2Z', p.red) + C(12, -16, 10, '#28457F') + S('M-10-34q22-12 34 6', '#F1B63C', 4) + R(14, -7, 5, 9, '#fff'), 'translate(176 142)') + O(70, 146, 26, 6, p.water) + O(70, 145, 22, 4.4, '#CFF1F2');
    },
    market: function (p) {
      var g = ['#D9482B', '#E8A33A', '#6FA548', '#7E5BB0', '#F0DCA8', '#C2477F'];
      return sky(p, { noSun: 1 }) + rep(3, function (i) { var x = i * 82 - 4; return R(x, 62, 78, 98, [p.wood, '#6E4A34'][i % 2]) + rep(7, function (j) { return P('M' + (x + j * 11.2) + ' 38h11.2v24q-5.6 7-11.2 0Z', j % 2 ? '#fff' : [p.red, '#2E8F6B', '#28457F'][i]); }) + R(x, 34, 78, 5, p.ink) + R(x + 8, 74, 62, 26, p.lit, 'opacity=".9"') + person(x + 28, 104, 1.9, '#28457F') + person(x + 52, 104, 1.8, p.wall); }) +
        rep(3, function (i) { var x = i * 82; return R(x, 106, 72, 30, '#A87950') + rep(3, function (j) { return rep(8, function (k) { return C(x + 5 + j * 23 + (k % 4) * 5.2, 108 - Math.floor(k / 4) * 4, 3.2, g[(i * 2 + j) % 6]); }) + R(x + 3 + j * 23, 110, 20, 9, '#8A5F3C'); }); }) + R(0, 136, W, 24, '#B9AE9B') + rep(3, function (i) { return lantern(36 + i * 82, 80, 1.05, p); }) + person(74, 156, 2, p.red) + person(158, 158, 2.1, p.near);
    },
    stall: function (p) {
      return sky(p, { sx: 206 }) + rep(6, function (i) { var h = rr(40, 76); return R(i * 42, 118 - h, 38, h, p.mid, 'opacity=".8"') + windows(i * 42 + 2, 122 - h, 34, h - 10, 5, 4, p.lit, 0.4); }) + O(120, 84, 104, 58, 'url(#g)', 'opacity=".8"') + R(0, 122, W, 38, p === PAL.e ? '#38325E' : '#B9AE9B') + R(46, 52, 148, 74, '#5A3430') + R(52, 60, 136, 40, p.lit) + rep(4, function (i) { return R(64 + i * 32, 62, 20, 13, p.wall) + S('M' + (69 + i * 32) + ' 66h10m-10 4h6', p.ink, 1.3); }) +
        P('M36 54l14-20h140l14 20Z', p.red) + rep(6, function (i) { return P('M' + (40 + i * 27) + ' 54h25v11h-25Z', i % 2 ? p.wall : '#28457F'); }) + person(120, 102, 2.2, p.wall) + R(42, 98, 156, 8, '#C99A63') + R(46, 106, 148, 22, '#7A4A38') + rep(4, function (i) { return P('M' + (62 + i * 33) + ' 95h14l-3 5h-8Z', i % 2 ? p.red : p.wall) + steam(69 + i * 33, 93, 0.5, p, 1); }) + rep(4, function (i) { return person(66 + i * 36, 138, 2, ['#28457F', p.near, '#8E5B46', p.red][i]) + R(60 + i * 36, 136, 12, 3, '#C99A63') + S('M' + (66 + i * 36) + ' 139v12', p.ink, 1.6); }) + lantern(36, 74, 1.9, p) + lantern(204, 74, 1.9, p);
    },
    noodles: function (p) {
      return interior(p) + counter(p) + steam(120, 66, 1.7, p) + O(120, 142, 66, 6, '#000', 'opacity=".2"') + P('M54 84h132q-4 44-42 56H96Q58 128 54 84Z', p.red) + P('M54 84h132l-1 9H55Z', '#F2E6CC') + rep(7, function (i) { return S('M' + (62 + i * 17) + ' 100l5 5 5-5 5 5', '#F2E6CC', 1.7); }) + O(120, 84, 66, 14, '#F2E6CC') + O(120, 85, 60, 11, ['#D9963F', '#E8C98A', '#B9713A'][seedN % 3]) + rep(6, function (i) { return S('M' + (76 + i * 7) + ' ' + (82 + (i % 2) * 4) + 'q20-8 42 2t30-2', '#F8E6A8', 2.6); }) +
        O(92, 82, 13, 6, '#fff') + O(92, 82, 6, 3, '#F1A93B') + O(146, 80, 15, 6, '#C98468') + O(146, 80, 9, 3, '#EBC0A4') + rep(9, function () { return C(rr(108, 134), rr(78, 90), 1.7, '#5FA24C'); }) + P('M160 66h16v18l-18-2Z', '#22392F') + S('M150 96L212 40M158 100L220 48', '#7A4A2E', 3);
    },
    seabowl: function (p) {
      return interior(p) + counter(p) + O(120, 144, 64, 5, '#000', 'opacity=".2"') + P('M56 92h128q-6 38-40 50H96Q62 130 56 92Z', '#28457F') + S('M66 108q54 14 108 0M74 122q46 12 92 0', '#fff', 1.8, 'opacity=".8"') + O(120, 92, 64, 15, p.wall) + rep(5, function (i) { return G(P('M-14 4q2-11 15-10 12 0 13 8-14 8-28 2Z', ['#F08A5B', '#E25C4B', '#F3A07A'][i % 3]) + S('M-8 0q8-5 16 0M-6 4q7-3 14-1', '#fff', 1.1, 'opacity=".7"'), 'translate(' + (76 + i * 20) + ' ' + (86 - (i % 2) * 6) + ') rotate(' + (i * 12 - 24) + ')'); }) + rep(16, function () { return C(rr(130, 160), rr(90, 98), 2.5, '#F1592A') + ''; }) + P('M86 94q8-10 20-4l-4 10Z', '#F6D04D') + P('M160 74q14-8 18 4-10 8-18-4Z', '#5FA24C') + C(112, 96, 4, '#8BC26A') + S('M196 60L170 98M206 64L176 100', '#7A4A2E', 3);
    },
    sushi: function (p) {
      return interior(p) + counter(p, '#E2C79A') + R(26, 104, 188, 12, '#A87950', 'rx="2"') + R(36, 116, 12, 14, '#8A5F3C') + R(192, 116, 12, 14, '#8A5F3C') + rep(4, function (i) { var x = 54 + i * 44; return O(x, 98, 18, 7.5, '#fff') + P('M' + (x - 21) + ' 95q3-14 22-13 17 0 21 12-22 7-43 1Z', ['#E25C4B', '#F3A07A', '#F6D04D', '#F2EDE4'][i]) + S('M' + (x - 11) + ' 90q9-5 20-1M' + (x - 7) + ' 94q8-3 16-1', i === 3 ? p.red : '#fff', 1.4, 'opacity=".75"') + (i === 2 ? R(x - 3, 81, 7, 21, '#22392F') : ''); }) +
        G(P('M-16-20h32l-4 24h-24Z', '#4F7F6E') + O(0, -20, 16, 4.6, '#76A38C') + O(0, -20, 12.6, 3.2, '#A9C24F'), 'translate(204 100)') + steam(204, 74, 0.8, p) + person(120, 80, 3, p.wall) + R(108, 44, 24, 5, '#fff') + O(32, 132, 14, 4.6, p.ink) + S('M64 138h96', '#7A4A2E', 3);
    },
    plate: function (p) {
      var eel = p === PAL.e;
      return interior(p) + counter(p) + O(120, 128, 82, 16, '#000', 'opacity=".18"') + (eel ? R(48, 78, 144, 46, p.ink, 'rx="5"') + R(54, 82, 132, 36, '#F6EFE0', 'rx="3"') + rep(4, function (i) { return R(58 + i * 32, 84, 28, 32, '#8E4A22', 'rx="4"') + S('M' + (62 + i * 32) + ' 92h20m-20 8h20m-20 8h20', '#D98A3C', 2); }) : O(120, 120, 82, 17, '#F6EFE0') + O(120, 118, 70, 12, '#fff') + rep(5, function (i) { return G(R(-9, -26, 18, 30, '#C27B34', 'rx="7"') + R(-5, -22, 10, 22, '#F2D6B8', 'rx="4"') + R(-3, -19, 6, 14, '#E8AFA0', 'rx="3"'), 'translate(' + (84 + i * 17) + ' 116) rotate(14)'); }) + rep(9, function (i) { return S('M' + (162 + i * 2) + ' 118q6-16 ' + (i % 3 * 5) + '-24', '#A5CF6A', 2.4); })) +
        G(P('M-14-15h28l-5 17h-18Z', p.red) + O(0, -15, 14, 4, '#F2E6CC') + O(0, -15, 11, 2.6, '#B9713A'), 'translate(210 132)') + steam(210, 108, 0.8, p) + steam(118, 78, 1.2, p) + S('M60 146h112', '#7A4A2E', 3);
    },
    griddle: function (p) {
      return interior(p) + R(0, 112, W, 48, '#34363D') + R(0, 112, W, 4, '#6A6E78') + O(120, 122, 72, 16, '#24252B') + O(120, 110, 60, 16, '#8E5A2C') + O(120, 105, 60, 15, '#D79A4A') + S('M72 102q48 18 98-2M76 110q48 14 88-2M90 96q30 10 64-1', '#5A2417', 4.4) + S('M78 106q8-10 16 0t16 0 16 0 16 0 16-2', '#FFF6DC', 2) + rep(16, function () { return R(rr(80, 158), rr(94, 112), 5, 2, ['#5FA24C', '#E25C4B', '#F6D04D'][Math.floor(rnd() * 3)], 'rx="1"'); }) +
        G(P('M0 0l26-9v10l-24 6Z', '#C9CED3') + S('M26-5l30-14', '#7A4A2E', 5), 'translate(170 112)') + steam(120, 84, 1.7, p) + rep(5, function (i) { return P('M' + (30 + i * 46) + ' 160q-7-9 0-17 7 9 0 17Z', i % 2 ? '#F1B63C' : '#F47B3C'); });
    },
    grill: function (p) {
      return interior(p) + counter(p) + O(120, 146, 84, 7, '#000', 'opacity=".2"') + P('M38 104h164l-14 40H52Z', '#8C6A4F') + P('M38 104h164l-3 8H41Z', '#B08A68') + R(100, 126, 40, 8, p.ink, 'rx="3"') + O(120, 104, 82, 15, p.ink) + O(120, 105, 74, 11, '#5A2417') + rep(26, function () { return O(rr(58, 182), rr(98, 111), rr(4, 8), rr(2, 4), ['#F47B3C', '#F1B63C', '#B93A1E'][Math.floor(rnd() * 3)]); }) +
        rep(13, function (i) { return S('M' + (50 + i * 11.7) + ' 95v18', '#C9CED3', 1.3); }) + rep(5, function (i) { return G(P('M-14 3q-3-11 9-11t19 5q4 8-7 10t-21-4Z', ['#A9583A', '#8E4A2C'][i % 2]) + S('M-8-3l5 8M-1-5l5 9M6-4l4 7', '#5A2417', 1.7), 'translate(' + (66 + i * 27) + ' ' + (99 + (i % 2) * 6) + ')'); }) + G(P('M-14 0q14 8 28 0l-4 12h-20Z', p.wall) + O(0, 0, 14, 4, '#F6EFE0') + rep(3, function (i) { return C(-6 + i * 6, -2, 4, '#fff'); }), 'translate(216 132)') + steam(120, 78, 1.8, p) + steam(74, 84, 1, p) + S('M150 92L206 44M156 95L212 52', '#7A4A2E', 3);
    },
    crab: function (p) {
      function legs(s) { return rep(4, function (i) { return S('M' + (s * 26) + ' ' + (-6 + i * 5) + 'l' + (s * 24) + ' ' + (-14 + i * 6) + ' ' + (s * 14) + ' ' + (18 - i), '#C93A22', 5.4); }); }
      return interior(p) + counter(p) + P('M22 132l12-34h172l12 34Z', '#EAF4F5') + rep(34, function () { return P('M' + n(rr(32, 200)) + ' ' + n(rr(100, 126)) + 'l6-4 5 4-5 4Z', '#fff', 'stroke="#BFDDE2" stroke-width=".6"'); }) + G(legs(1) + legs(-1) + O(0, 0, 33, 21, '#E0502F') + O(0, -4, 27, 14, '#EC6B45') + rep(7, function (i) { return C(-18 + i * 6, -8 + (i % 2) * 6, 1.6, '#F9B79C'); }) + S('M-9-19v-7M9-19v-7', '#C93A22', 3) + C(-9, -28, 3, p.ink) + C(9, -28, 3, p.ink) + S('M-24-12q-22-14-14-34M24-12q22-14 14-34', '#C93A22', 6) + P('M-46-44q-6-20 12-22l-3 10 9 1q-2 14-18 11ZM46-44q6-20-12-22l3 10-9 1q2 14 18 11Z', '#E0502F'), 'translate(120 106)') + G(P('M0 0l22-5v14L0 6Z', '#F6D04D') + O(4, 3, 4, 5, '#FBE99A'), 'translate(182 118)');
    },
    tea: function (p) {
      return interior(p) + R(0, 116, W, 44, '#B9C48A') + rep(9, function (i) { return S('M0 ' + (120 + i * 5) + 'h240', '#9AA86A', 1); }) + S('M0 138h240', '#33524A', 5) + O(112, 140, 52, 6, '#000', 'opacity=".2"') + P('M64 82h96q-2 40-28 54H92Q66 122 64 82Z', '#3B4A52') + P('M64 82h96l-2 16q-20 12-40 2t-52 4Z', '#8E5B46') + O(112, 82, 48, 11, '#2B363C') + O(112, 83, 43, 8.6, '#8DBF3F') + rep(16, function () { return C(rr(80, 144), rr(79, 88), rr(0.8, 2), '#C9E07A'); }) +
        G(P('M-9 0l2-26h14l2 26Z', '#E9D0A8') + rep(5, function (i) { return S('M' + (-6 + i * 3) + ' 0v-17', '#B98F55', 0.9); }) + R(-6, -42, 12, 17, '#D9B87E', 'rx="3"'), 'translate(194 138)') + O(36, 138, 24, 5.6, p.wall) + C(28, 130, 7, '#F4AEBD') + C(42, 130, 7, '#fff') + C(35, 121, 7, '#A5CF6A') + steam(112, 68, 1.2, p);
    }
  };

  var cache = {}, vec = {}, queued = {}, line = [], working = false, tries = 0;
  STN.art = {
    motifs: Object.keys(M),
    svg: function (id) {
      var x = STN.stops[id], p = PAL['mae'[x.times[x.times.length - 1]]];
      rnd = seedOf(id); seedN = Math.floor(rnd() * 97);
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" preserveAspectRatio="xMidYMid slice" width="720" height="480">' + defs(p) + M[x.art](p) + '</svg>';
    },
    vector: function (id) { return vec[id] || (vec[id] = 'data:image/svg+xml,' + encodeURIComponent(STN.art.svg(id))); },
    url: function (id) { return cache[id] || STN.art.vector(id); },
    /* Draws a picture once into a bitmap and hands back its address. */
    raster: function (src, w, h, done) {
      var im = new Image(); im.onerror = function () { done(null); };
      im.onload = function () { try { var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); c.toBlob(function (b) { done(b ? URL.createObjectURL(b) : null); }, 'image/png'); } catch (e) { done(null); } }; im.src = src;
    },
    /* Prepares card bitmaps in the browser's spare time, so cards never wait for a redraw mid-flight. */
    warm: function (ids) {
      ids.forEach(function (id) { if (!cache[id] && !queued[id]) { queued[id] = 1; line.push(id); } }); if (working) return; working = true;
      (function next() {
        if (!line.length) { working = false; return; }
        if (!window.requestIdleCallback) return setTimeout(work, 60);
        requestIdleCallback(function (left) { if ((left.timeRemaining() < 7 && ++tries < 30) || STN.motion.moving()) setTimeout(next, 30); else { tries = 0; work(); } });
        function work() { var id = line.shift(); STN.art.raster(STN.art.vector(id), 540, 360, function (url) { if (url) cache[id] = url; next(); }); }
      })();
    }
  };

  /* Small line icons, drawn on a 24 px grid. */
  var I = {
    sun: '<circle cx="12" cy="12" r="4.6" fill="currentColor"/><path d="M12 2.5v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>',
    cloud: '<path d="M7 18.500a4 4 0 0 1-.3-8 5.500 5.500 0 0 1 10.500-1.200A4.600 4.600 0 0 1 17 18.500Z" fill="currentColor" stroke="none"/>',
    rain: '<path d="M7 13.500a3.600 3.600 0 0 1-.3-7.200A5.200 5.200 0 0 1 16.700 5.200 4.200 4.200 0 0 1 17 13.500Z" fill="currentColor" stroke="none"/><path d="M8 16.500l-1.300 4M12.500 16.500l-1.300 4M17 16.500l-1.300 4"/>',
    snow: '<path d="M12 2.500v19M3.800 7.200l16.400 9.600M20.200 7.200L3.800 16.800M9.500 3.800L12 6l2.500-2.200M9.500 20.200L12 18l2.500 2.200"/>',
    dawn: '<path d="M2.500 18.500h19M6.500 18.500a5.500 5.500 0 0 1 11 0" /><path d="M12 5v4M4.600 9.600l2.400 2M19.400 9.600l-2.400 2"/>',
    moon: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z" fill="currentColor"/>',
    bolt: '<path d="M13.500 2.500L5 13.500h5.500L9.500 21.500 19 9.800h-6Z" fill="currentColor" stroke="none"/>',
    coin: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="2.800"/>',
    leaf: '<path d="M4 20c0-9 5-15 16-16 0 11-6 16-13 15M4 20c3-5 6-8 10-10"/>',
    cup: '<path d="M6 7h12l-1.500 14h-9ZM5 7l1-3h12l1 3M7 13h10"/>',
    train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 17l-3 4M15 17l3 4M9 14h.01M15 14h.01"/>',
    book: '<path d="M4 5c3-1.500 6-1 8 1 2-2 5-2.500 8-1v14c-3-1.500-6-1-8 1-2-2-5-2.500-8-1ZM12 6v14"/>',
    sound: '<path d="M4 9.500v5h3.500l5 4v-13l-5 4ZM16 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>',
    mute: '<path d="M4 9.500v5h3.500l5 4v-13l-5 4ZM16 9.500l5 5M21 9.500l-5 5"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>',
    close: '<path d="M5 5l14 14M19 5L5 19"/>', check: '<path d="M4.500 12.500l5 5 10-11"/>',
    lantern: '<path d="M9 3h6M9 21h6M12 1v2"/><path d="M9 5h6c4 3.500 4 10.500 0 14H9c-4-3.500-4-10.500 0-14Z" fill="currentColor"/>', back: '<path d="M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3"/>',
    deal: '<path d="M4 12a8 8 0 0 1 14-5.300L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.300L4 15M4 20v-5h5"/>', album: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.500" cy="9.500" r="1.800"/><path d="M4 18l5.500-5 4 3.500 3-2.500L20 17"/>', day: '<rect x="3.500" y="5" width="17" height="15.500" rx="2"/><path d="M3.500 10h17M8 2.500v4M16 2.500v4"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="1.500"/><path d="M14 5v14M16.500 8.500h2v3h-2zM5.500 9.500h6M5.500 13h6"/>'
  };
  STN.icon = function (k, cls) { return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg>'; };
  STN.timeIcon = ['dawn', 'sun', 'moon'];
})();
