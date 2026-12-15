'use strict';

// Two company hulls serve the same receiving door. Each has its own rig
// and keeps its registration as it works back along the unfinished relay.
const berylReceiver='Tau-31 Construction Site';
saffronFactions.berylMiner='Bretonia Mining and Manufacturing';
const berylServices=berylExtractors.map((site,i)=>{
 const key='beryl/'+(i+1),fleet='berylMiner';
 const company=saffronFactions[fleet];
 const points=[[-12802,240,22787],[8126,240,21049]];
 const route={key,name:i?'Salt Bird':'Glass Finch',fleet,level:11,playerSlot:[72,36,-82],
  legs:[points],build:(_route,pos,slot)=>createRegionalTransport(company,pos,slot)};
 // These are freight services, separate from the four patrol watches.
 frontierPatrolSurveys.get('Tau-23').byKey.set(key,route);
 return {route,site,receiver:berylReceiver,supply:i?'Oxygen':'Water',quantity:i?48:64,load:i?96:128};
});
function worksCarrier(e){return !!(e?.cedarHaul?.beryl||e?.cedarHaul?.hollow||e?.cedarHaul?.campus||e?.cedarHaul?.mill||e?.cedarHaul?.shift)}
function berthWorksCarrier(state,route,origin,other,assignment,delay){
 const slot=state.next++;
 const e=createSaffronPatroller(route,route.fleet,slot,slot,0,0,false,origin.pos.slice());
 const frame=berthFrame(origin,e);
 e.cedarHaul={...assignment,job:'transport',from:other,to:origin.name,final:true};
 e.cargo={};e.vel=[0,0,0];e.pos=frame.inside.slice();e.docked=!freightPatrolMoor(origin);
 e.yaw=Math.atan2(-frame.axis[0],-frame.axis[2]);e.pitch=0;e.roll=0;
 e.npcPort={port:origin.id,phase:'docked',duration:delay,age:0,committed:true,
  ticket:++portQueueTicket,axis:frame.axis,berthRoute:{frame}};
}
function startBerylHaulage(){
 if(p.system!=='Tau-23'||p.port&&p.port!==berylReceiver&&!dockedWalkerRig()?.berylRig||p.mission||!p.berylExtractionSurvey||!p.verdantSurvey||!surveyPilotEligible()||
    p.saffronPatrols?.berylShift||!activePatrolRoutes())return;
 const receiving=laneRoutePort(berylReceiver);
 if(!receiving||!berylServices.every(s=>cedarFreightPort(s.site.name)))return;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}};
 state.berylShift=true;
 for(const [i,{route,site}] of berylServices.entries()){
  // Start out of view. A pilot arriving at a rig should see ships coming
  // down the line, never a transport materialising on the exposed collar.
  const rig=cedarFreightPort(site.name);
  const origin=i&&p.port!==rig.name&&dist(flight.pos,rig.pos)>5000?rig:receiving;
  berthWorksCarrier(state,route,origin,origin===rig?berylReceiver:site.name,{beryl:i+1},i?28:7);
 }
}
function loadWorksCarrier(e){
 const plan=e.cedarHaul,service=plan.shift?shiftService(e):plan.mill?millService:plan.campus?campusService:plan.hollow?hollowService(e):berylServices[plan.beryl-1];
 [plan.from,plan.to]=[plan.to,plan.from];
 plan.final=plan.entered=false;e.patrolReverse=plan.to===service.receiver;
 if(plan.mill||plan.shift){plan.corner=0;e.routeLaneUsed=[]}
 if(plan.campus){
  // Latch the choice at launch. A live waypoint must never jump.
  plan.window=!e.patrolReverse&&p.campusLights?.choice==='window';
  plan.signal=p.campusLights?.choice==='lights';
 }
 e.cargo=e.patrolReverse?{[service.site.product||'Beryllium']:service.load}:{[service.supply]:service.quantity};
 if(plan.mill)packMillCase(e);
 if(plan.shift)packShiftLoad(e);
 delete e.scanReport;e.scanned=false;
}
function receiveWorksCarrier(e,port){
 if(e.scanReport){
  signAsterWaybill(e,port.name);
  if(!p.port)notify(e.name+' · Delivery signed at '+DisplayNames.text(port.name));
 }
 // A clerk's instruction replaces the generic receipt message on a job.
 if(e.cedarHaul.hollow)registerDelivery(e,port);
 if(e.cedarHaul.campus)signCampusRun(e,port);
 if(e.cedarHaul.mill)signMillCase(e,port);
 if(e.cedarHaul.shift){
  signShiftLoad(e,port);
  delete e.cedarHaul.pump;delete e.cedarHaul.seal;
 }
 // Supplies feed the rig, and the works process the return shipment.
 // Neither consignment is a second buyback lot.
 e.cargo={};e.cargoAge={};delete e.scanReport;e.scanned=false;
}
function flyWorksCarrier(e,dt){
 if(e.npcLane)return updateNpcLane(e,dt);
 if(e.npcPort)return updateNpcPort(e,dt);
 if(e.cedarHaul.shift)return shiftCourse(e,dt);
 if(e.cedarHaul.mill)return millCourse(e,dt);
 const plan=e.cedarHaul,port=cedarFreightPort(plan.to);
 const lane=currentPatrolRoute(e.saffronPatrol).legs[0];
 // Drift-29 splits traffic vertically. The unfinished Drift-23 relay
 // has two horizontal approaches and wider turns at the ends.
 const side=plan.campus?[0,e.patrolReverse?75:-75,0]:plan.hollow?[0,e.patrolReverse?150:-150,0]:[0,0,e.patrolReverse?190:-190];
 const entry=plan.window?[-6280,125,40060]:V.add(lane[e.patrolReverse?1:0],side);
 const end=V.add(lane[e.patrolReverse?0:1],side);
 if(!plan.entered&&dist(e.pos,entry)<(plan.campus?105:plan.hollow?140:500))plan.entered=true;
 if(!plan.final&&dist(e.pos,end)<(plan.campus?165:plan.hollow?215:550))plan.final=true;
 const target=plan.final?berthFrame(port,e).exit:plan.entered?end:entry;
 if(plan.final&&dist(e.pos,target)<(plan.hollow?235:135)&&queueNpcBerth(e,port,true,dt))return true;
 return updateNpcRoute(e,dt,{id:plan.final?port.id:e.saffronPatrol,pos:target,offLane:true,escortCheckpoint:true,r:0});
}
// Mobile debris is streamed just around the player. Never create new
// fragments inside a laden ship or directly across its braking path.
function berylChipConflict(e,pos,r){
 const gap=dist(pos,e.pos);
 if(gap>850)return false;
 // Leave room to swing either way after backing off the rail. A pilot
 // waiting beside the exit streams chips before the tug even releases.
 if(gap<260+r||e.npcPort?.berthRoute&&dist(pos,e.npcPort.berthRoute.frame.exit)<320+r)return true;
 const ahead=V.add(e.pos,V.mul(V.basis(e.yaw,e.pitch)[2],e.cruise?680:250));
 return segmentGap(e.pos,ahead,pos)<e.r+r+48;
}
function berylRailCamera(port){
 // A fixed gallery abeam of the lower collar, outside both swept paths.
 const frame=V.basis(port.yaw);
 const at=point=>mountToWorld(point,port.pos,frame,1);
 return lookAt(at([365,58,300]),at([0,25,297]),.98,frame[1]);
}
function berylDesk(){
 if(p.port!==berylReceiver||!p.saffronPatrols?.berylShift)return '';
 return '<article class="leftcard section"><span class="eyebrow">Dispatch · Beryl Works</span><h2>The loading rail</h2>'+
  '<p>Glass Finch carries drinking water to One. Salt Bird takes oxygen to Two. Both come home heavy with ore. Launch and check the pilot log to follow a shipment.</p>'+
  button('Read the shift board','log','act')+'</article>';
}
function worksInReach(e){
 return worksCarrier(e)&&!p.port&&!e.dead&&!e.docked&&!e.npcPort&&!transit&&!warp&&!flight.sequence&&sensorVisible(e);
}
function scanWorksFreight(id){
 const e=getE(id);
 if(page!=='log'||!worksInReach(e)||!canScanShip(e))return;
 if(scanShip(e))sound('scan');
 logPage();
}
function worksLog(){
 const hollow=p.saffronPatrols?.hollowShift&&hollowShiftEligible();
 const campus=p.saffronPatrols?.campusShift&&campusTrafficActive();
 const mill=p.saffronPatrols?.millShift&&campusTrafficActive();
 const shift=shiftOpen()&&p.saffronPatrols?.shiftLines;
 const pending=shift?'':pendingPumpLog();
 if(!shift&&!mill&&!hollow&&!campus&&(p.system!=='Tau-23'||!p.saffronPatrols?.berylShift))return pending;
 const watch=hollow&&registerContact();
 const rows=[];
 const services=shift?shiftServices.filter(s=>shift[s.key]):mill||campus?[...(mill?[millService]:[]),...(campus?[campusService]:[])]:hollow?hollowServices:berylServices;
 for(const {route} of services){
  const e=world.find(q=>q.saffronPatrol===route.key&&!q.dead);
  if(!e){rows.push({range:Infinity,html:'<section>'+route.name+' · Off the board</section>'});continue}
  const phase=e.npcPort?.phase;
  const status=({docked:'Loading at',launchqueue:'Awaiting release at',launch:'Departing for',approach:'Coupling at',queue:'Holding for'})[phase]||'Under way to';
  const report=e.scanReport?' · '+esc(scanCargoText(e.scanReport)):'';
  let controls='',range=Infinity;
  if(worksInReach(e)){
   range=dist(flight.pos,e.pos);
   if(e!==watch){
    const near=canScanShip(e);
    if(!e.scanReport)controls+=button(near?'Scan '+route.name:'Scan within 2 km',(shift?'shiftscan:':campus||mill?'campusscan:':hollow?'hollowscan:':'berylscan:')+e.id,'smallBtn','',!near);
    if(!isHostile(e)&&flight.auto!==e.id)controls+=button('Join formation','contactwing:'+e.id,'smallBtn');
   }
   controls+=button('Select','lock:'+e.id,'smallBtn');
  }
  if(millOffer(e))controls=millQuestion()+controls;
  const distance=Number.isFinite(range)?' · '+displayDistance(range):'';
  rows.push({range,html:'<section><b>'+route.name+'</b>'+distance+' · '+status+' '+esc(DisplayNames.text(e.cedarHaul.to))+report+
   (controls?'<div class="actions">'+controls+'</div>':'')+'</section>'});
 }
 const tip=shift?esc(shiftBrief())+pumpWatchButton():mill?esc(millReport())+(campus?' '+esc(campusMessage()):''):campus?esc(campusMessage())+(p.campusLights?.ready?'':' Scan within 2 km on each leg and follow the ship until the porter signs.'):hollow?'Brass Hollow runs the carbon line. Juniper Hollow runs the water line. Scan within 2 km and join formation. Scan again after release for the return signature.':
  'Scan a passing carrier within 2 km. Follow it until the shift signs your copy in the notebook. Scan again on the return trip. The seam is radioactive and patrols can intercept you.';
 return pending+'<details class="freight-bills" open><summary>'+(shift?'Greyhaven exchange':mill?'Lantern exchange':campus?'Campus dispensary':hollow?'Drift-29':'Beryl Works')+' · Shift board</summary>'+
  '<section>'+tip+'</section>'+rows.sort((a,b)=>a.range-b.range).map(row=>row.html).join('')+'</details>';
}
