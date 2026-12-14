'use strict';

// Both the scripted Nomad formation and the ambient assault wing keep their
// leader's target watcher while a member temporarily leaves its flying station.
const sphereGuardSeats=[[-25,0,0],[25,0,0],[0,25,0]];

function sphereCombatLead(e){
 const group=e.gatePatrol?'gateRaid':e.cityPatrol?(e.outerRaid!=null?'outerRaid':'innerRaid'):'outerGuard';
 let lead=e;
 for(const other of world){
  if(other[group]===e[group]&&other.passSlot<lead.passSlot&&!other.dead&&!other.docked&&!other.cruise)lead=other;
 }
 return lead;
}

function recordSphereWingDamage(e,loss){
 const bank=npcWeaponBank(e),state=bank.formation??={};
 state.damage=(state.damage||0)+loss;
}

function sphereIncomingMissile(e){
 let nearest=1000,incoming;
 for(const round of bolts){
  if(round.age>=round.ttl||!Number.isInteger(round.missileIndex)||
     (round.who==='player'?round.lock:round.victim)!==e.id)continue;
  // The initial lock is notified at launch. A missile that loses guidance
  // still appears on that ship's threat list until it passes or burns out.
  const delta=V.sub(e.pos,round.pos),range=V.len(delta);
  if(range<nearest&&V.dot(delta,round.vel)>0){nearest=range;incoming=round}
 }
 if(!incoming)return null;
 const speed=V.len(incoming.vel),closing=speed-V.dot(e.vel,incoming.vel)/speed;
 return closing>0?{round:incoming,time:nearest/closing}:null;
}

function sphereIncomingTime(e){
 return sphereIncomingMissile(e)?.time??Infinity;
}

function updateSphereFormationDamage(e,dt){
 const state=e.weaponBank?.formation;
 if(!state)return;
 const capacity=e.maxHealth+(e.maxShield||0);
 if(state.damage>.3*capacity||state.hitTime!=null){
  state.hitTime=(state.hitTime||0)+dt;
  if(state.hitTime>10)delete state.hitTime;
 }
 if(state.damage>0)state.damage=Math.max(0,state.damage-.5*capacity*dt);
}

function flySphereCombatStation(e,victim,dt){
 const bank=npcWeaponBank(e),state=bank.formation??={};
 const leader=sphereCombatLead(e);
 if(leader===e){delete state.breakTime;delete state.returning;delete state.evade;return false}
 const incoming=sphereIncomingMissile(e);
 const breaking=state.hitTime!=null||incoming?.time<=2;
 if(breaking)state.breakTime=(state.breakTime||0)+dt;
 else delete state.breakTime;
 if(breaking&&state.breakTime<15){
  // Default formation exit mode 5 omits station steering. A close missile
  // may independently qualify for personal evade steering during that break.
  if(!flySphereMissileEvade(e,state,incoming,dt)){
   delete state.evade;
   e.pos=V.add(e.pos,V.mul(e.vel,dt));
  }
  state.returning=true;
 }else{
  delete state.evade;
  if(!victim&&!state.returning)return false;
  const seats=e.cityPatrol?cityPatrolSeats:sphereGuardSeats;
  const offset=V.sub(seats[e.passSlot],seats[leader.passSlot]);
  const goal=mountToWorld(offset,leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1);
  const yaw=e.yaw,pitch=e.pitch;
  if(steerPatrol(e,goal,Math.max(325,V.len(leader.vel)+80),dt)){
   delete state.returning;
   // Once on station, align with the formation, including its bank.
   const turn=Math.min(1,dt*3);
   e.yaw=yaw+normAngle(leader.yaw-yaw)*turn;
   e.pitch=pitch+(leader.pitch-pitch)*turn;
   e.roll+=normAngle((leader.roll||0)-(e.roll||0))*turn;
  }
 }
 if(victim&&dist(e.pos,victim.pos)<bank.guard.range){
  updateNpcEquipment(e,V.unit(V.sub(victim.pos,e.pos)),dt,victim);
  fireSphereInterceptor(e,victim,dt);
 }
 return true;
}
