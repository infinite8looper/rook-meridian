'use strict';

const forgeRally=[-17000,-200,-45500];
const forgeWingStart=[-16760,-70,-45347];
// Seconds after Otto reaches the staging volume, in flight roster order.
const forgeEntryDelays={otto:5,anja:30,rebel0:25,rebel1:30,rebel2:15,rebel3:10,rebel4:35};
const forgeBreaks={otto:[-21964,247,-45740],anja:[-21683,-518,-45669],left:[-21682,-26,-45061],right:[-21880,-13,-46416]};
function buildForgeWing(s){
 if(!s.forgeSortie.legacyStrike){
  // An older save can already have signed the flight sheet. Only infer
  // the watch if the pilot actually passed the order, never from silence.
  if(!p.amberWatches&&p.log.some(line=>line?.startsWith?.('Amber Rest · Sent the tug to search for harbour interceptor')||
    line==='Amber Rest · Five harbour interceptors answered. Sent the tug to the lift.')){
   p.amberWatches={missing:amberWatch().missing};
  }
  spawnYardPods();
 }
 kesselActor('anja','Anja Reiss · Riveter',25,[-820,-63,-42965],850);
 for(let i=0;i<5;i++){
  const side=i%2?1:-1,rank=Math.ceil(i/2);
  kesselActor('rebel'+i,pressFlightNames[i]+' · Press '+(i+1),25,V.add(forgeWingStart,[rank*75,side*14*rank,side*80*rank]),430,{passSlot:i,gunIndex:8});
 }
}
function moveForgeWing(e,s,dt){
 const r=s.forgeSortie,role=e.expeditionRole;
 if(!Object.hasOwn(forgeEntryDelays,role))return false;
 const course=r.pilots[role]??={mark:0};
 if(course.clear&&s.phase==='inbound'&&!r.legacyStrike){
  // A manual pilot can still be threading the minefield when the others
  // clear it. Hold beyond the last lamp instead of following Rook back in.
  if(forgeBreaks[role])e.vel=[0,0,0];
  else{
   const flank=e.passSlot%2?forgeBreaks.left:forgeBreaks.right;
   steerPatrol(e,V.add(flank,[0,60*(1+Math.floor(e.passSlot/2)),0]),120,dt);
  }
  return true;
 }
 if(course.clear||['outbound','open'].includes(s.phase))return false;
 if(r.stagedAt==null){
  if(role==='otto'){
   if(r.clock>7)depotCourse(e,forgeRally,r.clock>55?180:315,dt);
  }else if(role==='anja')followWingSlot(e,dt,[-55,-12,-80],expeditionShip('otto'));
  else e.vel=[0,0,0];
  return true;
 }
 // If Rook misses the first clearance, keep the launch intervals intact
 // rather than releasing the entire wing at once when the pilot arrives.
 if(!r.legacyStrike&&s.phase==='survey'&&r.clock-r.stagedAt>=forgeEntryDelays.otto)r.stagedAt=r.clock;
 if(r.clock-r.stagedAt<forgeEntryDelays[role]){
  const waiting=role==='otto'?V.add(forgeRally,[0,200,0]):role==='anja'?forgeRally:null;
  if(waiting)depotCourse(e,waiting,250,dt);
  return true;
 }
 const points=forgeBuoys.inbound;
 if(course.mark<points.length){
  // The flights enter on successive clearances and each owns its place in the channel.
  // Steering toward the next light avoids cutting across the outside of an elbow.
  const slot=role==='otto'?0:role==='anja'?-5:e.passSlot*2-4;
  const mark=V.add(points[course.mark],[0,slot,0]);
  if(steerPatrol(e,mark,155,dt))course.mark++;
 }else{
  const exit=forgeBreaks[role]||(e.passSlot%2?forgeBreaks.left:forgeBreaks.right);
  if(steerPatrol(e,exit,220,dt))course.clear=true;
 }
 return true;
}
function forgeSurveyFix(){return kesselLocal('Press flight staging light',forgeRally)}
function pressRescueTarget(){
 const pod=target();
 return pod?.yardTow&&tractorRoom(pod)&&sensorVisible(pod)?pod:null;
}
// Formation drives on Otto while the pilot can aim at a different ship.
// The field helm already restores a selected rescue pod independently.
function resumeForgeSight(s){
 const r=s.forgeSortie,h=r.helm;
 if(!h||r.legacyStrike||s.phase!=='attack'||h.podTarget)return;
 if(h.sight){
  const lock=expeditionShip(h.sight);
  if(lock&&sensorVisible(lock))focusId=lock.id;
 }else if(!r.firstSlip&&h.mode==='formation'&&h.role==='otto'){
  // Older saves only kept the leader. Recover the attack objective that
  // the last survey light selected before the formation was restored.
  const attack=obj();
  if(attack?.kesselHull&&sensorVisible(attack))focusId=attack.id;
 }
}
function forgeSortieOrders(s){
 if(s.forgeSortie.legacyStrike)return null;
 const r=s.forgeSortie,inWing=flight.autoMode==='formation'&&getE(flight.auto)===expeditionShip('otto');
 if(s.phase==='start'||s.phase==='survey')return ['Fly with Otto to the survey light.',inWing||!r.launched?'Stay in formation for the passage through the mines.':'N → F2 to approach the staging light. Wait for Otto.'];
 if(s.phase==='inbound')return ['Fly the marked passage in single file.','Lamp '+(s.section+1)+' of '+forgeBuoys.inbound.length+(inWing?' · stay with Otto':' · N → F2 for each light')];
 const pods=yardPodReadings(),selected=pressRescueTarget(),touch=navigator.maxTouchPoints>0;
 const pod=selected&&pods.find(w=>w.name===selected.yardPatient);
 if(pod&&(s.phase==='attack'||s.phase==='outbound')){
  const action=pod.tow||(pod.ready?(touch?'Tractor all':'Tractor all · B'):
   flight.auto===selected.id?'Closing to '+displayDistance(tractorReach):touch?'Approach '+pod.name:'Approach pod · F2');
  return [pod.name+' · '+pod.air+' s air · '+displayDistance(pod.meters),touch?action:action+' · N for mission target'];
 }
 const ready=pods.find(q=>q.ready);
 const rescue=ready?(touch?'Tractor all':'B · Tractor all')+' · '+pods.length+' adrift · '+ready.air+' s air':
  pods.some(q=>!q.tow)?(touch?'Fly to pod · Tractor at ':'Shift+N → F2 for pod · B at ')+displayDistance(tractorReach):
  pods.length?'Towing '+pods.map(q=>q.name).join(', '):'';
 if(s.phase==='attack'){
  if(!r.firstSlip){
   const sight=target(),tracking=sight?.kesselHull&&flight.autoMode==='track'&&flight.auto===sight.id;
   // The lock leads the first hit by several kilometres on the approach.
   // Keep the last damaged hull as the return point after a rescue.
   const active=tracking?sight:r.engagedHull&&expeditionShip(r.engagedHull);
   const heading=active?'Destroy prototype '+(Number(active.expeditionRole.slice(9))+1)+'. Stay within 6 km of Otto.':'Destroy one prototype. Stay within 6 km of Otto.';
   const action=tracking?(touch?'Hold Fire bank':'Hold J to fire')+' · Weapons recharge between shots.':
    touch?'Track prototype, then hold Fire bank.':'N → F2 to track a prototype, then fire.';
   return [heading,rescue||action];
  }
  const count=expeditionShips().filter(e=>e.expeditionRole.startsWith('rebel')).length;
  return ['Cover Anja. Stay within 6 km of Otto.',rescue||(
   count?count+' print-shop pilots still transmitting':'Listen for Anja’s orders.')];
 }
 if(s.phase==='outbound')return r.exitSurveyed?['Hold at the last light.','Wait for Otto’s crossing signal.']:
  ['Follow the escape lights with Otto.','Lamp '+(s.section+1)+' of '+forgeBuoys.outbound.length+' · N → F2'+(rescue?' · '+rescue:' for each light')];
 if(s.phase==='open'){
  if(transit?.e===forgeEscapeHole())return ['Crossing to Tidehaven.','Keep Anja’s signed plans for Hasumi.'];
  if(r.waiting)return ['Crossing queued. Hold for Otto.','Esc to cancel'];
  return ['Cross to Tidehaven with Otto (N → F3).',r.atHole!=null&&!r.exitCommitted?'Passage closes in '+Math.max(0,Math.ceil(65-r.clock+r.atHole))+' s.':'Take the plans to Hasumi.'];
 }
 return null;
}
function updateForgeApproach(s,dt){
 if(mode!=='flight')return true;
 const r=s.forgeSortie,otto=expeditionShip('otto'),approaching=['start','survey','inbound'].includes(s.phase);r.clock+=dt;
 if(!r.launched){
  r.launched=true;
  if(!flight.auto&&s.phase==='start'&&otto)maneuver('formation',otto);
  if(s.phase==='start'){s.phase='survey';selectExpedition()}
  save();
 }
 if(!s.forgeCheckpoint)forgeCheckpoint(s);
 if(!r.yardBanks)r.yardBanks={};
 for(const time of [5,25,30,35])if(r.clock>=time&&!r.yardBanks[time]){r.yardBanks[time]=true;buildForgeGuard(s)}
 updateForgeReserves(s);
 if(r.clock>=1)queueFlightOrders(r,'yardLaunch','yardRoster','yardLayout','yardSounding','yardMeters','meters','yardReady');
 if(r.stagedAt==null&&otto&&dist(otto.pos,forgeRally)<1800){r.stagedAt=r.clock;forgeCheckpoint(s)}
 if(s.phase==='survey'&&r.stagedAt!=null&&dist(flight.pos,forgeRally)<1950){
  s.section=0;kesselPhase('inbound');
 }
 if(s.phase==='inbound'){
  if(!otto||dist(flight.pos,otto.pos)>6000){
   loseForgeSortie(r,'cover');return true;
  }
  const mark=forgeBuoys.inbound[s.section],prior=r.playerPos||flight.pos;
  if(segmentGap(prior,flight.pos,mark)<145){
   if(s.section===0)queueFlightOrders(r,'heat','yardEcho');
   if(s.section+1===forgeBuoys.inbound.length){queueFlightOrders(r,'yardFarLip','hull','attack');kesselPhase('attack')}
   else{s.section++;selectExpedition();save()}
  }
 }
 r.playerPos=flight.pos.slice();
 playFlightOrders(r,kesselFlightTalk);
 if(r.departureFadeAt==null&&r.heard.includes('yardMeters'))r.departureFadeAt=r.clock;
 return approaching;
}

