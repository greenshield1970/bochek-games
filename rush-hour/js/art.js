/* Rush Hour Loop - original code-drawn art (canvas 2D).
 * Every color carries a pattern and an icon, so the game reads in grayscale.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.RHL = root.RHL || {}; root.RHL.art = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var COLORS = {
    red: { hex: '#e5473c', dark: '#9c2620', light: '#ff9387', pat: '#ffe4e0' },
    blue: { hex: '#2f7fe0', dark: '#1a4a8c', light: '#8cc0ff', pat: '#dcecff' },
    yellow: { hex: '#f2c230', dark: '#8f6806', light: '#ffe78a', pat: '#6e4f00' },
    green: { hex: '#3aa655', dark: '#1c5f30', light: '#8fe0a3', pat: '#e6fff0' },
    teal: { hex: '#1fae9f', dark: '#0d5f58', light: '#86e8dd', pat: '#dcfffb' },
    purple: { hex: '#8a55d6', dark: '#49288a', light: '#c9a9f5', pat: '#f1e6ff' },
    pink: { hex: '#ef6fa8', dark: '#993465', light: '#ffb8d5', pat: '#fff0f6' },
    white: { hex: '#f3efe4', dark: '#5e594b', light: '#ffffff', pat: '#3d3d3d' },
    orange: { hex: '#f08a2c', dark: '#96490c', light: '#ffc28a', pat: '#fff1e0' },
    brown: { hex: '#9a6a3f', dark: '#55341a', light: '#d3a97b', pat: '#ffe9cf' }
  };

  var THEMES = {
    1: { key: 'downtown', sky: ['#9fc4e8', '#e9f2fb'], lot: '#d8cdbb', tile: '#cfc3af', line: '#b6a992', belt: '#5b7ea3', beltHi: '#8fb0d1', accent: '#e59a2f', ink: '#172b45' },
    2: { key: 'airport', sky: ['#7fb7e6', '#e6f4ff'], lot: '#c9d3da', tile: '#bfc9d1', line: '#a3b0ba', belt: '#4d6f92', beltHi: '#86a8c9', accent: '#e2574c', ink: '#172b45' },
    3: { key: 'school', sky: ['#a9d8f0', '#f4f7e8'], lot: '#c9d2b0', tile: '#bfc9a4', line: '#a6b188', belt: '#4f8a5c', beltHi: '#86bd91', accent: '#f2c230', ink: '#22301f' },
    4: { key: 'beach', sky: ['#6fd3e6', '#fdf3d8'], lot: '#efdcae', tile: '#e6d19f', line: '#cdb784', belt: '#2f9fb0', beltHi: '#7fd6e0', accent: '#f08a2c', ink: '#1d3040' },
    5: { key: 'night', sky: ['#141a3a', '#2b2459'], lot: '#2d3358', tile: '#272c4d', line: '#3d4574', belt: '#6b4fd1', beltHi: '#a98cff', accent: '#ff7ad1', ink: '#10142b' },
    6: { key: 'snow', sky: ['#b8d4ee', '#f3f8ff'], lot: '#e6edf4', tile: '#dbe5ee', line: '#c0cfdd', belt: '#6f8fb3', beltHi: '#a9c4de', accent: '#3a8fd8', ink: '#1c2f47' }
  };

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function starPath(ctx, cx, cy, r, inner) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * (inner || 0.45) : r;
      var x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  // ---------- Patterns (clipped by the caller) ----------
  function drawPattern(ctx, pattern, x, y, w, h, colorKey, boost) {
    var c = COLORS[colorKey];
    if (!c) return;
    var col = c.pat, alpha = boost ? 0.95 : 0.8;
    ctx.save();
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.globalAlpha = alpha;
    var lw = Math.max(1.4, Math.min(w, h) * (boost ? 0.075 : 0.06));
    ctx.lineWidth = lw; ctx.lineCap = 'round';
    var step = Math.max(7, Math.min(w, h) * 0.24);
    var i, j, px, py, r;
    if (pattern === 'stripes') {
      for (py = y + step * 0.45; py < y + h + step; py += step) { ctx.beginPath(); ctx.moveTo(x - 2, py); ctx.lineTo(x + w + 2, py); ctx.stroke(); }
    } else if (pattern === 'vstripes') {
      for (px = x + step * 0.45; px < x + w + step; px += step) { ctx.beginPath(); ctx.moveTo(px, y - 2); ctx.lineTo(px, y + h + 2); ctx.stroke(); }
    } else if (pattern === 'diag') {
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      for (i = -h; i < w + h; i += step * 1.15) { ctx.beginPath(); ctx.moveTo(x + i, y + h + 2); ctx.lineTo(x + i + h + 4, y - 2); ctx.stroke(); }
      ctx.restore();
    } else if (pattern === 'cross') {
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      for (i = -h; i < w + h; i += step * 1.3) {
        ctx.beginPath(); ctx.moveTo(x + i, y + h + 2); ctx.lineTo(x + i + h + 4, y - 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + i, y - 2); ctx.lineTo(x + i + h + 4, y + h + 2); ctx.stroke();
      }
      ctx.restore();
    } else if (pattern === 'dots') {
      r = Math.max(1.4, lw * 0.85);
      var row = 0;
      for (py = y + step * 0.5; py < y + h + r; py += step * 0.87, row++) {
        for (px = x + step * (row % 2 ? 0.95 : 0.5); px < x + w + r; px += step * 1.05) {
          ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (pattern === 'stars') {
      r = step * 0.42;
      var rowS = 0;
      for (py = y + step * 0.55; py < y + h + r; py += step * 0.95, rowS++) {
        for (px = x + step * (rowS % 2 ? 0.9 : 0.45); px < x + w + r; px += step * 0.95) {
          starPath(ctx, px, py, r, 0.45); ctx.fill();
        }
      }
    } else if (pattern === 'waves') {
      for (py = y + step * 0.55; py < y + h + step; py += step) {
        ctx.beginPath();
        for (px = x - 2; px <= x + w + 2; px += 2) {
          var yy = py + Math.sin((px - x) / step * Math.PI * 1.6) * step * 0.22;
          if (px === x - 2) ctx.moveTo(px, yy); else ctx.lineTo(px, yy);
        }
        ctx.stroke();
      }
    } else if (pattern === 'zigzag') {
      for (py = y + step * 0.5; py < y + h + step; py += step) {
        ctx.beginPath();
        var up = true, seg = step * 0.45;
        for (px = x - 2; px <= x + w + seg; px += seg) {
          var yz = py + (up ? -step * 0.28 : step * 0.28);
          if (px === x - 2) ctx.moveTo(px, yz); else ctx.lineTo(px, yz);
          up = !up;
        }
        ctx.stroke();
      }
    } else if (pattern === 'hearts') {
      r = step * 0.34;
      var rowH = 0;
      for (py = y + step * 0.55; py < y + h + r; py += step * 0.95, rowH++) {
        for (px = x + step * (rowH % 2 ? 0.9 : 0.45); px < x + w + r; px += step * 0.95) {
          heartPath(ctx, px, py, r); ctx.fill();
        }
      }
    } else if (pattern === 'plain') {
      // Plain white body: a dark inset line so it keeps a strong edge on light lots.
      ctx.globalAlpha = 0.5; ctx.lineWidth = Math.max(1, lw * 0.7);
      rr(ctx, x + step * 0.34, y + step * 0.34, Math.max(2, w - step * 0.68), Math.max(2, h - step * 0.68), step * 0.4); ctx.stroke();
    }
    ctx.restore();
  }

  function heartPath(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.9);
    ctx.bezierCurveTo(cx - r * 1.5, cy - r * 0.1, cx - r * 0.7, cy - r * 1.25, cx, cy - r * 0.35);
    ctx.bezierCurveTo(cx + r * 0.7, cy - r * 1.25, cx + r * 1.5, cy - r * 0.1, cx, cy + r * 0.9);
    ctx.closePath();
  }

  // ---------- Icons ----------
  var ICON_OF = { red: 'bar', blue: 'circle', yellow: 'star', green: 'leaf', teal: 'wave', purple: 'bolt', pink: 'heart', white: 'square', orange: 'plus', brown: 'tree' };

  function drawIcon(ctx, colorKey, cx, cy, r, color, lw) {
    var icon = ICON_OF[colorKey] || 'square';
    var col = color || COLORS[colorKey].dark;
    ctx.save();
    ctx.fillStyle = col; ctx.strokeStyle = col;
    ctx.lineWidth = lw || Math.max(1.6, r * 0.32); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (icon === 'bar') { rr(ctx, cx - r * 0.85, cy - r * 0.32, r * 1.7, r * 0.64, r * 0.3); ctx.fill(); }
    else if (icon === 'circle') { ctx.beginPath(); ctx.arc(cx, cy, r * 0.66, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.26, 0, Math.PI * 2); ctx.fill(); }
    else if (icon === 'star') { starPath(ctx, cx, cy, r * 0.95, 0.46); ctx.fill(); }
    else if (icon === 'leaf') {
      ctx.beginPath(); ctx.moveTo(cx - r * 0.8, cy + r * 0.75);
      ctx.quadraticCurveTo(cx - r * 0.9, cy - r * 0.8, cx + r * 0.85, cy - r * 0.8);
      ctx.quadraticCurveTo(cx + r * 0.85, cy + r * 0.8, cx - r * 0.8, cy + r * 0.75); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.2, r * 0.16);
      ctx.beginPath(); ctx.moveTo(cx - r * 0.65, cy + r * 0.6); ctx.lineTo(cx + r * 0.45, cy - r * 0.4); ctx.stroke();
    } else if (icon === 'wave') {
      ctx.lineWidth = Math.max(1.8, r * 0.34);
      for (var k = -1; k <= 1; k++) {
        ctx.beginPath();
        for (var t = -r; t <= r; t += 1.5) {
          var yy = cy + k * r * 0.52 + Math.sin(t / r * Math.PI * 1.4) * r * 0.22;
          if (t === -r) ctx.moveTo(cx + t, yy); else ctx.lineTo(cx + t, yy);
        }
        ctx.stroke();
      }
    } else if (icon === 'bolt') {
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.2, cy - r * 1.0); ctx.lineTo(cx - r * 0.65, cy + r * 0.12); ctx.lineTo(cx - r * 0.02, cy + r * 0.12);
      ctx.lineTo(cx - r * 0.28, cy + r * 1.0); ctx.lineTo(cx + r * 0.68, cy - r * 0.2); ctx.lineTo(cx + r * 0.04, cy - r * 0.2);
      ctx.closePath(); ctx.fill();
    } else if (icon === 'heart') { heartPath(ctx, cx, cy, r * 0.82); ctx.fill(); }
    else if (icon === 'square') { rr(ctx, cx - r * 0.66, cy - r * 0.66, r * 1.32, r * 1.32, r * 0.16); ctx.fill(); ctx.fillStyle = '#fff'; rr(ctx, cx - r * 0.34, cy - r * 0.34, r * 0.68, r * 0.68, r * 0.08); ctx.fill(); }
    else if (icon === 'plus') { var t1 = r * 0.3; rr(ctx, cx - r * 0.85, cy - t1, r * 1.7, t1 * 2, t1 * 0.5); ctx.fill(); rr(ctx, cx - t1, cy - r * 0.85, t1 * 2, r * 1.7, t1 * 0.5); ctx.fill(); }
    else if (icon === 'tree') {
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.95); ctx.lineTo(cx + r * 0.75, cy + r * 0.25); ctx.lineTo(cx + r * 0.3, cy + r * 0.25); ctx.lineTo(cx + r * 0.9, cy + r * 0.85); ctx.lineTo(cx - r * 0.9, cy + r * 0.85); ctx.lineTo(cx - r * 0.3, cy + r * 0.25); ctx.lineTo(cx - r * 0.75, cy + r * 0.25); ctx.closePath(); ctx.fill();
      ctx.fillRect(cx - r * 0.18, cy + r * 0.6, r * 0.36, r * 0.38);
    }
    ctx.restore();
  }

  // Small round badge with an icon (used on vehicles, belt tokens and bays).
  function drawIconBadge(ctx, colorKey, cx, cy, r, opts) {
    opts = opts || {};
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = opts.bg || '#fffaf0'; ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.16); ctx.strokeStyle = opts.ring || COLORS[colorKey].dark; ctx.stroke();
    drawIcon(ctx, colorKey, cx, cy, r * 0.62, opts.ink || COLORS[colorKey].dark);
    ctx.restore();
  }

  // Big arrow on a roof, pointing along dir.
  function drawArrow(ctx, cx, cy, size, dir, opts) {
    opts = opts || {};
    var ang = { N: 0, E: Math.PI / 2, S: Math.PI, W: -Math.PI / 2 }[dir] || 0;
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(ang);
    var s = size, fill = opts.fill || '#fffaf0', stroke = opts.stroke || '#172b45', lw = opts.lw || Math.max(2, s * 0.16);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.62); ctx.lineTo(s * 0.52, -s * 0.02); ctx.lineTo(s * 0.2, -s * 0.02); ctx.lineTo(s * 0.2, s * 0.62);
    ctx.lineTo(-s * 0.2, s * 0.62); ctx.lineTo(-s * 0.2, -s * 0.02); ctx.lineTo(-s * 0.52, -s * 0.02); ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = lw * 2; ctx.strokeStyle = stroke; ctx.stroke();
    ctx.fillStyle = fill; ctx.fill();
    ctx.restore();
  }

  // ---------- Vehicle body ----------
  // rect: axis-aligned box around the footprint (x, y, w, h). horizontal = facing E/W.
  function drawVehicle(ctx, colorKey, rect, dir, opts) {
    opts = opts || {};
    var c = COLORS[colorKey];
    var horizontal = dir === 'E' || dir === 'W';
    var pad = opts.pad == null ? Math.max(2, Math.min(rect.w, rect.h) * 0.08) : opts.pad;
    var x = rect.x + pad, y = rect.y + pad, w = rect.w - pad * 2, h = rect.h - pad * 2;
    var rad = Math.min(w, h) * 0.26;
    var hi = !!opts.hi;
    ctx.save();
    // soft shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    rr(ctx, x + 1, y + 4, w - 2, h - 2, rad); ctx.fill();
    // body
    var g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, c.light); g.addColorStop(0.32, c.hex); g.addColorStop(1, c.dark);
    rr(ctx, x, y, w, h, rad); ctx.fillStyle = g; ctx.fill();
    // pattern clipped to body
    ctx.save(); rr(ctx, x, y, w, h, rad); ctx.clip();
    drawPattern(ctx, PATTERN_OF[colorKey], x, y, w, h, colorKey, hi);
    // gloss
    var gg = ctx.createLinearGradient(x, y, x, y + h * 0.5);
    gg.addColorStop(0, 'rgba(255,255,255,0.34)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gg; ctx.fillRect(x, y, w, h * 0.5);
    // wheels
    ctx.fillStyle = '#1b2233';
    var ww = Math.max(3, Math.min(w, h) * 0.16), wl = Math.max(5, (horizontal ? w : h) * 0.2);
    if (horizontal) {
      [x + w * 0.24, x + w * 0.76].forEach(function (wx) {
        rr(ctx, wx - wl / 2, y - ww * 0.35, wl, ww, ww * 0.4); ctx.fill();
        rr(ctx, wx - wl / 2, y + h - ww * 0.65, wl, ww, ww * 0.4); ctx.fill();
      });
    } else {
      [y + h * 0.24, y + h * 0.76].forEach(function (wy) {
        rr(ctx, x - ww * 0.35, wy - wl / 2, ww, wl, ww * 0.4); ctx.fill();
        rr(ctx, x + w - ww * 0.65, wy - wl / 2, ww, wl, ww * 0.4); ctx.fill();
      });
    }
    // windshield + headlights near the front
    ctx.fillStyle = 'rgba(20, 34, 58, 0.72)';
    var hl = '#fff6c8';
    if (horizontal) {
      var fw = w * 0.14;
      if (dir === 'E') { rr(ctx, x + w - fw - 2, y + h * 0.2, fw, h * 0.6, fw * 0.4); ctx.fill(); drawHeadlights(ctx, x + w - 4, y + h * 0.24, y + h * 0.76, true, hl, hi); }
      else { rr(ctx, x + 2, y + h * 0.2, fw, h * 0.6, fw * 0.4); ctx.fill(); drawHeadlights(ctx, x + 4, y + h * 0.24, y + h * 0.76, true, hl, hi); }
    } else {
      var fh = h * 0.11;
      if (dir === 'S') { rr(ctx, x + w * 0.2, y + h - fh - 2, w * 0.6, fh, fh * 0.4); ctx.fill(); drawHeadlightsV(ctx, y + h - 4, x + w * 0.24, x + w * 0.76, hl, hi); }
      else { rr(ctx, x + w * 0.2, y + 2, w * 0.6, fh, fh * 0.4); ctx.fill(); drawHeadlightsV(ctx, y + 4, x + w * 0.24, x + w * 0.76, hl, hi); }
    }
    ctx.restore();
    // outline
    ctx.lineWidth = hi ? Math.max(3, Math.min(w, h) * 0.085) : Math.max(1.8, Math.min(w, h) * 0.055);
    ctx.strokeStyle = hi ? '#0b1526' : '#1b2a44';
    rr(ctx, x, y, w, h, rad); ctx.stroke();
    // roof arrow
    var as = Math.min(w, h) * (hi ? 0.5 : 0.44);
    var cx = x + w / 2, cy = y + h / 2;
    if (!opts.noArrow) drawArrow(ctx, cx + (opts.arrowOff || 0), cy, as, dir, { lw: hi ? Math.max(2.4, as * 0.15) : Math.max(1.6, as * 0.12) });
    // icon badge at the rear
    var br = Math.min(w, h) * (opts.badge ? 0.3 : 0.22);
    var bx = cx, by = cy;
    if (horizontal) bx = dir === 'E' ? x + w * 0.16 : x + w * 0.84; else by = dir === 'S' ? y + h * 0.16 : y + h * 0.84;
    if (opts.badge !== false) {
      bx = x + w / 2; by = y + h / 2;
      // badge sits beside the arrow at the rear
      if (horizontal) bx = dir === 'E' ? x + w * 0.18 : x + w * 0.82; else by = dir === 'S' ? y + h * 0.17 : y + h * 0.83;
      drawIconBadge(ctx, colorKey, bx, by, br, hi ? { ring: '#0b1526' } : null);
    }
    // ice for frozen vehicles
    if (opts.frozen) {
      ctx.save(); rr(ctx, x - 1, y - 1, w + 2, h + 2, rad + 1);
      var ig = ctx.createLinearGradient(x, y, x + w, y + h);
      ig.addColorStop(0, 'rgba(190, 235, 255, 0.62)'); ig.addColorStop(1, 'rgba(120, 200, 245, 0.5)');
      ctx.fillStyle = ig; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = opts.thaw > 0 ? '#ffffff' : '#5fb6e8'; ctx.stroke();
      // cracks
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(1.6, Math.min(w, h) * 0.05); ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.3, y + h * 0.2); ctx.lineTo(x + w * 0.46, y + h * 0.42); ctx.lineTo(x + w * 0.34, y + h * 0.6);
      if (opts.thaw > 0) { ctx.moveTo(x + w * 0.7, y + h * 0.78); ctx.lineTo(x + w * 0.56, y + h * 0.6); ctx.lineTo(x + w * 0.68, y + h * 0.44); }
      ctx.stroke();
      if (opts.thaw === 0) {
        ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + w * 0.66, y + h * 0.82); ctx.lineTo(x + w * 0.78, y + h * 0.66); ctx.stroke();
      }
      ctx.restore();
    }
    // key / lock badges
    if (opts.locked) {
      var lx = x + w * 0.82, ly = y + h * 0.2;
      ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, br * 1.05, 0, Math.PI * 2); ctx.fillStyle = '#172b45'; ctx.fill();
      ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(lx, ly - br * 0.2, br * 0.42, Math.PI, 0); ctx.stroke();
      rr(ctx, lx - br * 0.62, ly - br * 0.18, br * 1.24, br * 0.9, br * 0.2); ctx.fillStyle = '#ffd34d'; ctx.fill();
      ctx.fillStyle = '#172b45'; ctx.beginPath(); ctx.arc(lx, ly + br * 0.22, br * 0.16, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (opts.isKey) {
      var kx = x + w * 0.82, ky = y + h * 0.2;
      ctx.save(); ctx.beginPath(); ctx.arc(kx, ky, br * 1.05, 0, Math.PI * 2); ctx.fillStyle = '#fff3c4'; ctx.fill();
      ctx.strokeStyle = '#172b45'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#172b45'; ctx.fillStyle = '#172b45'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(kx - br * 0.3, ky - br * 0.2, br * 0.34, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(kx - br * 0.06, ky + br * 0.05); ctx.lineTo(kx + br * 0.55, ky + br * 0.6); ctx.moveTo(kx + br * 0.32, ky + br * 0.38); ctx.lineTo(kx + br * 0.48, ky + br * 0.2); ctx.stroke();
      ctx.restore();
    }
    // multi-stop badge (two stops)
    if (opts.multi) {
      var mx = x + w * 0.18, my = y + h * 0.2;
      ctx.save(); ctx.beginPath(); ctx.arc(mx, my, br * 1.0, 0, Math.PI * 2); ctx.fillStyle = '#fffaf0'; ctx.fill();
      ctx.strokeStyle = '#172b45'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#172b45';
      ctx.beginPath(); ctx.arc(mx - br * 0.3, my - br * 0.1, br * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(mx + br * 0.3, my + br * 0.12, br * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(mx - br * 0.3, my - br * 0.1, br * 0.6, br * 0.22);
      ctx.restore();
    }
    if (opts.selected) {
      ctx.save(); rr(ctx, x - 4, y - 4, w + 8, h + 8, rad + 4);
      ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3.5; ctx.setLineDash([8, 5]); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }
  var PATTERN_OF = { red: 'stripes', blue: 'dots', yellow: 'stars', green: 'diag', teal: 'waves', purple: 'zigzag', pink: 'hearts', white: 'plain', orange: 'cross', brown: 'vstripes' };

  function drawHeadlights(ctx, x, y1, y2, horiz, col, hi) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x, y1, hi ? 3 : 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y2, hi ? 3 : 2.2, 0, Math.PI * 2); ctx.fill();
  }
  function drawHeadlightsV(ctx, y, x1, x2, col, hi) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x1, y, hi ? 3 : 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x2, y, hi ? 3 : 2.2, 0, Math.PI * 2); ctx.fill();
  }

  // ---------- Passenger token (belt) ----------
  // Draws a rounded token for a passenger group. w,h: token box. count: badge text.
  function drawPassengerToken(ctx, colorKey, x, y, w, h, opts) {
    opts = opts || {};
    var c = COLORS[colorKey];
    var mystery = !!opts.mystery;
    var rad = Math.min(w, h) * 0.3;
    ctx.save();
    ctx.fillStyle = 'rgba(10,16,32,0.25)'; rr(ctx, x + 1, y + 3, w - 2, h - 2, rad); ctx.fill();
    if (mystery) {
      var mg = ctx.createLinearGradient(x, y, x, y + h);
      mg.addColorStop(0, '#3a4a6b'); mg.addColorStop(1, '#1a2740');
      rr(ctx, x, y, w, h, rad); ctx.fillStyle = mg; ctx.fill();
      ctx.save(); rr(ctx, x, y, w, h, rad); ctx.clip();
      drawPattern(ctx, PATTERN_OF[colorKey], x, y, w, h, colorKey, true);
      ctx.restore();
      ctx.lineWidth = Math.max(1.8, Math.min(w, h) * 0.07); ctx.strokeStyle = '#0b1526'; rr(ctx, x, y, w, h, rad); ctx.stroke();
      ctx.fillStyle = '#fffaf0'; ctx.font = '800 ' + Math.round(h * 0.5) + 'px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#0b1526'; ctx.lineWidth = 4; ctx.strokeText('?', x + w / 2, y + h / 2 + 1);
      ctx.fillText('?', x + w / 2, y + h / 2 + 1);
    } else {
      var g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, c.light); g.addColorStop(0.4, c.hex); g.addColorStop(1, c.dark);
      rr(ctx, x, y, w, h, rad); ctx.fillStyle = g; ctx.fill();
      ctx.save(); rr(ctx, x, y, w, h, rad); ctx.clip();
      drawPattern(ctx, PATTERN_OF[colorKey], x, y, w, h, colorKey, opts.hi);
      ctx.restore();
      ctx.lineWidth = Math.max(1.8, Math.min(w, h) * 0.07); ctx.strokeStyle = opts.hi ? '#0b1526' : '#1b2a44'; rr(ctx, x, y, w, h, rad); ctx.stroke();
      drawIconBadge(ctx, colorKey, x + w / 2, y + h / 2, Math.min(w, h) * 0.3, opts.hi ? { ring: '#0b1526' } : null);
    }
    if (opts.count > 0) {
      var bs = Math.max(15, h * 0.42);
      ctx.beginPath(); ctx.arc(x + w - bs * 0.28, y + bs * 0.28, bs * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#172b45'; ctx.stroke();
      ctx.fillStyle = '#172b45'; ctx.font = '800 ' + Math.round(bs * 0.72) + 'px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('×' + opts.count, x + w - bs * 0.28, y + bs * 0.28 + 1);
    }
    ctx.restore();
  }

  // Tiny passenger character (win sheet / help).
  function drawPerson(ctx, colorKey, cx, cy, r) {
    var c = COLORS[colorKey];
    ctx.save();
    ctx.fillStyle = c.hex; rr(ctx, cx - r * 0.8, cy - r * 0.1, r * 1.6, r * 1.25, r * 0.5); ctx.fill();
    drawPattern(ctx, PATTERN_OF[colorKey], cx - r * 0.7, cy, r * 1.4, r, colorKey, false);
    ctx.fillStyle = '#f6c9a0'; ctx.beginPath(); ctx.arc(cx, cy - r * 0.35, r * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5b3b25'; ctx.lineWidth = Math.max(1, r * 0.14); ctx.stroke();
    ctx.fillStyle = '#172b45';
    ctx.beginPath(); ctx.arc(cx - r * 0.22, cy - r * 0.38, r * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.22, cy - r * 0.38, r * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy - r * 0.2, r * 0.18, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = '#5b3b25'; ctx.stroke();
    ctx.restore();
  }

  // ---------- Backdrop props (one ambient set per world) ----------
  function drawBackdrop(ctx, x, y, w, h, world, t) {
    var th = THEMES[world] || THEMES[1];
    ctx.save();
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    rr(ctx, x, y, w, h, 18); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); rr(ctx, x, y, w, h, 18); ctx.clip();
    var key = th.key, i;
    if (key === 'downtown') {
      ctx.fillStyle = 'rgba(23,43,69,0.16)';
      var bs = [[0.02, 0.5], [0.1, 0.34], [0.17, 0.58], [0.26, 0.42], [0.73, 0.38], [0.82, 0.55], [0.9, 0.3]];
      bs.forEach(function (b) { ctx.fillRect(x + w * b[0], y + h - h * b[1], w * 0.065, h * b[1]); });
      ctx.fillStyle = 'rgba(255,236,170,0.7)';
      ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.34, h * 0.2, 0, Math.PI * 2); ctx.fill();
    } else if (key === 'airport') {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      [[0.12, 0.24], [0.2, 0.2], [0.76, 0.26], [0.86, 0.22]].forEach(function (c) { ctx.beginPath(); ctx.ellipse(x + w * c[0], y + h * c[1], w * 0.06, h * 0.07, 0, 0, Math.PI * 2); ctx.fill(); });
      // tiny plane
      var px = x + w * (0.1 + ((t || 0) * 0.012) % 0.8), py = y + h * 0.42;
      ctx.fillStyle = 'rgba(23,43,69,0.55)';
      ctx.beginPath(); ctx.moveTo(px - 16, py); ctx.lineTo(px + 18, py - 4); ctx.lineTo(px + 22, py); ctx.lineTo(px + 18, py + 4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(px, py - 2); ctx.lineTo(px - 8, py - 12); ctx.lineTo(px - 3, py - 12); ctx.lineTo(px + 7, py - 2); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(px, py + 2); ctx.lineTo(px - 8, py + 12); ctx.lineTo(px - 3, py + 12); ctx.lineTo(px + 7, py + 2); ctx.closePath(); ctx.fill();
    } else if (key === 'school') {
      ctx.fillStyle = 'rgba(34,90,46,0.35)';
      [[0.06, 0.34], [0.14, 0.42], [0.88, 0.36], [0.95, 0.44]].forEach(function (c) {
        ctx.beginPath(); ctx.arc(x + w * c[0], y + h * c[1], h * 0.16, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(x + w * c[0] - 3, y + h * c[1], 6, h * 0.3);
      });
      ctx.fillStyle = 'rgba(255,236,170,0.85)'; ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.3, h * 0.18, 0, Math.PI * 2); ctx.fill();
    } else if (key === 'beach') {
      ctx.fillStyle = 'rgba(30,160,200,0.32)'; ctx.fillRect(x, y + h * 0.7, w, h * 0.3);
      ctx.fillStyle = 'rgba(255,236,170,0.9)'; ctx.beginPath(); ctx.arc(x + w * 0.84, y + h * 0.28, h * 0.2, 0, Math.PI * 2); ctx.fill();
      [[0.08, '#e2574c'], [0.16, '#f2c230']].forEach(function (u) {
        ctx.fillStyle = u[1]; ctx.beginPath(); ctx.arc(x + w * u[0], y + h * 0.62, h * 0.14, Math.PI, 0); ctx.fill();
        ctx.fillStyle = 'rgba(23,43,69,0.5)'; ctx.fillRect(x + w * u[0] - 1.5, y + h * 0.62, 3, h * 0.24);
      });
    } else if (key === 'night') {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (i = 0; i < 16; i++) {
        var sx = x + ((i * 197) % 100) / 100 * w, sy = y + ((i * 89) % 55) / 100 * h, tw = 0.6 + 0.4 * Math.sin((t || 0) * 1.2 + i);
        ctx.globalAlpha = tw * 0.9; ctx.beginPath(); ctx.arc(sx, sy, 1.4 + (i % 3) * 0.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,236,170,0.9)'; ctx.beginPath(); ctx.arc(x + w * 0.83, y + h * 0.28, h * 0.17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,122,209,0.35)';
      [[0.04, 0.5, '#ff7ad1'], [0.1, 0.42, '#4fd8ff'], [0.88, 0.5, '#ffd34d']].forEach(function (b) { ctx.fillStyle = b[2]; ctx.globalAlpha = 0.5; ctx.fillRect(x + w * b[0], y + h - h * b[1], w * 0.045, h * b[1]); });
      ctx.globalAlpha = 1;
    } else if (key === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (i = 0; i < 22; i++) {
        var fx = x + ((i * 173 + (t || 0) * 14 * (0.4 + (i % 3) * 0.25)) % (w + 20)) - 10, fy = y + ((i * 61 + (t || 0) * 10) % (h * 0.8));
        ctx.beginPath(); ctx.arc(fx, fy, 1.6 + (i % 3) * 0.7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(28,47,71,0.5)';
      [[0.06, '#2e6b4f'], [0.12, '#2e6b4f'], [0.9, '#2e6b4f'], [0.96, '#2e6b4f']].forEach(function (tr) {
        ctx.fillStyle = tr[1]; ctx.globalAlpha = 0.55;
        ctx.beginPath(); ctx.moveTo(x + w * tr[0], y + h * 0.34); ctx.lineTo(x + w * tr[0] + h * 0.13, y + h * 0.72); ctx.lineTo(x + w * tr[0] - h * 0.13, y + h * 0.72); ctx.closePath(); ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  return {
    COLORS: COLORS, THEMES: THEMES, ICON_OF: ICON_OF, PATTERN_OF: PATTERN_OF,
    rr: rr, starPath: starPath, heartPath: heartPath, drawPattern: drawPattern, drawIcon: drawIcon,
    drawIconBadge: drawIconBadge, drawArrow: drawArrow, drawVehicle: drawVehicle,
    drawPassengerToken: drawPassengerToken, drawPerson: drawPerson, drawBackdrop: drawBackdrop
  };
});
