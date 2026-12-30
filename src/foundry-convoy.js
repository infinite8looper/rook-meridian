'use strict';

const foundryDialogue={
  roll:['Alder','Roll call. Alder, Rowan, Larch. Second watch, take the board.'],
  switch:['Alder','Larch is coupled. You can let go of the switch now, Iona.'],
  latch:['Iona','Three green, Captain. Rowan, your aft latch is sticking again. I can hear it through the deck.'],
  tow:['Iona','I pulled that switch once before the last boat was in. I can hold it a few more seconds.'],
  land:['Alder','Alder, Rowan, Larch. That’s everyone. We can see the landing lights.'],
  lostRowan:['Alder','Rowan, come in. Rowan? Iona, write down her last fix.'],
  lostLarch:['Alder','Lost the light on Larch. Mark the position for the rescue boats.'],
  shortFlight:['Ward','Second flight coming in behind us. Rook, cover the Alder until she reaches the ring.'],
  shortArrival:['Alder','Foundry Control, we have your lights. I have a last known position for the rescue boats. Are you ready to copy?'],
  payment:['Ward','You held up your end, Captain. Sending the hazard payment.'],
  terms:['Elias Rook','Hazard payment? Ellis, what exactly did I sign on for?']
};

function foundryRadio(cue){
  const [speaker,line]=foundryDialogue[cue];
  say(line,speaker);
}

const foundryFreighters = [
  {name:'USV Alder', model:33, side:0, aft:0},
  {name:'USV Rowan', model:32, side:-36, aft:71},
  {name:'USV Larch', model:7, side:39, aft:99}
];
const currentFoundryRevision=6,foundryTransportHull=450;
// Distance upstream of ring 34 where the 33–34 lane first enters the
// 2,000 m encounter sphere around (28465, 165, -64500).
const foundryAmbushRange=8672.51,foundryHoldingRange=2200;
const foundryApproachSpeed=49,foundryBraking=10;
// Time and distance under constant braking, preceded by ordinary thrust.
function foundryTimeToHold(remaining){
  const brakingDistance=foundryApproachSpeed**2/(2*foundryBraking);
  return remaining>brakingDistance
    ?(remaining-brakingDistance)/foundryApproachSpeed+foundryApproachSpeed/foundryBraking
    :Math.sqrt(2*Math.max(0,remaining)/foundryBraking);
}
// Offsets from the lead transport in the retail lane-disruption checkpoint.
const foundryRogueFixes=[
  [927,378,-1087],[-1963,28,-307],[1607,278,-107],
  [-928,128,-1097],[1540,225,279],[255,-175,-1456]
];
const foundryPursuitBearings=[[25,2400],[330,2500],[95,2600],[40,3000],[115,2500],[0,2700]];

function foundryRings(){
  const route='Fort Bush → Pittsburgh';
  const terminal=gridRing([route,0]);
  if(terminal)return [terminal,getE(terminal.gridRings[4])];
  return world.filter(e=>e.laneRoute===route&&e.name.startsWith(route)).sort((a,b)=>a.laneLeg-b.laneLeg);
}

function foundryPose(leader,pos,axis,speed=0){
  const right=V.unit(V.cross([0,1,0],axis));
  for(const ship of leader.freighters){
    const slot=foundryFreighters[ship.freightSlot];
    ship.pos=V.add(pos,V.add(V.mul(right,slot.side),V.mul(axis,-slot.aft)));
    ship.vel=V.mul(axis,speed);
    ship.yaw=Math.atan2(axis[0],axis[2]);ship.pitch=Math.asin(clamp(axis[1],-1,1));
  }
}

function foundryState(stage,first,relay,escapeRing){
  const m=p.mission,state=m.convoy??={};
  if(!state.hulls){
    const initial=state.hull==null?foundryTransportHull:150;
    state.hullCapacity=initial;
    state.hulls=foundryFreighters.map((_,i)=>i===0?state.hull??initial:initial);
    if(stage.kind==='escort'&&state.meters>0){
      const delta=V.sub(relay.pos,first.pos);
      state.pos=V.add(first.pos,V.mul(V.unit(delta),Math.min(state.meters,V.len(delta))));
    }
  }
  if(state.hullCapacity!==foundryTransportHull){
    const factor=foundryTransportHull/(state.hullCapacity||150);
    state.hulls=state.hulls.map(h=>h*factor);
    if(state.checkpoint)state.checkpoint=state.checkpoint.map(h=>h*factor);
    state.hullCapacity=foundryTransportHull;
  }
  if(state.stage!==stage.kind){
    state.stage=stage.kind;
    state.checkpoint=state.hulls.slice();
    state.checkpointBreakups={...state.breakups};
    state.checkpointWrecks=Object.keys(p.foundryWrecks||{});
    state.checkpointRowanHits=state.rowanHits||0;
    state.leg=stage.kind==='escape'?1:0;
    state.phase=stage.kind==='escort'?'form':stage.kind==='kill'?'jam':'evade';
    if(stage.kind==='escape'&&m.foundryRevision>=6&&first.gridRings){
      state.pittsburghArrival={};
      m.pittsburghCargo={ships:[]};
      if(m.foundryBounty!=='paid')delete m.foundryBounty;
    }
    if(!state.pos&&stage.kind==='escort'&&m.foundryRevision>=4){
      const approach=V.unit(V.sub(relay.pos,first.pos));
      state.pos=V.sub(first.pos,V.mul(approach,230));
    }else if(!state.pos&&stage.kind==='kill'&&m.foundryRevision>=4){
      // Retail ambush checkpoint: lead transport (31725,275,-66664),
      // ring 34 (34186,0,-67965). Keep the stand-off on the local route.
      const axis=V.unit(V.sub(escapeRing.pos,first.pos));
      state.pos=V.sub(escapeRing.pos,V.mul(axis,2797.275));
    }else state.pos=(state.pos||(stage.kind==='escort'?first:relay).pos).slice();
    state.checkpointPos=state.pos.slice();
    state.time=0;state.down=[];state.pursuit=[];state.ride=null;state.linked=false;
    state.ambush=[];state.deployed=0;state.reserveTime=0;
    state.checkpointWard=state.ward;
  }
  return state;
}

