'use strict';
const pilotControls=[
 ['manual','Free flight','Esc','LB + ←','Take the controls'],
 ['goto','Go To','F2','LB + ↑','Approach and hold at the selected contact'],
 ['dock','Dock','F3','LB + ↓','Request docking or transit'],
 ['wing','Formation','F4','LB + →','Match the selected ship’s course'],
 ['cruise','Cruise','C','L3','Charge or disengage the cruise engines'],
 ['mouse','Mouse flight','Space',null,'Switch between free aim and continuous mouse steering']
];
function maneuverStrip(){
 return '<div class="maneuvers" role="group" aria-label="Flight modes">'+pilotControls.map(([id,label,key,,help])=>
  '<button type="button" data-action="hud'+id+'" data-mode="'+id+'" title="'+esc(help)+'" aria-label="'+esc(label)+'" aria-pressed="false"><i class="flight-glyph" aria-hidden="true"></i><span>'+label+'</span><kbd>'+esc(flightHint(key,true))+'</kbd></button>').join('')+'</div>'+
  '<div id="laneRelease" hidden><div><small>Lane disrupted · Manual flight</small><strong></strong></div>'+
  '<button data-action="resumecourse">Replot</button><button data-action="dropcourse" aria-label="Dismiss interrupted route">×</button></div>';
}
// Mission records keep the request across Continue. Resolve its current physical
// endpoint only while that order is pending; a rebuilt world has different IDs.
const expeditionDockOrders=[
 ['homeFlight',()=>greyhavenEscortRing(false)],
 ['vigilDeparture',()=>rescuePortal()],['vigilFold',()=>rescuePortal()],
 ['vigilAmbush',()=>laneRoutePort('Buffalo Base')],['prisonArrival',()=>laneRoutePort('Prison Station Mitchell')],
 ['prisonReturn',()=>laneRoutePort(ferryName)],
 ['driftBlockade',s=>s.driftBlockade.waiting==='berth'?laneRoutePort('Glasgow Outpost'):krellPortal()],
 ['fieldDeparture',()=>krellPortal()],['coastGuide',()=>krellPortal()],
 ['cedarFlight',()=>krellLane()],['hollowFlight',()=>krellPort()],['verdantApproach',()=>krellPort()],['azureFlight',()=>krellPort()],
 ['serpentFlight',()=>yardPortal()],['heronEscort',()=>yardPortal()],['archDeparture',()=>archPortal()],
 ['cedarEscort',s=>s.leg==='archReturn'?yardPort():archPortal()],
 ['veilDeparture',()=>kesselPortal()],['veilFleet',()=>kesselPortal()],['forgeConvoy',()=>kesselBerth()],
 ['forgeSortie',()=>forgeEscapeHole()],['tidalFlight',()=>kesselBerth()]
];
function heldDockOrder(){
 const m=p?.mission;if(!m)return null;
 const s=m.expeditionState;
 if(s){
  if(s.vigilArray?.requested&&s.phase==='codes')return {record:s.vigilArray,key:'requested',target:rescueGate()};
  for(let i=0;i<expeditionDockOrders.length;i++){
   const entry=expeditionDockOrders[i],record=s[entry[0]];
   if(record?.waiting)return {record,key:'waiting',target:entry[1](s)};
  }
 }
 if(m.escapeFlight?.academyRun?.pendingDock)return {record:m.escapeFlight.academyRun,key:'pendingDock',target:escapeLane(escapeRoutes[1])};
 if(m.outlaw?.ice?.waiting)return {record:m.outlaw.ice,key:'waiting',target:laneRoutePort('Mactan Base')};
 if(m.outlaw?.collector?.waiting)return {record:m.outlaw.collector,key:'waiting',target:surveyGate('Magellan')};
 if(flight.gateQueued&&m.bellFlight?.windowEntry&&step()?.bellFlight==='convoy')
  return {record:flight,key:'gateQueued',target:bellHole()};
 if(flight.gateQueued&&step()?.kind==='crossing')return {record:flight,key:'gateQueued',target:world.find(ashbyCrossing)};
 if(!flight.berthQueued)return null;
 const st=step();let target;
 if(st?.barrera||st?.stationDefense)target=defenseStation();
 else if(st?.kind==='custody')target=receivingShip();
 else if(st?.escapeFlight)target=laneRoutePort('Beckford Research Station');
 else if(st?.kind==='returnPatrol')target=returnPorts().moon;
 else if(wagerIsRunning())target=laneRoutePort('Battleship Wager');
 return target?{record:flight,key:'berthQueued',target}:null;
}
// Early missions keep their docking flags on the live ship. The later
// expedition holds already live in the saved mission itself.
function savedFlightDock(){
 if(!flight.gateQueued&&!flight.berthQueued)return {};
 const hold=heldDockOrder(),m=p.mission;
 if(hold?.record!==flight||!hold.target)return {};
 return {queuedDock:{source:m.source,index:m.index,step:m.step,system:p.system,key:hold.key,name:hold.target.name}};
}
function restoreFlightDock(saved){
 const m=p.mission;
 if(!saved||!m||mode!=='flight'||flight.sequence||transit||p.system!==saved.system||
    m.step!==saved.step||m.index!==saved.index||m.source!==saved.source||
    (saved.key!=='gateQueued'&&saved.key!=='berthQueued'))return;
 const prior=flight[saved.key];
 flight[saved.key]=true;
 if(heldDockOrder()?.target?.name!==saved.name)flight[saved.key]=prior;
}
function currentManeuver(hold=heldDockOrder()){
 const s=p.mission?.expeditionState,outer=s?.outerFlight;
 // A reload drops the approach course but keeps the request. Dock must then
 // resume the approach. It must not cancel an order the helm is not flying.
 const cleared=outer?.dockRequested&&(s.phase!=='cross'||outerLockTarget(getE(flight.auto)));
 if(flight.sequence||outer?.lock||cleared||hold)return 'dock';
 if(transit)return transit.formation?'wing':'dock';
 const ship=flight.auto!=null&&getE(flight.auto);if(!ship)return 'manual';
 if(flight.autoMode==='formation')return 'wing';
 if(flight.autoMode==='dock'||flight.autoMode==='use'&&['station','planet','gate','hole','lane'].includes(ship.kind))return 'dock';
 return 'goto';
}
function selectedManeuverTarget(id,selection,hold){
 if(!selection)return true;
 // Marking a raider leaves the escort slot engaged. F4 can release that
 // slot without making the pilot select the transport and lose the mark.
 // A pursuer can appear on the orders panel before its cloak drops.
 // Allow disengagement even then, without granting a tracking lock.
 if(id==='wing'&&(selection.kind==='enemy'||isHostile(selection)||
    selection.passageFoe&&p?.mission?.passage?.phase==='fight'))return true;
 if(id==='dock'&&hold)return selection===hold.target;
 return selection.id===flight.auto||id==='dock'&&outerLockTarget(selection);
}
// Tracking belongs to a pilot's explicit order. A plotted route, a change
// of target or a mission marker must never start another pursuit.
function canTrackContact(e){
 return !!(e?.vel&&!(e.cloak>=.99)&&sensorVisible(e)&&(
  e.kind==='rock'&&e.miningDrifter||isFlightVessel(e)&&!e.foundryWreck&&isHostile(e)));
}
function canFollowContact(e,holding=false){
 return !!(e?.vel&&['traffic','escort','racer'].includes(e.kind)&&isFlightVessel(e)&&!guildMoor(e)&&!isHostile(e)&&(holding||V.len(e.vel)>3));
}
function approachLabel(selection){
 if(flight.autoMode==='track'&&flight.auto!=null&&(!selection||selection.id===flight.auto))return 'Release';
 if(canTrackContact(selection))return 'Track';
 if(flight.autoMode==='goto'&&flight.auto!=null&&flight.followContact===flight.auto&&(!selection||selection.id===flight.auto))return 'Release';
 return canFollowContact(selection)?'Follow':'Go To';
}
function pilotControlState(id,selection,active,hold=heldDockOrder()){
 const independent=id==='cruise'||id==='mouse';
 // Go To and Track share F2. When an approaching ship turns hostile,
 // the newly offered Track command is still off until the pilot asks.
 const offerTrack=id==='goto'&&flight.autoMode==='goto'&&selection?.id===flight.auto&&canTrackContact(selection);
 const selected=id==='mouse'?flight.mouseFlight:id==='cruise'?!!(flight.cruise||flight.charge>0):id===active&&!offerTrack;
 const locked=!!warp||!!flight.sequence||!!transit&&!transit.lane;
 let available=!locked||id==='manual'&&(!!transit?.arrivalOrder||pendingCourier());
 const cancelling=selected&&selectedManeuverTarget(id,selection,hold);
 if(available&&transit)available=id==='manual'||selected&&!independent;
 else if(available&&id==='cruise')available=!p.cruiseDisabled;
 else if(available&&id==='mouse')available=flight.view!=='turret';
 else if(available&&!cancelling&&!independent&&id!=='manual'){
  available=!!selection&&!selection.dead&&!selection.docked;
  if(available&&id==='goto'&&outerSphereActive()&&!canTrackContact(selection))available=false;
  if(available&&id==='dock'&&outerLockTarget(selection)){
   const s=p.mission?.expeditionState;available=s?.phase==='cross'||s?.outerFlight?.cutAt!=null;
  }
  else if(available&&id==='dock')available=!selection.gasGiant&&!selection.uninhabited&&(guildMoor(selection)||isGasRefinery(selection)?dockingAllowed(selection):['station','planet','lane','gate','hole'].includes(selection.kind));
  if(available&&id==='wing'&&lanternSoloFlight())return {selected:false,available:false};
  if(available&&id==='wing')available=!isWalkerRig(selection)&&!selection.shelfBattery&&['traffic','escort','racer'].includes(selection.kind)&&!isHostile(selection);
 }
 return {selected,available,breaking:id==='wing'&&available&&cancelling};
}
function updateManeuverStrip(){
 const panel=ui.querySelector('#laneRelease');
 if(panel){
  const dest=releasedDestination();
  if(panel.hidden===!!dest)panel.hidden=!dest;
  if(dest&&panel.dataset.route!==String(dest.id)){
   panel.dataset.route=String(dest.id);
   panel.querySelector('strong').textContent=DisplayNames.text(dest.name);
   panel.querySelector('[data-action="resumecourse"]').textContent=flight.releasedCourse.requestDock?
    (dest.destination?'Replot + jump':'Replot + dock'):'Replot';
  }
 }
 const hold=heldDockOrder(),active=currentManeuver(hold),selection=target(),buttons=ui.querySelectorAll('.maneuvers button');
 for(let i=0;i<buttons.length;i++){
  const button=buttons[i],[id,,key,pad]=pilotControls[i],state=pilotControlState(id,selection,active,hold);
  button.disabled=!state.available;button.setAttribute('aria-pressed',String(state.selected));
  if(id==='manual'){
   const label=transit?.arrivalOrder?'Cancel course':pendingCourier()?'Leave courier':pilotControls[i][1],span=button.querySelector('span');
   if(span&&span.textContent!==label){span.textContent=label;button.setAttribute('aria-label',label)}
   const hint=transit?.arrivalOrder?'Cancel the course after transit':pendingCourier()?'Fly manually after the crossing':pilotControls[i][4];
   if(button.title!==hint)button.title=hint;
  }
  if(id==='goto'){
   const label=approachLabel(selection),span=button.querySelector('span');
   if(span&&span.textContent!==label){span.textContent=label;button.setAttribute('aria-label',label)}
   const hint=label==='Track'?(selection?.miningDrifter?'Brake and turn toward the cyan lead circle':outerSphereActive()?'Brake and face the attacker without crossing the trench':'Follow this ship through a close pass'):label==='Follow'?'Match speed and hold astern':label==='Release'?'Release the contact and fly manually':pilotControls[i][4];
   if(button.title!==hint)button.title=hint;
  }
  if(id==='wing'){
   const {breaking}=state;
   const label=breaking?'Break':pilotControls[i][1],span=button.querySelector('span');
   if(span&&span.textContent!==label){span.textContent=label;button.setAttribute('aria-label',breaking?'Break formation':label)}
   const hint=breaking?'Break formation and keep the target':pilotControls[i][4];
   if(button.title!==hint)button.title=hint;
  }
  const shortcut=stick.active&&pad?pad:flightHint(key,true),kbd=button.querySelector('kbd');if(kbd.textContent!==shortcut)kbd.textContent=shortcut;
 }
}
function pilotCommand(id){
 if(mode!=='flight')return;
 const hold=heldDockOrder(),active=currentManeuver(hold),selection=target(),state=pilotControlState(id,selection,active,hold),noticed=flight.deckNotice;
 if(!state.available){
  if(id==='cruise'&&p.cruiseDisabled&&!transit)toggleCruise();
  else if(!transitHasHelm())notify(id==='wing'?passageRefusal(selection)||'Select a friendly ship to join formation.':id==='dock'?'Select a port, gate or lane to dock.':id==='goto'?'Select a contact first.':'Flight control unavailable');
  return;
 }
 if(id==='mouse'){flight.mouseFlight=!flight.mouseFlight;notify(flight.mouseFlight?'Mouse flight enabled':'Free aim enabled')}
 else if(id==='cruise')toggleCruise();
 else if(id==='manual'||state.selected&&(transit||selectedManeuverTarget(id,selection,hold)))manualFlight();
 else maneuver(id==='wing'?'formation':id==='goto'&&canTrackContact(selection)?'track':id,selection);
 // Remember a refused berth, and why, so the plate stops asking for it.
 if(id==='dock'&&mode==='flight'&&!state.selected&&selection&&flight.auto!==selection.id&&!flight.sequence&&!transit&&!flight.dockingWait&&!heldDockOrder()&&currentManeuver()!=='dock')
  flight.dockRefused={id:selection.id,at:simTime,why:flight.deckNotice!==noticed?flight.deckNotice?.text:''};
 if(mode==='flight')updateManeuverStrip();
}
function drawSteeringCue(g,w,h){
 if(!flight.mouseFlight||stick.active||!mouse.inside||flight.auto||transit||flight.view==='turret')return;
 const x=w*.5,y=h*.5,dx=mouse.x*x,dy=mouse.y*y,len=Math.hypot(dx,dy);if(len<20)return;
 g.save();g.lineWidth=1;g.strokeStyle='#98e1ce99';g.beginPath();g.arc(x,y,4,0,Math.PI*2);
 g.moveTo(x+dx*7/len,y+dy*7/len);g.lineTo(x+dx*(1-14/len),y+dy*(1-14/len));g.stroke();g.restore();
}

