# Arsenal: WW2 Tank Factory — build report

Date: December 24, 2026. Version: **v1.2.0** (GDD gap-closing pass). GitHub branch: `arsenal-release` in `greenshield1970/bochek-games`.

## 1. Status at a glance

| Item | State |
| --- | --- |
| Game build (`arsenal/`) | **v1.2.0**, 20 files, same folder layout and manifest, same service-worker shell list (cache name bumped to `arsenal-v1.2.0`). Plays end to end offline. |
| Engine QA (`tests/engine.test.cjs`) | **315 passed, 0 failed** |
| Browser QA (`tests/browser.qa.cjs`) | **146 passed, 0 failed** (headless Chromium, 390×844 phone size + offline session + shelf session) |
| Deploy pack (`node tools/pack.cjs`) | **0 failed**. Zip: `dist/arsenal-site-20261224.zip` (138.6 KB, 22 files + 4 folders, sha256 `95b895ffbb8312f17b16d30cda7e9a7492faf983a537079386ad9ceb25af39e8`) |
| GitHub branch | Pushed to `greenshield1970/bochek-games` branch `arsenal-release` as one new commit on top of `3919b17c5647151c66faeb53db3c0eed02a827dc` (14 files: `BUILD_REPORT.md` + 13 changed files in `arsenal/`; section 8) |
| Deploy to games.bochek.com | **NOT DONE.** The live site was not touched by this pass. |
| Live site check | Not verified live from this machine. The user uploaded v1.1.0, and the live shelf has 4 cards. |
| Untouched on purpose | root `index.html` of the live shelf, `site/index.html`, `previews/`, `arsenal/manifest.webmanifest`, `arsenal/js/art.js`, icons, folder layout, service-worker shell list (only version + cache name changed), root menu files |

## 2. What closed against `gdd.md`

Every item below is a gap that `BUILD_REPORT.md` v1.1.0 listed as open. Each is closed and has the test that proves it.

### 2.1 Vehicle roster and chapter assignment (GDD 13/14, priority 1) — CLOSED
- **70 vehicles exactly**: 40 tanks, 18 aircraft, 12 warships, re-keyed to the GDD names and numbering.
  - Tanks 1–10 / 11–20 / 21–29 / 30–40 across Chapters 1–4 (10 / 10 / 9 / 11). Includes the vehicles v1.1.0 lacked: M26 Pershing and M4A3E8 (1945), Archer (1945), and the rest of the GDD list. First tank is the Panzer II, then T-26, BT-7, Panzer 38(t), Panzer III, Matilda, Char B1, Hetzer ("Hago"), Crusader, M3 Stuart; the armor tree follows roster number order.
  - Aircraft 1–18: Chapter 2 has 8, Chapter 3 has 6, Chapter 4 has 2 (B-17, Lancaster are the prestige heavies), Epilogue has 2 (F-86 Sabre, MiG-15 in the Experimental Hangar).
  - Warships 1–12: Chapter 3 has 6, Chapter 4 has 6 (Hood, Bismarck, King George V, Enterprise, Yamato, Iowa; Gato is 1943).
  - Nations for the museum galleries: Germany 20, USSR 12, USA 19, UK 13, Japan 5, France 1.
  - Prestige builds (used by the Prestige Commission): B-17, Lancaster, Hood, Bismarck, King George V, Enterprise, Yamato, Iowa.
- **Proof**: engine §1 (roster has 70; classes 40/18/12; chapters 10/10/9/11 and 8/6/2/2 and 6/6; numbers run 1..N without gaps; named GDD vehicles present; prestige set; nation counts; works assignment; `checkRoster()` returns no errors). Browser §2 (40 armor cards, 18 air cards), §5 (Mk II name, chapter 2 opens).

