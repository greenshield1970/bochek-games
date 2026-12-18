/* Idle Lake Fishing — core rules, balance, fish, hotspots, seasons, goals and save.
   No DOM code here. The screen lives in game-ui.js and the artwork in art.js. */
(function (root) {
  "use strict";

  var SAVE_KEY = "idleLakeFishingSave_v1";
  var SAVE_VERSION = 1;
  var START_COINS = 40;

  var DOCK_INTERVAL = 3.2;   // seconds between bites at the dock before upgrades
  var BOAT_INTERVAL = 4.8;   // seconds between bites in the boat before upgrades
  var ROD_BASE = 25;         // first rod upgrade
  var ROD_GROWTH = 1.75;     // each rod level costs this many times more
  var ROD_SPEED = 1.14;      // bite speed for each rod level
  var ROD_VALUE = 1.06;      // catch value for each rod level
  var BAIT_BASE = 30;
  var BAIT_GROWTH = 1.8;
  var BAIT_VALUE = 1.20;     // catch value for each bait level
  var BAIT_LUCK = 0.10;      // rare fish chance for each bait level
  var BOAT_BASE = 120;       // first boat (Rowboat)
  var BOAT_GROWTH = 2.1;
  var BOAT_SPEED = 1.14;     // bite speed for each boat level
  var BOAT_VALUE = 1.30;     // boat catch value for each boat level
  var BOAT_LUCK = 0.12;      // rare fish chance for each boat level
  var HAND_SPEED = 0.16;     // dock bite speed for each Dock Hand level
  var HAND_VALUE = 0.06;     // dock catch value for each Dock Hand level
  var GUIDE_SPEED = 0.16;    // boat bite speed for each Fishing Guide level
  var GUIDE_VALUE = 0.08;    // boat catch value for each Fishing Guide level
  var DUCK_LUCK = 0.14;      // rare fish chance for each Lucky Duck level
  var DUCK_VALUE = 0.10;     // catch value for each Lucky Duck level
  var AUTO_DOCK = 0.9;       // seconds a helper takes to reel a ready dock bite
  var AUTO_BOAT = 1.0;       // seconds a helper takes to reel a ready boat bite
  var SEASON_NEED = 60;      // fish caught in a season before a fresh season can start
  var SEASON_VALUE = 1.30;   // catch value for each season star
  var SEASON_SPEED = 1.12;   // bite speed for each season star
  var SEASON_LUCK = 0.10;    // rare fish chance for each season star
  var GIFT_SECONDS = 240;    // daily gift is worth 4 minutes of expected catch value

  // Rarity sets the label, the extra time a fish takes to bite (time) and whether luck helps it appear.
  var RARITY = {
    junk: { label: "Odds and ends", time: 0.6, lucky: false, color: "#536070" },
    common: { label: "Common", time: 1.0, lucky: false, color: "#4c7430" },
    uncommon: { label: "Uncommon", time: 1.35, lucky: true, color: "#2f6694" },
    rare: { label: "Rare", time: 1.9, lucky: true, color: "#b07413" },
    epic: { label: "Epic", time: 2.8, lucky: true, color: "#c9562a" }
  };

  // 13 original catch types. value = base coins, weight = chance before luck,
  // time = bite time multiplier (rare fish take longer), need = fish caught this season,
  // boatOnly = only the boat can reach it.
  var FISH = [
    { id: "boot", name: "Old Boot", rarity: "junk", value: 4, weight: 7, need: 0, boatOnly: false, size: "Size 11", blurb: "Still warm. Somewhere, a duck goes barefoot." },
    { id: "bluegill", name: "Bluegill", rarity: "common", value: 7, weight: 30, need: 0, boatOnly: false, size: "7 in", blurb: "Small, round and extremely pleased with itself." },
    { id: "perch", name: "Yellow Perch", rarity: "common", value: 11, weight: 24, need: 0, boatOnly: false, size: "9 in", blurb: "Wears its stripes like a tiny referee." },
    { id: "crappie", name: "Speckled Crappie", rarity: "common", value: 16, weight: 18, need: 3, boatOnly: false, size: "10 in", blurb: "The name is real. The fish is shy about it." },
    { id: "bass", name: "Largemouth Bass", rarity: "uncommon", value: 30, weight: 14, need: 6, boatOnly: false, size: "15 in", blurb: "Mostly mouth. Some fish." },
    { id: "catfish", name: "Whiskered Catfish", rarity: "uncommon", value: 42, weight: 10, need: 10, boatOnly: false, size: "18 in", blurb: "Has a mustache older than the dock." },
    { id: "walleye", name: "Walleye", rarity: "uncommon", value: 65, weight: 8, need: 16, boatOnly: false, size: "20 in", blurb: "Stays up late. Sees very well in the dark." },
    { id: "trout", name: "Spotted Trout", rarity: "rare", value: 110, weight: 5.5, need: 24, boatOnly: false, size: "17 in", blurb: "Count the spots. Nobody has finished yet." },
    { id: "pike", name: "Northern Pike", rarity: "rare", value: 170, weight: 3.8, need: 34, boatOnly: false, size: "28 in", blurb: "All teeth and bad intentions." },
    { id: "turtle", name: "Snapping Turtle", rarity: "rare", value: 260, weight: 2.6, need: 44, boatOnly: false, size: "14 in shell", blurb: "Not a fish. Do not tell it that." },
    { id: "muskie", name: "Muskellunge", rarity: "rare", value: 380, weight: 1.9, need: 56, boatOnly: false, size: "40 in", blurb: "The fish locals call the big one." },
    { id: "sturgeon", name: "Lake Sturgeon", rarity: "epic", value: 700, weight: 1.0, need: 75, boatOnly: true, size: "5 ft", blurb: "Older than the lake. Looks it." },
    { id: "goldie", name: "Goldie the Lake Legend", rarity: "epic", value: 1500, weight: 0.5, need: 85, boatOnly: true, size: "3 ft of pure gold", blurb: "A golden carp the whole lake tells stories about." }
  ];
  var FISH_BY_ID = {};
  FISH.forEach(function (f) { FISH_BY_ID[f.id] = f; });

  // Boat names by boat level. Level 0 means no boat yet.
  var BOAT_NAMES = ["No boat yet", "Rowboat", "Skiff", "Pontoon", "Cabin Cruiser", "Lake Liner", "Floating Lodge"];
  var BOAT_MAX = BOAT_NAMES.length - 1;
  var ROD_MAX = 25;
  var BAIT_MAX = 25;

  // Helpers. Each one reels bites on its own spot after a short moment and adds a small bonus per level.
  var HELPERS = [
    { id: "hand", name: "Big Marv", role: "Dock Hand", base: 80, growth: 2.2, max: 12, needsBoat: 0,
      desc: "Reels in dock bites on his own. Each level: dock bites 16% faster and dock fish are worth 6% more." },
    { id: "guide", name: "Guide Wren", role: "Fishing Guide", base: 260, growth: 2.2, max: 12, needsBoat: 1,
      desc: "Reels in boat bites on her own. Each level: boat bites 16% faster and boat fish are worth 8% more." },
    { id: "duck", name: "Sir Quacksalot", role: "Lucky Duck", base: 500, growth: 2.4, max: 8, needsBoat: 0,
      desc: "Swims along for snacks. Each level: rare fish are 14% more likely and every fish is worth 10% more." }
  ];
  var HELPER_BY_ID = {};
  HELPERS.forEach(function (h) { HELPER_BY_ID[h.id] = h; });

  // Lake map hotspots. Each one unlocks by progress and adds a lasting bonus for the rest of the season.
  var HOTSPOTS = [
    { id: "dock", name: "Loonbottom Dock", req: null, reqText: "Your home dock", bonus: {}, desc: "No bonus. A fine place to start.",
      blurb: "The boards creak in a friendly way. The loons approve." },
    { id: "lily", name: "Lily Pad Cove", req: { type: "seasonCaught", n: 12 }, reqText: "Catch 12 fish in one season", bonus: { value: 0.15 }, desc: "+15% catch value.",
      blurb: "Frogs run the place. They accept flies as rent." },
    { id: "dam", name: "Busy Beaver Dam", req: { type: "boat", n: 2 }, reqText: "Own a Skiff (boat level 2)", bonus: { speed: 0.12 }, desc: "+12% bite speed.",
      blurb: "The beavers charge rent in logs. The fish do not seem to mind." },
    { id: "wreck", name: "The Sunken Rowboat", req: { type: "seasonCaught", n: 40 }, reqText: "Catch 40 fish in one season", bonus: { luck: 0.25, value: 0.10 }, desc: "+25% rare fish chance and +10% catch value.",
      blurb: "Someone left in a hurry. The fish moved in and redecorated." },
    { id: "starlight", name: "Starlight Point", req: { type: "totalCaught", n: 120 }, reqText: "Catch 120 fish in total", bonus: { luck: 0.15, value: 0.25 }, desc: "+25% catch value and +15% rare fish chance.",
      blurb: "Best view on the lake after dark. Bring a thermos." },
    { id: "turtle", name: "Turtle Island", req: { type: "stars", n: 1 }, reqText: "Start a fresh season", bonus: { speed: 0.20, value: 0.20 }, desc: "+20% bite speed and +20% catch value.",
      blurb: "The turtles here have seen a season or two. They approve of fresh starts." }
  ];
  var HOTSPOT_BY_ID = {};
  HOTSPOTS.forEach(function (h) { HOTSPOT_BY_ID[h.id] = h; });

  // Goals. Each one pays coins once and stays claimed.
  var GOALS = [
    { id: "first_catch", title: "First bite", desc: "Reel in your first fish.", reward: 30, need: 1, get: function (s) { return s.totalCaught; } },
    { id: "first_sell", title: "Sold!", desc: "Sell a full cooler.", reward: 40, need: 1, get: function (s) { return s.sells; } },
    { id: "ten_fish", title: "Ten in the cooler", desc: "Catch 10 fish in total.", reward: 80, need: 10, get: function (s) { return s.totalCaught; } },
    { id: "rod3", title: "A sturdier rod", desc: "Upgrade your rod to level 3.", reward: 120, need: 3, get: function (s) { return s.rod; } },
    { id: "first_boat", title: "Cast off", desc: "Buy your first boat.", reward: 200, need: 1, get: function (s) { return s.boat; } },
    { id: "first_helper", title: "Extra hands", desc: "Hire your first helper.", reward: 150, need: 1, get: function (s) { return s.helpers.hand + s.helpers.guide + s.helpers.duck; } },
    { id: "hotspot_lily", title: "Off the dock", desc: "Unlock Lily Pad Cove.", reward: 250, need: 1, get: function (s) { return s.hotspots.indexOf("lily") !== -1 ? 1 : 0; } },
    { id: "three_hotspots", title: "Lake explorer", desc: "Unlock 3 hotspots.", reward: 500, need: 3, get: function (s) { return s.hotspots.length; } },
    { id: "earned_5000", title: "Pocket change", desc: "Earn 5,000 coins from selling fish.", reward: 400, need: 5000, get: function (s) { return s.totalEarned; } },
    { id: "first_season", title: "Fresh start", desc: "Start a fresh season.", reward: 1000, need: 1, get: function (s) { return s.stars; } },
    { id: "caught_200", title: "Lake regular", desc: "Catch 200 fish in total.", reward: 2500, need: 200, get: function (s) { return s.totalCaught; } },
    { id: "catch_goldie", title: "The legend", desc: "Catch Goldie, the golden carp.", reward: 5000, need: 1, get: function (s) { return s.caughtById.goldie || 0; } }
  ];

  var state = null;
  var runtime = null;
  var events = [];
  var loadInfo = null;

  function rand() { return Math.random(); }
  function now() { return Date.now(); }
  function nowSec() { return Date.now() / 1000; }
  function emit(e) { events.push(e); }
  function takeEvents() { var out = events; events = []; return out; }

  function fmt(n) {
    n = Math.floor(Number(n) || 0);
    if (n < 0) return "-" + fmt(-n);
    if (n < 10000) return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    var units = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc", "Ud", "Dd"];
    var i = -1, v = n;
    while (v >= 1000 && i < units.length - 1) { v /= 1000; i++; }
    var out = v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
    return out + " " + units[i];
  }

  function todayStr() {
    var d = new Date();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    return d.getFullYear() + "-" + (m.length < 2 ? "0" + m : m) + "-" + (day.length < 2 ? "0" + day : day);
  }

  // ---- Fresh state ----

  function freshState() {
    return {
      v: SAVE_VERSION,
      coins: START_COINS,
      rod: 1,
      bait: 1,
      boat: 0,
      helpers: { hand: 0, guide: 0, duck: 0 },
      hotspots: ["dock"],
      cooler: { fish: {}, coins: 0 },
      stars: 0,
      seasonCaught: 0,
      seasonSold: 0,
      totalCaught: 0,
      totalSold: 0,
      totalEarned: 0,
      sells: 0,
      caughtById: {},
      goalsClaimed: [],
      giftDay: "",
      sound: true,
      seenHelp: false,
      pendingOffline: null,
      lastSeen: now()
    };
  }

  function fixState(raw) {
    var s = freshState();
    if (!raw || typeof raw !== "object") return s;
    function num(v, lo, hi) { v = Number(v); if (!isFinite(v)) return lo; return Math.max(lo, Math.min(hi, Math.floor(v))); }
    s.coins = Math.max(0, Number(raw.coins) || 0);
    s.rod = num(raw.rod, 1, ROD_MAX);
    s.bait = num(raw.bait, 1, BAIT_MAX);
    s.boat = num(raw.boat, 0, BOAT_MAX);
    if (raw.helpers && typeof raw.helpers === "object") {
      HELPERS.forEach(function (h) { s.helpers[h.id] = num(raw.helpers[h.id], 0, h.max); });
    }
    if (Array.isArray(raw.hotspots)) {
      s.hotspots = ["dock"];
      HOTSPOTS.forEach(function (h) {
        if (h.id !== "dock" && raw.hotspots.indexOf(h.id) !== -1) s.hotspots.push(h.id);
      });
    }
    if (raw.cooler && typeof raw.cooler === "object") {
      var fish = raw.cooler.fish && typeof raw.cooler.fish === "object" ? raw.cooler.fish : {};
      var total = 0;
      FISH.forEach(function (f) {
        var n = num(fish[f.id], 0, 1e12);
        if (n > 0) { s.cooler.fish[f.id] = n; total += n; }
      });
      s.cooler.coins = total > 0 ? Math.max(0, Number(raw.cooler.coins) || 0) : 0;
    }
    s.stars = num(raw.stars, 0, 999);
    s.seasonCaught = num(raw.seasonCaught, 0, 1e15);
    s.seasonSold = num(raw.seasonSold, 0, 1e15);
    s.totalCaught = num(raw.totalCaught, 0, 1e15);
    s.totalSold = num(raw.totalSold, 0, 1e15);
    s.totalEarned = Math.max(0, Number(raw.totalEarned) || 0);
    s.sells = num(raw.sells, 0, 1e15);
    if (raw.caughtById && typeof raw.caughtById === "object") {
      FISH.forEach(function (f) { s.caughtById[f.id] = num(raw.caughtById[f.id], 0, 1e15); });
    }
    if (Array.isArray(raw.goalsClaimed)) {
      GOALS.forEach(function (g) { if (raw.goalsClaimed.indexOf(g.id) !== -1) s.goalsClaimed.push(g.id); });
    }
    s.giftDay = typeof raw.giftDay === "string" ? raw.giftDay : "";
    s.sound = raw.sound !== false;
    s.seenHelp = raw.seenHelp === true;
    if (raw.pendingOffline && typeof raw.pendingOffline === "object" && Array.isArray(raw.pendingOffline.got)) {
      s.pendingOffline = raw.pendingOffline;
    }
    s.lastSeen = Number(raw.lastSeen) || now();
    return s;
  }

  // ---- Bonuses ----

  function hasHotspot(id) { return state.hotspots.indexOf(id) !== -1; }
  function hotspotBonus(key) {
    var sum = 0;
    HOTSPOTS.forEach(function (h) { if (h.bonus[key] && hasHotspot(h.id)) sum += h.bonus[key]; });
    return sum;
  }

  function luckMult() {
    return BAIT_LUCK * (state.bait - 1) + BOAT_LUCK * Math.max(0, state.boat - 1) + DUCK_LUCK * state.helpers.duck +
      hotspotBonus("luck") + SEASON_LUCK * state.stars;
  }

  function interval(spot) {
    var speed = Math.pow(ROD_SPEED, state.rod - 1) * (1 + hotspotBonus("speed")) * Math.pow(SEASON_SPEED, state.stars);
    if (spot === "boat") speed *= Math.pow(BOAT_SPEED, Math.max(0, state.boat - 1)) * (1 + GUIDE_SPEED * state.helpers.guide);
    else speed *= 1 + HAND_SPEED * state.helpers.hand;
    return (spot === "boat" ? BOAT_INTERVAL : DOCK_INTERVAL) / speed;
  }

  function valueMult(spot) {
    var m = Math.pow(BAIT_VALUE, state.bait - 1) * Math.pow(ROD_VALUE, state.rod - 1) *
      (1 + DUCK_VALUE * state.helpers.duck) * (1 + hotspotBonus("value")) * Math.pow(SEASON_VALUE, state.stars);
    if (spot === "boat") m *= Math.pow(BOAT_VALUE, Math.max(0, state.boat)) * (1 + GUIDE_VALUE * state.helpers.guide);
    else m *= 1 + HAND_VALUE * state.helpers.hand;
    return m;
  }

  function valueOf(id, spot) {
    var f = FISH_BY_ID[id];
    if (!f) return 0;
    return Math.max(1, Math.round(f.value * valueMult(spot === "boat" ? "boat" : "dock")));
  }

  function seasonsValueBonus() { return Math.pow(SEASON_VALUE, state.stars) - 1; }
  function seasonsSpeedBonus() { return Math.pow(SEASON_SPEED, state.stars) - 1; }

  // ---- Fish pools and picking ----

  function fishUnlocked(f) { return state.seasonCaught >= f.need; }

  function poolFor(spot) {
    var out = [];
    FISH.forEach(function (f) {
      if (!fishUnlocked(f)) return;
      if (spot === "dock" && f.boatOnly) return;
      if (spot === "boat" && f.id === "boot") return;
      out.push(f);
    });
    return out;
  }

  function weightOf(f, luck) {
    return f.weight * (RARITY[f.rarity].lucky ? (1 + luck) : 1);
  }

  function pickFish(spot) {
    var pool = poolFor(spot);
    var luck = luckMult();
    var total = 0;
    var ws = pool.map(function (f) { var w = weightOf(f, luck); total += w; return w; });
    var r = rand() * total;
    for (var i = 0; i < pool.length; i++) {
      r -= ws[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  // ---- Runtime bite clocks ----

  function newSpot() { return { stage: "idle", left: 0, fish: null, readyAt: 0 }; }

  function resetSpot(spot) {
    var rt = runtime[spot];
    rt.stage = "wait";
    rt.left = interval(spot);
    rt.fish = null;
    rt.readyAt = 0;
  }

  function resetRuntime() {
    runtime = { dock: newSpot(), boat: newSpot() };
    if (state) {
      resetSpot("dock");
      if (state.boat >= 1) resetSpot("boat"); else runtime.boat.stage = "idle";
    }
  }

  function helperLevel(spot) { return spot === "boat" ? state.helpers.guide : state.helpers.hand; }
  function autoDelay(spot) { return spot === "boat" ? AUTO_BOAT : AUTO_DOCK; }

  function addCatch(id, spot, quiet, auto) {
    var f = FISH_BY_ID[id];
    if (!f) return 0;
    var v = valueOf(id, spot);
    var wasNew = !(state.caughtById[id] > 0);
    state.cooler.fish[id] = (state.cooler.fish[id] || 0) + 1;
    state.cooler.coins += v;
    state.totalCaught += 1;
    state.seasonCaught += 1;
    state.caughtById[id] = (state.caughtById[id] || 0) + 1;
    if (!quiet) {
      emit({ type: "catch", spot: spot, id: id, value: v, isNew: wasNew, auto: !!auto });
      checkHotspots(false);
    }
    return v;
  }

  // Reel the ready bite on a spot. Returns the fish id, or null when nothing is ready yet.
  function reel(spot, auto) {
    var rt = runtime[spot];
    if (!rt || rt.stage !== "ready" || !rt.fish) return null;
    var id = rt.fish;
    rt.stage = "wait";
    rt.fish = null;
    rt.readyAt = 0;
    rt.left = interval(spot);
    addCatch(id, spot, false, auto);
    return id;
  }

  // Advance the bite clocks by dt seconds.
  function tick(dt) {
    if (!state || !runtime) return;
    dt = Math.max(0, Math.min(0.5, Number(dt) || 0));
    if (dt <= 0) return;
    ["dock", "boat"].forEach(function (spot) {
      var rt = runtime[spot];
      if (spot === "boat" && state.boat < 1) { rt.stage = "idle"; rt.fish = null; return; }
      if (rt.stage === "idle") resetSpot(spot);
      if (rt.stage === "wait") {
        rt.left -= dt;
        if (rt.left <= 0) {
          var f = pickFish(spot);
          rt.fish = f.id;
          var extra = interval(spot) * (RARITY[f.rarity].time - 1);
          if (extra > 0.15) { rt.stage = "dip"; rt.left = extra; }
          else { rt.stage = "ready"; rt.readyAt = nowSec(); emit({ type: "bite", spot: spot, id: f.id }); }
        }
      } else if (rt.stage === "dip") {
        rt.left -= dt;
        if (rt.left <= 0) {
          rt.stage = "ready";
          rt.readyAt = nowSec();
          emit({ type: "bite", spot: spot, id: rt.fish });
        }
      } else if (rt.stage === "ready") {
        if (helperLevel(spot) > 0 && nowSec() - rt.readyAt >= autoDelay(spot)) reel(spot, true);
      }
    });
  }

  // ---- Cooler and coins ----

  function coolerTotal() {
    var n = 0;
    FISH.forEach(function (f) { n += state.cooler.fish[f.id] || 0; });
    return n;
  }

  function coolerValue() { return Math.max(0, Math.floor(state.cooler.coins)); }

  function coolerList() {
    var out = [];
    FISH.forEach(function (f) {
      var n = state.cooler.fish[f.id] || 0;
      if (n > 0) out.push({ id: f.id, n: n });
    });
    out.sort(function (a, b) { return FISH_BY_ID[b.id].value - FISH_BY_ID[a.id].value; });
    return out;
  }

  function sellCatch() {
    var n = coolerTotal();
    var coins = coolerValue();
    if (n <= 0 || coins <= 0) return 0;
    state.cooler = { fish: {}, coins: 0 };
    state.coins += coins;
    state.totalSold += n;
    state.seasonSold += n;
    state.totalEarned += coins;
    state.sells += 1;
    emit({ type: "sell", coins: coins, n: n });
    checkHotspots(false);
    return coins;
  }

  // ---- Upgrades ----

  function rodCost() { return Math.floor(ROD_BASE * Math.pow(ROD_GROWTH, state.rod - 1)); }
  function baitCost() { return Math.floor(BAIT_BASE * Math.pow(BAIT_GROWTH, state.bait - 1)); }
  function boatCost() { return Math.floor(BOAT_BASE * Math.pow(BOAT_GROWTH, state.boat)); }

  function price(n, base, growth, level) { return Math.floor(base * Math.pow(growth, level)); }
  function helperCost(id) { var h = HELPER_BY_ID[id]; return price(0, h.base, h.growth, state.helpers[id] || 0); }
  function helperLocked(id) { var h = HELPER_BY_ID[id]; return state.boat < (h.needsBoat || 0); }
  function helperMaxed(id) { return state.helpers[id] >= HELPER_BY_ID[id].max; }

  function buyRod() {
    if (state.rod >= ROD_MAX) return false;
    var c = rodCost();
    if (state.coins < c) return false;
    state.coins -= c;
    state.rod += 1;
    emit({ type: "upgrade", what: "rod", level: state.rod });
    checkHotspots(false);
    return true;
  }

  function buyBait() {
    if (state.bait >= BAIT_MAX) return false;
    var c = baitCost();
    if (state.coins < c) return false;
    state.coins -= c;
    state.bait += 1;
    emit({ type: "upgrade", what: "bait", level: state.bait });
    return true;
  }

  function buyBoat() {
    if (state.boat >= BOAT_MAX) return false;
    var c = boatCost();
    if (state.coins < c) return false;
    state.coins -= c;
    state.boat += 1;
    if (runtime && runtime.boat.stage === "idle") resetSpot("boat");
    emit({ type: "upgrade", what: "boat", level: state.boat, name: BOAT_NAMES[state.boat] });
    checkHotspots(false);
    return true;
  }

  function hireHelper(id) {
    var h = HELPER_BY_ID[id];
    if (!h || helperLocked(id) || helperMaxed(id)) return false;
    var c = helperCost(id);
    if (state.coins < c) return false;
    state.coins -= c;
    state.helpers[id] += 1;
    emit({ type: "upgrade", what: "helper", id: id, level: state.helpers[id], name: h.role });
    return true;
  }

  // ---- Hotspots ----

  function hotspotProgress(h) {
    if (!h.req) return { have: 1, need: 1, done: true };
    var have = 0;
    if (h.req.type === "seasonCaught") have = state.seasonCaught;
    else if (h.req.type === "boat") have = state.boat;
    else if (h.req.type === "totalCaught") have = state.totalCaught;
    else if (h.req.type === "stars") have = state.stars;
    return { have: have, need: h.req.n, done: have >= h.req.n };
  }

  // Unlock every hotspot whose requirement is met. Emits one event for each new hotspot.
  function checkHotspots(quiet) {
    var opened = [];
    HOTSPOTS.forEach(function (h) {
      if (hasHotspot(h.id)) return;
      if (hotspotProgress(h).done) {
        state.hotspots.push(h.id);
        opened.push(h.id);
        if (!quiet) emit({ type: "hotspot", id: h.id, name: h.name });
      }
    });
    return opened;
  }

  // ---- Fresh season ----

  function canSeason() { return state.seasonCaught >= SEASON_NEED; }
  function seasonNumber() { return state.stars + 1; }

  function startSeason() {
    if (!canSeason()) return false;
    state.stars += 1;
    state.coins = START_COINS;
    state.rod = 1;
    state.bait = 1;
    state.boat = 0;
    state.helpers = { hand: 0, guide: 0, duck: 0 };
    state.hotspots = ["dock"];
    state.cooler = { fish: {}, coins: 0 };
    state.seasonCaught = 0;
    state.seasonSold = 0;
    resetRuntime();
    checkHotspots(false);
    emit({ type: "season", stars: state.stars, season: seasonNumber() });
    return true;
  }

  // ---- Goals ----

  function goalList() {
    return GOALS.map(function (g) {
      var have = g.get(state);
      var claimed = state.goalsClaimed.indexOf(g.id) !== -1;
      return { id: g.id, title: g.title, desc: g.desc, reward: g.reward, have: Math.min(have, g.need), raw: have, need: g.need, claimed: claimed, claimable: !claimed && have >= g.need };
    });
  }

  function claimableCount() {
    var n = 0;
    GOALS.forEach(function (g) {
      if (state.goalsClaimed.indexOf(g.id) === -1 && g.get(state) >= g.need) n++;
    });
    return n;
  }

  function claimGoal(id) {
    var g = null;
    GOALS.forEach(function (x) { if (x.id === id) g = x; });
    if (!g) return 0;
    if (state.goalsClaimed.indexOf(id) !== -1) return 0;
    if (g.get(state) < g.need) return 0;
    state.goalsClaimed.push(id);
    state.coins += g.reward;
    emit({ type: "goal", id: id, title: g.title, reward: g.reward });
    return g.reward;
  }

  // ---- Daily gift ----

  function giftAvailable() { return state.giftDay !== todayStr(); }

  function expectedCoinsPerSec() {
    var total = 0;
    ["dock", "boat"].forEach(function (spot) {
      if (spot === "boat" && state.boat < 1) return;
      var pool = poolFor(spot);
      var luck = luckMult();
      var wsum = 0, tm = 0, val = 0;
      pool.forEach(function (f) {
        var w = weightOf(f, luck);
        wsum += w;
        tm += w * RARITY[f.rarity].time;
        val += w * valueOf(f.id, spot);
      });
      if (wsum <= 0) return;
      total += (val / wsum) / (interval(spot) * (tm / wsum));
    });
    return total;
  }

  function estimatedPerMin() { return expectedCoinsPerSec() * 60; }

  function giftPreview() {
    return Math.max(40, Math.floor(expectedCoinsPerSec() * GIFT_SECONDS));
  }

  function claimGift() {
    if (!giftAvailable()) return null;
    var coins = giftPreview();
    var spot = state.boat >= 1 ? "boat" : "dock";
    var f = pickFish(spot);
    state.giftDay = todayStr();
    state.coins += coins;
    var v = addCatch(f.id, spot, true);
    return { coins: coins, fish: f.id, value: v };
  }

  // ---- Offline catch ----

  // Add the catch for awaySec seconds to the cooler. No time cap. Returns what was added.
  function applyOffline(awaySec) {
    awaySec = Math.floor(Number(awaySec) || 0);
    if (awaySec < 9) return null;
    var before = state.cooler.coins;
    // Work out the catch for every spot first, using the lake as it was when you left.
    var luck = luckMult();
    var spots = ["dock"];
    if (state.boat >= 1) spots.push("boat");
    var adds = [];
    spots.forEach(function (spot) {
      var pool = poolFor(spot);
      var ws = pool.map(function (f) { return weightOf(f, luck); });
      var wsum = 0, tm = 0;
      pool.forEach(function (f, i) { wsum += ws[i]; tm += ws[i] * RARITY[f.rarity].time; });
      if (wsum <= 0) return;
      var avgInt = interval(spot) * (tm / wsum);
      var expTotal = awaySec / avgInt;
      if (expTotal < 0.2) return;
      var total = Math.max(1, Math.round(expTotal));
      var floors = [], sumF = 0, rem = [];
      pool.forEach(function (f, i) {
        var e = expTotal * (ws[i] / wsum);
        var fl = Math.floor(e);
        floors.push(fl);
        sumF += fl;
        rem.push({ i: i, frac: e - fl });
      });
      rem.sort(function (a, b) { return b.frac - a.frac; });
      var extra = total - sumF;
      for (var k = 0; extra > 0; k++, extra--) floors[rem[k % rem.length].i] += 1;
      pool.forEach(function (f, i) {
        if (floors[i] > 0) adds.push({ spot: spot, id: f.id, n: floors[i], v: valueOf(f.id, spot) });
      });
    });
    if (!adds.length) return null;
    var merged = {};
    adds.forEach(function (a) {
      state.cooler.fish[a.id] = (state.cooler.fish[a.id] || 0) + a.n;
      state.cooler.coins += a.n * a.v;
      state.totalCaught += a.n;
      state.seasonCaught += a.n;
      state.caughtById[a.id] = (state.caughtById[a.id] || 0) + a.n;
      merged[a.id] = (merged[a.id] || 0) + a.n;
    });
    var got = Object.keys(merged).map(function (id) { return { id: id, n: merged[id] }; });
    got.sort(function (a, b) { return FISH_BY_ID[b.id].value - FISH_BY_ID[a.id].value; });
    var coins = state.cooler.coins - before;
    state.pendingOffline = { sec: awaySec, got: got, coins: Math.max(0, Math.floor(coins)) };
    checkHotspots(true);
    return state.pendingOffline;
  }

  function takeOffline() {
    var p = state.pendingOffline;
    state.pendingOffline = null;
    return p;
  }

  // ---- Save and load ----

  function save() {
    if (!state) return;
    state.lastSeen = now();
    try { root.localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* private mode or full storage: the game keeps running */ }
  }

  function load(rawAwaySec) {
    var raw = null;
    try { raw = JSON.parse(root.localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { raw = null; }
    var hadSave = !!raw;
    state = fixState(raw);
    events = [];
    resetRuntime();
    var offline = null;
    if (hadSave) {
      var away = typeof rawAwaySec === "number" ? rawAwaySec : (now() - state.lastSeen) / 1000;
      if (away > 8) offline = applyOffline(away);
    }
    checkHotspots(true);
    save();
    loadInfo = { offline: offline, firstOpen: !hadSave };
    return loadInfo;
  }

  root.LakeCore = {
    SAVE_KEY: SAVE_KEY,
    START_COINS: START_COINS,
    DOCK_INTERVAL: DOCK_INTERVAL,
    BOAT_INTERVAL: BOAT_INTERVAL,
    RARITY: RARITY,
    FISH: FISH,
    FISH_BY_ID: FISH_BY_ID,
    BOAT_NAMES: BOAT_NAMES,
    BOAT_MAX: BOAT_MAX,
    ROD_MAX: ROD_MAX,
    BAIT_MAX: BAIT_MAX,
    HELPERS: HELPERS,
    HELPER_BY_ID: HELPER_BY_ID,
    HOTSPOTS: HOTSPOTS,
    HOTSPOT_BY_ID: HOTSPOT_BY_ID,
    GOALS: GOALS,
    SEASON_NEED: SEASON_NEED,
    GIFT_SECONDS: GIFT_SECONDS,
    fmt: fmt,
    get state() { return state; },
    get runtime() { return runtime; },
    get loadInfo() { return loadInfo; },
    takeEvents: takeEvents,
    load: load,
    save: save,
    freshState: freshState,
    fixState: fixState,
    hasHotspot: hasHotspot,
    hotspotBonus: hotspotBonus,
    luckMult: luckMult,
    interval: interval,
    valueMult: valueMult,
    valueOf: valueOf,
    fishUnlocked: fishUnlocked,
    poolFor: poolFor,
    pickFish: pickFish,
    tick: tick,
    reel: reel,
    addCatch: addCatch,
    resetRuntime: resetRuntime,
    coolerTotal: coolerTotal,
    coolerValue: coolerValue,
    coolerList: coolerList,
    sellCatch: sellCatch,
    rodCost: rodCost,
    baitCost: baitCost,
    boatCost: boatCost,
    helperCost: helperCost,
    helperLocked: helperLocked,
    helperMaxed: helperMaxed,
    buyRod: buyRod,
    buyBait: buyBait,
    buyBoat: buyBoat,
    hireHelper: hireHelper,
    hotspotProgress: hotspotProgress,
    checkHotspots: checkHotspots,
    canSeason: canSeason,
    seasonNumber: seasonNumber,
    startSeason: startSeason,
    seasonsValueBonus: seasonsValueBonus,
    seasonsSpeedBonus: seasonsSpeedBonus,
    goalList: goalList,
    claimableCount: claimableCount,
    claimGoal: claimGoal,
    giftAvailable: giftAvailable,
    giftPreview: giftPreview,
    claimGift: claimGift,
    todayStr: todayStr,
    expectedCoinsPerSec: expectedCoinsPerSec,
    estimatedPerMin: estimatedPerMin,
    applyOffline: applyOffline,
    takeOffline: takeOffline
  };
})(typeof window !== "undefined" ? window : globalThis);
