'use strict';

// Offsets are on Wick Sound's own model. The ten-second fuse uses the survey station's original event times.
const wickFuseCues=[
 [0,0,36],[1.96,1,52],[2.96,2,46],[4.2,3,0],[4.84,3,46],[4.84,4,43],
 [5,5,65],[5,6,76],[6,0,0],[6.6,0,0],[7,0,0],[7.5,0,0],[8,0,0],
 [8.3,0,0],[9,0,0],[9.5,3,0],[9.95,7,110]
];
function wickBreakupCameraActive(){
 const s=p?.mission?.expeditionState;
 // The deck and the outgoing berth sequence still belong to the pilot.
 return !!(s?.wickAssault&&s.leg==='breakout'&&s.phase==='start'&&!flight.sequence&&s.age<11&&!s.manualCamera&&p.mission.system===p.system);
}
function wickBreakupCamera(){
 const center=wickSite(),age=expeditionState().age,{clientWidth,clientHeight}=renderer.canvas;
 const ratio=clientWidth/clientHeight||1.6;
 const travel=smoothStep(clamp(age/10,0,1));
 // This is a fixed perimeter feed. The cockpit faces the other way, so
 // cut back at eleven seconds instead of spinning across the wreck.
 // Keep the dish clear of the return button and the landing gear above
 // the two-line radio caption on a 568 x 320 screen.
 const inset=.24*clamp((410-(clientHeight||410))/90,0,1);
 const distance=Math.max(1+inset*(1-travel),(16/9)/ratio);
 const eye=V.add(center,V.mul([-57-travel*51,46+travel*12,141+travel*30],distance));
 return lookAt(eye,V.add(center,[11,4,10]),.94);
}

// Use the same local coordinates on the assembled station and the moving
// sections. The fuse and fracture clocks survive a reload between impacts.
const wickBreaches=[
 // Time, section, outlet, direction, jet length in metres. Cast back
 // down each jet to the first exposed triangle, then stand off 2 mm.
 [0,1,[.961463,.403019,.334928],[-.32,.57,1],22],
 [1.96,0,[.094356,.329037,-.191034],[.15,1,-.38],34],
 [2.96,2,[-.772287,.681532,.034029],[-1,.32,.45],29],
 [4.84,1,[.470808,-.005924,.344885],[-.55,.69,.14],19],
 [4.84,1,[1.709197,.056131,.578187],[.72,.48,.38],24],
 [5,0,[-.370575,.058057,.167956],[-1,.1,.62],38],
 [5,1,[.922014,.405035,-.132014],[.4,1,-.4],25],
 [9.95,0,[.123112,-.460038,.191606],[.31,-1,.16],49]
];
function drawWickBreaches(r,e,rot,part){
 const state=p.mission?.expeditionState;
 const time=part===null?(state?.wickAssault&&state.leg==='breakout'?state.age:0):10+(p.wickFractureAge??18);
 if(!time||time>=23)return;
 for(const [i,[start,section,socket,normal,length]] of wickBreaches.entries()){
  if(part!==null&&part!==section)continue;
  const age=time-start;
  if(age<=0||age>=13)continue;
  const origin=mountToWorld(socket,e.pos,rot,48),axis=worldWeaponAxis(V.unit(normal),rot);
  const pressure=Math.min(1,age*5)*(1-smoothStep(clamp((age-5)/8,0,1)));
  const heat=pressure*(.85+.12*Math.sin(age*19+i)+.03*Math.cos(age*43));
  r.glow(origin,[heat,.29*heat,.055*heat],7+3*heat);
  // A narrow core of hot metal gives way to an expanding fan of vapour.
  for(let k=0;k<21;k++){
   const u=(age*.68+k/21)%1;
   if(u>age*.68)continue;
   const phase=k*2.4+i,spread=length*u*u*.17;
   const path=V.add(V.mul(axis,length*u),V.mul([Math.cos(phase),Math.sin(phase),Math.sin(phase*3)],spread));
   const pt=V.add(origin,path),a=pressure*(1-u)**1.6;
   if(k%4===0){
    if(a>.1)r.beam(pt,V.sub(pt,V.mul(axis,Math.min(1.7*a,length*u))),a>.52?'#ffbd65':'#ac4925',.17);
   }else{
    const hot=heat*(1-u)**8;
    r.glow(pt,[.13*a+.46*hot,.16*a+.14*hot,.19*a],2+u*length*.27);
   }
  }
 }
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
  const pos=wickGalleryPoint(port,wickBreaches[mount][2]);
  if(size){effect3D('detonation',pos,size);burst(pos,'#ffab71',Math.round(size/4),size*.7)}
  soundAt('explosion',pos,{size:size||34+time*5});
 }
 if(s.age<10)return;
 port.dead=true;p.wickDestroyed=true;p.wickFractureAge=0;
 addWickGallery();save();
}

