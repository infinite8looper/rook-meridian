'use strict';

// Offsets are on Wick Sound's own model. The ten-second fuse uses the survey station's original event times.
const wickFuseMounts=[[1.12,.22,.04],[.12,.18,-.27],[-.77,.72,0],[.49,-.04,.33],[1.58,-.03,.51],[-.39,.06,.18],[.92,.25,-.13],[.1,-.27,.19]];
const wickFuseCues=[
 [0,0,36],[1.96,1,52],[2.96,2,46],[4.2,3,0],[4.84,3,46],[4.84,4,43],
 [5,5,65],[5,6,76],[6,0,0],[6.6,0,0],[7,0,0],[7.5,0,0],[8,0,0],
 [8.3,0,0],[9,0,0],[9.5,3,0],[9.95,7,110]
];
function wickBreakupCameraActive(){
 const s=p?.mission?.expeditionState;
 return !!(s?.wickAssault&&s.leg==='breakout'&&s.phase==='start'&&s.age<11&&!s.manualCamera&&p.mission.system===p.system);
}
function wickBreakupCamera(chase){
 const center=wickSite(),age=expeditionState().age,ratio=renderer.canvas.clientWidth/renderer.canvas.clientHeight||1.6;
 const travel=smoothStep(clamp(age/10,0,1));
 const eye=V.add(center,V.mul([-92-travel*48,48+travel*12,157+travel*43],1/Math.min(1,ratio+.12)));
 return blendCamera(chase,lookAt(eye,V.add(center,[12,4,0]),.95),smoothStep(clamp(age/.55,0,1))*smoothStep(clamp((11-age)/1.1,0,1)));
}
function saveWickDeparture(){
 const s=p.mission?.expeditionState;
 if(!s?.wickAssault||s.wickCheckpoint||expeditionLeg()!=='breakout'||p.wickDestroyed)return;
 save();s.wickCheckpoint=JSON.parse(JSON.stringify(p));save();
}
function wickAssaultTarget(e){
 const wing=expeditionHostiles().filter(q=>q.wickPicket!=null&&!q.gunboat).sort((a,b)=>a.wickPicket-b.wickPicket);
 const count=prefs.difficulty==='Ace'?3:2;
 if(wing.slice(0,count).includes(e)){
  if(wickBreakupCameraActive()&&!p.wickDestroyed)return laneRoutePort('Wick Sound Survey Station');
  return null;
 }
 return expeditionShip(e.wickPicket%2?'kade':'senet');
}
function updateWickFuse(s){
 const run=s.wickAssault,port=laneRoutePort('Wick Sound Survey Station');
 if(!port||p.wickDestroyed)return;
 while(run.cue<wickFuseCues.length&&s.age>=wickFuseCues[run.cue][0]){
  const [time,mount,size]=wickFuseCues[run.cue++];
  const pos=wickGalleryPoint(port,wickFuseMounts[mount]);
  if(size){effect3D('detonation',pos,size);burst(pos,'#ffab71',Math.round(size/4),size*.7)}
  soundAt('explosion',pos,{size:size||34+time*5});
 }
 if(s.age<10)return;
 port.dead=true;p.wickDestroyed=true;p.wickFractureAge=0;
 addWickGallery();save();
}

