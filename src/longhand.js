'use strict';

// Two stations, one ship. A through service carries its papers across
// the intermediate system without taking on a second consignment.
const mailEnds={
 'New London':{port:'Waterloo Station',goods:'Consumer Goods',quantity:32,other:'Omega-3'},
 'Omega-3':{port:'Freeport 1',goods:'Copper',quantity:28,other:'New London'}
};
const longhandKey='post/longhand';
function mailChart(){
 return !!(mailEnds[p.system]&&p.builtGateSurveys?.[p.system]&&surveyPilotEligible()&&
  (p.system!=='New London'||p.glassLine));
}
for(const system of ['Cambridge',...Object.keys(mailEnds)]){
 if(!frontierPatrolSurveys.has(system))registerFrontierPatrolSurvey(system,mailChart,[]);
 const stop=mailEnds[system];
 const service=stop?{station:stop.port,via:'gate:Cambridge',outbound:stop.goods,quantity:stop.quantity}:{};
 frontierPatrolSurveys.get(system).byKey.set(longhandKey,{
  key:longhandKey,service,level:9,kind:'supply',fleet:'zoner',name:'Longhand',callsign:'Longhand',
  legs:[],wander:()=>null,playerSlot:[46,25,-72],
  build:(route,pos,slot)=>Object.assign(campusShip(route,pos,slot,true),
   {longhand:true,driftWorker:true,driftRun:{returning:false}})
 });
}
function glassHarborLane(restore,arrival){
 // Inserting relays changes later entity IDs. Leave older airborne pilots
 // on their recorded chart until a safe rebuild on arrival or in port.
 if(p.system==='New London'&&surveyPilotEligible()&&laneRoutePort('gate:Cambridge')?.builtGate&&
    (p.port||arrival||!restore||!p.loc))p.glassLine=1;
 if(p.system!=='New London'||!mailChart()||!laneRoutePort('gate:Cambridge')?.builtGate)return;
 const from='Waterloo Station',to='gate:Cambridge';
 const a=laneRoutePort(from).pos,b=laneRoutePort(to).pos;
 const axis=V.unit(V.sub(b,a)),start=V.add(a,V.mul(axis,1900)),end=V.sub(b,V.mul(axis,2200));
 const count=Math.round(dist(start,end)/7500);
 const rings=Array.from({length:count+1},(_,i)=>{
  const [x,,z]=V.mix(start,end,i/count);return [Math.round(x),Math.round(z)];
 });
 return {from,to,rings};
}
function mailEligible(){
 return !p.mission&&surveyPilotEligible()&&(mailChart()||campusSurveyed())&&!!currentPatrolRoute(longhandKey);
}
function mailShip(){return world.find(e=>e.longhand&&!e.dead)}
function mailDestination(e){
 if(p.system!=='Cambridge')return laneRoutePort(e.driftRun.returning?'gate:Cambridge':mailEnds[p.system].port);
 return laneRoutePort('gate:'+mailEnds[e.driftRun.origin].other);
}
function startLonghand(){
 const stop=mailEnds[p.system];
 if(!stop||!mailEligible()||p.mailCrossing||p.saffronPatrols?.mailShift)return;
 const port=laneRoutePort(stop.port);
 if(!port||!(p.port===port.name||!p.port&&dist(flight.pos,port.pos)<3800))return;
 const e=placeLonghand(port.pos.slice()),frame=berthFrame(port,e);
 Object.assign(e,{cargo:{},vel:[0,0,0],pos:frame.inside.slice(),docked:true,
  yaw:Math.atan2(-frame.axis[0],-frame.axis[2]),pitch:0,roll:0,
  npcPort:{port:port.id,phase:'docked',age:0,duration:14,holdDocked:p.port===port.name,committed:true,
   ticket:++portQueueTicket,axis:frame.axis,berthRoute:{frame}}});
}
function releaseLonghand(){
 const visit=mailShip()?.npcPort;
 if(visit?.holdDocked){visit.holdDocked=false;visit.duration=8}
}
function placeLonghand(pos){
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}},slot=state.next++;
 state.mailShift=true;
 return createSaffronPatroller(currentPatrolRoute(longhandKey),'zoner',slot,slot,0,0,false,pos);
}
function loadLonghand(e){
 e.driftRun.origin=p.system;e.routeLane=null;e.routeLaneUsed=[];delete e.routeItinerary;delete e.returnMouth;
}
function checkLonghand(dt){
 if(transit?.formation)readLonghandStamp();
 const c=p.mailCrossing;
 if(!c){
  if(!transit&&!warp&&!flight.sequence){
   if(mailEnds[p.system])startLonghand();
   else if(p.system==='Cambridge')admitLonghand();
  }
  return;
 }
 if(!mailEligible()||c.from!==p.system){delete p.mailCrossing;return}
 if(transit)return;
 c.wait+=dt;
 if(c.wait>90){delete p.mailCrossing;return}
 if(flight.autoMode!=='dock'||getE(flight.auto)?.destination!==c.to)c.follow=false;
}
function departLonghand(e,gate){
 const follow=mode==='flight'&&!p.port&&!transit&&flight.autoMode==='formation'&&flight.auto===e.id&&
  !isHostile(e)&&dist(flight.pos,gate.pos)<1100&&surveyedBuiltGate(gate)&&!concordGateRestriction(gate);
 p.mailCrossing={from:p.system,to:gate.destination,wait:0,follow,
  hull:{...combatShipSnapshot(e),driftRun:{...e.driftRun},cargo:{...e.cargo},cargoAge:{...e.cargoAge},
   retaliating:e.retaliating,aggressed:e.aggressed}};
 e.dead=true;releasePatrolLeader(e);
 if(follow)maneuver('dock',gate);
 if(!p.port&&dist(flight.pos,gate.pos)<3000)notify(follow?'Longhand cleared · Following through gate':'Longhand cleared · Follow within 90 seconds',4500);
 if(follow||dist(flight.pos,gate.pos)<3000)save();
}
function receiveLonghand(previous,gate){
 const c=p.mailCrossing;delete p.mailCrossing;
 if(!c||!mailEligible()||gate.kind!=='gate'||c.from!==previous||c.to!==p.system)return;
 const pos=mountToWorld([0,0,240+Math.min(1600,c.wait*55)],flight.pos,flight.direction,1);
 const e=placeLonghand(pos);
 Object.assign(e,c.hull,{pos,yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll,vel:V.mul(flight.direction[2],75),cruise:false,cruiseCharge:0});
 e.driftRun.returning=p.system==='Cambridge';
 if(e.scanReport)Object.assign(e.scanReport,{destination:mailDestination(e).name,activity:e.driftRun.returning?'Through post':'Receiving run'});
 p.mailRejoin=c.follow;
}
function rejoinLonghand(t){
 delete p.mailRejoin;
 const e=mailShip();
 if(!t.arrivalOrder&&e&&!isHostile(e)){
  maneuver('formation',e);
  notify('Longhand · Rejoined for '+DisplayNames.text(mailDestination(e).name));
 }
}

