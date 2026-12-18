/* Block Puzzle — board and tray drawing, drag and tap input, HUD and dialogs. */
(function () {
  "use strict";

  var BP = window.BP;
  var S = BP.S;
  var SIZE = BP.SIZE;

  var COLORS = { orange: "#d95a2b", gold: "#e8a52c", teal: "#2f8a8c", blue: "#4a6fa5", plum: "#7b4b8f", green: "#6f9a4a" };

  var boardEl = document.getElementById("board");
  var trayEl = document.getElementById("tray");
  var tipEl = document.getElementById("tip");
  var scoreEl = document.getElementById("hud-score");
  var bestEl = document.getElementById("hud-best");
  var undoBtn = document.getElementById("undo-btn");
  var undoCount = document.getElementById("undo-count");
  var pauseBtn = document.getElementById("pause-btn");
  var pauseIcon = document.getElementById("pause-icon");
  var pauseCover = document.getElementById("pause-cover");
  var resumeBtn = document.getElementById("resume-btn");
  var helpBtn = document.getElementById("help-btn");
  var helpModal = document.getElementById("help-modal");
  var helpClose = document.getElementById("help-close");
  var helpDone = document.getElementById("help-done");
  var endModal = document.getElementById("end-modal");
  var endKicker = document.getElementById("end-kicker");
  var endText = document.getElementById("end-text");
  var endScore = document.getElementById("end-score");
  var endBest = document.getElementById("end-best");
  var againBtn = document.getElementById("again-btn");
  var scorePop = document.getElementById("score-pop");
  var burstLayer = document.getElementById("burst-layer");
  var dragLayer = document.getElementById("drag-layer");

  var cells = [];
  var slots = [];
  var ghostCells = [];
  var clearTimer = 0;

  // ── Build the board and tray once ─────────────────────────────────────────
  (function build() {
    var frag = document.createDocumentFragment();
    for (var i = 0; i < SIZE * SIZE; i++) {
      var cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.k = String(i);
      cells.push(cell);
      frag.appendChild(cell);
    }
    boardEl.appendChild(frag);

    for (var s = 0; s < 3; s++) {
      var slot = document.createElement("div");
      slot.className = "slot";
      slot.dataset.slot = String(s);
      slots.push(slot);
      trayEl.appendChild(slot);
    }
  })();

  // ── Drawing ───────────────────────────────────────────────────────────────
  function renderBoard() {
    for (var k = 0; k < cells.length; k++) {
      var color = S.board[k];
      cells[k].className = "cell" + (color ? " is-filled c-" + color : "");
    }
    ghostCells = [];
  }

  function applyGhost(list, color) {
    for (var i = 0; i < ghostCells.length; i++) {
      cells[ghostCells[i]].classList.remove("is-ghost");
    }
    ghostCells = [];
    if (!list) return;
    for (i = 0; i < list.length; i++) {
      cells[list[i]].classList.add("is-ghost", "c-" + color);
      ghostCells.push(list[i]);
    }
  }

  function buildBlock(shape, trayIndex) {
    var el = document.createElement("div");
    el.className = "block c-" + shape.color;
    el.dataset.i = String(trayIndex);
    el.style.gridTemplateColumns = "repeat(" + shape.cols + ", var(--ts))";
    el.style.gridAutoRows = "var(--ts)";
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", shape.cells.length + " tile block");
    for (var i = 0; i < shape.cells.length; i++) {
      var tile = document.createElement("div");
      tile.className = "block__tile";
      tile.style.gridRow = String(shape.cells[i][0] + 1);
      tile.style.gridColumn = String(shape.cells[i][1] + 1);
      el.appendChild(tile);
    }
    return el;
  }

  function renderTray() {
    for (var s = 0; s < 3; s++) {
      var slot = slots[s];
      slot.innerHTML = "";
      var shape = S.tray[s];
      slot.className = "slot" + (shape ? "" : " is-empty");
      if (shape) {
        var el = buildBlock(shape, s);
        if (S.selected === s) el.classList.add("is-selected");
        slot.appendChild(el);
      }
    }
    layoutTray();
    updateUndo();
  }

  function layoutTray() {
    for (var s = 0; s < 3; s++) {
      var el = slots[s].querySelector(".block");
      if (!el) continue;
      var shape = S.tray[s];
      if (!shape) continue;
      var slotW = slots[s].clientWidth || 100;
      var slotH = slots[s].clientHeight || 70;
      var gap = 3;
      var ts = Math.floor(Math.min(
        (slotW - 12 - (shape.cols - 1) * gap) / shape.cols,
        (slotH - 8 - (shape.rows - 1) * gap) / shape.rows
      ));
      ts = Math.max(9, Math.min(28, ts));
      el.style.setProperty("--ts", ts + "px");
      el.style.setProperty("--tg", gap + "px");
    }
  }

  function updateUndo() {
    var can = !!S.snapshot && S.undoCharges > 0 && !S.over && !S.paused && !S.clearing;
    undoBtn.disabled = !can;
    undoCount.textContent = String(S.undoCharges);
  }

  function refreshHud(bump) {
    scoreEl.textContent = String(S.score);
    bestEl.textContent = String(S.best);
    if (bump) {
      scoreEl.classList.remove("is-bump");
      void scoreEl.offsetWidth;
      scoreEl.classList.add("is-bump");
    }
    updateUndo();
  }

  function setTip(text) {
    tipEl.textContent = text;
  }

  function cellMetrics() {
    var a = cells[0].getBoundingClientRect();
    var b = cells[1].getBoundingClientRect();
    return { x0: a.left, y0: a.top, pitch: b.left - a.left, size: a.width };
  }

  function ghostList(shape, row, col) {
    var out = [];
    for (var i = 0; i < shape.cells.length; i++) {
      out.push(BP.idx(row + shape.cells[i][0], col + shape.cells[i][1]));
    }
    return out;
  }

  // ── Line clear burst and score pop ────────────────────────────────────────
  function showPop(info) {
    var extra = info.label;
    if (info.combo > 1) extra += " · Combo ×" + info.combo;
    scorePop.innerHTML = "+" + info.total + "<small>" + extra + "</small>";
    scorePop.classList.remove("is-show");
    void scorePop.offsetWidth;
    scorePop.classList.add("is-show");
  }

  function spawnSparks(info) {
    var layerRect = burstLayer.getBoundingClientRect();
    for (var i = 0; i < info.cells.length; i++) {
      var k = info.cells[i];
      var rect = cells[k].getBoundingClientRect();
      var cx = rect.left + rect.width / 2 - layerRect.left;
      var cy = rect.top + rect.height / 2 - layerRect.top;
      var color = COLORS[S.board[k]] || "#e8a52c";
      var count = 4;
      for (var j = 0; j < count; j++) {
        var spark = document.createElement("span");
        spark.className = "spark";
        var ang = Math.random() * Math.PI * 2;
        var dist = 16 + Math.random() * 34;
        spark.style.left = cx + "px";
        spark.style.top = cy + "px";
        spark.style.setProperty("--dx", Math.cos(ang) * dist + "px");
        spark.style.setProperty("--dy", Math.sin(ang) * dist + "px");
        spark.style.setProperty("--sc", color);
        spark.style.animationDelay = (Math.random() * 60) + "ms";
        burstLayer.appendChild(spark);
        (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 600); })(spark);
      }
    }
  }

  // ── UI hooks from the core ────────────────────────────────────────────────
  BP.ui.onBoard = function () {
    renderBoard();
    updateUndo();
  };

  BP.ui.onTray = function () {
    renderTray();
  };

  BP.ui.onScore = function (arg) {
    if (arg && typeof arg === "object" && arg.total) {
      refreshHud(true);
      showPop(arg);
    } else {
      refreshHud(false);
    }
  };

  BP.ui.onTip = function (text) {
    setTip(text);
  };

  BP.ui.onClear = function (info, done) {
    for (var i = 0; i < info.cells.length; i++) {
      cells[info.cells[i]].classList.add("is-clearing");
    }
    spawnSparks(info);
    updateUndo();
    if (clearTimer) clearTimeout(clearTimer);
    clearTimer = setTimeout(function () {
      clearTimer = 0;
      done();
      updateUndo();
    }, 360);
  };

  BP.ui.onGameOver = function (res) {
    cancelDrag();
    endKicker.textContent = res.newBest ? "New best!" : "Game over";
    endText.textContent = res.newBest
      ? "No block fits now. That is a new best score — well played."
      : "No block fits now, and the tray has used its reshuffle. Try again for a higher score.";
    endScore.textContent = String(res.score);
    endBest.textContent = String(res.best);
    openOverlay(endModal);
    updateUndo();
  };

  // ── Overlays ──────────────────────────────────────────────────────────────
  function openOverlay(el) {
    el.hidden = false;
    requestAnimationFrame(function () { el.classList.add("is-open"); });
  }

  function closeOverlay(el) {
    el.classList.remove("is-open");
    el.hidden = true;
  }

  function openHelp() {
    cancelDrag();
    openOverlay(helpModal);
  }

  function closeHelp() {
    closeOverlay(helpModal);
    if (!S.helpSeen) {
      S.helpSeen = true;
      BP.save();
    }
  }

  helpBtn.addEventListener("click", openHelp);
  helpClose.addEventListener("click", closeHelp);
  helpDone.addEventListener("click", closeHelp);
  helpModal.addEventListener("click", function (e) { if (e.target === helpModal) closeHelp(); });

  againBtn.addEventListener("click", function () {
    closeOverlay(endModal);
    BP.newGame();
  });

  // ── Pause ─────────────────────────────────────────────────────────────────
  function setPaused(on) {
    S.paused = !!on;
    pauseCover.hidden = !S.paused;
    pauseBtn.classList.toggle("is-paused", S.paused);
    pauseBtn.setAttribute("aria-label", S.paused ? "Resume game" : "Pause game");
    pauseIcon.setAttribute("href", S.paused ? "#ic-play" : "#ic-pause");
    if (S.paused) {
      cancelDrag();
      applyGhost(null);
    }
    updateUndo();
  }

  pauseBtn.addEventListener("click", function () { setPaused(!S.paused); });
  resumeBtn.addEventListener("click", function () { setPaused(false); });

  // ── Undo ──────────────────────────────────────────────────────────────────
  undoBtn.addEventListener("click", function () {
    BP.undo();
  });

  // ── Drag from the tray ────────────────────────────────────────────────────
  var drag = null;

  function onTrayDown(e) {
    if (S.paused || S.over || S.clearing) return;
    if (e.button !== undefined && e.button > 0) return;
    var el = e.target.closest ? e.target.closest(".block") : null;
    if (!el || !trayEl.contains(el)) return;
    var i = Number(el.dataset.i);
    var shape = S.tray[i];
    if (!shape) return;
    e.preventDefault();
    var rect = el.getBoundingClientRect();
    drag = {
      i: i,
      shape: shape,
      el: el,
      ox: e.clientX - rect.left,
      oy: e.clientY - rect.top,
      sx: e.clientX,
      sy: e.clientY,
      moved: false,
      float: null,
      anchor: null
    };
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
  }

  function startFloat() {
    var el = drag.el;
    var f = el.cloneNode(true);
    f.classList.remove("is-selected");
    f.classList.add("float-block");
    f.style.setProperty("--ts", el.style.getPropertyValue("--ts"));
    f.style.setProperty("--tg", el.style.getPropertyValue("--tg"));
    dragLayer.appendChild(f);
    drag.float = f;
    el.classList.add("is-picked-up");
    // Deselect any tapped block while dragging.
    if (S.selected !== null) {
      S.selected = null;
      renderTray();
    }
  }

  function onPointerMove(e) {
    if (!drag) return;
    e.preventDefault();
    if (!drag.moved) {
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (dx * dx + dy * dy < 64) return;
      drag.moved = true;
      startFloat();
    }
    var fx = e.clientX - drag.ox;
    var fy = e.clientY - drag.oy;
    drag.float.style.transform = "translate(" + fx + "px," + fy + "px)";

    var m = cellMetrics();
    var col = Math.round((fx - m.x0) / m.pitch);
    var row = Math.round((fy - m.y0) / m.pitch);
    if (BP.canPlace(drag.shape, row, col)) {
      drag.anchor = { row: row, col: col };
      applyGhost(ghostList(drag.shape, row, col), drag.shape.color);
    } else {
      drag.anchor = null;
      applyGhost(null);
    }
  }

  function endDragListeners() {
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerUp);
  }

  function cancelDrag() {
    if (!drag) return;
    endDragListeners();
    if (drag.float && drag.float.parentNode) drag.float.parentNode.removeChild(drag.float);
    if (drag.el) drag.el.classList.remove("is-picked-up");
    applyGhost(null);
    drag = null;
  }

  function onPointerUp() {
    if (!drag) return;
    var d = drag;
    endDragListeners();
    drag = null;

    if (!d.moved) {
      // A tap: select this block, or clear the selection if it was already on.
      S.selected = S.selected === d.i ? null : d.i;
      renderTray();
      setTip(S.selected === null ? "Drag a block onto the grid." : "Now tap a grid cell to place it.");
      return;
    }

    var anchor = d.anchor;
    applyGhost(null);
    if (d.float && d.float.parentNode) d.float.parentNode.removeChild(d.float);
    d.el.classList.remove("is-picked-up");

    if (anchor && BP.canPlace(d.shape, anchor.row, anchor.col)) {
      var res = BP.placeAt(d.i, anchor.row, anchor.col);
      if (!res.ok && res.why === "nofit") rejectMove(d.el);
      return;
    }
    rejectMove(d.el);
  }

  function rejectMove(el) {
    setTip("It does not fit there. Try another spot.");
    if (el) {
      el.classList.remove("is-returning");
      void el.offsetWidth;
      el.classList.add("is-returning");
    }
  }

  trayEl.addEventListener("pointerdown", onTrayDown);
  // Stop the browser from starting a scroll or text selection while dragging on the tray.
  trayEl.addEventListener("touchstart", function (e) { if (e.target.closest && e.target.closest(".block")) e.preventDefault(); }, { passive: false });
  trayEl.addEventListener("dragstart", function (e) { e.preventDefault(); });

  // ── Tap a block, then tap a cell ──────────────────────────────────────────
  boardEl.addEventListener("click", function (e) {
    if (S.paused || S.over || S.clearing || S.selected === null) return;
    var cellEl = e.target.closest ? e.target.closest(".cell") : null;
    if (!cellEl) return;
    var i = S.selected;
    var shape = S.tray[i];
    if (!shape) { S.selected = null; renderTray(); return; }
    var k = Number(cellEl.dataset.k);
    var r = Math.floor(k / SIZE), c = k % SIZE;
    // Line up the block so it stays on the board when the tap is near an edge.
    var row = Math.min(r, SIZE - shape.rows);
    var col = Math.min(c, SIZE - shape.cols);
    var res = BP.placeAt(i, row, col);
    if (!res.ok) {
      if (res.why === "nofit") rejectMove(null);
      return;
    }
    renderTray();
  });

  // ── Start ─────────────────────────────────────────────────────────────────
  window.addEventListener("resize", layoutTray);

  BP.newGame();
  setPaused(false);
  refreshHud(false);
  if (!S.helpSeen) {
    setTimeout(openHelp, 120);
  }

  window.BlockPuzzle = {
    S: S,
    placeAt: BP.placeAt,
    undo: BP.undo,
    newGame: BP.newGame,
    setPaused: setPaused,
    openHelp: openHelp,
    closeHelp: closeHelp,
    renderTray: renderTray,
    rejection: rejectMove,
    fullLines: BP._fullLines,
    cells: cells
  };
})();
