/* Sky Foundry roster: 18 aircraft. */
(function (root) {
  'use strict';
  root.ArsenalAir = [
    {
      id: 'bf109', name: 'Bf 109', sub: 'Messerschmitt Bf 109G Gustav', nation: 'germany', role: 'Fighter', year: 1936,
      ch: 3, rep: 90, price: 900, time: 20, steel: 10, research: 26,
      spec: ['1', '640 km/h', '850 km', '1×20 mm, 2×13 mm', 'Light bombs', '~33,000'],
      art: { t: 'plane', len: 102, bh: 15, nose: 'inline', wing: { style: 'straight', span: 28, pos: 0.42 }, tail: 'square', canopy: 'framed', gear: 'retract', engines: 1, accent: 'nose' },
      desc: 'A slim, fast fighter with a pointed nose. It fought from the first day to the last.'
    },
    {
      id: 'hurricane', name: 'Hurricane', sub: 'Hawker Hurricane Mk II', nation: 'uk', role: 'Fighter', year: 1937,
      ch: 3, rep: 94, price: 920, time: 20, steel: 10, research: 26,
      spec: ['1', '550 km/h', '950 km', '4×20 mm', '500 kg', '~14,500'],
      art: { t: 'plane', len: 100, bh: 16, nose: 'inline', wing: { style: 'thick', span: 30, pos: 0.42 }, tail: 'round', canopy: 'framed', gear: 'retract', engines: 1 },
      desc: 'A strong, steady fighter with a thick wing. It was easy to repair and carried many guns.'
    },
    {
      id: 'ju87', name: 'Ju 87 Stuka', sub: 'Junkers Ju 87B Stuka', nation: 'germany', role: 'Dive Bomber', year: 1936,
      ch: 3, rep: 98, price: 1000, time: 21, steel: 11, research: 28,
      spec: ['2', '390 km/h', '500 km', '2×7.92 mm', '500 kg bomb', '~6,000'],
      art: { t: 'plane', len: 108, bh: 16, nose: 'inline', wing: { style: 'gull', span: 36, pos: 0.40 }, tail: 'square', canopy: 'long', gear: 'spats', engines: 1, feat: ['siren'] },
      desc: 'A dive bomber with bent "gull" wings and fixed wheels. It dropped its bomb while pointing straight down.'
    },
    {
      id: 'p40', name: 'P-40 Warhawk', sub: 'Curtiss P-40E Warhawk', nation: 'usa', role: 'Fighter', year: 1939,
      ch: 3, rep: 104, price: 1050, time: 21, steel: 11, research: 30,
      spec: ['1', '580 km/h', '1,150 km', '6×12.7 mm', '450 kg', '~13,700'],
      art: { t: 'plane', len: 104, bh: 16, nose: 'inline', wing: { style: 'straight', span: 28, pos: 0.42 }, tail: 'round', canopy: 'framed', gear: 'retract', engines: 1, feat: ['chin'] },
      desc: 'A tough fighter with a big radiator under its nose. It was strong in a dive and carried six heavy machine guns.'
    },
    {
      id: 'd3a', name: 'D3A Val', sub: 'Aichi D3A1 Dive Bomber', nation: 'japan', role: 'Dive Bomber', year: 1940,
      ch: 3, rep: 108, price: 1100, time: 22, steel: 12, research: 30,
      spec: ['2', '430 km/h', '1,350 km', '3×7.7 mm', '370 kg bomb', '~1,490'],
      art: { t: 'plane', len: 100, bh: 15, nose: 'radial', wing: { style: 'ellipse', span: 30, pos: 0.42 }, tail: 'round', canopy: 'long', gear: 'spats', engines: 1 },
      desc: 'A carrier dive bomber with fixed, covered wheels. It took part in the attack on Pearl Harbor.'
    },
    {
      id: 'spitfire', name: 'Spitfire', sub: 'Supermarine Spitfire Mk IX', nation: 'uk', role: 'Fighter', year: 1938,
      ch: 3, rep: 112, price: 1500, time: 25, steel: 14, research: 36,
      spec: ['1', '650 km/h', '700 km', '2×20 mm, 2×12.7 mm', '500 kg', '~20,300'],
      art: { t: 'plane', len: 100, bh: 14, nose: 'inline', wing: { style: 'ellipse', span: 30, pos: 0.42 }, tail: 'round', canopy: 'bubble', gear: 'retract', engines: 1 },
      desc: 'A graceful fighter with curved wings. It could turn tightly and climb fast.'
    },
    {
      id: 'il2', name: 'Il-2 Sturmovik', sub: 'Ilyushin Il-2M Sturmovik', nation: 'ussr', role: 'Ground Attack', year: 1941,
      ch: 3, rep: 122, price: 1350, time: 24, steel: 14, research: 34,
      spec: ['2', '410 km/h', '720 km', '2×23 mm, 2×7.62 mm', '600 kg + rockets', '~36,000'],
      art: { t: 'plane', len: 106, bh: 17, nose: 'inline', wing: { style: 'straight', span: 30, pos: 0.40 }, tail: 'round', canopy: 'long', gear: 'retract', engines: 1, feat: ['armor'] },
      desc: 'A flying tank built to hit ground targets. Its armored tub protected the pilot and engine.'
    },
    {
      id: 'fw190', name: 'Fw 190', sub: 'Focke-Wulf Fw 190A', nation: 'germany', role: 'Fighter', year: 1941,
      ch: 3, rep: 128, price: 1600, time: 26, steel: 15, research: 38,
      spec: ['1', '650 km/h', '800 km', '2×20 mm, 2×7.92 mm', '500 kg', '~20,000'],
      art: { t: 'plane', len: 96, bh: 17, nose: 'radial', wing: { style: 'straight', span: 28, pos: 0.42 }, tail: 'square', canopy: 'framed', gear: 'retract', engines: 1 },
      desc: 'A compact fighter with a round engine nose. It was strong and could take a lot of damage.'
    },
    {
      id: 'a6m', name: 'A6M Zero', sub: 'Mitsubishi A6M2 Zero', nation: 'japan', role: 'Fighter', year: 1940,
      ch: 3, rep: 132, price: 1700, time: 26, steel: 15, research: 40,
      spec: ['1', '530 km/h', '1,850 km', '2×20 mm, 2×7.7 mm', '250 kg', '~10,900'],
      art: { t: 'plane', len: 100, bh: 14, nose: 'radial', wing: { style: 'ellipse', span: 30, pos: 0.42 }, tail: 'round', canopy: 'framed', gear: 'retract', engines: 1 },
      desc: 'A light, very agile fighter with a long range. It could out-turn most enemies early in the war.'
    },
    {
      id: 'mc202', name: 'Macchi C.202', sub: 'Macchi C.202 Folgore', nation: 'italy', role: 'Fighter', year: 1941,
      ch: 3, rep: 142, price: 1750, time: 26, steel: 15, research: 40,
      spec: ['1', '600 km/h', '760 km', '2×12.7 mm, 2×7.7 mm', '100 kg', '~1,150'],
      art: { t: 'plane', len: 98, bh: 14, nose: 'inline', wing: { style: 'straight', span: 28, pos: 0.42 }, tail: 'round', canopy: 'framed', gear: 'retract', engines: 1 },
      desc: 'A clean Italian fighter with a licence-built engine. Pilots said it was a joy to fly.'
    },
    {
      id: 'p47', name: 'P-47 Thunderbolt', sub: 'Republic P-47D Thunderbolt', nation: 'usa', role: 'Fighter', year: 1942,
      ch: 3, rep: 138, price: 2000, time: 28, steel: 17, research: 42,
      spec: ['1', '690 km/h', '1,300 km', '8×12.7 mm', '1,100 kg', '~15,600'],
      art: { t: 'plane', len: 106, bh: 19, nose: 'radial', wing: { style: 'straight', span: 30, pos: 0.42 }, tail: 'square', canopy: 'bubble', gear: 'retract', engines: 1 },
      desc: 'A big, heavy fighter that could dive very fast. It carried eight machine guns and a large bomb load.'
    },
    {
      id: 'mosquito', name: 'Mosquito', sub: 'de Havilland Mosquito FB Mk VI', nation: 'uk', role: 'Fighter-Bomber', year: 1942,
      ch: 3, rep: 150, price: 2400, time: 31, steel: 20, research: 48,
      spec: ['2', '610 km/h', '1,900 km', '4×20 mm, 4×7.7 mm', '1,800 kg', '~7,780'],
      art: { t: 'plane', len: 114, bh: 15, nose: 'inline', wing: { style: 'straight', span: 24, pos: 0.42 }, tail: 'square', canopy: 'framed', gear: 'retract', engines: 2 },
      desc: 'A fast twin-engine plane built mostly of wood. It was so quick that enemy fighters often could not catch it.'
    },
    {
      id: 'yak9', name: 'Yak-9', sub: 'Yakovlev Yak-9', nation: 'ussr', role: 'Fighter', year: 1942,
      ch: 3, rep: 156, price: 1900, time: 27, steel: 16, research: 42,
      spec: ['1', '590 km/h', '850 km', '1×20 mm, 1×12.7 mm', '100 kg', '~16,700'],
      art: { t: 'plane', len: 98, bh: 14, nose: 'inline', wing: { style: 'straight', span: 27, pos: 0.42 }, tail: 'round', canopy: 'bubble', gear: 'retract', engines: 1 },
      desc: 'A light Soviet fighter built for the close fight. It was quick to turn and easy to build.'
    },
    {
      id: 'p51', name: 'P-51 Mustang', sub: 'North American P-51D Mustang', nation: 'usa', role: 'Fighter', year: 1942,
      ch: 3, rep: 166, price: 2500, time: 31, steel: 19, research: 48,
      spec: ['1', '700 km/h', '2,700 km', '6×12.7 mm', '900 kg', '~15,000'],
      art: { t: 'plane', len: 106, bh: 14, nose: 'inline', wing: { style: 'straight', span: 28, pos: 0.43 }, tail: 'square', canopy: 'bubble', gear: 'retract', engines: 1, feat: ['scoop'] },
      desc: 'A long-range fighter with a clear bubble canopy. It could escort bombers all the way to their targets.'
    },
    {
      id: 'g4m', name: 'G4M Betty', sub: 'Mitsubishi G4M1 Type 1 Bomber', nation: 'japan', role: 'Medium Bomber', year: 1941,
      ch: 3, rep: 178, price: 2800, time: 33, steel: 24, research: 54,
      spec: ['7', '430 km/h', '2,800 km', '4×20 mm, 1×7.7 mm', '800 kg or torpedo', '~2,440'],
      art: { t: 'plane', len: 126, bh: 18, nose: 'glass', wing: { style: 'straight', span: 28, pos: 0.42 }, tail: 'round', canopy: 'greenhouse', gear: 'retract', engines: 2, feat: ['torpedo'] },
      desc: 'A fast twin-engine bomber with a long range. It could carry a torpedo for attacks on ships.'
    },
    {
      id: 'lancaster', name: 'Lancaster', sub: 'Avro Lancaster B.I', nation: 'uk', role: 'Heavy Bomber', year: 1942,
      ch: 3, rep: 196, price: 3600, time: 38, steel: 30, research: 62,
      spec: ['7', '450 km/h', '4,000 km', '8×7.7 mm', '6,350 kg bombs', '~7,377'],
      art: { t: 'plane', len: 138, bh: 19, nose: 'glass', wing: { style: 'long', span: 30, pos: 0.42 }, tail: 'twin', canopy: 'greenhouse', gear: 'retract', engines: 4 },
      desc: 'A four-engine night bomber with twin tail fins. It carried the largest bombs of the war.'
    },
    {
      id: 'b17', name: 'B-17 Flying Fortress', sub: 'Boeing B-17G Flying Fortress', nation: 'usa', role: 'Heavy Bomber', year: 1936,
      ch: 3, rep: 214, price: 4100, time: 40, steel: 32, research: 66,
      spec: ['10', '460 km/h', '3,200 km', '13×12.7 mm', '2,700 kg bombs', '~12,730'],
      art: { t: 'plane', len: 138, bh: 21, nose: 'glass', wing: { style: 'long', span: 32, pos: 0.44 }, tail: 'tall', canopy: 'greenhouse', gear: 'retract', engines: 4 },
      desc: 'A four-engine day bomber with guns on every side. It was famous for bringing its crews home shot up.'
    },
    {
      id: 'me262', name: 'Me 262', sub: 'Messerschmitt Me 262A Schwalbe', nation: 'germany', role: 'Jet Fighter', year: 1944,
      ch: 5, rep: 336, price: 5200, time: 44, steel: 44, research: 82,
      spec: ['1', '900 km/h', '1,050 km', '4×30 mm', 'Rockets', '~1,430'],
      art: { t: 'plane', len: 110, bh: 15, nose: 'jet', wing: { style: 'straight', span: 26, pos: 0.42 }, tail: 'tall', canopy: 'bubble', gear: 'retract', engines: 2, jets: true },
      desc: 'The first jet fighter to fly in combat. Its speed let it strike and get away before propellers could catch it.'
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
