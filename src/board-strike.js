'use strict';

const strikeTalk={
 dispatch:['Lane control','The last crew left a listening buoy outside the freight lane. Read its bearing before you go looking for the guns.'],
 rescue:['Merrit Fenn','That pump still has a night shift. My launch is tied up under the loading deck. Take those guns off us and I can bring everybody home.'],
 siege:['Lane control','There are two gun platforms around the depot. The demolition pilot has one heavy rack. Clear him a run and watch for the depot fighters.'],
 archive:['Voss','I signed the first order that sent freight down this route. If those warnings reached our office, the families deserve to know. Bring back the original recorder.'],
 ready:['Merrit Fenn','The port battery is silent. I can undog the launch when you are alongside. Call me on the crew channel.'],
 hold:['Merrit Fenn','I have the shift on the benches. Come within hailing distance before we leave cover.'],
 mark:['Lane control','Kiln has the depot in sight. Scan the armored spine to send them the final aim point. We do not want that torpedo hitting the pump lines.'],
 receipt:['Voss','There is the acknowledgment. We had their distress call eleven minutes before the raid. I will give the families a copy with my signature on it.'],
 screen:['Lane control','A fighter pair has come off the far side of the installation. They are crossing the battery line now.'],
 away:['Merrit Fenn','Last hand is in. I have cut the moorings. Stay with us until we are clear of the pump.'],
 run:['Lane control','The batteries are dark. Demolition flight, take your approach. Everyone else clear the line.'],
 exposed:['Voss','The transmitter is quiet. You can read the archive now. Scan its register to release the recorder.'],
 blast:['Lane control','The depot has broken apart. I still have fighter returns. Check the approaches.'],
 wreck:['Lane control','The tanks have split from the gallery. No other drives moving. Hold while I check the scope.'],
 clear:['Lane control','All contacts accounted for. I have released the route and authorised your fee.'],
 aboard:['Merrit Fenn','Every seat is filled. Even got the yard cat into a tool bag. We have your ship in sight. Thank you.'],
 record:['Voss','That is the original flight book. Bring it back to the port that issued your commission. I will enter it under my own name.']
};
const strikeSites=['Keel pumping station','Fallow armored depot','Tally signal archive'];
const strikeBriefs=[
 'The raiders have bolted guns around a working pump. Its last shift is waiting aboard Jonah Garrick’s launch. Free them and cover their escape.',
 'A fortified freight depot is supplying attacks on the lane. Break its gun screen, protect the demolition flight through its torpedo run and clear the surviving fighters.',
 'Tolliver Renwick needs the archive that logged the first attacks. Silence the gun platforms, recover the original recorder and return it to this port. Reserve one unit of cargo space.'
];
function strikeCall(key){const [speaker,line]=strikeTalk[key];say(line,speaker,2)}
function strikeSteps(variant,issuer,system,seed){
 const steps=[{kind:'boardStrike',fortified:true,variant,issuer,system,seed,site:strikeSites[variant],text:'Read the listening buoy and locate '+strikeSites[variant]+'.',radio:strikeTalk.dispatch.join(' — ')}];
 const sites=contractFlightSites(issuer,seed,2),home=world.find(e=>e.name===issuer);
 if(sites&&home){
  steps[0].sites=sites;
  const outbound=dist(contactFix(home),sites[0])+dist(sites[0],sites[1]);
  const work=outbound+(variant===2?dist(sites[1],contactFix(home)):0);
  steps[0].allowance=[2000,2600,1900][variant]+work/45;
 }
 if(variant===2)steps.push({kind:'dock',targetName:issuer,system,text:'Return the Tally recorder to '+issuer+'.',radio:strikeTalk.record.join(' — ')});
 return steps;
}
function strikeActor(role){return world.find(e=>e.strikeRole===role&&!e.dead)}
function strikeState(){
 const m=p.mission,st=m.def.steps[0];
 return m.strike??={sites:st.sites||contractFlightSites(st.issuer,st.seed,2),variant:st.variant,phase:'bearing',ships:{},time:0,nextRun:0};
}
function strikeActive(){return step()?.kind==='boardStrike'&&p.mission?.strike?.engaged}
function snapshotStrike(){
 const s=p?.mission?.strike;if(!s||p.mission.system!==p.system||step()?.kind!=='boardStrike')return;
 // buildStage snapshots before rebuilding a loaded system. The empty
 // scene at that point has no new selection or torpedo to record.
 if(!world.some(e=>e.strikeRole))return;
 if(s.engaged&&['flight','menu'].includes(mode)&&!p.port)s.focus=target()?.strikeRole||null;
 if(s.variant===1&&strikeActor('support')){
  s.salvo=bolts.filter(b=>b.strikeTorpedo&&b.age<b.ttl).map(b=>({pos:b.pos.slice(),vel:b.vel.slice(),age:b.age}));
 }
 for(const e of world){
  if(!e.strikeRole||e.dead||!['escort','enemy'].includes(e.kind))continue;
  const data=combatShipSnapshot(e);
  if(e.yardBattery){data.batteries=e.batteries?.map(axis=>axis.slice());data.batteryReload=e.batteryReload?.slice()}
  s.ships[e.strikeRole]=data;
 }
}
function resumeStrikeSight(){
 const s=p.mission?.strike;
 if(!s?.engaged||!s.focus||step()?.kind!=='boardStrike'||p.system!==p.mission.system)return;
 const e=strikeActor(s.focus);if(e)focusId=e.id;
}
function strikeFoe(role,name,offset,battery=false){
 const s=p.mission.strike,stored=s.ships[role];if(stored?.down)return;
 const e=makeEnemy(V.add(s.sites[1],offset),true,battery?0:role==='lead'?1:2,
  {enemyName:name,targetType:battery?'platform':null,model:stored?.model});
 e.strikeRole=role;
 if(battery){e.maxHealth=e.health=Math.round(e.health*1.7);e.shield=Math.round(e.shield*1.5);e.yardBattery=true;e.scale=18;e.r=32;e.gunIndex=reliefGunIndex(true);e.yaw=role==='west'?2:-1;if(step()?.fortified)fortifyPlatform(e,6)}
 if(stored)Object.assign(e,stored);
 return e;
}
function moveStrikeReserve(e,s){
 const wing=e.strikeRole==='wing',angle=(s.watchTime||0)*.048+(wing?.68:0);
 e.pos=V.add(s.sites[1],[365*Math.cos(angle)+(wing?230:-230),80+55*Math.sin(angle),2130+480*Math.sin(angle)]);
 e.vel=[-17.52*Math.sin(angle),2.64*Math.cos(angle),23.04*Math.cos(angle)];
 e.yaw=Math.atan2(e.vel[0],e.vel[2]);e.pitch=Math.atan2(e.vel[1],Math.hypot(e.vel[0],e.vel[2]));
}
function spawnStrikeScreen(){
 const s=p.mission.strike;
 for(const [role,name] of [['lead','Latch flight leader'],['wing','Latch wing']]){
  const e=strikeFoe(role,name,[0,80,2130]);if(e&&!s.screen)moveStrikeReserve(e,s);
 }
}
function engageStrike(s){
 s.engaged=true;s.phase='battle';const fix=strikeActor('approach');
 if(fix){fix.dead=true;if(flight.auto===fix.id||flight.localCourse?.destination===fix.id)manualFlight()}
 selectStrikeObjective();
}
function alertStrikeScreen(){
 const s=p.mission?.strike;if(!s||s.screen)return;
 if(!s.engaged)engageStrike(s);
 s.screen=true;strikeCall('screen');save();
}
const strikeMeshes=[];
function strikeCoreMesh(variant){
 return strikeMeshes[variant]??=[Landmarks.collectionStation,Landmarks.freightDepot,Landmarks.trackingDish][variant]();
}
function visitStrikeCore(e,visit){
 if(e.variant!==3){visit('strike-core-'+e.variant,strikeCoreMesh(e.variant),e.pos,V.basis(e.yaw,e.pitch,e.roll));return}
 const s=p.mission?.strike;
 const rally=e.siteKey===depotWreckKey&&p.mission?.assault?.rally;
 const age=rally?clamp(rally.age-rally.blastAt,0,6):s?.ruinKey===e.siteKey?clamp(s.time-s.blastTime,0,6):6;
 const drift=(1-Math.exp(-age/2.5))/(1-Math.exp(-6/2.5));
 for(const side of [-1,1]){
  const pos=V.add(e.pos,[side*(.84+drift*.79)*e.scale,side*drift*.37*e.scale,side*drift*.46*e.scale]);
  visit('depot-fragment-'+side,Landmarks.brokenDepot(side),pos,V.basis(side*.48*drift,-side*.36*drift,side*.42*drift));
 }
}
function isStationRemnant(e){return !!(e.alborada||e.havenSection)}
function hasStrikeGeometry(e){return isWalkerRig(e)||e.shelfBattery||isStationRemnant(e)||e.veilPart||e.veilFighter||e.strikeCore||e.depot||e.yardBattery&&(e.perimeterWatch||e.strikeRole||e.depotSlot!==undefined||e.iceBattery!==undefined||e.companyPlatform||e.verdantBattery||e.spireBattery)}
function strikeContact(e,against){
 if(e.companyPlatform)return companyPlatformContact(e,against);
 if(isWalkerRig(e))return walkerRigContact(e,against);
 const basis=V.basis(e.yaw,e.pitch,e.roll);
 if(e.shelfBattery){
  let first=null,mount=null;
  visitShelfWorks(e,{fitting(value){mount=value},mesh(key,build,pos,size,axes){
   const hit=against(build(),pos,axes,size);
   if(hit&&(!first||hit.distance<first.distance))first=mount?{...hit,mount}:hit;
  }},basis);
  return first;
 }
 if(e.havenSection)return against(havenMesh(e),e.pos,basis,1);
 if(e.alborada)return against(Landmarks.alborada(),e.pos,basis,1);
 if(e.veilFighter)return against(shipMesh(e.model),e.pos,basis,e.scale);
 if(e.veilPart){
  let first=null;visitVeilSolid(e,(_key,mesh,pos,axes,size)=>{
   const hit=against(mesh,pos,axes,size);if(hit&&(!first||hit.distance<first.distance))first=hit;
  });return first;
 }
 if(e.depot)return against(Landmarks.freightDepot(),e.pos,basis,e.scale);
 if(e.strikeCore){
  let first=null;
  visitStrikeCore(e,(_key,mesh,pos,axes)=>{
   const hit=against(mesh,pos,axes,e.scale);if(hit&&(!first||hit.distance<first.distance))first=hit;
  });
  return first;
 }
 let first=against(e.foundryBattery?Landmarks.foundryBattery():Landmarks.yardBattery(),e.pos,basis,e.scale);
 const mounts=e.perimeterWatch?npcWeaponMounts(e,true):null;
 for(let i=0;i<defenseGunCount(e);i++){
  const gun=defenseBatteryPose(e,i),mount=mounts?.[i];
  const seat=against(Landmarks.cruiserCradle(),gun.anchor,gun.b,gun.size);
  if(seat&&(!first||seat.distance<first.distance))first=seat;
  if(mount&&e.fittingHealth?.[mount.key]===0)continue;
  const hit=against(Landmarks.cruiserBarrels(),gun.breech,gun.aim,gun.size);
  if(hit&&(!first||hit.distance<first.distance))first=mount?{...hit,mount}:hit;
 }
 return first;
}
function strikeRadius(e){if(e.companyPlatform)return e.r;if(isWalkerRig(e)||e.shelfBattery||isStationRemnant(e)||e.veilPart)return e.r;if(e.veilFighter)return contactTree(shipMesh(e.model)).radius*e.scale;if(e.depot)return contactTree(Landmarks.freightDepot()).radius*e.scale;if(e.variant===3&&e.strikeCore)return e.scale*4.3;return e.strikeCore?contactTree(strikeCoreMesh(e.variant)).radius*e.scale:e.scale*2}
const strikeOutcomes=['Shift evacuated · civilian pump in service','Demolished · depot spine fractured','Recorder recovered · archive offline'];
function restoreStrikeSite(record){
 return add('installation',record.name,record.pos.slice(),{strikeCore:true,strikeResult:true,siteKey:record.key,
  variant:record.variant===1?3:record.variant,resultText:strikeOutcomes[record.variant],scale:record.scale??(record.variant===2?29:32),r:70});
}
function updateDepotBreakup(center,age,state){
 const n=state.breakups||0,fractures=[[-29,-6,1],[31,9,-9],[12,-20,18]];
 if(n>=fractures.length||age<=1+n*.85)return;
 const at=V.add(center,fractures[n]);
 effect3D('detonation',at,42+n*12);soundAt('explosion',at,{size:48});state.breakups=n+1;
}
function settleStrikeSite(s){
 const st=step(),key=st.seed+'@'+s.sites[1].map(Math.round).join(','),record={key,system:p.system,name:st.site+(s.variant===1?' wreckage':''),pos:s.sites[1].slice(),variant:s.variant};
 if(s.variant===1)s.ruinKey=key;
 p.strikeSites??=[];if(!p.strikeSites.some(site=>site.key===key))p.strikeSites.push(record);
 const original=strikeActor('core');if(original)original.dead=true;
 if(!world.some(e=>e.siteKey===key&&!e.dead))restoreStrikeSite(record);
}
function strikeObjective(){
 const s=p.mission.strike;
 if(!s.engaged)return strikeActor('approach');
 if(s.phase==='clearance'){
  if(s.variant===2&&!s.book)return strikeActor(s.released?'book':'core');
  if(s.variant<2&&!s.cleared)return strikeActor(s.variant===0?'support':'core');
 }
 return strikeActor('west')||strikeActor('east')||strikeActor('lead')||strikeActor('wing')||
  strikeActor('book')||strikeActor(s.variant===2?'core':'support');
}
function selectStrikeObjective(){
 const e=strikeObjective();objectiveId=e?.id;
 // Automatic reassignment must not steal a live firing solution.
 const old=target();if(!old||old.strikeRole&&old.kind!=='enemy')focusId=objectiveId;
}
function strikeSupportPose(ship,s){
 const center=s.sites[1],t=s.time;
 if(s.variant===0){
  const age=Math.min(t,40),speed=78*(1-Math.exp(-age/3)),angle=Math.max(0,t-40)*78/720;
  const z=92+78*(age-3+3*Math.exp(-age/3));
  ship.pos=V.add(center,[15+720*(1-Math.cos(angle)),45,z+720*Math.sin(angle)]);
  ship.vel=[speed*Math.sin(angle),0,speed*Math.cos(angle)];ship.yaw=angle;ship.pitch=0;
 }else{
  const a=t*.052-Math.PI/2;
  ship.pos=V.add(center,[185*Math.cos(a),85+40*Math.sin(a),-870+620*Math.sin(a)]);
  ship.vel=[-9.62*Math.sin(a),2.08*Math.cos(a),32.24*Math.cos(a)];
  ship.yaw=Math.atan2(ship.vel[0],ship.vel[2]);ship.pitch=Math.atan2(ship.vel[1],Math.hypot(ship.vel[0],ship.vel[2]));
 }
}
function addStrikeBook(s){
 return add('salvage','Tally flight recorder',V.add(s.sites[1],[0,68,30]),{mission:true,strikeRole:'book',strikeEvidence:true,variant:2,r:4,scale:2.7,health:s.bookHull??42});
}
function buildStrike(st){
 const s=strikeState();
 if(s.phase==='bearing')return add('beacon','Freight listening buoy',s.sites[0].slice(),{r:14,scale:5,mission:true,strikeBearing:true});
 if(!s.destroyed)add('installation',st.site,s.sites[1].slice(),{mission:true,strikeCore:true,strikeRole:'core',variant:s.variant,scale:s.variant===2?29:32,r:70,health:s.coreHull??220,maxHealth:220});
 strikeFoe('west','West battery',[-285,45,-125],true);strikeFoe('east','East battery',[305,-30,170],true);
 spawnStrikeScreen();
 if(s.variant!==2){
  const e=add('escort',s.variant?'Kiln demolition flight':'Keel shift launch',s.sites[1].slice(),{mission:true,strikeRole:'support',model:s.variant?6:7,scale:4,r:12,health:s.ships.support?.health??245,maxHealth:245});
  strikeSupportPose(e,s);
  if(s.variant===1&&!s.destroyed){
   bolts=bolts.filter(b=>!b.strikeTorpedo);
   for(const shot of s.salvo||[])fireStrikeTorpedo(e,strikeActor('core'),shot.pos,shot.vel,shot.age);
  }
 }
 if(s.released&&!s.book)addStrikeBook(s);
 if(!s.engaged)add('waypoint',st.site+' approach',s.sites[1].slice(),{mission:true,strikeRole:'approach',r:10});
 return strikeObjective();
}
function strikeScan(e){
 if(!e.strikeBearing&&!e.strikeCore)return false;
 if(e.strikeResult){notify(e.resultText);return true}
 const s=p.mission?.strike;if(!s||step()?.kind!=='boardStrike')return true;
 if(warp||transit||dist(e.pos,flight.pos)>550){notify('Receiver out of range · approach within 550 m');return true}
 if(e.strikeBearing){
  s.phase='approach';sound('scan');buildStage(false);strikeCall(['rescue','siege','archive'][s.variant]);save();
 }else if(s.variant===1&&s.phase==='clearance'&&!s.cleared){
  s.cleared=true;strikeCall('run');sound('scan');selectStrikeObjective();save();
 }else if(s.variant!==2){notify(s.variant?'Armored freight depot · demolition torpedo required':'Occupied pump · hold fire on the station')}
 else if(!s.ships.west?.down||!s.ships.east?.down)notify('Archive transmitter jammed by the gun platforms');
 else if(!s.released){s.released=true;const book=addStrikeBook(s);focusId=objectiveId=book.id;sound('scan');log('Tally archive opened · original recorder released');save()}
 return true;
}
function hailStrike(e){
 const s=p.mission?.strike;if(e.strikeRole!=='support'||s?.variant!==0)return false;
 if(s.phase!=='clearance'){strikeCall('rescue');return true}
 if(dist(flight.pos,e.pos)>700||warp||transit){strikeCall('hold');return true}
 if(!s.cleared){s.cleared=true;strikeCall('away');selectStrikeObjective();save()}
 return true;
}
function strikeReceiptReady(){return !!p.mission?.strike?.book&&step()?.kind==='dock'&&p.port===step().targetName&&p.system===p.mission.system}
function strikeRegister(){
 const st=p.mission.def.steps[0],start=hash(st.seed)%1440;
 const entries=[[0,'Distress call from the watch'],[2,'Route office acknowledged receipt'],[13,'First impact recorded']];
 return '<section class="courier-waybill"><header><span class="eyebrow">Tally signal archive · original</span></header><h3>Flight recorder register</h3><dl>'+entries.map(([offset,label])=>{
  const min=(start+offset)%1440;return '<dt>'+String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0')+'</dt><dd>'+label+'</dd>';
 }).join('')+'</dl><p>Deliver to Tolliver Renwick at '+esc(st.issuer)+' Dispatch.</p></section>';
}
function strikeReceipt(){
 if(mode!=='station'||!strikeReceiptReady())return;
 log('Tolliver Renwick signed for the Tally register · route office acknowledged the distress call eleven minutes before impact.');
 progressStage();strikeCall('receipt');
}
function strikeLoss(e){
 if(!e.strikeRole||step()?.kind!=='boardStrike')return false;
 const s=p.mission.strike;s.ships[e.strikeRole]={down:true};
 if(e.yardBattery)alertStrikeScreen();
 if(e.yardBattery&&s.ships.west?.down&&s.ships.east?.down){
  s.phase='clearance';s.time=0;strikeCall(['ready','mark','exposed'][s.variant]);
 }
 selectStrikeObjective();save();return true;
}
function strikeImpact(e,damage,bolt){
 if(!e.strikeCore&&!e.strikeEvidence)return false;
 const s=p.mission?.strike;if(!s||e.strikeResult||e.dead)return true;
 if(e.strikeEvidence){
  e.health-=damage;s.bookHull=e.health;
  if(e.health<=0){effect3D('detonation',e.pos,12);failContract('The only surviving flight recorder was destroyed.')}
 }else if(s.variant===1){
  if(bolt?.strikeTorpedo&&bolt.victim===e.id&&s.phase==='clearance'){
   e.dead=true;s.destroyed=true;settleStrikeSite(s);s.blastTime=s.time;effect3D('detonation',e.pos,165);soundAt('explosion',e.pos,{size:165});strikeCall(strikeActor('lead')||strikeActor('wing')?'blast':'wreck');selectStrikeObjective();save();
  }else effect3D('shield',bolt?.pos||e.pos,14);
 }else{
  e.health-=damage;s.coreHull=e.health;
  if(e.health<=0){effect3D('detonation',e.pos,115);failContract(s.variant===2?'The Tally archive was destroyed.':'The occupied pumping station was destroyed.')}
 }
 return true;
}
function takeStrikeBook(e){
 const s=p.mission?.strike;if(!s||e.dead||!s.released||s.book)return;
 if(load()>=holdSize()){notify('Free one cargo unit for the flight recorder');return}
 observeContact(e,'Tractor recovery');s.book=true;e.dead=true;tractorEffect(e);sound('tractor');log('Tally flight recorder secured');selectStrikeObjective();save();
}
function finishStrike(s){
 settleStrikeSite(s);
 const support=strikeActor('support'),port=world.find(e=>e.name===step().issuer);
 if(support&&port){
  delete support.strikeRole;support.mission=false;support.kind='traffic';support.routeDestination=port.id;support.routePrevious=port.id;support.fire=3;
 }
 progressStage();
 if(s.variant!==2)strikeCall(s.variant===0?'aboard':'clear');
}
function fireStrikeTorpedo(support,core,pos,vel,age=0){
 launchBolt(pos,vel,{age,source:support.id,victim:core.id,who:'ally',strikeTorpedo:true,missileModel:true,missileKind:'torpedo',radius:2,col:'#ffcf88',ttl:8,damage:200,weaponKind:'explosive'});
}
function updateStrike(dt){
 const st=step();if(st?.kind!=='boardStrike'||p.system!==p.mission.system||mode!=='flight'||flight.sequence||p.port)return;
 const s=p.mission.strike;if(!s||s.phase==='bearing')return;
 const range=dist(flight.pos,s.sites[1]);
 if(!s.engaged){
  if(range>1600||transit||warp)return;
  engageStrike(s);save();
 }
 if(range>7200){s.away=(s.away||0)+dt;if(s.away>=30)failContract('The strike flight lost its cover and withdrew.');return}
 s.away=0;if(!s.screen)s.watchTime=(s.watchTime||0)+dt;
 if(s.phase!=='clearance')return;
 if(s.variant<2&&!s.cleared)return;
 s.time+=dt;
 const support=strikeActor('support');
 if(support)strikeSupportPose(support,s);
 if(s.variant===0&&s.time>=10&&support&&dist(flight.pos,support.pos)<900)s.cover=(s.cover||0)+Math.min(dt,s.time-10);
 if(s.variant===1&&!s.destroyed&&support&&s.time>=s.nextRun&&support.vel[2]>0){
  const core=strikeActor('core');
  if(core&&dist(support.pos,core.pos)<550){
   const axis=V.unit(V.sub(core.pos,support.pos));
   fireStrikeTorpedo(support,core,V.add(support.pos,V.mul(axis,18)),V.mul(axis,145));
   s.nextRun=s.time+10;s.launchedAt=s.time;soundAt('missile',support.pos);
  }
 }
 if(s.destroyed)updateDepotBreakup(s.sites[1],s.time-s.blastTime,s);
 if(strikeActor('lead')||strikeActor('wing'))return;
 if(s.variant===0&&s.time>=33&&s.cover>=12&&support&&dist(support.pos,flight.pos)<1300||
    s.variant===1&&s.destroyed&&s.time-s.blastTime>=6||s.variant===2&&s.book)finishStrike(s);
}
// The flight card, log and pause screen describe the same stage. Bind each
// command to its leg and target, then recheck it when the pilot presses it.
function strikeGuide(){
 const m=p.mission,s=m?.strike,st=step();
 if(!s||!st||m.system!==p.system)return;
 const goal=obj(),selected=target(),range=e=>dist(flight.pos,e.pos);
 const tracking=goal&&(flight.auto===goal.id||flight.localCourse?.destination===goal.id);
 const offer=(title,hint,key,label)=>{
  const guide={title,hint};
  if(key&&goal&&mode==='flight'&&!p.port&&!transit&&!warp&&!flight.sequence&&
     !flight.dockingWait&&!flight.gateQueued&&!flight.berthQueued&&!heldDockOrder()&&!strikeCameraActive()){
   guide.control={key,label,action:'strikehelm:'+m.step+'/'+s.phase+'/'+goal.id+'/'+key};
  }
  return guide;
 };
 const select=(title,label,hint)=>offer(title,hint||'N to select '+label+'.','KeyN','Select '+label);
 if(st.kind==='dock'&&s.book){
  const name=DisplayNames.text(st.targetName);
  if(strikeReceiptReady())return offer('File the original with Tolliver Renwick.','Visit Dispatch for the signed receipt.');
  const title='Deliver the recorder to '+name+'.';
  if(!goal||p.port)return offer(title,'Launch and return to the issuing port.');
  if(tracking&&(flight.autoMode==='dock'||dist(navigationPoint(goal),flight.pos)>3200))return offer(title,'Visit Dispatch after landing.');
  if(!tracking&&dist(navigationPoint(goal),flight.pos)>3200&&contractCourseTarget()===goal&&chartContactVisible(goal))
   return offer(title,'Use the lanes to return to Dispatch.','course','Plot return course');
  if(selected!==goal)return select(title,name);
  return offer(title,'F3 to dock, then visit Dispatch.','F3','Dock at '+name);
 }
 if(st.kind!=='boardStrike')return;
 const bearing=s.phase==='bearing';
 if(!s.engaged){
  const title=bearing?'Read the freight listening buoy':'Approach '+st.site;
  if(!goal||p.port)return offer(title,'Launch and plot the strike course.');
  const d=range(goal);
  if(bearing&&d<=550){
   if(selected!==goal)return select(title,'buoy');
   return offer(title,'In range · O to read the bearing.','KeyO','Read bearing');
  }
  const hint=bearing?'Scan within 550 m':'Guns ahead · take manual control at 1.6 km';
  if(tracking)return offer(title,displayDistance(d)+' · '+hint);
  if(contractCourseTarget()===goal&&chartContactVisible(goal)&&d>3200)
   return offer(title,hint,'course','Plot strike course');
  if(selected!==goal)return select(title,bearing?'buoy':'approach');
  return offer(title,hint,'F2',bearing?'Go to buoy':'Approach site');
 }
 const support=strikeActor('support'),core=strikeActor('core');
 const hull=support?Math.ceil(100*support.health/support.maxHealth)+'% hull':'';
 const fighters=[strikeActor('lead'),strikeActor('wing')].filter(Boolean);
 const loss=Number(!!s.ships.west?.down)+Number(!!s.ships.east?.down);
 if(dist(flight.pos,s.sites[1])>7200)
  return offer('Return to the installation · '+Math.max(0,Math.ceil(30-(s.away||0)))+' s','Get within 7.2 km or the flight withdraws.');
 if(loss<2){
  const title='Silence the gun platforms · '+loss+'/2';
  const warning=s.variant===0?'Keep fire off the pump.':s.variant===2?'Keep fire off the archive.':'Protect Kiln.';
  if(!selected?.yardBattery||!selected.strikeRole)return select(title,'battery',s.screen?'Fighters inbound · '+warning:warning);
  // Fixed guns cannot be tracked with the fighter pursuit control.
  // Key the turn to the actual selection, which may not be the first
  // surviving battery. Discard a stale command after a target change.
  const hint=selected.name+' · '+displayDistance(range(selected))+' · '+warning;
  if(flight.auto!==selected.id&&V.dot(flight.direction[2],V.unit(V.sub(selected.pos,flight.pos)))<.9){
   const guide=offer(title,hint,'F2','Face '+selected.name);
   if(guide.control)guide.control.action+='/'+selected.id;
   return guide;
  }
  return offer(title,hint);
 }
 const interact=(title,label,reach,key,action)=>{
  if(!goal)return offer(title,'Check the objective marker.');
  if(selected!==goal)return select(title,label);
  const hint=displayDistance(range(goal))+' · ';
  if(range(goal)>reach)return offer(title,hint+'Close to '+reach+' m.',tracking?null:'F2','Approach '+label);
  return offer(title,hint+action+' ('+key.slice(3)+')',key,action);
 };
 if(s.variant===0&&!s.cleared)return interact('Call the shift launch for departure','launch',700,'KeyP','Hail launch');
 if(s.variant===1&&!s.cleared)return interact('Designate the armored depot for Kiln','depot',550,'KeyO','Scan depot');
 if(s.variant===2&&!s.released)return interact('Release the Tally recorder','archive',550,'KeyO','Scan archive');
 if(s.variant===2&&!s.book){
  const title='Recover the Tally recorder';
  if(load()>=holdSize())return offer(title,'Free one unit of cargo space.');
  if(selected!==goal)return select(title,'recorder');
  if(inTractorRange(goal))return offer(title,'Tractor selected · Shift+B','KeyB','Tractor recorder');
  return offer(title,'Close to the recorder · '+displayDistance(range(goal)),tracking?null:'F2','Approach recorder');
 }
 if(fighters.length){
  const title='Clear the defending fighters · '+(2-fighters.length)+'/2';
  const hint=s.variant===2?'Recorder secured':(s.variant?'Kiln':'Launch')+' · '+hull;
  return fighters.includes(selected)?offer(title,hint+' · '+selected.name):select(title,'fighter',hint);
 }
 if(s.variant===0&&support){
  const d=range(support),covered=s.cover||0;
  const title='Cover the launch · '+hull;
  const hint=s.time<10?'Follow for '+Math.ceil(10-s.time)+' s until clear of the deck.':covered<12?'Stay within 900 m · '+Math.floor(covered)+'/12 s':
   'Stay within 1.3 km · '+Math.max(0,Math.ceil(33-s.time))+' s to clear';
  if(tracking&&flight.autoMode==='formation')return offer(title,hint);
  if(selected!==support)return select(title,'launch',hint);
  return offer(title,displayDistance(d)+' · '+hint,'F4','Join launch formation');
 }
 if(s.variant===1&&core&&!s.destroyed)return offer('Cover the demolition run','Kiln · '+hull+' · Stay clear of the torpedo path.');
 return offer(s.variant===1?'Confirm depot breakup':'Recorder secured','Stand by for clearance.');
}

function strikeCameraActive(){
 const s=p.mission?.strike;
 return step()?.kind==='boardStrike'&&s?.variant===1&&!s.manualCamera&&Number.isFinite(s.launchedAt)&&
  !strikeActor('lead')&&!strikeActor('wing')&&(s.destroyed?s.time-s.blastTime<6:s.time-s.launchedAt<5);
}
function strikeCamera(chase){
 const s=p.mission.strike,center=s.sites[1],age=s.time-s.launchedAt;
 const shot=bolts.find(b=>b.strikeTorpedo&&b.age<b.ttl),focus=shot?V.mix(center,shot.pos,.27):center;
 const eye=V.add(center,[132+Math.min(age,12)*2,58,-152]);
 const blend=smoothStep(clamp(age/1.1,0,1))*(s.destroyed?smoothStep(clamp((6-s.time+s.blastTime)/1.4,0,1)):1);
 return blendCamera(chase,lookAt(eye,focus,.92),blend);
}
