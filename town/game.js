/* Lake Country — shops, actions, input and start. Load after core.js. */
(function () {
  "use strict";
  var LC = window.LC;
  var state = LC.state;
  var SAVE_KEY = LC.SAVE_KEY, UNLOCK_LEVEL = LC.UNLOCK_LEVEL, SEASON_BONUS = LC.SEASON_BONUS, SEASON_UNLOCK_INDEX = LC.SEASON_UNLOCK_INDEX;
  var OFFLINE_MIN_SECONDS = LC.OFFLINE_MIN_SECONDS, EVENT_SHOP_STEP = LC.EVENT_SHOP_STEP, EVENT_SHOP_MAX = LC.EVENT_SHOP_MAX;
  var PERK_MAX = LC.PERK_MAX, RUSH_MS = LC.RUSH_MS, RUSH_GAP_MS = LC.RUSH_GAP_MS;
  var EVENTS = LC.EVENTS, ACHIEVEMENTS = LC.ACHIEVEMENTS, PERKS = LC.PERKS, BUILDINGS = LC.BUILDINGS, MILESTONES = LC.MILESTONES;
  var $ = LC.$;
  var fmt = LC.fmt, fmtRate = LC.fmtRate, fmtTime = LC.fmtTime, fmtClock = LC.fmtClock;
  var chainBoost = LC.chainBoost, rate = LC.rate, totalRate = LC.totalRate, tapValue = LC.tapValue, offlineMult = LC.offlineMult;
  var upgradeCost = LC.upgradeCost, managerCost = LC.managerCost, isUnlocked = LC.isUnlocked, totalLevels = LC.totalLevels;
  var globalMult = LC.globalMult, milestoneBonus = LC.milestoneBonus, achievementBonus = LC.achievementBonus, eventShopBonus = LC.eventShopBonus;
  var currentEvent = LC.currentEvent, syncEvent = LC.syncEvent, eventReward = LC.eventReward, eventShopPrice = LC.eventShopPrice, perkCost = LC.perkCost;
  var tierFor = LC.tierFor, freshState = LC.freshState, copyState = LC.copyState, loadState = LC.loadState, save = LC.save;
  var setText = LC.setText, bounce = LC.bounce, floatAt = LC.floatAt, sparkAt = LC.sparkAt, rippleAt = LC.rippleAt, toast = LC.toast;
  var openModal = LC.openModal, closeModal = LC.closeModal;
  var render = LC.render, updateScene = LC.updateScene, scenePoint = LC.scenePoint, buildAchievements = LC.buildAchievements;
  var cardEls = LC.cardEls, sceneEls = LC.sceneEls, prevTiers = LC.prevTiers, achEls = LC.achEls;
  var hintEl = LC.hintEl, hintClose = LC.hintClose, sceneWrap = LC.sceneWrap, sceneFloats = LC.sceneFloats;
  var eventClaim = LC.eventClaim, eventShopBtn = LC.eventShopBtn, perkTapBtn = LC.perkTapBtn, perkOfflineBtn = LC.perkOfflineBtn, rushBtn = LC.rushBtn;
  var seasonBtn = LC.seasonBtn, seasonModal = LC.seasonModal, seasonModalText = LC.seasonModalText, seasonConfirm = LC.seasonConfirm, seasonCancel = LC.seasonCancel, seasonCancelX = LC.seasonCancelX;
  var helpBtn = LC.helpBtn, helpModal = LC.helpModal, helpClose = LC.helpClose, helpDone = LC.helpDone;
  var settingsBtn = LC.settingsBtn, settingsModal = LC.settingsModal, settingsClose = LC.settingsClose;
  var resetStart = LC.resetStart, resetConfirm = LC.resetConfirm, resetCancel = LC.resetCancel, resetErase = LC.resetErase;
  var awayModal = LC.awayModal, awayTime = LC.awayTime, awayCoins = LC.awayCoins, awayBtn = LC.awayBtn;
  var shopsEl = LC.shopsEl;

  LC.renderCard = renderCard;
  LC.checkAchievements = checkAchievements;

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

    setText(c.rateNum, owned ? fmtRate(rate(i)) : "—");
    setText(c.rateUnit, owned ? "/sec" : "");

    if (owned) setText(c.level, "Level " + lvl);
    else setText(c.level, unlocked ? "Ready to build" : "Locked");

    var chainText = "";
    if (owned) {
      if (i === 0) chainText = "Start of the chain";
      else chainText = "Chain boost +" + Math.round(chainBoost(i) * 100) + "% from " + BUILDINGS[i - 1].name;
    } else if (!unlocked) {
      chainText = "Opens after " + BUILDINGS[i - 1].name;
    }
    setText(c.chain, chainText);

    // Pending pile (only for shops without a manager)
    var showPile = owned && !state.managers[i] && state.pending[i] >= 1;
    c.pile.classList.toggle("is-on", showPile);
    if (showPile) setText(c.pileNum, fmt(state.pending[i]));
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
      setText(c.progText, progText);
      c.fill.style.width = pct + "%";
    }

    // Actions
    c.actions.hidden = !owned && !unlocked;
    if (!owned) {
      setText(c.buyLabel, i === 0 ? "Build" : "Open");
      setText(c.buyCost, fmt(upgradeCost(i)));
      c.buy.disabled = state.coins < upgradeCost(i);
      c.hire.hidden = true;
      c.hire.style.display = "none";
      c.auto.classList.remove("is-on");
    } else {
      var cost = upgradeCost(i);
      setText(c.buyLabel, "Upgrade");
      setText(c.buyCost, fmt(cost));
      c.buy.disabled = state.coins < cost;
      if (state.managers[i]) {
        c.hire.hidden = true;
        c.hire.style.display = "none";
        c.auto.classList.add("is-on");
      } else {
        var mcost = managerCost(i);
        c.hire.hidden = false;
        c.hire.style.display = "";
        setText(c.hireCost, fmt(mcost));
        c.hire.disabled = state.coins < mcost;
        c.auto.classList.remove("is-on");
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

  function checkAchievements() {
    var changed = false;
    for (var i = 0; i < ACHIEVEMENTS.length; i++) {
      if (!state.achievements[i] && ACHIEVEMENTS[i].test()) {
        state.achievements[i] = true;
        changed = true;
        toast("Achievement: " + ACHIEVEMENTS[i].name + "! All coins +2% forever.");
      }
    }
    return changed;
  }

  function addEventProgress(kind, n) {
    var ev = currentEvent();
    if (state.event.claimed || ev.goalType !== kind) return;
    var before = state.event.goal;
    state.event.goal = Math.min(ev.goal, state.event.goal + n);
    if (before < ev.goal && state.event.goal >= ev.goal) {
      toast(ev.name + " goal done! Claim your reward below.");
    }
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
    updateScene();
    addEventProgress("upgrade", 1);
    if (was === 0) {
      toast(i === 0 ? "The Farm Stand is open!" : BUILDINGS[i].name + " is open for business!");
      if (i === SEASON_UNLOCK_INDEX) toast("New Season is now open below. It is always your choice.");
    }
    if (state.levels[i] === UNLOCK_LEVEL && i < BUILDINGS.length - 1) {
      toast(BUILDINGS[i + 1].name + " is ready to build!");
    }
    checkMilestones();
    checkAchievements();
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
    checkAchievements();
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
    sparkAt(el, x, y, 5);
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
    addEventProgress("tap", 1);
    bounce(sceneWrap, "is-bouncing");
    rippleAt(sceneFloats, x, y);
    sparkAt(sceneFloats, x, y, 3);
    floatAt(sceneFloats, "+" + fmtRate(gain), x, y, true);
    if (collected >= 1) floatAt(sceneFloats, "Collected +" + fmt(collected), x, y - 36, false);
  }

  // ── Event, perks, Rush Hour ──────────────────────────────────────
  eventClaim.addEventListener("click", function () {
    var ev = currentEvent();
    if (state.event.claimed || state.event.goal < ev.goal) return;
    var reward = eventReward();
    state.coins += reward;
    state.event.claimed = true;
    state.eventWins += 1;
    checkAchievements();
    var pt = scenePoint(500, 300);
    floatAt(sceneFloats, "+" + fmt(reward), pt.x, pt.y, true);
    sparkAt(sceneFloats, pt.x, pt.y, 8);
    toast("Event reward: +" + fmt(reward) + " coins!");
    save();
    render();
  });

  eventShopBtn.addEventListener("click", function () {
    if (state.event.shopLevel >= EVENT_SHOP_MAX) return;
    var cost = eventShopPrice();
    if (state.coins < cost) return;
    state.coins -= cost;
    state.event.shopLevel += 1;
    var ev = currentEvent();
    toast(ev.shopName + " bought! All coins +" + Math.round(EVENT_SHOP_STEP * 100) + "% this week.");
    save();
    render();
  });

  function buyPerk(id) {
    var lvl = state.perks[id] || 0;
    if (lvl >= PERK_MAX) return;
    var cost = perkCost(id);
    if (state.coins < cost) return;
    state.coins -= cost;
    state.perks[id] = lvl + 1;
    var pk = id === "tap" ? PERKS[0] : PERKS[1];
    toast(pk.name + " is now level " + (lvl + 1) + ".");
    save();
    render();
  }
  perkTapBtn.addEventListener("click", function () { buyPerk("tap"); });
  perkOfflineBtn.addEventListener("click", function () { buyPerk("offline"); });

  rushBtn.addEventListener("click", function () {
    var now = Date.now();
    if (now < state.rushUntil || now < state.rushReadyAt) return;
    state.rushUntil = now + RUSH_MS;
    state.rushReadyAt = state.rushUntil + RUSH_GAP_MS;
    toast("Rush Hour! All coins ×2 for 2 minutes.");
    bounce(sceneWrap, "is-bouncing");
    save();
    render();
  });

  // ── Offline earnings (no cap) ────────────────────────────────────
  function settleAway(seconds) {
    if (!(seconds > 0)) return;
    var gain = totalRate() * seconds * offlineMult();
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
      sparkAt(sceneFloats, sceneWrap.offsetWidth / 2, sceneWrap.offsetHeight / 2, 8);
    }
    awayGain = 0;
    bounce(sceneWrap, "is-bouncing");
  });

  // ── New Season ───────────────────────────────────────────────────
  function globalMultAfterReset() {
    return (1 + SEASON_BONUS * (state.seasons + 1)) * (1 + milestoneBonus()) * (1 + achievementBonus()) * (1 + eventShopBonus()) * currentEvent().coinMult;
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
    updateScene();
    checkAchievements();
    render();
    save();
    toast("Season " + (state.seasons + 1) + " has begun! All coins are now ×" + globalMult().toFixed(2) + ".");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // ── Help sheet ───────────────────────────────────────────────────
  function openHelp() {
    openModal(helpModal, helpClose);
    if (!state.helpSeen) {
      state.helpSeen = true;
      helpBtn.classList.remove("is-new");
      save();
    }
  }
  helpBtn.addEventListener("click", openHelp);
  helpClose.addEventListener("click", function () { closeModal(helpModal); });
  helpDone.addEventListener("click", function () { closeModal(helpModal); });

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
    copyState(freshState());
    syncEvent(Date.now());
    updateScene();
    hintEl.hidden = false;
    helpBtn.classList.add("is-new");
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
    if (!helpModal.hidden) closeModal(helpModal);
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

  var nextBuyBtn = $("next-buy");
  if (nextBuyBtn) {
    nextBuyBtn.addEventListener("click", function () {
      var i = Number(nextBuyBtn.dataset.i);
      if (!isNaN(i) && nextBuyBtn.dataset.i !== undefined) buy(i);
    });
  }

  // ── Game loop ────────────────────────────────────────────────────
  var lastTick = performance.now();
  var lastWeekCheck = 0;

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
    if (now - lastWeekCheck > 5000) {
      lastWeekCheck = now;
      if (syncEvent(Date.now())) {
        save();
        toast("A new town event has started: " + currentEvent().name + "!");
      }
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
    var sceneEl = sceneWrap.querySelector(".scene");
    if (sceneEl && !sceneEl.firstElementChild && window.LC_SCENE_A) {
      sceneEl.innerHTML = window.LC_SCENE_A + (window.LC_SCENE_B || "");
    }
    buildCards();
    buildAchievements();
    for (var i = 0; i < BUILDINGS.length; i++) {
      var g = document.querySelector('.bldg[data-id="' + BUILDINGS[i].id + '"]');
      if (g) sceneEls.push(g);
    }

    var loaded = loadState();
    var awaySeconds = 0;
    var now = Date.now();
    if (loaded) {
      copyState(loaded);
      awaySeconds = Math.max(0, (now - state.lastSeen) / 1000);
    } else {
      copyState(freshState());
    }
    state.lastSeen = now;
    syncEvent(Date.now());
    for (var t = 0; t < BUILDINGS.length; t++) prevTiers[t] = tierFor(state.levels[t]);

    hintEl.hidden = state.hintDone;
    helpBtn.classList.toggle("is-new", !state.helpSeen);
    updateScene();
    render();

    if (awaySeconds >= 1) settleAway(awaySeconds);
    else save();

    requestAnimationFrame(tick);
    setInterval(function () { if (!document.hidden) save(); }, 3000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
