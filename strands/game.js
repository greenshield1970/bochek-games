/* Daily Strands — core rules, puzzle picker, sharing and save.
   No DOM access here. The screen code lives in game-ui.js. */
(function () {
  "use strict";

  var SAVE_KEY = "strandsSave_v1";
  var TEST_KEY = "strandsTestDate";
  var EPOCH = Date.UTC(2026, 0, 1); // Puzzle #1 is 2026-01-01, local date.
  var COLS = 8;
  var ROWS = 6;
  var CELLS = COLS * ROWS;
  var MIN_WORD = 4;
  var TOKENS_FOR_HINT = 3;
  var SPAN_EMOJI = "\uD83D\uDFE8";   // gold square, the Spangram
  var WORD_EMOJI = "\uD83D\uDFE6";   // blue square, a theme word

  /* ---------- small helpers ---------- */

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  function keyOfDate(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function localStamp(y, m, d) { return Date.UTC(y, m, d); }

  function dayNumber(d) {
    return Math.round((localStamp(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 86400000) + 1;
  }

  function keyForDay(day) {
    var d = new Date(EPOCH + (day - 1) * 86400000);
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }

  function dayForKey(key) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || "");
    if (!m) return NaN;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return Math.round((t - EPOCH) / 86400000) + 1;
  }

  /* Deterministic day hash: the same puzzle for every player on the same day. */
  function hashDay(day) {
    var x = (Math.imul(day, 0x9e3779b1) + 0x85ebca6b) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d) >>> 0;
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b) >>> 0;
    return (x ^ (x >>> 16)) >>> 0;
  }

  /* ---------- test date hook ---------- */

  function getTestDate() {
    try { return sessionStorage.getItem(TEST_KEY) || null; } catch (e) { return null; }
  }

  function setTestDate(key) {
    try {
      if (key) sessionStorage.setItem(TEST_KEY, key);
      else sessionStorage.removeItem(TEST_KEY);
    } catch (e) { /* storage off: ignore */ }
  }

  function todayKey() {
    var test = getTestDate();
    if (test && /^\d{4}-\d{2}-\d{2}$/.test(test)) {
      var m = test.split("-");
      return keyOfDate(new Date(+m[0], +m[1] - 1, +m[2]));
    }
    return keyOfDate(new Date());
  }

  function getDay() { return dayForKey(todayKey()); }

  /* ---------- grid helpers ---------- */

  function rowOf(i) { return Math.floor(i / COLS); }
  function colOf(i) { return i % COLS; }

  /* Two cells touch when they are side by side or diagonal. */
  function adjacent(a, b) {
    if (a === b || a < 0 || b < 0 || a >= CELLS || b >= CELLS) return false;
    var dr = Math.abs(rowOf(a) - rowOf(b));
    var dc = Math.abs(colOf(a) - colOf(b));
    return dr <= 1 && dc <= 1;
  }

  /* A path is a list of cells: all in range, each next cell touches the last, no cell twice. */
  function validPath(path) {
    if (!Array.isArray(path) || path.length === 0) return false;
    var seen = {};
    for (var i = 0; i < path.length; i++) {
      var c = path[i];
      if (typeof c !== "number" || c < 0 || c >= CELLS || c !== Math.floor(c)) return false;
      if (seen[c]) return false;
      seen[c] = true;
      if (i > 0 && !adjacent(path[i - 1], c)) return false;
    }
    return true;
  }

  /* A Spangram spans the grid: it runs from the left edge to the right edge,
     or from the top edge to the bottom edge. */
  function spansGrid(path) {
    if (!Array.isArray(path) || path.length < 2) return false;
    var a = path[0], b = path[path.length - 1];
    var across = colOf(a) === 0 && colOf(b) === COLS - 1;
    var acrossBack = colOf(b) === 0 && colOf(a) === COLS - 1;
    var down = rowOf(a) === 0 && rowOf(b) === ROWS - 1;
    var downBack = rowOf(b) === 0 && rowOf(a) === ROWS - 1;
    return across || acrossBack || down || downBack;
  }

  /* ---------- puzzle bank ---------- */

  var RAW = (window.STRANDS_PUZZLES_A || []).concat(window.STRANDS_PUZZLES_B || []);
  var PUZZLES = [];

  function parsePath(text) {
    if (!text) return null;
    var parts = String(text).split(",");
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      if (!/^\d{1,2}$/.test(parts[i])) return null;
      out.push(+parts[i]);
    }
    return validPath(out) ? out : null;
  }

  function parsePuzzle(raw) {
    if (!raw || typeof raw !== "object") return null;
    var title = String(raw.t || "").trim();
    var grid = String(raw.g || "").toUpperCase();
    var span = String(raw.s || "").toUpperCase();
    if (!title || !/^[A-Z]{48}$/.test(grid) || !raw.w || !raw.w.length) return null;

    var words = [];
    var seen = {};
    var used = {};
    for (var i = 0; i < raw.w.length; i++) {
      var line = String(raw.w[i]);
      var cut = line.indexOf(":");
      if (cut < 1) return null;
      var word = line.slice(0, cut).toUpperCase();
      if (!/^[A-Z]{4,}$/.test(word) || seen[word]) return null;
      var path = parsePath(line.slice(cut + 1));
      if (!path || path.length !== word.length) return null;
      for (var k = 0; k < path.length; k++) {
        if (grid.charAt(path[k]) !== word.charAt(k)) return null;
        if (used[path[k]]) return null; // no cell belongs to two theme words
        used[path[k]] = true;
      }
      seen[word] = true;
      words.push({ word: word, cells: path });
    }
    if (words.length < 2) return null;
    for (var c = 0; c < CELLS; c++) if (!used[c]) return null; // every letter belongs to a word
    var spangram = null;
    for (var w = 0; w < words.length; w++) {
      if (words[w].word === span) spangram = words[w];
    }
    if (!spangram || !spansGrid(spangram.cells)) return null;
    return { title: title, spangram: span, grid: grid, words: words };
  }

  for (var r = 0; r < RAW.length; r++) {
    var puz = parsePuzzle(RAW[r]);
    if (puz) PUZZLES.push(puz);
  }

  function clonePuzzle(puz) {
    return {
      title: puz.title,
      spangram: puz.spangram,
      grid: puz.grid,
      words: puz.words.map(function (w) { return { word: w.word, cells: w.cells.slice() }; })
    };
  }

  /* Day to puzzle: each block of N days uses every puzzle once, in an order that is
     shuffled by a seed from the block number. Same day always gives the same puzzle,
     and no puzzle repeats until all N puzzles have had a turn. */
  var cycleCache = {};

  function cycleOrder(cycle) {
    if (cycleCache[cycle]) return cycleCache[cycle];
    var n = PUZZLES.length;
    var arr = [];
    for (var i = 0; i < n; i++) arr.push(i);
    var s = (hashDay(cycle * 7 + 101) || 1) >>> 0;
    for (var k = n - 1; k > 0; k--) {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      var j = s % (k + 1);
      var t = arr[k]; arr[k] = arr[j]; arr[j] = t;
    }
    cycleCache[cycle] = arr;
    return arr;
  }

  function puzzleIndexFor(day) {
    var n = PUZZLES.length;
    if (!n) return 0;
    var zero = day - 1;
    var cycle = Math.floor(zero / n);
    var pos = ((zero % n) + n) % n;
    return cycleOrder(cycle)[pos];
  }

  function puzzleFor(day) {
    if (!PUZZLES.length) return null;
    return clonePuzzle(PUZZLES[puzzleIndexFor(day)]);
  }

  /* Words the player may trace that are not theme words. */
  var DICT = {};
  var wordList = (window.STRANDS_WORDS_A || []).concat(window.STRANDS_WORDS_B || []);
  for (var d = 0; d < wordList.length; d++) DICT[String(wordList[d]).toLowerCase()] = true;

  function isValidWord(word) { return !!DICT[String(word || "").toLowerCase()]; }

  /* ---------- game state ---------- */

  function makeGame(puz, day) {
    return {
      day: day,
      key: keyForDay(day),
      found: [],      // { w: "WORD", cells: [..] } in the order the player found them
      bonus: [],      // valid non-theme words, each counted once
      tokens: 0,      // clue tokens, 0 to 3; one hint costs 3
      hintsUsed: 0,   // hints spent on this day's puzzle
      hint: null,     // { w: "WORD", cells: [..] } while a hint glows
      sel: [],        // letters picked right now (cell numbers)
      done: false,
      won: false
    };
  }

  function wordOfPath(puz, path) {
    var s = "";
    for (var i = 0; i < path.length; i++) s += puz.grid.charAt(path[i]);
    return s;
  }

  /* A word can be found by any touching path that spells it. The listed path is used
     for the hint glow, but the player's own cells are kept for the color on the board. */
  function themeEntry(puz, word) {
    for (var i = 0; i < puz.words.length; i++) if (puz.words[i].word === word) return puz.words[i];
    return null;
  }

  function isFound(game, word) {
    for (var i = 0; i < game.found.length; i++) if (game.found[i].w === word) return true;
    return false;
  }

  function totalWords(puz) { return puz.words.length; }

  /* Look at a picked path. Returns { ok, kind, word, ... } and changes the game:
     kind = "short" | "wrong" | "done" | "already" | "alreadyBonus" | "bonus" | "theme" | "spangram". */
  function submit(game, puz, path) {
    if (game.done) return { ok: false, kind: "done" };
    if (!validPath(path)) return { ok: false, kind: "wrong", word: "" };
    var word = wordOfPath(puz, path);
    if (path.length < MIN_WORD) return { ok: false, kind: "short", word: word };
    if (isFound(game, word)) return { ok: false, kind: "already", word: word };

    var entry = themeEntry(puz, word);
    if (entry) {
      var isSpan = word === puz.spangram;
      game.found.push({ w: word, cells: path.slice() });
      if (game.hint && game.hint.w === word) game.hint = null;
      game.sel = [];
      if (game.found.length === puz.words.length) { game.done = true; game.won = true; }
      return { ok: true, kind: isSpan ? "spangram" : "theme", word: word, index: entry.cells.slice(), done: game.done };
    }

    if (!isValidWord(word)) return { ok: false, kind: "wrong", word: word };

    for (var b = 0; b < game.bonus.length; b++) {
      if (game.bonus[b] === word) return { ok: false, kind: "alreadyBonus", word: word };
    }
    game.bonus.push(word);
    var ready = false;
    if (game.tokens < TOKENS_FOR_HINT) {
      game.tokens += 1;
      if (game.tokens === TOKENS_FOR_HINT) ready = true;
    } else {
      ready = true;
    }
    game.sel = [];
    return { ok: true, kind: "bonus", word: word, tokens: game.tokens, hintReady: ready };
  }

  /* Spend 3 clue tokens to light up the letters of one theme word not found yet.
     The Spangram is picked first while it is still hidden, then the other words in order. */
  function spendHint(game, puz) {
    if (game.done || game.tokens < TOKENS_FOR_HINT) return null;
    var target = null;
    for (var i = 0; i < puz.words.length; i++) {
      if (puz.words[i].word === puz.spangram && !isFound(game, puz.words[i].word)) { target = puz.words[i]; break; }
    }
    if (!target) {
      for (var j = 0; j < puz.words.length; j++) {
        if (!isFound(game, puz.words[j].word)) { target = puz.words[j]; break; }
      }
    }
    if (!target) return null;
    game.tokens -= TOKENS_FOR_HINT;
    game.hintsUsed += 1;
    game.hint = { w: target.word, cells: target.cells.slice() };
    game.sel = [];
    return { w: target.word, cells: target.cells.slice(), isSpangram: target.word === puz.spangram };
  }

  /* Cell to color: a map of cell -> "spangram" | "theme" from found words. The Spangram wins a tie. */
  function foundMap(game, puz) {
    var map = {};
    for (var i = 0; i < game.found.length; i++) {
      var f = game.found[i];
      var kind = f.w === puz.spangram ? "spangram" : "theme";
      for (var k = 0; k < f.cells.length; k++) {
        if (map[f.cells[k]] !== "spangram") map[f.cells[k]] = kind;
      }
    }
    return map;
  }

  function hintCells(game, puz) {
    if (!game.hint || game.done) return {};
    var map = foundMap(game, puz);
    var out = {};
    for (var i = 0; i < game.hint.cells.length; i++) {
      var c = game.hint.cells[i];
      if (!map[c]) out[c] = true;
    }
    return out;
  }

  /* ---------- share ---------- */

  function shareText(day, game, puz) {
    var total = puz.words.length;
    var found = game.found.length;
    var head = "Daily Strands #" + day;
    var line;
    if (game.won) {
      line = "All " + total + " words \u00b7 " + game.hintsUsed + (game.hintsUsed === 1 ? " hint" : " hints");
    } else {
      line = found + " of " + total + " words";
    }
    var squares = "";
    for (var i = 0; i < game.found.length; i++) {
      squares += game.found[i].w === puz.spangram ? SPAN_EMOJI : WORD_EMOJI;
    }
    return head + "\n" + line + (squares ? "\n" + squares : "");
  }

  /* ---------- stats & save ---------- */

  function defaultStats() {
    return { played: 0, wins: 0, current: 0, best: 0, lastWinDay: 0, lastPlayedDay: 0, hints: 0 };
  }

  function defaultSave() {
    return { v: 1, stats: defaultStats(), game: null, helpSeen: false };
  }

  function fixStats(s) {
    var d = defaultStats();
    if (!s || typeof s !== "object") return d;
    d.played = Math.max(0, s.played | 0);
    d.wins = Math.max(0, s.wins | 0);
    d.current = Math.max(0, s.current | 0);
    d.best = Math.max(0, s.best | 0);
    d.lastWinDay = s.lastWinDay | 0;
    d.lastPlayedDay = s.lastPlayedDay | 0;
    d.hints = Math.max(0, s.hints | 0);
    if (d.wins > d.played) d.wins = d.played;
    return d;
  }

  function fixGame(g, day, puz) {
    if (!g || typeof g !== "object") return null;
    if (g.day !== day || g.key !== keyForDay(day)) return null;
    if (!Array.isArray(g.found) || !Array.isArray(g.bonus)) return null;

    var out = makeGame(puz, day);
    var seen = {};
    for (var i = 0; i < g.found.length; i++) {
      var f = g.found[i];
      if (!f || typeof f.w !== "string" || !themeEntry(puz, f.w) || seen[f.w]) return null;
      if (!validPath(f.cells) || wordOfPath(puz, f.cells) !== f.w) return null;
      seen[f.w] = true;
      out.found.push({ w: f.w, cells: f.cells.slice() });
    }
    var bseen = {};
    for (var b = 0; b < g.bonus.length; b++) {
      var bw = String(g.bonus[b] || "").toUpperCase();
      if (!isValidWord(bw) || bseen[bw] || themeEntry(puz, bw)) return null;
      bseen[bw] = true;
      out.bonus.push(bw);
    }
    out.tokens = Math.min(TOKENS_FOR_HINT, Math.max(0, g.tokens | 0));
    out.hintsUsed = Math.max(0, g.hintsUsed | 0);
    if (g.hint && typeof g.hint === "object" && themeEntry(puz, g.hint.w) && !seen[g.hint.w] && validPath(g.hint.cells)) {
      out.hint = { w: g.hint.w, cells: g.hint.cells.slice() };
    }
    if (Array.isArray(g.sel) && validPath(g.sel) && g.sel.length <= 24) out.sel = g.sel.slice();
    if (out.found.length === puz.words.length) { out.done = true; out.won = true; out.sel = []; out.hint = null; }
    return out;
  }

  var memorySave = null;

  function loadSave(day, puz) {
    var raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { raw = null; }
    if (!raw && memorySave) return memorySave;
    var data = null;
    if (raw) { try { data = JSON.parse(raw); } catch (e) { data = null; } }
    var out = defaultSave();
    if (data && typeof data === "object") {
      out.stats = fixStats(data.stats);
      out.helpSeen = !!data.helpSeen;
      out.game = fixGame(data.game, day, puz);
    }
    if (!out.game || out.game.day !== day) {
      out.game = makeGame(puz, day);
      if (out.stats.lastPlayedDay !== day) {
        out.stats.lastPlayedDay = day;
        out.stats.played += 1;
      }
    }
    return out;
  }

  function writeSave(save) {
    memorySave = save;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, stats: save.stats, game: save.game, helpSeen: save.helpSeen }));
    } catch (e) { /* storage off: keep in memory */ }
  }

  /* Count a finished puzzle once per day. A win keeps the streak going when the day before was won. */
  function recordWin(stats, day) {
    if (stats.lastWinDay === day) return stats;
    stats.wins += 1;
    stats.current = stats.lastWinDay === day - 1 ? stats.current + 1 : 1;
    stats.lastWinDay = day;
    if (stats.current > stats.best) stats.best = stats.current;
    return stats;
  }

  function recordHint(stats) {
    stats.hints += 1;
    return stats;
  }

  function winPercent(stats) {
    if (!stats.played) return 0;
    return Math.round((stats.wins / stats.played) * 100);
  }

  window.StrandsCore = {
    SAVE_KEY: SAVE_KEY,
    COLS: COLS,
    ROWS: ROWS,
    CELLS: CELLS,
    MIN_WORD: MIN_WORD,
    TOKENS_FOR_HINT: TOKENS_FOR_HINT,
    SPAN_EMOJI: SPAN_EMOJI,
    WORD_EMOJI: WORD_EMOJI,
    puzzleCount: function () { return PUZZLES.length; },
    keyForDay: keyForDay,
    dayForKey: dayForKey,
    dayNumber: dayNumber,
    hashDay: hashDay,
    puzzleFor: puzzleFor,
    puzzleIndexFor: puzzleIndexFor,
    wordCount: function () { return wordList.length; },
    adjacent: adjacent,
    validPath: validPath,
    spansGrid: spansGrid,
    isValidWord: isValidWord,
    makeGame: makeGame,
    wordOfPath: wordOfPath,
    themeEntry: themeEntry,
    isFound: isFound,
    totalWords: totalWords,
    submit: submit,
    spendHint: spendHint,
    foundMap: foundMap,
    hintCells: hintCells,
    shareText: shareText,
    defaultStats: defaultStats,
    recordWin: recordWin,
    recordHint: recordHint,
    winPercent: winPercent,
    loadSave: loadSave,
    writeSave: writeSave,
    getTestDate: getTestDate,
    setTestDate: setTestDate,
    todayKey: todayKey,
    getDay: getDay
  };
})();
