'use strict';

const warrantCases=[
 {site:'Toll cutter anchorage',source:'Last toll witness',action:'hail',record:'toll-house deposition',lead:'The toll cutter boarded a night ferry and took its pay chest. Its surviving purser has the cutter’s drive serial.',instruction:'Hail the purser’s launch for the drive serial.',escape:48},
 {site:'Service flight holding area',source:'Stripped repair tender',action:'scan',record:'engine test sheet',lead:'The repair tender lost its pilot and three rebuilt engines. Its engineer kept the drive test sheets for every customer.',instruction:'Scan the tender’s service register.',escape:0},
 {site:'Old packet exchange',source:'Packet relay archive',action:'relay',record:'intercepted switch order',lead:'Someone countermanded a convoy recall and sent the freighters into an occupied lane. Bring back the dispatch drum that sent the order.',instruction:'Read the last transmission at the packet relay.',escape:58}
];
const warrantTalk={
 witness:['Merrit Fenn','I was counting the night fares. He put his cutter beside us and let my passengers walk. The drive number is on my toll slip. Take it.'],
 service:['Lane control','The tender has transmitted its last engine test. Compare the serial in that register with the drives in the holding flight.'],
 relay:['Lane control','That recall went out on a stolen call sign. I have the transmitter serial. Bring back the dispatch drum so the crews can hear who sent it.'],
 marked:['Lane control','The drive matches. Your warrant is clear. I have marked the command ship.'],
 running:['Lane control','The commander is making for the pickup beacon. Watch the range to extraction.'],
 drum:['Lane control','The recorder is out. Bring it aboard before the other ships can take it.'],
 tow:['Lane control','An escort has a tractor on the recorder. Get close and pull it free, or stop the ship towing it.'],
 clear:['Lane control','Command ship confirmed. The surviving escorts are breaking away. Dispatch has sent your payment.']
};
function warrantCall(key){const [speaker,line]=warrantTalk[key];say(line,speaker,2)}
function warrantSteps(variant,origin,issuer,dest,seed){
 const detail=warrantCases[variant],id=hash(seed),name=['Iven','Lysa','Marit','Beren','Sula','Teo','Vika','Pavel'][id%8]+' '+['Kest','Aldren','Dorr','Neris','Fenner','Tyce','Rhys','Malven'][(id>>>6)%8];
 const steps=[{kind:'boardWarrant',system:dest,origin,variant,seed,commander:name,serial:'DR-'+(19000+id%79000),text:'Trace '+name+' in '+DisplayNames.text(dest)+'. '+detail.instruction,allowance:[3400,3900,4900][variant]}];
 if(variant===2)steps.push({kind:'dock',system:origin,targetName:issuer,warrantReceipt:true,text:'Deliver the original dispatch drum to '+issuer+'.'});
 return steps;
}
function warrantState(st){
 const m=p.mission;if(m.warrant)return m.warrant;
 const origin=world.find(e=>e.destination===st.origin&&['gate','hole'].includes(e.kind))||world.find(hasFixedBerth);
 const sites=contractFlightSites(origin.name,st.seed,2);
 // Pick a clear straight pickup corridor. A fleeing ship flies this very segment.
 const start=sites[1],solids=world.filter(e=>['station','planet','rock','lane','gate','installation'].includes(e.kind));
 let best,clearance=-Infinity;
 for(let i=0;i<24;i++){
  const axis=V.basis((hash(st.seed)%360)*Math.PI/180+i*Math.PI/12,.18*Math.sin(i))[2];
  const end=V.add(start,V.mul(axis,[8300,9800,10900][st.variant]));
  const gap=Math.min(...solids.map(e=>segmentGap(start,end,e.pos)-(hasFixedBerth(e)?berthBodyRadius(e):Math.max(e.r,e.scale*2))));
  if(gap>clearance){best=end;clearance=gap}if(gap>1000)break;
 }
 return m.warrant={phase:'lead',sites,exit:best,marked:hash(st.seed+'/flag')%3,scans:[],ships:{},engaged:0,holding:0};
}
function warrantInDanger(){return ['inspect','engage','escape','drum'].includes(p?.mission?.warrant?.phase)&&step()?.kind==='boardWarrant'}
function warrantActor(role){return world.find(e=>!e.dead&&e.warrantRole===role)}
function regionalCommandHull(variant){
 const fleet=localProfile.hostileModels.filter(i=>hullForModel(i));
 const rating=i=>{const h=hullForModel(i);return variant===1?h.speed+h.turn*10:variant===2?h.hull+h.shield+35*(h.turrets||0):h.hull+14*h.mounts};
 return fleet.sort((a,b)=>rating(b)-rating(a))[0];
}
function buildWarrant(st){
 const s=warrantState(st),detail=warrantCases[st.variant];
 if(s.phase==='lead'){
  if(detail.action==='relay')return add('beacon',detail.source,s.sites[0].slice(),{mission:true,warrantRole:'lead',scale:5,r:15});
  return add('traffic',detail.source,s.sites[0].slice(),{mission:true,warrantRole:'lead',freightTruce:true,faction:'Independent',model:st.variant?32:7,scale:4,r:12,health:s.leadHull??220,maxHealth:220});
 }
 if(s.phase==='travel')return add('waypoint',detail.site,s.sites[1].slice(),{mission:true,warrantRole:'sector',r:12});

 const wing=[];
 for(let i=0;i<3;i++){
  const state=s.ships[i];if(state?.down)continue;
  const name=s.phase!=='inspect'&&i===s.marked?st.commander:'Holding flight '+(i+1);
  const e=makeEnemy(V.add(s.sites[1],[(i-1)*440,i===1?70:-40,(i%2)*120]),true,i,{enemyName:name,model:state?.model??p.mission.def?.terminalFighter?.model??(i===s.marked?regionalCommandHull(st.variant):undefined)});
  Object.assign(e,{warrantRole:'wing',warrantSlot:i,passSlot:i,loadoutName:'Holding flight '+(i+1),freightTruce:s.phase==='inspect'},state);
  if(s.phase==='inspect'&&!state)e.yaw=Math.atan2(s.exit[0]-e.pos[0],s.exit[2]-e.pos[2]);
  if(s.phase==='escape'&&i===s.marked)e.fleeing=true;
  wing.push(e);
 }
 if(!s.noPickup){
  const tender=makeEnemy(s.exit.slice(),true,3,{enemyName:'Extraction beacon tender',model:32});
  Object.assign(tender,{warrantRole:'pickup',freightTruce:s.phase==='inspect'},s.pickup);
 }
 if(s.phase==='drum')return spawnWarrantDrum(s);
 return wing.find(e=>s.phase==='inspect'?!s.scans.includes(e.warrantSlot):e.warrantSlot===s.marked)||wing[0];
}
function rememberWarrant(){
 const m=p?.mission;if(!m||m.system!==p.system||!m.warrant&&!['assassinate','capture'].includes(step()?.kind))return;
 const s=m.warrant;
 for(const e of world){
  if(e.dead)continue;
  if(s&&e.warrantRole==='lead')s.leadHull=e.health;
  if(s&&e.warrantDrum){s.drumHull=e.health;s.drumAt=e.pos.slice();s.drumRoll=e.roll;s.drumYaw=e.yaw}
  if(s&&e.warrantRole==='pickup')s.pickup=combatShipSnapshot(e);
  if(s&&e.warrantRole==='wing')s.ships[e.warrantSlot]={...combatShipSnapshot(e),cruise:!!e.cruise,cruiseCharge:e.cruiseCharge||0,cargo:{...npcCargo(e)}};
  if(e.legacyWarrantSlot!==undefined)(m.warrantWing??={})[e.legacyWarrantSlot]=combatShipSnapshot(e);
 }
}
function readWarrantLead(e,action){
 if(e?.warrantRole!=='lead')return false;
 const st=step(),s=p.mission.warrant,detail=warrantCases[st.variant];
 if(action!==detail.action){notify(detail.instruction);return true}
 if(dist(flight.pos,e.pos)>700+e.r||warp||transit){notify('Approach within 700 m');return true}
 s.phase='travel';log(detail.record+' · '+st.commander+' · '+st.serial);
 e.mission=false;delete e.warrantRole;
 focusContractTarget(buildWarrant(st));warrantCall(['witness','service','relay'][st.variant]);save();return true;
}
function scanWarrantShip(e){
 if(e.warrantRole==='lead')return readWarrantLead(e,'scan');
 if(e.warrantRole!=='wing')return false;
 const st=step(),s=p.mission.warrant,serial=e.warrantSlot===s.marked?st.serial:'DR-'+(10000+hash(st.seed+'/'+e.warrantSlot)%8000);
 e.scanReport.driveSerial=serial;
 if(s.phase!=='inspect')return false;
 if(!s.scans.includes(e.warrantSlot))s.scans.push(e.warrantSlot);
 if(e.warrantSlot!==s.marked){
  notify(e.name+' · drive '+serial+' cleared');const next=world.find(q=>q.warrantRole==='wing'&&!q.dead&&!s.scans.includes(q.warrantSlot));if(next)objectiveId=next.id;
 }else{
  s.phase='engage';for(const q of world)if(q.warrantRole==='wing'||q.warrantRole==='pickup')q.freightTruce=false;
  e.name=st.commander;focusContractTarget(e);warrantCall('marked');log(st.commander+' identified · '+serial);
 }
 save();return true;
}
function updateWarrant(dt){
 const st=step();if(st?.kind!=='boardWarrant'||p.mission.system!==p.system||mode!=='flight'||p.port||warp||transit)return;
 const s=p.mission.warrant;if(!s)return;
 if(s.phase==='travel'&&dist(flight.pos,s.sites[1])<=2150){
  const fix=warrantActor('sector');if(fix)fix.dead=true;
  s.phase='inspect';focusContractTarget(buildWarrant(st));save();
 }else if(s.phase==='inspect'){s.holding+=dt}
 else if(s.phase==='engage'){
  s.engaged+=dt;const e=world.find(q=>!q.dead&&q.warrantRole==='wing'&&q.warrantSlot===s.marked);
  if(e&&!s.noPickup&&(s.engaged>=warrantCases[st.variant].escape||e.health<e.maxHealth*.45)){
   s.phase='escape';e.fleeing=true;warrantCall('running');save();
  }
 }
}
function moveWarrantShip(e,dt){
 const s=p.mission?.warrant;if(!s)return false;
 if(e.warrantRole==='lead')return true;
 if(e.warrantRole==='pickup'){
  if(s.phase!=='inspect')defendNpcRetreat(e,dt);return true;
 }
 if(e.warrantRole==='wing'&&s.phase==='inspect'){
  const i=e.warrantSlot,a=s.holding*.052+i*2*Math.PI/3,at=s.sites[1];
  steerPatrol(e,V.add(at,[310*Math.cos(a),55*Math.sin(a*.8),310*Math.sin(a)]),34,dt);return true;
 }
 if(e.warrantRole==='wing'&&s.phase==='drum'&&e.warrantSlot===s.haulSlot)return towWarrantDrum(e,s,dt);
 if(e.warrantRole!=='wing'||s.phase!=='escape'||e.warrantSlot!==s.marked)return false;
 updateNpcCountermeasures(e,dt);e.cruiseDisabled=Math.max(0,(e.cruiseDisabled||0)-dt);
 // The entry-level warrants are offered straight after the depot fight,
 // when a pilot can still have only the starter gun and an empty launcher.
 const chargeTime=p.mission.def.difficultyLevel<=2?14:6;
 if(!e.cruiseDisabled){e.cruiseCharge=e.cruise?0:(e.cruiseCharge||0)+dt;if(e.cruiseCharge>=chargeTime){e.cruise=true;e.cruiseCharge=0}}
 const pickup=warrantActor('pickup');if(!pickup)return false;
 const gap=dist(e.pos,pickup.pos);
 if(gap<95){leaveWithPickup(e,pickup,'The command ship reached its extraction pickup.');return true}
 const away=V.unit(V.sub(pickup.pos,e.pos)),detour=civilianTrafficCourse(e,away,e.cruise?340:78,gap);
 if(detour){e.cruise=false;e.cruiseCharge=0}
 const aim=detour?V.add(e.pos,V.mul(detour,650)):pickup.pos;
 steerPatrol(e,aim,e.cruise?340:78,dt);defendNpcRetreat(e,dt);
 return true;
}
function breakWarrantClearance(e){
 if(!(e.warrantRole==='wing'||e.warrantRole==='pickup')||p.mission?.warrant?.phase!=='inspect')return;
 recordAggression(e);
 for(const q of world)if(q.warrantRole==='wing'||q.warrantRole==='pickup'){
  q.mission=false;q.freightTruce=false;q.retaliating=true;delete q.warrantRole;delete q.warrantSlot;
 }
 failContract('The command flight was fired on before its registration was confirmed.');
}
function leaveWithPickup(ship,pickup,reason){
 for(const q of [ship,pickup]){effect3D('jump',q.pos,q===pickup?65:30);q.dead=true}
 soundAt('jump',pickup.pos);releaseWarrantWing();failContract(reason);
}
function releaseWarrantWing(){
 for(const q of world)if((q.warrantRole==='wing'||q.warrantRole==='pickup')&&!q.dead){delete q.warrantRole;delete q.warrantSlot;q.mission=false;q.fleeing=true;q.cruiseCharge=0;}
}
function warrantLoss(e,playerCredit){
 const m=p.mission,s=m?.warrant,st=step();if(!s||st?.kind!=='boardWarrant')return false;
 if(e.warrantRole==='lead'){failContract('The witness and the only drive record were lost.');return true}
 if(e.warrantRole==='pickup'){
  s.noPickup=true;delete s.pickup;
  if(s.phase==='escape'){
   s.phase='engage';const lead=world.find(q=>q.warrantRole==='wing'&&q.warrantSlot===s.marked&&!q.dead);
   if(lead){lead.fleeing=false;lead.cruise=false;lead.cruiseCharge=0;focusContractTarget(lead)}
  }
  notify('Pickup lost · command flight stranded');save();return true;
 }
 if(e.warrantRole!=='wing')return false;
 s.ships[e.warrantSlot]={down:true,scanReport:e.scanReport};
 if(s.phase==='inspect'&&(playerCredit||e.warrantSlot===s.marked)){failContract('The command flight was fired on before its registration was confirmed.');return true}
 if(e.warrantSlot!==s.marked){
  if(e.warrantSlot===s.haulSlot){s.haulSlot=null;s.tow=0;notify('Enemy tractor released')}
  save();return true;
 }
 if(st.variant===2){
  s.phase='drum';s.drumAt=e.pos.slice();
  const survivor=world.filter(q=>!q.dead&&q.warrantRole==='wing').sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0];
  s.haulSlot=survivor?.warrantSlot??null;s.tow=0;
  focusContractTarget(spawnWarrantDrum(s));warrantCall('drum');log('Recall dispatch drum ejected · recover the original');save();
 }else{releaseWarrantWing();progressStage();if(!p.mission?.terminalClosing)warrantCall('clear')}
 return true;
}
function spawnWarrantDrum(s){
 return add('salvage','Recall dispatch drum',s.drumAt.slice(),{warrantDrum:true,mission:true,variant:2,r:4,scale:2.7,health:s.drumHull??46,roll:s.drumRoll??.32,yaw:s.drumYaw??.25});
}
function towWarrantDrum(hauler,s,dt){
 const drum=world.find(q=>q.warrantDrum&&!q.dead);if(!drum)return false;
 const gap=dist(hauler.pos,drum.pos);
 if(!s.tow&&gap>135){steerPatrol(hauler,drum.pos,85,dt);return true}
 if(!s.tow)warrantCall('tow');
 s.tow=Math.min(7,s.tow+dt);
 const pickup=warrantActor('pickup');
 if(s.tow===7&&pickup){
  if(dist(hauler.pos,pickup.pos)<95){leaveWithPickup(hauler,pickup,'The beacon tender received the stolen dispatch drum.');return true}
  steerPatrol(hauler,pickup.pos,150,dt);
 }else{hauler.vel=[0,0,0]}
 const anchor=mountToWorld([0,-1.6,-7],hauler.pos,V.basis(hauler.yaw,hauler.pitch,hauler.roll),hauler.scale);
 const carried=s.tow===7?V.add(drum.pos,V.mul(hauler.vel,dt)):drum.pos;
 drum.pos=V.mix(carried,anchor,1-Math.exp(-dt*(.35+.09*s.tow)));drum.yaw+=normAngle(hauler.yaw-drum.yaw)*(1-Math.exp(-dt*1.2));drum.roll+=dt*(.4-.04*s.tow);
 defendNpcRetreat(hauler,dt);return true;
}
function drawWarrantTow(r,drum,t){
 const s=p.mission?.warrant;if(!s?.tow)return;
 const hauler=world.find(e=>!e.dead&&e.warrantSlot===s.haulSlot);if(!hauler)return;
 const emitter=mountToWorld([0,-.35,-1],hauler.pos,V.basis(hauler.yaw,hauler.pitch,hauler.roll),hauler.scale);
 r.beam(emitter,drum.pos,'#80dbc6',.45);
 for(let i=0;i<5;i++)r.glow(V.mix(drum.pos,emitter,(t*.7+i/5)%1),'#a8ffe6',1.15);
}
function recoverWarrantDrum(e){
 if(e.dead||!e.warrantDrum||step()?.kind!=='boardWarrant'||p.mission.warrant.phase!=='drum')return;
 if(load()>=holdSize()){notify('Dispatch drum requires one free cargo unit');return}
 observeContact(e,'Tractor recovery');tractorEffect(e);e.dead=true;sound('tractor');p.mission.warrant.aboard=true;releaseWarrantWing();progressStage();
}
function damageWarrantDrum(e,damage){
 if(e.dead||p.mission?.warrant?.phase!=='drum')return;
 e.health-=damage;if(e.health<=0){e.dead=true;burst(e.pos,'#ffb26a',18,32);failContract('The original dispatch drum was destroyed.')}
}
function warrantGuide(){
 const st=step();
 if(st?.kind!=='boardWarrant'&&!st?.warrantReceipt)return;
 const m=p.mission,s=m.warrant,goal=obj(),local=p.system===m.system,phase=s?.phase||'outbound';
 if(p.port||!goal||goal.dead||mode!=='flight'||transit||warp||flight.sequence||flight.dockingWait||
    flight.gateQueued||flight.berthQueued||heldDockOrder())return;
 // Joining a witness is a valid approach. Once alongside, show the hail
 // or scanner instead of asking the pilot to hold formation indefinitely.
 if(flight.autoMode==='formation'&&!(local&&['lead','inspect'].includes(phase)&&inInspectionRange(goal)))return;
 const distance=dist(flight.pos,goal.pos),range=displayDistance(distance);
 const tracking=flight.auto===goal.id||flight.localCourse?.destination===goal.id;
 const offer=(key,label,hint)=>({hint,control:key?{key,label,action:'warranthelm:'+m.step+'/'+phase+'/'+key+'/'+goal.id}:null});
 const select=label=>offer('KeyN','Select '+label,'Objective (N) · '+DisplayNames.text(goal.name));
 if(!local||st.warrantReceipt){
  const name=DisplayNames.text(local?st.targetName:goal.destination||m.system);
  if(tracking&&(flight.autoMode==='dock'||distance>3200))return offer(null,null,(local?'Approaching ':'Crossing to ')+name+' · '+range);
  if(contractCourseTarget()===goal&&distance>3200)return offer('course','Plot warrant course','Best path · '+name);
  if(target()!==goal)return select(local?'port':'crossing');
  return offer('F3',local?'Dock for delivery':'Take crossing','Dock (F3) · '+name);
 }
 if(!s)return;
 if(phase==='travel'||phase==='lead'&&!inInspectionRange(goal)){
  if(tracking)return offer(null,null,'Approaching '+DisplayNames.text(goal.name)+' · '+range);
  if(contractCourseTarget()===goal&&distance>3200)return offer('course','Plot warrant course',DisplayNames.text(goal.name)+' · '+range);
  if(target()!==goal)return select(phase==='lead'?'source':'sector');
  return offer('F2','Approach '+(phase==='lead'?'source':'sector'),'Go To (F2) · '+range);
 }
 if(phase==='lead'){
  if(target()!==goal)return select('source');
  const action=warrantCases[st.variant].action;
  if(action==='hail')return offer('KeyP','Hail purser','Hail (P) · '+range);
  return offer('KeyO',action==='relay'?'Read relay':'Scan register','Scan (O) · '+range);
 }
 if(phase==='inspect'){
  if(target()!==goal)return select('next ship');
  const status=s.scans.length+' cleared · Hold fire';
  if(inInspectionRange(goal)&&canScanShip(goal))return offer('KeyO','Scan drive',status+' · Scan (O)');
  return offer(tracking?null:'F2','Approach ship',status+' · Approach within 700 m');
 }
 if(phase==='drum'){
  if(target()!==goal)return select('drum');
  if(load()>=holdSize())return offer(null,null,'Free one cargo unit for the original drum.');
  if(inTractorRange(goal))return offer('KeyB','Tractor drum','Tractor selected (Shift+B) · '+range);
  return offer(tracking?null:'F2','Approach drum','Go To (F2) · '+range);
 }
 if((phase==='engage'||phase==='escape')&&target()!==goal&&goal.warrantSlot===s.marked)return select(st.commander);
}
function warrantOrders(){
 const st=step(),s=p.mission.warrant,c=warrantCases[st.variant];
 if(!s)return [st.text,'Cross into the search system.'];
 if(s.phase==='lead')return [c.instruction,c.source+' · '+displayDistance(dist(flight.pos,s.sites[0]))];
 if(s.phase==='travel')return ['Intercept the holding flight at '+c.site+'.','Drive '+st.serial+' · Controls → Nav → Plot warrant course'];
 if(s.phase==='inspect')return ['Find drive '+st.serial+' in the holding flight.',s.scans.length+' cleared · scan within 700 m · hold fire'];
 if(s.phase==='drum'&&s.tow)return ['Recover the drum from the enemy tractor.','Close within tractor range or break the tow by disabling the hauler.'];
 if(s.phase==='drum')return ['Tractor the recall dispatch drum.','Reserve one cargo unit and return the drum to the issuing port.'];
 const launcher=U.secondaries[p.secondary],armed=p.missiles>0&&launcher?.kind==='disruptor';
 if(s.phase==='escape'){
  const e=world.find(q=>!q.dead&&q.warrantSlot===s.marked);
  const left=e?displayDistance(dist(e.pos,warrantActor('pickup')?.pos||s.exit))+' to pickup · ':'';
  const tactic=e?.cruiseDisabled>0?'Drive down '+Math.ceil(e.cruiseDisabled)+' s · fire guns':
   armed?'Aim at runner · disrupt cruise (Q)':'Chase the runner or disable the tender';
  return ['Intercept '+st.commander+' before pickup.',left+tactic];
 }
 if(armed&&!s.noPickup)return ['Engage '+st.commander+'.','Use guns · save '+launcher.name+' for the getaway.'];
 return ['Engage '+st.commander+'.',s.noPickup?'Extraction tender lost · command ship stranded':'Drive '+st.serial+' confirmed · escorts are secondary'];
}

