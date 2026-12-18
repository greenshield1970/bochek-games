/* Original menu artwork, part 9: the 2048 card.
   Adds one <symbol> to the menu sprite that menu-art.js and menu-art-2.js already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;
  var p = [];
  var OUT = ' stroke="#0e1f33" stroke-linejoin="round"';
  var NUM = 'font-family="Arial, Helvetica, sans-serif" font-weight="900" text-anchor="middle" dominant-baseline="central"';

  // Backdrop: night-blue scoring table
  p.push('<rect width="480" height="360" fill="#172b45"/>');
  p.push('<circle cx="430" cy="42" r="116" fill="#1e3a59"/>');
  p.push('<circle cx="16" cy="348" r="124" fill="#1c3654"/>');
  p.push('<circle cx="262" cy="372" r="86" fill="#1c3654" opacity=".75"/>');

  // Faint loose tiles lying in the back
  p.push('<g fill="#1e3a59">');
  p.push('<rect x="22" y="12" width="54" height="54" rx="13" transform="rotate(-14 49 39)"/>');
  p.push('<rect x="414" y="288" width="60" height="60" rx="14" transform="rotate(12 444 318)"/>');
  p.push('<rect x="128" y="316" width="40" height="40" rx="10" transform="rotate(18 148 336)"/>');
  p.push('</g>');

  // One chunky tile with hard shadow, a top shine, a number and an optional gold ring.
  function tile(x, y, s, bg, fg, label, fs, ring) {
    var r = Math.round(s * 0.2);
    var bw = Math.max(5, Math.round(s * 0.062));
    p.push('<rect x="' + x + '" y="' + (y + Math.round(s * 0.085)) + '" width="' + s + '" height="' + s + '" rx="' + r + '" fill="#0e1f33"/>');
    if (ring) p.push('<rect x="' + (x - 5) + '" y="' + (y - 5) + '" width="' + (s + 10) + '" height="' + (s + 10) + '" rx="' + (r + 5) + '" fill="none" stroke="#f2b632" stroke-width="6"/>');
    p.push('<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" rx="' + r + '" fill="' + bg + '"' + OUT + ' stroke-width="' + bw + '"/>');
    p.push('<path d="M' + (x + r + 3) + ' ' + (y + bw + 5) + 'H' + (x + s - r - 3) + '" fill="none" stroke="#fffaf0" stroke-width="4" stroke-linecap="round" opacity=".32"/>');
    p.push('<text x="' + (x + s / 2) + '" y="' + (y + s / 2 + 2) + '" font-size="' + fs + '" fill="' + fg + '" ' + NUM + '>' + label + '</text>');
  }

  // Four-point sparkles
  function spark(x, y, r, fill) {
    p.push('<path d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="' + fill + '"/>');
  }

  // The big 2 x 2 block that spells 2048, tilted a little
  p.push('<g transform="rotate(-5 196 180)">');
  tile(76, 60, 112, "#fffaf0", "#172b45", "2", 62);
  tile(196, 60, 112, "#f2b632", "#172b45", "0", 62);
  tile(76, 180, 112, "#c9562a", "#fffaf0", "4", 62);
  tile(196, 180, 112, "#1f8a70", "#fffaf0", "8", 62);
  p.push('</g>');

  // Dotted trail: a tile slid across and joined the block
  p.push('<g fill="none" stroke="#f8d27a" stroke-width="9" stroke-linecap="round">');
  p.push('<path d="M402 322c-38 16-86 14-128 6" stroke-dasharray="1 19"/>');
  p.push('</g>');

  // Floating small tiles on the right
  tile(356, 40, 58, "#ee9a4d", "#172b45", "16", 28);
  tile(408, 116, 58, "#8fc1e3", "#172b45", "128", 25);
  tile(360, 204, 84, "#1f8a70", "#fffaf0", "2048", 25, true);

  // Sparkles and dots
  spark(52, 44, 15, "#f8d27a");
  spark(330, 64, 10, "#fffaf0");
  spark(452, 196, 12, "#f8d27a");
  spark(332, 300, 9, "#fffaf0");
  spark(36, 252, 9, "#f8d27a");
  p.push('<circle cx="284" cy="46" r="4.6" fill="#fffaf0" opacity=".85"/>');
  p.push('<circle cx="456" cy="266" r="4" fill="#f8d27a"/>');
  p.push('<circle cx="24" cy="150" r="4" fill="#fffaf0" opacity=".7"/>');

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-2048" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + p.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
