'use strict';

const badlandsCallSeconds={ambush:5.92,mend:5.68,suitcase:8.72,clear:7.60,selvedge:8.08,third:5.28,berth:8.64};
const selvedgeNames=['Selvedge One','Selvedge Two · lane control','Selvedge Three','Selvedge Four'];
const badlandsSlots=[[0,0,0],[-45,0,14],[45,0,14],[-90,0,26],[90,0,26]];
function selvedgeLoadout(heavy){
 const gun=U.guns.findIndex(g=>g.registry==='Vengeance Mk III');
 const launcherIndex=U.secondaries.findIndex(a=>a.registry==='Slingshot');
 const hullIndex=U.ships.findIndex(h=>h.registry===(heavy?'Defender':'Patriot')),gunSlots=heavy?4:3;
 return {hullIndex,gunSlots,gunIndex:gun,gunLoadout:Array(gunSlots).fill(gun),launcherIndex,missileStock:5,cmStock:20,disruptorStock:0,
  mineStock:heavy?20:5,torpedoStock:heavy?2:0,vesselClass:heavy?'Vigil heavy fighter':'Concord light fighter'};
}
function buildBadlandsWatch(s){
 const watch=surveyFormation([25592,0,73980],[-.35,0,.85,0]),guard=selvedgeLoadout(true);
 const freshWatch=!expeditionShip('selvedge0');
 for(const [i,name] of selvedgeNames.entries()){
  const pos=watch.position(badlandsSlots[i]);
  rescueActor('selvedge'+i,name,U.ships[guard.hullIndex].model,pos,450,false,{...guard,yaw:watch.yaw,pitch:watch.pitch,watchSlot:i,watchPost:pos});
 }
 if(s.vigilFold){
  rescueActor('striderFighter','Captain Strider',U.ships[guard.hullIndex].model,slateSurveyPoint(26169,248,74510),480,false,guard);return;
 }
 if(freshWatch)for(const mine of s.vigilAmbush.mines||[])addBadlandsMine(mine);
 if(s.phase!=='ambush')return;
 const wing=surveyFormation([15570,300,81822],[.2983,-.0487,.9427,.1411]),patrol=selvedgeLoadout(false);
 for(const [i,slot] of badlandsSlots.entries()){
  rescueActor('watch'+i,'Border picket '+(i+1),U.ships[patrol.hullIndex].model,wing.position(slot),235,true,{...patrol,passSlot:i,yaw:wing.yaw,pitch:wing.pitch});
 }
}
function addBadlandsMine({key,pos,vel,life,arm}){
 return add('mine','Picket proximity mine',pos.slice(),{owner:'npc',badlandsMine:key,vel:vel.slice(),scale:1.8,r:4,life,
  mineSpec:Hardware.mine[0],armedAt:simTime+arm});
}
function saveBadlandsStores(s){
 s.vigilAmbush.mines=world.filter(e=>e.badlandsMine&&!e.dead).map(e=>({key:e.badlandsMine,pos:e.pos.slice(),vel:e.vel.slice(),life:e.life,arm:Math.max(0,e.armedAt-simTime)}));
}
function badlandsOrders(s){
 const r=s.vigilAmbush;
 if(s.phase==='ambush')return [r.heard.includes('ambush')?'Destroy the five fighters guarding the exit.':'Stay with your wing at the exit.',
  r.outside?'Return within three kilometres of Kade.':(5-expeditionHostiles().length)+' of 5 fighters cleared'];
 if(s.phase==='regroup')return ['Rejoin Kade and Ward.','The repair berth is on the far side of the field.'];
 if(s.phase==='approach')return ['Fly to the Badlands repair berth.',r.near?'Listen for Selvedge Two on the approach frequency.':'Watch for the red lamps inside the rock.'];
 return ['Dock at the lower repair berth.','Selvedge Two has opened the landing lights.'];
}
function moveBadlandsPilot(e,s,dt){
 if(e.launcherIndex!=null)e.rackFeed=Math.max(0,(e.rackFeed||0)-dt);
 if(e.watchSlot!=null){
  if(dist(e.pos,e.watchPost)>10)steerPatrol(e,e.watchPost,85,dt);
  else e.vel=[0,0,0];
  return true;
 }
 if(s.phase==='ambush'){
  const hole=rescueMouth('entry'),d=dist(e.pos,hole.pos);
  if(e.expeditionFoe&&e.mineStock){
   const behind=V.sub(flight.pos,e.pos),range=V.len(behind),axis=V.basis(e.yaw,e.pitch,e.roll)[2];
   if(s.vigilAmbush.clock>=(e.nextMine??8)&&range>52&&range<155&&V.dot(axis,behind)<-.72*range){
    const spec=Hardware.mine[0];e.mineStock--;e.nextMine=s.vigilAmbush.clock+12;
    const pos=V.sub(e.pos,V.mul(axis,18)),vel=V.add(V.mul(e.vel,.3),V.mul(axis,-45));
    addBadlandsMine({key:e.expeditionRole+'/'+e.mineStock,pos,vel,life:spec.lifetime,arm:spec.arming});soundAt('mine',pos);
   }
  }
  if(d>1000){
   const to=V.unit(V.sub(e.pos,hole.pos));steerPatrol(e,V.add(hole.pos,V.mul(to,650)),e.expeditionFoe?305:330,dt);return true;
  }
  // When a pilot leaves the fight the picket remains on its assigned side of the hole.
  if(dist(flight.pos,hole.pos)>1600&&!rescueVictim(e)){e.vel=V.mul(e.vel,Math.exp(-3*dt));return true}
  return false;
 }
 if(s.vigilAmbush.near){
  const port=laneRoutePort('Buffalo Base'),basis=berthFrame(port).basis;
  const at=mountToWorld([e.expeditionRole==='kade'?-90:90,45,790],port.pos,basis,1);
  steerPatrol(e,at,320,dt);return true;
 }
 followWingSlot(e,dt,e.expeditionRole==='kade'?[-45,0,-14]:[45,0,-14]);return true;
}
function holdBadlandsBerth(s,port){
 const r=s.vigilAmbush;
 if(s.phase==='ambush'||s.phase==='regroup'){
  flight.auto=null;notify(badlandsOrders(s)[0]);return true;
 }
 if(!inInteractionRange(port,flight.pos))return false;
 const ready=['kade','ward'].every(role=>dist(expeditionShip(role).pos,port.pos)<950);
 if(s.phase==='berth'&&ready)return false;
 if(!r.waiting)notify('Hold for the repair berth clearance.');
 r.waiting=true;flight.auto=null;flight.throttle=0;flight.charge=0;flight.cruise=false;save();return true;
}
function updateBadlandsWatch(s,dt){
 if(mode!=='flight'||transit)return;
 const r=s.vigilAmbush,port=laneRoutePort('Buffalo Base'),kade=expeditionShip('kade');
 r.clock+=dt;
 if(s.phase==='ambush'){
  if(r.clock>=2)queueFlightOrders(r,'ambush');
  const outside=kade&&dist(flight.pos,kade.pos)>3000;
  if(outside&&!r.outside)notify('Return to Kade at the debris passage.');
  r.outside=!!outside;
  if(!expeditionHostiles().length){queueFlightOrders(r,'ambush','mend');rescuePhase('regroup')}
 }
 if(s.phase==='regroup'&&r.heard.includes('mend')){
  for(const role of ['kade','ward']){
   const pilot=expeditionShip(role);pilot.health=Math.min(pilot.maxHealth,pilot.health+.7*pilot.maxHealth);
  }
  queueFlightOrders(r,'suitcase');rescuePhase('approach');
 }
 if(s.phase==='approach'&&!r.near&&dist(flight.pos,port.pos)<=3500){
  r.near=true;queueFlightOrders(r,'clear','selvedge','third');save();
 }
 playFlightOrders(r,rescueTalk,badlandsCallSeconds);
 if(s.phase==='approach'&&r.heard.includes('third')){queueFlightOrders(r,'berth');rescuePhase('berth')}
 if(r.waiting&&s.phase==='berth'&&['kade','ward'].every(role=>dist(expeditionShip(role).pos,port.pos)<950)){
  delete r.waiting;if(inInteractionRange(port,flight.pos))maneuver('dock',port);save();
 }
}

