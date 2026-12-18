/* Daily Wordle — page, input, animations, dialogs and clipboard.
   All rules live in game.js (window.WordleCore). Debug hook: window.WordleUI. */
(function (global) {
  "use strict";

  var Core = global.WordleCore;
  var doc = global.document;

  var WIN_TITLES = ["Genius!", "Magnificent!", "Impressive!", "Splendid!", "Great!", "Phew!"];
  var STATE_NAMES = { correct: "green", present: "gold", absent: "grey" };
  var KEY_ROWS = [
    "qwertyuiop".split(""),
    "asdfghjkl".split(""),
    ["enter"].concat("zxcvbnm".split("")).concat(["back"])
  ];

  var el = {};
  var rows = []; // [{ root, tiles: [tile x5] }]
  var keyEls = {}; // letter -> button
  var S = null; // saved state
  var info = null; // today's day info
  var current = []; // letters typed in the open row
  var busy = false; // true while tiles flip
  var flipStep = 230; // ms between tile flips
  var gen = 0; // bumped on board reset so old timers are ignored
  var openOverlayEl = null;
  var toastTimer = null;
  var tipDefault = "Guess the 5-letter word in 6 tries.";

  function $(id) { return doc.getElementById(id); }

  // ── Board ──────────────────────────────────────────────────────────

  function buildBoard() {
    el.board.innerHTML = "";
    rows = [];
    for (var r = 0; r < Core.MAX_GUESSES; r++) {
      var rowEl = doc.createElement("div");
      rowEl.className = "row";
      rowEl.dataset.row = String(r);
      rowEl.setAttribute("role", "group");
      rowEl.setAttribute("aria-label", "Guess " + (r + 1));
      var tiles = [];
      for (var c = 0; c < Core.WORD_LENGTH; c++) {
        var tile = doc.createElement("span");
        tile.className = "tile";
        tile.setAttribute("aria-hidden", "true");
        rowEl.appendChild(tile);
        tiles.push(tile);
      }
      el.board.appendChild(rowEl);
      rows.push({ root: rowEl, tiles: tiles });
    }
  }

  function paintTypedRow(pop) {
    var r = S.game ? S.game.guesses.length : 0;
    if (r >= Core.MAX_GUESSES) return;
    var tiles = rows[r].tiles;
    for (var i = 0; i < Core.WORD_LENGTH; i++) {
      var tile = tiles[i];
      var ch = current[i] || "";
      tile.textContent = ch;
      tile.classList.toggle("has-letter", ch !== "");
      tile.classList.remove("is-pop");
      if (pop && ch && i === current.length - 1) {
        void tile.offsetWidth;
        tile.classList.add("is-pop");
      }
    }
  }

  function clearBoard() {
    current = [];
    busy = false;
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      row.root.className = "row";
      row.root.removeAttribute("data-result");
      row.root.setAttribute("aria-label", "Guess " + (r + 1));
      for (var c = 0; c < Core.WORD_LENGTH; c++) {
        var tile = row.tiles[c];
        tile.textContent = "";
        tile.className = "tile";
        tile.removeAttribute("data-state");
        tile.style.removeProperty("--i");
      }
    }
  }

  // Paint saved guesses from today's board with no animation.
  function renderSaved() {
    clearBoard();
    var g = S.game;
    if (g) {
      for (var r = 0; r < g.guesses.length; r++) {
        var guess = g.guesses[r];
        var row = rows[r];
        for (var c = 0; c < Core.WORD_LENGTH; c++) {
          var tile = row.tiles[c];
          tile.textContent = guess.w.charAt(c);
          tile.dataset.state = guess.r[c];
          tile.classList.add("is-revealed");
          tile.setAttribute("aria-label", guess.w.charAt(c).toUpperCase() + " " + STATE_NAMES[guess.r[c]]);
        }
        row.root.dataset.result = guess.r.join(",");
        row.root.setAttribute("aria-label", guess.w.toUpperCase() + ": " + guess.r.map(function (s) { return STATE_NAMES[s]; }).join(", "));
      }
    }
    applyKeys();
    updateResultBar();
  }

  function shakeRow(r) {
    var rowEl = rows[r].root;
    rowEl.classList.remove("is-shake");
    void rowEl.offsetWidth;
    rowEl.classList.add("is-shake");
    global.setTimeout(function () { rowEl.classList.remove("is-shake"); }, 450);
  }

  // ── Keyboard ───────────────────────────────────────────────────────

  function buildKeyboard() {
    el.keyboard.innerHTML = "";
    KEY_ROWS.forEach(function (keys) {
      var rowEl = doc.createElement("div");
      rowEl.className = "krow";
      keys.forEach(function (k) {
        var btn = doc.createElement("button");
        btn.type = "button";
        btn.dataset.key = k;
        if (k === "enter") {
          btn.className = "key key--wide";
          btn.textContent = "Enter";
          btn.setAttribute("aria-label", "Enter, submit guess");
        } else if (k === "back") {
          btn.className = "key key--wide";
          btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-backspace"></use></svg>';
          btn.setAttribute("aria-label", "Backspace, delete letter");
        } else {
          btn.className = "key";
          btn.textContent = k;
          btn.setAttribute("aria-label", k.toUpperCase());
          keyEls[k] = btn;
        }
        rowEl.appendChild(btn);
      });
      el.keyboard.appendChild(rowEl);
    });
  }

  function flashKey(btn) {
    if (!btn) return;
    btn.classList.remove("is-used");
    void btn.offsetWidth;
    btn.classList.add("is-used");
    global.setTimeout(function () { btn.classList.remove("is-used"); }, 210);
  }

  // Color the keys from the guesses so far. With rowLimit/colLimit, only count tiles
  // that have finished flipping yet (used during the reveal animation).
  function applyKeys(rowLimit, colLimit) {
    var best = {};
    var gs = S && S.game ? S.game.guesses : [];
    for (var r = 0; r < gs.length; r++) {
      for (var i = 0; i < Core.WORD_LENGTH; i++) {
        if (rowLimit !== undefined && (r > rowLimit || (r === rowLimit && i > colLimit))) continue;
        var ch = gs[r].w.charAt(i);
        var rank = Core.RANK[gs[r].r[i]];
        if (best[ch] === undefined || rank > best[ch]) best[ch] = rank;
      }
    }
    for (var letter in keyEls) {
      if (!Object.prototype.hasOwnProperty.call(keyEls, letter)) continue;
      var btn = keyEls[letter];
      if (best[letter] === undefined) btn.removeAttribute("data-state");
      else btn.dataset.state = best[letter] === 2 ? "correct" : best[letter] === 1 ? "present" : "absent";
    }
  }

  function applyKeyLabel(letter, state) {
    var btn = keyEls[letter];
    if (!btn) return;
    btn.dataset.state = state;
  }

  // ── Toast / tip / head ─────────────────────────────────────────────

  function toast(msg) {
    if (!msg) return;
    el.toast.textContent = msg;
    el.toast.classList.add("is-show");
    if (toastTimer) global.clearTimeout(toastTimer);
    toastTimer = global.setTimeout(function () { el.toast.classList.remove("is-show"); }, 1900);
  }

  function setTip(msg) {
    el.tip.textContent = msg || tipDefault;
  }

  function updateHead() {
    el.puzzleNo.textContent = "#" + info.day;
    el.puzzleDate.textContent = info.label;
    doc.title = "Daily Wordle #" + info.day + " — 5-Letter Word Puzzle";
  }

  function updateResultBar() {
    var g = S.game;
    if (!g || !g.done) {
      el.resultBar.hidden = true;
      return;
    }
    el.resultBar.hidden = false;
    if (g.won) el.resultText.textContent = "Solved in " + g.guesses.length + "/" + Core.MAX_GUESSES + ".";
    else el.resultText.textContent = "The word was " + Core.answerFor(g.day).toUpperCase() + ".";
    el.resultShare.disabled = false;
  }

  function syncHard() {
    el.hardBtn.setAttribute("aria-pressed", S.hard ? "true" : "false");
    el.hardBtn.title = S.hard ? "Hard mode is on" : "Hard mode is off";
  }

  // ── Typing and guessing ────────────────────────────────────────────

  function typeLetter(ch) {
    if (busy || !S.game) return;
    if (S.game.done) {
      toast("Today's puzzle is done. A new word comes at midnight.");
      return;
    }
    if (current.length >= Core.WORD_LENGTH) return;
    current.push(ch);
    paintTypedRow(true);
    flashKey(keyEls[ch]);
  }

  function backspace() {
    if (busy || !S.game || S.game.done) return;
    if (current.length === 0) return;
    current.pop();
    paintTypedRow(false);
    flashKey(el.keyboard.querySelector('[data-key="back"]'));
  }

  function submit() {
    if (busy || !S.game) return;
    var g = S.game;
    if (g.done) {
      toast("Today's puzzle is done. A new word comes at midnight.");
      return;
    }
    var r = g.guesses.length;
    if (current.length < Core.WORD_LENGTH) {
      shakeRow(r);
      toast("Not enough letters");
      return;
    }
    var word = current.join("");
    var res = Core.submitGuess(S, word);
    if (!res.ok) {
      shakeRow(r);
      toast(res.msg || "Not in the word list");
      return;
    }

    // Accepted: flip the tiles in order, then update keys as each tile lands.
    current = [];
    busy = true;
    var myGen = gen;
    var row = rows[r];
    for (var i = 0; i < Core.WORD_LENGTH; i++) {
      var tile = row.tiles[i];
      tile.textContent = word.charAt(i);
      tile.style.setProperty("--i", String(i));
      tile.classList.remove("has-letter", "is-pop");
      tile.dataset.state = res.res[i];
      tile.classList.add("is-revealed", "is-flip");
      tile.setAttribute("aria-label", word.charAt(i).toUpperCase() + " " + STATE_NAMES[res.res[i]]);
    }
    row.root.dataset.result = res.res.join(",");
    row.root.setAttribute("aria-label", word.toUpperCase() + ": " + res.res.map(function (s) { return STATE_NAMES[s]; }).join(", "));

    for (var j = 0; j < Core.WORD_LENGTH; j++) {
      (function (col) {
        global.setTimeout(function () {
          if (myGen !== gen) return;
          applyKeyLabel(word.charAt(col), res.res[col]);
          applyKeys(r, col);
        }, col * flipStep + 250);
      })(j);
    }

    global.setTimeout(function () {
      if (myGen !== gen) return;
      busy = false;
      for (var c = 0; c < Core.WORD_LENGTH; c++) row.tiles[c].classList.remove("is-flip");
      afterGuess(res, r);
    }, 4 * flipStep + 620);
  }

  function afterGuess(res, r) {
    var g = S.game;
    if (res.finished) {
      if (res.won) {
        var tiles = rows[r].tiles;
        for (var i = 0; i < tiles.length; i++) {
          tiles[i].style.setProperty("--i", String(i));
        }
        rows[r].root.classList.add("is-win");
      }
      updateResultBar();
      el.srStatus.textContent = res.won ? "You solved it in " + g.guesses.length + " guesses." : "Out of guesses. The word was " + Core.answerFor(g.day) + ".";
      setTip(res.won ? "Solved in " + g.guesses.length + "/" + Core.MAX_GUESSES + ". A new word comes at midnight." : "Out of guesses. A new word comes at midnight.");
      global.setTimeout(function () {
        openEndModal();
      }, res.won ? 560 : 300);
    } else {
      var left = Core.MAX_GUESSES - g.guesses.length;
      setTip(left + (left === 1 ? " guess left." : " guesses left."));
    }
  }

  // ── Stats ──────────────────────────────────────────────────────────

  function statsHTML(stats, highlightIdx) {
    var pct = Core.winPct(stats);
    var max = 1;
    for (var i = 0; i < stats.dist.length; i++) if (stats.dist[i] > max) max = stats.dist[i];
    var html = '<div class="stats-grid">' +
      '<div class="stats-grid__cell"><b>' + stats.played + '</b><span>Played</span></div>' +
      '<div class="stats-grid__cell"><b>' + pct + '</b><span>Win %</span></div>' +
      '<div class="stats-grid__cell"><b>' + stats.current + '</b><span>Current streak</span></div>' +
      '<div class="stats-grid__cell"><b>' + stats.best + '</b><span>Best streak</span></div>' +
      '</div>';
    html += '<div class="dist" aria-label="Guess distribution">';
    for (var d = 0; d < 6; d++) {
      var n = stats.dist[d];
      var width = n > 0 ? Math.max(12, Math.round((n / max) * 100)) : 10;
      var cls = "dist-row" + (n === 0 ? " is-zero" : "") + (d === highlightIdx && n > 0 ? " is-today" : "");
      html += '<div class="' + cls + '"><span class="dist-row__n">' + (d + 1) + '</span>' +
        '<span class="dist-bar" style="width:' + width + '%">' + n + '</span><span></span></div>';
    }
    html += '</div>';
    return html;
  }

  function todayHighlight() {
    var g = S.game;
    return g && g.done && g.won ? g.guesses.length - 1 : -1;
  }

  // ── Dialogs ────────────────────────────────────────────────────────

  function openOverlay(overlay) {
    overlay.hidden = false;
    // Next frame so the fade-in transition runs.
    global.requestAnimationFrame(function () { overlay.classList.add("is-open"); });
    openOverlayEl = overlay;
    var focusEl = overlay.querySelector(".btn--primary") || overlay.querySelector(".sheet__x");
    if (focusEl) {
      try { focusEl.focus({ preventScroll: true }); } catch (error) { focusEl.focus(); }
    }
  }

  function closeOverlay(overlay) {
    if (!overlay) return;
    overlay.classList.remove("is-open");
    overlay.hidden = true;
    if (openOverlayEl === overlay) openOverlayEl = null;
  }

  function openHelp() {
    openOverlay(el.helpModal);
  }

  function closeHelp() {
    closeOverlay(el.helpModal);
    if (!S.helpSeen) {
      S.helpSeen = true;
      Core.save(S);
    }
  }

  function openStats() {
    el.statsBody.innerHTML = statsHTML(S.stats, todayHighlight());
    openOverlay(el.statsModal);
  }

  function openEndModal() {
    var g = S.game;
    if (!g) return;
    var answer = Core.answerFor(g.day);
    el.endKicker.textContent = "Puzzle #" + g.day + (g.won ? " · " + g.guesses.length + "/" + Core.MAX_GUESSES : " · out of guesses");
    el.endTitle.textContent = g.won ? WIN_TITLES[g.guesses.length - 1] : "Next time!";
    el.endAnswer.innerHTML = "The answer was <b>" + answer.toUpperCase() + "</b>";

    el.endPattern.innerHTML = "";
    for (var r = 0; r < g.guesses.length; r++) {
      var rowEl = doc.createElement("div");
      rowEl.className = "end-pattern__row";
      for (var c = 0; c < Core.WORD_LENGTH; c++) {
        var sq = doc.createElement("span");
        sq.className = "mini";
        sq.dataset.state = g.guesses[r].r[c];
        rowEl.appendChild(sq);
      }
      el.endPattern.appendChild(rowEl);
    }
    el.sharePreview.textContent = Core.shareText(g);
    el.endStats.innerHTML = statsHTML(S.stats, g.won ? g.guesses.length - 1 : -1);
    resetShareButton();
    openOverlay(el.endModal);
  }

  // ── Sharing ────────────────────────────────────────────────────────

  function fallbackCopy(text) {
    try {
      var ta = doc.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.left = "0";
      ta.style.opacity = "0";
      doc.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = doc.execCommand("copy"); } catch (error) { ok = false; }
      doc.body.removeChild(ta);
      return ok;
    } catch (error) {
      return false;
    }
  }

  function copyText(text, done) {
    if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
      global.navigator.clipboard.writeText(text).then(
        function () { done(true); },
        function () { done(fallbackCopy(text)); }
      );
    } else {
      done(fallbackCopy(text));
    }
  }

  function resetShareButton() {
    el.shareBtn.classList.remove("is-copied");
    el.shareLabel.textContent = "Share result";
  }

  function share(btn, labelEl) {
    if (!S.game || !S.game.done) return;
    var text = Core.shareText(S.game);
    copyText(text, function (ok) {
      if (ok) {
        toast("Result copied. Paste it anywhere.");
        if (btn) btn.classList.add("is-copied");
        if (labelEl) labelEl.textContent = "Copied!";
        global.setTimeout(function () {
          if (labelEl) labelEl.textContent = "Share result";
          if (btn) btn.classList.remove("is-copied");
        }, 1700);
      } else {
        toast("Could not copy. Select the grid and copy it.");
      }
    });
  }

  // ── Day rollover ───────────────────────────────────────────────────

  function checkDay() {
    var now = Core.todayInfo();
    if (now.key === info.key && now.day === info.day) return false;
    info = now;
    gen += 1;
    Core.startDayIfNeeded(S, info);
    if (openOverlayEl) closeOverlay(openOverlayEl);
    renderSaved();
    updateHead();
    setTip(tipDefault);
    el.srStatus.textContent = "New puzzle ready. Puzzle number " + info.day + ".";
    toast("A new puzzle is ready!");
    return true;
  }

  // ── Input wiring ───────────────────────────────────────────────────

  function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var key = e.key;
    if (key === "Escape") {
      if (openOverlayEl) {
        if (openOverlayEl === el.helpModal) closeHelp();
        else closeOverlay(openOverlayEl);
        e.preventDefault();
      }
      return;
    }
    if (openOverlayEl) return; // let dialog buttons handle their own keys
    if (key === "Enter") {
      e.preventDefault();
      submit();
    } else if (key === "Backspace" || key === "Delete") {
      e.preventDefault();
      backspace();
    } else if (/^[a-zA-Z]$/.test(key)) {
      typeLetter(key.toLowerCase());
    }
  }

  function onKeyboardClick(e) {
    var btn = e.target.closest ? e.target.closest("button[data-key]") : null;
    if (!btn) return;
    var k = btn.dataset.key;
    if (k === "enter") {
      flashKey(btn);
      submit();
    } else if (k === "back") {
      backspace();
    } else {
      typeLetter(k);
    }
  }

  function onHardToggle() {
    var g = S.game;
    if (S.hard && g && !g.done && g.guesses.length > 0) {
      toast("Hard mode stays on until the puzzle ends.");
      return;
    }
    S.hard = !S.hard;
    Core.save(S);
    syncHard();
    toast(S.hard ? "Hard mode on. Use every revealed hint." : "Hard mode off.");
  }

  // ── Start ──────────────────────────────────────────────────────────

  function init() {
    el.board = $("board");
    el.keyboard = $("keyboard");
    el.toast = $("toast");
    el.tip = $("tip");
    el.srStatus = $("sr-status");
    el.puzzleNo = $("puzzle-no");
    el.puzzleDate = $("puzzle-date");
    el.hardBtn = $("hard-btn");
    el.statsBtn = $("stats-btn");
    el.helpBtn = $("help-btn");
    el.resultBar = $("result-bar");
    el.resultText = $("result-text");
    el.resultShare = $("result-share");
    el.helpModal = $("help-modal");
    el.helpClose = $("help-close");
    el.helpDone = $("help-done");
    el.endModal = $("end-modal");
    el.endClose = $("end-close");
    el.endDone = $("end-done");
    el.endKicker = $("end-kicker");
    el.endTitle = $("end-title");
    el.endAnswer = $("end-answer");
    el.endPattern = $("end-pattern");
    el.endStats = $("end-stats");
    el.shareBtn = $("share-btn");
    el.shareLabel = $("share-label");
    el.sharePreview = $("share-preview");
    el.statsModal = $("stats-modal");
    el.statsClose = $("stats-close");
    el.statsBody = $("stats-body");

    info = Core.todayInfo();
    S = Core.load();
    Core.startDayIfNeeded(S, info);

    buildBoard();
    buildKeyboard();
    updateHead();
    syncHard();
    renderSaved();
    updateResultBar();

    el.keyboard.addEventListener("click", onKeyboardClick);
    doc.addEventListener("keydown", onKeyDown);
    el.hardBtn.addEventListener("click", onHardToggle);
    el.helpBtn.addEventListener("click", openHelp);
    el.statsBtn.addEventListener("click", openStats);
    el.helpClose.addEventListener("click", closeHelp);
    el.helpDone.addEventListener("click", closeHelp);
    el.statsClose.addEventListener("click", function () { closeOverlay(el.statsModal); });
    el.endClose.addEventListener("click", function () { closeOverlay(el.endModal); });
    el.endDone.addEventListener("click", function () { closeOverlay(el.endModal); });
    el.shareBtn.addEventListener("click", function () { share(el.shareBtn, el.shareLabel); });
    el.resultShare.addEventListener("click", function () { share(el.resultShare, null); });

    [el.helpModal, el.statsModal, el.endModal].forEach(function (overlay) {
      overlay.addEventListener("click", function (e) {
        if (e.target !== overlay) return;
        if (overlay === el.helpModal) closeHelp();
        else closeOverlay(overlay);
      });
    });

    // New puzzle at local midnight: check now and then, and when the page wakes up.
    global.setInterval(checkDay, 10000);
    doc.addEventListener("visibilitychange", function () {
      if (!doc.hidden) checkDay();
    });
    global.addEventListener("focus", checkDay);

    if (!S.helpSeen) openHelp();
  }

  // Small debug and test hooks.
  global.WordleUI = {
    checkDay: checkDay,
    setFlipStep: function (ms) {
      flipStep = Math.max(0, Number(ms) || 0);
      el.board.style.setProperty("--flip-step", flipStep + "ms");
    },
    state: function () { return S; },
    info: function () { return info; },
    openHelp: openHelp,
    openStats: openStats,
    openEndModal: openEndModal
  };

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init);
  else init();
})(window);