function fitFoundryRogue(pos,slot,role='convoy'){
  const prisonWing=role==='prison',scout=role==='scout',defender=role==='depot';
  const model=Models.names.indexOf('Bloodhound'),enemy=makeEnemy(pos,true,slot,{model,enemyName:prisonWing?'Rogue raider':'Liberty Rogue'});
  const gun=U.guns.findIndex(g=>g.registry==='Azrael'),nose=U.guns.findIndex(g=>g.registry==='Drail');
  const difficulty=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
  // A new pilot has one starter gun. The convoy's raiders once had nearly twice
  // the hull of the others, and six of them took over four minutes of safe chasing.
  const leader=prisonWing&&slot%4===0,health=285*difficulty*.53365;
  Object.assign(enemy,{faction:'Liberty Rogues',gunIndex:gun,gunSlots:3,gunLoadout:[gun,gun,defender||prisonWing&&!leader?gun:nose],turretSlots:0,
    shieldType:'graviton',health,maxHealth:health,shield:60*difficulty,
    cmStock:20,missileStock:0,disruptorStock:0,foundryPass:slot});
  if(leader||scout||defender)enemy.turretLoadout=[U.guns.findIndex(g=>g.registry===(scout?'Badariel Turret':'Zaphiel Turret'))];
  return enemy;
}

// Saves from before the convoy's raiders lost their extra armour hold more hull
// and shield than these ships have.
function restoreFoundryRogue(rogue,saved){
  const {health,shield}=rogue;
  Object.assign(rogue,saved);
  rogue.health=Math.min(rogue.health,health);rogue.shield=Math.min(rogue.shield,shield);
}

// MSN01a_Liberty_Rogue uses the M01B gun block. Each trigger pulse can
// discharge all three mounted guns, subject to their refire and capacitor.
function fireFoundryBurst(rogue,axis,aimPoint,victim,dt){
  const bank=rogue.weaponBank;
  if(bank?.triggerUntil!==undefined&&bank.time+1e-8>=bank.triggerUntil){
    delete bank.triggerUntil;rogue.fire=2;return;
  }
  const fired=fireNpcGuns(rogue,axis,victim,false,aimPoint,dt),current=rogue.weaponBank;
  if(!fired&&current?.triggerUntil===undefined){rogue.fire=.12;return}
  if(current.triggerUntil===undefined)current.triggerUntil=current.time+.8+.4*Math.random();
  rogue.fire=Math.min(current.triggerUntil-current.time,.125+.25*Math.random());
}

function buildFoundryAmbush(leader){
  const state=p.mission.convoy,ships=[];
  for(const [slot,offset] of foundryRogueFixes.entries()){
    const saved=state.ambush[slot];if(saved?.lost)continue;
    const rogue=fitFoundryRogue(V.add(leader.pos,offset),slot);
    rogue.ambushSlot=slot;rogue.yaw=Math.atan2(-offset[0],-offset[2]);
    if(saved)restoreFoundryRogue(rogue,saved);
    ships.push(rogue);
  }
  return nearest(ships);
}

function buildFoundryWard(leader,state){
  if(world.some(e=>e.foundryWard&&!e.dead))return;
  const gun=U.guns.findIndex(g=>g.registry==='Justice Mk I');
  const ward=add('traffic','Ellis Ward · Gamma Six',V.add(leader.pos,[-120,75,-186]),{
    mission:true,foundryWard:true,faction:'Liberty Security Force',model:6,scale:3,r:7,health:180,maxHealth:180,shield:110,
    gunIndex:gun,gunSlots:2,gunLoadout:[gun,gun],turretSlots:0,cmStock:20,missileStock:0,disruptorStock:0
  });
  if(state.ward)Object.assign(ward,state.ward);
  if(ward.npcLane){
    const entry=leader.rings[state.leg];
    ward.npcLane={...ward.npcLane,entry:entry.id,exit:entry.mate};
  }
}

function flyFoundryWard(ward,dt){
  const leader=world.find(e=>e.convoy&&!e.dead);
  if(!leader||updateNpcLane(ward,dt))return;
  const state=p.mission.convoy,entry=leader.rings[state.leg];
  if(leader.npcLane&&dist(ward.pos,entry.pos)<450&&startNpcLane(ward,entry,getE(entry.mate)))return;
  // King's countermeasure_handicap_3 stays enabled for the whole 3 s cycle.
  updateNpcCountermeasures(ward,dt);
  const enemy=nearest(world.filter(e=>(e.ambushSlot!==undefined||e.pursuer!==undefined)&&!e.dead&&!e.fleeing),ward.pos);
  if(!enemy||leader.npcLane||dist(enemy.pos,leader.pos)>3500){followWingSlot(ward,dt,[-95,40,-110],leader);return;}
  prepareNpc(ward);ward.fire-=dt;
  flyCombatPass(ward,enemy.pos,dt,1);
  updateNpcEquipment(ward,V.unit(V.sub(enemy.pos,ward.pos)),dt,enemy);
  fireCombatSalvo(ward,enemy.pos,enemy,dt);
}

function foundryAmbushTarget(rogue,leader){
  // The mission commits two attackers to the pilot. The others stay with
  // the convoy when the pilot draws the first pair away.
  if(!leader)return null;
  if(dist(flight.pos,leader.pos)<2200){
    const ahead=world.filter(e=>e.ambushSlot!==undefined&&!e.dead&&e.ambushSlot<rogue.ambushSlot);
    if(ahead.length<2)return null;
  }
  if(rogue.ambushSlot===2)return world.find(e=>e.foundryWard&&!e.dead)||leader;
  return leader.freighters.find(s=>s.freightSlot===rogue.ambushSlot%3)||leader;
}

