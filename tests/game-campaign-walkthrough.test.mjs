import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

for(const campaign of ['classic','register'])test(campaign+' campaign completes every objective through runtime handlers',()=>{const run=game();
 // This walkthrough fast-forwards world and dialogue handlers without flying or
 // servicing the pilot. Separate flight tests exercise incoming fire and death.
 run(`mountViewer=()=>{};takeHit=()=>{};p=newPilot('${campaign}');let completedSteps=0,expectedRewards=0;stationPage=tab=>{mode='station';lastPortTab=tab;if(tab==='market'&&p.evacBookmark==='counter')showEvacuationRoom()};
for(let chapter=0;chapter<allStory().length;chapter++){
 if(p.slot==='classic'&&currentStoryWork()?.target!=null){p.credits+=Math.max(0,p.storyWork.target-pilotWorth());pilotRank()}
 const definition=allStory()[chapter];expectedRewards+=definition.reward;p.system=p.slot==='classic'&&chapter===1?'New York':p.slot==='classic'&&chapter===10?rescueOriginSystem():definition.system;p.port=null;p.loc=null;spawnLocal();enterFlight();if(p.slot==='classic'&&chapter===1)p.port='Manhattan';if(p.slot==='classic'&&chapter===4)p.port='Cambridge';if(p.slot==='classic'&&chapter===5)p.port='Battleship Wager';if(p.slot==='classic'&&chapter===6){p.port='Leeds';startMission('story',chapter);krellRoomAction('next');krellRoomAction('next');krellRoomAction('sign')}else if(p.slot==='classic'&&chapter===7){p.port='Shinagawa Station';showYardRoom();while(!p.mission){const key=yardLines('offer')[p.yardBookmark||0];yardRoomAction(({choice:'warn',offer:'sign'})[key]||'next')}}else{if(p.slot==='classic'&&chapter===12){p.port='Toledo';showEvacuationRoom();while(!p.mission)evacuationAction(evacuationLine('offer')==='hull'?'sign':'next')}else if(p.slot==='classic'&&chapter===11){p.port=ferryName;showLairRoom();while(!p.mission)lairAction(lairLine('offer')==='offer'?'sign':'next')}else if(p.slot==='classic'&&chapter===10){p.port=ferryName;showPresidentialRoom();while(!p.mission)presidentialAction(rescueLine('brief')==='offer'?'sign':'next')}else if(p.slot==='classic'&&chapter===9){p.port='Kyoto Base';showKesselRoom();while(!p.mission)kesselRoomAction(kesselCurrent('map')==='offer'?'sign':'next')}else if(p.slot==='classic'&&chapter===8){p.system='Chugoku';spawnLocal();p.port='Kyoto Base';showArchRoom();while(!p.mission){const key=archLines('map')[p.archBookmark||0];archRoomAction(key==='offer'?'sign':'next')}}else startMission('story',chapter)}if(p.slot==='classic'&&chapter===2){arrive('New York');dockAt(laneRoutePort('Manhattan'))}if(p.slot==='classic'&&chapter===3)dockAt(laneRoutePort('Manhattan'));
 let guard=0;
 while(p.mission||mode==='cine'||mode==='approach'){
  if(++guard>300)throw Error('Stalled '+chapter+' / '+step()?.kind+' in '+mode+' at hull '+p.hull);
  if(mode==='cine'){if(p.mission?.transferDeck)completedSteps++;advanceScene(true);continue}if(mode==='approach'){finishApproach();continue}
  if(mode==='station'&&flight.portRequest?.kind==='launch'){updatePortDeparture(.5);continue;}
  if(mode==='station'){if(evacuationRoom()&&p.mission?.index===12){
   const before=p.mission.step;showEvacuationRoom();
   while(p.mission?.step===before){
    const room=evacuationRoom(),key=evacuationLine(room);
    // The browser draws the apron between clicks. Drive the same latch
    // here, including the interval in which Continue is disabled.
    if(key==='fasten'&&portMotion?.awaitLock){
     for(let frame=0;frame<60&&portMotion?.awaitLock;frame++)portMotion.drawRoom(portMotion,1/30);
    }
    evacuationAction(({terms:'keep',confirm:'secure'})[key]||'next');
    if(p.mission?.step===before&&evacuationLine(room)===key)throw Error('Evacuation stalled in '+room+' at '+key);
   }
   completedSteps++;continue;
  }if(lairRoom()&&p.mission?.index===11){
   const before=p.mission.step;showLairRoom();while(p.mission?.step===before)lairAction(({choose:'tape',sound:'sound'})[lairLine(lairRoom())]||'next');
   completedSteps++;continue;
  }if(presidentialRoom()&&p.mission?.index===10){
   const before=p.mission.step;showPresidentialRoom();while(p.mission?.step===before)presidentialAction(({choose:'ticket',alarm:'shutter'})[rescueLine(presidentialRoom())]||'next');
   completedSteps++;continue;
  }if(kesselRoom()&&p.mission?.index===9){
   const before=p.mission.step;showKesselRoom();while(p.mission?.step===before)kesselRoomAction(kesselCurrent(kesselRoom())==='read'?'yes':'next');
   completedSteps++;continue;
  }if(archRoom()&&p.mission?.index===8){
   const before=p.mission.step;showArchRoom();for(let i=0;i<35&&p.mission?.step===before;i++){const key=archLines(archRoom())[p.mission.archLine||0];const action=({choose:'handle',cedarMark:'photograph',cedarDesk:'galleryDoor',cedarRestraint:'release'})[key]||(key==='shut'&&p.mission.cedarVisit?'backLift':'next');archRoomAction(action)}
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(yardRoom()&&p.mission?.index===7){
   const before=p.mission.step;showYardRoom();
   for(let i=0;i<20&&p.mission?.step===before;i++){const key=yardLines(yardRoom())[p.mission.yardLine||0];yardRoomAction(key==='choiceEnd'?'lend':'next')}
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(krellRoom()&&p.mission?.index===6){
   const before=p.mission.step;showKrellRoom();
   for(let i=0;i<16&&p.mission?.step===before;i++){
    const key=krellLines(krellRoom())[p.mission.krellLine||0];krellRoomAction(({key:'call',word:'ink',choice:'names'})[key]||'next')
   }
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(bellRoom()){
   const before=p.mission.step;showBellRoom();
   while(bellRoom()){const key=bellLines(bellRoom())[p.mission.bellLine||0];bellRoomAction(key==='stop'?'print':'next')}
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(wagerRoom()){
   const before=p.mission.step;showWagerRoom();
   while(wagerRoom()){const key=wagerLines(wagerRoom())[p.mission.wagerLine||0];wagerRoomAction(key==='door'?'watch':key==='offer'?'sign':'next')}
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(expeditionRoom()){
   const before=p.mission.step;showExpeditionRoom();
   for(let i=0;i<60&&expeditionRoom();i++){
    const key=expeditionLines(expeditionRoom())[p.mission.quillLine||0];if(key==='panelCut')expeditionRoomAction('light');expeditionRoomAction(p.mission.wickVisit?(wickActions[key]?.[1]||'next'):p.mission.goldenVisit?.briefing?'depart':({shopRack:'receipt',offer:'join',empty:'paper',beacon:'shelf',fieldFootsteps:'walk',stone:p.mission.goldenVisit?'show':'next',panelCut:'trace',trenchLeave:'ramp',rackCall:'stow',rackRelease:'board'})[key]||'next');
   }
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(outlawRoom()){
   const before=p.mission.step;showOutlawRoom();
   for(let i=0;i<16&&outlawRoom();i++)outlawRoomAction(outlawRoom()==='tobin'&&p.mission.refugeLine===3?'tell':'next');
   if(p.mission?.greyhavenArrival?.counter)finishGreyhavenShop();
   if(!p.mission||p.mission.step!==before)completedSteps++;continue;
  }if(atBeckford()){
   showBeckford();const before=p.mission.step;
   for(let i=0;i<beckfordLines().length&&atBeckford();i++)beckfordAction('next');
   if(p.mission.step!==before)completedSteps++;continue;
  }if(atDeparturePad()){
   departureAction('open');let s=p.mission.departure,before=p.mission.step;
   for(let i=0;i<50&&atDeparturePad();i++){
    const last=s.line===departureDialogue(s).length-1;
    departureAction(s.room==='offer'?'join':!last?'next':s.room==='ledger'?'review':s.room==='officer'?'leave':s.room==='witness'&&!s.question?'buyer':'next');
   }
   if(p.mission.step!==before)completedSteps++;continue;
  }if(atCaptainTable()){
   captainAction('open');const before=p.mission.step;
   for(let i=0;i<12&&p.mission.step===before;i++)captainAction(p.mission.captainLine===5?'duty':'next');
   if(p.mission.step!==before)completedSteps++;continue;
  }if(atWillardMeeting()){
   warningAction('open');const atStep=p.mission.step,room=step().willardMeeting==='moon'?'moon':p.mission.warningRoom||'apron';
   for(let i=0,n=warningDialogue(room).length;i<n&&p.mission.step===atStep;i++)warningAction(p.mission.canteenPhase==='offer'?'accept':'next');
   if(p.mission.step!==atStep)completedSteps++;
   continue;
  }if(ashbyAtHearth()){
   ashbyAction('open');const a=p.mission.ashby,room=a.room,lines=ashbyDialogue(room);
   while(a.line<lines.length-1)ashbyAction('next');
   ashbyAction(({bar:'accept',pad:'faces',after:'follow',witness:'leave'})[room]);
   if(!ashbyAtHearth())completedSteps++;
   continue;
  }if(wardOnPad()&&!p.wardReply)answerWard('crew');launch(lastPortTab==='borderBrief');continue}
  if(!obj()&&(step()?.sphere&&(expeditionState().outerFlight||expeditionState().innerFlight)||expeditionLeg()==='rescueDeparture'&&expeditionState().vigilDeparture||
   expeditionLeg()==='cellRaid'&&p.mission.lairChart>=2&&expeditionState().phase==='start'||
   expeditionLeg()==='rescuePrison'&&expeditionState().prisonArrival||expeditionLeg()==='rescueEscape'&&expeditionState().prisonEscape||
   expeditionLeg()==='rescueHome'&&expeditionState().prisonReturn||
   ['yards','field','ice'].includes(expeditionLeg())&&(expeditionState().departure||expeditionState().glassContact||expeditionState().escapeCollar))){
   for(let t=0;t<900&&!obj();t++)updateFlight(.1);
  }
  const stage=step(),objective=obj();if(!stage)throw Error('Missing stage '+chapter);
  if(p.system!==p.mission.system){arrive(p.mission.system);continue}
  // Clear unrelated hostile traffic before fast-forwarding an authored encounter.
  for(const contact of world.filter(e=>!e.mission&&isHostile(e)))hurt(contact,1e5,1e5,'laser',false);
  if(!objective)throw Error('Missing objective '+chapter+' / '+stage.kind+' step '+p.mission.step+' '+(p.mission.expeditionState?.leg||'')+' '+(p.mission.expeditionState?.phase||''));
  const before=p.mission.step;
  if(stage.kind==='meet'){flight.pos=objective.pos.slice();for(let i=0;i<330&&step()?.kind==='meet';i++)updateLocalWorld(.1)}else if(stage.kind==='incident'){
   flight.pos=V.add(isarSite(),[-85,40,-200]);
   for(let i=0;i<1200&&step()?.kind==='incident';i++){
    if(p.mission.isar.phase==='lane'){
      const entry=obj();flight.pos=entry.pos.slice();interact(entry);while(transit)updateTransit(.1);continue;
    }
    if(p.mission.isar.phase==='combat'){
      const hostile=world.find(e=>e.isarFoe&&!e.dead);if(hostile)hurt(hostile,1e6);
    }
    updateLocalWorld(.1);
   }
   if(step()?.kind==='incident')throw Error('Isar operation stalled');
  }else if(stage.kind==='assault'){
   const center=patrolAnchor(stage);flight.pos=world.find(e=>e.searchFix).pos.slice();
   for(let i=0;i<650&&p.mission.assault.approach==='signal';i++)updateLocalWorld(.1);
   flight.pos=V.add(center,[0,300,-250]);
   for(let i=0;i<14400&&step()?.kind==='assault';i++){
    for(const e of world.filter(e=>Number.isInteger(e.depotSlot)&&!e.dead))hurt(e,10000);
    updateLocalWorld(1/60);
   }
   if(step()?.kind==='assault')throw Error('Torpedo run stalled');
  }else if(['sweep','relief','search','statement'].includes(stage.kind)){
    for(let i=0;i<500&&step().kind===stage.kind;i++){flight.pos=V.add(obj().pos,[35,25,-50]);updateLocalWorld(.1)}
  }else if(stage.kind==='rescue'){
   if(objective.rescue){flight.pos=V.add(objective.pos,[0,0,-450]);updateLocalWorld(.01)}
   else {objective.shield=0;hurt(objective,100000)}
  }else if(stage.kind==='hunt'){
   flight.pos=obj().pos.slice();for(let i=0;i<160&&p.mission.hunt.phase==='signal';i++)updateHunt(.1);
   let tagged=huntShip('freight0');for(let i=0;i<4000&&p.mission.hunt.phase==='trail';i++){moveHuntTraffic(tagged,.1);flight.pos=tagged.pos.slice();updateHunt(.1)}
   for(const e of world.filter(q=>q.huntRole?.startsWith('guard')))hurt(e,1e5);
   for(let i=0;i<300&&p.mission.hunt.phase==='screen';i++)updateHunt(.1);
   const ashby=huntShip('ashby');disruptNpcCruise(ashby);flyAshby(ashby,.1);hurt(ashby,1e5);
  }else if(stage.kind==='kill'){objective.shield=0;hurt(objective,100000)}
  else if(stage.kind==='crossing'){
   flight.pos=V.add(objective.pos,[0,0,-99]);flight.vel=[0,0,0];interact(objective);
   // A lateral arrival is in range but still needs real steering to clear
   // the rim. Fast-forward radio and transit only after the ship lines up.
   for(let i=0;i<1500&&step()?.kind==='crossing';i++){
    if(!transit&&flight.auto===objective.id){updateFlight(.05);continue}
    if(transit)updateTransit(.1);updateRadio(.1);updateAshbyGate(.1);
    if(outboundAshby()?.outbound.leg<2&&!transit)break;
   }
  }
  else if(stage.kind==='custody'){
   if(homeboundState()&&custodyState().phase==='inbound'){
    for(let i=0;i<360&&!homeboundState().spoken.includes('why');i++){updateRadio(1);updateCustodyEscort(1)}
   }
   if(surveyedCustody()){
    const ride=index=>{
     const entry=custodyLane(index,0),axis=V.unit(V.sub(getE(entry.mate).pos,entry.pos));
     flight.pos=V.sub(entry.pos,V.mul(axis,60));homeboundWing().pos=V.add(flight.pos,[45,0,0]);transitStart(entry);
     for(let i=0;i<1200&&(transit||index===0&&custodyState().phase!=='ambush');i++)updateFlight(.1);
    };
    ride(0);for(const q of world.filter(e=>e.custodyRole&&!e.custodyAlly))hurt(q,1e5);
    for(let i=0;i<100&&custodyState().phase==='ambush';i++)updateFlight(1);
    ride(1);
    for(let i=0;i<280&&step()?.kind==='custody';i++){updateRadio(1);updateCustodyEscort(1)}
   }else{
    flight.pos=V.add(custodyFort().pos,[0,160,0]);
   for(let i=0;i<20&&step().kind==='custody';i++)updateCustodyEscort(1);
   for(const foe of world.filter(e=>e.custodyRole&&!e.custodyAlly))hurt(foe,1e5);
   for(let i=0;i<32;i++)updateCustodyEscort(1);
   flight.pos=V.add(receivingShip().pos,[0,240,0]);
   for(let i=0;i<70&&step().kind==='custody';i++)updateCustodyEscort(1);
   }
  }
  else if(stage.kind==='witness'){
   flight.pos=V.add(witnessShip('lighter').pos,[-65,26,0]);
   for(let i=0;i<1200&&step()?.kind==='witness';i++)updateLocalWorld(.1);
  }
  else if(stage.bondedManifest){
   flight.pos=watchAxes().post;updateCustoms(26);updateCustoms(24);
   for(const spec of watchConvoy()){const contact=watchShip(spec.role);moveWatchCivilian(contact,65);flight.pos=contact.pos.slice();scanShip(contact)}
   updateCustoms(8);updateCustoms(8);const survey=watchShip('survey');survey.shield=0;
   hitSurveyDrive(survey,surveyDriveHull,V.basis(survey.yaw,survey.pitch)[2],false,true);
   for(let i=0;i<65;i++)updateCustoms(1);
   flight.pos=V.add(watchPort().pos,[0,100,100]);updateCustoms(.1);
   for(let i=0;i<70&&step().bondedManifest;i++){
    for(const enemy of world.filter(q=>q.watchRaider&&!q.dead))hurt(enemy,1e5);
    updateCustoms(1);
   }
  }
  else if(objective?.claimWreck||objective?.exchangeRelay){
   // Read from the approach side, clear of the housing and both beams.
   const site=p.mission.sealSite||p.mission.exchange;
   flight.pos=mountToWorld([0,0,-110],site.origin,V.basis(site.yaw,site.pitch),1);
   flight.vel=[0,0,0];flight.throttle=0;
   interact(objective);
  }
  else if(objective?.acousticSample||objective?.bidCase||objective?.claimCase||objective?.wardCase||objective?.bearerSeal||objective?.condenser){
   if(!inTractorRange(objective))flight.pos=V.add(objective.pos,[0,0,-78]);
   focusId=objective.id;keyFlight('KeyB',{shiftKey:true});
   if(!objective.tractor)throw Error('The mission cargo failed to attach');
   for(let i=0;i<48&&!objective.dead;i++)updateFlight(.05);
   if(!objective.dead)throw Error('The mission cargo never arrived');
  }
  else if(stage.livePod){
   flight.pos=V.add(objective.pos,[0,30,0]);focusId=objective.id;keyFlight('KeyB',{shiftKey:true});
   if(!objective.tractor)throw Error('Ashby’s pod failed to attach');
   for(let i=0;i<40&&step()===stage;i++)updateFlight(.05);
  }
  else if(stage.kind==='scan'||stage.kind==='salvage'){flight.pos=objective.pos.slice();interact(objective)}
  else if(stage.kind==='dock'){if(stage.refugeRoom==='lantern'&&p.mission.outlaw?.ice){
   const guide=world.find(e=>e.lanternGuide==='kade');guide.pos=V.add(objective.pos,[0,0,2200]);flight.pos=V.add(objective.pos,[0,0,1900]);
   for(let i=0;i<90&&!p.mission.outlaw.ice.berthOpen;i++){updateRadio(1);updateLanternClearance(1)}
  }flight.pos=objective.landingRing?navigationPoint(objective):V.add(objective.pos,[0,0,fieldRange(objective)-1]);interact(objective);for(let tick=0;tick<120*20&&mode==='flight'&&flight.dockingWait;tick++)updateFlight(1/120);if(mode==='approach')finishApproach()}
  else if(stage.bellFlight){
   // Even an instant victory leaves the convoy on the radio for just
   // over 100 seconds through Quill’s final drive confirmation.
   for(let i=0;i<130&&step()===stage;i++){
    const s=bellState(),goal=bellObjective();updateRadio(1);
    if(goal?.oreFrame!==undefined){flight.pos=V.add(goal.pos,V.mul(goal.gateAxis,10));updateBell(1,V.sub(goal.pos,V.mul(goal.gateAxis,10)));continue}
    if(goal?.kind==='lane'){exitBellLane(goal);continue}
    if(bellCrossing(goal)){
     flight.pos=V.add(goal.pos,[0,45,0]);
     bellShip('quill').pos=V.add(flight.pos,[65,0,0]);
     if(!flight.gateQueued)interact(goal);
     if(!transit)updateBell(1);
     while(transit)updateTransit(.2);continue
    }
    if(goal)flight.pos=V.add(goal.pos,[0,70,0]);
    const transport=bellShip('quill');if(transport)transport.pos=V.add(flight.pos,[65,0,0]);
    if(['ambush','screen','battle'].includes(s.phase))for(const foe of bellFoes()){moveBell(foe,0);if(sensorVisible(foe))hurt(foe,1e5)}
    updateBell(1);
   }
   if(step()===stage)throw Error('Mine stalled '+stage.bellFlight+' / '+bellState().phase);
  }
  else if(stage.kind==='wagerRace'){
   flight.pos=wagerGrid();
   for(let tick=0;tick<150&&wagerState().phase==='grid';tick++){updateRadio(1);updateWagerRace(1)}
   updateWagerRace(34);if(page==='wagerStart')acceptWagerStart();
   for(let i=0;i<wagerGateCount;i++){
    const gate=wagerGate(i);wagerState().previous=V.sub(gate.pos,V.mul(gate.gateAxis,3));
    flight.pos=V.add(gate.pos,V.mul(gate.gateAxis,3));updateWagerRace(.04);
   }
   if(wagerState().payout){
    for(let tick=0;tick<180&&!wagerState().payout.clear;tick++){updateRadio(.5);updateWagerRace(.5)}
    dockAt(laneRoutePort('Battleship Wager'));
   }else updateWagerRace(14);
  }
  else if(stage.kind==='race'){flight.pos=objective.pos.slice();flight.vel=[0,0,0];flight.throttle=0;updateFlight(.01)}
  else if(stage.convoy&&(stage.kind==='escort'||stage.kind==='escape')){
    for(const foe of world.filter(e=>e.pursuer!==undefined&&!e.dead))hurt(foe,1e5);
    flight.pos=V.add(objective.pos,[0,30,-35]);maneuver('formation',objective);
    for(let tick=0;tick<6000&&p.mission?.step===before;tick++)updateFlight(1/60);
   }
  else if(stage.sphere){
   for(let i=0;i<800&&step()===stage;i++){
    const s=expeditionState();if(s.outerFlight)for(const e of expeditionShips())moveOuterActor(e,s,1);
    const goal=sphereObjective(),from=flight.pos.slice();if(!goal){updateSphereFlight(1);updateRadio(1);continue}flight.pos=goal.spherePart==='outerSphereGenerator'?V.add(goal.pos,[0,240,0]):goal.spherePart==='sphereGenerator'?V.add(goal.pos,[0,0,-210]):goal.pos.slice();
    if(expeditionState().phase==='cross')sweepSphereFlight(from);
    if(goal.spherePart&&goal.expeditionFoe)hurt(goal,1e5);
    updateSphereFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Sphere stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.evac){
   for(let i=0;i<700&&step()===stage;i++){
    const s=expeditionState();if(s.ridgeFlight)for(const q of expeditionShips())moveRidgeShip(q,s,.5);if(s.gateSortie)for(const q of expeditionShips())moveSortieShip(q,s,.5);const goal=evacuationObjective();if(!goal)throw Error('Missing evacuation objective '+s.phase);
    flight.pos=goal.pos.slice();if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(goal===evacBerth()){dockAt(goal);continue}
    if(goal.expeditionFoe&&s.phase!=='reinforcement')hurt(goal,1e5);
    const lighter=expeditionShip('lighter');if(lighter)moveEvacuationShip(lighter,1);
    updateEvacuationFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Evacuation stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.lair){
   for(let i=0;i<320&&step()===stage;i++){
    const s=lairState(),goal=lairObjective();
    if(s.colonyRescue)for(const e of colonyFoes())moveColonyRescue(e,s,.5);
    if(!goal&&p.mission.lairChart>=2&&s.leg==='cellRaid'&&(s.phase==='start'||s.phase==='approach'&&s.plasmaWatch.contactAt!=null)){
     updateLairFlight(1);updateRadio(1);continue;
    }
    if(!goal)throw Error('Lost lair objective '+s.leg+'/'+s.phase);
    flight.pos=goal.pos.slice();
    if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(goal===cellBerth()){dockAt(goal);continue}
    if(s.colonyRescue&&goal.expeditionFoe&&isHostile(goal))hurt(goal,1e5);
    if(s.colonyRescue&&s.phase==='homeward')flight.pos=laneRoutePort('Toledo').landingRing.slice();
    if(goal.lairCell){interact(goal);updateSalvageTractor(1.1);continue}
    if(s.phase==='feeds')for(const e of lairFoes('feed').slice())hurt(e,1e5);
    if(s.phase==='relief')for(const e of expeditionHostiles().slice())hurt(e,1e5);
    updateLairFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Lair stalled '+expeditionLeg()+'/'+lairState().phase);
  }
  else if(stage.president){
   const flightLimit=['rescueFence','rescueEscape'].includes(stage.expedition)?600:320;
   for(let i=0;i<flightLimit&&step()?.expedition===stage.expedition;i++){
    const s=expeditionState();
    // A defense order clears the navigation marker. Fly cover alongside
    // Greyfin until the president's return gate is cleared over the radio.
    const goal=rescueObjective()||(s.prisonEscape&&expeditionShip('strider'));
    if(!goal&&(s.prisonEscape&&p.striderFell||s.prisonReturn)){updateRescueFlight(1);updateRadio(1);continue}
    if(!goal&&s.vigilDeparture&&s.phase==='start'){updateRescueFlight(1);updateRadio(1);continue}
    if(!goal)throw Error('No rescue objective '+s.leg+'/'+s.phase);
    flight.pos=goal.pos.slice();if(!s.prisonArrival&&!s.prisonEscape)for(const role of ['kade','ward'])expeditionShip(role).pos=flight.pos.slice();
    if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(goal===rescueBerth()&&(!(s.prisonArrival||s.prisonReturn)||s.phase==='berth')){dockAt(goal);continue}
    if(['scramble','ambush','prototypes','codes','blockade'].includes(s.phase))for(const q of expeditionHostiles().slice())if(!q.capital)hurt(q,1e5);
    if(s.phase==='codes'){flight.pos=rescueGateOffset([120,75,80]);expeditionShip('kade').pos=flight.pos.slice()}
    if(s.phase==='arrival'&&!s.prisonArrival)expeditionShip('kade').pos=prisonPosition().slice();
    if(s.phase==='blockade')for(const boat of expeditionShips().filter(e=>e.rescueBoat!==undefined)){boat.pos=rescueGateOffset([0,0,0]);moveRescueShip(boat,1)}
    if(s.prisonArrival||s.prisonEscape)for(const e of expeditionShips())moveRescueShip(e,1);
    if((s.phase==='fence'||s.vigilArray?.gateWatch)&&s.vigilArray&&chartedFrostline())for(const e of expeditionShips())if(e.rescueCapital||e.arrayEscort)moveRescueShip(e,1);
    updateRescueFlight(1);updateRadio(1);
   }
   if(step()?.expedition===stage.expedition)throw Error('Rescue stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.kessel){
   for(let i=0;i<600&&step()===stage;i++){
    const s=expeditionState(),goal=kesselObjective();if(!goal)throw Error('Missing extraction objective '+s.leg+'/'+s.phase);
    // Marta calls for landing when both pilots reach the ring. Moving to
    // the planet's centre leaves both ships 52 km from the approach.
    flight.pos=s.forgeConvoy&&s.phase==='approach'?berthFrame(goal).mouth.slice():goal.pos.slice();
    if(s.forgeSortie||s.tidalFlight){
     // The orders advance when the actual pilots reach their lights and docking slots.
     for(let quarter=0;quarter<4;quarter++)for(const escort of expeditionShips().filter(e=>!e.expeditionFoe))moveKesselShip(escort,.25);
    }else for(const role of ['marta','hasumi','otto']){const escort=expeditionShip(role);if(escort)escort.pos=flight.pos.slice()}
    if(s.veilDeparture){const scout=expeditionShip('serpent0');if(scout)moveKesselShip(scout,1)}
    if(kesselLane()){exitExpeditionLane(kesselLane());continue}
    if(expeditionCrossing(goal)){
     interact(goal);if(transit){while(transit)updateTransit(.2);continue}
    }
    if(goal===kesselBerth()&&(!s.tidalFlight||s.tidalFlight.landed)){dockAt(goal);continue}
    if(['screen','attack','reinforce'].includes(s.phase))for(const foe of expeditionHostiles().slice())if(!foe.kesselCapital)hurt(foe,1e5);
    updateKesselFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Extraction stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.arch){
   for(let i=0;i<300&&step()===stage;i++){
    const s=expeditionState(),goal=archObjective();if(!goal)throw Error('Missing Arch objective '+s.phase);flight.pos=goal.pos.slice();
    if(s.archDeparture){
     const hole=archPortal();if(s.archDeparture.marked){flight.pos=V.add(hole.pos,[0,100,0]);expeditionShip('onda').pos=V.add(hole.pos,[100,0,0])}
     if(archDepartureReady()){interact(hole);while(transit)updateTransit(.2);continue}
     updateArchFlight(1);updateRadio(1);continue;
    }
    if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(goal===archBerth()){dockAt(goal);continue}
    if(s.cedarEscort&&['regroup','open'].includes(s.phase))for(const e of expeditionShips().filter(e=>e.cedarPilot))e.pos=V.add(archPortal().pos,[20,10,50]);
    if(s.silverFlight?.battle&&s.phase==='ridge')moveArchShip(expeditionShip('onda'),1);
    if(s.phase==='patrol')for(const fighter of archActors('advance'))hurt(fighter,1e5);
    if(['siege','contact','rescue'].includes(s.phase))for(const e of expeditionHostiles().slice())if(s.phase!=='siege'||e.archFeed!==undefined)hurt(e,1e5);
    updateArchFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Arch stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.yard){
   for(let i=0;i<900&&step()===stage;i++){
    const s=expeditionState(),goal=yardObjective();if(!goal)throw Error('Missing yard objective '+s.leg+'/'+s.phase);
    flight.pos=V.add(goal.pos,[0,65,0]);
    if(s.serpentFlight){
     const r=s.serpentFlight,onda=yardShip('onda'),hole=yardPortal(),entry=yardLane();
     if(entry){boardExpeditionLane(entry);exitExpeditionLane(entry);for(const e of expeditionShips())delete e.pendingLane}
     if(r.coupled&&!r.ondaOut)onda.pos=gridRing([serpentGateLine,7]).pos.slice();
     if(r.diverted&&!r.met)onda.pos=V.add(hole.pos,[0,0,8999]);
     if(r.holeMarked){flight.pos=hole.pos.slice();for(const e of expeditionShips())e.pos=V.add(hole.pos,[0,100,0])}
     if(serpentWingAtHole()){interact(hole);while(transit)updateTransit(.2);continue}
     updateYardFlight(1);updateRadio(1);continue;
    }
    if(s.spireArrival){
     const r=s.spireArrival;
     if(r.inbound)flight.pos=V.add(yardPort().pos,[0,0,1540]);
     if(r.permit&&r.heard.includes('spireLand')){dockAt(yardPort());continue}
     updateYardFlight(1);updateRadio(1);continue;
    }
    if(s.heronEscort){
     const r=s.heronEscort,heron=yardShip('heron'),hole=yardPortal();
     if(!r.siding)heron.pos=heronSidingExit.slice();
     else if(!r.contacts)yardShip('onda').pos=V.add(hole.pos,[0,0,17999]);
     else if(s.phase==='intercept')for(const e of expeditionHostiles())hurt(e,1e5);
     else if(r.fought)for(const e of expeditionShips())e.pos=V.add(hole.pos,[0,90,0]);
     if(s.phase==='open'){flight.pos=hole.pos.slice();interact(hole);while(transit)updateTransit(.2);continue}
     updateYardFlight(1);updateRadio(1);continue;
    }
    if(s.heartwaterFlight){
     const r=s.heartwaterFlight,heron=yardShip('heron');
     if(r.marked)yardShip('onda').pos=V.add(heron.pos,[0,90,-1700]);
     if(goal.yardWatch)signalYardWatch(goal);
     if(r.weapons){
      const guards=expeditionHostiles().filter(q=>q.yardScreen);
      if(guards.length>2)hurt(guards[0],1e5);
      const gun=expeditionHostiles().find(q=>q.yardBattery);if(gun)hurt(gun,1e5);
     }
     moveYardShip(heron,1);updateYardFlight(1);updateRadio(1);continue;
    }
    if(yardLane()){exitExpeditionLane(yardLane());continue}
    if(goal.yardWatch){focusId=goal.id;scanTarget();continue}
    if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(['board','assault','intercept'].includes(s.phase))for(const e of expeditionHostiles())hurt(e,1e5);
    const heron=yardShip('heron');if(heron)moveYardShip(heron,1);
    updateYardFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Yard stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.krell){
   // Each simulated relay advances the transports too. Cedar control waits
   // for Sunday Best's actual exit and the following pump-watch exchange.
   for(let i=0;i<(stage.expedition==='fleetRun'?750:stage.expedition==='iceRun'?480:180)&&step()===stage;i++){
    const s=expeditionState(),goal=krellObjective();if(!goal)throw Error('No objective in '+s.leg+'/'+s.phase);
    if(s.fieldDeparture){
     flight.pos=V.add(goal.pos,[0,50,0]);
     if(s.phase==='fleet'&&s.fieldDeparture.battle)for(const foe of expeditionHostiles().slice())hurt(foe,1e5);
     for(const craft of expeditionShips().filter(e=>!e.expeditionFoe))moveKrellShip(craft,1);
     if(s.phase==='open'&&s.fieldDeparture.jumpCleared){
      for(const role of ['quill','senet'])expeditionShip(role).pos=V.add(flight.pos,[0,50,0]);
      interact(goal);while(transit)updateTransit(.2);continue;
     }
     updateKrellFlight(1);updateRadio(1);continue;
    }
    if(s.hollowFlight||s.verdantApproach){
     const port=krellPort(),quill=expeditionShip('quill'),arrival=s.hollowFlight||s.verdantApproach;
     if(arrival.marked)flight.pos=berthFrame(port).exit.slice();
     if(arrival.landing&&quill){if(!quill.npcPort)quill.pos=berthFrame(port).exit.slice();moveKrellShip(quill,1)}
     updateKrellFlight(1);updateRadio(1);continue;
    }
    if(s.azureFlight){
     const r=s.azureFlight,wing=expeditionShip('kade');
     if(r.course&&!r.outer)wing.pos=V.add(expeditionPortal('hole','Tau-23').pos,[0,0,15001]);
     else if(r.outer&&!r.tides)flight.pos=vesperFix.slice();
     else if(r.tides&&s.route<2){const entry=azureEntry(s);boardExpeditionLane(entry);exitKrellLane(entry)}
     else if(r.tides)flight.pos=azureRing.slice();
     updateKrellFlight(1);updateRadio(1);continue;
    }
    if(krellLane()){
     const ring=krellLane();
     if(s.cedarFlight){
      boardExpeditionLane(ring);flight.pos=getE(ring.mate).pos.slice();
      for(const e of expeditionShips().filter(e=>e.pendingLane)){delete e.pendingLane;e.pos=V.add(flight.pos,[0,45,0])}
     }
     exitKrellLane(ring);continue;
    }
    if(s.examinerFlight&&['start','challenge'].includes(s.phase))for(const craft of expeditionShips())moveKrellShip(craft,1);
    flight.pos=V.add(goal.pos,[0,70,0]);
    for(const role of ['quill','senet']){
     const ship=expeditionShip(role);if(ship)ship.pos=s.phase==='rearguard'?s.exitFix.slice():V.add(flight.pos,[75,0,0]);
    }
    if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(['agents','pit','blockade','fleet','rearguard','patrol'].includes(s.phase)){
     const foes=expeditionHostiles().filter(e=>s.phase!=='rearguard'||e.expeditionRole.startsWith('rearGun'));
     if(foes.length>(s.phase==='agents'?1:s.phase==='pit'?2:0))hurt(foes[0],1e5);
     if(s.withdraw)for(const foe of expeditionHostiles())moveKrellShip(foe,1);
    }
    updateKrellFlight(1);updateRadio(1);
   }
   if(step()===stage)throw Error('Krell stalled '+expeditionLeg()+'/'+expeditionState().phase);
  }
  else if(stage.expedition){
   // The Cambridge return includes the full radio exchange plus a 45 km escort to the hole.
   const flightSeconds=stage.expedition==='defectors'?600:260;
   for(let i=0;i<flightSeconds&&step()===stage;i++){
    const s=expeditionState(),goal=expeditionObjective();updateRadio(1);
    if(expeditionEntrance()){const entry=expeditionEntrance();boardExpeditionLane(entry);exitExpeditionLane(entry);continue}
    if(goal)flight.pos=V.add(contactFix(goal),[0,75,0]);
    if(expeditionShip('senet'))expeditionShip('senet').pos=V.add(flight.pos,[70,0,0]);
    if(expeditionCrossing(goal)){interact(goal);while(transit)updateTransit(.2);continue}
    if(['fight','battle'].includes(s.phase)||s.leg==='breakout')for(const e of expeditionHostiles())hurt(e,1e5);
    // Voll's torpedoes open the Margravine. Her crew leaves once Rook has broken her guns.
    if(s.phase==='attack'&&s.margravineRun?.breachedAt!=null)hurt(expeditionShip('flag'),1e5);
    if(['guide','intercept','attack'].includes(s.phase))for(const q of expeditionShips().filter(e=>e.expeditionRole.startsWith('defector')))moveExpedition(q,1);
    updateExpedition(1);
   }
   if(step()===stage)throw Error('Expedition stalled '+JSON.stringify(expeditionState()));
  }
  else if(stage.wayfarer){
   for(let i=0;i<430&&step()===stage;i++){
    const s=outlawState();
    if(s.raid){
     if(s.engaged)for(const e of raidFoes())hurt(e,1e5);
     if(s.open){const gate=outlawObjective();flight.pos=navigationPoint(gate);interact(gate);while(transit)updateTransit(.1)}
     else for(let t=0;t<10&&step()===stage;t++)updateFlight(.1);
     continue;
    }
    if(s.ice){
     const u=s.ice,kade=outlawShip('kade'),gate=laneRoutePort('gate:New York');
     if(!u.muster)flight.pos=kade.pos.slice();
     else if(!u.sent)flight.pos=V.add(gate.pos,[1050,0,0]);
     else if(!u.hail)flight.pos=outlawShip('wing0').pos.slice();
     else if(u.joined)for(const foe of outlawGroup().filter(e=>e.outlawFoe))hurt(foe,1e5);
     if(u.hail){kade.pos=V.add(flight.pos,[50,0,-100]);outlawShip('cutter0').pos=V.add(flight.pos,[360,0,0])}
     updateRadio(1);updateOutlaw(1);continue;
    }
    if(s.collector){
     const kade=outlawShip('kade'),gate=outlawObjective();
     if(s.collector.leadEscape&&s.open&&!s.collector.cleared){if(flight.auto!==gate.id)maneuver('goto',gate)}
     else if(kade&&!flight.auto&&!s.collector.cleared)maneuver('formation',kade);
     for(let t=0;t<10&&step()===stage;t++)updateFlight(.1);
     if(s.collector.cleared){const gate=outlawObjective();flight.pos=navigationPoint(gate);interact(gate);while(transit)updateTransit(.2)}
     continue;
    }
    updateRadio(1);
    if(s.leg==='hunters'&&!s.engaged)flight.pos=outlawFix();
    if(s.engaged&&s.cue>=3)for(const e of outlawGroup().filter(q=>q.outlawFoe))hurt(e,1e5);
    updateOutlaw(1);
    if(s.open){const gate=outlawObjective();flight.pos=V.add(gate.pos,[0,40,0]);interact(gate);while(transit)updateTransit(.2)}
   }
  }
  else if(stage.escapeFlight){
   for(let i=0;i<560&&step()===stage;i++){
    const s=escapeState();
    if(s.academyRun){
     if(['academy','relay'].includes(s.phase)&&!transit){
      const ring=escapeObjective();flight.pos=ring.pos.slice();if(!laneOffline(ring))transitStart(ring);
     }else if(s.phase==='dust')flight.pos=V.add(laneRoutePort('Beckford Research Station').pos,[0,300,0]);
     for(let t=0;t<10&&step()===stage;t++)updateFlight(.1);
     continue;
    }
    updateRadio(1);
    if(p.hearthSurvey)for(const e of escapeShips())if(!e.cordonWing)moveEscapeShip(e,1);
    updateEscapeFlight(1);const phase=escapeState().phase;
    if(phase==='rescue'&&escapeShip('flag'))hurt(escapeShip('flag'),1e6);
    if(!escapeState().academyRun&&['academy','relay'].includes(phase))exitEscapeLane(escapeObjective());
    if(phase==='dust')flight.pos=V.add(laneRoutePort('Beckford Research Station').pos,[0,300,0]);
   }
  }
  else if(stage.stationDefense){
   flight.pos=V.add(defenseStation().pos,[180,0,0]);
   for(let i=0;i<200&&step()===stage;i++){
    for(const e of defenseHostiles())hurt(e,1e5);
    updateDefense(1);
   }
  }
  else if(stage.kind==='returnPatrol'){
   flight.pos=returnPorts().fix;
   for(let i=0;i<260&&step()===stage;i++){
    if(sunwardFlight().shortcut&&sunwardFlight().phase==='report'){
     const moon=returnPorts().moon;flight.pos=V.add(moon.pos,[0,sunwardFlight().inner?4800:7900,0]);returnShip('kade').pos=flight.pos.slice();
    }
    if(sunwardFlight().phase==='combat')for(const e of returnFighters())hurt(e,1e5);
    updateRadio(1);updateSunwardFlight(1);
   }
  }else if(stage.kind==='cruiserRun'){
   for(let i=0;i<450&&step()===stage;i++){
    const lead=returnShip('cruiser0');flight.pos=V.add(lead.pos,[0,80,0]);
    for(const e of world.filter(q=>q.returnRole&&!q.dead))moveReturnActor(e,1);updateSunwardFlight(1);
   }
  }
  else if(stage.barrera){
   const entry=borderEntry();flight.pos=V.sub(entry.pos,[0,0,50]);transitStart(entry);updatePlayerLane(transit.duration);
   for(let i=0;i<90&&passageState().phase==='clearance';i++){updateRadio(1);updatePassage(1)}
   if(passageState().phase!=='meet')throw Error('Missing border-control clearance');
   for(let i=0;i<1500&&step()?.barrera;i++){
    const lead=passageShip('lead');flight.pos=V.add(lead.pos,[0,24,0]);
    for(const foe of world.filter(e=>e.passageFoe&&!e.dead))hurt(foe,1e5);
    for(const e of world.filter(e=>e.passageRole&&!e.dead))movePassageShip(e,.4);
    updateRadio(.4);updatePassage(.4);
   }
   if(step()?.barrera)throw Error('Convoy stalled '+passageState().phase);
  }
  else if(stage.kind==='escort'){for(const e of [...world])if(e.kind==='enemy'&&e.mission){e.shield=0;hurt(e,100000)}for(let tick=0;tick<1500&&p.mission?.step===before;tick++){flight.pos=objective.pos.slice();flight.vel=[0,0,0];flight.throttle=0;updateFlight(.1)}}
  else throw Error('Unhandled stage '+stage.kind);
  if(!p.mission||p.mission.step!==before)completedSteps++;
 }
 if(p.chapter!==chapter+1)throw Error('Wrong chapter increment '+chapter);
}
`);assert.equal(run('p.chapter'),13);assert.equal(run('p.mission'),null);assert.equal(run('completedSteps'),run('allStory().reduce((n,c)=>n+c.steps.length,0)'));assert.ok(run('p.credits>=expectedRewards'));});
