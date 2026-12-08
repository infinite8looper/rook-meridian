'use strict';

const disposalTalk={
 hold:'The carrier ran dark. Keep those fighters busy near the relay. I need a full sweep to trace the ship.',
 fix:'I have the carrier’s position. The new coordinates are on your nav display. Those fighters can still follow you.',
 dropped:'Cargo has separated. The ship was only carrying it. I need the marked freight destroyed before I can close the order.',
 medicine:'Some of those cartons came from a real pharmacy. Read the seals before you fire. Pull the genuine medicine aboard.',
 transfer:'There is a second ship under the carrier. They are moving the archive across on a tractor.',
 moved:'Transfer complete. The receiving ship has the archive. I have switched your target.',
 paid:'Destruction confirmed. Your payment is through. Watch your tail on the way home.'
};
function disposalCall(key){say(disposalTalk[key],'Lane control',2)}

const disposalFreight=['Unlicensed igniter cage','Counterfeit antiserum','Stolen witness archive'];
function disposalItem(st){return st.criticalId?criticalFreight[st.criticalId][0]:disposalFreight[st.variant]}
function disposalStep(variant,origin,issuer,system,seed){
 const n=hash(seed),pilot=['Dena','Ilya','Kito','Nara','Mira','Ludo','Ren','Ana'][n%8]+' '+['Venn','Caro','Orti','Sayer','Kal','Moss','Sel','Rell'][(n>>>5)%8];
 return {...(variant===3?{criticalId:criticalFreightId('destroy',seed)}:{}),kind:'boardDisposal',variant,origin,issuer,system,seed,pilot,allowance:[1800,2800,3300,2400][variant],text:'Trace '+pilot+' from the last relay contact in '+DisplayNames.text(system)+'.'};
}
function disposalBrief(st){
 const detail=st.criticalId?criticalFreight[st.criticalId][1]:['The ferry yard found an illegal igniter wired into a replacement engine. Its matching shipment is still aboard.',
 'A clinic traced counterfeit antiserum to a shipment travelling with genuine medicine. Read both seals after breakup. Reserve one cargo unit for the clinic.',
 'A clerk sold an archive of witness addresses. A second ship is coming to take it off the carrier. Follow the archive if it changes hands.'][st.variant];
 return detail+' '+st.text+' Cover the relay sweep, intercept the carrier and destroy the marked freight. Dispatch pays in space.';
}
function disposalChart(st){
 const local=st.system===p.system,gate=world.find(e=>e.destination===st.system&&['gate','hole'].includes(e.kind));
 const sites=local?contractFlightSites(st.issuer,st.seed,2)?.slice(0,1):gate?[gate.pos]:null;
 if(!sites||!world.some(e=>e.name===st.issuer))return '';
 return contractRouteBrief(st.issuer,sites,local?'Last relay contact':gate.name,'The carrier’s location will be transmitted once the relay finishes its sweep.');
}
function disposalState(st){
 if(p.mission.disposal)return p.mission.disposal;
 const origin=world.find(e=>st.origin===p.system?e.name===st.issuer:e.destination===st.origin&&['gate','hole'].includes(e.kind))||world.find(hasFixedBerth);
 return p.mission.disposal={phase:'outbound',sites:contractFlightSites(origin.name,st.seed,2),trace:0,ships:{},cases:[],owner:'carrier',handover:0};
}
function disposalActive(){return step()?.kind==='boardDisposal'&&p.mission?.system===p.system&&p.mission.disposal?.phase!=='outbound'&&!!p.mission.disposal}
function disposalShip(role){return world.find(e=>!e.dead&&e.disposalRole===role)}
function disposalLoose(){return world.filter(e=>!e.dead&&e.disposalCase!==undefined)}
function spawnDisposalShip(role,pos,slot,name,model){
 const s=p.mission.disposal,state=s.ships[role];if(state?.down)return;
 const e=makeEnemy(pos,true,slot,{enemyName:name,model:state?.model??p.mission.def?.terminalFighter?.model??model});
 Object.assign(e,{disposalRole:role,passSlot:slot},state);return e;
}
function spawnDisposalPickets(st,s){
 for(let i=0;i<(s.relief?3:2);i++)if(!disposalShip('picket'+i)){
  spawnDisposalShip('picket'+i,V.add(s.sites[0],[(i-1)*380,80-i*105,i===2?790:-260]),i,['Relay lookout','Relay cutlass','Relief fighter'][i]);
 }
}
function spawnDisposalFleet(st,s){
 const at=s.sites[1];
 spawnDisposalShip('carrier',at.slice(),0,st.pilot+' · freight carrier',32);
 spawnDisposalShip('escort',V.add(at,[-330,90,120]),1,'Freight escort');
 if(st.variant===2)spawnDisposalShip('runner',V.add(at,[1800,100,-870]),2,'Quiet Register · transfer ship',7);
}
function caseName(c){return c.medical&&!c.read?'Sealed pharmacy carton · '+c.seal:c.name}
function spawnDisposalCase(c,i){
 return add('salvage',caseName(c),c.pos.slice(),{mission:true,disposalCase:i,criticalId:c.criticalId,variant:c.variant,r:5,scale:3,health:c.health,vel:c.vel.slice(),yaw:c.yaw,pitch:c.pitch,roll:c.roll});
}
function disposalFix(s,leg){return add('waypoint',leg?'Carrier wake intersection':'Last relay contact',s.sites[leg].slice(),{mission:true,disposalFix:true,r:12})}
function buildDisposal(st){
 const s=disposalState(st);
 if(s.phase!=='outbound')spawnDisposalPickets(st,s);
 if(s.phase==='outbound'||s.phase==='hold')return disposalFix(s,0);
 if(s.phase==='intercept')return disposalFix(s,1);
 spawnDisposalFleet(st,s);
 if(s.phase==='carrier')return disposalShip(s.owner);
 s.cases.forEach((c,i)=>{if(!c.done)spawnDisposalCase(c,i)});
 return disposalLoose()[0];
}
function rememberDisposal(){
 if(step()?.kind!=='boardDisposal'||p.system!==p.mission.system)return;
 const s=p.mission.disposal;if(!s)return;
 for(const e of world){
  if(e.dead)continue;
  if(e.disposalRole)s.ships[e.disposalRole]={...combatShipSnapshot(e),orbit:e.orbit,cargo:{...npcCargo(e)}};
  if(e.disposalCase!==undefined)Object.assign(s.cases[e.disposalCase],{pos:e.pos.slice(),vel:e.vel.slice(),health:e.health,roll:e.roll,pitch:e.pitch,yaw:e.yaw});
 }
}
function disposalAnchor(e){
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 if(!e.disposalMount){const local=[5,-.06,-.45],hit=meshContact(shipMesh(e.model),local,[-1,0,0],10);local[0]=hit?local[0]-hit.distance:.85;e.disposalMount=local}
 const rack=mountToWorld(e.disposalMount,e.pos,basis,e.scale);
 return {basis,rack,at:V.add(rack,V.mul(basis[0],3.1))};
}
function disposalLoadPoint(){
 const s=p.mission.disposal,holder=disposalShip(s.owner);if(!holder)return null;
 const a=disposalAnchor(holder).at,runner=disposalShip('runner');
 return s.owner==='carrier'&&runner&&s.handover?V.mix(a,disposalAnchor(runner).at,smoothStep(s.handover/12)):a;
}
function drawDisposalLoad(e,r,t){
 const s=p.mission?.disposal;if(!s||s.phase!=='carrier')return;
 const {basis,rack}=disposalAnchor(e);
 if(step().variant!==1)r.mesh('courier-rack',Landmarks.courierRack,rack,1,basis);
 if(s.owner!==e.disposalRole)return;
 const at=disposalLoadPoint(),variant=step().variant;
 if(variant===1){
  for(const side of [-1,1]){
   const offset=V.mul(basis[2],side*2.1);
   r.mesh('courier-rack',Landmarks.courierRack,V.add(rack,offset),1,basis);
   r.mesh('disposal-load-1',()=>disposalMesh(1),V.add(at,offset),3,basis);
  }
 }else if(step().criticalId){const id=step().criticalId;r.mesh('critical-case-'+id,()=>Landmarks.criticalCase(id),at,3,basis)}
 else r.mesh('disposal-load-'+variant,()=>disposalMesh(variant),at,3,basis);
 if(s.handover>0&&s.owner==='carrier'){
  const runner=disposalShip('runner');if(!runner)return;
  const receiver=disposalAnchor(runner).at;r.beam(receiver,at,'#89dec8',.44);
  for(let i=0;i<5;i++)r.glow(V.mix(at,receiver,(t*.8+i/5)%1),'#adffe7',1);
 }
}
function disposalMesh(variant){return variant===2?Landmarks.dispatchDrum():Landmarks.disposalCrate(variant)}
function updateDisposal(dt){
 const st=step();if(st?.kind!=='boardDisposal'||p.system!==p.mission.system||mode!=='flight'||p.port||warp||transit)return;
 const s=p.mission.disposal;if(!s)return;
 if(s.phase==='outbound'&&dist(flight.pos,s.sites[0])<1900){
  s.phase='hold';spawnDisposalPickets(st,s);focusContractTarget(disposalShip('picket0'));disposalCall('hold');save();return;
 }
 if(s.phase==='hold'){
  if(dist(flight.pos,s.sites[0])>4400){
   const fix=world.find(e=>e.disposalFix&&!e.dead);if(fix)objectiveId=fix.id;return;
  }
  s.trace=Math.min(64,s.trace+dt);
  if(s.trace>=32&&!s.relief&&!disposalShip('picket0')&&!disposalShip('picket1')){s.relief=true;spawnDisposalPickets(st,s)}
  if(s.trace>=64){
   const fix=world.find(e=>e.disposalFix&&!e.dead);if(fix)fix.dead=true;
   s.phase='intercept';focusContractTarget(disposalFix(s,1));disposalCall('fix');save();
  }
 }else if(s.phase==='intercept'&&dist(flight.pos,s.sites[1])<2100){
  const fix=world.find(e=>e.disposalFix&&!e.dead);if(fix)fix.dead=true;
  s.phase='carrier';spawnDisposalFleet(st,s);focusContractTarget(disposalShip(s.owner));save();
 }else if(s.phase==='cargo'){
  for(const e of disposalLoose()){
   const decay=Math.exp(-.15*dt);e.pos=V.add(e.pos,V.mul(e.vel,(1-decay)/.15));e.vel=V.mul(e.vel,decay);e.roll+=.21*dt;e.yaw+=.09*dt;
  }
 }
}
function moveDisposalShip(e,dt){
 const s=p.mission?.disposal;
 if(s?.phase!=='carrier'||!['runner','carrier'].includes(e.disposalRole))return false;
 const runner=disposalShip('runner'),carrier=disposalShip('carrier');
 if(e===runner&&carrier&&s.owner==='carrier'){
  const point=V.add(carrier.pos,[48,6,0]),gap=dist(point,e.pos);
  if(gap>3)steerPatrol(e,point,120,dt);
  else{
   e.vel=[0,0,0];if(!s.handover)disposalCall('transfer');s.handover=Math.min(12,s.handover+dt);
   if(s.handover===12){s.owner='runner';focusContractTarget(e);disposalCall('moved');save()}
  }
 }else if(e===carrier&&runner&&s.owner==='carrier')e.vel=[0,0,0];
 else{
  e.orbit=(e.orbit??e.t0)+dt*.029;const a=e.orbit,at=s.sites[1];steerPatrol(e,V.add(at,[Math.cos(a)*900,Math.sin(a*.6)*110,Math.sin(a)*900]),e===runner?100:56,dt);
 }
 defendNpcRetreat(e,dt);return true;
}
function dropDisposalLoad(st,s,e){
 const a=disposalAnchor(e),axis=a.basis[0],at=s.dropAt||a.at;
 s.phase='cargo';s.cases=[];
 const goods=st.variant===1?['Counterfeit antiserum','Pharmaceuticals']:[disposalItem(st)];
 const flip=hash(st.seed+'/seal')%2;if(st.variant===1&&flip)goods.reverse();
 for(const [i,name] of goods.entries()){
  const side=i===0?1:-1,medical=st.variant===1,seal='RX-'+(1701+hash(st.seed)%6700+(i^flip));
  const c={name,seal,criticalId:st.criticalId,medical,protected:name==='Pharmaceuticals',variant:st.variant,health:st.criticalId?250:32,pos:medical?V.add(at,V.mul(a.basis[2],side*2.1)):at.slice(),vel:V.add(V.mul(e.vel,.25),V.add(V.mul(axis,6),V.mul(a.basis[2],medical?side*10:0))),yaw:e.yaw,pitch:e.pitch,roll:e.roll};
  s.cases.push(c);spawnDisposalCase(c,i);
 }
 focusContractTarget(disposalLoose()[0]);disposalCall(st.variant===1?'medicine':'dropped');save();
}
function disposalLoss(e){
 const role=e.disposalRole;if(!role||step()?.kind!=='boardDisposal')return false;
 const st=step(),s=p.mission.disposal;s.ships[role]={down:true};
 if(s.phase==='carrier'&&role===s.owner){
  if(role==='carrier'&&s.handover){
   const runner=disposalShip('runner');if(runner)s.dropAt=V.mix(disposalAnchor(e).at,disposalAnchor(runner).at,smoothStep(s.handover/12));
  }
  dropDisposalLoad(st,s,e);return true;
 }
 if(role==='runner'&&s.phase==='carrier'&&s.handover){
  const carrier=disposalShip('carrier');
  s.dropAt=V.mix(disposalAnchor(carrier).at,disposalAnchor(e).at,smoothStep(s.handover/12));
  dropDisposalLoad(st,s,e);return true;
 }
 if(e.id===objectiveId||e.id===focusId){
  const next=disposalShip(s.owner)||world.find(q=>!q.dead&&q.disposalFix)||disposalLoose()[0];if(next)objectiveId=focusId=next.id;
 }
 save();return true;
}
function scanDisposalCase(e){
 if(e?.disposalCase===undefined)return false;
 if(dist(flight.pos,e.pos)>700+e.r){notify('Scan range · 700 m');return true}
 const c=p.mission.disposal.cases[e.disposalCase];c.read=true;e.name=c.name;
 sound('scan');observeContact(e,'Seal inspection');notify(c.medical?c.seal+' · '+(c.protected?'Clinic seal verified · recover medicine':'Counterfeit serial · destruction authorized'):e.name+' · destruction authorized');save();return true;
}
function disposalCaseResolved(e){
 const s=p.mission.disposal,c=s.cases[e.disposalCase];c.done=e.dead=true;
 const next=disposalLoose()[0];if(next){focusContractTarget(next);save();return}
 const survivors=world.filter(q=>q.disposalRole&&!q.dead);
 for(const q of survivors){q.mission=false;q.retaliating=true;delete q.disposalRole}
 progressStage();if(survivors.length)focusId=nearest(survivors).id;if(!p.mission?.terminalClosing)disposalCall('paid');
}
function damageDisposalCase(e,damage,player){
 if(e.dead||step()?.kind!=='boardDisposal')return;
 const c=p.mission.disposal.cases[e.disposalCase];if(c.protected&&!player)return;
 e.health-=damage;if(e.health>0)return;
 burst(e.pos,'#ffd1a0',16,30);soundAt('explosion',e.pos,{size:18});
 if(c.protected){e.dead=true;failContract('The clinic’s genuine medicine was destroyed.');return}
 if(c.criticalId&&p.mission.def?.terminal&&!player){e.dead=true;failContract('The marked freight was destroyed by another ship.');return}
 observeContact(e,'Freight destruction');disposalCaseResolved(e);
}
function tractorDisposalCase(e){
 const c=p.mission.disposal.cases[e.disposalCase];
 if(c.medical&&!c.read){notify('Read the carton seal with the cargo scanner first');return}
 if(!c.protected){notify('Destruction order · fire on the marked freight');return}
 if(load()>=holdSize()){notify('Clinic medicine requires one free cargo unit');return}
 observeContact(e,'Tractor recovery');tractorEffect(e);sound('tractor');p.cargo.Pharmaceuticals=(p.cargo.Pharmaceuticals||0)+1;disposalCaseResolved(e);
}
function disposalOrders(){
 const st=step(),s=p.mission.disposal;if(!s)return [st.text,'Cross into the relay system.'];
 if(s.phase==='outbound')return [st.text,'Controls → Nav → Plot disposal course'];
 if(s.phase==='hold')return ['Cover the drive sweep · '+Math.floor(100*s.trace/64)+'%',dist(flight.pos,s.sites[0])>4400?'Signal lost · return within 4.4 km of the relay':'Keep the lookouts busy near the relay.'];
 if(s.phase==='intercept')return ['Intercept '+st.pilot+' at the wake intersection.','Controls → Nav → Plot disposal course'];
 if(s.phase==='carrier')return ['Stop '+disposalShip(s.owner)?.name+'.',s.handover&&s.owner==='carrier'?'Tractor transfer · '+Math.floor(100*s.handover/12)+'%':disposalItem(st)+' aboard'];
 return [st.variant===1?'Destroy the counterfeit and tractor the genuine medicine.':'Destroy the ejected '+disposalItem(st).toLowerCase()+'.',st.variant===1?'Scan each carton within 700 m to read its seal.':'Dispatch has marked the loose freight for your guns.'];
}