function drawManeuverDirector(w,h,g=pen){
 const hold=heldDockOrder(),e=transit?.e||hold?.target||(flight.auto!=null&&getE(flight.auto));if(!e||transit?.lane||jumpPresentation()?.opacity>.1)return;
 const active=currentManeuver(hold);let point=e.pos;
 // Show the actual detour or moving slot rather than the centre of a
 // hull the helm is steering around. Transit owns its own capture cue.
 const cue=flight.director;
 if(!transit&&!hold&&cue&&cue.id===e.id&&cue.mode===flight.autoMode)point=cue.point;
 else if(active==='wing'){
  const basis=V.basis(e.yaw,e.pitch,e.roll);point=mountToWorld(e.evacTransport?surveyEscortOffset:leadingAlpha(e)?alphaEscortOffset:[-36,0,-54],e.pos,basis,1);
 }else if(transit?.entry&&transit.age<transit.align)point=transit.pre;
 else point=navigationPoint(e);
 const projection=renderer.project(point);if(projection.z<1||projection.x<.04||projection.x>.96||projection.y<.1||projection.y>.9)return;
 const x=projection.x*w,y=projection.y*h;g.save();g.translate(x,y);g.lineWidth=1.7;
 g.strokeStyle='#ffcd8b';g.shadowColor='#102028';g.shadowBlur=3;g.beginPath();
 for(const side of [-1,1]){
  g.moveTo(side*17,-7);g.lineTo(side*11,0);g.lineTo(side*17,7);
 }
 g.stroke();g.restore();
}
