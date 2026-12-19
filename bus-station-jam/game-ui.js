/* Bus Station Jam screen: station board, stops, bus lane, bays, lap animation, level picker, sheets, sound and keyboard. */
(function () {
  "use strict";
  var C = window.BusStationJamCore;
  var SVG_NS = "http://www.w3.org/2000/svg";
  var STOPS_R = 36.5;      // radius of the stop ring, as a % of the board width
  var MOVE_MS = 170;       // time the bus takes from one stop to the next
  var PAUSE_MS = 170;      // pause at each stop while the note shows

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function colourName(c) { return C.colour(c).name; }
  function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }

  var els = {};
  var busy = false;
  var animId = 0;
  var reduced = false;
  var audioCtx = null;
  var toastTimer = 0;
  var sheetOpen = null;    // "win" | "fail" | null
  var prevFocus = null;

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
    if (kind === "tap") beep(520, 0.045, "triangle", 0.04);
    else if (kind === "ui") beep(520, 0.045, "triangle", 0.035);
    else if (kind === "park") { beep(360, 0.05, "sine", 0.045); beep(280, 0.06, "sine", 0.04, 0.05); }
    else if (kind === "back") { beep(320, 0.05, "sine", 0.04); beep(480, 0.06, "triangle", 0.04, 0.05); }
    else if (kind === "board") beep(640, 0.05, "triangle", 0.045);
    else if (kind === "left") beep(230, 0.09, "square", 0.03);
    else if (kind === "full") { beep(523, 0.09, "triangle", 0.055); beep(784, 0.15, "triangle", 0.06, 0.09); }
    else if (kind === "bad") { beep(190, 0.075, "square", 0.028); beep(160, 0.09, "square", 0.026, 0.09); }
    else if (kind === "undo") beep(300, 0.05, "sine", 0.04);
    else if (kind === "fail") { beep(392, 0.12, "triangle", 0.05); beep(330, 0.12, "triangle", 0.05, 0.12); beep(262, 0.24, "triangle", 0.055, 0.24); }
    else if (kind === "win") {
      beep(523, 0.1, "triangle", 0.06); beep(659, 0.1, "triangle", 0.06, 0.1); beep(784, 0.1, "triangle", 0.06, 0.2);
      beep(1047, 0.13, "triangle", 0.065, 0.3); beep(1319, 0.3, "triangle", 0.065, 0.42);
    }
  }

  /* ---------- toast ---------- */

  function toast(msg, ms) {
    var t = els.toast;
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("is-on"); }, ms || 2200);
  }

  /* ---------- screens ---------- */

  function showScreen(name) {
    els.screenHome.hidden = name !== "home";
    els.screenPlay.hidden = name !== "play";
  }
  function onPlay() { return els.screenPlay && !els.screenPlay.hidden; }

  /* ---------- board geometry ---------- */

  function stopAngle(i, n) { return -90 + (i * 360) / n; }
  function angleToXY(deg) {
    var a = (deg * Math.PI) / 180;
    return { x: 50 + STOPS_R * Math.cos(a), y: 50 + STOPS_R * Math.sin(a) };
  }

  /* ---------- stop, bus and bay markup ---------- */

  function stopAria(i, line) {
    var s = "Stop " + (i + 1) + ": ";
    if (!line.length) return s + "no one waiting.";
    var parts = line.map(function (g) { return plural(g[1], colourName(g[0]) + " passenger", colourName(g[0]) + " passengers"); });
    return s + parts.join(", then ") + ". " + colourName(line[0][0]) + " is at the front.";
  }

  function manIcon() {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "chip__ico");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    var use = document.createElementNS(SVG_NS, "use");
    use.setAttribute("href", "#ic-man");
    svg.appendChild(use);
    return svg;
  }

  // Stops. view.colour = colour of the bus that is moving or at the front (for the fit badges).
  function renderStops(stopsData, view) {
    var wrap = els.stops;
    wrap.innerHTML = "";
    var n = stopsData.length;
    for (var i = 0; i < n; i++) {
      var line = stopsData[i];
      var p = angleToXY(stopAngle(i, n));
      var card = el("div", "stop" + (line.length ? "" : " is-empty"));
      card.style.left = p.x.toFixed(2) + "%";
      card.style.top = p.y.toFixed(2) + "%";
      card.setAttribute("role", "img");
      card.setAttribute("aria-label", stopAria(i, line));
      if (view && view.activeStop === i) card.classList.add("is-active");
      var sign = el("span", "stop__sign", String(i + 1));
      sign.setAttribute("aria-hidden", "true");
      card.appendChild(sign);
      if (!line.length) {
        var none = el("span", "stop__none", "clear");
        none.setAttribute("aria-hidden", "true");
        card.appendChild(none);
      } else {
        for (var j = 0; j < line.length; j++) {
          var g = line[j];
          var isFront = j === 0;
          var chip = el("span", "chip is-" + g[0] + (isFront ? " is-front" : " is-behind"));
          chip.setAttribute("aria-hidden", "true");
          chip.appendChild(manIcon());
          chip.appendChild(el("b", null, String(g[1])));
          if (isFront && view && view.colour) {
            var fit = g[0] === view.colour;
            chip.classList.add(fit ? "is-fit" : "is-no");
            chip.appendChild(el("i", "chip__badge", fit ? "✓" : "✕"));
          }
          card.appendChild(chip);
        }
      }
      if (view && view.notes && view.notes[i]) {
        var note = el("span", "stop__note is-" + view.notes[i].kind, view.notes[i].text);
        note.setAttribute("aria-hidden", "true");
        card.appendChild(note);
      }
      wrap.appendChild(card);
    }
  }

  function fillBus(node, b, tag) {
    node.appendChild(el("span", "bus__route", C.colour(b.c).letter));
    var win = el("span", "bus__win");
    win.setAttribute("aria-hidden", "true");
    node.appendChild(win);
    var seats = el("span", "bus__seats");
    seats.setAttribute("aria-hidden", "true");
    for (var i = 0; i < b.cap; i++) seats.appendChild(el("i", "seat" + (i < b.load ? " is-on" : "")));
    node.appendChild(seats);
    if (tag) {
      var t = el("span", "bus__tag", tag);
      t.setAttribute("aria-hidden", "true");
      node.appendChild(t);
    }
  }

  function seatsText(b) { return b.load + " of " + b.cap + " seats taken"; }

  function busAria(b, where) {
    var name = colourName(b.c) + " bus";
    if (where === "front") return name + ", front of the lane, " + seatsText(b) + ". Send it around the loop.";
    return name + ", waiting in the lane, " + seatsText(b) + ". Only the front bus can go.";
  }
  function bayBusAria(b, j) {
    return colourName(b.c) + " bus, parked in bay " + (j + 1) + ", " + seatsText(b) + ". Bring it back to the front of the lane.";
  }

  function renderLane(lane, colour) {
    els.lane.innerHTML = "";
    if (!lane.length) {
      els.lane.appendChild(el("p", "lane__empty", "No buses waiting in the lane."));
      return;
    }
    lane.forEach(function (b, i) {
      var front = i === 0;
      var btn = el("button", "bus is-" + b.c + (front ? " is-front" : " is-back"));
      btn.type = "button";
      btn.dataset.role = front ? "send" : "wait";
      btn.setAttribute("aria-label", busAria(b, front ? "front" : "lane"));
      btn.title = front ? "Send " + colourName(b.c) + " bus" : "Waiting behind the front bus";
      fillBus(btn, b, front ? "NEXT" : null);
      els.lane.appendChild(btn);
    });
  }

  function renderBays(run) {
    els.bays.innerHTML = "";
    var active = run.status === "playing" && !busy;
    run.bays.forEach(function (b, j) {
      var btn = el("button", "bay" + (b ? " has-bus" : ""));
      btn.type = "button";
      btn.dataset.role = b ? "back" : "park";
      btn.dataset.bay = String(j);
      if (b) {
        btn.setAttribute("aria-label", bayBusAria(b, j));
        btn.title = "Bring this bus back to the front";
        fillBus(btn, b, "BACK");
      } else {
        btn.setAttribute("aria-label", "Parking bay " + (j + 1) + ", empty." + (run.lane.length ? " Park the front bus here." : " No bus in the lane to park."));
        btn.title = run.lane.length ? "Park the front bus here" : "Empty bay";
        var p = el("span", "bay__p", "P");
        p.setAttribute("aria-hidden", "true");
        btn.appendChild(p);
        var h = el("span", "bay__hint", run.lane.length ? "Park bus" : "Empty");
        h.setAttribute("aria-hidden", "true");
        btn.appendChild(h);
      }
      btn.disabled = !active;
      els.bays.appendChild(btn);
    });
  }

  function renderCentre(info) {
    var c = els.centre;
    c.innerHTML = "";
    c.appendChild(el("p", "centre__kicker", info.kicker || ""));
    if (info.colour) {
      var row = el("div", "centre__bus");
      var plate = el("span", "centre__plate is-" + info.colour, C.colour(info.colour).letter);
      plate.setAttribute("aria-hidden", "true");
      row.appendChild(plate);
      row.appendChild(el("span", null, colourName(info.colour) + " bus"));
      c.appendChild(row);
      if (!info.noLoad) c.appendChild(el("p", "centre__line", seatsText(info)));
    } else if (info.title) {
      c.appendChild(el("div", "centre__bus", info.title));
    }
    if (info.line) c.appendChild(el("p", "centre__line" + (info.lineKind ? " is-" + info.lineKind : ""), info.line));
  }

  function starsText(n) {
    var s = "";
    for (var i = 0; i < n; i++) s += "★";
    return s;
  }

  /* ---------- render play ---------- */

  // view (all optional):
  //   stops, lane  - what to show instead of the live run (used while the bus is on its lap)
  //   colour       - bus colour for the fit badges and centre bubble
  //   activeStop   - stop index that is lit
  //   notes        - { stopIndex: { kind, text } } small notes under stops
  //   moves        - move count to show
  //   centre       - full centre bubble description
  //   kbd          - "front" | "bay:N" | null : where to put keyboard focus after the render
  function renderPlay(view) {
    var run = C.active();
    var lv = C.level(run.levelId);
    view = view || {};
    if (!run) return;

    $("play-kicker").textContent = "Level " + C.levelNumber(run.levelId) + " of " + C.levels().length;
    $("play-title").textContent = lv.name;

    var moves = view.moves != null ? view.moves : run.moves;
    $("moves-num").textContent = String(moves);
    $("moves-max").textContent = String(lv.budget);
    els.movesBox.classList.toggle("is-low", lv.budget - moves <= 1 && moves < lv.budget);
    els.movesBox.classList.toggle("is-over", moves >= lv.budget);
    els.movesBox.setAttribute("aria-label", "Moves used: " + moves + " of " + lv.budget);

    els.goalLine.setAttribute("aria-label", "Stars: three for " + plural(lv.par, "move", "moves") + " or fewer, two for up to " + lv.two + ", one for up to " + lv.budget + ".");
    els.goalLine.innerHTML = "<b>★★★</b> " + lv.par + " &middot; <b>★★</b> " + lv.two + " &middot; <b>★</b> " + lv.budget + " moves";

    var stopsData = view.stops || run.stops;
    var laneData = view.lane || run.lane;
    var colour = view.colour !== undefined ? view.colour : (run.lane[0] ? run.lane[0].c : null);

    renderStops(stopsData, { colour: colour, activeStop: view.activeStop, notes: view.notes });
    renderLane(laneData, colour);
    renderBays(run);

    if (view.centre) {
      renderCentre(view.centre);
    } else if (run.status === "won") {
      renderCentre({ kicker: "Level cleared", title: "All buses on their way!", line: "★".repeat(view.stars || C.starsOf(run.levelId)) + "  " + run.moves + " moves", lineKind: "fit" });
    } else if (run.lane[0]) {
      var fb = run.lane[0];
      var n = C.stopsFitting(run, fb.c);
      renderCentre({
        kicker: "Front bus", colour: fb.c, cap: fb.cap, load: fb.load,
        line: n ? "✓ " + plural(n, "stop fits", "stops fit") : "✕ No stop fits yet",
        lineKind: n ? "fit" : "none"
      });
    } else {
      renderCentre({ kicker: "Bus lane", title: "Lane empty", line: "Tap a parked bus to bring it back." });
    }

    els.undoBtn.disabled = !(C.canUndo() && !busy);
    els.restartBtn.disabled = !!busy;
    if (view.kbd) applyFocus(view.kbd);
  }

  function applyFocus(target) {
    if (!target) return;
    var node = null;
    if (target === "front") node = els.lane.querySelector(".bus.is-front");
    else if (target.indexOf("bay:") === 0) node = els.bays.querySelectorAll(".bay")[+target.slice(4)];
    if (!node || node.disabled) return;
    try { node.focus({ preventScroll: true }); } catch (e) { node.focus(); }
  }

  /* ---------- home / level picker ---------- */

  function renderHome() {
    var p = C.progress();
    var act = C.active();
    var lv, label;
    if (act && act.status === "playing") {
      lv = C.level(act.levelId);
      label = "Continue level " + C.levelNumber(lv.id);
    } else if (p.next != null) {
      lv = C.level(p.next);
      label = "Play level " + C.levelNumber(lv.id);
    } else {
      lv = C.levels()[0];
      label = "Play level 1";
    }
    $("home-progress").textContent = p.stars + " of " + p.maxStars + " stars · " + p.cleared + " of " + p.total + " levels cleared";
    $("home-next").textContent = "Level " + C.levelNumber(lv.id) + " · " + lv.name +
      (act && act.status === "playing" ? " · " + act.moves + " of " + C.level(act.levelId).budget + " moves used" : " · " + plural(lv.buses.length, "bus", "buses") + ", " + plural(lv.bays, "parking bay", "parking bays"));
    els.playBtn.textContent = label;
    els.playBtn.dataset.level = String(lv.id);

    var grid = els.levelGrid;
    grid.innerHTML = "";
    C.levels().forEach(function (l) {
      var st = C.starsOf(l.id);
      var current = !!(act && act.levelId === l.id && act.status === "playing");
      var b = el("button", "lv" + (st === 3 ? " is-done" : "") + (current ? " is-current" : ""));
      b.type = "button";
      b.dataset.level = String(l.id);
      b.title = "Level " + C.levelNumber(l.id) + " · " + l.name;
      b.setAttribute("aria-label", "Level " + C.levelNumber(l.id) + ", " + l.name + ", " + st + " of 3 stars" + (current ? ", in progress" : ""));
      b.appendChild(el("span", "lv__num", String(C.levelNumber(l.id))));
      var stars = el("span", "lv__stars");
      stars.setAttribute("aria-hidden", "true");
      for (var i = 0; i < 3; i++) stars.appendChild(el("span", "star" + (i < st ? " is-on" : ""), "★"));
      b.appendChild(stars);
      grid.appendChild(b);
    });
  }

  function openLevel(id) {
    animId++;
    busy = false;
    els.ghost.hidden = true;
    var act = C.active();
    if (!(act && act.levelId === id && act.status === "playing")) C.start(id);
    closeSheet(true);
    showScreen("play");
    renderPlay({});
    try { window.scrollTo(0, 0); } catch (e) {}
    var t = $("play-title");
    if (t) { t.setAttribute("tabindex", "-1"); try { t.focus({ preventScroll: true }); } catch (e2) { t.focus(); } }
  }

  function goHome() {
    if (busy) return;
    animId++;
    els.ghost.hidden = true;
    closeSheet(true);
    showScreen("home");
    renderHome();
    try { window.scrollTo(0, 0); } catch (e) {}
    try { els.playBtn.focus({ preventScroll: true }); } catch (e2) { els.playBtn.focus(); }
  }

  /* ---------- the lap animation ---------- */

  function setGhost(deg) {
    var p = angleToXY(deg);
    els.ghost.style.left = p.x.toFixed(2) + "%";
    els.ghost.style.top = p.y.toFixed(2) + "%";
    els.ghost.style.transform = "translate(-50%, -50%) rotate(" + (deg + 90).toFixed(1) + "deg)";
  }

  function moveGhost(a0, a1, ms, done) {
    if (typeof window.requestAnimationFrame !== "function") {
      setGhost(a1);
      window.setTimeout(done, ms);
      return;
    }
    var t0 = null, tok = animId;
    function frame(ts) {
      if (tok !== animId) return;
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / ms);
      var e = k * k * (3 - 2 * k);
      setGhost(a0 + (a1 - a0) * e);
      if (k < 1) window.requestAnimationFrame(frame); else done();
    }
    window.requestAnimationFrame(frame);
  }

  function stepLook(lg, colour) {
    // Small note under the stop for the screen animation.
    if (lg.boarded > 0 && lg.leftBehind > 0) return { note: { kind: "good", text: "+" + lg.boarded + " · " + lg.leftBehind + " left" }, text: "Full: " + lg.boarded + " boarded, " + lg.leftBehind + " left behind", kind: "bad" };
    if (lg.boarded > 0) return { note: { kind: "good", text: "+" + lg.boarded + " board" }, text: "+" + lg.boarded + " " + colourName(colour) + " boarded", kind: "good" };
    if (lg.leftBehind > 0) return { note: { kind: "bad", text: "full · " + lg.leftBehind + " left" }, text: "Bus full: " + lg.leftBehind + " left behind", kind: "bad" };
    if (lg.blocked) return { note: { kind: "skip", text: "skipped" }, text: colourName(lg.blocked) + " is in front, skipped", kind: "skip" };
    return { note: { kind: "skip", text: "empty" }, text: "No one waiting", kind: "skip" };
  }

  function startSend(res, kbd) {
    var run = C.active();
    var S = res.log.length;
    if (reduced || S === 0) { finishSend(res, kbd); return; }

    busy = true;
    var token = ++animId;
    var ghost = els.ghost;
    ghost.className = "bus ghost is-" + res.colour;
    ghost.innerHTML = "";
    fillBus(ghost, { c: res.colour, cap: res.bus.cap, load: res.bus.load }, null);
    ghost.hidden = false;
    setGhost(stopAngle(0, S));

    var notes = {};
    var sent = { c: res.colour, cap: res.bus.cap, load: res.bus.load };

    function centreFor(i, look) {
      return {
        kicker: "Round the loop · stop " + (i + 1) + " of " + S,
        colour: res.colour, noLoad: true,
        line: look.text, lineKind: look.kind === "good" ? "good" : look.kind === "bad" ? "bad" : ""
      };
    }

    function showStep(i) {
      if (token !== animId) return;
      var lg = res.log[i];
      var look = stepLook(lg, res.colour);
      notes[i] = look.note;
      var pv = C.previewLap(res.before.stops, res.bus, i);
      // The movement sound follows what happened at this stop.
      if (lg.boarded > 0) play("board");
      else if (lg.leftBehind > 0) play("left");
      renderPlay({
        stops: pv.stops, lane: res.before.lane, colour: res.colour,
        activeStop: i, notes: notes, moves: res.before.moves,
        centre: centreFor(i, look)
      });
      window.setTimeout(function () {
        if (token !== animId) return;
        if (i + 1 >= S) { endAnim(); return; }
        moveGhost(stopAngle(i, S), stopAngle(i + 1, S), MOVE_MS, function () { showStep(i + 1); });
      }, PAUSE_MS);
    }

    function endAnim() {
      if (token !== animId) return;
      ghost.hidden = true;
      busy = false;
      finishSend(res, kbd);
    }

    // Show the start of the lap right away, then board at stop 1.
    renderPlay({
      stops: res.before.stops, lane: res.before.lane, colour: res.colour,
      activeStop: 0, notes: notes, moves: res.before.moves,
      centre: { kicker: "Round the loop · stop 1 of " + S, colour: res.colour, noLoad: true, line: "On the road…" }
    });
    showStep(0);
  }

  function finishSend(res, kbd) {
    busy = false;
    var run = C.active();
    var lv = C.level(run.levelId);
    var wait = C.waiting(run);
    var name = colourName(res.colour);

    if (res.won) {
      renderPlay({});
      openWin(res);
      return;
    }
    if (res.lost) {
      renderPlay({});
      openFail();
      return;
    }

    var msg;
    if (res.departed) {
      msg = name + " bus is full and on its way!";
      var left = wait.by[res.colour] || 0;
      if (left > 0 && !C.hasBusOfColour(run, res.colour)) {
        msg += " No " + name + " buses left: " + plural(left, name + " passenger stays", name + " passengers stay") + " behind.";
      }
    } else if (res.idle) {
      msg = "Nobody boarded, so that send used a move. Tap Undo to get it back.";
    } else {
      var b = run.lane[0];
      msg = "Not full: " + b.load + " of " + b.cap + " seats taken. ";
      var freeBay = run.bays.some(function (x) { return x === null; });
      if (freeBay) msg += "Park it in a bay to let the next bus go.";
      else if (run.bays.length && run.bays.every(function (x) { return x !== null; })) msg += "All bays are full: bring a parked bus back to reach the next bus.";
      else msg += "Park it in a bay or send it again.";
    }
    if (res.departed && res.boarded > 0) {
      // full bus: a short cheerful chirp when it leaves
      play("full");
    } else if (res.idle) {
      play("bad");
    }
    var kbdFocus = kbd ? (run.lane.length ? "front" : null) : null;
    renderPlay({ kbd: kbdFocus });
    toast(msg, 2800);
  }

  /* ---------- sheets ---------- */

  function openSheet(name, focusEl) {
    prevFocus = document.activeElement;
    sheetOpen = name;
    els.winSheet.hidden = name !== "win";
    els.failSheet.hidden = name !== "fail";
    if (focusEl && !focusEl.hidden && !focusEl.disabled) {
      try { focusEl.focus({ preventScroll: true }); } catch (e) { focusEl.focus(); }
    }
  }

  function closeSheet(keepFocus) {
    if (!sheetOpen) return;
    sheetOpen = null;
    els.winSheet.hidden = true;
    els.failSheet.hidden = true;
    if (keepFocus) return;
    var pf = prevFocus;
    prevFocus = null;
    if (pf && document.body.contains(pf) && pf.offsetParent !== null && !pf.disabled) {
      try { pf.focus({ preventScroll: true }); } catch (e) { pf.focus(); }
    } else if (onPlay()) {
      applyFocus(C.active() && C.active().lane.length ? "front" : null);
    }
  }

  function openWin(res) {
    var run = C.active();
    var lv = C.level(run.levelId);
    var wait = C.waiting(run);
    $("win-kicker").textContent = "Level " + C.levelNumber(lv.id) + " of " + C.levels().length + " · " + lv.name;
    $("win-title").textContent = "Level cleared!";
    var stars = res.stars;
    var starEls = els.winStars.querySelectorAll(".star");
    for (var i = 0; i < starEls.length; i++) {
      starEls[i].classList.toggle("is-on", i < stars);
      starEls[i].style.animationDelay = (0.1 * i + 0.08) + "s";
    }
    els.winStars.setAttribute("aria-label", stars + " of 3 stars");
    $("win-stars-text").textContent = stars + " of 3 stars" + (stars < 3 ? " · 3 stars need " + plural(lv.par, "move", "moves") + " or fewer" : "");

    var items = [];
    items.push({ ok: true, text: "All " + plural(lv.buses.length, "bus", "buses") + " left full in " + plural(run.moves, "move", "moves") + ". Best: " + plural(C.bestOf(lv.id), "move", "moves") + "." });
    if (wait.total === 0) {
      items.push({ ok: true, text: "Every passenger got a seat." });
    } else {
      var parts = Object.keys(wait.by).map(function (c) { return plural(wait.by[c], colourName(c) + " passenger", colourName(c) + " passengers"); });
      items.push({ ok: false, text: "Left behind at the stops: " + parts.join(", ") + "." });
    }
    var bestStars = C.starsOf(lv.id);
    items.push({ ok: stars === 3, text: "Three stars: " + plural(lv.par, "move", "moves") + " or fewer" + (stars === 3 ? ". Done!" : ". You used " + run.moves + "." + (bestStars > stars ? "" : "")) });

    var ul = els.winGoals;
    ul.innerHTML = "";
    items.forEach(function (it) {
      var li = el("li", it.ok ? "" : "is-miss");
      var tick = el("span", "tick", it.ok ? "✓" : "–");
      tick.setAttribute("aria-hidden", "true");
      li.appendChild(tick);
      li.appendChild(el("span", null, it.text));
      ul.appendChild(li);
    });

    var idx = C.levelNumber(lv.id) - 1;
    var next = C.levels()[idx + 1] || null;
    els.winNext.textContent = next ? "Next level" : "Back to levels";
    els.winNext.dataset.next = next ? String(next.id) : "";
    openSheet("win", els.winNext);
    play("win");
  }

  function openFail() {
    var run = C.active();
    var lv = C.level(run.levelId);
    $("fail-kicker").textContent = "Level " + C.levelNumber(lv.id) + " of " + C.levels().length + " · " + lv.name;
    $("fail-text").textContent = "The budget of " + plural(lv.budget, "move", "moves") + " is used up and " + plural(C.busesLeft(run), "bus is", "buses are") + " still at the station. Undo your last move, or restart the level.";
    els.failUndo.hidden = !C.canUndo();
    openSheet("fail", els.failUndo.hidden ? els.failRestart : els.failUndo);
    play("fail");
  }

  /* ---------- actions ---------- */

  function handleSend(kbd) {
    if (busy) return;
    var run = C.active();
    if (!run) return;
    if (run.status === "lost") { openFail(); return; }
    if (run.status !== "playing") return;
    var res = C.sendFront();
    if (!res.ok) return;
    play("tap");
    startSend(res, kbd);
  }

  function handleBackBus(btn) {
    play("bad");
    btn.classList.remove("is-shake");
    void btn.offsetWidth;
    btn.classList.add("is-shake");
    window.setTimeout(function () { btn.classList.remove("is-shake"); }, 380);
    toast("Only the front bus can go. Park it in a bay to reach the bus behind.", 2200);
  }

  function handleBay(j, kbd) {
    if (busy) return;
    var run = C.active();
    if (!run) return;
    if (run.status === "lost") { openFail(); return; }
    if (run.status !== "playing") return;
    if (run.bays[j]) {
      var r = C.bringBack(j);
      if (!r.ok) return;
      play("back");
      renderPlay({ kbd: kbd ? "front" : null });
      toast(colourName(r.bus.c) + " bus is back at the front of the lane.", 1800);
      return;
    }
    if (!run.lane.length) { toast("No bus in the lane to park.", 1500); return; }
    var r2 = C.park(j);
    if (!r2.ok) return;
    play("park");
    renderPlay({ kbd: kbd ? "bay:" + j : null });
    toast(colourName(r2.bus.c) + " bus parked in bay " + (j + 1) + ". Tap it again to bring it back.", 2000);
  }

  function doUndo(fromKeyboard) {
    if (busy) return;
    var wasSheet = sheetOpen;
    if (!C.undo()) {
      if (wasSheet) closeSheet();
      toast("Nothing to undo.", 1400);
      return;
    }
    closeSheet(true);
    play("undo");
    var run = C.active();
    var focus = "front";
    if (!run.lane.length) {
      var bi = -1;
      for (var i = 0; i < run.bays.length; i++) if (run.bays[i]) { bi = i; break; }
      focus = bi >= 0 ? "bay:" + bi : null;
    }
    prevFocus = null;
    renderPlay({ kbd: (fromKeyboard || wasSheet) ? focus : null });
    toast("Undone.", 1200);
  }

  function doRestart(fromKeyboard) {
    if (busy) return;
    closeSheet(true);
    prevFocus = null;
    C.restart();
    play("ui");
    renderPlay({});
    if (fromKeyboard) applyFocus("front");
    toast("Level restarted.", 1400);
  }

  /* ---------- sound button ---------- */

  function syncSoundBtn() {
    var on = C.soundOn();
    var b = $("sound-btn");
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", on ? "Sound on" : "Sound off");
    b.title = on ? "Sound on" : "Sound off";
    var use = $("sound-use");
    if (use) use.setAttribute("href", on ? "#ic-sound-on" : "#ic-sound-off");
  }

  /* ---------- wire up ---------- */

  function init() {
    els = {
      screenHome: $("screen-home"), screenPlay: $("screen-play"),
      levelGrid: $("level-grid"), playBtn: $("play-btn"),
      stops: $("stops"), centre: $("centre"), lane: $("lane"), bays: $("bays"),
      ghost: $("ghost-bus"), movesBox: $("moves-box"), goalLine: $("goal-line"),
      undoBtn: $("undo-btn"), restartBtn: $("restart-btn"),
      winSheet: $("win-sheet"), failSheet: $("fail-sheet"),
      winStars: $("win-stars"), winGoals: $("win-goals"), winNext: $("win-next"),
      failUndo: $("fail-undo"), failRestart: $("fail-restart"),
      toast: $("toast")
    };
    reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    C.load();
    syncSoundBtn();

    $("sound-btn").addEventListener("click", function () {
      C.setSound(!C.soundOn());
      syncSoundBtn();
      if (C.soundOn()) play("tap");
    });
    $("levels-btn").addEventListener("click", goHome);
    $("play-back").addEventListener("click", goHome);
    els.playBtn.addEventListener("click", function () { openLevel(+els.playBtn.dataset.level); });

    els.levelGrid.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".lv") : null;
      if (b) openLevel(+b.dataset.level);
    });

    els.lane.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".bus") : null;
      if (!b) return;
      var kbd = e.detail === 0;
      if (b.classList.contains("is-front")) handleSend(kbd);
      else handleBackBus(b);
    });

    els.bays.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".bay") : null;
      if (!b || b.disabled) return;
      handleBay(+b.dataset.bay, e.detail === 0);
    });

    els.undoBtn.addEventListener("click", function (e) { doUndo(e.detail === 0); });
    els.restartBtn.addEventListener("click", function (e) { doRestart(e.detail === 0); });

    els.winNext.addEventListener("click", function () {
      var nx = els.winNext.dataset.next;
      if (nx) { openLevel(+nx); } else { goHome(); }
    });
    $("win-again").addEventListener("click", function () {
      var run = C.active();
      if (run) openLevel(run.levelId);
    });
    $("win-levels").addEventListener("click", goHome);

    els.failUndo.addEventListener("click", function () { doUndo(true); });
    els.failRestart.addEventListener("click", function () { doRestart(true); });
    $("fail-levels").addEventListener("click", goHome);

    // Tapping the dimmed background closes the "out of moves" sheet only.
    els.failSheet.addEventListener("click", function (e) {
      if (e.target === els.failSheet) { closeSheet(); renderPlay({ kbd: "front" }); }
    });

    // A pointer click must not leave focus on a bus or bay, or the next Enter would press it again.
    document.addEventListener("click", function (e) {
      if (e.detail === 0) return;
      var a = document.activeElement;
      // Only blur when the click landed on that same bus or bay. A handler may have
      // moved focus on purpose (for example Undo from the out-of-moves sheet).
      if (a && a.matches && a.matches("#lane .bus, #bays .bay") && a.contains(e.target)) a.blur();
    });

    document.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key ? e.key.toLowerCase() : "";
      if (k === "escape" && sheetOpen === "fail") {
        e.preventDefault();
        closeSheet();
        if (onPlay()) renderPlay({ kbd: "front" });
        return;
      }
      if (sheetOpen) return;
      if (!onPlay()) return;
      if (k === "u") { e.preventDefault(); doUndo(true); }
      else if (k === "r") { e.preventDefault(); doRestart(true); }
    });

    var act = C.active();
    if (act && act.status === "playing") {
      showScreen("play");
      renderPlay({});
    } else {
      showScreen("home");
      renderHome();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
