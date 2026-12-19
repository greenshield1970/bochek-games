/* Klondike solitaire core: deal, stock and waste, foundations, tableau rules, undo, hint, auto-finish, timer and save.
   No DOM and no timers, so the same file runs in the page and in Node tests.
   Cards are 0 to 51: suit = Math.floor(id / 13) (0 spades, 1 hearts, 2 diamonds, 3 clubs), rank = id % 13 + 1.
   Saves in localStorage under "klondikeSave_v1": the current deal, moves, timer, undo stack, stats and settings. */
(function (global) {
  "use strict";

  var SAVE_KEY = "klondikeSave_v1";
  var SUITS = ["S", "H", "D", "C"];
  var RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  var MAX_UNDO = 120;
  var rand = Math.random;
  var state = null;

  function setRandom(fn) { rand = typeof fn === "function" ? fn : Math.random; }

  function suitOf(id) { return Math.floor(id / 13); }
  function rankOf(id) { return id % 13 + 1; }
  function isRed(id) { var s = suitOf(id); return s === 1 || s === 2; }
  function cardName(id) { return RANKS[rankOf(id)] + SUITS[suitOf(id)]; }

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

  function defaultStats() {
    return { won: 0, bestTime: null, bestMoves: null, streak: 0 };
  }

  function freshDeal(drawMode) {
    var deck = [], i, j, pile;
    for (i = 0; i < 52; i++) deck.push(i);
    shuffleInPlace(deck);
    var tableau = [];
    var k = 0;
    for (i = 0; i < 7; i++) {
      pile = [];
      for (j = 0; j <= i; j++) {
        pile.push({ id: deck[k++], up: j === i });
      }
      tableau.push(pile);
    }
    var stock = deck.slice(k); // top of the stock is the last card
    return {
      stock: stock,
      waste: [],
      foundations: [[], [], [], []],
      tableau: tableau,
      moves: 0,
      elapsed: 0,
      running: false,
      drawMode: drawMode === 3 ? 3 : 1,
      status: "playing",
      sound: true,
      stats: defaultStats(),
      undo: []
    };
  }

  /* ---------- Snapshots for undo ---------- */

  function snapshot() {
    return JSON.stringify({
      stock: state.stock,
      waste: state.waste,
      foundations: state.foundations,
      tableau: state.tableau,
      moves: state.moves,
      elapsed: state.elapsed,
      running: state.running,
      drawMode: state.drawMode,
      status: state.status
    });
  }

  function pushUndo() {
    state.undo.push(snapshot());
    if (state.undo.length > MAX_UNDO) state.undo.shift();
  }

  function restoreSnap(text) {
    var s = JSON.parse(text);
    state.stock = s.stock;
    state.waste = s.waste;
    state.foundations = s.foundations;
    state.tableau = s.tableau;
    state.moves = s.moves;
    state.elapsed = s.elapsed;
    state.running = s.running;
    state.drawMode = s.drawMode;
    state.status = s.status;
  }

  /* ---------- Rules ---------- */

  // Can this card sit on top of a tableau pile?
  function canStack(card, pile) {
    if (!pile || pile.length === 0) return rankOf(card) === 13;
    var top = pile[pile.length - 1];
    if (!top.up) return false;
    return rankOf(top.id) === rankOf(card) + 1 && isRed(top.id) !== isRed(card);
  }

  // Can this card go up on foundation index f (0 spades, 1 hearts, 2 diamonds, 3 clubs)?
  function canFound(card, f) {
    if (f < 0 || f > 3) return false;
    if (suitOf(card) !== f) return false;
    return state.foundations[f].length + 1 === rankOf(card);
  }

  function sourceCards(from) {
    if (from.type === "waste") {
      if (!state.waste.length) return [];
      return [state.waste[state.waste.length - 1]];
    }
    if (from.type === "tableau") {
      var pile = state.tableau[from.pile];
      if (!pile || from.index < 0 || from.index >= pile.length) return [];
      if (!pile[from.index].up) return [];
      var out = [];
      for (var i = from.index; i < pile.length; i++) out.push(pile[i].id);
      return out;
    }
    return [];
  }

  function validMove(move) {
    if (!state || !move || state.status !== "playing") return false;
    var cards = sourceCards(move.from);
    if (!cards.length) return false;
    var first = cards[0];
    if (move.to.type === "foundation") {
      if (cards.length !== 1) return false;
      return canFound(first, move.to.pile);
    }
    if (move.to.type === "tableau") {
      if (move.from.type === "tableau" && move.from.pile === move.to.pile) return false;
      return canStack(first, state.tableau[move.to.pile]);
    }
    return false;
  }

  function takeFrom(from) {
    if (from.type === "waste") {
      return [state.waste.pop()];
    }
    var pile = state.tableau[from.pile];
    var taken = pile.splice(from.index);
    var out = [];
    for (var i = 0; i < taken.length; i++) out.push(taken[i].id);
    // Flip the newly uncovered card.
    if (pile.length && !pile[pile.length - 1].up) pile[pile.length - 1].up = true;
    return out;
  }

  function flipExposed(pile) {
    if (pile.length && !pile[pile.length - 1].up) pile[pile.length - 1].up = true;
  }

  function checkWin() {
    for (var f = 0; f < 4; f++) if (state.foundations[f].length !== 13) return false;
    if (state.status === "won") return true;
    state.status = "won";
    state.running = false;
    state.undo = [];
    var st = state.stats;
    st.won += 1;
    st.streak += 1;
    if (st.bestTime === null || state.elapsed < st.bestTime) st.bestTime = state.elapsed;
    if (st.bestMoves === null || state.moves < st.bestMoves) st.bestMoves = state.moves;
    save();
    return true;
  }

  function applyValid(move, silentUndo) {
    var cards = sourceCards(move.from);
    if (!silentUndo) pushUndo();
    takeFrom(move.from);
    if (move.to.type === "foundation") {
      state.foundations[move.to.pile].push(cards[0]);
    } else {
      var pile = state.tableau[move.to.pile];
      for (var i = 0; i < cards.length; i++) pile.push({ id: cards[i], up: true });
    }
    state.moves += 1;
    if (!state.running && state.status === "playing") state.running = true;
    var won = checkWin();
    save();
    return { ok: true, cards: cards, won: won };
  }

  /* ---------- Actions ---------- */

  function newGame(drawMode) {
    var keepSound = state ? state.sound : true;
    var keepStats = state ? state.stats : defaultStats();
    // Starting a new game in the middle of an unfinished deal breaks a win streak.
    if (state && state.status === "playing" && state.moves > 0) keepStats.streak = 0;
    state = freshDeal(drawMode === undefined ? (state ? state.drawMode : 1) : drawMode);
    state.sound = keepSound;
    state.stats = keepStats;
    save();
    return state;
  }

  // Draw from the stock. With an empty stock, turn the waste back over into the stock.
  function draw() {
    if (!state || state.status !== "playing") return null;
    pushUndo();
    var kind;
    if (state.stock.length === 0) {
      if (state.waste.length === 0) { state.undo.pop(); return null; }
      state.stock = state.waste.reverse();
      state.waste = [];
      kind = "recycle";
    } else {
      var n = state.drawMode === 3 ? 3 : 1;
      var k;
      for (k = 0; k < n && state.stock.length > 0; k++) state.waste.push(state.stock.pop());
      kind = "draw";
    }
    state.moves += 1;
    if (!state.running) state.running = true;
    save();
    return kind;
  }

  function move(mv) {
    if (!validMove(mv)) return { ok: false };
    return applyValid(mv, false);
  }

  function undo() {
    if (!state || !state.undo.length) return false;
    // Undo the board and the move count, but never the clock.
    var elapsed = state.elapsed, running = state.running;
    restoreSnap(state.undo.pop());
    state.elapsed = elapsed;
    state.running = running || state.moves > 0;
    save();
    return true;
  }

  function tick() {
    if (!state || !state.running || state.status !== "playing") return state ? state.elapsed : 0;
    state.elapsed += 1;
    save();
    return state.elapsed;
  }

  // When every tableau card is face up, the game can finish itself by sending cards up.
  function allFaceUp() {
    if (!state) return false;
    for (var p = 0; p < 7; p++) {
      var pile = state.tableau[p];
      for (var i = 0; i < pile.length; i++) if (!pile[i].up) return false;
    }
    return true;
  }

  // Next card that can go up to a foundation, or null.
  function autoStep() {
    if (!state || state.status !== "playing") return null;
    var f, mv;
    if (state.waste.length) {
      f = suitOf(state.waste[state.waste.length - 1]);
      mv = { from: { type: "waste" }, to: { type: "foundation", pile: f } };
      if (validMove(mv)) return mv;
    }
    for (var p = 0; p < 7; p++) {
      var pile = state.tableau[p];
      if (!pile.length) continue;
      var top = pile[pile.length - 1];
      if (!top.up) continue;
      f = suitOf(top.id);
      mv = { from: { type: "tableau", pile: p, index: pile.length - 1 }, to: { type: "foundation", pile: f } };
      if (validMove(mv)) return mv;
    }
    return null;
  }

  // A helpful move for the Hint button: foundation first, then a move that turns a face-down card, then a waste move, then a tableau move, then draw.
  function hint() {
    if (!state || state.status !== "playing") return null;
    var a, b, mv, pile, i, start;
    function findFoundationFromWaste() {
      if (!state.waste.length) return null;
      var c = state.waste[state.waste.length - 1];
      var m = { from: { type: "waste" }, to: { type: "foundation", pile: suitOf(c) } };
      return validMove(m) ? m : null;
    }
    function findFoundationFromTableau(onlyReveal) {
      for (var p = 0; p < 7; p++) {
        var pl = state.tableau[p];
        if (!pl.length) continue;
        var t = pl[pl.length - 1];
        if (!t.up) continue;
        if (onlyReveal && !(pl.length >= 2 && !pl[pl.length - 2].up)) continue;
        var m = { from: { type: "tableau", pile: p, index: pl.length - 1 }, to: { type: "foundation", pile: suitOf(t.id) } };
        if (validMove(m)) return m;
      }
      return null;
    }
    mv = findFoundationFromWaste() || findFoundationFromTableau(false);
    if (mv) return mv;

    // Tableau to tableau that turns a face-down card.
    for (a = 0; a < 7; a++) {
      pile = state.tableau[a];
      if (!pile.length) continue;
      // First face-up index.
      start = pile.length;
      while (start > 0 && pile[start - 1].up) start--;
      if (start === 0 || start >= pile.length) continue; // nothing hidden under this run
      for (b = 0; b < 7; b++) {
        if (b === a) continue;
        mv = { from: { type: "tableau", pile: a, index: start }, to: { type: "tableau", pile: b } };
        if (validMove(mv)) return mv;
      }
    }

    // Waste top onto a tableau pile.
    if (state.waste.length) {
      var wc = state.waste[state.waste.length - 1];
      for (b = 0; b < 7; b++) {
        if (!state.tableau[b].length) continue;
        mv = { from: { type: "waste" }, to: { type: "tableau", pile: b } };
        if (validMove(mv)) return mv;
      }
    }

    // Any tableau run onto a matching card, or a king to an empty pile when it helps.
    for (a = 0; a < 7; a++) {
      pile = state.tableau[a];
      if (!pile.length) continue;
      start = pile.length;
      while (start > 0 && pile[start - 1].up) start--;
      for (i = start; i < pile.length; i++) {
        for (b = 0; b < 7; b++) {
          if (b === a) continue;
          mv = { from: { type: "tableau", pile: a, index: i }, to: { type: "tableau", pile: b } };
          if (validMove(mv)) {
            // Moving a lone king to an empty pile just shuffles it around; skip that.
            var tp = state.tableau[b];
            if (tp.length === 0 && i === 0) continue;
            return mv;
          }
        }
      }
    }

    if (state.stock.length) return { from: { type: "stock" }, to: null };
    if (state.waste.length) return { from: { type: "stock" }, to: null };
    return null;
  }

  /* ---------- Settings, save, load ---------- */

  function save() {
    if (!state) return;
    try {
      var deal = {
        stock: state.stock,
        waste: state.waste,
        foundations: state.foundations,
        tableau: state.tableau,
        moves: state.moves,
        elapsed: state.elapsed,
        running: state.running,
        drawMode: state.drawMode,
        status: state.status,
        sound: state.sound,
        stats: state.stats,
        undo: state.undo
      };
      global.localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, deal: deal }));
    } catch (e) { /* storage can be full or blocked: the game still plays */ }
  }

  function validDeal(d) {
    if (!d || !Array.isArray(d.stock) || !Array.isArray(d.waste) || !Array.isArray(d.foundations) || !Array.isArray(d.tableau)) return false;
    if (d.foundations.length !== 4 || d.tableau.length !== 7) return false;
    var seen = {}, count = 0, i, j, pile;
    function mark(id) {
      if (typeof id !== "number" || id < 0 || id > 51 || isNaN(id) || seen[id]) return false;
      seen[id] = true; count++; return true;
    }
    for (i = 0; i < d.stock.length; i++) if (!mark(d.stock[i])) return false;
    for (i = 0; i < d.waste.length; i++) if (!mark(d.waste[i])) return false;
    for (i = 0; i < 4; i++) {
      if (!Array.isArray(d.foundations[i])) return false;
      for (j = 0; j < d.foundations[i].length; j++) {
        var fc = d.foundations[i][j];
        if (!mark(fc) || suitOf(fc) !== i || rankOf(fc) !== j + 1) return false;
      }
    }
    for (i = 0; i < 7; i++) {
      pile = d.tableau[i];
      if (!Array.isArray(pile)) return false;
      for (j = 0; j < pile.length; j++) {
        if (!pile[j] || typeof pile[j].id !== "number" || typeof pile[j].up !== "boolean") return false;
        if (!mark(pile[j].id)) return false;
      }
      // No face-down card may sit on top of a face-up card.
      var seenUp = false;
      for (j = 0; j < pile.length; j++) {
        if (pile[j].up) seenUp = true;
        else if (seenUp) return false;
      }
    }
    return count === 52;
  }

  function load() {
    try {
      var raw = global.localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      var data = JSON.parse(raw);
      var d = data && data.deal;
      if (!validDeal(d)) return false;
      var stats = defaultStats();
      if (d.stats && typeof d.stats === "object") {
        if (typeof d.stats.won === "number" && d.stats.won >= 0) stats.won = Math.floor(d.stats.won);
        if (typeof d.stats.bestTime === "number" || d.stats.bestTime === null) stats.bestTime = d.stats.bestTime;
        if (typeof d.stats.bestMoves === "number" || d.stats.bestMoves === null) stats.bestMoves = d.stats.bestMoves;
        if (typeof d.stats.streak === "number" && d.stats.streak >= 0) stats.streak = Math.floor(d.stats.streak);
      }
      var undo = [];
      if (Array.isArray(d.undo)) {
        for (var i = 0; i < d.undo.length; i++) {
          if (typeof d.undo[i] !== "string") continue;
          try {
            var s = JSON.parse(d.undo[i]);
            if (s && Array.isArray(s.stock) && Array.isArray(s.waste) && Array.isArray(s.tableau) && Array.isArray(s.foundations)) undo.push(d.undo[i]);
          } catch (e2) { /* skip a bad step */ }
        }
      }
      state = {
        stock: d.stock,
        waste: d.waste,
        foundations: d.foundations,
        tableau: d.tableau,
        moves: typeof d.moves === "number" && d.moves >= 0 ? Math.floor(d.moves) : 0,
        elapsed: typeof d.elapsed === "number" && d.elapsed >= 0 ? Math.floor(d.elapsed) : 0,
        running: !!d.running && d.status !== "won",
        drawMode: d.drawMode === 3 ? 3 : 1,
        status: d.status === "won" ? "won" : "playing",
        sound: d.sound !== false,
        stats: stats,
        undo: undo.slice(-MAX_UNDO)
      };
      return true;
    } catch (e) { return false; }
  }

  function setSound(on) {
    if (!state) return;
    state.sound = !!on;
    save();
  }

  function setDrawMode(n) {
    if (!state) return;
    state.drawMode = n === 3 ? 3 : 1;
    save();
  }

  /* ---------- Public API ---------- */

  global.KlondikeCore = {
    SAVE_KEY: SAVE_KEY,
    SUITS: SUITS,
    RANKS: RANKS,
    setRandom: setRandom,
    suitOf: suitOf,
    rankOf: rankOf,
    isRed: isRed,
    cardName: cardName,
    canStack: canStack,
    canFound: canFound,
    validMove: validMove,
    newGame: newGame,
    draw: draw,
    move: move,
    undo: undo,
    tick: tick,
    allFaceUp: allFaceUp,
    autoStep: autoStep,
    hint: hint,
    save: save,
    load: load,
    setSound: setSound,
    setDrawMode: setDrawMode,
    state: function () { return state; }
  };
})(typeof window !== "undefined" ? window : globalThis);
