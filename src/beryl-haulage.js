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
 return {route,site,supply:i?'Oxygen':'Water',quantity:i?48:64};
});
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
  const slot=state.next++;
  const e=createSaffronPatroller(route,route.fleet,slot,slot,0,0,false,origin.pos.slice());
  const frame=berthFrame(origin,e);
  e.cedarHaul={beryl:i+1,job:'transport',from:origin===rig?berylReceiver:site.name,to:origin.name,final:true};
  e.cargo={};e.vel=[0,0,0];e.pos=frame.inside.slice();e.docked=origin===receiving;
  e.yaw=Math.atan2(-frame.axis[0],-frame.axis[2]);e.pitch=0;e.roll=0;
  e.npcPort={port:origin.id,phase:'docked',duration:i?28:7,age:0,committed:true,
   ticket:++portQueueTicket,axis:frame.axis,berthRoute:{frame}};
 }
}
function loadBerylCarrier(e){
 const plan=e.cedarHaul,service=berylServices[plan.beryl-1];
 [plan.from,plan.to]=[plan.to,plan.from];
 plan.final=plan.entered=false;e.patrolReverse=plan.to===berylReceiver;
 e.cargo=e.patrolReverse?{Beryllium:service.quantity*2}:{[service.supply]:service.quantity};
 delete e.scanReport;e.scanned=false;
}
function receiveBerylCarrier(e,port){
 if(e.scanReport){
  signAsterWaybill(e,port.name);
  if(!p.port)notify(e.name+' · Delivery signed at '+DisplayNames.text(port.name));
 }
 // Supplies are consumed at the rig. The receiver already sells ore.
 // Neither consignment is a second buyback lot.
 e.cargo={};e.cargoAge={};delete e.scanReport;e.scanned=false;
}
function flyBerylCarrier(e,dt){
 if(e.npcPort)return updateNpcPort(e,dt);
 const plan=e.cedarHaul,port=cedarFreightPort(plan.to);
 const lane=currentPatrolRoute(e.saffronPatrol).legs[0];
 // The two directions use opposite sides of the work lamps.
 const side=[0,0,e.patrolReverse?190:-190];
 const entry=V.add(lane[e.patrolReverse?1:0],side);
 const end=V.add(lane[e.patrolReverse?0:1],side);
 if(!plan.entered&&dist(e.pos,entry)<500)plan.entered=true;
 if(!plan.final&&dist(e.pos,end)<550)plan.final=true;
 const target=plan.final?berthFrame(port,e).exit:plan.entered?end:entry;
 if(plan.final&&dist(e.pos,target)<135&&queueNpcBerth(e,port,true))return true;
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
function berylInReach(e){
 return e?.cedarHaul?.beryl&&!p.port&&!e.dead&&!e.docked&&!e.npcPort&&!transit&&!warp&&sensorVisible(e);
}
function scanBerylFreight(id){
 const e=getE(id);
 if(page!=='log'||!berylInReach(e))return;
 if(scanShip(e))sound('scan');
 logPage();
}
function berylLog(){
 if(p.system!=='Tau-23'||!p.saffronPatrols?.berylShift)return '';
 let rows='';
 for(const {route} of berylServices){
  const e=world.find(q=>q.saffronPatrol===route.key&&!q.dead);
  if(!e){rows+='<p>'+route.name+' · Off the board</p>';continue}
  const phase=e.npcPort?.phase;
  const status=({docked:'Loading at',launchqueue:'Awaiting release at',launch:'Departing for',approach:'Coupling at',queue:'Holding for'})[phase]||'Under way to';
  const report=e.scanReport?' · '+esc(scanCargoText(e.scanReport)):'';
  let controls='';
  if(berylInReach(e)){
   const near=canScanShip(e);
   if(!e.scanReport)controls+=button(near?'Scan '+route.name:'Scan within 2 km','berylscan:'+e.id,'smallBtn','',!near);
   if(!isHostile(e)&&flight.auto!==e.id)controls+=button('Join formation','contactwing:'+e.id,'smallBtn');
  }
  rows+='<p><b>'+route.name+'</b> · '+status+' '+esc(DisplayNames.text(e.cedarHaul.to))+report+'</p>'+controls;
 }
 return '<details class="freight-bills" open><summary>Beryl Works · Shift board</summary>'+
  '<p>Scan a passing carrier within 2 km. Follow it until the shift signs your copy in the notebook. Scan again on the return trip. The seam is radioactive and patrols can intercept you.</p>'+rows+'</details>';
}
