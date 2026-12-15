'use strict';

// Optional work on the water line. Both signatures must come from the
// selected shuttle on this visit. Only a filed receipt survives departure.
const registerTitle='The night register';
const registerHome='Shinkaku Station';
const registerMarket='Freeport 6';
const registerTerms='Stay within 3 km of the shuttle until it docks. Scan the water on release and escort it home. Answer any claim through the pilot log. Collect 1,800 cr at Juniper Hollow. Docking early or leaving Drift-29 ends the job.';
const registerStory={
 request:'Tavi Orr · My brother chalks a line on the cistern every time the night shift changes. Eight lines now. Someone took those cabins off the water roll when they took the old pump out of service.',
 claim:'Mara Orr · They counted the cabins as empty because the pump went quiet. My mother still lives in number three. Pledge eight cans at Juniper or have the station issue eight against your fee. Otherwise we stop the ship.',
 bond:'Tavi Orr · They made me open a household account to take your bond. There’s a box for an address. I wrote all eight.',
 hold:'Mara Orr · Mother asked who brought the water. I told her a pilot with eight empty brackets in the hold.',
 guard:'Tavi Orr · They let the greenhouse draw first again. I took a can up to number three on my way off shift. My mother asked why my sister’s ship wasn’t at its berth.'
};
const registerRoute={key:'hollow/night',fleet:'zoner',level:10,name:'Pump watch',callsigns:['Mara Orr','Hess · Pump watch'],legs:[],
 area:{label:'Juniper night register'},kind:'watch',playerSlot:[75,15,-105],
 build:(_route,pos,slot)=>Object.assign(fitSaffronFighter('company','Zoners',pos,slot,
  {...saffronFittings.company,armor:1,shield:650,guns:[['Starbeam',2]],mines:0,noDisruptor:true}),
  {registerWing:true,freightTruce:true}),wander:registerBearing};
