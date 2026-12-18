/* Original menu artwork, part 7: the Tiny Tower card.
   Adds one <symbol> to the menu sprite that menu-art.js and menu-art-2.js already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;
  var NAVY = "#172b45";
  var p = [];

  // Backdrop
  p.push('<rect width="480" height="360" fill="#172b45"/>');
  p.push('<circle cx="428" cy="52" r="96" fill="#1e3a59"/>');
  p.push('<circle cx="26" cy="342" r="104" fill="#1c3654"/>');
  p.push('<circle cx="196" cy="16" r="34" fill="#1e3a59"/>');

  // Tower body, slightly tilted for a playful look
  p.push('<g transform="rotate(-2 236 208)">');

  // Roof
  p.push('<path d="M148 100 216 58h44l68 42Z" fill="#fffaf0" stroke="#0e1f33" stroke-width="8" stroke-linejoin="round"/>');
  p.push('<rect x="236" y="24" width="6" height="44" rx="3" fill="#fffaf0" stroke="#0e1f33" stroke-width="5"/>');
  p.push('<path d="M242 26h34l-10 10 10 10h-34Z" fill="#c9562a" stroke="#0e1f33" stroke-width="5" stroke-linejoin="round"/>');

  // Floors, top to bottom
  var floors = [
    { y: 102, h: 52, fill: "#f2b632", win: "#fffaf0" },
    { y: 160, h: 52, fill: "#c9562a", win: "#fffaf0" },
    { y: 218, h: 52, fill: "#4b8cc4", win: "#fffaf0" },
    { y: 276, h: 52, fill: "#6f9a4a", win: "#fffaf0" }
  ];
  floors.forEach(function (f) {
    p.push('<rect x="132" y="' + f.y + '" width="210" height="' + f.h + '" rx="12" fill="' + f.fill + '" stroke="#0e1f33" stroke-width="7"/>');
    // little awning shadow under each floor
    p.push('<rect x="140" y="' + (f.y + f.h - 11) + '" width="194" height="10" rx="5" fill="#0e1f33" opacity=".35"/>');
    // two windows
    p.push('<rect x="150" y="' + (f.y + 11) + '" width="24" height="22" rx="6" fill="' + f.win + '" stroke="#0e1f33" stroke-width="4.5"/>');
    p.push('<rect x="184" y="' + (f.y + 11) + '" width="24" height="22" rx="6" fill="' + f.win + '" stroke="#0e1f33" stroke-width="4.5"/>');
    // sign board strip
    p.push('<rect x="220" y="' + (f.y + 12) + '" width="52" height="20" rx="7" fill="#172b45" stroke="#0e1f33" stroke-width="4"/>');
    p.push('<rect x="230" y="' + (f.y + 19) + '" width="32" height="6" rx="3" fill="#fbe7b4"/>');
  });

  // Lift shaft on the right of the tower
  p.push('<rect x="304" y="102" width="38" height="226" rx="10" fill="#0e1f33" stroke="#0e1f33" stroke-width="6"/>');
  p.push('<rect x="309" y="108" width="28" height="214" rx="6" fill="none" stroke="#2f6694" stroke-width="3" stroke-dasharray="5 8"/>');
  // Cabin with a resident
  p.push('<rect x="304" y="176" width="38" height="46" rx="10" fill="#fbe7b4" stroke="#0e1f33" stroke-width="6"/>');
  p.push('<circle cx="323" cy="196" r="13" fill="#eebd95" stroke="#0e1f33" stroke-width="4.5"/>');
  p.push('<circle cx="319" cy="194" r="2.4" fill="#0e1f33"/><circle cx="327" cy="194" r="2.4" fill="#0e1f33"/>');
  p.push('<path d="M318 201c2.6 3 7.4 3 10 0" fill="none" stroke="#0e1f33" stroke-width="2.8" stroke-linecap="round"/>');
  p.push('<path d="M313 190c1-8 6-12 10-12s9 4 10 12" fill="#c9562a" stroke="#0e1f33" stroke-width="4" stroke-linejoin="round"/>');
  // Cabin cables
  p.push('<path d="M323 108v68M323 222v100" stroke="#536070" stroke-width="3"/>');

  // Entrance door at the bottom
  p.push('<rect x="196" y="308" width="52" height="36" rx="8" fill="#172b45" stroke="#0e1f33" stroke-width="6"/>');
  p.push('<rect x="206" y="316" width="32" height="22" rx="4" fill="#fbe7b4"/>');
  p.push('<circle cx="236" cy="328" r="3.4" fill="#f2b632" stroke="#0e1f33" stroke-width="2.4"/>');

  // Ground
  p.push('<rect x="112" y="340" width="250" height="10" rx="5" fill="#0e1f33" opacity=".55"/>');
  p.push('</g>');

  // Floating coins
  function coin(cx, cy, r, fill, inner) {
    p.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="#0e1f33" stroke-width="6"/>');
    p.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.58).toFixed(1) + '" fill="none" stroke="' + inner + '" stroke-width="5"/>');
    p.push('<path d="M' + cx + ' ' + (cy - r * 0.36) + 'v' + (r * 0.72) + 'M' + (cx - r * 0.24) + ' ' + (cy - r * 0.12) + 'h' + (r * 0.48) + '" stroke="' + inner + '" stroke-width="4.4" stroke-linecap="round" fill="none"/>');
  }
  coin(404, 112, 34, "#f2b632", "#8e5a08");
  coin(88, 148, 24, "#f2b632", "#8e5a08");
  coin(414, 268, 21, "#f8d27a", "#b07413");
  coin(66, 286, 15, "#f2b632", "#8e5a08");

  // Sparkles
  function spark(cx, cy, r, fill) {
    p.push('<path d="M' + cx + ' ' + (cy - r) + 'c' + (r * 0.16).toFixed(1) + ' ' + (r * 0.62).toFixed(1) + ' ' + (r * 0.38).toFixed(1) + ' ' + (r * 0.84).toFixed(1) + ' ' + r + ' ' + r + 'c-' + (r * 0.62).toFixed(1) + ' ' + (r * 0.16).toFixed(1) + '- ' + (r * 0.84).toFixed(1) + ' ' + (r * 0.38).toFixed(1) + '- ' + r + ' ' + r + 'c-' + (r * 0.16).toFixed(1) + '- ' + (r * 0.62).toFixed(1) + '- ' + (r * 0.38).toFixed(1) + '- ' + (r * 0.84).toFixed(1) + '- ' + r + '- ' + r + 'c' + (r * 0.62).toFixed(1) + '- ' + (r * 0.16).toFixed(1) + ' ' + (r * 0.84).toFixed(1) + '- ' + (r * 0.38).toFixed(1) + ' ' + r + '- ' + r + 'Z" fill="' + fill + '"/>');
  }
  spark(110, 58, 15, "#f8d27a");
  spark(448, 206, 12, "#fffaf0");
  spark(62, 214, 10, "#fffaf0");
  p.push('<circle cx="150" cy="196" r="4.4" fill="#fffaf0" opacity=".9"/>');
  p.push('<circle cx="446" cy="172" r="3.6" fill="#f8d27a"/>');

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-tower" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + p.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
