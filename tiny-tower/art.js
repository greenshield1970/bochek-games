/* Tiny Tower — original chunky SVG artwork: shop fronts, residents, visitors and decorations.
   Every function returns an SVG string. No outside images, no copied characters. */
(function (root) {
  "use strict";
  var NAVY = "#172b45";

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function signFont(len) {
    if (len <= 3) return 21;
    if (len === 4) return 19;
    if (len === 5) return 17;
    if (len === 6) return 15.5;
    if (len === 7) return 14;
    if (len === 8) return 12.5;
    if (len === 9) return 11;
    return 10;
  }

  // ---- Shop props, drawn around (0, 0) inside the shop window ----

  function prop(id, ink) {
    switch (id) {
      case "bait":
        return '<ellipse cx="-2" cy="0" rx="12" ry="7" fill="#4b8cc4" stroke="' + NAVY + '" stroke-width="2.5"/>' +
          '<path d="M10 0 20-8 20 8Z" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.5" stroke-linejoin="round"/>' +
          '<circle cx="-8" cy="-2" r="1.8" fill="' + NAVY + '"/><path d="M-3-3c2 3 2 5 0 7" fill="none" stroke="#fffaf0" stroke-width="1.6" stroke-linecap="round"/>';
      case "pie":
        return '<ellipse cx="0" cy="4" rx="18" ry="7" fill="#d79c6c" stroke="' + NAVY + '" stroke-width="2.5"/>' +
          '<path d="M-18 4c0-9 8-14 18-14s18 5 18 14c0 4-8 8-18 8S-18 8-18 4Z" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2.5"/>' +
          '<path d="M-9-5 0 3M8-6 0 3M0-9v11" stroke="#b07413" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
      case "barber":
        return '<rect x="-6" y="-15" width="12" height="30" rx="4" fill="#fffaf0" stroke="' + NAVY + '" stroke-width="2.5"/>' +
          '<path d="M-6-9h12M-6-3h12M-6 3h12M-6 9h12" stroke="#c9562a" stroke-width="3.6"/>' +
          '<rect x="-9" y="-18" width="18" height="5" rx="2.5" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2"/>' +
          '<rect x="-9" y="13" width="18" height="5" rx="2.5" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2"/>';
      case "hardware":
        return '<g transform="rotate(18)"><rect x="-3" y="-3" width="6.4" height="22" rx="2.5" fill="#d79c6c" stroke="' + NAVY + '" stroke-width="2.3"/></g>' +
          '<rect x="-14" y="-14" width="28" height="11" rx="3.5" fill="#8a94a3" stroke="' + NAVY + '" stroke-width="2.5"/>' +
          '<path d="M-6-9h12" stroke="#fffaf0" stroke-width="2.2" stroke-linecap="round"/>';
      case "diner":
        return '<path d="M-12-4h22v12a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8Z" fill="#fffaf0" stroke="' + NAVY + '" stroke-width="2.5"/>' +
          '<path d="M10-2h4a5 5 0 0 1 0 10h-4" fill="none" stroke="' + NAVY + '" stroke-width="2.5"/>' +
          '<ellipse cx="-1" cy="-4" rx="11" ry="3" fill="#b07413" stroke="' + NAVY + '" stroke-width="2"/>' +
          '<path d="M-6-10c2-3-2-5 0-8M2-10c2-3-2-5 0-8" stroke="#8a94a3" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
      case "arcade":
        return '<rect x="-10" y="-8" width="20" height="10" rx="2" fill="#6f9a4a" stroke="' + NAVY + '" stroke-width="2.2"/>' +
          '<rect x="-13" y="-2" width="6" height="6" fill="#6f9a4a" stroke="' + NAVY + '" stroke-width="2.2"/>' +
          '<rect x="7" y="-2" width="6" height="6" fill="#6f9a4a" stroke="' + NAVY + '" stroke-width="2.2"/>' +
          '<rect x="-7" y="-5" width="4" height="4" fill="#fffaf0"/><rect x="3" y="-5" width="4" height="4" fill="#fffaf0"/>' +
          '<rect x="-6" y="4" width="3" height="4" fill="' + NAVY + '"/><rect x="3" y="4" width="3" height="4" fill="' + NAVY + '"/>';
      case "bookstore":
        return '<rect x="-16" y="0" width="32" height="9" rx="2.5" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.3"/>' +
          '<rect x="-13" y="-10" width="26" height="9" rx="2.5" fill="#4b8cc4" stroke="' + NAVY + '" stroke-width="2.3"/>' +
          '<path d="M-9 4.5h16M-8-5.5h12" stroke="#fffaf0" stroke-width="2" stroke-linecap="round"/>';
      case "flower":
        return '<path d="M-6 3h12l-2 11h-8Z" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.2" stroke-linejoin="round"/>' +
          '<path d="M0 3V-7" stroke="#4c7430" stroke-width="2.6"/>' +
          '<circle cx="0" cy="-11" r="4.6" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2"/>' +
          '<circle cx="-7" cy="-6" r="4.2" fill="#e08aa8" stroke="' + NAVY + '" stroke-width="2"/>' +
          '<circle cx="7" cy="-6" r="4.2" fill="#e08aa8" stroke="' + NAVY + '" stroke-width="2"/>';
      case "icecream":
        return '<path d="M-8 0 0 15 8 0Z" fill="#e0b072" stroke="' + NAVY + '" stroke-width="2.4" stroke-linejoin="round"/>' +
          '<path d="M-5 4 5 10M5 4-5 10" stroke="#b07413" stroke-width="1.8"/>' +
          '<circle cx="0" cy="-5" r="9" fill="#e08aa8" stroke="' + NAVY + '" stroke-width="2.4"/>' +
          '<circle cx="0" cy="-13" r="6" fill="#fffaf0" stroke="' + NAVY + '" stroke-width="2.2"/>' +
          '<circle cx="-3" cy="-14" r="1.3" fill="#c9562a"/><circle cx="2" cy="-12" r="1.3" fill="#4b8cc4"/>';
      case "toys":
        return '<circle cx="-8" cy="-11" r="4.5" fill="#d79c6c" stroke="' + NAVY + '" stroke-width="2.2"/>' +
          '<circle cx="8" cy="-11" r="4.5" fill="#d79c6c" stroke="' + NAVY + '" stroke-width="2.2"/>' +
          '<circle cx="0" cy="0" r="12" fill="#e0b072" stroke="' + NAVY + '" stroke-width="2.5"/>' +
          '<ellipse cx="0" cy="4" rx="5.5" ry="4" fill="#fff3da" stroke="' + NAVY + '" stroke-width="1.8"/>' +
          '<circle cx="-4.5" cy="-2" r="1.6" fill="' + NAVY + '"/><circle cx="4.5" cy="-2" r="1.6" fill="' + NAVY + '"/>' +
          '<circle cx="0" cy="2.4" r="1.6" fill="' + NAVY + '"/>';
      case "music":
        return '<g transform="rotate(22)"><rect x="-2.6" y="-19" width="5.2" height="18" rx="2" fill="#8a5a3a" stroke="' + NAVY + '" stroke-width="2"/></g>' +
          '<ellipse cx="-4" cy="3" rx="11" ry="12" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.5"/>' +
          '<circle cx="-4" cy="3" r="3.4" fill="' + NAVY + '"/>' +
          '<path d="M-4-8v22" stroke="#fffaf0" stroke-width="1.2"/>';
      case "tea":
        return '<ellipse cx="0" cy="4" rx="14" ry="11" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2.5"/>' +
          '<path d="M13 2h5M-13 1c-6 1-7 7-5 10" stroke="' + NAVY + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
          '<path d="M-6-7a6 6 0 0 1 12 0" fill="none" stroke="' + NAVY + '" stroke-width="2.6"/>' +
          '<circle cx="0" cy="-10" r="2.8" fill="#c9562a" stroke="' + NAVY + '" stroke-width="1.8"/>' +
          '<path d="M-6 6h12" stroke="#b07413" stroke-width="2" stroke-linecap="round"/>';
      case "bikes":
        return '<circle cx="-11" cy="5" r="8" fill="none" stroke="' + NAVY + '" stroke-width="2.6"/>' +
          '<circle cx="11" cy="5" r="8" fill="none" stroke="' + NAVY + '" stroke-width="2.6"/>' +
          '<path d="M-11 5-3-7h10l4 12M-3-7 4 5M-6-7h7M9-9h6" fill="none" stroke="#c9562a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>';
      case "pets":
        return '<ellipse cx="0" cy="6" rx="10" ry="8" fill="#d79c6c" stroke="' + NAVY + '" stroke-width="2.4"/>' +
          '<circle cx="-11" cy="-4" r="4" fill="#d79c6c" stroke="' + NAVY + '" stroke-width="2.2"/>' +
          '<circle cx="-4" cy="-10" r="4" fill="#d79c6c" stroke="' + NAVY + '" stroke-width="2.2"/>' +
          '<circle cx="4" cy="-10" r="4" fill="#d79c6c" stroke="' + NAVY + '" stroke-width="2.2"/>' +
          '<circle cx="11" cy="-4" r="4" fill="#d79c6c" stroke="' + NAVY + '" stroke-width="2.2"/>';
      case "candles":
        return '<rect x="-10" y="-1" width="9" height="16" rx="3" fill="#f8d7dd" stroke="' + NAVY + '" stroke-width="2.3"/>' +
          '<path d="M-5.5-9c3 3.4 2.8 6 0 7.4-2.8-1.4-3-4 0-7.4Z" fill="#f2b632" stroke="#c9562a" stroke-width="1.8"/>' +
          '<rect x="1" y="-5" width="10" height="20" rx="3" fill="#fffaf0" stroke="' + NAVY + '" stroke-width="2.4"/>' +
          '<path d="M6-16c4.4 4.4 4.2 8.6 0 10.6-4.2-2-4.4-6.2 0-10.6Z" fill="#f2b632" stroke="#c9562a" stroke-width="2"/>' +
          '<path d="M6-5v-3" stroke="' + NAVY + '" stroke-width="2"/>';
      case "stars":
        return '<path d="M-5-12a13 13 0 1 0 12 12 11 11 0 0 1-12-12Z" fill="#f2b632" stroke="#fffaf0" stroke-width="1.6"/>' +
          '<path d="M13-9c.7 4.6 2.5 6.4 7 7-4.5.7-6.3 2.5-7 7-.7-4.5-2.5-6.3-7-7 4.5-.6 6.3-2.4 7-7Z" fill="#fffaf0"/>' +
          '<circle cx="-13" cy="9" r="1.8" fill="#fffaf0"/><circle cx="17" cy="-14" r="1.6" fill="#fffaf0"/>';
      default:
        return '<circle r="10" fill="' + ink + '"/>';
    }
  }

  // ---- Shop front. viewBox 0 0 320 100 (a wide storefront) ----
  function shop(typeId, TinyCore) {
    var type = (TinyCore && TinyCore.SHOP_BY_ID[typeId]) || null;
    if (!type) return "";
    var dark = typeId === "stars";
    var signBg = dark ? "#f2b632" : NAVY;
    var signInk = dark ? NAVY : "#fffaf0";
    var p = [];
    p.push('<rect x="1.5" y="1.5" width="317" height="97" rx="12" fill="' + type.wall + '"/>');

    // Sign board
    p.push('<rect x="90" y="5" width="140" height="25" rx="8" fill="' + signBg + '" stroke="' + NAVY + '" stroke-width="3"/>');
    p.push('<rect x="94" y="8" width="132" height="4.5" rx="2.2" fill="#fffaf0" opacity=".14"/>');
    p.push('<text x="160" y="23" text-anchor="middle" font-family="\'Trebuchet MS\', \'Segoe UI\', Arial, sans-serif" font-weight="900" font-size="' + signFont(type.sign.length) + '" letter-spacing="0.6" fill="' + signInk + '">' + esc(type.sign) + '</text>');
    p.push('<path d="M104 31v3M216 31v3" stroke="' + NAVY + '" stroke-width="3" stroke-linecap="round"/>');

    // Awning with stripes and a scalloped edge
    var stripes = 12, sw = 296 / stripes, x0 = 12, i;
    for (i = 0; i < stripes; i++) {
      var fill = i % 2 === 0 ? type.trim : type.win;
      p.push('<rect x="' + (x0 + i * sw).toFixed(2) + '" y="36" width="' + (sw + 0.4).toFixed(2) + '" height="11" fill="' + fill + '"/>');
      p.push('<circle cx="' + (x0 + i * sw + sw / 2).toFixed(2) + '" cy="47" r="' + (sw / 2 - 0.2).toFixed(2) + '" fill="' + fill + '"/>');
    }
    p.push('<rect x="10.5" y="34.5" width="299" height="14.5" rx="4" fill="none" stroke="' + NAVY + '" stroke-width="3"/>');

    // Display window and the shop prop
    p.push('<rect x="26" y="57" width="184" height="30" rx="7" fill="' + type.win + '" stroke="' + NAVY + '" stroke-width="3"/>');
    p.push('<path d="M87 58v28M149 58v28" stroke="' + NAVY + '" stroke-width="2" opacity=".16"/>');
    p.push('<g transform="translate(118 72) scale(0.74)">' + prop(typeId, type.ink) + '</g>');
    p.push('<rect x="22" y="87" width="192" height="5" rx="2.5" fill="' + type.trim + '" stroke="' + NAVY + '" stroke-width="2.2"/>');

    // Door
    p.push('<rect x="240" y="55" width="58" height="38" rx="6" fill="' + type.trim + '" stroke="' + NAVY + '" stroke-width="3"/>');
    p.push('<rect x="249" y="62" width="30" height="15" rx="3" fill="' + type.win + '" stroke="' + NAVY + '" stroke-width="2.4"/>');
    p.push('<circle cx="290" cy="76" r="3.2" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2"/>');

    // Ground strip and outline
    p.push('<rect x="1.5" y="93.5" width="317" height="5" rx="2.5" fill="' + NAVY + '" opacity=".18"/>');
    p.push('<rect x="1.5" y="1.5" width="317" height="97" rx="12" fill="none" stroke="' + NAVY + '" stroke-width="3"/>');
    return '<svg class="shop-svg" viewBox="0 0 320 100" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + p.join("") + '</svg>';
  }

  // ---- Resident avatar. viewBox 0 0 72 72 ----
  function resident(look, T) {
    T = T || root.TinyCore;
    var skin = T.SKINS[look.skin] || T.SKINS[0];
    var hair = T.HAIRS[look.hair] || T.HAIRS[0];
    var shirt = T.SHIRTS[look.shirt] || T.SHIRTS[0];
    var p = [];
    p.push('<circle cx="36" cy="36" r="35" fill="#fffaf0"/>');
    // shoulders
    p.push('<path d="M9 71c0-13 11-20 27-20s27 7 27 20Z" fill="' + shirt + '" stroke="' + NAVY + '" stroke-width="3.2" stroke-linejoin="round"/>');
    p.push('<circle cx="36" cy="60" r="4.6" fill="' + skin + '" stroke="' + NAVY + '" stroke-width="2.4"/>');
    // ears + head
    p.push('<circle cx="17.5" cy="33" r="4.2" fill="' + skin + '" stroke="' + NAVY + '" stroke-width="2.6"/>');
    p.push('<circle cx="54.5" cy="33" r="4.2" fill="' + skin + '" stroke="' + NAVY + '" stroke-width="2.6"/>');
    p.push('<circle cx="36" cy="31" r="18" fill="' + skin + '" stroke="' + NAVY + '" stroke-width="3.2"/>');
    // hair
    var style = look.style || 0;
    if (style === 0) {
      p.push('<path d="M17.8 29c0-13 8-19.2 18.2-19.2S54.2 16 54.2 29c-4-6-10-8.2-18.2-8.2S21.8 23 17.8 29Z" fill="' + hair + '" stroke="' + NAVY + '" stroke-width="3" stroke-linejoin="round"/>');
    } else if (style === 1) {
      p.push('<circle cx="36" cy="8.6" r="6.4" fill="' + hair + '" stroke="' + NAVY + '" stroke-width="3"/>');
      p.push('<path d="M17.8 29c0-13 8-19.2 18.2-19.2S54.2 16 54.2 29c-4-6-10-8.2-18.2-8.2S21.8 23 17.8 29Z" fill="' + hair + '" stroke="' + NAVY + '" stroke-width="3" stroke-linejoin="round"/>');
    } else if (style === 2) {
      p.push('<path d="M17.8 30c0-13 8-20.2 18.2-20.2S54.2 17 54.2 30v13c-4.4 0-7-3-7-8v-7c-3-4-7.6-6-11.2-6s-8.2 2-11.2 6v7c0 5-2.6 8-7 8Z" fill="' + hair + '" stroke="' + NAVY + '" stroke-width="3" stroke-linejoin="round"/>');
    } else if (style === 3) {
      p.push('<circle cx="23" cy="14" r="6.6" fill="' + hair + '" stroke="' + NAVY + '" stroke-width="3"/>');
      p.push('<circle cx="49" cy="14" r="6.6" fill="' + hair + '" stroke="' + NAVY + '" stroke-width="3"/>');
      p.push('<circle cx="36" cy="10" r="7.4" fill="' + hair + '" stroke="' + NAVY + '" stroke-width="3"/>');
      p.push('<path d="M18 29c1-11 8-17 18-17s17 6 18 17c-4-5-10-7.4-18-7.4S22 24 18 29Z" fill="' + hair + '" stroke="' + NAVY + '" stroke-width="3" stroke-linejoin="round"/>');
    } else {
      p.push('<path d="M17.8 29 21 14l6.4 6.6L32.6 9l6 11.6 5.2-8L49.4 29c-4-6-9.6-8.2-15.4-8.2S21.8 23 17.8 29Z" fill="' + hair + '" stroke="' + NAVY + '" stroke-width="3" stroke-linejoin="round"/>');
    }
    // face
    p.push('<circle cx="29" cy="31.5" r="2.3" fill="' + NAVY + '"/>');
    p.push('<circle cx="43" cy="31.5" r="2.3" fill="' + NAVY + '"/>');
    p.push('<circle cx="23.4" cy="37.4" r="2.7" fill="#e08aa8" opacity=".55"/>');
    p.push('<circle cx="48.6" cy="37.4" r="2.7" fill="#e08aa8" opacity=".55"/>');
    p.push('<path d="M30.6 39.2c2.8 3.2 8 3.2 10.8 0" fill="none" stroke="' + NAVY + '" stroke-width="2.7" stroke-linecap="round"/>');
    // accessories
    var acc = look.acc || 0;
    if (acc === 1) {
      p.push('<circle cx="29" cy="31.5" r="6.2" fill="#fffaf0" fill-opacity=".35" stroke="' + NAVY + '" stroke-width="2.2"/>');
      p.push('<circle cx="43" cy="31.5" r="6.2" fill="#fffaf0" fill-opacity=".35" stroke="' + NAVY + '" stroke-width="2.2"/>');
      p.push('<path d="M35.2 31.5h1.6M22.8 31l-4.4-1.8M49.2 31l4.4-1.8" stroke="' + NAVY + '" stroke-width="2.2" stroke-linecap="round"/>');
    } else if (acc === 2) {
      p.push('<path d="M17 26.5c0-12 8-18 19-18s19 6 19 18Z" fill="#c9562a" stroke="' + NAVY + '" stroke-width="3"/>');
      p.push('<rect x="15" y="24.5" width="42" height="7" rx="3.5" fill="#fffaf0" stroke="' + NAVY + '" stroke-width="3"/>');
      p.push('<circle cx="36" cy="8" r="4.4" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2.6"/>');
    } else if (acc === 3) {
      p.push('<path d="M36 53.4 27 48.4v10ZM36 53.4l9-5v10Z" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2.5" stroke-linejoin="round"/>');
      p.push('<circle cx="36" cy="53.4" r="2.6" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2"/>');
    } else if (acc === 4) {
      p.push('<path d="M36 38.6c-2.4-3.6-8-3.4-10 .4 3.2-1.4 6.6-.4 10 2.4 3.4-2.8 6.8-3.8 10-2.4-2-3.8-7.6-4-10-.4Z" fill="' + hair + '" stroke="' + NAVY + '" stroke-width="2"/>');
    } else if (acc === 5) {
      p.push('<rect x="23" y="1.6" width="26" height="21" rx="3.4" fill="' + NAVY + '" stroke="' + NAVY + '" stroke-width="3"/>');
      p.push('<rect x="23" y="14" width="26" height="5" fill="#c9562a"/>');
      p.push('<rect x="14.6" y="19.6" width="42.8" height="6.4" rx="3.2" fill="' + NAVY + '" stroke="' + NAVY + '" stroke-width="3"/>');
    } else if (acc === 6) {
      p.push('<path d="M20.6 20.6c0-8.6 7-13.6 15.4-13.6s15.4 5 15.4 13.6Z" fill="#fffaf0" stroke="' + NAVY + '" stroke-width="3"/>');
      p.push('<rect x="18" y="19" width="36" height="6.4" rx="3.2" fill="#2f6694" stroke="' + NAVY + '" stroke-width="3"/>');
      p.push('<circle cx="36" cy="10.4" r="3" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2"/>');
    }
    return '<svg class="person-svg" viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + p.join("") + '</svg>';
  }

  // ---- Visitors at the door. viewBox 0 0 100 100 ----
  function visitor(kind, T) {
    T = T || root.TinyCore;
    var p = ['<circle cx="50" cy="50" r="47" fill="#fbe7b4" stroke="' + NAVY + '" stroke-width="3.6"/>'];
    if (kind === "pelican") {
      p.push('<path d="M24 76c0-18 10-30 26-30s26 10 26 28Z" fill="#fffaf0" stroke="' + NAVY + '" stroke-width="3.4" stroke-linejoin="round"/>');
      p.push('<circle cx="52" cy="37" r="15" fill="#fffaf0" stroke="' + NAVY + '" stroke-width="3.4"/>');
      p.push('<path d="M64 37c12 0 20 3 22 8-8 4-15 4-24 2Z" fill="#f2b632" stroke="' + NAVY + '" stroke-width="3.2" stroke-linejoin="round"/>');
      p.push('<path d="M64 46c8 1 14 1 20-1-4 8-13 10-20 5Z" fill="#e08aa8" stroke="' + NAVY + '" stroke-width="2.8" stroke-linejoin="round"/>');
      p.push('<circle cx="55" cy="34" r="2.4" fill="' + NAVY + '"/>');
      p.push('<path d="M32 62c8-5 16-4 22 0" fill="none" stroke="' + NAVY + '" stroke-width="3" stroke-linecap="round"/>');
      p.push('<path d="M36 84v8M62 84v8" stroke="' + NAVY + '" stroke-width="4" stroke-linecap="round"/>');
    } else if (kind === "tourist") {
      p.push('<g>' + resident({ skin: 1, hair: 2, style: 2, acc: 2, shirt: 3 }, T).replace(/^<svg[^>]*>|<\/svg>$/g, "") + '</g>');
      p.push('<rect x="30" y="54" width="24" height="16" rx="4" fill="' + NAVY + '" stroke="#fffaf0" stroke-width="2.6"/>');
      p.push('<circle cx="42" cy="62" r="5.2" fill="#4b8cc4" stroke="#fffaf0" stroke-width="2.4"/>');
      p.push('<rect x="38" y="50" width="8" height="5" rx="2" fill="#8a94a3" stroke="' + NAVY + '" stroke-width="2"/>');
    } else if (kind === "judge") {
      p.push('<g>' + resident({ skin: 4, hair: 6, style: 3, acc: 1, shirt: 4 }, T).replace(/^<svg[^>]*>|<\/svg>$/g, "") + '</g>');
      p.push('<path d="M28 76c2-9 14-10 22-6l-4 16H30Z" fill="#f2b632" stroke="' + NAVY + '" stroke-width="3" stroke-linejoin="round"/>');
      p.push('<path d="M35 74c3 3 7 3 10 0" fill="none" stroke="#c9562a" stroke-width="2.6" stroke-linecap="round"/>');
    } else if (kind === "mail") {
      p.push('<g>' + resident({ skin: 0, hair: 3, style: 0, acc: 2, shirt: 6 }, T).replace(/^<svg[^>]*>|<\/svg>$/g, "") + '</g>');
      p.push('<rect x="52" y="52" width="26" height="18" rx="3" fill="#fffaf0" stroke="' + NAVY + '" stroke-width="3"/>');
      p.push('<path d="M53 54l12 9 12-9" fill="none" stroke="' + NAVY + '" stroke-width="2.6" stroke-linejoin="round"/>');
    } else {
      p.push('<ellipse cx="48" cy="66" rx="24" ry="17" fill="#f2b632" stroke="' + NAVY + '" stroke-width="3.4"/>');
      p.push('<circle cx="60" cy="38" r="14" fill="#f2b632" stroke="' + NAVY + '" stroke-width="3.4"/>');
      p.push('<path d="M74 38c6 0 10 2 12 4-2 4-7 5-13 4Z" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.8" stroke-linejoin="round"/>');
      p.push('<circle cx="63" cy="35" r="2.3" fill="' + NAVY + '"/>');
      p.push('<path d="M46 58l-5-5 5-1ZM46 58l5-5-5-1Z" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.2" stroke-linejoin="round"/>');
      p.push('<path d="M32 80l-4 6M58 80l4 6" stroke="#c9562a" stroke-width="4" stroke-linecap="round"/>');
    }
    return '<svg class="visitor-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + p.join("") + '</svg>';
  }

  // ---- Decoration icons. viewBox 0 0 48 48 ----
  function decor(id) {
    var p = [];
    switch (id) {
      case "pine":
        p.push('<path d="M14 36h20l-3 9H17Z" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.6" stroke-linejoin="round"/>');
        p.push('<path d="M24 4 36 20H29l5 8H14l5-8h-7Z" fill="#6f9a4a" stroke="' + NAVY + '" stroke-width="2.6" stroke-linejoin="round"/>');
        break;
      case "lights":
        p.push('<path d="M5 12c8 16 30 16 38 0" fill="none" stroke="' + NAVY + '" stroke-width="3" stroke-linecap="round"/>');
        p.push('<circle cx="12" cy="20" r="4.4" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2.2"/><circle cx="24" cy="25" r="4.4" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.2"/><circle cx="36" cy="20" r="4.4" fill="#4b8cc4" stroke="' + NAVY + '" stroke-width="2.2"/>');
        p.push('<path d="M24 29v6M12 24v6M36 24v6" stroke="' + NAVY + '" stroke-width="2.4" stroke-linecap="round"/>');
        break;
      case "flag":
        p.push('<rect x="12" y="5" width="4.6" height="38" rx="2.3" fill="#8a5a3a" stroke="' + NAVY + '" stroke-width="2.4"/>');
        p.push('<path d="M17 8h22l-6 9 6 9H17Z" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.6" stroke-linejoin="round"/>');
        p.push('<circle cx="26" cy="17" r="3.2" fill="#f2b632" stroke="' + NAVY + '" stroke-width="1.8"/>');
        break;
      case "bell":
        p.push('<path d="M24 6c9 0 13 8 13 18v8H11v-8c0-10 4-18 13-18Z" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2.8" stroke-linejoin="round"/>');
        p.push('<rect x="8" y="32" width="32" height="6" rx="3" fill="#b07413" stroke="' + NAVY + '" stroke-width="2.6"/>');
        p.push('<circle cx="24" cy="41" r="3.6" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2.4"/>');
        p.push('<path d="M18 20c1-5 4-8 8-9" fill="none" stroke="#fffaf0" stroke-width="2.6" stroke-linecap="round"/>');
        break;
      case "painting":
        p.push('<rect x="5" y="8" width="38" height="32" rx="4" fill="#b07413" stroke="' + NAVY + '" stroke-width="2.8"/>');
        p.push('<rect x="10" y="13" width="28" height="22" rx="2" fill="#cde3f0"/>');
        p.push('<path d="M10 29c6-5 10-5 14-1s8 4 14-1v8H10Z" fill="#4b8cc4"/>');
        p.push('<circle cx="30" cy="19" r="3.4" fill="#f2b632"/>');
        p.push('<path d="M14 36c6-8 10-12 15-14" fill="none" stroke="#4c7430" stroke-width="2.4" stroke-linecap="round"/>');
        break;
      case "otter":
        p.push('<circle cx="24" cy="26" r="13" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2.8"/>');
        p.push('<circle cx="12" cy="16" r="4.6" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2.4"/><circle cx="36" cy="16" r="4.6" fill="#f2b632" stroke="' + NAVY + '" stroke-width="2.4"/>');
        p.push('<circle cx="19" cy="24" r="2.2" fill="' + NAVY + '"/><circle cx="29" cy="24" r="2.2" fill="' + NAVY + '"/>');
        p.push('<ellipse cx="24" cy="30" rx="4.4" ry="3.2" fill="#fff3da" stroke="' + NAVY + '" stroke-width="1.8"/><circle cx="24" cy="29" r="1.6" fill="' + NAVY + '"/>');
        p.push('<path d="M13 35l6 4M35 35l-6 4" stroke="' + NAVY + '" stroke-width="2" stroke-linecap="round"/>');
        break;
    }
    return '<svg class="decor-svg" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + p.join("") + '</svg>';
  }

  root.TinyArt = { shop: shop, resident: resident, visitor: visitor, decor: decor, prop: prop };
})(typeof window !== "undefined" ? window : globalThis);
