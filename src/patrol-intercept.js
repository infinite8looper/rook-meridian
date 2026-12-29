'use strict';

// The two long diversions share one rescue flight from the first radio call
// through contact. Existing pilots already on the old route retain its fixes.
const cinderDistressOffset=[-8950,1150,7250];
const cinderMaxHull=69300*.15,cinderBurningHull=cinderMaxHull*.05;
const cinderWingOffsets=[[0,0,0],[35.85,.8,30.58],[-12.24,1.24,-45.49],[70.01,1.45,62.22]];

// A patrol pilot crossing a shot meant for a raider takes the hit. Keep
// that intent with the projectile even if Rook changes contacts in flight.
function expeditionWingmate(e){
 const role=e.expeditionRole||e.pastExpeditionRole;
 return !e.expeditionFoe&&(role==='kade'||role==='senet'||role==='ward');
}
function patrolWingmate(e){
 // Pod recovery hands these ships back to regular traffic. Their saved
 // contact codes still identify Slate and the two protected cargo crews.
 if(e.returnContact&&homeboundState()&&e.kind==='traffic'&&/^(navy|freight)\d+$/.test(e.returnContact))return true;
 // During the station emergency the regional watch and local freight
 // are protected by the same crossfire rule as Ward. Damage still applies.
 // Local convoys cross the Juniper lane while the retrieval ships
 // attack. Only rounds aimed at a mission enemy get this protection.
 if(p?.mission?.transport?.phase==='ambush'&&reachLocalTraffic(e))return true;
 if(reachTrafficClosed()&&reachLocalTraffic(e)){
  const port=watchPort();
  if(port&&dist(port.pos,e.pos)<=2300)return true;
 }
 return expeditionWingmate(e)||e.isarAlly||e.patrolRole||e.depotFlight!=null||e.caseWing||e.huntNavy||e.custodyAlly||!!(e.passageRole&&!e.passageFoe);
}
// The last raider's death ends the battle on that same tick, with rounds
// still leaving a held trigger. Give the pilot a moment to let go before a
// stray round counts as an attack on the wing. Selecting a wingmate or
// lining up on another live raider still needs its own shot.
const triggerRelease=1.5;
function aimingAtPatrolEnemy(origin,axis,spec,contact,commanded=null){
 if(aimedAtPatrolEnemy(origin,axis,spec,contact,commanded)){flight.crossfireUntil=simTime+triggerRelease;return true}
 const left=flight.crossfireUntil-simTime;
 if(!axis||!(left>0&&left<=triggerRelease))return false;
 contact??=target();
 return !contact||contact.dead||!isHostile(contact)&&!patrolWingmate(contact);
}
function aimedAtPatrolEnemy(origin,axis,spec,contact,commanded){
 const mission=p?.mission;
 const incident=mission?.isar?.phase==='combat';
 const convoy=mission?.passage?.phase==='fight';
 const ashby=mission?.ashbyRevision>=5;
 const expedition=mission?.expeditionState;
 if(!expedition&&!ashby&&!incident&&!convoy&&!(mission?.foundryRevision>=5&&(mission.rescueEngaged||mission.assault?.rally)))return false;
 contact??=target();
 if(!contact||contact.dead)return false;
 const rescue=mission.rescueEngaged&&contact.rescueAttacker;
 const depot=mission.assault?.rally&&(contact.depotSlot!=null||contact.depot);
 const outrider=contact.returnContact&&homeboundState()&&contact.kind==='enemy'&&/^reserve\d+$/.test(contact.returnContact);
 const raider=ashby&&(contact.watchRaider||contact.huntFoe||outrider||contact.custodyRole&&!contact.custodyAlly);
 const ambush=expedition&&contact.expeditionFoe&&isHostile(contact);
 if(!ambush&&!rescue&&!depot&&!raider&&!(incident&&contact.isarFoe)&&!(convoy&&contact.passageFoe))return false;
 if(!axis)return true; // A missile already has a positive lock on this contact.
 const aim=aimSolution(contact,spec.projectileSpeed||600,origin,!!spec.beam)||contact.pos;
 // A gun slews toward the reticle. Either the bore or the commanded
 // sightline can still be crossing a friendly hull during that turn.
 const onSight=(point,ray)=>{
  const offset=V.sub(point,origin),along=V.dot(offset,ray);
  return along>0&&V.len(V.sub(offset,V.mul(ray,along)))<(contact.r||0)+along*.045;
 };
 if(dist(origin,contact.pos)>spec.range+(contact.r||0))return false;
 // In the close escort screen the sight can travel several hull widths
 // between trigger and impact. A closing Vigil or Sable raider counts
 // as crossfire even while the sights are catching up to a new lock.
 if(incident&&contact.isarFoe||convoy&&contact.passageFoe){
  const toward=V.unit(V.sub(contact.pos,origin));
  if(V.dot(toward,axis)>.5||commanded&&V.dot(toward,commanded)>.5)return true;
 }
 return onSight(aim,axis)||onSight(contact.pos,axis)||commanded&&(onSight(aim,commanded)||onSight(contact.pos,commanded))||false;
}

