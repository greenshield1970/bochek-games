/* Lake Country — a small idle town builder. Plain JavaScript, no build step. */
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
    { levels: 240, name: "Grand Lake Light",        bonus: 0.60 }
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
      hintDone: false,
      totalTaps: 0,
      lastSeen: Date.now()
    };
  }

  var state = freshState();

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

  // ── Derived numbers ──────────────────────────────────────────────
  function milestoneBonus() {
    var b = 0;
    for (var i = 0; i < MILESTONES.length; i++) if (state.milestones[i]) b += MILESTONES[i].bonus;
    return b;
  }
  function globalMult() {
    return (1 + SEASON_BONUS * state.seasons) * (1 + milestoneBonus());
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
    return (1 + TAP_RATE_SHARE * totalBaseRate()) * globalMult();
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

  // ── DOM refs ─────────────────────────────────────────────────────
  var $ = function (id) { return document.getElementById(id); };
  var coinTotal = $("coin-total");
  var rateTotal = $("rate-total");
  var tapTotal = $("tap-total");
  var seasonPill = $("season-pill");
  var multPill = $("mult-pill");
  var hintEl = $("hint");
  var hintClose = $("hint-close");
  var sceneWrap = $("scene-wrap");
  var sceneFloats = $("scene-floats");
  var shopsEl = $("shops");
  var shopsNote = $("shops-note");
  var milesNext = $("miles-next");
  var milesBar = $("miles-bar");
  var milesFill = $("miles-fill");
  var milesDone = $("miles-done");
  var seasonText = $("season-text");
  var seasonPreview = $("season-preview");
  var seasonBtn = $("season-btn");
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
  var lastFocus = null;
  var awayGain = 0;

  // ── Small helpers ────────────────────────────────────────────────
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

  // ── Cards ────────────────────────────────────────────────────────
  function cardHTML(i) {
    var b = BUILDINGS[i];
    return '' +
      '<article class="shop" data-i="' + i + '">' +
        '<div class="shop__head">' +
          '<span class="shop__badge" aria-hidden="true"><svg viewBox="0 0 32 32"><use href="#ic-' + b.id + '"></use></svg></span>' +
          '<div class="shop__titles">' +
            '<h3 class="shop__name" id="shop-name-' + i + '">' + b.name + '</h3>' +
            '<p class="shop__blurb">' + b.blurb + '</p>' +
          '</div>' +
          '<div class="shop__rate"><span class="shop__rate-num">—</span><span class="shop__rate-unit"></span></div>' +
        '</div>' +
        '<div class="shop__info">' +
          '<span class="shop__level"></span>' +
          '<span class="shop__chain"></span>' +
          '<button type="button" class="shop__pile"><span class="shop__pile-dot" aria-hidden="true"></span>Collect <b>0</b></button>' +
        '</div>' +
        '<div class="shop__prog" hidden>' +
          '<p class="shop__prog-text"></p>' +
          '<div class="bar"><span class="bar__fill"></span></div>' +
        '</div>' +
        '<div class="shop__actions">' +
          '<button type="button" class="btn btn--buy"><span class="btn__label">Build</span><span class="btn__cost">0</span></button>' +
          '<button type="button" class="btn btn--hire"><span class="btn__label">Hire manager</span><span class="btn__cost">0</span></button>' +
          '<span class="shop__auto">Manager hired · earns on its own</span>' +
        '</div>' +
      '</article>';
  }

  function buildCards() {
    for (var i = 0; i < BUILDINGS.length; i++) {
      shopsEl.insertAdjacentHTML("beforeend", cardHTML(i));
      var el = shopsEl.lastElementChild;
      cardEls.push({
        root: el,
        badge: el.querySelector(".shop__badge"),
        rateNum: el.querySelector(".shop__rate-num"),
        rateUnit: el.querySelector(".shop__rate-unit"),
        level: el.querySelector(".shop__level"),
        chain: el.querySelector(".shop__chain"),
        pile: el.querySelector(".shop__pile"),
        pileNum: el.querySelector(".shop__pile b"),
        prog: el.querySelector(".shop__prog"),
        progText: el.querySelector(".shop__prog-text"),
        fill: el.querySelector(".bar__fill"),
        actions: el.querySelector(".shop__actions"),
        buy: el.querySelector(".btn--buy"),
        buyLabel: el.querySelector(".btn--buy .btn__label"),
        buyCost: el.querySelector(".btn--buy .btn__cost"),
        hire: el.querySelector(".btn--hire"),
        hireCost: el.querySelector(".btn--hire .btn__cost"),
        auto: el.querySelector(".shop__auto")
      });
    }
  }

  function renderCard(i, lastOwned) {
    var b = BUILDINGS[i];
    var c = cardEls[i];
    var lvl = state.levels[i];
    var owned = lvl > 0;
    var unlocked = isUnlocked(i);
    var shown = owned || i === 0 || i === lastOwned + 1;

    c.root.classList.toggle("is-hidden", !shown);
    c.root.classList.toggle("is-owned", owned);
    c.root.classList.toggle("is-locked", !owned && !unlocked);

    c.rateNum.textContent = owned ? fmtRate(rate(i)) : "—";
    c.rateUnit.textContent = owned ? "/sec" : "";

    if (owned) c.level.textContent = "Level " + lvl;
    else c.level.textContent = unlocked ? "Ready to build" : "Locked";

    var chainText = "";
    if (owned) {
      if (i === 0) chainText = "Start of the chain";
      else chainText = "Chain boost +" + Math.round(chainBoost(i) * 100) + "% from " + BUILDINGS[i - 1].name;
    } else if (!unlocked) {
      chainText = "Opens after " + BUILDINGS[i - 1].name;
    }
    c.chain.textContent = chainText;

    // Pending pile (only for shops without a manager)
    var showPile = owned && !state.managers[i] && state.pending[i] >= 1;
    c.pile.classList.toggle("is-on", showPile);
    if (showPile) c.pileNum.textContent = fmt(state.pending[i]);
    c.root.classList.toggle("is-collectable", showPile);

    // Progress bar
    var showProg = false;
    var pct = 0;
    var progText = "";
    if (!owned) {
      if (!unlocked) {
        showProg = true;
        var prev = state.levels[i - 1];
        pct = Math.min(100, prev / UNLOCK_LEVEL * 100);
        progText = BUILDINGS[i - 1].name + " reaches level " + UNLOCK_LEVEL + " to open this shop (" + prev + "/" + UNLOCK_LEVEL + ")";
      }
    } else if (i === lastOwned) {
      showProg = true;
      if (i === BUILDINGS.length - 1) {
        pct = 100;
        progText = "End of the street. Every level adds more coins.";
      } else if (!isUnlocked(i + 1)) {
        pct = Math.min(100, lvl / UNLOCK_LEVEL * 100);
        progText = BUILDINGS[i + 1].name + " opens at level " + UNLOCK_LEVEL + " (" + lvl + "/" + UNLOCK_LEVEL + ")";
      } else {
        pct = 100;
        progText = BUILDINGS[i + 1].name + " is open. Build it when you are ready.";
      }
    }
    c.prog.hidden = !showProg;
    if (showProg) {
      c.progText.textContent = progText;
      c.fill.style.width = pct + "%";
    }

    // Actions
    c.actions.hidden = !owned && !unlocked;
    if (!owned) {
      c.buyLabel.textContent = i === 0 ? "Build" : "Open";
      c.buyCost.textContent = fmt(upgradeCost(i));
      c.buy.disabled = state.coins < upgradeCost(i);
      c.hire.hidden = true;
      c.hire.style.display = "none";
      c.auto.classList.remove("is-on");
    } else {
      var cost = upgradeCost(i);
      c.buyLabel.textContent = "Upgrade";
      c.buyCost.textContent = fmt(cost);
      c.buy.disabled = state.coins < cost;
      if (state.managers[i]) {
        c.hire.hidden = true;
        c.hire.style.display = "none";
        c.auto.classList.add("is-on");
      } else {
        var mcost = managerCost(i);
        c.hire.hidden = false;
        c.hire.style.display = "";
        c.hireCost.textContent = fmt(mcost);
        c.hire.disabled = state.coins < mcost;
        c.auto.classList.remove("is-on");
      }
    }
  }

  function render() {
    coinTotal.textContent = fmt(state.coins);
    rateTotal.textContent = "+" + fmtRate(totalRate()) + " /sec";
    tapTotal.textContent = fmtRate(tapValue());
    seasonPill.textContent = "Season " + (state.seasons + 1);
    multPill.textContent = "×" + globalMult().toFixed(2);

    var lastOwned = -1;
    var openCount = 0;
    for (var i = 0; i < BUILDINGS.length; i++) {
      if (state.levels[i] > 0) { lastOwned = i; openCount += 1; }
    }
    for (var j = 0; j < BUILDINGS.length; j++) renderCard(j, lastOwned);

    var lvCount = totalLevels();
    shopsNote.textContent = openCount === 0
      ? "No shops yet"
      : openCount + (openCount === 1 ? " shop open" : " shops open") + " · " + lvCount + (lvCount === 1 ? " level" : " levels");

    // Milestones
    var tl = totalLevels();
    var nextIdx = -1;
    var earned = [];
    for (var m = 0; m < MILESTONES.length; m++) {
      if (state.milestones[m]) earned.push(MILESTONES[m]);
      else if (nextIdx === -1) nextIdx = m;
    }
    if (nextIdx === -1) {
      milesNext.textContent = "Every town milestone is done. All coin bonuses are active.";
      milesBar.hidden = true;
    } else {
      var ms = MILESTONES[nextIdx];
      milesBar.hidden = false;
      milesNext.textContent = "Next: " + ms.name + " — reach " + ms.levels + " total shop levels for +" + Math.round(ms.bonus * 100) + "% coins. You have " + tl + ".";
      milesFill.style.width = Math.min(100, tl / ms.levels * 100) + "%";
    }
    milesDone.textContent = earned.length
      ? earned.length + " of " + MILESTONES.length + " earned (" + earned.map(function (e) { return e.name + " +" + Math.round(e.bonus * 100) + "%"; }).join(", ") + "). Bonuses stay forever."
      : "No milestones yet. Every shop level counts toward the first one.";

    // New Season
    var seasonOpen = state.seasons > 0 || state.levels[SEASON_UNLOCK_INDEX] > 0;
    if (!seasonOpen) {
      var sup = BUILDINGS[SEASON_UNLOCK_INDEX].name;
      seasonText.textContent = "A New Season opens once you build the " + sup + ". Then you can start fresh for a permanent coin boost.";
      seasonPreview.textContent = "Build the " + sup + " to open it. It costs " + fmt(BUILDINGS[SEASON_UNLOCK_INDEX].baseCost) + " coins after " + BUILDINGS[SEASON_UNLOCK_INDEX - 1].name + " reaches level " + UNLOCK_LEVEL + ".";
      seasonBtn.disabled = true;
      seasonBtn.textContent = "Opens with the Supper Club";
    } else {
      var before = globalMult();
      var after = (1 + SEASON_BONUS * (state.seasons + 1)) * (1 + milestoneBonus());
      seasonText.textContent = "Start fresh: your coins, shops, managers and upgrades reset to zero. In return, every coin you earn from now on gets a permanent boost. Each season you finish adds +25% to all coins, forever.";
      seasonPreview.textContent = "Season " + (state.seasons + 1) + " gives ×" + before.toFixed(2) + " coins now. After a reset, Season " + (state.seasons + 2) + " will give ×" + after.toFixed(2) + ". Your milestones stay.";
      seasonBtn.disabled = false;
      seasonBtn.textContent = "Start Season " + (state.seasons + 2);
    }
  }

  function updateScene(popIndex) {
    for (var i = 0; i < BUILDINGS.length; i++) {
      var g = sceneEls[i];
      if (!g) continue;
      var lvl = state.levels[i];
      var built = lvl > 0;
      g.classList.toggle("is-built", built);
      g.setAttribute("data-tier", String(lvl >= 10 ? 3 : lvl >= 5 ? 2 : built ? 1 : 0));
      if (popIndex === i && built) {
        g.classList.remove("is-popping");
        void g.getBoundingClientRect();
        g.classList.add("is-popping");
        (function (el) { setTimeout(function () { el.classList.remove("is-popping"); }, 620); })(g);
      }
    }
  }

  // ── Actions ──────────────────────────────────────────────────────
  function checkMilestones() {
    var tl = totalLevels();
    var changed = false;
    for (var m = 0; m < MILESTONES.length; m++) {
      if (!state.milestones[m] && tl >= MILESTONES[m].levels) {
        state.milestones[m] = true;
        changed = true;
        toast("Milestone: " + MILESTONES[m].name + "! All coins +" + Math.round(MILESTONES[m].bonus * 100) + "% forever.");
      }
    }
    return changed;
  }

  function hideHint() {
    if (state.hintDone) return;
    state.hintDone = true;
    hintEl.hidden = true;
    save();
  }

  function buy(i) {
    var cost = upgradeCost(i);
    if (state.coins < cost) return;
    if (i > 0 && state.levels[i] === 0 && !isUnlocked(i)) return;
    state.coins -= cost;
    var was = state.levels[i];
    state.levels[i] += 1;
    bounce(cardEls[i].root, "is-bouncing");
    updateScene(was === 0 ? i : -1);
    if (was === 0) {
      toast(i === 0 ? "The Farm Stand is open!" : BUILDINGS[i].name + " is open for business!");
      if (i === SEASON_UNLOCK_INDEX) toast("New Season is now open below. It is always your choice.");
    }
    if (state.levels[i] === UNLOCK_LEVEL && i < BUILDINGS.length - 1) {
      toast(BUILDINGS[i + 1].name + " is ready to build!");
    }
    checkMilestones();
    if (state.levels[1] > 0) hideHint();
    save();
    render();
  }

  function hire(i) {
    if (state.managers[i]) return;
    var cost = managerCost(i);
    if (state.coins < cost) return;
    state.coins -= cost;
    state.managers[i] = true;
    if (state.pending[i] > 0) { state.coins += state.pending[i]; state.pending[i] = 0; }
    bounce(cardEls[i].root, "is-bouncing");
    toast(BUILDINGS[i].name + " has a manager now. It earns on its own.");
    save();
    render();
  }

  function collect(i, ev) {
    var amt = state.pending[i];
    if (!(amt > 0)) return;
    state.pending[i] = 0;
    state.coins += amt;
    var el = cardEls[i].root;
    var x = el.offsetWidth - 46;
    var y = 22;
    if (ev && typeof ev.clientX === "number" && ev.clientX !== 0) {
      var r = el.getBoundingClientRect();
      x = ev.clientX - r.left;
      y = ev.clientY - r.top;
    }
    floatAt(el, "+" + fmt(amt), x, y, false);
    bounce(el, "is-bouncing");
    save();
    render();
  }

  function tapScene(x, y) {
    var gain = tapValue();
    state.coins += gain;
    state.totalTaps += 1;
    var collected = 0;
    for (var i = 0; i < BUILDINGS.length; i++) {
      if (state.levels[i] > 0 && !state.managers[i] && state.pending[i] > 0) {
        collected += state.pending[i];
        state.pending[i] = 0;
      }
    }
    state.coins += collected;
    bounce(sceneWrap, "is-bouncing");
    floatAt(sceneFloats, "+" + fmtRate(gain), x, y, true);
    if (collected >= 1) floatAt(sceneFloats, "Collected +" + fmt(collected), x, y - 36, false);
  }

  // ── Offline earnings (no cap) ────────────────────────────────────
  function settleAway(seconds) {
    if (!(seconds > 0)) return;
    var gain = totalRate() * seconds;
    if (gain > 0) {
      state.coins += gain;
      if (seconds >= OFFLINE_MIN_SECONDS) {
        awayGain = gain;
        awayTime.textContent = fmtTime(seconds);
        awayCoins.textContent = "+" + fmt(gain) + " coins";
        awayBtn.textContent = "Collect " + fmt(gain) + " coins";
        openModal(awayModal, awayBtn);
      }
    }
    save();
    render();
  }

  awayBtn.addEventListener("click", function () {
    closeModal(awayModal);
    if (awayGain > 0) {
      floatAt(sceneFloats, "+" + fmt(awayGain), sceneWrap.offsetWidth / 2, sceneWrap.offsetHeight / 2, true);
    }
    awayGain = 0;
    bounce(sceneWrap, "is-bouncing");
  });

  // ── New Season ───────────────────────────────────────────────────
  function globalMultAfterReset() {
    return (1 + SEASON_BONUS * (state.seasons + 1)) * (1 + milestoneBonus());
  }

  seasonBtn.addEventListener("click", function () {
    if (state.seasons === 0 && state.levels[SEASON_UNLOCK_INDEX] === 0) return;
    var next = state.seasons + 2;
    seasonModalText.textContent = "Starting Season " + next + " resets your coins, shops, managers and upgrades to zero. In return, every coin you earn goes from ×" + globalMult().toFixed(2) + " to ×" + globalMultAfterReset().toFixed(2) + ".";
    openModal(seasonModal, seasonConfirm);
  });

  function closeSeasonModal() { closeModal(seasonModal); }
  seasonCancel.addEventListener("click", closeSeasonModal);
  seasonCancelX.addEventListener("click", closeSeasonModal);

  seasonConfirm.addEventListener("click", function () {
    state.seasons += 1;
    state.coins = 0;
    state.levels = BUILDINGS.map(function () { return 0; });
    state.managers = BUILDINGS.map(function () { return false; });
    state.pending = BUILDINGS.map(function () { return 0; });
    closeModal(seasonModal);
    updateScene(-1);
    render();
    save();
    toast("Season " + (state.seasons + 1) + " has begun! All coins are now ×" + globalMult().toFixed(2) + ".");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // ── Settings and reset save ──────────────────────────────────────
  settingsBtn.addEventListener("click", function () {
    resetConfirm.hidden = true;
    resetStart.hidden = false;
    openModal(settingsModal, settingsClose);
  });
  settingsClose.addEventListener("click", function () { closeModal(settingsModal); });
  resetStart.addEventListener("click", function () {
    resetStart.hidden = true;
    resetConfirm.hidden = false;
    resetCancel.focus();
  });
  resetCancel.addEventListener("click", function () {
    resetConfirm.hidden = true;
    resetStart.hidden = false;
    resetStart.focus();
  });
  resetErase.addEventListener("click", function () {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    state = freshState();
    updateScene(-1);
    hintEl.hidden = false;
    closeModal(settingsModal);
    render();
    save();
    toast("Town reset. A fresh start by the lake.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!settingsModal.hidden) closeModal(settingsModal);
    if (!seasonModal.hidden) closeModal(seasonModal);
    if (!awayModal.hidden) closeModal(awayModal);
  });

  // ── Input on cards and scene ─────────────────────────────────────
  shopsEl.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("button") : null;
    var card = e.target.closest ? e.target.closest(".shop") : null;
    if (!card) return;
    var i = Number(card.getAttribute("data-i"));
    if (btn && btn.classList.contains("btn--buy")) { buy(i); return; }
    if (btn && btn.classList.contains("btn--hire")) { hire(i); return; }
    if (btn && btn.classList.contains("shop__pile")) { collect(i, e); return; }
    // Tapping the rest of the card collects its pile.
    collect(i, e);
  });

  sceneWrap.addEventListener("click", function (e) {
    var r = sceneWrap.getBoundingClientRect();
    tapScene(e.clientX - r.left, e.clientY - r.top);
  });
  sceneWrap.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      var r = sceneWrap.getBoundingClientRect();
      tapScene(r.width / 2, r.height * 0.55);
    }
  });

  hintClose.addEventListener("click", function (e) {
    e.stopPropagation();
    hideHint();
  });

  // ── Game loop ────────────────────────────────────────────────────
  var lastTick = performance.now();

  function advance(dt) {
    for (var i = 0; i < BUILDINGS.length; i++) {
      if (state.levels[i] <= 0) continue;
      var gain = rate(i) * dt;
      if (state.managers[i]) state.coins += gain;
      else state.pending[i] += gain;
    }
  }

  function tick(now) {
    if (document.hidden) {
      lastTick = now;
      requestAnimationFrame(tick);
      return;
    }
    var elapsed = (now - lastTick) / 1000;
    lastTick = now;
    if (elapsed > 5) {
      // Tab slept or the computer woke up: treat it like time away.
      settleAway(elapsed);
    } else if (elapsed > 0) {
      advance(elapsed);
    }
    render();
    requestAnimationFrame(tick);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      save();
    } else {
      var gap = (Date.now() - state.lastSeen) / 1000;
      lastTick = performance.now();
      if (gap > 0) settleAway(gap);
    }
  });

  window.addEventListener("pagehide", function () { save(); });

  // ── Start ────────────────────────────────────────────────────────
  function init() {
    buildCards();
    for (var i = 0; i < BUILDINGS.length; i++) {
      var g = document.querySelector('.bldg[data-id="' + BUILDINGS[i].id + '"]');
      if (g) sceneEls.push(g);
    }

    var loaded = loadState();
    var awaySeconds = 0;
    if (loaded) {
      state = loaded;
      var now = Date.now();
      awaySeconds = Math.max(0, (now - state.lastSeen) / 1000);
      state.lastSeen = now;
    } else {
      state = freshState();
    }

    hintEl.hidden = state.hintDone;
    updateScene(-1);
    render();

    if (awaySeconds >= 1) settleAway(awaySeconds);
    else save();

    requestAnimationFrame(tick);
    setInterval(function () { if (!document.hidden) save(); }, 3000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
