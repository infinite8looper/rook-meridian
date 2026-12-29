'use strict';
const MAX_PLAYER_WAYPOINTS=8;
function waypointRecords(){return Array.isArray(p.waypoints?.[p.system])?p.waypoints[p.system]:[]}
function waypointPositionValid(pos){return Array.isArray(pos)&&pos.length===3&&pos.every(v=>Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER)}
function validWaypoint(w){return w&&Number.isSafeInteger(w.key)&&w.key>0&&waypointPositionValid(w.pos)}
function waypointEntity(w){
 const transmission=w.source==='ward';
 const site=typeof w.source==='string'&&w.source.startsWith('search/')&&wreckLead(w.source.slice(7));
 const name=site?wreckLeadLabel(site,w.sweep):transmission?'Ward transmission':'Waypoint '+w.key;
 return add('waypoint',name,w.pos.slice(),{r:5,waypointKey:w.key,...(transmission?{wardSignal:true}:{}),
  ...(site?{wreckLead:site.name,sweep:!!w.sweep}:{})});
}
function restoreWaypoints(){for(const record of waypointRecords().filter(validWaypoint).slice(0,MAX_PLAYER_WAYPOINTS))if(!world.some(e=>e.kind==='waypoint'&&e.waypointKey===record.key))waypointEntity(record)}
function createWaypoint(position,source){
 if(!p||!waypointPositionValid(position))return null;
 const records=waypointRecords().filter(validWaypoint);if(records.length>=MAX_PLAYER_WAYPOINTS){notify('Waypoint limit reached · remove a marker first');return null;}
 const existing=Object.values(p.waypoints||{}).flat().filter(validWaypoint).map(w=>w.key),used=new Set(existing);let key=1;while(used.has(key))key++;const record={key,pos:position.slice()};
 if(source==='ward'||typeof source==='string'&&source.startsWith('search/')&&wreckLead(source.slice(7)))record.source=source;
 if(!p.waypoints||typeof p.waypoints!=='object'||Array.isArray(p.waypoints))p.waypoints={};p.waypoints[p.system]=[...records,record];const entity=waypointEntity(record);save();return entity;
}
function removeWaypoint(id){const entity=getE(id);if(entity?.kind!=='waypoint'||!Number.isInteger(entity.waypointKey)||entity.mission)return false;
 if(flight.localCourse?.destination===id||flight.auto===id)manualFlight();
 if(!p.waypoints||typeof p.waypoints!=='object'||Array.isArray(p.waypoints))p.waypoints={};p.waypoints[p.system]=waypointRecords().filter(w=>w.key!==entity.waypointKey);world=world.filter(e=>e!==entity);
 if(focusId===id)focusId=null;if(chart.selected===id)chart.selected=null;if(p.launchTarget===entity.name)p.launchTarget=null;save();return true;
}
function chartWaypointPosition(x,y,width,height){const scale=chartPixelsPerMetre(width,height);return [(x-width/2-chart.offset[0])/scale,flight.pos[1],-(y-height/2-chart.offset[1])/scale]}

