'use strict';

const recoveryGoods=[
 {item:'Flight recorder',hull:'Thistle',brief:'The casualty board needs the cockpit recorders from a missing survey crew.'},
 {item:'Chilled graft case',hull:'Vellum',brief:'A clinic is waiting for graft cultures. Once ejected, their cases have three minutes of independent cooling.'},
 {item:'Pump bearing',hull:'Low Water',brief:'The outer pumping station has one bearing left in service. The replacements were taken in transit.'},
 {hull:'Pale Ledger'}
];
const recoveryRadio={
 dispatch:'First get me the freight log. The ship lost her drives, but the register runs on a separate cell.',
 trail:'I have the registration and the departure vector. A pair of ships passed the next marker on that heading. Sending the fix.',
 contact:'Two drives. Scan their holds for the sealed freight. If you can get the carrier to give it up, we only need the cargo.',
 challenge:'You have their manifest. Break the carrier’s shield or take out its escort, then hail the carrier for a handover.',
 release:'The seals are transmitting. Match each case and tractor it aboard. Mind the ones on the far side.',
 cold:'Those cases are on their own cells now. Get them aboard and back on ship power before the coolant runs warm.',
 return:'All the seals match. Come back to the issuing berth. Receiving will take the cases straight off your hands.',
 receipt:'The seals are intact. I have signed the receipt and released your fee. Good flying.'
};
const recoveryLogs=[
 ['Merrit Fenn','They took the recorders off my two survey boats. There are voices on those tapes. I told the families they would get to hear them.'],
 ['Orla Pike','I signed for those grafts on the clinic steps. The dates on the lids are birthdays. Tell whoever finds them to keep the blue cases cold.'],
 ['Voss','They left the shaft on my deck and took the bearings. I used to run that pump. The night shift is down there turning it over by hand.']
];
const recoveryReplies=[
 'Seal two has a scratch across the number. That was my screwdriver. I know whose boat that is now. I can make the call myself.',
 'Blue means the logger stayed cold. My brother was on their list for six months. Whoever gets his bed after him gets a chance too.',
 'They have the pump on the hoist already. When they call down to the night shift, let me stay on the line. I want to hear the water run.'
];
function playRecoveryLog(){
 const st=step();
 if(st.criticalId){const [item,account]=criticalFreight[st.criticalId];notify(item+' · '+account,8000);sound('scan');return}
 const [speaker,line]=recoveryLogs[st.variant];
 say(line,speaker,2);
}
function recoveryItem(st){return st.criticalId?criticalFreight[st.criticalId][0]:recoveryGoods[st.variant].item}
function recoveryBrief(st){
 if(st.criticalId)return criticalFreight[st.criticalId][1]+' Read the log aboard the Pale Ledger, identify the stolen case and bring its seal back to this desk. It fits in the bonded locker.';
 return recoveryGoods[st.variant].brief+' Read the disabled ship’s log, intercept the raiders and deliver all '+st.units+' sealed cases here. Reserve '+st.units+' cargo units.';
}
function recoveryStep(i,units,seed){
 return {...(i===3?{criticalId:criticalFreightId('recover',seed)}:{}),kind:'freightRecovery',variant:i,units,text:'Read the freight log aboard the disabled '+recoveryGoods[i].hull+'.',radio:'Lane control — '+recoveryRadio.dispatch};
}
function recoveryCall(key){say(recoveryRadio[key],'Lane control',2)}
function contractCourseTarget(){
 const e=obj();if(!e)return null;
 if(p.mission?.def?.relief&&(e.reliefShip&&p.mission.escortRun?.phase==='locate'||step()?.kind==='dock'&&hasFixedBerth(e)))return e;
 if(borderJob()&&(e.borderPost||e.borderFix||e.destination||step()?.borderReceipt&&hasFixedBerth(e)))return e;
 if(e.arrestRole==='subject'&&arrestJob()?.variant===2&&p.mission.arrest.phase==='contact')return world.find(q=>q.name===p.mission.arrest.exit);
 if(arrestJob()&&(e.arrestFix||e.arrestLead||e.arrestRole==='watch'||e.destination||step()?.arrestReceipt&&hasFixedBerth(e)))return e;
 if(step()?.kind==='boardDisposal'&&(e.disposalFix||e.destination))return e;
 if((step()?.kind==='boardWarrant'||step()?.warrantReceipt)&&(e.warrantRole==='sector'||e.warrantRole==='lead'||e.destination||step()?.warrantReceipt&&hasFixedBerth(e)))return e;
 if(p.mission?.trial&&(e.trialGrid||step()?.trialDesk&&hasFixedBerth(e)))return e;
 if(p.mission?.strike&&(e.strikeBearing||e.strikeRole==='approach'||step()?.kind==='dock'&&hasFixedBerth(e)))return e;
 if(p.mission?.courier&&(e.courierRelay||e.destination||step()?.courierReceipt&&hasFixedBerth(e)))return e;
 if(e.bountyFix||e.recoveryLog||e.recoveryFix)return e;
 return p.mission?.recovery?.phase==='return'&&p.mission.system===p.system&&hasFixedBerth(e)?e:null;
}
function recoveryInDanger(){const phase=p.mission?.recovery?.phase;return phase==='intercept'||phase==='pickup'}
function recoveryLoad(){const m=p?.mission;return m?.def?.steps?.[0]?.criticalId?0:m?.recovery?.aboard?.length||0}
function recoveryCargoBody(){
 const m=p.mission,s=m?.recovery;if(!s?.aboard.length)return '';
 const st=m.def.steps[0],item=recoveryItem(st);
 return '<div class="equiprow"><div><b>'+esc(item)+'</b><div class="small">Contract seals '+s.aboard.map(i=>'#'+(i+1)).join(', ')+'</div></div><span>'+(st.criticalId?'Bonded locker':s.aboard.length+' units')+' · deliver to '+esc(m.def.issuer)+'</span></div>';
}
function recoveryActors(st,s){
 const pair=[];
 for(const [i,role] of ['carrier','escort'].entries()){
  if(s.ships[role]?.down)continue;
  const saved=s.ships[role],point=V.add(s.sites[1],[i*270,55*i,190*i]);
  const e=makeEnemy(point,true,i,{enemyName:role==='carrier'?'Pilgrim Six':'Tern Nine',model:saved?.model??p.mission.def?.terminalFighter?.model??(role==='carrier'?7:undefined)});
  e.recoveryRole=role;e.passSlot=i;
  if(saved)Object.assign(e,saved);
  if(role==='carrier'){
   e.cargo={[recoveryItem(st)]:st.units};
   e.cargoReleased=true; // The contract ejects these cases individually.
  }
  pair.push(e);
 }
 return pair;
}
function rememberRecovery(){
 const m=p?.mission,s=m?.recovery;if(!s||m.system!==p.system)return;
 for(const e of world){
  if(e.dead)continue;
  if(e.recoveryRole)s.ships[e.recoveryRole]=combatShipSnapshot(e);
  if(e.recoveryCase===undefined)continue;
  const slot=e.recoveryCase;
  if(e.towedCase||e.tractor){
   const record={pos:e.pos.slice(),towed:!!e.towedCase};
   if(e.tractor&&!p.port&&!warp&&!transit)record.tractor={...e.tractor};
   (s.looseCases??={})[slot]=record;
  }else if(s.looseCases)delete s.looseCases[slot];
 }
}
function recoveryCratePose(s,i,age=s.age){
 const a=i*Math.PI*2/s.units+.38,drift=14*(1-Math.exp(-age/14)),radius=12+drift*(7+i);
 return V.add(s.release,V.add(V.mul(s.axes[0],Math.cos(a)*radius),V.add(V.mul(s.axes[1],(i%2?1:-1)*radius*.38),V.mul(s.axes[2],Math.sin(a)*radius+10*drift))));
}
function spawnRecoveryCrates(st,s){
 const pods=[];
 for(let i=0;i<st.units;i++)if(!s.aboard.includes(i)){
  const e=add('salvage',recoveryItem(st)+' · seal '+(i+1),recoveryCratePose(s,i),{recoveryCase:i,criticalId:st.criticalId,variant:st.variant,r:5,scale:3,mission:true,health:s.condition[i],yaw:i+.07*s.age,pitch:.15*i,roll:.05*s.age});
  const record=s.looseCases?.[i];
  if(Array.isArray(record?.pos)&&record.pos.length===3&&record.pos.every(Number.isFinite)){
   e.pos=record.pos.slice();e.towedCase=record.towed;
   if(!p.port)restoreTractorPull(e,record.tractor);
  }
  pods.push(e);
 }
 return pods;
}
function recoveryState(st){
 const m=p.mission;
 return m.recovery??={sites:contractFlightSites(m.def.issuer,m.def.recoverySeed,2),phase:'log',ships:{},aboard:[],units:st.units};
}
function buildRecovery(st){
 const s=recoveryState(st);
 const wreck=add('wreck',recoveryGoods[st.variant].hull+' · distress transponder',s.sites[0].slice(),{r:26,scale:8,model:32,yaw:.7,pitch:.45,roll:1.1,mission:true,recoveryLog:true});
 if(s.phase==='log')return wreck;
 if(s.phase==='trail')return add('waypoint','Last registered convoy contact',s.sites[1].slice(),{r:8,mission:true,recoveryFix:true});
 const ships=recoveryActors(st,s);
 if(s.phase==='intercept')return ships.find(e=>e.recoveryRole==='carrier');
 return nearest(spawnRecoveryCrates(st,s));
}
function readRecoveryLog(e){
 const m=p.mission,s=m?.recovery;if(!e.recoveryLog||s?.phase!=='log'||m.system!==p.system||warp||transit)return;
 if(dist(e.pos,flight.pos)>520){notify('Freight-log link · approach within 520 m');return}
 if(!s.heard){s.heard=true;playRecoveryLog()}
 s.phase='trail';manualFlight();sound('scan');
 const fix=add('waypoint','Last registered convoy contact',s.sites[1].slice(),{r:8,mission:true,recoveryFix:true});
 objectiveId=focusId=fix.id;s.pendingTrail=true;save();
}
function releaseRecovery(e,surrender){
 const m=p.mission,s=m?.recovery,st=step();
 if(!s||s.phase!=='intercept'||e.recoveryRole!=='carrier')return;
 s.phase='pickup';s.surrendered=surrender;s.ships.carrier={down:true};s.age=0;s.axes=V.basis(e.yaw,e.pitch,e.roll);
 s.release=V.add(e.pos,V.mul(s.axes[2],-Math.max(22,e.r+10)));s.condition=Array(st.units).fill(st.criticalId?250:36);
 if(surrender){
  e.cargo={};e.mission=false;e.fleeing=true;e.freightTruce=true;e.retaliating=false;e.aggressed=false;delete e.recoveryRole;
 }
 const pods=spawnRecoveryCrates(st,s);
 objectiveId=focusId=nearest(pods).id;if(flight.auto===e.id){flight.auto=null;flight.autoMode=null}
 if(st.criticalId)warrantCall('drum');else recoveryCall(st.variant===1?'cold':'release');
 save();
}
function recoveryLoss(e){
 const s=p.mission?.recovery;if(!s||!e.recoveryRole)return false;
 if(e.recoveryRole==='carrier')releaseRecovery(e,false);
 else{s.ships.escort={down:true};if(s.phase==='intercept'){objectiveId=world.find(q=>!q.dead&&q.recoveryRole==='carrier').id;if(focusId===e.id)focusId=objectiveId}save()}
 return true;
}
function hailRecovery(e){
 if(e.recoveryLog&&step()?.kind==='freightRecovery'){
  if(dist(e.pos,flight.pos)>1500)notify('Distress playback · approach within 1.5 km');
  else playRecoveryLog();
  return true;
 }
 if(e.recoveryRole!=='carrier')return false;
 const s=p.mission.recovery;
 if(dist(e.pos,flight.pos)>900){notify('Carrier hail · close within 900 m');return true}
 if(!s.identified){notify('Identify the consignment with a cargo scan first');return true}
 if(e.shield>0&&!s.ships.escort?.down){recoveryCall('challenge');return true}
 releaseRecovery(e,true);return true;
}
function collectRecovery(e){
 const m=p.mission,s=m?.recovery,i=e.recoveryCase;
 if(!s||s.phase!=='pickup'||e.dead||s.aboard.includes(i))return;
 if(!step().criticalId&&load()>=holdSize()){notify('Cargo hold full · make room for one sealed case');return}
 observeContact(e,'Tractor recovery');s.aboard.push(i);if(s.looseCases)delete s.looseCases[i];e.dead=true;sound('tractor');
 if(flight.auto===e.id){flight.auto=null;flight.autoMode=null}
 if(s.aboard.length===s.units){
  for(const ship of world)if(ship.recoveryRole&&!ship.dead){ship.mission=false;ship.fleeing=true;delete ship.recoveryRole}
  s.phase='return';progressStage();
 }else{const next=nearest(world.filter(q=>q.recoveryCase!==undefined&&!q.dead));objectiveId=next.id;if(focusId===e.id)focusId=next.id}
 save();
}
function damageRecoveryCase(e,n){
 const s=p.mission?.recovery;if(s?.phase!=='pickup'||e.dead)return;
 e.health-=n;s.condition[e.recoveryCase]=e.health;
 if(e.health<=0){e.dead=true;effect3D('detonation',e.pos,16);failContract('A sealed freight case was destroyed.')}
}
function updateRecovery(dt){
 const m=p.mission,s=m?.recovery,st=step();if(!s||st?.kind!=='freightRecovery'||m.system!==p.system||mode!=='flight'||p.port||flight.sequence)return;
 if(s.phase==='log'&&!s.heard&&!transit&&!warp&&dist(flight.pos,s.sites[0])<1500){
  s.heard=true;playRecoveryLog();save();
 }
 if(s.phase==='trail'&&s.pendingTrail&&!(radio?.time>0)){
  s.pendingTrail=false;recoveryCall('trail');
 }
 if(s.phase==='trail'&&!transit&&!warp&&dist(flight.pos,s.sites[1])<2200){
  s.phase='intercept';const fix=world.find(e=>e.recoveryFix);
  if(flight.auto===fix?.id||fix&&flight.localCourse?.destination===fix.id)manualFlight();
  if(fix)fix.dead=true;
  const ships=recoveryActors(st,s);focusId=objectiveId=ships[0].id;recoveryCall('contact');save();return;
 }
 if(s.phase!=='pickup')return;
 const previousAge=s.age;s.age+=dt;
 if(st.variant===1&&s.age>=180){failContract('The unrecovered graft cultures lost refrigeration.');return}
 for(const e of world)if(e.recoveryCase!==undefined&&!e.dead){
  if(e.tractor?.haul==null){
   const current=recoveryCratePose(s,e.recoveryCase);
   // A released load keeps drifting from the place the tractor let go.
   e.pos=e.towedCase?V.add(e.pos,V.sub(current,recoveryCratePose(s,e.recoveryCase,previousAge))):current;
  }
  e.yaw=e.recoveryCase+.07*s.age;e.roll=.05*s.age;
 }
}
// Orders, the pilot log and the touch control all consult the same live fix.
// Rebuild the command on activation, including its phase and target. The
// previous case can be aboard by the time the pilot lifts a finger.
function recoveryGuide(){
 const m=p.mission,s=m?.recovery,st=step();
 if(!s||m.system!==p.system||!['freightRecovery','dock'].includes(st?.kind))return;
 const job=m.def.steps[0],ship=recoveryGoods[job.variant].hull;
 if(p.port){
  if(atFreightDesk()){
   const log=recoveryLogs[job.variant],caller=log&&transmissionCaption(...log);
   const call=caller&&!s.heardReply?'Call '+caller+' before signing to hear back, or ':'';
   return {title:'Receiving · '+ship,hint:'Dispatch → '+call+(call?'sign':'Sign')+' delivery for '+num(m.def.reward)+' cr.'};
  }
  return {title:st.text,hint:'Launch to '+(s.phase==='return'?'return to '+DisplayNames.text(st.targetName):'resume the recovery')+'.'};
 }
 const selected=target(),goal=obj();
 const guide=(title,hint,key,label,e=goal)=>{
  const active=key&&e&&mode==='flight'&&!transit&&!warp&&!flight.sequence&&!flight.dockingWait;
  const control=active?{label,key,action:'recoveryhelm:'+s.phase+'/'+key+'/'+e.id}:null;
  return {title,hint,control};
 };
 const course=e=>e&&flight.localCourse?.destination===e.id;
 const closing=e=>e&&(flight.auto===e.id||course(e));
 const routeHint=flight.localCourse?.nextLane?'Following trade lanes':'Closing on the mark';
 if(s.phase==='return'){
  const name=DisplayNames.text(st.targetName);
  if(!goal)return guide(st.text,'Check the return berth on the chart.');
  if(flight.auto===goal.id&&flight.autoMode==='dock')return guide(st.text,'Docking · sign for the freight at Dispatch');
  if(!course(goal)&&dist(flight.pos,contactFix(goal))>=3200&&!closing(goal))
   return guide(st.text,'Plot return course · sign at Dispatch','route','Plot return course');
  if(course(goal)&&dist(flight.pos,contactFix(goal))>=3200)return guide(st.text,routeHint+' · request Dock on arrival');
  if(selected!==goal)return guide(st.text,'Objective (N) → Dock (F3)','KeyN','Select return berth');
  return guide(st.text,'Dock (F3) · sign at Dispatch','F3','Dock at '+name);
 }
 if(s.phase==='log'||s.phase==='trail'){
  const log=s.phase==='log',title=log?st.text:'Follow the freighter’s last contact report.';
  if(!goal)return guide(title,'Check the recovery mark on the chart.');
  const distance=dist(flight.pos,goal.pos);
  if(log&&distance<=520){
   if(selected!==goal)return guide(title,'Objective (N) → Scan (O)','KeyN','Select '+ship);
   return guide(title,'Read the freight register · Scan (O)','KeyO','Read freight log');
  }
  const hint=log?'Scan within 520 m':displayDistance(distance)+' to the second fix';
  if(closing(goal))return guide(title,routeHint+' · '+hint);
  return guide(title,'Plot recovery course · '+hint,'route','Plot recovery course');
 }
 if(s.phase==='intercept'){
  const title=s.identified?'Recover the cargo from Pilgrim Six.':'Identify the carrier or intercept it by force.';
  if(!goal||goal.recoveryRole!=='carrier')return guide(title,'Locate the carrier on Contacts.');
  const range=dist(flight.pos,goal.pos),surrender=goal.shield<=0||s.ships.escort?.down;
  if(s.identified&&!surrender){
   const hint='Drop the carrier’s shield or stop its escort, then hail Pilgrim Six.';
   if(!selected||selected!==goal&&!isHostile(selected))return guide(title,hint,'KeyN','Select Pilgrim Six');
   return guide(title,hint,selected===goal&&!closing(goal)&&range>900?'F2':null,'Follow Pilgrim Six');
  }
  if(selected!==goal)return guide(title,'Objective (N) · Select the carrier','KeyN','Select Pilgrim Six');
  if(!s.identified&&inInspectionRange(goal))return guide(title,'Scan (O) to match the seals.','KeyO','Scan the hold');
  if(s.identified&&range<=900)return guide(title,'Hail (P) for a handover.','KeyP','Hail Pilgrim Six');
  return guide(title,s.identified?'Close within 900 m to hail.':'Scan within 700 m to identify its hold.',
   closing(goal)?null:'F2','Follow Pilgrim Six');
 }
 if(s.phase!=='pickup')return;
 const title=st.criticalId?'Recover '+recoveryItem(st)+'.':'Tractor the sealed freight · '+s.aboard.length+' / '+s.units;
 const time=st.variant===1?'Cooling · '+Math.max(0,Math.ceil(180-s.age))+' s · ':'';
 const e=selected?.recoveryCase!==undefined?selected:goal;
 if(e?.recoveryCase===undefined)return guide(title,time+'Find the remaining seals on Contacts.');
 if(e.tractor)return guide(title,time+'Drawing seal '+(e.recoveryCase+1)+' aboard.');
 if(!tractorRoom(e))return guide(title,time+'Hold full · make room for a sealed case.');
 const seal='seal '+(e.recoveryCase+1);
 if(e!==selected)return guide(title,time+'Objective (N) · select the next case','KeyN','Select '+seal);
 if(inTractorRange(e))return guide(title,time+'Shift+B · tractor the selected case','KeyB','Tractor '+seal,e);
 return guide(title,time+'Approach the case · '+displayDistance(dist(flight.pos,e.pos)),closing(e)?null:'F2','Go to '+seal,e);
}
function recoveryOrders(){
 const guide=recoveryGuide();
 return guide?[guide.title,guide.hint]:[step()?.text||'',''];
}

