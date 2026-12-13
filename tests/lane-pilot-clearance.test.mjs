import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function pueblo(){
 const {run}=game();
 run(`p=newPilot('classic');
 Object.assign(p,{chapter:13,system:'Colorado',port:null,redMesaSurvey:1,brasswaterSurvey:1});
 spawnLocal();enterFlight();
 const entry=world.find(e=>e.name==='Pueblo Station → New York jump gate · 1');
 const exit=getE(entry.mate),axis=V.unit(V.sub(exit.pos,entry.pos));
 const hauler=add('traffic','Ageira Eight',entry.pos.slice(),{model:0,r:7,yaw:entry.yaw,vel:V.mul(axis,60)});
 hauler.routeDestination=world.find(e=>e.destination==='New York').id;
 const destination=hauler.routeDestination;
 const tick=dt=>{
  const before=hauler.pos,from=flight.pos;
  flight.pos=V.add(from,V.mul(flight.vel,dt));
  updateNpcLane(hauler,dt);
  resolveMovingTraffic([[hauler,before]],from,dt);
 };`);
 return run;
}

test('a repaired Red Mesa lane releases overtaking freight before it can shove a coasting pilot',()=>{
 const run=pueblo();
 run(`flight.pos=entry.pos.slice();transitStart(entry);updateTransit(24);
 damageLane(entry,200);updateTransit(.1);
 simTime+=31;flight.pos=V.add(flight.pos,V.mul(flight.vel,31));updateLaneRepairs();
 const origin=flight.pos,drift=flight.vel;
 startNpcLane(hauler,entry,exit);let steps=0,peak=0;
 while(hauler.npcLane&&steps<400){
  tick(.1);steps++;peak=Math.max(peak,V.len(flight.vel));
 }`);
 assert.ok(run('!transit&&!laneOffline(entry)&&V.len(drift)>59'));
 assert.ok(run('peak<=60.001&&dist(flight.pos,V.add(origin,V.mul(drift,steps*.1)))<.001'));
 assert.ok(run('!hauler.npcLane&&V.dot(V.sub(flight.pos,hauler.pos),axis)>300&&V.len(hauler.vel)<91'));
 assert.ok(run('hauler.routeDestination===destination&&hauler.routeLaneUsed.includes(entry.id)'));
});

test('a clear pass beside a pilot completes at the original exit and release speed',()=>{
 const run=pueblo();
 run(`flight.pos=V.add(V.mix(entry.pos,exit.pos,.8),[0,90,0]);flight.vel=V.mul(axis,60);
 startNpcLane(hauler,entry,exit);const lane=hauler.npcLane;
 while(hauler.npcLane)tick(.1);`);
 assert.ok(run('lane.age===lane.duration&&dist(hauler.pos,lane.end)<.001&&Math.abs(V.len(hauler.vel)-90)<.001'));
});

test('a pilot crossing the bore during one high speed step is protected even between samples',()=>{
 const run=pueblo();
 run(`startNpcLane(hauler,entry,exit);const lane=hauler.npcLane;
 lane.age=15;Object.assign(hauler,npcLanePose(lane,lane.age));
 const before=hauler.pos;
 flight.pos=V.add(npcLanePose(lane,15.05).pos,[0,-25,0]);flight.vel=[0,500,0];
 tick(.1);`);
 assert.ok(run('!hauler.npcLane&&dist(before,hauler.pos)<.001&&V.len(flight.vel)===500'));
});
