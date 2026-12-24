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

## Hard rule: every game links back to the games menu

Every game on games.bochek.com must let the player return to the main games menu at https://games.bochek.com/.

- Put a small, clear link or button labeled "All games" (or equally clear local wording) in the game header or pause/menu area. It must be easy to find on a phone, and it must not cover the board.
- Link directly to `https://games.bochek.com/`.
- Keep the game's own art style and layout. Do not add any other outside links, ads, or tracking.
- When you change files in a game folder, bump that game's service worker cache name (from `v1` to `v2`, and so on) so phones get the new files.
- Check the link on a phone-sized screen before release.

Add this from day one to every new game.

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

## Tiny Tower (`tiny-tower/`)

Tiny Tower is a cozy idle tower builder. Stack floors upward: each floor is a small town shop that earns coins over time, and every new floor moves in one odd resident who lives on a floor and works a shop. Goods in each shop run out after a while and the shop stops earning until it is restocked. Tap a shop that needs stock and the lift carries a resident up with fresh goods; tap the wrench on any floor to open the shop sheet for upgrades and restocks. Each shop type has its own sign and look, and upgrades raise coins per minute and add stock slots. Residents have simple funny traits (faster restocks, extra coins, a brighter lift), and rare residents can be hired with tickets. Tickets come from goals and from visitors at the door, and are spent in the Ticket Booth on rare residents or rooftop decorations. A daily gift gives coins and a ticket once a day. Floors keep earning while the game is closed with no offline time cap; stock only runs down while the game is open.

The game is free and fair: no paid currency, no coin packs and no forced ads. The first open shows a short "How to play" sheet. Everything saves in the browser with `localStorage` under its own key `tinyTowerSave_v1`, so other games' saves are not touched. Refresh keeps the tower, and coming back after a break shows a "Welcome back" sheet with the coins the tower earned while away.

`tiny-tower/game.js` holds `TinyCore`: the shop list, traits, rare residents, decorations, visitors, goals, lift rules, offline earnings and the save (`fixState` / `load` / `save`). To tune the game, edit `SHOPS`, `TRAITS`, `RARES`, `DECOR`, `GOALS` and the cost and speed helpers near the top of that file. `tiny-tower/art.js` holds `TinyArt`, the original SVG art for the shop fronts, residents, visitors and decorations. `tiny-tower/game-ui.js` holds `TinyUI`: the tower drawing, the lift cabin, sheets and the animation loop. Colors and layout live in `tiny-tower/styles.css`. The page, styles and scripts are cached by `tiny-tower/sw.js` (cache name `tiny-tower-v1`) so the game opens offline.

## Idle Lake Fishing (`idle-lake-fishing/`)

Idle Lake Fishing is a cozy idle fishing game set on Loonbottom Lake in Lake Country. Fish from the dock and, once you buy one, from a boat. The bobber bobs and dips; when the tag says Bite, tap that spot to reel in a fish. Leftover fish sit in the cooler until you tap Sell catch to turn the pile into coins. Rare fish take longer to bite than common ones. There are 13 original catch types, from Bluegill, Yellow Perch and Largemouth Bass to Northern Pike, Muskellunge, Lake Sturgeon, Old Boot, Snapping Turtle and Goldie the Lake Legend.

Spend coins on a better rod, better bait and a bigger boat (Rowboat up to Floating Lodge). Helpers catch on their own: Big Marv the Dock Hand reels dock bites, Guide Wren the Fishing Guide reels boat bites, and Sir Quacksalot the Lucky Duck makes rare fish more likely. The lake map has 6 hotspots that unlock with progress and each adds a lasting bonus for the season. A Fresh Season resets coins, gear, helpers, hotspots and the cooler once you catch 60 fish in a season, and gives a star that is kept forever: each star adds +30% catch value, +12% bite speed and +10% rare fish chance. There are 12 goals, and a daily gift gives coins and one fish.

The game is free and fair: no paid currency, no coin packs and no forced ads. The first open shows a short "How to play" sheet. Everything saves in the browser with `localStorage` under its own key `idleLakeFishingSave_v1`, so other games' saves are not touched. Fish bite while the game is closed with no time cap; coming back shows a "While you were away" sheet with the catch, which waits in the cooler until you sell it or keep it. Sounds are small built-in synth blips and can be turned off with the sound button; sound never blocks play.

`idle-lake-fishing/game.js` holds `LakeCore`: the fish list, rarities, helpers, hotspots, goals, bite clocks, offline catch, fresh season and the save (`fixState` / `load` / `save`). To tune the game, edit `FISH`, `HELPERS`, `HOTSPOTS`, `GOALS` and the cost and bonus constants near the top of that file. `idle-lake-fishing/art.js` and `idle-lake-fishing/art-2.js` hold `LakeArt`, the original SVG art for the fish, boats, lake scene, lake map, hotspots, helpers and gift box. `idle-lake-fishing/game-ui.js` and `idle-lake-fishing/game-ui-sheets.js` hold `LakeUI` and `LakeUISheets`: the scene, bite spots, catch popups, sheet content, sounds and the game loop. Colors and layout live in `idle-lake-fishing/styles.css`. The page, styles and scripts are cached by `idle-lake-fishing/sw.js` (cache name `idle-lake-fishing-v1`) so the game opens offline.

