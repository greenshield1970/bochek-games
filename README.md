# Bochek Games

The games menu for [games.bochek.com](https://games.bochek.com). It is plain HTML, CSS, and a little JavaScript. There is no build step and no backend. Upload the files to the website folder as they are.

## Files

- `index.html` — the page, the game list at the top of the `<script>`, and the card code.
- `menu-art.js`, `menu-art-2.js`, `menu-art-wordle.js`, `menu-art-connections.js`, `menu-art-strands.js`, `menu-art-mini.js`, `menu-art-tiny-tower.js`, `menu-art-lake-fishing.js`, `menu-art-2048.js`, `menu-art-mahjong.js`, `menu-art-match-three.js`, `menu-art-klondike.js`, `menu-art-sudoku.js`, `menu-art-minesweeper.js`, `menu-art-nonogram.js`, `menu-art-spelling-bee.js`, `menu-art-bus-station-jam.js`, `menu-art-laundry-rush.js` — the original SVG icons and card artwork. `index.html` loads them before the menu script. `menu-art-wordle.js` adds the Daily Wordle card symbol to the sprite, `menu-art-connections.js` adds the Daily Connections card symbol, `menu-art-strands.js` adds the Daily Strands card symbol, `menu-art-mini.js` adds the Daily Mini Crossword card symbol, `menu-art-tiny-tower.js` adds the Tiny Tower card symbol, `menu-art-lake-fishing.js` adds the Idle Lake Fishing card symbol, `menu-art-2048.js` adds the 2048 card symbol, `menu-art-mahjong.js` adds the Mahjong card symbol, `menu-art-match-three.js` adds the Match Three card symbol, `menu-art-klondike.js` adds the Klondike card symbol, `menu-art-sudoku.js` adds the Daily Sudoku card symbol, `menu-art-minesweeper.js` adds the Daily Minesweeper card symbol, `menu-art-nonogram.js` adds the Daily Nonogram card symbol, `menu-art-spelling-bee.js` adds the Daily Spelling Bee card symbol, `menu-art-bus-station-jam.js` adds the Bus Station Jam card symbol, and `menu-art-laundry-rush.js` adds the Laundry Rush card symbol.
- `styles.css` — colors, type, card layout, and phone rules.
- `favicon.svg` — the small crown icon in the browser tab.
- `manifest.webmanifest` — the home screen app info for the menu (name, start page, colors, icons).
- `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` — the menu home screen icons.
- `sw.js` — the menu service worker. It caches the menu files so the menu opens offline, and it stays out of game folders.
- `town/` — Lake Country, the idle town builder. It has its own `index.html`, `styles.css`, `game.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `loop-master/` — Loop Master, the conveyor box sort puzzle. It has its own `index.html`, `styles.css`, `game.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `merge-inn/` — Merge Inn, the cozy merge puzzle. It has its own `index.html`, `styles.css`, `items.js`, `game.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `swarm-battle/` — Swarm Battle, the quick tower rush game. It has its own `index.html`, `styles.css`, `game.js`, `game-draw.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `block-puzzle/` — Block Puzzle, the tile clear puzzle. It has its own `index.html`, `styles.css`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `wordle/` — Daily Wordle, the daily 5-letter word puzzle. It has its own `index.html`, `styles.css`, `words-answers.js`, `words-guesses-a.js`, `words-guesses-b.js`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `connections/` — Daily Connections, the daily word grouping puzzle. It has its own `index.html`, `styles.css`, `puzzles-a.js`, `puzzles-b.js`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `strands/` — Daily Strands, the daily hidden word grid puzzle. It has its own `index.html`, `styles.css`, `words-a.js`, `words-b.js`, `puzzles-a.js`, `puzzles-b.js`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `mini/` — Daily Mini Crossword, the daily 5 by 5 crossword. It has its own `index.html`, `styles.css`, `puzzles.js`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `tiny-tower/` — Tiny Tower, the cozy idle tower builder. It has its own `index.html`, `styles.css`, `game.js`, `art.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `idle-lake-fishing/` — Idle Lake Fishing, the cozy idle lake fishing game. It has its own `index.html`, `styles.css`, `game.js`, `art.js`, `art-2.js`, `game-ui.js`, `game-ui-sheets.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `2048/` — 2048, the number slide-and-merge puzzle. It has its own `index.html`, `styles.css`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `mahjong/` — Mahjong solitaire, the tile-matching puzzle on the turtle layout. It has its own `index.html`, `styles.css`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `match-three/` — Match Three, the swap-and-match puzzle with small level goals. It has its own `index.html`, `styles.css`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `klondike/` — Klondike solitaire, the classic card game. It has its own `index.html`, `styles.css`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `sudoku/` — Daily Sudoku, the daily 9 by 9 number puzzle. It has its own `index.html`, `styles.css`, `puzzles.js`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `minesweeper/` — Daily Minesweeper, the daily minefield puzzle. It has its own `index.html`, `styles.css`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `nonogram/` — Daily Nonogram, the daily picture logic puzzle. It has its own `index.html`, `styles.css`, `puzzles.js`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `spelling-bee/` — Daily Spelling Bee, the daily seven-letter word game. It has its own `index.html`, `styles.css`, `words.js`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `bus-station-jam/` — Bus Station Jam, the bus routing puzzle. It has its own `index.html`, `styles.css`, `levels.js`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `laundry-rush/` — Laundry Rush, the idle laundry shop game. It has its own `index.html`, `styles.css`, `game.js`, `game-ui.js`, `favicon.svg`, `manifest.webmanifest`, `sw.js`, and home screen icons.
- `README.md` — this guide.

## Add a new game

1. Open `index.html`.
2. Find `const games = [` near the top of the `<script>` at the bottom of the file.
3. Add one entry to the list. Remember the comma after the entry above it.

```js
const games = [
  {
    name: "ChessStrategia",
    description: "A chess variant game where pieces evolve and kings multiply.",
    url: "https://chessstrategia.bochek.com/",
    icon: "crown",
    genres: ["strategy", "board"]
  },
  {
    name: "Lake Country",
    description: "A cozy idle town builder by the lake. Tap, upgrade the town, hire managers, and collect coins with no limit.",
    url: "town/",
    icon: "lake",
    genres: ["idle", "building"]
  },
  {
    name: "Loop Master",
    description: "A fast conveyor puzzle. Tap the matching stack as boxes loop along the belt, fill orders and keep the line moving.",
    url: "loop-master/",
    icon: "loop",
    genres: ["puzzle"],
    badge: "New"
  },
  {
    name: "Merge Inn",
    description: "A cozy merge puzzle. Drag matching items together, fill guest orders, earn coins and repair the inn.",
    url: "merge-inn/",
    icon: "merge",
    genres: ["puzzle", "idle", "building"]
  },
  {
    name: "Swarm Battle",
    description: "A quick tower rush. Drag from your tower to send a swarm, grab towers and take the rival home.",
    url: "swarm-battle/",
    icon: "swarm",
    genres: ["strategy"]
  },
  {
    name: "Block Puzzle",
    description: "A quick tile puzzle. Drag shaped blocks onto the 8 by 8 grid, fill rows and columns, and clear them for points.",
    url: "block-puzzle/",
    icon: "block",
    genres: ["puzzle"]
  },
  {
    name: "Daily Wordle",
    description: "A free daily word puzzle. Guess the 5-letter word in 6 tries and share your squares.",
    url: "wordle/",
    icon: "wordle",
    genres: ["word"]
  },
  {
    name: "Connections",
    description: "A free daily word grouping puzzle. Sort 16 words into 4 hidden sets of 4 and share your colored squares.",
    url: "connections/",
    icon: "connections",
    genres: ["word"]
  },
  {
    name: "Strands",
    description: "A free daily word search on a grid of letters. Trace the hidden theme words and the gold Spangram.",
    url: "strands/",
    icon: "strands",
    genres: ["word"]
  },
  {
    name: "Mini Crossword",
    description: "A free daily mini crossword. Fill a 5 by 5 grid from Across and Down clues, check or reveal letters, and share your time.",
    url: "mini/",
    icon: "mini",
    genres: ["word"]
  },
  {
    name: "Tiny Tower",
    description: "A cozy idle tower builder. Stack town shops floor by floor, restock them with the lift, hire odd residents and collect coins while you are away.",
    url: "tiny-tower/",
    icon: "tower",
    genres: ["idle", "building"]
  },
  {
    name: "Idle Lake Fishing",
    description: "A cozy idle fishing game on a Lake Country lake. Fish from the dock and boat, upgrade your gear, hire helpers, unlock hotspots and collect your catch while away.",
    url: "idle-lake-fishing/",
    icon: "fishing",
    genres: ["idle"]
  },
  {
    name: "2048",
    description: "A quick number slide and merge puzzle. Swipe or use the arrow keys, join two equal tiles into one, and chase a high score.",
    url: "2048/",
    icon: "2048",
    genres: ["puzzle"]
  },
  {
    name: "Mahjong",
    description: "A classic tile-matching solitaire on the turtle layout. Tap a free tile, then its matching twin, and clear all 144 tiles. Hints, shuffle and undo included.",
    url: "mahjong/",
    icon: "mahjong",
    genres: ["board"]
  },
  {
    name: "Match Three",
    description: "A swap-and-match puzzle. Swap two neighbours to line up three or more chunky tiles, reach small level goals in a limited number of moves, and earn stars.",
    url: "match-three/",
    icon: "match-three",
    genres: ["puzzle"]
  },
  {
    name: "Your New Game",
    description: "One short line about the game.",
    url: "https://yourgame.bochek.com/",
    icon: "spark",
    genres: ["puzzle"]
  }
];
```


- `name` becomes the card title and the "Play ..." button text.
- `description` is the one short line under the title. Keep it to one sentence.
- `url` is a full `https://` link for another site, or a relative path like `"town/"` for a game in a folder on this site.
- `icon` is optional. Use `"crown"`, `"lake"`, `"loop"`, `"merge"`, `"swarm"`, `"block"`, `"wordle"`, `"connections"`, `"strands"`, `"mini"`, `"tower"`, `"fishing"`, `"2048"`, `"mahjong"`, `"match-three"`, `"klondike"`, `"sudoku"`, `"minesweeper"`, `"nonogram"`, `"spelling-bee"`, `"bus-station-jam"`, `"laundry-rush"` or `"spark"`. If you leave it out, the card uses `"spark"`.
- `badge` is optional. It replaces the small "Ready to play" line on the card, for example `badge: "New"`.
- `genres` is a list of one or more genre ids from the genre list below. A game shows under every genre in its list. If you leave `genres` out, the game only shows under "All".

Save the file and reload the page. The new card appears and the game count updates. On wide screens, one game shows a wide feature card and two or more games show a two-column grid. On phones, cards stack in one column.

## Genres and the filter chips

The genre list lives in `index.html`, in the `const genres = [` block just below the `games` list. It sets the chip labels and their order. The current list is:

| Chip | id | Planned games |
| --- | --- | --- |
| Idle | `idle` | Lake Country, Merge Inn, Tiny Tower, Idle Lake Fishing, Laundry Rush |
| Building | `building` | Lake Country, Merge Inn, Tiny Tower |
| Strategy | `strategy` | ChessStrategia, Swarm Battle |
| Word | `word` | Daily Wordle, Connections, Strands, Mini Crossword, Spelling Bee |
| Puzzle | `puzzle` | Loop Master, Merge Inn, Block Puzzle, 2048, Daily Sudoku, Daily Minesweeper, Nonogram, Mahjong, Match Three |
| Cards | `cards` | Klondike |
| Board | `board` | ChessStrategia, Mahjong |

To tag a new game, add its genre ids to its `genres` list, for example `genres: ["word", "puzzle"]`. Use the ids from the list, in lowercase. To add a new genre, add one line to the `genres` list, like `{ id: "racing", label: "Racing" }`, then use that id in a game entry.

The filter row shows "All" plus every genre in the list. A genre with no live games yet shows a short note when picked. The chosen genre is kept in the link, for example `index.html?genre=idle`, so a shared link opens with the same filter. Tapping the active chip again, or "All", clears the filter.

## Check it on your computer

Open `index.html` in a browser. To serve it locally instead, run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`.

