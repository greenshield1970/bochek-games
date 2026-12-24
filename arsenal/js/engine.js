/* Arsenal: WW2 Tank Factory — simulation engine (v1.2.1: GDD roster, chapters, museum, stations, contracts, deep steelworks ladder; no DOM, no network).
   Live play and offline catch-up call the same fixed-step simulation, so both give the same result. */
(function (root) {
  'use strict';
  var D = root.ArsenalData;
  var C = D.CORE, SIM = D.SIM, H = D.H, VEH = D.VEH, ROSTER = D.ROSTER, TIERS = D.TIERS,
      FACTORIES = D.FACTORIES, FACTORY_ORDER = D.FACTORY_ORDER, CT = D.CONTRACT_TYPES,
      CHAPTERS = D.CHAPTERS, BY_CLASS = D.BY_CLASS, PREV = D.PREV,
      NATION_ORDER = D.NATION_ORDER, BY_NATION = D.BY_NATION, NATIONS = D.NATIONS, CLASSES = D.CLASSES;

  var SAVE_VERSION = 1;
  var STEEL_LOT_COST = 72;
  var STEEL_LOT_AMOUNT = 60;
  var MAX_MILL = SIM.MAX_MILL, MAX_RAIL = SIM.MAX_RAIL, MAX_POWER = SIM.MAX_POWER, MAX_TRAINING = SIM.MAX_TRAINING;
  /* GDD 15: the sale yard holds a finite number of vehicles (upgradeable). */
  var YARD_BASE = 4, YARD_STEP = 4, YARD_MAX_LEVEL = 4, YARD_COST = 500;
  var RATE_WINDOW = 45; /* seconds of smoothing for the cash-per-hour rate */
  var CREW_PER_STATION = 2; /* base crew per station; a model tier adds 1 crew per station */
  var MIN_SPEED = 0.25; /* GDD 7: over capacity degrades speed gracefully, never stops */

  /* ---------- small helpers ---------- */
  function clamp(n, a, b) { return n < a ? a : (n > b ? b : n); }
  function round2(n) { return Math.round(n * 100) / 100; }
  function r4(n) { return Math.round(n * 10000) / 10000; }
  function addMap(map, key, n) { map[key] = (map[key] || 0) + n; }
  function sumMap(map) { var t = 0; for (var k in map) t += map[k]; return t; }
  function copyMap(map) { var o = {}; for (var k in map) o[k] = map[k]; return o; }
  function rand(state) {
    var t = state.rng = (state.rng + 0x6D2B79F5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function randInt(state, a, b) { return a + Math.floor(rand(state) * (b - a + 1)); }
  function pick(state, arr) { return arr[Math.floor(rand(state) * arr.length) % arr.length]; }
  function stationCountFor(factoryId) { return CLASSES[FACTORIES[factoryId].cls].station.length; }

  /* ---------- state creation ---------- */
  function blankShift(no, simTime, cash) {
    return {
      no: no, startSim: simTime, onlineSec: 0, offlineSec: 0, cashStart: cash,
      built: {}, sold: {}, delivered: {}, marketCash: 0, contractCash: 0, contractBonus: 0,
      contractsDone: 0, contractsExpired: 0, spent: {}, spentTotal: 0,
      steelUsed: 0, steelBought: 0, upgrades: 0, researchDone: 0, yardStalls: 0
    };
  }

  function newLine(factoryId, idx) {
    var n = stationCountFor(factoryId), stT = [], st = [];
    for (var i = 0; i < n; i++) { stT.push(1); st.push(null); }
    return {
      id: factoryId + '-' + idx, factory: factoryId, idx: idx, model: null, tier: 1,
      stTier: stT, stations: st, queue: [], blocked: false
    };
  }

  function newGame(now) {
    if (typeof now !== 'number' || !isFinite(now)) now = Date.now();
    var s = {
      v: SAVE_VERSION, build: C.BUILD, createdAt: now, savedAt: now, acc: 0,
      /* GDD 14: $5,000 starting cash. Line 1 (Panzer II) costs $3,500 and is opened for you at the start,
         so play begins with $1,500 in the till and the first line ready for the Panzer II blueprint. */
      simTime: 0, cash: 1500, steel: 40,
      steelMill: 0, railLevel: 0, training: 0, hires: 0, workers: 8,
      researchSlots: 1, chapter: 1, chaptersBought: { 1: true },
      powerhouse: {},
      research: { done: {}, active: [] },
      factories: {},
      contracts: { offers: [], active: [], nextOfferAt: 0, serial: 1 },
      museum: { built: {}, placed: {}, choice: {}, credit: {}, rev: 0 },
      yard: [], yardLevel: 0, autoSell: true, yardFullAt: 0, cashRate: 0, awaySec: 0,
      stats: { built: 0, sold: 0, delivered: 0, earned: 0, spent: 0, contractsDone: 0, contractsExpired: 0, researchDone: 0, upgrades: 0, playSec: 0 },
      shift: blankShift(1, 0, 1500),
      reports: [], shiftNo: 1,
      rng: 0x9e3779b9,
      log: [],
      flags: { started: false, introSeen: false }
    };
    FACTORY_ORDER.forEach(function (fid) {
      s.powerhouse[fid] = 0;
      s.factories[fid] = { unlocked: fid === 'works1', lines: fid === 'works1' ? [newLine(fid, 0)] : [] };
    });
    return s;
  }

  /* ---------- log ---------- */
  function pushLog(state, entry) {
    entry.t = r4(state.simTime);
    state.log.push(entry);
    if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
  }

  /* ---------- steel (GDD 7) ---------- */
  function steelCap(state) { return 120 + 80 * clamp(state.railLevel || 0, 0, MAX_RAIL); }
  /* v1.2.1: the steelworks ladder is deep (40 levels) and keeps pace with fully upgraded lines:
     output = 0.7 x level + 0.02 x level^2 steel/s (0.7 at Lv 1, 4.0 at Lv 5, 9.0 at Lv 10, 30.0 at Lv 25, 60.0 at Lv 40).
     The cost ladder is unchanged: round(220 x 1.85^level). */
  function steelRateAt(level) { var l = clamp(level || 0, 0, MAX_MILL); return 0.7 * l + 0.02 * l * l; }
  function steelRate(state) { return steelRateAt(state.steelMill || 0); }
  function millCost(state) { return state.steelMill >= MAX_MILL ? 0 : Math.round(220 * Math.pow(1.85, state.steelMill)); }
  function railCost(state) { return state.railLevel >= MAX_RAIL ? 0 : Math.round(180 * Math.pow(1.9, state.railLevel)); }
  function buySteel(state) {
    if (state.cash < STEEL_LOT_COST) return { ok: false, reason: 'Need $' + Math.ceil(STEEL_LOT_COST - state.cash) + ' more.' };
    if (state.steel >= steelCap(state) - 0.01) return { ok: false, reason: 'Steel store is full.' };
    var add = Math.min(STEEL_LOT_AMOUNT, steelCap(state) - state.steel);
    state.cash -= STEEL_LOT_COST; noteSpend(state, 'steel', STEEL_LOT_COST);
    state.steel = r4(state.steel + add);
    state.shift.steelBought += add;
    return { ok: true, cost: STEEL_LOT_COST, added: add };
  }
  function upgradeSteelMill(state) {
    if (state.steelMill >= MAX_MILL) return { ok: false, code: 'max', reason: 'Steelworks is at top level.' };
    var cost = millCost(state);
    if (state.cash < cost) return { ok: false, code: 'cash', reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.' };
    state.cash -= cost; noteSpend(state, 'steelMill', cost); state.steelMill++; state.shift.upgrades++; state.stats.upgrades++;
    pushLog(state, { kind: 'upgrade', text: 'Steelworks level ' + state.steelMill + '. It now makes ' + steelRate(state).toFixed(1) + ' steel/s.' });
    return { ok: true, cost: cost };
  }
  function upgradeRailYard(state) {
    if (state.railLevel >= MAX_RAIL) return { ok: false, code: 'max', reason: 'Rail yard is at top level.' };
    var cost = railCost(state);
    if (state.cash < cost) return { ok: false, code: 'cash', reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.' };
    state.cash -= cost; noteSpend(state, 'rail', cost); state.railLevel++; state.shift.upgrades++; state.stats.upgrades++;
    pushLog(state, { kind: 'upgrade', text: 'Rail yard level ' + state.railLevel + '. Steel store now holds ' + steelCap(state) + '.' });
    return { ok: true, cost: cost };
  }

  /* ---------- power per factory and crew pool (GDD 7) ---------- */
  function powerhouseLevel(state, fid) { return clamp((state.powerhouse && state.powerhouse[fid]) || 0, 0, MAX_POWER); }
  function powerhouseCost(state, fid) { return state.powerhouse && state.powerhouse[fid] >= MAX_POWER ? 0 : Math.round(160 * Math.pow(1.55, powerhouseLevel(state, fid))); }
  function powerhouseInfo(state, fid) {
    var f = state.factories[fid];
    if (!f || !f.unlocked) return { ok: false, code: 'locked', cost: 0, reason: 'Factory is locked.' };
    var lvl = powerhouseLevel(state, fid);
    if (lvl >= MAX_POWER) return { ok: false, code: 'max', cost: 0, reason: 'Powerhouse is at top level.' };
    var cost = powerhouseCost(state, fid);
    if (state.cash < cost) return { ok: false, code: 'cash', cost: cost, reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.' };
    return { ok: true, cost: cost, next: lvl + 1, supply: FACTORIES[fid].powerBase + 4 * (lvl + 1) };
  }
  function buyPowerhouse(state, fid) {
    var info = powerhouseInfo(state, fid);
    if (!info.ok) return { ok: false, code: info.code, reason: info.reason };
    state.cash -= info.cost; noteSpend(state, 'power', info.cost);
    state.powerhouse[fid] = powerhouseLevel(state, fid) + 1;
    state.shift.upgrades++; state.stats.upgrades++;
    pushLog(state, { kind: 'upgrade', text: FACTORIES[fid].name + ' powerhouse level ' + state.powerhouse[fid] + '. Power supply ' + powerSupply(state, fid) + '.', factory: fid });
    return { ok: true, cost: info.cost };
  }
  /* Each station draws power: 1 unit at model tier 1, +0.5 per model tier and +0.5 per station tier. */
  function stationDraw(line, i) { return 1 + ((line.tier || 1) - 1) * 0.5 + (((line.stTier && line.stTier[i]) || 1) - 1) * 0.5; }
  function linePower(line) {
    var n = line.stations.length, t = 0;
    for (var i = 0; i < n; i++) t += stationDraw(line, i);
    return t;
  }
  /* Each line needs a crew: 2 workers per station, +1 per station for each model tier above Mk I. */
  function lineCrew(line) { return line.stations.length * (CREW_PER_STATION + ((line.tier || 1) - 1)); }
  function powerSupply(state, fid) {
    if (fid !== undefined) {
      var f = state.factories[fid];
      if (!f || !f.unlocked) return 0;
      return FACTORIES[fid].powerBase + 4 * powerhouseLevel(state, fid);
    }
    var t = 0;
    FACTORY_ORDER.forEach(function (id) { t += powerSupply(state, id); });
    return t;
  }
  function powerNeed(state, fid) {
    if (fid !== undefined) {
      var f = state.factories[fid];
      if (!f || !f.unlocked) return 0;
      var n = 0;
      f.lines.forEach(function (l) { if (l.model) n += linePower(l); });
      return n;
    }
    var t = 0;
    FACTORY_ORDER.forEach(function (id) { t += powerNeed(state, id); });
    return t;
  }
  function workersNeed(state) {
    var n = 0;
    FACTORY_ORDER.forEach(function (fid) {
      var f = state.factories[fid];
      if (!f || !f.unlocked) return;
      f.lines.forEach(function (l) { if (l.model) n += lineCrew(l); });
    });
    return n;
  }
  function powerTotals(state) { var need = powerNeed(state), supply = powerSupply(state); return { need: need, supply: supply, short: need > supply }; }
  function crewTotals(state) { var need = workersNeed(state); return { workers: state.workers, need: need, short: need > state.workers }; }
  function hireCost(state) { return Math.round(70 * Math.pow(1.17, state.hires)); }
  function hireWorkers(state) {
    var cost = hireCost(state);
    if (state.cash < cost) return { ok: false, code: 'cash', reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.' };
    state.cash -= cost; noteSpend(state, 'workers', cost); state.workers += 4; state.hires++; state.shift.upgrades++; state.stats.upgrades++;
    pushLog(state, { kind: 'upgrade', text: 'Four new workers joined the floor. Crew ' + state.workers + '.' });
    return { ok: true, cost: cost };
  }
  /* GDD 7: trained crews add a small quality bonus to sale price (+1% per level, tuning target), 5 levels. */
  function trainingCost(state) { return state.training >= MAX_TRAINING ? 0 : Math.round(500 * Math.pow(2, state.training)); }
  function buyTraining(state) {
    if (state.training >= MAX_TRAINING) return { ok: false, code: 'max', reason: 'Training is at top level.' };
    var cost = trainingCost(state);
    if (state.cash < cost) return { ok: false, code: 'cash', reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.' };
    state.cash -= cost; noteSpend(state, 'training', cost); state.training++; state.shift.upgrades++; state.stats.upgrades++;
    pushLog(state, { kind: 'upgrade', text: 'Crew training level ' + state.training + '. Sale prices +' + state.training + '%.' });
    return { ok: true, cost: cost };
  }

  /* GDD 7: power over capacity slows the newest line (earlier lines are served first); crew shortfall slows
     the newest staffed lines in factory order. Both degrade gracefully: never below 25% speed, never stop. */
  function computeSpeeds(state) {
    var map = {}, crewLeft = state.workers || 0;
    FACTORY_ORDER.forEach(function (fid) {
      var f = state.factories[fid];
      if (!f || !f.unlocked) return;
      var supply = powerSupply(state, fid), used = 0;
      f.lines.forEach(function (l, li) {
        if (!l.model) return;
        var pn = linePower(l);
        var avail = supply - used;
        var pf = avail >= pn ? 1 : Math.max(MIN_SPEED, clamp(avail / pn, 0, 1));
        used += pn;
        var cn = lineCrew(l), got = Math.min(cn, Math.max(0, crewLeft));
        crewLeft -= got;
        var cf = cn > 0 ? clamp(got / cn, MIN_SPEED, 1) : 1;
        map[fid + '-' + li] = {
          speed: Math.max(MIN_SPEED, pf * cf), powerF: pf, crewF: cf,
          powerNeed: pn, powerHave: Math.max(0, avail), powerFid: supply, crewNeed: cn, crewHave: got
        };
      });
    });
    return map;
  }
  function lineSpeed(state, fid, li) {
    var d = computeSpeeds(state)[fid + '-' + li];
    return d ? d.speed : 1;
  }
  /* speedFactor(state) -> slowest line; speedFactor(state, fid, li) -> that line. */
  function speedFactor(state, fid, li) {
    if (fid === undefined) {
      var m = computeSpeeds(state), min = 1;
      for (var k in m) if (m[k].speed < min) min = m[k].speed;
      return min;
    }
    return lineSpeed(state, fid, li);
  }
  function speedInfo(state, fid, li) {
    var d = computeSpeeds(state)[fid + '-' + li];
    return d || { speed: 1, powerF: 1, crewF: 1, powerNeed: 0, powerHave: 0, powerFid: powerSupply(state, fid), crewNeed: 0, crewHave: 0 };
  }
  /* kept for callers that still ask for a tooling factor: station tiers replaced tooling in v1.2.0 */
  function toolFactor() { return 1; }

  /* ---------- museum state helpers ---------- */
  function placedCount(state, list) {
    var n = 0;
    for (var i = 0; i < list.length; i++) if (state.museum.placed[list[i].id]) n++;
    return n;
  }
  /* GDD 9: completing a nation gives +5% sale prices for that nation's vehicles. */
  function nationComplete(state, nation) {
    var list = BY_NATION[nation] || [];
    return list.length > 0 && placedCount(state, list) === list.length;
  }
  function bonuses(state) {
    var nat = {}, market = 0;
    NATION_ORDER.forEach(function (n) {
      var ok = nationComplete(state, n);
      nat[n] = ok;
      if (ok) market += SIM.MUSEUM_BONUS;
    });
    return { nations: nat, market: round2(market), complete: Object.keys(nat).filter(function (k) { return nat[k]; }) };
  }
  /* GDD 14: open-market sale price is fixed at 1.6x unit cost. Completed nation: +5%. Trained crews: +1% per level. */
  function marketPrice(state, id, tier, simTime) {
    var v = VEH[id];
    var bonus = (nationComplete(state, v.nation) ? SIM.MUSEUM_BONUS : 0) + SIM.QUALITY_STEP * (state.training || 0);
    return Math.round(H.priceAt(v, tier || 1) * (1 + bonus));
  }
  function marketFactor(state, id) {
    var v = id ? VEH[id] : null;
    return (v && nationComplete(state, v.nation) ? SIM.MUSEUM_BONUS : 0) + SIM.QUALITY_STEP * (state.training || 0);
  }
  function marketFactorPct(state, id) { return Math.round(marketFactor(state, id) * 100); }
  function unitMargin(state, id, tier) { return marketPrice(state, id, tier) - H.unitCost(VEH[id]); }
  function incomePerHour(state) { return Math.round((state.cashRate || 0) * 3600); }

  /* ---------- research (GDD 14 curve: chapter gate + previous vehicle in the same tree) ---------- */
  function slotCountFor(chapter) { return chapter >= 4 ? 3 : (chapter >= 2 ? 2 : 1); }
  function slotInfo(state) {
    if (state.chapter >= 4) return { ok: false, code: 'max', cost: 0, reason: 'All three research slots are open.' };
    if (state.chapter >= 2) return { ok: false, code: 'chapter', cost: 0, reason: 'Slot 3 opens in Chapter 4. It is free.' };
    return { ok: false, code: 'chapter', cost: 0, reason: 'Slot 2 opens in Chapter 2. It is free.' };
  }
  function buyResearchSlot() { return { ok: false, code: 'chapter', reason: 'Research slots open with chapters. They are free.' }; }

  function isResearching(state, kind, id, tier) {
    var act = state.research.active;
    for (var i = 0; i < act.length; i++) {
      if (act[i].kind === kind && act[i].id === id && (act[i].tier || 0) === (tier || 0)) return act[i];
    }
    return null;
  }

  function researchInfo(state, kind, id, tier) {
    var v = VEH[id];
    if (!v) return { ok: false, code: 'bad', label: '', reason: 'Unknown vehicle.' };
    tier = tier || 0;
    var cur = state.research.done[id] || 0;
    if (kind === 'vehicle') {
      if (cur >= 1) return { ok: false, code: 'done', label: 'Done', reason: 'Blueprint ready' };
      if (state.chapter < v.ch) {
        var chName = v.ch === 5 ? 'the Epilogue' : ('Chapter ' + v.ch + ': ' + CHAPTERS[v.ch - 1].tag + ' ' + CHAPTERS[v.ch - 1].name);
        return { ok: false, code: 'chapter', label: 'Chapter ' + (v.ch === 5 ? 'Epilogue' : v.ch), reason: 'Opens in ' + chName + (v.ch === 5 ? ' after Chapter 4 is complete' : '') + '.' };
      }
      var prev = PREV[id];
      if (prev && (state.research.done[prev] || 0) < 1) return { ok: false, code: 'prev', label: 'Locked', reason: 'Research the ' + VEH[prev].name + ' first.' };
      if (isResearching(state, 'vehicle', id, 0)) return { ok: false, code: 'active', label: 'In progress', reason: 'Research is running' };
      var rc = v.rcost || 0;
      if (state.cash < rc) return { ok: false, code: 'cash', label: 'Need $' + Math.ceil(rc - state.cash) + ' more', reason: 'Costs $' + rc + '. Need $' + Math.ceil(rc - state.cash) + ' more.', cost: rc, time: v.research };
      return { ok: true, code: 'ready', cost: rc, time: v.research, label: 'Research', reason: (rc > 0 ? 'Costs $' + rc + ' · ' : 'Free · ') + fmtDur(v.research) };
    }
    /* tier upgrade: Mk II and Mk III model tiers */
    if (tier < 2 || tier > 3) return { ok: false, code: 'bad', label: '', reason: 'Bad tier' };
    if (cur < 1) return { ok: false, code: 'prev', label: 'Locked', reason: 'Research the ' + v.name + ' blueprint first.' };
    if (cur >= tier) return { ok: false, code: 'done', label: 'Done', reason: TIERS[tier].name + ' is ready' };
    if (cur < tier - 1) return { ok: false, code: 'prev', label: 'Locked', reason: 'Research ' + TIERS[tier - 1].name + ' first' };
    if (isResearching(state, 'tier', id, tier)) return { ok: false, code: 'active', label: 'In progress', reason: 'Research is running' };
    var cost = H.tierCost(v, tier);
    var time = H.tierResearchTime(v, tier);
    if (state.cash < cost) return { ok: false, code: 'cash', label: 'Need $' + Math.ceil(cost - state.cash) + ' more', reason: 'Need $' + Math.ceil(cost - state.cash) + ' more. Costs $' + cost + '.', cost: cost, time: time };
    return { ok: true, code: 'ready', cost: cost, time: time, label: 'Upgrade', reason: 'Takes ' + fmtDur(time) + ' and $' + cost };
  }
  function fmtDur(sec) {
    sec = Math.round(sec);
    if (sec < 60) return sec + ' s';
    if (sec < 3600) return Math.round(sec / 60) + ' min';
    return (Math.round(sec / 360) / 10) + ' h';
  }

  function startResearch(state, kind, id, tier) {
    tier = tier || 0;
    var info = researchInfo(state, kind, id, tier);
    if (!info.ok) return { ok: false, reason: info.reason, code: info.code };
    if (state.research.active.length >= state.researchSlots) {
      return { ok: false, code: 'slots', reason: 'All ' + state.researchSlots + ' research slot' + (state.researchSlots > 1 ? 's are' : ' is') + ' busy.' };
    }
    if (info.cost > 0) {
      if (state.cash < info.cost) return { ok: false, code: 'cash', reason: 'Not enough cash.' };
      state.cash -= info.cost;
      noteSpend(state, 'research', info.cost);
    }
    var v = VEH[id];
    var item = {
      kind: kind, id: id, tier: tier, remaining: info.time, total: info.time,
      label: kind === 'vehicle' ? v.name : (v.name + ' ' + TIERS[tier].name), startedAt: state.simTime
    };
    state.research.active.push(item);
    if (kind === 'vehicle') pushLog(state, { kind: 'research', text: 'Research started: ' + v.name + '.' });
    else pushLog(state, { kind: 'research', text: 'Upgrade research started: ' + v.name + ' ' + TIERS[tier].name + '.' });
    return { ok: true, item: item };
  }

  function chapter4Complete(state) {
    for (var i = 0; i < ROSTER.length; i++) {
      if (ROSTER[i].ch === 4 && (state.research.done[ROSTER[i].id] || 0) < 1) return false;
    }
    return true;
  }
  function chapterProgress(state) {
    var total = 0, done = 0;
    for (var i = 0; i < ROSTER.length; i++) {
      if (ROSTER[i].ch === 4) { total++; if ((state.research.done[ROSTER[i].id] || 0) >= 1) done++; }
    }
    return { done: done, total: total, complete: total > 0 && done === total };
  }

  function completeResearch(state, r) {
    var v = VEH[r.id];
    state.stats.researchDone++;
    state.shift.researchDone++;
    if (r.kind === 'vehicle') {
      state.research.done[r.id] = Math.max(state.research.done[r.id] || 0, 1);
      pushLog(state, { kind: 'research', text: 'Blueprint ready: ' + v.name + '!', research: r.id });
      var f = state.factories[v.factory];
      if (f && f.unlocked) {
        var empty = null;
        for (var i = 0; i < f.lines.length; i++) if (!f.lines[i].model) { empty = f.lines[i]; break; }
        if (empty) {
          empty.model = v.id;
          empty.tier = Math.max(1, state.research.done[v.id] || 1);
          pushLog(state, { kind: 'line', text: FACTORIES[v.factory].name + ' Line ' + (empty.idx + 1) + ' now builds the ' + v.name + '.', factory: v.factory, line: empty.idx });
        }
      }
      /* GDD 8/14: the Epilogue opens when every Ch4 vehicle is researched ("Chapter 4 complete"). */
      if (state.chapter === 4 && chapter4Complete(state)) unlockChapter(state, 5);
    } else {
      state.research.done[r.id] = Math.max(state.research.done[r.id] || 0, r.tier);
      pushLog(state, { kind: 'tier', text: 'Upgrade ready: ' + v.name + ' ' + TIERS[r.tier].name + '!', research: r.id, tier: r.tier });
      FACTORY_ORDER.forEach(function (fid) {
        var fac = state.factories[fid];
        if (!fac.unlocked) return;
        fac.lines.forEach(function (l) {
          if (l.model === r.id && l.tier < r.tier) {
            l.tier = r.tier;
            pushLog(state, { kind: 'line', text: FACTORIES[fid].name + ' Line ' + (l.idx + 1) + ' moves up to ' + TIERS[r.tier].name + '.', factory: fid, line: l.idx });
          }
        });
      });
    }
    state.contracts.nextOfferAt = Math.min(state.contracts.nextOfferAt, state.simTime);
  }

  /* ---------- chapters (GDD 8: 1939, 1941, 1943, 1945, Epilogue) ---------- */
  function unlockChapter(state, n) {
    state.chapter = n;
    state.chaptersBought[n] = true;
    state.researchSlots = Math.max(state.researchSlots, slotCountFor(n));
    var ch = CHAPTERS[n - 1];
    (ch.opens || []).forEach(function (fid) {
      var f = state.factories[fid];
      if (f && !f.unlocked) {
        f.unlocked = true;
        if (!f.lines.length) f.lines.push(newLine(fid, 0));
      }
    });
    state.contracts.nextOfferAt = Math.min(state.contracts.nextOfferAt, state.simTime);
    pushLog(state, { kind: 'chapter', text: 'Chapter ' + n + (n === 5 ? ' — Epilogue' : '') + ' is open: ' + ch.name + ' (' + ch.tag + ')!', chapter: n });
  }
  function chapterInfo(state, n) {
    if (n === undefined) n = state.chapter + 1;
    if (n <= state.chapter) return { ok: false, code: 'done', cost: 0, reason: 'Already open.' };
    if (n > CHAPTERS.length) return { ok: false, code: 'locked', cost: 0, reason: 'There are only five chapters.' };
    if (n > state.chapter + 1) return { ok: false, code: 'locked', cost: 0, reason: 'Opens after Chapter ' + (n - 1) + '.' };
    if (n === 5) {
      var cp = chapterProgress(state);
      if (!cp.complete) return { ok: false, code: 'epilogue', cost: 0, reason: 'Chapter 4 complete first: ' + cp.done + ' of ' + cp.total + ' 1945 vehicles researched.', done: cp.done, total: cp.total };
      return { ok: true, code: 'ready', cost: 0, reason: 'Chapter 4 complete. The hangar opens.' };
    }
    var ch = CHAPTERS[n - 1], cost = ch.buy;
    if (state.cash < cost) return { ok: false, code: 'cash', cost: cost, reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.', n: n, opens: ch.opens };
    return { ok: true, code: 'ready', cost: cost, reason: 'Opens ' + ch.opens.map(function (f) { return FACTORIES[f].name; }).join(' and ') + '.', n: n, opens: ch.opens };
  }
  function buyChapter(state, n) {
    var info = chapterInfo(state, n);
    if (!info.ok) return { ok: false, code: info.code, reason: info.reason, cost: info.cost || 0 };
    if (info.cost > 0) {
      if (state.cash < info.cost) return { ok: false, code: 'cash', reason: 'Not enough cash.' };
      state.cash -= info.cost;
      noteSpend(state, 'chapter', info.cost);
      state.shift.upgrades++; state.stats.upgrades++;
    }
    unlockChapter(state, n);
    return { ok: true, cost: info.cost, chapter: n };
  }

  /* ---------- factories, lines, stations ---------- */
  function noteSpend(state, key, amount) {
    state.shift.spent[key] = (state.shift.spent[key] || 0) + amount;
    state.shift.spentTotal += amount;
    state.stats.spent += amount;
  }
  function maxLines(state) { return state.chapter >= 5 ? 3 : 2; }
  function lineUnlockInfo(state, factoryId) {
    var f = state.factories[factoryId];
    if (!f || !f.unlocked) return { ok: false, code: 'locked', reason: 'Factory is locked', cost: 0 };
    if (f.lines.length >= maxLines(state)) {
      if (f.lines.length >= 3) return { ok: false, code: 'max', cost: 0, reason: 'All three lines are open.' };
      return { ok: false, code: 'chapter', cost: 0, reason: 'Line 3 opens in the Epilogue' };
    }
    var cost = f.lines.length === 0 ? 0 : (f.lines.length === 1 ? FACTORIES[factoryId].line2Cost : FACTORIES[factoryId].line3Cost);
    if (state.cash < cost) return { ok: false, code: 'cash', cost: cost, reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.' };
    return { ok: true, cost: cost, next: f.lines.length + 1 };
  }
  function unlockLine(state, factoryId) {
    var info = lineUnlockInfo(state, factoryId);
    if (!info.ok) return { ok: false, reason: info.reason, code: info.code };
    if (info.cost > 0) { state.cash -= info.cost; noteSpend(state, 'line', info.cost); }
    var f = state.factories[factoryId];
    var line = newLine(factoryId, f.lines.length);
    f.lines.push(line);
    state.shift.upgrades++; state.stats.upgrades++;
    pushLog(state, { kind: 'upgrade', text: FACTORIES[factoryId].name + ' Line ' + (line.idx + 1) + ' is open.', factory: factoryId, line: line.idx });
    return { ok: true, line: line, cost: info.cost };
  }

  /* GDD 5/14: station tiers 1-5, each tier costs x1.8 the previous and gives x1.5 output (time / 1.5). */
  function stationCost(state, fid, li, si, nextTier) {
    var line = state.factories[fid].lines[li];
    var v = VEH[line.model];
    if (!v) return 0;
    return H.stationCost(v, nextTier);
  }
  function stationInfo(state, fid, li, si) {
    var f = state.factories[fid];
    if (!f || !f.unlocked) return { ok: false, code: 'locked', cost: 0, reason: 'Factory is locked.' };
    var line = f.lines[li];
    if (!line) return { ok: false, code: 'bad', cost: 0, reason: 'No line here.' };
    var lvl = (line.stTier && line.stTier[si]) || 1;
    if (!line.model) return { ok: false, code: 'nomodel', cost: 0, reason: 'Pick a model for this line first.' };
    if (lvl >= SIM.STATION_TIER_MAX) return { ok: false, code: 'max', cost: 0, reason: 'Top station tier' };
    var cost = H.stationCost(VEH[line.model], lvl + 1);
    if (state.cash < cost) return { ok: false, code: 'cash', cost: cost, reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.', next: lvl + 1 };
    return { ok: true, cost: cost, next: lvl + 1, level: lvl };
  }
  function upgradeStation(state, fid, li, si) {
    var info = stationInfo(state, fid, li, si);
    if (!info.ok) return { ok: false, code: info.code, reason: info.reason };
    var line = state.factories[fid].lines[li];
    state.cash -= info.cost; noteSpend(state, 'station', info.cost);
    line.stTier[si] = ((line.stTier[si] || 1) + 1);
    state.shift.upgrades++; state.stats.upgrades++;
    var nm = CLASSES[FACTORIES[fid].cls].station[si];
    pushLog(state, { kind: 'upgrade', text: FACTORIES[fid].name + ' Line ' + (li + 1) + ': ' + nm + ' station is now tier ' + line.stTier[si] + '.', factory: fid, line: li });
    return { ok: true, cost: info.cost, level: line.stTier[si] };
  }

  /* GDD 5: build time = sum of station times. Slowest station = bottleneck, with its share of build time. */
  function stationTimesFor(line) {
    var v = line.model ? VEH[line.model] : null, n = line.stations.length, out = [];
    for (var i = 0; i < n; i++) {
      out.push(v ? H.stationTime(v, line.tier || 1, (line.stTier && line.stTier[i]) || 1, i) : 0);
    }
    return out;
  }
  function bottleneckOf(times) {
    var total = 0, idx = -1, max = -1;
    for (var i = 0; i < times.length; i++) { total += times[i]; if (times[i] > max) { max = times[i]; idx = i; } }
    return { idx: idx, time: max, total: total, share: total > 0 ? max / total : 0, times: times };
  }
  function lineBottleneck(state, fid, li) {
    var line = state.factories[fid].lines[li];
    return bottleneckOf(stationTimesFor(line));
  }
  function lineBuildTime(state, fid, li) {
    var t = stationTimesFor(state.factories[fid].lines[li]), s = 0;
    for (var i = 0; i < t.length; i++) s += t[i];
    return s;
  }
  /* View model for the station rows: name, tier, share, time, bottleneck flag, upgrade info. */
  function stationInfos(state, fid, li) {
    var line = state.factories[fid].lines[li];
    if (!line) return [];
    var bn = bottleneckOf(stationTimesFor(line));
    var names = CLASSES[FACTORIES[fid].cls].station, out = [];
    for (var i = 0; i < names.length; i++) {
      var inf = line.model ? stationInfo(state, fid, li, i) : { ok: false, code: 'nomodel', cost: 0, reason: 'Pick a model first.' };
      out.push({
        i: i, name: names[i], tier: (line.stTier && line.stTier[i]) || 1, time: bn.times[i],
        share: bn.total > 0 ? bn.times[i] / bn.total : 0, bottleneck: i === bn.idx,
        up: inf, cost: line.model ? H.stationCost(VEH[line.model], Math.min(SIM.STATION_TIER_MAX, ((line.stTier && line.stTier[i]) || 1) + 1)) : 0
      });
    }
    return out;
  }

  /* GDD 5: retool a line to another researched vehicle of the same class for 25% of that vehicle's line cost. */
  function retoolInfo(state, fid, li, modelId) {
    var f = state.factories[fid];
    if (!f || !f.unlocked) return { ok: false, code: 'locked', cost: 0, reason: 'Factory is locked.' };
    var line = f.lines[li];
    if (!line) return { ok: false, code: 'bad', cost: 0, reason: 'No such line.' };
    var v = VEH[modelId];
    if (!v || v.factory !== fid) return { ok: false, code: 'bad', cost: 0, reason: 'This factory cannot build that vehicle.' };
    if ((state.research.done[modelId] || 0) < 1) return { ok: false, code: 'locked', cost: 0, reason: 'Research the blueprint first.' };
    if (line.model === modelId) return { ok: true, cost: 0, same: true };
    var cost = line.model ? H.retoolCost(v) : 0;
    if (state.cash < cost) return { ok: false, code: 'cash', cost: cost, reason: 'Retool costs $' + cost + '. Need $' + Math.ceil(cost - state.cash) + ' more.' };
    return { ok: true, cost: cost, retool: cost > 0 };
  }
  function assignModel(state, factoryId, idx, modelId) {
    var f = state.factories[factoryId];
    if (!f || !f.unlocked) return { ok: false, reason: 'Factory is locked.' };
    var line = f.lines[idx];
    if (!line) return { ok: false, reason: 'No such line.' };
    if (modelId === null || modelId === '') {
      line.model = null; line.blocked = false;
      pushLog(state, { kind: 'line', text: FACTORIES[factoryId].name + ' Line ' + (idx + 1) + ' stopped.' });
      return { ok: true, stopped: true };
    }
    var info = retoolInfo(state, factoryId, idx, modelId);
    if (!info.ok) return { ok: false, reason: info.reason, code: info.code, cost: info.cost };
    if (info.same) return { ok: true, cost: 0 };
    var v = VEH[modelId];
    if (info.cost > 0) {
      state.cash -= info.cost;
      noteSpend(state, 'retool', info.cost);
      pushLog(state, { kind: 'line', text: FACTORIES[factoryId].name + ' Line ' + (idx + 1) + ' retooled for the ' + v.name + ' (−$' + info.cost + ').', factory: factoryId, line: idx });
    }
    line.model = modelId;
    line.tier = clamp(state.research.done[modelId] || 1, 1, 3);
    line.blocked = false;
    /* a retool clears the stations */
    for (var i = 0; i < line.stations.length; i++) line.stations[i] = null;
    pushLog(state, { kind: 'line', text: FACTORIES[factoryId].name + ' Line ' + (idx + 1) + ' now builds the ' + v.name + ' ' + TIERS[line.tier].name + '.', factory: factoryId, line: idx });
    return { ok: true, cost: info.cost };
  }

  /* ---------- contracts (GDD 6) ---------- */
  /* Pay is a multiple of the open-market price (1.6x unit cost). */
  function contractPay(state, type, id, tier, mult) {
    var v = VEH[id];
    var m = (typeof mult === 'number') ? mult : CT[type].mult[0];
    return Math.round(H.priceAt(v, tier || 1) * m);
  }
  function eligibleModels(state) {
    return ROSTER.filter(function (v) { return (state.research.done[v.id] || 0) >= 1; });
  }
  function contractNeed(c) { return c.need; }
  function contractGot(c) {
    var g = 0;
    for (var i = 0; i < c.parts.length; i++) g += c.parts[i].got;
    return g;
  }
  function splitTotal(state, total, k) {
    /* random positive integer split of total into k parts */
    var out = [], left = total;
    for (var i = 0; i < k; i++) {
      var max = left - (k - 1 - i);
      var min = i === k - 1 ? max : Math.max(1, Math.min(max, Math.floor(total / k * 0.5)));
      var n = i === k - 1 ? left : randInt(state, min, Math.max(min, Math.min(max, Math.ceil(total / k * 1.5))));
      out.push(Math.max(1, n)); left -= Math.max(1, n);
    }
    if (left > 0) out[out.length - 1] += left;
    return out;
  }
  function makeOffer(state, type) {
    var models = eligibleModels(state);
    if (!models.length) return null;
    var o = { cid: state.contracts.serial++, type: type, mult: CT[type].mult[0], parts: [], need: 0, pay: 0, museumCredit: false, deadline: 0, created: r4(state.simTime) };
    if (type === 'army') {
      var v = pick(state, models);
      o.mult = round2(CT.army.mult[0] + (CT.army.mult[1] - CT.army.mult[0]) * rand(state));
      o.parts.push({ id: v.id, need: randInt(state, 10, 40), pay: 0, got: 0 });
      o.deadline = randInt(state, 6 * 3600, 24 * 3600);
    } else if (type === 'rush') {
      var vr = pick(state, models);
      o.mult = 2.0;
      o.parts.push({ id: vr.id, need: randInt(state, 5, 15), pay: 0, got: 0 });
      o.deadline = randInt(state, 3600, 4 * 3600);
    } else if (type === 'export') {
      /* Lend-Lease: a mixed set across 2-3 distinct types, 20-60 total, 12-48 h. Rewards older lines: roster order weights. */
      if (models.length < 2) return null;
      var k = models.length >= 3 && rand(state) < 0.5 ? 3 : 2;
      var pool = models.slice(), chosen = [];
      for (var i = 0; i < k; i++) {
        var wsum = 0, w = [];
        for (var j = 0; j < pool.length; j++) { w.push(pool.length - j + 1); wsum += w[j]; }
        var r = rand(state) * wsum, idx = 0;
        for (idx = 0; idx < pool.length; idx++) { r -= w[idx]; if (r < 0) break; }
        if (idx >= pool.length) idx = pool.length - 1;
        chosen.push(pool.splice(idx, 1)[0]);
      }
      var total = randInt(state, 20, 60);
      var needs = splitTotal(state, total, k);
      o.mult = round2(CT.export.mult[0] + (CT.export.mult[1] - CT.export.mult[0]) * rand(state));
      o.parts = chosen.map(function (m, q) { return { id: m.id, need: needs[q], pay: 0, got: 0 }; });
      o.deadline = randInt(state, 12 * 3600, 48 * 3600);
    } else {
      /* Prestige Commission: only museum-grade capital ships and heavy aircraft (roster entries marked prestige). */
      var pres = models.filter(function (m) { return m.prestige; });
      if (!pres.length) return null;
      var vp = pick(state, pres);
      o.mult = round2(3 + 2 * rand(state));
      o.parts.push({ id: vp.id, need: 1, pay: 0, got: 0 });
      o.deadline = randInt(state, 3 * 86400, 7 * 86400);
      o.museumCredit = true;
    }
    o.need = 0;
    o.parts.forEach(function (p) { p.pay = contractPay(state, type, p.id, 1, o.mult); o.need += p.need; o.pay += p.pay * p.need; });
    return o;
  }
  function refreshOffers(state) {
    state.contracts.nextOfferAt = r4(state.simTime + SIM.OFFER_REFRESH);
    state.contracts.offers = [];
    var models = eligibleModels(state);
    if (!models.length) return;
    var offers = state.contracts.offers;
    var avail = ['army'];
    if (state.chapter >= 2 && models.length >= 2) avail.push('export');
    if (state.chapter >= 3) avail.push('rush');
    if (state.chapter >= 4 && models.some(function (m) { return m.prestige; })) avail.push('special');
    /* one offer of each type that is open in this chapter, then fill up to 4 with the recurring types */
    var fill = ['army', 'export', 'rush'].filter(function (t) { return avail.indexOf(t) >= 0; });
    avail.forEach(function (t) {
      if (offers.length >= SIM.MAX_OFFERS) return;
      var o = makeOffer(state, t);
      if (o) offers.push(o);
    });
    for (var guard = 0; offers.length < SIM.MAX_OFFERS && guard < 12 && fill.length; guard++) {
      var t2 = fill[Math.floor(rand(state) * fill.length) % fill.length];
      var o2 = makeOffer(state, t2);
      if (o2) offers.push(o2);
    }
  }
  function acceptOffer(state, oid) {
    var offers = state.contracts.offers, idx = -1;
    for (var i = 0; i < offers.length; i++) if (offers[i].cid === oid) { idx = i; break; }
    if (idx < 0) return { ok: false, reason: 'That offer is no longer on the board.' };
    if (state.contracts.active.length >= SIM.MAX_ACTIVE_CONTRACTS) return { ok: false, reason: 'You can hold ' + SIM.MAX_ACTIVE_CONTRACTS + ' active orders at most.' };
    var o = offers[idx];
    var c = {
      cid: o.cid, type: o.type, mult: o.mult, museumCredit: !!o.museumCredit,
      parts: o.parts.map(function (p) { return { id: p.id, need: p.need, pay: p.pay, got: 0 }; }),
      need: o.need, pay: o.pay, deadline: o.deadline,
      acceptedAt: r4(state.simTime), endsAt: r4(state.simTime + o.deadline), earned: 0
    };
    offers.splice(idx, 1);
    state.contracts.active.push(c);
    pushLog(state, { kind: 'contract', text: CT[c.type].name + ' accepted: ' + c.need + ' vehicles (' + c.parts.map(function (p) { return p.need + ' × ' + VEH[p.id].name; }).join(', ') + ').' });
    deliverYardToContracts(state);
    return { ok: true, contract: c };
  }
  function declineOffer(state, oid) {
    var offers = state.contracts.offers;
    for (var i = 0; i < offers.length; i++) {
      if (offers[i].cid === oid) { offers.splice(i, 1); return { ok: true }; }
    }
    return { ok: false, reason: 'That offer is gone.' };
  }
  /* ---------- sale yard, market sales, first-example museum choice ---------- */
  function yardCap(state) { return YARD_BASE + YARD_STEP * clamp(state.yardLevel || 0, 0, YARD_MAX_LEVEL); }
  function yardUpgradeCost(state) { return state.yardLevel >= YARD_MAX_LEVEL ? 0 : Math.round(YARD_COST * Math.pow(2.1, state.yardLevel)); }
  function yardUpgradeInfo(state) {
    if (state.yardLevel >= YARD_MAX_LEVEL) return { ok: false, code: 'max', cost: 0, reason: 'Sale yard is at top size.' };
    var cost = yardUpgradeCost(state);
    if (state.cash < cost) return { ok: false, code: 'cash', cost: cost, reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.' };
    return { ok: true, cost: cost, next: yardCap(state) + YARD_STEP };
  }
  function upgradeYard(state) {
    var info = yardUpgradeInfo(state);
    if (!info.ok) return info;
    state.cash -= info.cost; noteSpend(state, 'yard', info.cost); state.yardLevel++; state.shift.upgrades++; state.stats.upgrades++;
    pushLog(state, { kind: 'upgrade', text: 'Sale yard enlarged. It now holds ' + yardCap(state) + ' vehicles.' });
    return { ok: true, cost: info.cost };
  }
  function findContract(state, model) {
    var best = null, bestPart = null, act = state.contracts.active;
    for (var i = 0; i < act.length; i++) {
      var c = act[i];
      if (state.simTime >= c.endsAt) continue;
      for (var p = 0; p < c.parts.length; p++) {
        var part = c.parts[p];
        if (part.id !== model || part.got >= part.need) continue;
        if (!best || c.endsAt < best.endsAt || (c.endsAt === best.endsAt && c.cid < best.cid)) { best = c; bestPart = part; }
      }
    }
    return best ? { c: best, part: bestPart } : null;
  }
  /* GDD 9: a finished prestige commission counts as museum credit and places the vehicle in its national gallery. */
  function creditMuseum(state, id, text) {
    if (!state.museum.placed[id]) { state.museum.placed[id] = true; state.museum.credit[id] = true; state.museum.rev = (state.museum.rev || 0) + 1; }
    state.museum.choice[id] = 'placed';
    state.museum.built[id] = Math.max(state.museum.built[id] || 0, 1);
    for (var i = 0; i < state.yard.length; i++) if (state.yard[i].model === id) state.yard[i].first = false;
    var v = VEH[id];
    pushLog(state, { kind: 'museum', text: (text || 'Placed in the museum') + ': ' + (v ? v.name : id) + '.', model: id });
  }
  function payDelivery(state, c, part, item) {
    var v = VEH[item.model], sh = state.shift, tierName = TIERS[item.tier || 1].name;
    var pay = part.pay, cost = H.unitCost(v);
    state.cash += pay - cost;
    noteSpend(state, 'materials', cost);
    state.stats.earned += pay;
    part.got++;
    c.earned += pay;
    addMap(sh.delivered, item.model, 1);
    sh.contractCash += pay;
    state.stats.delivered++;
    pushLog(state, { kind: 'deliver', text: v.name + ' ' + tierName + ' sent to ' + CT[c.type].name + ' (+$' + pay + ')', model: item.model, amount: pay, ctype: c.type });
    if (contractGot(c) >= c.need) {
      sh.contractsDone++; state.stats.contractsDone++;
      state.contracts.active = state.contracts.active.filter(function (x) { return x !== c; });
      var credit = null;
      if (c.museumCredit) { credit = c.parts[0].id; creditMuseum(state, credit, CT[c.type].name + ' finished: museum credit'); }
      pushLog(state, { kind: 'contractDone', text: CT[c.type].name + ' completed: ' + c.need + ' vehicles, +$' + c.earned + '.' + (credit ? ' Museum credit: ' + VEH[credit].name + ' is now in its gallery.' : ''), model: credit || c.parts[0].id, amount: c.earned, ctype: c.type, museumCredit: !!credit });
    }
  }
  function sellMarket(state, item) {
    var v = VEH[item.model], sh = state.shift;
    var price = marketPrice(state, item.model, item.tier || 1, state.simTime);
    var cost = H.unitCost(v);
    state.cash += price - cost;
    noteSpend(state, 'materials', cost);
    state.cashRate += price / RATE_WINDOW;
    state.stats.earned += price;
    state.stats.sold++;
    addMap(sh.sold, item.model, 1);
    sh.marketCash += price;
    pushLog(state, { kind: 'sale', text: v.name + ' ' + TIERS[item.tier || 1].name + ' sold for $' + price + ' (+$' + (price - cost) + ' after materials)', model: item.model, amount: price, tier: item.tier || 1 });
  }
  function anyLineBlocked(state) {
    for (var fi = 0; fi < FACTORY_ORDER.length; fi++) {
      var f = state.factories[FACTORY_ORDER[fi]];
      if (!f || !f.unlocked) continue;
      for (var li = 0; li < f.lines.length; li++) if (f.lines[li].blocked) return true;
    }
    return false;
  }
  /* A vehicle that just finished the last station:
     1. First example of a vehicle: it parks in the yard flagged "first" and waits for the player's choice
        (sell it, or place it in the museum for free). This happens even with auto-sell on. GDD 9.
     2. Otherwise: fill an active order first, then auto-sell, then park in the yard.
     Returns false when the yard is full and auto-sell is off: the line holds the vehicle at final assembly. */
  function pendingFirstFor(state, id) {
    for (var i = 0; i < state.yard.length; i++) {
      var it = state.yard[i];
      if (it.model === id && it.first && !state.museum.choice[id] && !state.museum.placed[id]) return true;
    }
    return false;
  }
  function arrivalOutcome(state, item) {
    var id = item.model;
    /* a Prestige Commission for this vehicle takes the first example too: the contract itself places it in the museum */
    var fc0 = findContract(state, id);
    if (fc0 && fc0.c.museumCredit) { payDelivery(state, fc0.c, fc0.part, item); return true; }
    if (!state.museum.choice[id] && !state.museum.placed[id] && !pendingFirstFor(state, id)) {
      state.yard.push({ model: id, tier: item.tier || 1, at: r4(state.simTime), first: true });
      state.museum.built[id] = Math.max(state.museum.built[id] || 0, item.tier || 1);
      state.museum.rev = (state.museum.rev || 0) + 1;
      pushLog(state, { kind: 'first', text: 'First ' + VEH[id].name + ' built. Sell it, or place it in the museum for free.', model: id, amount: 0, tier: item.tier || 1 });
      return true;
    }
    var f = findContract(state, id);
    if (f) { payDelivery(state, f.c, f.part, item); return true; }
    if (state.autoSell) { sellMarket(state, item); return true; }
    if (state.yard.length < yardCap(state)) { state.yard.push({ model: id, tier: item.tier || 1, at: r4(state.simTime) }); return true; }
    return false;
  }
  function deliverYardToContracts(state) {
    for (var guard = 0; guard < 300; guard++) {
      var moved = false;
      for (var i = 0; i < state.yard.length; i++) {
        var it = state.yard[i];
        if (it.first && !state.museum.choice[it.model] && !state.museum.placed[it.model]) continue;
        var f = findContract(state, it.model);
        if (f) { state.yard.splice(i, 1); payDelivery(state, f.c, f.part, it); moved = true; break; }
      }
      if (!moved) break;
    }
  }
  /* GDD 9: placing the first example is free and permanent; the line keeps producing for sale. */
  function firstPending(state) {
    for (var i = 0; i < state.yard.length; i++) {
      var it = state.yard[i];
      if (it.first && !state.museum.choice[it.model] && !state.museum.placed[it.model]) return i;
    }
    return -1;
  }
  function placeInMuseum(state, idx) {
    if (idx < 0 || idx >= state.yard.length) return { ok: false, reason: 'No vehicle there.' };
    var item = state.yard[idx], id = item.model;
    if (state.museum.placed[id]) return { ok: false, code: 'placed', reason: 'This vehicle is already in the museum.' };
    state.yard.splice(idx, 1);
    state.museum.placed[id] = true;
    state.museum.choice[id] = 'placed';
    state.museum.built[id] = Math.max(state.museum.built[id] || 0, item.tier || 1);
    state.museum.rev = (state.museum.rev || 0) + 1;
    var v = VEH[id];
    pushLog(state, { kind: 'museum', text: 'Placed in the museum: ' + v.name + ' (' + NATIONS[v.nation].gallery + ').', model: id, tier: item.tier || 1, amount: 0 });
    var ns = nationStats(state)[v.nation];
    if (ns && ns.complete) pushLog(state, { kind: 'museum', text: NATIONS[v.nation].gallery + ' is complete! ' + NATIONS[v.nation].name + ' vehicles sell for +5%.', model: id });
    return { ok: true, model: id };
  }
  /* revenue = net cash gain after materials (the margin); gross = market price total. Selling the first example records the "sold" choice. */
  function sellYardItem(state, idx) {
    if (idx < 0 || idx >= state.yard.length) return { ok: false, reason: 'No vehicle there.' };
    var item = state.yard.splice(idx, 1)[0];
    if (!state.museum.choice[item.model] && !state.museum.placed[item.model]) {
      state.museum.choice[item.model] = 'sold';
      state.museum.rev = (state.museum.rev || 0) + 1;
      pushLog(state, { kind: 'museum', text: 'First ' + VEH[item.model].name + ' sold. Its museum plinth stays empty.', model: item.model });
    }
    var price = marketPrice(state, item.model, item.tier || 1, state.simTime);
    sellMarket(state, item);
    return { ok: true, item: item, gross: price, revenue: price - H.unitCost(VEH[item.model]) };
  }
  function sellAllYard(state, skipPending) {
    var n = 0, revenue = 0, gross = 0;
    for (var guard = 0; guard < 600 && state.yard.length; guard++) {
      var idx = 0;
      if (skipPending) { idx = -1; for (var i = 0; i < state.yard.length; i++) { var it = state.yard[i]; if (!(it.first && !state.museum.choice[it.model] && !state.museum.placed[it.model])) { idx = i; break; } } if (idx < 0) break; }
      var item = state.yard.splice(idx, 1)[0];
      if (!state.museum.choice[item.model] && !state.museum.placed[item.model]) { state.museum.choice[item.model] = 'sold'; state.museum.rev = (state.museum.rev || 0) + 1; }
      var price = marketPrice(state, item.model, item.tier || 1, state.simTime);
      gross += price;
      sellMarket(state, item);
      revenue += price - H.unitCost(VEH[item.model]);
      n++;
    }
    return { ok: true, n: n, revenue: revenue, gross: gross };
  }
  function setAutoSell(state, on) {
    on = !!on;
    if (state.autoSell === on) return { ok: true, autoSell: on };
    state.autoSell = on;
    pushLog(state, { kind: 'yard', text: on ? 'Auto-sell is on. Finished vehicles sell at once.' : 'Auto-sell is off. Finished vehicles park in the sale yard.' });
    return { ok: true, autoSell: on };
  }

  /* ---------- simulation ---------- */
  function stepOnce(state, offline, speedMul) {
    var dt = SIM.STEP;
    var mul = (typeof speedMul === 'number' && speedMul > 0) ? speedMul : 1;
    state.simTime = r4(state.simTime + dt);
    state.stats.playSec = r4(state.stats.playSec + dt);
    if (offline) state.shift.offlineSec = r4(state.shift.offlineSec + dt);
    else state.shift.onlineSec = r4(state.shift.onlineSec + dt);
    if (state.cashRate > 0) state.cashRate = Math.max(0, state.cashRate - state.cashRate * dt / RATE_WINDOW);

    /* steelworks trickles steel into the store */
    if (state.steelMill > 0) state.steel = Math.min(steelCap(state), r4(state.steel + steelRate(state) * dt));

    /* research slots tick down (full rate offline too) */
    var act = state.research.active;
    for (var ri = act.length - 1; ri >= 0; ri--) {
      var r = act[ri];
      r.remaining = r4(r.remaining - dt);
      if (r.remaining <= 1e-6) { act.splice(ri, 1); completeResearch(state, r); }
    }

    /* contract board refresh */
    if (state.simTime >= state.contracts.nextOfferAt) refreshOffers(state);

    /* active contracts that ran out of time */
    var expired = [], ca = state.contracts.active;
    for (var ci = 0; ci < ca.length; ci++) if (state.simTime >= ca[ci].endsAt) expired.push(ca[ci]);
    if (expired.length) {
      state.contracts.active = ca.filter(function (c) { return expired.indexOf(c) < 0; });
      for (var ei = 0; ei < expired.length; ei++) {
        state.shift.contractsExpired++; state.stats.contractsExpired++;
        pushLog(state, { kind: 'expire', text: CT[expired[ei].type].name + ' (' + expired[ei].need + ' vehicles) ran out of time.' });
      }
    }

    var speeds = computeSpeeds(state);
    for (var fi = 0; fi < FACTORY_ORDER.length; fi++) {
      var fid = FACTORY_ORDER[fi];
      var f = state.factories[fid];
      if (!f || !f.unlocked) continue;
      for (var li = 0; li < f.lines.length; li++) {
        var line = f.lines[li];
        var info = speeds[fid + '-' + li];
        var sf = (info ? info.speed : 1) * mul;
        var n = line.stations.length;

        /* stations work from the last one to the first so tokens can move on */
        for (var si = n - 1; si >= 0; si--) {
          var tok = line.stations[si];
          if (!tok) continue;
          var stage = H.stationTime(VEH[tok.model], tok.tier, (line.stTier && line.stTier[si]) || 1, si);
          if (tok.p < stage) tok.p = Math.min(stage, tok.p + dt * sf);
          if (tok.p >= stage - 1e-6) {
            if (si < n - 1) {
              if (!line.stations[si + 1]) { tok.p = 0; line.stations[si + 1] = tok; line.stations[si] = null; }
            } else if (arrivalOutcome(state, { model: tok.model, tier: tok.tier })) {
              line.blocked = false;
              if (state.yardFullAt && !anyLineBlocked(state)) state.yardFullAt = 0;
              line.stations[si] = null;
              state.stats.built++;
              addMap(state.shift.built, tok.model, 1);
              pushLog(state, { kind: 'built', text: VEH[tok.model].name + ' ' + TIERS[tok.tier].name + ' rolled off the line.', model: tok.model, tier: tok.tier });
            } else {
              tok.p = stage;
              if (!line.blocked) {
                line.blocked = true;
                if (!state.yardFullAt) state.yardFullAt = state.simTime;
                state.shift.yardStalls++;
                pushLog(state, { kind: 'yardFull', text: 'Sale yard is full. Lines pause at final assembly.', factory: fid, line: li });
              }
            }
          }
        }

        /* first station starts a new vehicle when steel is in the store */
        if (!line.stations[0] && line.model) {
          var lv = VEH[line.model], lt = line.tier || 1, need = H.steelCost(lv, lt);
          if (state.steel >= need - 1e-9) {
            state.steel = Math.max(0, r4(state.steel - need));
            state.shift.steelUsed += need;
            line.stations[0] = { model: line.model, tier: lt, p: 0 };
          }
        }
      }
    }
    /* GDD 8: the Epilogue opens when Chapter 4 is complete */
    if (state.chapter === 4 && chapter4Complete(state)) unlockChapter(state, 5);
  }

  function runSteps(state, offline, speedMul, seconds) {
    if (!(seconds > 0)) return { steps: 0, ran: 0 };
    state.acc = (state.acc || 0) + seconds;
    var steps = Math.floor((state.acc + 1e-9) / SIM.STEP);
    state.acc = Math.max(0, state.acc - steps * SIM.STEP);
    for (var i = 0; i < steps; i++) stepOnce(state, offline, speedMul);
    return { steps: steps, ran: r4(steps * SIM.STEP) };
  }

  /* Advance the simulation by real seconds (GDD 15): 100% for the first 12 h away, 50% from 12 to 48 h
     (slower station cycles inside the simulation), then pause with nothing lost. Live play uses the same steps. */
  function advance(state, seconds, opts) {
    opts = opts || {};
    seconds = Number(seconds);
    var offline = !!opts.offline;
    if (!isFinite(seconds) || seconds <= 0) return { steps: 0, simulated: 0, offline: offline, capped: false, fullSec: 0, halfSec: 0, pausedSec: 0 };
    var from = state.simTime;
    if (!offline) {
      state.awaySec = 0;
      var r = runSteps(state, false, 1, seconds);
      return { steps: r.steps, simulated: r.ran, offline: false, capped: false, fullSec: r.ran, halfSec: 0, pausedSec: 0, from: from, to: state.simTime };
    }
    var w0 = Math.max(0, Number(state.awaySec) || 0), w1 = w0 + seconds;
    var t1 = Math.max(0, Math.min(w1, SIM.FULL_RATE_SEC) - Math.min(w0, SIM.FULL_RATE_SEC));
    var t2 = Math.max(0, Math.min(w1, SIM.HALF_RATE_END) - Math.max(w0, SIM.FULL_RATE_SEC));
    var pausedSec = Math.max(0, w1 - Math.max(w0, SIM.HALF_RATE_END));
    state.awaySec = r4(w1);
    var a = runSteps(state, true, 1, t1);
    var b = runSteps(state, true, 0.5, t2);
    return {
      steps: a.steps + b.steps, simulated: r4(a.ran + b.ran), offline: true, capped: pausedSec > 0,
      fullSec: a.ran, halfSec: b.ran, pausedSec: r4(pausedSec), from: from, to: state.simTime
    };
  }

  /* ---------- shift reports ---------- */
  function shiftSummary(state) {
    var sh = state.shift, cashNow = Math.floor(state.cash);
    return {
      no: sh.no, time: r4(sh.onlineSec + sh.offlineSec), online: r4(sh.onlineSec), offline: r4(sh.offlineSec),
      cashStart: sh.cashStart, cashNow: cashNow, netCash: cashNow - sh.cashStart,
      marketCash: sh.marketCash, contractCash: sh.contractCash, contractBonus: sh.contractBonus || 0,
      income: sh.marketCash + sh.contractCash + (sh.contractBonus || 0),
      spentTotal: sh.spentTotal, spent: copyMap(sh.spent),
      built: copyMap(sh.built), builtTotal: sumMap(sh.built),
      sold: copyMap(sh.sold), soldTotal: sumMap(sh.sold),
      delivered: copyMap(sh.delivered), deliveredTotal: sumMap(sh.delivered),
      contractsDone: sh.contractsDone, contractsExpired: sh.contractsExpired,
      steelUsed: r4(sh.steelUsed), steelBought: r4(sh.steelBought),
      upgrades: sh.upgrades, researchDone: sh.researchDone, atSim: r4(state.simTime),
      chapterNow: state.chapter, yardFullAt: state.yardFullAt || 0, yardStalls: sh.yardStalls || 0
    };
  }
  function endShift(state) {
    var report = shiftSummary(state);
    state.reports.unshift(report);
    if (state.reports.length > 6) state.reports.length = 6;
    state.shiftNo++;
    state.shift = blankShift(state.shiftNo, state.simTime, Math.floor(state.cash));
    pushLog(state, { kind: 'shift', text: 'Shift ' + (state.shiftNo - 1) + ' filed. Shift ' + state.shiftNo + ' starts now.' });
    return report;
  }
  function mapDiff(after, before) {
    var out = {};
    for (var k in after) { var d = (after[k] || 0) - (before[k] || 0); if (d > 0) out[k] = d; }
    return out;
  }
  function awayReport(before, after, seconds) {
    return {
      seconds: Math.round(seconds), time: r4(after.time - before.time), offline: r4(after.offline - before.offline),
      cashBefore: before.cashNow, cashAfter: after.cashNow, netCash: after.cashNow - before.cashNow,
      marketCash: after.marketCash - before.marketCash, contractCash: after.contractCash - before.contractCash,
      contractBonus: (after.contractBonus || 0) - (before.contractBonus || 0),
      income: (after.marketCash - before.marketCash) + (after.contractCash - before.contractCash) + ((after.contractBonus || 0) - (before.contractBonus || 0)),
      spent: after.spentTotal - before.spentTotal,
      built: mapDiff(after.built, before.built), builtTotal: after.builtTotal - before.builtTotal,
      sold: mapDiff(after.sold, before.sold), soldTotal: after.soldTotal - before.soldTotal,
      delivered: mapDiff(after.delivered, before.delivered), deliveredTotal: after.deliveredTotal - before.deliveredTotal,
      contractsDone: after.contractsDone - before.contractsDone, contractsExpired: after.contractsExpired - before.contractsExpired,
      steelUsed: r4(after.steelUsed - before.steelUsed),
      upgrades: after.upgrades - before.upgrades, researchDone: after.researchDone - before.researchDone,
      startChapter: before.chapterNow, endChapter: after.chapterNow,
      yardPauseAt: before.yardFullAt || after.yardFullAt || 0, yardStalls: Math.max(0, (after.yardStalls || 0) - (before.yardStalls || 0))
    };
  }
  /* ---------- museum summaries (GDD 9: completion per nation and per class) ---------- */
  function progressStats(state, list) {
    var placed = 0, found = 0, builtMarks = 0;
    for (var i = 0; i < list.length; i++) {
      var id = list[i].id;
      if ((state.research.done[id] || 0) >= 1) found++;
      if ((state.museum.built[id] || 0) >= 1) builtMarks++;
      if (state.museum.placed[id]) placed++;
    }
    var total = list.length, ratio = total ? placed / total : 0;
    return { total: total, placed: placed, found: found, tiers: builtMarks, builtMarks: builtMarks, pct: ratio, ratio: ratio, complete: total > 0 && placed === total };
  }
  function classStats(state) {
    var out = {};
    Object.keys(BY_CLASS).forEach(function (c) { out[c] = progressStats(state, BY_CLASS[c]); });
    return out;
  }
  function nationStats(state) {
    var out = {};
    NATION_ORDER.forEach(function (n) {
      var st = progressStats(state, BY_NATION[n]);
      st.bonus = st.complete ? SIM.MUSEUM_BONUS : 0;
      st.gallery = NATIONS[n].gallery;
      out[n] = st;
    });
    return out;
  }
  function vehicleStars(state, id) {
    return { found: (state.research.done[id] || 0) >= 1, tiers: Math.min(3, state.museum.built[id] || 0), placed: !!state.museum.placed[id], choice: state.museum.choice[id] || null };
  }

  /* ---------- save, load and export ---------- */
  function serialize(state) { return JSON.stringify(state); }
  function exportText(state) {
    return JSON.stringify({ game: 'arsenal', v: SAVE_VERSION, build: C.BUILD, savedAt: state.savedAt, state: state });
  }
  function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function isLegacySave(s) { return !!(s && isObj(s.factories) && s.factories.panzer && !s.factories.works1); }
  function numOk(n) { return typeof n === 'number' && isFinite(n); }

  function validateLegacy(s) {
    if (!numOk(s.cash) || !numOk(s.steel) || !numOk(s.simTime) || !numOk(s.rng)) return { ok: false, error: 'The save has a bad number.' };
    if (!numOk(s.chapter) || s.chapter < 1 || s.chapter > 5) return { ok: false, error: 'The save has a value that is out of range.' };
    if (!isObj(s.research) || !isObj(s.research.done) || !Array.isArray(s.research.active)) return { ok: false, error: 'The save is missing research data.' };
    var pf = s.factories.panzer;
    if (!pf || !Array.isArray(pf.lines)) return { ok: false, error: 'The save is missing a factory.' };
    if (!isObj(s.museum) || !isObj(s.museum.built) || !isObj(s.shift) || !isObj(s.stats)) return { ok: false, error: 'The save is incomplete.' };
    return { ok: true, legacy: true };
  }

  function validateState(s) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return { ok: false, error: 'Save data is empty.' };
    if (s.v !== SAVE_VERSION) return { ok: false, error: 'This save is from a version this build does not know.' };
    if (isLegacySave(s)) return validateLegacy(s);
    var nums = ['cash', 'steel', 'simTime', 'steelMill', 'railLevel', 'training', 'hires', 'workers', 'researchSlots', 'chapter', 'rng'];
    for (var i = 0; i < nums.length; i++) if (!numOk(s[nums[i]])) return { ok: false, error: 'The save has a bad number: ' + nums[i] + '.' };
    if (s.cash < -0.01 || s.steel < -0.01 || s.chapter < 1 || s.chapter > 5) return { ok: false, error: 'The save has a value that is out of range.' };
    if (s.railLevel < 0 || s.railLevel > MAX_RAIL || s.steelMill < 0 || s.steelMill > MAX_MILL || s.training < 0 || s.training > MAX_TRAINING) return { ok: false, error: 'The save has an upgrade out of range.' };
    if (!isObj(s.research) || !isObj(s.research.done) || !Array.isArray(s.research.active)) return { ok: false, error: 'The save is missing research data.' };
    for (var id in s.research.done) {
      if (!VEH[id]) return { ok: false, error: 'The save has an unknown vehicle.' };
      if (!(s.research.done[id] >= 1 && s.research.done[id] <= 3)) return { ok: false, error: 'The save has a bad research level.' };
    }
    for (var ai = 0; ai < s.research.active.length; ai++) {
      var ar = s.research.active[ai];
      if (!ar || !VEH[ar.id] || (ar.kind !== 'vehicle' && ar.kind !== 'tier') || !numOk(ar.remaining)) return { ok: false, error: 'The save has a bad research project.' };
    }
    if (!isObj(s.factories)) return { ok: false, error: 'The save is missing factories.' };
    for (var fi = 0; fi < FACTORY_ORDER.length; fi++) {
      var fid = FACTORY_ORDER[fi];
      var f = s.factories[fid];
      if (!f || !Array.isArray(f.lines)) return { ok: false, error: 'The save is missing a factory.' };
      var sc = stationCountFor(fid);
      for (var li = 0; li < f.lines.length; li++) {
        var line = f.lines[li];
        if (!line || !Array.isArray(line.stations) || line.stations.length !== sc || !Array.isArray(line.stTier) || line.stTier.length !== sc || !Array.isArray(line.queue)) return { ok: false, error: 'The save has a bad production line.' };
        if (line.model && (!VEH[line.model] || VEH[line.model].factory !== fid)) return { ok: false, error: 'The save has an unknown model on a line.' };
        if (!(line.tier >= 1 && line.tier <= 3)) return { ok: false, error: 'The save has a bad model tier.' };
        for (var ti = 0; ti < sc; ti++) if (!(line.stTier[ti] >= 1 && line.stTier[ti] <= SIM.STATION_TIER_MAX)) return { ok: false, error: 'The save has a bad station tier.' };
        for (var si = 0; si < line.stations.length; si++) {
          var tok = line.stations[si];
          if (tok && (!VEH[tok.model] || typeof tok.p !== 'number' || !isFinite(tok.p))) return { ok: false, error: 'The save has a bad station.' };
        }
      }
    }
    if (!s.contracts || !Array.isArray(s.contracts.offers) || !Array.isArray(s.contracts.active)) return { ok: false, error: 'The save is missing contract data.' };
    var allc = s.contracts.offers.concat(s.contracts.active);
    for (var ci = 0; ci < allc.length; ci++) {
      var c = allc[ci];
      if (!c || !CT[c.type] || !Array.isArray(c.parts) || !c.parts.length) return { ok: false, error: 'The save has a bad contract.' };
      for (var pi = 0; pi < c.parts.length; pi++) if (!c.parts[pi] || !VEH[c.parts[pi].id] || !numOk(c.parts[pi].need)) return { ok: false, error: 'The save has a bad contract part.' };
    }
    if (!isObj(s.museum) || !isObj(s.museum.built) || !isObj(s.museum.placed) || !isObj(s.museum.choice)) return { ok: false, error: 'The save is missing museum data.' };
    for (var mid in s.museum.placed) if (!VEH[mid]) return { ok: false, error: 'The save has an unknown museum vehicle.' };
    if (!isObj(s.shift) || !isObj(s.stats)) return { ok: false, error: 'The save is incomplete.' };
    if (!Array.isArray(s.yard)) return { ok: false, error: 'The save has a bad sale yard.' };
    for (var yi = 0; yi < s.yard.length; yi++) if (!s.yard[yi] || !VEH[s.yard[yi].model]) return { ok: false, error: 'The save has a bad vehicle in the sale yard.' };
    if (!numOk(s.yardLevel) || s.yardLevel < 0 || s.yardLevel > YARD_MAX_LEVEL) return { ok: false, error: 'The save has a bad sale yard level.' };
    if (typeof s.autoSell !== 'boolean') return { ok: false, error: 'The save has a bad auto-sell setting.' };
    if (s.powerhouse !== undefined) {
      if (!isObj(s.powerhouse)) return { ok: false, error: 'The save has bad powerhouse data.' };
      for (var pfid in s.powerhouse) if (!FACTORIES[pfid] || !numOk(s.powerhouse[pfid]) || s.powerhouse[pfid] < 0 || s.powerhouse[pfid] > MAX_POWER) return { ok: false, error: 'The save has a bad powerhouse level.' };
    }
    return { ok: true };
  }

  /* Convert a v1.1 save (factories panzer / allied / sky / naval, Rep, tooling) into the v1.2.0 shape. */
  function legacyToNew(s) {
    var oldF = s.factories, oldIds = ['panzer', 'allied', 'sky', 'naval'];
    var defaultFid = { panzer: 'works1', allied: 'works2', sky: 'sky', naval: 'naval' };
    var factories = {}, powerhouse = {};
    FACTORY_ORDER.forEach(function (fid) { factories[fid] = { unlocked: false, lines: [] }; powerhouse[fid] = 0; });
    var yard = [], oldYard = Array.isArray(s.yard) ? s.yard.filter(function (it) { return it && VEH[it.model]; }) : [];
    oldIds.forEach(function (oid) {
      var of = oldF[oid];
      if (!of || !Array.isArray(of.lines)) return;
      of.lines.forEach(function (ol) {
        if (!ol) return;
        var model = ol.model && VEH[ol.model] ? ol.model : null;
        var fid = model ? VEH[model].factory : defaultFid[oid];
        if (!model && !of.unlocked) return;
        var nf = factories[fid];
        if (nf.lines.length >= 3) return;
        var nl = newLine(fid, nf.lines.length);
        nl.model = model;
        nl.tier = clamp(Math.round(ol.tier || 1), 1, 3);
        var sc = nl.stations.length;
        for (var i = 0; i < sc; i++) {
          var ot = Array.isArray(ol.stations) ? ol.stations[i] : null;
          if (ot && VEH[ot.model]) nl.stations[i] = { model: ot.model, tier: clamp(ot.tier || 1, 1, 3), p: numOk(ot.p) ? ot.p : 0 };
        }
        if (Array.isArray(ol.queue)) {
          ol.queue.forEach(function (q) { if (q && VEH[q.model]) yard.push({ model: q.model, tier: clamp(q.tier || 1, 1, 3), at: numOk(q.at) ? q.at : 0 }); });
        }
        nf.lines.push(nl);
        if (of.unlocked) nf.unlocked = true;
      });
    });
    /* chapters already bought in the old save keep their works open */
    for (var ch = 1; ch <= clamp(Math.round(s.chapter || 1), 1, 5); ch++) (CHAPTERS[ch - 1].opens || []).forEach(function (fid) {
      factories[fid].unlocked = true;
      if (!factories[fid].lines.length) factories[fid].lines.push(newLine(fid, 0));
    });
    if (!factories.works1.lines.length) factories.works1.lines.push(newLine('works1', 0));
    oldYard.forEach(function (it) { yard.push({ model: it.model, tier: clamp(it.tier || 1, 1, 3), at: it.at || 0 }); });
    s.factories = factories;
    s.powerhouse = powerhouse;
    powerhouse.works1 = clamp(Math.round(s.generators || 0), 0, MAX_POWER);
    delete s.generators;
    s.railLevel = clamp(Math.round(s.steelMill || 0), 0, MAX_RAIL);
    s.steelMill = clamp(Math.round(s.steelMill || 0), 0, MAX_MILL);
    s.training = 0;
    if (!numOk(s.hires)) s.hires = 0;
    if (!numOk(s.workers)) s.workers = 8;
    s.steel = Math.min(numOk(s.steel) ? s.steel : 40, 120 + 80 * s.railLevel);
    var rd = {};
    for (var id in s.research.done) if (VEH[id] && s.research.done[id] >= 1) rd[id] = clamp(Math.round(s.research.done[id]), 1, 3);
    s.research.done = rd;
    s.research.active = s.research.active.filter(function (r) { return r && VEH[r.id] && (r.kind === 'vehicle' || r.kind === 'tier'); });
    s.research.active.forEach(function (r) {
      if (r.kind === 'vehicle') { r.tier = 0; if (!(r.remaining > 0)) r.remaining = VEH[r.id].research; }
      else { r.tier = clamp(r.tier || 2, 2, 3); if (!(r.remaining > 0)) r.remaining = 1; }
    });
    var built = {}, placed = {}, choice = {};
    for (var bid in s.museum.built) if (VEH[bid]) { built[bid] = clamp(Math.round(s.museum.built[bid]), 1, 3); placed[bid] = true; choice[bid] = 'placed'; }
    s.museum = { built: built, placed: placed, choice: choice, credit: {}, rev: (s.museum.rev || 0) + 1 };
    s.contracts = { offers: [], active: [], nextOfferAt: 0, serial: (s.contracts && s.contracts.serial) || 1 };
    s.chapter = clamp(Math.round(s.chapter || 1), 1, 5);
    s.chaptersBought = {};
    for (var cb = 1; cb <= s.chapter; cb++) s.chaptersBought[cb] = true;
    s.researchSlots = Math.max(numOk(s.researchSlots) ? s.researchSlots : 1, slotCountFor(s.chapter));
    s.yard = yard;
    s.yardLevel = clamp(Math.round(s.yardLevel || 0), 0, YARD_MAX_LEVEL);
    s.autoSell = typeof s.autoSell === 'boolean' ? s.autoSell : true;
    delete s.rep;
    return s;
  }

  function migrate(s) {
    if (isLegacySave(s)) legacyToNew(s);
    if (!isObj(s.flags)) s.flags = { started: true, introSeen: true };
    if (!Array.isArray(s.reports)) s.reports = [];
    if (!Array.isArray(s.log)) s.log = [];
    if (!Array.isArray(s.yard)) s.yard = [];
    if (!isObj(s.museum)) s.museum = { built: {}, placed: {}, choice: {}, credit: {}, rev: 0 };
    s.museum.built = isObj(s.museum.built) ? s.museum.built : {};
    s.museum.placed = isObj(s.museum.placed) ? s.museum.placed : {};
    s.museum.choice = isObj(s.museum.choice) ? s.museum.choice : {};
    s.museum.credit = isObj(s.museum.credit) ? s.museum.credit : {};
    for (var mb in s.museum.built) if (!VEH[mb]) delete s.museum.built[mb];
    for (var mp in s.museum.placed) if (!VEH[mp]) delete s.museum.placed[mp];
    for (var mc in s.museum.choice) if (!VEH[mc] || (s.museum.choice[mc] !== 'sold' && s.museum.choice[mc] !== 'placed')) delete s.museum.choice[mc];
    s.yard = s.yard.filter(function (it) { return it && VEH[it.model]; });
    s.yard.forEach(function (it) {
      it.tier = clamp(Math.round(it.tier || 1), 1, 3);
      if (!numOk(it.at)) it.at = 0;
      if (!s.museum.choice[it.model] && !s.museum.placed[it.model]) it.first = true; else delete it.first;
    });
    if (!numOk(s.railLevel)) s.railLevel = numOk(s.steelMill) ? s.steelMill : 0;
    s.railLevel = clamp(Math.round(s.railLevel), 0, MAX_RAIL);
    if (!numOk(s.steelMill)) s.steelMill = s.railLevel;
    s.steelMill = clamp(Math.round(s.steelMill), 0, MAX_MILL);
    if (!numOk(s.training)) s.training = 0;
    s.training = clamp(Math.round(s.training), 0, MAX_TRAINING);
    if (!numOk(s.hires)) s.hires = 0;
    if (!numOk(s.workers)) s.workers = 8;
    if (!isObj(s.powerhouse)) s.powerhouse = {};
    FACTORY_ORDER.forEach(function (fid) { s.powerhouse[fid] = clamp(Math.round(s.powerhouse[fid] || 0), 0, MAX_POWER); });
    if (!isObj(s.chaptersBought)) s.chaptersBought = {};
    for (var cb = 1; cb <= s.chapter; cb++) s.chaptersBought[cb] = true;
    if (typeof s.yardLevel !== 'number' || !isFinite(s.yardLevel)) s.yardLevel = 0;
    s.yardLevel = clamp(Math.round(s.yardLevel), 0, YARD_MAX_LEVEL);
    if (typeof s.autoSell !== 'boolean') s.autoSell = true;
    if (!numOk(s.yardFullAt)) s.yardFullAt = 0;
    if (!numOk(s.cashRate) || s.cashRate < 0) s.cashRate = 0;
    if (!numOk(s.awaySec) || s.awaySec < 0) s.awaySec = 0;
    if (typeof s.shift.yardStalls !== 'number') s.shift.yardStalls = 0;
    if (typeof s.shiftNo !== 'number') s.shiftNo = s.shift.no || 1;
    s.stats = s.stats || {};
    ['built', 'sold', 'delivered', 'earned', 'spent', 'contractsDone', 'contractsExpired', 'researchDone', 'upgrades', 'playSec'].forEach(function (k) { if (typeof s.stats[k] !== 'number') s.stats[k] = 0; });
    s.research.done = s.research.done || {};
    for (var id in s.research.done) if (!VEH[id]) delete s.research.done[id]; else s.research.done[id] = clamp(Math.round(s.research.done[id]), 1, 3);
    s.research.active = (s.research.active || []).filter(function (r) { return r && VEH[r.id] && (r.kind === 'vehicle' || r.kind === 'tier'); });
    s.research.active.forEach(function (r) {
      var vv = VEH[r.id];
      if (!r.kind) r.kind = 'vehicle';
      if (!r.tier) r.tier = 0;
      if (!(r.remaining > 0)) r.remaining = r.kind === 'vehicle' ? vv.research : H.tierResearchTime(vv, r.tier);
      if (!(r.total > 0)) r.total = r.remaining;
      if (!r.label) r.label = r.kind === 'vehicle' ? vv.name : (vv.name + ' ' + TIERS[r.tier].name);
      if (!r.startedAt) r.startedAt = 0;
    });
    FACTORY_ORDER.forEach(function (fid) {
      var sc = stationCountFor(fid), f = s.factories[fid];
      if (!f || !Array.isArray(f.lines)) { s.factories[fid] = { unlocked: false, lines: [] }; f = s.factories[fid]; }
      if (f.unlocked && f.lines.length === 0) f.lines.push(newLine(fid, 0));
      f.lines.forEach(function (line, idx) {
        line.idx = idx; line.factory = fid; line.id = fid + '-' + idx;
        if (!(line.tier >= 1 && line.tier <= 3)) line.tier = 1;
        if (line.model && (!VEH[line.model] || VEH[line.model].factory !== fid)) line.model = null;
        if (!Array.isArray(line.stTier)) line.stTier = [];
        if (typeof line.tooling === 'number') delete line.tooling;
        var st = [], stT = [];
        for (var i = 0; i < sc; i++) {
          var old = Array.isArray(line.stations) ? line.stations[i] : null;
          st.push(old && VEH[old.model] ? { model: old.model, tier: clamp(old.tier || 1, 1, 3), p: numOk(old.p) ? old.p : 0 } : null);
          stT.push(clamp(Math.round(line.stTier[i] || 1), 1, SIM.STATION_TIER_MAX));
        }
        line.stations = st; line.stTier = stT;
        if (Array.isArray(line.queue)) {
          line.queue.forEach(function (qit) {
            if (qit && VEH[qit.model]) {
              var q = { model: qit.model, tier: clamp(qit.tier || 1, 1, 3), at: numOk(qit.at) ? qit.at : 0 };
              if (!s.museum.choice[q.model] && !s.museum.placed[q.model]) q.first = true;
              s.yard.push(q);
            }
          });
        }
        line.queue = [];
        if (typeof line.blocked !== 'boolean') line.blocked = false;
      });
    });
    if (s.yard.length > yardCap(s)) s.yard.length = yardCap(s);
    s.contracts = s.contracts || { offers: [], active: [], nextOfferAt: 0, serial: 1 };
    if (!Array.isArray(s.contracts.offers)) s.contracts.offers = [];
    if (!Array.isArray(s.contracts.active)) s.contracts.active = [];
    var badC = function (c) { return !c || !CT[c.type] || !Array.isArray(c.parts) || !c.parts.length || c.parts.some(function (p) { return !p || !VEH[p.id]; }); };
    s.contracts.offers = s.contracts.offers.filter(function (c) { return !badC(c); });
    s.contracts.active = s.contracts.active.filter(function (c) { return !badC(c); });
    if (!numOk(s.contracts.serial)) s.contracts.serial = 1;
    return s;
  }

  function deserialize(text) {
    var s;
    try { s = JSON.parse(text); } catch (e) { throw new Error('That is not valid save data.'); }
    if (s && s.game === 'arsenal' && s.state) s = s.state;
    var c = validateState(s);
    if (!c.ok) throw new Error(c.error);
    return migrate(s);
  }

  root.ArsenalEngine = {
    newGame: newGame, advance: advance, stepOnce: stepOnce, SIM: SIM,
    serialize: serialize, deserialize: deserialize, exportText: exportText, validateState: validateState, migrate: migrate, isLegacySave: isLegacySave,
    shiftSummary: shiftSummary, endShift: endShift, awayReport: awayReport,
    /* museum and market */
    bonuses: bonuses, nationComplete: nationComplete, nationStats: nationStats, classStats: classStats, progressStats: progressStats, vehicleStars: vehicleStars,
    placeInMuseum: placeInMuseum, firstPending: firstPending, creditMuseum: creditMuseum,
    marketPrice: marketPrice, marketFactor: marketFactor, marketFactorPct: marketFactorPct, unitMargin: unitMargin, incomePerHour: incomePerHour,
    /* resources */
    steelCap: steelCap, steelRate: steelRate, steelRateAt: steelRateAt, millCost: millCost, railCost: railCost, buySteel: buySteel, upgradeSteelMill: upgradeSteelMill, upgradeRailYard: upgradeRailYard,
    STEEL_LOT_COST: STEEL_LOT_COST, STEEL_LOT_AMOUNT: STEEL_LOT_AMOUNT, MAX_MILL: MAX_MILL, MAX_RAIL: MAX_RAIL, MAX_POWER: MAX_POWER, MAX_TRAINING: MAX_TRAINING,
    powerhouseLevel: powerhouseLevel, powerhouseCost: powerhouseCost, powerhouseInfo: powerhouseInfo, buyPowerhouse: buyPowerhouse,
    powerSupply: powerSupply, powerNeed: powerNeed, powerTotals: powerTotals, workersNeed: workersNeed, crewTotals: crewTotals,
    linePower: function (state, fid, li) { return linePower(state.factories[fid].lines[li]); },
    lineCrew: function (state, fid, li) { return lineCrew(state.factories[fid].lines[li]); },
    computeSpeeds: computeSpeeds, lineSpeed: lineSpeed, speedFactor: speedFactor, speedInfo: speedInfo, toolFactor: toolFactor,
    hireCost: hireCost, hireWorkers: hireWorkers, trainingCost: trainingCost, buyTraining: buyTraining,
    /* lines and stations */
    stationCountFor: stationCountFor, stationInfo: stationInfo, upgradeStation: upgradeStation, stationInfos: stationInfos, stationCost: stationCost,
    lineBottleneck: lineBottleneck, lineBuildTime: lineBuildTime, bottleneckOf: bottleneckOf,
    retoolInfo: retoolInfo, assignModel: assignModel,
    lineUnlockInfo: lineUnlockInfo, unlockLine: unlockLine, maxLines: maxLines,
    toolingInfo: function () { return { ok: false, code: 'removed', cost: 0, reason: 'Tooling was replaced by station tiers.' }; },
    /* chapters and research */
    chapterInfo: chapterInfo, buyChapter: buyChapter, unlockChapter: unlockChapter, chapter4Complete: chapter4Complete, chapterProgress: chapterProgress,
    researchInfo: researchInfo, startResearch: startResearch, isResearching: isResearching, eligibleModels: eligibleModels,
    slotCountFor: slotCountFor, slotInfo: slotInfo, buyResearchSlot: buyResearchSlot,
    /* contracts */
    contractPay: contractPay, acceptOffer: acceptOffer, declineOffer: declineOffer, makeOffer: makeOffer, refreshOffers: refreshOffers,
    contractNeed: contractNeed, contractGot: contractGot,
    /* yard */
    yardCap: yardCap, yardUpgradeCost: yardUpgradeCost, yardUpgradeInfo: yardUpgradeInfo, upgradeYard: upgradeYard,
    sellYardItem: sellYardItem, sellAllYard: sellAllYard, setAutoSell: setAutoSell, YARD_MAX_LEVEL: YARD_MAX_LEVEL, YARD_STEP: YARD_STEP
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ArsenalEngine;
})(typeof window !== 'undefined' ? window : globalThis);