function buildFoundryConvoy(stage){
  const rings=foundryRings(),first=rings[0],relay=getE(first.mate);
  const state=foundryState(stage,first,relay,rings[1]);
  const carriage=U.guns.findIndex(g=>g.registry==='Freight train turret'),pursuit=U.guns.findIndex(g=>g.registry==='Transport U3 turret');
  const freighters=foundryFreighters.map((spec,i)=>{
    if(state.hulls[i]<=0&&state.breakups?.[i]==null)return null;
    const existing=world.find(e=>e.freightSlot===i&&!e.dead);
    const surveyed=p.mission.foundryRevision>=4;
    const vesselClass=i===0?'Four-pod Transport':'Two-pod Transport';
    const model=surveyed?Models.names.indexOf(vesselClass):spec.model;
    const scale=surveyed?(i===0?18:14):5.2;
    return existing||add('escort',spec.name,state.pos.slice(),{
      mission:true,convoy:i===0,freightSlot:i,health:state.hulls[i],maxHealth:foundryTransportHull,
      model,hullIndex:shipyardIndex(model),...(surveyed?{vesselClass,freightPods:i===0?4:2,faction:'Deep Space Engineering'}:{}),
      r:surveyed?(i===0?59:32):13,scale,gunSlots:0,turretLoadout:[carriage,carriage,carriage,carriage,pursuit],cmStock:0,
      cargo:i===0?{'Food Rations':2000,Pharmaceuticals:2000}:{'Food Rations':2000}
    });
  }).filter(Boolean);
  const leader=freighters[0];
  leader.freighters=freighters;leader.rings=rings;
  const entry=rings[state.leg],axis=V.unit(V.sub(getE(entry.mate).pos,entry.pos));
  const approaching=state.phase==='jam'&&p.mission.foundryRevision>=4;
  const delta=approaching?V.sub(rings[1].pos,state.pos):null;
  foundryPose(leader,state.pos,delta&&V.len(delta)>.01?V.unit(delta):axis,
    approaching?Math.min(foundryApproachSpeed,foundryBraking*foundryTimeToHold(V.len(delta)-foundryHoldingRange)):0);
  if(state.ride){
    state.ride.entry=entry.id;state.ride.exit=entry.mate;
    const pose=npcLanePose(state.ride,state.ride.age);
    foundryPose(leader,pose.pos,axis,V.len(pose.vel));
  }
  leader.npcLane=state.ride;
  if(p.mission.foundryRevision>=4&&stage.kind!=='escort')buildFoundryWard(leader,state);
  if(stage.kind==='kill')setFoundryJammer(leader,true);
  if(stage.kind==='escort'&&first.gridRings)setFoundryJammer(leader,!!state.relayDisabled);
  if(stage.kind==='escape'){
    setFoundryJammer(leader,false);
    if(p.mission.foundryRevision>=4)deployFoundryPursuit(state,0,state.deployed);
    else spawnConvoyPursuers(state,relay.pos,axis);
  }
  return leader;
}

function defendFoundryConvoy(ship,dt){
  if(ship.npcLane||p.mission.convoy.phase==='ride')return;
  const victim=nearest(world.filter(e=>e.mission&&e.kind==='enemy'&&!e.dead&&!e.fleeing),ship.pos);
  fireTransportCarriages(ship,victim,dt);
}
function fireTransportCarriages(ship,victim,dt){
  if(!victim||dist(victim.pos,ship.pos)>1300)return;
  const axis=V.unit(V.sub(victim.pos,ship.pos));
  updateNpcEquipment(ship,axis,dt,victim);
  fireNpcGuns(ship,axis,victim,true,victim.pos,dt);
}

function foundryProjectileHit(ship,damage){
  if(ship.freightSlot!==1||!ship.freightPods||!(damage>0))return;
  const state=p.mission.convoy;
  if(state.breakups?.[1]!=null||!(state.stage==='kill'||state.stage==='escape'&&!state.deployed))return;
  state.rowanHits=(state.rowanHits||0)+1;
  if(state.rowanHits===60)igniteFoundryTransport(ship);
}

function igniteFoundryTransport(ship){
  const state=p.mission.convoy,slot=ship.freightSlot;
  state.breakups??={};
  if(state.breakups[slot]!=null)return;
  ship.health=state.hulls[slot]=0;
  state.breakups[slot]=0;
  foundryBreakupBlast(ship,[-.4,.13,-.76-ship.freightPods*.61+.5],16,true);
  save();
}

function foundryBreakupBlast(ship,local,size,audible){
  const point=mountToWorld(local,ship.pos,V.basis(ship.yaw,ship.pitch,ship.roll),ship.scale);
  effect3D('detonation',point,size);burst(point,'#ffae65',Math.ceil(size*.35),size*.9);
  if(audible)soundAt('explosion',point,{size});
}

function foundryBreakupAge(e){
  return e.freightSlot===undefined?null:p.mission?.convoy?.breakups?.[e.freightSlot];
}
function visitFoundryBreakup(ship,r){
  const age=foundryBreakupAge(ship),basis=V.basis(ship.yaw,ship.pitch,ship.roll),paint=skinFor(ship);
  const parts=age<1.75?['stern','bow','bridge']:['stern','bow'];
  const driftTime=Math.max(0,age-2.475);
  const separation=driftTime?{...ship,pos:V.sub(ship.pos,V.mul(ship.vel,driftTime))}:null;
  for(const part of parts){
    const drifting=separation?foundryWreckPose(separation,part,driftTime):null;
    r.mesh('transport break '+ship.model+part+paint,()=>Models.transportPart(ship.model,part,paint),
      drifting?.pos||ship.pos,ship.scale,drifting?V.basis(drifting.yaw,drifting.pitch,drifting.roll):basis,
      {mode:0,hullFinish:npcHullFinish(ship)});
  }
  visitNpcEquipment(ship,r);
}