## 2048 (`2048/`)

2048 is a quick number slide-and-merge puzzle on a classic 4 by 4 board. Swipe on a phone, or use the arrow keys or W A S D on a computer, to slide every tile as far as it goes. Two equal tiles that meet join into one tile worth double, and each tile can merge only once per move. Every move that changes the board adds a new tile, a 2 most times and a 4 now and then. Each merge adds the value of the new tile to the score. After the 2048 tile appears the game keeps going, so you can chase a higher score.

The screen shows the score and the best score, both saved with `localStorage` under the game's own key `game2048Save_v1`. Refresh keeps the board and scores. Undo takes back one move. New game keeps the best score. When no move is left, a Game over sheet shows the score, the best score and a Try again button. Sounds are small synth blips that the sound button turns off and on. The game is free and fair: no paid currency, no coin packs and no forced ads. `2048/game.js` holds `Core2048` (rules and save, no DOM); `2048/game-ui.js` holds the screen, animation, input and sounds; `2048/styles.css` holds the look. The page, styles and scripts are cached by `2048/sw.js` (cache name `2048-v1`, manifest `start_url` `/2048/`) so the game opens offline after the first load.

## Mahjong (`mahjong/`)

Mahjong solitaire is a classic tile-matching puzzle on the turtle layout: 144 tiles in three layers. The base holds 92 tiles, the raised shell holds 48, and the top block holds 4. Tiles on top of a tile block it, and a tile with neighbours on both sides is blocked too. A tile is free when nothing sits on top of it and at least one side is open. Tap a free tile, then tap its matching twin to remove both. Suit tiles (bubble, reed and lantern, 1 to 9), winds (East, South, West, North) and dragons (red, green, white) match their exact twin. Any flower matches any flower, and any season matches any season.

Every deal is built by taking free pairs off the full layout one at a time and giving each pair its faces, so every deal can be cleared. Shuffle keeps the faces left on the board and deals them again in the same solvable way. Hint pulses two free matching tiles. Undo puts back the last removed pair. A tile counter, a move counter and a timer sit above the board. New game deals a fresh board. When the board is cleared, a win sheet shows the time, the moves and the games won, with a Play again button.

The board, timer, moves, undo stack, games won (with best time and best moves) and the sound setting are saved in `localStorage` under the game's own key `mahjongSave_v1`. Reload keeps the game. Sounds are small synth blips that the sound button turns off and on. The game is free and fair: no paid currency, no coin packs and no forced ads. `mahjong/game.js` holds `MahjongCore` (layout, free-tile rule, matching, deal, shuffle, hint, undo, timer and save, no DOM); `mahjong/game-ui.js` holds the 144 tile buttons, tap handling, win sheet and sounds; `mahjong/styles.css` holds the look, with every tile symbol drawn as an inline SVG in `mahjong/index.html`. The page, styles, scripts and icons are cached by `mahjong/sw.js` (cache name `mahjong-v1`, manifest `start_url` `/mahjong/`) so the game opens offline after the first load.

## Match Three (`match-three/`)

Match Three is a swap-and-match puzzle on an 8 by 8 board with six chunky tile types: Sun, Drop, Leaf, Berry, Bloom and Gem. Tap two neighbouring tiles, or swipe one onto its neighbour, to swap them. A swap that makes a line of three or more clears those tiles; tiles above fall down and new tiles drop in from the top. A swap that makes no line slides back and costs no move. Every tile cleared pays 10 points, and a chain of falls pays more for each step, up to x5. A line of four pays a bonus of 40 points, and a line of five or more pays a bonus of 100 points. If the board is left with no scoring swap, it mixes itself again.

There are twelve short levels. Each level asks for a small goal in a limited number of moves: reach a score, collect a set number of one tile type, or finish two small goals. All goals and moves sit in `LEVELS` at the top of `match-three/game.js`. The goals for the current level show as pills above the board and tick green when done. A level is won when every goal is done within the moves; the win sheet shows the stars earned (three stars for finishing with at least 40% of the moves left, two for at least 15%, one otherwise), the score and the moves left, with a Next level button. When the moves run out before the goals are met, a try-again sheet shows what was still needed and a Try again button. There are no lives, no timers to buy and no paywalls. A level map lists all twelve levels with their stars; a level opens when the one before it is won.

