'use strict';

const shelfAreas=[
 {id:'north',center:[586,0,-13930],r:4000,level:17,repop:10,relief:15,density:9,limit:4,odds:[['guard',.24],['trader',.41]]},
 {id:'berth',center:[1641,0,955],r:4000,level:17,repop:10,relief:20,density:9,limit:6,odds:[['scout',.12],['guard',.22],['trader',.27]]},
 {id:'south',center:[2422,0,13691],r:4000,level:15,repop:10,relief:15,density:9,limit:4,odds:[['guard',.19],['miner',.05],['trader',.33]]},
 {id:'mining',center:[7227,0,10985],axes:[12000,6000,8000],level:16,repop:20,relief:35,density:5,limit:4,odds:[['scout',.11],['miner',.24]]},
 {id:'shelf',center:finchCloud.center,axes:finchCloud.axes,level:16,repop:20,relief:35,density:5,limit:4,odds:[['scout',.67]]}
];
const shelfPaths=[
 {id:'north trade',role:'trader',legs:[[1162,-6647,90,-4,14208]]},
 {id:'south trade',role:'trader',legs:[[2080,7251,90,-3,12050]]},
 {id:'Castaway patrol',role:'patrol',legs:[[285,2549,90,35,5186],[-55,8892,90,-15,8727],[2639,13137,90,-89,3111],[7658,9577,-90,-44,9980],[6439,3242,-90,60,10853]]},
 {id:'mining patrol',role:'miner',legs:[[16,9973,-90,30,9507],[1746,3686,-90,-62,9287],[8227,3029,90,-58,5631],[6510,9326,90,41,12593]]}
].map(route=>{
 const trade=route.role==='trader',rad=Math.PI/180;
 const segments=route.legs.map(([x,z,pitch,yaw,length])=>{
  const half=[-Math.sin(yaw*rad)*length/2,0,Math.sign(pitch)*Math.cos(yaw*rad)*length/2];
  return [V.sub([x,0,z],half),V.add([x,0,z],half)];
 });
 return {...route,segments,level:route.role==='miner'?15:16,repop:trade?30:90,relief:trade?20:30,
  density:trade?5:3,limit:4,odds:[[route.role,trade?1:.29]]};
});
const shelfZones=[...shelfAreas,...shelfPaths];
const shelfAreaById=new Map(shelfZones.map(a=>[a.id,a]));
const castawayFreight=['Alien Organisms','Basic Alloy','Cardamine','Construction Machinery','Consumer Goods','Engine Components','Fertilizer','Food Rations','Gold','H-Fuel','Oxygen','Pharmaceuticals','Light Arms','Water'];
const shelfKits={
 sabre:{hull:'Sabre',hp:10800,armor:1.3689,shield:7398,guns:['Wyrm Type 2',...Array(4).fill('Wyrm Type 1')],turret:'Dragoon Type 2 Turret',launcher:'Catapult',disruptor:'Hornet',mine:'gavel'},
 stiletto:{hull:'Stiletto',hp:4900,armor:1.873887,shield:3948,guns:['Wyrm Type 1','Wyrm Type 1',...Array(3).fill('Dragoon Type 3')],turret:'Dragoon Type 1 Turret',launcher:'Slingshot',disruptor:'Wasp',mine:'mooring'},
 eagle:{hull:'Eagle',hp:9900,armor:1.3689,shield:7398,guns:['Skyblast B','Skyblast B','Skyblast A','Sunblast B','Sunblast B'],turret:'Skyblast B Turret',launcher:'Catapult',disruptor:'Wasp',mine:'mooring'},
 falcon:{hull:'Falcon',hp:6200,armor:1.3689,shield:3948,guns:['Skyblast A','Skyblast A','Sunblast B','Sunblast A'],turret:'Skyblast A Turret',launcher:'Catapult',disruptor:'Wasp',mine:'mooring'}
};
function inShelfArea(area,pos){
 if(area.segments)return area.segments.some(([from,to])=>segmentGap(from,to,pos)<=750);
 if(area.r)return dist(area.center,pos)<=area.r;
 return Math.hypot(...pos.map((v,i)=>(v-area.center[i])/area.axes[i]))<=1;
}
function shelfKit(role,level){return role==='miner'?level<15?shelfKits.falcon:shelfKits.eagle:level<15?shelfKits.stiletto:shelfKits.sabre}
function shelfFreight(slot,capacity,outbound){
 const names=outbound?['Cardamine','Alien Organisms']:castawayFreight;
 const name=names[hash('Gloaming manifest '+slot)%names.length];
 return {[name]:4+hash('Gloaming crates '+slot)%Math.max(1,capacity-3)};
}
function buildShelfPilot(role,level,slot,area,pos){
 const kit=shelfKit(role,level),hull=U.ships.find(h=>h.registry===kit.hull),gun=name=>U.guns.findIndex(w=>w.registry===name);
 const e=makeEnemy(pos,false,slot,{model:hull.model}),difficulty=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const hp=Math.round(kit.hp*kit.armor*.04*difficulty),shield=Math.round(kit.shield*.15*difficulty);
 const names={scout:'Castaway sounder',guard:'Glass Hollow guard',trader:'Shelf packet',miner:'Gas guild wing',patrol:'Castaway watch'};
 const cargo=role==='trader'?shelfFreight(slot,hull.cargo,area.id==='berth'):{};
 return Object.assign(e,{name:names[role]+' '+(slot+1),kind:'traffic',shelfRole:role,shelfLevel:level,shelfSlot:slot,shelfArea:area.id,
  shelfLeg:0,model:hull.model,hullIndex:U.ships.indexOf(hull),vesselClass:hull.name,faction:role==='miner'?'Gas Miners Guild':'Outcasts',
  health:hp,maxHealth:hp,shield,maxShield:shield,shieldType:kit===shelfKits.stiletto?'Positron':'Graviton',gunSlots:kit.guns.length,
  gunIndex:gun(kit.guns[0]),gunLoadout:kit.guns.map(gun),turretLoadout:[gun(kit.turret)],fitClass:10,cargo,pace:100,
  launcherIndex:U.secondaries.findIndex(w=>w.registry===kit.launcher),disruptorIndex:U.secondaries.findIndex(w=>w.registry===kit.disruptor),
  missileStock:kit===shelfKits.stiletto?8:20,disruptorStock:5,mineStock:20,mineDelay:8,cmStock:20,
  shelfMineType:kit.mine,aggressed:false,retaliating:false,laneTarget:null});
}
function shelfPilotTarget(e){
 const foes=world.filter(q=>q.shelfRole&&!q.dead&&!q.docked&&q.faction!==e.faction&&dist(q.pos,e.pos)<1350);
 return nearest(foes,e.pos)||null;
}
function sailShelfPilot(e,dt){
 const area=shelfAreaById.get(e.shelfArea);
 if(e.shelfReverse!=null&&area?.segments){
  const ends=area.segments,dir=e.shelfReverse?-1:1,line=ends[e.shelfLeg],endpoint=line[dir<0?0:1];
  const heading=V.mul(V.sub(line[1],line[0]),dir),basis=V.basis(Math.atan2(heading[0],heading[2]));
  const goal=mountToWorld(shelfPathSeats[e.shelfSeat||0],endpoint,basis,1);
  if(dist(e.pos,goal)>500){
   updateNpcRoute(e,dt,{id:area.id+'/'+e.shelfLeg+'/'+dir,pos:goal,r:0,offLane:true,escortCheckpoint:true});
   return true;
  }
  if(e.shelfRole==='trader'){delete e.shelfReverse}
  else{e.shelfLeg=(e.shelfLeg+dir+ends.length)%ends.length;return true}
 }
 if(e.shelfRole==='trader'){
  const hub=world.find(q=>q.shelfBerth);
  if(!hub)return false;
  if(e.routePrevious===hub.id){
   e.shelfOutbound=true;e.routePrevious=null;
  }
  if(!e.shelfOutbound){e.routeDestination=hub.id;updateNpcRoute(e,dt,hub);return true}
  const south=area.id==='south'||area.id==='south trade'||area.id==='berth'&&e.shelfSlot%2;
  const fold=laneRoutePort(south?'hole:Sigma-19':'hole:Omicron Alpha');
  holdHoleTerminal(fold,e.pos);
  e.routeDestination=fold.id;
  const range=dist(e.pos,fold.pos);
  if(range<165){
   if(steerPatrol(e,fold.pos,155,dt)){e.dead=true;burst(fold.pos,'#a7d8cb',12,25);soundAt('jump',fold.pos,{transit:'hole'})}
  }else steerShelfShip(e,fold.pos,dt,165,fold);
  return true;
 }
 if(area.segments){
  const ends=area.segments,goal=ends[e.shelfLeg%ends.length][1];
  if(steerShelfShip(e,goal,dt,135))e.shelfLeg=(e.shelfLeg+1)%ends.length;
 }else{
  const anchor=e.shelfHome||e.home||e.pos;
  const a=(e.shelfLeg+e.shelfSlot)*2.4,goal=V.add(anchor,[920*Math.cos(a),130*Math.sin(a*1.7),920*Math.sin(a)]);
  if(steerShelfShip(e,goal,dt,e.shelfRole==='guard'?72:112))e.shelfLeg++;
 }
 return true;
}
function steerShelfShip(e,goal,dt,speed,destination=null){
 const delta=V.sub(goal,e.pos),range=V.len(delta);if(range<70)return true;
 const bypass=npcSceneryDetour(e,destination||{id:-1},V.mul(delta,1/range),range);
 steerPatrol(e,bypass?V.add(e.pos,V.mul(bypass,300)):goal,speed,dt);return false;
}
function shelfEncounterSize(role,random=Math.random){
 if(role==='trader')return 1;
 if(role==='scout')return random()<3/7?1:2;
 return (role==='guard'?2:3)+(random()<.5?0:1);
}
function launchShelfEncounter(area,role,slots,state,center=flight.pos){
 const count=shelfEncounterSize(role);
 if(count>slots)return;
 const az=Math.random()*Math.PI*2;
 const obstacles=world.filter(q=>!q.dead&&(q.kind==='rock'||q.kind==='station'||q.kind==='planet'||q.destination||q.shelfRole));
 let lead,positions,away;
 for(let attempt=0;attempt<24&&!lead;attempt++){
  const a=az+attempt*2.4,radius=960+(attempt%4)*110;
  const candidate=V.add(center,[Math.cos(a)*radius,230*Math.sin(a*1.3),Math.sin(a)*radius]);
  if(!inShelfArea(area,candidate))continue;
  away=V.unit(V.sub(candidate,center));const side=V.unit(V.cross([0,1,0],away));
  positions=Array.from({length:count},(_,i)=>V.add(candidate,V.add(V.mul(side,i%2?65:-65*i/2),V.mul(away,i*43))));
  if(positions.some(pos=>obstacles.some(q=>dist(q.pos,pos)<q.r+85)))continue;
  lead=candidate;
 }
 if(!lead)return;
 const raidGroup='shelf/'+state.next;
 let leg=0;
 if(area.segments){const gaps=area.segments.map(([a,b])=>segmentGap(a,b,lead));leg=gaps.indexOf(Math.min(...gaps))}
 for(let i=0;i<count;i++){
  const pos=positions[i];
  const level=area.level-(i&&role!=='scout'?1:0),e=buildShelfPilot(role,level,state.next++,area,pos);
  e.raidGroup=raidGroup;e.shelfLeg=leg;e.shelfHome=lead.slice();e.shelfOutbound=role==='trader'&&area.id==='berth';
  e.yaw=Math.atan2(-away[0],-away[2]);e.vel=V.mul(away,-90);
 }
 return count;
}
function updateShelfTraffic(dt){
 if(p.system!=='Omicron Beta'||!p.shelfWorksChart||p.port||p.mission||transit||warp||flight.sequence)return false;
 const state=p.shelfTraffic??={next:p.shelfTrafficSerial||0,wait:{}},ships=world.filter(e=>e.shelfRole&&!e.dead);
 for(const e of ships){if(dist(flight.pos,e.pos)>17000&&!e.docked)e.dead=true;else if(!e.docked)layPatrolMine(e,dt,e.shelfMineType)}
 if(state.heartbeat!=null){
  updateRegionalPopulation(shelfPopulationZones,state,'heartbeat',dt,drawShelfPopulation);
  p.shelfTrafficSerial=state.next;
  return true;
 }
 // Preserve the per-area clocks of pilots saved before this survey until they depart.
 for(const area of shelfZones){
  if(!inShelfArea(area,flight.pos))continue;
  const local=ships.filter(e=>!e.dead&&!e.docked&&dist(e.pos,flight.pos)<=4200),engaged=local.filter(e=>isHostile(e)||e.shelfRole==='miner'&&local.some(q=>q.faction!==e.faction));
  const wait=(state.wait[area.id]??area.repop)-dt;
  if(wait>0){state.wait[area.id]=wait;continue}
  state.wait[area.id]=engaged.length?area.relief:area.repop;
  let roll=Math.random(),role=null;
  for(const [candidate,chance] of area.odds){roll-=chance;if(roll<0){role=candidate;break}}
  if(!role||area.segments&&local.some(e=>e.shelfArea===area.id))continue;
  const room=area.density-local.length,battle=role==='trader'?room:area.limit-engaged.length;
  launchShelfEncounter(area,role,Math.min(room,battle),state);p.shelfTrafficSerial=state.next;
  // A new formation counts against overlapping zones on this same tick.
  for(const e of world)if(e.shelfRole&&!e.dead&&!ships.includes(e))ships.push(e);
 }
 return true;
}
function saveShelfTraffic(){
 const state=p.shelfTraffic;if(!state)return;
 if(p.system!=='Omicron Beta'||p.port){delete p.shelfTraffic;return}
 state.ships=world.filter(e=>e.shelfRole&&!e.dead).map(e=>({...combatShipSnapshot(e),role:e.shelfRole,slot:e.shelfSlot,level:e.shelfLevel,raidGroup:e.raidGroup,
  area:e.shelfArea,leg:e.shelfLeg,shelfReverse:e.shelfReverse,shelfSeat:e.shelfSeat,home:e.shelfHome,outbound:e.shelfOutbound,cargo:{...e.cargo},missileStock:e.missileStock,mineStock:e.mineStock,
  mineDelay:e.mineDelay,aggressed:e.aggressed,retaliating:e.retaliating,port:e.npcPort?{...e.npcPort,port:undefined,berthRoute:e.npcPort.berthRoute?{...e.npcPort.berthRoute,frame:undefined}:undefined}:null}));
 state.mines=world.filter(e=>e.shelfMine&&!e.dead).map(e=>({type:e.shelfMine,slot:e.shelfOwner,...mineFlightRecord(e)}));
}
function restoreShelfTraffic(restore,arrival){
 const state=p.shelfTraffic;if(!state)return;
 if(p.system!=='Omicron Beta'||!restore||arrival||p.port){delete p.shelfTraffic;return}
 const hub=world.find(e=>e.shelfBerth);if(!hub)return;
 for(const {role,slot,level,area,leg,home,outbound,port,...data} of state.ships||[]){
  const zone=shelfAreaById.get(area);if(!zone||!data.pos?.every(Number.isFinite))continue;
  const e=Object.assign(buildShelfPilot(role,level,slot,zone,data.pos),data,{shelfLeg:leg,shelfHome:home,shelfOutbound:outbound});
  if(port){
   e.npcPort={...port,port:hub.id};portQueueTicket=Math.max(portQueueTicket,port.ticket||0);
   if(port.berthRoute)e.npcPort.berthRoute={...port.berthRoute,frame:berthFrame(hub)};
   e.docked=port.phase==='docked'||port.phase==='launchqueue';
   if(['launch','approach'].includes(port.phase))reserveShutters(hub,Math.max(0,port.duration-port.age));
  }
 }
 for(const m of state.mines||[]){const spec=Hardware.mine.find(s=>s.id===m.type);if(spec)restorePatrolMine(spec,m,m.slot,true)}
}
