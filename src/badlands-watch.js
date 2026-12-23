'use strict';

const badlandsCallSeconds={ambush:5.92,mend:5.68,suitcase:8.72,clear:7.60,selvedge:8.08,third:5.28,berth:8.64};
const selvedgeNames=['Selvedge One','Selvedge Two · lane control','Selvedge Three','Selvedge Four'];
const badlandsSlots=[[0,0,0],[-45,0,14],[45,0,14],[-90,0,26],[90,0,26]];
function selvedgeLoadout(heavy){
 const gun=U.guns.findIndex(g=>g.registry==='Vengeance Mk III');
 const launcherIndex=U.secondaries.findIndex(a=>a.registry==='Slingshot');
 const hullIndex=U.ships.findIndex(h=>h.registry===(heavy?'Defender':'Patriot')),gunSlots=heavy?4:3;
 return {hullIndex,gunSlots,gunIndex:gun,gunLoadout:Array(gunSlots).fill(gun),launcherIndex,missileStock:5,cmStock:20,disruptorStock:0,
  mineStock:heavy?20:5,torpedoStock:heavy?2:0,selvedgeTube:heavy,vesselClass:heavy?'Vigil heavy fighter':'Concord light fighter'};
}
function buildBadlandsWatch(s){
 if(s.vigilFold?.watchDeparted)return;
 const watch=surveyFormation([25592,0,73980],[-.35,0,.85,0]),guard=selvedgeLoadout(true);
 const freshWatch=!expeditionShip('selvedge0');
 for(const [i,name] of selvedgeNames.entries()){
  // The outbound watch assembles further out than its static post so
  // the inboard fighter can sweep past the rock as the leader turns.
  const pos=watch.position(badlandsSlots[i]);
  if(s.vigilFold)pos[0]-=90;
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
function addBadlandsMine({key,pos,vel,life,arm,damageOwner}){
 return add('mine','Picket proximity mine',pos.slice(),{owner:'npc',badlandsMine:key,damageOwner,vel:vel.slice(),scale:1.8,r:4,life,
  mineSpec:Hardware.mine[0],armedAt:simTime+arm});
}
function releaseBadlandsMine(e,r){
 if(e.expeditionFoe&&e.mineStock){
   const behind=V.sub(flight.pos,e.pos),range=V.len(behind),axis=V.basis(e.yaw,e.pitch,e.roll)[2];
   if(r.clock>=(e.nextMine??8)&&range>52&&range<155&&V.dot(axis,behind)<-.72*range){
    const spec=Hardware.mine[0];e.mineStock--;e.nextMine=r.clock+12;
    const pos=V.sub(e.pos,V.mul(axis,18)),vel=V.add(V.mul(e.vel,.3),V.mul(axis,-45));
    addBadlandsMine({damageOwner:combatAttackerId(e),key:e.expeditionRole+'/'+e.mineStock,pos,vel,life:spec.lifetime,arm:spec.arming});soundAt('mine',pos);
   }
  }
}
function saveBadlandsStores(r){
 r.mines=world.filter(e=>e.badlandsMine&&!e.dead).map(e=>({key:e.badlandsMine,damageOwner:e.damageOwner,pos:e.pos.slice(),vel:e.vel.slice(),life:e.life,arm:Math.max(0,e.armedAt-simTime)}));
}
function badlandsOrders(s){
 const r=s.vigilAmbush;
 if(r.waiting)return ['Landing queued. Hold for the wing and Selvedge Two.','Esc to cancel'];
 if(s.phase==='ambush'){
  const kade=expeditionShip('kade');
  if(r.outside&&kade){
   const gap=Math.ceil(dist(flight.pos,kade.pos));
   return ['Return within three kilometres of Kade.','Kade '+gap+' m · '+(flight.auto===kade.id&&flight.autoMode==='formation'?'Closing in formation.':'N → F4 to join formation.')];
  }
  const tally=(5-expeditionHostiles().length)+' of 5 cleared';
  if(!r.heard.includes('ambush'))return ['Stay with your wing at the exit.',tally];
  return ['Destroy the five fighters guarding the exit.',tally+' · '+rescueFireCue()];
 }
 if(s.phase==='regroup')return ['Rejoin Kade and Ward.','The repair berth is on the far side of the field.'];
 if(s.phase==='approach')return ['Fly to the Badlands repair berth.',r.near?'Listen for Selvedge Two on the approach frequency.':'N → F3 to request landing. Watch for the red lamps inside the rock.'];
 return ['Dock at the lower repair berth (N → F3).','Selvedge Two has opened the landing lights.'];
}
function clearBadlandsTraffic(e,start,dt){
 const ships=expeditionShips();
 if(dist(start,flight.pos)<90)ships.push({pos:flight.pos,r:pilotModelRadius()});
 separateCombatPass(e,start,dt,ships);
}
function flyBadlandsPass(e,point,dt){
 const start=e.pos,escort=!e.expeditionFoe;
 // The escorts share a firing solution but break above and below it.
 // Keep the weapon solution on the actual target in updateLocalWorld.
 const slot=escort?(e.expeditionRole==='kade'?0:1):e.passSlot;
 const aim=escort?V.add(point,[0,slot?40:-40,0]):point;
 flyCombatPass(e,aim,dt,slot);
 clearBadlandsTraffic(e,start,dt);
}
function moveBadlandsPilot(e,s,dt){
 if(e.watchSlot!=null){
  if(dist(e.pos,e.watchPost)>10)steerPatrol(e,e.watchPost,85,dt);
  else e.vel=[0,0,0];
  return true;
 }
 if(s.phase==='ambush'){
  const hole=rescueMouth('entry'),d=dist(e.pos,hole.pos);
  releaseBadlandsMine(e,s.vigilAmbush);
  if(d>1000){
   const start=e.pos,to=V.unit(V.sub(start,hole.pos));
   delete e.pass;
   steerPatrol(e,V.add(hole.pos,V.mul(to,650)),e.expeditionFoe?305:330,dt);
   clearBadlandsTraffic(e,start,dt);return true;
  }
  // When a pilot leaves the fight the picket remains on its assigned side of the hole.
  if(dist(flight.pos,hole.pos)>1600&&!rescueVictim(e)){e.vel=V.mul(e.vel,Math.exp(-3*dt));return true}
  return false;
 }
 const start=e.pos;
 if(s.vigilAmbush.near){
  const port=laneRoutePort('Buffalo Base'),basis=berthFrame(port).basis;
  const at=mountToWorld([e.expeditionRole==='kade'?-90:90,45,790],port.pos,basis,1);
  steerPatrol(e,at,320,dt);
 }else followWingSlot(e,dt,vigilEscortSlot(e.expeditionRole));
 clearBadlandsTraffic(e,start,dt);return true;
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
  if(!!outside!==!!r.outside){
   r.outside=!!outside;
   selectExpedition(r.outside);
   if(outside)notify('Return to Kade at the debris passage.');
  }else if(!outside&&target()?.expeditionFoe&&obj()!==target())selectExpedition(true);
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
 // Small, out-of-phase movements from the three fans in the drying room.
 for(let i=0;i<3;i++){
  const pitch=.12*Math.sin(1.68*t+i*2.1)+.046*Math.sin(3.13*t+i);
  const cloth=V.basis(0,pitch).map(axis=>worldWeaponAxis(axis,basis));
  r.mesh('badlands-washing-'+i,()=>Landmarks.badlandsWashing(i),mountToWorld([(i-1)*9.2,16.18,-176],port.pos,basis,1),1,cloth);
 }
 if(r.glow)for(const side of [-1,1])for(let i=0;i<7;i++){
  const at=mountToWorld([side*33,-8,-146-i*12],port.pos,basis,1);
  r.glow(at,'#ff4633',1.3+.55*Math.max(0,Math.cos(t*2+i*.7)));
 }
 const slew=V.basis(.37*Math.sin(.16*t)).map(axis=>worldWeaponAxis(axis,basis));
 r.mesh('badlands-crane',Landmarks.badlandsHoist,mountToWorld([52,64,-185],port.pos,basis,1),1,slew,17);
}

const foldCallSeconds={package:4.56,away:7.84,brim:4.80,dish:8.16,passage:7.68,collector:5.76,silence:4.64,lowEnd:5.36,lowLight:4.48,needle:5.44,quiet:7.44,scramble:6.08,unmask:4.32,blind:8.96,crossingBook:7.28,crossingNames:1.92,crossingBlank:5.92,oldPaint:5.92,permit:4.64,gauge:4.88,lampTest:7.60};
function badlandsFoldOrders(s){
 if(transit?.hole)return ['Crossing the inner fold.','Watch for the listening station below.'];
 if(s.phase==='start')return ['Await the departure orders.','Four watch fighters are leaving with the captain.'];
 if(s.phase==='open')return ['Enter the inner Badlands fold (N → F3).','The far end is five kilometres below this one.'];
 return ['Fly to the inner Badlands fold (N → F3).','Strider is taking Selvedge flight to collect his cruisers.'];
}
function striderWatchMember(e){
 return e&&(e.expeditionRole==='striderFighter'||(e.expeditionRole&&e.watchSlot!=null));
}
function updateStriderWatchLife(s,beats){
 const r=s.vigilFold;
 if(!beats||r.splitAt==null||r.watchDeparted)return;
 const captain=expeditionShip('striderFighter');
 if(!captain)return;
 const rate=surveyShipLifeRate(captain);
 if(rate<0){r.watchLife=50;return}
 r.watchLife=(r.watchLife??50)-rate*beats;
 if(r.watchLife>=0)return;
 r.watchLife=0;
 if(striderWatchMember(target())||(flight.autoMode==='formation'&&striderWatchMember(getE(flight.auto))))return;
 r.watchDeparted=true;
 for(const e of expeditionShips())if(striderWatchMember(e)){e.dead=true;delete s.ships[e.expeditionRole]}
 save();
}
function updateBadlandsFold(s,dt){
 const r=s.vigilFold,hole=rescuePortal();if(mode!=='flight'||transit)return;
 const previousBeat=Math.floor(r.clock);r.clock+=dt;
 updateStriderWatchLife(s,Math.floor(r.clock)-previousBeat);
 if(r.clock>=7)queueFlightOrders(r,'package','away','brim');
 if(s.phase==='start'&&r.heard.includes('brim')){
  r.splitAt=r.clock;rescuePhase('course');
 }
 // dst_sathole watches the pilot independently of the four-line satellite
 // briefing. Finish an active transmission before giving the mouth call.
 if(r.splitAt!=null&&dist(hole.pos,flight.pos)<4000&&!r.heard.includes('lowEnd')&&!r.calls.includes('lowEnd')){
  r.calls.splice(radio?.orderBook===r&&radio.flightOrder===r.calls[0]?1:0,0,'lowEnd');
  save();
 }
 if(r.splitAt!=null&&r.clock-r.splitAt>=5)queueFlightOrders(r,'dish','passage','collector','silence');
 playFlightOrders(r,rescueTalk,foldCallSeconds);
 if(s.phase!=='open'&&r.heard.includes('lowEnd'))rescuePhase('open');
 // Honor any F3 request held by an older pilot under the former escort rule.
 if(r.waiting){
  delete r.waiting;if(inInteractionRange(hole,flight.pos))maneuver('dock',hole);save();
 }
}
function moveBadlandsFold(e,s,dt){
 const r=s.vigilFold,role=e.expeditionRole,watch=expeditionShip('selvedge0'),captain=expeditionShip('striderFighter');
 if(role==='kade'||role==='ward'){
  if(!r.heard.includes('package')&&s.phase==='start'){e.vel=[0,0,0];return true}
  const start=e.pos;
  followWingSlot(e,dt,vigilEscortSlot(role));
  clearFoldWing(e,start,dt);return true;
 }
 if(!watch||!captain)return false;
 if(r.splitAt==null){
  if(e===watch)steerPatrol(e,slateSurveyPoint(25855,-100,74190),115,dt);
  else{
   const slot=e===captain?4:e.watchSlot;
   followWingSlot(e,dt,frostlineWingOffset(badlandsSlots[slot]),watch);
  }
  return true;
 }
 if(e===captain){
  const relay=world.find(q=>q.cressetRelay).pos,approach=V.unit(V.sub(laneRoutePort('Buffalo Base').pos,relay));
  const speed=Math.min(680,105+36*(r.clock-r.splitAt));
  if(!r.clearedQuay){
   // The direct turn from the assembly point to the relay cuts through the mining rock.
   // Drop the whole formation beneath the crane before laying in the westbound course.
   if(steerPatrol(e,slateSurveyPoint(25750,-490,74340),speed,dt)){r.clearedQuay=true;save()}
  }else steerPatrol(e,V.add(relay,V.mul(approach,1000)),speed,dt);
 }else{
  // The two pairs exchange sides as Strider takes point. Let each
  // fighter keep its lateral jets live through the change of leader.
  const start=e.pos;
  followWingSlot(e,dt,frostlineWingOffset(badlandsSlots[e.watchSlot+1]),captain);
  clearFoldWing(e,start,dt);
 }
 return true;
}
function clearFoldWing(e,start,dt,gate=null){
 // Measure closure against each moving neighbour. Braking against
 // world velocity instead would tear the wing apart at cruise speed.
 const neighbours=expeditionShips();
 neighbours.push(flight);
 if(gate)neighbours.push(gate);
 // Give the largest hulls and fixed platforms the final correction
 // when a fighter and a structure are in the same approach cone.
 neighbours.sort((a,b)=>(a.r||8)-(b.r||8));
 for(const other of neighbours){
  if(other===e)continue;
  const delta=V.sub(start,other.pos),d=V.len(delta);
  // Gate defenders remain outside the capture corridor. Cruiser
  // masts and bows can extend well past the hull's nominal radius.
  const buffer=other===gate?120:other.capital?vesselReach(other)+12:Math.max(28,(other.r||8)+18);
  if(d>buffer+50||d<.001)continue;
  const axis=V.mul(delta,1/d),closing=V.dot(V.sub(other.vel||[0,0,0],e.vel),axis);
  // After a reload into a tight formation, let a diverging pair
  // separate on their own bearings rather than reversing either.
  // A patrol may resume inside the old shared holding point. Allow
  // up to 54 m/s of separation there as the two flights regroup.
  const correction=closing-Math.max(gate?-18:0,d-buffer)*3;
  if(correction<=0)continue;
  e.vel=V.add(e.vel,V.mul(axis,correction));
  e.pos=V.add(e.pos,V.mul(axis,correction*dt));
 }
}

const arrayPhases=['start','reception','dish','challenge','scramble','confirmation'];
function arrayEngagement(phase){return arrayPhases.includes(phase)}
function arrayFix(){return slateSurveyPoint(62220,-4000,30000)}
function arrayObjective(s){
 if(s.phase==='start'||s.phase==='reception')return expeditionShip('kade');
 return expeditionShip('dish')||expeditionShips().find(e=>e.arrayAce&&isHostile(e))||expeditionShip('ward');
}
function arrayOrders(s){
 if(s.phase==='start'||s.phase==='reception')return ['Await Kade’s bearing.','Regroup outside the lower Badlands fold.'];
 if(s.phase==='dish')return ['Fly to the gas collector.','N → F2 to approach. The receiver shares its power plant.'];
 if(s.phase==='challenge')return ['Identify the listening station.','Monitor Kade’s frequency.'];
 if(s.phase==='confirmation')return ['Regroup with Kade and Ward.','Listen for confirmation from Ward.'];
 const count=expeditionShips().filter(e=>e.arrayAce).length;
 return [expeditionShip('dish')?'Destroy the wake-tracking receiver.':'Clear the remaining interceptors.',count+' of 6 interceptors left · '+rescueFireCue()];
}
function arrayFormationShip(role,name,formation,slot,hull,gear,extra={}){
 const e=rescueActor(role,name,U.ships[gear.hullIndex].model,formation.position(slot),hull,!!extra.arrayAce,
  {...gear,yaw:formation.yaw,pitch:formation.pitch,...extra});
 return e;
}
function buildBadlandsArray(s){
 const r=s.vigilArray;if(!r.deployed)return;
 if(!expeditionShip('strider'))for(const mine of r.mines||[])if(!world.some(e=>e.badlandsMine===mine.key&&!e.dead))addBadlandsMine(mine);
 const fleet=surveyFormation([60040,-400,19577],[.8,0,-.6,0]);
 const screen=selvedgeLoadout(false),heavy=selvedgeLoadout(true);
 for(const [i,role] of ['strider','tender'].entries()){
  const already=!!expeditionShip(role)||!!s.ships[role];
  const ship=rescueCruiser(role,i?'CNS Downriver':'CNS Greyfin',fleet.position(frostlineCruiserSeats[i]));
  if(ship&&!already){ship.yaw=fleet.yaw;ship.pitch=fleet.pitch}
 }
 for(const [i,slot] of frostlineCruiserSeats.slice(2).entries())
  arrayFormationShip('cruiserEscort'+i,'Greyfin escort '+(i+1),fleet,slot,285,screen,{arrayEscort:true,escortSlot:i,cloak:r.watchArrived?0:1});
 if(r.watchArrived){
  const wing=surveyFormation([60575,-300,18978],[.7,0,-.7,0]);
  for(const [i,name] of selvedgeNames.entries())arrayFormationShip('selvedge'+i,name,wing,badlandsSlots[i],450,heavy,{arrayEscort:true,watchSlot:i});
 }
 rescueActor('dish','Wake-tracking gas collector',0,arrayFix(),780,true,{vesselClass:'Tracking array',structure:true,rescueDish:true,arrayInstallation:true,r:62,scale:44,shield:180});
 for(const [i,d] of [100,-100].entries())rescueActor('battery'+i,'Collector gun platform '+(i+1),0,slateSurveyPoint(62220+d,-4000,30000+d),350,true,
  {vesselClass:'Defense platform',structure:true,yardBattery:true,arrayInstallation:true,blockadeFoe:true,r:22,scale:11,gunIndex:reliefGunIndex(true)});
 if(!r.sighted)return;
 const sentries=surveyFormation([63220,-3500,29000],[1,0,0,0]),gun=U.guns.findIndex(g=>g.name==='Ghost Current');
 const guns={...screen,gunIndex:gun,gunLoadout:[gun,gun,gun],launcherIndex:null,missileStock:0,torpedoStock:0};
 for(const [i,slot] of [...badlandsSlots,[-135,0,40]].entries())
  arrayFormationShip('screen'+i,'Receiver intercept '+(i+1),sentries,slot,275,guns,{arrayAce:true,passSlot:i,cloak:r.weapons?0:1});
}
function updateBadlandsArray(s,dt){
 if(mode!=='flight'||transit)return;
 const r=s.vigilArray;r.clock+=dt;
 if(!r.deployed&&r.clock>=8){
  r.deployed=r.clock;queueFlightOrders(r,'lowLight');rescuePhase('reception');
 }
 if(r.deployed&&!r.watchArrived&&r.clock-r.deployed>=2){
  r.watchArrived=r.clock;buildBadlandsArray(s);save();
 }
 if(r.watchArrived){
  for(const e of expeditionShips())if(e.arrayEscort&&e.escortSlot!=null)e.cloak=clamp(1-(r.clock-r.watchArrived)/1.2,0,1);
 }
 if(s.phase==='reception'&&r.heard.includes('lowLight'))rescuePhase('dish');
 if(s.phase==='dish'&&dist(flight.pos,arrayFix())<=6500){
  r.sighted=true;queueFlightOrders(r,'needle','quiet','scramble');rescuePhase('challenge');
 }
 if(s.phase==='challenge'&&r.heard.includes('scramble')){
  r.weapons=r.clock;
  rescuePhase('scramble');
 }
 if(r.weapons){
  for(const e of expeditionShips())if(e.arrayAce)e.cloak=clamp(1-(r.clock-r.weapons)/1.2,0,1);
  if(r.clock-r.weapons>=2)queueFlightOrders(r,'unmask');
 }
 if(s.phase==='scramble'&&!expeditionShip('dish')&&!expeditionShips().some(e=>e.arrayAce)){
  r.cleared=r.clock;rescuePhase('confirmation');
 }
 if(s.phase==='confirmation'&&r.clock-r.cleared>=2)queueFlightOrders(r,'blind');
 playFlightOrders(r,rescueTalk,foldCallSeconds);
 if(radio?.orderBook===r&&radio.flightOrder==='needle'&&r.needleAt==null){
  const kade=expeditionShip('kade'),delta=V.sub(kade?.pos||flight.pos,arrayFix());
  const start=(expeditionShip('dish')?.yaw||0)+worldClock*.16;
  const deltaYaw=Math.atan2(delta[0],delta[2])-start;
  r.needleAt=r.clock;r.needleFrom=start;r.needleSwing=Math.atan2(Math.sin(deltaYaw),Math.cos(deltaYaw));
 }
 if(s.phase==='confirmation'&&r.heard.includes('blind')){
  for(const role of ['kade','ward']){const e=expeditionShip(role);if(e)e.health=Math.min(e.maxHealth,e.health+e.maxHealth*.7)}
  r.departed=r.clock;rescuePhase('muster');
 }
}
function moveBadlandsArray(e,s,dt){
 const r=s.vigilArray,leg=arrayEngagement(s.phase),role=e.expeditionRole;
 if(e.arrayInstallation){
  if(e.yardBattery&&r.sighted){const victim=rescueVictim(e)||flight;if(dist(e.pos,victim.pos)<1150)updateDefenseBattery(e,victim,dt)}
  return true;
 }
 if(e.arrayEscort||e.rescueCapital){
  if(leg||s.phase==='muster'){e.vel=[0,0,0];return true}
  if(e.arrayEscort){
   const captain=expeditionShip(e.watchSlot!=null?'tender':'strider')||expeditionShip('strider');
   if(captain)followWingSlot(e,dt,[-60+45*(e.watchSlot??e.escortSlot),50,-195-30*(e.watchSlot??e.escortSlot)],captain);
   return true;
  }
  return null;
 }
 // Keep the established sides when the survivors reform on Rook.
 // Exchanging seats here sends both fighters across the cockpit.
 if(!leg&&s.phase!=='muster'&&s.phase!=='fence')return null;
 if(e.arrayAce&&(!r.weapons||e.cloak>.05)||s.phase==='start'&&!r.pairedFold){e.vel=[0,0,0];return true}
 if(s.phase==='scramble'&&(e.arrayAce||role==='kade'||role==='ward')){
  const at=arrayFix();
  if(dist(e.pos,at)>3000){
   const start=e.pos;
   steerPatrol(e,at,385,dt);clearFoldWing(e,start,dt);return true;
  }
  if(e.arrayAce)releaseBadlandsMine(e,r);
  if(e.arrayAce||rescueVictim(e))return false;
 }
 if(role==='kade'||role==='ward'){
  const start=e.pos;
  followWingSlot(e,dt,vigilEscortSlot(role));
  clearFoldWing(e,start,dt);return true;
 }
 return null;
}

function collectorDishPose(e,t=worldClock){
 const run=e.rescueDish&&e.expeditionRole==='dish'?p.mission?.expeditionState?.vigilArray:null;
 // Hold through "the one on top", then swing on "open my transmitter".
 // Both the world and the close view use the saved radio clock.
 const age=run?.needleAt!=null?run.clock-run.needleAt:null;
 const turn=age==null?0:smoothStep(clamp((age-3.05)/2.12,0,1));
 const bearing=age==null?e.yaw+.16*t:run.needleFrom+run.needleSwing*turn;
 const axes=V.basis(bearing,-(.54+.53*turn)),size=e.scale*.24;
 const mount=mountToWorld([0,.66,0],e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale);
 return {axes,size,center:V.add(mount,V.mul(axes[1],.64*size)),turn,age,from:run?.needleFrom};
}
function paintCollectorScope(canvas,e){
 const pose=collectorDishPose(e);
 if(pose.age==null||canvas.tick===Math.floor(pose.age*24))return;
 canvas.tick=Math.floor(pose.age*24);
 // A fixed oblique view of the pivot. The feed horn and reflector move
 // together while the turntable stays at the same place on the instrument.
 const g=canvas.getContext('2d'),dish=Landmarks.hollowTrackingDish();
 const view=V.basis(pose.from+Math.PI+.78,-.22);
 const axes=pose.axes.map(v=>[V.dot(view[0],v)*13,-V.dot(view[1],v)*13]);
 const project=([x,y,z])=>axes[0].map((a,i)=>(i?41:35)+a*x+axes[1][i]*(y+.64)+axes[2][i]*z);
 g.setTransform(2,0,0,2,0,0);g.fillStyle='#07171b';g.fillRect(0,0,184,56);
 function trace(points,color,width=.8,close=false){
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
  if(close)g.closePath();g.strokeStyle=color;g.lineWidth=width;g.stroke();
 }
 for(let x=3;x<184;x+=8)trace([[x,0],[x,56]],'#122d30',.55);
 for(let y=4;y<56;y+=8)trace([[0,y],[184,y]],'#122d30',.55);
 trace([[17,50],[53,50]],'#86b6af',1.4);
 trace([[24,50],[30,41],[40,41],[46,50]],'#86b6af');
 trace([[35,41],project([0,.3,0])],'#9eb9b7',3);
 const rings=dish.profile.map(row=>row.map(project)),rim=rings[2],tip=project([0,1.76,0]);
 for(let i=0;i<rim.length;i+=4)trace(rings.map(row=>row[i]),'#538a88');
 for(const row of rings)trace(row,row===rim?'#d6ffef':'#76a6a0',row===rim?1.15:.6,true);
 for(let i=0;i<rim.length;i+=12)trace([rim[i],tip],'#b2d3cc');
 g.fillStyle='#ffc678';g.fillRect(tip[0]-1.5,tip[1]-1.5,3,3);
 g.font='bold 10px monospace';g.fillText('UPPER DISH',73,14);
 g.fillStyle='#cae8df';g.font='bold 13px monospace';
 g.fillText(pose.turn===0?'STANDBY':pose.turn<1?'TURNING':'STEADY',73,32);
 g.font='10px monospace';g.fillText('TILT  '+Math.round(Math.acos(clamp(pose.axes[1][1],-1,1))*180/Math.PI)+'°',73,48);
}
function visitArrayHardware(e,r,t=worldClock){
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 if(e.yardBattery){r.mesh('yard-battery',Landmarks.yardBattery,e.pos,e.scale,basis,17);drawDefenseBattery(e,r,t);return}
 r.mesh('working-gas-collector',()=>Landmarks.collectionStation(),e.pos,e.scale,basis,17);
 const pose=collectorDishPose(e,t);
 r.mesh('collector-dish-pedestal',Landmarks.dishPedestal,e.pos,e.scale,basis,17);
 r.mesh('collector-intercept-dish',Landmarks.hollowTrackingDish,pose.center,pose.size,pose.axes,17);
 const pulse=.5+.5*Math.cos(t*2.8);
 r.glow?.(mountToWorld([0,.46,-.34],e.pos,basis,e.scale),'#c8e9e6',1+pulse);
}
function arraySurface(e,against){
 let first=null;
 visitArrayHardware(e,{glow(){},mesh(key,build,pos,scale,basis){
  const hit=against(build(),pos,basis,scale);if(hit&&(!first||hit.distance<first.distance))first=hit;
 }});
 return first;
}
