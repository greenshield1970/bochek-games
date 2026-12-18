/* Daily Mini Crossword — core rules, puzzle picker, timer, sharing and save.
   No DOM access here. The screen code lives in game-ui.js. */
(function () {
  "use strict";

  var SAVE_KEY = "miniSave_v1";
  var TEST_KEY = "miniTestDate";
  var EPOCH = Date.UTC(2026, 0, 1); // Puzzle #1 is 2026-01-01, local date.
  var SIZE = 5;
  var CELLS = 25;
  var CORNERS = [0, 4, 20, 24];
  var GREEN = "\uD83D\uDFE9";  // clean solve
  var YELLOW = "\uD83D\uDFE8"; // solve with help
  var BLACK = "\u2B1B";        // black block

  /* ---------- small helpers ---------- */

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  function keyOfDate(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function dayNumber(d) {
    return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 86400000) + 1;
  }

  function keyForDay(day) {
    var d = new Date(EPOCH + (day - 1) * 86400000);
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }

  function dayForKey(key) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || "");
    if (!m) return NaN;
    return Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - EPOCH) / 86400000) + 1;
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

  function rowOf(i) { return Math.floor(i / SIZE); }
  function colOf(i) { return i % SIZE; }

  /* ---------- puzzle bank ---------- */

  var RAW = window.MINI_PUZZLES || [];
  var PUZZLES = [];

  /* Build the across and down entries from a 25-letter grid of letters and # blocks. */
  function buildEntries(grid) {
    var blocks = {};
    for (var i = 0; i < CELLS; i++) if (grid.charAt(i) === "#") blocks[i] = true;
    var across = [];
    var down = [];
    for (var r = 0; r < SIZE; r++) {
      for (var c = 0; c < SIZE; c++) {
        var cell = r * SIZE + c;
        if (blocks[cell]) continue;
        if (c === 0 || blocks[cell - 1]) {
          var aCells = [];
          var cc = c;
          while (cc < SIZE && !blocks[r * SIZE + cc]) { aCells.push(r * SIZE + cc); cc++; }
          across.push({ dir: "A", cells: aCells });
        }
        if (r === 0 || blocks[cell - SIZE]) {
          var dCells = [];
          var rr = r;
          while (rr < SIZE && !blocks[rr * SIZE + c]) { dCells.push(rr * SIZE + c); rr++; }
          down.push({ dir: "D", cells: dCells });
        }
      }
    }
    return { across: across, down: down };
  }

  function numberEntries(across, down, blocks) {
    var starts = {};
    across.forEach(function (e) { starts[e.cells[0]] = true; });
    down.forEach(function (e) { starts[e.cells[0]] = true; });
    var numbers = {};
    var n = 0;
    for (var k = 0; k < CELLS; k++) {
      if (starts[k]) { n += 1; numbers[k] = n; }
    }
    return numbers;
  }

  /* Check one raw puzzle and turn it into a playable one. Returns null if it is not fair:
     - rows must be 5 rows of 5 letters or #,
     - blocks may sit only at the four corners,
     - there must be 5 Across and 5 Down entries, each 3 to 5 letters,
     - the 10 answers must be different words,
     - every white cell must sit in exactly one Across and one Down entry (no unchecked letters),
     - each entry needs a clue. */
  function parsePuzzle(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (!Array.isArray(raw.rows) || raw.rows.length !== SIZE) return null;
    var grid = "";
    for (var r = 0; r < SIZE; r++) {
      var line = String(raw.rows[r] || "").toUpperCase();
      if (!/^[A-Z#]{5}$/.test(line)) return null;
      grid += line;
    }
    var blocks = [];
    for (var i = 0; i < CELLS; i++) {
      if (grid.charAt(i) === "#") {
        if (CORNERS.indexOf(i) === -1) return null;
        blocks.push(i);
      }
    }
    var built = buildEntries(grid);
    var across = built.across;
    var down = built.down;
    if (across.length !== 5 || down.length !== 5) return null;
    if (!Array.isArray(raw.a) || raw.a.length !== 5 || !Array.isArray(raw.d) || raw.d.length !== 5) return null;

    var aCount = {};
    var dCount = {};
    var white = 0;
    across.forEach(function (e) {
      if (e.cells.length < 3) return;
      e.cells.forEach(function (c) { aCount[c] = (aCount[c] || 0) + 1; });
    });
    down.forEach(function (e) {
      if (e.cells.length < 3) return;
      e.cells.forEach(function (c) { dCount[c] = (dCount[c] || 0) + 1; });
    });
    for (var c = 0; c < CELLS; c++) {
      if (grid.charAt(c) === "#") continue;
      white += 1;
      if (aCount[c] !== 1 || dCount[c] !== 1) return null;
    }
    if (white !== CELLS - blocks.length) return null;

    across.sort(function (x, y) { return x.cells[0] - y.cells[0]; });
    down.sort(function (x, y) { return x.cells[0] - y.cells[0]; });
    var numbers = numberEntries(across, down, blocks);
    var seen = {};
    var all = across.concat(down);
    for (var e = 0; e < all.length; e++) {
      var entry = all[e];
      if (entry.cells.length < 3 || entry.cells.length > SIZE) return null;
      entry.word = entry.cells.map(function (x) { return grid.charAt(x); }).join("");
      if (seen[entry.word]) return null;
      seen[entry.word] = true;
    }
    across.forEach(function (x, k) {
      x.index = k;
      x.num = numbers[x.cells[0]] || 0;
      x.clue = String(raw.a[k] == null ? "" : raw.a[k]).trim();
    });
    down.forEach(function (x, k) {
      x.index = k;
      x.num = numbers[x.cells[0]] || 0;
      x.clue = String(raw.d[k] == null ? "" : raw.d[k]).trim();
    });
    for (var q = 0; q < all.length; q++) if (!all[q].clue) return null;
    return {
      rows: raw.rows.map(function (s) { return String(s).toUpperCase(); }),
      grid: grid,
      solution: grid,
      blocks: blocks,
      numbers: numbers,
      across: across,
      down: down
    };
  }

  for (var rr = 0; rr < RAW.length; rr++) {
    var parsed = parsePuzzle(RAW[rr]);
    if (parsed) PUZZLES.push(parsed);
  }

  /* Day to puzzle: each block of N days uses every puzzle once, in an order shuffled by a
     seed from the block number. No puzzle repeats until all N puzzles have had a turn. */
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
    return PUZZLES[puzzleIndexFor(day)];
  }

  /* ---------- entries and cells ---------- */

  function entryAt(puz, cell, dir) {
    if (!puz) return null;
    var list = dir === "D" ? puz.down : puz.across;
    for (var i = 0; i < list.length; i++) {
      if (list[i].cells.indexOf(cell) !== -1) return list[i];
    }
    return null;
  }

  function isBlock(puz, cell) {
    return !puz || cell < 0 || cell >= CELLS || puz.grid.charAt(cell) === "#";
  }

  function firstWhite(puz) {
    if (!puz) return -1;
    for (var i = 0; i < CELLS; i++) if (!isBlock(puz, i)) return i;
    return -1;
  }

  /* Where typing starts in an entry: its first empty square, else its first square that is
     not revealed, else its first square. */
  function firstOpen(entry, game) {
    var i, c;
    for (i = 0; i < entry.cells.length; i++) {
      c = entry.cells[i];
      if (game.letters[c] === "") return c;
    }
    for (i = 0; i < entry.cells.length; i++) {
      c = entry.cells[i];
      if (game.revealed.indexOf(c) === -1) return c;
    }
    return entry.cells[0];
  }

  /* ---------- timer ---------- */

  function startClock(game, now) {
    if (!game || game.done || game.since) return;
    game.since = now;
  }

  function stopClock(game, now) {
    if (!game || !game.since) return;
    game.elapsed += Math.max(0, now - game.since);
    game.since = 0;
  }

  function elapsedMs(game, now) {
    if (!game) return 0;
    return game.elapsed + (game.since ? Math.max(0, now - game.since) : 0);
  }

  function formatTime(ms) {
    var t = Math.floor(Math.max(0, ms || 0) / 1000);
    var m = Math.floor(t / 60);
    var s = t % 60;
    return m + ":" + pad2(s);
  }

  /* ---------- game state ---------- */

  function makeGame(puz, day) {
    return {
      day: day,
      key: keyForDay(day),
      letters: new Array(CELLS).fill(""),
      revealed: [],
      wrong: [],
      dir: "A",
      sel: firstWhite(puz),
      usedCheck: false,
      usedReveal: false,
      elapsed: 0,
      since: 0,
      done: false,
      won: false,
      clean: false
    };
  }

  function isFilledCorrect(puz, game) {
    for (var i = 0; i < CELLS; i++) {
      if (puz.grid.charAt(i) === "#") continue;
      if (game.letters[i] !== puz.solution.charAt(i)) return false;
    }
    return true;
  }

  /* Stop the clock and mark the game won when every white cell holds the right letter. */
  function finishIfSolved(puz, game, now) {
    if (game.done || !isFilledCorrect(puz, game)) return false;
    stopClock(game, now);
    game.done = true;
    game.won = true;
    game.clean = !game.usedCheck && !game.usedReveal;
    game.wrong = [];
    return true;
  }

  /* Type a letter into the selected cell. Returns { ok, won, jumped }.
     At the end of an entry, typing jumps to the crossing entry through that shared square. */
  function inputLetter(game, puz, ch, now) {
    if (!puz || !game || game.done) return { ok: false, won: false, jumped: false };
    ch = String(ch || "").toUpperCase();
    if (!/^[A-Z]$/.test(ch)) return { ok: false, won: false, jumped: false };
    var cell = game.sel;
    if (isBlock(puz, cell)) return { ok: false, won: false, jumped: false };
    startClock(game, now);
    game.letters[cell] = ch;
    if (ch === puz.solution.charAt(cell)) {
      var r = game.revealed.indexOf(cell);
      if (r !== -1) game.revealed.splice(r, 1);
    }
    game.wrong = game.wrong.filter(function (c) { return c !== cell; });

    var won = finishIfSolved(puz, game, now);
    var jumped = false;
    if (!won) {
      var entry = entryAt(puz, cell, game.dir);
      if (entry) {
        var pos = entry.cells.indexOf(cell);
        if (pos === entry.cells.length - 1) {
          var otherDir = game.dir === "A" ? "D" : "A";
          var cross = entryAt(puz, cell, otherDir);
          if (cross && cross !== entry) {
            game.dir = otherDir;
            game.sel = firstOpen(cross, game);
            jumped = true;
          }
        } else {
          game.sel = entry.cells[pos + 1];
        }
      }
    }
    return { ok: true, won: won, jumped: jumped };
  }

  /* Backspace: clear the letter in the selected cell, then step back one cell.
     An empty cell just steps back. Revealed letters stay. */
  function backspace(game, puz) {
    if (!puz || !game || game.done) return false;
    var cell = game.sel;
    if (isBlock(puz, cell)) return false;
    var entry = entryAt(puz, cell, game.dir);
    if (!entry) return false;
    var pos = entry.cells.indexOf(cell);
    if (game.letters[cell] !== "" && game.revealed.indexOf(cell) === -1) {
      game.letters[cell] = "";
      game.wrong = game.wrong.filter(function (c) { return c !== cell; });
    }
    if (pos > 0) game.sel = entry.cells[pos - 1];
    return true;
  }

  /* Arrow keys: move one square in that way, skipping blocks, and set the direction to match. */
  function move(game, puz, key) {
    if (!puz || !game || game.done) return false;
    var cell = game.sel;
    if (isBlock(puz, cell)) return false;
    var dr = 0, dc = 0;
    if (key === "ArrowLeft") dc = -1;
    else if (key === "ArrowRight") dc = 1;
    else if (key === "ArrowUp") dr = -1;
    else if (key === "ArrowDown") dr = 1;
    else return false;
    var wantDir = dr !== 0 ? "D" : "A";
    if (entryAt(puz, cell, wantDir)) game.dir = wantDir;
    var r = rowOf(cell), c = colOf(cell);
    for (;;) {
      r += dr; c += dc;
      if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) break;
      var next = r * SIZE + c;
      if (!isBlock(puz, next)) { game.sel = next; break; }
    }
    return true;
  }

  /* Tap the selected cell again, or press the direction control: swap Across and Down. */
  function toggleDir(game, puz) {
    if (!puz || !game || isBlock(puz, game.sel)) return false;
    var other = game.dir === "A" ? "D" : "A";
    if (!entryAt(puz, game.sel, other)) return false;
    game.dir = other;
    return true;
  }

  /* Tap a cell: select it. A second tap on the same cell switches direction. */
  function selectCell(game, puz, cell, allowToggle) {
    if (!puz || !game || isBlock(puz, cell)) return false;
    if (cell === game.sel && allowToggle !== false) return toggleDir(game, puz);
    game.sel = cell;
    if (!entryAt(puz, cell, game.dir)) game.dir = game.dir === "A" ? "D" : "A";
    return true;
  }

  /* Tap a clue: select that entry and move to its first open square. */
  function selectEntry(game, puz, dir, index) {
    if (!puz || !game) return false;
    var list = dir === "D" ? puz.down : puz.across;
    var entry = list[index];
    if (!entry) return false;
    game.dir = dir === "D" ? "D" : "A";
    game.sel = firstOpen(entry, game);
    return true;
  }

  /* ---------- check and reveal ---------- */

  function check(game, puz) {
    if (!puz || !game || game.done) return { ok: false, count: 0 };
    game.usedCheck = true;
    var wrong = [];
    for (var i = 0; i < CELLS; i++) {
      if (puz.grid.charAt(i) === "#") continue;
      if (game.letters[i] !== "" && game.letters[i] !== puz.solution.charAt(i) && game.revealed.indexOf(i) === -1) {
        wrong.push(i);
      }
    }
    game.wrong = wrong;
    return { ok: true, count: wrong.length };
  }

  function revealCells(game, puz, cells, now) {
    if (!puz || !game || game.done) return { ok: false, won: false };
    var any = false;
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      if (isBlock(puz, c)) continue;
      var want = puz.solution.charAt(c);
      if (game.letters[c] === want && game.revealed.indexOf(c) !== -1) continue;
      game.letters[c] = want;
      if (game.revealed.indexOf(c) === -1) game.revealed.push(c);
      game.wrong = game.wrong.filter(function (x) { return x !== c; });
      any = true;
    }
    if (!any) return { ok: false, won: false };
    game.usedReveal = true;
    var won = finishIfSolved(puz, game, now);
    return { ok: true, won: won };
  }

  function revealCell(game, puz, cell, now) {
    if (isBlock(puz, cell)) return { ok: false, won: false };
    return revealCells(game, puz, [cell], now);
  }

  function revealEntry(game, puz, dir, now) {
    if (!puz || !game) return { ok: false, won: false };
    var entry = entryAt(puz, game.sel, dir || game.dir);
    if (!entry) return { ok: false, won: false };
    return revealCells(game, puz, entry.cells, now);
  }

  function revealAll(game, puz, now) {
    var cells = [];
    for (var i = 0; i < CELLS; i++) if (!isBlock(puz, i)) cells.push(i);
    return revealCells(game, puz, cells, now);
  }

  /* ---------- share ---------- */

  function shareText(day, game, puz) {
    var head = "Daily Mini #" + day;
    var line = formatTime(game.elapsed) + " \u00b7 " + (game.clean ? "clean" : "with help");
    var rows = [];
    var fill = game.clean ? GREEN : YELLOW;
    for (var r = 0; r < SIZE; r++) {
      var s = "";
      for (var c = 0; c < SIZE; c++) {
        s += puz.grid.charAt(r * SIZE + c) === "#" ? BLACK : fill;
      }
      rows.push(s);
    }
    return head + "\n" + line + "\n" + rows.join("\n");
  }

  /* ---------- stats & save ---------- */

  function defaultStats() {
    return { played: 0, wins: 0, cleanWins: 0, current: 0, best: 0, lastWinDay: 0, lastPlayedDay: 0, bestTime: 0 };
  }

  function defaultSave() {
    return { v: 1, stats: defaultStats(), game: null, helpSeen: false };
  }

  function fixStats(s) {
    var d = defaultStats();
    if (!s || typeof s !== "object") return d;
    d.played = Math.max(0, s.played | 0);
    d.wins = Math.max(0, s.wins | 0);
    d.cleanWins = Math.max(0, s.cleanWins | 0);
    d.current = Math.max(0, s.current | 0);
    d.best = Math.max(0, s.best | 0);
    d.lastWinDay = s.lastWinDay | 0;
    d.lastPlayedDay = s.lastPlayedDay | 0;
    d.bestTime = Math.max(0, +s.bestTime || 0);
    if (d.cleanWins > d.wins) d.cleanWins = d.wins;
    if (d.wins > d.played) d.wins = d.played;
    if (d.best < d.current) d.best = d.current;
    return d;
  }

  /* A win counts once per day. A win with help counts as played and won, but it is not a
     clean solve: it does not move the streak or the best time. */
  function recordWin(stats, day, game) {
    if (stats.lastWinDay === day) return stats;
    stats.wins += 1;
    if (game.clean) {
      stats.cleanWins += 1;
      stats.current = stats.lastWinDay === day - 1 ? stats.current + 1 : 1;
      stats.lastWinDay = day;
      if (stats.current > stats.best) stats.best = stats.current;
      var ms = Math.round(game.elapsed);
      if (ms > 0 && (!stats.bestTime || ms < stats.bestTime)) stats.bestTime = ms;
    }
    return stats;
  }

  function winPercent(stats) {
    if (!stats.played) return 0;
    return Math.round((stats.wins / stats.played) * 100);
  }

  function fixGame(g, day, puz, now) {
    if (!g || typeof g !== "object") return null;
    if (g.day !== day || g.key !== keyForDay(day)) return null;
    if (!Array.isArray(g.letters) || g.letters.length !== CELLS) return null;
    var out = makeGame(puz, day);
    var i;
    for (i = 0; i < CELLS; i++) {
      if (isBlock(puz, i)) { out.letters[i] = ""; continue; }
      var ch = String(g.letters[i] == null ? "" : g.letters[i]).toUpperCase();
      if (ch !== "" && !/^[A-Z]$/.test(ch)) return null;
      out.letters[i] = ch;
    }
    if (Array.isArray(g.revealed)) {
      for (i = 0; i < g.revealed.length; i++) {
        var rc = g.revealed[i];
        if (typeof rc !== "number" || isBlock(puz, rc) || out.revealed.indexOf(rc) !== -1) continue;
        out.revealed.push(rc);
        out.letters[rc] = puz.solution.charAt(rc);
      }
    }
    if (Array.isArray(g.wrong)) {
      for (i = 0; i < g.wrong.length; i++) {
        var wc = g.wrong[i];
        if (typeof wc !== "number" || isBlock(puz, wc) || out.wrong.indexOf(wc) !== -1) continue;
        if (out.revealed.indexOf(wc) !== -1) continue;
        if (out.letters[wc] === "" || out.letters[wc] === puz.solution.charAt(wc)) continue;
        out.wrong.push(wc);
      }
    }
    out.dir = g.dir === "D" ? "D" : "A";
    if (typeof g.sel === "number" && !isBlock(puz, g.sel)) out.sel = g.sel;
    out.usedCheck = !!g.usedCheck;
    out.usedReveal = !!g.usedReveal;
    out.elapsed = Math.max(0, Math.round(+g.elapsed || 0));
    var since = Math.round(+g.since || 0);
    out.since = since > 0 ? ((now && since > now) ? now : since) : 0;

    if (isFilledCorrect(puz, out)) {
      stopClock(out, now || Date.now());
      out.done = true;
      out.won = true;
      out.clean = !out.usedCheck && !out.usedReveal;
      out.wrong = [];
    }
    return out;
  }

  var memorySave = null;

  function loadSave(day, puz, now) {
    var ts = now || Date.now();
    var raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { raw = null; }
    if (!raw && memorySave) return memorySave;
    var data = null;
    if (raw) { try { data = JSON.parse(raw); } catch (e) { data = null; } }
    var out = defaultSave();
    if (data && typeof data === "object") {
      out.stats = fixStats(data.stats);
      out.helpSeen = !!data.helpSeen;
      out.game = fixGame(data.game, day, puz, ts);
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

  window.MiniCore = {
    SAVE_KEY: SAVE_KEY,
    SIZE: SIZE,
    CELLS: CELLS,
    GREEN: GREEN,
    YELLOW: YELLOW,
    BLACK: BLACK,
    puzzleCount: function () { return PUZZLES.length; },
    keyForDay: keyForDay,
    dayForKey: dayForKey,
    dayNumber: dayNumber,
    hashDay: hashDay,
    puzzleFor: puzzleFor,
    puzzleIndexFor: puzzleIndexFor,
    isBlock: isBlock,
    firstWhite: firstWhite,
    entryAt: entryAt,
    makeGame: makeGame,
    isFilledCorrect: isFilledCorrect,
    inputLetter: inputLetter,
    backspace: backspace,
    move: move,
    toggleDir: toggleDir,
    selectCell: selectCell,
    selectEntry: selectEntry,
    check: check,
    revealCell: revealCell,
    revealEntry: revealEntry,
    revealAll: revealAll,
    startClock: startClock,
    stopClock: stopClock,
    elapsedMs: elapsedMs,
    formatTime: formatTime,
    shareText: shareText,
    defaultStats: defaultStats,
    recordWin: recordWin,
    winPercent: winPercent,
    loadSave: loadSave,
    writeSave: writeSave,
    getTestDate: getTestDate,
    setTestDate: setTestDate,
    todayKey: todayKey,
    getDay: getDay
  };
})();
