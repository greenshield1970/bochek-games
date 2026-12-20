/* Lake Country — First Morning opening markup. Loads after opening.js. */
(function () {
  "use strict";
  if (!window.LC_OPENING_ACTIVE) return;
  var $ = function (id) { return document.getElementById(id); };
  // ── Markup ───────────────────────────────────────────────────────
  var root = $("opening-root");
  root.innerHTML = '' +
    '<section class="panel opening-panel" aria-labelledby="opening-title">' +
      '<div class="opening-head">' +
        '<div>' +
          '<p class="panel__eyebrow">First morning · Short opening</p>' +
          '<h2 id="opening-title">Your first morning</h2>' +
        '</div>' +
        '<span class="pill pill--accent" id="opening-count">0/3 steps</span>' +
      '</div>' +
      '<p class="panel__text">Two ways to earn coins. Pick a path, grow it, then choose your first manager.</p>' +
      '<ol class="opening-steps">' +
        '<li id="step-1"><span class="opening-step__mark" aria-hidden="true">1</span><div><b>Open an earning path</b><p>Build the Farm Stand (12 coins) or open Boat Tours (14 coins).</p></div></li>' +
        '<li id="step-2"><span class="opening-step__mark" aria-hidden="true">2</span><div><b>Grow a path to level 2</b><p>Upgrade Farm Stand or Boat Tours once.</p></div></li>' +
        '<li id="step-3"><span class="opening-step__mark" aria-hidden="true">3</span><div><b>Hire your first manager</b><p>Pay 20 coins and choose Maya or Captain June.</p></div></li>' +
      '</ol>' +
    '</section>' +
    '<section class="paths" aria-label="Two early earning paths">' +
      '<article class="panel path-card" id="path-farm" aria-labelledby="farm-title">' +
        '<div class="path-card__head">' +
          '<span class="shop__badge" aria-hidden="true"><svg viewBox="0 0 32 32"><use href="#ic-farm"></use></svg></span>' +
          '<div class="path-card__titles"><p class="path-kicker">Path A · Main Street</p><h2 id="farm-title">Farm Stand</h2></div>' +
          '<span class="path-tag">Tap &amp; collect</span>' +
        '</div>' +
        '<p class="path-desc" id="farm-desc">The stand earns coins over time. Tap the town to collect what it has earned.</p>' +
        '<div class="path-stats">' +
          '<div><span>Income</span><b id="farm-rate">—</b></div>' +
          '<div><span>Ready to collect</span><b id="farm-pending">0</b></div>' +
        '</div>' +
        '<div class="path-actions">' +
          '<button class="btn btn--buy" id="farm-buy" type="button"><span class="btn__label">Build</span><span class="btn__cost" id="farm-cost">12</span></button>' +
          '<button class="btn btn--ghost" id="farm-collect" type="button" disabled>Collect <span id="farm-collect-amt">0</span></button>' +
        '</div>' +
        '<p class="path-tip" id="farm-tip">Every town tap also picks up the Farm Stand\'s coins.</p>' +
      '</article>' +
      '<article class="panel path-card" id="path-dock" aria-labelledby="dock-title">' +
        '<div class="path-card__head">' +
          '<span class="shop__badge" aria-hidden="true"><svg viewBox="0 0 32 32"><use href="#ic-dock"></use></svg></span>' +
          '<div class="path-card__titles"><p class="path-kicker">Path B · Lake dock</p><h2 id="dock-title">Boat Tours</h2></div>' +
          '<span class="path-tag">Timed tours</span>' +
        '</div>' +
        '<p class="path-desc">Start a short lake tour. When the boat returns, collect the fare. When a boat is out, each town tap also earns +1 tip.</p>' +
        '<div class="path-stats">' +
          '<div><span>Tour fare</span><b id="dock-fare">—</b></div>' +
          '<div><span>Dock status</span><b id="dock-status">Closed</b></div>' +
        '</div>' +
        '<div class="path-actions">' +
          '<button class="btn btn--buy" id="dock-buy" type="button"><span class="btn__label">Open</span><span class="btn__cost" id="dock-cost">14</span></button>' +
          '<button class="btn btn--primary" id="dock-tour" type="button" disabled>Start tour</button>' +
        '</div>' +
        '<p class="path-tip" id="dock-tip">Tip: dispatch a boat first, then tap the town while it is away for extra tips.</p>' +
      '</article>' +
    '</section>' +
    '<section class="panel managers-panel" id="managers-panel" aria-labelledby="managers-title">' +
      '<p class="panel__eyebrow">Step 3 · First manager choice</p>' +
      '<h2 id="managers-title">Pick your first manager</h2>' +
      '<p class="panel__text" id="managers-note">Both cost 20 coins. Your first manager changes how the opening plays. The other can be hired later for 40 coins.</p>' +
      '<div class="manager-grid">' +
        '<article class="manager-card" id="manager-maya">' +
          '<div class="manager-card__head">' +
            '<span class="shop__badge" aria-hidden="true"><svg viewBox="0 0 32 32"><use href="#ic-farm"></use></svg></span>' +
            '<div><p class="path-kicker">Main Street host</p><h3>Maya</h3></div>' +
          '</div>' +
          '<p class="manager-desc">Farm Stand earns <strong>+50%</strong> and collects its own coins. Each town tap earns <strong>+1</strong> extra.</p>' +
          '<button class="btn btn--primary" id="hire-maya" type="button" disabled><span class="btn__label">Hire Maya</span><span class="btn__cost" id="maya-cost">20</span></button>' +
          '<p class="manager-status" id="maya-status"></p>' +
        '</article>' +
        '<article class="manager-card" id="manager-june">' +
          '<div class="manager-card__head">' +
            '<span class="shop__badge" aria-hidden="true"><svg viewBox="0 0 32 32"><use href="#ic-dock"></use></svg></span>' +
            '<div><p class="path-kicker">Dock skipper</p><h3>Captain June</h3></div>' +
          '</div>' +
          '<p class="manager-desc">Boat Tours pay <strong>+3 coins</strong> and run themselves. Each tour also starts <strong>0.5s</strong> faster.</p>' +
          '<button class="btn btn--primary" id="hire-june" type="button" disabled><span class="btn__label">Hire June</span><span class="btn__cost" id="june-cost">20</span></button>' +
          '<p class="manager-status" id="june-status"></p>' +
        '</article>' +
      '</div>' +
    '</section>';

  var coinCard = document.querySelector(".coin-card");
  var pills = document.createElement("div");
  pills.className = "hud-pills opening-pills";
  pills.innerHTML = '<span class="pill" id="manager-pill">No manager</span><span class="pill pill--accent" id="opening-pill">Opening 0/3</span>';
  coinCard.appendChild(pills);

  var modalHost = document.createElement("div");
  modalHost.innerHTML = '' +
    '<div class="overlay" id="opening-modal" hidden>' +
      '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="opening-modal-title">' +
        '<button class="dialog__x" id="opening-modal-x" type="button" aria-label="Close">×</button>' +
        '<p class="dialog__eyebrow">Opening complete</p>' +
        '<h2 id="opening-modal-title">Your first morning is done</h2>' +
        '<p id="opening-modal-text"></p>' +
        '<p class="dialog__small" id="opening-modal-stats"></p>' +
        '<div class="dialog__actions">' +
          '<button class="btn btn--primary" id="opening-keep" type="button">Keep playing</button>' +
          '<button class="btn btn--ghost" id="opening-replay" type="button">Replay opening</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  while (modalHost.firstElementChild) document.body.appendChild(modalHost.firstElementChild);


})();