### 2.2 Chapter unlock order (GDD 8, priority 2) — CLOSED
- Chapters are **1939, 1941, 1943, 1945, Epilogue** (First Steel, The War Widens, Heavy Metal, Last Offensives, Cold War Dawn).
- Chapter tags and prices: $0, **$50,000**, **$450,000**, **$2,500,000**, **$0**.
- Opening order: Chapter 1 → Armor Works; Chapter 2 → **Factory 2 + Airfield Plant**; Chapter 3 → **Factory 3 + Naval Yard**; Chapter 4 → **Heavy Works**; Epilogue → **Experimental Hangar**, opens automatically when Chapter 4 is complete (all 19 1945 vehicles researched).
- Works order: Armor Works, Factory 2, Airfield Plant, Factory 3, Naval Yard, Heavy Works, Hangar.
- **Rep is removed** from the game (HUD, costs, gates, chapter rules). Chapter progress is cash price plus the Chapter 4 research gate. Research slots stay free: 1 at start, 2 from Chapter 2, 3 from Chapter 4.
- **Proof**: engine §2 (tags in order; prices; opens map; buying gates; chapter 2 opens only Factory 2 + Airfield Plant; epilogue needs 19/19; epilogue free; hangar auto; no double buy; no chapter past epilogue; 3 slots). Browser §1 (7 works chips, 6 locked, "Ch. 2"…"Epilogue" labels; next-works card at half price), §5 (buy Chapter 2 for $50,000 → cash $0, Factory 2 + Airfield Plant open, 2 slots, 4 chips still locked).

### 2.3 Museum by nation, first-example choice, +5% bonus (GDD 9, priority 3) — CLOSED
- **Six national galleries** (Germany, USSR, USA, UK, Japan, France), each with its own hall name and plinths for every vehicle of that nation.
- **First example**: the first vehicle built of a model parks in the sale yard flagged `first` (even with auto-sell on; one pending choice per model). The player chooses **Place in museum** (free, permanent) or **Sell it** (market price, +$72 for a Panzer II, margin after $120 materials). Once chosen, the choice is final; later examples sell at market as normal.
- **Completed nation = +5% sale prices** for that nation's vehicles only: `market price = round(price × (1 + museum bonus + 0.01 × training level))`. Char B1 $576 → **$605**; Panzer II stays $192.
- **Museum credit**: a completed Prestige Commission places its vehicle in its national gallery for free (counts toward the gallery and the bonus).
- **Proof**: engine §3 (first example parks flagged; one pending; place is free and permanent; sell pays +$72 and records "sold"; later ones never park again; France completes → $576 → $605, Panzer II stays $192; bonus only that nation; creditMuseum places B-17 and counts once; class progress). Browser §2 (first-example box, place in museum → "Museum 1%", next build auto-sells +$72), §5 (6 nation chips with counts, German gallery 20 plinths with 19 unknown dim silhouettes named "Missing", bonus note, France gallery 1 plinth, France complete → star, "Gallery complete: +5% sale prices for French vehicles", `marketPrice` 605 / 192).

### 2.4 Stations, tiers, bottleneck, retool (GDD 5, 14, priority 4) — CLOSED
- **Station counts**: tanks 4 (Hull, Turret, Engine, Final assembly; shares .30/.30/.20/.20), **aircraft 2** (Airframe .6, Engine / fitting .4), warships 4 (Keel, Hull, Guns, Fitting out; .25 each).
- **Build time = sum of station times**; `stationTime = base × tierTime / 1.5^(stationTier−1)`. Bottleneck = the station with the largest share; cycle = slowest station time at equal shares (Panzer II 6.0 s at Mk I).
- **Station tiers 1–5**, each level ×1.5 output on that station. Cost to raise to tier n = `round(lineCost × 0.05 × 1.8^(n−2))`: Panzer II $175 / $315 / $567 / $1,021.
- **Retool cost 25% of the new vehicle's line cost** (Panzer II → Panzer III: 25% of $5,500 = **$1,375**); empty line is free; same model is a free no-op; retooling clears stations (work in progress lost) and keeps station tiers; a new blueprint only auto-fills an empty line.
- **Research-tree order** replaces free model picking: each tank follows the previous one in the armor tree (Panzer II → T-26 → BT-7 → Panzer 38(t) → …), aircraft and ships likewise.
- **Proof**: engine §4 (station counts 4/2/4; times 6+6+4+4; bottleneck Hull 30%; tier costs $175/$315/$567/$1,021; tier 2 gives 6 s → 4 s and moves bottleneck to Turret at 33%, +0.5 power; cap tier 5; hurricane 2 stations 60/40; naval 4 × 900 s; retool $1,375, clears stations, keeps tiers, refusals leave state unchanged; new blueprint fills the empty line for free and leaves the busy line on Panzer II). Browser §2 (4 station rows, Hull bottleneck tag "30% of build time", 6.0 s, tier 1 → tier 2 for $175, bottleneck moves to Turret "33%", power warning 4.5/4), §4 (airfield line Hurricane: 2 rows Airframe / Engine-fitting; Factory 2 T-34: 4 rows; picker text "This line has 2 stations (airframe, engine/fitting)" and "retooled for 25%"), §5 (Mk II 4.0 s with full crew).