function atFreightDesk(){
 const m=p.mission,s=m?.recovery;
 return !!s&&s.phase==='return'&&s.aboard.length===s.units&&p.port===step()?.targetName&&p.system===m.system;
}
function freightDeskBody(){
 const m=p.mission,s=m.recovery,st=m.def.steps[0],v=st.variant,speaker=recoveryLogs[v]?.[0];
 return '<article class="leftcard"><span class="eyebrow">Receiving · signed freight register</span><h2>'+esc(m.def.title)+'</h2>'+
  '<p>'+esc(recoveryGoods[v].hull)+' · '+esc(recoveryItem(st))+'</p>'+
  [...s.aboard].sort((a,b)=>a-b).map(i=>'<div class="equiprow"><b>Seal '+(i+1)+'</b><span>'+ (v===1?'Cold chain intact':'Serial matched')+'</span></div>').join('')+
  '<p class="small">'+(s.surrendered?'Pilgrim Six surrendered the cargo.':'Cases recovered from the carrier wreckage.')+'</p>'+
  (v===2&&!s.heardReply?'<p>Optional · Call Voss before signing to keep the pump-room line open.</p>':'')+
  (st.criticalId?'<p>'+esc(criticalFreight[st.criticalId][1])+'</p>':s.heardReply?'<p>'+esc(transmissionCaption(speaker,recoveryReplies[v]))+' · “'+esc(recoveryReplies[v])+'”</p>':'')+
  '<div class="actions">'+(speaker?button('Call '+speaker,'recoveryhandoff:call'):'')+button('Sign delivery · '+num(m.def.reward)+' cr','recoveryhandoff:deliver','act primary')+'</div></article>';
}
function freightHandoff(action){
 if(action==='listen'||action==='file'){pumpDeskAction(action);return}
 if(mode!=='station'||lastPortTab!=='dispatch'||!atFreightDesk())return;
 const m=p.mission,s=m.recovery,v=m.def.steps[0].variant;
 if(action==='call'&&recoveryLogs[v]){s.heardReply=true;stationPage('dispatch');say(recoveryReplies[v],recoveryLogs[v][0],2);save();return}
 if(action!=='deliver')return;
 log(recoveryGoods[v].hull+' · '+recoveryItem(m.def.steps[0])+' · '+s.units+' sealed '+(s.units===1?'case':'cases')+' delivered · '+(s.surrendered?'carrier surrendered':'recovered from wreckage'));
 if(v===2&&p.port===pumpPort&&p.system==='Leeds'&&p.chapter===5&&p.slot==='classic')p.shiftDelivered=true;
 const stay=v===2&&s.heardReply;
 if(stay)p.pumpReceipt={system:p.system,port:p.port,units:s.units,fee:m.def.reward};
 progressStage();
 if(!stay)recoveryCall('receipt');
}

