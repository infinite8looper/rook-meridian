'use strict';

// The lamp line and the four long patrols keep their own schedules. Local
// traffic shares the population budget with ships already in sight, including
// those long patrols, loaded carriers, and anyone the pilot followed here.
saffronFactions.driftWorks='Deep Space Engineering';
const driftWatchZones=[];
const driftJobs={
 watch:'Port watch',search:'Search wing',scout:'Passage scout',salvage:'Recovery skiff',
 packet:'Independent packet',supply:'Supply carrier',payroll:'Bonded carrier'
};
const driftFreight={
 company:{name:'Bearing West',station:berylReceiver,via:'gate:Tau-31',inbound:'Construction Machinery',outbound:'Beryllium',quantity:48},
 engineers:{name:'Copper Kite',station:berylReceiver,via:'gate:Tau-31',inbound:'Gate/Lane Parts',outbound:'Beryllium',quantity:36},
 stores:{name:'Linen Chest',station:'Java Station',via:'hole:Tau-37',inbound:'Consumer Goods',outbound:'Mining Machinery',quantity:42},
 bonded:{name:'Ninth Key',station:'Java Station',via:'hole:Kyushu',inbound:'Pharmaceuticals',outbound:'Niobium',quantity:24},
 coast:{name:'Tide Bell',station:'Cali Base',via:'hole:Kyushu',inbound:'Food Rations',outbound:'Cardamine',quantity:12},
 north:{name:'White Ash',station:'Cali Base',via:'hole:Tau-37',inbound:'Water',outbound:'Cardamine',quantity:14},
 east:{name:'Red Net',station:'Cali Base',via:'hole:Tau-29',inbound:'Oxygen',outbound:'Cardamine',quantity:10}
};
function registerDriftWatch(id,label,x,z,extent,rates,posts){
 const [density,repop,battle,relief]=rates;
 const zone={id,label,center:[x,0,z],radius:Array.isArray(extent)?Math.max(...extent):extent,
  basis:V.basis(),size:extent,additive:id!=='outer',density,repop,battle,relief,encounters:[]};
 for(const [kind,weight,fleet,level,run] of posts){
  const key='drift/'+id+'/'+(run||kind);
  const fitting=fleet==='outcast'?verdantPatrolFittings.outcast:fleet==='guild'?saffronFittings.guild:saffronFittings.company;
  const route={key,fleet,kind,level,fitting,area:zone,legs:[],name:label+' · '+driftJobs[kind],callsign:driftFreight[run]?.name,
   field:{pos:zone.center,contains:point=>gikkaPopulationDistance(zone,point)<=0},
   service:driftFreight[run],build:createDriftWorker,wander:driftWatchPoint,playerSlot:[62,-48,-110]};
  frontierPatrolSurveys.get('Tau-23').byKey.set(key,route);
  zone.encounters.push([key,weight]);
 }
 driftWatchZones.push(zone);
}
// The home watch and the escort patrol can both be busy when a new pilot
// arrives. Numbers are local budgets, restock interval, battle cap and respite.
const driftHarbor=[9,10,6,20],driftField=[5,20,4,35];
registerDriftWatch('amber','Amber receiving line',-14811,22920,4000,driftHarbor,[
 ['watch',14,'berylMiner',10],['supply',10,'berylMiner',10,'company'],['supply',12,'driftWorks',10,'engineers']]);
registerDriftWatch('indigo','Indigo sorting yard',394,-15756,4000,driftHarbor,[
 ['watch',23,'guild',10],['supply',8,'guild',10,'stores'],['payroll',8,'guild',10,'bonded']]);
registerDriftWatch('verdant','Verdant roadstead',15790,-5625,4000,driftHarbor,[
 ['scout',12,'outcast',12],['watch',22,'outcast',12],['packet',27,'outcast',12,'east']]);
registerDriftWatch('seam','Beryl seam',9164,20963,4000,[6,17,4,30],[
 ['search',6,'berylMiner',11],['salvage',80,'berylMiner',11]]);
for(const [id,label,x,z,rank] of [['east','Eastern narrows',23404,8002,12],['coast','Coast passage',21716,-14124,12],['north','North sound',6524,-26637,13]]){
 registerDriftWatch(id,label,x,z,4000,[9,10,4,15],[['watch',24,'outcast',rank],['packet',41,'outcast',rank,id]]);
}
registerDriftWatch('shelf','Castaway shelf',20916,-5328,[10000,7000,20000],driftField,[['scout',1,'outcast',12]]);
registerDriftWatch('guild','Stonecutters’ claim',-2538,-17071,[9000,7000,9000],driftField,[
 ['search',6,'guild',11],['salvage',80,'guild',11]]);
