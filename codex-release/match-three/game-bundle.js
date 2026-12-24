const COLORS = ["aqua", "amber", "violet", "rose", "lime", "coral"];

const LEVELS = [
  { name: "First Light", moves: 18, collect: 18, jelly: 0, blockers: 0, message: "Make a match of 3.", seed: 1101 },
  { name: "The Long Line", moves: 20, collect: 24, jelly: 0, blockers: 0, message: "Match 4 across to forge a row arrow.", seed: 2044 },
  { name: "Up & Down", moves: 21, collect: 26, jelly: 0, blockers: 0, message: "A vertical 4 fires both up and down.", seed: 3102 },
  { name: "Glass Garden", moves: 20, collect: 28, jelly: 6, blockers: 0, message: "Break every moon-glass tile.", seed: 4202 },
  { name: "Stellar Five", moves: 22, collect: 32, jelly: 7, blockers: 0, message: "Five in a line makes a color clear.", seed: 5089 },
  { name: "Bent Star", moves: 22, collect: 36, jelly: 8, blockers: 0, message: "T and L shapes forge a nova blast.", seed: 6110 },
  { name: "Sealed Archive", moves: 23, collect: 40, jelly: 8, blockers: 3, message: "Crack the runic seals with nearby matches.", seed: 7012 },
  { name: "Aurora Steps", moves: 21, collect: 43, jelly: 9, blockers: 3, message: "Save arrows for the sealed paths.", seed: 8113 },
  { name: "Orbit Chamber", moves: 24, collect: 47, jelly: 10, blockers: 4, message: "Combine two specials for a larger reaction.", seed: 9025 },
  { name: "Twilight Engine", moves: 23, collect: 50, jelly: 10, blockers: 4, message: "Cascades charge the vault faster.", seed: 10331 },
  { name: "Astral Lock", moves: 25, collect: 53, jelly: 11, blockers: 5, message: "Use color clears to open tight boards.", seed: 11450 },
  { name: "The Prism Heart", moves: 26, collect: 58, jelly: 12, blockers: 5, message: "Master every power to awaken the heart.", seed: 12666 }
];

const key = (r, c) => `${r},${c}`;
const parseKey = value => value.split(",").map(Number);
const inBounds = (r, c, rows = 8, cols = 8) => r >= 0 && r < rows && c >= 0 && c < cols;
const neighborCells = (r, c, rows = 8, cols = 8) => [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([y,x]) => inBounds(y,x,rows,cols));

function seeded(seed) {
  let state = seed >>> 0;
  return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeBoard(seed = 1, rows = 8, cols = 8) {
  const rng = seeded(seed);
  const board = Array.from({ length: rows }, () => Array(cols).fill(null));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let color;
    do { color = COLORS[Math.floor(rng() * COLORS.length)]; }
    while ((c > 1 && board[r][c-1]?.color === color && board[r][c-2]?.color === color) || (r > 1 && board[r-1][c]?.color === color && board[r-2][c]?.color === color));
    board[r][c] = { color, special: null, jelly: false, blocker: 0 };
  }
  return board;
}

function cloneBoard(board) { return board.map(row => row.map(cell => cell ? { ...cell } : null)); }

function createLevel(index, forcedBoard) {
  const level = LEVELS[index] || LEVELS[0];
  const board = forcedBoard ? cloneBoard(forcedBoard) : makeBoard(level.seed);
  const rng = seeded(level.seed + 91);
  const cells = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) cells.push([r,c]);
  cells.sort(() => rng() - .5);
  cells.slice(0, level.jelly).forEach(([r,c]) => board[r][c].jelly = true);
  cells.slice(level.jelly, level.jelly + level.blockers).forEach(([r,c]) => { board[r][c].blocker = 2; });
  return { board, moves: level.moves, score: 0, collected: 0, jellies: countJellies(board), levelIndex: index, rng, cascade: 0 };
}

function countJellies(board) { return board.flat().filter(x => x?.jelly).length; }

