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
  bolts=[];debris=[];beamShots=[];eventsFX=[];hullBreaks=[];flight.cam=null;
  if(lock.exit){
   fileShellCalls(r,key=>['coreSignal','coreCount','coreLight'].includes(key));
   r.exitAt=r.clock;r.heard=r.heard.filter(key=>!key.endsWith('Hull10'));setupLairSector(V.add(under,[0,-240,0]));s.phase='keel';s.age=0;delete s.ships.kade;delete s.ships.ward;
   buildLairFlight();
  }else{
   fileShellCalls(r,key=>key.includes('Hull'));
   if(radio&&((radio.flightOrder||'').includes('Hull')||radio.speaker==='Ship computer')){AudioDeck.stopVoice();radio=null}
   r.chamberRevision=1;setupLairCore();s.phase='passage';s.age=0;r.enteredAt=r.clock;
  }
  updateEnvironment(0);selectExpedition();
 }
 const t=smoothStep(clamp((lock.age-3)/2.4,0,1));
 if(lock.exit){
  // The lift descends vertically. Once outside the throat, turn in the
  // cradle to meet the wing instead of handing back an empty nadir view.
  const pos=V.add(under,[0,-240-120*t,0]),lead=expeditionShip('kade');
  const q=smoothStep(clamp((lock.age-3.17)/2.22,0,1));
  const delta=lead&&V.sub(lead.pos,pos);
  const heading=lead?Math.atan2(delta[0],delta[2]):Math.PI;
  const pitch=lead?Math.atan2(delta[1],Math.hypot(delta[0],delta[2])):0;
  poseCoreLock(pos,Math.PI+normAngle(heading-Math.PI)*q,-Math.PI/2+(pitch+Math.PI/2)*q,0);
 }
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
function coreLockStroke(lock){
 if(!lock)return 0;
 return smoothStep(clamp((lock.age-1.32)/1.37,0,1))*smoothStep(clamp((4.94-lock.age)/1.46,0,1));
}
function coreLockSignal(){
 const stroke=coreLockStroke(p?.mission?.expeditionState?.plasmaWatch?.lock);
 return 1-smoothStep(clamp((stroke-.28)/.5,0,1));
}
function drawCoreLock(r,lock,hull){
 const stroke=coreLockStroke(lock);
 if(!stroke)return;
 // The pressure bell travels with the cradle as it turns between volumes.
 // Describe it in the bell's frame so crossing into a new coordinate
 // system while sealed doesn't change the distance, phase or aperture.
 const [right,up,forward]=r.cam.basis;
 // An observer behind the cradle must see the whole ship on this side
 // of the seal. Back the dish out along the optical axis and widen its
 // travel with it. Never let the hidden world leak past a wide lens.
 const depth=hull?Math.max(0,V.dot(V.sub(hull,r.cam.eye),forward)):0;
 const far=Math.hypot(...r.lens),reach=13+1.4*far;
 const scale=(1+depth/11)*Math.max(1,far/2.4);
 const slide=scale*(1-stroke)**1.45*Math.max(19,far*reach);
 const wheel=(lock.exit?1:-1)*smoothStep(clamp((lock.age-2.35)/1.55,0,1));
 const center=V.add(r.cam.eye,V.mul(forward,depth+13-2*stroke-.44*Math.sin(Math.PI*wheel)));
 // Both lamps ride the bell. Let the moving relief catch a raking key
 // and blue bounce from the opposite side even in the dark of the shaft.
 const axis=(x,y,z)=>V.unit(V.add(V.add(V.mul(right,x),V.mul(up,y)),V.mul(forward,z)));
 const lights={ambient:[.18,.23,.24],rays:[
  {axis:axis(-1,.65,-.45),rgb:[1.35,.98,.65]},
  {axis:axis(1,-.16,-.55),rgb:[.28,.67,.92]}
 ]};
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3+wheel*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
  const radial=V.add(V.mul(right,c),V.mul(up,s)),tangent=V.add(V.mul(right,-s),V.mul(up,c));
  const offset=V.add(center,V.mul(radial,slide));
  r.mesh('choir-lock-petal',Landmarks.lockPetal,offset,scale,[radial,tangent,forward],{mode:7,lights},'#ffffff','art/material-choir.webp');
 }
 return lights;
}
function drawLairCore(r){
 const s=p.mission.expeditionState;
 if(s.phase==='coreExit'&&p.mission.lairChart){
  // A cold save can resume on either side of pickup. Prepare the hull
  // and its collision tree independently during the trip to the outlet.
  prepareCoreExit(s);
 }
 drawLairChamber(r);
 drawCoreField(r,p.mission.expeditionState.plasmaWatch);
}
const coreExitPrep=new WeakMap();
function prepareCoreExit(s){
 if(!coreExitPrep.has(s)){
  const work=[()=>Landmarks.lockPetal(),()=>Landmarks.choirLair(true),()=>contactTree(Landmarks.choirLair(true))];
  // Both escorts are close to the outlet. On a resume from inside the
  // chamber even the hulls and attachment surfaces can still be cold.
  for(const type of ['Defender','Anubis']){
   const model=Models.shipIndex(type);
   work.push(()=>shipMesh(model,'#4d9c85'),()=>shipMesh(model),()=>contactTree(shipMesh(model)));
   const count=Math.max(0,...U.ships.filter(h=>h.model===model).map(h=>h.mounts));
   for(let i=0;i<count;i++)work.push(()=>weaponSocketFrame(model,i,false,[0,0,0],V.basis(),3));
   for(let i=0;i<2;i++)work.push(()=>weaponSocketFrame(model,i,true,[0,0,0],V.basis(),3));
   for(const key of [true,'thruster','shield','mine','countermeasure'])work.push(()=>fixedSocket(model,0,key));
  }
  work.push(()=>Landmarks.outerBattery(false),()=>shipMesh(38,'#b94331'),()=>shipMesh(39,'#b94331'));
  coreExitPrep.set(s,work);
 }
 coreExitPrep.get(s).shift()?.();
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
