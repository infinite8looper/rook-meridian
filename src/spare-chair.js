'use strict';

// Iven's Threshold Freight run is independent of the mission slot. The
// signed manifest, the dealer's stock and Miri's note all refer to one hull.
function chairOrigin(){return p.system==='Colorado'&&p.port==='Pueblo Station'}
function chairDestination(){return p.system==='New York'&&p.port==='Fort Bush'}
function chairShip(){return world.find(e=>e.chairRun&&e.hullBirth===p.chairRun?.birth&&!e.dead)}
function chairAvailable(){
 return chairOrigin()&&!p.mission&&(p.slot==='free'||p.chapter>=13)&&
  factionDisposition(factionStanding('Gateway Shipping'))!=='Hostile'&&
  CommodityMarkets.stock(p.system,p.port)?.includes('Gate/Lane Parts')&&
  !!laneRoutePort('gate:New York')?.builtGate&&!concordGateRestriction(laneRoutePort('gate:New York'));
}
// A saved call is the last place the pilot saw Windfall. Only a signed
// receipt can establish that she has finished unloading.
function chairTrace(){
 if(p.asterDispatches?.some(t=>t.ship.chairRun))return 'New York';
 return p.asterCalls?.find(c=>c.ships.some(ship=>ship.chairRun))?.system;
}
function chairFix(){
 const phase=p.chairRun?.phase;
 if(!phase||phase==='done'||transit)return;
 const inbound=phase==='signed'||phase==='flight'&&(chairShip()?p.system:chairTrace())==='New York';
 if(phase==='flight'&&chairShip()&&!inbound)return;
 return tradeLeadDestination(inbound?{system:'New York',port:'Fort Bush'}:{system:'Colorado',port:'Pueblo Station'});
}
function chairSlip(title,body,actions=''){
 return '<article class="section leftcard quay-pair chair-slip"><header><span class="eyebrow">The spare chair · '+title+
  '</span></header><p>'+esc(body)+'</p>'+(actions?'<div class="actions">'+actions+'</div>':'')+'</article>';
}
function chairNote(){
 const s=p.chairRun;
 if(!s)return '';
 if(s.phase==='booked')return 'Launch from Verdant Reach. Let Windfall clear the doors, then open Pilot log to scan the hold and join formation. Stay with him through the Meridian gate.';
 if(s.phase==='lost')return 'Windfall missed the run. Return to Miri’s desk at Verdant Reach for the next sailing.';
 if(s.phase==='signed')return 'Iven has unloaded at Juniper Reach in Meridian. Open the freight slips on the concourse to claim the drum.';
 if(s.phase==='home')return 'You earned '+num(s.paid)+' cr. Bring the signed tag back to Miri at Verdant Reach in Red Mesa. She wants to know where the chair ended up.';
 if(s.phase==='done')return chairLetter(s);
 if(p.mission)return 'Finish your current assignment to resume tracking Windfall.';
 if(chairDestination()&&chairShip())return 'Windfall is still inbound. Stay here at Receiving until the clerk posts the three slips.';
 if(p.system==='New York'&&chairShip())return 'Stay with Windfall until it docks. Ask for your own berth at Juniper Reach, then find the matching freight slip on the concourse.';
 if(chairTrace()==='New York')return 'Windfall took the Meridian gate. Meet Iven at Juniper Reach Station.';
 if(!chairShip())return 'You left before Iven crossed. Return to Red Mesa to pick up his trail.';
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
 if(person.id==='miri')return '<p><i>Miri has pinned the signed tag to her scales. For once the line marked “Weight” is blank.</i></p>';
 if(person.id==='iven')return s.choice==='home'?'<p><i>Iven picks a flake of green paint from his cuff. There’s more of it under his wedding ring.</i></p>':
  '<p><i>Iven has another photograph. On the far side of the glass a tiny Windfall is coming in to dock.</i></p>';
 return '';
}
function chairLetter(s){
 return s.choice==='window'
  ?'Alec sent Miri a photograph. The chair faces the window, two small boots on the rung. On the back he wrote, “This time he stayed awake for the whole approach.”'
  :'Miri saved Iven’s place at the supper table. His youngest has drawn a broad green stripe down the chair back so nobody else will sit there.';
}
function chairLog(){
 const s=p.chairRun;
 if(!s)return '';
 if(s.phase==='done')return '<details class="section"><summary>The spare chair · Miri’s letter</summary><p>'+esc(chairLetter(s))+'</p></details>';
 const e=chairShip(),seen=s.scan??e?.scanReport?.cargo?.['Gate/Lane Parts'];
 const scan=seen!=null?' · '+seen+' units scanned':'';
 const dest=chairFix();
 let orders=dest?button('Chart · '+DisplayNames.text(dest.name),'chair:locate','act'):'';
 if(!p.port&&!p.mission&&s.phase==='flight'&&e&&!e.npcPort&&!transit&&sensorVisible(e)&&!isHostile(e)){
  if(!seen&&canScanShip(e))orders+=button('Scan Windfall','chair:scan');
  if(flight.auto!==e.id||flight.autoMode!=='formation')orders+=button('Join formation','chair:join');
 }
 return chairSlip('Miri Oakes'+scan,chairNote(),orders);
}
function chairDesk(receipt){
 const s=p.chairRun;
 if(!s){
  if(!chairAvailable())return '';
  return chairSlip('Miri Oakes · Threshold Freight',
   'We pack kitchen chairs in empty copper drums. One lost its tag. Fly with Iven to Juniper Reach and match his cargo to a slip. 800 cr, plus 200 for a scan.',
   button('Fly alongside Windfall','chair:book','act primary'));
 }
 if(chairOrigin()&&s.phase==='lost'&&chairAvailable())return chairSlip('Miri’s desk',chairNote(),button('Book the next sailing','chair:book'));
 if(chairOrigin()&&s.phase==='home')return chairSlip('Miri’s desk',s.choice==='window'?
  'Someone’s written “For the children waiting on the watch” across the tag. Miri has a photograph tucked under her scales.':
  'Iven’s son signed for the chair. Under his name he drew the whole family, including the dog.',
  button('Give Miri the tag','chair:hand','act primary'));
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
function chairAction(key){
 if(key==='locate'&&mode==='menu'&&page==='log'){
  const dest=chairFix();if(dest)showClassDestination(dest);
  return;
 }
 if(mode==='menu'&&page==='log'&&!p.port&&!p.mission&&p.chairRun?.phase==='flight'){
  const e=chairShip();
  if(!e||e.npcPort||transit||!sensorVisible(e)||isHostile(e))return;
  if(key==='scan'&&canScanShip(e)){scanShip(e);save();logPage()}
  if(key==='join'){stack.length=0;enterFlight(true,true);focusId=e.id;maneuver('formation',e);save()}
  return;
 }
 if(mode!=='station'||lastPortTab!=='concourse')return;
 const s=p.chairRun;
 if(key==='book'&&chairAvailable()&&(!s||s.phase==='lost')&&!chairShip()){
  const order=hash('Windfall/'+p.hullRegistry+'/'+(s?.count||0));
  p.chairRun={phase:'booked',count:52+order%37,order:Math.floor(order/37)%3};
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
function startChairRun(){
 const s=p.chairRun;
 if(s?.phase!=='booked'||!chairAvailable())return;
 const port=laneRoutePort(p.port);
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