registerDriftWatch('bridge','Unfinished relay',-2432,22002,[16000,7000,8500],driftField,[['search',1,'berylMiner',11]]);
registerDriftWatch('outer','Cold approaches',6050,1952,[36049,13108,34677],[3,25,4,35],[['scout',1,'outcast',10]]);

function createDriftWorker(route,pos,slot){
 const faction=saffronFactions[route.fleet];
 const e=route.kind==='supply'?createRegionalTransport(faction,pos,slot):
  route.kind==='payroll'?createIronmereArmoredHull(faction,pos,slot):
  fitSaffronFighter(route.fleet,faction,pos,slot,route.fitting);
 if(route.kind==='payroll')e.vesselClass='Indigo bonded carrier';
 if(route.kind==='salvage')Object.assign(e,{ironmereScavenger:true,patrolTargetRange:1500,thetaJob:'scavenger_job'});
 if(route.service){
  e.personality='merchant';e.driftRun={returning:false};
  e.cargo={[route.service.inbound]:route.service.quantity};
 }
 e.driftWorker=true;
 return e;
}
function driftDestination(e,route){
 if(e.longhand)return mailDestination(e);
 return laneRoutePort(e.driftRun.returning?route.service.via:route.service.station);
}
function describeDriftWorker(e,route){
 const scan=e.scanReport;
 scan.ship=e.vesselClass;scan.role=driftJobs[route.kind];
 if(route.kind==='salvage'){describeIronmereScavenger(e,route);return}
 if(!route.service){
  scan.activity=route.kind==='watch'?'Guarding the approach':route.kind==='scout'?'Sweeping for traffic':'Searching the field';
  return;
 }
 scan.destination=driftDestination(e,route)?.name||route.area.label;
 scan.activity=e.npcPort?'Berth · '+e.npcPort.phase:e.driftRun.returning?'Outbound freight':'Delivering supplies';
}
function receiveDriftWorker(e,port){
 if(e.tern)signTern(e,port);
 if(e.longhand)signLonghand(e,port);
 if(e.scanReport){
  signAsterWaybill(e,port.name);
  if(!p.port)notify(e.name+' · Receipt signed at '+DisplayNames.text(port.name));
 }
 e.cargo={};e.cargoAge={};delete e.scanReport;e.scanned=false;
}
function loadDriftWorker(e){
 if(e.tern)loadTern(e);
 if(e.longhand)loadLonghand(e);
 const {outbound,quantity}=currentPatrolRoute(e.saffronPatrol).service;
 e.driftRun.returning=true;e.cargo={[outbound]:quantity};e.cargoAge={};
}
function driftWatchPoint(e,dt){
 const route=currentPatrolRoute(e.saffronPatrol);
 if(!route.service)return fieldWanderPoint(e,dt,route.field.pos,route.field.contains);
 if(e.npcPort){updateNpcPort(e,dt);return null}
 const dest=driftDestination(e,route);
 if(!dest)return null;
 if(dest.kind==='gate'){
  if(dist(e.pos,dest.pos)>950&&!e.returnMouth)return asterReturnFace(e,dest).fix;
  enterAsterReturnGate(e,dest,dt,ship=>{ship.dead=true;releasePatrolLeader(ship)});return null;
 }
 if(dest.kind==='hole'){
  if(dist(e.pos,dest.pos)>1100)return holeDockMount(dest);
  flyPatrolTerminal(e,dest,dt);return null;
 }
 const exit=berthFrame(dest,e).exit;
 if(dist(e.pos,exit)<140&&queueNpcBerth(e,dest,true,dt))return null;
 return exit;
}
function spawnDriftWatch({zone,pos,arrival},[key],state){
 const route=currentPatrolRoute(key);
 if(!route)return 0;
 // Keep scarce transports distinct and avoid an endless chain of skiffs
 // around one canister. Other roles remain eligible on a failed draw.
 const here=world.filter(e=>!e.dead&&e.saffronPatrol===key);
 const limit=route.kind==='salvage'?2:route.kind==='scout'?3:1;
 if(new Set(here.map(e=>e.patrolGroup)).size>=limit)return 0;
 const count=route.service||route.kind==='salvage'?1:route.kind==='scout'?1+Math.floor(Math.random()*2):2+Math.floor(Math.random()*2);
 const distance=arrival?1250:2750;
 const start=Math.random()*Math.PI*2;
 for(let n=0;n<14;n++){
  const angle=start+n*2.4;
  const lead=V.add(pos,[distance*Math.cos(angle),120*(n%5-2),distance*Math.sin(angle)]);
  if(!route.field.contains(lead))continue;
  const goal=route.service?laneRoutePort(route.service.station)?.pos:zone.center;
  if(!goal)continue;
  const heading=V.unit(V.sub(goal,lead)),yaw=Math.atan2(heading[0],heading[2]),basis=V.basis(yaw);
  const seats=Array.from({length:count},(_,i)=>mountToWorld(saffronWingOffset(i,route),lead,basis,1));
  const reserve=route.service?150:70;
  if(seats.some(pt=>dist(pt,flight.pos)<(arrival?800:2450)||
   world.some(q=>!q.dead&&!q.docked&&dist(q.pos,pt)<(q.r||0)+reserve)))continue;
  const group=state.next;
  for(const [place,pt] of seats.entries()){
   const e=createSaffronPatroller(route,route.fleet,state.next++,group,place,0,false,pt);
   Object.assign(e,{yaw,roll:0,pitch:0,vel:V.mul(basis[2],70)});
  }
  return count;
 }
 return 0;
}
function drawDriftWatch(request,state,max=1){
 return drawRegionalPopulation(request,state,max,spawnDriftWatch);
}
function driftWatchActive(){
 return p.system==='Tau-23'&&p.verdantSurvey&&p.driftYards&&surveyPilotEligible()&&!p.port&&!p.mission;
}
function populateDriftWatch(pos){
 if(!driftWatchActive())return;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 if(state.driftHeartbeat!=null)return;
 state.driftHeartbeat=3;
 fillRegionalArrival(driftWatchZones,state,pos,drawDriftWatch);
}

