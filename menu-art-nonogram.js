/* Original menu artwork, part 15: the Daily Nonogram card.
   Adds one <symbol> to the menu sprite that menu-art.js and its siblings already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;
  var p = [];
  var OUT = ' stroke="#0e1f33" stroke-linejoin="round"';
  var INK = "#172b45", DEEP = "#0e1f33", PAPER = "#fffaf0", CREAM = "#f6ecd8", GOLD = "#f2b632", CORAL = "#c95a3d", TEAL = "#2f7a6a", NIGHT = "#223550";

  // Teal desk backdrop with two soft circles
  p.push('<rect width="480" height="360" fill="' + TEAL + '"/>');
  p.push('<circle cx="446" cy="22" r="140" fill="#46927f"/>');
  p.push('<circle cx="8" cy="362" r="132" fill="#225e52"/>');

  // The puzzle card: clue strips on the top and left, a 5 by 5 pixel fish taking shape
  var BX = 112, BY = 40, BW = 256, BH = 280, PAD = 14, CLUE = 46;
  var gx = BX + PAD + CLUE, gy = BY + PAD + CLUE;
  var CELL = (BW - PAD * 2 - CLUE) / 5;

  p.push('<g transform="rotate(4 240 182)">');
  p.push('<rect x="' + BX + '" y="' + (BY + 9) + '" width="' + BW + '" height="' + BH + '" rx="26" fill="#0b1a2c"/>');
  p.push('<rect x="' + BX + '" y="' + BY + '" width="' + BW + '" height="' + BH + '" rx="26" fill="' + PAPER + '"' + OUT + ' stroke-width="6"/>');

  // Clue strips
  p.push('<rect x="' + (BX + 6) + '" y="' + (BY + 6) + '" width="' + (BW - 12) + '" height="' + (PAD + CLUE - 6) + '" rx="14" fill="' + CREAM + '"/>');
  p.push('<rect x="' + (BX + 6) + '" y="' + (BY + 6) + '" width="' + (PAD + CLUE - 6) + '" height="' + (BH - 12) + '" rx="14" fill="' + CREAM + '"/>');

  // Row clues (right aligned in the left strip)
  var rowsText = ["2", "4", "5", "4", "1 1"];
  for (var r = 0; r < 5; r++) {
    p.push('<text x="' + (gx - 9) + '" y="' + (gy + r * CELL + CELL * 0.62) + '" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="17" fill="' + INK + '">' + rowsText[r] + '</text>');
  }
  // Column clues (bottom aligned in the top strip)
  var colsText = ["1", "4", "3", "4", "3"];
  for (var c = 0; c < 5; c++) {
    p.push('<text x="' + (gx + c * CELL + CELL * 0.5) + '" y="' + (gy - 9) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="17" fill="' + INK + '">' + colsText[c] + '</text>');
  }

  // Grid cells: the Minnow picture, filled squares gold with a navy eye, empty squares cream
  var FISH = ["..##.", ".####", "#####", ".####", ".#.#."];
  for (var rr = 0; rr < 5; rr++) {
    for (var cc = 0; cc < 5; cc++) {
      var x = gx + cc * CELL, y = gy + rr * CELL;
      var on = FISH[rr].charAt(cc) === "#";
      var eye = rr === 2 && cc === 2;
      p.push('<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="' + (CELL - 4) + '" height="' + (CELL - 4) + '" rx="7" fill="' + (on ? (eye ? INK : GOLD) : "#f3e8d0") + '"' + (on ? OUT + ' stroke-width="3.5"' : ' stroke="#c9b993" stroke-width="2"') + '/>');
      if (on && !eye) p.push('<rect x="' + (x + 7) + '" y="' + (y + 7) + '" width="' + (CELL - 22) + '" height="6" rx="3" fill="#fff3cf" opacity=".55"/>');
    }
  }
  // Thick grid frame around the cells
  p.push('<rect x="' + gx + '" y="' + gy + '" width="' + (CELL * 5) + '" height="' + (CELL * 5) + '" rx="6" fill="none" stroke="' + INK + '" stroke-width="3.5"/>');
  p.push('</g>');

  // Gold chip at the top left: a tiny 3 by 3 pixel mark
  p.push('<g transform="rotate(-6 82 88)">');
  p.push('<rect x="24" y="70" width="118" height="46" rx="16" fill="#0b1a2c"/>');
  p.push('<rect x="20" y="66" width="118" height="46" rx="16" fill="' + GOLD + '"' + OUT + ' stroke-width="5"/>');
  var mini = [[0, 0], [1, 0], [1, 1], [2, 1], [0, 2], [2, 2]];
  for (var m = 0; m < mini.length; m++) {
    p.push('<rect x="' + (36 + mini[m][1] * 10) + '" y="' + (73 + mini[m][0] * 10) + '" width="8" height="8" rx="2" fill="' + DEEP + '"/>');
  }
  for (var e = 0; e < 9; e++) {
    var mr = Math.floor(e / 3), mc = e % 3;
    if (mini.some(function (q) { return q[0] === mr && q[1] === mc; })) continue;
    p.push('<rect x="' + (36 + mc * 10) + '" y="' + (73 + mr * 10) + '" width="8" height="8" rx="2" fill="none" stroke="' + DEEP + '" stroke-width="2" opacity=".55"/>');
  }
  p.push('<text x="102" y="96" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="21" fill="' + DEEP + '">5×5</text>');
  p.push('</g>');

  // Coral check badge at the lower right
  p.push('<g transform="rotate(8 410 286)">');
  p.push('<circle cx="412" cy="290" r="35" fill="#0b1a2c"/>');
  p.push('<circle cx="408" cy="286" r="35" fill="' + CORAL + '"' + OUT + ' stroke-width="5"/>');
  p.push('<path d="M392 287l11 11 21-24" fill="none" stroke="' + PAPER + '" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>');
  p.push('</g>');

  // A little X tile and a gold star tile floating beside the card
  p.push('<g transform="rotate(-12 70 236)">');
  p.push('<rect x="46" y="216" width="46" height="46" rx="12" fill="' + NIGHT + '"' + OUT + ' stroke-width="5"/>');
  p.push('<path d="M59 229l20 20M79 229l-20 20" fill="none" stroke="' + PAPER + '" stroke-width="6" stroke-linecap="round"/>');
  p.push('</g>');

  // Sparkles
  function spark(x, y, r, fill) {
    p.push('<path d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="' + fill + '"/>');
  }
  spark(442, 150, 10, "#fffaf0");
  spark(56, 152, 11, "#f8d27a");
  spark(48, 320, 8, "#fffaf0");
  spark(430, 62, 9, "#f8d27a");
  spark(388, 104, 7, "#fffaf0");

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-nonogram" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + p.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
