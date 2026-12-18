/* 2048 screen: board drawing, tile slide and merge animation, swipe and keys, sound, game-over sheet. */
(function () {
  "use strict";

  var Core = window.Core2048;
  var SLIDE_MS = 115; // keep in step with the transform transition in styles.css

  var $ = function (id) { return document.getElementById(id); };
  var boardEl, tilesEl, scoreEl, bestEl, scoreChip, bestChip, undoBtn, newBtn, soundBtn, soundUse;
  var bannerEl, overEl, overScoreEl, overBestEl, overNoteEl, overTryBtn, overCloseBtn;

  var tileEls = {};        // tile id -> element
  var geo = { cell: 80, gap: 8 }; // cell and gap size in px, measured from the board
  var busy = false;        // true while tiles slide
  var overOpen = false;    // true while the game-over sheet is up
  var gen = 0;             // bumps on new game and undo, so old timers do nothing
  var bannerTimer = 0;
  var audio = null;

  function fmt(n) { return Number(n).toLocaleString("en-US"); }

  /* ---------- Layout ---------- */

  function measure() {
    var cs = window.getComputedStyle(boardEl);
    var pad = parseFloat(cs.paddingLeft);
    var gap = parseFloat(cs.getPropertyValue("--gap"));
    if (!isFinite(pad)) pad = 9;
    if (!isFinite(gap)) gap = 8;
    var inner = boardEl.clientWidth - pad * 2 - gap * 3;
    geo.gap = gap;
    geo.cell = Math.max(24, inner / 4);
  }

  function px(r, c) {
    var step = geo.cell + geo.gap;
    return "translate(" + (c * step).toFixed(2) + "px," + (r * step).toFixed(2) + "px)";
  }

  function tileClass(v) { return "t" + (v <= 4096 ? v : "hi"); }

  function fontFor(v) {
    var len = String(v).length;
    var f = len <= 2 ? 0.5 : len === 3 ? 0.41 : len === 4 ? 0.32 : len === 5 ? 0.265 : 0.225;
    return Math.round(geo.cell * f);
  }

  /* Set size, colours, position and number of one tile element. Does not set animation classes. */
  function paintTile(el, v, r, c) {
    el.className = "tile " + tileClass(v);
    el.style.width = geo.cell.toFixed(2) + "px";
    el.style.height = geo.cell.toFixed(2) + "px";
    el.style.transform = px(r, c);
    el.firstChild.textContent = v;
    el.firstChild.style.fontSize = fontFor(v) + "px";
  }

  function makeTile(id, v, r, c, spawnAnim) {
    var el = document.createElement("div");
    var face = document.createElement("span");
    face.className = "tile__face";
    el.appendChild(face);
    el.dataset.id = id;
    tilesEl.appendChild(el);
    tileEls[id] = el;
    paintTile(el, v, r, c);
    if (spawnAnim) el.classList.add("tile--spawn");
    return el;
  }

  /* Draw the whole board from the game state. Used on load, undo and resize. */
  function renderAll(spawnAnim) {
    var st = Core.state(), seen = {}, r, c, t, el;
    for (r = 0; r < 4; r++) {
      for (c = 0; c < 4; c++) {
        t = st.board[r][c];
        if (!t) continue;
        seen[t.id] = true;
        el = tileEls[t.id];
        if (!el) { makeTile(t.id, t.v, r, c, !!spawnAnim); continue; }
        paintTile(el, t.v, r, c);
      }
    }
    Object.keys(tileEls).forEach(function (id) {
      if (!seen[id]) {
        tilesEl.removeChild(tileEls[id]);
        delete tileEls[id];
      }
    });
  }

  /* ---------- Score board ---------- */

  function bump(el) {
    el.classList.remove("is-bump");
    void el.offsetWidth; // restart the animation
    el.classList.add("is-bump");
  }

  function updateHud(gained, newBest) {
    var st = Core.state();
    scoreEl.textContent = fmt(st.score);
    bestEl.textContent = fmt(st.best);
    undoBtn.disabled = !Core.canUndo();
    if (gained > 0) {
      var g = document.createElement("span");
      g.className = "gain";
      g.textContent = "+" + fmt(gained);
      g.setAttribute("aria-hidden", "true");
      scoreChip.appendChild(g);
      window.setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 760);
      bump(scoreChip);
    }
    if (newBest) bump(bestChip);
  }

  function banner(text) {
    bannerEl.textContent = text;
    bannerEl.classList.add("is-on");
    window.clearTimeout(bannerTimer);
    bannerTimer = window.setTimeout(function () { bannerEl.classList.remove("is-on"); }, 2600);
  }

  /* ---------- Sound (small synth blips, made on the first tap, never blocks play) ---------- */

  function ensureAudio() {
    if (audio) return audio;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { audio = new AC(); } catch (e) { audio = null; }
    return audio;
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!audio) return;
    try {
      var t0 = audio.currentTime + (delay || 0);
      var o = audio.createOscillator();
      var g = audio.createGain();
      o.type = type || "triangle";
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.07, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(audio.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
    } catch (e) { /* sound is optional */ }
  }

  function sfx(kind, value) {
    var st = Core.state();
    if (!st || !st.sound) return;
    if (!ensureAudio()) return;
    if (audio.state === "suspended") { try { audio.resume(); } catch (e) {} }
    if (kind === "move") {
      tone(190, 0.06, "sine", 0.05, 0, 150);
    } else if (kind === "merge") {
      var step = Math.max(0, Math.min(10, Math.log((value || 4) / 4) / Math.LN2));
      var f = 300 + step * 46;
      tone(f, 0.11, "triangle", 0.085, 0, f * 1.35);
      tone(f * 2, 0.07, "sine", 0.035, 0.02);
    } else if (kind === "new") {
      tone(392, 0.09, "triangle", 0.07);
      tone(523, 0.12, "triangle", 0.07, 0.07);
    } else if (kind === "undo") {
      tone(280, 0.09, "sine", 0.06, 0, 200);
    } else if (kind === "win") {
      tone(523, 0.12, "triangle", 0.085);
      tone(659, 0.12, "triangle", 0.085, 0.11);
      tone(784, 0.22, "triangle", 0.085, 0.22);
    } else if (kind === "over") {
      tone(330, 0.16, "triangle", 0.075);
      tone(262, 0.16, "triangle", 0.075, 0.15);
      tone(196, 0.32, "triangle", 0.085, 0.3);
    }
  }

  function syncSoundBtn() {
    var on = Core.state().sound;
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    soundBtn.setAttribute("aria-label", on ? "Sound on. Turn sound off" : "Sound off. Turn sound on");
    soundUse.setAttribute("href", on ? "#ic-sound" : "#ic-mute");
  }

  /* ---------- Moves and animation ---------- */

  function tryMove(dir) {
    if (busy || overOpen) return false;
    var res = Core.move(dir);
    if (!res.moved) return false;

    busy = true;
    var g = gen;
    sfx("move");

    // Slide every tile that moves toward its new cell.
    res.moves.forEach(function (m) {
      var el = tileEls[m.id];
      if (!el) return;
      el.classList.add("tile--anim");
      el.style.transform = px(m.toR, m.toC);
    });

    updateHud(res.gained, res.newBest);

    window.setTimeout(function () {
      if (g !== gen) return;
      settle(res);
    }, SLIDE_MS);
    return true;
  }

  /* Called when the slide is done: merge tiles pop, the absorbed tiles leave, the new tile appears. */
  function settle(res) {
    var bestMerge = 0;
    res.moves.forEach(function (m) {
      var el = tileEls[m.id];
      if (!el) return;
      if (m.absorbed) {
        tilesEl.removeChild(el);
        delete tileEls[m.id];
        return;
      }
      if (m.merged) {
        paintTile(el, m.value, m.toR, m.toC);
        el.classList.add("tile--pop");
        if (m.value > bestMerge) bestMerge = m.value;
      }
    });
    if (res.spawn) makeTile(res.spawn.id, res.spawn.v, res.spawn.r, res.spawn.c, true);
    if (bestMerge) sfx("merge", bestMerge);

    busy = false;
    updateHud(0, false);

    if (res.wonNow) {
      sfx("win");
      banner("2048! Keep going for a higher score.");
    }
    if (res.over) {
      sfx("over");
      var g = gen;
      window.setTimeout(function () {
        if (g === gen && Core.state().over && !overOpen) showOver();
      }, 280);
    }
  }

  function startNew() {
    gen++;
    busy = false;
    hideOver();
    Core.newGame();
    measure();
    renderAll(true);
    updateHud(0, false);
    sfx("new");
  }

  function doUndo() {
    if (busy || !Core.canUndo()) return;
    gen++;
    hideOver();
    if (!Core.undo()) return;
    measure();
    renderAll(false);
    updateHud(0, false);
    sfx("undo");
    banner("Move taken back.");
  }

  /* ---------- Game-over sheet ---------- */

  function showOver() {
    var st = Core.state();
    overScoreEl.textContent = fmt(st.score);
    overBestEl.textContent = fmt(st.best);
    overNoteEl.hidden = !(st.score > 0 && st.score >= st.best);
    overEl.hidden = false;
    overOpen = true;
    document.body.classList.add("is-over");
    window.setTimeout(function () { try { overTryBtn.focus(); } catch (e) {} }, 40);
  }

  function hideOver() {
    overEl.hidden = true;
    overOpen = false;
    document.body.classList.remove("is-over");
  }

  /* ---------- Input ---------- */

  var KEY_DIR = {
    ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
    a: "left", d: "right", w: "up", s: "down"
  };

  function onKey(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (overOpen) {
      if (e.key === "Escape") { e.preventDefault(); hideOver(); }
      return;
    }
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    var dir = KEY_DIR[k];
    if (!dir) return;
    e.preventDefault();
    tryMove(dir);
  }

  var swipe = null;

  function onDown(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (busy || overOpen) return;
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { boardEl.setPointerCapture(e.pointerId); } catch (err) {}
  }

  function onUp(e) {
    if (!swipe || swipe.id !== e.pointerId) return;
    var dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    swipe = null;
    var ax = Math.abs(dx), ay = Math.abs(dy);
    if (Math.max(ax, ay) < 22) return;
    if (ax > ay) tryMove(dx > 0 ? "right" : "left");
    else tryMove(dy > 0 ? "down" : "up");
  }

  function onCancel() { swipe = null; }

  /* ---------- Start-up ---------- */

  function init() {
    boardEl = $("board");
    tilesEl = $("tiles");
    scoreEl = $("score");
    bestEl = $("best");
    scoreChip = $("score-chip");
    bestChip = $("best-chip");
    undoBtn = $("undo-btn");
    newBtn = $("new-btn");
    soundBtn = $("sound-btn");
    soundUse = $("sound-icon");
    bannerEl = $("banner");
    overEl = $("over");
    overScoreEl = $("over-score");
    overBestEl = $("over-best");
    overNoteEl = $("over-note");
    overTryBtn = $("over-try");
    overCloseBtn = $("over-close");

    var cells = $("cells"), i, d;
    for (i = 0; i < 16; i++) {
      d = document.createElement("div");
      d.className = "cell";
      cells.appendChild(d);
    }

    Core.load();
    measure();
    renderAll(false);
    updateHud(0, false);
    syncSoundBtn();

    boardEl.addEventListener("pointerdown", onDown);
    boardEl.addEventListener("pointerup", onUp);
    boardEl.addEventListener("pointercancel", onCancel);
    boardEl.addEventListener("dragstart", function (e) { e.preventDefault(); });
    window.addEventListener("keydown", onKey);

    undoBtn.addEventListener("click", doUndo);
    newBtn.addEventListener("click", startNew);
    overTryBtn.addEventListener("click", startNew);
    overCloseBtn.addEventListener("click", hideOver);
    overEl.addEventListener("click", function (e) { if (e.target === overEl) hideOver(); });

    soundBtn.addEventListener("click", function () {
      var st = Core.state();
      Core.setSound(!st.sound);
      syncSoundBtn();
      if (Core.state().sound) sfx("new");
    });

    window.addEventListener("resize", function () {
      measure();
      renderAll(false);
    });

    window.addEventListener("pagehide", function () {
      try { Core.save(); } catch (e) {}
    });

    // A board left with no moves (saved mid-game-over) shows the sheet again on load.
    if (Core.state().over) {
      window.setTimeout(function () { if (Core.state().over && !overOpen) showOver(); }, 220);
    }
  }

  init();
})();
