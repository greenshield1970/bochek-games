/* 2048 core rules. No DOM and no timers, so the same file runs in the page and in Node tests.
   Saves in localStorage under "game2048Save_v1": board tile values, score, best score and the sound setting.
   The game keeps going after the 2048 tile appears, so a player can chase a higher score. */
(function (global) {
  "use strict";

  var SIZE = 4;
  var SAVE_KEY = "game2048Save_v1";
  var rand = Math.random;
  var state = null;
  var undoSnap = null; // one step back

  function setRandom(fn) { rand = typeof fn === "function" ? fn : Math.random; }

  function emptyBoard() {
    var board = [], r;
    for (r = 0; r < SIZE; r++) board.push([null, null, null, null]);
    return board;
  }

  function cloneBoard(board) {
    var out = [], r, c;
    for (r = 0; r < SIZE; r++) {
      out.push([]);
      for (c = 0; c < SIZE; c++) {
        var t = board[r][c];
        out[r].push(t ? { id: t.id, v: t.v } : null);
      }
    }
    return out;
  }

  function boardValues(board) {
    var out = [], r, c;
    for (r = 0; r < SIZE; r++) {
      out.push([]);
      for (c = 0; c < SIZE; c++) out[r].push(board[r][c] ? board[r][c].v : 0);
    }
    return out;
  }

  function isTileValue(v) {
    return typeof v === "number" && v >= 2 && v <= 1048576 && Math.floor(v) === v && (v & (v - 1)) === 0;
  }

  function anyTile(board) {
    var r, c;
    for (r = 0; r < SIZE; r++) for (c = 0; c < SIZE; c++) if (board[r][c]) return true;
    return false;
  }

  /* True when at least one slide or merge is possible. */
  function canMove(board) {
    var r, c, t;
    for (r = 0; r < SIZE; r++) {
      for (c = 0; c < SIZE; c++) {
        t = board[r][c];
        if (!t) return true;
        if (c + 1 < SIZE && board[r][c + 1] && board[r][c + 1].v === t.v) return true;
        if (r + 1 < SIZE && board[r + 1][c] && board[r + 1][c].v === t.v) return true;
      }
    }
    return false;
  }

  function save() {
    if (!state) return;
    try {
      global.localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 1,
        board: boardValues(state.board),
        score: state.score,
        best: state.best,
        sound: state.sound
      }));
    } catch (e) { /* private mode or full storage: the game still plays */ }
  }

  /* Put one new tile (a 2 most times, a 4 now and then) on a random empty cell. */
  function addTile() {
    var spots = [], r, c, k, v, tile;
    for (r = 0; r < SIZE; r++) for (c = 0; c < SIZE; c++) if (!state.board[r][c]) spots.push([r, c]);
    if (!spots.length) return null;
    k = Math.floor(rand() * spots.length);
    if (k >= spots.length) k = spots.length - 1;
    if (k < 0) k = 0;
    v = rand() < 0.9 ? 2 : 4;
    tile = { id: state.nextId++, v: v };
    state.board[spots[k][0]][spots[k][1]] = tile;
    return { id: tile.id, v: v, r: spots[k][0], c: spots[k][1] };
  }

  function fromSave(raw) {
    if (!raw || typeof raw !== "object") return null;
    var grid = raw.board, r, c, v, board = emptyBoard(), id = 1, reached = false;
    if (!Array.isArray(grid) || grid.length !== SIZE) return null;
    for (r = 0; r < SIZE; r++) {
      if (!Array.isArray(grid[r]) || grid[r].length !== SIZE) return null;
      for (c = 0; c < SIZE; c++) {
        v = grid[r][c];
        if (v === 0 || v === null || typeof v === "undefined") continue;
        if (!isTileValue(v)) return null;
        board[r][c] = { id: id++, v: v };
        if (v >= 2048) reached = true;
      }
    }
    if (!anyTile(board)) return null;
    var score = Math.max(0, Math.floor(Number(raw.score) || 0));
    var best = Math.max(score, Math.floor(Number(raw.best) || 0));
    return {
      board: board,
      score: score,
      best: best,
      sound: raw.sound !== false,
      over: !canMove(board),
      reached2048: reached,
      nextId: id
    };
  }

  function load() {
    undoSnap = null;
    var raw = null, st = null;
    try { raw = JSON.parse(global.localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { raw = null; }
    st = fromSave(raw);
    if (st) {
      state = st;
      return state;
    }
    // No usable save: start a fresh game. Keep a saved best score and sound setting if they are there.
    state = {
      board: emptyBoard(),
      score: 0,
      best: raw && typeof raw === "object" ? Math.max(0, Math.floor(Number(raw.best) || 0)) : 0,
      sound: !(raw && raw.sound === false),
      over: false,
      reached2048: false,
      nextId: 1
    };
    addTile();
    addTile();
    return state;
  }

  function newGame() {
    state.board = emptyBoard();
    state.score = 0;
    state.over = false;
    state.reached2048 = false;
    undoSnap = null;
    addTile();
    addTile();
    save();
    return state;
  }

  /* Cell coordinates of one row or column, ordered from the edge the tiles slide toward. */
  function lineCoords(dir, index) {
    var out = [], i;
    if (dir === "left") for (i = 0; i < SIZE; i++) out.push([index, i]);
    else if (dir === "right") for (i = SIZE - 1; i >= 0; i--) out.push([index, i]);
    else if (dir === "up") for (i = 0; i < SIZE; i++) out.push([i, index]);
    else for (i = SIZE - 1; i >= 0; i--) out.push([i, index]);
    return out;
  }

  function move(dir) {
    if (!state || state.over) return { moved: false };
    if (dir !== "left" && dir !== "right" && dir !== "up" && dir !== "down") return { moved: false };

    var next = emptyBoard();
    var moves = [], gained = 0, made2048 = false, moved = false;
    var index, k, m;

    for (index = 0; index < SIZE; index++) {
      var coords = lineCoords(dir, index);
      var entries = [], out = [];
      for (k = 0; k < SIZE; k++) {
        var t = state.board[coords[k][0]][coords[k][1]];
        if (t) entries.push({ tile: t, r: coords[k][0], c: coords[k][1] });
      }
      var target = 0, e = 0;
      while (e < entries.length) {
        var a = entries[e], b = entries[e + 1];
        var tr = coords[target][0], tc = coords[target][1];
        if (b && b.tile.v === a.tile.v) {
          // Two equal tiles merge. The lead tile (closer to the edge) stays and doubles; the other slides in and is absorbed.
          var nv = a.tile.v * 2;
          out.push({ id: a.tile.id, v: nv });
          moves.push({ id: a.tile.id, v: a.tile.v, fromR: a.r, fromC: a.c, toR: tr, toC: tc, merged: true, value: nv });
          moves.push({ id: b.tile.id, v: b.tile.v, fromR: b.r, fromC: b.c, toR: tr, toC: tc, absorbed: true });
          gained += nv;
          if (nv === 2048) made2048 = true;
          e += 2;
        } else {
          out.push({ id: a.tile.id, v: a.tile.v });
          moves.push({ id: a.tile.id, v: a.tile.v, fromR: a.r, fromC: a.c, toR: tr, toC: tc });
          e += 1;
        }
        target++;
      }
      for (k = 0; k < out.length; k++) next[coords[k][0]][coords[k][1]] = out[k];
    }

    for (k = 0; k < moves.length; k++) {
      m = moves[k];
      if (m.fromR !== m.toR || m.fromC !== m.toC || m.absorbed || m.merged) { moved = true; break; }
    }
    if (!moved) return { moved: false };

    var wasReached = state.reached2048;
    undoSnap = { board: cloneBoard(state.board), score: state.score, reached2048: state.reached2048, nextId: state.nextId };

    state.board = next;
    state.score += gained;
    state.reached2048 = state.reached2048 || made2048;
    var newBest = false;
    if (state.score > state.best) { state.best = state.score; newBest = true; }
    var spawn = addTile();
    state.over = !canMove(state.board);
    save();

    return {
      moved: true,
      dir: dir,
      gained: gained,
      moves: moves,
      spawn: spawn,
      over: state.over,
      wonNow: made2048 && !wasReached,
      newBest: newBest,
      score: state.score,
      best: state.best
    };
  }

  function undo() {
    if (!undoSnap) return false;
    state.board = undoSnap.board;
    state.score = undoSnap.score;
    state.reached2048 = undoSnap.reached2048;
    state.nextId = undoSnap.nextId;
    state.over = !canMove(state.board);
    undoSnap = null;
    save();
    return true;
  }

  function canUndo() { return !!undoSnap; }

  function setSound(on) {
    if (!state) return;
    state.sound = !!on;
    save();
  }

  var Core2048 = {
    SIZE: SIZE,
    SAVE_KEY: SAVE_KEY,
    state: function () { return state; },
    load: load,
    newGame: newGame,
    move: move,
    undo: undo,
    canUndo: canUndo,
    canMove: canMove,
    setSound: setSound,
    setRandom: setRandom,
    save: save,
    boardValues: boardValues
  };

  global.Core2048 = Core2048;
  if (typeof module !== "undefined" && module.exports) module.exports = Core2048;
})(typeof window !== "undefined" ? window : globalThis);
