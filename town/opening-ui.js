/* Lake Country — First Morning opening screen. Loads after opening.js.
   Runs only while an opening is in progress; completed and old saves go straight to the town. */
(function () {
  "use strict";

  var O = window.LCOpening;
  if (!O || !O.active) return;

  var $ = function (id) { return document.getElementById(id); };

  function fmt(n) {
    if (!isFinite(n) || n <= 0) return "0";
    if (n < 1000) return String(Math.floor(n));
    return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
  }
  function fmtRate(n) {
    if (!isFinite(n) || n <= 0) return "0";
    if (n < 10) return (Math.floor(n * 10) / 10).toFixed(1).replace(/\.0$/, "");
    return String(Math.floor(n));
  }
  function fmtSec(ms) {
    return Math.max(0, Math.ceil(ms / 1000)) + "s";
  }
  function setText(el, text) {
    if (el && el.__t !== text) { el.textContent = text; el.__t = text; }
  }
  function bounce(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, 460);
  }
  function floatAt(host, text, x, y, big) {
    if (!host) return;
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
    if (!host) return;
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
    if (!host) return;
    var r = document.createElement("span");
    r.className = "ripple";
    r.style.left = x + "px";
    r.style.top = y + "px";
    host.appendChild(r);
    setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 600);
  }
  function toast(text) {
    var toastsEl = $("toasts");
    if (!toastsEl) return;
    var t = document.createElement("div");
    t.className = "toast";
    t.textContent = text;
    toastsEl.appendChild(t);
    while (toastsEl.children.length > 3) toastsEl.removeChild(toastsEl.firstElementChild);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3300);
  }
  var lastFocus = null;
  function openOverlay(overlay, focusEl) {
    lastFocus = document.activeElement;
    overlay.hidden = false;
    requestAnimationFrame(function () { overlay.classList.add("is-open"); });
    document.body.classList.add("modal-open");
    setTimeout(function () { if (focusEl) focusEl.focus(); }, 40);
  }
  function closeOverlay(overlay) {
    overlay.classList.remove("is-open");
    document.body.classList.remove("modal-open");
    setTimeout(function () { overlay.hidden = true; }, 180);
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  // ── DOM refs ─────────────────────────────────────────────────────
  var coinTotal = $("coin-total");
  var rateTotal = $("rate-total");
  var tapTotal = $("tap-total");
  var managerPill = $("manager-pill");
  var openingPill = $("opening-pill");
  var sceneWrap = $("scene-wrap");
  var sceneFloats = $("scene-floats");
  var nextBuy = $("next-buy");
  var farmers = {
    farm: {
      card: $("path-farm"), rate: $("farm-rate"), pending: $("farm-pending"),
      buy: $("farm-buy"), buyLabel: $("farm-buy").querySelector(".btn__label"), cost: $("farm-cost"),
      collect: $("farm-collect"), collectAmt: $("farm-collect-amt"), tip: $("farm-tip")
    },
    dock: {
      card: $("path-dock"), fare: $("dock-fare"), status: $("dock-status"),
      buy: $("dock-buy"), buyLabel: $("dock-buy").querySelector(".btn__label"), cost: $("dock-cost"),
      tour: $("dock-tour"), tip: $("dock-tip")
    }
  };
  var managerEls = {
    maya: {
      card: $("manager-maya"), btn: $("hire-maya"), label: $("hire-maya").querySelector(".btn__label"),
      cost: $("maya-cost"), status: $("maya-status")
    },
    june: {
      card: $("manager-june"), btn: $("hire-june"), label: $("hire-june").querySelector(".btn__label"),
      cost: $("june-cost"), status: $("june-status")
    }
  };
  var managersNote = $("managers-note");
  var openingModal = $("opening-modal");
  var openingModalText = $("opening-modal-text");
  var openingModalStats = $("opening-modal-stats");
  var openingClose = $("opening-modal-x");
  var openingKeep = $("opening-keep");
  var openingReplay = $("opening-replay");

  var sceneEls = {};
  var prevTiers = { farm: 0, dock: 0 };
  var lastTick = performance.now();
  var lastSave = performance.now();

  // ── Scene ────────────────────────────────────────────────────────
  function updateScene(animate) {
    ["farm", "dock"].forEach(function (id) {
      var g = sceneEls[id];
      if (!g) return;
      var st = O.state;
      var lvl = id === "farm" ? st.farmLevel : st.dockLevel;
      var tier = lvl > 0 ? lvl : 0;
      g.classList.toggle("is-built", lvl > 0);
      g.setAttribute("data-tier", String(tier));
      if (animate && tier > prevTiers[id]) {
        g.classList.remove("is-popping");
        void g.getBoundingClientRect();
        g.classList.add("is-popping");
        setTimeout(function () { g.classList.remove("is-popping"); }, 640);
      }
      prevTiers[id] = tier;
    });
  }

  // ── Actions ──────────────────────────────────────────────────────
  function tapTown(x, y) {
    var res = O.tapTown();
    bounce(sceneWrap, "is-bouncing");
    rippleAt(sceneFloats, x, y);
    sparkAt(sceneFloats, x, y, 3);
    floatAt(sceneFloats, "+" + fmtRate(res.gain), x, y, true);
    if (res.collected >= 0.1) floatAt(sceneFloats, "Stand +" + fmt(res.collected), x, y - 36, false);
    render();
  }

  function buyFarm() {
    var res = O.buyFarm();
    if (!res) return;
    updateScene(true);
    bounce(farmers.farm.card, "shop-bounce");
    toast(res.was === 0
      ? "Farm Stand is open! It earns coins over time. Tap the town to collect."
      : "Farm Stand is level " + res.level + ". Income +" + fmtRate(0.6) + " /sec.");
    render();
  }

  function collectFarm() {
    var amt = O.collectFarm();
    if (!amt) return;
    var r = sceneWrap.getBoundingClientRect();
    floatAt(sceneFloats, "+" + fmt(amt), r.width * 0.22, r.height * 0.8, true);
    sparkAt(sceneFloats, r.width * 0.22, r.height * 0.8, 5);
    toast("Collected " + fmt(amt) + " coins from the Farm Stand.");
    render();
  }

  function buyDock() {
    var res = O.buyDock();
    if (!res) return;
    updateScene(true);
    bounce(farmers.dock.card, "shop-bounce");
    toast(res.was === 0
      ? "Boat Tours is open! Start a short tour, then collect the fare."
      : "Boat Tours is level " + res.level + ". Fare +5 coins, tour is faster.");
    render();
  }

  function dockTourClick() {
    var res = O.dockTourClick();
    if (!res) return;
    var r = sceneWrap.getBoundingClientRect();
    if (res.type === "collect") {
      floatAt(sceneFloats, "+" + fmt(res.amount), r.width * 0.64, r.height * 0.64, true);
      sparkAt(sceneFloats, r.width * 0.64, r.height * 0.64, 6);
      bounce(farmers.dock.card, "shop-bounce");
      toast("Lake tour returned: +" + fmt(res.amount) + " coins.");
    } else {
      toast("Boat left the dock. Back in " + fmtSec(res.duration) + ". Tap the town for tips while it is out.");
      bounce(farmers.dock.card, "shop-bounce");
    }
    render();
  }

  function managerBonusSummary(id) {
    var st = O.state;
    if (id === "maya") {
      if (st.farmLevel > 0) return "The Farm Stand now earns +50% and collects its own coins, and each tap earns +1 extra.";
      return "Taps now earn +1 extra, and the Farm Stand bonus starts as soon as you build it.";
    }
    if (st.dockLevel > 0) return "Boat Tours now pay +3 coins and run themselves.";
    return "Boat Tours will pay +3 coins and run themselves as soon as you open the dock.";
  }

  function showOpeningComplete(id) {
    var st = O.state;
    var name = id === "maya" ? "Maya" : "Captain June";
    openingModalText.textContent = "You chose " + name + " as your first manager. " + managerBonusSummary(id);
    openingModalStats.textContent = "Opening: " + st.taps + " taps · Farm Stand Lv " + st.farmLevel + " · Boat Tours Lv " + st.dockLevel + " · " + fmt(st.coins) + " coins left. Keep playing to open your full town.";
    openOverlay(openingModal, openingKeep);
  }

  function hireManager(id) {
    var res = O.hireManager(id);
    if (!res) return;
    bounce(managerEls[id].card, "shop-bounce");
    toast(res.isFirst
      ? (id === "maya" ? "Maya is your first manager." : "Captain June is your first manager.")
      : (id === "maya" ? "Maya joined the team too." : "Captain June joined the team too."));
    render();
    if (res.isFirst) showOpeningComplete(id);
  }

  function enterTown() {
    closeOverlay(openingModal);
    setTimeout(function () { window.location.reload(); }, 190);
  }

  function replayOpening() {
    O.replay();
    updateScene(false);
    closeOverlay(openingModal);
    render();
    toast("Opening reset. A fresh first morning by the lake.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ── Render ───────────────────────────────────────────────────────
  function renderNextBuy(now) {
    if (!nextBuy) return;
    var st = O.state;
    var action = "";
    var label = "";
    var costText = "";
    var can = false;
    if (!st.firstManager) {
      if (O.totalLevels() === 0) {
        if (st.coins >= O.FARM_BUILD) {
          action = "farm"; label = "Open Farm Stand"; costText = fmt(O.FARM_BUILD) + " coins"; can = true;
        } else {
          label = "Tap the town to earn coins · Farm Stand 12 · Boat Tours 14";
        }
      } else if (O.maxLevel() < 2) {
        var id = null;
        if (st.farmLevel > 0 && st.dockLevel > 0) id = O.farmUpgradeCost() <= O.dockUpgradeCost() ? "farm" : "dock";
        else id = st.farmLevel > 0 ? "farm" : "dock";
        var cost = id === "farm" ? O.farmUpgradeCost() : O.dockUpgradeCost();
        action = id; label = "Upgrade " + (id === "farm" ? "Farm Stand" : "Boat Tours");
        costText = fmt(cost) + " coins"; can = st.coins >= cost;
      } else if (O.managerUnlocked()) {
        action = "manager"; label = "Choose your first manager"; costText = fmt(O.MANAGER_FIRST) + " coins";
        can = st.coins >= O.MANAGER_FIRST;
      }
    } else {
      label = "Opening complete · Keep growing your town";
    }
    nextBuy.hidden = false;
    nextBuy.disabled = !can;
    nextBuy.dataset.action = can ? action : "";
    nextBuy.innerHTML = '<span class="next-buy__label">' + (can ? "Next: " : "") + label + '</span>' +
      (costText ? '<span class="next-buy__cost">' + costText + '</span>' : "");
    var aria = can
      ? "Next step: " + label + ", " + costText + ". Do it now."
      : (costText && !st.firstManager && O.totalLevels() > 0 && O.maxLevel() < 2
        ? "Next step: " + label + ", " + costText + ". Tap the town to earn coins."
        : label + ".");
    nextBuy.setAttribute("aria-label", aria);
  }

  function renderManagerCard(id) {
    var st = O.state;
    var els = managerEls[id];
    var hired = O.hasManager(id);
    var isFirst = st.firstManager === id;
    var cost = st.firstManager ? O.MANAGER_LATER : O.MANAGER_FIRST;
    var locked = !st.firstManager && !O.managerUnlocked();
    var name = id === "maya" ? "Maya" : "June";
    els.card.classList.toggle("is-first", isFirst);
    els.card.classList.toggle("is-hired", hired);
    setText(els.label, hired ? (isFirst ? "Your first manager" : "Hired") : st.firstManager ? "Hire later" : "Hire " + name);
    setText(els.cost, hired ? "✓" : fmt(cost));
    els.btn.disabled = hired || locked || st.coins < cost;
    var status = "";
    var good = false;
    if (hired) {
      if (id === "maya" && st.farmLevel === 0) status = "Hired · Farm Stand bonus starts when built.";
      else if (id === "june" && st.dockLevel === 0) status = "Hired · Boat Tours bonus starts when opened.";
      else status = isFirst ? "Chosen first · bonus active now." : "Hired later · bonus active now.";
      good = true;
    } else if (locked) {
      status = "Upgrade a path to level 2 first.";
    } else if (st.coins < cost) {
      status = "Need " + fmt(cost - st.coins) + " more coins.";
    } else if (st.firstManager) {
      status = "Hire later for " + fmt(O.MANAGER_LATER) + " coins.";
    } else {
      status = "Ready to hire as your first manager.";
    }
    setText(els.status, status);
    els.status.classList.toggle("is-good", good);
  }

  function render() {
    var st = O.state;
    var now = Date.now();
    setText(coinTotal, fmt(st.coins));
    setText(rateTotal, "+" + fmtRate(O.expectedRate()) + " /sec");
    setText(tapTotal, fmtRate(O.tapValue()));
    setText(openingPill, "Opening " + O.stepsDone() + "/3");

    var managerText = "No manager";
    if (O.hasManager("maya") && O.hasManager("june")) managerText = "Both managers";
    else if (O.hasManager("maya")) managerText = "Maya · Manager";
    else if (O.hasManager("june")) managerText = "June · Manager";
    setText(managerPill, managerText);

    var stepStates = [O.totalLevels() >= 1, O.maxLevel() >= 2, !!st.firstManager];
    for (var s = 0; s < 3; s++) {
      var el = $("step-" + (s + 1));
      if (el) el.classList.toggle("is-done", stepStates[s]);
    }
    setText($("opening-count"), O.stepsDone() + "/3 steps");

    var f = farmers.farm;
    var fLvl = st.farmLevel;
    var fCost = O.farmUpgradeCost();
    f.card.classList.toggle("is-built", fLvl > 0);
    setText(f.rate, fLvl > 0 ? "+" + fmtRate(O.farmRate()) + " /sec" : "—");
    setText(f.pending, O.hasManager("maya") ? "Maya collects" : fmt(st.farmPending));
    setText(f.buyLabel, fLvl === 0 ? "Build" : fLvl >= O.MAX_LEVEL ? "Maxed" : "Upgrade");
    setText(f.cost, fLvl >= O.MAX_LEVEL ? "Max" : fmt(fCost));
    f.buy.disabled = fLvl >= O.MAX_LEVEL || st.coins < fCost;
    setText(f.collectAmt, fmt(st.farmPending));
    f.collect.disabled = O.hasManager("maya") || st.farmPending < 0.1;
    setText(f.tip, O.hasManager("maya")
      ? "Maya runs the stand and collects every coin automatically."
      : fLvl > 0
        ? "Every town tap picks up the stand's coins. The Collect button works too."
        : "Every town tap also picks up the Farm Stand's coins once it is built.");

    var d = farmers.dock;
    var dLvl = st.dockLevel;
    var dCost = O.dockUpgradeCost();
    d.card.classList.toggle("is-built", dLvl > 0);
    setText(d.fare, dLvl > 0 ? fmt(O.dockPayout()) + " coins" : "—");
    var out = dLvl > 0 && st.tourEndsAt > now;
    var status = "Closed";
    if (dLvl > 0) {
      if (st.tourReady > 0) status = "Tour back · collect";
      else if (out) status = "Boat out · " + fmtSec(st.tourEndsAt - now);
      else status = O.hasManager("june") ? "June is running tours" : "Ready to start";
    }
    setText(d.status, status);
    setText(d.buyLabel, dLvl === 0 ? "Open" : dLvl >= O.MAX_LEVEL ? "Maxed" : "Upgrade");
    setText(d.cost, dLvl >= O.MAX_LEVEL ? "Max" : fmt(dCost));
    d.buy.disabled = dLvl >= O.MAX_LEVEL || st.coins < dCost;
    if (dLvl <= 0) {
      d.tour.disabled = true;
      setText(d.tour, "Open Boat Tours first");
    } else if (st.tourReady > 0) {
      d.tour.disabled = false;
      setText(d.tour, "Collect tour +" + fmt(st.tourReady));
    } else if (out) {
      d.tour.disabled = true;
      setText(d.tour, "Boat out · " + fmtSec(st.tourEndsAt - now));
    } else {
      d.tour.disabled = false;
      setText(d.tour, "Start tour");
    }
    setText(d.tip, O.hasManager("june")
      ? "Captain June runs the dock: tours start and collect by themselves. Town taps still earn +1 tip while a boat is out."
      : "Tip: dispatch a boat first, then tap the town while it is away for extra tips.");

    setText(managersNote, st.firstManager
      ? "Opening complete. You chose " + (st.firstManager === "maya" ? "Maya" : "Captain June") + " first. The other manager can be hired later for 40 coins."
      : "Both cost 20 coins. Your first manager changes how the opening plays. The other can be hired later for 40 coins.");
    renderManagerCard("maya");
    renderManagerCard("june");
    renderNextBuy(now);
  }

  // ── Loop ─────────────────────────────────────────────────────────
  function tick(now) {
    if (document.hidden) {
      lastTick = now;
      requestAnimationFrame(tick);
      return;
    }
    var elapsed = (now - lastTick) / 1000;
    lastTick = now;
    if (elapsed > 0 && elapsed < 5) {
      var res = O.advance(elapsed);
      if (res && res.tourBack) toast("A lake tour is back. Collect " + fmt(O.state.tourReady) + " coins at the dock.");
    } else if (elapsed >= 5) {
      O.settleAway(elapsed);
    }
    render();
    if (now - lastSave > 1500) {
      lastSave = now;
      O.save();
    }
    requestAnimationFrame(tick);
  }

  // ── Input ────────────────────────────────────────────────────────
  sceneWrap.addEventListener("click", function (e) {
    var r = sceneWrap.getBoundingClientRect();
    tapTown(e.clientX - r.left, e.clientY - r.top);
  });
  sceneWrap.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      var r = sceneWrap.getBoundingClientRect();
      tapTown(r.width / 2, r.height * 0.55);
    }
  });
  farmers.farm.buy.addEventListener("click", buyFarm);
  farmers.farm.collect.addEventListener("click", collectFarm);
  farmers.dock.buy.addEventListener("click", buyDock);
  farmers.dock.tour.addEventListener("click", dockTourClick);
  managerEls.maya.btn.addEventListener("click", function () { hireManager("maya"); });
  managerEls.june.btn.addEventListener("click", function () { hireManager("june"); });
  nextBuy.addEventListener("click", function () {
    var action = nextBuy.dataset.action;
    if (!action || nextBuy.disabled) return;
    if (action === "farm") buyFarm();
    else if (action === "dock") buyDock();
    else if (action === "manager") {
      if (!O.managerUnlocked() || O.state.coins < O.MANAGER_FIRST) return;
      var target = managerEls.maya.btn.disabled ? managerEls.june.btn : managerEls.maya.btn;
      try { target.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {}
      setTimeout(function () { if (!target.disabled) target.focus(); }, 250);
    }
  });
  openingClose.addEventListener("click", enterTown);
  openingKeep.addEventListener("click", enterTown);
  openingReplay.addEventListener("click", replayOpening);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !openingModal.hidden) enterTown();
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) O.save();
    else {
      var gap = (Date.now() - O.state.lastSeen) / 1000;
      lastTick = performance.now();
      if (gap > 0) O.settleAway(gap);
      render();
    }
  });
  window.addEventListener("pagehide", function () { O.save(); });

  // ── Start ────────────────────────────────────────────────────────
  function init() {
    var sceneEl = sceneWrap.querySelector(".scene");
    if (sceneEl && !sceneEl.firstElementChild && window.LC_SCENE_A) {
      sceneEl.innerHTML = window.LC_SCENE_A + (window.LC_SCENE_B || "");
    }
    sceneWrap.setAttribute("data-event", "summer");
    var evName = $("scene-event-name");
    var evIcon = $("scene-event-icon");
    if (evName) evName.textContent = "First morning";
    if (evIcon) evIcon.setAttribute("href", "#ic-sun");
    sceneEls.farm = document.querySelector('.bldg[data-id="farm"]');
    sceneEls.dock = document.querySelector('.bldg[data-id="dock"]');
    if (!O.load()) O.replay();
    var gap = (Date.now() - O.state.lastSeen) / 1000;
    O.state.lastSeen = Date.now();
    if (gap > 5) O.settleAway(gap);
    prevTiers.farm = O.state.farmLevel;
    prevTiers.dock = O.state.dockLevel;
    updateScene(false);
    render();
    O.save();
    requestAnimationFrame(tick);
    setInterval(function () { if (!document.hidden) O.save(); }, 3000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
