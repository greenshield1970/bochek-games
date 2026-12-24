/* Arsenal: WW2 Tank Factory — code-drawn art.
   Every vehicle is drawn on a 2D canvas from shapes. Tiers add armor, bigger guns and markings.
   Origin (0,0) is the ground / water line at the center of the vehicle. It faces right. */
(function (root) {
  'use strict';
  var D = root.ArsenalData;
  var NATIONS = D ? D.NATIONS : {};
  var INK = '#141a1f';
  var Art = {};

  function rr(ctx, x, y, w, h, r) {
    if (typeof r === 'number') r = [r, r, r, r];
    var m = Math.min(Math.abs(w), Math.abs(h)) / 2;
    var tl = Math.min(r[0], m), tr = Math.min(r[1], m), br = Math.min(r[2], m), bl = Math.min(r[3], m);
    ctx.beginPath();
    ctx.moveTo(x + tl, y);
    ctx.lineTo(x + w - tr, y); ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
    ctx.lineTo(x + w, y + h - br); ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    ctx.lineTo(x + bl, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
    ctx.lineTo(x, y + tl); ctx.quadraticCurveTo(x, y, x + tl, y);
    ctx.closePath();
  }
  function fillStroke(ctx, fill, lw) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (lw !== 0) { ctx.strokeStyle = INK; ctx.lineWidth = lw || 2.4; ctx.stroke(); }
  }
  function circle(ctx, x, y, r, fill, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    fillStroke(ctx, fill, lw);
  }
  function rect(ctx, x, y, w, h, fill, lw) {
    ctx.beginPath(); ctx.rect(x, y, w, h); fillStroke(ctx, fill, lw);
  }
  function poly(ctx, pts, fill, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    fillStroke(ctx, fill, lw);
  }
  function line(ctx, x1, y1, x2, y2, color, lw) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = color || INK; ctx.lineWidth = lw || 2; ctx.stroke();
  }
  function grad(ctx, yTop, yBot, top, bot) {
    var g = ctx.createLinearGradient(0, yTop, 0, yBot);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    return g;
  }
  function star(ctx, cx, cy, r, fill, lw) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var rad = i % 2 ? r * 0.42 : r;
      var x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    fillStroke(ctx, fill, lw === undefined ? 1 : lw);
  }

  /* Small, neutral national marks (no political symbols). */
  function drawMark(ctx, nation, x, y, r) {
    ctx.save();
    if (nation === 'germany') {
      rr(ctx, x - r, y - r, r * 2, r * 2, r * 0.25); ctx.fillStyle = '#f2eee2'; ctx.fill();
      ctx.fillStyle = '#1c1f22';
      ctx.fillRect(x - r * 0.95, y - r * 0.3, r * 1.9, r * 0.6);
      ctx.fillRect(x - r * 0.3, y - r * 0.95, r * 0.6, r * 1.9);
    } else if (nation === 'ussr') {
      star(ctx, x, y, r * 1.15, '#c9402f', 1.4);
    } else if (nation === 'usa') {
      circle(ctx, x, y, r, '#2f4d7a', 1.2);
      star(ctx, x, y, r * 0.95, '#f4efe2', 0);
    } else if (nation === 'uk') {
      circle(ctx, x, y, r, '#2f4d7a', 1.2);
      circle(ctx, x, y, r * 0.62, '#f4efe2', 1);
      circle(ctx, x, y, r * 0.3, '#c9402f', 0);
    } else if (nation === 'france') {
      circle(ctx, x, y, r, '#2f4d7a', 1.2);
      ctx.fillStyle = '#f4efe2'; ctx.fillRect(x - r * 0.28, y - r * 0.85, r * 0.56, r * 1.7);
      ctx.fillStyle = '#c9402f'; ctx.fillRect(x + r * 0.28, y - r * 0.85, r * 0.5, r * 1.7);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    } else if (nation === 'japan') {
      circle(ctx, x, y, r, '#f4efe2', 1.2);
      circle(ctx, x, y, r * 0.55, '#c9402f', 0);
    } else if (nation === 'italy') {
      circle(ctx, x, y, r, '#3b8a5a', 1.2);
      ctx.fillStyle = '#f4efe2'; ctx.fillRect(x - r * 0.28, y - r * 0.85, r * 0.56, r * 1.7);
      ctx.fillStyle = '#c9402f'; ctx.fillRect(x + r * 0.28, y - r * 0.85, r * 0.5, r * 1.7);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  Art.drawMark = drawMark;

  /* ============================ TANKS ============================ */
  function tankBodyPath(ctx, L, ht, hb, nose, tail) {
    var hw2 = L / 2;
    var r = 5;
    ctx.beginPath();
    ctx.moveTo(-hw2, hb);
    /* rear */
    if (tail === 'round') {
      ctx.quadraticCurveTo(-hw2 - 3, ht + (hb - ht) * 0.35, -hw2 + 5, ht);
    } else if (tail === 'boat') {
      ctx.lineTo(-hw2 + 7, ht);
    } else {
      ctx.lineTo(-hw2, ht);
    }
    /* top edge to the front */
    if (nose === 'slope') {
      ctx.lineTo(hw2 - 17, ht);
      ctx.lineTo(hw2 - 2, ht + (hb - ht) * 0.36);
      ctx.lineTo(hw2, hb);
    } else if (nose === 'pike') {
      ctx.lineTo(hw2 - 24, ht);
      ctx.lineTo(hw2, ht + (hb - ht) * 0.52);
      ctx.lineTo(hw2 - 5, hb);
    } else if (nose === 'round') {
      ctx.lineTo(hw2 - 8, ht);
      ctx.quadraticCurveTo(hw2 + 3, ht + (hb - ht) * 0.25, hw2, hb - 2);
      ctx.quadraticCurveTo(hw2 - 1, hb, hw2 - 7, hb);
    } else {
      ctx.lineTo(hw2 - 2, ht + 2);
      ctx.lineTo(hw2, ht + 5);
      ctx.lineTo(hw2, hb);
    }
    ctx.lineTo(-hw2 + (tail === 'round' ? 1 : 0), hb);
    ctx.closePath();
  }

  function drawTank(ctx, v, tier, o) {
    var a = v.art;
    var p = NATIONS[v.nation];
    var t = tier || 1;
    var L = a.len, hw2 = L / 2;
    var wr = (a.wr || 8.5) + (a.wideTracks ? 0.8 : 0) + (t >= 3 ? 0.4 : 0);
    var trackH = wr * 2 + 3;
    var hb = -trackH + 2;
    var hh = a.hh + (t >= 2 ? 1.5 : 0) + (t >= 3 ? 1.5 : 0);
    var ht = hb - hh;
    var tt = o && o.t ? o.t : 0;

    /* soft ground shadow */
    ctx.save();
    ctx.fillStyle = 'rgba(10,14,18,0.28)';
    ctx.beginPath(); ctx.ellipse(0, 1.5, L * 0.54, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    /* ---- tracks ---- */
    rr(ctx, -hw2 - 5, -trackH, L + 10, trackH + 1, trackH / 2);
    fillStroke(ctx, '#252b30', 2.6);
    rr(ctx, -hw2 - 1, -trackH + 3, L + 2, trackH - 6, (trackH - 6) / 2);
    ctx.fillStyle = '#343c43'; ctx.fill();
    /* track link ticks */
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1.4;
    for (var tx = -hw2 + 6; tx < hw2 - 2; tx += 9) {
      ctx.beginPath(); ctx.moveTo(tx, -trackH + 1.5); ctx.lineTo(tx, -trackH + 4.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx, -6.4); ctx.lineTo(tx, -2.2); ctx.stroke();
    }
    /* drive sprocket and idler */
    circle(ctx, hw2 - wr * 0.55, -wr - 2, wr * 0.78, '#4a545c', 2);
    circle(ctx, -hw2 + wr * 0.55, -wr - 2, wr * 0.72, '#4a545c', 2);
    /* road wheels */
    var n = a.wheels || 6;
    var x0 = -hw2 + wr + 7, x1 = hw2 - wr - 7;
    for (var i = 0; i < n; i++) {
      var wx = n === 1 ? 0 : x0 + (x1 - x0) * i / (n - 1);
      if (a.interleaved) {
        circle(ctx, wx + 2.5, -wr - 1, wr * 0.9, '#2f363c', 1.8);
      }
      circle(ctx, wx, -wr - 2.2, wr * 0.86, '#3d464d', 2);
      circle(ctx, wx, -wr - 2.2, wr * 0.4, '#5a656d', 1.2);
      circle(ctx, wx, -wr - 2.2, wr * 0.14, '#20262b', 0);
    }

    /* ---- armored full skirts (Matilda, Churchill) ---- */
    if (a.skirt) {
      rr(ctx, -hw2 - 4, -trackH - 1, L + 8, trackH - wr + 2, 4);
      fillStroke(ctx, p.dark, 2.4);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.2;
      for (var sx = -hw2 + 10; sx < hw2; sx += 20) { ctx.beginPath(); ctx.moveTo(sx, -trackH + 2); ctx.lineTo(sx, -wr - 4); ctx.stroke(); }
    }

    /* ---- hull ---- */
    tankBodyPath(ctx, L, ht, hb, a.nose || 'slope', a.tail || 'flat');
    ctx.fillStyle = grad(ctx, ht, hb, p.light, p.base);
    ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
    /* lower hull shade */
    ctx.save();
    tankBodyPath(ctx, L, ht, hb, a.nose || 'slope', a.tail || 'flat');
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(-hw2 - 4, hb - hh * 0.28, L + 8, hh * 0.4);
    /* camo band for higher tiers */
    if (t >= 2) {
      ctx.fillStyle = p.dark; ctx.globalAlpha = t >= 3 ? 0.5 : 0.36;
      ctx.beginPath();
      ctx.moveTo(-hw2 * 0.55, ht - 2); ctx.lineTo(-hw2 * 0.25, ht - 2); ctx.lineTo(-hw2 * 0.42, hb + 2); ctx.lineTo(-hw2 * 0.72, hb + 2); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hw2 * 0.16, ht - 2); ctx.lineTo(hw2 * 0.44, ht - 2); ctx.lineTo(hw2 * 0.28, hb + 2); ctx.lineTo(hw2 * 0.0, hb + 2); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      if (t >= 3) {
        ctx.fillStyle = '#f1ead8'; ctx.globalAlpha = 0.75;
        ctx.fillRect(-hw2 * 0.1, ht, hw2 * 0.16, hb - ht);
        ctx.globalAlpha = 1;
      }
    }
    /* panel line + rivets */
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-hw2 + 6, ht + (hb - ht) * 0.52); ctx.lineTo(hw2 - 12, ht + (hb - ht) * 0.52); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (var rx = -hw2 + 10; rx < hw2 - 10; rx += 12) {
      ctx.beginPath(); ctx.arc(rx, ht + (hb - ht) * 0.62, 1.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    /* front light and tow hook */
    rect(ctx, hw2 - (a.nose === 'slope' ? 16 : 8), ht + 2, 6, 4.5, '#f3df9c', 1.4);
    line(ctx, hw2 - 1, hb - 2, hw2 + 4, hb - 2, INK, 2.4);
    /* exhausts at the rear */
    rect(ctx, -hw2 - 1, ht + 1, 8, 4.5, '#3a3f44', 1.6);
    if (o && o.smoke) {
      for (var k = 0; k < 3; k++) {
        var ph = (tt * 1.7 + k * 0.37 + (v.id.length % 5) * 0.13) % 1;
        ctx.fillStyle = 'rgba(230,230,225,' + (0.34 * (1 - ph)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(-hw2 - 4 - ph * 18, ht - 2 - ph * 16, 3 + ph * 6, 0, Math.PI * 2); ctx.fill();
      }
    }

    /* ---- extra side armor for Mk II and Mk III ---- */
    if (t >= 2 && !a.skirt) {
      var plateTop = -trackH + 3, plateH = t >= 3 ? trackH - wr - 3 : trackH - wr - 6;
      var panels = 3;
      for (var pi = 0; pi < panels; pi++) {
        var pw = (L * 0.74) / panels - 3;
        var px = -hw2 * 0.82 + pi * (pw + 3.5);
        if (t < 3 && pi === 0) continue;
        rr(ctx, px, plateTop, pw, plateH, 2.5);
        fillStroke(ctx, pi % 2 ? p.dark : p.base, 2);
        circle(ctx, px + 5, plateTop + 4, 1.3, 'rgba(255,255,255,0.35)', 0);
        circle(ctx, px + pw - 5, plateTop + 4, 1.3, 'rgba(255,255,255,0.35)', 0);
      }
    }
    /* spare track links on the glacis for Mk III */
    if (t >= 3) {
      for (var sl = 0; sl < 3; sl++) {
        rr(ctx, hw2 - 26 + sl * 7, ht + 1.5 + sl * 2.2, 6, 9, 1.6);
        fillStroke(ctx, '#2c3338', 1.4);
      }
    }

    /* twin hull gun (Char B1, M3 Lee) */
    if (a.hullGun) {
      var gx = -hw2 + L * a.hullGun.x;
      var gy = ht + hh * 0.4;
      rr(ctx, gx - 8, gy - 6, 15, 12, 3); fillStroke(ctx, p.dark, 2.2);
      rect(ctx, gx + 5, gy - 2.4, a.hullGun.len, 4.8, '#4a535a', 2);
      if (t >= 2) rect(ctx, gx + 5 + a.hullGun.len - 5, gy - 3.6, 6, 7.2, '#394147', 1.6);
    }

    /* ---- turret / casemate ---- */
    var tu = a.turret;
    var cx = -hw2 + L * tu.x;
    var tw = tu.w + (tu.shape === 'casemate' ? 0 : (t >= 2 ? 5 : 0) + (t >= 3 ? 5 : 0));
    var th = tu.h + (tu.shape === 'casemate' ? 0 : (t >= 2 ? 2 : 0) + (t >= 3 ? 2 : 0));
    var gunY, gunX, gl = a.gun.len * (t === 1 ? 1 : (t === 2 ? 1.14 : 1.28));
    var gc = a.gun.cal + (t >= 2 ? 0.4 : 0) + (t >= 3 ? 0.4 : 0);

    if (tu.shape === 'casemate') {
      /* low fixed fighting room, gun in the front plate */
      var cTop = ht - th;
      ctx.beginPath();
      ctx.moveTo(cx - tw / 2, ht + 1);
      ctx.lineTo(cx - tw / 2 + 5, cTop + 2);
      ctx.lineTo(cx + tw / 2 - 15, cTop);
      ctx.lineTo(cx + tw / 2 - 3, ht - th * 0.55);
      ctx.lineTo(cx + tw / 2 + 3, ht + 1);
      ctx.closePath();
      ctx.fillStyle = grad(ctx, cTop, ht, p.light, p.base); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
      /* roof hatch */
      rr(ctx, cx - tw * 0.2, cTop - 3, tw * 0.3, 5, 2); fillStroke(ctx, p.dark, 2);
      if (t >= 2) { rr(ctx, cx - tw * 0.42, cTop - 4, 9, 6, 2); fillStroke(ctx, '#4b565d', 1.8); }
      if (t >= 3) {
        rr(ctx, cx - tw / 2 - 2, cTop + 6, 8, th * 0.5, 2); fillStroke(ctx, p.dark, 1.8);
      }
      gunX = cx + tw / 2 - 12; gunY = ht - th * 0.52;
      rr(ctx, gunX - 8, gunY - 8, 16, 16, 4); fillStroke(ctx, p.dark, 2.2);
    } else {
      var baseY = ht + 1;
      var topY = ht - th;
      if (tu.shape === 'round' || tu.shape === 'dome') {
        var bigR = tu.shape === 'dome' ? tw * 0.5 : tw * 0.38;
        ctx.beginPath();
        ctx.moveTo(cx - tw / 2, baseY);
        ctx.lineTo(cx - tw / 2, baseY - th * 0.35);
        ctx.bezierCurveTo(cx - tw / 2, topY, cx - tw * 0.28, topY - (tu.shape === 'dome' ? 2 : 0), cx, topY - (tu.shape === 'dome' ? 2 : 0));
        ctx.bezierCurveTo(cx + tw * 0.28, topY - (tu.shape === 'dome' ? 2 : 0), cx + tw / 2, topY, cx + tw / 2, baseY - th * 0.35);
        ctx.lineTo(cx + tw / 2, baseY);
        ctx.closePath();
      } else if (tu.shape === 'huge') {
        rr(ctx, cx - tw / 2, topY, tw, th + 1, [10, 8, 3, 3]);
      } else if (tu.shape === 'long') {
        ctx.beginPath();
        ctx.moveTo(cx - tw / 2, baseY);
        ctx.lineTo(cx - tw / 2, topY + 3);
        ctx.lineTo(cx - tw / 2 + 3, topY);
        ctx.lineTo(cx + tw / 2 - 3, topY);
        ctx.lineTo(cx + tw / 2, topY + 3);
        ctx.lineTo(cx + tw / 2, baseY);
        ctx.closePath();
      } else if (tu.shape === 'panther') {
        rr(ctx, cx - tw / 2, topY, tw, th + 1, [tw * 0.34, 6, 3, 3]);
      } else if (tu.shape === 'open') {
        rr(ctx, cx - tw / 2, topY + 4, tw, th - 3, [3, 3, 3, 3]);
      } else if (tu.shape === 'small') {
        rr(ctx, cx - tw / 2, topY + 2, tw, th - 1, [5, 5, 2, 2]);
      } else {
        rr(ctx, cx - tw / 2, topY, tw, th + 1, [5, 5, 2, 2]);
      }
      ctx.fillStyle = grad(ctx, topY, baseY, p.light, p.base); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
      if (tu.shape === 'open') {
        rr(ctx, cx - tw / 2 + 4, topY + 5.5, tw - 8, 5.5, 2.5); fillStroke(ctx, '#1e2429', 1.8);
        line(ctx, cx - tw / 2 + 3, topY + 4.5, cx + tw / 2 - 3, topY + 4.5, INK, 2.4);
      }
      /* camo band on turret */
      if (t >= 2) {
        ctx.save();
        rr(ctx, cx - tw / 2, topY, tw, th + 1, tu.shape === 'round' ? [tw * 0.3, tw * 0.3, 2, 2] : 4); ctx.clip();
        ctx.fillStyle = p.dark; ctx.globalAlpha = 0.34;
        ctx.beginPath(); ctx.moveTo(cx - tw * 0.2, topY - 2); ctx.lineTo(cx + tw * 0.08, topY - 2); ctx.lineTo(cx - tw * 0.06, baseY + 2); ctx.lineTo(cx - tw * 0.34, baseY + 2); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      /* cupola (bigger on higher tiers) */
      var cupW = 11 + (t >= 2 ? 3 : 0) + (t >= 3 ? 3 : 0);
      var cupX = cx + tw * (tu.shape === 'open' ? -0.22 : 0.1);
      rr(ctx, cupX - cupW / 2, topY - 5.5, cupW, 6, 2.5); fillStroke(ctx, p.dark, 2);
      if (t >= 3) circle(ctx, cupX, topY - 5, 2.2, '#f3df9c', 1.2);
      /* rear stowage box (Mk II+) */
      if (t >= 2) {
        rr(ctx, cx - tw / 2 - (t >= 3 ? 12 : 8), baseY - th * 0.62, t >= 3 ? 11 : 8, th * 0.46, 2);
        fillStroke(ctx, t >= 3 ? '#5e6a5e' : p.dark, 1.8);
      }
      /* front extra armor block (Mk III) */
      if (t >= 3) {
        rr(ctx, cx + tw / 2 - 6, topY + 4, 8, th * 0.62, 2); fillStroke(ctx, p.dark, 1.8);
      }
      /* antenna on Mk III */
      if (t >= 3) { line(ctx, cx - tw / 2 + 5, topY, cx - tw / 2 - 2, topY - 20, INK, 1.8); circle(ctx, cx - tw / 2 - 2, topY - 20, 2, p.accent, 1); }

      gunX = cx + tw / 2 - 3; gunY = ht - th * 0.5;
      /* mantlet */
      rr(ctx, gunX - 5, gunY - 8.5, 13, 17, 4.5); fillStroke(ctx, p.dark, 2.2);
    }

    /* gun barrel */
    rect(ctx, gunX + 4, gunY - gc / 2, gl, gc, grad(ctx, gunY - gc / 2, gunY + gc / 2, '#6a757c', '#3e474e'), 2);
    /* muzzle brake */
    if (a.gun.brake || t >= 2) {
      var mbW = 6 + (t >= 3 ? 2 : 0);
      rr(ctx, gunX + 4 + gl - 3, gunY - gc / 2 - 1.8, mbW, gc + 3.6, 2);
      fillStroke(ctx, '#3d464d', 1.8);
      line(ctx, gunX + 4 + gl + 0.5, gunY - gc / 2 - 1, gunX + 4 + gl + 0.5, gunY + gc / 2 + 1, 'rgba(0,0,0,0.55)', 1.2);
    }
    /* coax gun (Maus) */
    if (a.feat && a.feat.indexOf('coax') >= 0) {
      rect(ctx, gunX + 4, gunY + 6, gl * 0.62, 3.4, '#4a535a', 1.6);
    }
    /* national mark on the hull side */
    drawMark(ctx, v.nation, -hw2 * 0.52, ht + hh * 0.46, Math.max(4.2, Math.min(6.5, hh * 0.2)));
  }
  Art.drawTank = drawTank;

  /* ============================ AIRCRAFT ============================ */
  function planeBodyPath(ctx, L, bh, cy, nose) {
    var x0 = -L / 2, x1 = L / 2;
    ctx.beginPath();
    ctx.moveTo(x0, cy - bh * 0.1);
    ctx.quadraticCurveTo(x0 + L * 0.16, cy - bh * 0.6, x0 + L * 0.42, cy - bh * 0.56);
    ctx.lineTo(x1 - 24, cy - bh * 0.5);
    if (nose === 'inline') {
      ctx.quadraticCurveTo(x1 - 10, cy - bh * 0.46, x1 - 4, cy - bh * 0.16);
      ctx.lineTo(x1, cy);
    } else if (nose === 'radial') {
      ctx.quadraticCurveTo(x1 + 1, cy - bh * 0.48, x1 + 1, cy + bh * 0.12);
    } else if (nose === 'jet') {
      ctx.lineTo(x1, cy - bh * 0.16);
      ctx.quadraticCurveTo(x1 + 2, cy, x1, cy + bh * 0.16);
    } else {
      ctx.quadraticCurveTo(x1 + 3, cy - bh * 0.32, x1 + 1, cy + bh * 0.22);
    }
    ctx.lineTo(x1 - 22, cy + bh * 0.5);
    ctx.quadraticCurveTo(x0 + L * 0.42, cy + bh * 0.56, x0 + L * 0.28, cy + bh * 0.36);
    ctx.lineTo(x0, cy + bh * 0.14);
    ctx.closePath();
  }

  function drawProp(ctx, x, cy, r, t, blades) {
    ctx.save();
    ctx.fillStyle = 'rgba(35,42,48,0.20)';
    ctx.beginPath(); ctx.ellipse(x + 2, cy, 3.4, r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,26,31,0.55)'; ctx.lineWidth = 2.2;
    var n = blades || 3;
    for (var i = 0; i < n; i++) {
      var a = (t || 0) * 14 + i * Math.PI * 2 / n;
      var dy = Math.cos(a) * r;
      ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x + 1.5, cy + dy); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlane(ctx, v, tier, o) {
    var a = v.art;
    var p = NATIONS[v.nation];
    var t = tier || 1;
    var tt = o && o.t ? o.t : 0;
    var L = a.len, bh = a.bh, hw2 = L / 2;
    var cy = -24 - bh * 0.5 - (a.engines >= 4 ? 4 : 0);
    var wing = a.wing;
    var rootX = -hw2 + L * wing.pos;
    var drop = wing.span * 0.52;
    var store = t >= 2 ? (t >= 3 ? 2 : 1) : 0;

    /* shadow on the apron */
    ctx.save();
    ctx.fillStyle = 'rgba(10,14,18,0.24)';
    ctx.beginPath(); ctx.ellipse(0, 2, L * 0.5, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    /* far wing tip peeking out above the fuselage */
    ctx.save();
    ctx.fillStyle = p.dark; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rootX - L * 0.06, cy - bh * 0.42);
    ctx.lineTo(rootX + L * 0.16, cy - bh * 0.5);
    ctx.lineTo(rootX + L * 0.08, cy - bh * 0.76);
    ctx.lineTo(rootX - L * 0.1, cy - bh * 0.68);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    /* ---- tail fin ---- */
    var finH = (a.tail === 'tall' ? 1.75 : 1.32) * bh + (t >= 3 ? 2.5 : 0);
    var tx = -hw2;
    function oneFin(off) {
      var fx = tx + off;
      ctx.beginPath();
      if (a.tail === 'square') {
        ctx.moveTo(fx + 3, cy - bh * 0.2);
        ctx.lineTo(fx + 10, cy - finH);
        ctx.lineTo(fx + 22, cy - finH + 1);
        ctx.lineTo(fx + 27, cy - bh * 0.36);
      } else if (a.tail === 'tall') {
        ctx.moveTo(fx + 2, cy - bh * 0.2);
        ctx.quadraticCurveTo(fx + 2, cy - finH * 0.8, fx + 12, cy - finH);
        ctx.lineTo(fx + 24, cy - finH + 1);
        ctx.quadraticCurveTo(fx + 26, cy - bh * 0.8, fx + 34, cy - bh * 0.38);
      } else if (a.tail === 'twin') {
        ctx.moveTo(fx + 4, cy - bh * 0.2);
        ctx.quadraticCurveTo(fx + 6, cy - finH * 0.8, fx + 15, cy - finH * 0.9);
        ctx.quadraticCurveTo(fx + 25, cy - finH * 0.8, fx + 27, cy - bh * 0.4);
      } else {
        ctx.moveTo(fx + 2, cy - bh * 0.2);
        ctx.bezierCurveTo(fx + 4, cy - finH * 0.7, fx + 16, cy - finH, fx + 23, cy - finH + 2);
        ctx.bezierCurveTo(fx + 33, cy - finH * 0.6, fx + 36, cy - bh * 0.5, fx + 42, cy - bh * 0.36);
      }
      ctx.closePath();
      ctx.fillStyle = grad(ctx, cy - finH, cy, p.light, p.base); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
    }
    if (a.tail === 'twin') { oneFin(-4); ctx.save(); ctx.globalAlpha = 0.7; oneFin(5); ctx.restore(); oneFin(0); }
    else oneFin(0);
    /* fin flash for the RAF and US stars on the tail */
    if (v.nation === 'uk') {
      ctx.save();
      ctx.fillStyle = '#c9402f'; ctx.fillRect(tx + 8, cy - finH * 0.62, 4, finH * 0.36);
      ctx.fillStyle = '#f4efe2'; ctx.fillRect(tx + 12, cy - finH * 0.62, 4, finH * 0.36);
      ctx.fillStyle = '#2f4d7a'; ctx.fillRect(tx + 16, cy - finH * 0.62, 4, finH * 0.36);
      ctx.restore();
    } else {
      drawMark(ctx, v.nation, tx + 15, cy - finH * 0.48, Math.min(5, finH * 0.14));
    }

    /* ---- horizontal stabilizer ---- */
    ctx.beginPath();
    ctx.moveTo(tx + 6, cy + bh * 0.04);
    ctx.lineTo(tx - 12, cy + bh * 0.1);
    ctx.quadraticCurveTo(tx - 16, cy + bh * 0.2, tx - 10, cy + bh * 0.28);
    ctx.lineTo(tx + 10, cy + bh * 0.24);
    ctx.closePath();
    ctx.fillStyle = p.base; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();

    /* ---- landing gear (behind the wing) ---- */
    function wheel(x, r) {
      circle(ctx, x, -r, r, '#252b30', 2);
      circle(ctx, x, -r, r * 0.42, '#78838a', 1.1);
    }
    if (a.gear === 'spats') {
      /* fixed covered wheels (Stuka, Val) */
      line(ctx, rootX + 4, cy + bh * 0.4, rootX + 2, -14, INK, 3.2);
      ctx.beginPath();
      ctx.moveTo(rootX - 7, -12); ctx.quadraticCurveTo(rootX - 5, -26, rootX + 3, -27);
      ctx.quadraticCurveTo(rootX + 12, -25, rootX + 13, -13);
      ctx.quadraticCurveTo(rootX + 12, -6, rootX + 3, -5);
      ctx.quadraticCurveTo(rootX - 5, -6, rootX - 7, -12);
      ctx.closePath();
      ctx.fillStyle = p.light; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
      wheel(rootX + 3, 5.6);
      wheel(-hw2 + 22, 3.4);
    } else if (a.gear === 'retract') {
      var gx = rootX + 2;
      line(ctx, gx, cy + bh * 0.42, gx - 2, -11, INK, 3.2);
      rr(ctx, gx - 9, -17, 6, 11, 2); fillStroke(ctx, p.dark, 1.6);
      wheel(gx - 2, 6.2);
      if (a.nose === 'jet') {
        line(ctx, hw2 - 30, cy + bh * 0.42, hw2 - 28, -10, INK, 2.8);
        wheel(hw2 - 28, 4.8);
      } else {
        wheel(-hw2 + 22, 3.2);
      }
    }

    /* ---- under-wing stores and wing-tip tanks (Mk II and Mk III) ---- */
    var wtX = rootX + L * 0.1, wtY = cy + bh * 0.22 + drop;
    if (store >= 1) {
      rr(ctx, rootX - L * 0.12, wtY - 2, L * 0.17, 8, 4); fillStroke(ctx, p.dark, 1.9);
      line(ctx, rootX - L * 0.12 + 4, wtY + 2, rootX - L * 0.12 + L * 0.17 - 4, wtY + 2, 'rgba(255,255,255,0.25)', 1.2);
      rr(ctx, wtX - 4, wtY - 2, 5, 14, 2.4); fillStroke(ctx, p.accent === '#f4efe2' ? '#c9562a' : p.accent, 1.5);
      rr(ctx, wtX - 11, wtY + 5, 20, 7.5, 3.7); fillStroke(ctx, '#4b565d', 1.8);
      if (store >= 2) {
        rr(ctx, wtX - 20, wtY + 8, 15, 8.5, 4.2); fillStroke(ctx, p.dark, 1.8);
        rr(ctx, rootX + L * 0.08, wtY + 2, 24, 8, 4); fillStroke(ctx, '#5a655c', 1.8);
      }
    }
    if (a.feat && a.feat.indexOf('torpedo') >= 0 && t >= 2) {
      rr(ctx, rootX - 30, wtY + 5, 50, 8, 4); fillStroke(ctx, '#3d474f', 1.9);
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(rootX - 20, wtY + 7, 26, 1.6);
    }

    /* ---- near wing: a chunky slab seen from the side, wide at the tip ---- */
    ctx.beginPath();
    var wa = rootX - L * 0.18, wb = rootX + L * 0.15;
    var wc = rootX + L * 0.21, wd = rootX - L * 0.03;
    var wy0 = cy + bh * 0.02, wy1 = cy + bh * 0.16 + drop;
    var chordB = wing.style === 'thick' ? 0.22 : (wing.style === 'long' ? 0.21 : 0.18);
    if (wing.style === 'gull') {
      ctx.moveTo(rootX - L * chordB, wy0);
      ctx.lineTo(rootX + L * 0.15, wy0 + bh * 0.06);
      ctx.lineTo(wc, wy1);
      ctx.quadraticCurveTo(wc - 1, wy1 + 10, wd + 4, wy1 + 9);
      ctx.lineTo(rootX - L * 0.03, wy0 + drop * 0.42);
      ctx.lineTo(rootX - L * 0.1, wy0 + drop * 0.46);
      ctx.lineTo(rootX - L * chordB, wy0);
    } else if (wing.style === 'ellipse') {
      ctx.moveTo(wa, wy0);
      ctx.lineTo(wb, wy0 + bh * 0.05);
      ctx.quadraticCurveTo(wc + 12, wy0 + drop * 0.62, wc + 2, wy1 + 2);
      ctx.quadraticCurveTo(rootX + L * 0.04, wy1 + 15, wd - 4, wy1 + 8);
      ctx.quadraticCurveTo(rootX - L * 0.13, wy0 + drop * 0.6, wa, wy0);
    } else {
      ctx.moveTo(rootX - L * chordB, wy0);
      ctx.lineTo(wb, wy0 + bh * 0.05);
      ctx.lineTo(wc, wy1);
      ctx.quadraticCurveTo(rootX + L * 0.1, wy1 + 12, wd, wy1 + 8);
      ctx.quadraticCurveTo(rootX - L * 0.12, wy0 + drop * 0.5, rootX - L * chordB, wy0);
    }
    ctx.fillStyle = grad(ctx, wy0, wy1 + 12, p.light, p.base); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
    /* wing panel line */
    ctx.save();
    ctx.beginPath(); ctx.moveTo(rootX - L * 0.05, wy0 + bh * 0.2); ctx.lineTo(rootX + L * 0.08, wy1 - 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.restore();
    drawMark(ctx, v.nation, rootX + L * 0.035, wy0 + drop * 0.52, wing.style === 'long' ? 6.4 : 5.6);
    if (t >= 3) {
      ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = '#f1ead8';
      ctx.beginPath(); ctx.moveTo(wc - 15, wy1 - 4); ctx.lineTo(wc + 2, wy1 + 2); ctx.lineTo(wc - 2, wy1 + 13); ctx.lineTo(wc - 19, wy1 + 7); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(wc - 25, wy1 - 6); ctx.lineTo(wc - 17, wy1 - 3); ctx.lineTo(wc - 21, wy1 + 8); ctx.lineTo(wc - 29, wy1 + 5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    /* ---- engine pods on the near wing (twin and four-engine planes) ---- */
    if (a.engines >= 2) {
      var count = a.engines >= 4 ? 2 : 1;
      for (var e = 0; e < count; e++) {
        var nx, ny, nw;
        if (count === 2) {
          nx = rootX + (e === 0 ? L * 0.055 : -L * 0.045);
          ny = cy + bh * 0.42 + drop * (e === 0 ? 0.3 : 0.66);
          nw = e === 0 ? 52 : 44;
        } else {
          nx = rootX + L * 0.02;
          ny = cy + bh * 0.42 + drop * 0.4;
          nw = 52;
        }
        rr(ctx, nx - nw * 0.5, ny - bh * 0.4, nw, bh * 0.8, bh * 0.34);
        ctx.fillStyle = grad(ctx, ny - bh * 0.4, ny + bh * 0.4, p.light, p.base); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
        if (a.jets) {
          circle(ctx, nx + nw * 0.5 - 2, ny, bh * 0.3, '#2a3238', 2);
          if (t >= 2) {
            ctx.fillStyle = 'rgba(255,170,70,' + (0.65 + 0.25 * Math.sin(tt * 20 + e)).toFixed(2) + ')';
            ctx.beginPath(); ctx.moveTo(nx - nw * 0.5, ny - 4); ctx.lineTo(nx - nw * 0.5 - 16 - (t >= 3 ? 10 : 0), ny); ctx.lineTo(nx - nw * 0.5, ny + 4); ctx.closePath(); ctx.fill();
          }
        } else {
          circle(ctx, nx + nw * 0.5 - 2, ny, bh * 0.24, '#3d464d', 2);
          drawProp(ctx, nx + nw * 0.5 + 4, ny, bh * 0.88, tt, 3);
        }
      }
    }

    /* ---- fuselage ---- */
    planeBodyPath(ctx, L, bh, cy, a.nose);
    ctx.fillStyle = grad(ctx, cy - bh * 0.6, cy + bh * 0.6, p.light, p.base);
    ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
    /* belly shade + camo patches */
    ctx.save();
    planeBodyPath(ctx, L, bh, cy, a.nose); ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(-hw2, cy + bh * 0.22, L, bh * 0.5);
    if (t >= 2) {
      ctx.fillStyle = p.dark; ctx.globalAlpha = 0.4;
      ctx.beginPath(); ctx.ellipse(-hw2 + L * 0.62, cy - bh * 0.24, L * 0.12, bh * 0.34, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-hw2 + L * 0.38, cy + bh * 0.1, L * 0.1, bh * 0.34, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (t >= 3) {
      ctx.fillStyle = '#f1ead8'; ctx.globalAlpha = 0.8;
      ctx.fillRect(-hw2 + L * 0.22, cy - bh, 7, bh * 2);
      ctx.fillRect(-hw2 + L * 0.3, cy - bh, 4, bh * 2);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    /* nose details */
    if (a.nose === 'inline') {
      if (a.accent === 'nose') {
        ctx.save(); planeBodyPath(ctx, L, bh, cy, a.nose); ctx.clip();
        ctx.fillStyle = p.accent; ctx.fillRect(hw2 - 30, cy - bh, 34, bh * 2); ctx.restore();
      }
      circle(ctx, hw2 + 2, cy, bh * 0.2, p.dark, 2);
      drawProp(ctx, hw2 + 6, cy, bh * 1.35, tt, 3);
    } else if (a.nose === 'radial') {
      circle(ctx, hw2 - 4, cy, bh * 0.46, p.dark, 2.4);
      ctx.fillStyle = p.light; ctx.beginPath(); ctx.arc(hw2 - 4, cy, bh * 0.3, 0, Math.PI * 2); ctx.fill();
      if (a.accent === 'nose') { ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(hw2 - 4, cy, bh * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      drawProp(ctx, hw2 + 3, cy, bh * 1.35, tt, 3);
    } else if (a.nose === 'jet') {
      rect(ctx, hw2 - 26, cy - 4, 28, 8, '#9fc6d2', 2);
    } else if (a.nose === 'glass') {
      ctx.save();
      ctx.beginPath(); ctx.ellipse(hw2 - 13, cy - bh * 0.06, 14, bh * 0.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#9fc6d2'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hw2 - 13, cy - bh * 0.5); ctx.lineTo(hw2 - 13, cy + bh * 0.36); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hw2 - 27, cy - bh * 0.06); ctx.lineTo(hw2 + 1, cy - bh * 0.06); ctx.stroke();
      ctx.restore();
    }

    /* canopy */
    var canX = rootX + L * 0.17, canY = cy - bh * 0.54;
    ctx.beginPath();
    if (a.canopy === 'bubble') {
      ctx.moveTo(canX - 13, canY + 2);
      ctx.quadraticCurveTo(canX - 9, canY - bh * 0.62, canX + 4, canY - bh * 0.6);
      ctx.quadraticCurveTo(canX + 17, canY - bh * 0.52, canX + 20, canY + 2);
      ctx.closePath();
    } else if (a.canopy === 'greenhouse') {
      ctx.moveTo(canX - 20, canY + 3); ctx.lineTo(canX - 15, canY - bh * 0.5); ctx.lineTo(canX + 6, canY - bh * 0.5); ctx.lineTo(canX + 13, canY + 3); ctx.closePath();
    } else if (a.canopy === 'long') {
      ctx.moveTo(canX - 20, canY + 3); ctx.lineTo(canX - 15, canY - bh * 0.42); ctx.lineTo(canX + 8, canY - bh * 0.38); ctx.lineTo(canX + 18, canY + 3); ctx.closePath();
    } else {
      ctx.moveTo(canX - 12, canY + 3); ctx.lineTo(canX - 8, canY - bh * 0.42); ctx.lineTo(canX + 7, canY - bh * 0.4); ctx.lineTo(canX + 14, canY + 3); ctx.closePath();
    }
    ctx.fillStyle = '#a9d3df'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(20,26,31,0.55)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(canX - 3, canY - bh * 0.44); ctx.lineTo(canX - 2, canY + 3); ctx.stroke();
    if (a.canopy === 'greenhouse' || a.canopy === 'long') { ctx.beginPath(); ctx.moveTo(canX + 5, canY - bh * 0.42); ctx.lineTo(canX + 6, canY + 3); ctx.stroke(); }
    /* glass highlight */
    ctx.beginPath(); ctx.moveTo(canX - 7, canY - bh * 0.3); ctx.lineTo(canX + 3, canY - bh * 0.34); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();

    /* special features */
    if (a.feat) {
      if (a.feat.indexOf('scoop') >= 0) { rr(ctx, rootX - 10, cy + bh * 0.44, 30, 8, 3); fillStroke(ctx, p.dark, 2); }
      if (a.feat.indexOf('chin') >= 0) { rr(ctx, hw2 - 30, cy + bh * 0.42, 20, 9, 3); fillStroke(ctx, p.dark, 2); }
      if (a.feat.indexOf('armor') >= 0) { rr(ctx, rootX - 24, cy + bh * 0.36, 50, 7, 3); fillStroke(ctx, '#4a5550', 2); }
      if (a.feat.indexOf('siren') >= 0 && a.gear === 'spats') { circle(ctx, rootX + 11, -16, 3.6, p.accent, 1.6); }
    }
    /* rear fuselage mark */
    drawMark(ctx, v.nation, -hw2 + L * 0.25, cy - bh * 0.06, Math.max(4.4, bh * 0.3));
    /* exhaust stubs */
    ctx.fillStyle = '#2b3237';
    if (a.nose === 'inline' || a.nose === 'glass') { ctx.fillRect(hw2 - 34, cy + bh * 0.12, 9, bh * 0.16); }
  }
  Art.drawPlane = drawPlane;

  /* ============================ WARSHIPS ============================ */
  function drawShip(ctx, v, tier, o) {
    var a = v.art;
    var p = NATIONS[v.nation];
    var sp = p.ship || [p.base, p.dark, p.light];
    var t = tier || 1;
    var tt = o && o.t ? o.t : 0;
    var L = a.len, hw2 = L / 2, hh = a.hh;
    var deck = -hh;

    /* water reflection and wake */
    ctx.save();
    ctx.fillStyle = 'rgba(20,44,64,0.30)';
    ctx.beginPath(); ctx.ellipse(0, 3, hw2 + 14, hh * 0.34 + 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(244,240,226,0.55)';
    for (var w = 0; w < 4; w++) {
      var wx = hw2 - 4 + w * 9 + (w % 2) * 3;
      ctx.beginPath(); ctx.ellipse(wx, 1.5 + (w % 2), 8 - w, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-hw2 - 2 - w * 8, 2 + (w % 2), 8 - w, 1.7, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (var q = 0; q < 5; q++) {
      var ph = (tt * 0.35 + q * 0.23) % 1;
      ctx.fillStyle = 'rgba(244,240,226,' + (0.4 * (1 - ph)).toFixed(2) + ')';
      ctx.beginPath(); ctx.ellipse(hw2 + 4 + ph * 20, 2 + Math.sin(q * 2 + tt * 3) * 1.5, 2.2 + ph * 3, 1.3, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    if (a.kind === 'sub') {
      /* ---- submarine ---- */
      var subTop = -hh * 0.75 - (t >= 2 ? 1 : 0);
      ctx.beginPath();
      ctx.moveTo(-hw2, 2);
      ctx.quadraticCurveTo(-hw2 + 4, subTop, -hw2 + 34, subTop);
      ctx.lineTo(hw2 - 52, subTop);
      ctx.quadraticCurveTo(hw2 - 10, subTop + 1, hw2 + 2, 0);
      ctx.quadraticCurveTo(hw2 - 8, 7, hw2 - 40, 7);
      ctx.lineTo(-hw2 + 22, 7);
      ctx.quadraticCurveTo(-hw2 - 2, 6, -hw2, 2);
      ctx.closePath();
      ctx.fillStyle = grad(ctx, subTop, 7, sp[2], sp[0]); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
      /* waterline shade */
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#14324a';
      ctx.beginPath(); ctx.moveTo(-hw2 + 6, 0); ctx.lineTo(hw2, 0); ctx.lineTo(hw2 - 10, 7); ctx.lineTo(-hw2 + 24, 7); ctx.closePath(); ctx.fill(); ctx.restore();
      /* deck line and drainage slots */
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.4;
      for (var sd = -hw2 + 44; sd < hw2 - 56; sd += 16) { ctx.beginPath(); ctx.moveTo(sd, subTop + 3); ctx.lineTo(sd + 5, subTop + 3); ctx.stroke(); }
      /* conning tower */
      var tw2 = a.tower.w, th2 = a.tower.h + (t >= 2 ? 2 : 0);
      var tx2 = -hw2 + L * a.tower.x;
      ctx.beginPath();
      ctx.moveTo(tx2 - tw2 / 2 - 6, subTop + 1);
      ctx.lineTo(tx2 - tw2 / 2 + 3, subTop - th2);
      ctx.lineTo(tx2 + tw2 / 2 - 2, subTop - th2);
      ctx.lineTo(tx2 + tw2 / 2 + 9, subTop + 1);
      ctx.closePath();
      ctx.fillStyle = grad(ctx, subTop - th2, subTop, sp[2], sp[0]); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
      /* periscope and attack scope */
      line(ctx, tx2, subTop - th2, tx2, subTop - th2 - 13, INK, 2.4);
      line(ctx, tx2 + 7, subTop - th2, tx2 + 7, subTop - th2 - 9, INK, 2);
      if (t >= 2) {
        /* radar antenna and AA gun tub */
        line(ctx, tx2 - 6, subTop - th2, tx2 - 6, subTop - th2 - 12, INK, 2);
        rr(ctx, tx2 - 12, subTop - th2 - 16, 13, 4, 1.5); fillStroke(ctx, '#3d474f', 1.6);
        rr(ctx, tx2 - tw2 / 2 - 3, subTop - 6, 8, 4, 1.5); fillStroke(ctx, sp[1], 1.5);
        line(ctx, tx2 - tw2 / 2 - 1, subTop - 6, tx2 - tw2 / 2 - 1, subTop - 14, INK, 1.8);
      }
      if (t >= 3) {
        rr(ctx, tx2 - tw2 / 2 + 2, subTop - th2 - 5, 12, 5, 2); fillStroke(ctx, '#3d474f', 1.6);
        line(ctx, tx2 + 10, subTop - th2 - 2, tx2 + 20, subTop - th2 - 10, INK, 2);
      }
      /* deck gun */
      var dgx = tx2 + tw2 / 2 + 22;
      rr(ctx, dgx - 8, subTop - 9, 15, 10, 3); fillStroke(ctx, sp[1], 2);
      line(ctx, dgx + 5, subTop - 5, dgx + 31, subTop - 10, INK, 4.2);
      line(ctx, dgx + 5, subTop - 5, dgx + 31, subTop - 10, sp[2], 1.6);
      /* bow hydroplane + stern planes */
      poly(ctx, [[hw2 - 26, subTop + 4], [hw2 - 12, subTop + 2], [hw2 - 16, subTop + 8], [hw2 - 30, subTop + 8]], sp[1], 1.8);
      poly(ctx, [[-hw2 + 14, subTop + 2], [-hw2 + 30, subTop + 4], [-hw2 + 26, subTop + 9], [-hw2 + 10, subTop + 8]], sp[1], 1.8);
      if (t >= 3) {
        ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = sp[2]; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-hw2 + 52, subTop + 4); ctx.quadraticCurveTo(-hw2 + 82, subTop - 3, -hw2 + 108, subTop + 4); ctx.stroke(); ctx.restore();
      }
      drawMark(ctx, v.nation, -hw2 + 74, subTop + 5.5, 4.6);
      return;
    }

    /* ---- surface ship and carrier: hull ---- */
    ctx.beginPath();
    ctx.moveTo(-hw2 + 4, deck);
    ctx.lineTo(hw2 - 14, deck);
    ctx.lineTo(hw2 - 4, deck + hh * 0.32);
    ctx.lineTo(hw2 + 3, -1);
    ctx.quadraticCurveTo(hw2 - 4, 2.5, hw2 - 18, 2.5);
    ctx.lineTo(-hw2 + 20, 2.5);
    ctx.quadraticCurveTo(-hw2 + 2, 2, -hw2 + 2, deck + hh * 0.42);
    ctx.closePath();
    ctx.fillStyle = grad(ctx, deck, 4, sp[2], sp[0]); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
    /* below-water shade and boot stripe */
    ctx.save();
    ctx.beginPath(); ctx.rect(-hw2 - 4, -1, L + 14, 8); ctx.clip();
    ctx.fillStyle = 'rgba(160,60,40,0.55)'; ctx.fillRect(-hw2, -1, L + 8, 5);
    ctx.restore();
    /* hull plating lines */
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.2;
    for (var hx = -hw2 + 26; hx < hw2 - 30; hx += 36) { ctx.beginPath(); ctx.moveTo(hx, deck + 4); ctx.lineTo(hx, 0); ctx.stroke(); }
    /* anchor */
    line(ctx, hw2 - 22, deck + 2, hw2 - 22, deck + 11, INK, 1.8);
    circle(ctx, hw2 - 22, deck + 12, 2.4, sp[1], 1.4);

    /* ---- flight deck for carriers ---- */
    if (a.kind === 'carrier') {
      rr(ctx, -hw2 - 8, deck - 6, L + 12, 8, 3);
      fillStroke(ctx, '#6c6152', 2.6);
      ctx.fillStyle = 'rgba(244,240,226,0.35)';
      for (var dx = -hw2 + 4; dx < hw2; dx += 22) ctx.fillRect(dx, deck - 4.5, 11, 1.6);
      /* tiny planes parked on deck */
      var planes = a.planes || 3;
      for (var pi = 0; pi < planes; pi++) {
        var px = -hw2 + 28 + pi * ((L - 60) / Math.max(1, planes - 1 || 1));
        if (pi > 0 || planes === 1) {
          ctx.fillStyle = (pi % 2) ? '#c7b88f' : '#9aa39a';
          ctx.beginPath(); ctx.moveTo(px - 7, deck - 8); ctx.lineTo(px + 7, deck - 8); ctx.lineTo(px + 2, deck - 12); ctx.lineTo(px - 2, deck - 12); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.stroke();
          line(ctx, px - 3, deck - 10, px - 3, deck - 15, INK, 1.6);
        }
      }
      if (t >= 3) {
        for (var pj = 0; pj < 2; pj++) {
          var qx = hw2 - 34 - pj * 26;
          ctx.fillStyle = '#c7b88f'; ctx.beginPath(); ctx.moveTo(qx - 6, deck - 8); ctx.lineTo(qx + 6, deck - 8); ctx.lineTo(qx + 2, deck - 11.5); ctx.lineTo(qx - 2, deck - 11.5); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
        }
      }
    }

    /* ---- masts (behind funnels and bridge) ---- */
    function drawMast(m) {
      var mx = -hw2 + L * m.x, mh = m.h + (t >= 2 ? 4 : 0);
      var baseY = deck - (a.kind === 'carrier' ? 6 : 0);
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6;
      if (m.style === 'tripod') {
        ctx.beginPath(); ctx.moveTo(mx, baseY); ctx.lineTo(mx - 7, baseY - mh); ctx.moveTo(mx, baseY); ctx.lineTo(mx + 7, baseY - mh); ctx.moveTo(mx, baseY); ctx.lineTo(mx, baseY - mh); ctx.stroke();
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx - 5, baseY - mh * 0.72); ctx.lineTo(mx + 5, baseY - mh * 0.72); ctx.stroke();
        line(ctx, mx - 9, baseY - mh * 0.4, mx + 9, baseY - mh * 0.4, INK, 1.8);
      } else if (m.style === 'tower') {
        ctx.beginPath(); ctx.moveTo(mx - 6, baseY); ctx.lineTo(mx - 3, baseY - mh); ctx.lineTo(mx + 3, baseY - mh); ctx.lineTo(mx + 6, baseY); ctx.closePath();
        ctx.fillStyle = sp[1]; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
        line(ctx, mx - 7, baseY - mh * 0.6, mx + 7, baseY - mh * 0.6, INK, 2);
      } else {
        line(ctx, mx, baseY, mx, baseY - mh, INK, 2.6);
        line(ctx, mx - 6, baseY - mh * 0.7, mx + 6, baseY - mh * 0.7, INK, 2);
      }
      /* radar set for Mk II and up */
      if (t >= 2) {
        rr(ctx, mx - 8, baseY - mh - 5, 16, 6, 2); fillStroke(ctx, '#4b565d', 1.6);
        line(ctx, mx - 5, baseY - mh - 2, mx, baseY - mh + 2, 'rgba(255,255,255,0.4)', 1);
        line(ctx, mx, baseY - mh - 2, mx + 5, baseY - mh + 2, 'rgba(255,255,255,0.4)', 1);
      }
      /* pennant */
      ctx.fillStyle = p.accent === '#f4efe2' ? '#c9562a' : p.accent;
      ctx.beginPath(); ctx.moveTo(mx, baseY - mh); ctx.lineTo(mx + 13, baseY - mh + 3.5); ctx.lineTo(mx, baseY - mh + 7); ctx.closePath(); ctx.fill();
    }
    (a.masts || []).forEach(drawMast);

    /* ---- funnels ---- */
    (a.funnels || []).forEach(function (fn) {
      var fx = -hw2 + L * fn.x, baseY = deck - (a.kind === 'carrier' ? 6 : 0);
      var fh = fn.h + (t >= 2 ? 3 : 0), fw = fn.w;
      var lean = fn.tilt ? 7 : 2;
      ctx.beginPath();
      ctx.moveTo(fx - fw / 2, baseY);
      ctx.lineTo(fx - fw / 2 + 2 + lean, baseY - fh);
      ctx.lineTo(fx + fw / 2 - 2 + lean, baseY - fh);
      ctx.lineTo(fx + fw / 2, baseY);
      ctx.closePath();
      var g = ctx.createLinearGradient(fx - fw / 2, 0, fx + fw / 2, 0);
      g.addColorStop(0, sp[0]); g.addColorStop(0.55, sp[2]); g.addColorStop(1, sp[1]);
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
      /* cap band */
      ctx.fillStyle = '#23292e';
      ctx.beginPath(); ctx.moveTo(fx - fw / 2 + 1.4 + lean, baseY - fh); ctx.lineTo(fx + fw / 2 - 1.4 + lean, baseY - fh); ctx.lineTo(fx + fw / 2 - 2 + lean, baseY - fh + 4); ctx.lineTo(fx - fw / 2 + 2 + lean, baseY - fh + 4); ctx.closePath(); ctx.fill();
      if (t >= 3) { ctx.fillStyle = p.accent === '#f4efe2' ? '#c9562a' : p.accent; ctx.fillRect(fx - fw / 2 + 4 + lean, baseY - fh + 6, fw - 8, 2.4); }
      if (o && o.smoke) {
        for (var k = 0; k < 3; k++) {
          var s = (tt * 0.8 + k * 0.34 + fn.x) % 1;
          ctx.fillStyle = 'rgba(228,228,222,' + (0.36 * (1 - s)).toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(fx + lean + 4 + s * 22, baseY - fh - 3 - s * 24, 3.5 + s * 8, 0, Math.PI * 2); ctx.fill();
        }
      }
    });

    /* ---- turrets ---- */
    (a.turrets || []).forEach(function (tu) {
      var tx = -hw2 + L * tu.x, sz = tu.size + (t >= 3 ? 1.5 : 0);
      var baseY = deck - (a.kind === 'carrier' ? 6 : 0);
      var bodyW = sz * (tu.guns >= 3 ? 1.5 : 1.35), bodyH = sz * 0.58;
      /* barrels */
      var bl = sz * (1.7 + (t >= 2 ? 0.2 : 0));
      var n = tu.guns;
      for (var gi = 0; gi < n; gi++) {
        var gy = baseY - bodyH * 0.56 - (n > 1 ? (gi - (n - 1) / 2) * (sz * 0.16) : 0);
        var gx0 = tx + bodyW * 0.22, gx1 = gx0 + bl;
        line(ctx, gx0, gy, gx1, gy, INK, sz * 0.2 + 2.2);
        line(ctx, gx0, gy, gx1, gy, sp[1], sz * 0.2 - 0.6);
      }
      /* barbette and turret body */
      rr(ctx, tx - bodyW * 0.42, baseY - 3, bodyW * 0.84, 5, 1.5); fillStroke(ctx, sp[1], 2);
      rr(ctx, tx - bodyW / 2, baseY - bodyH, bodyW, bodyH, [4, 9, 2, 2]);
      ctx.fillStyle = grad(ctx, baseY - bodyH, baseY, sp[2], sp[0]); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
      line(ctx, tx - bodyW * 0.3, baseY - bodyH * 0.55, tx + bodyW * 0.16, baseY - bodyH * 0.55, 'rgba(0,0,0,0.25)', 1.2);
    });

    /* ---- torpedo tubes and boats on destroyers ---- */
    if (a.tubes) {
      var tbx = -hw2 + L * 0.58, tby = deck - (a.kind === 'carrier' ? 6 : 0);
      ctx.save(); ctx.translate(tbx, tby); ctx.rotate(-0.1);
      for (var ti = 0; ti < 2; ti++) { rr(ctx, -12, -8 + ti * 5, 30, 4, 2); fillStroke(ctx, sp[1], 1.7); }
      ctx.restore();
    }

    /* ---- bridge and superstructure ---- */
    if (a.bridge) {
      var bx = -hw2 + L * a.bridge.x, bw = a.bridge.w, bh2 = a.bridge.h + (t >= 2 ? 3 : 0);
      var baseY2 = deck - (a.kind === 'carrier' ? 6 : 0);
      /* lower deck house */
      rr(ctx, bx - bw * 0.62, baseY2 - bh2 * 0.34, bw * 1.24, bh2 * 0.34 + 1, 2); fillStroke(ctx, sp[0], 2.2);
      /* mid block */
      rr(ctx, bx - bw * 0.46, baseY2 - bh2 * 0.7, bw * 0.92, bh2 * 0.38, 2.5); fillStroke(ctx, sp[2], 2.2);
      /* bridge top with windows */
      rr(ctx, bx - bw * 0.3, baseY2 - bh2, bw * 0.6, bh2 * 0.32, 3); fillStroke(ctx, sp[1], 2.2);
      ctx.fillStyle = '#f3df9c';
      for (var wi = 0; wi < 4; wi++) ctx.fillRect(bx - bw * 0.24 + wi * (bw * 0.13), baseY2 - bh2 + bh2 * 0.1, bw * 0.075, 2.6);
      /* range finder and funnel cap accent */
      rr(ctx, bx - bw * 0.2, baseY2 - bh2 - 4, bw * 0.4, 5, 2); fillStroke(ctx, sp[1], 1.8);
      line(ctx, bx + bw * 0.22, baseY2 - bh2 - 3, bx + bw * 0.22 + 14, baseY2 - bh2 - 3, INK, 2.4);
      /* life boats */
      rr(ctx, bx - bw * 0.66, baseY2 - bh2 * 0.34 - 5, 13, 5, 2.5); fillStroke(ctx, '#efe5cd', 1.6);
      if (t >= 2) { rr(ctx, bx + bw * 0.5, baseY2 - bh2 * 0.34 - 5, 12, 5, 2.5); fillStroke(ctx, '#efe5cd', 1.6); }
    }

    /* ---- extra AA guns for higher tiers ---- */
    if (t >= 2) {
      var aaXs = a.kind === 'carrier' ? [0.34, 0.5, 0.68, 0.8] : [0.3, 0.55, 0.66, 0.9];
      for (var ai = 0; ai < aaXs.length; ai++) {
        if (t < 3 && ai % 2) continue;
        var ax = -hw2 + L * aaXs[ai], ay = deck - (a.kind === 'carrier' ? 6 : 6);
        circle(ctx, ax, ay, 4.2, sp[1], 1.8);
        line(ctx, ax, ay - 2, ax + 9, ay - 8, INK, 2.2);
        line(ctx, ax + 1.5, ay - 2, ax + 10.5, ay - 8, INK, 1.6);
      }
    }

    /* ---- dazzle camo and armor belt for Mk II and Mk III ---- */
    if (t >= 2) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-hw2 + 4, deck); ctx.lineTo(hw2 - 14, deck); ctx.lineTo(hw2 - 4, deck + hh * 0.32); ctx.lineTo(hw2 + 3, -1);
      ctx.lineTo(hw2 - 18, 2.5); ctx.lineTo(-hw2 + 20, 2.5); ctx.lineTo(-hw2 + 2, deck + hh * 0.42); ctx.closePath(); ctx.clip();
      ctx.fillStyle = t >= 3 ? '#f1ead8' : sp[2]; ctx.globalAlpha = t >= 3 ? 0.5 : 0.35;
      ctx.beginPath(); ctx.moveTo(-hw2 + L * 0.14, deck - 2); ctx.lineTo(-hw2 + L * 0.26, deck - 2); ctx.lineTo(-hw2 + L * 0.16, 4); ctx.lineTo(-hw2 + L * 0.04, 4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-hw2 + L * 0.42, deck - 2); ctx.lineTo(-hw2 + L * 0.5, deck - 2); ctx.lineTo(-hw2 + L * 0.42, 4); ctx.lineTo(-hw2 + L * 0.34, 4); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (t >= 3) {
      /* extra armor belt and bow stripe */
      ctx.fillStyle = 'rgba(20,26,31,0.5)'; ctx.fillRect(-hw2 + L * 0.12, deck + hh * 0.42, L * 0.72, 2.6);
      ctx.save(); ctx.globalAlpha = 0.7; ctx.fillStyle = '#f1ead8'; ctx.fillRect(hw2 - 34, deck + 1, 7, hh * 0.8); ctx.restore();
    }
    /* hull mark at the bow or stern */
    drawMark(ctx, v.nation, -hw2 + L * 0.08, deck + hh * 0.45, Math.min(6, hh * 0.3));
    if (o && o.smoke && (!a.funnels || !a.funnels.length)) {
      ctx.fillStyle = 'rgba(228,228,222,0.25)';
      ctx.beginPath(); ctx.arc(-hw2 + 10, deck - 20, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  Art.drawShip = drawShip;

  /* ============================ API ============================ */
  function bounds(v, tier) {
    var a = v.art, t = tier || 1;
    if (a.t === 'tank') {
      var wr = (a.wr || 8.5) + (a.wideTracks ? 0.8 : 0) + (t >= 3 ? 0.4 : 0);
      var trackH = wr * 2 + 3;
      var hh = a.hh + (t >= 2 ? 1.5 : 0) + (t >= 3 ? 1.5 : 0);
      var ht = -trackH + 2 - hh;
      var L = a.len, tu = a.turret, cx = -L / 2 + L * tu.x;
      var tw = tu.w + (tu.shape === 'casemate' ? 0 : (t >= 2 ? 5 : 0) + (t >= 3 ? 5 : 0));
      var th = tu.h + (tu.shape === 'casemate' ? 0 : (t >= 2 ? 2 : 0) + (t >= 3 ? 2 : 0));
      var gl = a.gun.len * (t === 1 ? 1 : (t === 2 ? 1.14 : 1.28));
      var gunX = tu.shape === 'casemate' ? cx + tw / 2 - 12 : cx + tw / 2 - 3;
      var muzzle = (a.gun.brake || t >= 2) ? 10 : 4;
      var right = Math.max(L / 2 + 8, gunX + 4 + gl + muzzle);
      var hullGunRight = a.hullGun ? (-L / 2 + L * a.hullGun.x + 5 + a.hullGun.len + 6) : 0;
      right = Math.max(right, hullGunRight);
      var left = -L / 2 - 12;
      var top = ht - th - 10;
      return { x: left, y: top, w: right - left, h: 8 - top };
    }
    if (a.t === 'plane') {
      var bh = a.bh, Lp = a.len;
      var cy = -24 - bh * 0.5 - (a.engines >= 4 ? 4 : 0);
      var finH = (a.tail === 'tall' ? 1.75 : 1.32) * bh + 4;
      var topP = cy - finH - 4;
      return { x: -Lp / 2 - 18, y: topP, w: Lp + 36, h: 8 - topP };
    }
    var Ls = a.len, hhS = a.hh, topH;
    if (a.kind === 'sub') topH = hhS * 0.75 + a.tower.h + 24;
    else {
      var extra = a.kind === 'carrier' ? 8 : 0;
      var mastH = 0;
      (a.masts || []).forEach(function (m) { mastH = Math.max(mastH, m.h + 12); });
      topH = hhS + extra + Math.max(a.bridge ? a.bridge.h + 12 : 0, mastH, 24);
    }
    return { x: -Ls / 2 - 18, y: -topH - 8, w: Ls + 44, h: topH + 20 };
  }

  Art.bounds = bounds;

  Art.drawVehicle = function (ctx, v, opts) {
    opts = opts || {};
    var tier = opts.tier || 1;
    ctx.save();
    ctx.translate(opts.x || 0, opts.y || 0);
    var s = opts.scale || 1;
    ctx.scale(s * (opts.facing === -1 ? -1 : 1), s);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (opts.dim) ctx.globalAlpha = opts.dim;
    if (v.art.t === 'tank') drawTank(ctx, v, tier, opts);
    else if (v.art.t === 'plane') drawPlane(ctx, v, tier, opts);
    else drawShip(ctx, v, tier, opts);
    ctx.restore();
  };

  /* Draw a vehicle centered inside a box (cx, cy, w, h). Returns the scale used. */
  Art.drawFit = function (ctx, v, opts) {
    opts = opts || {};
    var tier = opts.tier || 1;
    var b = bounds(v, tier);
    var padX = opts.padX === undefined ? 8 : opts.padX;
    var padY = opts.padY === undefined ? 6 : opts.padY;
    var s = Math.min((opts.w - padX * 2) / b.w, (opts.h - padY * 2) / b.h);
    if (opts.maxScale && s > opts.maxScale) s = opts.maxScale;
    var x = opts.cx - (b.x + b.w / 2) * s;
    var y = opts.cy - (b.y + b.h / 2) * s;
    Art.drawVehicle(ctx, v, {
      tier: tier, x: x, y: y, scale: s, facing: opts.facing || 1,
      t: opts.t || 0, smoke: opts.smoke, dim: opts.dim
    });
    return s;
  };

  /* A quick painting of the whole roster, used by the art sheet test page. */
  Art.setupCanvas = function (canvas, cssW, cssH) {
    var dpr = Math.min(2.5, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  };

  root.ArsenalArt = Art;
  if (typeof module !== 'undefined' && module.exports) module.exports = Art;
})(typeof window !== 'undefined' ? window : globalThis);
