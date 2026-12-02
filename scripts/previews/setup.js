// This file runs in the capture browser only.
async function preparePreview(scene){
 p=newPilot('classic');
 Object.assign(p,{rank:22,credits:83000,havenStone:{evidence:'ticket'},concordClearance:true});
 AudioDeck.setVoice(false);
 const wager='Battleship Wager';
 function mission(chapter,field,value){
  const def=ClassicStory[chapter],i=def.steps.findIndex(s=>s[field]===value);
  if(i<0)throw Error('Unknown mission step '+field+' '+value);
  const st=def.steps[i];
  Object.assign(p,{chapter,system:st.system||def.system,port:st.targetName||null,mission:{source:'story',index:chapter,step:i,n:0,system:st.system||def.system}});
 }
 function pointShip(axis){
  flight.yaw=Math.atan2(axis[0],axis[2]);flight.pitch=Math.asin(axis[1]);flight.roll=0;
  flight.direction=V.basis(flight.yaw,flight.pitch);flight.cam=null;
 }
 let paint;
 if(scene.kind==='sableConvoy'){
  mission(2,'barrera',true);Object.assign(p,{borderSurvey:1,copperSurvey:1,port:null});p.mission.willardRevision=6;spawnLocal();enterFlight();
  Object.assign(passageState(),{phase:'travel',convoyOrders:true,entrance:true,mark:4});buildStage(false);
  const lead=passageShip('lead'),axis=V.unit(V.sub(passagePoint(-34010,-200,62219),passageMark(3).pos));
  lead.pos=V.mix(passageMark(3).pos,passagePoint(-34010,-200,62219),.52);lead.yaw=Math.atan2(axis[0],axis[2]);lead.pitch=Math.asin(axis[1]);lead.vel=V.mul(axis,300);
  const basis=V.basis(lead.yaw,lead.pitch);
  for(const role of ['kade','wing']){const e=passageShip(role);e.pos=mountToWorld(passageWingSlots[role],lead.pos,basis,1);e.yaw=lead.yaw;e.pitch=lead.pitch;e.vel=lead.vel.slice()}
  flight.pos=mountToWorld([-112,55,-150],lead.pos,basis,1);pointShip(V.unit(V.sub(mountToWorld([22,-57,0],lead.pos,basis,1),flight.pos)));
  flight.view='cockpit';flight.vel=lead.vel.slice();flight.speed=300;focusId=objectiveId=lead.id;environment=environmentAt(flight.pos);
  if(scene.shot==='scan'){
   flight.view='chase';showHUD();scanShip(passageShip('wing'));maneuver('formation',lead);
   say(barreraRadio.paper[1],'Iona',1);if(!p.passageScanned)throw Error('Missing cargo scan');
  }
  if(!environment.crystals)throw Error('Convoy left the ice cloud');paint=()=>{renderWorld(flightCamera(1/30));overlayFlight();updateHUD()};
 }else if(scene.kind==='borderBrief'){
  mission(2,'barrera',true);Object.assign(p,{borderSurvey:1,copperSurvey:1,port:'California Minor'});p.mission.willardRevision=6;spawnLocal();stationPage('concourse');launch();
  if(!ui.querySelector('.border-brief svg'))throw Error('Missing launch chart');paint=()=>{};
 }else if(scene.kind==='witness'){
  mission(2,'kind','witness');p.mission.willardRevision=4;p.copperSurvey=1;p.port=null;
  spawnLocal();enterFlight();placeWitnessArrival('New York');
  for(let i=0;i<3000&&!bolts.some(b=>b.witnessVolley&&b.age>.17);i++)updateFlight(1/30);
  if(!bolts.some(b=>b.witnessVolley)||!witnessCameraActive())throw Error('Missing patrol volley or civilian camera');
  paint=()=>{renderWorld(flightCamera(1/30),true);resizeOverlay();updateHUD()};
 }else if(scene.kind==='copper'){
  const apron=scene.shot==='apron';mission(2,'willardMeeting',apron?'hearth':'moon');
  p.mission.willardRevision=5;p.copperSurvey=1;p.ashbyQuestion='windows';spawnLocal();
  if(scene.shot==='flight'){
   enterFlight();const moon=laneRoutePort('California Minor'),b=berthFrame(moon);
   flight.pos=mountToWorld([95,38,480],b.mouth,b.basis,1);pointShip(V.unit(V.sub(b.mouth,flight.pos)));
   flight.view='cockpit';focusId=objectiveId=moon.id;flight.vel=V.mul(flight.direction[2],72);flight.speed=72;
   p.mission.copperComms={heard:['outer'],queue:[]};radio=null;copperComms(p.mission);
   paint=()=>{renderWorld(flightCamera(1/30));overlayFlight();updateHUD()};
  }else{
   if(apron){
    p.mission.warningLine=warningDialogue('apron').findIndex(line=>line[1]===warningMemory.windows[1]);openWarningRoom();
   }else{
    openWarningRoom();
    for(let i=0;i<20&&p.mission.canteenPhase!=='offer';i++)warningAction('next');
    if(p.mission.canteenPhase!=='offer')throw Error('Missing escort offer');
    if(scene.shot==='news'){
     warningAction('accept');for(let i=0;i<12&&!p.lonnerBulletin;i++)warningAction('next');
     if(!p.lonnerBulletin)throw Error('Missing canteen bulletin');
    }
   }
   paint=()=>{};
  }
 }else if(scene.kind==='custody'){paint=custodyPreview(scene.shot,mission,pointShip)}else if(scene.kind==='cockpit'){paint=await cockpitPreview(scene)}else if(scene.kind==='room'){
  const {chapter,field,location,cue}=scene;
  const rooms={
   arch:[archLines,showArchRoom],bell:[bellLines,showBellRoom],kessel:[kesselLines,showKesselRoom,true],
   krell:[krellLines,showKrellRoom],lair:[lairLines,showLairRoom,true],quill:[expeditionLines,showExpeditionRoom],
   rescue:[rescueLines,showPresidentialRoom,true],wager:[wagerLines,showWagerRoom],yard:[yardLines,showYardRoom]
  };
  mission(chapter,field+'Room',location);spawnLocal();stationPage('concourse');
  const [lines,show,keyed]=rooms[field],index=lines(location).indexOf(cue);
  if(index<0)throw Error('Unknown dialogue '+location+' '+cue);
  p.mission[field+'Line']=keyed?cue:index;show();
  if(!backdrop.style.backgroundImage||!ui.querySelector('.hearth-dialogue p'))throw Error('Dialogue failed to open: '+location);
  paint=()=>{};
 }else if(scene.kind==='dealer'){
  Object.assign(p,{system:scene.system,port:scene.port});spawnLocal();
  const index=U.ships.findIndex(s=>s.name===scene.ship);
  counter.selected.ship=index;counter.spin=false;counter.heading=.7;counter.tilt=.26;stationPage('ships');
  if(index<0||counter.selected.ship!==index||!ui.querySelector('#displaymodel'))throw Error('Ship unavailable: '+scene.ship);
  paint=()=>viewerFrame(0);
 }else if(scene.kind==='window'){
  p.system='Dublin';p.port=wager;spawnLocal();stationPage('concourse');showWagerWindows('finish');
  if(lastPortTab!=='wagerWindow-finish')throw Error('No view of finish');
  paint=()=>renderWagerWindow(0);
 }else if(scene.kind==='approach'){
  p.system=scene.system||'Dublin';p.ship=U.ships.findIndex(h=>h.model===45);p.port=null;if(p.system==='California'){p.copperSurvey=1;p.borderSurvey=1}spawnLocal();enterFlight();
  const port=laneRoutePort(scene.port||wager),b=berthFrame(port);flight.pos=mountToWorld([-45,11,109],b.mouth,b.basis,1);
  pointShip(lookAt(flight.pos,b.mouth).basis[2]);flight.view='chase';flight.vel=[0,0,0];focusId=port.id;updateHUD();
  ui.querySelector('[data-mode=dock]').click();
  const r=flight.sequence.berthRoute;approachFrame(r.brake+r.hold+r.arcTime+r.final.duration*(scene.progress??.27));
  paint=()=>approachFrame(0);
 }else if(scene.kind==='race'){
  mission(5,'kind','wagerRace');const s=wagerState();Object.assign(s,{phase:'lap',passed:15,rivalPassed:15,time:53.4});
  spawnLocal();enterFlight();const gate=wagerGate(15);pointShip(gate.gateAxis);
  flight.pos=V.add(gate.pos,V.mul(gate.gateAxis,-235));flight.vel=V.mul(gate.gateAxis,320);flight.speed=320;
  const rival=wagerRival();rival.pos=mountToWorld([32,6,72],flight.pos,flight.direction,1);
  rival.yaw=flight.yaw;rival.pitch=flight.pitch;rival.vel=flight.vel.slice();selectWager();
  paint=()=>{renderWorld(flightCamera(0));overlayFlight();updateHUD()};
 }else throw Error('Unknown scene '+scene.kind);
 loadFlightArt();paint();
 // Trigger lazy model and CSS images before taking the final frame.
 const css=backdrop.style.backgroundImage.match(/url\(["']?([^)"']+)/);
 if(css){const frame=new Image();frame.src=css[1];await frame.decode()}
 for(const animation of document.getAnimations()){
  if(Number.isFinite(animation.effect?.getTiming()?.iterations)&&animation.effect?.getTiming()?.iterations===1)animation.finish();
  else {animation.pause();animation.currentTime=0}
 }
 await document.fonts.ready;
 await Promise.all([...Art.images.values()].map(im=>im.decode()));
 paint();await document.fonts.ready;
}
