# Arsenal: WW2 Tank Factory — build report

Date: December 24, 2026. Version: v1.1.0 (GDD alignment pass). GitHub branch: `arsenal-release` in `greenshield1970/bochek-games`.

## 1. Status at a glance

| Item | State |
| --- | --- |
| Game build (`arsenal/`) | v1.1.0, 20 files, checked against `gdd.md`. Plays end to end offline. |
| Engine QA (`tests/engine.test.cjs`) | **160 passed, 0 failed** |
| Browser QA (`tests/browser.qa.cjs`) | **97 passed, 0 failed** (headless Chromium, 390×844 phone size) |
| Deploy pack (`node tools/pack.cjs`) | **0 failed**. Zip: `dist/arsenal-site-20261224.zip` (129.6 KB, 22 files, sha256 `9e01b29ac8a73900a0243881e19afc359ed3e050bc95624df3a9f77b667c55ff`) |
| GitHub branch | Pushed to `greenshield1970/bochek-games` branch `arsenal-release` (one commit on top of `main`, 23 files; section 8) |
| Deploy to games.bochek.com | **NOT DONE.** The live site was not touched. |
| Live site check | Not verified live: games.bochek.com returns HTTP 401 "Security Verification" from this machine. |

## 2. What changed after checking `gdd.md`

`gdd.md` (28.6 KB) was read in full. Sections 2, 15, 16 and 19 were treated as hard rules; sections 6, 9, 14 and 17 were also checked. Changes made in v1.1.0:

### 2.1 Monetization (GDD 2) — already matched
No ads, no ad code, no purchases, no coin packs, no subscriptions, no analytics, no tracking, no outside URLs, no network calls after load, one currency, save on the device only. Now the one-pop-up rule is also true (see 2.4).

### 2.2 Economy and numbers (GDD 14, 6)
- **Market price is fixed at 1.6× unit cost.** The old ±8% market swing is gone. Panzer II: cost $120, sale $192, margin $72.
- **Unit cost is charged at sale.** Cash rises by the margin ($72 for a Panzer II); the shift report records the $192 as gross sales and the $120 as materials. Cash never goes negative.
- **Panzer II:** 20 s work time, 30 s free research, $120 / $192 / $72. First line is open at the start. Start cash is $1,500 = GDD's $5,000 minus the $3,500 first line.
- **Second line:** Panzer Works line 2 now costs $12,000 (line 3 $60,000). The start-screen second-line chip is disabled and reads "Need $10,500 more · $12,000".
- **Tiers:** market price is now the same for every mark; each mark is 1.5× faster (20 s → 13.3 s → 8.9 s work; 5.0 s → 3.3 s → 2.2 s cycle); each tier costs 1.8× the tier below (cost factors 2.2 / 3.96 of base price, rounded to $10; Panzer II Mk II $260, Mk III $480 — 1.85× because of $10 rounding). Museum marks count when a mark is built.
- **Research slots are free:** 1 slot at start, 2 from Chapter 2, 3 from Chapter 4. The paid slot upgrade ($850 / $7,500) is removed.
- **Research:** first research (Panzer II blueprint) is free and takes 30 s; Mk II research $260 / 51 s; Mk III $480 / 78 s.
- **Chapters:** titles now follow the GDD: First Steel, War Widens, Heavy Metal, Last Offensives, Epilogue · Cold War Dawn.
- **Contracts (GDD 6):** names are Army Order, Rush Order, Lend-Lease, Prestige Commission. Pay multiples: 1.5×, 2.0×, 1.6×, 3.5× the fixed market price. Sizes and windows: Army 10–40 vehicles in 6–24 h; Rush 5–15 in 1–4 h; Lend-Lease 20–60 in 12–48 h; Prestige Commission 1–2 in 3–7 days. Pay per vehicle plus a completion bonus; expiry costs no cash and no Rep.