function warrantReceiptReady(){
 return !!p.mission?.warrant?.aboard&&step()?.warrantReceipt&&p.system===step().system&&p.port===step().targetName;
}
function warrantDossier(){
 const st=p.mission?.def?.steps[0];if(st?.kind!=='boardWarrant')return '';
 const s=p.mission.warrant,c=warrantCases[st.variant],lines=[['Commander',st.commander],['Search system',DisplayNames.text(st.system)],['Evidence source',c.source]];
 if(s&&s.phase!=='lead'){
  lines.push(['Drive on file',st.serial]);
  for(const slot of s.scans){const r=s.ships[slot]?.scanReport;if(r)lines.push(['Holding flight '+(slot+1),r.driveSerial+(slot===s.marked?' · matched':' · cleared')]);}
 }
 if(s?.aboard)lines.push(['Evidence locker','Recall dispatch drum · original seal intact']);
 return '<section class="courier-waybill"><span class="eyebrow">Warrant file</span><h3>'+esc(p.mission.def.title)+'</h3><dl>'+
  lines.map(([label,value])=>'<dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd>').join('')+'</dl><p>'+esc(c.lead)+'</p></section>';
}
function fileWarrantDrum(){
 if(mode!=='station'||!warrantReceiptReady())return;
 log('Dispatch drum filed · '+p.mission.def.steps[0].commander+' · '+p.port);progressStage();
}
