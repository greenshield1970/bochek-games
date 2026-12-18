/* Daily Connections — screen code: board, groups, mistakes, sheets, share, stats. */
(function () {
  "use strict";

  var Core = window.ConnectionsCore;
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var REVEAL_MS = 560;

  var day = 1;
  var puzzle = null;
  var save = null;
  var game = null;
  var selection = [];
  var busy = false;
  var justSolved = null;
  var openOverlay = null;
  var toastTimer = null;
  var shareTimer = null;
  var overlayTimer = null;

  function $(id) { return document.getElementById(id); }

  var els = {};

  /* ---------- helpers ---------- */

  function fmtDate(d) {
    var date = new Date(Core.keyForDay(d) + "T00:00:00Z");
    return MONTHS[date.getUTCMonth()] + " " + date.getUTCDate() + ", " + date.getUTCFullYear();
  }

  function tileFont(len) {
    if (len <= 4) return "clamp(15px, 4.6vw, 19px)";
    if (len === 5) return "clamp(14px, 4.3vw, 18px)";
    if (len === 6) return "clamp(13px, 3.9vw, 17px)";
    if (len === 7) return "clamp(12px, 3.5vw, 15.5px)";
    if (len === 8) return "clamp(11px, 3.2vw, 14.5px)";
    if (len === 9) return "clamp(10.5px, 3vw, 13.5px)";
    if (len === 10) return "clamp(10px, 2.7vw, 12.5px)";
    return "clamp(9px, 2.45vw, 11.5px)";
  }

  function shuffleArray(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function toast(text, ms) {
    window.clearTimeout(toastTimer);
    els.toast.textContent = text;
    els.toast.classList.add("is-show");
    toastTimer = window.setTimeout(function () { els.toast.classList.remove("is-show"); }, ms || 1600);
  }

  function hideToast() {
    window.clearTimeout(toastTimer);
    els.toast.classList.remove("is-show");
  }

  function announce(text) { els.srStatus.textContent = text; }

  /* ---------- day setup ---------- */

  function startDay() {
    day = Core.getDay();
    puzzle = Core.puzzleFor(day);
    save = Core.loadSave(day, puzzle);
    game = save.game;
    selection = [];
    justSolved = null;
    busy = false;
  }

  function persist() { Core.writeSave(save); }

  /* ---------- render ---------- */

  function render() {
    renderHead();
    renderMistakes();
    renderGroups();
    renderBoard();
    renderControls();
    renderResultBar();
  }

  function renderHead() {
    els.puzzleNo.textContent = "#" + day;
    els.puzzleDate.textContent = fmtDate(day);
    document.title = "Daily Connections #" + day + " — Group the Words Puzzle";
  }

  function renderMistakes() {
    var left = Core.MAX_MISTAKES - game.mistakes;
    els.dots.textContent = "";
    for (var i = 0; i < Core.MAX_MISTAKES; i++) {
      var dot = document.createElement("span");
      dot.className = "dot" + (i < game.mistakes ? " is-lost" : "");
      els.dots.appendChild(dot);
    }
    els.mistakes.setAttribute("aria-label", "Mistakes left: " + left + " of " + Core.MAX_MISTAKES);
    els.mistakes.classList.toggle("is-empty", left === 0);
  }

  function renderGroups() {
    var shown = Core.shownCats(game);
    els.groups.textContent = "";
    els.groups.hidden = shown.length === 0;
    for (var i = 0; i < shown.length; i++) {
      var ci = shown[i];
      var cat = puzzle.cats[ci];
      var revealed = game.done && game.solved.indexOf(ci) === -1;
      var box = document.createElement("div");
      box.className = "group group--" + cat.color + (revealed ? " is-revealed" : "");
      box.setAttribute("data-cat", String(ci));
      box.setAttribute("data-color", cat.color);
      if (justSolved === ci) box.classList.add("is-new");

      var name = document.createElement("p");
      name.className = "group__name";
      name.textContent = cat.name;
      box.appendChild(name);

      var words = document.createElement("p");
      words.className = "group__words";
      for (var w = 0; w < 4; w++) {
        var wd = document.createElement("span");
        wd.textContent = cat.words[w];
        words.appendChild(wd);
      }
      box.appendChild(words);
      els.groups.appendChild(box);
    }
    justSolved = null;
  }

  function renderBoard() {
    els.board.textContent = "";
    if (game.done) {
      /* On a loss the revealed groups take the place of the grid. */
      els.board.hidden = true;
      return;
    }
    var remaining = Core.remainingWords(game, puzzle);
    els.board.hidden = remaining.length === 0;
    for (var i = 0; i < remaining.length; i++) {
      var word = remaining[i];
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tile" + (selection.indexOf(word) !== -1 ? " is-selected" : "");
      btn.setAttribute("data-word", word);
      btn.setAttribute("aria-pressed", selection.indexOf(word) !== -1 ? "true" : "false");
      btn.style.fontSize = tileFont(word.length);
      btn.textContent = word;
      els.board.appendChild(btn);
    }
  }

  function updateTiles() {
    var tiles = els.board.querySelectorAll(".tile");
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i];
      var on = selection.indexOf(t.getAttribute("data-word")) !== -1;
      t.classList.toggle("is-selected", on);
      t.setAttribute("aria-pressed", on ? "true" : "false");
      if (!on) t.classList.remove("is-wrong", "is-matched");
    }
  }

  function renderControls() {
    var n = selection.length;
    els.submit.hidden = game.done;
    els.submit.disabled = game.done || busy || n !== 4;
    if (game.done) {
      els.tip.textContent = "A new puzzle comes at midnight.";
    } else if (n === 4) {
      els.tip.textContent = "Press Submit or Enter.";
    } else if (n === 0) {
      els.tip.textContent = "Pick four words that share a theme.";
    } else {
      els.tip.textContent = n + " of 4 selected. Pick " + (4 - n) + " more.";
    }
  }

  function renderResultBar() {
    if (!game.done) {
      els.resultBar.hidden = true;
      return;
    }
    els.resultBar.hidden = false;
    if (game.won) {
      els.resultText.textContent = "Solved with " + game.mistakes + " " + (game.mistakes === 1 ? "mistake" : "mistakes") + ".";
    } else {
      els.resultText.textContent = "Out of mistakes.";
    }
  }

  /* ---------- picking words ---------- */

  function toggleWord(word) {
    if (busy || game.done) return;
    var idx = selection.indexOf(word);
    if (idx !== -1) {
      selection.splice(idx, 1);
    } else {
      if (selection.length >= 4) {
        toast("Four words are picked. Tap one to drop it.");
        return;
      }
      selection.push(word);
    }
    updateTiles();
    renderControls();
  }

  function shuffleBoard() {
    if (busy || game.done) return;
    game.order = shuffleArray(game.order);
    selection = [];
    persist();
    renderBoard();
    renderControls();
    els.board.classList.remove("is-shuffled");
    /* restart the little settle animation */
    void els.board.offsetWidth;
    els.board.classList.add("is-shuffled");
  }

  /* ---------- submit ---------- */

  function markTiles(words, cls) {
    var tiles = els.board.querySelectorAll(".tile");
    for (var i = 0; i < tiles.length; i++) {
      if (words.indexOf(tiles[i].getAttribute("data-word")) !== -1) tiles[i].classList.add(cls);
    }
  }

  function submitGuess() {
    if (busy || game.done) return;
    if (selection.length !== 4) {
      toast("Pick 4 words first.");
      return;
    }
    var words = selection.slice();
    var res = Core.submit(game, puzzle, words);
    if (!res.ok) {
      toast("Pick 4 words first.");
      return;
    }

    hideToast();
    busy = true;

    if (res.result === "correct") {
      markTiles(words, "is-matched");
      persist();
      renderControls();
      announce(puzzle.cats[res.cat].name + " group found.");
      window.setTimeout(function () {
        busy = false;
        selection = [];
        if (game.done) {
          finish();
        } else {
          justSolved = res.cat;
          persist();
          render();
        }
      }, REVEAL_MS);
      return;
    }

    /* Wrong guess: shake, lose one dot, keep all the words on the board. */
    markTiles(words, "is-wrong");
    persist();
    renderMistakes();
    renderControls();
    toast(res.oneAway ? "One away!" : "Not a group.", 1500);
    announce(res.oneAway ? "One away! Not a group." : "Not a group.");
    window.setTimeout(function () {
      busy = false;
      selection = [];
      if (game.done) {
        finish();
      } else {
        render();
      }
    }, REVEAL_MS);
  }

  function finish() {
    selection = [];
    Core.recordResult(save.stats, day, game.won, game.mistakes);
    persist();
    render();
    announce(game.won ? "You solved the puzzle." : "Out of mistakes.");
    window.setTimeout(function () {
      if (game.done && !openOverlay) openEnd();
    }, 640);
  }

  /* ---------- overlays ---------- */

  function showOverlay(el, focusEl) {
    window.clearTimeout(overlayTimer);
    if (openOverlay && openOverlay !== el) {
      openOverlay.hidden = true;
      openOverlay.classList.remove("is-open");
    }
    openOverlay = el;
    el.hidden = false;
    window.requestAnimationFrame(function () { el.classList.add("is-open"); });
    if (focusEl) window.setTimeout(function () { try { focusEl.focus(); } catch (e) { /* ignore */ } }, 30);
  }

  function hideOverlay(el, instant) {
    if (!el) return;
    el.classList.remove("is-open");
    if (instant) {
      el.hidden = true;
    } else {
      window.clearTimeout(overlayTimer);
      overlayTimer = window.setTimeout(function () { el.hidden = true; }, 190);
    }
    if (openOverlay === el) openOverlay = null;
  }

  function openHelp() {
    showOverlay(els.helpModal, els.helpDone);
  }

  function closeHelp() {
    hideOverlay(els.helpModal);
    if (!save.helpSeen) {
      save.helpSeen = true;
      persist();
    }
  }

  function openStats() {
    renderStatsInto(els.statsBody, -1);
    showOverlay(els.statsModal, els.statsClose);
  }

  function closeStats() {
    hideOverlay(els.statsModal);
  }

  function openEnd() {
    if (!game.done) return;
    var won = game.won;
    els.endKicker.textContent = "Daily Connections #" + day;
    if (won) {
      els.endTitle.textContent = game.mistakes === 0 ? "Flawless!" : game.mistakes === 1 ? "Splendid!" : "Well done!";
      els.endSub.textContent = "You grouped all four sets with " + game.mistakes + " " + (game.mistakes === 1 ? "mistake" : "mistakes") + ".";
    } else {
      els.endTitle.textContent = "Next time!";
      els.endSub.textContent = "You used all four mistakes. Here are the four sets.";
    }
    renderEndPattern();
    renderEndCats();
    renderStatsInto(els.endStats, won ? game.mistakes : -1);
    resetShareButton(els.shareBtn, els.shareLabel);
    els.sharePreview.textContent = "";
    showOverlay(els.endModal, els.endClose);
  }

  function closeEnd() {
    hideOverlay(els.endModal);
  }

  function renderEndPattern() {
    var lines = Core.shareLines(game, puzzle);
    els.endPattern.textContent = "";
    for (var i = 0; i < lines.length; i++) {
      var chars = Array.from(lines[i]);
      var row = document.createElement("div");
      row.className = "end-pattern__row";
      for (var c = 0; c < chars.length; c++) {
        var sq = document.createElement("span");
        var color = "wrong";
        for (var k = 0; k < Core.COLORS.length; k++) {
          if (Core.COLOR_EMOJI[Core.COLORS[k]] === chars[c]) color = Core.COLORS[k];
        }
        sq.className = "mini mini--" + color;
        row.appendChild(sq);
      }
      els.endPattern.appendChild(row);
    }
  }

  function renderEndCats() {
    els.endCats.textContent = "";
    for (var c = 0; c < 4; c++) {
      var cat = puzzle.cats[c];
      var row = document.createElement("div");
      row.className = "end-cat end-cat--" + cat.color;
      var chip = document.createElement("span");
      chip.className = "end-cat__chip";
      chip.setAttribute("aria-hidden", "true");
      row.appendChild(chip);
      var text = document.createElement("span");
      text.className = "end-cat__text";
      var name = document.createElement("b");
      name.textContent = cat.name;
      text.appendChild(name);
      var words = document.createElement("span");
      words.className = "end-cat__words";
      words.textContent = cat.words.join(", ");
      text.appendChild(words);
      row.appendChild(text);
      els.endCats.appendChild(row);
    }
  }

  /* Stats block: four numbers plus the win distribution by mistakes (0-3). */
  function renderStatsInto(container, highlight) {
    var st = save.stats;
    container.textContent = "";

    var grid = document.createElement("div");
    grid.className = "stats-grid";
    var cells = [
      ["Played", String(st.played)],
      ["Win %", String(Core.winPercent(st))],
      ["Current streak", String(st.current)],
      ["Max streak", String(st.best)]
    ];
    for (var i = 0; i < cells.length; i++) {
      var cell = document.createElement("div");
      cell.className = "stats-grid__cell";
      var lab = document.createElement("span");
      lab.textContent = cells[i][0];
      var val = document.createElement("b");
      val.textContent = cells[i][1];
      cell.appendChild(val);
      cell.appendChild(lab);
      grid.appendChild(cell);
    }
    container.appendChild(grid);

    var title = document.createElement("p");
    title.className = "dist-title";
    title.textContent = "Mistakes before solved";
    container.appendChild(title);

    var dist = document.createElement("div");
    dist.className = "dist";
    var max = 1;
    for (var m = 0; m < 4; m++) if (st.dist[m] > max) max = st.dist[m];
    for (var n = 0; n < 4; n++) {
      var count = st.dist[n] || 0;
      var row = document.createElement("div");
      row.className = "dist-row" + (count === 0 ? " is-zero" : "") + (highlight === n ? " is-today" : "");
      var num = document.createElement("span");
      num.className = "dist-row__n";
      num.textContent = String(n);
      var bar = document.createElement("div");
      bar.className = "dist-bar";
      bar.style.width = Math.max(8, Math.round((count / max) * 100)) + "%";
      bar.textContent = String(count);
      row.appendChild(num);
      row.appendChild(bar);
      dist.appendChild(row);
    }
    container.appendChild(dist);
  }

  /* ---------- share ---------- */

  function resetShareButton(btn, labelEl) {
    window.clearTimeout(shareTimer);
    btn.classList.remove("is-copied");
    labelEl.textContent = "Share";
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.left = "0";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function doShare(btn, labelEl, previewEl) {
    var text = Core.shareText(day, game, puzzle);
    window.clearTimeout(shareTimer);
    copyText(text).then(function (ok) {
      if (ok) {
        btn.classList.add("is-copied");
        labelEl.textContent = "Copied!";
        shareTimer = window.setTimeout(function () {
          btn.classList.remove("is-copied");
          labelEl.textContent = "Share";
        }, 1900);
      } else {
        if (previewEl) previewEl.textContent = text;
        toast("Could not copy. Select the text to copy.");
      }
    });
  }

  /* ---------- midnight check ---------- */

  function checkDay() {
    if (Core.getDay() === day) return;
    /* Close any open sheet and load the new day. */
    if (openOverlay) hideOverlay(openOverlay, true);
    startDay();
    render();
    hideToast();
    toast("A new puzzle is here!", 2000);
    announce("A new puzzle is here.");
  }

  /* ---------- wiring ---------- */

  function grab() {
    els = {
      puzzleNo: $("puzzle-no"),
      puzzleDate: $("puzzle-date"),
      mistakes: $("mistakes"),
      dots: $("mistake-dots"),
      shuffleBtn: $("shuffle-btn"),
      groups: $("groups"),
      board: $("board"),
      resultBar: $("result-bar"),
      resultText: $("result-text"),
      resultResults: $("result-results"),
      resultShare: $("result-share"),
      resultShareLabel: $("result-share-label"),
      submit: $("submit-btn"),
      tip: $("tip"),
      srStatus: $("sr-status"),
      toast: $("toast"),
      helpModal: $("help-modal"),
      helpClose: $("help-close"),
      helpDone: $("help-done"),
      statsBtn: $("stats-btn"),
      helpBtn: $("help-btn"),
      statsModal: $("stats-modal"),
      statsClose: $("stats-close"),
      statsBody: $("stats-body"),
      endModal: $("end-modal"),
      endClose: $("end-close"),
      endDone: $("end-done"),
      endKicker: $("end-kicker"),
      endTitle: $("end-title"),
      endSub: $("end-sub"),
      endPattern: $("end-pattern"),
      endCats: $("end-cats"),
      endStats: $("end-stats"),
      shareBtn: $("share-btn"),
      shareLabel: $("share-label"),
      sharePreview: $("share-preview")
    };
  }

  function onBoardClick(e) {
    var t = e.target && e.target.closest ? e.target.closest(".tile") : null;
    if (!t) return;
    toggleWord(t.getAttribute("data-word"));
  }

  function onKeyDown(e) {
    if (e.key === "Escape") {
      if (openOverlay) {
        e.preventDefault();
        if (openOverlay === els.helpModal) closeHelp();
        else if (openOverlay === els.statsModal) closeStats();
        else if (openOverlay === els.endModal) closeEnd();
      }
      return;
    }
    if (openOverlay) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;

    if (e.key === "Enter") {
      if (t && t.closest) {
        if (t.closest(".tile")) { e.preventDefault(); submitGuess(); return; }
        if (t.closest("button, a")) return; /* let buttons act on their own */
      }
      e.preventDefault();
      submitGuess();
      return;
    }

    if (e.key === "Backspace") {
      e.preventDefault();
      if (busy || game.done) return;
      if (selection.length) {
        selection.pop();
        updateTiles();
        renderControls();
      } else {
        shuffleBoard();
      }
    }
  }

  function onOverlayClick(e) {
    if (e.target !== e.currentTarget) return;
    if (e.currentTarget === els.helpModal) closeHelp();
    else if (e.currentTarget === els.statsModal) closeStats();
    else if (e.currentTarget === els.endModal) closeEnd();
  }

  function boot() {
    grab();
    startDay();
    render();

    els.board.addEventListener("click", onBoardClick);
    els.shuffleBtn.addEventListener("click", shuffleBoard);
    els.submit.addEventListener("click", submitGuess);
    els.helpBtn.addEventListener("click", openHelp);
    els.statsBtn.addEventListener("click", openStats);
    els.helpClose.addEventListener("click", closeHelp);
    els.helpDone.addEventListener("click", closeHelp);
    els.statsClose.addEventListener("click", closeStats);
    els.endClose.addEventListener("click", closeEnd);
    els.endDone.addEventListener("click", closeEnd);
    els.resultResults.addEventListener("click", openEnd);
    els.resultShare.addEventListener("click", function () { doShare(els.resultShare, els.resultShareLabel, null); });
    els.shareBtn.addEventListener("click", function () { doShare(els.shareBtn, els.shareLabel, els.sharePreview); });
    els.helpModal.addEventListener("click", onOverlayClick);
    els.statsModal.addEventListener("click", onOverlayClick);
    els.endModal.addEventListener("click", onOverlayClick);
    document.addEventListener("keydown", onKeyDown);

    if (!save.helpSeen) {
      window.setTimeout(openHelp, 120);
    }

    window.setInterval(checkDay, 10000);
    window.addEventListener("focus", checkDay);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) checkDay();
    });
  }

  /* Small test hooks, used in the preview browser only. */
  window.ConnectionsUI = {
    checkDay: checkDay,
    state: function () {
      return {
        day: day,
        puzzleIndex: Core.puzzleIndexFor(day),
        done: game.done,
        won: game.won,
        mistakes: game.mistakes,
        solved: game.solved.slice(),
        groups: Core.shownCats(game),
        remaining: game.done ? [] : Core.remainingWords(game, puzzle),
        selection: selection.slice(),
        busy: busy,
        stats: save.stats,
        helpSeen: save.helpSeen
      };
    },
    info: function () {
      return { day: day, key: Core.keyForDay(day), puzzle: puzzle, game: game };
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