function restoreCinderHull(m){
 // Preserve the damage already played and the separately saved retry point.
 if(m.intercept||m.rescueContacts)m.cinderOldWing=true;
 const factor=cinderBurningHull/180;
 if(m.rescueHull!=null)m.rescueHull*=factor;
 for(const craft of [m.intercept?.craft,m.intercept?.checkpoint?.intercept?.craft]){
  if(!craft)continue;
  craft.health*=factor;craft.maxHealth=cinderMaxHull;
 }
}

const patrolCruiseSpeed=300;
function flyingPatrolCourse(target){
 if(p.mission?.sunwardFlight?.squadron&&step()?.kind==='cruiserRun'&&target?.returnCruiser&&flight.autoMode==='goto')return true;
 if(p.mission?.sunwardFlight?.shortcut&&step()?.kind==='returnPatrol'&&target?.name==='California Minor'&&flight.autoMode==='goto')return true;
 return p.mission?.patrol?.outerSweep&&flight.autoMode==='goto'&&(target?.patrolFix||target?.rescue&&!p.mission.rescueEngaged);
}

function buildPatrolIntercept(stage,craft){
 const m=p.mission,s=m.intercept??={age:0};
 if(s.craft)Object.assign(craft,s.craft);
 const foe=spawnRescueWave(stage,craft);
 return m.rescueEngaged?foe:craft;
}

function interceptSpawn(stage,craft,i){
 if(stage.prison){
  if(stage.count===8){
   // Anchor both original four-ship formations to the liner's local fix.
   return V.add(i<4?[173,-29,-9]:[2417,1836,3916],cinderWingOffsets[i%4]);
  }
  // The first pair is on its next run at the leaking stern. Reinforcements
  // approach from the opposite side and need time to enter weapons range.
  return i<2?[480-i*820,140+i*105,-3760-i*350]:[(i-3)*280,190+(i-2)*85,2050+(i-2)*210];
 }
 const axis=V.unit(V.sub(patrolPoint(depotRendezvousOffset),craft.pos));
 const side=V.unit(V.cross(axis,[0,1,0]));
 return V.add(V.mul(axis,1380+i*115),V.add(V.mul(side,(i-2)*135),[0,(i%2)*95-55,0]));
}

function flyKestrel(craft,stage,s,dt){
 const start=patrolAnchor(stage),forward=V.unit(V.sub(start,patrolPoint(depotRendezvousOffset)));
 const side=V.unit(V.cross([0,1,0],forward)),angle=s.age*.046;
 // A broad turn across the towers keeps her pursuers in flight after the merge.
 const point=V.add(start,V.add(V.mul(forward,1470*Math.sin(angle)),V.mul(side,1470*(1-Math.cos(angle)))));
 steerPatrol(craft,point,95,dt);
}

