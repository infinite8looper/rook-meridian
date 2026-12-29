'use strict';

const arrestTalk={
 brass:['Voss','Rook, that first number on the pay sheet was mine. I handed the brass back fourteen years ago. Somebody’s still collecting.'],
 drawer:['Voss','The clerk found my brass in the cash drawer. There were eleven others on the same ring. She’s kept the whole lot.'],
 record:['Lane control','The departure record is yours. I have marked the last place the flight broke radio silence.'],
 rendezvous:['Voss','I put the prisoner aboard that transport myself. Her guards never made their last call. Take a look before somebody opens fire on the wrong ship.'],
 tag:['Lane control','The tag is still active. Get to the last fix and cut the runner off before that ship reaches a passage.'],
 running:['Lane control','The courier is charging its drive. Cut across to the passage or get a disruptor on that ship.'],
 yielding:['Lane control','The pilot is asking for terms. Get close and open a channel if you want a surrender.'],
 surrender:['Merrit Fenn','I took the tug because my sister was still on the night shift. You can tell that to the court. I am coming out.'],
 ferry:['Denny Hollis','They punctured the transfer collar. Stay close while I equalize the pressure, then take the capsule. My people will stay with the ship.'],
 emergency:['Lane control','The transport has broken up. The prisoner is transmitting on emergency oxygen. Get that capsule aboard.'],
 pod:['Lane control','I have a live transponder. Hold your fire and bring the capsule aboard.'],
 gate:['Lane control','We have your custody seal. Bring your passenger back to the desk that signed the warrant.'],
 ambush:['Voss','Two ships have been waiting on this side for you. Keep moving. I will have the receiving lock ready.'],
 received:['Voss','The seal matches. I have a living passenger and the court has my signature. Dispatch has released your fee.']
};
function arrestCall(key){const [speaker,line]=arrestTalk[key];say(line,speaker,2)}
const arrestBriefs=[
 'A yard pilot took the last service tug during an evacuation. Its owner has filed a live warrant. Read the departure log, find the tug and bring its pilot back for a hearing.',
 'A custody transport missed its check-in. The last watch officer can give you its route. Reach the transport, cover the guards and take their passenger through the transfer collar.',
 'A courier fled with the payroll under a borrowed registry. Scan the port’s tracker relay and intercept the courier before the next crossing.'
];
function pumpWitness(issuer,origin){
 const entry=Object.values(p.notebook||{}).find(e=>['station','planet'].includes(e.type)&&e.system===origin&&e.name===issuer);
 return entry?.pumpNote&&!entry.payrollNote?entry:null;
}
function arrestBrief(st){
 if(st.variant!==2)return arrestBriefs[st.variant];
 const link=pumpWitness(st.issuer,st.origin)?' The missing sheet lists the night crew at the outer pump.':'';
 return arrestBriefs[2]+link+' For the signed original, hail within 700 m during the five seconds after a disruptor hit.';
}
function arrestSteps(variant,origin,issuer,system,seed){
 const n=hash(seed),pilot=['Sela','Ravi','Tomas','Irena','Adri','Emil','Noor','Lea'][n%8]+' '+['Orven','Dast','Felner','Askel','Brenn','Corvin','Tenner','Vergas'][(n>>>8)%8];
 const clue=['Departure log buoy','Last watch launch','Payroll tracker relay'][variant];
 return [{kind:'boardPrisoner',variant,origin,issuer,system,seed,pilot,clue,seal:'CT-'+(10000+n%89000),allowance:[3000,3900,4500][variant],text:(variant===1?'Hail the last watch launch':'Read the '+clue.toLowerCase())+' in '+DisplayNames.text(system)+' for '+pilot+'’s position.'},
  {kind:'dock',arrestReceipt:true,system:origin,targetName:issuer,text:'Deliver '+pilot+' alive and sign the custody register at '+issuer+'.'}];
}
function arrestJob(){if(p.mission?.terminalClosing)return null;const st=p.mission?.def?.steps?.[0];return st?.kind==='boardPrisoner'?st:null}
function arrestShip(role){return world.find(e=>e.arrestRole===role&&!e.dead)}
// The pilot left in the capsule. Stray rounds at an empty hull provoke nobody.
function emptyArrestHull(e){return e?.arrestRole==='subject'&&!!p?.mission?.arrest?.vacated}
function arrestState(st){
 if(p.mission.arrest)return p.mission.arrest;
 const gate=world.find(e=>e.destination===st.origin&&['gate','hole'].includes(e.kind))||world.find(hasFixedBerth);
 const sites=contractFlightSites(gate.name,st.seed,2);
 const exits=world.filter(e=>['gate','hole'].includes(e.kind)).sort((a,b)=>dist(sites[1],a.pos)-dist(sites[1],b.pos));
 const exit=exits.find(e=>e.kind==='hole'&&dist(sites[1],e.pos)>8500)||exits.find(e=>dist(sites[1],e.pos)>8500)||gate;
 return p.mission.arrest={phase:'lead',sites,exit:exit.name,ships:{},flightTime:0,pressure:0};
}
function arrestInDanger(){return step()?.kind==='boardPrisoner'&&['contact','pod'].includes(p.mission.arrest?.phase)}
function arrestVessel(role,slot,pos,name,model,friendly=false){
 const s=p.mission.arrest,state=s.ships[role];if(state?.down)return null;
 const existing=arrestShip(role);if(existing)return existing;
 const e=makeEnemy(pos.slice(),true,slot,{enemyName:name,model:state?.model??(!friendly?p.mission.def?.terminalFighter?.model:null)??model});
 if(friendly||role==='subject'&&s.vacated)Object.assign(e,{kind:'traffic',freightTruce:true,faction:friendly?'Independent':e.faction});
 Object.assign(e,{arrestRole:role,passSlot:slot},state);return e;
}
function spawnArrestFlight(st,s){
 const at=s.sites[1],ferry=st.variant===1;
 const subject=arrestVessel('subject',0,at,ferry?'Custody transport Larch':st.pilot+(p.mission.def?.terminal?'':st.variant?' · payroll courier':' · yard tug'),ferry||st.variant===0?32:regionalCommandHull(1),ferry);
 for(let i=0;i<2;i++)arrestVessel('wing'+i,i+1,V.add(at,[(i?1:-1)*360,i?65:-85,210]),ferry?['Collar raider','Lock cutter'][i]:['Outer escort','Inside escort'][i]);
 if(ferry&&subject&&s.phase==='contact'&&!world.some(q=>q.arrestPod&&!q.dead)){
  const pose=arrestCollarPose(subject,s);
  add('salvage',st.pilot+' · sealed collar',pose.at,{mission:true,arrestPod:true,stowed:true,scale:2.25,r:5,health:s.collarHull??55,yaw:subject.yaw,pitch:subject.pitch,roll:subject.roll});
 }
 return subject;
}
function spawnArrestPod(s){
 const q=s.pod;
 const pod=add('salvage',arrestJob().pilot+' · live capsule',q.pos.slice(),{arrestPod:true,terminalPrisoner:!!p.mission.def?.terminal,mission:true,scale:2.25,r:5,health:q.health,yaw:q.yaw,pitch:q.pitch,roll:q.roll,vel:q.vel.slice()});
 if(pod.terminalPrisoner&&!p.port)restoreTractorPull(pod,q.tractor);
 return pod;
}
function buildArrest(st){
 const s=arrestState(st);
 if(s.phase==='lead'){
  if(st.variant===1)return arrestVessel('watch',0,s.sites[0],st.clue,7,true);
  return add('beacon',st.clue,s.sites[0].slice(),{mission:true,arrestLead:true,r:10,scale:4});
 }
 if(s.phase==='travel')return add('waypoint',st.variant===1?'Custody transport distress fix':'Last transponder fix',s.sites[1].slice(),{mission:true,arrestFix:true,r:10});
 const subject=spawnArrestFlight(st,s);return s.phase==='pod'?spawnArrestPod(s):subject;
}
function rememberArrest(){
 const s=p.mission?.arrest;if(!s)return;
 for(const e of world){
  if(e.dead)continue;
  if(e.arrestRole)s.ships[e.arrestRole]={...combatShipSnapshot(e),cargo:{...npcCargo(e)},cruise:!!e.cruise,cruiseCharge:e.cruiseCharge||0};
  if(e.arrestPod&&e.stowed)s.collarHull=e.health;
  if(e.arrestPod&&!e.stowed){
   Object.assign(s.pod,{pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,health:e.health});
   if(e.terminalPrisoner)s.pod.tractor=e.tractor?{...e.tractor}:undefined;
  }
 }
}
function readArrestLead(e,action){
 const watch=e?.arrestRole==='watch';if(!watch&&!e?.arrestLead)return false;
 if(action!==(watch?'hail':'scan')){notify(watch?'Hail the last watch launch':'Scan the recorder');return true}
 if(warp||transit||dist(flight.pos,e.pos)>700+e.r){notify('Approach within 700 m');return true}
 const st=arrestJob(),s=p.mission.arrest;s.phase='travel';
 e.mission=false;delete e.arrestRole;delete e.arrestLead;focusContractTarget(buildArrest(st));
 if(st.variant===2&&pumpWitness(st.issuer,st.origin)){
  s.brass=true;
  log('Outer pump · Voss recognized his old pay number on the tracker copy. Recover the original by hailing the courier while the drive is disrupted.');
 }
 log(st.clue+' · '+st.pilot+' · custody seal '+st.seal);
 if(p.mission.def?.platformSlip)notify('Guard’s receipts found · Match Ora’s stub in Pilot log',5000);
 arrestCall(s.brass?'brass':['record','rendezvous','tag'][st.variant]);save();return true;
}
function releaseArrestPod(e,fromWreck){
 const st=arrestJob(),s=p.mission.arrest;
 const pose=arrestCollarPose(e,s),b=pose.basis,up=b[1],aft=V.mul(b[2],-1);
 const socket=world.find(q=>q.arrestPod&&q.stowed&&!q.dead);
 s.phase='pod';s.vacated=!fromWreck;
 s.pod={pos:socket?socket.pos.slice():pose.at,vel:V.add(V.mul(e.vel,.72),V.add(V.mul(up,14),V.mul(aft,5))),yaw:e.yaw,pitch:e.pitch,roll:e.roll,health:socket?.health??55,oxygen:st.variant===1&&fromWreck?42:95};
 if(socket)socket.dead=true;
 if(!fromWreck){e.fleeing=false;e.kind='traffic';e.freightTruce=true;e.retaliating=false;e.aggressed=false;e.returnFireUntil=0;e.cruise=false}
 focusContractTarget(spawnArrestPod(s));
 // A named story recording about the tug belongs only to its own pilot.
 if(s.mailAgreed)seatCall('agreed',st.pilot);
 else arrestCall(st.variant===1&&fromWreck?'emergency':st.variant===0&&!fromWreck&&st.pilot===arrestTalk.surrender[0]?'surrender':'pod');
 log(st.pilot+(fromWreck?' ejected from the wreck.':st.variant===1?' transferred through the collar.':' surrendered alive.'));save();
}
function hailArrest(e){
 if(readArrestLead(e,'hail'))return true;
 if(e?.arrestRole==='subject'&&p.mission?.arrest?.vacated){
  notify('Cabin empty · capsule released');return true;
 }
 if(e?.arrestRole!=='subject'||p.mission?.arrest?.phase!=='contact')return false;
 const st=arrestJob(),s=p.mission.arrest;
 if(dist(e.pos,flight.pos)>700+e.r||warp||transit){notify('Hail within 700 m');return true}
 if(st.variant===1){if(!s.contact){s.contact=true;arrestCall('ferry');save()}else notify('Maintain transfer range · 230 m');return true}
 if(st.variant===2&&e.cruiseDisabled>0){
  s.paySheet=true;
  log(st.pilot+' · “Put the sheet in with my statement. The signatures are all in the same hand.”');
  releaseArrestPod(e,false);return true;
 }
 if(st.variant===0&&offerPlatformReceipt(e))return true;
 if(st.variant===0&&s.offered){releaseArrestPod(e,false);return true}
 notify(st.variant===0?'The fugitive refuses to surrender.':'No reply · hail within 5 s of a disruptor hit.');return true;
}
function moveArrestShip(e,dt){
 const s=p.mission?.arrest,st=arrestJob();if(!s||!st)return false;
 if(e.arrestRole==='watch'){e.thrust=.08;return true}
 if(e.arrestRole==='subject'&&st.variant===1){
  const axis=V.basis(e.yaw,e.pitch)[2];e.vel=V.mul(axis,12);e.pos=V.add(e.pos,V.mul(e.vel,dt));e.thrust=.24;
  const socket=world.find(q=>q.stowed&&q.arrestPod&&!q.dead);
  if(socket){socket.pos=arrestCollarPose(e,s).at;socket.vel=e.vel.slice()}
  return true;
 }
 if(e.arrestRole==='subject'&&s.vacated){
  const decay=Math.exp(-dt*.18);e.pos=V.add(e.pos,V.mul(e.vel,(1-decay)/.18));e.vel=V.mul(e.vel,decay);e.thrust=0;return true;
 }
 if(e.arrestRole!=='subject'||s.phase!=='contact')return false;
 if(st.variant!==2)return false;
 e.fleeing=true;
 const exit=world.find(q=>q.name===s.exit);if(!exit)return false;
 holdHoleTerminal(exit,e.pos);
 if(!s.exitAxis)s.exitAxis=gateTravelAxis(exit,V.sub(exit.pos,e.pos),V.basis(e.yaw,e.pitch)[2]);
 const runIn=V.sub(exit.pos,V.mul(s.exitAxis,Math.max(200,exit.scale*4)));
 if(!s.finalApproach&&dist(e.pos,runIn)<=3)s.finalApproach=true;
 const point=s.finalApproach?exit.pos:runIn,gap=dist(e.pos,point);
 e.cruiseDisabled=Math.max(0,(e.cruiseDisabled||0)-dt);
 if(!e.cruiseDisabled&&!e.cruise){e.cruiseCharge=(e.cruiseCharge||0)+dt;if(e.cruiseCharge>=6){e.cruise=true;e.cruiseCharge=0}}
 const speed=s.finalApproach?84:e.cruise?325:76,axis=V.unit(V.sub(point,e.pos));
 const scenery=s.finalApproach?null:npcSceneryDetour(e,exit,axis,gap);
 const detour=s.finalApproach?null:civilianTrafficCourse(e,scenery||axis,speed,gap)||scenery;
 if(detour){e.cruise=false;e.cruiseCharge=0}
 steerPatrol(e,detour?V.add(e.pos,V.mul(detour,600)):point,detour?76:speed,dt);
 if(s.finalApproach&&dist(e.pos,exit.pos)<1){effect3D('jump',exit.pos,48);soundAt('jump',exit.pos);failContract('The payroll courier escaped through '+s.exit+'.');return true}
 defendNpcRetreat(e,dt);return true;
}
function arrestLoss(e,playerCredit){
 if(!e.arrestRole||!p.mission?.arrest)return false;
 // One blast can hit a capsule first and then its carrier from the same
 // contact list, after the posting has already failed and removed both.
 const st=arrestJob();if(!st)return true;
 const s=p.mission.arrest;s.ships[e.arrestRole]={down:true};
 if(e.arrestRole==='watch'){failContract('The watch launch and its custody records were lost.');return true}
 if(playerCredit&&e.arrestRole==='subject'&&st.variant===1&&s.phase==='contact'){failContract('The custody transport was destroyed by its own escort.');return true}
 if(e.arrestRole==='subject'&&s.phase==='contact')releaseArrestPod(e,true);
 else save();return true;
}
function arrestReturnTraffic(){
 const st=arrestJob(),s=p.mission?.arrest;if(!st||s?.phase!=='aboard')return;
 if(p.system===st.system){spawnArrestFlight(st,s);return}
 if(p.system!==st.origin||!s.ambush)return;
 for(let i=0;i<2;i++)arrestVessel('retrieval'+i,i,s.ambush[i],['Extraction lead','Extraction wing'][i]);
}
function updateArrest(dt){
 const s=p.mission?.arrest;if(!s||warp||transit||mode!=='flight'||p.port)return;
 // A failed posting stays on the pilot through the five-second closing call.
 const st=arrestJob();if(!st)return;
 if(s.phase==='aboard'){
  if(st.variant!==0&&p.system===st.origin&&!s.ambush){
   const base=world.find(e=>e.name===st.issuer);if(base&&dist(contactFix(base),flight.pos)<8500){
    s.ambush=[forwardPoint(1300,-260,60),forwardPoint(1580,320,-25)];arrestReturnTraffic();arrestCall('ambush');save();
   }
  }
  return;
 }
 if(st.system!==p.system)return;
 if(s.phase==='travel'&&dist(flight.pos,s.sites[1])<(st.variant===2?4200:2200)){
  const fix=world.find(e=>e.arrestFix&&!e.dead);if(fix)fix.dead=true;
  s.phase='contact';focusContractTarget(spawnArrestFlight(st,s));if(st.variant===2){
   const passage=world.find(q=>q.name===s.exit);if(passage){rememberLocation(passage,'Courier tracker fix');observeContact(passage,'Courier tracker fix')}
   arrestCall('running');
  }
  save();return;
 }
 if(s.phase==='contact'){
  s.flightTime+=dt;const e=arrestShip('subject');if(!e)return;
  if(st.variant===0&&!s.offered&&e.shield<=0&&e.health<e.maxHealth*.75){s.offered=true;arrestCall('yielding');save()}
  if(st.variant===1&&s.contact){
   if(dist(e.pos,flight.pos)<=230)s.pressure=Math.min(12,s.pressure+dt);
   const capsule=world.find(q=>q.arrestPod&&q.stowed&&!q.dead);if(capsule)capsule.pos=arrestCollarPose(e,s).at;
   if(s.pressure>=12){releaseArrestPod(e,false);return}
  }
 }
 if(s.phase==='pod'){
  const e=world.find(q=>!q.dead&&q.arrestPod);if(!e)return;
  s.pod.oxygen=Math.max(0,s.pod.oxygen-dt);
  if(!s.pod.oxygen){failContract('Life support failed before the capsule was recovered.');return}
  if(e.terminalPrisoner&&e.tractor?.haul!=null)return;
  const decay=Math.exp(-dt*.13);e.pos=V.add(e.pos,V.mul(e.vel,(1-decay)/.13));e.vel=V.mul(e.vel,decay);e.yaw+=.08*dt;e.roll+=dt*.2;
 }
}
function damageArrestPod(e,damage){
 if(e.dead||!p.mission?.arrest||!e.stowed&&p.mission.arrest.phase!=='pod')return;
 e.health-=damage;if(e.health<=0){e.dead=true;burst(e.pos,'#ffa664',15,28);failContract('The prisoner’s capsule lost pressure after a weapons hit.')}
}
function takeArrestPod(e){
 const s=p.mission?.arrest;if(e.stowed){notify('Collar engaged · hail the transport and maintain transfer range');return}if(s?.phase!=='pod'||e.dead)return;
 const oxygen=Math.ceil(s.pod.oxygen);observeContact(e,'Live recovery');if(!e.terminalPrisoner)tractorEffect(e);e.dead=true;s.phase='aboard';s.recoveredOxygen=oxygen;p.mission.prisoner=true;
 rememberArrest();sound('tractor');arrestCall('gate');progressStage();
}
function arrestOrders(){
 const st=arrestJob(),s=p.mission.arrest;
 if(st.variant===2&&s?.phase==='lead')return ['Scan the payroll tracker relay.','Approach within 700 m.'];
 if(!s||s.phase==='lead')return [st.text,'Use the custody course in Controls → Nav.'];
 if(p.mission.def?.platformSlip&&['travel','contact'].includes(s.phase)&&!s.offered&&!s.mailDeclined){
  const hint=s.mailChoice==null?'Pilot log · Match Ora’s mail pouch':'Hail within 700 m to send the receipt';
  return [s.phase==='travel'?'Proceed to the last recorded fix for '+st.pilot+'.':'Contact '+st.pilot+'.',hint];
 }
 if(s.phase==='travel'&&st.variant===2)return ['Reach '+st.pilot+'’s last fix.',s.brass?'Voss recognized his pay number.':'Look for the payroll courier.'];
 if(s.phase==='travel')return ['Proceed to the last recorded fix for '+st.pilot+'.','Controls → Nav → Plot custody course'];
 if(s.phase==='pod')return ['Tractor '+st.pilot+'’s live capsule.',Math.ceil(s.pod.oxygen)+' s oxygen · '+(s.paySheet?'signed sheet inside':'recovery cradle ready')];
 if(s.phase==='aboard')return ['Return '+st.pilot+' to '+st.issuer+'.','Custody seal '+st.seal+(p.mission.def.terminal?' · dock at the issuing berth':' · hand over at Dispatch')];
 if(st.variant===1)return [s.contact?'Hold within 230 m of the transfer collar.':'Hail the custody transport and cover its transfer.',Math.floor(s.pressure/12*100)+'% pressure equalized · watch the raiders'];
 if(st.variant===2){
  const runner=arrestShip('subject'),passage=world.find(q=>q.name===s.exit);
  if(runner?.cruiseDisabled>0)return ['Hail '+st.pilot+' within 700 m.',Math.ceil(runner.cruiseDisabled)+' s to drive restart · P'];
  return ['Intercept '+st.pilot+'.',(runner&&passage?displayDistance(dist(runner.pos,passage.pos))+' to ':'')+s.exit];
 }
 if(st.variant===0&&s.offered)return ['Hail '+st.pilot+' to accept surrender.','Approach within 700 m · keep the capsule intact'];
 return ['Intercept '+st.pilot+' and recover the pilot alive.','Stop the tug and tractor the pilot.'];
}
function custodyPrep(job){
 const st=job.steps[0];
 if(st.kind!=='boardPrisoner'||st.variant!==2)return '';
 const fitted=U.secondaries[p.secondary],launcher=fitted?.kind==='disruptor'&&fitted.name;
 const note=launcher&&p.missiles?'Your '+launcher+' cruise disruptor is loaded. Track the courier, fire once and hail on impact.':
  launcher?'Your '+launcher+' is empty. Load disruptor rounds in Equipment → Ammunition.':
  'Fit a cruise disruptor such as '+Registry.launchers.Wasp+' in Equipment → Launchers. Load its rounds under Ammunition.';
 return '<p><b>Optional · Original payroll</b><br>'+note+' Returning the pilot alive still pays without the sheet.</p>';
}
function courierRoundAway(goal){
 return bolts.some(b=>b.who==='player'&&b.disrupt&&b.lock===goal.id&&b.track&&!b.decoy&&b.age<b.ttl);
}
// The projected timer and Orders read the live receiver, never a second
// clock. A shot that missed or was decoyed cannot open a hail window.
function courierScope(e){
 if(e.arrestRole!=='subject'||p.mission?.arrest?.phase!=='contact'||arrestJob()?.variant!==2||
    e!==target()||e!==obj()||mode!=='flight'||transit||warp||flight.sequence)return;
 const key=custodyGuide()?.control?.key;
 if(e.cruiseDisabled>0){
  const left=Math.ceil(10*e.cruiseDisabled)/10,ready=key==='KeyP';
  return {fraction:e.cruiseDisabled/5,color:ready?'#95fff1':'#ffcc80',
   text:(ready?'HAIL ':'CLOSE ')+left.toFixed(1)+' s'};
 }
 if(key==='KeyQ')return {fraction:1,color:'#ffcf81',text:'DISRUPT'};
 if(courierRoundAway(e))return {fraction:0,color:'#b7d6ff',text:'AWAY'};
}
function custodyGuide(){
 const st=arrestJob();
 if(!st)return;
 const m=p.mission,s=m.arrest,goal=obj(),selected=target();
 const [title,hint]=arrestOrders();
 const give=(text,detail,key,label,e=goal)=>{
  const control=key&&e&&mode==='flight'&&!transit&&!warp&&!flight.sequence&&!flight.dockingWait?
   {key,label,action:'custodyhelm:'+(s?.phase||'outbound')+'/'+key+'/'+e.id}:null;
  return {title:text,hint:detail,control};
 };
 if(p.port){
  if(arrestDeskReady())return give(title,s.paySheet?'Dispatch → Choose who gets the original sheet.':'Dispatch → Sign the live custody transfer.');
  return give(title,'Launch to resume the custody flight.');
 }
 if(!goal)return give(title,hint);
 const distance=dist(flight.pos,goal.pos),tracking=flight.auto===goal.id;
 const course=flight.localCourse?.destination===goal.id;
 const select=()=>give(title,'Objective (N) · '+DisplayNames.text(goal.name),'KeyN','Select objective');
 if(p.system!==m.system||s?.phase==='aboard'){
  const crossing=p.system!==m.system;
  const name=DisplayNames.text(crossing?goal.destination||m.system:st.issuer);
  const route=crossing?'Cross to '+name:'Dock at '+name;
  const reason=crossing&&s?.phase!=='aboard'?st.clue+' · '+st.pilot:title;
  if(crossing&&(warp||transit&&!transit.lane))return give(reason,'Crossing to '+name);
  if(tracking&&flight.autoMode==='dock'||flight.dockingWait||flight.sequence?.kind==='dock')
   return give(reason,crossing?'Crossing to '+name+' · '+displayDistance(distance):'Docking · '+name);
  if(!crossing&&hasFixedBerth(goal)&&dist(flight.pos,contactFix(goal))>3200){
   if(course||tracking)return give(reason,'Approaching the receiving berth.');
   return give(reason,'Plot custody course · return to '+name,'route','Plot custody course');
  }
  if(!goal.destination&&crossing)return give(reason,'Follow the marked route to '+DisplayNames.text(m.system)+'.');
  if(selected!==goal)return give(reason,'Objective (N) → '+route,'KeyN','Select objective');
  return give(reason,route+' (F3)','F3',route);
 }
 if(!s)return give(title,hint);
 if(s.phase==='lead'||s.phase==='travel'){
  const watch=goal.arrestRole==='watch';
  if(s.phase==='lead'&&distance<=700+goal.r){
   if(selected!==goal)return select();
   if(st.variant===2)return give(title,'Scan (O) for '+st.pilot+'’s fix.','KeyO','Read tracker');
   return watch?give(title,'Hail (P) for the last known position.','KeyP','Hear watch officer'):
    give(title,'Scan (O) to read the flight record.','KeyO','Read flight record');
  }
  if(course||tracking){
   const progress=course&&flight.localCourse.nextLane?'Following trade lanes':displayDistance(distance)+' to the mark';
   if(st.variant===2)return give(title,progress+(s.phase==='lead'?' · 700 m scan range':''));
   return give(title,progress+(s.phase==='lead'?' · '+(watch?'hail':'scan')+' within 700 m':''));
  }
  return give(title,hint,'route','Plot custody course');
 }
 if(s.phase==='pod'){
  if(!goal.arrestPod||goal.tractor)return give(title,hint);
  if(selected!==goal)return give(title,hint,'KeyN','Select capsule');
  if(inTractorRange(goal))return give(title,hint,'KeyB','Tractor capsule');
  return give(title,hint,tracking?null:'F2','Go to capsule');
 }
 if(s.phase!=='contact'||goal.arrestRole!=='subject')return give(title,hint);
 if(st.variant===2){
  if(selected!==goal)return give(title,goal.cruiseDisabled>0?hint:'Objective (N) · payroll courier','KeyN','Select courier');
  const close=distance<=700+goal.r;
  if(goal.cruiseDisabled>0){
   if(close)return give(title,hint,'KeyP','Accept surrender');
   return give(title,hint,tracking?null:'F2','Follow courier');
  }
  if(!tracking&&!flight.localCourse&&!close)return give(title,hint,'F2','Follow courier');
  // Wait for the impact, including when this was the last round in the rack.
  if(courierRoundAway(goal))
   return give(title,'Round away · hail after impact.');
  const launcher=U.secondaries[p.secondary];
  if(launcher?.kind!=='disruptor'||!p.missiles)
   return give(title,'Destroy the courier ship and tractor the live capsule.');
  // Track drops out of cruise at 1.6 km. At full lock range the
  // courier can outrun the round or leave no time to close for a hail.
  const status=missilePanelStatus(goal);
  if(distance<=1600&&status==='MISSILE READY')
   return give(title,'Launcher (Q) · hail within 5 s of impact.','KeyQ','Fire '+launcher.name);
  if(status==='CRUISE INTERLOCK')return give(title,'Wait for cruise to disengage.');
  if(status==='TARGET OBSCURED')return give(title,'Clear the line of fire.');
  if(status.startsWith('RELOADING'))return give(title,'Launcher reloading.');
  return give(title,distance>1600?hint:'Face the courier · Combat → Launcher');
 }
 if(st.variant===1&&s.contact){
  if(selected!==goal)return give(title,hint,'KeyN','Select transport');
  if(!tracking&&pilotControlState('wing',goal,currentManeuver()).available)
   return give(title,hint,'F4','Match transport');
  return give(title,hint);
 }
 const hail=st.variant===1||s.offered||platformHailReady();
 if(hail){
  if(selected!==goal)return give(title,hint,'KeyN','Select '+st.pilot);
  if(distance<=700+goal.r)return give(title,hint,'KeyP',st.variant===1?'Open transfer channel':
   platformHailReady()?'Send receipt':'Accept surrender');
 }
 if(selected&&selected!==goal&&isHostile(selected))return give(title,hint);
 if(selected!==goal)return give(title,hint,'KeyN','Select '+st.pilot);
 if(!tracking&&!flight.localCourse&&distance>700+goal.r)return give(title,hint,'F2',st.variant===1?'Follow transport':'Follow '+st.pilot);
 return give(title,hint);
}
function arrestDeskReady(){return !!step()?.arrestReceipt&&!p.mission.def?.terminal&&p.mission.prisoner&&p.port===step().targetName&&p.system===step().system}
function arrestRegister(){
 const st=arrestJob(),s=p.mission?.arrest;if(!st)return '';
 const rows=[['Seal status',s?.phase==='aboard'?'Occupied · life support connected':'Awaiting recovery'],['Receiving port',st.issuer],['Custody seal',st.seal]];
 if(s?.recoveredOxygen)rows.push(['Contact to capsule release',Math.ceil(s.flightTime)+' s'],['Life support at recovery',s.recoveredOxygen+' s'],['Recovery',s.vacated?(st.variant===1?'Pressurized transfer':'Voluntary surrender'):'Emergency ejection']);
 return '<section class="courier-waybill"><span class="eyebrow">Custody register</span><h3>'+esc(st.pilot)+'</h3><dl>'+rows.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl></section>';
}
function arrestDeskBody(){
 const s=p.mission.arrest;
 const evidence=s.paySheet?'<p>“Put the sheet in with my statement. The signatures are all in the same hand.”</p>'+
   '<p>'+(s.brass?'Voss’s old pump number heads the list. ':'')+'The company wants the original back. The court will take it as evidence if you attach it now.</p>':
   s.brass?'<p>The original went down with the ship. Voss’s old pay number is still on the tracker copy.</p>':'';
 const original=s.brass&&s.paySheet;
 if(original)Art.cache(wageStock);
 return '<article class="leftcard">'+arrestRegister()+evidence+'<div class="actions">'+
  (original?button('Inspect original payroll','payledger','act'):'')+
  (s.paySheet?button('Attach pay sheet to testimony','arrestreceipt:court','act primary'):'')+
  button(s.paySheet?'Return sheet to company':'Sign live custody transfer','arrestreceipt',s.paySheet?'act':'act primary')+'</div></article>';
}
function signArrestReceipt(choice){
 if(!arrestDeskReady()||mode!=='station')return;
 const s=p.mission.arrest,st=arrestJob(),court=choice==='court';
 if(court&&!s.paySheet)return;
 if(s.brass&&st.issuer===pumpPort&&st.origin==='Leeds')p.shiftSettled=true;
 const witness=s.brass&&pumpWitness(st.issuer,st.origin);
 if(s.paySheet){
  const note=court?'I filed the original with '+st.pilot+'’s testimony.'+(witness?' The clerk found twelve pay tokens on a ring in the drawer. One was Voss’s.':''):
   'I gave the pay sheet back to the company. '+st.pilot+' watched the clerk take it out of the court envelope.';
  if(witness){
   witness.payrollNote=note;
   if(court)recordObservation('artifact','night-brass','Night shift pay tokens','Court exhibit · '+st.seal,{});
  }
  log(st.seal+' · '+note);
 }
 log(st.pilot+' received alive · '+st.seal+' · '+p.port);progressStage();arrestCall(court&&witness?'drawer':'received');save();
}
function arrestVitals(e){
 if(!e.arrestPod)return '';
 const s=p.mission.arrest,condition=Math.ceil(100*e.health/55);
 return '<small>'+esc(e.stowed?'COLLAR · '+Math.floor(100*s.pressure/12)+'% EQUALIZED':'OXYGEN · '+Math.ceil(s.pod.oxygen)+' s')+' · SEAL '+condition+'%</small>';
}
function drawArrestPod(e,r,basis,t){
 r.mesh('rescue-pod',Landmarks.rescuePod,e.pos,e.scale,basis);
 const oxygen=e.stowed?95:p.mission?.arrest?.pod?.oxygen||0,lamp=mountToWorld([0,1.05,-1.24],e.pos,basis,e.scale);
 r.glow(lamp,oxygen<30?'#ff7059':'#ffbe78',e.scale*(.48+.82*Math.max(0,Math.sin(t*(oxygen<30?8:3)))));
}

