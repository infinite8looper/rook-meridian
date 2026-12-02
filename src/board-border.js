'use strict';

const borderBriefs=[
 'Someone has been drawing H-Fuel on a cancelled depot permit. Legitimate suppliers use the same tanks. Read the cancellation at the border post, identify the carrier and bring back one sealed sample.',
 'Two repeaters claim the same customs channel. A licensed technician crossed the border with the service receiver. Find that ship, get its paired transmitter code and shut down the pirate repeater. The other unit carries distress calls.',
 'A bonded courier is selling the approach schedules of ore convoys. Read the watch bulletin, find the matching shipment and follow it to the buyer. Dispatch needs both ends of their transmission on record.'
];
const borderTalk={
 post:['Lane control','Your watch bulletin is on the outer post. Read it before you stop a ship. Some of these crews make this crossing every day.'],
 queue:['Lane control','Three ships are on the approach. Read their cargo and permit numbers. I can only hold a ship that matches our record.'],
 clear:['Denny Hollis','You can call the depot. My number is on the original, and so is the night clerk’s. I would like to get my crew home.'],
 seized:['Denny Hollis','My brother sold me the tanks. I never asked who gave him the permit. I have cut the clamps on the aft sample. You can have it.'],
 tech:['Voss','I serviced the distress repeater. My receiver knows the serial that signed those false clearances. I am sending it to your scanner.'],
 relay:['Lane control','That is the transmitter we heard. You are clear to take it offline. Keep the distress channel open.'],
 trail:['Lane control','That is our courier. Stay far enough back to look like through traffic. We need to hear who buys the schedules.'],
 pair:['Lane control','Two sets are transmitting. Hold your distance until we have both ends of the call.'],
 copy:['Lane control','Both callers are on record. Get a close scan of the receiving ship before it leaves with the invoice.'],
 report:['Voss','Bring the record back to the desk that issued your clearance. I will put the receiving time against your name.']
};
function borderCall(key){const [speaker,line]=borderTalk[key];say(line,speaker,2)}
function borderSteps(variant,origin,issuer,system,seed){
 const n=hash(seed),permit='FC-'+(10000+n%80000),goods=['H-Fuel','Optronics','Optical Chips'];
 return [{kind:'boardBorder',origin,issuer,system,seed,permit,goods:goods[variant],variant,allowance:[2600,3500,4200][variant],text:'Read the watch bulletin at the outer post in '+DisplayNames.text(system)+'.',radio:'Lane control — '+borderTalk.post[1]},
  {kind:'dock',borderReceipt:true,system:origin,targetName:issuer,text:'File the border inspection at '+issuer+'.'}];
}
function borderJob(){const st=p?.mission?.def?.steps?.[0];return st?.kind==='boardBorder'?st:null}
function borderActive(){return step()?.kind==='boardBorder'&&p.mission?.system===p.system&&!!p.mission.border&&!['post','approach'].includes(p.mission.border.phase)}
function borderState(st){
 if(p.mission.border)return p.mission.border;
 const gate=world.find(e=>e.destination===st.origin&&['hole','gate'].includes(e.kind))||world.find(hasFixedBerth);
 const sites=contractFlightSites(gate.name,st.seed,3),axis=V.unit(V.sub(sites[1],sites[0]));
 return p.mission.border={phase:'post',sites,axis,side:V.unit(V.cross([0,1,0],axis)),ships:{},inspected:{},flag:hash(st.seed+'/vessel')%3,rogue:hash(st.seed+'/relay')%2,channel:'TX-'+(1400+hash(st.seed+'/oscillator')%7400),age:0,noise:0,signal:0};
}
function borderActor(role){return world.find(e=>!e.dead&&e.borderRole===role)}
function borderSuspect(s){return borderActor('traffic'+s.flag)}
function borderVessel(role,slot,at,name,model,hostile=false){
 const s=p.mission.border,old=s.ships[role];if(old?.down||old?.departed)return;
 const prior=borderActor(role);if(prior)return prior;
 const e=makeEnemy(at.slice(),true,slot,{enemyName:name,model:old?.model??model});
 if(!hostile)Object.assign(e,{kind:'traffic',freightTruce:true,faction:'Independent'});
 Object.assign(e,{borderRole:role,passSlot:slot},old);return e;
}
function borderConvoy(st,s){
 for(let i=0;i<2;i++)if(!world.some(e=>e.borderPylon===i&&!e.dead)){
  const pos=V.add(s.sites[1],V.mul(s.side,i?190:-190));
  add('beacon','Customs mast '+(i?'B':'A'),pos,{mission:true,borderPylon:i,r:14,scale:5.2,yaw:Math.atan2(s.axis[0],s.axis[2])});
 }
 for(let i=0;i<3;i++){
  const start=V.add(s.sites[1],V.add(V.mul(s.axis,-1050-1080*i),V.mul(s.side,(i-1)*65)));
  const e=borderVessel('traffic'+i,i,start,['Hatch Seven','Silvertail','Wick Ferry'][i],[32,7,18][i]);
  if(!e)continue;
  e.borderSlot=i;e.permit=i!==(s.flag+1)%3?st.permit:'FC-'+(1000+hash(st.seed+'/permit/'+i)%8000);
  const good=i===(s.flag+2)%3?'Superconductors':st.goods;
  if(!s.ships[e.borderRole]){e.cargo={[good]:4+i};e.yaw=Math.atan2(s.axis[0],s.axis[2]);e.pitch=Math.asin(s.axis[1])}
 }
}
function borderRepeaters(s){
 const nodes=[];
 for(let i=0;i<2;i++){
  if(s.relayDown?.[i])continue;
  const node=world.find(q=>q.borderRelay===i&&!q.dead)||add('beacon','Repeater '+(i?'East':'West'),V.add(s.sites[2],[(i-.5)*1050,80*i,110*i]),{mission:true,borderRelay:i,scale:5.5,r:14,health:s.relayHull?.[i]??70,roll:.24*(i?1:-1),yaw:s.age*.12+i});
  if(s.relayReads?.[i])node.serial=s.relayReads[i];nodes[i]=node;
 }
 for(let i=0;i<2;i++)borderVessel('jammer'+i,i,V.add(s.sites[2],[320*(i?1:-1),80*i,-380]),['Frequency guard','Repeater escort'][i],undefined,true);
 return nodes;
}
function borderSample(s){
 const c=s.sample;return add('salvage','Bonded fuel assay · '+borderJob().permit,c.pos.slice(),{mission:true,borderSample:true,variant:0,scale:2.4,r:4,health:c.health,vel:c.vel.slice(),roll:c.roll,yaw:c.yaw,pitch:c.pitch});
}
function borderPost(s){
 return world.find(e=>e.borderPost&&!e.dead)||add('beacon','Outer customs post',s.sites[0].slice(),{mission:true,borderPost:true,scale:6,r:14});
}
function buildBorder(st){
 const s=borderState(st),post=borderPost(s);
 if(s.phase==='post')return post;
 if(s.phase==='approach')return add('waypoint','Outbound inspection line',s.sites[1].slice(),{mission:true,borderFix:true,r:10});
 borderConvoy(st,s);
 if(s.phase==='inspect')return [0,1,2].map(i=>borderActor('traffic'+i)).find(e=>e&&!s.inspected[e.borderSlot])||borderSuspect(s);
 if(s.phase==='sample')return borderSample(s);
 if(s.phase==='relayLeg')return add('waypoint','Overlapping relay signals',s.sites[2].slice(),{mission:true,borderFix:true,r:10});
 if(s.phase==='relays'){const nodes=borderRepeaters(s);return nodes[s.authorized?s.rogue:s.readRelay!=null?1-s.readRelay:0]}
 if(['shadow','listen','copy'].includes(s.phase)){
  if(s.phase!=='shadow')borderVessel('buyer',3,V.add(s.sites[2],[160,55,75]),'Moth tender',32,s.phase==='copy');
  return s.phase==='copy'?borderActor('buyer'):borderSuspect(s);
 }
 return borderSuspect(s);
}
function rememberBorder(){
 const s=p.mission?.border;if(!s||p.system!==borderJob()?.system)return;
 const runner=borderSuspect(s);
 if(runner&&['shadow','listen'].includes(s.phase))s.trailing=flight.auto===runner.id&&flight.autoMode==='trail';
 for(const e of world){
  if(e.dead)continue;
  if(e.borderRole)s.ships[e.borderRole]={...combatShipSnapshot(e),cargo:{...npcCargo(e)}};
  if(e.borderRelay!==undefined)(s.relayHull??={})[e.borderRelay]=e.health;
  if(e.borderSample)Object.assign(s.sample,{pos:e.pos.slice(),vel:e.vel.slice(),health:e.health,roll:e.roll,yaw:e.yaw,pitch:e.pitch});
 }
}
function borderInRange(e){return mode==='flight'&&!warp&&!transit&&dist(e.pos,flight.pos)<=700+e.r}
function scanBorderDevice(e){
 if(!isBorderHardware(e))return false;
 if(!borderInRange(e)){notify('Read transmitter within 700 m');return true}
 const s=p.mission.border,st=borderJob();sound('scan');
 if(e.borderPylon!==undefined){notify(e.name+' · outbound clearance lane');return true}
 if(e.borderPost&&s.phase!=='post'){notify('Watch bulletin · '+st.permit+' · '+st.goods);return true}
 if(s.phase==='report'){notify('Licensed distress repeater · channel open');return true}
 if(e.borderPost){
  s.phase='approach';log('Inspection record · '+st.permit+' · '+st.goods);focusContractTarget(buildBorder(st));borderCall('queue');
 }else{
  const rogue=e.borderRelay===s.rogue;s.readRelay=e.borderRelay;
  e.serial=rogue?s.channel:'TX-'+(900+e.borderRelay);
  (s.relayReads??={})[e.borderRelay]=e.serial;
  if(rogue){s.authorized=true;objectiveId=e.id;borderCall('relay')}
  else{objectiveId=world.find(q=>!q.dead&&q.borderRelay===s.rogue).id;notify('Licensed distress repeater · keep on air')}
  log(e.name+' · '+e.serial+(rogue?' · false clearance':' · licensed'));
 }
 save();return true;
}
function scanBorderShip(e){
 if(!e.borderRole)return false;
 const st=borderJob(),s=p.mission?.border;if(!st||!s)return false;
 if(e.borderRole==='buyer'&&s.phase==='copy'){e.scanReport.borderPermit='Receipt '+st.permit;s.receiver=e.name;finishBorder('Buyer invoice copied');return true}
 if(e.borderSlot===undefined)return false;
 e.scanReport.borderPermit=e.permit;
 if(!['inspect','challenge'].includes(s.phase))return false;
 const match=e.permit===st.permit&&npcCargo(e)[st.goods]>0;
 s.inspected[e.borderSlot]={name:e.name,permit:e.permit,hold:scanCargoText(e.scanReport)};
 if(match){
  focusContractTarget(e);s.phase=st.variant===2?'shadow':'challenge';
  if(st.variant===2){s.noise=0;borderCall('trail')}else notify('Permit and cargo match · hail '+e.name);
 }else{
  if(s.phase==='inspect'){const next=world.find(q=>!q.dead&&q.borderSlot!==undefined&&!s.inspected[q.borderSlot]);if(next)objectiveId=next.id}
  notify(e.name+' · '+e.permit+' · cleared');
 }
 save();return true;
}
function hailBorder(e){
 if(e?.borderSlot===undefined)return false;
 const st=borderJob(),s=p.mission?.border;if(!s)return false;
 if(!borderInRange(e)){notify('Hail within 700 m');return true}
 if(e.borderSlot!==s.flag){borderCall('clear');return true}
 if(s.phase==='report')return false;
 if(['shadow','listen'].includes(s.phase)){failContract('The courier recognized the patrol call and broke off its meeting.');return true}
 if(s.phase!=='challenge'){notify('Read and verify the cargo permit first');return true}
 if(st.variant===1){
  s.phase='relayLeg';focusContractTarget(add('waypoint','Overlapping relay signals',s.sites[2].slice(),{mission:true,borderFix:true,r:10}));borderCall('tech');
 }else{
  const b=V.basis(e.yaw,e.pitch,e.roll),side=b[0];fitCourierRack(e);
  s.phase='sample';s.sample={pos:e.cradle.slice(),vel:V.add(e.vel,V.mul(side,11)),health:40,roll:e.roll,yaw:e.yaw,pitch:e.pitch};
  e.cargo[st.goods]--;if(e.scanReport)e.scanReport.cargo={...e.cargo};
  focusContractTarget(borderSample(s));borderCall('seized');
 }
 save();return true;
}
function trailBorder(){
 const s=p.mission?.border,e=s&&borderSuspect(s);
 if(!e||!['shadow','listen'].includes(s.phase)||mode!=='flight'||warp||transit)return;
 if(flight.auto===e.id&&flight.autoMode==='trail'){manualFlight();return}
 maneuver('trail',e);notify('Trailing '+e.name+' · 900 m offset');
}
function resumeBorderTrail(){
 const s=p.mission?.border;
 if(!s?.trailing||!['shadow','listen'].includes(s.phase))return;
 const runner=borderSuspect(s);if(runner)maneuver('trail',runner);
}
function borderTrailPoint(e){return V.sub(e.pos,V.mul(V.basis(e.yaw,e.pitch,e.roll)[2],900))}
function moveBorderShip(e,dt){
 const st=borderJob(),s=p.mission?.border;if(!s||!st)return false;
 if(e.borderSlot!==undefined){
  const suspect=e.borderSlot===s.flag;
  if(suspect&&s.phase==='shadow'){
   const point=s.sites[2],delta=V.sub(point,e.pos),gap=V.len(delta),axis=V.unit(delta);
   const detour=npcSceneryDetour(e,null,axis,gap),traffic=civilianTrafficCourse(e,detour||axis,135,gap);
   steerPatrol(e,traffic||detour?V.add(e.pos,V.mul(traffic||detour,450)):point,traffic||detour?70:135,dt);
   e.thrust=.9;return true;
  }
  if(suspect&&['sample','listen','copy'].includes(s.phase)){e.vel=[0,0,0];e.thrust=.05;return true}
  const along=V.dot(V.sub(e.pos,s.sites[1]),s.axis);
  const cleared=s.inspected[e.borderSlot]&&!suspect||!['inspect','challenge'].includes(s.phase);
  if(along>4200){
   if(suspect&&!cleared){failContract('The marked freight passed the outer limit before the patrol could stop it.');return true}
   s.ships[e.borderRole]={departed:true};e.dead=true;
   if(objectiveId===e.id){const next=borderSuspect(s);if(next)objectiveId=next.id}
   return true;
  }
  const point=V.add(s.sites[1],V.add(V.mul(s.axis,4800),V.mul(s.side,(e.borderSlot-1)*65)));
  steerPatrol(e,point,cleared?95:along<0?75:40,dt);e.thrust=cleared?.74:.4;return true;
 }
 if(e.borderRole==='buyer'){
  if(s.phase==='report')return false;
  if(s.phase!=='copy'){e.vel=[0,0,0];e.thrust=.09;return true}
  const axis=V.unit(V.sub(s.sites[2],s.sites[1])),point=V.add(s.sites[2],V.mul(axis,5200));
  steerPatrol(e,point,105,dt);defendNpcRetreat(e,dt);
  if(dist(e.pos,point)<16)failContract('The receiving ship left with the only copy of the invoice.');
  return true;
 }
 return false;
}
function updateBorder(dt){
 const s=p.mission?.border,st=borderJob();if(!s||!st||p.system!==st.system||mode!=='flight'||p.port||warp||transit||s.phase==='report')return;
 s.age+=dt;
 if(s.phase==='approach'||s.phase==='relayLeg'){
  const relay=s.phase==='relayLeg',site=s.sites[relay?2:1];if(dist(flight.pos,site)>2100)return;
  const fix=world.find(e=>e.borderFix&&!e.dead);if(fix)fix.dead=true;
  s.phase=relay?'relays':'inspect';focusContractTarget(buildBorder(st));save();return;
 }
 if(s.phase==='sample'){
  const e=world.find(q=>q.borderSample&&!q.dead);if(!e)return;
  const decay=Math.exp(-.18*dt);e.pos=V.add(e.pos,V.mul(e.vel,(1-decay)/.18));e.vel=V.mul(e.vel,decay);e.roll+=.19*dt;e.yaw+=.06*dt;
 }
 if(s.phase==='relays'){for(const e of world)if(e.borderRelay!==undefined)e.yaw=(s.age*.12)+e.borderRelay;return}
 if(!['shadow','listen'].includes(s.phase))return;
 const runner=borderSuspect(s);if(!runner)return;
 const gap=dist(flight.pos,runner.pos);
 s.noise=clamp(s.noise+dt*(gap<340||gap>2000?1:-2),0,12);
 if(s.noise>=12){failContract(gap<340?'The courier spotted the tail and cancelled the exchange.':'The courier slipped out of receiver range.');return}
 if(s.phase==='shadow'&&dist(runner.pos,s.sites[2])<25){
  s.phase='listen';borderVessel('buyer',3,V.add(s.sites[2],[160,55,75]),'Moth tender',32);borderCall('pair');save();
 }else if(s.phase==='listen'&&gap>=340&&gap<=1600){
  s.signal=Math.min(9,s.signal+dt);
  if(s.signal>=9){
   s.phase='copy';const buyer=borderActor('buyer');buyer.kind='enemy';buyer.faction=p.mission.def.targetFaction;buyer.freightTruce=false;buyer.retaliating=true;
   focusContractTarget(buyer);borderCall('copy');save();
  }
 }
}
function borderShot(e,player){
 const s=p.mission?.border;if(!player||e.borderSlot===undefined||!s||s.phase==='report')return false;
 e.retaliating=true;e.freightTruce=false;e.mission=false;delete e.borderRole;delete e.borderSlot;
 failContract('Shots fired on protected inspection traffic. The port revoked its clearance.');return true;
}
function borderLoss(e){
 if(!e.borderRole||!p.mission?.border)return false;
 const s=p.mission.border;s.ships[e.borderRole]={down:true};
 if(s.phase!=='report'&&(e.borderRole==='buyer'||e.borderSlot===s.flag))failContract('The ship carrying the inspection record was lost.');
 else save();return true;
}
function damageBorderHardware(e,damage,player=true){
 const s=p.mission?.border;if(e.dead||!s)return;
 if(e.borderPost||e.borderPylon!==undefined){
  if(player&&s.phase!=='report')failContract('The patrol fired on the customs watch post.');
  return;
 }
 if(s.phase!=='report'&&e.borderRelay!==undefined&&player&&(e.borderRelay!==s.rogue||!s.authorized)){failContract('The patrol fired on a transmitter without a confirmed false clearance.');return}
 e.health-=damage;if(e.health>0)return;
 e.dead=true;effect3D('detonation',e.pos,e.borderSample?16:36);soundAt('explosion',e.pos,{size:e.borderSample?16:36});
 if(e.borderRelay!==undefined)(s.relayDown??={})[e.borderRelay]=true;
 if(s.phase==='report'){save();return}
 if(e.borderSample){failContract('The assay seal was destroyed before recovery.');return}
 if(e.borderRelay===s.rogue&&s.authorized)finishBorder('False clearance transmitter silenced');
 else failContract('A transmitter was lost before the inspection could be concluded.');
}
function takeBorderSample(e){
 if(!e.borderSample||e.dead||p.mission?.border?.phase!=='sample')return;
 if(load()>=holdSize()){notify('Reserve one cargo unit for the bonded assay');return}
 observeContact(e,'Customs seizure');tractorEffect(e);e.dead=true;p.mission.border.aboard=true;sound('tractor');finishBorder('Bonded assay secured');
}
function finishBorder(result){
 const s=p.mission?.border;if(!s||s.phase==='report')return;
 s.phase='report';s.result=result;
 log(result+' · '+borderJob().permit);progressStage();borderCall('report');
}
function borderDeskReady(){return !!step()?.borderReceipt&&p.mission.border?.result&&p.port===step().targetName&&p.system===step().system}
function fileBorderInspection(){
 if(!borderDeskReady()||mode!=='station')return;
 const st=borderJob();log('Border report filed · '+st.permit+' · '+p.port);progressStage();
}
function borderRegister(){
 const st=borderJob(),s=p.mission?.border;if(!st)return '';
 const rows=[['Watch permit',st.permit],['Declared freight',st.goods]];
 for(const record of Object.values(s?.inspected||{}))rows.push([record.name,record.permit+' · '+record.hold]);
 if(st.variant===1&&s&&!['post','approach','inspect','challenge'].includes(s.phase))rows.push(['False transmitter',s.channel]);
 if(s?.receiver)rows.push(['Receiving ship',s.receiver]);
 if(s?.result)rows.push(['Finding',s.result]);
 return '<section class="courier-waybill"><span class="eyebrow">Border watch</span><h3>Inspection record</h3><dl>'+rows.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl></section>';
}
function borderOrders(){
 const st=borderJob(),s=p.mission.border;if(!s||s.phase==='post')return [st.text,'Controls → Nav → Plot border course'];
 if(s.phase==='approach')return ['Fly to the outbound inspection line.','Watch record · '+st.permit+' · '+st.goods];
 if(s.phase==='inspect')return ['Scan outbound manifests within 700 m.','Match '+st.permit+' and '+st.goods+' · '+Object.keys(s.inspected).length+' scanned'];
 if(s.phase==='challenge')return ['Hail '+borderSuspect(s)?.name+' about permit '+st.permit+'.','Open a channel within 700 m.'];
 if(s.phase==='sample')return ['Tractor the sealed fuel assay.','Reserve one cargo unit · return the seal to Dispatch.'];
 if(s.phase==='relayLeg')return ['Trace the paired repeaters.','Service serial '+s.channel+' · Controls → Nav → Plot border course'];
 if(s.phase==='relays')return [s.authorized?'Silence the verified false repeater.':'Scan the two repeaters for '+s.channel+'.','Protect the licensed distress channel.'];
 if(s.phase==='shadow'||s.phase==='listen'){
  const gap=displayDistance(dist(flight.pos,borderSuspect(s).pos));
  return [s.phase==='shadow'?'Follow '+borderSuspect(s).name+' to its buyer.':'Record the exchange · '+Math.floor(s.signal/9*100)+'%',gap+' separation · trail at 900 m'+(s.noise>0?' · contact at risk '+Math.ceil(12-s.noise)+' s':'')];
 }
 if(s.phase==='copy')return ['Scan the Moth tender for the buyer’s invoice.','Close within 700 m before the receiving ship leaves.'];
 return ['File your inspection at '+st.issuer+'.',s.result+' · '+st.permit];
}

