/* Slow Train North: all sound is made on the spot with Web Audio. The tunes are original. */
(function () {
  var STN = (window.STN = window.STN || {});
  var ctx, out, sfx, mus, noiseBuf, rumble, timer, step = 0, on = { sound: true, music: true };
  try { on = Object.assign(on, JSON.parse(localStorage.getItem('stn.audio') || '{}')); } catch (e) { /* private mode */ }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    ctx = new A(); out = ctx.createDynamicsCompressor(); out.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.gain.value = on.sound ? 0.5 : 0; sfx.connect(out);
    mus = ctx.createGain(); mus.gain.value = on.music ? 0.2 : 0; mus.connect(out);
    var d = ctx.createDelay(1), f = ctx.createGain(); d.delayTime.value = 0.42; f.gain.value = 0.32; mus.connect(d); d.connect(f); f.connect(d); f.connect(out);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var b = noiseBuf.getChannelData(0); for (var i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
    return true;
  }
  function tone(freq, at, len, vol, type, dest, bend) {
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); if (bend) o.frequency.exponentialRampToValueAtTime(bend, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(dest || sfx); o.start(t); o.stop(t + len + 0.05);
  }
  function hiss(at, len, vol, freq, q, type) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at; s.buffer = noiseBuf; s.loop = true; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(g); g.connect(sfx); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05);
  }
  function pluck(freq, at, vol) { tone(freq, at, 1.5, vol, 'triangle', mus); tone(freq * 2.003, at, 0.6, vol * 0.35, 'sine', mus); tone(freq * 3.01, at, 0.18, vol * 0.2, 'square', mus); }

  var FX = {
    pick: function () { hiss(0, 0.06, 0.35, 3200, 0.8); tone(660, 0, 0.09, 0.12, 'triangle'); },
    slide: function () { hiss(0, 0.16, 0.22, 1900, 0.6); },
    place: function () { tone(170, 0, 0.16, 0.5, 'sine', sfx, 70); hiss(0, 0.05, 0.4, 900, 0.7); },
    stamp: function () { tone(130, 0, 0.22, 0.95, 'sine', sfx, 46); hiss(0, 0.08, 0.7, 480, 0.6); hiss(0.05, 0.12, 0.1, 2600, 0.5); },
    coin: function () { tone(1568, 0, 0.16, 0.16, 'square'); tone(2093, 0.06, 0.3, 0.16, 'triangle'); },
    flap: function () { for (var i = 0; i < 7; i++) hiss(i * 0.034, 0.022, 0.3, 1700 + i * 130, 2.5); },
    pass: function () { [0, 0.5].forEach(function (t, i) { hiss(t * 0.9, 0.8, i ? 0.3 : 0.4, i ? 420 : 700, 0.5); }); for (var i = 0; i < 7; i++) { hiss(0.12 + i * 0.13, 0.05, 0.26, 190, 1.2); } },
    spark: function () { hiss(0, 0.32, 0.26, 1500, 0.5); tone(92, 0, 0.3, 0.45, 'sine', sfx, 44); },
    drum: function () { [0, 0.2, 0.3, 0.52].forEach(function (t, i) { tone(i % 3 ? 150 : 104, t, 0.32, 0.75, 'sine', sfx, 52); hiss(t, 0.05, 0.3, 420, 0.7); }); },
    no: function () { tone(196, 0, 0.14, 0.2, 'square'); tone(165, 0.1, 0.2, 0.2, 'square'); },
    perk: function () { [587, 740, 880, 1175].forEach(function (f, i) { tone(f, i * 0.09, 0.55, 0.2, 'triangle'); }); },
    depart: function () { [784, 988, 880, 1175, 988, 1319, 1175, 1568].forEach(function (f, i) { tone(f, i * 0.19, 0.7, 0.2, 'sine'); tone(f / 2, i * 0.19, 0.6, 0.08, 'triangle'); }); },
    arrive: function () { tone(988, 0, 0.6, 0.18, 'sine'); tone(784, 0.24, 0.9, 0.18, 'sine'); },
    horn: function () { [311, 370].forEach(function (f) { tone(f, 0, 0.7, 0.16, 'sawtooth'); }); },
    finish: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * 0.14, 0.9, 0.2, 'triangle'); tone(f / 2, i * 0.14, 0.9, 0.1, 'sine'); }); }
  };
  // A slow plucked line that wanders over a pentatonic scale, never quite the same twice.
  var SCALE = [147, 165, 196, 220, 247, 294, 330, 392, 440, 494, 587], pos = 5;
  function tick() {
    if (!ctx || !on.music || document.hidden) return;
    var b = step++ % 16; pos = Math.max(0, Math.min(10, pos + Math.floor(Math.random() * 5) - 2));
    if (b === 0 || b === 8) pluck(SCALE[b ? 1 : 0] / 2 * 2, 0, 0.34);
    if (b % 2 === 0 ? Math.random() < 0.72 : Math.random() < 0.2) pluck(SCALE[pos], 0.01, 0.3);
    if (b === 12 && Math.random() < 0.5) { pluck(SCALE[Math.min(10, pos + 2)], 0.21, 0.2); }
  }
  STN.audio = {
    on: on,
    unlock: function () { if (init() && !timer) timer = setInterval(tick, 420); },
    play: function (k) { if (ctx && on.sound) FX[k](); },
    toggle: function (k) { on[k] = !on[k]; STN.audio.unlock(); if (ctx) (k === 'sound' ? sfx : mus).gain.setTargetAtTime(on[k] ? (k === 'sound' ? 0.5 : 0.2) : 0, ctx.currentTime, 0.05); try { localStorage.setItem('stn.audio', JSON.stringify(on)); } catch (e) { /* private mode */ } return on[k]; },
    rail: function (go) { // wheels over joints while the train is moving
      if (!ctx) return; clearInterval(rumble); rumble = 0;
      if (go) rumble = setInterval(function () { if (!on.sound || document.hidden) return; hiss(0, 0.05, 0.16, 210, 1.2); hiss(0.11, 0.05, 0.13, 180, 1.2); }, 560);
    }
  };
})();
