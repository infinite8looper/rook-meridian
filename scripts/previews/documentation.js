// These pilots run inside the browser capture tab. All drawing and HUD updates
// belong to the shipped game. No screenshot pixels are inputs to these recipes.
function documentationPreview(scene,pointShip){
 if(scene.wreckFittingSight){
  p=newPilot('free');p.port=null;spawnLocal();enterFlight();
  const wreck=world.find(e=>e.name===sableWatchWreckNames[1]),axes=V.basis(wreck.yaw,wreck.pitch,wreck.roll);
  flight.pos=mountToWorld([7,19,9],wreck.pos,axes,1);
  pointShip(V.unit(V.sub(wreck.pos,flight.pos)));flight.cam=null;flight.view='cockpit';
  updateEnvironment(0);updateDiscoveries();focusId=wreck.id;updateHUD();setConsolePage('Target');
  const next=ui.querySelector('.console-target [data-action="flightcmd:nextfitting"]');
  if(!next)throw Error('Missing live target fitting selector');
  next.click();next.click();updateFlightConsole();
  if(targetFittingLabel()!=='Gun 2'||wreck.scanReport||graveState(wreck)?.open)
   throw Error('The sealed second ship did not resolve its second external gun');
  return ()=>{updateHUD();renderFlightFrame(0);updateFlightConsole()};
 }
 if(scene.slatePass){
  p=newPilot('classic');Object.assign(p,{chapter:7,rank:14,metHasumi:true,system:'New Tokyo',port:'Shinagawa Station'});
  spawnLocal(true);stationPage('concourse');
  const press=action=>{
   const button=ui.querySelector('[data-action="'+action+'"]');
   if(!button)throw Error('Missing Slate Landing control '+action);button.click();
  };
  press('dock:yard');
  for(const cue of ['bowl','brass','law','glove','name']){
   if(yardLines('offer')[p.yardBookmark||0]!==cue)throw Error('Missed Slate Landing cue '+cue);
   press('yard:next');
  }
  if(storyBackdrop!=='slate-night-pass'||p.yardPassBack)throw Error('Expected the clock stamp');
  return ()=>viewerFrame(0);
 }
 if(scene.quietHollowBar){
  p=newPilot('free');p.port='Freeport 9';p.system='Omicron Theta';p.hullRegistry=4829;
  p.credits=150000;p.rep.Zoners=-10;p.rep.Corsairs=0;p.rep[quietGuild]=40;
  spawnLocal(true);stationPage('concourse');
  const stationAction=action=>{
   const control=[...ui.querySelectorAll('button[data-action]')].find(node=>node.dataset.action===action&&!node.disabled);
   if(!control)throw Error('Missing Quiet Hollow control '+action);
   control.click();
  };
  stationAction('dock:bar');
  const checkRoom=()=>{
   const residents=quietOccupants();
   if(residents.length!==4||new Set(residents.map(r=>r.seat)).size!==4||ui.querySelectorAll('button.quiet-seat').length!==4)throw Error('Quiet Hollow did not populate its four physical positions');
   for(const seat of residents){
    const patron=quietResidentById.get(seat.id);
    if(!ui.querySelector('.quiet-plan [data-action="talkresident:'+seat.id+'"]')||!quietBarSeats[seat.seat]||!patron)throw Error('Missing named bar position '+seat.id);
   }
  };
  checkRoom();
  if(scene.quietHollowBar==='coordinates'){
   // Search real room entries. An authored paid offer is never installed by the capture.
   let seller;
   for(let i=0;i<100&&!seller;i++){
    seller=quietOccupants().find(r=>r.offer?.kind==='knowledge');
    if(!seller){stationAction('dock:concourse');stationAction('dock:bar')}
   }
   if(!seller)throw Error('Quiet Hollow never produced a paid passage lead');
   stationAction('talkresident:'+seller.id);checkRoom();
   const offer=ui.querySelector('.quiet-offer'),submit=offer?.querySelector('[data-action="residentaccept:'+seller.id+'"]');
   if(!offer?.textContent.includes('Hollow Crown')||!submit||submit.disabled||seller.offer.price!==50000)throw Error('Paid passage quote does not match the live seller');
  }
  return ()=>{};
 }
 if(scene.terminal){
  p=newPilot('classic');p.port=scene.port;spawnLocal();stationPage('bar');
  ui.querySelector('[data-action="dock:dispatch"]').click();
  const rows=ui.querySelectorAll('.posting-row');
  if(rows.length<2)throw Error('The Hearth terminal did not post a choice of assignments');
  rows[1].click();
  const picked=terminalJobs()[1],detail=ui.querySelector('.posting-detail');
  const issuer=detail?.querySelector('[data-posting-issuer]'),pay=detail?.querySelector('[data-posting-pay]');
  if(!issuer||DisplayNames.text(issuer.textContent)!==DisplayNames.text(picked.employer)||pay?.textContent!==num(picked.reward)+' cr'||!detail.querySelector('[data-action="takeposting:1"]'))throw Error('Terminal failed to display the selected posting');
  ui.querySelector('.terminal-register').scrollIntoView({block:'start'});
  return ()=>{};
 }
 if(scene.factionLog){
  p=newPilot('classic');spawnLocal();enterFlight();updateEnvironment(0);updateDiscoveries();openPage('log');
  const rows=ui.querySelectorAll('.faction-row');
  if(rows.length<2||!rows[0].querySelector('.standing-meter'))throw Error('Pilot log missed the factions on the launch scanner');
  rows[0].querySelector('summary').click();
  ui.querySelector('.faction-register').scrollIntoView({block:'start'});return ()=>{};
 }
 if(scene.broker||scene.hearthResidents||scene.foundryResidents||scene.regionalResident){
  p=newPilot('free');p.port=scene.port||(scene.foundryResidents?'Pittsburgh':'Manhattan');p.hullRegistry=scene.regionalResident?807:4829;p.credits=150000;
  if(scene.regionalResident==='shipyard'){p.rep['Universal Shipping']=60;p.rep['Bounty Hunters Guild']=60}
  if(scene.regionalResident==='border'){p.hullRegistry=806;p.rep.Junkers=p.rep['Liberty Rogues']=60}
  if(scene.regionalResident==='directory'){p.hullRegistry=919;p.rep['Universal Shipping']=60;p.rep['Bounty Hunters Guild']=60}
  if(['wreck','patrol'].includes(scene.regionalResident))p.rep['Bounty Hunters Guild']=60;
  if(scene.hearthResidents==='knowledge')for(const actor of hearthResidents)p.rep[actor.faction]=40;
  spawnLocal();stationPage('concourse');
  const click=action=>{
   const b=[...ui.querySelectorAll('button[data-action]')].find(b=>b.dataset.action===action&&!b.disabled);
   if(!b)throw Error('Missing bar control '+p.port+'/'+action);
   b.click();
  };
  click('dock:bar');
  if((scene.hearthResidents||scene.foundryResidents||scene.regionalResident)!=='room'){
   const kind=scene.broker?'bribe':scene.foundryResidents?'mission':'knowledge';let seller;
   for(let i=0;i<100&&!seller;i++){
    seller=quietOccupants().find(q=>q.offer?.kind===kind&&(!scene.residentOffer||q.offer.id===scene.residentOffer)&&quietCanTalk(residentRoom().byId.get(q.id))&&(!scene.foundryResidents||q.id.includes('_deepspace_'))&&(scene.regionalResident!=='wreck'||q.offer.id===253647)&&(scene.regionalResident!=='patrol'||q.offer.id===253670));
    if(!seller){click('dock:concourse');click('dock:bar')}
   }
   if(!seller)throw Error('No eligible '+p.port+' resident generated '+kind);
   click('talkresident:'+seller.id);
   const panel=ui.querySelector('.quiet-offer'),accept=panel?.querySelector('[data-action="residentaccept:'+seller.id+'"]');
   if(!accept||accept.disabled||!panel.textContent.includes(num(kind==='mission'?seller.offer.job.reward:seller.offer.price)))throw Error(p.port+' resident offer is missing');
  }
  const count=scene.foundryResidents?3:scene.regionalResident?residentRoom().density:6;
  if(ui.querySelectorAll('button.quiet-seat').length!==count||new Set(quietOccupants().map(q=>q.seat)).size!==count)throw Error('Incomplete '+p.port+' bar population');
  return ()=>{};
 }
 if(scene.ironmereMiningPatrol){
  p=newPilot('free');p.system='Manchester';p.port=null;spawnLocal();enterFlight();
  const zone=ironmereMiningAssaultZones[0];
  let lead;
  for(let attempt=0;attempt<160&&!lead;attempt++){
   if(attempt){spawnLocal();enterFlight()}
   flight.pos=zone.center.slice();populateIronmereLaneArrival(flight.pos);
   lead=world.find(e=>e.ironmereAssault&&e.patrolFleet==='ironIndependent'&&!e.patrolPlace);
  }
  if(!lead)throw Error('No Stonecutters claim patrol at the moorings');
  const group=world.filter(e=>e.saffronPatrol===lead.saffronPatrol&&e.patrolGroup===lead.patrolGroup);
  if(group.length<3||group.length>4||group.slice(1).some(e=>e.pilotLevel!==4))throw Error('Incomplete cutter patrol');
  const axes=V.basis(lead.yaw,lead.pitch),aim=V.mix(lead.pos,group[1].pos,.45);
  flight.pos=mountToWorld([48,32,-86],aim,axes,1);flight.vel=[0,0,0];flight.speed=flight.throttle=0;
  flight.view='cockpit';focusId=lead.id;pointShip(V.unit(V.sub(aim,flight.pos)));
  updateIronmereIce(0);keyFlight('KeyO',{});showHUD();renderFlightFrame(0);
  if(lead.scanReport?.weapons.length!==3||lead.scanReport.shieldType!=='Positron'||lead.pilotLevel!==5)throw Error('Missing scanned D5 mining fit');
  return ()=>renderFlightFrame(0);
 }
 if(scene.newgateWatch||scene.ironmereCustody){
  p=newPilot('free');p.system='Manchester';p.port=null;spawnLocal();enterFlight();
  const prison=laneRoutePort('BPA Newgate');
  let group;
  for(let attempt=0;attempt<80&&!group;attempt++){
   if(attempt){spawnLocal();enterFlight()}
   if(scene.ironmereCustody){
    // Watch the actual cruise route beyond the prison's dense mine shell.
    flight.pos=ironmereConvoyZones[0].center.slice();updateSaffronPatrols(3);
   }else{
    flight.pos=newgateBerth(laneRoutePort('BPA Newgate'),flight).exit.slice();populateNewgateDeparture();
   }
   const leader=world.find(e=>!e.dead&&(scene.ironmereCustody?e.custodyCarrier:e.newgateDuty==='defend_leader_job'));
   if(leader)group=world.filter(e=>!e.dead&&e.saffronPatrol===leader.saffronPatrol&&e.patrolGroup===leader.patrolGroup);
  }
  if(scene.ironmereCustody){
   if(group?.length!==3||npcWeaponMounts(group[0]).length!==9||group[2].pilotLevel!==3)throw Error('Missing fitted custody convoy');
  }else if(!group||group.length<2||group[0].pilotLevel!==6||group[1].pilotLevel!==5)throw Error('Golden Harbor never deployed a defense wing');
  const lead=group[0],basis=V.basis(lead.yaw,lead.pitch);
  if(scene.ironmereCustody==='turrets'){
   const fittings=npcWeaponMounts(lead),shoulder=fittings.find(m=>m.key==='t4'),opposite=fittings.find(m=>m.key==='t5');
   if(!shoulder||!opposite)throw Error('Missing pair of custody carrier shoulder mounts');
   // Stage the result of two hits through the normal fitted-weapon damage path.
   lead.shield=0;
   for(const [mount,part] of [[opposite,1],[shoulder,.65]]){
    const pose=npcMountPose(lead,mount,fittings);
    hitNpcFitting(lead,mount,npcFittingStrength(mount)*part,pose.center,false);
   }
   // Let the impact flashes clear before photographing the surviving case and its empty partner seat.
   for(let tick=0;tick<48;tick++)updateFlight(1/48);
   const frame=V.basis(lead.yaw,lead.pitch||0,lead.roll||0);
   const aim=mountToWorld([1.8,-3.0,9.4],lead.pos,frame,1),at=mountToWorld([7.8,6.1,15.9],lead.pos,frame,1);
   if(!newgateLegClear(at,aim))throw Error('Obstructed view of custody carrier shoulder');
   flight.pos=at;flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.view='cockpit';focusId=lead.id;
   pointShip(V.unit(V.sub(aim,at)));
   const bearing=worldWeaponAxis([-.64,.35,.67],frame);
   for(let tick=0;tick<60;tick++)updateNpcEquipment(lead,bearing,1/30);
   scanShip(lead);lead.trackedGun=shoulder.key;flight.showSchematic=true;
   const shown=schematicMounts(lead).find(m=>m.key===shoulder.key);
   if(!shown||Math.abs(shown.integrity-35)>1||npcWeaponMounts(lead).length!==8||!lead.mountAim[shoulder.key]?.armoredSeat)throw Error('The scanned casualty or articulated shoulder fitting is missing');
   populateRiftMineCells();showHUD();return ()=>renderFlightFrame(0);
  }
  const aim=scene.ironmereCustody?V.add(V.mix(lead.pos,V.mix(group[1].pos,group[2].pos,.5),.68),[0,-27,0]):V.mix(lead.pos,group[1].pos,.45);
  const offsets=scene.ironmereCustody?[[68,113,151],[-68,113,151],[55,105,-155]]:[[48,30,-56],[-40,32,-54],[44,12,42],[-35,-16,60]];
  const at=offsets.map(offset=>mountToWorld(offset,aim,basis,1)).find(pos=>newgateLegClear(pos,aim)&&dist(pos,prison.pos)>260);
  if(!at)throw Error('No safe camera seat around the actual police wing');
  flight.pos=at;flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.view='cockpit';focusId=lead.id;
  pointShip(V.unit(V.sub(aim,at)));populateRiftMineCells();showHUD();renderFlightFrame(0);return ()=>renderFlightFrame(0);
 }
 if(scene.newgatePost){
  p=newPilot('free');p.system='Manchester';p.port=null;spawnLocal();enterFlight();
  const post=world.find(e=>e.newgatePost&&e.companyPlatform===2);
  if(!post)throw Error('Missing outer custody post');
  flight.pos=mountToWorld([-13,22,-52],post.pos,V.basis(post.yaw),1);flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.view='cockpit';
  focusId=post.id;pointShip(V.unit(V.sub(post.pos,flight.pos)));populateRiftMineCells();
  if([...flight.riftMines].some(m=>riftMineIntruder(flight,m.pos,riftMineTriggerRadius(m))))throw Error('Observer outside swept channel');
  showHUD();renderFlightFrame(0);return ()=>renderFlightFrame(0);
 }
 if(scene.newgateBerths){
  p=newPilot('free');p.system='Manchester';p.port=null;spawnLocal();enterFlight();
  const prison=laneRoutePort('BPA Newgate');if(!prison?.newgatePrison)throw Error('Missing surveyed prison');
  flight.pos=mountToWorld([-510,145,355],prison.pos,V.basis(prison.yaw),1);flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.view='cockpit';focusId=prison.id;
  pointShip(V.unit(V.sub(prison.pos,flight.pos)));populateRiftMineCells();showHUD();renderFlightFrame(0);return ()=>renderFlightFrame(0);
 }
 if(scene.newgateChannel){
  p=newPilot('free');p.system='Manchester';p.port=null;spawnLocal();enterFlight();
  flight.pos=V.add(newgatePass.pos,V.mul(newgateAxis,670));populateRiftMineCells();
  const edge=[...flight.riftMines].sort((a,b)=>dist(a.pos,flight.pos)-dist(b.pos,flight.pos))[0];
  if(!edge||dist(edge.pos,flight.pos)<175)throw Error('Missing clear custody channel');
  focusId=edge.id;flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.view='cockpit';pointShip(V.unit(V.sub(edge.pos,flight.pos)));
  showHUD();renderFlightFrame(0);return ()=>renderFlightFrame(0);
 }
 if(scene.ironmereField){
  p=newPilot('free');p.system='Manchester';p.port=null;spawnLocal();enterFlight();
  const field=scene.ironmereField==='north'?verdantNorthIce:scene.ironmereField==='south'?verdantSouthIce:ironmereIce;
  flight.pos=field.pos.slice();updateIronmereIce(0);
  const size=Math.max(...field.stencil.map(row=>row.size));
  const slab=world.filter(e=>e.iceDeposit===field&&e.ironCarbon===size&&!e.dead).sort((a,b)=>dist(flight.pos,a.pos)-dist(flight.pos,b.pos))[0];
  if(!slab)throw Error('Pale Harbor ice missing from flight');
  focusId=slab.id;flight.pos=V.add(slab.pos,field===verdantSouthIce?[-58,23,-70]:[32,28,144]);flight.vel=[0,0,0];flight.throttle=flight.speed=0;flight.view='cockpit';
  pointShip(V.unit(V.sub(slab.pos,flight.pos)));updateIronmereIce(0);showHUD();
  if(flight.ironDrift.filter(e=>e&&!e.dead).length!==field.slots)throw Error('Pale Harbor drift is incomplete');
  renderFlightFrame(0);return ()=>renderFlightFrame(0);
 }
 if(scene.veilFuelMoor){
  p=newPilot('free');p.port=null;p.system='Sigma-13';p.ship=U.ships.findIndex(s=>s.name==='Capstan');spawnLocal();enterFlight();
  const port=laneRoutePort(veil13PumpName(16)),berth=cobaltDockFrame(port,4);
  flight.pos=berth.exit.slice();flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=port.id;keyFlight('F3',{});
  withoutPreviewMeshes(()=>{for(let i=0;i<720&&mode==='approach';i++)approachFrame(.05)});
  if(dockedVeil19Field()!==port||p.cobaltBay!==4)throw Error('Guild pump 16 did not couple at E');
  const fuel=U.goods.findIndex(g=>g.name==='H-Fuel'),start=p.credits,price=quoteAt(U.goods[fuel]).buy;
  doAction('pickware:'+fuel);doAction('transact');
  if(p.credits!==start-price||p.cargo['H-Fuel']!==1)throw Error('Missing Guild fuel transfer');
  return ()=>renderVeil19Transfer(port);
 }
 if(scene.ashenwaldMoor||scene.highfellMoor||scene.berylTransfer||scene.drift29Moor||scene.drift31Moor||scene.greyhavenMoor||scene.ironmereMoor){
  p=newPilot('free');p.port=null;p.ship=U.ships.findIndex(s=>s.name==='Capstan');p.system=scene.ashenwaldMoor?'Dresden':scene.highfellMoor?'Edinburgh':scene.ironmereMoor?'Manchester':scene.greyhavenMoor?'Leeds':scene.drift31Moor?'Tau-31':scene.drift29Moor?'Tau-29':'Tau-23';spawnLocal();enterFlight();
  const rig=world.find(e=>scene.ashenwaldMoor?e.ashenwaldRig===scene.ashenwaldMoor:scene.highfellMoor?e.highfellRig:scene.ironmereMoor?e.ironRig===scene.ironmereMoor:scene.greyhavenMoor?e.greyRig===scene.greyhavenMoor:scene.drift31Moor?e.cedarRig===scene.drift31Moor:scene.drift29Moor?e.hollowRig===scene.drift29Moor:e.berylRig===1);if(!rig)throw Error('Mining ship is missing');
  const berth=berthFrame(rig);flight.pos=berth.exit.slice();flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=rig.id;
  keyFlight('F3',{});
  withoutPreviewMeshes(()=>{for(let i=0;i<720&&mode==='approach';i++)approachFrame(.05)});
  if(dockedWalkerRig()!==rig||CommodityMarkets.stock(p.system,p.port).join()!==rig.walkerMineral)throw Error('Freight transfer unavailable');
  const start=p.credits,offer=U.goods.find(g=>g.name===rig.walkerMineral),cost=quoteAt(offer).buy;
  doAction('pickware:'+U.goods.indexOf(offer));doAction('transact');
  if(p.credits!==start-cost||p.cargo[rig.walkerMineral]!==1)throw Error('Transfer counter did not deliver its ore');
  if(!scene.exchange){doAction('dock:moorWindow');if(scene.cutter)doAction('dock:cutWindow');if(scene.skid)doAction('dock:skidWindow')}return ()=>renderWalkerTransfer(rig,0);
 }
 if(scene.hearthBar){
  // Each interaction normally draws the entire arrivals hall. Advance the
  // visit and its saved clock here, then draw the chosen view in preparePreview.
  const drawHall=renderHearthArrival;
  try{
   renderHearthArrival=()=>{};
   p=newPilot('classic');spawnLocal();beginHearthRecruitment();
   const actions={entrance:0,counter:1,aisle:2,booth:4}[scene.hearthBar];
   for(let n=0;n<actions;n++)hearthAction('next');
   if(mode!=='station'||hearthBarVisit?.place!==scene.hearthBar)throw Error('Hearth bar visit did not reach '+scene.hearthBar);
   if(scene.watchWard){hearthAction('window');if(!p.recruitment.watchingWard)throw Error('Booth window unavailable')}
   renderHearthBar(scene.age||0);
  }finally{renderHearthArrival=drawHall}
  return ()=>renderHearthBar(0);
 }
 if(scene.hearthArrival!=null){
  p=newPilot('classic');p.hearthArrival={at:scene.hearthArrival};spawnLocal();beginHearthArrival();
  if(cinema?.frames[cinema.index].shot!=='arrival')throw Error('Hearth medical arrival missing');
  return ()=>updateHearthArrival(0);
 }
 if(scene.havenOpening!=null){
  p=newPilot('classic');p.havenOpening={at:scene.havenOpening};spawnLocal();beginHavenOpening();
  if(cinema?.frames[cinema.index].shot!=='haven')throw Error('Haven Seven opening missing');
  return ()=>updateHavenOpening(0);
 }
 if(scene.recruit){
  withoutPreviewMeshes(()=>{
   p=newPilot('classic');spawnLocal();beginHearthRecruitment();hearthAction('skip');hearthAction('lonner');stationPage('outfit');
   for(let i=0;i<(scene.line??hearthMeetings.outfit.length);i++)hearthAction('next');
   if(scene.view)hearthAction('view-'+scene.view);
   renderMotorPool(scene.age??3.5);
   if(mode!=='station'||lastPortTab!=='outfit'||!motorPoolVisit)throw Error('Motor pool unavailable');
  });
  return ()=>renderMotorPool(0);
 }
 const frame=()=>{renderFlightFrame(1/60);updateHUD()};
 if(scene.copperfieldPort){
  p=newPilot('free');p.system='Stuttgart';p.port=null;spawnLocal();enterFlight();
  const body=laneRoutePort(scene.copperfieldPort),entry=gridRing(['gate:'+scene.from+' → '+body.name,0]);
  if(!p.copperfieldSurvey||!entry?.surveyedPath||!body.landingRing)throw Error('Missing Copperfield approach');
  const axis=V.unit(V.sub(getE(entry.mate).pos,entry.pos));
  flight.pos=V.sub(entry.pos,V.mul(axis,70));pointShip(axis);focusId=entry.id;keyFlight('F3',{});
  for(let i=0;i<2400&&(transit||flight.auto);i++){worldClock+=1/30;updateFlight(1/30)}
  if(dist(flight.pos,body.landingRing)>1750||transit)throw Error('Pilot did not leave the lane at '+body.name);
  pointShip(V.unit(V.sub(body.landingRing,flight.pos)));focusId=body.id;flight.view='cockpit';
  return frame;
 }
 if(scene.furnaceArrival){
  p=newPilot('free');p.system='Omega-5';p.port=null;spawnLocal();enterFlight();
  const mouth=world.find(e=>e.kind==='hole'&&e.destination==='Omega-11');
  const axis=V.basis(mouth.yaw,mouth.pitch||0)[2];
  flight.pos=V.sub(mouth.pos,V.mul(axis,500));pointShip(axis);focusId=mouth.id;
  flight.vel=[0,0,0];flight.speed=flight.throttle=0;keyFlight('F3',{});
  for(let i=0;i<4200&&(p.system!=='Omega-11'||transit);i++){worldClock+=1/60;updateFlight(1/60)}
  const crew=world.filter(e=>!e.dead&&(e.saffronPatrol||e.walkerPacket||e.claimTrain));
  if(p.system!=='Omega-11'||p.saffronPatrols?.furnaceClock==null||!crew.length)throw Error('No Rift-11 arrival traffic');
  const lead=nearest(crew);focusId=lead.id;
  // Follow the first received contact until its hull clears the HUD brackets.
  keyFlight('F2',{});
  for(let i=0;i<4800&&mode==='flight'&&!lead.dead&&dist(flight.pos,lead.pos)>135;i++){
   worldClock+=1/60;updateFlight(1/60);
  }
  if(mode!=='flight'||lead.dead||dist(flight.pos,lead.pos)>160)throw Error('Inbound contact lost on approach');
  const sight=V.sub(lead.pos,flight.pos),axes=lookAt(flight.pos,lead.pos).basis;
  const aimOffset=V.add(V.mul(axes[0],.26),V.mul(axes[1],-.12));
  pointShip(V.unit(V.add(sight,V.mul(aimOffset,V.len(sight)))));
  flight.view='cockpit';return frame;
 }
 if(scene.planetRing){
  p=newPilot('free');p.system=scene.system||'Omicron Gamma';p.rep.Corsairs=60;spawnLocal();enterFlight();
  const port=laneRoutePort(scene.port||'Crete'),berth=berthFrame(port);
  if(!port.planetRing)throw Error('Missing double berth at '+port.name);
  focusId=port.id;flight.vel=[0,0,0];flight.speed=flight.throttle=0;
  if(scene.planetRing==='cockpit'){
   flight.pos=berth.exit.slice();pointShip(V.mul(berth.axis,-1));keyFlight('F3',{});
   if(flight.sequence?.port!==port)throw Error('F3 did not obtain landing clearance');
   withoutPreviewMeshes(()=>approachFrame(2.5));
   if(planetRingOpening(port,berth.slot)<=.5||!flight.sequence)throw Error('Landing sequence did not move the selected claws');
   return ()=>approachFrame(0);
  }
  // A pilot in chase view watches a regional ship receive clearance. Use
  // the port traffic controller to move the doors and fly the approach.
  const npc=world.find(e=>e.regionalSlot===1),other=berthFrame(port,{harborBay:1});
  npc.pos=other.exit.slice();npc.vel=[0,0,0];queueNpcBerth(npc,port,true);
  if(npc.npcPort?.phase!=='approach')throw Error('Traffic missed its clearance at '+port.name);
  flight.pos=mountToWorld([-254,120,550],berth.ringCenter,berth.basis,1);
  pointShip(V.unit(V.sub(mountToWorld([0,0,43],berth.ringCenter,berth.basis,1),flight.pos)));
  if(flight.view!=='chase')changeView();
  for(let i=0;i<125;i++){worldClock+=.04;updateNpcPort(npc,.04);chaseCam(.04)}
  if(!npc.npcPort||planetRingOpening(port,npc.harborBay)<.99||planetRingOpening(port,1-npc.harborBay)>0)throw Error('Expected one independently open arrival');
  return frame;
 }
 if(scene.gateDestination){
  p=newPilot('free');p.system=scene.system;spawnLocal();enterFlight();
  const gate=world.find(e=>e.builtGate&&e.destination===scene.gateDestination);
  if(!gate)throw Error('Missing physical gate to '+scene.gateDestination);
  flight.pos=builtGatePoint(gate,[130,65,-2390]);
  pointShip(V.unit(V.sub(gate.pos,flight.pos)));flight.cam=null;flight.speed=flight.throttle=0;flight.vel=[0,0,0];
  if(flight.view!=='chase')changeView();
  focusId=gate.id;keyFlight('F3',{});
  // Keep the production chase eye with the moving ship before photographing it.
  for(let i=0;i<180;i++){
   for(let step=0;step<4;step++)updateFlight(1/120);
   chaseCam(1/30);
  }
  if(!gate.builtDoor||worldClock-gate.builtDoor.start<=5||transit)throw Error('Pilot missed the open gate approach');
  return frame;
 }
 if(scene.holeDestination){
  p=newPilot('classic');p.chapter=13;spawnLocal();enterFlight();arrive(scene.system);
  const mouth=world.find(e=>e.kind==='hole'&&e.destination===scene.holeDestination);
  if(!mouth)throw Error('Missing jump hole to '+scene.holeDestination);
  const field=gateFieldState(mouth,worldClock);
  if(scene.tunnelAge!=null){
   flight.pos=mountToWorld([0,0,-210],mouth.pos,V.basis(mouth.yaw,mouth.pitch,mouth.roll),1);
   pointShip(V.unit(V.sub(mouth.pos,flight.pos)));flight.speed=flight.throttle=0;flight.vel=[0,0,0];
   if(flight.view!=='chase')changeView();
   focusId=mouth.id;maneuver('dock',mouth);
   for(let i=0;i<1500&&!(transit?.passagePhase==='out'&&transit.age>=scene.tunnelAge);i++)updateFlight(1/120);
   if(transit?.passagePhase!=='out'||transit.age<scene.tunnelAge)throw Error('Pilot did not enter the natural jump tunnel');
   return frame;
  }
  if(field.holeVariant!=='green')throw Error('Incorrect local jump-hole effect');
  flight.pos=mountToWorld([105,64,780],field.pos,field.basis,1);
  pointShip(V.unit(V.sub(field.pos,flight.pos)));flight.view='cockpit';
  flight.speed=0;flight.vel=[0,0,0];focusId=mouth.id;updateEnvironment(0);
  return frame;
 }
 const at=scene.port||'Newark Station';
 p=newPilot('free');p.port=at;p.system=scene.system||'New York';p.rank=22;
 spawnLocal();stationPage('concourse');
 if(scene.freightMoor!=null){
  p.ship=U.ships.findIndex(h=>h.registry==='Sounder');p.hull=maxHull();p.shield=maxShield();
  enterFlight();const rig=world.find(e=>e.walkerRig===scene.freightMoor),b=walkerMoorFrame(rig);
  flight.pos=b.exit.slice();pointShip(V.mul(b.axis,-1));maneuver('dock',rig);
  for(let i=0;i<400&&mode==='flight';i++)updateFlight(.05);
  if(mode!=='approach')throw Error('No clearance at '+rig.name);
  // This still shows the transfer window. Advance the real approach to its last frame
  // without queuing dozens of unseen 3D frames on a software GPU.
  approachFrame(flight.sequence.duration-flight.sequence.t);
  if(p.port!==rig.name)throw Error('Failed to moor to '+rig.name);
  stationPage('moorWindow');return ()=>renderWalkerTransfer(rig,1/60);
 }
 if(scene.commodity){
  stationPage('market');const item=U.goods.findIndex(g=>g.name===scene.commodity);
  const select=ui.querySelector('[data-action="pickware:'+item+'"]');
  if(!select)throw Error('Missing commodity at '+at);
  select.click();return ()=>viewerFrame(.016);
 }
 if(scene.ammunition){
  stationPage('outfit');
  for(const action of ['armtab:ammo','ammopick:'+scene.ammunition]){
   const control=ui.querySelector('[data-action="'+action+'"]');
   if(!control)throw Error('Missing ammunition control '+action);
   control.click();
  }
  const amount=ui.querySelector('#roundAmount');amount.value=scene.recordRound?'2':'8';amount.dispatchEvent(new Event('input',{bubbles:true}));
  if(scene.recordRound){
   const trade=ui.querySelector('[data-action="ammotrade"]');
   if(trade.disabled)throw Error('Cannot buy the selected rounds');
   trade.click();notebookGroup='cartridge';notebookChoice=JSON.stringify(['cartridge',scene.ammunition]);notebookPage();
  }
  return ()=>viewerFrame(.016);
 }
 const type=['thruster','shield','mine','countermeasure'].find(key=>scene[key]);
 if(type){
  if(scene.shieldHull)p.ship=U.ships.findIndex(h=>h.name===scene.shieldHull);
  stationPage('outfit');
  for(const action of ['armtab:hardware','hardwaresection:'+type,...(scene.cartridges?['hardwarestock:ammo']:[]),'inspecthardware:'+scene[type],'orbit:right']){
   const control=ui.querySelector('[data-action="'+action+'"]');
   if(!control)throw Error('Missing hardware control '+action+' at '+at);
   control.click();
  }
  return ()=>viewerFrame(.016);
 }
 if(scene.launcher||scene.gun){
  const index=scene.gun?U.guns.findIndex(s=>s.name===scene.gun):U.secondaries.findIndex(s=>s.registry===scene.launcher);
  armTab=scene.gun?'guns':'secondary';stationPage('outfit');
  const control=ui.querySelector('[data-action="pickware:'+index+'"]');
  if(!control)throw Error('Missing weapon at '+at);control.click();
  if(scene.gun){
   ui.querySelector('[data-action="orbit:right"]').click();
  }
  return ()=>viewerFrame(.016);
 }
 if(scene.repairs){p.gunWear={[p.gun]:[Math.round(fittingStrength(p.gun)*.28)]};armTab='upgrades';stationPage('outfit');return ()=>{}}
 if(scene.caseRoom){p=newPilot('classic');p.chapter=1;p.port='Manhattan';p.mission={source:'story',index:1,step:0,n:0,system:p.system,ashbyRevision:9,ashby:{room:scene.caseRoom,line:scene.caseRoom==='bar'?2:0}};spawnLocal();showAshbyRoom();
  // The game keeps its painting until everybody has loaded. A still must not
  // show that wait, or the flight left on the canvas behind it.
  const live=scene.caseRoom==='bar'?windowBooth:stairsTalk;
  return ()=>{
   if(!ashbyStage||!live.ready(scene.caseRoom==='bar'?true:scene.caseRoom))throw Error('The '+scene.caseRoom+' briefing is not live');
   Object.assign(ashbyStage,{lineAge:2.4,turnAge:2.4,clock:5.4});live.render(ashbyStage,0);
  };
 }
 if(scene.tab){stationPage(scene.tab);return ()=>{viewerFrame(.016)}}
 const look=(entity,offset,aimOffset=[0,0,0])=>{
  if(!entity)throw Error('Missing preview subject '+scene.subject);
  flight.pos=V.add(entity.pos,offset);pointShip(V.unit(V.sub(V.add(entity.pos,aimOffset),flight.pos)));
  flight.throttle=0;flight.vel=[0,0,0];focusId=entity.id;
 };
 if(scene.miningField){
  p.riftSurvey=1;p.port=null;spawnLocal();enterFlight();
  const site=liveMining.find(f=>f.field===scene.miningField);
  if(!site)throw Error('Missing mining field '+scene.miningField);
  flight.pos=site.pos.slice();flight.vel=[0,0,0];updateEnvironment(.016);
  const rock=world.filter(e=>e.miningDrifter===site.field&&e.ore).sort((a,b)=>dist(a.pos,flight.pos)-dist(b.pos,flight.pos))[0];
  if(!rock)throw Error('No loaded mobile rock in '+scene.miningField);
  flight.pos=V.add(rock.pos,V.mul(V.unit(V.sub(flight.pos,rock.pos)),rock.r+38));pointShip(V.unit(V.sub(rock.pos,flight.pos)));
  flight.throttle=0;flight.vel=[0,0,0];flight.speed=0;focusId=rock.id;flight.view='cockpit';updateEnvironment(.016);
  if(rock.dead||!world.includes(rock))throw Error('The mobile rock left the frame');
  return frame;
 }
 if(scene.furnaceWatch){
  p.port=null;p.rep['Red Hessians']=25;spawnLocal();enterFlight();
  const watch=world.find(e=>e.furnaceWatch===scene.furnaceWatch),fort=Landmarks.furnaceWatch(watch.furnaceWatch);
  const b=V.basis(watch.yaw),offset=mountToWorld([-83,fort.seat[1]+41,106],[0,0,0],b,1);
  look(watch,offset,mountToWorld(V.add(fort.seat,[-8,-29,4]),[0,0,0],b,1));
  flight.view='cockpit';updateEnvironment(0);scanTarget();
  if(scene.watchAlarm){
   flight.throttle=0;flight.speed=0;flight.vel=[0,0,0];
   const beam=U.guns.find(g=>g.beam&&g.range>250);
   fireBeam(flight.pos.slice(),V.unit(V.sub(watch.pos,flight.pos)),beam,0);
   if(!isHostile(watch))throw Error('Watch did not detect the shot');
   for(let i=0;i<400;i++){
    updateFlight(.02);
    if(watch.watchShutter===1&&simTime-(watch.batteryFlash?.[0]??-10)<.04)break;
   }
   if(watch.watchShutter!==1||simTime-(watch.batteryFlash?.[0]??-10)>.10)throw Error('Watch did not fire over sealed quarters');
  }
  if(watch.scanReport?.weapons.length!==1)throw Error('Missing surveyed fragment emplacement');
  return frame;
 }
 if(scene.furnaceWreck){
  p.port=null;spawnLocal();enterFlight();
  const wreck=world.find(e=>e.outerWreck&&e.name===scene.furnaceWreck);
  if(!wreck)throw Error('Missing surveyed hull '+scene.furnaceWreck);
  const away=V.unit(V.sub(wreck.pos,furnaceSun.pos)),side=V.unit(V.cross([0,1,0],away));
  look(wreck,V.add(V.mul(away,32),V.add(V.mul(side,6),[0,5,0])));
  updateEnvironment(0);updateDiscoveries();scanTarget();
  if(scene.assayRecord){
   const record=Object.entries(p.notebook).find(([,e])=>e.name===wreck.name);
   if(!record)throw Error('Missing assay notebook entry');
   doAction('notebook');notebookGroup='wreck';notebookChoice=record[0];notebookPage();
   if(!ui.textContent.includes('single stone'))throw Error('Assay note unavailable');
   return ()=>viewerFrame(.016);
  }
  return frame;
 }
 // Aim below the contact from the seated pilot's eye so the cockpit sill
 // clears the fuselage. The scanner and formation use the actual target.
 function frameFurnaceShip(ship){
  let offset=mountToWorld(scene.cockpitOffset,[0,0,0],V.basis(ship.yaw,ship.pitch,ship.roll),1);
  if(V.dot(offset,V.sub(furnaceSun.pos,ship.pos))<0)offset=[-offset[0],offset[1],-offset[2]];
  const sight=lookAt(V.add(ship.pos,offset),ship.pos),distance=V.len(offset);
  const sideways=scene.furnaceArea||scene.furnacePacket?-.27:.27;
  look(ship,offset,V.add(V.mul(sight.basis[0],distance*sideways),V.mul(sight.basis[1],-distance*.16)));
 }
 // Each candidate is a fresh arrival at the filming position. The live
 // population controller chooses every ship and its actual equipment.
 function meetFurnaceTraffic(fix,match){
  for(let visit=0;visit<80;visit++){
   p.port=null;spawnLocal();enterFlight();flight.pos=fix.slice();updateEnvironment(0);
   populateFurnaceArrival(flight.pos);
   const ship=world.find(e=>!e.dead&&match(e));
   if(ship)return ship;
  }
  throw Error('No matching traffic after 80 Rift-11 arrivals');
 }
 if(scene.saffronPatrol||scene.furnacePatrol){
  p.port=null;p.rep['Red Hessians']=65;p.rep.Corsairs=65;spawnLocal();enterFlight();
  const routes=scene.furnacePatrol?furnaceRoutes:saffronPatrolRoutes;
  const route=currentPatrolRoute(scene.furnacePatrol||scene.saffronPatrol),line=route.legs[0];
  const fixes=[.43,.08,.92,.2,.8,.33,.65,.5].map(t=>V.mix(...line,t));
  flight.pos=fixes.find(pos=>!routes.some(other=>other!==route&&other.legs.some(l=>insideSaffronLeg(l,pos))))||fixes[0];
  if(scene.furnacePatrol)meetFurnaceTraffic(flight.pos,e=>e.saffronPatrol===route.key);
  else for(let i=0;i<80&&!world.some(e=>e.saffronPatrol===route.key);i++)updateSaffronPatrols(90);
  let lead=world.find(e=>e.saffronPatrol===route.key&&e.patrolPlace===0);
  if(!lead)throw Error('Missing scheduled patrol '+route.key);
  const origin=lead.pos.slice(),slot=lead.patrolSlot;
  flight.pos=mountToWorld([-32,20,-80],lead.pos,V.basis(lead.yaw),1);pointShip(V.basis(lead.yaw)[2]);
  focusId=lead.id;scanShip(lead);maneuver('formation',lead);
  for(let i=0;i<500&&dist(origin,lead.pos)<380;i++)updateFlight(.12);
  if(dist(origin,lead.pos)<380)throw Error('Patrol failed to leave its fix');
  save();startPilot('free');lead=world.find(e=>e.patrolSlot===slot);
  if(!lead?.scanned||flight.auto!==lead.id)throw Error('Patrol lost after reload');
  for(let i=0;i<35;i++)updateFlight(.1);
  if(scene.cockpitOffset)frameFurnaceShip(lead);
  else look(lead,mountToWorld([19,8,36],[0,0,0],V.basis(lead.yaw,lead.pitch),1));
  flight.view='cockpit';updateEnvironment(0);scanTarget();
  return frame;
 }
 if(scene.freightCorrespondence){
  p.port=null;p.rep['Red Hessians']=45;spawnLocal();enterFlight();
  const witnesses=[];
  for(const [route,role] of [[0,'guild'],[2,'assay']]){
   flight.pos=claimRuns[route].center.slice();
   for(let i=0;i<80&&!world.some(e=>!e.dead&&e.freightCrew===role);i++)updateClaimTraffic(90);
   const e=world.find(q=>q.freightCrew===role&&!q.dead);if(!e)throw Error('Missing freight witness '+role);
   witnesses.push(e);flight.pos=V.add(e.pos,[40,20,0]);focusId=e.id;hail();hail();
  }
  const fix=world.find(e=>e.freightSearch&&!e.dead);if(!fix||!plotLocalCourse(fix))throw Error('Missing search bearings');
  for(let i=0;i<9000&&!knowsFiveBells();i++)updateFlight(.12);
  if(!knowsFiveBells())throw Error('Search pilot did not identify the wreck');
  const sal=witnesses[0];flight.pos=V.add(sal.pos,[42,30,0]);focusId=sal.id;hail();
  const row=Object.entries(p.notebook).find(([,e])=>e.walkerWreck&&e.name==='Five Bells');
  doAction('notebook');notebookGroup='wreck';notebookChoice=row[0];notebookPage();
  if(!ui.textContent.includes('name on the hull'))throw Error('Missing family reply');
  ui.querySelector('article p:last-child')?.scrollIntoView({block:'nearest'});
  return ()=>viewerFrame(.016);
 }
 if(scene.diamondDispatch){
  const armored=scene.diamondDispatch==='vault';
  p.port=null;spawnLocal();enterFlight();
  const port=laneRoutePort(diamondDispatch.port),line=diamondDispatch.legs[0];
  flight.pos=V.add(port.pos,[90,115,610]);p.claimTraffic={system:p.system,next:1,wait:{}};
  const ship=createClaimTrain(diamondRun,0,0,V.mix(...line,.26),true,armored,!armored);ship.claimLeg=0;
  const course=V.unit(V.sub(line[0],ship.pos));ship.yaw=Math.atan2(course[0],course[2]);ship.vel=V.mul(course,90);
  const stage=armored?'dock':'load';
  for(let i=0;i<3200&&!(ship.claimVisit?.phase===stage&&ship.claimVisit.age>(armored?3.2:3));i++){
   worldClock+=.12;flyClaimTrain(ship,.12);
  }
  if(ship.claimVisit?.phase!==stage||!armored&&!ship.cargo.Diamonds)throw Error('Diamond quay missed '+stage);
  const b=claimFreightFrame(port,ship.claimVisit.slot,ship);
  const eye=mountToWorld(armored?[76,30,171]:[154,68,123],b.mouth,b.basis,1);
  const aim=V.add(V.mix(ship.pos,b.mouth,armored?.48:.30),[0,-9,0]);
  look(ship,V.sub(eye,ship.pos),V.sub(aim,ship.pos));flight.view='cockpit';flight.speed=0;
  updateEnvironment(0);scanTarget();
  if(!ship.scanReport||Object.entries(ship.cargo).some(([name,n])=>ship.scanReport.cargo[name]!==n))throw Error('Missing current diamond load');
  return frame;
 }
 if(scene.corporateFreight){
  const vault=scene.corporateFreight==='vault',route=vault?2:3;
  p.port=null;spawnLocal();enterFlight();flight.pos=claimRuns[route].center.slice();
  const state=p.claimTraffic={next:0,wait:{}};spawnClaimFormation(route,state,0,vault);
  const train=world.find(e=>e.claimTrain);if(!train)throw Error('No corporate freight dispatch');
  const mine=claimFreightPort(train),gate=laneRoutePort('gate:Stuttgart'),axes=V.basis(gate.yaw);
  let ready=false;
  for(let i=0;i<10000&&!ready;i++){
   worldClock+=.12;flyClaimTrain(train,.12);
   for(const e of world)if(e.claimEscort&&!e.dead)flyClaimEscort(e,.12);
   ready=vault?train.claimVisit?.phase==='dock'&&train.claimVisit.age>4.2:train.claimPassage?.age>7.0;
  }
  if(!ready)throw Error('Corporate freight missed '+scene.corporateFreight);
  const b=vault?claimFreightFrame(mine,train.claimVisit.slot,train):{mouth:gate.pos,basis:axes};
  const eye=mountToWorld(vault?[65,37,162]:[123,61,115],b.mouth,b.basis,1);
  const aim=V.mix(train.pos,b.mouth,vault?.26:.32);
  look(train,V.sub(eye,train.pos),V.sub(aim,train.pos));flight.view='cockpit';flight.speed=0;updateEnvironment(0);scanTarget();
  if(train.scanReport?.weapons.length!==(vault?9:6))throw Error('Incomplete freight scan');
  return frame;
 }
 if(scene.claimTransfer){
  p.port=null;spawnLocal();enterFlight();flight.pos=claimRuns[0].center.slice();
  for(let i=0;i<100&&!world.some(e=>e.claimTrain);i++)updateClaimTraffic(90);
  const train=world.find(e=>e.claimTrain&&e.toFace);if(!train)throw Error('No train serving the silver face');
  const mine=claimFreightPort(train),b=claimFreightFrame(mine,0,train);
  for(let i=0;i<4500&&!(train.cargo.Silver>0);i++){worldClock+=.12;flyClaimTrain(train,.12)}
  if(train.claimVisit?.phase!=='load'||!train.cargo.Silver)throw Error('No silver crossed the loading jaws');
  look(train,mountToWorld([136,74,-12],[0,0,0],b.basis,1),V.mul(b.axis,-38));
  flight.view='cockpit';flight.speed=0;updateEnvironment(0);scanTarget();
  if(!train.scanReport?.cargo.Silver)throw Error('Missing silver on the live manifest');
  return frame;
 }
 if(scene.walkerRig!=null||scene.walkerPlatform){
  p.port=null;spawnLocal();enterFlight();
  const rig=world.find(e=>scene.walkerPlatform?e.walkerPlatform:e.walkerRig===scene.walkerRig);
  if(rig.furnaceMiner){
   const b=V.basis(rig.yaw),offset=mountToWorld([-230,-12,-165],[0,0,0],b,1),aim=mountToWorld([0,-47,-78],[0,0,0],b,1);
   look(rig,offset,aim);flight.view='cockpit';updateEnvironment(2.8);scanTarget();
   if(rig.scanReport?.weapons.length!==10)throw Error('Missing excavator turrets');
   return frame;
  }
  look(rig,scene.walkerPlatform?[83,58,-108]:[192,-83,-118],scene.walkerPlatform?[0,-20,0]:[0,-44,-70]);
  flight.view='cockpit';flight.speed=0;updateEnvironment(2.8);scanTarget();
  if(!rig.scanReport?.activity)throw Error('Missing mining work order');
  return frame;
 }
 if(scene.harbor){
  p.port=null;spawnLocal();enterFlight();const port=laneRoutePort(at),spec=saffronHarbors[port.saffronTerminal-1];
  if(!spec)throw Error('Missing harbor '+at);
  const b=V.basis(port.yaw,port.pitch,port.roll);
  if(scene.harbor==='arrival'){
   const bay=saffronBayFrame(port,1),courier=walkerPacket(walkerPacketRoutes[0],0,bay.exit.slice(),-1,false);
   p.rep['Red Hessians']=25;queueNpcBerth(courier,port,true);
   for(let t=0;t<40;t++){worldClock+=.1;updateNpcPort(courier,.1)}
   look(port,V.sub(mountToWorld([86,160,-390],port.pos,b,1),port.pos),worldWeaponAxis([0,0,-30],b));
  }else{
   p.walkerGasTime=22;look(port,V.sub(mountToWorld([198,82,190],port.pos,b,1),port.pos),worldWeaponAxis([39,10,8],b));
  }
  flight.view='chase';flight.speed=0;updateEnvironment(0);return frame;
 }
 if(scene.furnaceArea){
  p.port=null;p.rep['Red Hessians']=65;p.rep.Corsairs=65;spawnLocal();enterFlight();
  const area=furnaceAreas.find(a=>a.key===scene.furnaceArea),kind=scene.areaKind;
  const fix=scene.areaFix?furnacePoint(scene.areaFix):area.center;
  if(furnaceAreaAt(fix)!==area)throw Error('Capture fix is outside '+area.key);
  flight.pos=fix.slice();updateEnvironment(0);
  const met=()=>world.find(e=>e.saffronPatrol?.startsWith('bw04/area/'+area.key+'/'+kind+'/')&&e.patrolPlace===0);
  meetFurnaceTraffic(fix,e=>e.saffronPatrol?.startsWith('bw04/area/'+area.key+'/'+kind+'/')&&e.patrolPlace===0);
  let lead=met();if(!lead)throw Error('No scheduled '+kind+' in '+area.key);
  const slot=lead.patrolSlot,origin=lead.pos.slice();
  flight.pos=mountToWorld([-32,20,-80],lead.pos,V.basis(lead.yaw),1);pointShip(V.basis(lead.yaw)[2]);
  focusId=lead.id;scanShip(lead);maneuver('formation',lead);
  for(let i=0;i<500&&dist(origin,lead.pos)<380;i++)updateFlight(.12);
  if(dist(origin,lead.pos)<380)throw Error('Area flight failed to leave its fix');
  save();startPilot('free');lead=world.find(e=>e.patrolSlot===slot&&e.saffronPatrol?.startsWith('bw04/area/'));
  if(!lead?.scanned||flight.auto!==lead.id)throw Error('Area flight lost after reload');
  for(let i=0;i<35;i++)updateFlight(.1);
  if(scene.cockpitOffset)frameFurnaceShip(lead);
  else look(lead,mountToWorld([19,8,36],[0,0,0],V.basis(lead.yaw,lead.pitch),1));
  flight.view='cockpit';updateEnvironment(0);scanTarget();
  if(lead.scanReport?.destination!==furnaceAreaLabel(area))throw Error('Area scan has no working ground');
  return frame;
 }
 if(scene.walkerPacket||scene.furnacePacket){
  p.port=null;p.rep['Red Hessians']=35;spawnLocal();enterFlight();
  const path=localPacketRoutes().find(r=>r.id===(scene.walkerPacket||scene.furnacePacket));
  flight.pos=V.mix(...path.segments[0],.5);updateEnvironment(0);
  if(scene.furnacePacket)meetFurnaceTraffic(flight.pos,e=>e.walkerPacket===path.id);
  else updateWalkerPackets(30);
  const packet=world.find(e=>e.walkerPacket===path.id);if(!packet)throw Error('No courier on '+path.id);
  const b=V.basis(packet.yaw,packet.pitch,packet.roll);
  if(scene.cockpitOffset)frameFurnaceShip(packet);
  else look(packet,V.sub(mountToWorld([-14,5,18],packet.pos,b,1),packet.pos));
  flight.view='cockpit';updateEnvironment(0);scanTarget();frame();
  if(!packet.scanReport?.destination)throw Error('Freight scanner has no filed destination');
  return frame;
 }
 if(scene.shelfPacket){
  p.port=null;p.rep.Outcasts=40;spawnLocal();enterFlight();
  flight.pos=[1162,40,-6647];updateEnvironment(0);
  p.shelfTraffic={next:0,wait:{shelf:180,'north trade':0}};
  for(let i=0;i<8&&!world.some(e=>e.shelfRole==='trader');i++)updateShelfTraffic(30);
  const packet=world.find(e=>e.shelfRole==='trader');if(!packet)throw Error('No packet entered the northern freight approach');
  const basis=V.basis(packet.yaw,packet.pitch,packet.roll);
  look(packet,V.sub(mountToWorld([-14,8,25],packet.pos,basis,1),packet.pos),[0,-1.8,0]);flight.view='cockpit';flight.speed=0;
  updateEnvironment(0);scanTarget();if(!packet.scanReport?.magazines||!Object.keys(packet.scanReport.cargo).length)throw Error('Missing packet manifest');
  return frame;
 }
 if(scene.shelfWorks){
  p.port=null;p.rep.Outcasts=20;spawnLocal();enterFlight();
  const hub=world.find(e=>e.shelfBerth),watch=world.find(e=>e.shelfBattery),base=scene.shelfWorks==='berth',subject=base?hub:watch;
  look(subject,base?[160,70,-356]:[43,30,-66],base?[0,-42,-108]:[0,-6,0]);
  flight.view='cockpit';flight.speed=0;updateEnvironment(0);scanTarget();
  return frame;
 }
 if(scene.silt){
  p.port=null;spawnLocal();enterFlight();flight.view='cockpit';flight.throttle=0;
  flight.pos=siltFix(0,560,-980);updateEnvironment(0);
  if(scene.silt==='scout'){
   for(let i=0;i<12&&!world.some(e=>e.siltRole==='scout');i++)updateSiltPatrol(35);
   const scout=world.find(e=>e.siltRole==='scout');if(!scout)throw Error('No Castaway patrol in Silt Sound');
   look(scout,[29,16,-55],[0,-2,0]);scanTarget();
  }else{
   const rock=world.filter(e=>e.siltStone&&!e.dead).sort((a,b)=>b.scale-a.scale)[0];
   if(!rock)throw Error('Silt Sound lacks foreground shale');
   look(rock,[7,4,-23],[0,-2.5,0]);scanTarget();
  }
  updateEnvironment(0);
  return ()=>{
   frame();const gl=renderer.gl;
   if(gl&&gl.getUniform(renderer.geo,gl.getUniformLocation(renderer.geo,'cloudShell'))===gl.getUniform(renderer.geo,gl.getUniformLocation(renderer.geo,'interstellarMap')))throw Error('Planet weather and interstellar dust share a texture unit');
  };
 }
 if(scene.dawnGlobe){
  p.port=null;spawnLocal();enterFlight();
  const body=world.find(e=>e.name===scene.dawnGlobe),towardSun=V.unit(V.sub(dawnSun.pos,body.pos));
  if(scene.outerLimb){
   flight.pos=[-57539,-44570,-162974];const aim=V.add(body.pos,[0,-body.r*.32,0]);
   pointShip(V.unit(V.sub(aim,flight.pos)));
  }else if(body.texture==='amethyst'){
   flight.pos=V.add(laneRoutePort('hole:Omicron Theta').pos,[0,13700,-1800]);
   const inward=V.unit(V.sub(body.pos,flight.pos)),across=V.unit(V.cross([0,1,0],inward));
   const limb=Math.asin(body.r/dist(body.pos,flight.pos))-.32;
   pointShip(V.add(V.mul(inward,Math.cos(limb)),V.mul(across,Math.sin(limb))));
  }else{
   const tangent=V.unit(V.cross([0,1,0],towardSun));
   const radial=V.unit(V.add(towardSun,V.mul(tangent,.64)));
   flight.pos=V.add(body.pos,V.mul(radial,body.r*3.65));
   const aim=V.add(body.pos,[0,-body.r*.28,0]);pointShip(V.unit(V.sub(aim,flight.pos)));
  }
  if(world.some(e=>e.kind==='planet'&&dist(e.pos,flight.pos)<=e.r))throw Error('Survey camera inside a planet');
  flight.throttle=0;flight.vel=[0,0,0];focusId=body.id;updateEnvironment(0);
  return frame;
 }
 if(scene.haven){
  p.port=null;spawnLocal();enterFlight();
  const piece=world.find(e=>e.havenSection===scene.haven);
  if(!piece)throw Error('Haven Seven section missing from the chart');
  const axes=V.basis(piece.yaw,piece.pitch,piece.roll),close=scene.haven===4;
  flight.pos=mountToWorld(close?[6,6,40]:[-23,22,106],piece.pos,axes,1);
  const aim=mountToWorld(close?[1,1.8,2]:[1,3,0],piece.pos,axes,1);
  pointShip(V.unit(V.sub(aim,flight.pos)));flight.throttle=0;flight.vel=[0,0,0];
  // Bank the pilot along the broken decks, as when matching a hull for inspection.
  flight.roll=Math.atan2(-V.dot(axes[1],flight.direction[0]),V.dot(axes[1],flight.direction[1]));
  flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
  focusId=piece.id;updateEnvironment(0);updateDiscoveries();scanTarget();
  if(!Object.values(p.notebook||{}).some(e=>e.havenSection===scene.haven))throw Error('Section survey was not logged');
  return frame;
 }
 if(scene.alborada){
  p.port=null;spawnLocal();enterFlight();
  const wreck=world.find(e=>e.alborada),axes=V.basis(wreck.yaw,wreck.pitch,wreck.roll);
  const inside=scene.alborada==='berths';
  const cameraAxes=inside?axes:V.basis(wreck.yaw);
  const at=inside?[-34,1,-105]:[890,55,-500];
  const aim=mountToWorld(inside?[-66,-6,-56]:[0,0,-50],wreck.pos,axes,1);
  aim[1]-=inside?5:85;
  flight.pos=mountToWorld(at,wreck.pos,cameraAxes,1);pointShip(V.unit(V.sub(aim,flight.pos)));
  flight.throttle=0;flight.vel=[0,0,0];focusId=wreck.id;updateEnvironment(0);updateDiscoveries();
  if(scene.alborada==='berths'){scanTarget();if(!p.alboradaRegister)throw Error('Could not read the berth register')}
  return frame;
 }
 if(scene.frontierWing){
  p.port=null;spawnLocal();enterFlight();const hole=laneRoutePort('hole:Unknown Gamma');
  flight.pos=V.add(hole.pos,[150,80,0]);
  for(let i=0;i<128&&!world.some(e=>e.frontierSlot===0);i++)updateFrontierPatrol(25);
  const lead=world.find(e=>e.frontierSlot===0);
  if(!lead)throw Error('The uncharted passage patrol never arrived');
  const axes=V.basis(lead.yaw);
  look(lead,V.sub(mountToWorld([47,17,43],lead.pos,axes,1),lead.pos));
  flight.speed=0;flight.view='cockpit';updateEnvironment(0);
  return frame;
 }
 if(scene.burial){
  p.port=null;spawnLocal();enterFlight();
  const wreck=world.find(e=>e.kind==='wreck'&&e.burialSerial===scene.burial),hole=laneRoutePort(scene.system==='Omicron Gamma'?'hole:Unknown Gamma':'hole:Unknown Alpha');
  const outward=wreck.outerWreck?V.basis(wreck.yaw+(scene.aspect??.65),0)[2]:V.unit(V.sub(wreck.pos,hole.pos));
  if(scene.system==='Omega-7'){
   const axes=V.basis(wreck.yaw,wreck.pitch,wreck.roll);
   const offset=scene.burial===5?[101,60,148]:[48,28,63];
   look(wreck,V.sub(mountToWorld(offset,wreck.pos,axes,1),wreck.pos),[0,scene.burial===5?-24:-12,0]);
  }else if(scene.system==='Omicron Beta'){
   const axes=V.basis(wreck.yaw,wreck.pitch,wreck.roll);
   look(wreck,V.sub(mountToWorld(scene.openCradle?[18,8,21]:[13,8,17],wreck.pos,axes,1),wreck.pos),[0,-1.8,0]);
  }else look(wreck,V.add(V.mul(outward,scene.openCradle?38:49),[0,9,0]),[0,scene.aimBelow||0,0]);
  flight.view='cockpit';flight.speed=0;updateEnvironment(0);
  if(scene.openCradle){
   renderFlightFrame(.016);
   const sight=renderer.project(wreck.pos);mouse.inside=true;mouse.x=sight.x*2-1;mouse.y=sight.y*2-1;
   for(let i=0;i<90;i++)updatePlayerEquipment(1/60);
   firePrimary();
   for(let i=0;i<48;i++)updateFlight(1/60);
   mouse.inside=false;
   const cargo=world.find(e=>e.burialSerial===scene.burial&&e.burialSlot===(scene.slot??1));
   if(!cargo)throw Error('The wreck kept its freight clamps closed after beam contact');
   focusId=cargo.id;
  }
  return frame;
 }
 if(scene.frostlineMines){
  p.port=null;spawnLocal();enterFlight();flight.pos=slateSurveyPoint(67200,1800,18470);updateEnvironment(0);
  const mines=world.filter(e=>e.frostlineCell),nearest=mines.sort((a,b)=>dist(a.pos,flight.pos)-dist(b.pos,flight.pos))[0];
  if(!nearest)throw Error('The outer belt has no generated mines');
  const gate=laneRoutePort('gate:Alaska'),back=V.unit(V.sub(nearest.pos,gate.pos));
  look(nearest,V.add(V.mul(back,45),[0,8,0]));flight.speed=0;flight.view='cockpit';return frame;
 }
 if(scene.prisonSurvey){
  p.port=null;spawnLocal();enterFlight();
  if(scene.prisonSurvey==='yard'){
   const berth=world.find(e=>e.name===scene.subject),eye=V.add(berth.pos,[245,76,-198]);
   look(berth,V.sub(eye,berth.pos));
  }else{
   flight.pos=[63400,-350,22770];updateEnvironment(0);
   const ice=world.filter(e=>e.prisonIceCell&&e.r===100).sort((a,b)=>dist(a.pos,flight.pos)-dist(b.pos,flight.pos))[0];
   look(ice,[35,44,-210]);
  }
  updateEnvironment(0);flight.view='cockpit';flight.speed=0;return frame;
 }
 if(scene.chapter!==undefined){
  const def=ClassicStory[scene.chapter],stage=def.steps.find(s=>scene.leg&&s.expedition===scene.leg||!scene.leg&&s.kind===scene.stage&&(!scene.target||s.targetName===scene.target));
  if(!stage)throw Error('Missing story stage for '+scene.subject);
  p=newPilot('classic');p.chapter=scene.chapter;p.port=null;p.system=stage.system||def.system;
  p.mission={source:'story',index:p.chapter,step:def.steps.indexOf(stage),system:p.system,n:0};
  const revision=['foundry','ashby','willard',null,null,null,'krell','yard','arch','kessel','rescue','lair','evac'][p.chapter];
  if(revision)p.mission[revision+'Revision']=1;
  if(p.chapter===0)p.mission.foundryRevision=currentFoundryRevision;
  if(p.chapter===1)p.mission.ashbyRevision=12;
  if(p.chapter===8)p.mission.archRevision=2;
  if(p.chapter===9)p.mission.kesselRevision=2;
  if(scene.convoy){
   p.vigilSurvey=p.zone21Survey=p.hearthSurvey=1;p.mission.foldCrossed=true;p.mission.ferryOrigin='Texas';
   spawnLocal();enterFlight();AudioDeck.setVoice(false);
   const s=expeditionState(),r=s.vigilArray;
   // The post-combat save starts with the receiver and interceptors destroyed.
   Object.assign(r,{clock:160,departed:159,deployed:8,watchArrived:10,weapons:54,sighted:true});
   s.lost=['dish',...Array.from({length:6},(_,i)=>'screen'+i)];rescuePhase('muster');
   const leader=expeditionShip('strider');flight.pos=V.add(leader.pos,[700,0,0]);
   maneuver('formation',leader);
   for(let i=0;i<3800&&!(s.phase==='fence'&&r.cruiserTurn);i++)updateFlight(.05);
   if(!r.cruiserTurn)throw Error('Greyfin never made the turn into the mine passage');
   if(scene.gateWatch){
    for(let i=0;i<2000&&r.contactAt==null;i++)updateFlight(.05);
    const fighter=expeditionShip('prototype0');
    if(!fighter||!isHostile(fighter))throw Error('The gate watch never challenged the convoy');
    const back=V.unit(V.sub(fighter.pos,rescueGate().pos));
    look(fighter,V.add(V.mul(back,45),[0,11,0]));flight.speed=0;flight.view='cockpit';return frame;
   }
   const axes=V.basis(leader.yaw,leader.pitch),eye=mountToWorld([95,29,-220],leader.pos,axes,1);
   look(leader,V.sub(eye,leader.pos));flight.speed=0;flight.view='cockpit';return frame;
  }
  if(scene.leg==='sphereCity'){
   p.mission.sphereRevision=1;p.mission.insideWall=true;p.folioMounted=true;p.cellCustody='Rook';
   p.mission.sphereWing=Object.fromEntries(sortiePairs.flatMap((_,i)=>[0,1].map(j=>['sortie'+i+'-'+j,{}])));
   p.ship=U.ships.findIndex(h=>h.registry==='Anubis');p.hull=maxHull();p.shield=maxShield();p.bats=p.bots=ship().repairCapacity;
   const weapon=U.guns.findIndex(g=>g.name==='Lucero Mk II');p.gun=weapon;p.mounts=Array(ship().mounts).fill(weapon);p.arsenal=p.mounts.slice();
   spawnLocal();enterFlight();AudioDeck.setVoice(false);
   const s=expeditionState(),r=s.innerFlight;
   // The receiving lock is contested throughout Ward's briefing. Spend
   // the sortie's own supplies just as on the final pass below.
   for(let i=0;i<2200&&!r.bearing&&mode==='flight';i++){
    if(p.shield<maxShield()*.5&&p.bats)useSupply('bat');
    if(p.hull<maxHull()*.65&&p.bots)useSupply('bot');
    updateFlight(.05);
   }
   if(!r.bearing)throw Error('Ward did not identify the city '+JSON.stringify({
    mode,hull:p.hull,clock:r.clock,heard:r.heard,position:flight.pos
   }));
   if(scene.subject==='Receiving airlock')look(world.find(e=>e.spherePart==='outerAirlock'),[430,280,750]);
   else if(scene.subject==='Choir mantle fragment'){
    const rock=nearest(world.filter(e=>e.mantleCell&&e.r===45));
    look(rock,[88,37,-108],[0,-27,0]);updateInnerDebris(0);
   }else if(scene.subject==='City power crystal 1')look(expeditionShip('crystal0'),[1130,315,-1030],[0,-260,0]);
   else if(scene.subject==='Choir gun platform 1'){
    const platform=expeditionShip('cityGun0');look(platform,[436,160,-365],[0,-87,0]);
    for(let i=0;i<18;i++)updateFlight(.05);
   }else if(scene.subject==='Hypergate transfer'){
    // Start the still's live run on the last attack pass. Both damaged crystals
    // still own their hull, sockets, destruction event and the surviving wing.
    for(const slot of [3,2])expeditionShip('crystal'+slot).health=innerCrystalHull*.04;
    for(const slot of [3,2]){
     const feed=expeditionShip('crystal'+slot);
     look(feed,[0,170,-530],[0,65,0]);flight.speed=0;mouse.inside=false;
     for(let i=0;i<520&&!feed.dead;i++){
      pointShip(V.unit(V.sub(V.add(feed.pos,[0,72,0]),flight.pos)));renderer.cam=flightCamera(.05);focusId=feed.id;
      firePrimary();updateFlight(.05);
      if(p.shield<maxShield()*.5&&p.bats)useSupply('bat');
      if(p.hull<maxHull()*.6&&p.bots)useSupply('bot');
     }
     if(!feed.dead)throw Error('Supply '+slot+' remained at '+feed.health+' hull, mode '+mode+', distance '+Math.round(dist(feed.pos,flight.pos))+', guns '+p.mounts+', energy '+flight.energy+', time '+r.clock);
    }
    for(let i=0;i<3400&&!activeSphereFilm();i++)updateFlight(.05);
    if(!activeSphereFilm())throw Error('The city acknowledgment did not start the Hypergate scene');
    // The published image shows Rook discharging the mounted core in shot four.
    updateFlight(30.45-s.age);
    if(sphereFilmCamera(s.age).shot!=='Cam_4_Trent_Fires_HJ')throw Error('Missed the core discharge');
    return frame;
   }else throw Error('Unknown inner sphere subject '+scene.subject);
   flight.speed=0;flight.view='cockpit';updateEnvironment(0);return frame;
  }
  if(scene.leg==='sphereBarrier'){
   p.mission.sphereRevision=1;
   p.ship=U.ships.findIndex(h=>h.registry==='Anubis');p.hull=maxHull();p.shield=maxShield();p.bats=p.bots=ship().repairCapacity;
   p.mission.sphereWing=Object.fromEntries(sortiePairs.flatMap((_,i)=>[0,1].map(j=>['sortie'+i+'-'+j,{}])));
   spawnLocal();enterFlight();AudioDeck.setVoice(false);
   maneuver('formation',expeditionShip('kade'));
   const r=expeditionState().outerFlight;
   for(let i=0;i<2600;i++){
    updateFlight(.05);
    if(p.shield<maxShield()*.5&&p.bats)useSupply('bat');
    if(p.hull<maxHull()*.65&&p.bots)useSupply('bot');
    if(mode!=='flight')throw Error('Surface camera lost at '+r.clock+' s, '+flight.pos+' · '+mode);
    if(scene.subject==='Ochre moon'&&r.clock>=2){
     const moon=world.find(e=>e.name===scene.subject);
     look(moon,[-1260,430,1120],[0,-190,0]);break;
    }
    if(r.centre){
     if(scene.subject==='Entrance generator 1')look(expeditionShip('feed0'),[380,225,-300],[0,-90,0]);
     else if(scene.subject==='Outer airlock'){
      const lock=world.find(e=>e.exteriorAirlock);
      pilotCommand('manual');look(lock,[0,12500,-90]);
      for(let n=0;n<4;n++)hurt(expeditionShip('feed'+n),1e6);
      // Give the crew time to report the four losses and clear the approach.
      for(let n=0;n<2200&&radio?.flightOrder!=='outerDoor';n++){
       updateFlight(.05);
       if(mode!=='flight')throw Error('Lost the airlock pilot before clearance');
      }
      if(radio?.flightOrder!=='outerDoor')throw Error('Missing airlock clearance transmission');
      look(lock,[76,332,-91]);pilotCommand('dock');
      for(let n=0;n<38;n++)updateFlight(.05);
      if(!r.lock||r.doorTravel<1.85||r.doorTravel>1.95)throw Error('Expected physical mid-stroke airlock');
     }
     else if(scene.subject==='Outer wall turret 1')look(expeditionShip('outerBattery0'),[105,207,-70],[0,127,0]);
     else throw Error('Unknown outer sphere subject '+scene.subject);
     break;
    }
    if(i===2599)throw Error('Orrel never identified the entrance');
   }
   flight.speed=0;flight.view='cockpit';updateEnvironment(0);return frame;
  }
  if(scene.leg==='choirIngress'){
   p.mission.sortieChart=1;p.juniperSurvey=p.juniperFerryChart=1;p.port=ferryName;stationFerry(p.system);
   p.ship=U.ships.findIndex(h=>h.registry==='Anubis');p.hull=maxHull();p.shield=maxShield();
   spawnLocal();stationPage('concourse');AudioDeck.setVoice(false);launch();finishApproach();
   const s=expeditionState(),r=s.gateSortie,gate=evacGate(),orrel=expeditionShip('orrel');
   maneuver('formation',orrel);
   for(let i=0;i<4300;i++){
    updateFlight(.05);
    if(scene.subject==='Choir home gate'&&r.seenAt!=null){
     const b=V.basis(gate.yaw,gate.pitch,gate.roll),eye=mountToWorld([2.2,1.6,-11],gate.pos,b,gate.scale);
     look(gate,V.sub(eye,gate.pos),V.mul(b[1],-150));flight.speed=0;flight.view='cockpit';updateEnvironment(0);return frame;
    }
    if(scene.subject==='Choir gate battleship'&&r.marked){
     const cap=expeditionShip('gateCapital');
     if(cap&&cap.cloak<.1){look(cap,[295,120,-200],[0,-69,0]);flight.speed=0;flight.view='cockpit';updateEnvironment(0);return frame}
    }
   }
   throw Error('Gate flight never reached '+scene.subject);
  }
  if(scene.leg==='juniperLift'){
   p.mission.liftChart=1;p.juniperFerryChart=p.juniperSurvey=1;p.port='Toledo';stationFerry(p.system);
   p.ship=U.ships.findIndex(h=>h.registry==='Anubis');p.hull=maxHull();p.shield=maxShield();
   spawnLocal();stationPage('concourse');AudioDeck.setVoice(false);launch();finishApproach();
   const s=expeditionState(),r=s.liftRun,lighter=expeditionShip('lighter'),ferry=laneRoutePort(ferryName);
   maneuver('formation',lighter);
   for(let i=0;i<7600;i++){
    updateFlight(.05);if(mode!=='flight')throw Error('Evacuation camera lost its flight');
    let subject,offset,aim;
    if(scene.subject==='Choir siege ship'&&s.phase==='run'&&r.clock>=6){subject=expeditionShip('diversion');offset=[220,92,199];aim=[0,-50,0]}
    if(scene.subject===lighter.name&&s.phase==='run'&&V.len(lighter.vel)>140){subject=lighter;offset=V.sub(mountToWorld([34,10,40],lighter.pos,V.basis(lighter.yaw,lighter.pitch),1),lighter.pos);aim=[0,-6,0]}
    if(scene.subject==='Slate Lead'&&r.relief){subject=expeditionShip('escort6-0');offset=[19,8,-20];aim=[0,-3,0]}
    if(scene.subject==='Night Ferry stern bay'&&lighter.npcPort?.phase==='approach'&&lighter.npcPort.age>1){
     subject=lighter;const berth=berthFrame(ferry);offset=V.add(V.mul(berth.axis,70),V.add(V.mul(berth.basis[0],34),V.mul(berth.basis[1],26)));aim=[0,-8,0];
    }
    if(subject){look(subject,offset,aim);flight.speed=0;flight.view='cockpit';updateEnvironment(0);return frame}
   }
   throw Error('Evacuation flight never reached '+scene.subject);
  }
  if(scene.leg==='juniperDefense'){
   p.mission.orbitChart=1;p.juniperSurvey=1;p.ship=U.ships.findIndex(q=>q.registry==='Anubis');p.hull=maxHull();p.shield=maxShield();
   p.bats=p.bots=ship().repairCapacity;const gun=U.guns.findIndex(w=>w.name==='Lucero Mk II');
   p.gun=gun;p.mounts=Array(ship().mounts).fill(gun);spawnLocal();enterFlight();
   const port=laneRoutePort('Toledo'),berth=berthFrame(port);flight.pos=V.add(berth.exit,V.mul(berth.axis,280));
   AudioDeck.setVoice(false);const s=expeditionState(),r=s.ridgeFlight;
   for(let i=0;i<1900&&(r.heavyAt==null||r.clock-r.heavyAt<2.47);i++){
    const contact=nearest(expeditionHostiles().filter(e=>e.ridgePatrol!=null&&!e.dead&&e.cloak<.2),flight.pos);
    if(contact){
     const aim=aimSolution(contact,U.guns[gun].projectileSpeed,flight.pos,false)||contact.pos,d=dist(contact.pos,flight.pos);
     pointShip(V.unit(V.sub(aim,flight.pos)));flight.throttle=d>400?1:.15;focusId=contact.id;
     renderer.cam=flightCamera(.05);if(d<U.guns[gun].range)firePrimary();
    }
    if(p.shield<maxShield()*.5&&p.bats)useSupply('bat');if(p.hull<maxHull()*.65&&p.bots)useSupply('bot');updateFlight(.05);
   }
   const heavy=expeditionShip('flagship');if(!heavy||heavy.cloak<=0||heavy.cloak>=1)throw Error('Capital cloak missed: '+JSON.stringify([mode,r.clock,s.phase,r.heavyAt,heavy?.cloak,r.heard,p.hull,radio?.line]));
   look(heavy,[295,125,240],[0,-69,0]);flight.speed=0;flight.view='cockpit';updateEnvironment(0);return frame;
  }
  if(scene.leg==='rescueHome'){
   p.zone21Survey=p.hearthSurvey=p.vigilSurvey=1;p.iversAboard=p.striderFell=true;p.wardRecorder='Kade';p.downriverBoats={escaped:[2,0],lost:[1]};
   p.mission.ferryOrigin='Texas';p.mission.prisonWing={kade:{health:860},ward:{health:810},selvedge0:{},cruiserEscort0:{}};
   p.ship=U.ships.findIndex(hull=>hull.registry==='Anubis');p.hull=maxHull();p.shield=maxShield();p.bats=p.bots=10;
   spawnLocal();enterFlight();AudioDeck.setVoice(false);const s=expeditionState(),r=s.prisonReturn;
   flight.pos=V.add(slateSurveyPoint(...recoveryMouthFix),[4500,100,0]);flight.vel=[0,0,0];
   for(let i=0;i<2200;i++){
    updateFlight(.05);
    if(s.phase==='challenge'){
     flight.throttle=1;keys.add('KeyD');if(i%240<130)keys.add('ArrowRight');else keys.delete('ArrowRight');
    }else{keys.delete('KeyD');keys.delete('ArrowRight')}
    if(p.shield<maxShield()*.5&&p.bats)useSupply('bat');if(p.hull<maxHull()*.65&&p.bots)useSupply('bot');
    if(mode==='dead')throw Error('Recovery camera ship lost');
    if(s.phase==='reveal'&&r.clock-r.revealAt>=7.8&&rescueCameraActive())return frame;
   }
   throw Error('Night Ferry did not decloak');
  }
  if(scene.leg==='rescueEscape'){
   p.prisonSurvey=1;p.port='Prison Station Mitchell';p.iversAboard=true;
   p.ship=U.ships.findIndex(hull=>hull.registry==='Anubis');p.shipyardFittings=true;p.hull=maxHull();p.shield=maxShield();p.bats=p.bots=ship().repairCapacity;
   p.mission.prisonWing=Object.fromEntries(['strider','tender','kade','ward','cruiserEscort0','cruiserEscort1','cruiserEscort2','selvedge0','selvedge1','selvedge2','selvedge3'].map(role=>[role,{}]));
   spawnLocal();stationPage('concourse');AudioDeck.setVoice(false);launch();finishApproach();
   const lead=expeditionShip('strider');maneuver('formation',lead);
   for(let i=0;i<1800&&!expeditionState().prisonEscape.secondPair;i++)updateFlight(.05);
   if(!expeditionState().prisonEscape.secondPair)throw Error('Choir pursuit never appeared');
   if(scene.gateShot){
    const run=expeditionState().prisonEscape;
    for(let i=0;i<5300;i++){
     if(run.blockedAt==null){
      if(flight.autoMode!=='formation'||getE(flight.auto)!==lead)maneuver('formation',lead);
     }else{
      // Fly a holding pattern above the battle. The pursuit follows the player.
      flight.auto=null;flight.autoMode=null;
      if(!flight.cruise&&!flight.charge&&!(p.cruiseDisabled>0))toggleCruise();
      const bearing=Math.atan2(flight.pos[2]-lead.pos[2],flight.pos[0]-lead.pos[0])+.32;
      const next=V.add(lead.pos,[4200*Math.cos(bearing),2100,4200*Math.sin(bearing)]);
      pointShip(V.unit(V.sub(next,flight.pos)));flight.throttle=1;
     }
     updateFlight(.05);
     if(mode==='dead')throw Error('Camera ship lost at the Frostline blockade');
     if(p.shield<maxShield()*.5&&p.bats)useSupply('bat');
     if(p.hull<maxHull()*.65&&p.bots)useSupply('bot');
     if(scene.gateShot==='fires'&&run.finalAt!=null&&run.clock-run.finalAt>.8){
      const tender=expeditionShip('tender'),axes=V.basis(tender.yaw,tender.pitch);
      look(tender,V.sub(mountToWorld([-118,60,-124],tender.pos,axes,1),tender.pos));
      flight.speed=0;flight.view='cockpit';return frame;
     }
     if(scene.gateShot==='ram'&&run.closeAt!=null&&run.clock-run.closeAt>.65&&rescueCameraActive())return frame;
    }
    throw Error('Missing live blockade scene '+scene.gateShot);
   }
   const axes=V.basis(lead.yaw,lead.pitch);
   look(lead,V.sub(mountToWorld([110,42,-235],lead.pos,axes,1),lead.pos));flight.view='cockpit';flight.speed=0;return frame;
  }
  if(scene.leg==='rescueShortcut'||scene.leg==='rescueFence'){
   p.vigilSurvey=p.hearthSurvey=1;p.mission.ferryOrigin='Texas';p.mission.foldCrossed=scene.leg==='rescueFence';
   const leaving=scene.leg==='rescueShortcut';if(leaving)p.port='Buffalo Base';
   spawnLocal();AudioDeck.setVoice(false);
   if(leaving){stationPage('concourse');launch();finishApproach()}
   else{enterFlight();flight.pos=rescueMouth('shortOut').pos.slice()}
   for(let i=0;i<1300;i++){
    updateFlight(.05);const s=expeditionState();
    if(leaving?s.vigilFold.clearedQuay&&s.age>=6:s.phase==='dish')break;
   }
   if(leaving){
    const lead=expeditionShip('striderFighter'),wing=expeditionShip('selvedge0');
    if(!lead||!wing||!expeditionState().vigilFold.splitAt)throw Error('Missing the departing Selvedge flight');
    const middle=V.mix(lead.pos,wing.pos,.15),axes=V.basis(lead.yaw,lead.pitch);
    flight.pos=mountToWorld([15,8,-37],middle,axes,1);pointShip(V.unit(V.sub(middle,flight.pos)));focusId=lead.id;
   }else{
    const receiver=expeditionShip('dish');if(!receiver?.arrayInstallation||!expeditionShip('battery1'))throw Error('Missing gas collector installation');
    look(receiver,[112,68,-174]);
   }
   flight.speed=0;flight.throttle=0;flight.vel=[0,0,0];flight.view='cockpit';return frame;
  }
  if(scene.leg==='rescueAmbush'){
   p.vigilSurvey=p.hearthSurvey=1;p.mission.ferryOrigin='Texas';
   spawnLocal();enterFlight();flight.pos=slateSurveyPoint(15325,50,83760);flight.throttle=0;AudioDeck.setVoice(false);
   for(let i=0;i<90;i++)updateFlight(.05);
   const picket=expeditionShip('watch0'),axis=V.unit(V.sub(rescueMouth('entry').pos,picket.pos));
   look(picket,V.add(V.mul(axis,50),[16,6,0]));flight.view='cockpit';return frame;
  }
  if(scene.leg==='rescueDeparture'){
   p.ferryCrossed=true;p.vigilSurvey=1;p.system=p.mission.system=p.mission.ferryOrigin='Texas';
   p.port=ferryName;p.campaignPorts=[{name:ferryName,system:p.system,type:'station',owner:'The Order',carrier:true}];
   spawnLocal();stationPage('concourse');AudioDeck.setVoice(false);launch();finishApproach();
   for(let i=0;i<700&&expeditionState().phase==='start';i++)updateFlight(.05);
   if(expeditionState().phase!=='course')throw Error('Kade never gave Rook the dispatch bearing');
   const leader=expeditionShip('kade'),ward=expeditionShip('ward'),center=V.mix(leader.pos,ward.pos,.5);
   const away=V.unit(V.sub(center,laneRoutePort(ferryName).pos));
   flight.pos=V.add(V.add(center,V.mul(away,185)),[0,33,0]);pointShip(V.unit(V.sub(center,flight.pos)));
   flight.vel=[0,0,0];flight.throttle=0;focusId=leader.id;flight.view='cockpit';return frame;
  }
  if(scene.leg==='cellHome'){
   p.juniperSurvey=1;p.mission.lairChart=1;p.mission.colonyWing=true;p.cellCustody='Rook';
   p.ship=U.ships.findIndex(q=>q.registry==='Anubis');p.hull=maxHull();p.shield=maxShield();
   spawnLocal();enterFlight();AudioDeck.setVoice(false);
   const aperture=cellPortal();placeJumpArrival({e:aperture,previous:aperture.destination,axis:[0,0,1]});
   for(let i=0;i<130;i++)updateFlight(.05);
   const watch=expeditionShip('colony-0-0');
   if(!watch||watch.name!==scene.subject||watch.cloak!==0||colonyFoes().length!==25)throw Error('Juniper ambush did not reveal its gunboat');
   look(watch,[79,45,-102],[0,-21,0]);flight.speed=0;flight.view='cockpit';updateEnvironment(0);return frame;
  }
  if(scene.leg==='cellRaid'&&scene.phase==='core'){
   // Load a pilot at the inner-airlock save, then fly the actual collection bearing.
   p.mission.lairChart=1;p.mission.ferryClear=true;p.ship=U.ships.findIndex(q=>q.registry==='Anubis');p.hull=maxHull();p.shield=maxShield();
   p.mission.expeditionState={leg:'cellRaid',phase:'lip',age:0,ships:{},lost:['feed0','feed1','feed2'],heard:[],timeLeft:380,
    plasmaWatch:{clock:217,foldAt:45,contactAt:110,revealAt:120,shieldsDown:199,heard:Object.keys(plasmaCallSeconds),calls:[]}};
   spawnLocal();enterFlight();AudioDeck.setVoice(false);flight.pos=lairObjective().pos.slice();
   for(let i=0;i<200&&lairState().phase!=='passage';i++)updateFlight(.05);
   for(let i=0;i<120&&lairState().plasmaWatch.lock;i++)updateFlight(.05);
   if(!inLairCore())throw Error('The pilot did not cross the upper airlock');
   maneuver('goto',lairObjective());
   for(let i=0;i<2300&&lairState().phase!=='core';i++)updateFlight(.05);
   const cell=lairObjective();if(!cell?.lairCell||!inLairCore())throw Error('The cell cradle did not release the core');
   maneuver('goto',cell);
   for(let i=0;i<2400&&dist(tractorOrigin(),cell.pos)>356;i++)updateFlight(1/60);
   if(dist(tractorOrigin(),cell.pos)>356)throw Error('The pilot did not reach the tractor pass');
   flight.view='cockpit';keyFlight('KeyB',{});
   for(let i=0;i<40&&cell.tractor?.haul==null;i++)updateFlight(1/60);
   if(!cell.tractor||cell.tractor.haul==null||p.cellCustody==='Rook')throw Error('The power cell is not on the tractor beam');
   updateFlight(1/60);return frame;
  }
  if(scene.leg==='cellRaid'&&scene.phase==='feeds'){
   p.mission.lairChart=1;p.ship=U.ships.findIndex(q=>q.registry==='Anubis');p.hull=maxHull();p.shield=maxShield();
   stationFerry(p.system);spawnLocal();enterFlight();AudioDeck.setVoice(false);
   flight.pos=V.add(cellDrop(),[0,110,190]);flight.vel=[0,0,0];
   for(let i=0;i<5500&&lairState().phase!=='feeds';i++){
    const s=lairState();
    if(s.phase==='approach'&&p.mission.ferryClear&&s.plasmaWatch.contactAt==null&&!flight.auto)maneuver('goto',lairObjective());
    updateFlight(.05);
   }
   if(lairState().phase!=='feeds'||!lairFoes('feed').length||!isHostile(expeditionShip('shellPlatform6')))throw Error('Lair defenses did not awaken');
   const feed=lairFoes('feed')[0],out=V.unit(V.sub(feed.pos,lairCenter));
   look(feed,V.add(V.mul(out,550),[0,270,0]));updateEnvironment(0);return frame;
  }
  if(p.chapter===12)p.mission.sphereRevision=1;
  spawnLocal();enterFlight();
  if(scene.kilnArrival){
   const s=p.mission.assault;
   Object.assign(s,{approach:'base',engaged:true,down:[0,1]});
   Object.assign(s.rally,{age:54,baseAt:28,heard:3,sighted:true,contact:true,launchAt:55});
   buildStage(false);
   for(let i=0;i<22;i++)updateFlight(.05);
   if(!depotRallyShip(3)?.depotTube||world.filter(e=>e.depotFlight!=null&&!e.dead).length!==5)throw Error('Kiln failed to meet Slate at the depot');
  }
  if(scene.depotBattery){
   const s=p.mission.assault;
   Object.assign(s,{approach:'base',engaged:true});
   Object.assign(s.rally,{sighted:true,contact:true,heard:3,baseAt:0,age:4});
   buildStage(false);
  }
  if(scene.depot){
   const s=p.mission.assault;
   if(!s.rally.surveyed)throw Error('The depot capture needs the current strike');
   Object.assign(s,{approach:'base',engaged:true,inbound:true,runTime:18.2,down:[0,1,2,3,4,5]});
   Object.assign(s.rally,{age:63,baseAt:27,sighted:true,heard:3,contact:true,relief:true,runJoined:true});
   if(s.rally.wings){
    s.rally.wings.lastSlot=12;s.rally.wings.nextLaunch=s.rally.age+7;
    s.down=Array.from({length:13},(_,i)=>i);
   }
   buildStage(false);
  }
  if(scene.tender){
   const prison=def.steps.find(s=>s.prison),center=patrolAnchor(prison);
   p.mission.patrol={ships:{},transport:{pos:center,health:73},sweepTime:45,reportTime:18,repairCalled:true};
   buildStage(false);
   for(let i=0;i<2000&&!p.mission.patrol.repairTime;i++)for(const actor of world.filter(e=>e.patrolRole))movePatrolActor(actor,.05);
  }
  if(scene.leg==='kesselFerry'&&scene.phase){
   AudioDeck.setVoice(false);
   // Run the ambush and its radio exchange so both hulls, weapons and shutters share the live clock.
   for(let i=0;i<2100&&(expeditionState().phase!==scene.phase||expeditionState().age<(scene.age||0));i++)updateFlight(.05);
   if(expeditionState().phase!==scene.phase)throw Error('The extraction never reached '+scene.phase);
  }else if(scene.phase){const state=expeditionState();state.phase=scene.phase;state.age=scene.age||0;buildStage(false)}
  const subject=scene.tender?patrolActor('tender'):scene.subject?world.find(e=>!e.dead&&e.name===scene.subject):obj();
  if(scene.leg==='kesselFerry'&&scene.phase==='berth'){
   const port=kesselBerth(),b=berthFrame(port);
   flight.pos=mountToWorld([75,31,385],b.mouth,b.basis,1);flight.vel=[0,0,0];flight.throttle=0;flight.speed=0;
   pointShip(V.unit(V.sub(b.mouth,flight.pos)));focusId=port.id;
   for(let i=0;i<650&&!expeditionShip('otto')?.npcPort;i++)updateFlight(.05);
   for(let i=0;i<30;i++)updateFlight(.05);
  }else if(scene.depot){
   // The wide broadcast uses its own fixed camera. Keep Rook outside the strike flight's path.
   look(subject,scene.offset);
   // Reach the station through an ordinary torpedo launched by Kiln's surviving crew.
   let torpedo;
   for(let i=0;i<180&&!torpedo;i++){
    updateFlight(.05);torpedo=bolts.find(b=>b.depotTorpedo&&b.age<b.ttl);
   }
   if(!torpedo)throw Error('Kiln never released its torpedo');
   for(let i=0;i<120&&dist(torpedo.pos,subject.pos)>125&&torpedo.age<torpedo.ttl;i++)updateFlight(.05);
   if(p.mission.assault.rally.impactAt!=null)throw Error('The shot began after torpedo impact');
   if(!scene.motion){
    for(let i=0;i<240&&(p.mission.assault.rally.fuseEvents||0)<3;i++)updateFlight(.05);
    if(!depotCameraActive()||subject.dead)throw Error('The depot camera missed the burning station '+JSON.stringify({impact:p.mission.assault.rally.impactAt,age:p.mission.assault.rally.age,miss:dist(torpedo.pos,subject.pos),expired:torpedo.age>=torpedo.ttl,manual:p.mission.assault.rally.manualCamera,live:!subject.dead,stage:step()?.kind,system:p.system,assigned:p.mission.system}));
   }
  }else if(scene.foundryCasualty){
   const lead=world.find(e=>e.convoy),state=p.mission.convoy,ring=lead?.rings[1];
   if(!subject||!ring||state.stage!=='kill')throw Error('Missing Rowan and her ambush flight');
   advanceFoundryConvoy(lead,20);
   const basis=V.basis(lead.yaw,lead.pitch);
   look(subject,mountToWorld([-84,42,-45],[0,0,0],basis,1),V.mul(basis[1],-10));
   // Resume the convoy one impact short of the original trailer-loss condition.
   // The last bolt still has to fly through the game and strike the actual pod.
   state.rowanHits=59;
   const shooter=world.find(e=>e.ambushSlot===4),spec=U.guns[shooter.gunIndex];
   const aim=mountToWorld([-.57,-.06,.04],subject.pos,basis,subject.scale);
   launchBolt(V.sub(aim,V.mul(basis[0],spec.projectileSpeed*.60)),V.mul(basis[0],spec.projectileSpeed),
     {source:shooter.id,who:'enemy',victim:subject.id,weaponKind:spec.kind,weaponIndex:shooter.gunIndex,damage:spec.damage,col:spec.color,ttl:1});
  }else if(scene.kilnArrival){
   const axes=V.basis(subject.yaw,subject.pitch,subject.roll);
   look(subject,mountToWorld([-22,-12,27],[0,0,0],axes,1));
  }else if(scene.depotBattery){
   look(subject,scene.offset,[0,-8,0]);
   if(!subject.foundryBattery||npcWeaponMounts(subject).length!==4)throw Error('Missing west battery or its gun crews');
   for(let i=0;i<36;i++)updateFlight(.05);
   scanShip(subject);
   if(subject.scanReport.weapons.length!==4)throw Error('West battery scan lost a turret');
  }else if(subject?.prisonBatteries){
   if(npcWeaponMounts(subject).length!==5||vesselHullMesh(subject)!==Landmarks.prisonTransport())throw Error('Missing Cinder pressure hull or gun crew');
   for(let i=0;i<260;i++)updateFlight(.05);
   if(!(p.mission.intercept?.age>=12))throw Error('Cinder never reached the third smoke outlet');
   const basis=V.basis(subject.yaw,subject.pitch);
   look(subject,mountToWorld([119,47,-62],[0,0,0],basis,1),V.mul(basis[1],-10));
  }else if(subject?.convoy&&subject.freighters){
   const seats=subject.freighters.map(e=>vesselHullMesh(e).podSeats?.length);
   if(seats.join()!=='4,2,2'||npcWeaponMounts(subject).length!==5)throw Error('Missing Foundry convoy pods or turrets');
   const basis=V.basis(subject.yaw,subject.pitch),eye=mountToWorld([68,29,62],subject.pos,basis,1);
   look(subject,V.sub(eye,subject.pos),mountToWorld([0,-12,-9],[0,0,0],basis,1));
  }else look(subject,scene.offset||[42,21,-Math.max(110,subject?.r*3||0)]);
  flight.view=scene.view||'cockpit';return frame;
 }
 if(scene.job){
  let offer;
  for(boardSeed=0;boardSeed<1500;boardSeed++){
   offer=jobs().find(job=>job.kind===scene.job&&(!scene.criticalParcel||job.steps[0].criticalId)&&(!scene.title||job.title===scene.title));
   if(offer)break;
  }
  if(!offer)throw Error('Missing board offer '+scene.job);
  if(scene.board){
   stationPage('dispatch');
   const card=[...ui.querySelectorAll('.card')].find(item=>DisplayNames.text(item.querySelector('h3')?.textContent||'')===DisplayNames.text(offer.title));
   if(!card)throw Error('The displayed commission board has no listing for '+offer.title);
   card.querySelector('[data-action^="commission:"]').click();
   const detail=ui.querySelector('.commission-brief');
   if(!detail||DisplayNames.text(detail.querySelector('h2').textContent)!==DisplayNames.text(offer.title)||!detail.textContent.includes(num(offer.reward)))throw Error('Signed terms missing from the commission briefing');
   return ()=>{};
  }
  startMission('job',0,offer);if(flight.sequence)finishApproach();p.port=null;p.system=p.mission.system;spawnLocal();enterFlight();
  if(scene.criticalParcel){
   const st=step(),name=recoveryItem(st);p.cargo.Water=holdSize();
   look(obj(),[0,0,-280]);scanTarget();
   look(obj(),[0,0,-1650]);updateRecovery(.1);
   const carrier=obj();look(carrier,[0,0,-300]);scanTarget();
   hurt(carrier,1,carrier.shield+1,'emp');
   hail();const parcel=obj();
   if(!parcel?.criticalId||parcel.criticalId!==st.criticalId)throw Error('Carrier failed to surrender '+name);
   updateRecovery(5);look(parcel,[5,3,-18],[0,-2.6,0]);flight.view='cockpit';
   if(scene.criticalParcel==='notebook'){
    collect(true);
    for(let i=0;i<180&&!parcel.dead&&parcel.tractor;i++)updateFlight(1/60);
    if(p.mission.recovery.phase!=='return'||load()!==holdSize())throw Error('Failed to secure '+name+' through the tractor');
    doAction('notebook');notebookGroup='consignment';notebookChoice=JSON.stringify(['consignment',['critical',name]]);notebookPage();
    return ()=>viewerFrame(.016);
   }
   return frame;
  }
  if(scene.jobPhase){p.mission[scene.state].phase=scene.jobPhase;buildStage(false)}
  const subject=scene.state==='strike'?strikeActor('core'):obj();
  if(!subject)throw Error('No objective for '+offer.title);
  look(subject,scene.offset||[32,16,-100]);flight.view=scene.view||'cockpit';
  if(scene.trial){
   const state=p.mission.trial;flight.pos=state.grid.slice();flight.speed=0;
   for(let i=0;i<600&&state.phase!=='lap';i++)updateFlight(1/60);
   if(state.phase!=='lap')throw Error('Timing grid did not release the pilot');
   const gate=world.find(e=>e.trialGate===0);look(gate,V.mul(gate.gateAxis,-270));
  }
  return frame;
 }
 p.port=null;spawnLocal();enterFlight();
 if(scene.turret){
  p.ship=7;p.mounts=[0,0,0];p.turretMounts=Array(5).fill(U.guns.findIndex(g=>g.turret&&!g.beam));p.hull=maxHull();p.shield=maxShield();
  spawnLocal();enterFlight();flight.view='turret';flight.weaponPanel=true;flight.turretYaw=0;flight.turretPitch=0;updatePlayerEquipment(1);return frame;
 }
 if(scene.weapon){
  const enemy=makeEnemy(V.add(flight.pos,[0,0,155]));focusId=enemy.id;
  look(enemy,[0,0,-155]);enemy.yaw=Math.PI;enemy.pitch=0;frame();
  if(scene.weapon==='emp'){
   const index=U.secondaries.findIndex(s=>s.registry==='Eraser');p.secondary=index;p.launcherOwned.push(index);
   enemy.shield=enemy.maxShield=140;secondary();
   const shot=bolts.find(b=>b.missileKind==='emp');if(!shot)throw Error('EMP failed to launch');
   // The Eraser accelerates after leaving its rack. Run its real motor and
   // collision path until contact or the end of this round's service life.
   const steps=Math.ceil(shot.ttl*120);
   for(let i=0;i<steps&&shot.age<shot.ttl;i++)updateProjectile(shot,1/120);
   const pulse=eventsFX.find(e=>e.type==='emp');
   if(!pulse||enemy.shield>=enemy.maxShield)throw Error('Eraser expired without striking the shield at '+Math.round(dist(shot.pos,enemy.pos))+' m');
   for(let i=0;i<10;i++)updateFlight(1/120);
   look(enemy,[14,5,-72]);flight.view='cockpit';return frame;
  }
  if(scene.weapon==='missile'){secondary();if(flight.missileCD<=0)throw Error('Missile failed to launch')}
  else{
   const beam=U.guns.findIndex(g=>g.beam&&!g.turret);
   if(scene.weapon==='enemy'){enemy.gunIndex=beam;fireNpcGuns(enemy,V.unit(V.sub(flight.pos,enemy.pos)),0)}
   else{p.ship=U.ships.findIndex(h=>h.weaponClass>=U.guns[beam].tier&&h.mounts>0);p.mounts=[beam];p.gun=beam;flight.energy=1000;updatePlayerEquipment(1);firePrimary('0')}
   if(!beamShots.length)throw Error('Missing live beam');flight.view='chase';
  }
  return frame;
 }
 if(scene.hostile){
  const enemy=makeEnemy(V.add(flight.pos,[8,2,72]));look(enemy,[11,4,-56]);frame();openTargetStatus(enemy.id);
  ui.querySelector('[data-action="contactscan:'+enemy.id+'"]').click();
  if(!enemy.scanReport)throw Error('Unscanned interceptor');
  if(scene.hostile==='scan')return ()=>{};
  ui.querySelector('.status-pin:not(:disabled)').click();return frame;
 }
 if(scene.map){
  flight.pos=V.add(flight.pos,scene.deep?[58210,-7000,21900]:[0,0,0]);
  chart.level='local';const waypoint=createWaypoint(V.add(flight.pos,[1800,0,5400]));plotLocalCourse(waypoint);mapPage();
  if(scene.deep)navigationAction('navship');return paintChart;
 }
 if(scene.controls==='saves'){
  doAction('pause');doAction('saves');
  $('#saveName').value='Outbound from '+DisplayNames.text(at);
  doAction('savepilot');
  const row=namedPilotSaves()[0];
  if(!row?.pilot.loc||!ui.innerHTML.includes('loadpilot:'+row.id))throw Error('Missing in-flight checkpoint');
  return ()=>{};
 }
 const body=scene.subject==='hole'?world.find(e=>e.kind==='hole'):scene.subject==='wreck'?world.find(e=>e.kind==='wreck'):laneRoutePort(scene.subject||at);
 if(scene.repairQuay){
  if(!body.badlandsQuay)throw Error('Missing Badlands repair quay');
  const b=berthFrame(body);flight.pos=mountToWorld([-82,54,244],b.mouth,b.basis,1);
  pointShip(V.unit(V.sub(mountToWorld([4,-10,12],b.mouth,b.basis,1),flight.pos)));
  flight.vel=[0,0,0];flight.throttle=0;focusId=body.id;flight.view='cockpit';return frame;
 }
 look(body,scene.offset||[32,25,-Math.max(115,body.r*2.8)]);
 flight.view=scene.view||'cockpit';
 if(scene.controls==='strafe'){
  keys.add('KeyD');updateFlight(.06);keys.delete('KeyD');
  if(flight.sideThrust<.5||!shipMesh(ship().model).maneuverPorts)throw Error('Missing active lateral jets');
 }
 if(scene.controls==='boost'){
  if(flight.view==='turret'){flight.turretYaw=.7;flight.turretPitch=.52;}
  keys.add('Tab');for(let i=0;i<70;i++)updateFlight(1/120);
  if(!flight.boost||flight.thruster>=100)throw Error('The preview pilot did not engage the afterburner');
 }
 if(scene.controls==='tractor'){
  p.cargo['Scrap Metal']=1;
  const salvage=ejectCommodity('Scrap Metal',1),start=salvage.pos.slice();
  flight.pos=V.sub(start,mountToWorld([42,18,56],[0,0,0],flight.direction,1));
  focusId=salvage.id;collect(true);
  for(let i=0;i<42;i++)updateFlight(1/120);
  if(!flight.tractorTargets?.has(salvage)||!(salvage.tractor?.haul>0&&salvage.tractor.haul<1)||dist(start,salvage.pos)<1)
   throw Error('Recovery frame requires a moving cargo pod on the live tractor beam');
 }
 return frame;
}
