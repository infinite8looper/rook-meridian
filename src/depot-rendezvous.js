'use strict';

// Positions relative to Foundry, fixed across saves and independent of the pilot.
const depotFieldOffset=[-16700,3100,-15500],depotRendezvousOffset=[-9800,1750,-9300];
const depotTorpedoIndex=Universe.secondaries.findIndex(spec=>spec.registry==='Starkiller');
const depotPatrols=[
 ['Slate Lead',5,[3800,1400,-10800]],['Slate Two',5,[3900,1420,-10890]],
 ['Kiln Lead',6,[4400,-1800,6300]],['Kiln Two',6,[4520,-1770,6190]],['Slate Three',6,null]
];
// Pod recovery keeps the patrol's progress. Set the pilot down on the
// approach side of the active search, clear of the ships that survived.
// A loss en route must not jump Rook ahead to the depot.
function depotPickupPoint(){
 if(step()?.kind!=='assault'||!p.mission.assault?.rally||p.mission.system!==p.system)return;
 rememberDepotRally();savePatrol();
 return flight.pos.slice();
}
function recoverDepotPilot(pickup){
 const contact=obj(),point=contact?.pos||patrolAnchor(step());
 const near=dist(point,pickup)<5000;
 const origin=near?point:pickup;
 const home=patrolPoint([0,0,0]),inward=V.sub(home,origin);
 const bearing=Math.atan2(inward[0],inward[2]);
 const foes=world.filter(e=>!e.dead&&!e.docked&&e.kind==='enemy'&&e.mission);
 // Check the full forward release path, including freighters and rocks.
 for(let i=0;i<24;i++){
  const yaw=bearing+(i%2?-1:1)*Math.ceil(i/2)*Math.PI/12;
  const candidate=V.add(origin,V.mul(V.basis(yaw,.14)[2],near?2350:350));
  const fwd=V.unit(V.sub(point,candidate));
  if(foes.some(e=>dist(e.pos,candidate)<1600))continue;
  if(portalReleaseDistance(null,fwd,candidate,0,true)>0)continue;
  flight.pos=candidate;flight.yaw=Math.atan2(fwd[0],fwd[2]);flight.pitch=Math.asin(clamp(fwd[1],-1,1));
  flight.roll=0;flight.direction=V.basis(flight.yaw,flight.pitch);
  flight.throttle=flight.speed=0;flight.vel=[0,0,0];
  say(contact?'Patrol still on station. Rejoin at '+contact.name+'.':step().text,'Flight control');
  return;
 }
}

