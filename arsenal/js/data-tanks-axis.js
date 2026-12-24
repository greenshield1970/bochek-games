/* Axis tanks: Panzer Works roster (13 vehicles). */
(function (root) {
  'use strict';
  root.ArsenalTanksAxis = [
    {
      id: 'panzer2', name: 'Panzer II', sub: 'Panzerkampfwagen II Ausf. F', nation: 'germany', role: 'Light Tank', year: 1936,
      rep: 0, ch: 1, price: 120, time: 20, steel: 5, research: 30,
      spec: ['3', '9.5 t', '40 km/h', '20 mm cannon', '30 mm', '~1,800'],
      art: { t: 'tank', len: 94, hh: 22, nose: 'slope', turret: { x: 0.44, w: 34, h: 16, shape: 'box' }, gun: { len: 48, cal: 3.4, brake: false }, wheels: 4, wr: 8.6, skirt: false },
      desc: 'A fast light tank with a small turret. It was one of Germany\'s first tanks in the war.'
    },
    {
      id: 'panzer38t', name: 'Panzer 38(t)', sub: 'Panzerkampfwagen 38(t) Ausf. G', nation: 'germany', role: 'Light Tank', year: 1939,
      rep: 8, ch: 1, price: 190, time: 12, steel: 7, research: 12,
      spec: ['4', '9.7 t', '42 km/h', '37 mm gun', '25 mm', '~1,400'],
      art: { t: 'tank', len: 100, hh: 23, nose: 'slope', turret: { x: 0.42, w: 34, h: 17, shape: 'box' }, gun: { len: 52, cal: 3.8, brake: false }, wheels: 4, wr: 9.6, skirt: false },
      desc: 'A Czech design with big road wheels and a strong 37 mm gun. It served well as a scout tank.'
    },
    {
      id: 'panzer3', name: 'Panzer III', sub: 'Panzerkampfwagen III Ausf. J', nation: 'germany', role: 'Medium Tank', year: 1939,
      rep: 16, ch: 1, price: 310, time: 15, steel: 10, research: 16,
      spec: ['5', '21.5 t', '40 km/h', '50 mm gun', '50 mm', '~5,800'],
      art: { t: 'tank', len: 110, hh: 25, nose: 'slope', turret: { x: 0.44, w: 42, h: 19, shape: 'box' }, gun: { len: 60, cal: 4.4, brake: false }, wheels: 6, wr: 8.2, skirt: false },
      desc: 'A balanced medium tank with a three-man turret. It was the backbone of the early panzer units.'
    },
    {
      id: 'panzer4', name: 'Panzer IV', sub: 'Panzerkampfwagen IV Ausf. F2', nation: 'germany', role: 'Medium Tank', year: 1939,
      rep: 28, ch: 1, price: 480, time: 19, steel: 13, research: 22,
      spec: ['5', '23.6 t', '42 km/h', '75 mm gun', '50 mm', '~8,500'],
      art: { t: 'tank', len: 116, hh: 27, nose: 'slope', turret: { x: 0.43, w: 46, h: 20, shape: 'box' }, gun: { len: 64, cal: 5.4, brake: true }, wheels: 8, wr: 7.2, skirt: false },
      desc: 'A roomy four-man tank with a large turret. Its short 75 mm gun could fire both shell types well.'
    },
    {
      id: 'stug3', name: 'StuG III', sub: 'Sturmgeschütz III Ausf. G', nation: 'germany', role: 'Assault Gun', year: 1940,
      rep: 42, ch: 1, price: 640, time: 21, steel: 16, research: 28,
      spec: ['4', '23.9 t', '40 km/h', '75 mm gun', '80 mm', '~9,400'],
      art: { t: 'tank', len: 110, hh: 23, nose: 'slope', turret: { x: 0.46, w: 48, h: 17, shape: 'casemate' }, gun: { len: 66, cal: 5.6, brake: true }, wheels: 6, wr: 8.2, skirt: false },
      desc: 'A low tank with no turret. Its long gun sat in the hull front, and it was cheap and deadly.'
    },
    {
      id: 'hago', name: 'Type 95 Ha-Go', sub: 'Type 95 Light Tank', nation: 'japan', role: 'Light Tank', year: 1935,
      rep: 52, ch: 1, price: 560, time: 17, steel: 12, research: 24,
      spec: ['3', '7.4 t', '45 km/h', '37 mm gun', '12 mm', '~2,300'],
      art: { t: 'tank', len: 88, hh: 21, nose: 'round', tail: 'round', turret: { x: 0.42, w: 30, h: 15, shape: 'small' }, gun: { len: 44, cal: 3.6, brake: false }, wheels: 4, wr: 8.8, skirt: false },
      desc: 'A small, light tank built for long marches. It was fast, but its armor was thin.'
    },
    {
      id: 'chiha', name: 'Type 97 Chi-Ha', sub: 'Type 97 Medium Tank', nation: 'japan', role: 'Medium Tank', year: 1938,
      rep: 66, ch: 1, price: 820, time: 22, steel: 16, research: 32,
      spec: ['4', '14.3 t', '38 km/h', '57 mm gun', '26 mm', '~1,100'],
      art: { t: 'tank', len: 104, hh: 24, nose: 'slope', turret: { x: 0.40, w: 38, h: 17, shape: 'box' }, gun: { len: 50, cal: 4.6, brake: false }, wheels: 6, wr: 7.8, skirt: false },
      desc: 'A medium tank with a big turret ring and a wide hull. It was the main Japanese tank of the war.'
    },
    {
      id: 'tiger1', name: 'Tiger I', sub: 'Panzerkampfwagen Tiger Ausf. E', nation: 'germany', role: 'Heavy Tank', year: 1942,
      rep: 82, ch: 1, price: 1900, time: 32, steel: 28, research: 46,
      spec: ['5', '54 t', '45 km/h', '88 mm gun', '100 mm', '~1,350'],
      art: { t: 'tank', len: 132, hh: 30, nose: 'flat', turret: { x: 0.44, w: 50, h: 23, shape: 'long' }, gun: { len: 86, cal: 6.2, brake: true }, wheels: 8, wr: 9.5, skirt: false, interleaved: true, wideTracks: true },
      desc: 'A heavy tank with thick armor and a powerful 88 mm gun. It was slow, but hard to stop.'
    },
    {
      id: 'panther', name: 'Panther', sub: 'Panzerkampfwagen V Panther Ausf. G', nation: 'germany', role: 'Medium Tank', year: 1943,
      rep: 100, ch: 1, price: 2150, time: 33, steel: 30, research: 50,
      spec: ['5', '44.8 t', '46 km/h', '75 mm gun', '80 mm', '~6,000'],
      art: { t: 'tank', len: 128, hh: 27, nose: 'slope', turret: { x: 0.42, w: 50, h: 21, shape: 'panther' }, gun: { len: 92, cal: 5.6, brake: true }, wheels: 8, wr: 9.6, skirt: false, interleaved: true, wideTracks: true },
      desc: 'A sloped medium tank with a long, high-speed gun. Its sloped armor made it hard to hit.'
    },
    {
      id: 'chinu', name: 'Type 3 Chi-Nu', sub: 'Type 3 Medium Tank', nation: 'japan', role: 'Medium Tank', year: 1944,
      rep: 118, ch: 1, price: 1500, time: 28, steel: 22, research: 44,
      spec: ['5', '18.8 t', '39 km/h', '75 mm gun', '50 mm', '~150'],
      art: { t: 'tank', len: 108, hh: 25, nose: 'slope', turret: { x: 0.42, w: 44, h: 20, shape: 'box' }, gun: { len: 66, cal: 5.4, brake: true }, wheels: 6, wr: 7.8, skirt: false },
      desc: 'A late Japanese tank with a new turret and a 75 mm gun. It was built to face stronger tanks.'
    },
    {
      id: 'tiger2', name: 'Tiger II', sub: 'Panzerkampfwagen Tiger Ausf. B', nation: 'germany', role: 'Heavy Tank', year: 1944,
      rep: 150, ch: 1, price: 3900, time: 42, steel: 44, research: 66,
      spec: ['5', '68 t', '38 km/h', '88 mm gun', '150 mm', '~490'],
      art: { t: 'tank', len: 136, hh: 31, nose: 'pike', turret: { x: 0.42, w: 54, h: 25, shape: 'long' }, gun: { len: 98, cal: 6.2, brake: true }, wheels: 8, wr: 10, skirt: false, interleaved: true, wideTracks: true },
      desc: 'The King Tiger packed a long 88 mm gun and very thick sloped armor. It was the heaviest tank in service.'
    },
    {
      id: 'jagdpanther', name: 'Jagdpanther', sub: 'Jagdpanther Sd.Kfz. 173', nation: 'germany', role: 'Tank Destroyer', year: 1944,
      rep: 172, ch: 1, price: 3700, time: 40, steel: 40, research: 64,
      spec: ['5', '45.5 t', '46 km/h', '88 mm gun', '80 mm', '~415'],
      art: { t: 'tank', len: 128, hh: 26, nose: 'slope', turret: { x: 0.45, w: 52, h: 20, shape: 'casemate' }, gun: { len: 98, cal: 6.2, brake: true }, wheels: 8, wr: 9.6, skirt: false, interleaved: true, wideTracks: true },
      desc: 'A Panther hull with a fixed casemate and the long 88 mm gun. It was a fast and deadly tank hunter.'
    },
    {
      id: 'maus', name: 'Maus', sub: 'Panzerkampfwagen VIII Maus', nation: 'germany', role: 'Super-Heavy Tank', year: 1944,
      rep: 380, ch: 5, price: 9500, time: 72, steel: 85, research: 120,
      spec: ['6', '188 t', '20 km/h', '128 mm + 75 mm', '200 mm', '2'],
      art: { t: 'tank', len: 162, hh: 40, nose: 'flat', turret: { x: 0.42, w: 62, h: 32, shape: 'huge' }, gun: { len: 88, cal: 7, brake: true }, wheels: 8, wr: 12, skirt: false, wideTracks: true, feat: ['coax'] },
      desc: 'The heaviest tank ever built. Only two hulls were made, and one never got a turret.'
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
