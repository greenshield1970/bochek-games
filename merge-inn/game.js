/* Merge Inn — game logic. Original code for Bochek Games. */
(function () {
  "use strict";

  const D = window.MergeInnData;
  const SAVE_KEY = "mergeInnSave_v1";
  const COLS = 7, ROWS = 9, N = COLS * ROWS;

  // Closed tile layout: open centre (6x7), cobwebs along the right edge and row 7, locked crates in the corner and last row.
  const COBWEB_COSTS = [25, 25, 30, 30, 35, 35, 40, 40, 45, 45, 50, 50, 60];
  const LOCKED_COSTS = [80, 90, 100, 110, 120, 130, 140, 150];
  const LOCKED_LEVEL = 3;
  const TILE_KIND = [];
  (function () {
    let web = 0, lock = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        let kind = "open", cost = 0;
        if (r >= 8 || (r === 7 && c === 6)) { kind = "locked"; cost = LOCKED_COSTS[lock++] || 150; }
        else if (c === 6 || r === 7) { kind = "cobweb"; cost = COBWEB_COSTS[web++] || 60; }
        TILE_KIND.push({ kind: kind, cost: cost });
      }
    }
  })();

  const $ = function (id) { return document.getElementById(id); };
  const boardEl = $("board");
  const rnd = function (n) { return Math.floor(Math.random() * n); };

  let S = null;
  let tiles = [];
  let selected = -1;
  let genTick = 0;
  let saveTimer = 0;
  let drag = null;
  let longTimer = 0;

  // ── Save / load ─────────────────────────────────────────────
  function freshTile(idx) {
    const t = TILE_KIND[idx];
    return { kind: t.kind, cost: t.cost, open: t.kind === "open" };
  }

  function defaultState() {
    const s = {
      v: 1, coins: 20, xp: 0, board: new Array(N).fill(null),
      tiles: [], orders: [null, null, null], gens: {}, rooms: {},
      howSeen: false, lastSeen: 0, totalOrders: 0
    };
    for (let i = 0; i < N; i++) s.tiles.push(freshTile(i));
    D.CHAIN_ORDER.forEach(function (id) {
      const ch = D.CHAINS[id];
      s.gens[id] = { owned: !!ch.startOwned, charges: ch.startOwned ? ch.maxCharges : 0, readyAt: 0 };
    });
    D.ROOMS.forEach(function (r) { s.rooms[r.id] = false; });
    return s;
  }

  function seedItems(s) {
    const open = [];
    for (let i = 0; i < N; i++) if (s.tiles[i].open) open.push(i);
    const starters = [["tea", 1], ["tea", 1], ["tea", 1], ["tea", 1], ["tea", 2], ["breakfast", 1], ["breakfast", 1]];
    starters.forEach(function (it) {
      if (!open.length) return;
      const at = open.splice(rnd(open.length), 1)[0];
      s.board[at] = { c: it[0], l: it[1] };
    });
  }

  function load() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { raw = null; }
    if (!raw || raw.v !== 1) {
      const s = defaultState();
      seedItems(s);
      s.lastSeen = Date.now();
      for (let i = 0; i < 3; i++) s.orders[i] = makeOrder(s, i);
      return s;
    }
    const s = defaultState();
    s.coins = Math.max(0, Math.floor(raw.coins) || 0);
    s.xp = Math.max(0, Math.floor(raw.xp) || 0);
    s.totalOrders = Math.max(0, Math.floor(raw.totalOrders) || 0);
    s.howSeen = !!raw.howSeen;
    s.lastSeen = Math.max(0, Math.floor(raw.lastSeen) || 0);
    if (Array.isArray(raw.tiles) && raw.tiles.length === N) {
      for (let i = 0; i < N; i++) {
        const t = raw.tiles[i] || {};
        s.tiles[i] = { kind: TILE_KIND[i].kind, cost: TILE_KIND[i].cost, open: !!t.open || TILE_KIND[i].kind === "open" };
      }
    }
    if (Array.isArray(raw.board) && raw.board.length === N) {
      for (let i = 0; i < N; i++) {
        const it = raw.board[i];
        if (it && D.CHAINS[it.c] && it.l >= 1 && it.l <= 5) s.board[i] = { c: it.c, l: Math.floor(it.l) };
      }
    }
    D.CHAIN_ORDER.forEach(function (id) {
      const ch = D.CHAINS[id], g = raw.gens && raw.gens[id];
      if (g) {
        s.gens[id] = {
          owned: !!g.owned,
          charges: Math.max(0, Math.min(ch.maxCharges + 2, Math.floor(g.charges) || 0)),
          readyAt: Math.max(0, Math.floor(g.readyAt) || 0)
        };
      }
    });
    D.ROOMS.forEach(function (r) { s.rooms[r.id] = !!(raw.rooms && raw.rooms[r.id]); });
    if (Array.isArray(raw.orders)) {
      for (let i = 0; i < 3; i++) {
        const o = raw.orders[i];
        if (o && Array.isArray(o.want) && o.want.length) {
          s.orders[i] = {
            who: Math.floor(o.who) || 0, want: o.want.filter(function (w) { return D.CHAINS[w.c] && w.l >= 1 && w.l <= 5; }),
            coins: Math.max(1, Math.floor(o.coins) || 5), xp: Math.max(1, Math.floor(o.xp) || 3)
          };
          if (!s.orders[i].want.length) s.orders[i] = null;
        }
      }
    }
    return s;
  }

  function level() { return D.levelFromXp(S.xp).level; }
  function saveNow() {
    if (!S) return;
    S.lastSeen = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* private mode */ }
  }
  function save() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveTimer = 0; saveNow(); }, 120);
  }

  // ── Bonuses ─────────────────────────────────────────────────
  function maxCharges(id) {
    let m = D.CHAINS[id].maxCharges;
    if (S.rooms.porch) m += 1;
    if (S.rooms.guest) m += 1;
    return m;
  }
  function rechargeMs(id) {
    return Math.round(D.CHAINS[id].rechargeMs * (S.rooms.lounge ? 0.85 : 1));
  }
  function coinMult() {
    return 1 + (S.rooms.nook ? 0.10 : 0) + (S.rooms.garden ? 0.15 : 0);
  }
  function ownedChains() {
    return D.CHAIN_ORDER.filter(function (id) { return S.gens[id].owned; });
  }

  // ── Orders ──────────────────────────────────────────────────
  function makeOrder(s, slot) {
    const lvl = D.levelFromXp(s.xp).level;
    const owned = D.CHAIN_ORDER.filter(function (id) { return s.gens[id].owned; });
    const usedWho = s.orders.map(function (o, i) { return i !== slot && o ? o.who : -1; });
    const freeWho = [];
    for (let i = 0; i < D.CUSTOMERS.length; i++) if (usedWho.indexOf(i) === -1) freeWho.push(i);
    const who = freeWho.length ? freeWho[rnd(freeWho.length)] : rnd(D.CUSTOMERS.length);
    const maxL = lvl >= 6 ? 5 : lvl >= 4 ? 4 : lvl >= 2 ? 3 : 2;
    const weights = [40, 34, 20, 10, 5];
    function pickItem() {
      const chain = owned[rnd(owned.length)];
      let total = 0, i;
      for (i = 0; i < maxL; i++) total += weights[i];
      let roll = rnd(total), lv = 1;
      for (i = 0; i < maxL; i++) { roll -= weights[i]; if (roll < 0) { lv = i + 1; break; } }
      return { c: chain, l: lv };
    }
    let count = 1;
    if (lvl >= 1 && Math.random() < (0.25 + Math.min(0.2, lvl * 0.03))) count += 1;
    if (lvl >= 3 && Math.random() < 0.4) count += 1;
    count = Math.min(3, count);
    const want = [];
    for (let i = 0; i < count; i++) want.push(pickItem());
    let val = 0;
    want.forEach(function (w) { val += D.itemValue(w.c, w.l); });
    const mult = 1 + (s.rooms.nook ? 0.10 : 0) + (s.rooms.garden ? 0.15 : 0);
    return { who: who, want: want, coins: Math.round((val * 3 + 5) * mult), xp: Math.round(val * 1.5 + 5) };
  }

  function countOnBoard(chain, lv) {
    let n = 0;
    for (let i = 0; i < N; i++) {
      const it = S.board[i];
      if (it && it.c === chain && it.l === lv) n += 1;
    }
    return n;
  }
  function canServe(order) {
    if (!order) return false;
    const need = {};
    order.want.forEach(function (w) { const k = w.c + ":" + w.l; need[k] = (need[k] || 0) + 1; });
    for (const k in need) {
      const p = k.split(":");
      if (countOnBoard(p[0], +p[1]) < need[k]) return false;
    }
    return true;
  }

  function serveOrder(slot, silent) {
    const order = S.orders[slot];
    if (!order) return false;
    if (!canServe(order)) {
      if (!silent) {
        const need = {};
        let missing = null;
        order.want.forEach(function (w) {
          const k = w.c + ":" + w.l;
          need[k] = (need[k] || 0) + 1;
          if (!missing && countOnBoard(w.c, w.l) < need[k]) missing = w;
        });
        const name = missing ? D.itemName(missing.c, missing.l) : "items";
        toast("Still need: " + name + ".");
        flashTip("Still need: " + name + ".");
      }
      return false;
    }
    order.want.forEach(function (w) {
      for (let i = 0; i < N; i++) {
        const it = S.board[i];
        if (it && it.c === w.c && it.l === w.l) { S.board[i] = null; break; }
      }
    });
    const before = level();
    S.coins += order.coins;
    S.xp += order.xp;
    S.totalOrders += 1;
    const after = level();
    const card = document.querySelector('.cust[data-slot="' + slot + '"]');
    if (card) {
      const r = card.getBoundingClientRect();
      floatAt(r.left + r.width / 2, r.top + 10, "+" + order.coins + " coins", "float--coins");
      burst(r.left + r.width / 2, r.top + r.height / 2, 8, "#f2c14e");
      floatAt(r.left + r.width / 2, r.top + 26, "+" + order.xp + " XP", "float--good");
    }
    S.orders[slot] = null;
    if (after > before) levelUpToast(before, after);
    renderAll();
    save();
    if (!silent) {
      setTimeout(function () {
        if (S && S.orders[slot] === null) {
          S.orders[slot] = makeOrder(S, slot);
          renderCustomers(true);
          save();
        }
      }, 650);
    }
    return true;
  }

  function levelUpToast(before, after) {
    for (let l = before + 1; l <= after; l++) {
      let extra = "";
      if (l === 2) extra = " Linen Basket generator unlocked.";
      if (l === 3) extra = " Garden Crate unlocked. Locked crates can open.";
      if (l === 4) extra = " Garden Terrace can be repaired.";
      toast("Inn level " + l + "!" + extra);
      floatAt(window.innerWidth / 2, 96, "Inn level " + l + "!", "float--coins");
    }
  }

  // ── Board helpers ───────────────────────────────────────────
  function canMerge(a, b) {
    if (a < 0 || b < 0 || a === b) return false;
    const A = S.board[a], B = S.board[b];
    return !!(A && B && A.c === B.c && A.l === B.l && A.l < 5);
  }

  function mergeTiles(from, to) {
    const A = S.board[from], B = S.board[to];
    if (!A || !B) return false;
    if (A.c !== B.c || A.l !== B.l) return false;
    if (A.l >= 5) {
      flashTip("This is the top of the " + D.CHAINS[A.c].name + " chain.");
      badTile(to);
      return false;
    }
    const next = { c: A.c, l: A.l + 1 };
    S.board[from] = null;
    S.board[to] = next;
    selected = -1;
    renderBoard();
    const el = tiles[to];
    if (el) {
      el.classList.remove("is-merge");
      void el.offsetWidth;
      el.classList.add("is-merge");
      const r = el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 7, "#f2c14e");
      if (next.l >= 3) floatAt(r.left + r.width / 2, r.top, D.itemName(next.c, next.l), "float--good");
    }
    flashTip("Merged into " + D.itemName(next.c, next.l) + "!");
    renderCustomers();
    renderHud();
    save();
    return true;
  }

  function moveItem(from, to) {
    if (from === to || !S.board[from] || S.board[to]) return false;
    S.board[to] = S.board[from];
    S.board[from] = null;
    selected = -1;
    renderBoard();
    const el = tiles[to];
    if (el) { el.classList.remove("is-pop"); void el.offsetWidth; el.classList.add("is-pop"); }
    flashTip(D.itemName(S.board[to].c, S.board[to].l) + " moved.");
    save();
    return true;
  }

  function swapItems(a, b) {
    if (a === b || !S.board[a] || !S.board[b]) return false;
    const t = S.board[a];
    S.board[a] = S.board[b];
    S.board[b] = t;
    selected = -1;
    renderBoard();
    [a, b].forEach(function (i) {
      const el = tiles[i];
      if (el) { el.classList.remove("is-pop"); void el.offsetWidth; el.classList.add("is-pop"); }
    });
    save();
    return true;
  }

  function openTile(idx) {
    const t = S.tiles[idx];
    if (!t || t.open) return false;
    if (t.kind === "locked" && level() < LOCKED_LEVEL) {
      toast("Reach inn level " + LOCKED_LEVEL + " to open locked crates.");
      flashTip("Locked until inn level " + LOCKED_LEVEL + ".");
      return false;
    }
    if (S.coins < t.cost) {
      toast("Need " + (t.cost - S.coins) + " more coins.");
      flashTip("This tile costs " + t.cost + " coins.");
      badTile(idx);
      return false;
    }
    S.coins -= t.cost;
    t.open = true;
    selected = -1;
    renderAll();
    const el = tiles[idx];
    if (el) {
      el.classList.remove("is-pop"); void el.offsetWidth; el.classList.add("is-pop");
      const r = el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 8, "#f2c14e");
      floatAt(r.left + r.width / 2, r.top, "-" + t.cost, "float--bad");
    }
    flashTip("New tile opened!");
    save();
    return true;
  }

  function placeItem(chain, lv) {
    const free = [];
    for (let i = 0; i < N; i++) if (S.tiles[i].open && !S.board[i]) free.push(i);
    if (!free.length) return -1;
    const at = free[rnd(free.length)];
    S.board[at] = { c: chain, l: lv };
    return at;
  }

  // ── Generators ──────────────────────────────────────────────
  function buyGenerator(id) {
    const ch = D.CHAINS[id], g = S.gens[id];
    if (g.owned) return false;
    if (level() < ch.levelReq) {
      toast(ch.genName + " unlocks at inn level " + ch.levelReq + ".");
      flashTip(ch.genName + " unlocks at inn level " + ch.levelReq + ".");
      return false;
    }
    if (S.coins < ch.cost) {
      toast("Need " + (ch.cost - S.coins) + " more coins for the " + ch.genName + ".");
      flashTip(ch.genName + " costs " + ch.cost + " coins.");
      return false;
    }
    S.coins -= ch.cost;
    g.owned = true;
    g.charges = maxCharges(id);
    g.readyAt = 0;
    renderAll();
    const btn = document.querySelector('.gen[data-chain="' + id + '"]');
    if (btn) {
      const r = btn.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 9, "#f2c14e");
    }
    toast(ch.genName + " bought! Tap it to place a " + D.itemName(id, 1) + ".");
    flashTip(ch.genName + " is ready under the floor.");
    save();
    return true;
  }

  function useGenerator(id) {
    const ch = D.CHAINS[id], g = S.gens[id];
    if (!g.owned) { buyGenerator(id); return false; }
    if (g.charges <= 0) {
      const left = Math.max(0, Math.ceil((g.readyAt - Date.now()) / 1000));
      toast("Recharging. Next charge in " + left + " s.");
      flashTip(ch.genName + " is recharging.");
      return false;
    }
    const at = placeItem(id, 1);
    if (at < 0) {
      toast("No free tile. Merge items or serve an order first.");
      flashTip("The floor is full.");
      return false;
    }
    g.charges -= 1;
    if (g.charges < maxCharges(id) && !g.readyAt) g.readyAt = Date.now() + rechargeMs(id);
    if (g.charges === 0 && !g.readyAt) g.readyAt = Date.now() + rechargeMs(id);
    selected = -1;
    renderBoard();
    renderGens();
    const btn = document.querySelector('.gen[data-chain="' + id + '"]');
    if (btn) { btn.classList.remove("is-flying"); void btn.offsetWidth; btn.classList.add("is-flying"); }
    const el = tiles[at];
    if (el) { el.classList.remove("is-pop"); void el.offsetWidth; el.classList.add("is-pop"); }
    flashTip("A " + D.itemName(id, 1) + " arrived on the floor.");
    renderCustomers();
    save();
    return true;
  }

  function tickGenerators() {
    const now = Date.now();
    let changed = false;
    D.CHAIN_ORDER.forEach(function (id) {
      const g = S.gens[id];
      if (!g.owned) return;
      const max = maxCharges(id);
      if (g.charges >= max) { g.charges = max; if (g.readyAt) { g.readyAt = 0; changed = true; } return; }
      if (!g.readyAt) { g.readyAt = now + rechargeMs(id); changed = true; }
      while (g.charges < max && now >= g.readyAt) {
        g.charges += 1;
        g.readyAt = g.charges < max ? g.readyAt + rechargeMs(id) : 0;
        changed = true;
      }
    });
    if (changed) { renderGens(); save(); }
    else renderGenTimers();
  }

  // ── Rooms ───────────────────────────────────────────────────
  function repairRoom(id) {
    const room = D.ROOMS.find(function (r) { return r.id === id; });
    if (!room || S.rooms[id]) return false;
    if (level() < room.levelReq) {
      toast(room.name + " unlocks at inn level " + room.levelReq + ".");
      return false;
    }
    if (S.coins < room.cost) {
      toast("Need " + (room.cost - S.coins) + " more coins for the " + room.name + ".");
      return false;
    }
    S.coins -= room.cost;
    S.rooms[id] = true;
    // Room bonuses apply at once.
    D.CHAIN_ORDER.forEach(function (cid) {
      const g = S.gens[cid];
      if (g.owned) g.charges = Math.min(maxCharges(cid), g.charges + 1);
    });
    renderAll();
    renderRooms();
    renderScene();
    toast(room.name + " repaired! " + room.bonus);
    save();
    return true;
  }

  // ── Offline gift ────────────────────────────────────────────
  function applyOffline(s, now) {
    const away = now - (s.lastSeen || 0);
    if (!s.lastSeen || away < 60000) return null;
    const mins = away / 60000;
    const lvl = D.levelFromXp(s.xp).level;
    const coins = Math.max(5, Math.floor(mins * 0.6 * (1 + 0.3 * (lvl - 1))));
    s.coins += coins;
    D.CHAIN_ORDER.forEach(function (id) {
      const g = s.gens[id];
      if (g.owned) { g.charges = maxChargesFor(s, id); g.readyAt = 0; }
    });
    return { away: away, coins: coins };
  }
  function maxChargesFor(s, id) {
    let m = D.CHAINS[id].maxCharges;
    if (s.rooms.porch) m += 1;
    if (s.rooms.guest) m += 1;
    return m;
  }
  function awayText(ms) {
    const mins = Math.floor(ms / 60000);
    if (mins < 60) return mins + (mins === 1 ? " minute" : " minutes");
    const h = Math.floor(mins / 60), m = mins % 60;
    return h + (h === 1 ? " hour" : " hours") + (m ? " " + m + " min" : "");
  }

  // ── Rendering ───────────────────────────────────────────────
  function itemHTML(it) {
    return '<span class="tile__art">' + D.itemArt(it.c, it.l) + "</span>";
  }

  function buildBoard() {
    boardEl.innerHTML = "";
    tiles = [];
    for (let i = 0; i < N; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tile";
      b.dataset.idx = String(i);
      b.addEventListener("pointerdown", onPointerDown);
      b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
      boardEl.appendChild(b);
      tiles.push(b);
    }
    renderBoard();
  }

  function renderBoard() {
    for (let i = 0; i < N; i++) {
      const el = tiles[i], t = S.tiles[i], it = S.board[i];
      if (!el) continue;
      el.className = "tile";
      el.removeAttribute("aria-label");
      if (!t.open) {
        el.classList.add("tile--closed", t.kind === "locked" ? "tile--locked" : "tile--cobweb");
        const short = S.coins < t.cost ? " is-short" : "";
        const icon = t.kind === "locked" ? "ic-lock" : "ic-web";
        const blocked = t.kind === "locked" && level() < LOCKED_LEVEL;
        el.innerHTML = '<span class="tile__close"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#' + icon + '"></use></svg>' +
          (blocked ? '<span class="tile__cost">Lv ' + LOCKED_LEVEL + "</span>" : '<span class="tile__cost' + short + '"><i></i>' + t.cost + "</span>") + "</span>";
        el.setAttribute("aria-label", (t.kind === "locked" ? "Locked crate" : "Cobwebbed tile") + ", " + t.cost + " coins");
      } else if (it) {
        el.classList.add("has-item");
        el.innerHTML = itemHTML(it);
        el.setAttribute("aria-label", D.itemName(it.c, it.l));
        if (i === selected) el.classList.add("is-sel");
      } else {
        el.setAttribute("aria-label", "Empty tile");
      }
    }
  }

  function faceSVG(c, small) {
    return '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">' +
      '<circle cx="16" cy="16" r="16" fill="#f3e4c8"/>' +
      '<circle cx="16" cy="18.5" r="9" fill="' + c.skin + '" stroke="#172b45" stroke-width="1.6"/>' +
      '<path d="M7 15.5a9 9 0 0 1 18 0" fill="' + c.hair + '" stroke="#172b45" stroke-width="1.5"/>' +
      '<rect x="5.6" y="13" width="20.8" height="3.6" rx="1.8" fill="' + c.hat + '" stroke="#172b45" stroke-width="1.4"/>' +
      '<circle cx="12.6" cy="19.4" r="1.25" fill="#172b45"/><circle cx="19.4" cy="19.4" r="1.25" fill="#172b45"/>' +
      '<path d="M13 23q3 2.3 6 0" fill="none" stroke="#172b45" stroke-width="1.5" stroke-linecap="round"/>' +
      "</svg>";
  }

  function renderCustomers(entering) {
    const box = $("customers");
    for (let slot = 0; slot < 3; slot++) {
      let card = box.querySelector('.cust[data-slot="' + slot + '"]');
      if (!card) {
        card = document.createElement("button");
        card.type = "button";
        card.className = "cust";
        card.dataset.slot = String(slot);
        card.addEventListener("click", function () {
          const s = +card.dataset.slot;
          if (S.orders[s]) serveOrder(s);
        });
        box.appendChild(card);
      }
      const order = S.orders[slot];
      card.className = "cust";
      if (!order) {
        card.classList.add("is-empty");
        card.innerHTML = "Next guest<br>is on the way…";
        card.disabled = true;
        continue;
      }
      card.disabled = false;
      const c = D.CUSTOMERS[order.who] || D.CUSTOMERS[0];
      const ready = canServe(order);
      if (ready) card.classList.add("is-ready");
      if (entering) card.classList.add("is-enter");
      let bubble = "";
      order.want.forEach(function (w) {
        const need = order.want.filter(function (x) { return x.c === w.c && x.l === w.l; }).length;
        const have = countOnBoard(w.c, w.l);
        const usedBefore = order.want.slice(0, order.want.indexOf(w)).filter(function (x) { return x.c === w.c && x.l === w.l; }).length;
        const ok = have > usedBefore;
        bubble += '<span title="' + D.itemName(w.c, w.l) + '"' + (ok ? "" : ' class="is-missing"') + ">" + D.itemArt(w.c, w.l) + "</span>";
      });
      card.innerHTML =
        '<span class="cust__top"><span class="cust__face">' + faceSVG(c) + '</span><span class="cust__name">' + c.name + "</span></span>" +
        '<span class="cust__bubble">' + bubble + "</span>" +
        '<span class="cust__reward"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-coin"></use></svg>' + order.coins + ' <span class="xp">+' + order.xp + " XP</span></span>";
      card.setAttribute("aria-label", "Order from " + c.name + ": " + order.want.map(function (w) { return D.itemName(w.c, w.l); }).join(", ") + ". " + order.coins + " coins and " + order.xp + " XP.");
    }
  }

  function renderHud() {
    const info = D.levelFromXp(S.xp);
    $("coins").textContent = String(S.coins);
    $("level").textContent = String(info.level);
    $("xp-text").textContent = info.into + " / " + info.need + " XP";
    $("xpfill").style.width = Math.round((info.into / info.need) * 100) + "%";
    const bar = $("xpbar");
    bar.setAttribute("aria-valuemax", String(info.need));
    bar.setAttribute("aria-valuenow", String(info.into));
  }

  function renderGens() {
    const box = $("gens");
    const lvl = level();
    D.CHAIN_ORDER.forEach(function (id) {
      const ch = D.CHAINS[id], g = S.gens[id];
      let btn = box.querySelector('.gen[data-chain="' + id + '"]');
      if (!btn) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "gen";
        btn.dataset.chain = id;
        btn.addEventListener("click", function () { useGenerator(id); });
        box.appendChild(btn);
      }
      const max = maxCharges(id);
      let cls = "gen", state = "", art = D.itemArt(id, 2);
      if (!g.owned) {
        cls += " is-unowned";
        if (lvl < ch.levelReq) {
          cls += " is-locked";
          art = '<svg viewBox="0 0 24 24" aria-hidden="true" style="color:#172b45"><use href="#ic-lock"></use></svg>';
          state = '<span class="gen__state">Inn Lv ' + ch.levelReq + "</span>";
        } else {
          const short = S.coins < ch.cost ? " is-short" : "";
          state = '<span class="gen__state"><span class="gen__cost' + short + '"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-coin"></use></svg>' + ch.cost + "</span></span>";
        }
      } else {
        if (g.charges <= 0) cls += " is-empty";
        let pips = "";
        for (let i = 0; i < max; i++) pips += '<i' + (i < g.charges ? ' class="is-on"' : "") + "></i>";
        const secs = Math.max(0, Math.ceil(((g.readyAt || 0) - Date.now()) / 1000));
        const timer = g.charges >= max ? "" : '<span class="gen__state" data-timer="' + id + '">' + (g.readyAt ? secs + "s" : "…") + "</span>";
        cls += "";
        btn.innerHTML =
          '<span class="gen__art">' + art + "</span>" +
          '<span class="gen__name">' + ch.genName + "</span>" +
          '<span class="gen__pips">' + pips + "</span>" + timer;
        btn.className = cls;
        btn.setAttribute("aria-label", ch.genName + ", " + g.charges + " of " + max + " charges");
        return;
      }
      btn.innerHTML =
        '<span class="gen__art">' + art + "</span>" +
        '<span class="gen__name">' + ch.genName + "</span>" + state;
      btn.className = cls;
      btn.setAttribute("aria-label", ch.genName + (lvl < ch.levelReq ? ", unlocks at inn level " + ch.levelReq : ", costs " + ch.cost + " coins"));
    });
    renderGenTimers();
  }

  function renderGenTimers() {
    const now = Date.now();
    D.CHAIN_ORDER.forEach(function (id) {
      const g = S.gens[id];
      if (!g.owned || g.charges >= maxCharges(id)) return;
      const el = document.querySelector('[data-timer="' + id + '"]');
      if (el) el.textContent = g.readyAt ? Math.max(0, Math.ceil((g.readyAt - now) / 1000)) + "s" : "…";
    });
  }

  function renderRooms() {
    const box = $("rooms");
    box.innerHTML = "";
    const lvl = level();
    D.ROOMS.forEach(function (r) {
      const row = document.createElement("div");
      const done = !!S.rooms[r.id];
      row.className = "room" + (done ? " is-done" : "");
      let action;
      if (done) {
        action = '<span class="room__done">Repaired ✓</span>';
      } else {
        const lockedLv = lvl < r.levelReq;
        const short = S.coins < r.cost;
        action = '<button class="btn btn--primary btn--small" type="button" data-room-btn="' + r.id + '"' + (lockedLv ? " disabled" : "") + ">" +
          (lockedLv ? "Inn Lv " + r.levelReq : "Repair · " + r.cost) + "</button>";
        if (!lockedLv && short) action = action.replace('class="btn btn--primary btn--small"', 'class="btn btn--ghost btn--small"');
      }
      row.innerHTML =
        '<div class="room__body"><p class="room__name">' + r.name + '</p><p class="room__bonus">' + r.blurb + " " + r.bonus + "</p></div>" + action;
      box.appendChild(row);
    });
    box.querySelectorAll("[data-room-btn]").forEach(function (b) {
      b.addEventListener("click", function () { repairRoom(b.dataset.roomBtn); });
    });
  }

  function renderScene() {
    let count = 0;
    document.querySelectorAll("#scene [data-room]").forEach(function (g) {
      const on = !!S.rooms[g.dataset.room];
      g.classList.toggle("is-on", on);
      if (on) count += 1;
    });
    const note = $("scene-note");
    if (note) note.textContent = count === 0 ? "Repair rooms to bring the inn to life." : count === D.ROOMS.length ? "The inn is full of life. Every room is repaired!" : count + " of " + D.ROOMS.length + " rooms repaired.";
  }

  function renderAll() {
    renderHud();
    renderCustomers();
    renderBoard();
    renderGens();
  }

  // ── Small visual helpers ────────────────────────────────────
  let tipTimer = 0;
  const DEFAULT_TIP = "Drag two matching items together to merge them. Tap an item to hear its name.";
  function flashTip(text) {
    const el = $("tip");
    if (!el) return;
    el.textContent = text;
    if (tipTimer) clearTimeout(tipTimer);
    tipTimer = setTimeout(function () { el.textContent = DEFAULT_TIP; }, 3200);
  }

  function floatAt(x, y, text, cls) {
    const d = document.createElement("div");
    d.className = "float " + (cls || "");
    d.textContent = text;
    d.style.left = x + "px";
    d.style.top = y + "px";
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 1000);
  }

  function burst(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const s = document.createElement("div");
      s.className = "spark";
      const ang = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      const dist = 26 + Math.random() * 22;
      s.style.left = x + "px";
      s.style.top = y + "px";
      s.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      s.style.setProperty("--dy", Math.sin(ang) * dist + "px");
      if (color) s.style.background = color;
      document.body.appendChild(s);
      setTimeout(function () { s.remove(); }, 600);
    }
  }

  function badTile(idx) {
    const el = tiles[idx];
    if (!el) return;
    el.classList.remove("is-bad"); void el.offsetWidth; el.classList.add("is-bad");
  }

  function toast(text) {
    const box = $("toasts");
    if (!box) return;
    const d = document.createElement("div");
    d.className = "toast";
    d.textContent = text;
    box.appendChild(d);
    while (box.children.length > 2) box.firstChild.remove();
    setTimeout(function () { d.remove(); }, 2600);
  }

  // ── Input: tap, drag, long press ────────────────────────────
  function showItemName(idx) {
    const it = S.board[idx];
    if (!it) return;
    const name = D.itemName(it.c, it.l);
    const top = it.l === 5 ? "Top of the " + D.CHAINS[it.c].name + " chain." : "Merge two " + name + " to make " + D.itemName(it.c, it.l + 1) + ".";
    flashTip(name + " — " + top);
    const el = tiles[idx];
    if (el) {
      const r = el.getBoundingClientRect();
      floatAt(r.left + r.width / 2, r.top, name, "");
    }
  }

  function tileFromPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return -1;
    const t = el.closest ? el.closest(".tile") : null;
    return t ? +t.dataset.idx : -1;
  }

  function handleTap(idx) {
    if (idx < 0) return;
    const t = S.tiles[idx], it = S.board[idx];
    if (!t.open) { openTile(idx); return; }
    if (!it) {
      if (selected >= 0 && S.board[selected]) { moveItem(selected, idx); }
      else { selected = -1; renderBoard(); }
      return;
    }
    if (selected === idx) {
      selected = -1;
      renderBoard();
      showItemName(idx);
      return;
    }
    if (selected >= 0 && S.board[selected]) {
      const A = S.board[selected], B = it;
      if (A.c === B.c && A.l === B.l) { mergeTiles(selected, idx); return; }
      if (A.c === B.c && A.l !== B.l) {
        flashTip("These are different. Pick the same item to merge.");
        selected = idx;
        renderBoard();
        showItemName(idx);
        return;
      }
      selected = idx;
      renderBoard();
      showItemName(idx);
      return;
    }
    selected = idx;
    renderBoard();
    showItemName(idx);
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    const btn = e.currentTarget;
    const idx = +btn.dataset.idx;
    if (!S.tiles[idx] || !S.tiles[idx].open || !S.board[idx]) return; // taps on empty/closed tiles use click
    if (drag) return;
    const it = S.board[idx];
    drag = {
      idx: idx, x: e.clientX, y: e.clientY, moved: false, ghost: null, lx: e.clientX, ly: e.clientY, longFired: false
    };
    if (longTimer) clearTimeout(longTimer);
    longTimer = setTimeout(function () {
      if (drag && !drag.moved) {
        drag.longFired = true;
        showItemName(idx);
        flashTip(D.itemName(it.c, it.l) + " is selected. Tap a matching " + D.itemName(it.c, it.l) + " to merge.");
      }
    }, 450);
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
  }

  function onPointerMove(e) {
    if (!drag) return;
    drag.lx = e.clientX; drag.ly = e.clientY;
    if (!drag.moved) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (dx * dx + dy * dy < 49) return;
      drag.moved = true;
      if (longTimer) { clearTimeout(longTimer); longTimer = 0; }
      const it = S.board[drag.idx];
      if (!it) { endDrag(); return; }
      const g = document.createElement("div");
      g.className = "drag-ghost";
      g.innerHTML = D.itemArt(it.c, it.l);
      g.style.left = e.clientX + "px";
      g.style.top = e.clientY + "px";
      document.body.appendChild(g);
      drag.ghost = g;
      tiles[drag.idx].classList.add("tile--ghost");
      flashTip(D.itemName(it.c, it.l) + " — drop on the same item to merge.");
      e.preventDefault();
    }
    if (drag.moved && drag.ghost) {
      e.preventDefault();
      drag.ghost.style.left = e.clientX + "px";
      drag.ghost.style.top = e.clientY + "px";
      const over = tileFromPoint(e.clientX, e.clientY);
      tiles.forEach(function (t, i) { t.classList.toggle("is-drop", i === over && i !== drag.idx); });
    }
  }

  function endDrag() {
    if (longTimer) { clearTimeout(longTimer); longTimer = 0; }
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerCancel);
    if (drag) {
      if (drag.ghost) drag.ghost.remove();
      if (drag.idx >= 0 && tiles[drag.idx]) tiles[drag.idx].classList.remove("tile--ghost");
      tiles.forEach(function (t) { t.classList.remove("is-drop"); });
    }
    drag = null;
  }

  function onPointerUp(e) {
    if (!drag) return;
    const d = drag;
    if (!d.moved) {
      const fired = d.longFired;
      endDrag();
      if (fired) { selected = d.idx; renderBoard(); return; }
      handleTap(d.idx);
      return;
    }
    const target = tileFromPoint(e.clientX, e.clientY);
    endDrag();
    if (target < 0 || target === d.idx) return;
    const t = S.tiles[target];
    if (!t.open) return;
    const A = S.board[d.idx], B = S.board[target];
    if (B) {
      if (A.c === B.c && A.l === B.l) mergeTiles(d.idx, target);
      else if (A.c === B.c) { flashTip("These are different. Merge two of the same item."); badTile(target); }
      else swapItems(d.idx, target);
    } else {
      moveItem(d.idx, target);
    }
  }

  function onPointerCancel() {
    if (!drag) return;
    if (!drag.moved && drag.longFired) { const i = drag.idx; endDrag(); selected = i; renderBoard(); return; }
    endDrag();
  }

  // Closed tiles and empty tiles use normal clicks.
  function onBoardClick(e) {
    const btn = e.target.closest ? e.target.closest(".tile") : null;
    if (!btn || drag) return;
    const idx = +btn.dataset.idx;
    if (!S.tiles[idx].open) { openTile(idx); return; }
    if (!S.board[idx]) handleTap(idx);
  }

  // ── Modals ──────────────────────────────────────────────────
  function openOverlay(id) {
    const ov = $(id);
    if (!ov) return;
    ov.hidden = false;
    requestAnimationFrame(function () { ov.classList.add("is-open"); });
  }
  function closeOverlay(id) {
    const ov = $(id);
    if (!ov) return;
    ov.classList.remove("is-open");
    setTimeout(function () { ov.hidden = true; }, 170);
  }

  function openHelp() {
    openOverlay("help-modal");
    if (!S.howSeen) { S.howSeen = true; save(); }
  }
  function openInn() {
    renderRooms();
    renderScene();
    openOverlay("inn-modal");
  }

  function showBackModal(gift) {
    $("back-text").textContent = "You were away for " + awayText(gift.away) + ". The guests left a thank-you gift.";
    $("back-coins").textContent = String(gift.coins);
    const refilled = D.CHAIN_ORDER.filter(function (id) { return S.gens[id].owned; }).length;
    $("back-note").textContent = refilled === 1 ? "Your generator is full again." : refilled > 1 ? "All " + refilled + " generators are full again." : "";
    openOverlay("back-modal");
  }

  // ── Start ───────────────────────────────────────────────────
  function init() {
    const now = Date.now();
    S = load();
    const gift = applyOffline(S, now);

    buildBoard();
    renderAll();
    saveNow();

    boardEl.addEventListener("click", onBoardClick);

    $("help-btn").addEventListener("click", openHelp);
    $("help-close").addEventListener("click", function () { closeOverlay("help-modal"); });
    $("help-done").addEventListener("click", function () { closeOverlay("help-modal"); });
    $("inn-btn").addEventListener("click", openInn);
    $("inn-close").addEventListener("click", function () { closeOverlay("inn-modal"); });
    $("back-ok").addEventListener("click", function () { closeOverlay("back-modal"); });
    ["help-modal", "inn-modal"].forEach(function (id) {
      $(id).addEventListener("click", function (e) { if (e.target === $(id)) closeOverlay(id); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { closeOverlay("help-modal"); closeOverlay("inn-modal"); closeOverlay("back-modal"); }
    });

    if (!S.howSeen) setTimeout(openHelp, 250);
    else if (gift) setTimeout(function () { showBackModal(gift); }, 250);

    if (genTick) clearInterval(genTick);
    genTick = setInterval(tickGenerators, 500);

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { saveNow(); }
      else { tickGenerators(); }
    });
    window.addEventListener("pagehide", saveNow);
    window.addEventListener("beforeunload", saveNow);
  }

  // Small test and debug hook.
  window.MergeInn = {
    get state() { return S; },
    save: saveNow,
    level: level,
    makeOrder: function (slot) { S.orders[slot] = makeOrder(S, slot); renderCustomers(true); save(); },
    serve: function (slot) { const ok = serveOrder(slot, true); if (ok) { S.orders[slot] = makeOrder(S, slot); renderCustomers(true); save(); } return ok; },
    useGenerator: useGenerator,
    buyGenerator: buyGenerator,
    mergeTiles: mergeTiles,
    openTile: openTile,
    repairRoom: repairRoom,
    tickGenerators: tickGenerators,
    render: renderAll,
    addCoins: function (n) { S.coins += n; renderAll(); saveNow(); },
    addXp: function (n) { const b = level(); S.xp += n; const a = level(); if (a > b) levelUpToast(b, a); renderAll(); saveNow(); },
    openInn: openInn,
    openHelp: openHelp,
    reset: function () { S = null; try { localStorage.removeItem(SAVE_KEY); } catch (e) {} location.reload(); },
    boardEl: boardEl,
    tiles: function () { return tiles; }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
