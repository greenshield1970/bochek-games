/* Original menu artwork, part 18: the Laundry Rush card.
   Adds one <symbol> to the menu sprite that menu-art.js and its siblings already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;
  var p = [];
  var DEEP = "#0e1f33", INK = "#172b45", PAPER = "#fffaf0", GOLD = "#f2b632", CORAL = "#d9543b", AQUA = "#38b2a3";
  var SERIF = "Georgia, 'Times New Roman', serif";

  function rr(x, y, w, h, r, fill, stroke, sw) {
    p.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 3) + '"' : '') + '/>');
  }
  function circle(cx, cy, r, fill, stroke, sw) {
    p.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 3) + '"' : '') + '/>');
  }
  function text(x, y, str, size, fill, font, weight, extra) {
    p.push('<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="' + (font || SERIF) + '" font-weight="' + (weight || 700) +
      '" font-size="' + size + '" fill="' + fill + '"' + (extra ? ' ' + extra : '') + '>' + str + '</text>');
  }

  // Teal suds backdrop with two soft circles
  p.push('<rect width="480" height="360" fill="#17897c"/>');
  p.push('<circle cx="468" cy="14" r="132" fill="#229c8d"/>');
  p.push('<circle cx="4" cy="364" r="118" fill="#116e63"/>');

  // Floating bubbles
  circle(58, 158, 13, "rgba(255,250,240,.28)", PAPER, 3);
  circle(92, 128, 7, "rgba(255,250,240,.28)", PAPER, 2.5);
  circle(352, 168, 10, "rgba(255,250,240,.28)", PAPER, 2.5);
  circle(388, 104, 6, "rgba(255,250,240,.28)", PAPER, 2.5);
  circle(132, 196, 6, "rgba(255,250,240,.28)", PAPER, 2.5);
  circle(30, 214, 7, "rgba(255,250,240,.28)", PAPER, 2.5);

  // Wordmark banner
  rr(46, 62, 388, 56, 28, DEEP, GOLD, 4);
  circle(74, 90, 5, GOLD);
  circle(406, 90, 5, GOLD);
  text(240, 100, "LAUNDRY RUSH", 31, PAPER, SERIF, 700, 'letter-spacing="1.5"');

  // Big chunky washer in the middle
  rr(160, 152, 160, 168, 24, PAPER, INK, 7);
  rr(176, 166, 128, 18, 6, "#cfeee9", INK, 4);
  circle(190, 175, 4, CORAL, INK, 2);
  circle(204, 175, 4, GOLD, INK, 2);
  rr(246, 172, 44, 7, 3.5, INK);
  circle(240, 256, 52, INK);
  circle(240, 256, 40, "#8fdcd2", GOLD, 7);
  // T-shirt tumbling in the suds
  p.push('<path d="M218 246l14-11 8 6 8-6 14 11-7 11-6-4v22h-18v-22l-6 4z" fill="' + CORAL + '" stroke="' + DEEP + '" stroke-width="4" stroke-linejoin="round"/>');
  circle(262, 236, 6, PAPER, DEEP, 2.5);
  circle(268, 266, 4.5, PAPER, DEEP, 2.5);
  circle(220, 276, 4, PAPER, DEEP, 2.5);
  circle(214, 252, 3.4, PAPER, DEEP, 2.5);
  // Feet
  rr(178, 316, 24, 12, 5, DEEP);
  rr(278, 316, 24, 12, 5, DEEP);

  // Laundry basket on the left with clothes peeking out
  rr(78, 250, 34, 24, 11, AQUA, INK, 5);
  rr(66, 270, 52, 26, 12, CORAL, INK, 5);
  p.push('<path d="M62 302c0-22 14-34 28-34s28 12 28 34" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/>');
  p.push('<path d="M42 302h88l-12 54H54z" fill="#e8b56a" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round"/>');
  p.push('<path d="M58 318h56M62 334h48M74 308l-6 44M98 308l6 44" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" opacity=".55"/>');

  // Folded towel stack on the right
  rr(362, 296, 98, 22, 8, GOLD, INK, 5);
  rr(368, 274, 86, 22, 8, AQUA, INK, 5);
  rr(374, 252, 74, 22, 8, CORAL, INK, 5);
  p.push('<path d="M386 263h50M380 285h62M374 307h74" fill="none" stroke="' + PAPER + '" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>');

  // Shiny coin top right
  circle(416, 196, 26, GOLD, INK, 5);
  circle(416, 196, 16, "none", "#b07413", 3.5);
  text(416, 204, "L", 22, DEEP, SERIF, 700);

  // Sparkles
  circle(138, 140, 4.5, "#ffe08a");
  circle(342, 144, 4, "#ffe08a");
  circle(352, 334, 4, "#ffe08a");
  circle(40, 256, 4, "#bfe6e0");

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-laundry-rush" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + p.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