function foundryWreckPose(record,part,age){
  const side=part==='bow'?1:-1;
  const axis=V.basis(record.yaw,record.pitch,record.roll);
  const vel=V.add(record.vel,mountToWorld([side*2.2,side*.8,side*7],[0,0,0],axis,1));
  return {vel,pos:V.add(record.pos,V.mul(vel,age)),yaw:record.yaw+side*.037*age,
    pitch:record.pitch-side*.018*age,roll:record.roll+side*.042*age};
}
function positionFoundryWreck(e){
  const record=p.foundryWrecks[e.foundryWreck];
  Object.assign(e,foundryWreckPose(record,e.foundryPart,record.age));
}
function placeFoundryWreck(record){
  // Older saves only have the vessel's name and original system.
  record.hullFinish??=hullFinish(hash([record.system,record.model,'foundry/'+record.name].join('/')));
  for(const part of ['bow','stern']){
    const e=add('wreck',record.name+' · '+part,record.pos.slice(),{
      hullFinish:record.hullFinish,
      foundryWreck:record.name,foundryPart:part,paint:record.paint,model:record.model,scale:record.scale,r:record.scale*4,
      entry:'Foundry convoy/'+record.name+'/'+part
    });
    positionFoundryWreck(e);
  }
  placeFoundryTender(record);
}
// Each yard watch works one breakup. They approach from opposite sides of
// the lane and match drift above the hull, well outside its tumbling radius.
// Progress belongs to the wreck so it can outlive the escort mission.
function placeFoundryTender(record){
 const watch=record.watch;
 if(!watch||watch.lost)return;
 const side=record.name==='USV Larch'?1:-1;
 const offset=mountToWorld([side*980,side*650,-1350],[0,0,0],V.basis(record.yaw,record.pitch,record.roll),1);
 return add('traffic',side>0?'Yard Eight · Larch search':'Yard Six · Rowan search',V.add(record.pos,offset),{
  searchFor:record.name,model:Models.names.indexOf('CSV'),vesselClass:'Rescue tender',faction:'Deep Space Engineering',
  scale:4,r:12,health:240,maxHealth:240,shield:0,gunSlots:0,turretSlots:0,cargo:{},
  yaw:Math.atan2(-offset[0],-offset[2]),pitch:Math.atan2(-offset[1],Math.hypot(offset[0],offset[2])),
  vel:record.vel.slice(),...watch.ship
 });
}
function saveFoundryTenders(){
 if(!p.foundryWrecks)return;
 for(const e of world)if(e.searchFor&&!e.dead){
  const record=p.foundryWrecks[e.searchFor];
  if(record?.system===p.system&&record.watch&&!record.watch.lost)record.watch.ship=combatShipSnapshot(e);
 }
}
function hailFoundryTender(e){
 if(!e.searchFor)return false;
 const {checked,part,alongside}=p.foundryWrecks[e.searchFor].watch;
 const line=checked.length===2?'Both sections marked. Holding here for the suit team.':
  !part?'Working from the last call. Can you get me a beacon?':
  alongside?'On the '+part+' section. Listening for knocks.':
  'Heading for the '+part+'. Leave us room to come alongside.';
 say(line,e.name);return true;
}
function flyFoundryTender(e,dt){
 const record=p.foundryWrecks[e.searchFor],{watch,fixes}=record;
 // An actual fix supersedes a blind sweep. Keep the first destination if
 // the pilot relays both in quick succession, or we are already alongside.
 if((!watch.part||!watch.alongside)&&watch.checked.length<2){
  const fix=Object.keys(fixes||{}).find(part=>fixes[part]&&!watch.checked.includes(part));
  if(fix&&fix!==watch.part){watch.part=fix;watch.listen=0}
 }
 const {part}=watch,side=record.name==='USV Larch'?1:-1;
 const pose=part?foundryWreckPose(record,part,record.age):{pos:V.add(record.pos,V.mul(record.vel,record.age)),vel:record.vel};
 const axis=V.basis(record.yaw,record.pitch,record.roll);
 const berth=mountToWorld([side*35,side*(record.scale*4+42),0],pose.pos,axis,1);
 const delta=V.sub(berth,e.pos),range=V.len(delta);
 const speed=Math.min(170,range*.9,Math.sqrt(2*32*range));
 const direction=range>.001?V.mul(delta,1/range):axis[2];
 let desired=V.add(pose.vel,V.mul(direction,speed));
 const travel=V.len(desired);
 if(range>60&&travel>1){
  const detour=civilianTrafficCourse(e,V.mul(desired,1/travel),travel,range);
  if(detour)desired=e.trafficHold?[0,0,0]:V.mul(detour,travel);
 }
 const change=V.sub(desired,e.vel),accel=Math.min(1,dt*44/Math.max(.001,V.len(change)));
 e.vel=V.add(e.vel,V.mul(change,accel));
 e.pos=V.add(e.pos,V.mul(e.vel,dt));
 const facing=range>30?direction:V.sub(pose.pos,e.pos);
 e.yaw+=clamp(normAngle(Math.atan2(facing[0],facing[2])-e.yaw),-dt*1.6,dt*1.6);
 e.pitch+=clamp(Math.atan2(facing[1],Math.hypot(facing[0],facing[2]))-e.pitch,-dt*1.3,dt*1.3);
 e.thrust=.1+Math.min(1,V.len(V.sub(e.vel,pose.vel))/160);
 watch.alongside=range<6&&dist(e.vel,pose.vel)<5;
 if(!watch.alongside||watch.checked.length===2)return;
 watch.listen+=dt;
 if(!part){
  if(watch.listen>=9){watch.part='bow';watch.listen=0;watch.alongside=false}
  return;
 }
 if(watch.listen<5)return;
 if(!watch.checked.includes(part))watch.checked.push(part);
 const next=part==='bow'?'stern':'bow';
 if(watch.checked.length===2||watch.listen<15&&!fixes?.[next])return;
 watch.part=next;watch.alongside=false;watch.listen=0;
}

// Keep each fix on its own wreck. Retrying the convoy removes the failed
// attempt's wrecks, and with them any evidence from that attempt.
function foundryLarchLoss(){
 const fixes=p.foundrySearch?.['USV Larch'];
 return p.foundryWrecks?.['USV Larch']||(fixes&&{fixes});
}
function foundryBeaconAction(e,locked){
 const fixes=p.foundryWrecks?.[e.foundryWreck]?.fixes;
 if(fixes?.bow&&fixes.stern)return ['sensorcmd:KeyO','Drift line sent',true];
 if(fixes?.[e.foundryPart]){
  const other=world.find(q=>q.foundryWreck===e.foundryWreck&&q.foundryPart!==e.foundryPart&&!q.dead);
  if(other&&sensorVisible(other))return ['sensorcmd:KeyO','Target '+other.foundryPart,locked,other];
  return ['sensorcmd:KeyO','Fix sent',true];
 }
 return ['sensorcmd:KeyO','Relay '+e.foundryPart+' fix',locked||!inInspectionRange(e)];
}
function scanFoundryBeacon(e){
 const [,label,disabled,other]=foundryBeaconAction(e,false);
 if(other){focusId=other.id;notify(other.name);return}
 if(disabled){notify(!inInspectionRange(e)?'Close to 700 m to relay this beacon.':label);return}
 relayFoundryBeacon(e);
}
function relayFoundryBeacon(e){
 const record=p.foundryWrecks?.[e.foundryWreck];
 rememberLocation(e);
 if(!record||record.system!==p.system||!['bow','stern'].includes(e.foundryPart))return;
 const fixes=record.fixes??={};
 const first=!fixes[e.foundryPart];
 fixes[e.foundryPart]=true;
 const plate=record===foundryLarchLoss()?' · hull F17':'';
 const paired=fixes.bow&&fixes.stern;
 const reply=record.watch?.lost?'Fix logged at the yard. Rescue tender lost.':
  record.watch?.checked.length===2?'Fix logged. Both sections already marked.':
  paired?'Both fixes received. Rescue boat has the drift line.':e.foundryPart+' relayed. Find the other half for a drift line.';
 notify(record.name+plate+' · '+reply,5500);
 if(first){sound('scan');save()}
}
function restoreFoundryWrecks(){
  for(const record of Object.values(p.foundryWrecks||{}))if(record.system===p.system)placeFoundryWreck(record);
}
function leaveFoundryWreck(ship){
  const record={name:ship.name,system:p.system,model:ship.model,scale:ship.scale,paint:skinFor(ship),age:.025,
    hullFinish:npcHullFinish(ship).slice(),
    watch:{checked:[],listen:0},
    pos:V.sub(ship.pos,V.mul(ship.vel,.025)),vel:ship.vel.slice(),yaw:ship.yaw,pitch:ship.pitch,roll:ship.roll};
  (p.foundryWrecks??={})[ship.name]=record;placeFoundryWreck(record);
}

