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
  '<button type="button" data-action="hud'+id+'" data-mode="'+id+'" title="'+esc(help)+'" aria-label="'+esc(label)+'" aria-pressed="false"><i class="flight-glyph" aria-hidden="true"></i><span>'+label+'</span><kbd>'+key+'</kbd></button>').join('')+'</div>';
}
function frostlineDockHold(){
 const s=p.mission?.expeditionState;
 if(s?.prisonArrival?.waiting)return laneRoutePort('Prison Station Mitchell');
 if(s?.vigilArray?.requested&&s.phase==='codes')return rescueGate();
 return null;
}
function currentManeuver(){
 if(flight.sequence||p.mission?.expeditionState?.outerFlight?.lock||p.mission?.expeditionState?.outerFlight?.dockRequested||frostlineDockHold())return 'dock';
 if(transit)return transit.formation?'wing':'dock';
 const ship=flight.auto!=null&&getE(flight.auto);if(!ship)return 'manual';
 if(flight.autoMode==='formation')return 'wing';
 if(flight.autoMode==='dock'||flight.autoMode==='use'&&['station','planet','gate','hole','lane'].includes(ship.kind))return 'dock';
 return 'goto';
}
function pilotControlState(id,selection,active){
 const independent=id==='cruise'||id==='mouse';
 const selected=id==='mouse'?flight.mouseFlight:id==='cruise'?!!(flight.cruise||flight.charge>0):id===active;
 const locked=!!warp||!!flight.sequence||!!transit&&!transit.lane;
 let available=!locked;
 const cancelling=selected&&(!selection||selection.id===flight.auto||id==='dock'&&selection===frostlineDockHold());
 if(available&&transit)available=id==='manual'||selected&&!independent;
 else if(available&&id==='cruise')available=!p.cruiseDisabled;
 else if(available&&id==='mouse')available=flight.view!=='turret';
 else if(available&&!cancelling&&!independent&&id!=='manual'){
  available=!!selection&&!selection.dead&&!selection.docked;
  if(available&&id==='goto'&&outerSphereActive())available=false;
  if(available&&id==='dock'&&outerLockTarget(selection)){
   const s=p.mission?.expeditionState;available=s?.phase==='cross'||s?.outerFlight?.cutAt!=null;
  }
  else if(available&&id==='dock')available=!selection.gasGiant&&!selection.uninhabited&&(guildMoor(selection)?dockingAllowed(selection):['station','planet','lane','gate','hole'].includes(selection.kind));
  if(available&&id==='wing'&&p.mission?.outlaw?.raid&&p.mission.outlaw.open&&selection?.outlawRole==='kade')return {selected:false,available:false};
  if(available&&id==='wing')available=!isWalkerRig(selection)&&!selection.shelfBattery&&['traffic','escort','racer'].includes(selection.kind)&&!isHostile(selection);
 }
 return {selected,available};
}
function updateManeuverStrip(){
 const active=currentManeuver(),selection=target(),buttons=ui.querySelectorAll('.maneuvers button');
 for(let i=0;i<buttons.length;i++){
  const button=buttons[i],[id,,key,pad]=pilotControls[i],state=pilotControlState(id,selection,active);
  button.disabled=!state.available;button.setAttribute('aria-pressed',String(state.selected));
  const shortcut=stick.active&&pad?pad:key,kbd=button.querySelector('kbd');if(kbd.textContent!==shortcut)kbd.textContent=shortcut;
 }
}
function pilotCommand(id){
 if(mode!=='flight')return;
 const active=currentManeuver(),selection=target(),state=pilotControlState(id,selection,active);
 if(!state.available){
  if(id==='cruise'&&p.cruiseDisabled&&!transit)toggleCruise();
  else if(!transit&&!warp)notify(id==='wing'?'Select a friendly ship to join formation.':id==='dock'?'Select a port, gate or lane to dock.':id==='goto'?'Select a contact first.':'Flight control unavailable');
  return;
 }
 if(id==='mouse'){flight.mouseFlight=!flight.mouseFlight;notify(flight.mouseFlight?'Mouse flight enabled':'Free aim enabled')}
 else if(id==='cruise')toggleCruise();
 else if(id==='manual'||state.selected&&(transit||!selection||selection.id===flight.auto||id==='dock'&&(outerLockTarget(selection)||selection===frostlineDockHold())))manualFlight();
 else maneuver(id==='wing'?'formation':id,selection);
 if(mode==='flight')updateManeuverStrip();
}
function drawSteeringCue(g,w,h){
 if(!flight.mouseFlight||stick.active||!mouse.inside||flight.auto||transit||flight.view==='turret')return;
 const x=w*.5,y=h*.5,dx=mouse.x*x,dy=mouse.y*y,len=Math.hypot(dx,dy);if(len<20)return;
 g.save();g.lineWidth=1;g.strokeStyle='#98e1ce99';g.beginPath();g.arc(x,y,4,0,Math.PI*2);
 g.moveTo(x+dx*7/len,y+dy*7/len);g.lineTo(x+dx*(1-14/len),y+dy*(1-14/len));g.stroke();g.restore();
}

function drawManeuverDirector(w,h,g=pen){
 const e=transit?.e||(flight.auto!=null&&getE(flight.auto));if(!e||transit?.lane||jumpPresentation()?.opacity>.1)return;
 const active=currentManeuver();let point=e.pos;
 if(active==='wing'){
  const basis=V.basis(e.yaw,e.pitch);point=mountToWorld([-36,0,-54],e.pos,basis,1);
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