function depotRallyShip(slot){return world.find(e=>e.depotFlight===slot&&!e.dead)}
function rememberDepotRally(){
 const s=p.mission?.assault,r=s?.rally;
 if(!r||p.mission.system!==p.system)return;
 for(const e of world){
  if(e.depotFlight===undefined&&e.depotSlot===undefined)continue;
  const key=e.depotFlight===undefined?'foe'+e.depotSlot:'wing'+e.depotFlight;
  if(!e.dead){
   const snapshot=r.ships[key]=combatShipSnapshot(e);
   if(e.returnToDepot)snapshot.returnToDepot=true;
   if(e.yardBattery&&e.batteries){
    snapshot.batteries=e.batteries.map(axis=>axis.slice());snapshot.batteryReload=e.batteryReload.slice();
    if(e.batteryTrack)snapshot.batteryTrack=e.batteryTrack;
   }
   if(e.depotTube)snapshot.torpedoStock=e.torpedoStock;
   if(e.bomber!==undefined)s.bomberHull[e.bomber]=e.health;
  }
 }
 if(world.some(e=>e.depot))r.torpedoes=bolts.filter(b=>b.depotTorpedo&&b.age<b.ttl).map(b=>({...b,pos:b.pos.slice(),vel:b.vel.slice()}));
}
function depotContactOrigins(bearings){
 const basis=V.basis(flight.yaw,flight.pitch,flight.roll);
 return bearings.map(([degrees,distance])=>{
  const angle=degrees*Math.PI/180;
  return mountToWorld([distance*Math.sin(angle),0,distance*Math.cos(angle)],flight.pos,basis,1);
 });
}
function restoreDepotFlights(s){
 const r=s.rally,support=r.wings?.support;
 if(support){
  if(s.approach!=='signal')support.slate??=depotContactOrigins([[290,1800],[295,1900],[300,2000]]);
  if(s.inbound)support.kiln??=depotContactOrigins([[180,2000],[185,2200]]);
 }
 for(let i=0;i<(support?5:4);i++){
  const [name,model,origin]=depotPatrols[i],old=r.ships['wing'+i],kiln=i===2||i===3;
  if(old?.lost||kiln&&s.bomberHull[i-2]<=0||depotRallyShip(i))continue;
  const pos=support?(kiln?support.kiln?.[i-2]:support.slate?.[i===4?2:i]):patrolPoint(origin);
  if(!pos)continue;
  const fit=support?depotSupportFit(i):{};
  add(kiln?'escort':'traffic',name,pos.slice(),{mission:true,model,depotFlight:i,freightTruce:true,searchWing:!kiln,
   vesselClass:kiln?'Torpedo flight':'Search patrol',scale:kiln?3.6:3,r:kiln?9:7,health:kiln?s.bomberHull[i-2]:120,
   maxHealth:kiln?140:120,shield:kiln?0:45,fire:1.5,gunIndex:0,...fit,...(kiln?{bomber:i-2,health:s.bomberHull[i-2],kilnSortie:support?.sortie||0}:{}),...old});
 }
}
function depotSupportFit(slot){
 const gunIndex=U.guns.findIndex(g=>g.registry==='Justice Mk I'),turret=U.guns.findIndex(g=>g.registry==='Justice Mk I Turret');
 const bomber=slot===3,gunSlots=bomber?2:4;
 return {model:6,scale:3.6,r:9,vesselClass:bomber?'Breakwater torpedo bomber':'Breakwater heavy fighter',
  maxHealth:240,health:240,shield:45,rescueDeflector:true,cmStock:20,gunIndex,gunSlots,
  gunLoadout:Array(gunSlots).fill(gunIndex),turretLoadout:[turret],...(bomber?{depotTube:true,torpedoStock:2}:{})};
}
function buildDepotRally(s,center){
 const r=s.rally;restoreDepotFlights(s);
 if(s.approach==='base'){
  const objective=populateDepot(center,s),depot=world.find(e=>e.depot&&!e.dead);
  if(depot&&r.torpedoes?.length){
   bolts=bolts.filter(b=>!b.depotTorpedo);
   for(const b of r.torpedoes){
    const carrier=depotRallyShip(b.bomberSlot+2),sameSortie=carrier&&(carrier.kilnSortie||0)===(b.kilnSortie||0);
    bolts.push({...b,pos:b.pos.slice(),vel:b.vel.slice(),victim:depot.id,source:sameSortie?carrier.id:undefined});
   }
  }
  return objective;
 }
 const fix=add('waypoint',s.approach==='trail'?'Bearing into the particle cloud':'Kestrel Four · recorder coordinates',
  s.approach==='trail'?center.slice():patrolPoint(depotRendezvousOffset),{mission:true,searchFix:true,r:12});
 if(!r.wings||r.contact)restoreDepotScouts(s,center);
 if(r.sighted)populateDepot(center,s);
 return s.approach==='trail'?world.find(e=>e.scout&&!e.dead)||fix:fix;
}
function restoreDepotScouts(s,center){
 const r=s.rally,w=r.wings;
 if(w)w.scoutOrigins??=depotContactOrigins([[105,3000],[120,3100],[130,3200]]);
 for(const i of w?depotScoutSlots:[2,3]){
  if(s.down.includes(i))continue;
  if(world.some(e=>!e.dead&&e.depotSlot===i))continue;
  const e=depotDefender(center,i);
  e.scout=true;
  if(!w){
   e.name=i===2?'Rogue scout One':'Rogue scout Two';
   if(!r.ships['foe'+i])e.pos=V.add(patrolPoint(depotRendezvousOffset),[180*(i-2)-95,130, -2250-100*(i-2)]);
  }
 }
}
function depotCourse(e,point,speed,dt){
 const delta=V.sub(point,e.pos),gap=V.len(delta),axis=V.unit(delta);
 const detour=npcSceneryDetour(e,null,axis,gap);
 e.cruise=!detour&&speed>200&&gap>650;e.thrust=e.cruise?3.5:Math.min(1,gap/70);
 return steerPatrol(e,detour?V.add(e.pos,V.mul(detour,350)):point,detour?85:Math.min(speed,55+gap*.5),dt)&&!detour;
}
function depotRunEntry(center,i){return V.add(center,[(i?1:-1)*(115+80*Math.sin(i*.075)),115-80*Math.cos(i*.075),-420-480*Math.cos(i*.075)])}
function moveDepotPatrols(s,center,dt){
 const r=s.rally,fix=patrolPoint(depotRendezvousOffset);
 let ready=true;
 for(let i=0;i<(r.wings?.support?5:4);i++){
  const e=depotRallyShip(i);if(!e)continue;
  if(e.searchWing){
   if(r.heard<2)continue;
   const offset=i===4?[-150,24,-200]:i?[100,18,-155]:[-100,38,-80];
   if(!r.wings?.support&&!r.joined?.[i]){
    if(depotCourse(e,V.add(fix,offset),330,dt))(r.joined??={})[i]=true;
    continue;
   }
   const ordered=i===0&&r.wings?.support?.sortie>0;
   if(ordered){
    const support=r.wings.support,range=dist(e.pos,center);
    if(!support.slateOnStation&&range<=500)support.slateOnStation=true;
    if(!support.slateOnStation||range>1000){depotCourse(e,V.add(center,[0,300,-340]),225,dt);continue}
   }
   const foe=world.filter(q=>q.depotSlot!==undefined&&!q.dead&&dist(q.pos,e.pos)<850&&(!ordered||dist(q.pos,center)<=1000)).sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0];
   if(foe){
    flyCombatPass(e,foe.pos,dt,i);
    e.fire=Math.max(0,e.fire-dt);
    const axis=V.unit(V.sub(foe.pos,e.pos));updateNpcEquipment(e,axis,dt,foe);
    if(e.fire<=0&&fireNpcGuns(e,axis,foe,false,foe.pos,dt))e.fire=2;
   }else if(ordered)depotCourse(e,V.add(center,[0,300,-340]),120,dt);
   else if(dist(flight.pos,e.pos)>520)depotCourse(e,mountToWorld(offset,flight.pos,flight.direction,1),Math.max(320,flight.speed+55),dt);
   else followWingSlot(e,dt,offset);
  }else{
   if(r.heard<3||r.runJoined)continue;
   const support=r.wings?.support;
   if(support?.forming){
    const lead=depotRallyShip(2);
    if(!lead||dist(lead.pos,center)<=500)support.forming=false;
    else{
     if(e===lead)depotCourse(e,center,225,dt);
     else followWingSlot(e,dt,[-45,0,14],lead);
     ready=false;continue;
    }
   }
   const point=s.inbound?depotRunEntry(center,i-2):V.add(center,[2100+140*(i-2),390+45*(i-2),2600-90*(i-2)]);
   if(!depotCourse(e,point,s.inbound?225:305,dt))ready=false;
  }
 }
 if(s.inbound&&!r.runJoined&&ready&&s.bomberHull.some(h=>h>0)){
  r.runJoined=true;depotCall('run');save();
 }
}
function updateDepotRally(s,center,dt){
 const r=s.rally;r.age+=dt;
 transmitDepotCall(s);
 const calls=['net',r.wings?.support?'slateSection':'slate','kiln'];
 if(r.heard<3&&r.age>=[6,15,24][r.heard]){depotCall(calls[r.heard++]);save()}
 moveDepotPatrols(s,center,dt);
 if(s.approach==='base')return;
 const fix=world.find(e=>e.searchFix&&!e.dead),mark=patrolPoint(depotRendezvousOffset);
 const along=V.dot(V.sub(flight.pos,mark),V.unit(V.sub(center,mark)));
 if(!r.contact&&r.heard===3&&r.age>=32&&(dist(flight.pos,mark)<4800||along>0&&dist(flight.pos,center)<dist(mark,center))){
  r.contact=true;
  if(r.wings)restoreDepotScouts(s,center);
  depotCall(r.wings?'three':'inbound');save();
 }
 if(!r.contact)return;
 const scouts=world.filter(e=>e.scout&&!e.dead);
 if(s.approach==='signal'&&!r.mergeAt&&(scouts.some(e=>dist(e.pos,flight.pos)<1150)||!r.wings&&dist(flight.pos,mark)<690))r.mergeAt=r.age;
 for(const e of scouts){
  const d=e.depotSlot===2?-1:e.depotSlot===3?1:0;
  const point=s.approach==='signal'?V.add(r.wings?flight.pos:mark,[d*135,40*d,80]):V.add(center,[d*320,80*d,-210]);
  if(s.approach==='signal'&&r.mergeAt&&dist(flight.pos,e.pos)<1250){
   const ward=r.wings&&e.depotSlot===4&&(patrolActor('ward')||depotRallyShip(0)),target=ward||flight;
   prepareNpc(e);e.cruise=false;flyCombatPass(e,target.pos,dt,e.depotSlot);
   e.fire=Math.max(0,e.fire-dt);const axis=V.unit(V.sub(target.pos,e.pos));updateNpcEquipment(e,axis,dt,target);fireCombatSalvo(e,target.pos,ward||null,dt);
  }else{
   depotCourse(e,point,s.approach==='signal'?138:180,dt);
   if(dist(flight.pos,e.pos)<850)defendNpcRetreat(e,dt);
  }
 }
 if(s.approach==='signal'&&(!scouts.length||r.wings?.scoutBreak||r.mergeAt&&r.age-r.mergeAt>=(r.wings?8:12)||dist(flight.pos,center)<2400)){
  s.approach='trail';if(r.wings?.support)restoreDepotFlights(s);fix.name='Bearing into the particle cloud';fix.pos=center.slice();
  focusId=objectiveId=scouts[0]?.id||fix.id;depotCall(scouts.length?'trail':r.wings?'scoutsGone':'empty');save();return;
 }
 const range=dist(flight.pos,center);
 if(s.approach==='trail'&&r.surveyed&&!r.sighted&&range<=3000){
  r.sighted=true;populateDepot(center,s);depotCall('bearing');save();
 }
 if(s.approach==='trail'&&range<=(r.surveyed?1900:980)){
  fix.dead=true;
  for(const e of scouts)delete e.scout;
  s.approach='base';s.engaged=true;focusId=objectiveId=populateDepot(center,s)?.id;
  r.baseAt=r.age;if(!r.sighted)depotCall('bearing');save();
 }
}
function replaceLostKilnWing(s){
 const r=s.rally,support=r?.wings?.support;
 if(!s.inbound||!support||s.destroyed||r.impactAt!=null&&r.age-r.impactAt>=3)return false;
 if(!r.ships.wing2?.lost||!r.ships.wing3?.lost)return false;
 // The retail ALL trigger issues new player-relative spawns immediately.
 // A torpedo released by the lost carrier remains live on its own course.
 support.sortie=(support.sortie||0)+1;
 support.kiln=depotContactOrigins([[180,2000],[185,2200]]);support.forming=true;support.slateOnStation=false;
 delete r.ships.wing2;delete r.ships.wing3;delete r.gunRunUntil;delete r.gunsClear;
 s.bomberHull=[240,240];s.nextVolley=[0,0];s.runTime=0;delete s.lastCall;
 r.runJoined=false;restoreDepotFlights(s);
 return true;
}
function depotRallyLoss(e){
 const s=p.mission?.assault;
 if(!s?.rally||e.depotFlight===undefined)return false;
 s.rally.ships['wing'+e.depotFlight]={lost:true};
 if(e.bomber!==undefined){
  s.bomberHull[e.bomber]=0;
  replaceLostKilnWing(s);
 }
 save();return true;
}

