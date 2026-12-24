# Arsenal: WW2 Tank Factory — build report

Date: December 24, 2026. Version: **v1.2.1** (Rudy's post-play feedback pass on top of the live v1.2.0). GitHub branch: `arsenal-release` in `greenshield1970/bochek-games`.

## 1. Status at a glance

| Item | State |
| --- | --- |
| Game build (`arsenal/`) | **v1.2.1**, 20 files, same folder layout and manifest, same service-worker shell list (cache name bumped to `arsenal-v1.2.1`). Plays end to end offline. |
| Engine QA (`tests/engine.test.cjs`) | **328 passed, 0 failed** |
| Browser QA (`tests/browser.qa.cjs`) | **157 passed, 0 failed** (headless Chromium, 390×844 phone size) |
| Deploy pack (`node tools/pack.cjs`) | **0 failed**. Zip: `dist/arsenal-site-20261224.zip` (140.1 KB, 22 files + 4 folders, sha256 `9a313a1df6875b6f3d67605f189d75172769438b0e070b00b9b46cd44cccc2e8`) |
| GitHub branch | Pushed to `greenshield1970/bochek-games` branch `arsenal-release` as one new commit on top of `3ca260c73678b34df3d5fc82bd71702effdba6ba` (v1.2.0; 13 files: `BUILD_REPORT.md` + 12 changed files in `arsenal/`; section 8) |
| Deploy to games.bochek.com | **NOT DONE.** The live site was not touched by this pass. v1.2.0 is live because the user uploaded `arsenal/` only; the live menu was not touched. |
| Untouched on purpose | root `index.html` of the live shelf, `site/index.html`, `previews/`, the menu files, `arsenal/manifest.webmanifest`, `arsenal/js/art.js`, `arsenal/js/factory-view.js`, icons, folder layout, service-worker shell list (only version + cache name changed), root menu files |

## 2. What changed in v1.2.1 (Rudy's feedback)

Each item is a rule Rudy set after playing v1.2.0. Each is closed and has the test that proves it.

### 2.1 Steel mill: no cap that stops steel output (GDD §7) — CLOSED
- **Cap raised to 40 levels** (`SIM.MAX_MILL` 5 → **40**), and the **rail yard to 20 levels** (`SIM.MAX_RAIL` 5 → **20**, steel store 120 + 80 × level, max **1,720**). Neither cap can be reached in normal play before the cost curve does its usual job, so steel can never become the wall that ends a run.
- **Cost ladder unchanged**, as asked: steelworks `round(220 × 1.85^level)` ($220, 407, 753, 1,393, 2,577, 4,767, 8,820, …); rail yard `round(180 × 1.9^level)` ($180, 342, 650, 1,235, 2,346, 4,457, …).
- **Output keeps pace at high levels**: `steelRate = 0.7 × level + 0.02 × level²` steel/s. Lv 1 0.7, Lv 5 **4.0**, Lv 6 4.92, Lv 10 **9.0**, Lv 25 **30.0**, Lv 40 **60.0** steel/s. A fully upgraded Maus line (Mk III, stations tier 5) eats **4.9 steel/s**: mill Lv 10 runs one, Lv 25 runs six.
- **Next mill level and cost are always visible** in the Works panel: a grey line (`#fx-next-mill`, `Next steelworks: level N of 40 · rate · $cost`) stays on screen even when the card is hidden by the affordability rule; the card itself shows the rate and the next level ("Upgrade to Lv N", note "Next: level N makes X steel/s"), and the level 40 top shows "Top level reached".
- **Proof**: engine §5 — first five costs unchanged ($220/407/753/1,393/2,577), Lv 5 rate 4.0, next $4,767, Lv 6 buys for $4,767 and makes 4.92, rates Lv 0/1/5/10/25/40 = 0/0.72/4/9/30/60, Lv 39 → Lv 40 buys (60.0/s) and only then refuses (`code === 'max'`), trickle 40 + 4.0/s × 10 s = 80, Maus max-line steel draw 4.9/s covered by Lv 10 and 6× by Lv 25, rail ladder reaches Lv 20 (store 1,720) with the old first five costs and the clamp at 1,720. Browser §1 — grey line "Next steelworks: level 1 of 40 · 0.7 steel/s · $220", card "Level 0 of 40 · 0.0 steel/s", "Upgrade to Lv 1", "Steelworks next level · $220"; browser §4 (Ch. 4 fixture at Lv 5) — card/grey line "Level 5 of 40 · 4.0 steel/s", "Next steelworks: level 6 of 40 · 4.9 steel/s · $4,767", tap buys Lv 6 → "Level 6 of 40 · 4.9 steel/s", next line "level 7 of 40 · 5.9 steel/s · $8,820", button "Upgrade to Lv 7".

### 2.2 Research tree hides models until the previous model has Mk I (GDD §13, §14, §16) — CLOSED
- `renderResearch` now filters each class tree: a model is in the DOM only if it has no predecessor (`PREV` is null) or its predecessor's `research.done` is at least 1. **Hidden, not greyed out**; the tree-note, How-to-Play item and research card count chips follow the visible list.
- At the start: Armor shows only **Panzer II** (the free Chapter 1 model); Air shows only **Hurricane** (first model, "Chapter 2" locked card); Naval shows only **Type VII** (first model, "Chapter 3" locked card). After Panzer II Mk I: Armor shows Panzer II + T-26, BT-7 still absent.
- **Proof**: browser §2 — start armor cards = 1 (Panzer II), no T-26/BT-7/Maus text and no `[data-id="t26"]` node; after Panzer II Mk I cards = 2 (Panzer II, T-26), no BT-7 text/node; air = 1 card (Hurricane, Chapter 2, no `bf109` node); naval = 1 card (Type VII, Chapter 3, no `gato` node). Engine §10 scans the updated tree-note/How-to-Play wording.

### 2.3 Unlock prices: only the first model of the first factory is free (GDD §14) — CLOSED
- **Only the Panzer II blueprint is free** (`rcost === 0`). Every other blueprint costs cash inside its GDD chapter range: e.g. T-26 $500, M3 Lee $15,000 (first Ch. 2 tank), Tiger I $80,000 (first Ch. 3 tank), Comet $400,000 (first Ch. 4 tank), Hurricane $41,500 (first aircraft, Ch. 2), Type VII $282,500 (first ship, Ch. 3), F-86 $1,000,000 (first jet, Epilogue), MiG-15 $2,500,000.
- **Every blueprint costs more than the Mk III of the model before it in its tree**: GDD tier costs are 1.8× steps, Mk III = `round(1.8 × round($10 of 1.8 × price))`. The linear-per-chapter research curve already clears every Mk III floor (lowest margins: Ch. 1 T-26 $500 vs Panzer II Mk III $396; later models clear by 3–100×), so no GDD research cost/time range was broken. A guard in `data.js` (`lockBlueprintLadder`) lifts any future edit that would fall below the floor, and `checkRoster()` now reports the rule as an error.
- **Proof**: engine §1 — free blueprints = `panzer2` only; every blueprint > previous Mk III for all 70; first models of later factories/classes (M3 Lee > M3 Stuart Mk III, Hurricane > M3 Lee Mk III, Type VII > B-17 Mk III, Tiger I > M18 Mk III, Comet > Chi-Nu Mk III, F-86 > Me 262 Mk III); `checkRoster()` clean.

### 2.4 Sale prices rise with every later model (GDD §14) — CLOSED
- **Unit prices now rise strictly down every class tree**; since market price stays `round(1.6 × cost)` at all three marks (GDD), **market price and margin per vehicle rise too**. 40 rows re-priced, 30 rows already rising were left alone, and the **GDD representative rows keep their exact costs and sale prices**: Panzer II $120 / $192 / margin $72; Matilda $300 / $480; T-34/76 $900 / $1,440; M4 Sherman $1,050 / $1,680; Tiger I $3,400 / $5,440; M26 $7,500 / $12,000; P-51 $4,200 / $6,720; Bismarck $300,000 (contract-only prestige, market $480,000).
- Tanks (price $): 120, 140, 155, 170, 220, 300, 360, 380, 420, 450, 480, 700, 900, 960, 1000, 1025, 1050, 1150, 1300, 1450, 3400, 3700, 4100, 4500, 5000, 5600, 6200, 6600, 7000, 7150, 7250, 7400, 7500, 7900, 8300, 8700, 9100, 9500, 10400, 11000.
- Aircraft ($): 800, 830, 860, 900, 950, 1000, 1050, 1400, 1600, 1800, 4200, 4400, 4600, 6500, 8000, 9000, 14000, 15000. Ships ($): 9000, 11000, 14000, 22000, 24000, 42000, 48000, 300000, 310000, 330000, 360000, 390000.
- **Proof**: engine §1 — down every tree each later model has higher price, higher market price and a bigger margin; market = round(1.6 × cost) at marks 1/2/3 for all 70; GDD anchor rows exact; `checkRoster()` checks all three rules as errors. Browser §2/§5 — Panzer II $192 / $72, Char B1 market $605 with France +5%, Panzer II unchanged $192.

### 2.5 "All games" link back to the menu (charter URL exception; GDD §2, §19) — CLOSED
- One small link to `https://games.bochek.com/` in three places: the **title screen** link row (`.linkbtn--allgames`), the **in-game top bar** (`.hud-games`, 42 px tall pill left of the Settings button, present on every tab), and **Settings → About** (`All games`). No `target="_blank"`; same tab.
- **Easy to find on a phone, not covering the factory view**: the HUD link sits inside the top bar; the browser test checks it is visible, in the 390 px viewport, ≥ 42 px tall, hit-testable at its centre, and that the top bar's bottom is above the factory canvas top. At ≥ 820 px the top-bar grid becomes `auto 1fr auto auto`.
- **Charter kept**: `https://games.bochek.com/` is the only outside URL in the whole game folder (1 occurrence in `ui.js`, 2 in `index.html`); the service worker still ignores cross-origin requests. `tools/pack.cjs` allows this one URL in game files and nowhere else.
- **Proof**: engine §10 — URL scan finds nothing except the menu link; title + HUD anchors exact; Settings link exact; one occurrence in `ui.js`; no frames or new-tab links. Browser §0 — title link visible/tappable inside the phone viewport; §1 — HUD link href/text/height/centre hit-test, top bar bottom ≤ canvas top, and only 2 external anchors on the page, both the menu link; §7 — Settings link present. Pack — URL scan over staged files passes with the same allowlist.

### 2.6 Which GDD rules these four changes touch (ranges kept)
| Change | GDD rule | How the numbers stay inside |
| --- | --- | --- |
| 1. Steelworks ladder | **§7** (steel soft resource, steelworks + rail upgrades), **§16** (affordability: cards only when affordable within ~15 min income) | Cost ladders unchanged ($220 × 1.85^level; $180 × 1.9^level; lot $72/+60); only the caps (40 mill / 20 rail) and the high-level rate term are new. The next-mill line is shown outside the card grid so the affordability rule for cards still holds. |
| 2. Hidden research models | **§13** (roster and tree order; GDD said locked vehicles were browsable — Rudy's new rule overrides that for the next model), **§14** (research gated by the previous model), **§16** (research view) | No vehicle, price, cost or gate changes from this item; it is a visibility filter (`PREV` + `done >= 1`). First model of each tree stays visible. |
| 3. Blueprint prices | **§14** (research cost/time curve per chapter; first blueprint free only Panzer II; Mk III threshold; 1.8× tier cost) | Every blueprint stays inside its chapter range: Ch1 $0–4,000 / 30 s–5 min, Ch2 $15k–60k / 15 min–2 h, Ch3 $80k–350k / 2–8 h, Ch4 $400k–1.5M / 8–24 h, Epilogue $1M–2.5M / 12–36 h. T-26 $500 / 60 s is the tightest Ch1 row and still clears Panzer II Mk III $396. Research times are unchanged. |
| 4. Rising sale prices | **§14** (representative economics rows; market = 1.6 × unit cost; margin grows down the line) | All representative rows kept exact (list in 2.4); only non-anchor rows moved, each still `round(1.6 × cost)` market at Mk I/II/III. |
| 5. All games link | **§2 / §19** (charter: no outside URLs) — one explicit exception for the games menu; **§18** (offline shell) | One URL only, in-shell anchors, no external assets or requests; SW cache bumped to `arsenal-v1.2.1`; offline reload still passes. |

### 2.7 Supporting changes in the same pass
- **Version bump**: `BUILD '1.2.1'`, `VERSION_LABEL 'v1.2.1'`, `sw.js VERSION '1.2.1'`, cache `arsenal-v1.2.1`, `styles.css?v=1.2.1`, title label `v1.2.1`; same 20-entry SW shell list and 11 scripts.
- **Text**: tree-note ("A model stays hidden until the model before it in this tree has its Mk I blueprint…"), How-to-Play items 1 (research/blueprints) and 4 (steelworks 40 levels, rail 20 levels), steelworks buy toast ("Steelworks level N of 40…").
- **Engine helpers**: `steelRateAt(level)` exported next to `steelRate(state)`.
- **CSS**: title link anchor colour, `.hud-games` pill, `.mill-next` grey line, wide top-bar grid.
- **Pack script**: `tools/pack.cjs` URL allowlist now accepts `https://games.bochek.com/` in game files (still refuses anything else, and still accepts the shelf's `https://chessstrategia.bochek.com/` in the root `index.html`).
- **Tests**: engine 315 → **328** checks (13 new, 7 updated for the new caps/version), browser 146 → **157** checks (11 new, 4 updated). 48 h catch-up fixture still passes (two maxed lines, 691,200 steps).

## 3. Still open or approximate

1. **Naval builds are not slipway-staged.** A warship line has the four GDD stations (Keel, Hull, Guns, Fitting out at 25% each) and needs its full work time, but any number of naval lines can build at once (limited only by power and crew, like tanks), and materials are charged once per vehicle when it is sold or delivered, not in stages.
2. **Per-vehicle numbers are tuning data.** The GDD names the 70 vehicles and gives the rules and the Panzer II row (and the Mk II/Mk III points); the other 69 rows (work time, price, steel, line cost, research cost/time) are this build's numbers, set inside the GDD chapter cost/time ranges. In v1.2.1, 40 unit prices were raised so every later model costs, sells and earns more than the earlier ones, while keeping the GDD representative rows exact.
3. **The steelworks cost ladder is exponential by design** (unchanged at $220 × 1.85^level). Levels are purchasable to 40, but the cost at Lv 15 is $2.24M and at Lv 20 is $48.5M, so in practice the cost curve (not the cap) limits how far a player goes; Lv 10–15 (9–15 steel/s) already covers several maxed lines.
4. **Economy gates are tuning targets.** Chapter prices ($50,000 / $450,000 / $2,500,000), line costs (e.g. Panzer III $5,500, line 2 $12,000), station cost base (5% of line cost) and power/crew ladders are set by this build within the GDD formulas. With Rep removed, chapter gates are cash only (plus the Chapter 4 research gate for the Epilogue).
5. **Station tiers 4–5 have no extra artwork.** Tiers 1–5 are fully modelled in time, cost and power; vehicle art has three drawings keyed to the model tier.
6. **Lend-Lease weighting and pay are our tuning.** The 1.4–1.8× range, 2–3 types, 20–60 total and 12–48 h are the GDD's; the exact per-offer weighting toward older models is this build's choice.
7. **Prestige Commission gives 1 vehicle** (GDD range 1–2) for one of the 8 prestige vehicles, pays 3–5× unit value, window 3–7 days; offered from Chapter 4 when one of them is researched.
8. **Old v1.1 saves lose old-roster vehicles** during migration (ids not in the GDD roster are dropped, no cash compensation).
9. **48 h catch-up was measured only on this VM** (1,336 ms for two lines, 691,200 steps; under the 5,000 ms test limit).
10. **Not tested live**: the deployed site, the live shelf, real iPhone Safari / Android Chrome, home-screen install, the update bar. The staged `site/index.html` is the older 3-card copy and was left alone as instructed.
11. **Idle catch-up granularity** stays at the 0.25 s simulation step for live and offline (parity proven by TC-1…TC-4); correct, not optimised further.
12. **The All games link navigates in the same tab.** Tested for presence, href, visibility, tap size and that it does not cover the canvas; the actual navigation to games.bochek.com was not followed in the test (it would leave the game).

## 4. Key numbers in v1.2.1

- Start: $1,500 cash, 40 steel (cap 120), 4 power (supply 4), 8 workers, 1 research slot, Armor Works line 1 open, Chapter 1 (1939).
- Roster: 40 tanks (Ch 10/10/9/11), 18 aircraft (8/6/2/2), 12 ships (6/6); nations Germany 20, USSR 12, USA 19, UK 13, Japan 5, France 1.
- Panzer II: price $120, work 20 s, line cost $3,500, steel 5, research free / 30 s, market $192, margin $72, cycle 6.0 s (Hull bottleneck, 6 s = 30%), Mk I art. Mk II: research $220 / 45 s, work 13.33 s, cycle 4.0 s with full crew; Mk III: $396 / 68 s, work 8.89 s.
- Research: only Panzer II free; blueprint costs rise strictly and sit in the GDD chapter ranges; every blueprint > previous model Mk III; T-26 $500 / 60 s, M3 Lee $15,000, Hurricane $41,500, Tiger I $80,000, Type VII $282,500, Comet $400,000, F-86 $1,000,000, MiG-15 $2,500,000.
- Prices: see the full tank/aircraft/ship lists in 2.4; market = round(1.6 × price); GDD anchors kept (Matilda $300, T-34 $900, Sherman $1,050, Tiger I $3,400, M26 $7,500, P-51 $4,200; market $480 / $1,440 / $1,680 / $5,440 / $12,000 / $6,720).
- Stations: Hull/Turret/Engine/Final assembly 6+6+4+4 s; Aircraft Airframe/Engine-fitting 60/40; Naval 4 × 900 s for a 3,600 s ship. Station tier 2/3/4/5 costs $175/$315/$567/$1,021 (Panzer II), each ×1.5 output; retool 25% of new line cost; station tier cap 5.
- Tank thresholds: chapter 2 $50,000, 3 $450,000, 4 $2,500,000, Epilogue free after 19/19. Line 2 $12,000.
- Steel lot $72 / +60; **steelworks $220 × 1.85^level, max level 40, rate 0.7 × level + 0.02 × level² steel/s (Lv 1 0.7, Lv 5 4.0, Lv 10 9.0, Lv 40 60.0)**; **rail yard $180 × 1.9^level, max level 20, +80 cap (max 1,720)**; powerhouse $160 × 1.55^level (max 8, +4 supply); hire $70 × 1.17^hire (+4); training $500 × 2^level (max 5, +1% price each).
- Contracts: 4 offers, refresh 150 s, max 3 active. Army 10–40 / 6–24 h / 1.3–1.6×; Lend-Lease 20–60 / 12–48 h / 1.4–1.8× / 2–3 types; Rush 5–15 / 1–4 h / 2.0×; Prestige 1 / 3–7 d / 3–5× + museum credit.
- Museum bonus +5% for a complete nation (Char B1 $576 → $605).
- Save keys `arsenal.save.v1`, `arsenal.save.backup.v1`, `arsenal.settings.v1`; service worker cache `arsenal-v1.2.1`, 20 shell entries; build `1.2.1`, label `v1.2.1`.
- Outside URL: `https://games.bochek.com/` only (title, HUD top bar, Settings).

## 5. Test results (run on December 24, 2026)

### `node tests/engine.test.cjs` — 328 passed, 0 failed
Sections and check counts (all pass):
1. **GDD roster (70 vehicles)** — 25 checks: class/chapter counts, numbering, named vehicles, prestige set, nations, works, spec rows, factory order, old tooling gone, **v1.2.1: only Panzer II blueprint free, every blueprint > previous Mk III, first models of later factories/classes, prices/market/margins rise down every tree, market = round(1.6 × cost), GDD anchor rows exact**.
2. **Chapter order and unlock (GDD 8)** — 27 checks.
3. **Museum by nation (GDD 9)** — 30 checks.
4. **Stations, tiers, bottleneck, retool (GDD 5/14)** — 43 checks.
5. **Research curve, resources, upgrades, exact 1.8× tiers (GDD 7/14)** — 70 checks: Panzer II row, $220/$396, 45/68 s, curve ranges, PREV chain, two slots, steel/rail/power/hire/training ladders and caps, power and crew shortfall order and floors, **v1.2.1 steelworks to Lv 40 with unchanged first-five costs, rate formula, Lv 39→40 purchase, trickle, Maus max-line draw; rail to Lv 20 and 1,720 clamp**.
6. **Contracts (GDD 6)** — 39 checks.
7. **Sale yard and market sales** — 10 checks.
8. **Save/load, validation, legacy migration** — 29 checks (migrated saves run in v1.2.1).
9. **Idle simulation TC-1…TC-5 (GDD 15)** — 27 checks: live/offline parity, 12 h full, 48 h taper, 72 h/200 h stop, yard full away, 48 h catch-up 1,336 ms (limit 5,000 ms in test).
10. **Static scan** — 24 checks: 11 scripts, 20 shell entries, CSS/SW/build version 1.2.1, manifest unchanged 3 icons, no Rep, no dead actions, **only outside URL is the All games link (title + HUD + Settings), no frames/new-tab links**, charter terms absent.
11. **Games shelf** — 4 checks against the staged `site/index.html` (older 3-card copy; NOTE only).

### `node tests/browser.qa.cjs` — 157 passed, 0 failed
Headless Chromium at 390×844 (phone, touch), local server on 3001, offline session, desktop shelf session.
- **§0 Title**: v1.2.1, Start Shift, canvas drawn, New Game hidden; **All games link on the title screen: href `https://games.bochek.com/`, text "All games", visible, inside the phone viewport, tappable size, no new tab**.
- **§1 New game**: no pop-up; four tabs; HUD only Cash $1,500 $0/h; no Rep; **HUD All games pill: href/text, 42 px tall, inside viewport, hit-testable at centre, top bar bottom above the factory canvas top; only 2 external anchors on the page, both the menu link**; museum label; badge; next-finish "none"; hint; line-2 chip; 7 works chips; affordability; **steelworks card "Level 0 of 40 · 0.0 steel/s", "Upgrade to Lv 1", "Steelworks next level · $220", note "Next: level 1 makes 0.7 steel/s"; grey line "Next steelworks: level 1 of 40 · 0.7 steel/s · $220"**; next-works panel.
- **§2 Research + first vehicle + stations**: three class trees; **armor tree shows 1 card (Panzer II) at start, no T-26/BT-7/Maus in the DOM; after Panzer II Mk I → 2 cards (Panzer II, T-26), BT-7 still hidden; air tree 1 card (Hurricane, Chapter 2); naval tree 1 card (Type VII, Chapter 3)**; free Panzer II blueprint; 31 s later line builds Panzer II; 4 Army offers; Panzer II Mk I numbers ($192, $72, 5 steel, 6.0 s); 4 station rows, Hull bottleneck, tier upgrade $175, power warning; first-example flow.
- **§3 Sale yard**: full/empty behaviour, Sell all "+$288 after materials", auto-sell toggle.
- **§4 Contracts + Ch. 4 fixture**: 4 cards, Pass, accept, badge, next-finish; Army, Lend-Lease mixed, Rush, Prestige Commission; active list; **Works panel at Lv 5: "Level 5 of 40 · 4.0 steel/s", next line "level 6 of 40 · 4.9 steel/s · $4,767", tap buys Lv 6 → "Level 6 of 40 · 4.9 steel/s", next line "level 7 of 40 · 5.9 steel/s · $8,820", button "Upgrade to Lv 7"**; airfield line 2 rows + picker text; Factory 2 4 rows.
- **§5 Chapters + museum**: $50,000 held → Chapter 2 card → buy → opens; Mk II fixture 4.0 s cycle; museum galleries, France complete $605 / Panzer II $192.
- **§6 Shift reports**: 5 min none; 1 h 02 m report; 6 h yard full; 72 h capped report + formula.
- **§7 Settings**: formula verbatim, title + v1.2.1, no Rep; **All games link to `https://games.bochek.com/` present**; export/import; damaged-save fallback.
- **§8 Persistence**: Continue Shift, same cash; delete save + backup.
- **§9 Service worker**: installs; cache `arsenal-v1.2.1`; offline reload loads shell, data, `ROSTER.length === 70` and QA hooks.
- **§10 Shelf** (staged copy): 3 cards, `arsenal/` card + preview SVG 960×540, known staging 404s only; NOTE that the live shelf was not touched.
- **Errors**: 0 console or page errors in any session.

### `node tools/pack.cjs` — 0 failed
- Stages `deploy/`: `index.html` (from `site/index.html`), `previews/arsenal.20261224b.svg`, `arsenal/**` (20 files). 22 files + 4 folders.
- Checks card markup, shell coverage, manifest/icons, **URL scan (All games link is the only outside URL allowed in game files)**, no ad/purchase/analytics terms, unzip round trip.
- Zip `dist/arsenal-site-20261224.zip`: 22 files, 4 folders, **140.1 KB** (143,465 bytes), sha256 `9a313a1df6875b6f3d67605f189d75172769438b0e070b00b9b46cd44cccc2e8`.

### What was NOT tested
- The live site (games.bochek.com), the live shelf, the deploy endpoint. Not deployed by this pass.
- Following the All games link out to games.bochek.com (presence, href, visibility and tap target are tested).
- Real iPhone Safari / Android Chrome, home-screen install, touch feel.
- The update bar with a newer build on a server.
- Long human play sessions; balance was tuned with the engine tests.

## 6. How to upload from the branch

The branch root is the deploy root: `index.html` (shelf page), `previews/arsenal.20261224b.svg`, `arsenal/**` (20 files), `BUILD_REPORT.md`. Other folders from `main` are inherited and untouched. The live 4-card shelf is not in this repository copy of `site/index.html`.

1. `node tools/pack.cjs` rebuilds `deploy/` and `dist/arsenal-site-20261224.zip` from `site/index.html`, `previews/` and `arsenal/`.
2. With a deploy token set as the project secret `DEPLOY_TOKEN` (or in `deploy-keys/deploy-token.txt`): `node tools/pack.cjs --deploy`. It POSTs the zip to `https://games.bochek.com/deploy-games-4c7a91.php` with header `X-Deploy-Token`; the script never prints the token. Note: the staged `site/index.html` is the older 3-card shelf; to keep the live 4-card shelf, upload only `arsenal/**` and skip the root `index.html` overwrite (as the user did for v1.2.0).
3. Check live: `https://games.bochek.com/arsenal/` and `https://games.bochek.com/`. Optional: `STRICT_SHELF=1 BASE=https://games.bochek.com/arsenal/index.html SHELF=https://games.bochek.com/ node tests/browser.qa.cjs`.

## 7. Files

Changed in this pass (13 files pushed):
- `arsenal/index.html` — v1.2.1, `styles.css?v=1.2.1`, title All games link, HUD All games pill.
- `arsenal/sw.js` — `VERSION = '1.2.1'`, cache `arsenal-v1.2.1`, `styles.css?v=1.2.1`; same 20-entry shell list.
- `arsenal/styles.css` — `.hud-games`, `.linkbtn` anchor, `.mill-next` grey line, wide top-bar grid.
- `arsenal/js/data-core.js` — build 1.2.1, `MAX_MILL 40`, `MAX_RAIL 20`.
- `arsenal/js/data-tanks-axis.js`, `data-tanks-allies1.js`, `data-tanks-allies2.js`, `data-air.js`, `data-sea.js` — 40 unit prices raised so every later model sells for more; GDD anchor rows unchanged.
- `arsenal/js/data.js` — blueprint ladder guard (`lockBlueprintLadder`), new `checkRoster()` rules (free blueprint, Mk III floor, rising price/market/margin).
- `arsenal/js/engine.js` — `steelRateAt` (`0.7 × level + 0.02 × level²`), `steelRate`, export.
- `arsenal/js/ui.js` — research tree filter (`visibleTree`), tree-note + How-to-Play text, steelworks card next-level text, `#fx-next-mill` grey line + live update, Settings All games link, steelworks toast.
- `BUILD_REPORT.md` — this file.

Unchanged this pass (8 files in `arsenal/`): `manifest.webmanifest`, `js/art.js`, `js/factory-view.js`, `favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`.

Not changed: root `index.html`, `site/index.html`, `previews/`, the menu files, `main` branch, live server.

Also in the workspace (not part of the branch commit beyond what is listed): `tests/engine.test.cjs` (328 checks), `tests/browser.qa.cjs` (157 checks), `tools/pack.cjs`, `deploy/`, `dist/arsenal-site-20261224.zip`, `reference/`.

## 8. GitHub branch `arsenal-release`

- Repo: `greenshield1970/bochek-games` (public). Base: `main` (untouched).
- Branch tip before this pass: `3ca260c73678b34df3d5fc82bd71702effdba6ba` (v1.2.0 release, on top of `63b8908c8bce96f552548d9a435fa550ca0720c2`, with v1.1.0 tip `3919b17c5647151c66faeb53db3c0eed02a827dc` below it).
- This pass adds **one commit on top** with 13 changed files: `BUILD_REPORT.md`; `arsenal/index.html`; `arsenal/sw.js`; `arsenal/styles.css`; `arsenal/js/data-core.js`; `arsenal/js/data-tanks-axis.js`; `arsenal/js/data-tanks-allies1.js`; `arsenal/js/data-tanks-allies2.js`; `arsenal/js/data-air.js`; `arsenal/js/data-sea.js`; `arsenal/js/data.js`; `arsenal/js/engine.js`; `arsenal/js/ui.js`.
- No other file on the branch was touched (root `index.html`, `previews/arsenal.20261224b.svg`, the 8 unchanged files in `arsenal/`, and the menu files keep their previous blobs).
- No token is stored in any file. No deploy was run. No live file was changed.