function findMatches(board) {
  const runs = [];
  for (let r=0;r<board.length;r++) { let c=0; while(c<board[r].length) { const color=board[r][c]?.blocker ? null : board[r][c]?.color; let end=c+1; while(color && !board[r][end]?.blocker && board[r][end]?.color===color) end++; if (color && end-c>=3) runs.push({axis:"h", cells:Array.from({length:end-c},(_,i)=>key(r,c+i))}); c=end; } }
  for (let c=0;c<board[0].length;c++) { let r=0; while(r<board.length) { const color=board[r]?.[c]?.blocker ? null : board[r]?.[c]?.color; let end=r+1; while(color && !board[end]?.[c]?.blocker && board[end]?.[c]?.color===color) end++; if (color && end-r>=3) runs.push({axis:"v", cells:Array.from({length:end-r},(_,i)=>key(r+i,c))}); r=end; } }
  const all = new Set(runs.flatMap(run => run.cells));
  return { runs, all };
}

function isAdjacent(a,b) { return Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])===1; }
function swapBoard(board,a,b) { const next=cloneBoard(board); [next[a[0]][a[1]], next[b[0]][b[1]]] = [next[b[0]][b[1]], next[a[0]][a[1]]]; return next; }

function validSwap(board,a,b) {
  if (!isAdjacent(a,b) || board[a[0]]?.[a[1]]?.blocker || board[b[0]]?.[b[1]]?.blocker) return false;
  if (board[a[0]][a[1]]?.special || board[b[0]][b[1]]?.special) return true;
  return findMatches(swapBoard(board,a,b)).all.size > 0;
}

function specialPlan(matches, destination) {
  const byCell = new Map();
  for (const run of matches.runs) for (const cell of run.cells) {
    const entry = byCell.get(cell) || { h:0,v:0,cells:new Set() }; entry[run.axis]++; run.cells.forEach(x=>entry.cells.add(x)); byCell.set(cell,entry);
  }
  let best = null;
  for (const [cell,entry] of byCell) {
    const longest = matches.runs.filter(run=>run.cells.includes(cell)).reduce((m,run)=>Math.max(m,run.cells.length),0);
    const type = longest >= 5 ? "color" : entry.h && entry.v ? "burst" : longest === 4 ? (entry.h ? "h" : "v") : null;
    if (type) { const priority={color:4,burst:3,h:2,v:2}[type]; if (!best || priority > best.priority) best={cell,type,priority}; }
  }
  if (!best) return null;
  // The swapped-to cell is preferred whenever it belongs to the match, for readable player agency.
  return matches.all.has(key(...destination)) ? { cell:key(...destination), type:best.type } : { cell:best.cell, type:best.type };
}

function resolveWave(state, matches, spawned = null, combo = null) {
  const board = state.board;
  const clear = new Set(matches?.all || []);
  const events = [];
  if (combo) {
    const [a,b] = combo; const A=board[a[0]][a[1]], B=board[b[0]][b[1]];
    if (A.special === "color" && B.special === "color") for(let r=0;r<8;r++) for(let c=0;c<8;c++) clear.add(key(r,c));
    else if (A.special === "color" || B.special === "color") {
      const color = A.special === "color" ? B.color : A.color;
      for(let r=0;r<8;r++) for(let c=0;c<8;c++) if(board[r][c]?.color === color) clear.add(key(r,c));
    } else { // any two line/area powers: a generous cross plus each power's footprint
      clear.add(key(...a)); clear.add(key(...b));
    }
  }
  if (spawned) clear.delete(spawned.cell);
  let changed=true;
  while(changed) {
    changed=false;
    for (const value of [...clear]) {
      const [r,c]=parseKey(value), cell=board[r]?.[c]; if(!cell?.special) continue;
      if (cell.special === "h") for(let x=0;x<8;x++) if(!clear.has(key(r,x))) { clear.add(key(r,x)); changed=true; }
      if (cell.special === "v") for(let y=0;y<8;y++) if(!clear.has(key(y,c))) { clear.add(key(y,c)); changed=true; }
      if (cell.special === "burst") for(let y=r-1;y<=r+1;y++) for(let x=c-1;x<=c+1;x++) if(inBounds(y,x)&&!clear.has(key(y,x))) { clear.add(key(y,x)); changed=true; }
      if (cell.special === "color") for(let y=0;y<8;y++) for(let x=0;x<8;x++) if(board[y][x]?.color===cell.color&&!clear.has(key(y,x))) { clear.add(key(y,x)); changed=true; }
    }
  }
  for (const value of clear) {
    const [r,c]=parseKey(value), cell=board[r]?.[c]; if(!cell) continue;
    if (cell.blocker) { cell.blocker--; events.push({type:"crack",r,c}); continue; }
    if (cell.jelly) { cell.jelly=false; events.push({type:"jelly",r,c}); }
    board[r][c]=null; state.collected++; state.score += 100 + state.cascade*25; events.push({type:"clear",r,c});
  }
  if (spawned) { const [r,c]=parseKey(spawned.cell); if(board[r][c]) board[r][c].special=spawned.type; events.push({type:"spawn",r,c,special:spawned.type}); }
  state.jellies=countJellies(board);
  return { clear, events };
}

