'use strict';

// Build the joined guide fixes separately from the straight population cylinders.
// The Bering ambush shares the paths while drawing its own crews.
function texasFighterPath(key,fleet,zones,order,closed){
 const route=chartPatrolRoute({key:'li04/'+key,name:(fleet==='xeno'?'Xeno':'Liberty Rogue')+' lane patrol',
  fleet,zones,order,closed,patrolHole:'Hudson',waypointRange:500,wingOffsets:hudsonFighterSeats,playerSlot:[0,-50,-105]});
 const points=[route.legs[0][0],...route.legs.slice(1).map((leg,i)=>V.mix(route.legs[i][1],leg[0],.5)),route.legs.at(-1)[1]];
 route.guideLegs=route.legs.map((_,i)=>[points[i],points[i+1]]);
 return route;
}
const beringRogueRaid=texasFighterPath('rogues6','rogue',[[23627,67119,100,54755],[61646,42957,150,44296],
 [74361,20525,150,6872],[65019,6459,225,31033],[54001,8398,0,25663],[63274,22464,83,18336]],[1,2,3,4,5,6,-2,-1],true);
const beringXenoRaid=texasFighterPath('xenos3','xeno',[[25455,52501,124,69448],[53978,7356,181,50870],
 [49365,-21663,231,10961],[43254,-23268,-43,4941]],[1,2,3,4],false);

