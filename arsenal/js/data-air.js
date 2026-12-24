/* GDD 11 roster — aircraft: 18 aircraft. no = GDD roster number. */
(function (root) {
  'use strict';
  root.ArsenalAir = [
    {
      no: 1, id: 'hurricane', name: 'Hurricane', nation: 'uk', role: 'Fighter', year: 1937, ch: 2,
      price: 800, time: 80, steel: 10, lineCost: 90000,
      spec: ['8 x .303 in', 'Rolls-Royce Merlin, 1,030 hp', '~14,487'],
      art: { t: 'plane', len: 100, bh: 16, nose: 'inline', wing: { style: 'thick', span: 30, pos: 0.42 }, tail: 'round', canopy: 'framed', gear: 'retract', engines: 1 },
      desc: 'Won more of the Battle of Britain than the Spitfire'
    },
    {
      no: 2, id: 'bf109', name: 'Bf 109', nation: 'germany', role: 'Fighter', year: 1937, ch: 2,
      price: 830, time: 82, steel: 10, lineCost: 95000,
      spec: ['20 mm + MGs', 'Daimler-Benz DB 601, 1,100 hp', '~35,000'],
      art: { t: 'plane', len: 102, bh: 15, nose: 'inline', wing: { style: 'straight', span: 28, pos: 0.42 }, tail: 'square', canopy: 'framed', gear: 'retract', engines: 1, accent: 'nose' },
      desc: 'Most-produced fighter in history'
    },
    {
      no: 3, id: 'spitfire', name: 'Spitfire', nation: 'uk', role: 'Fighter', year: 1938, ch: 2,
      price: 860, time: 95, steel: 12, lineCost: 120000,
      spec: ['8 x .303 in (later 20 mm)', 'Merlin, 1,470 hp (Mk IX)', '~20,351'],
      art: { t: 'plane', len: 100, bh: 14, nose: 'inline', wing: { style: 'ellipse', span: 30, pos: 0.42 }, tail: 'round', canopy: 'bubble', gear: 'retract', engines: 1 },
      desc: 'The icon of 1940'
    },
    {
      no: 4, id: 'a6m', name: 'A6M Zero', nation: 'japan', role: 'Fighter', year: 1940, ch: 2,
      price: 900, time: 88, steel: 10, lineCost: 110000,
      spec: ['2 x 20 mm + 2 x 7.7 mm', 'Nakajima Sakae, 940 hp', '~10,939'],
      art: { t: 'plane', len: 100, bh: 14, nose: 'radial', wing: { style: 'ellipse', span: 30, pos: 0.42 }, tail: 'round', canopy: 'framed', gear: 'retract', engines: 1 },
      desc: 'Ruled Pacific skies in 1941–42'
    },
    {
      no: 5, id: 'p40', name: 'P-40 Warhawk', nation: 'usa', role: 'Fighter', year: 1939, ch: 2,
      price: 950, time: 90, steel: 11, lineCost: 115000,
      spec: ['6 x .50 in', 'Allison V-1710, 1,150 hp', '~13,738'],
      art: { t: 'plane', len: 104, bh: 16, nose: 'inline', wing: { style: 'straight', span: 28, pos: 0.42 }, tail: 'round', canopy: 'framed', gear: 'retract', engines: 1, feat: ['chin'] },
      desc: 'The Flying Tigers’ shark-mouthed fighter'
    },
    {
      no: 6, id: 'f4f', name: 'F4F Wildcat', nation: 'usa', role: 'Fighter', year: 1940, ch: 2,
      price: 1000, time: 84, steel: 10, lineCost: 100000,
      spec: ['6 x .50 in', 'P&W Twin Wasp, 1,200 hp', '~7,885'],
      art: { t: 'plane', len: 90, bh: 17, nose: 'radial', wing: { style: 'thick', span: 26, pos: 0.42 }, tail: 'round', canopy: 'framed', gear: 'retract', engines: 1 },
      desc: 'Held the Pacific line until better arrived'
    },
    {
      no: 7, id: 'ju87', name: 'Ju 87 Stuka', nation: 'germany', role: 'Dive Bomber', year: 1937, ch: 2,
      price: 1050, time: 80, steel: 11, lineCost: 95000,
      spec: ['2 x 7.92 mm + bombs', 'Junkers Jumo 211, 1,200 hp', '~6,000'],
      art: { t: 'plane', len: 108, bh: 16, nose: 'inline', wing: { style: 'gull', span: 36, pos: 0.40 }, tail: 'square', canopy: 'long', gear: 'spats', engines: 1, feat: ['siren'] },
      desc: 'The screaming dive-bomber of the Blitzkrieg'
    },
    {
      no: 8, id: 'p38', name: 'P-38 Lightning', nation: 'usa', role: 'Fighter', year: 1941, ch: 2,
      price: 1400, time: 120, steel: 15, lineCost: 170000,
      spec: ['20 mm + 4 x .50 in', '2 x Allison, 1,425 hp each', '~10,037'],
      art: { t: 'plane', len: 108, bh: 14, nose: 'inline', wing: { style: 'straight', span: 32, pos: 0.44 }, tail: 'twin', canopy: 'framed', gear: 'retract', engines: 2, feat: ['twinboom'] },
      desc: 'Twin-boom escort; Yamamoto mission, 1943'
    },
    {
      no: 9, id: 'il2', name: 'Il-2 Sturmovik', nation: 'ussr', role: 'Ground Attack', year: 1941, ch: 3,
      price: 1600, time: 140, steel: 17, lineCost: 230000,
      spec: ['2 x 23 mm + rockets', 'Mikulin AM-38, 1,720 hp', '~36,183'],
      art: { t: 'plane', len: 106, bh: 17, nose: 'inline', wing: { style: 'straight', span: 30, pos: 0.40 }, tail: 'round', canopy: 'long', gear: 'retract', engines: 1, feat: ['armor'] },
      desc: 'Most-produced combat aircraft ever'
    },
    {
      no: 10, id: 'yak9', name: 'Yak-9', nation: 'ussr', role: 'Fighter', year: 1942, ch: 3,
      price: 1800, time: 130, steel: 14, lineCost: 220000,
      spec: ['20 mm + 12.7 mm', 'Klimov VK-105, 1,180 hp', '~16,769'],
      art: { t: 'plane', len: 98, bh: 14, nose: 'inline', wing: { style: 'straight', span: 27, pos: 0.42 }, tail: 'round', canopy: 'bubble', gear: 'retract', engines: 1 },
      desc: 'Backbone of the Soviet fighter force'
    },
    {
      no: 11, id: 'p51', name: 'P-51 Mustang', nation: 'usa', role: 'Fighter', year: 1942, ch: 3,
      price: 4200, time: 300, steel: 22, lineCost: 300000,
      spec: ['6 x .50 in', 'Packard Merlin, 1,720 hp', '~15,000'],
      art: { t: 'plane', len: 106, bh: 14, nose: 'inline', wing: { style: 'straight', span: 28, pos: 0.43 }, tail: 'square', canopy: 'bubble', gear: 'retract', engines: 1, feat: ['scoop'] },
      desc: 'The escort that took bombers to Berlin and back'
    },
    {
      no: 12, id: 'f4u', name: 'F4U Corsair', nation: 'usa', role: 'Fighter', year: 1942, ch: 3,
      price: 4400, time: 230, steel: 20, lineCost: 330000,
      spec: ['6 x .50 in', 'P&W Double Wasp, 2,000 hp', '~12,571'],
      art: { t: 'plane', len: 104, bh: 16, nose: 'radial', wing: { style: 'gull', span: 32, pos: 0.42 }, tail: 'square', canopy: 'framed', gear: 'retract', engines: 1 },
      desc: 'Bent-wing carrier and island fighter'
    },
    {
      no: 13, id: 'p47', name: 'P-47 Thunderbolt', nation: 'usa', role: 'Fighter', year: 1942, ch: 3,
      price: 4600, time: 220, steel: 20, lineCost: 300000,
      spec: ['8 x .50 in', 'P&W Double Wasp, 2,000 hp', '~15,636'],
      art: { t: 'plane', len: 106, bh: 19, nose: 'radial', wing: { style: 'straight', span: 30, pos: 0.42 }, tail: 'square', canopy: 'bubble', gear: 'retract', engines: 1 },
      desc: 'The seven-ton "Jug" — fighter and tank-buster'
    },
    {
      no: 14, id: 'b17', name: 'B-17 Flying Fortress', nation: 'usa', role: 'Heavy Bomber', year: 1938, ch: 3, prestige: true,
      price: 6500, time: 420, steel: 34, lineCost: 420000,
      spec: ['13 x .50 in (prestige build)', '4 x Wright Cyclone, 1,200 hp each', '12,731'],
      art: { t: 'plane', len: 138, bh: 21, nose: 'glass', wing: { style: 'long', span: 32, pos: 0.44 }, tail: 'tall', canopy: 'greenhouse', gear: 'retract', engines: 4 },
      desc: 'Daylight bomber of the Eighth Air Force'
    },
    {
      no: 15, id: 'lancaster', name: 'Avro Lancaster', nation: 'uk', role: 'Heavy Bomber', year: 1942, ch: 4, prestige: true,
      price: 8000, time: 480, steel: 38, lineCost: 520000,
      spec: ['8 x .303 in (prestige build)', '4 x Merlin, 1,280 hp each', '7,377'],
      art: { t: 'plane', len: 138, bh: 19, nose: 'glass', wing: { style: 'long', span: 30, pos: 0.42 }, tail: 'twin', canopy: 'greenhouse', gear: 'retract', engines: 4 },
      desc: 'Night bomber; carried the 22,000 lb Grand Slam'
    },
    {
      no: 16, id: 'me262', name: 'Me 262', nation: 'germany', role: 'Jet Fighter', year: 1944, ch: 4,
      price: 9000, time: 500, steel: 34, lineCost: 640000,
      spec: ['4 x 30 mm', '2 x Junkers Jumo 004 jets', '~1,400'],
      art: { t: 'plane', len: 110, bh: 15, nose: 'jet', wing: { style: 'straight', span: 26, pos: 0.42 }, tail: 'tall', canopy: 'bubble', gear: 'retract', engines: 2, jets: true },
      desc: 'First operational jet fighter — too late to matter'
    },
    {
      no: 17, id: 'f86', name: 'F-86 Sabre', nation: 'usa', role: 'Jet Fighter', year: 1949, ch: 5,
      price: 14000, time: 600, steel: 40, lineCost: 900000,
      spec: ['6 x .50 in', 'GE J47 jet', '~9,860'],
      art: { t: 'plane', len: 106, bh: 14, nose: 'jet', wing: { style: 'straight', span: 25, pos: 0.43 }, tail: 'square', canopy: 'bubble', gear: 'retract', engines: 1, jets: true },
      desc: 'Post-war epilogue: Korean War jet, labeled as such'
    },
    {
      no: 18, id: 'mig15', name: 'MiG-15', nation: 'ussr', role: 'Jet Fighter', year: 1949, ch: 5,
      price: 15000, time: 580, steel: 38, lineCost: 850000,
      spec: ['37 mm + 2 x 23 mm', 'Klimov VK-1 jet', '~12,000'],
      art: { t: 'plane', len: 102, bh: 15, nose: 'jet', wing: { style: 'straight', span: 24, pos: 0.42 }, tail: 'square', canopy: 'bubble', gear: 'retract', engines: 1, jets: true },
      desc: 'Post-war epilogue: the Sabre’s great rival'
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