function restoreBorderTraffic(){
 const st=borderJob(),s=p.mission?.border;if(!st||p.system!==st.system||s?.phase!=='report')return;
 borderPost(s);borderConvoy(st,s);
 if(st.variant===1)borderRepeaters(s);
 if(st.variant===2)borderVessel('buyer',3,s.sites[2],'Moth tender',32,true);
}
function drawBorderVessel(e,r,basis,t){
 const st=borderJob(),s=p.mission?.border;if(!st||!s)return;
 if(st.variant===0&&e.borderSlot!==undefined&&npcCargo(e)['H-Fuel']){
  fitCourierRack(e);
  r.mesh('courier-rack',Landmarks.courierRack,e.rack,1,basis);
  if(e.borderSlot!==s.flag||!s.sample)r.mesh('bonded-assay',Landmarks.assayBottle,e.cradle,2.4,basis);
 }
 if(st.variant===2&&s.phase==='listen'&&(e.borderRole==='buyer'||e.borderSlot===s.flag)){
  const peer=e.borderRole==='buyer'?borderSuspect(s):borderActor('buyer');if(!peer)return;
  const signal=(t*.6+(e.borderRole==='buyer'?.5:0))%1;
  const end=V.add(e.pos,V.mul(basis[1],e.scale*1.1));
  r.glow(end,'#7be8dc',2.1*(.45+Math.max(0,1-signal*7)));
  if(signal<.48){const q=signal/.48;r.glow(V.mix(end,peer.pos,q),'#82cec8',.9+Math.sin(q*Math.PI)*.6)}
 }
}

function isBorderHardware(e){return !!e&&(e.borderPost||e.borderPylon!==undefined||e.borderRelay!==undefined)}
function borderHardwareMesh(e){return e.borderRelay!==undefined?Landmarks.trackingDish():Landmarks.customsMast()}
function drawBorderHardware(e,r,basis,t){
 const relay=e.borderRelay!==undefined;
 r.mesh(relay?'strike-listener':'customs-mast',()=>borderHardwareMesh(e),e.pos,e.scale,basis);
 const lamp=mountToWorld([0,relay?1.79:2.14,0],e.pos,basis,e.scale);
 const phase=(t+(e.borderPylon||0)*.32)%1.6;
 r.glow(lamp,relay?'#a2d7ec':e.borderPost?'#ecc064':'#80e4c7',e.scale*(.18+(phase<.18?.53:0)));
}
