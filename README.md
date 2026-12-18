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
    icon: "crown"
  },
  {
    name: "Lake Country",
    description: "A cozy idle town builder by the lake. Tap, upgrade the town, hire managers, and collect coins with no limit.",
    url: "town/",
    icon: "lake"
  },
  {
    name: "Your New Game",
    description: "One short line about the game.",
    url: "https://yourgame.bochek.com/",
    icon: "spark"
  }
];
```

- `name` becomes the card title and the "Play ..." button text.
- `description` is the one short line under the title. Keep it to one sentence.
- `url` is a full `https://` link for another site, or a relative path like `"town/"` for a game in a folder on this site.
- `icon` is optional. Use `"crown"`, `"lake"` or `"spark"`. If you leave it out, the card uses `"spark"`.

Save the file and reload the page. The new card appears and the game count updates. On wide screens, one game shows a wide feature card and two or more games show a two-column grid. On phones, cards stack in one column.

## Check it on your computer

Open `index.html` in a browser. To serve it locally instead, run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`.

## Lake Country (`town/`)

Lake Country is a small idle town builder. It saves in the browser with `localStorage`, so there is no backend. To change the shops, costs, managers or milestones, open `town/game.js` and edit the `BUILDINGS` and `MILESTONES` lists near the top. To change the town picture, edit the SVG inside `town/index.html`.
