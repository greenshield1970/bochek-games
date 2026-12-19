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

## Lake Country (`town/`)

Lake Country is a small idle town builder. It saves in the browser with `localStorage`, so there is no backend. To change the shops, costs, managers or milestones, open `town/game.js` and edit the `BUILDINGS` and `MILESTONES` lists near the top. The weekly town events, achievements and perks live in the `EVENTS`, `ACHIEVEMENTS` and `PERKS` lists in the same file. To change the town picture, edit the SVG inside `town/index.html`; its colors and motion live in `town/styles.css`. Old saves keep working because `loadState` fills in any new fields with defaults.

## Loop Master (`loop-master/`)

Loop Master is a conveyor box sort puzzle. Boxes loop along the belt to a gate and you tap the matching stack. The game saves its best scores, stars and unlocked levels in the browser with `localStorage`, under its own key `loopMasterSave_v1`, so other games' saves are not touched. To tune the game, open `loop-master/game.js` and edit the `LEVELS` and `ENDLESS` lists near the top. Colors live in `COLORS`, and the belt loop shape lives in the SVG inside `loop-master/index.html` plus the matching `loopPoint` helper in `game.js`. The page, styles and script are cached by `loop-master/sw.js` (cache name `loop-master-v1`) so the game opens offline.

## Merge Inn (`merge-inn/`)

Merge Inn is a cozy merge puzzle. Drag two matching items together to make the next item in the chain, tap generators to place new items, fill guest orders for coins and experience, and spend coins on generators, closed tiles and inn rooms. It saves in the browser with `localStorage` under its own key `mergeInnSave_v1`, so other games' saves are not touched. To tune the game, open `merge-inn/items.js` and edit the `CHAINS`, `ROOMS` and `LEVEL_VALUE` lists. Item names and original SVG art live in the same file. The board layout, orders, generator timers and offline gift live in `merge-inn/game.js`. The inn scene is the SVG inside `merge-inn/index.html`; each room is a group marked with `data-room`. The page, styles and scripts are cached by `merge-inn/sw.js` (cache name `merge-inn-v1`) so the game opens offline.

## Swarm Battle (`swarm-battle/`)

Swarm Battle is a quick tower rush game. Your orange home tower sits on the left, the rival blue home tower on the right, and 4 to 6 neutral grey towers zigzag along the road between them. Drag from one of your towers to a target tower (or tap your tower, then tap the target) to send a messy swarm down the road. If the swarm beats the defenders, the tower turns orange and sends units forward by itself when it is full. The match ends when a home tower is captured. Each win raises the level: more towers, a faster rival and bigger rival swarms. A loss resets the streak. "Send all" sends a swarm from every front tower, and Brutes unlock after 2 wins. The game saves its streak, best streak, wins, losses and first-run help flag in the browser with `localStorage`, under its own key `swarmBattleSave_v1`, so other games' saves are not touched. To tune the game, open `swarm-battle/game.js` and edit `diffFor` (towers, rival speed, rival spawn rate, rival swarm sizes, neutral defenders) and `UNIT` (grunt and brute health, damage, speed and size) near the top. That file holds the round, the swarm movement, the fights and the rival plan. Canvas drawing lives in `swarm-battle/game-draw.js`; input, HUD, dialogs and start-up live in `swarm-battle/game-ui.js`. Colors and layout live in `swarm-battle/styles.css` and the canvas drawing code. The page, styles and scripts are cached by `swarm-battle/sw.js` (cache name `swarm-battle-v1`) so the game opens offline.

## Block Puzzle (`block-puzzle/`)

Block Puzzle is a quick tile clear puzzle. Drag shaped blocks from the tray onto the 8 by 8 grid (or tap a block, then tap a cell), fill a whole row or column and it flashes and clears for points. Clear several lines at once or on two placements in a row for bonus points. Three new blocks come when the tray is empty. If none of the blocks fit, the tray reshuffles once; when no block fits and the reshuffle is used, the game ends. Undo takes back the last block and gains a charge each time lines clear, up to 3. The game saves its best score and first-run help flag in the browser with `localStorage`, under its own key `blockPuzzleSave_v1`, so other games' saves are not touched. To tune the game, open `block-puzzle/game.js` and edit the `SHAPES` list (shape rows, colors and families) and `scoreFor` (points and combo bonus). That file holds the board, placing, line clears, the fair tray and the save. Drag, tap, board and tray drawing, HUD and dialogs live in `block-puzzle/game-ui.js`. Colors and layout live in `block-puzzle/styles.css`. The page, styles and scripts are cached by `block-puzzle/sw.js` (cache name `block-puzzle-v1`) so the game opens offline.

