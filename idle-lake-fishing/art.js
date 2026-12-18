/* Idle Lake Fishing — original SVG art: fish, boat, lake scene, lake map, hotspots and helpers.
   No game rules here. The rules live in game.js and the screen in game-ui.js. */
(function (root) {
  "use strict";

  var INK = "#172b45", DARK = "#0e1f33", PAPER = "#fffaf0", CREAM = "#f6ecd8";
  var GOLD = "#f2b632", GOLD_D = "#a86f0f", GOLD_L = "#f8d27a", GOLD_W = "#fbe7b4";
  var ORANGE = "#c9562a", ORANGE_D = "#8e3417", ORANGE_L = "#e8834f";
  var BLUE = "#4b8cc4", BLUE_D = "#2f6694", BLUE_L = "#8fc1e3", SKY = "#d8ecf3";
  var GREEN = "#6f9a4a", GREEN_D = "#4c7430", GREEN_L = "#9bc46a";
  var BROWN = "#b07a45", BROWN_D = "#7a4f28", BROWN_L = "#d9a86a";
  var GREY = "#8a97a3", GREY_D = "#5c6874";
  var PINK = "#e08aa8", TEAL = "#2f8f8a";

  // Chunky navy outline for scene and sheet artwork.
  function o(w) { w = w || 3.4; return ' stroke="' + INK + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"'; }
  function svg(vb, inner, cls) {
    return '<svg viewBox="' + vb + '"' + (cls ? ' class="' + cls + '"' : '') + ' aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  function eye(x, y, r) {
    r = r || 3.4;
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="2"/>' +
      '<circle cx="' + (x + r * 0.28) + '" cy="' + (y - r * 0.05) + '" r="' + (r * 0.46) + '" fill="' + INK + '"/>';
  }
  function spark(cx, cy, r, fill) {
    function n(v) { return String(Math.round(v * 10) / 10); }
    function c(a, b) { return n(a) + " " + n(b); }
    var d = "M" + c(cx, cy - r) +
      "c" + c(r * 0.16, r * 0.62) + " " + c(r * 0.38, r * 0.84) + " " + c(r, r) +
      "c" + c(-r * 0.62, r * 0.16) + " " + c(-r * 0.84, r * 0.38) + " " + c(-r, r) +
      "c" + c(-r * 0.16, -r * 0.62) + " " + c(-r * 0.38, -r * 0.84) + " " + c(-r, -r) +
      "c" + c(r * 0.62, -r * 0.16) + " " + c(r * 0.84, -r * 0.38) + " " + c(r, -r) + "Z";
    return '<path d="' + d + '" fill="' + fill + '"/>';
  }
  function pine(x, y, s, col) {
    return '<path d="M' + x + ' ' + (y - 26 * s) + 'L' + (x + 10 * s) + ' ' + (y - 8 * s) + 'H' + (x + 5 * s) + 'L' + (x + 13 * s) + ' ' + y + 'H' + (x - 13 * s) + 'L' + (x - 5 * s) + ' ' + (y - 8 * s) + 'H' + (x - 10 * s) + 'Z" fill="' + col + '"/>' +
      '<rect x="' + (x - 2.4 * s) + '" y="' + (y - 1) + '" width="' + (4.8 * s) + '" height="' + (6 * s) + '" fill="' + BROWN_D + '"/>';
  }

  // ---- Fish and catch art. Each one is drawn on a 64 by 48 grid and faces right. ----

  var FISH_ART = {
    bluegill:
      '<path d="M14 24L3 13C6 19 6 29 3 35Z" fill="#3b78b0"' + o() + '/>' +
      '<ellipse cx="32" cy="24" rx="21" ry="14" fill="#4f8fc8"' + o() + '/>' +
      '<path d="M16 30C22 37 42 38 50 28C42 33 24 34 16 30Z" fill="#f2a24a"/>' +
      '<path d="M25 11L30 4L36 11Z" fill="#3b78b0"' + o() + '/>' +
      '<path d="M42 16C38 21 38 28 42 32" fill="none" stroke="#2b5f8f" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="44" cy="21" r="2.6" fill="' + INK + '"/>' +
      '<path d="M22 15C20 21 20 27 22 33" fill="none" stroke="#2b5f8f" stroke-width="2" stroke-linecap="round" opacity=".7"/>' +
      eye(46, 20, 3.4) +
      '<path d="M52 27q-3 2 -6 1" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>',

    perch:
      '<path d="M14 24L3 13C6 19 6 29 3 35Z" fill="#e07a2c"' + o() + '/>' +
      '<ellipse cx="32" cy="24" rx="20" ry="13" fill="#f2c14a"' + o() + '/>' +
      '<path d="M23 15C21 20 21 28 23 33M30 13V35M37 13V35M44 15C46 20 46 28 44 33" fill="none" stroke="#4c7430" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M24 11L29 5L35 11Z" fill="#e07a2c"' + o() + '/>' +
      '<path d="M27 36l4 6l4-6" fill="#e07a2c"' + o(3) + '/>' +
      eye(47, 20, 3.4) +
      '<path d="M52 26q-3 2 -6 1" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>',

    crappie:
      '<path d="M14 24L3 14C6 19 6 29 3 34Z" fill="#7f9a76"' + o() + '/>' +
      '<ellipse cx="32" cy="25" rx="20" ry="14" fill="#b9c9a6"' + o() + '/>' +
      '<path d="M15 31C22 38 42 39 51 29C42 34 24 35 15 31Z" fill="#f3f0dc"/>' +
      '<path d="M22 12L24 5L28 10L32 4L36 10L40 6L42 13Z" fill="#5c7a55"' + o() + '/>' +
      '<circle cx="22" cy="19" r="1.6" fill="#3d5a3a"/><circle cx="28" cy="15" r="1.6" fill="#3d5a3a"/><circle cx="36" cy="15" r="1.6" fill="#3d5a3a"/><circle cx="30" cy="30" r="1.6" fill="#3d5a3a"/><circle cx="40" cy="31" r="1.5" fill="#3d5a3a"/><circle cx="24" cy="27" r="1.4" fill="#3d5a3a"/>' +
      eye(46, 21, 3.4) +
      '<path d="M52 27q-3 2 -6 1" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>',

    bass:
      '<path d="M13 25L2 13C5 19 5 31 2 37Z" fill="#5c7a36"' + o() + '/>' +
      '<ellipse cx="32" cy="25" rx="22" ry="15" fill="#7a9a4a"' + o() + '/>' +
      '<path d="M15 32C24 41 45 40 53 30C44 36 24 37 15 32Z" fill="#fff3d6"/>' +
      '<path d="M13 25C25 21 42 22 52 26" fill="none" stroke="#3f5e2a" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M20 12L25 5L30 10L35 4L40 12Z" fill="#5c7a36"' + o() + '/>' +
      '<path d="M28 38l3 6l4-5" fill="#5c7a36"' + o(3) + '/>' +
      eye(45, 19, 3.6) +
      '<path d="M53 26C50 32 44 33 39 31" fill="none" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round"/>',

    catfish:
      '<path d="M15 27L4 17C7 22 7 32 4 38Z" fill="#6f5a3f"' + o() + '/>' +
      '<path d="M14 28C18 14 38 11 50 17C57 21 59 26 56 30C52 36 32 40 14 28Z" fill="#8f7a5e"' + o() + '/>' +
      '<path d="M16 30C24 37 42 37 52 31C42 34 26 34 16 30Z" fill="#d9c9a8"/>' +
      '<path d="M31 12L34 5L39 13Z" fill="#6f5a3f"' + o() + '/>' +
      '<path d="M53 30C58 32 61 36 59 41M54 29C60 28 63 25 61 21M49 33C52 37 51 41 47 43" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>' +
      eye(46, 21, 3) +
      '<path d="M55 29q-3 2 -7 1" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>',

    walleye:
      '<path d="M13 24L2 12C5 18 5 30 2 37L13 26Z" fill="#8a6f2c"' + o() + '/>' +
      '<path d="M3 33L8 29L6 36Z" fill="' + PAPER + '"/>' +
      '<ellipse cx="33" cy="24" rx="22" ry="10.5" fill="#c9a94a"' + o() + '/>' +
      '<path d="M15 28C26 33 44 32 53 27C44 30 26 31 15 28Z" fill="#f3e2a8"/>' +
      '<path d="M20 14L22 6L26 12L29 5L32 12L35 7L38 13Z" fill="#8a6f2c"' + o() + '/>' +
      '<path d="M25 34l3 5l4-4" fill="#8a6f2c"' + o(3) + '/>' +
      '<circle cx="45" cy="21" r="4.6" fill="' + GOLD_L + '" stroke="' + INK + '" stroke-width="2"/>' +
      '<circle cx="45.6" cy="21" r="2.1" fill="' + INK + '"/>' +
      '<path d="M55 24q-3 2 -6 1" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>',

    trout:
      '<path d="M14 24L3 13C6 19 6 29 3 35Z" fill="#5c7a4c"' + o() + '/>' +
      '<ellipse cx="32" cy="24" rx="21" ry="12.5" fill="#7d9a6a"' + o() + '/>' +
      '<path d="M15 30C24 36 44 36 52 29C42 33 24 33 15 30Z" fill="#f6ecd8"/>' +
      '<path d="M14 26C25 24 42 24 52 26" fill="none" stroke="' + PINK + '" stroke-width="4.4" stroke-linecap="round"/>' +
      '<circle cx="22" cy="18" r="1.5" fill="#2f3f2a"/><circle cx="29" cy="15" r="1.5" fill="#2f3f2a"/><circle cx="36" cy="15" r="1.5" fill="#2f3f2a"/><circle cx="27" cy="32" r="1.5" fill="#2f3f2a"/><circle cx="36" cy="31" r="1.5" fill="#2f3f2a"/><circle cx="44" cy="30" r="1.4" fill="#2f3f2a"/>' +
      '<path d="M25 12L29 5L34 12Z" fill="#5c7a4c"' + o() + '/>' +
      '<path d="M39 13L43 9L45 14Z" fill="#5c7a4c"' + o(3) + '/>' +
      eye(46, 20, 3.4) +
      '<path d="M53 26q-3 2 -6 1" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>',

    pike:
      '<path d="M11 24L2 13C5 19 5 29 2 35Z" fill="#557a3a"' + o() + '/>' +
      '<path d="M11 24C16 15 38 12 54 20C57 22 59 24 59 25C58 28 55 30 52 30C38 35 16 33 11 24Z" fill="#6f9a4a"' + o() + '/>' +
      '<path d="M13 27C26 32 42 32 53 28C42 30 26 30 13 27Z" fill="#cfe3a8"/>' +
      '<circle cx="24" cy="21" r="1.7" fill="#cfe3a8"/><circle cx="31" cy="18" r="1.7" fill="#cfe3a8"/><circle cx="38" cy="19" r="1.7" fill="#cfe3a8"/><circle cx="28" cy="27" r="1.6" fill="#cfe3a8"/><circle cx="36" cy="28" r="1.6" fill="#cfe3a8"/><circle cx="20" cy="26" r="1.4" fill="#cfe3a8"/>' +
      '<path d="M36 15L39 8L44 16Z" fill="#557a3a"' + o() + '/>' +
      '<path d="M52 24L60 25L55 29Z" fill="' + PAPER + '"' + o(2.4) + '/>' +
      '<path d="M50 25l2 4M54 26l1.6 3.4" fill="none" stroke="' + PAPER + '" stroke-width="2" stroke-linecap="round"/>' +
      eye(47, 21, 3.2) +
      '<path d="M58 25l-4 -1" fill="none" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>',

    muskie:
      '<path d="M11 24L1 11C5 18 5 30 1 37Z" fill="#2f5f50"' + o() + '/>' +
      '<path d="M3 33L8 29L6 36Z" fill="' + GOLD + '"/>' +
      '<path d="M11 24C16 14 40 11 55 19C58 21 60 24 60 25C59 28 56 30 53 31C39 36 16 34 11 24Z" fill="#3f7f6a"' + o() + '/>' +
      '<path d="M14 28C26 33 42 33 53 29C42 31 26 31 14 28Z" fill="#bfe0c8"/>' +
      '<path d="M24 15C22 20 22 28 24 33M31 13C29 19 29 28 31 33M38 13C36 19 36 28 38 32M45 15C44 20 44 27 45 30" fill="none" stroke="#234a3f" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M37 14L40 7L45 15Z" fill="#2f5f50"' + o() + '/>' +
      '<path d="M53 24L61 25L56 30Z" fill="' + PAPER + '"' + o(2.4) + '/>' +
      '<path d="M50 25l2 4.4M54 26l1.6 3.6" fill="none" stroke="' + PAPER + '" stroke-width="2.2" stroke-linecap="round"/>' +
      eye(47, 21, 3.4) +
      '<path d="M59 25l-4 -1" fill="none" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>',

    sturgeon:
      '<path d="M10 26L1 12C5 18 5 32 1 40L12 30Z" fill="#5c6874"' + o() + '/>' +
      '<path d="M6 26C12 17 26 13 40 14C50 15 58 21 63 27C59 31 50 34 40 34C26 35 12 33 6 26Z" fill="#7a8a94"' + o() + '/>' +
      '<path d="M14 30C26 35 46 34 57 30C46 32 26 32 14 30Z" fill="#cfd9df"/>' +
      '<path d="M19 19l3-3 3 3-3 3zM28 17l3-3 3 3-3 3zM37 17l3-3 3 3-3 3zM46 19l3-3 3 3-3 3zM24 28l2.6-2.6L29 28l-2.6 2.4zM34 29l2.6-2.6L39 29l-2.6 2.4zM44 28l2.5-2.5L49 28l-2.5 2.4z" fill="#e3ecf1" stroke="' + INK + '" stroke-width="1.4"/>' +
      '<path d="M44 15L49 8L54 16Z" fill="#5c6874"' + o() + '/>' +
      '<path d="M50 32C50 36 48 39 45 41M54 32C57 35 58 39 56 42" fill="none" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>' +
      eye(52, 23, 2.6) +
      '<path d="M62 28q-3 1.6 -6 .6" fill="none" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>',

    goldie:
      '<path d="M14 24L2 10C6 18 6 30 2 40L14 28Z" fill="' + GOLD_L + '"' + o() + '/>' +
      '<path d="M5 16L9 20L4 22Z" fill="' + ORANGE + '"/>' +
      '<ellipse cx="32" cy="25" rx="21" ry="14" fill="' + GOLD + '"' + o() + '/>' +
      '<path d="M15 32C23 39 43 39 52 30C43 35 24 36 15 32Z" fill="' + GOLD_L + '"/>' +
      '<path d="M20 20q3 3 0 6M27 17q3 3 0 6M34 17q3 3 0 6M20 29q3 3 0 5M28 31q3 3 0 5" fill="none" stroke="#c98f1c" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M24 12L29 5L35 12Z" fill="' + GOLD_L + '"' + o() + '/>' +
      '<path d="M34 8L36 2L39 5L42 1L43 8Z" fill="' + PAPER + '"' + o(2.4) + '/>' +
      eye(46, 21, 3.4) +
      '<path d="M53 27q-3 2 -6 1" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/>' +
      spark(8, 8, 4.6, PAPER) + spark(58, 10, 3.6, PAPER) + spark(56, 42, 3.2, GOLD_W),

    boot:
      '<path d="M20 7l-4-6 6 2 3-5 1 8z" fill="' + BLUE_L + '"' + o(2.6) + '/>' +
      '<path d="M14 8H33V22C33 26 35 28 41 30L52 34C57 36 58 38 58 40H12C9 40 8 38 8 35V29H14Z" fill="#8a5a34"' + o() + '/>' +
      '<rect x="12" y="5" width="23" height="7" rx="3" fill="' + BROWN + '"' + o(3) + '/>' +
      '<rect x="22" y="19" width="10" height="8" rx="2" fill="#c98a4a" stroke="' + INK + '" stroke-width="2"/>' +
      '<path d="M39 28l4 4M43 27l-4 5M44 33l3 3" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M46 35c3-6 10-5 9 2z" fill="' + GREEN + '" stroke="' + INK + '" stroke-width="2"/>' +
      '<rect x="8" y="38" width="50" height="7" rx="3.5" fill="#3f2c1c"' + o(3) + '/>' +
      '<path d="M30 14v6M27 17h6" fill="none" stroke="#5c3a20" stroke-width="2" stroke-linecap="round"/>',

    turtle:
      '<path d="M8 35L1 40L9 41Z" fill="#8aa66a"' + o(3) + '/>' +
      '<rect x="15" y="37" width="11" height="8" rx="3" fill="#8aa66a"' + o(3) + '/>' +
      '<rect x="41" y="37" width="11" height="8" rx="3" fill="#8aa66a"' + o(3) + '/>' +
      '<path d="M13 34C13 19 25 10 36 10C47 10 55 19 55 31V34Z" fill="#5c7a4c"' + o() + '/>' +
      '<path d="M23 12l3-5 3 4M33 9l3-5 3 5M43 12l3-4 2 5" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M27 20l6-5 6 5v7l-6 5-6-5zM17 28l5-4M43 28l-5-4" fill="none" stroke="#3f5e35" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="10" y="32" width="47" height="7" rx="3.5" fill="#d9c48a"' + o() + '/>' +
      '<path d="M52 31C57 26 64 27 63 33C62 38 56 40 52 37Z" fill="#8aa66a"' + o() + '/>' +
      eye(57, 31, 2.6) +
      '<path d="M63 35l-4 1" fill="none" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>'
  };

  function fish(id) {
    var inner = FISH_ART[id] || FISH_ART.bluegill;
    return svg("0 0 64 48", inner, "fish-svg");
  }

  // ---- Bobber ----

  function bobber() {
    return svg("0 0 44 48",
      '<ellipse cx="22" cy="39" rx="17" ry="5" fill="' + PAPER + '" opacity=".55"/>' +
      '<ellipse cx="22" cy="39" rx="9" ry="2.8" fill="none" stroke="' + PAPER + '" stroke-width="2"/>' +
      '<path d="M22 8v7" fill="none" stroke="' + INK + '" stroke-width="3.6" stroke-linecap="round"/>' +
      '<circle cx="22" cy="27" r="12" fill="' + PAPER + '"' + o() + '/>' +
      '<path d="M10 27a12 12 0 0 1 24 0Z" fill="#d8452e"' + o() + '/>',
      "bobber-svg");
  }

  // ---- Boats by level, drawn on a 150 by 100 grid. ----

  function hullShadow() {
    return '<ellipse cx="75" cy="86" rx="58" ry="7" fill="' + BLUE_D + '" opacity=".45"/>';
  }

  var BOAT_ART = {
    1: // Rowboat
      hullShadow() +
      '<path d="M22 54L14 24" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
      '<ellipse cx="11" cy="20" rx="5.5" ry="10" transform="rotate(-24 11 20)" fill="' + GOLD + '"' + o(3) + '/>' +
      '<path d="M8 56C16 78 134 78 142 56L130 51H20Z" fill="' + BROWN + '"' + o(4) + '/>' +
      '<path d="M26 62C42 70 108 70 124 62" fill="none" stroke="' + BROWN_D + '" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="16" y="47" width="118" height="10" rx="5" fill="' + BROWN_L + '"' + o(4) + '/>' +
      '<rect x="58" y="47" width="34" height="8" rx="3" fill="#e8c088" stroke="' + INK + '" stroke-width="3"/>',

    2: // Skiff
      hullShadow() +
      '<rect x="8" y="42" width="18" height="28" rx="5" fill="' + ORANGE + '"' + o(4) + '/>' +
      '<rect x="12" y="36" width="10" height="10" rx="3" fill="' + INK + '"/>' +
      '<path d="M22 48H132L120 76H36Z" fill="' + BLUE + '"' + o(4) + '/>' +
      '<path d="M26 58H128L124 66H30Z" fill="' + PAPER + '"/>' +
      '<path d="M22 48H132" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M86 48V34H112V48" fill="' + BLUE_L + '"' + o(4) + '/>' +
      '<rect x="48" y="52" width="26" height="8" rx="3" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M124 38V20" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M124 21h16l-5 5 5 5h-16z" fill="' + ORANGE + '"' + o(3) + '/>',

    3: // Pontoon
      hullShadow() +
      '<rect x="14" y="66" width="122" height="14" rx="7" fill="' + GREY + '"' + o(4) + '/>' +
      '<rect x="8" y="52" width="134" height="13" rx="4" fill="' + CREAM + '"' + o(4) + '/>' +
      '<path d="M24 52V24M126 52V24" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M16 26H134L126 14H24Z" fill="' + ORANGE + '"' + o(4) + '/>' +
      '<path d="M34 22H116" fill="none" stroke="' + PAPER + '" stroke-width="4" stroke-dasharray="8 8" stroke-linecap="round"/>' +
      '<rect x="40" y="42" width="34" height="10" rx="4" fill="' + BLUE + '" stroke="' + INK + '" stroke-width="3"/>' +
      '<path d="M24 40V52M126 40V52" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M128 16V4" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M128 5h14l-4 4 4 4h-14z" fill="' + GOLD + '"' + o(3) + '/>',

    4: // Cabin Cruiser
      hullShadow() +
      '<path d="M10 54H142L130 80H26Z" fill="' + ORANGE + '"' + o(4) + '/>' +
      '<path d="M16 64H138L135 71H20Z" fill="' + CREAM + '"/>' +
      '<rect x="40" y="24" width="72" height="32" rx="7" fill="' + PAPER + '"' + o(4) + '/>' +
      '<rect x="48" y="32" width="17" height="14" rx="3" fill="' + BLUE_L + '"' + o(3) + '/>' +
      '<rect x="70" y="32" width="17" height="14" rx="3" fill="' + BLUE_L + '"' + o(3) + '/>' +
      '<rect x="92" y="32" width="13" height="14" rx="3" fill="' + BLUE_L + '"' + o(3) + '/>' +
      '<path d="M34 28L46 18H106L118 28Z" fill="' + ORANGE + '"' + o(4) + '/>' +
      '<path d="M104 18V4" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M104 5h15l-4 4 4 4h-15z" fill="' + GOLD + '"' + o(3) + '/>' +
      '<path d="M130 48V36" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M130 37h12l-3.4 3.4 3.4 3.4h-12z" fill="' + PAPER + '"' + o(2.6) + '/>' +
      '<path d="M22 54C28 60 40 62 46 62" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>',

    5: // Lake Liner
      hullShadow() +
      '<path d="M6 56H144L132 84H20Z" fill="' + BLUE_D + '"' + o(4) + '/>' +
      '<path d="M12 66H140L137 73H16Z" fill="' + GOLD + '"/>' +
      '<rect x="26" y="34" width="98" height="24" rx="6" fill="' + PAPER + '"' + o(4) + '/>' +
      '<rect x="34" y="41" width="13" height="11" rx="3" fill="' + BLUE_L + '"' + o(2.6) + '/>' +
      '<rect x="52" y="41" width="13" height="11" rx="3" fill="' + BLUE_L + '"' + o(2.6) + '/>' +
      '<rect x="70" y="41" width="13" height="11" rx="3" fill="' + BLUE_L + '"' + o(2.6) + '/>' +
      '<rect x="88" y="41" width="13" height="11" rx="3" fill="' + BLUE_L + '"' + o(2.6) + '/>' +
      '<rect x="106" y="41" width="11" height="11" rx="3" fill="' + BLUE_L + '"' + o(2.6) + '/>' +
      '<rect x="42" y="16" width="66" height="19" rx="6" fill="' + CREAM + '"' + o(4) + '/>' +
      '<rect x="50" y="21" width="12" height="9" rx="2.4" fill="' + BLUE + '" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<rect x="68" y="21" width="12" height="9" rx="2.4" fill="' + BLUE + '" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<rect x="86" y="21" width="12" height="9" rx="2.4" fill="' + BLUE + '" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<path d="M36 16H114L106 6H44Z" fill="' + ORANGE + '"' + o(4) + '/>' +
      '<rect x="92" y="2" width="8" height="8" rx="2" fill="' + GOLD + '"' + o(3) + '/>' +
      '<circle cx="96" cy="-2" r="4" fill="' + PAPER + '" opacity=".8"/><circle cx="100" cy="-8" r="5" fill="' + PAPER + '" opacity=".6"/>' +
      '<path d="M18 56V44M138 56V44" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M18 44H30M128 44H140" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>',

    6: // Floating Lodge
      hullShadow() +
      '<path d="M4 58H146L134 86H16Z" fill="' + BROWN_D + '"' + o(4) + '/>' +
      '<path d="M10 68H142L139 75H13Z" fill="' + BROWN + '"/>' +
      '<rect x="28" y="34" width="94" height="24" rx="4" fill="' + CREAM + '"' + o(4) + '/>' +
      '<path d="M16 36L75 8L134 36Z" fill="' + ORANGE + '"' + o(4) + '/>' +
      '<path d="M24 36H126" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="58" y="41" width="20" height="17" rx="3" fill="' + GOLD + '"' + o(3) + '/>' +
      '<path d="M68 41V58M58 49.5H78" fill="none" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<rect x="92" y="41" width="18" height="17" rx="3" fill="' + BLUE + '"' + o(3) + '/>' +
      '<circle cx="105" cy="50" r="2" fill="' + GOLD + '"/>' +
      '<rect x="36" y="42" width="14" height="16" rx="2" fill="' + BLUE_L + '"' + o(3) + '/>' +
      '<rect x="98" y="4" width="11" height="16" rx="2" fill="' + BROWN + '"' + o(3.4) + '/>' +
      '<circle cx="106" cy="0" r="5" fill="' + PAPER + '" opacity=".85"/><circle cx="113" cy="-7" r="6" fill="' + PAPER + '" opacity=".6"/>' +
      '<path d="M40 58V64M112 58V64" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>'
  };

  function boat(level) {
    var inner = BOAT_ART[level] || "";
    if (!inner) return "";
    return svg("0 0 150 100", inner, "boat-svg");
  }

  // ---- Lake scene backdrop, drawn on a 480 by 300 grid. ----

  function lakeScene() {
    var p = [];
    p.push('<defs>');
    p.push('<linearGradient id="ilfSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe0ec"/><stop offset="1" stop-color="#f6ecd8"/></linearGradient>');
    p.push('<linearGradient id="ilfWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fa0d0"/><stop offset="1" stop-color="#3a77a8"/></linearGradient>');
    p.push('</defs>');
    // Sky
    p.push('<rect x="0" y="0" width="480" height="160" fill="url(#ilfSky)"/>');
    p.push('<circle cx="398" cy="54" r="36" fill="' + GOLD_L + '" opacity=".45"/>');
    p.push('<circle cx="398" cy="54" r="24" fill="' + GOLD_L + '"' + o(4) + '/>');
    p.push('<g fill="' + PAPER + '" opacity=".92"><ellipse cx="92" cy="46" rx="34" ry="13"/><ellipse cx="120" cy="40" rx="22" ry="12"/><ellipse cx="66" cy="42" rx="18" ry="9"/><ellipse cx="286" cy="34" rx="28" ry="10"/><ellipse cx="310" cy="29" rx="18" ry="9"/></g>');
    // Birds
    p.push('<path d="M206 62q6-6 12 0q6-6 12 0M238 50q5-5 10 0q5-5 10 0" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>');
    // Far hills and shore
    p.push('<path d="M0 138C48 100 104 104 158 128C206 100 268 96 318 120C372 98 432 102 480 128V164H0Z" fill="#8fb3a0"/>');
    p.push('<path d="M0 150C56 124 128 132 190 144C262 126 348 130 414 142C440 146 462 146 480 142V168H0Z" fill="' + GREEN + '"/>');
    p.push(pine(26, 146, 0.9, '#3f6b3f') + pine(52, 140, 0.7, '#3f6b3f') + pine(78, 146, 1.0, '#3f6b3f') + pine(420, 144, 0.9, '#3f6b3f') + pine(446, 148, 0.7, '#3f6b3f') + pine(468, 142, 0.85, '#3f6b3f'));
    p.push('<path d="M150 146l6-18l6 18ZM162 146l5-14l5 14Z" fill="#3f6b3f"/>');
    // Water
    p.push('<rect x="0" y="156" width="480" height="144" fill="url(#ilfWater)"/>');
    p.push('<path d="M0 156H480" fill="none" stroke="' + INK + '" stroke-width="3.4"/>');
    // Waves and ripples
    p.push('<g fill="none" stroke="#8fc1e3" stroke-width="3" stroke-linecap="round" opacity=".7">');
    p.push('<path d="M28 172q10-6 20 0t20 0M220 170q9-6 18 0t18 0M360 176q10-6 20 0t20 0M120 188q8-5 16 0t16 0M300 196q9-5 18 0t18 0M200 232q8-5 16 0t16 0"/>');
    p.push('</g>');
    p.push('<g fill="none" stroke="' + BLUE_D + '" stroke-width="3" stroke-linecap="round" opacity=".45">');
    p.push('<path d="M60 270q12-6 24 0t24 0M210 282q10-5 20 0t20 0M330 276q12-6 24 0t24 0M150 214q8-4 16 0t16 0"/>');
    p.push('</g>');
    // A loon on the far water
    p.push('<g><ellipse cx="322" cy="166" rx="12" ry="5" fill="' + INK + '"/><path d="M330 163c2-6 6-8 9-8c1 3-1 6-4 8z" fill="' + INK + '"/><circle cx="338" cy="156" r="3.4" fill="' + INK + '"/><path d="M334 164l8-2" stroke="' + PAPER + '" stroke-width="2" stroke-linecap="round"/></g>');
    // Far island on the right
    p.push('<path d="M396 184c8-18 28-24 44-22c16-14 34-8 40 10v14Z" fill="' + GREEN_D + '"/>');
    p.push(pine(414, 176, 0.8, '#2f5a3a') + pine(436, 172, 1.0, '#2f5a3a') + pine(458, 176, 0.7, '#2f5a3a'));
    // Lily pads
    p.push('<g><ellipse cx="52" cy="252" rx="20" ry="8" fill="' + GREEN + '"' + o(3) + '/><path d="M52 252l12-5" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>');
    p.push('<ellipse cx="94" cy="268" rx="15" ry="6" fill="' + GREEN_L + '"' + o(3) + '/><ellipse cx="122" cy="252" rx="11" ry="4.6" fill="' + GREEN + '"' + o(2.6) + '/>');
    p.push('<g transform="translate(94 262)"><path d="M0 0l-7-9l7 3l7-3z" fill="' + PINK + '" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"/><circle cx="0" cy="-1" r="2.6" fill="' + GOLD + '"/></g></g>');
    // Reeds and cattails at the right
    p.push('<g fill="none" stroke="' + GREEN_D + '" stroke-width="4" stroke-linecap="round"><path d="M438 300C436 268 430 250 424 232M448 300C448 262 452 244 458 224M458 300C462 274 468 262 476 250M430 300C428 282 422 270 414 262"/></g>');
    p.push('<g fill="' + BROWN + '" stroke="' + INK + '" stroke-width="3"><rect x="419" y="212" width="10" height="24" rx="5"/><rect x="453" y="204" width="10" height="24" rx="5"/><rect x="473" y="232" width="9" height="21" rx="4.5"/></g>');
    // The dock, from the left edge out over the water
    p.push('<ellipse cx="86" cy="238" rx="80" ry="9" fill="' + BLUE_D + '" opacity=".4"/>');
    p.push('<rect x="148" y="204" width="12" height="36" rx="4" fill="' + BROWN_D + '"' + o(3.6) + '/>');
    p.push('<rect x="58" y="208" width="11" height="28" rx="4" fill="' + BROWN_D + '"' + o(3.6) + '/>');
    p.push('<path d="M0 188H152L166 206H0Z" fill="' + BROWN_L + '"' + o(4) + '/>');
    p.push('<path d="M0 206H166V217H0Z" fill="' + BROWN + '"' + o(4) + '/>');
    p.push('<path d="M36 189L42 205M76 189L82 205M116 189L122 205M144 189L150 205" fill="none" stroke="' + BROWN_D + '" stroke-width="2.6" stroke-linecap="round"/>');
    // Sign post on the dock
    p.push('<rect x="20" y="148" width="8" height="42" fill="' + BROWN_D + '"' + o(3.4) + '/>');
    p.push('<rect x="4" y="128" width="96" height="26" rx="7" fill="' + GOLD_W + '"' + o(4) + '/>');
    p.push('<text x="52" y="145" text-anchor="middle" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif" font-size="10.5" font-weight="800" letter-spacing="0.3" fill="' + INK + '">LOONBOTTOM</text>');
    // Bucket and rope on the dock
    p.push('<rect x="98" y="172" width="22" height="18" rx="4" fill="' + BLUE + '"' + o(3.6) + '/>');
    p.push('<path d="M100 173c2-10 16-10 18 0" fill="none" stroke="' + INK + '" stroke-width="3.2" stroke-linecap="round"/>');
    p.push('<ellipse cx="74" cy="184" rx="11" ry="4.6" fill="' + GOLD_W + '"' + o(3) + '/>');
    p.push('<ellipse cx="74" cy="184" rx="5" ry="2" fill="' + BROWN_L + '" stroke="' + INK + '" stroke-width="2"/>');
    // Sparkles on the water
    p.push('<circle cx="250" cy="206" r="3" fill="' + PAPER + '" opacity=".5"/><circle cx="180" cy="264" r="3" fill="' + PAPER + '" opacity=".4"/><circle cx="408" cy="212" r="2.6" fill="' + PAPER + '" opacity=".45"/>');
    return svg("0 0 480 300", p.join(""), "scene-svg");
  }

  root.LakeArt = {
    fish: fish,
    bobber: bobber,
    boat: boat,
    lakeScene: lakeScene
  };
})(window);
