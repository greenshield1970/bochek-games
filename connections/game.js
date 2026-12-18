/* Daily Connections — core rules, puzzle picker, scoring, sharing and save.
   No DOM access here. The screen code lives in game-ui.js. */
(function () {
  "use strict";

  var SAVE_KEY = "connectionsSave_v1";
  var TEST_KEY = "connectionsTestDate";
  var EPOCH = Date.UTC(2026, 0, 1); // Puzzle #1 is 2026-01-01, local date.
  var COLORS = ["yellow", "green", "blue", "purple"];
  var COLOR_EMOJI = { yellow: "\uD83D\uDFE8", green: "\uD83D\uDFE9", blue: "\uD83D\uDFE6", purple: "\uD83D\uDFEA" };
  var WRONG_EMOJI = "\u2B1B";
  var MAX_MISTAKES = 4;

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

  /* ---------- puzzle bank ---------- */

  var RAW = (window.CONN_PUZZLES_A || []).concat(window.CONN_PUZZLES_B || []);
  var PUZZLES = [];

  function parsePuzzle(raw) {
    if (!raw || raw.length !== 4) return null;
    var cats = [];
    for (var i = 0; i < 4; i++) {
      var line = String(raw[i]);
      var cut = line.indexOf(":");
      if (cut < 1) return null;
      var name = line.slice(0, cut).trim();
      var words = line.slice(cut + 1).split(",").map(function (w) { return w.trim().toUpperCase(); });
      if (!name || words.length !== 4) return null;
      for (var j = 0; j < words.length; j++) {
        if (!/^[A-Z]{2,14}$/.test(words[j])) return null;
      }
      cats.push({ color: COLORS[i], name: name, words: words });
    }
    return { cats: cats };
  }

  function validatePuzzle(puz) {
    var seen = {};
    for (var c = 0; c < puz.cats.length; c++) {
      for (var w = 0; w < puz.cats[c].words.length; w++) {
        var word = puz.cats[c].words[w];
        if (seen[word]) return "duplicate word " + word;
        seen[word] = true;
      }
    }
    return "";
  }

  for (var r = 0; r < RAW.length; r++) {
    var puz = parsePuzzle(RAW[r]);
    if (!puz) continue;
    if (validatePuzzle(puz)) continue;
    PUZZLES.push(puz);
  }

  function clonePuzzle(puz) {
    return {
      cats: puz.cats.map(function (c) { return { color: c.color, name: c.name, words: c.words.slice() }; })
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

  function allWords(puz) {
    var out = [];
    for (var c = 0; c < puz.cats.length; c++) out = out.concat(puz.cats[c].words);
    return out;
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function makeGame(puz, day) {
    return {
      day: day,
      key: keyForDay(day),
      order: shuffle(allWords(puz)),
      solved: [],      // category indexes, in the order the player solved them
      guesses: [],     // { words: [4], res: "correct" | "wrong", cat: idx|null, oneAway: bool }
      mistakes: 0,
      done: false,
      won: false
    };
  }

  /* ---------- rules ---------- */

  function remainingWords(game, puz) {
    var out = [];
    var solvedWords = {};
    for (var s = 0; s < game.solved.length; s++) {
      var cat = puz.cats[game.solved[s]];
      for (var k = 0; k < 4; k++) solvedWords[cat.words[k]] = true;
    }
    for (var i = 0; i < game.order.length; i++) {
      if (!solvedWords[game.order[i]]) out.push(game.order[i]);
    }
    return out;
  }

  /* Which unsolved category, if any, is fully or nearly (3 of 4) covered by these words. */
  function matchFor(selected, game, puz) {
    var set = {};
    for (var i = 0; i < selected.length; i++) set[selected[i]] = true;
    var oneAway = false;
    for (var c = 0; c < puz.cats.length; c++) {
      if (game.solved.indexOf(c) !== -1) continue;
      var hit = 0;
      var words = puz.cats[c].words;
      for (var w = 0; w < 4; w++) if (set[words[w]]) hit++;
      if (hit === 4) return { result: "correct", cat: c, oneAway: false };
      if (hit === 3) oneAway = true;
    }
    return { result: "wrong", cat: null, oneAway: oneAway };
  }

  /* Apply a guess of 4 selected words. Returns { ok, reason?, result?, cat?, oneAway? }. */
  function submit(game, puz, selected) {
    if (game.done) return { ok: false, reason: "done" };
    var unique = [];
    for (var i = 0; i < selected.length; i++) {
      if (unique.indexOf(selected[i]) === -1) unique.push(selected[i]);
    }
    if (unique.length !== 4) return { ok: false, reason: "need4" };

    var m = matchFor(unique, game, puz);
    if (m.result === "correct") {
      game.solved.push(m.cat);
      game.guesses.push({ words: unique.slice(), res: "correct", cat: m.cat, oneAway: false });
      if (game.solved.length === 4) { game.done = true; game.won = true; }
      return { ok: true, result: "correct", cat: m.cat, oneAway: false };
    }

    game.guesses.push({ words: unique.slice(), res: "wrong", cat: null, oneAway: m.oneAway });
    game.mistakes += 1;
    if (game.mistakes >= MAX_MISTAKES) {
      game.mistakes = MAX_MISTAKES;
      game.done = true;
      game.won = false;
    }
    return { ok: true, result: "wrong", cat: null, oneAway: m.oneAway };
  }

  /* Category indexes still on the board, in color order. */
  function remainingCats(game) {
    var out = [];
    for (var c = 0; c < 4; c++) if (game.solved.indexOf(c) === -1) out.push(c);
    return out;
  }

  /* Groups shown on the board: solved ones first (in solve order), then revealed ones. */
  function shownCats(game) {
    var out = game.solved.slice();
    if (game.done) {
      var rest = remainingCats(game);
      for (var i = 0; i < rest.length; i++) out.push(rest[i]);
    }
    return out;
  }

  /* ---------- share ---------- */

  /* One line per guess in guess order: a solved group shows its color, a wrong guess shows black.
     On a loss the groups still open at the end are added in color order. */
  function shareLines(game, puz) {
    var lines = [];
    for (var i = 0; i < game.guesses.length; i++) {
      var g = game.guesses[i];
      if (g.res === "correct" && g.cat !== null && g.cat !== undefined) {
        var color = puz.cats[g.cat].color;
        lines.push(new Array(5).join(COLOR_EMOJI[color]));
      } else {
        lines.push(new Array(5).join(WRONG_EMOJI));
      }
    }
    if (game.done && !game.won) {
      var rest = remainingCats(game);
      for (var c = 0; c < rest.length; c++) {
        lines.push(new Array(5).join(COLOR_EMOJI[puz.cats[rest[c]].color]));
      }
    }
    return lines;
  }

  function shareText(day, game, puz) {
    var head;
    if (game.won) {
      head = "Daily Connections #" + day + " \u00b7 " + game.mistakes + (game.mistakes === 1 ? " mistake" : " mistakes");
    } else {
      head = "Daily Connections #" + day + " \u00b7 out of mistakes";
    }
    return head + "\n\n" + shareLines(game, puz).join("\n");
  }

  /* ---------- stats & save ---------- */

  function defaultStats() {
    return { played: 0, wins: 0, current: 0, best: 0, lastWinDay: 0, lastDay: 0, dist: [0, 0, 0, 0] };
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
    d.lastDay = s.lastDay | 0;
    if (Array.isArray(s.dist) && s.dist.length === 4) {
      d.dist = s.dist.map(function (n) { return Math.max(0, n | 0); });
    }
    if (d.wins > d.played) d.wins = d.played;
    return d;
  }

  function fixGame(g, day, puz) {
    if (!g || typeof g !== "object") return null;
    if (g.day !== day || g.key !== keyForDay(day)) return null;
    if (!Array.isArray(g.order) || !Array.isArray(g.solved) || !Array.isArray(g.guesses)) return null;
    var words = allWords(puz);
    if (g.order.length !== 16) return null;
    for (var i = 0; i < words.length; i++) if (g.order.indexOf(words[i]) === -1) return null;

    var out = { day: day, key: keyForDay(day), order: g.order.slice(), solved: [], guesses: [], mistakes: 0, done: false, won: false };
    for (var s = 0; s < g.solved.length; s++) {
      var c = g.solved[s];
      if (typeof c !== "number" || c < 0 || c > 3 || out.solved.indexOf(c) !== -1) return null;
      out.solved.push(c);
    }
    for (var q = 0; q < g.guesses.length; q++) {
      var gg = g.guesses[q];
      if (!gg || !Array.isArray(gg.words) || gg.words.length !== 4) return null;
      for (var k = 0; k < 4; k++) if (words.indexOf(gg.words[k]) === -1) return null;
      if (gg.res === "correct") {
        if (typeof gg.cat !== "number" || gg.cat < 0 || gg.cat > 3) return null;
        out.guesses.push({ words: gg.words.slice(), res: "correct", cat: gg.cat, oneAway: false });
      } else {
        out.guesses.push({ words: gg.words.slice(), res: "wrong", cat: null, oneAway: !!gg.oneAway });
      }
    }
    out.mistakes = Math.min(MAX_MISTAKES, Math.max(0, g.mistakes | 0));
    if (out.solved.length === 4) {
      out.done = true; out.won = true;
    } else if (out.mistakes >= MAX_MISTAKES) {
      out.done = true; out.won = false; out.mistakes = MAX_MISTAKES;
    }
    return out;
  }

  var memorySave = null;

  function loadSave(day, puz) {
    var raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { raw = null; }
    var src = raw;
    if (!src && memorySave) return memorySave;
    var data = null;
    if (src) { try { data = JSON.parse(src); } catch (e) { data = null; } }
    var out = defaultSave();
    if (data && typeof data === "object") {
      out.stats = fixStats(data.stats);
      out.helpSeen = !!data.helpSeen;
      out.game = fixGame(data.game, day, puz);
    }
    if (!out.game) out.game = makeGame(puz, day);
    return out;
  }

  function writeSave(save) {
    memorySave = save;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, stats: save.stats, game: save.game, helpSeen: save.helpSeen })); } catch (e) { /* storage off: keep in memory */ }
  }

  /* Record a finished game in the stats. Safe against double calls for the same day. */
  function recordResult(stats, day, won, mistakes) {
    if (stats.lastDay === day) return stats;
    stats.lastDay = day;
    stats.played += 1;
    if (won) {
      stats.wins += 1;
      var m = Math.min(3, Math.max(0, mistakes | 0));
      stats.dist[m] += 1;
      stats.current = stats.lastWinDay === day - 1 ? stats.current + 1 : 1;
      stats.lastWinDay = day;
      if (stats.current > stats.best) stats.best = stats.current;
    } else {
      stats.current = 0;
    }
    return stats;
  }

  function winPercent(stats) {
    if (!stats.played) return 0;
    return Math.round((stats.wins / stats.played) * 100);
  }

  window.ConnectionsCore = {
    SAVE_KEY: SAVE_KEY,
    MAX_MISTAKES: MAX_MISTAKES,
    COLORS: COLORS,
    COLOR_EMOJI: COLOR_EMOJI,
    WRONG_EMOJI: WRONG_EMOJI,
    puzzleCount: function () { return PUZZLES.length; },
    keyForDay: keyForDay,
    dayForKey: dayForKey,
    dayNumber: dayNumber,
    hashDay: hashDay,
    puzzleFor: puzzleFor,
    puzzleIndexFor: puzzleIndexFor,
    makeGame: makeGame,
    remainingWords: remainingWords,
    remainingCats: remainingCats,
    shownCats: shownCats,
    submit: submit,
    shareLines: shareLines,
    shareText: shareText,
    defaultStats: defaultStats,
    recordResult: recordResult,
    winPercent: winPercent,
    loadSave: loadSave,
    writeSave: writeSave,
    getTestDate: getTestDate,
    setTestDate: setTestDate,
    todayKey: todayKey,
    getDay: getDay
  };
})();
