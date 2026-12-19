/* Daily Sudoku screen: the 9 by 9 board, the number pad, notes, undo, hint, the archive
   and the win sheet. All rules live in SudokuCore (game.js). */
(function () {
  "use strict";

  var C = window.SudokuCore;
  function $(id) { return document.getElementById(id); }

  var board = $("board");
  var cells = [];
  var toastTimer = 0;
  var secondShown = -1;
  var archiveOpen = false;

  function formatTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    if (m >= 60) {
      var h = Math.floor(m / 60);
      m = m % 60;
      return h + ":" + (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
    }
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function toast(text) {
    var el = $("toast");
    el.textContent = text;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-on"); }, 2200);
  }

  function bump(id) {
    var el = $(id);
    if (!el) return;
    el.classList.remove("is-bump");
    void el.offsetWidth;
    el.classList.add("is-bump");
  }

  function cellName(i) {
    return "row " + (C.ROW[i] + 1) + ", column " + (C.COL[i] + 1);
  }

  // ---- Build the board once ----

  function buildBoard() {
    var i, d, r, c;
    var frag = document.createDocumentFragment();
    for (i = 0; i < 81; i++) {
      r = Math.floor(i / 9);
      c = i % 9;
      var el = document.createElement("button");
      el.type = "button";
      el.className = "cell";
      el.setAttribute("data-i", String(i));
      if (c === 2 || c === 5) el.classList.add("cell--br");
      if (r === 2 || r === 5) el.classList.add("cell--bb");
      var notes = document.createElement("span");
      notes.className = "cell__n";
      var spans = [];
      for (d = 1; d <= 9; d++) {
        var s = document.createElement("i");
        s.setAttribute("data-d", String(d));
        notes.appendChild(s);
        spans.push(s);
      }
      var v = document.createElement("b");
      v.className = "cell__v";
      el.appendChild(notes);
      el.appendChild(v);
      frag.appendChild(el);
      cells.push({ el: el, v: v, notes: spans });
    }
    board.appendChild(frag);
  }

  // ---- Render ----

  function renderCell(i, s, sel, selVal) {
    var ref = cells[i];
    var v = s.values[i];
    var given = !!s.given[i];
    var wrong = !!v && v !== s.solution[i];
    var isSel = i === sel;
    var isPeer = !isSel && sel >= 0 && (C.ROW[i] === C.ROW[sel] || C.COL[i] === C.COL[sel] || C.BOX[i] === C.BOX[sel]);
    var isSame = !!selVal && v === selVal;
    var el = ref.el;

    el.classList.toggle("is-given", given);
    el.classList.toggle("is-user", !!v && !given);
    el.classList.toggle("is-wrong", wrong);
    el.classList.toggle("is-sel", isSel);
    el.classList.toggle("is-peer", isPeer);
    el.classList.toggle("is-same", isSame && !isSel);

    ref.v.textContent = v ? String(v) : "";

    var mask = !v && !given ? s.notes[i] : 0;
    for (var d = 1; d <= 9; d++) {
      var on = !!(mask & (1 << (d - 1)));
      var sp = ref.notes[d - 1];
      sp.textContent = on ? String(d) : "";
      sp.classList.toggle("on", on);
    }

    var label = "Row " + (C.ROW[i] + 1) + ", column " + (C.COL[i] + 1) + ", ";
    if (!v) {
      label += given ? "given" : (mask ? "empty with notes" : "empty");
    } else if (given) {
      label += v + ", given";
    } else {
      label += v + (wrong ? ", wrong" : "");
    }
    el.setAttribute("aria-label", label);
    if (v) el.setAttribute("data-v", String(v)); else el.removeAttribute("data-v");
    if (isSel) el.setAttribute("aria-current", "true"); else el.removeAttribute("aria-current");
  }

  function renderPad(s) {
    var counts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (var i = 0; i < 81; i++) {
      var v = s.values[i];
      if (v) counts[v]++;
    }
    var keys = $("pad").querySelectorAll("[data-num]");
    for (var k = 0; k < keys.length; k++) {
      var n = +keys[k].getAttribute("data-num");
      var left = Math.max(0, 9 - counts[n]);
      keys[k].querySelector(".pad__count").textContent = String(left);
      keys[k].classList.toggle("is-done", left === 0);
      keys[k].setAttribute("aria-label", "Enter " + n + (left === 0 ? ", all nine placed" : ", " + left + " left"));
    }
  }

  function renderDayBar(s) {
    var isToday = s.num === C.today();
    var text = "Puzzle #" + s.num + " · " + C.dateLabel(s.num);
    if (s.won) text += " · Solved";
    $("day-label").textContent = text;
    var pill = $("level-pill");
    var level = s.level || C.levelOf(s.num);
    pill.textContent = C.LEVELS[level] || "Puzzle";
    pill.className = "level level--" + level;
    $("today-btn").hidden = isToday;
  }

  function refresh() {
    var s = C.getState();
    if (!s) return;
    var sel = s.selected;
    var selVal = sel >= 0 ? s.values[sel] : 0;
    for (var i = 0; i < 81; i++) renderCell(i, s, sel, selVal);
    board.classList.toggle("is-won", !!s.won);
    renderPad(s);
    renderDayBar(s);

    var st = C.stats();
    $("time").textContent = formatTime(C.elapsed());
    $("mistakes").textContent = String(s.mistakes);
    $("solved-days").textContent = String(st.solvedDays);
    $("streak").textContent = String(st.streak);

    $("undo-btn").disabled = !C.canUndo();
    var nb = $("notes-btn");
    nb.setAttribute("aria-pressed", C.notesMode() ? "true" : "false");
    secondShown = C.elapsed();
  }

  function flashCell(i, cls) {
    var el = cells[i] && cells[i].el;
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, 420);
  }

  // ---- Actions ----

  function selectCell(i) {
    var s = C.getState();
    if (!s || s.won) return;
    C.select(i);
    refresh();
  }

  function afterChange(res, before) {
    refresh();
    if (res && res.won) showWin(before);
  }

  function press(v) {
    var s = C.getState();
    if (!s || s.won) return;
    if (s.selected < 0) {
      toast("Tap a cell first.");
      return;
    }
    var before = C.stats();
    var res = C.input(v);
    if (!res.ok) {
      if (res.reason === "given") {
        flashCell(s.selected, "is-bad");
        toast("That number is part of the puzzle.");
      } else if (res.reason === "filled") {
        flashCell(s.selected, "is-bad");
        toast("Erase the number first.");
      }
      return;
    }
    if (res.kind === "wrong") {
      flashCell(res.index, "is-bad");
      toast("That number is not right. Mistakes: " + C.getState().mistakes + ".");
      bump("mistakes");
    }
    afterChange(res, before);
  }

  function doErase() {
    var s = C.getState();
    if (!s || s.won) return;
    var res = C.erase();
    if (!res.ok) {
      if (res.reason === "given") {
        flashCell(s.selected, "is-bad");
        toast("That number is part of the puzzle.");
      } else if (res.reason === "empty") {
        toast("Nothing to erase.");
      } else {
        toast("Tap a cell first.");
      }
      return;
    }
    refresh();
  }

  function doUndo() {
    var s = C.getState();
    if (!s || s.won) return;
    if (!C.canUndo()) {
      toast("Nothing to undo.");
      return;
    }
    C.undo();
    refresh();
  }

  function toggleNotes() {
    C.setNotesMode(!C.notesMode());
    refresh();
    toast(C.notesMode() ? "Notes on: numbers become pencil marks." : "Notes off: numbers fill the cell.");
  }

  function doHint() {
    var s = C.getState();
    if (!s || s.won) return;
    var before = C.stats();
    var res = C.hint();
    if (!res.ok) {
      toast(res.reason === "full" ? "The board is full. Check the red numbers." : "No cell to fill.");
      return;
    }
    if (res.kind === "same") {
      refresh();
      toast(cellName(res.index).replace(/^r/, "Row ").replace(/, c/, ", column ") + " is already " + res.value + ".");
      return;
    }
    refresh();
    flashCell(res.index, "is-hint-pop");
    if (res.won) {
      showWin(before);
      return;
    }
    toast("Hint: " + cellName(res.index) + " is " + res.value + ".");
  }

  // ---- Win sheet ----

  function showWin(change) {
    var s = C.getState();
    if (!s) return;
    var st = C.stats();
    $("win-time").textContent = formatTime(Math.floor(s.elapsed));
    $("win-mistakes").textContent = String(s.mistakes);
    $("win-hints").textContent = String(s.hints);
    $("win-days").textContent = String(st.solvedDays);
    $("win-streak").textContent = String(st.streak);
    $("win-best").textContent = formatTime(st.bestTime);

    var notes = [];
    if (change) {
      if (st.streak > change.streak) {
        notes.push(st.streak > 1 ? "Streak is now " + st.streak + " days!" : "Streak started!");
      }
      if (st.bestTime && (!change.bestTime || st.bestTime < change.bestTime)) {
        notes.push("New best time!");
      }
    }
    if (s.num !== C.today()) notes.push("This was a past day. Today's puzzle is ready too.");
    $("win-kicker").textContent = s.num === C.today() ? "Today's puzzle" : "Past puzzle #" + s.num;
    $("win-note").textContent = notes.length ? notes.join(" ") : (s.num === C.today() ? "Come back tomorrow for a new puzzle." : "");
    $("win").hidden = false;
    document.body.classList.add("is-over");
  }

  function hideWin() {
    $("win").hidden = true;
    if (!archiveOpen) document.body.classList.remove("is-over");
  }

  // ---- Archive sheet ----

  function levelName(level) {
    return C.LEVELS[level] || "Puzzle";
  }

  function openArchive() {
    renderArchive();
    archiveOpen = true;
    $("archive").hidden = false;
    document.body.classList.add("is-over");
  }

  function closeArchive() {
    archiveOpen = false;
    $("archive").hidden = true;
    if ($("win").hidden) document.body.classList.remove("is-over");
  }

  function renderArchive() {
    var wrap = $("archive-list");
    var cur = C.getState();
    var rows = C.archive(28);
    wrap.innerHTML = "";
    rows.forEach(function (row) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day" + (row.isToday ? " is-today" : "") + (cur && cur.num === row.num ? " is-current" : "");
      btn.setAttribute("data-num", String(row.num));

      var main = document.createElement("span");
      main.className = "day__main";
      var num = document.createElement("b");
      num.textContent = "#" + row.num;
      var date = document.createElement("span");
      date.textContent = row.isToday ? "Today · " + row.dateLabel : row.dateLabel;
      main.appendChild(num);
      main.appendChild(date);

      var right = document.createElement("span");
      right.className = "day__right";
      var tag = document.createElement("i");
      tag.className = "day__level level--" + row.level;
      tag.textContent = levelName(row.level);
      right.appendChild(tag);
      var status = document.createElement("em");
      if (row.solved >= 0) {
        status.className = "day__status is-done";
        status.textContent = "✓ " + formatTime(row.solved);
      } else if (row.isToday) {
        status.className = "day__status is-play";
        status.textContent = "Play";
      } else if (row.inProgress) {
        status.className = "day__status is-progress";
        status.textContent = "Continue";
      } else {
        status.className = "day__status is-play";
        status.textContent = "Play";
      }
      right.appendChild(status);

      btn.appendChild(main);
      btn.appendChild(right);
      btn.setAttribute("aria-label", "Puzzle " + row.num + ", " + row.dateLabel + ", " + levelName(row.level) +
        (row.solved >= 0 ? ", solved in " + formatTime(row.solved) : (row.inProgress ? ", in progress" : ", not solved yet")));
      wrap.appendChild(btn);
    });
  }

  function chooseDay(num) {
    var cur = C.getState();
    C.flush();
    if (cur && cur.num === num) {
      closeArchive();
      return;
    }
    C.start(num);
    closeArchive();
    hideWin();
    refresh();
    var s = C.getState();
    if (s.won) {
      showWin(null);
    } else {
      toast(num === C.today() ? "Today's puzzle." : "Puzzle #" + num + " · " + C.dateLabel(num));
    }
  }

  // ---- Timer and day change ----

  function onTick() {
    var sec = C.tick();
    if (sec !== secondShown) {
      secondShown = sec;
      $("time").textContent = formatTime(sec);
      C.save();
    }
  }

  function onDayCheck() {
    if (C.checkDay()) {
      hideWin();
      refresh();
      toast("A new puzzle is ready.");
    }
  }

  // ---- Input wiring ----

  function wire() {
    board.addEventListener("click", function (e) {
      var el = e.target.closest ? e.target.closest(".cell") : null;
      if (!el) return;
      selectCell(+el.getAttribute("data-i"));
    });

    $("pad").addEventListener("click", function (e) {
      var key = e.target.closest ? e.target.closest("[data-num]") : null;
      if (key) {
        press(+key.getAttribute("data-num"));
        return;
      }
      if (e.target.closest && e.target.closest("#erase-btn")) doErase();
    });

    $("undo-btn").addEventListener("click", doUndo);
    $("notes-btn").addEventListener("click", toggleNotes);
    $("hint-btn").addEventListener("click", doHint);
    $("archive-btn").addEventListener("click", openArchive);
    $("archive-close").addEventListener("click", closeArchive);
    $("archive").addEventListener("click", function (e) {
      if (e.target === $("archive")) {
        closeArchive();
        return;
      }
      var row = e.target.closest ? e.target.closest(".day") : null;
      if (row) chooseDay(+row.getAttribute("data-num"));
    });
    $("today-btn").addEventListener("click", function () { chooseDay(C.today()); });
    $("win-close").addEventListener("click", hideWin);
    $("win").addEventListener("click", function (e) {
      if (e.target === $("win")) hideWin();
    });
    $("win-archive").addEventListener("click", function () {
      hideWin();
      openArchive();
    });

    document.addEventListener("keydown", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target || {};
      var tag = (t.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      var k = e.key;
      if (k === "Escape") {
        if (archiveOpen) closeArchive(); else if (!$("win").hidden) hideWin();
        return;
      }
      if (!$("archive").hidden || !$("win").hidden) return;
      var s = C.getState();
      if (!s) return;
      if (k >= "1" && k <= "9" && k.length === 1) {
        press(+k);
        e.preventDefault();
      } else if (k === "Backspace" || k === "Delete" || k === "0") {
        doErase();
        e.preventDefault();
      } else if (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown") {
        var sel = s.selected < 0 ? 0 : s.selected;
        var r = Math.floor(sel / 9), c = sel % 9;
        if (k === "ArrowLeft") c = (c + 8) % 9;
        if (k === "ArrowRight") c = (c + 1) % 9;
        if (k === "ArrowUp") r = (r + 8) % 9;
        if (k === "ArrowDown") r = (r + 1) % 9;
        selectCell(r * 9 + c);
        e.preventDefault();
      } else if (k === "n" || k === "N") {
        toggleNotes();
      } else if (k === "z" || k === "Z" || k === "u" || k === "U") {
        doUndo();
      } else if (k === "h" || k === "H") {
        doHint();
      }
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        C.flush();
      } else {
        C.tick();
        onDayCheck();
        refresh();
      }
    });
    window.addEventListener("pagehide", function () { C.flush(); });
  }

  function init() {
    buildBoard();
    C.openSaved();
    wire();
    var s = C.getState();
    refresh();
    if (s && s.won) showWin(null);
    setInterval(onTick, 250);
    setInterval(onDayCheck, 15000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
