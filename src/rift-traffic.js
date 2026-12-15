'use strict';

// The old regional origins are inside the blue primary. Give the existing
// four slots a departure fix and a working circuit, without renumbering ships
// referenced by previous flight records. Patrols turn at the outer marker.
const riftRuns=[
 {name:'Candlewick',stops:['gate:Cambridge','Freeport 1'],start:[-36900,450,-3760]},
 {name:'Pearl Diver',stops:['Freeport 1','Douglas Station'],start:[-17170,460,-14390],
  loads:[['H-Fuel',32],['Beryllium',16]],speaker:'Sella Dorn',
  calls:['Those drums are going to Willow. The pumps are older than I am. They need the clean stuff or they cough all night.',
   'Sixteen sealed tins. Dad used to mark the lids with his thumb. They still send me one of his sometimes.']},
 {name:'Half Measure',stops:['Freeport 1','Rugen Station'],start:[-16240,-320,-16460],
  loads:[['H-Fuel',48],['Diamonds',12]],speaker:'Kit Venn',
  calls:['Forty-eight drums for Pale. My brother needs the empties for his raft. Don’t tell him I sold two.',
   'They sent me stones instead of drums. You ever try to build a raft out of diamonds?']},
 {name:'Blue Pencil',stops:['gate:Omega-7','Rugen Station'],start:[40400,560,5190]}
];
function riftRoute(e){
 const line=riftRuns[e.regionalSlot];
 return line?.name===e.riftLine?line:null;
}
function riftDestination(e){
 const route=riftRoute(e);
 return route&&laneRoutePort(route.stops[1-(e.routeLeg||0)%2]);
}
// Approach the throat from upstream. A ship arriving abeam of the
// relay needs room to turn before aiming through the aperture.
function riftLaneApproach(e,entry){
 const exit=getE(e.plannedLane?.exit)||getE(entry.mate);
 if(!exit)return null;
 const axis=V.unit(V.sub(exit.pos,entry.pos)),delta=V.sub(e.pos,entry.pos);
 const along=V.dot(delta,axis),lateral=V.len(V.sub(delta,V.mul(axis,along)));
 if(along<0&&lateral<Math.max(5,-along*.13))return null;
 return V.add(entry.pos,V.mul(axis,-320));
}
function loadRiftFreight(e){
 const route=riftRoute(e),leg=(e.routeLeg||0)%2;
 const load=route.loads?.[leg];
 e.cargo=load?{[load[0]]:load[1]}:{};
 e.cargoAge={};e.cargoReleased=false;
}
function placeRiftTraffic(restore,arrival){
 if(p.system!=='Omega-3'||!p.riftSurvey){delete p.riftShift;return}
 const saved=restore&&!arrival?p.riftShift:null;
 if(!saved)delete p.riftShift;
 for(const e of world){
  const line=riftRuns[e.regionalSlot];
  if(!line||e.mission||e.kind!=='traffic')continue;
  const from=laneRoutePort(line.stops[0]),to=laneRoutePort(line.stops[1]);
  if(!from||!to)continue;
  const axis=V.unit(V.sub(to.pos,line.start));
  Object.assign(e,{name:line.name,riftLine:line.name,pos:line.start.slice(),home:line.start.slice(),
   yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),vel:V.mul(axis,66),routeLeg:0,routeDestination:to.id,routePrevious:from.id});
  loadRiftFreight(e);
  const record=saved?.ships?.[e.regionalSlot];
  if(!record||record.name!==line.name)continue;
  if(record.dead){e.dead=true;continue}
  if(record.pose?.pos?.length!==3||!record.pose.pos.every(Number.isFinite))continue;
  Object.assign(e,record.pose,{cargo:record.cargo,cargoAge:record.cargoAge,aggressed:record.aggressed,retaliating:record.retaliating});
  restoreOfficerRoute(e,record.route);
  const exit=escortRing(record.exit);
  if(exit&&e.routeLane)e.plannedLane={entry:e.routeLane,exit:exit.id,destination:e.routeDestination};
 }
}
function saveRiftTraffic(){
 if(p.system!=='Omega-3'||!p.riftSurvey)return;
 // Wrecks are removed from world at the end of a tick. Record a lost
 // slot even after that cleanup, including when no vessel survived.
 const ships=riftRuns.map(({name})=>({name,dead:true})),state={ships};
 for(const e of world)if(e.riftLine){
  const slot=e.regionalSlot,name=e.riftLine;
  ships[slot]=e.dead?{name,dead:true}:{name,pose:combatShipSnapshot(e),route:savedOfficerRoute(e),
   exit:escortLaneKey(getE(e.plannedLane?.exit)),cargo:{...e.cargo},cargoAge:{...e.cargoAge},
   aggressed:e.aggressed,retaliating:e.retaliating};
  if(p.port||p.mission||e.dead||e.docked||flight.sequence||warp)continue;
  if(focusId===e.id)state.focus=slot;
  if(transit?.formation===e.id)state.ride=surveyedRideRecord();
  else if(transit||flight.auto!==e.id||!['goto','formation','track'].includes(flight.autoMode))continue;
  state.follow=slot;state.mode=flight.autoMode;state.drive=pilotDriveRecord();
 }
 p.riftShift=state;
}
function resumeRiftTraffic(){
 const state=p.riftShift;
 if(p.port||p.mission||!state||p.system!=='Omega-3')return;
 const ship=slot=>world.find(e=>e.riftLine&&e.regionalSlot===slot&&!e.dead&&!e.docked);
 const e=ship(state.follow),focus=ship(state.focus);
 if(e&&state.ride&&e.npcLane&&!isHostile(e)){
  const lane=e.npcLane,entry=getE(lane.entry);
  if(entry&&getE(lane.exit)&&escortRing(state.ride.entry)===entry){
   coupleFormation(e,entry);Object.assign(transit,state.ride.motion);
   restoreManualDrive(state.drive);flight.boost=transit.age>0;
  }
 }else if(e&&sensorVisible(e)&&(state.mode==='goto'||state.mode==='formation'&&!isHostile(e)||state.mode==='track'&&canTrackContact(e))){
  maneuver(state.mode,e);
  if(flight.auto===e.id)restoreManualDrive(state.drive);
 }
 if(focus&&sensorVisible(focus))focusId=focus.id;
}
function hailRiftLine(e){
 if(!e.riftLine||isHostile(e)||!riftRoute(e)?.loads)return false;
 const line=riftRoute(e),leg=(e.routeLeg||0)%2;
 say(line.calls[leg]+' Next stop, '+DisplayNames.text(line.stops[1-leg])+'.',line.speaker,1);
 return true;
}
function riftBeat(key,name,points,height,registry){
 return {...watchCircuit('rift/'+key,name,points,height),fleet:'hunter',registry,level:9,
  callsigns:[name+' One',name+' Two']};
}
// Register before the mail service attaches its independent Longhand record.
// A passing watch does not suppress the normal raider clock.
registerFrontierPatrolSurvey('Omega-3',()=>mailChart()||p.riftSurvey&&surveyPilotEligible(),[
 riftBeat('willow','Pump watch',[[-5680,27800],[-1280,27340],[-960,31300],[-5860,32150]],520,'Piranha'),
 riftBeat('pale','Cutters’ watch',[[20900,21600],[25100,21820],[25870,26280],[20300,25800]],670,'Barracuda')
],(routes,state,dt)=>{
 if(p.riftSurvey&&surveyPilotEligible())populateWatchPairs(routes,state,dt);
 return false;
});
