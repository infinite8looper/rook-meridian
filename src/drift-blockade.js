'use strict';

// Greyhaven gate line, M07. The Registry's watch and the outpost attackers
// are separate flights. The relief tugs use the same relays as Rook.
function buildDriftBlockade(s){
 const run=s.driftBlockade,port=laneRoutePort('Glasgow Outpost');
 // The first leak sits on the station's upper docking collar. Subsequent
 // strikes open vents at the collision points on the rotating hull.
 run.leaks??=[[.53,.48,0]];port.driftBreach=run;
 if(s.phase!=='open'){
  const cruiser=krellHeavy('cruiser','IDS Registry',[40628,500,-68662],'cruiser');
  if(cruiser&&!s.ships.cruiser)cruiser.yaw=surveyFormation(cruiser.pos,[.827100,.003100,.562000,.001600],(x,y,z)=>[x,y,z]).yaw;
  for(let i=0;i<6;i++){
   const gallery=i>=3,slot=i%3,at=gallery?[39528,400,-67988]:[40628,0,-68662];
   krellActor('gateWing'+i,'Registry '+(gallery?'gallery flight ':'gate watch ')+(slot+1),15,at,[[0,0,0],[-52,0,-44],[52,0,-44]][slot],150,true,{passSlot:slot,driftGallery:gallery,driftGuard:!gallery});
  }
 }
 if(run.relief){
  krellActor('tobin','Tobin · Sunday Best',42,[39685,100,-58457],[0,0,0],660,false,{hullIndex:U.ships.findIndex(h=>h.model===42),gunIndex:U.guns.findIndex(g=>g.name==='Towline Arc')});
  for(let i=0;i<3;i++)krellActor('tug'+i,'Greyhaven tug watch '+(i+1),8,[39785,100,-58457],[[0,0,0],[-45,0,14],[45,0,14]][i],280);
 }
}
function markDriftBreach(port,point){
 const run=port.driftBreach;
 if(run.cleared||run.leaks.length>=3)return;
 const delta=V.sub(point,port.pos),basis=V.basis(port.yaw||0,port.pitch||0,port.roll||0);
 const local=basis.map(axis=>V.dot(delta,axis)/port.scale);
 if(run.leaks.every(old=>dist(old,local)>.35))run.leaks.push(local);
}
function drawDriftBreach(r,port,basis,time){
 const run=port.driftBreach,heat=run.cleared?.27:1;
 for(const [i,local] of run.leaks.entries()){
  const surface=mountToWorld(local,port.pos,basis,port.scale),axis=V.unit(V.sub(surface,port.pos));
  const base=V.add(surface,V.mul(axis,port.scale*.025));
  const pulse=heat*(.84+.16*Math.sin(time*8+i));
  r.glow(base,[pulse*.86,pulse*.27,pulse*.06],4.2);
  for(let j=0;j<6;j++){
   const age=(time*.84+j/6+i*.2)%1,light=heat*(1-age)*.53;
   const pos=V.add(base,V.add(V.mul(axis,age*(12+6*age)),V.mul(basis[1],age*age*3)));
   r.glow(pos,[light,light*(.43+.4*age),light*(.19+.57*age)],.65+age*2.4);
  }
 }
}
function driftGateVictim(e,s){
 const run=s.driftBlockade,role=e.expeditionRole;
 if(e.driftGallery&&!run.diverted&&!run.calledOff.includes(role))return laneRoutePort('Glasgow Outpost');
 if(role==='tobin'||role.startsWith('tug'))return expeditionShip('cruiser')||expeditionHostiles()[0];
 if(!e.expeditionFoe)return expeditionHostiles().find(q=>isHostile(q)&&dist(q.pos,e.pos)<800);
 return e.passSlot===1?expeditionShip('senet'):e.passSlot===2?expeditionShip('quill'):null;
}
function moveDriftShip(e,s,dt){
 const run=s.driftBlockade,role=e.expeditionRole,gate=krellPortal();
 if(role==='cruiser'){
  if(!run.engaging)return true;
  updateDefenseBattery(e,expeditionShip('tobin')||expeditionShip('quill')||flight,dt);return true;
 }
 if(e.driftGuard&&!run.engaging){e.vel=[0,0,0];return true}
 if(e.driftGallery){
  if(!run.diverted&&!run.calledOff.includes(role)&&e.health<=e.maxHealth*.8){run.calledOff.push(role);save()}
  if(!run.diverted&&!run.calledOff.includes(role))return false;
 }
 if(role!=='tobin'&&!role.startsWith('tug'))return false;
 if(!run.arrivals.includes(role)){
  const entry=gridRing([krellLanes.greyRun[1],5]),exit=gridRing([krellLanes.greyRun[1],6]);
  if(e.npcLane)updateNpcLane(e,dt);
  else if(!run.boarded.includes(role)){
   if(dist(e.pos,entry.pos)>70){steerPatrol(e,entry.pos,395,dt);return true}
   run.boarded.push(role);
   if(startNpcLane(e,entry,exit))return true;
  }
  if(e.npcLane)return true;
  if(dist(e.pos,exit.pos)>170){steerPatrol(e,exit.pos,395,dt);return true}
  run.arrivals.push(role);
  if(role==='tobin'){
   queueFlightOrders(run,'help',p.tobinPromise==='call'?'helpCall':'helpLock');
   if(expeditionShip('cruiser'))queueFlightOrders(run,'flank');
  }
  save();
 }
 if(s.phase==='open'||run.cleared){
  const axis=V.unit(V.sub(gridRing([krellLanes.greyRun[1],6]).pos,gate.pos));
  const side=role==='tobin'?0:(Number(role.at(-1))-1)*125;
  steerPatrol(e,V.add(V.add(gate.pos,V.mul(axis,500)),[side,role==='tobin'?70:125,0]),190,dt);return true;
 }
 const enemy=driftGateVictim(e,s);
 if(enemy&&dist(e.pos,enemy.pos)>430){steerPatrol(e,enemy.pos,360,dt);return true}
 return false;
}
function updateDriftBlockade(s,dt){
 const run=s.driftBlockade,gate=krellPortal(),range=dist(flight.pos,gate.pos);
 if(run.waiting){
  const berth=run.waiting==='berth',target=berth?laneRoutePort('Glasgow Outpost'):gate;
  if(flight.auto&&flight.auto!==target.id)delete run.waiting;
  else if(s.phase==='open'&&!transit&&(berth||range>=gate.r+850||krellArrived(gate.pos,gate.r+850))){
   delete run.waiting;maneuver('dock',target);save();return;
  }
 }
 if(range<=40000)queueFlightOrders(run,'gateGlass','gateFlare');
 if(range<=3500)queueFlightOrders(run,'gateClose');
 if(s.phase==='blockade'){
  if(!run.reported){run.reported=true;queueFlightOrders(run,'cruiser','gateAlarm','gateTerms','gateReply')}
  const lead=expeditionShip('gateWing0');
  if(!run.engaging){
   if(run.heard.includes('gateReply'))run.delay=(run.delay||0)+dt;
   if(!lead||dist(flight.pos,lead.pos)<=750||run.delay>=5){
    run.engaging=true;queueFlightOrders(run,'gateBreak');selectExpedition();save();
   }
  }
  const foes=expeditionHostiles(),watch=foes.some(e=>e.driftGuard);
  const cruiser=foes.some(e=>e.expeditionRole==='cruiser');
  // Let a transmission finish, including one resumed from a saved recording.
  const speaking=radio?.orderBook===run?radio.flightOrder:run.orderRecording?.key;
  if(!watch&&!run.silent){
   run.silent=true;run.calls=run.calls.filter(key=>!['gateTerms','gateReply','gateBreak'].includes(key)||key===speaking);
  }
  if(!run.relief&&(run.heard.includes('gateBreak')||run.engaging&&!watch)){
   run.relief=true;queueFlightOrders(run,'gateSunday');buildDriftBlockade(s);save();
  }
  if(!cruiser){
   if(run.calls.includes('flank')&&speaking!=='flank')run.calls=run.calls.filter(key=>key!=='flank');
   if(!foes.length&&(run.calls.includes('gateRoll')||run.calls.includes('gateFighters')))
    run.calls=run.calls.filter(key=>key===speaking||!['gateRoll','gateFighters'].includes(key));
   queueFlightOrders(run,'gateHull');
  }
  if(run.relief&&run.arrivals.includes('tobin')&&!cruiser){
   if(foes.length)queueFlightOrders(run,run.heard.includes('gateRoll')?'gateFighters':'gateRoll');
   else if(!run.cleared){
    run.cleared=true;repairKrellConvoy();selectExpedition(true);
    for(const tug of expeditionShips().filter(e=>e.expeditionRole.startsWith('tug')))tug.health=Math.min(tug.maxHealth,tug.health+.75*tug.maxHealth);
    queueFlightOrders(run,'gateSafe','gateRoster','gateSheet','clean');save();
   }
  }
  if(run.cleared&&run.heard.includes('clean')){krellPhase('open');return}
 }
 playFlightOrders(run,krellTalk,driftClipSeconds);
}
function driftGateLoss(s,role){
 const run=s.driftBlockade,watch=['cruiser','gateWing0','gateWing1','gateWing2'];
 if(!run.diverted&&watch.includes(role)){
  const lost=s.lost.filter(key=>watch.includes(key));
  if(lost.length>=2)run.diverted=true;
 }
}
const driftClipSeconds={gateGlass:6.16,gateFlare:4.8,gateClose:4.64,gateAlarm:6.88,gateTerms:5.68,gateReply:6.64,gateBreak:6.48,gateSunday:5.2,gateHull:3.92,gateRoll:4.96,gateFighters:4.32,gateSafe:6.08,gateRoster:4.96,gateSheet:5.6,cruiser:5.28,help:4.56,helpCall:4.72,helpLock:4.4,flank:5.68,clean:6.32};
