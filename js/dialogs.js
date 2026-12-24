/* Slow Train North: the travel album, the daily trip, the rules page and saved records. */
(function () {
  var STN = window.STN, icon = STN.icon;

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('stn.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { if (v === null) localStorage.removeItem('stn.' + k); else localStorage.setItem('stn.' + k, JSON.stringify(v)); } catch (e) { /* storage off: play on */ } }
  };
  STN.store = store;

  /* Dialog frame. A dialog with stay = true can only be left through its own buttons. */
  function dlg() { return document.getElementById('dlg'); }
  STN.open = function (html, stay) { var d = dlg(); d.innerHTML = html; d._stay = !!stay; if (!d.open) d.showModal(); var b = d.querySelector('.dbody'); if (b) b.scrollTop = 0; return d; };
  dlg().addEventListener('cancel', function (e) { if (this._stay) e.preventDefault(); });
  dlg().addEventListener('click', function (e) { if (e.target === this && !this._stay) this.close(); });

  /* The daily trip: the same cards for everyone on the same date, with the season taking turns. */
  STN.daily = {
    key: function (now) { var d = now || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); },
    make: function (key) {
      var p = key.split('-'), n = Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5), seed = Math.imul(n, 2654435761) >>> 1;
      return { key: key, season: Object.keys(STN.seasons)[n % 4], seed: seed };
    },
    best: function () { var r = store.get('daily', null); return r && r.key === STN.daily.key() ? r.score : 0; }
  };

  /* Album and records. */
  STN.album = {
    all: function () { var a = store.get('album', {}); return a && typeof a === 'object' ? a : {}; },
    size: function () { var a = STN.album.all(); return STN.stopIds.filter(function (id) { return a[id]; }).length; },
    has: function (id) { return !!STN.album.all()[id]; },
    add: function (ids) { var a = STN.album.all(), fresh = ids.filter(function (id) { return !a[id]; }); ids.forEach(function (id) { a[id] = (a[id] || 0) + 1; }); store.set('album', a); return fresh; },
    show: function () {
      var a = STN.album.all(), size = STN.album.size(), r = store.get('trips', { n: 0, sum: 0, top: 0 }), D = STN.dom;
      var d = STN.open('<div class="dbody"><h2>Travel album</h2><p>Every stop you visit on a finished trip goes in here. The missing ones are marked New on the departure board.</p><div class="nums"><div><b>' + size + ' of ' + STN.stopIds.length + '</b>stops visited</div><div><b>' + r.n + '</b>' + (r.n === 1 ? 'trip' : 'trips') + ' finished</div>' + (r.n ? '<div><b>' + r.top + '</b>best score</div><div><b>' + Math.round(r.sum / r.n) + '</b>average score</div>' : '') + '</div><div class="meter"><i style="width:' + size / STN.stopIds.length * 100 + '%"></i></div>' +
        STN.regions.map(function (R, i) {
          var ids = STN.stopIds.filter(function (id) { return STN.stops[id].region === i; }), got = ids.filter(function (id) { return a[id]; }).length;
          return '<section class="ab" style="--reg:' + R.deep + '"><h3><span>' + R.name + '</span><span>' + got + ' of ' + ids.length + '</span></h3><div class="g">' + ids.map(function (id) { var x = STN.stops[id]; return '<figure class="' + (a[id] ? '' : 'miss') + '"><img alt="" loading="lazy" src="' + STN.art.url(id) + '"><figcaption><b>' + x.name + '</b>' + (a[id] ? (a[id] === 1 ? 'Visited once' : 'Visited ' + a[id] + ' times') : 'Not visited yet') + '</figcaption></figure>'; }).join('') + '</div></section>';
        }).join('') + '</div><div class="dfoot"><button class="btn main" id="abOk">Close</button></div>');
      D.$('abOk').onclick = function () { d.close(); }; D.$('abOk').focus({ preventScroll: true });
    }
  };

  /* How to play. back is called instead of closing when the rules were opened from another dialog. */
  STN.rules = function (back) {
    var D = STN.dom, E = STN.engine, sec = function (h, b) { return '<section><h3>' + h + '</h3>' + b + '</section>'; }, row = function (a, b) { return '<tr><td>' + a + '</td><td>' + b + '</td></tr>'; };
    var kinds = STN.kindOrder.map(function (k) { var x = STN.kinds[k]; return '<li>' + D.seal(k) + '<div><b>' + x.name + ': ' + x.perk + '.</b> ' + x.perkText + '</div></li>'; }).join('');
    var d = STN.open('<div class="dbody"><h2>How to play</h2><p>Fill the mornings, afternoons and evenings of 7 days. When all 21 slots are full, the train leaves and your trip is scored.</p><div class="cols">' +
      sec('On your turn', '<p>Take one stop from the departure board and put it in any empty slot. The first stop is free. For any other, pay 1 coin onto each stop you skip. Coins on a stop go to whoever takes it, which is you.</p><p>Select a stop and every slot shows how your score would change. Point at a slot to see why.</p>') +
      sec('Other moves', '<table class="rt">' + row(icon('cup') + ' Konbini break, ' + E.BREAKS + ' per trip. Fill a slot with a rest: gain 3 coins and 1 energy. The first 2 stops leave the board.', 'Uses a turn') + row(icon('deal') + ' New board. Swap all 5 stops for new ones.', E.REDEAL + ' coins') + row(icon('swap') + ' Rebook. Move a placed stop, or swap two.', E.REBOOK + ' coins') + row(icon('back') + ' Take back your last move.', 'Free') + '</table>') +
      sec('Energy', '<p>Each day has 5 energy. Stops use it, and baths give some back. Trains use 1 for each region you cross. The night train between two days covers the first region for free. Each energy over the limit costs 3 points.</p>') +
      sec('Festivals', '<p>' + icon('lantern') + ' Three evenings have a festival somewhere in Japan. Spend that evening in that region for ' + E.FESTIVAL + ' points.</p>') +
      sec('Weather', '<p>Outdoor stops (' + icon('leaf') + ') score 1 more in sun, 2 less in rain and 1 less in snow. Baths score 1 more in rain and 2 more in snow.</p>') +
      sec('Stamps', '<p>The third stamp of each kind gives a one-time reward.</p><ul class="rules-list">' + kinds + '</ul>') +
      sec('Scoring', '<table class="rt">' + row('Each stop', 'its points') + row('Stop at its best time of day', '+2') + row('A full day in one region', '+4') + row('A day with 3 different kinds', '+2') + row('A festival evening', '+' + E.FESTIVAL) + row('3, 4, 5, 6 or 7 stamps of one kind', '3, 5, 8, 12 or 16') + row('Each region visited', '+2') + row('All 7 regions visited', '+4 more') + row('Start on Monday morning in Kyushu', '+3') + row('Finish in Hokkaido', '+3') + row('Every 3 coins left', '+1') + '</table>') +
      sec('Seasons', '<table class="rt">' + Object.keys(STN.seasons).map(function (k) { var s = STN.seasons[k]; return '<tr><td><b>' + s.name + '</b></td><td style="white-space:normal;font-weight:400;text-align:left">' + s.text + '</td></tr>'; }).join('') + '</table>') +
      sec('Keys', '<p>1 to 5 select a stop, the arrow keys move between slots, Enter places it, Z takes back a move and Esc clears the selection.</p>') +
      '</div></div><div class="dfoot"><button class="btn main" id="rOk">' + (back ? 'Back' : 'Close') + '</button></div>', !!back);
    D.$('rOk').onclick = function () { if (back) back(); else d.close(); }; D.$('rOk').focus({ preventScroll: true });
  };
})();
