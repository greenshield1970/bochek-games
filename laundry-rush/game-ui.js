/* Laundry Rush screen: shop floor, room and station cards, perks, sheets, sound, keyboard and the game loop. */
(function () {
  "use strict";
  var C = window.LaundryRushCore;
  var STATION_ICON = {
    counter: "ic-basket", washer: "ic-washer", dryer: "ic-dryer", folder: "ic-folder", press: "ic-press",
    cart: "ic-cart", scrub: "ic-scrub", polish: "ic-polish", sign: "ic-sign"
  };
  var PERK_ICON = { scent: "ic-basket", soap: "ic-washer", smiles: "ic-coin", wheels: "ic-cart" };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function svgIcon(symbol) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    var use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#" + symbol);
    svg.appendChild(use);
    return svg;
  }
  function firstName(full) { return full.split(" ")[0]; }
  function shortNum(n) { return C.fmt(n); }

  var els = {};
  var stationRefs = {};
  var perkRefs = {};
  var roomRefs = {};
  var reduced = false;
  var audioCtx = null;
  var toastTimer = 0;
  var sheetKind = null;
  var prevFocus = null;
  var lastFrame = 0;
  var lastUi = 0;
  var lastSave = 0;
  var built = false;
  var tab = "shop";

  /* ---------- sound ---------- */

  function beep(freq, dur, type, vol, delay, slideTo) {
    if (!C.soundOn()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var t0 = audioCtx.currentTime + (delay || 0);
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t0); o.stop(t0 + dur + 0.04);
    } catch (e) { /* no audio: the game still plays */ }
  }

  function play(kind) {
    if (kind === "tap") beep(560, 0.045, "triangle", 0.035);
    else if (kind === "buy") { beep(660, 0.06, "triangle", 0.05); beep(880, 0.09, "triangle", 0.05, 0.06); }
    else if (kind === "hire") { beep(523, 0.07, "triangle", 0.05); beep(659, 0.07, "triangle", 0.05, 0.07); beep(784, 0.11, "triangle", 0.055, 0.14); }
    else if (kind === "room") {
      beep(523, 0.09, "triangle", 0.055); beep(659, 0.09, "triangle", 0.055, 0.09);
      beep(784, 0.09, "triangle", 0.055, 0.18); beep(1047, 0.2, "triangle", 0.06, 0.27);
    }
    else if (kind === "fail") { beep(190, 0.08, "square", 0.025); beep(150, 0.1, "square", 0.024, 0.08); }
    else if (kind === "ui") beep(500, 0.04, "triangle", 0.03);
    else if (kind === "offline") { beep(659, 0.08, "triangle", 0.05); beep(880, 0.14, "triangle", 0.055, 0.09); }
  }

  /* ---------- toast ---------- */

  function toast(msg, ms) {
    els.toast.textContent = msg;
    els.toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove("is-on"); }, ms || 2200);
  }

  /* ---------- build the shop cards once ---------- */

  function buildStation(id) {
    var st = C.STATIONS[id];
    var card = el("article", "station");
    card.dataset.station = id;

    var tapBtn = el("button", "station__tap");
    tapBtn.type = "button";
    tapBtn.dataset.tap = id;
    if (id === "sign") {
      tapBtn.disabled = true;
      tapBtn.setAttribute("aria-label", "The Rooftop Neon Sign boosts every coin by itself");
    } else {
      tapBtn.setAttribute("aria-label", "Lend a hand at the " + st.name);
    }
    var iconBox = el("span", "station__icon");
    iconBox.appendChild(svgIcon(STATION_ICON[id]));
    tapBtn.appendChild(iconBox);
    var pop = el("span", "station__pop");
    pop.setAttribute("aria-hidden", "true");
    tapBtn.appendChild(pop);
    card.appendChild(tapBtn);

    var main = el("div", "station__main");
    var head = el("div", "station__head");
    head.appendChild(el("h3", "station__name", st.name));
    var lvl = el("span", "lvl");
    head.appendChild(lvl);
    main.appendChild(head);
    main.appendChild(el("p", "station__pun", "“" + st.pun + "”"));

    var stat = el("p", "station__stat");
    main.appendChild(stat);

    var btns = el("div", "station__btns");
    var up = el("button", "buy");
    up.type = "button";
    up.dataset.up = id;
    btns.appendChild(up);
    var worker = el("button", "buy buy--worker");
    worker.type = "button";
    worker.dataset.worker = id;
    btns.appendChild(worker);
    main.appendChild(btns);
    card.appendChild(main);

    stationRefs[id] = { card: card, lvl: lvl, stat: stat, up: up, worker: worker, pop: pop, tap: tapBtn };
    return card;
  }

  function buildRooms() {
    var wrap = els.rooms;
    wrap.innerHTML = "";
    stationRefs = {};
    roomRefs = {};
    C.ROOMS.forEach(function (room) {
      var open = C.unlocked(room.id);
      var sec = el("section", "room" + (open ? " is-open" : " is-locked"));
      sec.dataset.room = room.id;
      var head = el("div", "room__head");
      var titles = el("div", "room__titles");
      titles.appendChild(el("h2", "room__name", room.name));
      titles.appendChild(el("p", "room__blurb", room.blurb));
      head.appendChild(titles);
      sec.appendChild(head);

      if (open) {
        var list = el("div", "room__stations");
        room.stations.forEach(function (id) { list.appendChild(buildStation(id)); });
        sec.appendChild(list);
      } else {
        var lock = el("div", "room__lock");
        var lockIcon = el("span", "room__lockicon");
        lockIcon.appendChild(svgIcon("ic-lock"));
        lock.appendChild(lockIcon);
        var txt = el("p", "room__locktext", "Closed for now. Open it to add " + room.stations.map(function (id) { return C.STATIONS[id].name; }).join(" and ") + ".");
        lock.appendChild(txt);
        var btn = el("button", "buy buy--room");
        btn.type = "button";
        btn.dataset.roomUnlock = room.id;
        lock.appendChild(btn);
        sec.appendChild(lock);
        roomRefs[room.id] = { btn: btn };
      }
      wrap.appendChild(sec);
    });
  }

  function buildPerks() {
    var wrap = els.perks;
    wrap.innerHTML = "";
    perkRefs = {};
    C.PERKS.forEach(function (p) {
      var card = el("article", "perk");
      card.dataset.perk = p.id;
      var icon = el("span", "perk__icon");
      icon.appendChild(svgIcon(PERK_ICON[p.id] || "ic-perk"));
      card.appendChild(icon);
      var main = el("div", "perk__main");
      var head = el("div", "perk__head");
      head.appendChild(el("h3", "perk__name", p.name));
      var lvl = el("span", "lvl lvl--perk");
      head.appendChild(lvl);
      main.appendChild(head);
      main.appendChild(el("p", "perk__pun", "“" + p.pun + "”"));
      main.appendChild(el("p", "perk__effect", p.effect));
      var btn = el("button", "buy buy--perk");
      btn.type = "button";
      btn.dataset.perkBuy = p.id;
      main.appendChild(btn);
      card.appendChild(main);
      perkRefs[p.id] = { lvl: lvl, btn: btn };
      wrap.appendChild(card);
    });
  }

  function buildAll() {
    buildRooms();
    buildPerks();
    built = true;
  }

  /* ---------- refresh text and buttons ---------- */

  function statText(id, r, it) {
    var per = r.per[id];
    if (id === "counter") return C.fmtRate(per) + " baskets/s · tips +" + shortNum(r.tips) + "/s";
    if (id === "washer") return C.fmtRate(per) + " baskets/s · " + shortNum(it.baskets) + " waiting";
    if (id === "dryer") return C.fmtRate(per) + " loads/s · " + shortNum(it.wet) + " wet";
    if (id === "folder") return C.fmtRate(per) + " loads/s · " + shortNum(it.dry) + " dry";
    if (id === "press") return C.fmtRate(per) + " stacks/s · " + shortNum(it.folded) + " folded";
    if (id === "cart") return C.fmtRate(per) + " parcels/s · " + shortNum(it.pressed) + " ready · " + shortNum(r.parcelValue) + " coins each";
    if (id === "scrub") return C.fmtRate(per) + " shoes/s · " + shortNum(it.shoesDirty) + " muddy";
    if (id === "polish") return C.fmtRate(per) + " shoes/s · " + shortNum(it.shoesClean) + " clean · " + shortNum(r.shoeValue) + " coins each";
    if (id === "sign") return "Every coin is ×" + r.coinMult.toFixed(2).replace(/\.?0+$/, "") + " right now";
    return "";
  }

  function refresh() {
    var s = C.state();
    var r = C.rates();
    var it = s.items;

    els.coinCount.textContent = shortNum(s.coins);
    els.rateText.textContent = "+" + shortNum(r.coinsPerSec) + " coins/s";
    els.jobCount.textContent = shortNum(s.totalBaskets + s.totalShoes);
    els.jobText.textContent = "baskets and shoes out";

    // Slowest step hint.
    var b = C.bottleneck();
    if (!C.unlocked("wash")) {
      els.bottleneck.hidden = false;
      els.bottleneck.textContent = "Open the Wash Room to start the laundry line and earn real coins.";
    } else if (!C.unlocked("delivery")) {
      els.bottleneck.hidden = false;
      els.bottleneck.textContent = "Keep folding! Open the Delivery Bay so finished laundry can leave the shop for coins.";
    } else if (b) {
      var bs = C.STATIONS[b.id];
      els.bottleneck.hidden = false;
      els.bottleneck.textContent = "Slowest step: " + bs.name + " (" + C.fmtRate(b.rate) + " " + bs.unit + "/s). Upgrade it to speed up the whole line.";
    } else {
      els.bottleneck.hidden = true;
    }

    C.STATION_ORDER.forEach(function (id) {
      var ref = stationRefs[id];
      if (!ref) return;
      var lvl = C.lvlOf(id), w = C.workerOf(id);
      ref.lvl.textContent = "Lv " + lvl;
      ref.stat.textContent = statText(id, r, it);

      var cost = C.upgradeCost(id);
      var canUp = cost != null && s.coins >= cost;
      ref.up.textContent = "Upgrade · " + shortNum(cost);
      ref.up.disabled = !canUp;
      ref.up.classList.toggle("is-ready", canUp);
      ref.up.setAttribute("aria-label", "Upgrade " + C.STATIONS[id].name + " to level " + (lvl + 1) + " for " + shortNum(cost) + " coins");

      var wcost = C.workerCost(id);
      var first = firstName(C.STATIONS[id].worker);
      if (wcost == null) {
        ref.worker.textContent = first + " Lv " + w + " · Maxed";
        ref.worker.disabled = true;
        ref.worker.classList.remove("is-ready");
        ref.worker.setAttribute("aria-label", C.STATIONS[id].worker + " is at the top level");
      } else {
        var canW = s.coins >= wcost;
        ref.worker.textContent = (w === 0 ? "Hire " + first : first + " → ×" + Math.pow(2, w + 1)) + " · " + shortNum(wcost);
        ref.worker.disabled = !canW;
        ref.worker.classList.toggle("is-ready", canW);
        ref.worker.setAttribute("aria-label", (w === 0 ? "Hire " + C.STATIONS[id].worker : "Train " + C.STATIONS[id].worker + " to level " + (w + 1)) + " for " + shortNum(wcost) + " coins. Doubles the " + C.STATIONS[id].name + ".");
      }
    });

    C.ROOMS.forEach(function (room) {
      var ref = roomRefs[room.id];
      if (!ref) return;
      var cost = C.unlockCost(room.id);
      var can = cost != null && s.coins >= cost;
      ref.btn.textContent = "Open " + room.name + " · " + shortNum(cost);
      ref.btn.disabled = !can;
      ref.btn.classList.toggle("is-ready", can);
      ref.btn.setAttribute("aria-label", "Open the " + room.name + " for " + shortNum(cost) + " coins");
    });

    C.PERKS.forEach(function (p) {
      var ref = perkRefs[p.id];
      if (!ref) return;
      var lv = C.perkOf(p.id);
      var cost = C.perkCost(p.id);
      ref.lvl.textContent = "Lv " + lv + " of " + p.max;
      if (cost == null) {
        ref.btn.textContent = "Maxed out";
        ref.btn.disabled = true;
        ref.btn.classList.remove("is-ready");
        ref.btn.setAttribute("aria-label", p.name + " is maxed out");
      } else {
        var can = s.coins >= cost;
        ref.btn.textContent = "Get it · " + shortNum(cost);
        ref.btn.disabled = !can;
        ref.btn.classList.toggle("is-ready", can);
        ref.btn.setAttribute("aria-label", "Get " + p.name + " level " + (lv + 1) + " for " + shortNum(cost) + " coins");
      }
    });

    if (els.record) {
      els.record.innerHTML =
        "<div><span>Coins earned</span><b>" + shortNum(s.totalCoins) + "</b></div>" +
        "<div><span>Baskets and shoes out</span><b>" + shortNum(s.totalBaskets + s.totalShoes) + "</b></div>" +
        "<div><span>Baskets out the door</span><b>" + shortNum(s.totalBaskets) + "</b></div>" +
        "<div><span>Shoes polished</span><b>" + shortNum(s.totalShoes) + "</b></div>" +
        "<div><span>Times you lent a hand</span><b>" + shortNum(s.taps) + "</b></div>" +
        "<div><span>Shop open for</span><b>" + C.fmtTime((Date.now() - (s.startedAt || Date.now())) / 1000) + "</b></div>";
    }
  }

  /* ---------- actions ---------- */

  function popAt(id, text, bad) {
    var ref = stationRefs[id];
    if (!ref) return;
    ref.pop.textContent = text;
    ref.pop.classList.toggle("is-bad", !!bad);
    ref.pop.classList.remove("is-on");
    void ref.pop.offsetWidth;
    ref.pop.classList.add("is-on");
  }

  function scenePop(text) {
    var p = els.scenePop;
    if (!p) return;
    p.textContent = text;
    p.classList.remove("is-on");
    void p.offsetWidth;
    p.classList.add("is-on");
  }

  function handleTap(id) {
    var lvl = C.lvlOf(id);
    if (lvl <= 0) return;
    var did = C.tap(id);
    play("tap");
    var st = C.STATIONS[id];
    if (id === "sign") return;
    if (did > 0) {
      popAt(id, "+" + shortNum(did), false);
      if (id === "cart" || id === "polish") scenePop("+" + shortNum(did * (id === "cart" ? C.rates().parcelValue : C.rates().shoeValue)));
      refresh();
    } else {
      popAt(id, "empty", true);
    }
  }

  function handleUpgrade(id) {
    var lvl = C.lvlOf(id);
    if (C.buyUpgrade(id)) {
      play("buy");
      refresh();
      if ((lvl + 1) % 25 === 0) {
        var st = C.STATIONS[id];
        toast(st.name + " hit level " + (lvl + 1) + " and doubled its speed!", 2600);
        scenePop("×2!");
      }
      saveSoon();
    } else play("fail");
  }

  function handleWorker(id) {
    var w = C.workerOf(id);
    if (C.buyWorker(id)) {
      play("hire");
      var st = C.STATIONS[id];
      toast(w === 0
        ? st.worker + " now runs the " + st.name + ". Each worker level doubles it."
        : st.worker + " is now level " + (w + 1) + ": the " + st.name + " runs at ×" + Math.pow(2, w + 1) + ".", 2600);
      refresh();
      saveSoon();
    } else play("fail");
  }

  function handleRoom(roomId) {
    if (C.unlockRoom(roomId)) {
      play("room");
      buildRooms();
      refresh();
      var room = null;
      C.ROOMS.forEach(function (r) { if (r.id === roomId) room = r; });
      toast(room.name + " is open! " + room.stations.map(function (id) { return C.STATIONS[id].name; }).join(" and ") + " joined the line.", 3200);
      scenePop("New room!");
      saveSoon();
    } else play("fail");
  }

  function handlePerk(id) {
    if (C.buyPerk(id)) {
      play("buy");
      refresh();
      var p = null;
      C.PERKS.forEach(function (x) { if (x.id === id) p = x; });
      toast(p.name + " is now level " + C.perkOf(id) + " of " + p.max + ".", 2200);
      saveSoon();
    } else play("fail");
  }

  function saveSoon() {
    C.save();
    lastSave = Date.now();
  }

  /* ---------- sheets ---------- */

  function openSheet(kind, html, focusId) {
    prevFocus = document.activeElement;
    sheetKind = kind;
    els.sheet.innerHTML = html;
    els.modal.hidden = false;
    var f = focusId ? $(focusId) : els.sheet.querySelector("button");
    if (f) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }
  }

  function closeSheet() {
    if (!sheetKind) return;
    sheetKind = null;
    els.modal.hidden = true;
    els.sheet.innerHTML = "";
    var pf = prevFocus;
    prevFocus = null;
    if (pf && document.body.contains(pf) && !pf.disabled) {
      try { pf.focus({ preventScroll: true }); } catch (e) { pf.focus(); }
    }
  }

  function openHelp() {
    var html =
      '<button class="sheet__close" id="sheet-close" type="button" aria-label="Close">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-close"></use></svg></button>' +
      '<h2 id="sheet-title">How to play</h2>' +
      '<p class="sheet__lead">You run a busy laundry shop. Customers bring baskets and shoes, and every job earns coins.</p>' +
      '<h3>The laundry line</h3>' +
      '<p>Customers drop baskets at the <b>Front Desk</b>. The <b>Washer</b> washes them, the <b>Dryer</b> dries them, the <b>Folding Table</b> folds them and the <b>Steam Press</b> makes them neat. The <b>Delivery Cart</b> takes each parcel out the door and pays coins. The line only moves as fast as its slowest step: the yellow hint above the rooms tells you which step that is.</p>' +
      '<h3>Coins and upgrades</h3>' +
      '<p>The counter pays small tips for every basket. Tap any machine to lend a hand and move a few items at once. Tap <b>Upgrade</b> to make a station faster. Every 25 levels a station doubles its speed.</p>' +
      '<h3>Workers</h3>' +
      '<p>Tap <b>Hire</b> on a station and a worker takes it over. Each worker level doubles that station, up to level 5. Workers keep working while you are away.</p>' +
      '<h3>Rooms</h3>' +
      '<p>Save coins and open new rooms. The <b>Wash Room</b> adds the Washer and Dryer, then come the <b>Folding Room</b>, the <b>Delivery Bay</b>, the <b>Shoe Spa</b> for shoes, and the <b>Rooftop Sign</b> that multiplies every coin.</p>' +
      '<h3>Perks</h3>' +
      '<p>Perks are treats for the whole shop, like faster suds or bigger tips. Find them on the <b>Perks &amp; tips</b> tab.</p>' +
      '<h3>While you are away</h3>' +
      '<p>The shop keeps washing while the page is closed. When you come back, a sheet shows the coins earned for the time you were gone. There is no limit on that time.</p>' +
      '<p class="sheet__note">Free to play: no ads, no coin packs, no subscriptions, and no timer pressure.</p>' +
      '<div class="sheet__buttons"><button class="btn btn--primary" id="sheet-ok" type="button">Let’s wash!</button></div>';
    openSheet("help", html, "sheet-ok");
  }

  function openOffline(off) {
    var html =
      '<button class="sheet__close" id="sheet-close" type="button" aria-label="Close">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-close"></use></svg></button>' +
      '<p class="sheet__kicker">Welcome back</p>' +
      '<h2 id="sheet-title">While you were away</h2>' +
      '<div class="offline-card">' +
        '<span class="offline-card__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#ic-coin"></use></svg></span>' +
        '<b>+' + shortNum(off.coins) + '</b>' +
        '<span>coins earned</span>' +
      '</div>' +
      '<p class="sheet__lead">The shop kept washing for <b>' + C.fmtTime(off.seconds) + '</b> and earned <b>' + shortNum(off.coins) + ' coins</b>. They are already in your purse. Spend them well!</p>' +
      '<div class="sheet__buttons"><button class="btn btn--primary" id="sheet-ok" type="button">Collect</button></div>';
    openSheet("offline", html, "sheet-ok");
    play("offline");
  }

  /* ---------- tabs ---------- */

  function setTab(next) {
    tab = next;
    var shop = tab === "shop";
    els.tabShop.classList.toggle("is-on", shop);
    els.tabPerks.classList.toggle("is-on", !shop);
    els.tabShop.setAttribute("aria-selected", shop ? "true" : "false");
    els.tabPerks.setAttribute("aria-selected", shop ? "false" : "true");
    els.panelShop.hidden = !shop;
    els.panelPerks.hidden = shop;
    refresh();
  }

  /* ---------- sound button ---------- */

  function syncSoundBtn() {
    var on = C.soundOn();
    els.soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    els.soundBtn.setAttribute("aria-label", on ? "Sound on. Tap to mute." : "Sound off. Tap to turn sound on.");
    els.soundBtn.title = on ? "Sound on" : "Sound off";
    els.soundIcon.setAttribute("href", on ? "#ic-sound" : "#ic-mute");
  }

  /* ---------- game loop ---------- */

  function frame(ts) {
    if (!lastFrame) lastFrame = ts;
    var dt = (ts - lastFrame) / 1000;
    lastFrame = ts;
    if (dt > 0.5) dt = 0.5;        // tab was in the background: the save covers that time
    if (dt < 0) dt = 0;
    C.tick(dt);
    if (ts - lastUi > 100) { lastUi = ts; refresh(); }
    if (Date.now() - lastSave > 4000) { lastSave = Date.now(); C.save(); }
    window.requestAnimationFrame(frame);
  }

  /* ---------- wire up ---------- */

  function init() {
    els = {
      coinCount: $("coin-count"), rateText: $("rate-text"), jobCount: $("job-count"), jobText: $("job-text"),
      bottleneck: $("bottleneck"), rooms: $("rooms"), perks: $("perks"), record: $("record"),
      toast: $("toast"), modal: $("modal"), sheet: $("sheet"),
      tabShop: $("tab-shop"), tabPerks: $("tab-perks"), panelShop: $("panel-shop"), panelPerks: $("panel-perks"),
      soundBtn: $("sound-btn"), soundIcon: $("sound-icon"), helpBtn: $("help-btn"),
      scenePop: $("scene-pop"), floorHint: $("floor-hint"), scene: $("scene")
    };
    reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    C.load();
    var firstRun = !C.state().seenHelp;
    var off = C.takeOffline();

    syncSoundBtn();
    buildAll();
    refresh();

    els.soundBtn.addEventListener("click", function () {
      C.setSound(!C.soundOn());
      syncSoundBtn();
      if (C.soundOn()) play("tap");
    });
    els.helpBtn.addEventListener("click", function () { play("ui"); openHelp(); });
    els.tabShop.addEventListener("click", function () { play("ui"); setTab("shop"); });
    els.tabPerks.addEventListener("click", function () { play("ui"); setTab("perks"); });

    els.rooms.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("button") : null;
      if (!t || t.disabled) return;
      if (t.dataset.tap) handleTap(t.dataset.tap);
      else if (t.dataset.up) handleUpgrade(t.dataset.up);
      else if (t.dataset.worker) handleWorker(t.dataset.worker);
      else if (t.dataset.roomUnlock) handleRoom(t.dataset.roomUnlock);
    });

    els.perks.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("button") : null;
      if (!t || t.disabled || !t.dataset.perkBuy) return;
      handlePerk(t.dataset.perkBuy);
    });

    els.modal.addEventListener("click", function (e) {
      if (e.target === els.modal) { play("ui"); closeSheet(); return; }
      if (e.target.closest && e.target.closest("#sheet-close")) { play("ui"); closeSheet(); return; }
      if (e.target.closest && e.target.closest("#sheet-ok")) { play("ui"); closeSheet(); }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && sheetKind) { e.preventDefault(); closeSheet(); }
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { C.save(); lastSave = Date.now(); }
      else { lastFrame = 0; }  // the elapsed time is counted by load() offline earnings only on a fresh load
    });
    window.addEventListener("pagehide", function () { C.save(); });
    window.addEventListener("beforeunload", function () { C.save(); });

    if (firstRun) {
      C.state().seenHelp = true;
      C.save();
      openHelp();
    } else if (off) {
      openOffline(off);
    } else {
      lastSave = Date.now();
    }

    window.requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
