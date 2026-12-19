/* Daily Minesweeper screen: draws the board, handles taps, long-press, keyboard, sound, sheets and the timer. */
(function () {
  "use strict";
  var C = window.MinesweeperCore;
  function $(id) { return document.getElementById(id); }

  var boardEl = null;
  var cells = [];
  var boardKey = "";
  var currentSheet = null;
  var prevFocus = null;
  var toastTimer = 0;
  var lastSecond = -1;
  var lastDayCheck = 0;
  var press = null;
  var audioCtx = null;
  var lastOpenSound = 0;

  /* ---------- sound ---------- */

  function beep(freq, dur, type, vol, delay, slideTo) {
    if (!C.mem() || !C.mem().sound) return;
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
    if (kind === "open") {
      var now = Date.now();
      if (now - lastOpenSound < 30) return;
      lastOpenSound = now;
      beep(540, 0.05, "triangle", 0.05);
    } else if (kind === "flag") {
      beep(760, 0.05, "square", 0.032);
      beep(980, 0.05, "square", 0.028, 0.05);
    } else if (kind === "unflag") {
      beep(460, 0.05, "square", 0.03);
    } else if (kind === "bad") {
      beep(210, 0.08, "triangle", 0.04);
    } else if (kind === "mine") {
      beep(190, 0.42, "sawtooth", 0.085, 0, 55);
      beep(90, 0.5, "triangle", 0.075, 0.03);
    } else if (kind === "win") {
      beep(523, 0.12, "triangle", 0.06);
      beep(659, 0.12, "triangle", 0.06, 0.12);
      beep(784, 0.22, "triangle", 0.07, 0.24);
    }
  }

  /* ---------- toast ---------- */

  function toast(msg, ms) {
    var t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("is-on"); }, ms || 2200);
  }

  /* ---------- board drawing ---------- */

  function ensureBoard(g) {
    var key = g.cols + "x" + g.rows;
    if (boardKey === key && boardEl.children.length) return;
    boardKey = key;
    cells = [];
    boardEl.textContent = "";
    boardEl.style.setProperty("--cols", String(g.cols));
    boardEl.dataset.cols = String(g.cols);
    boardEl.dataset.rows = String(g.rows);
    boardEl.setAttribute("aria-label", "Minesweeper board, " + g.rows + " by " + g.cols + ", " + g.mines + " mines");
    var frag = document.createDocumentFragment();
    for (var i = 0; i < g.rows * g.cols; i++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "cell";
      b.tabIndex = -1;
      b.dataset.i = String(i);
      b.innerHTML = '<b class="cell__v"></b><svg class="cell__f" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-flag"></use></svg><svg class="cell__m" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-mine"></use></svg>';
      frag.appendChild(b);
      cells.push(b);
    }
    boardEl.appendChild(frag);
  }

  function dayTitle(num) {
    return (num === C.todayNumber() ? "Today" : "Past day") + " · #" + num + " · " + C.shortDate(num);
  }

  function render() {
    var g = C.state();
    if (!g || !C.mem()) return;
    ensureBoard(g);
    var over = g.status !== "playing";
    var size = g.rows * g.cols;
    var lost = g.status === "lost";
    for (var i = 0; i < size; i++) {
      var el = cells[i], r = Math.floor(i / g.cols), c = i % g.cols;
      var open = !!g.open[i], flag = !!g.flag[i], mine = !!(g.isMine && g.isMine[i]);
      var n = (open && !mine) ? C.adjacentMines(g, i) : 0;
      var showMine = mine && (open || (lost && !flag));
      var cls = "cell";
      if (open) cls += " is-open";
      if (showMine) cls += " is-mine";
      if (i === g.exploded) cls += " is-exploded";
      if (flag) cls += " is-flag";
      if (lost && flag && !mine) cls += " is-wrong";
      if (n > 0) cls += " is-num";
      if (i === g.selected && !over) cls += " is-sel";
      if (el.className !== cls) el.className = cls;
      if (n > 0) {
        if (el.dataset.n !== String(n)) el.dataset.n = String(n);
        if (el.firstChild.textContent !== String(n)) el.firstChild.textContent = String(n);
      } else {
        if (el.dataset.n) delete el.dataset.n;
        if (el.firstChild.textContent !== "") el.firstChild.textContent = "";
      }
      var label = "Row " + (r + 1) + ", column " + (c + 1);
      if (lost && mine && (open || showMine)) label += i === g.exploded ? ", the mine you hit" : ", mine";
      else if (lost && flag && !mine) label += ", wrong flag";
      else if (open) label += n > 0 ? ", open, " + n : ", open, empty";
      else if (flag) label += ", flagged";
      else label += ", closed";
      if (el.getAttribute("aria-label") !== label) el.setAttribute("aria-label", label);
      el.tabIndex = (!over && i === g.selected) ? 0 : -1;
    }

    // At a glance numbers.
    $("time").textContent = C.formatTime(C.seconds());
    var left = C.flagsLeft();
    $("flags-left").textContent = String(left);
    $("flags-left").classList.toggle("is-neg", left < 0);
    $("solved-days").textContent = String(C.solvedCount());
    $("streak").textContent = String(C.streak());

    // Day bar.
    $("day-label").textContent = dayTitle(g.num);
    var pill = $("level-pill");
    pill.textContent = C.levelName(g.level) + " · " + g.rows + "×" + g.cols;
    pill.className = "pill pill--" + g.level;
    $("today-btn").hidden = g.num >= C.todayNumber();

    // Flag mode button.
    var flagBtn = $("flag-btn");
    var fm = !!C.mem().flagMode;
    flagBtn.setAttribute("aria-pressed", fm ? "true" : "false");
    $("flag-btn-label").textContent = fm ? "Flag mode on" : "Flag mode off";
    $("flag-btn-hint").textContent = fm ? "Tap a cell to flag it" : "Tap a cell to open it";

    // Sound button.
    var snd = $("sound-btn");
    var on = C.mem().sound !== false;
    snd.setAttribute("aria-pressed", on ? "true" : "false");
    snd.setAttribute("aria-label", on ? "Sound on" : "Sound off");
    snd.title = on ? "Sound on" : "Sound off";
    $("sound-use").setAttribute("href", on ? "#ic-sound-on" : "#ic-sound-off");
  }

  /* ---------- game actions ---------- */

  function nudge(i) {
    var el = cells[i];
    if (!el) return;
    el.classList.remove("is-nudge");
    void el.offsetWidth;
    el.classList.add("is-nudge");
    setTimeout(function () { el.classList.remove("is-nudge"); }, 340);
  }

  function handleResult(res, i) {
    if (!res) return;
    if (!res.ok) {
      if (res.reason === "flags") { play("bad"); nudge(i); }
      return;
    }
    if (res.kind === "mine") {
      play("mine");
      render();
      showLose();
      return;
    }
    if (res.kind === "flag") {
      play(res.on ? "flag" : "unflag");
      if (res.on && navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
      render();
      return;
    }
    if (res.won) {
      play("win");
      lastSecond = -1;
      render();
      showWin(true);
      return;
    }
    play("open");
    render();
  }

  function doTap(i) {
    var g = C.state();
    if (!g || g.status !== "playing") return;
    if (C.mem().flagMode && !g.open[i]) { handleResult(C.toggleFlag(i), i); return; }
    handleResult(C.openAt(i), i);
  }

  // Long press and right-click always flag. On an open number they chord instead, like a tap.
  function doFlag(i) {
    var g = C.state();
    if (!g || g.status !== "playing") return;
    if (g.open[i]) { handleResult(C.openAt(i), i); return; }
    handleResult(C.toggleFlag(i), i);
  }

  function flagModeToggle() {
    var on = C.toggleFlagMode();
    play(on ? "flag" : "unflag");
    render();
    toast(on ? "Flag mode on: tap a cell to place or remove a flag." : "Flag mode off: tap a cell to open it.");
  }

  function soundToggle() {
    var on = C.toggleSound();
    render();
    if (on) play("flag");
    toast(on ? "Sound on." : "Sound off.");
  }

  function pickDay(num) {
    closeSheet();
    C.flush();
    var before = C.state() ? C.state().num : 0;
    C.start(num);
    lastSecond = -1;
    render();
    if (num !== before) {
      toast(num === C.todayNumber() ? "Today’s puzzle." : "Puzzle #" + num + " · " + C.shortDate(num) + ".");
    }
  }

  function goToday() { pickDay(C.todayNumber()); }

  function playAgain() {
    closeSheet();
    C.restart();
    lastSecond = -1;
    render();
    toast("Fresh board for puzzle #" + C.state().num + ". Good luck!");
  }

  /* ---------- sheets ---------- */

  function openSheet(id) {
    var o = $(id);
    if (!o) return;
    if (currentSheet && currentSheet !== id) $(currentSheet).hidden = true;
    if (!currentSheet) prevFocus = document.activeElement;
    o.hidden = false;
    currentSheet = id;
    var f = o.querySelector("button, a[href]");
    if (f) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }
  }

  function closeSheet() {
    if (!currentSheet) return;
    var o = $(currentSheet);
    o.hidden = true;
    currentSheet = null;
    if (prevFocus && prevFocus.focus && document.contains(prevFocus)) {
      try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    prevFocus = null;
  }

  function showWin(justNow) {
    var g = C.state();
    if (!g) return;
    var rec = C.mem().solved[g.num];
    var time = rec ? rec.time : Math.floor(g.elapsed / 1000);
    var best = C.bestTime(g.level);
    $("win-kicker").textContent = dayTitle(g.num);
    $("win-title").textContent = g.level === "expert" ? "Expert board cleared!" : "Board cleared!";
    $("win-time").textContent = C.formatTime(time);
    $("win-best-label").textContent = "Best · " + C.levelName(g.level);
    $("win-best").textContent = best ? C.formatTime(best) : "—";
    var note = "Solved days: " + C.solvedCount() + " · Streak: " + C.streak();
    if (justNow && best && time === best) note += " · Best " + C.levelName(g.level) + " time!";
    $("win-note").textContent = note;
    openSheet("win-sheet");
  }

  function showLose() {
    var g = C.state();
    if (!g) return;
    $("lose-kicker").textContent = dayTitle(g.num);
    $("lose-time").textContent = C.formatTime(C.seconds());
    $("lose-solved").textContent = String(C.solvedCount());
    openSheet("lose-sheet");
  }

  function renderArchive() {
    var list = $("archive-list");
    if (!list) return;
    list.textContent = "";
    C.archive(28).forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "archive-row" + (it.isToday ? " is-today" : "") + (it.status === "solved" ? " is-solved" : "");
      b.dataset.num = String(it.num);
      var status = it.status === "solved" ? "✓ " + C.formatTime(it.solved) : it.status === "playing" ? "Continue" : "Play";
      var num = document.createElement("span");
      num.className = "archive-row__num";
      num.textContent = "#" + it.num;
      var mid = document.createElement("span");
      mid.className = "archive-row__mid";
      var b1 = document.createElement("b");
      b1.textContent = it.date + (it.isToday ? " · Today" : "");
      var b2 = document.createElement("small");
      b2.textContent = it.levelName;
      mid.appendChild(b1); mid.appendChild(b2);
      var st = document.createElement("span");
      st.className = "archive-row__status";
      st.textContent = status;
      b.appendChild(num); b.appendChild(mid); b.appendChild(st);
      b.setAttribute("aria-label", "#" + it.num + ", " + it.longDate + (it.isToday ? ", today" : "") + ", " + it.levelName + ", " + (it.status === "solved" ? "solved in " + C.formatTime(it.solved) : status));
      list.appendChild(b);
    });
  }

  function renderStats() {
    $("stats-solved").textContent = String(C.solvedCount());
    $("stats-streak").textContent = String(C.streak());
    var ul = $("best-list");
    ul.textContent = "";
    C.LEVELS.forEach(function (lv) {
      var def = C.levelDef(lv), t = C.bestTime(lv);
      var li = document.createElement("li");
      var name = document.createElement("span");
      name.className = "best-list__name";
      var b = document.createElement("b");
      b.textContent = C.levelName(lv);
      var small = document.createElement("small");
      small.textContent = def.rows + "×" + def.cols + " · " + def.mines + " mines";
      name.appendChild(b); name.appendChild(small);
      var time = document.createElement("span");
      time.className = "best-list__time" + (t ? "" : " is-empty");
      time.textContent = t ? C.formatTime(t) : "—";
      li.appendChild(name); li.appendChild(time);
      ul.appendChild(li);
    });
  }

  /* ---------- pointer input: tap, long press, right click ---------- */

  function clearPress() {
    if (press && press.timer) clearTimeout(press.timer);
    press = null;
  }

  function cellFrom(target) {
    return target && target.closest ? target.closest(".cell") : null;
  }

  function onDown(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    var el = cellFrom(e.target);
    if (!el || !boardEl.contains(el)) return;
    var g = C.state();
    if (!g || g.status !== "playing") return;
    clearPress();
    press = { id: e.pointerId, i: +el.dataset.i, x: e.clientX, y: e.clientY, long: false, timer: 0 };
    press.timer = setTimeout(function () {
      if (!press) return;
      press.long = true; press.timer = 0;
      doFlag(press.i);
    }, 420);
  }

  function onMove(e) {
    if (!press || e.pointerId !== press.id) return;
    if (Math.abs(e.clientX - press.x) > 12 || Math.abs(e.clientY - press.y) > 12) clearPress();
  }

  function onUp(e) {
    if (!press || e.pointerId !== press.id) return;
    var p = press;
    clearPress();
    if (p.long) return;
    var el = cellFrom(e.target);
    if (!el || +el.dataset.i !== p.i) return;
    doTap(p.i);
  }

  function onCancel(e) {
    if (!press) return;
    if (e && e.pointerId !== undefined && e.pointerId !== press.id) return;
    clearPress();
  }

  /* ---------- keyboard ---------- */

  function onKey(e) {
    if (e.defaultPrevented) return;
    var k = e.key;
    if (k === "Escape") {
      if (currentSheet) { e.preventDefault(); closeSheet(); return; }
      if (C.mem() && C.mem().flagMode) { C.setFlagMode(false); render(); toast("Flag mode off."); }
      return;
    }
    if (currentSheet) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var g = C.state();
    if (!g) return;
    var t = e.target;
    var isCell = !!(t && t.classList && t.classList.contains("cell"));
    var isPage = !t || t === document.body || t === document.documentElement || t === boardEl;
    var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select") return;

    if (k === "ArrowUp" || k === "ArrowDown" || k === "ArrowLeft" || k === "ArrowRight") {
      e.preventDefault();
      var dr = k === "ArrowUp" ? -1 : k === "ArrowDown" ? 1 : 0;
      var dc = k === "ArrowLeft" ? -1 : k === "ArrowRight" ? 1 : 0;
      C.moveSelected(dr, dc);
      render();
      var el = cells[g.selected];
      if (el) { try { el.focus({ preventScroll: true }); } catch (err) {} }
      return;
    }
    if (k === "f" || k === "F") {
      if (!isCell && !isPage) return;
      e.preventDefault();
      doFlag(g.selected);
      return;
    }
    if (k === "Enter" || k === " " || k === "Spacebar") {
      if (!isCell && !isPage) return; // other buttons and links keep their normal Enter / Space
      e.preventDefault();
      handleResult(C.openAt(g.selected), g.selected);
      return;
    }
  }

  /* ---------- timer and midnight ---------- */

  function tickLoop() {
    C.tick();
    var g = C.state();
    if (g && g.started && g.status === "playing") {
      var s = C.seconds();
      if (s !== lastSecond) {
        lastSecond = s;
        $("time").textContent = C.formatTime(s);
        if (s > 0 && s % 5 === 0) C.flush();
      }
    }
    maybeDayCheck();
  }

  function maybeDayCheck() {
    var now = Date.now();
    if (now - lastDayCheck < 15000) return;
    lastDayCheck = now;
    if (C.checkDay()) {
      closeSheet();
      lastSecond = -1;
      render();
      toast("A new puzzle is ready. Good luck!");
    }
  }

  /* ---------- wiring ---------- */

  function on(id, ev, fn) {
    var el = $(id);
    if (el) el.addEventListener(ev, fn);
  }

  function bind() {
    on("flag-btn", "click", flagModeToggle);
    on("sound-btn", "click", soundToggle);
    on("stats-btn", "click", function () { renderStats(); openSheet("stats-sheet"); });
    on("archive-btn", "click", function () { renderArchive(); openSheet("archive-sheet"); });
    on("today-btn", "click", goToday);
    on("win-archive", "click", function () { renderArchive(); openSheet("archive-sheet"); });
    on("win-again", "click", playAgain);
    on("lose-retry", "click", playAgain);
    on("lose-archive", "click", function () { renderArchive(); openSheet("archive-sheet"); });

    on("archive-list", "click", function (e) {
      var row = cellFrom(e.target) || (e.target.closest ? e.target.closest(".archive-row") : null);
      if (row && row.dataset.num) pickDay(+row.dataset.num);
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-close]"), function (b) {
      b.addEventListener("click", closeSheet);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".overlay"), function (o) {
      o.addEventListener("click", function (e) { if (e.target === o) closeSheet(); });
    });

    boardEl.addEventListener("pointerdown", onDown);
    boardEl.addEventListener("pointermove", onMove);
    boardEl.addEventListener("pointerup", onUp);
    boardEl.addEventListener("pointercancel", onCancel);
    boardEl.addEventListener("pointerleave", onCancel);
    boardEl.addEventListener("contextmenu", function (e) {
      var el = cellFrom(e.target);
      if (!el) return;
      e.preventDefault();
      doFlag(+el.dataset.i);
    });
    document.addEventListener("keydown", onKey);

    window.addEventListener("pagehide", function () { C.flush(); });
    window.addEventListener("beforeunload", function () { C.flush(); });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") {
        C.resume();
        lastDayCheck = 0;
        lastSecond = -1;
        maybeDayCheck();
        if (currentSheet === "archive-sheet") renderArchive();
        render();
      } else {
        C.flush();
      }
    });
  }

  function init() {
    boardEl = $("board");
    C.openSaved();
    bind();
    render();
    C.tick();
    lastDayCheck = Date.now();
    setInterval(tickLoop, 250);
  }

  window.MinesweeperUI = { init: init, render: render };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