The board, current level, moves left, score, goal tally, stars and best score for each level, levels opened and the sound setting are saved in `localStorage` under the game's own key `matchThreeSave_v1`. Reload keeps the game, and a reload on a won or lost level shows the same sheet again. Sounds are small synth blips that the sound button turns off and on. The game is free and fair: no paid currency, no coin packs and no forced ads. `match-three/game.js` holds `MatchThreeCore` (board, matches, swaps, cascades, goals, stars, levels and save, no DOM); `match-three/game-ui.js` holds the 64 tile buttons, tap and swipe input, clear, fall and refill animation, the win and try-again sheets, the level map and sounds; `match-three/styles.css` holds the look, with every tile symbol drawn as an inline SVG in `match-three/index.html`. The page, styles, scripts and icons are cached by `match-three/sw.js` (cache name `match-three-v1`, manifest `start_url` `/match-three/`) so the game opens offline after the first load.

## Klondike (`klondike/`)

Klondike solitaire is the classic one-player card game. The board has a stock, a waste, four foundations and seven tableau piles. Tap the stock to turn cards over: Draw 1 turns one card at a time and Draw 3 turns three at a time, and the switch above the board changes the mode at any time. When the stock is empty, tap it again to turn the waste back over. Cards that turn three at a time still move one card at a time to a foundation or a pile.

On the tableau a card goes onto a card of the next rank up in the other colour, and only a king goes on an empty pile. A face-up card can be picked up together with every card on top of it. The foundations build one suit each from ace to king. Tap a card or a stack to pick it up, then tap the pile, foundation or empty spot where it goes. A move that breaks the rules slides back with a short shake and costs nothing. Double-tap a card to send it straight to its foundation. When the last card under a stack turns face up and no face-down cards are left, the game finishes itself by sending the cards home one by one.

Undo takes back the last move or draw. Hint pulses a card and its goal: a card that can go to a foundation, a move that turns a face-down card, a useful tableau move, or the stock when there is nothing else. The screen shows the timer, the moves, the games won and the current streak. A win adds one to the games won and the streak and updates the best time and the best moves; dealing a new game in the middle of an unfinished deal resets the streak. The win sheet shows the time, the moves, the wins, the streak and the best marks, with a button for a new game.

The current deal, moves, timer, undo steps, draw mode, stats (games won, best time, best moves, current streak) and the sound setting are saved in `localStorage` under the game's own key `klondikeSave_v1`. Reload keeps the game and the timer, and a reload on a won deal shows the win sheet again. A reload with no saved deal starts a fresh one. Sounds are small synth blips that the sound button turns off and on. The game is free and fair: no paid currency, no coin packs and no forced ads. `klondike/game.js` holds `KlondikeCore` (deal, stock and waste, rules, undo, hint, auto-finish, timer and save, no DOM); `klondike/game-ui.js` holds the card DOM, tap-to-pick and tap-to-place input, the win sheet, the stats display and sounds; `klondike/styles.css` holds the look, with every card and suit mark drawn in CSS and the inline SVG sprite in `klondike/index.html`. The page, styles, scripts and icons are cached by `klondike/sw.js` (cache name `klondike-v1`, manifest `start_url` `/klondike/`) so the game opens offline after the first load.

## Daily Sudoku (`sudoku/`)

Daily Sudoku is a daily 9 by 9 number puzzle. Fill every row, column and 3 by 3 box with the numbers 1 to 9. One puzzle is set for each local day and is the same for everyone. Puzzle #1 is 2026-01-01. The 56 puzzles take turns, so each one comes round on the same weekday every 8 weeks: Monday and Tuesday are Easy, Wednesday and Thursday are Medium, Friday and Saturday are Hard, and Sunday is Expert. Every puzzle in the bank has exactly one answer.

Tap a cell, then tap a number on the pad. The row, column and box of the picked cell light up, and every cell with the same number turns gold. A wrong number turns red and adds one mistake. Tapping the same number again takes it back. Erase clears the picked cell. Notes turns numbers into small pencil marks in empty cells, and placing a number clears that mark from its row, column and box. Undo takes back the last step. Hint fills the picked cell (or a wrong cell, or a random empty cell) with its one true number, so it never adds a wrong entry. The pad shows how many of each number are still left to place.

The screen shows the timer, the mistakes, the solved days and the current streak. A new day opens its puzzle by itself once the last one is finished. The archive button lists the last 28 days with their level and status, so a player can play a past day, continue one in progress, or replay a solved day. A win adds the day to the solved days, keeps the fastest time as the best time, and keeps a streak of days in a row that ends today or yesterday. The win sheet shows the time, mistakes, hints, solved days, streak and best time.

The active board, notes, timer, mistakes, hints, notes mode, the other boards in progress, the solved days and the best time are saved in `localStorage` under the game's own key `sudokuSave_v1`. A reload restores the board, notes, timer and mistakes, and a reload on a solved puzzle shows the win sheet again. The game is free and fair: no paid currency, no coin packs and no forced ads. `sudoku/puzzles.js` holds the bank of 56 puzzles (`level` and `p` as 81 cells, row by row, with `0` for an empty cell); `sudoku/game.js` holds `SudokuCore` (day number, puzzle pick, rules, notes, undo, hint, timer, stats, archive and save, no DOM); `sudoku/game-ui.js` holds the board, number pad, sheets and input; `sudoku/styles.css` holds the look. The page, styles, puzzle bank, scripts and icons are cached by `sudoku/sw.js` (cache name `sudoku-v1`, manifest `start_url` `/sudoku/`) so the game opens offline after the first load. To test another day in the console, run `SudokuCore.setTestDate("2027-01-01")` then `SudokuCore.checkDay()`; run `SudokuCore.setTestDate(null)` to go back to the real date.