// Keep the last observation readable after leaving the system, when neither
// the ship nor the local route is present in the pilot's current sky.
function driftFreightNote(entry){
 if(entry.driftService===longhandKey)return entry.cargo+'. '+glassPostStory();
 if(entry.driftService===ternKey){
  const signed=entry.waybills||[];
  return entry.cargo+'. '+(signed.length>=2?'Two scales, two slips. The difference was the weight of the packing. Eli wanted his mother’s name off the fault report.':
   signed.length?'One clerk signed. Eli folded the paper so carefully the crease ran between two digits.':'Eli keeps an old carbon copy tucked into the corner of the windscreen. I can just make out a surname.');
 }
 const service=frontierPatrolSurveys.get('Tau-23').byKey.get(entry.driftService)?.service;
 if(!service)return entry.cargo;
 const signed=entry.waybills?.[0],line=signed?.lines?.[0];
 const observed=line?' I counted '+line.seen+' on the way in. The clerk signed for '+line.received+'.':'';
 const route=entry.returning?'Coming out of ':'On the way to ';
 const note={
  'Bearing West':'The crew paint the next section number over the last. There are five shades of yellow on the bow.',
  'Copper Kite':'I could have drawn the missing stretch of relay from the shapes of those crates.',
  'Linen Chest':'Four pods with the same chalk list. The last entry on each is a pair of clean sheets.',
  'Ninth Key':'The medicine goes in under seal. They weigh the empty lockbox before the niobium goes aboard.',
  'Tide Bell':'A packet that small carries one hot meal for every seat at the far end.',
  'White Ash':'The north boats bring water in the same tanks they use for ballast. I watched them check every cap.',
  'Red Net':'I could hear the bottle rack ringing over the open channel.'
 }[service.name];
 return route+DisplayNames.text(service.station)+' · '+entry.cargo+'. '+note+observed;
}
function driftReadable(e){
 return e?.driftWorker&&!e.dead&&!e.docked&&(e.driftRun||e.ironmereScavenger)&&
  driftWatchActive()&&!transit&&!warp&&!flight.sequence&&sensorVisible(e);
}
function scanDriftWorker(id){
 const e=getE(id);
 if(mode!=='menu'||page!=='log'||!driftReadable(e)||!canScanShip(e))return;
 if(scanShip(e))sound('scan');
 logPage();
}
function driftWatchLog(){
 if(!driftWatchActive())return '';
 const contacts=world.filter(driftReadable).sort((a,b)=>dist(a.pos,flight.pos)-dist(b.pos,flight.pos));
 if(!contacts.length)return '';
 const rows=contacts.map(e=>{
  const report=e.scanReport,route=currentPatrolRoute(e.saffronPatrol);
  let actions=button('Select','lock:'+e.id,'smallBtn');
  if(canScanShip(e))actions+=button(report?'Scan again':'Scan hold','driftscan:'+e.id,'smallBtn');
  if(!e.npcPort&&!isHostile(e)&&flight.auto!==e.id)actions+=button('Follow','contactwing:'+e.id,'smallBtn');
  const status=report?DisplayNames.text(report.destination)+' · '+scanCargoText(report):driftJobs[route.kind];
  return '<p><b>'+esc(e.name)+'</b> · '+displayDistance(dist(e.pos,flight.pos))+'<br>'+esc(status)+'</p><div class="actions">'+actions+'</div>';
 });
 return '<details class="freight-bills" open><summary>Local traffic · Drift-23</summary>'+
  '<p>Scan within 2 km. Follow a delivery to get the signed receipt in your notebook. Recovery skiffs can take loose freight before you reach it.</p>'+rows.join('')+'</details>';
}
