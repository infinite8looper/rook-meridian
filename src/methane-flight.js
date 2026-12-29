'use strict';

// The contact fix is intentionally thirteen hundred metres ahead of the
// flagship. Reaching the fix brings a broadside into view across the clearing.
const sundialPosition=[-22187,150,-18508],sundialHeading=[-.039383,-.002138,.999208,.005350];
const sundialGroups=[
 {at:[-22187,0,-17608],ships:[['cruiser','IDS Palinode','cruiser',2,[0,0,0]],['patrolGun0','Palinode gunboat One','gunboat',9,[100,0,300]],['patrolGun1','Palinode gunboat Two','gunboat',2,[-100,0,300]]]},
 {at:[-22687,100,-18108],ships:[['portCruiser','IDS Reeve','cruiser',4,[0,0,0]],['outerWing0','Reeve One','fighter',4,[-55,50,188]],['outerWing1','Reeve Two','fighter',4,[55,50,189]],['outerWing2','Reeve Three','fighter',4,[-110,60,225]]]},
 {at:[-21687,0,-17608],ships:[['outerCruiser','IDS Tern','cruiser',14,[0,0,0]],['outerWing3','Tern One','fighter',14,[-55,50,188]],['outerWing4','Tern Two','fighter',14,[55,50,189]],['outerWing5','Tern Three','fighter',14,[-110,60,225]]]}
];
function buildSundialScreen(s){
 Art.cache('art/sundial-armor.webp');
 const hull=(role,name,kind,delay,formation,offset)=>{
  const at=formation.position(offset),saved=s.ships[role],e=kind==='fighter'
   ?krellActor(role,name,15,at,[0,0,0],145,true,{passSlot:Number(role.slice(-1))})
   :krellHeavy(role,name,at,kind);
  if(!e)return;
  e.sundialScreen=true;e.revealDelay=delay;
  if(role==='sundial')fitGunDeck(e,saved,!!s.fieldDeparture.flagField);
  if(!saved)Object.assign(e,{yaw:formation.yaw,pitch:formation.pitch,cloak:1});
 };
 const formation=at=>surveyFormation(at,sundialHeading,(x,y,z)=>[x,y,z]);
 hull('sundial','IDS Sundial','flag',0,formation(sundialPosition),[0,0,0]);
 const flagship=expeditionShip('sundial');
 if(flagship)for(const shot of Object.values(s.salvo||{})){
  if(!shot.plate?.gallery)shot.plate=sundialScar(flagship,shot);
  if(shot.hit)shot.struckAt??=s.fieldDeparture.hitAt??s.age;
 }
 for(const group of sundialGroups){
  const wing=formation(group.at);
  for(const [role,name,kind,delay,offset] of group.ships)hull(role,name,kind,delay,wing,offset);
 }
}
function rememberHollowOrbit(){
 const orbit={};
 for(const role of ['kade','senet','tobin']){
  const ship=expeditionShip(role);
  if(ship)orbit[role]={pos:ship.pos.slice(),yaw:ship.yaw,pitch:ship.pitch,roll:ship.roll};
 }
 p.mission.hollowOrbit=orbit;
}
function buildFieldParty(s){
 const orbit=p.mission.hollowOrbit||{},berth=berthFrame(laneRoutePort('Shinkaku Station'));
 const kade=krellActor('kade','Nami Kade',6,berth.exit,[0,40,85],700);
 const quill=krellActor('quill','Quill · Long Measure',41,[-20599,100,2989],[0,0,0],950,false,{r:17,scale:4.4,hullIndex:U.ships.findIndex(h=>h.model===41)});
 const senet=krellActor('senet','Senet · Dapple Mare',10,berth.exit,[65,20,120],850,false,{r:15,scale:4.5});
 const tobin=krellTobin(berth.exit);
 for(const craft of [kade,senet,tobin]){
  if(craft&&!s.ships[craft.expeditionRole]&&orbit[craft.expeditionRole])Object.assign(craft,orbit[craft.expeditionRole]);
 }
 if(quill&&!s.ships.quill){quill.yaw=Math.atan2(berth.axis[0],berth.axis[2]);quill.pitch=Math.asin(berth.axis[1])}
}
function fieldObjective(s){
 if(!s.fieldDeparture.course)return expeditionShip('kade');
 return expeditionMark('Krell’s transmitted coordinates',hollowFleetFix());
}
function updateFieldDeparture(s){
 const r=s.fieldDeparture,report=p.krellWire==='ink'?'fieldReading':'fieldPhoto';
 queueFlightOrders(r,'sail','fieldCount',report,'bye','fieldGoodbye','farewellCrew');
 playFlightOrders(r,krellTalk,fieldClipSeconds);
 if(!r.course&&r.heard.includes(report)){r.course=true;selectExpedition();save()}
 if(!r.tobinAway&&r.heard.includes('farewellCrew')){
  r.tobinAway=true;queueFlightOrders(r,'cover');save();
 }
 if(!r.tobinAway)return;
 const range=dist(flight.pos,hollowFleetFix());
 if(range<=17000&&!r.outer){r.outer=true;queueFlightOrders(r,'fieldPaper','fieldGlove','fieldRed','fieldWarm');save()}
 if(range<=3000&&!r.near){r.near=true;queueFlightOrders(r,'fieldQuiet','fieldShadow');save()}
 if(range<=500&&r.heard.includes('fieldShadow')){
  r.sighted=true;flight.auto=null;flight.cruise=false;flight.throttle=0;flight.charge=0;
  krellPhase('fleet',hollowFleetFix());
 }
}
function moveFieldTobin(e,s,dt){
 const r=s.fieldDeparture;
 if(!r.tobinAway){followWingSlot(e,dt,[-80,30,75]);return true}
 const gate=expeditionPortal('gate','Tau-31');
 r.gateAxis??=gateTravelAxis(gate,V.sub(gate.pos,e.pos),e.vel);
 const d=r.gateAxis;
 if(!r.gateEntry){
  const approach=V.sub(gate.pos,V.mul(d,230));
  if(!steerPatrol(e,approach,455,dt))return true;
  r.gateEntry=true;save();
 }
 gate.chargedUntil=worldClock+.6;
 if(steerPatrol(e,V.add(gate.pos,V.mul(d,38)),110,dt)){
  effect3D('jump',gate.pos,38);krellDepartShip(e);save();
 }
 return true;
}

