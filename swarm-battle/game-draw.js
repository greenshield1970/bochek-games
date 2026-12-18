/* Swarm Battle — canvas drawing. Original code for Bochek Games. */
(function () {
  "use strict";
  const S = window.__SwarmBattle;
  const C = S.C, clamp = S.clamp, W = S.W, H = S.H;

  // ── Drawing ─────────────────────────────────────────────────
  function rrect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function resizeCanvas() {
    if (!S.canvas) return;
    const rect = S.canvas.getBoundingClientRect();
    if (!rect.width) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.max(200, Math.round(rect.width * dpr));
    const h = Math.round(w * H / W);
    if (S.canvas.width !== w || S.canvas.height !== h) { S.canvas.width = w; S.canvas.height = h; }
  }

  function buildBg() {
    S.bg = document.createElement("canvas");
    S.bg.width = W * 2; S.bg.height = H * 2;
    const c = S.bg.getContext("2d");
    c.scale(2, 2);
    c.fillStyle = C.field; c.fillRect(0, 0, W, H);

    // Soft corner washes and a fine dot grid, like the menu paper.
    c.fillStyle = "rgba(201,86,42,0.07)";
    c.beginPath(); c.arc(342, 352, 92, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(47,127,140,0.08)";
    c.beginPath(); c.arc(16, 44, 82, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(23,43,69,0.07)";
    for (let y = 9; y < H; y += 18) {
      const off = (Math.round(y / 18) % 2) ? 9 : 0;
      for (let x = 9 + off; x < W; x += 18) {
        c.beginPath(); c.arc(x, y, 1, 0, Math.PI * 2); c.fill();
      }
    }

    // The road through every tower.
    const pts = S.st.towers;
    function trace() {
      c.beginPath();
      c.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
    }
    c.lineJoin = "round"; c.lineCap = "round";
    trace(); c.strokeStyle = C.navy; c.lineWidth = 30; c.stroke();
    trace(); c.strokeStyle = C.road; c.lineWidth = 23; c.stroke();
    trace(); c.strokeStyle = "rgba(201,86,42,0.32)"; c.lineWidth = 2.4; c.setLineDash([7, 9]); c.stroke();
    c.setLineDash([]);
  }

  function drawTower(ctx, t, time) {
    const col = t.owner === "player" ? C.you : t.owner === "enemy" ? C.rival : C.neutral;
    const R = t.r;
    const pulse = 1 + t.pulse * 0.1 + (t.owner !== "neutral" ? 0.015 * Math.sin(time * 3 + t.i * 1.3) : 0);
    const bw = R * 1.62, bh = R * 1.86;
    const top = -bh / 2, bottom = bh / 2;
    ctx.save();
    ctx.translate(t.x, t.y);

    // Shadow.
    ctx.fillStyle = "rgba(23,43,69,0.16)";
    ctx.beginPath(); ctx.ellipse(0, bottom + 5, R * 0.95, R * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.scale(pulse, pulse);

    // Flag.
    ctx.strokeStyle = C.navy; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(0, top - 2); ctx.lineTo(0, top - 15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.5, top - 15); ctx.lineTo(13, top - 10.5); ctx.lineTo(0.5, top - 6); ctx.closePath();
    ctx.fillStyle = col.flag; ctx.fill();
    ctx.strokeStyle = C.navy; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.stroke();
    if (t.owner !== "neutral") {
      ctx.beginPath(); ctx.moveTo(0.5, top - 12); ctx.lineTo(7.5, top - 10.2); ctx.lineTo(0.5, top - 8.2); ctx.closePath();
      ctx.fillStyle = col.body; ctx.fill();
    }

    // Body with three merlons.
    const x0 = -bw / 2, x1 = bw / 2, y0 = top + 9;
    const mw = bw * 0.26, gw = (bw - 3 * mw) / 2;
    ctx.beginPath();
    ctx.moveTo(x0, top);
    ctx.lineTo(x0 + mw, top); ctx.lineTo(x0 + mw, y0); ctx.lineTo(x0 + mw + gw, y0); ctx.lineTo(x0 + mw + gw, top);
    ctx.lineTo(x0 + 2 * mw + gw, top); ctx.lineTo(x0 + 2 * mw + gw, y0); ctx.lineTo(x0 + 2 * mw + 2 * gw, y0); ctx.lineTo(x0 + 2 * mw + 2 * gw, top);
    ctx.lineTo(x1, top); ctx.lineTo(x1, bottom - 5);
    ctx.quadraticCurveTo(x1, bottom, x1 - 5, bottom);
    ctx.lineTo(x0 + 5, bottom);
    ctx.quadraticCurveTo(x0, bottom, x0, bottom - 5);
    ctx.closePath();
    ctx.fillStyle = col.body; ctx.fill();
    ctx.strokeStyle = C.navy; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.stroke();

    // Base band.
    ctx.fillStyle = "rgba(255,250,240,0.3)";
    rrect(ctx, x0 + 3, bottom - 11, bw - 6, 6, 3); ctx.fill();

    if (t.home) {
      // Home towers wear a little cream star.
      const cy = top + bh * 0.4;
      ctx.beginPath();
      ctx.moveTo(0, cy - 8); ctx.lineTo(3, cy - 2.6); ctx.lineTo(9, cy - 2.6); ctx.lineTo(4.2, cy + 1.4);
      ctx.lineTo(6, cy + 7.4); ctx.lineTo(0, cy + 3.6); ctx.lineTo(-6, cy + 7.4); ctx.lineTo(-4.2, cy + 1.4);
      ctx.lineTo(-9, cy - 2.6); ctx.lineTo(-3, cy - 2.6);
      ctx.closePath();
      ctx.fillStyle = "#fffaf0"; ctx.fill();
      ctx.strokeStyle = C.navy; ctx.lineWidth = 1.7; ctx.stroke();
    } else {
      // A small dark window.
      ctx.fillStyle = "rgba(23,43,69,0.28)";
      rrect(ctx, -4.5, top + bh * 0.32, 9, 12, 4); ctx.fill();
    }
    ctx.restore();

    // Flash ring when hit.
    if (t.flash > 0) {
      ctx.save();
      ctx.beginPath(); ctx.arc(t.x, t.y, R + 8, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,250,240," + (0.75 * t.flash).toFixed(2) + ")";
      ctx.lineWidth = 4; ctx.stroke();
      ctx.restore();
    }

    // Unit count pill under the tower.
    const py = t.y + R + 14;
    ctx.save();
    rrect(ctx, t.x - 16, py - 9, 32, 18, 9);
    ctx.fillStyle = C.paper; ctx.fill();
    ctx.strokeStyle = C.navy; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = t.owner === "neutral" ? "#4c5b6d" : C.navy;
    ctx.font = "800 11px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(t.units), t.x, py + 0.6);
    ctx.restore();
  }

  function drawUnit(ctx, u, x, y, time) {
    const col = u.owner === "player" ? C.you : C.rival;
    const r = u.r;
    const bob = Math.sin(time * 11 + u.phase) * 1.25;
    ctx.save();
    ctx.translate(x, y + (u.arrived ? bob * 0.5 : bob));

    ctx.fillStyle = "rgba(23,43,69,0.15)";
    ctx.beginPath(); ctx.ellipse(0, r * 0.95, r * 0.85, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();

    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = col.body; ctx.fill();
    ctx.strokeStyle = C.navy; ctx.lineWidth = 1.9; ctx.stroke();

    ctx.beginPath(); ctx.ellipse(0, -r * 0.86, r * 0.46, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fillStyle = col.crest; ctx.fill(); ctx.stroke();

    const lk = (u.look || 0) * r * 0.16;
    ctx.fillStyle = "#fffaf0";
    ctx.beginPath(); ctx.arc(-r * 0.34, -r * 0.02, r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.34, -r * 0.02, r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.navy;
    ctx.beginPath(); ctx.arc(-r * 0.34 + lk, 0, r * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.34 + lk, 0, r * 0.14, 0, Math.PI * 2); ctx.fill();

    if (u.brute) {
      ctx.strokeStyle = "#fffaf0"; ctx.lineWidth = 1.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-r * 0.32, r * 0.48); ctx.lineTo(r * 0.32, r * 0.48); ctx.stroke();
    }
    ctx.restore();
  }

  function drawSwarm(ctx, sw, time) {
    for (let i = 0; i < sw.units.length; i++) {
      const u = sw.units[i];
      let x = u.x, y = u.y;
      if (u.arrived) {
        if (sw.state === "clash") {
          x += Math.sin(time * 24 + u.phase) * 2.2;
          y += Math.cos(time * 20 + u.phase * 1.3) * 2.2;
        } else {
          x += Math.sin(time * 6 + u.phase) * 0.8;
          y += Math.cos(time * 5 + u.phase * 1.3) * 0.8;
        }
      }
      drawUnit(ctx, u, x, y, time);
    }
  }

  function drawRing(ctx, t, color, time, dashed) {
    const r = t.r + 8 + Math.sin(time * 6) * 1.2;
    ctx.save();
    ctx.lineJoin = "round";
    ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = C.paper; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = 3.6;
    if (dashed) { ctx.setLineDash([7, 6]); ctx.lineDashOffset = -time * 16; }
    ctx.stroke();
    ctx.restore();
  }

  function currentAim() {
    if (S.inputBlocked() || !S.st.drag) return null;
    const d = S.st.drag;
    if (!d.moved || d.target < 0 || d.target === d.src || d.src < 0) return null;
    const src = S.st.towers[d.src], dst = S.st.towers[d.target];
    if (!src || !dst || src.owner !== "player") return null;
    return { src: d.src, to: d.target, friendly: dst.owner === "player", count: S.countFor(src) };
  }

  function drawAim(ctx, aim, time) {
    const src = S.st.towers[aim.src], dst = S.st.towers[aim.to];
    const color = aim.friendly ? "#2f7f8c" : "#c9562a";
    const pts = [];
    const step = aim.to > aim.src ? 1 : -1;
    for (let j = aim.src; ; j += step) {
      pts.push(S.st.towers[j]);
      if (j === aim.to) break;
    }
    ctx.save();
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    function trace() {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    }
    trace(); ctx.strokeStyle = "rgba(23,43,69,0.35)"; ctx.lineWidth = 9; ctx.stroke();
    trace(); ctx.strokeStyle = color; ctx.lineWidth = 4.6; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -time * 34; ctx.stroke();
    ctx.setLineDash([]);

    // Arrow head just before the target tower.
    const prev = pts[pts.length - 2];
    const dx = dst.x - prev.x, dy = dst.y - prev.y, dl = Math.hypot(dx, dy) || 1;
    const ux = dx / dl, uy = dy / dl;
    const ax = dst.x - ux * (dst.r + 16), ay = dst.y - uy * (dst.r + 16);
    ctx.beginPath();
    ctx.moveTo(ax + ux * 9, ay + uy * 9);
    ctx.lineTo(ax - uy * 7 - ux * 2, ay + ux * 7 - uy * 2);
    ctx.lineTo(ax + uy * 7 - ux * 2, ay - ux * 7 - uy * 2);
    ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = C.navy; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();
  }

  // Count badge above the source tower. Drawn on top of units and towers.
  function drawAimBadge(ctx, aim) {
    const src = S.st.towers[aim.src];
    const color = aim.friendly ? "#2f7f8c" : "#c9562a";
    const label = "×" + aim.count;
    ctx.save();
    ctx.font = "800 11px ui-sans-serif, system-ui, sans-serif";
    const tw = Math.max(28, ctx.measureText(label).width + 14);
    const bx = src.x, by = src.y - src.r - 27;
    rrect(ctx, bx - tw / 2, by - 9, tw, 18, 9);
    ctx.fillStyle = C.paper; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = C.navy; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, bx, by + 0.6);
    ctx.restore();
  }

  function drawParticles(ctx) {
    for (let i = 0; i < S.st.particles.length; i++) {
      const p = S.st.particles[i];
      ctx.save();
      ctx.globalAlpha = clamp(p.life * 2.4, 0, 1);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.strokeStyle = C.navy; ctx.lineWidth = 1.2;
      ctx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }
  }

  function drawFloats(ctx) {
    for (let i = 0; i < S.st.floats.length; i++) {
      const f = S.st.floats[i];
      ctx.save();
      ctx.globalAlpha = clamp(f.life * 2.2, 0, 1);
      ctx.font = "800 " + f.size + "px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 4; ctx.strokeStyle = C.paper; ctx.lineJoin = "round";
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function draw(now) {
    if (!S.ctx2d || !S.canvas) return;
    const ctx = S.ctx2d;
    const sc = S.canvas.width / W;
    ctx.setTransform(sc, 0, 0, sc, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (S.bg) ctx.drawImage(S.bg, 0, 0, W, H);
    if (!S.st) return;
    const time = now;

    const aim = currentAim();
    if (aim) drawAim(ctx, aim, time);

    // Units first, so they come out from under their tower and crowd around targets.
    for (let k = 0; k < S.st.swarms.length; k++) drawSwarm(ctx, S.st.swarms[k], time);
    for (let i = 0; i < S.st.towers.length; i++) drawTower(ctx, S.st.towers[i], time);

    if (aim) {
      drawRing(ctx, S.st.towers[aim.to], aim.friendly ? "#2f7f8c" : "#c9562a", time, false);
      drawAimBadge(ctx, aim);
    }
    if (S.st.sel >= 0 && (!S.st.drag || !S.st.drag.moved)) drawRing(ctx, S.st.towers[S.st.sel], "#c9562a", time, true);

    drawParticles(ctx);
    drawFloats(ctx);
  }

  S.Draw = { draw: draw, resizeCanvas: resizeCanvas, buildBg: buildBg };
})();
