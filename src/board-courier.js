'use strict';

const courierJobs=[
 {item:'Signed weighbill',sender:'Voss',recipient:'Merrit Fenn',brief:'A shift lost its pay when a tug filed two copies of the same load. Bring the original weighbill across the border and reconcile it with the freight relay.'},
 {item:'Theatre roster',sender:'Night ward cooperative',recipient:'Orla Pike',brief:'A surgical team needs the relief roster before its launch sails. Meet the medical tender in formation for a time stamp, then take the roster to the receiving hospital.'},
 {item:'Sealed deposition',sender:'Merrit Fenn',recipient:'Voss',brief:'A witness has agreed to testify if the original deposition travels under seal. Find the accredited launch by its spoken countersign before presenting the pouch at the receiving port.'}
];
const courierTalk={
 load:['Lane control','Your packet is on the loading tender. Hail the crew for release and tractor the sealed case aboard.'],
 weighbill:['Voss','The night shift loaded forty tonnes. The weighbridge counted the same tug twice and took the difference out of their pay. That is my signature on the original.'],
 roster:['Orla Pike','Six people have been covering two wards since the fire. Those are their relief orders. Get the roster to the receiving desk before the medical launch sails.'],
 deposition:['Merrit Fenn','She stayed behind to give that statement. The witness launch knows the countersign inside your cover sheet. Nobody else gets your seal.'],
 relay:['Lane control','The freight relay has the other half of the weighbill. Scan its register, and take the matching counterfoil to receiving.'],
 tender:['Orla Pike','Take a formation slot on the medical launch. We need four seconds together to synchronise the roster with their sailing clock.'],
 witness:['Lane control','Two launches are waiting outside the port. Hail them separately. Compare their replies with the countersign on your cover sheet before you transmit.'],
 stamped:['Orla Pike','That is the sailing clock. The launch will cast off on time. Take the roster straight to the hospital desk.'],
 salt:['Merrit Fenn','My answer is salt under the sill. I am standing by for the sealed transmission.'],
 lamp:['Voss','My answer is a lamp in the stairwell. Do you have the deposition?'],
 verified:['Lane control','The witness signature is on your seal. Keep the original aboard until the receiving clerk signs for it.'],
 payroll:['Merrit Fenn','That is the tug I remember. With your counterfoil and his signature I can put the missing wages back on Friday.'],
 clinic:['Orla Pike','I have the names. Tell the night nurse she can take her coat off the peg and go home. Her relief made the launch.'],
 missed:['Orla Pike','The launch has cast off. I have to keep the night shift on until the next sailing.'],
 exposed:['Lane control','That launch had no accreditation. I have to strike the deposition from the hearing and recall the pouch.'],
 hearing:['Voss','The seal on the cover matches the witness copy. I can read her words into the hearing without asking her to come back.']
};
function courierCall(key){const [speaker,line]=courierTalk[key];say(line,speaker,2)}
function courierRadio(key){return courierTalk[key].join(' — ')}
function courierSteps(v,origin,issuer,dest,port,seed){
 return [{kind:'courierLoad',variant:v,issuer,seed,system:origin,text:'Collect the '+courierJobs[v].item.toLowerCase()+' from the loading tender.',radio:courierRadio('load')},
  {kind:'courierCheck',system:dest,targetName:port,text:['Read the counterfoil register at the freight relay.','Take a four-second formation stamp from the medical launch.','Identify and authenticate the accredited witness launch.'][v],radio:courierRadio(['relay','tender','witness'][v])},
  {kind:'dock',courierReceipt:true,system:dest,targetName:port,text:'Present the signed case at '+port+' Dispatch.'}];
}
function courierState(){
 const m=p.mission,first=m.def.steps[0],serial=hash(first.seed);
 return m.courier??={variant:first.variant,seal:1000+serial%8000,word:(serial>>>4)%2,accredited:(serial>>>9)%2,aboard:false,elapsed:0,lock:0,heard:[]};
}
function courierLoad(){return p?.mission?.courier?.aboard?1:0}
const registryLaunches=['Four','Seven'],registryPhrases=['Salt under the sill','A lamp in the stairwell'];
function registryReply(s,i){
 if(!s?.heard?.[i])return '';
 return registryPhrases[i===s.accredited?s.word:1-s.word];
}
function registryContact(e){
 const s=p.mission?.courier;
 if(s?.variant!==2||!e.courierRole?.startsWith('witness'))return '';
 const reply=registryReply(s,Number(e.courierRole.slice(-1)));
 return '<p>'+esc(courierCover(s))+'</p><p>'+esc(reply?'Reply · '+reply:'No reply recorded · target and hail within 700 m')+'</p>';
}
function courierCover(s){
 if(s.variant===2)return 'Countersign · '+registryPhrases[s.word];
 if(s.variant===1&&Number.isFinite(s.remaining))return courierDeskReady()?'Received with '+Math.ceil(s.remaining)+' seconds to spare':'Launch sails in '+Math.ceil(s.remaining)+' flight seconds';
 return s.counterfoil?'Matched counterfoil · '+s.counterfoil:'Case seal · '+s.seal;
}
function courierWaybill(s){
 const [source,,receipt]=p.mission.def.steps,job=courierJobs[s.variant];
 const replies=s.variant===2?registryLaunches.map((name,i)=>s.heard[i]?'<p>Launch '+name+' · '+esc(registryReply(s,i))+'</p>':'').join(''):'';
 return '<section class="courier-waybill" aria-label="Courier waybill"><header><span class="eyebrow">Bonded dispatch · 1 hold unit</span><b>Seal '+s.seal+'</b></header>'+
  '<h3>'+esc(job.item)+'</h3><dl><dt>Consignor</dt><dd>'+esc(job.sender)+' · '+esc(source.issuer)+'</dd><dt>Consignee</dt><dd>'+esc(job.recipient)+' · '+esc(receipt.targetName)+'</dd></dl><p>'+esc(courierCover(s))+'</p>'+replies+'</section>';
}
function courierCargoBody(){const s=p.mission?.courier;return s?.aboard?courierWaybill(s):''}
function courierLoadingPoint(port){
 const exit=escortExit(port),basis=lookAt(chartOrigin(port),exit).basis;
 const bodies=world.filter(e=>['rock','station','planet'].includes(e.kind));
 let best=exit,bestGap=-Infinity;
 for(const angle of [0,.35,-.35,.78,-.78,1.25,-1.25,1.7,-1.7,Math.PI]){
  const direction=V.add(V.mul(basis[2],Math.cos(angle)),V.mul(basis[0],Math.sin(angle)));
  const point=V.add(exit,V.mul(direction,1100));
  const gap=Math.min(...bodies.map(e=>dist(point,e.pos)-(hasFixedBerth(e)?berthBodyRadius(e):e.r)));
  if(gap>bestGap){best=point;bestGap=gap}
  if(gap>=170)break;
 }
 return best;
}
function addCourierVessel(name,role,pos,model){
 const health=p.mission.courier.hulls?.[role]??240;
 return add('escort',name,pos,{courierRole:role,mission:true,model,scale:4,r:12,maxHealth:240,health});
}
function freightCaseMesh(e){
 if(e.acousticArray)return Landmarks.acousticArray('body');
 if(e.acousticSample)return Landmarks.carbonHardware('sample');
 if(e.routeRecorder)return Landmarks.fareHardware('recorder');
 if(e.exchangeRelay)return Landmarks.auctionExchange('body');
 if(e.auctionShell)return Landmarks.auctionReceipt('case');
 if(e.claimWreck||e.sealCell!=null)return Landmarks.claimBuoy(e.claimWreck?'body':e.sealCell?'clock':'stamp');if(e.condenser)return Landmarks.condenser('module');if(e.bearerSeal)return Landmarks.ward('seal');if(e.wardCase)return Landmarks.ward(e.wardCase);return e.podPaint?(wreckTransportPlan(e)?.pod()||Models.transportPod(e.trainBay%2?1:-1,e.podPaint)):e.trainBay!==undefined?Models.trainPod(e.trainBay%2?1:-1,e.trainPaint):e.criticalId?Landmarks.criticalCase(e.criticalId):e.borderSample?Landmarks.assayBottle():e.arrestPod?Landmarks.rescuePod():e.disposalCase!==undefined?disposalMesh(e.variant):e.warrantDrum?Landmarks.dispatchDrum():Landmarks.recoveryCase(e.variant)}