const fieldClipSeconds={
 fieldMouth:6.72,fieldJump:5.6,
 bye:5.52,cover:4.32,sail:8.96,farewellCrew:6.24,armor:5.04,
 meet:6.24,pocket:6.48,fieldCount:5.44,fieldPhoto:9.20,fieldReading:9.04,
 fieldGoodbye:4.16,fieldPaper:7.28,fieldGlove:4.96,fieldRed:7.28,fieldWarm:5.84,
 fieldQuiet:8.08,fieldShadow:6.32,fleetWindow:8.32,fleetHold:3.44,fleetBoard:8.16,
 fleetSick:4.00,fleetLatch:5.84,shearCall:4.72,shearDial:5.68,shearKnow:6.56,
 shearLow:5.68,fleetTurn:6.24,fleetGlass:5.04,shearPicket:6.88,shearArmed:6.00,
 shearTwo:6.32,shearThree:4.40,fleetMiss:5.52,fleetVents:4.96,shearBreach:6.16,
 shearBreak:6.48,fleetRails:6.08,shearFree:5.36,shearHigh:4.72,fleetLost:6.88,
 fleetPay:6.56,fieldSafe:9.28,fieldClose:4.80,fieldGas:6.16,fieldSlow:5.76,
 fieldAlive:6.08,fieldOwe:4.96,fieldHold:4.64
};

