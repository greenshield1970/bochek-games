# Rush Hour Loop: Build Notes

Version 1.0.0 · built 2026-12-24 · for Rudy Bochek

## What is in the folder

| Path | What it is |
|---|---|
| `rush-hour/` | The shipped game folder (942 KB, plain HTML + CSS + JS, no build step, no dependencies). |
| `rush-hour/index.html` | One page, screens: Home, Worlds, Map, Daily (today + archive), Settings, Game (canvas board). |
| `rush-hour/js/rules.js` | The single deterministic rules module (UMD). Used by the browser, the solver, the generator and the verifier. |
| `rush-hour/js/levels.js` | 300 certified campaign levels (`window.RHL_LEVELS`), 493 KB. |
| `rush-hour/js/daily.js` | 36 certified daily puzzles (`window.RHL_DAILY`), start date 2026-12-24, 66 KB. |
| `rush-hour/js/hint.js` | In-browser solver for the Hint button (`RHL.solver.solveFrom`). |
| `rush-hour/js/art.js` | All art drawn in code: patterns, icons, vehicles, tokens, lot, belt, world backdrops and props. |
| `rush-hour/js/audio.js` | All sound generated in code with WebAudio: taps, whoosh, seated pops, soft honk, win motif, gentle music bed. |
| `rush-hour/js/app.js` | Screens, routing, save, input, animation, boosters, settings, export/import/delete, service worker. |
| `rush-hour/css/game.css` | Layout and theme, portrait on phones, centred scaled column on desktop. |
| `rush-hour/sw.js` | Service worker scoped to `/rush-hour/`, cache `rhl-v1.0.0-20261224a`. |
| `rush-hour/manifest.webmanifest`, `icons/`, `favicon.svg` | Own installable app: 180, 192, 512 and maskable 512 icons, all drawn by `tools/make-icons.mjs`. |
| `previews/rush-hour.20261224a.svg` | Shelf card art (16:9, 960x540), drawn in code. |
| `tools/solver.js` | Node solver. Imports `rush-hour/js/rules.js`. BFS for small boards, focused DFS with dead-state memo, full DFS fallback. |
| `tools/generate.js` | Level generator + certifier. Writes certificates into the level files. |
| `tools/verify.js` | Re-solves and replays all 336 levels from scratch. Fails on any mismatch. Run: `node tools/verify.js`. |
| `tools/qa.js` | Static + data QA gates (35). Run: `node tools/qa.js`. |
| `tools/browser-test.js`, `browser-mechanics.js`, `browser-offline.js` | Playwright checks in a phone viewport; screenshots go to `qa-shots/`. |
| `tools/build-deploy.mjs` | Builds `deploy/` and `rush-hour-loop-deploy-20261224a.zip` from the live shelf copy. |
| `tools/deploy.js` | Uploads the zip to the deploy endpoint with `X-Deploy-Token`. Refuses to run without a token. |
| `deploy/live-index.source.html` | The live `https://games.bochek.com/index.html` as fetched on 2026-12-24. |
| `deploy/index.html` | Live shelf + Rush Hour Loop card (3 cards, count updated). |
| `rush-hour-loop-deploy-20261224a.zip` | Ready-to-upload zip, contents at root, 348 KB. |
| `TEST-REPORT.md` | Full test results and limits. |
| `qa-shots/` | Screenshots and raw browser test outputs. |

## What is built