const forgeYardWatch=[
 ['flag','IDS Pendulum',[-24059,-500,-45620],0],
 ['flag','IDS Tidemark',[-24059,500,-43620],-Math.PI/2],
 ['flag','IDS Ironsand',[-24059,500,-47620],-Math.PI/2],
 ['cruiser','IDS Reed',[-23059,0,-45620],0],
 ['cruiser','IDS Shuttle',[-24059,500,-45620],0],
 ['cruiser','IDS Bobbin',[-25059,0,-45620],0],
 ['gunboat','North picket',[-23059,-500,-47620],-Math.PI/2],
 ['gunboat','Far picket',[-25059,-500,-47620],-Math.PI/2],
 ['gunboat','Inner picket',[-23059,-500,-43620],-Math.PI/2],
 ['gunboat','Channel picket',[-25059,-500,-43620],-Math.PI/2]
];
const forgeWatchTimes={flag:25,cruiser:30,gunboat:35};
// The third flight's right wing crosses the second leader's launch point.
const forgeInterceptorOrigins=[[-22023,100,-45781],[-22023,100,-45681],[-22123,160,-45781],[-22023,200,-45781]];
function forgePrototype(i,berth){
 fitForgeCouplings(i,berth);
 const inverted=berth.orientation[1]!==0;
 kesselActor('prototype'+i,'Experimental battleship '+(i+1),39,berth.hull,3250,{foe:true,capital:true,kesselHull:true,r:71,scale:48,shield:420,yaw:inverted?Math.PI:0,roll:inverted?Math.PI:0});
}
function buildForgeGuard(s){
 const r=s.forgeSortie,ready=['attack','outbound','open'].includes(s.phase);
 if(r.clock>=5||ready)for(const [i,berth] of loadedPrototypeBerths())forgePrototype(i,berth);
 for(const [i,[kind,name,pos,yaw]] of forgeYardWatch.entries()){
  if(r.clock<forgeWatchTimes[kind]&&!ready)continue;
  const flagship=kind==='flag',gunboat=kind==='gunboat';
  kesselActor('forgeWatch'+i,name,flagship?36:37,pos,flagship?6200:gunboat?1550:2450,{
   forgeWatch:kind,foe:true,capital:true,kesselCapital:true,gunboat,veilFlagship:flagship,vesselClass:'Directorate '+(flagship?'battleship':kind),
   r:flagship?173:gunboat?60:88,scale:flagship?68:gunboat?25:43,gunIndex:reliefGunIndex(true),yaw
  });
 }
 for(const [wave,pos] of forgeInterceptorOrigins.entries())if(r.reserves?.[wave]){
  for(let i=0;i<3;i++)kesselActor('forgeInterceptor'+wave+'/'+i,'Shipyard interceptor '+(wave*3+i+1),15,V.add(pos,[i===0?0:i===1?-100:100,0,i?90:0]),230,{foe:true,forgeInterceptor:wave,passSlot:i,gunIndex:8,yaw:Math.PI});
 }
}
function updateForgeReserves(s){
 const r=s.forgeSortie;
 if(s.phase!=='attack'&&s.phase!=='outbound')return;
 const casualties=s.lost.length;if(r.counted===casualties)return;r.counted=casualties;
 const losses={flag:0,cruiser:0,gunboat:0};let prototypes=0;
 for(const role of s.lost){
  if(role.startsWith('prototype'))prototypes++;
  if(role.startsWith('forgeWatch'))losses[forgeYardWatch[Number(role.slice(10))][0]]++;
 }
 const triggers=[prototypes>=1,losses.cruiser>=2,losses.gunboat>=2,losses.flag>=1];
 r.reserves??=[false,false,false,false];let spawned=false;
 for(let i=0;i<4;i++)if(triggers[i]&&!r.reserves[i]){r.reserves[i]=true;spawned=true}
 if(spawned){buildForgeGuard(s);save()}
}
function moveForgeGuard(e,s,dt){
 if(e.forgeWatch){
  if(s.phase==='attack'||s.phase==='outbound'){
   const candidates=expeditionShips().filter(q=>!q.expeditionFoe&&!q.docked);
   const enemy=nearest([...candidates,flight],e.pos);
   if(enemy&&dist(enemy.pos,e.pos)<2200)updateDefenseBattery(e,enemy,dt);
  }
  return true;
 }
 if(e.forgeInterceptor!=null){
  const target=e.passSlot===1?expeditionShip('otto')||flight:flight;
  if(dist(e.pos,target.pos)>700){flyForgeInterceptor(e,target.pos,dt,true);return true}
 }
 return false;
}
function flyForgeInterceptor(e,destination,dt,closing=false){
 // Multiple three-ship reserves pursue the same two targets. Keep
 // their separate lines through the transition into a firing pass.
 const start=e.pos,side=e.passSlot===0?-1:1;
 const mark=V.add(destination,[0,side*(32+e.forgeInterceptor*21),0]);
 if(closing)steerPatrol(e,mark,350,dt);
 else flyCombatPass(e,mark,dt,e.passSlot);
 // Brake only the component closing on another attacker or moored
 // hull. Leave the transverse thrust available to clear its flank.
 for(const other of flightActors()){
  if(!other.expeditionRole||other.dead||other===e)continue;
  const clearance=other.capital?trafficClearance(other)+25:other.r+e.r+12;
  const gap=dist(start,other.pos);
  if(gap>clearance+135)continue;
  const axis=gap>1e-6?V.mul(V.sub(start,other.pos),1/gap):[0,side,0];
  const inward=V.dot(e.vel,axis),limit=(clearance-gap)*3;
  if(inward<limit)e.vel=V.add(e.vel,V.mul(axis,limit-inward));
 }
 e.pos=V.add(start,V.mul(e.vel,dt));
}
function forgeDepartureBroadcast(s){return flight?.launchFeed==='Riveter'&&forgeFeedAvailable(s)}
function forgeFeedAvailable(s){
 const r=s?.forgeSortie;
 return !!(r&&!r.cameraSkipped&&s.phase==='survey'&&r.clock>=2&&r.clock<Math.min(55,(r.departureFadeAt??Infinity)+2)&&flight.autoMode==='formation'&&getE(flight.auto)===expeditionShip('otto'));
}
function forgeDepartureCamera(s,chase){
 const r=s.forgeSortie,lead=expeditionShip('otto'),side=V.basis(lead.yaw,lead.pitch,lead.roll);
 const t=clamp((r.clock-2)/45,0,1),eye=mountToWorld([48+32*t,14+8*t,-94+140*t],lead.pos,side,1);
 const at=mountToWorld([-20,-4,-26],lead.pos,side,1);
 const mix=smoothStep(clamp((r.clock-2)/1.6,0,1))*smoothStep(clamp((Math.min(55,(r.departureFadeAt??Infinity)+2)-r.clock)/2,0,1));
 return blendCamera(chase,lookAt(eye,at,.84),mix);
}

