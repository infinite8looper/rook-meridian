'use strict';

// An exchange with one ship and two loading crews. The ship always
// uses the same relay line with either load.
const millService={
 site:{name:'Cardiff Mining Facility',product:'Beryllium'},receiver:'Battleship Broadland',
 load:24,supply:'Mining Machinery',quantity:9,
 route:{key:'campus/mill',name:'Turnstile',fleet:'berylMiner',level:8,playerSlot:[44,22,-74],
  legs:[scholarsReachLanes[1].rings.filter((_,i,a)=>!i||i===a.length-1).map(([x,z])=>[x,0,z])],
  build:(route,pos,slot)=>campusShip(route,pos,slot,true)}
};
frontierPatrolSurveys.get('Cambridge').byKey.set(millService.route.key,millService.route);
function millCarrier(){return world.find(e=>e.cedarHaul?.mill&&!e.dead)}
function startMillShift(){
 if(!campusTrafficActive()||p.mission||p.saffronPatrols?.millShift)return;
 const {route,site,receiver}=millService;
 const mine=laneRoutePort(site.name),yard=laneRoutePort(receiver);
 if(!mine||!yard)return;
 const origin=[mine,yard].find(port=>p.port===port.name||!p.port&&dist(port.pos,flight.pos)<4200);
 if(!origin)return;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 state.millShift=true;
 berthWorksCarrier(state,route,origin,origin===mine?receiver:site.name,{mill:true},12);
}
function millLine(){
 return gridRing([millService.site.name+' → '+millService.receiver,0]);
}
function millCourse(e,dt){
 const plan=e.cedarHaul,port=laneRoutePort(plan.to);
 const first=millLine(),last=getE(first.mate),entry=e.patrolReverse?first:last,exit=e.patrolReverse?last:first;
 // The command ship receives freight on the opposite side from the
 // mine lane. Follow the clear flank in both directions before turning
 // onto the berth axis. Flying straight to the exit circles the stern.
 const yard=laneRoutePort(millService.receiver),frame=berthFrame(yard,e);
 const flank=V.unit(V.cross(frame.axis,[0,1,0]));
 const reach=V.add(frame.mouth,V.mul(frame.axis,430));
 const turn=V.add(reach,V.mul(flank,560));
 const across=V.add(yard.pos,V.mul(flank,560));
 const path=e.patrolReverse?[across,turn,reach]:[reach,turn,across];
 if(!e.patrolReverse||plan.final){
  while(plan.corner<path.length){
   const mark=path[plan.corner];
   if(dist(e.pos,mark)>42)return millApproach(e,mark,plan.from+plan.corner,dt);
   plan.corner++;
  }
 }
 if(!plan.final){
  if(rideWorksLine(e,entry,exit,dt))return true;
  plan.final=true;
  if(e.patrolReverse)return millApproach(e,path[0],port.id,dt);
 }
 const aim=berthFrame(port,e).exit;
 if(dist(e.pos,aim)<(e.patrolReverse?370:110)&&queueNpcBerth(e,port,true,dt))return true;
 return millApproach(e,aim,port.id,dt);
}
function rideWorksLine(e,entry,exit,dt){
 const axis=V.unit(V.sub(exit.pos,entry.pos));
 const rings=entry.gridRings.map(getE);
 const next=rings.filter(r=>r!==exit&&V.dot(V.sub(r.pos,e.pos),axis)>-100)
  .sort((a,b)=>dist(e.pos,a.pos)-dist(e.pos,b.pos))[0];
 if(next&&!laneOffline(next)){
  if(dist(e.pos,next.pos)<24&&flight.auto===e.id&&flight.autoMode==='formation'&&!canCoupleFormation(e,next)){
   e.vel=[0,0,0];e.cruise=false;e.cruiseCharge=0;return true;
  }
  if(dist(e.pos,next.pos)<24&&startNpcLane(e,next,exit)){
   if(transit?.formation!==e.id)updateNpcLane(e,dt);
   return true;
  }
  return millApproach(e,next.pos,next.id,dt);
 }
 if(next)return millApproach(e,exit.pos,exit.id,dt);
 return false;
}
function millApproach(e,pos,id,dt){
 return updateNpcRoute(e,dt,{id,pos,offLane:true,escortCheckpoint:true,r:0});
}

