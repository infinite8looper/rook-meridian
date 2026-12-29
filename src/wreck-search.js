'use strict';

// Dockside leads describe a landmark and a line to fly. Neither point
// is the missing hull. Discovery still depends on the ship's own sensors.
function wreckLead(name){
 if(!chartedOuterWrecks())return;
 return frontierSurveys[p.system]?.find(site=>site.name===name&&site.search&&(!site.needs||p[site.needs]));
}
// Only every other public bar conversation offers a discovery. Advance
// one lead per such visit so even-sized tables also expose the odd rows.
function localSearchRumor(){
 return barIndex%2===0&&discoveryRumor(chartedOuterWrecks()?barIndex/2:barIndex);
}
function localWreckLead(rumor){
 if(!chartedOuterWrecks()||p.mission||!p.port)return;
 return frontierSurveys[p.system]?.find(site=>site.search&&site.rumor===rumor&&!p.discovered?.[p.system+'/'+site.name]);
}
function wreckLeadButton(rumor){
 const site=localWreckLead(rumor);
 if(!site)return '';
 const marked=world.some(e=>e.wreckLead===site.name);
 return button(marked?'Review search chart':'Mark '+site.search.landmark,'wrecklead:'+encodeURIComponent(site.name),'act');
}
function plotWreckLead(name){
 if(mode!=='station'||lastPortTab!=='bar'||barIndex%2!==0)return;
 const site=localWreckLead(localSearchRumor());
 if(!site||site.name!==name)return;
 let mark=world.find(e=>e.wreckLead===name);
 if(!mark){
  mark=createWaypoint(nativeWreckPoint(p.system,site.search.start),'search/'+name);
  if(!mark)return;
  log(site.search.landmark+' · '+site.rumor);
  save();
 }
 mapChoice=p.system;chart.selected=mark.id;chart.filter='all';chart.level='local';
 chart.offset=[0,0];chart.zoom=chartOverviewZoom();chart.placingWaypoint=false;
 openPage('map');
}
function wreckLeadLabel(site,sweep){
 return sweep?site.name+' · '+site.search.bearing:site.search.landmark;
}
function wreckLeadChart(mark){
 const site=wreckLead(mark.wreckLead);
 if(!site)return '';
 const detail=mark.sweep?site.search.record:(p.port?'Set this launch target. ':'')+controlText('Scan the marker within 450 m (O).');
 return '<span>Dockside lead</span><b>'+esc(site.rumor)+'</b><span>Search</span><b>'+esc(detail)+'</b>';
}
function readWreckLead(mark){
 const site=wreckLead(mark.wreckLead);
 if(!site||mode!=='flight'||warp||transit||flight.sequence)return;
 if(mark.sweep){notify(site.search.record,6500);return}
 if(dist(flight.pos,mark.pos)>450){notify('Approach within 450 m to read the last watch');return}
 const record=waypointRecords().find(w=>w.key===mark.waypointKey);
 if(!record)return;
 if(flight.auto===mark.id||flight.localCourse?.destination===mark.id){
  manualFlight(false);flight.throttle=0;
 }
 // Keep the same user-owned waypoint slot. Reading the watch changes
 // the aim point but never engages the drive.
 record.sweep=mark.sweep=true;
 record.pos=nativeWreckPoint(p.system,site.search.end);
 mark.pos=record.pos.slice();mark.name=wreckLeadLabel(site,true);
 log(site.name+' · '+site.search.record);notify(site.search.record,6500);save();
}
function wreckLeadGuide(){
 if(p.mission||p.port||routeEnd||mode!=='flight'||warp||flight.sequence||flight.dockingWait||
    flight.berthQueued||flight.gateQueued||heldDockOrder())return;
 const e=target(),course=flight.localCourse;
 if(course&&course.destination!==e?.id){
  const destination=getE(course.destination);
  if(destination?.wreckLead&&course.nextLane){
   return {title:'Search · '+destination.name,hint:'Following trade lane · '+displayDistance(dist(flight.pos,destination.pos))+' to marker'};
  }
  return;
 }
 if(transit||flight.autoMode==='formation')return;
 if(!e||(!e.wreckLead&&!(e.outerWreck&&e.kind==='wreck')))return;
 const site=wreckLead(e.wreckLead||e.name);
 if(!site)return;
 if(e.kind==='wreck'&&e.salvaged){
  const key=JSON.stringify(['wreck',[p.system,e.name]]);
  const control=validNotebookEntry(p.notebook?.[key])&&{label:'Inspect recovery',action:'wreckhelm:'+e.id+'/book',command:'book',key};
  return {title:e.name+' · empty cradle',hint:'Recovery recorded in the notebook',control};
 }
 const mark=e.wreckLead?e:world.find(q=>q.wreckLead===site.name);
 if(!mark)return;
 const ship=e===mark?world.find(q=>q.kind==='wreck'&&q.outerWreck&&q.name===site.name):e;
 if(!ship||ship.dead)return;
 const offered=(title,hint,command,label,lot)=>{
  const control=command&&{label,action:'wreckhelm:'+mark.id+'/'+e.id+'/'+command+(lot?'/'+lot.id:''),command,ship,lot};
  return {title,hint,control};
 };
 const range=dist(flight.pos,e.pos),gap=displayDistance(range);
 const moving=flight.auto===e.id||flight.localCourse?.destination===e.id;
 if(e===ship){
  const title=ship.name+' · '+gap;
  const open=graveState(ship)?.open;
  if(range>700)return offered(title,'Close to inspect the freight clamps',moving?null:'close','Approach hull');
  if(!open)return offered(title,'Fire on the derelict hull to release the clamps');
  const pods=world.filter(q=>!q.dead&&q.kind==='salvage'&&q.outerWreck&&q.burialSerial===ship.burialSerial);
  const ready=pods.filter(q=>!q.tractor&&inTractorRange(q)),loose=ready.find(tractorRoom);
  if(loose)return offered(title,'Open cradle · B for all nearby salvage','tow','Tractor '+loose.name,loose);
  if(pods.some(q=>q.tractor))return offered(title,'Tractor attached · hold range');
  const freight=ready.find(q=>q.lotKind==='freight');
  if(freight)return offered(title,'Hold full · '+freight.name+' outside','cargo','Manage cargo');
  return offered(title,ready.length?'Magazine full · return later':'Select loose stores in Contacts');
 }
 if(locationKnown(ship)&&!p.localDiscoveries?.[locationKey(ship)]?.bearingOnly)
  return offered('Hull contact · '+ship.name,displayDistance(dist(flight.pos,ship.pos))+' · leave the search line to investigate','target','Target '+ship.name);
 if(!mark.sweep){
  if(range<=450)return offered(site.search.landmark,'Read the last watch · scan (O)','scan','Read watch log');
  return offered(site.search.landmark+' · '+gap,'Scan the marker within 450 m',moving?null:'plot','Plot search course');
 }
 if(range<=180)return offered('End of sweep','Fly back along the recorded track','reverse','Reverse sweep');
 return offered(mark.name+' · '+gap,site.search.record,moving?null:'close','Fly search line');
}
function wreckLeadHelm(action){
 const control=wreckLeadGuide()?.control;
 if(control?.action!==action)return;
 const {command,ship}=control,e=target();
 switch(command){
  case 'plot':plotLocalCourse(e);break;
  case 'close':maneuver('goto',e);break;
  case 'scan':scanTarget();break;
  case 'target':
   if(flight.auto===e.id||flight.localCourse?.destination===e.id){manualFlight(false);flight.throttle=0}
   focusId=ship.id;save();break;
  case 'reverse':{
   const site=wreckLead(e.wreckLead),record=waypointRecords().find(w=>w.key===e.waypointKey);
   if(!record)return;
   record.reverse=!record.reverse;
   record.pos=nativeWreckPoint(p.system,record.reverse?site.search.start:site.search.end);
   e.pos=record.pos.slice();maneuver('goto',e);save();break;
  }
  case 'book':notebookGroup='wreck';notebookChoice=control.key;openPage('notebook');break;
  case 'cargo':openPage('cargo');break;
  case 'tow':startSalvageTractor(control.lot);break;
 }
}
