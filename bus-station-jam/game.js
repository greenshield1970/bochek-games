/* Bus Station Jam core rules. No DOM here: pure level logic, run state and save data.
   Rules:
   - Stops sit on the loop road. Every stop has a waiting line. Only the group at the front of a line can board.
   - The buses wait in single file in the bus lane. Only the front bus can be sent.
   - Sending the front bus: it drives one full lap and stops at each stop in order. At each stop it picks up
     waiting passengers of its own colour while seats are free. Then it carries on.
   - A full bus drives away for good. A bus that is not full stays at the front of the lane, and its passengers stay on board.
   - Parking bays are free to use: tap a bay to park the front bus, tap a parked bus to bring it back to the front of the lane.
   - Every send of the front bus costs one move, even if nobody boards. All buses must leave full before the move budget runs out.
   - One-step undo goes back to the state before the last action (send, park or bring back).
   - Stars: 3 for clearing at or under par moves, 2 at or under two, 1 at or under budget. */
(function (root) {
  "use strict";

  var SAVE_KEY = "busStationJamSave_v1";
  var LEVELS = root.BusStationJamLevels || [];
  var COLOURS = {
    a: { key: "a", name: "Coral", letter: "C" },
    b: { key: "b", name: "Teal", letter: "T" },
    c: { key: "c", name: "Gold", letter: "G" },
    d: { key: "d", name: "Blue", letter: "B" },
    e: { key: "e", name: "Plum", letter: "P" }
  };

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function colourOf(c) { return COLOURS[c] || { key: c, name: "Bus", letter: "?" }; }
  function isColour(c) { return typeof c === "string" && Object.prototype.hasOwnProperty.call(COLOURS, c); }
  function isInt(n) { return typeof n === "number" && isFinite(n) && Math.floor(n) === n; }

  function findLevel(id) {
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return LEVELS[i];
    return null;
  }
  function levelIndex(id) {
    for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return i;
    return -1;
  }

  /* ---------- laps ---------- */

  // Runs the boarding loop over a copy of the stop lines. `free` is the number of free seats at the start.
  // `upto` (optional) stops boarding after that stop index and copies the later stops unchanged.
  // Returns { stops, log, free }. log[i] = { stop, boarded, leftBehind, blocked }:
  //   boarded    passengers of the bus colour who got on at stop i
  //   leftBehind passengers of the bus colour still at the front of stop i because the bus was full
  //   blocked    colour of the other group at the front of stop i (in front of the bus colour or the only group), or null
  function lap(stops, colour, free, upto) {
    var out = [], log = [];
    var last = (upto == null) ? stops.length - 1 : upto;
    for (var i = 0; i < stops.length; i++) {
      var q = stops[i].map(function (g) { return [g[0], g[1]]; });
      if (i > last) { out.push(q); continue; }
      var boarded = 0, leftBehind = 0, blocked = null;
      while (q.length) {
        var front = q[0];
        if (front[0] !== colour) { blocked = front[0]; break; }
        if (free <= 0) { leftBehind = front[1]; break; }
        var take = Math.min(front[1], free);
        free -= take; boarded += take; front[1] -= take;
        if (front[1] === 0) q.shift();
        else { leftBehind = front[1]; break; } // bus is full while more of the same colour wait
      }
      log.push({ stop: i, boarded: boarded, leftBehind: leftBehind, blocked: blocked });
      out.push(q);
    }
    return { stops: out, log: log, free: free };
  }

  // For the screen animation: how the stop lines look after the bus has finished with stop `upto`.
  function previewLap(stopsBefore, bus, upto) {
    return lap(stopsBefore, bus.c, bus.cap - bus.load, upto);
  }

  /* ---------- run state ---------- */

  var store = { run: null, save: null };

  function blankSave() {
    return { v: 1, sound: true, active: null, stars: {}, best: {}, lastLevel: null };
  }

  function makeRun(level) {
    return {
      levelId: level.id,
      stops: level.stops.map(function (line) { return line.map(function (g) { return [g[0], g[1]]; }); }),
      lane: level.buses.map(function (b) { return { c: b[0], cap: b[1], load: 0 }; }),
      bays: new Array(level.bays).fill(null),
      moves: 0,
      status: "playing",
      prev: null
    };
  }

  function snapshot(run) {
    return { stops: clone(run.stops), lane: clone(run.lane), bays: clone(run.bays), moves: run.moves, status: run.status };
  }

  function restore(run, snap) {
    run.stops = clone(snap.stops);
    run.lane = clone(snap.lane);
    run.bays = clone(snap.bays);
    run.moves = snap.moves;
    run.status = snap.status;
  }

  function isValidBus(b) {
    return !!b && isColour(b.c) && isInt(b.cap) && b.cap >= 1 && b.cap <= 6 && isInt(b.load) && b.load >= 0 && b.load < b.cap;
  }

  function isValidShapes(stops, lane, bays, level) {
    if (!Array.isArray(stops) || stops.length !== level.stops.length) return false;
    for (var i = 0; i < stops.length; i++) {
      var line = stops[i];
      if (!Array.isArray(line) || line.length > 6) return false;
      for (var j = 0; j < line.length; j++) {
        var g = line[j];
        if (!Array.isArray(g) || !isColour(g[0]) || !isInt(g[1]) || g[1] < 1 || g[1] > 9) return false;
      }
    }
    if (!Array.isArray(lane) || lane.length > level.buses.length) return false;
    for (var k = 0; k < lane.length; k++) if (!isValidBus(lane[k])) return false;
    if (!Array.isArray(bays) || bays.length !== level.bays) return false;
    for (var m = 0; m < bays.length; m++) if (bays[m] !== null && !isValidBus(bays[m])) return false;
    return true;
  }

  function isValidRun(run, allowLost) {
    if (!run || typeof run !== "object") return false;
    var level = findLevel(run.levelId);
    if (!level) return false;
    if (!isValidShapes(run.stops, run.lane, run.bays, level)) return false;
    if (!isInt(run.moves) || run.moves < 0 || run.moves > level.budget) return false;
    if (run.status !== "playing" && !(allowLost && run.status === "lost")) return false;
    if (run.prev !== null && run.prev !== undefined) {
      var p = run.prev;
      if (typeof p !== "object") return false;
      if (!isValidShapes(p.stops, p.lane, p.bays, level)) return false;
      if (!isInt(p.moves) || p.moves < 0 || p.moves > level.budget) return false;
      if (p.status !== "playing") return false;
    }
    return true;
  }

  function starsFor(run, level) {
    if (run.status !== "won") return 0;
    if (run.moves <= level.par) return 3;
    if (run.moves <= level.two) return 2;
    return 1;
  }

  /* ---------- save data ---------- */

  function readSave() {
    var s = blankSave();
    try {
      var raw = root.localStorage ? root.localStorage.getItem(SAVE_KEY) : null;
      if (!raw) return s;
      var d = JSON.parse(raw);
      if (!d || typeof d !== "object") return s;
      if (typeof d.sound === "boolean") s.sound = d.sound;
      if (d.stars && typeof d.stars === "object") {
        LEVELS.forEach(function (lv) {
          var st = +d.stars[lv.id];
          if (isInt(st) && st >= 1 && st <= 3) s.stars[lv.id] = st;
        });
      }
      if (d.best && typeof d.best === "object") {
        LEVELS.forEach(function (lv) {
          var b = +d.best[lv.id];
          if (isInt(b) && b >= 0 && b <= lv.budget) s.best[lv.id] = b;
        });
      }
      if (isInt(d.lastLevel) && findLevel(d.lastLevel)) s.lastLevel = d.lastLevel;
      if (d.active && isValidRun(d.active, true)) s.active = clone(d.active);
      return s;
    } catch (e) { return blankSave(); }
  }

  function writeSave() {
    try {
      if (root.localStorage) root.localStorage.setItem(SAVE_KEY, JSON.stringify(store.save));
    } catch (e) { /* private mode or full: the game still plays */ }
  }

  function load() {
    store.save = readSave();
    store.run = store.save.active ? clone(store.save.active) : null;
    return store.save;
  }

  function persistActive() {
    if (!store.save) store.save = blankSave();
    if (store.run) {
      var copy = clone(store.run);
      if (copy.status === "won") copy = null; // a finished level is not resumed
      store.save.active = copy;
      store.save.lastLevel = store.run.levelId;
    } else store.save.active = null;
    writeSave();
  }

  /* ---------- play actions ---------- */

  function start(levelId) {
    var level = findLevel(levelId);
    if (!level) return null;
    if (!store.save) load();
    store.run = makeRun(level);
    store.save.active = clone(store.run);
    store.save.lastLevel = level.id;
    writeSave();
    return store.run;
  }

  function active() { return store.run; }

  // Send the front bus around the loop. Returns a result object for the screen:
  // { ok, idle, bus, log, before, boarded, leftBehind, departed, won, lost, stars }
  // Every send costs one move. An idle send (nobody boarded) only uses the move; the state is otherwise the same.
  function sendFront() {
    var run = store.run;
    if (!run) return { ok: false, why: "no-run" };
    var level = findLevel(run.levelId);
    if (!level) return { ok: false, why: "no-level" };
    if (run.status !== "playing") return { ok: false, why: "over" };
    if (!run.lane.length) return { ok: false, why: "no-bus" };

    var bus = run.lane[0];
    var before = snapshot(run);
    var res = lap(run.stops, bus.c, bus.cap - bus.load, null);
    var boarded = 0, leftBehind = 0;
    res.log.forEach(function (l) { boarded += l.boarded; leftBehind += l.leftBehind; });

    var result = {
      ok: true, idle: boarded === 0, bus: clone(bus), colour: bus.c, log: res.log, before: before,
      boarded: boarded, leftBehind: leftBehind, departed: false, won: false, lost: false, stars: 0,
      movesLeft: level.budget - run.moves
    };
    run.prev = before;
    run.stops = res.stops;
    bus.load += boarded;
    run.moves += 1;
    result.movesLeft = level.budget - run.moves;
    result.departed = bus.load >= bus.cap;
    if (result.departed) run.lane.shift();

    var allGone = run.lane.length === 0 && run.bays.every(function (b) { return b === null; });
    if (allGone) {
      run.status = "won";
      result.won = true;
      result.stars = starsFor(run, level);
      run.prev = null;
      if (!store.save) store.save = blankSave();
      var old = store.save.stars[level.id] || 0;
      result.newStar = result.stars > old;
      if (result.stars > old) store.save.stars[level.id] = result.stars;
      if (store.save.best[level.id] == null || run.moves < store.save.best[level.id]) {
        store.save.best[level.id] = run.moves;
        result.newBest = true;
      }
      store.save.active = null;
      store.save.lastLevel = level.id;
      writeSave();
    } else if (run.moves >= level.budget) {
      run.status = "lost";
      result.lost = true;
      persistActive();
    } else {
      persistActive();
    }
    return result;
  }

  // Park the front bus in a free bay. Free: no move is spent.
  function park(bayIndex) {
    var run = store.run;
    if (!run || run.status !== "playing") return { ok: false, why: "over" };
    if (!isInt(bayIndex) || bayIndex < 0 || bayIndex >= run.bays.length) return { ok: false, why: "bay" };
    if (!run.lane.length) return { ok: false, why: "no-bus" };
    if (run.bays[bayIndex]) return { ok: false, why: "full" };
    var before = snapshot(run);
    run.bays[bayIndex] = run.lane.shift();
    run.prev = before;
    persistActive();
    return { ok: true, bus: clone(run.bays[bayIndex]), bay: bayIndex };
  }

  // Bring a parked bus back to the front of the lane. Free: no move is spent.
  function bringBack(bayIndex) {
    var run = store.run;
    if (!run || run.status !== "playing") return { ok: false, why: "over" };
    if (!isInt(bayIndex) || bayIndex < 0 || bayIndex >= run.bays.length) return { ok: false, why: "bay" };
    if (!run.bays[bayIndex]) return { ok: false, why: "empty" };
    var before = snapshot(run);
    run.lane.unshift(run.bays[bayIndex]);
    run.bays[bayIndex] = null;
    run.prev = before;
    persistActive();
    return { ok: true, bus: clone(run.lane[0]), bay: bayIndex };
  }

  // One-step undo: go back to the state before the last action (send, park or bring back).
  function undo() {
    var run = store.run;
    if (!run || !run.prev) return false;
    if (run.status === "won") return false;
    restore(run, run.prev);
    run.prev = null;
    persistActive();
    return true;
  }

  function canUndo() {
    var run = store.run;
    return !!(run && run.prev && run.status !== "won");
  }

  function restart() {
    var run = store.run;
    if (!run) return null;
    return start(run.levelId);
  }

  /* ---------- helpers for the screen ---------- */

  function busesLeft(run) {
    var n = run.lane.length;
    run.bays.forEach(function (b) { if (b) n++; });
    return n;
  }

  // Passengers still waiting at stops, as { colour: count } and a total. Also counts how many of each colour are needed.
  function waiting(run) {
    var by = {}, total = 0;
    run.stops.forEach(function (line) {
      line.forEach(function (g) { by[g[0]] = (by[g[0]] || 0) + g[1]; total += g[1]; });
    });
    return { by: by, total: total };
  }

  // Does any bus (lane or bay) still have this colour?
  function hasBusOfColour(run, c) {
    if (run.lane.some(function (b) { return b.c === c; })) return true;
    return run.bays.some(function (b) { return b && b.c === c; });
  }

  // Count of stops whose front group has the same colour as `colour` and can board (bus has a free seat).
  function stopsFitting(run, colour) {
    var n = 0;
    run.stops.forEach(function (line) { if (line.length && line[0][0] === colour) n++; });
    return n;
  }

  function starsOf(id) { return (store.save && store.save.stars[id]) || 0; }
  function bestOf(id) { return store.save && store.save.best[id] != null ? store.save.best[id] : null; }

  function progress() {
    var cleared = 0, stars = 0, next = null;
    LEVELS.forEach(function (lv) {
      var st = (store.save && store.save.stars[lv.id]) || 0;
      if (st > 0) cleared++;
      stars += st;
      if (st === 0 && next === null) next = lv.id;
    });
    return { cleared: cleared, stars: stars, maxStars: LEVELS.length * 3, total: LEVELS.length, next: next };
  }

  function soundOn() { return !store.save || store.save.sound !== false; }
  function setSound(on) {
    if (!store.save) load();
    store.save.sound = !!on;
    writeSave();
  }

  root.BusStationJamCore = {
    SAVE_KEY: SAVE_KEY,
    levels: function () { return LEVELS; },
    level: findLevel,
    levelNumber: function (id) { return levelIndex(id) + 1; },
    colours: function () { return COLOURS; },
    colour: colourOf,
    load: load,
    start: start,
    active: active,
    sendFront: sendFront,
    park: park,
    bringBack: bringBack,
    undo: undo,
    canUndo: canUndo,
    restart: restart,
    previewLap: previewLap,
    busesLeft: busesLeft,
    waiting: waiting,
    hasBusOfColour: hasBusOfColour,
    stopsFitting: stopsFitting,
    starsOf: starsOf,
    bestOf: bestOf,
    progress: progress,
    soundOn: soundOn,
    setSound: setSound
  };
})(typeof window !== "undefined" ? window : globalThis);