## Daily Minesweeper (`minesweeper/`)

Daily Minesweeper is a daily minefield puzzle. Open every safe tile without hitting a mine; the number on an open tile says how many mines touch it. One board is set for each local day from a seeded shuffle of the day number, so the same seed is used for everyone. Puzzle #1 is 2026-01-01, the same calendar as Daily Sudoku. Monday and Tuesday are Easy (9 by 9, 10 mines), Wednesday and Thursday Medium (12 by 12, 22 mines), Friday and Saturday Hard (12 by 12, 30 mines), and Sunday Expert (16 by 16, 56 mines).

The first tap is always safe: the mines are laid from the day's seeded shuffle when the first cell is opened, skipping a 5 by 5 box around that cell (clipped to the board), so the first tap is always a zero cell and opens a clear area. The layout depends only on the day number and that first cell, never on later moves, so two players who start on the same cell get the same board. A flag placed before the first open does not lay the mines.

Tap a cell to open it. To place a flag, turn on Flag mode and tap cells, or long-press any closed cell (right-click works on a computer too); long-press works one-handed without changing mode. Tap an open number when the flags around it match its number to open its other neighbours (chording); a wrong flag can lose the game, and other flags stay where they are. The Flag mode button and the sound button sit right under the board, within reach of a thumb. Keyboard play: the arrow keys move the selection, Enter or Space opens or chords, F flags, and Escape closes a sheet or turns Flag mode off.

The timer starts on the first tap and stops on the win or the loss. The screen shows the time, the flags left, the solved days and the current streak. A win adds the day to the solved days, keeps the fastest time as the best time for that difficulty, and keeps a streak of solved days ending today or yesterday. The win sheet shows the time, the best time for the level, the solved days and the streak. The loss sheet marks the mine you hit, shows the other mines and any wrong flags, and offers Try again for a fresh board on the same day. The archive button lists the last 28 days with level and status, so a past day can be played or continued, and a Today button returns to the current day. A finished board is not kept: reloading a won or lost day gives a fresh board, while the solved days and best times stay.

The board in progress (opened cells, flags, mines, first tap, timer), Flag mode, the sound setting, other boards in progress, the solved days and the best times are saved in `localStorage` under the game's own key `minesweeperSave_v1`. Reload restores the opened cells, flags and timer. Bad or hand-edited saves are cleaned up or dropped without breaking the game, and at most 20 boards in progress are kept. Sounds are small built-in synth blips that the sound button turns off and on, and a reduced-motion rule in the CSS turns off the sheet slide, the nudge and the toast slide. The game is free and fair: no paid currency, no coin packs and no forced ads. `minesweeper/game.js` holds `MinesweeperCore` (day number, weekday level, seeded mine layout, opening, flood fill, flags, chording, win and loss, timer, stats, archive and save, no DOM); `minesweeper/game-ui.js` holds the board, tap and long-press input, keyboard play, the sheets and the sound; `minesweeper/styles.css` holds the look, with the eight numbers in distinct colors. The page, styles, scripts and icons are cached by `minesweeper/sw.js` (cache name `minesweeper-v1`, manifest `start_url` `/minesweeper/`) so the game opens offline after the first load. To test another day in the console, run `MinesweeperCore.setTestDate("2027-01-01")` then `MinesweeperCore.openSaved()`; run `MinesweeperCore.setTestDate(null)` then `MinesweeperCore.openSaved()` to go back to the real date.

## Daily Nonogram (`nonogram/`)

Daily Nonogram is a picture logic puzzle. Fill the squares so every row and column has the runs of filled squares shown by its clues; mark the rest with X. Each picture is a small grid of coloured squares with a Lake Country theme (fish, loon, canoe, lighthouse, pine, barn, fish shack, dock and more), and it shows in full colour on a deep lake night when the board is solved. Every picture was made for this game and was checked with a solver to have exactly one solution.

The picture bank in `nonogram/puzzles.js` holds 36 pictures. Four packs hold 8 pictures each: First Cast (Easy, 5 by 5), Shoreline (Easy, 10 by 10), Dockside (Medium, 10 by 10) and Deep Water (Medium, 15 by 15). A fifth group of four 10 by 10 pictures (dragonfly, turtle, frog, cattail) is used only by the daily puzzle. The album shows each pack with a thumbnail for every picture: a navy silhouette before it is solved and the picture in colour after. A finished picture gets a tick on its tile.

The daily puzzle uses the same calendar as Daily Sudoku and Daily Minesweeper: puzzle #1 is 2026-01-01. Monday to Saturday take the next 10 by 10 picture in turn (the eight Shoreline pictures, then the four daily-only pictures), and Sunday takes the next 15 by 15 picture from Deep Water. The album card shows today's picture, its status, and an Archive button that lists the last 28 days so a missed day can still be played. The Stats button shows solved pictures, solved daily puzzles, the current daily streak and the best times for each size and for the daily puzzle.

