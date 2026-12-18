/* Mahjong solitaire core: turtle layout, free-tile rule, matching, hints, shuffle, undo, timer and save.
   No DOM and no timers, so the same file runs in the page and in Node tests.
   Saves in localStorage under "mahjongSave_v1": the board, timer, moves, undo stack, stats (games won) and sound. */
(function (global) {
  "use strict";

  var SAVE_KEY = "mahjongSave_v1";
  var COLS = 12;
  var ROWS = 8;
  var rand = Math.random;
  var state = null;
  var lastOrder = null; // removal order of the last deal or shuffle, kept for tests only

  function setRandom(fn) { rand = typeof fn === "function" ? fn : Math.random; }

  function shuffleInPlace(list) {
    var i, j, tmp;
    for (i = list.length - 1; i > 0; i--) {
      j = Math.floor(rand() * (i + 1));
      if (j > i) j = i;
      if (j < 0) j = 0;
      tmp = list[i]; list[i] = list[j]; list[j] = tmp;
    }
    return list;
  }

  /* ---------- Layout: the turtle. 92 tiles on the base, 48 on the next layer, 4 on top = 144. ---------- */

  function buildLayout() {
    var cells = [], map = {}, y, x, z, i;
    function add(cx, cy, cz) {
      map[cx + "," + cy + "," + cz] = cells.length;
      cells.push({ x: cx, y: cy, z: cz });
    }
    // Layer 0: rounded-corner base, 12 wide on the middle rows and 10 wide on the top and bottom rows.
    for (y = 0; y < ROWS; y++) {
      var x0 = (y === 0 || y === ROWS - 1) ? 1 : 0;
      var x1 = (y === 0 || y === ROWS - 1) ? COLS - 2 : COLS - 1;
      for (x = x0; x <= x1; x++) add(x, y, 0);
    }
    // Layer 1: raised shell, 8 wide by 6 high.
    for (y = 1; y <= 6; y++) for (x = 2; x <= 9; x++) add(x, y, 1);
    // Layer 2: the top block, a 2 by 2 square in the middle of the shell.
    add(5, 3, 2); add(6, 3, 2); add(5, 4, 2); add(6, 4, 2);

    var left = [], right = [], above = [];
    for (i = 0; i < cells.length; i++) {
      var c = cells[i];
      left.push(typeof map[(c.x - 1) + "," + c.y + "," + c.z] === "number" ? map[(c.x - 1) + "," + c.y + "," + c.z] : -1);
      right.push(typeof map[(c.x + 1) + "," + c.y + "," + c.z] === "number" ? map[(c.x + 1) + "," + c.y + "," + c.z] : -1);
      var up = [];
      for (z = c.z + 1; z <= 2; z++) {
        var k = map[c.x + "," + c.y + "," + z];
        if (typeof k === "number") up.push(k);
      }
      above.push(up);
    }
    return { cells: cells, left: left, right: right, above: above };
  }

  var LAYOUT = buildLayout();
  var N = LAYOUT.cells.length; // 144

  /* ---------- Faces ---------- */

  // Suits: b = bubble (blue ring), r = reed (green stalk), l = lantern (red lantern), ranks 1 to 9.
  // Honors: wE wS wW wN = winds, dR dG dW = dragons (red, green, white).
  // Bonuses: F = flowers (any flower matches any flower), s1..s4 = seasons (any season matches any season).
  var SUITS = ["b", "r", "l"];
  var WINDS = ["wE", "wS", "wW", "wN"];
  var DRAGONS = ["dR", "dG", "dW"];
  var SEASONS = ["s1", "s2", "s3", "s4"];

  var VALID_FACE = (function () {
    var set = {}, i, n;
    for (i = 0; i < 3; i++) for (n = 1; n <= 9; n++) set[SUITS[i] + n] = true;
    for (i = 0; i < 4; i++) set[WINDS[i]] = true;
    for (i = 0; i < 3; i++) set[DRAGONS[i]] = true;
    set.F = true;
    for (i = 0; i < 4; i++) set[SEASONS[i]] = true;
    return set;
  })();

  function isFace(f) { return typeof f === "string" && VALID_FACE[f] === true; }

  /* Any flower matches any flower, any season matches any season, everything else matches its twin. */
  function matches(a, b) {
    if (!isFace(a) || !isFace(b)) return false;
    if (a === b) return true;
    if (a.charAt(0) === "s" && b.charAt(0) === "s") return true;
    return false;
  }

  /* 72 matching pairs for a full set: 4 copies of each of the 34 kinds, plus 4 flowers and 4 seasons. */
  function pairBag() {
    var pairs = [], i, n, k, seasons;
    for (i = 0; i < 3; i++) for (n = 1; n <= 9; n++) for (k = 0; k < 2; k++) pairs.push([SUITS[i] + n, SUITS[i] + n]);
    for (i = 0; i < 4; i++) for (k = 0; k < 2; k++) pairs.push([WINDS[i], WINDS[i]]);
    for (i = 0; i < 3; i++) for (k = 0; k < 2; k++) pairs.push([DRAGONS[i], DRAGONS[i]]);
    pairs.push(["F", "F"]); pairs.push(["F", "F"]);
    seasons = shuffleInPlace(SEASONS.slice());
    pairs.push([seasons[0], seasons[1]]);
    pairs.push([seasons[2], seasons[3]]);
    return pairs;
  }

  /* Pairs made from the faces still on the board, used by shuffle. */
  function pairBagFrom(faces) {
    var count = {}, list = [], seasons = [], pairs = [], i, f;
    for (i = 0; i < faces.length; i++) {
      f = faces[i];
      if (f === null) continue;
      if (f.charAt(0) === "s" && f !== "F" && f.length === 2) { seasons.push(f); continue; }
      count[f] = (count[f] || 0) + 1;
    }
    for (f in count) {
      if (!Object.prototype.hasOwnProperty.call(count, f)) continue;
      for (i = 0; i < Math.floor(count[f] / 2); i++) pairs.push([f, f]);
    }
    shuffleInPlace(seasons);
    for (i = 0; i + 1 < seasons.length; i += 2) pairs.push([seasons[i], seasons[i + 1]]);
    return pairs;
  }

  /* ---------- Rules ---------- */

  /* A tile is free when nothing sits on top of it and at least one side (left or right) is open.
     A tile with neighbours on both sides, or with a tile above it, is blocked. */
  function isFreeIn(present, i) {
    var L = LAYOUT, k;
    if (!present[i]) return false;
    if (L.left[i] !== -1 && present[L.left[i]] && L.right[i] !== -1 && present[L.right[i]]) return false;
    var up = L.above[i];
    for (k = 0; k < up.length; k++) if (present[up[k]]) return false;
    return true;
  }

  function isFree(i) {
    var L = LAYOUT, k;
    if (!state || state.slots[i] === null) return false;
    if (L.left[i] !== -1 && state.slots[L.left[i]] !== null && L.right[i] !== -1 && state.slots[L.right[i]] !== null) return false;
    var up = L.above[i];
    for (k = 0; k < up.length; k++) if (state.slots[up[k]] !== null) return false;
    return true;
  }

  function countLeft(slots) {
    var n = 0, i;
    for (i = 0; i < slots.length; i++) if (slots[i] !== null) n++;
    return n;
  }

  /* Fill the board by taking free pairs off the full layout, one pair at a time, and giving each pair its faces.
     Playing those pairs back in the same order always clears the board, so every deal and shuffle can be solved. */
  function assign(slots, pairs, filled) {
    var present = [], i, slotsOut = slots.slice(), remaining = 0;
    for (i = 0; i < N; i++) { present.push(filled ? true : slotsOut[i] !== null); if (present[i]) remaining++; }
    var bag = shuffleInPlace(pairs.slice());
    var order = [], next = 0;
    while (remaining > 0) {
      var free = [];
      for (i = 0; i < N; i++) if (present[i] && isFreeIn(present, i)) free.push(i);
      if (free.length < 2) return null;
      shuffleInPlace(free);
      var a = free[0], b = free[1];
      if (next >= bag.length) return null;
      slotsOut[a] = bag[next][0];
      slotsOut[b] = bag[next][1];
      next++;
      order.push([a, b]);
      present[a] = false;
      present[b] = false;
      remaining -= 2;
    }
    if (next !== bag.length) return null;
    return { slots: slotsOut, order: order };
  }

  function deal() {
    var attempt, res, empty = [], i;
    for (i = 0; i < N; i++) empty.push(null);
    for (attempt = 0; attempt < 600; attempt++) {
      res = assign(empty, pairBag(), true);
      if (res) { lastOrder = res.order; return res.slots; }
    }
    return null;
  }

  function reshuffle(slots) {
    var attempt, res;
    var pairs = pairBagFrom(slots);
    for (attempt = 0; attempt < 600; attempt++) {
      res = assign(slots, pairs, false);
      if (res) { lastOrder = res.order; return res.slots; }
    }
    return null;
  }

  /* ---------- Save and load ---------- */

  function save() {
    if (!state) return;
    try {
      global.localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 1,
        slots: state.slots,
        selected: state.selected,
        moves: state.moves,
        elapsed: state.elapsed,
        started: state.started,
        shuffles: state.shuffles,
        won: state.won,
        undo: state.undo,
        stats: state.stats,
        sound: state.sound
      }));
    } catch (e) { /* private mode or full storage: the game still plays */ }
  }

  function freshStats(raw) {
    var st = raw && typeof raw === "object" ? raw : {};
    return {
      won: Math.max(0, Math.floor(Number(st.won) || 0)),
      bestTime: Math.max(0, Math.floor(Number(st.bestTime) || 0)),
      bestMoves: Math.max(0, Math.floor(Number(st.bestMoves) || 0))
    };
  }

  function load() {
    var raw = null;
    try { raw = JSON.parse(global.localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { raw = null; }
    var stats = freshStats(raw && raw.stats);
    var sound = !(raw && raw.sound === false);
    var ok = false, slots = null, i;

    if (raw && typeof raw === "object" && Array.isArray(raw.slots) && raw.slots.length === N) {
      ok = true;
      slots = [];
      for (i = 0; i < N; i++) {
        var f = raw.slots[i];
        if (f === null) { slots.push(null); continue; }
        if (!isFace(f)) { ok = false; break; }
        slots.push(f);
      }
    }

    state = {
      slots: slots,
      selected: null,
      moves: Math.max(0, Math.floor(Number(raw && raw.moves) || 0)),
      elapsed: Math.max(0, Math.floor(Number(raw && raw.elapsed) || 0)),
      started: !!(raw && raw.started),
      shuffles: Math.max(0, Math.floor(Number(raw && raw.shuffles) || 0)),
      won: !!(raw && raw.won),
      undo: [],
      stats: stats,
      sound: sound
    };

    if (ok && countLeft(slots) > 0) {
      // Restore a valid undo stack and selection only when they fit the saved board.
      var sel = raw.selected;
      if (typeof sel === "number" && sel >= 0 && sel < N && slots[sel] !== null) state.selected = sel;
      if (Array.isArray(raw.undo)) {
        for (i = 0; i < raw.undo.length; i++) {
          var u = raw.undo[i];
          if (!Array.isArray(u) || u.length !== 4) continue;
          if (typeof u[0] !== "number" || typeof u[2] !== "number" || u[0] < 0 || u[2] < 0 || u[0] >= N || u[2] >= N || u[0] === u[2]) continue;
          if (slots[u[0]] !== null || slots[u[2]] !== null) continue;
          if (!isFace(u[1]) || !isFace(u[3]) || !matches(u[1], u[3])) continue;
          state.undo.push([u[0], u[1], u[2], u[3]]);
        }
      }
      // A cleared board saved before the win sheet would have been handled here; a stuck "won" flag is cleared.
      state.won = false;
      if (countLeft(slots) === 0) state.started = false;
      return state;
    }

    // No usable save: start a fresh game and keep stats and the sound setting.
    return newGame();
  }

  function newGame() {
    var keepStats = state ? state.stats : { won: 0, bestTime: 0, bestMoves: 0 };
    var keepSound = state ? state.sound : true;
    var slots = deal();
    if (!slots) {
      // Should not happen: fall back to a plain sorted board.
      slots = [];
      for (var k = 0; k < N; k++) slots.push(null);
    }
    state = {
      slots: slots,
      selected: null,
      moves: 0,
      elapsed: 0,
      started: false,
      shuffles: 0,
      won: false,
      undo: [],
      stats: keepStats,
      sound: keepSound
    };
    save();
    return state;
  }

  /* ---------- Play ---------- */

  function tap(i) {
    if (!state || state.won) return { type: "none" };
    if (typeof i !== "number" || i < 0 || i >= N) return { type: "none" };
    if (state.slots[i] === null) return { type: "none" };
    if (!isFree(i)) return { type: "blocked", i: i };

    var sel = state.selected;
    if (sel === null || state.slots[sel] === null) {
      state.selected = i;
      state.started = true;
      save();
      return { type: "select", i: i };
    }
    if (sel === i) {
      state.selected = null;
      save();
      return { type: "deselect", i: i };
    }
    if (matches(state.slots[sel], state.slots[i])) {
      var a = sel, b = i;
      var fa = state.slots[a], fb = state.slots[b];
      state.undo.push([a, fa, b, fb]);
      state.slots[a] = null;
      state.slots[b] = null;
      state.selected = null;
      state.moves += 1;
      var left = countLeft(state.slots);
      if (left === 0) {
        state.won = true;
        state.started = false;
        state.undo = [];
        var st = state.stats;
        st.won += 1;
        if (!st.bestTime || state.elapsed < st.bestTime) st.bestTime = state.elapsed;
        if (!st.bestMoves || state.moves < st.bestMoves) st.bestMoves = state.moves;
      }
      save();
      return { type: "match", a: a, b: b, face: fa, won: state.won, remaining: left };
    }
    state.selected = i;
    save();
    return { type: "nomatch", a: sel, b: i };
  }

  function undo() {
    if (!state || !state.undo.length || state.won) return null;
    var u = state.undo.pop();
    state.slots[u[0]] = u[1];
    state.slots[u[2]] = u[3];
    state.selected = null;
    state.moves = Math.max(0, state.moves - 1);
    save();
    return { a: u[0], b: u[2], faceA: u[1], faceB: u[3] };
  }

  /* Two free tiles that match, or null when none is free to take right now. */
  function hint() {
    if (!state || state.won) return null;
    var free = [], i, j;
    for (i = 0; i < N; i++) if (isFree(i)) free.push(i);
    for (i = 0; i < free.length; i++) {
      for (j = i + 1; j < free.length; j++) {
        if (matches(state.slots[free[i]], state.slots[free[j]])) return [free[i], free[j]];
      }
    }
    return null;
  }

  /* Shuffle the remaining tiles into a new, still solvable, order. */
  function shuffleBoard() {
    if (!state || state.won || countLeft(state.slots) === 0) return false;
    var next = reshuffle(state.slots);
    if (!next) return false;
    state.slots = next;
    state.selected = null;
    state.undo = [];
    state.shuffles += 1;
    save();
    return true;
  }

  function tick(seconds) {
    if (!state || !state.started || state.won) return;
    state.elapsed += seconds;
    save();
  }

  function setSound(on) {
    if (!state) return;
    state.sound = !!on;
    save();
  }

  function faceList() {
    var out = [], i, n, k;
    for (i = 0; i < 3; i++) for (n = 1; n <= 9; n++) for (k = 0; k < 4; k++) out.push(SUITS[i] + n);
    for (i = 0; i < 4; i++) for (k = 0; k < 4; k++) out.push(WINDS[i]);
    for (i = 0; i < 3; i++) for (k = 0; k < 4; k++) out.push(DRAGONS[i]);
    for (k = 0; k < 4; k++) out.push("F");
    for (i = 0; i < 4; i++) out.push(SEASONS[i]);
    return out;
  }

  var MahjongCore = {
    SAVE_KEY: SAVE_KEY,
    N: N,
    COLS: COLS,
    ROWS: ROWS,
    layout: LAYOUT,
    faces: faceList(),
    isFace: isFace,
    matches: matches,
    state: function () { return state; },
    load: load,
    newGame: newGame,
    save: save,
    tap: tap,
    undo: undo,
    hint: hint,
    shuffle: shuffleBoard,
    tick: tick,
    isFree: isFree,
    remaining: function () { return state ? countLeft(state.slots) : 0; },
    setSound: setSound,
    setRandom: setRandom,
    _lastOrder: function () { return lastOrder; }
  };

  global.MahjongCore = MahjongCore;
  if (typeof module !== "undefined" && module.exports) module.exports = MahjongCore;
})(typeof window !== "undefined" ? window : globalThis);