### 2.5 Contracts: Lend-Lease mixed and Prestige Commission scope (GDD 6, priority 5) — CLOSED
- **Army Order** (Ch. 1+): 1 model, 10–40 vehicles, 6–24 h, pays 1.3–1.6×.
- **Lend-Lease** (Ch. 2+, at least 2 researched models): **mixed set of 2–3 distinct vehicle types**, 20–60 vehicles in total, 12–48 h, pays 1.4–1.8× the combined market value; weighted toward older roster entries.
- **Rush Order** (Ch. 3+): 5–15 vehicles, 1–4 h, 2.0×.
- **Prestige Commission** (Ch. 4+ and a **researched prestige model**): one prestige capital ship or heavy bomber (the 8 prestige vehicles only), **1 vehicle**, **3–7 days**, pays **3–5×** unit value, and gives **museum credit** (placed in its national gallery on completion).
- **Board**: 4 offers (GDD 3–5), refresh 150 s, 3 active contracts max, one of each available type then filled out. Accept/decline by offer id; expiry costs nothing.
- **Proof**: engine §6 (all type shapes and ranges; Ch1 all Army; Ch2 has Lend-Lease mixed; Ch3 has Rush; Prestige only Ch4 with a prestige model; 300 board refreshes all valid and all four present; Lend-Lease always 2–3 distinct types and weights older models; Prestige B-17 fixture completes, pays 3.5× and places B-17 in the USA gallery; expiry free; parked vehicles fill a new contract). Browser §4 (4 cards, Pass removes one, accept → active card, badge "1", next-finish names the contract; Ch4 board shows Army, Lend-Lease mixed "13 × T-34/76 + 13 × Panzer II + 11 × B-17 Flying Fortress · 3 types · 37 vehicles", Rush, Prestige Commission "1 build · Museum credit").

### 2.6 Research, resources, upgrade costs, rounding (GDD 7, 14, priority 6) — CLOSED
- **Tiers cost exactly 1.8× each step**: Mk II = round to $10 of 1.8 × price; Mk III = round(1.8 × Mk II), which is exactly 1.8×. Panzer II: Mk I $120 → Mk II **$220** → Mk III **$396** (the old 1.85× Mk III $480 is gone). Each mark is ×1.5 output (work 20 → 13.33 → 8.89 s). Tier research = max(30, round(blueprint time × 1.5 for Mk II / 2.25 for Mk III)): **45 s and 68 s** for the Panzer II.
- **Research**: three chronological class trees; blueprint + Mk II + Mk III per vehicle; each blueprint cost/time sits inside its chapter curve (Ch1 $0–$4,000 / 30–300 s … Epilogue $1M–$2.5M / 12–36 h); first tank blueprint free / 30 s; the previous vehicle in the class tree is required.
- **Steel**: cap 120 + 80 × rail level; steelworks rate 0.7 × level steel/s; steelworks cost round(220 × 1.85^level) (5 levels); rail yard cost round(180 × 1.9^level) (5 levels); lot $72 for +60, clamped to cap.
- **Power**: each works has its own powerhouse with base supply (Armor Works 4, Factory 2 6, Airfield 6, Factory 3 8, Naval Yard 8, Heavy Works 10, Hangar 8) and +4 per level, cost round(160 × 1.55^level), 8 levels. Station draw = 1 + 0.5 × (tier − 1) + 0.5 × (station tier − 1). **Short power slows the newest line** (factor = supply share, floor 0.25), then crew shortfall (factor = staffed share, floor 0.25); combined speed = max(0.25, power × crew), never zero.
- **Crew**: 8 workers at start; hire cost round(70 × 1.17^hire), +4 workers; a line needs stations × (2 + tier − 1) workers; lines are staffed in order. **Training** 0–5 levels, round(500 × 2^level), +1% sale price per level for every vehicle.
- **Proof**: engine §5 (Panzer II row; $192/$72; $220/$396 exact 1.8× for every vehicle; 45 s / 68 s; research curve ranges and endpoints; PREV chain; two slots; steelworks/rail/powerhouse/hire/training cost ladders and caps; power short → newest line 25% floor, one powerhouse level covers both; crew short → line 1 first, hires restore; training +5% → $202; Mk II line draw 6.5). Browser §2 (Panzer II $192 / $72 / 5 steel / 6.0 s; hire/training cards), §4 (crew-short Mk II), §5 (Mk II $192 / $72 / 4.0 s with 16 workers), §7 (settings).