function arrestCollarPose(e,s){
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 if(!e.collarSeat){
  const local=[0,6,-.45],hit=meshContact(shipMesh(e.model),local,[0,-1,0],12);
  local[1]=hit?6-hit.distance:1;e.collarSeat=local;
 }
 const deck=mountToWorld(e.collarSeat,e.pos,basis,e.scale),lift=smoothStep(clamp((s.pressure-7)/5,0,1));
 return {basis,deck,lift,at:V.add(deck,V.mul(basis[1],2.65+lift*1.4))};
}
function drawArrestCollar(e,r){
 const s=p.mission?.arrest;if(!s||arrestJob()?.variant!==1)return;
 const {deck,basis,lift}=arrestCollarPose(e,s);
 r.mesh('custody-collar-base',Landmarks.podSeat,deck,1,basis);
 for(const side of [-1,1]){
  const hinge=mountToWorld([side*1.82,.26,0],deck,basis,1);
  const local=V.basis(0,0,-side*(.12+lift*.92));
  const rotation=local.map(axis=>mountToWorld(axis,[0,0,0],basis,1));
  r.mesh('custody-collar-jaw',Landmarks.podJaw,hinge,1,rotation);
 }
 r.glow(mountToWorld([0,.29,2.48],deck,basis,1),s.pressure>=12?'#7cf8ba':'#ffc364',.4);
}