// The hole admits manual traffic before Kade finishes her briefing. Keep
// Orders on her wing until the instruction to go first has actually played.
function wickRouteGuide(s,e,note,navigate){
 const run=s.wickAssault||s.wickReturn;
 const defend=()=>{
  const count=expeditionHostiles().length;
  if(count){
   const select=globalThis.navigator?.maxTouchPoints>0?'Combat → Nearest hostile.':'R targets a hostile.';
   return note('Protect the Dapple Mare · '+count+(count===1?' attacker.':' attackers.'),'Stay near Kade. '+select);
  }
  return note('Stay with the Dapple Mare.','Hold for Kade’s report.');
 };
 if(s.wickAssault){
  if(s.phase==='start')return defend();
  if(s.phase==='clear')return note('Hold near Senet’s freighter.',run.heard.includes('wickStatus')?
   'The gate is watched. Wait for Senet’s route.':'Listen for the damage report.');
  if(run.calls&&!run.released&&(!run.open||!e||dist(flight.pos,e.pos)>2500)){
   if(flight.autoMode==='formation'&&getE(flight.auto)?.expeditionRole==='kade')
    return note('Follow Kade to the survey hole.','Formation engaged. Stay on her wing.');
   return navigate('Close to 2.5 km of the survey hole.','Go To survey hole',true);
  }
  if(run.calls&&!run.released)return note('Hold at the survey hole.','Wait for Kade’s clearance.');
  return navigate('Cross to Scholar’s Reach first.','Dock with survey hole');
 }
 if(s.phase==='start'){
  if(!run.route)return note('Regroup after the crossing.','Wait for Kade to mark the relay.');
  return navigate('Lead Senet to the Amber Crossing relay.','Go To relay',true);
 }
 if(s.phase==='decloak')return note('Hold near the relay.','Two drive wakes to starboard. Wait for Kade.');
 if(s.phase==='hail'){
  if(run.heard.includes('vollAgree'))return note('Wait for Voll’s course.','She will mark a passage to Greyhaven.');
  if(run.heard.includes('vollWitness'))return note('Keep holding fire.','Listen for Kade’s decision.');
  if(run.heard.includes('defect'))return note('Hold fire and listen.','Two pilots say they refused an order at Wick Sound.');
  return note('Hold fire.','Wait for the two ships to identify themselves.');
 }
 if(s.phase==='guide')return navigate('Follow Voll to the Greyhaven hole.','Go To passage',true);
 const deck=gunDeckStage(expeditionShip('flag'));if(deck)return note(deck.order,deck.detail);
 if(s.phase==='attack'&&s.margravineRun?.fuseAt!=null)return note('Get clear of the Margravine.','Her crew is abandoning ship.');
 if(s.phase==='intercept'||s.phase==='attack')return note('Hold with Senet’s freighter.',
  s.margravineRun?.heard?.includes('ambush')?'Wait for Voll’s pass before engaging the escorts.':'Listen to Kade and Voll.');
 if(s.phase==='battle')return defend();
 return navigate('Take the cleared passage to Greyhaven.','Dock with passage');
}

