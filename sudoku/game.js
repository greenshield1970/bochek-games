/* Daily Sudoku core: puzzle pick by date, board rules, undo, hint, timer, stats and save.
   No DOM here. The puzzle bank lives in puzzles.js (window.SUDOKU_PUZZLES). */
(function (root) {
  "use strict";

  var SAVE_KEY = "sudokuSave_v1";
  var DAY_MS = 86400000;
  // Puzzle #1 is 2026-01-01, a Thursday.
  var EPOCH = Math.round((Date.UTC(2026, 0, 1) - Date.UTC(1970, 0, 1)) / DAY_MS);
  var BANK = Array.isArray(root.SUDOKU_PUZZLES) ? root.SUDOKU_PUZZLES : [];
  var LEVELS = { easy: "Easy", medium: "Medium", hard: "Hard", expert: "Expert" };
  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var HISTORY_MAX = 200;

  // Row, column, box and peers for each cell.
  var ROW = [], COL = [], BOX = [], PEERS = [];
  (function () {
    var i, j, list;
    for (i = 0; i < 81; i++) {
      ROW[i] = Math.floor(i / 9);
      COL[i] = i % 9;
      BOX[i] = Math.floor(ROW[i] / 3) * 3 + Math.floor(COL[i] / 3);
    }
    for (i = 0; i < 81; i++) {
      list = [];
      for (j = 0; j < 81; j++) {
        if (j !== i && (ROW[j] === ROW[i] || COL[j] === COL[i] || BOX[j] === BOX[i])) list.push(j);
      }
      PEERS[i] = list;
    }
  })();

  // ---- Dates and puzzle numbers ----

  var testDate = null; // "YYYY-MM-DD" for checking another day from the console

  function dateFromString(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3]);
  }
  function localDay(date) {
    var d = date || new Date();
    return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1970, 0, 1)) / DAY_MS);
  }
  function todayDate() {
    var t = testDate ? dateFromString(testDate) : null;
    return t || new Date();
  }
  function numberFor(date) {
    return localDay(date || todayDate()) - EPOCH + 1;
  }
  function today() {
    return numberFor(todayDate());
  }
  function dateFor(n) {
    var t = (EPOCH + n - 1) * DAY_MS;
    var d = new Date(t);
    return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  }
  function weekdayOf(n) {
    // Day 1 is a Thursday, so Thursday is index 3 with Monday at 0.
    return (((3 + n - 1) % 7) + 7) % 7;
  }
  function bankSize() {
    return BANK.length;
  }
  function bankIndex(n) {
    return ((n - 1) % BANK.length + BANK.length) % BANK.length;
  }
  function levelOf(n) {
    if (n < 1 || !BANK.length) return "";
    return BANK[bankIndex(n)].level || "";
  }
  function dateLabel(n) {
    var d = dateFor(n);
    return DAYS[weekdayOf(n)] + ", " + MONTHS[d.getMonth()] + " " + d.getDate();
  }

  // ---- Puzzle lookup ----

  var infoCache = {};

  function solveGiven(given) {
    var all = new Array(81);
    for (var k = 0; k < 81; k++) all[k] = given[k];
    var rm = new Array(9), cm = new Array(9), bm = new Array(9), k2;
    for (k2 = 0; k2 < 9; k2++) { rm[k2] = 0; cm[k2] = 0; bm[k2] = 0; }
    for (k2 = 0; k2 < 81; k2++) {
      var v = all[k2];
      if (v) {
        var b = 1 << v;
        rm[ROW[k2]] |= b; cm[COL[k2]] |= b; bm[BOX[k2]] |= b;
      }
    }
    function rec() {
      var best = -1, bestMask = 0, bestN = 10, i, n, m;
      for (i = 0; i < 81; i++) {
        if (all[i]) continue;
        var avail = (~(rm[ROW[i]] | cm[COL[i]] | bm[BOX[i]])) & 0x3fe;
        n = 0; m = avail;
        while (m) { m &= m - 1; n++; }
        if (n === 0) return false;
        if (n < bestN) { bestN = n; best = i; bestMask = avail; if (n === 1) break; }
      }
      if (best === -1) return true;
      var r = ROW[best], c = COL[best], bx = BOX[best];
      m = bestMask;
      while (m) {
        var bit = m & -m;
        m -= bit;
        all[best] = 31 - Math.clz32(bit);
        rm[r] |= bit; cm[c] |= bit; bm[bx] |= bit;
        if (rec()) return true;
        all[best] = 0;
        rm[r] ^= bit; cm[c] ^= bit; bm[bx] ^= bit;
      }
      return false;
    }
    rec();
    return all;
  }

  function infoFor(n) {
    if (n < 1 || !BANK.length) return null;
    if (infoCache[n]) return infoCache[n];
    var p = BANK[bankIndex(n)];
    var given = new Array(81), i;
    for (i = 0; i < 81; i++) given[i] = +p.p.charAt(i) || 0;
    var info = { given: given, solution: solveGiven(given), level: p.level };
    infoCache[n] = info;
    return info;
  }

  // ---- Save data ----

  function storage() {
    try { return root.localStorage || null; } catch (e) { return null; }
  }

  var mem = { active: 0, notesMode: false, games: {}, solved: {} };
  var state = null;
  var history = [];
  var lastTickAt = Date.now();

  function isInt(v) {
    return typeof v === "number" && isFinite(v) && Math.floor(v) === v;
  }
  function toInt(v, min, max, fallback) {
    var n = +v;
    if (!isFinite(n)) return fallback;
    n = Math.floor(n);
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function cleanGame(num, raw, info) {
    if (!info || !raw || typeof raw !== "object") return null;
    if (!Array.isArray(raw.values) || raw.values.length !== 81) return null;
    if (!Array.isArray(raw.notes) || raw.notes.length !== 81) return null;
    var values = new Array(81), notes = new Array(81), i, v, m;
    for (i = 0; i < 81; i++) {
      v = +raw.values[i];
      if (!isInt(v) || v < 0 || v > 9) return null;
      if (info.given[i]) {
        if (v !== info.given[i]) return null;
        values[i] = v;
        notes[i] = 0;
      } else {
        values[i] = v;
        m = +raw.notes[i];
        if (!isInt(m) || m < 0 || m > 511) return null;
        notes[i] = v ? 0 : m;
      }
    }
    var won = !!raw.won;
    var elapsed = +raw.elapsed;
    if (!isFinite(elapsed) || elapsed < 0) elapsed = 0;
    if (elapsed > 864000) elapsed = 864000;
    return {
      values: values,
      notes: notes,
      elapsed: elapsed,
      started: !!raw.started || won,
      mistakes: toInt(raw.mistakes, 0, 99999, 0),
      hints: toInt(raw.hints, 0, 99999, 0),
      won: won
    };
  }

  function cleanSave(raw) {
    var out = { active: 0, notesMode: false, games: {}, solved: {} };
    if (!raw || typeof raw !== "object") return out;
    out.notesMode = !!raw.notesMode;
    var k, n, info, g;
    if (raw.solved && typeof raw.solved === "object") {
      for (k in raw.solved) {
        if (!Object.prototype.hasOwnProperty.call(raw.solved, k)) continue;
        n = +k;
        if (!isInt(n) || n < 1 || !BANK.length) continue;
        var s = raw.solved[k];
        if (!s || typeof s !== "object") continue;
        var time = +s.time;
        if (!isFinite(time) || time < 0) continue;
        out.solved[n] = {
          time: Math.floor(Math.min(time, 864000)),
          mistakes: toInt(s.mistakes, 0, 99999, 0),
          hints: toInt(s.hints, 0, 99999, 0)
        };
      }
    }
    if (raw.games && typeof raw.games === "object") {
      for (k in raw.games) {
        if (!Object.prototype.hasOwnProperty.call(raw.games, k)) continue;
        n = +k;
        if (!isInt(n) || n < 1 || !BANK.length) continue;
        info = infoFor(n);
        g = cleanGame(n, raw.games[k], info);
        if (g) out.games[n] = g;
      }
    }
    var a = +raw.active;
    if (!isInt(a) || !out.games[a]) {
      var t = today();
      a = out.games[t] ? t : 0;
    }
    out.active = a;
    // A saved win always has a stats entry too.
    for (k in out.games) {
      if (out.games[k].won && !out.solved[k]) {
        out.solved[k] = { time: Math.floor(out.games[k].elapsed), mistakes: out.games[k].mistakes, hints: out.games[k].hints };
      }
    }
    return out;
  }

  function load() {
    var st = storage();
    var raw = null;
    try { raw = st ? JSON.parse(st.getItem(SAVE_KEY) || "null") : null; } catch (e) { raw = null; }
    mem = cleanSave(raw);
  }

  function packGame(g) {
    return {
      values: g.values.slice(),
      notes: g.notes.slice(),
      elapsed: Math.round(g.elapsed * 10) / 10,
      started: !!g.started,
      mistakes: g.mistakes,
      hints: g.hints,
      won: !!g.won
    };
  }

  function save() {
    if (state) mem.games[state.num] = packGame(state);
    mem.active = state ? state.num : 0;
    // Keep the save small: drop old unsolved boards that are not the active one.
    var keys = Object.keys(mem.games);
    if (keys.length > 40) {
      keys.sort(function (a, b) { return a - b; });
      for (var i = 0; i < keys.length - 20; i++) {
        if (+keys[i] !== mem.active) delete mem.games[keys[i]];
      }
    }
    var st = storage();
    if (!st) return;
    try { st.setItem(SAVE_KEY, JSON.stringify(mem)); } catch (e) { /* storage full or blocked */ }
  }

  // ---- Game state ----

  function freshGame(num) {
    var info = infoFor(num);
    if (!info) return null;
    return {
      num: num,
      given: info.given,
      solution: info.solution,
      level: info.level,
      values: info.given.slice(),
      notes: notesArray(null),
      elapsed: 0,
      started: false,
      mistakes: 0,
      hints: 0,
      won: false,
      selected: -1
    };
  }

  function notesArray(raw) {
    var a = new Array(81);
    for (var i = 0; i < 81; i++) a[i] = raw && raw[i] ? raw[i] : 0;
    return a;
  }

  function start(num) {
    var info = infoFor(num);
    if (!info) return null;
    if (state && state.num !== num) mem.games[state.num] = packGame(state);
    var saved = mem.games[num];
    var g;
    if (saved) {
      g = {
        num: num,
        given: info.given,
        solution: info.solution,
        level: info.level,
        values: saved.values.slice(),
        notes: notesArray(saved.notes),
        elapsed: saved.elapsed,
        started: saved.started,
        mistakes: saved.mistakes,
        hints: saved.hints,
        won: saved.won,
        selected: -1
      };
    } else {
      g = freshGame(num);
    }
    g.running = !!(g.started && !g.won);
    state = g;
    history = [];
    lastTickAt = Date.now();
    mem.active = num;
    save();
    return state;
  }

  // Open the day's puzzle (or the saved board if it is still the same day).
  function openToday() {
    var t = today();
    if (!state || state.num !== t) start(t);
    return state;
  }

  // On page load: bring back the board that was open, or open today's puzzle.
  function openSaved() {
    if (state) return state;
    var a = mem.active;
    if (a && (mem.games[a] || mem.solved[a])) return start(a);
    return start(today());
  }

  function ensure() {
    if (!state && BANK.length) openSaved();
    return state;
  }

  function getState() {
    return ensure();
  }

  function isGiven(i) {
    return !!(state && state.given[i]);
  }
  function isWrong(i) {
    return !!(state && state.values[i] && state.values[i] !== state.solution[i]);
  }
  function isFilled(i) {
    return !!(state && state.values[i]);
  }

  function select(i) {
    if (!state) return;
    state.selected = (isInt(i) && i >= 0 && i < 81) ? i : -1;
  }

  function pushHistory(rec) {
    history.push(rec);
    if (history.length > HISTORY_MAX) history.shift();
  }

  function checkWin() {
    var s = state;
    for (var i = 0; i < 81; i++) if (s.values[i] !== s.solution[i]) return false;
    s.won = true;
    s.selected = -1;
    var time = Math.floor(s.elapsed);
    var old = mem.solved[s.num];
    // Keep the fastest clean result for the day (hints or mistakes do not beat a clean time).
    if (!old || time < old.time) {
      mem.solved[s.num] = { time: time, mistakes: s.mistakes, hints: s.hints };
    }
    save();
    return true;
  }

  function cleanPeerNotes(i, v) {
    var bit = 1 << (v - 1);
    var changed = [];
    var peers = PEERS[i];
    for (var k = 0; k < peers.length; k++) {
      var j = peers[k];
      if (state.notes[j] & bit) {
        changed.push([j, state.notes[j]]);
        state.notes[j] &= ~bit;
      }
    }
    return changed;
  }

  // Enter a number 1..9 on the selected cell. In notes mode it toggles a pencil mark.
  function input(v) {
    var s = ensure();
    if (!s) return { ok: false, reason: "none" };
    v = +v;
    if (!isInt(v) || v < 1 || v > 9) return { ok: false, reason: "num" };
    if (s.won) return { ok: false, reason: "won" };
    var i = s.selected;
    if (i < 0) return { ok: false, reason: "select" };
    if (s.given[i]) return { ok: false, reason: "given" };
    if (!s.started) {
      s.started = true;
      s.running = true;
      lastTickAt = Date.now();
    }
    var bit = 1 << (v - 1);
    if (mem.notesMode) {
      if (s.values[i]) return { ok: false, reason: "filled" };
      pushHistory({ i: i, pv: 0, pn: s.notes[i], pm: s.mistakes, ph: s.hints, peers: [] });
      s.notes[i] ^= bit;
      save();
      return { ok: true, kind: "note", index: i, value: v, on: !!(s.notes[i] & bit) };
    }
    // Tapping the same number again takes it back.
    if (s.values[i] === v) {
      pushHistory({ i: i, pv: v, pn: s.notes[i], pm: s.mistakes, ph: s.hints, peers: [] });
      s.values[i] = 0;
      save();
      return { ok: true, kind: "clear", index: i, value: 0 };
    }
    var prevValue = s.values[i];
    var prevNotes = s.notes[i];
    var prevMistakes = s.mistakes;
    var rec = { i: i, pv: prevValue, pn: prevNotes, pm: prevMistakes, ph: s.hints, peers: [] };
    s.values[i] = v;
    s.notes[i] = 0;
    rec.peers = v === s.solution[i] ? cleanPeerNotes(i, v) : [];
    var wrong = v !== s.solution[i];
    if (wrong) s.mistakes++;
    pushHistory(rec);
    var won = checkWin();
    if (!won) save();
    return { ok: true, kind: wrong ? "wrong" : "right", index: i, value: v, won: won };
  }

  function erase() {
    var s = ensure();
    if (!s) return { ok: false, reason: "none" };
    if (s.won) return { ok: false, reason: "won" };
    var i = s.selected;
    if (i < 0) return { ok: false, reason: "select" };
    if (s.given[i]) return { ok: false, reason: "given" };
    if (!s.values[i] && !s.notes[i]) return { ok: false, reason: "empty" };
    pushHistory({ i: i, pv: s.values[i], pn: s.notes[i], pm: s.mistakes, ph: s.hints, peers: [] });
    s.values[i] = 0;
    s.notes[i] = 0;
    save();
    return { ok: true, index: i };
  }

  function canUndo() {
    return !!(state && history.length && !state.won);
  }

  function undo() {
    var s = ensure();
    if (!s || s.won || !history.length) return { ok: false };
    var rec = history.pop();
    var i = rec.i;
    s.values[i] = rec.pv;
    s.notes[i] = rec.pn;
    s.mistakes = rec.pm;
    s.hints = rec.ph;
    for (var k = 0; k < rec.peers.length; k++) s.notes[rec.peers[k][0]] = rec.peers[k][1];
    s.selected = i;
    save();
    return { ok: true, index: i };
  }

  // Hint: fill one cell with its one true value. It never puts a wrong number in a cell.
  function hint() {
    var s = ensure();
    if (!s) return { ok: false, reason: "none" };
    if (s.won) return { ok: false, reason: "won" };
    var target = -1, i;
    var sel = s.selected;
    if (sel >= 0 && !s.given[sel] && s.values[sel] !== s.solution[sel]) target = sel;
    if (target < 0) {
      for (i = 0; i < 81 && target < 0; i++) {
        if (!s.given[i] && s.values[i] && s.values[i] !== s.solution[i]) target = i;
      }
    }
    if (target < 0) {
      var open = [];
      for (i = 0; i < 81; i++) if (!s.given[i] && !s.values[i]) open.push(i);
      if (open.length) target = open[Math.floor(Math.random() * open.length)];
    }
    if (target < 0) return { ok: false, reason: "full" };
    if (!s.started) {
      s.started = true;
      s.running = true;
      lastTickAt = Date.now();
    }
    var v = s.solution[target];
    if (s.values[target] === v) {
      s.selected = target;
      return { ok: true, kind: "same", index: target, value: v };
    }
    var rec = { i: target, pv: s.values[target], pn: s.notes[target], pm: s.mistakes, ph: s.hints, peers: [] };
    s.values[target] = v;
    s.notes[target] = 0;
    rec.peers = cleanPeerNotes(target, v);
    s.hints++;
    s.selected = target;
    pushHistory(rec);
    var won = checkWin();
    if (!won) save();
    return { ok: true, kind: "hint", index: target, value: v, won: won };
  }

  // ---- Timer ----

  function tick(now) {
    var s = state;
    if (!s) return 0;
    var t = typeof now === "number" ? now : Date.now();
    if (s.running && s.started && !s.won) {
      var dt = (t - lastTickAt) / 1000;
      if (dt > 0) {
        if (dt > 3600) dt = 3600; // the tab slept for a long time: count at most an hour
        s.elapsed += dt;
        if (s.elapsed > 864000) s.elapsed = 864000;
      }
    }
    lastTickAt = t;
    return Math.floor(s.elapsed);
  }
  function elapsed() {
    return state ? Math.floor(state.elapsed) : 0;
  }
  function flush() {
    if (state) {
      tick();
      save();
    }
  }

  // ---- Notes mode ----

  function notesMode() {
    return !!mem.notesMode;
  }
  function setNotesMode(on) {
    mem.notesMode = !!on;
    save();
    return mem.notesMode;
  }

  // ---- Stats and archive ----

  function solvedInfo(n) {
    return mem.solved[n] || null;
  }

  function stats() {
    var t = today();
    var keys = Object.keys(mem.solved);
    var best = 0, i, n;
    for (i = 0; i < keys.length; i++) {
      n = +keys[i];
      var time = mem.solved[keys[i]].time;
      if (!best || time < best) best = time;
    }
    var streak = 0;
    var cur = mem.solved[t] ? t : (mem.solved[t - 1] ? t - 1 : 0);
    while (cur > 0 && mem.solved[cur]) {
      streak++;
      cur--;
    }
    return {
      solvedDays: keys.length,
      streak: streak,
      bestTime: best,
      todaySolved: !!mem.solved[t],
      today: t
    };
  }

  // Recent days, newest first, for the archive sheet.
  function archive(count) {
    var t = today();
    var total = Math.max(0, Math.min(count || 28, t));
    var out = [];
    for (var n = t; n > t - total && n >= 1; n--) {
      var s = mem.solved[n] || null;
      var g = mem.games[n];
      out.push({
        num: n,
        dateLabel: dateLabel(n),
        weekday: DAYS[weekdayOf(n)],
        level: levelOf(n),
        solved: s ? s.time : -1,
        inProgress: !!(g && g.started && !g.won),
        isToday: n === t
      });
    }
    return out;
  }

  // ---- Day check (for a new day, or after the test date moves) ----

  // A finished puzzle from an earlier day gives way to today's puzzle.
  function checkDay() {
    if (!state) return false;
    var t = today();
    if (state.num < t && state.won) {
      tick();
      save();
      start(t);
      return true;
    }
    return false;
  }

  function setTestDate(s) {
    var d = s ? dateFromString(s) : null;
    testDate = d ? String(s) : null;
    return testDate;
  }

  // ---- Load once at start ----

  load();

  root.SudokuCore = {
    SAVE_KEY: SAVE_KEY,
    LEVELS: LEVELS,
    DAYS: DAYS,
    ROW: ROW,
    COL: COL,
    BOX: BOX,
    PEERS: PEERS,
    today: today,
    numberFor: numberFor,
    dateFor: dateFor,
    dateLabel: dateLabel,
    weekdayOf: weekdayOf,
    levelOf: levelOf,
    bankSize: bankSize,
    infoFor: infoFor,
    openToday: openToday,
    openSaved: openSaved,
    start: start,
    getState: getState,
    isGiven: isGiven,
    isWrong: isWrong,
    select: select,
    input: input,
    erase: erase,
    undo: undo,
    canUndo: canUndo,
    hint: hint,
    tick: tick,
    elapsed: elapsed,
    flush: flush,
    notesMode: notesMode,
    setNotesMode: setNotesMode,
    solvedInfo: solvedInfo,
    stats: stats,
    archive: archive,
    checkDay: checkDay,
    setTestDate: setTestDate,
    save: save,
    load: load
  };
})(typeof window !== "undefined" ? window : this);
