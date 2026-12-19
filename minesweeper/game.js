/* Daily Minesweeper core: calendar, weekday levels, deterministic mine layout, rules, save data.
   No DOM here. game-ui.js draws it, /tmp tests and the browser tests call MinesweeperCore. */
(function (global) {
  "use strict";

  var SAVE_KEY = "minesweeperSave_v1";
  var DAY_MS = 86400000;
  // Puzzle #1 is Thursday 1 January 2026, the same calendar as Daily Sudoku.
  var EPOCH = Math.round((Date.UTC(2026, 0, 1) - Date.UTC(1970, 0, 1)) / DAY_MS);
  var LEVELS = ["easy", "medium", "hard", "expert"];
  var LEVEL_NAMES = { easy: "Easy", medium: "Medium", hard: "Hard", expert: "Expert" };
  // Level sizes. Medium and hard are 12 square so the cells stay big on a phone; Sunday is the full 16 square expert board.
  var LEVEL_DEFS = {
    easy: { rows: 9, cols: 9, mines: 10 },
    medium: { rows: 12, cols: 12, mines: 22 },
    hard: { rows: 12, cols: 12, mines: 30 },
    expert: { rows: 16, cols: 16, mines: 56 }
  };
  // Monday 0 ... Sunday 6. Mon/Tue Easy, Wed/Thu Medium, Fri/Sat Hard, Sun Expert.
  var WEEK_LEVELS = ["easy", "easy", "medium", "medium", "hard", "hard", "expert"];
  var MAX_TIME = 864000000; // 10 days in ms, a cap for clock jumps
  var MAX_SOLVED_TIME = 864000; // seconds
  var MAX_GAMES = 20;
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  var mem = null;
  var state = null;
  var liveGames = {}; // live boards for this session, keyed by day number; mem.games holds plain saved data
  var opened = false;
  var testDate = null;
  var lastTickAt = 0;

  /* ---------- calendar ---------- */

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function dateFromString(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
    if (!m) return null;
    var y = +m[1], mo = +m[2] - 1, d = +m[3];
    var t = new Date(y, mo, d, 12, 0, 0);
    if (t.getFullYear() !== y || t.getMonth() !== mo || t.getDate() !== d) return null;
    return t;
  }

  function dayOfDate(t) {
    return Math.round((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.UTC(1970, 0, 1)) / DAY_MS);
  }

  // Calendar numbers count local days from 1 January 2026, which is puzzle #1.
  function numberFor(t) {
    var m = Math.floor((t.getTime() - t.getTimezoneOffset() * 60000) / DAY_MS);
    return m - EPOCH + 1;
  }

  function todayDate() { return testDate || new Date(); }
  function todayNumber() { return numberFor(todayDate()); }
  function todayString() { var t = todayDate(); return t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate()); }

  function dateFor(num) {
    var u = new Date(Date.UTC(2026, 0, 1) + (num - 1) * DAY_MS);
    return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), 12, 0, 0);
  }

  // Monday 0 ... Sunday 6.
  function weekdayOf(num) { return ((3 + num - 1) % 7 + 7) % 7; }
  function levelOf(num) { return WEEK_LEVELS[weekdayOf(num)]; }
  function levelDef(level) { return LEVEL_DEFS[level] || LEVEL_DEFS.easy; }
  function levelName(level) { return LEVEL_NAMES[level] || "Easy"; }

  function shortDate(num) {
    var t = dateFor(num);
    var d = DAYS[t.getDay()];
    return d.slice(0, 3) + " " + t.getDate() + " " + MONTHS[t.getMonth()].slice(0, 3);
  }
  function longDate(num) {
    var t = dateFor(num);
    return DAYS[t.getDay()] + ", " + MONTHS[t.getMonth()] + " " + t.getDate() + ", " + t.getFullYear();
  }

  /* ---------- seeded mine layout ---------- */

  function seedFor(num) {
    var x = (Math.imul((num | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ 0x27d4eb2f) >>> 0;
    x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d) >>> 0;
    x ^= x >>> 12; x = Math.imul(x, 0x297a2d39) >>> 0;
    x ^= x >>> 15;
    return x >>> 0;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Mines for a day: a seeded shuffle of all cells, then mines are taken from it while skipping a 5 by 5
  // safe box around the first tap (clipped to the board). So the first tap always has zero adjacent mines
  // and opens a clear area. The layout depends only on (day number, first tap), never on player actions.
  function layMines(num, rows, cols, mines, firstIndex) {
    var size = rows * cols;
    var isMine = new Uint8Array(size);
    if (!(firstIndex >= 0) || firstIndex >= size) firstIndex = 0;
    var r0 = Math.floor(firstIndex / cols), c0 = firstIndex % cols;
    var safe = new Uint8Array(size);
    for (var rr = r0 - 2; rr <= r0 + 2; rr++) {
      if (rr < 0 || rr >= rows) continue;
      for (var cc = c0 - 2; cc <= c0 + 2; cc++) {
        if (cc < 0 || cc >= cols) continue;
        safe[rr * cols + cc] = 1;
      }
    }
    var rnd = mulberry32(seedFor(num));
    var order = [];
    for (var i = 0; i < size; i++) order.push(i);
    for (var j = size - 1; j > 0; j--) {
      var k = Math.floor(rnd() * (j + 1));
      var tmp = order[j]; order[j] = order[k]; order[k] = tmp;
    }
    var placed = 0;
    for (var a = 0; a < size && placed < mines; a++) {
      var idx = order[a];
      if (safe[idx]) continue;
      isMine[idx] = 1; placed++;
    }
    // Fallback for tiny boards: fill from the remaining cells, the first cell last.
    for (var b = 0; b < size && placed < mines; b++) {
      var id2 = order[b];
      if (isMine[id2] || id2 === firstIndex) continue;
      isMine[id2] = 1; placed++;
    }
    if (placed < mines && !isMine[firstIndex]) { isMine[firstIndex] = 1; placed++; }
    return isMine;
  }

  /* ---------- game state ---------- */

  function neighbors(g, i, fn) {
    var r = Math.floor(i / g.cols), c = i % g.cols;
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        var rr = r + dr, cc = c + dc;
        if (rr < 0 || rr >= g.rows || cc < 0 || cc >= g.cols) continue;
        fn(rr * g.cols + cc);
      }
    }
  }

  function adjacentMines(g, i) {
    if (!g.isMine) return 0;
    var n = 0;
    neighbors(g, i, function (j) { if (g.isMine[j]) n++; });
    return n;
  }

  function adjacentFlags(g, i) {
    var n = 0;
    neighbors(g, i, function (j) { if (g.flag[j]) n++; });
    return n;
  }

  function freshGame(num) {
    var level = levelOf(num), def = levelDef(level), size = def.rows * def.cols;
    return {
      num: num, level: level, rows: def.rows, cols: def.cols, mines: def.mines,
      isMine: null, open: new Uint8Array(size), flag: new Uint8Array(size),
      minesLaid: false, firstIndex: -1,
      selected: Math.floor(def.rows / 2) * def.cols + Math.floor(def.cols / 2),
      elapsed: 0, started: false, running: false,
      status: "playing", exploded: -1
    };
  }

  function countFlags(g) {
    var n = 0;
    for (var i = 0; i < g.flag.length; i++) if (g.flag[i]) n++;
    return n;
  }

  function allSafeOpen(g) {
    if (!g.isMine) return false;
    for (var i = 0; i < g.open.length; i++) if (!g.isMine[i] && !g.open[i]) return false;
    return true;
  }

  // Open one safe cell; if it has no adjacent mines, open its neighbours too, and keep going.
  function floodOpen(g, start) {
    var stack = [start], opened = 0;
    while (stack.length) {
      var i = stack.pop();
      if (g.open[i] || g.flag[i] || g.isMine[i]) continue;
      g.open[i] = 1; opened++;
      if (adjacentMines(g, i) === 0) {
        (function (cell) {
          neighbors(g, cell, function (j) {
            if (!g.open[j] && !g.flag[j] && !g.isMine[j]) stack.push(j);
          });
        })(i);
      }
    }
    return opened;
  }

  function startTimer(g) {
    if (g.status !== "playing") return;
    if (!g.started) {
      g.started = true; g.running = true; g.elapsed = 0; lastTickAt = Date.now();
    } else if (g.running) {
      lastTickAt = Date.now();
    }
  }

  function finishWin(g) {
    g.status = "won"; g.running = false;
    for (var i = 0; i < g.open.length; i++) if (g.isMine[i]) g.flag[i] = 1;
    var time = Math.floor(g.elapsed / 1000);
    var prev = mem.solved[g.num];
    if (!prev || time < prev.time) mem.solved[g.num] = { time: time, level: g.level };
    var best = mem.best[g.level];
    if (!best || time < best) mem.best[g.level] = time;
    return time;
  }

  function lose(i) {
    var g = state;
    g.status = "lost"; g.running = false; g.exploded = i; g.open[i] = 1;
    api.flush();
    return { ok: true, kind: "mine", lost: true, index: i };
  }

  // Opening a closed cell. Opening an open number chords: when the flags around it equal its number,
  // its other neighbours open (a wrong flag can lose the game).
  function openAt(i) {
    var g = state;
    if (!g) return { ok: false, reason: "none" };
    if (g.status !== "playing") return { ok: false, reason: "over" };
    if (typeof i !== "number" || Math.floor(i) !== i || i < 0 || i >= g.rows * g.cols) return { ok: false, reason: "range" };
    if (g.open[i]) {
      var need = adjacentMines(g, i);
      if (need === 0) return { ok: false, reason: "zero" };
      if (adjacentFlags(g, i) !== need) return { ok: false, reason: "flags" };
      startTimer(g);
      var opened = 0, hit = -1;
      neighbors(g, i, function (j) {
        if (hit >= 0 || g.open[j] || g.flag[j]) return;
        if (g.isMine[j]) { hit = j; return; }
        opened += floodOpen(g, j);
      });
      g.selected = i;
      if (hit >= 0) return lose(hit);
      if (allSafeOpen(g)) { var t = finishWin(g); api.flush(); return { ok: true, kind: "chord", opened: opened, won: true, time: t }; }
      api.flush();
      return { ok: true, kind: "chord", opened: opened };
    }
    if (g.flag[i]) return { ok: false, reason: "flagged" };
    startTimer(g);
    if (!g.minesLaid) {
      g.isMine = layMines(g.num, g.rows, g.cols, g.mines, i);
      g.minesLaid = true; g.firstIndex = i;
    }
    g.selected = i;
    // Never on the first open, because the first tap is always safe. A later tap can hit a mine.
    if (g.isMine[i]) return lose(i);
    var count = floodOpen(g, i);
    if (allSafeOpen(g)) { var t2 = finishWin(g); api.flush(); return { ok: true, kind: "open", opened: count, won: true, time: t2 }; }
    api.flush();
    return { ok: true, kind: "open", opened: count };
  }

  function toggleFlag(i) {
    var g = state;
    if (!g) return { ok: false, reason: "none" };
    if (g.status !== "playing") return { ok: false, reason: "over" };
    if (typeof i !== "number" || Math.floor(i) !== i || i < 0 || i >= g.rows * g.cols) return { ok: false, reason: "range" };
    if (g.open[i]) return { ok: false, reason: "open" };
    startTimer(g);
    g.flag[i] = g.flag[i] ? 0 : 1;
    g.selected = i;
    api.flush();
    return { ok: true, kind: "flag", on: !!g.flag[i] };
  }

  function setSelected(i) {
    var g = state;
    if (!g || typeof i !== "number" || Math.floor(i) !== i || i < 0 || i >= g.rows * g.cols) return;
    g.selected = i;
  }

  function moveSelected(dr, dc) {
    var g = state;
    if (!g) return;
    var r = Math.floor(g.selected / g.cols) + dr, c = (g.selected % g.cols) + dc;
    r = Math.max(0, Math.min(g.rows - 1, r));
    c = Math.max(0, Math.min(g.cols - 1, c));
    g.selected = r * g.cols + c;
  }

  /* ---------- save data ---------- */

  function store() {
    try { return global.localStorage || null; } catch (e) { return null; }
  }

  function toInt(v, dflt, lo, hi) {
    v = typeof v === "number" && isFinite(v) ? Math.round(v) : dflt;
    if (v < lo) v = lo;
    if (v > hi) v = hi;
    return v;
  }

  function cleanList(list, size) {
    var out = [], seen = {};
    if (!Array.isArray(list)) return out;
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      if (typeof v !== "number" || Math.floor(v) !== v || v < 0 || v >= size || seen[v]) continue;
      seen[v] = 1; out.push(v);
    }
    return out;
  }

  function packGame(g) {
    var o = {
      rows: g.rows, cols: g.cols, mines: g.mines, minesLaid: g.minesLaid, firstIndex: g.firstIndex,
      open: [], flags: [], minesAt: [], selected: g.selected,
      elapsed: Math.round(g.elapsed), started: g.started, status: g.status
    };
    for (var i = 0; i < g.open.length; i++) {
      if (g.open[i]) o.open.push(i);
      if (g.flag[i]) o.flags.push(i);
    }
    if (g.isMine) for (var j = 0; j < g.isMine.length; j++) if (g.isMine[j]) o.minesAt.push(j);
    return o;
  }

  function cleanGame(num, raw) {
    if (!raw || typeof raw !== "object" || raw.status !== "playing") return null;
    var def = levelDef(levelOf(num)), size = def.rows * def.cols;
    if (raw.rows !== def.rows || raw.cols !== def.cols || raw.mines !== def.mines) return null;
    var g = freshGame(num);
    var open = cleanList(raw.open, size), flags = cleanList(raw.flags, size), minesAt = cleanList(raw.minesAt, size);
    for (var a = 0; a < flags.length; a++) if (open.indexOf(flags[a]) !== -1) return null; // a cell cannot be open and flagged
    for (var b = 0; b < open.length; b++) g.open[open[b]] = 1;
    for (var c = 0; c < flags.length; c++) g.flag[flags[c]] = 1;
    g.selected = toInt(raw.selected, g.selected, 0, size - 1);
    g.minesLaid = raw.minesLaid === true;
    g.started = raw.started === true;
    g.elapsed = g.started ? toInt(raw.elapsed, 0, 0, MAX_TIME) : 0;
    if (g.minesLaid) {
      if (minesAt.length !== def.mines) return null;
      if (typeof raw.firstIndex !== "number" || Math.floor(raw.firstIndex) !== raw.firstIndex) return null;
      g.firstIndex = toInt(raw.firstIndex, -1, -1, size - 1);
      if (g.firstIndex < 0 || open.indexOf(g.firstIndex) === -1 || flags.indexOf(g.firstIndex) !== -1) return null;
      g.isMine = new Uint8Array(size);
      for (var d = 0; d < minesAt.length; d++) g.isMine[minesAt[d]] = 1;
      if (g.isMine[g.firstIndex]) return null;
      var bad = false;
      neighbors(g, g.firstIndex, function (j) { if (g.isMine[j]) bad = true; });
      if (bad) return null; // the first tap must be a zero cell
      if (open.length < 1) return null;
    } else {
      if (open.length) return null;
      g.firstIndex = -1;
    }
    return g;
  }

  function cleanSave(raw) {
    var out = { active: 0, flagMode: false, sound: true, games: {}, solved: {}, best: { easy: 0, medium: 0, hard: 0, expert: 0 } };
    if (!raw || typeof raw !== "object") return out;
    out.active = toInt(raw.active, 0, 0, 100000000);
    out.flagMode = raw.flagMode === true;
    out.sound = raw.sound !== false;
    var solved = raw.solved && typeof raw.solved === "object" ? raw.solved : {};
    Object.keys(solved).forEach(function (k) {
      var n = +k;
      if (!(n >= 1) || Math.floor(n) !== n || n > 100000000) return;
      var r = solved[k];
      if (!r || typeof r !== "object") return;
      if (typeof r.time !== "number" || !isFinite(r.time)) return;
      var t = toInt(r.time, -1, 0, MAX_SOLVED_TIME);
      var lv = LEVELS.indexOf(r.level) >= 0 ? r.level : levelOf(n);
      out.solved[n] = { time: t, level: lv };
    });
    var best = raw.best && typeof raw.best === "object" ? raw.best : {};
    LEVELS.forEach(function (lv) { out.best[lv] = toInt(best[lv], 0, 0, MAX_SOLVED_TIME); });
    var games = raw.games && typeof raw.games === "object" ? raw.games : {};
    Object.keys(games).forEach(function (k) {
      var n = +k;
      if (!(n >= 1) || Math.floor(n) !== n || n > 100000000) return;
      var g = cleanGame(n, games[k]);
      if (g) out.games[n] = packGame(g); // mem.games always holds plain packed data
    });
    return out;
  }

  function pruneGames() {
    var nums = Object.keys(mem.games).map(Number).sort(function (a, b) { return a - b; });
    var keepActive = state ? state.num : mem.active;
    var t = todayNumber();
    while (nums.length > MAX_GAMES) {
      var drop = -1;
      for (var i = 0; i < nums.length; i++) {
        if (nums[i] !== keepActive && nums[i] !== t) { drop = i; break; }
      }
      if (drop < 0) break;
      delete mem.games[nums[drop]];
      nums.splice(drop, 1);
    }
  }

  function save() {
    if (!opened || !mem) return;
    try {
      if (state) {
        mem.active = state.num;
        if (state.status === "playing") mem.games[state.num] = packGame(state);
        else delete mem.games[state.num];
      }
      pruneGames();
      var s = store();
      if (!s) return;
      s.setItem(SAVE_KEY, JSON.stringify({
        v: 1, active: mem.active, flagMode: mem.flagMode, sound: mem.sound,
        games: mem.games, solved: mem.solved, best: mem.best
      }));
    } catch (e) { /* private mode or full storage: the game still plays */ }
  }

  function readSave() {
    try {
      var s = store();
      if (!s) return null;
      var raw = s.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function openSaved() {
    mem = cleanSave(readSave());
    opened = true;
    state = null;
    liveGames = {};
    var t = todayNumber();
    var n = mem.active;
    if (!(n >= 1) || n > t) n = t;
    if (n < 1) n = 1;
    // A past day is only opened if it is still in progress (picked from the archive); otherwise open today.
    if (n < t && !mem.games[n]) n = t;
    start(n);
  }

  function start(num) {
    if (!(num >= 1) || Math.floor(num) !== num) return state;
    if (state && state.num === num) return state;
    if (state) api.flush();
    var g = liveGames[num];
    if (!g && mem && mem.games[num]) {
      g = cleanGame(num, mem.games[num]);
      if (g) liveGames[num] = g; else delete mem.games[num];
    }
    state = g || freshGame(num);
    liveGames[num] = state;
    if (state.started && state.status === "playing") { state.running = true; lastTickAt = Date.now(); }
    if (mem) mem.active = num;
    return state;
  }

  // "Try again" on a lost or won day: clear the board and start the same day fresh. Solved days and best times stay.
  function restart() {
    if (!state) return null;
    var n = state.num;
    if (mem) delete mem.games[n];
    delete liveGames[n];
    state = freshGame(n);
    liveGames[n] = state;
    api.flush();
    return state;
  }

  // At local midnight, move a player who was on an older day to the new today.
  function checkDay() {
    if (!opened || !mem || !state) return false;
    var t = todayNumber();
    if (state.num >= t) return false;
    start(t);
    return true;
  }

  function setFlagMode(on) {
    if (!mem) return;
    mem.flagMode = !!on;
    api.flush();
  }
  function toggleFlagMode() { if (!mem) return false; mem.flagMode = !mem.flagMode; api.flush(); return mem.flagMode; }

  function setSound(on) {
    if (!mem) return;
    mem.sound = !!on;
    api.flush();
  }
  function toggleSound() { if (!mem) return false; mem.sound = !mem.sound; api.flush(); return mem.sound; }

  /* ---------- timer ---------- */

  function tick(now) {
    now = now || Date.now();
    var g = state;
    if (!g || !g.running) { lastTickAt = now; return; }
    var dt = now - lastTickAt;
    if (!(dt > 0)) { lastTickAt = now; return; }
    if (dt > 3600000) dt = 3600000; // ignore long sleep gaps
    lastTickAt = now;
    g.elapsed = Math.min(MAX_TIME, g.elapsed + dt);
  }

  function resume() {
    lastTickAt = Date.now();
    var g = state;
    if (g && g.started && g.status === "playing") g.running = true;
  }

  function seconds() { return state ? Math.floor(state.elapsed / 1000) : 0; }
  function formatTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  /* ---------- stats and archive ---------- */

  function solvedCount() { return mem ? Object.keys(mem.solved).length : 0; }

  // Consecutive solved days ending today, or ending yesterday when today is not solved yet.
  function streak() {
    if (!mem) return 0;
    var t = todayNumber();
    var day = mem.solved[t] ? t : t - 1;
    var n = 0;
    while (mem.solved[day]) { n++; day--; }
    return n;
  }

  function bestTime(level) { return (mem && mem.best && mem.best[level]) || 0; }

  function archive(count) {
    var out = [];
    if (!mem) return out;
    var t = todayNumber();
    count = count || 28;
    for (var n = t; n >= 1 && out.length < count; n--) {
      var rec = mem.solved[n];
      var g = mem.games[n];
      var lv = levelOf(n);
      var status = "fresh";
      if (rec) status = "solved";
      else if (g && g.status === "playing" && g.started) status = "playing";
      out.push({
        num: n, date: shortDate(n), longDate: longDate(n), weekday: DAYS[dateFor(n).getDay()], weekdayIndex: weekdayOf(n),
        level: lv, levelName: levelName(lv), solved: rec ? rec.time : -1,
        status: status, isToday: n === t
      });
    }
    return out;
  }

  /* ---------- test and debug hooks ---------- */

  function setTestDate(s) {
    if (s === null || s === undefined || s === "") { testDate = null; return true; }
    var d = dateFromString(s);
    if (!d) return false;
    testDate = d;
    return true;
  }

  var api = {
    SAVE_KEY: SAVE_KEY, EPOCH: EPOCH, LEVELS: LEVELS, LEVEL_NAMES: LEVEL_NAMES, LEVEL_DEFS: LEVEL_DEFS,
    WEEK_LEVELS: WEEK_LEVELS,
    dateFromString: dateFromString, numberFor: numberFor, dateFor: dateFor, todayNumber: todayNumber,
    todayString: todayString, weekdayOf: weekdayOf, levelOf: levelOf, levelDef: levelDef, levelName: levelName,
    shortDate: shortDate, longDate: longDate,
    seedFor: seedFor, layMines: layMines, adjacentMines: adjacentMines, adjacentFlags: adjacentFlags,
    openSaved: openSaved, start: start, restart: restart, openAt: openAt, toggleFlag: toggleFlag,
    setSelected: setSelected, moveSelected: moveSelected,
    checkDay: checkDay, setFlagMode: setFlagMode, toggleFlagMode: toggleFlagMode,
    setSound: setSound, toggleSound: toggleSound,
    tick: tick, resume: resume, seconds: seconds, formatTime: formatTime,
    archive: archive, solvedCount: solvedCount, streak: streak, bestTime: bestTime,
    state: function () { return state; },
    mem: function () { return mem; },
    countFlags: function () { return state ? countFlags(state) : 0; },
    flagsLeft: function () { return state ? state.mines - countFlags(state) : 0; },
    setTestDate: setTestDate,
    flush: function () { save(); }
  };

  global.MinesweeperCore = api;
})(typeof window !== "undefined" ? window : globalThis);
