/* Arsenal: WW2 Tank Factory — merged roster and lookups. */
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

  var SPEC_LABELS = {
    tank: ['Crew', 'Weight', 'Top speed', 'Main gun', 'Armor', 'Built'],
    plane: ['Crew', 'Top speed', 'Range', 'Guns', 'Bombs', 'Built'],
    ship: ['Complement', 'Displacement', 'Speed', 'Guns', 'Launched', 'Built']
  };

  var ROSTER = raw.map(function (v) {
    var cls = v.art.t === 'tank' ? 'tank' : (v.art.t === 'plane' ? 'plane' : 'ship');
    var factory = cls === 'tank' ? (v.nation === 'germany' || v.nation === 'japan' ? 'panzer' : 'allied') : (cls === 'plane' ? 'sky' : 'naval');
    v.cls = cls;
    v.factory = factory;
    v.clsName = core.CLASSES[cls].one;
    v.nationName = core.NATIONS[v.nation].name;
    v.fullName = v.sub || v.name;
    v.specRows = v.spec.map(function (val, i) { return [SPEC_LABELS[cls][i], val]; });
    v.key = v.id;
    return v;
  });

  var VEH = {};
  ROSTER.forEach(function (v) { VEH[v.id] = v; });

  var BY_FACTORY = { panzer: [], allied: [], sky: [], naval: [] };
  ROSTER.forEach(function (v) { BY_FACTORY[v.factory].push(v); });
  Object.keys(BY_FACTORY).forEach(function (f) {
    BY_FACTORY[f].sort(function (a, b) { return a.rep - b.rep || a.price - b.price; });
  });

  var BY_NATION = {};
  core.NATION_ORDER.forEach(function (n) { BY_NATION[n] = []; });
  ROSTER.forEach(function (v) { BY_NATION[v.nation].push(v); });

  var BY_CLASS = { tank: [], plane: [], ship: [] };
  ROSTER.forEach(function (v) { BY_CLASS[v.cls].push(v); });

  function checkRoster() {
    var errors = [];
    if (ROSTER.length !== 70) errors.push('Roster has ' + ROSTER.length + ' vehicles, expected 70');
    if (BY_CLASS.tank.length !== 40) errors.push('Tanks: ' + BY_CLASS.tank.length + ', expected 40');
    if (BY_CLASS.plane.length !== 18) errors.push('Aircraft: ' + BY_CLASS.plane.length + ', expected 18');
    if (BY_CLASS.ship.length !== 12) errors.push('Naval: ' + BY_CLASS.ship.length + ', expected 12');
    var seen = {};
    ROSTER.forEach(function (v) {
      if (seen[v.id]) errors.push('Duplicate id ' + v.id);
      seen[v.id] = true;
      if (!core.NATIONS[v.nation]) errors.push(v.id + ' has unknown nation');
      if (!v.desc || !v.spec || v.spec.length !== 6) errors.push(v.id + ' has bad spec');
      if (!(v.price > 0 && v.time > 0 && v.research > 0)) errors.push(v.id + ' has bad numbers');
    });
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
    checkRoster: checkRoster
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ArsenalData;
})(typeof window !== 'undefined' ? window : globalThis);
