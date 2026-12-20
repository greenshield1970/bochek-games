/* Mahjong screen: 144 tile buttons on the turtle layout, tap to select and match, hints, shuffle, undo,
   timer, win sheet and small synth sounds. All board logic lives in game.js (window.MahjongCore). */
(function () {
  "use strict";

  var Core = window.MahjongCore;
  var N = Core.N;
  var L = Core.layout;
  var LEAVE_MS = 190; // keep in step with the tile-leave animation in styles.css

  var $ = function (id) { return document.getElementById(id); };
  var boardEl, timeEl, leftEl, movesEl, undoBtn, hintBtn, shuffleBtn, newBtn, soundBtn, soundUse;
  var toastEl, overEl, overTimeEl, overMovesEl, overNoteEl, overAgainBtn, overCloseBtn;

  var tileEls = [];      // index -> button element
  var geo = { pad: 6, gap: 1, tw: 28, th: 36, ox: 3, oy: 4 };
  var gen = 0;           // bumps on new game, undo and shuffle so old timers do nothing
  var toastTimer = 0;
  var hintTimer = 0;
  var leaving = {};      // tiles that are fading out right now, so sync() leaves them alone
  var overOpen = false;
  var audio = null;

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  /* ---------- Faces ---------- */

  var SUIT_GLYPH = { b: "bubble", r: "reed", l: "lantern" };
  var SEASON_GLYPH = { 1: "sprout", 2: "sun", 3: "leaf", 4: "snow" };
  var SEASON_NAME = { 1: "Spring sprout", 2: "Summer sun", 3: "Autumn leaf", 4: "Winter snow" };
  var WIND_NAME = { E: "East wind", S: "South wind", W: "West wind", N: "North wind" };
  var DRAGON_NAME = { R: "Red dragon", G: "Green dragon", W: "White dragon" };

  /* Class and inner markup for one face. Symbols are <use> refs into the sprite in index.html. */
  function zClass(i) { return L.cells[i].z ? " tile--z" + L.cells[i].z : ""; }

  function faceMarkup(face) {
    var c = face.charAt(0), tail = face.slice(1);
    if (SUIT_GLYPH[c]) {
      return {
        cls: "t-" + c,
        html: '<svg class="tile__glyph" viewBox="0 0 24 24" aria-hidden="true"><use href="#g-' + SUIT_GLYPH[c] + '"></use></svg>' +
              '<span class="tile__num">' + tail + "</span>"
      };
    }
    if (c === "w") return { cls: "t-w", html: '<span class="tile__big">' + tail + "</span>" };
    if (c === "d") return { cls: "t-d" + tail, html: '<span class="tile__big">' + tail + "</span>" };
    if (face === "F") {
      return { cls: "t-f", html: '<svg class="tile__glyph tile__glyph--solo" viewBox="0 0 24 24" aria-hidden="true"><use href="#g-flower"></use></svg>' };
    }
    return {
      cls: "t-s" + tail,
      html: '<svg class="tile__glyph tile__glyph--solo" viewBox="0 0 24 24" aria-hidden="true"><use href="#g-' + SEASON_GLYPH[tail] + '"></use></svg>'
    };
  }

  function faceName(face) {
    var c = face.charAt(0), tail = face.slice(1);
    if (c === "b") return "Bubble " + tail;
    if (c === "r") return "Reed " + tail;
    if (c === "l") return "Lantern " + tail;
    if (c === "w") return WIND_NAME[tail] || "Wind";
    if (c === "d") return DRAGON_NAME[tail] || "Dragon";
    if (face === "F") return "Flower";
    return SEASON_NAME[tail] || "Season";
  }

  /* ---------- Layout ---------- */

  function measure() {
    var cs = window.getComputedStyle(boardEl);
    var pad = parseFloat(cs.paddingLeft), border = parseFloat(cs.borderLeftWidth);
    if (!isFinite(pad)) pad = 6;
    if (!isFinite(border)) border = 3;
    var inner = boardEl.clientWidth - pad * 2;
    var gap = 1;
    var tw = (inner - 11 * gap) / 12;
    var th = Math.round(tw * 1.3 * 100) / 100;
    var innerH = 8 * th + 7 * gap;
    geo = { pad: pad, gap: gap, tw: tw, th: th, ox: tw * 0.3, oy: th * 0.26 };
    boardEl.style.setProperty("--tw", tw.toFixed(2) + "px");
    boardEl.style.setProperty("--th", th.toFixed(2) + "px");
    boardEl.style.height = (innerH + pad * 2 + border * 2).toFixed(2) + "px";
  }

  function placeTiles() {
    for (var i = 0; i < N; i++) {
      var c = L.cells[i], el = tileEls[i];
      var x = geo.pad + c.x * (geo.tw + geo.gap) - c.z * geo.ox;
      var y = geo.pad + c.y * (geo.th + geo.gap) - c.z * geo.oy;
      el.style.left = x.toFixed(2) + "px";
      el.style.top = y.toFixed(2) + "px";
      el.style.width = geo.tw.toFixed(2) + "px";
      el.style.height = geo.th.toFixed(2) + "px";
      el.style.zIndex = String(c.z * 10);
    }
  }

  /* ---------- Drawing ---------- */

  function buildTiles() {
    var frag = document.createDocumentFragment();
    for (var i = 0; i < N; i++) {
      var el = document.createElement("button");
      var c = L.cells[i];
      el.type = "button";
      el.className = "tile" + zClass(i);
      el.dataset.i = String(i);
      el.style.zIndex = String(c.z * 10);
      el.innerHTML = '<span class="tile__face"></span>';
      tileEls.push(el);
      frag.appendChild(el);
    }
    boardEl.appendChild(frag);
  }

  /* Set each tile's face and colours from the board. Called on load, new game, shuffle and undo. */
  function paintFaces() {
    var st = Core.state();
    for (var i = 0; i < N; i++) {
      var el = tileEls[i], face = st.slots[i];
      var old = el.querySelector(".tile__face");
      var m = face ? faceMarkup(face) : { cls: "", html: "" };
      el.className = "tile " + m.cls + zClass(i);
      old.innerHTML = m.html;
    }
  }

  /* Bring the tile classes and labels in line with the game state. Keeps hint and leaving classes. */
  function sync() {
    var st = Core.state();
    for (var i = 0; i < N; i++) {
      var el = tileEls[i], face = st.slots[i], gone = face === null;
      el.classList.toggle("is-gone", gone && !leaving[i]);
      el.classList.toggle("is-sel", !gone && st.selected === i);
      var freeNow = !gone && Core.isFree(i);
      el.classList.toggle("is-free", freeNow);
      el.classList.toggle("is-blocked", !gone && !freeNow);
      var state = gone ? "removed" : (Core.isFree(i) ? "free" : "blocked");
      el.setAttribute("aria-label", (gone ? "" : faceName(face) + " tile, " + state));
      el.setAttribute("aria-disabled", gone ? "true" : "false");
    }
    var noneLeft = Core.remaining() === 0;
    hintBtn.disabled = noneLeft || st.won;
    shuffleBtn.disabled = noneLeft || st.won || Core.remaining() < 2;
  }

  function clearHints() {
    window.clearTimeout(hintTimer);
    for (var i = 0; i < N; i++) tileEls[i].classList.remove("is-hint");
  }

  function updateHud(bumpEl) {
    var st = Core.state();
    timeEl.textContent = fmtTime(st.elapsed);
    leftEl.textContent = String(Core.remaining());
    movesEl.textContent = String(st.moves);
    undoBtn.disabled = !st.undo.length || st.won;
    if (bumpEl) {
      bumpEl.classList.remove("is-bump");
      void bumpEl.offsetWidth;
      bumpEl.classList.add("is-bump");
    }
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove("is-on"); }, 2600);
  }

  /* ---------- Sound (small synth blips, made on first tap, never blocks play) ---------- */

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

  function sfx(kind) {
    var st = Core.state();
    if (!st || !st.sound) return;
    if (!ensureAudio()) return;
    if (audio.state === "suspended") { try { audio.resume(); } catch (e) {} }
    if (kind === "pick") {
      tone(520, 0.05, "sine", 0.055, 0, 580);
    } else if (kind === "drop") {
      tone(380, 0.05, "sine", 0.045, 0, 320);
    } else if (kind === "match") {
      tone(440, 0.1, "triangle", 0.08, 0, 520);
      tone(660, 0.1, "sine", 0.045, 0.04);
    } else if (kind === "nomatch") {
      tone(210, 0.08, "sine", 0.055, 0, 170);
    } else if (kind === "blocked") {
      tone(130, 0.11, "square", 0.035, 0, 100);
    } else if (kind === "hint") {
      tone(700, 0.07, "sine", 0.05);
      tone(880, 0.09, "sine", 0.05, 0.08);
    } else if (kind === "undo") {
      tone(300, 0.09, "sine", 0.06, 0, 220);
    } else if (kind === "shuffle") {
      tone(392, 0.06, "triangle", 0.055);
      tone(494, 0.06, "triangle", 0.055, 0.05);
      tone(587, 0.08, "triangle", 0.055, 0.1);
    } else if (kind === "new") {
      tone(392, 0.09, "triangle", 0.07);
      tone(523, 0.12, "triangle", 0.07, 0.07);
    } else if (kind === "win") {
      tone(523, 0.12, "triangle", 0.085);
      tone(659, 0.12, "triangle", 0.085, 0.11);
      tone(784, 0.12, "triangle", 0.085, 0.22);
      tone(1046, 0.26, "triangle", 0.085, 0.33);
    }
  }

  function syncSoundBtn() {
    var on = Core.state().sound;
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    soundBtn.setAttribute("aria-label", on ? "Sound on. Turn sound off" : "Sound off. Turn sound on");
    soundUse.setAttribute("href", on ? "#ic-sound" : "#ic-mute");
  }

  /* ---------- Win sheet ---------- */

  function showWin() {
    var st = Core.state(), parts = [];
    overTimeEl.textContent = fmtTime(st.elapsed);
    overMovesEl.textContent = String(st.moves);
    parts.push("Games won: " + st.stats.won);
    if (st.stats.bestTime) parts.push("best " + fmtTime(st.stats.bestTime));
    if (st.stats.bestMoves) parts.push(st.stats.bestMoves + " moves");
    overNoteEl.textContent = parts.join(" · ");
    overEl.hidden = false;
    overOpen = true;
    document.body.classList.add("is-over");
    window.setTimeout(function () { try { overAgainBtn.focus(); } catch (e) {} }, 40);
  }

  function hideWin() {
    overEl.hidden = true;
    overOpen = false;
    document.body.classList.remove("is-over");
  }

  /* ---------- Actions ---------- */

  function onTileTap(el) {
    if (overOpen) return;
    var i = Number(el.dataset.i);
    clearHints();
    var res = Core.tap(i);
    if (res.type === "select") {
      sfx("pick");
      sync();
      updateHud(null);
    } else if (res.type === "deselect") {
      sfx("drop");
      sync();
      updateHud(null);
    } else if (res.type === "nomatch") {
      sfx("nomatch");
      sync();
      updateHud(null);
    } else if (res.type === "blocked") {
      sfx("blocked");
      el.classList.remove("is-shake");
      void el.offsetWidth;
      el.classList.add("is-shake");
      window.setTimeout(function () { el.classList.remove("is-shake"); }, 360);
      toast("Blocked. Clear the tile on top of it, or open one side.");
    } else if (res.type === "match") {
      sfx("match");
      var a = tileEls[res.a], b = tileEls[res.b];
      leaving[res.a] = true;
      leaving[res.b] = true;
      [a, b].forEach(function (t) {
        t.classList.remove("is-sel");
        t.classList.add("is-leaving");
      });
      updateHud(movesChip);
      sync();
      var g = gen;
      window.setTimeout(function () {
        delete leaving[res.a];
        delete leaving[res.b];
        if (g !== gen) return;
        a.classList.remove("is-leaving");
        b.classList.remove("is-leaving");
        sync();
        if (res.won) {
          sfx("win");
          showWin();
        }
      }, LEAVE_MS);
    }
  }

  function doUndo() {
    if (overOpen) return;
    var r = Core.undo();
    if (!r) return;
    gen++;
    leaving = {};
    clearHints();
    for (var i = 0; i < N; i++) tileEls[i].classList.remove("is-leaving");
    sync();
    updateHud(null);
    sfx("undo");
    toast("Move taken back.");
  }

  function doHint() {
    if (overOpen) return;
    clearHints();
    var pair = Core.hint();
    if (!pair) {
      sfx("nomatch");
      toast("No free matching pair right now. Try Undo or Shuffle.");
      return;
    }
    tileEls[pair[0]].classList.add("is-hint");
    tileEls[pair[1]].classList.add("is-hint");
    sfx("hint");
    hintTimer = window.setTimeout(function () { clearHints(); }, 2800);
  }

  function doShuffle() {
    if (overOpen) return;
    clearHints();
    if (!Core.shuffle()) {
      toast("Nothing to shuffle right now.");
      return;
    }
    gen++;
    leaving = {};
    paintFaces();
    sync();
    updateHud(null);
    sfx("shuffle");
    toast("Tiles shuffled. The board can still be cleared.");
  }

  function startNew() {
    gen++;
    leaving = {};
    clearHints();
    hideWin();
    Core.newGame();
    paintFaces();
    sync();
    updateHud(null);
    sfx("new");
  }

  function onKey(e) {
    if (e.key === "Escape" && overOpen) { hideWin(); }
  }

  /* ---------- Start-up ---------- */

  function init() {
    boardEl = $("board");
    timeEl = $("time");
    leftEl = $("left");
    movesEl = $("moves");
    movesChip = movesEl.parentNode;
    undoBtn = $("undo-btn");
    hintBtn = $("hint-btn");
    shuffleBtn = $("shuffle-btn");
    newBtn = $("new-btn");
    soundBtn = $("sound-btn");
    soundUse = $("sound-icon");
    toastEl = $("toast");
    overEl = $("over");
    overTimeEl = $("over-time");
    overMovesEl = $("over-moves");
    overNoteEl = $("over-note");
    overAgainBtn = $("over-again");
    overCloseBtn = $("over-close");

    Core.load();
    buildTiles();
    measure();
    placeTiles();
    paintFaces();
    sync();
    updateHud(null);
    syncSoundBtn();

    boardEl.addEventListener("click", function (e) {
      var el = e.target && e.target.closest ? e.target.closest(".tile") : null;
      if (el && boardEl.contains(el)) onTileTap(el);
    });

    undoBtn.addEventListener("click", doUndo);
    hintBtn.addEventListener("click", doHint);
    shuffleBtn.addEventListener("click", doShuffle);
    newBtn.addEventListener("click", startNew);
    overAgainBtn.addEventListener("click", startNew);
    overCloseBtn.addEventListener("click", hideWin);
    overEl.addEventListener("click", function (e) { if (e.target === overEl) hideWin(); });
    window.addEventListener("keydown", onKey);

    soundBtn.addEventListener("click", function () {
      var st = Core.state();
      Core.setSound(!st.sound);
      syncSoundBtn();
      if (Core.state().sound) sfx("new");
    });

    window.addEventListener("resize", function () {
      measure();
      placeTiles();
    });
    window.addEventListener("orientationchange", function () {
      window.setTimeout(function () { measure(); placeTiles(); }, 120);
    });

    window.setInterval(function () {
      var st = Core.state();
      if (st && st.started && !st.won) {
        Core.tick(1);
        timeEl.textContent = fmtTime(Core.state().elapsed);
      }
    }, 1000);

    window.addEventListener("pagehide", function () {
      try { Core.save(); } catch (e) {}
    });
  }
  var movesChip;

  init();
})();
