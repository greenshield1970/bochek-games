/* Daily Spelling Bee core: letter rules, ranks, daily calendar, archive, stats and save data.
   No DOM here. game-ui.js draws it; the build tests and the browser tests call SpellingBeeCore. */
(function (global) {
  "use strict";

  var DATA = global.SpellingBeeWords;
  if (!DATA || !DATA.puzzles || !DATA.puzzles.length) throw new Error("SpellingBeeWords must load before game.js");

  var SAVE_KEY = "spellingBeeSave_v1";
  var PUZZLES = DATA.puzzles;
  var BY_ID = {};
  PUZZLES.forEach(function (p) { BY_ID[p.id] = p; });

  var EPOCH = Date.UTC(2026, 0, 1); // Daily puzzle #1 is 1 January 2026
  var DAY_MS = 86400000;
  var MIN_LEN = 4;
  var MAX_LEN = 16;
  var ARCHIVE_DAYS = 28;
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // Ranks climb from Beginner to Genius. The number is the share of a puzzle's words you need for each rank.
  var RANKS = [
    { name: "Beginner", at: 0 },
    { name: "Warm-Up", at: 0.08 },
    { name: "Word Finder", at: 0.16 },
    { name: "Halfway", at: 0.28 },
    { name: "On a Roll", at: 0.40 },
    { name: "Sharp", at: 0.52 },
    { name: "Pangram Hunter", at: 0.64 },
    { name: "Genius", at: 0.76 }
  ];
  var GENIUS = RANKS.length - 1;

  var testDate = null;
  var state = null;

  /* ---------- small helpers ---------- */

  function store() {
    try { return global.localStorage || null; } catch (e) { return null; }
  }

  function isInt(n) { return typeof n === "number" && isFinite(n) && Math.floor(n) === n; }

  function cleanWord(w) { return String(w == null ? "" : w).toLowerCase().replace(/[^a-z]/g, ""); }

  function lettersOf(puzzle) { return puzzle.letters.split(""); }

  function outerOf(puzzle) {
    return lettersOf(puzzle).filter(function (ch) { return ch !== puzzle.centre; });
  }

  /* ---------- calendar ---------- */

  function numberFor(date) {
    var d = date instanceof Date ? date : new Date(date);
    var utc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.floor((utc - EPOCH) / DAY_MS) + 1;
  }

  function todayNumber() { return numberFor(testDate || new Date()); }

  function dateFor(num) {
    var d = new Date(2026, 0, 1);
    d.setFullYear(2026, 0, 1 + (num - 1));
    return d;
  }

  function shortDate(num) {
    var d = dateFor(num);
    return MONTHS[d.getMonth()] + " " + d.getDate();
  }

  function longDate(num) {
    var d = dateFor(num);
    return DAYS[d.getDay()].slice(0, 3) + ", " + MONTHS[d.getMonth()] + " " + d.getDate();
  }

  function puzzleForDay(num) {
    var n = PUZZLES.length;
    var idx = (((num - 1) % n) + n) % n;
    return PUZZLES[idx];
  }

  /* ---------- ranks ---------- */

  function needFor(rank, total) {
    if (rank.at <= 0) return 0;
    return Math.min(total, Math.ceil(rank.at * total));
  }

  function rankIndex(foundCount, total) {
    var idx = 0;
    for (var i = 0; i < RANKS.length; i++) {
      if (foundCount >= needFor(RANKS[i], total)) idx = i;
    }
    return idx;
  }

  function rankInfo(foundCount, total) {
    var idx = rankIndex(foundCount, total);
    var out = { index: idx, name: RANKS[idx].name, next: null, found: foundCount, total: total, left: Math.max(0, total - foundCount) };
    if (idx < GENIUS) {
      var nextNeed = needFor(RANKS[idx + 1], total);
      var curNeed = needFor(RANKS[idx], total);
      out.next = {
        name: RANKS[idx + 1].name,
        remaining: Math.max(0, nextNeed - foundCount),
        span: Math.max(1, nextNeed - curNeed),
        done: Math.max(0, foundCount - curNeed)
      };
    }
    return out;
  }

  /* ---------- save data ---------- */

  function emptyState() {
    return { sound: true, active: null, current: "", daily: {}, free: {} };
  }

  function cleanFound(list, puzzle) {
    var out = [], seen = {};
    if (!Array.isArray(list)) return out;
    for (var i = 0; i < list.length; i++) {
      var w = cleanWord(list[i]);
      if (!w || seen[w] || !puzzle.map[w]) continue;
      seen[w] = 1;
      out.push(w);
    }
    return out;
  }

  function cleanSave(raw) {
    var out = emptyState();
    if (!raw || typeof raw !== "object") return out;
    out.sound = raw.sound !== false;
    var daily = raw.daily && typeof raw.daily === "object" ? raw.daily : {};
    Object.keys(daily).forEach(function (k) {
      var num = +k;
      if (!isInt(num) || num < 1 || num > 100000000) return;
      var found = cleanFound(daily[k] && daily[k].found, puzzleForDay(num));
      if (found.length) out.daily[String(num)] = { found: found };
    });
    var free = raw.free && typeof raw.free === "object" ? raw.free : {};
    Object.keys(free).forEach(function (k) {
      var id = +k;
      if (!isInt(id) || !BY_ID[id]) return;
      var found2 = cleanFound(free[k] && free[k].found, BY_ID[id]);
      if (found2.length) out.free[String(id)] = { found: found2 };
    });
    if (raw.active && typeof raw.active === "object") {
      var a = raw.active;
      if (a.mode === "daily") {
        var n = +a.num;
        if (isInt(n) && n >= 1 && n <= 100000000) out.active = { mode: "daily", num: n };
      } else if (a.mode === "free") {
        var pid = +a.id;
        if (isInt(pid) && BY_ID[pid]) out.active = { mode: "free", id: pid };
      }
    }
    if (out.active) {
      var puz = out.active.mode === "daily" ? puzzleForDay(out.active.num) : BY_ID[out.active.id];
      var cur = cleanWord(raw.current).slice(0, MAX_LEN);
      for (var i = 0; i < cur.length; i++) {
        if (puz.letters.indexOf(cur.charAt(i)) === -1) { cur = ""; break; }
      }
      out.current = cur;
      // if everything is already found there is nothing to come back to
      var run = out.active.mode === "daily" ? out.daily[String(out.active.num)] : out.free[String(out.active.id)];
      if (run && run.found.length >= puz.words.length) { out.active = null; out.current = ""; }
    } else {
      out.current = "";
    }
    return out;
  }

  function readRaw() {
    try {
      var s = store();
      if (!s) return null;
      var raw = s.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function load() {
    var raw = readRaw();
    state = cleanSave(raw);
    // throw away save data that could not be read at all, so a broken save does not come back
    if (raw && typeof raw === "object" && !Object.keys(state.daily).length && !Object.keys(state.free).length && !state.active) {
      try { var s = store(); if (s) s.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    }
    return state;
  }

  function ensure() { if (!state) load(); return state; }

  function save() {
    if (!state) return;
    try {
      var s = store();
      if (!s) return;
      s.setItem(SAVE_KEY, JSON.stringify({
        v: 1, sound: state.sound !== false, active: state.active, current: state.current,
        daily: state.daily, free: state.free
      }));
    } catch (e) { /* private mode or full storage: the game still plays */ }
  }

  /* ---------- runs (one puzzle being played) ---------- */

  function runFor(mode, ref) {
    ensure();
    var puzzle = mode === "daily" ? puzzleForDay(ref) : BY_ID[ref];
    var bucket = mode === "daily" ? state.daily : state.free;
    var key = String(ref);
    if (!bucket[key]) bucket[key] = { found: [] };
    return { mode: mode, ref: ref, key: key, puzzle: puzzle, run: bucket[key] };
  }

  function activeRun() {
    ensure();
    if (!state.active) return null;
    if (state.active.mode === "daily") return runFor("daily", state.active.num);
    return runFor("free", state.active.id);
  }

  function startDaily(num) {
    ensure();
    var n = isInt(num) ? num : todayNumber();
    if (n < 1) n = 1;
    var r = runFor("daily", n);
    if (r.run.found.length >= r.puzzle.words.length) { state.active = null; state.current = ""; }
    else { state.active = { mode: "daily", num: n }; state.current = ""; }
    save();
    return r;
  }

  function startFree(id) {
    ensure();
    var pid = +id;
    if (!BY_ID[pid]) return null;
    var r = runFor("free", pid);
    if (r.run.found.length >= r.puzzle.words.length) { state.active = null; state.current = ""; }
    else { state.active = { mode: "free", id: pid }; state.current = ""; }
    save();
    return r;
  }

  function goHome() {
    ensure();
    state.active = null;
    state.current = "";
    save();
  }

  /* ---------- typing a word ---------- */

  function current() { ensure(); return state.current; }

  function addLetter(ch) {
    ensure();
    var run = activeRun();
    if (!run) return { ok: false, reason: "none" };
    var c = cleanWord(ch).charAt(0);
    if (!c) return { ok: false, reason: "none" };
    if (run.puzzle.letters.indexOf(c) === -1) return { ok: false, reason: "letters", letter: c };
    if (state.current.length >= MAX_LEN) return { ok: false, reason: "long" };
    state.current += c;
    save();
    return { ok: true, letter: c };
  }

  function delLetter() {
    ensure();
    if (!state.current.length) return { ok: false, reason: "empty" };
    state.current = state.current.slice(0, -1);
    save();
    return { ok: true };
  }

  function clearWord() {
    ensure();
    state.current = "";
    save();
  }

  function submit() {
    ensure();
    var run = activeRun();
    if (!run) return { ok: false, reason: "none" };
    var word = state.current;
    var p = run.puzzle;
    if (!word.length) return { ok: false, reason: "empty" };
    for (var i = 0; i < word.length; i++) {
      if (p.letters.indexOf(word.charAt(i)) === -1) {
        state.current = "";
        save();
        return { ok: false, reason: "letters", word: word, letter: word.charAt(i) };
      }
    }
    if (word.length < MIN_LEN) return { ok: false, reason: "short", word: word };
    if (word.indexOf(p.centre) === -1) return { ok: false, reason: "centre", word: word, centre: p.centre };
    if (run.run.found.indexOf(word) >= 0) {
      state.current = "";
      save();
      return { ok: false, reason: "found", word: word };
    }
    if (!p.map[word]) {
      state.current = "";
      save();
      return { ok: false, reason: "unknown", word: word };
    }
    var before = rankIndex(run.run.found.length, p.words.length);
    run.run.found.push(word);
    state.current = "";
    save();
    var after = rankIndex(run.run.found.length, p.words.length);
    var info = rankInfo(run.run.found.length, p.words.length);
    return {
      ok: true, word: word, pangram: word.length >= 7 && p.map[word] === 1 && isPangram(p, word),
      rank: info, rankBefore: before, rankAfter: after, rankUp: after > before,
      all: run.run.found.length >= p.words.length
    };
  }

  function isPangram(p, word) {
    var seen = {}, n = 0;
    for (var i = 0; i < word.length; i++) {
      var ch = word.charAt(i);
      if (!seen[ch]) { seen[ch] = 1; n++; }
    }
    return n === 7;
  }

  /* ---------- summaries ---------- */

  function foundOf(mode, ref) {
    ensure();
    var bucket = mode === "daily" ? state.daily : state.free;
    var r = bucket[String(ref)];
    return r ? r.found.slice() : [];
  }

  function summaryFor(mode, ref) {
    var puzzle = mode === "daily" ? puzzleForDay(ref) : BY_ID[ref];
    var found = foundOf(mode, ref);
    var info = rankInfo(found.length, puzzle.words.length);
    var pangs = found.filter(function (w) { return isPangram(puzzle, w); });
    return {
      mode: mode, ref: ref, puzzle: puzzle, found: found, total: puzzle.words.length,
      left: info.left, rank: info, pangrams: pangs.length, done: found.length >= puzzle.words.length
    };
  }

  function archive() {
    ensure();
    var today = todayNumber();
    var rows = [];
    for (var i = 0; i < ARCHIVE_DAYS; i++) {
      var num = today - i;
      if (num < 1) break;
      var s = summaryFor("daily", num);
      rows.push({
        num: num, short: shortDate(num), long: longDate(num), isToday: i === 0,
        letters: s.puzzle.letters, centre: s.puzzle.centre,
        found: s.found.length, total: s.total, pangrams: s.pangrams,
        rankName: s.rank.name, genius: s.rank.index >= GENIUS, done: s.done,
        started: s.found.length > 0
      });
    }
    return rows;
  }

  function stats() {
    ensure();
    var out = { playedDays: 0, geniusDays: 0, totalWords: 0, pangrams: 0, longest: "", longestDay: 0, bestWords: 0, bestDay: 0, freeWords: 0, freePangrams: 0 };
    Object.keys(state.daily).forEach(function (k) {
      var num = +k;
      var p = puzzleForDay(num);
      var found = state.daily[k].found;
      if (!found.length) return;
      out.playedDays++;
      out.totalWords += found.length;
      if (rankIndex(found.length, p.words.length) >= GENIUS) out.geniusDays++;
      if (found.length > out.bestWords) { out.bestWords = found.length; out.bestDay = num; }
      found.forEach(function (w) {
        if (isPangram(p, w)) out.pangrams++;
        if (w.length > out.longest.length) out.longest = w;
      });
    });
    Object.keys(state.free).forEach(function (k) {
      var p = BY_ID[+k];
      if (!p) return;
      var found = state.free[k].found;
      out.freeWords += found.length;
      found.forEach(function (w) {
        if (isPangram(p, w)) out.freePangrams++;
        if (w.length > out.longest.length) out.longest = w;
      });
    });
    return out;
  }

  function freeList() {
    ensure();
    return PUZZLES.map(function (p) {
      var s = summaryFor("free", p.id);
      return { id: p.id, letters: p.letters, centre: p.centre, found: s.found.length, total: s.total, rankName: s.rank.name, done: s.done, started: s.found.length > 0, genius: s.rank.index >= GENIUS };
    });
  }

  function resetAll() {
    state = emptyState();
    try { var s = store(); if (s) s.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  }

  /* ---------- settings ---------- */

  function soundOn() { ensure(); return state.sound !== false; }
  function setSound(on) { ensure(); state.sound = on !== false; save(); }
  function toggleSound() { ensure(); state.sound = state.sound === false; save(); return state.sound; }

  function setTestDate(value) {
    if (value === null || value === undefined || value === "") { testDate = null; return true; }
    var d = value instanceof Date ? value : new Date(value);
    if (isNaN(d.getTime())) return false;
    testDate = d;
    return true;
  }

  var api = {
    SAVE_KEY: SAVE_KEY, MIN_LEN: MIN_LEN, RANKS: RANKS, GENIUS: GENIUS, PUZZLES: PUZZLES, ARCHIVE_DAYS: ARCHIVE_DAYS,
    numberFor: numberFor, todayNumber: todayNumber, dateFor: dateFor, shortDate: shortDate, longDate: longDate,
    puzzleForDay: puzzleForDay, outerLetters: outerOf, rankIndex: rankIndex, rankInfo: rankInfo, isPangram: isPangram,
    startDaily: startDaily, startFree: startFree, goHome: goHome, activeRun: activeRun,
    current: current, addLetter: addLetter, delLetter: delLetter, clearWord: clearWord, submit: submit,
    summaryFor: summaryFor, foundOf: foundOf, archive: archive, stats: stats, freeList: freeList,
    soundOn: soundOn, setSound: setSound, toggleSound: toggleSound,
    resetAll: resetAll, setTestDate: setTestDate,
    load: load, state: function () { return ensure(); },
    flush: function () { save(); }
  };

  global.SpellingBeeCore = api;
})(typeof window !== "undefined" ? window : globalThis);