- **Rules:** vehicles sit on a cell grid, rear cell + facing. Cars take 1 cell, vans 2, buses 3, double buses 4. Tapping a vehicle sends it to the lowest-numbered free loading slot, where matching passengers board from the belt front in belt order until full; a full vehicle leaves. Win when belt and lot are empty.
- **All eight mechanics on the GDD schedule** (intro + 2 practice levels each): one-way streets (21), double bus (51), keys and locks (71), frozen vehicles with 2-step cracking (111), mystery passengers (161), multi-stop buses with a second marked stop on the loop (211), roundabout ring (261). All three are in the fixed schedule and were solved in the browser.
- **300 levels in 6 worlds:** Downtown, Airport, School Run, Beach Town, Night City, Snow Day, each with its own palette, backdrop props and music key.
- **Daily puzzle:** one puzzle per day from a certified pool, a calm archive of past days since 2026-12-24, no streaks or missed-day messages. Sundays use the tougher pool.
- **Hints:** the Hint button asks the in-browser solver from the current position. Hints are earned, never sold. Hints can be switched off in Settings.
- **Three earned helpers** (Pause): Extra Slot (one more bay for this try), Belt Shuffle, Passenger Swap. Earned from first clears, 3-star clears, dailies, weekly stars and every 25 total stars. No way to buy anything.
- **Screens:** Home (Continue / Play / Daily Puzzle / Worlds / Settings, plus a collapsed "About this game" with how-to-play and a color key), Worlds, Map (50 nodes, stars, tier labels), Daily, Settings (sound, music, honk, belt motion, reduced motion, high contrast, hints, export / import / delete, version), Game, Win summary (stars, moves vs par, time, Next / Replay / Map), Pause dialog with helpers and sound toggles. The stuck state offers only Undo then Restart.
- **Input:** mouse, touch and keyboard. Board: arrow keys pick a vehicle, Enter moves it. Global keys: U undo, R restart, H hint, Escape pause/close.
- **Accessibility:** every colour carries pattern + icon on vehicles and passengers; high contrast and reduced motion toggles; larger arrows in high contrast; belt front always at the yellow gate; numbers on bays; seat pips on parked vehicles; mystery passengers show pattern + `?` until the front.
- **Offline:** service worker precaches the whole game; after first load everything works with no network. Update check on load, on returning to the tab, and the service worker activates a new cache version on the next open.
- **Saves:** progress and session in IndexedDB, settings in localStorage; export downloads one JSON file; import checks the app name and version; delete wipes progress, settings, session, dailies and the game caches.
- **Privacy:** no network calls after load, no accounts, no analytics, no ads, no payment code.

## Deviations and stubs (compared with the GDD)

- **World lazy-loading is not used.** All 300 levels and dailies ship in two small files (493 KB + 66 KB), so everything is offline right after the first load. Total folder is 942 KB, far under the 10 MB budget.
- **Home has a collapsed "About this game" panel** in addition to the five menu buttons. It holds the GDD page copy, how-to-play and the colour key. It is closed by default.
- **Daily archive starts at 2026-12-24** and lists days from then to today. The pool has 36 puzzles and cycles (`pool[day % 36]`) after that; Sunday picks from the Expert pool.
- **Audio was not auditioned.** All sounds are original WebAudio synthesis and run without errors, but nobody has listened to them in this environment.
- **Help / onboarding:** the first two levels use the subtle lift-shadow hint on movable vehicles (GDD); there is no separate tutorial screen, by design of the GDD screen list.
- **No level editor** (post-launch scope).

## Test results (details in TEST-REPORT.md)

- `node tools/verify.js --quiet`: 336 / 336 levels certified, re-solved and replayed to a win.
- `node tools/qa.js`: 35 / 35 gates pass (no ad/payment/analytics/tracking code, no external network, PWA scope and icons, pattern+icon table, certificates, schedule, size, wording).
- Browser (Chromium 390x844 phone viewport): core flow 28 / 28, mechanics 37 / 37, offline and saves 20 / 20, zero console or page errors.
- Not covered: real phones, Safari / Firefox / Edge, listening to audio, 130% text zoom, Expert tap-forgiveness by automated tap (code path exists), real-device performance.

## Deployment

- The zip is ready. The shelf card is built from the live `index.html` fetched on 2026-12-24, with one Rush Hour Loop card added; the ChessStrategia and Prism Vault cards are unchanged.
- **Not uploaded yet:** the deploy token is not available in this folder or the environment. Once `deploy-keys/deploy-token.txt` exists (or `DEPLOY_TOKEN` is set), run:

  ```
  node tools/build-deploy.mjs   # rebuilds from deploy/live-index.source.html
  node tools/deploy.js          # POSTs the zip to deploy-games-4c7a91.php with X-Deploy-Token
  ```

- If the WW2 Tank card has appeared on the live shelf before deploying, fetch the live `index.html` again into `deploy/live-index.source.html`, then run `node tools/build-deploy.mjs`; the script adds the Rush Hour card after the existing cards and counts them right.
- After upload, check `https://games.bochek.com/rush-hour/` loads, the shelf shows the new card, and the other two cards still open.
