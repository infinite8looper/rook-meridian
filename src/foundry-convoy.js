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
const foundryTransportHull=450;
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

function foundryState(stage,first,relay){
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
    state.leg=stage.kind==='escape'?1:0;
    state.phase=stage.kind==='escort'?'form':stage.kind==='kill'?'jam':'evade';
    if(!state.pos&&stage.kind==='escort'&&m.foundryRevision>=4){
      const approach=V.unit(V.sub(relay.pos,first.pos));
      state.pos=V.sub(first.pos,V.mul(approach,230));
    }else state.pos=(state.pos||(stage.kind==='escort'?first:relay).pos).slice();
    state.checkpointPos=state.pos.slice();
    state.time=0;state.down=[];state.pursuit=[];state.ride=null;state.linked=false;
    state.ambush=[];state.deployed=0;state.reserveTime=0;
    state.checkpointWard=state.ward;
  }
  return state;
}

function fitFoundryRogue(pos,slot){
  const model=Models.names.indexOf('Bloodhound'),enemy=makeEnemy(pos,true,slot,{model,enemyName:'Liberty Rogue'});
  const gun=U.guns.findIndex(g=>g.registry==='Azrael'),nose=U.guns.findIndex(g=>g.registry==='Drail');
  const difficulty=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
  Object.assign(enemy,{faction:'Liberty Rogues',gunIndex:gun,gunSlots:3,gunLoadout:[gun,gun,nose],turretSlots:0,
    shieldType:'graviton',health:285*difficulty,maxHealth:285*difficulty,shield:90*difficulty,
    cmStock:20,missileStock:0,disruptorStock:0,foundryPass:slot});
  return enemy;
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
    if(saved)Object.assign(rogue,saved);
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
  const state=foundryState(stage,first,relay);
  const carriage=U.guns.findIndex(g=>g.registry==='Freight train turret'),pursuit=U.guns.findIndex(g=>g.registry==='Transport U3 turret');
  const freighters=foundryFreighters.map((spec,i)=>{
    if(state.hulls[i]<=0)return null;
    const existing=world.find(e=>e.freightSlot===i&&!e.dead);
    const surveyed=p.mission.foundryRevision>=4;
    const vesselClass=i===0?'Four-pod Transport':'Two-pod Transport';
    const model=surveyed?Models.names.indexOf(vesselClass):spec.model;
    const scale=surveyed?(i===0?18:14):5.2;
    return existing||add('escort',spec.name,state.pos.slice(),{
      mission:true,convoy:i===0,freightSlot:i,health:state.hulls[i],maxHealth:foundryTransportHull,
      model,hullIndex:spec.model,...(surveyed?{vesselClass,freightPods:i===0?4:2,faction:'Deep Space Engineering'}:{}),
      r:surveyed?(i===0?59:32):13,scale,gunSlots:0,turretLoadout:[carriage,carriage,carriage,carriage,pursuit],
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
  leader.npcLane=state.ride;
  if(p.mission.foundryRevision>=4&&stage.kind!=='escort')buildFoundryWard(leader,state);
  if(stage.kind==='kill')setFoundryJammer(leader,true);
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
  if(!victim||dist(victim.pos,ship.pos)>1300)return;
  const axis=V.unit(V.sub(victim.pos,ship.pos));
  updateNpcEquipment(ship,axis,dt,victim);
  fireNpcGuns(ship,axis,victim,true,victim.pos,dt);
}

function setFoundryJammer(leader,jammed){
  for(const entry of leader.rings.slice(0,2)){
    entry.convoyJammed=jammed;
    const exit=getE(entry.mate);if(exit)exit.convoyJammed=jammed;
  }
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
    if(saved)Object.assign(rogue,saved);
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
  const state=p.mission?.convoy;
  if(!state||p.system!==p.mission.system)return;
  state.linked=!!(transit?.formation&&getE(transit.formation)?.convoy);
  if(state.linked)state.slot=getE(transit.follow)?.freightSlot??0;
  for(const enemy of world){
    if(!enemy.foundryWard&&enemy.ambushSlot===undefined&&enemy.pursuer===undefined)continue;
    const flightState=enemy.dead?{lost:true}:{pos:enemy.pos.slice(),vel:enemy.vel.slice(),yaw:enemy.yaw,
      pitch:enemy.pitch,roll:enemy.roll,health:enemy.health,shield:enemy.shield,fire:enemy.fire,
      cmStock:enemy.cmStock,pass:enemy.pass?.slice()};
    if(!enemy.dead&&enemy.foundryPass!==undefined&&enemy.weaponBank)
      flightState.weaponBank={...enemy.weaponBank,ready:{...enemy.weaponBank.ready}};
    if(enemy.foundryWard)state.ward={...flightState,npcLane:enemy.npcLane?{...enemy.npcLane}:null};
    else if(enemy.ambushSlot!==undefined)state.ambush[enemy.ambushSlot]=flightState;
    else if(!enemy.dead)(state.pursuit??=[])[enemy.pursuer]=flightState;
  }
}

function resumeFoundryFormation(){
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
  const offset=V.add(V.sub(follow.pos,leader.pos),V.add(V.mul(basis[0],-36),V.mul(basis[2],-54)));
  transit={e:entry,lane:true,formation:leader.id,follow:follow.id,path:lane,age:lane.age,startAge:lane.age,align:0,
    duration:lane.duration,axis:lane.axis,offset:V.sub(flight.pos,leader.pos),
    slot:offset,yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll};
  flight.auto=null;flight.engineKill=false;flight.cruise=false;flight.charge=0;flight.boost=true;
  sound('jump');return true;
}

function beginFoundryRide(leader,state,entry){
  if(laneOffline(entry))return;
  const end=getE(entry.mate).pos.slice(),axis=V.unit(V.sub(end,entry.pos));
  const ride={entry:entry.id,exit:entry.mate,axis,start:leader.pos.slice(),end,
    startYaw:leader.yaw,startPitch:leader.pitch,startSpeed:V.len(leader.vel),
    duration:2+dist(leader.pos,end)/(p.juniperGrid?1800:135),age:0};
  state.ride=leader.npcLane=ride;state.phase='ride';
  coupleFreighter(leader,entry);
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
    if(flight.autoMode==='formation'&&leader.freighters.includes(follow)&&dist(flight.pos,follow.pos)<145)
      beginFoundryRide(leader,state,entry);
    return;
  }
  if(state.phase==='evade'){
    if(steerFoundry(leader,state,entry.pos,dt,49))state.phase='couple';
    return;
  }
  if(state.phase==='couple'){
    if(dist(flight.pos,leader.pos)<360)beginFoundryRide(leader,state,entry);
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
    else state.phase='arrive';
    save();return;
  }
  if(state.phase==='arrive'&&dist(flight.pos,leader.pos)<480){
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
    if(transit?.follow===ship.id)releaseDisruptedLane();
    if(flight.auto===ship.id){flight.auto=leader.id;flight.autoMode='formation';}
    if(focusId===ship.id)focusId=leader.id;
    foundryRadio(ship.freightSlot===1?'lostRowan':'lostLarch');
    notify(ship.name+' lost · escort '+leader.name+' to Foundry');save();return;
  }
  retryFoundryConvoy(ship.name);
}

function retryFoundryConvoy(name){
  const state=p.mission.convoy;
  if(transit?.formation)releaseDisruptedLane();
  delete p.mission.foundryMissing;
  state.hulls=state.checkpoint.slice();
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
  const orders={form:'Select a transport and press F4 to join formation',ride:'Hold formation through the lane',
    jam:'Cover the transports as they approach the disabled ring',
    evade:'Protect the transports en route to the next ring',couple:'Regroup at the ring · F4 joins formation',
    arrive:'Rendezvous with the convoy at Foundry',report:'Monitor the convoy channel'};
  return (orders[state.phase]||'Protect the transports')+' · hull '+state.hulls.map(h=>h>0?Math.ceil(h/state.hullCapacity*100)+'%':'lost').join(' / ');
}