Tap a square to fill it or empty it; drag across the board to paint a run of squares. Fill mode, X mode and Clear mode sit right under the board with big targets. On a computer, right-click toggles an X. Keyboard play: the arrow keys move the selection, Space or Enter fills, X marks, C or Delete clears, 1, 2 and 3 pick Fill, X or Clear, and L toggles line check. Line check can be turned on to colour each row or column clue teal when that line already matches the picture; a wrong line stays plain. The timer starts with the first mark and stops on the win; restart asks for a second tap. The win sheet shows the picture in colour, the time, the best time, and a button for the next picture in the same pack.

The board in progress (marks, selection, timer), the tool, line check, sound, other games in progress, the solved pictures, the solved daily puzzles and the best times are saved in `localStorage` under the key `nonogramSave_v1`. A reload restores the board and timer; a finished board is not kept, so a reload after a win shows the album with the picture ticked. Sounds are small built-in synth blips that the sound button turns off and on, and a reduced-motion rule in the CSS turns off the sheet slide and the toast slide. The game is free and fair: no paid currency, no coin packs and no forced ads. `nonogram/game.js` holds `NonogramCore` (clues, marks, line check, win, timer, daily calendar, archive, stats and save, no DOM); `nonogram/game-ui.js` holds the album, board, tap and drag input, keyboard play, the sheets and the sound; `nonogram/styles.css` holds the look. The page, styles, picture bank, scripts and icons are cached by `nonogram/sw.js` (cache name `nonogram-v1`, manifest `start_url` `/nonogram/`) so the game opens offline after the first load. To test another day in the console, run `NonogramCore.setTestDate("2027-01-01")` then `NonogramCore.openSaved()`; run `NonogramCore.setTestDate(null)` then `NonogramCore.openSaved()` to go back to the real date.

## Daily Spelling Bee (`spelling-bee/`)

Daily Spelling Bee is a free daily word game. Each puzzle gives seven letters with one gold letter in the middle. Every word must be four letters or longer and must use the gold letter. Every puzzle has at least one pangram, a word that uses all seven letters. Finding more words climbs the ranks from Beginner to Genius. There is no timer. One puzzle is set for each local day for everyone, and past days and a free play mode are also on the home screen. The words found, the ranks and the solved days are saved in `localStorage` under the key `spellingBeeSave_v1`. The game has no ads, no coin packs and no subscriptions, and it opens offline after the first load through `spelling-bee/sw.js` (cache name `spelling-bee-v1`).

## Bus Station Jam (`bus-station-jam/`)

Bus Station Jam is a bus routing puzzle with 28 hand-made levels. Send the front bus around the loop, pick up passengers of its colour, fill every seat, and park buses in the bays to untangle the traffic. Each level can earn up to three stars, for 84 stars in all; fewer moves means more stars. There is no timer. One-step undo and restart are built in, the level picker shows the best stars on each level, and progress is saved in `localStorage` under the key `busStationJamSave_v1`. The game has no ads, no coin packs and no subscriptions, and it opens offline after the first load through `bus-station-jam/sw.js` (cache name `bus-station-jam-v1`).

## Laundry Rush (`laundry-rush/`)

Laundry Rush is an arcade idle game about a busy laundry shop. Customers bring dirty laundry and, later, shoes. The shop washes, dries, folds, presses and delivers them, and each job earns coins. Coins buy upgrades, workers, perks and new rooms, and the shop keeps earning while you are away.

The shop is a line of stations. The Drop-off Counter takes in baskets and pays small tips. The Washer, Dryer, Folding Table and Steam Press move the laundry along, and the Delivery Cart pays coins for every parcel it takes out the door. The line only moves as fast as its slowest step, so the slowest station is named in a yellow hint above the rooms. Every station has upgrade levels: each level adds speed, and every 25 levels a station doubles. Tap any station to lend a hand and move a few items at once. The Shoe Spa adds a second, shorter line, the Shoe Scrubber and the Polish Wheel, which pay more per job. The Rooftop Neon Sign multiplies every coin by half again per level.

Workers run a station for you. Each station can be trained up to worker level 5, and every worker level doubles that station. Perks are treats that help the whole shop: Fresh Linen Scent (+25% drop-off speed per level), Soap Opera (+25% Washer and Dryer speed per level), Customer Smiles (+20% coins from every job per level) and Squeaky Wheels (+25% Delivery Cart and Shoe Spa speed per level). Each perk has 10 levels.

Rooms open as the shop grows: the Front Desk at the start, then the Wash Room (100 coins), the Folding Room (1,500), the Delivery Bay (12,000), the Shoe Spa (250,000) and the Rooftop Sign (2.5 million). Coins climb into big numbers: the screen writes 1.23K, 45.6M, 7.89B and so on, up to long scales and then powers of ten.

