'use strict';

const frostlineHackSeconds=50;
const frostlineGateTimes={fenceChallenge:8.8,fenceReply:6.48,fenceBreak:5.60,fenceGlass:6.08,fenceGuns:8.48,
 fenceWire:7.12,codes:8.08,fenceDigits:6.88,fenceCover:4.56,accepted:4.56};
function placeFrostlinePlatforms(s){
 for(const [slot,fix] of [[79077,0,12058],[79435,0,13600]].entries()){
  const saved=p.frostlinePlatforms?.[slot],role='gatePlatform'+slot;
  if(saved?.down||s?.lost.includes(role))continue;
  const post=world.find(e=>e.frostlinePlatform===slot&&!e.dead);
  if(post&&(!s||post.expeditionRole))continue;
  const name='Frostline gate platform '+(slot+1),pos=slateSurveyPoint(...fix);
  const gear={vesselClass:'Gate platform',frostlinePlatform:slot,arrayInstallation:true,yardBattery:true,structure:true,r:22,scale:11,
   faction:'Liberty Navy',gunIndex:reliefGunIndex(true),shield:140,...saved};
  if(!s)add('traffic',name,pos,{...gear,model:0,health:saved?.health??420,maxHealth:420});
  else{
   if(post)world=world.filter(e=>e!==post);
   rescueActor(role,name,0,pos,420,true,{...gear,blockadeFoe:true,frostlineGuard:true});
  }
 }
}
function buildFrostlineWatch(s){
 const r=s.vigilArray,slots=[...badlandsSlots,[-135,0,40]],light=selvedgeLoadout(false);
 const pulse=U.guns.findIndex(g=>g.name==='Ghost Current'),turret=U.guns.findIndex(g=>g.name==='Registry Light');
 const heavy={...selvedgeLoadout(true),vesselClass:'Trials fighter',gunIndex:pulse,gunLoadout:Array(4).fill(pulse),turretIndex:turret,launcherIndex:null,missileStock:0,torpedoStock:0};
 const guard=surveyFormation([79750,100,13012],[.75,0,.75,0]),test=surveyFormation([78051,319,13230],[-.35,0,.85,0]);
 const reserve=surveyFormation([76445,0,13765],[.7,0,-.7,0]);
 function wing(prefix,name,count,formation,gear,health,first=0){
  for(let i=0;i<count;i++)rescueActor(prefix+(first+i),name+' '+(first+i+1),U.ships[gear.hullIndex].model,formation.position(slots[i]),health,true,
   {...gear,frostlineGuard:true,gateOriginal:prefix!=='gatewing',passSlot:first+i,yaw:formation.yaw,pitch:formation.pitch});
 }
 wing('gateWatch','Frostline gate watch',2,guard,light,235);
 wing('prototype','Directorate trials flight',6,test,heavy,350);
 if(r.hackAt!=null)wing('gatewing','Frostline relief',4,reserve,light,235);
 if(r.secondRelief)wing('gatewing','Frostline relief',4,reserve,light,235,4);
 placeFrostlinePlatforms(s);
}

// The hack's opening transmission is sent immediately. Its other three lines
// are replies keyed to the previous recording. An independent due transmission
// can take the next free radio slot without interrupting the current speaker.
function queueFrostlineBattleCall(r,key){
 if(r.heard.includes(key)||r.calls.includes(key))return;
 // The head has already been released to the radio, including across Continue.
 const next=r.calls.findIndex((k,i)=>i>0&&['codes','fenceDigits','fenceCover'].includes(k));
 r.calls.splice(next<0?r.calls.length:next,0,key);
}

