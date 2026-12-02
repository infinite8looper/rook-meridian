'use strict';

// The two long diversions share one rescue flight from the first radio call
// through contact. Existing pilots already on the old route retain its fixes.
const cinderDistressOffset=[-8950,1150,7250];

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
 if(!m.rescueEngaged&&range<(stage.prison?1900:1150)){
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
 if(stage.prison&&m.rescueEngaged&&!s.reserve&&s.age-s.merged>=25)callCinderReserve(stage,craft);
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
