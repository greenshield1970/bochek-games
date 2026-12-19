/* Original menu artwork, part 17: the Bus Station Jam card.
   Adds one <symbol> to the menu sprite that menu-art.js and its siblings already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;
  var p = [];
  var DEEP = "#0e1f33", INK = "#172b45", PAPER = "#fffaf0", CREAM = "#f6ecd8", GOLD = "#f2b632", ROAD = "#22374f";
  var SERIF = "Georgia, 'Times New Roman', serif";
  var SANS = "Arial, Helvetica, sans-serif";
  var COL = {
    a: ["#d9543b", "#fffaf0"],
    b: ["#17897c", "#fffaf0"],
    c: ["#f0b02a", "#2b1e04"],
    d: ["#3d6ad4", "#fffaf0"]
  };

  function rr(x, y, w, h, r, fill, stroke, sw, dash) {
    p.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 3) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') : '') + '/>');
  }
  function circle(cx, cy, r, fill, stroke, sw) {
    p.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 3) + '"' : '') + '/>');
  }
  function text(x, y, str, size, fill, font, weight, extra) {
    p.push('<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="' + (font || SANS) + '" font-weight="' + (weight || 700) +
      '" font-size="' + size + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '>' + str + '</text>');
  }

  // Teal backdrop with two soft circles
  p.push('<rect width="480" height="360" fill="#2f7a6a"/>');
  p.push('<circle cx="472" cy="8" r="128" fill="#3b8c7a"/>');
  p.push('<circle cx="2" cy="368" r="112" fill="#276458"/>');

  // The loop road: navy asphalt, inked kerbs and a dotted cream centre line
  p.push('<ellipse cx="240" cy="222" rx="198" ry="72" fill="none" stroke="' + INK + '" stroke-width="42"/>');
  p.push('<ellipse cx="240" cy="222" rx="198" ry="72" fill="none" stroke="' + ROAD + '" stroke-width="32"/>');
  p.push('<ellipse cx="240" cy="222" rx="198" ry="72" fill="none" stroke="#f3e3c3" stroke-width="4" stroke-dasharray="4 15" stroke-linecap="round"/>');

  // Wordmark banner
  rr(44, 56, 392, 54, 27, DEEP, GOLD, 4);
  circle(72, 83, 5, GOLD);
  circle(408, 83, 5, GOLD);
  text(240, 92, "BUS STATION JAM", 31, PAPER, SERIF, 700, 'letter-spacing="1.5"');

  // Waiting stops around the loop
  function stopCard(x, y, num, chips) {
    var cw = 30, gap = 4, cardW = 27 + chips.length * cw + (chips.length - 1) * gap + 7, cardH = 34;
    rr(x, y, cardW, cardH, 11, PAPER, INK, 4);
    circle(x + 16, y + cardH / 2, 8.5, INK);
    text(x + 16, y + cardH / 2 + 3.8, num, 11, PAPER, SANS, 900);
    chips.forEach(function (ch, i) {
      var cx = x + 28 + i * (cw + gap), cy = y + 6;
      var fg = COL[ch[0]][1];
      rr(cx, cy, cw, 22, 11, COL[ch[0]][0], INK, 3);
      circle(cx + 10, cy + 8, 3.4, fg);
      p.push('<path d="M' + (cx + 5) + ' ' + (cy + 19) + 'c0-3.4 2.3-5.3 5-5.3s5 1.9 5 5.3z" fill="' + fg + '"/>');
      text(cx + 20.5, cy + 15.6, ch[1], 12, fg, SANS, 900);
    });
  }
  stopCard(28, 118, "1", [["a", 2], ["b", 1]]);
  stopCard(320, 106, "2", [["c", 1], ["d", 1]]);
  stopCard(314, 258, "3", [["b", 2]]);

  // Parking bay sign inside the loop
  rr(356, 190, 44, 44, 11, PAPER, INK, 4, "6 5");
  text(378, 226, "P", 27, INK, SERIF, 700);

  // The chunky coral bus in the middle of the loop
  rr(170, 186, 148, 60, 16, DEEP);
  rr(164, 190, 148, 58, 15, "#d9543b", DEEP, 5);
  rr(222, 197, 66, 17, 5, PAPER, DEEP, 3);
  rr(172, 197, 44, 17, 5, "#ffe2d9", DEEP, 3);
  circle(186, 233, 6.5, DEEP, PAPER, 2.5);
  circle(206, 233, 6.5, DEEP, PAPER, 2.5);
  circle(226, 233, 6.5, DEEP, PAPER, 2.5);
  circle(266, 232, 12, PAPER, DEEP, 3.5);
  text(266, 237.4, "C", 15, DEEP, SERIF, 700);
  // wheels
  circle(196, 248, 13, DEEP, PAPER, 4);
  circle(288, 248, 13, DEEP, PAPER, 4);
  circle(196, 248, 4.6, "#f2b632");
  circle(288, 248, 4.6, "#f2b632");

  // A few sparkles
  circle(440, 138, 5, "#ffd97a");
  circle(64, 196, 4, "#ffd97a");
  circle(252, 122, 3.5, "#bfe4d9");

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-bus-station-jam" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + p.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