### 2.7 Supporting changes in the same pass
- **UI** (same four tabs, no new tab): factory tab shows stations as rows (tier, share, bottleneck tag, upgrade button with cost), bottleneck cycle and effective cycle time, power/crew warning strip, first-example box, works chips per chapter, next-works chapter card; Research tab has the three class trees; Contracts tab shows 4 offers with mixed Lend-Lease parts and the Prestige museum-credit line; Museum tab has nation galleries with exhibits, "Missing" plinths, gallery bonus note.
- **Save**: `SAVE_VERSION` 1 with new state (`factories.works1…`, `museum.placed/choice/built/credit/rev`, `research.done`, `powerhouse`). A v1.1 save is detected, validated and migrated (old factories/lines/yard mapped, slots clamped, missing works locked); old-roster vehicle ids that no longer exist are dropped.
- **Service worker**: same shell list (20 entries), `VERSION = '1.2.0'`, cache `arsenal-v1.2.0`. `index.html` loads `styles.css?v=1.2.0`, title version `v1.2.0`.
- **Rules kept**: four tabs, HUD collapse rule, 15-minute shift report with the verbatim idle formula, yard-full pause at final assembly, affordability rule, no intro or chapter pop-ups, charter (no ads, purchases, analytics, tracking, outside URLs).
- **Proof**: engine §8 (v1.1 save detected, validated, migrated, runs in v1.2.0), §9 (TC-1…TC-5 parity, 48 h catch-up 1,176 ms here), §10 (static scan: 11 scripts, 20 shell entries, CSS version = SW version = build, manifest unchanged with 3 icons, no Rep, no dead actions, charter terms absent). Browser §0–§10 (title, tabs, HUD, research, first example, yard, contracts, chapters, stations, museum, shift reports, settings/backup, persistence/delete, offline reload from `arsenal-v1.2.0`).

## 3. Still open or approximate

These are the remaining differences, stated plainly:

1. **Naval builds are not slipway-staged.** A warship line has the four GDD stations (Keel, Hull, Guns, Fitting out at 25% each) and needs its full work time, but any number of naval lines can build at once (limited only by power and crew, like tanks), and materials are charged once per vehicle when it is sold or delivered, not in stages. A "one hull at a time per slipway" rule and stage-by-stage payments are not modelled.
2. **Per-vehicle numbers are tuning data.** The GDD names the 70 vehicles and gives the rules and the Panzer II row (and the Mk II/Mk III points); the other 69 rows (work time, price, steel, line cost, research cost/time) are this build's numbers, set inside the GDD chapter cost/time ranges. They are balance targets, not transcribed GDD values.
3. **Economy gates are tuning targets.** Chapter prices ($50,000 / $450,000 / $2,500,000), line costs (e.g. Panzer III $5,500, line 2 $12,000), station cost base (5% of line cost) and steel/rail/power/crew ladders are set by this build within the GDD formulas. With Rep removed, chapter gates are cash only (plus the Chapter 4 research gate for the Epilogue).
4. **Station tiers 4–5 have no extra artwork.** Tiers 1–5 are fully modelled in time, cost and power; vehicle art has three drawings (Mk I–Mk III) keyed to the model tier, not to station tiers, and the factory view still draws the line at model tier.
5. **Lend-Lease weighting and pay are our tuning.** The 1.4–1.8× range, 2–3 types, 20–60 total and 12–48 h are the GDD's; the exact per-offer weighting toward older models (roster position) is this build's choice.
6. **Prestige Commission gives 1 vehicle** (GDD range 1–2) for one of the 8 prestige vehicles, pays 3–5× unit value, window 3–7 days. The prestige vehicles themselves are ordinary research items in Chapters 3–4; the commission is offered from Chapter 4 when one of them is researched.
7. **Old v1.1 saves lose old-roster vehicles.** Migration keeps factories, line models still in the roster, tiers, yard items still in the roster and museum progress for surviving models; any vehicle id not in the GDD roster is dropped (with the old yard queue mapped into the sale yard). No cash compensation is added.
8. **48 h catch-up was measured only on this VM** (1,176 ms for two lines, 691,200 steps; under the 3 s GDD target here). Not re-measured on a phone.
9. **Not tested live**: the deployed site, the 4-card live shelf, real iPhone Safari / Android Chrome, home-screen install, the update bar. The staged `site/index.html` is still the older 3-card copy and was left alone as instructed; the browser suite only logs a NOTE for it (it checks `arsenal/` card, preview file and model fields).
10. **Idle catch-up granularity** stays at the 0.25 s simulation step for live and offline (parity proven by TC-1…TC-4); it is correct, just not optimised beyond the measured time.

## 4. Key numbers in v1.2.0

- Start: $1,500 cash, 40 steel (cap 120), 4 power (supply 4), 8 workers, 1 research slot, Armor Works line 1 open, Chapter 1 (1939).
- Roster: 40 tanks (Ch 10/10/9/11), 18 aircraft (8/6/2/2), 12 ships (6/6); nations Germany 20, USSR 12, USA 19, UK 13, Japan 5, France 1.
- Panzer II: price $120, work 20 s, line cost $3,500, steel 5, research free / 30 s, market $192, margin $72, cycle 6.0 s (Hull bottleneck, 6 s = 30%), Mk I art. Mk II: research $220 / 45 s, work 13.33 s, cycle 4.0 s with full crew; Mk III: $396 / 68 s, work 8.89 s.
- Stations: Hull/Turret/Engine/Final assembly 6+6+4+4 s; Aircraft Airframe/Engine-fitting 60/40; Naval 4 × 900 s for a 3,600 s ship. Station tier 2/3/4/5 costs $175/$315/$567/$1,021 (Panzer II), each ×1.5 output; retool 25% of new line cost; station tier cap 5.
- Tank thresholds: chapter 2 $50,000, 3 $450,000, 4 $2,500,000, Epilogue free after 19/19. Line 2 $12,000.
- Steel lot $72 / +60; steelworks $220 × 1.85^level (max 5, 0.7 × level steel/s); rail $180 × 1.9^level (max 5, +80 cap); powerhouse $160 × 1.55^level (max 8, +4 supply); hire $70 × 1.17^hire (+4); training $500 × 2^level (max 5, +1% price each).
- Contracts: 4 offers, refresh 150 s, max 3 active. Army 10–40 / 6–24 h / 1.3–1.6×; Lend-Lease 20–60 / 12–48 h / 1.4–1.8× / 2–3 types; Rush 5–15 / 1–4 h / 2.0×; Prestige 1 / 3–7 d / 3–5× + museum credit.
- Museum bonus +5% for a complete nation (Char B1 $576 → $605).
- Save keys `arsenal.save.v1`, `arsenal.save.backup.v1`, `arsenal.settings.v1`; service worker cache `arsenal-v1.2.0`, 20 shell entries; build `1.2.0`, label `v1.2.0`.

## 5. Test results (run on December 24, 2026)