// The night class has one place on the return manifest. A radio order
// reserves the slot. Only the receiving crew can sign off on its contents.
const millParts={reader:'Optronics',press:'Construction Machinery'};
function millOffer(e){
 return campusTrafficActive()&&!p.millSlip&&e?.cedarHaul?.mill&&e.patrolReverse&&
  worksInReach(e)&&e.scanReport?.cargo?.Beryllium===millService.load;
}
function millOrder(key){
 if(page!=='log'||!millOffer(millCarrier())||!Object.hasOwn(millParts,key))return;
 p.millSlip={part:key};
 log('The ninth case · I asked Amber Crossing to save room for the '+key+'.');
 save();logPage();
}
function packMillCase(e){
 const s=p.millSlip,plan=e.cedarHaul;
 delete plan.case;
 if(e.patrolReverse||!s?.accepted||s.received)return;
 plan.case=millParts[s.part];
 e.cargo[millService.supply]--;
 e.cargo[plan.case]=1;
}
function signMillCase(e,port){
 const s=p.millSlip;
 if(!s||s.received)return;
 const arrived=(name,n)=>e.scanReport?.cargo?.[name]===n&&npcCargo(e)[name]===n;
 if(port.name===millService.receiver&&!s.accepted&&arrived(millService.site.product,millService.load)){
  s.accepted=true;
  log('The ninth case · Amber Crossing has the ore. Turnstile will bring the '+s.part+' back.');
  if(!p.port)notify('Watch for Turnstile’s release · Scan the ninth case and join again',6500);
 }else if(port.name===millService.site.name&&s.accepted&&e.cedarHaul.case===millParts[s.part]&&
    arrived(e.cedarHaul.case,1)&&arrived(millService.supply,millService.quantity-1)){
  s.received=true;
  log('The ninth case · Meet Nel at Lantern Crossing Station for your fee.');
  if(!p.port)notify('Ninth case signed · Dock at Lantern Crossing Station',6000);
 }
}
function millReport(){
 const s=p.millSlip;
 if(!s){
  const e=millCarrier();
  if(e&&e.cedarHaul.to===millService.site.name&&!e.npcPort)return 'Turnstile is headed for Lantern Crossing Station. Join the ship there for the next beryllium run.';
  if(e?.cedarHaul.to===millService.receiver&&e.npcPort?.phase==='docked')return 'Turnstile will leave Amber Crossing with machinery. Follow it to Lantern Crossing Station for the next beryllium run.';
  return 'Launch at Lantern Crossing Station. Open the Pilot log and scan Turnstile within 2 km. Answer Nel, then join formation before the first relay.';
 }
 if(s.paid)return s.part==='reader'?
  'Nel · First thing we put under the reader was the pay slip. You could hear the sharp intake of breath all the way out on the apron.':
  'Nel · We pressed our names into brass. Da made two. He wears one on his coat and keeps the other in his pocket to practise.';
 if(s.received)return 'Nel · I’ve got the '+s.part+'. Come by the Lantern Crossing Station concourse for your 2,400 cr.';
 if(!s.accepted)return 'Stay with the scanned beryllium shipment to Amber Crossing. If you miss it, scan the next full load.';
 return 'Scan Turnstile after release from Amber Crossing and join again. Look for eight machinery cases and one case of '+millParts[s.part]+'. Follow it to Lantern Crossing Station.';
}
function millQuestion(){
 return '<p>Nel Voss · Da can strip a cutter blind. Hand him a work order and he’ll ask you to read the small print. We’ve started a class in the lamp room. Amber can give us a reader to throw the page on the wall, or a press so we can stamp our own letters. Which one goes in case nine?</p>'+
  button('Ask for the reader','mill:reader','act')+button('Ask for the press','mill:press','smallBtn');
}
function millDesk(){
 if(!campusTrafficActive()||!p.saffronPatrols?.millShift||![millService.site.name,millService.receiver].includes(p.port))return '';
 const claim=p.port===millService.site.name&&p.millSlip?.received&&!p.millSlip.paid;
 return '<article class="leftcard section"><span class="eyebrow">Nel Voss · Lantern night class</span><h2>The ninth case</h2>'+
  '<p>'+esc(millReport())+'</p>'+(!p.millSlip?'<p>Ride Turnstile to Amber Crossing and back. Scan both loads and bring the signed return slip to Lantern Crossing Station for 2,400 cr. If the line goes down, rejoin with '+esc(pilotKey('F4'))+' when clear.</p>':'')+
  (claim?button('Give Nel the receipt · 2,400 cr','mill:receipt','act'):button('Read the shift board','log','act'))+'</article>';
}
function collectMillFee(){
 if(mode!=='station'||lastPortTab!=='concourse'||p.port!==millService.site.name||!millDesk()||!p.millSlip?.received||p.millSlip.paid)return;
 p.millSlip.paid=true;p.credits+=2400;
 log('The ninth case · '+millReport());
 save();stationPage('concourse');notify('Nel’s receipt · 2,400 cr');
}