function isFreightCase(e){return !!e.acousticArray||!!e.acousticSample||!!e.routeRecorder||!!e.exchangeRelay||!!e.auctionShell||!!e.claimWreck||e.sealCell!=null||!!e.condenser||!!e.bearerSeal||!!e.wardCase|| e.trainBay!==undefined||e.borderSample||e.arrestPod||e.disposalCase!==undefined||e.warrantDrum||e.recoveryCase!==undefined||e.courierPacket||e.strikeEvidence}
function courierDrift(age){return 38*(1-Math.exp(-Math.max(0,age-.7)/3.6))}
function positionCourierPacket(e,s,previousAge=s.releaseAge){
 const age=Math.max(0,s.releaseAge-.7),travel=courierDrift(s.releaseAge);
 if(e.tractor?.haul==null){
  // After a snapped tow the remaining ejection drift starts at the release
  // point of the tractor, wherever the pilot let the case go.
  e.pos=e.towedCase?V.add(e.pos,V.mul(s.ejectAxis,travel-courierDrift(previousAge))):V.add(s.release,V.mul(s.ejectAxis,travel));
 }
 e.vel=V.mul(s.ejectAxis,age?38/3.6*Math.exp(-age/3.6):0);
 e.roll=.38*(1-Math.exp(-age*.7));e.yaw=s.releaseYaw+age*.09;e.pitch=s.releasePitch;
}
function rememberCourierPacket(detaching=false){
 const s=p.mission?.courier;
 if(!s?.release||step()?.kind!=='courierLoad'||p.system!==p.mission.system)return;
 const e=world.find(q=>q.courierPacket&&!q.dead);
 if(!e)return;
 if(!e.towedCase&&!e.tractor){delete s.packetMotion;return}
 s.packetMotion={pos:e.pos.slice(),towed:!!e.towedCase};
 if(e.tractor&&!detaching&&!p.port&&!transit&&!warp)s.packetMotion.tractor={...e.tractor};
}
function fitCourierRack(loader){
 const basis=V.basis(loader.yaw,loader.pitch,loader.roll),local=[5,-.06,-.45],mesh=shipMesh(loader.model);
 const hit=meshContact(mesh,local,[-1,0,0],10);
 local[0]=hit?local[0]-hit.distance:.85;
 loader.rack=mountToWorld(local,loader.pos,basis,loader.scale);
 loader.cradle=V.add(loader.rack,V.mul(basis[0],2.9));
}
function courierPacket(loader,s){
 const loose=!!s.release;
 const e=add('salvage',courierJobs[s.variant].item+' · seal '+s.seal,loader.cradle.slice(),{courierPacket:true,stowed:!loose,variant:s.variant,r:4,scale:2.7,mission:true,health:s.condition??36,yaw:loader.yaw,pitch:loader.pitch});
 if(loose){
  positionCourierPacket(e,s);
  const record=s.packetMotion;
  if(Array.isArray(record?.pos)&&record.pos.length===3&&record.pos.every(Number.isFinite)){
   e.pos=record.pos.slice();e.towedCase=!!record.towed;
   if(!p.port)restoreTractorPull(e,record.tractor);
  }
 }
 return e;
}
function drawCourierRack(loader,r,basis){
 const s=p.mission?.courier;if(!s||!loader.rack)return;
 const open=s.release?smoothStep(clamp(s.releaseAge/.7,0,1)):0;
 r.mesh('courier-rack',Landmarks.courierRack,loader.rack,1,basis);
 for(const side of [-1,1]){
  const base=mountToWorld([1.1,-1.45,side*1.94],loader.rack,basis,1);
  const local=V.basis(0,-side*.85*open);
  const rotation=local.map(axis=>mountToWorld(axis,[0,0,0],basis,1));
  r.mesh('courier-latch',Landmarks.courierLatch,base,1,rotation);
 }
 r.glow(mountToWorld([.6,.4,2.4],loader.rack,basis,1),open?'#88eaab':'#ffb556',.28);
}
function buildCourier(st){
 const m=p.mission,s=courierState();
 if(st.kind==='courierLoad'){
  const port=escortOrigin(st.issuer);s.loadingPoint??=courierLoadingPoint(port);
  const axis=V.unit(V.sub(s.loadingPoint,chartOrigin(port)));
  const e=addCourierVessel('Dispatch lighter '+s.seal,'loader',s.loadingPoint.slice(),32);
  e.yaw=Math.atan2(axis[0],axis[2]);e.pitch=Math.asin(axis[1]);
  fitCourierRack(e);const packet=courierPacket(e,s);return s.release?packet:e;
 }
 const port=escortOrigin(st.targetName);
 s.site??=contractFlightSites(port.name,m.def.steps[0].seed,1)[0];
 const beacon=add('beacon',['Freight counterfoil relay','Medical launch rendezvous','Consular rendezvous'][s.variant],s.site.slice(),{courierRelay:true,mission:true,scale:4,r:12});
 const roles=s.variant===1?['medical']:s.variant===2?['witness0','witness1']:[];
 for(const [i,role] of roles.entries()){
  const e=addCourierVessel(role==='medical'?'Relief tender':'Registry launch '+registryLaunches[i],role,s.site.slice(),role==='medical'?7:6+i);
  moveCourierVessel(e,s);
 }
 if(s.variant===1&&s.onStation)return world.find(e=>e.courierRole==='medical');
 return beacon;
}
function moveCourierVessel(e,s){
 if(e.courierRole==='loader'||!s?.site)return;
 const slot=e.courierRole==='witness1'?1:0,angle=s.elapsed*.042+slot*Math.PI,radius=slot?270:225;
 e.pos=V.add(s.site,[radius*Math.sin(angle),45+24*slot,radius*Math.cos(angle)]);
 e.vel=[radius*.042*Math.cos(angle),0,-radius*.042*Math.sin(angle)];e.yaw=angle+Math.PI/2;
}
function hailCourier(e){
 if(!e.courierRole)return false;
 const s=p.mission.courier,role=e.courierRole;
 if(warp||transit||dist(e.pos,flight.pos)>700){notify('Courier channel · approach within 700 m');return true}
 if(role==='loader'){
  if(!s.release){
   const packet=world.find(q=>q.courierPacket&&!q.dead);if(!packet)return true;
   s.ejectAxis=V.basis(e.yaw,e.pitch)[0];s.release=e.cradle.slice();s.releaseAge=0;s.releaseYaw=e.yaw;s.releasePitch=e.pitch;
   packet.stowed=false;positionCourierPacket(packet,s);objectiveId=focusId=packet.id;log('Dispatch release · '+courierJobs[s.variant].sender+' · seal '+s.seal);save();
  }
  courierCall(['weighbill','roster','deposition'][s.variant]);
 }else if(role==='medical')courierCall('tender');
 else{
  const i=Number(role.slice(-1)),word=i===s.accredited?s.word:1-s.word;
  if(!s.heard[i])log(e.name+' answered · '+registryPhrases[word]);
  s.heard[i]=true;courierCall(word?'lamp':'salt');save();
 }
 return true;
}
function courierPickupBlock(e){
 const s=p.mission?.courier;
 if(!s||step()?.kind!=='courierLoad'||p.system!==p.mission.system||s.aboard||e.dead)return 'Dispatch case unavailable';
 if(e.stowed||!s.release)return 'Loading clamps engaged · hail the dispatch lighter';
 if(s.releaseAge<.7)return 'Loading clamps opening';
 if(load()>=holdSize())return 'Make room for one bonded cargo unit';
 return null;
}
function collectCourier(e){
 if(courierPickupBlock(e))return;
 const s=p.mission.courier;
 observeContact(e,'Tractor recovery');e.dead=true;s.aboard=true;s.release=null;s.elapsed=0;delete s.packetMotion;
 if(p.mission.def.chairPayroll)startChairRun(true);
 sound('tractor');log(courierJobs[s.variant].item+' · seal '+s.seal+' loaded');progressStage();
}
function damageCourierPacket(e,damage){
 const s=p.mission?.courier;if(!s||e.dead)return;
 e.health-=damage;s.condition=e.health;
 if(e.health<=0){e.dead=true;effect3D('detonation',e.pos,12);failContract('The sealed courier case was destroyed.')}
}
function scanCourierRelay(e){
 if(!e.courierRelay)return false;
 const s=p.mission.courier;
 if(dist(flight.pos,e.pos)>520||transit||warp){notify('Courier relay · scan within 520 m');return true}
 if(s.variant!==0){courierCall(s.variant===1?'tender':'witness');return true}
 s.counterfoil='F-'+String((s.seal*7+491)%9000+1000);
 sound('scan');log('Weighbridge counterfoil '+s.counterfoil+' · seal '+s.seal);progressStage();notify('Counterfoil '+s.counterfoil+' recorded in Cargo');return true;
}
function courierSealReady(e,s){
 return !!(s&&e?.courierRole?.startsWith('witness')&&s.heard[Number(e.courierRole.slice(-1))]&&dist(flight.pos,e.pos)<=500&&!warp&&!transit);
}
function transmitCourierSeal(){
 const e=target(),s=p.mission?.courier;
 if(mode!=='flight'||step()?.kind!=='courierCheck'||!s||s.variant!==2||!e?.courierRole?.startsWith('witness'))return;
 const i=Number(e.courierRole.slice(-1));
 if(!courierSealReady(e,s)){notify('Hail the selected launch and approach within 500 m');return}
 if(i!==s.accredited){failContract(courierTalk.exposed[1],courierTalk.exposed[0]);return}
 s.verified=true;log('Witness signature verified · seal '+s.seal);progressStage();courierCall('verified');
}
function rememberCourierFormation(){
 const s=p.mission?.courier;if(!s)return;
 if(s.variant===2){
  // Use the pilot's selection, never the accreditation flag. Entity IDs
  // can change when the system is rebuilt.
  const witness=e=>e?.courierRole?.startsWith('witness')?e.courierRole:null;
  const here=step()?.kind==='courierCheck'&&p.system===p.mission.system&&!p.port&&!warp&&!transit;
  s.witnessFocus=here?witness(target()):null;
  s.witnessCourse=here&&flight.autoMode==='goto'?witness(getE(flight.auto)):null;
  s.witnessDrive=s.witnessCourse?pilotDriveRecord():null;
  return;
 }
 if(s.variant!==1)return;
 s.inFormation=step()?.kind==='courierCheck'&&flight.autoMode==='formation'&&getE(flight.auto)?.courierRole==='medical';
}
function resumeCourierFormation(){
 const s=p.mission?.courier;if(!s||step()?.kind!=='courierCheck'||p.system!==p.mission.system)return;
 if(s.variant===2){
  const find=role=>role&&world.find(e=>e.courierRole===role&&!e.dead);
  const focus=find(s.witnessFocus),course=find(s.witnessCourse);
  if(focus)focusId=focus.id;
  if(course){
   flight.auto=course.id;flight.autoMode='goto';
   if(s.witnessDrive)restoreManualDrive(s.witnessDrive);
  }
  return;
 }
 if(!s.inFormation)return;
 const e=world.find(q=>q.courierRole==='medical');if(e){flight.auto=e.id;flight.autoMode='formation';focusId=e.id}
}
function updateCourierClock(){
 const button=ui.querySelector('.courier-clock');if(!button)return;
 if(button.dataset?.action==='console:Timing'){updateTrialClock(button);return}
 const time=p.mission?.courier?.remaining;
 button.hidden=!Number.isFinite(time);if(button.hidden)return;
 const sec=Math.ceil(time);
 button.textContent='Sailing '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
 button.dataset.urgent=String(sec<20);
}
function courierWindow(from,port){
 const to=navigationPoint(port),plan=npcLanePlan({pos:from},{pos:to});
 let last=from,seconds=25; // Room to turn away from the tender and queue at the receiving port.
 for(const id of plan.entries){
  const entry=getE(id),exit=getE(entry.mate);
  seconds+=dist(last,entry.pos)/500+dist(entry.pos,exit.pos)/1100+7;
  last=exit.pos;
 }
 return Math.ceil((seconds+dist(last,to)/500)*1.15);
}
function advanceCourierClock(dt){
 const s=p.mission?.courier;if(!Number.isFinite(s?.remaining))return;
 s.remaining=Math.max(0,s.remaining-dt);
 if(!s.remaining)failContract(courierTalk.missed[1],courierTalk.missed[0]);
}
function updateCourier(dt){
 const m=p.mission,s=m?.courier,st=step();if(!s||mode!=='flight'||p.port||flight.sequence)return;
 if(st.kind==='courierLoad'&&s.release&&m.system===p.system){
  const packet=world.find(e=>e.courierPacket&&!e.dead);
  if(packet){const previousAge=s.releaseAge;s.releaseAge+=dt;positionCourierPacket(packet,s,previousAge)}
 }
 advanceCourierClock(dt);if(m!==p.mission)return;
 if(st.kind!=='courierCheck'||p.system!==m.system)return;
 s.elapsed+=dt;
 if(!s.onStation&&dist(flight.pos,s.site)<850&&!warp&&!transit){
  s.onStation=true;const e=world.find(q=>q.courierRole==='medical');if(e)objectiveId=focusId=e.id;
  courierCall(['relay','tender','witness'][s.variant]);save();
 }
 if(s.variant!==1)return;
 const medical=world.find(e=>e.courierRole==='medical');
 if(!medical)return;
 const coupled=flight.autoMode==='formation'&&flight.auto===medical.id&&dist(flight.pos,medical.pos)<175&&!transit&&!warp;
 s.lock=coupled?Math.min(4,s.lock+dt):0;
 if(s.lock>=4){
  const port=escortOrigin(st.targetName);
  s.remaining=courierWindow(flight.pos,port);
  log('Relief roster stamped · sailing window '+s.remaining+' s');progressStage();courierCall('stamped');
 }
}
function courierDeskReady(){return !!p.mission?.courier?.aboard&&step()?.courierReceipt&&p.port===step().targetName&&p.system===p.mission.system}
function courierDeskBody(){
 const s=p.mission.courier,job=courierJobs[s.variant],amount=num(p.mission.def.reward)+' cr';
 if(p.mission.def.chairPayroll)return chairPayDesk(s);
 const options=s.variant===0?[0,47,193].map(offset=>'F-'+(1000+(Number(s.counterfoil.slice(2))-1000+offset)%9000)):[];
 if(options.length)options.push(...options.splice(0,s.seal%3));
 const receipts=s.variant===0?options.map(code=>button('File '+code,'courierdesk:'+code,'smallBtn')).join(''):button('Sign for '+job.item.toLowerCase(),'courierdesk:sign','act primary');
 return '<article class="leftcard courier-register"><span class="eyebrow">Dispatch · receiving desk</span><h2>Incoming courier register</h2>'+courierWaybill(s)+'<p>'+esc(job.recipient)+' · fee '+amount+'</p><p>'+esc(s.called?courierTalk[['payroll','clinic','hearing'][s.variant]][1]:'The recipient must countersign the original case.')+'</p><div class="actions">'+button('Call '+job.recipient,'courierdesk:call')+(s.called?receipts:'')+'</div></article>';
}
function courierDeskAction(action){
 if(!courierDeskReady()||mode!=='station')return;
 const s=p.mission.courier;
 if(action==='call'){s.called=true;stationPage('dispatch');courierCall(['payroll','clinic','hearing'][s.variant]);save();return}
 if(!s.called)return;
 if(p.mission.def.chairPayroll){
  if(!p.chairRun||!cancelChairCharge(s,action))return;
 }else if(s.variant===0?action!==s.counterfoil:action!=='sign'){notify('Counterfoil mismatch · check the entry from the freight relay');return}
 log(courierJobs[s.variant].recipient+' signed for '+courierJobs[s.variant].item+' · seal '+s.seal);progressStage();
}
// Keep the same objective as Nav across a lane transfer. Approaching
// and requesting clearance are separate decisions on a bonded run.
function courierHelmControl(){
 const m=p?.mission,s=m?.courier,st=step(),e=obj();
 if(!s||!st||!e||e.dead||e.tractor||m.def?.chairPayroll||mode!=='flight'||p.port||
    flight.sequence||warp||transit||flight.gateQueued||flight.dockingWait)return;
 const control=(key,label,contact=e)=>({key,label,action:['courierhelm:'+key,s.seal,m.step,contact.id].join('/')});
 const select=name=>target()!==e?control('KeyN','Select '+name):undefined;
 const approach=(name,label)=>select(name)||(flight.auto!==e.id?control('F2',label):undefined);
 const enRoute=flight.localCourse?.destination===e.id;
 const plot=label=>!enRoute&&flight.auto!==e.id&&contractCourseTarget()===e&&chartContactVisible(e)?control('course',label):undefined;
 if(m.system!==p.system||st.courierReceipt){
  if(!e.destination&&!(st.courierReceipt&&hasFixedBerth(e)))return;
  if((enRoute&&flight.localCourse.nextLane)||(flight.auto===e.id&&flight.autoMode==='dock'))return;
  const name=DisplayNames.text(e.name);
  if(dist(flight.pos,navigationPoint(e))>2400)return plot('Plot course to '+name);
  return select(name)||control('F3','Dock at '+name);
 }
 if(st.kind==='courierLoad'){
  if(!s.release&&e.courierRole==='loader'){
   if(dist(flight.pos,e.pos)>700)return approach('loading tender','Close to 700 m');
   return select('loading tender')||control('KeyP','Hail loading tender');
  }
  if(!e.courierPacket||courierPickupBlock(e))return;
  if(!inTractorRange(e))return approach('case','Approach case');
  return select('case')||control('KeyB','Tractor sealed case');
 }
 if(st.kind!=='courierCheck')return;
 if(!s.onStation)return plot('Plot courier course');
 if(s.variant===0&&e.courierRelay){
  if(dist(flight.pos,e.pos)>520)return approach('freight relay','Close to 520 m');
  return select('freight relay')||control('KeyO','Read counterfoil');
 }
 if(s.variant===1&&e.courierRole==='medical'){
  if(flight.auto===e.id&&flight.autoMode==='formation')return;
  return select('medical launch')||control('F4','Join medical launch');
 }
 // The pilot decides who gets the seal. Never select a witness or
 // transmit on their behalf, even after hearing the correct phrase.
 if(s.variant===2){
  const ship=target();
  if(ship?.courierRole?.startsWith('witness')){
   const heard=s.heard[Number(ship.courierRole.slice(-1))];
   // Hailing takes 700 m. Only close to 500 m for a transmission once
   // both interviews are complete. The pilot chooses the recipient.
   if(heard&&!(s.heard[0]&&s.heard[1]))return control('KeyL','Open launch contacts');
   if(dist(flight.pos,ship.pos)>(heard?500:700)){
    if(flight.auto!==ship.id)return control('F2','Close with '+ship.name,ship);
    return;
   }
   if(!heard)return control('KeyP','Hail '+ship.name,ship);
   if(s.heard[0]&&s.heard[1]){
    if(flight.consolePage!=='Nav')return control('nav','Review seal in Nav',ship);
    return;
   }
  }
  return control('KeyL','Open launch contacts');
 }
}

