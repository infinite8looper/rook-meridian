'use strict';

// The Tern runs between two occupied stations. Use the local flight roster
// on each side and carry a single hull record while the gate owns the ship.
const ternStops={
 'Tau-29':{port:'Freeport 6',next:'Tau-31',goods:'Polymers',count:42},
 'Tau-31':{port:'Holman Outpost',next:'Tau-29',goods:'Gate/Lane Parts',count:38}
};
const ternKey='hollow/tern';
for(const [system,stop] of Object.entries(ternStops)){
 const service={station:stop.port,via:'gate:'+stop.next,outbound:stop.goods,quantity:stop.count};
 frontierPatrolSurveys.get(system).byKey.set(ternKey,{
  key:ternKey,service,kind:'supply',level:11,fleet:'zoner',name:'Tern Post',callsign:'Tern Post',
  legs:[],playerSlot:[55,-40,-80],wander:()=>null,
  build:(_route,pos,slot)=>Object.assign(createRegionalTransport('Zoners',pos,slot),
   {driftWorker:true,tern:true,driftRun:{returning:false}})
 });
}
function ternEligible(){
 return !!ternStops[p.system]&&surveyPilotEligible()&&!p.mission&&!!currentPatrolRoute(ternKey);
}
function ternShip(){return world.find(e=>e.tern&&!e.dead)}
function placeTern(pos){
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}},slot=state.next++;
 return createSaffronPatroller(currentPatrolRoute(ternKey),'zoner',slot,slot,0,0,false,pos);
}
function bookTern(){
 const port=laneRoutePort(ternStops[p.system].port);
 if(!port||port.name!==p.port||ternShip())return;
 const e=placeTern(port.pos.slice()),frame=berthFrame(port,e);
 Object.assign(e,{cargo:{},vel:[0,0,0],pos:frame.inside.slice(),docked:true,
  yaw:Math.atan2(-frame.axis[0],-frame.axis[2]),pitch:0,roll:0,
  npcPort:{port:port.id,phase:'docked',age:0,duration:8,holdDocked:true,committed:true,
   ticket:++portQueueTicket,axis:frame.axis,berthRoute:{frame}}});
 p.ternPost={origin:p.system,phase:'booked',receipts:[]};
 log('Tern Post · I promised Eli a count at both ends. First scan after release.');
}
function releaseTern(){
 if(p.ternPost?.phase!=='booked'||!ternEligible())return;
 const e=ternShip();
 if(!e?.npcPort?.holdDocked)return;
 e.npcPort.holdDocked=false;e.npcPort.age=0;p.ternPost.phase='loading';
 notify('Tern Post · Hold by the exit. Scan the ship from Pilot log when it clears the door.',6500);
}
function ternMessage(text){
 log('Tern Post · '+text);
 if(!p.port)notify(text,6500);
}
function closeTern(reason){
 const job=p.ternPost;
 if(!job||['filed','paid','lost'].includes(job.phase))return;
 job.phase='lost';job.reason=reason;
 delete job.crossing;
 const e=ternShip();
 if(e?.docked)e.dead=true;
 delete job.rejoin;
 ternMessage(reason);
}
function checkTern(dt){
 const s=p.ternPost;
 if(!s||['filed','paid','lost'].includes(s.phase))return;
 if(!ternEligible())return closeTern('The post went on without me. The clerk closed my copy.');
 if(s.crossing){
  if(!transit){
   s.crossing.wait+=dt;
   if(s.crossing.wait>90)return closeTern('The Tern cleared the receiving lock without a witness.');
   if(flight.autoMode!=='dock'||getE(flight.auto)?.destination!==s.crossing.to)s.crossing.follow=false;
  }
 }else if(!ternShip())closeTern('Lost contact with the Tern. No signed delivery.');
}
function flyTern(e,dt){flyPostShip(e,dt,departTern)}
function flyPostShip(e,dt,depart){
 if(e.npcPort){updateNpcPort(e,dt);return}
 if(e.npcLane){updateNpcLane(e,dt);return}
 const route=currentPatrolRoute(e.saffronPatrol),dest=driftDestination(e,route);
 if(!dest)return;
 if(dest.kind==='gate'&&(e.returnMouth||dist(e.pos,dest.pos)<950)){
  enterAsterReturnGate(e,dest,dt,depart);return;
 }
 if(dest.kind==='station'&&dist(e.pos,berthFrame(dest,e).exit)<140&&queueNpcBerth(e,dest,true,dt))return;
 e.routeDestination=dest.id;
 updateNpcRoute(e,dt);
}
function departTern(e,gate){
 const s=p.ternPost;
 const follow=mode==='flight'&&!p.port&&!transit&&flight.autoMode==='formation'&&flight.auto===e.id&&
  !isHostile(e)&&dist(flight.pos,gate.pos)<1100&&surveyedBuiltGate(gate)&&!concordGateRestriction(gate);
 if(s?.phase==='outbound'){
  s.phase='gate';
  s.crossing={from:p.system,to:gate.destination,wait:0,follow,
   hull:{...combatShipSnapshot(e),cargo:{...e.cargo},cargoAge:{...e.cargoAge},retaliating:e.retaliating,aggressed:e.aggressed}};
 }
 e.dead=true;releasePatrolLeader(e);
 if(!s?.crossing)return;
 if(follow)maneuver('dock',gate);
 ternMessage(follow?'Crossing with the Tern. Cancel docking to fly manually.':'Tern through the gate. Follow within 90 seconds to meet the crew.');
 save();
}
function receiveTern(previous,gate){
 const s=p.ternPost,c=s?.crossing;
 if(!c)return;
 if(!ternEligible()||gate.kind!=='gate'||c.from!==previous||c.to!==p.system)
  return closeTern('I took a different passage. No countersignature.');
 const pos=mountToWorld([0,0,240+Math.min(1600,c.wait*55)],flight.pos,flight.direction,1);
 const e=placeTern(pos);
 Object.assign(e,c.hull,{pos,yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll,vel:V.mul(flight.direction[2],75),
  cruise:false,cruiseCharge:0});
 if(e.scanReport)Object.assign(e.scanReport,{destination:ternStops[p.system].port,activity:'Receiving run'});
 s.rejoin=c.follow;s.phase='inbound';delete s.crossing;
}
function rejoinTern(t){
 const s=p.ternPost;if(!s?.rejoin)return;
 delete s.rejoin;
 const e=ternShip();
 if(!t.arrivalOrder&&e&&!isHostile(e)){
  maneuver('formation',e);
  notify('Tern Post · Rejoined for '+DisplayNames.text(ternStops[p.system].port));
 }
}
function loadTern(e){
 const s=p.ternPost;
 if(!s||s.phase!=='loading')return;
 s.phase='outbound';
 e.routeLane=null;e.routeLaneUsed=[];delete e.routeItinerary;delete e.returnMouth;
 ternMessage('Tern Post · Scan the new load within 2 km, then follow to the gate.');
}
function signTern(e,port){
 const s=p.ternPost;
 if(s?.phase==='lost'){e.dead=true;return}
 if(s?.phase!=='inbound'||port.name!==ternStops[p.system].port)return;
 const from=ternStops[ternStops[p.system].next];
 if(e.scanReport?.cargo?.[from.goods]!==from.count||e.cargo?.[from.goods]!==from.count){
  closeTern('The desk had no matching scan when the ship docked.');return;
 }
 s.receipts.push({port:port.name,goods:from.goods,count:from.count});
 if(p.system===s.origin){
  e.dead=true;s.phase='filed';
  ternMessage('Both counts signed. Return to the concourse for 3,600 cr.');
 }else{
  s.phase='loading';e.npcPort.duration=28;
  ternMessage('First load signed. Wait here for the Tern to turn around, then scan again.');
 }
}
function ternEvidence(s){
 return s.receipts.map(row=>DisplayNames.text(row.port)+' · '+(row.goods==='Polymers'?
  '42 sealed crates. The weigh ticket says “net resin”. The loader marked four of the crates EMPTY RETURNS.':
  '38 relay collars. One crate of resin per collar, according to the machinist. No rejects.')).join(' ');
}
function saveFreightLane(e){
 const lane=e.npcLane;
 const planned=e.plannedLane&&e.plannedLane.entry===e.routeLane?gridKey(getE(e.plannedLane.exit)):null;
 return {next:gridKey(getE(e.routeLane)),planned,used:(e.routeLaneUsed||[]).map(id=>gridKey(getE(id))).filter(Boolean),
  lane:lane&&{...lane,entry:gridKey(getE(lane.entry)),exit:gridKey(getE(lane.exit))}};
}
function restoreTernLane(){
 const e=ternShip();if(!e?.ternLane)return;
 restoreFreightLane(e,e.ternLane);delete e.ternLane;
}
function restoreFreightLane(e,record){
 e.routeLane=gridRing(record.next)?.id;
 const exit=gridRing(record.planned);
 if(e.routeLane!=null&&exit&&(e.tern||e.longhand)){
  const dest=driftDestination(e,currentPatrolRoute(e.saffronPatrol));
  if(dest)e.plannedLane={entry:e.routeLane,exit:exit.id,destination:dest.id};
 }
 e.routeLaneUsed=record.used.map(k=>gridRing(k)?.id).filter(id=>id!=null);
 const lane=record.lane;
 if(lane){
  const a=gridRing(lane.entry),b=gridRing(lane.exit);
  if(a&&b)e.npcLane={...lane,entry:a.id,exit:b.id};
 }
}
function ternDesk(){
 if(!ternStops[p.system]||p.port!==ternStops[p.system].port||!ternEligible())return '';
 const s=p.ternPost,here=ternStops[p.system],there=ternStops[here.next];
 let text,action='';
 if(!s){
  text='Eli Rusk · My mother patched relay sleeves for thirty years. When one split they put her name on the fault report. She’s been dead since winter. I want a witness at both scales. '+
   'Ride with the Tern to '+DisplayNames.text(there.port)+' and back. Scan both loads in flight and collect 3,600 cr here.';
  action=button('Witness both deliveries','tern:book','act');
 }else if(s.phase==='filed'&&p.system===s.origin){
  text=ternEvidence(s)+' Eli Rusk · “Four empty crates, every trip. They charged her for those four. May I keep your copy?”';
  action=button('Sign the count · collect 3,600 cr','tern:pay','act');
 }else if(s.phase==='lost'){
  text=s.reason;
  if(ternShip())text+=' The next sailing opens once this crew clears the route.';
  else action=button('Ask for the next sailing','tern:reset','smallBtn');
 }else if(s.phase==='paid')text='Eli Rusk · They crossed her name off the report. I kept the carbon. I like seeing the line through it.';
 else if(s.phase==='booked')text='Launch first. Hold near the door until the Tern clears the rail, then open Pilot log to scan and follow. Take the same gate both ways. A new contract ends the watch.';
 else text='Check Pilot log in space to rejoin the Tern. Both signatures are payable at '+DisplayNames.text(ternStops[s.origin].port)+'.';
 return '<article class="leftcard section"><span class="eyebrow">Receiving office · Eli Rusk</span><h2>Tern Post</h2><p>'+esc(text)+'</p>'+action+'</article>';
}
function ternLog(){
 const s=p.ternPost;
 if(!s||!ternEligible()||p.port||['paid','lost'].includes(s.phase))return '';
 const e=ternShip(),port=laneRoutePort(ternStops[p.system].port);
 let text,controls='';
 if(s.phase==='filed'){
  const home=ternStops[s.origin].port;
  text='Both loads signed. Collect 3,600 cr at '+DisplayNames.text(home)+'.';
  if(home===port?.name&&canRouteToBerth(port))controls=button('Dock for payment','tern:home','smallBtn');
 }else if(s.crossing){
  text='Tern Post cleared the gate. Take the same gate within '+Math.ceil(90-s.crossing.wait)+' seconds.';
  controls=button('Follow through gate','tern:gate','smallBtn');
 }else if(e){
  const dest=driftDestination(e,currentPatrolRoute(ternKey));
  if(e.npcPort)text=['queue','approach'].includes(e.npcPort.phase)?'Stay clear while the crew docks.':'Wait by the exit. Scan the fresh load after release.';
  else{
   text=displayDistance(dist(e.pos,flight.pos))+' · '+DisplayNames.text(dest.name)+' · '+
    (e.scanReport?scanCargoText(e.scanReport):'Scan within 2 km')+'. Stay in formation for the crossing and wait outside until delivery.';
   if(!e.scanReport)controls+=button('Scan Tern Post','tern:scan','smallBtn','',!canScanShip(e));
   if(flight.auto!==e.id&&!isHostile(e)&&sensorVisible(e))controls+=button('Follow Tern Post','contactwing:'+e.id,'smallBtn');
   if(sensorVisible(e))controls+=button('Select','lock:'+e.id,'smallBtn');
  }
 }else return '';
 const evidence=ternEvidence(s);
 return '<details class="freight-bills" open><summary>Tern Post · '+s.receipts.length+' of 2 signed</summary><section>'+esc(text)+
  '<div class="actions">'+controls+'</div>'+(evidence?'<p>'+esc(evidence)+'</p>':'')+'</section></details>';
}
function ternAction(key){
 if(!ternEligible()||transit||warp||flight.sequence)return;
 const s=p.ternPost,stop=ternStops[p.system];
 if(mode==='station'&&p.port===stop.port&&lastPortTab==='concourse'){
  if(key==='book'&&!s)bookTern();
  else if(key==='pay'&&s?.phase==='filed'&&s.origin===p.system&&s.receipts.length===2){
   s.phase='paid';p.credits+=3600;ternMessage('Eli got his mother’s name cleared. I signed both copies.');
  }else if(key==='reset'&&s?.phase==='lost'&&!ternShip())delete p.ternPost;
  else return;
  save();stationPage('concourse');return;
 }
 if(mode!=='menu'||page!=='log'||!s||p.port)return;
 if(key==='scan'){
  const e=ternShip();
  if(e&&!e.npcPort&&canScanShip(e)&&scanShip(e)){sound('scan');logPage()}
 }else if(key==='home'&&s.phase==='filed'&&p.system===s.origin||key==='gate'&&s.crossing){
  const goal=laneRoutePort(key==='home'?stop.port:'gate:'+s.crossing.to);
  if(canRouteToBerth(goal)){stack.length=0;enterFlight();plotLocalCourse(goal,true)}
 }
}
