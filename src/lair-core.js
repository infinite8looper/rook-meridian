'use strict';

// The core is a separate flight volume. Outside actors are saved on entry and
// rebuilt on exit so neither gunfire nor sensors pass through the airlock.
const coreInlet=[0,0,1375],coreOutlet=[-1,0,-1566],coreCell=[0,0,-1119],coreBearing=[0,0,-950];
function inLairCore(){return !!p?.mission?.expeditionState?.plasmaWatch?.inside}
function setupLairCore(){
 world=[];hazardZones=[{name:'Core vapour',kind:'nebula',pos:[-61,0,-13],r:50000,
  visibility:1500,color:'#1e3246',cloudScatter:true,pockets:[]},{name:'Exposed Choir core',kind:'radiation',pos:[-61,0,-13],r:50000,dose:2.5}];
 add('lairHull','Choir inner chamber',[0,0,0],{coreChamber:true,r:1850,scale:1});
}
function buildLairCore(s){
 if(s.phase==='core'&&!p.mission.cellTaken&&!world.some(e=>e.lairCell&&!e.dead)){
  const saved=s.plasmaWatch.cellTow;
  const e=add('salvage','Choir power cell',(saved?.pos||coreCell).slice(),{mission:true,lairCell:true,r:7,scale:1});
  if(saved?.selected)focusId=e.id;
  restoreTractorPull(e,saved?.tractor);
 }
 return lairObjective();
}
function saveCoreTow(watch){
 if(!watch.inside||p.mission.cellTaken)return;
 const e=world.find(q=>q.lairCell&&!q.dead);
 if(e)watch.cellTow={pos:e.pos.slice(),tractor:e.tractor&&{...e.tractor},selected:focusId===e.id};
}
function clearCoreTowSight(e,origin){
 const offset=V.sub(e.pos,origin),distance=V.len(offset);
 return distance<=.01||!coreSurface(origin,V.mul(offset,1/distance),distance);
}
function coreSurface(from,axis,limit=Infinity){if(surveyedLairChamber())return surveyedChamberContact(from,axis,limit);return meshContact(Landmarks.lairChamber(),from,axis,limit)}
function beginCoreLock(s,exit){
 const r=s.plasmaWatch;
 if(r.lock)return;
 r.lock={exit,age:0,pos:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll};
 flight.auto=null;flight.autoMode=null;flight.charge=0;flight.cruise=false;flight.throttle=0;flight.vel=[0,0,0];
 sound('dock');save();
}
function poseCoreLock(pos,yaw,pitch,roll){
 flight.pos=pos;flight.yaw=yaw;flight.pitch=pitch;flight.roll=roll;flight.controlBank=0;
 flight.direction=V.basis(yaw,pitch,roll);flight.vel=[0,0,0];flight.speed=0;
}
function updateCoreLock(s,dt){
 const r=s.plasmaWatch,lock=r.lock;lock.age+=dt;
 const outside=plasmaPoint(-1373,100,-1237),under=plasmaPoint(-1373,-130,-1237);
 const aimedPitch=lock.exit?0:-Math.PI/2,aimedYaw=lock.exit?Math.PI:lock.yaw;
 if(!lock.crossed){
  const t=smoothStep(clamp(lock.age/3,0,1));
  poseCoreLock(V.mix(lock.pos,lock.exit?coreOutlet:outside,t),lock.yaw+normAngle(aimedYaw-lock.yaw)*t,lock.pitch+(aimedPitch-lock.pitch)*t,lock.roll*(1-t));
  if(lock.age<3)return;
  snapshotExpedition();lock.crossed=true;r.inside=!lock.exit;
  bolts=[];debris=[];beamShots=[];eventsFX=[];flight.cam=null;
  if(lock.exit){
   fileShellCalls(r,key=>['coreSignal','coreCount','coreLight'].includes(key));
   r.exitAt=r.clock;r.heard=r.heard.filter(key=>!key.endsWith('Hull10'));setupLairSector();s.phase='keel';s.age=0;delete s.ships.kade;delete s.ships.ward;
   buildLairFlight();
  }else{
   fileShellCalls(r,key=>key.includes('Hull'));
   if(radio&&((radio.flightOrder||'').includes('Hull')||radio.speaker==='Ship computer')){AudioDeck.stopVoice();radio=null}
   r.chamberRevision=1;setupLairCore();s.phase='passage';s.age=0;r.enteredAt=r.clock;
  }
  updateEnvironment(0);selectExpedition();
 }
 const t=smoothStep(clamp((lock.age-3)/2.4,0,1));
 if(lock.exit)poseCoreLock(V.add(under,[0,-240-120*t,0]),0,-Math.PI/2,0);
 else poseCoreLock(V.mix(coreInlet,[20,31,1286],t),Math.PI,0,0);
 if(lock.age<5.4)return;
 delete r.lock;flight.cam=null;s.checkpoint=flight.pos.slice();selectExpedition();save();
 if(lock.exit)return;
 queueFlightOrders(r,'coreSignal','coreCount','coreLight');queueExpedition('ribs');save();
 // Save after the player has control, with no transition state in the retry slot.
 s.coreCheckpoint=JSON.parse(JSON.stringify(p));save();
}
// The exterior can be completely cold when loading a pilot in the chamber.
// Spread first draws across the opaque portion of the exit. Keep this
// renderer cursor out of the saved mission and the simulation clock.
const coreLockDraws=new WeakMap();
function coreLockWarmup(lock){
 if(!lock?.exit||!lock.crossed||lock.age<3||lock.age>=3.4)return null;
 let pass=coreLockDraws.get(lock);
 if(!pass){
  // The frame that crossed already rebuilt the sector and the rock field.
  pass={next:0,until:0};coreLockDraws.set(lock,pass);
 }else pass.until=performance.now()+7;
 return pass;
}
function drawCoreLock(w,h){
 const lock=p.mission?.expeditionState?.plasmaWatch?.lock;if(!lock)return;
 const opacity=smoothStep(clamp((lock.age-1.7)/1.05,0,1))*smoothStep(clamp((4.5-lock.age)/1.1,0,1));
 if(!opacity)return;
 pen.save();pen.globalAlpha=opacity;pen.fillStyle='#151f29';pen.fillRect(0,0,w,h);pen.restore();
}
function drawLairCore(r){
 const lock=p.mission.expeditionState.plasmaWatch.lock;
 if(lock?.exit&&lock.age>=2.75&&p.mission.lairChart){
  // The shutter is fully closed. Build the shell and then its collision
  // tree on separate frames if the pilot resumed from inside the vault.
  const hull=Landmarks.choirLair(true);
  if(lock.age>=2.87)contactTree(hull);
 }
 drawLairChamber(r);
 drawCoreField(r,p.mission.expeditionState.plasmaWatch);
}

