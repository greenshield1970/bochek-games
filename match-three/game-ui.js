/* Match Three screen: 8x8 board of chunky candy tiles, tap-tap or swipe to swap, clear, fall and refill
   animations, level goals, win and try-again sheets, level map, sounds and save.
   All board and level logic lives in game.js (window.MatchThreeCore). */
(function () {
  "use strict";

  var Core = window.MatchThreeCore;
  var SIZE = Core.SIZE;
  var CELLS = Core.CELLS;
  var TYPE_NAMES = { sun: "Sun", drop: "Drop", leaf: "Leaf", berry: "Berry", bloom: "Bloom", gem: "Gem" };
  var SWAP_MS = 140;  // keep in step with .tile.is-swapping in styles.css
  var POP_MS = 190;   // keep in step with .tile.is-pop
  var STAR_LABELS = ["", "1 star", "2 stars", "3 stars"];

  var $ = function (id) { return document.getElementById(id); };
  var boardEl, levelEl, levelNameEl, movesEl, scoreEl, goalsEl, movesChip, scoreChip;
  var levelsBtn, levelsBtn2, restartBtn, soundBtn, soundUse;
  var toastEl, overEl, overKickerEl, overTitleEl, overStarsEl, overScoreEl, overMovesEl, overNoteEl;
  var overPrimaryBtn, overPrimaryTxt, overPrimaryUse, overSecondaryBtn, overSecondaryTxt, overCloseBtn;
  var levelsEl, lvlListEl, levelsCloseBtn;

  var els = [];          // position -> tile button
  var geo = { pad: 6, cell: 40, gap: 4, step: 44 };
  var sel = null;        // selected position, or null
  var busy = false;      // true while a swap or cascade animates
  var drag = null;       // pointer down on a tile
  var toastTimer = 0;
  var audio = null;

  function rowOf(i) { return Math.floor(i / SIZE); }
  function colOf(i) { return i % SIZE; }
  function adjacent(a, b) { return Math.abs(rowOf(a) - rowOf(b)) + Math.abs(colOf(a) - colOf(b)) === 1; }
  function sheetOpen() { return !overEl.hidden || !levelsEl.hidden; }

  /* ---------- Build and layout ---------- */

  function buildTiles() {
    var frag = document.createDocumentFragment();
    for (var i = 0; i < CELLS; i++) {
      var el = document.createElement("button");
      el.type = "button";
      el.className = "tile";
      el.dataset.i = String(i);
      el.innerHTML = '<svg class="tile__ico" viewBox="0 0 24 24" aria-hidden="true"><use href="#m-sun"></use></svg>';
      els.push(el);
      frag.appendChild(el);
    }
    boardEl.appendChild(frag);
  }

  function paintTile(el, type) {
    if (!el) return;
    var i = Number(el.dataset.i);
    el.dataset.type = type;
    el.className = "tile t-" + type;
    var use = el.querySelector("use");
    if (use) use.setAttribute("href", "#m-" + type);
    el.setAttribute("aria-label", TYPE_NAMES[type] + " tile, row " + (rowOf(i) + 1) + ", column " + (colOf(i) + 1));
  }

  function measure() {
    var cs = window.getComputedStyle(boardEl);
    var pad = parseFloat(cs.paddingLeft), border = parseFloat(cs.borderLeftWidth);
    if (!isFinite(pad)) pad = 6;
    if (!isFinite(border)) border = 3;
    var gap = 4;
    var inner = boardEl.clientWidth - pad * 2;
    var cell = Math.floor((inner - (SIZE - 1) * gap) * 100) / 100 / SIZE;
    var step = cell + gap;
    geo = { pad: pad, cell: cell, gap: gap, step: step };
    boardEl.style.setProperty("--cell", cell.toFixed(2) + "px");
    boardEl.style.setProperty("--step", step.toFixed(2) + "px");
    boardEl.style.height = (inner + pad * 2 + border * 2).toFixed(2) + "px";
  }

  function placeTiles() {
    for (var i = 0; i < CELLS; i++) {
      var el = els[i];
      el.style.left = (geo.pad + colOf(i) * geo.step).toFixed(2) + "px";
      el.style.top = (geo.pad + rowOf(i) * geo.step).toFixed(2) + "px";
      el.style.width = geo.cell.toFixed(2) + "px";
      el.style.height = geo.cell.toFixed(2) + "px";
    }
  }

  /* ---------- HUD ---------- */

  function goalIcon(g) {
    if (g.kind === "score") {
      return '<span class="goal__ico goal__ico--score"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-star"></use></svg></span>';
    }
    return '<span class="goal__ico goal__ico--' + g.tile + '"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#m-' + g.tile + '"></use></svg></span>';
  }

  function goalLabel(g) {
    if (g.kind === "score") return 'Score <b>' + g.got + "</b>/" + g.n;
    return TYPE_NAMES[g.tile] + ' <b>' + g.got + "</b>/" + g.n;
  }

  function updateGoals(animate) {
    var list = Core.goalList(), html = "";
    for (var i = 0; i < list.length; i++) {
      var g = list[i];
      html += '<span class="goal' + (g.done ? " is-done" : "") + '" data-i="' + i + '">' +
        goalIcon(g) + '<span class="goal__txt">' + goalLabel(g) + "</span>" +
        '<svg class="goal__tick" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-check"></use></svg></span>';
    }
    goalsEl.innerHTML = html;
    if (animate) {
      var pills = goalsEl.querySelectorAll(".goal");
      for (var k = 0; k < pills.length; k++) {
        pills[k].classList.remove("is-grow");
        void pills[k].offsetWidth;
        pills[k].classList.add("is-grow");
      }
    }
  }

  function bump(el) {
    el.classList.remove("is-bump");
    void el.offsetWidth;
    el.classList.add("is-bump");
  }

  function updateHud(changed) {
    var st = Core.state(), lv = Core.level();
    levelEl.textContent = (st.levelIndex + 1) + "/" + Core.LEVELS.length;
    levelNameEl.textContent = lv.name;
    movesEl.textContent = String(st.moves);
    scoreEl.textContent = String(st.score);
    boardEl.dataset.moves = String(st.moves);
    updateGoals(false);
    if (changed === "moves") bump(movesChip);
    else if (changed === "score") bump(scoreChip);
    else if (changed === "all") { bump(movesChip); bump(scoreChip); }
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove("is-on"); }, 1900);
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

  function sfx(kind, n) {
    var st = Core.state();
    if (!st || !st.sound) return;
    if (!ensureAudio()) return;
    if (audio.state === "suspended") { try { audio.resume(); } catch (e) {} }
    n = n || 1;
    if (kind === "pick") {
      tone(520, 0.05, "sine", 0.055, 0, 600);
    } else if (kind === "drop") {
      tone(330, 0.06, "sine", 0.05, 0, 250);
    } else if (kind === "click") {
      tone(640, 0.045, "sine", 0.045);
    } else if (kind === "nomatch") {
      tone(200, 0.09, "sine", 0.06, 0, 150);
      tone(150, 0.09, "sine", 0.05, 0.07);
    } else if (kind === "match") {
      var base = 440 * Math.pow(1.13, Math.min(n, 6) - 1);
      tone(base, 0.09, "triangle", 0.08, 0, base * 1.35);
      tone(base * 1.5, 0.1, "sine", 0.05, 0.045);
    } else if (kind === "bonus") {
      tone(988, 0.08, "sine", 0.055);
      tone(1319, 0.12, "sine", 0.055, 0.07);
    } else if (kind === "win") {
      tone(523, 0.12, "triangle", 0.085);
      tone(659, 0.12, "triangle", 0.085, 0.11);
      tone(784, 0.12, "triangle", 0.085, 0.22);
      tone(1046, 0.28, "triangle", 0.085, 0.33);
    } else if (kind === "lose") {
      tone(392, 0.14, "triangle", 0.07);
      tone(330, 0.14, "triangle", 0.07, 0.13);
      tone(262, 0.24, "triangle", 0.07, 0.26);
    } else if (kind === "new") {
      tone(392, 0.08, "triangle", 0.065);
      tone(523, 0.11, "triangle", 0.065, 0.07);
      tone(659, 0.13, "triangle", 0.065, 0.15);
    }
  }

  function syncSoundBtn() {
    var on = Core.state().sound;
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    soundBtn.setAttribute("aria-label", on ? "Sound on. Turn sound off" : "Sound off. Turn sound on");
    soundUse.setAttribute("href", on ? "#ic-sound" : "#ic-mute");
  }

  /* ---------- Board drawing ---------- */

  function applySel() {
    for (var i = 0; i < CELLS; i++) {
      var on = sel === i;
      els[i].classList.toggle("is-sel", on);
      els[i].setAttribute("aria-label", TYPE_NAMES[els[i].dataset.type] + " tile, row " + (rowOf(i) + 1) + ", column " + (colOf(i) + 1) + (on ? ", selected" : ""));
    }
  }

  function renderFresh(grid, animateAll) {
    sel = null;
    for (var i = 0; i < CELLS; i++) {
      var el = els[i];
      el.classList.remove("is-sel", "is-pop", "is-swapping", "is-dropping");
      el.style.removeProperty("transform");
      el.style.removeProperty("transition");
      el.style.removeProperty("--fall");
      paintTile(el, grid[i]);
    }
    if (animateAll) {
      for (var k = 0; k < CELLS; k++) {
        els[k].style.setProperty("--fall", String(SIZE));
        els[k].classList.add("is-dropping");
      }
      window.setTimeout(function () {
        for (var j = 0; j < CELLS; j++) { els[j].classList.remove("is-dropping"); els[j].style.removeProperty("--fall"); }
      }, 300);
    }
  }

  function floatText(step) {
    var sumR = 0, sumC = 0, i;
    for (i = 0; i < step.cleared.length; i++) { sumR += rowOf(step.cleared[i]); sumC += colOf(step.cleared[i]); }
    var r = sumR / step.cleared.length, c = sumC / step.cleared.length;
    var sp = document.createElement("span");
    sp.className = "float" + (step.bonus ? " float--bonus" : "");
    sp.textContent = "+" + step.gained;
    sp.style.left = (geo.pad + (c + 0.5) * geo.step).toFixed(1) + "px";
    sp.style.top = (geo.pad + (r + 0.5) * geo.step).toFixed(1) + "px";
    boardEl.appendChild(sp);
    window.setTimeout(function () { if (sp.parentNode) sp.parentNode.removeChild(sp); }, 760);
  }

  /* ---------- Swap and cascade animation ---------- */

  function onTap(i) {
    if (busy) return;
    var st = Core.state();
    if (st.status !== "playing") { openResultForState(); return; }
    if (sel === null) { sel = i; sfx("pick"); applySel(); return; }
    if (sel === i) { sel = null; sfx("drop"); applySel(); return; }
    if (adjacent(sel, i)) { attemptSwap(sel, i); return; }
    sel = i; sfx("pick"); applySel();
  }

  function attemptSwap(a, b) {
    if (busy) return;
    busy = true;
    sel = null;
    applySel();
    var dx = (colOf(b) - colOf(a)) * geo.step, dy = (rowOf(b) - rowOf(a)) * geo.step;
    var ea = els[a], eb = els[b];
    ea.classList.add("is-swapping");
    eb.classList.add("is-swapping");
    ea.style.transform = "translate(" + dx.toFixed(2) + "px," + dy.toFixed(2) + "px)";
    eb.style.transform = "translate(" + (-dx).toFixed(2) + "px," + (-dy).toFixed(2) + "px)";
    sfx("pick");

    window.setTimeout(function () {
      var res;
      try { res = Core.trySwap(a, b); } catch (e) { res = { ok: false }; }
      if (!res.ok) {
        // No line: slide the two tiles back, say so, and nudge them so the rejection is clear.
        sfx("nomatch");
        toast("No line there. Swapping back.");
        ea.style.transform = "";
        eb.style.transform = "";
        window.setTimeout(function () {
          ea.classList.remove("is-swapping");
          eb.classList.remove("is-swapping");
          ea.style.removeProperty("transform");
          eb.style.removeProperty("transform");
          ea.classList.add("is-bad");
          eb.classList.add("is-bad");
          window.setTimeout(function () {
            ea.classList.remove("is-bad");
            eb.classList.remove("is-bad");
          }, 300);
          busy = false;
        }, SWAP_MS);
        return;
      }
      // Paint the swapped board while the tiles still sit in their slid-over spots, then snap them home.
      var swapped = res.steps[0].gridBefore;
      for (var i = 0; i < CELLS; i++) paintTile(els[i], swapped[i]);
      ea.style.transform = "";
      eb.style.transform = "";
      ea.classList.remove("is-swapping");
      eb.classList.remove("is-swapping");
      ea.style.removeProperty("transform");
      eb.style.removeProperty("transform");
      playSteps(res, 0);
    }, SWAP_MS);
  }

  function playSteps(res, n) {
    if (n >= res.steps.length) {
      if (res.autoShuffled) renderFresh(Core.state().grid, true);
      finishMove(res);
      return;
    }
    var step = res.steps[n], i, key;
    for (i = 0; i < step.cleared.length; i++) els[step.cleared[i]].classList.add("is-pop");
    sfx("match", step.chain);
    floatText(step);
    if (step.bonus > 0) sfx("bonus");
    if (step.chain >= 2) toast("Chain x" + step.chain + "!");
    else if (step.bonus >= 100) toast("Five in a row! Bonus +" + step.bonus);
    else if (step.bonus > 0) toast("Four in a row! Bonus +" + step.bonus);

    window.setTimeout(function () {
      var fallMap = {}, maxDist = 0;
      for (i = 0; i < step.fall.length; i++) fallMap[step.fall[i].to] = step.fall[i];
      for (i = 0; i < CELLS; i++) {
        els[i].classList.remove("is-pop");
        paintTile(els[i], step.gridAfter[i]);
      }
      for (key in fallMap) {
        if (!Object.prototype.hasOwnProperty.call(fallMap, key)) continue;
        var dist = rowOf(Number(key)) - fallMap[key].from;
        if (dist > 0) {
          els[Number(key)].style.setProperty("--fall", String(dist));
          if (dist > maxDist) maxDist = dist;
        }
      }
      void boardEl.offsetWidth;
      for (key in fallMap) {
        if (!Object.prototype.hasOwnProperty.call(fallMap, key)) continue;
        if (rowOf(Number(key)) - fallMap[key].from > 0) els[Number(key)].classList.add("is-dropping");
      }
      sfx("drop");
      var dropMs = 150 + Math.min(maxDist, SIZE) * 26;
      window.setTimeout(function () {
        for (key in fallMap) {
          if (!Object.prototype.hasOwnProperty.call(fallMap, key)) continue;
          els[Number(key)].classList.remove("is-dropping");
          els[Number(key)].style.removeProperty("--fall");
        }
        playSteps(res, n + 1);
      }, dropMs);
    }, POP_MS);
  }

  function finishMove(res) {
    busy = false;
    updateHud("all");
    if (res.status === "won") {
      sfx("win");
      window.setTimeout(function () { openResult("won", res); }, 280);
    } else if (res.status === "lost") {
      sfx("lose");
      window.setTimeout(function () { openResult("lost", res); }, 280);
    } else if (res.autoShuffled) {
      toast("No moves left — the board is mixed again.");
    }
  }

  /* ---------- Result sheet (win and try again) ---------- */

  function starsMarkup(n) {
    var html = "";
    for (var i = 0; i < 3; i++) {
      html += '<svg class="star' + (i < n ? " is-on" : "") + '" viewBox="0 0 24 24" aria-hidden="true" style="--d:' + (i * 110) + 'ms"><use href="#ic-star"></use></svg>';
    }
    return html;
  }

  function unmetText() {
    var list = Core.goalList(), parts = [], i, g, left;
    for (i = 0; i < list.length; i++) {
      g = list[i];
      if (g.done) continue;
      left = g.n - g.raw;
      parts.push(g.kind === "score" ? (left + (left === 1 ? " more point" : " more points")) : (left + " more " + TYPE_NAMES[g.tile] + (left === 1 ? "" : "s")));
    }
    return parts.length ? "Still needed: " + parts.join(" and ") + "." : "";
  }

  /* data: { score, moves, stars, newBest, unlockedNew } */
  function openResult(kind, data) {
    var st = Core.state(), idx = st.levelIndex, lv = Core.level(), isLast = idx === Core.LEVELS.length - 1;
    overEl.dataset.kind = kind;
    overEl.dataset.level = String(idx);
    if (kind === "won") {
      overKickerEl.textContent = isLast ? "All levels cleared" : "Level cleared";
      overTitleEl.textContent = "Level " + (idx + 1) + " cleared!";
      overStarsEl.innerHTML = starsMarkup(data.stars);
      overStarsEl.hidden = false;
      overStarsEl.setAttribute("aria-label", STAR_LABELS[data.stars] || "Level cleared");
      overScoreEl.textContent = String(data.score);
      overMovesEl.textContent = String(data.moves);
      overMovesEl.previousElementSibling.textContent = "Moves left";
      var note = isLast ? "You cleared every level. Great work!" : "Next up: Level " + (idx + 2) + " — " + Core.LEVELS[idx + 1].name + ".";
      if (data.newBest) note += " New best score!";
      overNoteEl.textContent = note;
      if (isLast) {
        overPrimaryTxt.textContent = "Back to levels";
        overPrimaryUse.setAttribute("href", "#ic-levels");
      } else {
        overPrimaryTxt.textContent = "Next level";
        overPrimaryUse.setAttribute("href", "#ic-arrow");
      }
      overSecondaryBtn.hidden = false;
      overSecondaryTxt.textContent = "Replay level";
    } else {
      overKickerEl.textContent = "Out of moves";
      overTitleEl.textContent = "So close!";
      overStarsEl.innerHTML = "";
      overStarsEl.hidden = true;
      overScoreEl.textContent = String(data.score);
      overMovesEl.textContent = String(st.best[idx] || data.score);
      overMovesEl.previousElementSibling.textContent = "Best";
      overNoteEl.textContent = unmetText() + " Give Level " + (idx + 1) + " another go.";
      overPrimaryTxt.textContent = "Try again";
      overPrimaryUse.setAttribute("href", "#ic-refresh");
      overSecondaryBtn.hidden = false;
      overSecondaryTxt.textContent = "Levels";
    }
    overEl.hidden = false;
    levelsEl.hidden = true;
    document.body.classList.add("is-over");
    window.setTimeout(function () { try { overPrimaryBtn.focus(); } catch (e) {} }, 40);
  }

  function openResultForState() {
    var st = Core.state();
    if (st.status === "won") {
      openResult("won", { score: st.score, moves: st.moves, stars: st.stars[st.levelIndex] || 1, newBest: false, unlockedNew: false });
    } else if (st.status === "lost") {
      openResult("lost", { score: st.score, moves: st.moves, stars: 0, newBest: false, unlockedNew: false });
    }
  }

  function hideOver() {
    overEl.hidden = true;
    if (levelsEl.hidden) document.body.classList.remove("is-over");
  }

  /* ---------- Level map ---------- */

  function goalsSummary(lv) {
    var parts = [], i, g;
    for (i = 0; i < lv.goals.length; i++) {
      g = lv.goals[i];
      parts.push(g.kind === "score" ? ("Score " + g.n) : ("Collect " + g.n + " " + TYPE_NAMES[g.tile] + "s"));
    }
    return parts.join(" + ");
  }

  function openLevels() {
    var st = Core.state(), html = "", i;
    for (i = 0; i < Core.LEVELS.length; i++) {
      var lv = Core.LEVELS[i], locked = i >= st.unlocked, cur = i === st.levelIndex;
      var stars = st.stars[i] || 0, starHtml = "";
      for (var k = 0; k < 3; k++) starHtml += '<svg class="lvl__star' + (k < stars ? " is-on" : "") + '" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-star"></use></svg>';
      html += '<li><button type="button" class="lvl' + (locked ? " is-locked" : "") + (cur ? " is-cur" : "") + '" data-i="' + i + '"' + (locked ? " disabled" : "") + ' aria-label="Level ' + (i + 1) + ", " + lv.name + (locked ? ", locked" : ", " + STAR_LABELS[stars]) + '">' +
        '<span class="lvl__num">' + (locked ? '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-lock"></use></svg>' : String(i + 1)) + "</span>" +
        '<span class="lvl__body"><b class="lvl__name">' + lv.name + '</b><span class="lvl__goals">' + (locked ? "Win the level before to open this one" : goalsSummary(lv) + " · " + lv.moves + " moves") + "</span></span>" +
        '<span class="lvl__stars">' + (locked ? "" : starHtml) + "</span></button></li>";
    }
    lvlListEl.innerHTML = html;
    overEl.hidden = true;
    levelsEl.hidden = false;
    document.body.classList.add("is-over");
    window.setTimeout(function () { try { levelsCloseBtn.focus(); } catch (e) {} }, 40);
  }

  function hideLevels() {
    levelsEl.hidden = true;
    if (overEl.hidden) document.body.classList.remove("is-over");
  }

  /* ---------- Actions ---------- */

  function startFresh(animate) {
    busy = false;
    hideOver();
    hideLevels();
    renderFresh(Core.state().grid, !!animate);
    updateHud("all");
    syncSoundBtn();
  }

  function doNext() {
    var st = Core.state();
    if (st.levelIndex === Core.LEVELS.length - 1) { openLevels(); return; }
    Core.nextLevel();
    startFresh(true);
    sfx("new");
  }

  function doRestart() {
    Core.restartLevel();
    startFresh(true);
    sfx("new");
    toast("Level " + (Core.state().levelIndex + 1) + " restarted.");
  }

  function onLevelPick(i) {
    var st = Core.state();
    if (i < 0 || i >= Core.LEVELS.length || i >= st.unlocked) return;
    if (i === Core.state().levelIndex && st.status === "playing") { hideLevels(); return; }
    Core.startLevel(i);
    startFresh(true);
    sfx("new");
  }

  function onKey(e) {
    if (e.key !== "Escape") return;
    if (!overEl.hidden) hideOver();
    else if (!levelsEl.hidden) hideLevels();
  }

  /* ---------- Start-up ---------- */

  function init() {
    boardEl = $("board");
    levelEl = $("level");
    levelNameEl = $("level-name");
    movesEl = $("moves");
    scoreEl = $("score");
    goalsEl = $("goals");
    movesChip = movesEl.parentNode;
    scoreChip = scoreEl.parentNode;
    levelsBtn = $("levels-btn");
    levelsBtn2 = $("levels-btn-2");
    restartBtn = $("restart-btn");
    soundBtn = $("sound-btn");
    soundUse = $("sound-icon");
    toastEl = $("toast");
    overEl = $("over");
    overKickerEl = $("over-kicker");
    overTitleEl = $("over-title");
    overStarsEl = $("over-stars");
    overScoreEl = $("over-score");
    overMovesEl = $("over-moves");
    overNoteEl = $("over-note");
    overPrimaryBtn = $("over-primary");
    overPrimaryTxt = $("over-primary-txt");
    overPrimaryUse = $("over-primary-use");
    overSecondaryBtn = $("over-secondary");
    overSecondaryTxt = $("over-secondary-txt");
    overCloseBtn = $("over-close");
    levelsEl = $("levels");
    lvlListEl = $("lvl-list");
    levelsCloseBtn = $("levels-close");

    Core.load();
    buildTiles();
    measure();
    placeTiles();
    renderFresh(Core.state().grid, false);
    updateHud(null);
    syncSoundBtn();

    boardEl.addEventListener("pointerdown", function (e) {
      if (busy || sheetOpen()) return;
      var el = e.target && e.target.closest ? e.target.closest(".tile") : null;
      if (!el || !boardEl.contains(el)) return;
      drag = { i: Number(el.dataset.i), x: e.clientX, y: e.clientY };
    });
    boardEl.addEventListener("pointerup", function (e) {
      if (!drag) return;
      var d = drag;
      drag = null;
      if (busy || sheetOpen()) return;
      var dx = e.clientX - d.x, dy = e.clientY - d.y;
      var adx = Math.abs(dx), ady = Math.abs(dy);
      if (Math.max(adx, ady) >= 14) {
        var r = rowOf(d.i), c = colOf(d.i), tr = r, tc = c;
        if (adx > ady) tc += dx > 0 ? 1 : -1;
        else tr += dy > 0 ? 1 : -1;
        if (tr < 0 || tr >= SIZE || tc < 0 || tc >= SIZE) return;
        var other = tr * SIZE + tc;
        if (Core.state().status !== "playing") { openResultForState(); return; }
        if (busy) return;
        sel = null;
        applySel();
        attemptSwap(d.i, other);
      } else {
        onTap(d.i);
      }
    });
    boardEl.addEventListener("pointercancel", function () { drag = null; });
    boardEl.addEventListener("pointerleave", function () { /* keep drag: pointerup can land outside */ });

    levelsBtn.addEventListener("click", function () { sfx("click"); openLevels(); });
    levelsBtn2.addEventListener("click", function () { if (!busy) { sfx("click"); openLevels(); } });
    restartBtn.addEventListener("click", function () { if (!busy) doRestart(); });
    overCloseBtn.addEventListener("click", hideOver);
    overEl.addEventListener("click", function (e) { if (e.target === overEl) hideOver(); });
    overPrimaryBtn.addEventListener("click", function () {
      if (overEl.dataset.kind === "won") doNext();
      else { Core.restartLevel(); startFresh(true); sfx("new"); }
    });
    overSecondaryBtn.addEventListener("click", function () {
      if (overEl.dataset.kind === "won") { Core.restartLevel(); startFresh(true); sfx("new"); }
      else openLevels();
    });
    levelsCloseBtn.addEventListener("click", hideLevels);
    levelsEl.addEventListener("click", function (e) { if (e.target === levelsEl) hideLevels(); });
    lvlListEl.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".lvl") : null;
      if (btn && !btn.disabled) { sfx("click"); onLevelPick(Number(btn.dataset.i)); }
    });
    window.addEventListener("keydown", onKey);

    soundBtn.addEventListener("click", function () {
      Core.setSound(!Core.state().sound);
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

    window.addEventListener("pagehide", function () {
      try { Core.save(); } catch (e) {}
    });

    // A reload in the middle of a won or lost level shows the same sheet again.
    if (Core.state().status !== "playing") {
      window.setTimeout(openResultForState, 120);
    }
  }

  init();
})();
