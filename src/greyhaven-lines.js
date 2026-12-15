'use strict';

// The foundry and the pump crews use different ships. Both bills meet
// at Cobalt's receiving door, alongside the separate Greywether operation.
const shiftHub='Stokes Mining Station';
saffronFactions.shiftSupply='Border World Exports';
const shiftServices=[
 {key:'rotor',receiver:shiftHub,site:{name:'Glasgow Outpost',product:'Engine Components'},
  load:8,supply:'Hull Panels',quantity:16,line:2,
  name:'Crosshead',fleet:'shiftSupply',role:'Machinery lighter'},
 {key:'bread',receiver:'Leeds',site:{name:shiftHub,product:'Basic Alloy'},
  load:17,supply:'Food Rations',quantity:24,line:1,
  name:'Ovenbird',fleet:'greyMiner',role:'Canteen ferry'}
];
for(const service of shiftServices){
 const line=greyhavenLanes[service.line],rings=line.rings;
 service.first=line.from;
 service.lane=line.from+' → '+line.to;
 service.route={key:'grey/'+service.key,registry:service.key==='rotor'?'Rhino':'Clydesdale',name:service.name,callsign:service.name,fleet:service.fleet,
  level:6,playerSlot:[44,22,-74],legs:[[rings[0],rings.at(-1)].map(([x,z])=>[x,0,z])],
  build:(route,pos,slot)=>campusShip(route,pos,slot,true)};
 greyhavenFreightSurvey.byKey.set(service.route.key,service.route);
}
function shiftService(e){return shiftServices.find(s=>s.key===e.cedarHaul.shift)}
function shiftHull(key){return world.find(e=>e.cedarHaul?.shift===key&&!e.dead)}
function shiftOpen(){return chartedGreyhavenSky()&&!!p.greyhavenExtractionSurvey&&independentExtractionPilot()&&surveyPilotEligible()}
function shiftWaitsAtDesk(e,port){
 if(e.cedarHaul.shift==='rotor')return port.name==='Glasgow Outpost'&&!p.pumpExchange?.rotor;
 return port.name==='Leeds'&&p.pumpExchange?.received&&!p.pumpExchange.seen;
}
function startShiftLines(){
 if(!shiftOpen()||p.mission)return;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 for(const s of shiftServices){
  // Replace a lost hull only on a new visit to its loading desk.
  if(state.shiftLines?.[s.key]&&(p.port!==s.site.name||shiftHull(s.key)))continue;
  const ports=[s.site.name,s.receiver].map(laneRoutePort);
  if(ports.some(port=>!port)||!gridRing([s.lane,0]))continue;
  const origin=ports.find(port=>p.port===port.name||!p.port&&dist(flight.pos,navigationPoint(port))<3800);
  if(!origin)continue;
  (state.shiftLines??={})[s.key]=true;
  berthWorksCarrier(state,s.route,origin,origin===ports[0]?s.receiver:s.site.name,{shift:s.key},s.key==='bread'?24:10);
 }
}
function shiftCourse(e,dt){
 const plan=e.cedarHaul,service=shiftService(e),port=laneRoutePort(plan.to);
 const first=gridRing([service.lane,0]),last=getE(first.mate);
 const forward=plan.from===service.first;
 if(!plan.final){
  if(rideWorksLine(e,forward?first:last,forward?last:first,dt))return true;
  plan.final=true;
 }
 const aim=berthFrame(port,e).exit;
 if(dist(e.pos,aim)<125&&queueNpcBerth(e,port,true,dt))return true;
 return millApproach(e,aim,port.id,dt);
}
// A freight stamp requires the scanned manifest and the cargo that actually
// crossed the sill. A ship can return with shortages after an attack.
function signShiftLoad(e,port){
 const job=p.pumpExchange,plan=e.cedarHaul;
 if(!job||job.seen||!shiftOpen()||plan.to!==port.name||!e.scanReport)return;
 const matches=(name,n)=>e.scanReport.cargo[name]===n&&npcCargo(e)[name]===n;
 let message;
 if(!job.rotor&&plan.shift==='rotor'&&port.name===shiftHub&&matches('Engine Components',8)){
  job.rotor=true;
  const oven=shiftHull('bread')?.npcPort;
  // Give the receiving crew time to carry the crate across the deck.
  if(oven?.phase==='docked'&&getE(oven.port)===port)oven.duration=Math.max(oven.duration,oven.age+10);
  message='Cobalt signed for all eight. Scan Ovenbird on the Greyhaven run and follow the pump case down.';
 }else if(job.rotor&&!job.received&&plan.shift==='bread'&&plan.pump&&port.name==='Leeds'&&
          matches('Engine Components',1)&&matches('Basic Alloy',16)){
  job.received=true;
  message='The pump is on the bench. Land at Greyhaven and meet Nell on the concourse.';
 }else if(job.choice&&plan.shift==='bread'&&port.name===shiftHub&&plan.first===job.choice&&
          matches('Food Rations',job.choice==='wash'?12:24)&&(job.choice!=='wash'||matches('Water',12))){
  job.seen=true;
  message=job.choice==='wash'?'The first hot showers are running. Cobalt put your name on the first towel.':
   'The cook sent up a tray of warm rolls. Your name is on the little one in the corner.';
 }else return;
 log('Before the whistle · '+message);
 if(!p.port)notify(message,7000);
}
function packShiftLoad(e){
 const plan=e.cedarHaul,s=p.pumpExchange;
 delete plan.pump;delete plan.first;
 if(plan.shift!=='bread'||!s)return;
 if(plan.to==='Leeds'&&s.rotor&&!s.received){
  e.cargo['Basic Alloy']--;e.cargo['Engine Components']=1;plan.pump=true;
 }else if(plan.to===shiftHub&&s.choice){
  plan.first=s.choice;
  if(s.choice==='wash')e.cargo={'Food Rations':12,Water:12};
 }
}
function shiftBrief(){
 const s=p.pumpExchange;
 if(!s)return 'Crosshead takes panels to Silver Crossing and brings back engine parts. Ovenbird takes alloy down to Greyhaven and returns with food. Scan within 2 km and join formation.';
 if(s.choice)return s.seen?'Nell left a message at the desk.':'Scan Ovenbird leaving Greyhaven and follow it to Cobalt Crossing to see what Nell did with your order.';
 if(s.received)return 'Land at Greyhaven. Find Nell on the concourse to collect 3,600 cr and set the first shift.';
 const key=s.rotor?'bread':'rotor',e=shiftHull(key),line=shiftServices.find(q=>q.key===key);
 const where=DisplayNames.text(line.site.name),name=line.name;
 if(!e)return 'Visit '+where+' for the next sailing of '+name+'.';
 const correct=e.cedarHaul.to===line.receiver&&(!s.rotor||e.cedarHaul.pump);
 if(!correct)return 'Meet '+name+' at '+where+'. Wait for the outbound load, then scan it within 2 km and join formation.';
 const target=DisplayNames.text(line.receiver);
 return e.scanReport?'Follow '+name+' to '+target+' and stay until the clerk signs.':
  'Scan '+name+' within 2 km and join formation. Stay until unloading at '+target+'.';
}
function pumpDesk(){
 if(!shiftOpen()||p.mission||!['Glasgow Outpost',shiftHub,'Leeds'].includes(p.port))return '';
 const s=p.pumpExchange,clock=p.shiftClock?.choice;
 if(!s&&p.port!=='Glasgow Outpost')return '';
 let text,controls='';
 if(!s){
  const memory=clock==='wall'?'Dad’s clock is still hanging over the pay window. Someone winds it every morning. ':
   clock==='crew'?'I spent the back pay you got us on a secondhand pump. ':'I’m Nell Moss. I fix the pumps on the night shift. ';
  text=memory+'One of those eight crates on Crosshead holds my rotor. Last time it went round the belt twice and came back here with a different address. Will you see it through?';
  controls='<p>Launch here. Open the Pilot log, scan Crosshead within 2 km and join formation. At Cobalt, switch to Ovenbird and repeat. Follow both loads through unloading, then land at Greyhaven for 3,600 cr.</p>'+button('Take the two delivery slips','pump:book','act');
 }else if(s.choice)text=s.seen?(s.choice==='wash'?'You should have seen Dad. He came out of the showers with white hair. All this time I thought it was grey.':
  'The cook keeps putting me down for two breakfasts. I take the second one along to Dad. He still wakes up at four.') :
  'I set the valve for '+(s.choice==='wash'?'the washhouse':'the bakery')+'. '+shiftBrief();
 else if(s.received&&p.port==='Leeds'){
  text='The rotor fits. We can heat one header before the day shift starts. The washhouse wants a turn before the men go home. The cook wants steam for the morning bread. Which one gets it first?';
  controls=button('Run the showers · 3,600 cr','pump:wash','act')+button('Steam the ovens · 3,600 cr','pump:oven','smallBtn');
 }else{text=shiftBrief();controls=button('Read the shift board','log','act')}
 return '<article class="leftcard section"><span class="eyebrow">Nell Moss · Pump fitter</span><h2>Before the whistle</h2><p>'+esc(text)+'</p>'+controls+'</article>';
}
function pumpAction(key){
 if(mode!=='station'||lastPortTab!=='concourse'||!pumpDesk())return;
 const s=p.pumpExchange;
 if(!s&&key==='book')p.pumpExchange={};
 else if(s?.received&&!s.choice&&p.port==='Leeds'&&['wash','oven'].includes(key)){
  s.choice=key;p.credits+=3600;
  notify('Two signed slips · 3,600 cr');
 }else return;
 log('Before the whistle · '+shiftBrief());save();stationPage('concourse');
}
