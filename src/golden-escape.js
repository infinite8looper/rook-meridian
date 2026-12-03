'use strict';

function collarCameraActive(){
 const s=p?.mission?.expeditionState;
 return !!(s?.escapeCollar&&s.leg==='ice'&&s.phase==='start'&&s.age<12&&!s.manualCamera&&p.mission.system===p.system);
}
function collarCamera(chase){
 const s=p.mission.expeditionState,planet=laneRoutePort('Sprague'),b=berthFrame(planet);
 const center=planet.landingRing,run=smoothStep(clamp((s.age-2)/8,0,1));
 const aspect=renderer.canvas.clientWidth/renderer.canvas.clientHeight||1.6;
 const offset=V.mul([126+run*156,26+run*35,58+run*75],1/Math.min(1,aspect+.10));
 const eye=mountToWorld(offset,center,b.basis,1);
 return blendCamera(chase,lookAt(eye,center,.92),smoothStep(clamp(s.age/.64,0,1))*smoothStep(clamp((12-s.age)/1.35,0,1)));
}
function saveCollarDeparture(){
 const s=p.mission?.expeditionState;
 if(!s?.escapeCollar||s.digCheckpoint||expeditionLeg()!=='ice')return;
 save();s.digCheckpoint=JSON.parse(JSON.stringify(p));save();
}

const collarFleet=[
 ['fighter0','fighter',[-15650,259,2856],'pilot'],['fighter1','fighter',[-15263,238,2948],'kade'],
 ['heavy0','heavy',[-16368,321,2447],'senet'],['heavy1','heavy',[-16416,321,461],'senet'],['heavy2','heavy',[-16406,338,387],'kade'],
 ['gunboat0','gunboat',[-16237,233,4769],'pilot'],['gunboat1','gunboat',[-16444,303,655],'pilot'],['cruiser','cruiser',[-16237,263,4789],'pilot']
];
const collarReserves=[[-14574,-202,2453],[-14561,-202,2513],[-14736,-202,2526],[-14974,-202,2490],[-15100,-202,2413]];
function buildCollarFleet(s){
 const run=s.escapeCollar;if(!run.attack||run.gone)return;
 const types={fighter:[15,145,3,8],heavy:[18,230,3.2,9],gunboat:[35,720,12,29],cruiser:[36,1150,20,60]};
 const ships=run.wave?collarReserves.map((pos,i)=>['reserve'+run.wave+'-'+i,'fighter',pos,'pilot']):collarFleet;
 for(const [index,[role,type,pos,pursuit]] of ships.entries()){
  const [model,hp,scale,r]=types[type],gunboat=type==='gunboat',capital=gunboat||type==='cruiser';
  const heading=run.wave?[.2747,-.0077,.9613,.0212]:type==='fighter'?[.08207,.019177,.995299,.047721]:type==='cruiser'?[.098992,.019986,.993758,.047388]:[-.136993,.008307,.989236,.050755];
  const {yaw,pitch}=surveyFormation(pos,heading,(x,y,z)=>[x,y,z]);
  expeditionActor(role,'Directorate '+({fighter:'interceptor',heavy:'heavy fighter',gunboat:'gunboat',cruiser:'cruiser'})[type]+' '+(index+1),model,pos.slice(),hp,true,
   {collarPursuit:pursuit,gunboat,collarCruiser:type==='cruiser',capital,scale,r,yaw,pitch,gunIndex:capital?reliefGunIndex():type==='heavy'?8:5});
 }
}
function moveCollarShip(e,s,dt){
 const run=s.escapeCollar,role=e.expeditionRole,inside=wickIcePocket();
 if(e.collarPursuit){
  if(s.phase!=='start'){
   const age=run.withdraw||0;e.cloak=clamp(age/2,0,1);
   steerPatrol(e,[-15565,0,3765],410,dt);return true;
  }
  const target=e.collarPursuit==='pilot'?flight:expeditionShip(e.collarPursuit);
  if(!target)return false;
  const distance=dist(e.pos,target.pos),hold=s.age<12&&!s.manualCamera;
  if(e.collarPursuit!=='pilot'&&dist(target.pos,inside)<4500){
   const outside=V.add(inside,V.mul(V.unit(V.sub(e.pos,inside)),4550));
   steerPatrol(e,outside,305,dt);return true;
  }
  if(hold||distance>1000){
   const offset=V.unit(V.sub(e.pos,target.pos)),aim=V.add(target.pos,V.mul(offset,hold?850:730));
   if(e.collarPursuit!=='pilot'&&dist(aim,inside)<4500){
    steerPatrol(e,V.add(inside,V.mul(V.unit(V.sub(aim,inside)),4500)),305,dt);return true;
   }
   steerPatrol(e,aim,e.capital?192:395,dt);return true;
  }
  if(e.capital){
   if(distance>590)steerPatrol(e,target.pos,105,dt);
   updateDefenseBattery(e,target,dt);return true;
  }
  return false;
 }
 if(!['kade','senet'].includes(role))return false;
 if(s.phase==='start'&&!run.route){
  const first=role==='kade'?[-16146,42,3902]:[-16116,64,3942];
  if(!run[role+'Out']&&steerPatrol(e,first,195,dt))run[role+'Out']=true;
  if(run[role+'Out'])steerPatrol(e,role==='kade'?[-16575,41,3883]:[-16545,66,3915],180,dt);
  return true;
 }
 if(s.phase==='start'||s.phase==='listen'&&!run.formation){
  steerPatrol(e,V.add(inside,role==='senet'?[-70,28,-100]:[65,18,60]),430,dt);return true;
 }
 const slot=role==='senet'?[-75,30,-105]:[0,0,0];
 steerPatrol(e,V.add(wickSite(),V.add(slot,[0,0,260])),410,dt);return true;
}
function updateCollarEscape(s,dt){
 const run=s.escapeCollar,ice=wickIcePocket(),range=dist(flight.pos,ice);
 if(s.phase==='start'){
  if(s.age>=2&&!run.attack){
   const center=laneRoutePort('Sprague').landingRing;
   p.digRingLost=true;p.digFractureAge=0;run.attack=true;buildCollarFleet(s);
   effect3D('detonation',center,94);burst(center,'#ffae6e',38,62);soundAt('explosion',center,{size:94});
   queueFlightOrders(run,'ringLost','collarFlash','collarWhere','collarAsk','cloud','collarRun');save();
  }
  if(run.attack){
   for(const [i,delay] of [1.18,2.65,4.35].entries()){
    const age=p.digFractureAge||0;if(age<delay||(run.vents||0)>i)continue;
    const piece=world.find(e=>e.digQuarter===i);if(!piece)continue;
    const angle=(i+.54)*Math.PI/2,point=mountToWorld([Math.cos(angle),Math.sin(angle),-.14],piece.pos,V.basis(piece.yaw,piece.pitch,piece.roll),piece.scale);
    effect3D('detonation',point,35+i*8);soundAt('explosion',point,{size:35+i*8});run.vents=i+1;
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