function visitBadlandsQuay(port,r,basis,t=worldClock){
 r.mesh('badlands-repair-rock',Landmarks.badlandsRock,port.pos,1,basis,19);
 r.mesh('badlands-machine-shop',Landmarks.badlandsRepairQuay,port.pos,1,basis,17);
 if(r.glow)for(const side of [-1,1])for(let i=0;i<7;i++){
  const at=mountToWorld([side*33,-8,-146-i*12],port.pos,basis,1);
  r.glow(at,'#ff4633',1.3+.55*Math.max(0,Math.cos(t*2+i*.7)));
 }
 const slew=V.basis(.37*Math.sin(.16*t)).map(axis=>worldWeaponAxis(axis,basis));
 r.mesh('badlands-crane',Landmarks.badlandsHoist,mountToWorld([52,64,-185],port.pos,basis,1),1,slew,17);
}

const foldCallSeconds={package:4.56,away:7.84,brim:4.80,dish:8.16,passage:7.68,collector:5.76,silence:4.64,lowEnd:5.36,lowLight:4.48};
function badlandsFoldOrders(s){
 if(s.phase==='start')return ['Join Strider’s flight outside the repair berth.','Four watch fighters are leaving with the captain.'];
 if(s.phase==='open')return ['Enter the inner Badlands fold.','The far end is five kilometres below this one.'];
 return ['Take Kade and Ward to the inner fold.',s.vigilFold.waiting?'Holding at the fold for Kade.':'Strider is taking Selvedge flight to collect his cruisers.'];
}
function updateBadlandsFold(s,dt){
 const r=s.vigilFold,hole=rescuePortal();if(mode!=='flight'||transit)return;
 r.clock+=dt;
 if(r.clock>=7)queueFlightOrders(r,'package','away','brim');
 if(s.phase==='start'&&r.heard.includes('brim')){
  r.splitAt=r.clock;rescuePhase('course');
 }
 if(r.splitAt!=null&&r.clock-r.splitAt>=5)queueFlightOrders(r,'dish','passage','collector','silence');
 if(r.splitAt!=null&&dist(hole.pos,flight.pos)<=4000&&r.heard.includes('silence'))queueFlightOrders(r,'lowEnd');
 playFlightOrders(r,rescueTalk,foldCallSeconds);
 if(s.phase!=='open'&&r.heard.includes('lowEnd'))rescuePhase('open');
 if(r.waiting&&s.phase==='open'&&vigilWingReady(hole)){
  delete r.waiting;if(inInteractionRange(hole,flight.pos))maneuver('dock',hole);save();
 }
}
function moveBadlandsFold(e,s,dt){
 const r=s.vigilFold,role=e.expeditionRole,watch=expeditionShip('selvedge0'),captain=expeditionShip('striderFighter');
 if(role==='kade'||role==='ward'){
  followWingSlot(e,dt,role==='kade'?[-45,0,-14]:[45,0,-14]);return true;
 }
 if(!watch||!captain)return false;
 if(r.splitAt==null){
  if(e===watch)steerPatrol(e,slateSurveyPoint(25755,-100,74230),115,dt);
  else{
   const slot=e===captain?4:e.watchSlot;
   followWingSlot(e,dt,[badlandsSlots[slot][0],0,-badlandsSlots[slot][2]],watch);
  }
  return true;
 }
 if(e===captain){
  const relay=slateSurveyPoint(-16419,0,75074),approach=V.unit(V.sub(laneRoutePort('Buffalo Base').pos,relay));
  steerPatrol(e,V.add(relay,V.mul(approach,900)),Math.min(680,105+36*(r.clock-r.splitAt)),dt);
 }else{
  const slot=badlandsSlots[e.watchSlot+1];followWingSlot(e,dt,[slot[0],0,-slot[2]],captain);
 }
 return true;
}