// The dock has the shift's end of the call. Keep the receipt on the pilot,
// but only monitor the line while the receiving desk is actually open.
let pumpMonitor=null;
const pumpStages=[
 [0,'The hand crank knocks twice. Someone lifts the pawl.','crank'],
 [2.1,'The contactor closes. The shaft picks up speed.','shaft'],
 [4.4,'Air spits out of the bleed pipe.','bleed'],
 [6,'Water comes through. The hand crank has gone quiet.','water']
];
function atPumpDesk(){
 const r=p.pumpReceipt;
 return r&&Number.isSafeInteger(r.units)&&r.units>0&&Number.isSafeInteger(r.fee)&&r.fee>=0&&
  !r.filed&&!p.mission&&r.system===p.system&&r.port===p.port&&mode==='station'&&lastPortTab==='dispatch';
}
function pumpReadout(label){
 const caption=pumpStages[pumpMonitor.stage-1]?.[1]||'Waiting for the line…';
 const pressure=pumpMonitor.pressure||0;
 return '<dialog id="pump-feed" aria-label="Outer pump maintenance camera">'+
  '<div class="pump-optics"><img src="'+esc(Art.url(pumpPlate))+'" alt=""><canvas class="pump-glass" width="1672" height="941" aria-hidden="true"></canvas></div>'+
  '<header><b>'+esc(label)+'</b><button type="button" class="smallBtn">Back</button></header>'+
  '<footer><span id="pump-head">'+pressure+' kPa</span><progress id="pump-gauge" max="320" value="'+pressure+'" aria-label="Delivery pressure"></progress>'+
  '<p id="pump-caption" role="status">'+esc(caption)+'</p></footer></dialog>';
}
function pumpArchive(e){
 if(!e?.pumpNote)return '';
 return '<div id="pump-archive">'+(pumpMonitor?.entry===e?pumpReadout('Night shift · recording'):
  button('Play pump room recording','pumpplay','act'))+'</div>';
}
function playPumpArchive(){
 const entry=p.notebook?.[notebookChoice];
 if(page!=='notebook'||!entry?.pumpNote||pumpMonitor)return;
 pumpMonitor={entry,elapsed:0,stage:0};
 $('#pump-archive').innerHTML=pumpReadout('Night shift · recording');
}
function pumpReceiptBody(){
 if(!atPumpDesk())return '';
 const r=p.pumpReceipt,listening=pumpMonitor?.receipt===r;
 Art.cache(pumpPlate);
 return '<article class="leftcard section"><span class="eyebrow">Low Water · '+num(r.units)+(r.units===1?' seal':' seals')+' signed · paid '+num(r.fee)+' cr</span>'+
  '<h2>Outer pump · night shift</h2>'+
  (listening?pumpReadout('Voss · line open'):
   '<p>'+(r.heard?esc(r.note):'The fitters have the bearings in. Voss wants to hear the first turn. Receiving kept a line open to the pump room.')+'</p>'+
   '<div class="actions">'+button(r.heard?'Replay the shift recording':'Patch Voss through','recoveryhandoff:listen','act primary')+
   button(r.heard?'File the recording':'Close the line','recoveryhandoff:file')+'</div>')+'</article>';
}
function pumpDeskAction(action){
 if(!atPumpDesk()||pumpMonitor)return;
 const r=p.pumpReceipt;
 if(action==='file'){r.filed=true;save()}
 else if(action==='listen')pumpMonitor={receipt:r,elapsed:0,stage:0};
 else return;
 stationPage('dispatch');
}
function updatePumpMonitor(dt){
 const s=pumpMonitor;
 if(!s)return;
 const active=s.entry?page==='notebook'&&p?.notebook?.[notebookChoice]===s.entry:
  s.receipt===p?.pumpReceipt&&atPumpDesk();
 if(!active||!$('#pump-caption')){closePumpCamera(s);pumpMonitor=null;return}
 openPumpCamera(s);
 if(document.hidden||!s.stage&&AudioDeck.isSpeaking())return;
 const t=s.elapsed+=dt,next=pumpStages[s.stage];
 if(next&&t>=next[0]){
  $('#pump-caption').textContent=next[1];sound('pump-'+next[2],{pan:0});s.stage++;
 }
 const state=outerPumpMotion(t),pressure=state.pressure;
 drawPumpCamera(s,state);
 if(s.pressure!==pressure){
  s.pressure=pressure;
  $('#pump-gauge').value=pressure;
  $('#pump-head').textContent=pressure+' kPa';
 }
 if(t<10)return;
 const r=s.receipt;closePumpCamera(s);pumpMonitor=null;
 if(s.entry){
  $('#pump-archive').innerHTML=button('Play pump room recording','pumpplay','act');
  return;
 }
 if(!r.heard){
  r.heard=true;
  r.note=(p.vossQuestion?'Voss used to fly Mara home. Before that he worked the night pump. ':'')+
   'We listened to the pump come up together. Two knocks, then a long hiss. When the water came through, somebody hung the crank back on its hook. Voss stayed on until they shut the lights off.';
  log('Low Water · '+r.note);
  const entry=Object.values(p.notebook||{}).find(e=>e.system===r.system&&e.name===r.port&&['station','planet'].includes(e.type));
  if(entry)entry.pumpNote=r.note;
  save();
 }
 stationPage('dispatch');
}

