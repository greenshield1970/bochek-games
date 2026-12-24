/* GDD 10 roster — Soviet and French tanks: 10 vehicles. no = GDD roster number. */
(function (root) {
  'use strict';
  root.ArsenalTanksAllies1 = [
    {
      no: 2, id: 't26', name: 'T-26', nation: 'ussr', role: 'Light Tank', year: 1931, ch: 1,
      price: 140, time: 24, steel: 5, lineCost: 3600,
      spec: ['45 mm', '15 mm', '90 hp petrol', '~11,218'],
      art: { t: 'tank', len: 88, hh: 21, nose: 'flat', turret: { x: 0.42, w: 32, h: 16, shape: 'box' }, gun: { len: 50, cal: 3.8, brake: false }, wheels: 4, wr: 8.4, skirt: false },
      desc: 'Most-produced tank of the 1930s'
    },
    {
      no: 3, id: 'bt7', name: 'BT-7', nation: 'ussr', role: 'Light Tank', year: 1935, ch: 1,
      price: 150, time: 26, steel: 6, lineCost: 4000,
      spec: ['45 mm', '22 mm', '450 hp petrol', '~5,328'],
      art: { t: 'tank', len: 104, hh: 21, nose: 'slope', turret: { x: 0.43, w: 32, h: 15, shape: 'round' }, gun: { len: 50, cal: 3.8, brake: false }, wheels: 4, wr: 11, skirt: false },
      desc: 'Fast cavalry tank; fought at Khalkhin Gol'
    },
    {
      no: 7, id: 'charb1', name: 'Char B1', nation: 'france', role: 'Heavy Tank', year: 1936, ch: 1,
      price: 360, time: 50, steel: 11, lineCost: 8500,
      spec: ['75 mm + 47 mm', '60 mm', '307 hp petrol', '~405'],
      art: { t: 'tank', len: 118, hh: 30, nose: 'round', tail: 'round', turret: { x: 0.48, w: 34, h: 19, shape: 'round' }, gun: { len: 44, cal: 4.0, brake: false }, hullGun: { len: 38, cal: 5.2, x: 0.24 }, wheels: 6, wr: 10, skirt: false, feat: ['hullGun'] },
      desc: 'Out-armored its 1940 opponents, too few in number'
    },
    {
      no: 12, id: 'kv1', name: 'KV-1', nation: 'ussr', role: 'Heavy Tank', year: 1939, ch: 2,
      price: 700, time: 80, steel: 16, lineCost: 52000,
      spec: ['76.2 mm', '90 mm', '500 hp diesel', '~5,219'],
      art: { t: 'tank', len: 122, hh: 30, nose: 'flat', turret: { x: 0.43, w: 46, h: 22, shape: 'box' }, gun: { len: 62, cal: 5.6, brake: false }, wheels: 6, wr: 9.4, skirt: false, wideTracks: true },
      desc: 'Shock of Barbarossa; German guns bounced off'
    },
    {
      no: 13, id: 't34', name: 'T-34/76', nation: 'ussr', role: 'Medium Tank', year: 1940, ch: 2,
      price: 900, time: 90, steel: 18, lineCost: 45000,
      spec: ['76.2 mm', '45 mm sloped', '500 hp diesel', '~35,120'],
      art: { t: 'tank', len: 116, hh: 25, nose: 'slope', turret: { x: 0.44, w: 42, h: 19, shape: 'round' }, gun: { len: 64, cal: 5.6, brake: false }, wheels: 5, wr: 10.2, skirt: false, wideTracks: true },
      desc: 'The sloped-armor shock of 1941'
    },
    {
      no: 23, id: 'su100', name: 'SU-100', nation: 'ussr', role: 'Tank Destroyer', year: 1944, ch: 3,
      price: 1700, time: 150, steel: 22, lineCost: 150000,
      spec: ['100 mm', '45 mm sloped', '500 hp diesel', '~2,335'],
      art: { t: 'tank', len: 116, hh: 24, nose: 'slope', turret: { x: 0.46, w: 46, h: 19, shape: 'casemate' }, gun: { len: 88, cal: 6.1, brake: true }, wheels: 5, wr: 10.2, skirt: false, wideTracks: true },
      desc: 'Tank destroyer that reached Berlin'
    },
    {
      no: 26, id: 'isu152', name: 'ISU-152', nation: 'ussr', role: 'Assault Gun', year: 1943, ch: 3,
      price: 2500, time: 210, steel: 30, lineCost: 200000,
      spec: ['152 mm howitzer', '90 mm', '520 hp diesel', '~2,520'],
      art: { t: 'tank', len: 130, hh: 30, nose: 'slope', turret: { x: 0.46, w: 52, h: 24, shape: 'casemate' }, gun: { len: 82, cal: 8.2, brake: true }, wheels: 6, wr: 9.4, skirt: false, wideTracks: true },
      desc: '"Beast killer" — its shells tore turrets off'
    },
    {
      no: 27, id: 't3485', name: 'T-34-85', nation: 'ussr', role: 'Medium Tank', year: 1944, ch: 3,
      price: 1500, time: 130, steel: 20, lineCost: 130000,
      spec: ['85 mm', '45 mm sloped', '500 hp diesel', '~22,559'],
      art: { t: 'tank', len: 116, hh: 25, nose: 'slope', turret: { x: 0.44, w: 48, h: 21, shape: 'round' }, gun: { len: 74, cal: 5.8, brake: true }, wheels: 5, wr: 10.2, skirt: false, wideTracks: true },
      desc: 'The T-34 perfected; led the drive west'
    },
    {
      no: 32, id: 'is2', name: 'IS-2', nation: 'ussr', role: 'Heavy Tank', year: 1944, ch: 4,
      price: 3300, time: 235, steel: 30, lineCost: 560000,
      spec: ['122 mm', '100 mm', '520 hp diesel', '3,854'],
      art: { t: 'tank', len: 126, hh: 29, nose: 'slope', turret: { x: 0.44, w: 52, h: 23, shape: 'dome' }, gun: { len: 84, cal: 7.4, brake: true }, wheels: 6, wr: 9.4, skirt: false, wideTracks: true },
      desc: 'Breakthrough heavy; first into Berlin'
    },
    {
      no: 36, id: 'is3', name: 'IS-3', nation: 'ussr', role: 'Heavy Tank', year: 1945, ch: 4,
      price: 4600, time: 300, steel: 34, lineCost: 640000,
      spec: ['122 mm', '120 mm pike nose', '520 hp diesel', '2,311'],
      art: { t: 'tank', len: 126, hh: 28, nose: 'pike', turret: { x: 0.43, w: 52, h: 21, shape: 'dome' }, gun: { len: 84, cal: 7.4, brake: true }, wheels: 6, wr: 9.4, skirt: false, wideTracks: true },
      desc: 'Shocked Allied observers at the 1945 Berlin parade'
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
