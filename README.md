# Bochek Games

The games menu for [games.bochek.com](https://games.bochek.com). It is plain HTML, CSS, and a little JavaScript. There is no build step and no backend. Upload the files to the website folder as they are.

## Files

- `index.html` — the page, the game list at the top of the `<script>`, the card code, and the original SVG icons and artwork.
- `styles.css` — colors, type, card layout, and phone rules.
- `favicon.svg` — the small crown icon in the browser tab.
- `town/` — Lake Country, the idle town builder. It has its own `index.html`, `styles.css`, `game.js`, and `favicon.svg`.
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
- `icon` is optional. Use `"crown"`, `"lake"` or `"spark"`. If you leave it out, the card uses `"spark"`.
- `genres` is a list of one or more genre ids from the genre list below. A game shows under every genre in its list. If you leave `genres` out, the game only shows under "All".

Save the file and reload the page. The new card appears and the game count updates. On wide screens, one game shows a wide feature card and two or more games show a two-column grid. On phones, cards stack in one column.

## Genres and the filter chips

The genre list lives in `index.html`, in the `const genres = [` block just below the `games` list. It sets the chip labels and their order. The current list is:

| Chip | id | Planned games |
| --- | --- | --- |
| Idle | `idle` | Lake Country |
| Building | `building` | Lake Country |
| Strategy | `strategy` | ChessStrategia, Tower Battle swarm |
| Word | `word` | Wordle, Connections, Strands, Spelling Bee |
| Puzzle | `puzzle` | Block puzzle, 2048, Sudoku, Minesweeper, Nonogram, Mahjong, Match three |
| Cards | `cards` | Klondike |
| Board | `board` | ChessStrategia |

To tag a new game, add its genre ids to its `genres` list, for example `genres: ["word", "puzzle"]`. Use the ids from the list, in lowercase. To add a new genre, add one line to the `genres` list, like `{ id: "racing", label: "Racing" }`, then use that id in a game entry.

The filter row shows "All" plus every genre in the list. A genre with no live games yet shows a short note when picked. The chosen genre is kept in the link, for example `index.html?genre=idle`, so a shared link opens with the same filter. Tapping the active chip again, or "All", clears the filter.

## Check it on your computer

Open `index.html` in a browser. To serve it locally instead, run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`.

## Lake Country (`town/`)

Lake Country is a small idle town builder. It saves in the browser with `localStorage`, so there is no backend. To change the shops, costs, managers or milestones, open `town/game.js` and edit the `BUILDINGS` and `MILESTONES` lists near the top. To change the town picture, edit the SVG inside `town/index.html`.