function updateFrostlineWatch(s,dt){
 const r=s.vigilArray;r.clock+=dt;
 const cruiser=expeditionShip('strider');
 if(cruiser&&dist(cruiser.pos,rescueGate().pos)<=12000)r.inRange=true;
 const transmitter=role=>{const e=expeditionShip(role);return e&&!e.docked};
 const defending=s.phase==='prototypes';
 const defeated=defending&&r.inRange&&!expeditionShips().some(e=>e.gateOriginal);
 if(defending&&!r.sentryCalled){
  r.sentryCalled=true;
  if(transmitter('gateWatch0'))queueFlightOrders(r,'fenceChallenge');
 }
 // Old saves queued both replies before the originating recording finished.
 if(!r.heard.includes('fenceChallenge')&&r.calls.includes('fenceReply'))r.calls=r.calls.filter(k=>k!=='fenceReply');
 if(!r.heard.includes('fenceGlass')&&r.calls.includes('fenceGuns'))r.calls=r.calls.filter(k=>k!=='fenceGuns');
 // The sentry's completed transmission arms Kade's ten-second order.
 // Clearing the defenders starts the hack but does not cancel this timer.
 if(r.challengeEnded!=null&&!r.attackCalled&&r.clock-r.challengeEnded>=10){
  r.attackCalled=true;
  if(transmitter('kade'))queueFrostlineBattleCall(r,'fenceBreak');
 }
 if(r.heard.includes('fenceBreak')&&r.breakAt==null){
  r.breakAt=r.clock;r.prototypeWarningDue=r.clock+7;
 }
 // Older saves kept the two trigger times but no explicit timer. A clearance
 // before the attack order cannot deactivate a timer that has yet to be armed.
 if(r.breakAt!=null&&!Object.hasOwn(r,'prototypeWarningDue')){
  r.prototypeWarningDue=r.hackAt==null||r.breakAt>r.hackAt?r.breakAt+7:null;
 }
 if(defeated&&r.prototypeWarningDue!=null)r.prototypeWarningDue=null;
 if(r.prototypeWarningDue!=null&&r.clock>=r.prototypeWarningDue){
  r.prototypeWarningDue=null;if(transmitter('kade'))queueFrostlineBattleCall(r,'fenceGlass');
 }
 if(defeated){
  r.hackAt=r.clock;queueFlightOrders(r,'fenceWire','codes','fenceDigits','fenceCover');rescuePhase('codes');
 }
 if(r.hackAt!=null){
  if(!r.secondRelief&&[0,1,2,3].every(i=>s.lost.includes('gatewing'+i))){
   r.secondRelief=true;buildFrostlineWatch(s);
   // The last casualty in the first wave handed the objective to Kade.
   // Point N at the reinforcements without breaking the pilot's own lock.
   if(s.phase==='codes'&&r.unlockedAt==null)selectExpedition(true);
   save();
  }
  // Ward can be waiting behind two recordings when the last relief
  // fighter falls. Retire his warning and Kade's answer as a pair, but
  // finish a conversation already on the air or resuming on Continue.
  if(r.secondRelief&&r.calls.includes('fenceDigits')&&
     r.orderRecording?.key!=='fenceDigits'&&!(radio?.orderBook===r&&radio.flightOrder==='fenceDigits')&&
     [4,5,6,7].every(i=>s.lost.includes('gatewing'+i))){
   r.calls=r.calls.filter(key=>key!=='fenceDigits'&&key!=='fenceCover');
  }
  if(r.clock-r.hackAt>=frostlineHackSeconds){r.unlockedAt??=r.clock;queueFlightOrders(r,'accepted')}
 }
 playFlightOrders(r,rescueTalk,frostlineGateTimes);
 // com_0470 still arms the ten-second timer if the second sentry cannot reply.
 if(r.heard.includes('fenceChallenge')&&r.challengeEnded==null){
  r.challengeEnded=r.clock;
  if(transmitter('gateWatch1')){queueFrostlineBattleCall(r,'fenceReply');playFlightOrders(r,rescueTalk,frostlineGateTimes)}
 }
 // com_0490 is independent of d_protos. Wait for Kade's recording to end
 // before sending Greyfin, even if another call has since taken the channel.
 if(r.heard.includes('fenceGlass')&&!r.warningReplyChecked){
  r.warningReplyChecked=true;
  if(transmitter('strider')){queueFrostlineBattleCall(r,'fenceGuns');playFlightOrders(r,rescueTalk,frostlineGateTimes)}
 }
 updateFrostlineRecall(s);
 if(s.phase==='codes'&&r.heard.includes('accepted')){
  const enter=r.requested&&inInteractionRange(rescueGate(),flight.pos);
  delete r.requested;
  rescuePhase('open');
  if(enter)maneuver('dock',rescueGate());
 }
}

function holdFrostlineGate(s){
 if(s.phase==='open')return false;
 const r=s.vigilArray;
 if(s.phase==='codes'&&inInteractionRange(rescueGate(),flight.pos)){
  if(!r.requested)notify('Holding at the gate for Kade’s clearance.');
  r.requested=true;flight.auto=null;flight.cruise=false;flight.charge=0;flight.throttle=0;save();
 }else{flight.auto=null;notify(rescueOrders()[0])}
 return true;
}

function assembleFrostlineFlight(e,r,gate,dt){
 const role=e.expeditionRole,leader=expeditionShip('strider'),watch=expeditionShip('selvedge0');
 const axis=V.unit(V.sub(slateSurveyPoint(63990,150,18110),gate.pos));
 if(role==='kade'||role==='ward'){
  const point=V.add(gate.pos,V.mul(axis,1000));if(role==='ward')point[1]+=65;
  // The last few centimetres of correction can point away from the
  // aperture. Once on station, turn to face the chosen gate normal.
  if(steerPatrol(e,point,340,dt)){
   const toward=V.sub(gate.pos,e.pos);
   alignWingSlot(e,dt,0,[null,null,gateTravelAxis(gate,toward,toward)]);
  }
  return;
 }
 if(e.watchSlot!=null&&watch){
  if(e===watch)steerPatrol(e,V.add(gate.pos,V.mul(axis,800)),340,dt);
  else followWingSlot(e,dt,frostlineEscortOffset(e),watch);
  return;
 }
 if(!leader||r.clock-r.unlockedAt<4)return;
 if(e===leader)steerPatrol(e,V.add(gate.pos,V.mul(axis,1300)),200,dt);
 else followWingSlot(e,dt,frostlineEscortOffset(e),leader);
}

