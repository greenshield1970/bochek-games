/* Original menu artwork, part 8: the Idle Lake Fishing card.
   Adds one <symbol> to the menu sprite that menu-art.js and menu-art-2.js already placed at the top of the page. */
(function () {
  var defs = document.querySelector(".svg-sprite defs");
  if (!defs) return;
  var p = [];
  var OUT = ' stroke="#0e1f33" stroke-linejoin="round" stroke-linecap="round"';

  // Backdrop
  p.push('<rect width="480" height="360" fill="#172b45"/>');
  p.push('<circle cx="426" cy="54" r="100" fill="#1e3a59"/>');
  p.push('<circle cx="20" cy="344" r="110" fill="#1c3654"/>');
  p.push('<circle cx="210" cy="14" r="30" fill="#1e3a59"/>');

  // Sun
  p.push('<circle cx="402" cy="74" r="54" fill="#f8d27a" opacity=".22"/>');
  p.push('<circle cx="402" cy="74" r="36" fill="#f2b632"' + OUT + ' stroke-width="7"/>');
  p.push('<circle cx="402" cy="74" r="18" fill="#f8d27a"/>');

  // Far hills with pines
  p.push('<path d="M0 214C44 178 104 184 152 206C220 176 300 176 366 200C414 176 452 182 480 206V236H0Z" fill="#2f6694"/>');
  p.push('<g fill="#234f78">');
  p.push('<path d="M36 206l12-30l12 30zM56 202l10-24l10 24zM414 200l12-28l12 28zM438 204l10-22l10 22zM120 204l9-22l9 22z"/>');
  p.push('</g>');

  // Lake
  p.push('<rect x="0" y="226" width="480" height="134" fill="#2f6694"/>');
  p.push('<rect x="0" y="226" width="480" height="12" fill="#4b8cc4"/>');
  p.push('<g fill="none" stroke="#4b8cc4" stroke-width="6" stroke-linecap="round">');
  p.push('<path d="M262 250q12-7 24 0t24 0M380 242q10-6 20 0t20 0M300 306q12-7 24 0t24 0M420 330q10-6 20 0t20 0M196 340q10-6 20 0t20 0"/>');
  p.push('</g>');
  p.push('<g fill="none" stroke="#8fc1e3" stroke-width="4" stroke-linecap="round" opacity=".6">');
  p.push('<path d="M276 272q10-6 20 0t20 0M404 266q8-5 16 0t16 0"/>');
  p.push('</g>');

  // Dock from the left
  p.push('<path d="M0 258H152L180 284V300H0Z" fill="#d9a86a"' + OUT + ' stroke-width="7"/>');
  p.push('<path d="M0 258H152L180 284" fill="#fbe7b4" opacity=".5"/>');
  p.push('<path d="M0 284H180V300H0Z" fill="#b07a45"' + OUT + ' stroke-width="7"/>');
  p.push('<path d="M30 260l10 23M84 260l10 23M130 260l10 23" fill="none" stroke="#7a4f28" stroke-width="4" stroke-linecap="round"/>');
  p.push('<rect x="158" y="298" width="14" height="54" rx="6" fill="#7a4f28"' + OUT + ' stroke-width="6"/>');
  p.push('<rect x="56" y="300" width="12" height="40" rx="5" fill="#7a4f28"' + OUT + ' stroke-width="6"/>');

  // Bucket on the dock
  p.push('<rect x="140" y="236" width="26" height="22" rx="5" fill="#4b8cc4"' + OUT + ' stroke-width="6"/>');
  p.push('<path d="M142 238c3-12 19-12 22 0" fill="none" stroke="#0e1f33" stroke-width="5" stroke-linecap="round"/>');

  // Fisher on the dock
  p.push('<path d="M62 256c0-14 8-24 22-24s22 10 22 24z" fill="#4b8cc4"' + OUT + ' stroke-width="6"/>');
  p.push('<rect x="60" y="200" width="48" height="46" rx="16" fill="#c9562a"' + OUT + ' stroke-width="6"/>');
  p.push('<path d="M74 218h20M74 230h20" fill="none" stroke="#fbe7b4" stroke-width="4.5" stroke-linecap="round"/>');
  // Arm reaching to the rod
  p.push('<path d="M98 214c12-2 22-2 30 4" fill="none" stroke="#0e1f33" stroke-width="17" stroke-linecap="round"/>');
  p.push('<path d="M98 214c12-2 22-2 30 4" fill="none" stroke="#c9562a" stroke-width="9" stroke-linecap="round"/>');
  p.push('<circle cx="130" cy="220" r="7" fill="#eebd95"' + OUT + ' stroke-width="5"/>');
  // Head
  p.push('<circle cx="84" cy="178" r="25" fill="#eebd95"' + OUT + ' stroke-width="6"/>');
  // Bucket hat
  p.push('<path d="M58 170c4-24 48-24 52 0z" fill="#f2b632"' + OUT + ' stroke-width="6"/>');
  p.push('<path d="M48 170h72" fill="none" stroke="#0e1f33" stroke-width="13" stroke-linecap="round"/>');
  p.push('<path d="M48 170h72" fill="none" stroke="#f8d27a" stroke-width="6" stroke-linecap="round"/>');
  // Face
  p.push('<circle cx="76" cy="184" r="3.4" fill="#0e1f33"/><circle cx="94" cy="184" r="3.4" fill="#0e1f33"/>');
  p.push('<path d="M78 193c4 5 10 5 14 0" fill="none" stroke="#0e1f33" stroke-width="4" stroke-linecap="round"/>');
  p.push('<circle cx="68" cy="192" r="4.4" fill="#e8834f" opacity=".6"/><circle cx="102" cy="192" r="4.4" fill="#e8834f" opacity=".6"/>');

  // Rod and line
  p.push('<path d="M126 222L264 92" fill="none" stroke="#0e1f33" stroke-width="11" stroke-linecap="round"/>');
  p.push('<path d="M126 222L264 92" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round"/>');
  p.push('<circle cx="140" cy="210" r="10" fill="#f2b632"' + OUT + ' stroke-width="5"/>');
  p.push('<path d="M264 92C316 116 352 168 346 246" fill="none" stroke="#fffaf0" stroke-width="4" stroke-linecap="round"/>');

  // Bobber and ripples
  p.push('<ellipse cx="346" cy="262" rx="34" ry="10" fill="none" stroke="#8fc1e3" stroke-width="5"/>');
  p.push('<ellipse cx="346" cy="262" rx="18" ry="5" fill="#172b45" opacity=".5"/>');
  p.push('<path d="M346 226v10" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round"/>');
  p.push('<circle cx="346" cy="250" r="15" fill="#fffaf0"' + OUT + ' stroke-width="6"/>');
  p.push('<path d="M331 250a15 15 0 0 1 30 0Z" fill="#d8452e"' + OUT + ' stroke-width="6"/>');

  // Leaping fish
  p.push('<g transform="rotate(-24 386 178)">');
  p.push('<path d="M338 178L310 156C316 168 316 188 310 200Z" fill="#f8d27a"' + OUT + ' stroke-width="7"/>');
  p.push('<ellipse cx="388" cy="178" rx="52" ry="30" fill="#f2b632"' + OUT + ' stroke-width="7"/>');
  p.push('<path d="M372 208c14 7 34 6 46-4c-14 4-32 4-46 4z" fill="#f8d27a"/>');
  p.push('<path d="M368 150l12-20l14 16z" fill="#c9562a"' + OUT + ' stroke-width="6"/>');
  p.push('<circle cx="414" cy="170" r="9" fill="#fffaf0"' + OUT + ' stroke-width="4.5"/>');
  p.push('<circle cx="416" cy="170" r="4.4" fill="#0e1f33"/>');
  p.push('<path d="M434 186c-6 4-12 5-18 3" fill="none" stroke="#0e1f33" stroke-width="4.5" stroke-linecap="round"/>');
  p.push('<path d="M358 168q10 4 14 12M372 164q10 4 14 12" fill="none" stroke="#b07413" stroke-width="4" stroke-linecap="round" opacity=".7"/>');
  p.push('</g>');
  // Splash
  p.push('<g fill="#fffaf0" opacity=".9"><circle cx="352" cy="226" r="7"/><circle cx="372" cy="212" r="5"/><circle cx="330" cy="216" r="5"/><circle cx="394" cy="232" r="4"/></g>');
  p.push('<ellipse cx="360" cy="238" rx="42" ry="10" fill="none" stroke="#8fc1e3" stroke-width="5" opacity=".8"/>');

  // Lily pads and reeds
  p.push('<ellipse cx="420" cy="346" rx="30" ry="11" fill="#6f9a4a"' + OUT + ' stroke-width="6"/>');
  p.push('<path d="M420 346l18-8" fill="none" stroke="#0e1f33" stroke-width="5" stroke-linecap="round"/>');
  p.push('<ellipse cx="462" cy="330" rx="18" ry="7" fill="#9bc46a"' + OUT + ' stroke-width="5"/>');
  p.push('<g fill="none" stroke="#4c7430" stroke-width="7" stroke-linecap="round"><path d="M440 360C438 336 430 320 424 306M452 360C452 332 458 318 466 306"/></g>');
  p.push('<rect x="418" y="290" width="12" height="26" rx="6" fill="#b07a45"' + OUT + ' stroke-width="5"/>');
  p.push('<rect x="460" y="292" width="12" height="26" rx="6" fill="#b07a45"' + OUT + ' stroke-width="5"/>');

  // Sparkles
  function spark(cx, cy, r, fill) {
    function n(v) { return String(Math.round(v * 10) / 10); }
    function c(a, b) { return n(a) + " " + n(b); }
    var d = "M" + c(cx, cy - r) +
      "c" + c(r * 0.16, r * 0.62) + " " + c(r * 0.38, r * 0.84) + " " + c(r, r) +
      "c" + c(-r * 0.62, r * 0.16) + " " + c(-r * 0.84, r * 0.38) + " " + c(-r, r) +
      "c" + c(-r * 0.16, -r * 0.62) + " " + c(-r * 0.38, -r * 0.84) + " " + c(-r, -r) +
      "c" + c(r * 0.62, -r * 0.16) + " " + c(r * 0.84, -r * 0.38) + " " + c(r, -r) + "Z";
    p.push('<path d="' + d + '" fill="' + fill + '"/>');
  }
  spark(286, 52, 15, '#f8d27a');
  spark(448, 176, 11, '#fffaf0');
  spark(228, 150, 10, '#fffaf0');
  spark(196, 60, 8, '#f8d27a');
  p.push('<circle cx="252" cy="118" r="4.4" fill="#fffaf0" opacity=".85"/>');
  p.push('<circle cx="462" cy="232" r="3.6" fill="#f8d27a"/>');
  p.push('<circle cx="36" cy="136" r="4" fill="#f8d27a"/>');

  var svg = '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="art-fishing" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">' + p.join("") + '</symbol></svg>';
  var holder = document.createElement("div");
  holder.innerHTML = svg;
  var symbol = holder.querySelector("symbol");
  if (symbol) defs.appendChild(symbol);
})();
