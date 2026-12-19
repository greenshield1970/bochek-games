/* Daily Spelling Bee screen: home, letter ring, word entry, ranks, found words, sheets, sound and keyboard. */
(function () {
  "use strict";
  var C = window.SpellingBeeCore;
  function $(id) { return document.getElementById(id); }

  var els = {};
  var outerOrder = [];
  var ringPuzzleId = 0;
  var lastWordLen = 0;
  var lastFound = "";
  var currentSheet = null;
  var prevFocus = null;
  var toastTimer = 0;
  var msgTimer = 0;
  var pangramTimer = 0;
  var winTimer = 0;
  var audioCtx = null;

  /* ---------- sound ---------- */

  function beep(freq, dur, type, vol, delay, slideTo) {
    if (!C.soundOn()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var t0 = audioCtx.currentTime + (delay || 0);
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t0); o.stop(t0 + dur + 0.04);
    } catch (e) { /* no audio: the game still plays */ }
  }

  function play(kind) {
    if (kind === "tap") beep(560, 0.045, "triangle", 0.045);
    else if (kind === "delete") beep(300, 0.045, "sine", 0.04);
    else if (kind === "shuffle") { beep(620, 0.04, "triangle", 0.035); beep(740, 0.05, "triangle", 0.035, 0.05); }
    else if (kind === "bad") { beep(190, 0.075, "square", 0.028); beep(160, 0.09, "square", 0.026, 0.09); }
    else if (kind === "word") { beep(523, 0.09, "triangle", 0.055); beep(784, 0.14, "triangle", 0.06, 0.09); }
    else if (kind === "rank") { beep(523, 0.1, "triangle", 0.055); beep(659, 0.1, "triangle", 0.055, 0.1); beep(880, 0.18, "triangle", 0.06, 0.2); }
    else if (kind === "pangram") { beep(523, 0.1, "triangle", 0.055); beep(659, 0.1, "triangle", 0.055, 0.09); beep(784, 0.1, "triangle", 0.06, 0.18); beep(1047, 0.26, "triangle", 0.065, 0.27); }
    else if (kind === "win") { beep(523, 0.11, "triangle", 0.06); beep(659, 0.11, "triangle", 0.06, 0.11); beep(784, 0.11, "triangle", 0.06, 0.22); beep(1047, 0.13, "triangle", 0.065, 0.33); beep(1319, 0.3, "triangle", 0.065, 0.46); }
    else if (kind === "ui") beep(520, 0.045, "triangle", 0.035);
  }

  /* ---------- toast, message, banner ---------- */

  function toast(msg, ms) {
    var t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("is-on"); }, ms || 2200);
  }

  function setMsg(text, kind, ms) {
    var m = els.msg;
    if (!m) return;
    clearTimeout(msgTimer);
    m.textContent = text || "";
    m.className = "msg" + (kind ? " is-" + kind : "");
    if (text && ms) msgTimer = setTimeout(function () { if (m.textContent === text) { m.textContent = ""; m.className = "msg"; } }, ms);
  }

  function showPangram(word) {
    var b = $("pangram-banner");
    if (!b) return;
    $("pangram-word").textContent = word;
    b.hidden = true;
    void b.offsetWidth;
    b.hidden = false;
    clearTimeout(pangramTimer);
    pangramTimer = setTimeout(function () { b.hidden = true; }, 2800);
  }

  function shakeRow() {
    var r = els.wordRow;
    if (!r) return;
    r.classList.remove("is-shake");
    void r.offsetWidth;
    r.classList.add("is-shake");
  }

  /* ---------- screens ---------- */

  function showScreen(name) {
    els.screenHome.hidden = name !== "home";
    els.screenPlay.hidden = name !== "play";
  }

  function onScreen() { return els.screenPlay && !els.screenPlay.hidden; }

  /* ---------- the letter ring ---------- */

  function buildRing() {
    var ring = els.ring;
    ring.innerHTML = "";
    for (var i = 0; i < 6; i++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "key key--outer";
      b.dataset.k = "outer";
      b.dataset.pos = String(i);
      ring.appendChild(b);
    }
    var c = document.createElement("button");
    c.type = "button";
    c.className = "key is-centre";
    c.dataset.k = "centre";
    ring.appendChild(c);
    layoutRing();
  }

  function layoutRing() {
    var ring = els.ring;
    var w = ring.clientWidth || 288;
    var R = Math.round(w * 0.335);
    var outer = ring.querySelectorAll(".key--outer");
    for (var i = 0; i < outer.length; i++) {
      var a = (-90 + i * 60) * Math.PI / 180;
      outer[i].style.setProperty("--x", (Math.cos(a) * R).toFixed(1) + "px");
      outer[i].style.setProperty("--y", (Math.sin(a) * R).toFixed(1) + "px");
    }
    var centre = ring.querySelector(".is-centre");
    if (centre) { centre.style.setProperty("--x", "0px"); centre.style.setProperty("--y", "0px"); }
  }

  function setRingOrder(puzzle) {
    var outer = outerOrder.length === 6 ? outerOrder : C.outerLetters(puzzle);
    var btns = els.ring.querySelectorAll(".key--outer");
    for (var i = 0; i < btns.length; i++) {
      var ch = outer[i];
      btns[i].textContent = ch.toUpperCase();
      btns[i].dataset.letter = ch;
      btns[i].setAttribute("aria-label", "Letter " + ch.toUpperCase() + (ch === puzzle.centre ? ", the gold letter" : ""));
    }
    var c = els.ring.querySelector(".is-centre");
    if (c) {
      c.textContent = puzzle.centre.toUpperCase();
      c.dataset.letter = puzzle.centre;
      c.setAttribute("aria-label", "Letter " + puzzle.centre.toUpperCase() + ", the gold letter");
    }
    ringPuzzleId = puzzle.id;
  }

  function shuffleRing() {
    var run = C.activeRun();
    if (!run) return;
    if (outerOrder.length !== 6) outerOrder = C.outerLetters(run.puzzle);
    var before = outerOrder.join("");
    if (outerOrder.length > 1) {
      for (var tries = 0; tries < 8; tries++) {
        for (var i = outerOrder.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = outerOrder[i]; outerOrder[i] = outerOrder[j]; outerOrder[j] = tmp;
        }
        if (outerOrder.join("") !== before) break;
      }
    }
    setRingOrder(run.puzzle);
    play("shuffle");
    setMsg("", null);
  }

  /* ---------- render: home ---------- */

  function renderHome() {
    var today = C.todayNumber();
    var s = C.summaryFor("daily", today);
    var p = s.puzzle;
    $("daily-kicker").textContent = "Daily #" + today + " · " + C.longDate(today);
    var mini = $("daily-letters");
    mini.innerHTML = "";
    p.letters.split("").forEach(function (ch) {
      var sp = document.createElement("span");
      sp.textContent = ch;
      if (ch === p.centre) sp.className = "is-centre";
      mini.appendChild(sp);
    });
    var status = $("daily-status");
    var btn = $("daily-play");
    if (s.done) {
      status.textContent = "All " + s.total + " words found · Genius";
      status.className = "daily-card__status is-genius";
      btn.textContent = "All words found for today";
      btn.disabled = true;
    } else if (s.found.length) {
      status.textContent = s.found.length + " of " + s.total + " words · " + s.rank.name + " · " + s.left + " to go";
      status.className = "daily-card__status";
      btn.textContent = "Keep playing today’s puzzle";
      btn.disabled = false;
    } else {
      status.textContent = "Today’s puzzle is ready. " + s.total + " words to find.";
      status.className = "daily-card__status";
      btn.textContent = "Play today’s puzzle";
      btn.disabled = false;
    }
  }

  /* ---------- render: play ---------- */

  function renderWordRow(newest) {
    var row = els.wordRow;
    var word = C.current();
    row.innerHTML = "";
    row.classList.toggle("is-empty", !word.length);
    for (var i = 0; i < word.length; i++) {
      var t = document.createElement("span");
      t.className = "tile" + (newest && i === word.length - 1 ? " is-new" : "");
      t.textContent = word.charAt(i);
      row.appendChild(t);
    }
    var empty = !word.length;
    els.deleteBtn.disabled = empty;
    els.enterBtn.disabled = empty;
    lastWordLen = word.length;
  }

  function renderPlay() {
    var run = C.activeRun();
    if (!run) { renderHome(); showScreen("home"); return; }
    var p = run.puzzle;
    if (ringPuzzleId !== p.id) { outerOrder = C.outerLetters(p); setRingOrder(p); }
    if (run.mode === "daily") {
      $("play-kicker").textContent = "Daily #" + run.ref + " · " + C.longDate(run.ref);
      $("play-title").textContent = run.ref === C.todayNumber() ? "Today’s puzzle" : "Past puzzle";
    } else {
      $("play-kicker").textContent = "Free play · " + p.letters.length + " letters";
      $("play-title").textContent = "Free play";
    }
    var s = C.summaryFor(run.mode, run.ref);
    var r = s.rank;
    $("rank-name").textContent = r.name;
    $("left-count").textContent = String(s.left);
    $("left-label").textContent = s.left === 1 ? "word left" : "words left";
    var bar = $("rank-bar"), fill = $("rank-fill"), nextEl = $("rank-next");
    if (r.next) {
      var frac = Math.max(0, Math.min(1, r.next.done / r.next.span));
      fill.style.width = Math.round(frac * 100) + "%";
      bar.classList.remove("is-top");
      bar.setAttribute("aria-valuenow", String(Math.round(frac * 100)));
      bar.setAttribute("aria-valuetext", r.name + ": " + r.next.remaining + " more to reach " + r.next.name);
      nextEl.textContent = "Find " + r.next.remaining + " more " + (r.next.remaining === 1 ? "word" : "words") + " to reach " + r.next.name;
    } else {
      fill.style.width = "100%";
      bar.classList.add("is-top");
      bar.setAttribute("aria-valuenow", "100");
      bar.setAttribute("aria-valuetext", "Genius, the top rank");
      nextEl.textContent = s.left > 0 ? "Genius! " + s.left + " more " + (s.left === 1 ? "word" : "words") + " to find every word" : "Genius! You found every word.";
    }
    // found words
    var list = $("found-list");
    list.innerHTML = "";
    var sorted = s.found.slice().sort(function (a, b) { return a.length - b.length || (a < b ? -1 : a > b ? 1 : 0); });
    sorted.forEach(function (w) {
      var li = document.createElement("li");
      var pang = C.isPangram(p, w);
      if (pang) li.className = "is-pangram";
      if (w === lastFound) li.className += " is-new";
      if (pang) {
        var st = document.createElement("span");
        st.className = "star";
        st.setAttribute("aria-label", "Pangram");
        st.textContent = "★";
        li.appendChild(st);
      }
      li.appendChild(document.createTextNode(w));
      list.appendChild(li);
    });
    $("found-count").textContent = s.found.length + " of " + s.total + " words";
    $("found-empty").hidden = s.found.length > 0;
    lastFound = "";
    renderWordRow(false);
  }

  function render() {
    if (onScreen()) renderPlay(); else renderHome();
    updateSoundBtn();
  }

  /* ---------- actions ---------- */

  function openPlay() {
    var run = C.activeRun();
    if (!run) { renderHome(); showScreen("home"); return; }
    if (ringPuzzleId !== run.puzzle.id) { outerOrder = C.outerLetters(run.puzzle); }
    setRingOrder(run.puzzle);
    setMsg("", null);
    showScreen("play");
    renderPlay();
    layoutRing();
  }

  function goHome() {
    clearTimeout(winTimer);
    C.goHome();
    lastFound = "";
    setMsg("", null);
    renderHome();
    showScreen("home");
  }

  function onLetter(ch) {
    var res = C.addLetter(ch);
    if (!res.ok) {
      if (res.reason === "letters") {
        var btn = els.ring.querySelector('.key[data-letter="' + ch + '"]');
        if (btn) flashKey(btn);
        setMsg("Use only the 7 letters in this puzzle.", "error", 1800);
        shakeRow();
        play("bad");
      }
      return;
    }
    play("tap");
    if (msgTimer) { clearTimeout(msgTimer); setMsg("", null); }
    renderWordRow(true);
  }

  function onDelete() {
    var cur = C.current();
    if (!cur.length) return;
    C.delLetter();
    play("delete");
    setMsg("", null);
    var row = els.wordRow;
    row.innerHTML = "";
    var word = C.current();
    row.classList.toggle("is-empty", !word.length);
    for (var i = 0; i < word.length; i++) {
      var t = document.createElement("span");
      t.className = "tile";
      t.textContent = word.charAt(i);
      row.appendChild(t);
    }
    els.deleteBtn.disabled = !word.length;
    els.enterBtn.disabled = !word.length;
  }

  function flashKey(btn) {
    btn.classList.add("is-flash");
    setTimeout(function () { btn.classList.remove("is-flash"); }, 260);
  }

  function onSubmit() {
    var run = C.activeRun();
    if (!run) return;
    var p = run.puzzle;
    var typed = C.current();
    var res = C.submit();
    if (!res.ok) {
      if (res.reason === "empty") return;
      if (res.reason === "short") {
        setMsg("Too short. Words need 4 or more letters.", "error", 2400);
        shakeRow(); play("bad");
      } else if (res.reason === "centre") {
        setMsg("Every word must use the gold letter " + p.centre.toUpperCase() + ".", "error", 2600);
        shakeRow(); play("bad");
      } else if (res.reason === "letters") {
        setMsg("Use only the 7 letters in this puzzle.", "error", 2200);
        shakeRow(); play("bad");
      } else if (res.reason === "found") {
        setMsg("You already found " + res.word.toUpperCase() + ".", "error", 2200);
        shakeRow(); play("bad");
      } else if (res.reason === "unknown") {
        setMsg(res.word.toUpperCase() + " is not in this puzzle’s word list.", "error", 2400);
        shakeRow(); play("bad");
      } else {
        setMsg("", null);
      }
      renderWordRow(false);
      return;
    }
    lastFound = res.word;
    if (res.pangram) {
      showPangram(res.word);
      play(res.rankUp || res.all ? "win" : "pangram");
      setMsg("Pangram! " + res.word.toUpperCase() + " uses all 7 letters.", "good");
    } else if (res.all) {
      play("win");
      setMsg("All words found!", "good");
    } else if (res.rankUp) {
      play("rank");
      setMsg("Rank up: " + res.rank.name + "!", "rank");
      toast("Rank up: " + res.rank.name);
    } else {
      play("word");
      setMsg("Good word: " + res.word.toUpperCase(), "good", 1200);
    }
    renderPlay();
    if (res.all) {
      clearTimeout(winTimer);
      winTimer = setTimeout(function () { openWin(res.word); }, res.pangram ? 1300 : 700);
    }
  }

  /* ---------- sheets ---------- */

  function openSheet(id) {
    closeSheet(true);
    currentSheet = id;
    prevFocus = document.activeElement;
    var el = $(id);
    el.hidden = false;
    var btn = el.querySelector("[data-close]");
    if (btn) btn.focus();
  }

  function closeSheet(keepFocus) {
    if (!currentSheet) return;
    var el = $(currentSheet);
    if (el) el.hidden = true;
    currentSheet = null;
    if (!keepFocus && prevFocus && prevFocus.focus) { try { prevFocus.focus(); } catch (e) { /* ignore */ } }
    prevFocus = null;
  }

  function bitsHtml(letters, centre) {
    var out = "";
    letters.split("").forEach(function (ch) {
      out += '<i' + (ch === centre ? ' class="is-centre"' : '') + '>' + ch + "</i>";
    });
    return '<span class="day-row__bits" aria-hidden="true">' + out + "</span>";
  }

  function renderArchive() {
    var list = $("archive-list");
    list.innerHTML = "";
    C.archive().forEach(function (row) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "day-row" + (row.isToday ? " is-today" : "") + (row.genius ? " is-genius" : "");
      b.dataset.day = String(row.num);
      var statusMain, statusSmall;
      if (row.done) { statusMain = "All found ✓"; statusSmall = "Genius"; }
      else if (row.started) { statusMain = row.found + " / " + row.total; statusSmall = row.rankName; }
      else { statusMain = "New"; statusSmall = row.total + " words"; }
      b.innerHTML = '<span class="day-row__num">#' + row.num + '</span>' +
        '<span class="day-row__mid"><b>' + row.long + (row.isToday ? " · Today" : "") + '</b>' + bitsHtml(row.letters, row.centre) + '</span>' +
        '<span class="day-row__status">' + statusMain + '<small>' + statusSmall + '</small></span>';
      b.setAttribute("aria-label", "Daily " + row.num + ", " + row.long + ", " + (row.started ? row.found + " of " + row.total + " words, " + row.rankName : "not started"));
      list.appendChild(b);
    });
  }

  function renderFree() {
    var list = $("free-list");
    list.innerHTML = "";
    C.freeList().forEach(function (row) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "day-row" + (row.genius ? " is-genius" : "");
      b.dataset.free = String(row.id);
      var statusMain, statusSmall;
      if (row.done) { statusMain = "All found ✓"; statusSmall = "Genius"; }
      else if (row.started) { statusMain = row.found + " / " + row.total; statusSmall = row.rankName; }
      else { statusMain = "New"; statusSmall = row.total + " words"; }
      b.innerHTML = '<span class="day-row__num">' + row.id + '</span>' +
        '<span class="day-row__mid">' + bitsHtml(row.letters, row.centre) + '</span>' +
        '<span class="day-row__status">' + statusMain + '<small>' + statusSmall + '</small></span>';
      b.setAttribute("aria-label", "Free play puzzle " + row.id + ", " + row.total + " words, " + (row.started ? row.found + " found" : "not started"));
      list.appendChild(b);
    });
  }

  function renderStats() {
    var s = C.stats();
    $("stats-played").textContent = String(s.playedDays);
    $("stats-genius").textContent = String(s.geniusDays);
    $("stats-pangrams").textContent = String(s.pangrams + s.freePangrams);
    var items = [
      ["Words found on daily puzzles", String(s.totalWords)],
      ["Pangrams found on daily puzzles", String(s.pangrams)],
      ["Words found in free play", String(s.freeWords)],
      ["Longest word", s.longest ? s.longest.toUpperCase() : "—"],
      ["Best daily puzzle", s.bestWords ? s.bestWords + " words on " + C.shortDate(s.bestDay) : "—"]
    ];
    var ul = $("stats-list");
    ul.innerHTML = "";
    items.forEach(function (it) {
      var li = document.createElement("li");
      var sp = document.createElement("span");
      sp.textContent = it[0];
      var bb = document.createElement("b");
      bb.textContent = it[1];
      li.appendChild(sp); li.appendChild(bb);
      ul.appendChild(li);
    });
  }

  function openWin(newWord) {
    var run = C.activeRun();
    if (!run) return;
    var s = C.summaryFor(run.mode, run.ref);
    var longest = s.found.reduce(function (a, w) { return w.length > a.length ? w : a; }, "");
    $("win-kicker").textContent = run.mode === "daily" ? "Daily #" + run.ref + " · " + C.longDate(run.ref) : "Free play";
    $("win-title").textContent = "You found every word!";
    $("win-rank").textContent = s.rank.name;
    $("win-words").textContent = s.found.length + " / " + s.total;
    $("win-pangrams").textContent = String(s.pangrams);
    $("win-longest").textContent = longest.toUpperCase();
    var note = run.mode === "daily"
      ? (run.ref === C.todayNumber() ? "Come back tomorrow for a new puzzle." : "Play today’s puzzle next, or pick another day in Past days.")
      : "Pick another set of letters in Free play.";
    if (s.pangrams === 0) note += " There is still a pangram to find.";
    $("win-note").textContent = note;
    var next = $("win-next");
    if (run.mode === "daily" && run.ref === C.todayNumber()) {
      next.hidden = true;
    } else {
      next.hidden = false;
      next.textContent = run.mode === "daily" ? "Play today’s puzzle" : (run.ref < C.PUZZLES.length ? "Next puzzle" : "First puzzle");
    }
    openSheet("win-sheet");
  }

  /* ---------- top bar sound ---------- */

  function updateSoundBtn() {
    var on = C.soundOn();
    var btn = $("sound-btn");
    if (!btn) return;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? "Sound on" : "Sound off");
    btn.title = on ? "Sound on" : "Sound off";
    var use = $("sound-use");
    if (use) use.setAttribute("href", on ? "#ic-sound-on" : "#ic-sound-off");
  }

  /* ---------- events ---------- */

  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }

  function bind() {
    on($("daily-play"), "click", function () {
      play("ui");
      if (C.startDaily(C.todayNumber())) openPlay();
    });
    on($("archive-btn"), "click", function () { play("ui"); renderArchive(); openSheet("archive-sheet"); });
    on($("free-btn"), "click", function () { play("ui"); renderFree(); openSheet("free-sheet"); });
    on($("stats-btn"), "click", function () { play("ui"); renderStats(); openSheet("stats-sheet"); });
    on($("sound-btn"), "click", function () { C.toggleSound(); updateSoundBtn(); if (C.soundOn()) play("ui"); });

    on($("play-back"), "click", function () { play("ui"); goHome(); });
    on($("shuffle-btn"), "click", function () { shuffleRing(); });
    on($("delete-btn"), "click", function () { onDelete(); });
    on($("enter-btn"), "click", function () { onSubmit(); });

    on(els.ring, "click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest(".key") : null;
      if (!b) return;
      var ch = b.dataset.letter;
      if (ch) onLetter(ch);
    });

    on($("archive-list"), "click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest(".day-row") : null;
      if (!b) return;
      var num = +b.dataset.day;
      play("ui");
      closeSheet(true);
      C.startDaily(num);
      lastFound = "";
      openPlay();
    });
    on($("free-list"), "click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest(".day-row") : null;
      if (!b) return;
      var id = +b.dataset.free;
      play("ui");
      closeSheet(true);
      C.startFree(id);
      lastFound = "";
      openPlay();
    });
    on($("win-next"), "click", function () {
      play("ui");
      var run = C.activeRun();
      closeSheet(true);
      if (!run) return;
      if (run.mode === "daily") {
        C.startDaily(C.todayNumber());
      } else {
        var nextId = run.ref < C.PUZZLES.length ? run.ref + 1 : 1;
        C.startFree(nextId);
      }
      lastFound = "";
      openPlay();
    });
    on($("win-home"), "click", function () { play("ui"); closeSheet(true); goHome(); });

    // close buttons and backdrop for every sheet
    ["archive-sheet", "free-sheet", "stats-sheet", "win-sheet"].forEach(function (id) {
      var ov = $(id);
      if (!ov) return;
      on(ov, "click", function (e) {
        if (e.target === ov) { closeSheet(); return; }
        var b = e.target && e.target.closest ? e.target.closest("[data-close]") : null;
        if (b) closeSheet();
      });
    });

    // A pointer click should not leave focus on a game button, or the next Enter key would press it again.
    document.addEventListener("click", function (e) {
      if (!e.detail || e.detail < 1) return;
      var b = e.target && e.target.closest ? e.target.closest("button") : null;
      if (b && b.closest("#ring, .controls, .play-head")) b.blur();
    });

    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", function () { if (onScreen()) layoutRing(); });
  }

  function onKey(e) {
    if (currentSheet) {
      if (e.key === "Escape") { e.preventDefault(); closeSheet(); }
      return;
    }
    if (!onScreen()) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = e.target && e.target.tagName ? e.target.tagName : "";
    if (e.key === "Backspace") {
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      onDelete();
    } else if (e.key === "Enter") {
      // let a focused button handle its own Enter (tap a letter with the keyboard)
      if (e.target && e.target.closest && e.target.closest("button")) return;
      e.preventDefault();
      onSubmit();
    } else if (e.key.length === 1 && /[a-zA-Z]/.test(e.key)) {
      e.preventDefault();
      onLetter(e.key.toLowerCase());
    }
  }

  /* ---------- start ---------- */

  function init() {
    els.screenHome = $("screen-home");
    els.screenPlay = $("screen-play");
    els.ring = $("ring");
    els.wordRow = $("word-row");
    els.msg = $("msg");
    els.deleteBtn = $("delete-btn");
    els.enterBtn = $("enter-btn");
    buildRing();
    bind();
    updateSoundBtn();
    var run = C.activeRun();
    if (run) { openPlay(); }
    else { renderHome(); showScreen("home"); }
  }

  window.SpellingBeeUI = {
    render: render,
    openPlay: openPlay,
    openSheet: openSheet,
    closeSheet: closeSheet
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
