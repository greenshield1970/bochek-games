/* Daily Nonogram core: picture clues, marks, line check, timer, daily calendar, stats and save data.
   No DOM here. game-ui.js draws it; the build tests and the browser tests call NonogramCore. */
(function (global) {
  "use strict";

  var DATA = global.NonogramPuzzles;
  if (!DATA) throw new Error("NonogramPuzzles must load before game.js");

  var SAVE_KEY = "nonogramSave_v1";
  var DAY_MS = 86400000;
  // Puzzle #1 is Thursday 1 January 2026, the same calendar as Daily Sudoku and Daily Minesweeper.
  var EPOCH = Math.round((Date.UTC(2026, 0, 1) - Date.UTC(1970, 0, 1)) / DAY_MS);
  var MAX_TIME = 864000000;      // 10 days in ms, a cap for clock jumps
  var MAX_SOLVED_TIME = 864000;  // seconds
  var MAX_GAMES = 24;
  var TOOLS = ["fill", "x", "clear"];
  var SIZES = [5, 10, 15];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  /* ---------- pictures and clues ---------- */

  function runsOf(line) {
    var out = [], n = 0;
    for (var i = 0; i < line.length; i++) {
      if (line[i]) n++;
      else if (n) { out.push(n); n = 0; }
    }
    if (n) out.push(n);
    return out;
  }

  function prepPicture(raw, index) {
    var rows = raw.rows.map(function (r) { return r.split(""); });
    var h = rows.length, w = rows[0].length;
    var fill = new Uint8Array(h * w);
    var colors = new Array(h * w);
    for (var r = 0; r < h; r++) {
      for (var c = 0; c < w; c++) {
        var ch = rows[r][c];
        var on = ch !== ".";
        fill[r * w + c] = on ? 1 : 0;
        colors[r * w + c] = on ? (DATA.PALETTE[ch] || "#172b45") : "";
      }
    }
    var rowClues = [], colClues = [];
    for (var rr = 0; rr < h; rr++) rowClues.push(runsOf(Array.prototype.slice.call(fill, rr * w, rr * w + w)));
    for (var cc = 0; cc < w; cc++) {
      var col = [];
      for (var r2 = 0; r2 < h; r2++) col.push(fill[r2 * w + cc]);
      colClues.push(runsOf(col));
    }
    return {
      id: raw.id, name: raw.name, pack: raw.pack || "", index: index,
      rows: raw.rows.slice(), h: h, w: w, size: h, fill: fill, colors: colors,
      rowClues: rowClues, colClues: colClues
    };
  }

  var PICTURES = DATA.PICTURES.map(prepPicture);
  var PACKS = DATA.PACKS.map(function (p, i) { return { id: p.id, name: p.name, level: p.level, size: p.size, blurb: p.blurb, index: i }; });
  var BY_ID = {};
  PICTURES.forEach(function (p) { BY_ID[p.id] = p; });

  function pictureById(id) { return BY_ID[id] || null; }

  function picturesOfPack(packId) {
    return PICTURES.filter(function (p) { return p.pack === packId; });
  }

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

  // Calendar numbers count local days from 1 January 2026, which is puzzle #1.
  function numberFor(t) {
    var m = Math.floor((t.getTime() - t.getTimezoneOffset() * 60000) / DAY_MS);
    return m - EPOCH + 1;
  }

  function todayNumber() { return numberFor(testDate || new Date()); }
  function todayString() {
    var t = testDate || new Date();
    return t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate());
  }

  function dateFor(num) {
    var u = new Date(Date.UTC(2026, 0, 1) + (num - 1) * DAY_MS);
    return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), 12, 0, 0);
  }

  // Monday 0 ... Sunday 6.
  function weekdayOf(num) { return ((3 + num - 1) % 7 + 7) % 7; }

  function shortDate(num) {
    var t = dateFor(num);
    return DAYS[t.getDay()].slice(0, 3) + " " + t.getDate() + " " + MONTHS[t.getMonth()].slice(0, 3);
  }
  function longDate(num) {
    var t = dateFor(num);
    return DAYS[t.getDay()] + ", " + MONTHS[t.getMonth()] + " " + t.getDate() + ", " + t.getFullYear();
  }

  /* ---------- daily picture ---------- */
  // Monday to Saturday take turns through the 10x10 daily pool; Sunday takes turns through the 15x15 pool.
  // The pick depends only on the day number, so every player gets the same picture on the same day.

  function dailyPicture(num) {
    if (typeof num !== "number" || Math.floor(num) !== num || num < 1) return null;
    var pool, idx;
    if (weekdayOf(num) === 6) {
      pool = DATA.DAILY.fifteen;
      idx = Math.floor((num - 4) / 7);
    } else {
      pool = DATA.DAILY.ten;
      idx = num - 1;
    }
    idx = ((idx % pool.length) + pool.length) % pool.length;
    return BY_ID[pool[idx]] || null;
  }

  function dailySizeLabel(num) {
    return weekdayOf(num) === 6 ? "Sunday · 15×15" : "10×10";
  }

  /* ---------- boards ---------- */

  var mem = null;
  var state = null;
  var liveBoards = {}; // boards in this session, keyed by "p:<id>" or "d:<num>"
  var opened = false;
  var testDate = null;
  var lastTickAt = 0;

  function pictureForBoard(key) {
    if (key.indexOf("p:") === 0) return pictureById(key.slice(2));
    if (key.indexOf("d:") === 0) return dailyPicture(+key.slice(2));
    return null;
  }

  function makeBoard(key, pic, num) {
    var size = pic.h * pic.w;
    return {
      key: key, kind: key.charAt(0) === "d" ? "daily" : "picture", num: num || 0, pic: pic,
      rows: pic.h, cols: pic.w, fill: new Uint8Array(size),
      elapsed: 0, started: false, running: false, moves: 0, status: "playing",
      selected: Math.floor(pic.h / 2) * pic.w + Math.floor(pic.w / 2)
    };
  }

  function isSolvedWith(pic, fill) {
    for (var i = 0; i < pic.fill.length; i++) {
      var on = fill[i] === 1, want = pic.fill[i] === 1;
      if (on !== want) return false;
    }
    return true;
  }

  function isSolvedBoard(g) {
    return g ? isSolvedWith(g.pic, g.fill) : false;
  }

  function filledCount(g) {
    var n = 0;
    for (var i = 0; i < g.fill.length; i++) if (g.fill[i] === 1) n++;
    return n;
  }

  // A row or column is "done" when its filled cells match the picture exactly. A wrong line is never done.
  function lineDone(g, axis, index) {
    var pic = g.pic, w = g.cols, h = g.rows, i, r, c;
    if (axis === "row") {
      if (index < 0 || index >= h) return false;
      for (c = 0; c < w; c++) {
        i = index * w + c;
        if ((g.fill[i] === 1) !== (pic.fill[i] === 1)) return false;
      }
      return true;
    }
    if (index < 0 || index >= w) return false;
    for (r = 0; r < h; r++) {
      i = r * w + index;
      if ((g.fill[i] === 1) !== (pic.fill[i] === 1)) return false;
    }
    return true;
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
    var time = Math.max(1, Math.floor(g.elapsed / 1000));
    var size = g.pic.size;
    var notes = { time: time, newBest: false, isDaily: g.kind === "daily" };
    if (g.kind === "daily") {
      var prevD = mem.dailySolved[g.num];
      if (!prevD || time < prevD) { mem.dailySolved[g.num] = time; notes.newBest = true; }
    } else {
      var prevP = mem.solved[g.pic.id];
      if (!prevP || time < prevP) { mem.solved[g.pic.id] = time; notes.newBest = true; }
    }
    var prevS = mem.best[size] || 0;
    if (!prevS || time < prevS) mem.best[size] = time;
    // A won board is not kept as a game in progress.
    delete mem.games[g.key];
    delete liveBoards[g.key];
    if (mem.activeKey === g.key) mem.activeKey = "";
    return notes;
  }

  // Put a mark on one cell: 0 empty, 1 filled, 2 X. Same mark again changes nothing.
  function apply(i, mark) {
    var g = state;
    if (!g) return { ok: false, reason: "none" };
    if (g.status !== "playing") return { ok: false, reason: "over" };
    if (typeof i !== "number" || Math.floor(i) !== i || i < 0 || i >= g.rows * g.cols) return { ok: false, reason: "range" };
    if (mark !== 0 && mark !== 1 && mark !== 2) return { ok: false, reason: "mark" };
    if (g.fill[i] === mark) { g.selected = i; return { ok: true, changed: false }; }
    startTimer(g);
    g.fill[i] = mark;
    g.moves += 1;
    g.selected = i;
    if (isSolvedBoard(g)) {
      var notes = finishWin(g);
      save();
      notes.ok = true; notes.changed = true; notes.won = true;
      return notes;
    }
    save();
    return { ok: true, changed: true, won: false, mark: mark };
  }

  // What a tap or drag start does with the current tool: Fill toggles fill, X toggles X, Clear erases.
  function markForTool(tool, i) {
    var g = state;
    if (!g) return 0;
    if (tool === "clear") return 0;
    if (tool === "x") return g.fill[i] === 2 ? 0 : 2;
    return g.fill[i] === 1 ? 0 : 1;
  }

  function setSelected(i) {
    var g = state;
    if (!g || typeof i !== "number" || Math.floor(i) !== i || i < 0 || i >= g.rows * g.cols) return;
    g.selected = i;
  }

  function moveSelected(dr, dc) {
    var g = state;
    if (!g) return;
    var r = Math.max(0, Math.min(g.rows - 1, Math.floor(g.selected / g.cols) + dr));
    var c = Math.max(0, Math.min(g.cols - 1, (g.selected % g.cols) + dc));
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

  function packBoard(g) {
    var fill = "";
    for (var i = 0; i < g.fill.length; i++) fill += String(g.fill[i]);
    return {
      picId: g.pic.id, num: g.num, fill: fill, elapsed: Math.round(g.elapsed),
      started: g.started === true, selected: g.selected, moves: g.moves
    };
  }

  function cleanBoard(key, raw) {
    if (typeof key !== "string") return null;
    if (!(key.indexOf("p:") === 0 || key.indexOf("d:") === 0)) return null;
    var pic = pictureForBoard(key);
    if (!pic || !raw || typeof raw !== "object") return null;
    if (raw.picId !== pic.id) return null;
    var num = 0;
    if (key.indexOf("d:") === 0) {
      num = +key.slice(2);
      if (!(num >= 1) || Math.floor(num) !== num) return null;
      if (raw.num !== num) return null;
    }
    var size = pic.h * pic.w;
    if (typeof raw.fill !== "string" || raw.fill.length !== size) return null;
    var g = makeBoard(key, pic, num);
    for (var i = 0; i < size; i++) {
      var ch = raw.fill.charAt(i);
      if (ch !== "0" && ch !== "1" && ch !== "2") return null;
      g.fill[i] = +ch;
    }
    if (isSolvedWith(pic, g.fill)) return null; // a solved board is never a save in progress
    g.selected = toInt(raw.selected, g.selected, 0, size - 1);
    g.started = raw.started === true;
    g.elapsed = g.started ? toInt(raw.elapsed, 0, 0, MAX_TIME) : 0;
    g.moves = toInt(raw.moves, 0, 0, 1000000);
    return g;
  }

  function cleanTimes(raw, validKey) {
    var out = {};
    if (!raw || typeof raw !== "object") return out;
    Object.keys(raw).forEach(function (k) {
      if (!validKey(k)) return;
      var v = raw[k];
      if (typeof v !== "number" || !isFinite(v)) return;
      out[k] = toInt(v, 0, 1, MAX_SOLVED_TIME);
    });
    return out;
  }

  function cleanSave(raw) {
    var out = {
      activeKey: "", tool: "fill", lineCheck: false, sound: true,
      solved: {}, dailySolved: {}, best: { 5: 0, 10: 0, 15: 0 }, games: {}
    };
    if (!raw || typeof raw !== "object") return out;
    out.tool = TOOLS.indexOf(raw.tool) >= 0 ? raw.tool : "fill";
    out.lineCheck = raw.lineCheck === true;
    out.sound = raw.sound !== false;
    out.solved = cleanTimes(raw.solved, function (k) { return !!BY_ID[k]; });
    out.dailySolved = cleanTimes(raw.dailySolved, function (k) {
      var n = +k;
      return n >= 1 && Math.floor(n) === n && n <= 100000000;
    });
    var best = raw.best && typeof raw.best === "object" ? raw.best : {};
    SIZES.forEach(function (s) { out.best[s] = toInt(best[s], 0, 0, MAX_SOLVED_TIME); });
    var games = raw.games && typeof raw.games === "object" ? raw.games : {};
    Object.keys(games).forEach(function (k) {
      var g = cleanBoard(k, games[k]);
      if (g && Object.keys(out.games).length < MAX_GAMES + 8) out.games[k] = packBoard(g);
    });
    if (typeof raw.activeKey === "string" && out.games[raw.activeKey]) out.activeKey = raw.activeKey;
    return out;
  }

  function pruneGames() {
    var keys = Object.keys(mem.games);
    var keepActive = state && state.status === "playing" ? state.key : mem.activeKey;
    var todayD = "d:" + todayNumber();
    while (keys.length > MAX_GAMES) {
      var drop = -1;
      for (var i = 0; i < keys.length; i++) {
        if (keys[i] !== keepActive && keys[i] !== todayD) { drop = i; break; }
      }
      if (drop < 0) break;
      delete mem.games[keys[drop]];
      keys.splice(drop, 1);
    }
  }

  function save() {
    if (!opened || !mem) return;
    try {
      if (state) {
        if (state.status === "playing") mem.games[state.key] = packBoard(state);
        else delete mem.games[state.key];
      }
      pruneGames();
      var s = store();
      if (!s) return;
      s.setItem(SAVE_KEY, JSON.stringify({
        v: 1, activeKey: mem.activeKey, tool: mem.tool, lineCheck: mem.lineCheck, sound: mem.sound,
        solved: mem.solved, dailySolved: mem.dailySolved, best: mem.best, games: mem.games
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

  /* ---------- opening and starting boards ---------- */

  function startKey(key) {
    var pic = pictureForBoard(key);
    if (!pic) return null;
    if (state && state.key === key && state.status === "playing") return state;
    if (state && state.status === "playing") api.flush();
    var g = liveBoards[key];
    if (!g && mem && mem.games[key]) {
      g = cleanBoard(key, mem.games[key]);
      if (g) liveBoards[key] = g; else delete mem.games[key];
    }
    if (!g) {
      var num = key.indexOf("d:") === 0 ? +key.slice(2) : 0;
      g = makeBoard(key, pic, num);
      liveBoards[key] = g;
    }
    state = g;
    if (state.started && state.status === "playing") { state.running = true; lastTickAt = Date.now(); }
    mem.activeKey = key;
    save();
    return state;
  }

  function startPicture(id) { return BY_ID[id] ? startKey("p:" + id) : null; }
  function startDaily(num) {
    if (!(num >= 1) || Math.floor(num) !== num) return null;
    if (!dailyPicture(num)) return null;
    return startKey("d:" + num);
  }

  // Close the current board and go back to the album. A board in progress stays saved.
  function goAlbum() {
    if (state && state.status === "playing") save();
    if (mem) mem.activeKey = "";
    save();
    return true;
  }

  function openSaved() {
    mem = cleanSave(readSave());
    opened = true;
    state = null;
    liveBoards = {};
    if (mem.activeKey && mem.games[mem.activeKey]) {
      var g = cleanBoard(mem.activeKey, mem.games[mem.activeKey]);
      if (g) {
        liveBoards[mem.activeKey] = g;
        state = g;
        if (g.started) { g.running = true; lastTickAt = Date.now(); }
      } else {
        mem.activeKey = "";
      }
    } else {
      mem.activeKey = "";
    }
    return mem.activeKey;
  }

  // Continue the saved board after a reload (it is already the current board when openSaved found one).
  function hasSavedBoard() {
    return !!(mem && mem.activeKey && state && state.key === mem.activeKey && state.status === "playing");
  }

  // Start the current puzzle again from an empty grid. Solved marks and best times stay.
  function restart() {
    if (!state) return null;
    var key = state.key, pic = state.pic, num = state.num;
    var g = makeBoard(key, pic, num);
    liveBoards[key] = g;
    state = g;
    if (mem) { mem.activeKey = key; save(); }
    return g;
  }

  function setTool(tool) {
    if (!mem || TOOLS.indexOf(tool) < 0) return;
    mem.tool = tool;
    save();
  }

  function setLineCheck(on) { if (mem) { mem.lineCheck = !!on; save(); } }
  function toggleLineCheck() { if (!mem) return false; mem.lineCheck = !mem.lineCheck; save(); return mem.lineCheck; }

  function setSound(on) { if (mem) { mem.sound = !!on; save(); } }
  function toggleSound() { if (!mem) return false; mem.sound = !mem.sound; save(); return mem.sound; }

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
    if (state && state.started && state.status === "playing") state.running = true;
  }

  function seconds() { return state ? Math.floor(state.elapsed / 1000) : 0; }

  function formatTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  /* ---------- stats and archive ---------- */

  function solvedPictureIds() { return mem ? Object.keys(mem.solved) : []; }
  function solvedCount() { return solvedPictureIds().length; }
  function solvedInPack(packId) {
    if (!mem) return 0;
    var n = 0;
    picturesOfPack(packId).forEach(function (p) { if (mem.solved[p.id]) n++; });
    return n;
  }
  function packProgress(packId) {
    var list = picturesOfPack(packId);
    return { solved: solvedInPack(packId), total: list.length };
  }
  function dailySolvedCount() { return mem ? Object.keys(mem.dailySolved).length : 0; }

  // Consecutive solved daily puzzles ending today, or ending yesterday when today is not solved yet.
  function dailyStreak() {
    if (!mem) return 0;
    var t = todayNumber();
    var day = mem.dailySolved[t] ? t : t - 1;
    var n = 0;
    while (mem.dailySolved[day]) { n++; day--; }
    return n;
  }

  function bestForSize(size) { return (mem && mem.best && mem.best[size]) || 0; }

  function bestDaily() {
    if (!mem) return 0;
    var bt = 0;
    Object.keys(mem.dailySolved).forEach(function (k) {
      var v = mem.dailySolved[k];
      if (v && (!bt || v < bt)) bt = v;
    });
    return bt;
  }

  // The last days, newest first, with picture, size and status.
  function archive(count) {
    var out = [];
    if (!mem) return out;
    var t = todayNumber();
    count = count || 28;
    for (var n = t; n >= 1 && out.length < count; n--) {
      var pic = dailyPicture(n);
      if (!pic) continue;
      var rec = mem.dailySolved[n];
      var g = mem.games["d:" + n];
      var status = rec ? "solved" : (g ? "playing" : "fresh");
      out.push({
        num: n, date: shortDate(n), longDate: longDate(n), weekday: DAYS[dateFor(n).getDay()],
        sizeLabel: dailySizeLabel(n), pictureName: pic.name, picId: pic.id,
        solved: rec ? rec : -1, status: status, isToday: n === t
      });
    }
    return out;
  }

  /* ---------- test hooks ---------- */

  function setTestDate(s) {
    if (s === null || s === undefined || s === "") { testDate = null; return true; }
    var d = dateFromString(s);
    if (!d) return false;
    testDate = d;
    return true;
  }

  var api = {
    SAVE_KEY: SAVE_KEY, PACKS: PACKS, PICTURES: PICTURES, PALETTE: DATA.PALETTE, DAILY: DATA.DAILY,
    TOOLS: TOOLS, SIZES: SIZES, EPOCH: EPOCH, MAX_GAMES: MAX_GAMES,
    pictureById: pictureById, picturesOfPack: picturesOfPack,
    dateFromString: dateFromString, numberFor: numberFor, dateFor: dateFor, todayNumber: todayNumber,
    todayString: todayString, weekdayOf: weekdayOf, shortDate: shortDate, longDate: longDate,
    dailyPicture: dailyPicture, dailySizeLabel: dailySizeLabel,
    openSaved: openSaved, hasSavedBoard: hasSavedBoard, startPicture: startPicture, startDaily: startDaily,
    startKey: startKey, goAlbum: goAlbum, restart: restart,
    apply: apply, markForTool: markForTool, setSelected: setSelected, moveSelected: moveSelected,
    isSolvedBoard: isSolvedBoard, isSolvedWith: isSolvedWith, lineDone: lineDone, filledCount: filledCount,
    setTool: setTool, setLineCheck: setLineCheck, toggleLineCheck: toggleLineCheck,
    setSound: setSound, toggleSound: toggleSound,
    tick: tick, resume: resume, seconds: seconds, formatTime: formatTime,
    solvedCount: solvedCount, solvedPictureIds: solvedPictureIds, solvedInPack: solvedInPack, packProgress: packProgress,
    dailySolvedCount: dailySolvedCount, dailyStreak: dailyStreak, bestForSize: bestForSize, bestDaily: bestDaily,
    archive: archive, setTestDate: setTestDate,
    state: function () { return state; },
    mem: function () { return mem; },
    activeKey: function () { return mem ? mem.activeKey : ""; },
    flush: function () { save(); }
  };

  global.NonogramCore = api;
})(typeof window !== "undefined" ? window : globalThis);