frontierPatrolSurveys.get('Tau-29').byKey.set(registerRoute.key,registerRoute);
function registerCrew(s=p.nightRegister){
 return s&&p.system==='Tau-29'&&world.find(e=>!e.dead&&e.cedarHaul?.hollow===s.rig&&e.patrolSlot===s.slot);
}
function registerOffer(e){
 return !p.nightRegister&&hollowShiftEligible()&&worksInReach(e)&&e.cedarHaul.hollow&&
  !e.patrolReverse&&e.scanReport&&canScanShip(e)&&!isHostile(e)&&hollowService(e).receiver===registerHome;
}
function registerBearing(e){
 const s=p.nightRegister,crew=registerCrew(s);
 if(crew&&s.group===e.patrolGroup){
  if(s.phase==='claim')return s.post;
  if(s.phase==='guard'&&!crew.npcPort)return crew.pos;
 }
 // Return to the pumping camp by way of the outside of the ice field.
 const home=[-33620,710,-11800];
 if(dist(e.pos,home)<220){e.dead=true;releasePatrolLeader(e);return null}
 return home;
}
function registerTarget(e){
 const s=p.nightRegister;
 if(s?.phase!=='guard')return null;
 const crew=registerCrew(s);
 if(!crew||crew.npcPort)return null;
 if(e.registerWing&&e.patrolGroup===s.group&&!e.patrolPlace&&dist(e.pos,crew.pos)<1150)return crew;
 if(e===crew||e.patrolFleet==='juniperWorks'){
  return nearest(world.filter(q=>q.registerWing&&q.patrolGroup===s.group&&!q.dead&&!q.fleeing&&dist(q.pos,e.pos)<1150),e.pos)||null;
 }
 return null;
}
function callRegisterWing(s,crew){
 const service=hollowService(crew),lane=service.route.legs[0],along=V.unit(V.sub(lane[0],lane[1]));
 const basis=V.basis(Math.atan2(-along[0],-along[2]));
 const state=p.saffronPatrols;
 for(let i=0;i<14;i++){
  // Approach from the gap between lights, well outside the berth.
  const post=V.add(lane[1],V.mul(along,2150+i*135));
  const seats=[-1,1].map(side=>mountToWorld([side*105,240+i*39,0],post,basis,1));
  if(seats.some(pt=>dist(flight.pos,pt)<1650||world.some(q=>!q.dead&&!q.docked&&dist(pt,q.pos)<(q.r||0)+100)))continue;
  s.post=V.add(post,[0,190,0]);
  const group=state.next;
  s.group=group;
  for(const [place,pos] of seats.entries()){
   const wing=createSaffronPatroller(registerRoute,'zoner',state.next++,group,place,0,false,pos);
   wing.yaw=Math.atan2(-along[0],-along[2]);wing.vel=V.mul(along,-35);
  }
  return true;
 }
 return false;
}
function registerMessage(s,text){
 log(registerTitle+' · '+text);
 if(!p.port)notify(text,6200);
}
function endRegister(s,reason){
 s.phase='failed';s.reason=reason;
 dismissPumpWatch();
 registerMessage(s,reason);
}
function dismissPumpWatch(){
 for(const e of world)if(e.registerWing&&!e.retaliating)e.aggressed=false;
}
function registerDelivery(e,port){
 const s=p.nightRegister;
 if(!s||e!==registerCrew(s))return;
 if(s.phase==='out'&&port.hollowRig===s.rig){
  if(!e.scanReport)return endRegister(s,'The supply copy was missing at the cutter.');
  s.phase='loading';registerMessage(s,e.name+' is loading. Scan again when the lower rail clears.');
 }else if(['claim','guard','settled'].includes(s.phase)&&port.name===registerHome){
  const expected=hollowService(e).load;
  if(e.scanReport?.cargo.Water!==expected||e.cargo?.Water!==expected||!s.choice)
   return endRegister(s,'The clerk closed the manifest without a countersigned water scan.');
  dismissPumpWatch();s.phase='filed';s.pay=s.choice==='bond'?1160:1800;
  registerMessage(s,s.choice==='hold'?'Both copies signed. Bring eight Water to Juniper Hollow. See Pilot log for suppliers.':
   'Both copies signed. Collect '+num(s.pay)+' cr at Juniper Hollow.');
 }
}
function answerRegister(s,choice){
 s.choice=choice;
 s.phase=choice==='guard'?'guard':'settled';
 for(const e of world)if(e.registerWing&&e.patrolGroup===s.group&&!e.dead&&choice==='guard')e.aggressed=true;
 registerMessage(s,choice==='guard'?'Pump watch is moving to intercept. Protect '+s.name+' until final approach.':
  choice==='bond'?'The clerk reserved 640 cr from your fee for the cabins.':'Eight cans pledged. Bring the water to Juniper Hollow.');
}
function updateNightRegister(dt){
 const s=p.nightRegister;
 if(!s||['filed','paid','failed'].includes(s.phase))return;
 if(!hollowShiftEligible()||!p.saffronPatrols?.nightWatch)return endRegister(s,'The ship left your watch. No fee was filed.');
 const crew=registerCrew(s);
 if(!crew||isHostile(crew))return endRegister(s,'Contact lost with '+s.name+'. The clerk closed your copy.');
 if(dist(flight.pos,crew.pos)>3000){
  if(!s.away)registerMessage(s,'Return to within 3 km of '+s.name+' in 12 seconds.');
  s.away=(s.away||0)+dt;
  if(s.away>=12)return endRegister(s,'You lost contact with '+s.name+' on the channel.');
 }else s.away=0;
 if(s.phase==='loading'&&crew.patrolReverse&&!crew.npcPort){
  if(!callRegisterWing(s,crew))return;
  s.phase='claim';s.left=22;
  registerMessage(s,'Pump watch claims eight cans. Scan '+s.name+' and answer in Pilot log within 22 seconds.');
 }else if(s.phase==='claim'){
  s.left=Math.max(0,s.left-dt);
  if(!s.left||world.some(e=>e.registerWing&&e.patrolGroup===s.group&&(e.dead||e.aggressed||e.retaliating)))answerRegister(s,'guard');
 }
 if(s.phase==='guard'&&crew.npcPort)dismissPumpWatch();
}
function registerLanding(){
 const s=p.nightRegister;
 if(s&&['out','loading','claim','guard','settled'].includes(s.phase))endRegister(s,'You left the shuttle before the receiving clerk signed.');
}
function registerShortage(s){
 return s?.phase==='filed'&&s.choice==='hold'?Math.max(0,8-(p.cargo.Water||0)):0;
}
function registerSupplier(s){
 const count=registerShortage(s);
 if(!count)return '<p>Your eight cans are aboard. Return to Juniper Hollow for payment.</p>';
 const water=U.goods.find(g=>g.name==='Water'),total=counterQuote(water).buy*count;
 const space=holdSize()-load();
 const reason=space<count?'Free '+(count-space)+' more cargo spaces.':p.credits<total?'You need '+num(total-p.credits)+' more credits.':'';
 return '<p>The clerk has counted '+(8-count)+' of the eight cans on your manifest. '+reason+'</p>'+
  button('Buy '+count+' Water · '+num(total)+' cr','register:buy','act','',!!reason);
}
function registerDesk(){
 const s=p.nightRegister;
 if(hollowShiftEligible()&&p.port===registerMarket&&s?.phase==='filed'&&s.choice==='hold'){
  return '<article class="leftcard section"><span class="eyebrow">Lantern Hollow · Water counter</span><h2>'+
   registerTitle+'</h2>'+registerSupplier(s)+'</article>';
 }
 if(!hollowShiftEligible()||p.port!==registerHome)return '';
 let prompt='Scan a departing water shuttle within 2 km. Tavi will offer a paid watch in the pilot log.',actions='';
 if(s?.phase==='filed'){
  prompt=s.name+' delivered both loads. The cashier has your copies.';
  if(s.choice==='hold'){
   prompt+=' Hand over the promised eight cans, or cover the purchase with 640 cr of your fee. Lantern Hollow sells water.';
   actions=button('Give 8 Water · collect 1,800 cr','register:collect','act','',!(p.cargo.Water>=8))+
    button('Cover from fee · collect 1,160 cr','register:cover','smallBtn');
  }else actions=button('Collect '+num(s.pay)+' cr','register:collect','act');
 }else if(s?.phase==='paid')prompt=registerStory[s.choice];
 else if(s?.phase==='failed'){
  prompt=s.reason;actions=button('Request a fresh watch','register:reset','smallBtn');
 }else if(s)prompt='You signed on with '+s.name+'. Check the pilot log for its current position.';
 return '<article class="leftcard section"><span class="eyebrow">Tavi Orr · Night clerk</span><h2>'+registerTitle+
  '</h2><p>'+esc(prompt)+'</p>'+actions+'</article>';
}
function registerContact(){
 const s=p.nightRegister;
 if(s&&!['failed','filed','paid'].includes(s.phase))return registerCrew(s);
}
function registerLog(){
 if(!hollowShiftEligible())return '';
 const s=p.nightRegister,crew=s?registerContact():world.find(registerOffer);
 if((!s&&!crew)||s?.phase==='paid')return '';
 let copy,actions='';
 if(!s){
  copy=registerStory.request+' '+registerTerms;
  actions+=button('Ride with '+crew.name,'register:ride'+crew.id,'smallBtn');
 }else if(s.phase==='failed')copy=s.reason+' Speak to the night clerk at Juniper Hollow for another flight.';
 else if(s.phase==='filed'){
  const need=registerShortage(s);
  copy=need?'You still owe '+need+' Water. Buy the balance from Lantern Hollow or cover it from your fee at Juniper Hollow.':
   'Dock at Juniper Hollow to collect '+num(s.pay)+' cr from Tavi Orr.';
  if(need&&canRouteToBerth(laneRoutePort(registerMarket)))actions+=button('Dock at Lantern Hollow','register:market','smallBtn');
  if(canRouteToBerth(laneRoutePort(registerHome)))actions+=button('Dock at Juniper Hollow','register:home','smallBtn');
 }
 else if(s.phase==='out')copy='Stay with '+s.name+' until the cutter signs for the supplies. Scan again when it leaves with the water.';
 else if(s.phase==='loading')copy='Wait by the cutter. As soon as '+s.name+' clears the rail, scan the water and answer the pump watch.';
 else if(s.phase==='claim'){
  copy=registerStory.claim+' '+Math.ceil(s.left)+' s to answer before the interception. ';
  if(!crew?.scanReport)copy+='Scan '+s.name+' within 2 km first.';
  else{
   copy+='A bond leaves 1,160 cr on delivery. Cargo or escort pays 1,800 cr. You can buy water at Lantern Hollow after the escort.';
   actions+=button('Bond 640 cr of my fee','register:bond','smallBtn');
   actions+=button('Deliver 8 Water at Juniper','register:hold','smallBtn');
   actions+=button('Refuse and defend the shuttle','register:guard','smallBtn');
  }
 }else copy=(s.phase==='guard'?'Defend '+s.name+' until the station takes over. ':'The pump watch has accepted the claim. ')+
  (crew?.scanReport?'Stay with the shuttle until the clerk signs.':'Scan the water before the shuttle docks.');
 if(s?.away>0&&!['failed','filed'].includes(s.phase))copy='Regain contact within '+Math.ceil(12-s.away)+' s. '+copy;
 if(crew&&s&&worksInReach(crew)){
  if(!crew.scanReport)actions+=button('Scan '+s.name,'hollowscan:'+crew.id,'smallBtn','',!canScanShip(crew));
  if(flight.auto!==crew.id&&!isHostile(crew))actions+=button('Join '+s.name,'contactwing:'+crew.id,'smallBtn');
 }
 return '<details class="freight-bills" open><summary>'+registerTitle+'</summary><section>'+esc(copy)+
  '<div class="actions">'+actions+'</div></section></details>';
}
function registerAction(key){
 if(!hollowShiftEligible()||transit||warp||flight.sequence)return;
 const s=p.nightRegister;
 if(key==='buy'&&mode==='station'&&lastPortTab==='concourse'&&p.port===registerMarket){
  const count=registerShortage(s);
  if(count&&tradeCommodity(U.goods.findIndex(g=>g.name==='Water'),count,false)){
   save();stationPage('concourse');
  }
  return;
 }
 if(mode==='station'&&lastPortTab==='concourse'&&p.port===registerHome){
  if(key==='reset'&&s?.phase==='failed')delete p.nightRegister;
  else if(s?.phase==='filed'&&(key==='collect'||key==='cover'&&s.choice==='hold')){
   if(key==='cover'){s.choice='bond';s.pay=1160}
   if(s.choice==='hold'){
    if(!(p.cargo.Water>=8))return;
    handOverCargo('Water',8);
   }
   s.phase='paid';p.credits+=s.pay;
   log(registerTitle+' · '+registerStory[s.choice]);
  }else return;
  save();stationPage('concourse');return;
 }
 if(mode!=='menu'||page!=='log'||p.port)return;
 if(s?.phase==='filed'&&(key==='home'||key==='market'&&registerShortage(s))){
  const port=laneRoutePort(key==='home'?registerHome:registerMarket);
  if(canRouteToBerth(port)){stack.length=0;enterFlight();plotLocalCourse(port,true)}
  return;
 }
 if(/^ride[0-9]+$/.test(key)){
  const crew=getE(+key.slice(4));
  if(!crew||!registerOffer(crew))return;
  p.saffronPatrols.nightWatch=true;
  p.nightRegister={name:crew.name,rig:crew.cedarHaul.hollow,slot:crew.patrolSlot,phase:'out'};
  log(registerTitle+' · '+registerStory.request);
  doAction('contactwing:'+crew.id);save();return;
 }
 if(s?.phase!=='claim'||!['bond','guard','hold'].includes(key))return;
 const crew=registerCrew(s);
 if(!crew?.scanReport?.cargo.Water||isHostile(crew))return;
 answerRegister(s,key);save();logPage();
}
