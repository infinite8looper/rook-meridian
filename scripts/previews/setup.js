// This file runs in the capture browser only.
// A departure starts in the pilot seat. Select the optional broadcast
// only for stills shot from the relay, once its live window has opened.
function selectPreviewRelay(name){
 const available=departureRelay();
 if(available!==name)throw Error('Expected '+name+' camera, found '+(available||'no relay'));
 consoleCommand('launchFeed');
}
function withoutPreviewMeshes(stage){
 const submit=renderer.mesh;
 renderer.mesh=()=>{};
 try{stage()}finally{renderer.mesh=submit}
}
function beginProjectorPreview(sable){
 p=newPilot('free');
 if(sable){
  Object.assign(p,{system:'Galileo',port:'Padua Base',veilSurvey:1,cobaltBay:2,ship:U.ships.findIndex(s=>s.name==='Kestrel Expedition')});
  if(p.ship<0)throw Error('Missing Kestrel at Sable Anchor');
  // The campaign visitor has clearance with the local crew.
  p.rep['Liberty Rogues']=60;
  p.hull=maxHull();p.shield=maxShield();
 }else Object.assign(p,{system:'New York',port:'Pittsburgh',hearthSurvey:1});
 spawnLocal();flight.view='cockpit';stationPage('concourse');
 const launchButton=ui.querySelector('[data-action="launch"]');if(!launchButton)throw Error('No launch control at '+p.port);
 launchButton.click();
 for(let i=0;i<1500&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.04);
 if(flight.sequence?.kind!=='launch'||flight.projectorLaunchAt==null)throw Error('No launch clearance for the projector capture');
 if(sable&&(!flight.sequence.mooring||p.cobaltBay!==2||isHostile(flight.sequence.port)))throw Error('Sable departure missed its freight collar');
}
function beginCopperfieldPreview(departure=false,portName='Stuttgart'){
 if(departure){
  p=newPilot('free');p.system='Stuttgart';p.port=portName;spawnLocal();stationPage('concourse');
  ui.querySelector('[data-action="launch"]').click();
  for(let i=0;i<1500&&mode==='station'&&flight.portRequest;i++)updatePortDeparture(.04);
  if(flight.sequence?.surfaceAge!==0||flight.sequence.kind!=='launch')throw Error('Copperfield pad did not clear the pilot');
  return;
 }
  p=newPilot('free');p.system='Stuttgart';p.port=null;spawnLocal();enterFlight();
  const port=laneRoutePort(portName),frame=berthFrame(port);
  flight.pos=V.add(frame.exit,V.mul(frame.axis,120));flight.speed=flight.throttle=0;flight.vel=[0,0,0];
  const inbound=V.mul(frame.axis,-1);
  flight.yaw=Math.atan2(inbound[0],inbound[2]);flight.pitch=Math.asin(inbound[1]);flight.roll=0;
  flight.direction=V.basis(flight.yaw,flight.pitch);flight.cam=null;focusId=port.id;
  renderFlightFrame(0);pilotCommand('dock');
  for(let i=0;i<15000&&mode==='flight';i++)updateFlight(.008);
  const s=flight.sequence;
  if(!s||s.kind!=='dock'||s.port!==port)throw Error('Copperfield ring did not receive the pilot');
  approachFrame(Math.max(0,s.duration-s.t)+.001);
  if(s.surfaceAge!==0)throw Error('Copperfield surface approach did not start');
}
// Live rooms hold a painting until their people arrive. Capture the room.
// `pictures` lists close-ups that are painted, which a room can play without.
async function previewRoom(name,preload,ready,pictures=[]){
 preload();
 for(const start=performance.now();!(ready()&&pictures.every(file=>Art.image(file)));){
  if(performance.now()-start>60000)throw Error(name+' did not finish loading');
  await new Promise(resolve=>setTimeout(resolve,50));
 }
}
// A live room that isn't ready draws its old painting, or nothing at all.
// Refuse that frame, and one with nobody in it, rather than publish it.
function livePreview(name,ready,draw){
 return ()=>{
  if(!ready())throw Error(name+' is not ready to draw');
  const each=motorCast.draw,frame=renderer.storyFrame;let people=0;
  motorCast.draw=(...args)=>{people++;return each(...args)};
  // A painted close-up drifts. A bare plate standing in for the room does not.
  renderer.storyFrame=function(file,move){if(move)people++;return frame.call(this,file,move)};
  try{draw()}finally{motorCast.draw=each;renderer.storyFrame=frame}
  if(!people)throw Error(name+' drew nobody');
 };
}
// Hold a live conversation at one moment of its current line.
function talkPreview(name,stage,talk,seconds){
 return livePreview(name,()=>stage()&&talk.ready(stage().room),()=>{
  Object.assign(stage(),{lineAge:seconds,turnAge:seconds,clock:seconds+3});talk.render(stage(),0);
 });
}
// Hold the live canteen table at one moment of its current line.
function canteenPreview(seconds){
 return livePreview('Copper Reach canteen',()=>copperStage?.scene.ready(),()=>{
  Object.assign(copperStage,{lineAge:seconds,turnAge:seconds,clock:seconds+3});renderCopperTable(0);
 });
}
async function preparePreview(scene){
 p=newPilot('classic');
 if(scene.nativePixels)prefs.quality='native';
 prefs.tilt='drag'; // A returning pilot has already answered the steering question.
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
 // A still must not silently record the unloaded desk. The film
 // visits the same desk after the gauge check.
 if(scene.kind==='lanternWorkshop'&&scene.desk||scene.kind==='workshopFilm'&&scene.visit==='lantern'){
  await motorCast.preload(['lookout']);
  if(renderer.presentingStory&&!motorCast.has('lookout'))throw Error('Missing fitted Lantern lookout');
 }
 let paint;
 if(scene.kind==='naturalPassage'){
  globalThis.passagePilot=naturalPassagePilot();paint=()=>passagePilot.draw();
 }else if(scene.kind==='meshProbe'){
  // One mesh builder alone in front of the camera, drawn by the game's own
  // renderer. Used to compare WebGL with the Canvas back-face cull.
  p.system='New York';p.port=null;spawnLocal();enterFlight();
  // Several builders may share the frame, as the game draws a rock with its works.
  const builds=[].concat(scene.mesh).map(code=>[code,new Function('return '+code)]),size=scene.size||1,target=scene.target||[0,0,0];
  document.querySelector('#ui').style.visibility='hidden';
  paint=()=>{
   const r=renderer,camera=lookAt(scene.eye,target);
   r.fog=null;r.begin(camera,null,'#778998',prefs.quality,null,{pos:V.add(scene.eye,scene.lamp||[-8,15,-3]),directional:true});
   for(const [code,build] of builds)r.mesh('mesh probe '+code,build,[0,0,0],size,V.basis(),scene.mode||0);
   r.finish();
  };
 }else if(scene.kind==='documentation'){
  if(scene.recruit&&renderer.presentingStory){
   await Promise.all([hearthSeated.preload(),motorCast.preload(['fitter'])]);
   if(!hearthSeated.ready()||!motorCast.has('fitter'))throw Error('Motor pool cast failed to load');
  }
  if(scene.hearthArrival!=null)await previewRoom('Hearth receiving hall',arrivalTalk.preload,()=>arrivalTalk.ready(30));
  if(scene.caseRoom==='bar')await previewRoom('Hearth window booth',()=>windowBooth.preload(true,'case'),windowBooth.ready,windowBooth.pictures.case);
  if(scene.caseRoom==='pad')await previewRoom('Hearth service stairs',()=>stairsTalk.preload('pad'),()=>stairsTalk.ready('pad'));
  paint=documentationPreview(scene,pointShip);
  if(scene.hearthBar){
   // The pilot's visit selects the rainy artwork. Start it before waiting
   // for the room or we will wait for the dry paintings instead.
   await previewRoom('Arrivals bar',()=>{barEntrance.preload();counterTalk.preload();barAisle.preload()},
    ()=>barEntrance.ready()&&counterTalk.ready()&&barAisle.ready(),scene.hearthBar==='booth'?windowBooth.pictures.first:[]);
   // A line that began before its paintings came stays live. Begin it again.
   if(hearthBarVisit)hearthBarVisit.act=null;
  }
  if(!scene.motion){
   if(scene.hearthArrival>=21)paint=livePreview('Hearth receiving hall',()=>arrivalTalk.ready(scene.hearthArrival),paint);
   if(scene.hearthBar==='entrance')paint=livePreview('Hearth bar entrance',barEntrance.ready,paint);
   if(scene.hearthBar==='aisle')paint=livePreview('Hearth bar aisle',barAisle.ready,paint);
   if(scene.hearthBar==='counter')paint=livePreview('Hearth bar counter',counterTalk.ready,paint);
   if(scene.hearthBar==='booth'&&!scene.watchWard)paint=livePreview('Hearth window booth',()=>windowBooth.ready(false),paint);
  }
 }else if(scene.kind==='laneHorizon'){
  p.system=scene.system||'New York';p.port=null;
  if(scene.lane)p.greyhavenSurvey=1;
  spawnLocal();enterFlight();
  const body=laneRoutePort(scene.port||'Manhattan'),ring=scene.lane?gridRing(scene.lane):world.find(e=>e.laneForward&&e.laneRoute===juniperRoutes[0]);
  const along=V.basis(ring.yaw,ring.pitch)[2];
  flight.pos=V.add(ring.pos,V.add(V.mul(along,-220),[0,96,0]));
  const inward=V.unit(V.sub(body.pos,flight.pos)),toPort=V.sub(berthFrame(body).mouth,flight.pos);
  const tangent=V.unit(V.sub(toPort,V.mul(inward,V.dot(toPort,inward))));
  const limb=Math.asin(body.r/dist(flight.pos,body.pos))-.09;
  pointShip(V.add(V.mul(inward,Math.cos(limb)),V.mul(tangent,Math.sin(limb))));
  flight.view='cockpit';focusId=body.id;
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='bankedHorizon'){
  p=newPilot('free');p.port=null;spawnLocal();enterFlight();
  const globe=laneRoutePort(scene.port);
  if(globe?.kind!=='planet')throw Error('Missing planet for banked orbital flight');
  flight.pos=V.add(globe.pos,[0,globe.r*1.017,0]);flight.view='chase';
  Object.assign(flight,{yaw:0,pitch:-.26,roll:.36,cam:null});
  flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='copperfieldLanding'){
  beginCopperfieldPreview(scene.departure,scene.port);
  paint=()=>approachFrame(0);
 }else if(scene.kind==='portApron'){
  p=newPilot('free');Object.assign(p,{system:scene.system,port:scene.port});spawnLocal();stationPage('concourse');
  if(dockVista?.port.name!==scene.port)throw Error('Did not reach the landing concourse at '+scene.port);
  if(scene.walkApron){
   ui.querySelector('[data-action="apron"]').click();
   if(!ui.classList.contains('apron-view'))throw Error('Apron control did not open');
  }
  if(scene.inspectMount){
   ui.querySelector('[data-action="aproninspect"]').click();
   ui.querySelector('[data-action="aproninspect:next"]').click();
   if(!counter.view?.part.label.startsWith('Gun 1 · '))throw Error('Expected the fitted first gun');
   paint=()=>{renderPortVista();viewerFrame(0)};
  }else paint=renderPortVista;
 }else if(scene.kind==='projectorLaunch'){
  beginProjectorPreview(scene.sable);
  paint=()=>{approachFrame(0);updateHUD()};
 }else if(scene.kind==='orbitalApproach'){
  p.system='New York';p.port=null;spawnLocal();enterFlight();
  const port=laneRoutePort(scene.port),b=berthFrame(port);
  flight.pos=mountToWorld([26,14,scene.distance],b.mouth,b.basis,1);
  pointShip(V.unit(V.sub(b.mouth,flight.pos)));flight.view='cockpit';focusId=port.id;
  maneuver('dock',port);
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='frontierArrival'){
  p.system=scene.from;p.port=null;spawnLocal();enterFlight();
  const passage=world.find(e=>e.destination===scene.system);
  flight.pos=passage.pos.slice();transitStart(passage);updateTransit(transit.align+transit.duration+.01);
  const body=world.find(e=>e.kind==='planet'),ring=berthFrame(body);
  const bearing=V.unit(V.sub(ring.mouth,flight.pos)),down=V.unit(V.sub(body.pos,flight.pos));
  pointShip(V.unit(V.add(bearing,V.mul(down,.68))));flight.view='cockpit';focusId=body.id;
  // Let the exit flare recede while the pilot turns toward the ring.
  for(let i=0;i<120;i++)updateFlight(1/60);
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='twinWorld'){
  p.system=scene.system||'Unknown Gamma';p.port=null;
  if(scene.rear)p.ship=U.ships.findIndex(h=>cockpitFit(h).frame===scene.rear);
  spawnLocal();enterFlight();
  const body=laneRoutePort(scene.port),berth=berthFrame(body),axis=berth.axis;
  const tangent=berth.basis[0],lift=berth.basis[1];
  flight.pos=V.add(berth.mouth,V.add(V.mul(axis,4500),V.mul(lift,1100)));
  const heading=V.unit(V.add(V.mul(axis,-.39),V.add(V.mul(tangent,.90),V.mul(lift,.15))));
  if(scene.sunlit||scene.port==='Primus'){
   const daylight=V.unit([.15,.81,-.61]),along=V.unit(V.cross([0,1,0],daylight));
   flight.pos=V.add(body.pos,V.mul(daylight,body.r+3700));
   pointShip(V.unit(V.add(along,V.mul(daylight,-.47))));
  }else pointShip(heading);
  flight.view='cockpit';focusId=body.id;
  if(scene.rear){
   pointShip(V.mul(flight.direction[2],-1));consoleCommand('rear');
  }
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='hearthApron'){
  Object.assign(p,{chapter:3,system:'New York',port:'Manhattan'});delete p.havenStone;spawnLocal();startMission('story',3);
  const state=p.mission.departure;
  while(state.line<departureDialogue(state).length-1)departureAction('next');
  departureAction('review');
  if(scene.room==='witness'){
   await previewRoom('Hearth landing apron',()=>stairsTalk.preload('kez'),()=>stairsTalk.ready('kez'));
   departureAction('join');
   while(state.room==='accepted')departureAction('next');
   while(state.line<scene.line)departureAction('next');
   if(!apronStage?.live)throw Error('Kez Marr is still a painting');
  }
  if(state.room!==scene.room)throw Error('Missing Hearth meeting '+scene.room);
  paint=scene.room==='witness'?talkPreview('Hearth landing apron',()=>apronStage,stairsTalk,scene.age??2.4):()=>{};
 }else if(scene.kind==='academyFlight'){
  mission(3,'escapeFlight',true);p.port='Manhattan';spawnLocal();launch();finishApproach();
  const s=escapeState();s.relieved=true;s.lost.push('flag');escapePhase('academy');
  const entry=escapeObjective();flight.pos=getE(entry.mate).pos.slice();exitEscapeLane(entry);
  if(scene.reserve){
   updateEscapeFlight(2.05);
   for(const i of [0,1]){const ship=escapeShip('academy-Red-0-'+i);ship.shield=0;hurt(ship,10000,10000,'laser',false)}
  }
  const wave=scene.reserve?1:0,red=escapeShip('academy-Red-'+wave+'-0'),wing=escapeShip('academy-Red-'+wave+'-1');
  if(red?.cordonFit?.grade!==(scene.reserve?'ace':'difficult'))throw Error('Missing the issued Academy lead');
  const station=laneRoutePort('West Point Military Academy'),axis=V.unit(V.sub(station.pos,red.pos)),side=V.unit(V.cross(axis,[0,1,0]));
  flight.pos=V.add(red.pos,V.add(V.mul(axis,-110),V.add(V.mul(side,20),[0,13,0])));
  pointShip(V.unit(V.sub(V.mix(red.pos,wing.pos,.42),flight.pos)));flight.view='cockpit';focusId=red.id;
  if(scene.reserve){
   const frame=V.basis(red.yaw,red.pitch,red.roll);
   flight.pos=mountToWorld([17,13,-23],red.pos,frame,1);
   pointShip(V.unit(V.sub(red.pos,flight.pos)));pointShip(V.unit(V.sub(V.sub(red.pos,V.mul(flight.direction[1],3.8)),flight.pos)));
   scanTarget();if(red.scanReport?.weapons.length!==5||red.missileStock!==10)throw Error('Missing Academy reserve fittings');
  }else{queueFlightOrders(s.academyRun,'contact');radio=null;playFlightOrders(s.academyRun,escapeRadio)}
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='workshopFilm'){
  workshopVisitBegin(scene.visit);paint=()=>scene.visit==='tobin'?renderTobinWorkshop(0):scene.visit==='lantern'?renderLanternWorkshop(0):renderBeckfordLab(0);
 }else if(scene.kind==='lanternWorkshop'){
  // Each control paints the entire workshop. Only the settled frame is
  // photographed, so skip intermediate submissions on software WebGL.
  withoutPreviewMeshes(()=>{
   mission(3,'refugeRoom','lantern');p.wayfarerSurvey=1;spawnLocal();showOutlawRoom();
   const click=key=>ui.querySelector('[data-action="refuge:'+key+'"]').click();
   click('next');if(outlawRoom()!=='lantern'||p.mission.refugeLine!==1)throw Error('Mair has not received the seat');
   if(scene.desk){
     click('desk');for(let i=0;i<20;i++)advanceLanternPress(.1);
     if(!p.mission.seatPress.atDesk||p.mission.seatPress.deskApproach<1)throw Error('Did not reach the traffic desk');
   }
   if(scene.gauge){
     click('inspect');click('stroke');for(let i=0;i<24;i++)advanceLanternPress(.1);
     if(!p.mission.seatPress.inside||p.mission.seatPress.travel<.6)throw Error('Repair press did not move');
   }
  });
  paint=()=>renderLanternWorkshop(0);
 }else if(scene.kind==='tobinWorkshop'){
  withoutPreviewMeshes(()=>{
   mission(3,'refugeRoom','tobin');spawnLocal();showOutlawRoom();
   for(let i=0;i<26;i++)advanceTobinBench(.2);
   const click=key=>ui.querySelector('[data-action="refuge:'+key+'"]').click();
   click('next');click('next');click('next');
   if(scene.inspect){
    click('tell');click('next');click('next');click('next');click('tin');
    click('lift');for(let i=0;i<10;i++)advanceTobinBench(.2);
    click('lift');for(let i=0;i<10;i++)advanceTobinBench(.2);
    if(!p.mission.tobinBench.inside||p.mission.tobinBench.travel!==2)throw Error('Missing tool tin receipt');
   }
  });
  paint=()=>renderTobinWorkshop(0);
 }else if(scene.kind==='beckfordLab'){
  withoutPreviewMeshes(()=>{
   mission(3,'labMeeting',true);p.port='Beckford Research Station';spawnLocal();
   p.mission.labLine=beckfordTalk.door.length+1;showBeckford();
   if(lastPortTab!=='beckford')throw Error('Laboratory meeting did not open');
   if(scene.inspect){
    beckfordAction('bench');beckfordAction('right');
    for(let i=0;i<20;i++)advanceBeckfordBench(.05);
    if(!p.mission.labBench.observed)throw Error('Missing optical examination');
   }
  });
  paint=()=>renderBeckfordLab(0);
 }else if(scene.kind==='sableWatch'){
  p=newPilot('free');p.system='New York';p.port=null;spawnLocal();enterFlight();
  const wreck=world.find(e=>e.sableWatch&&e.burialSerial===2),basis=V.basis(wreck.yaw,wreck.pitch,wreck.roll);
  flight.pos=mountToWorld([-7,11,16],wreck.pos,basis,1);pointShip(V.unit(V.sub(wreck.pos,flight.pos)));
  pointShip(V.unit(V.sub(V.sub(wreck.pos,V.mul(flight.direction[1],3.6)),flight.pos)));
  focusId=wreck.id;flight.view='cockpit';updateDiscoveries();
  if(dawnManifest(wreck).length!==3||!environmentAt(flight.pos).radiation||strippedWreck(wreck)!=='sableWatch')throw Error('Missing fitted Sable Watch wreck or radiation pocket');
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='iceChallenge'){
  mission(3,'wayfarer','hunters');p.wayfarerSurvey=1;p.port=null;spawnLocal();enterFlight();
  const gate=laneRoutePort('gate:New York');flight.pos=V.add(gate.pos,[200,0,0]);
  maneuver('goto',laneRoutePort('Freeport 4'));const u=outlawState().ice;
  for(let i=0;i<1400&&!u.hail;i++)updateFlight(.05);
  if(!u.hail)throw Error('Writ Seven missed the intercept');
  if(scene.cutter){
   const bell=outlawShip('cutter0'),basis=V.basis(bell.yaw,bell.pitch,bell.roll);
   flight.pos=mountToWorld([13,9,19],bell.pos,basis,1);pointShip(V.unit(V.sub(bell.pos,flight.pos)));
   const sight=V.sub(bell.pos,V.mul(flight.direction[1],4.2));pointShip(V.unit(V.sub(sight,flight.pos)));
   focusId=bell.id;flight.view='cockpit';scanTarget();
   if(bell.scanReport?.ship!=='Dirk'||bell.scanReport.weapons.length!==5||bell.cmStock!==20)throw Error('Bell is missing her surveyed fittings');
   paint=()=>{renderFlightFrame(1/30);updateHUD()};
  }else if(scene.contacts){
   for(let i=0;i<1300&&!u.heard.includes('answerWrit');i++)updateFlight(.05);
   if(world.filter(wayfarerMarked).length!==9)throw Error('Expected Kade and eight live warrant marks');
   focusId=outlawShip('cutter1').id;contactBand='Important';navChoice=focusId;
   openPage('contacts');paint=contactsPage;
   if(![...ui.querySelectorAll('.contact-returns button')].some(b=>b.textContent.includes('marked · objective')))throw Error('Primary warrant designation missing');
  }else{
   for(let i=0;i<260&&radio?.flightOrder!=='bounty';i++){updateRadio(.1);updateOutlaw(.1)}
   const lead=outlawShip('wing0'),wing=outlawShip('wing1'),basis=V.basis(lead.yaw,lead.pitch,lead.roll);
   flight.pos=mountToWorld([-20,6,44],lead.pos,basis,1);
   pointShip(V.unit(V.sub(V.mix(lead.pos,wing.pos,.18),flight.pos)));focusId=lead.id;flight.view='cockpit';
   paint=()=>{renderFlightFrame(1/30);updateHUD()};
  }
 }else if(scene.kind==='cordonInspection'){
  mission(3,'escapeFlight',true);p.port=null;p.hearthSurvey=1;p.mission.commandVariant=p.mission.cordonFittings=true;
  spawnLocal();enterFlight();
  const patrol=escapeShip('Red1'),basis=V.basis(patrol.yaw,patrol.pitch,patrol.roll);
  flight.pos=mountToWorld([17,13,-23],patrol.pos,basis,1);
  pointShip(V.unit(V.sub(patrol.pos,flight.pos)));pointShip(V.unit(V.sub(V.sub(patrol.pos,V.mul(flight.direction[1],3.8)),flight.pos)));
  flight.view='cockpit';focusId=patrol.id;scanTarget();
  if(patrol.cordonFit?.grade!=='difficult'||patrol.scanReport?.weapons.length!==5||patrol.scanReport.launchers.length!==1)throw Error('Missing patrol fittings');
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='larchFlight'){
  mission(3,'escapeFlight',true);p.port=null;p.hearthSurvey=1;p.mission.commandVariant=true;spawnLocal();enterFlight();
  const state=escapeState(),kade=escapeShip('kade'),screen=escapeShip('screen3');
  state.pursuit=true;kade.pos=V.add(screen.pos,[0,0,1990]);updateEscapeFlight(.05);
  const leader=escapeShip('ward'),wing=escapeShip('flank0');
  if(!leader?.larchFit?.ward||!wing?.larchFit||escapeShips().filter(e=>e.larchFit).length!==6)throw Error('Relief flight did not muster');
  const axes=V.basis(leader.yaw,leader.pitch,leader.roll);
  flight.pos=mountToWorld([17,12,-22],leader.pos,axes,1);
  pointShip(V.unit(V.sub(leader.pos,flight.pos)));pointShip(V.unit(V.sub(V.sub(leader.pos,V.mul(flight.direction[1],3.8)),flight.pos)));
  flight.view='cockpit';focusId=leader.id;scanTarget();
  if(leader.scanReport?.weapons.length!==6||leader.scanReport?.launchers[0]?.key!=='torpedo')throw Error('Ward fitting missing');
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='kadeCommand'){
  mission(3,'wayfarer','hunters');Object.assign(p,{wayfarerSurvey:1,port:null});p.mission.commandVariant=true;
  spawnLocal();enterFlight();
  const kade=outlawShip('kade'),basis=V.basis(kade.yaw,kade.pitch,kade.roll);
  flight.pos=mountToWorld([15,10,-21],kade.pos,basis,1);
  pointShip(V.unit(V.sub(kade.pos,flight.pos)));
  pointShip(V.unit(V.sub(V.sub(kade.pos,V.mul(flight.direction[1],3.7)),flight.pos)));
  focusId=kade.id;flight.view='cockpit';scanTarget();
  if(kade.scanReport?.ship!=='Breakwater Command'||kade.scanReport.weapons.length!==6||kade.scanReport.launchers.length)throw Error('Missing Kade’s fitted command ship');
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='lanternHeavy'){
  mission(3,'wayfarer','raid');p.wayfarerSurvey=1;p.port=null;
  Object.assign(p.mission,{departureRevision:2,lanternDeparture:{branch:'after'}});
  spawnLocal();enterFlight();
  const port=raidPort();flight.pos=V.add(berthFrame(port).exit,[0,80,230]);
  for(let i=0;i<2800&&!raidFoes().length;i++)updateFlight(.05);
  const lead=outlawShip('wing0');
  if(!lead?.lanternHeavy||raidFoes().length!==4)throw Error('Missing the four surveyed Directorate heavies');
  const basis=V.basis(lead.yaw,lead.pitch,lead.roll);
  flight.pos=mountToWorld([18,16,22],lead.pos,basis,1);pointShip(V.unit(V.sub(lead.pos,flight.pos)));
  pointShip(V.unit(V.sub(V.sub(lead.pos,V.mul(flight.direction[1],4.2)),flight.pos)));
  focusId=lead.id;flight.view='cockpit';scanTarget();
  if(lead.scanReport?.ship!=='Sturmkrone'||lead.scanReport.weapons.length!==4||lead.scanReport.launchers.length!==2)throw Error('Missing Directorate heavy guns or either launcher');
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='lanternWing'){
  mission(3,'refugeRoom','lantern');p.wayfarerSurvey=1;p.port=null;
  p.mission.outlaw={leg:'hunters',lost:[],ships:{},ice:{calls:[],heard:[],homeAge:8}};spawnLocal();enterFlight();
  const leader=world.find(e=>e.lanternGuide==='cutter0'),wing=world.find(e=>e.lanternGuide==='cutter1');
  if(!leader||!wing)throw Error('Lantern rescue pilots missing');
  const axis=V.unit(V.sub(laneRoutePort('Mactan Base').pos,leader.pos)),side=V.unit(V.cross(axis,[0,1,0]));
  flight.pos=V.add(leader.pos,V.add(V.mul(axis,-73),V.add(V.mul(side,24),[0,9,0])));
  pointShip(V.unit(V.sub(V.mix(leader.pos,wing.pos,.18),flight.pos)));flight.view='chase';focusId=leader.id;
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='digWing'){
  mission(4,'expedition','field');p.port=null;p.mission.universityOffer=true;spawnLocal();enterFlight();
  const s=expeditionState(),planet=laneRoutePort('Sprague');
  s.phase='approach';s.glassContact.open=true;s.glassContact.heard.push('fieldPaper','fieldName','fieldCarrier','fieldSilence','fieldDock');
  flight.pos=V.add(planet.landingRing,[0,0,-2950]);updateFlight(.05);
  for(let i=0;i<84;i++)updateFlight(.05);
  if(!digCameraActive()||expeditionHostiles().length!==4)throw Error('Missing landing-ring formation');
  paint=()=>{renderWorld(flightCamera(1/30),true);resizeOverlay();updateHUD()};
 }else if(scene.kind==='glassHold'){
  mission(4,'expedition','field');p.port=null;p.mission.universityOffer=true;spawnLocal();enterFlight();
  for(let i=0;i<50&&!expeditionEntrance();i++){updateRadio(.1);updateExpedition(.1)}
  const entry=expeditionEntrance();flight.pos=entry.pos.slice();transitStart(entry);
  for(let i=0;i<1400&&(transit||radio?.flightOrder!=='glassHold');i++)updateFlight(.05);
  if(radio?.flightOrder!=='glassHold')throw Error('Missed the Glass Anchor traffic hold');
  const port=laneRoutePort('Freeport 1'),outward=V.unit(V.sub(flight.pos,port.pos));
  flight.pos=V.add(port.pos,V.mul(outward,port.r+230));
  pointShip(V.unit(V.sub(port.pos,flight.pos)));flight.view='cockpit';focusId=port.id;
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='scholarsPatrol'){
  mission(4,'expedition','yards');p.port=null;p.mission.universityOffer=true;spawnLocal();enterFlight();
  const state=expeditionState(),first=gridRing([expeditionLanes.yards[0],0]);
  for(let i=0;i<250&&!expeditionEntrance();i++){updateRadio(.1);updateExpedition(.1)}
  if(expeditionEntrance()!==first)throw Error('Kade did not clear the university lane');
  flight.pos=first.pos.slice();transitStart(first);
  for(let i=0;i<1200&&state.route===0;i++)updateFlight(.1);
  if(state.route!==1)throw Error('Missed the battleship turn');
  for(let i=0;i<600&&radio?.flightOrder!=='researchHail';i++){updateRadio(.1);updateExpedition(.1)}
  if(radio?.flightOrder!=='researchHail')throw Error('Missed the border patrol hail');
  if(scene.gate){
   for(let i=0;i<800&&!expeditionEntrance();i++){updateRadio(.1);updateExpedition(.1)}
   const second=expeditionEntrance();if(!second)throw Error('Missing border lane clearance');
   flight.pos=second.pos.slice();transitStart(second);
   for(let i=0;i<1200&&state.departure.cleared<2;i++)updateFlight(.1);
   const gate=expeditionObjective();if(gate?.kind!=='gate')throw Error('Missing Rift departure clearance');
   maneuver('dock',gate);
   for(let i=0;i<1600&&dist(flight.pos,gate.pos)>470;i++)updateFlight(.05);
   if(environment.sensorRange>1700||dist(flight.pos,gate.pos)>480)throw Error('Missing the surveyed gate fog');
   pointShip(V.unit(V.sub(gate.pos,flight.pos)));flight.view='chase';focusId=gate.id;
  }else{
   const port=laneRoutePort('Battleship Broadland'),basis=V.basis(port.yaw);
   flight.pos=mountToWorld([240,73,215],port.pos,basis,1);
   pointShip(V.unit(V.sub(port.pos,flight.pos)));flight.view='cockpit';focusId=port.id;
  }
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='greyhavenArrival'){
  mission(3,'refugeRoom','tobin');p.greyhavenSurvey=1;p.port=null;
  p.mission.greyhavenArrival={calls:[],heard:[]};spawnLocal();enterFlight();
  const hole=laneRoutePort('hole:Magellan'),planet=laneRoutePort('Leeds');
  flight.pos=portalReleasePosition(hole,V.unit(V.mul(hole.pos,-1)));maneuver('dock',planet);
  for(let i=0;i<3500&&!p.mission.greyhavenArrival.clearance;i++)updateFlight(.05);
  if(!p.mission.greyhavenArrival.clearance)throw Error('Missed the planetary clearance');
  // Bank the view towards the illuminated limb during Kade’s clearance call.
  const toward=V.unit(V.sub(planet.pos,flight.pos)),sun=V.unit([-.52,.68,-.49]);
  const alongLimb=V.unit(V.sub(sun,V.mul(toward,V.dot(sun,toward))));
  const limb=Math.asin(planet.r/dist(planet.pos,flight.pos))-.17;
  pointShip(V.add(V.mul(toward,Math.cos(limb)),V.mul(alongLimb,Math.sin(limb))));flight.view='cockpit';focusId=planet.id;
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='lanternRaid'){
  mission(3,'wayfarer','raid');p.wayfarerSurvey=1;p.port=null;
  p.mission.lanternDeparture={branch:'after'};spawnLocal();enterFlight();
  const port=raidPort(),b=berthFrame(port);
  flight.pos=mountToWorld([145,60,225],b.mouth,b.basis,1);
  for(let i=0;i<3600&&!p.lanternGalleryBurned&&mode==='flight';i++)updateFlight(.05);
  if(!p.lanternGalleryBurned)throw Error('Directorate lead did not hit the gallery');
  for(let i=0;i<550&&radio?.flightOrder!=='mineHit';i++)updateFlight(.05);
  const basis=V.basis(port.yaw,port.pitch,port.roll),fire=mountToWorld([44,2,-123],port.pos,basis,1);
  flight.pos=mountToWorld([150,44,-288],port.pos,basis,1);
  pointShip(V.unit(V.sub(fire,flight.pos)));flight.view='cockpit';focusId=port.id;updateEnvironment(0);
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='lanternMine'){
  if(scene.signal){
   mission(3,'refugeRoom','lantern');
   p.mission.outlaw={leg:'hunters',lost:[],ships:{},ice:{calls:[],heard:[],homeAge:48}};
  }
  p.system='Magellan';p.wayfarerSurvey=1;p.port=null;spawnLocal();enterFlight();
  const port=laneRoutePort('Mactan Base'),berth=berthFrame(port);
  worldClock=12.1;flight.pos=mountToWorld([142,72,206],berth.mouth,berth.basis,1);
  pointShip(V.unit(V.sub(V.mix(berth.mouth,port.pos,.40),flight.pos)));
  flight.view='cockpit';focusId=port.id;updateEnvironment(0);
  if(scene.signal){
   const kade=world.find(e=>e.lanternGuide==='kade');kade.pos=mountToWorld([150,-30,2450],port.pos,berth.basis,1);
   updateLanternClearance(.1);
  }
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='beckfordSiege'){
  mission(3,'wayfarer','siege');p.cressetSurvey=true;p.hearthSurvey=true;p.mission.collectorSurvey=true;
  if(scene.shot==='final'){p.ship=6;p.hull=maxHull();p.shield=maxShield()}
  p.port=null;spawnLocal();enterFlight();flight.pos=slateSurveyPoint(-10157,150,77236);
  maneuver('formation',outlawShip('kade'));const s=outlawState(),u=s.collector;
  if(scene.scan){
   const ship=outlawShip('line2'),frame=V.basis(ship.yaw,ship.pitch,ship.roll);
   manualFlight();u.skippedOpening=true;flight.view='cockpit';focusId=ship.id;
   flight.pos=mountToWorld([-17,13,-23],ship.pos,frame,1);
   pointShip(V.unit(V.sub(ship.pos,flight.pos)));pointShip(V.unit(V.sub(V.sub(ship.pos,V.mul(flight.direction[1],3.8)),flight.pos)));
   scanTarget();
   if(ship.scanReport?.weapons.length!==4||ship.turretLoadout.length||ship.missileStock!==2)throw Error('Missing Beckford easy escort fit');
   paint=()=>{renderFlightFrame(1/30);updateHUD()};
  }else{
   if(scene.shot==='final'){manualFlight();pilotCommand('cruise');keys.add('ArrowRight')}
   for(let i=0;i<4200&&mode==='flight';i++){
    updateFlight(.06);
    if(scene.shot==='final'&&u.struck!=null&&keys.delete('ArrowRight')){manualFlight();adjustPilotThrottle(0)}
    if(p.shield<maxShield()*.4&&p.bats)useSupply('bat');
    if(p.hull<maxHull()*.7&&p.bots)useSupply('bot');
    if(scene.shot==='opening'?s.age>9:u.struck!=null&&s.age-u.struck>=15.18)break;
   }
   if(collectorCameraShot(s)!==scene.shot)throw Error('Missing Beckford '+scene.shot+' camera');
   paint=()=>{renderWorld(flightCamera(1/30),true);resizeOverlay();updateHUD()};
  }
 }else if(scene.kind==='beckfordApproach'){
  mission(3,'escapeFlight',true);p.port='Manhattan';spawnLocal();launch();finishApproach();escapePhase('dust');spawnLocal(true);enterFlight();
  const lab=laneRoutePort('Beckford Research Station'),berth=berthFrame(lab);
  flight.pos=V.add(berth.exit,V.add(V.mul(berth.axis,110),V.add(V.mul(berth.basis[0],93),[0,34,0])));
  updateEscapeFlight(.1);escapeCall('lab');focusId=lab.id;
  pointShip(V.unit(V.sub(lab.pos,flight.pos)));flight.view='cockpit';
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='cordonFlyby'){
  mission(3,'escapeFlight',true);p.mission.cordonFittings=p.mission.commandVariant=true;p.port='Manhattan';spawnLocal();launch();finishApproach();
  const state=escapeState();
  for(let i=0;i<700&&(state.flybyAt==null||state.age-state.flybyAt<3.2);i++)updateFlight(.05);
  if(!cordonCameraActive()||escapeShips().filter(e=>e.cordonFit).length!==11||!escapeShip('Kite0').cordonFit)throw Error('Fitted patrol flyby did not begin');
  paint=()=>{renderWorld(flightCamera(1/30),true);resizeOverlay();updateHUD()};
 }else if(scene.kind==='hearthCordon'){
  mission(3,'escapeFlight',true);p.mission.cordonFittings=p.mission.commandVariant=true;p.port='Manhattan';spawnLocal();launch();finishApproach();
  const screen=scene.ship==='screen3',state=escapeState();
  for(let i=0;i<1000&&(screen?!state.closing:state.phase!=='rescue');i++){
   for(const ship of escapeShips())moveEscapeShip(ship,.12);
   updateRadio(.12);updateEscapeFlight(.12);
  }
  if(screen?!state.closing:state.phase!=='rescue')throw Error('Cordon did not reach '+scene.ship);
  const subject=escapeShip(scene.ship),home=laneRoutePort('Manhattan');
  const out=V.unit(V.sub(subject.pos,home.pos)),right=V.unit(V.cross(out,[0,1,0]));
  flight.pos=V.add(subject.pos,V.add(V.mul(out,screen?185:255),V.add(V.mul(right,screen?115:140),[0,screen?65:90,0])));
  pointShip(V.unit(V.sub(V.add(subject.pos,V.mul(right,screen?22:32)),flight.pos)));
  flight.view='cockpit';focusId=subject.id;
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='captainOffer'){
  mission(2,'captainMeeting',true);spawnLocal();stationPage('bar');captainAction('open');
  const cue=scene.cue||'offer';
  while(p.mission.captainLine<captainSequence().indexOf(cue)){
   captainAction(captainSequence()[p.mission.captainLine]==='offer'?'freedom':'next');
  }
  if(captainSequence()[p.mission.captainLine]!==cue)throw Error('Missing captain dialogue '+cue);
  await previewRoom('Copper Reach canteen',captainTalk.preload,captainTalk.ready,captainTalk.pictures);paint=canteenPreview({haven:3,chart:1}[cue]??2.4);
 }else if(scene.kind==='paleGuardDeck'){
  mission(2,'kind','cruiserRun');Object.assign(p,{port:'California Minor',copperSurvey:1,borderSurvey:1});
  p.mission.willardRevision=6;spawnLocal();finishLaunch();
  const guard=defenseVessel('guard');
  // Exterior inspection from the pilot's seat. The launch runs the actual
  // fuse schedule before positioning the camera at either side of the hull.
  for(let i=0;i<250;i++)updateFlight(1/30);
  if(guard.dead||!(savedPaleGuardBurn(guard)?.age>=5)||guard.burnSockets?.length!==7)throw Error('The Undaunted did not light its seven fitted emitters');
  const from=scene.deck==='upper'?[76,70,98]:[-71,-67,88];
  flight.pos=mountToWorld(from,guard.pos,V.basis(guard.yaw,guard.pitch,guard.roll),1);
  flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=guard.id;
  pointShip(V.unit(V.sub(guard.pos,flight.pos)));flight.view='cockpit';
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='paleReliefBombers'){
  mission(2,'kind','cruiserRun');Object.assign(p,{port:'California Minor',copperSurvey:1,borderSurvey:1});
  p.mission.willardRevision=6;spawnLocal();finishLaunch();
  const lead=returnShip('cruiser0');selectContact(lead.id);pilotCommand('goto');
  let formation=false,bomber;
  for(let i=0;i<30*340&&mode==='flight';i++){
   if(!formation&&dist(flight.pos,lead.pos)<1100){selectContact(lead.id);pilotCommand('wing');formation=true}
   updateFlight(1/30);
   bomber=defenseVessel('bomber0');
   if(bomber&&sunwardFlight().air==='bomberFlight')break;
  }
  if(!formation||!bomber||defenseHostiles().filter(e=>e.bombRun).length!==3)throw Error('Pale Reach did not receive the three-ship bomber flight');
  focusId=bomber.id;pointShip(V.unit(V.sub(bomber.pos,flight.pos)));flight.view='cockpit';
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='cruiserMuster'){
  mission(2,'kind','cruiserRun');Object.assign(p,{port:'California Minor',copperSurvey:1,borderSurvey:1});
  spawnLocal();finishLaunch();const flag=returnShip('cruiser0'),basis=V.basis(flag.yaw,flag.pitch);
  flight.pos=mountToWorld([114,51,155],flag.pos,basis,1);
  const center=mountToWorld([-12,-12,-68],flag.pos,basis,1);
  pointShip(V.unit(V.sub(center,flight.pos)));flight.view='cockpit';
  focusId=objectiveId=flag.id;maneuver('formation',flag);
  if(world.filter(e=>e.fleetScreen).length!==3)throw Error('Incomplete Greyfin screen');
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='shortcutHail'){
  mission(2,'kind','returnPatrol');Object.assign(p,{port:'Willard Research Station',borderSurvey:1,copperSurvey:1});p.mission.passage={stationOrders:true};
  spawnLocal();finishLaunch();const s=sunwardFlight(),{moon,port}=returnPorts(),axis=V.unit(V.sub(moon.landingRing,port.pos));
  pointShip(axis);flight.view='chase';flight.pos=V.add(port.pos,V.mul(axis,6501));flight.vel=[0,0,0];s.routeGiven=true;s.calls=[];s.air=null;s.wait=0;
  const kade=returnShip('kade');kade.pos=mountToWorld([42,14,65],flight.pos,flight.direction,1);kade.yaw=flight.yaw;kade.pitch=flight.pitch;
  for(let i=0;i<400&&!(s.air==='hail'&&s.age>=8.4);i++){
   for(const e of world.filter(q=>q.returnRole))moveReturnActor(e,.04);updateRadio(.04);updateSunwardFlight(.04);
  }
  if(!returnCameraActive()||s.air!=='hail')throw Error('Missing first naval hail');
  paint=()=>{renderWorld(flightCamera(1/30),true);resizeOverlay();updateHUD()};
 }else if(scene.kind==='passageReceipt'){
  mission(2,'kind','returnPatrol');Object.assign(p,{port:'Willard Research Station',passageArrival:'both',passageScanned:true,borderSurvey:1,copperSurvey:1});
  spawnLocal();stationPage('bar');passageDeskAction('read');passageDeskAction('continue');
  if(passageDeskKey()!=='proof'||!ui.innerText.includes('optical chips'))throw Error('Missing countersigned freight receipt');
  paint=()=>{};
 }else if(scene.kind==='palePatrol'){
  mission(2,'barrera',true);Object.assign(p,{borderSurvey:1,copperSurvey:1,port:null});p.mission.willardRevision=6;spawnLocal();enterFlight();
  const s=passageState();Object.assign(s,{phase:'travel',mark:6,entrance:true,convoyOrders:true,relief:true,mineGone:true,thanked:true});buildStage(false);
  const lab=defenseStation(),lead=passageShip('lead'),out=V.unit(V.sub(passageMark(5).pos,lab.pos));
  lead.pos=V.add(lab.pos,V.mul(out,3490));const axis=V.unit(V.sub(passagePoint(-11906,0,49992),lead.pos));
  lead.yaw=Math.atan2(axis[0],axis[2]);lead.pitch=Math.asin(axis[1]);const basis=V.basis(lead.yaw,lead.pitch);
  for(const [role,slot] of Object.entries(passageWingSlots))passageShip(role).pos=mountToWorld(slot,lead.pos,basis,1);
  for(let i=0;i<500&&s.stationAir!=='identify';i++){
   flight.pos=mountToWorld([-65,40,-95],lead.pos,basis,1);
   for(const e of world.filter(q=>q.passageRole))movePassageShip(e,.05);
   updateRadio(.05);updatePassage(.05);
  }
  const patrol=passageShip('station0');
  if(s.stationAir!=='identify'||!patrol)throw Error('Station patrol missed the convoy');
  const toward=V.unit(V.sub(lab.pos,patrol.pos)),view=V.basis(Math.atan2(toward[0],toward[2]),Math.asin(toward[1]));
  flight.pos=mountToWorld([-9,8,-50],patrol.pos,view,1);pointShip(V.unit(V.sub(V.add(patrol.pos,[0,-4,0]),flight.pos)));
  flight.view='cockpit';focusId=patrol.id;objectiveId=lab.id;flight.vel=V.mul(toward,80);flight.speed=80;
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='sableConvoy'){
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
  if(!environment.crystals)throw Error('Convoy left the ice cloud');paint=()=>{renderFlightFrame(1/30);updateHUD()};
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
   paint=()=>{renderFlightFrame(1/30);updateHUD()};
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
    await previewRoom('Copper Reach canteen',copperTalk.preload,copperTalk.ready,copperTalk.pictures);
   }
   paint=apron?()=>{}:canteenPreview(3);
  }
 }else if(scene.kind==='wickGallery'){
  mission(4,'quillRoom','darkroom');p.riftSurvey=1;p.mission.escapeCollar=true;spawnLocal();beginWickVisit();
  if(scene.cue==='deck'){
   p.mission.quillLine=wickLines.indexOf('run');wickSceneAction('deck');paint=()=>renderWickDeck(0);
  }else{
  p.mission.quillLine=wickLines.indexOf(scene.cue);p.mission.wickVisit.age=15;
  showWickScene();await backdrop.querySelector('.wick-frame').decode();
  if(scene.cue==='photo'){const mask=new Image();mask.src='assets/art/wick-darkroom-mask.svg';await mask.decode()}
  paint=()=>renderWickGlass(0);
  }
 }else if(scene.kind==='scanNotebook'){
  startPilot('free');arrive('Texas');
  const trader=world.find(e=>e.kind==='traffic'&&e.model===7&&e.regionalSlot!=null);
  if(!trader)throw Error('Missing the scheduled Texas freight convoy');
  flight.pos=V.add(trader.pos,[60,0,0]);focusId=trader.id;scanTarget();save();
  startPilot('free');openPage('notebook');
  const rows=notebookRows,record=rows.find(([,e])=>e.type==='vessel'&&e.name===trader.name);
  if(!record||!Object.keys(trader.scanReport.cargo).some(name=>rows.some(([,e])=>e.type==='goods'&&e.name===name)))
   throw Error('Missing the scanned convoy or its manifest after reopening the pilot');
  doAction('bookentry:'+rows.indexOf(record));
  if(counter.view?.mode?.hullFinish?.join('/')!==record[1].hullFinish.join('/'))throw Error('Notebook lost the scanned hull finish');
  clearTimeout(notify.timer);$('#toast').classList.remove('show');
  counter.heading=.8;counter.tilt=.28;counter.zoom=.90;counter.spin=false;paint=()=>viewerFrame(0);
 }else if(scene.kind==='galleryCar'){
  p=newPilot('free');spawnLocal();enterFlight();const port=world.find(e=>galleryCarPose(e,1));
  worldClock=scene.shot==='close'?13:0;const car=galleryCarPose(port,worldClock),out=V.unit(V.sub(car.pos,port.pos)),up=V.basis(port.yaw,port.pitch,port.roll)[1];
  if(scene.shot==='approach'){
   flight.pos=V.add(car.pos,V.add(V.mul(out,46),V.mul(up,21)));pointShip(V.unit(V.sub(car.pos,flight.pos)));
   flight.view='chase';focusId=port.id;radio=null;flight.throttle=0;flight.vel=[0,0,0];updateDiscoveries();
   paint=()=>{renderFlightFrame(0);updateHUD()};
  }else{
   const eye=V.add(car.pos,V.add(V.mul(out,port.scale*.62),V.add(V.mul(up,port.scale*.26),V.mul(car.basis[2],port.scale*.36))));
   ui.style.visibility='hidden';overlay.style.visibility='hidden';paint=()=>renderWorld(lookAt(eye,car.pos,.74),true);
  }
 }else if(['vollTorpedoes','margravineBreakup'].includes(scene.kind)){
  mission(4,'expedition','defectors');p.port=null;p.mission.wickPassage=true;spawnLocal();enterFlight();
  const s=expeditionState();s.margravineSurvey=true;s.margravineRun={calls:[],heard:['margravineAlarm'],revealed:true};s.phase='attack';s.defectorFix=margravineFix.slice();buildStage(false);
  const flag=expeditionShip('flag');flight.pos=[60693,25,-57100];
  for(const [i,role] of ['defector0','defector1'].entries())expeditionShip(role).pos=V.add(flag.pos,[i?80:-80,60,-380]);
  for(let n=0;n<1350;n++){
   updateFlight(1/30);
   const shots=Object.values(s.salvo||{});
   if(s.pass&&s.age-s.pass.start>=4.25&&shots.length>=2&&shots.some(shot=>!shot.hit))break;
  }
  if(!vollCameraActive()||!Object.values(s.salvo||{}).some(shot=>!shot.hit))throw Error('Missing tracked torpedoes');
  if(scene.kind==='margravineBreakup'){
   let fired=false;
   for(let n=0;n<1500;n++){
    updateFlight(1/30);
    // Once Voll hands over the helm, let the actual hull fires silence
    // the batteries and trigger the abandon call before the breakup.
    if(!fired&&gunDeckStage(flag)&&!vollCameraActive()){
     hurt(flag,1e6,1e6,'laser');fired=true;
    }
    if(s.margravineRun.fuseAt!=null&&s.age-s.margravineRun.fuseAt>=12.05)break;
   }
   if(s.margravineRun.fuseAt==null||!expeditionShip('flag')||s.margravineRun.cue<16)throw Error('Missing Margravine hull separation');
   // Rejoin Voll's broadside camera for this documentation frame only.
   // The combat handoff leaves the pilot looking out of the cockpit.
   s.pass.manual=false;
   const view=flightCamera(1/30);
   if(!vollCameraActive()||V.dot(view.basis[2],V.unit(V.sub(flag.pos,view.eye)))<.95)
    throw Error('Margravine breakup outside the shot');
  }
  paint=()=>{renderWorld(flightCamera(1/30),true);resizeOverlay();updateHUD()};
 }else if(scene.kind==='vollHail'){
  mission(4,'expedition','defectors');p.port=null;p.mission.wickPassage=true;
  spawnLocal();enterFlight();const ring=wickReturnRing();
  flight.pos=V.add(ring.pos,[-8000,78,-19900]);pointShip(V.unit(V.sub(ring.pos,flight.pos)));
  const run=expeditionState().wickReturn;run.route=true;run.heard.push('wickAcross','wickLead','wickOriginAsk','wickOrigin','wickRegroup');
  for(let i=0;i<122;i++)updateFlight(1/30);
  if(!vollHailCameraActive()||expeditionShip('defector0').cloak>0)throw Error('Missing Amber Crossing contact');
  paint=()=>{renderWorld(flightCamera(1/30),true);resizeOverlay();updateHUD()};
 }else if(scene.kind==='wickBreakup'){
  mission(4,'expedition','breakout');Object.assign(p,{riftSurvey:1,port:'Wick Sound Survey Station',senetPanels:'aboard'});
  p.mission.wickPrint=true;spawnLocal();launch();finishApproach();
  for(let i=0;i<170;i++)updateFlight(1/30);
  if(!wickBreakupCameraActive()||p.wickDestroyed||expeditionState().wickAssault.cue!==8)throw Error('Missing gallery detonation '+JSON.stringify([mode,p.hull,expeditionState().age,expeditionState().wickAssault?.cue,p.wickDestroyed]));
  paint=()=>{renderWorld(flightCamera(1/30),true);resizeOverlay();updateHUD()};
 }else if(scene.kind==='goldenEscape'){
  mission(4,'expedition','ice');Object.assign(p,{riftSurvey:1,port:'Sprague',senetPanels:'aboard'});
  p.mission.escapeCollar=true;spawnLocal();launch();finishApproach();
  for(let i=0;i<78;i++)updateFlight(1/30);
  if(!collarCameraActive()||!p.digRingLost||expeditionHostiles().length!==8)throw Error('Missing collar evacuation');
  paint=()=>{renderWorld(flightCamera(1/30),true);resizeOverlay();updateHUD()};
 }else if(scene.kind==='tobinHome'){
  // A timed illustration cannot stand in for a new performance study.
  if(renderer.presentingStory&&scene.cleanFrame&&(scene.motion||scene.roomCamera))
   throw Error('Senet’s doorway is illustrated. Review the fitted turn in doorfit/neck instead.');
  // Step the actual dialogue and poses before submitting a gallery still.
  // The clean study and all moving footage also draw the lead-in.
  const submit=renderer.mesh;
  try{
   if(!scene.cleanFrame&&!scene.motion)renderer.mesh=()=>{};
   mission(4,'quillRoom','shop');p.senetPanels='aboard';p.mission.wickPassage=true;spawnLocal();showExpeditionRoom();
   const wanted=tobinHomeLines.indexOf(scene.cue);
   if(wanted<0)throw Error('Unknown workshop cue '+scene.cue);
   while((p.mission.quillLine||0)<wanted){
     const current=tobinHomeLines[p.mission.quillLine||0];
     updateTobinHome(3);
     const key=current==='shopRack'?'receipt':'next';
     ui.querySelector('[data-action="expedition:'+key+'"]').click();
   }
   if(tobinHomeLines[p.mission.quillLine||0]!==scene.cue)throw Error('Wrong Greyhaven conversation');
   if(scene.roomCamera){
    // Diagnostic angle only. Keep the close-up's actual timing, poses,
    // props and lighting while checking the people outside its frame.
    const begin=renderer.begin;
    renderer.begin=function(cam,...args){
     if(cam.enclosedWorkroom)Object.assign(cam,lookAt([-1.64,1.36,2.14],[-1.64,1.20,-.27],1.26));
     return begin.call(this,cam,...args);
    };
   }
   if(!p.mission.shopVisit||!ui.querySelector(scene.cue==='shopRack'?'[data-action="expedition:receipt"]':'.hearth-dialogue'))throw Error('Missing workshop action');
   for(let i=0;i<(scene.elapsed??12);i++)updateTobinHome(.2);
  }finally{renderer.mesh=submit}
  paint=()=>renderTobinHome(0);
 }else if(scene.kind==='goldenGround'){
  mission(4,'quillRoom','dig');p.riftSurvey=1;p.mission.universityOffer=true;spawnLocal();
  beginGoldenVisit();const visit=p.mission.goldenVisit;
  Object.assign(visit,{room:scene.room,travel:scene.travel||0,settled:scene.travel===895?3:0,shotTime:7,rakingLight:scene.cue==='panelCut',briefing:!!scene.briefing});
  p.mission.quillLine=goldenLines().indexOf(scene.cue);
  if(p.mission.quillLine<0)throw Error('Unknown Golden Anchor cue '+scene.cue);
  showGoldenScene();
  const live=!!goldenBackdrop(visit.room,scene.cue);
  if(live)await previewRoom('Golden Anchor '+visit.room,goldenGroundPreload,()=>goldenGroundReady(visit.room==='trench'?'trench':'pad'));
  paint=()=>{if(live)renderGoldenGround(visit,scene.cue);else renderGoldenCanyon(visit);if(scene.cue==='panelCut')viewerFrame(0)};
 }else if(scene.kind==='spireBar'){
  Object.assign(p,{chapter:9,system:'Chugoku',port:'Kyoto Base',rank:17,mission:null,folioCustody:'Kade'});
  spawnLocal();stationPage('bar');
  const advanceTo=cue=>{
   for(let i=0;kesselCurrent('map')!==cue&&i<16;i++)kesselRoomAction('next');
   if(kesselCurrent('map')!==cue)throw Error('Missing Brass Spire bar cue '+cue);
  };
  advanceTo('offer');
  if(scene.returning){
   kesselRoomAction('later');advanceTo('pocket');kesselRoomAction('next');
   stationPage('bar');advanceTo('choiceAgain');
  }
  if(!ui.querySelector('[data-action="kessel:sign"]')||storyBackdrop!==(scene.returning?'spire-copy':'spire-border-papers'))throw Error('Missing border invitation');
  paint=()=>{};
 }else if(scene.kind==='carrierDrop'){
  Object.assign(p,{chapter:11,rank:19,system:'New York',port:ferryName});stationFerry(p.system);spawnLocal();stationPage('bar');
  for(let i=0;i<45&&lairRoom()==='offer';i++)lairAction(lairLine('offer')==='offer'?'sign':'next');
  if(!p.mission?.lairChart||p.port!==ferryName)throw Error('Missing recovery flight on deck');
  launch();finishApproach();
  const watch=lairState().plasmaWatch;
  if(scene.shot==='deck'){
   for(let i=0;i<36;i++)updateFlight(.05);
  }else{
   for(let i=0;i<2000&&(watch.foldAt==null||watch.clock-watch.foldAt<2.3);i++)updateFlight(.05);
  }
  selectPreviewRelay('Night Ferry');
  const carrier=laneRoutePort(ferryName),cam=carrierDropCamera();
  if(!carrier?.recoveryFerry||!carrierDropCameraActive()||!cam||!environmentAt(cam.eye).shelfWeather||
     !world.some(e=>e.plasmaRock&&dist(e.pos,cam.eye)<1400))
   throw Error('Missing surveyed Night Ferry or surrounding plasma field at launch');
  if(scene.shot==='deck'?watch.foldAt!=null:!ferryCloakPlane(carrier))throw Error('Missed Night Ferry launch phase');
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='juniperRequisition'){
  Object.assign(p,{chapter:12,system:'Omicron Minor',port:'Toledo',lairReading:'print',folioAwake:true,juniperSurvey:1});
  spawnLocal();stationPage('evac');
  for(let i=0;i<20&&evacuationLine('offer')!=='hull';i++)evacuationAction('next');
  evacuationAction('later');
  if(lastPortTab!=='ships'||U.ships[counter.selected.ship].registry!=='Anubis')throw Error('The requisition did not reach the ship dealer');
  stationPage('market');
  if(evacuationLine('offer')!=='secondLook'||storyBackdrop!=='juniper-requisition')throw Error('Orrel did not reopen the requisition');
  paint=()=>{};
 }else if(scene.kind==='carrierMess'){
  Object.assign(p,{chapter:11,rank:19,system:'New York',port:ferryName});stationFerry(p.system);spawnLocal();stationPage('concourse');
  // Ward's evening is the pilot's own choice, from its button on the concourse.
  ui.querySelector('[data-action="dock:wardVisit"]').click();
  for(let i=0;i<12&&lairLine('visit')!=='messSignature';i++)lairAction('next');
  if(p.mission||lairRoom()!=='visit'||lairLine('visit')!=='messSignature'||storyBackdrop!=='night-ferry-guarantee')throw Error('Ward did not open the old work order');
  paint=()=>{};
 }else if(scene.kind==='custody'){if(['trolley','inspection','unload','receipt'].includes(scene.shot))await previewRoom('Slate receiving deck',slateDeck.preload,slateDeck.ready);paint=custodyPreview(scene.shot,mission,pointShip,scene.startTime)}else if(scene.kind==='cockpit'){paint=await cockpitPreview(scene)}else if(scene.kind==='room'){
  const {chapter,field,location,cue}=scene;
  const rooms={
   evac:[evacuationLines,showEvacuationRoom,true],refuge:[roomDialogue,showOutlawRoom],arch:[archLines,showArchRoom],bell:[bellLines,showBellRoom],kessel:[kesselLines,showKesselRoom,true],
   krell:[krellLines,showKrellRoom],lair:[lairLines,showLairRoom,true],quill:[expeditionLines,showExpeditionRoom],
   rescue:[rescueLines,showPresidentialRoom,true],wager:[wagerLines,showWagerRoom],yard:[yardLines,showYardRoom]
  };
  mission(chapter,field+'Room',location);if(scene.revision)p.mission[field+'Revision']=scene.revision;
  spawnLocal();stationPage('concourse');
  const [lines,show,keyed]=rooms[field],index=lines(location).indexOf(cue);
  if(index<0)throw Error('Unknown dialogue '+location+' '+cue);
  const booth=field==='evac'&&location==='home';
  const pub=field==='quill'&&location==='pub';
  if(pub)await previewRoom('University table',pubTable.preload,()=>pubTable.ready({company:index>=lines(location).indexOf('late')}),pubTable.pictures);
  if(booth)await previewRoom('Hearth window booth',()=>{windowBooth.preload(true,'reunion');lastBooth.preload();barDelegation.preload()},()=>windowBooth.ready()&&lastBooth.ready()&&barDelegation.ready(),[...windowBooth.pictures.reunion,...lastBooth.pictures,...barDelegation.pictures]);
  p.mission[field+'Line']=keyed?cue:index;show();
  const live=pub?pubStage:booth&&reunionStage;
  if(!live&&!backdrop.style.backgroundImage||!ui.querySelector('.hearth-dialogue p'))throw Error('Dialogue failed to open: '+location);
  paint=pub?talkPreview('University table',()=>pubStage,pubTable,scene.age??2.4):
   live?talkPreview('Hearth window booth',()=>reunionStage,live.scene,scene.age??2.4):()=>{};
 }else if(scene.kind==='barTalk'){
  const talk=barTalks[scene.barTalk];await previewRoom('Hearth arrivals bar',talk.scene().preload,talk.scene().ready);
  barTalkStart(scene.barTalk);talk.show();
  if(talk.stage()?.scene!==talk.scene())throw Error('The bar talk did not open: '+scene.barTalk);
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
  if(scene.port==='Bellwether Mine'){mission(5,'bellRoom','mine');p.mission.wagerRevision=4;p.bellSurvey=true}
  p.system=scene.system||'Dublin';p.ship=U.ships.findIndex(h=>h.model===45);p.port=null;if(p.system==='California'){p.copperSurvey=1;p.borderSurvey=1}spawnLocal();enterFlight();
  const port=laneRoutePort(scene.port||wager),b=berthFrame(port);flight.pos=mountToWorld([-45,11,109],b.mouth,b.basis,1);
  pointShip(lookAt(flight.pos,b.mouth).basis[2]);flight.view='chase';flight.vel=[0,0,0];focusId=port.id;updateHUD();
  ui.querySelector('[data-mode=dock]').click();
  const r=flight.sequence.berthRoute;approachFrame(r.brake+r.hold+r.arcTime+r.final.duration*(scene.progress??.27));
  paint=()=>approachFrame(0);
 }else if(scene.kind==='veilIndustry'){
  p.system='Sigma-13';p.port=null;spawnLocal();enterFlight();
  const grave=scene.shot==='grave';
  const subject=grave?world.find(e=>e.veilPart==='cruiser bow'&&dist(e.pos,veilGrave)<450):world.find(e=>e.name==='Guild gas pump 10');
  if(!subject)throw Error('Missing surveyed Veil installation for '+scene.shot);
  const basis=V.basis(subject.yaw,subject.pitch,subject.roll);
  flight.pos=mountToWorld(grave?[85,34,-72]:[44,-26,45],subject.pos,basis,1);
  const at=mountToWorld(grave?[0,0,0]:[0,-4,0],subject.pos,basis,1);
  pointShip(V.unit(V.sub(at,flight.pos)));focusId=subject.id;
  updateEnvironment(0);observeContact(subject,'Visual identification');
  // Photograph the live mesh from the pilot's inspection position.
  const camera=lookAt(flight.pos,at,grave?.68:.66);
  showHUD();focusId=subject.id;
  paint=()=>{renderWorld(camera,true);pen.clearRect(0,0,overlay.width,overlay.height);updateHUD()};
 }else if(scene.kind==='forgeSortie'){
  mission(9,'expedition','kesselYard');p.port='Bruchsal Base';p.mission.kesselRevision=2;
  const slip=scene.shot==='slip';
  if(slip){
   // Fly the same Lintel and entry formation used in the campaign review.
   p.forgeSurvey=1;p.ship=56;p.hull=maxHull();p.shield=maxShield();
   p.gun=172;p.mounts=Array(4).fill(p.gun);p.kesselPlans='Rook';
  }
  spawnLocal();stationPage('concourse');launch();finishApproach();
  const s=expeditionState(),departure=scene.shot==='departure';
  for(let i=0;i<3600;i++){
   updateFlight(.05);
   if(slip){
    if(s.phase!=='attack')continue;
    if(flight.autoMode!=='track'){keyFlight('KeyN',{});keyFlight('F2',{})}
    if(target()?.kesselHull&&dist(flight.pos,target().pos)<355)break;
   }else if(departure?s.forgeSortie.clock>=17:s.phase==='inbound'&&s.section>=3)break;
  }
  if(departure)selectPreviewRelay('Riveter');
  if(slip?(!target()?.kesselHull||dist(flight.pos,target().pos)>=355):departure?!forgeDepartureBroadcast(s):s.phase!=='inbound'||s.section<3)throw Error('Press flight did not reach '+scene.shot+' · '+mode+' / '+s.phase+' lamp '+s.section+' / '+flight.autoMode+' at '+flight.pos.map(Math.round).join(',')+' · Otto '+expeditionShip('otto')?.pos.map(Math.round).join(','));
  showHUD();paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='amberDefense'){
  mission(9,'expedition','kesselRelief');p.port='Holstein';p.mission.kesselRevision=2;
  spawnLocal();stationPage('concourse');launch();finishApproach();
  maneuver('goto',amberApproach());
  const s=expeditionState();
  for(let i=0;i<3600&&!s.amberDefense.broken;i++)updateFlight(.05);
  const wing=nearest(expeditionShips().filter(e=>e.amberWing==='press'));
  if(!s.amberDefense.broken||!wing||!expeditionHostiles().length)throw Error('Amber Rest harbour defense did not deploy');
  const base=laneRoutePort('Bruchsal Base'),axis=V.unit(V.sub(base.pos,wing.pos));
  const eye=V.add(V.sub(wing.pos,V.mul(axis,44)),[12,9,0]);
  flight.pos=eye;pointShip(V.unit(V.sub(wing.pos,eye)));flight.view='cockpit';focusId=wing.id;showHUD();
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='tinKettleInspection'){
  mission(9,'expedition','kesselPapers');Object.assign(p,{port:'New Berlin'});p.mission.kesselRevision=2;
  spawnLocal();stationPage('concourse');launch();finishApproach();
  const s=expeditionState(),papers=s.eisenmarkInspection;let coupled=false;
  for(let i=0;i<2400;i++){
   updateFlight(.05);updateRadio(.05);
   if(s.phase==='lane'&&!coupled){maneuver('dock',kesselLane());coupled=true}
   if(papers.hailed&&!transit&&s.phase==='inspect')break;
  }
  if(!coupled||!papers.hailed||s.phase!=='inspect')throw Error('Tin Kettle did not reach the gate inspection');
  const flag=expeditionShip('inspector'),freighter=expeditionShip('marta');
  if(!flag||!freighter||expeditionShips().filter(e=>e.eisenmarkWatch).length!==23)throw Error('Gate watch is incomplete');
  focusId=flag.id;pointShip(V.unit(V.sub(kesselPortal().pos,flight.pos)));flight.view='chase';showHUD();
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='eisenmarkPatrol'){
  mission(9,'expedition','kesselCapital');p.mission.kesselRevision=2;
  spawnLocal(false,{previous:'Sigma-13',e:{kind:'hole',portalIndex:0},axis:[0,0,1]});enterFlight();
  const approach=expeditionState();
  while(approach.eisenmarkApproach.elapsed<5.1)updateFlight(.05);
  const relay=eisenmarkInboundRelay();maneuver('dock',relay);let rode=false;
  for(let i=0;i<1600;i++){
   updateFlight(.05);rode||=!!transit?.lane;
   if(rode&&!transit)break;
  }
  const lead=expeditionShip('customsWall0');
  if(!rode||!approach.eisenmarkApproach.cleared||!lead)throw Error('Capital receiving lane did not release at the fleet');
  maneuver('goto',lead);
  for(let i=0;i<1400&&dist(flight.pos,lead.pos)>285;i++)updateFlight(.05);
  manualFlight();pointShip(V.unit(V.sub(lead.pos,flight.pos)));focusId=lead.id;
  flight.view='cockpit';showHUD();paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='veilScout'||scene.kind==='veilBattle'){
  Object.assign(p,{chapter:9,system:'Chugoku',port:'Kyoto Base',kesselBookmark:'offer'});
  spawnLocal();stationPage('bar');kesselRoomAction('sign');
  for(let i=0;i<14&&kesselRoom()==='map';i++)kesselRoomAction('next');
  launch();finishApproach();const s=expeditionState(),hole=kesselPortal();
  if(!s.veilDeparture||expeditionShips().length!==7)throw Error('Veil wing did not assemble');
  let scout=expeditionShip('serpent0'),onCourse=false;
  for(let i=0;i<6000;i++){
   updateFlight(.05);
   if(s.veilDeparture.formed&&!onCourse){maneuver('dock',hole);onCourse=true}
   if(s.veilDeparture.breakaway!=null&&dist(scout.pos,hole.pos)<230)break;
  }
  if(scout.dead||dist(scout.pos,hole.pos)>=230)throw Error('Scout did not sound the aperture');
  if(scene.kind==='veilScout'){
   const outward=V.unit(V.sub(scout.pos,hole.pos));
   flight.pos=V.add(scout.pos,V.add(V.mul(outward,58),[22,18,-12]));flight.vel=[0,0,0];
   pointShip(V.unit(V.sub(V.add(scout.pos,[0,-6,0]),flight.pos)));focusId=scout.id;
  }else{
   for(let i=0;i<6500&&p.system==='Chugoku';i++){
    updateFlight(.05);if(s.phase==='open'&&!transit&&flight.auto!==hole.id)maneuver('dock',hole);
   }
   const battle=expeditionState();
   if(!battle.veilFleet||expeditionHostiles().length!==14)throw Error('Veil division did not assemble');
   maneuver('goto',veilFightObjective(battle));
   for(let i=0;i<5500&&!battle.veilFleet.engaged;i++)updateFlight(.05);
   if(!battle.veilFleet.engaged)throw Error('The wing did not receive the attack order');
   const flagship=expeditionShip('line1'),b=V.basis(flagship.yaw,flagship.pitch,flagship.roll);
   manualFlight();flight.pos=mountToWorld([-5.5,1.65,3.1],flagship.pos,b,flagship.scale);
   flight.vel=[0,0,0];flight.throttle=0;
   pointShip(V.unit(V.sub(flagship.pos,flight.pos)));focusId=flagship.id;
  }
  flight.view='cockpit';showHUD();
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='cedarEscort'){
  const home=scene.shot==='circuits';
  mission(8,'expedition',home?'archReturn':'archEscape');Object.assign(p,{port:null,archFolio:true,ondaFell:true});
  Object.assign(p.mission,{archRevision:2,cedarVisit:{location:'deck'}});
  if(home)p.mission.cedarCrossing=Object.fromEntries(cedarEscortRoster.map(([role,,,health])=>[role,{health,shield:75}]));
  spawnLocal();enterFlight();const state=expeditionState(),r=state.cedarEscort;
  let subject;
  if(home){
   const base=yardPort();flight.pos=V.add(base.pos,[370,100,1200]);r.heard=cedarHomeCalls.slice();updateArchFlight(.1);
   if(!r.tracks)throw Error('The receiving watch did not assemble');
   for(let i=0;i<2300&&r.tracks.some(index=>index===0);i++){
    for(const e of expeditionShips())moveArchShip(e,.2);
   }
   if(r.tracks.some(index=>index===0))throw Error('A home patrol did not reach its first fix');
   subject=expeditionShip('hasumi');
  }else if(scene.shot==='gunboats'){
   const hole=archPortal();flight.pos=V.add(hole.pos,[16990,0,0]);pointShip(V.unit(V.sub(hole.pos,flight.pos)));
   r.heard=['slipAway'];updateArchFlight(.1);
   if(archActors('directorate').length!==6)throw Error('Western gunboats failed to form');
   subject=expeditionShip('directorate0-0');
  }else subject=expeditionShip('hasumi');
  const center=home?V.mix(subject.pos,expeditionShip('kade').pos,.45):subject.pos;
  const offset=home?V.add(V.mul(V.unit(V.sub(center,yardPort().pos)),245),[45,80,0]):scene.shot==='gunboats'?[55,33,55]:[29,16,-55];
  flight.pos=V.add(center,offset);flight.vel=[0,0,0];flight.throttle=0;flight.view='cockpit';
  pointShip(V.unit(V.sub(V.add(center,[0,-V.len(offset)*.10,0]),flight.pos)));focusId=subject.id;showHUD();
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='cedarAudience'){
  mission(8,'archRoom','chamber');
  Object.assign(p.mission,{archRevision:2,cedarVisit:{location:'corridor'}});
  withoutPreviewMeshes(()=>{
   spawnLocal();stationPage('arch');
   const keys=()=>archLines('chamber'),line=()=>keys()[p.mission.archLine||0];
   for(let i=0;i<keys().length&&line()!==scene.cue;i++){
    const key=line(),action=({cedarMark:'photograph',cedarDesk:'galleryDoor',shut:'backLift'})[key]||'next';
    const control=ui.querySelector('[data-action="arch:'+action+'"]');
    if(!control)throw Error('Missing gallery action at '+key);control.click();
   }
   if(line()!==scene.cue||!ui.querySelector('.hearth-dialogue p'))throw Error('Gallery visit did not reach '+scene.cue);
  });
  if(scene.cue==='cedarMark'){
   // Wait for the live camera move. The normal 500 ms material fade
   // captures the incoming wide shot on a slow worker.
   const camera=backdrop.querySelector('.story-camera');
   const deadline=performance.now()+15000;
   while(!['detail','still'].includes(camera.dataset.pose)){
    if(performance.now()>deadline)throw Error('Cedar valve camera did not settle');
    await new Promise(resolve=>requestAnimationFrame(resolve));
   }
   if(camera.dataset.pose==='detail'&&!camera.querySelector('.cedar-inspection'))throw Error('Missing Cedar tag');
  }
  paint=p.mission.cedarVisit.location==='deck'?renderCedarEscapeDeck:()=>{};
 }else if(scene.kind==='cedarWindow'){
  p.system='Tohoku';p.port="Takase's Arch";spawnLocal();stationPage('concourse');
  const door=ui.querySelector('[data-action="dock:cedarWindow-terrace"]');if(!door)throw Error('Receiving gallery is missing');door.click();
  const change=ui.querySelector('[data-action="dock:cedarWindow-'+scene.shot+'"]');if(!change)throw Error('Missing roof watch');change.click();
  if(lastPortTab!=='cedarWindow-'+scene.shot)throw Error('Wrong receiving window');paint=renderCedarWindow;
 }else if(scene.kind==='cedarFortress'){
  mission(8,'expedition','archAttack');p.mission.archRevision=2;p.rep={'Blood Dragons':65};
  spawnLocal();enterFlight();const state=expeditionState(),port=archPort();
  Object.assign(state.silverFlight,{marked:true,half:true,near:true,inside:true,joined:true,heard:spireFlightCalls.slice()});archPhase('ridge');
  expeditionShip('onda').pos=V.add(archSites().gallery,[-6150,0,0]);flight.pos=expeditionShip('onda').pos.slice();updateArchFlight(.05);
  if(state.phase!=='siege')throw Error('Roof defenders did not engage');
  const fix=cedarLocalPoint(port,[-610,185,-865]);flight.pos=fix;flight.vel=[0,0,0];
  const generator=expeditionShip('feed1');if(!port.cedarRetreat||!generator)throw Error('Missing live terrace generator');
  focusId=generator.id;flight.view='cockpit';pointShip(V.unit(V.sub(cedarLocalPoint(port,[0,-235,30]),fix)));state.manualCamera=true;
  showHUD();paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='silverDesk'){
  p.system='Tohoku';p.port='Ryuku Base';spawnLocal();stationPage('concourse');
  const enter=ui.querySelector('[data-action="dock:silverWindow-lift"]');if(!enter)throw Error('Missing public lift desk');enter.click();
  for(let i=0;i<80;i++)updatePortDeparture(.1);
  if(lastPortTab!=='silverWindow-lift')throw Error('Lift desk did not open');paint=renderSilverWindow;
 }else if(scene.kind==='silverOutpost'){
  mission(8,'expedition','archAttack');p.mission.archRevision=2;p.rep={'Blood Dragons':65};p.ship=U.ships.findIndex(h=>h.weaponClass===5&&h.mounts>=3);
  spawnLocal();const hole=archPortal();spawnLocal(false,{e:{kind:'hole',portalIndex:hole.portalIndex},previous:'Chugoku',axis:[0,0,1]});enterFlight();
  const s=expeditionState(),r=s.silverFlight,port=laneRoutePort('Ryuku Base');let set=false,departed=false,subject=null;
  for(let i=0;i<6500;i++){
   updateFlight(.05);
   if(r.marked&&!set){
    const goal=scene.shot==='watch'?expeditionMark('Uncharted contact bearing',silverPatrolSites[2]):port;
    maneuver('goto',goal);set=true;
   }
   if(scene.shot==='cloud'&&r.joined&&r.inside&&!departed){maneuver('goto',archPort());departed=true}
   if(scene.shot==='cloud'&&s.phase==='patrol'){
    const fighter=nearest(archActors('advance'),flight.pos);
    if(fighter){
     if(getE(flight.auto)!==fighter)maneuver('goto',fighter);
     if(dist(flight.pos,fighter.pos)<115){subject=fighter;break}
    }
   }
   if(scene.shot==='watch'&&r.patrols[2]?.engaged){
    const lead=expeditionShip('picket2-0');if(!lead)break;
    if(getE(flight.auto)!==lead)maneuver('goto',lead);
    if(dist(lead.pos,flight.pos)<165){subject=lead;break}
   }
   if(scene.shot==='lift'&&r.inside&&r.near&&dist(flight.pos,port.pos)<330){subject=port;break}
  }
  if(!subject)throw Error('Missed the Silver Spire '+scene.shot+' at '+Math.round(dist(flight.pos,port.pos))+' m on '+s.phase+' after '+r.heard.join(', '));
  const aim=V.add(subject.pos,[0,-.17*dist(subject.pos,flight.pos),0]);
  pointShip(V.unit(V.sub(aim,flight.pos)));flight.view='cockpit';focusId=subject.id;showHUD();
  await new Promise(resolve=>setTimeout(resolve,1500));
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='archPassage'){
  Object.assign(p,{chapter:8,system:'Chugoku',port:'Kyoto Base',heronSecured:true,yardSlip:'copy',rank:16});
  p.ship=U.ships.findIndex(h=>h.weaponClass===5&&h.mounts>=3);spawnLocal();stationPage('arch');
  for(const key of archLines('map')){if(key==='offer')break;archRoomAction('next')}
  archRoomAction('later');stationPage('arch');
  if(scene.shot==='reoffer'){
   if(!ui.textContent.includes(archTalk.returnChart[1]))throw Error('Missing second offer at the bar');
   paint=()=>{};
  }else{
   for(const key of archLines('map'))archRoomAction(key==='offer'?'sign':'next');
   launch();if(mode==='approach')doAction('skipapproach');
   const state=expeditionState(),run=state.archDeparture,hole=archPortal();
   let directed=false;
   for(let i=0;i<4500;i++){
    updateFlight(.05);
    if(run.marked&&!directed){maneuver('dock',hole);directed=true}
    if(radio?.flightOrder==='archFollow'&&dist(flight.pos,hole.pos)<1900)break;
   }
   if(radio?.flightOrder!=='archFollow')throw Error('Missed Kade on the yard channel');
   flight.view='cockpit';focusId=hole.id;pointShip(V.unit(V.sub(hole.pos,flight.pos)));showHUD();
   await new Promise(resolve=>setTimeout(resolve,1400));
   paint=()=>{renderFlightFrame(0);updateHUD()};
  }
 }else if(scene.kind==='spireHome'){
  mission(7,'expedition','yardHome');p.mission.yardRevision=2;p.ship=U.ships.findIndex(h=>h.weaponClass===5&&h.mounts>=3);
  spawnLocal();const mouth=expeditionPortal('hole','Honshu');
  spawnLocal(false,{e:{kind:'hole',portalIndex:mouth.portalIndex},previous:'Honshu',axis:[0,0,1]});enterFlight();
  const state=expeditionState(),run=state.spireArrival,ship=yardShip('heron'),port=yardPort();
  maneuver('formation',ship);let directed=false,ready=false;
  for(let i=0;i<4300;i++){
   if(mode==='approach'&&scene.shot==='window')doAction('skipapproach');
   else if(mode==='approach')approachFrame(.1);
   else if(mode==='station')updatePortDeparture(.1);
   else updateFlight(.05);
   if(scene.shot==='watch'&&radio?.flightOrder==='spireCourse'&&dist(flight.pos,ship.pos)<120){ready=true;break}
   if(run.permit&&!directed){maneuver('dock',port);directed=true}
   if(scene.shot==='berth'&&directed&&mode==='flight'&&dist(flight.pos,port.pos)<500){ready=true;break}
   if(scene.shot==='window'&&mode==='station'&&p.spireFreighter?.link===1){ready=true;break}
  }
  if(!ready)throw Error('Brass Spire capture missed '+scene.shot);
  if(scene.shot==='window'){showSpireWindow('quay');paint=renderSpireWindow}
  else{
   const subject=scene.shot==='watch'?ship:port;
   const at=scene.shot==='watch'?ship.pos:V.mix(port.pos,berthFrame(port).mouth,.55);
   pointShip(V.unit(V.sub(V.add(at,[0,-.10*dist(at,flight.pos),0]),flight.pos)));flight.view='cockpit';focusId=subject.id;showHUD();
   await new Promise(resolve=>setTimeout(resolve,2400));
   paint=()=>{renderFlightFrame(0);updateHUD()};
  }
 }else if(scene.kind==='heartwaterRaid'){
  mission(7,'expedition','yardRaid');p.mission.yardRevision=2;p.yardPromise='roll';
  p.ship=U.ships.findIndex(h=>h.weaponClass===5&&h.mounts>=3);
  const gun=U.guns.findIndex(g=>!g.turret&&!g.beam&&!g.missionLoot&&g.tier===4),spec=U.guns[gun];
  p.gun=gun;p.gunOwned=[gun];p.mounts=[gun,gun,gun];p.hull=maxHull();p.shield=maxShield();p.bats=12;p.bots=12;
  spawnLocal();const mouth=expeditionPortal('hole','New Tokyo');
  spawnLocal(false,{e:{kind:'hole',portalIndex:mouth.portalIndex},previous:'New Tokyo',axis:[0,0,1]});enterFlight();
  const s=expeditionState(),run=s.heartwaterFlight,port=laneRoutePort('Yukawa Shipyard');
  let heron=yardShip('heron');
  let ordered=false,ready=false;
  for(let i=0;i<8500;i++){
   updateFlight(.05);
   if(['convoy','pursuit'].includes(scene.shot)&&expeditionLeg()==='yardConvoy'){
    const leg=expeditionState(),escort=leg.heronEscort;heron=yardShip('heron');
    if(leg.phase==='intercept'){
     if(flight.auto)manualFlight();
     const pursuer=nearest(expeditionHostiles().filter(e=>e.heronPursuer),flight.pos);
     if(!pursuer)throw Error('The Heron lost its pursuing flight');
     const gap=dist(flight.pos,pursuer.pos);
     pointShip(V.unit(V.sub(pursuer.pos,flight.pos)));flight.throttle=1;focusId=pursuer.id;
     renderer.cam=flightCamera(.05);if(gap<spec.range)firePrimary();
     if(scene.shot==='pursuit'&&gap<165&&bolts.some(b=>b.who==='player')){ready=true;break}
    }else{
     if(flight.auto!==heron.id)maneuver('formation',heron);
     if(scene.shot==='convoy'&&escort.siding&&radio?.flightOrder==='heronGather'&&dist(flight.pos,heron.pos)<150){ready=true;break}
    }
    continue;
   }
   if(expeditionState()!==s)throw Error('Night watch lost before the '+scene.shot+' shot');
   if(run.marked&&!ordered){maneuver('goto',heron);ordered=true}
   if(scene.shot==='station'&&run.revealed||scene.shot==='guards'&&radio?.flightOrder==='veilNumbers'||
      scene.shot==='boarding'&&s.phase==='board'&&s.age>7||scene.shot==='release'&&s.phase==='release'&&s.age>8){ready=true;break}
   if(s.phase==='watch'){
    const watch=yardObjective();if(flight.auto!==watch.id)maneuver('goto',watch);
    if(dist(flight.pos,watch.pos)<630){focusId=watch.id;scanTarget();manualFlight()}
   }
   if(run.weapons&&p.mission.yardWatchConfirmed){
    const active=expeditionHostiles().filter(isHostile),foe=nearest(active.filter(q=>q.yardBattery),flight.pos)||nearest(active,flight.pos);
    if(foe){
     // The straight chord between the two platforms crosses the gantry.
     // Climb over it before turning in, or the second clock expires with
     // the pilot wedged against the frame and the watch restarts.
     const gap=dist(foe.pos,flight.pos);
     const climbing=foe.yardBattery&&flight.pos[1]<385&&gap>365;
     const at=climbing?V.add(foe.pos,[0,1050,0]):aimSolution(foe,spec.projectileSpeed||600,flight.pos,false)||foe.pos;
     pointShip(V.unit(V.sub(at,flight.pos)));focusId=foe.id;mouse.inside=false;
     flight.throttle=gap>330?1:.12;renderer.cam=flightCamera(.05);
     if(!climbing&&gap<spec.range)firePrimary();
    }else flight.throttle=0;
    if(p.shield<maxShield()*.42&&p.bats)useSupply('bat');if(p.hull<maxHull()*.7&&p.bots)useSupply('bot');
   }
  }
  if(!ready)throw Error('Missed Heartwater '+scene.shot);
  const axes=V.basis(port.yaw,port.pitch,port.roll);
  let subject=heron,aim=heron.pos,offset=[80,62,-117];
  const flying=['convoy','pursuit'].includes(scene.shot);
  if(flying){
   subject=scene.shot==='convoy'?heron:target();
   aim=scene.shot==='convoy'?V.add(heron.pos,[0,-.15*dist(flight.pos,heron.pos),0]):subject.pos;
  }
  if(scene.shot==='station'){subject=port;aim=V.mix(port.pos,heron.pos,.55);offset=[410,170,140]}
  if(scene.shot==='guards'){subject=yardShip('escort0');aim=subject.pos;offset=[17,6,21]}
  if(scene.shot==='boarding'){
   visitYardHardware(port,{mesh(key,mesh,pos){if(key==='yard-transfer-cabin')aim=pos}},axes);
   offset=[12,9,-28];
  }
  if(!flying){
   if(flight.auto)manualFlight();
   flight.pos=V.add(aim,offset);flight.vel=[0,0,0];flight.speed=0;flight.throttle=0;flight.cruise=false;flight.charge=0;
  }
  const sight=scene.shot==='guards'?V.add(aim,[0,-4.5,0]):aim;pointShip(V.unit(V.sub(sight,flight.pos)));
  flight.view=['guards','station','convoy'].includes(scene.shot)?'cockpit':'chase';focusId=subject.id;showHUD();
  if(flying)await new Promise(resolve=>setTimeout(resolve,2700));
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='serpentSortie'){
  mission(7,'expedition','yardOutbound');p.mission.yardRevision=2;p.port='Shinagawa Station';
  withoutPreviewMeshes(()=>{
   spawnLocal();stationPage('concourse');launch();
   for(let i=0;i<600&&mode==='approach';i++)approachFrame(.2);
   if(mode!=='flight')throw Error('The Serpent flight failed to clear the station');
   const state=expeditionState(),run=state.serpentFlight;let stage='',ready=false;
   for(let i=0;i<4200;i++){
    updateFlight(.05);
    if(!transit){
     const next=run.met?'wing':run.diverted?'meeting':run.pilotOut?'release':run.marked?'gate':'orders';
     if(next!==stage){
      stage=next;if(next==='gate')maneuver('dock',yardLane());else if(next==='meeting')maneuver('goto',yardObjective());
      else if(next==='release'||next==='wing')manualFlight();
     }
    }
    if(scene.shot==='gate'?transit?.lane&&dist(flight.pos,gridRing([serpentGateLine,3]).pos)<470:run.met&&radio?.flightOrder==='serpentRoster'){ready=true;break}
   }
   if(!ready)throw Error('The Serpent flight missed '+scene.shot);
  });
  if(scene.shot==='wing'){
   const lead=yardShip('serpent0'),basis=V.basis(lead.yaw,lead.pitch,lead.roll);
   flight.pos=mountToWorld([-16,7,-20],lead.pos,basis,1);
   pointShip(V.unit(V.sub(lead.pos,flight.pos)));focusId=lead.id;flight.view='chase';
  }else flight.view='cockpit';
  showHUD();paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='hoshinPassage'){
  Object.assign(p,{system:'New Tokyo',port:null,chapter:7,rank:14,metHasumi:true,yardCalled:true,yardCourse:true,yardRoute:['Kyushu','New Tokyo'],yardLaneLegs:{}});
  spawnLocal(false,{e:{kind:'gate',portalIndex:0},previous:'Kyushu',axis:[0,0,1]});enterFlight();
  let prior=null,ready=false;
  const port=laneRoutePort('Shinagawa Station');
  for(let i=0;i<6500;i++){
   updateFlight(.05);
   const dest=routeTarget()||invitedPort();
   if(!transit&&dest&&dest!==prior){prior=dest;maneuver('dock',dest)}
   if(p.yardLaneLegs['New Tokyo']===3&&dist(flight.pos,port.pos)<800){ready=true;break}
  }
  if(!ready)throw Error('Missed the arrival below the freight concourse');
  if(scene.inspection){
   manualFlight();const basis=V.basis(port.yaw,port.pitch,port.roll);
   flight.pos=mountToWorld([-161,79,-191],port.pos,basis,1);
   pointShip(V.unit(V.sub(mountToWorld([0,12,0],port.pos,basis,1),flight.pos)));
   flight.vel=[0,0,0];flight.view='chase';
  }else flight.view='cockpit';
  focusId=port.id;showHUD();
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='azureFlight'){
  mission(6,'expedition','coastLane');p.mission.krellRevision=3;p.port=null;
  spawnLocal(false,{e:{kind:'hole',portalIndex:0},previous:'Tau-23',axis:[0,0,1]});enterFlight();
  const state=expeditionState(),run=state.azureFlight,vesper=laneRoutePort('Vesper'),coast=krellPort();
  let plotted=-1,ready=false;
  for(let i=0;i<4800;i++){
   updateFlight(.05);
   if(run.course&&!transit&&plotted!==state.route){plotted=state.route;maneuver('dock',azureObjective(state))}
   ready=scene.shot==='giant'?transit?.lane&&state.route===0&&dist(flight.pos,vesperFix)<16750:run.harbour&&state.route===2&&dist(flight.pos,azureRing)<600;
   if(ready)break;
  }
  if(!ready)throw Error('Missed the '+scene.shot+' on the live ferry run');
  if(scene.shot==='giant'){flight.view='chase';focusId=vesper.id}
  else{flight.view='cockpit';focusId=coast.id}
  showHUD();paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='verdantFlight'){
  mission(6,'expedition','refugeRun');p.mission.krellRevision=3;p.port=null;
  spawnLocal(false,{e:{kind:'hole',portalIndex:1},previous:'Tau-29',axis:[0,0,1]});enterFlight();
  const run=expeditionState().verdantApproach,port=krellPort(),quill=expeditionShip('quill');
  let requested=false,reached=false;
  for(let i=0;i<3600;i++){
   updateFlight(.05);
   if(run.marked&&!requested){maneuver('dock',port);requested=true}
   reached=scene.shot==='belt'?dist(flight.pos,port.pos)<8100:quill.npcPort?.phase==='approach'&&quill.npcPort.age>1.1;
   if(reached)break;
  }
  if(!reached)throw Error('Verdant survey capture missed '+scene.shot);
  if(scene.shot==='dock'){
   const b=berthFrame(port);flight.pos=mountToWorld([125,75,215],b.mouth,b.basis,1);
   pointShip(V.unit(V.sub(V.mix(b.mouth,port.pos,.54),flight.pos)));flight.view='chase';focusId=port.id;
  }else{flight.view='cockpit';focusId=port.id}
  showHUD();paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='sundialFlight'){
  mission(6,'expedition','fleetRun');p.mission.krellRevision=3;p.krellWire='brass';p.port='Shinkaku Station';
  spawnLocal();stationPage('concourse');launch();while(mode==='approach')approachFrame(.2);
  const state=expeditionState(),run=state.fieldDeparture;
  let plotted=false,ready=false;
  for(let i=0;i<6200;i++){
   updateFlight(.05);
   if(run.course&&!plotted){maneuver('goto',krellObjective());plotted=true}
   const shot=state.salvo?.shear0;
   ready=scene.shot==='reveal'?state.phase==='fleet'&&state.age>=1.05:shot&&shot.t>=shot.duration*.38&&!shot.hit;
   if(ready)break;
  }
  if(!ready)throw Error('Missed live Sundial '+scene.shot);
  paint=()=>{renderWorld(flightCamera(0),true);resizeOverlay();updateHUD()};
 }else if(scene.kind==='hollowBerth'){
  mission(6,'expedition','relayRun');p.mission.krellRevision=3;p.port=null;
  spawnLocal(false,{e:{kind:'hole',portalIndex:1},previous:'Tau-31',axis:[0,0,1]});enterFlight();
  const run=expeditionState().hollowFlight,port=krellPort(),quill=expeditionShip('quill');
  let requested=false;
  for(let i=0;i<2400;i++){
   updateFlight(.05);
   if(run.marked&&!requested){maneuver('dock',port);requested=true}
   if(quill.npcPort?.phase==='approach'&&quill.npcPort.age>1.1)break;
  }
  if(!run.waiting||quill.npcPort?.phase!=='approach')throw Error('Quill has not entered the receiving gallery');
  const b=berthFrame(port);
  flight.pos=mountToWorld([35,17,66],quill.pos,b.basis,1);
  pointShip(V.unit(V.sub(V.mix(quill.pos,b.mouth,.16),flight.pos)));flight.view='cockpit';focusId=quill.id;showHUD();
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='cedarFallow'){
  mission(6,'expedition','iceRun');p.cedarSurvey=1;p.mission.krellRevision=3;p.port=null;
  p.mission.expeditionState={leg:'iceRun',phase:'approach',age:0,route:0,section:0,ships:{},lost:[],heard:[],cedarFlight:{calls:[],heard:['quiet'],pumpWatch:true,outbound:true}};
  spawnLocal();enterFlight();const state=expeditionState(),flag=expeditionShip('wall');
  const inbound=V.unit(V.sub(laneRoutePort('Holman Outpost').pos,flag.pos));
  flight.pos=V.add(flag.pos,V.mul(inbound,4450));maneuver('goto',krellObjective());
  for(let i=0;i<1800&&flag.cloak>.30;i++)updateFlight(.05);
  if(!state.cedarFlight.revealed||flag.cloak<=0||flag.cloak>.30)throw Error('Missed Fallow breaking cloak');
  const axes=V.basis(flag.yaw,flag.pitch,flag.roll);
  flight.pos=mountToWorld([5.8,2.7,5.3],flag.pos,axes,flag.scale);
  pointShip(V.unit(V.sub(flag.pos,flight.pos)));flight.view='chase';focusId=flag.id;showHUD();
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='driftGallery'){
  mission(6,'expedition','greyRun');p.greyhavenSurvey=1;p.mission.krellRevision=3;p.port=null;
  p.mission.expeditionState={leg:'greyRun',phase:'secondLane',age:0,route:0,section:0,ships:{},lost:[],heard:[],examinerFlight:{calls:[],heard:[],launched:true}};
  spawnLocal();enterFlight();flight.pos=[36918,-72,-20125];
  for(const [i,q] of expeditionShips().entries())q.pos=V.add(flight.pos,[i*68-70,30,80]);
  const state=expeditionState(),outpost=laneRoutePort('Glasgow Outpost');maneuver('dock',krellLane());
  for(let i=0;i<2500&&radio?.flightOrder!=='gateAlarm';i++)updateFlight(.05);
  const wing=expeditionHostiles().filter(e=>e.driftGallery),fighter=nearest(wing,outpost.pos);
  if(!fighter||!outpost.driftBreach||outpost.driftBreach.leaks.length<2)throw Error('Missing outpost assault');
  const basis=V.basis(outpost.yaw,outpost.pitch,outpost.roll);
  const vent=mountToWorld(outpost.driftBreach.leaks.at(-1),outpost.pos,basis,outpost.scale);
  const offset=V.sub(vent,outpost.pos),flat=[offset[0],0,offset[2]];
  const side=V.len(flat)>outpost.scale*.15?V.unit(flat):basis[2],midpoint=V.mix(outpost.pos,vent,.28);
  flight.pos=V.add(midpoint,V.add(V.mul(side,outpost.r*2.4),[0,outpost.r*.9,0]));
  pointShip(V.unit(V.sub(midpoint,flight.pos)));flight.view='chase';focusId=fighter.id;showHUD();
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='cobaltRelay'){
  mission(6,'expedition','greyRun');p.greyhavenSurvey=1;p.mission.krellRevision=3;p.port=null;
  p.mission.expeditionState={leg:'greyRun',phase:'firstLane',age:0,route:0,section:0,ships:{},lost:['agent0','agent1'],heard:[],examinerFlight:{calls:[],heard:[],launched:true}};
  spawnLocal();enterFlight();flight.pos=[13854,-49,32149];
  const entry=krellLane(),terminal=gridRing([krellLanes.greyRun[1],0]);
  maneuver('dock',entry);let arriving;
  for(let i=0;i<2600&&!arriving;i++){
   updateFlight(.05);const fighter=expeditionShip('exchange0');
   if(fighter?.npcLane&&dist(fighter.pos,terminal.pos)<94)arriving=fighter;
  }
  if(!arriving)throw Error('Gate-line fighter missed the ore exchange relay');
  const along=arriving.npcLane.axis,side=V.unit(V.cross([0,1,0],along));
  const group=V.mix(terminal.pos,arriving.pos,.5);
  flight.pos=V.add(group,V.add(V.mul(side,103),V.add(V.mul(along,87),[0,36,0])));
  pointShip(V.unit(V.sub(group,flight.pos)));flight.view='cockpit';focusId=arriving.id;
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='examinerReveal'){
  mission(6,'expedition','greyRun');p.greyhavenSurvey=1;p.mission.krellRevision=3;p.port=null;
  spawnLocal();enterFlight();flight.pos=berthFrame(laneRoutePort('Leeds')).exit.slice();
  const state=expeditionState();
  for(let i=0;i<1500&&radio?.flightOrder!=='agents';i++)updateFlight(.05);
  selectPreviewRelay('Greyhaven');
  if(!examinerCameraActive()||state.phase!=='challenge'||radio?.flightOrder!=='agents'||expeditionShip('agent0').cloak>.01)throw Error('Greyhaven examiners missed the reveal');
  paint=()=>{renderWorld(flightCamera(0),true);resizeOverlay();updateHUD()};
 }else if(scene.kind==='bellReturn'){
  mission(5,'bellFlight','inbound');p.mission.wagerRevision=4;p.mission.bellTether=true;p.greyhavenSurvey=1;
  spawnLocal();enterFlight();
  const state=bellState(),entry=bellLane();
  flight.pos=V.add(bellShip('quill').pos,[90,10,-20]);flight.throttle=0;
  let following=false;
  for(let i=0;i<2600&&!state.homeOrders;i++){
   updateFlight(.05);
   if(!following&&state.laneOrdered){maneuver('dock',entry);following=true;}
   if(state.playerReleased)flight.throttle=0;
  }
  if(!state.playerReleased||!state.homeOrders||!state.atRelay.includes('pike0'))throw Error('Convoy missed the Greyhaven release');
  const transport=bellShip('quill'),pike=bellShip('pike0'),planet=laneRoutePort('Leeds');
  const group=V.mix(transport.pos,pike.pos,.5),separation=V.sub(pike.pos,transport.pos);
  let across=V.unit(V.cross(separation,[0,1,0]));
  if(V.dot(across,V.sub(planet.pos,group))<0)across=V.mul(across,-1);
  const sight=lookAt(group,V.add(group,across)).basis;
  flight.pos=mountToWorld([0,18,-Math.max(105,V.len(separation)*1.1)],group,sight,1);
  pointShip(V.unit(V.sub(group,flight.pos)));flight.view='cockpit';focusId=transport.id;
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='bellConvoy'){
  mission(5,'bellFlight','convoy');p.mission.wagerRevision=4;p.bellSurvey=true;p.port=null;
  spawnLocal();enterFlight();const transport=bellShip('quill');
  if(scene.ambush){
   // Start the convoy at the surveyed fix and let its combat orders separate the ships.
   const fix=bellConvoyFix(bellState());flight.pos=V.add(fix,[0,0,-330]);
   const shift=V.sub(V.add(flight.pos,[0,15,-90]),transport.pos);
   for(const ally of world.filter(e=>e.bellRole&&!e.bellFoe))ally.pos=V.add(ally.pos,shift);
   setBellPhase('run');
   for(let frame=0;frame<960;frame++)updateFlight(1/120);
   const gunboat=bellShip('ambush-gun'),pike=bellShip('pike0');
   if(!gunboat||!pike||bellOpponent(pike)!==gunboat)throw Error('Pike did not break toward the gunboat');
   const sight=lookAt(transport.pos,gunboat.pos).basis;
   flight.pos=mountToWorld([-32,14,-86],transport.pos,sight,1);
   pointShip(V.unit(V.sub(mountToWorld([3,-12,0],transport.pos,sight,1),flight.pos)));
   focusId=gunboat.id;
  }else{
   for(let i=0;i<240;i++)for(const escort of world.filter(e=>e.bellRole?.startsWith('pike')))moveBell(escort,1/60);
   flight.pos=V.add(transport.pos,[-32,14,30]);pointShip(V.unit(V.sub(transport.pos,flight.pos)));
   focusId=transport.id;
  }
  flight.view='cockpit';
  paint=()=>{renderFlightFrame(0);updateHUD()};
 }else if(scene.kind==='bellBerth'){
  mission(5,'bellFlight',scene.freighter?'convoy':'station');p.mission.wagerRevision=4;p.bellSurvey=true;
  if(scene.freighter){p.port='Bellwether Mine';p.quillAgreed=true;spawnLocal()}
  else{
   p.port=null;spawnLocal();enterFlight();flight.pos=V.add(bellPosition,[0,0,5800]);updateBell(.1);
   setBellPhase('battle');bellState().weaponsFree=true;for(const e of bellFoes())hurt(e,1e5);
   updateBell(.1);updateBell(2.1);dockAt(bellPort());
  }
  showBellWindow('berth');
  let seen=false;
  for(let i=0;i<16000&&!seen;i++){
   updatePortDeparture(1/120);
   if(scene.freighter){
    const e=bellShip('quill'),d=e.npcPort;
    seen=d?.phase==='launch'&&d.age>d.launchDelay+(d.duration-d.launchDelay)*.66;
   }else{
    seen=world.some(e=>e.mineWatchSlot!=null&&e.npcPort?.phase==='approach'&&dist(e.pos,berthFrame(bellPort()).mouth)<48);
   }
  }
  if(!seen)throw Error('No ship on the freight apron');
  paint=renderBellWindow;
 }else if(scene.kind==='bellSurvey'){
  mission(5,'bellFlight','station');p.mission.wagerRevision=4;p.bellSurvey=true;p.port=null;spawnLocal();enterFlight();
  if(scene.battle){
   const mine=bellPort();flight.pos=V.add(mine.pos,[0,0,5900]);updateBell(.1);
   const boat=bellShip('battle-gun');
   // Stay close to the pickets through the hail. Give the battle its
   // own clock so a longer transmission cannot consume the shot.
   flight.pos=V.add(boat.pos,[72,38,-122]);flight.throttle=0;flight.vel=[0,0,0];pointShip(V.unit(V.sub(boat.pos,flight.pos)));
   for(let i=0;i<1800&&mode==='flight'&&!bellState().weaponsFree;i++)updateFlight(1/20);
   if(mode!=='flight'||!bellState().weaponsFree||p.shield<=0)throw Error('Bellwether hail failed before the battle');
   // Pick the fight up late, with the shield already worn down. A full
   // one can outlast the picket guns for as long as the recorder waits.
   // The last of it still has to fall to a real hit.
   p.shield=Math.min(p.shield,12);
   for(let i=0;i<7200&&mode==='flight'&&p.shield>0;i++){
    updateFlight(1/120);
    if(i%20===0)pointShip(V.unit(V.sub(boat.pos,flight.pos)));
   }
   if(mode!=='flight'||bellState().phase!=='battle'||p.shield>0)throw Error('Bellwether gunnery preview did not reach shield collapse · '+mode+' · '+p.shield+' shield');
   for(let i=0;i<24;i++)updateFlight(1/120);
   pointShip(V.unit(V.sub(boat.pos,flight.pos)));flight.view='cockpit';focusId=boat.id;
  }else{
   const coil=world.find(e=>e.sparIndex===0),basis=V.basis(coil.yaw,coil.pitch,coil.roll);
   flight.pos=mountToWorld([40,-20,-157],coil.pos,basis,1);pointShip(V.unit(V.sub(coil.pos,flight.pos)));
   focusId=coil.id;flight.view='chase';flight.vel=V.mul(flight.direction[2],110);flight.speed=110;
  }
  paint=()=>{renderFlightFrame(1/30);updateHUD()};
 }else if(scene.kind==='wagerFlag'){
  mission(5,'kind','wagerRace');Object.assign(p.mission,{wagerRevision:3,wagerTrack:'founders'});
  p.port=null;spawnLocal();enterFlight();
  const gate=wagerGate(21),s=wagerState(),h=wagerRival();
  Object.assign(s,{phase:'lap',time:72,gateStart:68,passed:21,rivalPassed:21,rangeLive:true});
  if(!scene.rematch)callWagerWing(s,20);
  s.previous=V.sub(gate.pos,V.mul(gate.gateAxis,3));flight.pos=V.add(gate.pos,V.mul(gate.gateAxis,3));
  pointShip(gate.gateAxis);flight.vel=V.mul(gate.gateAxis,285);flight.speed=285;flight.cruise=true;
  const lastLeg=foundersRivalLeg(21);s.rivalArc=lastLeg.lengths[20]-110;
  h.pos=V.sub(lastLeg.end,V.mul(gate.gateAxis,110));
  if(scene.rematch){
   s.gallery={calls:[],heard:[]};s.rivalArc=lastLeg.lengths[20]-1;h.pos=V.sub(lastLeg.end,gate.gateAxis);
   // Start in the trailing lane. At the centreline the pilot and Hollis
   // meet head-on on his flyback, and a real impact releases the camera.
   const side=V.unit(V.cross([0,1,0],gate.gateAxis));
   flight.pos=V.add(V.sub(gate.pos,V.mul(gate.gateAxis,430)),V.mul(side,75));s.previous=flight.pos.slice();
   flight.vel=V.mul(gate.gateAxis,110);flight.speed=110;flight.cruise=false;
  }
  updateWagerRace(.02);
  for(let frame=0;frame<(scene.rematch?475:48);frame++)updateFlight(1/60);
  if(!(scene.rematch?wagerRematchCameraActive():wagerFinishCameraActive()))throw Error('Missing finish-line broadcast: '+[s.phase,s.time,s.attempt,!!s.regrid,!!s.gallery,mode,surveyedWagerStart(),s.failure].join(' '));
  paint=()=>{renderWorld(flightCamera(1/60),true);resizeOverlay();updateHUD()};
 }else if(scene.kind==='wagerDeparture'){
  mission(5,'kind','wagerRace');Object.assign(p.mission,{wagerRevision:3,wagerTrack:'founders'});
  p.port=wager;spawnLocal();stationPage('concourse');launch();finishApproach();
  for(let frame=0;frame<(scene.briefing?6500:500);frame++){
   updateFlight(1/60);
   if(mode!=='flight')break;
  }
  if(scene.briefing){
   if(page!=='wagerStart')throw Error('Missing first-heat acknowledgement');
   paint=renderWagerStart;
  }else{
   selectPreviewRelay('Wager');
   if(!wagerDepartureCameraActive())throw Error('Missing formation broadcast');
   paint=()=>{renderWorld(flightCamera(1/60),true);resizeOverlay();updateHUD()};
  }
 }else if(scene.kind==='race'){
  mission(5,'kind','wagerRace');p.mission.wagerTrack=scene.founders?'founders':'long';const s=wagerState();Object.assign(s,{phase:'lap',passed:15,rivalPassed:15,time:53.4});
  spawnLocal();enterFlight();const gate=wagerGate(15);pointShip(gate.gateAxis);
  flight.pos=V.add(gate.pos,V.mul(gate.gateAxis,-235));flight.vel=V.mul(gate.gateAxis,320);flight.speed=320;
  const rival=wagerRival();rival.pos=mountToWorld([32,6,72],flight.pos,flight.direction,1);
  if(scene.chase){
   flight.view='chase';flight.pos=mountToWorld([-36,-19,-95],gate.pos,flight.direction,1);
   pointShip(V.unit(V.sub(gate.pos,flight.pos)));flight.cam=null;
   rival.pos=mountToWorld([9,4,44],flight.pos,flight.direction,1);
  }
  rival.yaw=flight.yaw;rival.pitch=flight.pitch;rival.vel=flight.vel.slice();selectWager();
  paint=()=>{renderFlightFrame(0);updateHUD()};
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
 await Promise.all([...Art.images.values()].map(im=>im.decode?.()));
 // Art.opacity fades freshly decoded maps in over 450 ms of wall time.
 await new Promise(resolve=>setTimeout(resolve,500));
 paint();if(dockVista)renderPortVista();await document.fonts.ready;
 if(scene.cleanFrame){
  for(const layer of [ui,overlay,backdrop,document.getElementById('toast')])layer.style.visibility='hidden';
 }
 if(scene.signal){
  for(const control of [...ui.deck.lamps,ui.deck.throttle]){
   const b=control.getBoundingClientRect();
   if(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)!==control)throw Error('Portrait flight control is covered: '+control.title);
  }
  ui.querySelector('[data-action="decklamp:signal"]').click();
  if(p.lanternAcknowledged!==6||!cockpitLamps()[3])throw Error('No signal exchange on the portrait deck');
  updateLanternClearance(.65);paint();
 }
}
