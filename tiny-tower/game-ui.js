/* Tiny Tower — screen code: tower view, lift animation, sheets, buttons and the coin loop. */
(function () {
  "use strict";
  var T = window.TinyCore;
  var A = window.TinyArt;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function firstName(name) { return String(name || "A helper").split(" ")[0]; }
  function pct(x) { return (Math.max(0, Math.min(1, x)) * 100).toFixed(1) + "%"; }
  function fmtStat(n) { return n >= 1000 ? T.fmt(n) : String(n); }
  function ticketSvg() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-ticket"></use></svg>'; }
  function coinSvg() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-coin"></use></svg>'; }

  var els = {};
  var floorRefs = {};
  var floorEls = {};
  var sheet = null;
  var offlinePrompted = false;
  var lastFace = null;
  var lastVisitorKey = null;
  var lastDeskSig = "";
  var toastTimer = 0;
  var emptyToastAt = {};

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
  function popFloor(uid) {
    var ref = floorRefs[uid];
    if (!ref) return;
    ref.el.classList.remove("is-pop");
    void ref.el.offsetWidth;
    ref.el.classList.add("is-pop");
    setTimeout(function () { ref.el.classList.remove("is-pop"); }, 520);
  }
  function floatNote(uid, text) {
    var ref = floorRefs[uid];
    if (!ref) return;
    var s = document.createElement("span");
    s.className = "float-note";
    s.textContent = text;
    ref.el.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 1100);
  }

  // ---- Tower rendering ----

  function workersOf(shop) {
    return T.state.residents.filter(function (r) { return r.job === shop.uid; });
  }

  function renderTower() {
    var st = T.state;
    var html = [];
    floorRefs = {};
    floorEls = {};
    for (var i = st.floors.length - 1; i >= 0; i--) {
      var shop = st.floors[i];
      var f = i + 1;
      var type = T.SHOP_BY_ID[shop.type];
      var workers = workersOf(shop);
      var extra = workers.length - 1;
      html.push(
        '<div class="floor" data-uid="' + shop.uid + '" data-floor="' + f + '" style="--trim:' + type.trim + '">' +
          '<button class="floor__main" type="button" data-uid="' + shop.uid + '" aria-label="Floor ' + f + ', ' + esc(type.name) + '. Tap to restock or open the shop.">' +
            '<span class="floor__art">' + A.shop(shop.type, T) + '</span>' +
            '<span class="floor__tag" data-tag hidden></span>' +
            '<span class="floor__worker">' + (workers.length ? A.resident(workers[0].look, T) : '') + (extra > 0 ? '<i class="floor__more">+' + extra + '</i>' : '') + '</span>' +
            '<span class="floor__strip">' +
              '<span class="floor__no">F' + f + '</span>' +
              '<span class="stockbar"><span class="stockbar__fill" data-fill></span></span>' +
              '<span class="floor__inc" data-inc></span>' +
            '</span>' +
          '</button>' +
          '<button class="floor__wrench" type="button" data-wrench="' + shop.uid + '" aria-label="Open ' + esc(type.name) + ' details">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-wrench"></use></svg>' +
          '</button>' +
        '</div>'
      );
    }
    els.floors.innerHTML = html.join("");

    st.floors.forEach(function (shop, idx) {
      var el = els.floors.querySelector('.floor[data-uid="' + shop.uid + '"]');
      if (!el) return;
      floorRefs[shop.uid] = {
        el: el,
        fill: el.querySelector("[data-fill]"),
        inc: el.querySelector("[data-inc]"),
        tag: el.querySelector("[data-tag]")
      };
      floorEls[idx + 1] = el;
    });

    // Rooftop decorations
    els.roofDecor.innerHTML = st.decor.map(function (id) {
      var def = null;
      T.DECOR.forEach(function (d) { if (d.id === id) def = d; });
      return '<span class="roof-decor__item" title="' + esc(def ? def.name : "Decoration") + '">' + A.decor(id) + '</span>';
    }).join("");

    lastVisitorKey = null;
    renderVisitor();
    els.towerScroll.scrollTop = 0;
    lastFace = null;
    updateLive();
  }

  function renderVisitor() {
    var info = T.visitorInfo();
    var key = info ? info.id + ":" + (T.state.visitor ? T.state.visitor.endsAt : "") : "";
    if (key === lastVisitorKey) return;
    lastVisitorKey = key;
    if (info) {
      els.visitorArt.innerHTML = A.visitor(info.id, T);
      els.visitorBtn.hidden = false;
      els.lobbySign.hidden = true;
    } else {
      els.visitorBtn.hidden = true;
      els.lobbySign.hidden = false;
    }
  }

  // ---- Live numbers ----

  function updateLive() {
    var st = T.state;
    var rate = T.totalIncomePerSec() * 60;
    els.coins.textContent = T.fmt(st.coins);
    els.rate.textContent = "+" + T.fmt(rate) + "/min";
    els.tickets.textContent = String(st.tickets);

    var giftOn = T.giftAvailable();
    els.giftDot.hidden = !giftOn;
    els.giftBtn.classList.toggle("is-ready", giftOn);

    var bc = T.buildCost();
    els.buildCost.textContent = T.fmt(bc) + " coins";
    els.nextFloorNo.textContent = String(st.floors.length + 1);
    els.buildBtn.disabled = st.coins < bc;

    els.shaft.hidden = st.floors.length === 0;
    els.liftLevel.textContent = "Lv " + (st.liftLevel || 0);
    els.statFloors.textContent = String(st.floors.length);
    els.statResidents.textContent = String(st.residents.length);
    els.statIncome.textContent = T.fmt(rate) + "/min";

    var claimable = T.claimableGoals();
    els.goalsBadge.hidden = claimable === 0;
    els.goalsBadge.textContent = String(claimable);

    st.floors.forEach(function (shop) {
      var ref = floorRefs[shop.uid];
      if (!ref) return;
      var d = T.shopDetails(shop);
      ref.fill.style.width = pct(d.stockFrac);
      ref.inc.textContent = "+" + T.fmt(d.incomePerMin) + "/min";
      ref.el.classList.toggle("is-empty", d.empty);
      ref.el.classList.toggle("is-low", d.low && !d.empty);
      ref.el.classList.toggle("is-queued", d.queued);
      ref.el.classList.toggle("is-full", d.full);
      var tagText = "", tagCls = "";
      if (d.queued) { tagText = "Lift on the way"; tagCls = "is-way"; }
      else if (d.empty) { tagText = "Needs stock"; tagCls = "is-need"; }
      else if (d.low) { tagText = "Low stock"; tagCls = "is-low"; }
      ref.tag.hidden = !tagText;
      if (ref.tag.textContent !== tagText) ref.tag.textContent = tagText;
      ref.tag.className = "floor__tag " + tagCls;
    });

    renderVisitor();
    renderDeskGoals();
    syncSheetAfford();
  }

  function renderDeskGoals() {
    var open = T.goalList().filter(function (g) { return !g.claimed; });
    open.sort(function (a, b) { return (b.done ? 1 : 0) - (a.done ? 1 : 0); });
    var list = open.slice(0, 4);
    var sig = list.map(function (g) { return g.id + ":" + g.have + ":" + (g.done ? 1 : 0); }).join("|");
    if (sig === lastDeskSig) return;
    lastDeskSig = sig;
    if (!list.length) {
      els.deskGoalList.innerHTML = '<li><span class="dg__none">All goals claimed. More tower fun soon!</span></li>';
      return;
    }
    els.deskGoalList.innerHTML = list.map(function (g) {
      return '<li><div class="dg__body">' + esc(g.title) +
        '<span class="dg__desc">' + esc(g.desc) + '</span></div>' +
        (g.done
          ? '<button class="btn btn--primary btn--small" type="button" data-claim="' + g.id + '">+' + g.tickets + ' ticket' + (g.tickets > 1 ? 's' : '') + '</button>'
          : '<span class="goal__reward">' + ticketSvg() + '+' + g.tickets + '</span>') +
        '</li>';
    }).join("");
  }

  function updateCabin() {
    var st = T.state;
    var n = st.floors.length;
    if (!n) return;
    var L = st.lift;
    var p = Math.max(1, Math.min(n, L.pos));
    var i = Math.floor(p);
    var frac = p - i;
    var e1 = floorEls[Math.min(n, i)];
    if (!e1) return;
    var h1 = e1.offsetHeight || 100;
    var c1 = e1.offsetTop + h1 / 2;
    var c2 = c1;
    if (i < n && floorEls[i + 1]) {
      var e2 = floorEls[i + 1];
      c2 = e2.offsetTop + (e2.offsetHeight || h1) / 2;
    }
    var center = c1 + (c2 - c1) * frac;
    els.cabin.style.top = Math.round(center - 27) + "px";

    var cid = L.carryingId || null;
    if (cid !== lastFace) {
      lastFace = cid;
      var r = cid ? T.findResident(cid) : null;
      els.cabinFace.innerHTML = r ? A.resident(r.look, T) : "";
      els.cabin.classList.toggle("is-loaded", !!r);
    }
    var moving = !!(L.tasks && L.tasks.length);
    els.cabin.classList.toggle("is-up", moving && (L.target || p) > p + 0.02);
    els.cabin.classList.toggle("is-down", moving && (L.target || p) < p - 0.02);
  }

  // ---- Game events ----

  function handleEvents(evs) {
    evs.forEach(function (e) {
      if (e.t === "restock") {
        popFloor(e.uid);
        floatNote(e.uid, "Restocked!");
        if (sheet && sheet.kind === "shop" && sheet.uid === e.uid) renderSheet();
        if (sheet && sheet.kind === "goals") renderSheet();
      } else if (e.t === "empty") {
        var now = Date.now();
        if (!emptyToastAt[e.uid] || now - emptyToastAt[e.uid] > 25000) {
          emptyToastAt[e.uid] = now;
          var shop = T.findShop(e.uid);
          var type = shop ? T.SHOP_BY_ID[shop.type] : null;
          toast((type ? type.name : "A shop") + " needs stock. Tap it to send a helper.");
        }
      } else if (e.t === "visitor") {
        toast("A visitor is at the door!");
        lastVisitorKey = null;
        renderVisitor();
        els.visitorBtn.classList.remove("is-pop");
        void els.visitorBtn.offsetWidth;
        els.visitorBtn.classList.add("is-pop");
      } else if (e.t === "visitorLeft") {
        lastVisitorKey = null;
        renderVisitor();
      }
    });
  }

  // ---- Sheet system ----

  function openSheet(s) {
    sheet = s;
    renderSheet();
    els.modal.hidden = false;
    void els.modal.offsetWidth;
    els.modal.classList.add("is-open");
    document.body.classList.add("is-modal");
    els.sheet.scrollTop = 0;
  }

  function closeSheet() {
    if (!sheet) return;
    var was = sheet;
    sheet = null;
    els.modal.classList.remove("is-open");
    document.body.classList.remove("is-modal");
    setTimeout(function () {
      if (!sheet) {
        els.modal.hidden = true;
        els.sheet.innerHTML = "";
      }
    }, 190);
    if (was.kind === "help") {
      T.state.helpSeen = true;
      T.save();
      if (T.offlinePile() && !offlinePrompted) {
        offlinePrompted = true;
        setTimeout(function () { if (!sheet) openSheet({ kind: "offline" }); }, 200);
      }
    }
    if (was.kind === "offline") {
      if (!T.state.helpSeen) setTimeout(function () { if (!sheet) openSheet({ kind: "help" }); }, 200);
    }
  }

  function renderSheet() {
    if (!sheet) return;
    var html = "";
    switch (sheet.kind) {
      case "help": html = tplHelp(); break;
      case "offline": html = tplOffline(); break;
      case "build": html = tplBuild(); break;
      case "shop": html = tplShop(sheet.uid); break;
      case "resident": html = tplResident(sheet.id, sheet.reason || "New resident"); break;
      case "residents": html = tplResidents(); break;
      case "goals": html = tplGoals(); break;
      case "booth": html = tplBooth(); break;
      case "lift": html = tplLift(); break;
      case "visitor": html = tplVisitor(); break;
      case "visitorThanks": html = tplVisitorThanks(); break;
      case "gift": html = tplGift(); break;
      default: html = '<button class="sheet__x" data-act="close" aria-label="Close">×</button><h2 id="sheet-title">Hello</h2><button class="btn btn--primary btn--wide" data-act="close">Close</button>';
    }
    els.sheet.innerHTML = html;
    syncSheetAfford();
  }

  function syncSheetAfford() {
    if (!sheet) return;
    var st = T.state;
    Array.prototype.forEach.call(els.sheet.querySelectorAll("[data-need-coins]"), function (b) {
      var need = Number(b.getAttribute("data-need-coins"));
      var dis = st.coins < need;
      if (b.disabled !== dis) b.disabled = dis;
    });
    Array.prototype.forEach.call(els.sheet.querySelectorAll("[data-need-tickets]"), function (b) {
      var need = Number(b.getAttribute("data-need-tickets"));
      var dis = st.tickets < need;
      if (b.disabled !== dis) b.disabled = dis;
    });
  }

  // ---- Sheet templates ----

  function tplHelp() {
    return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
      '<p class="kicker">Welcome to Tiny Tower</p>' +
      '<h2 id="sheet-title">How to play</h2>' +
      '<ul class="help-list">' +
        '<li><b>Build upward.</b> Tap <b>Build floor</b> and pick a shop. Every new floor opens a small town shop, and a resident moves in.</li>' +
        '<li><b>Earn coins.</b> Shops earn coins every second while they have goods. Goods run down while you play. When a shop runs out, it stops earning until it is restocked.</li>' +
        '<li><b>Tap a shop to restock.</b> If a shop needs stock, tap it and a resident rides the lift up with fresh goods. The lift is on the right. Tap the wrench to open the shop and upgrade it.</li>' +
        '<li><b>Residents.</b> Each resident lives on a floor and works a shop. Every trait gives a small bonus. Hire more with coins, or find rare residents in the Ticket Booth.</li>' +
        '<li><b>Tickets.</b> Finish goals and greet visitors at the door to earn tickets. Spend them in the Ticket Booth on rare residents or rooftop decorations.</li>' +
        '<li><b>Come back later.</b> While you are away, every floor earns at its full rate for as long as you are gone. There is no time cap. Collect the pile when you return. There is also a daily gift.</li>' +
        '<li><b>Fair and offline.</b> No ads, no paid coins, no coin packs and no subscriptions. The game works offline and saves on this device only.</li>' +
      '</ul>' +
      '<button class="btn btn--primary btn--wide" type="button" data-act="close">Let\'s build</button>';
  }

  function tplOffline() {
    var pile = T.offlinePile();
    if (!pile) return tplHelp();
    return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
      '<p class="kicker">Welcome back</p>' +
      '<h2 id="sheet-title">Your tower kept earning</h2>' +
      '<p class="away-time">You were away for ' + T.fmtDur(pile.sec) + '</p>' +
      '<p class="big-coins">+' + T.fmt(pile.coins) + ' coins</p>' +
      '<p class="sheet-note">Every floor earned at its full rate the whole time you were gone. No time cap. Stock only runs down while you play, so nothing dried up.</p>' +
      '<div class="btn-col">' +
        '<button class="btn btn--primary btn--wide" type="button" data-act="collect-offline">Collect ' + T.fmt(pile.coins) + ' coins</button>' +
      '</div>';
  }

  function tplBuild() {
    var st = T.state;
    var n = st.floors.length + 1;
    var cost = T.buildCost();
    var offers = T.offersForNextFloor();
    var cards = offers.map(function (id) {
      var type = T.SHOP_BY_ID[id];
      return '<div class="offer">' +
        '<div class="offer__art">' + A.shop(id, T) + '</div>' +
        '<div class="offer__head"><b>' + esc(type.name) + '</b><span>+' + T.fmt(type.inc) + '/min</span></div>' +
        '<p class="offer__tag">' + esc(type.tagline) + ' Stock: ' + type.cap + ' goods.</p>' +
        '<button class="btn btn--primary offer__btn" type="button" data-act="build" data-type="' + id + '" data-need-coins="' + cost + '"' + (st.coins < cost ? ' disabled' : '') + '>Build for ' + T.fmt(cost) + ' coins</button>' +
      '</div>';
    }).join("");
    return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
      '<p class="kicker">Floor ' + n + '</p>' +
      '<h2 id="sheet-title">Choose a shop</h2>' +
      '<p class="sheet-note">A new resident moves in with every new floor. You have ' + T.fmt(st.coins) + ' coins. A new floor costs ' + T.fmt(cost) + ' coins.</p>' +
      '<div class="offer-list">' + cards + '</div>';
  }

  function workerRow(w) {
    var r = T.findResident(w.id);
    if (!r) return "";
    var tr = T.TRAITS[r.trait];
    return '<div class="person"><span class="person__face">' + A.resident(r.look, T) + '</span>' +
      '<div class="person__info"><div class="person__name">' + esc(r.name) + '</div>' +
      '<div class="person__meta">Lives on floor ' + r.home + '</div>' +
      '<span class="trait-tag' + (r.rare ? ' trait-tag--rare' : '') + '">' + esc(tr.name) + '</span>' +
      '<p class="trait-desc">' + esc(tr.desc) + '</p></div></div>';
  }

  function tplShop(uid) {
    var shop = T.findShop(uid);
    if (!shop) return tplHelp();
    var d = T.shopDetails(shop);
    var type = T.SHOP_BY_ID[d.type];
    var workers = d.workers.length ? d.workers.map(workerRow).join("") : '<p class="res-note">No worker at this shop yet. Hire a resident, or build a floor to bring one in.</p>';
    var stockLineCls = d.empty ? " is-empty" : d.low ? " is-low" : "";
    var stockText = d.empty ? "Out of stock" : d.queued ? "Lift on the way" : "Stock " + Math.round(d.stockFrac * 100) + "%";
    return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
      '<p class="kicker">Floor ' + d.floor + ' · ' + esc(type.sign) + '</p>' +
      '<div class="shop-hero">' + A.shop(shop.type, T) + '</div>' +
      '<div class="shop-title-row"><h2 id="sheet-title">' + esc(d.name) + '</h2><span class="level-pill">Level ' + d.level + '</span></div>' +
      '<p class="sheet-note">' + esc(d.tagline) + '</p>' +
      '<div class="fact-grid">' +
        '<div class="fact"><span>Coins per minute</span><b>+' + T.fmt(d.incomePerMin) + '</b><small>Next level: +' + T.fmt(d.nextIncomePerMin) + '</small></div>' +
        '<div class="fact"><span>Goods in stock</span><b>' + d.items + ' / ' + d.slots + '</b><small>' + (d.empty ? "Empty: not earning" : "One item lasts " + T.fmtClock(d.perItem)) + '</small></div>' +
      '</div>' +
      '<div class="stock-line' + stockLineCls + '"><span class="stockbar"><span class="stockbar__fill" style="width:' + pct(d.stockFrac) + '"></span></span><span>' + stockText + '</span></div>' +
      '<h3 class="sheet-sub">Workers here</h3>' + workers +
      '<div class="btn-col">' +
        '<button class="btn btn--primary btn--wide" type="button" data-act="shop-upgrade" data-uid="' + d.uid + '" data-need-coins="' + d.upgradeCost + '"' + (T.state.coins < d.upgradeCost ? ' disabled' : '') + '>Upgrade to level ' + (d.level + 1) + ' · ' + T.fmt(d.upgradeCost) + ' coins</button>' +
        '<button class="btn btn--ghost btn--wide" type="button" data-act="shop-restock" data-uid="' + d.uid + '"' + ((d.full || d.queued) ? ' disabled' : '') + '>' + (d.queued ? 'A helper is already on the way' : d.full ? 'Goods are full' : 'Send a helper to restock') + '</button>' +
      '</div>' +
      '<p class="help-note" style="margin-top:10px">Each upgrade adds coins per minute and grows the stock. Stronger shops open as the tower grows.</p>';
  }

  function tplResident(id, reason) {
    var r = T.findResident(id);
    if (!r) return tplHelp();
    var tr = T.TRAITS[r.trait];
    var jobShop = r.job ? T.findShop(r.job) : null;
    var jobText = jobShop ? T.SHOP_BY_ID[jobShop.type].name + " (floor " + T.floorOf(jobShop) + ")" : "between shops";
    return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
      '<p class="kicker">' + esc(reason) + '</p>' +
      '<h2 id="sheet-title">Meet ' + esc(r.rare ? r.name : firstName(r.name)) + '</h2>' +
      '<div class="hero-person">' +
        '<span class="hero-person__face">' + A.resident(r.look, T) + '</span>' +
        '<h3>' + esc(r.name) + '</h3>' +
        '<p>Lives on floor ' + r.home + ' · Works at the ' + esc(jobText) + '</p>' +
      '</div>' +
      '<div class="trait-card' + (r.rare ? ' is-rare' : '') + '">' +
        '<b>' + esc(tr.name) + (r.rare ? ' · rare' : '') + '</b>' +
        '<span>' + esc(tr.desc) + '</span>' +
      '</div>' +
      '<button class="btn btn--primary btn--wide" type="button" data-act="close">Nice to meet you</button>';
  }

  function personLine(r) {
    var jobShop = r.job ? T.findShop(r.job) : null;
    var jobText = jobShop ? T.SHOP_BY_ID[jobShop.type].name + " · floor " + T.floorOf(jobShop) : "No shop yet";
    var tr = T.TRAITS[r.trait];
    return '<div class="person"><span class="person__face">' + A.resident(r.look, T) + '</span>' +
      '<div class="person__info"><div class="person__name">' + esc(r.name) + '</div>' +
      '<div class="person__meta">Home: floor ' + r.home + ' · Works: ' + esc(jobText) + '</div>' +
      '<span class="trait-tag' + (r.rare ? ' trait-tag--rare' : '') + '">' + esc(tr.name) + '</span>' +
      '<p class="trait-desc">' + esc(tr.desc) + '</p></div></div>';
  }

  function tplResidents() {
    var st = T.state;
    var list = st.residents.length ? st.residents.map(personLine).join("") : '<p class="res-note">No residents yet. Build your first floor and someone will move in.</p>';
    var cost = T.hireCost();
    var canHire = st.floors.length > 0;
    return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
      '<p class="kicker">' + st.residents.length + ' resident' + (st.residents.length === 1 ? '' : 's') + '</p>' +
      '<h2 id="sheet-title">Residents</h2>' +
      '<p class="sheet-note">Residents live on a floor and work a shop. Every trait gives a small bonus. A new resident with coins takes a home floor and the shop with the fewest workers.</p>' +
      list +
      '<div class="btn-col">' +
        '<button class="btn btn--primary btn--wide" type="button" data-act="hire" data-need-coins="' + cost + '"' + (!canHire || st.coins < cost ? ' disabled' : '') + '>Hire a resident · ' + T.fmt(cost) + ' coins</button>' +
      '</div>' +
      (canHire ? '' : '<p class="help-note" style="margin-top:8px">Build a floor first so a new resident has a home.</p>');
  }

  function tplGoals() {
    var st = T.state;
    var list = T.goalList().map(function (g) {
      var p = Math.min(100, (g.raw / g.need) * 100);
      var side;
      if (g.claimed) side = '<span class="goal__done">Claimed</span>';
      else if (g.done) side = '<button class="btn btn--primary btn--small" type="button" data-act="claim-goal" data-id="' + g.id + '">Claim</button>';
      else side = '<span class="goal__done">In progress</span>';
      return '<div class="goal' + (g.claimed ? ' is-claimed' : g.done ? ' is-done' : '') + '">' +
        '<div class="goal__body">' +
          '<div class="goal__title">' + esc(g.title) + '</div>' +
          '<div class="goal__desc">' + esc(g.desc) + '</div>' +
          '<div class="goal__bar"><i style="width:' + p.toFixed(1) + '%"></i></div>' +
          '<div class="goal__prog">' + fmtStat(g.have) + ' / ' + fmtStat(g.need) + '</div>' +
        '</div>' +
        '<div class="goal__side"><span class="goal__reward">' + ticketSvg() + '+' + g.tickets + '</span>' + side + '</div>' +
      '</div>';
    }).join("");
    return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
      '<p class="kicker">Tower goals</p>' +
      '<h2 id="sheet-title">Goals</h2>' +
      '<p class="tickets-line">' + ticketSvg() + '<span>' + st.tickets + ' ticket' + (st.tickets === 1 ? '' : 's') + '</span></p>' +
      '<p class="sheet-note">Finish a goal and claim its tickets. Spend tickets in the Ticket Booth.</p>' +
      list;
  }

  function tplBooth() {
    var st = T.state;
    var rares = T.rareOffer().map(function (r) {
      return '<div class="booth-card' + (r.owned ? ' is-owned' : '') + '">' +
        '<span class="booth-card__art"><span class="booth-card__face">' + A.resident(r.look, T) + '</span></span>' +
        '<div class="booth-card__body"><b>' + esc(r.name) + '</b>' +
          '<span><b style="display:inline;color:var(--accent-deep)">' + esc(r.traitInfo.name) + ':</b> ' + esc(r.traitInfo.desc) + '</span></div>' +
        (r.owned
          ? '<span class="goal__done">In the tower</span>'
          : '<button class="btn btn--primary btn--small" type="button" data-act="buy-rare" data-id="' + r.id + '" data-need-tickets="' + r.cost + '"' + (st.tickets < r.cost ? ' disabled' : '') + '>' + ticketSvg() + ' ' + r.cost + '</button>') +
      '</div>';
    }).join("");
    var decors = T.decorOffer().map(function (d) {
      return '<div class="booth-card' + (d.owned ? ' is-owned' : '') + '">' +
        '<span class="booth-card__art"><span class="booth-card__decor">' + A.decor(d.id) + '</span></span>' +
        '<div class="booth-card__body"><b>' + esc(d.name) + '</b><span>' + esc(d.desc) + '</span></div>' +
        (d.owned
          ? '<span class="goal__done">On display</span>'
          : '<button class="btn btn--ghost btn--small" type="button" data-act="buy-decor" data-id="' + d.id + '" data-need-tickets="' + d.cost + '"' + (st.tickets < d.cost ? ' disabled' : '') + '>' + ticketSvg() + ' ' + d.cost + '</button>') +
      '</div>';
    }).join("");
    return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
      '<p class="kicker">Spend your tickets</p>' +
      '<h2 id="sheet-title">Ticket booth</h2>' +
      '<p class="tickets-line">' + ticketSvg() + '<span>' + st.tickets + ' ticket' + (st.tickets === 1 ? '' : 's') + '</span></p>' +
      '<p class="sheet-note">Tickets come from goals and from visitors at the door. There are no paid tickets and no coin packs.</p>' +
      '<h3 class="sheet-sub">Rare residents</h3>' + rares +
      '<h3 class="sheet-sub">Rooftop decorations</h3>' + decors;
  }

  function tplLift() {
    var st = T.state;
    var cost = T.liftUpgradeCost();
    var speed = T.liftSpeed();
    return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
      '<p class="kicker">Tower upkeep</p>' +
      '<h2 id="sheet-title">Lift motor</h2>' +
      '<p class="sheet-note">The lift carries residents and fresh goods to the shops that need a restock. A stronger motor makes every ride and every restock quicker.</p>' +
      '<div class="fact-grid">' +
        '<div class="fact"><span>Lift level</span><b>Level ' + (st.liftLevel || 0) + '</b><small>+15% speed per level</small></div>' +
        '<div class="fact"><span>Lift speed</span><b>' + speed.toFixed(2) + ' floors/s</b><small>Traits can add more</small></div>' +
      '</div>' +
      '<div class="btn-col">' +
        '<button class="btn btn--primary btn--wide" type="button" data-act="lift-upgrade" data-need-coins="' + cost + '"' + (st.coins < cost ? ' disabled' : '') + '>Upgrade lift motor · ' + T.fmt(cost) + ' coins</button>' +
      '</div>' +
      '<p class="help-note" style="margin-top:10px">Residents with Lift Pal or rare Lift Captain traits also speed up every ride. Fast Hands makes their own restock trips quicker.</p>';
  }

  function tplVisitor() {
    var info = T.visitorInfo();
    if (!info) return tplLift();
    var tip = Math.max(25, Math.floor(T.totalIncomePerSec() * 25));
    return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
      '<p class="kicker">Visitor at the door</p>' +
      '<h2 id="sheet-title">' + esc(info.name) + '</h2>' +
      '<div class="center-art">' + A.visitor(info.id, T) + '</div>' +
      '<p class="sheet-note">' + esc(info.line) + '</p>' +
      '<div class="thanks-box">' +
        '<span class="thanks-pill thanks-pill--tickets">' + ticketSvg() + '+1 ticket</span>' +
        '<span class="thanks-pill thanks-pill--coins">' + coinSvg() + '+' + T.fmt(tip) + ' coins</span>' +
      '</div>' +
      '<div class="btn-col">' +
        '<button class="btn btn--primary btn--wide" type="button" data-act="take-visitor">Take the gift</button>' +
      '</div>';
  }

  function tplVisitorThanks() {
    var r = sheet.res || { visitor: { id: "duck", name: "A visitor" }, coins: 0, tickets: 0 };
    return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
      '<p class="kicker">Lovely visit</p>' +
      '<h2 id="sheet-title">Thanks for stopping by!</h2>' +
      '<div class="center-art">' + A.visitor(r.visitor.id, T) + '</div>' +
      '<p class="sheet-note">' + esc(r.visitor.name) + ' waves and heads back down Main Street. Come again soon!</p>' +
      '<div class="thanks-box">' +
        '<span class="thanks-pill thanks-pill--tickets">' + ticketSvg() + '+' + r.tickets + ' ticket</span>' +
        '<span class="thanks-pill thanks-pill--coins">' + coinSvg() + '+' + T.fmt(r.coins) + ' coins</span>' +
      '</div>' +
      '<button class="btn btn--primary btn--wide" type="button" data-act="close">See you later</button>';
  }

  function tplGift() {
    if (sheet.result) {
      var r = sheet.result;
      return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
        '<p class="kicker">Daily gift</p>' +
        '<h2 id="sheet-title">Gift opened!</h2>' +
        '<div class="gift-hero"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-gift"></use></svg></div>' +
        '<p class="sheet-note" style="text-align:center">A little something from the town. Come back tomorrow for another gift.</p>' +
        '<div class="thanks-box">' +
          '<span class="thanks-pill thanks-pill--coins">' + coinSvg() + '+' + T.fmt(r.coins) + ' coins</span>' +
          '<span class="thanks-pill thanks-pill--tickets">' + ticketSvg() + '+' + r.tickets + ' ticket</span>' +
        '</div>' +
        '<button class="btn btn--primary btn--wide" type="button" data-act="close">Thank you!</button>';
    }
    return '<button class="sheet__x" data-act="close" aria-label="Close">×</button>' +
      '<p class="kicker">Daily gift</p>' +
      '<h2 id="sheet-title">A gift for today</h2>' +
      '<div class="gift-hero"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-gift"></use></svg></div>' +
      '<p class="sheet-note" style="text-align:center">One free gift each day. It is worth about five minutes of your tower income, plus a ticket.</p>' +
      '<div class="thanks-box">' +
        '<span class="thanks-pill thanks-pill--coins">' + coinSvg() + '+' + T.fmt(T.giftAmount()) + ' coins</span>' +
        '<span class="thanks-pill thanks-pill--tickets">' + ticketSvg() + '+1 ticket</span>' +
      '</div>' +
      '<div class="btn-col">' +
        '<button class="btn btn--primary btn--wide" type="button" data-act="claim-gift">Open gift</button>' +
      '</div>';
  }

  // ---- Actions ----

  function openBuild() { openSheet({ kind: "build" }); }
  function openShop(uid) { openSheet({ kind: "shop", uid: uid }); }
  function openGoals() { openSheet({ kind: "goals" }); }
  function openBooth() { openSheet({ kind: "booth" }); }
  function openResidents() { openSheet({ kind: "residents" }); }
  function openLift() { openSheet({ kind: "lift" }); }
  function openVisitor() {
    if (!T.visitorInfo()) { toast("No visitor at the door right now."); return; }
    openSheet({ kind: "visitor" });
  }
  function openGift() {
    if (!T.giftAvailable()) { toast("Today's gift is yours already. Come back tomorrow!"); return; }
    openSheet({ kind: "gift", result: null });
  }

  function claimGoalFlow(id) {
    var r = T.claimGoal(id);
    if (!r.ok) { toast(r.msg); return; }
    toast("Goal done: +" + r.tickets + " ticket" + (r.tickets > 1 ? "s" : "") + "!");
    if (sheet && sheet.kind === "goals") renderSheet();
    updateLive();
  }

  function handleSheetAction(act, btn) {
    var r;
    if (act === "close") { closeSheet(); return; }
    if (act === "build") {
      var typeId = btn.getAttribute("data-type");
      r = T.buildFloor(typeId);
      if (!r.ok) { toast(r.msg); return; }
      renderTower();
      popFloor(r.shop.uid);
      toast("Floor " + r.floor + " is open: " + T.SHOP_BY_ID[typeId].name + "!");
      openSheet({ kind: "resident", id: r.resident.id, reason: "Moved into floor " + r.floor });
      return;
    }
    if (act === "shop-upgrade") {
      r = T.upgradeShop(btn.getAttribute("data-uid"));
      if (!r.ok) { toast(r.msg); return; }
      renderTower();
      popFloor(r.shop.uid);
      floatNote(r.shop.uid, "Level " + r.level + "!");
      renderSheet();
      return;
    }
    if (act === "shop-restock") {
      r = T.restock(btn.getAttribute("data-uid"));
      if (!r.ok) { toast(r.msg); return; }
      toast(firstName(r.helper.name) + " hops in the lift with fresh goods.");
      renderSheet();
      return;
    }
    if (act === "hire") {
      r = T.hireResident();
      if (!r.ok) { toast(r.msg); return; }
      renderTower();
      openSheet({ kind: "resident", id: r.resident.id, reason: "New resident" });
      return;
    }
    if (act === "lift-upgrade") {
      r = T.upgradeLift();
      if (!r.ok) { toast(r.msg); return; }
      toast("Lift motor level " + r.level + "!");
      renderSheet();
      return;
    }
    if (act === "claim-goal") { claimGoalFlow(btn.getAttribute("data-id")); return; }
    if (act === "buy-rare") {
      r = T.buyRare(btn.getAttribute("data-id"));
      if (!r.ok) { toast(r.msg); return; }
      renderTower();
      openSheet({ kind: "resident", id: r.resident.id, reason: "Joined from the Ticket Booth" });
      return;
    }
    if (act === "buy-decor") {
      r = T.buyDecor(btn.getAttribute("data-id"));
      if (!r.ok) { toast(r.msg); return; }
      toast(r.item.name + " is on the roof!");
      renderTower();
      renderSheet();
      return;
    }
    if (act === "collect-offline") {
      r = T.collectOffline();
      if (!r.ok) { closeSheet(); return; }
      popCoins();
      toast("+" + T.fmt(r.coins) + " coins collected!");
      closeSheet();
      return;
    }
    if (act === "take-visitor") {
      r = T.tapVisitor();
      if (!r.ok) { toast(r.msg); closeSheet(); return; }
      popCoins();
      lastVisitorKey = null;
      renderVisitor();
      openSheet({ kind: "visitorThanks", res: r });
      return;
    }
    if (act === "claim-gift") {
      r = T.claimGift();
      if (!r.ok) { toast(r.msg); return; }
      sheet.result = r;
      popCoins();
      renderSheet();
      return;
    }
  }

  // ---- Wiring ----

  function wire() {
    els.floors.addEventListener("click", function (e) {
      var w = e.target.closest("[data-wrench]");
      if (w) { openShop(w.getAttribute("data-wrench")); return; }
      var m = e.target.closest(".floor__main");
      if (!m) return;
      var uid = m.getAttribute("data-uid");
      var shop = T.findShop(uid);
      if (!shop) return;
      var d = T.shopDetails(shop);
      if (!d.queued && !d.full) {
        var r = T.restock(uid);
        if (r.ok) {
          popFloor(uid);
          toast(firstName(r.helper.name) + " rides the lift to restock the " + d.name + ".");
        } else {
          toast(r.msg);
        }
      } else {
        openShop(uid);
      }
    });

    els.sheet.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]");
      if (!b) return;
      if (b.disabled) return;
      handleSheetAction(b.getAttribute("data-act"), b);
    });

    els.modal.addEventListener("click", function (e) {
      if (e.target === els.modal) closeSheet();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && sheet) closeSheet();
    });

    els.helpBtn.addEventListener("click", function () { openSheet({ kind: "help" }); });
    els.giftBtn.addEventListener("click", openGift);
    els.visitorBtn.addEventListener("click", openVisitor);
    els.buildBtn.addEventListener("click", openBuild);
    els.goalsBtn.addEventListener("click", openGoals);
    els.residentsBtn.addEventListener("click", openResidents);
    els.boothBtn.addEventListener("click", openBooth);
    els.liftBtn.addEventListener("click", openLift);

    els.deskGoalList.addEventListener("click", function (e) {
      var b = e.target.closest("[data-claim]");
      if (!b) return;
      claimGoalFlow(b.getAttribute("data-claim"));
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) T.save();
    });
    window.addEventListener("pagehide", function () { T.save(); });
  }

  // ---- Main loop ----

  var lastT = 0;
  var uiAcc = 0;
  var saveAcc = 0;

  function frame(t) {
    if (!lastT) lastT = t;
    var dt = (t - lastT) / 1000;
    lastT = t;
    if (dt < 0) dt = 0;
    if (dt > 0.5) dt = 0.5;
    var evs = T.tick(dt);
    if (evs.length) handleEvents(evs);
    updateCabin();
    uiAcc += dt;
    if (uiAcc >= 0.12) { uiAcc = 0; updateLive(); }
    saveAcc += dt;
    if (saveAcc >= 4) { saveAcc = 0; T.save(); }
    window.requestAnimationFrame(frame);
  }

  function init() {
    els = {
      toast: $("toast"),
      coinChip: $("coin-chip"),
      coins: $("coin-count"),
      rate: $("income-rate"),
      tickets: $("ticket-count"),
      giftBtn: $("gift-btn"),
      giftDot: $("gift-dot"),
      roofDecor: $("roof-decor"),
      shaft: $("shaft"),
      towerScroll: $("tower-scroll"),
      floors: $("floors"),
      lobbySign: $("lobby-sign"),
      visitorBtn: $("visitor-btn"),
      visitorArt: $("visitor-art"),
      cabin: $("cabin"),
      cabinFace: $("cabin-face"),
      buildBtn: $("build-btn"),
      buildCost: $("build-cost"),
      nextFloorNo: $("next-floor-no"),
      goalsBtn: $("goals-btn"),
      goalsBadge: $("goals-badge"),
      residentsBtn: $("residents-btn"),
      boothBtn: $("booth-btn"),
      liftBtn: $("lift-btn"),
      liftLevel: $("lift-level"),
      statFloors: $("stat-floors"),
      statResidents: $("stat-residents"),
      statIncome: $("stat-income"),
      deskGoalList: $("desk-goal-list"),
      helpBtn: $("help-btn"),
      modal: $("modal"),
      sheet: $("sheet")
    };
    T.load();
    renderTower();
    wire();
    window.requestAnimationFrame(frame);

    var pile = T.offlinePile();
    if (pile) {
      offlinePrompted = true;
      openSheet({ kind: "offline" });
    } else if (!T.state.helpSeen) {
      openSheet({ kind: "help" });
    }
  }

  window.TinyUI = {
    renderTower: renderTower,
    updateLive: updateLive,
    openShop: openShop,
    openBuild: openBuild,
    openGoals: openGoals,
    openBooth: openBooth,
    openResidents: openResidents,
    openLift: openLift,
    openVisitor: openVisitor,
    openGift: openGift,
    openHelp: function () { openSheet({ kind: "help" }); },
    closeSheet: closeSheet,
    refresh: function () { renderTower(); updateLive(); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
