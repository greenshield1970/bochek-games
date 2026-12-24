# Rush Hour Loop: Test Report

Build: 1.0.0 · solver `1.0.0-solver1` · rules `1.0.0`
All checks were run in this workspace on 2026-12-24. Raw outputs are in `tools/verify-report.json`, `tools/qa-report.json` and `qa-shots/browser-*-results.txt`.

## Result summary

| Gate | Check | Result |
|---|---|---|
| Solver certification (GDD 13.1) | `node tools/verify.js --quiet`: every campaign level and daily re-solved from scratch and replayed | **PASS**: 336 / 336 (300 campaign + 36 dailies), 0 failed, 5.2 s |
| Static + data QA | `node tools/qa.js`: 35 automated gates | **PASS**: 35 / 35 |
| Browser QA: core flow | `tools/browser-test.js`: phone viewport 390x844, DPR 2, touch | **PASS**: 28 / 28 |
| Browser QA: mechanics | `tools/browser-mechanics.js`: all 8 mechanics solved by real taps + stuck state + boosters | **PASS**: 37 / 37 |
| Browser QA: offline and saves | `tools/browser-offline.js`: service worker, offline play, export / import / delete, network monitor | **PASS**: 20 / 20 |
| Deployment | Upload zip to games.bochek.com | **NOT DONE**: no deploy token was reachable (see below) |

## 1. Levels and certificates

- 300 campaign levels: 6 worlds of 50 (Downtown, Airport, School Run, Beach Town, Night City, Snow Day), 25 Relaxed / 17 Standard / 8 Expert in each world.
- 36 daily puzzles (`D-001` to `D-036`), pool starts 2026-12-24, Sunday picks the Expert pool.
- Every level carries `certificate: { par, solution, solution_hash, content_hash, solver_version }`.
  - `par` = number of vehicles (every vehicle moves exactly once in a valid plan).
  - `content_hash` = SHA-256 of the canonical JSON of the level without its certificate.
  - `solution_hash` = SHA-256 of `solution.join('>') + '|' + solver_version`.
  - `solver_version` = `1.0.0-solver1`.
- `tools/verify.js` loads the shipped `rush-hour/js/rules.js` and `rush-hour/js/levels.js` / `daily.js`, checks content hashes and solution hashes, re-solves every level with the solver (which imports the same rules module), and replays every certificate inside the rules module to a win.
- Result: **"Verified 336 levels in 5.2 s: 336 passed, 0 failed. ALL LEVELS CERTIFIED, RE-SOLVED AND REPLAYED TO A WIN."**
- Mechanic schedule (first level that uses each mechanic): oneway 21, double bus (`dbl`) 51, keys 71, frozen 111, mystery 161, multi-stop 211, roundabout 261. Each mechanic has its intro level plus 2 practice levels directly after it. Checked by both `verify.js` and `qa.js`.
- Solvability is proven with the level's own base slots, zero boosters and zero hints.

## 2. Colourless / pattern-only check

- Ten colours, each with its own pattern and its own icon (from one table in `rush-hour/js/rules.js`):
  red = stripes / bar, blue = dots / circle, yellow = stars / star, green = diagonal / leaf, teal = waves / wave, purple = zigzag / bolt, pink = hearts / heart, white = plain / square, orange = cross / plus, brown = vertical stripes / tree.
- `tools/qa.js` proves from the data that all patterns are unique, all icons are unique, and that `art.js` draws every pattern and every icon for every colour.
- Patterns and icons are drawn on vehicles in the lot, in loading slots and on belt tokens. Mystery passengers keep their pattern and show `?`; colour is revealed at the belt front.
- Manual grayscale check: `qa-shots/25-grayscale-keys.png` was captured with the whole page under `filter: grayscale(1)` on keys level 25 (double bus, keys, one-way). Every vehicle, token and key/lock badge is still identifiable by pattern and icon.
- A colour key (drawn swatches with the same art as passengers, plus pattern and icon names) is in the Home "About this game" panel; screenshot `qa-shots/29-about-color-key.png`.

## 3. No ad, payment, analytics or tracking code

`tools/qa.js` scans every shipped `.js`, `.html`, `.css`, `.webmanifest` and `.svg` file:

- No ad network code, no analytics/tracking code, no payment code, no purchase wording. **PASS**
- No external URLs in shipped code (only `w3.org` XML namespaces). **PASS**
- No `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` or `sendBeacon` in app code. The service worker's only `fetch` is its same-folder cache handler. **PASS**
- Network monitor during the full browser runs: 31 requests, all `GET` to the game host, zero POST or beacon requests. **PASS**
- No accounts, sign-in, price, shop, coins, gems, limited-time or urgency wording; no countdown or timer-pressure wording. **PASS**
- Stuck state: `#stuck-banner` contains exactly two buttons, **Undo** then **Restart**. Verified in the DOM scan and in the browser (`qa-shots/27-stuck.png`); Undo from the stuck state clears the banner and restores the moves.

## 4. Save, restore, export, import, delete

| Check | Result |
|---|---|
| Progress and stars stored in IndexedDB (`rhl-db`, store `kv`), settings in `localStorage` | PASS |
| Reload mid-level restores board, belt, loads, undo history and move count exactly (level 13, 2 moves) | PASS (browser-test) |
| Undo works after a restore | PASS |
| Export downloads one JSON save file (`app: rush-hour-loop`, version 1) | PASS |
| Export works offline | PASS |
| Delete all: IndexedDB progress cleared, `rhl-*` localStorage keys removed, `rhl-*` caches removed | PASS (`{ls:[], caches:[], stars:0}`) |
| Import restores progress; a wrong file is rejected with a plain message ("Could not load that file") | PASS |

