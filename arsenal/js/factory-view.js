/* Arsenal: WW2 Tank Factory — living factory floor and title scene (canvas). */
(function (root) {
  'use strict';
  var D = root.ArsenalData, Art = root.ArsenalArt;
  var W = 560, H = 290, BELT_Y = 224;
  var STATION_X = [82, 200, 318, 436];
  var SALE_X = 508;

  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function rr(ctx, x, y, w, h, r) {
    var m = Math.min(w, h) / 2; if (r > m) r = m;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function txt(ctx, s, x, y, size, color, align, weight) {
    ctx.font = (weight || 800) + ' ' + size + 'px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
    return 'rgb(' + Math.max(0, Math.min(255, r)) + ',' + Math.max(0, Math.min(255, g)) + ',' + Math.max(0, Math.min(255, b)) + ')';
  }

  function FactoryView(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cssW = 0; this.dpr = 1; this.scale = 1;
    this.pops = [];
    this.hot = { gear: 0, steam: 0 };
    this.resize();
  }
  FactoryView.prototype.resize = function () {
    var cw = this.canvas.clientWidth || this.canvas.parentElement && this.canvas.parentElement.clientWidth || 0;
    if (!cw) return;
    var dpr = Math.min(2.25, root.devicePixelRatio || 1);
    var ch = cw * H / W;
    this.cssW = cw; this.dpr = dpr;
    this.canvas.style.height = ch + 'px';
    this.canvas.width = Math.round(cw * dpr);
    this.canvas.height = Math.round(ch * dpr);
    this.scale = cw / W * dpr;
  };
  FactoryView.prototype.pop = function (text, color, x, y) {
    var now = (root.performance ? root.performance.now() : Date.now()) / 1000;
    this.pops.push({ text: text, color: color || '#ffe08a', x: x === undefined ? SALE_X - 8 : x, y: y === undefined ? 152 : y, born: now });
    if (this.pops.length > 14) this.pops.shift();
  };

  FactoryView.prototype.draw = function (state, factoryId, lineIdx, nowMs, opts) {
    opts = opts || {};
    var ctx = this.ctx;
    if (!ctx || !this.cssW) { this.resize(); if (!this.cssW) return; }
    var E = root.ArsenalEngine, H2 = D.H;
    var fac = D.FACTORIES[factoryId];
    var f = state.factories[factoryId];
    var line = f && f.lines[lineIdx];
    if (!line) return;
    var t = nowMs / 1000;
    var motion = opts.motion !== false;
    var spInfo = E.speedInfo(state, factoryId, lineIdx);
    var speed = spInfo.speed;
    var slow = speed < 0.999;
    var steelShort = line.model && !line.stations[0] && state.steel < H2.steelCost(D.VEH[line.model], line.tier) - 1e-9;
    var active = !!line.model && !steelShort;
    var anyWorking = false;
    var nSt = line.stations.length;
    var stages = [];
    for (var i = 0; i < nSt; i++) {
      var tok = line.stations[i];
      if (tok) {
        var stage = H2.stationTime(D.VEH[tok.model], tok.tier, (line.stTier && line.stTier[i]) || 1, i) / Math.max(0.05, speed);
        stages.push(stage);
        if (tok.p < stage - 0.02) anyWorking = true;
      } else stages.push(1);
    }

    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    /* ---------- wall ---------- */
    var wg = ctx.createLinearGradient(0, 0, 0, 178);
    wg.addColorStop(0, shade(fac.wall, 0.82)); wg.addColorStop(1, shade(fac.wall, 1.12));
    ctx.fillStyle = wg; ctx.fillRect(0, 0, W, 178);
    /* brick pattern */
    ctx.strokeStyle = 'rgba(0,0,0,0.13)'; ctx.lineWidth = 1;
    for (var by = 20; by < 178; by += 14) {
      ctx.beginPath(); ctx.moveTo(0, by); ctx.lineTo(W, by); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.045)'; ctx.lineWidth = 1;
    for (var r = 0; r < 12; r++) {
      for (var bx = (r % 2) * 22; bx < W; bx += 44) {
        ctx.beginPath(); ctx.moveTo(bx, 20 + r * 14); ctx.lineTo(bx, 34 + r * 14); ctx.stroke();
      }
    }

    /* ---------- windows ---------- */
    for (var wi = 0; wi < 3; wi++) {
      var wx = 30 + wi * (W - 60) / 3 + 10, ww = (W - 60) / 3 - 26, wy = 36, wh = 74;
      ctx.fillStyle = '#1c2630';
      ctx.beginPath();
      ctx.moveTo(wx - 5, wy + wh + 5); ctx.lineTo(wx - 5, wy + 14); ctx.quadraticCurveTo(wx + ww / 2, wy - 12, wx + ww + 5, wy + 14); ctx.lineTo(wx + ww + 5, wy + wh + 5); ctx.closePath(); ctx.fill();
      var sg = ctx.createLinearGradient(0, wy, 0, wy + wh);
      sg.addColorStop(0, '#8fb6d6'); sg.addColorStop(0.62, '#d9d4bb'); sg.addColorStop(1, '#e9b377');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(wx, wy + wh); ctx.lineTo(wx, wy + 15); ctx.quadraticCurveTo(wx + ww / 2, wy - 6, wx + ww, wy + 15); ctx.lineTo(wx + ww, wy + wh); ctx.closePath(); ctx.fill();
      /* clouds drifting */
      var drift = motion ? (t * 3 + wi * 37) % (ww + 50) - 25 : ww * 0.3 + wi * 7;
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(wx + drift, wy + 26 + wi * 4, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(wx + drift + 13, wy + 23 + wi * 4, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
      /* mullions */
      ctx.strokeStyle = '#1c2630'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy + 2); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(wx, wy + wh * 0.55); ctx.lineTo(wx + ww, wy + wh * 0.55); ctx.stroke();
      /* grime streaks */
      ctx.fillStyle = 'rgba(20,26,31,0.16)';
      ctx.beginPath(); ctx.moveTo(wx, wy + 12); ctx.lineTo(wx + ww * 0.3, wy + 12); ctx.lineTo(wx + ww * 0.18, wy + wh); ctx.lineTo(wx, wy + wh); ctx.closePath(); ctx.fill();
      /* sill */
      ctx.fillStyle = '#2b353d'; ctx.fillRect(wx - 8, wy + wh + 2, ww + 16, 6);
    }

    /* ---------- roof truss and sign ---------- */
    ctx.fillStyle = '#1b252d'; ctx.fillRect(0, 0, W, 18);
    ctx.fillStyle = '#2c3942'; ctx.fillRect(0, 16, W, 4);
    ctx.strokeStyle = 'rgba(246,236,216,0.16)'; ctx.lineWidth = 2;
    for (var tx = 0; tx < W; tx += 42) {
      ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx + 21, 16); ctx.lineTo(tx + 42, 0); ctx.stroke();
    }
    /* factory name board */
    rr(ctx, W / 2 - 108, 122, 216, 26, 5);
    ctx.fillStyle = 'rgba(14,24,34,0.88)'; ctx.fill();
    ctx.strokeStyle = 'rgba(246,236,216,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, fac.name.toUpperCase(), W / 2, 136, 13, '#f6ecd8', 'center', 800);
    /* pipes */
    ctx.fillStyle = '#39464f'; ctx.fillRect(0, 152, W, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, 153, W, 1.5);
    for (var px = 60; px < W; px += 150) {
      ctx.fillStyle = '#c9562a'; ctx.beginPath(); ctx.arc(px, 155, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f6ecd8'; ctx.beginPath(); ctx.arc(px, 155, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#39464f'; ctx.fillRect(0, 162, W, 4);

    /* lamps with warm light cones */
    for (var li = 0; li < 3; li++) {
      var lx = 96 + li * 184 + Math.sin(t * 0.7 + li) * (motion ? 2 : 0), ly = 44;
      var cone = ctx.createLinearGradient(0, ly, 0, 228);
      cone.addColorStop(0, 'rgba(255,220,150,0.28)'); cone.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = cone;
      ctx.beginPath(); ctx.moveTo(lx - 7, ly + 4); ctx.lineTo(lx - 56, 228); ctx.lineTo(lx + 56, 228); ctx.lineTo(lx + 7, ly + 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#141a1f'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(lx, 18); ctx.lineTo(lx, ly - 6); ctx.stroke();
      ctx.fillStyle = '#2c3942'; ctx.beginPath(); ctx.moveTo(lx - 17, ly + 5); ctx.lineTo(lx - 8, ly - 7); ctx.lineTo(lx + 8, ly - 7); ctx.lineTo(lx + 17, ly + 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe7a6'; ctx.beginPath(); ctx.ellipse(lx, ly + 5, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
    }

    /* rotating wall gear */
    var gearA = motion ? t * (anyWorking ? 0.9 : 0.18) : 0.4;
    ctx.save(); ctx.translate(26, 112); ctx.rotate(gearA);
    ctx.fillStyle = '#2c3942';
    for (var gi = 0; gi < 8; gi++) { ctx.save(); ctx.rotate(gi * Math.PI / 4); ctx.fillRect(-3.5, -21, 7, 8); ctx.restore(); }
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9562a'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b252d'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    /* gauge dials near the right end of the wall */
    function gauge(gx, gy, val, label, color) {
      ctx.fillStyle = '#1c2630'; ctx.beginPath(); ctx.arc(gx, gy, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f6ecd8'; ctx.beginPath(); ctx.arc(gx, gy, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(20,26,31,0.4)'; ctx.lineWidth = 1;
      for (var k = -2; k <= 2; k++) {
        var ka = -Math.PI * 0.5 + k * 0.5;
        ctx.beginPath(); ctx.moveTo(gx + Math.cos(ka) * 6, gy + Math.sin(ka) * 6); ctx.lineTo(gx + Math.cos(ka) * 8, gy + Math.sin(ka) * 8); ctx.stroke();
      }
      var a = -Math.PI * 0.25 - Math.PI * 1.5 * Math.max(0, Math.min(1, val));
      ctx.strokeStyle = color || '#c9562a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(a) * 6.5, gy + Math.sin(a) * 6.5); ctx.stroke();
      ctx.fillStyle = '#1c2630'; ctx.beginPath(); ctx.arc(gx, gy, 1.8, 0, Math.PI * 2); ctx.fill();
      txt(ctx, label, gx, gy + 18, 6.5, 'rgba(246,236,216,0.8)', 'center', 800);
    }
    var pwN = E.powerNeed(state, factoryId), pwS = E.powerSupply(state, factoryId), crT = E.crewTotals(state);
    gauge(462, 104, pwN ? Math.min(1, pwS / pwN) : 1, 'POWER', pwN > pwS ? '#b23a2e' : '#3f7a4a');
    gauge(496, 104, crT.need ? Math.min(1, crT.workers / crT.need) : 1, 'CREW', crT.short ? '#b23a2e' : '#3f7a4a');
    gauge(530, 104, anyWorking ? Math.min(1, speed) : 0, 'LINE', '#c9562a');

    /* steam puffs from a wall vent */
    var sp = motion ? (t * 0.5) % 1 : 0.2;
    for (var sk = 0; sk < 3; sk++) {
      var sph = (sp + sk * 0.33) % 1;
      ctx.fillStyle = 'rgba(240,238,228,' + (0.22 * (1 - sph)).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(374 - sph * 16, 148 - sph * 34, 4 + sph * 12, 0, Math.PI * 2); ctx.fill();
    }

    /* ---------- floor ---------- */
    var fg = ctx.createLinearGradient(0, 176, 0, H);
    fg.addColorStop(0, shade(fac.floor, 1.08)); fg.addColorStop(1, shade(fac.floor, 0.66));
    ctx.fillStyle = fg; ctx.fillRect(0, 176, W, H - 176);
    /* hazard strip */
    ctx.save(); ctx.beginPath(); ctx.rect(0, 176, W, 8); ctx.clip();
    ctx.fillStyle = '#1a2229'; ctx.fillRect(0, 176, W, 8);
    ctx.fillStyle = '#d9a13a';
    for (var hx = -10; hx < W + 10; hx += 18) { ctx.beginPath(); ctx.moveTo(hx, 184); ctx.lineTo(hx + 9, 176); ctx.lineTo(hx + 18, 176); ctx.lineTo(hx + 9, 184); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    /* floor lines toward a vanishing point */
    ctx.strokeStyle = 'rgba(0,0,0,0.14)'; ctx.lineWidth = 1.5;
    for (var fx = 0; fx <= W; fx += 70) { ctx.beginPath(); ctx.moveTo(W / 2 + (fx - W / 2) * 0.55, 192); ctx.lineTo(fx * 1.3 - W * 0.15, H); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, 262); ctx.lineTo(W, 262); ctx.stroke();
    /* oil stains */
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    ctx.beginPath(); ctx.ellipse(150, 272, 44, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(410, 278, 52, 8, 0, 0, Math.PI * 2); ctx.fill();

    /* ---------- conveyor ---------- */
    ctx.fillStyle = '#1a232b'; ctx.fillRect(18, BELT_Y, 492, 13);
    ctx.fillStyle = '#2f3b45'; ctx.fillRect(18, BELT_Y, 492, 4);
    ctx.fillStyle = '#10171d'; ctx.fillRect(18, BELT_Y + 11, 492, 3);
    for (var rl = 36; rl < 505; rl += 26) {
      ctx.fillStyle = '#3d4a55'; ctx.beginPath(); ctx.arc(rl, BELT_Y + 7, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    for (var leg = 70; leg < 500; leg += 110) {
      ctx.fillStyle = '#1a232b'; ctx.fillRect(leg, BELT_Y + 13, 7, 14);
      ctx.fillRect(leg - 5, BELT_Y + 25, 17, 4);
    }

    /* ---------- station machines (behind the vehicles) ---------- */
    var ST_X = nSt === 2 ? [150, 390] : STATION_X;
    for (var si = 0; si < nSt; si++) {
      var sx = ST_X[si], tokS = line.stations[si], working = tokS && tokS.p < stages[si] - 0.02;
      var vsi = fac.cls === 'plane' ? (si === 0 ? 0 : 2) : si;
      ctx.save();
      if (vsi === 0) {
        /* hull press and welding frame */
        ctx.fillStyle = '#37444e'; ctx.fillRect(sx - 44, 118, 10, 96); ctx.fillRect(sx + 34, 118, 10, 96);
        ctx.fillStyle = '#46545f'; ctx.fillRect(sx - 50, 112, 100, 12);
        ctx.fillStyle = '#c9562a'; ctx.fillRect(sx - 50, 112, 100, 3.5);
        ctx.fillStyle = '#2a353e'; ctx.fillRect(sx - 12, 124, 24, 26);
        ctx.fillStyle = '#e0a83a'; ctx.fillRect(sx - 7, 128, 14, 5);
        ctx.strokeStyle = '#1a232b'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(sx + 30, 124); ctx.quadraticCurveTo(sx + 48, 138, sx + 42, 156); ctx.stroke();
        if (working) {
          var glow = 0.55 + 0.35 * Math.sin(t * 22 + si);
          var rg = ctx.createRadialGradient(sx + 42, 160, 1, sx + 42, 160, 26);
          rg.addColorStop(0, 'rgba(180,230,255,' + glow + ')'); rg.addColorStop(1, 'rgba(180,230,255,0)');
          ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(sx + 42, 160, 26, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#6fd3ff'; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.moveTo(sx + 42, 158); ctx.lineTo(sx + 44, 174); ctx.stroke();
        }
        /* spool */
        ctx.fillStyle = '#2a353e'; ctx.fillRect(sx - 50, 150, 12, 30);
        ctx.fillStyle = '#d9a13a'; ctx.beginPath(); ctx.arc(sx - 44, 165, 5, 0, Math.PI * 2); ctx.fill();
      } else if (vsi === 1) {
        /* turret lathe */
        rr(ctx, sx - 42, 158, 84, 58, 8); ctx.fillStyle = '#3b4954'; ctx.fill(); ctx.strokeStyle = '#141a1f'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#52626e'; ctx.fillRect(sx - 36, 162, 72, 10);
        ctx.fillStyle = '#c9562a'; ctx.fillRect(sx - 42, 200, 84, 5);
        ctx.save(); ctx.translate(sx - 18, 186); ctx.rotate(motion ? t * (working ? 3.2 : 0.3) : 0.2);
        ctx.fillStyle = '#28323a'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8a98a2'; for (var j = 0; j < 3; j++) { ctx.save(); ctx.rotate(j * 2.094); ctx.fillRect(-2.5, -14, 5, 8); ctx.restore(); }
        ctx.fillStyle = '#52626e'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#28323a'; ctx.beginPath(); ctx.arc(sx + 24, 180, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + 24, 196, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e0a83a'; ctx.beginPath(); ctx.arc(sx + 24, 180, 2.2, 0, Math.PI * 2); ctx.fill();
      } else if (vsi === 2) {
        /* engine hoist gantry */
        ctx.fillStyle = '#37444e'; ctx.fillRect(sx - 44, 150, 8, 64); ctx.fillRect(sx + 36, 150, 8, 64);
        ctx.fillStyle = '#46545f'; ctx.fillRect(sx - 50, 144, 100, 10);
        ctx.fillStyle = '#c9562a'; ctx.fillRect(sx - 50, 144, 100, 3.5);
        ctx.fillStyle = '#2a353e'; ctx.fillRect(sx - 14, 154, 28, 14);
        ctx.fillStyle = '#e0a83a'; ctx.beginPath(); ctx.arc(sx, 161, 4.5, 0, Math.PI * 2); ctx.fill();
        var hookY = 178 + (working && motion ? Math.sin(t * 4) * 4 : 0);
        ctx.strokeStyle = '#1a232b'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(sx, 168); ctx.lineTo(sx, hookY - 9); ctx.stroke();
        rr(ctx, sx - 9, hookY - 9, 18, 12, 3); ctx.fillStyle = '#52626e'; ctx.fill(); ctx.strokeStyle = '#141a1f'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#28323a'; ctx.fillRect(sx - 5, hookY + 2, 10, 8);
      } else {
        /* paint booth arch */
        ctx.fillStyle = '#2f3b45'; ctx.fillRect(sx - 46, 124, 9, 90); ctx.fillRect(sx + 37, 124, 9, 90);
        ctx.fillStyle = '#46545f'; ctx.fillRect(sx - 52, 118, 104, 11);
        ctx.fillStyle = fac.color; ctx.fillRect(sx - 52, 118, 104, 4);
        /* curtain stripes */
        ctx.fillStyle = 'rgba(246,236,216,0.14)';
        for (var ci = 0; ci < 4; ci++) ctx.fillRect(sx - 38 + ci * 20, 133, 10, 22);
        if (working) {
          for (var d = 0; d < 4; d++) {
            var da = t * 6 + d * 1.6;
            ctx.fillStyle = ['rgba(120,200,255,0.5)', 'rgba(255,180,120,0.5)', 'rgba(240,240,240,0.45)', 'rgba(160,220,160,0.45)'][(d + Math.floor(t * 2)) % 4];
            ctx.beginPath(); ctx.arc(sx + 20 + Math.cos(da) * 20, 162 + Math.sin(da * 1.3) * 12, 5 + (d % 2) * 2, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.fillStyle = '#28323a'; ctx.fillRect(sx - 44, 200, 88, 16);
      }
      ctx.restore();
    }

    /* ---------- sale dock ---------- */
    (function drawDock() {
      var dx = SALE_X;
      ctx.fillStyle = '#2f3b45'; ctx.fillRect(dx + 24, 150, 6, 76);
      ctx.fillStyle = '#2f3b45'; ctx.fillRect(dx - 4, 142, 50, 6);
      /* striped awning */
      for (var a = 0; a < 5; a++) {
        ctx.fillStyle = a % 2 ? '#f6ecd8' : '#c9562a';
        ctx.beginPath(); ctx.moveTo(dx - 10 + a * 9, 142); ctx.lineTo(dx - 1 + a * 9, 142); ctx.lineTo(dx - 6 + a * 9, 156); ctx.lineTo(dx - 15 + a * 9, 156); ctx.closePath(); ctx.fill();
      }
      /* cash till */
      rr(ctx, dx - 12, 190, 40, 34, 5); ctx.fillStyle = '#3b4954'; ctx.fill(); ctx.strokeStyle = '#141a1f'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#f6ecd8'; ctx.fillRect(dx - 6, 195, 28, 10);
      txt(ctx, '$', dx + 8, 200.5, 9, '#1f7a4a', 'center', 800);
      ctx.fillStyle = '#c9562a'; ctx.beginPath(); ctx.arc(dx + 32, 204, 6, 0, Math.PI * 2); ctx.fill();
      txt(ctx, 'SALE', dx + 8, 235, 9, '#f6ecd8', 'center', 800);
    })();

    /* ---------- station bays, vehicles and progress ---------- */
    for (var k = 0; k < nSt; k++) {
      var cx = ST_X[k], tok = line.stations[k];
      /* station tag */
      ctx.fillStyle = 'rgba(14,24,34,0.82)'; rr(ctx, cx - 32, 254, 64, 14, 4); ctx.fill();
      txt(ctx, (k + 1) + ' ' + D.CLASSES[fac.cls].station[k].toUpperCase(), cx, 261.5, 7.5, '#f6ecd8', 'center', 800);
      if (tok) {
        var v = D.VEH[tok.model];
        var done = tok.p >= stages[k] - 1e-6;
        var bob = (tok.p < stages[k] - 0.02) && motion ? Math.sin(t * 26) * 0.7 : 0;
        Art.drawFit(ctx, v, { tier: tok.tier, cx: cx, cy: BELT_Y - 31 + bob, w: 104, h: 58, t: t });
        /* progress bar */
        var pct = Math.max(0, Math.min(1, tok.p / stages[k]));
        rr(ctx, cx - 38, 241, 76, 7, 3.5); ctx.fillStyle = 'rgba(10,16,22,0.72)'; ctx.fill();
        rr(ctx, cx - 37, 242, 74 * pct, 5, 2.5); ctx.fillStyle = done ? '#6fbf73' : '#e0a83a'; ctx.fill();
        ctx.strokeStyle = 'rgba(246,236,216,0.45)'; ctx.lineWidth = 1; rr(ctx, cx - 38, 241, 76, 7, 3.5); ctx.stroke();
        if (done) {
          /* waiting to move on */
          var py = 158 + Math.sin(t * 5) * 2;
          ctx.fillStyle = '#f6ecd8'; rr(ctx, cx + 26, py, 20, 14, 4); ctx.fill();
          ctx.strokeStyle = '#141a1f'; ctx.lineWidth = 1.6; ctx.stroke();
          txt(ctx, k < nSt - 1 ? '»' : '$', cx + 36, py + 7, 9, '#c9562a', 'center', 800);
        }
      } else {
        ctx.save();
        ctx.strokeStyle = 'rgba(246,236,216,0.22)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
        rr(ctx, cx - 40, BELT_Y - 56, 80, 52, 8); ctx.stroke();
        ctx.restore();
        if (k === 0 && !line.model) txt(ctx, 'NO MODEL', cx, BELT_Y - 30, 7.5, 'rgba(246,236,216,0.5)', 'center', 800);
        if (k === 0 && steelShort) txt(ctx, 'NO STEEL', cx, BELT_Y - 30, 7.5, '#ffb38a', 'center', 800);
      }
    }

    /* working sparks and flicks */
    if (motion) {
      for (var sk2 = 0; sk2 < nSt; sk2++) {
        var tk = line.stations[sk2];
        if (!tk || tk.p >= stages[sk2] - 0.02) continue;
        var sxp = ST_X[sk2];
        if (sk2 === 0 || sk2 === 2) {
          for (var e = 0; e < 3; e++) {
            var ph = (t * 3.1 + e * 0.37 + sk2 * 0.21) % 1;
            var ex = sxp + (sk2 === 0 ? 30 : 18) + ph * 14, ey = BELT_Y - 62 - ph * 16 + Math.sin(ph * 9) * 4;
            ctx.strokeStyle = 'rgba(255,210,120,' + (1 - ph).toFixed(2) + ')'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + 2, ey - 3); ctx.stroke();
          }
        }
      }
    }

    /* ---------- vehicles rolling to the sale point ---------- */
    for (var qi = 0; qi < line.queue.length; qi++) {
      var it = line.queue[qi];
      var pr = 1 - Math.max(0, Math.min(1, it.remain / D.SIM.SALE_TRANSIT));
      var qx = lerp(456, SALE_X - 12, ease(pr));
      Art.drawFit(ctx, D.VEH[it.model], { tier: it.tier, cx: qx, cy: BELT_Y - 31, w: 104, h: 58, t: t });
      /* price bubble */
      var bpx = qx + 2, bpy = 158 - Math.sin(pr * Math.PI) * 4;
      ctx.fillStyle = '#f6ecd8'; rr(ctx, bpx - 19, bpy - 9, 38, 17, 7); ctx.fill();
      ctx.strokeStyle = '#141a1f'; ctx.lineWidth = 1.6; ctx.stroke();
      txt(ctx, '→ $', bpx, bpy, 8.5, '#1f6a45', 'center', 800);
    }

    /* ---------- tiny workers ---------- */
    function worker(wx, wy, phase, flip) {
      ctx.save(); ctx.translate(wx, wy); ctx.scale(flip ? -1 : 1, 1);
      var step = motion ? Math.sin(phase) * 1.6 : 0;
      ctx.fillStyle = '#2c3942'; ctx.fillRect(-4, -9, 3.4, 9 + step * 0.2); ctx.fillRect(1, -9, 3.4, 9 - step * 0.2);
      rr(ctx, -6, -23, 12, 15, 4); ctx.fillStyle = '#d97b2c'; ctx.fill();
      ctx.fillStyle = '#f6ecd8'; ctx.fillRect(-6, -17, 12, 2.2);
      ctx.fillStyle = '#f0c9a0'; ctx.beginPath(); ctx.arc(0, -27, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3b4954'; ctx.beginPath(); ctx.arc(0, -28.5, 4.8, Math.PI, 0); ctx.fill(); ctx.fillRect(-6, -29.5, 9, 2);
      /* arm with hammer */
      var swing = motion ? Math.sin(phase * 2.2) * 0.9 : -0.4;
      ctx.save(); ctx.translate(4, -19); ctx.rotate(-0.5 + swing);
      ctx.strokeStyle = '#f0c9a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, 0); ctx.stroke();
      ctx.fillStyle = '#3b4954'; ctx.fillRect(8, -3.5, 6, 7);
      ctx.restore();
      ctx.restore();
    }
    if (motion || true) {
      for (var ws = 0; ws < nSt; ws++) {
        var wt = line.stations[ws];
        if (wt && wt.p < stages[ws] - 0.02) {
          var wxp = ST_X[ws] + (ws % 2 ? -34 : 34);
          worker(wxp, BELT_Y + 2, t * 6 + ws, ws % 2 === 0);
        }
      }
    }
    /* roaming cart worker on the back walkway */
    if (motion && active) {
      var cartX = 70 + ((t * 16) % 430);
      worker(cartX, 178, t * 9, true);
      ctx.fillStyle = '#3b4954'; rr(ctx, cartX + 8, 164, 24, 12, 3); ctx.fill();
      ctx.fillStyle = '#e0a83a'; ctx.beginPath(); ctx.arc(cartX + 14, 178, 3, 0, Math.PI * 2); ctx.arc(cartX + 27, 178, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#52626e'; ctx.fillRect(cartX + 12, 159, 15, 6);
    }

    /* warning strip if the line is slow */
    if (slow && line.model && line.stations.some(function (x) { return !!x; })) {
      rr(ctx, W / 2 - 96, 200, 192, 18, 6); ctx.fillStyle = 'rgba(178,58,46,0.92)'; ctx.fill();
      var msg = (spInfo.powerF < 0.999 ? 'LOW POWER · ' : '') + (spInfo.crewF < 0.999 ? 'SHORT CREW · ' : '');
      txt(ctx, (msg + 'LINE AT ' + Math.round(speed * 100) + '%').replace(/^ · | · $/, ''), W / 2, 209.5, 8.5, '#fff3e0', 'center', 800);
    }

    /* ---------- floating sale pops ---------- */
    var nowS = nowMs / 1000;
    for (var pi = this.pops.length - 1; pi >= 0; pi--) {
      var p = this.pops[pi], age = nowS - p.born;
      if (age > 1.8) { this.pops.splice(pi, 1); continue; }
      var a = age < 0.15 ? age / 0.15 : 1 - Math.max(0, (age - 0.9) / 0.9);
      var yy = p.y - age * 26;
      ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.font = '800 15px Georgia, "Iowan Old Style", "Palatino Linotype", serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(14,24,34,0.85)'; ctx.strokeText(p.text, p.x, yy);
      ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, yy);
      ctx.restore();
    }
  };

  /* ============================ Title scene ============================ */
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function drawTitleScene(canvas, nowMs, opts) {
    opts = opts || {};
    var ctx = canvas.getContext('2d');
    var cw = canvas.clientWidth || 0, ch = canvas.clientHeight || 0;
    if (!cw || !ch) return;
    var dpr = Math.min(2, root.devicePixelRatio || 1);
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var t = nowMs / 1000, motion = opts.motion !== false;
    var g = ctx.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, '#0c1a2a'); g.addColorStop(0.55, '#152a42'); g.addColorStop(1, '#1d3550');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    /* blueprint grid */
    ctx.strokeStyle = 'rgba(246,236,216,0.05)'; ctx.lineWidth = 1;
    for (var gx = 0; gx < cw; gx += 36) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, ch); ctx.stroke(); }
    for (var gy = 0; gy < ch; gy += 36) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cw, gy); ctx.stroke(); }

    var sunX = cw > 760 ? cw * 0.72 : cw * 0.5, sunY = ch * (cw > 760 ? 0.34 : 0.27), sunR = Math.min(cw, ch) * (cw > 760 ? 0.26 : 0.3);
    /* sun disc with rings */
    ctx.fillStyle = 'rgba(201,86,42,0.16)'; ctx.beginPath(); ctx.arc(sunX, sunY, sunR * 1.32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9562a'; ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(142,52,23,0.55)';
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0.1, Math.PI * 0.9); ctx.lineTo(sunX, sunY); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(246,236,216,0.2)'; ctx.lineWidth = 2; ctx.setLineDash([4, 10]);
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR * 0.72, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(246,236,216,0.14)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(sunX - sunR * 1.5, sunY); ctx.lineTo(sunX + sunR * 1.5, sunY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sunX, sunY - sunR * 1.5); ctx.lineTo(sunX, sunY + sunR * 1.5); ctx.stroke();

    /* stars */
    for (var i = 0; i < 46; i++) {
      var sx = hash(i) * cw, sy = hash(i + 50) * ch * 0.62;
      var tw = motion ? 0.45 + 0.4 * Math.sin(t * (0.6 + hash(i + 9) * 1.4) + i) : 0.6;
      var r = 1 + hash(i + 3) * 1.8;
      ctx.fillStyle = 'rgba(246,236,216,' + (tw * 0.8).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    /* a few cross sparkles */
    function sparkle(x, y, s, col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s); ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s); ctx.fill();
    }
    sparkle(cw * 0.14, ch * 0.2, 9, 'rgba(246,236,216,0.8)');
    sparkle(cw * 0.86, ch * 0.16, 7, '#e0a83a');
    sparkle(cw * 0.08, ch * 0.44, 5, 'rgba(201,86,42,0.9)');

    /* searchlight beams */
    var beamA = motion ? Math.sin(t * 0.35) * 0.16 : 0.05;
    [[0, 1, 0.055], [cw, -1, 0.05]].forEach(function (b, bi) {
      ctx.save(); ctx.translate(b[0], ch); ctx.rotate((bi ? 0.36 : -0.36) + beamA * b[1]);
      var grad = ctx.createLinearGradient(0, 0, 0, -ch * 1.15);
      grad.addColorStop(0, 'rgba(246,236,216,' + b[2] * 2.4 + ')'); grad.addColorStop(1, 'rgba(246,236,216,0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-70, -ch * 1.2); ctx.lineTo(70, -ch * 1.2); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    });

    /* factory skyline */
    var baseY = ch * 0.8;
    ctx.fillStyle = '#0f2035';
    ctx.fillRect(0, baseY, cw, ch - baseY);
    var roofs = [[0, 0.16, 0.06], [0.13, 0.2, 0.1], [0.3, 0.18, 0.04], [0.75, 0.22, 0.09], [0.9, 0.16, 0.05]];
    roofs.forEach(function (r) {
      var rx = r[0] * cw, rw = r[1] * cw, rh = r[2] * ch;
      ctx.beginPath(); ctx.moveTo(rx, baseY); ctx.lineTo(rx, baseY - rh); ctx.lineTo(rx + rw / 2, baseY - rh - rw * 0.18); ctx.lineTo(rx + rw, baseY - rh); ctx.lineTo(rx + rw, baseY); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0f2035';
    });
    /* chimneys and smoke */
    [[0.1, 0.34], [0.24, 0.28], [0.82, 0.36], [0.94, 0.26]].forEach(function (c, ci) {
      var cx = c[0] * cw, ctop = ch - c[1] * ch * 1.15;
      ctx.fillStyle = '#0e1e32'; ctx.fillRect(cx - 9, ctop, 18, baseY - ctop + 4);
      ctx.fillRect(cx - 13, ctop - 5, 26, 9);
      for (var k = 0; k < 4; k++) {
        var ph = motion ? ((t * 0.16 + k * 0.25 + ci * 0.13) % 1) : k * 0.25;
        ctx.fillStyle = 'rgba(246,236,216,' + (0.11 * (1 - ph)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(cx + ph * 46 + Math.sin(k + ci) * 8, ctop - 12 - ph * 90, 8 + ph * 26, 0, Math.PI * 2); ctx.fill();
      }
    });
    /* lit windows */
    for (var w = 0; w < 34; w++) {
      var wx = (0.03 + hash(w + 7) * 0.94) * cw, wy = baseY - 12 - Math.floor(hash(w + 30) * 4) * 15;
      var lit = hash(w + 80) > 0.35;
      ctx.fillStyle = lit ? '#e0a83a' : '#1b3049';
      ctx.fillRect(wx, wy, 8, 6);
    }

    /* hero vehicle: a Panzer IV Mk II on the factory apron */
    var v = D.VEH.panzer4;
    var b = Art.bounds(v, 2);
    var targetW = cw > 760 ? Math.min(cw * 0.44, 620) : cw * 0.78;
    var s = targetW / b.w;
    var tankX = cw > 760 ? cw * 0.62 : cw * 0.5, tankY = ch * (cw > 760 ? 0.8 : 0.74);
    /* apron line */
    ctx.fillStyle = 'rgba(10,18,28,0.55)'; ctx.fillRect(0, tankY - 6, cw, 8);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 10;
    Art.drawVehicle(ctx, v, { tier: 2, x: tankX - (b.x + b.w / 2) * s, y: tankY - (b.y + b.h) * s, scale: s, t: t, facing: -1, smoke: motion });
    ctx.restore();

    /* dark fade at top and bottom for text */
    var topFade = ctx.createLinearGradient(0, 0, 0, ch * 0.42);
    topFade.addColorStop(0, 'rgba(9,18,29,0.9)'); topFade.addColorStop(1, 'rgba(9,18,29,0)');
    ctx.fillStyle = topFade; ctx.fillRect(0, 0, cw, ch * 0.42);
    var botFade = ctx.createLinearGradient(0, ch * 0.72, 0, ch);
    botFade.addColorStop(0, 'rgba(9,18,29,0)'); botFade.addColorStop(1, 'rgba(9,18,29,0.92)');
    ctx.fillStyle = botFade; ctx.fillRect(0, ch * 0.72, cw, ch * 0.28);
  }

  root.ArsenalView = { FactoryView: FactoryView, drawTitleScene: drawTitleScene };
})(typeof window !== 'undefined' ? window : globalThis);
