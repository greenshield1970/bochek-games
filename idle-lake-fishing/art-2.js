/* Idle Lake Fishing — original SVG art, part 2: lake map, hotspot pictures, helper portraits and the gift box.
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

  // ---- Lake map, drawn on a 480 by 300 grid. Pins sit on top as buttons in the screen. ----

  var MAP_PINS = [
    { id: "starlight", x: 96, y: 66 },
    { id: "lily", x: 162, y: 166 },
    { id: "turtle", x: 250, y: 128 },
    { id: "dam", x: 356, y: 168 },
    { id: "wreck", x: 330, y: 236 },
    { id: "dock", x: 86, y: 238 }
  ];

  function lakeMap() {
    var p = [];
    p.push('<rect x="0" y="0" width="480" height="300" fill="#f3e4c0"/>');
    p.push('<g fill="none" stroke="#d9c79c" stroke-width="1.6"><path d="M0 75H480M0 150H480M0 225H480M120 0V300M240 0V300M360 0V300"/></g>');
    // Lake
    p.push('<path d="M78 232C58 196 92 168 122 160C112 124 162 102 200 118C236 82 316 84 342 118C392 106 430 142 418 178C440 218 410 258 366 254C330 276 262 276 236 252C198 274 122 272 100 250C90 242 82 238 78 232Z" fill="#7fb6d9"' + o(4) + '/>');
    p.push('<path d="M104 226C96 206 118 190 140 186C136 160 170 144 202 154C230 126 296 128 316 152C354 144 386 168 378 194C394 220 372 246 340 240C312 258 260 258 238 240C208 256 148 254 132 238C118 234 110 232 104 226Z" fill="#9ccbe6" opacity=".7"/>');
    // Waves
    p.push('<g fill="none" stroke="' + PAPER + '" stroke-width="2.4" stroke-linecap="round" opacity=".6"><path d="M136 214q7-4 14 0t14 0M280 220q7-4 14 0t14 0M208 196q7-4 14 0t14 0"/></g>');
    // Turtle Island
    p.push('<ellipse cx="250" cy="130" rx="24" ry="16" fill="' + GREEN_L + '"' + o(3.4) + '/>');
    p.push(pine(245, 128, 0.7, '#3f6b3f') + pine(258, 130, 0.55, '#3f6b3f'));
    // Trails between pins (dashed)
    p.push('<path d="M86 238C110 214 136 190 162 166C180 154 214 144 234 138M162 166C204 176 250 200 300 224M250 128C290 140 330 154 356 168M96 66C120 100 144 132 162 166" fill="none" stroke="' + BLUE_D + '" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>');
    // Shore pines and hills
    p.push(pine(36, 120, 1.0, '#4c7430') + pine(56, 100, 0.8, '#4c7430') + pine(448, 96, 0.9, '#4c7430') + pine(462, 250, 1.0, '#4c7430') + pine(36, 268, 0.9, '#4c7430') + pine(200, 52, 0.8, '#4c7430') + pine(300, 48, 0.7, '#4c7430'));
    // Starlight Point: a little rocky point with a lantern and stars
    p.push('<path d="M66 78c10-12 26-14 40-10l6 14c-16 6-34 6-46-4Z" fill="' + GREY + '"' + o(3.4) + '/>');
    p.push('<circle cx="86" cy="62" r="6" fill="' + GOLD + '"' + o(2.6) + '/>');
    p.push(spark(116, 44, 7, GOLD) + spark(72, 34, 5, GOLD) + '<circle cx="130" cy="62" r="2.4" fill="' + INK + '"/><circle cx="58" cy="54" r="2" fill="' + INK + '"/>');
    // Beaver dam at the right
    p.push('<g stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"><rect x="382" y="148" width="40" height="9" rx="4.5" fill="' + BROWN + '"/><rect x="390" y="158" width="38" height="9" rx="4.5" fill="' + BROWN_L + '"/><rect x="378" y="168" width="36" height="9" rx="4.5" fill="' + BROWN + '"/><rect x="396" y="138" width="26" height="9" rx="4.5" fill="' + BROWN_L + '"/></g>');
    // The sunken rowboat
    p.push('<g transform="rotate(18 330 238)"><path d="M312 232h38l-6 14h-26z" fill="' + BROWN_D + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/></g>');
    p.push('<g fill="none" stroke="' + PAPER + '" stroke-width="2.4"><circle cx="352" cy="226" r="4"/><circle cx="362" cy="214" r="3"/><circle cx="368" cy="202" r="2"/></g>');
    // Lily pads in Lily Pad Cove
    p.push('<ellipse cx="128" cy="184" rx="11" ry="4.6" fill="' + GREEN + '" stroke="' + INK + '" stroke-width="2.4"/><ellipse cx="142" cy="196" rx="8" ry="3.6" fill="' + GREEN_L + '" stroke="' + INK + '" stroke-width="2.2"/><circle cx="128" cy="181" r="3" fill="' + PINK + '" stroke="' + INK + '" stroke-width="1.8"/>');
    // Dock on the shore at the bottom-left
    p.push('<path d="M74 242h34v9H74z" fill="' + BROWN_L + '"' + o(3) + '/><path d="M72 242l8-10h28l-6 10z" fill="' + BROWN + '"' + o(3) + '/>');
    // Compass rose
    p.push('<g transform="translate(436 44)"><circle r="20" fill="' + PAPER + '"' + o(3.4) + '/><path d="M0-15L5-4H-5ZM0 15L5 4H-5ZM-15 0L-4-5V5ZM15 0L4-5V5Z" fill="' + ORANGE + '"' + o(2.2) + '/><circle r="3" fill="' + INK + '"/></g>');
    // Title ribbon
    p.push('<rect x="18" y="14" width="150" height="26" rx="8" fill="' + INK + '"/>');
    p.push('<text x="93" y="32" text-anchor="middle" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif" font-size="13" font-weight="800" letter-spacing="1.2" fill="' + GOLD_W + '">LOONBOTTOM LAKE</text>');
    return svg("0 0 480 300", p.join(""), "map-svg");
  }

  // ---- Hotspot mini pictures, drawn on a 96 by 72 grid. ----

  var HOTSPOT_ART = {
    dock:
      '<rect x="0" y="0" width="96" height="72" rx="12" fill="#9ccbe6"/>' +
      '<path d="M0 44q12-6 24 0t24 0t24 0t24 0V72H0Z" fill="' + BLUE + '"/>' +
      '<path d="M8 42h56v10H8z" fill="' + BROWN_L + '"' + o(3.4) + '/>' +
      '<rect x="56" y="46" width="8" height="22" rx="3" fill="' + BROWN_D + '"' + o(3) + '/>' +
      '<rect x="14" y="16" width="7" height="28" fill="' + BROWN_D + '"' + o(3) + '/>' +
      '<rect x="4" y="8" width="58" height="18" rx="6" fill="' + GOLD_W + '"' + o(3.4) + '/>' +
      '<circle cx="78" cy="52" r="8" fill="' + PAPER + '"' + o(3) + '/><path d="M70 52a8 8 0 0 1 16 0Z" fill="#d8452e"' + o(3) + '/>',

    lily:
      '<rect x="0" y="0" width="96" height="72" rx="12" fill="#5fa0d0"/>' +
      '<ellipse cx="36" cy="46" rx="24" ry="11" fill="' + GREEN + '"' + o(3.4) + '/><path d="M36 46l16-7" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="68" cy="56" rx="17" ry="8" fill="' + GREEN_L + '"' + o(3.2) + '/>' +
      '<g transform="translate(70 52)"><path d="M0 0l-10-13l10 4l10-4z" fill="' + PINK + '"' + o(3.2) + '/><circle cx="0" cy="-2" r="4" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2.4"/></g>' +
      '<g transform="translate(28 42)"><path d="M0 0l-8-10l8 3l8-3z" fill="' + PINK + '"' + o(3) + '/><circle cx="0" cy="-2" r="3" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2.2"/></g>' +
      '<path d="M8 16q8-5 16 0t16 0" fill="none" stroke="' + PAPER + '" stroke-width="3" stroke-linecap="round" opacity=".7"/>',

    dam:
      '<rect x="0" y="0" width="96" height="72" rx="12" fill="#9ccbe6"/>' +
      '<rect x="0" y="46" width="96" height="26" fill="' + BLUE + '"/>' +
      '<g' + o(3.2) + '><rect x="12" y="40" width="72" height="11" rx="5.5" fill="' + BROWN + '"/><rect x="20" y="28" width="62" height="11" rx="5.5" fill="' + BROWN_L + '"/><rect x="8" y="52" width="70" height="11" rx="5.5" fill="' + BROWN + '"/><rect x="30" y="17" width="44" height="11" rx="5.5" fill="' + BROWN_L + '"/></g>' +
      '<path d="M22 62q7-4 14 0t14 0" fill="none" stroke="' + PAPER + '" stroke-width="3" stroke-linecap="round" opacity=".7"/>' +
      '<circle cx="34" cy="22" r="3" fill="' + INK + '"/><circle cx="43" cy="22" r="3" fill="' + INK + '"/>',

    wreck:
      '<rect x="0" y="0" width="96" height="72" rx="12" fill="#3a77a8"/>' +
      '<path d="M0 12q10-6 20 0t20 0t20 0t20 0t16 0V0H0Z" fill="#5fa0d0"/>' +
      '<g transform="rotate(20 44 44)"><path d="M14 40h56l-9 20H25z" fill="' + BROWN_D + '"' + o(3.4) + '/><path d="M22 44h42" stroke="' + BROWN + '" stroke-width="3" stroke-linecap="round"/></g>' +
      '<g fill="none" stroke="' + PAPER + '" stroke-width="3"><circle cx="74" cy="26" r="5"/><circle cx="82" cy="14" r="3.4"/><circle cx="16" cy="24" r="3"/></g>' +
      '<circle cx="20" cy="56" r="2.6" fill="' + PAPER + '" opacity=".6"/>',

    starlight:
      '<rect x="0" y="0" width="96" height="72" rx="12" fill="' + INK + '"/>' +
      '<path d="M0 50q16-8 32 0t32 0t32 0V72H0Z" fill="' + BLUE_D + '"/>' +
      '<path d="M0 52l16-20l18 12l14-10l16 16V56H0Z" fill="' + DARK + '"/>' +
      spark(24, 18, 9, GOLD) + spark(58, 12, 5, GOLD_L) + spark(76, 26, 6, PAPER) +
      '<circle cx="44" cy="24" r="2.6" fill="' + GOLD + '"/><circle cx="12" cy="34" r="2" fill="' + GOLD_L + '"/><circle cx="82" cy="44" r="2.2" fill="' + GOLD_L + '"/>' +
      '<rect x="66" y="36" width="10" height="13" rx="3" fill="' + GOLD + '"' + o(2.8) + '/>' +
      '<path d="M18 54q8-4 16 0t16 0" fill="none" stroke="' + PAPER + '" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>',

    turtle:
      '<rect x="0" y="0" width="96" height="72" rx="12" fill="#9ccbe6"/>' +
      '<rect x="0" y="44" width="96" height="28" fill="' + BLUE + '"/>' +
      '<ellipse cx="46" cy="48" rx="34" ry="12" fill="' + GOLD_W + '"' + o(3.4) + '/>' +
      pine(30, 42, 0.6, '#3f6b3f') +
      '<g transform="translate(46 38)"><path d="M-20 6C-20-10-8-18 2-18C12-18 20-10 20 2V6Z" fill="#5c7a4c"' + o(3.4) + '/><path d="M-8-2l6-5l6 5v6l-6 5l-6-5z" fill="none" stroke="#3f5e35" stroke-width="2.6" stroke-linejoin="round"/><rect x="-23" y="4" width="46" height="7" rx="3.5" fill="#d9c48a"' + o(3.2) + '/><path d="M19 2C24-3 31-2 30 4C29 9 23 11 19 8Z" fill="#8aa66a"' + o(3.2) + '/><circle cx="25" cy="3.4" r="2" fill="' + INK + '"/></g>' +
      '<path d="M10 62q8-4 16 0t16 0" fill="none" stroke="' + PAPER + '" stroke-width="3" stroke-linecap="round" opacity=".6"/>'
  };

  function hotspotArt(id) {
    var inner = HOTSPOT_ART[id] || HOTSPOT_ART.dock;
    return svg("0 0 96 72", inner, "hotspot-svg");
  }

  // ---- Helper portraits, drawn on an 80 by 80 grid. ----

  var HELPER_ART = {
    hand:
      '<circle cx="40" cy="40" r="36" fill="' + BLUE_L + '"' + o(4) + '/>' +
      '<path d="M10 74C12 58 26 54 40 54C54 54 68 58 70 74Z" fill="' + ORANGE + '"' + o(4) + '/>' +
      '<path d="M28 56l4 14M52 56l-4 14M40 56v14" fill="none" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<circle cx="40" cy="38" r="18" fill="#eebd95"' + o(4) + '/>' +
      '<path d="M22 38C22 26 30 20 40 20C50 20 58 26 58 38C52 44 48 44 44 40C38 46 28 44 22 38Z" fill="#8a6a4a"' + o(3.4) + '/>' +
      '<path d="M22 26C22 14 34 10 42 10C52 10 60 16 60 26Z" fill="' + GOLD + '"' + o(4) + '/>' +
      '<path d="M18 26H62" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="32" cy="36" r="2.6" fill="' + INK + '"/><circle cx="48" cy="36" r="2.6" fill="' + INK + '"/>' +
      '<path d="M34 46q6 5 12 0" fill="none" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round"/>',

    guide:
      '<circle cx="40" cy="40" r="36" fill="' + GREEN_L + '"' + o(4) + '/>' +
      '<path d="M10 74C12 58 26 54 40 54C54 54 68 58 70 74Z" fill="' + GREEN + '"' + o(4) + '/>' +
      '<path d="M34 56L40 66L46 56" fill="none" stroke="' + GOLD_W + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="40" cy="40" r="17" fill="#f6d0b1"' + o(4) + '/>' +
      '<path d="M23 34C23 26 30 22 40 22C50 22 57 26 57 34Z" fill="' + ORANGE_D + '"' + o(3.4) + '/>' +
      '<path d="M56 36C60 44 58 54 52 60" fill="none" stroke="' + ORANGE_D + '" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M8 30C20 20 60 20 72 30L64 36H16Z" fill="' + GOLD + '"' + o(4) + '/>' +
      '<path d="M16 36H64" fill="none" stroke="' + ORANGE + '" stroke-width="4"/>' +
      '<circle cx="33" cy="42" r="2.6" fill="' + INK + '"/><circle cx="47" cy="42" r="2.6" fill="' + INK + '"/>' +
      '<path d="M35 51q5 4 10 0" fill="none" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round"/>',

    duck:
      '<circle cx="40" cy="40" r="36" fill="' + GOLD_W + '"' + o(4) + '/>' +
      '<path d="M12 72C14 58 24 54 36 54H50C62 56 68 62 68 72Z" fill="' + BROWN + '"' + o(4) + '/>' +
      '<path d="M40 54L48 62L32 62Z" fill="' + ORANGE + '"' + o(3) + '/>' +
      '<circle cx="42" cy="34" r="18" fill="#2f8f6a"' + o(4) + '/>' +
      '<path d="M58 36L72 40L58 44Z" fill="' + GOLD + '"' + o(3.6) + '/>' +
      '<circle cx="48" cy="30" r="3.2" fill="' + INK + '"/><circle cx="49" cy="29" r="1" fill="' + PAPER + '"/>' +
      '<path d="M20 36C24 28 30 24 38 24" fill="none" stroke="' + PAPER + '" stroke-width="4" stroke-linecap="round"/>'
  };

  function helper(id) {
    var inner = HELPER_ART[id] || HELPER_ART.hand;
    return svg("0 0 80 80", inner, "helper-svg");
  }

  // ---- Small icons used in sheets. ----

  function giftBox() {
    return svg("0 0 96 84",
      '<ellipse cx="48" cy="76" rx="36" ry="6" fill="' + INK + '" opacity=".15"/>' +
      '<rect x="14" y="34" width="68" height="42" rx="8" fill="' + ORANGE + '"' + o(4) + '/>' +
      '<rect x="10" y="24" width="76" height="16" rx="7" fill="' + GOLD + '"' + o(4) + '/>' +
      '<path d="M48 24V76" fill="none" stroke="' + INK + '" stroke-width="4"/>' +
      '<path d="M48 24C40 6 20 10 26 24ZM48 24c8-18 28-14 22 0Z" fill="' + GOLD + '"' + o(4) + '/>' +
      spark(82, 12, 6, GOLD) + spark(14, 12, 4.4, PAPER),
      "gift-svg");
  }

  root.LakeArt.MAP_PINS = MAP_PINS;
  root.LakeArt.lakeMap = lakeMap;
  root.LakeArt.hotspot = hotspotArt;
  root.LakeArt.helper = helper;
  root.LakeArt.giftBox = giftBox;
})(window);
