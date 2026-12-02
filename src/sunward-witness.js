'use strict';

const witnessRadio={
  hail:['Milo Rell','Rook, this is Milo Rell on the night lighter. We shared a bench on the Haven boat. You held the water cup for me because I couldn’t stop shaking.'],
  lists:['Milo Rell','I called two people who sat across from us. Both their rooms are empty. Somebody has been following my ship since I left the dock.'],
  meet:['Milo Rell','Meet me on Los Angeles. The old fish market has a place where they used to weigh the catch. I’ll have our half of the passenger ledger.'],
  arrest:['Shear One','Lighter pilot Milo Rell, secure your engines. Navy flight is taking custody of your vessel. Transmit your clearance now.'],
  plea:['Milo Rell','I’ve sent it twice. Rook, I can see their launch doors open. I’m sitting here with my engines cold.'],
  order:['Shear One','All sections, release on the marked lighter.'],
  silence:['Shear One','Independent pilot, this channel is closed. Continue to your destination. The operation is classified.'],
  saved:['Milo Rell','Their formation has broken. I can make the port from here. Keep the name from that ledger to yourself.']
};
function witnessState(){return p.mission.witness??={age:0,heard:0,ships:{},lost:[],volley:0}}
function witnessShip(key){return world.find(e=>e.witnessRole===key&&!e.dead)}
function witnessGate(){
  return world.find(e=>e.kind==='gate'&&e.destination==='New York')||world.find(e=>e.kind==='gate');
}
function witnessFlightPath(){
  const gate=witnessGate(),axis=V.unit(V.mul(gate.pos,-1)),side=V.unit(V.cross([0,1,0],axis));
  return {gate,axis,side,center:V.add(gate.pos,V.mul(axis,gate.r+380))};
}
function witnessActor(role,name,model,offset){
  const s=witnessState();if(s.lost.includes(role))return null;
  const existing=witnessShip(role);if(existing)return existing;
  const {center,side,axis}=witnessFlightPath(),origin=witnessShip('lighter')?.pos||center;
  const pos=V.add(origin,V.add(V.mul(side,offset[0]),V.add([0,offset[1],0],V.mul(axis,offset[2]))));
  const civilian=role==='lighter',health=civilian?95:175;
  return add('traffic',name,pos,{mission:true,witnessRole:role,model,scale:civilian?4.1:2.8,r:civilian?12:7,
    faction:civilian?'Universal Shipping':'Liberty Navy',vesselClass:civilian?'Civilian lighter':'Naval interception flight',health,maxHealth:health,shield:civilian?24:60,
    yaw:Math.atan2(axis[0],axis[2]),fire:0,...s.ships[role]});
}
function buildWitness(){
  const s=witnessState();
  const lighter=witnessActor('lighter','Milo Rell · night lighter',7,[70,18,50]);
  if(s.age>=28)for(let i=0;i<3;i++)witnessActor('navy'+i,['Shear One','Shear Two','Shear Three'][i],6,[(i-1)*75,70+i*18,500+i*58]);
  return lighter||witnessShip('navy0')||witnessGate();
}
function saveWitness(){
  const s=p.mission?.witness;if(!s||p.system!=='California'||step()?.kind!=='witness')return;
  for(const e of world)if(e.witnessRole&&!e.dead)s.ships[e.witnessRole]={pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,health:e.health,shield:e.shield};
}
function moveWitness(e,dt){
  const s=witnessState(),{center,side,axis}=witnessFlightPath(),civilian=e.witnessRole==='lighter';
  if(civilian){
    if(!s.started)return;
    if(s.age<30){followWingSlot(e,dt,[28,6,93]);return}
    // Rell complies with the order. Let his existing velocity bleed off.
    e.thrust=clamp(1-(s.age-30)/1.2,0,1);
    const damping=Math.exp(-1.3*dt);
    e.pos=V.add(e.pos,V.mul(e.vel,(1-damping)/1.3));e.vel=V.mul(e.vel,damping);
    e.roll*=damping;return;
  }
  const i=Number(e.witnessRole.slice(-1)),lighter=witnessShip('lighter'),at=lighter?.pos||center;
  steerPatrol(e,V.add(at,V.add(V.mul(side,(i-1)*34),V.add(V.mul(axis,82+i*11),[0,13+i*4,0]))),95,dt);
  if(lighter&&s.age>40){const aim=V.unit(V.sub(lighter.pos,e.pos));e.yaw=Math.atan2(aim[0],aim[2]);e.pitch=Math.asin(aim[1])}
}
function witnessLoss(e,playerCredit){
  if(!e.witnessRole||step()?.kind!=='witness')return false;
  if(e.witnessRole==='lighter'&&playerCredit){
    delete p.mission.witness;
    world=world.filter(q=>!q.witnessRole);bolts=bolts.filter(b=>!b.witnessVolley);
    buildStage(false);save();notify('Civilian lighter lost to your fire. Interception checkpoint restored.');return true;
  }
  if(e.witnessRole==='navy0')dropRellTurret(e);
  const s=witnessState();s.lost.push(e.witnessRole);delete s.ships[e.witnessRole];
  if(e.witnessRole==='lighter'){s.ending='silence';s.lastPosition=e.pos.slice();s.endAge=0}
  else if(s.lost.filter(role=>role.startsWith('navy')).length===3&&!s.ending){s.ending='saved';s.endAge=0}
  save();return true;
}
function witnessVolley(lighter){
  for(const e of world.filter(q=>q.witnessRole?.startsWith('navy')&&!q.dead)){
    const axis=V.unit(V.sub(lighter.pos,e.pos));
    launchBolt(V.add(e.pos,V.mul(axis,e.r+4)),V.mul(axis,115),{source:e.id,victim:lighter.id,who:'navy',track:3,speed:115,ttl:6,
      witnessVolley:true,damage:78,shieldDamage:78,weaponKind:'explosive',missileModel:true,missileKind:'missile',col:'#ffbd7d'});
  }
}
function updateWitness(dt){
  const s=witnessState(),contact=witnessShip('lighter');
  if(!s.started&&!s.ending){
    if(!contact||dist(flight.pos,contact.pos)>1600||transit)return;
    s.started=true;focusId=objectiveId=contact.id;
    if(flight.auto===contact.id){flight.auto=null;flight.autoMode=null}
    save();
  }
  s.age+=dt;
  if(s.ending){
    if(s.endAge===0)say(witnessRadio[s.ending][1],witnessRadio[s.ending][0],1);
    s.endAge+=dt;
    if(s.endAge<9)return;
    p.sunwardWitness=s.ending;
    log(s.ending==='saved'?'Sunward crossing · Milo Rell survived the interception.':'Sunward crossing · the Navy destroyed Milo Rell’s lighter after he sent his clearance.');
    for(const e of world.filter(q=>q.witnessRole&&!q.dead)){delete e.witnessRole;e.mission=false;e.routeDestination=world.find(port=>port.name==='Los Angeles')?.id}
    progressStage();return;
  }
  const calls=[[0,'hail'],[10,'lists'],[20,'meet'],[30,'arrest'],[40,'plea'],[49,'order']],next=calls[s.heard];
  if(next&&s.age>=next[0]){const [speaker,line]=witnessRadio[next[1]];say(line,speaker,1);s.heard++;save()}
  if(s.age>=28&&!s.shipsLaunched){s.shipsLaunched=true;buildWitness();save()}
  if(s.age>=54&&contact&&s.age>=s.volley){witnessVolley(contact);s.volley=s.age+6;save()}
}

