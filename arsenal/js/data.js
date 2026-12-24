/* Arsenal: WW2 Tank Factory — merged roster and lookups (v1.2.1, GDD roster, rising prices and blueprint ladder). */
(function (root) {
  'use strict';
  var core = root.ArsenalCore;
  var raw = [].concat(
    root.ArsenalTanksAxis || [],
    root.ArsenalTanksAllies1 || [],
    root.ArsenalTanksAllies2 || [],
    root.ArsenalAir || [],
    root.ArsenalSea || []
  );
  delete root.ArsenalTanksAxis;
  delete root.ArsenalTanksAllies1;
  delete root.ArsenalTanksAllies2;
  delete root.ArsenalAir;
  delete root.ArsenalSea;

  /* GDD 13: spec cards come from the roster tables. Each class shows only the columns the GDD lists for it. */
  var SPEC_LABELS = {
    tank: ['Main gun', 'Armor', 'Engine', 'Built'],
    plane: ['Armament', 'Engine', 'Built'],
    ship: ['Main armament', 'Belt / armor', 'Propulsion']
  };

  /* GDD 14 research curve: cost and time ranges per chapter. Assigned across the chapter's vehicles in roster order. */
  var RESEARCH_CURVE = {
    1: [0, 4000, 30, 300],
    2: [15000, 60000, 900, 7200],
    3: [80000, 350000, 7200, 28800],
    4: [400000, 1500000, 28800, 86400],
    5: [1000000, 2500000, 43200, 129600]
  };

  function factoryFor(cls, ch) {
    if (cls === 'tank') return ch === 1 ? 'works1' : (ch === 2 ? 'works2' : (ch === 3 ? 'works3' : 'works4'));
    if (cls === 'plane') return ch >= 5 ? 'hangar' : 'sky';
    return 'naval';
  }

  var ROSTER = raw.map(function (v) {
    var cls = v.art.t === 'tank' ? 'tank' : (v.art.t === 'plane' ? 'plane' : 'ship');
    v.cls = cls;
    v.factory = factoryFor(cls, v.ch);
    v.clsName = core.CLASSES[cls].one;
    v.nationName = core.NATIONS[v.nation].name;
    v.fullName = v.name;
    v.specRows = v.spec.map(function (val, i) { return [SPEC_LABELS[cls][i], val]; });
    v.key = v.id;
    v.prestige = !!v.prestige;
    return v;
  });

  var VEH = {};
  ROSTER.forEach(function (v) { VEH[v.id] = v; });

  var BY_CLASS = { tank: [], plane: [], ship: [] };
  ROSTER.forEach(function (v) { BY_CLASS[v.cls].push(v); });
  Object.keys(BY_CLASS).forEach(function (c) { BY_CLASS[c].sort(function (a, b) { return a.no - b.no; }); });

  /* GDD 14 gates: "previous vehicle researched". PREV[id] is the vehicle before it in its class tree. */
  var PREV = {};
  Object.keys(BY_CLASS).forEach(function (c) {
    BY_CLASS[c].forEach(function (v, i) { PREV[v.id] = i > 0 ? BY_CLASS[c][i - 1].id : null; });
  });

  /* Research cost and time inside the GDD chapter ranges (Ch1 free-first 30 s ... Epilogue 12-36 h). */
  (function assignResearch() {
    for (var ch = 1; ch <= 5; ch++) {
      var list = ROSTER.filter(function (v) { return v.ch === ch; }).sort(function (a, b) {
        var ca = a.cls === 'tank' ? 0 : (a.cls === 'plane' ? 1 : 2), cb = b.cls === 'tank' ? 0 : (b.cls === 'plane' ? 1 : 2);
        return ca - cb || a.no - b.no;
      });
      var r = RESEARCH_CURVE[ch];
      list.forEach(function (v, k) {
        var t = list.length > 1 ? k / (list.length - 1) : 0;
        v.rcost = Math.round((r[0] + (r[1] - r[0]) * t) / 500) * 500;
        v.research = Math.max(30, Math.round((r[2] + (r[3] - r[2]) * t) / 30) * 30);
      });
    }
  })();

  /* v1.2.1: every blueprint after the free Panzer II must cost more than the Mk III of the model before it
     in its class tree. The curve above already does this; this guard keeps it true after any data edit. */
  (function lockBlueprintLadder() {
    Object.keys(BY_CLASS).forEach(function (c) {
      BY_CLASS[c].forEach(function (v, i) {
        if (i === 0) return;
        var floor = core.H.tierCost(BY_CLASS[c][i - 1], 3);
        if (v.rcost <= floor) {
          var max = RESEARCH_CURVE[v.ch][1];
          v.rcost = Math.min(max, Math.ceil((floor + 1) / 500) * 500);
        }
      });
    });
  })();

  var BY_FACTORY = {};
  core.FACTORY_ORDER.forEach(function (f) { BY_FACTORY[f] = []; });
  ROSTER.forEach(function (v) { BY_FACTORY[v.factory].push(v); });
  Object.keys(BY_FACTORY).forEach(function (f) {
    BY_FACTORY[f].sort(function (a, b) { return a.ch - b.ch || a.no - b.no; });
  });

  var BY_NATION = {};
  core.NATION_ORDER.forEach(function (n) { BY_NATION[n] = []; });
  ROSTER.forEach(function (v) { BY_NATION[v.nation].push(v); });
  Object.keys(BY_NATION).forEach(function (n) {
    BY_NATION[n].sort(function (a, b) { return a.ch - b.ch || a.no - b.no; });
  });

  var PRESTIGE_IDS = ROSTER.filter(function (v) { return v.prestige; }).map(function (v) { return v.id; });

  function checkRoster() {
    var errors = [];
    if (ROSTER.length !== 70) errors.push('Roster has ' + ROSTER.length + ' vehicles, expected 70');
    if (BY_CLASS.tank.length !== 40) errors.push('Tanks: ' + BY_CLASS.tank.length + ', expected 40');
    if (BY_CLASS.plane.length !== 18) errors.push('Aircraft: ' + BY_CLASS.plane.length + ', expected 18');
    if (BY_CLASS.ship.length !== 12) errors.push('Naval: ' + BY_CLASS.ship.length + ', expected 12');
    var chTanks = [0, 0, 0, 0, 0, 0], chPlanes = [0, 0, 0, 0, 0, 0], chShips = [0, 0, 0, 0, 0, 0];
    var seen = {};
    ROSTER.forEach(function (v) {
      if (seen[v.id]) errors.push('Duplicate id ' + v.id);
      seen[v.id] = true;
      if (!core.NATIONS[v.nation]) errors.push(v.id + ' has unknown nation');
      if (!v.desc || !v.spec || v.spec.length !== SPEC_LABELS[v.cls].length) errors.push(v.id + ' has bad spec');
      if (!(v.price > 0 && v.time > 0 && v.research > 0 && v.lineCost > 0)) errors.push(v.id + ' has bad numbers');
      if (!(v.rcost >= 0)) errors.push(v.id + ' has bad research cost');
      if (!core.FACTORIES[v.factory]) errors.push(v.id + ' has unknown factory');
      if (v.cls === 'tank') chTanks[v.ch]++; else if (v.cls === 'plane') chPlanes[v.ch]++; else chShips[v.ch]++;
      if (v.prestige && v.ch < 3) errors.push(v.id + ' is a prestige build too early');
    });
    /* v1.2.1: free first blueprint only; blueprint cost above the previous model's Mk III; prices, market prices and margins rise down each tree. */
    Object.keys(BY_CLASS).forEach(function (c) {
      BY_CLASS[c].forEach(function (v, i) {
        if (v.rcost === 0 && v.id !== 'panzer2') errors.push(v.id + ' blueprint is free; only Panzer II is free');
        if (i === 0) return;
        var p = BY_CLASS[c][i - 1];
        if (!(v.rcost > core.H.tierCost(p, 3))) errors.push(v.id + ' blueprint $' + v.rcost + ' is not above ' + p.id + ' Mk III $' + core.H.tierCost(p, 3));
        if (!(v.price > p.price)) errors.push(v.id + ' price $' + v.price + ' is not above ' + p.id + ' $' + p.price);
        if (!(core.H.priceAt(v, 1) > core.H.priceAt(p, 1))) errors.push(v.id + ' market price is not above ' + p.id);
        if (!((core.H.priceAt(v, 1) - v.price) > (core.H.priceAt(p, 1) - p.price))) errors.push(v.id + ' margin is not above ' + p.id);
      });
    });
    if (chTanks.join(',') !== '0,10,10,9,11,0') errors.push('Tank chapters: ' + chTanks.join(','));
    if (chPlanes.join(',') !== '0,0,8,6,2,2') errors.push('Aircraft chapters: ' + chPlanes.join(','));
    if (chShips.join(',') !== '0,0,0,6,6,0') errors.push('Naval chapters: ' + chShips.join(','));
    return errors;
  }

  root.ArsenalData = {
    CORE: core,
    ROSTER: ROSTER,
    VEH: VEH,
    BY_FACTORY: BY_FACTORY,
    BY_NATION: BY_NATION,
    BY_CLASS: BY_CLASS,
    NATIONS: core.NATIONS,
    NATION_ORDER: core.NATION_ORDER,
    CLASSES: core.CLASSES,
    FACTORIES: core.FACTORIES,
    FACTORY_ORDER: core.FACTORY_ORDER,
    CHAPTERS: core.CHAPTERS,
    CONTRACT_TYPES: core.CONTRACT_TYPES,
    TIERS: core.TIERS,
    SIM: core.SIM,
    H: core.H,
    PREV: PREV,
    PRESTIGE_IDS: PRESTIGE_IDS,
    RESEARCH_CURVE: RESEARCH_CURVE,
    SPEC_LABELS: SPEC_LABELS,
    checkRoster: checkRoster
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ArsenalData;
})(typeof window !== 'undefined' ? window : globalThis);