// A pilot waiting at either border can meet the same service mid-run.
// Open a real gate first and reserve the outgoing bore before admitting
// the liner. Never insert a ship on top of a pilot or a queued passage.
function postPathOccupied(a,b,ship){
 const room=ship?vesselReach(ship):180;
 if(!p.port&&segmentGap(a,b,flight.pos)<(ship?room+pilotModelRadius()+12:280))return true;
 return world.some(q=>q!==ship&&isFlightVessel(q)&&segmentGap(a,b,q.pos)<room+vesselReach(q)+10);
}
function admitLonghand(){
 if(!mailEligible()||p.port||p.mailCrossing||p.saffronPatrols?.mailShift||flight.autoMode==='dock')return;
 for(const origin of Object.keys(mailEnds)){
  const gate=laneRoutePort('gate:'+origin);
  if(!surveyedBuiltGate(gate)||dist(flight.pos,gate.pos)>3800)continue;
  const stop=laneRoutePort(origin==='New London'?'Cardiff Mining Facility':'Battleship Broadland');
  const axis=V.basis(gate.yaw,gate.pitch,gate.roll)[2];
  const sign=V.dot(axis,V.sub(stop.pos,gate.pos))>0?1:-1;
  const exit=builtGatePoint(gate,builtGateFacePoint([0,0,860],sign));
  if(postPathOccupied(gate.pos,exit))return;
  holdBuiltGate(gate,gate.pos);
  if(builtGateDoorTime(gate)<builtGateMotion)return;
  const e=placeLonghand(gate.pos.slice()),stopover=mailEnds[origin];
  e.driftRun={returning:true,origin,exit};
  e.cargo={[stopover.goods]:stopover.quantity};
  e.yaw=Math.atan2(axis[0]*sign,axis[2]*sign);e.pitch=e.roll=0;
  e.vel=V.mul(axis,sign*95);
  notify('Longhand arriving from '+DisplayNames.text(origin)+' · Pilot log to join',5500);
  return;
 }
}
function flyLonghand(e,dt){
 const run=e.driftRun;
 if(run.exit){
  holdBuiltGate(laneRoutePort('gate:'+run.origin),e.pos);
  if(steerPatrol(e,run.exit,95,dt))delete run.exit;
  return;
 }
 if(e.returnMouth?.aligned){
  const gate=mailDestination(e);
  // Reserve the last 700 metres before moving in. A pilot following
  // astern is behind the approach fix and should not block departure.
  holdBuiltGate(gate,e.pos);
  if(builtGateDoorTime(gate)<builtGateMotion||postPathOccupied(e.pos,gate.pos,e)){
   e.vel=[0,0,0];return;
  }
 }
 flyPostShip(e,dt,departLonghand);
}