// The helm and the sensor display can point at different contacts. A chart fix
// survives a sector rebuild, while its runtime entity ID does not.
function chartHelmContact(e){
 if(!e)return null;
 const ref={kind:e.kind,name:e.name,pos:e.pos.slice()};
 if(e.waypointKey!=null)ref.waypoint=e.waypointKey;
 if(e.kind==='lane')ref.ring=escortLaneKey(e);
 if(isFlightVessel(e))ref.ship=npcHullIdentity(e);
 return ref;
}
function chartHelmEntity(ref){
 if(!ref||!waypointPositionValid(ref.pos))return null;
 if(ref.waypoint!=null)return world.find(e=>e.kind==='waypoint'&&e.waypointKey===ref.waypoint&&dist(e.pos,ref.pos)<.01);
 if(ref.ring)return escortRing(ref.ring);
 // The mine can change the mission target while the helm still holds
 // the pressure doors. Rebuild the fix from the berth in this sector.
 if(ref.kind==='waypoint'&&ref.name==='Bellwether pressure doors'&&bellLeg()==='station'&&bellPort())return bellPressureMark();
 const matches=world.filter(e=>!e.dead&&!e.docked&&e.kind===ref.kind&&e.name===ref.name);
 if(ref.ship!=null)return matches.find(e=>isFlightVessel(e)&&npcHullIdentity(e)===ref.ship);
 return matches.length===1?matches[0]:matches.find(e=>dist(e.pos,ref.pos)<.01);
}
// Open travel has no mission record to restore the helm. Save the
// destination, never a docking clearance or a position in the queue.
function directChartOrder(goal,order){
 if(!goal)return false;
 if(goal.waypointKey!=null||goal.chalkCamera||goal.clockField||goal.ivoryCamera||bellApproachFix(goal))return order==='goto'||order==='use';
 if(step()?.kind==='boardStrike'&&p.mission.system===p.system&&!goal.dead&&!transit&&!flight.sequence){
  if(order==='formation'&&goal.strikeRole==='support')return true;
  if(order==='goto'&&(goal.strikeBearing||goal.strikeRole))return true;
 }
 if(transit||flight.sequence||flight.portRequest||goal.dead||goal.docked)return false;
 // The last Copper lane has already released the ship when the pilot
 // requests this landing. Restore the approach without granting a berth.
 if(order==='dock'&&goal.kind==='planet'&&p.copperSurvey&&copperJourney()&&
    step().willardMeeting==='moon'&&p.system===step().system&&goal===obj()&&goal.name===step().targetName)
  return dockingAllowed(goal);
 if(p.mission||goal.mission)return false;
 // Surveyed passages keep their approach and door timing in savedHoleDoorStates.
 if(goal.kind==='hole'||goal.kind==='gate'){
  return order==='dock'&&!surveyedBuiltGate(goal)&&!surveyedHolePassage(goal)&&canRouteToBerth(goal);
 }
 if(goal.kind==='wreck'&&goal.outerWreck&&locationKnown(goal))return order==='goto';
 if(!['planet','station'].includes(goal.kind))return false;
 return order==='goto'||order==='dock'&&!goal.gasGiant&&!goal.uninhabited&&dockingAllowed(goal);
}
function savedChartHelm(){
 if(p.port||!['flight','menu'].includes(mode)||warp||flight.sequence||transit&&(!transit.lane||transit.formation||transit.raidCoast))return {};
 const paused=releasedDestination();
 if(paused)return {chartHelm:{system:p.system,destination:chartHelmContact(paused),focus:chartHelmContact(target()),
  released:true,requestDock:flight.releasedCourse.requestDock}};
 const course=flight.localCourse,goal=getE(flight.auto),destination=course?getE(course.destination):goal;
 // The automatic save at lane release precedes the planner's next instruction.
 const release=course&&!goal&&!transit&&course.used.includes(course.nextLane);
 if(!destination||(!course&&!directChartOrder(goal,flight.autoMode))||(!goal&&!transit&&!release))return {};
 const chartHelm={system:p.system,destination:chartHelmContact(destination),focus:chartHelmContact(target()),drive:pilotDriveRecord(),
  mode:flight.autoMode,course:course?surveyedCourseLegs(course):null};
 if(transit){
  const t=transit;
  chartHelm.ride={ring:escortLaneKey(t.e),age:t.age,from:t.from,end:t.end,axis:t.axis,
   startVelocity:t.startVelocity,startYaw:t.startYaw,startPitch:t.startPitch,startRoll:t.startRoll};
 }else if(goal?.kind==='lane')chartHelm.ring=escortLaneKey(goal);
 return {chartHelm};
}
function restoreChartHelm(s){
 if(!s||s.system!==p.system||p.port||mode!=='flight'||warp||transit&&!transit.lane)return;
 const destination=chartHelmEntity(s.destination);if(!destination)return;
 if(s.released===true){
  if(!p.mission&&!flight.auto&&!transit&&!flight.sequence&&chartContactVisible(destination)){
   flight.releasedCourse={system:p.system,destination:destination.id,requestDock:s.requestDock===true};
   focusId=chartHelmEntity(s.focus)?.id??null;
  }
  return;
 }
 const entry=escortRing(s.ride?.ring||s.ring),c=s.course;
 let replan=false;
 if(c){
  if(!Array.isArray(c.used)||!Array.isArray(c.itinerary))return;
  const ids=keys=>keys.map(escortRing).filter(Boolean).map(e=>e.id);
  const used=ids(c.used),itinerary=ids(c.itinerary);
  const exits=Array.isArray(c.exits)?ids(c.exits):undefined;
  flight.localCourse={destination:destination.id,used,itinerary,exits,nextLane:entry?.id??null};
  if(c.requestDock===true&&canRouteToBerth(destination))flight.localCourse.requestDock=true;
  replan=itinerary.length!==c.itinerary.length||!!(exits&&exits.length!==itinerary.length)||!!((s.ride||s.ring)&&(!entry||laneOffline(entry)||!getE(entry.mate)));
 }else if(s.ride||s.ring||!directChartOrder(destination,s.mode))return;
 if(replan&&!transit)advanceLocalCourse();
 else if(s.ride){
  const r=s.ride;
  if(!entry||!getE(entry.mate)||[r.from,r.end,r.axis,r.startVelocity].some(v=>!waypointPositionValid(v))||
   ![r.age,r.startYaw,r.startPitch,r.startRoll].every(Number.isFinite)){flight.localCourse=null;return}
  // A story or region can already have restored a specialized coupling.
  if(!transit){
   const gridRide=entry.gridRings?gridLaneRide(entry,r.from,r.startVelocity,r.end,r.axis,60):null;
   const duration=gridRide?.duration??1+dist(r.from,r.end)/1200;
   transit={...r,e:entry,gate:entry.id,lane:true,align:0,duration,age:clamp(r.age,0,duration),gridRide,
    to:V.sub(r.end,V.mul(r.axis,95)),pre:V.sub(entry.pos,V.mul(r.axis,19))};
  }
  flight.auto=null;flight.autoMode='dock';flight.boost=transit.age>0;
 }else if(entry||!c||s.mode==='goto'&&!c.itinerary.length){
  flight.auto=(entry||destination).id;flight.autoMode=entry?'dock':s.mode;
 }else if(!transit)advanceLocalCourse();
 restoreManualDrive(s.drive);
 // A release save still points at the ring we just used. Keep the new
 // helm target in that case, but preserve any independent sensor selection.
 const selected=chartHelmEntity(s.focus);
 if(c&&!s.ride&&!s.ring&&selected?.kind==='lane'&&selected===escortRing(c.itinerary[0])&&flight.auto)return;
 focusId=selected?.id??null;
}

