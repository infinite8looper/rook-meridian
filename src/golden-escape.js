'use strict';

function collarCameraActive(){
 const s=p?.mission?.expeditionState;
 return !!(s?.escapeCollar&&s.leg==='ice'&&s.phase==='start'&&s.age<12&&!s.manualCamera&&p.mission.system===p.system);
}
function collarCamera(){
 const s=p.mission.expeditionState,planet=laneRoutePort('Sprague'),b=berthFrame(planet);
 const center=planet.landingRing,run=smoothStep(clamp((s.age-2)/8,0,1));
 const aspect=renderer.canvas.clientWidth/renderer.canvas.clientHeight||1.6;
 const offset=V.mul([113+run*87,24+run*17,61+run*57],1/Math.min(1,aspect+.10));
 const eye=mountToWorld(offset,center,b.basis,1);
 // The survey relay is already aimed at the collar. A flying blend
 // from the nose camera would cut through the steel as it pans back.
 return lookAt(eye,center,.92);
}
// Structural failures are timed from the saved fracture clock. Keep the
// moving hot seam on its own piece. Free fragments coast from the point
// and orientation at rupture, even if the camera arrives after the flash.
const collarBreachTimes=[0,1.18,2.65,4.35];
function collarJoint(piece,rot=V.basis(piece.yaw,piece.pitch,piece.roll)){
 const a=piece.digQuarter*Math.PI/2;
 return mountToWorld([Math.cos(a),Math.sin(a),-.14],piece.pos,rot,piece.scale);
}
function drawSurveyCollar(e,r,rot,range){
 const i=e.digQuarter,t=p.digRingLost?(p.digFractureAge||0)-collarBreachTimes[i]:-1;
 const powered=t<0;
 r.mesh('dig-collar-'+i+(powered?'':'-cold'),()=>Landmarks.surveyCollar(i,powered),e.pos,e.scale,rot,17,'#ffffff','art/material-hull.webp');
 if(range>1800)return;
 if(powered){
  for(let k=0;k<4;k++){
   const a=(i*4+k+.5)*Math.PI/8;
   const light=mountToWorld([.873*Math.cos(a),.873*Math.sin(a),.064],e.pos,rot,e.scale);
   r.glow(light,'#70cfff',1.35);
  }
  return;
 }
 if(t>10)return;
 const fire=collarJoint(e,rot),a=i*Math.PI/2;
 const heat=(1-t/10)**2;
 r.glow(fire,'#ff6817',heat*(4.7+.8*Math.sin(29*t)));
 // Two hot cut edges run across the exposed spine and outer conduit.
 for(const rad of [.95,1.047]){
  const point=z=>mountToWorld([rad*Math.cos(a),rad*Math.sin(a),z],e.pos,rot,e.scale);
  r.beam(point(-.29),point(.065),heat>.5?'#ffb24d':'#d4511e',.26*heat);
 }
 if(t>4.8)return;
 const start={...e};
 placeCollarAt(start,collarBreachTimes[i]);
 const base=collarJoint(start),axes=V.basis(start.yaw,start.pitch,start.roll);
 const rand=seeded('broken survey cradle '+i);
 for(let k=0;k<58;k++){
  const speed=8+rand()**2*43,life=.48+rand()**2*4.3;
  const d=V.unit([rand()-.5,rand()-.5,(rand()-.34)*1.25]),lag=rand()*.32;
  const elapsed=t-lag;
  if(elapsed<=0||elapsed>=life)continue;
  const head=mountToWorld(d,base,axes,speed*elapsed);
  const tail=mountToWorld(d,base,axes,speed*Math.max(0,elapsed-(k%3?.067:.018)));
  const fade=1-elapsed/life;
  const tint=k%3?(fade>.72?'#fff0aa':fade>.32?'#ff9e33':'#d35617'):'#d3e3ee';
  r.beam(head,tail,tint,(k%3?.105:.25)*fade);
  if(k%4===1)r.glow(head,tint,.87*fade);
 }
}
function saveCollarDeparture(){
 const s=p.mission?.expeditionState;
 if(!s?.escapeCollar||s.digCheckpoint||expeditionLeg()!=='ice')return;
 save();s.digCheckpoint=JSON.parse(JSON.stringify(p));save();
}