function updateWickPassage(s){
 const run=s.wickAssault,lead=expeditionShip('kade'),hole=expeditionPortal('hole','Cambridge');
 // A pilot who already received the hole clearance in an earlier build keeps it.
 if(!run.calls&&s.phase==='hole')return;
 if(!run.calls){
  run.calls=[];run.heard=s.heard.includes('brawl')?['brawl','wickHit']:[];
  if(!run.heard.length)queueFlightOrders(run,'wickHit','wickRefusal','brawl');
 }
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
   run.released=true;if(flight.autoMode==='formation'&&getE(flight.auto)===lead)manualFlight(false);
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
   s.defectorFix=V.add(flight.pos,V.mul(flight.direction[0],500));manualFlight(false);flight.throttle=0;
   expeditionPhase('decloak');
  }
 }else if(s.phase==='decloak'&&s.age>=2){
  queueFlightOrders(run,'vollContact','defect','doubt','vollOrder','vollPrice','choose','vollWitness','vollAgree','vollFix');expeditionPhase('hail');
 }else if(s.phase==='hail'){
  if(run.heard.includes('vollContact')){
   run.closeAt??=s.age;
   run.cameraTravel=Math.min(1,(run.cameraTravel||0)+dt/1.3);
  }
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
// Amber Crossing reference, 16:10. Offsets belong to the courier's local
// frame, so the shot survives a different approach heading or a reload.
function vollCloseFrame(){
 const [right,up,nose]=flight.direction;
 const axis=V.unit(V.add(V.mul(right,.73),V.add(nose,V.mul(up,-.31))));
 const side=V.unit(V.cross(up,axis)),rise=V.cross(axis,side);
 return [side,rise,axis];
}
// Expose for sunlit paint. The same ice cloud remains in the background
// and recovers its usual brightness on the way back to the canopy.
function exposeAmberCamera(view,weight){
 const [side,rise,axis]=vollCloseFrame();
 const cloudAxis=V.unit(V.add(axis,V.add(V.mul(side,.48),V.mul(rise,.29))));
 return {...view,amber:weight,backgroundGain:1-.71*weight,cloudAxis};
}
function amberRakingLight(weight,linear){
 const axes=vollCloseFrame();
 const ray=(dir,color)=>({axis:V.unit(worldWeaponAxis(dir,axes)),rgb:color});
 const lights={weight,ambient:[.083,.078,.091],rays:[
  ray([-.50,.74,.57],[1.51,.94,.51]),
  ray([.36,.72,-.64],[.34,.29,.27])
 ]};
 if(!linear){
  lights.ambient=lights.ambient.map(v=>Math.sqrt(v));
  for(const light of lights.rays)light.rgb=light.rgb.map(v=>Math.sqrt(v)*.74);
 }
 return {sample:()=>lights};
}
function vollCloseCamera(age,aspect){
 const axes=vollCloseFrame();
 // Very slow dolly behind Rook while the two calls are compared. Leave
 // room for the wider rear quarter of the pilot's ship on narrow screens.
 const travel=smoothStep(clamp((age-6)/38,0,1));
 const back=20+Math.max(0,1.6/aspect-1)*25+Math.max(0,pilotModelRadius()-5)*2;
 // The wider camera distance in portrait compresses parallax. Keep
 // the wing above and left of Rook through the cut.
 const track=3*Math.min(1,aspect/1.6);
 const eye=mountToWorld([-6.94+track*travel,3.17+2.4*travel,-back-2*travel],flight.pos,axes,1);
 const aim=mountToWorld([-6.94,3.17,1],flight.pos,axes,1);
 return lookAt(eye,aim,.81,axes[1]);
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
 const closeAge=s.age-(s.wickReturn.closeAt??s.age);
 const wide=lookAt(rear,V.mix(flight.pos,lead.pos,.82),.87);
 const shot=blendCamera(wide,vollCloseCamera(closeAge,aspect),smoothStep(clamp((closeAge-4.7)/3.1,0,1)));
 return blendCamera(pair,shot,smoothStep(clamp(s.wickReturn.cameraTravel||0,0,1)));
}
function moveHailingDefector(e,s,dt){
 if(!s.wickReturn||!e.hiddenDefector||!['decloak','hail'].includes(s.phase))return false;
 if(s.phase==='decloak'){e.vel=[0,0,0];return true}
 e.cloak=clamp(1-s.age/1.1,0,1);
 if(s.wickReturn.heard.includes('vollContact')){
  const lead=e.expeditionRole==='defector0',axes=vollCloseFrame();
  const spacing=Math.max(1,(pilotModelRadius()+7)/13);
  const fix=mountToWorld(lead?[-11.95,4.08,1.1]:[.93,10.95,21],flight.pos,axes,spacing);
  const distance=dist(e.pos,fix),yaw=e.yaw,pitch=e.pitch;
  steerPatrol(e,fix,Math.min(98,distance*1.45),dt);
  const coast=smoothStep(clamp(1-distance/48,0,1));
  if(coast){
   // Finish on lateral jets. Steering straight at a fix a few centimetres
   // away used to swing the nose around just as the first call came in.
   const bow=V.unit(V.add(V.mul(axes[0],-1),V.mul(axes[2],lead?-.14:.10)));
   const heading=Math.atan2(bow[0],bow[2]),tilt=Math.asin(clamp(bow[1],-1,1));
   const level=V.basis(heading,tilt);
   const bank=Math.atan2(-V.dot(axes[1],level[0]),V.dot(axes[1],level[1]))+(lead?.09:.24);
   const turn=coast*(1-Math.exp(-dt*4));
   e.yaw=yaw+normAngle(e.yaw-yaw)*(1-coast)+normAngle(heading-yaw)*turn;
   e.pitch=pitch+(e.pitch-pitch)*(1-coast)+(tilt-pitch)*turn;
   e.roll+=normAngle(bank-e.roll)*turn;
  }
 }
 return true;
}