function dropAndFill(state) {
  const board=state.board;
  const movements=[];
  for(let c=0;c<8;c++) {
    const falling=[]; for(let r=7;r>=0;r--) if(board[r][c]) falling.push({cell:board[r][c],from:r});
    let incoming=0;
    for(let r=7;r>=0;r--) {
      const existing=falling.shift();
      const from=existing ? existing.from : --incoming;
      board[r][c]=existing ? existing.cell : {color:COLORS[Math.floor(state.rng()*COLORS.length)],special:null,jelly:false,blocker:0};
      if(from!==r) movements.push({r,c,from});
    }
  }
  return movements;
}

function allLegalSwaps(board) { const moves=[]; for(let r=0;r<8;r++) for(let c=0;c<8;c++) for(const [y,x] of [[r,c+1],[r+1,c]]) if(inBounds(y,x)&&validSwap(board,[r,c],[y,x])) moves.push([[r,c],[y,x]]); return moves; }

function reshuffle(state) {
  const movable=state.board.flat().filter(x=>x&&!x.blocker).map(x=>({color:x.color,special:x.special,jelly:x.jelly,blocker:0}));
  for(let attempt=0;attempt<80;attempt++) { movable.sort(()=>state.rng()-.5); let i=0; for(let r=0;r<8;r++) for(let c=0;c<8;c++) if(state.board[r][c]&&!state.board[r][c].blocker) state.board[r][c]=movable[i++]; if(!findMatches(state.board).all.size&&allLegalSwaps(state.board).length) return true; }
  return false;
}

function starsFor(state, level) { if (state.jellies > 0 || state.collected < level.collect) return 0; const ratio=state.moves/level.moves; return ratio>.45?3:ratio>.18?2:1; }


const boardEl = document.querySelector("#board"), effects = document.querySelector("#effects"), modalLayer=document.querySelector("#modalLayer");
const $ = s => document.querySelector(s);
let saved = JSON.parse(localStorage.getItem("prism-vault-progress") || '{"unlocked":0,"stars":{}}');
let levelIndex=Math.min(saved.unlocked, LEVELS.length-1), game, selected=null, locked=true, pointer=null, reduced=localStorage.getItem("prism-vault-motion") === "reduce";
const motionReduced=()=>reduced || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,motionReduced()?0:ms));

