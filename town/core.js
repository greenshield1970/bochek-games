/* Lake Country — data, numbers, painting and scene. Needs nothing else. */
(function () {
  "use strict";

  // ── Tuning ───────────────────────────────────────────────────────
  var SAVE_KEY = "lakeCountrySave_v1";
  var UPGRADE_GROWTH = 1.16;      // each level costs this much more than the last
  var UNLOCK_LEVEL = 5;           // level a shop needs to open the next shop
  var CHAIN_BOOST = 0.12;         // +12% income per level of the shop before it
  var MANAGER_COST_MULT = 8;      // manager costs this many times the base cost
  var SEASON_BONUS = 0.25;        // permanent +25% coins per finished season
  var TAP_RATE_SHARE = 0.05;      // a tap also earns 5% of base income per second
  var OFFLINE_MIN_SECONDS = 45;   // shorter breaks are credited quietly
  var SEASON_UNLOCK_INDEX = 4;    // the Shoreline Supper Club opens New Season
  var ACH_BONUS = 0.02;           // each achievement adds +2% coins forever
  var TIER_STEPS = [5, 10, 20, 35, 50]; // shop levels that change the building art
  var EVENT_EPOCH = Date.UTC(2026, 0, 5); // a Monday; events change each UTC week
  var EVENT_WEEK_MS = 604800000;
  var RUSH_MS = 120000;           // Rush Hour lasts 2 minutes
  var RUSH_GAP_MS = 480000;       // then rests 8 minutes
  var EVENT_SHOP_STEP = 0.08;     // event shop item: +8% coins per level
  var EVENT_SHOP_MAX = 3;
  var PERK_TAP_STEP = 0.5;        // Golden Touch: +50% tap value per level
  var PERK_OFFLINE_STEP = 0.2;    // Lucky Lake: +20% offline coins per level
  var PERK_MAX = 5;

  // ── Town events: one per week, in a four-week loop ───────────────
  var EVENTS = [
    { id: "fall",   name: "Fall Harvest",          icon: "ic-leaf",   blurb: "Leaves are turning and the town is baking pies.",
      goalType: "tap",     goal: 30, goalText: "Tap the town 30 times",       bonusText: "+25% coins all week",
      coinMult: 1.25, tapMult: 1, offlineMult: 1, shopName: "Cider Press",  shopDesc: "+8% coins per level" },
    { id: "winter", name: "Winter Ice Fishing",    icon: "ic-snow",   blurb: "The lake is frozen and the ice huts are out.",
      goalType: "upgrade", goal: 12, goalText: "Upgrade shops 12 times",      bonusText: "+50% coins while away",
      coinMult: 1, tapMult: 1, offlineMult: 1.5, shopName: "Ice Hut",      shopDesc: "+8% coins per level" },
    { id: "spring", name: "Spring Wildflower Fair", icon: "ic-flower", blurb: "Wildflowers are out along Main Street.",
      goalType: "tap",     goal: 50, goalText: "Tap the town 50 times",       bonusText: "Taps earn ×2 all week",
      coinMult: 1, tapMult: 2, offlineMult: 1, shopName: "Flower Cart",   shopDesc: "+8% coins per level" },
    { id: "summer", name: "Summer Dock Party",     icon: "ic-sun",    blurb: "Boats, music and lanterns on the bay.",
      goalType: "upgrade", goal: 20, goalText: "Upgrade shops 20 times",      bonusText: "+30% coins all week",
      coinMult: 1.3, tapMult: 1, offlineMult: 1, shopName: "Party Barge",  shopDesc: "+8% coins per level" }
  ];

  // ── Small town achievements: each one adds +2% coins forever ─────
  var ACHIEVEMENTS = [
    { id: "first",    name: "First Build",   desc: "Build your first shop.",          test: function () { return state.levels[0] > 0; } },
    { id: "allShops", name: "Main Street",   desc: "Build all 8 shops.",              test: function () { for (var i = 0; i < BUILDINGS.length; i++) if (state.levels[i] <= 0) return false; return true; } },
    { id: "crew",     name: "Full Crew",     desc: "Hire all 8 managers.",            test: function () { for (var i = 0; i < BUILDINGS.length; i++) if (!state.managers[i]) return false; return true; } },
    { id: "lvl25",    name: "Rising Star",   desc: "Raise any shop to level 25.",     test: function () { return maxLevel() >= 25; } },
    { id: "lvl50",    name: "Town Landmark", desc: "Raise any shop to level 50.",     test: function () { return maxLevel() >= 50; } },
    { id: "season",   name: "New Chapter",   desc: "Finish a season.",                test: function () { return state.seasons > 0; } },
    { id: "taps",     name: "Busy Hands",    desc: "Tap the town 500 times.",         test: function () { return state.totalTaps >= 500; } },
    { id: "event",    name: "Event Host",    desc: "Claim an event reward.",          test: function () { return state.eventWins > 0; } },
    { id: "rich",     name: "Lake Fortune",  desc: "Hold 1M coins at once.",          test: function () { return state.bestCoins >= 1e6; } }
  ];

  var PERKS = [
    { id: "tap",     name: "Golden Touch", desc: "+50% tap value per level." },
    { id: "offline", name: "Lucky Lake",   desc: "+20% coins while away, per level." }
  ];

  // ── The chain of shops ───────────────────────────────────────────
  // Each shop feeds the next. Raise one to level 5 to open the next.
  var BUILDINGS = [
    { id: "farm",     name: "Farm Stand",            blurb: "Sweet corn and tomatoes, straight from the field.",   baseCost: 15,        baseRate: 0.5 },
    { id: "bakery",   name: "Corn Crib Bakery",      blurb: "Bakes farm stand corn into pies and warm bread.",     baseCost: 110,       baseRate: 3 },
    { id: "creamery", name: "Lake Creamery",         blurb: "Churns local dairy into custard and ice cream.",      baseCost: 1200,      baseRate: 16 },
    { id: "market",   name: "Main Street Market",    blurb: "Sells the whole town's goods under one roof.",       baseCost: 13000,     baseRate: 90 },
    { id: "supper",   name: "Shoreline Supper Club", blurb: "Friday fish fry and pie with a lake view.",          baseCost: 150000,    baseRate: 500 },
    { id: "dock",     name: "Bay Boat Dock",         blurb: "Rents pontoons and kayaks to lake visitors.",        baseCost: 1800000,   baseRate: 2800 },
    { id: "brewery",  name: "Lakeside Brewery",      blurb: "Brews a cold one for every dock chair.",             baseCost: 22000000,  baseRate: 16000 },
    { id: "resort",   name: "Grand View Resort",     blurb: "Cabins, sunsets, and a dock for every boat.",        baseCost: 260000000, baseRate: 95000 }
  ];

  // Town milestones: total shop levels reached, bonus kept forever.
  var MILESTONES = [
    { levels: 15,  name: "Harvest Fair",            bonus: 0.10 },
    { levels: 30,  name: "Pie Contest",             bonus: 0.15 },
    { levels: 60,  name: "Fireworks over the Lake", bonus: 0.25 },
    { levels: 120, name: "Town Hall Clock",         bonus: 0.40 },
    { levels: 240, name: "Grand Lake Light",        bonus: 0.60 },
    { levels: 400, name: "Lakefront Lanterns",      bonus: 0.80 },
    { levels: 650, name: "Grand Pier Pavilion",     bonus: 1.00 },
    { levels: 1000, name: "Lake Country Legend",    bonus: 1.50 }
  ];

  var SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc", "UDc", "DDc", "TDc", "QaDc", "QiDc", "SxDc", "SpDc", "OcDc", "NoDc", "Vg"];

  // ── Number and time formatting ───────────────────────────────────
  function fmt(n) {
    if (!isFinite(n) || n <= 0) return "0";
    if (n < 1000) return String(Math.floor(n));
    var tier = Math.floor(Math.log10(n) / 3);
    if (tier >= SUFFIXES.length) return n.toExponential(2);
    var v = n / Math.pow(1000, tier);
    var digits = v < 10 ? 2 : v < 100 ? 1 : 0;
    var s = v.toFixed(digits);
    if (s.indexOf(".") !== -1) s = s.replace(/\.?0+$/, "");
    if (Number(s) >= 1000) {
      tier += 1;
      v = v / 1000;
      if (tier >= SUFFIXES.length) return n.toExponential(2);
      s = v.toFixed(2).replace(/\.?0+$/, "");
    }
    return s + SUFFIXES[tier];
  }

  function fmtRate(n) {
    if (!isFinite(n) || n <= 0) return "0";
    if (n < 10) return (Math.floor(n * 10) / 10).toFixed(1).replace(/\.0$/, "");
    if (n < 1000) return String(Math.floor(n));
    return fmt(n);
  }

  function fmtTime(seconds) {
    var sec = Math.max(0, Math.floor(seconds));
    if (sec < 60) return sec + (sec === 1 ? " second" : " seconds");
    var units = [["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
    var parts = [];
    var rest = sec;
    for (var u = 0; u < units.length && parts.length < 2; u++) {
      var q = Math.floor(rest / units[u][1]);
      if (q > 0) {
        parts.push(q + " " + units[u][0] + (q > 1 ? "s" : ""));
        rest -= q * units[u][1];
      }
    }
    return parts.join(", ");
  }

  function fmtShort(seconds) {
    var sec = Math.max(0, Math.ceil(seconds));
    var d = Math.floor(sec / 86400);
    var h = Math.floor((sec % 86400) / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    if (d > 0) return d + "d " + h + "h";
    if (h > 0) return h + "h " + m + "m";
    if (m > 0) return m + "m " + (s < 10 ? "0" : "") + s + "s";
    return s + "s";
  }

  function fmtClock(ms) {
    var sec = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function num(v) {
    return typeof v === "number" && isFinite(v) && v > 0 ? v : 0;
  }
  function clampInt(v, max) {
    return typeof v === "number" && isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
  }

  // ── State ────────────────────────────────────────────────────────
  function freshState() {
    return {
      coins: 0,
      levels: BUILDINGS.map(function () { return 0; }),
      managers: BUILDINGS.map(function () { return false; }),
      pending: BUILDINGS.map(function () { return 0; }),
      seasons: 0,
      milestones: MILESTONES.map(function () { return false; }),
      achievements: ACHIEVEMENTS.map(function () { return false; }),
      perks: { tap: 0, offline: 0 },
      event: { week: -1, goal: 0, claimed: false, shopLevel: 0 },
      eventWins: 0,
      rushUntil: 0,
      rushReadyAt: 0,
      bestCoins: 0,
      helpSeen: false,
      hintDone: false,
      totalTaps: 0,
      lastSeen: Date.now()
    };
  }

  var state = freshState();

  function copyState(src) {
    for (var k in src) {
      if (Object.prototype.hasOwnProperty.call(src, k)) state[k] = src[k];
    }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object") return null;
      var s = freshState();
      s.coins = num(data.coins);
      s.levels = BUILDINGS.map(function (b, i) { return clampInt(data.levels && data.levels[i], 99999); });
      s.managers = BUILDINGS.map(function (b, i) { return !!(data.managers && data.managers[i]); });
      s.pending = BUILDINGS.map(function (b, i) { return num(data.pending && data.pending[i]); });
      s.seasons = clampInt(data.seasons, 99999);
      s.milestones = MILESTONES.map(function (m, i) { return !!(data.milestones && data.milestones[i]); });
      s.achievements = ACHIEVEMENTS.map(function (a, i) { return !!(data.achievements && data.achievements[i]); });
      s.perks.tap = clampInt(data.perks && data.perks.tap, PERK_MAX);
      s.perks.offline = clampInt(data.perks && data.perks.offline, PERK_MAX);
      var ev = data.event && typeof data.event === "object" ? data.event : {};
      s.event.week = typeof ev.week === "number" && isFinite(ev.week) ? Math.floor(ev.week) : -1;
      s.event.goal = clampInt(ev.goal, 1e9);
      s.event.claimed = !!ev.claimed;
      s.event.shopLevel = clampInt(ev.shopLevel, EVENT_SHOP_MAX);
      s.eventWins = clampInt(data.eventWins, 1e9);
      s.rushUntil = typeof data.rushUntil === "number" && isFinite(data.rushUntil) ? data.rushUntil : 0;
      s.rushReadyAt = typeof data.rushReadyAt === "number" && isFinite(data.rushReadyAt) ? data.rushReadyAt : 0;
      s.bestCoins = num(data.bestCoins);
      s.helpSeen = !!data.helpSeen;
      s.hintDone = !!data.hintDone;
      s.totalTaps = clampInt(data.totalTaps, 1e12);
      s.lastSeen = typeof data.lastSeen === "number" && isFinite(data.lastSeen) ? data.lastSeen : Date.now();
      // A manager always keeps its shop clean.
      for (var i = 0; i < BUILDINGS.length; i++) {
        if (s.managers[i] && s.pending[i] > 0) { s.coins += s.pending[i]; s.pending[i] = 0; }
      }
      return s;
    } catch (e) {
      return null;
    }
  }

  function save() {
    try {
      if (!document.hidden) state.lastSeen = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) { /* private mode or full storage: the game still plays */ }
  }

  // ── Events by week ───────────────────────────────────────────────
  function eventWeek(now) {
    return Math.floor((now - EVENT_EPOCH) / EVENT_WEEK_MS);
  }
  function eventIndex(now) {
    var w = eventWeek(now);
    return ((w % EVENTS.length) + EVENTS.length) % EVENTS.length;
  }
  function currentEvent() {
    return EVENTS[eventIndex(Date.now())];
  }
  function nextEventAt(now) {
    return EVENT_EPOCH + (eventWeek(now) + 1) * EVENT_WEEK_MS;
  }
  function syncEvent(now) {
    var w = eventWeek(now);
    if (state.event.week !== w) {
      state.event = { week: w, goal: 0, claimed: false, shopLevel: 0 };
      return true;
    }
    return false;
  }

  // ── Derived numbers ──────────────────────────────────────────────
  function milestoneBonus() {
    var b = 0;
    for (var i = 0; i < MILESTONES.length; i++) if (state.milestones[i]) b += MILESTONES[i].bonus;
    return b;
  }
  function achievementBonus() {
    var n = 0;
    for (var i = 0; i < ACHIEVEMENTS.length; i++) if (state.achievements[i]) n += 1;
    return n * ACH_BONUS;
  }
  function eventShopBonus() {
    return state.event.shopLevel * EVENT_SHOP_STEP;
  }
  function rushActive() {
    return Date.now() < state.rushUntil;
  }
  function rushMult() {
    return rushActive() ? 2 : 1;
  }
  function globalMult() {
    return (1 + SEASON_BONUS * state.seasons) * (1 + milestoneBonus()) * (1 + achievementBonus()) * (1 + eventShopBonus()) * currentEvent().coinMult * rushMult();
  }
  function chainBoost(i) {
    return i === 0 ? 0 : CHAIN_BOOST * state.levels[i - 1];
  }
  function baseRate(i) {
    var l = state.levels[i];
    if (l <= 0) return 0;
    return BUILDINGS[i].baseRate * l * (1 + chainBoost(i));
  }
  function rate(i) {
    return baseRate(i) * globalMult();
  }
  function totalBaseRate() {
    var sum = 0;
    for (var i = 0; i < BUILDINGS.length; i++) sum += baseRate(i);
    return sum;
  }
  function totalRate() {
    return totalBaseRate() * globalMult();
  }
  function tapValue() {
    return (1 + TAP_RATE_SHARE * totalBaseRate()) * globalMult() * (1 + state.perks.tap * PERK_TAP_STEP) * currentEvent().tapMult;
  }
  function offlineMult() {
    return (1 + state.perks.offline * PERK_OFFLINE_STEP) * currentEvent().offlineMult;
  }
  function upgradeCost(i) {
    return Math.ceil(BUILDINGS[i].baseCost * Math.pow(UPGRADE_GROWTH, state.levels[i]));
  }
  function managerCost(i) {
    return Math.ceil(BUILDINGS[i].baseCost * MANAGER_COST_MULT);
  }
  function isUnlocked(i) {
    return i === 0 || state.levels[i - 1] >= UNLOCK_LEVEL;
  }
  function totalLevels() {
    var sum = 0;
    for (var i = 0; i < BUILDINGS.length; i++) sum += state.levels[i];
    return sum;
  }
  function maxLevel() {
    var m = 0;
    for (var i = 0; i < BUILDINGS.length; i++) if (state.levels[i] > m) m = state.levels[i];
    return m;
  }
  function tierFor(lvl) {
    if (lvl <= 0) return 0;
    var t = 1;
    for (var i = 0; i < TIER_STEPS.length; i++) if (lvl >= TIER_STEPS[i]) t = i + 2;
    return t;
  }
  function eventReward() {
    return Math.max(200, totalRate() * 180);
  }
  function eventShopPrice() {
    return Math.ceil(Math.max(60, totalBaseRate() * 30) * Math.pow(1.8, state.event.shopLevel));
  }
  function perkCost(id) {
    var lvl = state.perks[id] || 0;
    return Math.ceil(Math.max(200, totalBaseRate() * 45) * Math.pow(2.2, lvl));
  }

  // ── DOM refs ─────────────────────────────────────────────────────
  var $ = function (id) { return document.getElementById(id); };
  var coinTotal = $("coin-total");
  var rateTotal = $("rate-total");
  var tapTotal = $("tap-total");
  var seasonPill = $("season-pill");
  var multPill = $("mult-pill");
  var rushPill = $("rush-pill");
  var rushPillTime = $("rush-pill-time");
  var hintEl = $("hint");
  var hintClose = $("hint-close");
  var sceneWrap = $("scene-wrap");
  var sceneFloats = $("scene-floats");
  var sceneEventName = $("scene-event-name");
  var sceneEventIcon = $("scene-event-icon");
  var eventIconUse = $("event-icon-use");
  var eventTitle = $("event-title");
  var eventBlurb = $("event-blurb");
  var eventBonus = $("event-bonus");
  var eventGoalText = $("event-goal-text");
  var eventGoalCount = $("event-goal-count");
  var eventGoalFill = $("event-goal-fill");
  var eventClaim = $("event-claim");
  var eventShopName = $("event-shop-name");
  var eventShopNote = $("event-shop-note");
  var eventShopBtn = $("event-shop-btn");
  var eventShopLabel = eventShopBtn.querySelector(".btn__label");
  var eventShopCost = $("event-shop-cost");
  var eventTimer = $("event-timer");
  var perkTapLvl = $("perk-tap-lvl");
  var perkTapBtn = $("perk-tap-btn");
  var perkTapLabel = perkTapBtn.querySelector(".btn__label");
  var perkTapCost = $("perk-tap-cost");
  var perkOfflineLvl = $("perk-offline-lvl");
  var perkOfflineBtn = $("perk-offline-btn");
  var perkOfflineLabel = perkOfflineBtn.querySelector(".btn__label");
  var perkOfflineCost = $("perk-offline-cost");
  var rushBtn = $("rush-btn");
  var rushNote = $("rush-note");
  var achList = $("ach-list");
  var achNote = $("ach-note");
  var shopsEl = $("shops");
  var shopsNote = $("shops-note");
  var milesNext = $("miles-next");
  var milesBar = $("miles-bar");
  var milesFill = $("miles-fill");
  var milesDone = $("miles-done");
  var seasonText = $("season-text");
  var seasonPreview = $("season-preview");
  var seasonBtn = $("season-btn");
  var helpBtn = $("help-btn");
  var helpModal = $("help-modal");
  var helpClose = $("help-close");
  var helpDone = $("help-done");
  var settingsBtn = $("settings-btn");
  var settingsModal = $("settings-modal");
  var settingsClose = $("settings-close");
  var resetStart = $("reset-start");
  var resetConfirm = $("reset-confirm");
  var resetCancel = $("reset-cancel");
  var resetErase = $("reset-erase");
  var seasonModal = $("season-modal");
  var seasonModalText = $("season-modal-text");
  var seasonConfirm = $("season-confirm");
  var seasonCancel = $("season-cancel");
  var seasonCancelX = $("season-cancel-x");
  var awayModal = $("away-modal");
  var awayTime = $("away-time");
  var awayCoins = $("away-coins");
  var awayBtn = $("away-collect");
  var toastsEl = $("toasts");

  var sceneEls = [];
  var cardEls = [];
  var achEls = [];
  var prevTiers = [];
  var lastFocus = null;
  var awayGain = 0;
  var lastEventId = "";
  var lastDusk = null;
  var BLDG_X = [218, 302, 386, 470, 554, 640, 722, 808];
  var BLDG_Y = 498;

  // ── Small helpers ────────────────────────────────────────────────
  function setText(el, s) {
    if (el && el.__t !== s) { el.textContent = s; el.__t = s; }
  }

  function bounce(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, 420);
  }

  function floatAt(host, text, x, y, big) {
    var span = document.createElement("span");
    span.className = "float" + (big ? " float--big" : "");
    span.textContent = text;
    span.style.left = x + "px";
    span.style.top = y + "px";
    host.appendChild(span);
    var kill = function () { if (span.parentNode) span.parentNode.removeChild(span); };
    span.addEventListener("animationend", kill);
    setTimeout(kill, 1400);
  }

  function sparkAt(host, x, y, n) {
    for (var k = 0; k < n; k++) {
      var s = document.createElement("span");
      s.className = "spark";
      var ang = Math.random() * Math.PI * 2;
      var dist = 18 + Math.random() * 26;
      s.style.left = x + "px";
      s.style.top = y + "px";
      s.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(1) + "px");
      s.style.setProperty("--dy", (Math.sin(ang) * dist - 12).toFixed(1) + "px");
      host.appendChild(s);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 700); })(s);
    }
  }

  function rippleAt(host, x, y) {
    var r = document.createElement("span");
    r.className = "ripple";
    r.style.left = x + "px";
    r.style.top = y + "px";
    host.appendChild(r);
    setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 600);
  }

  function toast(text) {
    var t = document.createElement("div");
    t.className = "toast";
    t.textContent = text;
    toastsEl.appendChild(t);
    while (toastsEl.children.length > 3) toastsEl.removeChild(toastsEl.firstElementChild);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3300);
  }

  function openModal(overlay, focusEl) {
    lastFocus = document.activeElement;
    overlay.hidden = false;
    requestAnimationFrame(function () { overlay.classList.add("is-open"); });
    document.body.classList.add("modal-open");
    setTimeout(function () { if (focusEl) focusEl.focus(); }, 40);
  }

  function closeModal(overlay) {
    overlay.classList.remove("is-open");
    document.body.classList.remove("modal-open");
    setTimeout(function () { overlay.hidden = true; }, 180);
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  function buildAchievements() {
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      var a = ACHIEVEMENTS[i];
      var li = document.createElement("li");
      li.className = "ach";
      li.innerHTML = '<span class="ach__mark" aria-hidden="true">★</span>' +
        '<div class="ach__text"><p class="ach__name">' + a.name + '</p><p class="ach__desc">' + a.desc + ' +2% coins</p></div>';
      achList.appendChild(li);
      achEls.push(li);
    }
  }

  function render() {
    if (state.coins > state.bestCoins) state.bestCoins = state.coins;
    checkAchievements();
    applySceneTheme();

    var now = Date.now();
    setText(coinTotal, fmt(state.coins));
    setText(rateTotal, "+" + fmtRate(totalRate()) + " /sec");
    setText(tapTotal, fmtRate(tapValue()));
    setText(seasonPill, "Season " + (state.seasons + 1));
    setText(multPill, "×" + globalMult().toFixed(2));

    var rushOn = now < state.rushUntil;
    rushPill.hidden = !rushOn;
    if (rushOn) setText(rushPillTime, fmtClock(state.rushUntil - now));

    var lastOwned = -1;
    var openCount = 0;
    for (var i = 0; i < BUILDINGS.length; i++) {
      if (state.levels[i] > 0) { lastOwned = i; openCount += 1; }
    }
    for (var j = 0; j < BUILDINGS.length; j++) window.LC.renderCard(j, lastOwned);

    // Next purchase strip: keeps the next shop action readable without opening a sheet or scrolling.
    var nextBuy = $("next-buy");
    if (nextBuy) {
      var nb = -1, nbLabel = "";
      for (var n = 0; n < BUILDINGS.length; n++) {
        if (state.levels[n] === 0 && (n === 0 || isUnlocked(n))) {
          nb = n;
          nbLabel = (n === 0 ? "Build " : "Open ") + BUILDINGS[n].name;
          break;
        }
      }
      if (nb === -1) {
        var bestCost = Infinity;
        for (var u = 0; u < BUILDINGS.length; u++) {
          if (state.levels[u] > 0 && upgradeCost(u) < bestCost) { bestCost = upgradeCost(u); nb = u; nbLabel = "Upgrade " + BUILDINGS[u].name; }
        }
      }
      if (nb >= 0) {
        var nbCost = upgradeCost(nb), nbCan = state.coins >= nbCost;
        nextBuy.hidden = false;
        nextBuy.disabled = !nbCan;
        nextBuy.dataset.i = String(nb);
        nextBuy.innerHTML = '<span class="next-buy__label">Next: ' + nbLabel + '</span>' +
          '<span class="next-buy__cost">' + fmt(nbCost) + ' coins</span>';
        nextBuy.setAttribute("aria-label", "Next purchase: " + nbLabel + ", " + fmt(nbCost) + " coins." + (nbCan ? " Buy now." : " Tap the town to earn coins."));
      } else {
        nextBuy.hidden = true;
      }
    }

    var lvCount = totalLevels();
    setText(shopsNote, openCount === 0
      ? "No shops yet"
      : openCount + (openCount === 1 ? " shop open" : " shops open") + " · " + lvCount + (lvCount === 1 ? " level" : " levels"));

    // Milestones
    var tl = lvCount;
    var nextIdx = -1;
    var earned = [];
    for (var m = 0; m < MILESTONES.length; m++) {
      if (state.milestones[m]) earned.push(MILESTONES[m]);
      else if (nextIdx === -1) nextIdx = m;
    }
    if (nextIdx === -1) {
      setText(milesNext, "Every town milestone is done. All coin bonuses are active.");
      milesBar.hidden = true;
    } else {
      var ms = MILESTONES[nextIdx];
      milesBar.hidden = false;
      setText(milesNext, "Next: " + ms.name + " — reach " + ms.levels + " total shop levels for +" + Math.round(ms.bonus * 100) + "% coins. You have " + tl + ".");
      milesFill.style.width = Math.min(100, tl / ms.levels * 100) + "%";
    }
    setText(milesDone, earned.length
      ? earned.length + " of " + MILESTONES.length + " earned (" + earned.map(function (e) { return e.name + " +" + Math.round(e.bonus * 100) + "%"; }).join(", ") + "). Bonuses stay forever."
      : "No milestones yet. Every shop level counts toward the first one.");

    // Town event
    var ev = currentEvent();
    var goal = Math.min(ev.goal, state.event.goal);
    var goalDone = goal >= ev.goal;
    setText(eventTitle, ev.name);
    setText(eventBlurb, ev.blurb);
    setText(eventBonus, ev.bonusText);
    setText(eventGoalText, ev.goalText);
    setText(eventGoalCount, goal + "/" + ev.goal);
    eventGoalFill.style.width = Math.min(100, goal / ev.goal * 100) + "%";
    setText(eventTimer, "New event in " + fmtShort((nextEventAt(now) - now) / 1000));
    if (state.event.claimed) {
      eventClaim.disabled = true;
      setText(eventClaim, "Reward claimed. Come back next week.");
    } else if (goalDone) {
      eventClaim.disabled = false;
      setText(eventClaim, "Claim " + fmt(eventReward()) + " coins");
    } else {
      eventClaim.disabled = true;
      setText(eventClaim, "Keep going");
    }
    setText(eventShopName, ev.shopName);
    var sl = state.event.shopLevel;
    setText(eventShopNote, sl >= EVENT_SHOP_MAX
      ? "Maxed for this week. " + ev.shopDesc + "."
      : "This week only. " + ev.shopDesc + " (Lv " + sl + "/" + EVENT_SHOP_MAX + ").");
    if (sl >= EVENT_SHOP_MAX) {
      eventShopBtn.disabled = true;
      setText(eventShopLabel, "Maxed");
      setText(eventShopCost, "Max");
    } else {
      var sc = eventShopPrice();
      setText(eventShopLabel, "Buy");
      setText(eventShopCost, fmt(sc));
      eventShopBtn.disabled = state.coins < sc;
    }

    // Perks
    for (var p = 0; p < PERKS.length; p++) {
      var pk = PERKS[p];
      var plvl = state.perks[pk.id] || 0;
      var lvlEl = pk.id === "tap" ? perkTapLvl : perkOfflineLvl;
      var pbtn = pk.id === "tap" ? perkTapBtn : perkOfflineBtn;
      var plabel = pk.id === "tap" ? perkTapLabel : perkOfflineLabel;
      var pcostEl = pk.id === "tap" ? perkTapCost : perkOfflineCost;
      setText(lvlEl, "Lv " + plvl + "/" + PERK_MAX);
      if (plvl >= PERK_MAX) {
        pbtn.disabled = true;
        setText(plabel, "Maxed");
        setText(pcostEl, "Max");
      } else {
        var pc = perkCost(pk.id);
        setText(plabel, "Buy");
        setText(pcostEl, fmt(pc));
        pbtn.disabled = state.coins < pc;
      }
    }
    if (rushOn) {
      rushBtn.disabled = true;
      setText(rushBtn, "Rush Hour on · " + fmtClock(state.rushUntil - now));
      setText(rushNote, "Double coins right now. Ends in " + fmtClock(state.rushUntil - now) + ".");
    } else if (now < state.rushReadyAt) {
      rushBtn.disabled = true;
      setText(rushBtn, "Ready in " + fmtClock(state.rushReadyAt - now));
      setText(rushNote, "Double coins for 2 minutes. Free. Ready again in " + fmtClock(state.rushReadyAt - now) + ".");
    } else {
      rushBtn.disabled = false;
      setText(rushBtn, "Start Rush Hour");
      setText(rushNote, "Double coins for 2 minutes. Free, ready again after a short rest.");
    }

    // Achievements
    var doneCount = 0;
    for (var a = 0; a < ACHIEVEMENTS.length; a++) {
      if (state.achievements[a]) doneCount += 1;
      if (achEls[a]) achEls[a].classList.toggle("is-done", !!state.achievements[a]);
    }
    setText(achNote, doneCount + " of " + ACHIEVEMENTS.length + " done. Each one adds +2% coins forever.");

    // New Season
    var seasonOpen = state.seasons > 0 || state.levels[SEASON_UNLOCK_INDEX] > 0;
    if (!seasonOpen) {
      var sup = BUILDINGS[SEASON_UNLOCK_INDEX].name;
      setText(seasonText, "A New Season opens once you build the " + sup + ". Then you can start fresh for a permanent coin boost.");
      setText(seasonPreview, "Build the " + sup + " to open it. It costs " + fmt(BUILDINGS[SEASON_UNLOCK_INDEX].baseCost) + " coins after " + BUILDINGS[SEASON_UNLOCK_INDEX - 1].name + " reaches level " + UNLOCK_LEVEL + ".");
      seasonBtn.disabled = true;
      setText(seasonBtn, "Opens with the Supper Club");
    } else {
      var before = globalMult();
      var after = (1 + SEASON_BONUS * (state.seasons + 1)) * (1 + milestoneBonus()) * (1 + achievementBonus()) * (1 + eventShopBonus()) * currentEvent().coinMult;
      setText(seasonText, "Start fresh: your coins, shops, managers and upgrades reset to zero. In return, every coin you earn from now on gets a permanent boost. Each season you finish adds +25% to all coins, forever.");
      setText(seasonPreview, "Season " + (state.seasons + 1) + " gives ×" + before.toFixed(2) + " coins now. After a reset, Season " + (state.seasons + 2) + " will give ×" + after.toFixed(2) + ". Your milestones, achievements and perks stay.");
      seasonBtn.disabled = false;
      setText(seasonBtn, "Start Season " + (state.seasons + 2));
    }
  }

  // ── Scene ────────────────────────────────────────────────────────
  function applySceneTheme() {
    var ev = currentEvent();
    var h = new Date().getHours();
    var dusk = h >= 18 || h < 6;
    if (ev.id === lastEventId && dusk === lastDusk) return;
    lastEventId = ev.id;
    lastDusk = dusk;
    sceneWrap.setAttribute("data-event", ev.id);
    sceneWrap.classList.toggle("is-dusk", dusk);
    setText(sceneEventName, ev.name);
    sceneEventIcon.setAttribute("href", "#" + ev.icon);
    eventIconUse.setAttribute("href", "#" + ev.icon);
  }

  function scenePoint(vx, vy) {
    var r = sceneWrap.getBoundingClientRect();
    var scale = Math.max(r.width / 1000, r.height / 560);
    return {
      x: (r.width - 1000 * scale) / 2 + vx * scale,
      y: (r.height - 560 * scale) / 2 + vy * scale
    };
  }

  function burstAtBuilding(i, tier) {
    var pt = scenePoint(BLDG_X[i], BLDG_Y - 70);
    var ring = document.createElement("span");
    ring.className = "burst";
    ring.style.left = pt.x + "px";
    ring.style.top = pt.y + "px";
    sceneFloats.appendChild(ring);
    setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 700);
    sparkAt(sceneFloats, pt.x, pt.y, 5 + tier);
  }

  function popBuilding(g) {
    g.classList.remove("is-popping");
    void g.getBoundingClientRect();
    g.classList.add("is-popping");
    setTimeout(function () { g.classList.remove("is-popping"); }, 640);
  }

  function updateScene() {
    for (var i = 0; i < BUILDINGS.length; i++) {
      var g = sceneEls[i];
      if (!g) continue;
      var lvl = state.levels[i];
      var built = lvl > 0;
      var tier = tierFor(lvl);
      g.classList.toggle("is-built", built);
      g.setAttribute("data-tier", String(tier));
      if (tier > prevTiers[i]) {
        prevTiers[i] = tier;
        popBuilding(g);
        if (built) burstAtBuilding(i, tier);
      } else {
        prevTiers[i] = tier;
      }
    }
  }

  function checkAchievements() {
    return window.LC && window.LC.checkAchievements ? window.LC.checkAchievements() : false;
  }

  window.LC = {
    SAVE_KEY: SAVE_KEY, UNLOCK_LEVEL: UNLOCK_LEVEL, SEASON_BONUS: SEASON_BONUS, SEASON_UNLOCK_INDEX: SEASON_UNLOCK_INDEX,
    OFFLINE_MIN_SECONDS: OFFLINE_MIN_SECONDS, EVENT_SHOP_STEP: EVENT_SHOP_STEP, EVENT_SHOP_MAX: EVENT_SHOP_MAX,
    PERK_MAX: PERK_MAX, RUSH_MS: RUSH_MS, RUSH_GAP_MS: RUSH_GAP_MS,
    EVENTS: EVENTS, ACHIEVEMENTS: ACHIEVEMENTS, PERKS: PERKS, BUILDINGS: BUILDINGS, MILESTONES: MILESTONES,
    state: state, $: $,
    fmt: fmt, fmtRate: fmtRate, fmtTime: fmtTime, fmtClock: fmtClock,
    milestoneBonus: milestoneBonus, achievementBonus: achievementBonus, eventShopBonus: eventShopBonus,
    globalMult: globalMult, chainBoost: chainBoost, rate: rate, totalBaseRate: totalBaseRate, totalRate: totalRate,
    tapValue: tapValue, offlineMult: offlineMult, upgradeCost: upgradeCost, managerCost: managerCost,
    isUnlocked: isUnlocked, totalLevels: totalLevels, maxLevel: maxLevel, tierFor: tierFor,
    eventWeek: eventWeek, eventIndex: eventIndex, currentEvent: currentEvent, nextEventAt: nextEventAt, syncEvent: syncEvent,
    eventReward: eventReward, eventShopPrice: eventShopPrice, perkCost: perkCost, rushActive: rushActive,
    freshState: freshState, copyState: copyState, loadState: loadState, save: save,
    setText: setText, bounce: bounce, floatAt: floatAt, sparkAt: sparkAt, rippleAt: rippleAt, toast: toast,
    openModal: openModal, closeModal: closeModal,
    render: render, updateScene: updateScene, scenePoint: scenePoint, buildAchievements: buildAchievements, applySceneTheme: applySceneTheme,
    coinTotal: coinTotal, rateTotal: rateTotal, tapTotal: tapTotal, seasonPill: seasonPill, multPill: multPill, rushPill: rushPill, rushPillTime: rushPillTime,
    hintEl: hintEl, hintClose: hintClose, sceneWrap: sceneWrap, sceneFloats: sceneFloats,
    eventClaim: eventClaim, eventShopBtn: eventShopBtn, eventShopLabel: eventShopLabel, eventShopCost: eventShopCost,
    perkTapBtn: perkTapBtn, perkOfflineBtn: perkOfflineBtn, rushBtn: rushBtn,
    seasonBtn: seasonBtn, seasonText: seasonText, seasonModal: seasonModal, seasonModalText: seasonModalText, seasonConfirm: seasonConfirm, seasonCancel: seasonCancel, seasonCancelX: seasonCancelX,
    helpBtn: helpBtn, helpModal: helpModal, helpClose: helpClose, helpDone: helpDone,
    settingsBtn: settingsBtn, settingsModal: settingsModal, settingsClose: settingsClose,
    resetStart: resetStart, resetConfirm: resetConfirm, resetCancel: resetCancel, resetErase: resetErase,
    awayModal: awayModal, awayTime: awayTime, awayCoins: awayCoins, awayBtn: awayBtn,
    shopsEl: shopsEl, cardEls: cardEls, sceneEls: sceneEls, prevTiers: prevTiers, achEls: achEls
  };
})();