function updatePatrolIntercept(craft,stage,range,dt){
 const m=p.mission,s=m.intercept;
 s.age+=dt;
 if(stage.survivor)flyKestrel(craft,stage,s,dt);
 if(stage.prison&&!m.rescueEngaged&&!s.fireReport&&s.age>=8){
  s.fireReport=true;say(stage.distress,craft.name,1);save();
 }
 if(stage.prison&&!m.rescueEngaged&&!s.lamp&&s.age>=19&&range<10600){
  s.lamp=true;patrolCall('beacon',1);save();
 }
 if(stage.survivor&&!s.crossing&&s.age>=9&&range<2750){
  s.crossing=true;s.crossedAt=s.age;patrolCall('crossing',1);save();
 }
 if(stage.survivor&&s.crossing&&!s.canopy&&s.age-s.crossedAt>=12){
  s.canopy=true;say(stage.distress,craft.name,1);save();
 }
 const prisonWing=stage.prison&&stage.count===8;
 const ward=prisonWing&&!m.rescueEngaged?patrolActor('ward'):null;
 if(!m.rescueEngaged&&(range<(prisonWing?4000:stage.prison?1900:1150)||ward&&dist(ward.pos,craft.pos)<4000)){
  m.rescueEngaged=true;s.merged=s.age;
  const foe=nearest(world.filter(e=>e.rescueAttacker&&!e.dead));
  if(foe)focusId=objectiveId=foe.id;
  const inWing=getE(flight.auto)?.patrolRole&&flight.autoMode==='formation';
  if(inWing||flight.auto===craft.id&&flight.autoMode==='goto')manualFlight();
  if(stage.prison)patrolCall('break',1);
  savePatrol();
  s.checkpoint=JSON.parse(JSON.stringify({intercept:s,ships:m.patrol.ships,contacts:m.rescueContacts,n:m.n,
   pilot:{pos:flight.pos,yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll}}));
  save();
 }
 if(stage.prison&&stage.count!==8&&m.rescueEngaged&&!s.reserve&&s.age-s.merged>=25)callCinderReserve(stage,craft);
 if(craft.prisonBatteries&&m.rescueEngaged&&craft.health>0){
  if(s.bulkheadAt==null&&craft.health<=craft.maxHealth*.04){
   s.bulkheadAt=s.age;patrolCall('bulkhead',1);save();
  }else if(s.bulkheadAt!=null&&!s.bridgeAir&&s.age-s.bulkheadAt>=8&&craft.health<=craft.maxHealth*.02){
   s.bridgeAir=true;patrolCall('bridgeAir',1);save();
  }
 }
}

function callCinderReserve(stage,craft){
 const s=p.mission.intercept;
 if(s.reserve)return;
 s.reserve=true;
 const next=spawnRescueWave(stage,craft);
 if(!obj()&&next)focusId=objectiveId=next.id;
 say(stage.reinforcement,'Ward',1);save();
}

function holdPatrolFormation(){
 const s=p?.mission?.patrol;
 if(!s?.outerSweep||!step()?.patrol||p.mission.system!==p.system||mode!=='flight')return;
 const leader=getE(flight.auto);
 s.following=flight.autoMode==='formation'&&leader?.patrolRole||null;
}

function resumePatrolFormation(){
 const s=p?.mission?.patrol;
 if(s?.following&&step()?.patrol&&p.mission.system===p.system){
  const leader=patrolActor(s.following);
  if(leader)maneuver('formation',leader);
 }
}

function retryPatrolIntercept(m,checkpoint){
 const cp=JSON.parse(JSON.stringify(checkpoint));
 m.n=cp.n;m.rescueEngaged=true;m.rescueContacts=cp.contacts;
 m.patrol.ships=cp.ships;m.intercept=cp.intercept;m.intercept.checkpoint=checkpoint;
 m.rescueHull=m.intercept.craft.health;
 Object.assign(flight,cp.pilot,{vel:[0,0,0],speed:0,cruise:false,charge:0,throttle:0,engineKill:false,controlBank:0});
 flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
}