// A sector route names the final system. Orders follow just the next
// crossing so a pilot can divert, explore or change ships at every stop.
function sectorLegGuide(){
 if(!routeEnd||p.mission||p.port||mode!=='flight'||p.slot!=='free'&&p.chapter<13||
    warp||flight.sequence||flight.dockingWait||flight.gateQueued||flight.berthQueued||
    flight.autoMode==='formation'||heldDockOrder()||releasedDestination()||
    p.secondCopy?.course||p.fennClaim?.course)return;
 const path=chartedPath(p.system,routeEnd);
 if(path.length<2)return;
 const goal=routeTarget(path);
 const jumps=path.length-1,next=DisplayNames.text(path[1]);
 const title=DisplayNames.text(routeEnd)+' · '+jumps+(jumps===1?' jump':' jumps')+' left';
 if(!goal||goal.destination!==path[1]||!chartContactVisible(goal))
  return {title,hint:'Find the passage to '+next+' or buy a survey at a bar.'};
 const restricted=concordGateRestriction(goal);
 if(restricted)return {title,hint:restricted};
 const gate=goal.kind==='hole'?'Jump hole':'Gate';
 const distance=displayDistance(dist(flight.pos,goal.pos));
 const via=gate+' to '+next+' · '+distance;
 const course=flight.localCourse;
 if(course){
  if(course.destination!==goal.id||!course.requestDock)return;
  const legs=course.itinerary.length;
  return {title,hint:via+(legs?' · '+legs+(legs===1?' lane leg':' lane legs'):'')};
 }
 if(flight.auto===goal.id&&flight.autoMode==='dock')return {title,hint:'Crossing to '+next+' · '+distance};
 if(transit||flight.auto||!canRouteToBerth(goal))return;
 const outage=beringReleaseGuide();
 const action='sectorleg:'+encodeURIComponent(JSON.stringify([p.system,routeEnd,goal.id,!!outage]));
 if(outage)return {title,hint:outage,goal,direct:true,control:{label:'Bypass lane to '+next,action}};
 return {title,hint:via+' · N → F3 direct',goal,control:{label:'Fly to '+next,action}};
}

// On arrival the ship's receiver may already be tuned to a station.
// Leave the destination optional and do not replace an active course.
function independentBerthGuide(){
 if(p.mission||p.port||routeEnd||mode!=='flight'||p.slot!=='free'&&p.chapter<13||
    flight.auto||flight.localCourse||flight.dockingWait||flight.gateQueued||
    flight.berthQueued||heldDockOrder()||releasedDestination())return;
 const port=consoleBerth();
 if(!port||!['station','planet'].includes(port.kind))return;
 // The same range as the port's marker and the target screen.
 const distance=dist(flight.pos,pilotSightFix(port));
 const title=DisplayNames.text(port.name)+' · '+displayDistance(distance);
 const hint='F3 to dock directly · L for other contacts';
 const action='visitberth:'+encodeURIComponent(p.system)+'/'+port.id;
 return {title,hint,port,control:{label:'Plot course and dock',action}};
}
