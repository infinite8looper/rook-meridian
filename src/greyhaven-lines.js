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
 const s=p.pumpExchange;
 if(s?.rotor&&!s.received)return port.name===(s.caseAt||shiftHub);
 return port.name==='Leeds'&&s?.received&&!s.seen;
}
function startShiftLines(){
 if(!shiftOpen()||p.mission)return;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 for(const s of shiftServices){
  // Replace a lost hull only on a new visit to its loading desk.
  const atPlanet=p.pumpExchange?.received||p.pumpExchange?.caseAt==='Leeds';
  const desk=s.key==='bread'&&atPlanet?s.receiver:s.site.name;
  if(state.shiftLines?.[s.key]&&(p.port!==desk||shiftHull(s.key)))continue;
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
function shiftNotice(message){
 log('Before the whistle · '+message);
 if(!p.port)notify(message,7000);
}
function loseShiftCase(e){
 const job=p.pumpExchange;
 if(!job?.rotor||job.received||job.caseAt&&job.caseAt!=='aboard'||!e.cedarHaul?.pump||job.seal!==e.cedarHaul.seal)return;
 job.rotor=false;job.lost=job.seal||'the first case';
 delete job.caseAt;delete job.seal;
 shiftNotice('We lost '+job.lost+'. Take a fresh slip to Crosshead at Silver Crossing for a spare.');
}
// Leaving the sector retires its live ships. Unsigned consignments travel
// back under bond to Cobalt, even if we left mid-return. Never on Continue.
function leaveShiftLine(){
 const job=p.pumpExchange;
 if(!job?.rotor||job.received)return;
 if(job.caseAt==='aboard'||job.caseAt==='Leeds'||!job.caseAt&&shiftHull('bread')?.cedarHaul.pump){
  job.caseAt=shiftHub;job.recalled=true;
  shiftNotice('Nell recalled the unsigned case to Cobalt Crossing. Meet Ovenbird there when you return.');
 }
}
// A freight stamp requires the scanned manifest and the cargo that actually
// crossed the sill. A ship can return with shortages after an attack.
function signShiftLoad(e,port){
 const job=p.pumpExchange,plan=e.cedarHaul;
 if(!job||job.seen||!shiftOpen()||plan.to!==port.name)return;
 const matches=(name,n)=>e.scanReport?.cargo[name]===n&&npcCargo(e)[name]===n;
 let message;
 if(!job.rotor&&plan.shift==='rotor'&&port.name===shiftHub){
  if(!matches('Engine Components',8)){
   job.retry=true;
   shiftNotice('Cobalt needs a scan of all eight crates. Catch Crosshead on its next run from Silver Crossing.');
   return;
  }
  job.rotor=true;job.caseAt=shiftHub;job.serial=(job.serial||430)+1;job.seal='NM-'+job.serial;
  delete job.retry;delete job.lost;
  const oven=shiftHull('bread')?.npcPort;
  // Give the receiving crew time to carry the crate across the deck.
  if(oven?.phase==='docked'&&getE(oven.port)===port)oven.duration=Math.max(oven.duration,oven.age+10);
  message='Cobalt signed for all eight. Scan Ovenbird for '+job.seal+' and follow it down to Greyhaven.';
 }else if(job.rotor&&!job.received&&plan.shift==='bread'&&plan.pump&&job.seal===plan.seal){
  // Old pilots with an unnumbered case have no seal on either record.
  if(job.caseAt&&job.caseAt!=='aboard')return;
  if(npcCargo(e)['Engine Components']!==1)return loseShiftCase(e);
  if(port.name===shiftHub){
   job.caseAt=shiftHub;
   message='Back at Cobalt. Scan Ovenbird again after loading for Greyhaven.';
  }else if(port.name==='Leeds'&&matches('Engine Components',1)&&matches('Basic Alloy',16)&&
           e.scanReport.seal===plan.seal){
   job.received=true;delete job.caseAt;
   message='The pump is on the bench. Land at Greyhaven and meet Nell on the concourse.';
  }else{
   job.caseAt='Leeds';
   message='No matching slip. Ovenbird will take the case back to Cobalt with the rations. Scan again on the way down.';
  }
 }else if(job.choice&&plan.shift==='bread'&&port.name===shiftHub&&plan.first===job.choice&&
          matches('Food Rations',job.choice==='wash'?12:24)&&(job.choice!=='wash'||matches('Water',12))){
  job.seen=true;
  message=job.choice==='wash'?'The first hot showers are running. Cobalt put your name on the first towel.':
   'The cook sent up a tray of warm rolls. Your name is on the little one in the corner.';
 }else return;
 shiftNotice(message);
}
function packShiftLoad(e){
 const plan=e.cedarHaul,s=p.pumpExchange;
 delete plan.pump;delete plan.first;delete plan.seal;
 if(plan.shift!=='bread'||!s)return;
 if(s.rotor&&!s.received&&(s.caseAt||shiftHub)===plan.from){
  e.cargo[plan.to==='Leeds'?'Basic Alloy':'Food Rations']--;
  e.cargo['Engine Components']=1;plan.pump=true;
  s.caseAt='aboard';delete s.recalled;
  if(s.seal)plan.seal=s.seal;
 }else if(plan.to===shiftHub&&s.choice){
  plan.first=s.choice;
  if(s.choice==='wash')e.cargo={'Food Rations':12,Water:12};
 }
}
// Keep the clerk's task on the same cockpit sight as Objective. A
// docked or distant ship is represented by a public berth, never by
// its hidden hull. Only a live scan can certify what the ferry carries.
function pumpGuidance(){
 const s=p.pumpExchange;
 if(!s||s.seen||p.port||p.mission||routeEnd||flight.localCourse||!shiftOpen())return;
 const service=shiftServices[s.rotor?1:0],e=shiftHull(service.key),plan=e?.cedarHaul;
 const together=e&&(transit?.formation===e.id||flight.autoMode==='formation'&&flight.auto===e.id);
 if(!together&&(flight.autoMode==='formation'&&flight.auto!=null||p.greyhavenWatch==='clock'&&clockMark()))return;
 const port=name=>laneRoutePort(name);
 const note=(target,title,hint,command)=>{
  if(!target)return;
  if(command&&target.id!==focusId)command='KeyN';
  if(transit||warp||flight.sequence||flight.dockingWait||flight.auto===target.id&&['F2','F3'].includes(command))command=null;
  return {target,title,hint,command};
 };
 if(s.received&&!s.choice){
  const landing=port('Leeds');
  const action=flight.autoMode==='dock'&&flight.auto===landing?.id?'Docking at Greyhaven':
   (focusId===landing?.id?'':'Objective (N) · ')+'Dock (F3)';
  return note(landing,'Pump received · 3,600 cr',action+' · Meet Nell on the concourse','F3');
 }
 const name=service.name,phase=e?.npcPort?.phase;
 const unsigned=s.rotor&&!s.received&&(s.caseAt==='Leeds'||plan?.pump&&plan.to===shiftHub);
 const from=s.choice||unsigned?'Leeds':service.site.name;
 const to=from===service.site.name?service.receiver:service.site.name;
 const desk=port(from),destination=port(to);
 const title=unsigned?'Unsigned · '+name:s.choice?(s.choice==='wash'?'Washhouse':'Bakery')+' · '+name:
  s.seal?name+' · '+s.seal:s.lost?'Spare · '+name:name+' · Eight cases';
 const waiting=phase==='docked'||phase==='launchqueue';
 if(!e||waiting||plan.to!==to||s.rotor&&!s.choice&&!plan.pump){
  const where=DisplayNames.text(from);
  if(waiting&&plan.to===from&&desk&&dist(flight.pos,navigationPoint(desk))<3800){
   const seconds=Math.ceil(e.npcPort.duration-e.npcPort.age);
   return note(desk,title,(phase==='docked'&&seconds>0?'Loading · '+seconds+'s':'Awaiting clearance')+' · Select '+name+' (N) after launch');
  }
  return note(desk,title,'Meet '+name+' at '+where+' · Objective (N) · '+(e?'Go To (F2)':'Dock (F3)'),e?'F2':'F3');
 }
 if(phase==='launch')return note(port(from),title,'Stand clear of the launch rail · Objective (N) once '+name+' clears');
 const where=DisplayNames.text(to),seen=sensorVisible(e);
 if(phase==='approach'||phase==='queue')return note(destination,title,
  (phase==='queue'?'Holding for a berth':'Docking at '+where)+' · Wait for the receipt');
 if(!seen||e.npcLane&&!together)return note(destination,title,'Meet the shipment at '+where+' · Objective (N) · Go To (F2)','F2');
 const pick=focusId===e.id?'':'Objective (N) · ';
 const report=e.scanReport,load=report?.cargo;
 const signed=s.choice?load?.['Food Rations']===(s.choice==='wash'?12:24)&&(s.choice!=='wash'||load.Water===12):
  s.rotor?(unsigned?load?.['Food Rations']===23:load?.['Basic Alloy']===16)&&load['Engine Components']===1&&report.seal===s.seal:
  load?.['Engine Components']===8;
 if(!signed){
  if(transit)return note(e,title,'Scan after lane exit · Before '+where+' unloads');
  if(!canScanShip(e))return note(e,title,pick+'Close to 2 km · Scan (O)',together?null:'F2');
  return note(e,title,pick+(report?'Check load · Scan again (O)':'Scan (O)'+(together?' before unloading':' · Formation (F4)')),'KeyO');
 }
 const cargo=unsigned?'1 pump + 23 rations':s.choice?(s.choice==='wash'?'12 water + 12 rations':'24 rations'):s.rotor?'1 pump + 16 alloy':'8 engine parts';
 if(isHostile(e))return note(destination,title,'Escort refused · Meet the shipment at '+where,'F2');
 return note(e,title,cargo+' · '+(together?'Stay with '+name+' to '+where:pick+'Formation (F4)'),together?null:'F4');
}
// Keep the actual control alive while the range and clock change. Validate
// both the command and contact again if the berth changed during a press.
function pumpControl(order){
 if(!order?.command)return;
 const {target,command}=order;
 const label=({KeyN:'Select '+DisplayNames.text(target.name),KeyO:'Scan '+target.name,F4:'Join '+target.name,F2:'Go To',F3:'Dock'})[command];
 return {label,action:'pumphelm:'+command+'/'+target.id};
}
function pumpHelm(key){
 if(mode!=='flight')return;
 const live=pumpControl(pumpGuidance());
 if(live&&live.action==='pumphelm:'+key)keyFlight(key.split('/')[0],{});
}
function pumpWatchButton(){
 const s=p.pumpExchange;
 if(!s||s.seen||!shiftOpen()||!clockMark()||p.port||flight.localCourse||flight.autoMode==='formation'||transit||warp||flight.sequence)return '';
 const clock=p.greyhavenWatch==='clock';
 return button(clock?'Show pump orders':'Show sample orders',clock?'pump:case':'pump:samples','smallBtn');
}
function pendingPumpLog(){
 if(!p.pumpExchange||p.pumpExchange.seen||!surveyPilotEligible())return '';
 return '<article class="card"><h3>Before the whistle · Greyhaven</h3><p>'+esc(shiftBrief())+'</p></article>';
}
function shiftBrief(){
 const s=p.pumpExchange;
 const tag=s?.seal?'Case '+s.seal+'. ':s?.lost?'Replace '+s.lost+'. ':s?.retry?'Missing receipt. ':'';
 return tag+shiftInstructions(s);
}
function shiftInstructions(s){
 if(!s)return 'Crosshead takes panels to Silver Crossing and brings back engine parts. Ovenbird takes alloy down to Greyhaven and returns with food. Scan within 2 km and join formation.';
 if(s.choice&&!s.seen&&!shiftHull('bread'))return 'Visit Greyhaven and scan Ovenbird leaving for Cobalt Crossing to see what Nell did with your order.';
 if(s.choice)return s.seen?'Nell left a message at the desk.':'Scan Ovenbird leaving Greyhaven and follow it to Cobalt Crossing to see what Nell did with your order.';
 if(s.received)return 'Land at Greyhaven. Find Nell on the concourse to collect 3,600 cr and set the first shift.';
 const key=s.rotor?'bread':'rotor',e=shiftHull(key),line=shiftServices.find(q=>q.key===key);
 const where=DisplayNames.text(line.site.name),name=line.name;
 if(!e&&s.caseAt==='Leeds')return 'The unsigned case is at Greyhaven. Visit the planetary desk to meet the return ferry.';
 if(!e)return (s.recalled?'Nell recalled the unsigned case. ':'')+'Visit '+where+' for the next sailing of '+name+'.';
 if(s.caseAt==='Leeds'||e.cedarHaul.pump&&e.cedarHaul.to===shiftHub)return 'Unsigned. Follow Ovenbird back to Cobalt Crossing with the rations. Scan it again after it loads alloy for Greyhaven.';
 const correct=e.npcPort?.phase!=='docked'&&e.cedarHaul.to===line.receiver&&(!s.rotor||e.cedarHaul.pump);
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
  controls='<p>Launch and open Orders. Select Crosshead, scan within 2 km and join formation. At Cobalt wait for Ovenbird to launch, then repeat. Follow both loads through unloading, then land at Greyhaven for 3,600 cr.</p>'+button('Take the two delivery slips','pump:book','act');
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
 if(mode==='menu'&&page==='log'&&pumpWatchButton()&&(key==='case'||key==='samples')){
  p.greyhavenWatch=key==='case'?'pump':'clock';save();logPage();return;
 }
 if(mode!=='station'||lastPortTab!=='concourse'||!pumpDesk())return;
 const s=p.pumpExchange;
 if(!s&&key==='book'){p.pumpExchange={};p.greyhavenWatch='pump'}
 else if(s?.received&&!s.choice&&p.port==='Leeds'&&['wash','oven'].includes(key)){
  s.choice=key;p.greyhavenWatch='pump';p.credits+=3600;
  notify('Two signed slips · 3,600 cr');
 }else return;
 log('Before the whistle · '+shiftBrief());save();stationPage('concourse');
}
