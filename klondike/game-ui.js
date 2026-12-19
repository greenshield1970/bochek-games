/* Klondike solitaire screen: the card DOM, tap-to-pick and tap-to-place input, undo, hint, auto-finish,
   the win sheet, timer display, stats display and small synth sounds. All rules live in KlondikeCore (game.js). */
(function () {
  "use strict";

  var Core = window.KlondikeCore;
  var SUITS = Core.SUITS;
  var RANKS = Core.RANKS;
  var suitOf = Core.suitOf;
  var rankOf = Core.rankOf;
  var isRed = Core.isRed;

  var boardEl = document.getElementById("board");
  var timeEl = document.getElementById("time");
  var movesEl = document.getElementById("moves");
  var winsEl = document.getElementById("wins");
  var streakEl = document.getElementById("streak");
  var newBtn = document.getElementById("new-btn");
  var undoBtn = document.getElementById("undo-btn");
  var hintBtn = document.getElementById("hint-btn");
  var draw1Btn = document.getElementById("draw1");
  var draw3Btn = document.getElementById("draw3");
  var soundBtn = document.getElementById("sound-btn");
  var soundIcon = document.getElementById("sound-icon");
  var toastEl = document.getElementById("toast");
  var winEl = document.getElementById("win");
  var winClose = document.getElementById("win-close");
  var winNew = document.getElementById("win-new");
  var winTime = document.getElementById("win-time");
  var winMoves = document.getElementById("win-moves");
  var winWon = document.getElementById("win-won");
  var winStreak = document.getElementById("win-streak");
  var winNote = document.getElementById("win-note");

  var sel = null;          // { from, ids, single, time }
  var hint = null;         // { cards: [ids], target: { zone, pile } }
  var hintTimer = 0;
  var toastTimer = 0;
  var autoRunning = false;
  var autoTimer = 0;
  var layout = { cw: 48, ch: 68, up: 21, down: 11 };
  var lastTap = { key: "", time: 0 };

  /* ---------- Small helpers ---------- */

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + ":" + (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove("is-on"); }, 2300);
  }

  function bump(el) {
    if (!el) return;
    el.classList.remove("is-bump");
    void el.offsetWidth;
    el.classList.add("is-bump");
  }

  /* ---------- Sound (small synth blips, made on first tap, never blocks play) ---------- */

  var audio = null;

  function ensureAudio() {
    if (audio) return audio;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { audio = new AC(); } catch (e) { audio = null; }
    return audio;
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!audio) return;
    try {
      var t0 = audio.currentTime + (delay || 0);
      var o = audio.createOscillator();
      var g = audio.createGain();
      o.type = type || "triangle";
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.06, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(audio.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    } catch (e) { /* sound is optional */ }
  }

  function sfx(kind) {
    var st = Core.state();
    if (!st || !st.sound) return;
    if (!ensureAudio()) return;
    if (audio.state === "suspended") { try { audio.resume(); } catch (e) {} }
    if (kind === "pick") tone(520, 0.05, "sine", 0.055, 0, 600);
    else if (kind === "move") { tone(300, 0.07, "triangle", 0.07, 0, 220); tone(620, 0.04, "sine", 0.03, 0.02); }
    else if (kind === "found") { tone(660, 0.07, "sine", 0.06, 0); tone(990, 0.09, "sine", 0.055, 0.06); }
    else if (kind === "draw") tone(430, 0.05, "sine", 0.05, 0, 500);
    else if (kind === "recycle") { tone(300, 0.06, "sine", 0.05, 0, 380); tone(460, 0.07, "sine", 0.05, 0.05); }
    else if (kind === "bad") tone(170, 0.12, "sawtooth", 0.045, 0, 120);
    else if (kind === "win") {
      var notes = [523, 659, 784, 1047, 1319];
      for (var i = 0; i < notes.length; i++) tone(notes[i], 0.16, "triangle", 0.07, i * 0.09);
      tone(1568, 0.4, "sine", 0.05, 0.5);
    }
  }

  /* ---------- Card HTML ---------- */

  function suitSvg(suit) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#s-' + SUITS[suit] + '"></use></svg>';
  }

  function cardHTML(id, up, attrs, top, extra) {
    extra = extra || "";
    if (!up) return '<div class="card card--back ' + extra + '" ' + attrs + ' style="top:' + top + 'px"></div>';
    var suit = suitOf(id), rank = rankOf(id);
    return '<div class="card card--face ' + (isRed(id) ? "is-red" : "is-black") + " " + extra + '" ' + attrs + ' style="top:' + top + 'px">' +
      '<span class="card__corner"><b>' + RANKS[rank] + '</b>' + suitSvg(suit) + '</span>' +
      '<span class="card__pip">' + suitSvg(suit) + '</span>' +
      '<span class="card__corner card__corner--br" aria-hidden="true"><b>' + RANKS[rank] + '</b>' + suitSvg(suit) + '</span>' +
      '</div>';
  }

  /* ---------- Render ---------- */

  var dropIds = null;   // cards that just moved, for the landing animation
  var flipIds = null;   // card that just turned face up

  function measure() {
    var w = boardEl.clientWidth;
    if (!w) w = 376;
    var cw = (w - 10 - 6 * 4) / 7;
    var ch = cw * 1.4;
    layout = {
      cw: cw,
      ch: ch,
      up: Math.max(16, Math.round(ch * 0.31)),
      down: Math.max(8, Math.round(ch * 0.155))
    };
    boardEl.style.setProperty("--cw", cw.toFixed(2) + "px");
  }

  function isSelId(id) {
    if (!sel) return false;
    for (var i = 0; i < sel.ids.length; i++) if (sel.ids[i] === id) return true;
    return false;
  }

  function isHintId(id) {
    if (!hint) return false;
    for (var i = 0; i < hint.cards.length; i++) if (hint.cards[i] === id) return true;
    return false;
  }

  // The pile index a hint points at, for the given kind of place (tableau, foundation or stock), or null.
  function hintTarget(kind) {
    if (!hint || !hint.target) return null;
    var t = hint.target;
    var type = t.type || t.zone || "";
    return type === kind ? (typeof t.pile === "number" ? t.pile : 0) : null;
  }

  function classesFor(id) {
    var c = "";
    if (isSelId(id)) c += " is-sel";
    if (dropIds && dropIds.indexOf(id) !== -1) c += " is-drop";
    if (flipIds && flipIds.indexOf(id) !== -1) c += " is-flip";
    if (isHintId(id)) c += " is-hint";
    return c;
  }

  function render() {
    var st = Core.state();
    if (!st) return;
    measure();
    var html = [];

    // Stock
    html.push('<div class="zone zone--stock" data-zone="stock" role="button" tabindex="0" aria-label="Stock, ' + st.stock.length + ' cards left">');
    if (st.stock.length) {
      html.push('<div class="card card--back card--stock"></div>');
      html.push('<span class="stock__count">' + st.stock.length + '</span>');
    } else {
      html.push('<span class="zone__ghost" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#ic-recycle"></use></svg></span>');
    }
    html.push('</div>');

    // Waste
    html.push('<div class="zone zone--waste" data-zone="waste">');
    if (!st.waste.length) {
      html.push('<span class="zone__ghost zone__ghost--waste" aria-hidden="true"></span>');
    } else {
      var fan = st.waste.length;
      var start = Math.max(0, fan - 3);
      for (var wi = start; wi < fan; wi++) {
        var isTop = wi === fan - 1;
        var wattrs = 'data-zone="waste" data-id="' + st.waste[wi] + '" data-idx="' + wi + '" data-wi="' + (wi - start) + '"';
        html.push(cardHTML(st.waste[wi], true, wattrs, 0, (isTop ? "" : "is-under-" + (wi - start)) + classesFor(st.waste[wi])));
      }
    }
    html.push('</div>');

    // Spacer
    html.push('<div class="zone zone--gap" aria-hidden="true"></div>');

    // Foundations
    for (var f = 0; f < 4; f++) {
      var fp = st.foundations[f];
      html.push('<div class="zone zone--found" data-zone="foundation" data-fpile="' + f + '" aria-label="Foundation for ' + SUITS[f] + '">');
      if (!fp.length) {
        html.push('<span class="zone__ghost" aria-hidden="true">' + suitSvg(f) + '</span>');
      } else {
        var topId = fp[fp.length - 1];
        html.push(cardHTML(topId, true, 'data-zone="foundation" data-fpile="' + f + '" data-id="' + topId + '"', 0, classesFor(topId)));
      }
      html.push('</div>');
    }

    // Tableau
    for (var p = 0; p < 7; p++) {
      var pile = st.tableau[p];
      var y = 0, last = 0, cls = "pile";
      var cards = [];
      for (var i = 0; i < pile.length; i++) {
        var c = pile[i];
        last = c.up ? layout.up : layout.down;
        var isTopCard = i === pile.length - 1;
        var extra = classesFor(c.id) + (c.up ? (isTopCard ? " is-top" : "") : "");
        cards.push(cardHTML(c.id, c.up, 'data-zone="tableau" data-pile="' + p + '" data-idx="' + i + '" data-id="' + c.id + '"', Math.round(y), extra.trim()));
        y += last;
      }
      var h = pile.length ? Math.round(y - last + layout.ch) : Math.round(layout.ch + 4);
      if (hintTarget("tableau") === p) cls += " is-hint-target";
      html.push('<div class="' + cls + '" data-zone="tableau" data-pile="' + p + '" aria-label="Tableau pile ' + (p + 1) + ', ' + pile.length + ' cards" style="height:' + h + 'px">' + cards.join("") + '</div>');
    }

    boardEl.innerHTML = html.join("");
    if (hintTarget("foundation") !== null) {
      var fz = boardEl.querySelector('.zone--found[data-fpile="' + hintTarget("foundation") + '"]');
      if (fz) fz.classList.add("is-hint-target");
    }
    // Waste cards fan sideways so the packet reads as a small stack.
    var wcards = boardEl.querySelectorAll('.zone--waste .card');
    for (var w = 0; w < wcards.length; w++) {
      wcards[w].style.left = ((wcards[w].dataset.wi | 0) * layout.cw * 0.34).toFixed(1) + "px";
    }
    if (hintTarget("stock") !== null) {
      var sz = boardEl.querySelector(".zone--stock");
      if (sz) sz.classList.add("is-hint-target");
    }
    dropIds = null;
    flipIds = null;
  }

  /* ---------- HUD ---------- */

  function updateHud() {
    var st = Core.state();
    if (!st) return;
    timeEl.textContent = fmtTime(st.elapsed);
    movesEl.textContent = String(st.moves);
    winsEl.textContent = String(st.stats.won);
    streakEl.textContent = String(st.stats.streak);
    undoBtn.disabled = !st.undo.length || st.status === "won" || autoRunning;
    hintBtn.disabled = st.status === "won" || autoRunning;
    newBtn.disabled = false;
    draw1Btn.setAttribute("aria-pressed", st.drawMode === 1 ? "true" : "false");
    draw3Btn.setAttribute("aria-pressed", st.drawMode === 3 ? "true" : "false");
    soundBtn.setAttribute("aria-pressed", st.sound ? "true" : "false");
    soundIcon.setAttribute("href", st.sound ? "#ic-sound" : "#ic-mute");
    boardEl.classList.toggle("is-won", st.status === "won");
    boardEl.classList.toggle("is-auto", autoRunning);
  }

  /* ---------- Selection ---------- */

  function cardsFrom(pileIdx, idx) {
    var pile = Core.state().tableau[pileIdx];
    var out = [];
    for (var i = idx; i < pile.length; i++) out.push(pile[i].id);
    return out;
  }

  function select(from, ids, single) {
    sel = { from: from, ids: ids, single: !!single, time: Date.now() };
    render();
  }

  function clearSel(doRender) {
    if (!sel) return;
    sel = null;
    if (doRender !== false) render();
  }

  function shakeSelection() {
    // Remove and re-add the class on the selected cards so the shake replays.
    var els = boardEl.querySelectorAll(".card.is-sel");
    for (var i = 0; i < els.length; i++) {
      els[i].classList.remove("is-bad");
      void els[i].offsetWidth;
      els[i].classList.add("is-bad");
    }
  }

  function invalid(msg) {
    sfx("bad");
    shakeSelection();
    if (msg) toast(msg);
  }

  /* ---------- Moving ---------- */

  function afterMove(res, to, flipped) {
    dropIds = res.cards;
    flipIds = flipped || null;
    render();
    updateHud();
    sfx(to.type === "foundation" ? "found" : "move");
    bump(to.type === "foundation" ? null : movesEl);
    if (res.won) {
      winFlow();
      return;
    }
    if (!autoRunning && Core.allFaceUp() && Core.autoStep()) {
      startAuto();
    }
  }

  function tryMove(from, to) {
    clearHintSilent();
    var st = Core.state();
    var flipped = null;
    if (from.type === "tableau") {
      var pile = st.tableau[from.pile];
      var underIdx = from.index - 1;
      if (underIdx >= 0 && !pile[underIdx].up) flipped = [pile[underIdx].id];
    }
    var res = Core.move({ from: from, to: to });
    if (!res.ok) {
      invalid("That card can not go there.");
      return false;
    }
    sel = null;
    afterMove(res, to, flipped);
    return true;
  }

  function clearHintSilent() {
    if (!hint) return;
    hint = null;
    window.clearTimeout(hintTimer);
  }

  function doDraw() {
    clearHintSilent();
    var kind = Core.draw();
    if (!kind) { sfx("bad"); return; }
    sel = null;
    dropIds = null;
    render();
    updateHud();
    sfx(kind);
    bump(movesEl);
  }

  function doUndo() {
    if (autoRunning) return;
    clearHintSilent();
    if (!Core.undo()) { sfx("bad"); return; }
    sel = null;
    dropIds = null;
    flipIds = null;
    render();
    updateHud();
    sfx("recycle");
  }

  function doHint() {
    if (autoRunning) return;
    var mv = Core.hint();
    sel = null;
    if (!mv) {
      hint = null;
      render();
      toast("No move is open. Try Undo or a new game.");
      sfx("bad");
      return;
    }
    if (mv.from.type === "stock") {
      hint = { cards: [], target: { zone: "stock", pile: 0 } };
      render();
      toast(Core.state().stock.length ? "Tap the stock to draw." : "Tap the stock to turn the waste over.");
      window.clearTimeout(hintTimer);
      hintTimer = window.setTimeout(function () { hint = null; render(); }, 1800);
      return;
    }
    var cards = mv.from.type === "waste"
      ? [Core.state().waste[Core.state().waste.length - 1]]
      : cardsFrom(mv.from.pile, mv.from.index);
    hint = { cards: cards, target: mv.to };
    render();
    sfx("pick");
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(function () { hint = null; render(); }, 2000);
  }

  /* ---------- Auto-finish ---------- */

  function startAuto() {
    if (autoRunning) return;
    autoRunning = true;
    updateHud();
    toast("All cards are face up. Finishing the game for you.");
    autoTimer = window.setTimeout(autoTick, 260);
  }

  function stopAuto() {
    autoRunning = false;
    window.clearTimeout(autoTimer);
  }

  function autoTick() {
    if (!autoRunning) return;
    var mv = Core.autoStep();
    if (!mv) { autoRunning = false; updateHud(); render(); return; }
    var res = Core.move(mv);
    if (!res.ok) { autoRunning = false; updateHud(); return; }
    dropIds = res.cards;
    flipIds = null;
    render();
    sfx("found");
    updateHud();
    if (res.won) {
      autoRunning = false;
      updateHud();
      winFlow();
      return;
    }
    autoTimer = window.setTimeout(autoTick, 130);
  }

  /* ---------- Win sheet ---------- */

  function showWin() {
    var st = Core.state();
    winTime.textContent = fmtTime(st.elapsed);
    winMoves.textContent = String(st.moves);
    winWon.textContent = String(st.stats.won);
    winStreak.textContent = String(st.stats.streak);
    var bt = st.stats.bestTime, bm = st.stats.bestMoves;
    var note = "All 52 cards are home.";
    if (bt !== null) note += " Best time " + fmtTime(bt) + ".";
    if (bm !== null) note += " Best moves " + bm + ".";
    winNote.textContent = note;
    winEl.hidden = false;
    document.body.classList.add("is-over");
    window.clearTimeout(autoTimer);
    window.setTimeout(function () { winNew.focus(); }, 60);
  }

  function hideWin() {
    winEl.hidden = true;
    document.body.classList.remove("is-over");
  }

  function winFlow() {
    stopAuto();
    sel = null;
    hint = null;
    render();
    updateHud();
    sfx("win");
    showWin();
  }

  function startNewGame() {
    stopAuto();
    hideWin();
    clearHintSilent();
    sel = null;
    dropIds = null;
    flipIds = null;
    Core.newGame();
    render();
    updateHud();
    sfx("recycle");
  }

  /* ---------- Input ---------- */

  function pileFromEl(el) {
    return parseInt(el.dataset.pile, 10);
  }

  function onBoardActivate(ev) {
    if (autoRunning) return;
    var cardEl = ev.target.closest ? ev.target.closest(".card") : null;
    var zoneEl = ev.target.closest ? ev.target.closest("[data-zone]") : null;
    if (!zoneEl) {
      // Tapped the gap between slots.
      if (sel) { sel = null; render(); }
      return;
    }
    var zone = zoneEl.dataset.zone;

    if (zone === "stock") {
      if (sel) { sel = null; }
      doDraw();
      return;
    }

    if (zone === "foundation") {
      var f = parseInt(zoneEl.dataset.fpile, 10);
      if (sel) {
        tryMove(sel.from, { type: "foundation", pile: f });
      }
      return;
    }

    if (zone === "waste") {
      if (!cardEl) return;
      var st = Core.state();
      if (!st.waste.length) return;
      var wtop = st.waste[st.waste.length - 1];
      var topIdx = st.waste.length - 1;
      if (cardEl.dataset.idx !== String(topIdx)) return; // only the top waste card is in play
      if (!sel) {
        select({ type: "waste" }, [wtop], true);
        sfx("pick");
        return;
      }
      if (sel.from.type === "waste") {
        if (Date.now() - sel.time < 380) {
          var wf = suitOf(wtop);
          if (tryMove(sel.from, { type: "foundation", pile: wf })) return;
        }
        sel = null;
        render();
        return;
      }
      // A tableau run can not go onto the waste.
      invalid("That card can not go there.");
      return;
    }

    // Tableau
    var p = pileFromEl(zoneEl);
    var st2 = Core.state();
    if (!cardEl || cardEl.dataset.zone !== "tableau") {
      if (sel) tryMove(sel.from, { type: "tableau", pile: p });
      return;
    }
    var idx = parseInt(cardEl.dataset.idx, 10);
    var id = parseInt(cardEl.dataset.id, 10);
    var pile = st2.tableau[p];
    if (!pile[idx] || !pile[idx].up) {
      if (sel) invalid("That card is face down.");
      return;
    }

    if (sel) {
      if (sel.from.type === "tableau" && sel.from.pile === p) {
        if (sel.single && idx === sel.from.index) {
          if (Date.now() - sel.time < 380) {
            var tf = suitOf(id);
            if (tryMove(sel.from, { type: "foundation", pile: tf })) return;
          }
          sel = null;
          render();
          return;
        }
        if (idx > sel.from.index) {
          sel = null;
          render();
          return;
        }
        // Tapped a card lower in the same pile: pick up from there instead.
        select({ type: "tableau", pile: p, index: idx }, cardsFrom(p, idx), idx === pile.length - 1);
        sfx("pick");
        return;
      }
      tryMove(sel.from, { type: "tableau", pile: p });
      return;
    }

    select({ type: "tableau", pile: p, index: idx }, cardsFrom(p, idx), idx === pile.length - 1);
    sfx("pick");
  }

  boardEl.addEventListener("click", onBoardActivate);
  boardEl.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" || ev.key === " ") {
      if (ev.target && ev.target.dataset && ev.target.dataset.zone) {
        ev.preventDefault();
        onBoardActivate(ev);
      }
    }
  });

  newBtn.addEventListener("click", startNewGame);
  undoBtn.addEventListener("click", doUndo);
  hintBtn.addEventListener("click", doHint);
  draw1Btn.addEventListener("click", function () { setDraw(1); });
  draw3Btn.addEventListener("click", function () { setDraw(3); });

  function setDraw(n) {
    var st = Core.state();
    if (!st || st.drawMode === n) return;
    Core.setDrawMode(n);
    updateHud();
    toast(n === 3 ? "Draw 3: the stock turns three cards at a time." : "Draw 1: the stock turns one card at a time.");
    sfx("pick");
  }

  soundBtn.addEventListener("click", function () {
    var st = Core.state();
    if (!st) return;
    Core.setSound(!st.sound);
    updateHud();
    if (st.sound) { sfx("pick"); }
    toast(Core.state().sound ? "Sound on" : "Sound off");
  });

  winClose.addEventListener("click", hideWin);
  winNew.addEventListener("click", startNewGame);

  window.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") {
      if (!winEl.hidden) { hideWin(); return; }
      if (sel) { sel = null; render(); }
    } else if ((ev.key === "z" || ev.key === "Z") && (ev.ctrlKey || ev.metaKey)) {
      ev.preventDefault();
      doUndo();
    }
  });

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () { render(); }, 80);
  });

  /* ---------- Timer ---------- */

  window.setInterval(function () {
    var st = Core.state();
    if (!st || !st.running || st.status !== "playing") return;
    Core.tick();
    timeEl.textContent = fmtTime(st.elapsed);
  }, 1000);

  /* ---------- Boot ---------- */

  function boot() {
    var loaded = Core.load();
    if (!loaded) Core.newGame();
    render();
    updateHud();
    if (Core.state().status === "won") showWin();
  }

  boot();
})();