function buildFieldShear(s){
 const r=s.fieldDeparture,wing=surveyFormation([-19790,1000,-20400],[.293520,-.016404,.954519,.049698],(x,y,z)=>[x,y,z]);
 const offsets=[[0,0,0],[-45,0,14],[45,0,14],[-90,0,26],[90,0,26]];
 for(let i=0;i<(r.reserve?5:4);i++){
  const at=wing.position(offsets[i]),role='shear'+i;
  krellActor(role,i?'Shear '+(i+1):'Shear One',22,at,[0,0,0],450,false,{passSlot:i,shearRail:i<4,gunIndex:U.guns.findIndex(g=>g.name==='Shear Repeater'),yaw:wing.yaw,pitch:wing.pitch});
 }
}
function shearRack(e){return portableRackFrame(e.model,e.pos,V.basis(e.yaw,e.pitch,e.roll),e.scale,true,.69,{kind:'torpedo'},.52)}
function shearImpactPoint(flag,slot){return mountToWorld([-.79,.18,.88-slot*.36],flag.pos,V.basis(flag.yaw,flag.pitch,flag.roll),flag.scale)}
// Two and Three call their own releases. Give each round the flight
// time to arrive in the same broadside as the captain's warning ends.
// The timestamps live in the flight record so a reload keeps cadence.
const shearRelease=[2.55,.86,1.03,3.75],shearArrival=[1.18,0,.65,1.8];
function shearReleaseReady(s,i){
 const r=s.fieldDeparture;
 if(!r.leadRail)return s.age-r.interceptAt>=1.4*i; // existing flights already under way
 if(i!==1&&r.secondCallAt==null)return false;
 return s.age-(i===1?r.interceptAt:r.secondCallAt)>=shearRelease[i];
}
function fieldSalvo(s,dt){
 const r=s.fieldDeparture,flag=expeditionShip('sundial');s.salvo??={};
 if(r.firing&&flag)for(let i=0;i<4;i++){
  const key='shear'+i,boat=expeditionShip(key);
  if(!boat||s.salvo[key]||!shearReleaseReady(s,i)||dist(boat.pos,flag.pos)>1600)continue;
  const aim=shearImpactPoint(flag,i);
  const rack=shearRack(boat),from=rack.pos;
  const axis=rack.basis[2];
  if(V.dot(axis,V.unit(V.sub(aim,from)))<.9999)continue;
  const hit=orientedMeshContact(vesselHullMesh(flag),flag.pos,V.basis(flag.yaw,flag.pitch,flag.roll),flag.scale,from,axis,2000);
  if(!hit)continue;
  const to=V.add(from,V.mul(axis,hit.distance));
  const countdown=fieldClipSeconds.shearTwo+fieldClipSeconds.shearThree+fieldClipSeconds.fleetMiss;
  const timeToHit=r.leadRail?r.interceptAt+countdown+shearArrival[i]-s.age:0;
  s.salvo[key]={from,to,t:0,bodyScale:.52,duration:Math.max(1.5,hit.distance/205,timeToHit)};
  s.salvo[key].plate=sundialScar(flag,s.salvo[key],hit.normal);
  soundAt('missile',from,{kind:'torpedo'});
 }
 advanceExpeditionSalvo(s,dt,'sundial',145,'shear-torpedo');
 for(const shot of Object.values(s.salvo))if(shot.hit)shot.struckAt??=s.age;
 if(r.hitAt==null&&Object.values(s.salvo).some(shot=>shot.hit)){
  r.hitAt=s.age;queueFlightOrders(r,'shearBreach','shearBreak');save();
 }
}
function sundialScar(flag,shot,normal){
 const b=V.basis(flag.yaw,flag.pitch,flag.roll);
 // Older records describe the shallower hull. Intersect the original
 // firing line with the rebuilt plate without replaying damage or
 // restarting the missile's clock.
 if(!normal){
  const path=V.unit(V.sub(shot.to,shot.from));
  const hit=orientedMeshContact(Landmarks.sundial(),flag.pos,b,flag.scale,shot.from,path);
  if(hit){
   shot.to=V.add(shot.from,V.mul(path,hit.distance));
   normal=hit.normal;
  }else normal=V.mul(path,-1);
 }
 const offset=V.sub(shot.to,flag.pos);
 return {gallery:true,at:b.map(axis=>V.dot(axis,offset)/flag.scale),normal:b.map(axis=>V.dot(axis,normal))};
}
// Fit the split to each pair of actual missile strikes, including the old
// lead-rail order. A miss on the opposite shoulder cannot rip this seam.
function sundialRuptures(s){
 const cuts=[];
 if(s?.fieldDeparture?.hitAt==null)return cuts;
 for(let slot=0;slot<4;slot++){
  const shot=s.salvo?.['shear'+slot];
  if(!shot?.hit||!shot.plate)continue;
  const {at,normal}=shot.plate;
  const match=cuts.find(c=>c.at[0]*at[0]>0&&c.end===c.at&&
    V.dot(c.normal,normal)>.84&&dist(c.at,at)<1.1&&Math.abs(at[2]-c.at[2])>.15);
  if(match){
   match.end=at;
   match.normal=V.unit(V.add(match.normal,normal));
  }else cuts.push({at,end:at,normal,slot});
 }
 return cuts;
}
function drawSundialHull(s,flag,r,b){
 const cuts=sundialRuptures(s),bare=!!flag.gunDeck;
 // A third of her windows go dark with the second set of fires.
 const dark=bare&&flag.health/flag.maxHealth<=deckFireLines[1],soot=bare?deckSoot(flag):[];
 if(!cuts.length&&!dark&&!soot.length){
  r.mesh(bare?'sundial-deck':'sundial-battleship',()=>Landmarks.sundial(bare),flag.pos,flag.scale,b);
  return;
 }
 // One replaceable render buffer. Never mutate the pristine notebook
 // model or retain each pilot's salvo geometry in the renderer cache.
 const key='sundial-open',last=r.cache?.get(key);
 const signature=cuts.map(c=>[c.slot,...c.at,...c.end,...c.normal].join(',')).join('/')+(bare?'/deck':'')+(dark?'/dark':'')+soot.map(v=>'/'+v.key).join('');
 if(last&&last.m.breachKey!==signature){
  if(last.buf)r.gl.deleteBuffer(last.buf);
  r.cache.delete(key);
 }
 r.mesh(key,()=>{
  const m=Landmarks.damagedSundial(cuts,bare,dark,soot);
  m.breachKey=signature;return m;
 },flag.pos,flag.scale,b);
 for(const cut of cuts){
  const {at,end,slot}=cut;
  const z=.5*(at[2]+end[2]),sign=Math.sign(at[0]);
  // The isolated gallery switches to emergency lighting. Keep these
  // points in the dark panes, never in the live bank on the other side.
  if(z< -2.35||z>.57)continue;
  for(const shift of at===end?[0]:[-.27,.27]){
   const lamp=z+shift*Math.abs(at[2]-end[2]);
   const bay=clamp(Math.round((lamp+2.295)/.12),0,23);
   const pos=mountToWorld([1.517*sign,.077,-2.265+.12*bay],flag.pos,b,flag.scale);
   if(r.cam?.eye&&V.dot(V.sub(r.cam.eye,pos),b[0])*sign>0)
    r.glow(pos,'#ff2711',flag.scale*(.049+.065*Math.max(0,Math.cos(s.age*5+slot))**4));
  }
 }
}
function drawSundialLights(s,flag,r,b,range){
 if(range>2300)return;
 const local=point=>mountToWorld(point,flag.pos,b,flag.scale);
 const failing=flag.gunDeck&&flag.health/flag.maxHealth<=deckFireLines[1];
 for(const x of [-.69,.69]){
  // The starboard engine is out and coughing by then.
  const heat=failing&&x>0?.16*Math.max(0,Math.sin(worldClock*9)*Math.sin(worldClock*3.7)):.42;
  if(heat)r.glow(local([x,-.08,-3.58]),'#ff9c43',flag.scale*heat);
 }
 if(!s||range>250||s.fieldDeparture?.hitAt!=null)return;
 // Sweep across the actual panes behind the mullions. A deck is
 // thirty metres per local unit, so this is a 1.45 m/s walk.
 const z=-1.09+.048*(s.age-6);
 if(z<.46)r.mesh('sundial-watch',Landmarks.sundialShadow,local([-1.509,.011+.001*Math.sin(11*s.age),z]),flag.scale,b);
}
function drawSundialScars(s,flag,r,b,range){
 if(!s?.salvo||s.fieldDeparture?.hitAt==null||range>2600)return;
 for(let slot=0;slot<4;slot++){
  const shot=s.salvo['shear'+slot];if(!shot?.hit)continue;
  const plate=shot.plate;if(!plate)continue;
  const scale=flag.scale,base=mountToWorld(plate.at,flag.pos,b,scale);
  const n=V.unit(mountToWorld(plate.normal,[0,0,0],b,1));
  const x=V.unit(V.cross(Math.abs(V.dot(b[1],n))>.92?b[2]:b[1],n)),y=V.cross(n,x);
  const time=Math.max(0,s.age-(shot.struckAt??s.fieldDeparture.hitAt));
  const heat=.2+.8*Math.exp(-time/28),light=heat*(.83+.17*Math.sin(12*time+slot));
  if(range<900)r.mesh('sundial-scar-'+slot,()=>Landmarks.splitPlate(slot),base,scale,[x,y,n]);
  r.glow(V.add(base,V.mul(n,scale*.085)),[light,.32*light,.085*light],scale*.18);
  if(!r.card||range>1150||time>70)continue;
  // Successive puffs leave the same vent. The narrow stream spreads as it
  // expands into vacuum. Sampling by mission time also works after Continue.
  const direction=V.unit(V.add(n,V.mul(b[2],slot<2?.91:-.94)));
  // Light debris separates from the gas and coasts away. Use the impact
  // clock for repeatable trails, with no new particles on a late reload.
  if(time<8&&range<600)for(let i=0;i<17;i++){
   const age=time-(i%6)*.41,phase=slot*1.32+i*2.4;
   if(age<=0||age>3.8)continue;
   const drift=V.add(V.mul(x,.14*Math.sin(phase)),V.mul(y,.12*Math.cos(phase)));
   const velocity=V.add(drift,V.mul(direction,.08+.17*Math.sin(phase*2)**2));
   const tip=V.add(base,V.mul(V.add(V.mul(n,.036),V.mul(velocity,age)),scale));
   const hot=(1-age/3.8)**2;
   r.glow(tip,[hot,.47*hot,.16*hot],scale*.029);
  }
  const last=Math.floor(time*9);
  for(let k=last;k>=0&&k>last-26;k--){
   const u=(time-k/9)/2.9,a=k*2.4+slot*1.77;
   const spread=scale*u*u*.21;
   const offset=V.add(V.mul(x,spread*Math.cos(a+u)),V.mul(y,spread*Math.sin(a-u)));
   const pos=V.add(base,V.add(V.mul(direction,scale*(.055+u*1.25)),offset));
   const opacity=.93*heat*(1-u)**1.35*Math.min(1,u*22)*clamp((70-time)/12,0,1);
   r.card('vent-smoke/'+((slot+k)%3),pos,scale*(.055+u*.39),a+u,k%2?1:-1,opacity,true);
  }
 }
}
// Match the pilot's actions to what the convoy has actually heard.
// The camera watches the rescue before control returns for combat.
function fieldOrders(s,e,auto,order){
 const r=s.fieldDeparture;
 if(s.phase==='fleet'){
  if(!r.battle){
   if(r.running)return order('Hold with Kade.','Let both transports get clear of the fleet.');
   if(r.shear&&r.heard.includes('shearKnow'))return order('Hold with Kade.','Shear is covering the transports. Wait for the break.');
   if(r.heard.includes('fleetBoard'))return order('Hold fire.','The Sundial wants to board Quill’s ship. Wait for Kade.');
   return order('Hold with Kade.','Watch the outline ahead. Let the other ship speak first.');
  }
  const count=expeditionHostiles().length,flag=gunDeckStage(e);
  if(flag&&target()===e)return order(flag.order,flag.detail);
  if(!count)return order('Stay with Shear.','Wait for the all clear and a fix on the scientists.');
  return order('Cover the scientists’ escape with Shear.',count+' hostile contact'+(count===1?'':'s')+' left · Objective (N) selects '+(e?DisplayNames.text(e.name):'a contact')+'.');
 }
 if(s.phase==='rally'){
  const q=expeditionShip('quill');
  if(r.heard.includes('fieldAlive')||q&&dist(q.pos,flight.pos)<=1000&&r.heard.includes('fieldSlow'))return order('Stay with the scientists.','Wait for Kade to call the crossing.');
  if(dist(flight.pos,e.pos)<=500)return order('Hold at Shear’s survey fix.','Wait for both science boats to catch up.');
  if(auto==='goto')return order('Flying to Shear’s survey fix.','Regroup with Quill and Senet beyond the fleet.');
  return order('Rejoin the scientists.','Objective (N) → Go To (F2) at Shear’s survey fix.','F2','Rejoin scientists');
 }
 if(s.phase==='open'){
  if(transit?.hole)return order('Crossing to Drift-23.','Shear One will meet you on the far side.');
  if(r.waiting&&inInteractionRange(e,flight.pos))return order('Jump queued at Drift-23.',r.jumpCleared?'Wait for both science boats to catch up.':'Wait for Shear to clear the crossing.');
  if(auto==='dock')return order('Approaching the Drift-23 hole.',r.jumpCleared?'Shear cleared the crossing. Stay with the science boats.':'The jump will wait for Shear’s signal.');
  return order(r.jumpCleared?'Enter Drift-23.':'Follow Shear to Drift-23.','N → Dock (F3). '+(r.jumpCleared?'Cleared by Shear.':'Await clearance.'),'F3',r.jumpCleared?'Take jump hole':'Queue jump');
 }
}
// The break releases combat before the pilots finish calling their targets.
// Check the queue again after a restore. Let a call already on air finish,
// and keep the capital ships' evacuation calls, which follow their loss.
const fieldAttackCalls={fleetRails:'cruiser',armor:'kade',shearFree:'shear1',shearHigh:'shear2'};
function trimFieldAttackCalls(s,r){
 for(let i=r.calls.length-1;i>=0;i--){
  const key=r.calls[i],role=fieldAttackCalls[key];
  if(!role||!r.victory&&!s.lost.includes(role))continue;
  if(radio?.orderBook===r&&radio.flightOrder===key)continue;
  if(r.orderRecording?.key===key)delete r.orderRecording;
  r.calls.splice(i,1);
 }
}
function fieldFight(s,dt){
 const r=s.fieldDeparture;
 if(s.phase==='fleet'){
  queueFlightOrders(r,'fleetWindow','fleetHold','fleetBoard','fleetSick','fleetLatch');
  if(!r.shear&&r.heard.includes('fleetLatch')){
   r.shear=true;r.shearAt=s.age;buildFieldShear(s);
   queueFlightOrders(r,p.krellWire==='ink'?'shearDial':'shearCall','shearKnow','shearLow','fleetTurn','fleetGlass','shearPicket','shearArmed','shearTwo','shearThree','fleetMiss','fleetVents');save();
  }
  if(!r.firing&&r.heard.includes('shearArmed')){
   r.firing=true;r.leadRail='shear1';r.interceptAt=s.age;save();
  }
  if(r.leadRail&&r.secondCallAt==null&&r.heard.includes('shearTwo'))r.secondCallAt=s.age;
  if(r.firing)fieldSalvo(s,dt);
  if(!r.running&&r.heard.includes('shearBreach')){r.running=true;save()}
  if(!r.battle&&r.heard.includes('shearBreak')){
   r.battle=true;r.battleAt=s.age;queueFlightOrders(r,'fleetRails','armor','shearFree','shearHigh');
   selectExpedition();save();s.fieldCheckpoint=JSON.parse(JSON.stringify(p));save();
  }
  if(r.battle){
   if(!expeditionShip('sundial'))queueFlightOrders(r,'fleetLost');
   if(!expeditionShip('cruiser'))queueFlightOrders(r,'fleetPay');
   if(!r.reserve&&['shear1','shear2','shear3'].some(role=>s.lost.includes(role))){r.reserve=true;buildFieldShear(s);save()}
   if(!expeditionHostiles().length){
    if(!r.victory){r.victory=true;repairKrellConvoy();queueFlightOrders(r,'fieldSafe','meet');save()}
    if(r.heard.includes('meet'))krellPhase('rally');
   }
   if(r.calls.length)trimFieldAttackCalls(s,r);
  }
 }else if(s.phase==='rally'){
  const quill=expeditionShip('quill'),leader=expeditionShip('shear0');
  if(quill&&leader&&dist(quill.pos,leader.pos)<=5000)queueFlightOrders(r,'fieldClose','fieldGas','fieldSlow');
  if(quill&&r.heard.includes('fieldSlow')&&dist(quill.pos,flight.pos)<=1000){
   queueFlightOrders(r,'fieldAlive','fieldOwe','fieldHold');
  }
  if(r.heard.includes('fieldHold'))krellPhase('open');
 }else if(s.phase==='open'){
  const hole=krellPortal();
  if(dist(flight.pos,hole.pos)<=2000&&!r.holeHail){r.holeHail=true;repairKrellConvoy();queueFlightOrders(r,'fieldMouth','pocket','fieldJump');save()}
  if(r.heard.includes('fieldJump')&&!r.jumpCleared){r.jumpCleared=true;delete s.fieldCheckpoint;save()}
  if(r.waiting&&r.jumpCleared&&krellArrived(hole.pos,hole.r+850)){
   delete r.waiting;transitStart(hole);save();
  }
 }
 playFlightOrders(r,krellTalk,fieldClipSeconds);
}
// The flagship's gunners take Rook on while she lives, so most of the fire at
// him comes from the ship he is facing. Every third fighter still turns on him
// if he comes close to it, and hunts him anywhere once she is gone.
function sundialInterceptor(e){
 return e.sundialScreen&&e.expeditionFoe&&!e.capital&&e.passSlot%3===0&&(!expeditionShip('sundial')?.gunDeck||dist(e.pos,flight.pos)<600);
}
function fieldBattleTarget(e,s){
 if(!s.fieldDeparture.battle)return null;
 const friends=expeditionShips().filter(sundialDefender);
 if(!e.expeditionFoe)return nearest(expeditionHostiles(),e.pos);
 if(sundialInterceptor(e))return null;
 // Her fighters each take a different ship, so they never all fall on Kade.
 if(e.sundialScreen&&!e.capital&&friends.length)return friends[expeditionShips().filter(q=>q.sundialScreen&&!q.capital).indexOf(e)%friends.length];
 return nearest(friends,e.pos)||null;
}
function moveFieldShip(e,s,dt){
 const r=s.fieldDeparture,role=e.expeditionRole;
 if(role==='tobin')return moveFieldTobin(e,s,dt);
 if(e.sundialScreen&&!r.battle){
  if(s.phase==='fleet')e.cloak=clamp(1-(s.age-e.revealDelay)/1.8,0,1);
  if(role==='patrolGun0'&&r.firing)steerPatrol(e,[-23004,360,-18283],145,dt);
  else e.vel=[0,0,0];
  return true;
 }
 if(role==='quill'||role==='senet'){
  if(!r.running){followWingSlot(e,dt,role==='quill'?[-120,45,-160]:[120,35,-115]);return true}
  if(s.phase==='open')return false;
  const first=[-22187,1000,-21364],offset=role==='quill'?[-95,0,60]:[80,45,-85];
  r.pastFleet??={};
  if(!r.pastFleet[role]){
   if(steerPatrol(e,V.add(first,offset),460,dt)){r.pastFleet[role]=true;save()}
  }else steerPatrol(e,V.add(hollowRallyFix(),offset),470,dt);
  return true;
 }
 if(role.startsWith('shear')&&s.phase==='fleet'&&!r.battle){
  const flag=expeditionShip('sundial');if(!flag)return true;
  const side=e.passSlot%2?-1:1,slot=[side*(780+e.passSlot*40),160+e.passSlot*23,-430+e.passSlot*50];
  const station=V.add(flag.pos,slot);
  if(s.salvo?.[role]){
   const away=V.add(station,[side*780,420,280]);
   // Accelerate out of the stationary firing position on the saved
   // release clock, including when Continue starts halfway into the turn.
   const thrust=smoothStep(clamp(s.salvo[role].t/1.6,0,1));
   steerPatrol(e,away,190*thrust,dt);
  }else if(dist(e.pos,station)>8)steerPatrol(e,station,235,dt);
  else{
   const dir=V.unit(V.sub(shearImpactPoint(flag,e.passSlot),shearRack(e).pos)),blend=1-Math.exp(-dt*2.3);
   e.vel=[0,0,0];e.yaw+=normAngle(Math.atan2(dir[0],dir[2])-e.yaw)*blend;e.pitch+=(Math.asin(dir[1])-e.pitch)*blend;
  }
  return true;
 }
 if(r.battle&&s.phase==='fleet'&&role!=='tobin'){
  const foe=fieldBattleTarget(e,s);
  if(!e.expeditionFoe&&foe&&dist(foe.pos,e.pos)>650){steerPatrol(e,foe.pos,390,dt);return true}
  if(e.gunDeck){updateSundial(e,s,dt);return true}
  if(e.sundialScreen&&e.capital&&foe){updateDefenseBattery(e,foe,dt);return true}
 }
 return false;
}

