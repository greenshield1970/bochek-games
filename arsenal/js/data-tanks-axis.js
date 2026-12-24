/* GDD 10 roster — Axis tanks (Germany, Japan): 16 vehicles. no = GDD roster number. */
(function (root) {
  'use strict';
  root.ArsenalTanksAxis = [
    {
      no: 1, id: 'panzer2', name: 'Panzer II', nation: 'germany', role: 'Light Tank', year: 1936, ch: 1,
      price: 120, time: 20, steel: 5, lineCost: 3500,
      spec: ['20 mm', '15 mm', '140 hp petrol', '~1,856'],
      art: { t: 'tank', len: 94, hh: 22, nose: 'slope', turret: { x: 0.44, w: 34, h: 16, shape: 'box' }, gun: { len: 48, cal: 3.4, brake: false }, wheels: 4, wr: 8.6, skirt: false },
      desc: 'Blitzkrieg scout of 1939–41'
    },
    {
      no: 4, id: 'panzer38t', name: 'Panzer 38(t)', nation: 'germany', role: 'Light Tank', year: 1939, ch: 1,
      price: 170, time: 28, steel: 6, lineCost: 4500,
      spec: ['37 mm', '25 mm', '125 hp petrol', '~1,414'],
      art: { t: 'tank', len: 100, hh: 23, nose: 'slope', turret: { x: 0.42, w: 34, h: 17, shape: 'box' }, gun: { len: 52, cal: 3.8, brake: false }, wheels: 4, wr: 9.6, skirt: false },
      desc: 'Czech design pressed into German service'
    },
    {
      no: 5, id: 'panzer3', name: 'Panzer III', nation: 'germany', role: 'Medium Tank', year: 1937, ch: 1,
      price: 220, time: 32, steel: 7, lineCost: 5500,
      spec: ['50 mm', '30 mm', '300 hp petrol', '~5,774'],
      art: { t: 'tank', len: 110, hh: 25, nose: 'slope', turret: { x: 0.44, w: 42, h: 19, shape: 'box' }, gun: { len: 60, cal: 4.4, brake: false }, wheels: 6, wr: 8.2, skirt: false },
      desc: 'Backbone of the early Panzer divisions'
    },
    {
      no: 8, id: 'hago', name: 'Type 95 Ha-Go', nation: 'japan', role: 'Light Tank', year: 1935, ch: 1,
      price: 380, time: 30, steel: 6, lineCost: 5000,
      spec: ['37 mm', '12 mm', '120 hp diesel', '~2,300'],
      art: { t: 'tank', len: 88, hh: 21, nose: 'round', tail: 'round', turret: { x: 0.42, w: 30, h: 15, shape: 'small' }, gun: { len: 44, cal: 3.6, brake: false }, wheels: 4, wr: 8.8, skirt: false },
      desc: 'Japan’s main light tank of the Pacific war'
    },
    {
      no: 14, id: 'panzer4', name: 'Panzer IV', nation: 'germany', role: 'Medium Tank', year: 1939, ch: 2,
      price: 960, time: 68, steel: 14, lineCost: 42000,
      spec: ['75 mm L/48', '80 mm', '300 hp petrol', '~8,553'],
      art: { t: 'tank', len: 116, hh: 27, nose: 'slope', turret: { x: 0.43, w: 46, h: 20, shape: 'box' }, gun: { len: 68, cal: 5.4, brake: true }, wheels: 8, wr: 7.2, skirt: true },
      desc: 'Germany’s true workhorse, 1939–45'
    },
    {
      no: 16, id: 'chiha', name: 'Type 97 Chi-Ha', nation: 'japan', role: 'Medium Tank', year: 1938, ch: 2,
      price: 1025, time: 50, steel: 11, lineCost: 28000,
      spec: ['57 mm', '25 mm', '170 hp diesel', '~1,162'],
      art: { t: 'tank', len: 104, hh: 24, nose: 'slope', turret: { x: 0.40, w: 38, h: 17, shape: 'box' }, gun: { len: 50, cal: 4.6, brake: false }, wheels: 6, wr: 7.8, skirt: false },
      desc: 'Japan’s standard medium tank'
    },
    {
      no: 18, id: 'stug3', name: 'StuG III', nation: 'germany', role: 'Assault Gun', year: 1940, ch: 2,
      price: 1150, time: 70, steel: 15, lineCost: 40000,
      spec: ['75 mm L/48', '80 mm', '300 hp petrol', '~10,086'],
      art: { t: 'tank', len: 110, hh: 23, nose: 'slope', turret: { x: 0.46, w: 48, h: 17, shape: 'casemate' }, gun: { len: 70, cal: 5.6, brake: true }, wheels: 6, wr: 8.2, skirt: true },
      desc: 'Most-produced German armored vehicle'
    },
    {
      no: 21, id: 'tiger1', name: 'Tiger I', nation: 'germany', role: 'Heavy Tank', year: 1942, ch: 3,
      price: 3400, time: 240, steel: 30, lineCost: 220000,
      spec: ['88 mm KwK 36', '100 mm', '700 hp petrol', '1,347'],
      art: { t: 'tank', len: 132, hh: 30, nose: 'flat', turret: { x: 0.44, w: 50, h: 23, shape: 'long' }, gun: { len: 86, cal: 6.2, brake: true }, wheels: 8, wr: 9.5, skirt: false, interleaved: true, wideTracks: true },
      desc: 'The heavyweight every Allied crew feared'
    },
    {
      no: 22, id: 'panther', name: 'Panther', nation: 'germany', role: 'Medium Tank', year: 1943, ch: 3,
      price: 3700, time: 190, steel: 26, lineCost: 190000,
      spec: ['75 mm L/70', '80 mm sloped', '700 hp petrol', '~6,000'],
      art: { t: 'tank', len: 128, hh: 27, nose: 'slope', turret: { x: 0.42, w: 50, h: 21, shape: 'panther' }, gun: { len: 92, cal: 5.6, brake: true }, wheels: 8, wr: 9.6, skirt: false, interleaved: true, wideTracks: true },
      desc: 'Germany’s answer to the T-34, debuted at Kursk'
    },
    {
      no: 24, id: 'hetzer', name: 'Jagdpanzer 38 "Hetzer"', nation: 'germany', role: 'Tank Destroyer', year: 1944, ch: 3,
      price: 4500, time: 95, steel: 15, lineCost: 90000,
      spec: ['75 mm L/48', '60 mm sloped', '160 hp petrol', '~2,584'],
      art: { t: 'tank', len: 92, hh: 20, nose: 'slope', turret: { x: 0.46, w: 46, h: 16, shape: 'casemate' }, gun: { len: 68, cal: 5.4, brake: true }, wheels: 4, wr: 9.4, skirt: false },
      desc: 'Small, cheap, and hard to hit'
    },
    {
      no: 25, id: 'elefant', name: 'Elefant', nation: 'germany', role: 'Heavy Tank Destroyer', year: 1943, ch: 3,
      price: 5000, time: 250, steel: 34, lineCost: 260000,
      spec: ['88 mm L/71', '200 mm', '600 hp petrol-electric', '91'],
      art: { t: 'tank', len: 142, hh: 32, nose: 'flat', turret: { x: 0.44, w: 54, h: 22, shape: 'huge' }, gun: { len: 96, cal: 6.2, brake: true }, wheels: 8, wr: 10.4, skirt: false, wideTracks: true },
      desc: 'Kursk giant; too heavy for its own good'
    },
    {
      no: 29, id: 'chinu', name: 'Type 3 Chi-Nu', nation: 'japan', role: 'Medium Tank', year: 1944, ch: 3,
      price: 7000, time: 100, steel: 16, lineCost: 100000,
      spec: ['75 mm', '50 mm', '240 hp diesel', '~166'],
      art: { t: 'tank', len: 108, hh: 25, nose: 'slope', turret: { x: 0.42, w: 44, h: 20, shape: 'box' }, gun: { len: 66, cal: 5.4, brake: true }, wheels: 6, wr: 7.8, skirt: false },
      desc: 'Held back for a home-island defense that never came'
    },
    {
      no: 34, id: 'tiger2', name: 'Tiger II', nation: 'germany', role: 'Heavy Tank', year: 1944, ch: 4,
      price: 7900, time: 320, steel: 38, lineCost: 700000,
      spec: ['88 mm L/71', '180 mm', '700 hp petrol', '489'],
      art: { t: 'tank', len: 136, hh: 31, nose: 'pike', turret: { x: 0.42, w: 54, h: 25, shape: 'long' }, gun: { len: 98, cal: 6.2, brake: true }, wheels: 8, wr: 10, skirt: false, interleaved: true, wideTracks: true },
      desc: '"King Tiger" — immense, and too late'
    },
    {
      no: 31, id: 'jagdpanther', name: 'Jagdpanther', nation: 'germany', role: 'Tank Destroyer', year: 1944, ch: 4,
      price: 7250, time: 230, steel: 30, lineCost: 520000,
      spec: ['88 mm L/71', '80 mm sloped', '700 hp petrol', '392'],
      art: { t: 'tank', len: 128, hh: 26, nose: 'slope', turret: { x: 0.45, w: 52, h: 20, shape: 'casemate' }, gun: { len: 98, cal: 6.2, brake: true }, wheels: 8, wr: 9.6, skirt: false, interleaved: true, wideTracks: true },
      desc: 'Arguably the best tank destroyer of the war'
    },
    {
      no: 35, id: 'jagdtiger', name: 'Jagdtiger', nation: 'germany', role: 'Heavy Tank Destroyer', year: 1944, ch: 4,
      price: 8300, time: 390, steel: 44, lineCost: 800000,
      spec: ['128 mm', '250 mm casemate', '700 hp petrol', '~85'],
      art: { t: 'tank', len: 146, hh: 32, nose: 'flat', turret: { x: 0.45, w: 56, h: 24, shape: 'huge' }, gun: { len: 102, cal: 6.8, brake: true }, wheels: 8, wr: 10.6, skirt: false, wideTracks: true },
      desc: 'Heaviest armored vehicle to see combat'
    },
    {
      no: 39, id: 'maus', name: 'Maus', nation: 'germany', role: 'Super-Heavy Tank', year: 1944, ch: 4,
      price: 10400, time: 540, steel: 70, lineCost: 1200000,
      spec: ['128 mm + 75 mm', '240 mm', '1,080 hp', '2 prototypes'],
      art: { t: 'tank', len: 162, hh: 40, nose: 'flat', turret: { x: 0.42, w: 62, h: 32, shape: 'huge' }, gun: { len: 88, cal: 7, brake: true }, wheels: 8, wr: 12, skirt: false, wideTracks: true, feat: ['coax'] },
      desc: 'Prestige build: the 188-tonne experiment, never fielded'
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