The shop is saved in `localStorage` under the key `laundryRushSave_v1` every few seconds and when the page is hidden or closed. On return, the game pays the coins the shop earned for the whole time away, with no cap on that time, and a "While you were away" sheet shows the time and the coins. Bad or hand-edited saves are cleaned up without breaking the game.

The look uses chunky original SVG art: a shop floor with a spinning washer, a dryer, a folding table, a delivery cart and a small customer at the counter, with rising bubbles. A reduced-motion rule turns off the bubbles, the spinning drum, the popups and the sheet slide. Buttons are big for thumbs at 390 pixels wide and the page never scrolls sideways. A How to play sheet opens on the first visit, and the sound button turns the built-in synth blips off and on. The game is free and fair: no ads, no coin packs and no subscriptions. `laundry-rush/game.js` holds `LaundryRushCore` (stations, rooms, perks, rates, costs, the simulation, saves and offline earnings, no DOM); `laundry-rush/game-ui.js` holds the shop cards, sheets, sound, keyboard and the game loop; `laundry-rush/styles.css` holds the look. The page, styles, scripts and icons are cached by `laundry-rush/sw.js` (cache name `laundry-rush-v1`, manifest `start_url` and `scope` `/laundry-rush/`) so the game opens offline after the first load.

## Home screen icons and offline workers

Each page can be added to a phone home screen as its own icon. The menu, Lake Country, Loop Master, Merge Inn, Swarm Battle, Block Puzzle, Daily Wordle, Daily Connections, Daily Strands, Daily Mini Crossword, Tiny Tower, Idle Lake Fishing, Daily Spelling Bee, Bus Station Jam, Laundry Rush, 2048, Mahjong, Match Three, Klondike, Daily Sudoku, Daily Minesweeper and Daily Nonogram each have their own manifest, icons, and service worker. The menu worker only handles files at the site root. It never handles anything in a game folder, so each game folder can have its own worker with its own scope.

### Files for the menu (site root)

- `manifest.webmanifest`
- `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` (180×180)
- `sw.js`

### Files for Lake Country (`town/`)

- `town/manifest.webmanifest`
- `town/icon-192.png`, `town/icon-512.png`, `town/icon-maskable-512.png`, `town/apple-touch-icon.png` (180×180)
- `town/sw.js`

### Files for Loop Master (`loop-master/`)

- `loop-master/manifest.webmanifest`
- `loop-master/icon-192.png`, `loop-master/icon-512.png`, `loop-master/icon-maskable-512.png`, `loop-master/apple-touch-icon.png` (180×180)
- `loop-master/sw.js` (cache name `loop-master-v1`)

### Files for Merge Inn (`merge-inn/`)

- `merge-inn/manifest.webmanifest`
- `merge-inn/icon-192.png`, `merge-inn/icon-512.png`, `merge-inn/icon-maskable-512.png`, `merge-inn/apple-touch-icon.png` (180×180)
- `merge-inn/sw.js` (cache name `merge-inn-v1`)

### Files for Swarm Battle (`swarm-battle/`)

- `swarm-battle/index.html`, `swarm-battle/styles.css`, `swarm-battle/game.js`, `swarm-battle/game-draw.js`, `swarm-battle/game-ui.js`, `swarm-battle/favicon.svg`
- `swarm-battle/manifest.webmanifest`
- `swarm-battle/icon-192.png`, `swarm-battle/icon-512.png`, `swarm-battle/icon-maskable-512.png`, `swarm-battle/apple-touch-icon.png` (180×180)
- `swarm-battle/sw.js` (cache name `swarm-battle-v1`)

### Files for Block Puzzle (`block-puzzle/`)

- `block-puzzle/index.html`, `block-puzzle/styles.css`, `block-puzzle/game.js`, `block-puzzle/game-ui.js`, `block-puzzle/favicon.svg`
- `block-puzzle/manifest.webmanifest`
- `block-puzzle/icon-192.png`, `block-puzzle/icon-512.png`, `block-puzzle/icon-maskable-512.png`, `block-puzzle/apple-touch-icon.png` (180×180)
- `block-puzzle/sw.js` (cache name `block-puzzle-v1`)

### Files for Daily Wordle (`wordle/`)

- `wordle/index.html`, `wordle/styles.css`, `wordle/words-answers.js`, `wordle/words-guesses-a.js`, `wordle/words-guesses-b.js`, `wordle/game.js`, `wordle/game-ui.js`, `wordle/favicon.svg`
- `wordle/manifest.webmanifest`
- `wordle/icon-192.png`, `wordle/icon-512.png`, `wordle/icon-maskable-512.png`, `wordle/apple-touch-icon.png` (180×180)
- `wordle/sw.js` (cache name `wordle-v1`)

### Files for Daily Connections (`connections/`)

