/* Original menu artwork, part 10: the Mahjong card.
   Adds one <symbol> to the menu sprite that menu-art.js and its siblings already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;
  var p = [];
  var OUT = ' stroke="#0e1f33" stroke-linejoin="round"';
  var NUM = 'font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle" dominant-baseline="central"';

  // Backdrop: night-blue tray
  p.push('<rect width="480" height="360" fill="#172b45"/>');
  p.push('<circle cx="430" cy="42" r="116" fill="#1e3a59"/>');
  p.push('<circle cx="16" cy="348" r="124" fill="#1c3654"/>');
  p.push('<circle cx="262" cy="372" r="86" fill="#1c3654" opacity=".75"/>');

  // Faint loose tiles in the back
  p.push('<g fill="#1e3a59">');
  p.push('<rect x="24" y="16" width="50" height="62" rx="13" transform="rotate(-12 49 47)"/>');
  p.push('<rect x="418" y="290" width="52" height="62" rx="13" transform="rotate(10 444 321)"/>');
  p.push('<rect x="128" y="306" width="38" height="48" rx="10" transform="rotate(16 147 330)"/>');
  p.push('</g>');

  // One chunky portrait tile with hard shadow, a top shine, a coloured face and a symbol inside.
  // The symbol callback draws in a 100 x 100 box that is scaled to the inside of the tile.
  function tile(x, y, w, h, bg, fg, symbol, rot) {
    var r = Math.round(w * 0.2);
    var bw = Math.max(5, Math.round(w * 0.065));
    var g = '<g' + (rot ? ' transform="rotate(' + rot + ' ' + (x + w / 2) + ' ' + (y + h / 2) + ')"' : '') + '>';
    g += '<rect x="' + x + '" y="' + (y + Math.round(h * 0.06)) + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="#0e1f33"/>';
    g += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + bg + '"' + OUT + ' stroke-width="' + bw + '"/>';
    g += '<path d="M' + (x + r * 0.7) + ' ' + (y + bw / 2 + 5) + 'H' + (x + w - r * 0.7) + '" fill="none" stroke="#fffaf0" stroke-width="3.4" stroke-linecap="round" opacity=".4"/>';
    var inner = '<g transform="translate(' + (x + w * 0.17) + ' ' + (y + h * 0.17) + ') scale(' + ((w * 0.66) / 100) + ',' + ((h * 0.66) / 100) + ')" fill="' + fg + '">' + symbol(fg) + '</g>';
    g += inner + '</g>';
    p.push(g);
  }

  // Four-point sparkles
  function spark(x, y, r, fill) {
    p.push('<path d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="' + fill + '"/>');
  }

  // Symbols for the tiles
  function bubble(fg) {
    return '<circle cx="50" cy="42" r="33" fill="none" stroke="' + fg + '" stroke-width="13"/><circle cx="50" cy="42" r="11" fill="' + fg + '"/>' +
      '<text x="50" y="87" font-size="34" fill="' + fg + '" ' + NUM + '>3</text>';
  }
  function reed(fg) {
    return '<rect x="34" y="2" width="32" height="26" rx="11"/><rect x="34" y="34" width="32" height="26" rx="11"/><rect x="34" y="66" width="32" height="26" rx="11"/>';
  }
  function lantern(fg) {
    return '<path d="M38 4h24M50 4v8M50 82v8M38 90h24" fill="none" stroke="' + fg + '" stroke-width="8" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="46" rx="32" ry="34" fill="' + fg + '"/>' +
      '<path d="M22 36h56M22 56h56" stroke="#fffaf0" stroke-width="6" stroke-linecap="round"/>';
  }
  function bigLetter(ch) {
    return function (fg) { return '<text x="50" y="52" font-size="82" fill="' + fg + '" ' + NUM + '>' + ch + '</text>'; };
  }
  function flower(fg) {
    return '<circle cx="50" cy="20" r="18"/><circle cx="77" cy="40" r="18"/><circle cx="66" cy="72" r="18"/><circle cx="34" cy="72" r="18"/><circle cx="23" cy="40" r="18"/>' +
      '<circle cx="50" cy="48" r="13" fill="#f2b632"/>';
  }
  function sun(fg) {
    return '<circle cx="50" cy="50" r="22" fill="' + fg + '"/>' +
      '<path d="M50 4v14M50 82v14M4 50h14M82 50h14M17 17l10 10M73 73l10 10M83 17 73 27M27 73 17 83" fill="none" stroke="' + fg + '" stroke-width="10" stroke-linecap="round"/>';
  }

  // The pile: a red dragon tile behind, a tall bubble 3 tile in front, and a row of small friends
  tile(262, 34, 92, 116, "#c9562a", "#fffaf0", bigLetter("R"), 8);
  tile(356, 70, 86, 108, "#3f8a3a", "#fffaf0", bigLetter("G"), -6);
  tile(58, 52, 144, 196, "#fffaf0", "#1d5fa6", bubble, -5);
  tile(198, 196, 86, 108, "#fffaf0", "#bb3f1d", lantern, 4);
  tile(290, 196, 86, 108, "#fffaf0", "#3c7a2c", reed, -4);
  tile(382, 206, 78, 98, "#e4f1d4", "#c0740f", sun, 7);

  // Small wind tile and flower tile resting on the front
  tile(30, 262, 74, 84, "#fffaf0", "#172b45", bigLetter("E"), 9);
  tile(122, 296, 66, 62, "#fbe1df", "#b23a5e", flower, -8);

  // Sparkles and dots
  spark(222, 44, 15, "#f8d27a");
  spark(448, 32, 11, "#fffaf0");
  spark(38, 38, 10, "#f8d27a");
  spark(252, 322, 10, "#fffaf0");
  spark(462, 176, 9, "#f8d27a");
  p.push('<circle cx="238" cy="112" r="4.6" fill="#fffaf0" opacity=".85"/>');
  p.push('<circle cx="452" cy="128" r="4" fill="#f8d27a"/>');
  p.push('<circle cx="20" cy="196" r="4" fill="#fffaf0" opacity=".7"/>');

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-mahjong" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + p.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
