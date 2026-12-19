/* Laundry Rush rules and numbers. No DOM here: shop state, rates, costs, simulation, save data and offline earnings.
   The shop is a chain of stations. Customers drop baskets at the counter; the washer, dryer, folding table and steam
   press move the laundry along; the delivery cart pays coins for every parcel it takes out the door. The Shoe Spa is a
   second, shorter line (scrubber then polish wheel). The Rooftop sign multiplies every coin. Every station runs on its
   own, and hired workers double their station, so the shop earns while you are away. */
(function (root) {
  "use strict";

  var SAVE_KEY = "laundryRushSave_v1";
  var WORKER_MAX = 5;
  var TIP = 2;             // coins per basket at the counter
  var PARCEL = 20;         // coins per parcel the cart delivers
  var SHOE_COIN = 75;      // coins per shoe the polish wheel finishes
  var SHOE_SHARE = 0.25;   // shoes brought in per basket at the counter
  var MILESTONE = 25;      // every 25 levels a station doubles
  var WORKER_HIRE = 20;    // first worker costs this many base costs
  var WORKER_GROW = 12;    // each more worker level costs this many times more

  // Station order is the order of the chain. baseRate is in items per second at level 1.
  var STATIONS = {
    counter: { id: "counter", room: "front", name: "Drop-off Counter", pun: "Hello, Dirty!", worker: "Marge O'Laundry", unit: "baskets", baseCost: 12, costRate: 1.15, baseRate: 1.0 },
    washer: { id: "washer", room: "wash", name: "Washer", pun: "Suds McKenzie", worker: "Bubbles O'Shea", unit: "loads", baseCost: 55, costRate: 1.16, baseRate: 1.25 },
    dryer: { id: "dryer", room: "wash", name: "Dryer", pun: "Toast Malone", worker: "Tumble Tina", unit: "loads", baseCost: 80, costRate: 1.16, baseRate: 1.25 },
    folder: { id: "folder", room: "fold", name: "Folding Table", pun: "Foldsworthy", worker: "Hank Foldberg", unit: "stacks", baseCost: 950, costRate: 1.16, baseRate: 1.35 },
    press: { id: "press", room: "fold", name: "Steam Press", pun: "Madame Press", worker: "Crisp E. Cline", unit: "parcels", baseCost: 1500, costRate: 1.16, baseRate: 1.35 },
    cart: { id: "cart", room: "delivery", name: "Delivery Cart", pun: "Wheelie Nelson", worker: "Dolly Trolley", unit: "parcels", baseCost: 9000, costRate: 1.16, baseRate: 1.5 },
    scrub: { id: "scrub", room: "shoes", name: "Shoe Scrubber", pun: "Sole Survivor", worker: "Bristle Bailey", unit: "shoes", baseCost: 120000, costRate: 1.17, baseRate: 1.2 },
    polish: { id: "polish", room: "shoes", name: "Polish Wheel", pun: "Shine Ranger", worker: "Mister Sheen", unit: "shoes", baseCost: 180000, costRate: 1.17, baseRate: 1.2 },
    sign: { id: "sign", room: "rooftop", name: "Rooftop Neon Sign", pun: "Glow Getter", worker: "Lumen Watts", unit: "", baseCost: 4000000, costRate: 1.55, baseRate: 0 }
  };
  var STATION_ORDER = ["counter", "washer", "dryer", "folder", "press", "cart", "scrub", "polish", "sign"];

  var ROOMS = [
    { id: "front", name: "Front Desk", blurb: "Where the dirty laundry comes in.", cost: 0, stations: ["counter"] },
    { id: "wash", name: "Wash Room", blurb: "Suds and spin: Washer and Dryer join the line.", cost: 100, stations: ["washer", "dryer"] },
    { id: "fold", name: "Folding Room", blurb: "Warm towels and neat stacks: Folding Table and Steam Press.", cost: 1500, stations: ["folder", "press"] },
    { id: "delivery", name: "Delivery Bay", blurb: "Fresh laundry out the door on the Delivery Cart.", cost: 12000, stations: ["cart"] },
    { id: "shoes", name: "Shoe Spa", blurb: "Muddy boots in, sparkling sneakers out: Shoe Scrubber and Polish Wheel.", cost: 250000, stations: ["scrub", "polish"] },
    { id: "rooftop", name: "Rooftop Sign", blurb: "A giant neon sign: more customers, more coins.", cost: 2500000, stations: ["sign"] }
  ];
  var ROOM_BY_ID = {};
  ROOMS.forEach(function (r) { ROOM_BY_ID[r.id] = r; });

  var PERKS = [
    { id: "scent", name: "Fresh Linen Scent", pun: "More customers walk in the door.", effect: "+25% drop-off speed per level", base: 250, growth: 2.4, max: 10 },
    { id: "soap", name: "Soap Opera", pun: "Drama-free suds. Every load sings.", effect: "+25% Washer and Dryer speed per level", base: 600, growth: 2.4, max: 10 },
    { id: "smiles", name: "Customer Smiles", pun: "Happy customers tip better.", effect: "+20% coins from every job per level", base: 1200, growth: 2.4, max: 10 },
    { id: "wheels", name: "Squeaky Wheels", pun: "A little oil, a lot of speed.", effect: "+25% Delivery Cart and Shoe Spa speed per level", base: 5000, growth: 2.4, max: 10 }
  ];
  var PERK_BY_ID = {};
  PERKS.forEach(function (p) { PERK_BY_ID[p.id] = p; });

  var ITEMS = ["baskets", "wet", "dry", "folded", "pressed", "shoesDirty", "shoesClean"];

  function blankState() {
    var stations = {};
    STATION_ORDER.forEach(function (id) { stations[id] = { lvl: 0, worker: 0 }; });
    stations.counter.lvl = 1;
    var rooms = {};
    ROOMS.forEach(function (r) { rooms[r.id] = r.id === "front"; });
    var perks = {};
    PERKS.forEach(function (p) { perks[p.id] = 0; });
    return {
      v: 1, coins: 40, stations: stations, rooms: rooms, perks: perks,
      items: { baskets: 0, wet: 0, dry: 0, folded: 0, pressed: 0, shoesDirty: 0, shoesClean: 0 },
      totalCoins: 0, totalBaskets: 0, totalShoes: 0, taps: 0,
      sound: true, seenHelp: false, lastSeen: 0, startedAt: 0
    };
  }

  var state = blankState();
  var pendingOffline = null;  // { seconds, coins } after load, until the screen shows it
  var loaded = false;

  function isNum(n) { return typeof n === "number" && isFinite(n); }
  function isInt(n) { return isNum(n) && Math.floor(n) === n; }
  function clampNum(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  /* ---------- number text ---------- */

  var UNITS = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc", "Ud", "Dd"];

  // Short text for a big number: 999, 1.23K, 45.6M, 7.89B and so on.
  function fmt(n) {
    if (!isNum(n)) return "0";
    if (n < 0) return "-" + fmt(-n);
    if (n < 1000) return String(Math.floor(n));
    var u = -1, v = n;
    while (v >= 1000 && u < UNITS.length - 1) { v /= 1000; u++; }
    if (v >= 10000) return v.toFixed(0) + UNITS[u];
    if (v >= 1000) return v.toExponential(1).replace("e+", "e");
    var s = v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
    s = s.replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1");
    return s + UNITS[u];
  }

  // Rate text: one decimal under 10, whole numbers above.
  function fmtRate(n) {
    if (!isNum(n) || n <= 0) return "0";
    if (n < 10) return (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, "") ;
    return fmt(n);
  }

  function fmtTime(seconds) {
    var s = Math.max(0, Math.floor(seconds));
    if (s < 60) return s + (s === 1 ? " second" : " seconds");
    var m = Math.floor(s / 60);
    if (m < 60) return m + (m === 1 ? " minute" : " minutes");
    var h = Math.floor(m / 60);
    if (h < 24) { var rm = m % 60; return h + (h === 1 ? " hour" : " hours") + (rm ? " " + rm + " min" : ""); }
    var d = Math.floor(h / 24); var rh = h % 24;
    return d + (d === 1 ? " day" : " days") + (rh ? " " + rh + " h" : "");
  }

  /* ---------- rates and costs ---------- */

  function lvlOf(id) { return state.stations[id] ? state.stations[id].lvl : 0; }
  function workerOf(id) { return state.stations[id] ? state.stations[id].worker : 0; }
  function perkOf(id) { return state.perks[id] || 0; }
  function unlocked(roomId) { return !!state.rooms[roomId]; }

  function lvlFactor(lvl) {
    if (lvl <= 0) return 0;
    return lvl * Math.pow(2, Math.floor(lvl / MILESTONE));
  }
  function workerMult(id) { return Math.pow(2, workerOf(id)); }

  function coinMult() {
    return (1 + 0.2 * perkOf("smiles")) * (1 + 0.5 * lvlOf("sign"));
  }

  // Speed of one station in items per second.
  function stationRate(id) {
    var st = STATIONS[id];
    var lvl = lvlOf(id);
    if (lvl <= 0) return 0;
    var r = st.baseRate * lvlFactor(lvl) * workerMult(id);
    if (id === "counter") r *= 1 + 0.25 * perkOf("scent");
    if (id === "washer" || id === "dryer") r *= 1 + 0.25 * perkOf("soap");
    if (id === "cart" || id === "scrub" || id === "polish") r *= 1 + 0.25 * perkOf("wheels");
    return r;
  }

  // All rates at once: per station, plus the steady flow and coins per second.
  function rates() {
    var per = {};
    STATION_ORDER.forEach(function (id) { per[id] = stationRate(id); });
    var cm = coinMult();
    var shoeSource = unlocked("shoes") ? per.counter * SHOE_SHARE : 0;
    var basketFlow = 0;
    if (per.cart > 0) {
      basketFlow = Math.min(per.counter, per.washer, per.dryer, per.folder, per.press, per.cart);
    }
    var shoeFlow = 0;
    if (per.polish > 0) shoeFlow = Math.min(shoeSource, per.scrub, per.polish);
    var tipValue = TIP * cm, parcelValue = PARCEL * cm, shoeValue = SHOE_COIN * cm;
    var tips = per.counter * tipValue;
    var basketCoins = basketFlow * parcelValue;
    var shoeCoins = shoeFlow * shoeValue;
    return {
      per: per, shoeSource: shoeSource, basketFlow: basketFlow, shoeFlow: shoeFlow,
      coinMult: cm, tipValue: tipValue, parcelValue: parcelValue, shoeValue: shoeValue,
      tips: tips, basketCoins: basketCoins, shoeCoins: shoeCoins,
      coinsPerSec: tips + basketCoins + shoeCoins
    };
  }

  function coinsPerSec() { return rates().coinsPerSec; }

  function roundCost(x) { return Math.ceil(x); }

  // Coins to raise a station from its level to the next one. Null when locked.
  function upgradeCost(id) {
    var st = STATIONS[id];
    var lvl = lvlOf(id);
    if (!st || lvl <= 0) return null;
    return roundCost(st.baseCost * Math.pow(st.costRate, lvl));
  }

  // Coins for the next worker level (doubles the station again). Null when full or locked.
  function workerCost(id) {
    var st = STATIONS[id];
    var lvl = lvlOf(id), w = workerOf(id);
    if (!st || lvl <= 0 || w >= WORKER_MAX) return null;
    return roundCost(st.baseCost * Math.pow(st.costRate, lvl - 1) * WORKER_HIRE * Math.pow(WORKER_GROW, w));
  }

  function perkCost(id) {
    var p = PERK_BY_ID[id];
    var lv = perkOf(id);
    if (!p || lv >= p.max) return null;
    return roundCost(p.base * Math.pow(p.growth, lv));
  }

  function unlockCost(roomId) {
    var r = ROOM_BY_ID[roomId];
    if (!r) return null;
    return state.rooms[roomId] ? null : r.cost;
  }

  // The station of one room that is slowest right now, as { id, rate } or null. The screen uses this for the hint.
  function bottleneck() {
    var r = rates();
    var list = [];
    if (lvlOf("cart") > 0) list = ["counter", "washer", "dryer", "folder", "press", "cart"];
    else if (lvlOf("press") > 0) list = ["counter", "washer", "dryer", "folder", "press"];
    else if (lvlOf("folder") > 0) list = ["counter", "washer", "dryer", "folder"];
    else if (lvlOf("dryer") > 0) list = ["counter", "washer", "dryer"];
    else return null;
    var worst = null;
    list.forEach(function (id) { if (!worst || r.per[id] < worst.rate) worst = { id: id, rate: r.per[id] }; });
    return worst;
  }

  /* ---------- play actions ---------- */

  function spend(cost) {
    if (!isNum(cost) || state.coins < cost) return false;
    state.coins -= cost;
    if (state.coins < 0) state.coins = 0;
    return true;
  }

  function buyUpgrade(id) {
    var st = STATIONS[id];
    var cost = upgradeCost(id);
    if (!st || cost == null || !spend(cost)) return false;
    state.stations[id].lvl += 1;
    return true;
  }

  function buyWorker(id) {
    var st = STATIONS[id];
    var cost = workerCost(id);
    if (!st || cost == null || !spend(cost)) return false;
    state.stations[id].worker += 1;
    return true;
  }

  function buyPerk(id) {
    var cost = perkCost(id);
    if (cost == null || !spend(cost)) return false;
    state.perks[id] += 1;
    return true;
  }

  function unlockRoom(roomId) {
    var r = ROOM_BY_ID[roomId];
    var cost = unlockCost(roomId);
    if (!r || cost == null || !spend(cost)) return false;
    state.rooms[roomId] = true;
    r.stations.forEach(function (id) { if (state.stations[id].lvl < 1) state.stations[id].lvl = 1; });
    return true;
  }

  // Tap a station for a quick burst of work ("elbow grease"). Returns the number of items moved, or 0.
  function tap(id) {
    var lvl = lvlOf(id);
    if (lvl <= 0) return 0;
    var r = rates();
    var n = 2 + lvl;
    var did = 0, m;
    if (id === "counter") {
      did = n; state.items.baskets += n;
      if (unlocked("shoes")) state.items.shoesDirty += Math.max(1, Math.round(n * SHOE_SHARE));
    } else if (id === "washer") {
      m = Math.min(state.items.baskets, n); state.items.baskets -= m; state.items.wet += m; did = m;
    } else if (id === "dryer") {
      m = Math.min(state.items.wet, n); state.items.wet -= m; state.items.dry += m; did = m;
    } else if (id === "folder") {
      m = Math.min(state.items.dry, n); state.items.dry -= m; state.items.folded += m; did = m;
    } else if (id === "press") {
      m = Math.min(state.items.folded, n); state.items.folded -= m; state.items.pressed += m; did = m;
    } else if (id === "cart") {
      m = Math.min(state.items.pressed, n); state.items.pressed -= m; state.coins += m * r.parcelValue;
      state.totalCoins += m * r.parcelValue; state.totalBaskets += m; did = m;
    } else if (id === "scrub") {
      m = Math.min(state.items.shoesDirty, n); state.items.shoesDirty -= m; state.items.shoesClean += m; did = m;
    } else if (id === "polish") {
      m = Math.min(state.items.shoesClean, n); state.items.shoesClean -= m; state.coins += m * r.shoeValue;
      state.totalCoins += m * r.shoeValue; state.totalShoes += m; did = m;
    } else {
      return 0;
    }
    state.taps += 1;
    return did;
  }

  /* ---------- simulation ---------- */

  // Advance the shop by dt seconds. Returns the coins earned in this step.
  function tick(dt) {
    if (!isNum(dt) || dt <= 0) return 0;
    if (dt > 60) dt = 60;
    var r = rates();
    var it = state.items;
    var m, earned = 0;

    // Drop-off counter: baskets (and shoes) come in, small tips come with them.
    var newBaskets = r.per.counter * dt;
    it.baskets += newBaskets;
    var tips = newBaskets * r.tipValue;
    earned += tips;
    if (unlocked("shoes")) it.shoesDirty += r.shoeSource * dt;

    // Laundry line.
    if (r.per.washer > 0) { m = Math.min(it.baskets, r.per.washer * dt); it.baskets -= m; it.wet += m; }
    if (r.per.dryer > 0) { m = Math.min(it.wet, r.per.dryer * dt); it.wet -= m; it.dry += m; }
    if (r.per.folder > 0) { m = Math.min(it.dry, r.per.folder * dt); it.dry -= m; it.folded += m; }
    if (r.per.press > 0) { m = Math.min(it.folded, r.per.press * dt); it.folded -= m; it.pressed += m; }
    if (r.per.cart > 0) {
      m = Math.min(it.pressed, r.per.cart * dt); it.pressed -= m;
      var c1 = m * r.parcelValue; earned += c1; state.totalBaskets += m;
    }

    // Shoe line.
    if (r.per.scrub > 0) { m = Math.min(it.shoesDirty, r.per.scrub * dt); it.shoesDirty -= m; it.shoesClean += m; }
    if (r.per.polish > 0) {
      m = Math.min(it.shoesClean, r.per.polish * dt); it.shoesClean -= m;
      earned += m * r.shoeValue; state.totalShoes += m;
    }

    state.coins += earned;
    state.totalCoins += earned;
    return earned;
  }

  /* ---------- save data ---------- */

  function sanitize(raw) {
    var s = blankState();
    if (!raw || typeof raw !== "object") return s;
    if (isNum(raw.coins) && raw.coins >= 0) s.coins = raw.coins;
    if (raw.stations && typeof raw.stations === "object") {
      STATION_ORDER.forEach(function (id) {
        var d = raw.stations[id];
        if (!d || typeof d !== "object") return;
        if (isInt(d.lvl) && d.lvl >= 0 && d.lvl <= 1000000) s.stations[id].lvl = d.lvl;
        if (isInt(d.worker) && d.worker >= 0) s.stations[id].worker = Math.min(WORKER_MAX, d.worker);
      });
    }
    // A room is open only when its stations are built; built stations mean the room is open.
    ROOMS.forEach(function (r) {
      if (r.id === "front") { s.rooms.front = true; return; }
      var open = r.stations.every(function (id) { return s.stations[id].lvl >= 1; });
      s.rooms[r.id] = open;
      if (!open) r.stations.forEach(function (id) { if (raw.rooms && !raw.rooms[r.id]) s.stations[id].lvl = 0; });
    });
    // A locked room never keeps levels.
    ROOMS.forEach(function (r) {
      if (!s.rooms[r.id]) r.stations.forEach(function (id) { if (r.id !== "front") { s.stations[id].lvl = 0; s.stations[id].worker = 0; } });
    });
    if (!s.rooms.front) s.stations.counter.lvl = Math.max(1, s.stations.counter.lvl);
    if (raw.perks && typeof raw.perks === "object") {
      PERKS.forEach(function (p) {
        var lv = raw.perks[p.id];
        if (isInt(lv) && lv >= 0) s.perks[p.id] = Math.min(p.max, lv);
      });
    }
    if (raw.items && typeof raw.items === "object") {
      ITEMS.forEach(function (k) { if (isNum(raw.items[k]) && raw.items[k] >= 0) s.items[k] = raw.items[k]; });
    }
    ["totalCoins", "totalBaskets", "totalShoes", "taps"].forEach(function (k) {
      if (isNum(raw[k]) && raw[k] >= 0) s[k] = raw[k];
    });
    if (typeof raw.sound === "boolean") s.sound = raw.sound;
    if (typeof raw.seenHelp === "boolean") s.seenHelp = raw.seenHelp;
    if (isNum(raw.lastSeen) && raw.lastSeen > 0) s.lastSeen = Math.floor(raw.lastSeen);
    if (isNum(raw.startedAt) && raw.startedAt > 0) s.startedAt = Math.floor(raw.startedAt);
    // Never allow a worker without a station.
    STATION_ORDER.forEach(function (id) { if (s.stations[id].lvl <= 0) s.stations[id].worker = 0; });
    return s;
  }

  function save() {
    state.lastSeen = Date.now();
    try {
      if (root.localStorage) root.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) { /* private mode or full: the game still plays */ }
  }

  // Load the save. Coins for the time away are added at once; the screen can read them with takeOffline().
  function load() {
    var raw = null;
    try {
      var txt = root.localStorage ? root.localStorage.getItem(SAVE_KEY) : null;
      if (txt) raw = JSON.parse(txt);
    } catch (e) { raw = null; }
    var hadSave = !!raw;
    state = sanitize(raw);
    loaded = true;
    pendingOffline = null;
    if (!hadSave) {
      state.startedAt = Date.now();
      state.lastSeen = Date.now();
      return state;
    }
    var now = Date.now();
    state.startedAt = state.startedAt || now;
    var away = state.lastSeen ? (now - state.lastSeen) / 1000 : 0;
    if (away < 0) away = 0;  // the clock went back: no loss, no gain
    var earned = 0;
    if (away >= 1) {
      earned = coinsPerSecFor(state) * away;  // no cap on time away
      if (isNum(earned) && earned > 0) {
        state.coins += earned;
        state.totalCoins += earned;
        if (away >= 30 && earned >= 1) pendingOffline = { seconds: away, coins: earned };
      }
    }
    state.lastSeen = now;
    if (pendingOffline) save();
    return state;
  }

  // Coins per second for any state object (used for offline earnings on load).
  function coinsPerSecFor(s) {
    var keep = state;
    state = s;
    var v;
    try { v = rates().coinsPerSec; } catch (e) { v = 0; }
    state = keep;
    return v;
  }

  function takeOffline() {
    var o = pendingOffline;
    pendingOffline = null;
    return o;
  }

  function resetSave() {
    state = blankState();
    state.startedAt = Date.now();
    state.lastSeen = Date.now();
    pendingOffline = null;
    save();
    return state;
  }

  function setSound(on) {
    state.sound = !!on;
    save();
  }
  function soundOn() { return state.sound !== false; }

  root.LaundryRushCore = {
    SAVE_KEY: SAVE_KEY,
    WORKER_MAX: WORKER_MAX,
    STATIONS: STATIONS,
    STATION_ORDER: STATION_ORDER,
    ROOMS: ROOMS,
    PERKS: PERKS,
    ITEMS: ITEMS,
    state: function () { return state; },
    load: load, save: save, resetSave: resetSave,
    takeOffline: takeOffline,
    setSound: setSound, soundOn: soundOn,
    tick: tick, tap: tap,
    rates: rates, coinsPerSec: coinsPerSec, stationRate: stationRate, coinMult: coinMult,
    lvlOf: lvlOf, workerOf: workerOf, perkOf: perkOf, unlocked: unlocked,
    upgradeCost: upgradeCost, workerCost: workerCost, perkCost: perkCost, unlockCost: unlockCost,
    buyUpgrade: buyUpgrade, buyWorker: buyWorker, buyPerk: buyPerk, unlockRoom: unlockRoom,
    bottleneck: bottleneck,
    fmt: fmt, fmtRate: fmtRate, fmtTime: fmtTime
  };
})(typeof window !== "undefined" ? window : globalThis);
