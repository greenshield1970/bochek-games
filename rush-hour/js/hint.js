/* Rush Hour Loop - browser hint solver. Uses the same rules module as the game and the Node solver.
 * Same search: focused depth-first search with a failed-state memo, full fallback.
 * No network, no randomness. Returns the next recommended vehicle from the current state.
 */
(function (root) {
  'use strict';
  var RHL = root.RHL = root.RHL || {};
  var rules = RHL.rules;

  function blockersOf(ctx, st, id, occ) {
    var m = rules.movable(ctx, st, id, occ);
    var out = { blockers: [], ringwait: false, frozen: false, locked: false };
    if (m.reason === 'blocked') out.blockers = m.blockers.slice();
    else if (m.reason === 'ringwait') out.ringwait = true;
    else if (m.reason === 'frozen') out.frozen = true;
    else if (m.reason === 'locked') out.locked = true;
    return out;
  }
  function frontClosure(ctx, st, occ) {
    var front = st.belt[0].color, need = {}, queue = [], i;
    for (i = 0; i < st.order.length; i++) { var id = st.order[i]; if (st.v[id].s === 'lot' && ctx.veh[id].color === front) { need[id] = 1; queue.push(id); } }
    var guard = 0;
    while (queue.length && guard++ < 400) {
      var cur = queue.shift(), veh = ctx.veh[cur], info = blockersOf(ctx, st, cur, occ);
      var add = function (x) { if (x && x !== '#island' && st.v[x] && st.v[x].s === 'lot' && !need[x]) { need[x] = 1; queue.push(x); } };
      info.blockers.forEach(add);
      if (info.frozen) for (i = 0; i < st.order.length; i++) { var oid = st.order[i]; if (oid !== cur && st.v[oid].s === 'lot' && ctx.veh[oid].color === veh.color && !ctx.veh[oid].frozen) add(oid); }
      if (info.locked && veh.locked_by && st.v[veh.locked_by].s !== 'out') add(veh.locked_by);
      if (info.ringwait) for (i = 0; i < st.order.length; i++) { var o2 = st.order[i]; if (st.v[o2].s === 'lot' && !ctx.veh[o2].ring) add(o2); }
    }
    return need;
  }

  function search(ctx, st0, limit) {
    var failed = {}, nodes = 0, aborted = false;
    function children(st, focused) {
      var occ = rules.occupancy(ctx, st), legal = rules.legalMoves(ctx, st), ids = legal, i;
      if (focused && st.belt.length) {
        var front = st.belt[0].color;
        var fm = legal.filter(function (id) { return ctx.veh[id].color === front; });
        if (fm.length) ids = fm;
        else { var need = frontClosure(ctx, st, occ); ids = legal.filter(function (id) { return need[id]; }); }
      }
      var kids = [];
      for (i = 0; i < ids.length; i++) {
        var id = ids[i], r = rules.applyMove(ctx, st, id);
        if (!r.ok) continue;
        nodes++;
        if (nodes > limit) { aborted = true; return null; }
        var score = 0;
        if (rules.isWin(ctx, r.state)) score = 100;
        else if (rules.isDead(ctx, r.state)) score = -50;
        else {
          if (r.events.departed.length) score += 6;
          if (r.events.seated.length) score += 3;
          if (r.events.flipped && r.events.flipped.length) score += 1;
        }
        kids.push({ id: id, ns: r.state, score: score });
      }
      kids.sort(function (a, b) { return b.score - a.score; });
      return kids;
    }
    function rec(st) {
      if (aborted) return null;
      if (rules.isWin(ctx, st)) return [];
      if (rules.isDead(ctx, st)) return null;
      var key = rules.stateKey(st);
      if (failed[key]) return null;
      var kids = children(st, true);
      if (kids === null) return null;
      for (var i = 0; i < kids.length; i++) {
        var k = kids[i];
        if (rules.isWin(ctx, k.ns)) return [k.id];
        var rest = rec(k.ns);
        if (rest) return [k.id].concat(rest);
        if (aborted) return null;
      }
      failed[key] = 1;
      return null;
    }
    var sol = rec(st0);
    return { solution: sol, nodes: nodes, aborted: aborted };
  }

  function solveFrom(ctx, st, opts) {
    opts = opts || {};
    var limit = opts.limit || 200000;
    if (rules.isWin(ctx, st)) return { solvable: true, par: 0, solution: [], nodes: 0, aborted: false };
    var remaining = 0;
    for (var i = 0; i < st.order.length; i++) if (st.v[st.order[i]].s === 'lot') remaining++;
    var res = search(ctx, st, limit);
    if (!res.solution && res.aborted) {
      // One more try with a higher budget for big Expert boards.
      var res2 = search(ctx, st, limit * 3);
      if (res2.solution) res = res2; else res.aborted = true;
    }
    return { solvable: !!res.solution, par: res.solution ? remaining : null, solution: res.solution || null, nodes: res.nodes, aborted: !!res.aborted && !res.solution };
  }

  RHL.solver = { solveFrom: solveFrom };
})(typeof self !== 'undefined' ? self : this);