### `node tests/engine.test.cjs` — 315 passed, 0 failed
Sections and representative checks (all 315 pass):
1. **GDD roster (70 vehicles)** — 20 checks: class/chapter counts, numbering, named vehicles, prestige set, nations, works, spec rows, factory order, old tooling gone.
2. **Chapter order and unlock (GDD 8)** — 29 checks: tags, prices, opens map, buy gates, slots, epilogue 19/19, auto hangar, no double buy.
3. **Museum by nation (GDD 9)** — 31 checks: first-example flag and choice, place free/permanent, sell +$72, +5% France $576 → $605, credit, class/nation stats, training bonus.
4. **Stations, tiers, bottleneck, retool (GDD 5/14)** — 45 checks: counts 4/2/4, station times/shares, bottleneck, tier cost ladder and caps, tier 2 effect, power draw, aircraft 60/40, naval stages, retool $1,375 rules, research-tree PREV, empty-line auto-assign.
5. **Research curve, resources, upgrades, exact 1.8× tiers (GDD 7/14)** — 67 checks: Panzer II row, $220/$396, 45/68 s, curve ranges, PREV chain, two slots, steel/rail/power/hire/training ladders and caps, power and crew shortfall order and floors.
6. **Contracts (GDD 6)** — 41 checks: shapes, chapter gating, 300 refresh fuzz, Lend-Lease mixing and weighting, Prestige completion with museum credit, expiry.
7. **Sale yard and market sales** — 12 checks: park, pause, sell, auto-sell, upgrade ladder.
8. **Save/load, validation, legacy migration** — 31 checks: round trip, corrupt/foreign refused, invalid time ignored, v1.1 save migrated, idempotent, runs in v1.2.0.
9. **Idle simulation TC-1…TC-5 (GDD 15)** — 23 checks: live/offline parity, 12 h full, 48 h taper, 72 h/200 h stop, yard full away, 48 h catch-up 1,176 ms (limit 5,000 ms in test).
10. **Static scan** — 24 checks: 11 scripts, 20 shell entries, CSS/SW/build version 1.2.0, manifest unchanged 3 icons, no Rep, no dead actions, no URLs or charter terms, GDD wording.
11. **Games shelf** — 4 checks against the staged `site/index.html` (older 3-card copy; NOTE only).