const fieldCloakBands=new WeakMap();
function sundialCloakBand(mesh,cut){
 // Intersect real hull triangles with the advancing plane. Bin occupied arcs
 // so protruding gun platforms and gaps in the silhouette remain visible.
 const bounds=contactTree(mesh),depth=bounds.hi[2]-bounds.lo[2],bins=28;
 const index=clamp(Math.round(40*(cut-bounds.lo[2])/(depth||1)),0,40);
 let cached=fieldCloakBands.get(mesh);
 if(!cached){cached=new Map();fieldCloakBands.set(mesh,cached)}
 if(cached.has(index))return cached.get(index);
 const z=bounds.lo[2]+depth*index/40,points=Array(bins).fill(null);
 const cx=(bounds.lo[0]+bounds.hi[0])*.5,cy=(bounds.lo[1]+bounds.hi[1])*.5,xyz=mesh.p;
 for(let i=0;i<xyz.length;i+=9){
  for(let edge=0;edge<3;edge++){
   const a=i+3*edge,b=i+3*((edge+1)%3),da=xyz[a+2]-z,db=xyz[b+2]-z;
   if((da<0)===(db<0))continue;
   const t=da/(da-db),x=xyz[a]+t*(xyz[b]-xyz[a]),y=xyz[a+1]+t*(xyz[b+1]-xyz[a+1]);
   const bin=Math.min(bins-1,Math.floor((Math.atan2(y-cy,x-cx)+Math.PI)*bins/(2*Math.PI)));
   const old=points[bin],radius=Math.hypot(x-cx,y-cy);
   if(!old||radius>old.radius)points[bin]={x,y,radius};
  }
 }
 cached.set(index,points);return points;
}
function drawCloakBand(e,r,b,hull,cut,cloak,edge,highlight){
 const band=sundialCloakBand(hull,cut),strength=Math.sin(Math.PI*cloak);
 const points=band.map(p=>p&&mountToWorld([p.x,p.y,cut],e.pos,b,e.scale));
 for(let i=0;i<points.length;i++){
  const a=points[i],next=points[(i+1)%points.length];if(!a)continue;
  if(next)r.beam(a,next,i%4?edge:highlight,e.scale*(.007+.011*strength));
  if(i%4===0)r.glow(a,edge,e.scale*(.045+.11*strength));
 }
}
function sundialRailView(track,round,axis,side,u=0,brake=0){
 // Start below the rail, outside the bomber's turn as it peels away.
 const ray=lookAt(track,V.add(track,axis)).basis,clear=smoothStep(clamp(u/.22,0,1));
 const offset=V.mix([side*4,-7.2,-15],[side*(6+1.6*Math.sin(u*Math.PI)),5*u-3,-10],clear);
 const eye=mountToWorld(offset,track,ray,1);
 const aim=V.add(round,V.mul(ray[2],(7-3*clear)*(1-brake)));
 return lookAt(eye,aim,.92);
}
function sundialRoundCamera(s,shot,flag,axes){
 // Follow the release ray, never the banking bomber. Ease off in the
 // last few metres so the round runs ahead and the lens stops outside.
 const u=clamp(shot.t/shot.duration,0,1),brake=clamp((u-.96)/.04,0,1);
 const axis=V.unit(V.sub(shot.to,shot.from)),side=Math.sign(shot.plate.at[0])||1;
 const round=V.mix(shot.from,shot.to,u),track=V.mix(shot.from,shot.to,u-.02*brake*brake);
 const view=sundialRailView(track,round,axis,side,u,brake);
 if(!shot.hit)return view;
 // Both sides take hits. Follow the actual leading wound even on a
 // restored flight where Shear One, rather than Two, launched first.
 const elapsed=Math.max(0,s.age-(shot.struckAt??s.fieldDeparture.hitAt??s.age));
 const pull=smoothStep(clamp(elapsed/6,0,1)),drift=1-Math.exp(-elapsed/22);
 const wound=mountToWorld(shot.plate.at,flag.pos,axes,flag.scale);
 const wide=mountToWorld([side*(4.7+1.85*drift),1.7+drift,-2.3+5*drift],flag.pos,axes,flag.scale);
 return lookAt(V.mix(view.eye,wide,pull),wound,.92);
}
function sundialCamera(s,chase){
 const r=s.fieldDeparture,flag=expeditionShip('sundial');if(!flag)return chase;
 const axes=V.basis(flag.yaw,flag.pitch,flag.roll),local=point=>mountToWorld(point,flag.pos,axes,flag.scale);
 // Cut on the radio cues. Interpolating these eyes would cross kilometres
 // of empty space and put both subjects behind the camera mid-transition.
 const shot=s.salvo?.[r.leadRail||'shear0'];
 if(shot)return sundialRoundCamera(s,shot,flag,axes);
 const escort=r.shear&&expeditionShip(r.leadRail||(r.firing?'shear0':'shear1'));
 if(escort){
  // Keep the flagship in the background while the wing turns onto its
  // attack heading. Move down from the canopy to the loaded rail.
  const age=s.age-r.shearAt,t=1-Math.exp(-age/24),basis=lookAt(escort.pos,flag.pos).basis;
  const eye=mountToWorld([-19+10*t,10-16*t,-32+19*t],escort.pos,basis,1);
  const approach=lookAt(eye,V.add(escort.pos,V.mul(basis[2],16-9*t)),.92);
  if(age<=28)return approach;
  const rack=shearRack(escort),side=escort.expeditionRole==='shear0'?1:-1;
  return blendCamera(approach,sundialRailView(rack.pos,rack.pos,rack.basis[2],side),smoothStep(clamp((age-28)/13,0,1)));
 }
 // Let the cloak clear before following the windows Quill points out.
 if(s.age>=3.6&&s.age<8.4){
  const z=-.715-(s.age-6)*.215;
  return lookAt(local([-2.18,.12,z]),local([-1.5,.06,z-.38]),.76,axes[1]);
 }
 const drift=smoothStep(clamp(s.age/34,0,1));
 return lookAt(local([-6.45+.75*drift,1.55+.7*drift,3.7-6.8*drift]),local([0,.22,0]),.91,axes[1]);
}