function frostlineGateTarget(e,s){
 if(e.frostlineGuard){
  if(!isHostile(e))return null;
  if(e.yardBattery)return expeditionShip(e.expeditionRole==='gatePlatform0'?'strider':'tender');
  // Four fighters can concentrate on Rook. The remaining pilots split between the escorts.
  if(e.expeditionRole.startsWith('prototype')&&e.passSlot>=2)return expeditionShip(['kade','ward','strider','tender'][e.passSlot-2]);
  if(e.expeditionRole.startsWith('gatewing')&&e.passSlot%4>=2)return expeditionShip(e.passSlot%4===2?'ward':'selvedge0');
  return null;
 }
 if(e.expeditionFoe||s.vigilArray.breakAt==null)return null;
 const targets=expeditionHostiles().filter(q=>q.frostlineGuard&&isHostile(q)&&(!q.yardBattery||e.capital));
 return targets.sort((a,b)=>dist(a.pos,e.pos)-dist(b.pos,e.pos))[0]||null;
}

function moveFrostlineWatch(e,s,dt){
 const start=e.pos,moved=steerFrostlineWatch(e,s,dt);
 // Long approaches are scripted. Close attacks go through the regular
 // weapons loop, which applies the same separation after the firing pass.
 if(moved&&e.pos!==start&&!e.structure&&!e.capital)clearFoldWing(e,start,dt,rescueGate());
 return moved;
}
function steerFrostlineWatch(e,s,dt){
 const r=s.vigilArray,role=e.expeditionRole,gate=rescueGate(),toGate=dist(gate.pos,e.pos);
 if(e.frostlineGuard){
  if(!isHostile(e)){e.vel=[0,0,0];return true}
  const target=frostlineGateTarget(e,s)||flight;
  if(e.yardBattery){if(dist(target.pos,e.pos)<=1200)updateDefenseBattery(e,target,dt);return true}
  if(e.gateOriginal&&r.breakAt==null){e.vel=[0,0,0];return true}
  if(toGate>2550||dist(target.pos,gate.pos)>3800){
   const post=V.add(gate.pos,V.mul(V.unit(V.sub(e.pos,gate.pos)),e.gateOriginal?1500:2200));
   steerPatrol(e,post,325,dt);return true;
  }
  if(dist(e.pos,target.pos)>850){steerPatrol(e,target.pos,315,dt);return true}
  releaseBadlandsMine(e,r);return false;
 }
 if(e.expeditionFoe)return null;
 if(r.unlockedAt!=null){assembleFrostlineFlight(e,r,gate,dt);return true}
 if(s.phase==='codes'&&role==='kade'||s.phase==='prototypes'&&r.breakAt!=null&&(role==='kade'||role==='ward')){
  if(role==='kade'){
   const standOff=s.phase==='codes'?900:1000;
   if(toGate>standOff){
    const outward=V.mul(V.sub(e.pos,gate.pos),1/toGate);
    steerPatrol(e,V.add(gate.pos,V.mul(outward,standOff)),360,dt);
   }else e.vel=[0,0,0];
  }else{
   const kade=expeditionShip('kade');if(!kade)return false;
   followWingSlot(e,dt,frostlineWingOffset(badlandsSlots[1]),kade);
  }
  const foe=frostlineGateTarget(e,s);
  if(foe){
   const aim=V.unit(V.sub(foe.pos,e.pos));
   prepareNpc(e);e.fire-=dt;
   updateNpcEquipment(e,aim,dt,foe);fireCombatSalvo(e,foe.pos,foe,dt);
  }
  return true;
 }
 if(r.breakAt==null||s.phase==='fence'){
  if(e.arrayEscort||e.rescueCapital)return moveFrostlineConvoy(e,s,dt);
  followWingSlot(e,dt,role==='kade'?[-45,0,-14]:[45,0,-14]);return true;
 }
 const target=frostlineGateTarget(e,s);
 if(e.rescueCapital){
  const offset=role==='strider'?0:205;
  const axis=V.unit(V.sub(slateSurveyPoint(63990,150,18110),gate.pos));
  const goal=V.add(V.add(gate.pos,V.mul(axis,1450)),[0,offset,0]);steerPatrol(e,goal,255,dt);
  if(target&&dist(e.pos,target.pos)<1300)updateDefenseBattery(e,target,dt);return true;
 }
 if(target){
  if(dist(e.pos,target.pos)>850){steerPatrol(e,target.pos,375,dt);return true}
  return false;
 }
 // Give the two flights separate recovery stations even when the
 // cruisers turn towards the gate and their frames overlap.
 const lead=expeditionShip('strider');
 if(!lead)return false;
 if(role==='kade'||role==='ward'){followWingSlot(e,dt,vigilEscortSlot(role));return true}
 const slot=e.watchSlot!=null?[(e.watchSlot-1.5)*58,-95,-180]:[((e.escortSlot??1)-1)*58,95,-210];
 followWingSlot(e,dt,slot,lead);return true;
}