- `connections/index.html`, `connections/styles.css`, `connections/puzzles-a.js`, `connections/puzzles-b.js`, `connections/game.js`, `connections/game-ui.js`, `connections/favicon.svg`
- `connections/manifest.webmanifest`
- `connections/icon-192.png`, `connections/icon-512.png`, `connections/icon-maskable-512.png`, `connections/apple-touch-icon.png` (180×180)
- `connections/sw.js` (cache name `connections-v1`)

### Files for Daily Strands (`strands/`)

- `strands/index.html`, `strands/styles.css`, `strands/words-a.js`, `strands/words-b.js`, `strands/puzzles-a.js`, `strands/puzzles-b.js`, `strands/game.js`, `strands/game-ui.js`, `strands/favicon.svg`
- `strands/manifest.webmanifest`
- `strands/icon-192.png`, `strands/icon-512.png`, `strands/icon-maskable-512.png`, `strands/apple-touch-icon.png` (180×180)
- `strands/sw.js` (cache name `strands-v1`)

### Files for Daily Mini Crossword (`mini/`)

- `mini/index.html`, `mini/styles.css`, `mini/puzzles.js`, `mini/game.js`, `mini/game-ui.js`, `mini/favicon.svg`
- `mini/manifest.webmanifest`
- `mini/icon-192.png`, `mini/icon-512.png`, `mini/icon-maskable-512.png`, `mini/apple-touch-icon.png` (180×180)
- `mini/sw.js` (cache name `mini-v1`)

### Files for Tiny Tower (`tiny-tower/`)

- `tiny-tower/index.html`, `tiny-tower/styles.css`, `tiny-tower/game.js`, `tiny-tower/art.js`, `tiny-tower/game-ui.js`, `tiny-tower/favicon.svg`
- `tiny-tower/manifest.webmanifest`
- `tiny-tower/icon-192.png`, `tiny-tower/icon-512.png`, `tiny-tower/icon-maskable-512.png`, `tiny-tower/apple-touch-icon.png` (180×180)
- `tiny-tower/sw.js` (cache name `tiny-tower-v1`)

### Files for Idle Lake Fishing (`idle-lake-fishing/`)

- `idle-lake-fishing/index.html`, `idle-lake-fishing/styles.css`, `idle-lake-fishing/game.js`, `idle-lake-fishing/art.js`, `idle-lake-fishing/art-2.js`, `idle-lake-fishing/game-ui.js`, `idle-lake-fishing/game-ui-sheets.js`, `idle-lake-fishing/favicon.svg`
- `idle-lake-fishing/manifest.webmanifest`
- `idle-lake-fishing/icon-192.png`, `idle-lake-fishing/icon-512.png`, `idle-lake-fishing/icon-maskable-512.png`, `idle-lake-fishing/apple-touch-icon.png` (180×180)
- `idle-lake-fishing/sw.js` (cache name `idle-lake-fishing-v1`)

### Files for 2048 (`2048/`)

- `2048/index.html`, `2048/styles.css`, `2048/game.js`, `2048/game-ui.js`, `2048/favicon.svg`
- `2048/manifest.webmanifest` (`start_url` and `scope` `/2048/`)
- `2048/icon-192.png`, `2048/icon-512.png`, `2048/icon-maskable-512.png`, `2048/apple-touch-icon.png` (180×180)
- `2048/sw.js` (cache name `2048-v1`)

### Files for Mahjong (`mahjong/`)

- `mahjong/index.html`, `mahjong/styles.css`, `mahjong/game.js`, `mahjong/game-ui.js`, `mahjong/favicon.svg`
- `mahjong/manifest.webmanifest` (`start_url` and `scope` `/mahjong/`)
- `mahjong/icon-192.png`, `mahjong/icon-512.png`, `mahjong/icon-maskable-512.png`, `mahjong/apple-touch-icon.png` (180×180)
- `mahjong/sw.js` (cache name `mahjong-v1`)

### Files for Match Three (`match-three/`)

- `match-three/index.html`, `match-three/styles.css`, `match-three/game.js`, `match-three/game-ui.js`, `match-three/favicon.svg`
- `match-three/manifest.webmanifest` (`start_url` and `scope` `/match-three/`)
- `match-three/icon-192.png`, `match-three/icon-512.png`, `match-three/icon-maskable-512.png`, `match-three/apple-touch-icon.png` (180×180)
- `match-three/sw.js` (cache name `match-three-v1`)

### Files for Klondike (`klondike/`)

- `klondike/index.html`, `klondike/styles.css`, `klondike/game.js`, `klondike/game-ui.js`, `klondike/favicon.svg`
- `klondike/manifest.webmanifest` (`start_url` and `scope` `/klondike/`)
- `klondike/icon-192.png`, `klondike/icon-512.png`, `klondike/icon-maskable-512.png`, `klondike/apple-touch-icon.png` (180×180)
- `klondike/sw.js` (cache name `klondike-v1`)

### Files for Daily Sudoku (`sudoku/`)

