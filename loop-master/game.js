/* Loop Master — conveyor box sort game. */
(function () {
  "use strict";

  // ── Tuning ───────────────────────────────────────────────────────
  var SAVE_KEY = "loopMasterSave_v1";
  var SVGNS = "http://www.w3.org/2000/svg";
  var COLORS = [
    { name: "Coral" },
    { name: "Teal" },
    { name: "Gold" },
    { name: "Plum" }
  ];
  var LEVELS = [
    { colors: 3, orders: 4, limit: 2.60, goals: [6, 6, 6] },
    { colors: 3, orders: 5, limit: 2.35, goals: [7, 7, 7] },
    { colors: 4, orders: 5, limit: 2.25, goals: [6, 6, 6, 6] },
    { colors: 4, orders: 6, limit: 2.10, goals: [7, 7, 7, 8] },
    { colors: 4, orders: 7, limit: 1.95, goals: [8, 8, 8, 8] },
    { colors: 4, orders: 7, limit: 1.80, goals: [8, 8, 9, 9] },
    { colors: 4, orders: 8, limit: 1.65, goals: [9, 9, 9, 10] },
    { colors: 4, orders: 9, limit: 1.50, goals: [10, 10, 10, 10] }
  ];
  var ENDLESS = { colors: 4, orders: 0, limit: 1.90, goals: [8, 8, 8, 8] };
  var MAX_BOXES = 5;        // gate box plus four queued behind it
  var SLOT_GAP = 52;        // belt units between boxes
  var SLIDE_SPEED = 250;    // belt units per second when the queue moves up
  var MAX_HEARTS = 3;
  var JAM_TIME = 0.9;       // seconds the belt jams after a wrong tap
  var SLOW_TIME = 8;        // seconds of half-speed
  var SLOW_WAIT = 22;       // extra seconds before Slow Belt is ready again
  var SLOW_FACTOR = 0.5;

  // Loop geometry (matches the SVG belt, viewBox 0 0 400 250)
  var R = 57, ARC = Math.PI * R, STRAIGHT = 194;
  var LOOP_LEN = 2 * ARC + 2 * STRAIGHT;
  var CY = 105;

  // ── Small helpers ────────────────────────────────────────────────
  function $(id) { return document.getElementById(id); }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function loopPoint(s) {
    s = ((s % LOOP_LEN) + LOOP_LEN) % LOOP_LEN;
    if (s < ARC) { // left arc: bottom to top (clockwise)
      var a1 = Math.PI / 2 + s / R;
      return { x: 103 + R * Math.cos(a1), y: CY + R * Math.sin(a1) };
    }
    s -= ARC;
    if (s < STRAIGHT) return { x: 103 + s, y: 48 }; // top run, left to right
    s -= STRAIGHT;
    if (s < ARC) { // right arc: top to bottom
      var a2 = -Math.PI / 2 + s / R;
      return { x: 297 + R * Math.cos(a2), y: CY + R * Math.sin(a2) };
    }
    s -= ARC;
    return { x: 297 - s, y: 162 }; // bottom run, right to left, ends at the gate
  }

  // ── Save data (own key, other games untouched) ───────────────────
  var save = { stars: [], best: 0, next: 0, endlessBest: 0, howSeen: false };

  function loadSave() {
    save = { stars: [], best: 0, next: 0, endlessBest: 0, howSeen: false };
    for (var i = 0; i < LEVELS.length; i++) save.stars.push(0);
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (!d || typeof d !== "object") return;
      for (var j = 0; j < LEVELS.length; j++) {
        var s = d.stars && d.stars[j];
        save.stars[j] = typeof s === "number" && isFinite(s) ? clamp(Math.floor(s), 0, 3) : 0;
      }
      save.best = typeof d.best === "number" && isFinite(d.best) && d.best > 0 ? Math.floor(d.best) : 0;
      save.next = typeof d.next === "number" && isFinite(d.next) ? clamp(Math.floor(d.next), 0, LEVELS.length) : 0;
      save.endlessBest = typeof d.endlessBest === "number" && isFinite(d.endlessBest) && d.endlessBest > 0 ? Math.floor(d.endlessBest) : 0;
      save.howSeen = !!d.howSeen;
    } catch (e) { /* private mode or bad data: start fresh in memory */ }
  }

  function writeSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        v: 1, stars: save.stars, best: save.best, next: save.next,
        endlessBest: save.endlessBest, howSeen: save.howSeen
      }));
    } catch (e) { /* the game still plays */ }
  }

  // ── DOM refs ─────────────────────────────────────────────────────
  var boardEl = $("board");
  var boxesEl = $("boxes");
  var ringEl = $("gate-ring");
  var stacksEl = $("stacks");
  var fxEl = $("fx");
  var stageEl = $("stage");
  var toastsEl = $("toasts");
  var scoreEl = $("score");
  var ordersEl = $("orders");
  var levelNameEl = $("level-name");
  var heartsEl = $("hearts");
  var heartIcons = heartsEl.querySelectorAll("svg");
  var bestEl = $("best");
  var comboPill = $("combo-pill");
  var slowPill = $("slow-pill");
  var slowBtn = $("slow-btn");
  var slowLabel = $("slow-label");
  var slowFill = $("slow-fill");
  var pauseBtn = $("pause-btn");
  var helpBtn = $("help-btn");
  var helpModal = $("help-modal");
  var helpClose = $("help-close");
  var helpDone = $("help-done");
  var startScreen = $("start-screen");
  var resultScreen = $("result-screen");
  var pauseScreen = $("pause-screen");
  var levelGrid = $("level-grid");
  var startBest = $("start-best");
  var startEndlessBest = $("start-endless-best");
  var playNextBtn = $("play-next-btn");
  var endlessBtn = $("endless-btn");
  var endlessNote = $("endless-note");
  var resultEyebrow = $("result-eyebrow");
  var resultTitle = $("result-title");
  var resultStars = $("result-stars");
  var resultScore = $("result-score");
  var resultBest = $("result-best");
  var resultMain = $("result-main");
  var resultRetry = $("result-retry");
  var resultLevels = $("result-levels");
  var pauseText = $("pause-text");
  var resumeBtn = $("resume-btn");
  var pauseRestart = $("pause-restart");
  var pauseLevels = $("pause-levels");
  var ringC = 2 * Math.PI * 27;

  // ── Game state ───────────────────────────────────────────────────
  var G = {
    mode: "idle",      // "idle" or "play"
    endless: false,
    levelIndex: 0,
    colors: 3,
    ordersGoal: 4,
    ordersDone: 0,
    limit: 2.6,
    hearts: MAX_HEARTS,
    score: 0,
    combo: 0,
    paused: true,
    over: false,
    clock: 0,
    jam: 0,
    slowUntil: -1,
    slowReady: 0,
    boxes: [],
    stacks: [],
    prevColors: [-1, -1]
  };
  var resultAction = null;
  var lastSlowLabel = "";
  var lastRing = "";

  function comboMult() {
    return 1 + Math.min(4, Math.floor(G.combo / 4));
  }

  // ── Floating effects and toasts ──────────────────────────────────
  function centerOf(el) {
    var r = el.getBoundingClientRect();
    var sr = stageEl.getBoundingClientRect();
    return { x: r.left + r.width / 2 - sr.left, y: r.top + r.height / 2 - sr.top };
  }

  function gatePos() {
    var br = boardEl.getBoundingClientRect();
    var sr = stageEl.getBoundingClientRect();
    return { x: br.left - sr.left + 103 / 400 * br.width, y: br.top - sr.top + 140 / 250 * br.height };
  }

  function floatAt(el, text, cls) {
    var pt = centerOf(el);
    var span = document.createElement("span");
    span.className = "float" + (cls ? " " + cls : "");
    span.textContent = text;
    span.style.left = (pt.x + (Math.random() * 16 - 8)) + "px";
    span.style.top = (pt.y - 14) + "px";
    fxEl.appendChild(span);
    var kill = function () { if (span.parentNode) span.parentNode.removeChild(span); };
    span.addEventListener("animationend", kill);
    setTimeout(kill, 1100);
  }

  function burstAt(el) {
    var pt = centerOf(el);
    var ring = document.createElement("span");
    ring.className = "burst";
    ring.style.left = pt.x + "px";
    ring.style.top = pt.y + "px";
    fxEl.appendChild(ring);
    setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 650);
    for (var k = 0; k < 9; k++) {
      var s = document.createElement("span");
      s.className = "spark";
      var ang = Math.random() * Math.PI * 2;
      var dist = 34 + Math.random() * 46;
      s.style.left = pt.x + "px";
      s.style.top = pt.y + "px";
      s.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(1) + "px");
      s.style.setProperty("--dy", (Math.sin(ang) * dist - 16).toFixed(1) + "px");
      if (k % 3 === 0) s.style.background = "#fffaf0";
      if (k % 3 === 1) s.style.background = "#c9562a";
      fxEl.appendChild(s);
      (function (node) { setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 700); })(s);
    }
  }

  function flyGateToStack(colorIdx, stackEl) {
    var from = gatePos();
    var to = centerOf(stackEl);
    var g = document.createElement("span");
    g.className = "fly fly--c" + colorIdx;
    g.style.left = from.x + "px";
    g.style.top = from.y + "px";
    fxEl.appendChild(g);
    void g.offsetWidth;
    g.style.transform = "translate(" + (to.x - from.x).toFixed(1) + "px," + (to.y - from.y).toFixed(1) + "px) scale(.6)";
    g.style.opacity = "0.25";
    setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 320);
  }

  function toast(text) {
    var t = document.createElement("div");
    t.className = "toast";
    t.textContent = text;
    toastsEl.appendChild(t);
    while (toastsEl.children.length > 2) toastsEl.removeChild(toastsEl.firstElementChild);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2400);
  }

  function openModal(overlay, focusEl) {
    overlay.hidden = false;
    requestAnimationFrame(function () { overlay.classList.add("is-open"); });
    document.body.classList.add("modal-open");
    setTimeout(function () { if (focusEl) focusEl.focus(); }, 40);
  }

  function closeModal(overlay) {
    overlay.classList.remove("is-open");
    document.body.classList.remove("modal-open");
    setTimeout(function () { overlay.hidden = true; }, 180);
  }

  // ── Boxes and stacks ─────────────────────────────────────────────
  function pickColor() {
    var n = G.colors;
    var c = Math.floor(Math.random() * n);
    if (n > 2) {
      for (var tries = 0; tries < 5 && c === G.prevColors[0] && c === G.prevColors[1]; tries++) {
        c = Math.floor(Math.random() * n);
      }
    }
    G.prevColors[1] = G.prevColors[0];
    G.prevColors[0] = c;
    return c;
  }

  function spawnBox(slot) {
    var c = pickColor();
    var el = document.createElementNS(SVGNS, "g");
    el.setAttribute("class", "box box--c" + c + (slot === 0 ? " is-gate" : ""));
    el.innerHTML = '<use href="#boxBase" x="-24" y="-24" width="48" height="48"></use>' +
      '<use href="#mark-' + c + '" x="-11" y="-11" width="22" height="22"></use>';
    boxesEl.appendChild(el);
    // New boxes appear a little up the belt so they slide in behind the queue.
    var startD = slot * SLOT_GAP + (slot === MAX_BOXES - 1 ? 26 : 0);
    var box = { color: c, slot: slot, d: startD, t: G.limit, tMax: G.limit, el: el };
    G.boxes.push(box);
    return box;
  }

  function buildStacks() {
    stacksEl.innerHTML = "";
    stacksEl.className = "stacks stacks--" + G.colors;
    G.stacks = [];
    for (var c = 0; c < G.colors; c++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "stack stack--c" + c;
      b.setAttribute("data-stack", String(c));
      b.innerHTML =
        '<span class="stack__head">' +
          '<svg class="stack__mark" viewBox="-12 -12 24 24" aria-hidden="true"><use href="#mark-' + c + '"></use></svg>' +
          '<span class="stack__count"><b>0</b>/<span class="stack__goal">0</span></span>' +
        '</span>' +
        '<span class="stack__tray"><span class="stack__bricks"></span></span>';
      stacksEl.appendChild(b);
      var st = {
        color: c,
        goal: G.levelGoals[c],
        count: 0,
        el: b,
        bricks: b.querySelector(".stack__bricks"),
        countEl: b.querySelector(".stack__count b"),
        goalEl: b.querySelector(".stack__goal")
      };
      G.stacks.push(st);
      updateStackLabel(st);
    }
  }

  function brickHeight(goal) {
    return "calc((100% - " + ((goal - 1) * 2) + "px) / " + goal + ")";
  }

  function updateStackLabel(st) {
    st.countEl.textContent = String(st.count);
    st.goalEl.textContent = String(st.goal);
    var kids = st.bricks.children;
    for (var k = 0; k < kids.length; k++) kids[k].style.height = brickHeight(st.goal);
    st.el.setAttribute("aria-label", COLORS[st.color].name + " stack, " + st.count + " of " + st.goal);
  }

  function addBrick(st) {
    var b = document.createElement("span");
    b.className = "brick";
    b.style.height = brickHeight(st.goal);
    st.bricks.appendChild(b);
  }

  function clearStack(st) {
    G.ordersDone += 1;
    var bonus = 50 * comboMult();
    G.score += bonus;
    st.bricks.innerHTML = "";
    st.count = 0;
    if (G.endless) {
      st.goal = Math.min(12, st.goal + (G.ordersDone % 3 === 0 ? 1 : 0));
      G.limit = Math.max(1.1, 1.9 - G.ordersDone * 0.035);
    }
    updateStackLabel(st);
    burstAt(st.el);
    floatAt(st.el, "Order up! +" + bonus, "float--gold");
    st.el.classList.remove("is-clearing");
    void st.el.offsetWidth;
    st.el.classList.add("is-clearing");
    setTimeout(function () { st.el.classList.remove("is-clearing"); }, 600);
  }

  function advanceQueue() {
    G.boxes.shift();
    for (var i = 0; i < G.boxes.length; i++) {
      G.boxes[i].slot = i;
      G.boxes[i].el.classList.toggle("is-gate", i === 0);
    }
    if (G.boxes.length < MAX_BOXES) spawnBox(G.boxes.length);
  }

  // ── Sorting actions ──────────────────────────────────────────────
  function sortInto(i) {
    if (G.mode !== "play" || G.paused || G.over || G.jam > 0) return;
    var gate = G.boxes[0];
    var st = G.stacks[i];
    if (!gate || !st) return;
    if (gate.color !== st.color) { wrongStack(i); return; }

    G.combo += 1;
    var pts = 10 * comboMult();
    G.score += pts;
    st.count += 1;
    addBrick(st);
    updateStackLabel(st);
    flyGateToStack(gate.color, st.el);
    floatAt(st.el, "+" + pts, "");
    if (gate.el.parentNode) gate.el.parentNode.removeChild(gate.el);
    if (st.count >= st.goal) clearStack(st);
    advanceQueue();
    renderHud();
    if (!G.endless && G.ordersDone >= G.ordersGoal) winLevel();
  }

  function wrongStack(i) {
    var st = G.stacks[i];
    st.el.classList.remove("is-wrong");
    void st.el.offsetWidth;
    st.el.classList.add("is-wrong");
    (function (el) { setTimeout(function () { el.classList.remove("is-wrong"); }, 450); })(st.el);
    G.jam = JAM_TIME;
    G.combo = 0;
    G.hearts -= 1;
    G.score = Math.max(0, G.score - 5);
    floatAt(st.el, "Wrong stack!", "float--bad");
    renderHud();
    if (G.hearts <= 0) failLevel();
  }

  function missGate() {
    var gate = G.boxes[0];
    if (!gate) return;
    G.hearts -= 1;
    G.combo = 0;
    G.jam = Math.max(G.jam, 0.4);
    G.score = Math.max(0, G.score - 5);
    floatAt(gate.el, "Missed!", "float--bad");
    gate.el.classList.add("is-missed");
    var el = gate.el;
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 160);
    advanceQueue();
    renderHud();
    if (G.hearts <= 0) failLevel();
  }

  // ── HUD and overlays ─────────────────────────────────────────────
  function renderHud() {
    scoreEl.textContent = String(G.score);
    if (G.mode !== "play") {
      levelNameEl.textContent = "Ready to play";
      ordersEl.textContent = "—";
    } else {
      levelNameEl.textContent = G.endless ? "Endless mode" : "Level " + (G.levelIndex + 1) + " of " + LEVELS.length;
      ordersEl.textContent = G.endless ? String(G.ordersDone) : Math.min(G.ordersDone, G.ordersGoal) + "/" + G.ordersGoal;
    }
    var hearts = G.mode === "play" ? G.hearts : MAX_HEARTS;
    for (var i = 0; i < heartIcons.length; i++) heartIcons[i].classList.toggle("is-lost", i >= hearts);
    heartsEl.setAttribute("aria-label", hearts + (hearts === 1 ? " heart left" : " hearts left"));
    bestEl.textContent = String(Math.max(save.best, G.mode === "play" ? G.score : 0));
    var mult = comboMult();
    comboPill.hidden = !(G.mode === "play" && mult > 1);
    if (mult > 1) comboPill.textContent = "Combo ×" + mult;
  }

  function updateSlowUi() {
    var active = G.mode === "play" && !G.over && G.clock < G.slowUntil;
    var rem = G.slowUntil - G.clock;
    var wait = G.slowReady - G.clock;
    var label, fill, disabled;
    if (G.mode !== "play") {
      label = "Slow Belt"; fill = 100; disabled = true;
    } else if (active) {
      label = "Slowing · " + Math.ceil(rem) + "s";
      fill = clamp(rem / SLOW_TIME, 0, 1) * 100;
      disabled = true;
    } else if (wait > 0) {
      label = "Recharge · " + Math.ceil(wait) + "s";
      fill = clamp(1 - wait / SLOW_WAIT, 0, 1) * 100;
      disabled = true;
    } else {
      label = "Slow Belt"; fill = 100; disabled = !!(G.paused || G.over);
    }
    var key = label + "|" + Math.round(fill) + "|" + disabled;
    if (key === lastSlowLabel) return;
    lastSlowLabel = key;
    slowLabel.textContent = label;
    slowFill.style.width = fill.toFixed(0) + "%";
    slowBtn.disabled = disabled;
    slowBtn.classList.toggle("is-active", active);
    boardEl.classList.toggle("is-slow", active);
    slowPill.hidden = !active;
    if (active) slowPill.textContent = "Slow Belt " + Math.ceil(rem) + "s";
  }

  function updateRing() {
    var gate = G.mode === "play" ? G.boxes[0] : null;
    if (!gate) {
      if (lastRing !== "off") { lastRing = "off"; ringEl.setAttribute("hidden", ""); }
      return;
    }
    ringEl.removeAttribute("hidden");
    var frac = clamp(gate.t / gate.tMax, 0, 1);
    var key = Math.round((1 - frac) * ringC * 2) + "|" + (frac < 0.3 ? "red" : "gold") + "|" + (G.jam > 0 ? "jam" : "");
    if (key === lastRing) return;
    lastRing = key;
    ringEl.style.strokeDasharray = ringC.toFixed(1);
    ringEl.style.strokeDashoffset = (ringC * (1 - frac)).toFixed(1);
    ringEl.style.stroke = frac < 0.3 ? "#c9562a" : "#f2c14e";
  }

  function drawBoxes() {
    for (var i = 0; i < G.boxes.length; i++) {
      var b = G.boxes[i];
      var pt = loopPoint(-b.d);
      var key = pt.x.toFixed(1) + " " + (pt.y - 22).toFixed(1);
      if (b._last !== key) {
        b._last = key;
        b.el.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + (pt.y - 22).toFixed(1) + ")");
      }
    }
  }

  function showScreen(which) {
    startScreen.hidden = which !== "start";
    resultScreen.hidden = which !== "result";
    pauseScreen.hidden = which !== "pause";
  }

  // ── Level flow ───────────────────────────────────────────────────
  function startLevel(index, isEndless) {
    G.endless = !!isEndless;
    G.levelIndex = index;
    var cfg = G.endless ? ENDLESS : LEVELS[index];
    G.colors = cfg.colors;
    G.ordersGoal = cfg.orders;
    G.limit = cfg.limit;
    G.levelGoals = cfg.goals.slice();
    G.ordersDone = 0;
    G.hearts = MAX_HEARTS;
    G.score = 0;
    G.combo = 0;
    G.jam = 0;
    G.clock = 0;
    G.slowUntil = -1;
    G.slowReady = 0;
    G.paused = false;
    G.over = false;
    G.mode = "play";
    G.prevColors = [-1, -1];
    boxesEl.innerHTML = "";
    fxEl.innerHTML = "";
    G.boxes = [];
    lastSlowLabel = "";
    lastRing = "";
    boardEl.classList.remove("is-jammed");
    boardEl.classList.remove("is-slow");
    buildStacks();
    for (var s = 0; s < MAX_BOXES; s++) spawnBox(s);
    pauseBtn.disabled = false;
    pauseBtn.setAttribute("aria-label", "Pause game");
    pauseBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#ic-pause"></use></svg>';
    showScreen("");
    renderHud();
    updateSlowUi();
    updateRing();
    drawBoxes();
  }

  function startEndless() { startLevel(0, true); }

  function winLevel() {
    if (G.over) return;
    G.over = true;
    G.paused = true;
    var hearts = G.hearts;
    var stars = hearts >= 3 ? 3 : hearts === 2 ? 2 : 1;
    var bonus = hearts * 50;
    G.score += bonus;
    var i = G.levelIndex;
    var newBest = G.score > save.best;
    if (stars > save.stars[i]) save.stars[i] = stars;
    if (save.next < i + 1) save.next = Math.min(LEVELS.length, i + 1);
    if (newBest) save.best = G.score;
    writeSave();
    renderHud();
    updateSlowUi();
    showScreen("result");
    resultEyebrow.textContent = "Level " + (i + 1) + " complete";
    resultTitle.textContent = "Orders filled!";
    resultStars.hidden = false;
    var starIcons = resultStars.querySelectorAll("svg");
    for (var k = 0; k < starIcons.length; k++) {
      starIcons[k].classList.remove("is-on");
      if (k < stars) starIcons[k].classList.add("is-on");
    }
    resultScore.textContent = String(G.score);
    resultBest.textContent = newBest ? "New best score! +" + bonus + " heart bonus" : "Best " + save.best + " · Heart bonus +" + bonus;
    resultBest.classList.toggle("is-new", newBest);
    resultRetry.hidden = false;
    if (i + 1 < LEVELS.length) {
      resultMain.textContent = "Next level";
      resultAction = function () { startLevel(i + 1, false); };
    } else {
      resultMain.textContent = "Play Endless";
      resultAction = startEndless;
    }
  }

  function failLevel() {
    if (G.over) return;
    G.over = true;
    G.paused = true;
    var newBest = G.score > save.best;
    if (newBest) save.best = G.score;
    var newEndless = false;
    if (G.endless && G.score > save.endlessBest) { save.endlessBest = G.score; newEndless = true; }
    writeSave();
    renderHud();
    updateSlowUi();
    showScreen("result");
    resultEyebrow.textContent = G.endless ? "Endless run" : "Level " + (G.levelIndex + 1) + " failed";
    resultTitle.textContent = G.endless ? (newEndless ? "New endless best!" : "Run over") : "Out of hearts!";
    resultStars.hidden = true;
    resultScore.textContent = String(G.score);
    resultBest.textContent = newBest ? "New best score!" : "Best " + save.best;
    resultBest.classList.toggle("is-new", newBest);
    resultRetry.hidden = true;
    resultMain.textContent = "Try again";
    var index = G.levelIndex, wasEndless = G.endless;
    resultAction = function () { startLevel(index, wasEndless); };
  }

  function buildLevelGrid() {
    levelGrid.innerHTML = "";
    for (var i = 0; i < LEVELS.length; i++) {
      var open = i <= save.next;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "lv" + (open ? "" : " is-locked");
      b.disabled = !open;
      var stars = "";
      for (var s = 0; s < 3; s++) {
        stars += '<svg viewBox="0 0 24 24" aria-hidden="true" class="' + (s < save.stars[i] ? "is-on" : "") + '"><use href="#ic-star"></use></svg>';
      }
      b.innerHTML = '<span class="lv__num">' + (i + 1) + '</span><span class="lv__stars">' + stars + '</span>';
      b.setAttribute("aria-label", open ? "Level " + (i + 1) + ", " + save.stars[i] + " of 3 stars" : "Level " + (i + 1) + ", locked");
      b.addEventListener("click", (function (n) { return function () { startLevel(n, false); }; })(i));
      levelGrid.appendChild(b);
    }
  }

  function showStart() {
    G.mode = "idle";
    G.paused = true;
    G.over = false;
    G.boxes = [];
    G.score = 0;
    G.combo = 0;
    boxesEl.innerHTML = "";
    fxEl.innerHTML = "";
    G.boxes = [];
    G.stacks = [];
    stacksEl.innerHTML = "";
    stacksEl.className = "stacks stacks--4";
    for (var c = 0; c < 4; c++) {
      var ghost = document.createElement("div");
      ghost.className = "stack stack--c" + c + " stack--ghost";
      ghost.innerHTML = '<span class="stack__head"><svg class="stack__mark" viewBox="-12 -12 24 24" aria-hidden="true"><use href="#mark-' + c + '"></use></svg><span class="stack__count"><b>–</b></span></span><span class="stack__tray"></span>';
      stacksEl.appendChild(ghost);
    }
    boardEl.classList.remove("is-jammed", "is-slow");
    lastSlowLabel = "";
    lastRing = "";
    pauseBtn.disabled = true;
    pauseBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#ic-pause"></use></svg>';
    buildLevelGrid();
    startBest.textContent = String(save.best);
    startEndlessBest.textContent = String(save.endlessBest);
    var allClear = save.next >= LEVELS.length;
    if (allClear) {
      playNextBtn.textContent = "Play Endless";
      endlessBtn.hidden = true;
      endlessNote.textContent = "All 8 levels cleared. Endless mode has no order goal: play until the belt jams. Tap a level above to replay it.";
    } else {
      playNextBtn.textContent = "Play Level " + (save.next + 1);
      endlessBtn.hidden = false;
      endlessBtn.disabled = true;
      endlessBtn.textContent = "Endless mode";
      endlessNote.textContent = "Clear Level " + LEVELS.length + " to open Endless mode.";
    }
    showScreen("start");
    renderHud();
    updateSlowUi();
    updateRing();
  }

  function pauseGame() {
    if (G.mode !== "play" || G.paused || G.over) return;
    G.paused = true;
    pauseText.textContent = (G.endless ? "Endless" : "Level " + (G.levelIndex + 1)) + " · Score " + G.score + ". The belt is stopped.";
    showScreen("pause");
    updateSlowUi();
    var svg = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#ic-play"></use></svg>';
    pauseBtn.innerHTML = svg;
    pauseBtn.setAttribute("aria-label", "Resume game");
    document.body.classList.add("modal-open");
  }

  function resumeGame() {
    if (G.mode !== "play" || G.over || !G.paused) return;
    G.paused = false;
    showScreen("");
    updateSlowUi();
    pauseBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#ic-pause"></use></svg>';
    pauseBtn.setAttribute("aria-label", "Pause game");
    document.body.classList.remove("modal-open");
  }

  // ── Events ───────────────────────────────────────────────────────
  stacksEl.addEventListener("click", function (e) {
    var el = e.target.closest ? e.target.closest(".stack") : null;
    if (!el || el.classList.contains("stack--ghost")) return;
    sortInto(Number(el.getAttribute("data-stack")));
  });

  slowBtn.addEventListener("click", function () {
    if (G.mode !== "play" || G.paused || G.over) return;
    if (G.clock < G.slowReady || G.clock < G.slowUntil) return;
    G.slowUntil = G.clock + SLOW_TIME;
    G.slowReady = G.clock + SLOW_TIME + SLOW_WAIT;
    toast("Slow Belt on: the gate timer runs at half speed for 8 seconds.");
    lastSlowLabel = "";
    updateSlowUi();
  });

  playNextBtn.addEventListener("click", function () {
    if (save.next >= LEVELS.length) startEndless();
    else startLevel(save.next, false);
  });
  endlessBtn.addEventListener("click", function () {
    if (save.next >= LEVELS.length) startEndless();
  });

  resultMain.addEventListener("click", function () { if (resultAction) resultAction(); });
  resultRetry.addEventListener("click", function () { startLevel(G.levelIndex, G.endless); });
  resultLevels.addEventListener("click", showStart);

  resumeBtn.addEventListener("click", resumeGame);
  pauseRestart.addEventListener("click", function () {
    document.body.classList.remove("modal-open");
    startLevel(G.levelIndex, G.endless);
  });
  pauseLevels.addEventListener("click", function () {
    document.body.classList.remove("modal-open");
    showStart();
  });

  pauseBtn.addEventListener("click", function () {
    if (G.mode !== "play") return;
    if (G.over) return;
    if (G.paused && pauseScreen.hidden) resumeGame();
    else if (G.paused) resumeGame();
    else pauseGame();
  });

  helpBtn.addEventListener("click", function () {
    if (G.mode === "play" && !G.paused && !G.over) pauseGame();
    openModal(helpModal, helpClose);
    if (!save.howSeen) { save.howSeen = true; writeSave(); }
  });
  helpClose.addEventListener("click", function () { closeModal(helpModal); });
  helpDone.addEventListener("click", function () { closeModal(helpModal); });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (!helpModal.hidden) { closeModal(helpModal); return; }
      if (G.mode === "play" && !G.over && !pauseScreen.hidden) { resumeGame(); return; }
      return;
    }
    if (!helpModal.hidden) return;
    if (e.key === "p" || e.key === "P") {
      if (G.mode === "play" && !G.over) {
        if (G.paused && !pauseScreen.hidden) resumeGame(); else pauseGame();
      }
      return;
    }
    if (e.key >= "1" && e.key <= "4") {
      var idx = Number(e.key) - 1;
      if (idx < G.colors) sortInto(idx);
    }
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && G.mode === "play" && !G.paused && !G.over) pauseGame();
  });

  // ── Main loop ────────────────────────────────────────────────────
  var lastT = 0;
  var lastJam = false;

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0;
    lastT = now;
    if (dt < 0) dt = 0;

    if (G.mode === "play" && !G.paused && !G.over) {
      G.clock += dt;
      if (G.jam > 0) G.jam = Math.max(0, G.jam - dt);
      var jammed = G.jam > 0;
      if (jammed !== lastJam) { lastJam = jammed; boardEl.classList.toggle("is-jammed", jammed); }
      var factor = G.clock < G.slowUntil ? SLOW_FACTOR : 1;
      var gate = G.boxes[0];
      if (gate && !jammed) {
        gate.t -= dt * factor;
        if (gate.t <= 0) missGate();
      }
      for (var i = 0; i < G.boxes.length; i++) {
        var b = G.boxes[i];
        if (b.el.classList.contains("is-missed")) continue;
        var target = b.slot * SLOT_GAP;
        if (b.d !== target) {
          var diff = target - b.d;
          var step = SLIDE_SPEED * dt;
          if (Math.abs(diff) <= step) b.d = target;
          else b.d += diff > 0 ? step : -step;
        }
      }
      updateSlowUi();
      updateRing();
      drawBoxes();
    }
  }

  // ── Start ────────────────────────────────────────────────────────
  loadSave();
  showStart();
  requestAnimationFrame(frame);

  // Small hook for debugging and automated checks.
  window.LM = {
    state: G,
    save: function () { return save; },
    startLevel: startLevel,
    startEndless: startEndless,
    sortInto: sortInto,
    showStart: showStart,
    pauseGame: pauseGame,
    resumeGame: resumeGame,
    loopPoint: loopPoint
  };
})();
