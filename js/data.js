/* Slow Train North: regions, kinds, seasons, stops and postcards.
   Places are real; every line of text is written for this game. */
(function () {
  var STN = (window.STN = window.STN || {});

  // South to north. The index is the region's position on the line.
  STN.regions = [
    { name: 'Kyushu', jp: '九州', color: '#D9482B', no: 'KY' },
    { name: 'Chugoku & Shikoku', short: 'Chugoku', jp: '中国四国', color: '#E08A1E', no: 'CS' },
    { name: 'Kansai', jp: '関西', color: '#B8447A', no: 'KS' },
    { name: 'Chubu', jp: '中部', color: '#6E56A8', no: 'CB' },
    { name: 'Kanto', jp: '関東', color: '#2F7FB8', no: 'KT' },
    { name: 'Tohoku', jp: '東北', color: '#2E8F6B', no: 'TH' },
    { name: 'Hokkaido', jp: '北海道', color: '#4FA7B5', no: 'HK' }
  ];

  // Darker versions that carry white text.
  ['#C23F22', '#9C5E06', '#A83A6D', '#6750A0', '#266F9F', '#23765A', '#22788A'].forEach(function (c, i) { STN.regions[i].deep = c; });

  STN.parts = { stops: 'Stops', time: 'Best times', weather: 'Weather', days: 'Good days', festivals: 'Festivals', energy: 'Too tired',
    stamps: 'Stamp book', regions: 'Regions visited', ends: 'South and north ends', postcards: 'Postcards', coins: 'Coins left' };

  STN.kinds = {
    F: { name: 'Food', jp: '食', color: '#D8452E', perk: 'Well fed', perkText: 'Gain 4 coins.' },
    N: { name: 'Nature', jp: '山', color: '#3E8E4E', perk: 'Clear skies', perkText: 'Choose one day. Its weather turns sunny.' },
    H: { name: 'Heritage', jp: '社', color: '#34509E', perk: 'Good fortune', perkText: 'See 3 more postcards and keep 1.' },
    M: { name: 'Modern', jp: '街', color: '#C2477F', perk: 'Reserved seat', perkText: 'Your next 2 stops cost nothing, wherever they are on the board.' },
    B: { name: 'Bath', jp: '湯', color: '#1F8C96', perk: 'Deep rest', perkText: 'Every day has 1 more energy.' }
  };
  STN.kindOrder = ['F', 'N', 'H', 'M', 'B'];

  STN.times = ['Morning', 'Afternoon', 'Evening'];
  STN.timesJp = ['朝', '昼', '夜'];
  STN.week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  STN.weekJp = ['月', '火', '水', '木', '金', '土', '日'];

  STN.weather = {
    sun: { name: 'Sunny', jp: '晴', text: 'Outdoor stops +1' },
    cloud: { name: 'Cloudy', jp: '曇', text: 'No effect' },
    rain: { name: 'Rain', jp: '雨', text: 'Outdoor stops −2, baths +1' },
    snow: { name: 'Snow', jp: '雪', text: 'Outdoor stops −1, baths +2' }
  };

  STN.seasons = {
    spring: {
      name: 'Spring', jp: '春', festival: 'Blossom festival', coins: 5, level: 'Gentle',
      odds: { sun: 0.5, cloud: 0.32, rain: 0.18, snow: 0 },
      text: 'Mostly fair weather and a fuller purse. Start here.'
    },
    summer: {
      name: 'Summer', jp: '夏', festival: 'Fireworks night', coins: 4, level: 'Hot',
      odds: { sun: 0.55, cloud: 0.15, rain: 0.3, snow: 0 },
      text: 'Outdoor stops in the afternoon cost 1 more energy.'
    },
    autumn: {
      name: 'Autumn', jp: '秋', festival: 'Harvest festival', coins: 4, level: 'Changeable',
      odds: { sun: 0.38, cloud: 0.34, rain: 0.28, snow: 0 },
      text: 'Nature stops at their best time score 1 more.'
    },
    winter: {
      name: 'Winter', jp: '冬', festival: 'Snow lantern night', coins: 4, level: 'Hard',
      odds: { sun: 0.25, cloud: 0.25, rain: 0, snow: 0.5 },
      text: 'Snowy days have 1 less energy, but baths are at their finest.'
    }
  };

  // id, name, town, region, kind, picture, points, energy, best times, outdoor, lon, lat, line
  var rows = [
    // Kyushu
    ['sakurajima', 'Sakurajima Lookout', 'Kagoshima', 0, 'N', 'volcano', 3, 2, 'm', 1, 130.65, 31.59, 'It smokes most days. The city sweeps up and carries on.'],
    ['kurobuta', 'Black Pork Lunch', 'Kagoshima', 0, 'F', 'plate', 2, 1, 'a', 0, 130.55, 31.58, 'A queue at eleven means the cutlets are good.'],
    ['ibusuki', 'Hot Sand Bath', 'Ibusuki', 0, 'B', 'sandbath', 2, -1, 'a', 0, 130.65, 31.23, 'Buried to the neck in warm sand, listening to the sea.'],
    ['kirishima', 'Kirishima Shrine', 'Kirishima', 0, 'H', 'gates', 3, 2, 'm', 1, 130.87, 31.86, 'Red halls under cedars older than the road.'],
    ['takachiho', 'Takachiho Gorge', 'Takachiho', 0, 'N', 'waterfall', 5, 3, 'm', 1, 131.31, 32.70, 'Row right up to the falls. You will get wet.'],
    ['kumamoto', 'Kumamoto Castle', 'Kumamoto', 0, 'H', 'castle', 3, 2, 'a', 1, 130.71, 32.81, 'Stone walls that curve up until they are sheer.'],
    ['aso', 'Aso Grasslands', 'Aso', 0, 'N', 'caldera', 4, 2, 'a', 1, 131.08, 32.88, 'Horses graze inside one of the widest calderas anywhere.'],
    ['beppu', 'Beppu Steam Baths', 'Beppu', 0, 'B', 'onsen', 1, -2, 'e', 0, 131.49, 33.28, 'The whole hillside seems to be coming to the boil.'],
    ['kinrin', 'Lake Kinrin Mist', 'Yufuin', 0, 'N', 'lake', 2, 1, 'm', 1, 131.37, 33.27, 'Warm springs, cold air, and ten minutes of fog.'],
    ['yatai', 'Riverside Stalls', 'Fukuoka', 0, 'F', 'stall', 3, 1, 'e', 1, 130.40, 33.59, 'Eight stools, one cook, and room for one more.'],
    ['inasa', 'Mount Inasa Lights', 'Nagasaki', 0, 'M', 'nightview', 3, 2, 'e', 1, 129.85, 32.75, 'The harbour lights climb the hills on three sides.'],
    ['nagatram', 'Nagasaki Tram', 'Nagasaki', 0, 'M', 'tram', 2, 1, 'ma', 0, 129.87, 32.77, 'Old cars from other cities, still earning their fare.'],

    // Chugoku and Shikoku
    ['miyajima', 'Gate in the Tide', 'Miyajima', 1, 'H', 'seagate', 4, 2, 'e', 1, 132.32, 34.30, 'Walk out at low water. Leave before it comes back.'],
    ['shimanami', 'Island Bridge Ride', 'Imabari', 1, 'N', 'bridge', 5, 3, 'm', 1, 133.02, 34.12, 'Seventy kilometres of cycling and six islands.'],
    ['naoshima', 'Art Island', 'Naoshima', 1, 'M', 'gallery', 3, 2, 'a', 0, 133.99, 34.46, 'A fishing island that swapped its smelter for galleries.'],
    ['dogo', 'Dogo Bathhouse', 'Matsuyama', 1, 'B', 'ryokan', 3, -1, 'e', 0, 132.79, 33.85, 'A wooden maze of a bathhouse with a drum on the roof.'],
    ['udon', 'Udon Crawl', 'Takamatsu', 1, 'F', 'noodles', 2, 1, 'm', 0, 134.05, 34.34, 'Carry your own bowl. Breakfast is over by two.'],
    ['okonomi', 'Layered Pancake', 'Hiroshima', 1, 'F', 'griddle', 2, 1, 'e', 0, 132.46, 34.39, 'Cabbage, noodles, egg, and a very steady hand.'],
    ['naruto', 'Naruto Whirlpools', 'Naruto', 1, 'N', 'whirlpool', 3, 2, 'a', 1, 134.65, 34.24, 'Check the tide table first. The sea is punctual.'],
    ['iya', 'Vine Bridge', 'Iya Valley', 1, 'N', 'ropebridge', 5, 3, 'a', 1, 133.84, 33.87, 'You can see the river between every plank.'],
    ['tottori', 'Tottori Dunes', 'Tottori', 1, 'N', 'dunes', 3, 2, 'm', 1, 134.23, 35.54, 'Fresh wind lines, no footprints, and then the sea.'],
    ['kurashiki', 'Willow Canal', 'Kurashiki', 1, 'H', 'canal', 2, 1, 'ma', 1, 133.77, 34.60, 'White storehouses, slow boats, slower ducks.'],
    ['onomichi', 'Hillside Lanes', 'Onomichi', 1, 'M', 'hillside', 2, 1, 'a', 1, 133.20, 34.41, 'Every staircase belongs to a different cat.'],
    ['kompira', 'The Long Stairs', 'Kotohira', 1, 'H', 'stairs', 5, 3, 'm', 1, 133.81, 34.18, 'Seven hundred and eighty-five steps to the main hall.'],

    // Kansai
    ['fushimi', 'Thousand Gates', 'Kyoto', 2, 'H', 'gates', 5, 3, 'm', 1, 135.77, 34.97, 'Go early, go up, and the crowd falls away.'],
    ['arashi', 'Bamboo Path', 'Kyoto', 2, 'N', 'bamboo', 2, 1, 'm', 1, 135.67, 35.02, 'It creaks like a ship when the wind gets in.'],
    ['nishiki', 'Nishiki Market', 'Kyoto', 2, 'F', 'market', 2, 1, 'a', 0, 135.76, 35.01, 'Five narrow blocks of pickles, skewers and knives.'],
    ['gion', 'Gion by Lantern', 'Kyoto', 2, 'H', 'lanes', 3, 1, 'e', 1, 135.78, 35.00, 'Wooden shutters, wet stones, quiet feet.'],
    ['nara', 'Deer Park', 'Nara', 2, 'N', 'deer', 3, 2, 'ma', 1, 135.84, 34.69, 'They bow for crackers. They do not wait for change.'],
    ['dotonbori', 'Canal Neon', 'Osaka', 2, 'M', 'neon', 3, 1, 'e', 1, 135.50, 34.67, 'Every sign is trying to be louder than the last.'],
    ['takoyaki', 'Octopus Dumplings', 'Osaka', 2, 'F', 'stall', 2, 0, 'ae', 1, 135.51, 34.66, 'Far too hot. Nobody has ever waited.'],
    ['himeji', 'White Heron Castle', 'Himeji', 2, 'H', 'castle', 4, 2, 'm', 1, 134.69, 34.84, 'Six floors of steep stairs, then the whole plain.'],
    ['kinosaki', 'Seven-Bath Stroll', 'Kinosaki', 2, 'B', 'ryokan', 3, -1, 'e', 0, 134.81, 35.63, 'Cotton robe, wooden sandals, and a pass for the baths.'],
    ['uji', 'Uji Tea House', 'Uji', 2, 'F', 'tea', 2, 0, 'a', 0, 135.81, 34.89, 'Whisked to a froth and gone in three sips.'],
    ['arima', 'Golden Spring', 'Arima', 2, 'B', 'onsen', 1, -2, 'a', 0, 135.25, 34.80, 'The water is the colour of rust, and so is the towel.'],
    ['kyotostn', 'Station Roof', 'Kyoto', 2, 'M', 'station', 2, 1, 'ae', 0, 135.76, 34.99, 'Escalator after escalator, all the way to the sky.'],

    // Chubu
    ['kamikochi', 'Kamikochi Walk', 'Matsumoto', 3, 'N', 'peaks', 5, 3, 'm', 1, 137.64, 36.25, 'A cold clear river with the Alps standing in it.'],
    ['shirakawa', 'Steep-Roof Village', 'Shirakawa-go', 3, 'H', 'farmhouse', 4, 2, 'a', 1, 136.91, 36.26, 'Thatch pitched like praying hands to shrug off snow.'],
    ['takayama', 'Morning Market', 'Takayama', 3, 'F', 'market', 2, 1, 'm', 1, 137.26, 36.14, 'Apples, miso, and advice about the weather.'],
    ['kenroku', 'Kenroku Garden', 'Kanazawa', 3, 'H', 'garden', 3, 1, 'm', 1, 136.66, 36.56, 'Ropes hold up the pines before the heavy snow.'],
    ['museum21', 'The Round Museum', 'Kanazawa', 3, 'M', 'gallery', 3, 1, 'a', 0, 136.66, 36.55, 'Stand at the bottom of a pool and stay dry.'],
    ['omicho', 'Harbour Rice Bowl', 'Kanazawa', 3, 'F', 'seabowl', 3, 1, 'a', 0, 136.65, 36.57, 'You cannot see the rice. That is the point.'],
    ['nakasendo', 'Old Post Road', 'Magome', 3, 'H', 'cedars', 5, 3, 'a', 1, 137.57, 35.53, 'Eight kilometres between inns. Ring the bells for bears.'],
    ['kawaguchi', 'Fuji Across the Lake', 'Kawaguchiko', 3, 'N', 'fuji', 4, 2, 'm', 1, 138.76, 35.51, 'It is shy. Get up early and do not mention it.'],
    ['monkeys', 'Bathing Monkeys', 'Yudanaka', 3, 'N', 'monkeys', 3, 2, 'a', 1, 138.46, 36.73, 'They found the hot spring first and they know it.'],
    ['shibu', 'Nine Wooden Baths', 'Shibu', 3, 'B', 'ryokan', 2, -1, 'e', 0, 138.43, 36.74, 'One big key opens all nine doors.'],
    ['hitsumabushi', 'Eel Three Ways', 'Nagoya', 3, 'F', 'plate', 3, 1, 'e', 0, 136.91, 35.17, 'Plain, then with leeks, then as soup. Then regret nothing.'],
    ['okuhida', 'Riverside Bath', 'Okuhida', 3, 'B', 'onsen', 1, -2, 'e', 1, 137.58, 36.24, 'Open to the river, the stars and the occasional leaf.'],

    // Kanto
    ['shibuya', 'The Big Crossing', 'Tokyo', 4, 'M', 'crossing', 3, 1, 'e', 1, 139.70, 35.66, 'Everyone goes at once and nobody collides.'],
    ['asakusa', 'Asakusa at Dawn', 'Tokyo', 4, 'H', 'temple', 3, 1, 'm', 1, 139.80, 35.71, 'The shutters are down and the incense is lit.'],
    ['tsukiji', 'Market Breakfast', 'Tokyo', 4, 'F', 'sushi', 3, 1, 'm', 0, 139.77, 35.67, 'Sushi at seven, and it is the right decision.'],
    ['tower', 'Red Tower Dusk', 'Tokyo', 4, 'M', 'tower', 3, 2, 'e', 0, 139.75, 35.66, 'Wait for the minute the lights come on.'],
    ['yakitori', 'Smoky Alley', 'Tokyo', 4, 'F', 'lanes', 2, 1, 'e', 0, 139.70, 35.69, 'Sit down, point at a skewer, breathe in.'],
    ['akiba', 'Arcade Afternoon', 'Tokyo', 4, 'M', 'neon', 2, 1, 'a', 0, 139.77, 35.70, 'Six floors of buttons. You had one coin left.'],
    ['nikko', 'Gilded Shrine', 'Nikko', 4, 'H', 'temple', 4, 2, 'a', 1, 139.60, 36.76, 'More carving than wall. Find the sleeping cat.'],
    ['kegon', 'Kegon Falls', 'Nikko', 4, 'N', 'waterfall', 3, 2, 'a', 1, 139.50, 36.74, 'Take the lift down. The noise gets there first.'],
    ['hakone', 'Valley Bath', 'Hakone', 4, 'B', 'onsen', 2, -1, 'e', 1, 139.03, 35.24, 'Up the switchback railway, straight into the water.'],
    ['kusatsu', 'Steaming Square', 'Kusatsu', 4, 'B', 'ryokan', 1, -2, 'ae', 0, 138.60, 36.62, 'Hot water runs down wooden chutes in the town square.'],
    ['enoden', 'Seaside Tram', 'Kamakura', 4, 'M', 'coasttrain', 3, 1, 'a', 0, 139.50, 35.31, 'Between the back gardens, then suddenly the sea.'],
    ['takao', 'Mount Takao', 'Hachioji', 4, 'N', 'cedars', 5, 3, 'm', 1, 139.24, 35.63, 'An hour from the city and on a clear day, Fuji.'],

    // Tohoku
    ['matsushima', 'Pine Islands', 'Matsushima', 5, 'N', 'islands', 3, 1, 'm', 1, 141.07, 38.37, 'Some two hundred islands, each with its own haircut.'],
    ['yamadera', 'Cliff Temple', 'Yamadera', 5, 'H', 'stairs', 5, 3, 'm', 1, 140.44, 38.31, 'A thousand steps through cedar, then nothing but air.'],
    ['ginzan', 'Gaslight Inns', 'Ginzan', 5, 'B', 'ryokan', 3, -1, 'e', 0, 140.53, 38.57, 'The lamps come on and everyone stops talking.'],
    ['nyuto', 'Milky Spring', 'Nyuto', 5, 'B', 'onsen', 1, -2, 'a', 1, 140.78, 39.80, 'Cloudy white water at the end of a forest road.'],
    ['wanko', 'Endless Soba', 'Morioka', 5, 'F', 'noodles', 2, 1, 'a', 0, 141.15, 39.70, 'They refill the bowl until you get the lid on.'],
    ['gyutan', 'Charcoal Tongue', 'Sendai', 5, 'F', 'grill', 2, 1, 'e', 0, 140.87, 38.26, 'Thick, smoky, and served with barley rice.'],
    ['nebuta', 'Lantern Giants', 'Aomori', 5, 'H', 'float', 3, 1, 'e', 0, 140.74, 40.83, 'Paper warriors the size of a house, lit from inside.'],
    ['oirase', 'Oirase Stream', 'Towada', 5, 'N', 'stream', 5, 3, 'm', 1, 140.98, 40.55, 'Fourteen kilometres of moss, falls and cold spray.'],
    ['hirosaki', 'Moat of Petals', 'Hirosaki', 5, 'H', 'castle', 3, 2, 'a', 1, 140.46, 40.61, 'A small castle with a very large number of cherry trees.'],
    ['kakunodate', 'Samurai Street', 'Kakunodate', 5, 'H', 'garden', 2, 1, 'ma', 1, 140.56, 39.60, 'Black fences, weeping cherries, long shadows.'],
    ['gono', 'Coast Line Local', 'Fukaura', 5, 'M', 'coasttrain', 4, 1, 'a', 0, 139.93, 40.65, 'The window is the attraction. Sit on the left.'],
    ['nokke', 'Build-a-Bowl Market', 'Aomori', 5, 'F', 'seabowl', 3, 1, 'm', 0, 140.73, 40.82, 'Swap paper tickets for scallops, one stall at a time.'],

    // Hokkaido
    ['hakoview', 'Harbour Night View', 'Hakodate', 6, 'M', 'nightview', 4, 2, 'e', 1, 140.70, 41.76, 'A city drawn in at the waist, with sea on both sides.'],
    ['hakomarket', 'Crab for Breakfast', 'Hakodate', 6, 'F', 'crab', 3, 1, 'm', 0, 140.73, 41.77, 'Choose carefully. It is choosing you too.'],
    ['otaru', 'Lamplit Canal', 'Otaru', 6, 'M', 'canal', 3, 1, 'e', 1, 141.00, 43.20, 'Brick warehouses, gas lamps, glass in every window.'],
    ['miso', 'Miso Ramen', 'Sapporo', 6, 'F', 'noodles', 2, 0, 'e', 0, 141.35, 43.05, 'Butter and corn, because it is cold and you walked.'],
    ['jingisukan', 'Lamb on the Dome', 'Sapporo', 6, 'F', 'grill', 2, 1, 'ae', 0, 141.37, 43.07, 'The pan is a small iron hill. The onions wait below.'],
    ['furano', 'Lavender Hills', 'Furano', 6, 'N', 'fields', 4, 2, 'a', 1, 142.42, 43.42, 'Purple to the tree line, and bees doing overtime.'],
    ['biei', 'The Blue Pond', 'Biei', 6, 'N', 'lake', 3, 1, 'm', 1, 142.61, 43.49, 'An accident of engineering, and an impossible colour.'],
    ['noboribetsu', 'Hell Valley Bath', 'Noboribetsu', 6, 'B', 'onsen', 2, -1, 'e', 0, 141.15, 42.49, 'It smells of eggs and does you nothing but good.'],
    ['abashiri', 'Drift Ice', 'Abashiri', 6, 'N', 'driftice', 5, 3, 'm', 1, 144.27, 44.02, 'The sea arrives in pieces and creaks all day.'],
    ['soya', 'The Northern Cape', 'Wakkanai', 6, 'N', 'cape', 5, 3, 'a', 1, 141.94, 45.52, 'The road stops here. So does the excuse to keep going.'],
    ['toya', 'Lakeside Bath', 'Toya', 6, 'B', 'onsen', 1, -2, 'ae', 1, 140.82, 42.57, 'A round lake, a round island, a round of nothing to do.'],
    ['goryokaku', 'Star Fort', 'Hakodate', 6, 'H', 'starfort', 3, 2, 'a', 1, 140.76, 41.80, 'Only a tower or a bird can see the shape of it.']
  ];
  var tm = { m: 0, a: 1, e: 2 };
  STN.stops = {};
  STN.stopIds = rows.map(function (r) {
    STN.stops[r[0]] = {
      id: r[0], name: r[1], town: r[2], region: r[3], kind: r[4], art: r[5], pts: r[6], energy: r[7],
      times: r[8].split('').map(function (t) { return tm[t]; }), outdoor: !!r[9], lon: r[10], lat: r[11], line: r[12]
    };
    return r[0];
  });

  /* Postcards: each check gets a summary of the itinerary and returns [progress, target]. */
  function count(list, f) { return list.filter(f).length; }
  function distinct(list, f) { var o = {}; list.forEach(function (x) { o[f(x)] = 1; }); return Object.keys(o).length; }
  STN.postcards = {
    gran: { to: 'Grandmother', pts: 8, text: '3 Heritage stops in the morning', check: function (t) { return [count(t.stops, function (s) { return s.kind === 'H' && s.slot === 0; }), 3]; } },
    chef: { to: 'Your friend the chef', pts: 8, text: 'Food stops in 4 different regions', check: function (t) { return [distinct(t.stops.filter(function (s) { return s.kind === 'F'; }), function (s) { return s.region; }), 4]; } },
    aunt: { to: 'An aunt who hates rushing', pts: 8, text: '2 days that stay in one region', check: function (t) { return [count(t.days, function (d) { return d.unhurried; }), 2]; } },
    hiker: { to: 'Your hiking partner', pts: 8, text: '3 stops that cost 3 energy', check: function (t) { return [count(t.stops, function (s) { return s.baseEnergy >= 3; }), 3]; } },
    owl: { to: 'The night owl next door', pts: 7, text: 'Modern stops on 3 evenings', check: function (t) { return [count(t.stops, function (s) { return s.kind === 'M' && s.slot === 2; }), 3]; } },
    rail: { to: 'Uncle with the train set', pts: 9, text: 'Never travel back south', check: function (t) { return [count(t.days, function (d) { return d.filled === 3; }) === 7 && t.stops.every(function (s, i) { return !i || s.region >= t.stops[i - 1].region; }) ? 1 : 0, 1]; } },
    sun: { to: 'A friend stuck in the office', pts: 7, text: '5 outdoor stops on sunny days', check: function (t) { return [count(t.stops, function (s) { return s.outdoor && s.weather === 'sun'; }), 5]; } },
    doctor: { to: 'Your doctor', pts: 6, text: 'No day over its energy', check: function (t) { return [count(t.days, function (d) { return d.filled === 3 && d.over === 0; }), 7]; } },
    soak: { to: 'Your old pen pal', pts: 7, text: 'End 3 days with a Bath', check: function (t) { return [count(t.stops, function (s) { return s.kind === 'B' && s.slot === 2; }), 3]; } },
    saver: { to: 'Your accountant', pts: 6, text: 'Come home with 8 coins', check: function (t) { return [t.coins, 8]; } },
    south: { to: 'The Kagoshima innkeeper', pts: 7, text: 'Spend all of Monday in Kyushu', check: function (t) { return [count(t.stops, function (s) { return s.day === 0 && s.region === 0; }), 3]; } },
    north: { to: 'The Wakkanai stationmaster', pts: 7, text: 'Spend all of Sunday in Hokkaido', check: function (t) { return [count(t.stops, function (s) { return s.day === 6 && s.region === 6; }), 3]; } },
    photo: { to: 'The camera club', pts: 8, text: '18 stops at their best time', check: function (t) { return [count(t.stops, function (s) { return s.onTime; }), 18]; } },
    collect: { to: 'Your little sister', pts: 8, text: '4 stops each of 4 kinds', check: function (t) { return [count(STN.kindOrder, function (k) { return count(t.stops, function (s) { return s.kind === k; }) >= 4; }), 4]; } },
    feast: { to: 'The lunch club', pts: 7, text: '3 Food stops in one day', check: function (t) { return [Math.max.apply(null, t.days.map(function (d) { return count(t.stops, function (s) { return s.day === d.index && s.kind === 'F'; }); })), 3]; } },
    party: { to: 'The friend who loves a crowd', pts: 8, text: 'Be there for all 3 festivals', check: function (t) { return [count(t.days, function (d) { return d.fest && d.fest.done; }), 3]; } },
    proud: { to: 'Someone who said you would tire', pts: 6, text: 'Take no konbini break', check: function (t) { return [t.breaksUsed === 0 ? count(t.days, function (d) { return d.filled === 3; }) : 0, 7]; } }
  };
})();
