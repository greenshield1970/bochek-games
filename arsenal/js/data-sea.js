/* Naval Yard roster: 12 warships. */
(function (root) {
  'use strict';
  root.ArsenalSea = [
    {
      id: 'typevii', name: 'Type VII U-boat', sub: 'Type VII C U-boat', nation: 'germany', role: 'Submarine', year: 1936,
      ch: 4, rep: 180, price: 3600, time: 38, steel: 30, research: 62,
      spec: ['44', '769 t surfaced', '17.7 kn surfaced', '1×88 mm, 5 torpedo tubes', '1936', '~700'],
      art: { t: 'ship', kind: 'sub', len: 170, hh: 16, tower: { x: 0.47, w: 18, h: 16 }, funnels: [], turrets: [], bridge: null, masts: [{ x: 0.51, h: 16, style: 'pole' }] },
      desc: 'A small submarine with a strong hull and five torpedo tubes. It was the main U-boat of the war.'
    },
    {
      id: 'belfast', name: 'HMS Belfast', sub: 'Town-class Light Cruiser', nation: 'uk', role: 'Light Cruiser', year: 1939,
      ch: 4, rep: 186, price: 4200, time: 40, steel: 34, research: 66,
      spec: ['781', '11,550 t', '32 kn', '12×152 mm, 12×102 mm', '1938', '1'],
      art: { t: 'ship', kind: 'ship', len: 222, hh: 17, turrets: [{ x: 0.20, guns: 3, size: 16 }, { x: 0.34, guns: 3, size: 16 }, { x: 0.70, guns: 3, size: 16 }, { x: 0.84, guns: 3, size: 16 }], funnels: [{ x: 0.48, w: 13, h: 20 }, { x: 0.58, w: 13, h: 18 }], bridge: { x: 0.40, w: 28, h: 22 }, masts: [{ x: 0.42, h: 30, style: 'tripod' }] },
      desc: 'A light cruiser with twelve 6-inch guns. Today it is a museum ship on the Thames in London.'
    },
    {
      id: 'fletcher', name: 'USS Fletcher', sub: 'Fletcher-class Destroyer', nation: 'usa', role: 'Destroyer', year: 1942,
      ch: 4, rep: 192, price: 4600, time: 41, steel: 36, research: 68,
      spec: ['273', '2,500 t', '36.5 kn', '5×127 mm, 10 torpedo tubes', '1942', '175 (class)'],
      art: { t: 'ship', kind: 'ship', len: 196, hh: 15, turrets: [{ x: 0.22, guns: 1, size: 12 }, { x: 0.35, guns: 1, size: 12 }, { x: 0.64, guns: 1, size: 12 }, { x: 0.74, guns: 1, size: 12 }, { x: 0.84, guns: 1, size: 12 }], funnels: [{ x: 0.46, w: 11, h: 18 }, { x: 0.56, w: 11, h: 16 }], bridge: { x: 0.36, w: 24, h: 18 }, masts: [{ x: 0.38, h: 24, style: 'pole' }], tubes: true },
      desc: 'A fast, well-armed destroyer. The class became the backbone of US Navy destroyer forces.'
    },
    {
      id: 'kagero', name: 'Kagero-class', sub: 'Kagero-class Destroyer', nation: 'japan', role: 'Destroyer', year: 1938,
      ch: 4, rep: 198, price: 4800, time: 42, steel: 36, research: 68,
      spec: ['240', '2,500 t', '35 kn', '6×127 mm, 8 torpedo tubes', '1938', '19'],
      art: { t: 'ship', kind: 'ship', len: 192, hh: 15, turrets: [{ x: 0.22, guns: 2, size: 12 }, { x: 0.34, guns: 2, size: 12 }, { x: 0.64, guns: 2, size: 12 }], funnels: [{ x: 0.45, w: 11, h: 17 }, { x: 0.55, w: 11, h: 16 }], bridge: { x: 0.36, w: 22, h: 18 }, masts: [{ x: 0.38, h: 22, style: 'pole' }], tubes: true },
      desc: 'A sleek Japanese destroyer with powerful torpedoes. It was built for night battles.'
    },
    {
      id: 'arkroyal', name: 'HMS Ark Royal', sub: 'Ark Royal-class Aircraft Carrier', nation: 'uk', role: 'Aircraft Carrier', year: 1938,
      ch: 4, rep: 206, price: 6200, time: 48, steel: 48, research: 78,
      spec: ['~1,580', '22,000 t', '30 kn', '16×114 mm, ~48 aircraft', '1937', '1'],
      art: { t: 'ship', kind: 'carrier', len: 250, hh: 20, turrets: [{ x: 0.24, guns: 2, size: 11 }, { x: 0.72, guns: 2, size: 11 }], funnels: [{ x: 0.60, w: 14, h: 18, tilt: 1 }], bridge: { x: 0.55, w: 26, h: 22 }, masts: [{ x: 0.57, h: 26, style: 'pole' }], planes: 3 },
      desc: 'A carrier with a full-length flight deck and two hangar decks. Its planes helped hunt the Bismarck.'
    },
    {
      id: 'kirov', name: 'Kirov-class', sub: 'Kirov-class Cruiser', nation: 'ussr', role: 'Cruiser', year: 1938,
      ch: 4, rep: 212, price: 5200, time: 44, steel: 38, research: 72,
      spec: ['872', '9,400 t', '35 kn', '9×180 mm, 6×100 mm', '1936', '6'],
      art: { t: 'ship', kind: 'ship', len: 214, hh: 16, turrets: [{ x: 0.22, guns: 3, size: 15 }, { x: 0.35, guns: 3, size: 15 }, { x: 0.74, guns: 3, size: 15 }], funnels: [{ x: 0.48, w: 13, h: 20 }, { x: 0.58, w: 12, h: 18 }], bridge: { x: 0.40, w: 26, h: 20 }, masts: [{ x: 0.42, h: 28, style: 'tripod' }] },
      desc: 'A Soviet cruiser with Italian-style lines and nine 180 mm guns. It was a fast and handsome ship.'
    },
    {
      id: 'shokaku', name: 'Shokaku', sub: 'Shokaku-class Aircraft Carrier', nation: 'japan', role: 'Aircraft Carrier', year: 1941,
      ch: 4, rep: 220, price: 7000, time: 50, steel: 50, research: 80,
      spec: ['~1,660', '32,100 t', '34 kn', '8×127 mm, ~72 aircraft', '1939', '2'],
      art: { t: 'ship', kind: 'carrier', len: 258, hh: 21, turrets: [{ x: 0.24, guns: 2, size: 11 }, { x: 0.72, guns: 2, size: 11 }], funnels: [{ x: 0.60, w: 13, h: 20, tilt: 1 }], bridge: { x: 0.56, w: 24, h: 22 }, masts: [{ x: 0.58, h: 26, style: 'pole' }], planes: 3 },
      desc: 'A fast fleet carrier that took part in many early battles. It could launch a large strike force.'
    },
    {
      id: 'bismarck', name: 'Bismarck', sub: 'Bismarck-class Battleship', nation: 'germany', role: 'Battleship', year: 1940,
      ch: 4, rep: 236, price: 9500, time: 58, steel: 60, research: 92,
      spec: ['~2,200', '50,300 t', '30 kn', '8×380 mm, 12×150 mm', '1939', '2 (class)'],
      art: { t: 'ship', kind: 'ship', len: 268, hh: 22, turrets: [{ x: 0.22, guns: 2, size: 20 }, { x: 0.37, guns: 2, size: 20 }, { x: 0.72, guns: 2, size: 20 }, { x: 0.86, guns: 2, size: 20 }], funnels: [{ x: 0.50, w: 16, h: 22 }], bridge: { x: 0.42, w: 34, h: 24 }, masts: [{ x: 0.45, h: 34, style: 'tripod' }] },
      desc: 'A huge battleship with eight 380 mm guns. One short sortie in 1941 made it famous.'
    },
    {
      id: 'essex', name: 'USS Essex', sub: 'Essex-class Aircraft Carrier', nation: 'usa', role: 'Aircraft Carrier', year: 1942,
      ch: 4, rep: 244, price: 8200, time: 55, steel: 54, research: 88,
      spec: ['~2,600', '34,900 t', '33 kn', '4×127 mm, ~90 aircraft', '1942', '24 (class)'],
      art: { t: 'ship', kind: 'carrier', len: 272, hh: 23, turrets: [{ x: 0.22, guns: 2, size: 11 }, { x: 0.74, guns: 2, size: 11 }], funnels: [{ x: 0.60, w: 15, h: 22, tilt: 1 }], bridge: { x: 0.55, w: 28, h: 26 }, masts: [{ x: 0.57, h: 28, style: 'pole' }], planes: 4 },
      desc: 'The main US fleet carrier of the late war. It was big, tough and could carry about 90 planes.'
    },
    {
      id: 'kgv', name: 'HMS King George V', sub: 'King George V-class Battleship', nation: 'uk', role: 'Battleship', year: 1940,
      ch: 4, rep: 256, price: 9800, time: 60, steel: 62, research: 94,
      spec: ['~1,550', '42,200 t', '28 kn', '10×356 mm, 16×133 mm', '1939', '5 (class)'],
      art: { t: 'ship', kind: 'ship', len: 256, hh: 22, turrets: [{ x: 0.20, guns: 4, size: 18 }, { x: 0.34, guns: 2, size: 18 }, { x: 0.74, guns: 4, size: 18 }], funnels: [{ x: 0.52, w: 15, h: 20 }], bridge: { x: 0.44, w: 32, h: 24 }, masts: [{ x: 0.47, h: 32, style: 'tower' }] },
      desc: 'A strong British battleship with ten main guns. It fought Bismarck and served through the whole war.'
    },
    {
      id: 'yamato', name: 'Yamato', sub: 'Yamato-class Battleship', nation: 'japan', role: 'Battleship', year: 1941,
      ch: 4, rep: 290, price: 13000, time: 70, steel: 82, research: 112,
      spec: ['~2,750', '72,800 t', '27 kn', '9×460 mm, 12×155 mm', '1940', '2 (class)'],
      art: { t: 'ship', kind: 'ship', len: 286, hh: 24, turrets: [{ x: 0.22, guns: 3, size: 22 }, { x: 0.35, guns: 3, size: 22 }, { x: 0.76, guns: 3, size: 22 }], funnels: [{ x: 0.52, w: 16, h: 20 }], bridge: { x: 0.44, w: 30, h: 24 }, masts: [{ x: 0.47, h: 32, style: 'tripod' }] },
      desc: 'The largest battleship ever built. Its 460 mm guns were the biggest ever put to sea.'
    },
    {
      id: 'iowa', name: 'USS Iowa', sub: 'Iowa-class Battleship', nation: 'usa', role: 'Battleship', year: 1943,
      ch: 5, rep: 360, price: 12500, time: 68, steel: 78, research: 110,
      spec: ['~2,700', '57,500 t', '33 kn', '9×406 mm, 20×127 mm', '1942', '4 (class)'],
      art: { t: 'ship', kind: 'ship', len: 276, hh: 23, turrets: [{ x: 0.22, guns: 3, size: 20 }, { x: 0.35, guns: 3, size: 20 }, { x: 0.74, guns: 3, size: 20 }], funnels: [{ x: 0.52, w: 16, h: 22 }], bridge: { x: 0.44, w: 32, h: 26 }, masts: [{ x: 0.47, h: 34, style: 'tower' }] },
      desc: 'A fast battleship with nine 406 mm guns. It was built to escort carriers and hit hard.'
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
