/* Daily Strands — the screen: board, picking letters, hints, dialogs and clipboard.
   All rules and saving live in game.js. */
(function () {
  "use strict";

  var Core = window.StrandsCore;
  var $ = function (id) { return document.getElementById(id); };

  var boardEl = $("board");
  var toastEl = $("toast");
  var srEl = $("sr-status");
  var helpModal = $("help-modal");
  var endModal = $("end-modal");
  var statsModal = $("stats-modal");

  var day = 1;
  var puz = null;
  var save = null;
  var game = null;

  var tiles = [];
  var toastTimer = null;
  var shakeTimer = null;
  var snapTimer = null;
  var winTimer = null;
  var helpTimer = null;
  var copiedTimer = null;

  var wrongCells = [];
  var snapCells = [];
  var lastFoundWord = null;

  var pointer = { down: false, id: null, mode: "idle", dragging: false };

  /* ---------- small UI helpers ---------- */

  function toast(msg) {
    toastEl.textContent = msg;
    srEl.textContent = msg;
    toastEl.classList.add("is-show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-show"); }, 1700);
  }

  function showModal(el) {
    el.hidden = false;
    window.requestAnimationFrame(function () { el.classList.add("is-open"); });
  }

  function hideModal(el) {
    el.classList.remove("is-open");
    setTimeout(function () { el.hidden = true; }, 180);
  }

  function openModal(el) {
    return !el.hidden && el.classList.contains("is-open");
  }

  function closeOpenModals() {
    [helpModal, endModal, statsModal].forEach(function (el) {
      if (!el.hidden) hideModal(el);
    });
  }

  function dateLabel() {
    var key = Core.keyForDay(day);
    var p = key.split("-");
    try {
      return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    } catch (e) { return key; }
  }

  function persist() {
    Core.writeSave(save);
  }

  /* ---------- load the day ---------- */

  function loadDay() {
    day = Core.getDay();
    puz = Core.puzzleFor(day);
    save = Core.loadSave(day, puz);
    game = save.game;
    wrongCells = [];
    snapCells = [];
    lastFoundWord = null;
    pointer.down = false;
    pointer.mode = "idle";
    pointer.dragging = false;
    persist();
  }

  /* ---------- board ---------- */

  function buildBoard() {
    boardEl.innerHTML = "";
    tiles = [];
    for (var i = 0; i < Core.CELLS; i++) {
      var t = document.createElement("div");
      t.className = "tile";
      t.dataset.i = String(i);
      t.setAttribute("aria-hidden", "true");
      boardEl.appendChild(t);
      tiles.push(t);
    }
    renderBoard();
  }

  function renderBoard() {
    if (!puz || !game) return;
    var fmap = Core.foundMap(game, puz);
    var hmap = Core.hintCells(game, puz);
    var sel = game.sel || [];
    for (var i = 0; i < Core.CELLS; i++) {
      var t = tiles[i];
      if (!t) continue;
      t.textContent = puz.grid.charAt(i);
      var cls = "tile";
      if (fmap[i] === "spangram") cls += " is-span";
      else if (fmap[i] === "theme") cls += " is-found";
      if (sel.indexOf(i) !== -1) cls += " is-picked";
      if (hmap[i]) cls += " is-hint";
      if (wrongCells.indexOf(i) !== -1) cls += " is-wrong";
      if (snapCells.indexOf(i) !== -1) cls += " is-snap";
      t.className = cls;
      t.dataset.state = fmap[i] || "";
    }
  }

  /* ---------- panels ---------- */

  function renderHeader() {
    $("puzzle-no").textContent = "#" + day;
    $("puzzle-date").textContent = dateLabel();
  }

  function renderTokens() {
    var dots = $("token-dots");
    dots.innerHTML = "";
    for (var i = 0; i < Core.TOKENS_FOR_HINT; i++) {
      var d = document.createElement("span");
      d.className = "token" + (i < game.tokens ? " is-on" : "");
      dots.appendChild(d);
    }
    var ready = !game.done && game.tokens >= Core.TOKENS_FOR_HINT;
    $("tokens").classList.toggle("is-ready", ready);
    var btn = $("hint-btn");
    btn.disabled = !ready;
    btn.classList.toggle("is-ready", ready);
    btn.setAttribute("aria-label", ready ? "Hint, ready to use" : "Hint, needs 3 clue tokens");
  }

  function renderWords() {
    var total = Core.totalWords(puz);
    $("found-count").textContent = game.found.length + " of " + total;
    var list = $("word-list");
    list.innerHTML = "";
    if (!game.found.length) {
      var empty = document.createElement("span");
      empty.className = "found__empty";
      empty.textContent = "No theme words yet.";
      list.appendChild(empty);
      return;
    }
    for (var i = 0; i < game.found.length; i++) {
      var f = game.found[i];
      var chip = document.createElement("span");
      chip.className = "word-chip" + (f.w === puz.spangram ? " word-chip--span" : "");
      if (lastFoundWord && f.w === lastFoundWord) chip.className += " is-new";
      chip.textContent = f.w;
      list.appendChild(chip);
    }
  }

  function renderResultBar() {
    var bar = $("result-bar");
    if (!game.done) {
      bar.hidden = true;
      $("tip").textContent = "Drag across touching letters, or tap them one by one. Tap the last letter again to hand in the word.";
      return;
    }
    bar.hidden = false;
    $("result-text").textContent = "Theme: " + puz.title;
    $("tip").textContent = "All words found. A new puzzle comes at local midnight.";
  }

  function renderAll() {
    renderHeader();
    renderTokens();
    renderWords();
    renderBoard();
    renderResultBar();
  }

  function renderStatsGrid() {
    var s = save.stats;
    return '<div class="stats-grid">' +
      '<div class="stats-grid__cell"><span>Played</span><b>' + s.played + "</b></div>" +
      '<div class="stats-grid__cell"><span>Win %</span><b>' + Core.winPercent(s) + "%</b></div>" +
      '<div class="stats-grid__cell"><span>Streak</span><b>' + s.current + "</b></div>" +
      '<div class="stats-grid__cell"><span>Max streak</span><b>' + s.best + "</b></div>" +
      '<div class="stats-grid__cell"><span>Hints used</span><b>' + s.hints + "</b></div>" +
      "</div>";
  }

  /* ---------- selection and words ---------- */

  function clearTransient() {
    if (shakeTimer) { clearTimeout(shakeTimer); shakeTimer = null; }
    if (snapTimer) { clearTimeout(snapTimer); snapTimer = null; }
    if (wrongCells.length) wrongCells = [];
    if (snapCells.length) snapCells = [];
    lastFoundWord = null;
    renderBoard();
  }

  function cellAtPoint(x, y) {
    var el = document.elementFromPoint(x, y);
    while (el && el !== document.body) {
      if (el.classList && el.classList.contains("tile") && el.dataset && el.dataset.i !== undefined) return +el.dataset.i;
      el = el.parentElement;
    }
    return -1;
  }

  function submitSelection() {
    if (!game.sel.length) return;
    var path = game.sel.slice();
    var res = Core.submit(game, puz, path);

    if (res.kind === "short") {
      game.sel = [];
      renderAll();
      persist();
      toast("Words need at least 4 letters.");
    } else if (res.kind === "wrong") {
      game.sel = [];
      wrongCells = path;
      renderBoard();
      persist();
      toast("Not in the word list.");
      if (shakeTimer) clearTimeout(shakeTimer);
      shakeTimer = setTimeout(function () {
        wrongCells = [];
        shakeTimer = null;
        renderBoard();
      }, 440);
    } else if (res.kind === "already") {
      game.sel = [];
      renderAll();
      persist();
      toast("Already found.");
    } else if (res.kind === "alreadyBonus") {
      game.sel = [];
      renderAll();
      persist();
      toast("Already counted.");
    } else if (res.kind === "bonus") {
      game.sel = [];
      renderAll();
      persist();
      if (game.tokens >= Core.TOKENS_FOR_HINT) toast("Hint ready! Press Hint.");
      else toast("Clue token " + game.tokens + " of " + Core.TOKENS_FOR_HINT + ".");
    } else if (res.kind === "theme" || res.kind === "spangram") {
      game.sel = [];
      lastFoundWord = res.word;
      snapCells = path;
      renderAll();
      persist();
      if (res.kind === "spangram") toast("Spangram!");
      else toast(game.found.length + " of " + Core.totalWords(puz) + " words.");
      if (snapTimer) clearTimeout(snapTimer);
      snapTimer = setTimeout(function () {
        snapCells = [];
        lastFoundWord = null;
        snapTimer = null;
        renderWords();
        renderBoard();
      }, 480);
      if (game.done) onWin();
    } else {
      game.sel = [];
      renderAll();
      persist();
    }
  }

  function useHint() {
    if (game.done || game.tokens < Core.TOKENS_FOR_HINT) return;
    clearTransient();
    var res = Core.spendHint(game, puz);
    if (!res) return;
    Core.recordHint(save.stats);
    renderAll();
    persist();
    toast(res.isSpangram ? "Hint: the gold glow is the Spangram." : "Hint: a theme word is glowing gold.");
  }

  function onWin() {
    Core.recordWin(save.stats, day);
    renderAll();
    persist();
    if (winTimer) clearTimeout(winTimer);
    winTimer = setTimeout(function () {
      winTimer = null;
      if (game && game.done) {
        renderEnd();
        showModal(endModal);
      }
    }, 480);
  }

  /* ---------- pointer input ---------- */

  function onDown(e) {
    if (!game || game.done) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    var t = e.target && e.target.closest ? e.target.closest(".tile") : null;
    if (!t || !boardEl.contains(t)) return;
    e.preventDefault();
    var i = +t.dataset.i;

    if (wrongCells.length || snapCells.length) {
      if (shakeTimer) { clearTimeout(shakeTimer); shakeTimer = null; }
      wrongCells = [];
      renderBoard();
    }

    var s = game.sel;
    pointer.down = true;
    pointer.id = e.pointerId;
    pointer.dragging = false;
    pointer.mode = "start";
    try { boardEl.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ }

    // Tap on the last picked letter hands in the word.
    if (s.length && s[s.length - 1] === i) {
      pointer.mode = "submit";
      submitSelection();
      return;
    }

    if (s.length && Core.adjacent(i, s[s.length - 1]) && s.indexOf(i) === -1) {
      s.push(i);
      pointer.mode = "extend";
    } else {
      game.sel = [i];
      pointer.mode = "start";
    }
    renderBoard();
    persist();
  }

  function onMove(e) {
    if (!pointer.down || e.pointerId !== pointer.id || pointer.mode === "submit") return;
    if (!game || game.done) return;
    var i = cellAtPoint(e.clientX, e.clientY);
    if (i < 0) return;
    var s = game.sel;
    if (!s.length || i === s[s.length - 1]) return;
    // Drag back over the last letter: take one letter off.
    if (s.length >= 2 && i === s[s.length - 2]) {
      s.pop();
      pointer.dragging = true;
      renderBoard();
      persist();
      return;
    }
    if (Core.adjacent(i, s[s.length - 1]) && s.indexOf(i) === -1) {
      s.push(i);
      pointer.dragging = true;
      renderBoard();
      persist();
    }
  }

  function onUp(e) {
    if (!pointer.down) return;
    if (e && e.pointerId !== undefined && e.pointerId !== pointer.id) return;
    pointer.down = false;
    try { boardEl.releasePointerCapture(pointer.id); } catch (err) { /* ignore */ }
    var wasSubmit = pointer.mode === "submit";
    var wasDrag = pointer.dragging;
    pointer.mode = "idle";
    pointer.dragging = false;
    if (wasSubmit) return;
    if (wasDrag) submitSelection();
  }

  /* ---------- share ---------- */

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyShare(labelEl) {
    var text = Core.shareText(day, game, puz);
    function done() {
      var old = labelEl.textContent;
      labelEl.textContent = "Copied!";
      var btn = labelEl.closest(".btn");
      if (btn) btn.classList.add("is-copied");
      toast("Copied to clipboard.");
      if (copiedTimer) clearTimeout(copiedTimer);
      copiedTimer = setTimeout(function () {
        labelEl.textContent = old === "Copied!" ? "Share" : old;
        if (btn) btn.classList.remove("is-copied");
        copiedTimer = null;
      }, 1600);
    }
    function go() {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {
          if (fallbackCopy(text)) done();
          else toast("Could not copy. Select the text and copy it.");
        });
      } else if (fallbackCopy(text)) {
        done();
      } else {
        toast("Could not copy. Select the text and copy it.");
      }
    }
    go();
  }

  /* ---------- dialogs ---------- */

  function renderEnd() {
    $("end-kicker").textContent = "Daily Strands #" + day;
    $("end-title").textContent = puz.title;
    var hints = game.hintsUsed;
    $("end-sub").textContent = "All " + Core.totalWords(puz) + " words found \u00b7 " + hints + (hints === 1 ? " hint" : " hints");

    var wordsEl = $("end-words");
    wordsEl.innerHTML = "";
    for (var i = 0; i < puz.words.length; i++) {
      var w = puz.words[i].word;
      var chip = document.createElement("span");
      chip.className = "word-chip" + (w === puz.spangram ? " word-chip--span" : "");
      chip.textContent = w;
      wordsEl.appendChild(chip);
    }

    var patternEl = $("end-pattern");
    patternEl.innerHTML = "";
    for (var f = 0; f < game.found.length; f++) {
      var sq = document.createElement("span");
      sq.className = "mini " + (game.found[f].w === puz.spangram ? "mini--span" : "mini--word");
      patternEl.appendChild(sq);
    }

    $("share-preview").textContent = Core.shareText(day, game, puz);
    $("end-stats").innerHTML = renderStatsGrid();
    $("share-label").textContent = "Share";
    var sb = $("share-btn");
    if (sb) sb.classList.remove("is-copied");
  }

  function renderStatsModal() {
    $("stats-body").innerHTML = renderStatsGrid();
  }

  function openHelp() {
    showModal(helpModal);
  }

  function closeHelp() {
    hideModal(helpModal);
    if (!save.helpSeen) {
      save.helpSeen = true;
      persist();
    }
  }

  function checkDay() {
    if (!puz) return;
    var now = Core.getDay();
    if (now === day) return;
    var wasOpen = !endModal.hidden;
    if (wasOpen) hideModal(endModal);
    loadDay();
    buildBoard();
    renderAll();
    toast("A new puzzle is here!");
  }

  /* ---------- events ---------- */

  function bind() {
    boardEl.addEventListener("pointerdown", onDown);
    boardEl.addEventListener("pointermove", onMove);
    boardEl.addEventListener("pointerup", onUp);
    boardEl.addEventListener("pointercancel", onUp);
    boardEl.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    $("hint-btn").addEventListener("click", useHint);

    $("help-btn").addEventListener("click", openHelp);
    $("help-close").addEventListener("click", closeHelp);
    $("help-done").addEventListener("click", closeHelp);
    helpModal.addEventListener("click", function (e) { if (e.target === helpModal) closeHelp(); });

    $("stats-btn").addEventListener("click", function () {
      renderStatsModal();
      showModal(statsModal);
    });
    $("stats-close").addEventListener("click", function () { hideModal(statsModal); });
    statsModal.addEventListener("click", function (e) { if (e.target === statsModal) hideModal(statsModal); });

    $("end-close").addEventListener("click", function () { hideModal(endModal); });
    $("end-done").addEventListener("click", function () { hideModal(endModal); });
    endModal.addEventListener("click", function (e) { if (e.target === endModal) hideModal(endModal); });
    $("result-results").addEventListener("click", function () {
      if (!game.done) return;
      renderEnd();
      showModal(endModal);
    });
    $("share-btn").addEventListener("click", function () { copyShare($("share-label")); });
    $("result-share").addEventListener("click", function () { copyShare($("result-share-label")); });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (!helpModal.hidden) { closeHelp(); return; }
        if (!statsModal.hidden) { hideModal(statsModal); return; }
        if (!endModal.hidden) { hideModal(endModal); return; }
        if (game.sel.length) {
          game.sel = [];
          renderBoard();
          persist();
        }
        return;
      }
      if (!helpModal.hidden || !endModal.hidden || !statsModal.hidden) return;
      if (e.key === "Backspace") {
        if (game.sel.length) {
          e.preventDefault();
          game.sel.pop();
          renderBoard();
          persist();
        }
      } else if (e.key === "Enter") {
        if (game.sel.length) {
          e.preventDefault();
          submitSelection();
        }
      }
    });

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) checkDay();
    });
    window.addEventListener("focus", checkDay);
    setInterval(checkDay, 15000);
  }

  /* ---------- start ---------- */

  function start() {
    loadDay();
    buildBoard();
    renderAll();
    bind();
    if (!save.helpSeen) {
      helpTimer = setTimeout(function () {
        helpTimer = null;
        if (!save.helpSeen) showModal(helpModal);
      }, 240);
    }
  }

  window.StrandsUI = {
    state: function () {
      return {
        day: day,
        key: Core.keyForDay(day),
        title: puz.title,
        spangram: puz.spangram,
        found: game.found.map(function (f) { return f.w; }),
        sel: game.sel.slice(),
        tokens: game.tokens,
        hintsUsed: game.hintsUsed,
        hint: game.hint ? game.hint.w : null,
        bonus: game.bonus.slice(),
        done: game.done,
        won: game.won,
        stats: save.stats
      };
    },
    info: function () {
      return {
        day: day,
        puzzleCount: Core.puzzleCount(),
        wordCount: Core.wordCount(),
        title: puz.title,
        spangram: puz.spangram,
        grid: puz.grid,
        words: puz.words.map(function (w) { return { word: w.word, cells: w.cells.slice() }; })
      };
    },
    checkDay: checkDay
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
