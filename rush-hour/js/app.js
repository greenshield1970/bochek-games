/* Rush Hour Loop - app: screens, input, renderer, save, hints, boosters, daily puzzle.
 * No ads, no purchases, no tracking, no network calls after load.
 */
(function () {
  'use strict';
  var RHL = window.RHL;
  var rules = RHL.rules, art = RHL.art, audio = RHL.audio;
  var DATA = window.RHL_LEVELS, DAILY = window.RHL_DAILY || { pool: [], start_date: '2026-12-24' };
  var APP_VERSION = '1.0.0';
  var LEVELS = DATA.levels.slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  var BY_ID = {};
  LEVELS.forEach(function (l) { BY_ID[l.id] = l; });
  var WORLDS = DATA.worlds;
  var DAILY_START = DAILY.start_date || '2026-12-24';
  var SOLVER_HINT_LIMIT = 250000;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ---------- Settings + save (localStorage for settings, IndexedDB for progress and session) ----------
  var LS_SET = 'rhl-settings-v1';
  var DEFAULT_SETTINGS = { sound: true, music: true, honk: true, beltMotion: true, highContrast: false, reducedMotion: false, hintsOn: true };
  var settings = Object.assign({}, DEFAULT_SETTINGS);
  try { var rawS = localStorage.getItem(LS_SET); if (rawS) Object.assign(settings, JSON.parse(rawS)); } catch (e) {}
  function saveSettings() { try { localStorage.setItem(LS_SET, JSON.stringify(settings)); } catch (e) {} }

  var DB_NAME = 'rhl-db', STORE = 'kv', dbPromise = null, idbOk = true;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (res, rej) {
      if (!window.indexedDB) { idbOk = false; return rej(new Error('no idb')); }
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
      req.onsuccess = function () { res(req.result); };
      req.onerror = function () { idbOk = false; rej(req.error); };
    });
    return dbPromise;
  }
  function kvGet(key) {
    return openDB().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(STORE, 'readonly'), rq = tx.objectStore(STORE).get(key);
        rq.onsuccess = function () { res(rq.result == null ? null : rq.result); };
        rq.onerror = function () { rej(rq.error); };
      });
    }).catch(function () { try { var v = localStorage.getItem('rhl-' + key); return v ? JSON.parse(v) : null; } catch (e) { return null; } });
  }
  function kvSet(key, val) {
    return openDB().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(STORE, 'readwrite'), rq = tx.objectStore(STORE).put(val, key);
        rq.onsuccess = function () { res(); };
        rq.onerror = function () { rej(rq.error); };
      });
    }).catch(function () { try { localStorage.setItem('rhl-' + key, JSON.stringify(val)); } catch (e) {} });
  }

  function defaultProgress() {
    return { v: 1, stars: {}, bestMoves: {}, hints: 5, starsTotal: 0, extraGiven: 0, tokens: { extra: 0, shuffle: 0, swap: 0 }, daily: {}, week: { key: '', stars: 0, shuffleGiven: false }, last: null };
  }
  var progress = defaultProgress();
  function sanitizeProgress(p) {
    var d = defaultProgress();
    if (!p || typeof p !== 'object') return d;
    d.stars = (p.stars && typeof p.stars === 'object') ? p.stars : {};
    d.bestMoves = (p.bestMoves && typeof p.bestMoves === 'object') ? p.bestMoves : {};
    d.hints = Number.isFinite(p.hints) ? Math.max(0, Math.floor(p.hints)) : 5;
    d.starsTotal = Number.isFinite(p.starsTotal) ? Math.max(0, Math.floor(p.starsTotal)) : 0;
    d.extraGiven = Number.isFinite(p.extraGiven) ? Math.max(0, Math.floor(p.extraGiven)) : 0;
    var t = p.tokens || {};
    d.tokens = { extra: clamp(Math.floor(t.extra || 0), 0, 5), shuffle: Math.max(0, Math.floor(t.shuffle || 0)), swap: Math.max(0, Math.floor(t.swap || 0)) };
    d.daily = (p.daily && typeof p.daily === 'object') ? p.daily : {};
    d.week = (p.week && typeof p.week === 'object') ? { key: String(p.week.key || ''), stars: Math.max(0, p.week.stars || 0), shuffleGiven: !!p.week.shuffleGiven } : d.week;
    d.last = p.last || null;
    return d;
  }
  var session = null, saveTimer = null;
  function saveProgress() { return kvSet('progress', progress); }
  function saveSession() {
    if (!session) return Promise.resolve();
    return kvSet('session', session);
  }
  function queueSave() {
    if (saveTimer) return;
    saveTimer = setTimeout(function () { saveTimer = null; saveSession(); }, 120);
  }

  // ---------- Dates + dailies ----------
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function dateKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseDateKey(k) { var p = k.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function todayKey() { return dateKey(new Date()); }
  function dayNumber(k) { var p = k.split('-').map(Number); return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); }
  function isSunday(k) { var p = k.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay() === 0; }
  function weekKey() {
    var d = new Date(); var day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day);
    return dateKey(d);
  }
  function dailyLevelFor(k) {
    var pool = DAILY.pool || [];
    if (!pool.length) return null;
    var expert = [], normal = [];
    pool.forEach(function (l, i) { if (i % 6 === 4) expert.push(l); else normal.push(l); });
    var sun = isSunday(k);
    var list = sun && expert.length ? expert : normal;
    var n = dayNumber(k);
    return list[((n % list.length) + list.length) % list.length];
  }
  function dailyDates() {
    var out = [];
    var start = parseDateKey(DAILY_START), today = parseDateKey(todayKey());
    if (today < start) today = start;
    var d = new Date(today);
    for (var i = 0; i < 400 && d >= start; i++) { out.push(dateKey(d)); d.setDate(d.getDate() - 1); }
    return out;
  }

  // ---------- Progress helpers ----------
  function nextCampaignId() {
    for (var i = 0; i < LEVELS.length; i++) if (!progress.stars[LEVELS[i].id]) return LEVELS[i].id;
    return LEVELS[LEVELS.length - 1].id;
  }
  function isUnlocked(id) {
    var idx = LEVELS.findIndex(function (l) { return l.id === id; });
    if (idx <= 0) return idx === 0;
    return (progress.stars[LEVELS[idx - 1].id] || 0) > 0;
  }
  function worldUnlocked(n) {
    if (n <= 1) return true;
    var prev = 'W' + (n - 1) + '-L050';
    return (progress.stars[prev] || 0) > 0;
  }
  function worldCleared(n) {
    var c = 0; for (var i = 1; i <= 50; i++) if (progress.stars['W' + n + '-L' + (i < 10 ? '00' + i : i < 100 ? '0' + i : i)]) c++;
    return c;
  }
  function starsFor(moves, par) { if (moves <= par) return 3; if (moves <= Math.ceil(par * 1.25)) return 2; return 1; }
  function starSvg(on, i) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" class="' + (on ? 'win-star-pop" style="animation-delay:' + (i * 0.12) + 's' : '') + '"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9z" fill="' + (on ? '#f2c230' : '#e4d8c2') + '" stroke="#172b45" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  }

  function applyWin(kind, key, level, stars, moves) {
    var rewards = [];
    var prevStars = kind === 'campaign' ? (progress.stars[key] || 0) : ((progress.daily[key] && progress.daily[key].stars) || 0);
    var gained = Math.max(0, stars - prevStars);
    if (kind === 'campaign') {
      if (stars > prevStars) progress.stars[key] = stars;
      if (!progress.bestMoves[key] || moves < progress.bestMoves[key]) progress.bestMoves[key] = moves;
      if (prevStars === 0) { progress.hints += 1; rewards.push('+1 hint for clearing the level'); }
      if (stars === 3 && prevStars < 3) { progress.hints += 2; progress.tokens.swap += 1; rewards.push('+2 hints and +1 Passenger Swap for 3 stars'); }
    } else {
      var prev = progress.daily[key] || { stars: 0, moves: 0 };
      var firstClear = !progress.daily[key];
      progress.daily[key] = { stars: Math.max(prev.stars, stars), moves: prev.moves ? Math.min(prev.moves, moves) : moves };
      if (firstClear) {
        progress.hints += 1; progress.tokens.swap += 1; progress.tokens.shuffle += 1;
        rewards.push('+1 hint, +1 Passenger Swap and +1 Belt Shuffle for today\'s puzzle');
      }
      if (stars === 3 && prev.stars < 3) { progress.hints += 2; progress.tokens.swap += 1; rewards.push('+2 hints and +1 Passenger Swap for 3 stars'); }
    }
    progress.starsTotal += gained;
    while (Math.floor(progress.starsTotal / 25) > progress.extraGiven) {
      progress.extraGiven += 1;
      if (progress.tokens.extra < 5) { progress.tokens.extra += 1; rewards.push('+1 Extra Slot Token (' + progress.starsTotal + ' stars)'); }
      else rewards.push('Star total reached ' + (progress.extraGiven * 25) + ' (Extra Slot Tokens are at the max of 5)');
    }
    var wk = weekKey();
    if (progress.week.key !== wk) progress.week = { key: wk, stars: 0, shuffleGiven: false };
    progress.week.stars += gained;
    if (progress.week.stars >= 20 && !progress.week.shuffleGiven && gained > 0) {
      progress.week.shuffleGiven = true; progress.tokens.shuffle += 1; rewards.push('+1 Belt Shuffle (20 stars this week)');
    }
    progress.last = kind === 'campaign' ? { kind: 'campaign', id: level.id } : { kind: 'daily', id: level.id, date: key };
    saveProgress();
    return rewards;
  }

  // ---------- Router + screens ----------
  var currentScreen = 'home';
  var screenEls = ['home', 'worlds', 'map', 'daily', 'settings', 'game'];
  function setScreen(name) {
    currentScreen = name;
    screenEls.forEach(function (s) { $('screen-' + s).hidden = s !== name; });
    $('hud').hidden = name !== 'game';
    $('canvas-wrap').hidden = name !== 'game';
    if (name !== 'game') { stopLoop(); }
  }
  function go(path) {
    var h = '#/' + path;
    if (location.hash === h) route(); else location.hash = h;
  }
  function parseHash() {
    return location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  }
  function route() {
    closeDialog();
    var p = parseHash();
    if (p[0] === 'worlds') { showWorlds(); return; }
    if (p[0] === 'world') { showMap(clamp(parseInt(p[1], 10) || 1, 1, 6)); return; }
    if (p[0] === 'play' && p[1] && BY_ID[p[1]]) { openGame('campaign', p[1], null); return; }
    if (p[0] === 'daily' && p[1] && /^\d{4}-\d{2}-\d{2}$/.test(p[1])) {
      if (p[1] > todayKey()) { go('daily'); return; }
      openGame('daily', dailyLevelFor(p[1]).id, p[1]); return;
    }
    if (p[0] === 'daily') { showDaily(); return; }
    if (p[0] === 'settings') { showSettings(); return; }
    showHome();
  }
  window.addEventListener('hashchange', route);

  function live(msg) { $('live').textContent = msg; }

  var toastTimer = null;
  function toast(msg) {
    var el = $('toast'); el.textContent = msg; el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  // ---------- Home ----------
  function showHome() {
    if (currentScreen === 'game') leaveGame();
    setScreen('home');
    var cont = session && session.id && (session.moves > 0 || (session.history && session.history.length > 0));
    var contLabel = '';
    if (cont) {
      var lv = session.kind === 'campaign' ? BY_ID[session.id] : dailyLevelFor(session.date);
      if (lv) contLabel = session.kind === 'campaign' ? 'Level ' + levelNumber(lv.id) + ' · ' + WORLD_NAME[lv.world] : 'Daily puzzle · ' + session.date;
    }
    var nextId = nextCampaignId();
    var nextLv = BY_ID[nextId];
    var cleared = LEVELS.filter(function (l) { return progress.stars[l.id]; }).length;
    var html = '' +
      '<div class="hero">' +
        '<img class="hero-mark" src="icons/icon-192.png" alt="" width="86" height="86">' +
        '<h1>Rush Hour <span>Loop</span></h1>' +
        '<p>Untangle the lot. Match the belt. Send everyone home.</p>' +
      '</div>' +
      '<div class="menu">' +
        (cont ? '<button class="menu-btn continue" type="button" data-go="continue"><span class="m-ico" aria-hidden="true">&#9658;</span><span class="m-txt"><span class="m-title">Continue</span><span class="m-sub">' + esc(contLabel) + ' · ' + session.moves + ' ' + (session.moves === 1 ? 'move' : 'moves') + '</span></span></button>' : '') +
        '<button class="menu-btn play" type="button" data-go="play"><span class="m-ico" aria-hidden="true">&#9658;</span><span class="m-txt"><span class="m-title">Play</span><span class="m-sub">' + (cleared >= 300 ? 'All 300 levels cleared. Replay any level.' : 'Level ' + levelNumber(nextId) + ' · ' + WORLD_NAME[nextLv.world]) + '</span></span></button>' +
        '<button class="menu-btn" type="button" data-go="daily"><span class="m-ico" aria-hidden="true">&#9788;</span><span class="m-txt"><span class="m-title">Daily Puzzle</span><span class="m-sub">' + (progress.daily[todayKey()] ? 'Done today. Archive is open.' : 'A new puzzle each day') + '</span></span></button>' +
        '<button class="menu-btn" type="button" data-go="worlds"><span class="m-ico" aria-hidden="true">&#9635;</span><span class="m-txt"><span class="m-title">Worlds</span><span class="m-sub">' + cleared + ' / 300 cleared</span></span></button>' +
        '<button class="menu-btn" type="button" data-go="settings"><span class="m-ico" aria-hidden="true">&#9881;</span><span class="m-txt"><span class="m-title">Settings</span><span class="m-sub">Sound, reading, save data</span></span></button>' +
      '</div>' +
      '<details class="about"><summary>About this game</summary>' +
        '<p>Rush Hour Loop - the traffic puzzle that respects you. Play it free, right here in your browser. Passengers are looping. The lot is jammed. You are the only way home. Tap the right vehicles in the right order, fill them with matching passengers from the belt, and clear the lot - a calm, clever color-match traffic puzzle with 300 hand-built levels. No download, no install, no account.</p>' +
        '<p>Every level is provably solvable for free - checked by software before it goes live, with the slots the level gives you. No boosters needed. No ads. Nothing to buy. No timers, no lives, no energy. Undo is free and unlimited. Playable without color. Plays offline after your first visit, with no account and no tracking. Your save stays in your own browser: export it or delete it, right here.</p>' +
        '<dl><dt>Price</dt><dd>Free. No purchases.</dd><dt>Advertising</dt><dd>None.</dd><dt>Data collected</dt><dd>None. Saves stay in your browser.</dd><dt>Offline</dt><dd>Fully playable after the first load. You can add it to your home screen.</dd></dl>' +
        '<h3 class="about-h">How to play</h3>' +
        '<ol class="about-steps"><li>Look at the belt at the top. The front group waits at the yellow gate.</li><li>Tap a vehicle in the lot. It drives to the lowest free slot.</li><li>Matching passengers board from the front of the belt, in belt order. A full vehicle leaves.</li><li>Clear the belt and the lot. Every level can be won with the slots it gives you. Undo is always free.</li></ol>' +
        '<h3 class="about-h">Color key</h3><p>Every color has its own pattern and icon. You can play without seeing color at all.</p>' +
        '<div class="key-grid">' + Object.keys(rules.COLORS).map(function (k) { var cc = rules.COLORS[k]; return '<div class="key-item"><canvas class="key-swatch" data-color="' + k + '" width="76" height="76" aria-hidden="true"></canvas><span>' + esc(cc.name) + '<br><small>' + esc(cc.pattern) + ' pattern · ' + esc(cc.icon) + ' icon</small></span></div>'; }).join('') + '</div>' +
      '</details>' +
      '<p class="home-foot">Version ' + APP_VERSION + ' · ' + LEVELS.length + ' certified levels · made for Rudy Bochek</p>';
    var el = $('screen-home'); el.innerHTML = html;
    el.querySelectorAll('canvas.key-swatch').forEach(function (cv) {
      var c = cv.getContext('2d'); c.scale(2, 2);
      art.drawPassengerToken(c, cv.getAttribute('data-color'), 2, 2, 34, 34, {});
    });
    el.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-go');
        if (a === 'continue') continueSession();
        else if (a === 'play') go('play/' + nextId);
        else go(a);
      });
    });
  }
  var LOCK_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>';
  var WORLD_NAME = {};
  WORLDS.forEach(function (w) { WORLD_NAME[w.id] = w.name; });
  function levelNumber(id) { return parseInt(id.slice(4), 10); }
  function continueSession() {
    if (!session) { go('play/' + nextCampaignId()); return; }
    if (session.kind === 'daily') go('daily/' + session.date);
    else go('play/' + session.id);
  }

  // ---------- Worlds ----------
  var WORLD_COLORS = { 1: '#d98a3d', 2: '#4f86c6', 3: '#5aa063', 4: '#2fa6b8', 5: '#7b58cc', 6: '#6f93b8' };
  function showWorlds() {
    if (currentScreen === 'game') leaveGame();
    setScreen('worlds');
    var html = '<div class="page-head"><button class="icon-btn" type="button" data-nav="home" aria-label="Back to home">&#8249;</button><h2>Worlds</h2></div>' +
      '<p class="page-sub">Six worlds, 50 levels each. Every level unlocks the next with a 1-star clear. Completed levels can always be replayed.</p>';
    WORLDS.forEach(function (w) {
      var un = worldUnlocked(w.id), c = worldCleared(w.id);
      html += '<button class="world-row" type="button" data-world="' + w.id + '"' + (un ? '' : ' disabled') + '>' +
        '<span class="world-badge" style="background:' + WORLD_COLORS[w.id] + '">' + w.id + '</span>' +
        '<span class="world-info"><span class="world-name">' + esc(w.name) + (un ? '' : ' &#128274;') + '</span><span class="world-flavor">' + esc(w.flavor) + '</span>' +
        '<span class="world-prog">' + (un ? c + ' / 50 cleared' : 'Clear the world before this one to open it') + '</span></span>' +
        '<span class="chev" aria-hidden="true">&#8250;</span></button>';
    });
    var el = $('screen-worlds'); el.innerHTML = html;
    el.querySelector('[data-nav="home"]').addEventListener('click', function () { go(''); });
    el.querySelectorAll('[data-world]').forEach(function (b) {
      b.addEventListener('click', function () { if (!b.disabled) go('world/' + b.getAttribute('data-world')); });
    });
  }

  // ---------- Map ----------
  function tierOfIndex(idx) { return idx <= 25 ? 'Relaxed' : idx <= 42 ? 'Standard' : 'Expert'; }
  function showMap(world) {
    if (currentScreen === 'game') leaveGame();
    setScreen('map');
    var w = WORLDS[world - 1];
    var html = '<div class="page-head"><button class="icon-btn" type="button" data-nav="worlds" aria-label="Back to worlds">&#8249;</button><h2>' + esc(w.name) + '</h2></div>' +
      '<div class="map-world-head"><span class="world-badge" style="background:' + WORLD_COLORS[world] + '">' + world + '</span><div><div class="world-flavor">' + esc(w.flavor) + '</div><div class="world-prog" style="color:var(--accent-strong);font-weight:800;font-size:.84rem;margin-top:3px">' + worldCleared(world) + ' / 50 cleared</div></div></div>' +
      '<div class="map-tiers"><span>Relaxed: levels 1-25</span><span>Standard: 26-42</span><span>Expert: 43-50</span></div><div class="map-grid">';
    for (var i = 1; i <= 50; i++) {
      var id = 'W' + world + '-L' + (i < 10 ? '00' + i : i < 100 ? '0' + i : '' + i);
      var st = progress.stars[id] || 0, un = isUnlocked(id);
      var idxInWorld = i;
      var tier = tierOfIndex(idxInWorld);
      var cls = 'node' + (st ? ' done' : '') + (!un ? ' locked' : '') + (un && !st ? ' next' : '');
      var stars = '<span class="n-stars" aria-label="' + (st ? st + ' of 3 stars' : 'no stars yet') + '">' + [1, 2, 3].map(function (k) { return '<span class="' + (st >= k ? 'on' : '') + '">&#9733;</span>'; }).join('') + '</span>';
      var badge = (i === 1 ? '<span class="n-tier tier-Relaxed">Relaxed</span>' : i === 26 ? '<span class="n-tier tier-Standard">Standard</span>' : i >= 43 ? '<span class="n-tier tier-Expert">Expert</span>' : '');
      html += '<button class="' + cls + '" type="button" data-id="' + id + '" aria-label="Level ' + i + ', ' + tier + (st ? ', ' + st + ' stars' : '') + (un ? '' : ', locked') + '">' + badge +
        (un ? '<span class="n-num">' + i + '</span>' + stars : '<span class="n-lock" aria-hidden="true">' + LOCK_SVG + '</span><span class="n-num">' + i + '</span>') + '</button>';
    }
    html += '</div>';
    if (world < 6 && worldUnlocked(world + 1)) html += '<div class="map-nextworld"><button class="btn btn-primary" style="width:100%" type="button" data-nav="world/' + (world + 1) + '">Next world: ' + esc(WORLDS[world].name) + ' &#8250;</button></div>';
    if (world > 1) html += '<div class="map-world-nav"><button class="btn btn-ghost" type="button" data-nav="world/' + (world - 1) + '">&#8249; ' + esc(WORLDS[world - 2].name) + '</button></div>';
    var el = $('screen-map'); el.innerHTML = html;
    el.querySelectorAll('[data-nav]').forEach(function (b) { b.addEventListener('click', function () { go(b.getAttribute('data-nav')); }); });
    el.querySelectorAll('.node').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id');
        if (!isUnlocked(id)) { toast('Clear the level before it to open this one.'); return; }
        go('play/' + id);
      });
    });
  }

  // ---------- Daily ----------
  function showDaily() {
    if (currentScreen === 'game') leaveGame();
    setScreen('daily');
    var tk = todayKey();
    var todayLv = dailyLevelFor(tk);
    var td = progress.daily[tk];
    var html = '<div class="page-head"><button class="icon-btn" type="button" data-nav="home" aria-label="Back to home">&#8249;</button><h2>Daily Puzzle</h2></div>' +
      '<div class="today-card"><h3>Today · ' + esc(parseDateKey(tk).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })) + '</h3>' +
      '<p>' + (isSunday(tk) ? 'Sunday is an Expert daily. ' : '') + 'A fresh certified puzzle every day. No streaks. Miss a day and nothing is lost. Today\'s clear earns a Passenger Swap and a Belt Shuffle. Every past daily stays open in the archive below.</p>' +
      '<button class="btn btn-primary" style="width:100%" type="button" id="daily-play">' + (td ? 'Play today again' : 'Play today\'s puzzle') + ' · ' + (todayLv ? todayLv.tier : '') + '</button>' +
      (td ? '<p style="margin:10px 0 0;font-weight:800;color:var(--accent-strong)">Cleared today · ' + '&#9733;'.repeat(td.stars) + '</p>' : '') + '</div>' +
      '<div class="set-group" style="padding:10px 14px"><h3 style="margin-top:4px">Your earned helpers</h3><div class="tokens-row"><span class="token-chip">Extra Slot <b>' + progress.tokens.extra + '</b></span><span class="token-chip">Belt Shuffle <b>' + progress.tokens.shuffle + '</b></span><span class="token-chip">Passenger Swap <b>' + progress.tokens.swap + '</b></span><span class="token-chip">Hints <b>' + progress.hints + '</b></span></div><p style="margin:6px 0 4px;color:var(--soft);font-size:.8rem">Helpers are earned by playing. They are never sold and never needed.</p></div>' +
      '<h3 style="margin:16px 0 8px;font-family:var(--display);font-size:1.25rem">Archive</h3><div class="daily-list" id="daily-list"></div>';
    var el = $('screen-daily'); el.innerHTML = html;
    el.querySelector('[data-nav="home"]').addEventListener('click', function () { go(''); });
    $('daily-play').addEventListener('click', function () { go('daily/' + tk); });
    var list = $('daily-list'), dates = dailyDates();
    dates.forEach(function (k, i) {
      var lv = dailyLevelFor(k), d = progress.daily[k];
      var b = document.createElement('button');
      b.className = 'daily-row'; b.type = 'button';
      b.innerHTML = '<span class="d-date">' + (i === 0 ? 'Today · ' : '') + esc(parseDateKey(k).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })) + '</span>' +
        '<span class="d-meta">' + lv.tier + (isSunday(k) ? ' · Sunday' : '') + '</span>' + (d ? '<span class="d-stars" aria-label="' + d.stars + ' stars">' + '&#9733;'.repeat(d.stars) + '</span>' : '');
      b.addEventListener('click', function () { go('daily/' + k); });
      list.appendChild(b);
    });
  }

  // ---------- Settings ----------
  function showSettings() {
    if (currentScreen === 'game') leaveGame();
    setScreen('settings');
    function row(key, name, desc) {
      return '<div class="set-row"><div class="set-info"><div class="set-name">' + name + '</div><div class="set-desc">' + desc + '</div></div>' +
        '<button class="toggle" type="button" role="switch" aria-label="' + name + '" aria-pressed="' + (settings[key] ? 'true' : 'false') + '" data-set="' + key + '"></button></div>';
    }
    var html = '<div class="page-head"><button class="icon-btn" type="button" data-nav="home" aria-label="Back to home">&#8249;</button><h2>Settings</h2></div>' +
      '<div class="set-group"><h3>Sound</h3>' + row('sound', 'Sound effects', 'Taps, a soft honk, boarding pops and the win tune.') + row('music', 'Gentle music', 'A quiet bed of chords for each world.') + row('honk', 'Blocked honk', 'One soft honk when a blocked vehicle is tapped.') + '</div>' +
      '<div class="set-group"><h3>Motion and reading</h3>' + row('beltMotion', 'Belt motion', 'The belt drifts slowly. It never changes who can board.') + row('reducedMotion', 'Reduced motion', 'Still confetti, no shake, and a still belt.') + row('highContrast', 'High contrast', 'Darker lot, thicker outlines, larger arrows, stronger patterns.') + row('hintsOn', 'Hints', 'Show the Hint button in levels.') + '</div>' +
      '<div class="set-group"><h3>Your save</h3>' +
        '<p style="margin:8px 0 4px;color:var(--soft);font-size:.84rem;line-height:1.4">Your save lives in this browser only. Nothing is sent anywhere. Export it to keep a copy, import it on another device, or delete it all at once.</p>' +
        '<div class="save-actions"><button class="btn" type="button" id="save-export">Export my save</button><button class="btn" type="button" id="save-import">Import a save</button><button class="btn" type="button" id="save-delete" style="border-color:var(--bad);color:var(--bad)">Delete all my data</button></div></div>' +
      '<p class="version-line">Rush Hour Loop version ' + APP_VERSION + '<br>Rules ' + rules.VERSION + ' · ' + LEVELS.length + ' levels + ' + (DAILY.pool || []).length + ' daily puzzles<br>Free. No ads. No purchases. No accounts. No tracking.</p>';
    var el = $('screen-settings'); el.innerHTML = html;
    el.querySelector('[data-nav="home"]').addEventListener('click', function () { go(''); });
    el.querySelectorAll('[data-set]').forEach(function (b) {
      b.addEventListener('click', function () { setSetting(b.getAttribute('data-set'), !settings[b.getAttribute('data-set')]); showSettings(); });
    });
    $('save-export').addEventListener('click', exportSave);
    $('save-import').addEventListener('click', function () { $('import-file').click(); });
    $('save-delete').addEventListener('click', confirmDelete);
  }
  function setSetting(key, val) {
    settings[key] = val; saveSettings(); applySettings();
  }
  function applySettings() {
    document.body.classList.toggle('hc', !!settings.highContrast);
    document.body.classList.toggle('rm', !!settings.reducedMotion);
    audio.configure(settings);
    if ($('btn-hint')) $('btn-hint').style.visibility = settings.hintsOn ? '' : 'hidden';
  }

  // ---------- Export / import / delete ----------
  function exportSave() {
    var data = { app: 'rush-hour-loop', version: 1, exported: new Date().toISOString(), settings: settings, progress: progress, session: session };
    var blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'rush-hour-loop-save-' + todayKey().replace(/-/g, '') + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    toast('Save file downloaded.');
    live('Save file downloaded.');
  }
  $('import-file').addEventListener('change', function (ev) {
    var f = ev.target.files && ev.target.files[0]; ev.target.value = '';
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var obj = JSON.parse(String(reader.result));
        if (!obj || obj.app !== 'rush-hour-loop') throw new Error('not a Rush Hour Loop save');
        if (obj.version !== 1) throw new Error('unsupported save version ' + obj.version);
        if (typeof obj.progress !== 'object' || obj.progress === null) throw new Error('missing progress');
        progress = sanitizeProgress(obj.progress);
        if (obj.settings && typeof obj.settings === 'object') {
          Object.keys(DEFAULT_SETTINGS).forEach(function (k) { if (typeof obj.settings[k] === 'boolean') settings[k] = obj.settings[k]; });
          saveSettings();
        }
        session = null;
        if (obj.session && obj.session.id && obj.session.state && BY_ID[obj.session.id] && (obj.session.kind !== 'daily')) session = obj.session;
        applySettings(); saveProgress(); saveSession();
        toast('Save loaded.');
        live('Save loaded.');
        showSettings();
      } catch (err) {
        openDialog('<h2>Could not load that file</h2><p>This file is not a Rush Hour Loop save, or it is damaged.</p><div class="dlg-actions"><button class="btn btn-primary" data-close type="button">OK</button></div>');
      }
    };
    reader.readAsText(f);
  });
  function confirmDelete() {
    openDialog('<h2>Delete all your data?</h2><p>This removes your stars, hints, earned helpers, daily record, settings, saved level and the offline game files from this browser. It cannot be undone.</p>' +
      '<div class="dlg-actions"><button class="btn btn-primary" id="del-no" type="button" data-close>Keep my data</button><button class="btn" id="del-yes" type="button" style="border-color:var(--bad);color:var(--bad)">Delete everything</button></div>', {
      onMount: function () {
        $('del-yes').addEventListener('click', function () {
          deleteAllData();
        });
      }
    });
  }
  function deleteAllData() {
    session = null; progress = defaultProgress(); settings = Object.assign({}, DEFAULT_SETTINGS);
    try {
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf('rhl-') === 0) localStorage.removeItem(k); });
    } catch (e) {}
    try { if (window.caches && caches.keys) caches.keys().then(function (keys) { keys.forEach(function (k) { if (k.indexOf('rhl-') === 0) caches.delete(k); }); }); } catch (e) {}
    var done = function () {
      applySettings(); closeDialog(); go(''); toast('All save data deleted.'); live('All save data deleted.');
      if (currentScreen === 'settings' || currentScreen === 'home') route();
    };
    try {
      if (dbPromise) dbPromise.then(function (db) { try { db.close(); } catch (e) {} }).catch(function () {}).then(function () { dbPromise = null; });
      var req = indexedDB.deleteDatabase(DB_NAME);
      req.onsuccess = req.onerror = req.onblocked = function () { done(); };
      setTimeout(done, 600);
    } catch (e) { done(); }
  }

  // ---------- Dialogs ----------
  var dialogOpen = false, dialogOnClose = null, lastFocus = null;
  function openDialog(html, opts) {
    opts = opts || {};
    lastFocus = document.activeElement;
    var body = $('dlg-body'); body.innerHTML = html;
    $('dlg-close').hidden = !!opts.noClose;
    $('overlay').hidden = false; dialogOpen = true; dialogOnClose = opts.onClose || null;
    body.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { closeDialog(); }); });
    if (opts.onMount) opts.onMount();
    var f = body.querySelector('button, [href], input, select, textarea');
    if (f) setTimeout(function () { try { f.focus(); } catch (e) {} }, 30);
  }
  function closeDialog() {
    if (!dialogOpen) return;
    $('overlay').hidden = true; dialogOpen = false; $('dlg-body').innerHTML = '';
    var cb = dialogOnClose; dialogOnClose = null;
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    if (cb) cb();
  }
  $('dlg-close').addEventListener('click', function () { closeDialog(); });
  $('overlay').addEventListener('pointerdown', function (ev) { if (ev.target === $('overlay')) closeDialog(); });

  // ---------- Game ----------
  var G = null;        // active game
  var cv = $('board'), cx2d = cv.getContext('2d');
  var rafId = 0, loopOn = false;

  function openGame(kind, id, date) {
    var level = kind === 'campaign' ? BY_ID[id] : dailyLevelFor(date);
    if (!level) { go(''); return; }
    if (kind === 'campaign' && !isUnlocked(id) && (!session || session.id !== id)) { toast('Clear the level before it to open this one.'); go('worlds'); return; }
    if (session && session.kind === kind && session.levelId === level.id && (kind !== 'daily' || session.date === date) && session.state && session.levelVersion === APP_VERSION + ':' + level.id + ':' + (date || '')) {
      restoreGame(session, level, kind, date);
    } else {
      startNewGame(level, kind, date);
    }
    setScreen('game');
    showHud();
    resizeCanvas();
    startLoop();
    updateUi();
    live(hudTitle());
  }
  function hudTitle() {
    if (!G) return '';
    return G.kind === 'campaign' ? 'Level ' + levelNumber(G.level.id) + ', ' + WORLD_NAME[G.level.world] : 'Daily, ' + G.date + ', ' + G.level.tier;
  }
  function showHud() {
    if (!G) return;
    $('hud-title').textContent = G.kind === 'campaign' ? 'Level ' + levelNumber(G.level.id) : 'Daily puzzle';
    $('hud-sub').textContent = (G.kind === 'campaign' ? WORLD_NAME[G.level.world] + ' · ' : G.date + ' · ') + G.level.tier;
    $('hud-par').textContent = G.par;
    $('hud-back').setAttribute('aria-label', G.kind === 'campaign' ? 'Back to map' : 'Back to daily puzzles');
    $('btn-hint').style.visibility = settings.hintsOn ? '' : 'hidden';
  }
  function mechName(m) { return { oneway: 'one-way', dbl: 'double bus', keys: 'keys', frozen: 'ice', mystery: 'mystery', multi: '2 stops', roundabout: 'roundabout' }[m] || m; }
  function startNewGame(level, kind, date) {
    var ctx = rules.prepare(level);
    var st = rules.initState(ctx);
    G = {
      kind: kind, date: date || null, level: level, ctx: ctx, par: level.vehicles.length,
      state: st, history: [], moves: 0, timeMs: 0, extraUsed: false,
      world: level.world, tier: level.tier,
      anims: [], shake: null, blockers: null, hintId: null, hintText: '', hintDead: false,
      keyFocus: null, pending: null, confetti: [], win: false, layout: null, view: null,
      lastTick: performance.now(), saveAt: 0
    };
    hideStuck(); hideHint();
    session = { v: 1, kind: kind, date: date || null, id: level.id, levelId: level.id, levelVersion: APP_VERSION + ':' + level.id + ':' + (date || ''), state: st, history: [], moves: 0, timeMs: 0, extraUsed: false };
    if (kind === 'campaign') { progress.last = { kind: 'campaign', id: level.id }; }
    else { progress.last = { kind: 'daily', id: level.id, date: date }; }
    saveProgress(); saveSession();
    audio.setWorld(level.world);
    audio.music(level.world);
  }
  function restoreGame(s, level, kind, date) {
    var ctx = rules.prepare(level);
    G = {
      kind: kind, date: date || null, level: level, ctx: ctx, par: level.vehicles.length,
      state: s.state, history: s.history || [], moves: s.moves || 0, timeMs: s.timeMs || 0, extraUsed: !!s.extraUsed,
      world: level.world, tier: level.tier,
      anims: [], shake: null, blockers: null, hintId: null, hintText: '', hintDead: false,
      keyFocus: null, pending: null, confetti: [], win: false, layout: null, view: null,
      lastTick: performance.now(), saveAt: 0
    };
    hideStuck(); hideHint();
    audio.setWorld(level.world);
    audio.music(level.world);
  }
  function leaveGame() {
    if (!G) return;
    if (session && !G.win) { session.state = G.state; session.history = G.history; session.moves = G.moves; session.timeMs = Math.round(G.timeMs); }
    saveSession(); saveProgress();
    stopLoop();
  }
  function syncSession() {
    if (!session || !G) return;
    session.state = G.state; session.history = G.history; session.moves = G.moves; session.timeMs = Math.round(G.timeMs); session.extraUsed = G.extraUsed;
    queueSave();
  }
  function updateUi() {
    if (!G) return;
    $('hud-moves').textContent = G.moves;
    $('btn-undo').disabled = G.history.length === 0;
    $('stuck-undo').disabled = false;
    $('hint-count').textContent = progress.hints;
    var showStuck = !G.win && rules.isStuck(G.ctx, G.state);
    $('stuck-banner').hidden = !showStuck;
    if (showStuck) hideHint();
  }
  function hideStuck() { $('stuck-banner').hidden = true; }
  function hideHint() { $('hint-bubble').hidden = true; G && (G.hintId = null); }
  function showHint(msg, dead) {
    var el = $('hint-bubble'); el.textContent = msg; el.classList.toggle('stuck-hint', !!dead); el.hidden = false;
    if (G) { G.hintText = msg; G.hintDead = !!dead; }
  }

  // ---------- Moves ----------
  function tapVehicle(id) {
    if (!G || G.win || dialogOpen) return;
    var m = rules.movable(G.ctx, G.state, id);
    var veh = G.ctx.veh[id];
    if (!m.ok) {
      G.shake = { id: id, t0: performance.now() };
      var now = performance.now();
      if (m.reason === 'blocked') {
        G.blockers = { ids: m.blockers, t0: now, dur: 1000 };
        var names = m.blockers.map(function (b) { return b === '#island' ? 'the island' : colorTypeName(b); });
        toast('Blocked by ' + names.join(' and ') + '.');
        live('Blocked by ' + names.join(' and ') + '.');
        audio.blocked();
      } else if (m.reason === 'frozen') {
        var need = 2 - G.state.v[id].thaw;
        toast('Frozen in ice. Move ' + need + ' more ' + rules.COLORS[veh.color].name + ' ' + (need === 1 ? 'vehicle' : 'vehicles') + ' to crack it.');
        live('Frozen. Move ' + need + ' more same-color vehicles.');
        audio.blocked();
      } else if (m.reason === 'locked') {
        G.blockers = { ids: [veh.locked_by], t0: now, dur: 1400, key: true };
        toast('Locked. Send the key first: ' + colorTypeName(veh.locked_by) + '.');
        live('Locked. Send the key vehicle first.');
        audio.blocked();
      } else if (m.reason === 'ringwait') {
        toast('In the roundabout. It can leave when it reaches its exit arrow.');
        live('Roundabout vehicle is waiting for its exit.');
        audio.blocked();
      } else if (m.reason === 'nofree') {
        toast('All slots are full. Undo one move, or restart.');
        live('All slots are full.');
        audio.blocked();
      }
      return;
    }
    commitMove(id, m);
  }
  function colorTypeName(id) {
    var v = G.ctx.veh[id];
    return rules.COLORS[v.color].name + ' ' + rules.TYPES[v.type].label.toLowerCase();
  }
  function commitMove(id, m) {
    var now = performance.now();
    var r = rules.applyMove(G.ctx, G.state, id);
    if (!r.ok) return;
    var fromRect = vehRect(id);
    G.history.push({ st: G.state, m: G.moves });
    G.state = r.state;
    G.moves += 1;
    G.hintId = null;
    if (!G.hintText || !G.hintDead) hideHint();
    // Animations (cosmetic only).
    G.anims.push({ type: 'enter', t0: now, dur: 240, from: fromRect, slot: r.events.slot, dir: m.dir, color: G.ctx.veh[id].color, type0: G.ctx.veh[id].type, id: id });
    r.events.seated.forEach(function (s, i) { G.anims.push({ type: 'pop', t0: now + i * 70, dur: 260, slot: s.slot, stop2: !!s.stop2 }); });
    r.events.departed.forEach(function (depId, i) { G.anims.push({ type: 'depart', t0: now + 60 + i * 90, dur: 420, id: depId }); });
    audio.tap();
    if (r.events.departed.length) setTimeout(function () { audio.whoosh(); }, 110);
    if (r.events.seated.length) {
      var cap = rules.capOf(G.ctx.veh[id]);
      r.events.seated.forEach(function (s, i) { setTimeout(function () { audio.seated(i, cap); }, 60 + i * 60); });
    }
    // Announce
    var msg = 'Moved the ' + colorTypeName(id) + '. ';
    if (r.events.departed.length) msg += r.events.departed.length + ' vehicle full, sent out. ';
    msg += 'Moves ' + G.moves + '.';
    live(msg);
    if (rules.isWin(G.ctx, G.state)) { onWin(); return; }
    // Stuck message once, plainly.
    if (rules.isStuck(G.ctx, G.state)) { live('All slots are full and no one can board. Undo one move, or restart.'); }
    syncSession(); updateUi();
  }
  function undo() {
    if (!G || dialogOpen) return;
    if (!G.history.length) { toast('Nothing to undo.'); return; }
    if (G.win) return;
    var e = G.history.pop();
    G.state = e.st; G.moves = e.m; G.hintId = null; G.pending = null; G.anims = []; G.confetti = [];
    hideHint(); audio.undo();
    live('Undone. Moves ' + G.moves + '.');
    syncSession(); updateUi();
  }
  function confirmRestart() {
    if (!G) return;
    openDialog('<h2>Restart this level?</h2><p>This clears your moves on this try and puts every vehicle back at the start. Undo history is cleared too.</p>' +
      '<div class="dlg-actions"><button class="btn btn-primary" id="rs-yes" type="button">Restart level</button><button class="btn btn-ghost" type="button" data-close>Keep playing</button></div>', {
      onMount: function () { $('rs-yes').addEventListener('click', function () { closeDialog(); restartLevel(); }); }
    });
  }
  function restartLevel() {
    if (!G) return;
    G.state = rules.initState(G.ctx); G.history = []; G.moves = 0; G.extraUsed = false;
    G.anims = []; G.confetti = []; G.shake = null; G.blockers = null; G.pending = null; G.hintId = null; G.hintDead = false;
    hideHint(); hideStuck();
    live('Level restarted.');
    syncSession(); updateUi();
  }
  function hint() {
    if (!G || G.win || dialogOpen) return;
    if (!settings.hintsOn) { toast('Hints are off. You can turn them on in Settings.'); return; }
    if (G.hintId) { tapVehicle(G.hintId); return; }
    var res = null;
    try { res = RHL.solver ? RHL.solver.solveFrom(G.ctx, G.state, { limit: SOLVER_HINT_LIMIT }) : null; } catch (e) { res = null; }
    if (!res) { showHint('The hint helper is not loaded. Undo one move, or restart.', true); return; }
    if (!res.solvable) {
      if (res.aborted) { showHint('This board is hard to read. Undo one move first.', true); pulseUndo(); return; }
      showHint('This is a dead end. Undo one move first.', true); pulseUndo(); live('Dead end. Undo one move first.'); return;
    }
    if (progress.hints <= 0) { toast('No hints left. Clear a level to earn one.'); live('No hints left.'); return; }
    progress.hints -= 1; saveProgress();
    var id = res.solution[0];
    G.hintId = id; G.keyFocus = id;
    var r = rules.applyMove(G.ctx, G.state, id);
    var veh = G.ctx.veh[id], text;
    var what = colorTypeName(id);
    if (r.ok && r.events.departed.length) text = 'Tap the ' + what + ' in the lot. It fills and leaves.';
    else if (r.ok && r.events.seated.length) text = 'Tap the ' + what + '. It takes passengers from the belt front.';
    else text = 'Tap the ' + what + '. It clears the way for the belt front.';
    showHint(text, false);
    audio.hint(); live(text);
    updateUi();
    if (settings.sounds !== false) { /* audio already handled */ }
  }
  function pulseUndo() {
    var b = $('btn-undo'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
    setTimeout(function () { b.classList.remove('pulse'); }, 2300);
  }

  // ---------- Win ----------
  function onWin() {
    if (!G || G.win) return;
    G.win = true;
    var stars = starsFor(G.moves, G.par);
    var key = G.kind === 'campaign' ? G.level.id : G.date;
    var rewards = applyWin(G.kind, key, G.level, stars, G.moves);
    session = null; try { kvSet('session', null); } catch (e) {}
    updateUi(); hideHint();
    audio.win();
    if (!settings.reducedMotion) spawnConfetti();
    var timeSec = Math.round(G.timeMs / 1000);
    var mm = Math.floor(timeSec / 60), ss = timeSec % 60;
    var nextId = G.kind === 'campaign' ? nextCampaign(G.level.id) : null;
    var html = '<h2>' + (G.kind === 'campaign' ? 'Level ' + levelNumber(G.level.id) + ' cleared!' : 'Daily puzzle cleared!') + '</h2>' +
      '<div class="win-stars" aria-label="' + stars + ' of 3 stars">' + [1, 2, 3].map(function (k) { return starSvg(stars >= k, k - 1); }).join('') + '</div>' +
      '<div class="win-facts"><div class="win-fact"><span>Moves</span><b>' + G.moves + '</b></div><div class="win-fact"><span>Par</span><b>' + G.par + '</b></div><div class="win-fact"><span>Time</span><b>' + mm + ':' + pad2(ss) + '</b></div></div>' +
      (stars < 3 ? '<p style="margin-top:10px;font-size:.86rem;color:var(--soft)">Par is ' + G.par + ' moves. ' + (stars === 1 ? 'A replay can earn more stars.' : 'You are ' + Math.max(0, G.moves - Math.ceil(G.par * 1.25)) + ' moves from 3 stars.') + '</p>' : '') +
      (rewards.length ? '<ul class="win-rewards">' + rewards.map(function (r) { return '<li><span aria-hidden="true">&#10022;</span> ' + esc(r) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="dlg-actions">' +
        (nextId ? '<button class="btn btn-primary" id="win-next" type="button">Next Level</button>' : '') +
        '<div class="dlg-actions row" style="margin-top:0">' +
          '<button class="btn" id="win-replay" type="button">Replay</button>' +
          '<button class="btn" id="win-map" type="button">' + (G.kind === 'campaign' ? 'Map' : 'Daily list') + '</button>' +
        '</div>' +
      '</div>';
    openDialog(html, {
      onClose: function () { G && (G.win = false); },
      onMount: function () {
        if ($('win-next')) $('win-next').addEventListener('click', function () { closeDialog(); go('play/' + nextId); });
        $('win-replay').addEventListener('click', function () { closeDialog(); startNewGame(G.level, G.kind, G.date); showHud(); resizeCanvas(); updateUi(); G.timeMs = 0; syncSession(); });
        $('win-map').addEventListener('click', function () { closeDialog(); if (G.kind === 'campaign') go('world/' + G.level.world); else go('daily'); });
      }
    });
    live('Level cleared with ' + stars + ' stars in ' + G.moves + ' moves.');
  }
  function nextCampaign(id) {
    var i = LEVELS.findIndex(function (l) { return l.id === id; });
    return i >= 0 && i < LEVELS.length - 1 ? LEVELS[i + 1].id : null;
  }

  // ---------- Pause dialog ----------
  function openPause() {
    if (!G || dialogOpen) return;
    var tok = progress.tokens;
    function helper(key, name, desc, count) {
      return '<div class="helper-row"><div class="helper-info"><div class="helper-name">' + name + '</div><div class="helper-desc">' + desc + '</div><div class="helper-count">You have ' + count + '</div></div><button class="btn" type="button" data-helper="' + key + '"' + (count > 0 ? '' : ' disabled') + '>Use</button></div>';
    }
    var html = '<h2>Paused</h2><p>Take your time. There are no timers and nothing is lost by waiting.</p>' +
      '<div class="dlg-actions"><button class="btn btn-primary" type="button" data-close id="pause-resume">Resume</button></div>' +
      '<h3 style="margin:16px 0 2px;font-size:.78rem;text-transform:uppercase;letter-spacing:.1em;color:var(--soft)">Helpers (earned, never sold, never needed)</h3>' +
      helper('extra', 'Extra Slot Token', G.extraUsed ? 'Already used on this try.' : 'Adds one loading slot for this try only.', tok.extra) +
      helper('shuffle', 'Belt Shuffle', 'Rotates the belt so the next color group reaches the front sooner.', tok.shuffle) +
      helper('swap', 'Passenger Swap', 'Swaps the first two passengers at the belt front.', tok.swap) +
      '<div class="pause-grid">' +
        '<button class="pause-toggle" type="button" aria-pressed="' + (settings.sound ? 'true' : 'false') + '" data-pt="sound">Sound <span class="knob"></span></button>' +
        '<button class="pause-toggle" type="button" aria-pressed="' + (settings.music ? 'true' : 'false') + '" data-pt="music">Music <span class="knob"></span></button>' +
      '</div>' +
      '<div class="dlg-actions"><div class="dlg-actions row" style="margin-top:0"><button class="btn" type="button" id="pause-restart">Restart</button><button class="btn" type="button" id="pause-leave">' + (G.kind === 'campaign' ? 'Map' : 'Daily list') + '</button></div></div>';
    openDialog(html, {
      onMount: function () {
        $('dlg-body').querySelectorAll('[data-helper]').forEach(function (b) { b.addEventListener('click', function () { useHelper(b.getAttribute('data-helper')); }); });
        $('dlg-body').querySelectorAll('[data-pt]').forEach(function (b) {
          b.addEventListener('click', function () { var k = b.getAttribute('data-pt'); setSetting(k, !settings[k]); b.setAttribute('aria-pressed', settings[k] ? 'true' : 'false'); });
        });
        $('pause-restart').addEventListener('click', function () { closeDialog(); confirmRestart(); });
        $('pause-leave').addEventListener('click', function () { closeDialog(); if (G.kind === 'campaign') go('world/' + G.level.world); else go('daily'); });
      }
    });
  }
  function useHelper(key) {
    if (!G) return;
    var tok = progress.tokens;
    if (key === 'extra') {
      if (tok.extra <= 0 || G.extraUsed) { toast('No Extra Slot Token to use.'); return; }
      tok.extra -= 1; G.extraUsed = true;
      G.history.push({ st: G.state, m: G.moves });
      G.state = rules.addExtraSlot(G.state);
      hideStuck(); toast('An extra loading slot is open for this try.'); audio.booster();
      live('Extra slot added.');
    } else if (key === 'shuffle') {
      if (tok.shuffle <= 0) { toast('No Belt Shuffle to use.'); return; }
      var r = rules.applyBeltShuffle(G.ctx, G.state);
      if (!r) { toast('The belt has only one color left. Nothing to shuffle.'); return; }
      tok.shuffle -= 1; G.history.push({ st: G.state, m: G.moves }); G.state = r.state;
      afterHelper(r.events, 'Belt shuffled.'); audio.booster();
    } else if (key === 'swap') {
      if (tok.swap <= 0) { toast('No Passenger Swap to use.'); return; }
      var r2 = rules.applyPassengerSwap(G.ctx, G.state);
      if (!r2) { toast('There are not two passengers at the front to swap.'); return; }
      tok.swap -= 1; G.history.push({ st: G.state, m: G.moves }); G.state = r2.state;
      afterHelper(r2.events, 'Front passengers swapped.'); audio.booster();
    }
    saveProgress(); syncSession(); updateUi();
    if (!G.win && dialogOpen) { closeDialog(); }
  }
  function afterHelper(events, msg) {
    var now = performance.now();
    G.anims = [];
    events.seated.forEach(function (s, i) { G.anims.push({ type: 'pop', t0: now + i * 70, dur: 260, slot: s.slot, stop2: !!s.stop2 }); });
    events.departed.forEach(function (depId, i) { G.anims.push({ type: 'depart', t0: now + 60 + i * 90, dur: 420, id: depId }); });
    G.hintId = null; hideHint();
    toast(msg); live(msg);
    if (rules.isWin(G.ctx, G.state)) { onWin(); return; }
    if (rules.isStuck(G.ctx, G.state)) live('All slots are full and no one can board. Undo one move, or restart.');
  }

  // ---------- Layout + drawing ----------
  function resizeCanvas() {
    if (!G) return;
    var wrap = $('canvas-wrap'), r = wrap.getBoundingClientRect(), cs = getComputedStyle(wrap);
    var w = Math.max(260, Math.floor(r.width - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0)));
    var h = Math.max(280, Math.floor(r.height - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0)));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    G.view = { w: w, h: h, dpr: dpr };
    cv.width = Math.floor(w * dpr); cv.height = Math.floor(h * dpr);
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    var cols = G.level.grid[0], rows = G.level.grid[1];
    var pad = 4;
    var beltH = clamp(Math.round(h * 0.225), 106, 168);
    var zoneH = clamp(Math.round(h * 0.115), 60, 88);
    var gap = 8;
    var lotTop = pad + beltH + gap + zoneH + gap;
    var lotAvailH = h - lotTop - pad - 2;
    var cell = Math.floor(Math.min((w - pad * 2 - 6) / cols, lotAvailH / rows));
    cell = Math.max(20, cell);
    var gw = cell * cols, gh = cell * rows;
    G.layout = {
      pad: pad,
      belt: { x: pad, y: pad, w: w - pad * 2, h: beltH },
      zone: { x: pad, y: pad + beltH + gap, w: w - pad * 2, h: zoneH },
      lot: { x: Math.floor((w - gw) / 2), y: lotTop + Math.max(0, Math.floor((lotAvailH - gh) / 2)), w: gw, h: gh },
      cell: cell
    };
    G.beltGeom = null;
  }
  window.addEventListener('resize', function () { if (G && currentScreen === 'game') { resizeCanvas(); } });
  if (window.ResizeObserver) {
    try { new ResizeObserver(function () { if (G && currentScreen === 'game') { var wrap = $('canvas-wrap'); if (wrap.offsetWidth) resizeCanvas(); } }).observe($('canvas-wrap')); } catch (e) {}
  }

  function vehCells(id) {
    var veh = G.ctx.veh[id], st = G.state.v[id];
    if (veh.ring) return [rules.ringCellOf(G.ctx, veh, G.state)];
    return rules.footprint(G.ctx, veh);
  }
  function vehRect(id) {
    var L = G.layout, cells = vehCells(id);
    var minC = 99, maxC = -99, minR = 99, maxR = -99;
    cells.forEach(function (c) { minC = Math.min(minC, c[0]); maxC = Math.max(maxC, c[0]); minR = Math.min(minR, c[1]); maxR = Math.max(maxR, c[1]); });
    return { x: L.lot.x + minC * L.cell, y: L.lot.y + minR * L.cell, w: (maxC - minC + 1) * L.cell, h: (maxR - minR + 1) * L.cell };
  }
  function slotRect(i) {
    var Z = G.layout.zone, n = G.state.slots.length, g = 6;
    var bw = (Z.w - g * (n - 1)) / n;
    return { x: Z.x + i * (bw + g), y: Z.y, w: bw, h: Z.h };
  }

  function startLoop() { if (loopOn) return; loopOn = true; rafId = requestAnimationFrame(frame); }
  function stopLoop() { loopOn = false; if (rafId) cancelAnimationFrame(rafId); rafId = 0; }
  function frame(now) {
    if (!loopOn) return;
    if (G && currentScreen === 'game') {
      var dt = Math.min(100, now - G.lastTick); G.lastTick = now;
      if (!dialogOpen && !G.win) G.timeMs += dt;
      updatePending(now);
      drawBoard(now);
      if (now - G.saveAt > 4000 && G.moves > 0) { G.saveAt = now; if (!G.win) { session && (session.timeMs = Math.round(G.timeMs)); queueSave(); } }
    }
    rafId = requestAnimationFrame(frame);
  }

  function updatePending(now) {
    if (G.pending && now - G.pending.t0 >= 300) {
      var id = G.pending.id; G.pending = null;
      if (!dialogOpen) tapVehicle(id);
    }
  }

  function loopGeom() {
    if (G.beltGeom) return G.beltGeom;
    var B = G.layout.belt;
    var x0 = B.x + 38, x1 = B.x + B.w - 38;
    var yc = B.y + 44 + (B.h - 44 - 24) / 2, R = Math.max(16, (B.h - 44 - 24) / 2 - 2);
    var Lb = (x1 - x0) / 2 - R, La = Math.PI * R, Lt = (x1 - x0) - 2 * R;
    var total = 2 * Lb + 2 * La + Lt;
    G.beltGeom = { x0: x0, x1: x1, yc: yc, R: R, Lb: Lb, La: La, Lt: Lt, total: total, cx: (x0 + x1) / 2 };
    return G.beltGeom;
  }
  function posOnLoop(u) {
    var g = loopGeom(), s = ((u % 1) + 1) % 1 * g.total;
    if (s <= g.Lb) return [g.cx + s, g.yc + g.R];
    s -= g.Lb;
    if (s <= g.La) { var th = Math.PI / 2 - s / g.R; return [g.x1 - g.R + Math.cos(th) * g.R, g.yc + Math.sin(th) * g.R]; }
    s -= g.La;
    if (s <= g.Lt) return [g.x1 - g.R - s, g.yc - g.R];
    s -= g.Lt;
    if (s <= g.La) { var th2 = -Math.PI / 2 - s / g.R; return [g.x0 + g.R + Math.cos(th2) * g.R, g.yc + Math.sin(th2) * g.R]; }
    s -= g.La;
    return [g.x0 + g.R + s, g.yc + g.R];
  }
  function loopPath(c) {
    var g = loopGeom();
    c.beginPath();
    c.moveTo(g.x0 + g.R, g.yc + g.R);
    c.lineTo(g.x1 - g.R, g.yc + g.R);
    c.arc(g.x1 - g.R, g.yc, g.R, Math.PI / 2, -Math.PI / 2, false);
    c.lineTo(g.x0 + g.R, g.yc - g.R);
    c.arc(g.x0 + g.R, g.yc, g.R, -Math.PI / 2, Math.PI / 2, true);
    c.closePath();
  }

  function drawBoard(now) {
    var c = cx2d, v = G.view, L = G.layout, th = art.THEMES[G.world] || art.THEMES[1];
    var hi = !!settings.highContrast, rm = !!settings.reducedMotion;
    var t = rm ? 0 : now / 1000;
    c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    c.clearRect(0, 0, v.w, v.h);

    // ----- Belt panel -----
    var B = L.belt;
    art.drawBackdrop(c, B.x, B.y, B.w, B.h, G.world, t);
    c.save();
    art.rr(c, B.x, B.y, B.w, B.h, 18); c.clip();
    // Soft vignette so tokens read on every theme.
    var bg = c.createLinearGradient(0, B.y, 0, B.y + B.h);
    bg.addColorStop(0, 'rgba(255,255,255,0.10)'); bg.addColorStop(1, 'rgba(10,16,32,0.16)');
    c.fillStyle = bg; c.fillRect(B.x, B.y, B.w, B.h);
    c.restore();
    drawBelt(c, B, th, t, hi, rm);

    // ----- Loading zone -----
    drawZone(c, L.zone, hi, now);

    // ----- Lot -----
    drawLot(c, th, t, hi, now);

    // ----- Anims + confetti -----
    drawAnims(c, now, hi);
    drawConfetti(c, now);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  function drawBelt(c, B, th, t, hi, rm) {
    var g = loopGeom();
    c.save();
    // track
    loopPath(c);
    c.lineWidth = 16; c.strokeStyle = th.belt; c.lineJoin = 'round'; c.stroke();
    loopPath(c);
    c.lineWidth = 12; c.strokeStyle = 'rgba(255,255,255,0.10)'; c.stroke();
    // moving dashes show the gentle pace
    loopPath(c);
    c.lineWidth = 3; c.strokeStyle = th.beltHi; c.setLineDash([10, 16]);
    c.lineDashOffset = rm || !settings.beltMotion ? 0 : -(t * 14) % 26;
    c.stroke(); c.setLineDash([]);
    // direction chevrons on the track
    for (var k = 0; k < 14; k++) {
      var u = (k + 0.5) / 14, p = posOnLoop(u), p2 = posOnLoop(u + 0.004);
      var ang = Math.atan2(p2[1] - p[1], p2[0] - p[0]);
      c.save(); c.translate(p[0], p[1]); c.rotate(ang);
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2.2; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-3, -4); c.lineTo(3, 0); c.lineTo(-3, 4); c.stroke();
      c.restore();
    }
    c.restore();

    var belt = G.state.belt, n = belt.length;
    if (!n) {
      c.fillStyle = 'rgba(23,43,69,0.55)'; c.font = '800 13px ui-sans-serif, system-ui, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('Belt clear', g.cx, g.yc);
      return;
    }
    var M = Math.max(9, n), spacing = g.total / M;
    var th0 = clamp(spacing * 0.7, 15, 36), tw0 = Math.min(th0 * 1.16, spacing * 0.95);
    // stop2 marker (drawn under tokens)
    if (G.ctx.stop2) {
      var k = G.ctx.stop2, acc = 0, found = false;
      for (var i = 0; i < n && !found; i++) {
        var grp = belt[i];
        if (k < acc + grp.count) {
          var u2 = (i + (k - acc + 0.5) / grp.count) / M;
          var pp = posOnLoop(u2);
          // flag above the loop point
          var fx = clamp(pp[0], B.x + 24, B.x + B.w - 24), fy = B.y + 14;
          c.save();
          c.strokeStyle = '#172b45'; c.lineWidth = 2; c.setLineDash([3, 3]);
          c.beginPath(); c.moveTo(fx, fy + 10); c.lineTo(pp[0] + (pp[0] > g.cx ? 0 : 0), pp[1] - th0 * 0.35); c.stroke(); c.setLineDash([]);
          art.rr(c, fx - 34, fy - 11, 68, 22, 11); c.fillStyle = '#fffaf0'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#172b45'; c.stroke();
          c.fillStyle = '#172b45'; c.font = '800 11px ui-sans-serif, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('STOP 2', fx, fy + 1);
          c.restore();
          found = true;
        }
        acc += grp.count;
      }
    }
    // front gate highlight
    var fp = posOnLoop(0.5 / M);
    fp[0] = clamp(fp[0], B.x + tw0 / 2 + 2, B.x + B.w - tw0 / 2 - 2);
    c.save();
    art.rr(c, fp[0] - tw0 / 2 - 5, fp[1] - th0 / 2 - 5, tw0 + 10, th0 + 10, 11);
    c.fillStyle = 'rgba(255, 211, 77, 0.34)'; c.fill();
    c.lineWidth = 2.5; c.strokeStyle = '#ffcf3d'; c.stroke();
    c.restore();
    // tokens
    for (var j = 0; j < n; j++) {
      var grp2 = belt[j], uj = (j + 0.5) / M, pj = posOnLoop(uj);
      pj[0] = clamp(pj[0], B.x + tw0 / 2 + 2, B.x + B.w - tw0 / 2 - 2);
      var isFront = j === 0;
      var mystery = grp2.mystery && !isFront;
      art.drawPassengerToken(c, grp2.color, pj[0] - tw0 / 2, pj[1] - th0 / 2, tw0, th0, { count: grp2.count, mystery: mystery, hi: hi });
    }
    // front icon callout + gate pointer
    var fr = belt[0];
    var br = 11;
    var by = fp[1] + th0 / 2 + br + 3;
    if (by + br > B.y + B.h - 1) { by = fp[1] - th0 / 2 - br - 3; }
    art.drawIconBadge(c, fr.color, fp[0], by, br, hi ? { ring: '#0b1526' } : null);
    // small down pointer toward the loading zone
    c.save();
    c.fillStyle = '#ffcf3d'; c.strokeStyle = '#172b45'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(g.cx - 6, B.y + B.h - 12); c.lineTo(g.cx + 6, B.y + B.h - 12); c.lineTo(g.cx, B.y + B.h - 5); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  function drawZone(c, Z, hi, now) {
    var slots = G.state.slots, n = slots.length, gap = 6;
    var bw = (Z.w - gap * (n - 1)) / n;
    c.save();
    for (var i = 0; i < n; i++) {
      var x = Z.x + i * (bw + gap), y = Z.y, w = bw, h = Z.h;
      art.rr(c, x, y + 2, w, h - 4, 14);
      c.fillStyle = hi ? '#fffdf5' : 'rgba(255, 250, 240, 0.94)'; c.fill();
      c.lineWidth = hi ? 2.6 : 2; c.strokeStyle = slots[i] ? '#172b45' : (hi ? '#33445c' : '#9fb0c2');
      if (!slots[i]) { c.setLineDash([6, 5]); } c.stroke(); c.setLineDash([]);
      // bay number
      c.beginPath(); c.arc(x + 13, y + 14, 10, 0, Math.PI * 2);
      c.fillStyle = '#172b45'; c.fill();
      c.fillStyle = '#fffaf0'; c.font = '800 11px ui-sans-serif, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(i + 1), x + 13, y + 15);
      var id = slots[i];
      if (!id) continue;
      var veh = G.ctx.veh[id], st = G.state.v[id], capv = rules.capOf(veh);
      var rect = { x: x + 4, y: y + 16, w: w - 8, h: h - 34 };
      // pop pulse for freshly seated passengers
      var pop = 0;
      for (var a = 0; a < G.anims.length; a++) {
        var an = G.anims[a];
        if (an.type === 'pop' && an.slot === i && now >= an.t0 && now < an.t0 + an.dur) pop = Math.max(pop, 1 - (now - an.t0) / an.dur);
      }
      c.save();
      if (pop > 0) { var s = 1 + pop * 0.08; c.translate(rect.x + rect.w / 2, rect.y + rect.h / 2); c.scale(s, s); c.translate(-(rect.x + rect.w / 2), -(rect.y + rect.h / 2)); }
      art.drawVehicle(c, veh.color, rect, 'E', { hi: hi, badge: true, pad: 3 });
      c.restore();
      // remaining seat pips
      var rem = capv - st.load;
      var pipR = Math.max(2.2, Math.min(3.4, (w - 30) / (capv * 2.6)));
      var startX = x + 24, py = y + h - 11;
      for (var p = 0; p < capv; p++) {
        var filled = p < rem;
        c.beginPath(); c.arc(startX + p * (pipR * 2 + 1.5), py, pipR, 0, Math.PI * 2);
        c.fillStyle = filled ? '#f2a51f' : 'rgba(23, 43, 69, 0.16)'; c.fill();
        if (filled) { c.lineWidth = 1; c.strokeStyle = '#8a5a00'; c.stroke(); }
      }
      if (pipR * 2.6 * capv > w - 28) { /* tiny bays keep pips compact */ }
      if (veh.multi) {
        var tag = st.phase === 2 ? 'Stop 2' : 'Stop 1';
        c.font = '800 9px ui-sans-serif, system-ui, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle';
        var tw = c.measureText(tag).width + 10;
        art.rr(c, x + w - tw - 4, y + 5, tw, 15, 7); c.fillStyle = st.phase === 2 ? '#2f7fe0' : '#f1e6cf'; c.fill();
        c.fillStyle = st.phase === 2 ? '#fffaf0' : '#172b45'; c.fillText(tag, x + w - 9, y + 13);
      }
    }
    c.restore();
  }

  function drawLot(c, th, t, hi, now) {
    var L = L_ = G.layout.lot, cell = G.layout.cell, ctx = G.ctx, cols = ctx.cols, rows = ctx.rows;
    c.save();
    art.rr(c, L.x - 3, L.y - 3, L.w + 6, L.h + 6, 16);
    c.fillStyle = hi ? '#7b6f5c' : th.lot; c.fill();
    c.lineWidth = hi ? 3 : 2; c.strokeStyle = hi ? '#0b1526' : 'rgba(23,43,69,0.35)'; c.stroke();
    art.rr(c, L.x, L.y, L.w, L.h, 13); c.clip();
    // tiles
    for (var r = 0; r < rows; r++) for (var col = 0; col < cols; col++) {
      if ((r + col) % 2 === 0) continue;
      c.fillStyle = hi ? 'rgba(255,255,255,0.07)' : th.tile; c.fillRect(L.x + col * cell, L.y + r * cell, cell, cell);
    }
    // grid lines
    c.strokeStyle = hi ? 'rgba(11,21,38,0.35)' : th.line; c.lineWidth = 1;
    for (var i = 1; i < cols; i++) { c.beginPath(); c.moveTo(L.x + i * cell + 0.5, L.y); c.lineTo(L.x + i * cell + 0.5, L.y + L.h); c.stroke(); }
    for (var j = 1; j < rows; j++) { c.beginPath(); c.moveTo(L.x, L.y + j * cell + 0.5); c.lineTo(L.x + L.w, L.y + j * cell + 0.5); c.stroke(); }
    // one-way lanes
    (ctx.level.lanes || []).forEach(function (ln) {
      var horizontal = ln.dir === 'E' || ln.dir === 'W';
      ln.cells.forEach(function (cc) {
        var x = L.x + cc[0] * cell, y = L.y + cc[1] * cell;
        c.fillStyle = hi ? 'rgba(255, 224, 102, 0.34)' : 'rgba(70, 86, 110, 0.32)';
        c.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        c.save();
        c.translate(x + cell / 2, y + cell / 2);
        if (!horizontal) c.rotate(ln.dir === 'S' ? Math.PI / 2 : -Math.PI / 2);
        else if (ln.dir === 'W') c.rotate(Math.PI);
        c.strokeStyle = hi ? '#fff7c2' : 'rgba(255,255,255,0.72)'; c.lineWidth = Math.max(2, cell * 0.07); c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(cell * 0.12, -cell * 0.16); c.lineTo(cell * 0.28, 0); c.lineTo(cell * 0.12, cell * 0.16); c.stroke();
        c.beginPath(); c.moveTo(-cell * 0.14, -cell * 0.16); c.lineTo(cell * 0.02, 0); c.lineTo(-cell * 0.14, cell * 0.16); c.stroke();
        c.restore();
      });
    });
    // roundabout ring road
    if (ctx.ring) {
      var rb = ctx.ring, cxr = 0, cyr = 0;
      rb.cells.forEach(function (cc) { cxr += cc[0] + 0.5; cyr += cc[1] + 0.5; });
      cxr /= rb.len; cyr /= rb.len;
      var ccx = L.x + cxr * cell, ccy = L.y + cyr * cell, rr0 = cell;
      c.beginPath(); c.arc(ccx, ccy, rr0, 0, Math.PI * 2);
      c.lineWidth = cell * 0.96; c.strokeStyle = hi ? '#4a566c' : 'rgba(70, 82, 104, 0.72)'; c.stroke();
      c.beginPath(); c.arc(ccx, ccy, rr0, 0, Math.PI * 2);
      c.lineWidth = 2.5; c.setLineDash([cell * 0.26, cell * 0.22]); c.lineDashOffset = settings.beltMotion && !settings.reducedMotion ? -(t * 26) % (cell * 0.48) : 0;
      c.strokeStyle = 'rgba(255,255,255,0.75)'; c.stroke(); c.setLineDash([]);
      // clockwise arrows on the ring
      for (var a = 0; a < 8; a++) {
        var ang = (a / 8) * Math.PI * 2 + 0.2;
        c.save(); c.translate(ccx + Math.cos(ang) * rr0, ccy + Math.sin(ang) * rr0); c.rotate(ang + Math.PI / 2);
        c.fillStyle = 'rgba(255,255,255,0.85)';
        c.beginPath(); c.moveTo(0, -cell * 0.16); c.lineTo(cell * 0.13, cell * 0.1); c.lineTo(-cell * 0.13, cell * 0.1); c.closePath(); c.fill();
        c.restore();
      }
      // island
      c.beginPath(); c.arc(ccx, ccy, cell * 0.48, 0, Math.PI * 2);
      c.fillStyle = hi ? '#3f8f52' : '#6fae62'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#172b45'; c.stroke();
      c.beginPath(); c.arc(ccx, ccy - cell * 0.06, cell * 0.16, 0, Math.PI * 2); c.fillStyle = '#2e6b3f'; c.fill();
      c.fillRect(ccx - cell * 0.03, ccy, cell * 0.06, cell * 0.2);
    }
    // blocked cells
    (ctx.level.blocked || []).forEach(function (cc) {
      if (ctx.ring) return;
      var x = L.x + cc[0] * cell, y = L.y + cc[1] * cell;
      art.rr(c, x + 3, y + 3, cell - 6, cell - 6, 8); c.fillStyle = 'rgba(70,82,104,0.5)'; c.fill();
    });
    c.restore();

    // vehicles
    var occ = rules.occupancy(ctx, G.state);
    var keyUsers = {};
    ctx.order.forEach(function (id) { var v = ctx.veh[id]; if (v.locked_by) (keyUsers[v.locked_by] = keyUsers[v.locked_by] || []).push(v.locked_by); });
    var nowMs = now;
    var focusId = G.pending ? G.pending.id : (G.keyFocus || G.hintId);
    var blockerSet = {};
    if (G.blockers && nowMs < G.blockers.t0 + G.blockers.dur) G.blockers.ids.forEach(function (id) { blockerSet[id] = 1; });
    // ground arrows for Expert boards on cells in front of vehicles
    if (G.tier === 'Expert') {
      ctx.order.forEach(function (id) {
        var v = G.state.v[id]; if (v.s !== 'lot' || blockerSet[id]) return;
        var m = rules.movable(ctx, G.state, id, occ); if (!m.dir) return;
        var d = rules.DIRS[m.dir], cells = vehCells(id), f = cells[cells.length - 1];
        var tc = [f[0] + d[0], f[1] + d[1]];
        if (tc[0] < 0 || tc[0] >= cols || tc[1] < 0 || tc[1] >= rows) return;
        if (occ[tc[1] * cols + tc[0]]) return;
        art.drawArrow(c, L.x + (tc[0] + 0.5) * cell, L.y + (tc[1] + 0.5) * cell, cell * 0.3, m.dir, { fill: 'rgba(255,255,255,0.55)', stroke: 'rgba(23,43,69,0.4)', lw: 1.5 });
      });
    }
    ctx.order.forEach(function (id) {
      var v = G.state.v[id]; if (v.s !== 'lot') return;
      var veh = ctx.veh[id];
      var rect = vehRect(id);
      var dx = 0, dy = 0;
      if (G.shake && G.shake.id === id) {
        var e = (nowMs - G.shake.t0) / 380;
        if (e >= 0 && e < 1 && !settings.reducedMotion) {
          var amp = cell * 0.08 * (1 - e);
          dx = Math.sin(e * Math.PI * 6) * amp;
        }
      }
      var opts = {
        hi: hi, frozen: !!veh.frozen && v.thaw < 2, thaw: v.thaw,
        locked: !!veh.locked_by && G.state.v[veh.locked_by].s !== 'out',
        isKey: !!(keyUsers[id] && keyUsers[id].some(function (lid) { return G.state.v[lid].s !== 'out'; })),
        multi: !!veh.multi, selected: focusId === id || (G.keyFocus === id && !G.pending)
      };
      if (v.thaw < 2) opts.frozen = true;
      if (rect.x + dx < L.x - 2 || rect.y + dy < L.y - 2 || rect.x + dx + rect.w > L.x + L.w + 2 || rect.y + dy + rect.h > L.y + L.h + 2) {
        // keep vehicles inside the lot panel visually (edges sit on the border)
      }
      c.save(); c.translate(dx, dy);
      art.drawVehicle(c, veh.color, rect, veh.facing, opts);
      c.restore();
      if (blockerSet[id]) {
        c.save(); art.rr(c, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, Math.min(rect.w, rect.h) * 0.26);
        c.lineWidth = 4; c.strokeStyle = '#e5473c'; c.setLineDash([7, 4]); c.stroke(); c.restore();
      }
      if (G.blockers && G.blockers.key && blockerSet[id] && nowMs < G.blockers.t0 + G.blockers.dur) {
        // link line from blocker (key) to the locked vehicle being tapped
        var lockId = G.shake && G.shake.id;
        if (lockId) {
          var a = vehRect(id), b = vehRect(lockId);
          c.save(); c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.setLineDash([8, 5]);
          c.beginPath(); c.moveTo(a.x + a.w / 2, a.y + a.h / 2); c.lineTo(b.x + b.w / 2, b.y + b.h / 2); c.stroke(); c.restore();
        }
      }
    });
    // thaw progress hint on frozen vehicles
    ctx.order.forEach(function (id) {
      var v = G.state.v[id]; if (v.s !== 'lot') return;
      var veh = ctx.veh[id]; if (!veh.frozen || v.thaw >= 2) return;
      var rect = vehRect(id);
      c.save();
      var cx1 = rect.x + rect.w - cell * 0.16, cy1 = rect.y + rect.h - cell * 0.14;
      for (var k = 0; k < 2; k++) {
        c.beginPath(); c.arc(cx1 - k * 11, cy1, 4, 0, Math.PI * 2);
        c.fillStyle = k < v.thaw ? '#ffffff' : 'rgba(23,43,69,0.55)'; c.fill();
        c.lineWidth = 1.4; c.strokeStyle = '#172b45'; c.stroke();
      }
      c.restore();
    });
    // pending choice outline (tap forgiveness on Expert boards)
    if (G.pending) {
      var pr = vehRect(G.pending.id);
      c.save(); art.rr(c, pr.x + 1, pr.y + 1, pr.w - 2, pr.h - 2, Math.min(pr.w, pr.h) * 0.26);
      c.lineWidth = 4; c.strokeStyle = '#ffd34d'; c.stroke(); c.restore();
    }
    // keyboard focus ring
    if (G.keyFocus && G.state.v[G.keyFocus] && G.state.v[G.keyFocus].s === 'lot') {
      var kr = vehRect(G.keyFocus);
      c.save(); art.rr(c, kr.x - 2, kr.y - 2, kr.w + 4, kr.h + 4, Math.min(kr.w, kr.h) * 0.28);
      c.lineWidth = 3; c.strokeStyle = '#ffcf3d'; c.setLineDash([5, 4]); c.lineDashOffset = -(now / 60) % 9; c.stroke(); c.restore();
    }
  }
  var L_ = null;

  function drawAnims(c, now, hi) {
    if (!G.anims.length) return;
    var L = G.layout;
    G.anims = G.anims.filter(function (a) { return now < a.t0 + a.dur + 300; });
    for (var i = 0; i < G.anims.length; i++) {
      var a = G.anims[i], e = (now - a.t0) / a.dur;
      if (e < 0) continue;
      if (a.type === 'enter') {
        var p = Math.min(1, e); if (p >= 1) continue;
        var ease = 1 - Math.pow(1 - p, 3);
        var sr = slotRect(a.slot);
        var x = a.from.x + (sr.x + 4 - a.from.x) * ease, y = a.from.y + (sr.y + 16 - a.from.y) * ease;
        var w = a.from.w + ((sr.w - 8) - a.from.w) * ease, h = a.from.h + ((sr.h - 34) - a.from.h) * ease;
        c.save(); c.globalAlpha = 0.85 * (1 - p * 0.4);
        art.drawVehicle(c, a.color, { x: x, y: y, w: w, h: Math.max(10, h) }, 'E', { hi: hi, badge: true, pad: 3 });
        c.restore();
      } else if (a.type === 'pop') {
        var p2 = Math.min(1, e); if (p2 >= 1) continue;
        var sr2 = slotRect(a.slot);
        c.save(); c.globalAlpha = (1 - p2) * 0.9;
        c.strokeStyle = '#ffcf3d'; c.lineWidth = 4;
        art.rr(c, sr2.x + 2 - p2 * 8, sr2.y + 2 - p2 * 8, sr2.w - 4 + p2 * 16, sr2.h - 4 + p2 * 16, 16 + p2 * 8); c.stroke();
        c.restore();
      } else if (a.type === 'depart') {
        var p3 = Math.min(1, e); if (p3 >= 1) continue;
        var Z = L.zone;
        var vlist = G.state.slots;
        // fly out from the zone toward the belt side (visual only)
        c.save(); c.globalAlpha = (1 - p3) * 0.9;
        var gx = Z.x + Z.w / 2 - 40 + (a.id.charCodeAt(1) % 5) * 16, gy = Z.y - p3 * 70 - 6;
        art.rr(c, gx, gy, 80, 30, 10); c.fillStyle = '#fffaf0'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#172b45'; c.stroke();
        c.fillStyle = '#172b45'; c.font = '800 12px ui-sans-serif, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('Full! Bye!', gx + 40, gy + 16);
        c.restore();
      }
    }
  }

  function spawnConfetti() {
    var v = G.view, cols = ['#e5473c', '#2f7fe0', '#f2c230', '#3aa655', '#1fae9f', '#8a55d6', '#ef6fa8', '#f08a2c'];
    G.confetti = [];
    for (var i = 0; i < 70; i++) {
      G.confetti.push({ x: v.w / 2 + (Math.random() - 0.5) * 90, y: v.h * 0.34, vx: (Math.random() - 0.5) * 4.2, vy: -3 - Math.random() * 4.2, r: 4 + Math.random() * 4, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, t0: performance.now() + Math.random() * 120, life: 1700 + Math.random() * 600 });
    }
  }
  function drawConfetti(c, now) {
    if (!G.confetti.length) return;
    var dt = 1 / 60;
    for (var i = 0; i < G.confetti.length; i++) {
      var p = G.confetti[i]; if (now < p.t0) continue;
      p.vy += 0.16; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      var age = now - p.t0; if (age > p.life) { p.dead = true; continue; }
      c.save(); c.globalAlpha = Math.max(0, 1 - age / p.life);
      c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.c;
      c.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 1.5);
      c.restore();
    }
    G.confetti = G.confetti.filter(function (p) { return !p.dead; });
  }

  // ---------- Pointer + keyboard input ----------
  function canvasPoint(ev) {
    var r = cv.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * (G.view.w / r.width), y: (ev.clientY - r.top) * (G.view.h / r.height) };
  }
  function pickVehicleAt(x, y) {
    var best = null, second = null;
    for (var i = 0; i < G.ctx.order.length; i++) {
      var id = G.ctx.order[i];
      if (G.state.v[id].s !== 'lot') continue;
      var rect = vehRect(id);
      var pad = 4;
      var dx = Math.max(rect.x - pad - x, 0, x - (rect.x + rect.w + pad));
      var dy = Math.max(rect.y - pad - y, 0, y - (rect.y + rect.h + pad));
      var inside = dx === 0 && dy === 0;
      var dist = Math.hypot(dx, dy);
      if (!inside && dist > Math.max(8, G.layout.cell * 0.28)) continue;
      var cd = Math.hypot(x - (rect.x + rect.w / 2), y - (rect.y + rect.h / 2));
      var cand = { id: id, cd: cd, dist: dist, inside: inside };
      if (!best || cand.cd < best.cd) { second = best; best = cand; }
      else if (!second || cand.cd < second.cd) second = cand;
    }
    if (!best) return null;
    return { id: best.id, ambiguous: !!(second && Math.abs(second.cd - best.cd) < G.layout.cell * 0.35) };
  }
  cv.addEventListener('pointerdown', function (ev) {
    if (!G || dialogOpen || G.win || currentScreen !== 'game') return;
    ev.preventDefault();
    audio.unlock();
    var p = canvasPoint(ev), hit = pickVehicleAt(p.x, p.y);
    if (!hit) { G.keyFocus = null; G.pending = null; return; }
    G.keyFocus = hit.id;
    if (G.pending && G.pending.id === hit.id) { var id0 = G.pending.id; G.pending = null; tapVehicle(id0); return; }
    if (hit.ambiguous && G.tier === 'Expert') {
      G.pending = { id: hit.id, t0: performance.now() };
      live('Selected the ' + colorTypeName(hit.id) + '. Tap again to move it.');
      return;
    }
    G.pending = null;
    tapVehicle(hit.id);
  });
  cv.addEventListener('keydown', function (ev) {
    if (!G || dialogOpen || currentScreen !== 'game') return;
    var k = ev.key;
    if (k === 'Enter' || k === ' ') {
      ev.preventDefault(); audio.unlock();
      if (G.keyFocus) tapVehicle(G.keyFocus); else { var mv = rules.legalMoves(G.ctx, G.state); if (mv.length) { G.keyFocus = mv[0]; } }
      return;
    }
    var dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (!dirs[k]) return;
    ev.preventDefault();
    var cur = G.keyFocus && G.state.v[G.keyFocus] && G.state.v[G.keyFocus].s === 'lot' ? vehRect(G.keyFocus) : null;
    var cc = cur ? [cur.x + cur.w / 2, cur.y + cur.h / 2] : null;
    var best = null, bestScore = Infinity;
    G.ctx.order.forEach(function (id) {
      if (G.state.v[id].s !== 'lot') return;
      if (id === G.keyFocus) return;
      var r = vehRect(id), p = [r.x + r.w / 2, r.y + r.h / 2];
      var dx = p[0] - (cc ? cc[0] : 0), dy = p[1] - (cc ? cc[1] : 0);
      var along = dx * dirs[k][0] + dy * dirs[k][1], side = Math.abs(dx * dirs[k][1] - dy * dirs[k][0]);
      if (cc && along <= 4) return;
      var score = along + side * 2.2;
      if (score < bestScore) { bestScore = score; best = id; }
    });
    if (best) { G.keyFocus = best; live('Focused ' + colorTypeName(best) + '. Press Enter to move it.'); } else if (!cc) { var mv2 = rules.legalMoves(G.ctx, G.state); if (mv2.length) G.keyFocus = mv2[0]; }
  });

  // ---------- Global keys, buttons ----------
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { if (dialogOpen) { ev.preventDefault(); closeDialog(); } else if (currentScreen === 'game' && G && !G.win) { ev.preventDefault(); openPause(); } return; }
    if (dialogOpen || currentScreen !== 'game') return;
    var tag = (ev.target && ev.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var k = ev.key.toLowerCase();
    if (k === 'u') { ev.preventDefault(); undo(); }
    else if (k === 'r') { ev.preventDefault(); confirmRestart(); }
    else if (k === 'h') { ev.preventDefault(); hint(); }
  });
  $('hud-back').addEventListener('click', function () { if (G) { if (G.kind === 'campaign') go('world/' + G.level.world); else go('daily'); } else go(''); });
  $('hud-pause').addEventListener('click', openPause);
  $('btn-pause2').addEventListener('click', openPause);
  $('btn-undo').addEventListener('click', undo);
  $('stuck-undo').addEventListener('click', undo);
  $('btn-restart').addEventListener('click', confirmRestart);
  $('stuck-restart').addEventListener('click', confirmRestart);
  $('btn-hint').addEventListener('click', hint);

  // ---------- Lifecycle: visibility, install/update, boot ----------
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      audio.suspend();
      if (G && currentScreen === 'game' && session) { session.state = G.state; session.history = G.history; session.moves = G.moves; session.timeMs = Math.round(G.timeMs); saveSession(); }
    } else {
      audio.resume();
      if (G) G.lastTick = performance.now();
      checkForUpdate();
    }
  });
  window.addEventListener('pagehide', function () {
    if (G && currentScreen === 'game' && session) { session.state = G.state; session.history = G.history; session.moves = G.moves; session.timeMs = Math.round(G.timeMs); saveSession(); }
  });
  var swReg = null;
  function checkForUpdate() {
    if (swReg && swReg.update) swReg.update().catch(function () {});
  }
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        swReg = reg;
        if (reg.update) reg.update().catch(function () {});
        reg.addEventListener && reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () { if (nw.state === 'installed' && navigator.serviceWorker.controller) { nw.postMessage({ type: 'SKIP_WAITING' }); } });
        });
      }).catch(function () {});
      navigator.serviceWorker.addEventListener('controllerchange', function () { /* new build active on next open */ });
    });
  }

  // Boot
  applySettings();
  Promise.all([kvGet('progress'), kvGet('session')]).then(function (res) {
    progress = sanitizeProgress(res[0]);
    var s = res[1];
    if (s && s.levelId && s.state && (BY_ID[s.levelId] || s.kind === 'daily')) {
      if (s.kind === 'daily') { var lv = dailyLevelFor(s.date); if (lv && lv.id === s.levelId) session = s; }
      else session = s;
    }
    route();
  }).catch(function () { route(); });
})();