function witnessCameraActive(){
  const s=p?.mission?.witness;
  return step()?.kind==='witness'&&p.system==='California'&&s?.started&&!s.manualCamera&&s.age>=28&&
    !!(witnessShip('lighter')||s.lastPosition);
}
function witnessCamera(chase){
  const s=witnessState(),position=witnessShip('lighter')?.pos||s.lastPosition,{side,axis}=witnessFlightPath();
  const sweep=clamp((s.age-28)/32,0,1);
  const eye=V.add(position,V.add(V.mul(axis,-45+7*sweep),V.add(V.mul(side,28+6*sweep),[0,12+sweep*3,0])));
  const shot=lookAt(eye,V.add(position,V.mul(axis,22)),.90);
  const enter=smoothStep(clamp((s.age-28)/2.4,0,1)),leave=s.ending?smoothStep(clamp((9-s.endAge)/2.4,0,1)):1;
  return blendCamera(chase,shot,enter*leave);
}

function dropRellTurret(leader){
 if(p.rellTurret)return;
 p.rellTurret={pos:mountToWorld([50,0,0],leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1)};
 restoreRellTurret();
}
function restoreRellTurret(){
 const record=p.rellTurret;
 if(!record||record.recovered||p.system!=='California'||world.some(e=>e.rellTurret&&!e.dead))return;
 const index=U.guns.findIndex(g=>g.name==='Rell’s Rebuttal');
 equipmentCanister(index,record.pos).rellTurret=true;
}
