/* Original menu artwork, part 6: the Daily Mini Crossword card.
   Adds one <symbol> to the menu sprite that menu-art.js and menu-art-2.js already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;

  // A real corner-block mini grid from the puzzle bank: #PEN# / LILAC / OLIVE / TOTAL / #TELL
  var rows = ["#PEN#", "LILAC", "OLIVE", "TOTAL", "#TELL"];
  var nums = { "0,1": "1", "1,0": "2", "1,2": "3", "1,3": "4", "2,0": "5", "3,0": "6" };
  var TILE = 40, STEP = 46, SX = 139, SY = 61;

  var parts = [];
  parts.push('<rect width="480" height="360" fill="#172b45"/>');
  parts.push('<circle cx="428" cy="54" r="94" fill="#1e3a59"/>');
  parts.push('<circle cx="28" cy="338" r="102" fill="#1c3654"/>');
  parts.push('<g transform="rotate(-3 240 180)">');
  parts.push('<rect x="113" y="60" width="294" height="238" rx="22" fill="#0e1f33" opacity=".6"/>');
  parts.push('<rect x="104" y="50" width="294" height="238" rx="22" fill="#f6ecd8" stroke="#0e1f33" stroke-width="9"/>');

  for (var r = 0; r < 5; r++) {
    for (var c = 0; c < 5; c++) {
      var x = SX + c * STEP, y = SY + r * STEP;
      var ch = rows[r].charAt(c);
      if (ch === "#") {
        parts.push('<rect x="' + x + '" y="' + y + '" width="' + TILE + '" height="' + TILE + '" rx="8" fill="#172b45"/>');
        continue;
      }
      var fill = "#fffaf0", ink = "#172b45", stroke = "#172b45";
      if (r === 2) { fill = "#f2b632"; stroke = "#a86f0f"; }
      if (r === 2 && c === 2) { fill = "#c9562a"; ink = "#fffaf0"; stroke = "#8e3417"; }
      parts.push('<rect x="' + x + '" y="' + y + '" width="' + TILE + '" height="' + TILE + '" rx="8" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3.4"/>');
      var n = nums[r + "," + c];
      if (n) parts.push('<text x="' + (x + 8) + '" y="' + (y + 14) + '" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="10" fill="' + (r === 2 ? "#5c3c08" : "#4c5b6d") + '">' + n + '</text>');
      parts.push('<text x="' + (x + TILE / 2) + '" y="' + (y + TILE / 2 + 8.5) + '" text-anchor="middle" font-family="Georgia, \'Times New Roman\', serif" font-weight="700" font-size="23" fill="' + ink + '">' + ch + '</text>');
    }
  }
  parts.push('</g>');

  // Roundel with a four-point sparkle: the puzzle is solved.
  parts.push('<circle cx="392" cy="290" r="33" fill="#0e1f33" opacity=".6"/>');
  parts.push('<circle cx="388" cy="285" r="31" fill="#c9562a" stroke="#0e1f33" stroke-width="6"/>');
  parts.push('<path d="M388 266c2 12 6.4 16.4 18.4 18.4-12 2-16.4 6.4-18.4 18.4-2-12-6.4-16.4-18.4-18.4 12-2 16.4-6.4 18.4-18.4Z" fill="#f6ecd8"/>');

  // Sparks.
  parts.push('<g fill="#f2c14e">');
  parts.push('<path d="M74 44c1.8 11 6.4 15.6 17.4 17.4C80.4 63.2 75.8 67.8 74 78.8 72.2 67.8 67.6 63.2 56.6 61.4 67.6 59.6 72.2 55 74 44Z"/>');
  parts.push('<circle cx="106" cy="88" r="4"/>');
  parts.push('</g>');
  parts.push('<g fill="#fffaf0" opacity=".85">');
  parts.push('<path d="M434 232c1.6 10 5.8 14.2 15.8 15.8-10 1.6-14.2 5.8-15.8 15.8-1.6-10-5.8-14.2-15.8-15.8 10-1.6 14.2-5.8 15.8-15.8Z"/>');
  parts.push('<circle cx="52" cy="252" r="4"/>');
  parts.push('<circle cx="438" cy="150" r="3"/>');
  parts.push('</g>');

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-mini" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + parts.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
