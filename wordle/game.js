/* Daily Wordle — game core. No DOM here.
   Holds the day number, the answer pick, guess scoring, hard mode, the share text and the save.
   Own save key: wordleSave_v1. Other games' saves are never read or written. */
(function (global) {
  "use strict";

  var SAVE_KEY = "wordleSave_v1";
  var DAY_MS = 86400000;
  var MAX_GUESSES = 6;
  var WORD_LENGTH = 5;
  var START_YEAR = 2026; // 2026-01-01 is puzzle 1
  var START_MONTH = 0;
  var START_DATE = 1;

  var RANK = { absent: 0, present: 1, correct: 2 };

  // Test hook: when set to "YYYY-MM-DD", the game uses that local date as today.
  var TEST_KEY = "wordleTestDate";
  var testDate = null;

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  function dateKey(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function now() {
    var real = new Date();
    if (testDate) return new Date(testDate.getFullYear(), testDate.getMonth(), testDate.getDate(), real.getHours(), real.getMinutes(), real.getSeconds());
    return real;
  }

  function setTestDate(str) {
    if (str === null || str === undefined || str === "") {
      testDate = null;
      try { global.sessionStorage.removeItem(TEST_KEY); } catch (error) { /* no storage: fine */ }
      return null;
    }
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str));
    if (!m) throw new Error("Test date must be YYYY-MM-DD");
    var d = new Date(+m[1], +m[2] - 1, +m[3], 12, 0, 0);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) throw new Error("Invalid test date");
    testDate = d;
    // Kept in sessionStorage so a reload during testing stays on the same test day.
    // Real players never call this, so their date always comes from the device clock.
    try { global.sessionStorage.setItem(TEST_KEY, String(str)); } catch (error) { /* no storage: fine */ }
    return testDate;
  }

  // Restore a test date saved for this tab (testing only).
  try {
    var savedTestDate = global.sessionStorage.getItem(TEST_KEY);
    if (savedTestDate) setTestDate(savedTestDate);
  } catch (error) { /* no storage: fine */ }

  // Puzzle number: days since 2026-01-01 in the local calendar, plus one.
  function dayNumber(d) {
    var local = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    var start = Date.UTC(START_YEAR, START_MONTH, START_DATE);
    return Math.round((local - start) / DAY_MS) + 1;
  }

  function todayInfo() {
    var d = now();
    var day = dayNumber(d);
    return {
      date: d,
      key: dateKey(d),
      day: day,
      label: d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
    };
  }

  // Small deterministic hash so every device picks the same answer for the same day.
  function hashDay(n) {
    var x = (n + 0x9e3779b9) >>> 0;
    x ^= x >>> 16;
    x = Math.imul(x, 0x85ebca6b);
    x ^= x >>> 13;
    x = Math.imul(x, 0xc2b2ae35);
    x ^= x >>> 16;
    return x >>> 0;
  }

  var built = false;
  var guessSet = null;
  var answers = null;

  function buildLists() {
    if (built) return;
    answers = Array.isArray(global.WORDLE_ANSWERS) ? global.WORDLE_ANSWERS.slice() : [];
    var guesses = [];
    if (Array.isArray(global.WORDLE_GUESSES_A)) guesses = guesses.concat(global.WORDLE_GUESSES_A);
    if (Array.isArray(global.WORDLE_GUESSES_B)) guesses = guesses.concat(global.WORDLE_GUESSES_B);
    guesses = guesses.concat(answers);
    guessSet = {};
    for (var i = 0; i < guesses.length; i++) {
      var w = String(guesses[i]).toLowerCase();
      if (/^[a-z]{5}$/.test(w)) guessSet[w] = true;
    }
    answers = answers.filter(function (w) { return /^[a-z]{5}$/.test(w) && guessSet[w]; });
    if (answers.length === 0) throw new Error("Wordle word lists are missing");
    built = true;
  }

  function answerFor(day) {
    buildLists();
    var idx = hashDay(day) % answers.length;
    return answers[idx];
  }

  function isValidWord(word) {
    buildLists();
    return typeof word === "string" && /^[a-z]{5}$/.test(word) && guessSet[word] === true;
  }

  // Score one guess against the answer. A letter is present (gold) only if the answer
  // has an unmatched copy of it left after the green matches are taken out.
  function scoreGuess(guess, answer) {
    var out = ["absent", "absent", "absent", "absent", "absent"];
    var left = {};
    var i;
    for (i = 0; i < WORD_LENGTH; i++) {
      if (guess.charAt(i) === answer.charAt(i)) out[i] = "correct";
      else left[answer.charAt(i)] = (left[answer.charAt(i)] || 0) + 1;
    }
    for (i = 0; i < WORD_LENGTH; i++) {
      if (out[i] === "correct") continue;
      var ch = guess.charAt(i);
      if (left[ch] > 0) {
        out[i] = "present";
        left[ch] -= 1;
      }
    }
    return out;
  }

  // Best known state for each letter, from all guesses so far. Used by the on-screen keys.
  function keyStates(guesses) {
    var best = {};
    for (var r = 0; r < guesses.length; r++) {
      var row = guesses[r];
      for (var i = 0; i < WORD_LENGTH; i++) {
        var ch = row.w.charAt(i);
        var rank = RANK[row.r[i]];
        if (best[ch] === undefined || rank > best[ch]) best[ch] = rank;
      }
    }
    return best;
  }

  // Hard mode: revealed hints must be used.
  // - A green letter must stay in its place.
  // - Every counted letter (green or gold) must appear at least as many times as counted.
  function hardCheck(guess, rows, answer) {
    for (var r = 0; r < rows.length; r++) {
      var prev = rows[r].w;
      var res = rows[r].r;
      var i;
      for (i = 0; i < WORD_LENGTH; i++) {
        if (res[i] === "correct" && guess.charAt(i) !== prev.charAt(i)) {
          return "Hard mode: " + (i + 1) + ". letter must be " + prev.charAt(i).toUpperCase();
        }
      }
      var need = {};
      for (i = 0; i < WORD_LENGTH; i++) {
        if (res[i] === "correct" || res[i] === "present") {
          need[prev.charAt(i)] = (need[prev.charAt(i)] || 0) + 1;
        }
      }
      for (var ch in need) {
        if (!Object.prototype.hasOwnProperty.call(need, ch)) continue;
        var have = 0;
        for (i = 0; i < WORD_LENGTH; i++) if (guess.charAt(i) === ch) have += 1;
        if (have < need[ch]) {
          return "Hard mode: use " + (need[ch] > 1 ? need[ch] + " " : "") + ch.toUpperCase() + (need[ch] > 1 ? "s" : "");
        }
      }
    }
    return "";
  }

  var SHARE_EMOJI = { correct: "\uD83D\uDFE9", present: "\uD83D\uDFE8", absent: "\u2B1B" };

  // Spoiler-free share text: puzzle number, score and the square grid. No letters.
  function shareText(game) {
    if (!game) return "";
    var lines = ["Daily Wordle #" + game.day + " " + (game.won ? game.guesses.length : "X") + "/" + MAX_GUESSES, ""];
    for (var r = 0; r < game.guesses.length; r++) {
      var row = game.guesses[r].r;
      var line = "";
      for (var i = 0; i < WORD_LENGTH; i++) line += SHARE_EMOJI[row[i]] || SHARE_EMOJI.absent;
      lines.push(line);
    }
    return lines.join("\n");
  }

  function defaultStats() {
    return { played: 0, wins: 0, current: 0, best: 0, lastWinDay: null, dist: [0, 0, 0, 0, 0, 0] };
  }

  function defaultState() {
    return { v: 1, stats: defaultStats(), game: null, hard: false, helpSeen: false };
  }

  function toInt(v, fallback) {
    var n = Number(v);
    return isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
  }

  function normalize(raw) {
    var s = defaultState();
    if (!raw || typeof raw !== "object") return s;
    var st = raw.stats && typeof raw.stats === "object" ? raw.stats : {};
    s.stats.played = toInt(st.played, 0);
    s.stats.wins = Math.min(toInt(st.wins, 0), s.stats.played);
    s.stats.current = toInt(st.current, 0);
    s.stats.best = Math.max(toInt(st.best, 0), s.stats.current);
    s.stats.lastWinDay = st.lastWinDay === null || st.lastWinDay === undefined ? null : (isFinite(Number(st.lastWinDay)) ? Math.floor(Number(st.lastWinDay)) : null);
    s.stats.dist = [0, 0, 0, 0, 0, 0];
    if (Array.isArray(st.dist)) {
      for (var i = 0; i < 6; i++) s.stats.dist[i] = toInt(st.dist[i], 0);
    }
    s.hard = raw.hard === true;
    s.helpSeen = raw.helpSeen === true;
    var g = raw.game;
    if (g && typeof g === "object" && typeof g.key === "string" && isFinite(Number(g.day)) && Array.isArray(g.guesses)) {
      var guesses = [];
      for (var r = 0; r < g.guesses.length && r < MAX_GUESSES; r++) {
        var row = g.guesses[r];
        if (!row || typeof row.w !== "string" || !/^[a-z]{5}$/.test(row.w) || !Array.isArray(row.r) || row.r.length !== WORD_LENGTH) continue;
        var res = [];
        for (var c = 0; c < WORD_LENGTH; c++) res.push(RANK[row.r[c]] === undefined ? "absent" : row.r[c]);
        guesses.push({ w: row.w, r: res });
      }
      s.game = {
        day: Math.floor(Number(g.day)),
        key: g.key,
        guesses: guesses,
        done: g.done === true,
        won: g.won === true
      };
    }
    return s;
  }

  function load() {
    try {
      var raw = global.localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultState();
      return normalize(JSON.parse(raw));
    } catch (error) {
      return defaultState();
    }
  }

  function save(state) {
    try {
      global.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      return false;
    }
  }

  // Start today's game if the saved board belongs to another day or does not exist.
  // Stats, Hard mode and the help flag are kept. Returns true when a new board started.
  function startDayIfNeeded(state, info) {
    if (!info) info = todayInfo();
    var g = state.game;
    if (!g || g.day !== info.day || g.key !== info.key) {
      state.game = { day: info.day, key: info.key, guesses: [], done: false, won: false };
      save(state);
      return true;
    }
    return false;
  }

  function winPct(stats) {
    return stats.played > 0 ? Math.round((stats.wins * 100) / stats.played) : 0;
  }

  // Add a guess to today's game. Returns { ok, msg } on a rejected guess,
  // or { ok: true, res, won, finished } when the guess is accepted and saved.
  function submitGuess(state, word) {
    buildLists();
    var g = state.game;
    if (!g || g.done) return { ok: false, msg: "" };
    word = String(word || "").toLowerCase();
    if (word.length < WORD_LENGTH) return { ok: false, msg: "Not enough letters" };
    if (!isValidWord(word)) return { ok: false, msg: "Not in the word list" };
    var answer = answerFor(g.day);
    if (state.hard) {
      var err = hardCheck(word, g.guesses, answer);
      if (err) return { ok: false, msg: err };
    }
    var res = scoreGuess(word, answer);
    g.guesses.push({ w: word, r: res });
    var won = res.every(function (c) { return c === "correct"; });
    var finished = false;
    if (won || g.guesses.length >= MAX_GUESSES) {
      g.done = true;
      g.won = won;
      finished = true;
      var st = state.stats;
      st.played += 1;
      if (won) {
        st.wins += 1;
        st.dist[g.guesses.length - 1] += 1;
        if (st.lastWinDay === g.day - 1 && st.current > 0) st.current += 1;
        else st.current = 1;
        if (st.current > st.best) st.best = st.current;
        st.lastWinDay = g.day;
      } else {
        st.current = 0;
      }
    }
    save(state);
    return { ok: true, res: res, won: won, finished: finished };
  }

  function counts() {
    buildLists();
    return { answers: answers.length, guesses: Object.keys(guessSet).length };
  }

  global.WordleCore = {
    SAVE_KEY: SAVE_KEY,
    MAX_GUESSES: MAX_GUESSES,
    WORD_LENGTH: WORD_LENGTH,
    RANK: RANK,
    todayInfo: todayInfo,
    dayNumber: dayNumber,
    dateKey: dateKey,
    hashDay: hashDay,
    setTestDate: setTestDate,
    answerFor: answerFor,
    isValidWord: isValidWord,
    scoreGuess: scoreGuess,
    keyStates: keyStates,
    hardCheck: hardCheck,
    shareText: shareText,
    defaultState: defaultState,
    load: load,
    save: save,
    startDayIfNeeded: startDayIfNeeded,
    winPct: winPct,
    submitGuess: submitGuess,
    counts: counts
  };
})(window);
