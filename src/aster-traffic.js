'use strict';

const asterCarriers=['Kishiro Technologies','Synth Foods','Samura Industries','Universal Shipping'];
// Registry goods in the four commodities_per_faction lists, in donor order.
const asterFreightGoods=[
 'Basic Alloy|Beryllium|Boron|Cobalt|Construction Machinery|Consumer Goods|Diamonds|Engine Components|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Mining Machinery|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Hull Panels|Super Alloy|Superconductors|Water',
 'Engine Components|Fertilizer|Food Rations|H-Fuel|Hydrocarbons|Luxury Consumer Goods|Luxury Food|Mining Machinery|Niobium|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Super Alloy|Superconductors|Water',
 'Alien Organisms|Basic Alloy|Boron|Construction Machinery|Consumer Goods|Diamonds|Engine Components|Fertilizer|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Luxury Food|Mining Machinery|MOX|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Light Arms|Silver|Super Alloy|Superconductors|Toxic Waste|Water',
 'Alien Organisms|Basic Alloy|Boron|Construction Machinery|Consumer Goods|Copper|Diamonds|Engine Components|Fertilizer|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Mining Machinery|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Light Arms|Silver|Super Alloy|Superconductors|Water'
].map(goods=>goods.split('|'));
const asterWingFitting={hull:'Startracker',frame:1800,armor:1.601613,shield:821,type:'Graviton',guns:[['Flashpoint',2],['Heavy Starbeam',1]],noDisruptor:true,mines:0};
const asterFreightSeats=[[25,-50,38],[-25,-50,37],[74,0,13]];
const asterTradeCenter=asterPoint([-5252,0,16564]),asterTradeYaw=14*Math.PI/180;
function insideAsterTrade(pos){
 const [x,y,z]=V.sub(pos,asterTradeCenter),c=Math.cos(asterTradeYaw),s=Math.sin(asterTradeYaw);
 return Math.abs(x*c-z*s)<=260&&Math.abs(y)<=260&&Math.abs(x*s+z*c)<=19010;
}
function asterLaneEnd(south,gateward){
 const name=(south?'gate:Colorado':'gate:Shikoku')+' → Ames Research Station';
 const start=world.find(e=>e.laneRoute===name&&e.laneForward);
 return gateward?start:getE(start?.mate);
}
function asterTradeLeader(e){return world.find(q=>q.asterTrade&&q.asterGroup===e.asterGroup&&!q.dead)}
function asterPlayerSeat(e){return e.asterDouble?[26,50,-13]:[55,-40,-80]}
function createAsterTrader(fleet,role,slot,group,double,outbound,pos){
 const faction=asterCarriers[fleet],carrier=role==='transport';
 let e;
 if(carrier){
  const gun=U.guns.findIndex(w=>w.registry==='Freight train turret'),aft=U.guns.findIndex(w=>w.registry==='Transport U3 turret');
  const health=Math.round(120*(prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1));
  const seed=hash(faction+'/'+group+'/'+slot),goods=asterFreightGoods[fleet];
  e=add('traffic','',pos,{model:Models.names.indexOf('Four-pod Transport'),hullIndex:U.ships.findIndex(h=>h.registry==='Humpback'),
   scale:18,r:59,vesselClass:'Four-pod Transport',mooring:'medium',personality:'merchant',health,maxHealth:health,shield:0,maxShield:0,shieldType:'Unshielded freight frame',
   gunSlots:0,fitClass:5,gunIndex:gun,gunLoadout:[],turretLoadout:[gun,gun,gun,gun,aft],launcherIndex:null,disruptorIndex:null,disruptorStock:0,missileStock:0,cmStock:0,mineStock:0,
   cargo:{[goods[seed%goods.length]]:64+seed%129},t0:slot,slow:0,fire:2});
 }else e=fitSaffronFighter('company',faction,pos,slot,role==='escort'?saffronFittings.company:asterWingFitting);
 return Object.assign(e,{asterTrade:role,asterGroup:group,asterSlot:slot,asterSerial:group*4+slot,asterDouble:double,asterOutbound:outbound,asterLeg:'south',faction,pilotLevel:role==='wing'?7:8,
  name:faction+' '+(carrier?'transport':'escort')+' '+(group+1)+'–'+(slot+1)});
}
function spawnAsterTrade(state,capacity){
 const pick=Math.random(),fleet=pick<.26?0:pick<.42?1:pick<.68?2:3,double=Math.random()>=5/8,outbound=Math.random()<.5;
 const roles=double?['transport','transport']:['transport'];
 if(Math.random()<.5)roles.push('escort');
 const wings=Math.floor(Math.random()*(double?2:3));for(let i=0;i<wings;i++)roles.push('wing');
 if(roles.length>capacity)return;
 const entry=asterLaneEnd(true,!outbound),exit=asterLaneEnd(true,outbound);
 if(!entry||!exit||entry.gridRings.some(id=>laneOffline(getE(id))))return;
 const axis=V.unit(V.sub(exit.pos,entry.pos)),length=dist(entry.pos,exit.pos);
 // Start the traffic already on the lane. File the hulls through the common
 // ring centre with enough separation for the largest frame during deceleration.
 const along=clamp(V.dot(V.sub(flight.pos,entry.pos),axis)-1300,1100,length-900);
 const group=state.next++;
 let leadAge;
 for(const [slot,role] of roles.entries()){
  const e=createAsterTrader(fleet,role,slot,group,double,outbound,entry.pos.slice());
  e.yaw=Math.atan2(axis[0],axis[2]);e.pitch=0;e.vel=V.mul(axis,80);
  startNpcLane(e,entry,exit);
  const lane=e.npcLane;
  if(!slot){
   let low=0,high=lane.duration;
   for(let i=0;i<20;i++){
    const t=(low+high)/2,point=npcLanePose(lane,t).pos;
    if(V.dot(V.sub(point,entry.pos),axis)<along)low=t;else high=t;
   }
   leadAge=Math.max((low+high)/2,1.5*(roles.length-1));
  }
  lane.age=leadAge-1.5*slot;Object.assign(e,npcLanePose(lane,lane.age));
 }
}
function updateAsterTrade(dt){
 if(!chartedAster()||p.port||p.mission||warp||transit&&!transit.lane||flight.sequence||!insideAsterTrade(flight.pos))return false;
 const state=p.asterTraffic??={wait:15,next:0};state.wait-=dt;
 if(state.wait<=0){
  state.wait=15;
  const occupied=world.filter(e=>isFlightVessel(e)&&dist(e.pos,flight.pos)<3000).length;
  if(occupied<6&&Math.random()<.33)spawnAsterTrade(state,6-occupied);
 }
 return true;
}
function asterTradeGate(e){return laneRoutePort(e.asterOutbound?'gate:Colorado':'gate:Shikoku')}
function flyAsterTrade(e,dt){
 const gate=asterTradeGate(e),south=e.asterLeg==='south',cross=e.asterLeg==='cross';
 const end=south?asterLaneEnd(true,e.asterOutbound):asterLaneEnd(false,true);
 let target=gate;
 if(south||e.asterLeg==='north'){
  if(dist(e.pos,end.pos)<110){
   e.asterLeg=south&&!e.asterOutbound?'cross':'gate';
   return;
  }
  // A disabled ring released this ship early. Continue to the next healthy
  // ring in the same direction, or finish off-lane if there is none left.
  const ids=end.gridRings,axis=V.unit(V.sub(end.pos,getE(end.mate).pos));
  target=ids.map(getE).filter(r=>V.dot(V.sub(r.pos,e.pos),axis)>-12&&!laneOffline(r))
   .sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0]||end;
  if(target!==end&&dist(e.pos,target.pos)<22&&startNpcLane(e,target,end))return;
 }else if(cross){
  target=asterLaneEnd(false,false);
  if(dist(e.pos,target.pos)<22){
   e.asterLeg='north';
   if(!laneOffline(target))startNpcLane(e,target,end);
   return;
  }
 }else if(dist(e.pos,gate.pos)<22){
  e.dead=true;releasePatrolLeader(e);return;
 }
 const distance=dist(e.pos,target.pos),leader=asterTradeLeader(e);
 let point=target.pos;
 if((cross||e.asterLeg==='gate')&&leader!==e&&leader?.asterLeg===e.asterLeg&&!leader.npcLane&&distance>400&&dist(leader.pos,point)>380){
  const seat=e.asterDouble&&e.asterSlot===1?[0,-50,-300]:asterFreightSeats[e.asterSlot-(e.asterDouble?2:1)]||asterFreightSeats[0];
  point=mountToWorld(seat,leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1);
 }
 const direction=V.unit(V.sub(point,e.pos));
 const avoid=npcSceneryDetour(e,target,direction,dist(e.pos,point));
 const course=avoid?V.add(e.pos,V.mul(avoid,160)):point;
 e.cruise=!avoid&&!e.cruiseDisabled&&distance>650;
 const speed=e.cruise?565:90;
 steerPatrol(e,course,point===target.pos?speed:Math.min(speed*1.2,V.len(leader.vel)+dist(e.pos,point)*.8),dt);
}
function saveAsterTrade(){
 if(!chartedAster())return;
 const damaged=world.filter(e=>e.gridRings&&e.laneHull!=null&&e.laneHull<180);
 if(!p.asterTraffic&&!damaged.length)return;
 const state=p.asterTraffic??={wait:15,next:0};
 state.rings=damaged.map(e=>({key:gridKey(e),hull:e.laneHull,remaining:Math.max(0,(e.disabledUntil||0)-simTime)}));
 const followed=getE(transit?.formation??(flight.autoMode==='formation'?flight.auto:null));
 state.follow=followed?.asterTrade?[followed.asterGroup,followed.asterSlot]:null;
 state.coupled=!!(state.follow&&transit?.formation);
 state.ships=world.filter(e=>e.asterTrade&&!e.dead).map(e=>{
  const lane=e.npcLane;
  return {...combatShipSnapshot(e),fleet:asterCarriers.indexOf(e.faction),role:e.asterTrade,slot:e.asterSlot,group:e.asterGroup,double:e.asterDouble,outbound:e.asterOutbound,
   asterLeg:e.asterLeg,cargo:{...npcCargo(e)},cargoAge:e.cargoAge,retaliating:e.retaliating,aggressed:e.aggressed,fleeing:e.fleeing,cruise:e.cruise,mineStock:e.mineStock,mineDelay:e.mineDelay,
   npcLane:lane?{...lane,entry:gridKey(getE(lane.entry)),exit:gridKey(getE(lane.exit))}:null};
 });
 state.mines=world.filter(e=>e.asterMine&&!e.dead).map(e=>({serial:e.asterOwner,damageOwner:e.damageOwner,pos:e.pos,vel:e.vel,life:e.life,safe:Math.max(0,e.safeUntil-simTime)}));
}
function restoreAsterTrade(restore,arrival){
 const state=p.asterTraffic;if(!state)return;
 if(!chartedAster()||arrival||!restore){delete p.asterTraffic;return}
 for(const {key,hull,remaining} of state.rings||[]){
  const ring=gridRing(key);if(ring){ring.laneHull=hull;ring.disabledUntil=remaining>0?simTime+remaining:0}
 }
 for(const {fleet,role,slot,group,double,outbound,npcLane,...data} of state.ships||[]){
  const e=createAsterTrader(fleet,role,slot,group,double,outbound,data.pos);
  Object.assign(e,data);
  if(npcLane){
   const entry=gridRing(npcLane.entry),exit=gridRing(npcLane.exit);
   if(entry&&exit)e.npcLane={...npcLane,entry:entry.id,exit:exit.id};
  }
 }
 const mine=Hardware.mine.find(m=>m.id==='mooring');
 for(const m of state.mines||[])patrolMine(mine,m.pos,m.vel,m.life,m.safe,m.serial,'aster',m.damageOwner);
}
function resumeAsterFormation(){
 const s=p.asterTraffic;if(!s?.follow)return;
 const e=world.find(q=>q.asterGroup===s.follow[0]&&q.asterSlot===s.follow[1]);
 if(!e||isHostile(e))return;
 if(s.coupled&&e.npcLane)coupleFormation(e,getE(e.npcLane.entry));
 else {flight.auto=e.id;flight.autoMode='formation';focusId=e.id}
}
