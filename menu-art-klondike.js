/* Original menu artwork, part 12: the Klondike Solitaire card.
   Adds one <symbol> to the menu sprite that menu-art.js and its siblings already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;
  var p = [];
  var OUT = ' stroke="#0e1f33" stroke-linejoin="round"';
  var INK = "#172b45", RED = "#c8332e", GOLD = "#f2b632", CREAM = "#fffaf0";

  // Felt table backdrop
  p.push('<rect width="480" height="360" fill="#2f7a5a"/>');
  p.push('<circle cx="430" cy="30" r="150" fill="#368664"/>');
  p.push('<circle cx="20" cy="356" r="150" fill="#2a6e52"/>');
  p.push('<circle cx="238" cy="384" r="98" fill="#2a6e52" opacity=".85"/>');

  // Suit marks drawn in a 100 x 100 box.
  function suitPath(kind) {
    if (kind === "heart") return 'M50 92C16 66 4 48 4 32 4 18 15 8 29 8c8 0 16 4 21 11 5-7 13-11 21-11 14 0 25 10 25 24 0 16-12 34-46 60Z';
    if (kind === "diamond") return 'M50 4 94 50 50 96 6 50Z';
    if (kind === "spade") return 'M50 6C36 24 8 36 8 56c0 11 9 19 20 19 6 0 12-3 16-8-1 10-5 17-12 22h36c-7-5-11-12-12-22 4 5 10 8 16 8 11 0 20-8 20-19C92 36 64 24 50 6Z';
    return '<circle cx="50" cy="29" r="17"/><circle cx="27" cy="56" r="17"/><circle cx="73" cy="56" r="17"/><path d="M43 54h14l8 40H35Z"/>';
  }
  function mark(kind, cx, cy, size, fill) {
    return '<g transform="translate(' + (cx - size / 2) + ' ' + (cy - size / 2) + ') scale(' + (size / 100) + ')" fill="' + fill + '">' +
      (kind === "club" ? suitPath("club") : '<path d="' + suitPath(kind) + '"/>') + '</g>';
  }

  // A chunky card: hard shadow, dark border, cream face (or navy back), corner index and a big centre mark.
  function card(x, y, w, h, bg, rot, rank, pip, kind, accent, glow) {
    var r = Math.round(w * 0.13);
    var col = pip === "red" ? RED : INK;
    var g = '<g' + (rot ? ' transform="rotate(' + rot + ' ' + (x + w / 2) + ' ' + (y + h / 2) + ')"' : '') + '>';
    if (glow) g += '<rect x="' + (x - 6) + '" y="' + (y - 6) + '" width="' + (w + 12) + '" height="' + (h + 12) + '" rx="' + (r + 6) + '" fill="none" stroke="#f8d27a" stroke-width="5"/>';
    g += '<rect x="' + x + '" y="' + (y + 7) + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="#0b1a2c"/>';
    g += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + bg + '"' + OUT + ' stroke-width="5"/>';
    if (accent) {
      // inner trim on a card back
      g += '<rect x="' + (x + 11) + '" y="' + (y + 11) + '" width="' + (w - 22) + '" height="' + (h - 22) + '" rx="' + Math.round(r * 0.55) + '" fill="#1d3a5c" stroke="' + accent + '" stroke-width="4"/>';
      g += '<g transform="rotate(45 ' + (x + w / 2) + ' ' + (y + h / 2) + ')"><rect x="' + (x + w / 2 - 17) + '" y="' + (y + h / 2 - 17) + '" width="34" height="34" rx="5" fill="#e0703a"/></g>';
    } else {
      g += '<text x="' + (x + 13) + '" y="' + (y + 36) + '" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="' + Math.round(w * 0.3) + '" fill="' + col + '">' + rank + '</text>';
      g += mark(kind, x + 13 + w * 0.135, y + 50, w * 0.25, col);
      g += mark(kind, x + w / 2, y + h * 0.56, w * 0.56, col);
      g += '<rect x="' + (x + w * 0.26) + '" y="' + (y + h - 16) + '" width="' + (w * 0.48) + '" height="5" rx="2.5" fill="' + col + '" opacity=".18"/>';
    }
    g += '</g>';
    p.push(g);
  }
  function spark(x, y, r, fill) {
    p.push('<path d="M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z" fill="' + fill + '"/>');
  }

  // Stock pile peeking in on the left
  card(22, 104, 102, 144, "#1d3a5c", -14, "", "", "", GOLD, false);
  card(34, 110, 102, 144, "#1d3a5c", -13, "", "", "", GOLD, false);

  // A fan of three face-up cards: King of hearts, Queen of spades, Ace of diamonds on top.
  card(112, 92, 112, 157, CREAM, -9, "K", "red", "heart", null, false);
  card(206, 86, 112, 157, CREAM, 1, "Q", "ink", "spade", null, false);
  card(298, 94, 116, 162, CREAM, 11, "A", "red", "diamond", null, true);

  // A small foundation chip in the corner: three aces home
  p.push('<g transform="rotate(5 404 64)">');
  p.push('<rect x="350" y="40" width="108" height="46" rx="16" fill="#f2b632" stroke="#0e1f33" stroke-width="5"/>');
  p.push(mark("heart", 370, 63, 22, "#172b45"));
  p.push(mark("spade", 392, 63, 22, "#172b45"));
  p.push(mark("diamond", 414, 63, 22, "#172b45"));
  p.push('<circle cx="440" cy="63" r="8" fill="#172b45"/>');
  p.push('</g>');

  spark(86, 76, 13, "#f8d27a");
  spark(262, 52, 10, "#fffaf0");
  spark(446, 250, 12, "#f8d27a");
  spark(28, 292, 10, "#fffaf0");

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-klondike" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + p.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
