/* Browser and certifier deliberately use this one deterministic rules module. */
export const VERSION='2.1.1';
export const PALETTE={red:['#ef665b','━','stripe'],blue:['#4f98e8','●','dot'],yellow:['#f5c84b','★','star'],green:['#51b879','◆','leaf'],teal:['#42b8ba','≈','wave'],purple:['#9a77dc','ϟ','zigzag'],orange:['#ef9b45','✚','crosshatch'],pink:['#ec79a6','♥','heart'],white:['#edf1f0','■','plain'],brown:['#9b705c','▥','tree']};
export const capacity={car:2,van:4,bus:6,double:10};
export const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0).toString(16).padStart(8,'0')};
const dir={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]},copy=o=>JSON.parse(JSON.stringify(o));
const plain=s=>({lot:s.lot,belt:s.belt,zone:s.zone,moves:s.moves,won:s.won,bonusSlots:s.bonusSlots||0});
export function initial(level){return {lot:level.vehicles.map(v=>({...copy(v),load:0,removed:false,thaw:v.frozen?0:2})),belt:level.belt.flatMap(g=>Array(g.count).fill(g.color)),zone:[],moves:0,history:[],won:false,bonusSlots:0};}
const vehicle=(s,id)=>s.lot.find(v=>v.id===id),at=(s,x,y,except)=>s.lot.find(v=>!v.removed&&v.id!==except&&v.x===x&&v.y===y);
export function legal(s,level,v){if(!v||v.removed||v.thaw<2||s.zone.length>=level.slots+(s.bonusSlots||0))return false;if(v.locked_by&&!vehicle(s,v.locked_by)?.removed)return false;let [dx,dy]=dir[v.facing],x=v.x+dx,y=v.y+dy;while(x>=0&&y>=0&&x<level.grid[0]&&y<level.grid[1]){if(level.oneWay?.[`${x},${y}`]&&level.oneWay[`${x},${y}`]!==v.facing)return false;if(level.obstacles?.some(o=>o[0]===x&&o[1]===y)||at(s,x,y,v.id))return false;x+=dx;y+=dy}return true;}
function fill(s,index,onlyMulti=false){const color=s.belt[index],id=s.zone.find(id=>{const v=vehicle(s,id);return v.color===color&&v.load<capacity[v.type]&&(!onlyMulti||v.multiStop)});if(!id)return false;const v=vehicle(s,id);v.load++;s.belt.splice(index,1);if(v.load===capacity[v.type])s.zone=s.zone.filter(x=>x!==id);return true;}
export function load(s){let changed=true;while(changed&&s.belt.length){changed=false;const multi=s.zone.map(id=>vehicle(s,id)).find(v=>v.multiStop&&v.load<capacity[v.type]);if(multi&&Number.isInteger(multi.secondStop)&&fill(s,Math.min(multi.secondStop,s.belt.length-1),true)){changed=true;continue}if(fill(s,0))changed=true}s.won=s.belt.length===0&&s.lot.every(v=>v.removed&&v.load===capacity[v.type]);}
function rotate(s,level){if(!level.roundaboutRing)return;for(const v of s.lot)if(!v.removed&&v.roundabout){const i=level.roundaboutRing.findIndex(c=>c[0]===v.x&&c[1]===v.y);if(i>=0){const n=level.roundaboutRing[(i+1)%level.roundaboutRing.length];if(!at(s,n[0],n[1],v.id)){v.x=n[0];v.y=n[1]}}}}
export function board(s,level,id){const v=vehicle(s,id);if(!v)return {ok:false,reason:'missing'};if(v.frozen&&v.thaw<2)return {ok:false,reason:'frozen'};if(!legal(s,level,v))return {ok:false,reason:'blocked'};s.history.push(copy(plain(s)));v.removed=true;s.zone.push(v.id);s.moves++;for(const x of s.lot)if(!x.removed&&x.frozen&&x.color===v.color&&x.id!==v.id)x.thaw=Math.min(2,x.thaw+1);rotate(s,level);load(s);return {ok:true};}
export function undo(s){if(!s.history.length)return false;Object.assign(s,copy(s.history.pop()));return true}
export const snapshot=s=>copy(plain(s));
export function hydrate(level,data){const s=initial(level);if(!data||!Array.isArray(data.lot)||!Array.isArray(data.belt)||!Array.isArray(data.zone))return s;Object.assign(s,copy(data));s.history=Array.isArray(data.history)?data.history.map(copy):[];return s;}
const key=s=>JSON.stringify({lot:s.lot.map(v=>[v.id,v.x,v.y,v.removed,v.load,v.thaw]),belt:s.belt,zone:s.zone});
export function solve(level,from=null,limit=750000){const q=[[from?hydrate(level,from):initial(level),[]]],seen=new Set();let ticks=0;while(q.length&&ticks++<limit){const[s,path]=q.shift(),k=key(s);if(seen.has(k))continue;seen.add(k);if(s.won)return path;for(const v of s.lot){const n=hydrate(level,snapshot(s));if(board(n,level,v.id).ok)q.push([n,[...path,v.id]]);}}return null;}
export function scoreAttempt(par,a){const mistakes=Math.max(a.undos,Math.max(0,a.dispatches-par));return {mistakes,stars:mistakes===0?3:mistakes<=Math.max(1,Math.ceil(par*.25))?2:1};}
export function addExtraSlot(s){s.bonusSlots=(s.bonusSlots||0)+1;return s.bonusSlots;}
export function shuffleBelt(s){if(!s.belt.length)return false;const first=s.belt[0];let end=0;while(end<s.belt.length&&s.belt[end]===first)end++;if(end===s.belt.length)return false;s.belt=[...s.belt.slice(end),...s.belt.slice(0,end)];load(s);return true;}
export function swapFrontPassengers(s){if(s.belt.length<2)return false;[s.belt[0],s.belt[1]]=[s.belt[1],s.belt[0]];load(s);return true;}
export function reachableMetrics(level,limit=250000){
 const start=initial(level), states=new Map(), queue=[start], edges=new Map(), reverse=new Map(); let cursor=0;
 while(cursor<queue.length){if(states.size>=limit)throw Error(`analysis limit reached for ${level.id}`);const s=queue[cursor++],k=JSON.stringify(snapshot(s));if(states.has(k))continue;states.set(k,s);const out=[];if(!s.won)for(const v of s.lot){const n=hydrate(level,snapshot(s));if(board(n,level,v.id).ok){const nk=JSON.stringify(snapshot(n));out.push([v.id,nk]);if(!states.has(nk))queue.push(n);if(!reverse.has(nk))reverse.set(nk,new Set());reverse.get(nk).add(k)}}edges.set(k,out);}
 const winning=[...states].filter(([,s])=>s.won).map(([k])=>k), solvable=new Set(winning), back=[...winning];
 for(let i=0;i<back.length;i++)for(const prior of reverse.get(back[i])||[])if(!solvable.has(prior)){solvable.add(prior);back.push(prior)}
 let jamStates=0,trapMoves=0,minFreeSlots=Infinity,branchTotal=0,branchStates=0;
 for(const [k,s] of states){if(s.won)continue;const out=edges.get(k)||[];if(!out.length)jamStates++;for(const[,next]of out)if(!solvable.has(next))trapMoves++;if(out.length){branchTotal+=out.length;branchStates++;minFreeSlots=Math.min(minFreeSlots,level.slots-s.zone.length)}}
 return {states:states.size,jamStates,trapMoves,minFreeSlots:Number.isFinite(minFreeSlots)?minFreeSlots:level.slots,branching:branchStates?+(branchTotal/branchStates).toFixed(2):0};
}
