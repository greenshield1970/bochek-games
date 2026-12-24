/* Arsenal: WW2 Tank Factory — interface, rendering, input, saves and updates.
   This file only uses local scripts and local storage. It makes no network calls. */
(function (root) {
  'use strict';

  var D = root.ArsenalData, E = root.ArsenalEngine, Art = root.ArsenalArt, V = root.ArsenalView;
  var C = D.CORE, SIM = D.SIM, H = D.H, TIERS = D.TIERS, VEH = D.VEH, ROSTER = D.ROSTER,
      FACTORIES = D.FACTORIES, FACTORY_ORDER = D.FACTORY_ORDER, CHAPTERS = D.CHAPTERS, CT = D.CONTRACT_TYPES,
      BY_FACTORY = D.BY_FACTORY, BY_CLASS = D.BY_CLASS, NATIONS = D.NATIONS, NATION_ORDER = D.NATION_ORDER, CLASSES = D.CLASSES;

  var KEY = 'arsenal.save.v1';
  var BKEY = 'arsenal.save.backup.v1';
  var SKEY = 'arsenal.settings.v1';
  var VERSION = C.VERSION_LABEL || ('v' + C.BUILD);
  var AWAY_REFRESH_SEC = SIM.OFFER_REFRESH;

  var CHIP_NAMES = { works1: 'Armor Works', works2: 'Factory 2', sky: 'Airfield Plant', works3: 'Factory 3', naval: 'Naval Yard', works4: 'Heavy Works', hangar: 'Hangar' };
  var TREES = [{ cls: 'tank', label: 'Armor', icon: 'star' }, { cls: 'plane', label: 'Air', icon: 'bolt' }, { cls: 'ship', label: 'Naval', icon: 'ship' }];
  var TREE_BY_CLS = { tank: TREES[0], plane: TREES[1], ship: TREES[2] };

  var ICONS = {
    steel: 'M12 2 3 7v10l9 5 9-5V7zm0 2.3L18 7.8 12 11 6 7.8zM5 9.5l6 3.3v7.2l-6-3.3zm8 10.5v-7.2l6-3.3v7.2z',
    mill: 'M3 21V9l5 2V7l5 2V4h3v5l5 2v10zm3-3h2v-3H6zm4 0h2v-3h-2zm4 0h2v-3h-2z',
    bolt: 'M13 2 4 14h6l-1 8 9-12h-6z',
    crew: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9a7 7 0 0 1 14 0z',
    flask: 'M9 3h6v2h-1v4.6l4.6 7.7A2 2 0 0 1 16.9 21H7.1a2 2 0 0 1-1.7-2.7L10 9.6V5H9z',
    clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 10.6V6h-2v7.4l5 3 1-1.7z',
    lock: 'M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z',
    check: 'M9.5 17.5 4 12l1.8-1.8 3.7 3.7 8.7-8.7L20 7z',
    star: 'M12 2l2.9 6.2 6.8.8-5 4.6 1.4 6.7L12 17l-6.1 3.3L7.3 13.6 2.3 9l6.8-.8z',
    ship: 'M3 15h18l-2 5H5zm3-6 6-5 6 5v6H6zm4 6v-5h4v5z',
    diamond: 'M12 2 22 12 12 22 2 12z',
    play: 'M7 4v16l13-8z',
    search: 'M10 2a8 8 0 1 0 4.9 14.3l5.4 5.4 1.4-1.4-5.4-5.4A8 8 0 0 0 10 2zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12z',
    cart: 'M7 4h13l-2 8H8.5L7 18h11v2H5.2L8 9H5V7h2zM9 20a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm8 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z'
  };
  var TYPE_ICON = { army: 'star', rush: 'bolt', export: 'ship', special: 'diamond' };

  /* ---------- runtime state ---------- */
  var state = null;
  var screen = 'title';
  var tab = 'factory';
  var factoryId = 'works1';
  var lineIdx = 0;
  var researchTree = 'tank';
  var museumNation = 'germany';
  var view = null;
  var modal = null;
  var modalQueue = [];
  var settings = { sound: true, motion: true };
  var needsRender = false;
  var lastFactorySig = '';
  var lastSeenLogT = 0;
  var lastFrame = 0, lastRealAt = 0, lastAutoAt = 0, lastHudAt = 0, titleLastAt = 0;
  var pointerHeld = false, lastPointerAt = -1e9;
  var swReg = null, reloading = false, saveWarned = false, audioCtx = null;

  /* ---------- tiny helpers ---------- */
  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtInt(n) {
    n = Math.round(Number(n) || 0);
    var s = String(Math.abs(n)), out = '';
    while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
    return (n < 0 ? '-' : '') + s + out;
  }
  function money(n) { n = Math.floor(Number(n) || 0); return (n < 0 ? '-$' : '$') + fmtInt(Math.abs(n)); }
  function signedMoney(n) { n = Math.round(Number(n) || 0); return (n > 0 ? '+$' : (n < 0 ? '-$' : '$')) + fmtInt(Math.abs(n)); }
  function fmt1(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  function fmtClean(n) { return String(Math.round(n * 100) / 100); }
  function cycleTime(v, tier) { return H.baseCycle(v, tier); }
  function stationSum(v, line, tier) {
    var n = line ? line.stations.length : H.stationCount(v), sum = 0;
    for (var i = 0; i < n; i++) sum += H.stationTime(v, tier, (line && line.stTier && line.stTier[i]) || 1, i);
    return sum;
  }
  function effCycle(v, line, tier) {
    if (!line || !line.model) return cycleTime(v, tier);
    var n = line.stations.length, max = 0;
    for (var i = 0; i < n; i++) { var t = H.stationTime(v, tier, (line.stTier && line.stTier[i]) || 1, i); if (t > max) max = t; }
    return max / Math.max(0.05, E.lineSpeed(state, line.factory, line.idx));
  }
  function fmtSec(s) {
    s = Math.max(0, Math.ceil(s));
    if (s < 60) return s + 's';
    var m = Math.floor(s / 60), r = s % 60;
    if (m < 60) return m + 'm ' + (r < 10 ? '0' : '') + r + 's';
    var h = Math.floor(m / 60); m = m % 60;
    return h + 'h ' + (m < 10 ? '0' : '') + m + 'm';
  }
  function fmtTime(s) {
    s = Math.max(0, Math.round(Number(s) || 0));
    if (s < 60) return s + 's';
    var m = Math.floor(s / 60), r = s % 60;
    if (m < 60) return m + 'm ' + (r < 10 ? '0' : '') + r + 's';
    var h = Math.floor(m / 60); m = m % 60;
    return h + 'h ' + (m < 10 ? '0' : '') + m + 'm';
  }
  function clampPct(x) { return Math.max(0, Math.min(100, Math.round(x * 100))); }
  function ico(name) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="' + (ICONS[name] || ICONS.check) + '"/></svg>'; }
  function facingFor(v) { return v.art && v.art.t === 'tank' ? -1 : 1; }
  function starsHtml(b) { b = Math.max(0, Math.min(3, b | 0)); return '<b>' + new Array(b + 1).join('★') + '</b>' + new Array(3 - b + 1).join('☆'); }
  function chapterLabel(n) { var c = CHAPTERS[(n || 1) - 1]; return 'Chapter ' + c.n + ' · ' + c.name; }

  /* ---------- settings & storage ---------- */
  function loadSettings() {
    var s = null;
    try { s = JSON.parse(storageGet(SKEY) || 'null'); } catch (e) { s = null; }
    var reduce = false;
    try { reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e2) { reduce = false; }
    settings = { sound: s && typeof s.sound === 'boolean' ? s.sound : true, motion: s && typeof s.motion === 'boolean' ? s.motion : !reduce };
  }
  function saveSettings() { storageSet(SKEY, JSON.stringify(settings)); }
  function storageGet(k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } }
  function storageSet(k, v) { try { root.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function storageRemove(k) { try { root.localStorage.removeItem(k); } catch (e) { /* ignore */ } }

  function saveGame() {
    if (!state) return;
    try {
      state.savedAt = Date.now();
      var data = E.serialize(state);
      var prev = storageGet(KEY);
      if (prev && prev !== data) {
        try {
          var p = JSON.parse(prev);
          if (p && p.game === 'arsenal' && p.state) p = p.state;
          if (E.validateState(p).ok) storageSet(BKEY, prev);
        } catch (e0) { /* old save is not valid, so it is not copied to backup */ }
      }
      if (!storageSet(KEY, data)) {
        if (!saveWarned) { saveWarned = true; toast('Could not save on this device. Use Export to keep a copy.', 'warn'); }
      }
    } catch (e) {
      if (!saveWarned) { saveWarned = true; toast('Could not save on this device. Use Export to keep a copy.', 'warn'); }
    }
  }

  function loadFromStorage() {
    var main = storageGet(KEY), bak = storageGet(BKEY);
    if (main) {
      try { return { state: E.deserialize(main), fromBackup: false }; } catch (e) { /* try the backup */ }
    }
    if (bak) {
      try { return { state: E.deserialize(bak), fromBackup: true }; } catch (e2) { /* nothing valid */ }
    }
    return null;
  }

  function normalizeLoadedState() {
    if (!state.flags || typeof state.flags !== 'object') state.flags = { started: true, introSeen: true };
    state.flags.started = true;
    if (typeof state.flags.seenChapter !== 'number') state.flags.seenChapter = state.chapter;
    if (!FACTORIES[factoryId] || !state.factories[factoryId] || !state.factories[factoryId].unlocked) factoryId = 'works1';
    if (!state.factories[factoryId].lines[lineIdx]) lineIdx = 0;
    if (!TREE_BY_CLS[researchTree]) researchTree = 'tank';
    if (NATION_ORDER.indexOf(museumNation) < 0) museumNation = 'germany';
  }

  /* ---------- toasts & sound ---------- */
  function toast(text, kind) {
    var host = el('toast-root'); if (!host) return;
    while (host.children.length >= 2) host.removeChild(host.firstChild);
    var d = document.createElement('div');
    d.className = 'toast' + (kind ? ' toast--' + kind : '');
    d.textContent = text;
    host.appendChild(d);
    setTimeout(function () { d.classList.add('out'); }, 2300);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2600);
  }

  function tone(freq, dur, delay, type, vol) {
    if (!settings.sound) return;
    try {
      if (!audioCtx) {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var t0 = audioCtx.currentTime + (delay || 0);
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'triangle'; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.035, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* sound is optional */ }
  }
  function blip(kind) {
    if (!settings.sound) return;
    if (kind === 'cash') { tone(880, 0.09, 0, 'triangle', 0.03); tone(1245, 0.12, 0.06, 'triangle', 0.028); }
    else if (kind === 'good') { tone(523, 0.11, 0, 'triangle', 0.035); tone(659, 0.11, 0.09, 'triangle', 0.035); tone(784, 0.18, 0.18, 'triangle', 0.038); }
    else if (kind === 'gold') { tone(659, 0.1, 0, 'square', 0.022); tone(880, 0.1, 0.08, 'square', 0.022); tone(1175, 0.2, 0.16, 'triangle', 0.035); }
    else if (kind === 'buy') { tone(520, 0.07, 0, 'triangle', 0.035); tone(700, 0.09, 0.05, 'triangle', 0.03); }
    else if (kind === 'warn') { tone(233, 0.16, 0, 'sawtooth', 0.02); }
    else { tone(760, 0.045, 0, 'triangle', 0.024); }
  }

  /* ---------- modals ---------- */
  function openModal(html, kind, data) {
    modal = { kind: kind || '', data: data || {} };
    var xBtn = kind === 'chapter' || kind === 'away' || kind === 'intro' ? '' : '';
    el('modal-root').innerHTML = '<div class="modal-backdrop" data-act="close-modal"><div class="modal ' + (modalWide(kind) ? 'modal--wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div></div>';
    document.body.classList.add('modal-open');
    if (kind === 'chapter' && data && data.n) {
      if ((state.flags.seenChapter || 1) < data.n) state.flags.seenChapter = data.n;
    }
    return xBtn;
  }
  function modalWide(kind) { return kind === 'spec'; }
  function clearModal() {
    modal = null;
    el('modal-root').innerHTML = '';
    document.body.classList.remove('modal-open');
  }
  function closeModal() {
    if (!modal) return;
    clearModal();
    if (modalQueue.length) { flushQueue(); return; }
    if (screen === 'game' && state) { saveGame(); renderAll(); }
  }
  function flushQueue() {
    if (modal || !modalQueue.length) return;
    var item = modalQueue.shift();
    /* GDD 16: the shift report is the only pop-up. Chapters are toasts, so nothing else is queued. */
    if (item.kind === 'away') openAwayModal(item.report, item.capped);
    else openModal(item.html, item.kind, item.data);
  }
  function queueModal(item) {
    modalQueue.push(item);
    if (!modal) flushQueue();
  }

  /* ---------- welcome back, chapters, intro ---------- */
  /* GDD 14: the offline formula, printed verbatim in game (shift report and settings). */
  var IDLE_FORMULA = 'Your factory is simulated exactly while you are away. The first 12 hours away earn at 100% of your factory\'s normal rate. From 12 to 48 hours, earnings continue at 50%. Beyond 48 hours, production pauses with your yards full — nothing is lost, and the shift report tells you exactly what was made, sold and finished. There is no other multiplier, and watching anything never changes it.';

  function applyAway(seconds) {
    seconds = Number(seconds);
    if (!state || !isFinite(seconds) || seconds <= 0.5) return null;
    var before = E.shiftSummary(state);
    var res = E.advance(state, seconds, { offline: true });
    var after = E.shiftSummary(state);
    lastSeenLogT = state.simTime;
    needsRender = true;
    var report = E.awayReport(before, after, seconds);
    report.fullSec = res.fullSec || 0; report.halfSec = res.halfSec || 0; report.pausedSec = res.pausedSec || 0;
    if (after.chapterNow > before.chapterNow) {
      toast('Chapter ' + after.chapterNow + ' is open: ' + CHAPTERS[after.chapterNow - 1].name + '.', 'gold');
      blip('gold');
    }
    /* GDD 15: shift report on return after 15 minutes or more away. Absences under 15 minutes skip it. */
    if (seconds >= SIM.REPORT_AWAY_MIN) {
      modalQueue.push({ kind: 'away', report: report, capped: !!res.capped });
    }
    saveGame();
    if (!modal) flushQueue();
    return { res: res, report: report, before: before, after: after };
  }
  function awayModelList(built) {
    var arr = [];
    for (var id in built) if (built[id] > 0 && VEH[id]) arr.push([VEH[id].name, built[id]]);
    arr.sort(function (a, b) { return b[1] - a[1]; });
    arr = arr.slice(0, 4);
    return arr.map(function (x) { return fmtInt(x[1]) + ' ' + x[0]; }).join(', ');
  }
  function clockHm(simSec) {
    var m = Math.floor(Math.max(0, simSec) / 60), h = Math.floor(m / 60), mm = m % 60;
    return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm;
  }
  function awayModalHtml(rep, capped) {
    var awayTxt = fmtTime(rep.time);
    var shipped = rep.soldTotal + rep.deliveredTotal;
    var rows = '';
    var produced = awayModelList(rep.built);
    rows += repRow('Produced', rep.builtTotal ? fmtInt(rep.builtTotal) + ' vehicles' + (produced ? ' (' + produced + ')' : '') : 'Nothing built');
    rows += repRow('Sold at market', rep.soldTotal ? fmtInt(rep.soldTotal) + ' vehicles · ' + money(rep.marketCash) + ' gross' : 'None');
    if (rep.deliveredTotal > 0) rows += repRow('Sent to orders', fmtInt(rep.deliveredTotal) + ' vehicles · ' + money(rep.contractCash) + ' gross');
    rows += repRow('Contracts completed', fmtInt(rep.contractsDone) + (rep.contractBonus > 0 ? ' (+' + money(rep.contractBonus) + ' bonus)' : ''));
    if (rep.contractsExpired > 0) rows += repRow('Contracts expired', fmtInt(rep.contractsExpired) + ' (no penalty)');
    rows += repRow('Research completed', fmtInt(rep.researchDone));
    if (rep.yardPauseAt > 0) rows += repRow('Yard status', 'Sale yard full at ' + clockHm(rep.yardPauseAt) + ' — lines paused at final assembly');
    if (rep.halfSec > 0) rows += repRow('Rate after 12 h', '50% until 48 h');
    if (rep.pausedSec > 0) rows += repRow('After 48 h', 'Production paused, nothing lost (' + fmtTime(rep.pausedSec) + ')');
    var cells = '';
    cells += '<div class="rep-cell ' + (rep.netCash > 0 ? 'good' : (rep.netCash < 0 ? 'bad' : '')) + '"><b>' + signedMoney(rep.netCash) + '</b><span>Net cash</span></div>';
    cells += '<div class="rep-cell"><b>' + fmtInt(rep.builtTotal) + '</b><span>Produced</span></div>';
    cells += '<div class="rep-cell"><b>' + fmtInt(shipped) + '</b><span>Sold</span></div>';
    cells += '<div class="rep-cell"><b>' + fmtInt(rep.contractsDone) + '</b><span>Orders done</span></div>';
    var quiet = rep.builtTotal === 0 && rep.income === 0;
    return '<div class="modal-head"><div><div class="modal-kicker">Shift report</div><div class="modal-title">Away ' + esc(awayTxt) + '</div></div></div>' +
      '<div class="modal-body">' +
      '<div class="away-icon">' + ico('clock') + '</div>' +
      '<p style="text-align:center">Your works kept running for <b>' + esc(awayTxt) + '</b>.' + (capped ? ' The first 48 hours ran; the rest is paused.' : '') + '</p>' +
      (quiet ? '<p class="small muted" style="text-align:center">The floor was quiet. Check steel, power and crew.</p>' : '') +
      '<div class="rep-grid">' + cells + '</div>' +
      (rows ? '<div>' + rows + '</div>' : '') +
      '<p class="small muted">' + esc(IDLE_FORMULA) + '</p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary btn-big" data-act="modal-close">Collect and continue</button></div>' +
      '</div>';
  }
  function repRow(label, value) {
    return '<div class="rep-row"><span>' + esc(label) + '</span><b>' + esc(value) + '</b></div>';
  }
  function openAwayModal(rep, capped) {
    openModal(awayModalHtml(rep, capped), 'away');
  }

  function chapterUnlocks(n) {
    var ch = CHAPTERS[n - 1], out = [];
    if (n === 2) {
      out.push('<b>Factory 2</b> and the <b>Airfield Plant</b> open. Medium tanks such as the T-34 and Sherman, and the aircraft tree.');
      out.push('<b>Research slot 2</b> opens, free.');
      out.push('<b>Lend-Lease</b> orders join the contract board.');
    } else if (n === 3) {
      out.push('<b>Factory 3</b> and the <b>Naval Yard</b> open. Heavy tanks, tank destroyers and warships.');
      out.push('<b>Rush orders</b> join the contract board.');
    } else if (n === 4) {
      out.push('<b>Heavy Works</b> opens: late-war armour and the Me 262.');
      out.push('<b>Research slot 3</b> opens, free.');
      out.push('<b>Prestige commissions</b> for capital ships and heavy aircraft.');
    } else if (n === 5) {
      out.push('<b>Experimental Hangar</b> opens. Build the F-86 Sabre and the MiG-15.');
      out.push('A <b>third line</b> can be opened in every works.');
      out.push('Sandbox free play.');
    }
    return out.map(function (t) { return '<div>' + ico('check') + '<span>' + t + '</span></div>'; }).join('');
  }
  function chapterModalHtml(n) {
    var ch = CHAPTERS[n - 1];
    return '<div class="chapter-card">' +
      '<div class="chapter-kicker">Chapter ' + n + ' unlocked · ' + esc(ch.tag) + '</div>' +
      '<div class="chapter-title">' + esc(ch.name) + '</div>' +
      '<p class="chapter-blurb">' + esc(ch.blurb) + '</p>' +
      '<div class="chapter-unlocks">' + chapterUnlocks(n) + '</div>' +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary btn-big" data-act="modal-close">' + (n === 5 ? 'Finish the war' : 'On to Chapter ' + n) + '</button></div>';
  }
  function openChapterModal(n) {
    if (!n || n < 2 || n > 5) return;
    openModal(chapterModalHtml(n), 'chapter', { n: n });
    blip('gold');
  }

  function introModalHtml() {
    return '<div class="chapter-card">' +
      '<div class="chapter-kicker">Chapter 1 · 1939</div>' +
      '<div class="chapter-title">Welcome to the Panzer Works</div>' +
      '<p class="chapter-blurb">Germany needs tanks. You have $150, 40 steel and one empty line. Three steps to your first sale:</p>' +
      '<div class="chapter-unlocks">' +
      '<div><b>1</b><span>Open <b>Research</b> and start the Panzer II. It takes 6 seconds.</span></div>' +
      '<div><b>2</b><span>Pick the Panzer II for <b>Line 1</b>. Four stations work at once: the first rolls off in 10 seconds, then one every 2.5 seconds.</span></div>' +
      '<div><b>3</b><span>Accept an order on the <b>Orders</b> board. Orders pay more than the open market.</span></div>' +
      '</div></div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary btn-big" data-act="modal-close">Start the shift</button></div>' +
      '<div style="text-align:center;margin-top:4px"><button type="button" class="linkbtn" data-act="open-howto" style="color:var(--orange-2)">How to Play</button></div>';
  }

  function howtoModalHtml() {
    return '<div class="modal-head"><div><div class="modal-kicker">Field manual</div><div class="modal-title">How to Play</div></div><button type="button" class="modal-x" data-act="modal-close" aria-label="Close">×</button></div>' +
      '<div class="modal-body">' +
      '<ol class="how-list">' +
      '<li><b>Research a vehicle.</b> Open Research. Each class has its own tree: Armor, Air and Naval. A tree shows only its first model and the models whose predecessor already has its Mk I blueprint. The first blueprint (Panzer II) is free; every later blueprint costs more than the Mk III of the model before it. It takes a research slot and its cost is shown on the button.</li>' +
      '<li><b>Pick a model for a line.</b> On the Factory tab, tap the model button and pick a researched vehicle. Tanks and warships use four stations that work at once; aircraft use two. The slowest station is the bottleneck and sets the cycle.</li>' +
      '<li><b>Upgrade stations and retool.</b> Each station has tiers 1-5: every tier costs 1.8x the last and cuts that station\'s time by 1.5x. Changing a running line to another researched model is a retool: 25% of the new vehicle\'s line cost.</li>' +
      '<li><b>Keep steel in the store.</b> Each vehicle uses steel. Buy a steel lot, or upgrade the steelworks (more steel per second, 40 levels) and the rail yard (bigger store, 20 levels).</li>' +
      '<li><b>Power and crew.</b> Each station draws power; over a factory\'s capacity the newest line runs slower, so upgrade that factory\'s powerhouse. Each line needs a crew; short crew slows the newest lines, so hire workers. Training adds +1% to sale prices per level.</li>' +
      '<li><b>Vehicles roll to the sale point.</b> The first example of every vehicle waits for your choice: sell it, or place it in the museum for free. Later ones fill active contracts first, then sell at market price.</li>' +
      '<li><b>Take contracts.</b> Army orders, mixed Lend-Lease sets, fast Rush orders and, from Chapter 4, Prestige commissions for capital ships and heavy aircraft. Prestige commissions pay 3-5x and place the ship or bomber in your museum.</li>' +
      '<li><b>Upgrade to Mk II and Mk III.</b> Each mark is 1.5x faster and costs 1.8x the mark below. Market price stays 1.6x unit cost.</li>' +
      '<li><b>Fill the Museum by nation.</b> Plinths are grouped by nation and class. Completing a nation\'s gallery gives +5% sale prices for that nation\'s vehicles.</li>' +
      '<li><b>Buy the next chapter.</b> Chapter 2 costs $50,000, Chapter 3 $450,000 and Chapter 4 $2,500,000. The Epilogue opens when every 1945 vehicle is researched.</li>' +
      '<li><b>The works never stop.</b> Close the game and your lines keep building: 100% for 12 hours, 50% to 48 hours, then paused with nothing lost. Come back to a full report.</li>' +
      '<li><b>Your save stays on your phone.</b> The game saves by itself. Use Settings to back up, import or delete your save. No ads. No purchases. Plays offline.</li>' +
      '</ol>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary btn-big" data-act="modal-close">Got it</button></div></div>';
  }
  function openHowtoModal() {
    openModal(howtoModalHtml(), 'howto');
  }

  /* ---------- log events (toasts, sale pops, chapter cards) ---------- */
  function processNewLog() {
    if (!state) return;
    var log = state.log || [];
    var fresh = [];
    for (var i = 0; i < log.length; i++) {
      if (log[i].t > lastSeenLogT + 1e-9) fresh.push(log[i]);
    }
    if (fresh.length) {
      for (var j = 0; j < fresh.length; j++) handleLogEntry(fresh[j]);
      needsRender = true;
    }
    lastSeenLogT = state.simTime;
  }
  function handleLogEntry(en) {
    if (!en || !en.kind) return;
    var v = en.model ? VEH[en.model] : null;
    if (en.kind === 'sale') {
      if (tab === 'factory' && view && v && v.factory === factoryId) {
        view.pop('+$' + fmtInt(en.amount), '#ffe08a', 430 - (view.pops.length % 3) * 26, 148 + (view.pops.length % 4) * 15);
        if (freshSoundOk()) blip('cash');
      }
    } else if (en.kind === 'deliver') {
      if (tab === 'factory' && view && v && v.factory === factoryId) {
        view.pop('Order +$' + fmtInt(en.amount), '#a8e6b0', 430 - (view.pops.length % 3) * 26, 148 + (view.pops.length % 4) * 15);
      }
      blip('buy');
    } else if (en.kind === 'contractDone') {
      toast(en.text || ('Order done! +$' + fmtInt(en.amount)), 'gold');
      if (tab === 'factory' && view && v && v.factory === factoryId) view.pop('Order done +$' + fmtInt(en.amount), '#ffd27a', 430 - (view.pops.length % 3) * 26, 136 + (view.pops.length % 4) * 15);
      blip('gold');
    } else if (en.kind === 'first') {
      toast('First ' + VEH[en.model].name + ' built. Sell it, or place it in the museum.', 'gold');
      blip('gold');
    } else if (en.kind === 'museum') {
      toast(en.text, 'good');
      blip('good');
    } else if (en.kind === 'expire') {
      toast(en.text, 'warn');
      blip('warn');
    } else if (en.kind === 'research' && en.research) {
      toast('Blueprint ready: ' + VEH[en.research].name, 'good');
      blip('good');
    } else if (en.kind === 'tier' && en.research) {
      toast('Upgrade ready: ' + VEH[en.research].name + ' ' + TIERS[en.tier].name, 'gold');
      blip('gold');
    } else if (en.kind === 'line' && en.factory) {
      if (en.text && en.text.indexOf('now builds') >= 0) toast(en.text, 'good');
    } else if (en.kind === 'chapter') {
      var n = en.chapter || 0;
      if (n > (state.flags.seenChapter || 1)) {
        state.flags.seenChapter = n;
        /* GDD 16: no pop-ups except the shift report. A new chapter is a toast, not a modal. */
        toast('Chapter ' + n + ' is open: ' + CHAPTERS[n - 1].name + '.', 'gold');
        blip('gold');
      }
    } else if (en.kind === 'yardFull') {
      toast('Sale yard is full. Lines pause at final assembly.', 'warn');
      blip('warn');
    }
  }
  var soundGateAt = 0;
  function freshSoundOk() {
    var now = performance.now();
    if (now - soundGateAt < 900) return false;
    soundGateAt = now;
    return true;
  }

  /* ---------- title screen ---------- */
  function renderTitle() {
    var loaded = loadFromStorage();
    var has = !!(loaded && loaded.state);
    var btn = el('btn-start'), nb = el('btn-new'), box = el('title-save');
    if (btn) btn.textContent = has ? 'Continue Shift' : 'Start Shift';
    if (nb) nb.hidden = !has;
    if (box) {
      if (has) {
        var s = loaded.state;
        box.hidden = false;
        box.innerHTML = '<div><b>Shift ' + (s.shiftNo || 1) + ' · ' + esc(chapterLabel(s.chapter)) + '</b><span>Cash ' + money(s.cash) + ' · ' + esc(fmtTime(s.stats.playSec || 0)) + ' played</span></div>';
      } else {
        box.hidden = true; box.innerHTML = '';
      }
    }
    var ver = el('title-version');
    if (ver) ver.textContent = VERSION;
  }
  function showTitle() {
    screen = 'title';
    state = null; view = null; needsRender = false;
    clearModal(); modalQueue = [];
    el('screen-game').hidden = true;
    el('screen-title').hidden = false;
    renderTitle();
    try { root.scrollTo(0, 0); } catch (e) { /* ignore */ }
  }

  /* ---------- start / continue ---------- */
  function enterGame() {
    screen = 'game';
    el('screen-title').hidden = true;
    el('screen-game').hidden = false;
    var now = performance.now();
    lastFrame = now; lastRealAt = Date.now(); lastAutoAt = now; lastHudAt = 0;
    lastSeenLogT = state.simTime;
    try { root.scrollTo(0, 0); } catch (e) { /* ignore */ }
    renderAll();
    needsRender = false;
  }
  function startNewGame() {
    state = E.newGame(Date.now());
    state.flags.started = true;
    state.flags.seenChapter = 1;
    state.flags.introSeen = true;
    factoryId = 'works1'; lineIdx = 0; tab = 'factory'; researchTree = 'tank'; museumNation = 'germany';
    modalQueue = [];
    saveGame();
    enterGame();
    /* GDD 16: no pop-ups except the shift report. The first step shows as the hint card on the factory floor. */
    toast('New works open. Start the Panzer II blueprint.', 'good');
  }
  function onTitleStart() {
    var loaded = loadFromStorage();
    if (!loaded || !loaded.state) { modalQueue = []; startNewGame(); return; }
    state = loaded.state;
    normalizeLoadedState();
    factoryId = 'works1'; lineIdx = 0; tab = 'factory';
    researchTree = 'tank';
    museumNation = 'germany';
    modalQueue = [];
    enterGame();
    var elapsed = (Date.now() - (state.savedAt || Date.now())) / 1000;
    if (elapsed > 1.5) applyAway(elapsed); else saveGame();
    if (loaded.fromBackup) toast('Main save was damaged. The backup was loaded.', 'warn');
  }

  /* ---------- HUD, dots, chapters ---------- */
  function anySteelShort() {
    if (!state) return false;
    for (var fi = 0; fi < FACTORY_ORDER.length; fi++) {
      var f = state.factories[FACTORY_ORDER[fi]];
      if (!f || !f.unlocked) continue;
      for (var li = 0; li < f.lines.length; li++) {
        var l = f.lines[li];
        if (!l.model || l.stations[0]) continue;
        if (state.steel < H.steelCost(VEH[l.model], l.tier || 1) - 1e-9) return true;
      }
    }
    return false;
  }
  /* GDD 16: one line naming the soonest finish (research, tier or order) with its time. */
  function nextFinishInfo() {
    if (!state) return '';
    var best = null;
    for (var i = 0; i < state.research.active.length; i++) {
      var r = state.research.active[i];
      var sec = Math.max(0, r.remaining);
      if (!best || sec < best.sec) best = { sec: sec, text: r.label + ' research' };
    }
    for (var j = 0; j < state.contracts.active.length; j++) {
      var c = state.contracts.active[j];
      var left = Math.max(0, c.endsAt - state.simTime);
      if (!best || left < best.sec) best = { sec: left, text: CT[c.type].name + ' ends' };
    }
    if (!best) return 'Next finish: none. Start research or take an order.';
    return 'Next finish: ' + best.text + ' · ' + fmtTime(best.sec);
  }
  function renderHud() {
    if (!state) return;
    var host = el('hud-res'); if (!host) return;
    var pwT = E.powerTotals(state), crT = E.crewTotals(state);
    var pwNeed = pwT.need, pwSup = pwT.supply;
    var crNeed = crT.need;
    var chTxt = el('hud-chapter'); if (chTxt) chTxt.textContent = chapterLabel(state.chapter);
    /* GDD 16: cash and cash-per-hour always; steel, power and crew show only when within 15% of a cap (or short). */
    var cap = E.steelCap(state);
    var steelNear = state.steel >= cap * 0.85 || anySteelShort();
    var pwNear = pwSup > 0 && (pwNeed >= pwSup * 0.85 || pwNeed > pwSup);
    var crNear = state.workers > 0 && (state.workers - crNeed <= state.workers * 0.15 || crNeed > state.workers);
    var html = '';
    html += '<div class="res res--cash"><span class="res__label">Cash</span><span class="res__val">' + money(state.cash) + '</span><small class="res__rate" id="hud-rate">$' + fmtInt(E.incomePerHour(state)) + '/h</small></div>';
    html += '<div class="res' + (anySteelShort() ? ' res--warn' : '') + '"' + (steelNear ? '' : ' hidden') + '><span class="res__label">Steel</span><span class="res__val">' + Math.floor(state.steel) + '<small>/' + cap + '</small></span></div>';
    html += '<div class="res' + (pwNeed > pwSup ? ' res--warn' : '') + '"' + (pwNear ? '' : ' hidden') + '><span class="res__label">Power</span><span class="res__val">' + pwNeed + '<small>/' + pwSup + '</small></span></div>';
    html += '<div class="res' + (crNeed > state.workers ? ' res--warn' : '') + '"' + (crNear ? '' : ' hidden') + '><span class="res__label">Crew</span><span class="res__val">' + crNeed + '<small>/' + state.workers + '</small></span></div>';
    host.innerHTML = html;
    var nf = el('next-finish'); if (nf) nf.textContent = nextFinishInfo();
    var ml = el('tab-museum-label');
    if (ml) ml.textContent = 'Museum ' + clampPct(E.progressStats(state, ROSTER).ratio) + '%';
  }
  function canResearchNow() {
    if (!state) return false;
    if (state.research.active.length >= state.researchSlots) return false;
    for (var i = 0; i < ROSTER.length; i++) {
      var v = ROSTER[i];
      var done = state.research.done[v.id] || 0;
      if (done < 1) { if (E.researchInfo(state, 'vehicle', v.id, 0).ok) return true; }
      else if (done < 3) { if (E.researchInfo(state, 'tier', v.id, done + 1).ok) return true; }
    }
    return false;
  }
  /* GDD 16: no red-dot badges except completable contracts. The Contracts badge counts open orders. */
  function tickDots() {
    if (!state) return;
    var bc = el('badge-contracts');
    if (bc) {
      var n = state.contracts.active.length;
      bc.hidden = !(n > 0 && tab !== 'contracts');
      bc.textContent = n ? String(n) : '';
    }
  }

  /* ---------- primary render ---------- */
  function renderAll() {
    if (screen !== 'game' || !state) return;
    renderHud();
    tickDots();
    renderTab();
  }
  function renderTab() {
    if (!state || screen !== 'game') return;
    /* GDD 16: four tabs only — Factory, Research, Contracts, Museum. */
    var tabs = ['factory', 'contracts', 'research', 'museum'];
    for (var i = 0; i < tabs.length; i++) {
      var sec = el('tab-' + tabs[i]);
      if (!sec) continue;
      if (tabs[i] === tab) sec.hidden = false;
      else { sec.hidden = true; sec.innerHTML = ''; }
    }
    var rootEl = el('tab-' + tab);
    if (!rootEl) return;
    if (tab === 'factory') renderFactory(rootEl);
    else if (tab === 'contracts') renderContracts(rootEl);
    else if (tab === 'research') renderResearch(rootEl);
    else if (tab === 'museum') renderMuseum(rootEl);
    var btns = document.querySelectorAll('.tabbtn');
    for (var b = 0; b < btns.length; b++) {
      var on = btns[b].getAttribute('data-tab') === tab;
      btns[b].classList.toggle('active', on);
      if (on) btns[b].setAttribute('aria-current', 'page'); else btns[b].removeAttribute('aria-current');
    }
    paintTabArt(rootEl);
    if (tab === 'factory') initViewForCanvas(rootEl); else view = null;
    if (tab === 'factory') lastFactorySig = factorySig();
  }

  /* ---------- live loop & auto refresh ---------- */
  function loop(ts) {
    root.requestAnimationFrame(loop);
    if (screen === 'title') {
      if (ts - titleLastAt > 33) {
        titleLastAt = ts;
        var tc = el('title-canvas');
        if (tc && V && V.drawTitleScene) V.drawTitleScene(tc, ts, { motion: settings.motion });
      }
      return;
    }
    if (!state) return;
    var nowMs = ts;
    if (document.hidden) { lastFrame = nowMs; return; }

    /* live simulation */
    var dt = (nowMs - lastFrame) / 1000;
    lastFrame = nowMs;
    var wallElapsed = (Date.now() - lastRealAt) / 1000;
    if (dt > 4 || wallElapsed > 6) {
      /* The page was frozen or the phone slept. Catch up with the same offline simulation. */
      lastRealAt = Date.now();
      if (wallElapsed > 1.5) applyAway(wallElapsed);
    } else if (dt > 0) {
      E.advance(state, dt, { offline: false });
      lastRealAt = Date.now();
      processNewLog();
    }

    /* HUD */
    if (nowMs - lastHudAt > 200) { lastHudAt = nowMs; renderHud(); }

    /* the living factory floor */
    if (tab === 'factory' && view) {
      if (view.canvas.clientWidth && view.cssW !== view.canvas.clientWidth) view.resize();
      view.draw(state, factoryId, lineIdx, nowMs, { motion: settings.motion });
    }

    /* soft refresh of the open tab */
    if (nowMs - lastAutoAt > 1000) {
      lastAutoAt = nowMs;
      if (!modal && !pointerHeld && nowMs - lastPointerAt > 650) {
        tickDots();
        if (tab === 'factory') {
          var sig = factorySig();
          if (needsRender || sig !== lastFactorySig) { needsRender = false; renderTab(); }
          else syncFactoryLive();
        } else {
          needsRender = false;
          renderTab();
        }
      }
    }
  }

/* ============================ factory tab ============================ */
  function ensureFactorySelection() {
    if (!state) return;
    if (!FACTORIES[factoryId] || !state.factories[factoryId] || !state.factories[factoryId].unlocked) factoryId = 'works1';
    if (!state.factories[factoryId].lines[lineIdx]) lineIdx = 0;
  }
  function curLine() { ensureFactorySelection(); return state.factories[factoryId].lines[lineIdx] || null; }

  function marketChipHtml(v, tier) {
    var price = E.marketPrice(state, v.id, tier);
    var pct = E.marketFactorPct(state, v.id);
    var margin = price - H.unitCost(v);
    return 'Market <b>$' + fmtInt(price) + '</b>' + (pct > 0 ? ' <span class="up">+' + pct + '%</span>' : '') + ' <span>+$' + fmtInt(margin) + ' margin</span>';
  }
  function metaLine(fid, line, v) {
    if (line && line.model === v.id) return line;
    var n = E.stationCountFor(fid), st = [];
    for (var i = 0; i < n; i++) st.push(1);
    return { model: v.id, factory: fid, idx: line ? line.idx : 0, stations: st, stTier: st, tier: 1 };
  }
  function effBuildTime(v, line, tier) {
    return stationSum(v, line, tier) / Math.max(0.05, line && line.model ? E.lineSpeed(state, line.factory, line.idx) : 1);
  }
  function modelMeta(v, line, tier) {
    var ln = metaLine(line ? line.factory : v.factory, line, v);
    return 'Cycle ' + fmt1(effCycle(v, ln, tier)) + 's · Steel ' + H.steelCost(v, tier) + ' · Sells ~$' + fmtInt(E.marketPrice(state, v.id, tier));
  }
  function slowReasonBits() {
    var out = [];
    if (!state) return out;
    if (E.powerNeed(state, factoryId) > E.powerSupply(state, factoryId)) out.push('Low power in ' + FACTORIES[factoryId].name + '.');
    if (E.crewTotals(state).short) out.push('Short crew.');
    return out;
  }
  function slowNoteText() {
    if (!state) return '';
    var bits = [];
    var pw = E.powerNeed(state, factoryId), ps = E.powerSupply(state, factoryId);
    if (pw > ps) bits.push('Low power in ' + FACTORIES[factoryId].name + ': supply ' + ps + ', need ' + pw + '. The newest line here runs slower.');
    var cr = E.crewTotals(state);
    if (cr.short) bits.push('Short crew: ' + cr.workers + ' of ' + cr.need + '. The newest lines run slower.');
    return bits.join(' ');
  }
  function lineStatus(line, v, tier) {
    if (line && line.blocked) return { cls: 'pill--warn', label: 'Yard full · paused at final assembly' };
    if (!v) return { cls: 'pill--warn', label: 'No model' };
    var needSteel = H.steelCost(v, tier);
    if (!line.stations[0] && state.steel < needSteel - 1e-9) return { cls: 'pill--warn', label: 'Waiting for steel' };
    var sp = E.speedInfo(state, line.factory, line.idx);
    if (sp.speed < 0.999) return { cls: 'pill--warn', label: 'Slow · ' + Math.round(sp.speed * 100) + '%' };
    return { cls: 'pill--ok', label: 'Building' };
  }

  /* Buy button with clear states. A disabled buy button always names the item and the full price. */
  function buyBtn(act, attrs, cost, main, sub, opts) {
    opts = opts || {};
    var disabled = false, mainTxt = main, subTxt = sub + ' · $' + fmtInt(cost);
    if (opts.block) {
      disabled = true; mainTxt = opts.blockMain || 'Locked'; subTxt = opts.blockSub || (sub + ' · $' + fmtInt(cost));
    } else if (cost > state.cash) {
      disabled = true; mainTxt = 'Need $' + fmtInt(Math.ceil(cost - state.cash)) + ' more'; subTxt = (opts.needSub || sub) + ' · $' + fmtInt(cost);
    }
    return '<button type="button" class="btn btn-buy" data-act="' + act + '"' + (attrs ? ' ' + attrs : '') + (disabled ? ' disabled' : '') + '><span class="btn-main">' + esc(mainTxt) + '</span><span class="btn-sub">' + esc(subTxt) + '</span></button>';
  }

  function anyBlueprint() {
    for (var i = 0; i < ROSTER.length; i++) if ((state.research.done[ROSTER[i].id] || 0) >= 1) return true;
    return false;
  }
  function anyEmptyLine() {
    for (var fi = 0; fi < FACTORY_ORDER.length; fi++) {
      var fid = FACTORY_ORDER[fi], f = state.factories[fid];
      if (!f || !f.unlocked) continue;
      for (var li = 0; li < f.lines.length; li++) if (!f.lines[li].model) return { fid: fid, idx: li };
    }
    return null;
  }
  function tutorialHint() {
    if (!anyBlueprint()) {
      return { icon: '1', text: 'Open Research and start the Panzer II blueprint. Free, 30 seconds.', btn: 'Open Research', act: 'go-research', attrs: ' data-tree="tank"', key: 'h1' };
    }
    var empty = anyEmptyLine();
    if (empty) {
      return { icon: '2', text: 'Pick a model for ' + FACTORIES[empty.fid].name + ' Line ' + (empty.idx + 1) + '. It takes the blueprint you researched.', btn: 'Pick model', act: 'hint-pick', attrs: ' data-factory="' + empty.fid + '" data-idx="' + empty.idx + '"', key: 'h2:' + empty.fid + empty.idx };
    }
    var fp = E.firstPending(state);
    if (fp >= 0) {
      var fv = VEH[state.yard[fp].model];
      return { icon: '3', text: 'The first ' + fv.name + ' waits in the sale yard. Place it in the museum for free, or sell it.', btn: '', act: '', attrs: '', key: 'hf:' + fv.id };
    }
    if (state.yard.length > 0) {
      return { icon: '3', text: state.yard.length + (state.yard.length > 1 ? ' vehicles wait' : ' vehicle waits') + ' in the sale yard. Sell them or accept a contract that needs them.', btn: 'Sell all', act: 'sell-all-yard', attrs: '', key: 'hy:' + state.yard.length };
    }
    if (state.stats.contractsDone === 0 && state.contracts.active.length === 0 && state.contracts.offers.length > 0) {
      return { icon: '3', text: 'Open the Contracts board and accept your first order. Orders pay more than the open market.', btn: 'Open Contracts', act: 'tab', attrs: ' data-tab="contracts"', key: 'h3' };
    }
    var line = curLine();
    if (line && line.model) {
      var v = VEH[line.model], tier = line.tier || 1;
      if (!line.stations[0] && state.steel < H.steelCost(v, tier) - 1e-9 && state.cash >= E.STEEL_LOT_COST && state.steel < E.steelCap(state) - 0.01) {
        return { icon: '!', text: 'The line is waiting for steel. Buy a lot to keep it moving.', btn: 'Buy steel $72', act: 'buy-steel', attrs: '', key: 'hs' };
      }
    }
    var slow = slowReasonBits();
    if (slow.length) return { icon: '!', text: 'Lines run slow: ' + slow.join(' ') + ' Add power or crew below.', btn: '', act: '', attrs: '', key: 'hw:' + factoryId + slow.join('') };
    return null;
  }

  /* GDD 16: the affordability budget is cash on hand plus about 15 minutes of current income. */
  function upgradeBudget() { return state.cash + E.incomePerHour(state) / 4; }
  function millNextText() {
    if (state.steelMill >= E.MAX_MILL) return 'Steelworks top level ' + E.MAX_MILL + ' reached · ' + E.steelRate(state).toFixed(1) + ' steel/s';
    return 'Next steelworks: level ' + (state.steelMill + 1) + ' of ' + E.MAX_MILL + ' · ' + E.steelRateAt(state.steelMill + 1).toFixed(1) + ' steel/s · $' + fmtInt(E.millCost(state));
  }
  function anyLineBlockedUi() {
    for (var fi = 0; fi < FACTORY_ORDER.length; fi++) {
      var f = state.factories[FACTORY_ORDER[fi]];
      if (!f || !f.unlocked) continue;
      for (var li = 0; li < f.lines.length; li++) if (f.lines[li].blocked) return true;
    }
    return false;
  }

  function factorySig() {
    if (!state) return '';
    ensureFactorySelection();
    var f = state.factories[factoryId], line = f.lines[lineIdx];
    var v = line && line.model ? VEH[line.model] : null, tier = line ? (line.tier || 1) : 1;
    var parts = [factoryId, lineIdx, f.lines.length, line ? line.model : '', tier];
    parts.push(state.cash >= E.STEEL_LOT_COST, state.steel >= E.steelCap(state) - 0.01, !(state.steelMill >= E.MAX_MILL) && state.cash >= E.millCost(state));
    parts.push(!(state.railLevel >= E.MAX_RAIL) && state.cash >= E.railCost(state), state.cash >= E.hireCost(state), state.cash >= E.trainingCost(state));
    parts.push(!(E.powerhouseLevel(state, factoryId) >= E.MAX_POWER) && state.cash >= E.powerhouseCost(state, factoryId));
    var li = E.lineUnlockInfo(state, factoryId); parts.push(li.ok, li.code || '');
    parts.push(!!v, v ? (H.steelCost(v, tier) <= state.steel || !!(line && line.stations[0])) : true);
    var hint = tutorialHint(); parts.push(hint ? hint.key : '');
    var cr = E.crewTotals(state);
    parts.push(E.powerNeed(state, factoryId) > E.powerSupply(state, factoryId), cr.short);
    for (var s = 0; line && s < line.stations.length; s++) parts.push(line.stTier[s], line.stations[s] ? 1 : 0);
    parts.push(state.yard.length, state.yardLevel, state.autoSell ? 1 : 0, line ? (line.blocked ? 1 : 0) : 0, anyLineBlockedUi() ? 1 : 0, E.firstPending(state));
    parts.push(Math.floor(upgradeBudget() / 25), state.cash >= E.yardUpgradeCost(state) || state.yardLevel >= E.YARD_MAX_LEVEL);
    var ci = state.chapter < 5 ? E.chapterInfo(state) : null;
    parts.push(ci ? (ci.ok ? 'go' : ci.code) : '', ci && ci.cost ? state.cash >= ci.cost : 0);
    parts.push(state.training, state.railLevel, state.steelMill, E.powerhouseLevel(state, factoryId));
    return parts.join('|');
  }

  function upCard(icon, title, value, valueId, note, btnHtml) {
    return '<div class="up-card"><div class="up-head"><span class="up-icon">' + ico(icon) + '</span><div class="grow"><div class="up-title">' + title + '</div><div class="up-val" id="' + valueId + '">' + value + '</div></div></div>' +
      '<div class="up-note">' + note + '</div><div class="up-actions">' + btnHtml + '</div></div>';
  }

  /* GDD 5: stations of this line, each with tier 1-5; the slowest one is the bottleneck, highlighted with its share. */
  function stationRowsHtml(line) {
    if (!line.model) return '<div class="empty-note">Pick a model for this line. Its stations and their times appear here.</div>';
    var infos = E.stationInfos(state, factoryId, lineIdx);
    var html = '<div class="station-list">';
    infos.forEach(function (s) {
      var pct = clampPct(s.share), btn;
      if (s.tier >= SIM.STATION_TIER_MAX) btn = '<button type="button" class="btn btn-buy btn-station" disabled><span class="btn-main">Top tier</span><span class="btn-sub">Tier ' + SIM.STATION_TIER_MAX + ' of ' + SIM.STATION_TIER_MAX + '</span></button>';
      else if (s.up.ok) btn = '<button type="button" class="btn btn-buy btn-station" data-act="station-up" data-si="' + s.i + '"><span class="btn-main">Raise to tier ' + s.up.next + '</span><span class="btn-sub">$' + fmtInt(s.up.cost) + ' · ×1.5 output</span></button>';
      else btn = '<button type="button" class="btn btn-buy btn-station" disabled><span class="btn-main">Need $' + fmtInt(Math.ceil(s.cost - state.cash)) + ' more</span><span class="btn-sub">Tier ' + (s.tier + 1) + ' · $' + fmtInt(s.cost) + '</span></button>';
      html += '<div class="st-row' + (s.bottleneck ? ' st-row--bn' : '') + '">' +
        '<div class="st-head"><b>' + esc(s.name) + '</b><span class="st-tier">Tier ' + s.tier + '</span>' +
        (s.bottleneck ? '<span class="bn-tag">' + ico('clock') + ' Bottleneck · ' + pct + '% of build time</span>' : '<span class="st-share">' + pct + '% of build time</span>') + '</div>' +
        '<div class="st-bar' + (s.bottleneck ? ' st-bar--bn' : '') + '"><i style="width:' + pct + '%"></i></div>' +
        '<div class="st-meta"><span>' + fmt1(s.time) + 's at this station' + (s.tier > 1 ? ' (tier ' + s.tier + ')' : '') + '</span>' + btn + '</div></div>';
    });
    html += '</div>';
    return html;
  }

  function renderFactory(rootEl) {
    ensureFactorySelection();
    var f = state.factories[factoryId], fac = FACTORIES[factoryId];
    var line = f.lines[lineIdx];
    var v = line.model ? VEH[line.model] : null, tier = line.tier || 1;
    var html = '';

    html += '<div class="chip-row chip-row--wrap" role="tablist" aria-label="Factories">';
    FACTORY_ORDER.forEach(function (fid) {
      var fc = FACTORIES[fid], ff = state.factories[fid];
      if (!ff.unlocked) {
        html += '<button type="button" class="fchip locked" data-act="factory" data-factory="' + fid + '" data-locked="1">' + ico('lock') + ' ' + esc(CHIP_NAMES[fid]) + ' <small>' + esc(fc.chapter === 5 ? 'Epilogue' : 'Ch. ' + fc.chapter) + '</small></button>';
      } else {
        html += '<button type="button" class="fchip' + (fid === factoryId ? ' active' : '') + '" data-act="factory" data-factory="' + fid + '">' + esc(CHIP_NAMES[fid]) + ' <small>' + ff.lines.length + (ff.lines.length > 1 ? ' lines' : ' line') + '</small></button>';
      }
    });
    html += '</div>';

    html += '<div class="chip-row" role="tablist" aria-label="Production lines">';
    f.lines.forEach(function (l, i) {
      var lab = l.model ? VEH[l.model].name + ' · ' + TIERS[l.tier || 1].name : 'Empty';
      html += '<button type="button" class="fchip fchip--line' + (i === lineIdx ? ' active' : '') + '" data-act="line" data-idx="' + i + '">Line ' + (i + 1) + ' <small>' + esc(lab) + '</small></button>';
    });
    if (f.lines.length < 3) {
      var ui = E.lineUnlockInfo(state, factoryId), ln = f.lines.length + 1;
      if (ui.code === 'chapter') html += '<button type="button" class="fchip fchip--add" disabled>' + ico('lock') + ' Line ' + ln + ' <small>' + esc(ui.reason) + '</small></button>';
      else if (ui.ok) html += '<button type="button" class="fchip fchip--add" data-act="line-open">+ Line ' + ln + ' <small>$' + fmtInt(ui.cost) + '</small></button>';
      else if (ui.code === 'cash') html += '<button type="button" class="fchip fchip--add" disabled>+ Line ' + ln + ' <small>$' + fmtInt(ui.cost) + ' · Need $' + fmtInt(Math.ceil(ui.cost - state.cash)) + ' more</small></button>';
    }
    html += '</div>';

    html += '<div class="stage-frame"><canvas id="factory-canvas" class="stage-canvas" aria-label="Living factory floor"></canvas>' +
      '<span class="stage-tag">' + esc(CHIP_NAMES[factoryId]) + ' · Line ' + (lineIdx + 1) + '</span>' +
      '<span class="stage-market" id="fx-market">' + (v ? marketChipHtml(v, tier) : '<span>Line idle</span>') + '</span></div>';

    var hint = tutorialHint();
    if (hint) {
      html += '<div class="hint-card"><span class="hint-ic">' + esc(hint.icon) + '</span><div class="grow"><b>' + (hint.btn ? 'Next step' : 'Heads up') + '</b><span>' + esc(hint.text) + '</span></div>' +
        (hint.btn ? '<button type="button" class="btn btn-gold btn-tiny" data-act="' + hint.act + '"' + hint.attrs + '>' + esc(hint.btn) + '</button>' : '') + '</div>';
    }

    var st = lineStatus(line, v, tier), slowNote = slowNoteText();
    html += '<section class="panel"><div class="line-panel">';
    html += '<div class="line-head"><h2>Line ' + (lineIdx + 1) + '</h2><span class="pill ' + st.cls + '" id="fx-line-status">' + esc(st.label) + '</span><span class="small muted" id="fx-slow-note"' + (slowNote ? '' : ' hidden') + '>' + esc(slowNote) + '</span></div>';

    var artSpan = v
      ? '<span class="model-btn__art"><canvas data-art="v" data-id="' + v.id + '" data-tier="' + tier + '" data-facing="' + facingFor(v) + '"></canvas></span>'
      : '<span class="model-btn__art" style="display:grid;place-items:center;font-family:var(--font-display);font-size:30px;color:#a3947c">?</span>';
    html += '<button type="button" class="model-btn" data-act="model-open">' + artSpan +
      '<span class="model-btn__info"><span class="model-btn__name">' + (v ? esc(v.name) + '<small>' + TIERS[tier].name + '</small>' : 'Pick a model') + '</span>' +
      '<span class="model-btn__meta" id="fx-model-meta">' + (v ? esc(modelMeta(v, line, tier)) : 'Choose a researched vehicle for this line.') + '</span></span>' +
      '<span class="model-btn__arrow">' + (v ? 'Change' : 'Pick') + '</span></button>';

    var market = v ? E.marketPrice(state, v.id, tier) : 0;
    html += '<div class="stat-row">' +
      '<div class="stat"><b id="fx-stat-build">' + (v ? fmt1(effCycle(v, line, tier)) + 's' : '—') + '</b><span>Cycle time</span></div>' +
      '<div class="stat"><b id="fx-stat-market">' + (v ? '$' + fmtInt(market) : '—') + '</b><span>Market price</span></div>' +
      '<div class="stat"><b id="fx-stat-steel">' + (v ? H.steelCost(v, tier) : '—') + '</b><span>Steel each</span></div>' +
      '<div class="stat"><b id="fx-stat-trend">' + (v ? '$' + fmtInt(E.unitMargin(state, v.id, tier)) : '—') + '</b><span>Margin each</span></div>' +
      '</div>';
    html += '</div></section>';

    /* stations (GDD 5): tanks 4, aircraft 2, warships 4 stations; build time = sum of station times; slowest = bottleneck */
    var bn = v ? E.lineBottleneck(state, factoryId, lineIdx) : null;
    var stNames = CLASSES[fac.cls].station;
    html += '<section class="panel stations-panel"><div class="panel-head"><div><div class="panel-title">Stations · ' + E.stationCountFor(factoryId) + ' on this line</div><div class="panel-sub">' +
      (v ? 'Build time ' + fmt1(bn.total) + 's = sum of station times. Bottleneck: <b>' + esc(stNames[bn.idx]) + '</b> at ' + fmt1(bn.time) + 's (' + clampPct(bn.share) + '% of build time).' : 'Pick a model to see station times.') +
      '</div></div></div>' + stationRowsHtml(line) + '</section>';

    /* sale yard (GDD 15) and the first-example museum choice (GDD 9) */
    var ycap = E.yardCap(state), yi = state.yard.length, yFull = yi >= ycap;
    var yNet = 0; for (var yk = 0; yk < yi; yk++) yNet += E.marketPrice(state, state.yard[yk].model, state.yard[yk].tier || 1) - H.unitCost(VEH[state.yard[yk].model]);
    var yHtml = '';
    yHtml += '<section class="panel yard-panel"><div class="panel-head"><div><div class="panel-title">Sale yard · ' + yi + ' of ' + ycap + '</div><div class="panel-sub">' + (state.autoSell ? 'Auto-sell is on: finished vehicles sell at market price right away. The first example of a new vehicle always waits here for your museum choice.' : 'Auto-sell is off: finished vehicles park here. When the yard is full, lines pause at final assembly.') + '</div></div>' +
      '<button type="button" class="fchip' + (state.autoSell ? ' active' : '') + '" data-act="toggle-autosell" aria-pressed="' + (state.autoSell ? 'true' : 'false') + '">Auto-sell: ' + (state.autoSell ? 'On' : 'Off') + '</button></div>';
    if (yi) {
      yHtml += '<div class="yard-row">';
      for (var yd = 0; yd < yi; yd++) {
        var yv = VEH[state.yard[yd].model], yt = state.yard[yd].tier || 1;
        var yFirst = !!state.yard[yd].first && !state.museum.choice[yv.id] && !state.museum.placed[yv.id];
        yHtml += '<button type="button" class="yard-item' + (yFirst ? ' yard-item--first' : '') + '" data-act="yard-item" data-idx="' + yd + '" aria-label="Inspect ' + esc(yv.name) + ' ' + TIERS[yt].name + '"><canvas data-art="v" data-id="' + yv.id + '" data-tier="' + yt + '" data-facing="' + facingFor(yv) + '"></canvas><span class="yard-item__name">' + esc(yv.name) + '</span><span class="yard-item__meta">' + TIERS[yt].name + ' · $' + fmtInt(E.marketPrice(state, yv.id, yt)) + '</span>' + (yFirst ? '<span class="yard-item__flag">First example</span>' : '') + '</button>';
      }
      yHtml += '</div>';
      var fp = E.firstPending(state);
      if (fp >= 0) {
        var fv = VEH[state.yard[fp].model], fprice = E.marketPrice(state, fv.id, state.yard[fp].tier || 1), frev = fprice - H.unitCost(fv);
        yHtml += '<div class="first-box"><b>First ' + esc(fv.name) + ' built. What happens to it?</b><span>Placing it in the museum is free and permanent, and the line keeps producing for sale. Selling it leaves its plinth in ' + esc(NATIONS[fv.nation].gallery) + ' empty.</span><div class="first-actions">' +
          '<button type="button" class="btn btn-gold btn-buy" data-act="museum-place" data-idx="' + fp + '"><span class="btn-main">Place in museum</span><span class="btn-sub">Free · ' + esc(NATIONS[fv.nation].gallery) + '</span></button>' +
          '<button type="button" class="btn btn-buy" data-act="museum-sell" data-idx="' + fp + '"><span class="btn-main">Sell it</span><span class="btn-sub">+$' + fmtInt(frev) + ' after materials</span></button></div></div>';
      }
      yHtml += '<div class="yard-actions"><button type="button" class="btn btn-gold btn-buy" data-act="sell-all-yard"><span class="btn-main">Sell all ' + yi + (yi > 1 ? ' vehicles' : ' vehicle') + '</span><span class="btn-sub">Cash +$' + fmtInt(yNet) + ' after materials</span></button></div>';
    } else {
      yHtml += '<div class="empty-note">No vehicles parked. ' + (state.autoSell ? 'Turn Auto-sell off to park vehicles here and sell them yourself.' : 'Finished vehicles will park here.') + '</div>';
    }
    if (state.yardLevel >= E.YARD_MAX_LEVEL) yHtml += '<div class="tool-row"><div class="tool-info"><b>Yard size · ' + ycap + ' spaces</b><span>Top size.</span></div></div>';
    else if (yFull || E.yardUpgradeCost(state) <= upgradeBudget()) yHtml += '<div class="tool-row"><div class="tool-info"><b>Yard size · ' + ycap + ' spaces</b><span>Adds 4 more spaces for finished vehicles.</span></div>' + buyBtn('yard-upgrade', '', E.yardUpgradeCost(state), 'Add 4 spaces', 'Sale yard Lv ' + (state.yardLevel + 1)) + '</div>';
    yHtml += '</section>';
    html += yHtml;

    /* upgrades: GDD 16 affordability rule. Show only what is within reach now or within about 15 minutes of income. */
    var budget = upgradeBudget();
    var cards = '';
    var lotFull = state.steel >= E.steelCap(state) - 0.01;
    if (E.STEEL_LOT_COST <= budget || lotFull) {
      cards += upCard('steel', 'Steel lot', 'Steel ' + Math.floor(state.steel) + ' / ' + E.steelCap(state), 'fx-up-steel', '+60 steel for $72. Each vehicle takes steel off the line.',
        lotFull
          ? '<button type="button" class="btn btn-buy" disabled><span class="btn-main">Store is full</span><span class="btn-sub">Steel lot · $' + E.STEEL_LOT_COST + '</span></button>'
          : buyBtn('buy-steel', '', E.STEEL_LOT_COST, 'Buy 60 steel', 'Steel lot'));
    }
    if (state.steelMill >= E.MAX_MILL || E.millCost(state) <= budget) {
      var millNext = state.steelMill + 1;
      cards += upCard('mill', 'Steelworks', 'Level ' + state.steelMill + ' of ' + E.MAX_MILL + ' · ' + E.steelRate(state).toFixed(1) + ' steel/s', 'fx-up-mill', 'Makes steel all the time, even while you are away. ' + (state.steelMill >= E.MAX_MILL ? 'Top level reached.' : 'Next: level ' + millNext + ' makes ' + E.steelRateAt(millNext).toFixed(1) + ' steel/s.'),
        state.steelMill >= E.MAX_MILL
          ? '<button type="button" class="btn btn-buy" disabled><span class="btn-main">Top level</span><span class="btn-sub">Steelworks · level ' + E.MAX_MILL + ' of ' + E.MAX_MILL + '</span></button>'
          : buyBtn('buy-mill', '', E.millCost(state), 'Upgrade to Lv ' + millNext, 'Steelworks next level'));
    }
    if (state.railLevel >= E.MAX_RAIL || E.railCost(state) <= budget) {
      cards += upCard('steel', 'Rail yard', 'Level ' + state.railLevel + ' of ' + E.MAX_RAIL + ' · store ' + E.steelCap(state), 'fx-up-rail', 'Each level adds 80 to the steel store cap, so the works can hold more steel for busy lines.',
        state.railLevel >= E.MAX_RAIL
          ? '<button type="button" class="btn btn-buy" disabled><span class="btn-main">Top level</span><span class="btn-sub">Rail yard · level ' + E.MAX_RAIL + ' of ' + E.MAX_RAIL + '</span></button>'
          : buyBtn('buy-rail', '', E.railCost(state), 'Upgrade rail yard', 'Rail yard Lv ' + (state.railLevel + 1)));
    }
    var pLvl = E.powerhouseLevel(state, factoryId), pCost = E.powerhouseCost(state, factoryId);
    if (pLvl >= E.MAX_POWER || pCost <= budget) {
      cards += upCard('bolt', esc(fac.name) + ' powerhouse', 'Supply ' + E.powerSupply(state, factoryId) + ' · need ' + E.powerNeed(state, factoryId), 'fx-up-power', 'Each level adds 4 power to this factory only. When its stations draw more than the supply, the newest line here runs slower (down to 25%).',
        pLvl >= E.MAX_POWER
          ? '<button type="button" class="btn btn-buy" disabled><span class="btn-main">Top level</span><span class="btn-sub">Powerhouse · level ' + E.MAX_POWER + ' of ' + E.MAX_POWER + '</span></button>'
          : buyBtn('buy-power', '', pCost, 'Upgrade powerhouse', 'Powerhouse Lv ' + (pLvl + 1)));
    }
    if (E.hireCost(state) <= budget) {
      cards += upCard('crew', 'Hire workers', 'Crew ' + state.workers + ' · need ' + E.crewTotals(state).need, 'fx-up-crew', 'Each hire brings 4 workers. Lines are staffed in factory order; a line without full crew runs slower (down to 25%).',
        buyBtn('buy-workers', '', E.hireCost(state), 'Hire 4 workers', 'Crew +4'));
    }
    if (state.training >= E.MAX_TRAINING || E.trainingCost(state) <= budget) {
      cards += upCard('star', 'Crew training', 'Level ' + state.training + ' of ' + E.MAX_TRAINING + ' · +' + state.training + '% sale prices', 'fx-up-train', 'Trained crews add +1% to every sale price at each level.',
        state.training >= E.MAX_TRAINING
          ? '<button type="button" class="btn btn-buy" disabled><span class="btn-main">Top level</span><span class="btn-sub">Training · level ' + E.MAX_TRAINING + ' of ' + E.MAX_TRAINING + '</span></button>'
          : buyBtn('buy-train', '', E.trainingCost(state), 'Train the crew', 'Training Lv ' + (state.training + 1)));
    }
    var luc = E.lineUnlockInfo(state, factoryId);
    if (luc.ok && (luc.cost <= budget || state.factories[factoryId].lines.length < 2)) {
      cards += upCard('wrench', 'New line', 'Line ' + (state.factories[factoryId].lines.length + 1) + ' in this works', 'fx-up-line', 'A new line in ' + esc(fac.name) + '. It needs its own steel, power and crew.',
        buyBtn('line-open', '', luc.cost, 'Open line ' + (state.factories[factoryId].lines.length + 1), 'Production line'));
    }
    if (!cards) cards = '<div class="empty-note">Nothing new to buy within reach yet. Keep the line rolling and come back.</div>';
    html += '<section class="panel"><div class="panel-head"><div><div class="panel-title">Works upgrades</div><div class="panel-sub">Only what you can afford now or within about 15 minutes of income is shown.</div></div></div><div class="upgrades-grid">' + cards + '</div><div class="mill-next" id="fx-next-mill">' + ico('mill') + '<span>' + esc(millNextText()) + '</span></div></section>';

    /* GDD 16: the next factory shows as a purchasable card only when the player holds at least 50% of its price; before that it is a small greyed line. */
    var nextHtml = '';
    if (state.chapter >= 5) {
      nextHtml = '<div class="grey-line">' + ico('check') + '<span>All works are open. Museum completion is the finish line.</span></div>';
    } else {
      var nch = CHAPTERS[state.chapter], ci = E.chapterInfo(state, state.chapter + 1);
      var nName = 'Chapter ' + nch.n + ' · ' + nch.tag + ' — ' + nch.name;
      if (ci.code === 'epilogue') {
        nextHtml = '<div class="grey-line">' + ico('lock') + '<span>Next: Epilogue · Cold War Dawn — needs Chapter 4 complete (' + ci.done + ' of ' + ci.total + ' 1945 vehicles researched).</span></div>';
      } else if (ci.cost > 0 && state.cash < ci.cost * 0.5) {
        nextHtml = '<div class="grey-line">' + ico('lock') + '<span>Next: ' + esc(nName) + ' · $' + fmtInt(ci.cost) + '. The card appears when you hold half of it ($' + fmtInt(Math.ceil(ci.cost / 2)) + ').</span></div>';
      } else {
        var opens = (nch.opens || []).map(function (x) { return FACTORIES[x].name; }).join(' + ');
        nextHtml = '<div class="next-card">' + ico('star') + '<div class="grow"><b>' + esc(nName) + '</b><span>' + esc(ci.ok ? ('Opens ' + opens + '.') : ('Need $' + fmtInt(Math.ceil(ci.cost - state.cash)) + ' more. Opens ' + opens + '.')) + '</span></div>' +
          (ci.ok
            ? '<button type="button" class="btn btn-gold btn-buy" data-act="chapter-buy" data-n="' + nch.n + '"><span class="btn-main">' + (ci.cost > 0 ? 'Buy chapter' : 'Open hangar') + '</span><span class="btn-sub">' + (ci.cost > 0 ? '$' + fmtInt(ci.cost) : 'Free · Chapter 4 complete') + '</span></button>'
            : '<button type="button" class="btn btn-buy" disabled><span class="btn-main">Need $' + fmtInt(Math.ceil(ci.cost - state.cash)) + ' more</span><span class="btn-sub">Chapter ' + nch.n + ' · $' + fmtInt(ci.cost) + '</span></button>') + '</div>';
      }
    }
    html += '<section class="panel next-works"><div class="panel-head"><div><div class="panel-title">Next works</div><div class="panel-sub">Chapters open in order: 1939, 1941, 1943, 1945, then the Epilogue.</div></div></div>' + nextHtml + '</section>';

    rootEl.innerHTML = html;
  }

  function initViewForCanvas(rootEl) {
    var cv = rootEl ? rootEl.querySelector('#factory-canvas') : null;
    if (!cv) { view = null; return; }
    var old = view;
    view = new V.FactoryView(cv);
    if (old && old.pops && old.pops.length) view.pops = old.pops;
    view.resize();
    ensureFactorySelection();
    view.draw(state, factoryId, lineIdx, performance.now(), { motion: settings.motion });
  }
  function setHTML(id, html) { var e = el(id); if (e) e.innerHTML = html; }
  function setText(id, txt) { var e = el(id); if (e) e.textContent = txt; }
  function syncFactoryLive() {
    if (!state || tab !== 'factory') return;
    ensureFactorySelection();
    var line = curLine(); if (!line) return;
    var v = line.model ? VEH[line.model] : null, tier = line.tier || 1;
    setHTML('fx-market', v ? marketChipHtml(v, tier) : '<span>Line idle</span>');
    var st = lineStatus(line, v, tier);
    var pill = el('fx-line-status');
    if (pill) { pill.className = 'pill ' + st.cls; pill.textContent = st.label; }
    var note = el('fx-slow-note');
    if (note) { var s = slowNoteText(); note.textContent = s; note.hidden = !s; }
    setHTML('fx-up-steel', 'Steel ' + Math.floor(state.steel) + ' / ' + E.steelCap(state));
    setHTML('fx-up-mill', 'Level ' + state.steelMill + ' of ' + E.MAX_MILL + ' · ' + E.steelRate(state).toFixed(1) + ' steel/s');
    var millNextEl = el('fx-next-mill');
    if (millNextEl) millNextEl.innerHTML = ico('mill') + '<span>' + esc(millNextText()) + '</span>';
    setHTML('fx-up-rail', 'Level ' + state.railLevel + ' of ' + E.MAX_RAIL + ' · store ' + E.steelCap(state));
    setHTML('fx-up-power', 'Supply ' + E.powerSupply(state, factoryId) + ' · need ' + E.powerNeed(state, factoryId));
    setHTML('fx-up-crew', 'Crew ' + state.workers + ' · need ' + E.crewTotals(state).need);
    setHTML('fx-up-train', 'Level ' + state.training + ' of ' + E.MAX_TRAINING + ' · +' + state.training + '% sale prices');
    if (v) {
      setText('fx-model-meta', modelMeta(v, line, tier));
      setText('fx-stat-build', fmt1(effCycle(v, line, tier)) + 's');
      setText('fx-stat-market', '$' + fmtInt(E.marketPrice(state, v.id, tier)));
      setText('fx-stat-trend', '$' + fmtInt(E.unitMargin(state, v.id, tier)));
    }
  }

/* ============================ contracts tab ============================ */
  function typeBadge(type) {
    var ct = CT[type];
    return '<span class="type-badge" style="background:' + ct.color + '">' + ico(TYPE_ICON[type] || 'star') + ' ' + esc(ct.name) + '</span>';
  }
  function fmtClock(sec) {
    sec = Math.max(0, Math.ceil(sec));
    var m = Math.floor(sec / 60), r = sec % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  function lineCanBuild(id) {
    for (var fi = 0; fi < FACTORY_ORDER.length; fi++) {
      var f = state.factories[FACTORY_ORDER[fi]];
      if (!f || !f.unlocked) continue;
      for (var li = 0; li < f.lines.length; li++) if (f.lines[li].model === id) return true;
    }
    return false;
  }
  function offerCardHtml(o, boardLeft) {
    var ct = CT[o.type], v = VEH[o.parts[0].id];
    var full = state.contracts.active.length >= SIM.MAX_ACTIVE_CONTRACTS;
    var needTxt = o.parts.map(function (p) { return p.need + ' × ' + VEH[p.id].name; }).join(' + ');
    var missing = o.parts.filter(function (p) { return !lineCanBuild(p.id); });
    var tip = missing.length ? '<div class="cc-desc">Tip: no line builds ' + missing.map(function (p) { return esc(VEH[p.id].name); }).join(' or ') + ' yet. Pick it on the Factory tab or research it.</div>' : '';
    var payCells = o.parts.length === 1
      ? '<div class="cc-pay"><b>$' + fmtInt(o.parts[0].pay) + '</b><span>Each</span></div><div class="cc-pay"><b>$' + fmtInt(o.pay) + '</b><span>Total · ' + o.mult + '×</span></div><div class="cc-pay"><b>' + fmtTime(o.deadline) + '</b><span>Time limit</span></div>'
      : '<div class="cc-pay"><b>' + o.need + '</b><span>Vehicles</span></div><div class="cc-pay"><b>$' + fmtInt(o.pay) + '</b><span>Total · ' + o.mult + '×</span></div><div class="cc-pay"><b>' + fmtTime(o.deadline) + '</b><span>Time limit</span></div>';
    return '<article class="contract-card" data-cid="' + o.cid + '">' +
      '<div class="cc-strip" style="background:' + ct.color + '"></div>' +
      '<div class="cc-inner">' +
      '<div class="cc-head">' + typeBadge(o.type) + '<span class="cc-timer" title="The board refreshes in this time">Board: ' + fmtSec(boardLeft) + '</span></div>' +
      '<div class="cc-main"><div class="cc-art"><canvas data-art="v" data-id="' + v.id + '" data-tier="1" data-facing="' + facingFor(v) + '"></canvas></div>' +
      '<div class="grow"><div class="cc-title">' + esc(needTxt) + '</div><div class="cc-role">' + esc(v.nationName) + ' · ' + esc(o.parts.length > 1 ? (o.parts.length + ' types · ' + o.need + ' vehicles') : v.role) + '</div><div class="cc-need">' + (o.museumCredit ? 'Prestige commission · ' + o.need + ' build' : 'Deliver ' + o.need + ' vehicles') + '</div></div></div>' +
      '<div class="cc-pay-grid">' + payCells + '</div>' +
      '<div class="cc-desc">' + esc(ct.desc) + (o.museumCredit ? ' Museum credit: the finished vehicle is placed in its national gallery for free.' : ' Any model tier counts.') + '</div>' + tip +
      '<div class="cc-foot">' +
      '<button type="button" class="btn btn-primary" data-act="offer-accept" data-cid="' + o.cid + '"' + (full ? ' disabled' : '') + '><span class="btn-main">' + (full ? 'Contracts full' : 'Accept') + '</span><span class="btn-sub">' + (full ? SIM.MAX_ACTIVE_CONTRACTS + ' active contracts' : 'Pay on delivery') + '</span></button>' +
      '<button type="button" class="btn btn-ghost btn-pass" data-act="offer-decline" data-cid="' + o.cid + '" aria-label="Pass this offer">Pass</button>' +
      '</div></div></article>';
  }
  function activeCardHtml(c) {
    var left = Math.max(0, c.endsAt - state.simTime);
    var got = E.contractGot(c), pct = clampPct(got / Math.max(1, c.need));
    var parts = c.parts.map(function (p) {
      var v = VEH[p.id], pp = clampPct(p.got / p.need);
      return '<div class="ac-part"><div class="ac-part__head"><b>' + esc(v.name) + '</b><span>' + p.got + ' / ' + p.need + ' · $' + fmtInt(p.pay) + ' each</span></div><div class="ac-prog"><i style="width:' + pp + '%"></i></div></div>';
    }).join('');
    var note = c.parts.filter(function (p) { return p.got < p.need && !lineCanBuild(p.id); });
    var noteHtml = note.length ? '<div class="cc-desc" style="color:#8f2a20;font-weight:800">No line builds ' + note.map(function (p) { return esc(VEH[p.id].name); }).join(' or ') + ' yet. Pick it on the Factory tab.</div>' : '';
    return '<article class="active-card">' +
      '<div class="ac-top">' + typeBadge(c.type) + '<span class="ac-name">' + c.need + ' vehicles · ' + c.mult + '× market</span><span class="cc-timer' + (left < 20 ? ' late' : '') + '">' + (left > 0 ? 'Ends in ' + fmtTime(left) : 'Time is up') + '</span></div>' +
      '<div class="ac-prog"><i style="width:' + pct + '%"></i></div>' +
      '<div class="ac-meta"><span>Delivered <b>' + got + ' / ' + c.need + '</b></span><span>Total pay <b>$' + fmtInt(c.pay) + '</b></span><span>Earned <b>$' + fmtInt(c.earned) + '</b></span></div>' +
      '<div class="ac-parts">' + parts + '</div>' + noteHtml + '</article>';
  }
  function renderContracts(rootEl) {
    var cts = state.contracts;
    var boardLeft = Math.max(0, Math.ceil(cts.nextOfferAt - state.simTime));
    var html = '';
    html += '<div class="contracts-note"><span>Board refreshes in <b>' + fmtSec(boardLeft) + '</b></span><span>Active contracts <b>' + cts.active.length + ' / ' + SIM.MAX_ACTIVE_CONTRACTS + '</b></span></div>';
    html += '<section class="panel"><div class="panel-head"><div><div class="panel-title">Offers on the board · ' + cts.offers.length + '</div><div class="panel-sub">Pay comes on delivery. Finished vehicles fill active contracts first; the contract that ends first gets them.</div></div></div><div class="offer-list">';
    if (!cts.offers.length) {
      html += '<div class="empty-note">No offers right now. ' + (E.eligibleModels(state).length ? 'New offers arrive when the board refreshes.' : 'Research a vehicle and the board fills with orders.') + '</div>';
    } else {
      for (var i = 0; i < cts.offers.length; i++) html += offerCardHtml(cts.offers[i], boardLeft);
    }
    html += '</div></section>';
    html += '<section class="panel"><div class="panel-head"><div><div class="panel-title">Your contracts</div><div class="panel-sub">Army orders pay 1.3-1.6× market, Lend-Lease 1.4-1.8×, Rush 2.0×, Prestige 3-5× plus museum credit.</div></div></div><div class="active-list">';
    if (!cts.active.length) html += '<div class="empty-note">No active contracts. Accept one from the board above.</div>';
    else for (var j = 0; j < cts.active.length; j++) html += activeCardHtml(cts.active[j]);
    html += '</div></section>';
    rootEl.innerHTML = html;
  }

  /* ============================ research tab ============================ */
  function ensureResearchTree() { if (!TREE_BY_CLS[researchTree]) researchTree = 'tank'; }
  function researchRow1(v) {
    var done = state.research.done[v.id] || 0;
    var infoTxt = 'Sells $' + fmtInt(H.priceAt(v, 1)) + ' · cycle ' + fmt1(cycleTime(v, 1)) + 's · steel ' + H.steelCost(v, 1);
    if (done >= 1) {
      return '<div class="tier-row done"><span class="tr-tag">Mk I</span><div class="tr-info"><b>Blueprint ready</b>' + infoTxt + '</div><span class="pill pill--ok">' + ico('check') + ' Ready</span></div>';
    }
    var activeR = E.isResearching(state, 'vehicle', v.id, 0);
    if (activeR) {
      return '<div class="tier-row ready"><span class="tr-tag">Mk I</span><div class="tr-info"><b>Researching the blueprint</b>' + fmtTime(activeR.remaining) + ' left · ' + infoTxt + '</div><span class="pill pill--gold">In progress</span></div>';
    }
    var info = E.researchInfo(state, 'vehicle', v.id, 0);
    var busy = state.research.active.length >= state.researchSlots;
    var dis = true, main = 'Research', sub = (v.rcost > 0 ? '$' + fmtInt(v.rcost) + ' · ' : 'Free · ') + fmtTime(v.research);
    if (info.code === 'ready') { if (busy) { main = 'Slots busy'; sub = 'All ' + state.researchSlots + ' slots busy'; } else dis = false; }
    else if (info.code === 'cash') { main = 'Need $' + fmtInt(Math.ceil(v.rcost - state.cash)) + ' more'; sub = 'Blueprint · $' + fmtInt(v.rcost); }
    else if (info.code === 'chapter') { main = v.ch === 5 ? 'Epilogue' : ('Chapter ' + v.ch + ' needed'); sub = v.ch === 5 ? 'Chapter 4 complete first' : ('Buy Chapter ' + v.ch); }
    else if (info.code === 'prev') { main = 'Locked'; sub = 'Research ' + VEH[D.PREV[v.id]].name + ' first'; }
    return '<div class="tier-row ' + (!dis ? 'ready' : 'hold') + '"><span class="tr-tag">Mk I</span><div class="tr-info"><b>Blueprint · ' + (v.rcost > 0 ? '$' + fmtInt(v.rcost) : 'Free') + ' · ' + fmtTime(v.research) + '</b>' + infoTxt + '</div>' +
      '<button type="button" class="btn btn-buy" data-act="rs-start" data-kind="vehicle" data-id="' + v.id + '" data-tier="0"' + (dis ? ' disabled' : '') + '><span class="btn-main">' + esc(main) + '</span><span class="btn-sub">' + esc(sub) + '</span></button></div>';
  }
  function tierRow(v, tier) {
    var cur = state.research.done[v.id] || 0;
    var T = TIERS[tier];
    var infoTxt = 'Build ' + fmtClean(H.buildTime(v, tier)) + 's · cycle ' + fmt1(H.baseCycle(v, tier)) + 's · steel ' + H.steelCost(v, tier);
    if (cur >= tier) {
      return '<div class="tier-row done"><span class="tr-tag">' + T.name + '</span><div class="tr-info"><b>' + T.name + ' ready</b>' + infoTxt + '</div><span class="pill pill--ok">' + ico('check') + ' Ready</span></div>';
    }
    var activeR = E.isResearching(state, 'tier', v.id, tier);
    if (activeR) {
      return '<div class="tier-row ready"><span class="tr-tag">' + T.name + '</span><div class="tr-info"><b>Researching ' + T.name + '</b>' + fmtTime(activeR.remaining) + ' left · ' + infoTxt + '</div><span class="pill pill--gold">In progress</span></div>';
    }
    var info = E.researchInfo(state, 'tier', v.id, tier);
    var busy = state.research.active.length >= state.researchSlots;
    var dis = true, main, sub;
    if (cur < tier - 1) { main = 'Locked'; sub = 'Research ' + TIERS[tier - 1].name + ' first'; }
    else if (info.code === 'cash') { main = 'Need $' + fmtInt(Math.ceil(H.tierCost(v, tier) - state.cash)) + ' more'; sub = T.name + ' upgrade · $' + fmtInt(H.tierCost(v, tier)); }
    else if (busy) { main = 'Slots busy'; sub = T.name + ' upgrade · $' + fmtInt(H.tierCost(v, tier)); }
    else if (info.ok) { dis = false; main = 'Research ' + T.name; sub = '$' + fmtInt(info.cost) + ' · ' + fmtTime(info.time); }
    else { main = info.label || 'Locked'; sub = info.reason || 'Locked'; }
    return '<div class="tier-row ' + (!dis ? 'ready' : 'hold') + '"><span class="tr-tag">' + T.name + '</span><div class="tr-info"><b>' + T.name + ' upgrade · 1.8× cost, 1.5× faster</b>' + infoTxt + '</div>' +
      '<button type="button" class="btn btn-buy" data-act="rs-start" data-kind="tier" data-id="' + v.id + '" data-tier="' + tier + '"' + (dis ? ' disabled' : '') + '><span class="btn-main">' + esc(main) + '</span><span class="btn-sub">' + esc(sub) + '</span></button></div>';
  }
  function researchCardHtml(v) {
    var done = state.research.done[v.id] || 0;
    var info = E.researchInfo(state, 'vehicle', v.id, 0);
    var statusTag;
    if (done >= 1) statusTag = '<span class="pill pill--ok">' + ico('check') + ' Found</span>';
    else if (info.code === 'chapter') statusTag = '<span class="pill pill--warn">' + ico('lock') + ' ' + (v.ch === 5 ? 'Epilogue' : 'Chapter ' + v.ch) + '</span>';
    else if (info.code === 'prev') statusTag = '<span class="pill pill--warn">' + ico('lock') + ' Previous first</span>';
    else if (info.code === 'active') statusTag = '<span class="pill pill--gold">In progress</span>';
    else if (info.code === 'cash') statusTag = '<span class="pill">Need cash</span>';
    else statusTag = '<span class="pill pill--ok">Open</span>';
    var chTag = v.ch === 5 ? 'Epilogue' : (CHAPTERS[v.ch - 1].tag + ' · Chapter ' + v.ch);
    var dimAttr = done >= 1 ? '' : ' data-dim="' + (info.code === 'chapter' ? '0.3' : '0.55') + '"';
    return '<article class="veh-card' + (done >= 1 ? ' researched' : '') + (info.code === 'chapter' ? ' locked' : '') + '">' +
      '<div class="veh-head"><div class="veh-art"><canvas data-art="v" data-id="' + v.id + '" data-tier="' + Math.max(1, done) + '" data-facing="' + facingFor(v) + '"' + dimAttr + '></canvas></div>' +
      '<div class="grow"><div class="veh-name">' + esc(v.name) + '</div><div class="veh-sub">' + esc(v.nationName + ' · ' + v.role + ' · ' + v.year) + '</div>' +
      '<div class="veh-tags"><span class="pill">' + chTag + '</span><span class="pill">' + (v.rcost > 0 ? '$' + fmtInt(v.rcost) : 'Free') + ' · ' + fmtTime(v.research) + '</span>' + statusTag + '</div></div></div>' +
      '<p class="veh-desc">' + esc(v.desc) + '</p>' +
      '<div class="tier-list">' + researchRow1(v) + (done >= 1 ? tierRow(v, 2) + tierRow(v, 3) : '') + '</div>' +
      '<div class="veh-foot"><button type="button" class="linkbtn" data-act="exhibit" data-id="' + v.id + '">Spec card &amp; details</button></div></article>';
  }
  /* v1.2.1 (Rudy): the tree never shows a model until the model before it in the same tree has at least its Mk I blueprint. Hidden, not greyed out. The first model of each tree has no model before it and is shown from the start. */
  function visibleTree(cls) {
    return BY_CLASS[cls].filter(function (v) {
      var p = D.PREV[v.id];
      return !p || (state.research.done[p] || 0) >= 1;
    });
  }
  function renderResearch(rootEl) {
    ensureResearchTree();
    var html = '';
    html += '<section class="panel"><div class="panel-head"><div><div class="panel-title">Research slots · ' + state.research.active.length + ' of ' + state.researchSlots + ' busy</div><div class="panel-sub">Projects run by themselves, even while you are away. Slots: 1 at start, 2 from Chapter 2, 3 from Chapter 4.</div></div></div><div class="rslots">';
    for (var i = 0; i < state.researchSlots; i++) {
      var r = state.research.active[i];
      if (r) {
        var pct = r.total > 0 ? Math.max(0, Math.min(1, 1 - r.remaining / r.total)) : 0;
        html += '<div class="rslot"><span class="rslot__ic">' + (i + 1) + '</span><div class="rslot__body"><div class="rslot__label">' + esc(r.label) + '</div><div class="rslot__time">' + fmtTime(r.remaining) + ' left · ' + clampPct(pct) + '%</div><div class="rslot__bar"><i style="width:' + clampPct(pct) + '%"></i></div></div></div>';
      } else {
        html += '<div class="rslot rslot--empty">Slot ' + (i + 1) + ' is open. Pick a project below.</div>';
      }
    }
    html += '</div></section>';

    html += '<div class="chip-row chip-row--wrap" role="tablist" aria-label="Research trees">';
    TREES.forEach(function (t) {
      var list = BY_CLASS[t.cls], got = 0;
      for (var k = 0; k < list.length; k++) if ((state.research.done[list[k].id] || 0) >= 1) got++;
      html += '<button type="button" class="fchip' + (t.cls === researchTree ? ' active' : '') + '" data-act="rs-tree" data-tree="' + t.cls + '">' + ico(t.icon) + ' ' + t.label + ' tree <small>' + got + ' / ' + list.length + '</small></button>';
    });
    html += '</div>';

    var cur = TREE_BY_CLS[researchTree];
    html += '<div class="tree-note"><b>' + esc(cur.label) + ' tree</b> · ' + esc(CLASSES[researchTree].one) + 's in service-entry order. A model stays hidden until the model before it in this tree has its Mk I blueprint. The first model of each tree is shown from the start. Locked models show their real name, year and spec card.</div>';
    html += '<div class="veh-list">';
    var vlist = visibleTree(researchTree);
    for (var j = 0; j < vlist.length; j++) html += researchCardHtml(vlist[j]);
    html += '</div>';
    rootEl.innerHTML = html;
  }

  /* ============================ museum tab ============================ */
  function ensureMuseumNation() { if (NATION_ORDER.indexOf(museumNation) < 0) museumNation = 'germany'; }
  function msRow(label, st, extra) {
    return '<div class="ms-row"><span>' + esc(label) + '</span><span class="bar"><i style="width:' + clampPct(st.ratio) + '%"></i></span><em>' + clampPct(st.ratio) + '%' + (extra || '') + '</em></div>';
  }
  function renderMuseum(rootEl) {
    ensureMuseumNation();
    var nat = E.nationStats(state), cls = E.classStats(state);
    var html = '';
    html += '<div class="chip-row chip-row--wrap" role="tablist" aria-label="Museum galleries by nation">';
    NATION_ORDER.forEach(function (n) {
      var stn = nat[n];
      html += '<button type="button" class="fchip' + (n === museumNation ? ' active' : '') + '" data-act="nation" data-nation="' + n + '">' + (stn.complete ? '★ ' : '') + esc(NATIONS[n].name) + ' <small>' + stn.placed + ' / ' + stn.total + '</small></button>';
    });
    html += '</div>';

    var st = nat[museumNation], N = NATIONS[museumNation];
    html += '<div class="hall-banner"><div><div class="eyebrow">Gallery ' + (NATION_ORDER.indexOf(museumNation) + 1) + ' of ' + NATION_ORDER.length + ' · ' + esc(N.name) + '</div><h2>' + esc(N.gallery) + '</h2>' +
      '<p>Every ' + esc(N.adj) + ' vehicle placed on its plinth completes this gallery. The first example of a vehicle is yours to place (free, permanent) or sell. Empty plinths show the silhouette and name of what is missing.</p></div>' +
      '<div class="hall-bar"><i style="width:' + clampPct(st.ratio) + '%"></i></div>' +
      '<div class="small" style="color:#e6eef5"><b>' + st.placed + ' of ' + st.total + ' vehicles placed</b> · ' + clampPct(st.ratio) + '%' + (st.complete ? ' · Gallery complete' : '') + '</div>' +
      '<div class="museum-bonus' + (st.complete ? ' on' : '') + '">' + (st.complete ? ico('check') + ' Gallery complete: +5% sale prices for ' + esc(N.adj) + ' vehicles.' : ico('star') + ' Completion bonus: +5% sale prices for ' + esc(N.adj) + ' vehicles. ' + (st.total - st.placed) + ' more to place.') + '</div></div>';

    html += '<div class="ex-grid">';
    var list = D.BY_NATION[museumNation] || [];
    var fp = E.firstPending(state);
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      var stv = E.vehicleStars(state, v.id), b = stv.tiers;
      var placed = stv.placed;
      var why = 'Missing';
      if (stv.choice === 'sold') why = 'First example sold';
      else if (fp >= 0 && state.yard[fp].model === v.id) why = 'In the yard: your choice';
      else if (stv.found) why = 'Not placed yet';
      html += '<button type="button" class="exhibit' + (placed ? '' : ' unknown') + '" data-act="exhibit" data-id="' + v.id + '"><span class="exhibit__stage"><canvas data-art="v" data-id="' + v.id + '" data-tier="' + Math.max(1, b) + '" data-facing="' + facingFor(v) + '" data-dim="' + (placed ? '1' : (stv.found ? '0.5' : '0.22')) + '"></canvas></span>' +
        '<span class="exhibit__plaque"><span class="exhibit__name">' + esc(v.name) + '</span><span class="exhibit__meta"><span>' + (placed ? ('In the gallery' + (state.museum.credit[v.id] ? ' · credit' : '')) : esc(why)) + '</span><span>' + (placed ? '★ placed' : 'Missing') + '</span></span></span></button>';
    }
    html += '</div>';

    html += '<div class="museum-stats"><div class="ms-card"><div class="ms-title">Completion by class</div>' +
      msRow(CLASSES.tank.name, cls.tank) + msRow(CLASSES.plane.name, cls.plane) + msRow(CLASSES.ship.name, cls.ship) +
      '</div><div class="ms-card"><div class="ms-title">Completion by nation</div>' +
      NATION_ORDER.map(function (n) { return msRow(NATIONS[n].name, nat[n], nat[n].complete ? ' ★' : ''); }).join('') + '</div></div>';
    html += '<p class="small" style="color:#c3d1dd;text-align:center;padding:0 8px">Completed galleries: <b>' + E.bonuses(state).complete.length + ' of ' + NATION_ORDER.length + '</b>. Each complete nation gives <b>+5%</b> sale prices for its vehicles. Trained crews add <b>+' + state.training + '%</b> to every sale price.</p>';
    rootEl.innerHTML = html;
  }

/* ---------- museum spec card ---------- */
  var SPEC_ROW_SRC = ['spec'];
  function specModalHtml(id, tier) {
    var v = VEH[id];
    var cur = state.research.done[id] || 0;
    var b = Math.min(3, state.museum.built[id] || 0);
    var placed = !!state.museum.placed[id];
    var dim = tier > b ? 0.6 : 1;
    var chips = '';
    for (var t = 1; t <= 3; t++) {
      chips += '<button type="button" class="tier-chip' + (t === tier ? ' active' : '') + '" data-act="spec-tier" data-tier="' + t + '" aria-pressed="' + (t === tier) + '">' + TIERS[t].name + ' · ' + fmtClean(H.buildTime(v, t)) + 's</button>';
    }
    var starChips = '';
    for (var k = 1; k <= 3; k++) starChips += '<span class="mus-star' + (b >= k ? ' on' : '') + '">' + TIERS[k].name + (b >= k ? ' built ★' : ' not built') + '</span>';
    var stN = H.stationCount(v);
    var rows = '';
    rows += '<tr><td>Work per vehicle</td><td>' + fmtClean(H.buildTime(v, tier)) + 's = sum of ' + stN + ' station' + (stN > 1 ? 's' : '') + '</td></tr>';
    rows += '<tr><td>Bottleneck cycle</td><td>one rolls off every ' + fmt1(H.baseCycle(v, tier)) + 's</td></tr>';
    rows += '<tr><td>Steel each</td><td>' + H.steelCost(v, tier) + '</td></tr>';
    rows += '<tr><td>Market price (1.6× cost)</td><td>$' + fmtInt(H.priceAt(v, tier)) + (placed ? ' · with bonuses $' + fmtInt(E.marketPrice(state, id, tier)) : '') + '</td></tr>';
    rows += '<tr><td>Line cost · retool</td><td>$' + fmtInt(v.lineCost) + ' · $' + fmtInt(H.retoolCost(v)) + '</td></tr>';
    rows += '<tr><td>Army order pay</td><td>$' + fmtInt(E.contractPay(state, 'army', id, tier)) + ' each at 1.3×</td></tr>';
    rows += '<tr><td>Museum</td><td>' + (placed ? 'In the gallery' + (state.museum.credit[id] ? ' · prestige credit' : '') : (state.museum.choice[id] === 'sold' ? 'First example sold' : 'Not placed')) + '</td></tr>';
    for (var s = 0; s < v.specRows.length; s++) rows += '<tr><td>' + esc(v.specRows[s][0]) + '</td><td>' + esc(v.specRows[s][1]) + '</td></tr>';
    return '<div class="modal-head"><div><div class="modal-kicker">Museum · ' + esc(v.nationName) + ' · ' + esc(v.clsName) + '</div><div class="modal-title">' + esc(v.name) + '</div></div><button type="button" class="modal-x" data-act="modal-close" aria-label="Close">×</button></div>' +
      '<div class="modal-body">' +
      '<div class="spec-top"><div class="spec-art"><canvas data-art="spec" data-id="' + id + '" data-tier="' + tier + '" data-facing="' + facingFor(v) + '"' + (dim < 1 ? ' data-dim="' + dim + '"' : '') + '></canvas></div>' +
      '<div class="spec-info"><div class="spec-name">' + esc(v.name) + ' <span class="spec-sub" style="font-size:14px">' + TIERS[tier].name + '</span></div><div class="spec-sub">' + esc(v.fullName) + '</div><div class="spec-sub">' + esc(v.nationName + ' · ' + v.role + ' · ' + v.year) + '</div><div class="spec-desc">' + esc(v.desc) + '</div></div></div>' +
      '<div class="tier-switch">' + chips + '</div>' +
      '<div class="mus-stars">' + starChips + '</div>' +
      '<table class="spec-table">' + rows + '</table>' +
      '<p class="small muted">' + (!placed ? 'Not in the museum yet. The first example waits for your choice: place it or sell it.' : (tier > b ? 'This mark has not been built yet. The picture is a preview.' : 'Placed in ' + esc(NATIONS[v.nation].gallery) + '.')) + ' ' + (cur >= 1 ? 'Blueprint ready.' : 'Not researched yet.') + '</p>' +
      '</div>';
  }
  function paintSpecModal() {
    if (!modal || modal.kind !== 'spec') return;
    var id = modal.data.id, tier = modal.data.tier;
    var rootM = el('modal-root');
    rootM.innerHTML = '<div class="modal-backdrop" data-act="close-modal"><div class="modal modal--wide" role="dialog" aria-modal="true">' + specModalHtml(id, tier) + '</div></div>';
    paintTabArt(rootM);
  }
  function openSpec(id, tier) {
    tier = Math.max(1, Math.min(3, tier || 1));
    modal = { kind: 'spec', data: { id: id, tier: tier } };
    document.body.classList.add('modal-open');
    paintSpecModal();
  }

  /* ---------- model picker ---------- */
  function openPicker() {
    ensureFactorySelection();
    var f = state.factories[factoryId], fac = FACTORIES[factoryId];
    var line = f.lines[lineIdx];
    var list = BY_FACTORY[factoryId].filter(function (v) { return (state.research.done[v.id] || 0) >= 1; });
    var html = '<div class="modal-head"><div><div class="modal-kicker">' + esc(fac.name) + ' · Line ' + (lineIdx + 1) + '</div><div class="modal-title">Pick a model</div></div><button type="button" class="modal-x" data-act="modal-close" aria-label="Close">×</button></div><div class="modal-body">';
    if (!list.length) {
      html += '<div class="empty-note">No blueprint is ready for this works yet. Open Research and start a free project.</div><div class="modal-actions"><button type="button" class="btn btn-primary btn-big" data-act="go-research" data-factory="' + factoryId + '">Open Research</button></div>';
    } else {
      var stN = CLASSES[fac.cls].station.length;
      html += '<p class="small muted">This line has ' + stN + ' stations' + (stN === 2 ? ' (airframe, engine/fitting)' : '') + '. Stations work at once and the slowest one sets the cycle. A line that already builds another model is retooled for 25% of the new vehicle\'s line cost.</p><div class="pick-list">';
      list.forEach(function (v) {
        var tier = state.research.done[v.id] || 1;
        var active = line.model === v.id;
        var ri = E.retoolInfo(state, factoryId, lineIdx, v.id);
        var priceTxt;
        if (active) priceTxt = '$' + fmtInt(E.marketPrice(state, v.id, tier)) + '<small>on this line</small>';
        else if (!ri.ok) priceTxt = '$' + fmtInt(ri.cost) + '<small>need $' + fmtInt(Math.ceil(ri.cost - state.cash)) + ' more</small>';
        else if (ri.cost > 0) priceTxt = '$' + fmtInt(ri.cost) + '<small>retool cost</small>';
        else priceTxt = 'Free<small>retool · empty line</small>';
        html += '<button type="button" class="pick-item' + (active ? ' active' : '') + '" data-act="model-pick" data-id="' + v.id + '"' + (ri.ok ? '' : ' disabled') + '><span class="pick-item__art"><canvas data-art="v" data-id="' + v.id + '" data-tier="' + tier + '" data-facing="' + facingFor(v) + '"></canvas></span>' +
          '<span class="pick-item__info"><span class="pick-item__name">' + esc(v.name) + '<span class="pick-chip">' + TIERS[tier].name + '</span></span><span class="pick-item__meta">' + esc(v.role) + ' · cycle ' + fmt1(cycleTime(v, tier)) + 's · steel ' + H.steelCost(v, tier) + ' · sells $' + fmtInt(E.marketPrice(state, v.id, tier)) + '</span></span>' +
          '<span class="pick-item__price">' + priceTxt + '</span></button>';
      });
      html += '</div>';
      if (line.model) html += '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-act="pick-stop">Stop this line</button><button type="button" class="btn btn-ghost" data-act="modal-close">Keep ' + esc(VEH[line.model].name) + '</button></div>';
    }
    html += '</div>';
    openModal(html, 'picker');
    paintTabArt(el('modal-root'));
  }

  /* ---------- canvas art for cards, lists and the museum ---------- */
  function paintTabArt(rootEl) {
    if (!rootEl) return;
    var list = rootEl.querySelectorAll('canvas[data-art]');
    for (var i = 0; i < list.length; i++) {
      var cv = list[i];
      var v = VEH[cv.getAttribute('data-id')];
      if (!v) continue;
      var kind = cv.getAttribute('data-art');
      var tier = parseInt(cv.getAttribute('data-tier'), 10) || 1;
      var facing = parseInt(cv.getAttribute('data-facing'), 10) || 1;
      var dim = cv.hasAttribute('data-dim') ? parseFloat(cv.getAttribute('data-dim')) : 1;
      var cw = cv.clientWidth || (kind === 'spec' ? 300 : 96);
      var chh = cv.clientHeight || (kind === 'spec' ? 180 : 60);
      if (!cw || !chh) continue;
      var dpr = Math.min(2.5, root.devicePixelRatio || 1);
      cv.width = Math.max(1, Math.round(cw * dpr));
      cv.height = Math.max(1, Math.round(chh * dpr));
      var ctx = cv.getContext('2d');
      if (!ctx) continue;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, chh);
      var padX = kind === 'spec' ? Math.round(cw * 0.09) : 8;
      var padY = kind === 'spec' ? Math.round(chh * 0.1) : 5;
      Art.drawFit(ctx, v, {
        tier: tier, cx: cw / 2, cy: chh / 2 + (v.art.t === 'tank' ? 2 : 0), w: cw, h: chh,
        padX: padX, padY: padY, facing: facing, t: 0, dim: dim < 1 ? dim : undefined, smoke: false
      });
    }
  }

/* ============================ settings, backup, install ============================ */
  function settingsModalHtml() {
    function pressed(v) { return v ? 'true' : 'false'; }
    return '<div class="modal-head"><div><div class="modal-kicker">Settings &amp; Save</div><div class="modal-title">Settings</div></div><button type="button" class="modal-x" data-act="modal-close" aria-label="Close">×</button></div>' +
      '<div class="modal-body">' +
      '<div class="set-group"><div class="set-title">Game</div>' +
      '<div class="set-row"><div><b>Sound</b><span>Short clicks and coins.</span></div><button type="button" class="toggle" data-act="toggle-sound" aria-pressed="' + pressed(settings.sound) + '" aria-label="Sound"></button></div>' +
      '<div class="set-row"><div><b>Motion</b><span>Animated factory floor.</span></div><button type="button" class="toggle" data-act="toggle-motion" aria-pressed="' + pressed(settings.motion) + '" aria-label="Motion"></button></div>' +
      '</div>' +
      '<div class="set-group"><div class="set-title">How idle works</div>' +
      '<p class="small muted">' + esc(IDLE_FORMULA) + '</p>' +
      '<p class="small muted">The shift report opens after 15 minutes away or more. It is the only pop-up in the game.</p>' +
      '</div>' +
      '<div class="set-group"><div class="set-title">Install on your phone</div>' +
      '<div class="set-row"><div><b>Home screen icon</b><span>Own icon. Plays offline after the first load.</span></div><button type="button" class="btn btn-ghost btn-tiny" data-act="install-help">How</button></div>' +
      '</div>' +
      '<div class="set-group"><div class="set-title">Save &amp; backup</div>' +
      '<p class="small muted">Your game saves by itself every few seconds. Make a backup copy here and keep it safe.</p>' +
      '<div class="file-row">' +
      '<button type="button" class="btn btn-ghost btn-tiny" data-act="export-copy">Copy backup</button>' +
      '<button type="button" class="btn btn-ghost btn-tiny" data-act="export-download">Download backup</button>' +
      '<button type="button" class="btn btn-ghost btn-tiny" data-act="import-file">Load from file</button>' +
      '</div>' +
      '<input type="file" id="import-file" accept=".json,.txt,application/json,text/plain" hidden>' +
      '<textarea id="import-text" class="savebox" spellcheck="false" autocomplete="off" placeholder="Or paste a backup here, then press Load pasted backup."></textarea>' +
      '<button type="button" class="btn btn-ghost btn-tiny btn-block" data-act="import-apply">Load pasted backup</button>' +
      '</div>' +
      '<div class="set-group"><div class="set-title">Danger zone</div>' +
      '<div class="set-row"><div><b>Delete save</b><span>Removes this save from this device.</span></div><button type="button" class="btn btn-danger btn-tiny" data-act="delete-save">Delete</button></div>' +
      '</div>' +
      '<div class="set-group"><div class="set-title">About</div>' +
      '<p class="small"><b>Arsenal: WW2 Tank Factory</b> · ' + esc(VERSION) + '</p>' +
      '<p class="small muted">All art is drawn in code. No ads. No purchases. No tracking. No data leaves your phone.</p>' +
      '<div class="set-row"><div><b>All games</b><span>Back to the games menu on games.bochek.com.</span></div><a class="btn btn-ghost btn-tiny" href="https://games.bochek.com/">All games</a></div>' +
      '<div class="set-row"><div><b>Updates</b><span>Checked when the game opens and when you come back.</span></div><button type="button" class="btn btn-ghost btn-tiny" data-act="check-update">Check now</button></div>' +
      '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary btn-big" data-act="modal-close">Close</button></div>' +
      '</div>';
  }
  function openSettings() { openModal(settingsModalHtml(), 'settings'); }

  function confirmModalHtml(kind) {
    var isNew = kind === 'new';
    return '<div class="modal-head"><div><div class="modal-kicker">' + (isNew ? 'New game' : 'Delete save') + '</div><div class="modal-title">' + (isNew ? 'Start a new game?' : 'Delete this save?') + '</div></div><button type="button" class="modal-x" data-act="modal-close" aria-label="Close">×</button></div>' +
      '<div class="modal-body"><p>' + (isNew ? 'Your old save on this device will be replaced when the new game starts. Export a backup first if you want to keep it.' : 'This removes your save and backup from this device. It cannot be undone. Export a backup first if you want to keep it.') + '</p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-act="modal-close">Cancel</button><button type="button" class="btn ' + (isNew ? 'btn-primary' : 'btn-danger') + '" data-act="' + (isNew ? 'new-confirm' : 'delete-confirm') + '">' + (isNew ? 'Start new game' : 'Delete save') + '</button></div></div>';
  }

  function installModalHtml() {
    return '<div class="modal-head"><div><div class="modal-kicker">Install</div><div class="modal-title">Add to home screen</div></div><button type="button" class="modal-x" data-act="modal-close" aria-label="Close">×</button></div><div class="modal-body">' +
      '<ol class="how-list">' +
      '<li><b>iPhone (Safari):</b> Tap the Share button. Scroll down and tap <b>Add to Home Screen</b>. Tap <b>Add</b>.</li>' +
      '<li><b>Android (Chrome):</b> Tap the three-dot menu. Tap <b>Install app</b> or <b>Add to Home screen</b>. Tap <b>Install</b>.</li>' +
      '<li><b>Open the new icon.</b> Arsenal opens like an app. It plays offline after the first load.</li>' +
      '</ol><p class="small muted">The game keeps its own save on your phone. Nothing is sent to a server.</p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary btn-big" data-act="modal-close">Got it</button></div></div>';
  }

  function copyText(text) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch (e) { return false; }
    }
    try {
      if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) {
        return root.navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallback(); });
      }
    } catch (e2) { /* use the fallback */ }
    return Promise.resolve(fallback());
  }
  function doExportCopy() {
    if (!state) return;
    var text = E.exportText(state);
    copyText(text).then(function (ok) {
      if (ok) toast('Backup copied. Paste it somewhere safe.', 'good');
      else {
        var ta = el('import-text');
        if (ta) { ta.value = text; ta.focus(); ta.select(); }
        toast('Copy did not work. The backup is in the text box. Select it and copy.', 'warn');
      }
    });
  }
  function doExportDownload() {
    if (!state) return;
    try {
      var text = E.exportText(state);
      var blob = new Blob([text], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      var d = new Date();
      function p2(n) { return (n < 10 ? '0' : '') + n; }
      a.href = url;
      a.download = 'arsenal-save-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '.json';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast('Backup file made. Check your downloads.', 'good');
    } catch (e) { toast('Could not make the file. Use Copy backup instead.', 'warn'); }
  }
  function importSave(text) {
    text = String(text || '').trim();
    if (!text) { toast('Paste a backup first.', 'warn'); return false; }
    var imported;
    try { imported = E.deserialize(text); } catch (e) { toast(e.message || 'That is not save data.', 'warn'); blip('warn'); return false; }
    clearModal(); modalQueue = [];
    state = imported;
    normalizeLoadedState();
    factoryId = 'works1'; lineIdx = 0; tab = 'factory'; researchTree = 'tank'; museumNation = 'germany';
    enterGame();
    var elapsed = (Date.now() - (state.savedAt || Date.now())) / 1000;
    if (elapsed > 1.5) applyAway(elapsed); else saveGame();
    toast('Save loaded.', 'good');
    return true;
  }
  function deleteSaveNow() {
    storageRemove(KEY); storageRemove(BKEY);
    modalQueue = [];
    showTitle();
    toast('Save deleted.', '');
  }

  /* ============================ actions ============================ */
  function setTab(t) {
    if (t === 'report') t = 'factory';
    if (t !== 'factory' && t !== 'contracts' && t !== 'research' && t !== 'museum') return;
    tab = t;
    if (tab === 'research') ensureResearchTree();
    needsRender = false;
    renderAll();
    try { root.scrollTo(0, 0); } catch (e) { /* ignore */ }
  }
  function commit() {
    if (!state) return;
    needsRender = false;
    saveGame();
    renderAll();
  }

  function handleAct(act, target) {
    var res, fid, val;
    switch (act) {
      case 'title-start': onTitleStart(); return;
      case 'title-new':
        if (loadFromStorage()) openModal(confirmModalHtml('new'), 'confirm');
        else { modalQueue = []; startNewGame(); }
        return;
      case 'title-how': openHowtoModal(); return;
      case 'open-howto': openHowtoModal(); return;
      case 'modal-close': closeModal(); return;
      case 'tab': setTab(target.getAttribute('data-tab')); return;
      case 'settings': openSettings(); return;
      case 'factory':
        fid = target.getAttribute('data-factory');
        if (target.getAttribute('data-locked') === '1') { var fc0 = FACTORIES[fid]; toast(fc0.name + ' opens in ' + (fc0.chapter === 5 ? 'the Epilogue, when Chapter 4 is complete.' : 'Chapter ' + fc0.chapter + ': ' + CHAPTERS[fc0.chapter - 1].name + '. Buy it on the Factory tab.'), ''); return; }
        factoryId = fid; lineIdx = 0; commit(); return;
      case 'line':
        lineIdx = parseInt(target.getAttribute('data-idx'), 10) || 0; commit(); return;
      case 'line-open':
        res = E.unlockLine(state, factoryId);
        if (res.ok) { lineIdx = res.line.idx; toast('Line ' + (res.line.idx + 1) + ' is open.', 'good'); blip('buy'); commit(); }
        else { toast(res.reason || 'Cannot open a line.', 'warn'); blip('warn'); }
        return;
      case 'model-open': openPicker(); return;
      case 'hint-pick':
        fid = target.getAttribute('data-factory');
        if (FACTORIES[fid] && state.factories[fid] && state.factories[fid].unlocked) { factoryId = fid; lineIdx = parseInt(target.getAttribute('data-idx'), 10) || 0; }
        renderTab(); openPicker(); return;
      case 'model-pick':
        val = target.getAttribute('data-id');
        res = E.assignModel(state, factoryId, lineIdx, val);
        if (res.ok) {
          var pickedLine = state.factories[factoryId].lines[lineIdx];
          closeModal();
          toast((res.cost > 0 ? 'Retooled for $' + fmtInt(res.cost) + '. ' : '') + 'Line ' + (lineIdx + 1) + ' now builds the ' + VEH[val].name + ' ' + TIERS[pickedLine.tier || 1].name + '.', 'good');
          blip('buy'); commit();
        } else { toast(res.reason || 'Cannot pick that model.', 'warn'); }
        return;
      case 'pick-stop':
        res = E.assignModel(state, factoryId, lineIdx, null);
        if (res.ok) { closeModal(); toast('Line ' + (lineIdx + 1) + ' stopped.', ''); commit(); }
        return;
      case 'station-up':
        var si = parseInt(target.getAttribute('data-si'), 10) || 0;
        res = E.upgradeStation(state, factoryId, lineIdx, si);
        if (res.ok) { toast(CLASSES[FACTORIES[factoryId].cls].station[si] + ' station is now tier ' + res.level + '.', 'good'); blip('buy'); commit(); }
        else { toast(res.reason || 'Cannot upgrade that station.', 'warn'); blip('warn'); }
        return;
      case 'chapter-buy':
        res = E.buyChapter(state, parseInt(target.getAttribute('data-n'), 10) || 0);
        if (res.ok) { toast('Chapter ' + res.chapter + ' is open: ' + CHAPTERS[res.chapter - 1].name + '.', 'gold'); blip('gold'); commit(); }
        else { toast(res.reason || 'Cannot open that chapter.', 'warn'); blip('warn'); commit(); }
        return;
      case 'museum-place':
        res = E.placeInMuseum(state, parseInt(target.getAttribute('data-idx'), 10) || 0);
        if (res.ok) { toast('Placed in the museum: ' + VEH[res.model].name + '.', 'good'); blip('gold'); commit(); }
        else { toast(res.reason || 'Cannot place it.', 'warn'); commit(); }
        return;
      case 'museum-sell':
        res = E.sellYardItem(state, parseInt(target.getAttribute('data-idx'), 10) || 0);
        if (res.ok) { toast('Sold ' + VEH[res.item.model].name + '. Cash +$' + fmtInt(res.revenue) + ' after materials.', 'good'); blip('cash'); commit(); }
        else { toast(res.reason || 'Cannot sell it.', 'warn'); commit(); }
        return;
      case 'buy-steel':
        res = E.buySteel(state);
        if (res.ok) { toast('+' + Math.round(res.added) + ' steel in the store.', 'good'); blip('buy'); commit(); }
        else { toast(res.reason || 'Cannot buy steel.', 'warn'); blip('warn'); }
        return;
      case 'buy-mill':
        res = E.upgradeSteelMill(state);
        if (res.ok) { toast('Steelworks level ' + state.steelMill + ' of ' + E.MAX_MILL + '. It makes ' + E.steelRate(state).toFixed(1) + ' steel/s.', 'good'); blip('buy'); commit(); }
        else { toast(res.reason || 'Cannot upgrade the mill.', 'warn'); blip('warn'); }
        return;
      case 'buy-power':
        res = E.buyPowerhouse(state, factoryId);
        if (res.ok) { toast(FACTORIES[factoryId].name + ' powerhouse is now level ' + E.powerhouseLevel(state, factoryId) + '. Power supply ' + E.powerSupply(state, factoryId) + '.', 'good'); blip('buy'); commit(); }
        else { toast(res.reason || 'Cannot upgrade the powerhouse.', 'warn'); blip('warn'); }
        return;
      case 'buy-rail':
        res = E.upgradeRailYard(state);
        if (res.ok) { toast('Rail yard level ' + state.railLevel + '. Steel store now holds ' + E.steelCap(state) + '.', 'good'); blip('buy'); commit(); }
        else { toast(res.reason || 'Cannot upgrade the rail yard.', 'warn'); blip('warn'); }
        return;
      case 'buy-train':
        res = E.buyTraining(state);
        if (res.ok) { toast('Crew training level ' + state.training + '. Sale prices +' + state.training + '%.', 'good'); blip('buy'); commit(); }
        else { toast(res.reason || 'Cannot train the crew.', 'warn'); blip('warn'); }
        return;
      case 'buy-workers':
        res = E.hireWorkers(state);
        if (res.ok) { toast('Four workers hired. Crew is now ' + state.workers + '.', 'good'); blip('buy'); commit(); }
        else { toast(res.reason || 'Cannot hire workers.', 'warn'); blip('warn'); }
        return;
      case 'toggle-autosell':
        res = E.setAutoSell(state, !state.autoSell);
        if (res.autoSell && state.yard.length) {
          var sa = E.sellAllYard(state, true);
          toast('Auto-sell is on. Sold ' + sa.n + ' parked vehicle' + (sa.n > 1 ? 's' : '') + '. Cash +$' + fmtInt(sa.revenue) + ' after materials.', 'good');
          blip('cash');
        } else {
          toast(res.autoSell ? 'Auto-sell is on.' : 'Auto-sell is off. Vehicles park in the sale yard.', '');
          blip('buy');
        }
        commit(); return;
      case 'sell-all-yard':
        res = E.sellAllYard(state);
        if (res.ok && res.n > 0) { toast('Sold ' + res.n + '. Cash +$' + fmtInt(res.revenue) + ' after materials.', 'good'); blip('cash'); }
        else toast('The sale yard is empty.', '');
        commit(); return;
      case 'yard-upgrade':
        res = E.upgradeYard(state);
        if (res.ok) { toast('Sale yard now holds ' + E.yardCap(state) + ' vehicles.', 'good'); blip('buy'); commit(); }
        else { toast(res.reason || 'Cannot enlarge the yard.', 'warn'); blip('warn'); }
        return;
      case 'yard-item':
        val = parseInt(target.getAttribute('data-idx'), 10) || 0;
        if (state.yard[val]) openSpec(state.yard[val].model, state.yard[val].tier || 1);
        return;
      case 'buy-slot':
        res = E.buyResearchSlot(state);
        if (res.ok) { toast('Research slot ' + state.researchSlots + ' is open.', 'good'); blip('buy'); commit(); }
        else { toast(res.reason || 'Cannot open a slot.', 'warn'); blip('warn'); }
        return;
      case 'offer-accept':
        res = E.acceptOffer(state, parseInt(target.getAttribute('data-cid'), 10));
        if (res.ok) { toast('Contract accepted. The clock is running.', 'good'); blip('buy'); commit(); }
        else { toast(res.reason || 'Cannot accept that contract.', 'warn'); blip('warn'); commit(); }
        return;
      case 'offer-decline':
        res = E.declineOffer(state, parseInt(target.getAttribute('data-cid'), 10));
        if (res.ok) toast('Offer passed.', '');
        commit(); return;
      case 'go-research':
        val = target.getAttribute('data-tree');
        if (val && TREE_BY_CLS[val]) researchTree = val;
        if (modal) { clearModal(); modalQueue = []; }
        setTab('research'); return;
      case 'rs-tree':
        val = target.getAttribute('data-tree');
        if (TREE_BY_CLS[val]) researchTree = val;
        commit(); return;
      case 'rs-start':
        res = E.startResearch(state, target.getAttribute('data-kind'), target.getAttribute('data-id'), parseInt(target.getAttribute('data-tier'), 10) || 0);
        if (res.ok) { toast('Research started: ' + res.item.label + '.', 'good'); blip('buy'); commit(); }
        else { toast(res.reason || 'Cannot start that research.', 'warn'); blip('warn'); commit(); }
        return;
      case 'nation':
        val = target.getAttribute('data-nation');
        if (NATION_ORDER.indexOf(val) >= 0) museumNation = val;
        commit(); return;
      case 'exhibit':
        val = target.getAttribute('data-id');
        openSpec(val, Math.max(1, Math.min(3, state.museum.built[val] || 0)));
        return;
      case 'spec-tier':
        if (modal && modal.kind === 'spec') { modal.data.tier = parseInt(target.getAttribute('data-tier'), 10) || 1; paintSpecModal(); }
        return;
      case 'shift-end':
        res = E.endShift(state);
        toast('Shift ' + res.no + ' filed. Shift ' + state.shiftNo + ' starts now.', 'gold');
        blip('gold'); commit(); return;
      case 'toggle-sound':
        settings.sound = !settings.sound; saveSettings();
        val = el('modal-root').querySelector('[data-act="toggle-sound"]');
        if (val) val.setAttribute('aria-pressed', settings.sound ? 'true' : 'false');
        if (settings.sound) blip('good');
        return;
      case 'toggle-motion':
        settings.motion = !settings.motion; saveSettings();
        val = el('modal-root').querySelector('[data-act="toggle-motion"]');
        if (val) val.setAttribute('aria-pressed', settings.motion ? 'true' : 'false');
        toast(settings.motion ? 'Motion is on.' : 'Motion is off. The floor holds still.', '');
        return;
      case 'export-copy': doExportCopy(); return;
      case 'export-download': doExportDownload(); return;
      case 'import-file':
        val = el('import-file'); if (val) val.click(); return;
      case 'import-apply':
        val = el('import-text'); importSave(val ? val.value : ''); return;
      case 'delete-save': openModal(confirmModalHtml('delete'), 'confirm'); return;
      case 'delete-confirm': deleteSaveNow(); return;
      case 'new-confirm':
        modalQueue = []; clearModal(); startNewGame(); return;
      case 'install-help': openModal(installModalHtml(), 'howto'); return;
      case 'check-update': doCheckUpdate(); return;
      case 'reload-update': doReloadUpdate(); return;
      default: return;
    }
  }

  function onClick(e) {
    var t = e.target;
    var actEl = t && t.closest ? t.closest('[data-act]') : null;
    if (!actEl) return;
    var act = actEl.getAttribute('data-act');
    if (act === 'close-modal') {
      if (actEl.classList.contains('modal-backdrop') && e.target === actEl) closeModal();
      return;
    }
    if (actEl.disabled) return;
    if (act !== 'reload-update') blip('click');
    try { handleAct(act, actEl, e); }
    catch (err) {
      if (root.console && root.console.error) root.console.error(err);
      toast('Something went wrong. Try that again.', 'warn');
    }
  }

  /* ============================ service worker & updates ============================ */
  function showUpdateBar() { var bar = el('update-bar'); if (bar) bar.hidden = false; }
  function registerSW() {
    if (!root.navigator || !('serviceWorker' in root.navigator)) return;
    try {
      root.navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
        swReg = reg;
        if (reg.waiting && root.navigator.serviceWorker.controller) showUpdateBar();
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && root.navigator.serviceWorker.controller) showUpdateBar();
          });
        });
        root.navigator.serviceWorker.addEventListener('controllerchange', function () {
          if (reloading) root.location.reload();
        });
        try { reg.update(); } catch (e) { /* ignore */ }
        setInterval(function () {
          if (reg && !document.hidden) { try { reg.update(); } catch (e2) { /* ignore */ } }
        }, 30 * 60 * 1000);
      }).catch(function () { /* the game still runs without a service worker */ });
    } catch (e3) { /* ignore */ }
  }
  function doReloadUpdate() {
    if (state) saveGame();
    reloading = true;
    try { if (swReg && swReg.waiting) swReg.waiting.postMessage({ type: 'SKIP_WAITING' }); } catch (e) { /* ignore */ }
    setTimeout(function () { root.location.reload(); }, 450);
  }
  function doCheckUpdate() {
    if (state) saveGame();
    if (!swReg) { toast('Updates are checked when the game opens.', ''); return; }
    toast('Checking for updates…', '');
    var p = null;
    try { p = swReg.update(); } catch (e) { p = null; }
    if (!p || typeof p.then !== 'function') { toast('Could not check for updates right now.', 'warn'); return; }
    p.then(function () {
      setTimeout(function () {
        var bar = el('update-bar');
        if (bar && !bar.hidden) toast('New build ready. Press Reload.', 'gold');
        else toast('You are on the newest build (' + VERSION + ').', 'good');
      }, 900);
    }).catch(function () { toast('Could not check for updates right now.', 'warn'); });
  }

  /* ============================ page events ============================ */
  function onVisibility() {
    if (document.hidden) {
      if (screen === 'game' && state) saveGame();
      return;
    }
    if (swReg) { try { swReg.update(); } catch (e) { /* ignore */ } }
    if (screen === 'title') { renderTitle(); return; }
    if (screen === 'game' && state) {
      var elapsed = (Date.now() - lastRealAt) / 1000;
      lastFrame = performance.now();
      lastRealAt = Date.now();
      if (elapsed > 0.75) applyAway(elapsed);
    }
  }
  function onFilePicked(e) {
    var t = e.target;
    if (!t || t.id !== 'import-file') return;
    var f = t.files && t.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () { importSave(String(reader.result || '')); };
    reader.onerror = function () { toast('Could not read that file.', 'warn'); };
    try { reader.readAsText(f); } catch (err) { toast('Could not read that file.', 'warn'); }
    t.value = '';
  }

  /* ============================ boot & QA ============================ */
  function boot() {
    loadSettings();
    el('screen-title').hidden = false;
    el('screen-game').hidden = true;
    renderTitle();

    document.addEventListener('click', onClick, false);
    document.addEventListener('pointerdown', function () { pointerHeld = true; lastPointerAt = performance.now(); }, true);
    document.addEventListener('pointerup', function () { pointerHeld = false; lastPointerAt = performance.now(); }, true);
    document.addEventListener('pointercancel', function () { pointerHeld = false; lastPointerAt = performance.now(); }, true);
    document.addEventListener('visibilitychange', onVisibility, false);
    document.addEventListener('change', onFilePicked, false);
    document.addEventListener('keydown', function (e) { if ((e.key === 'Escape' || e.key === 'Esc') && modal) closeModal(); }, false);
    root.addEventListener('pagehide', function () { if (screen === 'game' && state) saveGame(); });
    root.addEventListener('beforeunload', function () { if (screen === 'game' && state) saveGame(); });
    root.addEventListener('resize', function () { if (view) view.resize(); });
    setInterval(function () { if (screen === 'game' && state && !document.hidden) saveGame(); }, Math.max(2000, SIM.SAVE_EVERY * 1000));

    root.requestAnimationFrame(loop);
    registerSW();

    root.__ARSENAL_QA__ = {
      version: C.BUILD,
      getState: function () { return state; },
      getTab: function () { return tab; },
      getModalKind: function () { return modal ? modal.kind : null; },
      isGame: function () { return screen === 'game'; },
      startNew: function () { modalQueue = []; startNewGame(); return state; },
      continueGame: function () { modalQueue = []; onTitleStart(); return state; },
      closeModal: function () { closeModal(); },
      closeAllModals: function () { var guard = 0; while ((modal || modalQueue.length) && guard++ < 20) closeModal(); },
      setTab: function (t) { setTab(t); },
      setFactory: function (fid, idx) { factoryId = fid; lineIdx = idx || 0; tab = 'factory'; commit(); },
      save: function () { saveGame(); return storageGet(KEY); },
      load: function () { return loadFromStorage(); },
      exportText: function () { return state ? E.exportText(state) : ''; },
      importSave: function (text) { return importSave(text); },
      deleteSave: function () { deleteSaveNow(); },
      settings: function () { return JSON.parse(JSON.stringify(settings)); },
      simulateLive: function (totalSec, fps) {
        if (!state) return null;
        fps = fps || 60;
        var chunk = 1 / fps, n = Math.round(totalSec / chunk), before = E.shiftSummary(state);
        for (var i = 0; i < n; i++) { E.advance(state, chunk, { offline: false }); processNewLog(); }
        var after = E.shiftSummary(state);
        saveGame(); renderAll();
        return { before: before, after: after };
      },
      simulateOffline: function (seconds) {
        if (!state) return null;
        var before = E.shiftSummary(state);
        var r = E.advance(state, seconds, { offline: true });
        var after = E.shiftSummary(state);
        lastSeenLogT = state.simTime; needsRender = true;
        var report = E.awayReport(before, after, seconds);
        saveGame(); renderAll();
        return { steps: r.steps, simulated: r.simulated, capped: r.capped, before: before, after: after, report: report };
      },
      goAway: function (seconds) {
        if (!state) return null;
        var out = applyAway(seconds);
        renderAll();
        return out;
      },
      advanceChunks: function (chunks, offline) {
        if (!state) return null;
        var before = E.shiftSummary(state);
        for (var i = 0; i < chunks.length; i++) E.advance(state, chunks[i], { offline: !!offline });
        processNewLog();
        var after = E.shiftSummary(state);
        saveGame(); renderAll();
        return { before: before, after: after };
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof window !== 'undefined' ? window : globalThis);