// A postal bag turned up forty years late. Its address is legible. The
// room was dismantled, and the fittings have three forwarding stamps.
const glassStamps=[
 ['Lantern Crossing','Door 12 went to the sorting office at Glass Harbor. The boys who took it down saved the strip with the pencil marks.'],
 ['Amber Crossing','Table 12 went to Glass Anchor. Under the top, in a child’s hand, someone has cut a chessboard.'],
 ['Rift border','The movers found a school photograph in the hinge. Two children on the doorstep, one standing on a chair to be taller.']
];
function readLonghandStamp(){
 if(p.mission||p.system!=='Cambridge'||!transit?.formation||p.glassPost?.choice)return;
 const e=getE(transit.formation),lane=e?.npcLane;
 if(!e?.longhand||!e.scanReport||!lane||lane.age<lane.duration*.5)return;
 const line=getE(lane.entry)?.laneRoute;
 const i=scholarsReachLanes.findIndex(q=>q.from+' → '+q.to===line);
 if(i<0||i>=glassStamps.length)return;
 const s=p.glassPost??={marks:[]};
 if(s.marks.includes(i))return;
 s.marks.push(i);
 log('Room 12 · '+glassStamps[i][1]);
 notify('Longhand · Forwarding stamp '+s.marks.length+' of 3 · '+glassStamps[i][0],4800);
}
function signLonghand(e,port){
 const s=p.glassPost,from=mailEnds[e.driftRun.origin];
 if(!s||s.choice||s.desk||s.marks.length!==3||!from||port.name!==mailEnds[from.other].port)return;
 if(e.scanReport?.cargo?.[from.goods]!==from.quantity||e.cargo[from.goods]!==from.quantity)return;
 s.desk=port.name;
 log('Room 12 · The bag is on the counter at '+DisplayNames.text(port.name)+'. I have to decide who gets the original.');
}
function glassPostStory(){
 const s=p.glassPost;
 if(s?.choice)return s.choice==='door'?
  'Pim · I put the photograph next to the height chart. My sister’s been telling everyone for years that she was taller. At last I’ve got proof about the chair.':
  'Eda · I set the picture on the table. That’s my brother Pim holding the chair steady. I’d forgotten that bit. He was always a rotten loser at chess.';
 if(s?.desk)return 'Two forwarding addresses. Pim sorts letters behind the old door at Glass Harbor. His sister Eda eats at the old table in Glass Anchor. Both get a print. Where should I send the original photograph?';
 return 'A letter for Room 12 came back after forty years. The room itself has been sold for parts. Longhand’s postbag carries the old address. Fly beside it to read the three forwarding stamps in Scholar’s Reach.';
}
function glassEvidence(){
 return (p.glassPost?.marks||[]).map(i=>'<p><b>'+glassStamps[i][0]+'</b> · '+glassStamps[i][1]+'</p>').join('');
}
function longhandDesk(){
 if(!mailEligible()||mailEnds[p.system]?.port!==p.port)return '';
 const s=p.glassPost;
 let action='';
 if(!s?.choice){
  if(s?.desk===p.port)action=button('Pim · the door','longhand:door','act')+button('Eda · the table','longhand:table','smallBtn');
  else if(s?.desk)action='<p>Collect at '+esc(DisplayNames.text(s.desk))+'.</p>';
  else action='<p>Launch and open the Pilot log. Scan Longhand within 2 km and join formation. Stay through two jumps and dock at the far end after the ship unloads. The post office pays 4,800 cr.</p>'+
    button('Check departure','log','act');
 }
 return '<article class="leftcard section"><span class="eyebrow">Longhand · Through post</span><h2>Room 12</h2><p>'+esc(glassPostStory())+'</p>'+glassEvidence()+action+'</article>';
}
function longhandOrders(){
 const e=getE(flight.auto);
 if(!e?.longhand)return;
 const count=p.glassPost?.marks.length||0;
 return ['Longhand · '+DisplayNames.text(mailDestination(e).name),
  !e.scanReport?'Scan within 2 km · Pilot log':p.glassPost?.choice?'Stay in formation through the gate':
  count===3?'Wait for unloading, then dock':'Stay in formation · '+count+' of 3 stamps'];
}
function longhandLog(){
 if(!mailEligible())return '';
 const e=mailShip(),c=p.mailCrossing,s=p.glassPost;
 if(!e&&!c&&!s)return '';
 let note='',buttons='';
 if(c){
  note='Take the '+DisplayNames.text(c.to)+' gate within '+Math.ceil(90-c.wait)+' seconds to meet Longhand.';
  if(!p.port)buttons=button('Follow through gate','longhand:gate','smallBtn');
 }else if(s?.desk&&!s.choice){
  note='Deliver the letter at '+DisplayNames.text(s.desk)+' for 4,800 cr.';
  const port=laneRoutePort(s.desk);
  if(!p.port&&port&&canRouteToBerth(port))buttons=button('Dock for payment','contactdock:'+port.id,'act');
 }else if(e){
  const dest=mailDestination(e),phase=e.npcPort?.phase;
  if(phase)note=['approach','queue'].includes(phase)?'Stand clear for unloading.':'Wait outside. Scan after Longhand clears the door.';
  else{
   note=displayDistance(dist(e.pos,flight.pos))+' · '+DisplayNames.text(dest.name)+' · '+
    (e.scanReport?scanCargoText(e.scanReport)+'. Join formation and stay through the jumps.':'Scan within 2 km, then join formation.');
   if(!p.port&&!transit&&sensorVisible(e)){
    if(!e.scanReport)buttons+=button('Scan Longhand','longhand:scan','smallBtn','',!canScanShip(e));
    if(!isHostile(e)&&flight.auto!==e.id)buttons+=button('Join formation','contactwing:'+e.id,'smallBtn');
    buttons+=button('Select','lock:'+e.id,'smallBtn');
   }
  }
 }else note='Meet the next service at Glass Harbor or Glass Anchor. Stamps already found stay on file.';
 return '<details class="freight-bills" open><summary>Longhand · Room 12 · '+(s?.marks.length||0)+' of 3 stamps</summary><section>'+
  esc(note)+'<div class="actions">'+buttons+'</div>'+glassEvidence()+'</section></details>';
}
function longhandAction(key){
 if(!mailEligible()||transit||warp||flight.sequence)return;
 const s=p.glassPost;
 if(mode==='station'&&lastPortTab==='concourse'&&s?.desk===p.port&&!s?.choice&&longhandDesk()&&['door','table'].includes(key)){
  s.choice=key;p.credits+=4800;
  log('Room 12 · '+glassPostStory());
  save();stationPage('concourse');notify('Postal fee · 4,800 cr');return;
 }
 if(mode!=='menu'||page!=='log'||p.port)return;
 const e=mailShip(),c=p.mailCrossing;
 if(key==='scan'&&e&&!e.npcPort&&canScanShip(e)){if(scanShip(e))sound('scan');logPage()}
 if(key==='gate'&&c){
  const gate=laneRoutePort('gate:'+c.to);
  if(gate&&surveyedBuiltGate(gate)&&!concordGateRestriction(gate)){
   doAction('contactdock:'+gate.id);
   c.follow=flight.autoMode==='dock'&&flight.auto===gate.id;
  }
 }
}
