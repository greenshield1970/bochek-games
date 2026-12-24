/* GDD 12 roster — naval vessels: 12 ships. no = GDD roster number. Built in stages over hours in the Naval Yard. */
(function (root) {
  'use strict';
  root.ArsenalSea = [
    {
      no: 1, id: 'typevii', name: 'Type VII U-boat', nation: 'germany', role: 'Submarine', year: 1936, ch: 3,
      price: 9000, time: 3600, steel: 30, lineCost: 900000,
      spec: ['88 mm deck gun, 5 torpedo tubes', '—', 'Diesel-electric, 2,800 hp surfaced'],
      art: { t: 'ship', kind: 'sub', len: 170, hh: 16, tower: { x: 0.47, w: 18, h: 16 }, funnels: [], turrets: [], bridge: null, masts: [{ x: 0.51, h: 16, style: 'pole' }] },
      desc: 'Workhorse of the Atlantic wolfpacks (~703 built)'
    },
    {
      no: 2, id: 'gato', name: 'Gato-class submarine', nation: 'usa', role: 'Submarine', year: 1941, ch: 3,
      price: 11000, time: 5400, steel: 34, lineCost: 1000000,
      spec: ['10 torpedo tubes', '—', 'Diesel-electric'],
      art: { t: 'ship', kind: 'sub', len: 178, hh: 16, tower: { x: 0.46, w: 19, h: 15 }, funnels: [], turrets: [], bridge: null, masts: [{ x: 0.50, h: 14, style: 'pole' }] },
      desc: 'Strangled Japan’s merchant fleet (77 built)'
    },
    {
      no: 3, id: 'fletcher', name: 'Fletcher-class destroyer', nation: 'usa', role: 'Destroyer', year: 1942, ch: 3,
      price: 14000, time: 7200, steel: 38, lineCost: 1300000,
      spec: ['5 x 5 in guns', '19 mm', 'Steam turbines, 60,000 shp'],
      art: { t: 'ship', kind: 'ship', len: 196, hh: 15, turrets: [{ x: 0.22, guns: 1, size: 12 }, { x: 0.35, guns: 1, size: 12 }, { x: 0.64, guns: 1, size: 12 }, { x: 0.74, guns: 1, size: 12 }, { x: 0.84, guns: 1, size: 12 }], funnels: [{ x: 0.46, w: 11, h: 18 }, { x: 0.56, w: 11, h: 16 }], bridge: { x: 0.36, w: 24, h: 18 }, masts: [{ x: 0.38, h: 24, style: 'pole' }], tubes: true },
      desc: '175 built — the US Navy’s everything ship'
    },
    {
      no: 4, id: 'hipper', name: 'Admiral Hipper-class cruiser', nation: 'germany', role: 'Heavy Cruiser', year: 1939, ch: 3,
      price: 22000, time: 10800, steel: 46, lineCost: 1900000,
      spec: ['8 x 8 in guns', '80 mm', 'Steam turbines, 132,000 shp'],
      art: { t: 'ship', kind: 'ship', len: 226, hh: 17, turrets: [{ x: 0.20, guns: 2, size: 15 }, { x: 0.34, guns: 2, size: 15 }, { x: 0.70, guns: 2, size: 15 }, { x: 0.84, guns: 2, size: 15 }], funnels: [{ x: 0.48, w: 13, h: 20 }, { x: 0.58, w: 13, h: 18 }], bridge: { x: 0.40, w: 28, h: 22 }, masts: [{ x: 0.42, h: 30, style: 'tripod' }] },
      desc: 'Commerce raiders of the early war'
    },
    {
      no: 5, id: 'belfast', name: 'HMS Belfast', nation: 'uk', role: 'Light Cruiser', year: 1939, ch: 3,
      price: 24000, time: 10800, steel: 48, lineCost: 2000000,
      spec: ['12 x 6 in guns', '114 mm', 'Steam turbines, 80,000 shp'],
      art: { t: 'ship', kind: 'ship', len: 222, hh: 17, turrets: [{ x: 0.20, guns: 3, size: 16 }, { x: 0.34, guns: 3, size: 16 }, { x: 0.70, guns: 3, size: 16 }, { x: 0.84, guns: 3, size: 16 }], funnels: [{ x: 0.48, w: 13, h: 20 }, { x: 0.58, w: 13, h: 18 }], bridge: { x: 0.40, w: 28, h: 22 }, masts: [{ x: 0.42, h: 30, style: 'tripod' }] },
      desc: 'Helped sink Scharnhorst; now a London museum ship'
    },
    {
      no: 6, id: 'scharnhorst', name: 'Scharnhorst', nation: 'germany', role: 'Battleship', year: 1939, ch: 3,
      price: 42000, time: 21600, steel: 60, lineCost: 3200000,
      spec: ['9 x 11 in guns', '350 mm', 'Steam turbines, 160,000 shp'],
      art: { t: 'ship', kind: 'ship', len: 250, hh: 21, turrets: [{ x: 0.22, guns: 3, size: 17 }, { x: 0.36, guns: 3, size: 17 }, { x: 0.74, guns: 3, size: 17 }], funnels: [{ x: 0.52, w: 15, h: 20 }], bridge: { x: 0.43, w: 32, h: 24 }, masts: [{ x: 0.46, h: 32, style: 'tower' }] },
      desc: 'Sunk at North Cape, Boxing Day 1943'
    },
    {
      no: 7, id: 'hood', name: 'HMS Hood', nation: 'uk', role: 'Battlecruiser', year: 1920, ch: 4, prestige: true,
      price: 48000, time: 21600, steel: 64, lineCost: 3600000,
      spec: ['8 x 15 in guns', '305 mm', 'Steam turbines, 144,000 shp'],
      art: { t: 'ship', kind: 'ship', len: 262, hh: 21, turrets: [{ x: 0.20, guns: 2, size: 19 }, { x: 0.33, guns: 2, size: 19 }, { x: 0.72, guns: 2, size: 19 }, { x: 0.86, guns: 2, size: 19 }], funnels: [{ x: 0.49, w: 15, h: 21 }, { x: 0.59, w: 14, h: 19 }], bridge: { x: 0.40, w: 30, h: 23 }, masts: [{ x: 0.43, h: 32, style: 'tripod' }] },
      desc: 'Pride of the Royal Navy; lost to Bismarck, 1941'
    },
    {
      no: 8, id: 'bismarck', name: 'Bismarck', nation: 'germany', role: 'Battleship', year: 1940, ch: 4, prestige: true,
      price: 300000, time: 259200, steel: 90, lineCost: 4500000,
      spec: ['8 x 15 in guns', '320 mm', 'Steam turbines, 148,000 shp'],
      art: { t: 'ship', kind: 'ship', len: 268, hh: 22, turrets: [{ x: 0.22, guns: 2, size: 20 }, { x: 0.37, guns: 2, size: 20 }, { x: 0.72, guns: 2, size: 20 }, { x: 0.86, guns: 2, size: 20 }], funnels: [{ x: 0.50, w: 16, h: 22 }], bridge: { x: 0.42, w: 34, h: 24 }, masts: [{ x: 0.45, h: 34, style: 'tripod' }] },
      desc: 'Prestige build: the Atlantic breakout, May 1941'
    },
    {
      no: 9, id: 'kgv', name: 'King George V class', nation: 'uk', role: 'Battleship', year: 1940, ch: 4, prestige: true,
      price: 310000, time: 28800, steel: 68, lineCost: 4000000,
      spec: ['10 x 14 in guns', '374 mm', 'Steam turbines, 110,000 shp'],
      art: { t: 'ship', kind: 'ship', len: 256, hh: 22, turrets: [{ x: 0.20, guns: 4, size: 18 }, { x: 0.34, guns: 2, size: 18 }, { x: 0.74, guns: 4, size: 18 }], funnels: [{ x: 0.52, w: 15, h: 20 }], bridge: { x: 0.44, w: 32, h: 24 }, masts: [{ x: 0.47, h: 32, style: 'tower' }] },
      desc: 'Prince of Wales fought Bismarck days after commissioning'
    },
    {
      no: 10, id: 'enterprise', name: 'USS Enterprise (CV-6)', nation: 'usa', role: 'Aircraft Carrier', year: 1938, ch: 4, prestige: true,
      price: 330000, time: 32400, steel: 72, lineCost: 4800000,
      spec: ['Air group ~90 aircraft', '64 mm', 'Steam turbines, 120,000 shp'],
      art: { t: 'ship', kind: 'carrier', len: 264, hh: 22, turrets: [{ x: 0.22, guns: 2, size: 11 }, { x: 0.74, guns: 2, size: 11 }], funnels: [{ x: 0.60, w: 15, h: 22, tilt: 1 }], bridge: { x: 0.55, w: 28, h: 26 }, masts: [{ x: 0.57, h: 28, style: 'pole' }], planes: 4 },
      desc: 'Prestige build: most decorated US ship of the war'
    },
    {
      no: 11, id: 'yamato', name: 'Yamato', nation: 'japan', role: 'Battleship', year: 1941, ch: 4, prestige: true,
      price: 360000, time: 36000, steel: 80, lineCost: 5200000,
      spec: ['9 x 18.1 in guns — largest ever at sea', '410 mm', 'Steam turbines, 150,000 shp'],
      art: { t: 'ship', kind: 'ship', len: 286, hh: 24, turrets: [{ x: 0.22, guns: 3, size: 22 }, { x: 0.35, guns: 3, size: 22 }, { x: 0.76, guns: 3, size: 22 }], funnels: [{ x: 0.52, w: 16, h: 20 }], bridge: { x: 0.44, w: 30, h: 24 }, masts: [{ x: 0.47, h: 32, style: 'tripod' }] },
      desc: 'Prestige build: the largest battleship ever built'
    },
    {
      no: 12, id: 'iowa', name: 'Iowa class', nation: 'usa', role: 'Battleship', year: 1943, ch: 4, prestige: true,
      price: 390000, time: 36000, steel: 76, lineCost: 5000000,
      spec: ['9 x 16 in guns', '307 mm', 'Steam turbines, 212,000 shp'],
      art: { t: 'ship', kind: 'ship', len: 276, hh: 23, turrets: [{ x: 0.22, guns: 3, size: 20 }, { x: 0.35, guns: 3, size: 20 }, { x: 0.74, guns: 3, size: 20 }], funnels: [{ x: 0.52, w: 16, h: 22 }], bridge: { x: 0.44, w: 32, h: 26 }, masts: [{ x: 0.47, h: 34, style: 'tower' }] },
      desc: 'Prestige build: fastest battleships, served into the 1990s'
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