### 2.3 True idle (GDD 15)
- **Offline rates:** 100% for the first 12 h, 50% from 12 h to 48 h (applied as slower station cycles inside the same simulation), then production pauses. Nothing is lost past 48 h.
- **The away window is stored in the save** (`awaySec`). Chunked catch-up calls and reloads inside the same absence keep the 12 h / 48 h taper; a live step resets it.
- **Speed:** 48 h catch-up with two Mk II lines takes about 0.4 s on this machine (GDD 18 target: under 3 s). The museum bonus scan is cached per revision.
- **Sale yard (new):** a finite, upgradeable number of vehicles. Base 4 spaces; +4 per upgrade, 4 upgrade levels (max 20 spaces), cost $500 × 2.1^level ($500, $1,050, $2,205, $4,631). Finished vehicles wait in the yard, visible with their art, name, mark and market price, when auto-sell is off. Auto-sell is on by default and can be switched off in the yard panel; switching it on sells what is parked.
- **When the yard is full** (and auto-sell is off, and no active order takes the vehicle), the vehicle waits at final assembly: the line pauses, nothing is lost, the line pill reads "Yard full · paused at final assembly". Selling or accepting an order resumes the line.
- **Shift report on return:** opens only after 15 minutes or more away. Heading "Shift report — Away 8h 12m" (time away), then: Produced (count and vehicle names), Sold at market (count, gross), Sent to orders, Contracts completed/expired, Research completed, Yard status ("Sale yard full at HH:MM — lines paused at final assembly" when it happened, with the sim clock time it began), rate notes ("Rate after 12 h: 50% until 48 h", "After 48 h: Production paused, nothing lost"), net cash. Button "Collect and continue" closes it in one tap. Absences under 15 minutes show no pop-up.
- **Verbatim formula printed in game** (shift report and Settings → How idle works):
  "Your factory is simulated exactly while you are away. The first 12 hours away earn at 100% of your factory's normal rate. From 12 to 48 hours, earnings continue at 50%. Beyond 48 hours, production pauses with your yards full — nothing is lost, and the shift report tells you exactly what was made, sold and finished. There is no other multiplier, and watching anything never changes it."

### 2.4 Interface (GDD 16)
- **Bottom rail is four tabs only:** Factory, Research, Contracts, Museum. The Report tab is removed (shift numbers still show in the shift report and are kept in the save).
- **Contracts badge** shows a number: the count of active orders (not a red dot; hidden on the Contracts tab). No other badges.
- **Museum tab** label shows the collection percentage ("Museum 3%").
- **Top bar:** cash and cash/hour are always shown. Steel, Power and Crew appear only when that resource is within 15% of its cap (or short).
- **Next-finish line** under the top bar names the soonest finish with its time ("Next finish: Panzer II research · 30s", "Next finish: Army Order ends · 5h 58m", or "Next finish: none…").
- **Affordability rule:** the works upgrade cards show only items within reach now or within about 15 minutes of current income (cash + income/hour ÷ 4). Any button that is shown and unaffordable says "Need $X more" with the item and full price. The second-line chip stays as a locked goal with "Need $X more · $12,000".
- **No pop-ups except the shift report:** the new-game intro card and chapter pop-ups are removed; a new chapter is a toast.
- **Museum empty plinths** show a dim silhouette and the name of the missing vehicle with "Missing" (no "?" or "Empty stand").

### 2.5 QA gates (GDD 19)
Both suites were rewritten for the new rules and run (section 5): TC-1 (live vs offline, 1 h, two lines + Mk II research), TC-2 (12 h offline equals live at full rate), TC-3 (48 h = 12 h full + 36 h half), TC-4 (72 h = 48 h, paused 24 h), TC-5 (yard full while away; report names the pause and its time), chunk invariance, save/load, legacy save migration, static scan, shelf check.

### 2.6 Icons
The four PNG icons were re-encoded as 256-colour indexed PNGs (same pixels, same sizes, same file names): 276 KB → 34 KB. Average colour error under 1/255. `tools/shrink-icons.cjs` does this.

## 3. Still different from the GDD

These are real gaps, not hidden:

1. **Roster and spec tables:** the build has 70 vehicles (40 tanks, 18 aircraft, 12 warships), but they are not the GDD's 70 (our roster has e.g. Renault R35, SOMUA S35, Valentine, M5 Stuart, T-70, SU-76, M10 Wolverine, D3A Val, Fw 190, Macchi C.202, Mosquito, G4M Betty, Kagero, Ark Royal, Kirov, Shokaku, Essex; the GDD lists e.g. M26 Pershing, Archer, M4A3E8, Gato, Admiral Hipper, Scharnhorst, Hood, Enterprise). Spec rows and descriptions are this build's own data, not the GDD tables. Only the Panzer II numbers were set to the GDD row.
2. **Chapters:** titles match the GDD, but factory unlock order and content are this build's plan: Ch2 opens Allied Armor (GDD: air), Ch3 Sky Foundry, Ch4 Naval Yard, Ch5 epilogue at 320 Rep. Rep thresholds are ours.
3. **Museum:** still four halls by factory, not galleries by nation. Gifts are the build's hall gifts at 25/50/75/100%, not the GDD's nation-completion +5%. The first-example "sell it or donate it" choice is not implemented. Tab now shows the collection %; empty plinths now show silhouette + name.
4. **Stations:** tanks use 4 stations (matches); aircraft use 4 stations (GDD: 2); naval staged build is ours. Station tiers 1–5 with a bottleneck highlight are not implemented (line tooling levels −10% time each remain). Retool cost (25% of vehicle line cost) is not implemented: changing model on a line is free. Per-vehicle line cost is not modeled; line costs are per factory (Panzer line 2 $12,000).
5. **Contracts:** Lend-Lease is a single-model order, not a mixed set. Prestige Commission is not restricted to capital ships or heavy aircraft and gives no museum credit (it is offered for Mk II+ models from Chapter 2). Bonus percentages are ours (35% / 50% / 30% / 60% of the order's base pay total).
6. **Upcoming factory as a card** at ≥50% price is not modeled; factories still open with chapters.
7. **Research trees:** per-factory lists with locked cards, not three chronological trees.
8. **Resource model:** steel, power and crew are this build's model (steel per vehicle, power and crew shortfall slows all lines in proportion) rather than the GDD's "steel supply caps lines, power slows newest line, trained crew quality bonus".
9. **Starting cash:** shown as $1,500 with the $3,500 first line already open (GDD: $5,000 and buy the first line at $3,500). Same net position, one less click.
10. **Tier rounding:** Panzer II Mk III costs $480, which is 1.85× Mk II's $260 (not exactly 1.8×) because every tier cost is rounded to $10.
11. **Idle simulation granularity:** catch-up uses the same fixed 0.25 s steps as live play. 48 h = 691,200 steps; 0.4 s measured here, under the 3 s target, but not re-measured on a phone.

## 4. Key numbers in this build

- Start: $1,500 cash, 40 steel (cap 120), 8 workers, 4 power, 1 research slot, 1 open line (Panzer Works), Rep 0.
- Steel lot $72 for +60; steel mill $220 × 1.85^level (5 levels, 0.7 × level steel/s, cap 120 + 80 × level); generator $160 × 1.55^level (+3 power, base supply 4); hire 4 workers $70 × 1.17^hire; tooling $120 × 2^level × (line cost factor) (5 levels, −10% time each).
- Lines: Panzer line 2 $12,000, line 3 $60,000 (gated by chapter); other works keep their own line costs.
- Sale yard: 4 + 4 × level spaces (max 20), upgrade $500 × 2.1^level. Auto-sell default on. Sell transit: none — a vehicle either fills an order, sells at once, or parks.
- Market price = round(1.6 × unit cost) for every vehicle and every mark. Contracts: 1.5× / 2.0× / 1.6× / 3.5× market; bonus 35% / 50% / 30% / 60% of pay total; Rep reward per type.
- Research slots: 1 / 2 from Ch2 / 3 from Ch4, free. Cycles: tanks 4 stations, aircraft 4, ships 4.
- Offers refresh 150 s, 3 offers, up to 3 active orders. Shift report after 900 s away. Offline: 43,200 s full rate, 129,600 s at half rate, pause after 172,800 s. Save every 8 s, keys `arsenal.save.v1`, `arsenal.save.backup.v1`, `arsenal.settings.v1`.
- Service worker cache `arsenal-v1.1.0`, 20-file shell.

## 5. Test results (run on December 24, 2026)

### `node tests/engine.test.cjs` — 160 passed, 0 failed
- GDD data: 70 vehicles; every vehicle market = round(1.6 × cost); tier time 20 / 13.33 / 8.89 s; tier cost ratio ≈ 1.8 after $10 rounding; Panzer II $120 / $192 / $72; contract names, multiples and constants; chapter titles; line 2 $12,000.
- New game: $1,500, 4-space yard, auto-sell on, free 30 s Panzer II blueprint, line auto-takes it, 3 offers; slots 1 → 2 at Ch2 → 3 at Ch4 (purchase refused as free).
- Yard: auto-sell off → 4 built and parked, 5th holds the line at final assembly, pause time and stall counted; while full nothing changes; sell all 4 = $768 gross, +$288 cash, $480 materials; line resumes; single sale +$72; auto-sell on sells at once.
- Yard upgrade: $500 → 8 spaces, then $1,050 / $2,205 / $4,631 → 20 spaces, max refused, short cash refused with "Need $400 more".
- Contracts: shapes over 40 board refreshes (all four types seen; needs and deadlines in GDD ranges; pay/bonus match formulas); parked vehicles fill a new order at once; completion pays need × pay + bonus, charges $120 per vehicle, adds Rep; expiry costs nothing.
- TC-1: 1 h on two lines + Mk II research — live, 14,400 manual steps, 4 × 15 min live chunks and 6 × 10 min offline chunks all equal; offline runs at 100%.
- TC-2: 12 h offline equals 12 h live (172,800 steps at full rate).
- TC-3: 48 h offline = 172,800 steps at full rate + 518,400 steps at half rate (identical state); 12 h + 36 h in two calls equals one 48 h call; an hour at half rate builds fewer vehicles than a live hour. **48 h catch-up measured 392 ms** (two lines, this VM).
- TC-4: 72 h = 48 h state (691,200 steps; 24 h paused, capped); 200 h = same paused state.
- TC-5: 6 h away with auto-sell off → exactly 4 built and parked, line paused, report `yardPauseAt` inside the first 2 minutes, stalls ≥ 1, net cash 0; 2 more hours change nothing; selling on return resumes.
- Save/load: round trip, save/reload/continue equals uninterrupted, corrupt/foreign saves refused, legacy save (no yard fields, old transit queue, slot count 1 at Ch3) validates, migrates (queue → yard, slots → 2, defaults) and is idempotent; zero/negative/NaN/Infinity/string time does nothing; fixed-step accumulator; cash and steel never negative.
- Static scan: no URLs, no ad/purchase/analytics/tracking terms, no network/cookie/geo calls, 11 scripts, 20 shell entries, CSS version matches SW, manifest scoped with 3 icons, SW cache version = build; four tabs only in the shell; no Report tab, no red dots; GDD wording present ("Shift report", "Collect and continue", "paused at final assembly", verbatim formula); no intro pop-up call.
- Shelf: 3 cards, third is `arsenal/`, its preview file exists, count text.

### `node tests/browser.qa.cjs` — 97 passed, 0 failed
Headless Chromium at 390×844 (phone, touch), local server, plus an offline session and a desktop shelf session.
- Title: v1.1.0, canvas drawn, Start Shift. New game: no intro pop-up; four tabs (Factory, Research, Contracts, Museum); no Report tab; no red dots; live loop runs in real time.
- HUD: shows Cash $1,500 $0/h and Rep only; Steel, Power, Crew hidden; steel appears at 110/120 (within 15%), hides again at 40/120. Museum label "Museum 0%"; Contracts badge hidden; next-finish "none".
- Affordability: nothing in the upgrades grid costs more than cash + 15 min income; every disabled buy button says "Need $X more" + item + price; the line-2 chip reads "Need $10,500 more · $12,000"; no research-slot card.
- Research: hint "Free, 30 seconds." opens Research; Panzer II blueprint free; next-finish shows "Panzer II research · 30s"; after 31 s the blueprint lands, the line builds Panzer II; stats market $192, margin $72, steel 5, cycle 5.0 s, art Mk I.
- Yard: 4 of 4 parked, 4 items drawn, line pill "YARD FULL · PAUSED AT FINAL ASSEMBLY", pause time recorded; tapping a parked vehicle opens the spec card; Sell all → toast "Sold 4. Cash +$288 after materials.", yard clears, line resumes ("BUILDING"); auto-sell toggle on.
- Contracts: 3 offers with GDD names; accept → active order; badge "1" visible on Factory tab, hidden on Contracts tab; next-finish names the order.
- Tiers/museum: Panzer II Mk II name, market $192, margin $72, cycle 3.3 s, art tier 2; Museum label non-zero; empty plinths show dimmed silhouettes with names and "Missing" (no "Empty stand").
- Shift reports: away 5 min → no pop-up. Away 1 h 02 m → "SHIFT REPORT — Away 1h 02m", produced/sold/research/net cash rows, verbatim formula, "Collect and continue" closes in one tap. Away 6 h with auto-sell off → "Sale yard full at 00:01 — lines paused at final assembly", "Produced 4 vehicles", and on return 4 vehicles in the yard, line paused. Away 72 h → "Away 48h 00m", "The first 48 hours ran; the rest is paused.", "After 48 h Production paused, nothing lost (24h 00m)", "Rate after 12 h 50% until 48 h", formula.
- Settings: "How idle works" prints the formula verbatim; export → import restores cash; damaged main save falls back to backup with the message; reload offers Continue Shift; delete save removes save + backup and returns to a fresh title.
- Service worker: installs; offline reload loads the shell and all data from the cache.
- Shelf (staged copy): 3 cards, links, titles, CTA, 960×540 preview with alt text, old art paths unchanged, preview SVG valid, "3 games ready to play".
- No console or page errors in any session. Staging note: on the local copy 4 known root files 404 (`/site/styles.css?v=20261224a` and three preview paths) because they live on the server, not in this repo.

### `node tools/pack.cjs` — 0 failed
- Stages `deploy/`: `index.html` (from `site/index.html`), `previews/arsenal.20261224b.svg`, `arsenal/**` (20 files). 22 files.
- Checks card markup, shell coverage, manifest/icons, no outside URLs or ad/purchase terms.
- Zip `dist/arsenal-site-20261224.zip`: 22 files, 4 folders, **129.6 KB**, sha256 `9e01b29ac8a73900a0243881e19afc359ed3e050bc95624df3a9f77b667c55ff`; root holds `index.html`, `previews/arsenal.20261224b.svg`, `arsenal/`.

### What was NOT tested
- The live site (games.bochek.com) and the deploy endpoint. Not deployed.
- Real iPhone Safari / Android Chrome, home-screen install, touch feel.
- The update bar with a newer build on a server.
- Long human play sessions; balance was tuned with the simulator.

## 6. How to upload from the branch

The branch root is the deploy root: `index.html` (shelf page), `previews/arsenal.20261224b.svg`, `arsenal/**` (20 files), `BUILD_REPORT.md`. Other folders from `main` are inherited and untouched. The two old preview files and the site's root `styles.css` live on the server, not in this repo (same as the previous release).

1. `node tools/pack.cjs` rebuilds `deploy/` and `dist/arsenal-site-20261224.zip` from `site/index.html`, `previews/` and `arsenal/`.
2. With a deploy token set as the project secret `DEPLOY_TOKEN` (or in `deploy-keys/deploy-token.txt`): `node tools/pack.cjs --deploy`. It POSTs the zip to `https://games.bochek.com/deploy-games-4c7a91.php` with header `X-Deploy-Token`; the script never prints the token. The zip adds `arsenal/**`, `previews/arsenal.20261224b.svg` and overwrites root `index.html` only.
3. Check live: `https://games.bochek.com/arsenal/` and `https://games.bochek.com/`. Optional: `STRICT_SHELF=1 BASE=https://games.bochek.com/arsenal/index.html SHELF=https://games.bochek.com/ node tests/browser.qa.cjs`.

## 7. Files

- `arsenal/` — the game (20 files): `index.html`, `styles.css`, `manifest.webmanifest`, `sw.js`, `favicon.svg`, 4 PNG icons, `js/` (11 files: 6 data files, `data.js`, `art.js`, `engine.js`, `factory-view.js`, `ui.js`).
- `previews/arsenal.20261224b.svg` — shelf card art (960×540, drawn in code).
- `site/index.html` — shelf page with the third card (pushed as root `index.html`).
- `BUILD_REPORT.md` — this file (branch root, outside `arsenal/`).
- `deploy/`, `dist/arsenal-site-20261224.zip` — staged upload tree and zip (rebuilt by the packer).
- `tests/engine.test.cjs` — Node QA, 160 checks, no dependencies.
- `tests/browser.qa.cjs` — browser QA, 97 checks, needs `playwright-core` and a local server.
- `tools/pack.cjs`, `tools/make-icons.cjs`, `tools/shrink-icons.cjs` — stage/verify/zip/deploy, icon generator, icon re-encoder (dev tools, not shipped).
- `reference/` — dev screenshots and scripts. Not shipped.

## 8. GitHub branch `arsenal-release`

- Repo: `greenshield1970/bochek-games` (public). Base: `main` at `a2fa9514e2f89de9841e61a65139acc57e48670b`. Branch: `arsenal-release`, one commit on top of `main`.
- Files added or replaced at the branch root (23): `BUILD_REPORT.md`; `index.html`; `previews/arsenal.20261224b.svg`; `arsenal/` (20 files: `index.html`, `styles.css`, `manifest.webmanifest`, `sw.js`, `favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `js/art.js`, `js/data-air.js`, `js/data-core.js`, `js/data-sea.js`, `js/data-tanks-allies1.js`, `js/data-tanks-allies2.js`, `js/data-tanks-axis.js`, `js/data.js`, `js/engine.js`, `js/factory-view.js`, `js/ui.js`).
- No token is stored in any file. No deploy was run. No live file was changed.
