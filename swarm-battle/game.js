/* Swarm Battle — game logic. Original code for Bochek Games. */
(function () {
  "use strict";
  const S = window.__SwarmBattle = window.__SwarmBattle || {};

  const SAVE_KEY = "swarmBattleSave_v1";
  const W = 360, H = 400;                 // logical battlefield size
  const TOP_Y = 118, BOT_Y = 282;         // the road zigzags between two rows
  const LEFT_X = 42, RIGHT_X = 318;
  const $ = function (id) { return document.getElementById(id); };
  const rnd = function (n) { return Math.floor(Math.random() * n); };
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const DEFAULT_TIP = "Drag from your tower to a target tower.";

  const C = {
    navy: "#172b45", paper: "#fffaf0", cream: "#f6ecd8", field: "#f1e3c6", road: "#fff7e6",
    you: { body: "#d95a2b", crest: "#9c3a16", flag: "#fffaf0" },
    rival: { body: "#4a6fa5", crest: "#2b4770", flag: "#fffaf0" },
    neutral: { body: "#b9bfc7", crest: "#8f97a1", flag: "#fffaf0" }
  };
  const UNIT = {
    grunt: { hp: 1, dmg: 1, r: 5.4, speed: 78, cost: 1 },
    brute: { hp: 4, dmg: 3, r: 8.6, speed: 64, cost: 3 }
  };
  S.C = C; S.UNIT = UNIT; S.clamp = clamp; S.rnd = rnd; S.W = W; S.H = H; S.DEFAULT_TIP = DEFAULT_TIP; S.$ = $;

  // ── Save ────────────────────────────────────────────────────
  S.saveData = null; S.st = null; S.bg = null; S.canvas = null; S.ctx2d = null; S.bruteOn = false;
  function loadSave() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { raw = null; }
    const s = { v: 1, streak: 0, best: 0, wins: 0, losses: 0, howSeen: false };
    if (raw && raw.v === 1) {
      s.streak = Math.max(0, Math.floor(raw.streak) || 0);
      s.wins = Math.max(0, Math.floor(raw.wins) || 0);
      s.losses = Math.max(0, Math.floor(raw.losses) || 0);
      s.best = Math.max(s.streak, Math.floor(raw.best) || 0);
      s.howSeen = !!raw.howSeen;
    }
    return s;
  }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S.saveData)); } catch (e) { /* private mode */ }
  }

  // ── Difficulty ──────────────────────────────────────────────
  // Each win raises the level: more towers, a faster rival and bigger rival swarms.
  function diffFor(streak) {
    const d = Math.min(8, Math.max(0, streak));
    return {
      d: d,
      towers: 6 + (streak >= 1 ? 1 : 0) + (streak >= 3 ? 1 : 0),   // 4, 5 or 6 neutral towers
      enemySpeed: 1 + 0.10 * d,
      enemySpawn: 0.55 * (1 + 0.10 * d),
      enemyHomeCap: Math.min(16, 10 + d),
      enemyHomeSendAt: Math.min(11, 8 + d),
      enemyTowerSendAt: Math.min(10, 7 + Math.floor(d / 2)),
      enemyStart: Math.min(13, 5 + d),
      neutral: 3 + Math.floor(d / 2)
    };
  }

  // ── Match state ─────────────────────────────────────────────

  function buildMatch() {
    const diff = diffFor(S.saveData.streak);
    const T = diff.towers;
    const towers = [];
    for (let i = 0; i < T; i++) {
      const x = LEFT_X + (RIGHT_X - LEFT_X) * (i / (T - 1));
      const y = i % 2 === 0 ? BOT_Y : TOP_Y;
      const home = i === 0 || i === T - 1;
      let owner = "neutral", units = diff.neutral;
      if (i === 0) { owner = "player"; units = 8; }
      if (i === T - 1) { owner = "enemy"; units = diff.enemyStart; }
      towers.push({ i: i, x: x, y: y, r: home ? 24 : 21, home: home, owner: owner, units: units, pulse: 0, spawnAcc: 0, flash: 0 });
    }
    S.st = {
      diff: diff, T: T, towers: towers,
      swarms: [], particles: [], floats: [],
      time: 0, paused: false, helpOpen: false, over: null,
      sel: -1, drag: null, bruteOn: S.bruteOn && S.saveData.wins >= 2,
      aiTimer: 1.5, nextId: 1, stats: { sent: 0, captured: 0 }, endTimer: 0
    };
    if (S.Draw) S.Draw.buildBg();
    S.refreshHud();
    S.refreshBruteBtn();
  }

  function capFor(t) {
    if (t.home) return t.owner === "player" ? 16 : S.st.diff.enemyHomeCap;
    return 10;
  }
  function spawnRateFor(t) {
    if (t.owner === "player") return t.home ? 0.8 : 0.72;
    if (t.owner === "enemy") return (t.home ? 0.55 : 0.5) * S.st.diff.enemySpeed;
    return 0;
  }
  function autoSendAt(t) {
    if (t.home) return 999;                 // home towers hold their units
    return t.owner === "player" ? 7 : S.st.diff.enemyTowerSendAt;
  }
  function countFor(t) {
    return t.units > 1 ? t.units - 1 : t.units;
  }
  function forwardTarget(from, owner) {
    const dir = owner === "player" ? 1 : -1;
    for (let j = from + dir; j >= 0 && j < S.st.T; j += dir) {
      if (S.st.towers[j].owner !== owner) return j;
    }
    return -1;
  }

  // ── Swarms ──────────────────────────────────────────────────
  function makeUnit(kind, owner) {
    const def = UNIT[kind];
    return {
      owner: owner, brute: kind === "brute", hp: def.hp, dmg: def.dmg, r: def.r,
      speed: def.speed * (owner === "enemy" ? S.st.diff.enemySpeed : 1) * (0.88 + Math.random() * 0.24),
      look: 0, s: 0, lat: 0, phase: 0, arrived: false, arriveAng: 0, x: 0, y: 0
    };
  }

  function makePath(fromIdx, toIdx) {
    const step = toIdx > fromIdx ? 1 : -1;
    const pts = [];
    for (let j = fromIdx; ; j += step) {
      pts.push({ x: S.st.towers[j].x, y: S.st.towers[j].y });
      if (j === toIdx) break;
    }
    const cum = [0];
    for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
    return { pts: pts, cum: cum, len: Math.max(1, cum[cum.length - 1]) };
  }

  function launch(srcIdx, toIdx, count, owner, useBrutes) {
    if (!S.st || S.st.over) return 0;
    const src = S.st.towers[srcIdx], dst = S.st.towers[toIdx];
    if (!src || !dst || srcIdx === toIdx || src.owner !== owner) return 0;
    count = Math.floor(count);
    if (count < 1 || src.units < 1) return 0;
    count = Math.min(count, src.units);
    src.units -= count;
    src.pulse = 1;

    const path = makePath(srcIdx, toIdx);
    const units = [];
    let left = count;
    if (useBrutes) {
      const nb = Math.floor(count / UNIT.brute.cost);
      for (let k = 0; k < nb; k++) units.push(makeUnit("brute", owner));
      left = count - nb * UNIT.brute.cost;
    }
    for (let k = 0; k < left; k++) units.push(makeUnit("grunt", owner));

    let hp = 0, dmg = 0;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      hp += u.hp; dmg += u.dmg;
      u.s = -rnd(15) - (u.brute ? 6 : 0);
      u.lat = (Math.random() * 2 - 1) * (u.brute ? 11 : 14);
      u.phase = Math.random() * Math.PI * 2;
      u.arriveAng = (i / units.length) * Math.PI * 2 + Math.random() * 0.5;
      u.x = path.pts[0].x; u.y = path.pts[0].y;
    }
    S.st.swarms.push({
      id: S.st.nextId++, owner: owner, from: srcIdx, to: toIdx,
      pts: path.pts, cum: path.cum, len: path.len,
      units: units, hp: hp, dmg: dmg, count: count,
      state: "march", timer: 0, hitTimer: 0, done: false
    });
    if (owner === "player") S.st.stats.sent += count;
    return count;
  }

  function samplePath(sw, s) {
    const pts = sw.pts, cum = sw.cum, n = pts.length;
    if (n < 2) return { x: pts[0].x, y: pts[0].y, dx: 1, dy: 0 };
    if (s <= 0) return { x: pts[0].x, y: pts[0].y, dx: pts[1].x - pts[0].x, dy: pts[1].y - pts[0].y };
    if (s >= sw.len) return { x: pts[n - 1].x, y: pts[n - 1].y, dx: pts[n - 1].x - pts[n - 2].x, dy: pts[n - 1].y - pts[n - 2].y };
    let k = 1;
    while (k < n - 1 && cum[k] < s) k++;
    const segLen = cum[k] - cum[k - 1] || 1;
    const f = (s - cum[k - 1]) / segLen;
    const ax = pts[k - 1].x, ay = pts[k - 1].y, bx = pts[k].x, by = pts[k].y;
    return { x: ax + (bx - ax) * f, y: ay + (by - ay) * f, dx: bx - ax, dy: by - ay };
  }

  // ── Simulation ──────────────────────────────────────────────
  function update(dt) {
    S.st.time += dt;

    // Towers grow units up to their cap.
    for (let i = 0; i < S.st.towers.length; i++) {
      const t = S.st.towers[i];
      t.pulse = Math.max(0, t.pulse - dt * 3.2);
      t.flash = Math.max(0, t.flash - dt * 2.5);
      if (t.owner === "neutral") { t.spawnAcc = 0; continue; }
      const cap = capFor(t);
      if (t.units < cap) {
        t.spawnAcc += spawnRateFor(t) * dt;
        while (t.spawnAcc >= 1 && t.units < cap) {
          t.spawnAcc -= 1; t.units += 1;
          t.pulse = Math.max(t.pulse, 0.3);
        }
      } else t.spawnAcc = 0;
    }

    // Owned towers that are not home send a swarm forward when full enough.
    for (let i = 0; i < S.st.towers.length; i++) {
      const t = S.st.towers[i];
      if (t.home || t.owner === "neutral") continue;
      if (t.units >= autoSendAt(t)) {
        const to = forwardTarget(t.i, t.owner);
        if (to >= 0) {
          const keep = t.owner === "player" ? 2 : 1;
          if (t.units - keep >= 1) launch(t.i, to, t.units - keep, t.owner, false);
        }
      }
    }

    // The rival plans its moves.
    S.st.aiTimer -= dt;
    if (S.st.aiTimer <= 0) {
      S.st.aiTimer = 1.35 / S.st.diff.enemySpeed;
      enemyThink();
    }

    // Marches and clashes.
    for (let k = S.st.swarms.length - 1; k >= 0; k--) {
      const sw = S.st.swarms[k];
      if (sw.state === "march") updateMarch(sw, dt);
      else if (sw.state === "clash") updateClash(sw, dt);
      if (sw.done) S.st.swarms.splice(k, 1);
    }

    updateFx(dt);
  }

  function updateMarch(sw, dt) {
    const dst = S.st.towers[sw.to];
    let all = true;
    const ringBase = dst.r + 11.5;
    for (let i = 0; i < sw.units.length; i++) {
      const u = sw.units[i];
      if (!u.arrived) {
        u.s += u.speed * dt;
        if (u.s >= sw.len) u.arrived = true;
      }
      if (u.arrived) {
        const rad = ringBase + (u.brute ? 4 : 0);
        u.x = dst.x + Math.cos(u.arriveAng) * rad;
        u.y = dst.y + Math.sin(u.arriveAng) * rad;
        u.look = -Math.cos(u.arriveAng);
      } else {
        all = false;
        const p = samplePath(sw, u.s);
        const dl = Math.hypot(p.dx, p.dy) || 1;
        const nx = -p.dy / dl, ny = p.dx / dl;
        const lat = u.lat + Math.sin(S.st.time * 4 + u.phase) * 2.4;
        u.x = p.x + nx * lat;
        u.y = p.y + ny * lat;
        u.look = p.dx / dl;
      }
    }
    if (!all) return;

    if (dst.owner === sw.owner) {
      // Reinforce a friendly tower.
      const add = Math.floor(sw.hp);
      const cap = capFor(dst);
      const before = dst.units;
      dst.units = Math.min(cap + 3, dst.units + add);
      dst.pulse = 1;
      floatText(dst.x, dst.y - dst.r - 18, "+" + (dst.units - before), sw.owner === "player" ? C.you.body : C.rival.body, 12);
      sw.done = true;
    } else {
      // Fight the defenders.
      sw.state = "clash";
      sw.timer = 0.36;
      sw.hitTimer = 0;
      dst.flash = 0.5;
    }
  }

  function updateClash(sw, dt) {
    const dst = S.st.towers[sw.to];
    sw.timer -= dt;
    sw.hitTimer -= dt;
    if (sw.hitTimer <= 0) {
      sw.hitTimer = 0.07;
      const a = Math.random() * Math.PI * 2;
      spawnBurst(dst.x + Math.cos(a) * dst.r * 0.9, dst.y + Math.sin(a) * dst.r * 0.9, 1, Math.random() < 0.5 ? "#f2c14e" : "#fffaf0", 46);
    }
    if (sw.timer <= 0) resolveClash(sw);
  }

  function resolveClash(sw) {
    const dst = S.st.towers[sw.to];
    const def = dst.units;
    sw.done = true;
    if (sw.dmg > def) {
      const surv = Math.max(1, Math.floor(sw.hp - def));
      dst.owner = sw.owner;
      dst.units = Math.min(capFor(dst) + 2, surv);
      dst.pulse = 1;
      dst.spawnAcc = 0;
      dst.flash = 0.6;
      if (sw.owner === "player") S.st.stats.captured += 1;
      spawnBurst(dst.x, dst.y, 14, sw.owner === "player" ? "#f2c14e" : "#b9bfc7", 130);
      floatText(dst.x, dst.y - dst.r - 18, sw.owner === "player" ? "Taken!" : "Lost!", sw.owner === "player" ? C.you.body : C.rival.body, 13);
      if (dst.i === S.st.T - 1 && dst.owner === "player") finish("win");
      else if (dst.i === 0 && dst.owner === "enemy") finish("lose");
    } else {
      dst.units = Math.max(0, def - sw.dmg);
      dst.flash = 0.5;
      floatText(dst.x, dst.y - dst.r - 18, "Held!", dst.owner === "player" ? C.you.body : dst.owner === "enemy" ? C.rival.body : "#4c5b6d", 12);
    }
  }

  // ── Rival brain ─────────────────────────────────────────────
  function enemyThink() {
    if (!S.st || S.st.over) return;
    if (defendTower()) return;
    const home = S.st.towers[S.st.T - 1];
    if (home.owner === "enemy" && home.units >= S.st.diff.enemyHomeSendAt) {
      // The home swarm always pushes on the nearest tower it does not own,
      // so the rival only reaches the player's home tower through the road.
      const target = forwardTarget(home.i, "enemy");
      if (target >= 0) launch(home.i, target, home.units - 1, "enemy", false);
    }
  }

  function defendTower() {
    for (let k = 0; k < S.st.swarms.length; k++) {
      const sw = S.st.swarms[k];
      if (sw.owner !== "player" || sw.done) continue;
      const t = S.st.towers[sw.to];
      if (t.owner !== "enemy") continue;
      if (sw.dmg <= t.units) continue;
      const need = sw.dmg - t.units + 1;
      let best = -1, bestAvail = 0;
      for (let j = 0; j < S.st.T; j++) {
        const t2 = S.st.towers[j];
        if (t2.i === t.i || t2.owner !== "enemy") continue;
        const avail = t2.units - 1;
        if (avail >= need && avail > bestAvail && Math.abs(t2.i - t.i) <= 3) { best = t2.i; bestAvail = avail; }
      }
      if (best >= 0 && Math.random() < Math.min(0.85, 0.45 + 0.06 * S.st.diff.d)) {
        launch(best, t.i, Math.min(need + 1, bestAvail), "enemy", false);
        return true;
      }
    }
    return false;
  }

  // ── Match end ───────────────────────────────────────────────
  function finish(result) {
    if (!S.st || S.st.over) return;
    S.st.over = result;
    S.st.endTimer = 0.8;
    S.st.drag = null;
    S.st.sel = -1;
    if (result === "win") {
      S.saveData.streak += 1;
      S.saveData.wins += 1;
      S.saveData.best = Math.max(S.saveData.best, S.saveData.streak);
      persist();
      const h = S.st.towers[S.st.T - 1];
      spawnBurst(h.x, h.y, 34, "#f2c14e", 190);
      spawnBurst(h.x, h.y, 20, "#d95a2b", 165);
    } else {
      S.saveData.streak = 0;
      S.saveData.losses += 1;
      persist();
    }
    S.refreshHud();
  }

  // ── Effects ─────────────────────────────────────────────────
  function spawnBurst(x, y, n, color, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.35 + Math.random() * 0.65) * (speed || 100);
      S.st.particles.push({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20,
        life: 0.5 + Math.random() * 0.5, max: 1, size: 3 + Math.random() * 3.5,
        color: color, rot: Math.random() * 6, vr: (Math.random() * 2 - 1) * 9
      });
    }
  }
  function floatText(x, y, text, color, size) {
    S.st.floats.push({ x: x, y: y, text: text, color: color || C.navy, life: 1.05, max: 1.05, size: size || 12 });
  }
  function updateFx(dt) {
    for (let i = S.st.particles.length - 1; i >= 0; i--) {
      const p = S.st.particles[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.vx *= 0.985; p.rot += p.vr * dt;
      if (p.life <= 0) S.st.particles.splice(i, 1);
    }
    for (let i = S.st.floats.length - 1; i >= 0; i--) {
      const f = S.st.floats[i];
      f.life -= dt; f.y -= 22 * dt;
      if (f.life <= 0) S.st.floats.splice(i, 1);
    }
  }

  // Exports used by game-draw.js and game-ui.js.
  S.SAVE_KEY = SAVE_KEY; S.loadSave = loadSave; S.persist = persist; S.launch = launch; S.forwardTarget = forwardTarget;
  S.countFor = countFor; S.buildMatch = buildMatch; S.update = update; S.updateFx = updateFx;
  S.finish = finish; S.enemyThink = enemyThink; S.spawnBurst = spawnBurst; S.floatText = floatText;
})();
