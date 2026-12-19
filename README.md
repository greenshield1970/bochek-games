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

## Home screen icons and offline workers

Each page can be added to a phone home screen as its own icon. The menu, Lake Country, Loop Master, Merge Inn, Swarm Battle, Block Puzzle, Daily Wordle, Daily Connections, Daily Strands, Daily Mini Crossword, Tiny Tower, Idle Lake Fishing, 2048, Mahjong, Match Three, Klondike and Daily Sudoku each have their own manifest, icons, and service worker. The menu worker only handles files at the site root. It never handles anything in a game folder, so each game folder can have its own worker with its own scope.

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