// Times in seconds from the 2.5-second transport death fuse. Each flash
// starts at the part of this hull that is failing.
const foundryBreakupCues=[
  [.25,[0,-.26,-.48],10,false],[.75,[-.57,-.06,.26],21,true],
  [1,[.57,-.06,.13],26,true],[1.75,[0,.43,1.60],25,true],
  [2.25,[.42,.23,.63],18,false],[2.475,[0,.13,-.53],51,true]
];
function advanceFoundryBreakup(ship,dt){
  const state=p.mission.convoy,slot=ship.freightSlot,before=state.breakups?.[slot];
  if(before==null)return false;
  const age=state.breakups[slot]=Math.min(2.5,before+dt);
  for(const [at,point,size,audible] of foundryBreakupCues)
    if(before<at&&age>=at)foundryBreakupBlast(ship,point,size,audible);
  if(age>=2.5){
    delete state.breakups[slot];
    if(slot!==0)leaveFoundryWreck(ship);
    ship.dead=true;loseFoundryShip(ship);
  }
  return true;
}

function foundryEarlyLane(entry){
  const state=p.mission?.convoy;
  if(state?.stage==='escort'&&entry.gridIndex===0&&entry.laneRoute==='Fort Bush → Pittsburgh'){
    state.jamDelay??=1;
  }
  if(!(p.mission?.foundryRevision>=4)||state?.stage!=='escape'||state.leg!==1)return;
  const leader=world.find(e=>e.convoy&&!e.dead);
  if(leader?.rings[1]!==entry)return;
  if(!['evade','couple'].includes(state.phase))return getE(entry.mate);
  if(dist(leader.pos,entry.pos)<=2000)state.pilotCleared=true;
  else{
    state.leftConvoy=true;
    notify('Alder is still outside the lane perimeter · convoy cover lost');
    igniteFoundryTransport(leader);
  }
  return getE(entry.mate);
}

function setFoundryJammer(leader,jammed){
  if(leader.rings[0].gridRings){
    leader.rings[1].convoyJammed=jammed;
    return;
  }
  for(const entry of leader.rings.slice(0,2)){
    entry.convoyJammed=jammed;
    const exit=getE(entry.mate);if(exit)exit.convoyJammed=jammed;
  }
}

function foundryJammedAhead(entry,axis,pos){
  if(entry?.laneRoute!=='Fort Bush → Pittsburgh'||!entry.gridRings)return false;
  const relay=getE(entry.gridRings[4]);
  if(!relay?.convoyJammed||V.dot(V.sub(relay.pos,entry.pos),axis)<=0)return false;
  // Outbound ships reach the ambush sphere. Inbound traffic loses the
  // next lane segment at ring 35, the last working relay before the jam.
  const cutoff=entry.gridIndex<4?foundryAmbushRange:dist(relay.pos,getE(entry.gridRings[5]).pos);
  return V.dot(V.sub(relay.pos,pos),axis)<=cutoff;
}

function spawnConvoyPursuers(state,relay,axis){
  const right=V.unit(V.cross([0,1,0],axis));
  for(let i=0;i<3;i++){
    if(state.down.includes(i))continue;
    const pos=V.add(relay,V.add(V.mul(axis,-660-i*90),V.mul(right,(i-1)*140)));
    const enemy=makeEnemy(pos,true,i,{enemyName:'Rogue pursuit '+(i+1)});
    enemy.pursuer=i;
    if(state.pursuit?.[i])Object.assign(enemy,state.pursuit[i]);
  }
}

function deployFoundryPursuit(state,from,to){
  for(let slot=from;slot<to;slot++){
    if(state.down.includes(slot))continue;
    const saved=state.pursuit[slot],flightIndex=slot<6?slot:slot<11?slot-6:slot-11;
    const [bearing,distance]=foundryPursuitBearings[flightIndex],angle=flight.yaw+bearing*Math.PI/180;
    const pos=saved?.pos||V.add(flight.pos,[Math.sin(angle)*distance,0,Math.cos(angle)*distance]);
    const rogue=fitFoundryRogue(pos,slot);
    rogue.pursuer=slot;rogue.yaw=angle+Math.PI;
    if(saved)restoreFoundryRogue(rogue,saved);
  }
  state.deployed=to;
}

function updateFoundryPursuit(state,range,dt){
  state.time+=dt;
  if(state.deployed===0&&state.time>=4)deployFoundryPursuit(state,0,2);
  if(state.deployed===2&&range<=800)deployFoundryPursuit(state,2,6);
  if(state.deployed===6&&state.down.length===6){
    state.reserveTime+=dt;
    if(state.reserveTime>=15)deployFoundryPursuit(state,6,11);
  }else if(state.deployed===11&&state.down.length===11)deployFoundryPursuit(state,11,17);
}

