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
// Commercial traffic waits outside the mouth during the border alert.
// These are holding positions, not reservations in the active docking queue.
const glassStandby=[
 ['First Bell',48,14,34,[-245,72,-410],'H-Fuel',32],
 ['Juniper Bale',49,18,62,[-625,89,-530],'Beryllium',44],
 ['Thimble Rock',34,18,42,[-975,100,-620],'Consumer Goods',40],
 ['Evening Ledger',47,18,61,[-1310,193,-760],'H-Fuel',64]
];
function placeGlassStandby(saved){
 const st=step(),port=laneRoutePort('Freeport 1');
 if(!port||!(st?.expedition==='field'||st?.quillRoom==='dig'))return;
 let lead=V.add(port.pos,[0,0,-310]);
 for(const [slot,[name,model,scale,r,offset,good,units]] of glassStandby.entries()){
  const pos=V.add(port.pos,offset),axis=V.unit(V.sub(lead,pos)),record=saved?.[slot];
  lead=pos;
  if(record?.dead)continue;
  add('traffic',name,pos,{glassStandby:slot,model,scale,r,yaw:Math.atan2(axis[0],axis[2]),pitch:Math.asin(axis[1]),
   faction:'Universal Shipping',cargo:{[good]:units},cargoAge:{},shield:160,health:560,maxHealth:560,...record});
 }
}
function placeRiftTraffic(restore,arrival){
 if(p.system!=='Omega-3'||!p.riftSurvey){delete p.riftShift;return}
 const saved=restore&&!arrival?p.riftShift:null;
 if(!saved)delete p.riftShift;
 placeGlassStandby(saved?.standby);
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
 if(step()?.expedition==='field'||step()?.quillRoom==='dig'){
  state.standby=glassStandby.map((_,i)=>{
   const e=world.find(e=>e.glassStandby===i&&!e.dead);
   return e?{...combatShipSnapshot(e),cargo:{...e.cargo},cargoAge:{...e.cargoAge},aggressed:e.aggressed,retaliating:e.retaliating}:{dead:true};
  });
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

// A lamp flash transmits a local distress code. The duty wing has to fly
// from its current position, and can still be lost before it reaches you.
// Either desk can give any of these answers.
const riftWatchCalls={
 bearing:'The watch has your bearing. Keep moving.',
 coming:'They’re on their way. Stay on this side of the station.',
 open:'Channel open. If you pick up a tail, flash your signal lamp within three and a half kilometres.',
 none:'No patrol can take the call. Make for the docking lights.',
 clear:'Contact lost. Resuming our circuit.',
 lost:'We’ve lost the watch. Get clear of the approach.',
 back:'We’re turning back to cover the port.'
};
const riftWatches=[
 {key:'rift/willow',port:'Douglas Station',cargo:'Pearl Diver brings fuel for the pumps. Sella carries sixteen tins of beryllium back to Glass Anchor.'},
 {key:'rift/pale',port:'Rugen Station',cargo:'Half Measure unloads forty-eight drums of fuel here. Kit carries diamonds back to Glass Anchor.'}
];
function riftWatchAvailable(){
 return p.system==='Omega-3'&&p.riftSurvey&&!p.mission&&surveyPilotEligible();
}
function riftWatchDesk(){
 const watch=riftWatchAvailable()&&riftWatches.find(w=>w.port===p.port);
 if(!watch)return '';
 return '<article class="leftcard section"><span class="eyebrow">Freight watch · 3.5 km</span><h2>'+esc(currentPatrolRoute(watch.key).name)+'</h2>'+
  '<p>'+watch.cargo+'</p><p>If a raider follows you inside 3.5 km, hail this station or flash the <b>Signal lamp</b> on the Nav console. The watch has to fly to you. Keep moving until they arrive.</p></article>';
}
function nearbyRiftWatch(port){
 return riftWatchAvailable()&&!p.port&&!transit&&!warp&&!flight.sequence&&riftWatches.find(w=>{
  const station=laneRoutePort(w.port);
  return station&&(!port||port===station)&&dist(flight.pos,station.pos)<=3500;
 });
}
function riftRaidThreat(e){
 return e.ambientRaider&&!e.dead&&!e.docked&&isHostile(e)&&saffronEnemies.hunter.includes(e.faction);
}
function riftDutyWing(key,group){
 return world.filter(q=>q.saffronPatrol===key&&!q.dead&&!q.docked&&!isHostile(q)&&(group==null||q.patrolGroup===group));
}
function offerRiftWatch(foe){
 const watch=nearbyRiftWatch();
 if(watch&&riftRaidThreat(foe)&&!p.saffronPatrols?.riftCall&&riftDutyWing(watch.key).length)
  notify('Signal lamp · flash for patrol help',6000);
}
function requestRiftWatch(port=null){
 const watch=nearbyRiftWatch(port);
 if(!watch)return false;
 const speaker=DisplayNames.text(watch.port);
 const respond=line=>{say(line,speaker,1);return true};
 const state=p.saffronPatrols,call=state?.riftCall;
 if(call?.key===watch.key)return respond(call.interceptor!=null?riftWatchCalls.bearing:riftWatchCalls.coming);
 const threats=world.filter(e=>riftRaidThreat(e)&&dist(flight.pos,e.pos)<1800);
 const foe=threats.find(e=>focusId===e.id)||nearest(threats);
 if(!foe)return port?respond(riftWatchCalls.open):false;
 const [lead]=riftDutyWing(watch.key);
 if(!state||!lead)return respond(riftWatchCalls.none);
 registerRaider(foe,p.policeWatch??={system:p.system,ships:{}});
 state.riftCall={key:watch.key,group:lead.patrolGroup,slot:foe.pirateSlot,left:60};
 return respond(lead.name+' has your signal. Keep moving. They’re '+(dist(lead.pos,flight.pos)/1000).toFixed(1)+' kilometres away.');
}
function riftCallTarget(call){
 return world.find(e=>e.pirateSlot===call.slot&&riftRaidThreat(e));
}
function updateRiftCall(dt){
 const state=p.saffronPatrols,call=state?.riftCall;
 if(!call)return;
 const watch=riftWatches.find(w=>w.key===call.key);
 const hub=watch&&riftWatchAvailable()&&laneRoutePort(watch.port);
 if(!hub||p.port){delete state.riftCall;return}
 const foe=riftCallTarget(call),wing=riftDutyWing(call.key,call.group);
 call.left-=dt;
 let line;
 if(!foe)line=riftWatchCalls.clear;
 else if(!wing.length)line=riftWatchCalls.lost;
 else if(call.left<=0||dist(hub.pos,foe.pos)>5500)line=riftWatchCalls.back;
 if(line){
  delete state.riftCall;
  if(!transit&&!warp&&!flight.sequence&&dist(hub.pos,flight.pos)<5500)say(line,DisplayNames.text(hub.name),1);
  return;
 }
 // The raider only turns away from Rook when a watch ship actually
 // closes on it. Keep that opponent until the ships separate.
 if(wing.some(e=>e.patrolSlot===call.interceptor&&dist(e.pos,foe.pos)<950))return;
 delete call.interceptor;
 const close=nearest(wing.filter(e=>npcOpponent(e)===foe),foe.pos);
 if(close&&dist(close.pos,foe.pos)<500){
  call.interceptor=close.patrolSlot;
  if(call.engaged)return;
  call.engaged=true;
  if(!transit&&!warp&&!flight.sequence&&dist(hub.pos,flight.pos)<5500)say('I see your tail. Break away, we’ve got them.',close.name,1,null,'Rift watch pilot');
 }
}
function riftInterception(e){
 const call=p.saffronPatrols?.riftCall;
 if(call?.interceptor==null||e.pirateSlot!==call.slot||!riftRaidThreat(e))return null;
 return riftDutyWing(call.key,call.group).find(q=>q.patrolSlot===call.interceptor);
}
function flyRiftCall(e,dt){
 const call=p.saffronPatrols?.riftCall;
 if(!call||e.saffronPatrol!==call.key||e.patrolGroup!==call.group||isHostile(e))return false;
 const foe=riftCallTarget(call);
 if(!foe)return false;
 // Normal close combat takes over within sensor range. Keep the original
 // leg so both ships can return to their circuit once the call clears.
 return updateNpcRoute(e,dt,{id:call.slot,pos:foe.pos,offLane:true,escortCheckpoint:true,r:0});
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