function holdFieldPassage(s,hole){
 if(!inInteractionRange(hole,flight.pos))return false;
 const r=s.fieldDeparture;
 if(r.jumpCleared&&krellArrived(hole.pos,hole.r+850))return false;
 flight.auto=null;flight.throttle=0;flight.cruise=false;
 if(!r.waiting){r.waiting=true;notify('Holding at the Drift-23 hole for Shear’s flight');save()}
 return true;
}
function saveFieldHelm(r,includeMenu=false){
 if(transit||mode!=='flight'&&!(includeMenu&&mode==='menu'&&!p.port))return;
 const auto=getE(flight.auto);
 r.helm={role:auto?.expeditionRole,mark:auto?.expeditionMark,buoy:auto?.forgeBuoy,light:auto?.forgeMark,portal:auto?.destination,portalKind:auto?.destination?auto.kind:null,lane:auto?.gridRings?escortLaneMarker(auto):null,port:auto?.kind==='planet'||auto?.kind==='station'?auto.name:null,mode:flight.autoMode,vel:flight.vel.slice(),throttle:flight.throttle,charge:flight.charge,cruise:flight.cruise};
 if(auto?.portalIndex!=null)r.helm.portalIndex=auto.portalIndex;
 if(auto?.bellRole)r.helm.bellRole=auto.bellRole;
 if(auto?.lairCell)r.helm.lairCell=true;
 if(r===p.mission?.expeditionState?.innerFlight)r.helm.city=auto?.spherePart==='sphereCity';
 if(auto?.constructionFrame)r.helm.frame=auto.constructionFrame;
 if(p.mission?.yardPatients){
  if(auto?.yardPatient)r.helm.podCourse=auto.yardPatient;
  const selected=target();
  if(selected?.yardPatient)r.helm.podTarget=selected.yardPatient;
 }
}
function resumeFieldHelm(r){
 const h=r.helm;if(!h)return;
 const pod=name=>world.find(q=>q.yardPatient===name&&q.yardTow&&!q.dead);
 // The city is a piece of the sphere, without a ship role or a port name.
 // Old courses recorded only the selected contact and the Go To command.
 const city=r===p.mission?.expeditionState?.innerFlight&&h.mode==='goto'&&
  (h.city??(!h.role&&!h.mark&&r.focus==='sphereCity'));
 const e=city?world.find(q=>q.spherePart==='sphereCity'):h.bellRole?bellShip(h.bellRole):h.podCourse?pod(h.podCourse):h.frame?world.find(q=>q.constructionFrame===h.frame):
  h.lairCell?world.find(q=>q.lairCell&&!q.dead):h.role?expeditionShip(h.role):h.buoy?world.find(q=>q.forgeBuoy===h.buoy&&q.forgeMark===h.light):h.mark?world.find(q=>q.expeditionMark===h.mark):h.portal?(h.portalIndex!=null?world.find(q=>q.kind===h.portalKind&&q.destination===h.portal&&q.portalIndex===h.portalIndex):h.portalKind?expeditionPortal(h.portalKind,h.portal):krellPortal()):h.lane?resolveEscortLane(h.lane):h.port?laneRoutePort(h.port):null;
 if(e&&h.mode)maneuver(h.mode,e);
 // A pilot can select one suit while the helm is flying toward another.
 if(h.podTarget){
  const selected=pod(h.podTarget);
  if(selected)focusId=selected.id;
 }
 Object.assign(flight,{vel:h.vel.slice(),speed:V.len(h.vel),throttle:h.throttle,charge:h.charge,cruise:h.cruise});
 if(city&&cityHoldingCourse(e))slowCityApproach();
}