const depotWreckKey='foundry/armored-freight-depot';
function settleFoundryDepot(depot,r){
 r.blastAt=r.age;
 const record={key:depotWreckKey,name:'Foundry depot wreckage',system:p.system,variant:1,pos:depot.pos.slice(),scale:depot.scale};
 p.strikeSites??=[];
 if(!p.strikeSites.some(site=>site.key===record.key))p.strikeSites.push(record);
 if(!world.some(e=>e.siteKey===record.key))restoreStrikeSite(record);
}
// Seconds after ignition. The ports and magazines are on the two physical
// halves of Meridian's depot. The original fuse lasts ten seconds.
const foundryDepotBursts=[
 [0,[0,.25,.49],44],[1.96,[-.84,.52,.32],53],[2.96,[.84,.52,-.32],58],
 [4.2,[0,0,0],0],[4.84,[-1.40,0,.54],52],[4.84,[1.40,0,-.54],52],
 [5,[-1.68,.23,0],70],[5,[1.68,.23,0],70],
 [6,[0,.25,.49],0],[6.6,[0,.25,.49],0],[7,[0,.25,.49],0],[7.5,[0,.25,.49],0],
 [8,[0,.25,.49],0],[8.3,[0,.25,.49],0],[9,[0,.25,.49],0],[9.5,[-1.4,0,.54],0]
];
// Every burst leaves a fire behind it. The fires build until the magazines
// go, then burn down on the two halves while loose plating tumbles away.
function drawDepotFires(r){
 const q=p.mission?.assault?.rally;
 if(!q?.surveyed||q.impactAt==null)return;
 const depot=world.find(e=>e.depot&&!e.dead),wreck=depot?null:world.find(e=>e.siteKey===depotWreckKey&&!e.dead);
 const gone=q.blastAt!=null?q.age-q.blastAt:-1,since=q.age-q.impactAt-3;
 if(!depot&&(!wreck||wreck.variant!==3||gone<0||gone>40))return;
 const halves={};
 if(wreck)visitStrikeCore(wreck,(key,_mesh,pos,basis)=>{halves[key==='depot-fragment--1'?-1:1]={pos,basis}});
 const scale=(depot||wreck).scale,t=q.age;
 for(const [n,[when,port,size]] of foundryDepotBursts.entries()){
  if(!size||since<when)continue;
  // The halves are cut at x=0, and each is modeled about its own center.
  const side=port[0]<0?-1:1,half=halves[side];
  const at=half?mountToWorld([port[0]-side*.84,port[1],port[2]],half.pos,half.basis,scale):mountToWorld(port,depot.pos,V.basis(depot.yaw,depot.pitch,depot.roll),scale);
  const heat=smoothStep(clamp((since-when)/.8,0,1))*(gone>0?Math.exp(-gone*.11):.55+.45*clamp(since/9,0,1)),flick=.78+.22*Math.sin(t*11+n*2.3)*Math.sin(t*7.1+n);
  r.glow(at,n%2?'#ff7f3c':'#ffb56c',scale*.42*heat*flick);
  for(let k=0;k<5;k++){
   const old=(t*.36+k/5+n*.17)%1;if(old/.36>since-when)continue;
   const out=V.unit([port[0]*.5,port[1]*.4+.35,port[2]||.3]),drift=V.mul(out,(.16+old)*scale);
   if(old<.45)r.card('art/fx-detonation.webp',V.add(at,V.mul(drift,.6)),scale*(.34+.5*old),n+old,k%2?1:-1,1.5*(1-old/.45)*heat*flick,true);
   r.card('vent-smoke/'+(n+k)%3,V.add(at,drift),scale*(.3+.9*old),n+old*.9,k%2?1:-1,.6*Math.sin(Math.PI*old)*heat);
  }
 }
}
function updateFoundryDepotFuse(depot,s){
 const r=s.rally,age=r.age-r.impactAt-3;
 r.fuseEvents??=0;
 preparePlating(Landmarks.freightDepot());
 while(r.fuseEvents<foundryDepotBursts.length&&age>=foundryDepotBursts[r.fuseEvents][0]){
  const [when,port,size]=foundryDepotBursts[r.fuseEvents++];
  const at=mountToWorld(port,depot.pos,V.basis(depot.yaw,depot.pitch,depot.roll),depot.scale);
  if(size)effect3D('detonation',at,size);
  if(foundryDepotBursts[r.fuseEvents-2]?.[0]!==when)soundAt('explosion',at,{size:size||35+when*6});
 }
 if(age>=10)breakDepot(depot,s);
}
function depotCameraActive(){
 const r=p?.mission?.assault?.rally;
 if(!r||r.manualCamera||step()?.kind!=='assault'||p.system!==p.mission.system)return false;
 if(r.surveyed)return r.impactAt!=null&&r.age-r.impactAt>=2&&r.age-r.impactAt<21;
 if(r.salvoAt==null)return false;
 return r.blastAt==null?r.age-r.salvoAt<7.5:r.age-r.blastAt<6;
}
function depotCamera(chase){
 const r=p.mission.assault.rally,center=patrolAnchor(step());
 if(r.surveyed){
  const age=r.age-r.impactAt-2,eye=V.add(center,[1.13,99.35,-199.84]);
  return blendCamera(chase,lookAt(eye,center,.92),smoothStep(clamp(age/.55,0,1))*smoothStep(clamp((19-age)/1.25,0,1)));
 }
 const age=r.age-r.salvoAt;
 const shot=bolts.find(b=>b.depotTorpedo&&b.age<b.ttl);
 const target=shot?V.mix(center,shot.pos,.37):center;
 const eye=V.add(center,[175+Math.min(age,12)*1.7,58+Math.min(age,10),-218]);
 const remaining=r.blastAt==null?7.5-age:6-r.age+r.blastAt;
 return blendCamera(chase,lookAt(eye,target,.92),smoothStep(clamp(age/.95,0,1))*smoothStep(clamp(remaining/1.25,0,1)));
}
