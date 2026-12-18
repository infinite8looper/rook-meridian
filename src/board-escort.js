'use strict';

const escortCalls={
 muster:'The freighter has cleared the berth. Take a formation slot when you are ready to leave.',
 coupled:'You are on my port quarter. I have you on the scope. Let us get under way.',
 ambush:'Lost the drive signal. Those fighters are coming straight at us. Get them off my hull.',
 clear:'Drives are back. Form up again and I will take us the rest of the way.',
 pursuit:'Another contact, closing from astern. I can make the berth. Keep that ship off me until I am inside.',
 hold:'Understood. I will hold here. Call me back into formation when you are ready.',
 inspect:'This is the freight checkpoint. Scan the lead ship here so I can compare the seals with the departure record.',
 cleared:'Those are the seals on my register. The receiving port has cleared the shipment. You can proceed.',
 clinic:'There is the clinic berth. They have a cart waiting on the apron. Keep me covered through the doors.',
 recall:'I have lost your transponder. Come back to the convoy before we lose our cover.',
 home:'The cargo is inside and the clamps are on. Dispatch has your payment. Thank you for bringing us home.'
};
const escortNames=['Copper Finch','Salt Ferry','Nine Bells'];
const escortCargo=[{'Kiln brick':18},{'Clinic supplies':12},{'Spinning frames':10}];
const escortBriefs=['Copper Finch is carrying replacement kiln brick. Raiders have been picking off the heavy loads.','Salt Ferry has medicines for the port clinic. The tender has a light hull and needs close cover.','Nine Bells and Thread Count are hauling spinning frames for a mill. Both freighters must reach the receiving dock.'];
function escortSpeaker(key){return ['muster','recall','inspect','cleared'].includes(key)?'Lane control':'Merrit Fenn'}
function escortCall(key){
 if(step()?.relief){seatCall(key);return}
 say(escortCalls[key],escortSpeaker(key),2);
}
function boardEscortStep(origin,variant){
 const ports=world.filter(e=>e!==origin&&hasFixedBerth(e)&&!e.prisonWard&&!e.yardGantry);
 const routes=ports.map(port=>({port,range:dist(contactFix(origin),contactFix(port))})).sort((a,b)=>b.range-a.range);
 const longHauls=routes.filter(route=>route.range>=8000),available=longHauls.length?longHauls:routes;
 const index=variant===2?0:variant===1?available.length-1:Math.min(1,available.length-1);
 const stop=available[index]?.port;
 return {kind:'escortRun',ship:escortNames[variant],variant,inspection:longHauls.length===0,destination:stop?.name||origin.name,issuer:origin.name,
  radio:'Lane control — '+escortCalls.muster,text:'Join '+escortNames[variant]+' in formation and cover its run to '+(stop?.name||origin.name)+'.'};
}
function boardEscortActive(){return step()?.kind==='escortRun'&&p.mission.system===p.system}
function escortLaneKey(e){return e&&(e.gridRings?gridKey(e):e.laneRoute?[e.laneRoute,e.laneLeg,!!e.laneForward]:e.name)}
function escortRing(key){
 if(typeof key==='string')return world.find(e=>e.kind==='lane'&&e.name===key);
 if(Array.isArray(key)&&key.length===2)return gridRing(key);
 return key&&world.find(e=>e.kind==='lane'&&e.laneRoute===key[0]&&e.laneLeg===key[1]&&!!e.laneForward===key[2]);
}
function escortOrigin(name){return world.find(e=>['planet','station'].includes(e.kind)&&e.name===name)}
function escortExit(port){
 if(hasFixedBerth(port)){const frame=berthFrame(port);return V.add(frame.exit,V.mul(frame.axis,170))}
 return V.add(port.pos,[0,0,port.r+360]);
}
function escortHauler(){return world.find(e=>e.boardHauler&&!e.dead)}
function escortBerth(name){return world.find(e=>hasFixedBerth(e)&&e.name===name)}
function buildBoardEscort(st){
 const m=p.mission,home=escortOrigin(st.issuer),port=escortBerth(st.destination);
 const s=m.escortRun??={phase:st.relief?'locate':'muster',ships:{},away:0};
 if(st.inspection&&!s.inspected){
  s.checkpoint??=contractFlightSites(home.name,[p.system,home.name,st.destination,st.ship].join('/'),1)[0];
  add('beacon','Freight seal checkpoint',s.checkpoint.slice(),{mission:true,escortCheckpoint:true,r:9,scale:3});
 }
 const start=escortExit(home),axis=V.unit(V.sub(start,chartOrigin(home)));
 const hull=add('escort',st.ship,start,{departure:start.slice(),model:[7,32,33][st.variant],scale:5.2,r:14,mission:true,boardHauler:true,cargo:{...escortCargo[st.variant]},health:st.variant===1?310:430,maxHealth:st.variant===1?310:430,
  yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1])});
 if(st.relief){
  Object.assign(hull,{scale:3,r:8},st.parked,{reliefShip:st.relief,cargo:{},pos:st.parked.pos.slice(),departure:st.parked.pos.slice()});
  if(hull.finish)npcHullFinishes.set(hull,hull.finish);
  if(['locate','transfer'].includes(s.phase))hull.name=st.ship+' · empty ship';
 }
 if(s.blackout?.remaining>0){
  const ring=escortRing(s.blackout.key);if(ring){ring.laneHull=0;ring.disabledUntil=simTime+s.blackout.remaining}
 }
 if(s.hull){
  Object.assign(hull,s.hull);
  hull.routeLaneUsed=(s.used||[]).map(escortRing).filter(Boolean).map(e=>e.id);
  if(s.lane){const entry=escortRing(s.entry);if(entry)hull.npcLane={...s.lane,entry:entry.id,exit:escortRing(s.exit)?.id??entry.mate}}
  if(s.portVisit)hull.npcPort={...s.portVisit,port:port.id,ticket:++portQueueTicket};
 }
 if(st.variant===2){
  const tail=add('escort','Thread Count',mountToWorld([105,20,-105],hull.pos,V.basis(hull.yaw,hull.pitch),1),{boardTender:true,cargo:{'Spinning frames':8},model:32,r:13,scale:4.6,mission:true,maxHealth:360,health:360,yaw:hull.yaw,pitch:hull.pitch});
  if(s.tail)Object.assign(tail,s.tail,{inTow:!!hull.npcLane});
  if(s.tailVisit)tail.npcPort={...s.tailVisit,port:port.id,ticket:++portQueueTicket};
 }
 if(st.relief&&s.phase==='case')return spawnToolbox(s);
 for(const [slot,saved] of Object.entries(s.ships))if(!saved.down)spawnEscortRaider(hull,Number(slot),saved);
 return hull.docked&&escortTender()||hull;
}
function escortShipPose(h){return {pos:h.pos.slice(),vel:h.vel.slice(),yaw:h.yaw,pitch:h.pitch,roll:h.roll,health:h.health,damageId:h.damageId,damageContributors:h.damageContributors,scanned:h.scanned,scanReport:h.scanReport,docked:!!h.docked,cruise:!!h.cruise,cruiseCharge:h.cruiseCharge||0,cruiseDisabled:h.cruiseDisabled||0}}
function escortPortVisit(h){
 const visit=h.npcPort;if(!visit)return null;
 const {berthRoute,...state}=visit;
 if(berthRoute){const {mesh,...frame}=berthRoute.frame;state.berthRoute={...berthRoute,frame}}
 return state;
}
function escortRaiderTarget(slot){
 const tail=slot>0&&escortTender();if(tail&&!tail.docked)return tail;
 const lead=escortHauler();return lead&&!lead.docked?lead:null;
}
function escortTender(){return world.find(e=>e.boardTender&&!e.dead)}
function moveEscortTender(e,dt){
 const leader=escortHauler();if(!leader||e.docked)return;
 if(e.npcPort){updateNpcPort(e,dt);return}
 const lane=leader.npcLane;
 if(lane){
  // The pilot occupies the first 54 m behind the lead. Draw the tender
  // into the bore behind both ships on the leader's clock, including reload.
  const tow=lane.tow??={age:lane.age,offset:V.sub(e.pos,leader.pos)};
  const a=clamp((lane.age-tow.age)/.9,0,1),slot=V.mul(lane.axis,-140);
  e.pos=V.add(leader.pos,V.mix(tow.offset,slot,smoothStep(a)));
  e.vel=V.add(leader.vel,V.mul(V.sub(slot,tow.offset),6*a*(1-a)/.9));
  alignWingSlot(e,dt,0,V.basis(leader.yaw,leader.pitch,leader.roll));
  e.inTow=true;
  return;
 }
 if(e.inTow){
  e.inTow=false;e.vel=leader.vel.slice();
 }
 if(leader.npcPort){
  const port=escortBerth(step().destination);
  if(dist(e.pos,contactFix(port))<(port.landingRing?480:port.r+480)&&queueNpcBerth(e,port,true))return;
 }
 followWingSlot(e,dt,[105,20,-105],leader);
}
function rememberBoardEscort(){
 if(!boardEscortActive())return;
 const s=p.mission.escortRun,h=escortHauler();if(!h||!s)return;
 if(s.blackout){
  const ring=escortRing(s.blackout.key);
  s.blackout.remaining=Math.max(0,(ring?.disabledUntil||0)-simTime);
 }
 s.hull=escortShipPose(h);
 if(h.reliefShip)rememberToolbox(s);
 const tail=escortTender();if(tail){s.tail=escortShipPose(tail);s.tailVisit=escortPortVisit(tail)}
 s.formation=flight.autoMode==='formation'&&flight.auto===h.id||transit?.formation===h.id;
 const returning=getE(flight.auto);
 s.returning=flight.autoMode==='goto'&&(returning?.boardHauler||returning?.boardTender);
 s.drive=s.formation||s.returning?pilotDriveRecord():null;
 const lock=target();
 s.raiderFocus=lock?.escortRaider??null;
 s.exit=escortLaneKey(getE(h.npcLane?.exit));
 s.used=(h.routeLaneUsed||[]).map(id=>escortLaneKey(getE(id))).filter(Boolean);
 s.entry=escortLaneKey(getE(h.npcLane?.entry));s.lane=h.npcLane?{...h.npcLane}:null;
 s.portVisit=escortPortVisit(h);
 for(const e of world)if(e.escortRaider!==undefined)s.ships[e.escortRaider]=e.dead?{down:true}:combatShipSnapshot(e);
}
function resumeBoardEscort(){
 const s=p.mission?.escortRun,h=escortHauler();if(!s||!h)return;
 if(s.raiderFocus!=null){
  const lock=world.find(e=>e.escortRaider===s.raiderFocus&&!e.dead);
  if(lock)focusId=lock.id;
 }
 if(s.returning){
  const lead=h.docked?escortTender():h;
  if(lead&&!lead.docked){
   flight.auto=lead.id;flight.autoMode='goto';
   if(s.drive)restoreManualDrive(s.drive);
  }
  return;
 }
 if(!s.formation||h.docked||h.npcPort)return;
 flight.auto=h.id;flight.autoMode='formation';
 if(s.drive)restoreManualDrive(s.drive);
 if(h.npcLane)coupleFormation(h,getE(h.npcLane.entry));
}
function clearEscortInspection(e){
 const s=p.mission?.escortRun;if(!e.boardHauler||s?.phase!=='inspection')return;
 const buoy=world.find(q=>q.escortCheckpoint);
 if(!buoy||dist(e.pos,buoy.pos)>200||dist(flight.pos,buoy.pos)>800){notify('Transmit the manifest near the seal checkpoint');return}
 s.inspected=true;s.phase='regroup';escortCall('cleared');save();
}
function hailBoardEscort(e){
 if(!e.boardHauler&&!e.boardTender)return false;
 if(dist(e.pos,flight.pos)>900||warp||transit){notify('Convoy radio · approach within 900 m outside the lane');return true}
 const s=p.mission.escortRun,h=escortHauler();
 if(h.reliefShip&&s.phase==='case'){endToolbox(false);return true}
 if(h.reliefShip&&s.phase==='brake'){notify('Pilot braking · stand by');return true}
 if(h.reliefShip&&['locate','transfer'].includes(s.phase)){
  notify(s.phase==='locate'?'No crew aboard · scan the ship within 450 m':'Pilot waiting in your second seat · hold formation');return true;
 }
 if(s.phase==='inbound'&&!h.npcLane){
  if(flight.auto===h.id)manualFlight();
  s.phase='hold';h.cruise=false;h.cruiseCharge=0;escortCall('hold');save();
 }else if(s.phase==='approach')escortCall(step().variant===1?'clinic':'pursuit');
 else if(s.phase==='inspection')escortCall('inspect');
 else if(s.phase==='ambush')escortCall('ambush');
 else if(s.phase==='regroup'||s.phase==='hold')escortCall('clear');
 else escortCall(s.phase==='muster'?'muster':'coupled');
 return true;
}
function spawnEscortRaider(h,slot,saved){
 const basis=V.basis(h.yaw,h.pitch),start=V.add(h.pos,V.add(V.mul(basis[0],slot%2?520:-430),V.mul(basis[2],slot===2?-1200:610)));
 const e=makeEnemy(start,true,slot,{enemyName:['Rill Eight','Rill Two','Rill Lead'][slot]});
 e.escortRaider=e.passSlot=slot;if(saved)Object.assign(e,saved);
 p.mission.escortRun.ships[slot]=combatShipSnapshot(e);return e;
}
function moveBoardEscort(h,dt){
 const st=step(),s=p.mission?.escortRun;if(st?.kind!=='escortRun'||!s)return;
 const port=escortBerth(st.destination),range=dist(flight.pos,h.pos);
 const checkpoint=st.inspection&&!s.inspected&&world.find(e=>e.escortCheckpoint),next=checkpoint||port;
 if(s.phase==='inspection'){h.vel=[0,0,0];return}
 const joined=flight.autoMode==='formation'&&flight.auto===h.id&&range<210;
 if(st.relief&&(reliefTransfer(h,s,dt,joined)||flyToolbox(h,s,dt)))return;
 if(s.phase==='muster'||s.phase==='regroup'||s.phase==='hold'){
  if(!joined){h.vel=V.mul(h.vel,Math.exp(-dt*2.5));h.pos=V.add(h.pos,V.mul(h.vel,dt));return}
  if(s.phase==='muster')escortCall('coupled');
  s.phase=s.phase==='muster'?'outbound':'inbound';
 }
 if(s.phase==='outbound'){
  const lane=h.npcLane;
  const flown=dist(h.pos,h.departure);
  if(lane?lane.age>lane.duration*.44:!h.routeLane&&flown>Math.min(5500,dist(h.departure,next.pos)*.42)){
   if(lane){const entry=getE(lane.entry);damageLane(entry,180);s.blackout={key:escortLaneKey(entry),remaining:30};if(transit?.formation===h.id)releaseDisruptedLane();releaseNpcLane(h)}
   s.phase='ambush';h.cruise=false;h.cruiseCharge=0;h.routeLane=null;
   for(let i=0;i<(st.variant===1?1:2);i++)spawnEscortRaider(h,i);
   escortCall('ambush');save();
  }
 }
 if(s.phase==='ambush'){
  h.vel=V.mul(h.vel,Math.exp(-dt*2.5));h.pos=V.add(h.pos,V.mul(h.vel,dt));
  if(s.phase==='ambush'&&!world.some(e=>e.escortRaider!==undefined&&!e.dead)){
   s.phase='regroup';objectiveId=focusId=h.id;escortCall('clear');save();
  }
  return;
 }
 if(s.phase==='inbound'&&checkpoint&&!h.npcLane&&dist(h.pos,checkpoint.pos)<150){
  s.phase='inspection';h.vel=[0,0,0];h.cruise=false;h.cruiseCharge=0;if(flight.auto===h.id)manualFlight();objectiveId=focusId=h.id;escortCall('inspect');save();return;
 }
 if(s.phase==='inbound'&&!checkpoint&&!h.npcLane&&dist(h.pos,contactFix(port))<(port.landingRing?3000:port.r+3000)){
  s.phase='approach';if(st.variant!==1)spawnEscortRaider(h,2);escortCall(st.variant===1?'clinic':'pursuit');save();
 }
 if(h.npcPort){
  if(!h.docked)updateNpcPort(h,dt);
  const tail=st.variant===2&&escortTender();
  if(h.docked&&tail&&!tail.docked){
   if(objectiveId===h.id)objectiveId=tail.id;
   if(!target()||focusId===h.id)focusId=tail.id;
   if(flight.auto===h.id&&flight.autoMode==='goto')flight.auto=tail.id;
  }
  if(h.docked&&(st.variant!==2||tail?.docked)){
   if(dist(flight.pos,(tail||h).pos)>2500)failContract('The freighter reached its berth without cover.');
   else {escortCall('home');progressStage()}
  }
 }else if(!updateNpcLane(h,dt))updateNpcRoute(h,dt,next);
}
function monitorBoardEscort(dt){
 if(!boardEscortActive()||p.port||mode!=='flight'||flight.sequence)return;
 const s=p.mission.escortRun,h=escortHauler();if(!s||!h||['muster','locate','transfer'].includes(s.phase))return;
 const covered=h.docked&&escortTender()||h;
 const separated=dist(flight.pos,covered.pos)>3600;
 if(separated&&!s.away)escortCall('recall');
 s.away=separated?s.away+dt:0;
 if(s.away>=35)failContract('The convoy lost its escort.');
}
function boardEscortOrders(){
 const st=step(),s=p.mission.escortRun,h=escortHauler();
 if(st.relief)return reliefOrders(st,s,h);
 const destination=DisplayNames.text(st.destination),route=st.ship+' → '+destination;
 if(!s||!h)return [route,'Launch to rendezvous with the freighter'];
 const tail=escortTender(),lead=h.docked&&tail?tail:h;
 const range=dist(flight.pos,lead.pos),gap=displayDistance(range);
 const hull=e=>e.name+' '+(e.docked?'berthed':Math.ceil(100*e.health/e.maxHealth)+'%');
 const report=hull(h)+(tail?' · '+hull(tail):'');
 const formed=flight.autoMode==='formation'&&(flight.auto===lead.id||transit?.formation===lead.id);
 const offer=(title,hint,key,label,mark=lead)=>{
  const lines=[title,hint];
  if(key&&mode==='flight'&&!p.port&&!transit&&!warp&&!flight.sequence&&!flight.dockingWait&&
     !flight.gateQueued&&!flight.berthQueued&&!mark.docked&&!mark.dead){
   lines.push({key,label,mark,action:'boardescorthelm:'+s.phase+'/'+mark.id+'/'+key});
  }
  return lines;
 };
 const join=(title,hint)=>{
  if(formed||lead.npcPort)return offer(title,hint);
  if(target()!==lead)return offer(title,hint,'select','Select '+lead.name);
  return offer(title,hint,'F4','Join '+lead.name);
 };
 const approach=s.phase==='approach';
 if(approach&&range>2000){
  const title=(range>2500?'Outside cover':'Keep within 2.5 km')+' · '+lead.name+' · '+gap;
  const hint='Stay in space · F2 to close within 2.5 km';
  if(formed||flight.auto===lead.id&&flight.autoMode==='goto')return offer(title,'Returning to cover · '+report);
  if(target()!==lead)return offer(title,hint,'select','Select '+lead.name);
  return offer(title,hint,'F2','Return to cover');
 }
 if(s.away)return join('Return within 3.6 km · '+Math.ceil(35-s.away)+' s',lead.name+' · '+gap);
 if(s.phase==='muster'||s.phase==='regroup'||s.phase==='hold'||h.waitingForSlot){
  const cue=s.phase==='muster'?'Depart':s.phase==='hold'?'Resume':h.waitingForSlot?'Enter lane':'Regroup';
  return join(route,formed?'Closing on '+lead.name+' · '+gap:cue+' · N → F4 with '+lead.name+' · '+gap);
 }
 if(s.phase==='inspection'){
  const title='Check the freight seals · '+gap;
  if(target()!==h)return offer(title,'N to select '+st.ship+'.','select','Select '+st.ship);
  const buoy=world.find(e=>e.escortCheckpoint);
  if(!inInspectionRange(h)||!buoy||dist(flight.pos,buoy.pos)>800)
   return offer(title,'Close to 700 m and stay within 800 m of the checkpoint.',flight.auto===h.id?null:'F2','Approach '+st.ship);
  return offer(title,'Scan the lead ship here (O).','KeyO','Read freight seals');
 }
 if(s.phase==='ambush'||approach){
  const raiders=world.filter(e=>e.escortRaider!=null&&!e.dead);
  const title=approach?'Stay outside · cover within 2.5 km':'Protect the convoy · '+raiders.length+' hostile'+(raiders.length===1?'':'s');
  if(!raiders.length)return offer(title,report+' · '+gap);
  if(flight.autoMode==='formation'&&flight.auto!=null)return offer(title,report,'manual','Break formation');
  if(!raiders.includes(target())){
   const foe=nearest(raiders.filter(e=>sensorVisible(e)));
   if(foe)return offer(title,report,'select','Target '+foe.name,foe);
  }
  return offer(title,report+(raiders.includes(target())?' · Fire on '+target().name:''));
 }
 if(!formed)return join('Rejoin '+lead.name+' · '+gap,report);
 if(h.npcLane||transit?.formation===h.id)return offer(route,'In the trade lane · '+report);
 return offer(st.inspection&&!s.inspected?'Escort to the seal checkpoint':route,report+(s.phase==='inbound'&&range<=900&&target()===lead?' · P to hold':''));
}
function boardEscortHelm(action){
 if(!boardEscortActive()||step().relief)return;
 const control=boardEscortOrders()[2];
 if(control?.action!==action)return;
 const {key,mark}=control;
 if(key==='manual')pilotCommand('manual');
 else if(key==='select'){focusId=mark.id;notify(mark.name)}
 else keyFlight(key,{});
}
