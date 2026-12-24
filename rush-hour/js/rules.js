/* Rush Hour Loop - deterministic rules module.
 * This exact file is shipped to the browser and imported by the Node solver.
 * No randomness, no timers, no hidden state.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.RHL = root.RHL || {}; root.RHL.rules = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERSION = '1.0.0';

  var DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  var DIR_LIST = ['N', 'E', 'S', 'W'];

  // Vehicle types. Length along the facing axis is always capacity / 2 cells.
  var TYPES = {
    car: { cap: 2, len: 1, label: 'Car' },
    van: { cap: 4, len: 2, label: 'Van' },
    bus: { cap: 6, len: 3, label: 'Bus' },
    dbl: { cap: 10, len: 4, label: 'Double bus' }
  };

  // One table for color, pattern and icon. Color is never the only signal.
  var COLORS = {
    red: { name: 'Red', pattern: 'stripes', icon: 'bar', hex: '#e5473c', dark: '#a52a24', light: '#ff8a7d' },
    blue: { name: 'Blue', pattern: 'dots', icon: 'circle', hex: '#2f7fe0', dark: '#1b4f96', light: '#8cc0ff' },
    yellow: { name: 'Yellow', pattern: 'stars', icon: 'star', hex: '#f2c230', dark: '#a47c0c', light: '#ffe78a' },
    green: { name: 'Green', pattern: 'diag', icon: 'leaf', hex: '#3aa655', dark: '#1f6b36', light: '#8fe0a3' },
    teal: { name: 'Teal', pattern: 'waves', icon: 'wave', hex: '#1fae9f', dark: '#0e6b62', light: '#86e8dd' },
    purple: { name: 'Purple', pattern: 'zigzag', icon: 'bolt', hex: '#8a55d6', dark: '#54319a', light: '#c9a9f5' },
    pink: { name: 'Pink', pattern: 'hearts', icon: 'heart', hex: '#ef6fa8', dark: '#a63b70', light: '#ffb8d5' },
    white: { name: 'White', pattern: 'plain', icon: 'square', hex: '#f3efe4', dark: '#6b6656', light: '#ffffff' },
    orange: { name: 'Orange', pattern: 'cross', icon: 'plus', hex: '#f08a2c', dark: '#a45412', light: '#ffc28a' },
    brown: { name: 'Brown', pattern: 'vstripes', icon: 'tree', hex: '#9a6a3f', dark: '#5f3d1f', light: '#d3a97b' }
  };
  var COLOR_LIST = ['red', 'blue', 'yellow', 'green', 'teal', 'purple', 'pink', 'white', 'orange', 'brown'];

  var MECHANICS = ['oneway', 'dbl', 'keys', 'frozen', 'mystery', 'multi', 'roundabout'];

  function capOf(veh) { return TYPES[veh.type].cap; }
  function lenOf(veh) { return TYPES[veh.type].len; }

  // ---------- Prepared context ----------

  function prepare(level) {
    var cols = level.grid[0], rows = level.grid[1];
    var ctx = {
      level: level, cols: cols, rows: rows, cells: cols * rows,
      veh: {}, order: [], lanes: {}, blocked: {}, ring: null, stop2: level.stop2 || 0
    };
    for (var i = 0; i < level.vehicles.length; i++) {
      var v = level.vehicles[i];
      ctx.veh[v.id] = v;
      ctx.order.push(v.id);
    }
    (level.lanes || []).forEach(function (ln) {
      ln.cells.forEach(function (c) { ctx.lanes[c[1] * cols + c[0]] = ln.dir; });
    });
    (level.blocked || []).forEach(function (c) { ctx.blocked[c[1] * cols + c[0]] = 1; });
    if (level.roundabout) {
      var r = level.roundabout;
      ctx.ring = {
        cells: r.ring, keys: r.ring.map(function (c) { return c[1] * cols + c[0]; }),
        exits: r.exits, len: r.ring.length
      };
    }
    return ctx;
  }

  function cellKey(ctx, c, r) { return r * ctx.cols + c; }

  // Cells occupied by a vehicle at the start of a level (static footprint).
  function footprint(ctx, veh, ringCell) {
    if (veh.ring) return [ringCell || veh.cell];
    var len = lenOf(veh), d = DIRS[veh.facing], out = [];
    for (var i = 0; i < len; i++) out.push([veh.cell[0] + d[0] * i, veh.cell[1] + d[1] * i]);
    return out;
  }

  // Direction a vehicle leaves the lot along. One-way lanes override the roof arrow.
  function exitDirOf(ctx, veh) {
    if (veh.ring) return veh.facing;
    var fp = footprint(ctx, veh);
    for (var i = 0; i < fp.length; i++) {
      var d = ctx.lanes[cellKey(ctx, fp[i][0], fp[i][1])];
      if (d) return d;
    }
    return veh.facing;
  }

  function ringCellOf(ctx, veh, st) {
    var len = ctx.ring.len;
    var idx = ((veh.ringPos + st.shift) % len + len) % len;
    return ctx.ring.cells[idx];
  }

  // Map of occupied cell key -> vehicle id for every vehicle still in the lot / ring.
  function occupancy(ctx, st) {
    var occ = {};
    for (var i = 0; i < ctx.order.length; i++) {
      var id = ctx.order[i], v = st.v[id];
      if (v.s !== 'lot') continue;
      var veh = ctx.veh[id];
      var fp = veh.ring ? [ringCellOf(ctx, veh, st)] : footprint(ctx, veh);
      for (var j = 0; j < fp.length; j++) occ[cellKey(ctx, fp[j][0], fp[j][1])] = id;
    }
    return occ;
  }

  // ---------- State ----------

  function initState(ctx, extraSlots) {
    var st = { v: {}, order: ctx.order.slice(), belt: [], shift: 0, slots: [] };
    var nSlots = ctx.level.slots + (extraSlots || 0);
    for (var s = 0; s < nSlots; s++) st.slots.push(null);
    for (var i = 0; i < ctx.order.length; i++) {
      var id = ctx.order[i], veh = ctx.veh[id];
      st.v[id] = { s: 'lot', load: 0, phase: 1, thaw: veh.frozen ? 0 : 2 };
    }
    for (var g = 0; g < ctx.level.belt.length; g++) {
      var b = ctx.level.belt[g];
      st.belt.push({ color: b.color, count: b.count, mystery: !!b.mystery });
    }
    return st;
  }

  function cloneState(st) {
    var nv = {};
    for (var i = 0; i < st.order.length; i++) {
      var id = st.order[i], v = st.v[id];
      nv[id] = { s: v.s, load: v.load, phase: v.phase, thaw: v.thaw };
    }
    var belt = [];
    for (var g = 0; g < st.belt.length; g++) {
      var b = st.belt[g];
      belt.push({ color: b.color, count: b.count, mystery: b.mystery });
    }
    return { v: nv, order: st.order, belt: belt, shift: st.shift, slots: st.slots.slice() };
  }

  // Compact, unique state key. Mystery flags do not change rules, so they are left out.
  function stateKey(st) {
    var s = String(st.shift) + '|';
    for (var i = 0; i < st.order.length; i++) {
      var id = st.order[i], v = st.v[id];
      if (v.s === 'out') s += 'O';
      else if (v.s === 'lot') s += (v.thaw < 2 ? 'F' + v.thaw : 'L');
      else {
        var slot = -1;
        for (var k = 0; k < st.slots.length; k++) if (st.slots[k] === id) { slot = k; break; }
        s += 'Z' + slot + '.' + v.load + '.' + v.phase;
      }
      s += ',';
    }
    s += '|';
    for (var g = 0; g < st.belt.length; g++) s += st.belt[g].color + st.belt[g].count + ';';
    return s;
  }

  // ---------- Queries ----------

  function lowestFreeSlot(st) {
    for (var i = 0; i < st.slots.length; i++) if (st.slots[i] === null) return i;
    return -1;
  }

  function isWin(ctx, st) {
    for (var i = 0; i < st.order.length; i++) if (st.v[st.order[i]].s !== 'out') return false;
    return true;
  }

  function remainingPassengers(st) {
    var n = 0;
    for (var i = 0; i < st.belt.length; i++) n += st.belt[i].count;
    return n;
  }

  // Color of the passenger at offset k (0 = belt front), or null.
  function passengerColorAt(st, k) {
    var acc = 0;
    for (var i = 0; i < st.belt.length; i++) {
      if (k < acc + st.belt[i].count) return st.belt[i].color;
      acc += st.belt[i].count;
    }
    return null;
  }

  function removedByColor(ctx, st) {
    var rem = {};
    for (var i = 0; i < st.belt.length; i++) rem[st.belt[i].color] = (rem[st.belt[i].color] || 0) + st.belt[i].count;
    return rem;
  }

  /* Can vehicle id move now?
   * Returns { ok, reason, dir, blockers, slot }.
   * reason: 'ok' | 'zone' | 'out' | 'frozen' | 'locked' | 'ringwait' | 'blocked' | 'nofree'
   */
  function movable(ctx, st, id, occ) {
    var veh = ctx.veh[id], v = st.v[id];
    if (v.s === 'out') return { ok: false, reason: 'out', blockers: [] };
    if (v.s === 'zone') return { ok: false, reason: 'zone', blockers: [] };
    if (v.thaw < 2) return { ok: false, reason: 'frozen', blockers: [] };
    if (veh.locked_by && st.v[veh.locked_by].s !== 'out') return { ok: false, reason: 'locked', key: veh.locked_by, blockers: [veh.locked_by] };
    var slot = lowestFreeSlot(st);
    if (slot < 0) return { ok: false, reason: 'nofree', blockers: [] };
    if (!occ) occ = occupancy(ctx, st);
    var dir = exitDirOf(ctx, veh), d = DIRS[dir], fp;
    if (veh.ring) {
      var len = ctx.ring.len;
      var idx = ((veh.ringPos + st.shift) % len + len) % len;
      if (ctx.ring.exits[idx] !== veh.facing) return { ok: false, reason: 'ringwait', blockers: [] };
      fp = [ctx.ring.cells[idx]];
    } else {
      fp = footprint(ctx, veh);
    }
    var front = fp[fp.length - 1];
    var c = front[0] + d[0], r = front[1] + d[1];
    var blockers = [];
    while (c >= 0 && c < ctx.cols && r >= 0 && r < ctx.rows) {
      var k = cellKey(ctx, c, r);
      var other = occ[k];
      if (other && other !== id) {
        if (blockers.indexOf(other) < 0) blockers.push(other);
      } else if (!other && ctx.blocked[k]) {
        if (blockers.indexOf('#island') < 0) blockers.push('#island');
      }
      c += d[0]; r += d[1];
    }
    if (blockers.length) return { ok: false, reason: 'blocked', dir: dir, blockers: blockers, slot: slot };
    return { ok: true, reason: 'ok', dir: dir, blockers: [], slot: slot };
  }

  function legalMoves(ctx, st) {
    var occ = occupancy(ctx, st), out = [];
    for (var i = 0; i < st.order.length; i++) {
      var id = st.order[i];
      if (movable(ctx, st, id, occ).ok) out.push(id);
    }
    return out;
  }

  // Is this state a dead end? (post-cascade states only)
  function isDead(ctx, st) {
    if (isWin(ctx, st)) return false;
    if (!st.belt.length) return true;
    var full = true;
    for (var i = 0; i < st.slots.length; i++) if (st.slots[i] === null) { full = false; break; }
    if (full) return true;
    var rem = removedByColor(ctx, st);
    for (var s = 0; s < st.slots.length; s++) {
      var id = st.slots[s];
      if (!id) continue;
      var need = capOf(ctx.veh[id]) - st.v[id].load;
      if ((rem[ctx.veh[id].color] || 0) < need) return true;
    }
    return false;
  }

  // ---------- Boarding cascade ----------

  function removePassengerAt(st, k) {
    var acc = 0;
    for (var i = 0; i < st.belt.length; i++) {
      var g = st.belt[i];
      if (k < acc + g.count) {
        g.count -= 1;
        if (g.count <= 0) st.belt.splice(i, 1);
        return g.color;
      }
      acc += g.count;
    }
    return null;
  }

  function depart(ctx, st, slot) {
    var id = st.slots[slot];
    st.v[id].s = 'out';
    st.slots[slot] = null;
    return id;
  }

  /* Automatic boarding. Mutates st. Returns a log of events:
   * { seated:[{id,color,slot}], departed:[ids], flipped:[ids] } */
  function cascade(ctx, st) {
    var ev = { seated: [], departed: [], flipped: [] };
    var guard = 0, limit = 4000;
    while (guard++ < limit) {
      if (!st.belt.length) break;
      var did = false;
      // 1. Front boarding, lowest slot first.
      for (var s = 0; s < st.slots.length; s++) {
        var id = st.slots[s];
        if (!id) continue;
        var veh = ctx.veh[id], v = st.v[id];
        if (v.s !== 'zone' || v.load >= capOf(veh)) continue;
        if (veh.multi && v.phase === 2) continue;
        if (st.belt[0].color !== veh.color) continue;
        removePassengerAt(st, 0);
        v.load += 1;
        ev.seated.push({ id: id, color: veh.color, slot: s });
        if (v.load >= capOf(veh)) ev.departed.push(depart(ctx, st, s));
        did = true;
        break;
      }
      if (did) continue;
      // 2. Multi-stop vehicles that finished at the front move to their second stop.
      for (var s2 = 0; s2 < st.slots.length; s2++) {
        var id2 = st.slots[s2];
        if (!id2) continue;
        var veh2 = ctx.veh[id2], v2 = st.v[id2];
        if (veh2.multi && v2.phase === 1) {
          if (v2.load >= capOf(veh2)) { ev.departed.push(depart(ctx, st, s2)); did = true; continue; }
          v2.phase = 2; ev.flipped.push(id2);
        }
      }
      if (did) continue;
      if (!ctx.stop2) break;
      // 3. Second-stop boarding, lowest slot first.
      var col = passengerColorAt(st, ctx.stop2);
      if (!col) break;
      var did2 = false;
      for (var s3 = 0; s3 < st.slots.length; s3++) {
        var id3 = st.slots[s3];
        if (!id3) continue;
        var veh3 = ctx.veh[id3], v3 = st.v[id3];
        if (!veh3.multi || v3.phase !== 2 || v3.load >= capOf(veh3)) continue;
        if (veh3.color !== col) continue;
        removePassengerAt(st, ctx.stop2);
        v3.load += 1;
        ev.seated.push({ id: id3, color: veh3.color, slot: s3, stop2: true });
        if (v3.load >= capOf(veh3)) ev.departed.push(depart(ctx, st, s3));
        did2 = true;
        break;
      }
      if (!did2) break;
    }
    return ev;
  }

  /* Apply one move. Returns { ok:false, reason } or { ok:true, state, events }.
   * Does not mutate the input state. */
  function applyMove(ctx, st, id) {
    var m = movable(ctx, st, id);
    if (!m.ok) return { ok: false, reason: m.reason, blockers: m.blockers };
    var ns = cloneState(st);
    var veh = ctx.veh[id];
    ns.slots[m.slot] = id;
    ns.v[id].s = 'zone';
    ns.v[id].load = 0;
    ns.v[id].phase = 1;
    // Thaw frozen vehicles of the same color (one step per other same-color move).
    for (var i = 0; i < ns.order.length; i++) {
      var oid = ns.order[i];
      if (oid === id) continue;
      var ov = ns.v[oid], oveh = ctx.veh[oid];
      if (ov.s === 'lot' && oveh.frozen && oveh.color === veh.color && ov.thaw < 2) ov.thaw += 1;
    }
    // Roundabout: every move made elsewhere rotates the ring one cell.
    if (ctx.ring && !veh.ring) ns.shift = (ns.shift + 1) % ctx.ring.len;
    var events = cascade(ctx, ns);
    events.moved = id;
    events.fromDir = m.dir;
    events.slot = m.slot;
    return { ok: true, state: ns, events: events };
  }

  // Stuck: every slot is full and no one can board. Checked on a post-cascade state.
  function isStuck(ctx, st) {
    if (isWin(ctx, st)) return false;
    for (var i = 0; i < st.slots.length; i++) if (st.slots[i] === null) return false;
    return st.belt.length > 0;
  }

  // ---------- Helper (booster) actions. Never used by the solver. ----------

  // Rotate the belt so the next color group (a different color from the current front) reaches the front.
  function applyBeltShuffle(ctx, st) {
    if (st.belt.length < 2) return null;
    var front = st.belt[0].color, cut = -1;
    for (var i = 1; i < st.belt.length; i++) {
      if (st.belt[i].color !== front) { cut = i; break; }
    }
    if (cut < 0) return null;
    var ns = cloneState(st);
    ns.belt = ns.belt.slice(cut).concat(ns.belt.slice(0, cut));
    var events = cascade(ctx, ns);
    events.boost = 'shuffle';
    return { state: ns, events: events };
  }

  // Swap the first two passengers on the belt (the front passenger with the next one).
  function applyPassengerSwap(ctx, st) {
    if (remainingPassengers(st) < 2) return null;
    var ns = cloneState(st);
    var head = [];
    while (head.length < 2 && ns.belt.length) {
      head.push({ color: ns.belt[0].color, count: 1, mystery: ns.belt[0].mystery });
      ns.belt[0].count -= 1;
      if (ns.belt[0].count <= 0) ns.belt.shift();
    }
    head.reverse();
    // Merge head into the front of the belt.
    for (var i = head.length - 1; i >= 0; i--) ns.belt.unshift(head[i]);
    var merged = [];
    for (var j = 0; j < ns.belt.length; j++) {
      var g = ns.belt[j];
      if (merged.length && merged[merged.length - 1].color === g.color && !g.mystery) merged[merged.length - 1].count += g.count;
      else merged.push(g);
    }
    ns.belt = merged;
    var events = cascade(ctx, ns);
    events.boost = 'swap';
    return { state: ns, events: events };
  }

  // Add one extra slot to an existing state (Extra Slot Token).
  function addExtraSlot(st) {
    var ns = cloneState(st);
    ns.slots.push(null);
    return ns;
  }

  // ---------- Invariants ----------

  function validateLevel(level) {
    var errors = [];
    function err(m) { errors.push(m); }
    if (!level || typeof level !== 'object') return { ok: false, errors: ['level is not an object'] };
    if (!Array.isArray(level.grid) || level.grid.length !== 2) { err('grid must be [cols, rows]'); return { ok: false, errors: errors }; }
    var cols = level.grid[0], rows = level.grid[1];
    if (!(cols >= 4 && cols <= 9 && rows >= 3 && rows <= 10)) err('grid size out of range: ' + cols + 'x' + rows);
    if (!(Number.isInteger(level.slots) && level.slots >= 3 && level.slots <= 6)) err('slots must be 3..6');
    if (!Array.isArray(level.vehicles) || level.vehicles.length < 1) { err('no vehicles'); return { ok: false, errors: errors }; }
    var ids = {}, colorCap = {}, used = {};
    for (var i = 0; i < level.vehicles.length; i++) {
      var v = level.vehicles[i];
      if (!v.id || ids[v.id]) err('bad or duplicate vehicle id: ' + v.id);
      ids[v.id] = v;
      if (!TYPES[v.type]) err('unknown type: ' + v.type);
      if (!COLORS[v.color]) err('unknown color: ' + v.color);
      if (DIR_LIST.indexOf(v.facing) < 0) err('bad facing: ' + v.id);
      if (!Array.isArray(v.cell) || v.cell.length !== 2) { err('bad cell: ' + v.id); continue; }
      if (!TYPES[v.type] || !COLORS[v.color]) continue;
      colorCap[v.color] = (colorCap[v.color] || 0) + TYPES[v.type].cap;
      if (v.ring) {
        if (!level.roundabout) err('ring vehicle without roundabout: ' + v.id);
        else {
          if (!(Number.isInteger(v.ringPos) && v.ringPos >= 0 && v.ringPos < level.roundabout.ring.length)) err('bad ringPos: ' + v.id);
          else if (v.cell[0] !== level.roundabout.ring[v.ringPos][0] || v.cell[1] !== level.roundabout.ring[v.ringPos][1]) err('ring vehicle cell does not match ringPos: ' + v.id);
          if (v.type !== 'car' && v.type !== 'van') err('ring vehicles must be car or van: ' + v.id);
        }
      } else {
        var len = TYPES[v.type].len, d = DIRS[v.facing];
        for (var l = 0; l < len; l++) {
          var c = v.cell[0] + d[0] * l, r = v.cell[1] + d[1] * l;
          if (c < 0 || c >= cols || r < 0 || r >= rows) { err('vehicle out of bounds: ' + v.id); break; }
          var k = r * cols + c;
          if (used[k]) err('vehicles overlap at cell ' + c + ',' + r + ': ' + used[k] + ' and ' + v.id);
          used[k] = v.id;
        }
      }
    }
    if (level.roundabout) {
      var rb = level.roundabout;
      if (!Array.isArray(rb.ring) || rb.ring.length !== 8) err('roundabout ring must have 8 cells');
      else {
        if (!Array.isArray(rb.exits) || rb.exits.length !== 8) err('roundabout exits must have 8 entries');
        var seenRing = {};
        rb.ring.forEach(function (c) {
          if (c[0] < 0 || c[0] >= cols || c[1] < 0 || c[1] >= rows) err('ring cell out of bounds');
          var k = c[1] * cols + c[0];
          if (seenRing[k]) err('duplicate ring cell'); seenRing[k] = 1;
          if (used[k]) err('lot vehicle on ring cell: ' + used[k]);
        });
        rb.ring.forEach(function (c) {
          var k = c[1] * cols + c[0];
          (level.blocked || []).forEach(function (b) { if (b[0] === c[0] && b[1] === c[1]) err('blocked cell on ring'); });
        });
      }
    }
    (level.blocked || []).forEach(function (c) {
      var k = c[1] * cols + c[0];
      if (used[k]) err('vehicle on blocked cell: ' + used[k]);
    });
    // Lanes: contiguous, in bounds, straight, and lane vehicles must face the lane direction.
    (level.lanes || []).forEach(function (ln, li) {
      if (DIR_LIST.indexOf(ln.dir) < 0) err('bad lane dir');
      if (!Array.isArray(ln.cells) || !ln.cells.length) err('empty lane');
      ln.cells.forEach(function (c) {
        if (c[0] < 0 || c[0] >= cols || c[1] < 0 || c[1] >= rows) err('lane cell out of bounds');
        var k = c[1] * cols + c[0];
        if (level.roundabout && level.roundabout.ring.some(function (rc) { return rc[0] === c[0] && rc[1] === c[1]; })) err('lane on ring cell');
        if ((level.blocked || []).some(function (b) { return b[0] === c[0] && b[1] === c[1]; })) err('lane on blocked cell');
        var d = DIRS[ln.dir];
        var next = [c[0] + d[0], c[1] + d[1]];
        if (next[0] >= 0 && next[0] < cols && next[1] >= 0 && next[1] < rows && !ln.cells.some(function (x) { return x[0] === next[0] && x[1] === next[1]; })) {
          // lane must end at the lot edge or at a cell blocked for lane use
          var atEdge = next[0] === -1 || next[0] === cols || next[1] === -1 || next[1] === rows;
          if (!atEdge) err('lane ' + li + ' is not straight to an edge');
        }
      });
    });
    // Belt totals
    var colorBelt = {};
    if (!Array.isArray(level.belt) || !level.belt.length) err('empty belt');
    else (level.belt || []).forEach(function (g) {
      if (!COLORS[g.color]) err('unknown belt color: ' + g.color);
      if (!(Number.isInteger(g.count) && g.count > 0)) err('bad belt count');
      colorBelt[g.color] = (colorBelt[g.color] || 0) + g.count;
      if (g.count > TYPES.dbl.cap * 2) err('belt group too large');
    });
    COLOR_LIST.forEach(function (c) {
      if ((colorCap[c] || 0) !== (colorBelt[c] || 0)) err('color ' + c + ': capacity ' + (colorCap[c] || 0) + ' != belt ' + (colorBelt[c] || 0));
    });
    if ((level.stop2 || 0) > 0) {
      var total = 0;
      (level.belt || []).forEach(function (g) { total += g.count; });
      if (level.stop2 >= total) err('stop2 beyond belt');
    }
    // Vehicle references and mechanics
    level.vehicles.forEach(function (v) {
      if (v.locked_by) {
        if (!ids[v.locked_by]) err('locked_by points to missing vehicle: ' + v.locked_by);
        else if (v.locked_by === v.id) err('vehicle locks itself: ' + v.id);
        else if (ids[v.locked_by].locked_by) {
          // chains are allowed; cycles are caught by the solver
        }
      }
      if (v.frozen) {
        var siblings = level.vehicles.filter(function (w) { return w.id !== v.id && w.color === v.color && !w.ring && !w.frozen; }).length;
        if (siblings < 2) err('frozen vehicle ' + v.id + ' needs two other same-color vehicles');
      }
      if (v.multi && !(v.type === 'bus' || v.type === 'dbl')) err('multi-stop vehicle must be a bus: ' + v.id);
    });
    if (level.mechanics && level.mechanics.indexOf('multi') >= 0 && !(level.stop2 > 0)) err('multi mechanic needs stop2');
    if (level.mechanics && level.mechanics.indexOf('keys') >= 0 && !level.vehicles.some(function (v) { return v.locked_by; })) err('keys mechanic needs a locked vehicle');
    if (level.mechanics && level.mechanics.indexOf('frozen') >= 0 && !level.vehicles.some(function (v) { return v.frozen; })) err('frozen mechanic needs a frozen vehicle');
    if (level.mechanics && level.mechanics.indexOf('oneway') >= 0 && !(level.lanes && level.lanes.length)) err('oneway mechanic needs lanes');
    if (level.mechanics && level.mechanics.indexOf('dbl') >= 0 && !level.vehicles.some(function (v) { return v.type === 'dbl'; })) err('dbl mechanic needs a double bus');
    if (level.mechanics && level.mechanics.indexOf('roundabout') >= 0 && !(level.roundabout && level.vehicles.some(function (v) { return v.ring; }))) err('roundabout mechanic needs ring vehicles');
    if (!level.mechanics || level.mechanics.indexOf('mystery') < 0) {
      if ((level.belt || []).some(function (g) { return g.mystery; })) err('mystery group without mystery mechanic');
    } else if (!(level.belt || []).some(function (g) { return g.mystery; })) err('mystery mechanic without mystery group');
    if (errors.length) return { ok: false, errors: errors };
    var ctx = prepare(level);
    var st = initState(ctx);
    if (isWin(ctx, st)) err('level starts won');
    if (isDead(ctx, st)) err('level starts dead');
    if (!legalMoves(ctx, st).length) err('no legal first move');
    return { ok: errors.length === 0, errors: errors };
  }

  // Every vehicle must be able to be relevant: no vehicle is unreachable if a solution exists.
  return {
    VERSION: VERSION, DIRS: DIRS, DIR_LIST: DIR_LIST, TYPES: TYPES, COLORS: COLORS, COLOR_LIST: COLOR_LIST,
    MECHANICS: MECHANICS,
    capOf: capOf, lenOf: lenOf, prepare: prepare, footprint: footprint, exitDirOf: exitDirOf,
    ringCellOf: ringCellOf, occupancy: occupancy, initState: initState, cloneState: cloneState,
    stateKey: stateKey, lowestFreeSlot: lowestFreeSlot, isWin: isWin, isDead: isDead, isStuck: isStuck,
    remainingPassengers: remainingPassengers, passengerColorAt: passengerColorAt,
    movable: movable, legalMoves: legalMoves, cascade: cascade, applyMove: applyMove,
    applyBeltShuffle: applyBeltShuffle, applyPassengerSwap: applyPassengerSwap, addExtraSlot: addExtraSlot,
    validateLevel: validateLevel
  };
});