// SpawnLaneFormation requests sc_fighters with level −1. Each matching NPCShipArch
// has one vote, including those whose one level represents a range of classes.
const beringRaidGrades={rogue:[1,2,3,4,5,6,7,8,9,10,11],xeno:[2,3,4,8,9,10,11]};
function beringRaidFit(fleet,grade){
 if(fleet==='xeno'){
  if(grade<=3)return {...hudsonFighterFits.xeno,armor:1.3689};
  if(grade===4)return dallasScouts.xeno[4];
  return {hull:'Hawk',frame:3300,armor:1.601613,shield:2884,type:'Molecular',guns:[['Tarantula',3],['Adv. Scorpion',1]],mines:20};
 }
 if(grade<7)return dallasScouts.rogue[grade<4?3:4];
 return {hull:'Wolfhound',frame:3600,armor:grade<10?1.17:1.601613,shield:grade<10?2107:2884,type:'Molecular',
  guns:[['Vassago',grade<10?1:4],['Usiel',grade<10?3:1]],turret:'Zaphiel Turret',mines:20};
}
for(const path of [beringRogueRaid,beringXenoRaid,beringXenos]){
 for(const level of beringRaidGrades[path.fleet]){
  const key=path.key+'/lane-raid/'+level;
  texasPatrolSurvey.byKey.set(key,{...path,key,laneRaid:true,flat:true,level,
   fitting:{mines:0,...beringRaidFit(path.fleet,level),powerPlant:texasNpcPower}});
 }
}
// Ring candidates in original next_ring order. AtShip and additive Near are
// queried independently for each ring (10 and 2,000 m). Junkers are neutral.
const beringRaidSites=[
 [14,[[beringRogueRaid,4,50],[beringXenoRaid,1,10],[beringRogueRaid,3,50],[beringXenos,5,50]]],
 [15,[[beringRogueRaid,3,50],[beringXenos,4,50]]],
 [16,[[beringRogueRaid,3,50],[beringXenos,4,50]]],
 [17,[[beringRogueRaid,3,50],[beringXenos,4,50]]],
 [18,[[beringRogueRaid,2,50],[beringRogueRaid,3,50],[beringXenos,4,50]]],
 [19,[[beringXenos,3,50],[beringXenos,4,50]]]
];
function startBeringLaneRaid(entry,exit){
 if(!(entry?.texasRing>=12&&entry.texasRing<=19)||!exit?.texasRing||!p.texasLaneRaidSurvey||!texasCivilianFlight()||p.beringLaneAttack)return;
 const clock=p.beringLaneAttack={age:0};
 if(Math.random()>=.5)return;
 const direction=Math.sign(exit.texasRing-entry.texasRing);
 const candidates=beringRaidSites.filter(([n])=>(n-entry.texasRing)*direction>1).map(([n,zones])=>({
  ring:getE(entry.gridRings[n-12]),zones})).filter(({ring})=>ring&&dist(ring.pos,flight.pos)>5000);
 if(!candidates.length)return;
 const {ring,zones}=candidates[Math.floor(Math.random()*candidates.length)];
 let roll=Math.random()*zones.reduce((sum,zone)=>sum+zone[2],0);
 const [path,leg]=zones.find(zone=>(roll-=zone[2])<0)||zones.at(-1);
 const origin=mountToWorld([0,0,1400*direction],ring.pos,V.basis(ring.yaw),1);
 if(texasBattleExclusions().some(pos=>dist(origin,pos)<10000||dist(ring.pos,pos)<10000))return;
 const state=p.saffronPatrols??={system:p.system,next:0,wait:{}},group=state.next;
 const count=(path.fleet==='xeno'?3:2)+Math.floor(Math.random()*2),reverse=Math.random()<.5;
 const yaw=ring.yaw,end=thetaAssaultEnd(path),grades=beringRaidGrades[path.fleet];
 // Source solar +Z is the Meridian world basis' third column. The formation
 // turns 180 degrees from the original solar −Z nose, so its +Z nose follows it.
 for(let seat=0;seat<count;seat++){
  const level=grades[Math.floor(Math.random()*grades.length)],route=texasPatrolSurvey.byKey.get(path.key+'/lane-raid/'+level);
  const pos=mountToWorld(hudsonFighterSeats[seat],origin,V.basis(yaw),1);
  const e=createSaffronPatroller(route,path.fleet,state.next++,group,seat,leg,reverse,pos);
  e.thetaEnd=end;e.yaw=yaw;e.pitch=e.roll=0;e.vel=[0,0,0];e.cruise=false;
 }
 Object.assign(clock,{ring:ring.texasRing,group});
}
function ageBeringAttack(dt){
 const a=p.beringLaneAttack;if(!a)return;
 const before=a.age;a.age+=dt;
 if(a.ring&&before<=30&&a.age>30&&p.system==='Texas'){
  const [x,z]=texasLanes[1].rings[a.ring-12];
  if(dist(flight.pos,[x,0,z])<7500)notify('Trade lane repaired · coupling restored');
 }
 if(a.age>180)delete p.beringLaneAttack;
}
function beringRaidOffline(e){return !!e?.texasRing&&p.beringLaneAttack?.ring===e.texasRing&&p.beringLaneAttack.age<=30}
function beringRaidHold(e,route){return route.laneRaid&&p.beringLaneAttack?.group===e.patrolGroup&&p.beringLaneAttack.age<25}
function beringExitHere(entry,axis,pos){
 const a=p.beringLaneAttack;if(!a?.ring||a.age>30||!(entry?.texasRing>=12&&entry.texasRing<=19))return false;
 const i=a.ring-12,ring=getE(entry.gridRings[i]);
 const direction=V.dot(axis,V.sub(getE(entry.gridRings.at(-1)).pos,getE(entry.gridRings[0]).pos))>0?1:-1;
 if(!ring||(a.ring-entry.texasRing)*direction<=0)return false;
 const prior=getE(entry.gridRings[i-direction]);
 const segment=V.sub(ring.pos,prior.pos),progress=V.dot(V.sub(pos,prior.pos),segment)/V.dot(segment,segment);
 return progress>=.5&&progress<=1;
}
// The relay stays dark for the remainder of the raid timer, even if
// the attacking patrol has gone. Only announce nearby, visible ships.
function beringReleaseGuide(){
 const raid=p.beringLaneAttack;
 if(!raid?.ring||raid.age>30||p.system!=='Texas'||transit||flight.auto)return;
 const ring=world.find(e=>e.texasRing===raid.ring);
 if(!ring||dist(flight.pos,ring.pos)>7500)return;
 const count=sensedHostiles().filter(e=>e.patrolGroup===raid.group&&e.saffronPatrol?.includes('/lane-raid/')).length;
 const threat=count?count+(count===1?' raider':' raiders')+' · R to target':'Wait for repairs or bypass';
 return 'Lane offline '+Math.max(1,Math.ceil(30-raid.age))+' s · '+threat;
}
function beginBeringCoast(actor,lane,entrySpeed){
 lane.raidCoast={start:V.len(actor.vel),end:entrySpeed};
}
function stepBeringCoast(actor,lane,dt){
 const {start,end}=lane.raidCoast,speed=V.len(actor.vel),decel=Math.max(1,start-.4*end);
 const t=Math.min(dt,Math.max(0,(speed-end)/decel)),next=Math.max(end,speed-decel*t);
 const mid=V.basis(actor.yaw-.28*t,actor.pitch)[2];
 actor.pos=V.add(actor.pos,V.mul(mid,t*(speed+next)/2));actor.yaw=normAngle(actor.yaw-.56*t);
 actor.vel=V.mul(V.basis(actor.yaw,actor.pitch)[2],next);
 return next<=end+.000001;
}
function turnOutOfBeringLane(dt){
 const t=transit,f=flight;
 if(!t.raidCoast)return false;
 const done=stepBeringCoast(f,t,dt);
 f.direction=V.basis(f.yaw,f.pitch,f.roll);f.speed=V.len(f.vel);
 if(done){
  transit=null;f.auto=f.autoMode=f.localCourse=null;f.boost=f.cruise=false;f.charge=0;
  f.throttle=clamp(f.speed/ship().speed,0,1);save();
 }
 return true;
}
function interruptBeringPilot(t){
 if(!beringExitHere(t.e,t.axis,flight.pos))return;
 // Detach the pilot's own motion from the convoy so a cold Continue can also
 // resume the turn after its leader has coasted clear or been destroyed.
 const entrySpeed=t.raidEntrySpeed??(t.startVelocity?V.len(t.startVelocity):t.path?.startSpeed??80);
 delete t.formation;delete t.path;
 beginBeringCoast(flight,t,entrySpeed);flight.localCourse=null;
 say('Trade lane disrupted. Emergency release.','Lane control');
}
