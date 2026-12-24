/* Arsenal: WW2 Tank Factory — simulation engine (no DOM, no network).
   Live play and offline catch-up call the same fixed-step simulation, so both give the same result. */
(function (root) {
  'use strict';
  var D = root.ArsenalData;
  var C = D.CORE, SIM = D.SIM, H = D.H, VEH = D.VEH, ROSTER = D.ROSTER, TIERS = D.TIERS,
      FACTORIES = D.FACTORIES, FACTORY_ORDER = D.FACTORY_ORDER, CT = D.CONTRACT_TYPES,
      CHAPTERS = D.CHAPTERS, BY_FACTORY = D.BY_FACTORY;

  var SAVE_VERSION = 1;
  var STATION_COUNT = 4;
  var STEEL_LOT_COST = 72;
  var STEEL_LOT_AMOUNT = 60;
  var MAX_TOOLING = 5;
  var MAX_MILL = 5;
  /* GDD 15: the sale yard holds a finite number of vehicles (upgradeable). */
  var YARD_BASE = 4;
  var YARD_STEP = 4;
  var YARD_MAX_LEVEL = 4;
  var YARD_COST = 500;
  var RATE_WINDOW = 45; /* seconds of smoothing for the cash-per-hour rate */

  /* ---------- small helpers ---------- */
  function clamp(n, a, b) { return n < a ? a : (n > b ? b : n); }
  function round2(n) { return Math.round(n * 100) / 100; }
  function r4(n) { return Math.round(n * 10000) / 10000; }
  function addMap(map, key, n) { map[key] = (map[key] || 0) + n; }
  function sumMap(map) { var t = 0; for (var k in map) t += map[k]; return t; }
  function copyMap(map) { var o = {}; for (var k in map) o[k] = map[k]; return o; }

  function hash01(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 100000) / 100000;
  }

  function rand(state) {
    var t = state.rng = (state.rng + 0x6D2B79F5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function randInt(state, a, b) { return a + Math.floor(rand(state) * (b - a + 1)); }
  function pick(state, arr) { return arr[Math.floor(rand(state) * arr.length) % arr.length]; }

  /* ---------- state creation ---------- */
  function blankShift(no, simTime, cash, rep) {
    return {
      no: no, startSim: simTime, onlineSec: 0, offlineSec: 0, cashStart: cash, repStart: rep,
      built: {}, sold: {}, delivered: {}, marketCash: 0, contractCash: 0, contractBonus: 0,
      repEarned: 0, contractsDone: 0, contractsExpired: 0, spent: {}, spentTotal: 0,
      steelUsed: 0, steelBought: 0, upgrades: 0, researchDone: 0, yardStalls: 0
    };
  }

  function newLine(factoryId, idx) {
    return {
      id: factoryId + '-' + idx, factory: factoryId, idx: idx, model: null, tier: 1, tooling: 0,
      stations: [null, null, null, null], queue: [], blocked: false
    };
  }

  function newGame(now) {
    if (typeof now !== 'number' || !isFinite(now)) now = Date.now();
    var s = {
      v: SAVE_VERSION, build: C.BUILD, createdAt: now, savedAt: now, acc: 0,
      /* GDD 14: $5,000 starting cash. Line 1 (Panzer II) costs $3,500 and is opened for you at the start,
         so play begins with $1,500 in the till and the first line ready for the Panzer II blueprint. */
      simTime: 0, cash: 1500, steel: 40, rep: 0,
      generators: 0, workers: 8, hires: 0, steelMill: 0,
      researchSlots: 1, chapter: 1,
      research: { done: {}, active: [] },
      factories: {},
      contracts: { offers: [], active: [], nextOfferAt: 0, serial: 1 },
      museum: { built: {}, rev: 0 },
      yard: [], yardLevel: 0, autoSell: true, yardFullAt: 0, cashRate: 0, awaySec: 0,
      stats: { built: 0, sold: 0, delivered: 0, earned: 0, spent: 0, contractsDone: 0, contractsExpired: 0, researchDone: 0, upgrades: 0, playSec: 0 },
      shift: blankShift(1, 0, 1500, 0),
      reports: [], shiftNo: 1,
      rng: 0x9e3779b9,
      log: [],
      flags: { started: false, introSeen: false }
    };
    FACTORY_ORDER.forEach(function (fid) {
      s.factories[fid] = { unlocked: fid === 'panzer', lines: fid === 'panzer' ? [newLine(fid, 0)] : [] };
    });
    return s;
  }

  /* ---------- log ---------- */
  function pushLog(state, entry) {
    entry.t = r4(state.simTime);
    state.log.push(entry);
    if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
  }

  /* ---------- derived numbers ---------- */
  function steelCap(state) { return 120 + 80 * state.steelMill; }
  function steelRate(state) { return 0.7 * state.steelMill; }
  function powerSupply(state) { return 4 + 3 * state.generators; }
  function powerNeed(state) {
    var n = 0;
    FACTORY_ORDER.forEach(function (fid) {
      var f = state.factories[fid];
      if (!f || !f.unlocked) return;
      f.lines.forEach(function (l) { if (l.model) n += FACTORIES[fid].power + (l.tier - 1); });
    });
    return n;
  }
  function workersNeed(state) {
    var n = 0;
    FACTORY_ORDER.forEach(function (fid) {
      var f = state.factories[fid];
      if (!f || !f.unlocked) return;
      f.lines.forEach(function (l) { if (l.model) n += FACTORIES[fid].workers + (l.tier - 1) * 2; });
    });
    return n;
  }
  function speedFactor(state) {
    var f = 1;
    var pw = powerNeed(state);
    if (pw > 0) f *= Math.min(1, powerSupply(state) / pw);
    var ws = workersNeed(state);
    if (ws > 0) f *= Math.min(1, state.workers / ws);
    return f;
  }

  function toolFactor(line) { return 1 - 0.1 * clamp(line.tooling, 0, MAX_TOOLING); }
  function yardCap(state) { return YARD_BASE + YARD_STEP * clamp(state.yardLevel || 0, 0, YARD_MAX_LEVEL); }
  function yardUpgradeCost(state) { return state.yardLevel >= YARD_MAX_LEVEL ? 0 : Math.round(YARD_COST * Math.pow(2.1, state.yardLevel)); }
  function incomePerHour(state) { return Math.round((state.cashRate || 0) * 3600); }

  function hallStats(state, factoryId) {
    var list = BY_FACTORY[factoryId] || [];
    var pts = 0, found = 0, tiers = 0, full = 0, builtMarks = 0;
    for (var i = 0; i < list.length; i++) {
      var id = list[i].id;
      var r = state.research.done[id] || 0;
      var b = Math.min(3, state.museum.built[id] || 0);
      if (r >= 1) { pts += 1; found++; }
      if (b >= 1) pts += 1;
      if (b >= 2) pts += 1;
      if (b >= 3) pts += 1;
      tiers += b; builtMarks += b;
      if (b >= 3) full++;
    }
    var max = list.length * 4;
    return { total: list.length, max: max, pts: pts, ratio: max ? pts / max : 0, found: found, tiers: tiers, full: full };
  }

  /* Museum bonuses: each hall gives small gifts at 25%, 50%, 75% and 100% complete.
     Cached per state and museum revision so the 48 h catch-up does not rescan 70 vehicles every step. */
  var bonCache = { st: null, rev: -1, val: null };
  function bonuses(state) {
    var rev = state.museum.rev || 0;
    if (bonCache.st === state && bonCache.rev === rev && bonCache.val) return bonCache.val;
    var market = 0, speed = 0, contract = 0, halls = {};
    FACTORY_ORDER.forEach(function (fid) {
      var h = hallStats(state, fid);
      halls[fid] = h;
      if (h.ratio >= 0.25) market += 0.02;
      if (h.ratio >= 0.5) speed += 0.03;
      if (h.ratio >= 0.75) contract += 0.04;
      if (h.ratio >= 1) market += 0.06;
    });
    var out = { market: round2(market), speed: round2(speed), contract: round2(contract), halls: halls };
    bonCache = { st: state, rev: rev, val: out };
    return out;
  }

  /* GDD 14: the open-market price is 1.6x unit cost, fixed per vehicle. Museum gifts add to it. */
  function marketFactor(simTime, id) { return 1; }
  function marketPrice(state, id, tier, simTime) {
    var bonus = bonuses(state).market;
    return Math.round(H.priceAt(VEH[id], tier) * (1 + bonus));
  }
  function marketFactorPct(state, id, simTime) { return 0; }
  function unitMargin(state, id, tier) {
    return marketPrice(state, id, tier) - VEH[id].price;
  }

  /* Contracts pay multiples of the open-market price (GDD 6). */
  function contractPay(state, type, id, tier) {
    return Math.round(H.priceAt(VEH[id], tier) * CT[type].mult * (1 + bonuses(state).contract));
  }
  function contractBonusPay(state, type, id, tier, need) {
    return Math.round(H.priceAt(VEH[id], tier) * CT[type].bonus * need * (1 + bonuses(state).contract));
  }
  function repReward(type, v, tier, need) {
    var ps = 1 + Math.min(v.price, 5000) / 5000 * 1.2;
    var tf = 1 + (tier - 1) * 0.3;
    var base;
    if (type === 'army') base = 4 + need * 0.4;
    else if (type === 'rush') base = 6 + need * 0.5;
    else if (type === 'export') base = 5 + need * 0.2;
    else base = 14 + need * 2;
    return Math.max(1, Math.round(base * ps * tf));
  }

  /* ---------- research ---------- */
  function isResearching(state, kind, id, tier) {
    var act = state.research.active;
    for (var i = 0; i < act.length; i++) {
      if (act[i].kind === kind && act[i].id === id && (act[i].tier || 0) === (tier || 0)) return act[i];
    }
    return null;
  }

  function researchInfo(state, kind, id, tier) {
    var v = VEH[id];
    tier = tier || 0;
    var cur = state.research.done[id] || 0;
    if (kind === 'vehicle') {
      if (cur >= 1) return { ok: false, code: 'done', label: 'Done', reason: 'Blueprint ready' };
      if (state.chapter < v.ch) return { ok: false, code: 'chapter', label: 'Chapter ' + v.ch, reason: 'Opens in Chapter ' + v.ch + ': ' + CHAPTERS[v.ch - 1].name };
      if (state.rep < v.rep) return { ok: false, code: 'rep', label: v.rep + ' Rep', reason: 'Needs ' + v.rep + ' Rep. You have ' + Math.floor(state.rep) + '.' };
      if (isResearching(state, 'vehicle', id, 0)) return { ok: false, code: 'active', label: 'In progress', reason: 'Research is running' };
      return { ok: true, code: 'ready', cost: 0, time: v.research, label: 'Research', reason: 'Takes ' + v.research + 's in a research slot' };
    }
    /* tier upgrade */
    if (tier < 2 || tier > 3) return { ok: false, code: 'bad', label: '', reason: 'Bad tier' };
    if (cur >= tier) return { ok: false, code: 'done', label: 'Done', reason: TIERS[tier].name + ' is ready' };
    if (cur < tier - 1) return { ok: false, code: 'prev', label: 'Locked', reason: 'Research ' + TIERS[tier - 1].name + ' first' };
    if (isResearching(state, 'tier', id, tier)) return { ok: false, code: 'active', label: 'In progress', reason: 'Research is running' };
    var cost = H.tierCost(v, tier);
    var time = H.tierResearchTime(v, tier);
    if (state.cash < cost) return { ok: false, code: 'cash', label: 'Need $' + Math.ceil(cost - state.cash), reason: 'Need $' + Math.ceil(cost - state.cash) + ' more. Costs $' + cost + '.', cost: cost, time: time };
    return { ok: true, code: 'ready', cost: cost, time: time, label: 'Upgrade', reason: 'Takes ' + time + 's and $' + cost };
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

  function completeResearch(state, r) {
    var v = VEH[r.id];
    state.museum.rev = (state.museum.rev || 0) + 1;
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

  /* ---------- purchases and upgrades ---------- */
  function noteSpend(state, key, amount) {
    state.cash -= 0; /* cash is changed by the caller */
    state.shift.spent[key] = (state.shift.spent[key] || 0) + amount;
    state.shift.spentTotal += amount;
    state.stats.spent += amount;
  }

  function genCost(state) { return Math.round(160 * Math.pow(1.55, state.generators)); }
  function hireCost(state) { return Math.round(70 * Math.pow(1.17, state.hires)); }
  function millCost(state) { return state.steelMill >= MAX_MILL ? 0 : Math.round(220 * Math.pow(1.85, state.steelMill)); }
  function toolingCost(factoryId, level) { return Math.round(120 * FACTORIES[factoryId].toolMult * Math.pow(2, level)); }

  function buyGenerator(state) {
    var cost = genCost(state);
    if (state.cash < cost) return { ok: false, reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.' };
    state.cash -= cost; noteSpend(state, 'power', cost); state.generators++; state.shift.upgrades++; state.stats.upgrades++;
    pushLog(state, { kind: 'upgrade', text: 'New generator on line. Power supply +3.' });
    return { ok: true, cost: cost };
  }
  function hireWorkers(state) {
    var cost = hireCost(state);
    if (state.cash < cost) return { ok: false, reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.' };
    state.cash -= cost; noteSpend(state, 'workers', cost); state.workers += 4; state.hires++; state.shift.upgrades++; state.stats.upgrades++;
    pushLog(state, { kind: 'upgrade', text: 'Four new workers joined the floor.' });
    return { ok: true, cost: cost };
  }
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
    if (state.steelMill >= MAX_MILL) return { ok: false, reason: 'Steel mill is at top level.' };
    var cost = millCost(state);
    if (state.cash < cost) return { ok: false, reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.' };
    state.cash -= cost; noteSpend(state, 'steelMill', cost); state.steelMill++; state.shift.upgrades++; state.stats.upgrades++;
    pushLog(state, { kind: 'upgrade', text: 'Steel mill level ' + state.steelMill + '. It now makes ' + steelRate(state).toFixed(1) + ' steel/s.' });
    return { ok: true, cost: cost };
  }

  /* GDD 14: 2 parallel research slots from Chapter 2, 3 from Chapter 4. Free, no purchase. */
  function slotCountFor(chapter) { return chapter >= 4 ? 3 : (chapter >= 2 ? 2 : 1); }
  function slotInfo(state) {
    if (state.chapter >= 4) return { ok: false, code: 'max', cost: 0, reason: 'All three research slots are open.' };
    if (state.chapter >= 2) return { ok: false, code: 'chapter', cost: 0, reason: 'Slot 3 opens in Chapter 4. It is free.' };
    return { ok: false, code: 'chapter', cost: 0, reason: 'Slot 2 opens in Chapter 2. It is free.' };
  }
  function buyResearchSlot(state) { return { ok: false, code: 'chapter', reason: slotInfo(state).reason }; }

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

  function toolingInfo(state, factoryId, idx) {
    var f = state.factories[factoryId];
    if (!f || !f.unlocked) return { ok: false, reason: 'Locked', cost: 0 };
    var line = f.lines[idx];
    if (!line) return { ok: false, reason: 'No line here', cost: 0 };
    if (line.tooling >= MAX_TOOLING) return { ok: false, code: 'max', cost: 0, reason: 'Top tooling level' };
    var cost = toolingCost(factoryId, line.tooling);
    if (state.cash < cost) return { ok: false, code: 'cash', cost: cost, reason: 'Need $' + Math.ceil(cost - state.cash) + ' more.' };
    return { ok: true, cost: cost, next: line.tooling + 1 };
  }
  function upgradeTooling(state, factoryId, idx) {
    var info = toolingInfo(state, factoryId, idx);
    if (!info.ok) return { ok: false, reason: info.reason, code: info.code };
    var line = state.factories[factoryId].lines[idx];
    state.cash -= info.cost; noteSpend(state, 'tooling', info.cost); line.tooling++; state.shift.upgrades++; state.stats.upgrades++;
    pushLog(state, { kind: 'upgrade', text: FACTORIES[factoryId].name + ' Line ' + (idx + 1) + ' tooling is now level ' + line.tooling + '.' });
    return { ok: true, cost: info.cost };
  }

  function assignModel(state, factoryId, idx, modelId) {
    var f = state.factories[factoryId];
    if (!f || !f.unlocked) return { ok: false, reason: 'Factory is locked.' };
    var line = f.lines[idx];
    if (!line) return { ok: false, reason: 'No such line.' };
    if (modelId === null || modelId === '') {
      line.model = null;
      pushLog(state, { kind: 'line', text: FACTORIES[factoryId].name + ' Line ' + (idx + 1) + ' stopped.' });
      return { ok: true };
    }
    var v = VEH[modelId];
    if (!v || v.factory !== factoryId) return { ok: false, reason: 'This factory cannot build that vehicle.' };
    if ((state.research.done[modelId] || 0) < 1) return { ok: false, reason: 'Research the blueprint first.' };
    line.model = modelId;
    line.tier = state.research.done[modelId];
    pushLog(state, { kind: 'line', text: FACTORIES[factoryId].name + ' Line ' + (idx + 1) + ' now builds the ' + v.name + ' ' + TIERS[line.tier].name + '.', factory: factoryId, line: idx });
    return { ok: true };
  }

  /* ---------- chapters and contracts ---------- */
  function unlockChapter(state, n) {
    state.chapter = n;
    state.researchSlots = Math.max(state.researchSlots, slotCountFor(n));
    var ch = CHAPTERS[n - 1];
    if (ch.factory) {
      var f = state.factories[ch.factory];
      if (f && !f.unlocked) {
        f.unlocked = true;
        if (!f.lines.length) f.lines.push(newLine(ch.factory, 0));
      }
    }
    pushLog(state, { kind: 'chapter', text: 'Chapter ' + n + ': ' + ch.name + ' is open!', chapter: n });
  }

  function eligibleModels(state) {
    return ROSTER.filter(function (v) { return (state.research.done[v.id] || 0) >= 1; });
  }

  /* GDD 6 shapes: Army 10-40 vehicles in a 6-24 h window; Rush 5-15 in 1-4 h; Lend-Lease 20-60 in 12-48 h;
     Prestige Commission 1-2 museum-grade builds in 3-7 days. */
  function makeOffer(state, type, v) {
    var tier = state.research.done[v.id] || 1;
    if (type === 'special' && tier < 2) return null;
    var need, deadline;
    if (type === 'army') { need = randInt(state, 10, 40); deadline = randInt(state, 6 * 3600, 24 * 3600); }
    else if (type === 'rush') { need = randInt(state, 5, 15); deadline = randInt(state, 3600, 4 * 3600); }
    else if (type === 'export') { need = randInt(state, 20, 60); deadline = randInt(state, 12 * 3600, 48 * 3600); }
    else { need = randInt(state, 1, 2); deadline = randInt(state, 3 * 24 * 3600, 7 * 24 * 3600); }
    return {
      oid: state.contracts.serial++, type: type, id: v.id, minTier: tier, need: need,
      pay: contractPay(state, type, v.id, tier),
      bonusPay: contractBonusPay(state, type, v.id, tier, need),
      rep: repReward(type, v, tier, need), deadline: deadline, created: r4(state.simTime)
    };
  }

  function refreshOffers(state) {
    state.contracts.nextOfferAt = r4(state.simTime + SIM.OFFER_REFRESH);
    var models = eligibleModels(state);
    state.contracts.offers = [];
    if (!models.length) return;
    var offers = state.contracts.offers;
    var used = {};
    function usable(type, m) { return !used[type + ':' + m.id]; }
    var v = pick(state, models);
    var o = makeOffer(state, 'army', v);
    if (o) { offers.push(o); used['army:' + v.id] = true; }
    var t2 = rand(state) < 0.55 ? 'rush' : 'export';
    var pool2 = models.filter(function (m) { return usable(t2, m); });
    if (!pool2.length) pool2 = models;
    v = pick(state, pool2);
    o = makeOffer(state, t2, v);
    if (o) { offers.push(o); used[t2 + ':' + v.id] = true; }
    var hi = models.filter(function (m) { return (state.research.done[m.id] || 0) >= 2; });
    var t3;
    if (hi.length && state.chapter >= 2 && rand(state) < 0.7) t3 = 'special';
    else {
      var opts = ['army', 'rush', 'export'].filter(function (t) { return t !== t2; });
      t3 = opts[Math.floor(rand(state) * opts.length) % opts.length];
    }
    var base3 = t3 === 'special' ? hi : models;
    var pool3 = base3.filter(function (m) { return usable(t3, m); });
    if (!pool3.length) pool3 = base3;
    if (pool3.length) {
      v = pick(state, pool3);
      o = makeOffer(state, t3, v);
      if (o) offers.push(o);
    }
  }

  function acceptOffer(state, oid) {
    var offers = state.contracts.offers;
    var idx = -1;
    for (var i = 0; i < offers.length; i++) if (offers[i].oid === oid) { idx = i; break; }
    if (idx < 0) return { ok: false, reason: 'That offer is no longer on the board.' };
    if (state.contracts.active.length >= SIM.MAX_ACTIVE_CONTRACTS) return { ok: false, reason: 'You can hold ' + SIM.MAX_ACTIVE_CONTRACTS + ' active orders at most.' };
    var o = offers[idx];
    var c = {
      cid: o.oid, type: o.type, id: o.id, minTier: o.minTier, need: o.need, progress: 0,
      pay: o.pay, bonusPay: o.bonusPay, rep: o.rep, deadline: o.deadline,
      acceptedAt: r4(state.simTime), endsAt: r4(state.simTime + o.deadline), earned: 0
    };
    offers.splice(idx, 1);
    state.contracts.active.push(c);
    pushLog(state, { kind: 'contract', text: CT[c.type].name + ' accepted: ' + c.need + ' × ' + VEH[c.id].name + '.' });
    deliverYardToContracts(state);
    return { ok: true, contract: c };
  }

  function declineOffer(state, oid) {
    var offers = state.contracts.offers;
    for (var i = 0; i < offers.length; i++) {
      if (offers[i].oid === oid) { offers.splice(i, 1); return { ok: true }; }
    }
    return { ok: false, reason: 'That offer is gone.' };
  }

  /* ---------- sale yard, market and contracts ---------- */
  function findContract(state, item) {
    var best = null, act = state.contracts.active;
    for (var i = 0; i < act.length; i++) {
      var c = act[i];
      if (c.id !== item.model || c.progress >= c.need) continue;
      if (item.tier < c.minTier) continue;
      if (state.simTime >= c.endsAt) continue;
      if (!best || c.endsAt < best.endsAt || (c.endsAt === best.endsAt && c.cid < best.cid)) best = c;
    }
    return best;
  }
  function payDelivery(state, c, item) {
    var v = VEH[item.model], sh = state.shift, tierName = TIERS[item.tier].name;
    var cost = H.unitCost(v);
    state.cash += c.pay - cost;
    noteSpend(state, 'materials', cost);
    state.stats.earned += c.pay;
    c.progress++;
    c.earned += c.pay;
    addMap(sh.delivered, item.model, 1);
    sh.contractCash += c.pay;
    state.stats.delivered++;
    pushLog(state, { kind: 'deliver', text: v.name + ' ' + tierName + ' sent to ' + CT[c.type].name + ' (+$' + c.pay + ')', model: item.model, amount: c.pay, ctype: c.type });
    if (c.progress >= c.need) {
      state.cash += c.bonusPay;
      state.rep += c.rep;
      state.stats.earned += c.bonusPay;
      sh.contractBonus += c.bonusPay;
      sh.repEarned += c.rep;
      sh.contractsDone++;
      state.stats.contractsDone++;
      pushLog(state, { kind: 'contractDone', text: CT[c.type].name + ' for ' + v.name + ' done! Bonus $' + c.bonusPay + ', Rep +' + c.rep + '.', model: item.model, amount: c.bonusPay, rep: c.rep, ctype: c.type });
      state.contracts.active = state.contracts.active.filter(function (x) { return x !== c; });
    }
  }
  function sellMarket(state, item) {
    var v = VEH[item.model], sh = state.shift;
    var price = marketPrice(state, item.model, item.tier, state.simTime);
    var cost = H.unitCost(v);
    state.cash += price - cost;
    noteSpend(state, 'materials', cost);
    state.cashRate += price / RATE_WINDOW;
    state.stats.earned += price;
    state.stats.sold++;
    addMap(sh.sold, item.model, 1);
    sh.marketCash += price;
    pushLog(state, { kind: 'sale', text: v.name + ' ' + TIERS[item.tier].name + ' sold for $' + price + ' (+$' + (price - cost) + ' after materials)', model: item.model, amount: price, tier: item.tier });
  }
  function anyLineBlocked(state) {
    for (var fi = 0; fi < FACTORY_ORDER.length; fi++) {
      var f = state.factories[FACTORY_ORDER[fi]];
      if (!f || !f.unlocked) continue;
      for (var li = 0; li < f.lines.length; li++) if (f.lines[li].blocked) return true;
    }
    return false;
  }
  /* A vehicle that just finished final assembly: fill an order first, then auto-sell, then park in the yard.
     Returns false when the yard is full and auto-sell is off: the line holds the vehicle at final assembly. */
  function arrivalOutcome(state, item) {
    var c = findContract(state, item);
    if (c) { payDelivery(state, c, item); return true; }
    if (state.autoSell) { sellMarket(state, item); return true; }
    if (state.yard.length < yardCap(state)) { state.yard.push({ model: item.model, tier: item.tier, at: r4(state.simTime) }); return true; }
    return false;
  }
  function deliverYardToContracts(state) {
    for (var guard = 0; guard < 200; guard++) {
      var moved = false;
      for (var i = 0; i < state.yard.length; i++) {
        var c = findContract(state, state.yard[i]);
        if (c) { var item = state.yard.splice(i, 1)[0]; payDelivery(state, c, item); moved = true; break; }
      }
      if (!moved) break;
    }
  }
  /* revenue = net cash gain after materials (the margin); gross = market price total. */
  function sellYardItem(state, idx) {
    if (idx < 0 || idx >= state.yard.length) return { ok: false, reason: 'No vehicle there.' };
    var item = state.yard.splice(idx, 1)[0];
    var price = marketPrice(state, item.model, item.tier, state.simTime);
    sellMarket(state, item);
    return { ok: true, item: item, gross: price, revenue: price - H.unitCost(VEH[item.model]) };
  }
  function sellAllYard(state) {
    var n = 0, revenue = 0, gross = 0;
    while (state.yard.length) {
      var item = state.yard.shift();
      var price = marketPrice(state, item.model, item.tier, state.simTime);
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

  /* ---------- simulation ---------- */
  function stepOnce(state, offline, speedMul) {
    var dt = SIM.STEP;
    var mul = (typeof speedMul === 'number' && speedMul > 0) ? speedMul : 1;
    state.simTime = r4(state.simTime + dt);
    state.stats.playSec = r4(state.stats.playSec + dt);
    if (offline) state.shift.offlineSec = r4(state.shift.offlineSec + dt);
    else state.shift.onlineSec = r4(state.shift.onlineSec + dt);
    if (state.cashRate > 0) state.cashRate = Math.max(0, state.cashRate - state.cashRate * dt / RATE_WINDOW);

    /* steel mill trickles steel into the store */
    if (state.steelMill > 0) {
      state.steel = Math.min(steelCap(state), r4(state.steel + steelRate(state) * dt));
    }

    /* research slots tick down */
    var act = state.research.active;
    for (var ri = act.length - 1; ri >= 0; ri--) {
      var r = act[ri];
      r.remaining = r4(r.remaining - dt);
      if (r.remaining <= 1e-6) {
        act.splice(ri, 1);
        completeResearch(state, r);
      }
    }

    /* new chapter when Rep is high enough */
    while (state.chapter < 5 && state.rep >= CHAPTERS[state.chapter].rep) unlockChapter(state, state.chapter + 1);

    /* contract board refresh */
    if (state.simTime >= state.contracts.nextOfferAt) refreshOffers(state);

    /* active contracts that ran out of time */
    var expired = [];
    var ca = state.contracts.active;
    for (var ci = 0; ci < ca.length; ci++) if (state.simTime >= ca[ci].endsAt) expired.push(ca[ci]);
    if (expired.length) {
      state.contracts.active = ca.filter(function (c) { return expired.indexOf(c) < 0; });
      for (var ei = 0; ei < expired.length; ei++) {
        state.shift.contractsExpired++;
        state.stats.contractsExpired++;
        pushLog(state, { kind: 'expire', text: CT[expired[ei].type].name + ' for ' + VEH[expired[ei].id].name + ' ran out of time.' });
      }
    }

    var bon = bonuses(state);
    var sf = speedFactor(state) * (1 + bon.speed) * mul; /* mul < 1 slows station cycles (GDD 15: 50% rate from 12 to 48 h) */

    for (var fi = 0; fi < FACTORY_ORDER.length; fi++) {
      var fid = FACTORY_ORDER[fi];
      var f = state.factories[fid];
      if (!f || !f.unlocked) continue;
      for (var li = 0; li < f.lines.length; li++) {
        var line = f.lines[li];

        /* stations work from the last one to the first so tokens can move on */
        var inc = dt * sf / toolFactor(line);
        for (var si = STATION_COUNT - 1; si >= 0; si--) {
          var tok = line.stations[si];
          if (!tok) continue;
          var stage = (H.buildTime(VEH[tok.model], tok.tier) / STATION_COUNT) * toolFactor(line) / sf;
          if (tok.p < stage) tok.p = Math.min(stage, tok.p + inc);
          if (tok.p >= stage - 1e-6) {
            if (si < STATION_COUNT - 1) {
              if (!line.stations[si + 1]) {
                tok.p = 0;
                line.stations[si + 1] = tok;
                line.stations[si] = null;
              }
            } else {
              /* Last station done: fill an order, sell, park in the yard, or wait here while the yard is full. */
              if (arrivalOutcome(state, { model: tok.model, tier: tok.tier })) {
                line.blocked = false;
                if (state.yardFullAt && !anyLineBlocked(state)) state.yardFullAt = 0;
                line.stations[si] = null;
                state.stats.built++;
                if ((state.museum.built[tok.model] || 0) < tok.tier) { state.museum.built[tok.model] = tok.tier; state.museum.rev = (state.museum.rev || 0) + 1; }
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
        }

        /* station 1 starts a new vehicle when steel is in the store */
        if (!line.stations[0] && line.model) {
          var lv = VEH[line.model];
          var lt = line.tier || 1;
          var need = H.steelCost(lv, lt);
          if (state.steel >= need - 1e-9) {
            state.steel = Math.max(0, r4(state.steel - need));
            state.shift.steelUsed += need;
            line.stations[0] = { model: line.model, tier: lt, p: 0 };
          }
        }
      }
    }
  }

  function runSteps(state, offline, speedMul, seconds) {
    if (!(seconds > 0)) return { steps: 0, ran: 0 };
    state.acc = (state.acc || 0) + seconds;
    var steps = Math.floor((state.acc + 1e-9) / SIM.STEP);
    state.acc = Math.max(0, state.acc - steps * SIM.STEP);
    for (var i = 0; i < steps; i++) stepOnce(state, offline, speedMul);
    return { steps: steps, ran: r4(steps * SIM.STEP) };
  }

  /* Advance the simulation by real seconds. Live play and offline catch-up both call this.
     Time is cut into fixed steps, so the result does not depend on how the seconds arrive.
     Offline (GDD 15): 100% rate for the first 12 h, 50% rate (slower station cycles) from 12 to 48 h,
     then production pauses with nothing lost. Nothing beyond 48 h is simulated. */
  function advance(state, seconds, opts) {
    opts = opts || {};
    seconds = Number(seconds);
    var offline = !!opts.offline;
    if (!isFinite(seconds) || seconds <= 0) return { steps: 0, simulated: 0, offline: offline, capped: false, fullSec: 0, halfSec: 0, pausedSec: 0 };
    var from = state.simTime;
    if (!offline) {
      /* A live step means the player is here: the next absence starts a fresh 12 h / 48 h window. */
      state.awaySec = 0;
      var r = runSteps(state, false, 1, seconds);
      return { steps: r.steps, simulated: r.ran, offline: false, capped: false, fullSec: r.ran, halfSec: 0, pausedSec: 0, from: from, to: state.simTime };
    }
    /* The away window lives in the save, so chunked calls and reloads inside the same absence keep the taper. */
    var w0 = Math.max(0, Number(state.awaySec) || 0), w1 = w0 + seconds;
    var t1 = Math.max(0, Math.min(w1, SIM.FULL_RATE_SEC) - Math.min(w0, SIM.FULL_RATE_SEC));
    var t2 = Math.max(0, Math.min(w1, SIM.HALF_RATE_END) - Math.max(w0, SIM.FULL_RATE_SEC));
    var pausedSec = Math.max(0, w1 - Math.max(w0, SIM.HALF_RATE_END));
    state.awaySec = r4(w1);
    var a = runSteps(state, true, 1, t1);
    var b = runSteps(state, true, 0.5, t2);
    var steps = a.steps + b.steps;
    return {
      steps: steps, simulated: r4(a.ran + b.ran), offline: true, capped: pausedSec > 0,
      fullSec: a.ran, halfSec: b.ran, pausedSec: r4(pausedSec), from: from, to: state.simTime
    };
  }

  /* ---------- shift reports ---------- */
  function shiftSummary(state) {
    var sh = state.shift;
    var cashNow = Math.floor(state.cash);
    var repNow = Math.floor(state.rep);
    return {
      no: sh.no, time: r4(sh.onlineSec + sh.offlineSec), online: r4(sh.onlineSec), offline: r4(sh.offlineSec),
      cashStart: sh.cashStart, cashNow: cashNow, netCash: cashNow - sh.cashStart,
      marketCash: sh.marketCash, contractCash: sh.contractCash, contractBonus: sh.contractBonus,
      income: sh.marketCash + sh.contractCash + sh.contractBonus,
      spentTotal: sh.spentTotal, spent: copyMap(sh.spent),
      built: copyMap(sh.built), builtTotal: sumMap(sh.built),
      sold: copyMap(sh.sold), soldTotal: sumMap(sh.sold),
      delivered: copyMap(sh.delivered), deliveredTotal: sumMap(sh.delivered),
      contractsDone: sh.contractsDone, contractsExpired: sh.contractsExpired, repEarned: sh.repEarned,
      repStart: sh.repStart, repNow: repNow,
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
    state.shift = blankShift(state.shiftNo, state.simTime, Math.floor(state.cash), Math.floor(state.rep));
    pushLog(state, { kind: 'shift', text: 'Shift ' + (state.shiftNo - 1) + ' filed. Shift ' + state.shiftNo + ' starts now.' });
    return report;
  }

  function mapDiff(after, before) {
    var out = {};
    for (var k in after) {
      var d = (after[k] || 0) - (before[k] || 0);
      if (d > 0) out[k] = d;
    }
    return out;
  }

  /* Compare two shiftSummary snapshots to report what happened while the player was away. */
  function awayReport(before, after, seconds) {
    return {
      seconds: Math.round(seconds), time: r4(after.time - before.time), offline: r4(after.offline - before.offline),
      cashBefore: before.cashNow, cashAfter: after.cashNow, netCash: after.cashNow - before.cashNow,
      marketCash: after.marketCash - before.marketCash, contractCash: after.contractCash - before.contractCash,
      contractBonus: after.contractBonus - before.contractBonus,
      income: (after.marketCash - before.marketCash) + (after.contractCash - before.contractCash) + (after.contractBonus - before.contractBonus),
      spent: after.spentTotal - before.spentTotal,
      built: mapDiff(after.built, before.built), builtTotal: after.builtTotal - before.builtTotal,
      sold: mapDiff(after.sold, before.sold), soldTotal: after.soldTotal - before.soldTotal,
      delivered: mapDiff(after.delivered, before.delivered), deliveredTotal: after.deliveredTotal - before.deliveredTotal,
      contractsDone: after.contractsDone - before.contractsDone, contractsExpired: after.contractsExpired - before.contractsExpired,
      rep: after.repNow - before.repNow, steelUsed: r4(after.steelUsed - before.steelUsed),
      upgrades: after.upgrades - before.upgrades, researchDone: after.researchDone - before.researchDone,
      startChapter: before.chapterNow, endChapter: after.chapterNow,
      yardPauseAt: before.yardFullAt || after.yardFullAt || 0, yardStalls: Math.max(0, (after.yardStalls || 0) - (before.yardStalls || 0))
    };
  }

  /* ---------- museum summaries ---------- */
  function progressStats(state, list) {
    var found = 0, tiers = 0, full = 0, pts = 0;
    for (var i = 0; i < list.length; i++) {
      var id = list[i].id;
      var r = state.research.done[id] || 0;
      var b = Math.min(3, state.museum.built[id] || 0);
      if (r >= 1) { found++; pts += 1; }
      pts += b;
      if (b >= 1) tiers++;
      if (b >= 3) full++;
    }
    var max = list.length * 4;
    return { total: list.length, found: found, tiers: tiers, full: full, pts: pts, max: max, ratio: max ? pts / max : 0 };
  }
  function classStats(state) {
    var out = {};
    Object.keys(D.BY_CLASS).forEach(function (c) { out[c] = progressStats(state, D.BY_CLASS[c]); });
    return out;
  }
  function nationStats(state) {
    var out = {};
    D.NATION_ORDER.forEach(function (n) { out[n] = progressStats(state, D.BY_NATION[n]); });
    return out;
  }
  function vehicleStars(state, id) {
    var b = Math.min(3, state.museum.built[id] || 0);
    return { found: (state.research.done[id] || 0) >= 1, tiers: b };
  }

  /* ---------- save, load and export ---------- */
  function serialize(state) { return JSON.stringify(state); }

  function exportText(state) {
    return JSON.stringify({ game: 'arsenal', v: SAVE_VERSION, build: C.BUILD, savedAt: state.savedAt, state: state });
  }

  function validateState(s) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return { ok: false, error: 'Save data is empty.' };
    if (s.v !== SAVE_VERSION) return { ok: false, error: 'This save is from a version this build does not know.' };
    var nums = ['cash', 'steel', 'rep', 'simTime', 'generators', 'workers', 'hires', 'steelMill', 'researchSlots', 'chapter', 'rng'];
    for (var i = 0; i < nums.length; i++) {
      if (typeof s[nums[i]] !== 'number' || !isFinite(s[nums[i]])) return { ok: false, error: 'The save has a bad number: ' + nums[i] + '.' };
    }
    if (s.cash < -0.01 || s.steel < -0.01 || s.rep < 0 || s.chapter < 1 || s.chapter > 5) return { ok: false, error: 'The save has a value that is out of range.' };
    if (!s.research || typeof s.research.done !== 'object' || !s.research.done || !Array.isArray(s.research.active)) return { ok: false, error: 'The save is missing research data.' };
    for (var id in s.research.done) if (!VEH[id]) return { ok: false, error: 'The save has an unknown vehicle.' };
    if (!s.factories || typeof s.factories !== 'object') return { ok: false, error: 'The save is missing factories.' };
    for (var fi = 0; fi < FACTORY_ORDER.length; fi++) {
      var fid = FACTORY_ORDER[fi];
      var f = s.factories[fid];
      if (!f || !Array.isArray(f.lines)) return { ok: false, error: 'The save is missing a factory.' };
      for (var li = 0; li < f.lines.length; li++) {
        var line = f.lines[li];
        if (!line || !Array.isArray(line.stations) || line.stations.length !== STATION_COUNT || !Array.isArray(line.queue)) return { ok: false, error: 'The save has a bad production line.' };
        if (line.model && !VEH[line.model]) return { ok: false, error: 'The save has an unknown model on a line.' };
        for (var si = 0; si < line.stations.length; si++) {
          var tok = line.stations[si];
          if (tok && (!VEH[tok.model] || typeof tok.p !== 'number' || !isFinite(tok.p))) return { ok: false, error: 'The save has a bad station.' };
        }
        /* Older builds kept a short transit queue. Entries must be objects; migrate moves real vehicles into the sale yard and drops the rest. */
        for (var qi = 0; qi < line.queue.length; qi++) {
          var it = line.queue[qi];
          if (it !== null && typeof it !== 'object') return { ok: false, error: 'The save has a bad sale queue.' };
        }
      }
    }
    if (!s.contracts || !Array.isArray(s.contracts.offers) || !Array.isArray(s.contracts.active)) return { ok: false, error: 'The save is missing contract data.' };
    if (!s.museum || typeof s.museum.built !== 'object' || !s.museum.built) return { ok: false, error: 'The save is missing museum data.' };
    if (!s.shift || typeof s.shift !== 'object' || !s.stats || typeof s.stats !== 'object') return { ok: false, error: 'The save is incomplete.' };
    if (s.yard !== undefined && !Array.isArray(s.yard)) return { ok: false, error: 'The save has a bad sale yard.' };
    if (s.yardLevel !== undefined && (typeof s.yardLevel !== 'number' || !(s.yardLevel >= 0) || s.yardLevel > YARD_MAX_LEVEL)) return { ok: false, error: 'The save has a bad sale yard level.' };
    if (s.autoSell !== undefined && typeof s.autoSell !== 'boolean') return { ok: false, error: 'The save has a bad auto-sell setting.' };
    return { ok: true };
  }

  function fillMap(m) { return (m && typeof m === 'object') ? m : {}; }

  /* Fill in fields added in later builds, and keep numbers inside safe limits. */
  function migrate(s) {
    if (!s.flags || typeof s.flags !== 'object') s.flags = { started: true, introSeen: true };
    if (!Array.isArray(s.reports)) s.reports = [];
    if (!Array.isArray(s.log)) s.log = [];
    if (!Array.isArray(s.yard)) s.yard = [];
    s.yard = s.yard.filter(function (it) { return it && VEH[it.model] && typeof it.tier === 'number'; });
    if (typeof s.yardLevel !== 'number' || !isFinite(s.yardLevel)) s.yardLevel = 0;
    s.yardLevel = clamp(Math.round(s.yardLevel), 0, YARD_MAX_LEVEL);
    if (typeof s.autoSell !== 'boolean') s.autoSell = true;
    if (typeof s.yardFullAt !== 'number' || !isFinite(s.yardFullAt)) s.yardFullAt = 0;
    if (typeof s.cashRate !== 'number' || !isFinite(s.cashRate) || s.cashRate < 0) s.cashRate = 0;
    /* Seconds already spent in the current absence. Keeps the 12 h / 48 h taper across reloads and chunked catch-up. */
    if (typeof s.awaySec !== 'number' || !isFinite(s.awaySec) || s.awaySec < 0) s.awaySec = 0;
    if (typeof s.shift.yardStalls !== 'number') s.shift.yardStalls = 0;
    if (typeof s.shiftNo !== 'number') s.shiftNo = s.shift.no || 1;
    s.stats = s.stats || {};
    ['built', 'sold', 'delivered', 'earned', 'spent', 'contractsDone', 'contractsExpired', 'researchDone', 'upgrades', 'playSec'].forEach(function (k) {
      if (typeof s.stats[k] !== 'number' || !isFinite(s.stats[k])) s.stats[k] = 0;
    });
    var sh = s.shift;
    sh.built = fillMap(sh.built); sh.sold = fillMap(sh.sold); sh.delivered = fillMap(sh.delivered); sh.spent = fillMap(sh.spent);
    ['onlineSec', 'offlineSec', 'marketCash', 'contractCash', 'contractBonus', 'repEarned', 'contractsDone', 'contractsExpired', 'spentTotal', 'steelUsed', 'steelBought', 'upgrades', 'researchDone', 'cashStart', 'repStart'].forEach(function (k) {
      if (typeof sh[k] !== 'number' || !isFinite(sh[k])) sh[k] = 0;
    });
    if (typeof sh.no !== 'number') sh.no = s.shiftNo;
    if (!sh.built) sh.built = {};
    s.acc = clamp(Number(s.acc) || 0, 0, SIM.STEP);
    s.steel = clamp(s.steel, 0, steelCap(s));
    s.cash = Math.max(0, Math.round(s.cash));
    s.rep = Math.max(0, Math.round(s.rep));
    s.chapter = clamp(Math.round(s.chapter), 1, 5);
    s.researchSlots = slotCountFor(s.chapter);
    s.contracts.offers = Array.isArray(s.contracts.offers) ? s.contracts.offers : [];
    s.contracts.active = Array.isArray(s.contracts.active) ? s.contracts.active : [];
    if (typeof s.contracts.nextOfferAt !== 'number') s.contracts.nextOfferAt = 0;
    if (typeof s.contracts.serial !== 'number') s.contracts.serial = 1;
    s.museum.built = fillMap(s.museum.built);
    if (typeof s.museum.rev !== 'number') s.museum.rev = 0;
    s.research.done = fillMap(s.research.done);
    s.research.active = s.research.active.filter(function (r) { return r && VEH[r.id] && typeof r.remaining === 'number'; });
    for (var i = 0; i < s.research.active.length; i++) {
      var r = s.research.active[i];
      if (typeof r.total !== 'number' || !(r.total > 0)) r.total = Math.max(r.remaining, 1);
      if (!r.kind) r.kind = 'vehicle';
      if (!r.tier) r.tier = 0;
      var vv = VEH[r.id];
      if (!r.label) r.label = r.kind === 'vehicle' ? vv.name : (vv.name + ' ' + TIERS[r.tier].name);
      if (!r.startedAt) r.startedAt = 0;
    }
    FACTORY_ORDER.forEach(function (fid) {
      var f = s.factories[fid];
      if (!f || !Array.isArray(f.lines)) { s.factories[fid] = { unlocked: false, lines: [] }; f = s.factories[fid]; }
      if (f.unlocked && f.lines.length === 0) f.lines.push(newLine(fid, 0));
      f.lines.forEach(function (line, idx) {
        line.idx = idx; line.factory = fid; line.id = fid + '-' + idx;
        if (typeof line.tooling !== 'number') line.tooling = 0;
        line.tooling = clamp(Math.round(line.tooling), 0, MAX_TOOLING);
        if (!line.tier) line.tier = 1;
        line.stations = [0, 1, 2, 3].map(function (i) { return line.stations[i] || null; });
        /* Old saves kept finished vehicles in a short transit queue. They now wait in the sale yard. */
        if (Array.isArray(line.queue)) {
          for (var qi = 0; qi < line.queue.length; qi++) {
            var qit = line.queue[qi];
            if (qit && VEH[qit.model]) s.yard.push({ model: qit.model, tier: qit.tier || 1, at: s.simTime });
          }
        }
        line.queue = [];
        if (typeof line.blocked !== 'boolean') line.blocked = false;
      });
    });
    if (s.yard.length > yardCap(s)) s.yard.length = yardCap(s);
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
    serialize: serialize, deserialize: deserialize, exportText: exportText, validateState: validateState, migrate: migrate,
    shiftSummary: shiftSummary, endShift: endShift, awayReport: awayReport,
    bonuses: bonuses, hallStats: hallStats, classStats: classStats, nationStats: nationStats, vehicleStars: vehicleStars, progressStats: progressStats,
    marketFactor: marketFactor, marketPrice: marketPrice, marketFactorPct: marketFactorPct, unitMargin: unitMargin,
    steelCap: steelCap, steelRate: steelRate, powerSupply: powerSupply, powerNeed: powerNeed, workersNeed: workersNeed, speedFactor: speedFactor, toolFactor: toolFactor,
    yardCap: yardCap, yardUpgradeCost: yardUpgradeCost, yardUpgradeInfo: yardUpgradeInfo, upgradeYard: upgradeYard,
    sellYardItem: sellYardItem, sellAllYard: sellAllYard, setAutoSell: setAutoSell, incomePerHour: incomePerHour,
    YARD_MAX_LEVEL: YARD_MAX_LEVEL, YARD_STEP: YARD_STEP, slotCountFor: slotCountFor,
    researchInfo: researchInfo, startResearch: startResearch, isResearching: isResearching, eligibleModels: eligibleModels,
    contractPay: contractPay, contractBonusPay: contractBonusPay, repReward: repReward, acceptOffer: acceptOffer, declineOffer: declineOffer,
    genCost: genCost, buyGenerator: buyGenerator, hireCost: hireCost, hireWorkers: hireWorkers,
    STEEL_LOT_COST: STEEL_LOT_COST, STEEL_LOT_AMOUNT: STEEL_LOT_AMOUNT, buySteel: buySteel,
    millCost: millCost, upgradeSteelMill: upgradeSteelMill, MAX_MILL: MAX_MILL,
    slotInfo: slotInfo, buyResearchSlot: buyResearchSlot,
    lineUnlockInfo: lineUnlockInfo, unlockLine: unlockLine, maxLines: maxLines,
    toolingInfo: toolingInfo, upgradeTooling: upgradeTooling, toolingCost: toolingCost, MAX_TOOLING: MAX_TOOLING,
    assignModel: assignModel, unlockChapter: unlockChapter,
    chapterForRep: function (rep) { var ch = 1; for (var i = 0; i < CHAPTERS.length; i++) if (rep >= CHAPTERS[i].rep) ch = CHAPTERS[i].n; return ch; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ArsenalEngine;
})(typeof window !== 'undefined' ? window : globalThis);
