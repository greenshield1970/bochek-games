/* Merge Inn — original item chains, generators, rooms and level rules.
   All artwork here is original inline SVG. */
(function () {
  "use strict";

  const NAVY = "#172b45";
  const CREAM = "#fffaf0";
  const PAPER = "#f6ecd8";

  // Each item has a unique silhouette and color, so shape alone tells them apart.
  function svg(inner) {
    return '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + inner + "</svg>";
  }

  const ART = {
    // ── Tea chain ─────────────────────────────────────────────
    "tea:1": svg(
      '<ellipse cx="24" cy="40" rx="15" ry="3.6" fill="' + PAPER + '" stroke="' + NAVY + '" stroke-width="2.2"/>' +
      '<path d="M19 9c-2 3 1 4-1 7M27 8c-2 3 1 4-1 7" fill="none" stroke="#4c5b6d" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M12 21h24l-3 12a6 6 0 0 1-5.6 4h-6.8A6 6 0 0 1 15 33Z" fill="' + CREAM + '" stroke="' + NAVY + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M35 24q8 2 6 7-2 4-7 4" fill="none" stroke="' + NAVY + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<ellipse cx="24" cy="22.5" rx="11" ry="3" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2"/>' +
      '<path d="M15.5 31h17" stroke="#c9562a" stroke-width="2.4" stroke-linecap="round"/>'
    ),
    "tea:2": svg(
      '<path d="M13 25 5 18l2.5-2.5 9 5.5Z" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.3" stroke-linejoin="round"/>' +
      '<path d="M36 24q11 3 8 11-2 4-8 4" fill="none" stroke="' + NAVY + '" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="23" cy="28" r="13" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.6"/>' +
      '<ellipse cx="23" cy="16.5" rx="8.5" ry="3.8" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="2.2"/>' +
      '<circle cx="23" cy="12" r="2.8" fill="' + NAVY + '"/>' +
      '<circle cx="18" cy="27" r="2" fill="' + CREAM + '" opacity=".85"/>' +
      '<circle cx="28" cy="31" r="2" fill="' + CREAM + '" opacity=".85"/>' +
      '<circle cx="27" cy="23" r="1.6" fill="' + CREAM + '" opacity=".85"/>'
    ),
    "tea:3": svg(
      '<path d="M14 21q10-15 20 0" fill="none" stroke="' + NAVY + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M35 23l8-5 1.5 3-8 6Z" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="2.3" stroke-linejoin="round"/>' +
      '<path d="M14 22q10-7 20 0l-2.5 14q-7.5 4-15 0Z" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<rect x="19" y="11" width="10" height="5" rx="2" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2"/>' +
      '<circle cx="24" cy="10" r="2.4" fill="' + NAVY + '"/>' +
      '<path d="M18 24v8" stroke="' + CREAM + '" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>'
    ),
    "tea:4": svg(
      '<rect x="13" y="37" width="22" height="5" rx="2.2" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="2.3"/>' +
      '<path d="M16 17q8-5 16 0v19q-8 4-16 0Z" fill="#2f7f8c" stroke="' + NAVY + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<ellipse cx="24" cy="16" rx="8" ry="3.2" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="2.2"/>' +
      '<path d="M19 15q5-8 10 0" fill="none" stroke="' + NAVY + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M32 27h7v5h-5" fill="none" stroke="' + NAVY + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="37" cy="35" r="2.4" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="1.6"/>' +
      '<path d="M19 22h8M19 27h6" stroke="' + CREAM + '" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>'
    ),
    "tea:5": svg(
      '<rect x="7" y="25" width="34" height="6" rx="2.4" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.5"/>' +
      '<circle cx="15" cy="37" r="4.2" fill="' + PAPER + '" stroke="' + NAVY + '" stroke-width="2.4"/>' +
      '<circle cx="34" cy="37" r="4.2" fill="' + PAPER + '" stroke="' + NAVY + '" stroke-width="2.4"/>' +
      '<path d="M40 26q6 1 5 6" fill="none" stroke="' + NAVY + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M11 25q0-10 10-10t10 10Z" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<circle cx="21" cy="11" r="2.4" fill="#c9562a" stroke="' + NAVY + '" stroke-width="1.6"/>' +
      '<path d="M18 18l-4-4 2-1.6 4 3.6Z" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="2"/>' +
      '<rect x="32" y="15" width="10" height="9" rx="2" fill="' + CREAM + '" stroke="' + NAVY + '" stroke-width="2.2"/>' +
      '<path d="M35 19h5" stroke="#c9562a" stroke-width="2" stroke-linecap="round"/>'
    ),

    // ── Breakfast chain ───────────────────────────────────────
    "breakfast:1": svg(
      '<path d="M9 29q-3-9 7-11 4-8 13-5 10-3 12 5 8 4 5 11 1 8-8 8-8 5-15 0-11 4-14-8Z" fill="' + CREAM + '" stroke="' + NAVY + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<circle cx="23" cy="27" r="6.6" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="2.4"/>' +
      '<circle cx="21" cy="25" r="1.8" fill="' + CREAM + '" opacity=".85"/>'
    ),
    "breakfast:2": svg(
      '<path d="M11 17q0-6 6-6 2-4 7-4t7 4q6 0 6 6v18q0 4-4 4H15q-4 0-4-4Z" fill="#e3a95f" stroke="' + NAVY + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M15 18q0-3 3-3 2-4 6-4t6 4q3 0 3 3v15q0 2-2 2H17q-2 0-2-2Z" fill="' + CREAM + '" opacity=".75"/>' +
      '<rect x="19" y="21" width="10" height="9" rx="2" fill="#f2c14e" stroke="' + NAVY + '" stroke-width="2.2" transform="rotate(-8 24 25)"/>' +
      '<path d="M14 39h20" stroke="' + NAVY + '" stroke-width="2.2" stroke-linecap="round" opacity=".35"/>'
    ),
    "breakfast:3": svg(
      '<ellipse cx="24" cy="35" rx="15" ry="5" fill="#d9a25a" stroke="' + NAVY + '" stroke-width="2.4"/>' +
      '<ellipse cx="24" cy="30" rx="14" ry="4.6" fill="#e8b56b" stroke="' + NAVY + '" stroke-width="2.3"/>' +
      '<ellipse cx="24" cy="25" rx="13" ry="4.4" fill="#f0c47c" stroke="' + NAVY + '" stroke-width="2.3"/>' +
      '<path d="M12 25q6-6 24 0" fill="none"/>' +
      '<path d="M17 22q7-5 15 0t-2 6q-5 1-6-2" fill="#c9562a" stroke="' + NAVY + '" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<rect x="20" y="15" width="8" height="6" rx="1.6" fill="#f2c14e" stroke="' + NAVY + '" stroke-width="2"/>'
    ),
    "breakfast:4": svg(
      '<rect x="5" y="31" width="38" height="8" rx="4" fill="#2f7f8c" stroke="' + NAVY + '" stroke-width="2.5"/>' +
      '<ellipse cx="18" cy="28" rx="11" ry="4" fill="' + CREAM + '" stroke="' + NAVY + '" stroke-width="2.2"/>' +
      '<path d="M11 27q3-6 8-5t6 5Z" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M33 16h8l-1 12a4 4 0 0 1-4 3h-1a4 4 0 0 1-4-3Z" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.3" stroke-linejoin="round"/>' +
      '<path d="M41 20q5 1 4 5" fill="none" stroke="' + NAVY + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M34 9c-1.6 2 .8 3-.8 5M38 9c-1.6 2 .8 3-.8 5" fill="none" stroke="#4c5b6d" stroke-width="1.8" stroke-linecap="round"/>'
    ),
    "breakfast:5": svg(
      '<rect x="5" y="34" width="38" height="6" rx="3" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.5"/>' +
      '<path d="M10 34a14 14 0 0 1 28 0Z" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<circle cx="24" cy="17" r="3.4" fill="' + CREAM + '" stroke="' + NAVY + '" stroke-width="2.2"/>' +
      '<path d="M14 30q4-7 10-8" fill="none" stroke="' + CREAM + '" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>' +
      '<path d="M36 10l1.4 3 3 1.4-3 1.4L36 19l-1.4-3.2-3-1.4 3-1.4Z" fill="#c9562a"/>' +
      '<path d="M11 12l1 2.2 2.2 1-2.2 1L11 18.4l-1-2.2-2.2-1 2.2-1Z" fill="' + CREAM + '"/>'
    ),

    // ── Room chain ────────────────────────────────────────────
    "room:1": svg(
      '<path d="M8 17q0-5 5-5h22q5 0 5 5v14q0 5-5 5H13q-5 0-5-5Z" fill="' + CREAM + '" stroke="' + NAVY + '" stroke-width="2.5"/>' +
      '<path d="M12 16h24v16H12Z" fill="none" stroke="#2f7f8c" stroke-width="2" stroke-dasharray="4 4" opacity=".7"/>' +
      '<path d="M15 22h18M15 27h18" stroke="#c9562a" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>' +
      '<circle cx="24" cy="24.5" r="2.6" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="1.8"/>'
    ),
    "room:2": svg(
      '<rect x="8" y="32" width="32" height="9" rx="3" fill="#2f7f8c" stroke="' + NAVY + '" stroke-width="2.5"/>' +
      '<rect x="9.5" y="22" width="29" height="9" rx="3" fill="' + PAPER + '" stroke="' + NAVY + '" stroke-width="2.5"/>' +
      '<rect x="11" y="12" width="26" height="9" rx="3" fill="#7b4b8f" stroke="' + NAVY + '" stroke-width="2.5"/>' +
      '<path d="M15 15h18M14 26h20M14 36h20" stroke="' + CREAM + '" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M40 35l4 3M40 37l3 4" stroke="' + NAVY + '" stroke-width="2" stroke-linecap="round"/>'
    ),
    "room:3": svg(
      '<rect x="6" y="13" width="7" height="27" rx="2.4" fill="#7b4b8f" stroke="' + NAVY + '" stroke-width="2.5"/>' +
      '<rect x="11" y="25" width="31" height="12" rx="3" fill="' + CREAM + '" stroke="' + NAVY + '" stroke-width="2.5"/>' +
      '<rect x="14" y="20" width="12" height="8" rx="3" fill="' + PAPER + '" stroke="' + NAVY + '" stroke-width="2.3"/>' +
      '<rect x="25" y="25" width="17" height="12" rx="3" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.5"/>' +
      '<path d="M28 29h11M28 33h11" stroke="' + CREAM + '" stroke-width="2" stroke-linecap="round" opacity=".85"/>' +
      '<path d="M11 37v5M42 37v5" stroke="' + NAVY + '" stroke-width="3" stroke-linecap="round"/>'
    ),
    "room:4": svg(
      '<path d="M14 9h20l6 15H8Z" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M13 17h22" stroke="' + CREAM + '" stroke-width="2" stroke-linecap="round" opacity=".8"/>' +
      '<rect x="21" y="24" width="6" height="12" fill="#2f7f8c" stroke="' + NAVY + '" stroke-width="2.3"/>' +
      '<rect x="14" y="36" width="20" height="5" rx="2.4" fill="#2f7f8c" stroke="' + NAVY + '" stroke-width="2.3"/>' +
      '<path d="M41 27v7" stroke="' + NAVY + '" stroke-width="2" stroke-linecap="round"/><circle cx="41" cy="36" r="2" fill="#e8a52c"/>' +
      '<path d="M7 14l-3-3M41 14l3-3" stroke="#e8a52c" stroke-width="2.2" stroke-linecap="round"/>'
    ),
    "room:5": svg(
      '<path d="M6 12q9-6 18 0t18 0v8q-9 6-18 0t-18 0Z" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M6 17h36" stroke="' + CREAM + '" stroke-width="2" stroke-dasharray="3 4" opacity=".8"/>' +
      '<rect x="9" y="20" width="4" height="21" rx="1.8" fill="#7b4b8f" stroke="' + NAVY + '" stroke-width="2.3"/>' +
      '<rect x="35" y="20" width="4" height="21" rx="1.8" fill="#7b4b8f" stroke="' + NAVY + '" stroke-width="2.3"/>' +
      '<rect x="12" y="28" width="24" height="10" rx="3" fill="' + CREAM + '" stroke="' + NAVY + '" stroke-width="2.5"/>' +
      '<rect x="14" y="24" width="10" height="7" rx="2.6" fill="' + PAPER + '" stroke="' + NAVY + '" stroke-width="2.2"/>' +
      '<rect x="23" y="28" width="13" height="10" rx="3" fill="#2f7f8c" stroke="' + NAVY + '" stroke-width="2.4"/>' +
      '<path d="M24 11c1.6 3.4 5.4 4.2 7.4 1.6" fill="none" stroke="' + CREAM + '" stroke-width="2" stroke-linecap="round"/>'
    ),

    // ── Garden chain ──────────────────────────────────────────
    "garden:1": svg(
      '<rect x="14" y="7" width="20" height="34" rx="3" fill="' + PAPER + '" stroke="' + NAVY + '" stroke-width="2.5"/>' +
      '<path d="M14 10q0-3 3-3h14q3 0 3 3v6H14Z" fill="#2f7f8c" stroke="' + NAVY + '" stroke-width="2.3"/>' +
      '<circle cx="24" cy="25" r="6.5" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.2"/>' +
      '<circle cx="24" cy="25" r="2.4" fill="#e8a52c"/>' +
      '<path d="M24 18.5V31" stroke="' + NAVY + '" stroke-width="1.6" opacity=".5"/>' +
      '<path d="M19 36h10" stroke="#7d9a55" stroke-width="3" stroke-linecap="round"/>'
    ),
    "garden:2": svg(
      '<ellipse cx="24" cy="40" rx="16" ry="4.4" fill="#8a6a4a" stroke="' + NAVY + '" stroke-width="2.3"/>' +
      '<path d="M24 38V20" stroke="#5e7d44" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M24 26q-11-1-11-10 10-1 11 8Z" fill="#8fb069" stroke="' + NAVY + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M24 21q10-2 11-11-10 0-11 9Z" fill="#7d9a55" stroke="' + NAVY + '" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M16 22q3 2 6 3M32 16q-3 2-6 3" stroke="' + NAVY + '" stroke-width="1.6" opacity=".45" fill="none"/>'
    ),
    "garden:3": svg(
      '<path d="M11 23h26l-3.5 15a3 3 0 0 1-3 2.4H17.5a3 3 0 0 1-3-2.4Z" fill="#c9562a" stroke="' + NAVY + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="9" y="19" width="30" height="5.5" rx="2.4" fill="#d9552f" stroke="' + NAVY + '" stroke-width="2.4"/>' +
      '<path d="M24 19V10" stroke="#5e7d44" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M24 15q-8 0-9-6 8-1 9 5Z" fill="#8fb069" stroke="' + NAVY + '" stroke-width="2.2"/>' +
      '<path d="M24 13q8-1 8-7-8 0-8 6Z" fill="#7d9a55" stroke="' + NAVY + '" stroke-width="2.2"/>' +
      '<circle cx="24" cy="9" r="4.6" fill="#e8a52c" stroke="' + NAVY + '" stroke-width="2.2"/>'
    ),
    "garden:4": svg(
      '<path d="M24 42V31" stroke="#8a6a4a" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M10 32a10 10 0 0 1 9-13 11 11 0 0 1 20 1 9 9 0 0 1 2 12Z" fill="#7d9a55" stroke="' + NAVY + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<circle cx="16" cy="27" r="3.6" fill="#d9552f" stroke="' + NAVY + '" stroke-width="1.8"/>' +
      '<circle cx="25" cy="22" r="3.8" fill="#f2c14e" stroke="' + NAVY + '" stroke-width="1.8"/>' +
      '<circle cx="33" cy="28" r="3.4" fill="#d9552f" stroke="' + NAVY + '" stroke-width="1.8"/>' +
      '<circle cx="24" cy="30" r="2.6" fill="' + CREAM + '" stroke="' + NAVY + '" stroke-width="1.6"/>' +
      '<path d="M19 39h10" stroke="#8a6a4a" stroke-width="3" stroke-linecap="round"/>'
    ),
    "garden:5": svg(
      '<path d="M8 43V21a16 16 0 0 1 32 0v22h-6V21a10 10 0 0 0-20 0v22Z" fill="#e3a95f" stroke="' + NAVY + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M12 32q5-5 10-1M26 30q5-5 10-1M11 40q6-5 12 0M25 39q5-4 11 0" fill="none" stroke="#5e7d44" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="15" cy="19" r="3.4" fill="#c9562a" stroke="' + NAVY + '" stroke-width="1.8"/>' +
      '<circle cx="24" cy="9" r="3.6" fill="#f2c14e" stroke="' + NAVY + '" stroke-width="1.8"/>' +
      '<circle cx="33" cy="19" r="3.4" fill="#8fb069" stroke="' + NAVY + '" stroke-width="1.8"/>' +
      '<circle cx="13" cy="28" r="2.6" fill="' + CREAM + '" stroke="' + NAVY + '" stroke-width="1.6"/>' +
      '<circle cx="35" cy="27" r="2.6" fill="#c9562a" stroke="' + NAVY + '" stroke-width="1.6"/>'
    )
  };

  const CHAINS = {
    tea: {
      id: "tea", name: "Tea", genName: "Tea Kettle", genColor: "#c9562a",
      startOwned: true, cost: 0, levelReq: 1, maxCharges: 3, rechargeMs: 10000,
      items: ["Teacup", "Teapot", "Kettle", "Samovar", "Tea Cart"]
    },
    breakfast: {
      id: "breakfast", name: "Breakfast", genName: "Stove", genColor: "#e8a52c",
      startOwned: false, cost: 50, levelReq: 1, maxCharges: 3, rechargeMs: 12000,
      items: ["Fried Egg", "Toast", "Pancakes", "Breakfast Tray", "Grand Breakfast"]
    },
    room: {
      id: "room", name: "Room", genName: "Linen Basket", genColor: "#7b4b8f",
      startOwned: false, cost: 110, levelReq: 2, maxCharges: 3, rechargeMs: 15000,
      items: ["Pillow", "Folded Blanket", "Bed", "Bedside Lamp", "Cozy Bed"]
    },
    garden: {
      id: "garden", name: "Garden", genName: "Garden Crate", genColor: "#5e7d44",
      startOwned: false, cost: 200, levelReq: 3, maxCharges: 2, rechargeMs: 20000,
      items: ["Seed Packet", "Sprout", "Potted Rose", "Rose Bush", "Garden Arch"]
    }
  };

  const CHAIN_ORDER = ["tea", "breakfast", "room", "garden"];
  const LEVEL_VALUE = [2, 5, 12, 28, 60];

  // Inn rooms to repair, in order. Each one adds a visible piece to the inn scene.
  const ROOMS = [
    {
      id: "porch", name: "Front Porch", cost: 40, levelReq: 1,
      blurb: "A warm welcome and a welcome mat.",
      bonus: "+1 max charge for every generator."
    },
    {
      id: "nook", name: "Breakfast Nook", cost: 90, levelReq: 2,
      blurb: "Sunny windows and a laid table.",
      bonus: "+10% coins from orders."
    },
    {
      id: "lounge", name: "Tea Lounge", cost: 160, levelReq: 2,
      blurb: "Shelves of cups and a soft armchair.",
      bonus: "Generators recharge 15% faster."
    },
    {
      id: "guest", name: "Guest Room", cost: 260, levelReq: 3,
      blurb: "Fresh sheets and a bedside lamp.",
      bonus: "+1 max charge for every generator."
    },
    {
      id: "garden", name: "Garden Terrace", cost: 420, levelReq: 4,
      blurb: "Roses, an arch and a bench in bloom.",
      bonus: "+15% coins from orders."
    }
  ];

  function itemKey(chain, level) { return chain + ":" + level; }
  function itemName(chain, level) {
    const c = CHAINS[chain];
    return c && c.items[level - 1] ? c.items[level - 1] : "";
  }
  function itemArt(chain, level) {
    return ART[itemKey(chain, level)] || "";
  }
  function itemValue(chain, level) { return LEVEL_VALUE[level - 1] || 2; }

  // Inn level from total experience. Steady, gentle steps.
  function xpForLevel(level) { return 30 + (level - 1) * 35; }
  function levelFromXp(xp) {
    let level = 1, left = xp;
    while (level < 30 && left >= xpForLevel(level)) {
      left -= xpForLevel(level);
      level += 1;
    }
    return { level: level, into: left, need: xpForLevel(level) };
  }

  // Original customer faces.
  const CUSTOMERS = [
    { name: "Mia", skin: "#f2c9a0", hair: "#7b4b8f", hat: "#f2c14e" },
    { name: "Tom", skin: "#e0a878", hair: "#172b45", hat: "#2f7f8c" },
    { name: "Ana", skin: "#c98f63", hair: "#c9562a", hat: "#fffaf0" },
    { name: "Ben", skin: "#f6d3b3", hair: "#8a6a4a", hat: "#c9562a" },
    { name: "Sue", skin: "#d9a67a", hair: "#e8a52c", hat: "#7b4b8f" }
  ];

  window.MergeInnData = {
    CHAINS: CHAINS, CHAIN_ORDER: CHAIN_ORDER, LEVEL_VALUE: LEVEL_VALUE,
    ROOMS: ROOMS, CUSTOMERS: CUSTOMERS, ART: ART,
    itemKey: itemKey, itemName: itemName, itemArt: itemArt, itemValue: itemValue,
    xpForLevel: xpForLevel, levelFromXp: levelFromXp
  };
})();
