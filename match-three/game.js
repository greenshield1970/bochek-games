/* Match Three core: 8x8 swap-and-match board, cascades, level goals, stars and save.
   No DOM and no timers, so the same file runs in the page and in Node tests.
   Saves in localStorage under "matchThreeSave_v1": the board, level, moves left, score,
   goal tally, status, stars and best score per level, levels unlocked, and the sound setting. */
(function (global) {
  "use strict";

  var SAVE_KEY = "matchThreeSave_v1";
  var SIZE = 8;
  var CELLS = SIZE * SIZE;
  var TYPES = ["sun", "drop", "leaf", "berry", "bloom", "gem"];
  var BONUS4 = 40;   // a line of 4 pays a bonus
  var BONUS5 = 100;  // a line of 5 or more pays a bigger bonus
  var CHAIN_MAX = 5; // chain multiplier stops at x5

  /* Small goals, each in a limited number of moves.
     kind "score": reach n points. kind "collect": clear n tiles of one type. */
  var LEVELS = [
    { name: "First Steps", moves: 15, goals: [{ kind: "score", n: 300 }] },
    { name: "Sunny Side", moves: 14, goals: [{ kind: "collect", tile: "sun", n: 14 }] },
    { name: "Blue Streak", moves: 14, goals: [{ kind: "collect", tile: "drop", n: 14 }] },
    { name: "Double Up", moves: 15, goals: [{ kind: "score", n: 900 }] },
    { name: "Garden Row", moves: 16, goals: [{ kind: "collect", tile: "leaf", n: 12 }, { kind: "collect", tile: "sun", n: 12 }] },
    { name: "Berry Picking", moves: 16, goals: [{ kind: "collect", tile: "berry", n: 16 }] },
    { name: "Puddle Hop", moves: 18, goals: [{ kind: "collect", tile: "drop", n: 15 }, { kind: "collect", tile: "leaf", n: 15 }] },
    { name: "Bloom and Gem", moves: 17, goals: [{ kind: "collect", tile: "bloom", n: 14 }, { kind: "collect", tile: "gem", n: 14 }] },
    { name: "Big Score", moves: 18, goals: [{ kind: "score", n: 1800 }] },
    { name: "Full Basket", moves: 24, goals: [{ kind: "collect", tile: "sun", n: 15 }, { kind: "collect", tile: "drop", n: 15 }, { kind: "collect", tile: "leaf", n: 15 }] },
    { name: "Gem Hunter", moves: 18, goals: [{ kind: "collect", tile: "gem", n: 14 }, { kind: "collect", tile: "bloom", n: 14 }] },
    { name: "Grand Finale", moves: 26, goals: [{ kind: "score", n: 2600 }, { kind: "collect", tile: "berry", n: 16 }] }
  ];

  var rand = Math.random;
  var state = null;

  function setRandom(fn) { rand = typeof fn === "function" ? fn : Math.random; }

  function ri(n) {
    var v = Math.floor(rand() * n);
    if (v >= n) v = n - 1;
    if (v < 0) v = 0;
    return v;
  }

  function clampInt(v, lo, hi) {
    v = Math.floor(Number(v) || 0);
    if (v < lo) v = lo;
    if (v > hi) v = hi;
    return v;
  }

  function idx(r, c) { return r * SIZE + c; }
  function rowOf(i) { return Math.floor(i / SIZE); }
  function colOf(i) { return i % SIZE; }
  function isType(t) { return TYPES.indexOf(t) !== -1; }
  function copyGrid(g) { return g.slice(); }

  function zeros() {
    var a = [], i;
    for (i = 0; i < LEVELS.length; i++) a.push(0);
    return a;
  }

  function emptyTally() {
    var t = {}, i;
    for (i = 0; i < TYPES.length; i++) t[TYPES[i]] = 0;
    return t;
  }

  /* ---------- Board helpers ---------- */

  /* All lines of 3 or more on the grid. Each group is { cells, type, len }. */
  function findMatches(grid) {
    var groups = [], r, c, k, t, end;
    for (r = 0; r < SIZE; r++) {
      c = 0;
      while (c < SIZE) {
        t = grid[idx(r, c)];
        if (t === null) { c++; continue; }
        end = c + 1;
        while (end < SIZE && grid[idx(r, end)] === t) end++;
        if (end - c >= 3) {
          var cells = [];
          for (k = c; k < end; k++) cells.push(idx(r, k));
          groups.push({ cells: cells, type: t, len: cells.length });
        }
        c = end;
      }
    }
    for (c = 0; c < SIZE; c++) {
      r = 0;
      while (r < SIZE) {
        t = grid[idx(r, c)];
        if (t === null) { r++; continue; }
        end = r + 1;
        while (end < SIZE && grid[idx(end, c)] === t) end++;
        if (end - r >= 3) {
          var cells2 = [];
          for (k = r; k < end; k++) cells2.push(idx(k, c));
          groups.push({ cells: cells2, type: t, len: cells2.length });
        }
        r = end;
      }
    }
    return groups;
  }

  /* First swap of two neighbours that makes a line, or null when no swap scores. */
  function findValidMove(grid) {
    var g, r, c, a, b, tmp;
    for (r = 0; r < SIZE; r++) {
      for (c = 0; c < SIZE; c++) {
        a = idx(r, c);
        if (c + 1 < SIZE) {
          b = idx(r, c + 1);
          g = grid.slice();
          tmp = g[a]; g[a] = g[b]; g[b] = tmp;
          if (findMatches(g).length) return { a: a, b: b };
        }
        if (r + 1 < SIZE) {
          b = idx(r + 1, c);
          g = grid.slice();
          tmp = g[a]; g[a] = g[b]; g[b] = tmp;
          if (findMatches(g).length) return { a: a, b: b };
        }
      }
    }
    return null;
  }

  /* A full board with no ready lines and at least one scoring swap. */
  function newBoard() {
    var grid, r, c, attempt, t, choices, k, bad, e;
    for (attempt = 0; attempt < 300; attempt++) {
      grid = new Array(CELLS);
      for (r = 0; r < SIZE; r++) {
        for (c = 0; c < SIZE; c++) {
          choices = [];
          for (k = 0; k < TYPES.length; k++) {
            t = TYPES[k];
            bad = false;
            if (c >= 2 && grid[idx(r, c - 1)] === t && grid[idx(r, c - 2)] === t) bad = true;
            if (r >= 2 && grid[idx(r - 1, c)] === t && grid[idx(r - 2, c)] === t) bad = true;
            if (!bad) choices.push(t);
          }
          grid[idx(r, c)] = choices[ri(choices.length)];
        }
      }
      if (findValidMove(grid)) return grid;
    }
    return grid;
  }

  /* ---------- Goals and levels ---------- */

  function level() { return LEVELS[state.levelIndex]; }

  /* Progress for every goal of the current level: { kind, tile, n, got, raw, done }. */
  function goalList() {
    var out = [], i, g, got, lv;
    if (!state) return out;
    lv = LEVELS[state.levelIndex];
    for (i = 0; i < lv.goals.length; i++) {
      g = lv.goals[i];
      got = g.kind === "score" ? state.score : (state.tally[g.tile] || 0);
      out.push({ kind: g.kind, tile: g.tile || null, n: g.n, got: Math.min(got, g.n), raw: got, done: got >= g.n });
    }
    return out;
  }

  function goalsDone() {
    var list = goalList(), i;
    for (i = 0; i < list.length; i++) if (!list[i].done) return false;
    return true;
  }

  /* ---------- Save and load ---------- */

  function save() {
    if (!state) return;
    try {
      global.localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 1,
        grid: state.grid,
        levelIndex: state.levelIndex,
        moves: state.moves,
        score: state.score,
        tally: state.tally,
        status: state.status,
        stars: state.stars,
        best: state.best,
        unlocked: state.unlocked,
        sound: state.sound
      }));
    } catch (e) { /* private mode or full storage: the game still plays */ }
  }

  function load() {
    var raw = null, stars = zeros(), best = zeros(), unlocked = 1, i, sound = true;
    try { raw = JSON.parse(global.localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { raw = null; }
    if (raw && typeof raw === "object") {
      if (raw.sound === false) sound = false;
      if (Array.isArray(raw.stars)) {
        for (i = 0; i < LEVELS.length && i < raw.stars.length; i++) stars[i] = clampInt(raw.stars[i], 0, 3);
      }
      if (Array.isArray(raw.best)) {
        for (i = 0; i < LEVELS.length && i < raw.best.length; i++) best[i] = clampInt(raw.best[i], 0, 99999999);
      }
      unlocked = clampInt(raw.unlocked, 1, LEVELS.length);
    }

    var ok = !!(raw && typeof raw === "object" &&
      Array.isArray(raw.grid) && raw.grid.length === CELLS &&
      typeof raw.levelIndex === "number" && raw.levelIndex >= 0 && raw.levelIndex < LEVELS.length);
    if (ok) {
      ok = raw.status === "playing" || raw.status === "won" || raw.status === "lost";
    }
    if (ok) {
      for (i = 0; i < CELLS; i++) if (!isType(raw.grid[i])) { ok = false; break; }
    }
    if (ok) {
      var li = Math.floor(raw.levelIndex);
      if (li < 0 || li >= LEVELS.length || li >= unlocked) ok = false;
    }

    if (ok) {
      var tally = emptyTally();
      if (raw.tally && typeof raw.tally === "object") {
        for (i = 0; i < TYPES.length; i++) tally[TYPES[i]] = clampInt(raw.tally[TYPES[i]], 0, 9999);
      }
      state = {
        grid: raw.grid.slice(),
        levelIndex: Math.floor(raw.levelIndex),
        moves: clampInt(raw.moves, 0, 999),
        score: clampInt(raw.score, 0, 99999999),
        tally: tally,
        status: raw.status,
        stars: stars,
        best: best,
        unlocked: unlocked,
        sound: sound
      };
      return state;
    }

    // No usable save: start a fresh level and keep the stars, best scores and sound setting.
    state = {
      grid: newBoard(),
      levelIndex: 0,
      moves: LEVELS[0].moves,
      score: 0,
      tally: emptyTally(),
      status: "playing",
      stars: stars,
      best: best,
      unlocked: Math.max(1, unlocked),
      sound: sound
    };
    save();
    return state;
  }

  /* Start a level that is already unlocked. Anything else is clamped to level 1. */
  function startLevel(i) {
    var keep = state ? { stars: state.stars, best: state.best, unlocked: state.unlocked, sound: state.sound }
                     : { stars: zeros(), best: zeros(), unlocked: 1, sound: true };
    var n = clampInt(i, 0, LEVELS.length - 1);
    if (n >= keep.unlocked) n = clampInt(keep.unlocked - 1, 0, LEVELS.length - 1);
    state = {
      grid: newBoard(),
      levelIndex: n,
      moves: LEVELS[n].moves,
      score: 0,
      tally: emptyTally(),
      status: "playing",
      stars: keep.stars,
      best: keep.best,
      unlocked: keep.unlocked,
      sound: keep.sound
    };
    save();
    return state;
  }

  function restartLevel() { return startLevel(state ? state.levelIndex : 0); }

  function nextLevel() {
    var cur = state ? state.levelIndex : 0;
    var nxt = cur + 1;
    if (nxt < LEVELS.length && nxt < state.unlocked) return startLevel(nxt);
    return startLevel(cur);
  }

  /* ---------- Play ---------- */

  /* Swap two neighbours. A swap that makes no line does nothing and returns { ok: false }.
     A scoring swap clears lines, drops tiles in, refills from the top and repeats for chains.
     Returns the steps for the screen to animate, plus the final score, moves and status. */
  function trySwap(a, b) {
    if (!state) return { ok: false, reason: "nostate" };
    if (state.status !== "playing") return { ok: false, reason: "over" };
    if (typeof a !== "number" || typeof b !== "number" || a < 0 || b < 0 || a >= CELLS || b >= CELLS || a === b) {
      return { ok: false, reason: "bad" };
    }
    if (Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b)) !== 1) return { ok: false, reason: "far" };

    var grid = copyGrid(state.grid), tmp = grid[a];
    grid[a] = grid[b]; grid[b] = tmp;
    if (!findMatches(grid).length) return { ok: false, reason: "nomatch" };

    state.moves = Math.max(0, state.moves - 1);

    var steps = [], chain = 0, gainedTotal = 0, clearedTotal = 0, bonusTotal = 0;
    var r, c, i, k;

    while (true) {
      var groups = findMatches(grid);
      if (!groups.length) break;
      chain++;
      var mark = {}, cells = [], bonus = 0;
      for (i = 0; i < groups.length; i++) {
        var gr = groups[i];
        if (gr.len === 4) bonus += BONUS4;
        else if (gr.len >= 5) bonus += BONUS5;
        for (k = 0; k < gr.cells.length; k++) {
          if (!mark[gr.cells[k]]) { mark[gr.cells[k]] = true; cells.push(gr.cells[k]); }
        }
      }
      cells.sort(function (x, y) { return x - y; });

      var stepGain = cells.length * 10 * Math.min(chain, CHAIN_MAX) + bonus;
      var gridBefore = copyGrid(grid);
      for (i = 0; i < cells.length; i++) {
        var t = grid[cells[i]];
        state.tally[t] = (state.tally[t] || 0) + 1;
        grid[cells[i]] = null;
      }

      // Tiles fall down; new tiles drop in from above the board.
      var fall = [];
      for (c = 0; c < SIZE; c++) {
        var write = SIZE - 1;
        for (r = SIZE - 1; r >= 0; r--) {
          if (grid[idx(r, c)] !== null) {
            if (write !== r) {
              grid[idx(write, c)] = grid[idx(r, c)];
              grid[idx(r, c)] = null;
              fall.push({ to: idx(write, c), from: r });
            }
            write--;
          }
        }
        for (r = write; r >= 0; r--) {
          grid[idx(r, c)] = TYPES[ri(TYPES.length)];
          fall.push({ to: idx(r, c), from: r - (write + 1) });
        }
      }

      state.score += stepGain;
      gainedTotal += stepGain;
      bonusTotal += bonus;
      clearedTotal += cells.length;
      steps.push({
        chain: chain, cleared: cells, groups: groups, bonus: bonus, gained: stepGain,
        gridBefore: gridBefore, gridAfter: copyGrid(grid), fall: fall
      });
    }

    state.grid = grid;

    // If no swap can score on the new board, mix it again so the level can always go on.
    var shuffled = false;
    if (!findValidMove(state.grid)) {
      state.grid = newBoard();
      shuffled = true;
    }

    var status = "playing", starsEarned = 0, unlockedNew = false, newBest = false;
    if (goalsDone()) {
      status = "won";
      var lv = level();
      starsEarned = state.moves >= Math.ceil(lv.moves * 0.4) ? 3 : (state.moves >= Math.ceil(lv.moves * 0.15) ? 2 : 1);
      if (starsEarned > state.stars[state.levelIndex]) state.stars[state.levelIndex] = starsEarned;
      if (state.score > state.best[state.levelIndex]) { state.best[state.levelIndex] = state.score; newBest = true; }
      if (state.levelIndex + 2 > state.unlocked) {
        state.unlocked = Math.min(LEVELS.length, state.levelIndex + 2);
        unlockedNew = true;
      }
    } else if (state.moves <= 0) {
      status = "lost";
      if (state.score > state.best[state.levelIndex]) { state.best[state.levelIndex] = state.score; newBest = true; }
    }
    state.status = status;
    save();

    return {
      ok: true, a: a, b: b, steps: steps, chain: chain, cleared: clearedTotal,
      gained: gainedTotal, bonus: bonusTotal, score: state.score, moves: state.moves,
      status: status, stars: starsEarned, unlockedNew: unlockedNew, newBest: newBest,
      autoShuffled: shuffled && status === "playing", goals: goalList(), grid: state.grid.slice()
    };
  }

  function setSound(on) {
    if (!state) return;
    state.sound = !!on;
    save();
  }

  /* One scoring move that helps the current goals most (used by tests and for a quick check). */
  function bestMove() {
    if (!state || state.status !== "playing") return null;
    var need = {}, i, g, list = goalList();
    for (i = 0; i < list.length; i++) {
      g = list[i];
      if (g.kind === "collect" && !g.done) need[g.tile] = g.n - g.raw;
    }
    var best = null, bestVal = -1, r, c, a, b, g2, tmp, groups, val, k, j, seen, t, len;
    for (r = 0; r < SIZE; r++) {
      for (c = 0; c < SIZE; c++) {
        a = idx(r, c);
        for (k = 0; k < 2; k++) {
          if (k === 0 && c + 1 >= SIZE) continue;
          if (k === 1 && r + 1 >= SIZE) continue;
          b = k === 0 ? idx(r, c + 1) : idx(r + 1, c);
          g2 = state.grid.slice();
          tmp = g2[a]; g2[a] = g2[b]; g2[b] = tmp;
          groups = findMatches(g2);
          if (!groups.length) continue;
          seen = {};
          val = 0;
          for (i = 0; i < groups.length; i++) {
            len = groups[i].len;
            if (len === 4) val += BONUS4;
            else if (len >= 5) val += BONUS5;
            for (j = 0; j < len; j++) {
              if (seen[groups[i].cells[j]]) continue;
              seen[groups[i].cells[j]] = true;
              val += 10;
              t = groups[i].type;
              if (need[t] > 0) val += 30;
            }
          }
          if (val > bestVal) { bestVal = val; best = { a: a, b: b }; }
        }
      }
    }
    return best;
  }

  var MatchThreeCore = {
    SAVE_KEY: SAVE_KEY,
    SIZE: SIZE,
    CELLS: CELLS,
    TYPES: TYPES,
    LEVELS: LEVELS,
    state: function () { return state; },
    level: function () { return state ? LEVELS[state.levelIndex] : LEVELS[0]; },
    load: load,
    save: save,
    startLevel: startLevel,
    restartLevel: restartLevel,
    nextLevel: nextLevel,
    trySwap: trySwap,
    bestMove: bestMove,
    goalList: goalList,
    goalsDone: goalsDone,
    findMatches: findMatches,
    findValidMove: findValidMove,
    setSound: setSound,
    setRandom: setRandom
  };

  global.MatchThreeCore = MatchThreeCore;
  if (typeof module !== "undefined" && module.exports) module.exports = MatchThreeCore;
})(typeof window !== "undefined" ? window : globalThis);