function persist(){localStorage.setItem("prism-vault-progress",JSON.stringify(saved));}
function start(level=levelIndex){levelIndex=level; game=createLevel(level); selected=null; locked=false; render(); setHint(LEVELS[level].message); if(level===0 && !localStorage.getItem("prism-vault-welcomed")){showIntro();localStorage.setItem("prism-vault-welcomed","1");}}
function gemMarkup(cell){ if(!cell) return ""; const special=cell.special?` special ${cell.special}`:""; const mark=cell.special==="h"?"↔":cell.special==="v"?"↕":cell.special==="burst"?"✦":cell.special==="color"?"✺":""; return `<i class="gem ${cell.color}${special}"><b></b><em>${mark}</em></i>`; }
function render(){
  boardEl.innerHTML=""; const level=LEVELS[levelIndex];
  game.board.forEach((row,r)=>row.forEach((cell,c)=>{const tile=document.createElement("button"); tile.className=`tile ${cell?.jelly?"jelly":""} ${cell?.blocker?"blocked":""} ${selected?.[0]===r&&selected?.[1]===c?"selected":""}`; tile.dataset.row=r;tile.dataset.col=c;tile.setAttribute("role","gridcell");tile.setAttribute("aria-label",cell?.blocker?"Runic seal, needs two hits":cell?.special?`${cell.color} ${cell.special} power`:cell?`${cell.color} gem`:"empty"); tile.disabled=locked||!cell; tile.innerHTML=cell?.blocker?`<span class="seal">${cell.blocker===2?"✧":"✦"}</span>`:gemMarkup(cell); tile.addEventListener("click",()=>choose(r,c)); boardEl.append(tile);}));
  $("#levelName").textContent=`CHAMBER ${String(levelIndex+1).padStart(2,"0")} · ${level.name.toUpperCase()}`;
  $("#movesLeft").textContent=game.moves; $("#score").textContent=game.score.toLocaleString();
  const need=level.jelly?`CLEAR MOON-GLASS`:`GATHER PRISMS`; const value=level.jelly?`${level.jelly-game.jellies} / ${level.jelly}`:`${Math.min(game.collected,level.collect)} / ${level.collect}`;
  $("#objectiveLabel").textContent=need; $("#objectiveValue").textContent=value;
  const pct=Math.min(100, game.score/(level.collect*150)*100); $("#progressFill").style.width=`${pct}%`; const projected=game.jellies?0:starsFor(game,level); $("#starText").textContent="★".repeat(projected)+"☆".repeat(3-projected);
}
function setHint(text){$("#hint").textContent=text;}
function effect(type,r,c){const e=document.createElement("i");e.className=`effect ${type}`;e.style.left=`${(c+.5)*12.5}%`;e.style.top=`${(r+.5)*12.5}%`; effects.append(e);setTimeout(()=>e.remove(),reduced?50:700);}
function beam(type,r,c){const e=document.createElement("i");e.className=`beam ${type}`; if(type==="h"){e.style.top=`${(r+.5)*12.5}%`;} else {e.style.left=`${(c+.5)*12.5}%`;} effects.append(e);setTimeout(()=>e.remove(),reduced?50:500);}
function choose(r,c){ if(locked) return; if(!selected){selected=[r,c];render();setHint("Choose a neighboring gem to swap.");return;} if(selected[0]===r&&selected[1]===c){selected=null;render();return;} const a=selected; selected=null; if(Math.abs(a[0]-r)+Math.abs(a[1]-c)!==1 || game.board[a[0]][a[1]]?.blocker || game.board[r][c]?.blocker){render();setHint("Choose two neighboring, unsealed gems.");return;} doMove(a,[r,c]); }
async function animateSwap(a,b,reverse=false){
  if(motionReduced()) return;
  const tiles=[a,b].map(([r,c])=>boardEl.querySelector(`[data-row="${r}"][data-col="${c}"]`));
  if(tiles.some(tile=>!tile)) return;
  const rects=tiles.map(tile=>tile.getBoundingClientRect());
  const animations=tiles.map((tile,i)=>{
    const gem=tile.querySelector(".gem"); if(!gem || !gem.animate) return null;
    const other=rects[1-i], own=rects[i], x=other.left-own.left, y=other.top-own.top;
    tile.style.zIndex="5";
    return gem.animate([{transform:"translate(0, 0) scale(.92)"},{transform:`translate(${x}px, ${y}px) scale(.92)`}],{duration:180,easing:reverse?"ease-in-out":"cubic-bezier(.2,.7,.2,1)",fill:"forwards"});
  }).filter(Boolean);
  await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));
}
async function animateFall(movements){
  if(motionReduced() || !movements.length) return;
  const height=boardEl.getBoundingClientRect().height/8;
  const animations=movements.map(({r,c,from})=>{
    const tile=boardEl.querySelector(`[data-row="${r}"][data-col="${c}"]`);
    const gem=tile?.querySelector(".gem, .seal"); if(!gem?.animate) return null;
    tile.style.zIndex="4";
    const y=(from-r)*height;
    return gem.animate([{transform:`translateY(${y}px) scale(.92)`},{transform:"translateY(0) scale(.92)"}],{duration:Math.min(360,180+(r-from)*32),easing:"cubic-bezier(.22,.7,.35,1)",fill:"both"});
  }).filter(Boolean);
  await Promise.all(animations.map(animation=>animation.finished.catch(()=>{})));
  animations.forEach(animation=>animation.cancel());
  boardEl.querySelectorAll(".tile").forEach(tile=>tile.style.zIndex="");
}
async function doMove(a,b){
  locked=true; render(); const A=game.board[a[0]][a[1]],B=game.board[b[0]][b[1]]; const combo=A.special&&B.special?[a,b]:null;
  await animateSwap(a,b); game.board=swapBoard(game.board,a,b); render();
  const matches=findMatches(game.board); const spawned=combo?null:specialPlan(matches,b); if(!combo&&!matches.all.size){await animateSwap(a,b,true);game.board=swapBoard(game.board,a,b);locked=false;render();setHint("That swap needs to make a match.");return;}
  game.moves--; game.cascade=0; let wave=resolveWave(game,matches,spawned,combo); playEvents(wave.events); render(); await sleep(260);
  while(true){const movements=dropAndFill(game);render();await animateFall(movements);const cascades=findMatches(game.board);if(!cascades.all.size)break;game.cascade++;wave=resolveWave(game,cascades,specialPlan(cascades,[-1,-1]));playEvents(wave.events);render();setHint(game.cascade>1?`Cascade ×${game.cascade+1} — the vault is singing!`:"A cascading match!");await sleep(250);}
  if(!allLegalSwaps(game.board).length){reshuffle(game);render();setHint("No paths left — the vault reshuffled fairly.");await sleep(280);}
  if(won()){finish(true);return;} if(game.moves<=0){finish(false);return;} locked=false; setHint(game.cascade?"Lovely chain. Keep the charge moving.":"Find a path to three."); render();
}
function playEvents(events){for(const e of events){if(e.type==="clear")effect("spark",e.r,e.c);if(e.type==="jelly")effect("shatter",e.r,e.c);if(e.type==="crack")effect("crack",e.r,e.c);if(e.type==="spawn"){effect("birth",e.r,e.c);if(e.special==="h"||e.special==="v") beam(e.special,e.r,e.c);}}}
function won(){const level=LEVELS[levelIndex];return game.collected>=level.collect && game.jellies===0;}
function shake(){boardEl.classList.remove("shake");void boardEl.offsetWidth;boardEl.classList.add("shake");}
function finish(win){locked=true;const level=LEVELS[levelIndex],stars=win?starsFor(game,level):0;if(win){saved.unlocked=Math.max(saved.unlocked,Math.min(levelIndex+1,LEVELS.length-1));saved.stars[levelIndex]=Math.max(saved.stars[levelIndex]||0,stars);persist();}setTimeout(()=>showResult(win,stars),reduced?0:420);}
function modal(html){modalLayer.innerHTML=`<div class="modal-backdrop"></div><section class="modal">${html}</section>`;modalLayer.classList.add("open");}
function closeModal(){modalLayer.classList.remove("open");modalLayer.innerHTML="";}
function showIntro(){modal(`<p class="eyebrow">WELCOME, KEEPER</p><h1>Awaken the <i>Prism Vault</i></h1><p>Swap neighboring gems to align three. Four forge arrows, five forge a color clear; T and L matches bloom into a nova.</p><div class="power-guide"><span class="guide-gem h">↔</span><span class="guide-gem v">↕</span><span class="guide-gem burst">✦</span><span class="guide-gem color">✺</span></div><button class="primary" data-action="close">ENTER THE VAULT</button>`);}
function showResult(win,stars){const level=LEVELS[levelIndex];modal(win?`<p class="eyebrow">CHAMBER SECURED</p><h1>Radiant work.</h1><div class="result-stars">${"★".repeat(stars)}${"☆".repeat(3-stars)}</div><p>${level.name} is sealed in starlight. ${game.moves} moves remained.</p><button class="primary" data-action="next">${levelIndex<LEVELS.length-1?"NEXT CHAMBER":"RETURN TO MAP"}</button><button class="secondary" data-action="replay">REPLAY</button>`:`<p class="eyebrow">THE VAULT WAITS</p><h1>One more constellation.</h1><p>You cleared ${game.collected} prisms. Try a different route — special combinations change everything.</p><button class="primary" data-action="replay">TRY AGAIN</button><button class="secondary" data-action="map">CHOOSE CHAMBER</button>`);}
function showMap(){modal(`<p class="eyebrow">CHOOSE A CHAMBER</p><h1>The Prism Path</h1><div class="level-map">${LEVELS.map((l,i)=>`<button class="level-dot ${i<=saved.unlocked?"unlocked":"locked"} ${i===levelIndex?"current":""}" data-level="${i}" ${i>saved.unlocked?"disabled":""}><b>${String(i+1).padStart(2,"0")}</b><span>${l.name}</span><em>${"★".repeat(saved.stars[i]||0)}${"☆".repeat(3-(saved.stars[i]||0))}</em></button>`).join("")}</div><button class="secondary" data-action="close">CLOSE</button>`);}
function showHelp(){modal(`<p class="eyebrow">VAULT FIELD GUIDE</p><h1>Power, with purpose.</h1><ul class="rules"><li><b>4 across</b> for a row arrow ↔</li><li><b>4 tall</b> for a column arrow ↕ — it fires up and down.</li><li><b>5 in a line</b> for a color clear ✺.</li><li><b>T or L</b> for a 3×3 nova ✦.</li><li>Swap two powers together for a generous combined blast.</li></ul><p>On touch: tap two neighboring gems or swipe between them. Moon-glass breaks when matched on top; seals need two hits.</p><button class="primary" data-action="close">GOT IT</button>`);}
function showSettings(){modal(`<p class="eyebrow">COMFORT</p><h1>Motion settings</h1><p>Animations are currently <b>${reduced?"reduced":"full"}</b>. This setting also honors your device’s reduced-motion preference.</p><button class="primary" data-action="motion">${reduced?"USE FULL MOTION":"REDUCE MOTION"}</button><button class="secondary" data-action="close">CLOSE</button>`);}
modalLayer.addEventListener("click",e=>{const action=e.target.dataset.action;if(action==="close")closeModal();if(action==="replay"){closeModal();start(levelIndex);}if(action==="next"){closeModal();if(levelIndex<LEVELS.length-1)start(levelIndex+1);else showMap();}if(action==="map")showMap();if(action==="motion"){reduced=!reduced;localStorage.setItem("prism-vault-motion",reduced?"reduce":"full");showSettings();}const level=e.target.dataset.level;if(level!==undefined){closeModal();start(Number(level));}});
$("#mapButton").addEventListener("click",()=>{if(!locked)showMap();});$("#settingsButton").addEventListener("click",()=>{if(!locked)showSettings();});$("#helpButton").addEventListener("click",()=>{if(!locked)showHelp();});$("#restartButton").addEventListener("click",()=>{if(!locked)start(levelIndex);});$("#hintButton").addEventListener("click",()=>{if(locked)return;const move=allLegalSwaps(game.board)[0];if(!move){setHint("The vault is preparing a reshuffle.");return;}const [[r,c],[y,x]]=move;document.querySelector(`[data-row="${r}"][data-col="${c}"]`)?.classList.add("hinted");document.querySelector(`[data-row="${y}"][data-col="${x}"]`)?.classList.add("hinted");setHint("A constellation is glowing for you.");});
boardEl.addEventListener("pointerdown",e=>{const tile=e.target.closest(".tile");if(tile)pointer=[Number(tile.dataset.row),Number(tile.dataset.col)];});boardEl.addEventListener("pointerup",e=>{const tile=e.target.closest(".tile");if(!tile||!pointer)return;const target=[Number(tile.dataset.row),Number(tile.dataset.col)];if(key(...target)!==key(...pointer)&&Math.abs(target[0]-pointer[0])+Math.abs(target[1]-pointer[1])===1){selected=pointer;choose(...target);}pointer=null;});
start(levelIndex);
