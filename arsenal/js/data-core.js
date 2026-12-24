/* Arsenal: WW2 Tank Factory — core game data.
   All numbers, names and rules for the game live in the data-*.js files. */
(function (root) {
  'use strict';

  var BUILD = '1.1.0';
  var VERSION_LABEL = 'v1.1.0';

  var NATIONS = {
    germany: { name: 'Germany', adj: 'German', base: '#7f8d88', dark: '#525f5b', light: '#a9b6b0', accent: '#e0b84a', ship: ['#75838a', '#4b5962', '#a4b0b4'], flag: ['#2c2c2c', '#f4efe2', '#b23a2e'] },
    ussr: { name: 'Soviet Union', adj: 'Soviet', base: '#5f7a45', dark: '#3d5530', light: '#8aa36b', accent: '#c64a36', ship: ['#6b7a76', '#47544f', '#9aa7a3'], flag: ['#b23a2e', '#f0d27a'] },
    usa: { name: 'United States', adj: 'US', base: '#7c8150', dark: '#565a35', light: '#a2a675', accent: '#f4efe2', ship: ['#7b8b99', '#4d5f6f', '#aab8c4'], flag: ['#2f4d7a', '#f4efe2', '#b23a2e'] },
    uk: { name: 'United Kingdom', adj: 'British', base: '#8a7c52', dark: '#615637', light: '#b0a37a', accent: '#3b5a8c', ship: ['#7d868c', '#505b63', '#a8b0b5'], flag: ['#2f4d7a', '#f4efe2', '#b23a2e'] },
    france: { name: 'France', adj: 'French', base: '#6f7d58', dark: '#4c583d', light: '#96a37d', accent: '#3b5a8c', ship: ['#788281', '#4e5857', '#a3adab'], flag: ['#2f4d7a', '#f4efe2', '#b23a2e'] },
    japan: { name: 'Japan', adj: 'Japanese', base: '#9a8a54', dark: '#6c6038', light: '#c2b27b', accent: '#b23a2e', ship: ['#7f898b', '#525d60', '#a9b3b5'], flag: ['#f4efe2', '#b23a2e'] },
    italy: { name: 'Italy', adj: 'Italian', base: '#8d9a7a', dark: '#657254', light: '#b5c0a0', accent: '#3b8a5a', ship: ['#7b8884', '#505c58', '#a6b2ae'], flag: ['#3b8a5a', '#f4efe2', '#b23a2e'] }
  };

  var NATION_ORDER = ['germany', 'ussr', 'usa', 'uk', 'france', 'japan', 'italy'];

  var CLASSES = {
    tank: { name: 'Tanks', one: 'Tank', station: ['Hull', 'Turret', 'Engine', 'Finish'] },
    plane: { name: 'Aircraft', one: 'Aircraft', station: ['Fuselage', 'Wings', 'Engine', 'Paint'] },
    ship: { name: 'Naval', one: 'Warship', station: ['Keel', 'Hull', 'Guns', 'Fitting Out'] }
  };

  var FACTORY_ORDER = ['panzer', 'allied', 'sky', 'naval'];

  var FACTORIES = {
    panzer: {
      id: 'panzer', name: 'Panzer Works', short: 'Panzer', cls: 'tank', chapter: 1, color: '#c9562a',
      desc: 'Tanks for the Axis. Start with the Panzer II.',
      power: 4, workers: 6, toolMult: 1, line2Cost: 12000, line3Cost: 60000,
      wall: '#5c4a3c', floor: '#8b7b64'
    },
    allied: {
      id: 'allied', name: 'Allied Armor Works', short: 'Allied', cls: 'tank', chapter: 2, color: '#4f7a4a',
      desc: 'Tanks for the Allies: Soviet, British, US and French designs.',
      power: 5, workers: 8, toolMult: 2.2, line2Cost: 3200, line3Cost: 30000,
      wall: '#46543f', floor: '#7f7c65'
    },
    sky: {
      id: 'sky', name: 'Sky Foundry', short: 'Sky', cls: 'plane', chapter: 3, color: '#3f6d8f',
      desc: 'Fighters and bombers for the war in the air.',
      power: 6, workers: 8, toolMult: 3.8, line2Cost: 6500, line3Cost: 45000,
      wall: '#3e4c5c', floor: '#7d8790'
    },
    naval: {
      id: 'naval', name: 'Naval Yard', short: 'Naval', cls: 'ship', chapter: 4, color: '#5b5f8a',
      desc: 'Destroyers, carriers and battleships for the war at sea.',
      power: 8, workers: 12, toolMult: 6.5, line2Cost: 14000, line3Cost: 60000,
      wall: '#3c4a5e', floor: '#6f7f8c'
    }
  };

  var CHAPTERS = [
    /* Chapter titles follow GDD 9. Factories and unlock effects still follow this build's own content plan (see BUILD_REPORT). */
    { n: 1, name: 'First Steel', rep: 0, tag: '1939', factory: 'panzer', blurb: 'Germany needs tanks. Start the Panzer II line and prove your works.' },
    { n: 2, name: 'War Widens', rep: 30, tag: '1941', factory: 'allied', blurb: 'Open the Allied Armor Works. Build tanks for the Soviet Union, Britain, the United States and France.' },
    { n: 3, name: 'Heavy Metal', rep: 90, tag: '1942', factory: 'sky', blurb: 'Open the Sky Foundry. Build fighters and bombers for the battle in the air.' },
    { n: 4, name: 'Last Offensives', rep: 180, tag: '1943', factory: 'naval', blurb: 'Open the Naval Yard. Build ships for the long fight across the oceans.' },
    { n: 5, name: 'Epilogue · Cold War Dawn', rep: 320, tag: '1945', factory: null, blurb: 'Final designs and a third line in every works. Finish the war with the strongest arsenal.' }
  ];

  var CONTRACT_TYPES = {
    /* GDD 6: Army 1.3-1.6x, Lend-Lease 1.4-1.8x, Rush 2.0x, Prestige commission 3-5x unit value plus museum credit. */
    army: { id: 'army', name: 'Army Order', short: 'Army', mult: 1.5, bonus: 0.35, color: '#3b6a8f', desc: 'A steady order from the front. Pays 1.5x the market price.' },
    rush: { id: 'rush', name: 'Rush Order', short: 'Rush', mult: 2.0, bonus: 0.5, color: '#c9562a', desc: 'Fast work, a short clock, top pay. Pays 2.0x the market price.' },
    export: { id: 'export', name: 'Lend-Lease', short: 'Lend-Lease', mult: 1.6, bonus: 0.3, color: '#557a45', desc: 'A long order for an allied buyer. Pays 1.6x the market price.' },
    special: { id: 'special', name: 'Prestige Commission', short: 'Prestige', mult: 3.5, bonus: 0.6, color: '#a47a1f', desc: 'A museum-grade build with a long clock. Pays 3.5x the market price.' }
  };

  /* Tiers: Mk I, Mk II, Mk III. Price, time and steel costs grow by tier. */
  /* GDD 14: each tier costs 1.8x the tier below and gives output 1.5x (build time / 1.5).
     The open-market price is fixed per vehicle at 1.6x unit cost, so higher marks earn more per hour, not per unit. */
  var TIERS = [
    null,
    { n: 1, name: 'Mk I', price: 1, time: 1, steel: 1, cost: 0, rTime: 0 },
    { n: 2, name: 'Mk II', price: 1, time: 1 / 1.5, steel: 1, cost: 2.2, rTime: 1.5 },
    { n: 3, name: 'Mk III', price: 1, time: 1 / 2.25, steel: 1, cost: 3.96, rTime: 2.2 }
  ];

  var SIM = {
    STEP: 0.25,              // simulation step in seconds (live and offline use the same step)
    FULL_RATE_SEC: 12 * 3600, // GDD 15: 100% rate for the first 12 hours away
    HALF_RATE_END: 48 * 3600, // 50% rate from 12 to 48 hours, then production pauses (nothing lost)
    MAX_OFFLINE: 48 * 3600,  // effective catch-up cap after the taper
    MARKET_MULT: 1.6,        // GDD 14: open-market sale price = 1.6x unit production cost, fixed
    SALE_TRANSIT: 2.0,       // kept for old saves; vehicles now wait in the sale yard
    OFFER_REFRESH: 150,      // seconds between contract board refreshes
    MAX_ACTIVE_CONTRACTS: 3,
    MAX_OFFERS: 3,
    REPORT_AWAY_MIN: 15 * 60, // GDD 15: shift report on return after 15 minutes or more away
    SAVE_EVERY: 8            // seconds between automatic saves
  };

  var HELPERS = {
    round10: function (n) { return Math.round(n / 10) * 10; },
    tierCost: function (v, tier) {
      if (tier <= 1) return 0;
      return HELPERS.round10(v.price * TIERS[tier].cost);
    },
    tierResearchTime: function (v, tier) {
      if (tier <= 1) return 0;
      var t = tier === 2 ? TIERS[2].rTime : TIERS[3].rTime;
      return Math.round(v.research * t + (tier === 2 ? 6 : 12));
    },
    buildTime: function (v, tier) {
      return v.time * TIERS[tier].time;
    },
    steelCost: function (v, tier) {
      return Math.round(v.steel * TIERS[tier].steel);
    },
    unitCost: function (v) { return v.price; },
    priceAt: function (v, tier) {
      return Math.round(v.price * SIM.MARKET_MULT);
    }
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
