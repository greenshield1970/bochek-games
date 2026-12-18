/* Idle Lake Fishing — sheet content: How to play, Upgrades, Helpers, lake map, fish book, goals, fresh season, daily gift and the away catch.
   The screen logic stays in game-ui.js. */
(function () {
  "use strict";
  var T = window.LakeCore;
  var A = window.LakeArt;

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

  function buyButton(action, cost, enabled, label) {
    return '<button class="btn btn--small btn--buy' + (enabled ? "" : " is-poor") + '" type="button" data-action="' + action + '"' + (enabled ? "" : " disabled") + ">" +
      ic("ic-coin") + (label ? label + " · " : "") + T.fmt(cost) + "</button>";
  }

  function stepBlock(art, num, title, text) {
    return '<div class="how-step"><span class="how-step__art">' + art + '</span><span class="how-step__num">' + num + '</span>' +
      '<span class="how-step__text"><b>' + title + "</b><span>" + text + "</span></span></div>";
  }

  function sheetHtml(kind, sheetData) {
    var st = T.state;
    var coins = st.coins;

    if (kind === "help") {
      return {
        title: "How to play",
        body:
          '<p class="sheet-lead">Welcome to Loonbottom Lake. Here is the whole game in a few short steps.</p>' +
          stepBlock(A.fish("bluegill"), 1, "Watch the bobber", "Fish bite over time at the dock and the boat. When the bobber dips and the tag says Bite, tap that spot to reel the fish in.") +
          stepBlock(A.fish("boot"), 2, "Fill the cooler", "Every catch lands in the cooler. Tap Sell catch to turn the whole pile into coins. Leftover fish keep until you sell them.") +
          stepBlock(A.fish("bass"), 3, "Upgrade and hire", "Spend coins on a better rod, better bait and a bigger boat. Helpers like the Dock Hand reel in bites on their own, so the lake fishes while you watch or while you are away.") +
          stepBlock(A.fish("goldie"), 4, "Explore and start fresh", "Unlock hotspots on the lake map for lasting bonuses. When a season fills up, start a fresh season to earn a star: every star makes all future catches worth more and bite faster.") +
          '<p class="sheet-note">The lake keeps catching fish while the game is closed, with no time cap. Open the daily gift at the top of the screen once a day. No ads, no paid coins.</p>',
        foot: '<button class="btn btn--primary" type="button" data-action="close">Got it</button>'
      };
    }

    if (kind === "upgrades") {
      var dockInt = T.interval("dock");
      var dockVal = T.valueMult("dock");
      var rod = st.rod, bait = st.bait, boat = st.boat;

      var rodCard =
        '<div class="up-card">' +
          '<span class="up-card__icon up-card__icon--rod">' + ic("ic-rod") + "</span>" +
          '<div class="up-card__body">' +
            '<h3 class="up-card__title">Rod <span class="lvl">Lv ' + rod + '</span></h3>' +
            '<p class="up-card__now">Dock bite every ' + dockInt.toFixed(1) + " s · fish value ×" + dockVal.toFixed(2) + "</p>" +
            (rod >= T.ROD_MAX
              ? '<p>Top level. That rod has seen things.</p>'
              : '<p>Next level: every ' + (dockInt / 1.14).toFixed(1) + " s · fish value ×" + (dockVal * 1.06).toFixed(2) + " (+6%)</p>") +
          "</div>" +
          (rod >= T.ROD_MAX
            ? '<div class="up-card__side"><span class="state-pill state-pill--open">Max</span></div>'
            : '<div class="up-card__side"><small>Upgrade</small>' + buyButton("up-rod", T.rodCost(), coins >= T.rodCost()) + "</div>") +
        "</div>";

      var baitCard =
        '<div class="up-card">' +
          '<span class="up-card__icon up-card__icon--bait">' + ic("ic-bait") + "</span>" +
          '<div class="up-card__body">' +
            '<h3 class="up-card__title">Bait <span class="lvl">Lv ' + bait + '</span></h3>' +
            '<p class="up-card__now">Fish value ×' + T.valueMult("dock").toFixed(2) + " · rare fish +" + Math.round(T.luckMult() * 100) + "% more likely</p>" +
            (bait >= T.BAIT_MAX
              ? '<p>Top level. The fish line up for it.</p>'
              : '<p>Next level: fish value +20% · rare fish +10% more likely</p>') +
          "</div>" +
          (bait >= T.BAIT_MAX
            ? '<div class="up-card__side"><span class="state-pill state-pill--open">Max</span></div>'
            : '<div class="up-card__side"><small>Upgrade</small>' + buyButton("up-bait", T.baitCost(), coins >= T.baitCost()) + "</div>") +
        "</div>";

      var boatCard;
      if (boat < 1) {
        boatCard =
          '<div class="up-card">' +
            '<span class="up-card__icon up-card__icon--boat">' + ic("ic-boat") + "</span>" +
            '<div class="up-card__body">' +
              '<h3 class="up-card__title">Boat <span class="lvl">No boat yet</span></h3>' +
              '<p class="up-card__now">A boat opens a second spot with richer fish, no old boots, and later the Lake Sturgeon and Goldie.</p>' +
              "<p>Next: Rowboat. Boat fish are worth ×1.30, rare fish are 12% more likely, and the Fishing Guide can join.</p>" +
            "</div>" +
            '<div class="up-card__side"><small>Buy</small>' + buyButton("up-boat", T.boatCost(), coins >= T.boatCost()) + "</div>" +
          "</div>";
      } else {
        var boatInt = T.interval("boat");
        var boatVal = T.valueMult("boat");
        boatCard =
          '<div class="up-card">' +
            '<span class="up-card__icon up-card__icon--boat">' + ic("ic-boat") + "</span>" +
            '<div class="up-card__body">' +
              '<h3 class="up-card__title">' + esc(T.BOAT_NAMES[boat]) + ' <span class="lvl">Boat Lv ' + boat + "</span></h3>" +
              '<p class="up-card__now">Boat bite every ' + boatInt.toFixed(1) + " s · boat fish value ×" + boatVal.toFixed(2) + "</p>" +
              (boat >= T.BOAT_MAX
                ? "<p>Top boat. It has a chimney. It is basically a house.</p>"
                : "<p>Next: " + esc(T.BOAT_NAMES[boat + 1]) + " — every " + (boatInt / 1.14).toFixed(1) + " s · boat fish value +30%</p>") +
            "</div>" +
            (boat >= T.BOAT_MAX
              ? '<div class="up-card__side"><span class="state-pill state-pill--open">Max</span></div>'
              : '<div class="up-card__side"><small>Upgrade</small>' + buyButton("up-boat", T.boatCost(), coins >= T.boatCost()) + "</div>") +
          "</div>";
      }

      return {
        title: "Upgrades",
        body:
          '<p class="sheet-lead">Better gear means faster bites and more coins for every fish. Upgrades apply to new catches.</p>' +
          rodCard + baitCard + boatCard +
          '<p class="sheet-note">A bigger boat also makes rare fish a little more likely, by 12% per boat level.</p>'
      };
    }

    if (kind === "helpers") {
      var cards = T.HELPERS.map(function (h) {
        var lvl = st.helpers[h.id];
        var locked = T.helperLocked(h.id);
        var maxed = T.helperMaxed(h.id);
        var cost = T.helperCost(h.id);
        var side;
        if (locked) side = '<div class="up-card__side"><span class="state-pill state-pill--locked">Needs a boat</span></div>';
        else if (maxed) side = '<div class="up-card__side"><span class="state-pill state-pill--open">Max</span></div>';
        else side = '<div class="up-card__side"><small>' + (lvl === 0 ? "Hire" : "Level up") + "</small>" + buyButton("helper-" + h.id, cost, coins >= cost) + "</div>";
        return '<div class="up-card">' +
          '<span class="up-card__pic">' + A.helper(h.id) + "</span>" +
          '<div class="up-card__body">' +
            '<h3 class="up-card__title">' + esc(h.name) + ' <span class="lvl">' + esc(h.role) + (lvl > 0 ? " · Lv " + lvl : "") + "</span></h3>" +
            '<p class="up-card__now">' + (locked ? "Needs a boat first." : lvl > 0 ? "On duty and reeling bites by themselves." : "Not hired yet.") + "</p>" +
            "<p>" + esc(h.desc) + "</p>" +
          "</div>" + side +
        "</div>";
      }).join("");
      return {
        title: "Helpers",
        body: '<p class="sheet-lead">Helpers reel in ready bites on their own after a short moment, and each level makes their spot better. They work even while the game is closed.</p>' + cards
      };
    }

    if (kind === "map") {
      var sel = sheetData.sel || "dock";
      var pins = A.MAP_PINS.map(function (pin) {
        var idx = 0;
        T.HOTSPOTS.forEach(function (h, i) { if (h.id === pin.id) idx = i; });
        var open = T.hasHotspot(pin.id);
        return '<button class="map-pin ' + (open ? "is-open" : "is-locked") + (sel === pin.id ? " is-active" : "") + '" type="button" data-action="pin-' + pin.id + '" ' +
          'style="left:' + pct(pin.x / 480) + ";top:" + pct(pin.y / 300) + '" aria-label="' + esc(T.HOTSPOT_BY_ID[pin.id].name) + (open ? ", open" : ", locked") + '">' + (idx + 1) + "</button>";
      }).join("");

      var cur = T.HOTSPOT_BY_ID[sel] || T.HOTSPOTS[0];
      var curOpen = T.hasHotspot(cur.id);
      var prog = T.hotspotProgress(cur);
      var detail =
        '<div class="map-detail">' +
          '<span class="map-detail__art">' + A.hotspot(cur.id) + "</span>" +
          '<div class="map-detail__body">' +
            '<h3 class="map-detail__title">' + esc(cur.name) + ' <span class="state-pill ' + (curOpen ? "state-pill--open" : "state-pill--locked") + '">' + (curOpen ? "Open" : "Locked") + "</span></h3>" +
            "<p>" + esc(cur.blurb) + "</p>" +
            (curOpen
              ? '<p class="map-detail__bonus">' + esc(cur.desc) + "</p>"
              : '<p class="map-detail__req">' + esc(cur.reqText) + " · " + T.fmt(prog.have) + " / " + T.fmt(prog.need) + "</p>" +
                '<span class="pbar"><span class="pbar__fill" style="width:' + pct(prog.have / prog.need) + '"></span></span>' +
                '<p class="map-detail__bonus">Bonus when open: ' + esc(cur.desc) + "</p>") +
          "</div>" +
        "</div>";

      var rows = T.HOTSPOTS.map(function (h) {
        var open = T.hasHotspot(h.id);
        var stateText = open ? (h.id === "dock" ? "Home dock" : h.desc.replace(/\.$/, "")) : "Locked";
        return '<li><button class="map-row ' + (open ? "is-open" : "is-locked") + (sel === h.id ? " is-active" : "") + '" type="button" data-action="row-' + h.id + '">' +
          '<span class="map-row__dot"></span><span class="map-row__name">' + esc(h.name) + '</span><span class="map-row__state">' + esc(stateText) + "</span></button></li>";
      }).join("");

      return {
        title: "Lake map",
        body:
          '<p class="sheet-lead">' + st.hotspots.length + " of " + T.HOTSPOTS.length + " hotspots open. Each one unlocks by progress and adds a lasting bonus for the rest of the season. Tap a pin to see it.</p>" +
          '<div class="map-wrap"><div class="map-wrap__art">' + A.lakeMap() + "</div>" + pins + "</div>" +
          detail +
          '<ul class="map-list">' + rows + "</ul>"
      };
    }

    if (kind === "book") {
      var species = 0;
      T.FISH.forEach(function (f) { if ((st.caughtById[f.id] || 0) > 0) species++; });
      var cards2 = T.FISH.map(function (f) {
        var got = st.caughtById[f.id] || 0;
        var locked = !T.fishUnlocked(f);
        var R = T.RARITY[f.rarity];
        var meta;
        if (got > 0) meta = T.fmt(f.value) + " coins base · " + f.size;
        else if (locked) {
          var reqs = [];
          if (f.need > st.seasonCaught) reqs.push("Catch " + f.need + " in a season");
          if (f.boatOnly && st.boat < 1) reqs.push("From the boat");
          meta = reqs.join(" · ");
        } else meta = T.fmt(f.value) + " coins base · " + f.size + " · in the lake now";
        return '<div class="book-card' + (got > 0 ? "" : " is-locked") + '">' +
          '<span class="book-card__art">' + A.fish(f.id) + "</span>" +
          '<span class="book-card__body">' +
            '<span class="book-card__name">' + (got > 0 || !locked ? esc(f.name) : "? ? ?") + "</span>" +
            '<span class="rarity" style="background:' + R.color + '">' + R.label + "</span>" +
            '<span class="book-card__meta">' + esc(meta) + "</span>" +
            '<span class="book-card__count">' + (got > 0 ? "Caught ×" + T.fmt(got) : locked ? "Not unlocked yet" : "Not caught yet") + "</span>" +
          "</span>" +
        "</div>";
      }).join("");
      var unlockedCount = 0;
      T.FISH.forEach(function (f) { if (T.fishUnlocked(f) && (!f.boatOnly || st.boat >= 1)) unlockedCount++; });
      return {
        title: "Fish book",
        body:
          '<p class="sheet-lead">' + species + " of " + T.FISH.length + " kinds caught. " + T.fmt(st.totalCaught) + " fish in total. Rare fish take longer to bite, so be patient and keep the bait fresh.</p>" +
          '<div class="book-grid">' + cards2 + "</div>" +
          '<p class="sheet-note">' + unlockedCount + " kinds are in the lake for you right now. Catch more fish in a season and buy a boat to unlock the rest.</p>"
      };
    }

    if (kind === "goals") {
      var list = T.goalList();
      var claimedAll = list.every(function (g) { return g.claimed; });
      var rows2 = list.map(function (g) {
        var action;
        if (g.claimed) action = '<span class="state-pill state-pill--open">Claimed</span>';
        else if (g.claimable) action = '<button class="btn btn--small btn--buy" type="button" data-action="goal-' + g.id + '">Claim</button>';
        else action = '<span class="state-pill">In progress</span>';
        return '<div class="goal-row' + (g.claimed ? " is-claimed" : "") + '">' +
          '<div class="goal-row__top"><span class="goal-row__title">' + esc(g.title) + '</span>' +
          '<span class="goal-row__reward">' + ic("ic-coin") + "+" + T.fmt(g.reward) + "</span></div>" +
          '<p class="goal-row__desc">' + esc(g.desc) + "</p>" +
          '<div class="goal-row__foot"><span class="pbar' + (g.raw >= g.need ? " pbar--done" : "") + '"><span class="pbar__fill" style="width:' + pct(g.have / g.need) + '"></span></span>' +
          '<span class="goal-row__prog">' + T.fmt(g.have) + " / " + T.fmt(g.need) + "</span>" + action + "</div>" +
        "</div>";
      }).join("");
      return {
        title: "Goals",
        body: '<p class="sheet-lead">' + (claimedAll ? "All " + list.length + " goals claimed. The lake is proud of you." : "Claim each goal once for a pile of coins.") + "</p>" + rows2
      };
    }

    if (kind === "season") {
      var confirm = !!sheetData.confirm;
      var can = T.canSeason();
      var next = T.seasonNumber() + 1;
      var hero =
        '<div class="season-hero">' +
          '<span class="season-hero__stars">' + seasonStars(st.stars) + "</span>" +
          '<span class="season-hero__title">Season ' + T.seasonNumber() + "</span>" +
          '<span class="season-hero__sub">' + (st.stars > 0
            ? "Lasting bonus: +" + Math.round(T.seasonsValueBonus() * 100) + "% catch value and +" + Math.round(T.seasonsSpeedBonus() * 100) + "% bite speed"
            : "No stars yet. Finish a season to earn one.") + "</span>" +
        "</div>";
      var body =
        hero +
        '<ul class="bonus-list">' +
          '<li class="is-keep">' + ic("ic-star") + "Each star is forever: +30% catch value, +12% bite speed and +10% rare fish chance for every season after.</li>" +
          '<li class="is-keep">' + ic("ic-book") + "Kept: your fish book, goals, lifetime stats and daily gift.</li>" +
          '<li class="is-reset">' + ic("ic-rod") + "Reset: coins, rod, bait, boat, helpers, hotspots and the cooler.</li>" +
        "</ul>" +
        '<div class="up-card"><div class="up-card__body">' +
          '<h3 class="up-card__title">This season <span class="lvl">' + T.fmt(st.seasonCaught) + " / " + T.SEASON_NEED + ' fish</span></h3>' +
          "<p>" + (can ? "Ready for a fresh start. A new season begins faster and richer than the last." : "Catch " + T.fmt(T.SEASON_NEED - st.seasonCaught) + " more fish this season to start a fresh one.") + "</p>" +
          '<span class="pbar' + (can ? " pbar--done" : "") + '"><span class="pbar__fill" style="width:' + pct(st.seasonCaught / T.SEASON_NEED) + '"></span></span>' +
        "</div></div>";
      var foot;
      if (confirm && can) {
        foot =
          '<button class="btn btn--primary" type="button" data-action="season-confirm">Yes, start Season ' + next + "</button>" +
          '<button class="btn" type="button" data-action="season-cancel">Not yet</button>';
      } else {
        foot = '<button class="btn btn--primary" type="button" data-action="season-go"' + (can ? "" : " disabled") + ">" +
          (can ? "Start Season " + next : "Catch " + T.fmt(T.SEASON_NEED - st.seasonCaught) + " more fish first") + "</button>";
      }
      if (confirm && can) body += '<p class="sheet-note">This starts Season ' + next + " and resets the season. Your stars and fish book stay.</p>";
      return { title: "Fresh season", body: body, foot: foot };
    }

    if (kind === "gift") {
      var gift = sheetData.gift;
      if (gift) {
        var gf = T.FISH_BY_ID[gift.fish];
        return {
          title: "Daily gift",
          body:
            '<div class="gift-view">' +
              '<span class="gift-view__art">' + A.giftBox() + "</span>" +
              '<h3 class="gift-view__title">A gift from the lake!</h3>' +
              '<div class="gift-view__reward">' +
                '<span class="gift-prize">' + ic("ic-coin") + "+" + T.fmt(gift.coins) + " coins</span>" +
                '<span class="gift-prize"><span class="gift-prize__fish">' + A.fish(gf.id) + "</span>" + esc(gf.name) + " (+" + T.fmt(gift.value) + ")</span>" +
              "</div>" +
              '<p class="gift-view__text">The fish is already in your cooler. One gift arrives each day.</p>' +
            "</div>",
          foot: '<button class="btn btn--primary" type="button" data-action="close">Nice!</button>'
        };
      }
      if (T.giftAvailable()) {
        return {
          title: "Daily gift",
          body:
            '<div class="gift-view is-ready">' +
              '<span class="gift-view__art">' + A.giftBox() + "</span>" +
              '<h3 class="gift-view__title">Today\'s gift is waiting</h3>' +
              '<p class="gift-view__text">Open it for about ' + T.fmt(T.giftPreview()) + " coins and a fresh fish for the cooler.</p>" +
            "</div>",
          foot: '<button class="btn btn--primary" type="button" data-action="gift-open">Open gift</button>'
        };
      }
      return {
        title: "Daily gift",
        body:
          '<div class="gift-view">' +
            '<span class="gift-view__art">' + A.giftBox() + "</span>" +
            '<h3 class="gift-view__title">Come back tomorrow</h3>' +
            '<p class="gift-view__text">You already opened today\'s gift. A new one arrives each day.</p>' +
          "</div>",
        foot: '<button class="btn" type="button" data-action="close">Close</button>'
      };
    }

    if (kind === "offline") {
      var off = sheetData.offline;
      if (!off) return { title: "While you were away", body: '<p class="sheet-lead">Welcome back to the lake.</p>', foot: '<button class="btn btn--primary" type="button" data-action="close">Keep fishing</button>' };
      var pills = off.got.map(function (g) {
        var f = T.FISH_BY_ID[g.id];
        return '<span class="fish-pill"><span class="fish-pill__art">' + A.fish(f.id) + "</span>" + esc(f.name) + ' <span class="fish-pill__n">×' + T.fmt(g.n) + "</span></span>";
      }).join("");
      var totalFish = 0;
      off.got.forEach(function (g) { totalFish += g.n; });
      return {
        title: "While you were away",
        body:
          '<div class="offline-view">' +
            '<p class="offline-view__sub">You were away for</p>' +
            '<p class="offline-view__time">' + durText(off.sec) + "</p>" +
            '<p class="offline-view__sub">The lake kept biting. No time cap, ever. ' + T.fmt(totalFish) + (totalFish === 1 ? " fish" : " fish") + " jumped into your cooler:</p>" +
            '<div class="offline-list">' + pills + "</div>" +
            '<span class="offline-view__total">' + ic("ic-coin") + "Worth +" + T.fmt(off.coins) + " coins</span>" +
          "</div>",
        foot:
          '<button class="btn btn--primary" type="button" data-action="offline-sell">Sell all</button>' +
          '<button class="btn" type="button" data-action="offline-keep">Keep for later</button>'
      };
    }

    return null;
  }

  window.LakeUISheets = { html: sheetHtml };
})();