function saveFoundryFlight(){
  saveFoundryTenders();
  savePittsburghCargo();
  const state=p.mission?.convoy;
  if(!state||p.system!==p.mission.system)return;
  state.linked=!!(transit?.formation&&getE(transit.formation)?.convoy);
  if(state.linked)state.slot=getE(transit.follow)?.freightSlot??0;
  if(step()?.convoy&&transit?.gridRide&&!transit.formation&&transit.e.laneRoute==='Fort Bush → Pittsburgh'){
    const {e,gate,...motion}=transit;
    state.pilotRide={entry:gridKey(e),motion};
  }else delete state.pilotRide;
  for(const enemy of world){
    if(!enemy.foundryWard&&enemy.ambushSlot===undefined&&enemy.pursuer===undefined)continue;
    const flightState=enemy.dead?{lost:true}:{pos:enemy.pos.slice(),vel:enemy.vel.slice(),yaw:enemy.yaw,
      pitch:enemy.pitch,roll:enemy.roll,health:enemy.health,shield:enemy.shield,fire:enemy.fire,
      cmStock:enemy.cmStock,cmCooldown:enemy.cmCooldown,pass:enemy.pass?.slice()};
    if(!enemy.dead&&enemy.fittingHealth)flightState.fittingHealth={...enemy.fittingHealth};
    if(!enemy.dead&&(enemy.foundryWard||enemy.foundryPass!==undefined)&&enemy.weaponBank)
      flightState.weaponBank={...enemy.weaponBank,ready:{...enemy.weaponBank.ready}};
    if(enemy.foundryWard)state.ward={...flightState,npcLane:enemy.npcLane?{...enemy.npcLane}:null};
    else if(enemy.ambushSlot!==undefined)state.ambush[enemy.ambushSlot]=flightState;
    else if(!enemy.dead)(state.pursuit??=[])[enemy.pursuer]=flightState;
  }
}

function resumeFoundryFormation(){
  const state=p.mission?.convoy;
  if(state?.pilotRide&&step()?.convoy&&p.system===p.mission.system){
    const ring=gridRing(state.pilotRide.entry);
    if(ring)transit={...state.pilotRide.motion,e:ring,gate:ring.id};
    return;
  }
  const leader=world.find(e=>e.convoy&&e.npcLane);
  if(!leader||!p.mission?.convoy?.linked)return;
  flight.auto=(leader.freighters.find(ship=>ship.freightSlot===p.mission.convoy.slot)||leader).id;flight.autoMode='formation';
  coupleFreighter(leader,leader.rings[p.mission.convoy.leg]);
}

function coupleFreighter(leader,entry){
  const lane=leader.npcLane,follow=getE(flight.auto);
  if(transit||!lane||flight.autoMode!=='formation'||!leader.freighters.includes(follow)||
    dist(flight.pos,follow.pos)>165||laneOffline(entry))return false;
  // A save can restore the ship alongside a convoy partway through a leg.
  const basis=V.basis(leader.yaw,leader.pitch);
  // Rowan flies in this place behind Alder, so a pilot following Alder rides above her cab.
  const offset=V.add(V.sub(follow.pos,leader.pos),V.add(V.mul(basis[0],-36),V.add(V.mul(basis[1],follow===leader?32:0),V.mul(basis[2],-54))));
  transit={e:entry,lane:true,formation:leader.id,follow:follow.id,path:lane,age:lane.age,startAge:lane.age,align:0,
    duration:lane.duration,axis:lane.axis,offset:V.sub(flight.pos,leader.pos),
    slot:offset,yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll};
  flight.auto=null;flight.engineKill=false;flight.cruise=false;flight.charge=0;flight.boost=true;
  sound('jump');return true;
}

function beginFoundryRide(leader,state,entry){
  if(laneOffline(entry))return;
  const exit=getE(entry.mate),axis=V.unit(V.sub(exit.pos,entry.pos));
  const end=entry.gridRings?V.add(exit.pos,V.mul(axis,70)):exit.pos.slice();
  const ride={entry:entry.id,exit:entry.mate,axis,start:leader.pos.slice(),end,
    startYaw:leader.yaw,startPitch:leader.pitch,startSpeed:V.len(leader.vel),
    duration:2+dist(leader.pos,end)/(p.juniperGrid?1800:135),age:0};
  if(entry.gridRings){
    ride.gridRide=gridLaneRide(entry,leader.pos,leader.vel,end,axis,90);
    ride.duration=ride.gridRide.duration;
  }
  state.ride=leader.npcLane=ride;state.phase='ride';
  coupleFreighter(leader,entry);
  if(state.pittsburghArrival&&state.leg===1)
    p.mission.foundryBounty??=transit?.formation===leader.id?'closed':'watch';
  if(entry.gridRings&&state.leg===0&&transit?.formation===leader.id)state.jamDelay??=1;
  if(state.leg===0){
    if(state.hulls.every(h=>h>0))foundryRadio('roll');
  }else if(state.hulls[2]>0)foundryRadio('switch');
  save();
}

function steerFoundry(leader,state,point,dt,speed){
  const delta=V.sub(point,leader.pos),distance=V.len(delta);
  if(distance<.01)return true;
  const axis=V.unit(delta),travel=Math.min(speed*dt,distance);
  state.pos=V.add(leader.pos,V.mul(axis,travel));
  foundryPose(leader,state.pos,axis,speed);
  return travel>=distance;
}