### `node tests/browser.qa.cjs` — 146 passed, 0 failed
Headless Chromium at 390×844 (phone, touch), local server on 3001, offline session, desktop shelf session.
- **§0 Title**: v1.2.0, Start Shift, canvas drawn, New Game hidden.
- **§1 New game**: no pop-up; four tabs Factory/Research/Contracts/Museum; HUD only Cash $1,500 $0/h (Steel/Power/Crew hidden; steel shows at 110/120, hides at 40/120); no Rep; Museum 0%; badge hidden; next-finish "none"; hint "Free, 30 seconds." → Open Research; line-2 chip "Need $10,500 more · $12,000"; 7 works chips, 6 locked with chapter labels; affordability rule holds for the upgrades grid and every disabled button names "Need $X more" + item + price; no `#fx-up-slot` / tooling / gen controls; next-works panel names 1941 / $50,000 / half ($25,000).
- **§2 Research + first vehicle + stations**: three class trees, 40 armor cards, free Panzer II blueprint, next-finish names research, 31 s later line builds Panzer II; 4 offers all Army; air tree 18 cards with "Chapter 2"; Panzer II Mk I, market $192, margin $72, steel 5, cycle 6.0 s, art tier 1; 4 station rows, Hull bottleneck "30% of build time" and "6.0s at this station", tier 1, "Raise to tier 2 $175"; HUD Power 4/4; tap upgrade → Hull tier 2, −$175, bottleneck Turret 33%, warning strip "Low power in Armor Works", red HUD power 4.5/4. First example: hint, first box with both choices, yard flag; place → free, yard empty, "Museum 1%", label; next Panzer II auto-sells +$72 each with full yard 0.
- **§3 Sale yard**: 4 of 4 parked, 4 items, "YARD FULL · PAUSED AT FINAL ASSEMBLY"; spec card has station sum, bottleneck cycle, retool and no "Museum points"; Sell all "+$288 after materials"; yard panel updates; line resumes; auto-sell toggle.
- **§4 Contracts**: 4 cards "Army Order", Pass removes one, accept → active card with delivered count, badge "1" off-tab and hidden on-tab, next-finish "Army Order ends". Chapter 4 fixture: Army, Lend-Lease (mixed 3 types × counts, "· 3 types · 37 vehicles", "20-60 vehicles in total"), Rush (2×, 5-15), Prestige Commission ("1 build", "Museum credit"); accept shows on active list; airfield line (Hurricane) 2 rows + picker text (2 stations, 25% retool); Factory 2 (T-34) 4 rows.
- **§5 Chapters + museum**: $50,000 held → chapter card "Chapter 2 · 1941 — The War Widens", "Opens Factory 2 + Airfield Plant", buy → cash 0, both open, 2 slots, 4 chips still locked; airfield line empty → picker "No blueprint is ready"; Mk II fixture: name, $192, $72, cycle 4.0 s (16 workers), art tier 2; museum: 6 nation chips (Germany 1/20, USA 0/19), banner "Gallery 1 of 6 · Germany / Hall of German Armour", 20 plinths (1 placed, 19 unknown dim silhouettes, all "Missing"), bonus note "+5% … 19 more to place"; France hall 1 plinth; France complete: star chip, "Gallery complete: +5% sale prices for French vehicles", "1 of 1 vehicles placed", Char B1 $605, Panzer II $192.
- **§6 Shift reports**: 5 min → no report; 1 h 02 m → report with heading, produced/sold/net cash, verbatim formula, closes in one tap; 6 h with auto-sell off → "Sale yard full at 00:01 — lines paused at final assembly", "Produced 4 vehicles", 4 in yard, line still paused; 72 h → "Away 48h 00m", "The first 48 hours ran; the rest is paused.", "After 48 h Production paused, nothing lost (24h 00m)", "Rate after 12 h 50% until 48 h", formula.
- **§7 Settings**: formula verbatim, title + v1.2.0, no Rep; export → import restores cash; damaged main save loads backup with message.
- **§8 Persistence**: Continue Shift + summary after reload, same cash; delete removes save and backup and returns to a fresh title.
- **§9 Service worker**: installs; cache `arsenal-v1.2.0`; offline reload loads shell, data, `ROSTER.length === 70` and QA hooks.
- **§10 Shelf** (staged copy): 3 cards, `arsenal/` card with `previews/arsenal.20261224b.svg` 960×540 + alt, title "Arsenal: WW2 Tank Factory"; preview SVG valid; only the 4 known staging 404s (root `styles.css?v=20261224a`, two old previews, arsenal preview; they exist on the server, not in this repo); NOTE that the staged shelf is the older 3-card copy and the live 4-card shelf was not changed.
- **Errors**: 0 console or page errors in any session.

### `node tools/pack.cjs` — 0 failed
- Stages `deploy/`: `index.html` (from `site/index.html`), `previews/arsenal.20261224b.svg`, `arsenal/**` (20 files). 22 files + 4 folders.
- Checks card markup, shell coverage, manifest/icons, version, no outside URLs or ad/purchase terms, unzip round trip.
- Zip `dist/arsenal-site-20261224.zip`: 22 files, 4 folders, **138.6 KB** (141,940 bytes), sha256 `95b895ffbb8312f17b16d30cda7e9a7492faf983a537079386ad9ceb25af39e8`.
- Folder layout inside `arsenal/` is unchanged; `manifest.webmanifest`, `art.js`, `favicon.svg` and the 4 PNG icons are identical to v1.1.0.

### What was NOT tested
- The live site (games.bochek.com), the live 4-card shelf, the deploy endpoint. Not deployed by this pass.
- Real iPhone Safari / Android Chrome, home-screen install, touch feel.
- The update bar with a newer build on a server.
- Long human play sessions; balance was tuned with the engine tests.

## 6. How to upload from the branch

