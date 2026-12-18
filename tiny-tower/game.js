/* Tiny Tower — core rules, balance, lift, visitors, goals and save.
   No DOM code here. The screen lives in game-ui.js and the artwork in art.js. */
(function (root) {
  "use strict";

  var SAVE_KEY = "tinyTowerSave_v1";
  var SAVE_VERSION = 1;
  var START_COINS = 60;

  var LEVEL_INCOME = 1.34;   // coins per minute multiplier for each shop level
  var LEVEL_COST = 1.9;      // upgrade cost multiplier for each shop level
  var FLOOR_BASE = 40;       // first floor cost
  var FLOOR_GROWTH = 1.78;   // each floor costs this many times more
  var HIRE_BASE = 120;       // first paid resident
  var HIRE_GROWTH = 2.2;
  var LIFT_BASE = 300;       // first lift motor upgrade
  var LIFT_GROWTH = 2.4;
  var BASE_LIFT_SPEED = 1.5; // floors per second before upgrades and traits
  var VISITOR_STAY_MS = 80000;
  var VISITOR_GAP_MIN = 150; // seconds
  var VISITOR_GAP_SPAN = 150;
  var GIFT_INCOME_SECONDS = 300; // daily gift is worth 5 minutes of tower income

  // 16 original shops. inc = base coins per minute, cap = base stock slots,
  // itemSec = seconds one stock item lasts, unlock = floors needed before it can open.
  var SHOPS = [
    { id: "bait", name: "Bait Shop", sign: "BAIT", tagline: "Worms and wiggly things.", inc: 8, cap: 5, itemSec: 55, unlock: 0, costMul: 1, wall: "#cfe3d6", trim: "#2f6694", win: "#eef8f4", ink: "#172b45" },
    { id: "pie", name: "Pie Stand", sign: "PIE", tagline: "Warm pie, happy heart.", inc: 10, cap: 5, itemSec: 55, unlock: 0, costMul: 1.15, wall: "#f7d9b8", trim: "#c9562a", win: "#fff3e2", ink: "#172b45" },
    { id: "barber", name: "Barber", sign: "BARBER", tagline: "Snip snip, looking sharp.", inc: 12, cap: 5, itemSec: 50, unlock: 0, costMul: 1.25, wall: "#e9e2f2", trim: "#3d4b8c", win: "#f7f3ff", ink: "#172b45" },
    { id: "hardware", name: "Hardware Store", sign: "HARDWARE", tagline: "Bolts, buckets and good advice.", inc: 15, cap: 5, itemSec: 55, unlock: 1, costMul: 1.35, wall: "#f3e2b8", trim: "#8e3417", win: "#fff6dd", ink: "#172b45" },
    { id: "diner", name: "Diner", sign: "DINER", tagline: "Short stacks and bottomless coffee.", inc: 18, cap: 6, itemSec: 55, unlock: 2, costMul: 1.5, wall: "#cde3f0", trim: "#c9562a", win: "#f0f9ff", ink: "#172b45" },
    { id: "arcade", name: "Arcade", sign: "ARCADE", tagline: "Just one more token.", inc: 22, cap: 6, itemSec: 50, unlock: 3, costMul: 1.6, wall: "#d9d0f5", trim: "#b07413", win: "#f4efff", ink: "#172b45" },
    { id: "bookstore", name: "Bookstore", sign: "BOOKS", tagline: "Dog-eared pages and tall tales.", inc: 26, cap: 6, itemSec: 55, unlock: 4, costMul: 1.7, wall: "#e6dcc8", trim: "#4c7430", win: "#fbf5e6", ink: "#172b45" },
    { id: "flower", name: "Flower Shop", sign: "FLOWERS", tagline: "Petals and cheerful sprouts.", inc: 30, cap: 6, itemSec: 50, unlock: 5, costMul: 1.8, wall: "#f8d7dd", trim: "#4c7430", win: "#fff2f4", ink: "#172b45" },
    { id: "icecream", name: "Ice Cream Cart", sign: "ICE CREAM", tagline: "Sprinkles ahoy.", inc: 35, cap: 6, itemSec: 48, unlock: 6, costMul: 1.9, wall: "#fde8c4", trim: "#c9562a", win: "#fff8ea", ink: "#172b45" },
    { id: "toys", name: "Toy Store", sign: "TOYS", tagline: "Tiny treasures, big grins.", inc: 40, cap: 7, itemSec: 50, unlock: 7, costMul: 2.0, wall: "#cbe7e4", trim: "#b07413", win: "#effbf8", ink: "#172b45" },
    { id: "music", name: "Music Shop", sign: "MUSIC", tagline: "Vinyl, ukes and tubas.", inc: 46, cap: 7, itemSec: 48, unlock: 8, costMul: 2.1, wall: "#d7dcf2", trim: "#8e3417", win: "#f3f5ff", ink: "#172b45" },
    { id: "tea", name: "Tea Room", sign: "TEA", tagline: "Kettle, calm and a tiny biscuit.", inc: 52, cap: 7, itemSec: 46, unlock: 9, costMul: 2.2, wall: "#d9ead0", trim: "#4c7430", win: "#f4fbf0", ink: "#172b45" },
    { id: "bikes", name: "Bike Shop", sign: "BIKES", tagline: "Spokes, bells and muddy boots.", inc: 60, cap: 7, itemSec: 46, unlock: 10, costMul: 2.3, wall: "#f6d5c2", trim: "#2f6694", win: "#fff4ec", ink: "#172b45" },
    { id: "pets", name: "Pet Shop", sign: "PETS", tagline: "Wag, purr, repeat.", inc: 68, cap: 8, itemSec: 45, unlock: 11, costMul: 2.4, wall: "#f3e4c2", trim: "#2f6694", win: "#fff8e8", ink: "#172b45" },
    { id: "candles", name: "Candle Shop", sign: "CANDLES", tagline: "Wick and glow. Smells like Sunday.", inc: 78, cap: 8, itemSec: 44, unlock: 12, costMul: 2.5, wall: "#f6e3b4", trim: "#c9562a", win: "#fff7da", ink: "#172b45" },
    { id: "stars", name: "Rooftop Observatory", sign: "STARS", tagline: "Stars, snacks and slow evenings.", inc: 90, cap: 8, itemSec: 42, unlock: 14, costMul: 2.7, wall: "#2f3f66", trim: "#f2b632", win: "#172b45", ink: "#fffaf0" }
  ];
  var SHOP_BY_ID = {};
  SHOPS.forEach(function (s) { SHOP_BY_ID[s.id] = s; });

  // Simple funny traits. Each one gives a small bonus. Rare traits come from the ticket booth.
  var TRAITS = {
    fastHands: { name: "Fast Hands", desc: "Trips to restock this shop are 20% quicker.", rare: false },
    coinNose: { name: "Coin Nose", desc: "This shop earns 10% more coins.", rare: false },
    liftPal: { name: "Lift Pal", desc: "Brightens the lift: every ride is 10% faster.", rare: false },
    snackStash: { name: "Snack Stash", desc: "This shop's stock lasts 20% longer.", rare: false },
    sunnySide: { name: "Sunny Side", desc: "Every shop in the tower earns 4% more coins.", rare: false },
    tourGuide: { name: "Tour Guide", desc: "Visitors drop by 20% sooner.", rare: false },
    mayor: { name: "Mayor's Touch", desc: "Every shop in the tower earns 8% more coins.", rare: true },
    captain: { name: "Lift Captain", desc: "Every lift ride is 20% faster.", rare: true },
    fern: { name: "Secret Recipe", desc: "This shop earns 30% more coins and its restocks ride 25% quicker.", rare: true },
    prof: { name: "Night Class", desc: "Every shop earns 6% more coins and visitors drop by 25% sooner.", rare: true }
  };
  var NORMAL_TRAITS = ["fastHands", "coinNose", "liftPal", "snackStash", "sunnySide", "tourGuide"];

  // Rare residents bought with tickets. One of each.
  var RARE = [
    { id: "mayor", name: "Mayor Butterworth", trait: "mayor", cost: 3, look: { skin: 1, hair: 4, style: 0, acc: 5, shirt: 0 } },
    { id: "captain", name: "Captain Lou", trait: "captain", cost: 3, look: { skin: 2, hair: 5, style: 0, acc: 6, shirt: 6 } },
    { id: "fern", name: "Aunt Fern", trait: "fern", cost: 4, look: { skin: 4, hair: 6, style: 1, acc: 1, shirt: 2 } },
    { id: "prof", name: "Professor Pickles", trait: "prof", cost: 5, look: { skin: 0, hair: 4, style: 3, acc: 1, shirt: 4 } }
  ];

  // Decorations bought with tickets. Each one adds +4% coins to every shop.
  var DECOR = [
    { id: "pine", name: "Potted Pine", cost: 1, desc: "+4% coins from every shop." },
    { id: "lights", name: "String Lights", cost: 2, desc: "+4% coins from every shop." },
    { id: "flag", name: "Town Flag", cost: 2, desc: "+4% coins from every shop." },
    { id: "bell", name: "Brass Bell", cost: 3, desc: "+4% coins from every shop." },
    { id: "painting", name: "Lake Painting", cost: 4, desc: "+4% coins from every shop." },
    { id: "otter", name: "Golden Otter", cost: 5, desc: "+4% coins from every shop." }
  ];

  var VISITORS = [
    { id: "pelican", name: "Percy the Pelican", line: "Flew in from the lake. Says your tower has the best snacks on Main Street." },
    { id: "tourist", name: "A Lost Tourist", line: "Came for the pie. Stayed for the view. Left a thank-you ticket." },
    { id: "judge", name: "The Pie Judge", line: "Here to check the crust. Strict, but fair. The ticket is your score." },
    { id: "mail", name: "Mae the Mail Carrier", line: "Special delivery for the tower: one shiny ticket and a tip." },
    { id: "duck", name: "A Dapper Duck", line: "Paid in bread crumbs. Left a ticket anyway. Very polite." }
  ];

  var GOALS = [
    { id: "first_floor", title: "First floor", desc: "Build your first floor.", stat: "floorsBuilt", need: 1, tickets: 1 },
    { id: "first_restock", title: "Lift off", desc: "Restock a shop with the lift.", stat: "restocks", need: 1, tickets: 1 },
    { id: "three_floors", title: "Going up", desc: "Build 3 floors.", stat: "floorsBuilt", need: 3, tickets: 2 },
    { id: "first_hire", title: "Good neighbors", desc: "Hire a resident with coins.", stat: "hired", need: 1, tickets: 1 },
    { id: "upgrade_3", title: "Handy upgrade", desc: "Upgrade a shop to level 3.", stat: "maxShopLevel", need: 3, tickets: 2 },
    { id: "five_restocks", title: "Busy lift", desc: "Restock shops 8 times.", stat: "restocks", need: 8, tickets: 2 },
    { id: "visitor_1", title: "Company", desc: "Meet a visitor at the door.", stat: "visitors", need: 1, tickets: 2 },
    { id: "earned_5000", title: "Small fortune", desc: "Earn 5,000 coins in total.", stat: "coinsEarned", need: 5000, tickets: 2 },
    { id: "six_floors", title: "Skyline", desc: "Build 6 floors.", stat: "floorsBuilt", need: 6, tickets: 3 },
    { id: "ten_floors", title: "Tall tale", desc: "Build 10 floors.", stat: "floorsBuilt", need: 10, tickets: 4 },
    { id: "earned_100000", title: "Coin collector", desc: "Earn 100,000 coins in total.", stat: "coinsEarned", need: 100000, tickets: 4 },
    { id: "decor_3", title: "Interior decorator", desc: "Place 3 decorations.", stat: "decorations", need: 3, tickets: 4 },
    { id: "fifteen_floors", title: "Top of the town", desc: "Build 15 floors.", stat: "floorsBuilt", need: 15, tickets: 5 }
  ];

  var FIRST_NAMES = ["Mabel", "Otis", "Gus", "Winnie", "Clementine", "Hubert", "Pearl", "Roscoe", "Edna", "Milo", "Fern", "Harold", "Tilly", "Oscar", "June", "Silas", "Bea", "Dewey", "Hazel", "Rufus", "Opal", "Chester", "Dottie", "Alvin", "Greta", "Ira", "Lula", "Mortimer", "Nell", "Pete", "Sadie", "Vernon", "Wanda", "Emmett", "Hattie", "Cliff", "Josie", "Barnaby", "Loretta", "Walt", "Pippa", "Ezra", "Myrtle", "Grady", "Coral", "Ned"];
  var LAST_NAMES = ["Twizzle", "Pumpernickel", "Marzipan", "Bumble", "Fizz", "Pockets", "Wobble", "Noodle", "Sprout", "Button", "Pickles", "Snooze", "Muddle", "Honeydale", "Crumble", "Marbles", "Tumble", "Pudding", "Gadget", "Whistle", "Biscuit", "Cobble", "Dumpling", "Fandango", "Giggles", "Hubbub", "Jellybean", "Kettle", "Lollipop", "Mitten", "Nugget", "Oatmeal", "Pebble", "Quibble", "Rumble", "Sprocket", "Tater", "Velvet", "Waffle", "Yodel", "Zipper", "Acorn", "Barley", "Cobbler"];
  var SKINS = ["#f6d0b1", "#eebd95", "#d79c6c", "#b07a4f", "#8a5a3a", "#f9dfc9"];
  var HAIRS = ["#2b2430", "#5b3a29", "#a05a2c", "#d9a441", "#b8b8c4", "#c9562a", "#ece6da"];
  var SHIRTS = ["#c9562a", "#4b8cc4", "#6f9a4a", "#f2b632", "#7a5aa6", "#e08aa8", "#2f6694", "#b07413"];

  var state = null;
  var events = [];
  var rngSeed = 1;

  function rand() { return Math.random(); }
  function randi(n) { return Math.floor(rand() * n); }
  function pick(arr) { return arr[randi(arr.length)]; }
  function now() { return Date.now(); }
  function emit(e) { events.push(e); }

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

  function pad2(n) { return n < 10 ? "0" + n : String(n); }

  function fmtDur(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + "h " + m + "m";
    if (m > 0) return m + "m " + s + "s";
    return s + "s";
  }

  function fmtClock(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + pad2(s);
  }

  function todayStr(t) {
    var d = new Date(t || now());
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function newState() {
    var t = now();
    return {
      v: SAVE_VERSION,
      coins: START_COINS,
      tickets: 0,
      liftLevel: 0,
      nextId: 1,
      floors: [],
      residents: [],
      decor: [],
      rareHired: [],
      goalsClaimed: {},
      stats: { floorsBuilt: 0, upgrades: 0, restocks: 0, hired: 0, residents: 0, visitors: 0, coinsEarned: 0, ticketsEarned: 0, decorations: 0, gifts: 0, maxShopLevel: 1 },
      offers: null,
      lift: { pos: 1, target: 1, carryingId: null, tasks: [] },
      visitor: null,
      nextVisitorAt: t + 75000,
      offlinePile: null,
      lastGiftDay: "",
      helpSeen: false,
      lastSeen: t
    };
  }

  function findShop(uid) {
    if (!state) return null;
    for (var i = 0; i < state.floors.length; i++) if (state.floors[i].uid === uid) return state.floors[i];
    return null;
  }
  function floorOf(shop) {
    for (var i = 0; i < state.floors.length; i++) if (state.floors[i].uid === shop.uid) return i + 1;
    return 1;
  }
  function findResident(id) {
    if (!state) return null;
    for (var i = 0; i < state.residents.length; i++) if (state.residents[i].id === id) return state.residents[i];
    return null;
  }

  // ---- Balance helpers ----

  function buildCost() {
    var n = state.floors.length + 1;
    return Math.ceil(FLOOR_BASE * Math.pow(FLOOR_GROWTH, n - 1));
  }
  function hireCost() {
    return Math.ceil(HIRE_BASE * Math.pow(HIRE_GROWTH, state.stats.hired || 0));
  }
  function liftUpgradeCost() {
    return Math.ceil(LIFT_BASE * Math.pow(LIFT_GROWTH, state.liftLevel || 0));
  }
  function upgradeCost(shop) {
    var type = SHOP_BY_ID[shop.type];
    return Math.ceil(30 * type.costMul * Math.pow(LEVEL_COST, shop.level - 1));
  }

  function liftSpeedMul() {
    var m = 1 + 0.15 * (state.liftLevel || 0);
    state.residents.forEach(function (r) {
      if (r.trait === "liftPal") m *= 1.10;
      if (r.trait === "captain") m *= 1.20;
    });
    return m;
  }
  function liftSpeed() { return BASE_LIFT_SPEED * liftSpeedMul(); }

  function globalCoinMul() {
    var m = 1;
    state.residents.forEach(function (r) {
      if (r.trait === "sunnySide") m *= 1.04;
      if (r.trait === "mayor") m *= 1.08;
      if (r.trait === "prof") m *= 1.06;
    });
    m *= 1 + 0.04 * state.decor.length;
    return m;
  }
  function visitorGapMul() {
    var m = 1;
    state.residents.forEach(function (r) {
      if (r.trait === "tourGuide") m *= 0.80;
      if (r.trait === "prof") m *= 0.75;
    });
    return m;
  }

  function shopIncomePerSecAt(shop, level) {
    if (!shop) return 0;
    var type = SHOP_BY_ID[shop.type];
    var base = type.inc * Math.pow(LEVEL_INCOME, level - 1);
    var m = globalCoinMul();
    state.residents.forEach(function (r) {
      if (r.job !== shop.uid) return;
      if (r.trait === "coinNose") m *= 1.10;
      if (r.trait === "fern") m *= 1.30;
    });
    return base * m / 60;
  }
  function shopIncomePerSec(shop) {
    if (!shop) return 0;
    return shopIncomePerSecAt(shop, shop.level);
  }
  function shopPerItemSec(shop) {
    var type = SHOP_BY_ID[shop.type];
    var m = 1;
    state.residents.forEach(function (r) {
      if (r.job === shop.uid && r.trait === "snackStash") m *= 1.20;
    });
    return type.itemSec * Math.pow(1.05, shop.level - 1) * m;
  }
  function shopSlots(shop) {
    return SHOP_BY_ID[shop.type].cap + Math.floor(shop.level / 2);
  }
  function shopCapSec(shop) {
    return shopSlots(shop) * shopPerItemSec(shop);
  }
  function shopWorkers(shop) {
    return state.residents.filter(function (r) { return r.job === shop.uid; });
  }
  function totalIncomePerSec() {
    if (!state) return 0;
    return state.floors.reduce(function (a, s) { return a + shopIncomePerSec(s); }, 0);
  }
  // What the shop sheet shows: live numbers for one shop.
  function shopDetails(shop) {
    var type = SHOP_BY_ID[shop.type];
    var capSec = shopCapSec(shop);
    var perItem = shopPerItemSec(shop);
    var slots = shopSlots(shop);
    var workers = shopWorkers(shop).map(function (r) { return { id: r.id, name: r.name, trait: r.trait, rare: r.rare }; });
    return {
      uid: shop.uid,
      type: shop.type,
      name: type.name,
      sign: type.sign,
      tagline: type.tagline,
      floor: floorOf(shop),
      level: shop.level,
      incomePerMin: shopIncomePerSec(shop) * 60,
      stockLeftSec: shop.stockLeftSec,
      capSec: capSec,
      perItem: perItem,
      slots: slots,
      items: Math.max(0, Math.ceil(shop.stockLeftSec / perItem - 1e-6)),
      stockFrac: Math.max(0, Math.min(1, shop.stockLeftSec / capSec)),
      empty: shop.stockLeftSec <= 0,
      low: shop.stockLeftSec / capSec < 0.34,
      full: shop.stockLeftSec >= capSec - 0.5,
      queued: !!shop.restockQueued,
      upgradeCost: upgradeCost(shop),
      nextIncomePerMin: shopIncomePerSecAt(shop, shop.level + 1) * 60,
      workers: workers
    };
  }

  // ---- Lift and restock ----

  function pickHelper(shop) {
    var busy = {};
    if (state.lift.carryingId) busy[state.lift.carryingId] = true;
    state.lift.tasks.forEach(function (t) { busy[t.helperId] = true; });
    var free = state.residents.filter(function (r) { return !busy[r.id]; });
    if (!free.length) return null;
    var workers = free.filter(function (r) { return r.job === shop.uid; });
    if (workers.length) return workers[0];
    free.sort(function (a, b) {
      return Math.abs(a.home - state.lift.pos) - Math.abs(b.home - state.lift.pos);
    });
    return free[0];
  }
  function helperTimeMul(helperId) {
    var r = findResident(helperId);
    if (!r) return 1;
    if (r.trait === "fastHands") return 0.8;
    if (r.trait === "fern") return 0.75;
    return 1;
  }

  function restock(uid) {
    ensure();
    var shop = findShop(uid);
    if (!shop) return { ok: false, msg: "That shop is not here." };
    if (shop.restockQueued) return { ok: false, msg: "A helper is already on the way." };
    if (shop.stockLeftSec >= shopCapSec(shop) - 0.5) return { ok: false, msg: "That shop is fully stocked." };
    var helper = pickHelper(shop);
    if (!helper) return { ok: false, msg: "Everyone is busy. Try again in a moment." };
    shop.restockQueued = true;
    state.lift.tasks.push({ shopUid: uid, helperId: helper.id });
    if (!state.lift.carryingId) {
      state.lift.carryingId = helper.id;
      state.lift.target = floorOf(shop);
    }
    emit({ t: "dispatch", uid: uid, helperId: helper.id });
    save();
    return { ok: true, helper: helper };
  }

  function completeRestock(shop, task) {
    shop.stockLeftSec = shopCapSec(shop);
    shop.restockQueued = false;
    state.stats.restocks = (state.stats.restocks || 0) + 1;
    var r = findResident(task.helperId);
    emit({ t: "restock", uid: shop.uid, floor: floorOf(shop), by: r ? r.name : "A helper" });
  }

  function tickLift(dt) {
    var L = state.lift;
    if (!L.tasks.length) {
      L.carryingId = null;
      L.target = L.pos;
      return;
    }
    var task = L.tasks[0];
    var shop = findShop(task.shopUid);
    if (!shop) {
      L.tasks.shift();
      L.carryingId = L.tasks.length ? L.tasks[0].helperId : null;
      return;
    }
    L.carryingId = task.helperId;
    var target = floorOf(shop);
    L.target = target;
    var speed = liftSpeed() / helperTimeMul(task.helperId);
    var diff = target - L.pos;
    var step = speed * dt;
    if (Math.abs(diff) <= step || Math.abs(diff) < 0.0005) {
      L.pos = target;
      completeRestock(shop, task);
      L.tasks.shift();
      if (L.tasks.length) {
        var next = findShop(L.tasks[0].shopUid);
        L.carryingId = L.tasks[0].helperId;
        L.target = next ? floorOf(next) : L.pos;
      } else {
        L.carryingId = null;
        L.target = L.pos;
      }
    } else {
      L.pos += (diff > 0 ? 1 : -1) * step;
    }
  }

  // ---- Residents ----

  function fullName() {
    var used = {};
    state.residents.forEach(function (r) { used[r.name] = true; });
    for (var i = 0; i < 30; i++) {
      var n = pick(FIRST_NAMES) + " " + pick(LAST_NAMES);
      if (!used[n]) return n;
    }
    return pick(FIRST_NAMES) + " " + pick(LAST_NAMES) + " Jr.";
  }
  function pickJob() {
    if (!state.floors.length) return null;
    var best = state.floors[0], bestCount = Infinity;
    state.floors.forEach(function (s) {
      var c = state.residents.filter(function (r) { return r.job === s.uid; }).length;
      if (c <= bestCount) { best = s; bestCount = c; }
    });
    return best.uid;
  }
  function randomLook() {
    return {
      skin: randi(SKINS.length),
      hair: randi(HAIRS.length),
      style: randi(5),
      acc: rand() < 0.45 ? 0 : (1 + randi(4)),
      shirt: randi(SHIRTS.length)
    };
  }
  function addResident(home, job, rare, fixedLook, fixedName, fixedTrait) {
    var r = {
      id: "r" + (state.nextId++),
      name: fixedName || fullName(),
      trait: fixedTrait || pick(NORMAL_TRAITS),
      rare: !!rare,
      home: home || state.floors.length || 1,
      job: job || pickJob(),
      look: fixedLook || randomLook()
    };
    state.residents.push(r);
    state.stats.residents = state.residents.length;
    return r;
  }

  // ---- Building, upgrading, hiring, tickets ----

  function offersForNextFloor() {
    ensure();
    var n = state.floors.length + 1;
    if (state.offers && state.offers.forFloor === n && state.offers.types && state.offers.types.length === 3) {
      return state.offers.types.slice();
    }
    var unlocked = SHOPS.filter(function (t) { return t.unlock <= state.floors.length; });
    var pool = unlocked.map(function (t) { return t.id; });
    for (var i = pool.length - 1; i > 0; i--) {
      var j = randi(i + 1), tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    var chosen = pool.slice(0, 3);
    // Always show the newest shop that just unlocked, so the player can see it.
    var newest = unlocked[unlocked.length - 1];
    if (newest && chosen.indexOf(newest.id) === -1) chosen[2] = newest.id;
    chosen.sort(function (a, b) { return SHOPS.indexOf(SHOP_BY_ID[a]) - SHOPS.indexOf(SHOP_BY_ID[b]); });
    state.offers = { forFloor: n, types: chosen };
    return chosen.slice();
  }

  function buildFloor(typeId) {
    ensure();
    var type = SHOP_BY_ID[typeId];
    var cost = buildCost();
    var n = state.floors.length + 1;
    if (!type) return { ok: false, msg: "Pick a shop first." };
    if (type.unlock > state.floors.length) return { ok: false, msg: "That shop is not open yet." };
    if (state.coins < cost) return { ok: false, msg: "Not enough coins for a new floor yet." };
    state.coins -= cost;
    var shop = { uid: "s" + (state.nextId++), type: typeId, level: 1, stockLeftSec: 0, restockQueued: false };
    shop.stockLeftSec = shopCapSec(shop);
    state.floors.push(shop);
    state.stats.floorsBuilt = (state.stats.floorsBuilt || 0) + 1;
    state.offers = null;
    var res = addResident(n, shop.uid, false);
    emit({ t: "build", floor: n, uid: shop.uid, residentId: res.id });
    save();
    return { ok: true, floor: n, shop: shop, resident: res };
  }

  function upgradeShop(uid) {
    ensure();
    var shop = findShop(uid);
    if (!shop) return { ok: false, msg: "That shop is not here." };
    var cost = upgradeCost(shop);
    if (state.coins < cost) return { ok: false, msg: "Not enough coins to upgrade yet." };
    state.coins -= cost;
    shop.level += 1;
    state.stats.upgrades = (state.stats.upgrades || 0) + 1;
    state.stats.maxShopLevel = Math.max(state.stats.maxShopLevel || 1, shop.level);
    if (shop.stockLeftSec > shopCapSec(shop)) shop.stockLeftSec = shopCapSec(shop);
    emit({ t: "upgrade", uid: uid, floor: floorOf(shop), level: shop.level });
    save();
    return { ok: true, shop: shop, level: shop.level, cost: cost };
  }

  function hireResident() {
    ensure();
    if (!state.floors.length) return { ok: false, msg: "Build a floor first so someone has a home." };
    var cost = hireCost();
    if (state.coins < cost) return { ok: false, msg: "Not enough coins to hire a resident yet." };
    state.coins -= cost;
    state.stats.hired = (state.stats.hired || 0) + 1;
    var home = 1 + randi(state.floors.length);
    var r = addResident(home, pickJob(), false);
    emit({ t: "hire", residentId: r.id });
    save();
    return { ok: true, resident: r, cost: cost };
  }

  function upgradeLift() {
    ensure();
    var cost = liftUpgradeCost();
    if (state.coins < cost) return { ok: false, msg: "Not enough coins for the lift motor yet." };
    state.coins -= cost;
    state.liftLevel = (state.liftLevel || 0) + 1;
    state.stats.upgrades = (state.stats.upgrades || 0) + 1;
    emit({ t: "liftUpgrade", level: state.liftLevel });
    save();
    return { ok: true, level: state.liftLevel, cost: cost };
  }

  function rareOffer() {
    return RARE.map(function (r) {
      return { id: r.id, name: r.name, trait: r.trait, traitInfo: TRAITS[r.trait], cost: r.cost, look: r.look, owned: state.rareHired.indexOf(r.id) !== -1 };
    });
  }
  function decorOffer() {
    return DECOR.map(function (d) {
      return { id: d.id, name: d.name, desc: d.desc, cost: d.cost, owned: state.decor.indexOf(d.id) !== -1 };
    });
  }

  function buyRare(id) {
    ensure();
    var def = null;
    RARE.forEach(function (r) { if (r.id === id) def = r; });
    if (!def) return { ok: false, msg: "That resident is not here." };
    if (state.rareHired.indexOf(id) !== -1) return { ok: false, msg: "Already part of the tower." };
    if (state.tickets < def.cost) return { ok: false, msg: "Not enough tickets yet." };
    if (!state.floors.length) return { ok: false, msg: "Build a floor first." };
    state.tickets -= def.cost;
    state.rareHired.push(id);
    var r = addResident(state.floors.length, pickJob(), true, def.look, def.name, def.trait);
    emit({ t: "rareHire", residentId: r.id });
    save();
    return { ok: true, resident: r, cost: def.cost };
  }

  function buyDecor(id) {
    ensure();
    var def = null;
    DECOR.forEach(function (d) { if (d.id === id) def = d; });
    if (!def) return { ok: false, msg: "That decoration is not here." };
    if (state.decor.indexOf(id) !== -1) return { ok: false, msg: "Already on display." };
    if (state.tickets < def.cost) return { ok: false, msg: "Not enough tickets yet." };
    state.tickets -= def.cost;
    state.decor.push(id);
    state.stats.decorations = state.decor.length;
    emit({ t: "decor", id: id });
    save();
    return { ok: true, item: def, cost: def.cost };
  }

  // ---- Goals, gift, visitors ----

  function goalList() {
    ensure();
    return GOALS.map(function (g) {
      var have = Math.floor(state.stats[g.stat] || 0);
      return {
        id: g.id, title: g.title, desc: g.desc, stat: g.stat, need: g.need, tickets: g.tickets,
        have: Math.min(have, g.need), raw: have,
        done: have >= g.need,
        claimed: !!state.goalsClaimed[g.id]
      };
    });
  }
  function claimableGoals() {
    return goalList().filter(function (g) { return g.done && !g.claimed; }).length;
  }
  function claimGoal(id) {
    ensure();
    var g = null;
    GOALS.forEach(function (x) { if (x.id === id) g = x; });
    if (!g) return { ok: false, msg: "Goal not found." };
    if (state.goalsClaimed[id]) return { ok: false, msg: "Already claimed." };
    if ((state.stats[g.stat] || 0) < g.need) return { ok: false, msg: "Not done yet." };
    state.goalsClaimed[id] = true;
    state.tickets += g.tickets;
    state.stats.ticketsEarned = (state.stats.ticketsEarned || 0) + g.tickets;
    emit({ t: "goal", id: id, tickets: g.tickets });
    save();
    return { ok: true, tickets: g.tickets, goal: g };
  }

  function giftAvailable() {
    ensure();
    return state.lastGiftDay !== todayStr();
  }
  function giftAmount() {
    ensure();
    return Math.max(50, Math.floor(totalIncomePerSec() * GIFT_INCOME_SECONDS));
  }
  function claimGift() {
    ensure();
    if (!giftAvailable()) return { ok: false, msg: "Today's gift is already yours. Come back tomorrow!" };
    var coins = giftAmount();
    state.coins += coins;
    state.stats.coinsEarned = (state.stats.coinsEarned || 0) + coins;
    state.tickets += 1;
    state.stats.ticketsEarned = (state.stats.ticketsEarned || 0) + 1;
    state.stats.gifts = (state.stats.gifts || 0) + 1;
    state.lastGiftDay = todayStr();
    emit({ t: "gift", coins: coins, tickets: 1 });
    save();
    return { ok: true, coins: coins, tickets: 1 };
  }

  function visitorInfo() {
    ensure();
    if (!state.visitor) return null;
    var v = null;
    VISITORS.forEach(function (x) { if (x.id === state.visitor.kind) v = x; });
    if (!v) return null;
    return { id: v.id, name: v.name, line: v.line, leftMs: Math.max(0, state.visitor.endsAt - now()) };
  }
  function visitorGapMs() {
    var gap = (VISITOR_GAP_MIN + rand() * VISITOR_GAP_SPAN) * 1000 * visitorGapMul();
    return Math.max(30000, gap);
  }
  function spawnVisitor(t) {
    var v = pick(VISITORS);
    state.visitor = { kind: v.id, endsAt: t + VISITOR_STAY_MS };
    emit({ t: "visitor", kind: v.id });
  }
  function tickVisitor(t) {
    if (state.visitor) {
      if (t >= state.visitor.endsAt) {
        state.visitor = null;
        state.nextVisitorAt = t + visitorGapMs();
        emit({ t: "visitorLeft" });
      }
      return;
    }
    if (t >= (state.nextVisitorAt || 0)) spawnVisitor(t);
  }
  function tapVisitor() {
    ensure();
    var info = visitorInfo();
    if (!info) return { ok: false, msg: "No visitor at the door right now." };
    var tip = Math.max(25, Math.floor(totalIncomePerSec() * 25));
    state.tickets += 1;
    state.coins += tip;
    state.stats.coinsEarned = (state.stats.coinsEarned || 0) + tip;
    state.stats.visitors = (state.stats.visitors || 0) + 1;
    state.stats.ticketsEarned = (state.stats.ticketsEarned || 0) + 1;
    state.visitor = null;
    state.nextVisitorAt = now() + visitorGapMs();
    emit({ t: "visitorGift", coins: tip, tickets: 1 });
    save();
    return { ok: true, visitor: info, coins: tip, tickets: 1 };
  }

  // ---- Offline earnings ----

  function applyOffline(t) {
    var last = Number(state.lastSeen) || t;
    var away = (t - last) / 1000;
    if (away > 8) {
      // Every floor earns at its full rate for the whole time away. There is no cap.
      // Stock only runs down while the game is open, so the pile never dries up.
      var pile = Math.floor(totalIncomePerSec() * away);
      if (pile >= 1) {
        if (!state.offlinePile) state.offlinePile = { sec: 0, coins: 0 };
        state.offlinePile.sec += Math.round(away);
        state.offlinePile.coins += pile;
      }
      if (away > 60 && !state.visitor) {
        if (!state.nextVisitorAt || state.nextVisitorAt > t) state.nextVisitorAt = t;
      }
    }
    state.lastSeen = t;
  }
  function offlinePile() {
    ensure();
    return state.offlinePile ? { sec: state.offlinePile.sec, coins: state.offlinePile.coins } : null;
  }
  function collectOffline() {
    ensure();
    if (!state.offlinePile) return { ok: false, msg: "Nothing to collect right now." };
    var p = state.offlinePile;
    state.coins += p.coins;
    state.stats.coinsEarned = (state.stats.coinsEarned || 0) + p.coins;
    state.offlinePile = null;
    emit({ t: "collect", coins: p.coins });
    save();
    return { ok: true, sec: p.sec, coins: p.coins };
  }

  // ---- Save and load ----

  function save() {
    if (!state) return;
    try {
      state.lastSeen = now();
      root.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) { /* storage full or blocked: the game keeps running in memory */ }
  }

  function fixState(s) {
    if (!s || typeof s !== "object") return newState();
    var base = newState();
    var out = base;
    out.coins = Number.isFinite(s.coins) ? Math.max(0, s.coins) : base.coins;
    out.tickets = Number.isFinite(s.tickets) ? Math.max(0, Math.floor(s.tickets)) : 0;
    out.liftLevel = Number.isFinite(s.liftLevel) ? Math.max(0, Math.floor(s.liftLevel)) : 0;
    out.nextId = Number.isFinite(s.nextId) ? Math.max(1, Math.floor(s.nextId)) : 1;
    out.decor = Array.isArray(s.decor) ? s.decor.filter(function (id) { return DECOR.some(function (d) { return d.id === id; }); }) : [];
    out.rareHired = Array.isArray(s.rareHired) ? s.rareHired.filter(function (id) { return RARE.some(function (r) { return r.id === id; }); }) : [];
    out.goalsClaimed = (s.goalsClaimed && typeof s.goalsClaimed === "object") ? s.goalsClaimed : {};
    out.stats = Object.assign({}, base.stats, (s.stats && typeof s.stats === "object") ? s.stats : {});
    Object.keys(base.stats).forEach(function (k) { if (!Number.isFinite(out.stats[k])) out.stats[k] = base.stats[k]; });
    out.stats.residents = out.stats.residents || 0;
    out.lastGiftDay = typeof s.lastGiftDay === "string" ? s.lastGiftDay : "";
    out.helpSeen = !!s.helpSeen;
    out.lastSeen = Number.isFinite(s.lastSeen) ? s.lastSeen : now();
    out.nextVisitorAt = Number.isFinite(s.nextVisitorAt) ? s.nextVisitorAt : base.nextVisitorAt;
    out.visitor = (s.visitor && typeof s.visitor === "object" && typeof s.visitor.kind === "string") ? { kind: s.visitor.kind, endsAt: Number(s.visitor.endsAt) || now() + 30000 } : null;
    out.offlinePile = (s.offlinePile && Number.isFinite(s.offlinePile.coins) && s.offlinePile.coins > 0) ? { sec: Math.max(0, Number(s.offlinePile.sec) || 0), coins: Math.floor(s.offlinePile.coins) } : null;
    out.offers = (s.offers && Array.isArray(s.offers.types)) ? { forFloor: s.offers.forFloor, types: s.offers.types.filter(function (id) { return !!SHOP_BY_ID[id]; }).slice(0, 3) } : null;
    if (out.offers && !out.offers.types.length) out.offers = null;

    // Floors: keep only valid shops, and make sure uids are unique.
    var seenUid = {}, maxUid = 0;
    out.floors = [];
    (Array.isArray(s.floors) ? s.floors : []).forEach(function (f) {
      if (!f || !SHOP_BY_ID[f.type]) return;
      var uid = typeof f.uid === "string" && !seenUid[f.uid] ? f.uid : "s" + (out.nextId++);
      seenUid[uid] = true;
      var m = /^s(\d+)$/.exec(uid);
      if (m) maxUid = Math.max(maxUid, Number(m[1]));
      var shop = {
        uid: uid,
        type: f.type,
        level: Math.max(1, Math.floor(Number(f.level) || 1)),
        stockLeftSec: Math.max(0, Number(f.stockLeftSec) || 0),
        restockQueued: false
      };
      out.floors.push(shop);
    });
    var n = out.floors.length;
    if (n === 0) out.floors = [];

    // Residents
    var uidSet = {}; out.floors.forEach(function (f) { uidSet[f.uid] = true; });
    var seenRid = {}, maxRid = 0;
    out.residents = [];
    (Array.isArray(s.residents) ? s.residents : []).forEach(function (r) {
      if (!r || typeof r.name !== "string") return;
      var id = typeof r.id === "string" && !seenRid[r.id] ? r.id : "r" + (out.nextId++);
      seenRid[id] = true;
      var m = /^r(\d+)$/.exec(id);
      if (m) maxRid = Math.max(maxRid, Number(m[1]));
      var trait = TRAITS[r.trait] ? r.trait : pick(NORMAL_TRAITS);
      var look = (r.look && typeof r.look === "object") ? {
        skin: Math.max(0, Math.min(SKINS.length - 1, Math.floor(Number(r.look.skin) || 0))),
        hair: Math.max(0, Math.min(HAIRS.length - 1, Math.floor(Number(r.look.hair) || 0))),
        style: Math.max(0, Math.min(4, Math.floor(Number(r.look.style) || 0))),
        acc: Math.max(0, Math.min(6, Math.floor(Number(r.look.acc) || 0))),
        shirt: Math.max(0, Math.min(SHIRTS.length - 1, Math.floor(Number(r.look.shirt) || 0)))
      } : randomLook();
      out.residents.push({
        id: id,
        name: r.name.slice(0, 40),
        trait: trait,
        rare: !!r.rare,
        home: Math.max(1, Math.min(Math.max(1, n), Math.floor(Number(r.home) || 1))),
        job: (typeof r.job === "string" && uidSet[r.job]) ? r.job : (out.floors.length ? out.floors[out.floors.length - 1].uid : null),
        look: look
      });
    });
    out.nextId = Math.max(out.nextId, maxUid + 1, maxRid + 1);
    out.stats.residents = out.residents.length;

    // Lift: restore position and queued restocks, but drop tasks that no longer make sense.
    var liftIn = (s.lift && typeof s.lift === "object") ? s.lift : {};
    var pos = Number(liftIn.pos);
    if (!Number.isFinite(pos)) pos = 1;
    pos = Math.max(1, Math.min(Math.max(1, n), pos));
    var tasks = [];
    var usedHelper = {};
    (Array.isArray(liftIn.tasks) ? liftIn.tasks : []).forEach(function (t) {
      if (!t || !uidSet[t.shopUid] || !seenRid[t.helperId] || usedHelper[t.helperId]) return;
      var sh = null; out.floors.forEach(function (f) { if (f.uid === t.shopUid) sh = f; });
      if (!sh || sh.restockQueued) return;
      usedHelper[t.helperId] = true;
      sh.restockQueued = true;
      tasks.push({ shopUid: t.shopUid, helperId: t.helperId });
    });
    var firstTarget = pos;
    if (tasks.length) {
      var f0 = null; out.floors.forEach(function (f) { if (f.uid === tasks[0].shopUid) f0 = f; });
      firstTarget = f0 ? out.floors.indexOf(f0) + 1 : pos;
    }
    out.lift = { pos: pos, target: firstTarget, carryingId: tasks.length ? tasks[0].helperId : null, tasks: tasks };
    return out;
  }

  function ensure() {
    if (!state) load();
    return state;
  }

  function load() {
    var raw = null;
    try { raw = root.localStorage.getItem(SAVE_KEY); } catch (e) { raw = null; }
    if (raw) {
      try { state = fixState(JSON.parse(raw)); } catch (e) { state = null; }
    }
    if (!state) state = newState();
    events = [];
    applyOffline(now());
    save();
    return state;
  }

  function resetAll() {
    try { root.localStorage.removeItem(SAVE_KEY); } catch (e) {}
    state = null;
    events = [];
  }

  function tick(dt) {
    ensure();
    dt = Math.max(0, Math.min(Number(dt) || 0, 5));
    var t = now();
    var i, shop;
    for (i = 0; i < state.floors.length; i++) {
      shop = state.floors[i];
      if (shop.stockLeftSec > 0) {
        var inc = shopIncomePerSec(shop) * dt;
        state.coins += inc;
        state.stats.coinsEarned += inc;
        shop.stockLeftSec = Math.max(0, shop.stockLeftSec - dt);
        if (shop.stockLeftSec === 0) emit({ t: "empty", uid: shop.uid, floor: i + 1 });
      }
    }
    tickLift(dt);
    tickVisitor(t);
    state.lastSeen = t;
    var out = events;
    events = [];
    return out;
  }

  root.TinyCore = {
    SAVE_KEY: SAVE_KEY,
    SHOPS: SHOPS, SHOP_BY_ID: SHOP_BY_ID, TRAITS: TRAITS, NORMAL_TRAITS: NORMAL_TRAITS,
    RARE: RARE, DECOR: DECOR, VISITORS: VISITORS, GOALS: GOALS,
    SKINS: SKINS, HAIRS: HAIRS, SHIRTS: SHIRTS,
    get state() { return ensure(); },
    load: load, save: save, resetAll: resetAll, fixState: fixState, newState: newState,
    fmt: fmt, fmtDur: fmtDur, fmtClock: fmtClock, todayStr: todayStr,
    tick: tick,
    buildCost: function () { ensure(); return buildCost(); },
    hireCost: function () { ensure(); return hireCost(); },
    liftUpgradeCost: function () { ensure(); return liftUpgradeCost(); },
    upgradeCost: function (shop) { ensure(); return upgradeCost(shop); },
    liftSpeed: function () { ensure(); return liftSpeed(); },
    totalIncomePerSec: function () { ensure(); return totalIncomePerSec(); },
    shopIncomePerSec: shopIncomePerSec,
    shopCapSec: shopCapSec,
    shopSlots: shopSlots,
    shopPerItemSec: shopPerItemSec,
    shopDetails: function (shop) { ensure(); return shopDetails(shop); },
    floorOf: floorOf,
    findShop: findShop,
    findResident: findResident,
    offersForNextFloor: offersForNextFloor,
    buildFloor: buildFloor,
    upgradeShop: upgradeShop,
    upgradeLift: upgradeLift,
    hireResident: hireResident,
    restock: restock,
    rareOffer: function () { ensure(); return rareOffer(); },
    decorOffer: function () { ensure(); return decorOffer(); },
    buyRare: buyRare,
    buyDecor: buyDecor,
    goalList: goalList,
    claimableGoals: claimableGoals,
    claimGoal: claimGoal,
    giftAvailable: giftAvailable,
    giftAmount: giftAmount,
    claimGift: claimGift,
    visitorInfo: visitorInfo,
    visitorGapMs: visitorGapMs,
    tapVisitor: tapVisitor,
    offlinePile: offlinePile,
    collectOffline: collectOffline,
    visitorGapMul: visitorGapMul
  };
})(typeof window !== "undefined" ? window : globalThis);
