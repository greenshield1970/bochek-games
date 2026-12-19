/* Daily Nonogram picture bank: original Lake Country pixel pictures.
   Each picture is rows of text: "." is an empty cell, any other letter is a filled cell with that colour.
   The fill pattern (empty or not) makes the puzzle clues. Every picture in this file was checked with a
   solver to have exactly one solution.
   Packs: First Cast (Easy 5x5), Shoreline (Easy 10x10), Dockside (Medium 10x10), Deep Water (Medium 15x15).
   Daily: Monday to Saturday take turns through DAILY.ten, Sunday takes turns through DAILY.fifteen. */
(function (global) {
  "use strict";

  var PALETTE = {
    k: "#1d3557", // ink navy
    b: "#2f6f9e", // lake blue
    t: "#2f7a6a", // teal
    l: "#7fc4bc", // light teal
    w: "#fbf3df", // cream white
    y: "#f2b632", // gold
    o: "#e07a3f", // orange
    r: "#c95a3d", // coral red
    g: "#3d7a4a", // pine green
    d: "#24513a", // deep green
    n: "#8a5a34", // wood brown
    s: "#c99a5b", // sand
    p: "#7b3f8f"  // plum
  };

  var PACKS = [
    { id: "first-cast", name: "First Cast", level: "Easy", size: 5, blurb: "Five by five pictures to warm up." },
    { id: "shoreline", name: "Shoreline", level: "Easy", size: 10, blurb: "Ten by ten lake favourites." },
    { id: "dockside", name: "Dockside", level: "Medium", size: 10, blurb: "Ten by ten pictures with more detail." },
    { id: "deep-water", name: "Deep Water", level: "Medium", size: 15, blurb: "Fifteen by fifteen big pictures." }
  ];

  var PICTURES = [
    // ── First Cast: Easy 5x5 ───────────────────────────────────────────
    {
      id: "minnow", name: "Minnow", pack: "first-cast",
      rows: [
        "..yy.",
        ".yyyy",
        "yykyy",
        ".yyyy",
        ".y.y."
      ]
    },
    {
      id: "little-pine", name: "Little Pine", pack: "first-cast",
      rows: [
        "..g..",
        ".ggg.",
        ".ggg.",
        "ggggg",
        "..n.."
      ]
    },
    {
      id: "buoy", name: "Buoy", pack: "first-cast",
      rows: [
        "..r..",
        ".rrr.",
        "rrwrr",
        ".rrr.",
        "..r.."
      ]
    },
    {
      id: "anchor", name: "Anchor", pack: "first-cast",
      rows: [
        "..k..",
        "kkkkk",
        "..k..",
        "k.k.k",
        ".kkk."
      ]
    },
    {
      id: "duck", name: "Duck", pack: "first-cast",
      rows: [
        "..kk.",
        "..kkk",
        ".kkkk",
        "kkkk.",
        ".kk.."
      ]
    },
    {
      id: "moon", name: "Moon", pack: "first-cast",
      rows: [
        ".www.",
        "ww...",
        "ww...",
        "ww...",
        ".www."
      ]
    },
    {
      id: "tent", name: "Tent", pack: "first-cast",
      rows: [
        "..o..",
        "..o..",
        ".ooo.",
        ".ooo.",
        "ooooo"
      ]
    },
    {
      id: "rowboat", name: "Rowboat", pack: "first-cast",
      rows: [
        "..s..",
        "..s..",
        "sssss",
        "syyys",
        ".sss."
      ]
    },

    // ── Shoreline: Easy 10x10 ──────────────────────────────────────────
    {
      id: "loon", name: "Loon", pack: "shoreline",
      rows: [
        "..........",
        "...kkkk...",
        "..kkkkkk..",
        "..kkrkkk..",
        "..kkkkkk..",
        "...kwwk...",
        "..kkkkkk..",
        ".kkbbbbkk.",
        "kkbbbbbbkk",
        "wwwwwwwwww"
      ]
    },
    {
      id: "fish", name: "Fish", pack: "shoreline",
      rows: [
        "..........",
        "....yyyy..",
        "..yyyyyyy.",
        ".yyyyyyyky",
        ".yyyyyyyyy",
        "..yyyyyyyy",
        "....yyyy.y",
        "..........",
        "..........",
        ".........."
      ]
    },
    {
      id: "pine", name: "Pine", pack: "shoreline",
      rows: [
        "....gg....",
        "....gg....",
        "...gggg...",
        "...gggg...",
        "..gggggg..",
        "..gggggg..",
        ".gggggggg.",
        "gggggggggg",
        "....nn....",
        "....nn...."
      ]
    },
    {
      id: "dock", name: "Dock", pack: "shoreline",
      rows: [
        "k........k",
        "kk......kk",
        "k........k",
        "k........k",
        "k........k",
        "k........k",
        "nnnnnnnnnn",
        "nnnnnnnnnn",
        "nwnwnwnwnw",
        "wwwwwwwwww"
      ]
    },
    {
      id: "sailboat", name: "Sailboat", pack: "shoreline",
      rows: [
        "....k.....",
        "....kk....",
        "....kk....",
        "....kk....",
        "....kk....",
        "...wkww...",
        "..wwwwww..",
        ".wwwwwwww.",
        "wwwwwwwwww",
        "tttttttttt"
      ]
    },
    {
      id: "fish-shack", name: "Fish Shack", pack: "shoreline",
      rows: [
        "...rrrr...",
        "..rrrrrr..",
        ".rrrrrrrr.",
        ".nnnnnnnn.",
        ".nwwnnwwn.",
        ".nwwnnwwn.",
        ".nnnnnnnn.",
        ".nnnddnnn.",
        ".snnnnnns.",
        ".ssssssss."
      ]
    },
    {
      id: "lighthouse", name: "Lighthouse", pack: "shoreline",
      rows: [
        "....yy....",
        "...wwww...",
        "....ww....",
        "...rrrr...",
        "...wwww...",
        "...rrrr...",
        "...wwww...",
        "..rrrrrr..",
        ".wwwwwwww.",
        "kkkkkkkkkk"
      ]
    },
    {
      id: "campfire", name: "Campfire", pack: "shoreline",
      rows: [
        "..........",
        ".....o....",
        "....oo....",
        "...ooy....",
        "..ooyyo...",
        "..oyyyyo..",
        ".oyywyyo..",
        "..oyyyyo..",
        ".kkkkkkkk.",
        "kkkkkkkkkk"
      ]
    },

    // ── Dockside: Medium 10x10 ─────────────────────────────────────────
    {
      id: "canoe", name: "Canoe", pack: "dockside",
      rows: [
        "..........",
        "..........",
        "....s.....",
        "...sss....",
        "....s.....",
        ".rrrrrrrr.",
        "rrrrrrrrrr",
        "nrrrrrrrrn",
        ".nrrrrrrn.",
        "..nnnnnn.."
      ]
    },
    {
      id: "tugboat", name: "Tugboat", pack: "dockside",
      rows: [
        "....kk....",
        "...kkkk...",
        "...kwwk...",
        "...kkkk...",
        "..rrrrrr..",
        "..rrwwrr..",
        "rrrrrrrrrr",
        "rrrrrrrrrr",
        ".kkkkkkkk.",
        "kkkkkkkkkk"
      ]
    },
    {
      id: "heron", name: "Heron", pack: "dockside",
      rows: [
        ".....kk...",
        ".....kkkk.",
        ".....kk...",
        "....kk....",
        "....kk....",
        "...kkk....",
        "..kkkkk...",
        "..kkkkkk..",
        ".wwwwwwww.",
        "wwwwwwwwww"
      ]
    },
    {
      id: "beaver", name: "Beaver", pack: "dockside",
      rows: [
        "..........",
        "..........",
        "...nnnn...",
        "..nnnnnn..",
        "..nknknn..",
        "..nnnnnn..",
        ".nnnnnnnn.",
        "nnnnnnnnnn",
        "nnnn...nnn",
        "nnn.....nn"
      ]
    },
    {
      id: "life-ring", name: "Life Ring", pack: "dockside",
      rows: [
        "...rrrr...",
        "..rrwwrr..",
        ".rrwwwwrr.",
        ".rww..wwr.",
        "rww....wwr",
        "rww....wwr",
        ".rww..wwr.",
        ".rrwwwwrr.",
        "..rrwwrr..",
        "...rrrr..."
      ]
    },
    {
      id: "big-anchor", name: "Big Anchor", pack: "dockside",
      rows: [
        "....kk....",
        "...k..k...",
        "...k..k...",
        ".kkkkkkkk.",
        "....kk....",
        "....kk....",
        "kk..kk..kk",
        "kk..kk..kk",
        ".kkkkkkkk.",
        "..kk..kk.."
      ]
    },
    {
      id: "bait-bucket", name: "Bait Bucket", pack: "dockside",
      rows: [
        "...kkkk...",
        "..k....k..",
        "..k....k..",
        ".kkkkkkkk.",
        ".wwwwwwww.",
        ".wwrrrrww.",
        ".wwwwwwww.",
        ".wrrrrrrw.",
        "..wwwwww..",
        "..kkkkkk.."
      ]
    },
    {
      id: "muskie", name: "Muskie", pack: "dockside",
      rows: [
        "..........",
        "...oooo.oo",
        "..oooooooo",
        ".oooooooo.",
        ".okooooooo",
        ".ooooooooo",
        "..ooooooo.",
        "...oooo.oo",
        "..........",
        ".........."
      ]
    },

    // ── Daily-only 10x10 pictures ──────────────────────────────────────
    {
      id: "dragonfly", name: "Dragonfly", pack: "",
      rows: [
        "....kk....",
        "....kk....",
        "l...kk...l",
        "ll..kk..ll",
        "lll.kk.lll",
        "....kk....",
        "....kk....",
        "....kk....",
        "....ll....",
        "....ll...."
      ]
    },
    {
      id: "turtle", name: "Turtle", pack: "",
      rows: [
        ".......kk.",
        "..gggg.kk.",
        ".ggggggkk.",
        "ggggggggg.",
        "ggdggdggg.",
        "ggggggggg.",
        "ggdggdggg.",
        ".ggggggg..",
        "..g.gg.g..",
        ".........."
      ]
    },
    {
      id: "frog", name: "Frog", pack: "",
      rows: [
        "..gg..gg..",
        ".gggggggg.",
        ".gggggggg.",
        ".gkggggkg.",
        ".gggggggg.",
        "..gggggg..",
        ".gggggggg.",
        ".gg....gg.",
        ".gg....gg.",
        ".........."
      ]
    },
    {
      id: "cattail", name: "Cattail", pack: "",
      rows: [
        ".....n....",
        ".....n....",
        "....nnn...",
        "....nnn...",
        ".....n....",
        ".....n....",
        "...s.n.s..",
        "...s.n.s..",
        "...snsns..",
        "...snsns.."
      ]
    },

    // ── Deep Water: Medium 15x15 ───────────────────────────────────────
    {
      id: "big-lighthouse", name: "Big Lighthouse", pack: "deep-water",
      rows: [
        ".......yy......",
        "......wwww.....",
        "......rrrr.....",
        "......wwww.....",
        ".....wwwwww....",
        ".....rrrrrr....",
        ".....wwwwww....",
        "....rrrrrrrr...",
        "....wwwwwwww...",
        "....rrrrrrrr...",
        "...wwwwwwwwww..",
        "...rrrrrrrrrr..",
        "..wwwwwwwwwwww.",
        ".kkkkkkkkkkkkk.",
        "kkkkkkkkkkkkkkk"
      ]
    },
    {
      id: "big-fish-shack", name: "Big Fish Shack", pack: "deep-water",
      rows: [
        "......nn.......",
        ".....rrrrrr....",
        "...rrrrrrrrrr..",
        ".rrrrrrrrrrrrr.",
        "nnnnnnnnnnnnnnn",
        "nwwwnnnnnnnwwwn",
        "nwkwnnnnnnnwkwn",
        "nwwwnnnnnnnwwwn",
        "nnnnnnnnnnnnnnn",
        "nnnnnnndddnnnnn",
        "nnnnnnndkdnnnnn",
        "nnnnnnndddnnnnn",
        "snnnnnndddnnnnn",
        "sssssssssssssss",
        "ttttttttttttttt"
      ]
    },
    {
      id: "big-loon", name: "Big Loon", pack: "deep-water",
      rows: [
        ".....kkkk......",
        "....kkkkkk.....",
        "....kkrkkk.....",
        "....kkkkkk.....",
        ".....kwwk......",
        "....kkkkkk.....",
        "...kkkkkkkk....",
        "..kkkbbbbkkk...",
        ".kkkbbbbbbkkk..",
        "kkkbbbbbbbbkkk.",
        "kkbbbbbbbbbbkkk",
        "lllllllllllllll",
        "ttttttttttttttt",
        "ltltltltltltltl",
        "ttttttttttttttt"
      ]
    },
    {
      id: "big-canoe", name: "Big Canoe", pack: "deep-water",
      rows: [
        "...............",
        "...............",
        "...............",
        ".r...........r.",
        ".r...........r.",
        "..r.........r..",
        "..rrrrrrrrrrr..",
        "..rrrrrrrrrrr..",
        "...rrrrrrrrr...",
        "....rrrrrrr....",
        ".....nnnnn.....",
        "lllllllllllllll",
        "ttttttttttttttt",
        "lllllllllllllll",
        "ttttttttttttttt"
      ]
    },
    {
      id: "big-pine", name: "Big Pine", pack: "deep-water",
      rows: [
        ".......g.......",
        "......ggg......",
        "......ggg......",
        ".....ggggg.....",
        "....ggggggg....",
        "....ggggggg....",
        "...ggggggggg...",
        "..ggggggggggg..",
        "..ggggggggggg..",
        ".ggggggggggggg.",
        ".ggggggggggggg.",
        "ggggggggggggggg",
        ".......n.......",
        "......nnn......",
        "......nnn......"
      ]
    },
    {
      id: "big-sailboat", name: "Big Sailboat", pack: "deep-water",
      rows: [
        ".......k.......",
        ".......kww.....",
        ".......kwww....",
        ".......kwwww...",
        ".......kwwwww..",
        "....r..kwwwwww.",
        "...rr..kwwwwwww",
        "..rrr..kwwwwwww",
        ".rrrr..kwwwwwww",
        "kkkkkkkkkkkkkkk",
        "rrrrrrrrrrrrrrr",
        ".rrrrrrrrrrrrr.",
        "..rrrrrrrrrrr..",
        "lllllllllllllll",
        "ttttttttttttttt"
      ]
    },
    {
      id: "big-barn", name: "Barn", pack: "deep-water",
      rows: [
        "......rrrr.....",
        ".....rrrrrr....",
        "....rrrrrrrr...",
        "...rrrrrrrrrr..",
        "..rrrrrrrrrrrr.",
        "rrrrrrrrrrrrrrr",
        "nnnnnnwwwnnnnnn",
        "nnnnnnwwwnnnnnn",
        "nnnnnwdddwnnnnn",
        "nnnnndwdwdnnnnn",
        "nnnnnddwddnnnnn",
        "nnnnndwdwdnnnnn",
        "nnnnnwdddwnnnnn",
        "ggggggggggggggg",
        "ggggggggggggggg"
      ]
    },
    {
      id: "big-dock", name: "Big Dock", pack: "deep-water",
      rows: [
        "k.............k",
        "kk...........kk",
        "k.............k",
        "k.............k",
        "k.............k",
        "k.............k",
        "k.............k",
        "kkk.........kkk",
        "nnnnnnnnnnnnnnn",
        "nknknknknknknkn",
        "nnnnnnnnnnnnnnn",
        "nknknknknknknkn",
        "nnnnnnnnnnnnnnn",
        "lllllllllllllll",
        "ttttttttttttttt"
      ]
    }
  ];

  // Daily pools. Monday to Saturday use a 10x10 picture; Sunday uses a 15x15 picture.
  var DAILY = {
    ten: [
      "loon", "fish", "pine", "dock", "sailboat", "fish-shack", "lighthouse", "campfire",
      "dragonfly", "turtle", "frog", "cattail"
    ],
    fifteen: [
      "big-lighthouse", "big-fish-shack", "big-loon", "big-canoe",
      "big-pine", "big-sailboat", "big-barn", "big-dock"
    ]
  };

  var data = { PALETTE: PALETTE, PACKS: PACKS, PICTURES: PICTURES, DAILY: DAILY };
  if (typeof module === "object" && module.exports) module.exports = data;
  else global.NonogramPuzzles = data;
})(typeof window !== "undefined" ? window : globalThis);
