/* Original menu artwork, part 13: the Daily Sudoku card.
   Adds one <symbol> to the menu sprite that menu-art.js and its siblings already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;
  var p = [];
  var OUT = ' stroke="#0e1f33" stroke-linejoin="round"';
  var INK = "#172b45", DEEP = "#0e1f33", BLUE = "#1d5fa8", GOLD = "#f2b632", CREAM = "#f6ecd8", PAPER = "#fffaf0";

  // Coral desk backdrop with two soft circles
  p.push('<rect width="480" height="360" fill="#c9562a"/>');
  p.push('<circle cx="446" cy="22" r="140" fill="#d96a3c"/>');
  p.push('<circle cx="8" cy="362" r="132" fill="#af461e"/>');

  // The board: a 9 by 9 grid tilted a little. Origin and size of the inner grid:
  var BX = 96, BY = 42, BS = 272, PAD = 16, G = BS - PAD * 2, CELL = G / 9;
  p.push('<g transform="rotate(-5 232 178)">');
  p.push('<rect x="' + BX + '" y="' + (BY + 9) + '" width="' + BS + '" height="' + BS + '" rx="28" fill="#0b1a2c"/>');
  p.push('<rect x="' + BX + '" y="' + BY + '" width="' + BS + '" height="' + BS + '" rx="28" fill="' + PAPER + '"' + OUT + ' stroke-width="6"/>');
  var gx = BX + PAD, gy = BY + PAD;
  // Soft wash on the middle box and on the middle row and column, like the game highlight.
  p.push('<rect x="' + (gx + CELL * 3) + '" y="' + (gy + CELL * 3) + '" width="' + (CELL * 3) + '" height="' + (CELL * 3) + '" fill="#fbe7b4"/>');
  p.push('<rect x="' + gx + '" y="' + (gy + CELL * 4) + '" width="' + G + '" height="' + CELL + '" fill="#f8d27a" opacity=".45"/>');
  p.push('<rect x="' + (gx + CELL * 4) + '" y="' + gy + '" width="' + CELL + '" height="' + G + '" fill="#f8d27a" opacity=".45"/>');
  // Thin cell lines
  for (var i = 1; i < 9; i++) {
    if (i % 3 === 0) continue;
    var lx = gx + i * CELL, ly = gy + i * CELL;
    p.push('<line x1="' + lx + '" y1="' + gy + '" x2="' + lx + '" y2="' + (gy + G) + '" stroke="#172b45" stroke-width="1.6" opacity=".35"/>');
    p.push('<line x1="' + gx + '" y1="' + ly + '" x2="' + (gx + G) + '" y2="' + ly + '" stroke="#172b45" stroke-width="1.6" opacity=".35"/>');
  }
  // Thick box lines
  for (var b = 1; b < 3; b++) {
    var tx = gx + b * 3 * CELL, ty = gy + b * 3 * CELL;
    p.push('<line x1="' + tx + '" y1="' + gy + '" x2="' + tx + '" y2="' + (gy + G) + '" stroke="' + DEEP + '" stroke-width="4.5"/>');
    p.push('<line x1="' + gx + '" y1="' + ty + '" x2="' + (gx + G) + '" y2="' + ty + '" stroke="' + DEEP + '" stroke-width="4.5"/>');
  }
  // The gold picked cell at row 5, column 5 with a navy 5
  p.push('<rect x="' + (gx + CELL * 4 - 1) + '" y="' + (gy + CELL * 4 - 1) + '" width="' + (CELL + 2) + '" height="' + (CELL + 2) + '" fill="' + GOLD + '" stroke="' + DEEP + '" stroke-width="3"/>');

  // A few numbers: givens in ink, two player numbers in blue.
  var nums = [
    [0, 0, "5", "ink"], [0, 4, "7", "ink"], [0, 8, "8", "ink"],
    [1, 2, "3", "ink"], [1, 6, "9", "ink"],
    [2, 1, "8", "ink"], [2, 3, "4", "ink"], [2, 7, "6", "ink"],
    [3, 2, "1", "ink"], [3, 5, "7", "ink"], [3, 8, "4", "ink"],
    [4, 3, "9", "ink"], [4, 4, "5", "big"], [4, 6, "2", "ink"],
    [5, 0, "6", "blue"], [5, 7, "3", "ink"],
    [6, 1, "7", "ink"], [6, 5, "2", "ink"], [6, 8, "9", "ink"],
    [7, 2, "4", "blue"], [7, 6, "5", "ink"],
    [8, 0, "3", "ink"], [8, 4, "8", "ink"], [8, 7, "1", "ink"]
  ];
  for (var n = 0; n < nums.length; n++) {
    var r = nums[n][0], c = nums[n][1], t = nums[n][2], kind = nums[n][3];
    var cx = gx + (c + 0.5) * CELL, cy = gy + (r + 0.5) * CELL + 1;
    var size = kind === "big" ? 23 : 19;
    var col = kind === "blue" ? BLUE : (kind === "big" ? DEEP : INK);
    p.push('<text x="' + cx + '" y="' + (cy + size * 0.34) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="' + size + '" fill="' + col + '">' + t + '</text>');
  }
  // Pencil marks in one empty cell: four small numbers in the corner cell.
  var nx = gx + 8 * CELL, ny = gy + 1 * CELL;
  var marks = [[1 / 3, 1 / 3, "2"], [2 / 3, 1 / 3, "6"], [1 / 3, 2 / 3, "8"], [2 / 3, 2 / 3, "9"]];
  for (var m = 0; m < marks.length; m++) {
    p.push('<text x="' + (nx + marks[m][0] * CELL) + '" y="' + (ny + marks[m][1] * CELL + 3) + '" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="9" fill="#536070">' + marks[m][2] + '</text>');
  }
  p.push('</g>');

  // A chunky pencil leaning on the board at the lower right
  p.push('<g transform="rotate(36 396 262)">');
  p.push('<rect x="386" y="168" width="34" height="150" rx="7" fill="#0b1a2c" transform="translate(5 6)"/>');
  p.push('<rect x="386" y="168" width="34" height="150" rx="7" fill="' + GOLD + '"' + OUT + ' stroke-width="5"/>');
  p.push('<rect x="386" y="168" width="34" height="30" rx="7" fill="#e0703a"' + OUT + ' stroke-width="5"/>');
  p.push('<path d="M403 318 419 356 387 356Z" fill="' + CREAM + '"' + OUT + ' stroke-width="5"/>');
  p.push('<path d="M399 342 407 354 391 354Z" fill="' + INK + '"/>');
  p.push('<path d="M393 214v92M413 214v92" fill="none" stroke="#a86f0f" stroke-width="3" opacity=".55"/>');
  p.push('</g>');

  // Sparkles
  function spark(x, y, r, fill) {
    p.push('<path d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="' + fill + '"/>');
  }
  spark(60, 70, 13, "#f8d27a");
  spark(438, 150, 10, "#fffaf0");
  spark(48, 214, 9, "#fffaf0");
  spark(330, 330, 11, "#f8d27a");

  // A small home-chip in the top left: a solved rank of four gold tiles
  p.push('<g transform="rotate(-6 76 44)">');
  p.push('<rect x="20" y="22" width="120" height="42" rx="16" fill="' + GOLD + '"' + OUT + ' stroke-width="5"/>');
  for (var t2 = 0; t2 < 4; t2++) {
    p.push('<rect x="' + (33 + t2 * 24) + '" y="32" width="18" height="22" rx="5" fill="' + PAPER + '" stroke="' + DEEP + '" stroke-width="3.5"/>');
  }
  p.push('</g>');

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-sudoku" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + p.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
