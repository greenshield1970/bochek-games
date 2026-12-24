/* Allied tanks, part 1: Soviet and French designs (13 vehicles). */
(function (root) {
  'use strict';
  root.ArsenalTanksAllies1 = [
    {
      id: 'r35', name: 'Renault R35', sub: 'Char léger Modèle 1935 R', nation: 'france', role: 'Light Tank', year: 1934,
      ch: 2, rep: 32, price: 300, time: 13, steel: 9, research: 14,
      spec: ['2', '10.6 t', '20 km/h', '37 mm gun', '40 mm', '~1,540'],
      art: { t: 'tank', len: 84, hh: 24, nose: 'round', tail: 'round', turret: { x: 0.42, w: 30, h: 17, shape: 'round' }, gun: { len: 32, cal: 3.6, brake: false }, wheels: 4, wr: 8.2, skirt: false },
      desc: 'A small French tank with thick cast armor for its size. It was slow and had a one-man turret.'
    },
    {
      id: 't26', name: 'T-26', sub: 'T-26 Model 1933', nation: 'ussr', role: 'Light Tank', year: 1931,
      ch: 2, rep: 36, price: 330, time: 13, steel: 9, research: 16,
      spec: ['3', '9.6 t', '28 km/h', '45 mm gun', '15 mm', '~11,000'],
      art: { t: 'tank', len: 88, hh: 21, nose: 'flat', turret: { x: 0.42, w: 32, h: 16, shape: 'box' }, gun: { len: 50, cal: 3.8, brake: false }, wheels: 4, wr: 8.4, skirt: false },
      desc: 'A light infantry tank built in huge numbers. It was simple to make and easy to fix in the field.'
    },
    {
      id: 'somua', name: 'SOMUA S35', sub: 'Char de Cavalerie SOMUA S35', nation: 'france', role: 'Medium Tank', year: 1935,
      ch: 2, rep: 44, price: 520, time: 18, steel: 13, research: 22,
      spec: ['3', '19.5 t', '40 km/h', '47 mm gun', '40 mm', '~430'],
      art: { t: 'tank', len: 104, hh: 26, nose: 'round', tail: 'round', turret: { x: 0.42, w: 36, h: 19, shape: 'round' }, gun: { len: 50, cal: 4.2, brake: false }, wheels: 6, wr: 10, skirt: false },
      desc: 'A well-armored French cavalry tank with cast hull and turret. One man had to load and fire the gun.'
    },
    {
      id: 'bt7', name: 'BT-7', sub: 'BT-7 Fast Tank', nation: 'ussr', role: 'Light Tank', year: 1935,
      ch: 2, rep: 48, price: 430, time: 15, steel: 11, research: 20,
      spec: ['3', '13.8 t', '53 km/h', '45 mm gun', '20 mm', '~5,300'],
      art: { t: 'tank', len: 104, hh: 21, nose: 'slope', turret: { x: 0.43, w: 32, h: 15, shape: 'round' }, gun: { len: 50, cal: 3.8, brake: false }, wheels: 4, wr: 11, skirt: false },
      desc: 'A fast tank on large road wheels. It could race down roads and cross wide gaps.'
    },
    {
      id: 'charb1', name: 'Char B1 bis', sub: 'Char de Bataille B1 bis', nation: 'france', role: 'Heavy Tank', year: 1936,
      ch: 2, rep: 58, price: 880, time: 24, steel: 20, research: 32,
      spec: ['4', '31 t', '28 km/h', '75 mm + 47 mm', '60 mm', '~370'],
      art: { t: 'tank', len: 118, hh: 30, nose: 'round', tail: 'round', turret: { x: 0.48, w: 34, h: 19, shape: 'round' }, gun: { len: 44, cal: 4.0, brake: false }, hullGun: { len: 38, cal: 5.2, x: 0.24 }, wheels: 6, wr: 10, skirt: false, feat: ['hullGun'] },
      desc: 'A heavy French tank with a big hull gun and a one-man turret. It was tough but hard for the driver to steer.'
    },
    {
      id: 'matilda', name: 'Matilda II', sub: 'Infantry Tank Mark IIA', nation: 'uk', role: 'Infantry Tank', year: 1938,
      ch: 2, rep: 62, price: 620, time: 20, steel: 15, research: 26,
      spec: ['4', '25 t', '24 km/h', '2-pounder (40 mm)', '78 mm', '~2,990'],
      art: { t: 'tank', len: 112, hh: 26, nose: 'flat', tail: 'flat', turret: { x: 0.44, w: 36, h: 18, shape: 'box' }, gun: { len: 44, cal: 3.8, brake: false }, wheels: 6, wr: 8.2, skirt: true },
      desc: 'The Queen of the Desert. Its thick armor covered the tracks, and few early guns could hurt it.'
    },
    {
      id: 'valentine', name: 'Valentine', sub: 'Infantry Tank Mark III', nation: 'uk', role: 'Infantry Tank', year: 1940,
      ch: 2, rep: 68, price: 780, time: 21, steel: 17, research: 30,
      spec: ['3', '16 t', '24 km/h', '2-pounder (40 mm)', '65 mm', '~8,270'],
      art: { t: 'tank', len: 100, hh: 23, nose: 'flat', turret: { x: 0.42, w: 34, h: 17, shape: 'box' }, gun: { len: 46, cal: 3.8, brake: false }, wheels: 6, wr: 8.2, skirt: false },
      desc: 'A small, low infantry tank with thick armor. It was quiet, steady and easy to build.'
    },
    {
      id: 'crusader', name: 'Crusader', sub: 'Cruiser Tank Mk VI Crusader III', nation: 'uk', role: 'Cruiser Tank', year: 1940,
      ch: 2, rep: 80, price: 980, time: 23, steel: 18, research: 34,
      spec: ['3', '19.7 t', '42 km/h', '6-pounder (57 mm)', '49 mm', '~5,300'],
      art: { t: 'tank', len: 112, hh: 24, nose: 'slope', turret: { x: 0.42, w: 40, h: 18, shape: 'box' }, gun: { len: 58, cal: 4.6, brake: false }, wheels: 5, wr: 10.4, skirt: false },
      desc: 'A fast cruiser tank with big Christie road wheels. It was quick on the move but cramped inside.'
    },
    {
      id: 'm5stuart', name: 'M5 Stuart', sub: 'Light Tank M5A1', nation: 'usa', role: 'Light Tank', year: 1941,
      ch: 2, rep: 66, price: 700, time: 17, steel: 12, research: 28,
      spec: ['4', '15.2 t', '58 km/h', '37 mm gun', '38 mm', '~8,880'],
      art: { t: 'tank', len: 96, hh: 24, nose: 'slope', tail: 'round', turret: { x: 0.42, w: 36, h: 18, shape: 'box' }, gun: { len: 50, cal: 3.8, brake: false }, wheels: 4, wr: 9.2, skirt: false },
      desc: 'A fast US light tank with a high turret. Crews liked its speed and its easy controls.'
    },
    {
      id: 'm3lee', name: 'M3 Lee', sub: 'Medium Tank M3', nation: 'usa', role: 'Medium Tank', year: 1941,
      ch: 2, rep: 76, price: 1050, time: 24, steel: 19, research: 36,
      spec: ['6', '27 t', '42 km/h', '75 mm + 37 mm', '51 mm', '~6,260'],
      art: { t: 'tank', len: 118, hh: 31, nose: 'flat', tail: 'round', turret: { x: 0.37, w: 32, h: 17, shape: 'small' }, gun: { len: 48, cal: 3.8, brake: false }, hullGun: { len: 46, cal: 5.4, x: 0.24 }, wheels: 6, wr: 9.2, skirt: false, feat: ['hullGun'] },
      desc: 'A tall tank with a 75 mm gun in the side of the hull and a small turret on top. It filled a gap until newer tanks were ready.'
    },
    {
      id: 't34', name: 'T-34', sub: 'T-34 Model 1941', nation: 'ussr', role: 'Medium Tank', year: 1940,
      ch: 2, rep: 70, price: 1050, time: 24, steel: 18, research: 36,
      spec: ['4', '26.5 t', '53 km/h', '76 mm gun', '45 mm', '~35,000'],
      art: { t: 'tank', len: 116, hh: 25, nose: 'slope', turret: { x: 0.44, w: 42, h: 19, shape: 'round' }, gun: { len: 64, cal: 5.6, brake: false }, wheels: 5, wr: 10.2, skirt: false, wideTracks: true },
      desc: 'A shock to its enemies: sloped armor, a big gun and wide tracks. It was simple to build and hard to stop.'
    },
    {
      id: 'kv1', name: 'KV-1', sub: 'Kliment Voroshilov KV-1', nation: 'ussr', role: 'Heavy Tank', year: 1939,
      ch: 2, rep: 86, price: 1450, time: 29, steel: 25, research: 44,
      spec: ['5', '45 t', '35 km/h', '76 mm gun', '75 mm', '~5,200'],
      art: { t: 'tank', len: 122, hh: 30, nose: 'flat', turret: { x: 0.43, w: 46, h: 22, shape: 'box' }, gun: { len: 62, cal: 5.6, brake: false }, wheels: 6, wr: 9.4, skirt: false, wideTracks: true },
      desc: 'A heavy tank with thick armor and a tall hull. In 1941, its armor was a nasty surprise.'
    },
    {
      id: 't70', name: 'T-70', sub: 'T-70 Light Tank', nation: 'ussr', role: 'Light Tank', year: 1942,
      ch: 2, rep: 96, price: 760, time: 19, steel: 13, research: 30,
      spec: ['2', '9.8 t', '45 km/h', '45 mm gun', '35 mm', '~8,200'],
      art: { t: 'tank', len: 90, hh: 22, nose: 'slope', turret: { x: 0.40, w: 32, h: 16, shape: 'round' }, gun: { len: 50, cal: 3.8, brake: false }, wheels: 5, wr: 8, skirt: false },
      desc: 'A small two-man scout tank built in a hurry. It used two car engines and was cheap to make.'
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