## Daily Wordle (`wordle/`)

Daily Wordle is a daily 5-letter word puzzle. Guess the word in 6 tries. After each guess the tiles flip: green means the letter is in the word in the right place, gold means the letter is in the word in another place, and grey means it is not in the word. Repeated letters use the unmatched-copy rule, so a letter only turns gold when the answer has a spare copy left. Every guess must be a real word from the list; a word that is not in the list shakes the row and does not use a guess. The on-screen keys keep the best color they have shown for each letter. Hard mode (the Hard button) makes you use every revealed hint. The win or lose sheet shows the answer, your pattern as small squares, a Share button that copies the spoiler-free square grid and puzzle number, and your stats.

One word is set for each local day and is the same for every player. Puzzle #1 is 2026-01-01, and the number is the count of local days since then. A new word starts at local midnight (checked every few seconds and when the page wakes up). There is no server and no login. The game saves its stats (played, win %, current streak, best streak, guess distribution), today's board, the Hard mode setting and the first-run help flag in the browser with `localStorage`, under its own key `wordleSave_v1`, so other games' saves are not touched. Refresh keeps the day's finished board.

To tune the game, open `wordle/game.js`. It holds the day number, the answer pick (a small deterministic hash of the day number), the scoring, Hard mode, the share text and the save. `wordle/game-ui.js` holds the board, keyboard, animations, dialogs and clipboard. The word lists are plain arrays in `wordle/words-answers.js` (answers, 1,039 words) and `wordle/words-guesses-a.js` plus `wordle/words-guesses-b.js` (valid guesses, 3,462 words including every answer). Every word is 5 letters, a-z only, with no duplicates. To test another day in the console, run `WordleCore.setTestDate("2027-01-01")` then `WordleUI.checkDay()`; run `WordleCore.setTestDate(null)` to go back to the real date. Colors and layout live in `wordle/styles.css`. The page, styles, word lists and scripts are cached by `wordle/sw.js` (cache name `wordle-v1`) so the game opens offline.

## Daily Connections (`connections/`)

Daily Connections is a daily word grouping puzzle. Pick four of the 16 words that share a theme and press Submit (or Enter). A right set locks in as a colored bar with its name and leaves the board. A wrong set of four shakes the tiles, keeps the words on the board and costs one of 4 mistakes. Three of four words in a group shows "One away!". Colors go from easier to harder: yellow, green, blue, purple. Shuffle mixes the words; Backspace drops the last picked word, or shuffles when nothing is picked. Use all 4 mistakes and the game ends and shows the sets left. The end sheet lists the categories, a small share grid of colored squares, a Share button, and your stats.

One puzzle is set for each local day and is the same for everyone. Puzzle #1 is 2026-01-01. The 60 puzzles take turns, so each is used once before any repeats. The game saves stats (played, win %, current streak, max streak, win distribution by mistakes), today's board and the help flag in `localStorage` under its own key `connectionsSave_v1`. Refresh keeps the day's board.

`connections/game.js` holds the day number, puzzle pick, group check, one-away hint, share text and save; `connections/game-ui.js` holds the screen. Puzzles are in `connections/puzzles-a.js` (1 to 30) and `connections/puzzles-b.js` (31 to 60), one group per line in color order: `"Category name: WORD,WORD,WORD,WORD"`. To test another day, run `ConnectionsCore.setTestDate("2027-01-01")` then `ConnectionsUI.checkDay()`; `ConnectionsCore.setTestDate(null)` goes back. Styles are in `connections/styles.css`; `connections/sw.js` (cache `connections-v1`) caches the game for offline play.

## Daily Strands (`strands/`)

Daily Strands is a daily hidden word puzzle on a 6 by 8 grid of letters (48 cells). Trace a theme word by touching letters side by side or diagonal. No letter can be used twice in one word, and a word needs at least 4 letters. Drag across the letters and let go to hand in a word; drag back over the last letter to take one letter off. On a tap: tap letters one by one, then tap the last letter again to hand in the word. A right theme word snaps into the list with a blue chip and stays on the board in blue. One theme word is the Spangram: it runs from one side of the grid to the other, names the theme, and turns gold. The Spangram counts as one of the theme words.