function advanceFoundryConvoy(leader,dt){
  const state=p.mission.convoy,entry=leader.rings[state.leg];
  const arrival=state.pittsburghArrival;
  if(arrival&&!arrival.atDockRing&&['ride','arrive'].includes(state.phase)&&transit?.formation!==leader.id){
    const ring=laneRoutePort('Pittsburgh')?.landingRing;
    if(ring&&dist(flight.pos,ring)<=3800)arrival.atDockRing=true;
  }
  if(entry.gridRings&&state.stage==='escort'&&!state.relayDisabled){
    if(state.jamDelay==null&&state.ride){
      const second=getE(entry.gridRings[1]);
      if(V.dot(V.sub(leader.pos,second.pos),state.ride.axis)>=0)state.jamDelay=1;
    }
    if(state.jamDelay!=null){
      state.jamDelay=Math.max(0,state.jamDelay-dt);
      if(!state.jamDelay){state.relayDisabled=true;setFoundryJammer(leader,true)}
    }
  }
  if(state.breakups?.[0]!=null||['arrive','report'].includes(state.phase)&&Object.keys(state.breakups||{}).length)return;
  if(state.phase==='jam'){
    if(p.mission.foundryRevision>=4){
      const restoredRing=leader.rings[1],delta=V.sub(restoredRing.pos,leader.pos),range=V.len(delta);
      if(range>foundryHoldingRange+.000001){
        const remainingTime=Math.max(0,foundryTimeToHold(range-foundryHoldingRange)-dt);
        const speed=Math.min(foundryApproachSpeed,foundryBraking*remainingTime);
        const remaining=speed*(remainingTime-.5*speed/foundryBraking);
        const axis=V.mul(delta,1/range);
        state.pos=V.sub(restoredRing.pos,V.mul(axis,foundryHoldingRange+remaining));
        foundryPose(leader,state.pos,axis,speed);
        return;
      }
      // Preserve the formation's bearing, including saves inside the hold.
      for(const ship of leader.freighters)ship.vel=[0,0,0];
    }
    return;
  }
  if(p.mission.foundryRevision>=4&&(state.phase==='evade'||state.phase==='couple'))
    updateFoundryPursuit(state,dist(leader.pos,entry.pos),dt);
  if(state.phase==='form'){
    const follow=getE(flight.auto);
    const pilotEntered=entry.gridRings&&transit?.e===entry;
    if(pilotEntered||flight.autoMode==='formation'&&leader.freighters.includes(follow)&&dist(flight.pos,follow.pos)<145)
      beginFoundryRide(leader,state,entry);
    return;
  }
  if(state.phase==='evade'){
    if(steerFoundry(leader,state,entry.pos,dt,49))state.phase='couple';
    return;
  }
  if(state.phase==='couple'){
    if(arrival||state.pilotCleared||dist(flight.pos,leader.pos)<360)beginFoundryRide(leader,state,entry);
    return;
  }
  if(state.phase==='ride'){
    const ride=state.ride;
    // Entity IDs change when the system is rebuilt.
    ride.entry=entry.id;ride.exit=entry.mate;
    const interrupted=laneOffline(entry);
    if(interrupted){
      if(transit?.formation===leader.id)releaseDisruptedLane();
      state.ride=leader.npcLane=null;
      state.phase=step().kind==='escort'?'form':'couple';
      save();return;
    }
    coupleFreighter(leader,entry);
    const before=ride.age;
    ride.age=Math.min(ride.duration,ride.age+dt);
    if(state.leg===0&&before<6&&ride.age>=6&&state.hulls.every(h=>h>0))
      foundryRadio('latch');
    if(state.leg===1&&before<5&&ride.age>=5)
      foundryRadio('tow');
    const pose=npcLanePose(ride,ride.age);state.pos=pose.pos.slice();
    foundryPose(leader,state.pos,ride.axis,V.len(pose.vel));
    const disrupted=p.mission.foundryRevision>=4
      ?dist(leader.pos,leader.rings[1].pos)<=foundryAmbushRange
      :dist(leader.pos,ride.end)<85;
    if(step().kind==='escort'&&disrupted){
      setFoundryJammer(leader,true);
      if(transit?.formation===leader.id)releaseDisruptedLane();
      leader.npcLane=state.ride=null;
      progressStage();return;
    }
    if(ride.age<ride.duration)return;
    leader.npcLane=state.ride=null;
    if(state.leg+1<leader.rings.length){state.leg++;state.phase='evade';}
    else{
      state.phase='arrive';
      const cargo=p.mission.pittsburghCargo;
      if(cargo){
        cargo.age=0;
        for(const ship of leader.freighters)ship.pittsburghSlot=ship.freightSlot;
      }
    }
    save();return;
  }
  if(state.phase==='arrive'&&(arrival?.atDockRing||dist(flight.pos,leader.pos)<480)){
    state.phase='report';state.time=0;
    const lost=foundryFreighters.filter((ship,i)=>state.hulls[i]<=0).map(ship=>ship.name);
    p.mission.foundryMissing=lost;
    if(!lost.length)foundryRadio('land');
    else{
      const report='Foundry arrival · '+leader.freighters.length+' of '+foundryFreighters.length+' transports arrived. Lost '+lost.join(', ')+'.';
      foundryRadio('shortArrival');
      log(report);notify(report);
    }
    save();
  }else if(state.phase==='report'){
    const before=state.time;state.time+=dt;
    if(before<7&&state.time>=7)foundryRadio('payment');
    if(before<14&&state.time>=14)foundryRadio('terms');
    if(state.time>=21)progressStage();
  }
}

function loseFoundryShip(ship){
  const state=p.mission.convoy;
  if(ship.freightSlot!==0){
    const leader=world.find(e=>e.convoy&&!e.dead);
    leader.freighters=leader.freighters.filter(e=>e!==ship);
    if(state.phase==='report')p.mission.foundryMissing=foundryFreighters.filter((_,i)=>state.hulls[i]<=0).map(e=>e.name);
    if(transit?.follow===ship.id)releaseDisruptedLane();
    if(flight.auto===ship.id){flight.auto=leader.id;flight.autoMode='formation';}
    if(focusId===ship.id)focusId=leader.id;
    foundryRadio(ship.freightSlot===1?'lostRowan':'lostLarch');
    notify(ship.name+' lost · escort '+leader.name+' to Foundry. Scan both wreck beacons if clear.',6000);save();return;
  }
  retryFoundryConvoy(ship.name);
}

function retryFoundryConvoy(name){
  const state=p.mission.convoy;
  if(transit?.formation)releaseDisruptedLane();
  if(state.leftConvoy){
    if(transit?.lane)releaseDisruptedLane();
    delete state.leftConvoy;
    flight.pos=V.add(state.checkpointPos,[90,35,-90]);flight.vel=[0,0,0];
    flight.throttle=flight.speed=0;flight.auto=null;
  }
  delete p.mission.foundryMissing;
  delete state.pilotCleared;
  if(step().kind==='escort'){delete state.relayDisabled;delete state.jamDelay}
  state.hulls=state.checkpoint.slice();
  for(const name of Object.keys(p.foundryWrecks||{}))if(!state.checkpointWrecks?.includes(name)){
    world=world.filter(e=>e.foundryWreck!==name&&e.searchFor!==name);delete p.foundryWrecks[name];
  }
  state.breakups={...state.checkpointBreakups};state.rowanHits=state.checkpointRowanHits||0;
  state.ward=state.checkpointWard;
  delete state.stage;state.pos=state.checkpointPos?.slice();
  const expired=new Set(world.filter(e=>e.mission).map(e=>e.id));
  bolts=bolts.filter(b=>!expired.has(b.source)&&!expired.has(b.victim));
  for(const e of world)if(e.freightSlot!==undefined||e.foundryWard)e.dead=true;
  p.mission.n=0;buildStage(true);
  notify(name+' lost · convoy checkpoint restored');save();
}