const pressFlightNames=['Rika Mohn','Jens Palm','Ira Voigt','Lea Brand','Niko Stern'];
// A lost fighter stops answering Anja. Its pilot can still reach the ferry.
// Share the pressure bridge's real tow, air clock and cockpit range indicators.
function releasePressPod(e){
 const slot=e.passSlot;
 if(e.expeditionRole!=='rebel'+slot||!pressFlightNames[slot])return;
 const crew=p.mission.yardPatients??=[];
 if(crew.some(w=>w.pressSlot===slot))return;
 const name=pressFlightNames[slot].split(' ')[1],side=slot%2?1:-1;
 crew.push({pressSlot:slot,name,state:'adrift',oxygen:90,
  pos:V.add(e.pos,[0,e.r+8,0]),vel:V.add(V.mul(e.vel,.035),[side*2,1.4,0])});
 spawnYardPods();
 notify('Press '+(slot+1)+' · '+name+' ejected. Tractor within '+displayDistance(tractorReach)+' · 90 s air');
}
function closePressWatch(){
 const crew=p.mission.yardPatients;
 if(!crew?.some(w=>w.pressSlot!=null))return;
 const aboard=crew.filter(w=>w.state==='aboard'&&w.pressSlot!=null).map(w=>w.pressSlot);
 (p.amberWatches??={}).aboard=aboard;
 delete p.mission.yardPatients;
 log(aboard.length?'Forge Vale · Across with Otto and '+aboard.map(i=>pressFlightNames[i]).join(', ')+'.':
  'Forge Vale · Otto and I crossed alone. I left the other arrival times blank.');
}
const pressLossOrders=[[2,15,'pressThreeGone'],[3,30,'pressFourGone'],[4,40,'pressFiveGone'],[0,45,'pressOneGone'],[1,55,'pressTwoGone']];
const forgeOppositeSlip={3:5,4:9,5:3,6:7,7:6,9:4};
const forgeBlastOrder={3:[7,4,9,6],4:[3,6,7,5],5:[9,6,7,4],6:[5,4,9,3],7:[9,3,5,4],9:[7,5,3,6]};
function forgeCheckpoint(s){
 save();s.forgeCheckpoint=JSON.parse(JSON.stringify(p,(key,value)=>key==='forgeCheckpoint'?undefined:value));save();
}
function loseForgeSortie(r,reason){
 r.failed=reason;flight.auto=null;flight.throttle=0;flight.cruise=false;save();mode='dead';deathPage();
}
function forgeHullDamage(e,s,kind,point,priorHull,shield,playerCredit){
 const r=s.forgeSortie;
 if(r.legacyStrike||kind==='yard-fuse')return;
 if(e.expeditionRole==='otto'||e.expeditionRole==='anja'){e.health=Math.max(e.health,e.maxHealth*.5);return}
 if(e.expeditionRole?.startsWith('rebel')){e.health=Math.max(e.health,e.maxHealth*.01);return}
 if(!e.kesselHull)return;
 const slip=Number(e.expeditionRole.slice(9))+1;
 if(s.phase!=='attack'||r.firstSlip&&r.firstSlip!==slip){e.health=Math.max(e.health,e.maxHealth*.99);return}
 // A rescue may take Rook closer to a different slip. N should return
 // to the active attack unless the pilot engages a new hull.
 if(playerCredit&&(shield>e.shield||priorHull>e.health))r.engagedHull=e.expeditionRole;
 // Only stamp a direct hit on exposed plating. A shield intersection
 // can be tens of metres away from the actual surface.
 if(point&&shield<=0&&priorHull>e.health){
  const delta=V.sub(point,e.pos);
  e.forgeScorch={local:V.basis(e.yaw,e.pitch,e.roll).map(axis=>V.dot(axis,delta)/e.scale),at:r.clock};
 }
 if(e.health<=e.maxHealth*.1&&!r.firstSlip){r.firstSlip=slip;r.firstLossAt=r.clock;e.health=0}
}
function detonateForgeShip(role){
 const e=expeditionShip(role);if(!e)return;
 e.shield=0;hurt(e,e.maxHealth+100,0,'yard-fuse',false);
}
function ruinForgeSlip(number,blast=true){
 if((p.forgeRuinedSlips??=[]).includes(number))return;
 p.forgeRuinedSlips.push(number);
 const r=p.mission?.expeditionState?.forgeSortie;
 if(blast&&r)(r.breakTimes??={})[number]=r.clock;
 const center=forgeSlips[number-1].frame;
 if(blast){effect3D('detonation',center,155);soundAt('explosion',center,{size:155})}
 for(const e of world)if(e.forgeSlip===number)damageForgeGirder(e);
}
function damageForgeGirder(e){
 if(e.slipMember==='cross'||e.slipMember==='aft'){e.forgeBroken=e.dead=true;return}
 const r=p.mission?.expeditionState?.forgeSortie,at=r?.breakTimes?.[e.forgeSlip];
 const fraction=at==null?1:clamp((r.clock-at)/2.35,0,1);
 e.forgeMoving=fraction<1;e.forgeBroken=true;
 // One impulse at the cross-member, followed by a damped stop as the
 // stays take up the strain. Use the same clock on Continue.
 const u=1-(1-fraction)**3*Math.cos(3.65*fraction);
 const tower=e.slipMember==='tower',sign=e.forgeSlip%2?1:-1;
 e.roll=sign*(tower?.64:.15)*u;e.pitch=(tower?.24:-.17)*u;
 const foot=e.originalFoot??=e.pos;
 if(!tower){e.pos=V.add(foot,[0,-9*u,0]);return}
 const rail=V.add(foot,[0,-34-9*u,-72]);
 const pivot=mountToWorld([0,3,72],rail,V.basis(0,-.17*u,sign*.15*u),1);
 e.pos=mountToWorld([0,31,0],pivot,V.basis(0,e.pitch,e.roll),1);
 const role='prototype'+(e.forgeSlip-1);
 for(const socket of world)if(socket.forgeSocket===role&&dist(socket.foot,foot)<.01)foldForgeSocket(socket,e);
}
function foldForgeSocket(socket,tower){
 const axes=V.basis(0,tower.pitch,tower.roll);
 const rotate=point=>mountToWorld(V.sub(point,socket.foot),tower.pos,axes,1);
 const arm=socket.originalArm??={axis:V.basis(socket.yaw,socket.pitch)[2],full:socket.full,park:socket.park};
 const direction=mountToWorld(arm.axis,[0,0,0],axes,1);
 socket.yaw=Math.atan2(direction[0],direction[2]);
 socket.pitch=Math.asin(clamp(direction[1],-1,1));
 socket.full=rotate(arm.full);socket.park=rotate(arm.park);
 socket.pos=V.mix(socket.park,socket.full,smoothStep(socket.ramExtension));
 socket.forgeBroken=true;
}
function forgeChain(s){
 const r=s.forgeSortie,first=r.impactSlip,elapsed=r.clock-r.impactAt,order=forgeBlastOrder[first];
 const sequence=[[first,2],[order[0],4],[order[1],4],[order[2],6],[order[3],6]];
 for(const [number,delay] of sequence){
  if(elapsed>=delay)detonateForgeShip('prototype'+(number-1));
  if(elapsed>=delay+2)ruinForgeSlip(number);
 }
 p.kesselShipsDestroyed=6-kesselTargets('prototype').length;
}
function forgeWatchSlot(e){
 return e.expeditionRole==='otto'||e.expeditionRole==='anja'||e.passSlot===0?0:e.passSlot<=2?1:2;
}
function forgeWingTarget(e){
 return expeditionShip('forgeWatch'+forgeWatchSlot(e))||nearest(expeditionHostiles().filter(q=>!q.kesselHull),e.pos);
}
// Stay outside the flagship's 283 m fitted envelope even on the closest
// sweep. Keep that firing lane when a reserve replaces the first target.
function strafeForgeWatch(e,enemy,r,dt){
 const level=e.expeditionRole==='otto'?0:e.expeditionRole==='anja'?-150:e.passSlot%2?-130:130;
 const t=r.clock*.54+level*.016;
 const anchor=forgeYardWatch[forgeWatchSlot(e)][2];
 const station=V.add(anchor,[440+115*Math.cos(t),level,250*Math.sin(t)]);
 const offset=V.sub(station,e.pos),gap=V.len(offset);
 const speed=Math.min(245,2*gap)*(e.slow?.25:1);
 e.vel=V.mix(e.vel,V.mul(V.unit(offset),speed),1-Math.exp(-dt*3.2));
 e.pos=V.add(e.pos,V.mul(e.vel,dt));
 const axis=V.unit(V.sub(enemy?.pos||anchor,e.pos));
 // Bank into the turn on the outward leg. Bring the guns to bear
 // again as the ship turns back toward the flagship.
 alignWingSlot(e,dt,Math.max(gap-160,-90*Math.sin(t)),[null,null,axis]);
 e.slow=Math.max(0,(e.slow||0)-dt);
 if(!enemy||dist(enemy.pos,e.pos)>630)return;
 prepareNpc(e);e.cruise=false;e.fire-=dt;
 updateNpcEquipment(e,axis,dt,enemy);
 fireCombatSalvo(e,enemy.pos,enemy,dt);
}
function moveForgeStrike(e,s,dt){
 const r=s.forgeSortie,role=e.expeditionRole;
 if(r.legacyStrike)return false;
 if(role==='anja'&&r.finalRun){
  const dest=forgeSlips[r.impactSlip-1].hull;
  const gap=dist(e.pos,dest);
  // Cross below the picket ships, then climb beside the gantry before
  // turning in. On the last leg stop at the plating, not the hull centre.
  const route=[[dest[0],-880,dest[2]+380],[dest[0],-195,dest[2]+380]];
  const leg=r.riveterLeg??0;
  if(leg<route.length&&gap>165){
   if(steerPatrol(e,route[leg],380,dt))r.riveterLeg=leg+1;
   return true;
  }
  if(gap<800)queueFlightOrders(r,'pressGoodbye');
  const ship=expeditionShip('prototype'+(r.impactSlip-1));
  const hit=ship&&gap>16&&gap<170&&orientedMeshContact(vesselHullMesh(ship),dest,V.basis(ship.yaw,ship.pitch,ship.roll),ship.scale,e.pos,V.unit(V.sub(dest,e.pos)),gap);
  const remaining=hit?hit.distance-e.r:gap-16;
  if(remaining>.1)steerPatrol(e,dest,Math.min(380,24+gap*.8,remaining/dt),dt);
  else e.vel=[0,0,0];
  if(remaining<=.1&&r.heard.includes('pressGoodbye')&&r.impactAt==null){
   r.impactAt=r.clock;p.kesselAnjaLost=true;detonateForgeShip('anja');queueFlightOrders(r,'pressCopy','walk');save();
  }
  return true;
 }
 if(role==='otto'&&(s.phase==='outbound'||s.phase==='open')){
  if(r.impactAt==null){steerPatrol(e,[-23500,-265,-46200],185,dt);return true}
  const points=forgeBuoys.outbound,index=r.ottoExit??0;
  if(index<points.length){if(steerPatrol(e,V.add(points[index],[0,-48,0]),183,dt))r.ottoExit=index+1}
  else steerPatrol(e,V.add(forgeEscapeHole().pos,[0,-115,0]),190,dt);
  return true;
 }
 if(Object.hasOwn(forgeEntryDelays,role)&&r.pilots[role]?.clear&&s.phase==='attack'){
  strafeForgeWatch(e,forgeWingTarget(e),r,dt);
  return true;
 }
 return false;
}
function updateForgeStrike(s,dt){
 const r=s.forgeSortie;
 if(p.mission.yardPatients)updateYardPods(dt,false);
 for(const role of s.lost)if(role.startsWith('prototype'))releaseForgeSocket(role,dt);
 if(r.firstLossAt!=null&&r.clock-r.firstLossAt>=1)ruinForgeSlip(r.firstSlip);
 if(r.impactAt!=null)forgeChain(s);
 if(r.breakTimes)for(const e of world)if(e.forgeMoving)damageForgeGirder(e);
 if(s.phase==='attack'){
  if(r.stagedAt!=null&&dist(flight.pos,expeditionShip('otto').pos)>6000){loseForgeSortie(r,'cover');return}
  if(!r.battleAt&&r.pilots.otto?.mark>=forgeBuoys.inbound.length)r.battleAt=r.clock;
  if(r.battleAt==null)return;
  for(const [slot,delay,cue] of pressLossOrders){
   const role='rebel'+slot;if(s.lost.includes(role)||r.clock-r.battleAt<delay)continue;
   queueFlightOrders(r,cue);
   if(r.heard.includes(cue))detonateForgeShip(role);
  }
  if(!pressLossOrders.every(([slot])=>s.lost.includes('rebel'+slot)))return;
  queueFlightOrders(r,'pressSilent');
  if(!r.firstSlip)return;
  r.decisionAt??=r.clock;
  if(r.clock-r.decisionAt>=7)queueFlightOrders(r,'pressAnswer','stay');
  if(!r.heard.includes('stay'))return;
  r.finalRun=true;r.impactSlip=forgeOppositeSlip[r.firstSlip];p.kesselShipTotal=6;p.kesselRearguard=false;
  s.section=0;kesselPhase('outbound');return;
 }
 if(s.phase==='outbound'){
  const point=forgeBuoys.outbound[s.section];
  if(dist(flight.pos,point)<150){
   if(s.section+1<forgeBuoys.outbound.length){s.section++;selectExpedition();save()}
   else r.exitSurveyed=true;
  }
  if(r.exitSurveyed&&r.impactAt!=null&&r.clock-r.impactAt>=8){
   kesselPhase('open');queueFlightOrders(r,'jump');log('Forge Vale · the six prototypes were destroyed. Anja’s drawings are aboard.');save();
  }
 }else if(s.phase==='open'){
  const hole=forgeEscapeHole(),gap=dist(flight.pos,hole.pos);
  if(r.waiting&&dist(expeditionShip('otto').pos,hole.pos)<=hole.r+900){
   delete r.waiting;if(gap<fieldRange(hole))maneuver('dock',hole);save();
  }
  if(gap<100)r.exitCommitted=true;
  if(gap<1000&&r.atHole==null){r.atHole=r.clock;save()}
  if(r.atHole!=null&&!r.exitCommitted&&r.clock-r.atHole>=30)queueFlightOrders(r,'exit');
  if(r.atHole!=null&&!r.exitCommitted&&r.clock-r.atHole>=65)loseForgeSortie(r,'late');
 }
}
