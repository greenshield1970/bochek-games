/* Allied tanks, part 2: later Soviet, British and US designs (14 vehicles). */
(function (root) {
  'use strict';
  root.ArsenalTanksAllies2 = [
    {
      id: 'm4sherman', name: 'M4 Sherman', sub: 'Medium Tank M4', nation: 'usa', role: 'Medium Tank', year: 1942,
      ch: 2, rep: 92, price: 1350, time: 26, steel: 21, research: 40,
      spec: ['5', '30.3 t', '42 km/h', '75 mm gun', '63 mm', '~49,000'],
      art: { t: 'tank', len: 116, hh: 27, nose: 'slope', tail: 'round', turret: { x: 0.44, w: 44, h: 20, shape: 'round' }, gun: { len: 60, cal: 5.6, brake: false }, wheels: 6, wr: 9.0, skirt: false },
      desc: 'The most widely used Western Allied tank. It was easy to build, easy to fix and good in numbers.'
    },
    {
      id: 'su76', name: 'SU-76', sub: 'SU-76M Self-Propelled Gun', nation: 'ussr', role: 'Assault Gun', year: 1942,
      ch: 2, rep: 110, price: 1200, time: 25, steel: 18, research: 38,
      spec: ['4', '10.6 t', '45 km/h', '76 mm gun', '25 mm', '~14,000'],
      art: { t: 'tank', len: 96, hh: 22, nose: 'slope', turret: { x: 0.46, w: 44, h: 18, shape: 'casemate' }, gun: { len: 66, cal: 5.6, brake: true }, wheels: 5, wr: 8, skirt: false },
      desc: 'A light open-topped gun on a stretched T-70 hull. It was cheap and gave infantry close fire support.'
    },
    {
      id: 'm24chaffee', name: 'M24 Chaffee', sub: 'Light Tank M24', nation: 'usa', role: 'Light Tank', year: 1943,
      ch: 2, rep: 116, price: 1250, time: 24, steel: 17, research: 38,
      spec: ['5', '18.4 t', '56 km/h', '75 mm gun', '38 mm', '~4,730'],
      art: { t: 'tank', len: 104, hh: 23, nose: 'slope', turret: { x: 0.43, w: 42, h: 19, shape: 'round' }, gun: { len: 60, cal: 5.6, brake: true }, wheels: 5, wr: 9.4, skirt: false },
      desc: 'A new light tank with torsion bars and a 75 mm gun. It was fast, roomy and well liked by its crews.'
    },
    {
      id: 'm10', name: 'M10 Wolverine', sub: '3-inch Gun Motor Carriage M10', nation: 'usa', role: 'Tank Destroyer', year: 1942,
      ch: 2, rep: 126, price: 1650, time: 28, steel: 22, research: 44,
      spec: ['5', '29.6 t', '48 km/h', '76 mm gun', '51 mm', '~6,400'],
      art: { t: 'tank', len: 116, hh: 25, nose: 'slope', turret: { x: 0.46, w: 46, h: 20, shape: 'open' }, gun: { len: 80, cal: 5.8, brake: true }, wheels: 6, wr: 9.0, skirt: false },
      desc: 'A Sherman-based tank hunter with a big open-top turret. Its long gun could knock out most tanks.'
    },
    {
      id: 'cromwell', name: 'Cromwell', sub: 'Cruiser Tank Mk VIII Cromwell IV', nation: 'uk', role: 'Cruiser Tank', year: 1943,
      ch: 2, rep: 130, price: 1900, time: 30, steel: 25, research: 48,
      spec: ['5', '27.9 t', '52 km/h', '75 mm gun', '76 mm', '~3,070'],
      art: { t: 'tank', len: 118, hh: 24, nose: 'slope', turret: { x: 0.43, w: 44, h: 19, shape: 'round' }, gun: { len: 62, cal: 5.6, brake: false }, wheels: 5, wr: 10.2, skirt: false },
      desc: 'A fast British cruiser tank with a low hull and a strong Meteor engine. It was the quickest tank of its day.'
    },
    {
      id: 't3485', name: 'T-34-85', sub: 'T-34-85 Model 1944', nation: 'ussr', role: 'Medium Tank', year: 1943,
      ch: 2, rep: 136, price: 1850, time: 30, steel: 24, research: 50,
      spec: ['5', '32 t', '55 km/h', '85 mm gun', '45 mm', '~25,000'],
      art: { t: 'tank', len: 116, hh: 25, nose: 'slope', turret: { x: 0.44, w: 48, h: 21, shape: 'round' }, gun: { len: 74, cal: 5.8, brake: true }, wheels: 5, wr: 10.2, skirt: false, wideTracks: true },
      desc: 'The T-34 with a bigger three-man turret and a strong 85 mm gun. It closed the gap with newer German tanks.'
    },
    {
      id: 'm18', name: 'M18 Hellcat', sub: '76 mm Gun Motor Carriage M18', nation: 'usa', role: 'Tank Destroyer', year: 1943,
      ch: 2, rep: 146, price: 1750, time: 28, steel: 22, research: 46,
      spec: ['5', '17.7 t', '80 km/h', '76 mm gun', '25 mm', '~2,500'],
      art: { t: 'tank', len: 112, hh: 22, nose: 'slope', turret: { x: 0.46, w: 40, h: 17, shape: 'open' }, gun: { len: 80, cal: 5.8, brake: true }, wheels: 5, wr: 9.8, skirt: false },
      desc: 'The fastest US armored vehicle of the war. It hit hard, then drove away before the enemy could answer.'
    },
    {
      id: 'churchill', name: 'Churchill', sub: 'Infantry Tank Mark VII', nation: 'uk', role: 'Infantry Tank', year: 1940,
      ch: 2, rep: 104, price: 1680, time: 30, steel: 26, research: 46,
      spec: ['5', '40.7 t', '20 km/h', '75 mm gun', '152 mm', '~7,370'],
      art: { t: 'tank', len: 136, hh: 28, nose: 'flat', tail: 'flat', turret: { x: 0.44, w: 44, h: 20, shape: 'box' }, gun: { len: 56, cal: 5.6, brake: false }, wheels: 10, wr: 7.0, skirt: true },
      desc: 'A long, heavy infantry tank with armor over its tracks. It could climb steep hills and cross rough ground.'
    },
    {
      id: 'm4a3e8', name: 'M4A3E8 Easy Eight', sub: 'Sherman with HVSS suspension', nation: 'usa', role: 'Medium Tank', year: 1944,
      ch: 2, rep: 176, price: 2600, time: 35, steel: 31, research: 56,
      spec: ['5', '33.3 t', '42 km/h', '76 mm gun', '108 mm', '~4,540'],
      art: { t: 'tank', len: 118, hh: 27, nose: 'slope', tail: 'round', turret: { x: 0.44, w: 48, h: 22, shape: 'round' }, gun: { len: 76, cal: 5.8, brake: true }, wheels: 6, wr: 9.6, skirt: false, wideTracks: true, feat: ['stow'] },
      desc: 'A late Sherman with wider tracks, a better gun and a roomy turret. The crew added extra armor on the front.'
    },
    {
      id: 'comet', name: 'Comet', sub: 'Cruiser Tank Comet I', nation: 'uk', role: 'Cruiser Tank', year: 1944,
      ch: 2, rep: 158, price: 2400, time: 33, steel: 30, research: 54,
      spec: ['5', '33.3 t', '50 km/h', '77 mm gun', '101 mm', '~1,190'],
      art: { t: 'tank', len: 122, hh: 25, nose: 'slope', turret: { x: 0.43, w: 48, h: 21, shape: 'box' }, gun: { len: 74, cal: 5.8, brake: true }, wheels: 5, wr: 10.2, skirt: false, feat: ['stow'] },
      desc: 'A fast British tank with a new low turret and a strong 77 mm gun. Some crews called it the best British tank of the war.'
    },
    {
      id: 'su100', name: 'SU-100', sub: 'SU-100 Tank Destroyer', nation: 'ussr', role: 'Tank Destroyer', year: 1944,
      ch: 2, rep: 186, price: 2500, time: 34, steel: 30, research: 56,
      spec: ['4', '31.6 t', '48 km/h', '100 mm gun', '75 mm', '~2,300'],
      art: { t: 'tank', len: 116, hh: 24, nose: 'slope', turret: { x: 0.46, w: 46, h: 19, shape: 'casemate' }, gun: { len: 88, cal: 6.1, brake: true }, wheels: 5, wr: 10.2, skirt: false, wideTracks: true },
      desc: 'A T-34 hull with a low casemate and a very long 100 mm gun. It was built to kill heavy tanks.'
    },
    {
      id: 'is2', name: 'IS-2', sub: 'Iosif Stalin IS-2 Model 1944', nation: 'ussr', role: 'Heavy Tank', year: 1943,
      ch: 2, rep: 162, price: 2700, time: 36, steel: 34, research: 58,
      spec: ['4', '46 t', '37 km/h', '122 mm gun', '110 mm', '~3,850'],
      art: { t: 'tank', len: 126, hh: 29, nose: 'slope', turret: { x: 0.44, w: 52, h: 23, shape: 'dome' }, gun: { len: 84, cal: 7.4, brake: true }, wheels: 6, wr: 9.4, skirt: false, wideTracks: true },
      desc: 'A heavy tank with a huge 122 mm gun and a round cast turret. Its gun could break through thick walls.'
    },
    {
      id: 'm26', name: 'M26 Pershing', sub: 'Heavy Tank M26', nation: 'usa', role: 'Heavy Tank', year: 1944,
      ch: 2, rep: 210, price: 3300, time: 39, steel: 38, research: 62,
      spec: ['5', '41.9 t', '40 km/h', '90 mm gun', '102 mm', '~2,200'],
      art: { t: 'tank', len: 124, hh: 28, nose: 'slope', turret: { x: 0.44, w: 50, h: 22, shape: 'round' }, gun: { len: 86, cal: 6.2, brake: true }, wheels: 6, wr: 9.4, skirt: false, wideTracks: true },
      desc: 'A new US heavy tank with a high-velocity 90 mm gun. It came late to the war but was well liked.'
    },
    {
      id: 'is3', name: 'IS-3', sub: 'Iosif Stalin IS-3', nation: 'ussr', role: 'Heavy Tank', year: 1944,
      ch: 5, rep: 342, price: 4200, time: 44, steel: 46, research: 78,
      spec: ['4', '46.5 t', '40 km/h', '122 mm gun', '110 mm', '~2,300'],
      art: { t: 'tank', len: 126, hh: 28, nose: 'pike', turret: { x: 0.43, w: 52, h: 21, shape: 'dome' }, gun: { len: 84, cal: 7.4, brake: true }, wheels: 6, wr: 9.4, skirt: false, wideTracks: true },
      desc: 'A late heavy tank with a pointed "pike" nose and a flattened dome turret. It looked like no other tank.'
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
