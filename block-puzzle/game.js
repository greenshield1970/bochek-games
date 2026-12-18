/* Block Puzzle — core rules: shapes, board, placing, line clears, tray and save.
   The page, styles and the input/UI code live in index.html, styles.css and game-ui.js. */
(function () {
  "use strict";

  var SIZE = 8;
  var SAVE_KEY = "blockPuzzleSave_v1";
  var UNDO_MAX = 3;

  // ── Shapes. Each one is built from rows of "#" and "." marks. ─────────────
  function mk(id, color, rows) {
    var cells = [];
    var cols = 0;
    for (var r = 0; r < rows.length; r++) {
      cols = Math.max(cols, rows[r].length);
      for (var c = 0; c < rows[r].length; c++) {
        if (rows[r].charAt(c) === "#") cells.push([r, c]);
      }
    }
    return { id: id, color: color, cells: cells, rows: rows.length, cols: cols };
  }

  function rotations(rows) {
    // Turn a row pattern a quarter turn to the right.
    var h = rows.length, w = rows[0].length, out = [];
    for (var c = 0; c < w; c++) {
      var line = "";
      for (var r = h - 1; r >= 0; r--) line += rows[r].charAt(c) === "#" ? "#" : ".";
      out.push(line);
    }
    return out;
  }

  function family(id, color, rows, count) {
    var list = [], cur = rows;
    for (var i = 0; i < count; i++) {
      list.push(mk(id + (count > 1 ? "-" + i : ""), color, cur));
      cur = rotations(cur);
    }
    return list;
  }

  var SHAPES = [].concat(
    family("dot", "gold", ["#"], 1),
    family("bar2", "orange", ["##"], 2),
    family("bar3", "teal", ["###"], 2),
    family("bar4", "blue", ["####"], 2),
    family("square", "plum", ["##", "##"], 1),
    family("tall", "green", ["###", "###"], 2),
    family("bigsquare", "orange", ["###", "###", "###"], 1),
    family("corner", "gold", ["#.", "##"], 4),
    family("ell", "blue", ["#..", "#..", "###"], 4),
    family("tee", "teal", ["###", ".#."], 4),
    family("zig", "plum", [".##", "##."], 2)
  );

  // ── Save ──────────────────────────────────────────────────────────────────
  function loadSave() {
    var data = { v: 1, best: 0, helpSeen: false };
    try {
      var raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (raw && typeof raw === "object") {
        data.best = Math.max(0, Number(raw.best) || 0);
        data.helpSeen = !!raw.helpSeen;
      }
    } catch (e) { /* private mode or bad data: use defaults */ }
    return data;
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, best: S.best, helpSeen: S.helpSeen }));
    } catch (e) { /* ignore */ }
  }

  // ── State ─────────────────────────────────────────────────────────────────
  var saved = loadSave();
  var S = {
    board: new Array(SIZE * SIZE).fill(null),
    tray: [null, null, null],
    score: 0,
    best: saved.best,
    helpSeen: saved.helpSeen,
    combo: 0,
    undoCharges: 1,
    snapshot: null,
    reshuffleUsed: false,
    selected: null,
    paused: false,
    clearing: false,
    over: false,
    newBest: false
  };

  // UI callbacks. game-ui.js fills these in.
  var ui = {
    onBoard: function () {},
    onTray: function () {},
    onClear: function (info, done) { done(); },
    onScore: function () {},
    onTip: function () {},
    onGameOver: function () {}
  };

  // ── Board helpers ─────────────────────────────────────────────────────────
  function idx(r, c) { return r * SIZE + c; }

  function canPlace(shape, row, col) {
    if (!shape) return false;
    if (row < 0 || col < 0 || row + shape.rows > SIZE || col + shape.cols > SIZE) return false;
    for (var i = 0; i < shape.cells.length; i++) {
      if (S.board[idx(row + shape.cells[i][0], col + shape.cells[i][1])]) return false;
    }
    return true;
  }

  function fitsAnywhere(shape) {
    for (var r = 0; r <= SIZE - shape.rows; r++) {
      for (var c = 0; c <= SIZE - shape.cols; c++) {
        if (canPlace(shape, r, c)) return true;
      }
    }
    return false;
  }

  function anyShapeFits() {
    for (var i = 0; i < SHAPES.length; i++) if (fitsAnywhere(SHAPES[i])) return SHAPES[i];
    return null;
  }

  function trayHasFit() {
    for (var i = 0; i < S.tray.length; i++) {
      if (S.tray[i] && fitsAnywhere(S.tray[i])) return i;
    }
    return -1;
  }

  function trayIndexAt(r, c) {
    if (r < 0 || c < 0 || r >= SIZE || c >= SIZE) return -1;
    return idx(r, c);
  }

  // ── Tray ──────────────────────────────────────────────────────────────────
  function pick() { return SHAPES[Math.floor(Math.random() * SHAPES.length)]; }

  // Pick three shapes so that at least one of them fits the board when possible.
  function fairTriple() {
    var fitter = anyShapeFits();
    if (!fitter) return [pick(), pick(), pick()];
    var a, b, c, i;
    for (i = 0; i < 80; i++) {
      a = pick(); b = pick(); c = pick();
      if (fitsAnywhere(a) || fitsAnywhere(b) || fitsAnywhere(c)) return [a, b, c];
    }
    return [fitter, pick(), pick()];
  }

  // Replace the given tray slots with shapes that keep the game playable.
  function refillSlots(slots) {
    var fitter = anyShapeFits();
    if (!fitter) {
      for (var i = 0; i < slots.length; i++) S.tray[slots[i]] = pick();
      return;
    }
    var fresh, tries, ok;
    for (tries = 0; tries < 80; tries++) {
      fresh = slots.map(pick);
      ok = false;
      for (var j = 0; j < fresh.length; j++) if (fitsAnywhere(fresh[j])) { ok = true; break; }
      if (ok) break;
    }
    if (!ok) fresh[0] = fitter;
    for (var k = 0; k < slots.length; k++) S.tray[slots[k]] = fresh[k];
  }

  function refillTray() {
    var triple = fairTriple();
    S.tray = triple;
    S.reshuffleUsed = false;
  }

  function fullLines() {
    var rows = [], cols = [], r, c;
    for (r = 0; r < SIZE; r++) {
      var rowFull = true;
      for (c = 0; c < SIZE; c++) if (!S.board[idx(r, c)]) { rowFull = false; break; }
      if (rowFull) rows.push(r);
    }
    for (c = 0; c < SIZE; c++) {
      var colFull = true;
      for (r = 0; r < SIZE; r++) if (!S.board[idx(r, c)]) { colFull = false; break; }
      if (colFull) cols.push(c);
    }
    var set = {};
    for (var i = 0; i < rows.length; i++) for (c = 0; c < SIZE; c++) set[idx(rows[i], c)] = true;
    for (i = 0; i < cols.length; i++) for (r = 0; r < SIZE; r++) set[idx(r, cols[i])] = true;
    var cells = Object.keys(set).map(Number);
    return { rows: rows, cols: cols, cells: cells };
  }

  // Points: 10 for one line, 30 for two at once, 60 for three, and so on.
  // A combo adds 10 per extra step for every line cleared.
  function scoreFor(lines, combo) {
    var base = 10 * lines * (lines + 1) / 2;
    var bonus = combo > 1 ? (combo - 1) * 10 * lines : 0;
    return { base: base, bonus: bonus, total: base + bonus };
  }

  function lineLabel(rows, cols) {
    var parts = [];
    if (rows) parts.push(rows === 1 ? "Row" : rows + " rows");
    if (cols) parts.push(cols === 1 ? "column" : cols + " columns");
    return parts.join(" + ");
  }

  function takeSnapshot() {
    return {
      board: S.board.slice(),
      tray: S.tray.slice(),
      score: S.score,
      combo: S.combo,
      reshuffleUsed: S.reshuffleUsed
    };
  }

  // ── Moves ─────────────────────────────────────────────────────────────────
  function setScore(points, reason) {
    S.score += points;
    if (S.score > S.best) {
      S.best = S.score;
      S.newBest = true;
      save();
    }
    ui.onScore(reason);
  }

  function placeAt(trayIndex, row, col) {
    if (S.paused || S.over || S.clearing) return { ok: false, why: "busy" };
    var shape = S.tray[trayIndex];
    if (!shape) return { ok: false, why: "empty" };
    if (!canPlace(shape, row, col)) return { ok: false, why: "nofit" };

    S.snapshot = takeSnapshot();
    var placed = [];
    for (var i = 0; i < shape.cells.length; i++) {
      var k = idx(row + shape.cells[i][0], col + shape.cells[i][1]);
      S.board[k] = shape.color;
      placed.push(k);
    }
    S.tray[trayIndex] = null;
    S.selected = null;

    var lines = fullLines();
    var n = lines.rows.length + lines.cols.length;

    if (n > 0) {
      S.combo += 1;
      var pts = scoreFor(n, S.combo);
      S.undoCharges = Math.min(UNDO_MAX, S.undoCharges + 1);
      S.clearing = true;
      var info = {
        cells: lines.cells,
        rows: lines.rows,
        cols: lines.cols,
        n: n,
        combo: S.combo,
        base: pts.base,
        bonus: pts.bonus,
        total: pts.total,
        label: lineLabel(lines.rows.length, lines.cols.length)
      };
      setScore(pts.total, info);
      ui.onBoard(placed, shape.color);
      ui.onTray();
      ui.onClear(info, function () { finishClear(lines.cells); });
      return { ok: true, cleared: true };
    }

    S.combo = 0;
    ui.onBoard(placed, shape.color);
    ui.onTray();
    afterMove();
    return { ok: true, cleared: false };
  }

  function finishClear(cells) {
    for (var i = 0; i < cells.length; i++) S.board[cells[i]] = null;
    S.clearing = false;
    ui.onBoard();
    afterMove();
  }

  function afterMove() {
    if (S.over) return;
    var empty = true;
    for (var i = 0; i < S.tray.length; i++) if (S.tray[i]) { empty = false; break; }
    if (empty) {
      refillTray();
      ui.onTray();
      ui.onTip("Three new blocks are in the tray.");
    }
    if (trayHasFit() !== -1) return;

    // No block in the tray fits. Try one reshuffle, then end the game.
    if (!S.reshuffleUsed) {
      var slots = [];
      for (var j = 0; j < S.tray.length; j++) if (S.tray[j]) slots.push(j);
      if (slots.length && anyShapeFits()) {
        S.reshuffleUsed = true;
        refillSlots(slots);
        ui.onTray();
        ui.onTip("No move — the tray reshuffled once.");
        return;
      }
    }
    endGame();
  }

  function endGame() {
    if (S.over) return;
    S.over = true;
    S.selected = null;
    ui.onTip("No move left.");
    save();
    ui.onGameOver({ score: S.score, best: S.best, newBest: S.newBest });
  }

  function undo() {
    if (S.paused || S.over || S.clearing || !S.snapshot || S.undoCharges <= 0) return false;
    var snap = S.snapshot;
    S.board = snap.board;
    S.tray = snap.tray;
    S.score = snap.score;
    S.combo = snap.combo;
    S.reshuffleUsed = snap.reshuffleUsed;
    S.snapshot = null;
    S.selected = null;
    S.undoCharges -= 1;
    ui.onBoard();
    ui.onTray();
    ui.onScore("undo");
    ui.onTip("Move taken back.");
    return true;
  }

  function newGame() {
    S.board = new Array(SIZE * SIZE).fill(null);
    S.score = 0;
    S.combo = 0;
    S.undoCharges = 1;
    S.snapshot = null;
    S.reshuffleUsed = false;
    S.selected = null;
    S.paused = false;
    S.clearing = false;
    S.over = false;
    S.newBest = false;
    refillTray();
    ui.onBoard();
    ui.onTray();
    ui.onScore("new");
    ui.onTip("Drag a block onto the grid.");
  }

  window.BP = {
    SIZE: SIZE,
    SHAPES: SHAPES,
    UNDO_MAX: UNDO_MAX,
    S: S,
    ui: ui,
    idx: idx,
    canPlace: canPlace,
    fitsAnywhere: fitsAnywhere,
    trayIndexAt: trayIndexAt,
    placeAt: placeAt,
    undo: undo,
    newGame: newGame,
    save: save,
    endGame: endGame,
    // Test helpers.
    _fullLines: fullLines,
    _afterMove: afterMove,
    _refillTray: refillTray,
    _trayHasFit: trayHasFit
  };
})();
