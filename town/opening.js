/* Lake Country — First Morning opening model. Loads after core.js.
   Opening progress lives in lakeCountrySave_v1 under an `opening` field while it is underway.
   On first-manager hire it becomes normal town state, so old saves skip the opening. */
(function () {
  "use strict";

  var LC = window.LC;
  var SAVE_KEY = "lakeCountrySave_v1";
  var FARM_BUILD = 12;
  var FARM_RATE = 0.6;
  var FARM_GROWTH = 1.15;
  var DOCK_BUILD = 14;
  var DOCK_GROWTH = 1.2;
  var DOCK_PAYOUT = 8;
  var DOCK_PAYOUT_STEP = 5;
  var DOCK_TOUR_MS = 5000;
  var DOCK_STEP_MS = 500;
  var MANAGER_FIRST = 20;
  var MANAGER_LATER = 40;
  var MAX_LEVEL = 3;

  function fresh() {
    return {
      done: false,
      coins: 0,
      farmLevel: 0,
      farmPending: 0,
      dockLevel: 0,
      tourEndsAt: 0,
      tourReady: 0,
      managers: { maya: false, june: false },
      firstManager: null,
      taps: 0,
      lastSeen: Date.now()
    };
  }

  function num(v) {
    return typeof v === "number" && isFinite(v) && v > 0 ? v : 0;
  }
  function int(v, max) {
    return typeof v === "number" && isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
  }

  var state = fresh();

  function readRaw() {
    try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; }
  }

  function openingMode(raw) {
    if (raw == null) return true;
    try {
      var data = JSON.parse(raw);
      return !!(data && data.opening && data.opening.done !== true);
    } catch (e) {
      return false;
    }
  }

  function copy(src) {
    var s = fresh();
    state = s;
    state.coins = num(src.coins);
    state.farmLevel = int(src.farmLevel, MAX_LEVEL);
    state.farmPending = num(src.farmPending);
    state.dockLevel = int(src.dockLevel, MAX_LEVEL);
    state.tourEndsAt = num(src.tourEndsAt);
    state.tourReady = num(src.tourReady);
    state.managers = {
      maya: !!(src.managers && src.managers.maya),
      june: !!(src.managers && src.managers.june)
    };
    state.firstManager = src.firstManager === "maya" || src.firstManager === "june" ? src.firstManager : null;
    state.taps = int(src.taps, 1e9);
    state.lastSeen = num(src.lastSeen) || Date.now();
    state.done = false;
    return state;
  }

  function load() {
    var raw = readRaw();
    if (!raw) return false;
    try {
      var data = JSON.parse(raw);
      if (!data || !data.opening || data.opening.done === true) return false;
      copy(data.opening);
      return true;
    } catch (e) {
      return false;
    }
  }

  function save() {
    if (state.done) return;
    try {
      if (!document.hidden) state.lastSeen = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify({ opening: state }));
    } catch (e) { /* private mode or full storage: the opening still plays */ }
  }

  function finalizeTownSave() {
    var base = LC.freshState();
    base.coins = state.coins;
    base.levels[0] = Math.max(1, state.farmLevel);
    base.managers[0] = state.firstManager === "maya";
    base.totalTaps = state.taps;
    base.lastSeen = Date.now();
    base.helpSeen = false;
    base.hintDone = false;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(base)); } catch (e) {}
    state.done = true;
  }

  function hasManager(id) {
    return !!(state.managers && state.managers[id]);
  }

  function farmRate() {
    if (state.farmLevel <= 0) return 0;
    return FARM_RATE * state.farmLevel * (hasManager("maya") ? 1.5 : 1);
  }
  function farmUpgradeCost() {
    return Math.ceil(FARM_BUILD * Math.pow(FARM_GROWTH, state.farmLevel));
  }
  function dockUpgradeCost() {
    return Math.ceil(DOCK_BUILD * Math.pow(DOCK_GROWTH, state.dockLevel));
  }
  function dockPayout() {
    if (state.dockLevel <= 0) return 0;
    return DOCK_PAYOUT + (state.dockLevel - 1) * DOCK_PAYOUT_STEP + (hasManager("june") ? 3 : 0);
  }
  function dockDuration() {
    return Math.max(3000, DOCK_TOUR_MS - (state.dockLevel - 1) * DOCK_STEP_MS - (hasManager("june") ? 500 : 0));
  }
  function tourOut(now) {
    return state.tourEndsAt > (now || Date.now());
  }
  function tapValue() {
    return 1 + (hasManager("maya") ? 1 : 0) + (state.dockLevel > 0 && tourOut() ? 1 : 0);
  }
  function totalLevels() {
    return state.farmLevel + state.dockLevel;
  }
  function maxLevel() {
    return Math.max(state.farmLevel, state.dockLevel);
  }
  function managerUnlocked() {
    return maxLevel() >= 2;
  }
  function expectedRate() {
    var farm = farmRate();
    var dock = state.dockLevel > 0 ? dockPayout() / (dockDuration() / 1000) : 0;
    return farm + dock;
  }
  function stepsDone() {
    return [totalLevels() >= 1, maxLevel() >= 2, !!state.firstManager].filter(Boolean).length;
  }

  function tapTown() {
    var gain = tapValue();
    state.coins += gain;
    state.taps += 1;
    var collected = 0;
    if (state.farmLevel > 0 && !hasManager("maya") && state.farmPending > 0) {
      collected = state.farmPending;
      state.coins += collected;
      state.farmPending = 0;
    }
    save();
    return { gain: gain, collected: collected };
  }

  function buyFarm() {
    if (state.farmLevel >= MAX_LEVEL) return null;
    var cost = farmUpgradeCost();
    if (state.coins < cost) return null;
    state.coins -= cost;
    var was = state.farmLevel;
    state.farmLevel += 1;
    save();
    return { was: was, level: state.farmLevel };
  }

  function collectFarm() {
    if (hasManager("maya")) return 0;
    var amt = state.farmPending;
    if (amt < 0.1) return 0;
    state.farmPending = 0;
    state.coins += amt;
    save();
    return amt;
  }

  function buyDock() {
    if (state.dockLevel >= MAX_LEVEL) return null;
    var cost = dockUpgradeCost();
    if (state.coins < cost) return null;
    state.coins -= cost;
    var was = state.dockLevel;
    state.dockLevel += 1;
    save();
    return { was: was, level: state.dockLevel };
  }

  function dockTourClick() {
    if (state.dockLevel <= 0) return null;
    var now = Date.now();
    if (state.tourReady > 0) {
      var amt = state.tourReady;
      state.tourReady = 0;
      state.coins += amt;
      save();
      return { type: "collect", amount: amt };
    }
    if (state.tourEndsAt > now) return null;
    state.tourEndsAt = now + dockDuration();
    save();
    return { type: "start", duration: dockDuration() };
  }

  function applyManagerStart(id, now) {
    if (id === "maya") {
      if (state.farmPending > 0) { state.coins += state.farmPending; state.farmPending = 0; }
    } else if (id === "june") {
      if (state.tourReady > 0) { state.coins += state.tourReady; state.tourReady = 0; }
      if (state.dockLevel > 0 && !(state.tourEndsAt > now)) state.tourEndsAt = now + dockDuration();
    }
  }

  function hireManager(id) {
    if (hasManager(id)) return null;
    var now = Date.now();
    var isFirst = !state.firstManager;
    var cost = isFirst ? MANAGER_FIRST : MANAGER_LATER;
    if (isFirst && !managerUnlocked()) return null;
    if (state.coins < cost) return null;
    state.coins -= cost;
    state.managers[id] = true;
    if (isFirst) state.firstManager = id;
    applyManagerStart(id, now);
    if (isFirst) finalizeTownSave();
    else save();
    return { isFirst: isFirst, id: id };
  }

  function nextManagerId() {
    if (!state.firstManager) return null;
    return state.firstManager === "maya" ? "june" : "maya";
  }

  function replay() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    state = fresh();
    state.lastSeen = Date.now();
    save();
    return state;
  }

  function advance(dt) {
    var now = Date.now();
    var changed = false;
    if (state.farmLevel > 0) {
      if (hasManager("maya")) state.coins += farmRate() * dt;
      else state.farmPending += farmRate() * dt;
    }
    var tourBack = false;
    if (state.dockLevel > 0) {
      if (hasManager("june")) {
        if (state.tourReady > 0) { state.coins += state.tourReady; state.tourReady = 0; changed = true; }
        if (state.tourEndsAt > 0 && now >= state.tourEndsAt) {
          var guard = 0;
          while (state.tourEndsAt > 0 && now >= state.tourEndsAt && guard < 6) {
            state.coins += dockPayout();
            state.tourEndsAt += dockDuration();
            guard += 1;
          }
          if (state.tourEndsAt <= now) state.tourEndsAt = now + dockDuration();
          changed = true;
        } else if (state.tourEndsAt === 0) {
          state.tourEndsAt = now + dockDuration();
          changed = true;
        }
      } else if (state.tourEndsAt > 0 && now >= state.tourEndsAt) {
        state.tourEndsAt = 0;
        state.tourReady = dockPayout();
        changed = true;
        tourBack = true;
      }
      if (changed) save();
    }
    return { tourBack: tourBack };
  }

  function settleAway(seconds) {
    if (!(seconds > 0)) return;
    var capped = Math.min(seconds, 3600);
    // Farm Stand keeps earning while away, capped at one hour during the opening.
    if (state.farmLevel > 0) {
      var gain = farmRate() * capped;
      if (hasManager("maya")) state.coins += gain;
      else state.farmPending += gain;
    }
    var now = Date.now();
    if (state.dockLevel > 0 && hasManager("june")) {
      // Automatic dock tours do not pay while the page is closed.
      state.tourEndsAt = now + dockDuration();
    }
    save();
  }

  var active = openingMode(readRaw());
  window.LC_OPENING_ACTIVE = active;

  window.LCOpening = {
    active: active,
    SAVE_KEY: SAVE_KEY,
    FARM_BUILD: FARM_BUILD, DOCK_BUILD: DOCK_BUILD,
    MANAGER_FIRST: MANAGER_FIRST, MANAGER_LATER: MANAGER_LATER, MAX_LEVEL: MAX_LEVEL,
    get state() { return state; },
    load: load, save: save, replay: replay,
    hasManager: hasManager, farmRate: farmRate, farmUpgradeCost: farmUpgradeCost,
    dockUpgradeCost: dockUpgradeCost, dockPayout: dockPayout, dockDuration: dockDuration,
    tourOut: tourOut, tapValue: tapValue, totalLevels: totalLevels, maxLevel: maxLevel,
    managerUnlocked: managerUnlocked, expectedRate: expectedRate, stepsDone: stepsDone,
    tapTown: tapTown, buyFarm: buyFarm, collectFarm: collectFarm, buyDock: buyDock,
    dockTourClick: dockTourClick, hireManager: hireManager, nextManagerId: nextManagerId,
    advance: advance, settleAway: settleAway
  };
})();
