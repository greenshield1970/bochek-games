/* Original menu artwork, part 16: the Daily Spelling Bee card.
   Adds one <symbol> to the menu sprite that menu-art.js and its siblings already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;
  var p = [];
  var OUT = ' stroke="#0e1f33" stroke-linejoin="round"';
  var INK = "#172b45", DEEP = "#0e1f33", PAPER = "#fffaf0", CREAM = "#f6ecd8", GOLD = "#f2b632", GOLD_DEEP = "#a06c0c", HONEY = "#fff2cc";
  var SERIF = "Georgia, 'Times New Roman', serif";
  var SANS = "Arial, Helvetica, sans-serif";

  // Honey backdrop with two soft circles
  p.push('<rect width="480" height="360" fill="' + GOLD + '"/>');
  p.push('<circle cx="450" cy="16" r="142" fill="#f7c655"/>');
  p.push('<circle cx="4" cy="366" r="134" fill="#d99a1c"/>');

  // The word card, tilted a little
  p.push('<g transform="rotate(-3 240 182)">');
  p.push('<rect x="52" y="86" width="360" height="204" rx="26" fill="#0b1a2c"/>');
  p.push('<rect x="52" y="78" width="360" height="204" rx="26" fill="' + PAPER + '"' + OUT + ' stroke-width="6"/>');

  // Seven little letter tiles along the top of the card; the middle one is the gold letter
  var tiles = ["C", "E", "M", "N", "O", "S", "T"];
  var TW = 27, GAP = 4, TX = 232 - (tiles.length * TW + (tiles.length - 1) * GAP) / 2;
  for (var i = 0; i < tiles.length; i++) {
    var tx = TX + i * (TW + GAP);
    var isCentre = i === 3;
    p.push('<rect x="' + tx + '" y="94" width="' + TW + '" height="27" rx="7" fill="' + (isCentre ? GOLD : CREAM) + '" stroke="' + INK + '" stroke-width="2.5"/>');
    p.push('<text x="' + (tx + TW / 2) + '" y="113.5" text-anchor="middle" font-family="' + SANS + '" font-weight="900" font-size="15" fill="' + (isCentre ? DEEP : INK) + '">' + tiles[i] + '</text>');
  }

  // The wordmark: SPELLING over a chunky gold BEE
  p.push('<text x="233" y="166" text-anchor="middle" font-family="' + SERIF + '" font-weight="700" font-size="57" letter-spacing="1.5" fill="' + INK + '">SPELLING</text>');
  p.push('<text x="233" y="229" text-anchor="middle" font-family="' + SERIF + '" font-weight="700" font-size="58" letter-spacing="9" fill="' + GOLD + '" stroke="' + DEEP + '" stroke-width="9" stroke-linejoin="round" paint-order="stroke" style="paint-order:stroke">BEE</text>');

  // A gold bar under the wordmark: the progress to Genius
  p.push('<rect x="140" y="249" width="184" height="12" rx="6" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3"/>');
  p.push('<rect x="142.5" y="251.5" width="122" height="7" rx="3.5" fill="' + GOLD + '"/>');
  p.push('<circle cx="266" cy="255" r="8" fill="' + GOLD + '"' + OUT + ' stroke-width="3"/>');
  p.push('</g>');

  // A honeycomb of three hexes at the upper right, one gold
  function hex(cx, cy, r, fill, sw) {
    var pts = [];
    for (var k = 0; k < 6; k++) {
      var a = Math.PI / 180 * (60 * k);
      pts.push((cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1));
    }
    p.push('<polygon points="' + pts.join(" ") + '" fill="' + fill + '" stroke="' + DEEP + '" stroke-width="' + sw + '" stroke-linejoin="round"/>');
  }
  p.push('<g transform="rotate(8 410 70)">');
  hex(412, 64, 27, "#0b1a2c", 0);
  hex(408, 60, 26, HONEY, 4.5);
  hex(441, 92, 26, "#0b1a2c", 0);
  hex(437, 88, 25, GOLD, 4.5);
  hex(411, 108, 25, "#0b1a2c", 0);
  hex(407, 104, 24, PAPER, 4.5);
  p.push('</g>');

  // Round gold badge at the upper left: a four-point pangram star
  p.push('<g transform="rotate(-10 74 92)">');
  p.push('<circle cx="77" cy="96" r="36" fill="#0b1a2c"/>');
  p.push('<circle cx="73" cy="91" r="35" fill="' + GOLD + '"' + OUT + ' stroke-width="5"/>');
  p.push('<path d="M73 68c2.4 13.6 7.6 18.8 21.2 21.2-13.6 2.4-18.8 7.6-21.2 21.2-2.4-13.6-7.6-18.8-21.2-21.2 13.6-2.4 18.8-7.6 21.2-21.2Z" fill="' + DEEP + '"/>');
  p.push('</g>');

  // Our chunky bee, resting on the lower right corner of the card
  p.push('<g transform="translate(392 256) rotate(8)">');
  // stinger
  p.push('<path d="M-44 2l-15 4 15 5Z" fill="' + DEEP + '"/>');
  // wings (behind the body)
  p.push('<g' + OUT + ' stroke-width="5">');
  p.push('<ellipse cx="-12" cy="-30" rx="22" ry="13" transform="rotate(-24 -12 -30)" fill="' + HONEY + '"/>');
  p.push('<ellipse cx="16" cy="-36" rx="21" ry="12" transform="rotate(18 16 -36)" fill="' + HONEY + '"/>');
  p.push('</g>');
  // body
  p.push('<ellipse cx="-4" cy="4" rx="42" ry="32" fill="' + GOLD + '"' + OUT + ' stroke-width="6"/>');
  // stripes (clipped to the body)
  p.push('<clipPath id="sb-bee-body"><ellipse cx="-4" cy="4" rx="40" ry="30"/></clipPath>');
  p.push('<g clip-path="url(#sb-bee-body)" fill="none" stroke="' + DEEP + '" stroke-width="10">');
  p.push('<path d="M-22 -32v72M-2 -34v76"/>');
  p.push('</g>');
  // head
  p.push('<circle cx="42" cy="-2" r="19" fill="' + DEEP + '"/>');
  p.push('<circle cx="49" cy="-8" r="5.5" fill="' + PAPER + '"/>');
  p.push('<circle cx="50.5" cy="-9.5" r="2.4" fill="' + DEEP + '"/>');
  // antennae
  p.push('<g fill="none" stroke="' + DEEP + '" stroke-width="5" stroke-linecap="round">');
  p.push('<path d="M36 -19l6-14M48 -17l10-11"/>');
  p.push('</g>');
  p.push('<circle cx="42" cy="-34" r="4.6" fill="' + DEEP + '"/>');
  p.push('<circle cx="59" cy="-29" r="4.6" fill="' + DEEP + '"/>');
  p.push('</g>');

  // A small coral heart-like absent? No: sparkles only.
  function spark(x, y, r, fill) {
    p.push('<path d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="' + fill + '"/>');
  }
  spark(442, 190, 11, "#fffaf0");
  spark(46, 196, 12, "#fffaf0");
  spark(38, 312, 9, "#fff2cc");
  spark(456, 316, 9, "#fff2cc");
  spark(348, 40, 10, "#fffaf0");

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-spelling-bee" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + p.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