function foundryHint(){
  const state=p.mission.convoy;
  if(!state)return 'Rendezvous with the convoy';
  const orders={form:flight.autoMode==='formation'&&getE(flight.auto)?.freightSlot!=null?
    'Joining the convoy · Close to 145 m':'Objective (N) → Formation (F4) · Join a transport',ride:'Hold formation through the lane',
    jam:'Cover the transports as they approach the disabled ring',
    evade:'Cover Alder until she is within 2 km of the ring · F4 joins formation',couple:'Regroup at the ring · F4 joins formation',
    arrive:'Close to 480 m of the convoy at Foundry',report:'Wait for the cargo report'};
  return (orders[state.phase]||'Protect the transports')+' · '+state.hulls.map((h,i)=>(['Alder','Rowan','Larch'][i]||'Freighter')+' '+(h>0?Math.ceil(h/state.hullCapacity*100)+'%':'lost')).join(' · ');
}

// Original M01a orders for the surviving transport formation and the one
// heavy lifter actually spawned by escortpitts_init.
function savePittsburghCargo(){
  const cargo=p.mission?.pittsburghCargo;
  if(!cargo||p.system!==p.mission.system)return;
  for(const e of world){
    if(e.pittsburghSlot==null)continue;
    cargo.ships[e.pittsburghSlot]=e.dead?{lost:true}:{
      ...combatShipSnapshot(e),name:e.name,r:e.r,scale:e.scale,hullIndex:e.hullIndex,
      faction:e.faction,vesselClass:e.vesselClass,freightPods:e.freightPods,
      gunSlots:e.gunSlots,turretSlots:e.turretSlots,turretLoadout:e.turretLoadout,cargo:e.cargo,cargoAge:e.cargoAge
    };
  }
}

function restorePittsburghCargo(){
  const cargo=p.mission?.pittsburghCargo;
  if(!cargo||p.system!==p.mission.system)return;
  for(let slot=0;slot<=3;slot++){
    const saved=cargo.ships[slot];
    if(saved?.lost||slot<3&&!saved)continue;
    let e=world.find(q=>!q.dead&&(q.pittsburghSlot===slot||q.freightSlot===slot));
    if(e?.pittsburghSlot===slot)continue;
    if(!e&&saved)e=add('traffic',saved.name,saved.pos.slice(),saved);
    if(!e&&slot===3){
      e=add('traffic','Foundry cargo lifter',slateSurveyPoint(50153,-300,-77896),{
        model:Models.names.indexOf('CSV'),faction:'Deep Space Engineering',vesselClass:'Heavy lifter',scale:4,r:12,
        health:240,maxHealth:240,shield:0,gunSlots:0,turretSlots:0,cargo:{},yaw:2.43-20*Math.PI/180
      });
    }
    if(e){
      if(saved&&e.freightSlot!=null)Object.assign(e,saved);
      e.pittsburghSlot=slot;
    }
  }
}

function flyPittsburghApproach(e,fix,radius,speed,dt){
  const delta=V.sub(e.pos,fix),range=V.len(delta);
  if(range<=radius){e.vel=[0,0,0];return true}
  return steerPatrol(e,V.add(fix,V.mul(delta,(radius-.1)/range)),speed,dt);
}

function advancePittsburghCargo(dt){
  const cargo=p.mission?.pittsburghCargo;
  if(cargo?.age==null||p.system!==p.mission.system)return;
  cargo.age+=dt;
  const members=world.filter(e=>e.pittsburghSlot!=null&&!e.dead);
  const lead=members.find(e=>e.pittsburghSlot===0),lifter=members.find(e=>e.pittsburghSlot===3);
  if(!lead)return;
  const prep=slateSurveyPoint(49662,-200,-75732),stand=slateSurveyPoint(50285,-200,-76300);
  const elapsed=cargo.age-(cargo.prepAt??Infinity);
  if(elapsed<8)flyPittsburghApproach(lead,prep,500,160,dt);
  else if(elapsed<11)lead.vel=[0,0,0];
  else flyPittsburghApproach(lead,stand,500,20,dt);
  if(cargo.prepAt==null&&dist(lead.pos,prep)<=1500)cargo.prepAt=cargo.age;
  const basis=V.basis(lead.yaw,lead.pitch);
  for(const e of members){
    if(e===lead||e===lifter)continue;
    const slot=foundryFreighters[e.pittsburghSlot];
    // The named second transport reforms in the retail transport2_liberty
    // slot. Meridian's third freighter keeps its outer wing.
    const offset=elapsed>=8&&e.pittsburghSlot===1?[0,-50,-300]:[slot.side,0,-slot.aft];
    const position=mountToWorld(offset,lead.pos,basis,1);
    steerPatrol(e,position,Math.max(90,V.len(lead.vel)+50),dt);
  }
  if(p.mission.convoy)p.mission.convoy.pos=lead.pos.slice();
  if(!lifter||cargo.age<2)return;
  if(!cargo.meeting){
    flyPittsburghApproach(lifter,stand,500,15,dt);
    if(dist(lifter.pos,lead.pos)<=1000)cargo.meeting=true;
  }else if(cargo.serviceAt==null){
    if(flyPittsburghApproach(lifter,lead.pos,300,6,dt))cargo.serviceAt=cargo.age;
  }else if(cargo.age-cargo.serviceAt>=90){
    flyPittsburghApproach(lifter,slateSurveyPoint(50017,-900,-79016),500,5,dt);
  }else lifter.vel=[0,0,0];
}

function finishPittsburghCargo(){
  if(!p.mission?.pittsburghCargo)return;
  for(const e of world)if(e.pittsburghSlot!=null)delete e.pittsburghSlot;
  delete p.mission.pittsburghCargo;
}

function updateFoundryBounty(landed=false){
  const m=p.mission;
  if(!m||!['watch','earned'].includes(m.foundryBounty)||m.system!==p.system)return;
  const ring=laneRoutePort('Pittsburgh')?.landingRing;if(!ring)return;
  const range=landed?0:dist(flight.pos,ring);
  if(m.foundryBounty==='watch'){
    if(m.convoy?.down.length>=3)m.foundryBounty='earned';
    else if(range<=3800)m.foundryBounty='closed';
  }
  if(m.foundryBounty!=='earned'||range>500)return;
  m.foundryBounty='paid';p.credits+=750;
  log('Pittsburgh convoy pursuit bounty · 750 cr');notify('Convoy pursuit bounty · 750 credits');sound('reward');save();
}
