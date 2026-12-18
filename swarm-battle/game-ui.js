/* Swarm Battle — input, HUD, dialogs and start-up. Original code for Bochek Games. */
(function () {
  "use strict";
  const S = window.__SwarmBattle;
  const DEFAULT_TIP = S.DEFAULT_TIP, $ = S.$, W = S.W, H = S.H, SAVE_KEY = S.SAVE_KEY;
  const launch = S.launch, forwardTarget = S.forwardTarget, countFor = S.countFor, buildMatch = S.buildMatch;
  const update = S.update, updateFx = S.updateFx, finish = S.finish, enemyThink = S.enemyThink, persist = S.persist, loadSave = S.loadSave;
  let lastTs = 0, rafId = 0, tipTimer = 0;

  // ── Player input ────────────────────────────────────────────
  function canvasPos(e) {
    const r = S.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  function towerAt(x, y, pad) {
    let best = -1, bd = 1e9;
    for (let i = 0; i < S.st.towers.length; i++) {
      const t = S.st.towers[i];
      const d = Math.hypot(x - t.x, y - t.y);
      if (d <= t.r + (pad || 6) && d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function nearestPlayerTower(x, y) {
    let best = -1, bd = 1e9;
    for (let i = 0; i < S.st.towers.length; i++) {
      const t = S.st.towers[i];
      if (t.owner !== "player") continue;
      const d = Math.hypot(x - t.x, y - t.y);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  function inputBlocked() {
    return !S.st || S.st.over || S.st.paused || S.st.helpOpen;
  }

  function onDown(e) {
    if (inputBlocked()) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    const p = canvasPos(e);
    const hit = towerAt(p.x, p.y, 8);
    let src = -1;
    if (hit >= 0 && S.st.towers[hit].owner === "player") src = hit;
    else src = nearestPlayerTower(p.x, p.y);
    S.st.drag = { id: e.pointerId, sx: p.x, sy: p.y, x: p.x, y: p.y, down: hit, src: src, target: -1, moved: false };
    try { S.canvas.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
    e.preventDefault();
  }

  function onMove(e) {
    if (!S.st || !S.st.drag || e.pointerId !== S.st.drag.id) return;
    const p = canvasPos(e);
    const d = S.st.drag;
    d.x = p.x; d.y = p.y;
    if (!d.moved && Math.hypot(p.x - d.sx, p.y - d.sy) > 9) {
      d.moved = true;
      S.st.sel = -1;
    }
    if (d.moved) {
      let tgt = towerAt(p.x, p.y, 10);
      if (tgt < 0) {
        let bd = 46;
        for (let i = 0; i < S.st.towers.length; i++) {
          const t = S.st.towers[i];
          const dist = Math.hypot(p.x - t.x, p.y - t.y);
          if (dist < bd) { bd = dist; tgt = i; }
        }
      }
      if (tgt === d.src) tgt = -1;
      d.target = tgt;
      e.preventDefault();
    }
  }

  function onUp(e) {
    if (!S.st || !S.st.drag || e.pointerId !== S.st.drag.id) return;
    const d = S.st.drag;
    S.st.drag = null;
    try { S.canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (d.moved) {
      const p = canvasPos(e);
      let tgt = d.target;
      if (tgt < 0) {
        let near = towerAt(p.x, p.y, 10);
        if (near === d.src) near = -1;
        tgt = near;
      }
      if (tgt >= 0 && d.src >= 0) playerSend(d.src, tgt);
      else if (tgt < 0) setTip("Drag onto a tower to send a swarm.");
    } else {
      handleTap(d.down);
    }
  }

  function handleTap(idx) {
    if (inputBlocked()) return;
    if (idx < 0) { S.st.sel = -1; setTip(DEFAULT_TIP); return; }
    const t = S.st.towers[idx];
    if (t.owner === "player") {
      if (S.st.sel === idx) {
        S.st.sel = -1;
        setTip(DEFAULT_TIP);
      } else {
        S.st.sel = idx;
        setTip("Tower selected. Tap a target tower to send " + countFor(t) + ".");
      }
      return;
    }
    if (S.st.sel >= 0 && S.st.towers[S.st.sel].owner === "player") {
      playerSend(S.st.sel, idx);
      return;
    }
    t.flash = 0.4;
    setTip(t.owner === "enemy" ? "That is the rival's tower. Tap one of your towers first." : "That tower is neutral. Tap one of your towers first.");
  }

  function playerSend(srcIdx, toIdx) {
    if (inputBlocked() || srcIdx === toIdx) return false;
    const s = S.st.towers[srcIdx], d = S.st.towers[toIdx];
    if (!s || !d || s.owner !== "player") return false;
    const count = countFor(s);
    if (count < 1) {
      setTip("That tower has no units yet. Wait a moment.");
      return false;
    }
    const useBrutes = S.st.bruteOn && S.saveData.wins >= 2;
    const sent = launch(srcIdx, toIdx, count, "player", useBrutes);
    if (!sent) return false;
    S.st.sel = -1;
    if (useBrutes && sent >= 3) {
      const nb = Math.floor(sent / 3), rest = sent - nb * 3;
      setTip("Sent " + nb + " brute" + (nb === 1 ? "" : "s") + (rest ? " and " + rest + " unit" + (rest === 1 ? "" : "s") : "") + ".");
    } else if (d.owner === "player") {
      setTip("Sent " + sent + " to help.");
    } else {
      setTip("Sent " + sent + " unit" + (sent === 1 ? "" : "s") + " down the road.");
    }
    return true;
  }

  function sendAll() {
    if (inputBlocked()) return 0;
    let total = 0, towers = 0;
    const useBrutes = S.st.bruteOn && S.saveData.wins >= 2;
    const list = S.st.towers.slice();
    for (let i = 0; i < list.length; i++) {
      const t = S.st.towers[i];
      if (t.owner !== "player" || t.home) continue;   // the home tower holds its units
      const count = countFor(t);
      if (count < 1) continue;
      const to = forwardTarget(t.i, "player");
      if (to < 0) continue;
      const sent = launch(t.i, to, count, "player", useBrutes);
      if (sent > 0) { total += sent; towers += 1; }
    }
    S.st.sel = -1;
    setTip(towers ? "All " + towers + " tower" + (towers === 1 ? "" : "s") + " sent a swarm!" : "No front tower has units to send yet. Your home holds its units.");
    return total;
  }

  function toggleBrute() {
    if (S.saveData.wins < 2) return;
    S.bruteOn = !S.bruteOn;
    if (S.st) S.st.bruteOn = S.bruteOn;
    refreshBruteBtn();
    setTip(S.bruteOn ? "Brutes on. Every three units become one tough brute." : "Brutes off. Every unit is a grunt.");
  }

  // ── Pause, tip, HUD ─────────────────────────────────────────
  function setPaused(v) {
    if (!S.st || S.st.over) return;
    S.st.paused = !!v;
    S.st.drag = null;
    $("pause-cover").hidden = !S.st.paused;
    $("pause-btn").classList.toggle("is-paused", S.st.paused);
    $("pause-btn").setAttribute("aria-label", S.st.paused ? "Resume match" : "Pause match");
    const icon = $("pause-icon");
    if (icon) icon.setAttribute("href", S.st.paused ? "#ic-play" : "#ic-pause");
  }

  function setTip(text, sticky) {
    const el = $("tip");
    if (!el) return;
    el.textContent = text;
    if (tipTimer) clearTimeout(tipTimer);
    if (!sticky) tipTimer = setTimeout(function () { el.textContent = DEFAULT_TIP; }, 3400);
  }

  function refreshHud() {
    $("hud-streak").textContent = String(S.saveData.streak);
    $("hud-best").textContent = String(S.saveData.best);
    $("hud-level").textContent = String(S.saveData.streak + 1);
    refreshBruteBtn();
  }

  function refreshBruteBtn() {
    const btn = $("brute-btn");
    const unlocked = S.saveData.wins >= 2;
    if (!unlocked) S.bruteOn = false;
    btn.disabled = !unlocked;
    btn.classList.toggle("is-on", unlocked && S.bruteOn);
    btn.setAttribute("aria-pressed", unlocked && S.bruteOn ? "true" : "false");
    $("brute-note").textContent = unlocked ? (S.bruteOn ? "On" : "Off") : "2 wins";
    if (S.st) S.st.bruteOn = unlocked && S.bruteOn;
  }

  // ── Overlays ────────────────────────────────────────────────
  function openOverlay(id) {
    const ov = $(id);
    if (!ov) return;
    ov.hidden = false;
    requestAnimationFrame(function () { ov.classList.add("is-open"); });
  }
  function closeOverlay(id) {
    const ov = $(id);
    if (!ov) return;
    ov.classList.remove("is-open");
    setTimeout(function () { ov.hidden = true; }, 170);
  }
  function openHelp() {
    if (!S.st) return;
    S.st.helpOpen = true;
    S.st.drag = null;
    openOverlay("help-modal");
    if (!S.saveData.howSeen) { S.saveData.howSeen = true; persist(); }
  }
  function closeHelp() {
    closeOverlay("help-modal");
    if (S.st) S.st.helpOpen = false;
  }

  function showEnd() {
    if (!S.st || !S.st.over) return;
    const win = S.st.over === "win";
    const modal = $("end-modal");
    modal.classList.toggle("is-loss", !win);
    $("end-kicker").textContent = win ? "Victory" : "Defeat";
    $("end-title").textContent = win ? "Home tower taken!" : "Your home tower fell";
    $("end-text").textContent = win
      ? (S.saveData.streak > 1
        ? "You are on a " + S.saveData.streak + " win streak. The next match is harder: more towers and a faster rival."
        : "The road is yours. The next match is a little harder.")
      : "The rival broke through. Your streak is back to zero. Try again for a new best.";
    $("end-streak").textContent = String(S.saveData.streak);
    $("end-best").textContent = String(S.saveData.best);
    $("end-wins").textContent = String(S.saveData.wins);
    $("next-btn").textContent = win ? "Next match" : "Try again";
    openOverlay("end-modal");
  }

  function newMatch() {
    closeOverlay("end-modal");
    closeOverlay("help-modal");
    buildMatch();
    $("pause-cover").hidden = true;
    $("pause-btn").classList.remove("is-paused");
    $("pause-btn").setAttribute("aria-label", "Pause match");
    setTip(DEFAULT_TIP);
  }

  function frame(ts) {
    rafId = requestAnimationFrame(frame);
    const now = ts / 1000;
    const dt = Math.min(0.05, Math.max(0.001, now - (lastTs || now)));
    lastTs = now;
    if (!S.st) return;
    if (!S.st.paused && !S.st.helpOpen) {
      if (!S.st.over) update(dt);
      else {
        updateFx(dt);
        if (S.st.endTimer > 0) {
          S.st.endTimer -= dt;
          if (S.st.endTimer <= 0) showEnd();
        }
      }
    }
    S.Draw.draw(now);
  }

  // ── Start ───────────────────────────────────────────────────
  function bind() {
    S.canvas.addEventListener("pointerdown", onDown);
    S.canvas.addEventListener("pointermove", onMove);
    S.canvas.addEventListener("pointerup", onUp);
    S.canvas.addEventListener("pointercancel", function (e) {
      if (S.st && S.st.drag && e.pointerId === S.st.drag.id) S.st.drag = null;
    });
    S.canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    $("pause-btn").addEventListener("click", function () { if (S.st) setPaused(!S.st.paused); });
    $("resume-btn").addEventListener("click", function () { setPaused(false); });
    $("help-btn").addEventListener("click", openHelp);
    $("help-close").addEventListener("click", closeHelp);
    $("help-done").addEventListener("click", closeHelp);
    $("help-modal").addEventListener("click", function (e) { if (e.target === $("help-modal")) closeHelp(); });
    $("next-btn").addEventListener("click", newMatch);
    $("send-all").addEventListener("click", sendAll);
    $("brute-btn").addEventListener("click", toggleBrute);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (S.st && S.st.helpOpen) closeHelp();
        else if (S.st && !S.st.over) setPaused(!S.st.paused);
      }
      if (e.key === " " && S.st && !S.st.over && !S.st.helpOpen) {
        e.preventDefault();
        setPaused(!S.st.paused);
      }
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden && S.st && !S.st.over && !S.st.paused && !S.st.helpOpen) setPaused(true);
    });
    window.addEventListener("resize", function () { S.Draw.resizeCanvas(); });
  }

  function init() {
    S.saveData = loadSave();
    S.canvas = $("field");
    S.ctx2d = S.canvas.getContext("2d");
    buildMatch();
    bind();
    S.Draw.resizeCanvas();
    setTip(DEFAULT_TIP);
    rafId = requestAnimationFrame(frame);
    if (!S.saveData.howSeen) setTimeout(openHelp, 260);
  }

  // Small test and debug hook.
  window.SwarmBattle = {
    get state() { return S.st; },
    get save() { return S.saveData; },
    saveNow: function () { persist(); },
    towers: function () { return S.st ? S.st.towers : []; },
    swarms: function () { return S.st ? S.st.swarms : []; },
    launch: launch,
    playerSend: playerSend,
    sendAll: sendAll,
    tick: function (seconds) {
      let t = seconds;
      while (t > 0 && S.st && !S.st.over) { const d = Math.min(0.05, t); update(d); t -= d; }
      return S.st ? S.st.time : 0;
    },
    enemyThink: enemyThink,
    setPaused: setPaused,
    openHelp: openHelp,
    closeHelp: closeHelp,
    newMatch: newMatch,
    finish: finish,
    endNow: function (r) { finish(r); if (S.st) { S.st.endTimer = 0; } showEnd(); },
    resize: function () { S.Draw.resizeCanvas(); },
    setBrutes: function (v) { S.bruteOn = !!v; refreshBruteBtn(); },
    reset: function () { S.st = null; try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } location.reload(); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  S.refreshHud = refreshHud; S.refreshBruteBtn = refreshBruteBtn; S.inputBlocked = inputBlocked;
})();