function fileShellCalls(r,keys){
 for(const key of r.calls.slice()){
  if(!keys(key))continue;
  const [speaker,line]=lairTalk[key];recordTransmission(line,speaker);
  r.calls.splice(r.calls.indexOf(key),1);(r.filed??=[]).push(key);
 }
}
function updateCoreReturn(s){
 const r=s.plasmaWatch,age=r.clock-r.exitAt,gap=dist(flight.pos,plasmaPoint(-970,0,10819));
 if(age>=2)queueFlightOrders(r,'keelRead','keelLoad','keelGuard');
 if(s.phase==='keel'&&age>=15){
  for(const role of ['kade','ward']){const ship=expeditionShip(role);if(ship)ship.health=Math.min(ship.maxHealth,ship.health+.9*ship.maxHealth)}
  queueFlightOrders(r,'keelLeave');cellPhase('open');
 }
 const count=gap<=5000?4:gap<=8000?2:0;
 if(count>(r.interceptors||0)){
  for(let i=r.interceptors||0;i<count;i++)plasmaFormation(s,'J',i,false);
  r.interceptors=count;save();
 }
 if(gap<=3500)queueFlightOrders(r,'holeRequest','holeSignal','holeAnswer');
 if(gap<=500&&!r.dockOrder){r.dockOrder=true;selectExpedition();save()}
 if(gap<=100&&!r.apertureHeld){r.apertureHeld=true;save()}
}
function shellWingFloor(s){
 const r=s.plasmaWatch;
 // M12 uses maximum hull loss: .95 before contact, zero through the briefing,
 // .99 on the generator run, and .95 again on the way back out.
 if(r.contactAt!=null&&r.exitAt==null)return s.phase==='approach'?1:.01;
 return .05;
}
function shellWingDamage(s,e,priorHull,priorShield){
 const r=s.plasmaWatch,floor=shellWingFloor(s);
 e.health=Math.max(e.health,Math.min(priorHull,e.maxHealth*floor));
 e.shield=Math.max(e.shield,Math.min(priorShield,e.maxShield*floor));
 if(e.shield>0&&e.escortFit?.charge!=null){
  delete e.escortFit.charge;delete e.escortFit.rebuild;
 }
 if(r.inside||r.revealAt==null)return;
 for(const n of [70,40,10]){
  if(e.health>e.maxHealth*n/100)continue;
  const key=e.expeditionRole+'Hull'+n;
  if(r.exitAt!=null&&n!==10)continue;
  queueFlightOrders(r,key);
 }
}