function updateWickPassage(s){
 const run=s.wickAssault,lead=expeditionShip('kade'),hole=expeditionPortal('hole','Cambridge');
 // A pilot who already received the hole clearance in an earlier build keeps it.
 if(!run.calls&&s.phase==='hole')return;
 if(!run.calls){run.calls=[];run.heard=s.heard.includes('brawl')?['brawl','wickHit']:[]}
 if(s.phase==='start'){
  updateWickFuse(s);queueFlightOrders(run,'wickHit','brawl');
  const foes=expeditionHostiles();
  if(foes.length&&lead&&dist(flight.pos,lead.pos)>3000)queueFlightOrders(run,'wickWarn');
  if(p.wickDestroyed&&!foes.length){
   queueFlightOrders(run,'wickStatus','back');
   expeditionPhase('clear');
  }
 }else if(s.phase==='clear'&&run.heard.includes('wickStatus')&&!run.repaired){
  for(const role of ['kade','senet']){const ally=expeditionShip(role);if(ally)ally.health=Math.max(ally.health,.7*ally.maxHealth)}
  run.repaired=true;save();
 }else if(s.phase==='clear'&&run.heard.includes('back')){
  p.mission.wickPassage=true;expeditionPhase('hole');queueFlightOrders(run,'wickWing','wickQuestion','wickWanted','doctor','wickVoss');
  if(lead){run.formation=true;maneuver('formation',lead)}save();
 }
 if(s.phase==='hole'&&dist(flight.pos,hole.pos)<=2500){
  queueFlightOrders(run,'wickMouth','wickFirst');
  if(!run.open){run.open=true;run.clearanceRange=dist(flight.pos,hole.pos);save()}
  if(run.heard.includes('wickFirst')&&!run.released){
   run.released=true;if(flight.autoMode==='formation'&&getE(flight.auto)===lead)manualFlight();
   selectExpedition();save();
  }
 }
 playFlightOrders(run,quillTalk);
}
function moveWickPassageShip(e,s,dt){
 if(!s.wickAssault?.formation||s.phase!=='hole'||!['kade','senet'].includes(e.expeditionRole))return false;
 const hole=expeditionPortal('hole','Cambridge'),axis=V.unit(V.sub(wickSite(),hole.pos));
 const slot=V.add(hole.pos,V.add(V.mul(axis,310),e.expeditionRole==='senet'?[-65,32,-70]:[35,16,0]));
 steerPatrol(e,slot,380,dt);return true;
}
function wickReturnRing(){return gridRing(['Battleship Broadland → gate:Omega-3',6])}
function updateWickReturn(s,dt){
 const run=s.wickReturn;
 if(s.phase==='start'){
  if(s.age>=3)queueFlightOrders(run,'wickAcross','wickLead','wickOriginAsk','wickOrigin','wickRegroup');
  if(run.heard.includes('wickLead')&&!run.route){run.route=true;selectExpedition();save()}
  const ring=wickReturnRing();
  if(ring&&run.heard.includes('wickOrigin')&&dist(flight.pos,ring.pos)<=22000){
   s.defectorFix=V.add(flight.pos,V.mul(flight.direction[0],500));manualFlight();flight.throttle=0;
   expeditionPhase('decloak');
  }
 }else if(s.phase==='decloak'&&s.age>=2){
  queueFlightOrders(run,'vollContact','defect','doubt','vollOrder','vollPrice','choose','vollWitness','vollAgree','vollFix');expeditionPhase('hail');
 }else if(s.phase==='hail'){
  if(run.heard.includes('vollContact'))run.cameraTravel=Math.min(1,(run.cameraTravel||0)+dt/1.3);
  if(run.heard.includes('vollAgree')&&!run.helm){
   if(!s.manualCamera)flight.broadcastReturn={age:0,started:simTime,cam:renderer.cam};
   run.helm=true;save();
  }
  if(run.heard.includes('vollFix')){s.margravineSurvey=true;expeditionPhase('guide')}
 }
 playFlightOrders(run,quillTalk);
}

function vollHailCameraActive(){
 const s=p?.mission?.expeditionState;
 return !!(s?.wickReturn&&['decloak','hail'].includes(s.phase)&&!s.manualCamera&&!s.wickReturn.heard.includes('vollAgree')&&p.mission.system===p.system);
}
function vollHailCamera(chase){
 const s=expeditionState(),lead=expeditionShip('defector0'),wing=expeditionShip('defector1');if(!lead||!wing)return chase;
 const axis=V.unit(V.sub(flight.pos,lead.pos)),lateral=V.unit(V.cross(axis,[0,1,0]));
 const center=V.mix(lead.pos,wing.pos,.28),aspect=renderer.canvas.clientWidth/renderer.canvas.clientHeight||1.6;
 const eye=V.add(center,V.add(V.mul(axis,68/Math.min(1,aspect+.05)),V.add(V.mul(lateral,19),[0,16,0])));
 const pair=lookAt(eye,center,.79);
 if(s.phase==='decloak')return blendCamera(chase,pair,smoothStep(clamp(s.age/.8,0,1)));
 if(!s.wickReturn.heard.includes('vollContact'))return pair;
 const approach=V.unit(V.sub(lead.pos,flight.pos)),side=V.unit(V.cross(approach,[0,1,0]));
 const rear=V.add(flight.pos,V.add(V.mul(approach,-17),V.add(V.mul(side,8),[0,5,0])));
 return blendCamera(pair,lookAt(rear,V.mix(flight.pos,lead.pos,.82),.87),smoothStep(clamp(s.wickReturn.cameraTravel||0,0,1)));
}
function moveHailingDefector(e,s,dt){
 if(!s.wickReturn||!e.hiddenDefector||!['decloak','hail'].includes(s.phase))return false;
 if(s.phase==='decloak'){e.vel=[0,0,0];return true}
 e.cloak=clamp(1-s.age/1.1,0,1);
 if(s.wickReturn.heard.includes('vollContact')){
  const offset=e.expeditionRole==='defector0'?[30,9,100]:[65,13,128];
  steerPatrol(e,mountToWorld(offset,flight.pos,flight.direction,1),98,dt);
 }
 return true;
}
