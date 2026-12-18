/* Original menu artwork, part 5: the Daily Strands card.
   Adds one <symbol> to the menu sprite that menu-art.js and menu-art-2.js already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;

  var rows = ["STRAND", "WATERS", "PIERCA", "LOONSB"];
  var blue = { "1,0": 1, "1,1": 1, "1,2": 1, "1,3": 1, "1,4": 1, "2,0": 1, "2,1": 1, "2,2": 1, "2,3": 1, "3,0": 1, "3,1": 1, "3,2": 1, "3,3": 1, "3,4": 1 };
  var TILE = 38, STEP = 44, SX = 111, SY = 95;
  function cx(c) { return SX + c * STEP + TILE / 2; }
  function cy(r) { return SY + r * STEP + TILE / 2; }

  var parts = [];
  parts.push('<rect width="480" height="360" fill="#172b45"/>');
  parts.push('<circle cx="428" cy="54" r="94" fill="#1e3a59"/>');
  parts.push('<circle cx="28" cy="338" r="102" fill="#1c3654"/>');
  parts.push('<g transform="rotate(-4 240 182)">');
  parts.push('<rect x="113" y="64" width="294" height="238" rx="22" fill="#0e1f33" opacity=".6"/>');
  parts.push('<rect x="104" y="54" width="294" height="238" rx="22" fill="#f6ecd8" stroke="#0e1f33" stroke-width="9"/>');

  // The winding word paths: gold across the top row, blue along three theme-word rows.
  var paths = [
    { pts: [[0, 0], [5, 0]], color: "#a86f0f" },
    { pts: [[0, 1], [4, 1]], color: "#2f6694" },
    { pts: [[0, 2], [3, 2]], color: "#2f6694" },
    { pts: [[0, 3], [4, 3]], color: "#2f6694" }
  ];
  for (var pi = 0; pi < paths.length; pi++) {
    var d = "";
    var pts = paths[pi].pts;
    for (var k = 0; k < pts.length; k++) d += (k ? "L" : "M") + cx(pts[k][0]) + " " + cy(pts[k][1]);
    parts.push('<path d="' + d + '" fill="none" stroke="' + paths[pi].color + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>');
  }

  // Letters and tiles.
  for (var r = 0; r < rows.length; r++) {
    for (var c = 0; c < 6; c++) {
      var x = SX + c * STEP, y = SY + r * STEP;
      var fill = "#fffaf0", ink = "#172b45", stroke = "#172b45";
      if (r === 0) { fill = "#f2b632"; stroke = "#a86f0f"; }
      else if (blue[r + "," + c]) { fill = "#4b8cc4"; ink = "#fffaf0"; stroke = "#2f6694"; }
      parts.push('<rect x="' + x + '" y="' + y + '" width="' + TILE + '" height="' + TILE + '" rx="10" fill="' + fill + '" stroke="' + stroke + '" stroke-width="4"/>');
      parts.push('<text x="' + (x + TILE / 2) + '" y="' + (y + TILE / 2 + 7) + '" text-anchor="middle" font-family="Georgia, \'Times New Roman\', serif" font-weight="700" font-size="21" fill="' + ink + '">' + rows[r].charAt(c) + '</text>');
    }
  }
  parts.push('</g>');

  // Roundel with a four-point sparkle: the puzzle is solved.
  parts.push('<circle cx="392" cy="290" r="33" fill="#0e1f33" opacity=".6"/>');
  parts.push('<circle cx="388" cy="285" r="31" fill="#c9562a" stroke="#0e1f33" stroke-width="6"/>');
  parts.push('<path d="M388 266c2 12 6.4 16.4 18.4 18.4-12 2-16.4 6.4-18.4 18.4-2-12-6.4-16.4-18.4-18.4 12-2 16.4-6.4 18.4-18.4Z" fill="#f6ecd8"/>');

  // Sparks.
  parts.push('<g fill="#f2c14e">');
  parts.push('<path d="M76 44c1.8 11 6.4 15.6 17.4 17.4C82.4 63.2 77.8 67.8 76 78.8 74.2 67.8 69.6 63.2 58.6 61.4 69.6 59.6 74.2 55 76 44Z"/>');
  parts.push('<circle cx="108" cy="88" r="4"/>');
  parts.push('</g>');
  parts.push('<g fill="#fffaf0" opacity=".85">');
  parts.push('<path d="M432 232c1.6 10 5.8 14.2 15.8 15.8-10 1.6-14.2 5.8-15.8 15.8-1.6-10-5.8-14.2-15.8-15.8 10-1.6 14.2-5.8 15.8-15.8Z"/>');
  parts.push('<circle cx="52" cy="252" r="4"/>');
  parts.push('<circle cx="438" cy="150" r="3"/>');
  parts.push('</g>');

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-strands" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + parts.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