The branch root is the deploy root: `index.html` (shelf page), `previews/arsenal.20261224b.svg`, `arsenal/**` (20 files), `BUILD_REPORT.md`. Other folders from `main` are inherited and untouched. The live 4-card shelf is not in this repository copy of `site/index.html`.

1. `node tools/pack.cjs` rebuilds `deploy/` and `dist/arsenal-site-20261224.zip` from `site/index.html`, `previews/` and `arsenal/`.
2. With a deploy token set as the project secret `DEPLOY_TOKEN` (or in `deploy-keys/deploy-token.txt`): `node tools/pack.cjs --deploy`. It POSTs the zip to `https://games.bochek.com/deploy-games-4c7a91.php` with header `X-Deploy-Token`; the script never prints the token. Note: the staged `site/index.html` is the older 3-card shelf; if the 4-card live shelf must stay, upload only `arsenal/**` and skip the root `index.html` overwrite.
3. Check live: `https://games.bochek.com/arsenal/` and `https://games.bochek.com/`. Optional: `STRICT_SHELF=1 BASE=https://games.bochek.com/arsenal/index.html SHELF=https://games.bochek.com/ node tests/browser.qa.cjs`.

## 7. Files

Changed in this pass (14 files pushed):
- `arsenal/index.html` — v1.2.0, `styles.css?v=1.2.0`, 11 scripts (same list as before).
- `arsenal/sw.js` — `VERSION = '1.2.0'`, cache `arsenal-v1.2.0`; same 20-entry shell list.
- `arsenal/styles.css` — added station rows, first-example box, museum gallery, research-tree styles.
- `arsenal/js/data-core.js` — build 1.2.0, nations, classes with station weights, factories/works, chapters, contract types, tiers, SIM constants, helpers.
- `arsenal/js/data-tanks-axis.js`, `data-tanks-allies1.js`, `data-tanks-allies2.js`, `data-air.js`, `data-sea.js`, `data.js` — GDD roster of 70 vehicles, research-tree order, prestige flags, chapter assignment, nation.
- `arsenal/js/engine.js` — chapters, museum galleries/first example/bonus/credit, stations/tiers/bottleneck/retool, research trees, resources (power per works, crew, training), contracts (mixed Lend-Lease, Prestige), legacy migration.
- `arsenal/js/factory-view.js` — v1.2.0 works/line drawing adaptation.
- `arsenal/js/ui.js` — new factory/research/contracts/museum views, 4 offers, nation galleries, first-example flow, station rows.
- `BUILD_REPORT.md` — this file.

Unchanged this pass (7 files in `arsenal/`): `manifest.webmanifest`, `js/art.js`, `favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`.

Not changed: root `index.html`, `site/index.html`, `previews/`, `main` branch, live server.

Also in the workspace (not part of the branch commit beyond what is listed): `tests/engine.test.cjs` (315 checks), `tests/browser.qa.cjs` (146 checks), `tools/pack.cjs`, `deploy/`, `dist/arsenal-site-20261224.zip`, `reference/`.

## 8. GitHub branch `arsenal-release`

- Repo: `greenshield1970/bochek-games` (public). Base: `main` at `a2fa9514e2f89de9841e61a65139acc57e48670b` (untouched).
- Branch tip before this pass: `3919b17c5647151c66faeb53db3c0eed02a827dc` (v1.1.0 release, 23 files on top of `main`).
- This pass adds **one commit on top** with 14 changed files: `BUILD_REPORT.md`; `arsenal/index.html`; `arsenal/sw.js`; `arsenal/styles.css`; `arsenal/js/data-core.js`; `arsenal/js/data-tanks-axis.js`; `arsenal/js/data-tanks-allies1.js`; `arsenal/js/data-tanks-allies2.js`; `arsenal/js/data-air.js`; `arsenal/js/data-sea.js`; `arsenal/js/data.js`; `arsenal/js/engine.js`; `arsenal/js/factory-view.js`; `arsenal/js/ui.js`.
- No other file on the branch was touched (root `index.html`, `previews/arsenal.20261224b.svg`, the 7 unchanged files in `arsenal/` keep their v1.1.0 blobs).
- No token is stored in any file. No deploy was run. No live file was changed.
