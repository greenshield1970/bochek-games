/* GDD 10 roster — British and US tanks: 14 vehicles. no = GDD roster number. */
(function (root) {
  'use strict';
  root.ArsenalTanksAllies2 = [
    {
      no: 6, id: 'matilda', name: 'Matilda II', nation: 'uk', role: 'Infantry Tank', year: 1938, ch: 1,
      price: 300, time: 45, steel: 9, lineCost: 9000,
      spec: ['40 mm 2-pdr', '78 mm', '174 hp diesel', '~2,987'],
      art: { t: 'tank', len: 112, hh: 26, nose: 'flat', tail: 'flat', turret: { x: 0.44, w: 36, h: 18, shape: 'box' }, gun: { len: 44, cal: 3.8, brake: false }, wheels: 6, wr: 8.2, skirt: true },
      desc: '"Queen of the Desert" in North Africa'
    },
    {
      no: 9, id: 'crusader', name: 'Crusader', nation: 'uk', role: 'Cruiser Tank', year: 1940, ch: 1,
      price: 420, time: 40, steel: 8, lineCost: 7500,
      spec: ['57 mm 6-pdr', '49 mm', '340 hp petrol', '~5,300'],
      art: { t: 'tank', len: 112, hh: 24, nose: 'slope', turret: { x: 0.42, w: 40, h: 18, shape: 'box' }, gun: { len: 58, cal: 4.6, brake: false }, wheels: 5, wr: 10.4, skirt: false },
      desc: 'Fast desert cruiser, El Alamein veteran'
    },
    {
      no: 10, id: 'm3stuart', name: 'M3 Stuart', nation: 'usa', role: 'Light Tank', year: 1941, ch: 1,
      price: 450, time: 34, steel: 7, lineCost: 6000,
      spec: ['37 mm', '51 mm', '250 hp petrol', '~22,743'],
      art: { t: 'tank', len: 96, hh: 24, nose: 'slope', tail: 'round', turret: { x: 0.42, w: 36, h: 18, shape: 'box' }, gun: { len: 50, cal: 3.8, brake: false }, wheels: 5, wr: 9.2, skirt: false },
      desc: '"Honey" to its British crews'
    },
    {
      no: 11, id: 'm3lee', name: 'M3 Lee', nation: 'usa', role: 'Medium Tank', year: 1941, ch: 2,
      price: 480, time: 55, steel: 12, lineCost: 32000,
      spec: ['75 mm (hull)', '51 mm', '400 hp petrol', '~6,258'],
      art: { t: 'tank', len: 118, hh: 31, nose: 'flat', tail: 'round', turret: { x: 0.37, w: 32, h: 17, shape: 'small' }, gun: { len: 48, cal: 3.8, brake: false }, hullGun: { len: 46, cal: 5.4, x: 0.24 }, wheels: 6, wr: 9.2, skirt: false, feat: ['hullGun'] },
      desc: 'Stopgap that held the line in 1942'
    },
    {
      no: 15, id: 'churchill', name: 'Churchill Mk IV', nation: 'uk', role: 'Infantry Tank', year: 1941, ch: 2,
      price: 1000, time: 82, steel: 17, lineCost: 56000,
      spec: ['57 mm 6-pdr', '102 mm', '350 hp petrol', '~7,368'],
      art: { t: 'tank', len: 136, hh: 28, nose: 'flat', tail: 'flat', turret: { x: 0.44, w: 44, h: 20, shape: 'box' }, gun: { len: 60, cal: 4.6, brake: false }, wheels: 10, wr: 7.0, skirt: true },
      desc: 'Slow, heavy, and able to climb anything'
    },
    {
      no: 17, id: 'm4sherman', name: 'M4 Sherman', nation: 'usa', role: 'Medium Tank', year: 1942, ch: 2,
      price: 1050, time: 100, steel: 20, lineCost: 55000,
      spec: ['75 mm', '51 mm', '400 hp petrol', '49,234'],
      art: { t: 'tank', len: 116, hh: 27, nose: 'slope', tail: 'round', turret: { x: 0.44, w: 44, h: 20, shape: 'round' }, gun: { len: 60, cal: 5.6, brake: false }, wheels: 6, wr: 9.0, skirt: false },
      desc: 'The Allied workhorse on every front'
    },
    {
      no: 19, id: 'cromwell', name: 'Cromwell', nation: 'uk', role: 'Cruiser Tank', year: 1943, ch: 2,
      price: 1300, time: 85, steel: 16, lineCost: 50000,
      spec: ['75 mm', '64 mm', '600 hp Meteor', '~4,016'],
      art: { t: 'tank', len: 118, hh: 24, nose: 'slope', turret: { x: 0.43, w: 44, h: 19, shape: 'round' }, gun: { len: 62, cal: 5.6, brake: false }, wheels: 5, wr: 10.2, skirt: false },
      desc: 'Rolls-Royce Meteor speed, Normandy 1944'
    },
    {
      no: 20, id: 'm18', name: 'M18 Hellcat', nation: 'usa', role: 'Tank Destroyer', year: 1943, ch: 2,
      price: 1450, time: 78, steel: 14, lineCost: 48000,
      spec: ['76 mm', '25 mm', '400 hp petrol', '2,507'],
      art: { t: 'tank', len: 112, hh: 22, nose: 'slope', turret: { x: 0.46, w: 40, h: 17, shape: 'open' }, gun: { len: 80, cal: 5.8, brake: true }, wheels: 5, wr: 9.8, skirt: false },
      desc: 'Fastest US armored vehicle of the war'
    },
    {
      no: 28, id: 'm24chaffee', name: 'M24 Chaffee', nation: 'usa', role: 'Light Tank', year: 1944, ch: 3,
      price: 6600, time: 110, steel: 16, lineCost: 110000,
      spec: ['75 mm', '38 mm', '296 hp petrol', '4,731'],
      art: { t: 'tank', len: 104, hh: 23, nose: 'slope', turret: { x: 0.43, w: 42, h: 19, shape: 'round' }, gun: { len: 60, cal: 5.6, brake: true }, wheels: 5, wr: 9.4, skirt: false },
      desc: 'Light tank done right, late 1944'
    },
    {
      no: 30, id: 'comet', name: 'Comet', nation: 'uk', role: 'Cruiser Tank', year: 1944, ch: 4,
      price: 7150, time: 200, steel: 26, lineCost: 420000,
      spec: ['77 mm HV', '101 mm', '600 hp Meteor', '1,186'],
      art: { t: 'tank', len: 122, hh: 25, nose: 'slope', turret: { x: 0.43, w: 48, h: 21, shape: 'box' }, gun: { len: 74, cal: 5.8, brake: true }, wheels: 5, wr: 10.2, skirt: false, feat: ['stow'] },
      desc: 'Britain’s best cruiser tank of the war'
    },
    {
      no: 33, id: 'm26', name: 'M26 Pershing', nation: 'usa', role: 'Heavy Tank', year: 1945, ch: 4,
      price: 7500, time: 420, steel: 40, lineCost: 650000,
      spec: ['90 mm', '102 mm', '500 hp petrol', '2,212'],
      art: { t: 'tank', len: 124, hh: 28, nose: 'slope', turret: { x: 0.44, w: 50, h: 22, shape: 'round' }, gun: { len: 86, cal: 6.2, brake: true }, wheels: 6, wr: 9.4, skirt: false, wideTracks: true, feat: ['mg'] },
      desc: 'America’s heavy answer, arrived 1945'
    },
    {
      no: 37, id: 'centurion', name: 'Centurion Mk 1', nation: 'uk', role: 'Cruiser Tank', year: 1945, ch: 4,
      price: 9100, time: 280, steel: 30, lineCost: 600000,
      spec: ['76.2 mm 17-pdr', '76 mm', '600 hp Meteor', '~100 (Mk 1)'],
      art: { t: 'tank', len: 124, hh: 26, nose: 'slope', turret: { x: 0.44, w: 48, h: 21, shape: 'box' }, gun: { len: 86, cal: 5.8, brake: false }, wheels: 6, wr: 9.8, skirt: true, wideTracks: true },
      desc: 'Arrived weeks too late; defined the post-war MBT'
    },
    {
      no: 38, id: 'm4a3e8', name: 'M4A3E8 Easy Eight', nation: 'usa', role: 'Medium Tank', year: 1944, ch: 4,
      price: 9500, time: 140, steel: 22, lineCost: 300000,
      spec: ['76 mm', '63 mm', '500 hp petrol', '~3,500 (E8 kits)'],
      art: { t: 'tank', len: 118, hh: 27, nose: 'slope', tail: 'round', turret: { x: 0.44, w: 48, h: 22, shape: 'round' }, gun: { len: 76, cal: 5.8, brake: true }, wheels: 6, wr: 9.6, skirt: false, wideTracks: true, feat: ['stow'] },
      desc: 'The Sherman perfected — also a tier-3 model of the M4 Sherman'
    },
    {
      no: 40, id: 'archer', name: 'Archer', nation: 'uk', role: 'Tank Destroyer', year: 1944, ch: 4,
      price: 11000, time: 150, steel: 18, lineCost: 280000,
      spec: ['76.2 mm 17-pdr', '20 mm', '192 hp diesel', '655'],
      art: { t: 'tank', len: 100, hh: 24, nose: 'flat', turret: { x: 0.40, w: 46, h: 18, shape: 'open' }, gun: { len: 88, cal: 5.8, brake: true, rear: true }, wheels: 6, wr: 8.2, skirt: false },
      desc: 'Rear-facing gun on a Valentine chassis — odd and effective'
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
