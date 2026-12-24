/* Shared-rule data only: culture records contain no private mechanics. */
window.MOC={
version:'1.3.0', schema:'mosaic-of-crowns.save/1',
cultures:[
['aurelians','Aurelians','Record-Keeping','Footman',6,'#77813c','☀'],['kaito','Kaito','Mountaineering','Footman',6,'#445d8a','♜'],['bjornvik','Bjornvik','Hunting','Footman',6,'#a64c36','♢'],['zahara','Zahara','Horsemanship','Spear Rider',7,'#c78728','☾'],['solmeca','Solmeca','Farming','Footman',6,'#438b62','✥'],['nilotia','Nilotia','Irrigation','Footman',6,'#377ca3','≈'],['altai','Altai','Archery','Archer',6,'#518eb4','⌁'],['marisol','Marisol','Fishing','Footman',6,'#c65d60','⛵']
].map(([id,name,startSkill,startUnit,coin,color,icon])=>({id,name,startSkill,startUnit,coin,color,icon})),
skills:[
['Farming','Cultivation',1],['Irrigation','Cultivation',2],['Millworks','Cultivation',3],['Hunting','Wildcraft',1],['Archery','Wildcraft',2],['Mountaineering','Wildcraft',3],['Mining','Stone & Ore',1],['Smithing','Stone & Ore',2],['Engineering','Stone & Ore',3],['Fishing','Waters',1],['Shipbuilding','Waters',2],['Navigation','Waters',3],['Herding','Herds & Roads',1],['Horsemanship','Herds & Roads',2],['Roadcraft','Herds & Roads',3],['Record-Keeping','Civics',1],['Philosophy','Civics',2],['Monuments','Civics',3]
].map(([name,branch,tier])=>({name,branch,tier})),
units:{'Footman':[2,10,2,2,1,1],'Scout':[2,10,1,1,3,1],'Archer':[3,10,2,1,1,2],'Shieldbearer':[3,15,1,3,1,1],'Spear Rider':[4,10,3,1,3,1],'Siegecraft Engine':[8,10,4,0,1,3],'Galley':[5,15,2,2,3,2],'Transport Raft':[3,10,0,1,2,0],'Champion':[0,20,4,3,2,1]},
buildings:{'Lumber Camp':[5,1,'Hunting'],'Farm':[5,1,'Farming'],'Mill':[10,2,'Millworks'],'Mine':[5,1,'Mining'],'Forge':[10,2,'Smithing'],'Harbor':[10,2,'Shipbuilding'],'Market':[10,0,'Record-Keeping'],'Walls':[15,0,'Engineering'],'Monument':[20,0,'Monuments']},
terrain:{plains:'#e8d49a',forest:'#6f9357',hills:'#b79b6c',desert:'#dec37b',snow:'#f1efe6',water:'#75aebd'},
resources:['Orchard','Fields','Game','Pasture','Ore','Fish']
};
