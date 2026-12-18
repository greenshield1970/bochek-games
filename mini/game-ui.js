/* Daily Mini Crossword — the screen: board, clues, typing, dialogs and clipboard.
   All rules and saving live in game.js. */
(function () {
  "use strict";

  var Core = window.MiniCore;
  var $ = function (id) { return document.getElementById(id); };

  var boardEl = $("board");
  var confettiEl = $("confetti");
  var keyInput = $("key-input");
  var toastEl = $("toast");
  var srEl = $("sr-status");
  var helpModal = $("help-modal");
  var revealModal = $("reveal-modal");
  var endModal = $("end-modal");
  var statsModal = $("stats-modal");

  var day = 1;
  var puz = null;
  var save = null;
  var game = null;

  var cells = [];
  var clueEls = { A: [], D: [] };
  var toastTimer = null;
  var winTimer = null;
  var helpTimer = null;
  var copiedTimer = null;
  var celebrateTimer = null;
  var celebrating = false;
  var lastTimerText = "";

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

  function anyModalOpen() {
    return [helpModal, revealModal, endModal, statsModal].some(function (el) {
      return !el.hidden && el.classList.contains("is-open");
    });
  }

  function dateLabel() {
    var key = Core.keyForDay(day);
    var p = key.split("-");
    try {
      return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    } catch (e) { return key; }
  }

  function persist() { Core.writeSave(save); }

  function focusInput() {
    if (!keyInput) return;
    try { keyInput.focus({ preventScroll: true }); } catch (e) { try { keyInput.focus(); } catch (e2) { /* ignore */ } }
  }

  function entryLabel(entry) {
    if (!entry) return "";
    return entry.num + (entry.dir === "D" ? "-Down" : "-Across");
  }

  function activeEntry() {
    if (!puz || !game) return null;
    return Core.entryAt(puz, game.sel, game.dir);
  }

  function entrySolved(entry) {
    if (!entry || !game) return false;
    for (var i = 0; i < entry.cells.length; i++) {
      var c = entry.cells[i];
      if (game.letters[c] !== puz.solution.charAt(c)) return false;
    }
    return true;
  }

  /* ---------- load the day ---------- */

  function loadDay() {
    day = Core.getDay();
    puz = Core.puzzleFor(day);
    save = Core.loadSave(day, puz, Date.now());
    game = save.game;
    celebrating = false;
    lastTimerText = "";
    persist();
  }

  /* ---------- board ---------- */

  function buildBoard() {
    boardEl.innerHTML = "";
    cells = [];
    for (var i = 0; i < Core.CELLS; i++) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cell";
      btn.dataset.i = String(i);
      btn.tabIndex = -1;
      var num = document.createElement("span");
      num.className = "cell__num";
      var letter = document.createElement("span");
      letter.className = "cell__letter";
      btn.appendChild(num);
      btn.appendChild(letter);
      btn.addEventListener("click", onCellClick);
      boardEl.appendChild(btn);
      cells.push(btn);
    }
    renderBoard();
  }

  function renderBoard() {
    if (!puz || !game) return;
    var entry = activeEntry();
    var entryMap = {};
    if (entry) entry.cells.forEach(function (c) { entryMap[c] = true; });
    var wrongMap = {};
    game.wrong.forEach(function (c) { wrongMap[c] = true; });
    var revMap = {};
    game.revealed.forEach(function (c) { revMap[c] = true; });
    for (var i = 0; i < Core.CELLS; i++) {
      var el = cells[i];
      if (!el) continue;
      var block = puz.grid.charAt(i) === "#";
      var numEl = el.firstChild;
      var letterEl = el.lastChild;
      var cls = "cell";
      if (block) {
        cls += " is-block";
        numEl.textContent = "";
        letterEl.textContent = "";
        el.className = cls + (game.done ? " is-done" : "");
        el.disabled = true;
        el.setAttribute("aria-label", "Black square");
        continue;
      }
      el.disabled = false;
      numEl.textContent = puz.numbers[i] ? String(puz.numbers[i]) : "";
      letterEl.textContent = game.letters[i] || "";
      if (entryMap[i]) cls += " is-entry";
      if (i === game.sel) cls += " is-sel";
      if (wrongMap[i]) cls += " is-wrong";
      if (revMap[i]) cls += " is-revealed";
      if (game.done) cls += " is-done";
      if (celebrating) {
        cls += " is-pop";
        el.style.setProperty("--d", ((i % 5) * 0.05 + Math.floor(i / 5) * 0.06).toFixed(2) + "s");
      } else if (el.style.getPropertyValue("--d")) {
        el.style.removeProperty("--d");
      }
      el.className = cls;
      var r = Math.floor(i / 5) + 1;
      var c = (i % 5) + 1;
      el.setAttribute("aria-label", "Row " + r + ", column " + c + ", " + (game.letters[i] ? "letter " + game.letters[i] : "empty"));
    }
    renderDirBtn();
    renderTimer();
  }

  function renderDirBtn() {
    if (!game) return;
    var label = game.dir === "D" ? "Down" : "Across";
    $("dir-label").textContent = label;
    $("dir-btn").setAttribute("aria-label", "Switch direction. Now " + label + ".");
  }

  /* ---------- clues ---------- */

  function buildClues() {
    ["A", "D"].forEach(function (dir) {
      var list = dir === "D" ? puz.down : puz.across;
      var host = $(dir === "D" ? "down-list" : "across-list");
      host.innerHTML = "";
      clueEls[dir] = [];
      list.forEach(function (entry, idx) {
        var li = document.createElement("li");
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "clue";
        btn.dataset.dir = dir;
        btn.dataset.index = String(idx);
        var num = document.createElement("span");
        num.className = "clue__num";
        num.textContent = String(entry.num);
        var text = document.createElement("span");
        text.className = "clue__text";
        text.textContent = entry.clue;
        btn.appendChild(num);
        btn.appendChild(text);
        btn.addEventListener("click", function () { onClueClick(dir, idx); });
        li.appendChild(btn);
        host.appendChild(li);
        clueEls[dir].push(btn);
      });
    });
    renderClues();
  }

  function renderClues() {
    if (!puz || !game) return;
    ["A", "D"].forEach(function (dir) {
      var list = dir === "D" ? puz.down : puz.across;
      var active = Core.entryAt(puz, game.sel, game.dir);
      for (var i = 0; i < clueEls[dir].length; i++) {
        var entry = list[i];
        var btn = clueEls[dir][i];
        var on = game.dir === dir && active && active.index === entry.index;
        btn.classList.toggle("is-active", !!on);
        btn.classList.toggle("is-done", entrySolved(entry));
        btn.setAttribute("aria-current", on ? "true" : "false");
      }
    });
  }

  /* ---------- header, timer, result bar ---------- */

  function renderHeader() {
    $("puzzle-no").textContent = "#" + day;
    $("puzzle-date").textContent = dateLabel();
  }

  function renderTimer() {
    if (!game) return;
    var ms = game.done ? game.elapsed : Core.elapsedMs(game, Date.now());
    var text = Core.formatTime(ms);
    if (text !== lastTimerText) {
      lastTimerText = text;
      $("timer-text").textContent = text;
    }
    var chip = $("timer");
    chip.classList.toggle("is-running", !game.done && !!game.since);
    chip.classList.toggle("is-done", !!game.done);
  }

  function renderResultBar() {
    var bar = $("result-bar");
    if (!game.done) {
      bar.hidden = true;
      $("tip").textContent = "Tap a square or a clue, then type. Tap the same square again (or the Across/Down button) to switch direction.";
      return;
    }
    bar.hidden = false;
    $("result-text").textContent = "Solved in " + Core.formatTime(game.elapsed) + (game.clean ? " · clean" : " · with help");
    $("tip").textContent = "Nice work. A new puzzle comes at local midnight.";
  }

  function renderAll() {
    renderHeader();
    renderBoard();
    renderClues();
    renderResultBar();
  }

  function renderStatsGrid() {
    var s = save.stats;
    return '<div class="stats-grid">' +
      '<div class="stats-grid__cell"><span>Played</span><b>' + s.played + "</b></div>" +
      '<div class="stats-grid__cell"><span>Win %</span><b>' + Core.winPercent(s) + "%</b></div>" +
      '<div class="stats-grid__cell"><span>Streak</span><b>' + s.current + "</b></div>" +
      '<div class="stats-grid__cell"><span>Max streak</span><b>' + s.best + "</b></div>" +
      '<div class="stats-grid__cell"><span>Best time</span><b>' + (s.bestTime ? Core.formatTime(s.bestTime) : "–") + "</b></div>" +
      "</div>";
  }

  /* ---------- input actions ---------- */

  function doType(ch) {
    if (!game || game.done) return;
    var res = Core.inputLetter(game, puz, ch, Date.now());
    if (!res.ok && !res.won) return;
    persist();
    if (res.won) { onWin(); return; }
    renderBoard();
    renderClues();
    renderTimer();
    if (res.jumped) {
      var e = activeEntry();
      srEl.textContent = e ? "Switched to " + entryLabel(e) + "." : "";
    }
  }

  function doBackspace() {
    if (!game || game.done) return;
    if (Core.backspace(game, puz)) {
      persist();
      renderBoard();
      renderClues();
      renderTimer();
    }
  }

  function doArrow(key) {
    if (!game || game.done) return;
    if (Core.move(game, puz, key)) {
      persist();
      renderBoard();
      renderClues();
      focusInput();
    }
  }

  function onCellClick(e) {
    if (!game || !puz) return;
    var btn = e.currentTarget;
    var i = +btn.dataset.i;
    if (Core.isBlock(puz, i)) return;
    if (game.done) { focusInput(); return; }
    Core.selectCell(game, puz, i, true);
    persist();
    renderBoard();
    renderClues();
    focusInput();
  }

  function onClueClick(dir, idx) {
    if (!game || !puz || game.done) { focusInput(); return; }
    Core.selectEntry(game, puz, dir, idx);
    persist();
    renderBoard();
    renderClues();
    focusInput();
  }

  function onDirBtn() {
    if (!game || !puz || game.done) { focusInput(); return; }
    Core.toggleDir(game, puz);
    persist();
    renderBoard();
    renderClues();
    focusInput();
  }

  function onCheck() {
    if (!game || !puz || game.done) return;
    var res = Core.check(game, puz);
    persist();
    renderBoard();
    renderClues();
    focusInput();
    if (res.count === 0) {
      toast(game.letters.some(function (x) { return x !== ""; }) ? "No wrong letters so far." : "Nothing filled in yet.");
    } else if (res.count === 1) {
      toast("1 wrong letter marked red.");
    } else {
      toast(res.count + " wrong letters marked red.");
    }
  }

  /* ---------- reveal ---------- */

  function openReveal() {
    if (!game || !puz || game.done) return;
    var entry = activeEntry();
    $("reveal-entry").textContent = entry ? "Reveal " + entryLabel(entry) + " (" + entry.cells.length + " letters)" : "Reveal this entry";
    showModal(revealModal);
  }

  function finishReveal(res) {
    hideModal(revealModal);
    if (!res || !res.ok) {
      renderBoard();
      renderClues();
      return;
    }
    persist();
    if (res.won) { onWin(); return; }
    renderBoard();
    renderClues();
    renderTimer();
    toast("Revealed. This solve counts as with help.");
  }

  function onRevealSquare() {
    if (!game || game.done) return;
    finishReveal(Core.revealCell(game, puz, game.sel, Date.now()));
  }

  function onRevealEntry() {
    if (!game || game.done) return;
    finishReveal(Core.revealEntry(game, puz, game.dir, Date.now()));
  }

  function onRevealAll() {
    if (!game || game.done) return;
    finishReveal(Core.revealAll(game, puz, Date.now()));
  }

  /* ---------- win ---------- */

  function celebrate() {
    celebrating = true;
    renderBoard();
    confettiEl.innerHTML = "";
    var colors = ["#f2b632", "#c9562a", "#4b8cc4", "#6f9a4a", "#fffaf0", "#f8d27a"];
    var n = 22;
    for (var i = 0; i < n; i++) {
      var s = document.createElement("span");
      var ang = (Math.PI * 2 * i) / n + (i % 3) * 0.2;
      var dist = 90 + (i % 5) * 26;
      s.style.background = colors[i % colors.length];
      s.style.setProperty("--x", Math.round(Math.cos(ang) * dist) + "px");
      s.style.setProperty("--y", Math.round(Math.sin(ang) * dist - 20) + "px");
      s.style.setProperty("--r", (i % 2 ? 1 : -1) * (160 + i * 14) + "deg");
      s.style.setProperty("--d", ((i % 4) * 0.03).toFixed(2) + "s");
      if (i % 3 === 0) s.style.borderRadius = "50%";
      confettiEl.appendChild(s);
    }
    if (celebrateTimer) clearTimeout(celebrateTimer);
    celebrateTimer = setTimeout(function () {
      celebrateTimer = null;
      celebrating = false;
      confettiEl.innerHTML = "";
      if (game) renderBoard();
    }, 1300);
  }

  function onWin() {
    Core.recordWin(save.stats, day, game);
    persist();
    renderAll();
    celebrate();
    if (winTimer) clearTimeout(winTimer);
    winTimer = setTimeout(function () {
      winTimer = null;
      if (game && game.done) {
        renderEnd();
        showModal(endModal);
      }
    }, 720);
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
    $("end-kicker").textContent = "Daily Mini #" + day;
    $("end-sub").textContent = Core.formatTime(game.elapsed) + (game.clean ? " · clean solve" : " · solved with help");
    var pat = $("end-pattern");
    pat.innerHTML = "";
    for (var i = 0; i < Core.CELLS; i++) {
      var sq = document.createElement("span");
      var cls = "mini ";
      if (puz.grid.charAt(i) === "#") cls += "mini--block";
      else cls += game.clean ? "mini--clean" : "mini--help";
      sq.className = cls;
      pat.appendChild(sq);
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

  function openHelp() { showModal(helpModal); }

  function closeHelp() {
    hideModal(helpModal);
    if (!save.helpSeen) {
      save.helpSeen = true;
      persist();
    }
  }

  /* ---------- new day ---------- */

  function checkDay() {
    if (!puz) return;
    var now = Core.getDay();
    if (now === day) return;
    [endModal, revealModal, statsModal].forEach(function (el) {
      if (!el.hidden) hideModal(el);
    });
    loadDay();
    buildBoard();
    buildClues();
    renderAll();
    toast("A new puzzle is here!");
  }

  /* ---------- events ---------- */

  function onKeyDown(e) {
    if (e.key === "Escape") {
      if (!helpModal.hidden) { closeHelp(); return; }
      if (!revealModal.hidden) { hideModal(revealModal); return; }
      if (!statsModal.hidden) { hideModal(statsModal); return; }
      if (!endModal.hidden) { hideModal(endModal); return; }
      return;
    }
    if (anyModalOpen()) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      doBackspace();
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      doArrow(e.key);
      return;
    }
    if (e.key && e.key.length === 1 && /^[a-zA-Z]$/.test(e.key)) {
      e.preventDefault();
      doType(e.key);
    }
  }

  function onKeyInput() {
    var v = keyInput.value || "";
    keyInput.value = "";
    for (var i = 0; i < v.length; i++) {
      if (/^[a-zA-Z]$/.test(v.charAt(i))) doType(v.charAt(i));
    }
  }

  function onBeforeInput(e) {
    if (e.inputType && e.inputType.indexOf("delete") === 0) {
      e.preventDefault();
      doBackspace();
    }
  }

  function bind() {
    keyInput.addEventListener("input", onKeyInput);
    keyInput.addEventListener("beforeinput", onBeforeInput);
    document.addEventListener("keydown", onKeyDown);

    $("dir-btn").addEventListener("click", onDirBtn);
    $("check-btn").addEventListener("click", onCheck);
    $("reveal-btn").addEventListener("click", openReveal);

    $("reveal-close").addEventListener("click", function () { hideModal(revealModal); });
    $("reveal-cancel").addEventListener("click", function () { hideModal(revealModal); });
    $("reveal-square").addEventListener("click", onRevealSquare);
    $("reveal-entry").addEventListener("click", onRevealEntry);
    $("reveal-all").addEventListener("click", onRevealAll);
    revealModal.addEventListener("click", function (e) { if (e.target === revealModal) hideModal(revealModal); });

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

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) { checkDay(); renderTimer(); }
    });
    window.addEventListener("focus", checkDay);
    setInterval(checkDay, 15000);
    setInterval(function () { if (game) renderTimer(); }, 250);
  }

  /* ---------- start ---------- */

  function start() {
    loadDay();
    if (!puz) {
      $("tip").textContent = "The puzzle bank could not be loaded.";
      return;
    }
    buildBoard();
    buildClues();
    renderAll();
    bind();
    if (!save.helpSeen) {
      helpTimer = setTimeout(function () {
        helpTimer = null;
        if (!save.helpSeen) showModal(helpModal);
      }, 240);
    }
  }

  window.MiniUI = {
    state: function () {
      var e = activeEntry();
      return {
        day: day,
        key: Core.keyForDay(day),
        dir: game.dir,
        sel: game.sel,
        activeEntry: e ? entryLabel(e) : null,
        letters: game.letters.slice(),
        revealed: game.revealed.slice(),
        wrong: game.wrong.slice(),
        usedCheck: game.usedCheck,
        usedReveal: game.usedReveal,
        elapsed: Core.elapsedMs(game, Date.now()),
        timerText: $("timer-text").textContent,
        done: game.done,
        won: game.won,
        clean: game.clean,
        stats: save.stats
      };
    },
    info: function () {
      return {
        day: day,
        puzzleCount: Core.puzzleCount(),
        rows: puz.rows.slice(),
        across: puz.across.map(function (e) { return { num: e.num, word: e.word, clue: e.clue, cells: e.cells.slice() }; }),
        down: puz.down.map(function (e) { return { num: e.num, word: e.word, clue: e.clue, cells: e.cells.slice() }; })
      };
    },
    checkDay: checkDay
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
