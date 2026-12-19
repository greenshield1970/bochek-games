/* Original menu artwork, part 14: the Daily Minesweeper card.
   Adds one <symbol> to the menu sprite that menu-art.js and its siblings already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;
  var p = [];
  var OUT = ' stroke="#0e1f33" stroke-linejoin="round"';
  var INK = "#172b45", DEEP = "#0e1f33", PAPER = "#fffaf0", CREAM = "#f6ecd8", GOLD = "#f2b632", CORAL = "#c9562a";

  // Teal desk backdrop with two soft circles
  p.push('<rect width="480" height="360" fill="#2f7a6a"/>');
  p.push('<circle cx="446" cy="22" r="140" fill="#46927f"/>');
  p.push('<circle cx="8" cy="362" r="132" fill="#225e52"/>');

  // The board: a chunky 4 by 4 minefield tilted a little
  var BX = 100, BY = 40, BS = 276, PAD = 16, G = BS - PAD * 2, CELL = G / 4;
  var gx = BX + PAD, gy = BY + PAD;
  function cx(c) { return gx + (c + 0.5) * CELL; }
  function cy(r) { return gy + (r + 0.5) * CELL; }

  p.push('<g transform="rotate(4 238 178)">');
  p.push('<rect x="' + BX + '" y="' + (BY + 9) + '" width="' + BS + '" height="' + BS + '" rx="28" fill="#0b1a2c"/>');
  p.push('<rect x="' + BX + '" y="' + BY + '" width="' + BS + '" height="' + BS + '" rx="28" fill="' + PAPER + '"' + OUT + ' stroke-width="6"/>');

  // Cell lists: closed tiles, open numbers, the mine, the flag
  var closed = [[0, 1], [0, 3], [1, 0], [1, 2], [2, 1], [2, 3], [3, 0], [3, 2], [3, 3]];
  var numbers = [[0, 0, "1", "#1d5fa8"], [0, 2, "2", "#2f7a5a"], [1, 1, "3", "#c8322d"], [2, 0, "2", "#2f7a5a"], [3, 1, "1", "#1d5fa8"]];
  var MINE = [2, 2], FLAG = [1, 3];

  // Mine cell: red wash behind it
  p.push('<rect x="' + (gx + MINE[1] * CELL + 1) + '" y="' + (gy + MINE[0] * CELL + 1) + '" width="' + (CELL - 2) + '" height="' + (CELL - 2) + '" rx="6" fill="#fbe0dc"/>');

  // Closed tiles: raised cream chunky squares
  for (var i = 0; i < closed.length; i++) {
    var r = closed[i][0], c = closed[i][1];
    var x = gx + c * CELL, y = gy + r * CELL;
    p.push('<rect x="' + (x + 3) + '" y="' + (y + 4) + '" width="' + (CELL - 7) + '" height="' + (CELL - 7) + '" rx="9" fill="#c7b28a"/>');
    p.push('<rect x="' + (x + 3) + '" y="' + (y + 3) + '" width="' + (CELL - 6) + '" height="' + (CELL - 7) + '" rx="9" fill="#e3d2ae"' + OUT + ' stroke-width="3.5"/>');
    p.push('<rect x="' + (x + 10) + '" y="' + (y + 9) + '" width="' + (CELL - 20) + '" height="9" rx="4.5" fill="#f6ecd8"/>');
  }

  // Open numbers
  for (var n = 0; n < numbers.length; n++) {
    var t = numbers[n];
    p.push('<text x="' + cx(t[1]) + '" y="' + (cy(t[0]) + 12) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="36" fill="' + t[3] + '">' + t[2] + '</text>');
  }

  // The mine: navy body, spikes, glint
  var mx = cx(MINE[1]), my = cy(MINE[0]), mr = CELL * 0.25;
  for (var k = 0; k < 4; k++) {
    var a = Math.PI / 4 * k;
    var dx = Math.cos(a) * mr * 1.55, dy = Math.sin(a) * mr * 1.55;
    p.push('<line x1="' + (mx - dx) + '" y1="' + (my - dy) + '" x2="' + (mx + dx) + '" y2="' + (my + dy) + '" stroke="' + DEEP + '" stroke-width="' + (mr * 0.52) + '" stroke-linecap="round"/>');
  }
  p.push('<circle cx="' + mx + '" cy="' + my + '" r="' + mr + '" fill="' + DEEP + '"/>');
  p.push('<circle cx="' + mx + '" cy="' + my + '" r="' + (mr * 0.84) + '" fill="' + INK + '"/>');
  p.push('<circle cx="' + (mx - mr * 0.32) + '" cy="' + (my - mr * 0.32) + '" r="' + (mr * 0.26) + '" fill="' + PAPER + '"/>');

  // The flag on its closed tile
  var fx = cx(FLAG[1]), fy = cy(FLAG[0]);
  var px = fx - 10, top = fy - 27, foot = fy + 24;
  p.push('<rect x="' + (px - 2.5) + '" y="' + top + '" width="6" height="' + (foot - top) + '" rx="3" fill="' + DEEP + '"/>');
  p.push('<path d="M' + (px + 3) + ' ' + (top + 1) + ' L' + (px + 35) + ' ' + (top + 13) + ' L' + (px + 3) + ' ' + (top + 25) + ' Z" fill="' + CORAL + '"' + OUT + ' stroke-width="4"/>');
  p.push('<rect x="' + (px - 14) + '" y="' + (foot - 4) + '" width="29" height="10" rx="5" fill="' + DEEP + '"/>');
  p.push('</g>');

  // A gold chip at the top left: a small flag and the flags-left count
  p.push('<g transform="rotate(-6 82 88)">');
  p.push('<rect x="24" y="70" width="122" height="44" rx="16" fill="#0b1a2c"/>');
  p.push('<rect x="20" y="66" width="122" height="44" rx="16" fill="' + GOLD + '"' + OUT + ' stroke-width="5"/>');
  p.push('<rect x="37" y="75" width="5" height="26" rx="2.5" fill="' + DEEP + '"/>');
  p.push('<path d="M42 76 67 84 42 92Z" fill="' + CORAL + '"' + OUT + ' stroke-width="3.5"/>');
  p.push('<text x="112" y="97" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="26" fill="' + DEEP + '">10</text>');
  p.push('</g>');

  // Sparkles
  function spark(x, y, r, fill) {
    p.push('<path d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="' + fill + '"/>');
  }
  spark(440, 160, 10, "#fffaf0");
  spark(54, 152, 11, "#f8d27a");
  spark(50, 250, 8, "#fffaf0");
  spark(432, 300, 12, "#f8d27a");
  spark(388, 118, 7, "#f8d27a");

  // A chunky coral pennant pin leaning at the lower right
  p.push('<g transform="rotate(22 420 272)">');
  p.push('<rect x="414" y="218" width="10" height="74" rx="5" fill="' + DEEP + '"/>');
  p.push('<path d="M424 220 458 234 424 248Z" fill="' + CORAL + '"' + OUT + ' stroke-width="4.5"/>');
  p.push('</g>');

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-minesweeper" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + p.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