// Bonded consignments travel in a separate locker. Ordinary cases take one
// space each, including the ones already aboard on a mid-contract return.
function recoveryShortage(job){
 const st=job?.steps?.[0];
 if(job?.tideBoard)return job===p.mission?.def&&p.mission.fieldSurvey?.recorder?0:Math.max(0,1-(holdSize()-load()));
 if(st?.kind!=='freightRecovery'||st.criticalId!=null)return 0;
 const collected=job===p.mission?.def?p.mission.recovery?.aboard.length||0:0;
 return Math.max(0,st.units-collected-(holdSize()-load()));
}
function recoveryLots(job,index,view){
 const need=recoveryShortage(job);
 if(!need)return [];
 const lots=[];
 for(const [id,good] of U.goods.entries()){
  const qty=Math.min(need,p.cargo[good.name]||0);
  if(!qty)continue;
  const total=qty*counterQuote(good).sell;
  const key=[index,view,id,qty,total,hash([p.system,p.port,job.recoverySeed??job.fieldSeed,need,p.cargo[good.name]].join('/'))].join(',');
  lots.push({id,qty,key,label:'Sell '+qty+' × '+good.name+' · +'+num(total)+' cr'});
 }
 return lots;
}
function recoveryPrep(job,index,view='board'){
 const need=recoveryShortage(job);
 if(!need)return '';
 const lots=recoveryLots(job,index,view);
 return '<p class="small">Hold · '+(holdSize()-load())+' free. Make room for '+(job.tideBoard?'the recorder':need+' more '+(need===1?'case':'cases'))+
  (lots.length?' at the local counter.':' before collecting the freight.')+'</p>'+
  '<div class="actions">'+lots.map(l=>button(l.label,'clearhold:'+l.key,'smallBtn')).join('')+'</div>';
}
function sellRecoveryLot(key){
 if(mode!=='station'||lastPortTab!=='dispatch'||!p.port)return;
 const [slot,view]=key.split(','),index=Number(slot);
 if(!Number.isSafeInteger(index)||!['active','board','brief'].includes(view))return;
 if(p.mission?view!=='active'||index!==-1:view==='active')return;
 const job=p.mission?p.mission.def:jobs()[index];
 if(!job||(!p.mission&&contractRestriction(job,true)))return;
 const lot=recoveryLots(job,index,view).find(l=>l.key===key);
 if(!lot||!tradeCommodity(lot.id,lot.qty,true))return;
 save();sound('select');
 if(view==='brief')showCommissionBrief(index);
 else refreshStation();
}