function courierBrief(st){
 const s=p.mission.courier,job=courierJobs[s.variant];
 if(courierDeskReady()){
  const sign=s.variant===0?'File the matching counterfoil '+s.counterfoil+'.':'Sign for the '+job.item.toLowerCase()+'.';
  return 'Open Dispatch → '+(s.called?sign:'Call '+job.recipient+' for a countersignature.');
 }
 if(p.system!==p.mission.system)return (s.aboard?job.item+' aboard. ':'Return to the loading tender. ')+(p.port?'Launch. ':'')+
  'Plot the marked gate course, then Dock (F3) to continue to '+DisplayNames.text(p.mission.system)+'.';
 if(p.port)return 'Launch to resume the delivery. '+DisplayNames.text(st.text);
 return DisplayNames.text(courierOrders().join(' · '));
}

function courierOrders(){
 const m=p.mission,s=m.courier,st=step();
 if(!s)return [st.text,'Dispatch · bonded courier service'];
 if(st.kind==='courierLoad'){
  if(!s.release)return [st.text,'Approach the tender (N → F2) · Hail (P) within 700 m'];
  const e=obj();
  if(e?.tractor)return [st.text,'Tractor attached · Stay in range until the case is aboard'];
  return [st.text,(e&&courierPickupBlock(e))||'Select the case (N) · Tractor target (Shift+B)'];
 }
 if(st.courierReceipt){
  const proof=s.verified?'Seal '+s.seal+' verified':courierCover(s);
  return [st.text,proof+' · Dock (F3), then open Dispatch'];
 }
 if(!s.onStation)return [st.text,flight.localCourse&&flight.localCourse.destination===obj()?.id?'Following courier course':'Controls → Nav → Plot courier course'];
 if(s.variant===2){
  const e=target(),i=e?.courierRole?.startsWith('witness')?Number(e.courierRole.slice(-1)):null;
  const missing=registryLaunches.filter((_,j)=>!s.heard[j]);
  const title=courierCover(s);
  if(i!==null&&!s.heard[i])return [title,'Launch '+registryLaunches[i]+' · Hail (P) within 700 m'];
  if(missing.length){
   const reply=i!==null?registryLaunches[i]+' replied “'+registryReply(s,i)+'” · ':'';
   return [title,reply+'Contacts → hail '+(missing.length===2?'launches ':'registry launch ')+missing.join(' and ')];
  }
  if(i===null)return [title,'Contacts → compare replies and target a launch'];
  const cue=dist(flight.pos,e.pos)>500?'Close to 500 m':'Nav → transmit if matched';
  return [title,registryLaunches[i]+' replied “'+registryReply(s,i)+'” · '+cue];
 }
 return [st.text,s.variant===0?'Scan the marked relay within 520 m':'Join the medical launch in Formation · '+s.lock.toFixed(1)+' / 4 s'];
}