const collarFleet=[
 ['fighter0','fighter',[-15650,259,2856],'pilot'],['fighter1','fighter',[-15263,238,2948],'kade'],
 ['heavy0','heavy',[-16368,321,2447],'senet'],['heavy1','heavy',[-16416,321,461],'senet'],['heavy2','heavy',[-16406,338,387],'kade'],
 ['gunboat0','gunboat',[-16402,233,4669],'pilot'],['gunboat1','gunboat',[-16444,303,655],'pilot'],['cruiser','cruiser',[-16237,263,4789],'pilot']
];
const collarReserves=[[-14574,-202,2453],[-14561,-202,2513],[-14736,-202,2526],[-14974,-202,2490],[-15100,-202,2413]];
function buildCollarFleet(s){
 const run=s.escapeCollar;
 // Face down the outbound rail before the first rendered frame. Early
 // launch saves had both ships pointing back into the collar.
 for(const role of ['kade','senet']){
  const e=expeditionShip(role);
  if(!e)continue;
  if(s.phase==='start'&&!run.route&&!run[role+'Out']&&!V.len(e.vel)){
   const delta=V.sub(collarFirstFix(role),e.pos);
   e.yaw=Math.atan2(delta[0],delta[2]);e.pitch=Math.atan2(delta[1],Math.hypot(delta[0],delta[2]));
  }
  e.thrust=collarDrive(V.len(e.vel));
 }
 if(!run.attack||run.gone)return;
 const types={fighter:[15,145,3,8],heavy:[18,230,3.2,9],gunboat:[35,720,12,29],cruiser:[36,1150,20,60]};
 const ships=run.wave?collarReserves.map((pos,i)=>['reserve'+run.wave+'-'+i,'fighter',pos,'pilot']):collarFleet;
 for(const [index,[role,type,pos,pursuit]] of ships.entries()){
  const [model,hp,scale,r]=types[type],gunboat=type==='gunboat',capital=gunboat||type==='cruiser';
  const heading=run.wave?[.2747,-.0077,.9613,.0212]:type==='fighter'?[.08207,.019177,.995299,.047721]:type==='cruiser'?[.098992,.019986,.993758,.047388]:[-.136993,.008307,.989236,.050755];
  const {yaw,pitch}=surveyFormation(pos,heading,(x,y,z)=>[x,y,z]);
  // The two gunboats range first, then the cruiser opens up.
  const fire=type==='cruiser'?7:gunboat?3+index%2*2:2;
  expeditionActor(role,'Directorate '+({fighter:'interceptor',heavy:'heavy fighter',gunboat:'gunboat',cruiser:'cruiser'})[type]+' '+(index+1),model,pos.slice(),hp,true,
   {collarPursuit:pursuit,collarSlot:index,fire,gunboat,collarCruiser:type==='cruiser',capital,scale,r,yaw,pitch,gunIndex:capital?reliefGunIndex():type==='heavy'?8:5});
 }
}
function collarFirstFix(role){return role==='kade'?[-16146,42,3902]:[-16116,64,3942]}
function collarDrive(speed){return smoothStep(clamp(speed/55,0,1))*(.23+speed/210)}
function flyCollarEscort(e,s,dt){
 const run=s.escapeCollar,role=e.expeditionRole,mare=role==='senet',out=role+'Out';
 let aim,speed;
 if(s.phase==='start'&&!run.route){
  // Start banking before the elbow. Reaching the fix must not grant
  // a second tick of travel on the next leg.
  const first=collarFirstFix(role);
  if(dist(first,e.pos)<125)run[out]=true;
  aim=run[out]?(mare?[-16545,66,3915]:[-16575,41,3883]):first;
  speed=run[out]?180:195;
 }else if(s.phase==='start'||s.phase==='listen'&&!run.formation){
  aim=V.add(wickIcePocket(),mare?[-70,28,-100]:[65,18,60]);speed=430;
 }else{
  // Stop on the inbound bearing. A fix abeam of the station left
  // Rook looking across the ice with the gallery behind the dashboard.
  aim=V.add(wickSite(),mare?[321,28,-43]:[395,5,99]);speed=410;
 }
 const delta=V.sub(aim,e.pos),gap=V.len(delta),accel=mare?112:136;
 const yaw=normAngle(Math.atan2(delta[0],delta[2])-e.yaw),pitch=Math.atan2(delta[1],Math.hypot(delta[0],delta[2]));
 const turn=(mare?1.35:1.58)*dt;
 if(gap>1){
  e.yaw+=clamp(yaw,-turn,turn);e.pitch+=clamp(pitch-e.pitch,-turn,turn);
 }
 const bank=gap>25?clamp(yaw*.55,-.48,.48):0;
 e.roll+=(bank-e.roll)*(1-Math.exp(-dt*3));
 const nose=V.basis(e.yaw,e.pitch)[2],before=V.len(e.vel);
 const wanted=Math.min(speed,Math.sqrt(1.6*accel*gap),gap*3)*Math.max(0,V.dot(nose,V.unit(delta)));
 const after=before+clamp(wanted-before,-accel*dt,accel*dt);
 e.vel=V.mul(nose,gap<.25?0:after);
 e.pos=V.add(e.pos,V.mul(e.vel,dt));e.thrust=collarDrive(V.len(e.vel));
}
// A cruiser and two gunboats can be on the same bearing for several
// kilometres. Brake only the closing component, leaving tangential
// motion available to clear a crossing ship. Never move the pilot.
function clearCollarTraffic(e,from,dt){
 const ships=expeditionShips();
 ships.push(flight);
 for(const q of ships){
  if(q===e||q.docked)continue;
  const delta=V.sub(from,q.pos),gap=V.len(delta),safe=e.r+(q.r||pilotModelRadius())+32;
  if(gap>safe+340)continue;
  const axis=gap>1e-6?V.mul(delta,1/gap):[1,0,0];
  const speed=V.dot(e.vel,axis),limit=(safe-gap)*2.8;
  if(speed<limit)e.vel=V.add(e.vel,V.mul(axis,limit-speed));
 }
 e.pos=V.add(from,V.mul(e.vel,dt));
}
function moveCollarShip(e,s,dt){
 if(!e.collarPursuit){
  if(!['kade','senet'].includes(e.expeditionRole))return false;
  flyCollarEscort(e,s,dt);return true;
 }
 const from=e.pos,inside=wickIcePocket(),slot=e.collarSlot;
 const fly=(point,speed)=>{
  steerPatrol(e,point,speed,dt);clearCollarTraffic(e,from,dt);return true;
 };
 if(s.phase!=='start'){
  e.cloak=clamp((s.escapeCollar.withdraw||0)/2,0,1);
  return fly([-15565,110*(slot%3),3765+170*(slot-3)],410);
 }
 const target=e.collarPursuit==='pilot'?flight:expeditionShip(e.collarPursuit);
 if(!target)return false;
 const distance=dist(e.pos,target.pos),hold=s.age<12&&!s.manualCamera;
 if(e.collarPursuit!=='pilot'&&dist(target.pos,inside)<4500)
  return fly(V.add(inside,V.mul(V.unit(V.sub(e.pos,inside)),4550)),305);
 if(hold||distance>1000){
  const offset=V.unit(V.sub(e.pos,target.pos)),aim=V.add(target.pos,V.mul(offset,hold?850:730));
  if(e.collarPursuit!=='pilot'&&dist(aim,inside)<4500)
   return fly(V.add(inside,V.mul(V.unit(V.sub(aim,inside)),4500)),305);
  return fly(aim,e.capital?192:395);
 }
 if(e.capital){
  fly(target.pos,distance>590?105:0);
  updateDefenseBattery(e,target,dt);return true;
 }
 // A pair breaks to opposite sides rather than orbiting its target at
 // an identical range. Retain the assigned victim and normal gun banks.
 const victim=e.returnFireUntil>simTime&&dist(e.pos,flight.pos)<680?flight:target;
 prepareNpc(e);e.fire-=dt;e.slow=Math.max(0,e.slow-dt);
 updateNpcCountermeasures(e,dt);
 flyCombatPass(e,victim.pos,dt,slot);
 clearCollarTraffic(e,from,dt);
 const axis=V.unit(V.sub(victim.pos,e.pos));
 updateNpcEquipment(e,axis,dt,victim);
 // Keep tracking during the break. Fire only on an inbound run, never
 // launch a missile back through the aircraft that just flew past.
 if(!e.pass&&V.dot(axis,V.basis(e.yaw,e.pitch)[2])>.85)
  fireCombatSalvo(e,victim.pos,victim===flight?null:victim,dt);
 return true;
}
function updateCollarEscape(s,dt){
 const run=s.escapeCollar,ice=wickIcePocket(),range=dist(flight.pos,ice);
 if(s.phase==='start'){
  if(s.age>=2&&!run.attack){
   const impact=collarJoint(world.find(e=>e.digQuarter===0));
   p.digRingLost=true;p.digFractureAge=0;run.attack=true;buildCollarFleet(s);
   effect3D('detonation',impact,76);burst(impact,'#ffae6e',38,62);soundAt('explosion',impact,{size:94});
   queueFlightOrders(run,'ringLost','collarFlash','collarWhere','collarAsk','cloud','collarRun');save();
  }
  if(run.attack){
   for(let i=1;i<collarBreachTimes.length;i++){
    const age=p.digFractureAge||0;if(age<collarBreachTimes[i]||(run.vents||0)>=i)continue;
    const piece=world.find(e=>e.digQuarter===i);if(!piece)continue;
    const point=collarJoint(piece),size=27+i*8;
    effect3D('detonation',point,size);soundAt('explosion',point,{size});run.vents=i;
   }
  }
  if(run.attack&&!expeditionHostiles().length){
   run.wave=(run.wave||0)+1;buildCollarFleet(s);save();
  }
  if(!run.route&&run.heard.includes('cloud')){run.route=true;selectExpedition();save()}
  if(run.route&&range<=5000)queueFlightOrders(run,'collarEdge');
  if(run.route&&range<=3000){
   run.withdraw=0;for(const role of ['kade','senet']){
    const ally=expeditionShip(role);if(ally)ally.health=Math.max(ally.health,ally.maxHealth*.7);
   }
   queueFlightOrders(run,'listen');expeditionPhase('listen');
  }
 }else{
  if(!run.gone){
   run.withdraw=(run.withdraw||0)+dt;
   if(run.withdraw>=10){run.gone=true;for(const foe of expeditionHostiles()){foe.dead=true;delete s.ships[foe.expeditionRole]}save()}
  }
  if(s.phase==='listen'){
   if(s.age>=5)queueFlightOrders(run,'collarClear','collarDestination','hidden','believe','collarThanks');
   if(run.heard.includes('collarClear')&&!run.stopped){manualFlight();flight.throttle=0;run.stopped=true;save()}
   if(run.heard.includes('collarDestination')&&!run.formation){
    run.formation=true;maneuver('formation',expeditionShip('kade'));save();
   }
   if(run.heard.includes('hidden'))expeditionPhase('shelter');
  }else if(s.phase==='shelter'&&dist(flight.pos,wickSite())<=1500){
   queueFlightOrders(run,'collarBerth');
   if(run.heard.includes('collarBerth')){
    if(flight.autoMode==='formation'&&getE(flight.auto)?.expeditionRole==='kade')manualFlight();
    delete s.digCheckpoint;finishExpeditionLeg();return;
   }
  }
 }
 playFlightOrders(run,quillTalk);
}
