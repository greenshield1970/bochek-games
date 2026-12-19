/* Daily Nonogram screen: album, board, tap and drag marking, keyboard, sound, sheets and the timer. */
(function () {
  "use strict";
  var C = window.NonogramCore;
  function $(id) { return document.getElementById(id); }

  var els = {};
  var boardEl = null;
  var cells = [];
  var rowClues = [];
  var colClues = [];
  var boardKey = "";
  var toolBtns = [];
  var dragging = null;
  var currentSheet = null;
  var prevFocus = null;
  var toastTimer = 0;
  var lastSecond = -1;
  var lastDay = 0;
  var restartArmed = false;
  var restartTimer = 0;
  var audioCtx = null;
  var lastMoveSound = 0;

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
    if (kind === "fill" || kind === "x" || kind === "clear") {
      var now = Date.now();
      if (now - lastMoveSound < 28) return;
      lastMoveSound = now;
      if (kind === "fill") beep(440, 0.045, "triangle", 0.048);
      else if (kind === "x") beep(660, 0.04, "square", 0.026);
      else beep(300, 0.045, "sine", 0.04);
    } else if (kind === "ui") {
      beep(560, 0.05, "triangle", 0.04);
    } else if (kind === "win") {
      beep(523, 0.12, "triangle", 0.06);
      beep(659, 0.12, "triangle", 0.06, 0.12);
      beep(784, 0.14, "triangle", 0.065, 0.24);
      beep(1047, 0.26, "triangle", 0.07, 0.38);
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

  /* ---------- picture helpers ---------- */

  function packOf(pic) {
    for (var i = 0; i < C.PACKS.length; i++) if (C.PACKS[i].id === pic.pack) return C.PACKS[i];
    return null;
  }

  // Small picture grid. Unsolved pictures show as a one-colour silhouette; solved ones show in colour.
  function thumbHtml(pic, showColor, cls) {
    var h = '<div class="thumb' + (showColor ? " is-color" : "") + (cls ? " " + cls : "") + '" style="--cols:' + pic.w + '">';
    for (var i = 0; i < pic.fill.length; i++) {
      if (pic.fill[i]) h += '<i style="' + (showColor ? "background:" + pic.colors[i] : "") + '"></i>';
      else h += '<i class="is-off"></i>';
    }
    return h + "</div>";
  }

  function nextInPack(pic) {
    if (pic.pack) {
      for (var i = pic.index + 1; i < C.PICTURES.length; i++) {
        if (C.PICTURES[i].pack === pic.pack) return C.PICTURES[i];
      }
      return null;
    }
    return null;
  }

  /* ---------- album ---------- */

  function renderAlbum() {
    var mem = C.mem();
    var num = C.todayNumber();
    var pic = C.dailyPicture(num);
    var rec = mem.dailySolved[num];
    var saved = mem.games["d:" + num];

    $("daily-kicker").textContent = "Today · #" + num + " · " + C.shortDate(num);
    $("daily-title").textContent = pic ? pic.name : "Daily Nonogram";
    $("daily-text").textContent = "One picture a day for everyone. Same picture on the same day. " + C.dailySizeLabel(num) + ".";
    $("daily-status").textContent = rec ? "✓ Solved in " + C.formatTime(rec) : (saved ? "In progress" : "Not solved yet");
    $("daily-status").className = "daily-card__status" + (rec ? " is-solved" : "");
    $("daily-play").textContent = rec ? "Play again" : (saved ? "Continue" : "Play today’s picture");
    $("daily-thumb").innerHTML = pic ? thumbHtml(pic, !!rec, "thumb--daily") : "";
    $("daily-thumb").className = "daily-card__thumb" + (rec ? " is-solved" : "");

    var html = "";
    C.PACKS.forEach(function (pack) {
      var list = C.picturesOfPack(pack.id);
      var done = C.solvedInPack(pack.id);
      html += '<article class="pack" aria-labelledby="pack-' + pack.id + '">';
      html += '<div class="pack__head"><div class="pack__titles"><h3 id="pack-' + pack.id + '">' + pack.name + "</h3><p>" + pack.blurb + "</p></div>" +
        '<div class="pack__meta"><span class="pill pill--' + pack.level.toLowerCase() + '">' + pack.level + " · " + pack.size + "×" + pack.size + "</span>" +
        '<span class="pack__count">' + done + " of " + list.length + " solved</span></div></div>";
      html += '<div class="tiles">';
      list.forEach(function (p) {
        var time = mem.solved[p.id];
        var prog = mem.games["p:" + p.id];
        var label = p.name + ", " + p.size + " by " + p.size + (time ? ", solved in " + C.formatTime(time) : (prog ? ", in progress" : ", not solved yet"));
        html += '<button type="button" class="tile' + (time ? " is-solved" : "") + '" data-pic="' + p.id + '" aria-label="' + label + '">' +
          '<span class="tile__thumb">' + thumbHtml(p, !!time) + "</span>" +
          '<span class="tile__name">' + p.name + "</span>" +
          '<span class="tile__mark">' + (time ? "✓ " + C.formatTime(time) : (prog ? "In progress" : "&nbsp;")) + "</span></button>";
      });
      html += "</div></article>";
    });
    $("packs").innerHTML = html;
  }

  function showScreen(which) {
    els.screenAlbum.hidden = which !== "album";
    els.screenPuzzle.hidden = which !== "puzzle";
    if (which === "album") renderAlbum();
    try { window.scrollTo(0, 0); } catch (e) {}
    renderChrome();
  }

  function showAlbum() {
    C.goAlbum();
    currentSheet && closeSheet();
    boardKey = "";
    showScreen("album");
  }

  function openPuzzle() {
    var g = C.state();
    if (!g) { showAlbum(); return; }
    boardKey = "";
    showScreen("puzzle");
    renderPuzzle();
    try { boardEl.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ---------- top bar sound ---------- */

  function renderChrome() {
    var mem = C.mem();
    if (!mem) return;
    var snd = $("sound-btn");
    var on = mem.sound !== false;
    snd.setAttribute("aria-pressed", on ? "true" : "false");
    snd.setAttribute("aria-label", on ? "Sound on" : "Sound off");
    snd.title = on ? "Sound on" : "Sound off";
    $("sound-use").setAttribute("href", on ? "#ic-sound-on" : "#ic-sound-off");
  }

  /* ---------- board drawing ---------- */

  function ensureBoard(g) {
    var key = g.pic.id + ":" + g.pic.h + "x" + g.pic.w;
    if (boardKey === key && boardEl.children.length) return;
    boardKey = key;
    var pic = g.pic, h = pic.h, w = pic.w;
    boardEl.textContent = "";
    boardEl.dataset.size = String(h);
    boardEl.dataset.rows = String(h);
    boardEl.dataset.cols = String(w);
    boardEl.style.setProperty("--cols", String(w));
    boardEl.setAttribute("aria-label", "Nonogram grid, " + h + " rows by " + w + " columns");
    cells = []; rowClues = []; colClues = [];

    var frag = document.createDocumentFragment();
    var corner = document.createElement("div");
    corner.className = "corner";
    corner.setAttribute("aria-hidden", "true");
    frag.appendChild(corner);

    for (var c = 0; c < w; c++) {
      var cc = document.createElement("div");
      cc.className = "col-clue" + (c % 5 === 4 && c !== w - 1 ? " a5" : "") + (c === w - 1 ? " last-c" : "");
      cc.dataset.col = String(c);
      cc.setAttribute("aria-label", "Column " + (c + 1) + " clues: " + (pic.colClues[c].join(", ") || "none"));
      cc.innerHTML = pic.colClues[c].map(function (n) { return "<span>" + n + "</span>"; }).join("");
      frag.appendChild(cc);
      colClues.push(cc);
    }

    for (var r = 0; r < h; r++) {
      var rc = document.createElement("div");
      rc.className = "row-clue" + (r % 5 === 4 && r !== h - 1 ? " b5" : "") + (r === h - 1 ? " last-r" : "");
      rc.dataset.row = String(r);
      rc.setAttribute("aria-label", "Row " + (r + 1) + " clues: " + (pic.rowClues[r].join(", ") || "none"));
      rc.innerHTML = pic.rowClues[r].map(function (n) { return "<span>" + n + "</span>"; }).join("");
      frag.appendChild(rc);
      rowClues.push(rc);
      for (var c2 = 0; c2 < w; c2++) {
        var i = r * w + c2;
        var b = document.createElement("button");
        b.type = "button";
        b.tabIndex = -1;
        b.dataset.i = String(i);
        b.dataset.r = String(r);
        b.dataset.c = String(c2);
        b._base = "cell" + (c2 % 5 === 4 && c2 !== w - 1 ? " a5" : "") + (c2 === w - 1 ? " last-c" : "") +
          (r % 5 === 4 && r !== h - 1 ? " b5" : "") + (r === h - 1 ? " last-r" : "");
        b.className = b._base;
        b.style.setProperty("--c", pic.colors[i] || "transparent");
        frag.appendChild(b);
        cells.push(b);
      }
    }
    boardEl.appendChild(frag);
  }

  function renderPuzzle() {
    var g = C.state();
    var mem = C.mem();
    if (!g || !mem) return;
    ensureBoard(g);
    var pic = g.pic;
    var over = g.status !== "playing";
    var solved = g.status === "won" || C.isSolvedBoard(g);
    boardEl.classList.toggle("is-solved", solved);
    boardEl.classList.toggle("is-over", over);
    boardEl.dataset.status = g.status;
    var lineCheck = !!mem.lineCheck;

    for (var i = 0; i < cells.length; i++) {
      var el = cells[i], v = g.fill[i];
      var cls = el._base + (v === 1 ? " is-filled" : v === 2 ? " is-x" : "") + (i === g.selected && !over ? " is-sel" : "");
      if (el.className !== cls) el.className = cls;
      var label = "Row " + (+el.dataset.r + 1) + ", column " + (+el.dataset.c + 1) + ", " +
        (v === 1 ? "filled" : v === 2 ? "crossed out" : "empty");
      if (el.getAttribute("aria-label") !== label) el.setAttribute("aria-label", label);
    }

    for (var r = 0; r < rowClues.length; r++) rowClues[r].classList.toggle("is-done", lineCheck && C.lineDone(g, "row", r));
    for (var c = 0; c < colClues.length; c++) colClues[c].classList.toggle("is-done", lineCheck && C.lineDone(g, "col", c));

    // Head: pack or daily label, title, time, best.
    if (g.kind === "daily") {
      $("puzzle-kicker").textContent = "Daily #" + g.num + " · " + C.dailySizeLabel(g.num);
      $("best-label").textContent = "Best · day";
      var rec = mem.dailySolved[g.num];
      $("best").textContent = rec ? C.formatTime(rec) : "—";
    } else {
      var pack = packOf(pic);
      $("puzzle-kicker").textContent = (pack ? pack.name + " · " + pack.level + " · " : "") + pic.size + "×" + pic.size;
      $("best-label").textContent = "Best · picture";
      $("best").textContent = mem.solved[pic.id] ? C.formatTime(mem.solved[pic.id]) : "—";
    }
    $("puzzle-title").textContent = pic.name;
    $("time").textContent = C.formatTime(C.seconds());

    // Tools and toggles.
    toolBtns.forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.tool === mem.tool ? "true" : "false");
      b.disabled = over;
    });
    els.linecheckBtn.setAttribute("aria-pressed", lineCheck ? "true" : "false");
    $("linecheck-label").textContent = lineCheck ? "Line check on" : "Line check off";
    els.restartBtn.disabled = over;
    $("restart-label").textContent = restartArmed ? "Tap again to clear" : "Restart";
    els.restartBtn.classList.toggle("is-armed", restartArmed);
  }

  /* ---------- actions ---------- */

  function handleResult(res, mark) {
    if (!res || !res.ok) return;
    if (res.won) {
      play("win");
      lastSecond = -1;
      renderPuzzle();
      showWin(res);
      return;
    }
    if (res.changed) play(mark === 1 ? "fill" : mark === 2 ? "x" : "clear");
    renderPuzzle();
  }

  function doApply(i, mark) {
    handleResult(C.apply(i, mark), mark);
  }

  function disarmRestart() {
    clearTimeout(restartTimer);
    restartArmed = false;
    var l = $("restart-label");
    if (l) l.textContent = "Restart";
    if (els.restartBtn) els.restartBtn.classList.remove("is-armed");
  }

  function restartTap() {
    var g = C.state();
    if (!g || g.status !== "playing") return;
    if (!restartArmed) {
      restartArmed = true;
      $("restart-label").textContent = "Tap again to clear";
      els.restartBtn.classList.add("is-armed");
      clearTimeout(restartTimer);
      restartTimer = setTimeout(disarmRestart, 2600);
      toast("Tap Restart again to clear every mark on this picture.");
      return;
    }
    disarmRestart();
    C.restart();
    dragging = null;
    lastSecond = -1;
    play("clear");
    renderPuzzle();
    toast("Board cleared. The timer starts again on your next mark.");
  }

  function pickTool(tool) {
    C.setTool(tool);
    play("ui");
    renderPuzzle();
    try { boardEl.focus({ preventScroll: true }); } catch (e) {}
  }

  function pickPicture(id) {
    var g = C.startPicture(id);
    if (!g) return;
    play("ui");
    disarmRestart();
    lastSecond = -1;
    openPuzzle();
  }

  function pickDaily(num) {
    var g = C.startDaily(num);
    if (!g) return;
    play("ui");
    disarmRestart();
    lastSecond = -1;
    openPuzzle();
  }

  function toggleLineCheck() {
    var on = C.toggleLineCheck();
    play("ui");
    renderPuzzle();
    toast(on ? "Line check on: a row or column turns green when it is done." : "Line check off.");
  }

  function soundToggle() {
    var on = C.toggleSound();
    renderChrome();
    if (on) play("ui");
    toast(on ? "Sound on." : "Sound off.");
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
    $(currentSheet).hidden = true;
    currentSheet = null;
    if (prevFocus && prevFocus.focus && document.contains(prevFocus)) {
      try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    prevFocus = null;
  }

  function showWin(res) {
    var g = C.state();
    if (!g) return;
    var mem = C.mem();
    var pic = g.pic;
    var best = g.kind === "daily" ? mem.dailySolved[g.num] : mem.solved[pic.id];
    $("win-kicker").textContent = g.kind === "daily"
      ? "Daily · #" + g.num + " · " + C.shortDate(g.num)
      : (packOf(pic) || { name: "" }).name + " · " + pic.size + "×" + pic.size;
    $("win-title").textContent = pic.name + " complete!";
    $("win-picture").innerHTML = thumbHtml(pic, true, "thumb--win");
    $("win-time").textContent = C.formatTime(res.time);
    $("win-best-label").textContent = g.kind === "daily" ? "Best · day" : "Best · picture";
    $("win-best").textContent = best ? C.formatTime(best) : "—";
    var note;
    if (g.kind === "daily") {
      note = "Daily solved: " + C.dailySolvedCount() + " · Streak: " + C.dailyStreak();
    } else {
      var pr = C.packProgress(pic.pack);
      note = pr.solved + " of " + pr.total + " pictures solved in this pack";
    }
    if (res.newBest) note += " · New best time!";
    $("win-note").textContent = note;
    var next = g.kind === "picture" ? nextInPack(pic) : null;
    $("win-next").hidden = !next;
    if (next) {
      $("win-next").dataset.pic = next.id;
      $("win-next").textContent = "Next: " + next.name;
    }
    openSheet("win-sheet");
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
      b2.textContent = it.pictureName + " · " + it.sizeLabel;
      mid.appendChild(b1); mid.appendChild(b2);
      var st = document.createElement("span");
      st.className = "archive-row__status";
      st.textContent = status;
      b.appendChild(num); b.appendChild(mid); b.appendChild(st);
      b.setAttribute("aria-label", "#" + it.num + ", " + it.longDate + (it.isToday ? ", today" : "") + ", " + it.pictureName + ", " + it.sizeLabel + ", " + (it.status === "solved" ? "solved in " + C.formatTime(it.solved) : status));
      list.appendChild(b);
    });
  }

  function renderStats() {
    $("stats-solved").textContent = C.solvedCount() + "/" + C.PICTURES.length;
    $("stats-daily").textContent = String(C.dailySolvedCount());
    $("stats-streak").textContent = String(C.dailyStreak());
    var ul = $("best-list");
    ul.textContent = "";
    var rows = [
      { name: "5×5 pictures", note: "First Cast", time: C.bestForSize(5) },
      { name: "10×10 pictures", note: "Shoreline and Dockside", time: C.bestForSize(10) },
      { name: "15×15 pictures", note: "Deep Water", time: C.bestForSize(15) },
      { name: "Daily pictures", note: "Best daily time", time: C.bestDaily() }
    ];
    rows.forEach(function (it) {
      var li = document.createElement("li");
      var name = document.createElement("span");
      name.className = "best-list__name";
      var b = document.createElement("b");
      b.textContent = it.name;
      var small = document.createElement("small");
      small.textContent = it.note;
      name.appendChild(b); name.appendChild(small);
      var time = document.createElement("span");
      time.className = "best-list__time" + (it.time ? "" : " is-empty");
      time.textContent = it.time ? C.formatTime(it.time) : "—";
      li.appendChild(name); li.appendChild(time);
      ul.appendChild(li);
    });
  }

  /* ---------- pointer input: tap and drag ---------- */

  function cellIndexFromPoint(x, y) {
    var el = document.elementFromPoint(x, y);
    if (!el || !el.closest) return -1;
    var cell = el.closest(".cell");
    if (!cell || !boardEl.contains(cell)) return -1;
    return +cell.dataset.i;
  }

  function onDown(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    var el = e.target && e.target.closest ? e.target.closest(".cell") : null;
    if (!el || !boardEl.contains(el)) return;
    var g = C.state();
    if (!g || g.status !== "playing") return;
    e.preventDefault();
    if (currentSheet) closeSheet();
    disarmRestart();
    var start = +el.dataset.i;
    var mark = C.markForTool(C.mem().tool, start);
    dragging = { id: e.pointerId, mark: mark, last: start };
    try { boardEl.setPointerCapture(e.pointerId); } catch (err) {}
    doApply(start, mark);
  }

  function onMove(e) {
    if (!dragging || e.pointerId !== dragging.id) return;
    var idx = cellIndexFromPoint(e.clientX, e.clientY);
    if (idx < 0 || idx === dragging.last) return;
    var g = C.state();
    if (!g || g.status !== "playing") { dragging = null; return; }
    e.preventDefault();
    var last = dragging.last, w = g.cols;
    dragging.last = idx;
    // A fast drag can jump over squares. Paint every square between the last one and this one.
    var r0 = Math.floor(last / w), c0 = last % w, r1 = Math.floor(idx / w), c1 = idx % w;
    var mark = dragging.mark, k;
    if (r0 === r1 && c0 !== c1) {
      k = c1 > c0 ? 1 : -1;
      for (var c = c0 + k; ; c += k) {
        doApply(r0 * w + c, mark);
        if (c === c1) break;
      }
    } else if (c0 === c1 && r0 !== r1) {
      k = r1 > r0 ? 1 : -1;
      for (var r = r0 + k; ; r += k) {
        doApply(r * w + c0, mark);
        if (r === r1) break;
      }
    } else {
      doApply(idx, mark);
    }
  }

  function endDrag(e) {
    if (!dragging) return;
    if (e && e.pointerId !== undefined && e.pointerId !== dragging.id) return;
    dragging = null;
  }

  function onContext(e) {
    var el = e.target && e.target.closest ? e.target.closest(".cell") : null;
    if (!el || !boardEl.contains(el)) return;
    e.preventDefault();
    var g = C.state();
    if (!g || g.status !== "playing") return;
    var i = +el.dataset.i;
    doApply(i, g.fill[i] === 2 ? 0 : 2);
  }

  /* ---------- keyboard ---------- */

  function onKey(e) {
    if (e.defaultPrevented) return;
    var k = e.key;
    if (k === "Escape") {
      if (currentSheet) { e.preventDefault(); closeSheet(); return; }
      return;
    }
    if (currentSheet) return;
    if (els.screenPuzzle.hidden) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var g = C.state();
    if (!g) return;
    var t = e.target;
    var isBoard = !!(t && (t === boardEl || (t.classList && t.classList.contains("cell"))));
    var isPage = !t || t === document.body || t === document.documentElement;
    if (!isBoard && !isPage) return;
    var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select") return;

    if (k === "ArrowUp" || k === "ArrowDown" || k === "ArrowLeft" || k === "ArrowRight") {
      e.preventDefault();
      C.moveSelected(k === "ArrowUp" ? -1 : k === "ArrowDown" ? 1 : 0, k === "ArrowLeft" ? -1 : k === "ArrowRight" ? 1 : 0);
      renderPuzzle();
      return;
    }
    if (g.status !== "playing") return;
    if (k === " " || k === "Enter" || k === "Spacebar" || k === "f" || k === "F") {
      e.preventDefault();
      doApply(g.selected, C.markForTool("fill", g.selected));
      return;
    }
    if (k === "x" || k === "X") {
      e.preventDefault();
      doApply(g.selected, C.markForTool("x", g.selected));
      return;
    }
    if (k === "c" || k === "C" || k === "Delete" || k === "Backspace") {
      e.preventDefault();
      doApply(g.selected, 0);
      return;
    }
    if (k === "1" || k === "2" || k === "3") {
      e.preventDefault();
      pickTool(k === "1" ? "fill" : k === "2" ? "x" : "clear");
      return;
    }
    if (k === "l" || k === "L") {
      e.preventDefault();
      toggleLineCheck();
      return;
    }
  }

  /* ---------- timer and day roll-over ---------- */

  function tickLoop() {
    C.tick();
    var g = C.state();
    if (g && g.started && g.status === "playing" && !els.screenPuzzle.hidden) {
      var s = C.seconds();
      if (s !== lastSecond) {
        lastSecond = s;
        $("time").textContent = C.formatTime(s);
        if (s > 0 && s % 5 === 0) C.flush();
      }
    }
    var now = Date.now();
    if (now - lastDay > 20000) {
      lastDay = now;
      if (!els.screenAlbum.hidden && C.todayNumber() !== tickLoop._day) {
        tickLoop._day = C.todayNumber();
        renderAlbum();
      }
    }
  }

  /* ---------- wiring ---------- */

  function on(id, ev, fn) {
    var el = $(id);
    if (el) el.addEventListener(ev, fn);
  }

  function bind() {
    on("sound-btn", "click", soundToggle);
    on("stats-btn", "click", function () { renderStats(); openSheet("stats-sheet"); });
    on("archive-btn", "click", function () { renderArchive(); openSheet("archive-sheet"); });
    on("daily-play", "click", function () { pickDaily(C.todayNumber()); });
    on("puzzle-back", "click", function () { play("ui"); showAlbum(); });
    on("linecheck-btn", "click", toggleLineCheck);
    on("restart-btn", "click", restartTap);
    on("win-album", "click", function () { closeSheet(); play("ui"); showAlbum(); });
    on("win-next", "click", function () {
      var id = this.dataset.pic;
      closeSheet();
      if (id) pickPicture(id);
    });

    $("packs").addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".tile") : null;
      if (b && b.dataset.pic) pickPicture(b.dataset.pic);
    });

    toolBtns = Array.prototype.slice.call(document.querySelectorAll(".tool"));
    toolBtns.forEach(function (b) {
      b.addEventListener("click", function () { pickTool(b.dataset.tool); });
    });

    on("archive-list", "click", function (e) {
      var row = e.target.closest ? e.target.closest(".archive-row") : null;
      if (!row || !row.dataset.num) return;
      closeSheet();
      pickDaily(+row.dataset.num);
    });

    Array.prototype.forEach.call(document.querySelectorAll("[data-close]"), function (b) {
      b.addEventListener("click", closeSheet);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".overlay"), function (o) {
      o.addEventListener("click", function (e) { if (e.target === o) closeSheet(); });
    });

    boardEl.addEventListener("pointerdown", onDown);
    boardEl.addEventListener("pointermove", onMove);
    boardEl.addEventListener("pointerup", endDrag);
    boardEl.addEventListener("pointercancel", endDrag);
    boardEl.addEventListener("lostpointercapture", endDrag);
    boardEl.addEventListener("contextmenu", onContext);
    document.addEventListener("keydown", onKey);

    window.addEventListener("pagehide", function () { C.flush(); });
    window.addEventListener("beforeunload", function () { C.flush(); });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") {
        C.resume();
        lastSecond = -1;
        lastDay = 0;
        renderChrome();
        if (els.screenPuzzle.hidden) renderAlbum(); else renderPuzzle();
      } else {
        C.flush();
      }
    });
  }

  function init() {
    boardEl = $("board");
    els.screenAlbum = $("screen-album");
    els.screenPuzzle = $("screen-puzzle");
    els.linecheckBtn = $("linecheck-btn");
    els.restartBtn = $("restart-btn");
    C.openSaved();
    bind();
    lastDay = Date.now();
    tickLoop._day = C.todayNumber();
    if (C.hasSavedBoard()) openPuzzle();
    else { C.goAlbum(); showScreen("album"); }
    C.tick();
    setInterval(tickLoop, 250);
  }

  window.NonogramUI = { render: function () { if (els.screenPuzzle.hidden) renderAlbum(); else renderPuzzle(); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