A real word from the word list that is not a theme word does not join the list. Each one gives a clue token. Three clue tokens unlock one hint. Press Hint and the letters of a theme word not found yet glow gold. A word that is not in the list shakes and clears; a word under 4 letters is not taken. Find every theme word, the Spangram too, to win. The win sheet shows the full list, the theme title, a share text with no letters (colored squares), a Share button, and your stats: played, win %, current streak, max streak and hints used. Every letter of the grid belongs to one theme word, so the set of theme words uses all 48 letters.

One puzzle is set for each local day and is the same for everyone. Puzzle #1 is 2026-01-01. The 30 puzzles take turns, so each is used once before any repeats. The game saves stats, today's board (found words, picked letters, clue tokens, hints), and the help flag in `localStorage` under its own key `strandsSave_v1`. Refresh keeps the day's board.

`strands/game.js` holds the day number, puzzle pick, path checks, group check, clue tokens, hints, share text and save; `strands/game-ui.js` holds the screen. Puzzles are in `strands/puzzles-a.js` (1 to 15) and `strands/puzzles-b.js` (16 to 30). Each puzzle has a theme title, the Spangram, the 6 by 8 letter grid, and the path for each word (`"WORD:cell,cell,..."`, cell 0 is top-left). `game.js` checks every word path, checks that the Spangram spans the grid, and checks that every cell belongs to one word. The valid non-theme word list is in `strands/words-a.js` and `strands/words-b.js` (5,000 common words, 4 to 12 letters). To test another day, run `StrandsCore.setTestDate("2027-01-01")` then `StrandsUI.checkDay()`; `StrandsCore.setTestDate(null)` goes back. Styles are in `strands/styles.css`; `strands/sw.js` (cache `strands-v1`) caches the game for offline play.

## Daily Mini Crossword (`mini/`)

Daily Mini Crossword is a daily 5 by 5 crossword. Every white square crosses one Across entry and one Down entry, so there are no unchecked letters. Black blocks sit only at the four corners, which keeps the grid simple and every word 3 to 5 letters. Tap a square or a clue to select an entry: the whole entry highlights and the current square is brighter. Tap the same square again, or press the Across / Down button, to switch direction. Typing fills the square and moves on; at the end of an entry it jumps to the crossing entry through that shared square. Backspace clears the letter and steps back, and the arrow keys move around the grid and set the direction to match.

Check marks wrong letters in red. Reveal can fill one square, the current entry, or the whole grid. A puzzle solved after using Check or Reveal counts as solved with help, not as a clean solve: it counts as played and won, but the streak (consecutive clean solves) and the best time only move on clean solves. The timer starts on the first typed letter and stops on the win. The win sheet shows a short celebration, the time with clean or with help, a share grid of squares with no letters, a Share button, and your stats: played, win %, current streak, max streak and best time.

One puzzle is set for each local day and is the same for everyone. Puzzle #1 is 2026-01-01. The 30 puzzles take turns, so each is used once before any repeats. The game saves stats, today's grid (typed letters, wrong marks, revealed squares, selected square, direction, timer state, result) and the help flag in `localStorage` under its own key `miniSave_v1`. Refresh keeps the day's grid, timer and result. On wide screens the clues sit beside the grid; on phones they sit under it.

`mini/game.js` holds the day number, puzzle pick, entry and number checks, typing, backspace, arrows, direction switch, check, reveal, timer, share text and save; `mini/game-ui.js` holds the screen. Puzzles are in `mini/puzzles.js`: 30 original puzzles, each with 5 rows of 5 letters (or `#` for a corner block) and 5 Across plus 5 Down clues. `game.js` checks every puzzle on load: 5 Across and 5 Down entries of 3 to 5 letters, 10 different answers, blocks only at the corners, every white cell in one Across and one Down entry, and a clue for each entry. To test another day, run `MiniCore.setTestDate("2027-01-01")` then `MiniUI.checkDay()`; `MiniCore.setTestDate(null)` goes back. Styles are in `mini/styles.css`; `mini/sw.js` (cache `mini-v1`) caches the game for offline play.
