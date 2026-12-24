import {capacity,hash,solve,VERSION,reachableMetrics} from './engine.js';
import {CERTIFICATES} from './certificates.js';

const cs=['red','blue','yellow','green','teal','purple','orange','pink','white','brown'];
const worldData=[
 ['Downtown','Morning gridlock','#2573aa','Cars, vans, buses and one-way lanes'],
 ['Airport','Terminal hush','#6c8ca8','Double buses (10 seats), then key gates'],
 ['School Run','Crossing guards','#e59f3f','Frozen vehicles thaw through matching dispatches'],
 ['Beach Town','Salt air','#39aeb5','Mystery passengers keep their pattern visible'],
 ['Night City','Theater glow','#463d89','Multi-stop buses share one passenger load'],
 ['Snow Day','Quiet streets','#8baeca','Roundabouts complete the full-route finale']
];
/* Exit lanes create the puzzle. No rocks are used just to make boards look unique. */
const layouts=[
 [[0,0,'N'],[0,1,'N'],[0,2,'N'],[1,0,'N'],[1,1,'N'],[6,0,'E'],[5,0,'E'],[6,6,'S'],[6,5,'S'],[0,6,'W'],[0,5,'W'],[6,3,'E']],
 [[1,0,'N'],[1,1,'N'],[1,2,'N'],[2,0,'N'],[2,1,'N'],[7,1,'E'],[6,1,'E'],[7,7,'S'],[7,6,'S'],[0,5,'W'],[0,4,'W'],[7,4,'E']],
 [[0,3,'W'],[1,3,'W'],[2,3,'W'],[3,0,'N'],[3,1,'N'],[7,3,'E'],[6,3,'E'],[3,7,'S'],[4,7,'S'],[0,6,'W'],[0,1,'W'],[7,6,'E']],
 [[0,0,'N'],[0,1,'N'],[2,0,'N'],[2,1,'N'],[7,0,'E'],[6,0,'E'],[7,7,'S'],[7,6,'S'],[0,7,'W'],[0,6,'W'],[4,0,'N'],[7,3,'E']],
 [[0,4,'W'],[1,4,'W'],[2,4,'W'],[4,0,'N'],[4,1,'N'],[7,4,'E'],[6,4,'E'],[4,7,'S'],[5,7,'S'],[0,2,'W'],[0,6,'W'],[7,1,'E']]
];
const typeFor=(i,w,k,count)=>{
 if(w===2&&(k<20?i===0:i===count-1))return 'double';
 if(w>2&&i===count-1&&k>32)return 'double';
 if(i%5===4)return 'bus';
 if(i%3===1)return 'van';
 return 'car';
};
function fingerprint(l){const names=new Map(),c=x=>{if(!names.has(x))names.set(x,names.size);return names.get(x)};return hash(JSON.stringify([l.grid,l.slots,Object.entries(l.oneWay).sort(),l.vehicles.map(v=>[v.x,v.y,v.facing,v.type,c(v.color),!!v.frozen,!!v.locked_by,!!v.multiStop,!!v.roundabout]),l.belt.map(x=>[c(x.color),x.count]),l.mechanics]));}
const tierFor=(score,k)=>k<8?'Relaxed':k<42?'Standard':'Expert';
const computedDifficulty=(metrics,route,vehicles,k)=>{const score=route.length*3+metrics.trapMoves*2+(5-metrics.minFreeSlots)*3+Math.round(metrics.branching*2)+new Set(vehicles.map(v=>v.color)).size;return {score,tier:tierFor(score,k),traps:metrics.trapMoves,jam_states:metrics.jamStates,reachable_states:metrics.states,branching:metrics.branching,min_free_slots:metrics.minFreeSlots}};
function make(n){
 const world=Math.ceil(n/50),k=(n-1)%50,count=4+Math.min(2,Math.floor(k/18));
 const source=layouts[(n+world)%layouts.length],shift=(n*3+k*2)%source.length;
 const vehicles=Array.from({length:count},(_,i)=>{const q=source[(i+shift)%source.length];return {id:`v${i}`,type:typeFor(i,world,k,count),color:cs[(n+i*3)%cs.length],x:q[0],y:q[1],facing:q[2],flags:[]}});
 const mechanics=[],oneWay={};
 if(world===1&&k>=20){mechanics.push('one-way');for(const v of vehicles.filter((_,i)=>i%2===0)){const d={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]}[v.facing],x=v.x+d[0],y=v.y+d[1];if(x>=0&&y>=0&&x<8&&y<8)oneWay[`${x},${y}`]=v.facing}}
 if(world===2){mechanics.push(k<20?'double-bus':'key-lock');if(k>=20){const locked=vehicles.at(-1);locked.locked_by='v0';locked.flags.push('locked')}}
 if(world===3&&k>=10){mechanics.push('frozen');const f=vehicles[Math.min(3,vehicles.length-1)];f.frozen=true;f.flags.push('frozen');f.color=vehicles[0].color;vehicles[1].color=vehicles[0].color}
 if(world===4&&k>=10){mechanics.push('mystery');vehicles[1].mystery=true;vehicles[1].flags.push('mystery')}
 if(world===5&&k>=10){mechanics.push('multi-stop');vehicles[0].type='bus';vehicles[0].multiStop=true;vehicles[0].secondStop=2;vehicles[0].flags.push('multi-stop')}
 let roundaboutRing;if(world===6){mechanics.push('roundabout');if(k>=10){roundaboutRing=[[3,3],[4,3],[4,4],[3,4]];const r=vehicles.at(-1);Object.assign(r,{x:3,y:3,facing:'N',roundabout:true});r.flags.push('roundabout')}}
 const l={id:`W${world}-L${String(k+1).padStart(3,'0')}`,world,index:k+1,name:k===6&&world===1?'Two Reds, One Blue':`${worldData[world-1][0]} Route ${k+1}`,grid:[7+(n%2),7+(Math.floor(n/3)%2)],slots:k<7?5:k<20?4:3+((k+world)%3),vehicles,belt:vehicles.map(v=>({color:v.color,count:capacity[v.type]})),mechanics,oneWay,roundaboutRing,obstacles:[]};
 let route=solve(l);if(!route)throw Error(`uncertified seed ${l.id}`);
 const byId=id=>vehicles.find(v=>v.id===id),ordered=route.map(id=>({color:byId(id).color,count:capacity[byId(id).type]}));
 if(world===2&&k===0){const double=vehicles.find(v=>v.type==='double');l.belt=[{color:double.color,count:capacity.double},...ordered.filter(g=>g.color!==double.color)]}
 else l.belt=ordered.map((_,i)=>ordered[(i+(k%count))%count]);
 if(vehicles[0].multiStop&&l.belt.length>2)[l.belt[0],l.belt[2]]=[l.belt[2],l.belt[0]];
 route=solve(l);if(!route){l.belt=ordered;route=solve(l)}if(!route)throw Error(`uncertified final ${l.id}`);
 const difficulty=globalThis.__RHL_CERTIFY__?computedDifficulty(reachableMetrics(l),route,vehicles,k):CERTIFICATES[l.id];
 if(!difficulty)throw Error(`missing final certificate metrics for ${l.id}`);
 l.certificate={par:route.length,solution_hash:hash(JSON.stringify(route)),solution:route,solver_version:VERSION,difficulty};
 l.fingerprint=fingerprint(l);return l;
}
export const LEVELS=Array.from({length:300},(_,i)=>make(i+1));
export const STRUCTURAL_UNIQUES=new Set(LEVELS.map(l=>l.fingerprint)).size;
if(STRUCTURAL_UNIQUES!==300)throw Error(`Campaign contains non-unique structural puzzles: ${STRUCTURAL_UNIQUES}/300`);
export const WORLDS=worldData.map((w,i)=>({id:i+1,name:w[0],flavor:w[1],color:w[2],mechanic:w[3]}));
export const daily=()=>LEVELS[(new Date().getUTCFullYear()*366+Math.floor((Date.now()-Date.UTC(new Date().getUTCFullYear(),0,0))/86400000))%300];
