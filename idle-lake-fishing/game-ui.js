/* Idle Lake Fishing — screen code: lake scene, bite spots, catch popups, sheets, sounds and the game loop. */
(function () {
  "use strict";
  var T = window.LakeCore;
  var A = window.LakeArt;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function pct(x) { return (Math.max(0, Math.min(1, x)) * 100).toFixed(1) + "%"; }
  function ic(id, cls) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : "") + '><use href="#' + id + '"></use></svg>';
  }
  function durText(sec) {
    sec = Math.floor(sec);
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + " h " + m + " m";
    if (m > 0) return m + " m " + s + " s";
    return s + " s";
  }
  function seasonStars(stars) {
    if (stars <= 0) return '<span class="is-off">★</span>';
    return "★".repeat(Math.min(stars, 8)) + (stars > 8 ? " +" + (stars - 8) : "");
  }

  var els = {};
  var sheetKind = null;
  var sheetData = {};
  var spotState = { dock: "", boat: "" };
  var toastTimer = 0;
  var tipAt = 0;
  var soundOn = true;
  var actx = null;
  var dirty = false;
  var saveTimer = 0;

  // ---- Sound. Small synth blips, fully optional, never in the way of play. ----

  function audioCtx() {
    if (!soundOn) return null;
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      if (!actx) actx = new C();
      if (actx.state === "suspended") actx.resume();
      return actx;
    } catch (e) { return null; }
  }

  function beep(freq, at, dur, type, vol) {
    var c = audioCtx();
    if (!c) return;
    try {
      var t = c.currentTime + at;
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.06, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.04);
    } catch (e) { /* sound never blocks play */ }
  }

  function sfx(kind) {
    if (!soundOn) return;
    try {
      if (kind === "plop") { beep(540, 0, 0.09, "sine", 0.06); beep(280, 0.05, 0.13, "sine", 0.05); }
      else if (kind === "catch") { beep(660, 0, 0.08, "triangle", 0.06); beep(880, 0.07, 0.13, "triangle", 0.06); }
      else if (kind === "coins") { beep(988, 0, 0.07, "square", 0.025); beep(1319, 0.07, 0.14, "square", 0.025); }
      else if (kind === "up") { beep(523, 0, 0.09, "triangle", 0.06); beep(659, 0.08, 0.09, "triangle", 0.06); beep(784, 0.16, 0.16, "triangle", 0.06); }
      else if (kind === "season") { [523, 659, 784, 1047].forEach(function (f, i) { beep(f, i * 0.09, 0.2, "triangle", 0.055); }); }
    } catch (e) { /* ignore */ }
  }

  // ---- Toast, popups and floats ----

  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove("is-show"); }, 2500);
  }

  function popCoins() {
    els.coinChip.classList.remove("is-pop");
    void els.coinChip.offsetWidth;
    els.coinChip.classList.add("is-pop");
  }

  function floatNote(text) {
    var s = document.createElement("span");
    s.className = "float-note";
    s.textContent = text;
    els.pondPanel.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 1200);
  }

  function showCatchPopup(ev) {
    var f = T.FISH_BY_ID[ev.id];
    var R = T.RARITY[f.rarity];
    els.catchPop.innerHTML =
      (ev.isNew ? '<span class="catch-pop__new">NEW</span>' : "") +
      '<span class="catch-pop__art">' + A.fish(ev.id) + "</span>" +
      '<span class="catch-pop__name">' + esc(f.name) + "</span>" +
      '<span class="catch-pop__meta"><span>' + esc(R.label) + '</span><span class="catch-pop__val">+' + T.fmt(ev.value) + "</span>" + (ev.auto ? "<span>· helper</span>" : "") + "</span>";
    els.catchPop.classList.remove("is-show");
    void els.catchPop.offsetWidth;
    els.catchPop.classList.add("is-show");
  }

  function nudgeSpot(spot) {
    var el = spot === "dock" ? els.spotDock : els.spotBoat;
    el.classList.remove("is-pop");
    void el.offsetWidth;
    el.classList.add("is-pop");
    setTimeout(function () { el.classList.remove("is-pop"); }, 340);
  }

  // ---- Scene rendering ----

  function renderScene() {
    els.sceneArt.innerHTML = A.lakeScene();
    els.dockBobber.innerHTML = A.bobber();
    els.boatBobber.innerHTML = A.bobber();
    renderBoat();
  }

  function renderBoat() {
    els.boatArt.innerHTML = T.state.boat >= 1 ? A.boat(T.state.boat) : "";
    spotState.boat = "";
  }

  // ---- Live updates ----

  function bestFishId() {
    var best = null;
    T.FISH.forEach(function (f) {
      if ((T.state.caughtById[f.id] || 0) > 0 && (!best || f.value > best.value)) best = f;
    });
    return best ? best.id : null;
  }

  function updateSpots() {
    ["dock", "boat"].forEach(function (spot) {
      var st = T.state;
      var rt = T.runtime[spot];
      var locked = spot === "boat" && st.boat < 1;
      var helper = spot === "boat" ? st.helpers.guide : st.helpers.hand;
      var stage = locked ? "locked" : rt.stage;
      var sig = stage + "|" + (helper > 0 ? 1 : 0) + "|" + (locked ? T.boatCost() : 0);
      if (sig === spotState[spot]) return;
      spotState[spot] = sig;
      var el = spot === "dock" ? els.spotDock : els.spotBoat;
      var tag = spot === "dock" ? els.dockTag : els.boatTag;
      var where = spot === "boat" ? "Boat" : "Dock";
      el.classList.toggle("is-locked", locked);
      el.classList.toggle("is-dip", stage === "dip");
      el.classList.toggle("is-bite", stage === "ready");
      var text, label;
      if (locked) {
        text = "Buy boat · " + T.fmt(T.boatCost()) + " coins";
        label = "Boat spot. Tap to see boats.";
      } else if (stage === "ready") {
        text = helper > 0 ? "Bite! Reeling…" : "Bite! Tap!";
        label = where + " bite! Tap to reel it in.";
      } else if (stage === "dip") {
        text = "Something nibbling…";
        label = where + " spot. Something is nibbling.";
      } else {
        text = where + (helper > 0 ? " · helper on duty" : " · waiting");
        label = where + " spot. Waiting for a bite.";
      }
      tag.textContent = text;
      el.setAttribute("aria-label", label);
    });
  }

  function refreshAll() {
    var st = T.state;
    els.coins.textContent = T.fmt(st.coins);
    els.rate.textContent = "≈ +" + T.fmt(T.estimatedPerMin()) + "/min";

    els.seasonLabel.textContent = "Season " + T.seasonNumber();
    els.seasonBonus.textContent = st.stars > 0
      ? "★" + st.stars + " · +" + Math.round(T.seasonsValueBonus() * 100) + "% value"
      : "No stars yet";

    // Sell button
    var n = T.coolerTotal();
    var v = T.coolerValue();
    if (n > 0) {
      els.sellBtn.disabled = false;
      els.sellTitle.textContent = "Sell catch";
      els.sellSub.textContent = n + (n === 1 ? " fish" : " fish") + " · +" + T.fmt(v) + " coins";
    } else {
      els.sellBtn.disabled = true;
      els.sellTitle.textContent = "Cooler is empty";
      els.sellSub.textContent = "Tap a bobbing spot to fill it up";
    }

    // Tiles
    els.rodLevel.textContent = "Rod Lv " + st.rod;
    var helperSum = st.helpers.hand + st.helpers.guide + st.helpers.duck;
    els.helperCount.textContent = helperSum > 0 ? helperSum + (helperSum === 1 ? " helper" : " helpers") : "None yet";
    els.mapCount.textContent = st.hotspots.length + " of " + T.HOTSPOTS.length;
    var kinds = 0;
    T.FISH.forEach(function (f) { if ((st.caughtById[f.id] || 0) > 0) kinds++; });
    els.bookCount.textContent = kinds + " of " + T.FISH.length;
    els.seasonTile.textContent = "Season " + T.seasonNumber() + (st.stars > 0 ? " ★" + st.stars : "");

    var claimable = T.claimableCount();
    els.goalsBadge.hidden = claimable <= 0;
    els.goalsBadge.textContent = String(claimable);
    els.goalsBtn.classList.toggle("is-ready", claimable > 0);
    els.seasonBtn.classList.toggle("is-ready", T.canSeason());

    // Stats
    els.statSeason.textContent = String(T.seasonNumber());
    els.statCaught.textContent = T.fmt(st.totalCaught);
    var best = bestFishId();
    els.statBest.textContent = best ? T.FISH_BY_ID[best].name : "—";
    els.statBest.title = best ? T.FISH_BY_ID[best].name : "";

    // Desk goals
    var goals = T.goalList();
    var open = goals.filter(function (g) { return !g.claimed; }).slice(0, 2);
    if (open.length === 0) {
      els.deskGoals.innerHTML = '<li class="desk-goal"><span class="desk-goal__title">All goals claimed. The lake is proud of you.</span></li>';
    } else {
      els.deskGoals.innerHTML = open.map(function (g) {
        return '<li class="desk-goal">' +
          '<span class="desk-goal__title">' + esc(g.title) + "</span>" +
          '<span class="desk-goal__prog">' + T.fmt(g.have) + " / " + T.fmt(g.need) + "</span>" +
          '<span class="pbar' + (g.raw >= g.need ? " pbar--done" : "") + '"><span class="pbar__fill" style="width:' + pct(g.have / g.need) + '"></span></span>' +
          "</li>";
      }).join("");
    }

    // Gift and sound
    var giftOn = T.giftAvailable();
    els.giftDot.hidden = !giftOn;
    els.giftBtn.classList.toggle("is-ready", giftOn);
    els.soundIcon.setAttribute("href", soundOn ? "#ic-sound" : "#ic-mute");
    els.soundBtn.classList.toggle("is-off", !soundOn);
    els.soundBtn.setAttribute("aria-pressed", soundOn ? "true" : "false");

    updateSpots();
  }

  // ---- Save ----

  function saveNow() { clearTimeout(saveTimer); saveTimer = 0; dirty = false; T.save(); }
  function saveSoon() {
    dirty = true;
    if (saveTimer) return;
    saveTimer = setTimeout(saveNow, 1500);
  }

  // ---- Event drain ----

  function drain() {
    var evs = T.takeEvents();
    if (!evs.length) return;
    var touched = false;
    evs.forEach(function (ev) {
      if (ev.type === "catch") {
        showCatchPopup(ev);
        sfx("catch");
        touched = true;
        if (ev.isNew) toast("New in the fish book: " + T.FISH_BY_ID[ev.id].name + "!");
      } else if (ev.type === "bite") {
        sfx("plop");
      } else if (ev.type === "sell") {
        floatNote("+" + T.fmt(ev.coins) + " coins");
        sfx("coins");
        popCoins();
        touched = true;
      } else if (ev.type === "upgrade") {
        sfx("up");
        if (ev.what === "boat") renderBoat();
        touched = true;
      } else if (ev.type === "hotspot") {
        sfx("up");
        toast("New hotspot: " + ev.name + "! Check the lake map for its bonus.");
        touched = true;
      } else if (ev.type === "season") {
        sfx("season");
        touched = true;
      } else if (ev.type === "goal") {
        sfx("coins");
        popCoins();
        toast("Goal done: " + ev.title + " · +" + T.fmt(ev.reward) + " coins");
        touched = true;
      }
    });
    if (!touched) return;
    refreshAll();
    if (sheetKind) renderSheetKeepScroll();
    saveSoon();
  }

  // ---- Spot taps ----

  function tapSpot(spot) {
    if (spot === "boat" && T.state.boat < 1) { openSheet("upgrades"); return; }
    var rt = T.runtime[spot];
    if (rt.stage === "ready") {
      T.reel(spot, false);
      drain();
      return;
    }
    nudgeSpot(spot);
    var now = Date.now();
    if (now - tipAt > 2600) {
      tipAt = now;
      toast(rt.stage === "dip" ? "Almost! Wait for the bobber to dip." : "Not yet! Watch the bobber for a bite.");
    }
  }

  // ---- Sheets ----

  function openSheet(kind, data) {
    sheetKind = kind;
    sheetData = data || {};
    if (kind === "offline") sheetData.offline = data && data.offline ? data.offline : T.state.pendingOffline;
    if (kind === "offline") T.takeOffline();
    els.modal.hidden = false;
    document.body.classList.add("is-modal");
    renderSheet();
    var body = els.sheet.querySelector(".sheet__body");
    if (body) body.scrollTop = 0;
  }

  function closeSheet() {
    if (!sheetKind) return;
    sheetKind = null;
    sheetData = {};
    els.modal.hidden = true;
    document.body.classList.remove("is-modal");
    els.sheet.innerHTML = "";
    refreshAll();
    saveSoon();
  }

  function renderSheetKeepScroll() {
    var body = els.sheet.querySelector(".sheet__body");
    var top = body ? body.scrollTop : 0;
    renderSheet();
    var next = els.sheet.querySelector(".sheet__body");
    if (next) next.scrollTop = top;
  }

  function renderSheet() {
    if (!sheetKind) return;
    var out = sheetHtml(sheetKind);
    if (!out) return;
    els.sheet.innerHTML =
      '<div class="sheet__head"><h2 id="sheet-title">' + out.title + '</h2>' +
      '<button class="icon-btn sheet__close" type="button" data-action="close" aria-label="Close">' + ic("ic-close") + "</button></div>" +
      '<div class="sheet__body">' + out.body + "</div>" +
      (out.foot ? '<div class="sheet__foot">' + out.foot + "</div>" : "");
  }

  // Sheet content is built in game-ui-sheets.js.
  function sheetHtml(kind) { return window.LakeUISheets.html(kind, sheetData); }

  function onSheetClick(ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest("[data-action]") : null;
    if (!btn || btn.disabled) return;
    var action = btn.getAttribute("data-action");
    if (action === "close") { closeSheet(); return; }
    if (action === "up-rod") { T.buyRod(); drain(); return; }
    if (action === "up-bait") { T.buyBait(); drain(); return; }
    if (action === "up-boat") { T.buyBoat(); drain(); return; }
    if (action.indexOf("helper-") === 0) {
      var hid = action.slice(7);
      T.hireHelper(hid);
      drain();
      if (T.state.helpers[hid] > 0 && T.state.helpers[hid] === 1) {
        var h = T.HELPER_BY_ID[hid];
        toast(h.name + " joined the crew as " + h.role + "!");
      }
      return;
    }
    if (action.indexOf("pin-") === 0) { sheetData.sel = action.slice(4); renderSheetKeepScroll(); return; }
    if (action.indexOf("row-") === 0) { sheetData.sel = action.slice(4); renderSheetKeepScroll(); return; }
    if (action.indexOf("goal-") === 0) { T.claimGoal(action.slice(5)); drain(); return; }
    if (action === "gift-open") {
      var gift = T.claimGift();
      if (gift) { sheetData.gift = gift; sfx("coins"); popCoins(); }
      refreshAll();
      renderSheetKeepScroll();
      saveSoon();
      return;
    }
    if (action === "season-go") {
      if (T.canSeason()) { sheetData.confirm = true; renderSheet(); var b = els.sheet.querySelector(".sheet__body"); if (b) b.scrollTop = b.scrollHeight; }
      return;
    }
    if (action === "season-cancel") { sheetData.confirm = false; renderSheetKeepScroll(); return; }
    if (action === "season-confirm") {
      if (T.startSeason()) {
        drain();
        renderSheet();
      }
      return;
    }
    if (action === "offline-sell") {
      sheetKind = null;
      sheetData = {};
      els.modal.hidden = true;
      document.body.classList.remove("is-modal");
      els.sheet.innerHTML = "";
      T.sellCatch();
      drain();
      refreshAll();
      saveSoon();
      return;
    }
    if (action === "offline-keep") { closeSheet(); return; }
  }

  // ---- Init ----

  function init() {
    els = {
      scene: $("scene"), sceneArt: $("scene-art"), catchPop: $("catch-pop"),
      spotDock: $("spot-dock"), spotBoat: $("spot-boat"), dockBobber: $("dock-bobber"), boatBobber: $("boat-bobber"),
      boatArt: $("boat-art"), dockTag: $("dock-tag"), boatTag: $("boat-tag"),
      sellBtn: $("sell-btn"), sellTitle: $("sell-title"), sellSub: $("sell-sub"), pondPanel: document.querySelector(".pond-panel"),
      pondHint: $("pond-hint"),
      coins: $("coin-count"), rate: $("income-rate"), coinChip: $("coin-chip"),
      seasonLabel: $("season-label"), seasonBonus: $("season-bonus"),
      giftBtn: $("gift-btn"), giftDot: $("gift-dot"),
      soundBtn: $("sound-btn"), soundIcon: $("sound-icon"), helpBtn: $("help-btn"),
      upgradesBtn: $("upgrades-btn"), helpersBtn: $("helpers-btn"), mapBtn: $("map-btn"), bookBtn: $("book-btn"), goalsBtn: $("goals-btn"), seasonBtn: $("season-btn"),
      rodLevel: $("rod-level"), helperCount: $("helper-count"), mapCount: $("map-count"), bookCount: $("book-count"), seasonTile: $("season-tile"),
      goalsBadge: $("goals-badge"),
      statSeason: $("stat-season"), statCaught: $("stat-caught"), statBest: $("stat-best"),
      deskGoals: $("desk-goal-list"),
      toast: $("toast"), modal: $("modal"), sheet: $("sheet")
    };

    var info = T.load();
    soundOn = T.state.sound !== false;

    renderScene();
    refreshAll();

    els.spotDock.addEventListener("click", function () { tapSpot("dock"); });
    els.spotBoat.addEventListener("click", function () { tapSpot("boat"); });
    els.sellBtn.addEventListener("click", function () {
      var coins = T.sellCatch();
      if (coins > 0) { drain(); refreshAll(); saveSoon(); }
    });
    els.upgradesBtn.addEventListener("click", function () { openSheet("upgrades"); });
    els.helpersBtn.addEventListener("click", function () { openSheet("helpers"); });
    els.mapBtn.addEventListener("click", function () { openSheet("map"); });
    els.bookBtn.addEventListener("click", function () { openSheet("book"); });
    els.goalsBtn.addEventListener("click", function () { openSheet("goals"); });
    els.seasonBtn.addEventListener("click", function () { openSheet("season"); });
    els.helpBtn.addEventListener("click", function () { openSheet("help"); });
    els.giftBtn.addEventListener("click", function () { openSheet("gift"); });
    els.soundBtn.addEventListener("click", function () {
      soundOn = !soundOn;
      T.state.sound = soundOn;
      refreshAll();
      saveSoon();
      if (soundOn) sfx("plop");
    });

    els.sheet.addEventListener("click", onSheetClick);
    els.modal.addEventListener("click", function (ev) { if (ev.target === els.modal) closeSheet(); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && sheetKind) closeSheet(); });

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") saveNow();
    });
    window.addEventListener("pagehide", saveNow);
    window.addEventListener("beforeunload", saveNow);

    // First open: show how to play. Returning after a gap: show the catch.
    if (info && info.offline) {
      openSheet("offline", { offline: info.offline });
    } else if (!T.state.seenHelp) {
      T.state.seenHelp = true;
      saveSoon();
      openSheet("help");
    }

    // Main loop
    var last = 0;
    function frame(ts) {
      if (!last) last = ts;
      var dt = (ts - last) / 1000;
      last = ts;
      if (dt > 0) {
        T.tick(dt);
        drain();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // Autosave safety net
    setInterval(function () { if (dirty) saveNow(); }, 4000);

    window.LakeUI = {
      refresh: refreshAll,
      openSheet: openSheet,
      closeSheet: closeSheet,
      toast: toast,
      get sheetKind() { return sheetKind; },
      sfx: sfx
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
