/* Original menu artwork, part 11: the Match Three card.
   Adds one <symbol> to the menu sprite that menu-art.js and its siblings already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;
  var p = [];
  var OUT = ' stroke="#0e1f33" stroke-linejoin="round"';

  // Backdrop: night-blue tray
  p.push('<rect width="480" height="360" fill="#172b45"/>');
  p.push('<circle cx="428" cy="44" r="118" fill="#1e3a59"/>');
  p.push('<circle cx="14" cy="350" r="126" fill="#1c3654"/>');
  p.push('<circle cx="270" cy="374" r="84" fill="#1c3654" opacity=".75"/>');

  // Faint loose tiles in the back
  p.push('<g fill="#1e3a59">');
  p.push('<rect x="16" y="14" width="52" height="52" rx="14" transform="rotate(-12 42 40)"/>');
  p.push('<rect x="420" y="296" width="52" height="52" rx="14" transform="rotate(10 446 322)"/>');
  p.push('</g>');

  // Board tray
  p.push('<rect x="22" y="20" width="436" height="320" rx="34" fill="#142a44"/>');
  p.push('<rect x="22" y="20" width="436" height="320" rx="34" fill="none" stroke="#0b1a2c" stroke-width="5"/>');

  // Symbols for the tiles, drawn in a 100 x 100 box.
  function sun(fg, face) {
    return '<circle cx="50" cy="50" r="23" fill="' + fg + '"/>' +
      '<path d="M50 5v13M50 82v13M5 50h13M82 50h13M18 18l9 9M73 73l9 9M82 18 73 27M27 73 18 82" fill="none" stroke="' + fg + '" stroke-width="11" stroke-linecap="round"/>';
  }
  function drop(fg, face) {
    return '<path d="M50 4S23 37 23 59a27 27 0 0 0 54 0C77 37 50 4 50 4Z" fill="' + fg + '"/>' +
      '<path d="M35 59a15 15 0 0 0 10 15" fill="none" stroke="' + face + '" stroke-width="7" stroke-linecap="round"/>';
  }
  function leaf(fg, face) {
    return '<path d="M50 4c31 9 37 41 4 77h-8C13 46 19 13 50 4Z" fill="' + fg + '"/>' +
      '<path d="M50 24v51M50 43l14-10M50 59 36 49" fill="none" stroke="' + face + '" stroke-width="7" stroke-linecap="round"/>';
  }
  function heart(fg, face) {
    return '<circle cx="34" cy="38" r="21" fill="' + fg + '"/><circle cx="66" cy="38" r="21" fill="' + fg + '"/>' +
      '<path d="M15 44 85 44 50 92Z" fill="' + fg + '"/><path d="M25 52 75 52 50 90Z" fill="' + fg + '"/>' +
      '<circle cx="27" cy="32" r="7" fill="' + face + '"/>';
  }
  function bloom(fg, face) {
    return '<circle cx="50" cy="20" r="17" fill="' + fg + '"/><circle cx="77" cy="39" r="17" fill="' + fg + '"/>' +
      '<circle cx="67" cy="72" r="17" fill="' + fg + '"/><circle cx="33" cy="72" r="17" fill="' + fg + '"/>' +
      '<circle cx="23" cy="39" r="17" fill="' + fg + '"/><circle cx="50" cy="48" r="12" fill="' + face + '"/>';
  }
  function gem(fg, face) {
    return '<path d="M50 6 86 36 50 94 14 36Z" fill="' + fg + '"/>' +
      '<path d="M14 36h72M50 6 34 36 50 94l16-58Z" fill="none" stroke="' + face + '" stroke-width="6" stroke-linejoin="round"/>';
  }

  // One chunky candy tile with a hard shadow, a dark border, a top gloss bar and a big cream symbol.
  function tile(x, y, w, bg, fg, symbol, rot, glow) {
    var r = Math.round(w * 0.24);
    var g = '<g' + (rot ? ' transform="rotate(' + rot + ' ' + (x + w / 2) + ' ' + (y + w / 2) + ')"' : '') + '>';
    if (glow) g += '<rect x="' + (x - 5) + '" y="' + (y - 5) + '" width="' + (w + 10) + '" height="' + (w + 10) + '" rx="' + (r + 5) + '" fill="none" stroke="#f8d27a" stroke-width="5"/>';
    g += '<rect x="' + x + '" y="' + (y + 6) + '" width="' + w + '" height="' + w + '" rx="' + r + '" fill="#0b1a2c"/>';
    g += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + w + '" rx="' + r + '" fill="' + bg + '"' + OUT + ' stroke-width="5"/>';
    g += '<rect x="' + (x + w * 0.2) + '" y="' + (y + w * 0.12) + '" width="' + (w * 0.6) + '" height="' + Math.max(4, w * 0.075) + '" rx="' + (w * 0.04) + '" fill="#fffaf0"/>';
    g += '<g transform="translate(' + (x + w * 0.17) + ' ' + (y + w * 0.2) + ') scale(' + ((w * 0.66) / 100) + ')" fill="#fffaf0">' + symbol('#fffaf0', bg) + '</g>';
    g += '</g>';
    p.push(g);
  }

  // Empty slot where a tile has been cleared
  function slot(x, y, w) {
    p.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + w + '" rx="' + Math.round(w * 0.24) + '" fill="#0f2137"/>');
  }
  function spark(x, y, r, fill) {
    p.push('<path d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="' + fill + '"/>');
  }

  var SUN = "#ee9a12", DROP = "#2f80d8", LEAF = "#3fa04b", BERRY = "#d83d52", BLOOM = "#9c54d8", GEM = "#12a6a6";
  var T = 62, GAP = 10, X0 = 68, Y0 = 40;

  // Row 1
  tile(X0, Y0, T, DROP, "#fffaf0", drop, -3);
  tile(X0 + (T + GAP), Y0 + 2, T, LEAF, "#fffaf0", leaf, 2);
  tile(X0 + (T + GAP) * 2, Y0 - 2, T, BLOOM, "#fffaf0", bloom, -2);
  tile(X0 + (T + GAP) * 3, Y0 + 1, T, BERRY, "#fffaf0", heart, 3);
  tile(X0 + (T + GAP) * 4, Y0 - 1, T, GEM, "#fffaf0", gem, -3);

  // Row 2: the match! Three suns in a row lifted with a gold glow, and cleared slots beside them.
  var R2 = Y0 + (T + GAP) + 2;
  slot(X0 + (T + GAP) * 3, R2, T);
  slot(X0 + (T + GAP) * 4, R2, T);
  p.push('<circle cx="' + (X0 + (T + GAP) * 3 + T * 0.9) + '" cy="' + (R2 - 2) + '" r="46" fill="#f2b632" opacity=".16"/>');
  tile(X0 - 2, R2 - 5, T + 4, SUN, "#fffaf0", sun, -2, true);
  tile(X0 + (T + GAP) - 1, R2 - 8, T + 4, SUN, "#fffaf0", sun, 0, true);
  tile(X0 + (T + GAP) * 2, R2 - 5, T + 4, SUN, "#fffaf0", sun, 2, true);

  // Row 3
  var R3 = Y0 + (T + GAP) * 2 + 4;
  tile(X0, R3, T, GEM, "#fffaf0", gem, 2);
  tile(X0 + (T + GAP), R3 - 2, T, BERRY, "#fffaf0", heart, -2);
  tile(X0 + (T + GAP) * 2, R3 + 2, T, LEAF, "#fffaf0", leaf, -3);
  tile(X0 + (T + GAP) * 3, R3 - 1, T, DROP, "#fffaf0", drop, 3);
  tile(X0 + (T + GAP) * 4, R3 + 1, T, BLOOM, "#fffaf0", bloom, -2);

  // Row 4
  var R4 = Y0 + (T + GAP) * 3 + 6;
  tile(X0, R4, T, BLOOM, "#fffaf0", bloom, -2);
  tile(X0 + (T + GAP), R4 + 1, T, SUN, "#fffaf0", sun, 2);
  tile(X0 + (T + GAP) * 2, R4 - 1, T, GEM, "#fffaf0", gem, -3);
  tile(X0 + (T + GAP) * 3, R4 + 2, T, LEAF, "#fffaf0", leaf, 2);
  tile(X0 + (T + GAP) * 4, R4 - 1, T, BERRY, "#fffaf0", heart, -3);

  // "+60" bonus chip over the cleared slots
  p.push('<g transform="rotate(-6 388 149)">');
  p.push('<rect x="330" y="134" width="88" height="44" rx="16" fill="#f2b632" stroke="#0e1f33" stroke-width="5"/>');
  p.push('<text x="374" y="158" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="27" text-anchor="middle" dominant-baseline="central" fill="#172b45">+60</text>');
  p.push('</g>');

  // Sparkles around the match
  spark(56, 112, 15, "#f8d27a");
  spark(250, 106, 9, "#fffaf0");
  spark(336, 96, 11, "#f8d27a");
  spark(46, 216, 9, "#fffaf0");
  spark(440, 232, 10, "#f8d27a");

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-match-three" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + p.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
