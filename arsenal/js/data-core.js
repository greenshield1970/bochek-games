/* Arsenal: WW2 Tank Factory — core game data.
   All numbers, names and rules for the game live in the data-*.js files.
   v1.2.0: roster, chapters, museum, stations and contracts aligned to gdd.md.
   v1.2.1: deep steelworks ladder, hidden research models, rising model prices and the All games link. */
(function (root) {
  'use strict';

  var BUILD = '1.2.1';
  var VERSION_LABEL = 'v1.2.1';

  /* GDD 9: museum nations: Germany, USSR, USA, UK, Japan (with France where applicable). Each has a named gallery. */
  var NATIONS = {
    germany: { name: 'Germany', adj: 'German', gallery: 'Hall of German Armour', base: '#7f8d88', dark: '#525f5b', light: '#a9b6b0', accent: '#e0b84a', ship: ['#75838a', '#4b5962', '#a4b0b4'], flag: ['#2c2c2c', '#f4efe2', '#b23a2e'] },
    ussr: { name: 'Soviet Union', adj: 'Soviet', gallery: 'Hall of the Red Army', base: '#5f7a45', dark: '#3d5530', light: '#8aa36b', accent: '#c64a36', ship: ['#6b7a76', '#47544f', '#9aa7a3'], flag: ['#b23a2e', '#f0d27a'] },
    usa: { name: 'United States', adj: 'US', gallery: 'Arsenal of Democracy Hall', base: '#7c8150', dark: '#565a35', light: '#a2a675', accent: '#f4efe2', ship: ['#7b8b99', '#4d5f6f', '#aab8c4'], flag: ['#2f4d7a', '#f4efe2', '#b23a2e'] },
    uk: { name: 'United Kingdom', adj: 'British', gallery: 'Hall of the Royal Armoured Corps', base: '#8a7c52', dark: '#615637', light: '#b0a37a', accent: '#3b5a8c', ship: ['#7d868c', '#505b63', '#a8b0b5'], flag: ['#2f4d7a', '#f4efe2', '#b23a2e'] },
    japan: { name: 'Japan', adj: 'Japanese', gallery: 'Hall of the Pacific War', base: '#9a8a54', dark: '#6c6038', light: '#c2b27b', accent: '#b23a2e', ship: ['#7f898b', '#525d60', '#a9b3b5'], flag: ['#f4efe2', '#b23a2e'] },
    france: { name: 'France', adj: 'French', gallery: 'Hall of French Armour', base: '#6f7d58', dark: '#4c583d', light: '#96a37d', accent: '#3b5a8c', ship: ['#788281', '#4e5857', '#a3adab'], flag: ['#2f4d7a', '#f4efe2', '#b23a2e'] }
  };

  var NATION_ORDER = ['germany', 'ussr', 'usa', 'uk', 'japan', 'france'];

  /* GDD 5: tanks use four stations (hull, turret, engine, final assembly); aircraft use two (airframe, engine/fitting);
     naval vessels are built in stages in the naval yard. w = share of build time per station (sums to 1). */
  var CLASSES = {
    tank: { name: 'Tanks', one: 'Tank', tree: 'Armor', station: ['Hull', 'Turret', 'Engine', 'Final assembly'], w: [0.30, 0.30, 0.20, 0.20] },
    plane: { name: 'Aircraft', one: 'Aircraft', tree: 'Air', station: ['Airframe', 'Engine / fitting'], w: [0.60, 0.40] },
    ship: { name: 'Naval', one: 'Warship', tree: 'Naval', station: ['Keel', 'Hull', 'Guns', 'Fitting out'], w: [0.25, 0.25, 0.25, 0.25] }
  };

  /* GDD 8: Factory 1 (armor works) at Ch1; Factory 2 + airfield plant at Ch2; Factory 3 + naval yard at Ch3;
     Factory 4 (heavy works) at Ch4; Experimental hangar at the epilogue. */
  var FACTORY_ORDER = ['works1', 'works2', 'sky', 'works3', 'naval', 'works4', 'hangar'];

  var FACTORIES = {
    works1: {
      id: 'works1', name: 'Armor Works', short: 'Armor Works', cls: 'tank', chapter: 1, color: '#c9562a',
      desc: 'Factory 1. Light and early-war tanks of every nation.',
      powerBase: 4, crewBase: 6, line2Cost: 12000, line3Cost: 60000,
      wall: '#5c4a3c', floor: '#8b7b64'
    },
    works2: {
      id: 'works2', name: 'Factory 2', short: 'Factory 2', cls: 'tank', chapter: 2, color: '#4f7a4a',
      desc: 'Medium tanks: T-34, Sherman and the other workhorses.',
      powerBase: 6, crewBase: 8, line2Cost: 48000, line3Cost: 160000,
      wall: '#46543f', floor: '#7f7c65'
    },
    sky: {
      id: 'sky', name: 'Airfield Plant', short: 'Airfield', cls: 'plane', chapter: 2, color: '#3f6d8f',
      desc: 'Fighters, dive bombers and heavy bombers.',
      powerBase: 6, crewBase: 8, line2Cost: 60000, line3Cost: 200000,
      wall: '#3e4c5c', floor: '#7d8790'
    },
    works3: {
      id: 'works3', name: 'Factory 3', short: 'Factory 3', cls: 'tank', chapter: 3, color: '#8a7a4a',
      desc: 'Heavy tanks and tank destroyers of 1943.',
      powerBase: 8, crewBase: 10, line2Cost: 160000, line3Cost: 500000,
      wall: '#55483c', floor: '#857966'
    },
    naval: {
      id: 'naval', name: 'Naval Yard', short: 'Naval Yard', cls: 'ship', chapter: 3, color: '#5b5f8a',
      desc: 'Submarines, destroyers and cruisers, then the capital ships.',
      powerBase: 8, crewBase: 12, line2Cost: 220000, line3Cost: 650000,
      wall: '#3c4a5e', floor: '#6f7f8c'
    },
    works4: {
      id: 'works4', name: 'Heavy Works', short: 'Heavy Works', cls: 'tank', chapter: 4, color: '#a04a32',
      desc: 'Factory 4. Late-war armour: Pershing, Tiger II, IS-3 and more.',
      powerBase: 10, crewBase: 12, line2Cost: 400000, line3Cost: 1200000,
      wall: '#4e3d3a', floor: '#7d6f62'
    },
    hangar: {
      id: 'hangar', name: 'Experimental Hangar', short: 'Hangar', cls: 'plane', chapter: 5, color: '#6a5f8a',
      desc: 'Post-war jets: the F-86 Sabre and the MiG-15.',
      powerBase: 8, crewBase: 10, line2Cost: 800000, line3Cost: 2000000,
      wall: '#414a5a', floor: '#77808c'
    }
  };

  /* GDD 8: chapters in order 1939, 1941, 1943, 1945, epilogue. A chapter opens when its works are bought
     (the Epilogue opens when every 1945 vehicle is researched: "Chapter 4 complete"). */
  var CHAPTERS = [
    { n: 1, name: 'First Steel', tag: '1939', buy: 0, opens: ['works1'], blurb: 'Factory 1, the Armor Works. Light and early-war tanks, tutorial orders and the museum ground floor.' },
    { n: 2, name: 'The War Widens', tag: '1941', buy: 50000, opens: ['works2', 'sky'], blurb: 'Factory 2 and the Airfield Plant open. Medium tanks such as the T-34 and Sherman, the aircraft tree, and Lend-Lease orders.' },
    { n: 3, name: 'Heavy Metal', tag: '1943', buy: 450000, opens: ['works3', 'naval'], blurb: 'Factory 3 and the Naval Yard open. Heavy tanks, the naval tree, Rush orders and the museum upper floor.' },
    { n: 4, name: 'The Last Offensives', tag: '1945', buy: 2500000, opens: ['works4'], blurb: 'Factory 4, the Heavy Works. Late-war armour, the Me 262 and capital-ship Prestige builds.' },
    { n: 5, name: 'Epilogue · Cold War Dawn', tag: 'Epi.', buy: 0, opens: ['hangar'], blurb: 'The Experimental Hangar opens: post-war jets and free sandbox play.' }
  ];

  /* GDD 6: contract shapes. mult = payout range as a multiple of the open-market price. */
  var CONTRACT_TYPES = {
    army: { id: 'army', name: 'Army Order', short: 'Army', kind: 'single', mult: [1.3, 1.6], need: [10, 40], win: [6 * 3600, 24 * 3600], chapter: 1, color: '#3b6a8f', desc: 'N vehicles of a named type in a generous window. Pays 1.3-1.6x the market price.' },
    export: { id: 'export', name: 'Lend-Lease', short: 'Lend-Lease', kind: 'mixed', parts: [2, 3], mult: [1.4, 1.8], need: [20, 60], win: [12 * 3600, 48 * 3600], chapter: 2, color: '#557a45', desc: 'A mixed set across 2-3 types, 20-60 vehicles in total. Pays 1.4-1.8x the combined market value. It rewards keeping older lines running.' },
    rush: { id: 'rush', name: 'Rush Order', short: 'Rush', kind: 'single', mult: [2.0, 2.0], need: [5, 15], win: [3600, 4 * 3600], chapter: 3, color: '#c9562a', desc: '5-15 vehicles in a 1-4 h window. Pays 2.0x the market price.' },
    special: { id: 'special', name: 'Prestige Commission', short: 'Prestige', kind: 'prestige', mult: [3, 5], need: [1, 1], win: [3 * 86400, 7 * 86400], chapter: 4, color: '#a47a1f', desc: 'A museum-grade capital ship or heavy aircraft, built over 3-7 days. Pays 3-5x unit value plus museum credit.' }
  };

  /* GDD 14: going to the next tier costs 1.8x the previous tier cost and gives output 1.5x (build time / 1.5).
     Tier 2 cost = 1.8 x unit cost rounded to $10; tier 3 cost = 1.8 x tier 2 cost exactly (no second rounding needed). */
  var TIERS = [
    null,
    { n: 1, name: 'Mk I', time: 1, cost: 0 },
    { n: 2, name: 'Mk II', time: 1 / 1.5, cost: 1.8 },
    { n: 3, name: 'Mk III', time: 1 / 2.25, cost: 1.8 }
  ];

  var SIM = {
    STEP: 0.25,                 // simulation step in seconds (live and offline use the same step)
    FULL_RATE_SEC: 12 * 3600,   // GDD 15: 100% rate for the first 12 hours away
    HALF_RATE_END: 48 * 3600,   // 50% rate from 12 to 48 hours, then production pauses (nothing lost)
    MAX_OFFLINE: 48 * 3600,     // effective catch-up cap after the taper
    MARKET_MULT: 1.6,           // GDD 14: open-market sale price = 1.6x unit production cost, fixed
    SALE_TRANSIT: 2.0,          // kept for old saves; vehicles now wait in the sale yard
    OFFER_REFRESH: 150,         // seconds between contract board refreshes
    MAX_ACTIVE_CONTRACTS: 3,
    MAX_OFFERS: 4,              // GDD 6: 3-5 contracts posted at a time
    REPORT_AWAY_MIN: 15 * 60,   // GDD 15: shift report on return after 15 minutes or more away
    SAVE_EVERY: 8,              // seconds between automatic saves
    MUSEUM_BONUS: 0.05,         // GDD 9: +5% sale prices for a completed nation
    QUALITY_STEP: 0.01,         // GDD 7: trained crews add a small quality bonus to sale price (+1% per training level)
    STATION_TIER_MAX: 5,        // GDD 5: each station has a tier 1-5
    STATION_GROWTH: 1.5,        // GDD 14: station tiers give output x1.5 (build time / 1.5)
    STATION_COST_STEP: 1.8,     // GDD 14: each station tier costs x1.8 the previous tier cost
    STATION_BASE_SHARE: 0.05,   // base station tier-2 cost = 5% of the vehicle's line cost
    RETOOL_SHARE: 0.25,         // GDD 5: retool a line for 25% of the new vehicle's line cost
    MAX_MILL: 40, MAX_RAIL: 20, MAX_POWER: 8, MAX_TRAINING: 5  // v1.2.1: steelworks ladder to level 40 (60 steel/s), rail yard to level 20 (store 1,720)
  };

  var HELPERS = {
    round10: function (n) { return Math.round(n / 10) * 10; },
    tierCost: function (v, tier) {
      if (tier <= 1) return 0;
      var c2 = HELPERS.round10(v.price * 1.8);          /* tier 1 -> tier 2: x1.8, rounded to $10 */
      if (tier === 2) return c2;
      return Math.round(c2 * 1.8);                     /* tier 2 -> tier 3: exactly x1.8 (c2 is a multiple of $10) */
    },
    tierResearchTime: function (v, tier) {
      if (tier <= 1) return 0;
      return Math.max(30, Math.round(v.research * (tier === 2 ? 1.5 : 2.25)));
    },
    buildTime: function (v, tier) { return v.time * TIERS[tier].time; },
    steelCost: function (v) { return v.steel; },
    unitCost: function (v) { return v.price; },
    priceAt: function (v, tier) { return Math.round(v.price * SIM.MARKET_MULT); },
    stationCount: function (v) { return CLASSES[v.cls].station.length; },
    maxWeight: function (cls) { return Math.max.apply(null, CLASSES[cls].w); },
    /* GDD 5: build time = sum of station times. */
    stationBase: function (v, i) { return v.time * CLASSES[v.cls].w[i]; },
    stationTime: function (v, tier, stTier, i) {
      return HELPERS.stationBase(v, i) * TIERS[tier].time / Math.pow(SIM.STATION_GROWTH, Math.max(0, (stTier || 1) - 1));
    },
    /* GDD 14: station tier upgrade costs x1.8 the previous tier cost. nextTier is 2..5. */
    stationCost: function (v, nextTier) {
      return Math.round(v.lineCost * SIM.STATION_BASE_SHARE * Math.pow(SIM.STATION_COST_STEP, nextTier - 2));
    },
    /* GDD 5: retool a line to another vehicle of the same class for 25% of that vehicle's line cost. */
    retoolCost: function (v) { return Math.round(v.lineCost * SIM.RETOOL_SHARE); },
    /* one vehicle rolls off every = slowest station time at equal shares */
    baseCycle: function (v, tier) { return v.time * HELPERS.maxWeight(v.cls) * TIERS[tier].time; }
  };

  root.ArsenalCore = {
    BUILD: BUILD,
    VERSION_LABEL: VERSION_LABEL,
    NATIONS: NATIONS,
    NATION_ORDER: NATION_ORDER,
    CLASSES: CLASSES,
    FACTORY_ORDER: FACTORY_ORDER,
    FACTORIES: FACTORIES,
    CHAPTERS: CHAPTERS,
    CONTRACT_TYPES: CONTRACT_TYPES,
    TIERS: TIERS,
    SIM: SIM,
    H: HELPERS
  };
})(typeof window !== 'undefined' ? window : globalThis);
