'use strict';

// Iven's Threshold Freight run is independent of the mission slot. The
// signed manifest, the dealer's stock and Miri's note all refer to one hull.
function chairOrigin(){return p.system==='Colorado'&&p.port==='Pueblo Station'}
function chairDestination(){return p.system==='New York'&&p.port==='Fort Bush'}
function chairShip(){return world.find(e=>e.chairRun&&e.hullBirth===p.chairRun?.birth&&!e.dead)}
function chairAvailable(){
 return chairOrigin()&&independentPassageFlight()&&surveyPilotEligible()&&
  factionDisposition(factionStanding('Gateway Shipping'))!=='Hostile'&&
  CommodityMarkets.stock(p.system,p.port)?.includes('Gate/Lane Parts')&&
  !!laneRoutePort('gate:New York')?.builtGate&&!concordGateRestriction(laneRoutePort('gate:New York'));
}
// A related commission uses the ordinary dispatch board, sealed case,
// relay and pay desk. Declining it never costs the pilot Iven's sailing.
function chairPayrollJob(){
 if(p.mission||p.chairRun?.phase!=='booked'||p.chairRun.payroll||!chairAvailable())return;
 const seed='Windfall/payroll/'+p.hullRegistry+'/'+p.chairRun.count;
 const tug=p.fennClaim?.inquiry?.tug;
 return {title:'Friday’s pay',kind:'Courier',chairPayroll:true,rankRequired:1,reward:2650,
  employer:'Gateway Shipping',system:'New York',
  brief:(tug?tug+' is back on the books. ':'')+'The scales charged the night crew twice for one tug. Voss signed the original weighbill. Hail the loading tender and tractor the case aboard before Iven casts off. Follow Windfall to Meridian or fly ahead. Scan the freight relay, then file at Juniper Reach Dispatch. Reserve one cargo unit.',
  steps:courierSteps(0,p.system,p.port,'New York','Fort Bush',seed)};
}
function chairPayNote(s){
 if(!s?.payroll)return '';
 if(s.payroll.private)return ' Merrit gave each worker a sealed pay envelope. The only thing he put on the board was a note thanking the crew of '+s.payroll.tug+'.';
 return ' Merrit posted the correction for '+s.payroll.code+' by the clock. There’s a line of tea mugs on the sill, one for each worker who stayed to check Friday’s pay.';
}
// The register is a list of charges. Two belong to one physical load.
// The first entry is legitimate even though it bears the disputed number.
function chairCharges(s){
 const tug=p.fennClaim?.inquiry?.tug||(s.seal%2?'Sedge':'Marigold');
 const other='F-'+(1000+(s.seal*7+538)%9000);
 const start=11+s.seal%30;
 const charges=[s.counterfoil,s.counterfoil,s.counterfoil];
 charges[s.seal%3]=other;
 return charges.map((code,i)=>({code,tug,time:'02:'+String(start+i*4).padStart(2,'0')}));
}
function chairPayDesk(s){
 const charges=chairCharges(s),tug=charges[0].tug;
 const heading='Merrit Fenn · '+num(p.mission.def.reward)+' cr';
 if(!s.called)return chairSlip(heading,'Voss signed for one 40 tonne load on '+tug+'. The payroll ledger lists three charges. Call Merrit to check the tug against the original.',
  button('Call Merrit Fenn','courierdesk:call','act primary'));
 const slips=charges.map(({code,time})=>button(time+' · '+code,'courierdesk:cancel-'+time,'act')).join('');
 return chairSlip(tug+' · '+s.counterfoil+' · 40 t',
  (s.dispute||'Keep the first charge for this load.')+' Cancel the later entry with the same counterfoil.',slips)+
  '<p class="small">'+esc(heading)+' · '+esc(courierTalk.payroll[1])+'</p>';
}
function cancelChairCharge(s,action){
 const rows=chairCharges(s),chosen=rows.find(row=>action==='cancel-'+row.time);
 if(!chosen)return false;
 if(chosen.code!==s.counterfoil)s.dispute='Different counterfoil. That was a separate load.';
 else if(chosen===rows.find(row=>row.code===s.counterfoil))s.dispute='That was the first weighing. Keep it.';
 else{
  p.chairRun.payroll={...chosen,seal:s.seal,private:p.fennClaim?.decision==='appeal'};
  log('Friday’s pay · '+chosen.tug+' · Duplicate '+chosen.time+' cancelled · '+chosen.code);
  return true;
 }
 save();stationPage('dispatch');return false;
}
function chairSlip(title,body,actions=''){
 return '<article class="section leftcard quay-pair chair-slip"><header><span class="eyebrow">The spare chair · '+title+
  '</span></header><p>'+esc(body)+'</p>'+(actions?'<div class="actions">'+actions+'</div>':'')+'</article>';
}
function chairArrivalStatus(){
 const e=chairShip();
 if(e){
  if(e.npcPort)return e.npcPort.phase==='queue'?'Waiting for berth clearance':'Docking · hold sealed until unloading';
  const km=displayDistance(dist(e.pos,laneRoutePort('Fort Bush').pos));
  return (e.npcLane?'In trade lane':e.cruise?'Cruising':'On approach')+' · '+km+' from Juniper Reach';
 }
 const call=p.asterCalls?.find(c=>Number.isFinite(c.chairDeparture));
 if(call)return 'Red Mesa · expected gate clearance in '+Math.ceil(Math.max(0,call.chairDeparture-call.age))+' s';
 if(p.asterDispatches?.some(t=>t.ship.chairRun))return 'In transit · waiting for the Meridian gate to clear';
 return '';
}
function updateChairBoard(){
 if(lastPortTab!=='concourse')return;
 const board=ui.querySelector('[data-chair-arrival]');
 if(!board)return;
 const status=chairArrivalStatus();
 if(status&&board.textContent!==status)board.textContent=status;
}
function chairNote(){
 const s=p.chairRun;
 if(!s)return '';
 if(s.phase==='booked'){
  if(p.mission?.def?.chairPayroll)return 'Iven is waiting for the weighbill. Approach the loading tender, hail within 700 m and tractor the released case aboard.';
  if(!chairOrigin())return 'Miri held your booking at Verdant Reach in Red Mesa. Return there to launch with Iven.';
  return 'Launch from Verdant Reach. Let Windfall clear the doors, then open Pilot log to scan the hold and join formation. Stay with him through the Meridian gate.';
 }
 if(s.phase==='lost')return 'Windfall missed the run. Return to Miri’s desk at Verdant Reach for the next sailing.';
 if(s.phase==='signed'){
  if(p.mission?.def?.chairPayroll&&p.system==='New York'&&!p.port)
   return step()?.courierReceipt?'Iven has unloaded. Bring the weighbill to Juniper Reach Dispatch. The slips for his drum are on the concourse.':
    'Iven has unloaded. Use the courier course to reach the outer freight relay. Scan within 520 m and bring the counterfoil back to Juniper Reach.';
  return 'Iven has unloaded at Juniper Reach in Meridian. Open the freight slips on the concourse to claim the drum.';
 }
 if(s.phase==='home')return 'You earned '+num(s.paid)+' cr. Bring the signed tag back to Miri at Verdant Reach in Red Mesa. She wants to know where the chair ended up.';
 if(s.phase==='done')return chairLetter(s);
 if(!independentPassageFlight())return 'Finish your current assignment to resume tracking Windfall.';
 const carrier=chairShip(),hold=chairHold(carrier);
 if(hold)return chairHoldText(hold)+'. “I can wait here. The shuttle line goes right round the sheds. Your call, Rook.” '+
  (flight.auto===carrier.id&&flight.autoMode==='formation'?'Stay in formation to wait or take the longer route now.':'Join formation to take the diversion together.');
 const call=chairGateMessage(chairGateCall(carrier));
 if(call)return call;
 if(carrier?.backhaul&&carrier.formedUp&&!sensorVisible(carrier))return 'Windfall has the next clearance. Follow Iven through the Meridian gate and look for him at Juniper Reach.';
 if(chairDestination()&&chairShip())return 'Windfall is still inbound. Stay here at Receiving until the clerk posts the three slips.';
 if(p.system==='New York'&&chairShip())return 'Stay with Windfall until it docks. Ask for your own berth at Juniper Reach, then find the matching freight slip on the concourse.';
 if(chairTrace()==='New York')return 'Windfall took the Meridian gate. '+(p.system==='Colorado'?'Request docking at the gate to follow him. ':'')+'Meet Iven at Juniper Reach Station.';
 if(!chairShip()){
  const call=p.asterCalls?.find(c=>Number.isFinite(c.chairDeparture));
  if(call)return 'You flew ahead. Windfall is still in Red Mesa. You can wait on the Juniper Reach concourse.';
  return 'You left before Iven crossed. Return to Red Mesa to pick up his trail.';
 }
 if(chairMeeting(chairShip())&&(chairShip().npcPort||!canScanShip(chairShip())))
  return 'Meet Iven outside Verdant Reach. Let Windfall clear the doors, then reopen Pilot log to scan and join formation. You can also cross independently.';
 if(flight.auto===chairShip().id&&flight.autoMode==='formation')return 'Hold formation through the Meridian gate. Windfall will release you on approach to Juniper Reach. Request your own berth there.';
 return 'Once Windfall clears the doors, scan the shipment and join formation. The relay parts count identifies his drum at Juniper Reach.';
}
function chairAside(person){
 const s=p.chairRun;
 if(!s?.choice)return '';
 if(chairDestination()&&person.name==='Sgt. Alec Thane'){
  return s.choice==='window'?'<p><i>There are two fresh crescents in the varnish where small heels have rested against the rung. Alec has bolted the chair to the deck.</i></p>':
   '<p><i>Alec turns a bucket upside down under the window. Someone has glued a rubber mat to its base.</i></p>';
 }
 if(!chairOrigin()||s.phase!=='done')return '';
 if(person.id==='miri')return '<p><i>Miri has pinned the signed tag to her scales. For once the line marked “Weight” is blank.'+esc(chairPayNote(s))+'</i></p>';
 if(person.id==='iven')return (s.choice==='home'?'<p><i>Iven picks a flake of green paint from his cuff. There’s more of it under his wedding ring.</i></p>':
  '<p><i>Iven has another photograph. On the far side of the glass a tiny Windfall is coming in to dock.</i></p>')+
  (s.gateCall==='met'?'<p>“I had a whole minute at that gate to eat my lunch. You turned up just as I took the lid off.”</p>':
   s.gateCall==='missed'?'<p>“I gave it till the last light. There was a mail boat behind me with a week’s worth of letters aboard.”</p>':'')+
  (s.mail?'<p>“Remember that sack of mail? I found out what he won. A writing desk.”</p>':'');
 return '';
}
function chairLetter(s){
 return (s.choice==='window'
  ?'Alec sent Miri a photograph. The chair faces the window, two small boots on the rung. On the back he wrote, “This time he stayed awake for the whole approach.”'
  :'Miri saved Iven’s place at the supper table. His youngest has drawn a broad green stripe down the chair back so nobody else will sit there.')+
  (s.drums?' Rook, Iven says you know about the drums. Look under the seat next time. All those little circles are the ends of copper wire.':'')+chairPayNote(s);
}
function chairLog(){
 const s=p.chairRun;
 if(!s)return '';
 if(s.phase==='done')return '<details class="section"><summary>The spare chair · Miri’s letter</summary><p>'+esc(chairLetter(s))+'</p></details>';
 const e=chairShip(),seen=s.scan??e?.scanReport?.cargo?.['Gate/Lane Parts'];
 const scan=seen!=null?' · '+seen+' units scanned':'';
 const dest=chairFix();
 let orders=dest?button('Chart · '+DisplayNames.text(dest.name),'chair:locate','act'):'';
 if(chairMeeting(e)&&(e.npcPort||!canScanShip(e)))orders+=button('Fly to rendezvous','chair:meet');
 const call=chairGateCall(e);
 if(chairGateMessage(call)&&!sensorVisible(e))orders+=button(call==='offer'?'Meet at Meridian gate':'Plot course to gate','chair:gate');
 const relay=chairPayrollTarget();
 if(relay)orders+=button(relay.kind==='gate'?'Plot Meridian gate course':relay.courierRelay?'Plot relay course':'Plot Juniper Reach course','chair:plot');
 if(!p.port&&independentPassageFlight()&&s.phase==='flight'&&e&&!e.npcPort&&!transit&&sensorVisible(e)&&!isHostile(e)){
  if(!seen&&canScanShip(e))orders+=button('Scan Windfall','chair:scan');
  if(!s.drums||(!s.mail&&(!e.backhaul||e.formedUp&&s.gateCall!=='waiting')))orders+=button('Hail Iven','chair:hail');
  if(flight.auto!==e.id||flight.autoMode!=='formation')orders+=button('Join formation','chair:join');
  else if(chairHold(e))orders+=button('Take the diversion','chair:divert');
 }
 return chairSlip('Miri Oakes'+scan,chairNote(),orders);
}
function chairDesk(receipt){
 const s=p.chairRun;
 if(!s){
  if(p.mission)return '';
  if(!chairAvailable())return '';
  return chairSlip('Miri Oakes · Threshold Freight',
   'We pack kitchen chairs in empty copper drums. One lost its tag. Fly with Iven to Juniper Reach and match his cargo to a slip. 800 cr, plus 200 for a scan.',
   button('Fly alongside Windfall','chair:book','act primary'));
 }
 if(chairPayrollJob())return chairSlip('Passage booked',chairNote()+' The night crew also needs a courier.',
  button('Review Friday’s pay · 2,650 cr','chair:brief')+button('Launch with Iven','launch','act primary'));
 if(!p.mission&&s.phase==='lost'&&chairAvailable())return chairSlip('Miri’s desk',chairNote(),button('Book the next sailing','chair:book'));
 if(chairOrigin()&&s.phase==='home')return chairSlip('Miri’s desk',s.choice==='window'?
  'Someone’s written “For the children waiting on the watch” across the tag. Miri has a photograph tucked under her scales.':
  'Iven’s son signed for the chair. Under his name he drew the whole family, including the dog.',
  button('Give Miri the tag','chair:hand','act primary'));
 if(chairDestination()&&s.phase==='flight'){
  const status=chairArrivalStatus();
  if(status)return chairSlip('Windfall · Incoming freight',
   'You can visit the market or the bar while Iven flies in. The slips will be here when his hold clears.',
   '<output data-chair-arrival>'+esc(status)+'</output>');
 }
 if(chairDestination()&&s.phase==='signed'){
  const count=s.received,items=[count-12,count,count+3];
  const controls=items.map((_,i)=>items[(i+s.order)%3]).map(n=>button(Math.floor(n/12)+' trays · '+n%12+' loose','chair:slip'+n,'act')).join('');
  if(!s.matched)return chairSlip('Juniper Reach · Receiving',
   (s.wrong?'Wrong drum. ':'')+(s.scan!=null?'Windfall scan · '+s.scan+' relay parts.':'Clerk’s count · '+s.received+' relay parts. Base pay only.')+
   ' Count 12 per tray plus loose parts. Which slip matches?',controls);
  return chairSlip('Iven Kett · On the back of the slip',
   'Alec Thane’s boy stands on a bucket to watch his dad land. Mine sits on the kitchen steps, saving me a place. Who gets the chair?',
   button('Leave it at the watch window','chair:window','act')+button('Send it home with Iven','chair:home','act'));
 }
 if(!chairOrigin()&&!chairDestination())return '';
 if(s.phase==='done')return receipt==='chair'&&chairOrigin()?chairSlip('Miri’s letter',chairLetter(s)):'';
 return chairSlip('Miri Oakes',chairNote());
}
function chairPayrollTarget(){
 if(p.port||transit||!p.mission?.def?.chairPayroll)return;
 if(p.system==='New York')return contractCourseTarget();
 if(p.system==='Colorado'&&chairTrace()==='New York'){
  const gate=laneRoutePort('gate:New York');
  if(surveyedBuiltGate(gate)&&!concordGateRestriction(gate))return gate;
 }
}
function chairFlightOrders(){
 const s=p.chairRun;
 if(!s||transit||flight.localCourse||p.port||p.mission&&!p.mission.def?.chairPayroll)return;
 if(s.phase==='flight'&&p.system==='Colorado'){
  const e=chairShip();
  if(!e){
   if(chairTrace()==='New York')return ['Windfall has crossed to Meridian.', 'Dock with the Meridian gate to follow Iven.'];
   return;
  }
  const hold=chairHold(e);
  if(hold)return [chairHoldText(hold),'Wait here or choose a diversion in Pilot log.'];
  const call=chairGateCall(e);
  if(call==='offer')return ['Windfall is out of sensor range.','Pilot log → Meet at Meridian gate'];
  if(call==='coming'||call==='waiting')return [call==='coming'?'Meet Windfall at the Meridian gate.':'Windfall holding · '+Math.ceil(s.waitLeft)+' s',
   flight.auto===e.id?'Closing on Windfall':sensorVisible(e)?'Pilot log → Join formation':'Pilot log → Plot course to gate'];
  if(flight.autoMode==='formation'&&flight.auto===e.id)return ['Fly with Windfall to Meridian.',e.scanReport?'Hold scanned · stay in formation for the gate':'Scan in Pilot log before the ship unloads.'];
  if(!chairMeeting(e))return;
  if(e.npcPort)return ['Windfall is waiting for launch clearance.','Pilot log → Fly to rendezvous'];
  if(canScanShip(e))return ['Iven is ready to leave.','Pilot log → Scan Windfall · Join formation'];
  return ['Meet Windfall outside Verdant Reach.','Pilot log → Fly to rendezvous'];
 }
 if(!p.mission&&!routeEnd&&s.phase==='signed'&&p.system==='New York')
  return ['Iven has unloaded at Juniper Reach.','Pilot log → Chart · Dock to check the slips'];
}
function chairAction(key){
 if(key==='plot'&&mode==='menu'&&page==='log'){
  const dest=chairPayrollTarget();if(!dest)return;
  stack.length=0;enterFlight(true,true);focusId=dest.id;plotLocalCourse(dest);save();return;
 }
 if(key==='locate'&&mode==='menu'&&page==='log'){
  const dest=chairFix();if(dest)showClassDestination(dest);
  return;
 }
 if(mode==='menu'&&page==='log'&&!p.port&&independentPassageFlight()&&p.chairRun?.phase==='flight'){
  const e=chairShip();
  if(key==='gate'&&e&&!sensorVisible(e)){requestChairGate(e);return}
  if(key==='meet'&&chairMeeting(e)){
   stack.length=0;enterFlight(true,true);chairRendezvous(e);save();return;
  }
  if(!e||e.npcPort||transit||!sensorVisible(e)||isHostile(e))return;
  if(key==='hail'){stack.length=0;enterFlight(true,true);focusId=e.id;hailWindfall(e);return}
  if(key==='divert'&&flight.auto===e.id&&flight.autoMode==='formation'&&chairHold(e)){
   const route=npcLanePlan(e,asterTradeGate(e)).entries;
   e.formedUp=true;e.routeLane=route[0];
   delete e.repairPlan;delete p.chairRun.held;
   closeChairRendezvous();
   log('Iven Kett · Left Verdant Reach on the diversion at Rook’s request');
   stack.length=0;enterFlight(true,true);save();return;
  }
  if(key==='scan'&&canScanShip(e)){scanShip(e);save();logPage()}
  if(key==='join'){stack.length=0;enterFlight(true,true);closeChairRendezvous();focusId=e.id;maneuver('formation',e);save()}
  return;
 }
 if(mode!=='station'||lastPortTab!=='concourse')return;
 const s=p.chairRun;
 if(key==='brief'&&chairPayrollJob()){
  stationPage('dispatch');showCommissionBrief(jobs().findIndex(job=>job.chairPayroll));return;
 }
 if(key==='book'&&!p.mission&&chairAvailable()&&(!s||s.phase==='lost')&&!chairShip()){
  const order=hash('Windfall/'+p.hullRegistry+'/'+(s?.count||0));
  p.chairRun={phase:'booked',count:52+order%37,order:Math.floor(order/37)%3,payroll:s?.payroll};
  log('Miri Oakes · Booked alongside Windfall for Juniper Reach');
 }else if(chairDestination()&&s?.phase==='signed'){
  if(!s.matched&&/^slip\d+$/.test(key)){
   s.matched=Number(key.slice(4))===s.received;s.wrong=!s.matched;
  }else if(s.matched&&['window','home'].includes(key)){
   s.choice=key;s.phase='home';
   s.paid=s.scan===s.received?1000:800;
   p.credits+=s.paid;
   log('Juniper Reach · Freight slip signed · '+s.paid+' cr · Return the tag to Miri');
  }else return;
 }else if(key==='hand'&&chairOrigin()&&s?.phase==='home'){
  s.phase='done';log('The spare chair · '+chairLetter(s));
 }else return;
 save();stationPage('concourse',key==='hand'?'chair':undefined);
}
function startChairRun(caseLoaded=false){
 const s=p.chairRun;
 if(s?.phase!=='booked')return;
 if(p.mission?.def?.chairPayroll){
  if(!caseLoaded||!p.mission.courier?.aboard||p.system!=='Colorado')return;
 }else if(!chairAvailable())return;
 const port=laneRoutePort('Pueblo Station');
 // Company group numbers start at zero. This single booked transport
 // has its own slot even when several Aster convoys share the corridor.
 const e=createAsterTrader(asterCarriers.indexOf('Gateway Shipping'),'transport',0,-1,false,false,port.pos.slice());
 const b=berthFrame(port,e);
 Object.assign(e,{chairRun:true,deliveryPort:port.name,asterLeg:'delivery',docked:true,
  pos:b.inside.slice(),vel:[0,0,0],cargo:{},cargoAge:{},backhaul:true,
  npcPort:{phase:'docked',age:0,duration:5,port:port.id,axis:b.axis,ticket:++portQueueTicket,berthRoute:{frame:b}}});
 p.asterCrossing??={group:-1,system:p.system,port:port.name,received:true,ships:[]};
 s.phase='flight';s.birth=e.hullBirth;
}
function receiveChairRun(e,port){
 const s=p.chairRun;
 if(s?.phase!=='flight'||e.hullBirth!==s.birth||port!=='Fort Bush')return;
 s.received=npcCargo(e)['Gate/Lane Parts']||0;
 s.scan=e.scanReport?.cargo?.['Gate/Lane Parts'];
 s.phase=s.received?'signed':'lost';
 // The scheduled flight terminates inside the receiving hangar.
 e.dead=true;
 log('Windfall · Juniper Reach received '+s.received+' relay parts');
}