## 5. Offline PWA and update

| Check | Result |
|---|---|
| `manifest.webmanifest`: `scope: "./"`, `start_url: "./index.html"`, standalone, portrait, 192 / 512 / maskable 512 icons present with correct pixel sizes | PASS |
| `sw.js` scoped to `/rush-hour/`, cache `rhl-v1.0.0-20261224a`, precaches all 15 shipped files (QA gate: nothing missing on disk, nothing uncached) | PASS |
| Service worker registers, activates and controls the page | PASS |
| With the network off: reload shows Home, level 1 opens and is won by taps, Worlds opens | PASS |
| New-build check runs on load, on `updatefound`, on `visibilitychange`, and on `pagehide` save | PASS (`registration.update()` succeeds; automatic trigger not exercised in an automated test) |
| Delete all removes the offline cache, as the GDD requires | PASS |

## 6. Gameplay checks in a real browser (Chromium via Playwright, 390x844, touch)

- Levels 1 to 12 solved by real taps; win dialog, 3 stars, move count, par, first-clear rewards.
- Stuck state reached by real taps on level 4 (`v3, v1, v4`); banner text, two buttons only, Undo works.
- All eight mechanics solved by real taps at par, with the certificate solution, on intro, mixed and late levels:
  one-way 21, one-way Expert 45, double bus 51, keys 71, frozen 111, mystery 161, multi-stop 211, multi-stop full 225, roundabout 261, roundabout full 290, finale 300. 37 / 37 checks pass.
- Helpers: Extra Slot opens a sixth bay for the try, Belt Shuffle and Passenger Swap work from Pause and show a plain toast. Helpers use earned tokens only; there is no way to buy them.
- HUD shows level, moves, par; bottom bar shows Undo, Restart, Hint with count, Pause.
- Map shows 50 nodes per world with Relaxed / Standard / Expert labels; worlds list shows 6 worlds; daily opens today's puzzle and the archive; Settings toggles (high contrast, etc.) work; delete works; no console or page errors in any run.
- Screenshots for visual review are in `qa-shots/` (home, level 1, win dialog, hint, pause, map, worlds list, daily list, daily game, settings, each mechanic, grayscale, high contrast, stuck, extra slot, about/colour key, shelf art).

## 7. QA gates from `tools/qa.js` (35 / 35 pass)

Safety: no ad network; no analytics/tracking; no payment; no purchase/ad wording; no fingerprinting; no external URLs; no network calls in app code; SW fetch same-folder only; SW version carried.
UI rules: no dark-pattern or account wording; stuck banner has exactly Undo and Restart; no countdown or time pressure; sound and music toggles exist; settings offer export, import, delete, high contrast, reduced motion.
PWA: manifest scope; standalone + portrait; icon files and sizes; manifest icons exist; index.html links manifest/theme/icons; no inline scripts or external assets; SW caches every shipped file.
Colour: unique pattern + unique icon for each colour; art.js draws every pattern and icon; Home colour key builds a swatch for every colour from rules.
Levels: 300 campaign certified/hashed/replayed; six worlds of 50; 36 dailies certified/hashed/replayed; mechanics start on the GDD schedule; intro + 2 practice levels for each mechanic; certificate fields present; no unknown colour.
Size: folder 942 KB (budget: about 10 MB initial load, 200 MB total). No runtime dependencies, no build step; English only; no emoji dependence.

## 8. Not verified here (limits of this environment)

- **Real devices and other browsers.** Only Chromium in a 390x844 phone viewport (and desktop preview renders of the shelf art) was run. Safari, Firefox, Edge, iOS Safari and Android Chrome were not available in this sandbox. GDD gate 10 is therefore only partly checked.
- **Audio output.** All sound and music are generated in code with WebAudio and are wired to taps, boarding, blocked honks and the win motif, and there were no errors. The sound itself was not listened to.
- **Expert tap-forgiveness and 300 ms cancel window.** Implemented in `app.js` (`G.pending`), verified by code reading only, not by an automated tap test.
- **Text scaling to 130%.** Layout uses a fixed phone layout; text zoom at 130% was not exercised.
- **Performance targets** (first playable under ~4 s, 60 fps on a mid-range phone) were not measured on a real phone; level transitions are immediate and the belt loop runs on `requestAnimationFrame`.
- **World lazy-loading.** The GDD allows worlds to lazy-load; this build ships all 300 levels and dailies in one file (493 KB + 66 KB), well inside the 10 MB initial-load budget, so every world is available offline right after first load.

## 9. Deployment status

- The deploy zip is built: `rush-hour-loop-deploy-20261224a.zip` (348 KB, 19 files at zip root: `index.html`, `previews/rush-hour.20261224a.svg`, `rush-hour/**`).
- `deploy/index.html` is the live shelf `index.html` fetched from https://games.bochek.com/index.html on 2026-12-24 (saved as `deploy/live-index.source.html`) with one Rush Hour Loop card added at the end of `.game-grid` and the count changed from "2 games ready to play" to "3 games ready to play". The other two cards are byte-for-byte unchanged. No Arsenal card was present on the live shelf at fetch time; the build script keeps any card that is there.
- **The upload did not happen.** `deploy-keys/deploy-token.txt` does not exist in the project folder, and no `DEPLOY_TOKEN` / deploy key is set in the environment. `tools/deploy.js` refuses to upload without a token and never guesses one. A POST with a wrong token returns `403 {"ok":false,"error":"Forbidden"}`.
- To finish the deploy after the token is available, run `node tools/deploy.js` (with the token saved at `deploy-keys/deploy-token.txt` or set as `DEPLOY_TOKEN`).