- `sudoku/index.html`, `sudoku/styles.css`, `sudoku/puzzles.js`, `sudoku/game.js`, `sudoku/game-ui.js`, `sudoku/favicon.svg`
- `sudoku/manifest.webmanifest` (`start_url` and `scope` `/sudoku/`)
- `sudoku/icon-192.png`, `sudoku/icon-512.png`, `sudoku/icon-maskable-512.png`, `sudoku/apple-touch-icon.png` (180×180)
- `sudoku/sw.js` (cache name `sudoku-v1`)

### Files for Daily Minesweeper (`minesweeper/`)

- `minesweeper/index.html`, `minesweeper/styles.css`, `minesweeper/game.js`, `minesweeper/game-ui.js`, `minesweeper/favicon.svg`
- `minesweeper/manifest.webmanifest` (`start_url` and `scope` `/minesweeper/`)
- `minesweeper/icon-192.png`, `minesweeper/icon-512.png`, `minesweeper/icon-maskable-512.png`, `minesweeper/apple-touch-icon.png` (180×180)
- `minesweeper/sw.js` (cache name `minesweeper-v1`)

### Files for Daily Nonogram (`nonogram/`)

- `nonogram/index.html`, `nonogram/styles.css`, `nonogram/puzzles.js`, `nonogram/game.js`, `nonogram/game-ui.js`, `nonogram/favicon.svg`
- `nonogram/manifest.webmanifest` (`start_url` and `scope` `/nonogram/`)
- `nonogram/icon-192.png`, `nonogram/icon-512.png`, `nonogram/icon-maskable-512.png`, `nonogram/apple-touch-icon.png` (180×180)
- `nonogram/sw.js` (cache name `nonogram-v1`)

### Files for Daily Spelling Bee (`spelling-bee/`)

- `spelling-bee/index.html`, `spelling-bee/styles.css`, `spelling-bee/words.js`, `spelling-bee/game.js`, `spelling-bee/game-ui.js`, `spelling-bee/favicon.svg`
- `spelling-bee/manifest.webmanifest` (`start_url` and `scope` `/spelling-bee/`)
- `spelling-bee/icon-192.png`, `spelling-bee/icon-512.png`, `spelling-bee/icon-maskable-512.png`, `spelling-bee/apple-touch-icon.png` (180×180)
- `spelling-bee/sw.js` (cache name `spelling-bee-v1`)

### Files for Bus Station Jam (`bus-station-jam/`)

- `bus-station-jam/index.html`, `bus-station-jam/styles.css`, `bus-station-jam/levels.js`, `bus-station-jam/game.js`, `bus-station-jam/game-ui.js`, `bus-station-jam/favicon.svg`
- `bus-station-jam/manifest.webmanifest` (`start_url` and `scope` `/bus-station-jam/`)
- `bus-station-jam/icon-192.png`, `bus-station-jam/icon-512.png`, `bus-station-jam/icon-maskable-512.png`, `bus-station-jam/apple-touch-icon.png` (180×180)
- `bus-station-jam/sw.js` (cache name `bus-station-jam-v1`)

### Files for Laundry Rush (`laundry-rush/`)

- `laundry-rush/index.html`, `laundry-rush/styles.css`, `laundry-rush/game.js`, `laundry-rush/game-ui.js`, `laundry-rush/favicon.svg`
- `laundry-rush/manifest.webmanifest` (`start_url` and `scope` `/laundry-rush/`)
- `laundry-rush/icon-192.png`, `laundry-rush/icon-512.png`, `laundry-rush/icon-maskable-512.png`, `laundry-rush/apple-touch-icon.png` (180×180)
- `laundry-rush/sw.js` (cache name `laundry-rush-v1`)

### Give a new game its own icon and offline worker

Put the new game in its own folder, for example `word/`. Then:

1. Make four PNG icons in that folder: `icon-192.png` (192×192), `icon-512.png` (512×512), `icon-maskable-512.png` (512×512, with the art kept inside the middle 80% so a round mask does not cut it), and `apple-touch-icon.png` (180×180). Use the game's own art and colors so it is easy to tell apart from the menu icon. Keep the background full, with no transparent edges.
2. Add `word/manifest.webmanifest`:

```json
{
  "name": "Your Game",
  "short_name": "Your Game",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#f6ecd8",
  "theme_color": "#f6ecd8",
  "icons": [
    { "src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

3. Copy `town/sw.js` to `word/sw.js`. Change `CACHE_NAME` to a new name, for example `"your-game-v1"`, and change the `GAME_FILES` list to the files in that folder (page, styles, scripts, favicon, manifest, icons). Keep the scope check as it is. The browser limits this worker to its own folder, so it cannot control the menu or other games.
4. In `word/index.html`, add these lines in the `<head>`:

```html
<meta name="theme-color" content="#f6ecd8">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Your Game">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
```

5. Register the worker at the end of `word/index.html`, just before `</body>`:

```html
<script>
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(function () {});
    });
  }
</script>
```

6. Do not add the game folder to the root `sw.js`. The root worker skips any path with a slash after the site root, so game folders are left to their own workers.

When you change a cached file later, change the cache name (for example `v1` to `v2`) so phones pick up the new files.
